// What Hellsing carries (#429): Betsy, Mercy and Judgment, Absolution and the Chains of Penance, as the owner's picture
// of him has them. In the hand frame of render/folk.js weaponGrid (the grip at the origin, along +z, up y) but drawn at
// half the voxel (render/signature.js `fine: 2`), so that the engraving on the silver, and her name, can be read.
import { VX } from './vox.js';

const H = VX.hash3, glow = VX.glow;
const SV = 0xb6bdc9, SVL = 0xeef2f8, SVD = 0x7d8593, SVK = 0x4c535f, WOOD = 0x6a1319, WOODD = 0x470b10, WOODL = 0x8e2028, INK = 0x201a20, LEA = 0x2c1f1d, LEAL = 0x4a3430, BRASS = 0xc8a048, SHELL = 0xb01620, GEM = glow(0xff2a38);
const G = (jit = 0.025) => { const g = new VX.Grid(); g.jit = jit; return g; };
// silver with scrollwork cut in it: curls that run along z
const scroll = (y, z, k = 0) => { const a = Math.sin(z * 0.55 + k) * 2.1, b = Math.cos(z * 0.55 + k + 0.8) * 2.1; return Math.abs(y - a) < 0.55 || Math.abs(y - b) < 0.45; };
// a cross with flared ends, set into the side of something: x the face, its long arm down
function cross(g, x, y, z, a, b, col, gem) {
  for (let i = -b; i <= a; i++) g.set(x, y + i, z, col);
  for (let i = -a; i <= a; i++) g.set(x, y, z + i, col);
  for (const [dy, dz] of [[a, 0], [-b, 0], [0, a], [0, -a]]) for (const e of [-1, 1]) g.set(x, y + dy + (dz ? e : 0), z + dz + (dy ? e : 0), col);
  g.set(x, y, z, gem);
}
const FONT = { B: ['##.', '#.#', '##.', '#.#', '##.'], e: ['...', '.##', '###', '#..', '.##'], t: ['.#.', '###', '.#.', '.#.', '.##'], s: ['...', '.##', '#..', '..#', '##.'], y: ['...', '#.#', '.##', '..#', '##.'] };
function engrave(g, word, x, y, z, dir, col) { let p = z; for (const ch of word) { const F = FONT[ch], w = 3; F.forEach((row, j) => { for (let i = 0; i < w; i++) if (row[i] === '#') g.set(x, y - j, p + dir * i, col); }); p += dir * (w + 1); } }

