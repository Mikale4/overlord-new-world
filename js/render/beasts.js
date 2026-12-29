// Detailed animals: wolves, dire wolves, boars, horses, the soul eater and the Wise King of the Forest, built
// at the same 2.4 cm voxels as the people (folk.js): fur that darkens along the back and pales under the belly,
// eyes, ears, teeth, claws, hooves and tack, with jointed knees, jaw and tail. Wired to the quad rig contract
// that models.js animates ({ body, torso, head, legs: [FL, FR, BL, BR], tail, kind: 'quad' }) plus shins and jaw.
import * as THREE from '../../vendor/three/three.module.min.js';
import { VX } from './vox.js';
import { assemble, meshModel, cachedGeo, BEAST_OPTS } from './folk.js';
import { TEN_BEASTS } from './tenshadows.js';
import { STEEDS, OWN_MANE, steedCoat, steedMane, steedTail, steedBody, steedHead, steedFeet, steedWings } from './steeds.js';

const S = 0.024;
const H = VX.hash3, glow = VX.glow;
const ch = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const rgb = (r, g, b) => { const f = (v) => Math.max(0, Math.min(255, Math.round(v))); return (f(r) << 16) | (f(g) << 8) | f(b); };
const shade = (c, k) => { const [r, g, b] = ch(c); return rgb(r * k, g * k, b * k); };
const tint = (c, k) => { const [r, g, b] = ch(c); return rgb(r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k); };
const mix = (a, b, t) => { const A = ch(a), B = ch(b); return rgb(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); };
// fur: a few strands darker, a few lighter
const grain = (c, x, y, z, k = 0.13) => { const h = H(x, y, z); return h < k ? shade(c, 0.84) : h > 1 - k * 0.7 ? tint(c, 0.12) : c; };

// ------------------------------------------------------------------------------------------ shape kit
// a tapering tube through points [x, y, z, r]
function path(g, pts, col) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay, az, ar] = pts[i], [bx, by, bz, br] = pts[i + 1];
    const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, by - ay, bz - az) * 1.5));
    for (let j = 0; j <= n; j++) { const t = j / n, r = ar + (br - ar) * t; g.ell(ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t, r, r, r, col); }
  }
  return g;
}
// the outermost voxel, scanning inward: on the ±x side at (y, z), the front at (x, y), the top at (x, z)
const sideX = (g, s, y, z) => { for (let x = 60 * s; x * s >= 0; x -= s) if (g.has(x, y, z)) return x; return null; };
const frontZ = (g, x, y) => { for (let z = 90; z > -90; z--) if (g.has(x, y, z)) return z; return null; };
const topY = (g, x, z) => { for (let y = 120; y > -5; y--) if (g.has(x, y, z)) return y; return null; };
const bottomY = (g, x, z) => { for (let y = -5; y < 120; y++) if (g.has(x, y, z)) return y; return null; };
// a ring of voxels around the axis a→b at fraction t (a strap, a band)
function ring(g, a, b, t, r, col) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d); d[0] /= L; d[1] /= L; d[2] /= L;
  const c = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const u = [1, 0, 0], v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  for (let k = 0; k < 48; k++) { const q = (k / 48) * Math.PI * 2, cs = Math.cos(q) * r, sn = Math.sin(q) * r; g.set(c[0] + u[0] * cs + v[0] * sn, c[1] + u[1] * cs + v[1] * sn, c[2] + u[2] * cs + v[2] * sn, col); }
}
// one leg: the upper part (pivot at the hip or shoulder) through `up`, the lower (pivot at the knee or hock) through `lo`
function leg(M, id, up, lo, colU, colL) {
  const U = M.part('leg' + id, 'torso', up[0].slice(0, 3));
  path(U, up, colU);
  const D = M.part('shin' + id, 'leg' + id, lo[0].slice(0, 3));
  path(D, lo, colL);
  return [U, D];
}
const LEGS = ['FL', 'FR', 'BL', 'BR'], SIDE = { FL: -1, FR: 1, BL: -1, BR: 1 };
// a paw with dark claws; a hoof (cloven: split down the front)
function paw(g, x, z, col, claw) { g.ell(x, 1, z + 0.8, 1.7, 1, 2.1, col); toes(g, x, claw); }
function toes(g, x, claw) { for (const dx of [-1, 0, 1]) { const xx = Math.round(x + dx), zf = frontZ(g, xx, 0); if (zf != null) g.set(xx, 0, zf + 1, claw); } }
function hoof(g, x, z, r, h, col, cloven) {
  g.disc(x, z, r, 0, h, (xx, yy, zz) => (yy === h ? tint(col, 0.15) : grain(col, xx, yy, zz, 0.1)));
  if (cloven) for (let y = 0; y <= h; y++) g.del(Math.round(x), y, Math.round(z + r));
}
// eyes: an iris outside, the pupil toward the nose, a lid line above
function eye(g, s, y, z, iris, pupil = 0x0e0c0c, lid) {
  const x = sideX(g, s, y, z), px = sideX(g, s, y, z + 1); if (x == null) return;
  g.set(x, y, z, iris); if (px != null) g.set(px, y, z + 1, pupil);
  if (lid != null) { const lx = sideX(g, s, y + 1, z); if (lx != null) g.set(lx, y + 1, z, lid); }
}

// ------------------------------------------------------------------------------------------ species
const WOLF = [
  { back: 0x44444c, side: 0x76767c, belly: 0xccc6b8, leg: 0xa29c90, eye: 0xd8a030 },
  { back: 0x54463a, side: 0x86765e, belly: 0xd4c8ac, leg: 0xaa9a80, eye: 0xd8a030 },
  { back: 0x343438, side: 0x5a5a60, belly: 0xa8a49c, leg: 0x7a7670, eye: 0xe0b040 },
];
const DIRE = [
  { back: 0x202028, side: 0x3a3a44, belly: 0x726e78, leg: 0x4c4a54, eye: glow(0xffc040) },
  { back: 0x2c221e, side: 0x4a3a34, belly: 0x82705e, leg: 0x5a4a40, eye: glow(0xff9a30) },
];
// a hell hound: a demon in a great dog's shape, black and ember-red, eyes like coals (which demons came to the royal
// capital, and how they look, is this game's)
const HELL = [
  { back: 0x140e10, side: 0x3a1614, belly: 0x8a2a18, leg: 0x2a1410, eye: glow(0xff6a10) },
  { back: 0x1c1012, side: 0x4a1a12, belly: 0xa8401a, leg: 0x301612, eye: glow(0xffa020) },
];
function canine(M, P, dire) {
  const L = 18;
  const fur = (x, y, z) => {
    let c = P.side;
    if (y >= L + 13 + Math.round(Math.sin(z * 0.4) * 1.2)) c = P.back;
    else if ((y <= L + 2 && Math.abs(x) <= 4) || (z > 12 && y < L + 11 && Math.abs(x) <= 3)) c = P.belly;
    return grain(c, x, y, z, dire ? 0.18 : 0.13);
  };
  const T = M.part('torso', null, [0, L, 0]);
  T.ell(0, L + 8, 11, 6.5, 8.5, 9, fur);
  T.ell(0, L + 9, -1, 5.5, 6.5, 9, fur);
  T.ell(0, L + 9, -12, 6, 7.5, 7, fur);
  path(T, [[0, L + 12, 15, 5.5], [0, L + 17, 22, 4.5]], fur);
  if (dire) {
    // a shaggy ruff and raised hackles down the spine
    T.ell(0, L + 12, 15, 8, 9, 6.5, (x, y, z) => grain(y > L + 14 ? P.back : P.side, x, y, z, 0.25));
    for (let z = -14; z <= 20; z++) { const y = topY(T, 0, z); if (y != null && H(0, z, 7) < 0.75) T.line(0, y + 1, z, 0, y + 1 + Math.floor(H(1, z, 3) * 3), z - 1, P.back); }
  }
  // head: skull, cheeks, muzzle, nose, eyes, ears
  const face = (x, y, z) => grain(y < L + 18 || (Math.abs(x) >= 3 && y < L + 20 && z > 26) ? P.belly : y > L + 21 ? P.back : P.side, x, y, z, 0.1);
  const Hd = M.part('head', 'torso', [0, L + 17, 22]);
  Hd.ell(0, L + 19, 25.5, 5, 4.5, 5, face);
  Hd.ell(0, L + 18, 27, 4, 3.5, 3.5, face);
  path(Hd, [[0, L + 19, 29, 2.4], [0, L + 18.5, 36, 1.9]], face);
  Hd.ell(0, L + 18.6, 37.6, 1.2, 0.9, 0.9, 0x141214);
  Hd.paint((x, y, z) => y <= L + 17 && z >= 28 && Math.abs(x) <= 1, 0x5a2228); // inside of the mouth, seen when it opens
  Hd.line(-1, L + 21, 28, 1, L + 21, 28, shade(P.back, 0.9)); // brow
  eye(Hd, -1, L + 20, 29, P.eye, 0x0e0c0c, shade(P.back, 0.8)); eye(Hd, 1, L + 20, 29, P.eye, 0x0e0c0c, shade(P.back, 0.8));
  for (const s of [-1, 1]) for (let k = 0; k <= 5; k++) for (let w = 0; w <= 3 - k * 0.6; w++) {
    const x = s * (2 + w + k * 0.35), y = L + 23 + k;
    Hd.set(x, y, 23, P.back).set(x, y, 24, w > 0 && w < 3 - k * 0.6 - 0.5 && k < 4 ? shade(P.belly, 0.8) : P.back);
  }
  // the lower jaw (it opens to bite): tongue, fangs
  const J = M.part('jaw', 'head', [0, L + 16, 27]);
  path(J, [[0, L + 14.8, 27.5, 1.6], [0, L + 14.8, 34.5, 1.2]], (x, y, z) => grain(P.belly, x, y, z, 0.1));
  J.box(0, L + 16, 29, 0, L + 16, 33, 0xb04450);
  for (const s of [-1, 1]) J.set(s * 2, L + 17, 34, 0xf4f0e4).set(s * 2, L + 16, 34, 0xf4f0e4);
  // legs: shoulder → elbow → wrist → paw; hip → stifle → hock → paw
  const legC = (x, y, z) => grain(y < L - 4 ? P.leg : y > L + 3 ? P.side : mix(P.side, P.leg, 0.5), x, y, z, 0.1);
  for (const id of LEGS) {
    const s = SIDE[id];
    if (id[0] === 'F') {
      const x = s * 3.5;
      const [, D] = leg(M, id, [[x, L + 4, 13, 2.6], [x, L - 2, 13.5, 2], [x, 12, 13.5, 1.7]], [[x, 12, 13.5, 1.7], [x, 4, 14, 1.4], [x, 2, 14.6, 1.4]], legC, legC);
      paw(D, x, 14.6, P.leg, 0x2a2420);
    } else {
      const x = s * 3.8;
      const [U, D] = leg(M, id, [[x, L + 6, -12, 3], [x, 15, -9, 2.3], [x, 7, -15, 1.6]], [[x, 7, -15, 1.6], [x, 3, -14, 1.4], [x, 2, -13.4, 1.4]], legC, legC);
      U.ell(x, L + 2, -11.5, 2.9, 6, 4.5, fur);
      paw(D, x, -13.4, P.leg, 0x2a2420);
    }
  }
  const Tl = M.part('tail', 'torso', [0, L + 13, -18]);
  path(Tl, [[0, L + 13, -18, 2], [0, L + 9, -25, 2.8], [0, L + 2, -29, 2.3], [0, L - 3, -30, 1.1]], (x, y, z) => grain(y < L ? shade(P.back, 0.7) : y > L + 10 ? P.back : P.side, x, y, z, 0.2));
}

// The hound that fetches back those who leave Purgatory: hell's own hound burnt to ash and bone, an iron muzzle on it
// that no longer shuts, a collar, and the chain it broke. (data/hellsing.js; this game's own)
const PURGE = { back: 0x26222a, side: 0x4e484c, belly: 0x6e3a2a, leg: 0x2c272c, eye: glow(0xffb030) };
function gaolHound(M) {
  canine(M, PURGE, true);
  const L = 18, iron = (x, y, z) => { const h = H(x, y, z); return h < 0.12 ? 0x6a4434 : h > 0.84 ? 0x5c5864 : 0x37343c; }, bone = 0xd2c8b0;
  const T = M.grid('torso'), Hd = M.grid('head'), Tl = M.grid('tail');
  // ribs through the hide, and the fire behind them; plates of bone down the back
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) for (let k = 0; k <= 10; k++) { const y = L + 14 - k, z = 9 - i * 4 - k * 0.25; let x = 12; while (x > 2 && !T.has(s * x, y, Math.round(z))) x--; if (x > 2) { T.set(s * x, y, Math.round(z), k % 6 === 5 ? shade(bone, 0.8) : bone); if (T.has(s * x, y, Math.round(z) - 1)) T.set(s * x, y, Math.round(z) - 1, glow(H(i, k, s) < 0.4 ? 0xffb040 : 0xe0521a)); } }
  const crest = Array.from({ length: 9 }, (_, i) => topY(T, 0, 15 - i * 4));
  for (let i = 0; i < 9; i++) { const z = 15 - i * 4, y = crest[i]; if (y != null) { const h = 5 - Math.abs(i - 3) * 0.5; T.line(0, y, z, 0, y + h, z - 3, bone, 0.9); T.set(0, Math.round(y + h + 1), z - 4, 0xf4ecd8); } }
  for (let a = 0; a < 60; a++) { const t = a / 60 * Math.PI * 2; for (let w = 0; w < 3; w++) T.set(Math.round(Math.sin(t) * 8.4), Math.round(L + 14 + Math.cos(t) * 8.6 + w * 0.6), 17 + w, iron(a, w, 1)); if (a % 10 === 0) T.line(Math.sin(t) * 8, L + 14 + Math.cos(t) * 8.4, 18, Math.sin(t) * 12, L + 14 + Math.cos(t) * 12, 18, 0x6c6874, 0.6); }
  for (let i = 0; i < 9; i++) { const y = L + 5 - i * 2.2, z = 19 + Math.sin(i * 0.7) * 1.4; if (i % 2) T.box(-1, y - 1, z, 1, y + 1, z, 0x5c5864); else T.box(0, y - 1, z - 1, 0, y + 1, z + 1, 0x37343c); }
  // the muzzle: a cage of bands, sprung, and horns laid back
  for (const z of [30, 34]) for (let a = 0; a < 26; a++) { const t = a / 26 * Math.PI * 2; if (Math.cos(t) > -0.35) Hd.set(Math.round(Math.sin(t) * 3.6), Math.round(L + 18.5 + Math.cos(t) * 3.4), z, iron(a, z, 2)); }
  for (const x of [-3, 0, 3]) Hd.line(x, L + 21.5 - Math.abs(x) * 0.6, 27, x * 0.7, L + 20.6 - Math.abs(x) * 0.5, 38, iron, 0.4);
  for (const s of [-1, 1]) { Hd.line(s * 3.5, L + 23, 23, s * 6.5, L + 28, 17, 0x4a3c36, 1.5); Hd.line(s * 6.5, L + 28, 17, s * 7, L + 33, 12, 0x6a5648, 1); Hd.line(s * 7, L + 33, 12, s * 5.6, L + 36, 9, bone, 0.6); for (let i = 0; i < 3; i++) Hd.set(s * 2, L + 16, 31 + i * 2, bone); }
  for (let i = 0; i < 26; i++) { const t = i / 26; Tl.set(Math.round((H(i, 1, 1) - 0.5) * 3), Math.round(L + 12 - t * 15), Math.round(-20 - t * 11), glow(H(i, 2, 2) < 0.4 ? 0xffc25a : 0xff6a1c)); }
}

