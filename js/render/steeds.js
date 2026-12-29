// The great horses (rpg/horses.js, variants 16 on): their colours, and what each has that no plain horse has. The horse
// itself, its saddle and its legs are render/beasts.js horse(); it hands its shape kit in here (K) and calls in turn
// steedCoat (what colour a voxel of hide is), steedBody (on the body once it is built), steedHead, steedFeet and, for the
// one that has them, steedWings. All of them are this game's own.
import { VX } from './vox.js';
const H = VX.hash3, glow = VX.glow;

// The same words as HORSE's own in beasts.js (L, w, nk, lr, hair, cloth, drape...), and these:
//   patch  white patches        stars  a night sky in the hide     veins  { col, n }: light running through it
//   fade   paler and thinner toward the ground                     flame, wild  how the mane and tail go
//   horn 'spiral' | 'ram'       brow  a light on its brow, 'sun' or 'star'
//   lamp   a lantern at its collar     number  a race number on its cloth     fins, weed  a water horse's
//   steel  plates and seams     wings  their colours: [feather, tip, arm]     shoe  the colour of its hooves
export const STEEDS = [
  { cloth: 0x4a6a3a, coat: 0x7a4424, mane: 0x2a1a12, leg: 0xece4d6, muzzle: 0x6a4a3a, L: 28, w: 1.04, nk: 1.02, lr: 1.04, hair: 'long', patch: 0xf2ece0, roll: 0x9a7a4a, weave: 0xe0c070, blaze: true, bell: 0xe0b040 }, // 16 drover's piebald
  { cloth: 0x5a4a34, coat: 0x3a3230, mane: 0x18130f, leg: 0x2a2320, muzzle: 0x6a5a4e, L: 23, w: 1.12, nk: 1.2, lr: 1.18, hair: 'shag', shaggy: 0x564840, collar: true, lamp: 0xffc850, bags: 0x6a4a2c, weave: 0xb88a3c }, // 17 pit pony
  { cloth: 0x1f8a86, coat: 0xdcb478, mane: 0x8a6238, leg: 0xb88e58, muzzle: 0x7a5a44, L: 34, w: 0.86, nk: 0.82, lr: 0.82, hair: 'clip', sheen: 0xfff0c8, weave: 0xf0d070, drape: null, tassel: 0xc8302c, tack: [0x8a2420, 0xc83a30] }, // 18 steppe racer
  { cloth: 0x34567a, coat: 0x8c7a66, mane: 0x3a2e26, leg: 0x4a3e34, muzzle: 0x3a302a, L: 28, w: 1.06, nk: 1.12, lr: 1.12, hair: 'clip', pale: 0xd8ccb8, shaggy: 0xc0b09a, horn: 'ram', cross: 0x4a3c30, weave: 0xd8d0c0, shoe: 0x1a1614, beard: true, roll: 0x7a3a2c }, // 19 Azerlisia ramhorn
  { cloth: 0x2348a8, coat: 0x5e2014, mane: 0x240c08, leg: 0x3a140c, muzzle: 0x2e1410, L: 32, w: 0.94, nk: 0.92, lr: 0.9, hair: 'plait', ribbon: 0x2f5ad0, silks: [0x2348a8, 0xf4f0e6], drape: [0x2348a8, 0xf4f0e6, 6], wraps: 0xf4f0e6, blaze: true, number: true, tack: [0x1c2c5a, 0x3a5ab0] }, // 20 King's Cup racer
  { cloth: 0x2a0c0c, coat: 0x17110f, mane: 0xff7a18, leg: 0x0e0a09, muzzle: 0x241614, L: 31, w: 1.04, nk: 1.08, lr: 1.04, hair: 'flame', flame: [0xffe070, 0xff9020, 0xff4a10, 0xb01c08], veins: { col: 0xff5a14, n: 7 }, eyes: 0xff3010, fire: true, weave: 0x9a1c10, tack: [0x2a2a30, 0x4a4a54], shoe: 0xff6a18, spikes: true }, // 21 nightmare
  { cloth: 0x2e4a34, coat: 0x1f5f66, mane: 0x2f7a4a, leg: 0x123e48, muzzle: 0x8ac0b8, L: 30, w: 1, nk: 1.02, lr: 1, hair: 'weed', pale: 0x9ad0c4, fins: 0x5ad0c0, speck: 0x7af0e0, eyes: 0xb8fff0, weave: 0xc8b080, tack: [0x3a5a3a, 0x5a8a50], shoe: 0x0e2c34, shell: true }, // 22 water horse
  { cloth: 0xfaf4e2, coat: 0xe9a01e, mane: 0xfff4d0, leg: 0xfbe6b0, muzzle: 0xa86a20, L: 31, w: 1.03, nk: 1.06, hair: 'long', brow: 'sun', eyes: 0xffe060, drape: [0xfaf4e2, 0xf0a818, 0], sunburst: 0xffc02a, tipglow: 0xffd860, sheen: 0xffe48a, tack: [0xb06a10, 0xf0b830], shoe: 0xffd040, weave: 0xf0a818 }, // 23 sun steed
  { cloth: 0x23252e, coat: 0x3b4152, mane: 0xf4d63a, leg: 0x23262f, muzzle: 0x20222a, L: 31, w: 1.28, nk: 1.42, lr: 1.5, hair: 'shag', veins: { col: 0xffe23a, n: 9, zig: true }, feather: 0xf0cc30, eyes: 0xfff080, weave: 0xf4d63a, shoe: 0x9aa0ac, tack: [0x1a1a20, 0x6a5a20] }, // 24 thunderhoof
  { cloth: 0x8494a4, coat: 0xaebac2, mane: 0xeef4f8, leg: 0xdfe8ee, muzzle: 0x8a98a2, L: 31, w: 0.96, nk: 0.96, lr: 0.94, hair: 'veil', fade: 0xf2f7fa, eyes: 0xd8f0ff, weave: 0xdfe8f0, tack: [0x6a7884, 0xa0aeba], shoe: 0xeaf2f6 }, // 25 mist mare
  { cloth: 0x1e2c4e, coat: 0x48608a, mane: 0xdcecff, leg: 0x2c3c5c, muzzle: 0x2a3650, L: 32, w: 1, nk: 1.02, hair: 'wind', cloud: 0x2a3854, veins: { col: 0xbfe2ff, n: 5, zig: true }, eyes: 0xe8f6ff, tipglow: 0xcfe8ff, weave: 0xb8c8dc, tack: [0x1a2238, 0x8898b8], shoe: 0xbfe2ff }, // 26 storm courser
  { cloth: 0xc8a8e0, coat: 0xfcf9f6, mane: 0xf6c0dc, leg: 0xf6f0ee, muzzle: 0xf0c4c8, L: 29, w: 0.98, nk: 1, lr: 0.94, hair: 'long', mane2: 0xc0b4f0, horn: 'spiral', eyes: 0x9a6ad8, garland: true, weave: 0xf4dc90, tack: [0xc8a040, 0xf0d070], shoe: 0xf0c850, tuft: true }, // 27 unicorn
  { cloth: 0x4a1c14, coat: 0x6c7686, mane: 0xb07a34, leg: 0x4e5664, muzzle: 0x3a4250, L: 31, w: 1.14, nk: 1.18, lr: 1.28, hair: 'stone', stone: 0xff8a2c, steel: 0xb07a34, tack: [0x3a2a1a, 0xc08a3c], weave: 0xe0a040 }, // 28 runeforged charger
  { cloth: 0x8a1c28, coat: 0xf6f3ee, mane: 0xecc878, leg: 0xe6dfd4, muzzle: 0xd0b0a4, L: 31, w: 1, nk: 1.04, hair: 'long', wings: [0xfdfcfa, 0xb8c4d8, 0xe8ddd0], weave: 0xf0c850, drape: null, ribbon: 0x8a1c28, medal: 0xffe28a, tack: [0x6a1820, 0xe0b040], shoe: 0xe0b040, eyes: 0x4a7ac0 }, // 29 winged horse
  { cloth: 0x0e1230, coat: 0x1a2150, mane: 0xa8d0ff, leg: 0x0e1234, muzzle: 0x2a2c60, L: 32, w: 1, nk: 1.02, hair: 'aurora', flame: [0xf0f8ff, 0x9ad0ff, 0x8a8cff, 0xc070f0], stars: 0xe8f0ff, brow: 'star', eyes: 0xffffff, weave: 0xc0ccf0, tack: [0x5a64a0, 0xc8d4f8], shoe: 0xbcd8ff, drape: [0x10153a, 0xc8d4f8, 6] }, // 30 Falling Star
];

