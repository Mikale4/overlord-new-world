// How much the picture asks of the device (Settings > Graphics, your choice: Quality unless you pick Fast).
// 'quality' draws everything as it was made; 'fast' is for phones and other slow GPUs, where the cost is in pixels
// and draw calls more than in the game's own code: the render scale stops at 1x and the view at 3 chunks, people
// past 30 m are drawn as one merged blocky body each (render/lod.js) and stop moving their limbs, past 35 m as a few
// plain blocks in their colours (a city's crowd, a horse or the coach at a hundredth of the triangles), land lost in
// the fog is not drawn, fewer clouds, the mini-map redrawn 15 times a second rather than every frame, and no
// full-screen vignette or blur behind panels (the browser blends those at the screen's full resolution every frame).
export const PROFILES = {
  quality: { name: 'Quality', prCap: 4, vdCap: 7, drawPeople: 110, animPeople: 50, lod: Infinity, lod2: Infinity, shadows: Infinity, clouds: 220, fx: true, fogCull: false, mapHz: 0 },
  fast: { name: 'Fast', prCap: 1, vdCap: 3, drawPeople: 80, animPeople: 30, lod: 30, lod2: 35, shadows: 30, clouds: 90, fx: false, fogCull: true, mapHz: 15 },
};

// A touch screen as the only pointer: a phone or a tablet (Settings suggests Fast there; it never picks it for you).
export function isPhone() {
  try { return !!globalThis.matchMedia?.('(pointer: coarse)').matches && !globalThis.matchMedia('(any-pointer: fine)').matches; } catch { return false; }
}
export const graphicsOf = (settings = {}) => (settings.graphics === 'fast' ? 'fast' : 'quality');
export const profileOf = (settings) => PROFILES[graphicsOf(settings)];
// What the settings come to on this device once the profile has had its say.
export const renderScale = (settings = {}) => Math.min(settings.pixelRatio || 1.25, profileOf(settings).prCap);
export const viewChunks = (settings = {}) => Math.min(settings.viewDistance || 4, profileOf(settings).vdCap);
