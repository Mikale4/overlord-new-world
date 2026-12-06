// The people of your land (rpg/estate.js): the manor's household and a family in each tenant cottage, as people
// with names who live in their cottage, work at the building that needs their hands, and know one another. The
// hands the Land tab counts are these people. Pure rules on the save state S: who lives there, who works where.
// (Invented for this game, as the land is.)
import { RNG, hashStr } from '../core/math.js';
import { BUILDINGS, lotsOf, isDone, staffing } from './estate.js';
import * as LIFE from './lifespan.js';
import * as FAM from './family.js';
import { lotRect, lotName, EST } from '../world/estate.js';

const M = ['Anselm', 'Bodo', 'Corvin', 'Detlef', 'Eckart', 'Fritz', 'Gunther', 'Hartmut', 'Ingo', 'Jakob', 'Kuno', 'Ludger', 'Malte', 'Norbert', 'Ortwin', 'Rainer', 'Siegmar', 'Thilo', 'Volker', 'Wido'];
const F = ['Alma', 'Bele', 'Christa', 'Dörte', 'Enna', 'Fine', 'Gisela', 'Hedwig', 'Imke', 'Jolanda', 'Kunigunde', 'Lore', 'Mechthild', 'Notburga', 'Ottilie', 'Rike', 'Swantje', 'Trude', 'Walburga', 'Zita'];
const SUR = ['Acker', 'Brink', 'Dorn', 'Esch', 'Fenn', 'Gehr', 'Halm', 'Kamp', 'Lehm', 'Mark', 'Ried', 'Saat', 'Torf', 'Wiese', 'Zaun', 'Heide', 'Kolb', 'Pflug', 'Scholl', 'Wurz'];

// what a hand does at each building (for what they say and the Land tab)
export const JOBS = {
  manor: 'keeps the manor', farm: 'works the fields at the farmstead', lumber: 'cuts timber at the lumber camp',
  quarry: 'cuts stone at the quarry', herbs: 'tends the herb garden', smithy: 'smelts iron at the smithy',
  apothecary: 'brews in the still-room', bakery: 'grinds and bakes at the mill', market: 'keeps the market hall',
};
export const JOB_TITLE = { farm: 'Farmhand', lumber: 'Woodcutter', quarry: 'Quarryman', herbs: 'Gardener', smithy: 'Smith', apothecary: 'Herbalist', bakery: 'Baker', market: 'Trader' };
export const JOB_TITLE_F = { quarry: 'Quarrywoman' };

const MANOR = (S) => lotsOf(S).findIndex((l) => l && l.b === 'manor' && isDone(l));

// The people who should live on the land as it stands: the manor's steward and housekeeper once it is built, and
// a family of four in each finished cottage (a couple, a grown son or daughter, and one of their brothers or
// sisters). Each cottage's family is new when the cottage is (E.fam[lot]: a count, so a cottage pulled down and
// built again gets another family). [{ id, lot, k, ... the record's fields }]
export function residents(S) {
  const E = S.estate;
  if (!E) return [];
  const out = [], mi = MANOR(S), used = new Set(), surs = new Set();
  // no two people of the land share a first name, and no two families a surname, while there are names to go round
  const first = (r, sex) => { const L = sex === 'f' ? F : M; let x = r.pick(L); for (let i = 0; i < 12 && used.has(x); i++) x = r.pick(L); used.add(x); return x; };
  const sur = (r) => { let x = r.pick(SUR); for (let i = 0; i < 12 && surs.has(x); i++) x = r.pick(SUR); surs.add(x); return x; };
  if (mi >= 0) {
    const r = new RNG(hashStr(`hh:${E.bought}`)), a = r.chance(0.5) ? 'm' : 'f', b = r.chance(0.5) ? 'm' : 'f';
    out.push({ id: 'land_hh_0', lot: mi, k: 0, sex: a, name: `${first(r, a)} ${sur(r)}`, title: 'Steward', bed: 2, age: 'old' });
    out.push({ id: 'land_hh_1', lot: mi, k: 1, sex: b, name: `${first(r, b)} ${sur(r)}`, title: 'Housekeeper', bed: 3 });
  }
  lotsOf(S).forEach((l, i) => {
    if (!isDone(l) || l.b !== 'cottage') return;
    const gen = E.fam?.[i] || 0, r = new RNG(hashStr(`fam:${E.bought}:${i}:${gen}`)), fam = sur(r);
    const kid = r.chance(0.5) ? 'm' : 'f', sib = r.chance(0.5) ? 'm' : 'f';
    ['m', 'f', kid, sib].forEach((sex, k) => {
      out.push({ id: `land_${i}_${gen}_${k}`, lot: i, k, sex, name: `${first(r, sex)} ${fam}`, title: 'Tenant', bed: k, kin: ['husband', 'wife', 'child', 'sibling'][k], family: `${i}_${gen}` });
    });
  });
  return out;
}