// Betsy: a hunter's shotgun with a lever under the hand
export function betsy() {
  const g = G();
  // the stock, dropping to a silver butt plate, a silver cross let into each side
  for (let z = -40; z <= -3; z++) {
    const k = (-3 - z) / 37, drop = Math.round(k * 9), h = 5 + Math.round(k * 9), w = k < 0.12 ? 2 : 3;
    for (let y = -drop - h + 5; y <= 5 - Math.round(k * 5); y++) for (let x = -w; x <= w; x++) {
      const lo = -drop - h + 5, hi = 5 - Math.round(k * 5); if (Math.abs(x) === w && (y === lo || y === hi)) continue;
      g.set(x, y, z, z < -37 ? (z === -40 ? SVD : SV) : H(x >> 1, y, z >> 2) < 0.2 ? WOODD : (y * 3 + z + 90) % 11 === 0 ? WOODL : WOOD);
    }
  }
  for (const s of [-1, 1]) cross(g, s * 4, -5, -27, 3, 5, SVL, GEM);
  g.box(-3, -2, -5, 3, 6, -4, SVD);
  // the receiver, with her name on both sides of it
  for (let z = -4; z <= 20; z++) for (let y = -1; y <= 9; y++) for (let x = -3; x <= 3; x++) {
    if (Math.abs(x) === 3 && (y === -1 || y === 9)) continue;
    const edge = y === 0 || y === 8 || z === -4 || z === 20;
    g.set(x, y, z, Math.abs(x) === 3 && !edge ? (z < -1 || z > 18 ? (scroll(y - 4, z) ? SVK : SV) : SV) : edge ? SVL : SV);
  }
  engrave(g, 'Betsy', 4, 7, 17, -1, INK); engrave(g, 'Betsy', -4, 7, -1, 1, INK);
  g.box(-1, 10, -3, 1, 11, 6, SVD).box(0, 11, -7, 0, 14, -5, SVK).set(0, 15, -8, SVK); // the breech, and the hammer back
  // the loop of the lever, and the trigger inside it
  for (let a = 0; a < 60; a++) { const t = a / 60 * Math.PI * 2, y = -6.5 + Math.cos(t) * 5, z = 2 + Math.sin(t) * 8.5; for (const x of [0, 1]) g.set(x - (x && 1) + (a % 2 ? 0 : 0), Math.round(y), Math.round(z), a % 9 === 0 ? SVL : SVD).set(1, Math.round(y), Math.round(z), SVD); }
  g.box(0, -4, 5, 1, -1, 5, SVK).set(0, -5, 4, SVK);
  // the barrel over its magazine tube, a rib along the top, bands, and a mouth wide enough to put a hand in
  for (let z = 21; z <= 88; z++) for (let x = -4; x <= 4; x++) for (let y = -2; y <= 11; y++) {
    const r = Math.hypot(x, y - 6), q = Math.hypot(x, y - 0.5), R = z > 83 ? 4 : 3.3;
    if (r <= R) { if (z > 80 && r < 2.1) { if (z < 82) g.set(x, y, z, INK); continue; } g.set(x, y, z, z > 85 ? SVL : z === 84 || z === 64 || z === 46 ? SVL : y > 7 ? SV : x === 0 ? SVD : H(x, y, z >> 3) < 0.1 ? SVK : SVD); } else if (q <= 2.2 && z < 66) g.set(x, y, z, z > 62 ? SVL : SVK);
  }
  g.box(0, 10, 21, 0, 10, 82, (x, y, z) => (z % 4 < 2 ? SVD : SV)).box(0, 11, 80, 0, 12, 82, SVL);
  // the fore-end, checkered, and five shells in loops along each side of it
  for (let z = 24; z <= 46; z++) for (let x = -5; x <= 5; x++) for (let y = -4; y <= 5; y++) { if (Math.hypot(x / 5, (y - 1) / 5) > 1.06) continue; if (Math.hypot(x, y - 6) < 3.3) continue; g.set(x, y, z, z === 24 || z === 46 ? SV : (y + z) % 5 === 0 || (y - z + 90) % 5 === 0 ? WOODD : WOOD); }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const z = 27 + i * 4; for (let y = -1; y <= 6; y++) for (const dz of [0, 1]) for (const dx of [0, 1]) g.set(s * (5 + dx), y, z + dz, y < 1 ? BRASS : y === 2 ? LEA : dx ? SHELL : 0x8a0e18); }
  // the sling: from the toe of the stock up to a ring under the barrel
  for (let i = 0; i <= 120; i++) { const k = i / 120, z = -34 + k * 94, y = -13 + k * 11 - Math.sin(k * Math.PI) * 7; g.box(-1, Math.round(y), Math.round(z), 1, Math.round(y) + 1, Math.round(z), i % 13 === 0 ? LEAL : LEA); }
  g.box(-1, -3, 59, 1, -1, 61, SV).box(-1, -15, -36, 1, -13, -33, SV);
  return g;
}

// Mercy and Judgment: long-slided silver pistols, dark red grips with a cross in each
export function silverPistol(name = 'mercy') {
  const g = G(), k0 = name === 'mercy' ? 0 : 1.7;
  for (let y = -13; y <= 2; y++) { const z = Math.round(y * 0.34); for (let x = -2; x <= 2; x++) for (let i = -5; i <= 2; i++) { const side = Math.abs(x) === 2; if (side && (i === -5 || i === 2)) continue; g.set(x, y, z + i, y === -13 || y === -12 ? SV : i === 2 || i === -5 ? SVD : side ? ((y * 2 + i + 40) % 5 === 0 ? WOODD : WOOD) : SVD); } }
  for (const s of [-1, 1]) cross(g, s * 3, -5, -3, 2, 3, SVL, GEM);
  for (let z = -8; z <= 36; z++) for (let y = 3; y <= 9; y++) for (let x = -2; x <= 2; x++) {
    if (Math.abs(x) === 2 && (y === 9 || (y === 3 && z > 20))) continue;
    const side = Math.abs(x) === 2;
    g.set(x, y, z, z === 36 && Math.abs(x) < 2 && y > 5 && y < 9 ? INK : z < -3 && side && z % 2 ? SVK : y === 9 ? SVL : side && y > 4 && z > 0 && scroll(y - 6, z, k0) ? SVK : y === 4 ? SVD : side && z > 6 && z < 13 && y > 6 ? INK : SV);
  }
  g.box(-1, 3, 20, 1, 4, 34, SVD).box(0, 10, 33, 0, 11, 34, SVL).box(-1, 10, -7, -1, 11, -6, SVK).box(1, 10, -7, 1, 11, -6, SVK).box(0, 7, -11, 0, 11, -9, SVD);
  for (let i = 0; i <= 16; i++) { const t = i / 16 * Math.PI; g.set(0, Math.round(1 - Math.sin(t) * 5), Math.round(8 - Math.cos(t) * 5), SVD); } g.box(0, -1, 6, 0, 2, 6, SVK);
  return g;
}

