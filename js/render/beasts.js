// Detailed animals: wolves, dire wolves, boars, horses, the soul eater and the Wise King of the Forest, built
// at the same 2.4 cm voxels as the people (folk.js): fur that darkens along the back and pales under the belly,
// eyes, ears, teeth, claws, hooves and tack, with jointed knees, jaw and tail. Wired to the quad rig contract
// that models.js animates ({ body, torso, head, legs: [FL, FR, BL, BR], tail, kind: 'quad' }) plus shins and jaw.
import * as THREE from '../../../vendor/three/three.module.min.js';
import { VX } from './vox.js';
import { assemble, meshModel, cachedGeo, BEAST_OPTS } from './folk.js';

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

const HORSE = [
  { coat: 0x7a4626, mane: 0x1a1210, leg: 0x1e1612, muzzle: 0x3a2a22, sock: false },      // bay
  { coat: 0x9a5a30, mane: 0x6a3a1c, leg: 0x8a5028, muzzle: 0x5a3a28, sock: true },       // chestnut, white socks
  { coat: 0xb0aca6, mane: 0x5a5856, leg: 0x7a7672, muzzle: 0x4a4644, sock: false, dapple: true }, // dapple grey
  { coat: 0x2a2420, mane: 0x121010, leg: 0x1a1614, muzzle: 0x221c1a, sock: true },       // black
];
const TACK = 0x3a2416, TACK_L = 0x5a3a22;
function horse(M, P, blanket) {
  const L = 30;
  const coat = (x, y, z) => {
    let c = P.coat;
    if (P.dapple && H(Math.floor(x / 2), Math.floor(y / 2), Math.floor(z / 2)) < 0.3) c = tint(c, 0.2);
    if (y > L + 17) c = shade(c, 0.94); else if (y < L + 2) c = shade(c, 1.06);
    return grain(c, x, y, z, 0.08);
  };
  const T = M.part('torso', null, [0, L, 0]);
  T.ell(0, L + 9, 15, 8, 10, 10, coat);
  T.ell(0, L + 9, 0, 9, 10.5, 13, coat);
  T.ell(0, L + 11, -15, 8.5, 9.5, 9, coat);
  T.ell(0, L + 15, 12, 4.5, 5, 6, coat);
  path(T, [[0, L + 14, 20, 6.5], [0, L + 28, 30, 4.2]], coat);
  path(T, [[0, L + 10, 21, 4], [0, L + 23, 31, 3]], coat);
  // mane along the crest, falling to the right
  path(T, [[0, L + 20.5, 16.5, 1.3], [0, L + 32.5, 28.5, 1.2]], P.mane);
  for (let i = 0; i <= 18; i++) { const t = i / 18, y = L + 20.5 + 12 * t, z = 16.5 + 12 * t; T.line(1, y, z, 3 + H(i, 2, 1), y - 3 - H(i, 1, 2) * 4, z - 1, (x, yy, zz) => grain(P.mane, x, yy, zz, 0.2)); }
  // saddle blanket, saddle, stirrups
  T.paint((x, y, z) => z >= -7 && z <= 9 && y >= L + 9 + Math.abs(x) * 0.2 && Math.abs(x) <= 10, (x, y, z) => (z === -7 || z === 9 || y <= L + 10 ? tint(blanket, 0.35) : grain(blanket, x, y, z, 0.1)));
  for (let x = -6; x <= 6; x++) for (let z = -5; z <= 7; z++) { const y = topY(T, x, z); if (y != null) T.set(x, y + 1, z, Math.abs(x) === 6 || z === -5 || z === 7 ? TACK : TACK_L); }
  for (let x = -3; x <= 3; x++) { const yf = topY(T, x, 7), yb = topY(T, x, -5); if (yf) T.box(x, yf + 1, 7, x, yf + 2, 7, TACK); if (yb) T.box(x, yb + 1, -5, x, yb + 3, -5, TACK); }
  for (const s of [-1, 1]) { T.line(s * 9, L + 13, 1, s * 10, L + 2, 1, TACK); T.box(s * 10, L, 0, s * 10, L + 1, 2, 0x9aa0a8); }
  // head: skull, long face, soft muzzle, nostrils, eyes, ears, forelock, bridle
  const Hd = M.part('head', 'torso', [0, L + 28, 30]);
  const a = [0, L + 30, 35], b = [0, L + 22, 42];
  Hd.ell(0, L + 31, 32, 4, 4.5, 4.5, coat);
  Hd.ell(-2.3, L + 28, 33, 2, 3.5, 3.5, coat).ell(2.3, L + 28, 33, 2, 3.5, 3.5, coat);
  path(Hd, [[...a, 3.4], [...b, 2.9]], coat);
  Hd.ell(0, L + 21, 42.5, 3.2, 3, 3.3, (x, y, z) => grain(P.muzzle, x, y, z, 0.1));
  if (P.sock) for (let y = L + 22; y <= L + 35; y++) for (const x of y > L + 30 ? [-1, 0, 1] : [0]) { const zf = frontZ(Hd, x, y); if (zf != null) Hd.set(x, y, zf, 0xf0ece4); } // a blaze
  for (const s of [-1, 1]) { const zf = frontZ(Hd, s, L + 21); if (zf != null) Hd.set(s, L + 21, zf, 0x100c0a).set(s, L + 20, zf, 0x100c0a); }
  eye(Hd, -1, L + 31, 34, 0x2a1a12, 0x0a0808, shade(P.coat, 0.7)); eye(Hd, 1, L + 31, 34, 0x2a1a12, 0x0a0808, shade(P.coat, 0.7));
  for (const s of [-1, 1]) path(Hd, [[s * 2, L + 35, 31, 1.2], [s * 2.3, L + 39, 31.5, 0.6]], coat);
  path(Hd, [[0, L + 36, 32, 0.9], [0, L + 32, 36, 0.8]], P.mane);
  ring(Hd, a, b, 0.62, 3.9, TACK); ring(Hd, a, b, 0.05, 4.6, TACK);
  for (const s of [-1, 1]) { Hd.line(s * 3.8, L + 33, 31, s * 3.6, L + 24, 39.5, TACK); Hd.set(s * 3.4, L + 20, 41, 0xb4bac2).set(s * 3.4, L + 21, 41, 0xb4bac2); Hd.line(s * 3.6, L + 20, 41, s * 4.2, L + 15, 34, TACK_L); Hd.line(s * 4.2, L + 15, 34, s * 5, L + 21, 27, TACK_L); }
  // legs: black points or white socks
  const legC = (x, y, z) => grain(y < 12 ? (P.sock && y < 8 ? 0xece6dc : P.leg) : y < 18 ? mix(P.coat, P.leg, 0.6) : P.coat, x, y, z, 0.08);
  for (const id of LEGS) {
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
  path(Tl, [[0, L + 17, -24, 2.2], [0, L + 14, -28, 1.8]], P.mane);
  for (let i = 0; i < 9; i++) { const x0 = (H(i, 4, 4) - 0.5) * 2, x1 = (H(i, 5, 5) - 0.5) * 4; path(Tl, [[x0, L + 14, -28, 0.9], [x0 + x1 * 0.4, L + 4, -31, 0.9], [x1, L - 8 + H(i, 6, 6) * 6, -30 - H(i, 7, 7) * 3, 0.8]], (x, y, z) => grain(P.mane, x, y, z, 0.25)); }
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

// ------------------------------------------------------------------------------------------ building
const SPECIES = {
  frost_dragon: { k: 1.6, variants: DRAGON.length, build: (M, v) => frostDragon(M, DRAGON[v]) },
  wolf: { k: 1, variants: WOLF.length, build: (M, v) => canine(M, WOLF[v], false) },
  dire_wolf: { k: 1.4, variants: DIRE.length, build: (M, v) => canine(M, DIRE[v], true) },
  hell_hound: { k: 1.3, variants: HELL.length, build: (M, v) => canine(M, HELL[v], true) },
  boar: { k: 1.05, variants: BOAR.length, build: (M, v) => boar(M, BOAR[v]) },
  horse: { k: 1.25, variants: HORSE.length, build: (M, v) => horse(M, HORSE[v], [0x8a2a24, 0x2a4a8a, 0x2a5a3a, 0x6a2a6a][v]) },
  hamster: { k: 2, variants: 1, build: (M) => hamster(M) },
  soul_eater: { k: 1.4, variants: 1, build: (M) => soulEater(M) },
  roach: { k: 0.75, variants: 1, build: (M) => roach(M) },
  roach_king: { k: 1.05, variants: 1, build: (M) => roachKing(M) },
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
  const v = pick != null ? pick % sp.variants : seedOf(o.seed) % sp.variants;
  return rigBeast(beastData(type, v), sp.k * (o.scale || 1), mat);
}
// A frost dragon in the colours a look gives it (a dragon you play, data/races.js frost_dragon): look.skin the scales,
// look.feature the underside, look.eyes, look.horns (null: swept back; 'crown': a second pair and a crest; 'straight').
export function dragonPalette(look = {}) {
  const base = look.skin ?? DRAGON[1].base;
  return { base, belly: look.feature ?? DRAGON[1].belly, ridge: mix(shade(base, 0.62), 0x3a4a6a, 0.25), horn: tint(mix(base, 0xd8d0c0, 0.6), 0.3), eye: look.eyes ?? DRAGON[1].eye, body: [10, 9.2, 21], crown: look.horns === 'crown', horns: look.horns };
}
export const dragonData = (look) => { const P = dragonPalette(look); return measured('d:' + JSON.stringify(P), (M) => frostDragon(M, P)); };
export function buildDragon(look, o, mat) { return rigBeast(dragonData(look), SPECIES.frost_dragon.k * (o.scale || 1), mat); }
function rigBeast(d, k, mat) {
  const { root, joints } = assemble(d, mat);
  const body = new THREE.Group(); body.add(root); body.scale.setScalar(k);
  const rig = {
    body, torso: joints.torso, head: joints.head, jaw: joints.jaw || null, tail: joints.tail || null,
    legs: LEGS.map((id) => joints['leg' + id]), shins: LEGS.map((id) => joints['shin' + id]),
    kind: 'quad', lieY: d.half * S * k, lieX: d.cy * S * k, legH: (joints.torso?.parent?.position.y || 0) * k,
  };
  return { body, rig, height: d.top * S * k, shadow: Math.max(d.half * 1.6, d.len * 0.55) * S * k };
}