// Make S.npcs match: new people move in, and the people of a cottage pulled down leave (their records stay, away,
// so what was said about them stays true). Returns { came: [names], left: [names] }.
export function syncFolk(S) {
  const want = residents(S), ids = new Set(want.map((w) => w.id)), came = [], left = [], day = Math.floor((S.t || 0) / 86400);
  for (const w of want) {
    let n = S.npcs[w.id];
    if (!n) {
      const r = new RNG(hashStr(w.id));
      n = S.npcs[w.id] = {
        id: w.id, name: w.name, sex: w.sex, race: 'human', role: 'tenant', alive: true, aff: 20, trust: 10, fear: 0, met: false, mem: [], gold: r.int(5, 40), karma: 40,
        title: w.title, sched: 'tenant', traits: [], lvl: r.int(1, 3), look: { seed: w.id, ...(w.age === 'old' ? { hair: 0xb8b8b0 } : {}), ...(w.title === 'Housekeeper' ? { apron: true } : {}) },
        place: 'estate', home: 'est_lot_' + w.lot, bed: w.bed, land: { lot: w.lot, kin: w.kin || null, family: w.family || null, gen: genOf(w) }, since: S.t,
      };
      n.born = LIFE.bornFor(foundingYears(w), day);
      if (w.age === 'old') n.old = true;
      // the couple of a cottage are married to each other
      if (w.kin === 'wife') { const h = S.npcs[w.id.replace(/_1$/, '_0')]; if (h?.land) { h.land.wed = n.id; n.land.wed = h.id; } }
      came.push(n);
    } else if (n.place !== 'estate' && n.alive && !n.inParty) { n.place = 'estate'; n.away = false; came.push(n); }
  }
  for (const n of Object.values(S.npcs)) {
    if (n.role !== 'tenant' || n.place !== 'estate') continue;
    if (ids.has(n.id)) { if (movedAway(S, n)) backHome(S, n, want.find((w) => w.id === n.id)); continue; }
    if (livesOn(S, n)) continue;
    n.place = 'gone'; n.away = true; n.work = null; n.job = null; delete n.workAt; left.push(n);
  }
  return { came, left };
}
// the generation of a cottage's family a resident belongs to (residents(): family `${lot}_${gen}`)
const genOf = (w) => (w.family ? +w.family.split('_')[1] : 0);
// How old the people of a new family are when they come (years): the couple in their thirties and forties, their
// grown son or daughter and the youngest just old enough to work; the old steward, the housekeeper in her prime.
function foundingYears(w) {
  const r = new RNG(hashStr(w.id + ':age'));
  if (w.age === 'old') return r.int(58, 63);
  if (w.title === 'Housekeeper') return r.int(30, 44);
  return { husband: r.int(32, 46), wife: r.int(30, 43), child: r.int(18, 23), sibling: r.int(16, 20) }[w.kin] ?? r.int(20, 40);
}
// someone born on the land or married into another cottage: they stay while the cottage they live in stands, with
// its family (a cottage pulled down sends its people away, as it always has)
function livesOn(S, n) {
  const L = n.land, l = L && lotsOf(S)[L.lot];
  return !!(L && l && l.b === 'cottage' && isDone(l) && (S.estate.fam?.[L.lot] || 0) === (L.gen ?? 0));
}
// a founding member who married into another cottage lives by that one's standing, not their first home's
const movedAway = (S, n) => n.land?.movedFrom != null && !livesOn(S, n);
// and if that cottage comes down, they go back to the family they came from
function backHome(S, n, w) {
  const sp = S.npcs[n.land.wed];
  if (sp?.land?.wed === n.id && sp.place !== 'estate') sp.land.wed = null;
  if (sp?.place !== 'estate') n.land.wed = null;
  Object.assign(n.land, { lot: w.lot, family: w.family, gen: genOf(w) });
  delete n.land.movedFrom;
  n.home = 'est_lot_' + w.lot; n.bed = w.bed;
}
// "A, B and C"
export const andList = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0] || '');
const firstName = (n) => n.name.split(' ')[0];
// The journal's news of syncFolk: who moved in, where, and who left. [lines]
export function folkNews({ came, left }) {
  const out = [], by = (list) => { const m = new Map(); for (const n of list) { const k = n.land?.family || 'hh'; (m.get(k) || m.set(k, []).get(k)).push(n); } return [...m.values()]; };
  for (const g of by(came)) {
    if (!g[0].land?.family) { const t = andList(g.map((n) => `your ${n.title.toLowerCase()} ${n.name}`)); out.push(`${t[0].toUpperCase() + t.slice(1)} ${g.length > 1 ? 'move' : 'moves'} into the manor house.`); }
    else out.push(`The ${g[0].name.split(' ').pop()} family moves into the cottage on ${lotName(g[0].land.lot)}: ${andList(g.map(firstName))}.`);
  }
  for (const g of by(left)) out.push(g[0].land?.family ? `With their cottage gone, the ${g[0].name.split(' ').pop()} family leaves your land.` : `${andList(g.map((n) => n.name))} ${g.length > 1 ? 'leave' : 'leaves'} the manor's service.`);
  return out;
}

