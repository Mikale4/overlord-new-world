// Careers: the noble path, trade (a licence, shops and caravans) and service in the wars.
// Pure rules on the save state S. The game layer calls these, shows the results and runs the battles.
import { ITEMS } from '../data/items.js';
import { REGIONS, LOCAL_GOODS, TOWN_NAMES } from '../data/regions.js';
import { categoryOf, priceFactor, travelDays, tradeImpact } from '../sim/society.js';
import * as CH from './character.js';
import { ROADS } from '../world/geo.js';
import { unitFromMonster, unitFromChar, fightUnseen } from './combat.js';
import { MONSTERS } from '../data/monsters.js';
import { ambushParty } from './travel.js';
import { ambushK } from './difficulty.js';
import { fmtCoins, hashStr } from '../core/math.js';
import { NEEDS } from '../sim/monsterview.js';

export const DAY = 86400;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = (c) => fmtCoins(Math.round(c));
const day = (t) => Math.floor(t / DAY);

// The cession of E-Rantel (a timeline event) changes who grants titles and who hires soldiers here.
export const realmNow = (S) => (S.flags['erantel.sorcerer'] ? 'sorcerer' : 'kingdom');
export const REALM_NAME = { kingdom: 'the Re-Estize Kingdom', sorcerer: 'the Sorcerer Kingdom' };
const REALM_REP = { kingdom: 'crown', sorcerer: 'nazarick' };

// ============================================================================ titles
export const TITLES = {
  knight: { rank: 1, name: ['Knight', 'Knight'], style: ['Sir', 'Dame'], fee: 2500, bribe: 18000, rep: 25, repBought: 0, lvl: 5, fief: null, scutage: 800 },
  baron: { rank: 2, name: ['Baron', 'Baroness'], fee: 30000, bribe: 90000, rep: 45, repBought: 15, lvl: 10, fief: 'hollin', scutage: 3000 },
  viscount: { rank: 3, name: ['Viscount', 'Viscountess'], fee: 80000, bribe: 220000, rep: 65, repBought: 35, lvl: 16, fief: 'eastroad', scutage: 8000 },
  count: { rank: 4, name: ['Count', 'Countess'], fee: 200000, bribe: null, rep: 80, lvl: 24, fief: 'tobvillages', scutage: 20000 },
};
export const TITLE_ORDER = ['knight', 'baron', 'viscount', 'count'];
export const FIEFS = {
  hollin: { name: 'Hollin Hamlet', base: 60, faction: 'hollin' },
  eastroad: { name: 'the east road tolls and the waystation', base: 110, faction: 'erantel' },
  tobvillages: { name: 'three hamlets on the edge of the Great Forest of Tob', base: 180, faction: 'carne' },
};
export const TAXES = {
  low: { name: 'Light', mul: 0.6, mood: 0.7 },
  normal: { name: 'Fair', mul: 1, mood: 0.1 },
  high: { name: 'Heavy', mul: 1.5, mood: -0.9 },
  crushing: { name: 'Crushing', mul: 2.1, mood: -2.2 },
};
const sexI = (S) => (S.player.sex === 'f' ? 1 : 0);
export function titleName(S, id = S.title?.id) { const T = TITLES[id]; return T ? T.name[sexI(S)] : 'Commoner'; }
export function styledName(S) {
  if (!S.title) return S.player.name;
  if (S.title.id === 'knight') return `${TITLES.knight.style[sexI(S)]} ${S.player.name}`;
  return `${titleName(S)} ${S.player.name}`;
}
export function nextTitle(S) { return TITLE_ORDER[S.title ? TITLE_ORDER.indexOf(S.title.id) + 1 : 0] || null; }

// What a petition for the next title needs. route: 'merit' (earned) or 'buy' (a patent bought from the Noble faction).
// ctx: { acceptance, exposed, rank (adventurer rank index), now }
export function titleCheck(S, id, route, ctx = {}) {
  const T = TITLES[id], realm = realmNow(S), rk = REALM_REP[realm];
  const L = CH.totalLevel(S.player), rep = S.factions[rk] || 0;
  const problems = [], notes = [];
  if (!T) return { problems: ['No such title.'] };
  const want = nextTitle(S);
  if (want !== id) problems.push(S.title && TITLES[S.title.id].rank >= T.rank ? 'You already hold this rank or higher.' : `You must first be made ${titleName(S, want)}.`);
  if (S.petition) problems.push('A petition of yours is already on its way.');
  if (realm === 'sorcerer' && route === 'buy') problems.push('The Sorcerer King\'s titles are not for sale.');
  if (route === 'buy' && T.bribe == null) problems.push(`No noble will sell a ${T.name[0].toLowerCase()}'s patent. It must be earned.`);
  const cost = route === 'buy' ? T.bribe : T.fee;
  if (realm === 'kingdom' && ctx.exposed > 0.3 && (ctx.acceptance === 'hostile' || ctx.acceptance === 'shunned') && (ctx.standing ?? 0) < NEEDS.title) problems.push(`The Crown will not ennoble what you are, not until you have proved yourself beyond doubt (standing ${NEEDS.title}; yours: ${Math.round(ctx.standing ?? 0)}).`);
  if (L < T.lvl) problems.push(`Level ${T.lvl} needed (you are ${L}).`);
  const needRep = route === 'buy' ? T.repBought : T.rep;
  if (rep < needRep) problems.push(`Standing with ${realm === 'kingdom' ? 'the Crown' : 'the Great Tomb of Nazarick'} of ${needRep} needed (yours: ${Math.round(rep)}).`);
  if (route === 'merit' && id === 'knight' && realm === 'kingdom') {
    const merit = Math.max(S.service?.merit || 0, S.service?.past?.kingdom || 0);
    if (!((ctx.rank ?? 0) >= 4 || merit >= 40 || rep >= 50)) problems.push('A deed worth a knighthood: gold-plate adventurer rank, 40 merit in the Royal Army, or Crown standing of 50.');
  }
  if (S.title && ctx.now != null && ctx.now - S.title.since < 15 * DAY) problems.push('It is too soon after your last title; wait until 15 days have passed.');
  if ((S.coin || 0) < cost) problems.push(`${fmt(cost)} needed for the ${route === 'buy' ? 'bribes and the patent' : 'patent fee'}.`);
  if (route === 'buy') notes.push('The old nobility will know you bought it (Crown standing -5).');
  if (T.fief) notes.push(`Comes with a fief: ${FIEFS[T.fief].name}.`);
  return { id, route, realm, cost, problems, notes, days: route === 'buy' ? 3 : 6 };
}
export function petition(S, q, now) {
  if (q.problems.length) return false;
  S.coin -= q.cost;
  S.petition = { id: q.id, route: q.route, realm: q.realm, due: now + q.days * DAY };
  return true;
}
// The patent arrives (or is refused if you fell out of favour meanwhile; half the fee is returned).
export function resolvePetition(S, now, ctx = {}) {
  const P = S.petition;
  if (!P || now < P.due) return null;
  S.petition = null;
  const T = TITLES[P.id], rk = REALM_REP[P.realm];
  if ((S.factions[rk] || 0) < (P.route === 'buy' ? T.repBought : T.rep) || realmNow(S) !== P.realm) {
    const back = Math.round((P.route === 'buy' ? T.bribe : T.fee) / 2);
    S.coin += back;
    return `Your petition to be made ${T.name[sexI(S)]} was refused. Half the fee (${fmt(back)}) is returned.`;
  }
  grantTitle(S, P.id, P.realm, { bought: P.route === 'buy', now });
  return `By letters patent you are made ${titleName(S)}${T.fief ? `, with ${FIEFS[T.fief].name} as your fief` : ''}. You are now ${styledName(S)}.`;
}
export function grantTitle(S, id, realm, o = {}) {
  const T = TITLES[id];
  const fiefs = S.title?.fiefs ? [...S.title.fiefs] : [];
  if (T.fief && !fiefs.includes(T.fief)) fiefs.push(T.fief);
  S.title = { id, realm, bought: !!(o.bought || S.title?.bought), since: o.now ?? S.t, fiefs, tax: S.title?.tax || 'normal', mood: S.title?.mood ?? 60, levy: S.title?.levy || null, cede: null, forValour: !!o.valour };
  S.factions[REALM_REP[realm]] = clamp((S.factions[REALM_REP[realm]] || 0) + (o.bought ? -5 : 5), -100, 100);
  return S.title;
}
// Daily income from your lands, and how your people feel about the taxes.
export function fiefDaily(S, rng) {
  const T = S.title;
  if (!T?.fiefs.length) return { coin: 0, log: [] };
  const tax = TAXES[T.tax] || TAXES.normal;
  const log = [];
  T.mood = clamp(T.mood + tax.mood + (rng() - 0.5) * 0.8, 0, 100);
  let coin = 0;
  const levyCut = T.levyMen && S.t < T.levyMen ? 0.7 : 1;
  for (const f of T.fiefs) coin += FIEFS[f].base * tax.mul * (0.55 + T.mood / 220) * levyCut;
  if (T.mood < 20 && rng() < 0.35) { log.push(`Your people refuse to pay. No taxes came in today from ${T.fiefs.map((f) => FIEFS[f].name).join(' and ')}.`); coin = 0; T.mood = clamp(T.mood + 4, 0, 100); }
  else if (rng() < 0.03) { const lost = Math.round(coin * 0.8); log.push(`Bandits robbed the tax collector on the road (${fmt(lost)} lost).`); coin -= lost; }
  if (T.mood <= 2) {
    T.lowDays = (T.lowDays || 0) + 1;
    if (T.lowDays >= 6) { const f = T.fiefs.pop(); T.lowDays = 0; T.mood = 40; log.push(`Your peasants rose up and drove out your bailiff. You have lost ${FIEFS[f].name}.`); }
  } else T.lowDays = 0;
  coin = Math.round(coin);
  S.coin += coin;
  return { coin, log };
}
// The muster for the war: a noble must send men, pay scutage or go in person.
export function levyOptions(S) {
  const T = TITLES[S.title.id];
  return [
    ...(S.title.fiefs.length ? [{ id: 'men', label: 'Send levies from your lands', note: 'Income -30% for 40 days; your people will resent it.' }] : []),
    { id: 'scutage', label: `Pay scutage (${fmt(T.scutage)})`, note: 'Money instead of men.', cost: T.scutage },
    { id: 'serve', label: 'Answer the call in person', note: 'Report to the army camp on the Katze Plains before the deadline.' },
    { id: 'refuse', label: 'Refuse', note: 'The Crown will not forget (Crown standing -30).' },
  ];
}
export function answerLevy(S, choice, now) {
  const L = S.title?.levy;
  if (!L || L.choice) return 'There is nothing to answer.';
  const opt = levyOptions(S).find((o) => o.id === choice);
  if (!opt) return 'Not possible.';
  if (opt.cost && S.coin < opt.cost) return `You need ${fmt(opt.cost)}.`;
  if (opt.cost) S.coin -= opt.cost;
  L.choice = choice;
  if (choice === 'men') { S.title.levyMen = now + 40 * DAY; S.title.mood = clamp(S.title.mood - 15, 0, 100); }
  if (choice === 'refuse') S.factions.crown = clamp((S.factions.crown || 0) - 30, -100, 100);
  return null;
}
// E-Rantel is ceded: lords of the land around it must choose a king.
export function answerCession(S, choice) {
  const T = S.title;
  if (!T?.cede || T.cede.choice) return 'There is nothing to answer.';
  T.cede.choice = choice;
  if (choice === 'swear') { T.realm = 'sorcerer'; S.factions.crown = clamp((S.factions.crown || 0) - 40, -100, 100); S.factions.nazarick = clamp((S.factions.nazarick || 0) + 15, -100, 100); }
  else { T.fiefs = []; S.factions.crown = clamp((S.factions.crown || 0) + 10, -100, 100); }
  return null;
}

