// The class overhaul's switch (docs/CLASS_PLAN.md): the class tree (data/tree.js) is LIVE. The old classes stay in the
// code for the world's own people and for the tests of battles built on them (OVERHAUL=0 in node: tests/old_classes.mjs).
export const LIVE = true;
const env = typeof process !== 'undefined' && process.env ? process.env.OVERHAUL : null;
const asked = typeof location !== 'undefined' && location.search ? new URLSearchParams(location.search).get('overhaul') : null;
export const OVERHAUL = env !== '0' && (LIVE || env === '1' || asked === '1'); // (OVERHAUL=0 in node: the old classes, for the tests of battles built on them: tests/old_classes.mjs)
// The preview (?overhaul=1 before the tree is live): it keeps its saves apart from the real ones (game/game.js SAVE_PREFIX),
// and plays alone, with no account and no online worlds, so nothing done in it can reach a real save.
export const PREVIEW = OVERHAUL && !LIVE && typeof window !== 'undefined';
