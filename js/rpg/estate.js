// Your land: a stretch of country beyond the borderlands that you buy a charter for and build up yourself, as Ainz
// built up the Tomb's holdings round Nazarick. It is a map of its own (world/estate.js) that you travel to and back
// from the Land tab; with other players in the game, each would hold land of their own. These are the pure rules
// on the save state S: the sites, what each building costs and does, building over days, the land's daily work,
// its store, its hands and wages, and raids while you are away.
import { ITEMS } from '../data/items.js';
import * as CH from './character.js';
import * as GB from './guildbase.js';
import { jobNow } from './needs.js';
import { DAY } from '../sim/time.js';
import { fmtCoins } from '../core/math.js';
import { yearsOld } from './lifespan.js';
import { raidKind, burnTarget, burn } from './tenants.js'; // (each imports the other; used only inside functions)

export const LOT_COUNT = 24;
export const STORE_KEY = 'estate:store';
// the sites you can buy a charter for; mul: how well each product comes on this ground
export const SITES = {
  meadow: {
    name: 'Meadowland on the Kingdom\'s frontier', short: 'Meadowland', price: 8000, raid: 0.04,
    mul: { wheat: 1.5, wood: 0.8, stone: 0.8, iron_ore: 0.7 },
    desc: 'Open, rolling grassland with deep soil and a stream through it. Farms do half again as well here; timber and stone are scarcer.',
  },
  forest: {
    name: 'A clearing on the edge of the Great Forest of Tob', short: 'Forest clearing', price: 7000, raid: 0.06,
    mul: { wheat: 0.8, wood: 1.6, iron_ore: 0.8, enfine_herb: 1.5, mushroom: 1.5 },
    desc: 'Old trees all round a cleared glade. Lumber, herbs and mushrooms come easily, but the forest hides monsters and raids come more often.',
  },
  hills: {
    name: 'Hill country under the Azerlisia Mountains', short: 'Hill country', price: 10000, raid: 0.05,
    mul: { wheat: 0.7, wood: 0.9, stone: 1.6, iron_ore: 1.7, enfine_herb: 0.8 },
    desc: 'Rocky slopes and thin soil over good stone and iron. Quarries and mines do far better here; farms do poorly.',
  },
};
export const SITE_ORDER = Object.keys(SITES);
// A feared or shunned monster (data/races.js acceptance) is not sold a charter: the city's land office seals land to a
// name it will vouch for, and it looks at who stands at the counter, disguise or none (the charter names what you are).
// Unless the city has heard nothing but good of you and you have made a name: karma 150 or more, standing 40 or more in
// E-Rantel (sim/monsterview.js standing), a silver plate or better, and no bounty on you there. (This game's rule.)
export const MONSTER_CHARTER = { karma: 150, standing: 40, rank: 3, rankName: 'silver' };
// What bars you from a charter: [] when nothing does. c: { acceptance, karma, standing, rank (sim/society.js rankIndex), bounty }
export function charterBars(c) {
  if (c.acceptance !== 'hostile' && c.acceptance !== 'shunned') return []; // (an angel, held in awe, is sold one gladly)
  const M = MONSTER_CHARTER, out = [];
  if ((c.karma || 0) < M.karma) out.push(`karma ${M.karma} or more (yours is ${c.karma || 0})`);
  if ((c.standing || 0) < M.standing) out.push(`standing ${M.standing} or more in E-Rantel (yours is ${c.standing || 0})`);
  if ((c.rank || 0) < M.rank) out.push(`a ${M.rankName} plate or better from the Adventurers' Guild`);
  if ((c.bounty || 0) > 0) out.push('no bounty on you in E-Rantel');
  return out;
}