const HORSE = [
  { coat: 0x7a4626, mane: 0x1a1210, leg: 0x1e1612, muzzle: 0x3a2a22, sock: false },      // bay
  { coat: 0x9a5a30, mane: 0x6a3a1c, leg: 0x8a5028, muzzle: 0x5a3a28, sock: true },       // chestnut, white socks
  { coat: 0xb0aca6, mane: 0x5a5856, leg: 0x7a7672, muzzle: 0x4a4644, sock: false, dapple: true }, // dapple grey
  { coat: 0x2a2420, mane: 0x121010, leg: 0x1a1614, muzzle: 0x221c1a, sock: true },       // black
  // The other kinds a stable sells (rpg/horses.js HORSES variant), each its own build and tack. L: how long in the leg
  // (30 the usual); w, nk, lr: how much broader in the body, the neck and the legs; hair: how the mane is worn; the rest
  // is what it carries (steed() and dress()).
  { cloth: 0x7a3428, coat: 0x8a6440, mane: 0xe2cc98, leg: 0x6a4a2e, muzzle: 0x4a3626, L: 25, w: 1.08, nk: 1.12, lr: 1.12, hair: 'shag', shaggy: 0xb08a5c, weave: 0xd8b04a }, // 4 hill pony
  { cloth: 0x8a7a58, coat: 0x3e281c, mane: 0x15100e, leg: 0xe8e2d6, muzzle: 0x2a1e1a, w: 1.2, nk: 1.28, lr: 1.32, hair: 'long', feather: 0xf2ede2, blaze: true, collar: true }, // 5 draught horse
  { cloth: 0x2c3a30, coat: 0x17151b, mane: 0x0b0a0e, leg: 0x121015, muzzle: 0x1e1a20, hair: 'fall', hood: 0x34463a, wraps: 0x6a6a5c, tack: [0x141216, 0x2a262c] }, // 6 black hunter
  { cloth: 0x7a1e22, coat: 0x54402e, mane: 0x1c1410, leg: 0x2a201a, muzzle: 0x2a2020, w: 1.08, nk: 1.12, lr: 1.1, hair: 'clip', drape: [0x7a1e22, 0xd8b24a, 7], plate: 0xb4bcc8 }, // 7 barded charger
  { cloth: 0xa32b2b, coat: 0xf1eee7, mane: 0xffffff, leg: 0xdcd6cc, muzzle: 0xc8a8a0, hair: 'plait', ribbon: 0xb0282c, drape: [0xa32b2b, 0xe2bc4e, 2], plume: 0xb0282c, tack: [0xc8982c, 0xe8c45c] }, // 8 White of Re-Estize
  { cloth: 0xf4f0e4, coat: 0xd9a650, mane: 0xfdf6e2, leg: 0xc48f3e, muzzle: 0x8a6440, sock: true, hair: 'long', drape: [0xf4f0e4, 0xd8a838, 1], medal: 0xffe28a, tack: [0xb8862a, 0xe0b450] }, // 9 golden palfrey
  { cloth: 0x26306e, coat: 0x9c3e1c, mane: 0x5e2410, leg: 0x7a2e14, muzzle: 0x4a2418, hair: 'clip', blaze: true, bags: 0x6a4426, roll: 0x3a4a92, weave: 0xd8b24a }, // 10 Imperial post horse
  { cloth: 0x6a7a4a, coat: 0x77685a, mane: 0x2a221e, leg: 0x4a4038, muzzle: 0xd8ccba, L: 28, w: 0.94, nk: 0.92, lr: 0.92, hair: 'clip', ears: 8, pale: 0xcfc2ae, bags: 0x9a8258, roll: 0x8a3a2c, tuft: true, cross: 0x3a302a }, // 11 pilgrim's mule
  { cloth: 0x5a3a24, coat: 0xb98a4e, mane: 0x2a1a10, leg: 0x3a2618, muzzle: 0x2a1c14, w: 1.22, nk: 1.35, lr: 1.35, hair: 'shag', stripes: 0x4a2c16, shaggy: 0x7a5228, feather: 0x2a1a10, weave: 0xc8a860 }, // 12 Council broadback
  { bone: true },                                                                         // 13 bone horse
  { cloth: 0x2c3c50, coat: 0x8b9097, mane: 0x6c727a, leg: 0x767b83, muzzle: 0x7a8088, w: 1.06, nk: 1.12, lr: 1.2, hair: 'stone', stone: 0x5cd8ff, weave: 0xb8863a, tack: [0x7a5a2a, 0xa8803c] }, // 14 runestone horse
  { cloth: 0x26306e, coat: 0xcdd5e2, mane: 0xf4f7ff, leg: 0x8c96ac, muzzle: 0x7c86a0, w: 1.05, nk: 1.08, hair: 'long', dapple: true, eight: true, iris: 0x7ab4ff, drape: [0x26306e, 0xe2bc4e, 3], plume: 0x3a4ab0, tack: [0xb08a30, 0xe2bc4e] }, // 15 Sleipnir
  ...STEEDS, // 16 on (render/steeds.js)
];
const HORSE_SEEDED = 4; // a horse nobody chose (a wagon's team, a rider's in a scene) is one of the first four
// The plain blocks a horse is drawn in with Detailed models off, for the kinds above the first four: coat, belly, tail,
// and whether it has eight legs (render/models.js quadruped).
export const horseBlocks = (v) => { const P = HORSE[v]; return !P || v < HORSE_SEEDED ? null : P.bone ? { c: 0xcfc7b2, c2: 0x9a917c, tail: 0xb0a88e, bony: true } : { c: P.coat, c2: P.pale ?? P.leg, tail: P.mane, eight: !!P.eight }; };
const TACK = 0x3a2416, TACK_L = 0x5a3a22;
// Cloth hung over the body from z0 to z1, down each side to height low: one voxel outside whatever is there and clear of
// the hips and shoulders under it (hip: how far out those come), edged in trim.
function drape(T, z0, z1, low, mid, col, trim, hip) {
  const put = [];
  for (let z = z0; z <= z1; z++) {
    const edge = z === z0 || z === z1;
    for (let x = -14; x <= 14; x++) { const y = topY(T, x, z); if (y != null && y > mid) put.push([x, y + 1, z, edge ? trim : col]); }
    for (const s of [-1, 1]) {
      const wide = sideX(T, s, mid, z); if (wide == null) continue;
      for (let y = mid + 1; y < mid + 22; y++) { const x = sideX(T, s, y, z); if (x != null) for (let xx = Math.abs(x) + 1; xx <= Math.max(Math.abs(x) + 1, hip - Math.max(0, y - mid - 4)); xx++) put.push([xx * s, y, z, edge ? trim : col]); }
      for (let y = low + ((z & 3) === 0 ? 1 : 0); y <= mid; y++) put.push([Math.max(Math.abs(wide) + 1, hip) * s, y, z, edge || y <= low + 2 ? trim : col]);
    }
  }
  for (const [x, y, z, c] of put) T.set(x, y, z, c === trim ? c : grain(c, x, y, z, 0.1));
}
const KIT = { path, sideX, frontZ, topY, bottomY, shade, tint, mix, grain }; // what render/steeds.js draws with
function horse(M, P, blanket) {
  if (P.bone) return boneHorse(M);
  const L = P.L ?? 30, w = P.w ?? 1, nk = P.nk ?? 1, lr = P.lr ?? 1, hair = P.hair || 'fall', [TACK, TACK_L] = P.tack || [0x3a2416, 0x5a3a22];
  const coat = (x, y, z) => {
    let c = P.coat;
    if (P.stone && !P.steel) { // cut stone: courses, chisel marks and a few cracks
      const n = H(Math.floor(x / 4), Math.floor(y / 4), Math.floor(z / 5));
      return H(x, y + z, 3) < 0.05 ? shade(c, 0.6) : H(x, y, z) > 0.94 ? tint(c, 0.25) : n < 0.3 ? shade(c, 0.88) : n > 0.8 ? tint(c, 0.1) : c;
    }
    if (P.stripes && Math.abs(x) > 1 && z < 24 && Math.sin(z * 0.72 + Math.abs(x) * 0.22 + (y - L) * 0.1 + H(Math.floor(z / 5), 3, 3) * 0.8) > 0.42 && y > L + 1) c = P.stripes;
    if (P.cross && ((Math.abs(x) <= 1 && y > L + 14) || (Math.abs(z - 12) <= 1 && y > L + 7 && y < L + 24))) c = P.cross; // the dark cross on a mule's withers
    if (P.pale && y < L + 3) c = P.pale;
    if (P.dapple && H(Math.floor(x / 2), Math.floor(y / 2), Math.floor(z / 2)) < 0.3) c = tint(c, 0.2);
    if (y > L + 17) c = shade(c, 0.94); else if (y < L + 2) c = shade(c, 1.06);
    return steedCoat(P, L, c, x, y, z, KIT) ?? grain(c, x, y, z, 0.08);
  };
  const T = M.part('torso', null, [0, L, 0]);
  T.ell(0, L + 9, 15, 8 * w, 10, 10, coat);
  T.ell(0, L + 9, 0, 9 * w, 10.5, 13, coat);
  T.ell(0, L + 11, -15, 8.5 * w, 9.5, 9, coat);
  T.ell(0, L + 15, 12, 4.5, 5, 6, coat);
  path(T, [[0, L + 14, 20, 6.5 * nk], [0, L + 28, 30, 4.2 * nk]], coat);
  path(T, [[0, L + 10, 21, 4 * nk], [0, L + 23, 31, 3 * nk]], coat);
  // mane along the crest, falling to the right
  if (hair !== 'fall') { if (!OWN_MANE.has(hair)) crest(T, L, P, hair, nk); }
  else path(T, [[0, L + 20.5, 16.5, 1.3], [0, L + 32.5, 28.5, 1.2]], P.mane);
  if (hair === 'fall') for (let i = 0; i <= 18; i++) { const t = i / 18, y = L + 20.5 + 12 * t, z = 16.5 + 12 * t; T.line(1, y, z, 3 + H(i, 2, 1), y - 3 - H(i, 1, 2) * 4, z - 1, (x, yy, zz) => grain(P.mane, x, yy, zz, 0.2)); }
  if (P.shaggy != null) for (let z = -20; z <= 20; z++) for (const s of [-1, 1]) { const n = 1 + Math.floor(H(z, s, 8) * 3.4); for (let x = 1; x <= 7; x += 2) { const y = bottomY(T, s * x, z); if (y != null && H(z, x, 6) < 0.6) for (let d = 1; d <= n; d++) T.set(s * x, y - d, z, grain(d > 1 ? P.shaggy : P.coat, x, y, z, 0.2)); } } // long hair under the belly
  const hip = P.drape ? Math.ceil(5 * (w > 1 ? w * 0.96 : 1) + (P.eight ? 0.8 : 0) + 4 * lr) + 1 : 0;
  if (P.drape) drape(T, -23, 14, L + P.drape[2] - 3, L + 9, P.drape[0], P.drape[1], hip);
  // saddle blanket, saddle, stirrups
  const bw = Math.max(Math.round(10 * w), hip);
  T.paint((x, y, z) => z >= -7 && z <= 9 && y >= L + 9 + Math.abs(x) * 0.2 && Math.abs(x) <= bw, (x, y, z) => (z === -7 || z === 9 || y <= L + 10 ? P.weave ?? tint(blanket, 0.35) : P.weave != null && (z + 7) % 5 === 0 ? mix(P.weave, blanket, 0.35) : grain(blanket, x, y, z, 0.1)));
  for (let x = -6; x <= 6; x++) for (let z = -5; z <= 7; z++) { const y = topY(T, x, z); if (y != null) T.set(x, y + 1, z, Math.abs(x) === 6 || z === -5 || z === 7 ? TACK : TACK_L); }
  for (let x = -3; x <= 3; x++) { const yf = topY(T, x, 7), yb = topY(T, x, -5); if (yf) T.box(x, yf + 1, 7, x, yf + 2, 7, TACK); if (yb) T.box(x, yb + 1, -5, x, yb + 3, -5, TACK); }
  const st = Math.max(Math.round(10 * w), hip + 1);
  for (const s of [-1, 1]) { T.line(s * (st - 1), L + 13, 1, s * st, L + 2, 1, TACK); T.box(s * st, L, 0, s * st, L + 1, 2, 0x9aa0a8); }
  if (P.cloth != null) { dress(T, L, P, w, nk, TACK, TACK_L); steedBody(T, L, P, w, nk, KIT); steedMane(T, L, P, nk, KIT); }
  // head: skull, long face, soft muzzle, nostrils, eyes, ears, forelock, bridle
  const Hd = M.part('head', 'torso', [0, L + 28, 30]);
  const a = [0, L + 30, 35], b = [0, L + 22, 42];
  Hd.ell(0, L + 31, 32, 4, 4.5, 4.5, coat);
  Hd.ell(-2.3, L + 28, 33, 2, 3.5, 3.5, coat).ell(2.3, L + 28, 33, 2, 3.5, 3.5, coat);
  path(Hd, [[...a, 3.4], [...b, 2.9]], coat);
  Hd.ell(0, L + 21, 42.5, 3.2, 3, 3.3, P.stone ? coat : (x, y, z) => grain(P.muzzle, x, y, z, 0.1));
  if (P.sock || P.blaze) for (let y = L + 22; y <= L + 35; y++) for (const x of y > L + 30 ? [-1, 0, 1] : [0]) { const zf = frontZ(Hd, x, y); if (zf != null) Hd.set(x, y, zf, 0xf0ece4); } // a blaze
  for (const s of [-1, 1]) { const zf = frontZ(Hd, s, L + 21); if (zf != null) Hd.set(s, L + 21, zf, 0x100c0a).set(s, L + 20, zf, 0x100c0a); }
  const lit = P.stone ?? P.eyes, iris = lit ? glow(lit) : P.iris ?? 0x2a1a12, pupil = lit ? glow(tint(lit, 0.6)) : 0x0a0808, lid = P.pale ?? shade(P.coat, 0.7);
  eye(Hd, -1, L + 31, 34, iris, pupil, lid); eye(Hd, 1, L + 31, 34, iris, pupil, lid);
  if (P.ears) for (const s of [-1, 1]) { path(Hd, [[s * 2, L + 35, 31, 1.4], [s * 3.4, L + 39, 30.6, 1.5], [s * 4.6, L + 35 + P.ears, 30, 0.6]], coat); Hd.line(s * 2.6, L + 37, 32.2, s * 4, L + 33 + P.ears, 31.4, 0xc8a894); }
  else for (const s of [-1, 1]) path(Hd, [[s * 2, L + 35, 31, 1.2], [s * 2.3, L + 39, 31.5, 0.6]], coat);
  if (hair === 'fall' || hair === 'long') path(Hd, [[0, L + 36, 32, 0.9], [0, L + 32, 36, 0.8]], P.mane);
  if (hair === 'shag') for (let i = -3; i <= 3; i++) path(Hd, [[i * 0.6, L + 36, 32.5, 1], [i, L + 31 - H(i, 7, 7) * 3, 36.5, 0.8]], (x, y, z) => grain(P.mane, x, y, z, 0.25)); // a fringe down over the eyes
  if (P.cloth != null) { bridleDress(Hd, L, P); steedHead(Hd, L, P, KIT); }
  ring(Hd, a, b, 0.62, 3.9, TACK); ring(Hd, a, b, 0.05, 4.6, TACK);
  for (const s of [-1, 1]) { Hd.line(s * 3.8, L + 33, 31, s * 3.6, L + 24, 39.5, TACK); Hd.set(s * 3.4, L + 20, 41, 0xb4bac2).set(s * 3.4, L + 21, 41, 0xb4bac2); Hd.line(s * 3.6, L + 20, 41, s * 4.2, L + 15, 34, TACK_L); Hd.line(s * 4.2, L + 15, 34, s * 5, L + 21, 27, TACK_L); }
  // legs: black points or white socks
  const legC = P.stone || P.stars || P.fade ? coat : (x, y, z) => (P.stripes && y > 9 && y < 27 && (y % 5) < 2 ? P.stripes : grain(y < 12 ? (P.sock && y < 8 ? 0xece6dc : P.leg) : y < 18 ? mix(P.coat, P.leg, 0.6) : P.coat, x, y, z, 0.08));
  if (P.cloth != null) { steedLegs(M, L, P, w, lr, coat, legC); if (P.wings) steedWings(M, L, P, w, KIT); }
  else for (const id of LEGS) {
    const s = SIDE[id], x = s * 5;
    if (id[0] === 'F') {
      const [U, D] = leg(M, id, [[x, L + 5, 15, 3.4], [x, L - 3, 15.5, 2.6], [x, 13, 16, 2]], [[x, 13, 16, 2], [x, 4, 16.5, 1.7], [x, 2.5, 17.4, 1.8]], legC, legC);
      U.ell(x, L - 1, 15, 3, 6, 3.6, coat);
      hoof(D, x, 17.8, 2.3, 2, 0x2a2622);
    } else {
      const [U, D] = leg(M, id, [[x, L + 11, -15, 4], [s * 5.5, L, -10, 2.8], [x, 15, -19, 2]], [[x, 15, -19, 2], [x, 4, -17.6, 1.7], [x, 2.5, -16.6, 1.8]], legC, legC);
      U.ell(x, L + 5, -14, 3.6, 8, 5.6, coat);
      hoof(D, x, -16.2, 2.3, 2, 0x2a2622);
    }
  }
  const Tl = M.part('tail', 'torso', [0, L + 17, -24]);
  if (steedTail(Tl, L, P, KIT)) return;
  if (P.tuft || P.stone) { // a mule's thin tail with a brush at the end; a stone horse's, cut in steps
    if (P.stone) for (let i = 0; i < 6; i++) Tl.box(-2, L + 12 - i * 4, -27 - Math.min(3, i), 2, L + 16 - i * 4, -24 - Math.min(3, i), i & 1 ? shade(P.mane, 0.85) : P.mane);
    else { path(Tl, [[0, L + 17, -24, 1.4], [0, L + 8, -28, 1], [0, L, -29, 0.9]], coat); path(Tl, [[0, L + 1, -29, 1.6], [0, L - 7, -29, 1.9], [0, L - 11, -28.5, 0.8]], (x, y, z) => grain(P.mane, x, y, z, 0.25)); }
    return;
  }
  path(Tl, [[0, L + 17, -24, 2.2], [0, L + 14, -28, 1.8]], P.mane);
  if (hair === 'long' || hair === 'shag') for (let i = 0; i < 16; i++) { const x0 = (H(i, 4, 4) - 0.5) * 3, x1 = (H(i, 5, 5) - 0.5) * 7; path(Tl, [[x0, L + 14, -28, 1], [x0 + x1 * 0.5, L + 2, -32, 1.1], [x1, Math.max(4, L - 16 + H(i, 6, 6) * 8), -31 - H(i, 7, 7) * 3, 0.8]], (x, y, z) => grain(P.mane, x, y, z, 0.25)); }
  else for (let i = 0; i < 9; i++) { const x0 = (H(i, 4, 4) - 0.5) * 2, x1 = (H(i, 5, 5) - 0.5) * 4; path(Tl, [[x0, L + 14, -28, 0.9], [x0 + x1 * 0.4, L + 4, -31, 0.9], [x1, L - 8 + H(i, 6, 6) * 6, -30 - H(i, 7, 7) * 3, 0.8]], (x, y, z) => grain(P.mane, x, y, z, 0.25)); }
}

