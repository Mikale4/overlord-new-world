// What the class tree teaches: every kit (data/kit_*.js) read into skills, and which three each level of each class
// offers him or her. A base class has one kit for both; from the advancement on there is his (m) and hers (f).
import { readSkill, readKits, fullText } from './kitlang.js';
import { TREE_CLASSES, SLOTS_AT } from './tree.js';
import { OVERHAUL } from './overhaul.js';
import { JOB_KITS } from './kit_jobs.js';
import { RACE_KITS } from './kit_races.js';
import { KIT_TEXTS } from './kits/index.js';

export const KITS = { ...JOB_KITS, ...RACE_KITS, ...(OVERHAUL ? Object.assign({}, ...KIT_TEXTS.map(readKits)) : {}) };
// The new skills by id, for data/abilities.js to take in; and the three options: OPTIONS[class][sex][slot] = [id, id, id]
export const KIT_ABILITIES = {};
export const OPTIONS = {};
export const KIT_ERRORS = []; // lines that could not be read (tools/kitcheck.mjs, tests/tree.test.mjs: there are none)
const line = (l, o, cls) => {
  if (!l.includes('|')) return l; // a skill the game has already
  let id, A;
  try { [id, A] = readSkill(l, o); } catch (e) { KIT_ERRORS.push(`${cls}: ${e.message}`); return 'attack'; }
  if (KIT_ABILITIES[id]) { KIT_ERRORS.push(`"${A.name}" twice (${cls} and ${KIT_ABILITIES[id].by})`); return id; }
  A.by = cls;
  KIT_ABILITIES[id] = A;
  return id;
};
if (OVERHAUL) for (const [cls, K] of Object.entries(KITS)) { // (nothing is read while the switch is off)
  const read = (rows) => Object.fromEntries((rows || []).map((r, i) => [`s${i + 1}`, r.map((l) => line(l, K.o || {}, cls))]));
  if (K.s) { const r = read(K.s); OPTIONS[cls] = { m: r, f: r }; } else OPTIONS[cls] = { m: read(K.m), f: read(K.f) };
}
export const kitWords = (traits) => { for (const A of Object.values(KIT_ABILITIES)) A.desc = fullText(A, traits); };
// the three a slot offers, for him or her
export const treeOptions = (cls, slot, sex) => OPTIONS[cls]?.[sex === 'f' ? 'f' : 'm']?.[slot] || [];
// classes whose kit is not written yet (the overhaul cannot go live while there is one)
export const unwritten = () => Object.entries(TREE_CLASSES).filter(([id, c]) => ['m', 'f'].some((x) => Object.keys(OPTIONS[id]?.[x] || {}).length !== SLOTS_AT[c.tree.step].length)).map(([id]) => id);