// Who works where today: the household first, then each family, in lot order, into the buildings that have the
// hands to run (rpg/estate.js staffing); anyone over is a spare hand. Unpaid, nobody works.
export function assignWork(S) {
  const E = S.estate;
  if (!E) return;
  const folk = folkOf(S).filter((n) => !n.inParty && (n.id.startsWith('land_hh_') || canWork(n, Math.floor((S.t || 0) / 86400))))
    .sort((a, b) => (a.id.startsWith('land_hh_') ? 0 : 1) - (b.id.startsWith('land_hh_') ? 0 : 1) || (a.land?.lot ?? 0) - (b.land?.lot ?? 0) || (a.born ?? 0) - (b.born ?? 0));
  for (const n of folkOf(S)) if (!folk.includes(n) && n.job) { n.job = null; set(n, null, null); } // too young or too old for it
  const mi = MANOR(S);
  let k = 0;
  const slots = [];
  if (!E.unpaid) for (const s of staffing(S)) if (s.ok) for (let j = 0; j < s.need; j++) slots.push(s);
  for (const n of folk) {
    if (n.id.startsWith('land_hh_')) { n.job = 'manor'; set(n, `est_lot_${mi}:work`, null); continue; } // the household keeps the house whatever else
    const s = slots[k++];
    if (!s) { n.job = null; set(n, null, null); continue; }
    n.job = s.kind;
    // the quarry is a pit, not a building: they work on its rim
    if (s.kind === 'quarry') { const r = lotRect(s.lot); set(n, null, { x: r.x0 + 1, y: EST.base + 1, z: r.cz }); }
    else set(n, `est_lot_${s.lot}:work`, null);
  }
}
function set(n, work, at) {
  if (n.work !== work) n.work = work;
  if (at) n.workAt = at; else if (n.workAt) delete n.workAt;
}
// The land's people, alive and living there.
export const folkOf = (S) => Object.values(S.npcs || {}).filter((n) => n.role === 'tenant' && n.place === 'estate' && n.alive);
// Old enough to work the land and not yet too old (the household keep the house whatever their age).
export const WORK_FROM = 16;
export function canWork(n, day) {
  if (n.born == null) return true;
  return LIFE.yearsOld(n, day) >= WORK_FROM && !n.old;
}
// The hands the land has: the household, and everyone of working age in the cottages (rpg/estate.js hands).
export function handsNow(S, day = Math.floor((S.t || 0) / 86400)) {
  return folkOf(S).filter((n) => !n.inParty && (n.id.startsWith('land_hh_') || canWork(n, day))).length;
}
// What someone of your land does, in words.
export function jobText(n) {
  if (n.id.startsWith('land_hh_')) return n.title === 'Steward' ? 'runs the manor\'s household and keeps its accounts' : 'keeps the manor house';
  return n.job ? JOBS[n.job] : 'has no work today, and does what wants doing round the cottage';
}
export function jobTitle(n) {
  if (n.id.startsWith('land_hh_')) return n.title;
  return n.job ? (n.sex === 'f' && JOB_TITLE_F[n.job]) || JOB_TITLE[n.job] || 'Tenant' : 'Tenant';
}
// A day of wages paid or not: the land's people remember (rpg/estate.js estateDaily sets E.unpaid).
export function folkDaily(S, paid) {
  for (const n of folkOf(S)) n.aff = Math.max(-100, Math.min(100, n.aff + (paid ? (n.aff < 40 ? 0.5 : 0) : -3)));
}