// The colour of a voxel of its hide over plain c, or null where nothing is different.
export function steedCoat(P, L, c, x, y, z, K) {
  if (P.patch) { // broad white patches, running over the back
    const a = Math.abs(x) * 0.12, n = Math.sin(z * 0.17 + 1.2 + a) + Math.sin(z * 0.09 - y * 0.16 + 2.6) + Math.sin((y - L) * 0.21 + z * 0.05 + (x > 0 ? 0.8 : 2.1));
    return K.grain(n > 0.35 ? P.patch : c, x, y, z, 0.08);
  }
  if (P.stars) { // deeper toward the belly, violet along the crest, stars in it
    const h = H(x, y, z); if (h > 0.976) return glow(h > 0.992 ? 0xffffff : P.stars);
    const t = Math.max(0, Math.min(1, (y - L) / 26)), band = Math.sin(z * 0.16 + y * 0.22) > 0.55;
    return K.grain(K.mix(band ? K.mix(c, 0x5a3a9a, 0.55) : c, 0x3a3a8c, t * 0.45), x, y, z, 0.1);
  }
  if (P.fade) return K.grain(K.mix(c, P.fade, Math.max(0, Math.min(1, (L + 16 - y) / 22))), x, y, z, 0.05);
  if (P.speck && H(x, y, z) > 0.985 && y > L + 6) return glow(P.speck);
  if (P.speck && H(Math.floor(x / 2), Math.floor(y / 2), Math.floor(z / 2)) < 0.24) return K.tint(c, 0.16);
  if (P.cloud) return K.grain(y < L + 7 + Math.sin(z * 0.3) * 2 ? K.mix(P.cloud, c, 0.2) : H(Math.floor(x / 3), Math.floor(y / 2), Math.floor(z / 4)) < 0.3 ? K.tint(c, 0.12) : c, x, y, z, 0.08);
  if (P.sheen) return K.grain(y > L + 12 && H(x, y, Math.floor(z / 5)) > 0.55 ? K.mix(c, P.sheen, 0.35) : c, x, y, z, 0.06);
  if (P.steel) { // plates: a seam every so often, bronze along some of them
    const s = ((z % 11) + 11) % 11, r = ((y - L) % 9 + 9) % 9;
    return s === 0 ? P.steel : r === 0 ? K.shade(c, 0.6) : (s === 2 || s === 9) && r === 2 ? K.tint(P.steel, 0.4) : K.grain(H(Math.floor(z / 11), Math.floor((y - L) / 9), x > 0 ? 1 : 0) > 0.55 ? K.tint(c, 0.12) : c, x, y, z, 0.05);
  }
  return null;
}

