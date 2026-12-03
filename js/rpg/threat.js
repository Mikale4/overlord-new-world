// Sizing up a fight before you start it: what level the other side is, and how dangerous it is for you and the
// companions who would fight beside you, as you are right now (your hit points, mana, equipment and potions).
//
// The danger rating comes from a "paper fight": both sides trade the damage the combat engine itself forecasts
// for every one of their attacks and spells against every foe (hit chance, damage, criticals, resistances,
// immunities, nullification, holy against the undead), at the speed each acts, with healers healing and potions
// drunk, until one side is down. How much of your side is left standing (or of theirs) is the edge, and the
// edge is turned into a rating by bands measured against 600 real battles fought on auto by the
// combat engine (tests/threat.test.mjs checks the bands still hold).
import { Battle } from './combat.js';
import { ABILITIES } from '../data/abilities.js';
import { ITEMS } from '../data/items.js';
import { racialLevel, jobLevel } from './character.js';

// The ratings, from the edge of the paper fight. odds: how often your side won fights in that band when they
// were fought out by the combat engine on auto (600 random fights: parties of 1 to 4, levels 1 to 20, hurt
// and unhurt, against every kind of monster). You may do better playing your side yourself.
export const DANGER = [
  { id: 'trivial', name: 'Trivial', min: 0.8, odds: 'you win every time' },
  { id: 'easy', name: 'Easy', min: 0.6, odds: 'you win about 19 times in 20' },
  { id: 'fair', name: 'Fair', min: 0.1, odds: 'you win about 4 times in 5' },
  { id: 'hard', name: 'Hard', min: -0.25, odds: 'you win a little under half the time' },
  { id: 'deadly', name: 'Deadly', min: -0.6, odds: 'you win about 1 time in 5' },
  { id: 'hopeless', name: 'Hopeless', min: -Infinity, odds: 'you almost always lose' },
];
export const dangerOf = (edge) => DANGER.find((d) => edge >= d.min);

let bench = null;
const flat = () => ({ w: 13, h: 11, ox: 0, oz: 0, height: new Int16Array(143).fill(20), blocked: new Uint8Array(143), water: new Uint8Array(143), blockH: new Float32Array(143) });
const B = () => (bench ||= new Battle({ grid: flat(), allies: [], enemies: [], seed: 7 }));

// Expected damage of one use of an ability by u on t, standing face to face.
function evOf(b, u, t, id) {
  const ab = ABILITIES[id];
  if (!ab) return 0;
  if (ab.requires?.shield && !u.shield) return 0;
  if (u.kind === 'char' && b.gearNeeds(u, ab.requires)) return 0;
  const save = [t.x, t.z, t.fx, t.fz];
  t.x = 6; t.z = 6; t.fx = 0; t.fz = -1;
  try {
    const f = b.forecast(u, t, id, 6, 5);
    if (!f) return 0;
    if (ab.kind === 'heal') return f.harm || 0; // a healing spell burns the undead
    if (f.min == null) return 0;
    let ev = (f.chance / 100) * ((f.min + f.max) / 2) * (1 + ((f.crit || 0) / 100) * ((u.s.critMult || 1.5) - 1));
    const physical = ab.kind === 'melee' || ab.kind === 'ranged';
    const shot = ab.kind === 'ranged' || (ab.range === 'weapon' && u.s.ranged) || (id === 'attack' && u.s.ranged);
    if (physical && t.shield && t.traits?.has('block')) ev *= 1 - 0.25 * (2 / 3); // a shield takes a quarter of blows from the front
    if (shot && t.traits?.has('deflect')) ev *= 0.7;
    if (physical && !u.s.ranged && u.traits?.has('combo')) ev *= 1.2; // blows that build on each other
    // poison, burning and bleeding keep hurting after the blow (ticks at the start of each of the victim's turns)
    for (const [sid, ch, turns, val] of ab.status || []) {
      if (!DOT[sid] || t.immune?.includes(sid)) continue;
      const r = Math.max(0, t.resist?.[DOT[sid]] ?? 1);
      ev += (f.chance / 100) * Math.min(1, ch) * (turns || 1) * Math.max(1, b.statusAmount(u, val) || 3) * r;
    }
    return ev;
  } finally { [t.x, t.z, t.fx, t.fz] = save; }
}
const DOT = { poison: 'poison', burn: 'fire', bleed: 'bleed' };
const area = (ab, n) => (ab.aoe ? Math.min(n, 1 + ab.aoe) : ab.line ? Math.min(n, 2) : 1);

