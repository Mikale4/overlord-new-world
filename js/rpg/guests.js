// The four guests under the class tree (data/guests.js, behind data/overhaul.js): the levels nobody chooses for them,
// taken along the road written for each, and the change from the classes they had before. sim/frieren.js, sim/greyrat.js,
// sim/rimuru.js, sim/traptrick.js and game/pghouse.js all grow them through here.
import * as CH from './character.js';
import { OVERHAUL } from '../data/overhaul.js';
import { CLASSES } from '../data/classes.js';
import { guestOf } from '../data/follows.js';
import { guestNext } from './tree.js';
import { treeOptions } from '../data/treekit.js';

// Do their levels go by the tree? (off: never)
export const onRoad = (c) => OVERHAUL && !!guestOf(c);
// The next level of their road; initial: it is not paid for from pendingLevels (someone made at a level). The class it
// went into, or null when there is none to take.
export function guestLevel(c, initial = false) {
  const id = totalRoom(c) ? guestNext(c) : null;
  return id && CH.addClassLevel(c, id, initial) ? id : null;
}
const totalRoom = (c) => CH.totalLevel(c) < CH.MAX_LEVEL;
export function guestLevels(c) { let n = 0; while (c.pendingLevels > 0 && guestLevel(c)) n++; return n; }
export function guestTo(c, L) { while (CH.totalLevel(c) < L && guestLevel(c, true)); return c; }

// What a build in the old classes knew: { old class: levels } as they stood
export function oldKnown(c, classes) { const d = { ...c, classes: { ...classes }, rolls: {}, learned: [], equip: {} }; return CH.knownAbilities(d); }
// Whatever of these they do not know by their classes now, they know as something learned ("she keeps every skill")
export function keepSkills(c, ids) {
  c.learned ||= [];
  for (const id of ids) if (!OWN_STEPS.test(id) && !CH.knownAbilities(c).includes(id) && !c.learned.includes(id)) c.learned.push(id);
  const own = CH.knownAbilities({ ...c, learned: [], equip: {} });
  c.learned = c.learned.filter((id) => !own.includes(id)); // (what a class gives is not learned twice)
  return c;
}
const OWN_STEPS = /^(attack$|mk_rank_|uq_|rc_|pt_)/; // (the ranks of his suits are counted from the classes themselves: rpg/frames.js; a people's own comes with the people)
export const oldClasses = (c) => Object.keys(c?.classes || {}).filter((k) => c.classes[k] > 0 && !CLASSES[k]?.tree);

// Gojo's and Sukuna's classes first came with the same sixteen fillers between their own techniques (#452): a save from
// those days holds skills that are not there any more. Each becomes what stands in the same place of the same three now.
const SECOND = /_(trace|footwork|shock|reserve|pierce|timing|snare|execution)$/, THIRD = /_(rush|veil|mend|guard|shift|focus|renewal|shelter)$/;
export function sorcererSkills(c) {
  if (!['gojo', 'sukuna'].includes(guestOf(c))) return 0;
  let n = 0;
  for (const [key, id] of Object.entries(c.rolls || {})) {
    const [cls, slot] = key.split(':'), three = CLASSES[cls]?.only ? treeOptions(cls, slot, c.sex, c.race) : [];
    if (!three.length || three.includes(id)) continue;
    if ((id === 'k_mahoraga' || id === 'k_infinity') && c.picked) delete c.picked[key]; // (these come with their classes now: whoever had chosen one has a choice over)
    c.rolls[key] = three[SECOND.test(id) ? 1 : THIRD.test(id) ? 2 : 0]; n++;
  }
  return n;
}
// A guest from before the class tree: the same level, taken again along the road, everything they knew kept, and their
// attributes, what was spent on them, their gear and the rest as they were. True if there was anything to change.
export function guestMove(c) {
  if (OVERHAUL && c) sorcererSkills(c);
  if (!onRoad(c) || !oldClasses(c).length) return false;
  // The preview schools bundled locked techniques into base kits. Rebuild
  // those rolls so a pre-mastery save cannot cast a locked expansion.
  const rebuild = ['gojo','sukuna'].includes(guestOf(c));
  const L = CH.totalLevel(c), knew = rebuild ? [] : CH.knownAbilities({ ...c, equip: {} }), was = CH.derived(c);
  if (rebuild) for (const key of Object.keys(c.rolls || {})) {
    if (/^g[baw]_/.test(key)) delete c.rolls[key];
  }
  const part = (v, m) => (m > 0 ? Math.min(1, Math.max(0, (v ?? m) / m)) : 1), hp = part(c.hp, was.maxHp), mp = part(c.mp, was.maxMp), sp = part(c.sp, was.maxSp);
  const pend = c.pendingLevels || 0, peak = c.peak;
  for (const k of Object.keys(c.rolls || {})) if (!CLASSES[k.split(':')[0]]?.tree) delete c.rolls[k];
  c.classes = {}; c.grow = Object.fromEntries(CH.ATTRS.map((a) => [a, 0]));
  guestTo(c, L);
  c.pendingLevels = pend; if (peak) c.peak = Math.max(peak, L);
  keepSkills(c, knew);
  const now = CH.derived(c);
  c.hp = Math.max(1, Math.round(now.maxHp * hp)); c.mp = Math.round(now.maxMp * mp); c.sp = Math.round(now.maxSp * sp);
  return true;
}