// A flame-like lock from (x, y, z), going `len` by (dx, dy, dz), its colours from its root to its tip.
function lick(g, K, cols, x, y, z, dx, dy, dz, r) {
  const n = 9; for (let i = 0; i <= n; i++) { const t = i / n, wob = Math.sin(t * 5 + x + z) * 0.8 * t; g.ell(x + dx * t + wob, y + dy * t, z + dz * t, r * (1 - t * 0.75), r * (1 - t * 0.6), r * (1 - t * 0.75), glow(cols[Math.min(cols.length - 1, Math.floor(t * cols.length))])); }
}
// The mane of those whose hair is not plain hair. Drawn last, so that no cloth or saddle is laid over it.
export const OWN_MANE = new Set(['flame', 'aurora', 'weed', 'veil', 'wind']);
export function steedMane(T, L, P, nk, K) {
  const at = (t) => [L + 20.5 + 12 * t, 16.5 + 12 * t];
  if (P.hair === 'flame' || P.hair === 'aurora') {
    const back = P.hair === 'aurora';
    for (let i = 0; i <= 16; i++) { const [y, z] = at(i / 16), h = H(i, 3, 7); lick(T, K, P.flame, (h - 0.5) * 2.4, y, z, (H(i, 5, 1) - 0.5) * (back ? 5 : 4), back ? 2 + h * 5 : 6 + h * 6, back ? -6 - h * 5 : -4 - h * 4, 1.9); }
    if (back) for (const s of [-1, 1]) for (let i = 0; i <= 9; i++) { const [y, z] = at(i / 9); lick(T, K, P.flame, s * 2.4 * nk, y, z, s * 1.8, -7 - H(i, s + 2, 2) * 5, -6, 1.2); }
    return true;
  }
  if (P.hair === 'weed') { // wet strands of weed among the hair
    for (const s of [-1, 1]) for (let i = 0; i <= 18; i++) { const [y, z] = at(i / 18), weed = i % 3 === 0, d = 12 + H(i, 2, s + 2) * 9, c = weed ? 0x8ac050 : i & 1 ? P.mane : K.shade(P.mane, 0.6); K.path(T, [[s * 0.8, y, z, 1], [s * 4.2 * nk, y - d * 0.45, z - 0.6, 0.9], [s * 4.8 * nk, y - d, z - 1.8, weed ? 1 : 0.6]], (x, yy, zz) => K.grain(c, x, yy, zz, 0.2)); }
    return true;
  }
  if (P.hair === 'veil') { // long and fine, almost to its knees, thinning away
    for (const s of [-1, 1]) for (let i = 0; i <= 22; i++) { const [y, z] = at(i / 22), d = 17 + H(i, 2, s + 2) * 10; for (let k = 0; k <= d; k++) if (H(i, k, s + 5) > (k / d) * 0.75) T.set(s * (2.2 + Math.min(3.4, k * 0.4)) * nk, y - k, z - k * 0.12, K.mix(P.mane, 0xffffff, k / d)); }
    K.path(T, [[0, L + 20.5, 16.5, 1.5], [0, L + 32.5, 28.5, 1.4]], P.mane); return true;
  }
  if (P.hair === 'wind') { // blown back as if it were already galloping
    for (let i = 0; i <= 20; i++) { const [y, z] = at(i / 20), h = H(i, 3, 7), s = i & 1 ? 1 : -1; K.path(T, [[0, y, z, 1.4], [s * (1 + h * 2), y + 1.5 + h * 1.5, z - 4, 1.1], [s * (1.5 + h * 3), y + h * 3.5, z - 7.5 - h * 4, 0.6]], (x, yy, zz) => (H(x, yy, zz) > 0.86 ? glow(P.tipglow) : K.grain(P.mane, x, yy, zz, 0.15))); }
    return true;
  }
  return false;
}
export function steedTail(Tl, L, P, K) {
  if (P.hair === 'flame' || P.hair === 'aurora') {
    const far = P.hair === 'aurora';
    for (let i = 0; i < 14; i++) { const h = H(i, 4, 4), a = (H(i, 5, 5) - 0.5) * (far ? 9 : 6); lick(Tl, K, P.flame, (h - 0.5) * 3, L + 16, -25, a, far ? -6 - h * 14 : -12 - h * 10, far ? -20 - H(i, 6, 6) * 12 : -10 - H(i, 6, 6) * 6, 2.1); }
    return true;
  }
  if (P.hair === 'wind') {
    for (let i = 0; i < 16; i++) { const h = H(i, 4, 4), a = (H(i, 5, 5) - 0.5) * 6; K.path(Tl, [[(h - 0.5) * 2, L + 16, -25, 1.4], [a * 0.5, L + 13 - h * 4, -34, 1.2], [a, L + 6 - h * 10, -42 - h * 6, 0.6]], (x, y, z) => (H(x, y, z) > 0.9 ? glow(P.tipglow) : K.grain(P.mane, x, y, z, 0.15))); }
    return true;
  }
  if (P.hair === 'veil' || P.hair === 'weed') {
    for (let i = 0; i < 18; i++) { const h = H(i, 4, 4), a = (H(i, 5, 5) - 0.5) * 7, weed = P.hair === 'weed' && i % 4 === 0; K.path(Tl, [[(h - 0.5) * 2, L + 16, -25, 1.3], [a * 0.5, L + 4, -31, 1.1], [a, 3 + h * 6, -31 - h * 4, 0.6]], (x, y, z) => K.grain(weed ? 0x8ac050 : P.hair === 'veil' ? K.mix(P.mane, 0xffffff, 0.4) : i & 1 ? P.mane : K.shade(P.mane, 0.65), x, y, z, 0.2)); }
    return true;
  }
  if (P.horn === 'spiral') { // a unicorn's: a slim tail with a long tuft
    K.path(Tl, [[0, L + 17, -24, 1.7], [0, L + 13, -31, 1.1], [0, L + 4, -34, 0.9]], P.coat);
    for (let i = 0; i < 14; i++) { const h = H(i, 4, 4), a = (H(i, 5, 5) - 0.5) * 6; K.path(Tl, [[0, L + 5, -34, 1.2], [a * 0.7, L - 4, -36, 1.2], [a, L - 14 - h * 5, -34 - h * 3, 0.5]], (x, y, z) => K.grain(i % 3 ? P.mane : P.mane2, x, y, z, 0.12)); }
    return true;
  }
  return false;
}

