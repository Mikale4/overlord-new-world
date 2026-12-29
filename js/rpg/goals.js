// The end goal of someone you make (the owner's request, #414): pick the true awakening of their job and of their race,
// and every level up to the one they are made at goes toward it: the job's base, the advancement on the way, the
// awakening; then their race's line the same; then whatever serves the goal best. Nothing here is left to dice: the same
// goal at the same level always gives the same classes and the same skills. The game plans are data/goals.js.
//   a goal: { cls: 'jb_druid', job: 'jw_…' | null, race: 'rw_…' | null, own: true (every level left to be chosen) }
import { TREE, TREE_CLASSES, raceBase, raceTree } from '../data/tree.js';
import { CLASSES } from '../data/classes.js';
import { ABILITIES } from '../data/abilities.js';
import { ITEMS, WEAPON_STATS } from '../data/items.js';
import { RACES } from '../data/races.js';
import { ELEMENTS } from '../data/wyrm.js';
import { TALENTS, talentOf } from '../data/unique.js';
import { costOf, WORTH } from '../data/kitlang.js';
import { knackWorth } from '../data/knacks.js';
import { firstArm, startingKit, armKind } from '../data/kits.js';
import { treeOptions } from '../data/treekit.js';
import { growthOf, teach, classNameFor, treeArmor, mainJob } from './tree.js';
import * as CH from './character.js';
import { ATTRS } from './character.js';

const pairOf = (list, wake) => list.find(([, w]) => w === wake) || null;
// Someone not made yet, as far as what they could become goes.
export const bodyOf = (o) => ({ id: 'to_be', name: '', race: o.race || 'human', sex: o.sex === 'm' ? 'm' : 'f', classes: {}, rolls: {}, learned: [], traits: [], equip: {}, grow: {}, attrs: {}, look: o.look || {} });

// ---------------- What can be chosen ----------------
// Every job's base that you, or anyone in your party, your guild or your lair, has learned.
export function knownJobs(S) {
  const all = [S.player, ...Object.values(S.companions || {})].filter(Boolean);
  return Object.keys(TREE.job).filter((k) => all.some((c) => c.taught?.[k] || c.classes?.[k] > 0));
}
// The true awakenings a job (its base) leads to, for this body: [[advancement, awakening], ...]
// (of someone who has levels: what those have not closed to them)
const openTo = (c) => (x) => x.every((k) => !CH.classBar(c, k) && !CH.classStatus(c, k, { hired: true }).barred);
export function jobGoals(c, root) { return (TREE.job[root]?.adv || []).filter(openTo(c)); }
// ... and its race. (An Orc, a Half-Elf and the like have none: what they have is shortLine's.)
export function raceGoals(c) { return (raceTree(raceBase(c.race))?.adv || []).filter(openTo(c)); }
// A goal made whole: the first of each where none is chosen, or what was chosen is not for this body.
export function settle(c, goal, root) {
  const jobs = jobGoals(c, root), races = raceGoals(c);
  return { cls: root || null, job: pairOf(jobs, goal?.job)?.[1] || jobs[0]?.[1] || null, race: pairOf(races, goal?.race)?.[1] || races[0]?.[1] || null, ...(goal?.own ? { own: true } : {}) };
}