// ============================================================================ trade
export const LICENCE_FEE = 500;
export const CLERK_WAGE = 15;
export const PREMISES = {
  er_stall: { name: 'Market stall on E-Rantel\'s central square', place: 'erantel', buy: 0, rent: 40, slots: 10, traffic: 1.0 },
  er_shop: { name: 'Shopfront on E-Rantel\'s market square', place: 'erantel', buy: 9000, rent: 0, slots: 24, traffic: 1.45 },
  carne_corner: { name: 'A corner of the Carne village store', place: 'carne', buy: 0, rent: 6, slots: 6, traffic: 0.35 },
  way_stall: { name: 'Stall in the waystation yard', place: 'waystation', buy: 0, rent: 15, slots: 8, traffic: 0.6 },
};
export function biz(S) { return (S.biz ||= { licence: null, shops: {}, wagons: [], log: [] }); }
export function licenceCheck(S, ctx = {}) {
  const problems = [];
  if (biz(S).licence) problems.push('You already hold a trading licence.');
  if (ctx.exposed > 0.3 && ctx.acceptance === 'hostile' && (ctx.standing ?? 0) < NEEDS.licence) problems.push(`The merchants' guild will not register what you are until you have made some kind of name (standing ${NEEDS.licence}; yours: ${Math.round(ctx.standing ?? 0)}).`);
  const fee = Math.round(LICENCE_FEE * (ctx.exposed > 0.3 && ctx.acceptance === 'shunned' ? 2 : 1));
  if (S.coin < fee) problems.push(`The fee is ${fmt(fee)}.`);
  if ((S.factions.erantel || 0) < -20) problems.push('The city council will not register someone with your reputation in E-Rantel.');
  return { fee, problems };
}
export function buyLicence(S, q, now) { if (q.problems.length) return false; S.coin -= q.fee; biz(S).licence = { since: now, realm: realmNow(S) }; return true; }