// What you can build. cost: copper; mat: materials taken from the land's store (the builders buy in any shortfall
// at three times its worth); days: to build; hands: tenant workers it needs to run; max: how many may stand.
// make: what it brings in each day; convert: what it turns into what each day, from the store; store: room it adds;
// sells: the copper's worth of surplus it sells each day; guild: the guild room it is (rpg/guildbase.js).
const G = (id, mat, w, d, extra = {}) => ({ name: GB.UPGRADES[id].name, group: 'guild', cost: GB.UPGRADES[id].cost, mat, days: 3, hands: 0, max: 1, guild: id, lvl: GB.UPGRADES[id].lvl, desc: GB.UPGRADES[id].desc, w, d, ...extra });
export const BUILDINGS = {
  manor: { name: 'Manor house', group: 'home', cost: 4000, mat: { wood: 60, stone: 40 }, days: 4, hands: 0, max: 1, w: 12, d: 10, desc: 'Your house on your land: two storeys, beds for you and your people, and chests that are yours. It is the seat of the land, where a guild can make its home, and it lets you keep two more followers. Its household gives the land 2 hands.' },
  cottage: { name: 'Tenant cottage', group: 'home', cost: 600, mat: { wood: 20, stone: 5 }, days: 2, hands: 0, max: 8, w: 8, d: 7, desc: 'A family of tenants moves in: 4 more hands to work the land.' },
  farm: { name: 'Farmstead', group: 'work', cost: 900, mat: { wood: 30, stone: 10 }, days: 3, hands: 2, max: 6, make: { wheat: 24 }, w: 9, d: 6, desc: 'A barn and fields of wheat.' },
  lumber: { name: 'Lumber camp', group: 'work', cost: 700, mat: { stone: 10 }, days: 2, hands: 2, max: 4, make: { wood: 14 }, w: 7, d: 6, desc: 'Woodcutters, a saw pit and stacks of seasoning timber.' },
  quarry: { name: 'Quarry and mine', group: 'work', cost: 1200, mat: { wood: 20 }, days: 4, hands: 3, max: 3, make: { stone: 18, iron_ore: 3 }, w: 12, d: 12, desc: 'A stepped cut into the rock, with an adit after the iron.' },
  herbs: { name: 'Herb garden', group: 'work', cost: 800, mat: { wood: 15, stone: 5 }, days: 2, hands: 1, max: 3, make: { enfine_herb: 3, mushroom: 4 }, w: 6, d: 5, desc: 'Beds of Enfine herb, a mushroom shed and a potting house.' },
  smithy: { name: 'Smithy', group: 'work', cost: 1500, mat: { wood: 20, stone: 40, iron_ingot: 4 }, days: 3, hands: 1, max: 2, convert: { from: { iron_ore: 2 }, to: { iron_ingot: 1 }, times: 4 }, w: 9, d: 8, desc: 'A forge and anvil you can use yourself. Its smith smelts up to 8 iron ore from the store into 4 ingots a day.' },
  apothecary: { name: 'Still-room', group: 'work', cost: 1400, mat: { wood: 30, stone: 20 }, days: 3, hands: 1, max: 2, convert: { from: { enfine_herb: 2 }, to: { potion_minor: 1 }, times: 2 }, w: 9, d: 8, desc: 'An alchemy bench you can use yourself. Its herbalist brews up to 2 minor healing potions a day from Enfine herbs in the store.' },
  bakery: { name: 'Mill and bakery', group: 'work', cost: 1100, mat: { wood: 30, stone: 30 }, days: 3, hands: 1, max: 2, convert: { from: { wheat: 3 }, to: { bread: 2 }, times: 8 }, w: 9, d: 7, desc: 'A mill and an oven: its baker grinds up to 24 wheat from the store into 16 loaves a day.' },
  storehouse: { name: 'Storehouse', group: 'work', cost: 700, mat: { wood: 40, stone: 10 }, days: 2, hands: 0, max: 4, store: 600, w: 10, d: 8, desc: 'Room for 600 more goods in the land\'s store; its chests open the store.' },
  market: { name: 'Market hall', group: 'work', cost: 2000, mat: { wood: 40, stone: 30 }, days: 3, hands: 1, max: 1, sells: 400, w: 11, d: 8, desc: 'Traders call: each day it sells up to 400c worth of the store\'s surplus at four-fifths of its worth, keeping back what the land needs to build with.' },
  chapel: { name: 'Chapel', group: 'people', cost: 1600, mat: { wood: 20, stone: 50 }, days: 3, hands: 0, max: 1, w: 7, d: 10, desc: 'An altar of the Four to pray at. Contented tenants: everything the land makes is a tenth more.' },
  stable: { name: 'Stables', group: 'people', cost: 900, mat: { wood: 40, stone: 5 }, days: 2, hands: 0, max: 1, w: 10, d: 7, desc: 'Stalls and fresh horses: with a horse of your own, the journey to and from your land takes 4 hours instead of 6.' },
  watchtower: { name: 'Watchtower', group: 'defence', cost: 1000, mat: { wood: 20, stone: 50 }, days: 3, hands: 0, max: 4, guard: 0.6, w: 5, d: 5, desc: 'A stone tower with a lookout: each one makes a raid 40% less likely.' },
  g_barracks: G('barracks', { wood: 50, stone: 20 }, 11, 9),
  g_infirmary: G('infirmary', { wood: 30, stone: 20 }, 10, 8),
  g_workshop: G('workshop', { wood: 40, stone: 40, iron_ingot: 6 }, 10, 8),
  g_yard: G('yard', { wood: 30 }, 12, 10),
  g_office: G('office', { wood: 40, stone: 20 }, 10, 8),
  g_vault: G('vault', { stone: 80, iron_ingot: 10 }, 7, 6),
};
export const BUILD_ORDER = Object.keys(BUILDINGS);
// works that are not on a lot: the wall round the settlement
export const WORKS = {
  palisade: { name: 'Palisade', cost: 1800, mat: { wood: 200 }, days: 5, desc: 'A wall of sharpened logs round the settlement, with gates on the roads: a raid is half as likely.' },
};
// what the market keeps back for building and the workshops
const KEEP = { wood: 80, stone: 80, iron_ore: 20, iron_ingot: 20, enfine_herb: 20, wheat: 30, bread: 20, potion_minor: 10 };
const BASE_STORE = 300, HAND_WAGE = 3, BUY_IN = 3;

