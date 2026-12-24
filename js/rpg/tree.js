// The rules of the class tree (docs/CLASS_PLAN.md, data/tree.js), asked by rpg/character.js:
//   a job's base has to be taught by a mentor; its advancement needs 15 levels of the base and its own mentor; its
//   awakening 10 levels of the advancement and the same mentor's word. Any number of bases; advancements from one base
//   only; one job awakening. A race's line is its own people's: the base they are born with, one advancement, and that
//   advancement's awakening. What each level teaches is always chosen, from three (data/treekit.js).
import { TREE_CLASSES, TREE, SLOTS_AT, isTree, raceBase } from '../data/tree.js';
import { treeOptions } from '../data/treekit.js';
import { WYRM, elementGrowth } from '../data/wyrm.js';

const sexOf = (c) => (c?.sex === 'f' ? 'f' : 'm');
export const treeRace = (race) => !!raceBase(race);
// A class's growth for him or for her (any class record: an old one has one growth for both).
// (a Wyrmling's and a True Dragon's lean toward their element: data/wyrm.js)
export const growthOf = (cl, c) => { const g = cl?.growths?.[sexOf(c)] || cl?.growth || {}; return c?.element && cl?.tree && WYRM[cl.tree.id] ? elementGrowth(g, c.element) : g; };
// Its name and its words, the same.
export const classNameFor = (cl, c) => cl?.names?.[sexOf(c) === 'f' ? 1 : 0] || cl?.name || '?';
export const classDescFor = (cl, c) => cl?.descs?.[sexOf(c) === 'f' ? 1 : 0] || cl?.desc || '';

// ---------------- What a mentor has taught ----------------
// c.taught: { class id: 1 }. Someone the player made or hired may take whatever the player has been taught
// (ctx.taught: the player's own), a story companion or a guest only their own classes (c.follows), which nobody needs
// to teach them.
export const taught = (c, id, ctx = {}) => !!(c.taught?.[id] || ctx.taught?.[id] || c.follows?.includes(id));
export function teach(c, id) { if (!isTree(id) || c.taught?.[id]) return false; (c.taught ||= {})[id] = 1; return true; }

const lv = (c, id) => c.classes?.[id] || 0;
const held = (c, side, step) => Object.keys(c.classes || {}).filter((k) => lv(c, k) > 0 && TREE_CLASSES[k]?.tree.side === side && TREE_CLASSES[k].tree.step === step);
const nm = (c, id) => classNameFor(TREE_CLASSES[id], c);

// What a tree class asks of c, in the shape classStatus gives: { id, ok, maxed?, barred?, why?, reqs, cur }
export function treeStatus(c, id, ctx = {}, race = c.race) {
  const C = TREE_CLASSES[id], T = C.tree, cur = lv(c, id);
  if (cur >= C.max) return { id, ok: false, maxed: true, reqs: [], cur };
  const bar = (why) => ({ id, ok: false, barred: true, why, reqs: [{ ok: false, text: why }], cur });
  if (c.follows && !c.follows.includes(id) && !cur) return bar(`${c.name} does not follow this path`);
  if (T.side === 'race') {
    const R = TREE.race[T.root];
    if (R.race !== race) return bar('Another people\'s');
    if (T.step === 'base') return { id, ok: true, reqs: [], cur }; // born with it
    const taken = held(c, 'race', 'adv').find((k) => k !== (T.step === 'adv' ? id : T.up));
    if (taken) return bar(`${nm(c, taken)} is the line taken: a people's line is walked once`);
  } else if (T.step !== 'base') {
    const other = held(c, 'job', 'adv').find((k) => TREE_CLASSES[k].tree.root !== T.root);
    if (other) return bar(`Advancements come from one job only: yours is ${nm(c, TREE_CLASSES[other].tree.root)}`);
    const woke = T.step === 'wake' && held(c, 'job', 'wake').find((k) => k !== id);
    if (woke) return bar(`Only one job can truly awaken: yours is ${nm(c, woke)}`);
  }
  if (cur) return { id, ok: true, reqs: [], cur };
  const reqs = [];
  if (T.up) reqs.push({ ok: lv(c, T.up) >= TREE_CLASSES[T.up].max, text: `${nm(c, T.up)} level ${TREE_CLASSES[T.up].max}`, have: lv(c, T.up) });
  reqs.push({ ok: taught(c, id, ctx), text: T.step === 'wake' ? 'Your mentor\'s word that you are ready' : 'A mentor who teaches it', mentor: true });
  return { id, ok: reqs.every((r) => r.ok), reqs, cur };
}
// Is there anything of the tree c could put a level in now, or soon: for the level-up screen, a class is worth showing
// if it is open, held, or only its mentor is wanting.
export function treeShown(st) { return st.ok || st.cur > 0 || st.reqs.some((r) => r.ok && !r.mentor); }