// ------------------------------------------------------------------ the priesthood
// Ordination by a temple of the Four Great Gods (Father Anselm in E-Rantel, or the chapel priest in the capital):
// the flag the Priest class asks for (data/classes.js). The temple ordains a cleric who has served (Cleric 5), whom it
// knows (standing with the temple 10: gifts at the altar or work for it), whose heart is not dark (karma 50), and who
// gives a thousand copper to keep the lamps lit. The rite anoints you with holy water, so no disguise hides an undead:
// one is ordained only with a name the town will vouch for (standing 50) and a heart the gods could not mistake
// (karma 150). A monster seen for one needs that standing too.
export const ORDAIN_FEE = 1000, ORDAIN_CLERIC = 5, ORDAIN_KARMA = 50, ORDAIN_TEMPLE = 10, ORDAIN_UNDEAD_KARMA = 150;
export function ordinationCheck(S, ctx = {}) {
  const c = S.player, problems = [], karma = c.karma || 0, temple = S.factions?.temple || 0, cleric = CH.levelsAs(c, 'cleric');
  if (S.flags.temple_ordained) problems.push('You are already a priest of the Four.');
  if (cleric < ORDAIN_CLERIC) problems.push(`The temple ordains clerics who have served, not beginners (Cleric level ${ORDAIN_CLERIC}; yours: ${cleric}).`);
  if (temple < ORDAIN_TEMPLE) problems.push(`The temple hardly knows you (standing with the temple ${ORDAIN_TEMPLE}; yours: ${Math.round(temple)}). Gifts at the altar and work for the temple earn it.`);
  const need = ctx.undead ? ORDAIN_UNDEAD_KARMA : ORDAIN_KARMA;
  if (karma < need) problems.push(ctx.undead ? `The Four do not answer a dead thing whose heart is anything less than plainly good (karma ${need}; yours: ${Math.round(karma)}).` : `The Four do not take a servant whose heart is dark (karma ${need}; yours: ${Math.round(karma)}).`);
  const seen = ctx.undead || (ctx.exposed > 0.3 && (ctx.acceptance === 'hostile' || ctx.acceptance === 'shunned'));
  if (seen && (ctx.standing ?? 0) < NEEDS.ordain) problems.push(`${ctx.undead ? 'The holy water will show what you are, whatever you wear. ' : ''}The temple will not ordain a monster until the town will vouch for it (standing ${NEEDS.ordain}; yours: ${Math.round(ctx.standing ?? 0)}).`);
  if (S.coin < ORDAIN_FEE) problems.push(`The gift to the temple is ${fmt(ORDAIN_FEE)}.`);
  return { fee: ORDAIN_FEE, problems, undead: !!ctx.undead };
}
export function ordain(S, q) { if (q.problems.length) return false; S.coin -= q.fee; S.flags.temple_ordained = true; return true; }
export function premisesCheck(S, pid) {
  const P = PREMISES[pid], B = biz(S), problems = [];
  if (!B.licence) problems.push('You need a trading licence first.');
  if (B.shops[pid]) problems.push('That is already yours.');
  if (P.buy && S.coin < P.buy) problems.push(`It costs ${fmt(P.buy)}.`);
  if (!P.buy && S.coin < P.rent * 7) problems.push(`The first week's rent (${fmt(P.rent * 7)}) is paid up front.`);
  return { problems, cost: P.buy || P.rent * 7 };
}
export function takePremises(S, pid, now) {
  const q = premisesCheck(S, pid);
  if (q.problems.length) return q.problems[0];
  S.coin -= q.cost;
  biz(S).shops[pid] = { stock: [], markup: 0.15, till: 0, clerk: null, rep: 20, since: now, paidUntil: PREMISES[pid].buy ? Infinity : now + 7 * DAY, sold: 0, earned: 0 };
  return null;
}
// What one customer pays for one unit in your shop.
export function shopPrice(S, pid, id) {
  const P = PREMISES[pid], it = ITEMS[id], sh = biz(S).shops[pid];
  const imp = it.import ? 1.3 : 1;
  return Math.max(1, Math.round(it.value * priceFactor(S, P.place, categoryOf(it)) * imp * (1 + (sh?.markup ?? 0.15))));
}
export function stockShop(S, pid, id, n) {
  const sh = biz(S).shops[pid];
  if (!sh) return 'Not your shop.';
  if (ITEMS[id]?.type === 'quest') return 'You cannot sell that.';
  const have = CH.invCount(S.inv, id);
  n = Math.min(n, have);
  if (n <= 0) return 'You have none.';
  const st = sh.stock.find((x) => x.id === id);
  if (!st && sh.stock.length >= PREMISES[pid].slots) return `No room: this place holds ${PREMISES[pid].slots} kinds of goods.`;
  CH.invRemove(S.inv, id, n);
  if (st) st.n += n; else sh.stock.push({ id, n });
  return null;
}
export function unstockShop(S, pid, id, n) {
  const sh = biz(S).shops[pid], st = sh?.stock.find((x) => x.id === id);
  if (!st) return 'Not in stock.';
  n = Math.min(n, st.n);
  st.n -= n; CH.invAdd(S.inv, id, n);
  if (!st.n) sh.stock.splice(sh.stock.indexOf(st), 1);
  return null;
}
// Who stands behind a shop's counter (game/entities.js draws them there; world/structures.js ownedPlan has the
// spot): in a shopkeeper's hours (sim/npcs.js 'shop', half past seven to seven in the evening), a hired clerk, the
// same stranger every day, or your own merchant. Your merchant is not there while riding with you or away with one
// of your wagons. null: nobody, or out of hours.
export const CLERK_HOURS = [7.5, 19];
// the clerk you hired for a shop: the same stranger from the day you took the place (sim/npcs.js clerkName names them)
export const hiredClerk = (pid, sh) => { const seed = `${pid}:${Math.round(sh.since || 0)}`; return { hired: true, seed, sex: hashStr('clerk:' + seed) % 2 ? 'f' : 'm' }; };
export function clerkOnDuty(S, pid, hour) {
  const sh = biz(S).shops[pid];
  if (!sh?.clerk || hour < CLERK_HOURS[0] || hour >= CLERK_HOURS[1]) return null;
  if (sh.clerk === 'hired') return hiredClerk(pid, sh);
  const c = S.companions?.[sh.clerk], m = S.made?.[sh.clerk];
  if (!c || m?.job !== 'merchant' || m.gone || m.pending || c.caravan || S.party?.includes(sh.clerk)) return null;
  return { id: sh.clerk };
}
// ctx: { chaOf(compId) -> attribute modifier }
function clerkMul(S, sh, ctx) {
  if (!sh.clerk) return 0;
  if (sh.clerk === 'hired') return 1;
  return 1 + (ctx.chaOf?.(sh.clerk) || 0) * 0.12;
}
// A day of business in every shop you own: customers buy, rent falls due.
export function shopDaily(S, rng, now, ctx = {}) {
  const B = biz(S), log = [];
  for (const [pid, sh] of Object.entries(B.shops)) {
    const P = PREMISES[pid];
    if (sh.clerk === 'hired') { sh.till -= CLERK_WAGE; }
    if (sh.clerk && sh.clerk !== 'hired' && (!S.companions[sh.clerk] || S.made?.[sh.clerk]?.job !== 'merchant')) { if (S.made?.[sh.clerk]) delete S.made[sh.clerk].shop; sh.clerk = null; }
    // rent comes out of the till, then your purse; three weeks unpaid and the landlord takes the place back
    if (P.rent) {
      if (sh.till >= P.rent) sh.till -= P.rent; else if (S.coin >= P.rent) S.coin -= P.rent; else sh.debt = (sh.debt || 0) + P.rent;
      if ((sh.debt || 0) > P.rent * 21) { log.push(`The landlord took back your ${P.name.toLowerCase()} for unpaid rent; your stock was sold to cover it.`); delete B.shops[pid]; continue; }
    }
    const cm = clerkMul(S, sh, ctx);
    if (!cm || !sh.stock.length) continue;
    let earned = 0, sold = 0;
    const pull = P.traffic * cm * (0.55 + sh.rep / 110) * Math.exp(-2.4 * sh.markup);
    for (const st of [...sh.stock]) {
      const it = ITEMS[st.id], cat = categoryOf(it);
      const want = pull * priceFactor(S, P.place, cat) * 2.6 / (1 + it.value / 300) * (0.5 + rng());
      const n = Math.min(st.n, Math.floor(want) + (rng() < want % 1 ? 1 : 0));
      if (n <= 0) continue;
      const price = shopPrice(S, pid, st.id);
      earned += price * n; sold += n; st.n -= n;
      tradeImpact(S, P.place, it, n, true);
      if (!st.n) sh.stock.splice(sh.stock.indexOf(st), 1);
    }
    const tax = Math.round(earned * 0.05);
    sh.till += earned - tax; sh.sold += sold; sh.earned += earned - tax;
    sh.rep = clamp(sh.rep + (sold ? 0.6 : -0.2) - Math.max(0, sh.markup - 0.4) * 2, 0, 100);
    if (sh.debt && sh.till > 0) { const pay = Math.min(sh.debt, sh.till); sh.debt -= pay; sh.till -= pay; }
    if (sold) sh.lastDay = `Sold ${sold} item${sold > 1 ? 's' : ''} for ${fmt(earned)} (guild tax ${fmt(tax)}).`;
  }
  return log;
}