export function newEstate(site, now) {
  return { site, bought: now, lots: Array(LOT_COUNT).fill(null), works: {}, store: { items: [], coin: 0 }, log: [] };
}
export const has = (S) => !!S.estate;
export const lotsOf = (S) => S.estate?.lots || [];
// a building that is up (finished), or being built
export const isDone = (l) => !!(l && l.done && !l.building);
export const count = (S, kind, built = false) => lotsOf(S).filter((l) => l && l.b === kind && (!built || isDone(l))).length;
export const hasBuilt = (S, kind) => count(S, kind, true) > 0;
export const manor = (S) => hasBuilt(S, 'manor');
export const worksDone = (S, id) => !!(S.estate?.works?.[id] && !S.estate.works[id].building);
// the guild's seat is the land (S.guild.base === 'estate')
export const guildSeated = (S) => !!(S.guild && S.estate && S.guild.base === 'estate');

// The hands the land has. Before anyone lives there: the household (2) and four for each cottage. Once its people
// live there (rpg/tenants.js): the household, and everyone of the cottages old enough to work and not too old.
export function hands(S) {
  const folk = Object.values(S.npcs || {}).filter((n) => n.role === 'tenant' && n.place === 'estate' && n.alive && !n.inParty);
  if (!folk.length) return (manor(S) ? 2 : 0) + count(S, 'cottage', true) * 4;
  const day = Math.floor((S.t || 0) / DAY);
  return folk.filter((n) => n.id.startsWith('land_hh_') || n.born == null || (yearsOld(n, day) >= 16 && !n.old)).length;
}
export function storeCap(S) { return BASE_STORE + count(S, 'storehouse', true) * (BUILDINGS.storehouse.store); }
export function storeUsed(S) { return (S.estate?.store?.items || []).reduce((a, x) => a + x.n, 0); }
export function storeCount(S, id) { return CH.invCount(S.estate?.store?.items || [], id); }

