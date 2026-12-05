// The people of your land (rpg/estate.js): the manor's household and a family in each tenant cottage, as people
// with names who live in their cottage, work at the building that needs their hands, and know one another. The
// hands the Land tab counts are these people. Pure rules on the save state S: who lives there, who works where.
// (Invented for this game, as the land is.)
import { RNG, hashStr } from '../core/math.js';
import { BUILDINGS, lotsOf, isDone, staffing } from './estate.js';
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
  const want = residents(S), ids = new Set(want.map((w) => w.id)), came = [], left = [];
  for (const w of want) {
    let n = S.npcs[w.id];
    if (!n) {
      const r = new RNG(hashStr(w.id));
      n = S.npcs[w.id] = {
        id: w.id, name: w.name, sex: w.sex, race: 'human', role: 'tenant', alive: true, aff: 20, trust: 10, fear: 0, met: false, mem: [], gold: r.int(5, 40), karma: 40,
        title: w.title, sched: 'tenant', traits: [], lvl: r.int(1, 3), look: { seed: w.id, ...(w.age === 'old' ? { hair: 0xb8b8b0 } : {}), ...(w.title === 'Housekeeper' ? { apron: true } : {}) },
        place: 'estate', home: 'est_lot_' + w.lot, bed: w.bed, land: { lot: w.lot, kin: w.kin || null, family: w.family || null }, since: S.t,
      };
      came.push(n);
    } else if (n.place !== 'estate' && n.alive && !n.inParty) { n.place = 'estate'; n.away = false; came.push(n); }
  }
  for (const n of Object.values(S.npcs)) {
    if (n.role !== 'tenant' || ids.has(n.id) || n.place !== 'estate') continue;
    n.place = 'gone'; n.away = true; n.work = null; n.job = null; delete n.workAt; left.push(n);
  }
  return { came, left };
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
  const folk = residents(S).map((w) => S.npcs[w.id]).filter((n) => n && n.alive && n.place === 'estate' && !n.inParty);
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

// Who is fit to stand with you against a raid: the land's grown men and women (spare hands first), with what came
// to hand. Not the household. [{ id, name }]
export function militia(S, max = 3) {
  const f = folkOf(S).filter((n) => !n.id.startsWith('land_hh_') && n.aff >= 0 && !(n.injuredTill > S.t));
  f.sort((a, b) => (a.job ? 1 : 0) - (b.job ? 1 : 0) || b.aff - a.aff);
  return f.slice(0, max);
}

// The band, in words: "4 Goblins, a Goblin Archer and an Ogre"
export const SITE_FROM = { meadow: 'off the frontier road', forest: 'out of the forest', hills: 'down from the hills' };

export { BUILDINGS };
