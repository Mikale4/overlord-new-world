// For tests that hold under both sets of classes but for a line or two (data/overhaul.js, the class tree and the classes
// from before it).
//   test('...', OLD, () => ...)   a rule of the old classes: run with OVERHAUL=0 (node --test does, once, for the files
//                                 that begin with old_classes.mjs); the tree's own rule has a test of its own
//   teachJobs(S.player)           a mentor has taught them every job, so that they may teach the people they make
import { OVERHAUL } from '../js/data/overhaul.js';
import { TREE_CLASSES, WAS } from '../js/data/tree.js';
export { OVERHAUL };
export const OLD = OVERHAUL ? { skip: 'a rule of the classes from before the class tree' } : {};
// A job of before as the tree has it ('fighter' -> 'jb_swordsman').
export const job = (id) => (OVERHAUL && WAS[id]?.[0]) || id;
export function teachJobs(c) { if (OVERHAUL) for (const id of Object.keys(TREE_CLASSES)) if (/^j[baw]_/.test(id)) (c.taught ||= {})[id] = 1; return c; }
