// The rules of the class tree (docs/CLASS_PLAN.md, data/tree.js), asked by rpg/character.js:
//   a job's base has to be taught by a mentor; its advancement needs 15 levels of the base and its own mentor; its
//   awakening 10 levels of the advancement and the same mentor's word. Any number of bases; advancements from one base
//   only; one job awakening. A race's line is its own people's: the base they are born with, one advancement, and that
//   advancement's awakening. What each level teaches is always chosen, from three (data/treekit.js).
import { TREE_CLASSES, TREE, SLOTS_AT, WAS, isTree, raceBase, raceTree } from '../data/tree.js';
import { treeOptions, ownInstead } from '../data/treekit.js';
import { WYRM, elementGrowth } from '../data/wyrm.js';
import { followsOf, roadFor, guestOf, guestStep, kindSet } from '../data/follows.js';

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
// to teach them. (review) The line of their own people they need no mentor of yours for: they are born to it, and no mentor
// would ever teach you another people's (ctx.hired).
export const ownSet = (c) => c?.follows || followsOf(c) || kindSet(c);
export const taught = (c, id, ctx = {}) => !!(c.taught?.[id] || ctx.taught?.[id] || (ctx.hired && TREE_CLASSES[id]?.tree.side === 'race') || ownSet(c)?.includes(id));
// What the player's mentors have taught someone of theirs (S: the save): for treeStatus and the level-up screen.
// (no mentor teaches a player who is one of the guests, sim/asguest.js: the job classes such a one has a level in are what
// they can pass on)
export const taughtBy = (P) => (P?.guest ? Object.fromEntries(Object.keys(P.classes || {}).filter((k) => P.classes[k] > 0 && TREE_CLASSES[k]?.tree.side === 'job').map((k) => [k, 1])) : P?.taught || {});
export const mentorsOf = (S, c) => (!c || c === S.player || c.isPlayer || ownSet(c) ? {} : { taught: taughtBy(S.player), hired: true });
// c.regain: how many of the levels waiting were theirs before the class tree (rpg/moveover.js): those go into any class,
// taught or not, and what they take with them is theirs from then on (c.kept: no mentor taught it).
export function takeBack(c, id) {
  if (!(c.regain > 0)) return;
  if (teach(c, id)) (c.kept ||= {})[id] = 1;
  if (!--c.regain) delete c.regain;
}
export function teach(c, id) { if (!isTree(id) || c.taught?.[id]) return false; (c.taught ||= {})[id] = 1; return true; }

const lv = (c, id) => c.classes?.[id] || 0;
const held = (c, side, step) => Object.keys(c.classes || {}).filter((k) => lv(c, k) > 0 && TREE_CLASSES[k]?.tree.side === side && TREE_CLASSES[k].tree.step === step);
const nm = (c, id) => classNameFor(TREE_CLASSES[id], c);