// The mane of the kinds above the first four: 'long' falling low on both sides, 'shag' thick and rough, 'clip' cut short
// and standing up, 'plait' in knots tied with ribbon, 'stone' cut in steps with a line of runes under it.
function crest(T, L, P, hair, nk) {
  const at = (t) => [L + 20.5 + 12 * t, 16.5 + 12 * t], hairC = (x, y, z) => grain(P.mane, x, y, z, 0.22);
  if (hair === 'clip') { for (let i = 0; i <= 30; i++) { const [y, z] = at(i / 30), n = 2 + Math.round(Math.sin((i / 30) * Math.PI) * 1.6); T.box(-1, Math.round(y), Math.round(z), 1, Math.round(y) + n, Math.round(z), hairC); } return; }
  if (hair === 'stone') { for (let i = 0; i <= 6; i++) { const [y, z] = at(i / 6); T.box(-2, Math.round(y) - 1, Math.round(z) - 1, 2, Math.round(y) + 2, Math.round(z) + 1, i & 1 ? shade(P.mane, 0.8) : P.mane); } return; }
  path(T, [[0, L + 20.5, 16.5, 1.5], [0, L + 32.5, 28.5, 1.4]], hairC);
  if (hair === 'plait') {
    for (let i = 0; i <= 7; i++) { const [y, z] = at(i / 7), x = 2.6 * nk; T.ell(x, y - 0.5, z, 1.7, 1.7, 1.5, hairC); T.ell(x + 1.2, y - 3, z - 0.4, 1.2, 1.3, 1.1, i & 1 ? P.ribbon : 0xe8c45c); T.line(x + 1.6, y - 4, z - 0.4, x + 1.9, y - 7, z - 0.8, P.ribbon); }
    return;
  }
  const n = hair === 'shag' ? 24 : 20, drop = hair === 'shag' ? 8 : 11;
  for (const s of [-1, 1]) for (let i = 0; i <= n; i++) { const [y, z] = at(i / n), out = (3.6 + H(i, 2, s + 2)) * nk; path(T, [[s * 0.8, y, z, 0.9], [s * out, y - drop * 0.45, z - 0.6, 0.9], [s * (out + 0.7), y - drop * (0.75 + H(i, 1, s + 2) * 0.4), z - 1.6, 0.7]], hairC); }
}
// What it wears on its body besides the saddle: a collar, packs, a rolled blanket, a breastplate and neck plates, a medal,
// lines of runes.
function dress(T, L, P, w, nk, TACK, TACK_L) {
  if (P.collar) for (let q = 0; q < 60; q++) { const a = (q / 60) * Math.PI * 2; T.ell(Math.cos(a) * 9.4 * w, L + 12 + Math.sin(a) * 10.6, 19 + Math.sin(a) * -1.5, 1.5, 1.5, 1.6, (x, y, z) => (H(x, y, z) < 0.1 ? 0xb88a3a : grain(0x6a3a20, x, y, z, 0.15))); } // the leather collar it pulls against
  if (P.bags) for (const s of [-1, 1]) {
    const x0 = s * Math.round(9 * w), x1 = x0 + s * 4;
    T.box(x0, L + 3, -17, x1, L + 13, -8, (x, y, z) => (y === L + 10 ? shade(P.bags, 0.7) : grain(P.bags, x, y, z, 0.14)));
    T.box(x0, L + 11, -18, x1 + s, L + 14, -7, (x, y, z) => shade(P.bags, 0.85)); T.box(x1 + s, L + 9, -13, x1 + s, L + 11, -12, 0xd8b24a);
    T.line(s * 2, L + 21, -12, x0, L + 14, -12, TACK_L);
  }
  if (P.roll) for (let x = -9; x <= 9; x++) { T.ell(x, L + 22, -9, 0.6, 2.4, 2.4, Math.abs(x) === 5 ? TACK : grain(P.roll, x, 1, 1, 0.2)); }
  if (P.plate) {
    const steel = (x, y, z) => (H(x, y, z) > 0.93 ? tint(P.plate, 0.4) : H(x, y, z) < 0.1 ? shade(P.plate, 0.82) : P.plate), gold = 0xd8b24a;
    // the breastplate, over the front of the chest, and the neck plates, one over the next
    T.ell(0, L + 8, 15, 10.4 * w, 10.4, 12.6, (x, y, z) => (z < 15 || y > L + 16 ? -1 : z === 15 || y <= L - 1 || (x === 0 && y < L + 14) || y === L + 16 ? gold : (y - L) % 5 === 0 ? shade(P.plate, 0.78) : steel(x, y, z)));
    for (let i = 0; i <= 5; i++) { const t = 0.12 + i * 0.15, y = L + 18 + 12 * t, z = 20 + 10 * t; ring(T, [0, y - 1, z - 1], [0, y + 1, z + 1], 0.5, (7.4 - 2.4 * t) * nk, i & 1 ? shade(P.plate, 0.85) : P.plate); ring(T, [0, y - 1, z - 1], [0, y + 1, z + 1], 1, (7.2 - 2.4 * t) * nk, gold); }
  }
  if (P.medal) { for (const s of [-1, 1]) T.line(s * 7, L + 17, 18, 0, L + 9, 26, 0xd8a838); const z = frontZ(T, 0, L + 7) ?? 25; T.ell(0, L + 7, z + 1, 2.4, 2.4, 0.9, 0xe0b040); T.box(0, L + 6, z + 2, 0, L + 8, z + 2, glow(P.medal)); T.set(-1, L + 7, z + 2, glow(P.medal)).set(1, L + 7, z + 2, glow(P.medal)); }
  if (P.stone) { // runes cut into its flanks, shoulders and neck, lit from inside
    const RUNES = ['101111101', '110101110', '010111010', '111100100', '101101010', '011110101'], g = glow(P.stone);
    const cut = (s, k, y0, z0) => { [...RUNES[k % 6]].forEach((b, i) => { if (b !== '1') return; const y = y0 + 4 - Math.floor(i / 3) * 2, z = z0 + (i % 3) * 2 * s; for (const [dy, dz] of [[0, 0], [1, 0]]) { const x = sideX(T, s, y + dy, z + dz); if (x != null) T.set(x, y + dy, z + dz, g); } }); };
    for (const s of [-1, 1]) { cut(s, 0, L + 6, 15); cut(s, 1, L + 7, -13); cut(s, 2, L + 7, -20); cut(s, 3, L + 17, 23); }
    for (let z = -6; z <= 9; z += 3) for (const s of [-1, 1]) { const x = sideX(T, s, L + 5, z); if (x != null) T.set(x, L + 5, z, g).set(x, L + 4, z, g); }
  }
}
// What it wears on its head: a hood, a steel headpiece, a plume.
function bridleDress(Hd, L, P) {
  if (P.hood) Hd.paint((x, y, z) => y > L + 27 && y < L + 37 && z < 34 && !(Math.abs(y - L - 31) < 2 && z > 32), (x, y, z) => grain(P.hood, x, y, z, 0.15)); // a cloth hood over its poll and cheeks
  if (P.plate) { // the steel headpiece: down the face, over the poll, a short spike between the eyes
    const put = []; for (let y = L + 23; y <= L + 37; y++) for (let x = -3; x <= 3; x++) { const z = frontZ(Hd, x, y); if (z != null) put.push([x, y, z + 1, Math.abs(x) === 3 || y === L + 23 ? 0xd8b24a : H(x, y, z) > 0.9 ? tint(P.plate, 0.4) : P.plate]); }
    for (const q of put) Hd.set(...q);
    const z = frontZ(Hd, 0, L + 33) ?? 37; path(Hd, [[0, L + 33, z, 1.1], [0, L + 35, z + 4, 0.7], [0, L + 36.5, z + 7, 0.4]], 0xe8ecf4); Hd.box(-1, L + 32, z, 1, L + 34, z, 0xd8b24a);
  }
  if (P.plume) for (let i = 0; i < 9; i++) path(Hd, [[0, L + 37, 31, 1], [(H(i, 1, 1) - 0.5) * 3, L + 43 + H(i, 2, 2) * 3, 30 - i * 0.3, 1], [(H(i, 3, 3) - 0.5) * 6, L + 42 + H(i, 4, 4) * 3, 24 - i * 0.6, 0.8]], (x, y, z) => grain(i & 1 ? tint(P.plume, 0.25) : P.plume, x, y, z, 0.2));
}
// Its legs, broader (lr) or fewer than usual apart, feathered, wrapped, or eight of them: the second pair of each half
// just behind the first, called legFL2 and so on (render/models.js moves them a beat after the others).
function steedLegs(M, L, P, w, lr, coat, legC) {
  const kf = L / 30, KF = 13 * kf, KB = 15 * kf, hoofC = P.shoe ?? (P.stone ? shade(P.coat, 0.7) : 0x2a2622), split = P.horn === 'ram';
  const finish = (D, x, z0, hz) => {
    if (P.feather != null) for (let q = 0; q < 26; q++) { const a = (q / 26) * Math.PI * 2, r = 2.6 * lr + H(q, 3, 3) * 0.9; path(D, [[x + Math.cos(a) * 1.6 * lr, 8, z0 + Math.sin(a) * 1.6 * lr, 0.7], [x + Math.cos(a) * r, 2 + H(q, 1, 1) * 1.6, z0 + 0.6 + Math.sin(a) * r, 0.8]], (xx, y, z) => grain(P.feather, xx, y, z, 0.2)); }
    if (P.wraps != null) D.paint((xx, y) => y >= 1 && y <= 7, (xx, y, z) => (y % 3 === 1 ? shade(P.wraps, 0.75) : grain(P.wraps, xx, y, z, 0.15))); // its feet are muffled in cloth
    if (P.plate) D.paint((xx, y) => y >= KF - 2 && y <= KF + 1, 0xb4bcc8);
    if (P.stone) for (let y = 5; y <= 9; y += 2) { const xo = sideX(D, Math.sign(x), y, Math.round(z0)); if (xo != null) D.set(xo, y, z0, glow(P.stone)); }
  };
  const front = (id, dz, dx) => {
    const s = SIDE[id.slice(0, 2)], x = s * (5 * (w > 1 ? w * 0.96 : 1) + dx);
    const [U, D] = leg(M, id, [[x, L + 5, 15 + dz, 3.4 * lr], [x, L - 3, 15.5 + dz, 2.6 * lr], [x, KF, 16 + dz, 2 * lr]], [[x, KF, 16 + dz, 2 * lr], [x, 4, 16.5 + dz, 1.7 * lr], [x, 2.5, 17.4 + dz, 1.8 * lr]], legC, legC);
    U.ell(x, L - 1, 15 + dz, 3 * lr, 6, 3.6 * lr, coat);
    finish(D, x, 16.5 + dz); if (P.wraps == null) hoof(D, x, 17.8 + dz, 2.3 * lr, 2, hoofC, split);
    steedFeet(D, P, x, 17 + dz, lr, KIT);
  };
  const back = (id, dz, dx) => {
    const s = SIDE[id.slice(0, 2)], x = s * (5 * (w > 1 ? w * 0.96 : 1) + dx);
    const [U, D] = leg(M, id, [[x, L + 11, -15 + dz, 4 * lr], [x + s * 0.5, L, -10 + dz, 2.8 * lr], [x, KB, -19 + dz, 2 * lr]], [[x, KB, -19 + dz, 2 * lr], [x, 4, -17.6 + dz, 1.7 * lr], [x, 2.5, -16.6 + dz, 1.8 * lr]], legC, legC);
    U.ell(x, L + 5, -14 + dz, 3.6 * lr, 8, 5.6 * lr, coat);
    finish(D, x, -17 + dz); if (P.wraps == null) hoof(D, x, -16.2 + dz, 2.3 * lr, 2, hoofC, split);
    steedFeet(D, P, x, -17 + dz, lr, KIT);
  };
  const e = P.eight ? 1 : 0;
  front('FL', 3 * e, 0); front('FR', 3 * e, 0); back('BL', -2 * e, 0); back('BR', -2 * e, 0);
  if (e) { front('FL2', -7, 0.8); front('FR2', -7, 0.8); back('BL2', 9, 0.8); back('BR2', 9, 0.8); }
}
// The bone horse (rpg/horses.js bone): a horse's bones, saddled, with cold blue lights where its eyes were.
function boneHorse(M) {
  const L = 30, bone = 0xe2dac6, boneD = 0xa89e88, cold = glow(0x6ad8ff), rag = 0x2a2440, trim = 0x8a6ad0, TACK = 0x1a181e, TACK_L = 0x34303a;
  const boneC = (x, y, z) => grain(H(x, y, z) < 0.22 ? boneD : bone, x, y, z, 0.1);
  const T = M.part('torso', null, [0, L, 0]);
  path(T, [[0, L + 15, -23, 1.8], [0, L + 17, -8, 1.9], [0, L + 16, 14, 2]], boneC);
  for (let z = -21; z <= 15; z += 3) T.box(0, L + 18, z, 0, L + 20, z + 1, boneD);
  for (let z = -7; z <= 14; z += 3) for (let q = 0.2; q <= 2.75; q += 0.05) for (const s of [-1, 1]) { const x = s * Math.sin(q) * (8.6 - Math.abs(z - 4) * 0.12), y = L + 8 + Math.cos(q) * 9; T.set(x, y, z - q * 0.6, bone).set(x, y, z + 1 - q * 0.6, boneD); }
  path(T, [[0, L, -5, 1.2], [0, L - 0.5, 14, 1.5]], boneC);
  T.ell(0, L + 13, -17, 7, 4.5, 5.5, boneC).cut(-3, L + 9, -20, 3, L + 13, -13);
  for (const s of [-1, 1]) { T.ell(s * 6.5, L + 11, 14, 1.3, 6, 3.6, boneC); T.ell(s * 5.4, L + 11, -16, 1.6, 3.4, 3.4, boneC); }
  path(T, [[0, L + 16, 15, 2.2], [0, L + 22, 21, 2], [0, L + 30, 29, 1.7]], boneC);
  for (let i = 0; i <= 8; i++) { const t = i / 8; T.ell(0, L + 17 + 13 * t, 16 + 13 * t, 3 - t * 0.6, 1.1, 1.2, boneD); T.box(0, Math.round(L + 19 + 13 * t), Math.round(15 + 12 * t), 0, Math.round(L + 21 + 13 * t), Math.round(15 + 12 * t), boneC); }
  // the cloth and the saddle it still carries
  for (let x = -10; x <= 10; x++) for (let z = -8; z <= 10; z++) { const a = Math.abs(x), y = L + 20 - Math.round((a * a) / 24), hang = a >= 9 ? 9 + Math.floor(H(x, z, 3) * 4) : 0; for (let d = 0; d <= hang; d++) if (!(d > 6 && H(z, d, x) < 0.35)) T.set(x, y - d, z, z === -8 || z === 10 || (hang && d >= 7 && d <= 8) ? trim : grain(rag, x, y - d, z, 0.15)); }
  for (let x = -6; x <= 6; x++) for (let z = -5; z <= 7; z++) { const y = topY(T, x, z); if (y != null) T.set(x, y + 1, z, Math.abs(x) === 6 || z === -5 || z === 7 ? TACK : TACK_L); }
  for (let x = -3; x <= 3; x++) { const yf = topY(T, x, 7), yb = topY(T, x, -5); if (yf) T.box(x, yf + 1, 7, x, yf + 2, 7, TACK); if (yb) T.box(x, yb + 1, -5, x, yb + 3, -5, TACK); }
  for (const s of [-1, 1]) { T.line(s * 11, L + 13, 1, s * 11, L + 2, 1, TACK); T.box(s * 11, L, 0, s * 11, L + 1, 2, 0x8a8f9a); }
  const Hd = M.part('head', 'torso', [0, L + 29, 29]);
  const a = [0, L + 30, 35], b = [0, L + 22, 42.5];
  Hd.ell(0, L + 31, 32, 4, 4.2, 4.5, boneC);
  path(Hd, [[...a, 3], [...b, 2.1]], boneC);
  for (const s of [-1, 1]) { const x = sideX(Hd, s, L + 31, 34); if (x != null) { Hd.cut(x - (s > 0 ? 1 : 0), L + 30, 33, x + (s < 0 ? 1 : 0), L + 32, 35); Hd.set(x - s, L + 31, 34, cold).set(x - s, L + 31, 33, cold).set(x - 2 * s, L + 31, 35, cold); } const z = frontZ(Hd, s, L + 23); if (z != null) Hd.set(s, L + 23, z, 0x1a1418).set(s, L + 24, z, 0x1a1418); }
  const teeth = (g, at) => { for (let z = 37; z <= 44; z++) for (let x = -2; x <= 2; x++) { const y = at(g, x, z); if (y != null) g.set(x, y, z, (x + z) & 1 ? 0xf4ecdc : 0x4a4038); } };
  teeth(Hd, bottomY);
  ring(Hd, a, b, 0.55, 3.6, TACK); ring(Hd, a, b, 0.02, 4.4, TACK);
  for (const s of [-1, 1]) Hd.line(s * 3.6, L + 20, 41, s * 4.6, L + 17, 30, TACK_L);
  const J = M.part('jaw', 'head', [0, L + 26, 32]);
  path(J, [[0, L + 26, 32, 1.4], [0, L + 18.5, 40, 1.2]], boneC); teeth(J, topY);
  for (const id of LEGS) {
    const s = SIDE[id], x = s * 5.4, front = id[0] === 'F';
    const up = front ? [[x, L + 6, 14, 2.2], [x, L - 5, 15, 1.4], [x, 13, 16, 1.4]] : [[x, L + 11, -16, 2.6], [x, L, -11, 1.6], [x, 15, -19, 1.4]];
    const lo = front ? [[x, 13, 16, 1.4], [x, 4, 16.5, 1.1], [x, 2.5, 17.2, 1.2]] : [[x, 15, -19, 1.4], [x, 4, -17.5, 1.1], [x, 2.5, -16.6, 1.2]];
    const [U, D] = leg(M, id, up, lo, boneC, boneC);
    U.ell(...up[1].slice(0, 3), 2, 2, 2, boneD); D.ell(...lo[0].slice(0, 3), 2, 2, 2, boneD); D.ell(...lo[1].slice(0, 3), 1.6, 1.6, 1.6, boneD);
    hoof(D, x, front ? 17.6 : -16.2, 2.2, 2, 0x2a2830);
  }
  const Tl = M.part('tail', 'torso', [0, L + 15, -24]);
  for (let i = 0; i <= 10; i++) Tl.ell(0, L + 15 - i * 2.4, -24 - Math.sin(i / 10 * 1.6) * 6, 1.4 - i * 0.07, 1.2, 1.2, i & 1 ? boneD : bone);
}

const BOAR = [
  { coat: 0x4a3222, dark: 0x2a1c14, belly: 0x5e4432, snout: 0x9a7466 },
  { coat: 0x5a4a3c, dark: 0x302822, belly: 0x6e5e4e, snout: 0x9a8070 },
];
function boar(M, P) {
  const L = 12;
  const coat = (x, y, z) => { const h = H(x, y, z); const c = y < L + 5 ? P.belly : y > L + 19 ? P.dark : P.coat; return h < 0.22 ? shade(c, 0.78) : h > 0.86 ? tint(c, 0.18) : c; };
  const T = M.part('torso', null, [0, L, 0]);
  T.ell(0, L + 9, 0, 8.5, 9.5, 15, coat);
  T.ell(0, L + 12, 8, 8, 9.5, 8, coat);
  T.ell(0, L + 10, -10, 7.5, 8.5, 7, coat);
  for (let z = -12; z <= 15; z++) for (const x of [-1, 0, 1]) { const y = topY(T, x, z); if (y != null && H(x, z, 9) < (x ? 0.4 : 0.85)) T.box(x, y + 1, z, x, y + 1 + Math.floor(H(x, z, 2) * (x ? 1.5 : 3)), z, H(x, z, 3) < 0.7 ? P.dark : 0x6a5a4a); }
  const Hd = M.part('head', 'torso', [0, L + 11, 15]);
  Hd.ell(0, L + 10, 18, 6.5, 7, 6, coat);
  path(Hd, [[0, L + 8, 21, 4.4], [0, L + 5.5, 29, 3.1]], coat);
  Hd.ell(0, L + 5.2, 30.6, 2.8, 2.5, 0.9, (x, y, z) => grain(P.snout, x, y, z, 0.1));
  for (const s of [-1, 1]) { const zf = frontZ(Hd, s, L + 5); if (zf != null) Hd.set(s, L + 5, zf, 0x2a1a16); }
  eye(Hd, -1, L + 13, 20, 0x1a1210, 0x0a0808, P.dark); eye(Hd, 1, L + 13, 20, 0x1a1210, 0x0a0808, P.dark);
  for (const s of [-1, 1]) for (let k = 0; k <= 4; k++) for (let w = 0; w <= 2.5 - k * 0.5; w++) Hd.set(s * (3 + w + k * 0.4), L + 16 + k, 16 - k * 0.3, k > 2 ? P.dark : coat(s, L + 16, 16));
  const J = M.part('jaw', 'head', [0, L + 4, 20]);
  path(J, [[0, L + 3.2, 20, 2.1], [0, L + 2.8, 27, 1.6]], coat);
  J.box(0, L + 4, 22, 0, L + 4, 26, 0x9a4450);
  for (const s of [-1, 1]) { J.line(s * 3, L + 3, 27, s * 4.2, L + 6, 28.5, 0xf0e8d0); J.line(s * 4.2, L + 6, 28.5, s * 5, L + 9.5, 27.6, 0xe4dcc4); J.set(s * 5, L + 10, 27, 0xd8d0b8); }
  const legC = (x, y, z) => grain(y > L ? P.coat : P.dark, x, y, z, 0.12);
  for (const id of LEGS) {
    const s = SIDE[id], x = s * 4.5;
    if (id[0] === 'F') {
      const [, D] = leg(M, id, [[x, L + 4, 9, 2.6], [x, 6, 9.5, 1.8]], [[x, 6, 9.5, 1.8], [x, 2, 10, 1.4]], legC, legC);
      hoof(D, x, 10.6, 1.6, 1, 0x1e1814, true);
    } else {
      const [U, D] = leg(M, id, [[x, L + 6, -9, 3], [x, 6, -12, 1.8]], [[x, 6, -12, 1.8], [x, 2, -11.2, 1.4]], legC, legC);
      U.ell(x, L + 3, -10, 3, 5, 4, coat);
      hoof(D, x, -10.6, 1.6, 1, 0x1e1814, true);
    }
  }
  const Tl = M.part('tail', 'torso', [0, L + 14, -16]);
  path(Tl, [[0, L + 14, -16, 0.8], [0, L + 10, -18, 0.7], [0, L + 7, -18.5, 0.6]], P.dark);
  Tl.ell(0, L + 6, -18.5, 0.8, 1.5, 0.8, 0x1a1410);
}