// On the body, once it is built and saddled.
export function steedBody(T, L, P, w, nk, K) {
  if (P.veins) for (const s of [-1, 1]) for (let i = 0; i < P.veins.n; i++) { // light in jagged lines down its sides
    let z = -23 + (i + 0.5) * (44 / P.veins.n) + (H(i, s + 2, 1) - 0.5) * 4, dir = i & 1 ? 1 : -1; const top = L + 19 - H(i, s + 2, 4) * 4, low = L + 1 + H(i, s + 2, 5) * 6;
    for (let y = Math.round(top); y >= low; y--) { const x = K.sideX(T, s, y, Math.round(z)); if (x != null && Math.abs(x) <= 13 * w && (z < -7.5 || z > 9.5)) { T.set(x, y, Math.round(z), glow(P.veins.col)); if (P.veins.zig && (y & 3) === 0) T.set(x, y, Math.round(z) + dir, glow(K.tint(P.veins.col, 0.5))); } z += P.veins.zig ? dir * 0.9 : (H(y, i, s + 3) - 0.5) * 2.4; if (P.veins.zig && H(y, i, s + 7) < 0.3) dir = -dir; }
  }
  if (P.spikes) for (let i = 0; i < 6; i++) { const z = 13 + i * 2.2, y = L + 5 + Math.sin(i) * 1.5; for (const s of [-1, 1]) { const x = K.sideX(T, s, Math.round(y), Math.round(z)); if (x != null) K.path(T, [[x, y, z, 1], [x + s * 3, y + 0.8, z + 0.6, 0.4]], 0x5a5a66); } } // an iron breast-strap, spiked
  if (P.lamp) { // the lamp hung from its collar
    const z = (K.frontZ(T, 0, L + 2) ?? 24) + 2; T.box(-2, L - 3, z - 1, 2, L + 3, z + 3, (x, y, zz) => ((Math.abs(x) === 2 && (zz === z - 1 || zz === z + 3)) || y === L - 3 || y === L + 3 ? 0x3a3228 : glow(P.lamp))); T.box(0, L + 4, z + 1, 0, L + 6, z + 1, 0x3a3228);
  }
  if (P.bell) { const z = (K.frontZ(T, 0, L + 4) ?? 24) + 1; for (const s of [-1, 1]) T.line(s * 6.4 * nk, L + 17, 19, 0, L + 7, z, 0x5a3a22); T.ell(0, L + 4, z + 0.6, 2.2, 2.6, 2.2, (x, y) => (y <= L + 2 ? K.shade(P.bell, 0.7) : P.bell)); }
  if (P.tassel) for (let i = 0; i < 9; i++) { const q = -1.1 + (i / 8) * 2.2, x = Math.sin(q) * 8.6 * w, y = L + 6 + (1 - Math.cos(q)) * 7, z0 = K.frontZ(T, Math.round(x), Math.round(y)); if (z0 != null) { T.set(x, y, z0 + 1, 0xf0d070); for (let k = 1; k <= 4; k++) T.set(x, y - k, z0 + 1, i & 1 ? P.tassel : 0xf0d070); } } // red tassels across the chest
  if (P.number) for (const s of [-1, 1]) { // a white square with a red 7 on it, over the hindquarters
    for (let y = L + 6; y <= L + 14; y++) for (let z = -20; z <= -12; z++) { const x = K.sideX(T, s, y, z); if (x == null) continue; const c = z + 20, r = L + 14 - y, k = s > 0 ? 8 - c : c; T.set(x, y, z, r === 1 && k >= 2 && k <= 6 || r > 1 && r < 8 && Math.abs(k - (6 - (r - 1) * 0.55)) < 0.8 ? 0xb01c24 : 0xfaf8f2); }
  }
  if (P.silks) T.paint((x, y, z) => z > 14 && y > L + 11, (x, y, z) => K.grain((Math.floor((y + 40) / 4) + Math.floor((z + 40) / 4) + (x > 0 ? 1 : 0)) & 1 ? P.silks[0] : P.silks[1], x, y, z, 0.06)); // a checked neck cloth
  if (P.sunburst) for (const s of [-1, 1]) { const cy = L + 9, cz = -15; for (let y = cy - 7; y <= cy + 7; y++) for (let z = cz - 7; z <= cz + 7; z++) { const d = Math.hypot(y - cy, z - cz), a = Math.atan2(y - cy, z - cz), x = K.sideX(T, s, y, z); if (x != null && (d < 3.2 || (d > 4 && d < 7 && Math.cos(a * 8) > 0.45))) T.set(x, y, z, glow(P.sunburst)); } } // the sun, worked on its cloth
  if (P.tipglow && P.hair === 'long') T.paint((x, y, z, c) => c === P.mane && H(x, y, z) > 0.7, () => glow(P.tipglow));
  if (P.mane2) T.paint((x, y, z, c) => c === P.mane && z > 14 && Math.sin(z * 0.8) > 0.1, () => P.mane2);
  if (P.fins) for (let i = 0; i <= 10; i++) { const z = -20 + i * 1.1, y = K.topY(T, 0, Math.round(z)); if (y != null) for (let k = 1; k <= 2 + Math.round(Math.sin((i / 10) * Math.PI) * 4); k++) T.set(0, y + k, z - k * 0.4, i & 1 ? P.fins : K.tint(P.fins, 0.3)); } // a fin along its croup
  if (P.shell) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const z = 14 + i * 2, x = K.sideX(T, s, L + 6 + i, z); if (x != null) T.ell(x, L + 6 + i, z, 1.1, 1.1, 1.1, i & 1 ? 0xf0e0d0 : 0xe8a0a0); }
  if (P.garland) for (let q = 0; q < 40; q++) { const a = (q / 40) * Math.PI * 2, x = Math.cos(a) * 8.2 * w, y = L + 13 + Math.sin(a) * 9.6, z = 20 + Math.sin(a) * -1.5; T.ell(x, y, z, 1.2, 1.2, 1.2, q % 4 === 0 ? 0xf490b8 : q % 4 === 2 ? 0xffe890 : 0x5a9a50); } // flowers round its neck
  if (P.steel) { // the furnace behind the chest plate, seen through a grille
    for (let y = L + 4; y <= L + 14; y++) for (let x = -4; x <= 4; x++) { const z = K.frontZ(T, x, y); if (z != null && Math.hypot(x, y - L - 9) < 5) T.set(x, y, z, x & 1 ? K.shade(P.coat, 0.5) : glow(y > L + 10 ? 0xffc060 : 0xff7a20)); }
  }
}