// Absolution: a silver longsword, a red grip wound with wire, a red stone in the cross of it
export function absolution() {
  const g = G();
  for (let z = -13; z <= 4; z++) for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) if (Math.hypot(x, y) <= 2.2) g.set(x, y, z, (z + y + 40) % 4 === 0 ? SVL : (z & 1) ? 0x7a1018 : 0x5a0c12);
  g.ell(0, 0, -16.5, 2.6, 3.4, 3.4, SV); for (const s of [-1, 1]) g.box(s * 3, -1, -17, s * 3, 1, -16, GEM);
  for (let y = -15; y <= 15; y++) { const a = Math.abs(y), w = a > 11 ? 2 : a > 4 ? 1 : 2; g.box(-w, y, 5 - (a > 12 ? 1 : 0), w, y, 7 + (a > 12 ? 2 : 0), a > 12 ? SVL : H(1, y, 1) < 0.2 ? SVD : SV); }
  for (const y of [-14, 14]) g.box(0, y - 1, 8, 0, y + 1, 11, SVL);
  g.ell(0, 0, 6, 3, 4, 3, SV); for (const s of [-1, 1]) g.ell(s * 3, 0, 6, 1, 2, 2, GEM);
  g.box(-1, -4, 9, 1, 4, 14, (x, y, z) => (scroll(y, z, 1) ? SVK : SVD));
  for (let z = 15; z <= 98; z++) {
    const w = z > 82 ? Math.max(0, Math.round((98 - z) * 0.25)) : 4;
    for (let y = -w; y <= w; y++) { const e = Math.abs(y) === w; g.set(0, y, z, e ? 0xffffff : Math.abs(y) <= 1 ? (z < 66 && z % 9 === 0 ? glow(0xfff0c8) : SVD) : SVL); if (!e && Math.abs(y) < 3 && z < 90) { const c = Math.abs(y) <= 1 && z < 72 ? SVK : SV; g.set(1, y, z, c); g.set(-1, y, z, c); } }
  }
  return g;
}

// The Chains of Penance: consecrated links hanging from a red-bound handle, a stone in a silver claw at the end
export function chainsOfPenance() {
  const g = G();
  for (let z = -12; z <= 4; z++) for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) if (Math.hypot(x, y) <= 2.2) g.set(x, y, z, z === -12 || z === 4 || z === -4 ? SVL : (z & 1) ? 0x7a1018 : 0x4a0a10);
  g.ell(0, 0, -14, 2.4, 2.4, 2, SV); cross(g, 3, 0, -4, 2, 3, SVL, GEM); cross(g, -3, 0, -4, 2, 3, SVL, GEM);
  const at = (t) => [0, -(t * t * 40 - Math.sin(t * 5) * 4), 6 + t * 50];
  const N = 19;
  for (let i = 0; i < N; i++) {
    const [, y, z] = at((i + 0.5) / N), [, y1, z1] = at((i + 1) / N), a = Math.atan2(y1 - y, z1 - z);
    for (let k = 0; k < 26; k++) { const t = k / 26 * Math.PI * 2, u = Math.cos(t) * 2.9, v = Math.sin(t) * 1.7, z2 = z + u * Math.cos(a), y2 = y + u * Math.sin(a); if (i % 2) g.set(Math.round(v), Math.round(y2), Math.round(z2), k % 7 === 0 ? SVL : SVD); else g.set(0, Math.round(y2 + v * Math.cos(a)), Math.round(z2 - v * Math.sin(a)), k % 5 === 0 ? SVL : SV); }
  }
  const [, y, z] = at(1.03); g.ell(0, y - 1, z, 2.6, 3.6, 2.6, 0x9a0e1a).set(0, Math.round(y), Math.round(z) + 3, GEM); for (const s of [-1, 1]) g.box(s * 3, Math.round(y) - 2, Math.round(z), s * 3, Math.round(y) + 2, Math.round(z), SVL);
  return g;
}

export const HELLSING_MODELS = {
  betsy: { build: betsy, fine: 2, fx: ['holy'], col: 0xff4a4a },
  mercy_and_judgment: { build: () => silverPistol('mercy'), fine: 2, fx: ['holy'], col: 0xf4f0e0 },
  absolution: { build: absolution, fine: 2, fx: ['holy'], col: 0xfff0c8 },
  chains_of_penance: { build: chainsOfPenance, fine: 2, fx: ['holy'], col: 0xffe0c0 },
};