// ---------------------------------------------------------------------------- caravans
export const WAGON_PRICE = 1800, WAGON_CAP = 200, GUARD_WAGE = 12;
export const PLACE_IDS = ['erantel', 'carne', 'hollin', 'waystation', 'greenclaw'];
export const placeName = (id) => TOWN_NAMES[id] || REGIONS[id]?.name || id;
export function buyWagon(S, at, now) {
  const B = biz(S);
  if (!B.licence) return 'You need a trading licence first.';
  if (S.coin < WAGON_PRICE) return `A wagon and team cost ${fmt(WAGON_PRICE)}.`;
  if (B.wagons.length >= 4) return 'Four wagons is as many as you can manage.';
  S.coin -= WAGON_PRICE;
  B.wagons.push({ id: 'w' + (B.wagons.length + 1) + '_' + (now % 1000 | 0), name: `Wagon ${B.wagons.length + 1}`, at, cargo: [], trip: null });
  return null;
}
export const cargoCount = (w) => w.cargo.reduce((a, x) => a + x.n, 0);
export function loadWagon(S, w, id, n) {
  if (w.trip) return 'That wagon is on the road.';
  if (ITEMS[id]?.type === 'quest') return 'You cannot sell that.';
  n = Math.min(n, CH.invCount(S.inv, id), WAGON_CAP - cargoCount(w));
  if (n <= 0) return cargoCount(w) >= WAGON_CAP ? 'The wagon is full.' : 'You have none.';
  CH.invRemove(S.inv, id, n);
  const c = w.cargo.find((x) => x.id === id); if (c) c.n += n; else w.cargo.push({ id, n });
  return null;
}
export function unloadWagon(S, w, id, n) {
  if (w.trip) return 'That wagon is on the road.';
  const c = w.cargo.find((x) => x.id === id);
  if (!c) return 'Not on the wagon.';
  n = Math.min(n, c.n); c.n -= n; CH.invAdd(S.inv, id, n);
  if (!c.n) w.cargo.splice(w.cargo.indexOf(c), 1);
  return null;
}
// Where a wagon can go from where it stands, how long it takes and how dangerous the road is.
export function routes(S, from, now) {
  const out = [];
  for (const p of PLACES_OPEN(S)) if (p !== from) out.push({ id: p, name: placeName(p), days: Math.max(0.5, travelDays(from, p)), danger: routeDanger(S, from, p, now), off: false, open: true });
  for (const [id, R] of Object.entries(REGIONS)) {
    const why = regionClosed(S, id, now);
    out.push({ id, name: R.name, days: R.days + (from === 'erantel' ? 0 : 1), danger: R.danger + warDanger(S, now) * (R.nation === 'empire' ? 1 : 0.3), off: true, open: !why, why });
  }
  return out;
}
function PLACES_OPEN(S) { return PLACE_IDS.filter((p) => p !== 'greenclaw' || (S.factions.lizardmen || 0) >= 10); }
function warDanger(S, now) { const d = day(now); return d >= 145 && d <= 165 ? 0.2 : 0; }
export function regionClosed(S, id, now) {
  const R = REGIONS[id], d = day(now);
  if (R.nation === 'empire' && d >= 150 && d <= 163 && realmNow(S) === 'kingdom') return 'The border is closed: the Empire\'s army is on the march.';
  if (R.nation === 'kingdom' && S.flags['kingdom.fallen']) return 'The Re-Estize Kingdom is no more, and its royal capital is in ruins.';
  // the Sorcerer Kingdom's war on it (sim/director.js kingdom_war): its gates are shut to anyone from E-Rantel
  if (R.nation === 'kingdom' && S.flags['kingdom.war']) return 'The Re-Estize Kingdom is at war with the Sorcerer Kingdom, and its gates are shut to anyone from E-Rantel.';
  return null;
}
function routeDanger(S, a, b, now) {
  let d = 0.08;
  if (a === 'greenclaw' || b === 'greenclaw') d = 0.22;
  if ((a === 'carne' || b === 'carne') && !S.flags['carne.raided'] && day(now) < 2) d = 0.2;
  return d + warDanger(S, now) * 0.4;
}
// Unit price paid at a destination for your goods (a caravan sells in bulk, a little under market).
export function sellAt(S, dest, id, inPerson = false) {
  const it = ITEMS[id], cat = categoryOf(it), R = REGIONS[dest];
  const base = R ? (R.wants[cat] || 1) * (R.sells[id] ? 0.6 : 1) : priceFactor(S, dest, cat) * (it.import ? 1.3 : 1) * (LOCAL_GOODS[dest]?.[id] ? 0.7 : 1);
  return Math.max(0, Math.round(it.value * 0.8 * base * (inPerson ? 1.1 : 1)));
}
// What you can buy cheaply at a destination to bring back.
export function goodsAt(dest) {
  const list = REGIONS[dest]?.sells || LOCAL_GOODS[dest] || {};
  return Object.entries(list).filter(([id]) => ITEMS[id]).map(([id, m]) => ({ id, price: Math.max(1, Math.round(ITEMS[id].value * m)) }));
}
// Plan a trip: guards are hired mercenaries paid for the whole round trip; escorts are your own followers.
export function caravanPlan(S, w, dest, o = {}, now = S.t) {
  const r = routes(S, w.at, now).find((x) => x.id === dest);
  const problems = [];
  if (!r) return { problems: ['There is no road there from here.'] };
  if (!r.open) problems.push(r.why);
  if (w.trip) problems.push('That wagon is already on the road.');
  const guards = o.guards || 0, escorts = o.ride ? [] : (o.escorts || []).filter((id) => S.companions[id]);
  const wages = Math.round(guards * GUARD_WAGE * r.days * 2);
  const budget = Math.max(0, Math.round(o.budget || 0));
  if (S.coin < wages + budget) problems.push(`You need ${fmt(wages + budget)} (guards' wages${budget ? ' and the buying money' : ''}).`);
  if (REGIONS[dest]?.humansOnly && escorts.some((id) => S.companions[id].race !== 'human')) problems.push('The Theocracy turns back anyone who is not human.');
  const value = w.cargo.reduce((a, c) => a + sellAt(S, dest, c.id) * c.n, 0);
  // riding along, you and the companions with you are its escorts
  const riders = o.ride ? [S.player, ...S.party.map((id) => S.companions[id]).filter((c) => c && !c.waitAt && !c.caravan)] : escorts.map((id) => S.companions[id]);
  const strength = guards * 8 + riders.reduce((a, c) => a + CH.totalLevel(c) * 2, 0);
  const threat = 12 + r.danger * 60 + value / 400;
  const cover = 1.4 - Math.min(1.2, strength / threat);
  const risk = clamp(r.danger * cover * ambushK(S), 0.01, 0.9); // (more or fewer ambushes by the world's difficulty: rpg/difficulty.js)
  if (o.ride && !canRide(w.at, dest)) problems.push('There is no road there to ride along.');
  // riding to a land beyond the map: the road to the edge of the borderlands is as safe as any road here, and
  // the long road beyond carries the land's own danger
  const mapRisk = r.off ? clamp(0.08 * cover, 0.01, 0.9) : risk;
  const total = r.off && o.ride ? 1 - (1 - mapRisk) * (1 - risk) : risk;
  return { dest, name: r.name, days: r.days, danger: r.danger, wages, budget, guards, escorts, value, risk, mapRisk, total, problems, off: r.off, ride: !!o.ride };
}
export function sendCaravan(S, w, plan, now, rng = Math.random) {
  if (plan.problems.length) return plan.problems[0];
  S.coin -= plan.wages + plan.budget;
  w.trip = { from: w.at, to: plan.dest, depart: now, arrive: now + plan.days * DAY, back: now + plan.days * 2 * DAY, days: plan.days, guards: plan.guards, escorts: plan.escorts, budget: plan.budget, risk: plan.risk, danger: plan.danger, stage: 'out' };
  if (plan.off) w.trip.off = true;
  if (plan.ride) { w.trip.mapRisk = plan.mapRisk ?? plan.risk; w.trip.ride = rideLeg('out', w.at, plan.dest, w.trip.mapRisk, rng); }
  else loneRoll(w.trip, ['out', 'back'], rng);
  for (const id of plan.escorts) { const c = S.companions[id]; if (c) { c.caravan = w.id; c.waitAt = null; } }
  return null;
}
// Who waits for a wagon on the road where nobody sees it: as game/lonewagon.js draws them when you are there.
// Robbers of the borderlands on the map, more of them the more guards it has; beyond it, the land's own ambush
// (rpg/travel.js ambushParty). Their level: its escorts', or the road's danger with no escorts.
export function robbersFor(S, w, leg, rng) {
  const T = w.trip, esc = (T.escorts || []).map((id) => S.companions[id]).filter(Boolean);
  const lvl = esc.length ? esc.reduce((a, c) => a + CH.totalLevel(c), 0) / esc.length : Math.max(3, Math.min(12, Math.round(3 + (T.danger ?? REGIONS[T.to]?.danger ?? 0.25) * 20)));
  const a = T.amb?.[leg], p = a ? loneLeg(T, leg).parts[a.part] : null;
  if (p?.kind === 'road') return ambushParty(p.region, lvl, rng, S).members;
  const n = Math.max(2, Math.min(7, 2 + Math.floor((T.guards || 0) / 2) + esc.length + Math.floor(rng() * 2))), out = [];
  for (let i = 0; i < n; i++) out.push([i === n - 1 && n >= 3 ? 'bandit_archer' : 'bandit', Math.max(2, Math.min(40, Math.round(lvl + rng() * 2.5 - 1.5)))]);
  if (lvl >= 10) out[0] = ['merc_captain', Math.max(MONSTERS.merc_captain.lvl, Math.round(lvl))];
  return out;
}
// An ambush on the road with nobody there to see it: the wagon's guards and escorts fight the robbers with the
// battle engine (rpg/combat.js fightUnseen), blow by blow, as they would in front of you. Guards killed in it are
// gone; escorts come out of it as hurt as it left them; if the robbers win, they loot it.
function ambush(S, w, rng, log, leg = T0(w)) {
  const T = w.trip, road = leg === 'back' ? `on the road home from ${placeName(T.to)}` : `on the road to ${placeName(T.to)}`;
  const members = robbersFor(S, w, leg, rng), thieves = members.every(([m]) => /bandit|merc/.test(m));
  const foes = thieves ? 'robbers' : 'attackers';
  const guards = Array.from({ length: T.guards || 0 }, (_, i) => Object.assign(unitFromMonster('mercenary', 'ally', { lvl: MONSTERS.mercenary.lvl, name: 'Hired guard', uid: `wguard_${i}` }), { hired: i }));
  const escorts = (T.escorts || []).map((id) => S.companions[id] && S.companions[id].hp > 0 ? Object.assign(unitFromChar(S.companions[id], 'ally', { uid: `wesc_${id}` }), { comp: id }) : null).filter(Boolean);
  const defenders = [...guards, ...escorts];
  const frac = (n) => (thieves ? n : n * 0.6); // the dead and the wild wreck and scatter; robbers carry off
  if (!defenders.length) {
    robWagon(S, w, frac(0.75), [], leg === 'out');
    log.push(`${w.name} was ${thieves ? 'robbed' : 'overrun'} ${road}: ${foes} stopped it with nobody there to fight them, and about ${Math.round(frac(0.75) * 100)}% of the goods are gone.`);
    return;
  }
  const r = fightUnseen(defenders, members.map(([m, l], i) => unitFromMonster(m, 'enemy', { lvl: l, uid: `wfoe_${i}` })), Math.floor(rng() * 1e9) + 1, { title: `${w.name}, ${road}` });
  const dead = r.allies.filter((u) => u.hired != null && !u.alive).length;
  T.guards = Math.max(0, (T.guards || 0) - dead);
  for (const u of r.allies) if (u.comp) { const c = S.companions[u.comp]; if (!c) continue; if (u.alive) c.hp = Math.max(1, Math.round(u.hp)); else { c.hp = 1; c.injured = true; } }
  const fell = dead ? ` ${dead === 1 ? 'One guard' : `${dead} guards`} died in the fight.` : '';
  const down = r.enemies.filter((u) => !u.alive).length;
  if (r.won) { log.push(`${w.name} was ambushed ${road} by ${members.length} ${foes}. ${guards.length ? 'Its guards' : 'Its escorts'} fought them off (${down} of them down).${fell}`); return; }
  const f = frac(r.allies.some((u) => u.alive) ? 0.35 : 0.75);
  robWagon(S, w, f, [], leg === 'out');
  log.push(`${w.name} was ${thieves ? 'robbed' : 'overrun'} ${road}: ${members.length} ${foes} won the fight with ${guards.length ? 'its guards' : 'its escorts'}, and about ${Math.round(f * 100)}% of the goods are gone.${fell}`);
}
const T0 = (w) => (w.trip?.stage === 'back' ? 'back' : 'out');
// Sell the cargo where the wagon stands and spend the budget on return goods.
export function tradeAtDest(S, w, dest, inPerson, log) {
  let got = 0;
  for (const c of w.cargo) { got += sellAt(S, dest, c.id, inPerson) * c.n; if (!REGIONS[dest]) tradeImpact(S, dest, ITEMS[c.id], c.n, true); }
  const sold = w.cargo.reduce((a, c) => a + c.n, 0);
  w.cargo = [];
  const tax = Math.round(got * (REGIONS[dest] ? 0.08 : 0.05));
  got -= tax;
  let budget = w.trip?.budget || 0;
  const goods = goodsAt(dest).sort((a, b) => (ITEMS[b.id].value / b.price) - (ITEMS[a.id].value / a.price));
  let bought = 0;
  for (const g of goods) {
    const n = Math.min(Math.floor(budget / goods.length / g.price) || Math.floor(budget / g.price), WAGON_CAP - cargoCount(w));
    if (n <= 0) continue;
    budget -= n * g.price; bought += n;
    const c = w.cargo.find((x) => x.id === g.id); if (c) c.n += n; else w.cargo.push({ id: g.id, n });
  }
  if (w.trip) w.trip.budget = 0;
  if (sold) log.push(`${w.name} sold ${sold} goods at ${placeName(dest)} for ${fmt(got)} after ${REGIONS[dest] ? 'tolls' : 'guild tax'} (${fmt(tax)}).${bought ? ` Bought ${bought} goods to bring back.` : ''}`);
  return { got: got + budget, sale: got, left: budget, bought };
}
// Wagons on the road arrive, trade and come home. Money is paid to you when the wagon returns.
// live: the wagons drawn near you (game/lonewagon.js), whose robbers you may meet in person: left to it.
export function caravanTick(S, now, rng, live = null) {
  const log = [];
  for (const w of biz(S).wagons) {
    const T = w.trip;
    if (!T || T.ride) continue; // a wagon you ride with moves on the map (game/convoy.js)
    if (live?.has(w.id)) continue;
    if (T.halt) loneSettle(S, w, rng, log, now); // stopped by robbers with you there, and you went: the guards fight it out
    if (T.amb) for (const leg of ['out', 'back']) { const t = loneAmbushT(T, leg); if (t != null && now >= t) { ambush(S, w, rng, log, leg); T.amb[leg].done = true; } }
    if (T.stage === 'out' && now >= T.arrive && REGIONS[T.to] && regionClosed(S, T.to, now)) { // shut since it set out: home with its cargo
      log.push(`${w.name} finds ${placeName(T.to)} shut against it, and turns for home with its cargo unsold.`);
      sendHome(S, w, now, rng);
      continue;
    }
    if (T.stage === 'out' && now >= T.arrive) {
      if (!T.amb && rng() < T.risk) ambush(S, w, rng, log); // sent before wagons kept a timetable: rolled as it arrives
      const r = tradeAtDest(S, w, T.to, false, log);
      T.purse = r.got;
      T.stage = 'back';
    }
    if (T.stage === 'back' && now >= T.back) {
      if (!T.amb && rng() < T.risk * 0.7) ambush(S, w, rng, log);
      S.coin += T.purse || 0;
      log.push(`${w.name} is back at ${placeName(T.from)}${T.purse ? ` and pays over ${fmt(T.purse)}` : ''}${w.cargo.length ? `, with ${cargoCount(w)} goods aboard` : ''}.`);
      // escorts wait for you where the wagon stops
      for (const id of T.escorts) { const c = S.companions[id]; if (c) { delete c.caravan; c.waitAt = { town: T.from, place: placeName(T.from) }; } }
      w.at = T.from; w.trip = null;
    }
  }
  return log;
}