// ------------------------------------------------------------------------------------------ lives
// The land's families live their lives (invented, as the land is). Each day:
//   - they grow old (grey, and too old to work; the household keep the house) and in time die of it (rpg/lifespan.js);
//   - a grown man and woman of two different cottages, both unmarried, may marry, and one moves into the other's
//     cottage if it has room (a cottage holds CAP);
//   - a married couple under the age for it may have a child, born in their cottage if there is room, who grows up
//     there as your own children do (baby, child, youth), and works the land once grown;
//   - a cottage whose family have all died or gone is taken by a new family.
// rnd: 0..1. Returns { lines, died, changed } (the records that died, and those whose look or hours changed).
export const CAP = 6;
export const WED_CHANCE = 0.03;   // each day, while there is a couple who could
export const CHILD_CHANCE = 0.012; // each day, for each couple who could
export const BEAR_UNTIL = 44;     // years
const inCottage = (S, lot) => folkOf(S).filter((n) => n.land?.lot === lot && !n.id.startsWith('land_hh_'));
const freeBed = (S, lot) => { const used = new Set(inCottage(S, lot).map((n) => n.bed)); for (let b = 0; b < CAP; b++) if (!used.has(b)) return b; return CAP - 1; };
const surname = (n) => n.name.split(' ').slice(1).join(' ');
function lookFor(n, stage) {
  const L = { ...(n.look || {}) };
  delete L.baby; delete L.teen; delete L.scale;
  if (stage === 'baby') { L.baby = true; L.scale = 0.68; } else if (stage === 'child') L.scale = 0.68; else if (stage === 'youth') L.teen = true;
  return L;
}
export function folkLife(S, day, rnd = Math.random) {
  const E = S.estate, out = { lines: [], died: [], changed: [] };
  if (!E) return out;
  const folk = folkOf(S);
  for (const n of folk) {
    if (n.born == null) n.born = LIFE.bornFor(n.land?.kin === 'sibling' ? 18 : n.land?.kin === 'child' ? 20 : n.title === 'Steward' ? 60 : 35, day); // from before the land's people had ages
    if (n.land?.wed && !(S.npcs[n.land.wed]?.alive && S.npcs[n.land.wed].place === 'estate')) n.land.wed = null; // widowed, or left alone
  }
  // growing up
  for (const n of folk) {
    if (!n.land?.born) continue;
    const st = FAM.stageOf(n, day);
    if (st === n.stage) continue;
    const was = n.stage;
    n.stage = st; n.look = lookFor(n, st);
    n.sched = st === 'adult' ? 'tenant' : st;
    n.title = st === 'adult' ? 'Tenant' : st === 'youth' ? 'Tenant\'s child' : 'Child';
    out.changed.push(n);
    if (was && st === 'adult') out.lines.push(`${n.name}, born on your land, is grown, and works it now.`);
  }
  // old age
  for (const n of folk) {
    if (!n.alive || n.inParty) continue;
    if (!n.old && LIFE.isOld(n, day)) {
      n.old = true; n.look = LIFE.greyed(n.look); out.changed.push(n);
      out.lines.push(`${n.name} of your land is ${LIFE.ageLabel(n, day)}, and grey, and works no more.`);
    }
    if (n.old && rnd() < LIFE.deathChance(n, day)) {
      n.alive = false; n.deathCause = 'age'; n.deathT = S.t; out.died.push(n);
      const sp = S.npcs[n.land?.wed];
      if (sp?.land) sp.land.wed = null;
      out.lines.push(`${n.name} of your land has died of old age, ${LIFE.ageLabel(n, day)} years old.${sp ? ` ${sp.name.split(' ')[0]} is alone now.` : ''}`);
    }
  }
  const living = () => folkOf(S).filter((n) => !n.inParty);
  // weddings
  const free = living().filter((n) => !n.id.startsWith('land_hh_') && !n.land?.wed && !n.old && LIFE.yearsOld(n, day) >= 18);
  const pairs = [];
  for (const a of free) if (a.sex === 'm') for (const b of free) if (b.sex === 'f' && a.land?.family !== b.land?.family) pairs.push([a, b]);
  if (pairs.length && rnd() < WED_CHANCE) {
    const [a, b] = pairs[Math.floor(rnd() * pairs.length) % pairs.length];
    // she goes to his cottage if it has room, else he to hers
    const [mover, stay] = inCottage(S, a.land.lot).length < CAP ? [b, a] : inCottage(S, b.land.lot).length < CAP ? [a, b] : [null, null];
    if (mover) {
      const L = stay.land;
      if (mover.land.movedFrom == null) mover.land.movedFrom = mover.land.lot;
      mover.bed = freeBed(S, L.lot);
      Object.assign(mover.land, { lot: L.lot, family: L.family, gen: L.gen ?? 0, wed: stay.id });
      mover.home = 'est_lot_' + L.lot;
      stay.land.wed = mover.id;
      a.wedDay = b.wedDay = day;
      out.changed.push(mover);
      out.lines.push(`${a.name} and ${b.name} of your land are married. ${mover.name.split(' ')[0]} has moved into the ${surname(stay)} cottage.`);
    }
  }
  // children
  E.seq ||= 0;
  for (const w of living()) {
    if (w.sex !== 'f' || !w.land?.wed) continue;
    const h = S.npcs[w.land.wed];
    if (!h?.alive || h.land?.lot !== w.land.lot) continue;
    const E2 = w.land.expecting;
    if (E2) {
      if (day < E2.due) continue;
      delete w.land.expecting;
      if (inCottage(S, w.land.lot).length >= CAP) continue;
      const r = new RNG(hashStr(`${w.id}:${day}`)), sex = r.chance(0.5) ? 'm' : 'f', L = sex === 'f' ? F : M;
      const taken = new Set(folkOf(S).map((x) => x.name.split(' ')[0]));
      let first = r.pick(L);
      for (let i = 0; i < 12 && taken.has(first); i++) first = r.pick(L);
      const id = `land_k_${++E.seq}`;
      const k = S.npcs[id] = {
        id, name: `${first} ${surname(h)}`, sex, race: w.race || 'human', role: 'tenant', alive: true, aff: 30, trust: 10, fear: 0, met: false, mem: [], gold: 0, karma: 40,
        title: 'Child', sched: 'baby', traits: [], lvl: 1, look: lookFor({ look: { seed: id } }, 'baby'), place: 'estate', home: 'est_lot_' + w.land.lot, bed: freeBed(S, w.land.lot),
        land: { lot: w.land.lot, kin: 'child', family: w.land.family, gen: w.land.gen ?? 0, born: true }, born: day, stage: 'baby', parents: [w.id, h.id], since: S.t,
      };
      w.land.lastChild = day;
      out.changed.push(k);
      out.lines.push(`${w.name} and ${h.name} of your land have a ${sex === 'f' ? 'daughter' : 'son'}: ${k.name}.`);
      continue;
    }
    if (w.old || LIFE.yearsOld(w, day) > BEAR_UNTIL || LIFE.yearsOld(w, day) < 18) continue;
    if (day - (w.land.lastChild ?? -999) < 2 * FAM.GESTATION || inCottage(S, w.land.lot).length >= CAP) continue;
    if (rnd() < CHILD_CHANCE) w.land.expecting = { since: day, due: day + FAM.GESTATION };
  }
  // a cottage left empty: a new family takes it (residents() makes them, as for a new cottage)
  lotsOf(S).forEach((l, i) => {
    if (!l || l.b !== 'cottage' || !isDone(l)) return;
    const gen = E.fam?.[i] || 0, fam = `${i}_${gen}`;
    const had = Object.values(S.npcs).some((n) => n.role === 'tenant' && n.land?.family === fam);
    if (!had || inCottage(S, i).length) return;
    (E.fam ||= {})[i] = gen + 1;
    out.lines.push(`The cottage on ${lotName(i)} stood empty; a new family has come to take it.`);
  });
  return out;
}