// Why a body cannot take up a job at all, or null: filled in by rpg/character.js, which knows about hands.
export const bodyBar = { of: null };
// What a tree class asks of c, in the shape classStatus gives: { id, ok, maxed?, barred?, why?, reqs, cur }
export function treeStatus(c, id, ctx = {}, race = c.race) {
  const C = TREE_CLASSES[id], T = C.tree, cur = lv(c, id);
  if (cur >= C.max) return { id, ok: false, maxed: true, reqs: [], cur };
  const bar = (why) => ({ id, ok: false, barred: true, why, reqs: [{ ok: false, text: why }], cur });
  const set = ownSet(c);
  if (C.only && !set?.includes(id)) return bar('One person\'s own: nobody else can take it'); // (a guest's: data/guests.js)
  const body = !cur && T.side === 'job' && bodyBar.of?.(c, id); if (body) return bar(body);
  if (set && !set.includes(id) && !cur) return bar(`${c.name} does not follow this path`);
  if (T.mastery) {
    const reqs=T.mastery.map(k=>{
      const have=lv(c,k), max=TREE_CLASSES[k].max;
      return {ok:have>=max,have,text:nm(c,k)+' level '+max};
    });
    return {id,cur,reqs,ok:reqs.every(r=>r.ok),mastery:true};
  }
  if (T.side === 'race') {
    const R = raceTree(T.root);
    if (R.race !== race && !set?.includes(id)) return bar('Another race\'s');
    if (T.step === 'base') return { id, ok: true, reqs: [], cur }; // born with it
    const taken = held(c, 'race', 'adv').find((k) => k !== (T.step === 'adv' ? id : T.up));
    if (taken) return bar(`${nm(c, taken)} is the line taken: only one line of a race can be learned`);
  } else if (T.step !== 'base') {
    // (a guest's own classes, and their partner's, are each counted by themselves: data/guests.js)
    const other = held(c, T.side, 'adv').find((k) => TREE_CLASSES[k].tree.root !== T.root);
    if (other) return bar(`${T.side === 'job' ? 'Advancements come from one job only: yours is' : `Of ${c.name}'s own bases, one is advanced: it is`} ${nm(c, TREE_CLASSES[other].tree.root)}`);
    const woke = T.step === 'wake' && held(c, T.side, 'wake').find((k) => k !== id);
    if (woke) return bar(`${T.side === 'job' ? 'Only one job can truly awaken: yours is' : 'One of these can truly awaken: it is'} ${nm(c, woke)}`);
  }
  if (cur) return { id, ok: true, reqs: [], cur };
  const reqs = [];
  if (T.up) reqs.push({ ok: lv(c, T.up) >= TREE_CLASSES[T.up].max, text: `${nm(c, T.up)} level ${TREE_CLASSES[T.up].max}`, have: lv(c, T.up) });
  if (!T.free) reqs.push({ ok: c.regain > 0 || taught(c, id, ctx), text: T.step === 'wake' ? 'Your mentor\'s word that you are ready' : 'A mentor who teaches it', mentor: true });
  return { id, ok: reqs.every((r) => r.ok), reqs, cur };
}
// Is there anything of the tree c could put a level in now, or soon: for the level-up screen, a class is worth showing
// if it is open, held, or only its mentor is wanting.
export function treeShown(st) { return st.mastery || st.ok || st.cur > 0 || st.reqs.some((r) => r.ok && !r.mentor); }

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
// ... and of a guest's own three bases, the same.
export function ownJob(c) { const adv = held(c, 'own', 'adv')[0]; return adv ? TREE_CLASSES[adv].tree.root : held(c, 'own', 'base').sort((a, b) => lv(c, b) - lv(c, a))[0] || null; }
export const hasTree = (c) => Object.keys(c?.classes || {}).some((k) => isTree(k) && c.classes[k] > 0);
// levels in one job's whole line
export const lineLevels = (c, root) => Object.keys(c.classes || {}).reduce((s, k) => s + (TREE_CLASSES[k]?.tree.root === root ? c.classes[k] : 0), 0);
// The armour c is trained in: the main job's (an advancement may have its own: a Samurai's plate); light and cloth
// before there is a job.
export function treeArmor(c) {
  const root = mainJob(c) || ownJob(c);
  if (!root) return 'light';
  const side = TREE_CLASSES[root].tree.side, top = held(c, side, 'wake').concat(held(c, side, 'adv')).find((k) => TREE_CLASSES[k].armor && TREE_CLASSES[k].armor !== TREE_CLASSES[root].armor);
  return TREE_CLASSES[top || root].armor || 'light';
}
// The weapon kinds c is trained with: everything any of its classes teaches, and what every people teaches its own.
export const PLAIN_ARMS = ['dagger', 'shortsword', 'club', 'staff'];
// (a player who is one of the guests, sim/asguest.js, has always known how to use what is theirs alone: data/kits.js)
const OWN_ARMS = { trap_trick: ['cards'], hellsing: ['shotgun', 'pistol', 'longsword', 'whip'] };
export function treeWeapons(c) {
  const s = new Set(PLAIN_ARMS);
  for (const w of OWN_ARMS[c.guest] || []) s.add(w);
  if (c.firstArm) s.add(c.firstArm); // (what a player chose to begin with: data/kits.js startingArms)
  for (const k of Object.keys(c.classes || {})) if (lv(c, k) > 0) for (const w of TREE_CLASSES[k]?.weapons || []) s.add(w);
  return s;
}
// Who learns to use a weapon kind, for its card: everyone, or the jobs that teach it (c: who is reading, for his or hers).
export function armsTaughtBy(kind, c = null) {
  if (PLAIN_ARMS.includes(kind)) return 'Everyone';
  const of = (step) => Object.keys(TREE_CLASSES).filter((k) => { const T = TREE_CLASSES[k]; return T.tree.side === 'job' && T.tree.step === step && T.weapons?.includes(kind); });
  return [...of('base'), ...of('adv')].map((k) => classNameFor(TREE_CLASSES[k], c)).join(', ') || null;
}
// The attribute a weapon kind is swung with in the wrong hands (the owner's rule), while that job is the main one: a Red
// Mage's rapier, longsword and longbow by Intelligence, a Martial Artist's staff and a Thief's shortsword by Dexterity.
const HANDS = { jb_red: { rapier: 'int', longsword: 'int', longbow: 'int' }, jb_martial: { staff: 'dex' }, jb_thief: { shortsword: 'dex' } };
export const handStat = (c, kind) => HANDS[mainJob(c)]?.[kind] || null;

// ---------------- Choosing ----------------
// the three, one of them c's own race's in a base class. race: what c counts as (rpg/character.js classRace)
export const treeSlotOptions = (c, cls, slot, race = c.race) => treeOptions(cls, slot, sexOf(c), race);
// c has another race now: what was the old race's own in a base class becomes the new race's in the same place.
export function swapRaceKits(c, race = c.race) {
  let n = 0;
  for (const [key, id] of Object.entries(c.rolls || {})) { const [cls, slot] = key.split(':'), to = ownInstead(id, cls, slot, race); if (to) { c.rolls[key] = to; n++; } }
  return n;
}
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
// lair's follower): the job's base and one advancement, the race's base, the awakening, then the race's line, then more
// jobs. want: a job's base (or a class further on, which its line then leads to). rnd: 0..1, for the choices left open.
// What they have already begun is what they go on with.
export function treePlan(c, want, rnd = Math.random) {
  const T = TREE_CLASSES[want]?.tree, jobs = Object.keys(TREE.job), pick = (l) => l[Math.floor(rnd() * l.length) % l.length];
  const has = (side) => held(c, side, 'wake')[0] || held(c, side, 'adv')[0];
  const root = T?.side === 'job' ? T.root : mainJob(c) || pick(jobs), J = TREE.job[root], out = [root];
  const ja = (T?.side === 'job' && T.step !== 'base' && J.adv.find((x) => x.includes(want))) || J.adv.find((x) => x.includes(has('job'))) || pick(J.adv);
  const rb = raceBase(c.race);
  out.push(ja[0], ...(rb ? [rb] : []), ja[1]);
  if (rb) { const R = raceTree(rb), ra = R.adv.find((x) => x.includes(has('race'))) || (T?.side === 'race' && R.adv.find((x) => x.includes(want))) || pick(R.adv); out.push(...ra); }
  out.push(...J.adv.filter((x) => x !== ja).map((x) => x[0])); // the other two advancements of the same job
  let rest = jobs.filter((x) => x !== root);
  while (rest.length) { const x = pick(rest); out.push(x); rest = rest.filter((y) => y !== x); }
  return out;
}

// ---------------- The world's people ----------------
// Their records still name the trade they always had (a gladiator is a 'fighter', a lair's shaman a 'shaman'), and the
// tree has a place for every one of those (data/tree.js WAS). A road is the order they take the tree's classes in: the
// line of the trade that says most about them, their people's, and the bases of their other trades. The same person
// always walks the same road (their own dice), so a gladiator built again for every bout is the same gladiator.
function diceOf(c) { let h = 2166136261; for (const ch of `${c.rollSeed ?? c.id ?? c.name}|road`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return () => { h = (h + 0x6d2b79f5) >>> 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// olds: [[an old class's id (or a tree one's), its levels], ...]
export function roadOf(c, olds) {
  const own = ownSet(c) || roadFor(c);
  if (own) return own;
  const to = olds.map(([k, n]) => [isTree(k) ? k : WAS[k]?.at(-1), n || 1]).filter(([k]) => k), jobs = to.filter(([k]) => TREE_CLASSES[k].tree.side === 'job');
  const deep = { base: 0, adv: 1, wake: 2 }, by = (l) => [...l].sort((a, b) => deep[TREE_CLASSES[b[0]].tree.step] - deep[TREE_CLASSES[a[0]].tree.step] || b[1] - a[1])[0]?.[0];
  const race = by(to.filter(([k]) => TREE_CLASSES[k].tree.side === 'race')), plan = treePlan(c, by(jobs) || race, diceOf(c));
  // (a branch of their people's that their record names, over the one the dice would take)
  if (race && raceBase(c.race) === TREE_CLASSES[race].tree.root && !held(c, 'race', 'adv').length) {
    const line = raceTree(raceBase(c.race)).adv, mine = line.find((x) => x.includes(race));
    if (mine) { const at = plan.findIndex((k) => line.some((x) => x[0] === k)); plan.splice(at, 2, ...mine); }
  }
  const more = jobs.map(([k]) => TREE_CLASSES[k].tree.root).filter((k) => k !== plan[0]);
  const lead = plan.filter((k) => !more.includes(k)), cut = lead.findIndex((k, i) => i && TREE_CLASSES[k].tree.side === 'job' && TREE_CLASSES[k].tree.step === 'base');
  return [...new Set([...lead.slice(0, cut), ...more, ...lead.slice(cut)])];
}
// The class the next level goes into, of someone whose record says "one more level of <old>".
// (a guest's own road says how far to go in each before the next: data/guests.js)
export const guestNext = (c) => guestStep(c, (k) => treeStatus(c, k).ok);
export const roadStep = (c, old) => (guestOf(c) ? guestNext(c) : null) || roadOf(c, [[old, 1]]).find((k) => TREE_CLASSES[k] && lv(c, k) < TREE_CLASSES[k].max) || null;
// The levels c has in what an old class id stood for: the old class's own, and those of the tree's in its place (a base's
// whole line; an advancement and its awakening). For the rules that ask how much of a thief or a necromancer someone is.
export function levelsAs(c, old) {
  let n = lv(c, old);
  const to = WAS[old];
  if (!to) return n;
  const T = TREE_CLASSES[to[0]].tree;
  if (T.step === 'base') return n + lineLevels(c, T.root);
  for (const k of Object.keys(c?.classes || {})) { const t = TREE_CLASSES[k]?.tree; if (t && (to.includes(k) || to.includes(t.up))) n += c.classes[k]; }
  return n;
}
export { SLOTS_AT };