// ---------------------------------------------------------------------------- riding with a wagon
// A wagon sent to another town on this map can take you along (game/convoy.js moves it): it keeps to the roads,
// robbers may wait on the way with the same odds as for a wagon alone (you and your companions counted among its
// defenders), and at the far end you sell in person and are paid at once.
// Where each town's road begins: the towns on this map a road joins.
export const STOPS = { erantel: [745, 600], waystation: [602, 572], carne: [470, 476], hollin: [330, 444], greenclaw: [262, 200] };
// Where each road leaves the map, a few paces short of the edge: a wagon bound for a land beyond the borderlands
// rolls this far on the map, and crosses from here (game.js wagonCross); on the way home it comes back in here.
export const EDGE_STOPS = { edge_w: [10, 712], edge_e: [1013, 690], edge_s: [618, 1015], mountains: [690, 62] };
const LINKS = [
  [[470, 450], [470, 476]], // Carne's two roads meet across the village
  // through E-Rantel: from the North Gate (where the road from Carne comes in) down the main streets to the
  // central square, and out by the West, East and South Gates
  [[745, 600], [745, 700]], [[623, 700], [745, 700]], [[867, 700], [745, 700]], [[745, 798], [745, 700]],
];
export const stopOf = (id) => STOPS[id] || (REGIONS[id] && EDGE_STOPS[REGIONS[id].edge]) || null;
export const isAbroad = (id) => !!REGIONS[id];
export const canRide = (a, b) => a !== b && !!stopOf(a) && !!stopOf(b) && !(isAbroad(a) && isAbroad(b));
// The shortest way between two places along the roads, as points [x, z]: a town's road end, or the stop at the
// edge of the map where the road to a land beyond it leaves.
export function roadRoute(from, to) { return canRide(from, to) ? stopRoute(from, to) : null; }
// The same between any two places with a stop, two lands beyond the map included (a wagon sent alone from one
// to another crosses the borderlands between their roads' edges).
function stopRoute(from, to) {
  if (from === to || !stopOf(from) || !stopOf(to)) return null;
  const k = (p) => p[0] + ',' + p[1], adj = new Map(), pt = new Map();
  const edge = (a, b) => { for (const [p, q] of [[a, b], [b, a]]) { pt.set(k(p), p); if (!adj.has(k(p))) adj.set(k(p), []); adj.get(k(p)).push([k(q), Math.hypot(q[0] - p[0], q[1] - p[1])]); } };
  for (const r of ROADS) for (let i = 0; i + 1 < r.pts.length; i++) edge(r.pts[i], r.pts[i + 1]);
  for (const [a, b] of LINKS) edge(a, b);
  const src = k(stopOf(from)), dst = k(stopOf(to)), dist = new Map([[src, 0]]), prev = new Map(), open = new Set([src]);
  while (open.size) {
    let u = null; for (const n of open) if (u == null || dist.get(n) < dist.get(u)) u = n;
    open.delete(u);
    if (u === dst) break;
    for (const [v, w] of adj.get(u) || []) { const d = dist.get(u) + w; if (d < (dist.get(v) ?? Infinity)) { dist.set(v, d); prev.set(v, u); open.add(v); } }
  }
  if (!dist.has(dst)) return null;
  const out = []; for (let n = dst; n; n = prev.get(n)) out.unshift(pt.get(n));
  return out;
}
export const routeLength = (pts) => pts.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
// One leg of a ride: how far along the road (s, in paces) and where robbers wait, if they do (a third to four
// fifths of the way). The way back is a little safer, as for a wagon alone.
export function rideLeg(dir, from, to, risk, rng = Math.random) {
  const len = routeLength(roadRoute(from, to));
  return { dir, s: 0, len, ambushAt: rng() < (dir === 'back' ? risk * 0.7 : risk) ? len * (0.3 + rng() * 0.45) : null, robbed: false };
}
// --- a ride to a land beyond the map: to the edge on the map, then the long road there, then home again ---------
// Who waits on the long road beyond the edge, if anyone: rolled once when you cross, with the land's own danger
// (the way home a little safer). They are met at the edge, where the road leaves the map, with your wagon there.
export function crossRoll(S, w, dir, rng = Math.random) { const T = w.trip; return rng() < (dir === 'back' ? T.risk * 0.7 : T.risk); }
// On the long road itself (world/longroad.js, game.js enterRoad), riding with it: the road's own map, the wagon
// driving it end to end with you beside it. f: where along it (0 to 1) whoever waits on it stands, or null; foes:
// who they are (rpg/travel.js ambushParty). The road's length is only known on its map (game/convoy.js plan).
export function rideRoad(S, w, dir, f = null, foes = null) {
  const T = w.trip;
  if (dir === 'back') T.stage = 'back';
  T.ride = { dir, s: 0, len: 0, road: T.to, ambushF: f, ambushAt: null, foes: f == null ? null : foes, robbed: !!T.ride?.robbed };
}
// Across: the days on the road pass, then you sell the cargo in person in the land you came to and are paid at
// once. The wagon waits there (ride.abroad) for your word: ride home with it when you go, or send it alone.
export function crossArrive(S, w, log) {
  const T = w.trip;
  const r = tradeAtDest(S, w, T.to, true, log);
  S.coin += r.got;
  T.purse = 0;
  T.ride = { dir: 'out', s: 0, len: 0, abroad: T.to, sold: true, robbed: !!T.ride?.robbed };
  return { got: r.got, sale: r.sale, left: r.left };
}
// Across to a land shut since you set out (regionClosed): the wagon is turned back at its gate unsold, and waits to
// ride home with you as if it had sold.
export function crossShut(S, w) {
  const T = w.trip;
  T.purse = 0;
  T.ride = { dir: 'out', s: 0, len: 0, abroad: T.to, sold: true, robbed: !!T.ride?.robbed };
}
// The wagon waiting for you abroad sets out home with you: the long road (game.js journey home, 'wagon'), then
// the road on the map from the edge to the town it came from.
export function rideHomeFromAbroad(S, w, rng = Math.random) {
  const T = w.trip;
  T.stage = 'back';
  T.ride = rideLeg('back', T.to, T.from, T.mapRisk ?? 0.08, rng);
}
// A wagon of yours waiting for you in this land beyond the map, if any.
// At the edge, you change your mind: it goes home with the goods unsold, and the buying money comes back to you.
export function turnBack(S, w, rng = Math.random) {
  const T = w.trip;
  S.coin += T.budget || 0; T.budget = 0;
  T.stage = 'back';
  T.ride = rideLeg('back', T.to, T.from, T.mapRisk ?? T.risk, rng);
}
export const wagonWaiting = (S, region) => biz(S).wagons.find((w) => w.trip?.ride?.abroad === region) || null;
// The robbers got at the wagon (you fled, or fell): they take frac of the goods, and of the buying money if it
// has not been spent yet.
export function robWagon(S, w, frac, log, out = w.trip?.ride?.dir === 'out') {
  const T = w.trip;
  for (const c of w.cargo) c.n = Math.floor(c.n * (1 - frac));
  w.cargo = w.cargo.filter((c) => c.n > 0);
  if (T && out) T.budget = Math.floor(T.budget * (1 - frac));
  if (T?.ride) T.ride.robbed = true;
  log.push(`The robbers looted ${w.name}: about ${Math.round(frac * 100)}% of the goods are gone.`);
}
// The wagon you rode with pulls in. Out: you sell the cargo yourself (a tenth more than it gets alone), spend the
// buying money, and are paid at once; then rideBack, sendHome or keepAt. Back home: it is unloaded where it stands.
export function rideArrive(S, w, log) {
  const T = w.trip;
  if (T.ride.dir === 'out') {
    const r = tradeAtDest(S, w, T.to, true, log);
    S.coin += r.got;
    T.purse = 0; T.ride.sold = true; // it waits there for your word (game/convoy.js decide)
    return { got: r.got, sale: r.sale, left: r.left };
  }
  log.push(`${w.name} is back at ${placeName(T.from)}${w.cargo.length ? ` with ${cargoCount(w)} goods aboard` : ''}.`);
  w.at = T.from; w.trip = null;
  return { home: true };
}
export function rideBack(S, w, rng = Math.random) { const T = w.trip; T.stage = 'back'; T.ride = rideLeg('back', T.to, T.from, T.risk, rng); }
export function sendHome(S, w, now, rng = Math.random) { const T = w.trip; T.ride = null; T.stage = 'back'; T.purse = 0; T.back = now + (T.days || 1) * DAY; T.backFrom = now; T.lone = null; T.halt = null; T.amb = { out: null, back: null }; loneRoll(T, ['back'], rng); }
export function keepAt(S, w) { w.at = w.trip.to; w.trip = null; }
// You leave a wagon you were riding with to go on alone, from wherever it stands on the road.
export function sendOn(S, w, now, rng = Math.random) {
  const T = w.trip, R = T.ride, days = T.days || 1;
  if (R.sold) { sendHome(S, w, now, rng); return; } // already traded at the far end: it only has to come home
  // bound beyond the map, the long road is still all ahead of it on the way out; on the way home it is past
  const left = T.off ? (R.dir === 'out' ? 1 : Math.max(0.03, (1 - R.s / Math.max(1, R.len)) * 0.15)) : Math.max(0.1, 1 - R.s / Math.max(1, R.len));
  T.ride = null; T.halt = null;
  // it goes on from where it stands: on the road across the borderlands, or at its edge with the long road ahead
  const leg = R.dir === 'out' ? 'out' : 'back', parts = leg === 'out' ? loneParts(T.from, T.to) : loneParts(T.to, T.from);
  const mi = parts.findIndex((p) => p.kind === 'map'), edge = T.off && leg === 'out' && R.s >= (R.len || 0) - 0.5;
  const part = edge ? parts.findIndex((p) => p.kind === 'road' && p.region === T.to) : mi;
  T.lone = part >= 0 ? { leg, part, s: edge ? 0 : Math.max(0, R.s || 0), t: now } : null;
  T.amb = { out: null, back: null };
  if (R.dir === 'out') { T.arrive = now + days * left * DAY; T.back = T.arrive + days * DAY; loneRoll(T, ['out', 'back'], rng); }
  else { T.stage = 'back'; T.purse = 0; T.back = now + days * left * DAY; T.backFrom = now; loneRoll(T, ['back'], rng); }
}