// a brown bear of the deep woods, called up by a Summoner, a Tamer or a Berserker (this game's own); `stars`: the same
// beast made of night sky, for a Star Magician
const BEAR = [{ coat: 0x5a3c26, dark: 0x38241a, belly: 0x6e4e34, snout: 0xa88660, eye: 0x1a1210 }, { coat: 0x46342a, dark: 0x2a1e18, belly: 0x5c463a, snout: 0x967a60, eye: 0x1a1210 }];
const STAR_BEAR = { coat: 0x26305e, dark: 0x181e44, belly: 0x3a4a86, snout: 0x5a70b0, eye: glow(0xfff4c0), stars: true };
function bear(M, P) {
  const L = 14;
  const coat = (x, y, z) => { if (P.stars && H(x * 3, y, z) > 0.955) return glow(H(z, x, y) > 0.5 ? 0xfff2c0 : 0xc8dcff); return grain(y > L + 21 ? P.dark : y < L + 5 ? P.belly : P.coat, x, y, z, 0.2); };
  const T = M.part('torso', null, [0, L, 0]);
  T.ell(0, L + 11, 0, 10.5, 11, 15, coat).ell(0, L + 14, 9, 10, 11, 9, coat).ell(0, L + 12, -11, 10, 10.5, 9, coat);
  T.ell(0, L + 23, 9, 5, 3.5, 6, coat); // the hump over the shoulders
  path(T, [[0, L + 16, 14, 8], [0, L + 17, 20, 6.5]], coat);
  const Hd = M.part('head', 'torso', [0, L + 17, 19]);
  Hd.ell(0, L + 18, 23, 7, 6.5, 6, coat);
  path(Hd, [[0, L + 16, 27, 3.8], [0, L + 15, 33, 2.8]], (x, y, z) => grain(P.snout, x, y, z, 0.1));
  Hd.ell(0, L + 16.8, 35, 1.8, 1.2, 1, 0x141012);
  eye(Hd, -1, L + 20, 26, P.eye, P.stars ? P.eye : 0x0a0808, P.dark); eye(Hd, 1, L + 20, 26, P.eye, P.stars ? P.eye : 0x0a0808, P.dark);
  for (const s of [-1, 1]) { Hd.ell(s * 5.6, L + 24.5, 21, 2.3, 2.4, 1.3, coat); Hd.ell(s * 5.6, L + 24.5, 22.2, 1.1, 1.2, 0.4, P.snout); }
  const J = M.part('jaw', 'head', [0, L + 13.5, 26]);
  path(J, [[0, L + 12.6, 26, 2.4], [0, L + 12.2, 32, 1.8]], (x, y, z) => grain(P.snout, x, y, z, 0.1));
  J.box(0, L + 14, 27, 0, L + 14, 31, 0x9a4450);
  for (const s of [-1, 1]) J.set(s * 2, L + 14, 32, 0xf4f0e4).set(s * 2, L + 15, 32, 0xf4f0e4);
  for (const id of LEGS) {
    const s = SIDE[id], x = s * 6.5, f = id[0] === 'F';
    const [U, D] = f ? leg(M, id, [[x, L + 7, 10, 4.4], [x, 7, 11, 3.6]], [[x, 7, 11, 3.6], [x, 2.5, 11.5, 3]], coat, coat)
      : leg(M, id, [[x, L + 7, -11, 5], [x, 7, -11, 3.7]], [[x, 7, -11, 3.7], [x, 2.5, -10, 3]], coat, coat);
    if (!f) U.ell(x, L + 3, -11, 4.6, 6.5, 6, coat);
    const z = f ? 13.4 : -8.2;
    D.ell(x, 1.2, z, 3.4, 1.4, 3.6, coat);
    for (const dx of [-2, 0, 2]) { const xx = Math.round(x + dx), zf = frontZ(D, xx, 0); if (zf != null) D.set(xx, 0, zf + 1, 0xd8ccb0).set(xx, 0, zf + 2, 0xc8bca0); }
  }
  M.part('tail', 'torso', [0, L + 15, -20]).ell(0, L + 14.5, -20.5, 2.2, 2.4, 2, coat);
}
// a great stag out of the old hunts, half mist (a Spirit Walker's; this game's own)
function spiritStag(M) {
  const L = 28, P = { a: 0x9ac4c8, b: 0x6a98a4, c: 0xd4ecec };
  const coat = (x, y, z) => grain(y > L + 14 ? P.b : y < L + 3 ? P.c : P.a, x, y, z, 0.16);
  const T = M.part('torso', null, [0, L, 0]);
  T.ell(0, L + 8, 11, 6.5, 8.5, 8, coat).ell(0, L + 8, 0, 6.5, 7.5, 11, coat).ell(0, L + 9, -11, 6.5, 8, 7, coat);
  path(T, [[0, L + 12, 14, 5], [0, L + 25, 21, 3.2]], coat);
  T.ell(0, L + 11, 18, 3.8, 6.5, 3.4, (x, y, z) => grain(P.c, x, y, z, 0.25)); // the ruff at the throat
  const Hd = M.part('head', 'torso', [0, L + 25, 21]);
  Hd.ell(0, L + 28, 23, 3.4, 3.6, 3.8, coat);
  path(Hd, [[0, L + 27, 26, 2.6], [0, L + 24.5, 32, 1.8]], coat);
  Hd.ell(0, L + 24.6, 33.6, 1.4, 1.1, 0.8, 0x2a4048);
  const e = glow(0xb8fff0); eye(Hd, -1, L + 29, 25, e, e, P.b); eye(Hd, 1, L + 29, 25, e, e, P.b);
  const horn = (x, y, z) => (y > L + 44 ? glow(0xc8fff4) : grain(0xe4f4ee, x, y, z, 0.1));
  for (const s of [-1, 1]) {
    path(Hd, [[s * 3, L + 29, 21.5, 1.2], [s * 7, L + 29.5, 20.5, 0.6]], coat);
    path(Hd, [[s * 1.6, L + 31, 22, 1], [s * 5, L + 37, 19, 0.9], [s * 9, L + 43, 18, 0.8], [s * 8, L + 50, 20, 0.5]], horn);
    for (const [ax, ay, az, bx, by, bz] of [[4, 36, 19.5, 5, 40, 25], [7.5, 41, 18.4, 13, 44, 20], [9, 44, 18, 13, 50, 16], [8.6, 47, 19, 5, 52, 18]]) Hd.line(s * ax, L + ay, az, s * bx, L + by, bz, horn, 0.5);
  }
  for (const id of LEGS) {
    const s = SIDE[id], x = s * 4;
    const [U, D] = id[0] === 'F' ? leg(M, id, [[x, L + 4, 11, 2.8], [x, 13, 12, 1.6]], [[x, 13, 12, 1.6], [x, 3, 12.6, 1.2]], coat, coat)
      : leg(M, id, [[x, L + 8, -11, 3.4], [x, L - 3, -8, 2.2], [x, 14, -14, 1.6]], [[x, 14, -14, 1.6], [x, 3, -12.6, 1.2]], coat, coat);
    if (id[0] === 'B') U.ell(x, L + 3, -10, 3, 6.5, 4.6, coat);
    hoof(D, x, id[0] === 'F' ? 13 : -12.2, 1.7, 1, 0x3a5a64, true);
  }
  const Tl = M.part('tail', 'torso', [0, L + 13, -17]);
  path(Tl, [[0, L + 13, -17, 1.6], [0, L + 9, -20, 1.8], [0, L + 5, -20.5, 0.8]], (x, y, z) => grain(P.c, x, y, z, 0.2));
}

// the Wise King of the Forest: a hamster the size of a horse, silver-white, with a scaled serpent's tail
function hamster(M) {
  const L = 8, back = 0x9c968c, fur = 0xdcd8d0, cream = 0xf0ece2;
  const coat = (x, y, z) => {
    // a dark ring pattern across the back
    const r = Math.hypot(x, z + 2), top = y > 26;
    let c = top ? back : y < 14 ? cream : fur;
    if (top && Math.abs(r - 9) < 1.1 && y > 30) c = 0x5e5850;
    if (top && r < 3 && y > 33) c = 0x5e5850;
    return grain(c, x, y, z, 0.12);
  };
  const T = M.part('torso', null, [0, L, 0]);
  T.ell(0, 19, -2, 18, 16, 21, coat);
  T.ell(0, 16, 9, 15, 13, 12, (x, y, z) => grain(y < 18 ? cream : fur, x, y, z, 0.1));
  const Hd = M.part('head', 'torso', [0, 24, 12]);
  Hd.ell(0, 26, 15, 12.5, 11, 9.5, (x, y, z) => grain(y > 31 ? back : fur, x, y, z, 0.1));
  Hd.ell(-7.5, 21.5, 18, 6, 6, 5.5, (x, y, z) => grain(cream, x, y, z, 0.08)).ell(7.5, 21.5, 18, 6, 6, 5.5, (x, y, z) => grain(cream, x, y, z, 0.08));
  Hd.ell(0, 21, 21.5, 4.5, 3.5, 3, cream);
  Hd.ell(0, 23.6, 24.2, 1.4, 1, 0.8, 0xe89a9a);
  for (const [x, y] of [[0, 22], [-1, 21], [1, 21]]) { const zf = frontZ(Hd, x, y); if (zf != null) Hd.set(x, y, zf, 0x6a4040); }
  for (const x of [-1, 0, 1]) for (const y of [18, 19]) { const zf = frontZ(Hd, x, y); if (zf != null) Hd.set(x, y, zf + 1, x ? 0xfaf6ea : 0xd8d0c0); }
  for (const s of [-1, 1]) {
    // big glossy black eyes with a glint
    const ez = frontZ(Hd, s * 7, 29) ?? 22;
    Hd.ell(s * 7.4, 28.6, ez - 0.6, 2.2, 2.6, 1.4, 0x0e0e12);
    const zf = frontZ(Hd, s * 7, 30); if (zf != null) Hd.set(s * 7, 30, zf, 0xffffff);
    Hd.ell(s * 8.5, 35.5, 12, 3, 3, 1.2, fur); Hd.ell(s * 8.5, 35.5, 13, 1.8, 1.8, 0.4, 0xe8b0b0);
    Hd.line(s * 5, 21, 25, s * 13, 22.5, 26, 0x8a827a); Hd.line(s * 5, 20, 25, s * 12, 18.5, 26.5, 0x8a827a);
  }
  const pawC = (x, y, z) => (y < 3 ? 0xe8b4a8 : grain(fur, x, y, z, 0.1));
  for (const id of LEGS) {
    const s = SIDE[id];
    if (id[0] === 'F') { const x = s * 9; const [, D] = leg(M, id, [[x, 10, 12, 3.2], [x, 4, 14, 2.6]], [[x, 4, 14, 2.6], [x, 1.5, 15, 2]], pawC, pawC); toes(D, x, 0xd8d0c4); }
    else { const x = s * 11; const [, D] = leg(M, id, [[x, 11, -12, 3.6], [x, 4, -10, 3]], [[x, 4, -10, 3], [x, 1.2, -7, 2.2]], pawC, pawC); toes(D, x, 0xd8d0c4); }
  }
  // the serpent's tail: scaled bands, pale underneath, lifting behind
  const Tl = M.part('tail', 'torso', [0, 14, -21]);
  const N = 40, pts = [];
  for (let i = 0; i <= N; i += 2) { const t = i / N; pts.push([Math.sin(t * 5) * 3, 14 + Math.sin(t * Math.PI * 0.95) * 12 - t * 4, -21 - t * 34, 2.6 - t * 1.8]); }
  path(Tl, pts, (x, y, z) => { const band = (Math.floor(-z / 1.5) + (x > 0 ? 1 : 0)) & 1; return y < 12 + Math.sin(Math.min(1, (-21 - z) / 34) * Math.PI * 0.95) * 12 - 1.4 ? 0xb8b8a0 : band ? 0x5a6a4c : 0x46543a; });
  const e = pts[pts.length - 1]; Tl.ell(e[0], e[1], e[2] - 1, 1.2, 1.2, 1.6, 0x34402c);
}

// the soul eater: a bone horse-beast in tatters of black hide, eyes and a caged soul burning inside
function soulEater(M) {
  const L = 28, bone = 0xd8d0bc, boneD = 0xa89e88, hide = 0x221c26, ember = glow(0xff3a20), soul = glow(0x8a60ff);
  const boneC = (x, y, z) => grain(H(x, y, z) < 0.25 ? boneD : bone, x, y, z, 0.1);
  const T = M.part('torso', null, [0, L, 0]);
  path(T, [[0, L + 17, -22, 1.8], [0, L + 18, -6, 1.7], [0, L + 17, 14, 1.8]], boneC);
  for (let z = -20; z <= 14; z += 2) T.box(0, L + 19, z, 0, L + 20 + (z > 4 ? 2 : 1), z, boneD);
  // ribs: arches down each side, a breastbone underneath
  for (let z = -8; z <= 12; z += 3) for (let q = 0.25; q <= 2.7; q += 0.06) for (const s of [-1, 1]) T.set(s * Math.sin(q) * (8 - Math.abs(z - 3) * 0.12), L + 9 + Math.cos(q) * 9, z - q * 0.6, (q * 10) % 3 < 1 ? boneD : bone);
  path(T, [[0, L + 1, -6, 1], [0, L + 1, 12, 1.2]], boneC);
  T.ell(0, L + 9, 3, 3.5, 4.5, 6, (x, y, z) => (H(x, y, z) < 0.55 ? soul : -1));
  T.ell(0, L + 9, 3, 1.6, 2, 3, glow(0xd0c0ff));
  // pelvis, shoulder blades
  T.ell(0, L + 14, -18, 6, 4, 5, boneC).cut(-2, L + 11, -20, 2, L + 13, -15);
  for (const s of [-1, 1]) T.ell(s * 6, L + 13, 13, 1.2, 5, 3.5, boneC);
  // tattered hide draped over the back
  for (let x = -8; x <= 8; x++) for (let z = -21; z <= 12; z++) {
    if (H(x, z, 11) < 0.45 || (Math.abs(x) > 4 && H(Math.floor(z / 3), x, 5) < 0.4)) continue;
    const y = L + 21 - (x * x) / 9;
    const drop = Math.abs(x) > 5 ? Math.floor(H(x, z, 12) * 4) : 0;
    for (let d = 0; d <= drop; d++) T.set(x, Math.round(y) - d, z, H(x, z, d) < 0.2 ? 0x3a2a3a : hide);
  }
  path(T, [[0, L + 17, 16, 2], [0, L + 30, 28, 1.6]], boneC);
  for (let i = 0; i <= 7; i++) { const t = i / 7; T.ell(0, L + 17 + 13 * t, 16 + 12 * t, 2.4, 1.2, 1.2, boneD); }
  for (let i = 0; i <= 14; i++) { const t = i / 14, y = L + 19 + 13 * t, z = 15 + 12 * t; T.line(0, y, z, 1.5 + H(i, 1, 1) * 2, y - 2 - H(i, 2, 2) * 4, z - 1, H(i, 3, 3) < 0.2 ? ember : hide); }
  // the skull: sockets with a red glow, bared teeth
  const Hd = M.part('head', 'torso', [0, L + 30, 28]);
  const a = [0, L + 31, 33], b = [0, L + 23, 40];
  Hd.ell(0, L + 32, 30, 4, 4, 4.5, boneC);
  path(Hd, [[...a, 3], [...b, 2.2]], boneC);
  for (const s of [-1, 1]) { const x = sideX(Hd, s, L + 32, 32); if (x != null) { Hd.cut(x - (s > 0 ? 1 : 0), L + 31, 31, x + (s < 0 ? 1 : 0), L + 33, 33); Hd.set(x - 2 * s, L + 32, 32, ember); } }
  for (const s of [-1, 1]) Hd.set(s, L + 24, frontZ(Hd, s, L + 24) ?? 40, 0x1a1418);
  // bare teeth along the edges of both jaws
  const teeth = (g, at) => { for (let z = 34; z <= 41; z++) for (let x = -2; x <= 2; x++) { const y = at(g, x, z); if (y != null) g.set(x, y, z, (x + z) & 1 ? 0xf4ecdc : 0x3a3034); } };
  teeth(Hd, bottomY);
  for (const s of [-1, 1]) path(Hd, [[s * 2.5, L + 35, 30, 1.1], [s * 3.5, L + 37, 26, 0.8], [s * 3.8, L + 37.5, 22, 0.5]], (x, y, z) => (z < 24 ? 0x3a3434 : boneD)); // horns, swept back
  const J = M.part('jaw', 'head', [0, L + 27, 31]);
  path(J, [[0, L + 26, 31, 1.4], [0, L + 20, 38.5, 1.2]], boneC);
  teeth(J, topY);
  // bone legs with knobbed joints, iron-black hooves
  for (const id of LEGS) {
    const s = SIDE[id], x = s * 5;
    const front = id[0] === 'F';
    const up = front ? [[x, L + 4, 14, 2.2], [x, L - 6, 15, 1.4], [x, 13, 16, 1.3]] : [[x, L + 10, -16, 2.6], [s * 5.5, L - 2, -11, 1.5], [x, 15, -19, 1.3]];
    const lo = front ? [[x, 13, 16, 1.3], [x, 4, 16.5, 1.1], [x, 2.5, 17.2, 1.2]] : [[x, 15, -19, 1.3], [x, 4, -17.5, 1.1], [x, 2.5, -16.6, 1.2]];
    const [U, D] = leg(M, id, up, lo, boneC, boneC);
    U.ell(...up[1].slice(0, 3), 2, 2, 2, boneD); D.ell(...lo[0].slice(0, 3), 1.9, 1.9, 1.9, boneD); D.ell(...lo[1].slice(0, 3), 1.6, 1.6, 1.6, boneD);
    hoof(D, x, front ? 17.6 : -16.2, 2.2, 2, 0x1a181e);
  }
  const Tl = M.part('tail', 'torso', [0, L + 17, -23]);
  const pts = []; for (let i = 0; i <= 9; i++) pts.push([0, L + 17 - i * 2.6, -23 - Math.sin(i / 9 * 1.6) * 6, 1.2 - i * 0.07]);
  path(Tl, pts, boneC);
  for (let i = 0; i < 9; i++) Tl.line(0, L + 15 - i * 2.6, -24 - Math.sin(i / 9 * 1.6) * 6, (H(i, 1, 2) - 0.5) * 4, L + 11 - i * 2.6, -27 - Math.sin(i / 9 * 1.6) * 6, H(i, 2, 4) < 0.25 ? ember : hide);
}