// What building this costs right now: the materials the store has, the shortfall the builders buy in, the copper.
export function quote(S, kind) {
  const D = BUILDINGS[kind] || WORKS[kind];
  const mat = [];
  let buy = 0;
  for (const [id, n] of Object.entries(D.mat || {})) {
    const have = Math.min(n, storeCount(S, id)), short = n - have;
    const price = short * Math.max(1, ITEMS[id]?.value || 1) * BUY_IN;
    buy += price;
    mat.push({ id, n, have, short, price });
  }
  return { cost: D.cost, mat, buy, total: D.cost + buy, days: D.days };
}
export function buildCheck(S, lot, kind) {
  const D = BUILDINGS[kind], out = [];
  if (!S.estate) return ['You hold no land.'];
  if (!D) return ['No such building.'];
  if (lot < 0 || lot >= LOT_COUNT) return ['No such lot.'];
  if (S.estate.lots[lot]) out.push('Something already stands on this lot.');
  if (count(S, kind) >= D.max) out.push(D.max === 1 ? 'You already have one.' : `No more than ${D.max}.`);
  if (kind !== 'manor' && !count(S, 'manor')) out.push('Build the manor house first: it is the seat of the land.');
  if (D.guild) {
    if (!S.guild) out.push('You need a guild.');
    else if (!guildSeated(S)) out.push('The guild\'s seat must be on your land (move it from the Land tab).');
    if (CH.totalLevel(S.player) < D.lvl) out.push(`Character level ${D.lvl}.`);
  }
  const q = quote(S, kind);
  if (S.coin < q.total) out.push(`${q.total}c (you have ${S.coin}c).`);
  return out;
}
function pay(S, q) {
  for (const m of q.mat) if (m.have) CH.invRemove(S.estate.store.items, m.id, m.have);
  S.coin -= q.total;
}
// Order a building on a lot: paid now, standing in `days` days.
export function build(S, lot, kind, now) {
  if (buildCheck(S, lot, kind).length) return false;
  const q = quote(S, kind);
  pay(S, q);
  S.estate.lots[lot] = { b: kind, start: now, done: now + q.days * DAY, building: true };
  return true;
}
export function worksCheck(S, id) {
  const W = WORKS[id], out = [];
  if (!S.estate) return ['You hold no land.'];
  if (S.estate.works?.[id]) out.push(S.estate.works[id].building ? 'Being built.' : 'Already built.');
  if (!count(S, 'manor')) out.push('Build the manor house first.');
  const q = quote(S, id);
  if (S.coin < q.total) out.push(`${q.total}c (you have ${S.coin}c).`);
  return W ? out : ['No such work.'];
}
export function buildWorks(S, id, now) {
  if (worksCheck(S, id).length) return false;
  const q = quote(S, id);
  pay(S, q);
  (S.estate.works ||= {})[id] = { start: now, done: now + q.days * DAY, building: true };
  return true;
}
// Hire workers (the Land tab, on a building or a work going up): a crew from outside, as many hands as it takes,
// working day and night, who finish it at once. As the lair's crew (rpg/lair.js hireHands) it is dear: RUSH times the
// building's price for the part of it still to build (all of it, just ordered). Its materials were paid for when it
// was ordered. `at` is a lot (a number) or a work's id ('palisade').
export const RUSH = 3;
const jobAt = (S, at) => (typeof at === 'number' ? S.estate?.lots?.[at] : S.estate?.works?.[at]);
const defAt = (S, at) => { const j = jobAt(S, at); return typeof at === 'number' ? j && BUILDINGS[j.b] : WORKS[at]; };
export function rushPrice(S, at, now) {
  const j = jobAt(S, at), D = defAt(S, at);
  if (!j?.building || !D) return 0;
  const left = Math.min(1, Math.max(0, (j.done - now) / Math.max(1, j.done - j.start)));
  return Math.max(100, Math.ceil((D.cost * RUSH * left) / 10) * 10);
}
export function rushCheck(S, at, now) {
  if (!S.estate) return ['You hold no land.'];
  const j = jobAt(S, at);
  if (!j || !defAt(S, at)) return ['Nothing is being built there.'];
  if (!j.building) return ['It is already built.'];
  const price = rushPrice(S, at, now);
  return (S.coin || 0) < price ? [`A crew asks ${fmtCoins(price)} to finish it at once; you have ${fmtCoins(S.coin || 0)}.`] : [];
}
// Pay the crew: the build is due now, and finishBuilds marks it standing (game.js landRush runs it at once).
export function rush(S, at, now) {
  const why = rushCheck(S, at, now);
  if (why.length) return why[0];
  S.coin -= rushPrice(S, at, now);
  jobAt(S, at).done = now;
  return null;
}
// Pull a building down to free its lot: nothing comes back. A guild room goes with it.
export function demolish(S, lot) {
  const l = S.estate?.lots?.[lot];
  if (!l) return null;
  const D = BUILDINGS[l.b];
  if (l.b === 'manor' && guildSeated(S)) return 'The guild has its seat in the manor. Move the seat first.';
  if (l.b === 'manor' && Object.values(S.npcs || {}).some((n) => n.alive && n.home === 'est_lot_' + lot && (n.id === S.spouse || n.family))) return 'Your family lives in the manor. Ask them to move to your house in town first.';
  S.estate.lots[lot] = null;
  if (l.b === 'cottage' && isDone(l)) (S.estate.fam ||= {})[lot] = (S.estate.fam[lot] || 0) + 1; // its family moves on (rpg/tenants.js): a new one comes to a new cottage
  if (D.guild && guildSeated(S) && !count(S, l.b, true)) delete S.guild.rooms?.[D.guild];
  return '';
}