// ---------------------------------------------------------------------------- a wagon sent alone, on the road
// A wagon you do not ride with still keeps to the roads (game/lonewagon.js draws it), on a timetable read off its
// trip. It sets out at once at a horse's walking pace (HORSE paces a game second: 2.4 a second at the clock's usual
// twenty times), stands at the far town until its goods are sold (T.arrive), and sets out for home so as to pull
// in as it pays you (T.back). Bound for a land beyond the map, it rolls to the edge of the borderlands and the
// long road there takes the rest of the days, out and back. Whoever waits for it was rolled as it set out
// (loneRoll), at a point on the leg's most dangerous stretch (the long road to a land beyond the map, or the road
// itself here): met in person if you are near when it gets there (game/lonewagon.js), settled by the dice if not.
export const HORSE = 0.12;
// The stretches of one leg, in order: the long road in from a land beyond the map, the road across the
// borderlands, the long road out to a land beyond it.
export function loneParts(from, to) {
  const out = [];
  if (isAbroad(from)) out.push({ kind: 'road', region: from, dir: 'in' });
  const route = stopRoute(from, to), len = route ? routeLength(route) : 0;
  if (len >= 1) out.push({ kind: 'map', from, to, route, len });
  if (isAbroad(to)) out.push({ kind: 'road', region: to, dir: 'out' });
  return out;
}
const fullOf = (p) => (p.kind === 'map' ? p.len : 1);
// When each stretch of a leg begins and ends (t0, t1), and where on it the wagon begins (s0: paces along the road
// across the borderlands, or a fraction of a long road). The road here is driven at a horse's pace and the long
// roads share the rest of the leg's time. With no long road the time over is spent standing at the far town:
// before the drive home, or after pulling in when it was sent on from partway (T.lone, sendOn) or held up by
// robbers.
export function loneLeg(T, leg) {
  const parts = leg === 'out' ? loneParts(T.from, T.to) : loneParts(T.to, T.from);
  const start = leg === 'out' ? T.depart : (T.backFrom ?? T.arrive), end = leg === 'out' ? T.arrive : T.back;
  const A = T.lone?.leg === leg && parts[T.lone.part] ? T.lone : null, k0 = A ? A.part : 0, sA = A ? A.s : 0;
  let t = A ? A.t : start;
  const rest = parts.slice(k0), first = (p, i) => (i === 0 ? Math.min(sA, fullOf(p)) : 0);
  const drive = rest.reduce((a, p, i) => a + (p.kind === 'map' ? (p.len - first(p, i)) / HORSE : 0), 0);
  const roads = rest.reduce((a, p, i) => a + (p.kind === 'road' ? 1 - first(p, i) : 0), 0);
  let slack = Math.max(0, end - t - drive);
  if (!roads && leg === 'back' && !A) t += slack;
  // in a land beyond the map it stands a while in the town, selling its goods before the way home (out: the end of
  // the leg; back: before it sets out), and the long roads have the rest of the time
  const stay = roads ? landStay(slack) : 0;
  if (stay && leg === 'out' && parts[parts.length - 1].kind === 'road') slack -= stay;
  else if (stay && leg === 'back' && parts[0].kind === 'road' && !A) { t += stay; slack -= stay; }
  const out = parts.map((p, i) => {
    if (i < k0) return { ...p, s0: fullOf(p), t0: -Infinity, t1: -Infinity }; // behind it already
    const s0 = first(p, i - k0), dur = p.kind === 'map' ? (p.len - s0) / HORSE : roads ? (slack * (1 - s0)) / roads : 0;
    const q = { ...p, s0, t0: t, t1: t + dur };
    t += dur;
    return q;
  });
  return { parts: out, start, end };
}
// How long a wagon sent alone stands in a land beyond the map on each side of its stay there: a fifth of the time
// the long roads would have had, up to half a day.
export const landStay = (slack) => Math.min(DAY / 2, slack * 0.2);
// Standing in a land beyond the map (at the end of the long road out, or before the long road home)? Its id.
export function loneInLand(at) {
  if (!at || at.kind !== 'road' || at.moving || at.halted) return null;
  return (at.dir === 'out' && at.s >= 1) || (at.dir === 'in' && at.s <= 0) ? at.region : null;
}
// Where a wagon sent alone is at a moment: its leg and stretch, how far along it (s, as in loneLeg), and whether
// it is moving. null when it is home, or riding with you.
export function loneAt(T, now) {
  if (!T || T.ride) return null;
  const leg = T.halt?.leg || (T.stage === 'back' || now >= T.arrive ? 'back' : 'out');
  const { parts } = loneLeg(T, leg);
  if (!parts.length) return null;
  if (T.halt && parts[T.halt.part]) return { leg, part: T.halt.part, ...parts[T.halt.part], s: T.halt.s, moving: false, halted: true };
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (p.t1 === -Infinity) continue;
    if (now < p.t0) return { leg, part: i, ...p, s: p.s0, moving: false };
    if (now <= p.t1) { const f = p.t1 > p.t0 ? (now - p.t0) / (p.t1 - p.t0) : 1; return { leg, part: i, ...p, s: p.s0 + (fullOf(p) - p.s0) * f, moving: true }; }
  }
  const i = parts.length - 1;
  return { leg, part: i, ...parts[i], s: fullOf(parts[i]), moving: false };
}
// Where it is, in words (the Business screen).
export function loneWhere(T, now) {
  const at = loneAt(T, now);
  if (!at) return '';
  if (at.halted) return 'stopped on the road by robbers';
  const land = loneInLand(at);
  if (land) return at.leg === 'out' ? `standing in ${placeName(land)}, selling its goods` : `in ${placeName(land)}, ready to set out for home`;
  if (at.kind === 'road') return `on the long road ${at.dir === 'out' ? 'to' : 'from'} ${placeName(at.region)}, ${Math.round(at.s * 100)}% of the way`;
  const full = at.s >= at.len - 0.5, there = (id) => (isAbroad(id) ? `the edge of the borderlands, where the road to ${placeName(id)} leaves` : placeName(id));
  if (!at.moving) return full ? `standing at ${there(at.to)}${at.leg === 'out' && !isAbroad(at.to) ? ', selling its goods' : ''}` : `standing at ${there(at.from)}${at.leg === 'back' ? ', ready to set out for home' : ''}`;
  return `on the road to ${there(at.to)}, ${Math.round((at.s / at.len) * 100)}% of the way`;
}
// Who waits for it, and where: rolled as it sets out, for the way out and the way home (a little safer), each a
// third to four fifths of the way along the leg's most dangerous stretch (the long road to or from the land beyond
// the map, else the road here). Sent on from partway, the point is on what is still ahead of it.
export function loneRoll(T, legs, rng = Math.random) {
  T.amb ||= { out: null, back: null };
  for (const leg of legs) {
    const parts = leg === 'out' ? loneParts(T.from, T.to) : loneParts(T.to, T.from);
    let k = parts.findIndex((p) => p.kind === 'road' && p.region === T.to);
    if (k < 0) k = parts.findIndex((p) => p.kind === 'road');
    if (k < 0) k = parts.findIndex((p) => p.kind === 'map');
    const A = T.lone?.leg === leg ? T.lone : null;
    if (k < 0 || (A && A.part > k)) { T.amb[leg] = null; continue; }
    const hit = rng() < (leg === 'back' ? T.risk * 0.7 : T.risk);
    let f = 0.3 + rng() * 0.45;
    if (A && A.part === k) { const s = A.s / fullOf(parts[k]); f = s + (1 - s) * f; }
    T.amb[leg] = hit ? { part: k, f, done: false } : null;
  }
}
// When it comes to where they wait (null if nobody does, or it is past).
export function loneAmbushT(T, leg) {
  const a = T.amb?.[leg];
  if (!a || a.done) return null;
  const p = loneLeg(T, leg).parts[a.part];
  if (!p || p.t0 === -Infinity) return null;
  const full = fullOf(p), at = a.f * full;
  return at <= p.s0 ? p.t0 : p.t0 + ((p.t1 - p.t0) * (at - p.s0)) / (full - p.s0);
}
// Stopped by robbers where it stands (game/lonewagon.js: you are there to see it).
export function loneHalt(T, at, now) { T.halt = { leg: at.leg, part: at.part, s: at.s, t: now }; if (T.amb?.[at.leg]) T.amb[at.leg].done = true; }
// It rolls on from where it was stopped. If what is left of the way can no longer be done by when it was due, it
// is due that much later (out: its sale and its return both).
export function loneResume(T, now) {
  const H = T.halt;
  if (!H) return;
  T.halt = null;
  T.lone = { leg: H.leg, part: H.part, s: H.s, t: now };
  const { parts } = loneLeg(T, H.leg);
  const need = parts.reduce((a, p, i) => a + (i >= H.part && p.kind === 'map' ? (p.len - (i === H.part ? H.s : 0)) / HORSE : 0), 0);
  const late = now + need - (H.leg === 'out' ? T.arrive : T.back);
  if (late > 0) { if (H.leg === 'out') T.arrive += late; T.back += late; }
}
// Where they wait, with nobody there to see: the dice, as ever.
export function loneDice(S, w, leg, rng, log) { ambush(S, w, rng, log, leg); if (w.trip.amb?.[leg]) w.trip.amb[leg].done = true; }
// You were not there to the end: the guards fight it out (the dice, as for any wagon alone), and it rolls on.
export function loneSettle(S, w, rng, log, now) {
  const T = w.trip;
  ambush(S, w, rng, log, T.halt.leg);
  loneResume(T, now);
}