// the Black Capsule's kin: a cockroach as long as a dog, glossy brown, flat, with a shield over its head, two long
// feelers and six spiny legs (four of them jointed for the rig, the middle pair fixed to the body)
function roach(M) {
  const L = 4, shell = 0x5a3218, rim = 0x7a4824, under = 0x8a5a34;
  const gloss = (x, y, z) => { const h = H(x, y, z); return y >= L + 6 && h > 0.82 ? tint(shell, 0.28) : h < 0.18 ? shade(shell, 0.8) : shell; };
  const T = M.part('torso', null, [0, L, 0]);
  T.ell(0, L + 3.5, -2, 7.5, 3.2, 13, (x, y, z) => (y < L + 2 ? under : gloss(x, y, z)));
  // the seam down the folded wings, and the rim of the shell
  for (let z = -14; z <= 8; z++) { const y = topY(T, 0, z); if (y != null) T.set(0, y, z, shade(shell, 0.55)); }
  for (let z = -13; z <= 9; z += 2) for (const sx of [-1, 1]) { const x = sideX(T, sx, L + 3, z); if (x != null) T.set(x, L + 3, z, rim); }
  // the shield over the head
  T.ell(0, L + 4, 10, 6, 2.2, 3.6, (x, y, z) => (H(x, y, z) > 0.75 ? tint(rim, 0.2) : rim));
  // the middle legs, fixed
  for (const sx of [-1, 1]) path(T, [[sx * 6, L + 2, 0, 0.9], [sx * 11, L + 1, 1, 0.7], [sx * 13, 0, 3, 0.5]], under);
  const Hd = M.part('head', 'torso', [0, L + 2, 12]);
  Hd.ell(0, L + 2, 13, 3.2, 2.4, 2.4, shade(shell, 0.85));
  eye(Hd, -1, L + 3, 13, 0x1a0e08, 0x080404); eye(Hd, 1, L + 3, 13, 0x1a0e08, 0x080404);
  for (const sx of [-1, 1]) path(Hd, [[sx * 1.5, L + 3, 15, 0.45], [sx * 5, L + 6, 22, 0.4], [sx * 9, L + 8, 28, 0.35], [sx * 13, L + 7, 33, 0.3]], shade(shell, 0.7));
  const legC = (x, y, z) => grain(under, x, y, z, 0.15);
  for (const id of LEGS) {
    const sx = SIDE[id], f = id[0] === 'F', z0 = f ? 7 : -7, z1 = f ? 12 : -14;
    const [U, D] = leg(M, id, [[sx * 5, L + 2, z0, 1], [sx * 10, L + 2, (z0 + z1) / 2, 0.8]], [[sx * 10, L + 2, (z0 + z1) / 2, 0.8], [sx * 13, 0, z1, 0.5]], legC, legC);
    for (let k = 1; k <= 3; k++) D.set(sx * (10 + k), L + 1 - k * 0.8, (z0 + z1) / 2 + (z1 - z0) * k / 8, shade(under, 0.7));
    void U;
  }
  const Tl = M.part('tail', 'torso', [0, L + 3, -15]);
  for (const sx of [-1, 1]) path(Tl, [[sx * 1.5, L + 3, -15, 0.5], [sx * 3, L + 3, -19, 0.35]], shade(shell, 0.7));
}

// Kyouhukou, the Black Capsule's Area Guardian, as the story has him: a cockroach about 30 cm tall standing on his
// hind legs, with a small gold crown, a red cape edged with gold thread and a little sceptre with a white stone. On
// the rig his hind legs walk (BL, BR) and his front legs are his arms (FL, FR: the right one holds the sceptre); the
// middle pair are fixed to his sides.
function roachKing(M) {
  const shell = 0x2a1a12, under = 0x5a3820, gold = 0xd6b040, red = 0x9a1818;
  const gloss = (x, y, z) => { const h = H(x, y, z); return z < 0 && h > 0.8 ? tint(shell, 0.3) : h < 0.15 ? shade(shell, 0.75) : shell; };
  const T = M.part('torso', null, [0, 5, 0]);
  // the body upright: the folded wings down his back, the belly plates in front
  T.ell(0, 8, 0, 2.6, 4.2, 1.9, (x, y, z) => (z > 0.6 ? (y % 2 ? under : shade(under, 0.8)) : gloss(x, y, z)));
  for (let y = 5; y <= 11; y++) { const z = (() => { for (let q = -6; q < 6; q++) if (T.has(0, y, q)) return q; return null; })(); if (z != null) T.set(0, y, z, shade(shell, 0.5)); }
  // the middle legs, fixed, out to the sides
  for (const sx of [-1, 1]) path(T, [[sx * 2.2, 8, 0.4, 0.5], [sx * 4.5, 7, 0.6, 0.45], [sx * 5.5, 5, 1.2, 0.35]], under);
  // the cape, from the shoulders down his back nearly to the floor, gold thread round its edge
  for (let y = 2; y <= 11; y++) {
    const w = 2.6 + (11 - y) * 0.12;
    for (let x = -Math.ceil(w); x <= Math.ceil(w); x++) {
      if (Math.abs(x) > w) continue;
      let zb = null; for (let q = -6; q <= 2; q++) if (T.has(x, y, q)) { zb = q; break; }
      const z = (zb == null ? -1.6 : zb - 1) - (11 - y) * 0.08;
      const edge = y === 2 || Math.abs(x) >= Math.floor(w);
      T.set(x, y, z, edge ? gold : H(x, y, 9) < 0.15 ? shade(red, 0.8) : red);
    }
  }
  // the clasp at his throat
  T.set(0, 11, 1, gold);
  const Hd = M.part('head', 'torso', [0, 12, 0.4]);
  Hd.ell(0, 12.6, 0.6, 1.8, 1.4, 1.5, shade(shell, 0.85));
  eye(Hd, -1, 12.8, 1, 0x1a0e08, 0x080404); eye(Hd, 1, 12.8, 1, 0x1a0e08, 0x080404);
  // the feelers, long and swept back
  for (const sx of [-1, 1]) path(Hd, [[sx * 0.6, 13.6, 1.4, 0.3], [sx * 2, 16, 3, 0.25], [sx * 3.5, 18, 2, 0.25], [sx * 5, 18.5, -0.5, 0.2]], shade(shell, 0.7));
  // the crown: a gold band with points, and a red stone in front
  for (let a = 0; a < 12; a++) { const q = (a / 12) * Math.PI * 2, x = Math.cos(q) * 1.2, z = 0.6 + Math.sin(q) * 1.2; Hd.set(x, 14, z, gold); if (a % 3 === 1) Hd.set(x, 15, z, gold); }
  Hd.set(0, 14, 1.8, 0xc02030);
  const legC = (x, y, z) => grain(under, x, y, z, 0.15);
  // hind legs: what he stands on
  for (const id of ['BL', 'BR']) {
    const sx = SIDE[id];
    const [, D] = leg(M, id, [[sx * 1.4, 5, -0.4, 0.6], [sx * 2.4, 2.6, 0.2, 0.5]], [[sx * 2.4, 2.6, 0.2, 0.5], [sx * 2.6, 0, 0.8, 0.4]], legC, legC);
    D.set(sx * 3, 1, 0.6, shade(under, 0.7)); D.set(sx * 2.6, 0, 1.6, shade(under, 0.6));
  }
  // front legs: his arms, the right one with the sceptre
  for (const id of ['FL', 'FR']) {
    const sx = SIDE[id];
    const [, D] = leg(M, id, [[sx * 2.2, 10.5, 0.6, 0.5], [sx * 3.6, 9, 1.6, 0.45]], [[sx * 3.6, 9, 1.6, 0.45], [sx * 3.8, 7.6, 3, 0.35]], legC, legC);
    if (id === 'FR') { for (let y = 6; y <= 12; y++) D.set(3.8, y, 3.2, gold); D.set(3.8, 13, 3.2, 0xf4f4f0); D.set(3.8, 12, 3.2, 0xf4f4f0); }
  }
  // the two short cerci, under the cape's hem
  const Tl = M.part('tail', 'torso', [0, 4.2, -1.4]);
  for (const sx of [-1, 1]) path(Tl, [[sx * 0.6, 4.2, -1.4, 0.35], [sx * 1.2, 3.4, -2.4, 0.25]], shade(shell, 0.7));
}

// Frost dragons, as the books have them in Feo Berkana's old palace (volume 11): Olasird'arc Haylilyal, their lord,
// his wives, and his eldest son Hejinmal, fat (his father's word for him) and spectacled, which the books make a
// rare thing in a dragon. Four legs, a long neck and tail, wings folded along the flanks, horns swept back. The pale
// blue and white, the ridges, the glowing ice-blue eyes, the second pair of horns and the crest on the lord, the shape
// of Hejinmal's spectacles, and every proportion are this game's.
const DRAGON = [
  { base: 0x9cbcd4, belly: 0xdde9f0, ridge: 0x5d7f9e, horn: 0xe9eef2, eye: 0x8fe0ff, body: [11.5, 10.5, 22], crown: true }, // Olasird'arc
  { base: 0xb9d3e3, belly: 0xeef4f7, ridge: 0x7d9cb8, horn: 0xdfe6ea, eye: 0xa8ecff, body: [10, 9.2, 21] }, // a consort
  { base: 0xaac8dc, belly: 0xe6eff4, ridge: 0x7494b0, horn: 0xd4dde4, eye: 0x9ee6ff, body: [13, 11.8, 21], fat: true, specs: true }, // Hejinmal
];
// Tsaindorcus Vaision, the Platinum Dragon Lord: white gold, crowned, bigger than any of Feo Berkana's (the colours
// are the books' name for him; the build is the greater dragons' body, grandDragon, with a metal's shine on its scales)
const PLATINUM = { base: 0xd9dcd6, belly: 0xf4f0e0, ridge: 0xa8a88e, horn: 0xf2e6c0, eye: 0x8fd8ff, body: [12.5, 11.5, 23], crown: true, metal: true };
// Sebas Tian in his true form (data/monsters.js sebas_dragon): the story says only that he is a dragonoid with a dragon's
// form he does not show, and never shows it. This game's own: the greater dragons' body (grandDragon) in steel-grey with
// pale silver underneath, horns like old ivory and eyes of a hard gold, without a crown.
const SEBAS = { base: 0x6e7478, belly: 0xc9ccc8, ridge: 0x3c4246, horn: 0xe6dcc4, eye: 0xffc640, body: [12, 11, 22.5], metal: true };
function frostDragon(M, P) {
  const L = 18, [bx, by, bz] = P.body, cy = L + 12;
  const scale = (c, x, y, z) => { const h = H(Math.floor(x / 2), Math.floor(y / 2), Math.floor(z / 2)); return h < 0.18 ? shade(c, 0.86) : h > 0.86 ? tint(c, 0.16) : c; };
  const coat = (x, y, z) => (y < cy - by * 0.45 ? ((Math.floor(z) % 3 === 0) ? shade(P.belly, 0.9) : P.belly) : scale(P.base, x, y, z));
  const T = M.part('torso', null, [0, L, 0]);
  T.ell(0, cy, -2, bx, by, bz, coat);
  T.ell(0, cy, 14, bx * 0.85, by * 0.92, 9, coat);
  if (P.fat) T.ell(0, cy - 3, 2, bx * 0.96, by * 0.8, bz * 0.75, coat); // a belly that sags
  // the neck: rising and forward, pale on its throat
  const neck = (x, y, z) => (z - (18 + (y - (L + 15)) * 0.87) > 2.6 ? P.belly : scale(P.base, x, y, z));
  path(T, [[0, L + 15, 18, 6.6], [0, L + 22, 25, 5.3], [0, L + 30, 31, 4.4]], neck);
  // a ridge of spines down the back, from the head to the root of the tail
  for (let z = 30; z >= -22; z -= 3) {
    const y = topY(T, 0, z); if (y == null) continue;
    const n = z > 16 ? 2 : 3;
    for (let k = 1; k <= n; k++) T.set(0, y + k, z - k * 0.5, k === n ? tint(P.ridge, 0.25) : P.ridge);
  }
  // the wings, folded along the flanks: the arm up to the wrist, the fingers back to the tail, the membrane between
  const mem = (x, y, z) => (H(x, Math.floor(y), Math.floor(z / 2)) < 0.2 ? shade(P.ridge, 0.9) : mix(P.ridge, P.base, 0.4));
  for (const s of [-1, 1]) {
    const wx = s * (bx + 0.5), wrist = [s * (bx + 1), L + 22 + by * 0.95, -8];
    path(T, [[s * (bx - 2), cy + 7, 10, 1.8], [s * (bx + 1.5), cy + by - 0.5, 2, 1.5], [...wrist, 1.3]], (x, y, z) => scale(P.ridge, x, y, z));
    for (let i = 0; i <= 24; i++) {
      const t = i / 24, bz2 = 8 - 36 * t, by2 = cy + 4 - t * 3;
      for (const dx of [0, s]) T.line(wrist[0] + dx * 0.5, wrist[1], wrist[2], wx + dx, by2, bz2, i % 8 === 0 ? P.ridge : mem);
    }
    T.ell(...wrist, 1.4, 1.4, 1.4, P.horn); // the claw at the wrist
  }
  // the head: a long skull, a brow over each eye, horns swept back
  const Hd = M.part('head', 'torso', [0, L + 30, 31]);
  const hc = (x, y, z) => scale(P.base, x, y, z);
  Hd.ell(0, L + 33, 34, 4.8, 4.2, 5.5, hc);
  path(Hd, [[0, L + 32.6, 36, 3.6], [0, L + 31.8, 44, 2.6]], hc);
  for (const s of [-1, 1]) {
    Hd.ell(s * 3, L + 35.6, 36.5, 1.6, 1, 2.6, P.ridge);
    eye(Hd, s, L + 34, 37, glow(P.eye), 0x0a1a2a);
    if (P.horns === 'straight') path(Hd, [[s * 2.6, L + 36, 33, 1.3], [s * 3.2, L + 40, 32, 1.0], [s * 3.6, L + 44, 30.5, 0.65], [s * 3.8, L + 47, 29, 0.35]], P.horn); // upright (a dragon you play)
    else path(Hd, [[s * 2.6, L + 36, 33, 1.3], [s * 4.2, L + 39, 28, 1.0], [s * 5, L + 40, 22, 0.7], [s * 5, L + 39.5, 18, 0.4]], P.horn);
    if (P.crown) path(Hd, [[s * 3.8, L + 34, 31, 0.9], [s * 6, L + 35, 27, 0.6], [s * 7, L + 35, 24, 0.35]], P.horn);
    path(Hd, [[s * 4, L + 32, 32, 0.8], [s * 6.5, L + 31, 29, 0.45]], P.ridge); // the cheek spines
    const zf = frontZ(Hd, s, L + 32.5); if (zf != null) Hd.set(s, L + 32.5, zf, 0x24384a); // nostrils
  }
  if (P.specs) for (const s of [-1, 1]) { // Hejinmal's spectacles: a rim round each eye, an arm back, a bridge over the snout
    const y = L + 34, z = 37.5, x = sideX(Hd, s, y, z); if (x == null) continue;
    const fx = x + s, rim = 0x4a3a22;
    for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) if (dy || dz) Hd.set(fx, y + dy, z + dz, rim);
    Hd.line(fx, y + 1, z - 1, fx, y + 1, z - 5, rim);
    const ty = topY(Hd, 0, Math.floor(z + 1)); if (ty != null) Hd.line(fx, y + 1, z + 1, s, ty + 1, z + 1, rim);
  }
  if (P.crown) for (let z = 28; z <= 34; z += 2) { const y = topY(Hd, 0, z); if (y != null) { Hd.set(0, y + 1, z, P.horn); Hd.set(0, y + 2, z - 1, P.horn); } }
  const fang = (g, at) => { for (let z = 37; z <= 44; z++) for (const x of [-2, -1, 1, 2]) { const y = at(g, x, z); if (y != null && (z + x) % 2 === 0) g.set(x, y, z, 0xf2f6f8); } };
  fang(Hd, bottomY);
  const J = M.part('jaw', 'head', [0, L + 30.6, 33]);
  path(J, [[0, L + 30.2, 33, 2.6], [0, L + 29.6, 43, 1.9]], (x, y, z) => (y < L + 29.4 ? P.belly : hc(x, y, z)));
  fang(J, topY);
  // the legs: heavy, scaled, three black claws to each foot
  const legC = (x, y, z) => scale(P.base, x, y, z), claw = 0x1a2430;
  for (const id of LEGS) {
    const s = SIDE[id], front = id[0] === 'F', x = s * (bx - 3);
    const up = front ? [[x, L + 9, 12, 3.8], [s * (bx - 2), L - 1, 14, 3.1]] : [[x, L + 10, -14, 5], [s * (bx - 2), L + 1, -9, 4]];
    const lo = front ? [[s * (bx - 2), L - 1, 14, 3.1], [s * (bx - 2), 4, 13, 2.5], [s * (bx - 2), 2, 15, 2.2]] : [[s * (bx - 2), L + 1, -9, 3.3], [s * (bx - 2), 6, -17, 2.5], [s * (bx - 2), 2, -15, 2.3]];
    const [U, D] = leg(M, id, up, lo, legC, legC);
    void U;
    const fz = front ? 16 : -13, fx = s * (bx - 2);
    D.ell(fx, 1.5, fz, 2.8, 1.5, 3.2, shade(P.base, 0.85));
    for (const dx of [-1.5, 0, 1.5]) D.line(fx + dx, 1, fz + 2.6, fx + dx, 0, fz + 4.4, claw);
  }
  // the tail: long, swinging a little, spines along it and a fin at its end
  const Tl = M.part('tail', 'torso', [0, L + 11, -22]);
  const N = 26, pts = [];
  for (let i = 0; i <= N; i++) { const t = i / N; pts.push([Math.sin(t * 4) * 4 * t, L + 11 - t * 9 + Math.sin(t * Math.PI) * 3, -22 - t * 52, 6.5 - t * 5.6]); }
  path(Tl, pts, (x, y, z) => scale(P.base, x, y, z));
  for (let i = 2; i < N; i += 3) { const [x, y, z, r] = pts[i]; Tl.set(x, y + r + 1, z, P.ridge); Tl.set(x, y + r + 2, z - 0.5, P.ridge); }
  const e = pts[N]; Tl.ell(e[0], e[1], e[2] - 2, 3, 0.7, 3, P.ridge);
}