// ---------------- What it is good at ----------------
// How much of each attribute the way to the goal gives (Constitution apart), 0 to 1, and the one it lives by.
export function bentOf(c, goal) {
  const sum = Object.fromEntries(ATTRS.map((a) => [a, 0]));
  const put = (id, n) => { if (id) for (const [a, g] of Object.entries(growthOf(CLASSES[id], c))) sum[a] = (sum[a] || 0) + g * n; };
  const j = goal.job && pairOf(TREE.job[goal.cls]?.adv || [], goal.job), r = goal.race && pairOf(raceGoals(c), goal.race);
  if (goal.cls) { put(goal.cls, 15); put(j?.[0], 20); put(j?.[1], 20); }
  if (r && !goal.cls) { put(raceBase(c.race), 15); put(r[0], 10); put(r[1], 10); }
  if (!goal.cls && !r) for (const k of RACES[c.race]?.racial || []) if (CLASSES[k]) put(k, 5);
  const top = Math.max(0.01, ...ATTRS.filter((a) => a !== 'con').map((a) => sum[a])), w = Object.fromEntries(ATTRS.map((a) => [a, Math.min(1, sum[a] / top)]));
  const main = sum.con > top * 1.25 ? 'con' : ATTRS.find((a) => a !== 'con' && sum[a] === top) || 'str';
  return { w, main };
}
// What it is given to begin with: that kind of weapon in its plainest make, and the shield of a job that carries one.
export function firstGear(c, goal, kind = armOf(c, goal)) {
  const main = kind ? firstArm(c.race, kind) : null, off = main && goal.cls && !ITEMS[main].weapon?.two ? startingKit(c.race, goal.cls).equip.off || null : null;
  return { main, off };
}
const GEAR = (c, kind, goal) => ({ ...c, equip: { ...c.equip, ...firstGear(c, goal, kind) } });
// The kind of weapon the goal wants in hand: the one most of what it teaches is done with, by the attribute it lives by.
export function armOf(c, goal) {
  if (CH.noHands(c) || !goal.cls) return null;
  const j = goal.job && pairOf(TREE.job[goal.cls].adv, goal.job), B = bentOf(c, goal), sex = c.sex;
  const own = j ? TREE_CLASSES[j[0]].weapons || [] : [], base = TREE_CLASSES[goal.cls].weapons || [], kit = armKind(startingKit(c.race, goal.cls).equip.main);
  const kinds = [...new Set([...own, ...base, kit])].filter((k) => k && ITEMS[firstArm(c.race, k)]);
  const teaches = [[goal.cls, 1], [j?.[0], 2], [j?.[1], 3]].filter(([k]) => k).flatMap(([k, n]) => Object.values(TREE_CLASSES[k].grants).flat().flatMap((s) => treeOptions(k, s, sex)).map((a) => [a, n]));
  let best = null, top = -1;
  for (const k of kinds) {
    const who = { ...GEAR(c, k, goal), classes: { [goal.cls]: 15, ...(j ? { [j[0]]: 10 } : {}) } }, st = WEAPON_STATS[k] || (k === 'instrument' ? ['cha'] : ['int']);
    const can = teaches.reduce((n, [a, x]) => n + (ABILITIES[a]?.requires || ABILITIES[a]?.mods?.when ? (CH.fitsHand(who, a) ? x : 0) : 0), 0);
    const v = can + 12 * Math.max(...st.map((a) => B.w[a] || 0)) + (own.includes(k) ? 6 : 0) + (k === kit ? 1 : 0);
    if (v > top + 1e-9) { top = v; best = k; }
  }
  return best;
}