// ------------------------------------------------------------------------------------------ raids
// The band that comes at your land: by the country round it (bandits off the frontier roads, goblins and worse out
// of the forest, goblins and ogres down from the hills), more of them and harder as the land grows richer.
const BANDS = {
  meadow: [['bandit', 3], ['bandit_archer', 2], ['bandit', 1]],
  forest: [['goblin', 3], ['goblin_archer', 2], ['goblin_shaman', 1], ['ogre', 0.4]],
  hills: [['goblin', 2], ['goblin_archer', 2], ['ogre', 0.7], ['bandit', 1]],
};
export function raidBand(S, seed) {
  const E = S.estate, r = new RNG(seed), built = lotsOf(S).filter((l) => isDone(l)).length;
  const n = Math.min(7, 3 + Math.floor(built / 5)), up = Math.floor(built / 4);
  const pool = BANDS[E?.site] || BANDS.meadow, tot = pool.reduce((a, [, w]) => a + w, 0), out = [];
  for (let i = 0; i < n; i++) {
    let x = r.float(0, tot), mid = pool[0][0];
    for (const [m, w] of pool) { if ((x -= w) <= 0) { mid = m; break; } }
    if (mid === 'ogre' && out.some(([m]) => m === 'ogre')) mid = pool[0][0]; // one brute is plenty
    out.push([mid, up]);
  }
  return out; // [[monster id, levels above its own]]
}
// What raiders who were not stopped take: 30% of each stack in the store, unless the guild's vault guards it.
export const RAID_TAKE = 0.3;