// A greater dragon (owner's request: the frost dragons' lord, a dragon you play who has become a Dragon Lord, and the
// Platinum Dragon Lord are grander than the rest): the same frost dragon, but a third bigger and heavier everywhere,
// with its wings half spread and raised over its back, the membrane scalloped between the fingers, a long arched neck,
// a heavy skull under a crown of three pairs of horns and a frill of spines at the jaw, armoured plates down the spine,
// thick legs with four claws to a foot, and a long tail ending in a spade. P.metal: scales with a metal's shine (the
// Platinum Dragon Lord). All of the shape is this game's own.
// a flat triangle of voxels (a wing's membrane), its far edge scalloped: sag 0..1 pulls the edge b→c in at its middle
function tri(g, a, b, c, col, sag = 0) {
  const lab = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), lac = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
  const nu = Math.ceil(lab * 2.2), nv = Math.ceil(lac * 2.2);
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu, v = j / nv, w = u + v; if (w > 1) continue;
    if (sag && w > 0.55 && w > 1 - sag * Math.sin(Math.PI * (w ? v / w : 0))) continue;
    g.set(a[0] + (b[0] - a[0]) * u + (c[0] - a[0]) * v, a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * v, a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v, typeof col === 'function' ? col(Math.round(a[0] + (b[0] - a[0]) * u + (c[0] - a[0]) * v), Math.round(a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * v), Math.round(a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v)) : col);
  }
}
function grandDragon(M, P) {
  const L = 22, bx = P.body[0] * 1.2, by = P.body[1] * 1.15, bz = P.body[2] * 1.15, cy = L + 14;
  const hi = P.metal ? 0.34 : 0.16, lo = P.metal ? 0.8 : 0.86;
  const scale = (c, x, y, z) => { const h = H(Math.floor(x / 2), Math.floor(y / 2), Math.floor(z / 2)); return h < 0.18 ? shade(c, lo) : h > (P.metal ? 0.8 : 0.86) ? tint(c, hi) : c; };
  const plates = (z) => ((Math.floor(z / 2) % 2 === 0) ? shade(P.belly, 0.88) : P.belly); // the belly's broad plates
  const coat = (x, y, z) => (y < cy - by * 0.42 ? plates(z) : scale(P.base, x, y, z));
  const T = M.part('torso', null, [0, L, 0]);
  T.ell(0, cy, -2, bx, by, bz, coat); // the barrel of the body
  T.ell(0, cy + 1, 15, bx * 0.94, by * 1.02, 10.5, coat); // a deep chest
  for (const s of [-1, 1]) {
    T.ell(s * bx * 0.68, cy + by * 0.32, 13, bx * 0.44, by * 0.58, 7.5, coat); // the shoulders
    T.ell(s * bx * 0.66, cy + by * 0.18, -16, bx * 0.47, by * 0.64, 9.5, coat); // the haunches
  }
  // the neck: thick at the chest, arched up and forward, pale plates down the throat
  const npts = [[0, cy + 4, 22, 8.4], [0, cy + 11, 29, 7.2], [0, cy + 19, 34, 6.2], [0, cy + 27, 37.5, 5.4], [0, cy + 33, 40.5, 4.9]];
  const neckZ = (y) => { const t = Math.max(0, Math.min(1, (y - (cy + 4)) / 29)); return 22 + t * 18.5; };
  path(T, npts, (x, y, z) => (z - neckZ(y) > 3.2 ? plates(y) : scale(P.base, x, y, z)));
  // armoured plates down the spine, tallest over the back, from the skull to the root of the tail
  // (the body's top is measured first: measured as it goes, each plate would stand on the last one)
  const ridge = [];
  for (let z = 40; z >= -27; z -= 3) ridge.push([z, topY(T, 0, z)]);
  for (const [z, y] of ridge) {
    if (y == null) continue;
    const n = z > 22 ? 3 : z > -20 ? 5 : 4;
    for (let k = 1; k <= n; k++) {
      const c = k === n ? tint(P.ridge, P.metal ? 0.45 : 0.28) : P.ridge;
      T.set(0, y + k, z - k * 0.6, c);
      if (k < n - 1) { T.set(0, y + k, z - k * 0.6 + 1, c); T.set(0, y + k, z - k * 0.6 - 1, c); }
    }
  }
  // the wings: raised over the back and half spread, three long fingers and the membrane between them, scalloped
  const mem = (x, y, z) => { const h = H(x, Math.floor(y / 2), Math.floor(z / 2)); return h < 0.16 ? shade(P.ridge, 0.85) : mix(P.ridge, P.base, P.metal ? 0.55 : 0.38); };
  const bone = (x, y, z) => scale(P.ridge, x, y, z);
  for (const s of [-1, 1]) {
    const J0 = [s * bx * 0.78, cy + by * 0.72, 10], J1 = [s * (bx + 8), cy + by + 13, 5], J2 = [s * (bx + 13), cy + by + 25, -3];
    const F = [[s * (bx + 27), cy + by + 31, -13], [s * (bx + 31), cy + by + 13, -24], [s * (bx + 23), cy + by - 2, -34], [s * (bx + 8), cy + by * 0.35, -38]];
    const back = [s * bx * 0.86, cy + by * 0.5, -22];
    path(T, [[...J0, 2.4], [...J1, 1.9]], bone);
    path(T, [[...J1, 1.9], [...J2, 1.5]], bone);
    for (let i = 0; i < 3; i++) path(T, [[...J2, 1.2], [...F[i], 0.45]], bone);
    tri(T, J2, F[0], F[1], mem, 0.18);
    tri(T, J2, F[1], F[2], mem, 0.18);
    tri(T, J2, F[2], F[3], mem, 0.14);
    tri(T, J2, F[3], J1, mem);
    tri(T, J1, F[3], J0, mem);
    tri(T, J0, F[3], back, mem, 0.1);
    T.ell(...J2, 1.9, 1.9, 1.9, P.horn); // the claw at the wrist
    path(T, [[J2[0], J2[1] + 1.5, J2[2] + 1, 0.9], [J2[0] + s * 0.5, J2[1] + 4.5, J2[2] + 3.5, 0.35]], P.horn);
  }
  // the head: a heavy skull, a long snout, a brow over each eye, three pairs of horns, a frill of spines at the jaw
  const hy = cy + 34, Hd = M.part('head', 'torso', [0, hy, 42]);
  const hc = (x, y, z) => scale(P.base, x, y, z);
  Hd.ell(0, hy + 3, 45, 6, 5.2, 6.8, hc);
  path(Hd, [[0, hy + 2.6, 48, 4.6], [0, hy + 1.6, 58, 3.3]], hc);
  for (const s of [-1, 1]) {
    Hd.ell(s * 3.7, hy + 6, 48.5, 2.1, 1.3, 3.4, P.ridge);
    eye(Hd, s, hy + 4, 50, glow(P.eye), 0x0a1a2a);
    path(Hd, [[s * 3, hy + 6.5, 45, 1.9], [s * 5, hy + 10.5, 39, 1.5], [s * 6.6, hy + 12.5, 32, 1.05], [s * 7.1, hy + 12, 26, 0.65], [s * 6.7, hy + 10.5, 21.5, 0.35]], P.horn); // the great horns, swept back
    path(Hd, [[s * 4.8, hy + 4, 43, 1.25], [s * 8.2, hy + 5, 39, 0.9], [s * 10.2, hy + 5.6, 35, 0.55], [s * 11.2, hy + 6.6, 32, 0.3]], P.horn); // the second pair, out to the sides
    path(Hd, [[s * 2.1, hy + 7.5, 48, 0.85], [s * 2.7, hy + 10.5, 46, 0.5], [s * 2.9, hy + 12, 45, 0.3]], P.horn); // the brow horns
    for (const [dy, dz] of [[1.5, -0.5], [-0.5, 0.5], [-2.5, 1]]) path(Hd, [[s * 4.9, hy + dy, 42 + dz, 0.9], [s * 8.2, hy + dy - 1.5, 38 + dz, 0.45]], P.ridge); // the frill
    const zf = frontZ(Hd, s, hy + 2); if (zf != null) Hd.set(s, hy + 2, zf, 0x24384a); // nostrils
  }
  for (let z = 38; z <= 47; z += 2) { const y = topY(Hd, 0, z); if (y != null) { Hd.set(0, y + 1, z, P.horn); Hd.set(0, y + 2, z - 1, P.horn); } } // a crest down the skull
  const fang = (g, at) => { for (let z = 49; z <= 58; z++) for (const x of [-2, -1, 1, 2]) { const y = at(g, x, z); if (y != null && (z + x) % 2 === 0) g.set(x, y, z, 0xf2f6f8); } };
  fang(Hd, bottomY);
  const J = M.part('jaw', 'head', [0, hy + 0.6, 44]);
  path(J, [[0, hy + 0.2, 44, 3.5], [0, hy - 0.6, 56, 2.6]], (x, y, z) => (y < hy - 0.8 ? P.belly : hc(x, y, z)));
  for (const z of [46, 49, 52]) path(J, [[0, hy - 2.5, z, 0.7], [0, hy - 5, z - 1.5, 0.3]], P.ridge); // spines under the chin
  fang(J, topY);
  // the legs: heavy, plated at the knee, four claws to a foot and one behind
  const legC = (x, y, z) => scale(P.base, x, y, z), claw = P.metal ? 0x3a3428 : 0x1a2430;
  for (const id of LEGS) {
    const s = SIDE[id], front = id[0] === 'F', x = s * (bx - 3.5), lx = s * (bx - 2.5);
    const up = front ? [[x, L + 11, 14, 5.2], [lx, L - 1, 16, 4.1]] : [[x, L + 12, -16, 6.6], [lx, L + 1, -10, 5]];
    const lo = front ? [[lx, L - 1, 16, 4.1], [lx, 5, 15, 3.3], [lx, 2, 17, 3]] : [[lx, L + 1, -10, 4.3], [lx, 7, -19, 3.3], [lx, 2, -17, 3]];
    const [U, D] = leg(M, id, up, lo, legC, legC);
    U.ell(lx, front ? L - 1 : L + 1, front ? 18.5 : -7.5, 2.6, 2.4, 1.6, P.ridge); // the knee plate
    const fz = front ? 18 : -14;
    D.ell(lx, 1.8, fz, 3.7, 1.8, 4.1, shade(P.base, 0.85));
    for (const dx of [-2.3, -0.8, 0.8, 2.3]) D.line(lx + dx, 1.2, fz + 3.3, lx + dx * 1.15, 0, fz + 6.2, claw);
    D.line(lx, 1.5, fz - 3.6, lx, 0, fz - 5.4, claw);
  }
  // the tail: long and heavy, plates along it, and a spade at its end
  const Tl = M.part('tail', 'torso', [0, L + 12, -26]);
  const N = 32, pts = [];
  for (let i = 0; i <= N; i++) { const t = i / N; pts.push([Math.sin(t * 3.5) * 5 * t, L + 12 - t * 10 + Math.sin(t * Math.PI) * 3, -26 - t * 64, 8 - t * 7]); }
  path(Tl, pts, (x, y, z) => scale(P.base, x, y, z));
  for (let i = 2; i < N; i += 3) { const [x, y, z, r] = pts[i]; for (let k = 1; k <= (i < N / 2 ? 3 : 2); k++) Tl.set(x, y + r + k, z - k * 0.5, k > 1 ? tint(P.ridge, 0.2) : P.ridge); }
  const e = pts[N];
  Tl.ell(e[0], e[1], e[2] - 3, 4.6, 0.8, 4.2, P.ridge);
  for (const s of [-1, 1]) path(Tl, [[e[0] + s * 3, e[1], e[2] - 1, 0.8], [e[0] + s * 6, e[1], e[2] + 2, 0.35]], P.ridge);
}

// a Skeletal Dragon: a dragon's bones raised by necromancy, the books' undead that no spell of the sixth tier or lower
// touches (Khajit raised two in E-Rantel's cemetery). Four legs, a long neck and tail of bare vertebrae, an open ribcage
// with the negative energy that moves it burning inside, wing-bones half spread with rags of membrane on them, and a
// horned skull with cold lights in its sockets. The colours and every proportion are this game's.
function skeletalDragon(M) {
  const L = 18, cy = L + 13, bone = 0xdcd4c0, boneD = 0xaaa08a, old = 0x8a826e, rag = 0x2c2832, horn = 0x4a443c;
  const eyeC = glow(0x9ab8ff), soul = glow(0x7a5aff), core = glow(0xc8b8ff);
  const boneC = (x, y, z) => { const h = H(x, y, z); return h < 0.2 ? boneD : h > 0.93 ? old : bone; };
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const T = M.part('torso', null, [0, L, 0]);
  // the spine: a chain of vertebrae from the root of the tail to the shoulders, each with a spine on top
  const spineY = (z) => cy + 8 + Math.sin(((z + 22) / 40) * Math.PI) * 1.5;
  path(T, [[0, spineY(-22), -22, 0.8], [0, spineY(0), 0, 0.8], [0, spineY(17), 17, 0.8]], boneC);
  for (let z = -22; z <= 17; z += 2) { const y = spineY(z); T.ell(0, y, z, 1.6, 1.3, 0.8, boneC); T.line(0, y + 1, z, 0, y + 3 + (z > -8 && z < 10 ? 1 : 0), z - 1, boneD); }
  // the ribs: arches down each side to a breastbone, with the dark power that moves it burning in the cage
  T.ell(0, cy, 2, 4.5, 5, 7, (x, y, z) => (H(x, y, z) < 0.45 ? soul : null));
  T.ell(0, cy, 2, 2, 2.4, 3, core);
  for (let z = -10; z <= 13; z += 3) for (let q = 0.2; q <= 2.85; q += 0.05) for (const s of [-1, 1]) {
    const rx = 10 - Math.abs(z - 2) * 0.16;
    T.set(s * Math.sin(q) * rx, cy + Math.cos(q) * 8.5, z - q * 0.6, (q * 10) % 3 < 1 ? boneD : bone);
  }
  path(T, [[0, cy - 8.5, -9, 1], [0, cy - 8, 13, 1.3]], boneC);
  // the pelvis and the shoulder blades
  T.ell(0, cy + 5, -19, 7, 4, 5, boneC).cut(-3, cy + 2, -22, 3, cy + 5, -16);
  for (const s of [-1, 1]) T.ell(s * 8.5, cy + 4, 12, 1.2, 5, 3.5, boneC);
  // the neck: a long S of vertebrae rising forward to the skull
  const HP = [0, L + 36, 37], neck = [];
  for (let i = 0; i <= 14; i++) { const t = i / 14; neck.push([0, spineY(17) + (HP[1] - spineY(17)) * Math.sin((t * Math.PI) / 2) - Math.sin(t * Math.PI) * 1.5, 17 + (HP[2] - 17) * t]); }
  path(T, neck.map((p) => [...p, 0.9]), boneC);
  neck.forEach(([x, y, z], i) => { T.ell(x, y, z, 1.9 - i * 0.05, 1.2, 0.8, boneC); if (i % 2 === 0) T.line(x, y + 1, z, x, y + 2.5, z - 1, boneD); });
  // the wings: arm-bones raised high, long finger-bones fanning back and down, rags of the old membrane between them
  for (const s of [-1, 1]) {
    const sh = [s * 9, cy + 5, 11], el = [s * 17, cy + 19, 8], wr = [s * 24, cy + 27, 0];
    path(T, [[...sh, 1.5], [...el, 1.2]], boneC); path(T, [[...el, 1.1], [...wr, 0.9]], boneC);
    T.ell(...el, 1.7, 1.7, 1.7, boneD); T.ell(...wr, 1.5, 1.5, 1.5, boneD);
    path(T, [[...wr, 0.7], [s * 25, cy + 31, 3, 0.3]], horn); // the claw at the wrist
    const tips = [[s * 39, cy + 17, -9], [s * 38, cy + 5, -19], [s * 31, cy - 3, -26], [s * 20, cy + 1, -28]];
    for (const tip of tips) { const mid = lerp(wr, tip, 0.55); path(T, [[...wr, 0.85], [mid[0], mid[1] + 1.5, mid[2], 0.6], [...tip, 0.3]], boneC); T.ell(...mid.map((v, k) => (k === 1 ? v + 1.5 : v)), 0.9, 0.9, 0.9, boneD); }
    for (let i = 0; i + 1 < tips.length; i++) for (let k = 2; k <= 19; k++) {
      const t = k / 20, a = lerp(wr, tips[i], t), b = lerp(wr, tips[i + 1], t), n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
      const sag = Math.sin(t * Math.PI) * 1.5;
      for (let j = 1; j < n; j++) { const p = lerp(a, b, j / n), h = H(Math.round(p[0]), Math.round(p[1] - sag), Math.round(p[2])); if (h < 0.12 + (1 - t) * 0.45) T.set(p[0], p[1] - sag * Math.sin((j / n) * Math.PI), p[2], h < 0.05 ? 0x3e3842 : rag); }
    }
  }
  // the skull: long and flat, with sockets lit from inside, horns swept back, every tooth bare
  const hy = L + 6, hz = 6; // the skull sits this far above and ahead of where a living frost dragon's would
  const Hd = M.part('head', 'torso', HP);
  Hd.ell(0, hy + 33, hz + 34, 5, 4.2, 5.6, boneC);
  path(Hd, [[0, hy + 32.4, hz + 37, 3.6], [0, hy + 31.6, hz + 47, 2.4]], boneC);
  for (const s of [-1, 1]) {
    Hd.ell(s * 3.2, hy + 35.6, hz + 37, 1.7, 1, 2.8, boneD);
    const x = sideX(Hd, s, hy + 34, hz + 37);
    if (x != null) { Hd.cut(x - (s > 0 ? 1 : 0), hy + 33, hz + 36, x + (s < 0 ? 1 : 0), hy + 35, hz + 38); Hd.set(x - 2 * s, hy + 34, hz + 37, eyeC).set(x - 2 * s, hy + 34, hz + 38, eyeC); }
    const xt = sideX(Hd, s, hy + 33, hz + 32); if (xt != null) Hd.cut(xt, hy + 32, hz + 31, xt, hy + 33, hz + 33); // the hole behind the eye
    path(Hd, [[s * 2.8, hy + 36, hz + 33, 1.5], [s * 4.6, hy + 39.5, hz + 28, 1.1], [s * 5.6, hy + 41, hz + 21, 0.8], [s * 5.6, hy + 40, hz + 15, 0.4]], (xx, y, z) => (z < hz + 24 ? horn : boneD));
    path(Hd, [[s * 4.2, hy + 32, hz + 32, 0.9], [s * 7, hy + 31, hz + 27, 0.5]], boneD);
    const zf = frontZ(Hd, s, hy + 32); if (zf != null) Hd.set(s, hy + 32, zf, 0x1a161c);
  }
  const teeth = (g, at, dy) => { for (let z = hz + 37; z <= hz + 47; z++) for (const x of [-2, -1, 1, 2]) { const y = at(g, x, z); if (y == null) continue; g.set(x, y, z, (x + z) & 1 ? 0xf2eee2 : 0x2a2428); if (z % 3 === 0 && Math.abs(x) === 2) g.set(x, y + dy, z, 0xf2eee2); } };
  teeth(Hd, bottomY, -1);
  const J = M.part('jaw', 'head', [0, hy + 30.6, hz + 33]);
  path(J, [[0, hy + 30.2, hz + 33, 2.4], [0, hy + 29.6, hz + 46, 1.7]], boneC);
  teeth(J, topY, 1);
  // the legs: long bones knobbed at the joints and bent out at the elbow like a lizard's, two bones in each forearm,
  // black claws on long bony toes
  for (const id of LEGS) {
    const s = SIDE[id], front = id[0] === 'F', x = s * 8, ex = s * 11.5, lx = s * 9.5;
    const up = front ? [[x, cy - 1, 13, 1.7], [ex, L + 3, 11, 1.1]] : [[x, cy + 2, -17, 2], [ex, L + 3, -11, 1.2]];
    const lo = front ? [[ex, L + 3, 11, 1.0], [lx, 3, 14, 0.9], [lx, 1.5, 15.5, 0.9]] : [[ex, L + 3, -11, 1.0], [lx, 6, -18, 0.9], [lx, 1.5, -16, 0.9]];
    const [U, D] = leg(M, id, up, lo, boneC, boneC);
    U.ell(...up[0].slice(0, 3), 2.4, 2.4, 2.4, boneD); U.ell(...up[1].slice(0, 3), 1.7, 1.7, 1.7, boneD);
    D.ell(...lo[1].slice(0, 3), 1.3, 1.3, 1.3, boneD);
    path(D, [[ex - s * 0.4, lo[0][1] - 1.5, lo[0][2] + 1, 0.5], [lx + s * 0.6, lo[1][1] + 1.5, lo[1][2] + 0.5, 0.45]], boneD);
    const fz = front ? 15.5 : -16;
    for (const dx of [-1.8, 0, 1.8]) { D.line(lx + dx * 0.6, 1.5, fz, lx + dx, 1, fz + 3, bone); D.line(lx + dx, 1, fz + 3, lx + dx, 0, fz + 4.6, 0x2a2622); }
    D.line(lx - s * 1.2, 1.5, fz - 0.5, lx - s * 2.2, 0.5, fz - 2.5, bone); // the dewclaw behind
  }
  // the tail: vertebrae getting smaller, each with its spine, and a spike of bone at the end
  const Tl = M.part('tail', 'torso', [0, spineY(-22), -23]);
  const N = 26, pts = [];
  for (let i = 0; i <= N; i++) { const t = i / N; pts.push([Math.sin(t * 4) * 4 * t, spineY(-22) - t * 13 + Math.sin(t * Math.PI) * 3, -23 - t * 50]); }
  path(Tl, pts.map((p, i) => [...p, Math.max(0.4, 0.8 - (i / N) * 0.4)]), boneC);
  pts.forEach(([x, y, z], i) => { const r = Math.max(0.5, 1.5 - (i / N) * 1.1); Tl.ell(x, y, z, r, r * 0.85, 0.7, boneC); if (i % 2 === 0 && i < N - 2) Tl.line(x, y + r, z, x, y + r + 1.5, z - 0.5, boneD); });
  const e = pts[N]; path(Tl, [[...e, 0.6], [e[0], e[1] - 0.5, e[2] - 4, 0.15]], horn);
}