// Damage per own turn that u keeps up against t over a fight of L turns: its basic attack, with its best
// abilities mixed in as often as their cooldowns, uses, mana and stamina allow.
function sustained(b, u, t, nFoes, L) {
  const ids = new Set(['attack', ...(u.abilities || [])]);
  const basic = evOf(b, u, t, 'attack');
  const opts = [];
  for (const id of ids) {
    if (id === 'attack') continue;
    const ab = ABILITIES[id];
    if (!ab || ab.kind === 'passive' || ab.kind === 'summon') continue;
    const gain = evOf(b, u, t, id) * area(ab, nFoes) - basic;
    if (gain > 0) opts.push({ ab, gain });
  }
  opts.sort((x, y) => y.gain - x.gain);
  let total = basic * L, turns = L, mp = u.mp || 0, sp = (u.sp || 0) + L * Math.max(1, Math.round((u.maxSp || 0) * 0.06));
  for (const { ab, gain } of opts) {
    if (turns <= 0) break;
    let n = Math.ceil(L / ((ab.cd || 0) + 1));
    if (ab.mp) n = Math.min(n, Math.floor(mp / ab.mp));
    if (ab.sp) n = Math.min(n, Math.floor(sp / ab.sp));
    if (ab.uses) n = Math.min(n, ab.uses);
    n = Math.max(0, Math.min(n, turns));
    total += n * gain; turns -= n; mp -= n * (ab.mp || 0); sp -= n * (ab.sp || 0);
  }
  return total / L;
}
// Healing per own turn u can give its side over L turns (living allies only: life energy burns the undead).
function healing(b, u, L) {
  let total = 0, turns = L, mp = u.mp || 0, sp = u.sp || 0;
  const opts = (u.abilities || []).map((id) => ABILITIES[id]).filter((ab) => ab && ab.kind === 'heal' && ab.target !== 'enemy')
    .map((ab) => ({ ab, amt: ((ab.base || 0) + (ab.power || 0) * (b.spellPower(u, ab) || 0)) * (ab.aoe ? 1.3 : 1) })).sort((x, y) => y.amt - x.amt);
  for (const { ab, amt } of opts) {
    let n = Math.ceil(L / ((ab.cd || 0) + 1));
    if (ab.mp) n = Math.min(n, Math.floor(mp / ab.mp));
    if (ab.sp) n = Math.min(n, Math.floor(sp / ab.sp));
    n = Math.max(0, Math.min(n, turns));
    total += n * amt; turns -= n; mp -= n * (ab.mp || 0); sp -= n * (ab.sp || 0);
  }
  return total / L;
}
const spd = (u) => Math.max(3, u.s.speed || 10) / 100; // turns per round of the charge clock

// The paper fight. allies, enemies: battle units (combat.js); inv: the potions your side can drink.
export function paperFight(allies, enemies, inv = []) {
  const b = B();
  allies = allies.filter((u) => u.alive !== false && u.hp > 0); enemies = enemies.filter((u) => u.alive !== false && u.hp > 0);
  if (!enemies.length) return { edge: 1, win: true, rounds: 0 };
  if (!allies.length) return { edge: -1, win: false, rounds: 0 };
  let L = 5, res = null;
  for (let pass = 0; pass < 2; pass++) {
    res = fight(b, allies, enemies, inv, L);
    L = Math.max(2, Math.min(12, Math.round(res.rounds * 1.0)));
  }
  return res;
}
function fight(b, A, E, inv, L) {
  const mk = (us, foes, many) => us.map((u) => ({
    u, hp: u.hp, max: u.maxHp, sp: spd(u), melee: !u.s.ranged, heal: healing(b, u, L),
    dpt: foes.map((t) => sustained(b, u, t, foes.length, L)),
    // what each foe's counter-attacks cost this unit when it strikes them in melee
    ctr: foes.map((t) => (!u.s.ranged && !t.s.ranged && t.s.counter ? t.s.counter * evOf(b, t, u, 'attack') : 0)),
    healable: b.healEffect({ kind: 'heal' }, u) === 'heal',
    // a monster that flees once badly hurt, if its side is no bigger than yours, is out of the fight
    out: u.side === 'enemy' && u.flee && many ? u.maxHp * 0.3 * Math.min(1, u.flee * 2.5) : 0,
  }));
  const a = mk(A, E, false), e = mk(E, A, E.length <= A.length);
  // potions: the side with the pack drinks when someone's hit points run low
  let pool = [];
  for (const s of inv || []) { const h = ITEMS[s.id]?.use?.heal; if (h && ITEMS[s.id].use.battle) for (let i = 0; i < Math.min(s.n, 6); i++) pool.push(h); }
  pool.sort((x, y) => y - x); pool = pool.slice(0, 6);
  const start = (s) => s.reduce((t, x) => t + x.hp, 0);
  const a0 = start(a), e0 = start(e);
  const dt = 0.2;
  let t = 0, busyA = 0, busyE = 0;
  const pick = (foes, side) => { // the foe this side can bring down soonest
    let best = null, bt = Infinity;
    for (let j = 0; j < foes.length; j++) {
      const f = foes[j];
      if (f.hp <= 0) continue;
      const r = side.reduce((s, x) => s + (x.hp > 0 ? x.dpt[j] * x.sp : 0), 0);
      const tt = r > 0 ? f.hp / r : 1e9 + f.hp;
      if (tt < bt) { bt = tt; best = j; }
    }
    return best;
  };
  let ta = pick(e, a), te = pick(a, e);
  for (; t < 60; t += dt) {
    if (ta == null || te == null) break;
    const hitA = a.reduce((s, x) => s + (x.hp > 0 && (!x.melee || t >= 0.6) ? x.dpt[ta] * x.sp * (1 - (x.heal > 0 ? busyA : 0)) : 0), 0) * dt;
    const hitE = e.reduce((s, x) => s + (x.hp > 0 && (!x.melee || t >= 0.6) ? x.dpt[te] * x.sp * (1 - (x.heal > 0 ? busyE : 0)) : 0), 0) * dt;
    e[ta].hp -= hitA; a[te].hp -= hitE;
    for (const [side, j] of [[a, ta], [e, te]]) for (const x of side) {
      if (x.hp <= 0 || (x.melee && t < 0.6)) continue;
      if (x.ctr[j]) x.hp -= x.ctr[j] * x.sp * dt;
      if (x.u.s.drain && x.melee) x.hp = Math.min(x.max, x.hp + x.dpt[j] * x.sp * dt * x.u.s.drain);
    }
    for (const x of e) if (x.out && x.hp > 0 && x.hp < x.out) x.hp = 0;
    // healers mend whoever is being hit, as far as their turns allow; regeneration ticks on its own
    for (const [side, tgt, hit, setBusy] of [[a, a[te], hitE, (v) => { busyA = v; }], [e, e[ta], hitA, (v) => { busyE = v; }]]) {
      const cap = side.reduce((s, x) => s + (x.hp > 0 ? x.heal * x.sp : 0), 0) * dt;
      if (cap > 0 && tgt.hp > 0 && tgt.healable) { const used = Math.min(cap, hit * 0.8, tgt.max - tgt.hp); tgt.hp += Math.max(0, used); setBusy(Math.max(0, used) / cap); } else setBusy(0);
      for (const x of side) if (x.hp > 0 && x.u.s.regen) x.hp = Math.min(x.max, x.hp + x.max * x.u.s.regen * x.sp * dt);
    }
    const low = a[te];
    if (pool.length && low.hp > 0 && low.hp < low.max * 0.35 && low.healable) low.hp = Math.min(low.max, low.hp + pool.shift());
    if (e[ta].hp <= 0) ta = pick(e, a);
    if (a[te].hp <= 0) te = pick(a, e);
  }
  const left = (s) => s.reduce((t2, x) => t2 + Math.max(0, x.hp), 0);
  const aL = left(a), eL = left(e);
  const rounds = t;
  if (eL <= 0 && aL > 0) return { edge: Math.min(1, aL / a0), win: true, rounds };
  if (aL <= 0) return { edge: -eL / e0, win: false, rounds };
  // neither side could finish the other (or both fell at once): the one that lost less is ahead
  return { edge: (aL / a0 - eL / e0) / 2, win: aL / a0 >= eL / e0, rounds, stalemate: true };
}