// ============================================================================ military service
export const ARMIES = {
  kingdom: {
    name: 'the Royal Army of Re-Estize', officer: 'guard_captain', faction: 'crown',
    ranks: [{ name: 'Levy', pay: 5, merit: 0, lvl: 1 }, { name: 'Soldier', pay: 11, merit: 15, lvl: 3 }, { name: 'Sergeant', pay: 24, merit: 45, lvl: 6 }, { name: 'Lieutenant', pay: 48, merit: 100, lvl: 10 }, { name: 'Captain', pay: 95, merit: 200, lvl: 15 }],
    missions: ['road_patrol', 'katze_watch', 'border_skirmish'],
  },
  empire: {
    name: 'the Imperial army (mercenary contract)', officer: 'way_keeper', faction: 'empire',
    ranks: [{ name: 'Hired Blade', pay: 15, merit: 0, lvl: 4 }, { name: 'Veteran', pay: 32, merit: 30, lvl: 8 }, { name: 'Mercenary Captain', pay: 75, merit: 90, lvl: 13 }],
    missions: ['kingdom_patrol', 'katze_watch'],
  },
};
// Can the player sign up with this army now? ctx: { acceptance, exposed, now }
export function enlistCheck(S, army, ctx = {}) {
  const A = ARMIES[army], problems = [], d = day(ctx.now ?? S.t);
  if (S.service?.army) problems.push(`You already serve ${ARMIES[S.service.army].name}.`);
  if (S.flags[army + '.deserter']) problems.push('Deserters are hanged, not hired.');
  if (army === 'kingdom') {
    if (S.flags['erantel.sorcerer']) problems.push('The Royal Army has left E-Rantel. It belongs to the Sorcerer King now.');
    if (S.flags['kingdom.army.broken']) problems.push('The Royal Army was destroyed at Katze. There is nothing left to join.');
    if (ctx.exposed > 0.3 && ctx.acceptance !== 'accepted' && (ctx.standing ?? 0) < NEEDS.kingdomArmy) problems.push(`The Royal Army only takes humans, or a monster that has proved itself (standing ${NEEDS.kingdomArmy}; yours: ${Math.round(ctx.standing ?? 0)}).`);
  }
  if (army === 'empire') {
    if (!S.arcsDone?.ultimatum) problems.push('The Empire is not hiring here yet.');
    if (d > 163) problems.push('The war is over. The Imperial officer has gone home.');
    if (ctx.exposed > 0.3 && ctx.acceptance === 'hostile' && (ctx.standing ?? 0) < NEEDS.empireArmy) problems.push(`"We hire swords, not monsters. Not unless you've made a name for yourself." (standing ${NEEDS.empireArmy}; yours: ${Math.round(ctx.standing ?? 0)})`);
  }
  if (CH.totalLevel(S.player) < A.ranks[0].lvl) problems.push(`Level ${A.ranks[0].lvl} needed.`);
  return { problems };
}
export function enlist(S, army, now) {
  const past = S.service?.past || {};
  S.service = { army, rank: 0, merit: 0, since: now, lastReport: now, owed: 0, orders: null, past };
  S.factions[ARMIES[army].faction] = clamp((S.factions[ARMIES[army].faction] || 0) + 3, -100, 100);
}
export function rankName(S) { const s = S.service; return s?.army ? ARMIES[s.army].ranks[s.rank].name : null; }
export function promotionCheck(S) {
  const s = S.service, A = ARMIES[s?.army];
  if (!A) return { problems: ['You are not enlisted.'] };
  const next = A.ranks[s.rank + 1];
  if (!next) return { problems: ['There is no higher rank for you here.'] };
  const problems = [];
  if (s.merit < next.merit) problems.push(`${next.merit} merit needed (you have ${s.merit}).`);
  if (CH.totalLevel(S.player) < next.lvl) problems.push(`Level ${next.lvl} needed.`);
  return { next, problems };
}
export function promote(S) { const q = promotionCheck(S); if (q.problems.length) return q.problems[0]; S.service.rank++; return null; }
export function addMerit(S, n) { if (S.service?.army) S.service.merit += n; }
// Reporting in: collect your pay, and the officer knows you have not run off.
export function reportIn(S, now) {
  const s = S.service;
  if (!s?.army) return 0;
  const pay = Math.round(s.owed);
  S.coin += pay; s.owed = 0; s.lastReport = now;
  return pay;
}
export function discharge(S, now, how = 'honour') {
  const s = S.service;
  if (!s?.army) return;
  const army = s.army;
  s.past = { ...(s.past || {}), [army]: Math.max(s.merit, s.past?.[army] || 0) };
  if (how === 'desert') { S.flags[army + '.deserter'] = now; S.factions[ARMIES[army].faction] = clamp((S.factions[ARMIES[army].faction] || 0) - 25, -100, 100); }
  else if (how === 'honour') S.coin += Math.round(s.owed);
  S.service = { army: null, past: s.past, veteran: s.veteran };
}
// One day of service: pay accrues; a soldier who stops reporting for two weeks has deserted.
export function serviceDaily(S, now) {
  const s = S.service, log = [];
  if (!s?.army) return log;
  s.owed += ARMIES[s.army].ranks[s.rank].pay;
  const silent = now - s.lastReport;
  if (silent > 14 * DAY && !s.orders?.camp) { log.push(`You have not reported to your officer for two weeks. ${ARMIES[s.army].name[0].toUpperCase() + ARMIES[s.army].name.slice(1)} now lists you as a deserter.`); discharge(S, now, 'desert'); return log; }
  if (silent > 9 * DAY && silent <= 10 * DAY) log.push('Your officer expects you to report in soon, or you will be listed as a deserter.');
  if (s.orders?.camp && !s.orders.reported && now > s.orders.by) { log.push('You did not report to the army camp at Katze in time. You are listed as a deserter.'); discharge(S, now, 'desert'); }
  return log;
}
// Missions an officer hands out; each becomes a quest to kill a force that appears at the given place.
export const MISSIONS = {
  road_patrol: { title: 'Road patrol', desc: 'Bandits are robbing carts on the road between E-Rantel and the waystation. Find them and put an end to it.', at: { x: 660, z: 586 }, members: [['bandit', 3], ['bandit', 3], ['bandit_archer', 3], ['bandit', 4]], merit: 6, coin: 60 },
  katze_watch: { title: 'Watch on the Katze Plains', desc: 'The undead of the Katze Plains are stirring. Thin them out before the army marches through.', at: { x: 860, z: 880 }, members: [['skeleton', 4], ['skeleton', 4], ['skeleton_archer', 4], ['zombie', 5], ['ghoul', 5]], merit: 10, coin: 90 },
  border_skirmish: { title: 'Border skirmish', desc: 'An Imperial scouting party has crossed onto the eastern edge of the Katze Plains. Drive them back.', at: { x: 960, z: 820 }, members: [['imperial', 10], ['imperial', 10], ['soldier', 6]], merit: 18, coin: 200, until: 160 },
  kingdom_patrol: { title: 'Kingdom patrol', desc: 'A Kingdom patrol is scouting the eastern Katze Plains for the Royal Army. The Empire wants it gone.', at: { x: 940, z: 840 }, members: [['soldier', 6], ['soldier', 6], ['soldier', 6], ['guard', 9]], merit: 14, coin: 240, until: 160 },
};
export function missionFor(S, key, now) {
  const M = MISSIONS[key], A = ARMIES[S.service?.army];
  if (!M || !A?.missions.includes(key)) return null;
  if (M.until && day(now) >= M.until) return null;
  const mids = [...new Set(M.members.map(([m]) => m))];
  return {
    id: `mil_${key}_${day(now)}`, kind: 'kill', tpl: 'mil_' + key, title: M.title, desc: M.desc, giver: A.officer, place: 'erantel', state: 'active', posted: now, deadline: now + 6 * DAY, progress: 0,
    target: { monster: mids, n: M.members.length }, reward: { coin: M.coin, merit: M.merit, rep: { [A.faction]: 2 } }, spawn: { x: M.at.x, z: M.at.z, members: M.members }, military: S.service.army,
  };
}
// The muster for the war (a timeline event) puts the army and the nobility on notice.
export function onMuster(S, now) {
  const log = [];
  const by = (day(now) + 8) * DAY + 18 * 3600;
  if (S.service?.army === 'kingdom') { S.service.orders = { camp: 'katze', by, reported: false }; log.push('Orders: every soldier of the Royal Army is to report to the war camp on the Katze Plains within eight days.'); }
  if (S.service?.army === 'empire') { S.service.orders = { camp: 'katze', by, reported: false }; log.push('Your Imperial officer passes the word: join the Imperial lines on the east of the Katze Plains within eight days.'); }
  if (S.title && S.title.realm === 'kingdom') { S.title.levy = { by, choice: null }; log.push(`As ${styledName(S)}, you owe the Crown men for the war. Answer the levy in your Career menu within eight days.`); }
  return log;
}
// Deadlines on the levy: silence counts as refusal.
export function levyDaily(S, now) {
  const L = S.title?.levy, log = [];
  if (L && !L.choice && now > L.by) { answerLevy(S, 'refuse', now); log.push('You did not answer the levy. The Crown counts it as a refusal.'); }
  if (L?.choice === 'serve' && !L.done && now > L.by && !S.service?.orders?.reported && !L.reported) { L.done = true; S.factions.crown = clamp((S.factions.crown || 0) - 20, -100, 100); log.push('You promised to come to Katze in person and did not. The Crown remembers.'); }
  return log;
}
export function onCession(S, now) {
  const log = [];
  if (S.service?.army === 'kingdom') { discharge(S, now, 'honour'); log.push('With E-Rantel ceded, the Royal Army\'s garrison marches west. Your service ends.'); }
  if (S.title?.realm === 'kingdom' && S.title.fiefs.length) { S.title.cede = { by: now + 10 * DAY, choice: null }; log.push('Your lands now lie in the Sorcerer Kingdom. Swear fealty to the Sorcerer King and keep them, or stay loyal to the Crown and lose them (Career menu, within ten days).'); }
  return log;
}
export function cessionDaily(S, now) {
  const C = S.title?.cede;
  if (C && !C.choice && now > C.by) { answerCession(S, 'loyal'); return ['You made no choice. Your lands pass to the Sorcerer King\'s administration; you keep only your title.']; }
  return [];
}