// ------------------------------------------------------------------------------------------ a magical beast you play
// A magical beast (data/races.js magical_beast): an animal in which mana has pooled over a long life. The kind is the
// books' (the Wise King of the Forest is one), but she is the only one of her shape, so this body is this game's own:
// long and heavy on cat's paws, a fox's long head, fur lit along the spine, the back and the face by the mana in it,
// and a choice of horns, ears, mane and tail. Armour made into barding lies over its back.
const MB = { fur: 0x9a7a52, mark: 0x5ad8ff, eye: 0x8af0ff };
function magicalBeast(M, P) {
  const L = 19, mk = glow(P.mark), mkSoft = glow(mix(P.mark, 0xffffff, 0.35));
  const fur = (x, y, z) => grain(y > L + 16 ? P.back : y < L + 5 && Math.abs(x) < 5 ? P.belly : P.fur, x, y, z, 0.14);
  const T = M.part('torso', null, [0, L, 0]);
  T.ell(0, L + 10.5, 10, 8.8, 10.2, 9, fur); // chest, with a hump of muscle over the shoulders
  T.ell(0, L + 17, 9, 6, 3.5, 6, fur);
  T.ell(0, L + 10, -2, 8.2, 8.6, 11, fur); // barrel
  T.ell(0, L + 11, -14, 8.4, 9, 7.2, fur); // haunches
  // the mana in it: a lit line down the spine, and stripes from it down the flanks like a great cat's
  const stripe = (x, y, z) => Math.abs((((z + (L + 19 - y) * 0.55 + Math.abs(x) * 0.25) % 7) + 7) % 7 - 3.5) < 0.55;
  T.paint((x, y, z) => z > -19 && z < 14 && y > L + 6 && ((Math.abs(x) < 0.6 && y > L + 18) || (stripe(x, y, z) && H(x >> 1, y >> 1, z) > 0.15)), mk);
  if (P.bard) { // barding: armour cut and laced to lie over the back and flanks, trimmed at its edges
    T.ell(0, L + 10.4, -1.5, 8.7, 9.6, 13.2, (x, y, z) => (y < L + 7 ? null : y < L + 8.5 || Math.abs(z + 1.5) > 12 ? P.bard.trim : grain(P.bard.body, x, y, z, 0.08)));
    for (const s of [-1, 1]) T.line(s * 8.6, L + 7, 6, s * 8.2, L + 4, 9, P.bard.trim); // a strap round the chest
  }
  // the neck, and the ruff or mane over it
  path(T, [[0, L + 14, 15, 6], [0, L + 19, 21, 5.2], [0, L + 22, 24, 4.6]], fur);
  const shag = (x, y, z) => (H(x, y, z) < 0.12 ? null : grain(mix(P.fur, P.belly, 0.4), x, y, z, 0.3));
  if (P.mane !== 'none') T.ell(0, L + 16, 16, P.mane === 'long' ? 10.5 : 9.5, P.mane === 'long' ? 11 : 10, P.mane === 'long' ? 7.5 : 6, shag);
  if (P.mane === 'long') path(T, [[0, L + 24, 22, 3], [0, L + 22, 15, 3.6], [0, L + 20, 6, 3]], shag); // down the crest of the neck
  // the head: a broad skull, fluffed cheeks, a fox's long muzzle
  const face = (x, y, z) => grain(y < L + 22.5 || (Math.abs(x) >= 2 && y < L + 24 && z > 30) ? P.belly : y > L + 27 ? P.back : P.fur, x, y, z, 0.1);
  const Hd = M.part('head', 'torso', [0, L + 22, 24]);
  Hd.ell(0, L + 25, 27, 5.5, 5, 5.5, face);
  for (const s of [-1, 1]) Hd.ell(s * 3.8, L + 23.5, 28.5, 2.8, 2.6, 3, (x, y, z) => grain(P.belly, x, y, z, 0.2));
  path(Hd, [[0, L + 23.5, 30, 3], [0, L + 23, 36, 2.1]], face);
  Hd.ell(0, L + 23.4, 37.6, 1.1, 0.9, 0.8, 0x141214);
  Hd.paint((x, y, z) => y <= L + 21.5 && z >= 31 && Math.abs(x) <= 1, 0x5a2228);
  Hd.line(-2, L + 27, 31, 2, L + 27, 31, shade(P.back, 0.85)); // brow
  for (const s of [-1, 1]) eye(Hd, s, L + 26, 31, glow(P.eye), 0x101018, shade(P.back, 0.8));
  // the mana on its face: a mark on the brow and a line from each eye down the muzzle
  for (const [x, y] of [[0, L + 28], [0, L + 29], [-1, L + 28], [1, L + 28]]) { const z = frontZ(Hd, x, y); if (z != null) Hd.set(x, y, z, mkSoft); }
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const y = Math.round(L + 24.5 - k * 0.5), z = Math.round(31.5 + k * 1.2), x = sideX(Hd, s, y, z); if (x != null) Hd.set(x, y, z, mk); }
  // ears
  for (const s of [-1, 1]) {
    if (P.ears === 'round') { Hd.ell(s * 4.4, L + 29.5, 25, 2.1, 2.1, 1, P.back); Hd.ell(s * 4.4, L + 29.4, 25.8, 1.2, 1.2, 0.4, shade(P.belly, 0.85)); continue; }
    path(Hd, [[s * 3.2, L + 29, 25.5, 1.6], [s * 3.8, L + 33, 25, 1.0], [s * 4.1, L + 36, 24.6, 0.4]], P.back);
    Hd.line(s * 3.2, L + 29.5, 26.7, s * 3.8, L + 33.5, 26, shade(P.belly, 0.85));
    if (P.ears === 'tufted') Hd.line(s * 4.1, L + 36, 24.6, s * 4.7, L + 39.5, 24.1, shade(P.back, 0.55));
  }
  // horns
  if (P.horns === 'antlers') for (const s of [-1, 1]) {
    const ant = (x, y, z) => grain(0xd8c8a8, x, y, z, 0.15);
    path(Hd, [[s * 2.6, L + 29, 27, 0.9], [s * 4.5, L + 33, 25, 0.75], [s * 6, L + 37, 22, 0.6], [s * 6.5, L + 40, 19.5, 0.45]], ant);
    path(Hd, [[s * 4.5, L + 33, 25, 0.6], [s * 4.6, L + 36.5, 27.5, 0.4]], ant);
    path(Hd, [[s * 6, L + 37, 22, 0.5], [s * 8, L + 39, 23, 0.35]], ant);
  } else if (P.horns === 'crystal') {
    path(Hd, [[0, L + 28.5, 30, 1.3], [0, L + 32, 31.5, 0.9], [0, L + 35, 32, 0.4]], (x, y, z) => (H(x, y, z) < 0.3 ? mk : mkSoft));
  } else if (P.horns === 'ram') for (const s of [-1, 1]) {
    path(Hd, [[s * 3, L + 28.5, 27, 1.2], [s * 5.5, L + 29.5, 24, 1.1], [s * 7, L + 27, 22.5, 1.0], [s * 7, L + 24, 24.5, 0.8], [s * 6, L + 23, 27, 0.6]], (x, y, z) => (Math.floor(y + z) % 2 ? 0x8a7a5a : 0x6e6046));
  }
  // the jaw, to bite with
  const J = M.part('jaw', 'head', [0, L + 21.5, 29]);
  path(J, [[0, L + 21.6, 29.5, 1.8], [0, L + 21.6, 35, 1.3]], (x, y, z) => grain(P.belly, x, y, z, 0.1));
  J.box(0, L + 22.4, 31, 0, L + 22.4, 34, 0xb04450);
  for (const s of [-1, 1]) J.set(s * 1.5, L + 23, 35, 0xf4f0e4).set(s * 1.5, L + 22.5, 35.5, 0xf4f0e4);
  // legs: heavy, on wide cat's paws with dark claws, a ring of light above each paw
  const legC = (x, y, z) => (y >= 5 && y <= 6 ? mk : grain(y < L - 5 ? P.leg : y > L + 2 ? P.fur : mix(P.fur, P.leg, 0.5), x, y, z, 0.12));
  for (const id of LEGS) {
    const s = SIDE[id];
    if (id[0] === 'F') {
      const x = s * 5;
      const [, D] = leg(M, id, [[x, L + 6, 12, 3.3], [x, L - 3, 13, 2.6], [x, 10, 13, 2.2]], [[x, 10, 13, 2.2], [x, 4, 13.5, 1.9], [x, 2, 14, 1.9]], legC, legC);
      D.ell(x, 1.3, 15, 2.4, 1.3, 2.8, P.leg); for (const dx of [-1, 0, 1]) D.line(x + dx, 1, 17.4, x + dx, 0, 18.6, 0x1e1a18);
    } else {
      const x = s * 5.2;
      const [U, D] = leg(M, id, [[x, L + 9, -14, 4], [x, 16, -11, 3], [x, 8, -16.5, 2]], [[x, 8, -16.5, 2], [x, 3, -15.5, 1.8], [x, 2, -14.8, 1.8]], legC, legC);
      U.ell(x, L + 4, -13, 3.6, 6.5, 5, fur);
      D.ell(x, 1.3, -13.5, 2.3, 1.3, 2.6, P.leg); for (const dx of [-1, 0, 1]) D.line(x + dx, 1, -11.2, x + dx, 0, -10.2, 0x1e1a18);
    }
  }
  // the tail: a great plume with a pale tip, two of them, or scaled with a spiked club at the end
  const Tl = M.part('tail', 'torso', [0, L + 13, -20]);
  const plume = (dx) => {
    const N = 18, pts = [];
    for (let i = 0; i <= N; i++) { const t = i / N; pts.push([dx * t, L + 13 + Math.sin(t * Math.PI) * 7 - t * 2, -20 - t * 22, 1.8 + Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.85) * 3.2]); }
    path(Tl, pts, (x, y, z) => (z < -37 ? grain(P.belly, x, y, z, 0.15) : grain(y > L + 18 ? P.back : P.fur, x, y, z, 0.25)));
    for (let i = 4; i < N - 2; i += 3) { const [x, y, z, r] = pts[i]; Tl.set(x, y + r + 0.5, z, mk); }
  };
  if (P.tail === 'twin') { plume(-4); plume(4); }
  else if (P.tail === 'club') {
    const N = 22, pts = [];
    for (let i = 0; i <= N; i++) { const t = i / N; pts.push([0, L + 13 - t * 4 + Math.sin(t * Math.PI) * 4, -20 - t * 26, 2.6 - t * 1.2]); }
    path(Tl, pts, (x, y, z) => ((Math.floor(-z / 1.5) + (x > 0 ? 1 : 0)) & 1 ? shade(P.back, 0.85) : P.back));
    const e = pts[N]; Tl.ell(e[0], e[1], e[2] - 2, 3.2, 2.6, 3.6, (x, y, z) => grain(shade(P.back, 0.7), x, y, z, 0.2));
    for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0.7, 0.7, -0.4], [-0.7, 0.7, -0.4], [0, 0.4, -1]]) Tl.line(e[0] + dx * 3, e[1] + dy * 2.6, e[2] - 2 + dz * 3.6, e[0] + dx * 5, e[1] + dy * 4.4, e[2] - 2 + dz * 6, 0xd8d0c0);
    Tl.set(e[0], e[1] + 2.7, e[2] - 2, mk);
  } else plume(0);
}