// ---------------- The main job ----------------
// The base of the advancement taken; before that, the base with the most levels (the first taken, if two are level).
export function mainJob(c) {
  const adv = held(c, 'job', 'adv')[0];
  if (adv) return TREE_CLASSES[adv].tree.root;
  let best = null;
  for (const k of held(c, 'job', 'base')) if (!best || lv(c, k) > lv(c, best)) best = k;
  return best;
}
export const isMain = (c, root) => mainJob(c) === root;
export const hasTree = (c) => Object.keys(c?.classes || {}).some((k) => isTree(k) && c.classes[k] > 0);
// levels in one job's whole line
export const lineLevels = (c, root) => Object.keys(c.classes || {}).reduce((s, k) => s + (TREE_CLASSES[k]?.tree.root === root ? c.classes[k] : 0), 0);
// The armour c is trained in: the main job's (an advancement may have its own: a Samurai's plate); light and cloth
// before there is a job.
export function treeArmor(c) {
  const root = mainJob(c);
  if (!root) return 'light';
  const top = held(c, 'job', 'wake').concat(held(c, 'job', 'adv')).find((k) => TREE_CLASSES[k].armor && TREE_CLASSES[k].armor !== TREE_CLASSES[root].armor);
  return TREE_CLASSES[top || root].armor || 'light';
}
// The weapon kinds c is trained with: everything any of its classes teaches, and what every people teaches its own.
export const PLAIN_ARMS = ['dagger', 'shortsword', 'club', 'staff'];
export function treeWeapons(c) {
  const s = new Set(PLAIN_ARMS);
  for (const k of Object.keys(c.classes || {})) if (lv(c, k) > 0) for (const w of TREE_CLASSES[k]?.weapons || []) s.add(w);
  return s;
}
// The attribute a weapon kind is swung with in the wrong hands (the owner's rule), while that job is the main one: a Red
// Mage's rapier, longsword and longbow by Intelligence, a Martial Artist's staff and a Thief's shortsword by Dexterity.
const HANDS = { jb_red: { rapier: 'int', longsword: 'int', longbow: 'int' }, jb_martial: { staff: 'dex' }, jb_thief: { shortsword: 'dex' } };
export const handStat = (c, kind) => HANDS[mainJob(c)]?.[kind] || null;

// ---------------- Choosing ----------------
export const treeSlotOptions = (c, cls, slot) => treeOptions(cls, slot, sexOf(c));
// Him to her, or her to him (the Draught of the Other Self): every skill chosen changes to the one in the same place of
// the other's kit, and the growth of every level to the other's. Call it after c.sex has changed; was: what it was.
export function swapKits(c, was) {
  if (was === sexOf(c)) return 0;
  let n = 0;
  c.grow ||= {};
  for (const [k, l] of Object.entries(c.classes || {})) {
    const C = TREE_CLASSES[k];
    if (!C || C.tree.step === 'base') continue;
    for (const [a, g] of Object.entries(C.growths[was])) c.grow[a] = (c.grow[a] || 0) - g * l;
    for (const [a, g] of Object.entries(C.growths[sexOf(c)])) c.grow[a] = (c.grow[a] || 0) + g * l;
    for (const slot of Object.values(C.grants).flat()) {
      const key = `${k}:${slot}`, i = treeOptions(k, slot, was).indexOf(c.rolls?.[key]);
      if (i >= 0) { c.rolls[key] = treeOptions(k, slot, sexOf(c))[i]; n++; }
    }
  }
  return n;
}
// The Fall: an angel's line becomes the fallen one's in its place, level for level.
export const TREE_FALL = { rb_angel: 'rb_fallen_angel' };
for (const [i, name] of [['angel_knight', 'knight_ruin'], ['archangel', 'fallen_archangel'], ['guardian_angel', 'apostate']]) {
  const a = TREE.race.rb_angel.adv.find(([x]) => x === `ra_${i}`), b = TREE.race.rb_fallen_angel.adv.find(([x]) => x === `ra_${name}`);
  if (a && b) { TREE_FALL[a[0]] = b[0]; TREE_FALL[a[1]] = b[1]; }
}
// Every class of the tree a character is on the way through, for someone made at a level (an adventurer, a guard, a
// lair's follower): the race's base, the job's base, one advancement and its awakening, then the race's, then more
// jobs. want: a job's base (or a class further on, which its line then leads to). rnd: 0..1, for the choices left open.
export function treePlan(c, want, rnd = Math.random) {
  const T = TREE_CLASSES[want]?.tree, jobs = Object.keys(TREE.job), pick = (l) => l[Math.floor(rnd() * l.length) % l.length];
  const root = T?.side === 'job' ? T.root : pick(jobs), J = TREE.job[root], out = [root];
  const ja = (T?.side === 'job' && T.step !== 'base' && J.adv.find((x) => x.includes(want))) || pick(J.adv);
  const rb = raceBase(c.race);
  if (rb) out.push(rb);
  out.push(...ja);
  if (rb) { const R = TREE.race[rb], ra = (T?.side === 'race' && R.adv.find((x) => x.includes(want))) || pick(R.adv); out.push(...ra); }
  out.push(...J.adv.filter((x) => x !== ja).map((x) => x[0])); // the other two advancements of the same job
  let rest = jobs.filter((x) => x !== root);
  while (rest.length) { const x = pick(rest); out.push(x); rest = rest.filter((y) => y !== x); }
  return out;
}
export { SLOTS_AT };