// Sieges (invented). Once the land has ten finished buildings or more, half the raids on it are sieges: while the
// first band comes up the road, a second comes over the fields from the far side, and they come to burn as well as
// take. Met, it is fought in the square among the cottages, with your people who cannot fight there too. Lost, or
// not met, a building goes up in flames and must be built again (half its time; your people do it unpaid).
export const SIEGE_FROM = 10;
export function raidKind(S, seed) {
  const built = lotsOf(S).filter((l) => isDone(l)).length;
  return built >= SIEGE_FROM && new RNG((seed ^ 0x51e6e) >>> 0).chance(0.5) ? 'siege' : 'band';
}
// the second band: as the first, a little smaller
export function siegeWave(S, seed) { const b = raidBand(S, (seed ^ 0x2a2a) >>> 0); return b.slice(0, Math.max(2, b.length - 1)); }
// What burns: a finished workplace or hall, never a home (the manor and the cottages are where the fighting is
// thickest, and their people put the fires out), a guild room or the quarry's pit. Null if there is nothing.
const BURNS = new Set(['farm', 'lumber', 'herbs', 'smithy', 'apothecary', 'bakery', 'storehouse', 'market', 'chapel', 'stable', 'watchtower']);
export function burnTarget(S, seed) {
  const lots = lotsOf(S).map((l, i) => [l, i]).filter(([l]) => l && isDone(l) && BURNS.has(l.b));
  return lots.length ? lots[new RNG((seed ^ 0xf17e) >>> 0).int(0, lots.length - 1)][1] : null;
}
export function burn(S, lot, now) {
  const l = lotsOf(S)[lot];
  if (!l || !isDone(l)) return null;
  const days = Math.max(1, Math.ceil((BUILDINGS[l.b].days || 2) / 2));
  Object.assign(l, { building: true, burnt: true, start: now, done: now + days * 86400 });
  return `The raiders set the ${BUILDINGS[l.b].name.toLowerCase()} on ${lotName(lot)} alight. It is a blackened shell; your people will have it built again in ${days} day${days === 1 ? '' : 's'}.`;
}
// Who cannot fight and is in the square when a siege is met: the young, the old and the household, as many as
// four of them (neutral in the fight; the raiders do not spare them).
export function bystanders(S, skip = new Set(), max = 4) {
  const day = Math.floor((S.t || 0) / 86400);
  return folkOf(S).filter((n) => !skip.has(n.id) && !n.inParty && (n.id.startsWith('land_hh_') || !canWork(n, day)) && FAM.stageOf(n, day) !== 'baby').slice(0, max);
}

// Who is fit to stand with you against a raid: the land's grown men and women (spare hands first), with what came
// to hand. Not the household. [{ id, name }]
export function militia(S, max = 3) {
  const day = Math.floor((S.t || 0) / 86400);
  const f = folkOf(S).filter((n) => !n.id.startsWith('land_hh_') && canWork(n, day) && n.aff >= 0 && !(n.injuredTill > S.t));
  f.sort((a, b) => (a.job ? 1 : 0) - (b.job ? 1 : 0) || b.aff - a.aff);
  return f.slice(0, max);
}

// The band, in words: "4 Goblins, a Goblin Archer and an Ogre"
export const SITE_FROM = { meadow: 'off the frontier road', forest: 'out of the forest', hills: 'down from the hills' };

export { BUILDINGS };