// Grandfather Underhouse (data/shieldlegends.js), this game's own: a tortoise as big as a hill, a very old face, grass
// and a garden path on the shell, and on the top of it a small stone house with a thatched roof, no front wall, the
// lamp lit, and smoke coming out of the chimney
function houseTortoise(M) {
  const L = 9, SK = 0x7c8058, SKD = 0x565a3c, SKL = 0xa4a67c, HO = [0x9a7a3a, 0x80642c, 0x6a5224, 0xb08e48], MO = 0x587a2c, MOL = 0x82a842, MOD = 0x3e5a20, lamp = glow(0xffc860), lampL = glow(0xfff0b8);
  const skin = (x, y, z) => { const h = H(x >> 1, y >> 1, z >> 1); return grain(h < 0.18 ? SKD : h > 0.84 ? SKL : SK, x, y, z, 0.16); };
  const T = M.part('torso', null, [0, L, 0]);
  T.ell(0, L + 4, 0, 17, 5, 21, (x, y, z) => (y < L + 3 ? grain(0xb8a878, x, y, z) : skin(x, y, z))); // the underside
  // the shell: a dome of plates, each with its rings; a lip that turns out all the way round; moss over the top
  const A = 23, B = 21, D = 27, y0 = L + 5, seats = [];
  for (const [z, xs] of [[0, [0]], [14, [0]], [-14, [0]], [7, [-14, 14]], [-8, [-14, 14]], [20, [-11, 11]], [-21, [-10, 10]]]) for (const x of xs) seats.push([x, z]);
  for (let x = -A - 2; x <= A + 2; x++) for (let z = -D - 2; z <= D + 2; z++) {
    const q = (x / A) ** 2 + (z / D) ** 2, rim = (x / (A + 2.4)) ** 2 + (z / (D + 2.4)) ** 2;
    if (q < 1) {
      const top = Math.round(Math.sqrt(1 - q) * B), near = seats.map(([a, b]) => Math.hypot(x - a, (z - b) * 1.05)).sort((a, b) => a - b), gap = near[1] - near[0], r = near[0];
      const green = 0.92 - q * 0.75 + Math.sin(x * 0.4 + z * 0.23) * 0.13 + H(x, z, 3) * 0.25;
      for (let y = Math.max(-1, top - 3); y <= top; y++) {
        const plate = gap < 1.5 ? 0x3c3016 : Math.floor(r) % 4 === 0 ? HO[2] : HO[H(x >> 2, y, z >> 2) < 0.3 ? 3 : r < 4 ? 0 : 1];
        T.set(x, y0 + y, z, y === top && green > 0.62 ? (H(x, y, z) < 0.24 ? MOL : H(z, y, x) < 0.24 ? MOD : MO) : plate);
      }
      if (top > 4 && green > 0.9 && H(x, z, 11) < 0.2) T.set(x, y0 + top + 1, z, H(x, z, 12) < 0.4 ? MOL : MO); // a longer blade
      if (green > 0.8 && H(x, z, 17) < 0.025) T.set(x, y0 + top + 1, z, MO).set(x, y0 + top + 2, z, [0xfffdf0, 0xf0c838, 0xe87898][(x + z + 90) % 3]); // a flower
    } else if (rim < 1) { const n = Math.floor((Math.atan2(z, x) + Math.PI) * 5); T.box(x, y0 - 1, z, x, y0 + 1, z, (a, y) => (y === y0 + 1 ? (n % 2 ? HO[0] : HO[3]) : n % 2 ? HO[2] : HO[1])); }
  }
  const ground = (x, z) => { const q = (x / A) ** 2 + (z / D) ** 2; return q < 1 ? y0 + Math.round(Math.sqrt(1 - q) * B) : y0; };
  // the path: flat stones, up the front to the doorstep, and a row of beans on either side
  for (let z = 25; z >= 8; z -= 3) { const x = Math.round(Math.sin(z * 0.35) * 2), y = ground(x, z) + 1; for (let a = -2; a <= 2; a++) for (let b = 0; b < 2; b++) if (Math.abs(a) + b < 3) T.set(x + a, ground(x + a, z - b) + 1, z - b, a % 2 ? 0xa8a290 : 0xc0baa6); if (z < 23) for (const s of [-1, 1]) { const bx = x + s * 5, by = ground(bx, z) + 1; T.box(bx, by, z, bx, by + 5, z, 0x9a7a4a); T.set(bx + 1, by + 2, z, MOL).set(bx - 1, by + 3, z, MO).set(bx, by + 4, z + 1, MOL).set(bx, by + 2, z - 1, 0xd8402c).set(bx + 1, by + 4, z, 0xd8402c); } }
  // the house, standing on the top of him (floor at h)
  const h = y0 + B - 2, ST = [0xb8ae9a, 0xa89c86, 0xc6bca6, 0x988c78], WO = 0x7a5430, WOD = 0x5a3a20, hw = 9, hd = 7, hz = -1;
  const stone = (x, y, z) => ((y - h) % 3 === 0 && H(x, y, z) < 0.5 ? 0x857a68 : ST[Math.floor(H(x >> 1, (y - h) / 3 | 0, z >> 1) * 4)]);
  T.box(-hw - 1, h - 3, hz - hd - 1, hw + 1, h, hz + hd + 1, stone); // what it stands on
  T.box(-hw + 1, h, hz - hd + 1, hw - 1, h, hz + hd, (x) => (x % 3 ? 0x9a6832 : 0x7c4f26)); // the floorboards
  T.box(-hw, h + 1, hz - hd, hw, h + 12, hz - hd, stone); // the back wall and the two sides (the front came off in the great wind)
  for (const s of [-1, 1]) { T.box(s * hw, h + 1, hz - hd, s * hw, h + 12, hz + hd, stone); T.box(s * hw, h + 1, hz + hd, s * hw, h + 12, hz + hd, WO); T.box(s * hw, h + 5, hz - 2, s * hw, h + 9, hz + 2, lamp); T.box(s * (hw + 1), h + 4, hz - 3, s * (hw + 1), h + 4, hz + 3, WO); T.box(s * hw, h + 5, hz, s * hw, h + 9, hz, WOD); }
  T.box(-hw, h + 12, hz + hd, hw, h + 13, hz + hd, WO);
  // inside: a table with the lamp on it, two stools, a dresser with the good cups, a bed with a patched quilt
  T.box(-3, h + 4, hz - 1, 2, h + 4, hz + 3, 0x9a6832); for (const [x, z] of [[-3, -1], [2, -1], [-3, 3], [2, 3]]) T.box(x, h + 1, hz + z, x, h + 3, hz + z, WOD);
  T.box(-1, h + 5, hz + 1, 0, h + 5, hz + 1, 0xb08a3a).box(-1, h + 6, hz + 1, 0, h + 7, hz + 2, lampL).box(-1, h + 8, hz + 1, 0, h + 8, hz + 1, 0xb08a3a);
  T.box(-6, h + 1, hz + 2, -5, h + 2, hz + 3, WO).box(4, h + 1, hz + 4, 5, h + 2, hz + 5, WO);
  T.box(-8, h + 1, hz - 6, -4, h + 9, hz - 5, WOD); for (const y of [3, 6]) for (let x = -7; x <= -5; x += 2) T.set(x, h + y, hz - 4, 0xf0ece0).set(x, h + y + 1, hz - 4, 0x5a90c0);
  T.box(4, h + 1, hz - 6, 8, h + 3, hz + 1, (x, y, z) => (y < h + 3 ? WO : (x + z + 40) % 2 ? 0xc8443a : 0xf0e0c0)); T.box(4, h + 4, hz - 6, 8, h + 4, hz - 5, 0xfffdf4);
  T.box(-hw + 1, h + 1, hz - hd + 1, hw - 1, h + 11, hz - hd + 1, (x, y) => (Math.hypot(x, (y - h - 6)) < 6 ? 0xe0a860 : 0xb89468)); // the lamplight on the back wall
  // the thatch, and a stone chimney
  for (let x = -hw - 3; x <= hw + 3; x++) { const y = h + 21 - Math.abs(x) * 0.78; for (let z = hz - hd - 2; z <= hz + hd + 3; z++) for (let k = 0; k < 3; k++) { const yy = Math.round(y) - k; if (yy >= h + 11) T.set(x, yy, z, x === 0 && k === 0 ? 0x8a6a2c : H(x, yy, z) < 0.24 ? 0x9a7a34 : H(z, x, yy) < 0.3 ? 0xe0c070 : 0xc8a24c); } }
  for (let x = -hw + 1; x < hw; x++) { const y = h + 21 - Math.abs(x) * 0.78 - 3; for (let yy = h + 13; yy <= y; yy++) T.set(x, yy, hz - hd, stone(x, yy, 0)); }
  T.box(4, h + 14, hz - 5, 7, h + 26, hz - 2, stone).box(3, h + 26, hz - 6, 8, h + 27, hz - 1, 0x988c78).box(5, h + 28, hz - 4, 6, h + 29, hz - 3, 0xa8583a);
  for (let k = 0; k < 7; k++) { const x = 5.5 + Math.sin(k * 0.9) * 1.6 + k * 0.5, y = h + 32 + k * 3.4, z = hz - 3.5 - k * 0.5, r = 1.3 + k * 0.32; T.ell(x, y, z, r, r * 0.8, r, (a, b, c) => (H(a, b, c) < 0.3 + k * 0.05 ? null : H(c, a, b) < 0.4 ? 0xf0eee8 : 0xdcdad4)); } // the smoke
  // washing, on a line from the chimney corner to a post
  T.box(-15, ground(-15, -3), -3, -15, ground(-15, -3) + 13, -3, WO); { const y1 = ground(-15, -3) + 12; for (let k = 0; k <= 12; k++) { const t = k / 12, x = -15 + t * 6; T.set(Math.round(x), Math.round(y1 + (h + 10 - y1) * t - Math.sin(t * Math.PI) * 1.4), -3, 0xf4f0e4); } T.box(-14, y1 - 5, -3, -12, y1 - 1, -3, 0xf8f8f8).box(-11, y1 - 4, -3, -10, y1, -3, 0xd86a58); }

  // the neck and the head: folds, a beak, an eye with a heavy lid, a white tuft on the chin
  const N = M.part('head', 'torso', [0, L + 5, 23]);
  path(N, [[0, L + 4, 20, 6.4], [0, L + 6, 27, 5.6], [0, L + 9, 33, 5]], skin);
  for (let k = 0; k < 6; k++) ring(N, [0, L + 4, 21], [0, L + 9, 33], k / 6, 6.4 - k * 0.24, SKD);
  N.ell(0, L + 12, 38, 6.6, 6, 7.4, skin); N.ell(0, L + 11.4, 44, 4.8, 4, 3.4, (x, y, z) => grain(SKL, x, y, z));
  N.box(-2, L + 9, 46, 2, L + 11, 48, 0x6a5a34).box(-1, L + 8, 47, 1, L + 8, 48, 0x5a4a28).set(-2, L + 13, 47, SKD).set(2, L + 13, 47, SKD); // the beak
  for (const s of [-1, 1]) {
    eye(N, s, L + 14, 40, 0xf0c050, 0x18100a, SKD); const xe = sideX(N, s, L + 14, 40) ?? s * 6;
    N.box(xe, L + 15, 39, xe, L + 15, 42, SKD).box(xe + s, L + 16, 38, xe + s, L + 16, 42, 0xe8e4d8).set(xe, L + 13, 41, 0xf0c050).set(xe, L + 13, 40, 0xf0c050).set(xe, L + 12, 40, SKD).set(xe, L + 12, 41, SKD); // the lids, and white brows
    for (let k = 0; k < 5; k++) N.set(s * (5 - (k >> 1)), L + 16 + (k % 2), 34 + k, SKD);
  }
  const J = M.part('jaw', 'head', [0, L + 8.4, 38]);
  J.ell(0, L + 7.6, 41, 4.6, 2, 5.4, skin); J.box(-2, L + 8, 45, 2, L + 8, 47, 0x5a4a28);
  for (let x = -2; x <= 2; x++) J.box(x, L + 6 - (3 - Math.abs(x)) * 2, 43, x, L + 6, 44, (a, y) => (y % 2 ? 0xf0ece0 : 0xdcd8cc));
  // four legs like tree stumps, with old grey nails
  for (const id of LEGS) {
    const s = SIDE[id], f = id[0] === 'F', x = s * 15, z = f ? 16 : -16;
    const [U, Dn] = leg(M, id, [[x, L + 4, z, 6.4], [x + s * 1.4, 6, z + (f ? 1.4 : -1), 5.4]], [[x + s * 1.4, 6, z + (f ? 1.4 : -1), 5.4], [x + s * 1.6, 3, z + (f ? 1.8 : -1), 5.2]], skin, skin);
    for (let y = 0; y <= 2; y++) Dn.disc(x + s * 1.6, z + (f ? 1.8 : -1), 5.6, y, y, skin);
    for (const dx of [-4, -2, 0, 2, 4]) { const xx = Math.round(x + s * 1.6 + dx), zf = frontZ(Dn, xx, 0); if (zf != null) Dn.box(xx, 0, zf, xx, 1, zf + 1, 0xc8bea0); }
    for (let k = 0; k < 14; k++) { const a = H(k, id.charCodeAt(0), id.charCodeAt(1)) * Math.PI * 2, y = 3 + H(k, 5, 7) * 8; U.set(x + s + Math.cos(a) * 6, y + 3, z + Math.sin(a) * 6, SKD); }
  }
  path(M.part('tail', 'torso', [0, L + 4, -25]), [[0, L + 4, -24, 3], [0, L + 1, -29, 2], [0, L - 1, -32, 1]], skin);
}

// ------------------------------------------------------------------------------------------ building
const SPECIES = {
  // (Olasird'arc, variant 0, is drawn as a greater dragon: grandDragon)
  frost_dragon: { k: 1.6, variants: DRAGON.length, build: (M, v) => (v === 0 ? grandDragon : frostDragon)(M, DRAGON[v]) },
  skeletal_dragon: { k: 2.2, variants: 1, build: (M) => skeletalDragon(M) },
  platinum_dragon: { k: 3.1, variants: 1, build: (M) => grandDragon(M, PLATINUM) },
  sebas_dragon: { k: 2.9, variants: 1, build: (M) => grandDragon(M, SEBAS) }, // Sebas's dragon form (this game's own look) // the Platinum Dragon Lord (data/monsters.js tsaindorcus): the greatest of them
  wolf: { k: 1, variants: WOLF.length, build: (M, v) => canine(M, WOLF[v], false) },
  dire_wolf: { k: 1.4, variants: DIRE.length, build: (M, v) => canine(M, DIRE[v], true) },
  hell_hound: { k: 1.3, variants: HELL.length, build: (M, v) => canine(M, HELL[v], true) },
  purgatory_hound: { k: 1.5, variants: 1, build: (M) => gaolHound(M) },
  boar: { k: 1.05, variants: BOAR.length, build: (M, v) => boar(M, BOAR[v]) },
  forest_bear: { k: 1.5, variants: BEAR.length, build: (M, v) => bear(M, BEAR[v]) },
  star_beast: { k: 1.45, variants: 1, build: (M) => bear(M, STAR_BEAR) },
  spirit_stag: { k: 1.35, variants: 1, build: (M) => spiritStag(M) },
  house_tortoise: { heavy: true, k: 2.3, variants: 1, build: (M) => houseTortoise(M) }, // (data/shieldlegends.js)
  horse: { k: 1.25, variants: HORSE.length, seeded: HORSE_SEEDED, build: (M, v) => horse(M, HORSE[v], HORSE[v].cloth ?? [0x8a2a24, 0x2a4a8a, 0x2a5a3a, 0x6a2a6a][v]) },
  hamster: { k: 2, variants: 1, build: (M) => hamster(M) },
  soul_eater: { k: 1.4, variants: 1, build: (M) => soulEater(M) },
  roach: { k: 0.75, variants: 1, build: (M) => roach(M) },
  roach_king: { k: 1.05, variants: 1, build: (M) => roachKing(M) },
  ...TEN_BEASTS, // (Sukuna's dogs, and what else comes up out of his shadow)
};
export const BEASTS = Object.keys(SPECIES);
const seedOf = (sd) => (typeof sd === 'number' ? Math.floor(Math.abs(sd) * 9973) : [...String(sd ?? '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7) >>> 0);

// The meshed parts (cached), and a few measurements for the rig.
function beastData(type, v) {
  const sp = SPECIES[type];
  return measured('b:' + type + ':' + v, (M) => sp.build(M, v));
}
function measured(key, build) {
  return cachedGeo(key + (BEAST_OPTS.merge ? ':m' : ''), () => {
    const M = new VX.Model(S);
    build(M);
    let top = 0, half = 0, cy = 0, n = 0, len = 0;
    for (const name of M.order) M.parts[name].grid.each((x, y, z) => { if (y > top) top = y; if (Math.abs(z) > len) len = Math.abs(z); if (name === 'torso') { if (Math.abs(x) > half) half = Math.abs(x); cy += y; n++; } });
    return { ...meshModel(M), top: top + 1, half: half + 1, cy: n ? cy / n : 0, len };
  });
}

// type, { seed, variant, scale } → { body, rig, height, shadow } (the caller adds the shadow and material bits)
export function buildBeast(type, o, mat) {
  const sp = SPECIES[type];
  if (!sp) return null;
  const pick = o.variant ?? o.look?.variant;
  const v = pick != null ? pick % sp.variants : seedOf(o.seed) % (sp.seeded || sp.variants);
  const B = rigBeast(beastData(type, v), sp.k * (o.scale || 1), mat);
  if (type === 'horse' && ['flame', 'aurora', 'wind'].includes(HORSE[v].hair)) B.rig.flows = true; // (its tail streams already)
  if (sp.heavy) Object.assign(B.rig, { heavy: true, unit: S }); // (render/models.js settleHeavy)
  return B;
}
// A frost dragon in the colours a look gives it (a dragon you play, data/races.js frost_dragon): look.skin the scales,
// look.feature the underside, look.eyes, look.horns (null: swept back; 'crown': a second pair and a crest; 'straight').
export function dragonPalette(look = {}) {
  const base = look.skin ?? DRAGON[1].base;
  return { base, belly: look.feature ?? DRAGON[1].belly, ridge: look.ridgeCol ?? mix(shade(base, 0.62), 0x3a4a6a, 0.25), horn: look.hornCol ?? tint(mix(base, 0xd8d0c0, 0.6), 0.3), eye: look.eyes ?? DRAGON[1].eye, body: [10, 9.2, 21], crown: look.horns === 'crown', horns: look.horns, ...(look.grand ? { grand: true } : {}) };
}
// look.grand: one who has become a Dragon Lord (game/entities.js lookForChar) is drawn as a greater dragon
export const dragonData = (look) => { const P = dragonPalette(look); return measured('d:' + JSON.stringify(P), (M) => (P.grand ? grandDragon : frostDragon)(M, P)); };
export function buildDragon(look, o, mat) { return rigBeast(dragonData(look), SPECIES.frost_dragon.k * (o.scale || 1), mat); }
// A magical beast in the colours and shape a look gives it: look.skin the fur, look.feature the mana markings,
// look.eyes, look.horns, look.ears, look.mane, look.tailShape; look.barding { body, trim } when it wears armour.
export function magicalBeastPalette(look = {}) {
  const f = look.skin ?? MB.fur;
  return { fur: f, back: shade(f, 0.78), belly: mix(tint(f, 0.5), 0xf0e8d8, 0.4), leg: shade(f, 0.9), mark: look.feature ?? MB.mark, eye: look.eyes ?? MB.eye,
    horns: look.horns ?? null, ears: look.ears ?? null, mane: look.mane ?? null, tail: look.tailShape ?? null, bard: look.barding ?? null };
}
const MB_K = 1.9;
export const magicalBeastData = (look) => { const P = magicalBeastPalette(look); return measured('mb:' + JSON.stringify(P), (M) => magicalBeast(M, P)); };
export function buildMagicalBeast(look, o, mat) { return rigBeast(magicalBeastData(look), MB_K * (o.scale || 1), mat); }
// the body of a race you play that is drawn as a beast (data/races.js beast), by race
export const beastRaceData = (look) => (look.race === 'magical_beast' ? magicalBeastData(look) : dragonData(look));
export const buildBeastRace = (look, o, mat) => (look.race === 'magical_beast' ? buildMagicalBeast : buildDragon)(look, o, mat);
function rigBeast(d, k, mat) {
  const { root, joints } = assemble(d, mat);
  const body = new THREE.Group(); body.add(root); body.scale.setScalar(k);
  const rig = {
    body, torso: joints.torso, head: joints.head, jaw: joints.jaw || null, tail: joints.tail || null,
    legs: LEGS.map((id) => joints['leg' + id]), shins: LEGS.map((id) => joints['shin' + id]),
    kind: 'quad', lieY: d.half * S * k, lieX: d.cy * S * k, legH: (joints.torso?.parent?.position.y || 0) * k,
  };
  if (joints.legFL2) { rig.legs2 = LEGS.map((id) => joints[`leg${id}2`]); rig.shins2 = LEGS.map((id) => joints[`shin${id}2`]); } // (a Sleipnir's other four)
  if (joints.wingL) { d = { ...d, half: 13 }; rig.lieY = d.half * S * k; rig.wings = [[joints.wingL, joints.tipL, -1], [joints.wingR, joints.tipR, 1]]; for (const [a, b, s] of rig.wings) { a.rotation.set(0, s * 0.35, s * 1.05); b.rotation.set(0, s * 0.2, s * 0.35); } } // (a winged horse's, held up; measured without them)
  return { body, rig, height: d.top * S * k, shadow: Math.max(d.half * 1.6, d.len * 0.55) * S * k };
}