export function steedHead(Hd, L, P, K) {
  const fz = (x, y, d) => K.frontZ(Hd, x, y) ?? d;
  if (P.horn === 'spiral') for (let i = 0; i <= 34; i++) { const t = i / 34, z = 36.5 + 10 * t, y = L + 34.5 + 18 * t, r = 1.25 * (1 - t) + 0.3; Hd.ell(0, y, z, r, r, r, (x, yy, zz) => (((Math.round(yy - zz * 0.2 + x * 0.9) % 4) + 4) % 4 === 0 ? 0xd8a840 : H(x, yy, zz) > 0.7 ? glow(0xffffff) : 0xfbf0dc)); }
  if (P.horn === 'ram') for (const s of [-1, 1]) { // curled back, down and forward again
    for (let i = 0; i <= 34; i++) { const t = i / 34, a = 1.9 - t * 5.4, r = 7.4 - t * 2.6; Hd.ell(s * (3.4 + t * 5.4), L + 32 + Math.sin(a) * r, 27 + Math.cos(a) * r, 2.3 - t * 1.6, 2.3 - t * 1.6, 2.3 - t * 1.6, Math.floor(i / 2) & 1 ? 0xb8a27a : 0x8a7452); }
  }
  if (P.beard) for (let i = -2; i <= 2; i++) K.path(Hd, [[i * 0.7, L + 20, 38, 1], [i, L + 13 + Math.abs(i), 37, 0.5]], (x, y, z) => K.grain(P.mane, x, y, z, 0.2));
  if (P.brow) { // the sun, or a star, on its forehead
    const cy = L + 32, sun = P.brow === 'sun', col = sun ? 0xffd23a : 0xffffff;
    for (let y = cy - 6; y <= cy + 6; y++) for (let x = -5; x <= 5; x++) { const d = Math.hypot(x, y - cy), a = Math.atan2(y - cy, x), on = sun ? d < 2.4 || (d < 5.4 && Math.cos(a * 8) > 0.6) : Math.abs(x) * 1.6 + Math.abs(y - cy) * 0.75 < 3.2 || Math.min(Math.abs(x), Math.abs(y - cy)) < 0.5 && d < 5; const z = on ? K.frontZ(Hd, x, y) : null; if (z != null) Hd.set(x, y, z + 1, glow(d < 1.6 && sun ? 0xfff6c8 : col)); }
    if (sun) for (let i = 0; i < 9; i++) { const a = 0.35 + (i / 8) * 2.44; K.path(Hd, [[Math.cos(a) * 5, L + 34 + Math.sin(a) * 4, 30, 0.8], [Math.cos(a) * 10, L + 34 + Math.sin(a) * 10, 28, 0.4]], glow(i & 1 ? 0xffc028 : 0xffe88a)); } // rays standing round its head
  }
  if (P.fins) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) K.path(Hd, [[s * 3.6, L + 30 - i * 1.6, 31, 0.7], [s * (8 - i), L + 33 - i * 3, 26, 0.5]], i & 1 ? P.fins : K.tint(P.fins, 0.35)); // gills like fins behind the cheeks
  if (P.silks) { const y0 = L + 25; Hd.paint((x, y, z, c) => y > y0 && y < L + 37 && !(Math.abs(y - L - 31) < 2.5 && z > 32 && z < 37) && c !== 0x0a0808, (x, y, z) => K.grain((Math.floor((y + 40) / 4) + Math.floor((z + 40) / 4) + (x > 0 ? 1 : 0)) & 1 ? P.silks[0] : P.silks[1], x, y, z, 0.05)); }
  if (P.fire) for (const s of [-1, 1]) { const z = fz(s, L + 21, 45); Hd.set(s, L + 21, z, glow(0xff8020)).set(s, L + 20, z, glow(0xff5010)); } // its nostrils
  if (P.hair === 'flame' || P.hair === 'aurora') for (let i = 0; i < 4; i++) lick(Hd, K, P.flame, (i - 1.5) * 0.9, L + 36, 32, (i - 1.5) * 1.2, 5 + H(i, 1, 1) * 4, P.hair === 'aurora' ? -6 : -2, 1.3);
  if (P.tassel) for (let k = 0; k < 6; k++) Hd.set(0, L + 33 - k, fz(0, L + 33 - k, 37) + 1, k < 2 ? 0xf0d070 : P.tassel);
}

