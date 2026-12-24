// The class overhaul's switch (docs/CLASS_PLAN.md). While LIVE is false the game plays exactly as it did: the new tree
// (data/tree.js) is there to be built and tested, but nobody meets it. It is turned on for a test with OVERHAUL=1 in
// node, or ?overhaul=1 in the address (a preview: rpg and ui code read this one constant).
export const LIVE = false;
const env = typeof process !== 'undefined' && process.env ? process.env.OVERHAUL : null;
const asked = typeof location !== 'undefined' && location.search ? new URLSearchParams(location.search).get('overhaul') : null;
export const OVERHAUL = LIVE || env === '1' || asked === '1';
// The preview (?overhaul=1 before the tree is live): it keeps its saves apart from the real ones (game/game.js SAVE_PREFIX),
// and plays alone, with no account and no online worlds, so nothing done in it can reach a real save.
export const PREVIEW = OVERHAUL && !LIVE && typeof window !== 'undefined';
