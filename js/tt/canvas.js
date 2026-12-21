// A canvas for the ground textures Trap Trick's places paint (js/tt/town.js, garden.js): the page's own, or, where
// there is no page (the bake, tools/bake_tt.mjs, in node), one the bake hands in that keeps the pixels.
let factory = () => document.createElement('canvas');
export const makeCanvas = () => factory();
export function setCanvasFactory(f) { factory = f; }