// Down at its feet: D is the lower leg, (x, z) its middle.
export function steedFeet(D, P, x, z, lr, K) {
  if (P.fire || P.hair === 'aurora') for (let q = 0; q < 9; q++) { const a = (q / 9) * Math.PI * 2; lick(D, K, P.flame, x + Math.cos(a) * 2 * lr, 2.5, z + Math.sin(a) * 2 * lr, Math.cos(a) * 1.6, 3 + H(q, 2, Math.round(x)) * 4, Math.sin(a) * 1.6 - 1.5, 0.8); }
  if (P.fins) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) D.line(x + s * 1.4, 5 + k, z - 1, x + s * (2.6 + k * 0.4), 8 + k * 1.6, z - 4.5, k & 1 ? P.fins : K.tint(P.fins, 0.3));
  if (P.fade) for (let y = 0; y <= 9; y++) for (let xx = Math.floor(x - 5); xx <= x + 5; xx++) for (let zz = Math.floor(z - 6); zz <= z + 7; zz++) if (D.has(xx, y, zz) && H(xx, y, zz) < 0.55 - y * 0.055) D.del(xx, y, zz); // it goes to mist at the feet
}

// Its wings, built spread flat to each side from behind the saddle: an arm and a hand, long feathers behind them, two rows
// of short ones over those. render/models.js folds, beats and holds them (rig.wings).
export function steedWings(M, L, P, w, K) {
  const [fe, tip, arm] = P.wings, y0 = L + 18, z0 = -8;
  const plume = (g, x, y, z, len, sx, c, wide) => { for (let k = 0; k <= len; k++) { const ww = k > len - 2 ? wide - 1 : wide; for (let q = 0; q < ww; q++) g.set(Math.round(x + sx * k) + q, Math.round(y - k * 0.05), Math.round(z - k), k > len * 0.72 ? K.mix(c, tip, (k / len - 0.72) * 3) : q === 0 ? K.shade(c, 0.86) : c); } };
  for (const s of [-1, 1]) {
    const A = M.part(s < 0 ? 'wingL' : 'wingR', 'torso', [s * 5 * w, y0, z0]), x0 = 5 * w;
    K.path(A, [[s * x0, y0, z0, 2.4], [s * (x0 + 11), y0 + 0.5, z0 + 2, 1.9], [s * (x0 + 22), y0, z0 + 1, 1.7]], (x, y, z) => K.grain(arm, x, y, z, 0.1));
    for (let i = 0; i < 12; i++) plume(A, s * (x0 + i * 2) - (s < 0 ? 2 : 0), y0 - (i & 1), z0, 14 + i * 0.6 - (i & 1), s * 0.08, fe, 3);
    for (let i = 0; i < 11; i++) plume(A, s * (x0 + 1 + i * 2) - (s < 0 ? 1 : 0), y0 + 1, z0 + 1, 8 + (i & 1), s * 0.08, K.shade(fe, 0.95), 2);
    for (let i = 0; i < 11; i++) plume(A, s * (x0 + 1 + i * 2) - (s < 0 ? 1 : 0), y0 + 2, z0 + 1, 4 + (i & 1), 0, fe, 2);
    const B = M.part(s < 0 ? 'tipL' : 'tipR', s < 0 ? 'wingL' : 'wingR', [s * (x0 + 22), y0, z0 + 1]), x1 = x0 + 22;
    K.path(B, [[s * x1, y0, z0 + 1, 1.7], [s * (x1 + 9), y0, z0 - 1, 1.3], [s * (x1 + 15), y0, z0 - 5, 0.8]], (x, y, z) => K.grain(arm, x, y, z, 0.1));
    for (let i = 0; i < 12; i++) { const t = i / 11; plume(B, s * (x1 + 1 + i * 1.35) - (s < 0 ? 2 : 0), y0 - (i & 1), z0 - t * 4, 21 + Math.sin(t * 2.4) * 6 - (i & 1) * 1.5, s * (0.1 + t * 0.42), fe, 3); }
    for (let i = 0; i < 10; i++) plume(B, s * (x1 + 1 + i * 1.5) - (s < 0 ? 1 : 0), y0 + 1, z0 - (i / 9) * 4, 9 + (i & 1), s * (0.1 + i * 0.04), K.shade(fe, 0.95), 2);
  }
}
