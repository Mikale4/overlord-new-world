// Teleporting, seen: every way anyone vanishes from one place and appears in another (the battle's blinks, flips and
// steps through the Wonder Garden, Teleportation and Gate in the world, the guild ring, a scene's teleport). It is
// never a cut: the body is drawn up into a thread of light and is gone, a streak crosses to where it is going, and it
// is drawn back out of the light there, in the colours of the magic that moved it.
// The effects go through a render/vfx.js VFX (and Trap Trick's cards through render/ttprops.js ttFx); the body's own
// shape over the two halves is warpShape, which each caller applies to its model as it drives it.
import { THREE } from './renderer.js';
import { ttFx } from './ttprops.js';

// col: the particles; main: rings, columns and the streak; cards: Trap Trick's own cards fly; petals: the Wonder
// Garden's; grin: a grin stays behind a moment (the Cheshire Trickster); dark: shadow, drawn solid (not glowing)
export const WARP = {
  arcane: { col: [0x9a7aff, 0x6ab0ff, 0xe8e0ff], main: 0x8a7aff },
  gate: { col: [0x2a1a3a, 0x5a2a8a, 0x120a18], main: 0x6a2aaa, dark: true, disc: true },
  cards: { col: [0xffffff, 0xd02a4a, 0x2a2a3a, 0xffd0e0], main: 0xff6a9a, cards: true },
  garden: { col: [0xff8ad0, 0xffd0f0, 0x8ad86a, 0xfff0a0], main: 0xff8ad0, cards: true, petals: true },
  grin: { col: [0xc060ff, 0xff70c0, 0xffffff], main: 0xc060ff, grin: true },
  shadow: { col: [0x3a1a5a, 0x7a2ad0, 0x1a1020], main: 0x7a2ad0, dark: true },
  blood: { col: [0xd01a24, 0x8a0a14, 0xff5a4a, 0x3a060c], main: 0xc8101a, disc: true, mist: true }, // Hellsing's Crimson Step: red mist, low along the ground
  ring: { col: [0xffd86a, 0xfff0c0, 0x9a6a2a], main: 0xffc040 }, // the Ring of Ainz Ooal Gown's gold
};
export const WARP_OUT = 0.34, WARP_GAP = 0.14, WARP_IN = 0.32;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = (k) => k * k, easeOut = (k) => 1 - (1 - k) * (1 - k);

// The body over the warp: going (out, k 0 -> 1) it narrows to a thread and stretches up a little, turning a full
// turn; coming (k 0 -> 1) the reverse. Returns { sx, sy, spin } to multiply the model's own scale and add to its yaw.
export function warpShape(k, out) {
  const e = out ? ease(k) : 1 - easeOut(k);
  return { sx: Math.max(0.03, 1 - e * 0.97), sy: 1 + e * 0.35, spin: (out ? 1 : -1) * e * Math.PI * 2 };
}

// a grin hanging in the air where the body was (the Cheshire Trickster's)
function grin(vfx, at, col, camera) {
  const geo = new THREE.RingGeometry(0.2, 0.28, 24, 1, Math.PI * 1.15, Math.PI * 0.7);
  const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const m = new THREE.Mesh(geo, mat); m.position.copy(at); m.renderOrder = 8;
  return vfx.add(m, 1.1, (k) => { if (camera) m.quaternion.copy(camera.quaternion); mat.opacity = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4; m.scale.setScalar(1 + k * 0.15); }, [mat, geo]);
}

// leaving from feet (a Vector3 at the ground), h: the body's height
export function warpOutFx(vfx, scene, feet, h = 1.8, style = 'arcane', camera = null) {
  const P = WARP[style] || WARP.arcane, chest = feet.clone().setY(feet.y + h * 0.58);
  vfx.ring(feet, 0.15, 1.1, P.main, 0.55, { a: 0.85 });
  vfx.pillar(feet, 0.32, h * 1.35, P.main, 0.5, { a: P.dark ? 0.45 : 0.6 });
  if (P.disc) vfx.disc(feet, 1.1, P.main, 0.8, { a: 0.5, fadeIn: true });
  vfx.glow(chest, h * 0.9, P.main, 0.45, { size1: h * 1.4, a: P.dark ? 0.5 : 0.8 });
  vfx.burst(chest, 24, { col: P.col, speed: 1.1, up: 1.8, g: -1.4, drag: 1.6, life: 0.75, size: 0.07, size1: 0.02, glow: !P.dark });
  if (P.cards && scene) ttFx.cardWhirl(scene, feet, P.petals ? 10 : 14, h * 0.95);
  if (P.petals) vfx.burst(chest, 14, { col: [0xff8ad0, 0xffc0e8], glow: false, speed: 1.4, up: 0.6, g: 1.2, drag: 2, life: 1.2, size: 0.09, size1: 0.05 });
  if (P.mist) vfx.burst(chest, 40, { col: [0x6a0a12, 0xa0141c, 0x3a060c], glow: false, speed: 1.7, up: 0.2, g: 0.2, drag: 2.2, life: 1.1, size: 0.2, size1: 0.34 });
  if (P.grin) grin(vfx, feet.clone().setY(feet.y + h * 0.82), 0xff9ae0, camera);
}
// the streak between (chest to chest)
export function warpStreakFx(vfx, scene, a, b, style = 'arcane') {
  const P = WARP[style] || WARP.arcane;
  if (a.distanceTo(b) < 1.2) return;
  vfx.beam(a, b, P.main, P.dark ? 0.05 : 0.07, 0.24);
  if (P.cards && scene) ttFx.cardFlight(scene, a, b, 8, 0.3);
}
// arriving at feet
export function warpInFx(vfx, scene, feet, h = 1.8, style = 'arcane') {
  const P = WARP[style] || WARP.arcane, chest = feet.clone().setY(feet.y + h * 0.58);
  vfx.ring(feet, 1.2, 0.2, P.main, 0.45, { a: 0.85 });
  vfx.pillar(feet, 0.4, h * 1.35, P.main, 0.45, { a: P.dark ? 0.45 : 0.6, drop: true });
  if (P.disc) vfx.disc(feet, 1.1, P.main, 0.9, { a: 0.5, fadeIn: true });
  vfx.glow(chest, h * 1.1, P.main, 0.4, { size1: h * 0.4, a: P.dark ? 0.5 : 0.85 });
  // the light comes together where the body is drawn out of it
  for (let i = 0; i < 18; i++) {
    const a = Math.random() * Math.PI * 2, r = 0.7 + Math.random() * 0.5, y = chest.y + (Math.random() - 0.3) * h * 0.6;
    vfx.p({ x: feet.x + Math.cos(a) * r, y, z: feet.z + Math.sin(a) * r, vx: -Math.cos(a) * r * 2.6, vy: (chest.y - y) * 2, vz: -Math.sin(a) * r * 2.6, life: 0.36, size: 0.07, size1: 0.02, col: P.col[i % P.col.length], glow: !P.dark });
  }
  vfx.burst(V(feet.x, feet.y + 0.1, feet.z), 10, { col: P.col, speed: 1.6, up: 0.4, g: 3, flat: true, life: 0.5, size: 0.06, glow: !P.dark });
  if (P.cards && scene) ttFx.cardPuff(scene, chest, P.petals ? 7 : 10);
  if (P.petals) vfx.burst(chest, 12, { col: [0xff8ad0, 0xffc0e8], glow: false, speed: 1.6, up: 0.8, g: 1.2, drag: 2, life: 1.1, size: 0.09, size1: 0.05 });
}