// ---------------- The levels ----------------
// Where each level goes, in order: [[class, levels], ...], the levels adding up to at most lvl. known: the jobs anyone of
// yours has learned (knownJobs), for what is left over once the goal is reached.
export function planFor(c, goal, lvl, known = []) {
  const out = [];
  let left = lvl;
  const put = (id) => { const n = Math.min(left, CLASSES[id]?.max || 0); if (id && n > 0 && !out.some(([k]) => k === id)) { out.push([id, n]); left -= n; } };
  if (goal.own) { const first = goal.cls || raceBase(c.race) || CH.shortLine(c)[0]; if (first) out.push([first, 1]); return out; }
  const J = goal.cls ? TREE.job[goal.cls] : null, j = J && goal.job ? pairOf(J.adv, goal.job) : null, r = goal.race ? pairOf(raceGoals(c), goal.race) : null;
  if (J) [goal.cls, ...(j || [])].forEach(put);
  if (r) [raceBase(c.race), ...r].forEach(put); else CH.shortLine(c, goal.cls ? [goal.cls] : []).forEach(put);
  if (J) {
    if (j) J.adv.filter((x) => x !== j).map(([a]) => a).filter((k) => !CH.classBar(c, k)).forEach(put); // (the other two advancements of the same job)
    // then the jobs that serve it best: those that grow what it lives by, and teach what it can do well with the weapon it
    // holds and the magic it has
    const B = bentOf(c, goal), arm = armOf(c, goal), worth = judge(c, goal, arm);
    const serves = (k) => {
      const slots = Object.values(CLASSES[k].grants).flat(), good = slots.reduce((s, x) => s + Math.max(0, ...CH.slotOptions(c, k, x).map((a) => Math.min(14, worth(CH.slotForm(c, k, a))))), 0) / slots.length;
      return good / 5 + (CLASSES[k].weapons?.includes(arm) ? 0.7 : 0) + Object.entries(growthOf(CLASSES[k], c)).reduce((s, [a, g]) => s + g * (a === 'con' ? 0.4 : B.w[a] || 0), 0) * 2.5;
    };
    known.filter((k) => k !== goal.cls && !CH.classBar(c, k)).map((k, i) => [k, serves(k), i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).forEach(([k]) => put(k));
  }
  return out;
}

// ---------------- The skills ----------------
// What one of a passive's numbers is worth, on the scale costOf puts a skill on: h of it to someone who strikes, m to one
// who casts (by the attributes of the goal), the rest to anyone.
const PASSIVE = { hpPct: 45, def: 0.5, mdef: 0.35, eva: 0.45, acc: 0.3, regen: 130, dmgRed: 55, move: 3, fort: 0.25, first: 2.5, undying: 12, immortal: 14, inspire: 40, thrift: 15, killHeal: 16, ailPct: 16, ailTurns: 3, dotPct: 8, cover: 8, healUp: 12, thorns: 10,
  tenacity: 14, night: 12, areaPct: 16, hardy: 18, killSp: 8, critSp: 0.6, company: 14, speed: 1.2, unarmoredDef: 0.4, bigDmg: 16, gild: 8, small: 8, grave: 8, fresh: 16, avenge: 14,
  infHold: 14, infPast: 24, infSift: 14, infDomain: 8, infOthers: 6, infSoon: 8, infStuck: 5, infPress: 45, infSave: 14 }; // (Gojo's Infinity: rpg/infinity.js)
const BLOWS = { atkPct: 50, atkFlat: 0.6, crit: 0.5, critDmg: 12, ignoreDef: 35, counter: 14, finisher: 22, opener: 20, momentum: 60, exploit: 28, lastStand: 18, packDmg: 60, lone: 20, runDmg: 60, farDmg: 90, duel: 20, standoff: 16, rooted: 16, swing: 16, reap: 12, crowd: 20, drain: 45, range: 4, skillPct: 40, study: 20, twoWeapon: 6 };
const POWER = { matkPct: ['int', 50], natkPct: ['wis', 50], healPct: ['wis', 32], presPct: ['cha', 40], mpPct: ['mp', 16], mpRegen: ['mp', 90], echo: ['mp', 30], summonPct: ['sum', 18] };
const SCHOOL = { arcane: 'int', necro: 'int', alchemy: 'int', trick: 'int', divine: 'wis', nature: 'wis', spirit: 'wis', worship: 'wis', song: 'cha' };
const tagOf = (A) => (A.kind === 'passive' ? 'passive' : A.kind === 'heal' || A.kind === 'summon' ? A.kind : A.power ? (A.aoe || A.line || A.cone || A.bounce ? 'area' : 'blow') : A.kind === 'debuff' ? 'debuff' : A.target === 'self' && !A.allies ? 'self' : 'help');
// How much a skill or passive is worth to someone on the way to the goal, with the weapon it wants in hand; under 0: it
// could not do it.
function judge(c, goal, arm = armOf(c, goal)) {
  const B = bentOf(c, goal), who = { ...GEAR(c, arm, goal), classes: Object.fromEntries([goal.cls, goal.job && TREE_CLASSES[goal.job].tree.up].filter(Boolean).map((k) => [k, 1])) }, armA = arm ? WEAPON_STATS[arm] || (arm === 'instrument' ? ['cha'] : ['int']) : ['str', 'dex'];
  const hit = Math.max(...armA.map((a) => B.w[a] || 0)), casts = Math.max(B.w.int, B.w.wis, B.w.cha), w = { ...B.w, mp: casts, sum: 1 };
  const by = (A) => (A.best ? 1 : A.kind === 'heal' ? 0.55 + 0.45 * B.w.wis : A.stat === 'matk' || SCHOOL[A.school] ? 0.3 + 0.7 * (B.w[SCHOOL[A.school] || 'int'] ?? casts) : 0.3 + 0.7 * hit);
  const passive = (m) => {
    let v = 0;
    for (const [k, n] of Object.entries(m)) {
      if (k === 'knacks') v += n.reduce((s, K) => s + knackWorth(K, true, WORTH) * 12, 0);
      else if (k === 'resist' || k === 'dmgType' || k === 'bane') v += Object.values(n).reduce((s, x) => s + (k === 'resist' ? (1 - x) * 5 : x * 14), 0);
      else if (k === 'immune' || k === 'traits') v += n.length * 3;
      else if (ATTRS.includes(k)) v += n * (k === 'con' ? 0.8 : 1.4 * (B.w[k] || 0));
      else if (typeof n === 'number') v += PASSIVE[k] ? n * PASSIVE[k] : BLOWS[k] ? n * BLOWS[k] * (0.25 + 0.75 * Math.max(hit, 0.6 * casts)) : POWER[k] ? n * POWER[k][1] * (0.1 + 0.9 * (w[POWER[k][0]] || 0)) : 0;
    }
    return v;
  };
  const armour = treeArmor(who), heavy = armour === 'medium' || armour === 'heavy';
  const worth = (id) => {
    const A = ABILITIES[id];
    if (!A) return -200;
    if (CH.unfitFor(c, id)) return -100;
    const on = A.mods?.when, fits = CH.fitsHand(who, id) && (on === 'armoured' ? heavy : on === 'light' ? !heavy : on === 'unarmoured' ? armour === 'cloth' : true);
    let v = A.kind === 'passive' ? passive(A.mods || {}) : A.kind === 'summon' ? costOf(A) * 0.9 : A.power ? costOf(A) * by(A) : costOf(A) * (0.6 + 0.4 * by(A));
    if (A.uses) v *= 0.7;
    return fits ? v : v * 0.15 - 20;
  };
  return worth;
}
// A chooser for character.js addClassLevel: of the three, the one worth most, but not the same kind of thing every time.
export function chooserFor(c, goal, arm = armOf(c, goal)) {
  const worth = judge(c, goal, arm), seen = {};
  return (slot, from, _fresh, cls) => {
    const form = (x) => (cls ? CH.slotForm(c, cls, x) : x);
    let best = from[0], top = -Infinity;
    for (const x of from) {
      const n = seen[tagOf(ABILITIES[form(x)] || {})] || 0, w = worth(form(x)), v = w > 0 ? w * 0.86 ** n : w;
      if (v > top + 1e-9) { top = v; best = x; }
    }
    const A = ABILITIES[form(best)];
    if (A && A.kind !== 'passive') seen[tagOf(A)] = (seen[tagOf(A)] || 0) + 1;
    return best;
  };
}

// ---------------- Doing it ----------------
// Someone new, made toward a goal at a level: { id, name, race, sex, look, karma }. Their first level, their first weapon,
// and the rest of the way (follow).
export function raise(o, goal, lvl, known = []) {
  const body = bodyOf(o), first = planFor(body, goal, 1, known)[0]?.[0] || known[0] || 'jb_warrior', arm = armOf(body, goal), choose = chooserFor(body, goal, arm);
  const c = CH.newCharacter({ ...o, sex: body.sex, cls: first, choose: (slot, from, fresh) => choose(slot, from, fresh, first) });
  for (const [s, id] of Object.entries(firstGear(body, goal, arm))) if (id) c.equip[s] = id; // (the plainest of the kind the goal wants)
  c.pendingLevels = Math.min(lvl, CH.levelCap(c)) - 1;
  follow(c, goal, known, choose);
  return c;
}
// Put the levels c has waiting toward a goal, as far as they go. known: knownJobs. Returns the levels spent.
// first: c has the first level of the plan already, put there by newCharacter.
export function follow(c, goal, known = [], choose = chooserFor(c, goal)) {
  for (const k of [goal.cls, ...known]) if (k) teach(c, k); // (whoever of yours has learned a job teaches it to one of your own)
  const had = { ...c.picked };
  let n = 0;
  if (!goal.own) {
    const plan = planFor(c, goal, CH.levelCap(c), known);
    for (const [k] of plan) teach(c, k);
    for (const x of [goal.job, goal.race]) if (x) { teach(c, x); teach(c, TREE_CLASSES[x].tree.up); }
    for (const [id, to] of plan) while (c.pendingLevels > 0 && (c.classes[id] || 0) < to) {
      if (!(c.classes[id] > 0)) {
        const st = CLASSES[id].tree ? CH.classStatus(c, id, { taught: c.taught, hired: true }) : { ok: !CH.classBar(c, id) };
        if (!st.ok) break;
      }
      if (CH.needsElement(c, id)) CH.pickElement(c, elementFor(bentOf(c, goal).main));
      if (CH.needsTalent(c, id)) CH.pickTalent(c, talentFor(c, goal));
      if (!CH.addClassLevel(c, id, false, (slot, from, fresh) => choose(slot, from, fresh, id))) break;
      n++;
    }
    // the attribute points those levels brought go into what the goal lives by (choosing the classes again gives them back)
    CH.payAttrPoints(c);
    const a = bentOf(c, goal).main;
    while (CH.spendAttr(c, a));
  }
  // what was chosen for them here may still be changed, each once, from the sheet (character.js unchosenSlots)
  c.picked = had;
  c.goal = { cls: goal.cls || null, job: goal.job || null, race: goal.race || null, ...(goal.own ? { own: 1 } : {}) };
  return n;
}
const elementFor = (a) => Object.keys(ELEMENTS).find((k) => ELEMENTS[k].g === a) || 'fire';
const talentFor = (c, goal) => { const a = bentOf(c, goal).main, own = talentOf(c), l = ['int', 'wis', 'cha'].includes(a) ? ['wellspring', 'leader'] : ['prodigy', 'leader']; return [...l, ...Object.keys(TALENTS)].find((t) => t !== own); };
// What someone on this road takes in these classes, of each three: { 'class:slot': choice }. For what a goal is shown to be.
export function picksOf(c, goal, classes) {
  const choose = chooserFor(c, goal), out = {}, known = new Set();
  for (const [k, n] of planFor(c, { ...goal, own: false }, 60)) for (const [lv, slots] of Object.entries(CLASSES[k].grants || {})) if (n >= +lv) for (const s of slots) {
    const three = CH.slotThree(c, k, s, known);
    if (!three.length) continue;
    const x = choose(s, three, 0, k);
    known.add(CH.slotForm(c, k, x));
    if (classes.includes(k)) out[`${k}:${s}`] = x;
  }
  return out;
}
// The job somebody's levels say is theirs, and the one they have an advancement of (it can only be that one from then on).
export const mainOf = (c) => mainJob(c);
export const advancedIn = (c) => { const k = Object.keys(c.classes || {}).find((x) => c.classes[x] > 0 && TREE_CLASSES[x]?.tree.side === 'job' && TREE_CLASSES[x].tree.step !== 'base'); return k ? TREE_CLASSES[k].tree.root : null; };
// The levels as names: [[id, its name, levels], ...], and how many are left to be chosen.
export function planText(c, goal, lvl, known) {
  const plan = planFor(c, goal, lvl, known), left = lvl - plan.reduce((s, [, n]) => s + n, 0);
  return { plan: plan.map(([k, n]) => [k, classNameFor(CLASSES[k], c), n]), left };
}
// How far along their goal someone is: what it still asks for, or null when it is reached (or there is none).
export function toGoal(c) {
  const G = c?.goal;
  if (!G || G.own) return null;
  const want = [G.job, G.race].filter((k) => k && !(c.classes?.[k] >= CLASSES[k].max));
  return want.length ? want : null;
}