// The whole reading: the edge, the rating, and whether your side can hurt them at all.
export function assess(allies, enemies, inv = []) {
  const r = paperFight(allies, enemies, inv);
  const cantHurt = enemies.length && allies.every((u) => enemies.every((t) => sustained(B(), u, t, enemies.length, 4) <= 0));
  const d = cantHurt ? DANGER[DANGER.length - 1] : dangerOf(r.edge);
  return { ...r, danger: d, cantHurt };
}

// ------------------------------------------------------------------ levels
// What you can tell of a unit's level. Characters (and anyone built from races and classes) have racial levels
// and job levels; humans have no racial levels, so all of a human's levels are job levels; a monster has a
// single level. Some beings hide theirs behind magic (the Sorcerer King's ring of false data).
const HIDDEN = new Set(['ainz', 'momon', 'nabe']);
export function levelOf(u) {
  const n = u.npcRec;
  if ((n && HIDDEN.has(n.id)) || u.mid === 'ainz') return { lvl: u.lvl, hidden: true };
  if (u.kind === 'char' && u.ref?.classes) return { lvl: u.lvl, racial: racialLevel(u.ref), job: jobLevel(u.ref) };
  const human = n ? n.race === 'human' || (!n.race && u.tags?.includes('human')) : u.tags?.includes('human');
  if (human) return { lvl: u.lvl, racial: 0, job: u.lvl };
  return { lvl: u.lvl };
}
export function levelText(u, long = false) {
  const L = levelOf(u);
  if (L.hidden) return long ? 'level unknown (magic hides it)' : 'Lv ??';
  if (!long) return L.racial ? `Lv ${L.lvl} (racial ${L.racial}, job ${L.job})` : `Lv ${L.lvl}`;
  if (L.racial) return `level ${L.lvl}: racial ${L.racial}, job ${L.job}`;
  if (L.racial === 0) return `level ${L.lvl}, all job levels`;
  return `level ${L.lvl}`;
}
// A group: "Lv 4" or "Lv 3–6".
export function groupLevelText(units) {
  if (units.length === 1) return levelText(units[0]);
  if (units.some((u) => levelOf(u).hidden)) return 'Lv ??';
  const ls = units.map((u) => u.lvl), lo = Math.min(...ls), hi = Math.max(...ls);
  return lo === hi ? `Lv ${lo}` : `Lv ${lo}–${hi}`;
}