// Builds that are finished by `now`: marks them standing and returns what finished ([{lot, kind}] and works ids).
export function finishBuilds(S, now) {
  const out = [];
  if (!S.estate) return out;
  S.estate.lots.forEach((l, i) => {
    if (!l || !l.building || now < l.done) return;
    delete l.building;
    out.push({ lot: i, kind: l.b, ...(l.burnt ? { rebuilt: true } : {}) });
    delete l.burnt;
    const D = BUILDINGS[l.b];
    if (D.guild && guildSeated(S)) (S.guild.rooms ||= {})[D.guild] = l.done;
  });
  for (const [id, w] of Object.entries(S.estate.works || {})) if (w.building && now >= w.done) { delete w.building; out.push({ works: id }); }
  return out;
}

// The guild rooms that stand on your land (when the guild's seat moves there, these are its rooms).
export function landRooms(S) {
  const out = {};
  for (const l of lotsOf(S)) if (isDone(l) && BUILDINGS[l.b].guild) out[BUILDINGS[l.b].guild] = l.done;
  return out;
}
// The building on your land where a guild room is (for the people who work in it): its lot.
export function roomLot(S, room) { return lotsOf(S).findIndex((l) => isDone(l) && BUILDINGS[l.b].guild === room); }

// Which working buildings have the hands to run today, in lot order: [{lot, kind, ok}]
export function staffing(S) {
  let free = hands(S);
  const out = [];
  lotsOf(S).forEach((l, i) => {
    if (!isDone(l)) return;
    const need = BUILDINGS[l.b].hands || 0;
    if (!need) return;
    const ok = free >= need;
    if (ok) free -= need;
    out.push({ lot: i, kind: l.b, ok, need });
  });
  return out;
}
export function wages(S) { return staffing(S).filter((s) => s.ok).reduce((a, s) => a + s.need * HAND_WAGE, 0); }
// The chance of a raid on a day you are away.
export function raidChance(S) {
  if (!S.estate) return 0;
  let p = SITES[S.estate.site].raid;
  p *= Math.pow(BUILDINGS.watchtower.guard, count(S, 'watchtower', true));
  if (worksDone(S, 'palisade')) p *= 0.5;
  p *= Math.pow(0.8, guardsAtLand(S));
  return p;
}
// your guild's guards, living on your land
export function guardsAtLand(S) {
  if (!guildSeated(S)) return 0;
  return (S.guild.members || []).filter((id) => jobNow(S.made?.[id]) === 'guard' && !S.made[id].gone && !S.made[id].pending && !S.party.includes(id)).length;
}
const mulOf = (S, id) => (SITES[S.estate.site].mul[id] || 1) * (hasBuilt(S, 'chapel') ? 1.1 : 1);
// What the land would make in a day, as it stands (for the Land tab): {id: n}
export function dailyYield(S) {
  const out = {};
  for (const s of staffing(S)) {
    if (!s.ok) continue;
    for (const [id, n] of Object.entries(BUILDINGS[s.kind].make || {})) out[id] = (out[id] || 0) + Math.round(n * mulOf(S, id));
  }
  return out;
}

// Once a day. present: you are on your land (raiders do not come while you are there). rnd: 0..1. o.raids: false
// for a co-op player who is offline (Game.ownCatchUp): the wages, the work and the market, no raiders.
// Returns journal lines.
export function estateDaily(S, day, present, rnd = Math.random, o = {}) {
  const E = S.estate, log = [];
  if (!E) return log;
  const pay = wages(S);
  if (pay > 0) {
    if (S.coin < pay) {
      if (!E.unpaid) log.push(`You could not pay your tenants' wages (${pay}c). Nobody works your land until you can.`);
      E.unpaid = true;
      return log;
    }
    S.coin -= pay;
    if (E.unpaid) log.push('Your tenants are paid and back at work on your land.');
    E.unpaid = false;
  }
  const items = E.store.items, cap = storeCap(S);
  let room = cap - storeUsed(S), lost = 0;
  const put = (id, n) => { const k = Math.max(0, Math.min(n, room)); if (k) { CH.invAdd(items, id, k); room -= k; } lost += n - k; };
  const run = staffing(S).filter((s) => s.ok);
  // the fields, woods, quarries and gardens
  for (const s of run) for (const [id, n] of Object.entries(BUILDINGS[s.kind].make || {})) put(id, Math.round(n * mulOf(S, id)));
  // the workshops turn what is in the store into better things
  for (const s of run) {
    const C = BUILDINGS[s.kind].convert;
    if (!C) continue;
    for (let i = 0; i < C.times; i++) {
      if (!Object.entries(C.from).every(([id, n]) => storeCount(S, id) >= n)) break;
      for (const [id, n] of Object.entries(C.from)) { CH.invRemove(items, id, n); room += n; }
      for (const [id, n] of Object.entries(C.to)) put(id, n);
    }
  }
  if (lost && !E.fullWarned) { E.fullWarned = true; log.push('The store on your land is full: what your people make beyond it goes to waste. Build a storehouse or take some away.'); }
  if (!lost) E.fullWarned = false;
  // the market sells the surplus
  if (hasBuilt(S, 'market') && run.some((s) => s.kind === 'market')) {
    let budget = BUILDINGS.market.sells, got = 0;
    for (const st of [...items]) {
      const it = ITEMS[st.id];
      if (!it || !it.value || budget <= 0) continue;
      const spare = st.n - (KEEP[st.id] || 0);
      if (spare <= 0) continue;
      const n = Math.min(spare, Math.floor(budget / it.value));
      if (n <= 0) continue;
      CH.invRemove(items, st.id, n);
      budget -= n * it.value;
      got += Math.floor(n * it.value * 0.8);
    }
    if (got) { S.coin += got; E.sold = (E.sold || 0) + got; }
    if (day % 7 === 0 && E.sold) { log.push(`The market hall on your land sold ${E.sold}c of goods this week.`); E.sold = 0; }
  }
  // raiders: while you are away they take what they want; while you are there they come up the road in that
  // night, and you can go out and meet them (game.js landRaid)
  if (o.raids !== false && rnd() < raidChance(S)) {
    const seed = Math.floor(rnd() * 1e9), kind = raidKind(S, seed);
    if (present) E.raidAt = { t: day * 86400 + Math.floor((21 + rnd() * 4) * 3600), seed, kind };
    else {
      log.push(raidLoot(S, kind === 'siege' ? 'Two bands of raiders came at your land in the night, from the road and over the fields,' : undefined));
      const lot = kind === 'siege' ? burnTarget(S, seed) : null;
      if (lot != null) log.push(burn(S, lot, day * 86400 + 86400));
    }
  }
  return log;
}

// Raiders who got in: the guild's vault keeps them from the store; otherwise they carry off 30% of each stack.
// how: what happened, as the start of the line. Returns the journal line.
export function raidLoot(S, how = 'Raiders came at your land in the night') {
  const E = S.estate, items = E.store.items;
  E.raids = (E.raids || 0) + 1;
  if (GB.built(S, 'vault') && guildSeated(S)) return `${how}, but the guild's vault kept them from the store. They burned a field and went.`;
  let taken = 0;
  for (const st of [...items]) { const n = Math.floor(st.n * 0.3); if (n) { CH.invRemove(items, st.id, n); taken += n; } }
  return `${how} and carried off ${taken ? `${taken} goods from the store` : 'what little they found'}.${count(S, 'watchtower', true) || worksDone(S, 'palisade') ? '' : ' A watchtower or a palisade would keep them off.'}`;
}

// Hours on the road to your land or back.
export function travelHours(S) { return S.horse && hasBuilt(S, 'stable') ? 4 : 6; }
