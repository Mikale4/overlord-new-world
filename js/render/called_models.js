// The bodies of what the class skills call up (data/called.js): slimes, hawks, walking trees, spirits of stone, storm
// and tide, little folk of the groves, golems of clay and brass, a colossus, gun turrets, pact fiends and the things
// from the void. All this game's own. Built at the same 2.4 cm voxels as the people and the beasts, in jointed parts
// ('torso', 'head', 'armL', 'armR', 'legL', 'legR', 'wingL', 'wingR', 'barrel'), which animateCalled moves.
import * as THREE from '../../vendor/three/three.module.min.js';
import { VX } from './vox.js';
import { purgatoryKinds } from './purgatory.js';
import { TEN_KINDS } from './tenshadows.js';
import { assemble, meshModel, cachedGeo, BEAST_OPTS } from './folk.js';

const S = 0.024, H = VX.hash3, glow = VX.glow;
const ch = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const rgb = (...v) => { const [r, g, b] = v.map((n) => Math.max(0, Math.min(255, Math.round(n)))); return (r << 16) | (g << 8) | b; };
const shade = (c, k) => rgb(...ch(c).map((v) => v * k));
const tint = (c, k) => rgb(...ch(c).map((v) => v + (255 - v) * k));
const grain = (c, x, y, z, k = 0.14) => { const h = H(x, y, z); return h < k ? shade(c, 0.84) : h > 1 - k * 0.7 ? tint(c, 0.13) : c; };
const of = (c, k) => (x, y, z) => grain(c, x, y, z, k);
function tube(g, pts, col) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay, az, ar] = pts[i], [bx, by, bz, br] = pts[i + 1];
    const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, by - ay, bz - az) * 1.4));
    for (let j = 0; j <= n; j++) { const t = j / n, r = ar + (br - ar) * t; g.ell(ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t, r, r, r, col); }
  }
}
const front = (g, x, y) => { for (let z = 60; z > -60; z--) if (g.has(x, y, z)) return z; return null; };
// two eyes set into the front of a part: `w` voxels wide, `h` tall
function eyes(g, dx, y, col, w = 2, h = 2) { for (const s of [-1, 1]) for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) { const x = s * (dx + i), z = front(g, x, y + j); if (z != null) g.set(x, y + j, z + 1, col); } }

// an old oak that has got up: bark, a face of knots, a crown of leaves in these three colours
function oak(M, [dark, mid, light]) {
  const bark = (x, y, z) => { const h = H(x, Math.floor(y / 5), z); return h < 0.24 ? 0x3a2a1c : h > 0.86 ? 0x7a6248 : 0x584230; };
  const leaf = (x, y, z) => { const h = H(x, y, z); return h < 0.12 ? null : h < 0.4 ? dark : h > 0.86 ? light : mid; };
  const T = M.part('torso', null, [0, 18, 0]);
  tube(T, [[0, 17, 0, 7], [0, 30, 0, 8], [0, 44, 0, 7.4], [0, 50, 0, 6]], bark);
  for (const [x, y, z] of [[-6, 24, 4], [5, 40, 5], [7, 22, -3]]) T.ell(x, y, z, 2, 3, 1.4, 0x6a8a3a); // moss
  const Hd = M.part('head', 'torso', [0, 44, 0]);
  tube(Hd, [[0, 44, 0, 7.2], [0, 53, 0, 6.6]], bark);
  for (const s of [-1, 1]) { Hd.ell(s * 3, 49, 7, 1.8, 1.6, 1.4, 0x1e140c); Hd.set(s * 3, 49, 9, glow(0xd8ff70)).set(s * 3, 50, 9, glow(0xd8ff70)); Hd.line(s * 1, 52, 8, s * 6, 53, 6, 0x3a2a1c, 0.6); }
  tube(Hd, [[0, 47, 7, 1.4], [0, 45, 9.6, 1]], bark); Hd.box(-3, 42, 6, 3, 43, 8, 0x1e140c);
  for (const [x, y, z, r] of [[0, 63, 0, 11], [-9, 59, 2, 7.5], [9, 60, -1, 8], [0, 59, -9, 7.5], [1, 60, 8, 6], [-4, 70, 1, 6.5], [6, 69, -3, 6]]) Hd.ell(x, y, z, r, r * 0.78, r, leaf);
  for (const [id, s] of [['armL', -1], ['armR', 1]]) {
    const A = M.part(id, 'torso', [s * 8, 41, 0]);
    tube(A, [[s * 8, 41, 0, 3], [s * 14, 33, 1, 2.6], [s * 15, 20, 4, 2.8]], bark);
    for (const dx of [-2.4, 0, 2.4]) tube(A, [[s * 15 + dx, 19, 4.5, 1.1], [s * 15 + dx * 1.7, 12, 6, 0.5]], bark);
    A.ell(s * 13, 37, 0, 3.4, 2.6, 3.2, leaf);
  }
  for (const [id, s] of [['legL', -1], ['legR', 1]]) {
    const G = M.part(id, 'torso', [s * 4, 19, 0]);
    tube(G, [[s * 4, 19, 0, 4.2], [s * 5, 8, 0.6, 3.4], [s * 5.4, 2, 1, 3.8]], bark);
    for (const [dx, dz] of [[-4, 4], [0, 6], [4, 4], [3, -4], [-3, -4]]) tube(G, [[s * 5.4, 1.4, 1, 1.8], [s * 5.4 + dx, 0.6, 1 + dz, 0.7]], bark);
  }
}

const KINDS = {
  // a common slime: a heavy green drop with a darker heart and two round black eyes
  slime: { k: 1.3, move: 'gel', opacity: 0.86, build(M) {
    const T = M.part('torso', null, [0, 0, 0]);
    T.ell(0, 8, 0, 16, 13, 16, (x, y, z) => (y < 0 ? null : H(x, y, z) > 0.985 ? 0xd8ffb0 : y < 3 ? 0x4c8c34 : y > 16 ? 0x9ad868 : 0x6cb448));
    T.ell(-5, 17, 8, 2.6, 1.6, 1.4, 0xe8ffd0);
    for (const s of [-1, 1]) { const z = front(T, s * 5, 9); T.ell(s * 5, 9, z, 1.6, 2.2, 0.8, 0x16240e); T.set(s * 5, 11, z + 1, 0xf4ffe8); }
    T.box(-1, 5, front(T, 0, 5) + 1, 1, 5, front(T, 0, 5) + 1, 0x24401a);
  } },
  // a hunting hawk, twice the size of a real one, always on the wing
  hunting_hawk: { k: 1.15, move: 'fly', hover: 1.0, build(M) {
    const back = 0x6a4a30, pale = 0xd8c8a4;
    const T = M.part('torso', null, [0, 10, 0]);
    T.ell(0, 10, 0, 4.4, 4.6, 9, (x, y, z) => (y > 10 ? grain(back, x, y, z, 0.2) : (y + z) % 3 === 0 && H(x, y, z) < 0.6 ? 0x8a6a48 : pale));
    for (let z = -8; z >= -19; z--) for (let x = -4; x <= 4; x++) if (Math.abs(x) <= 2 + (-8 - z) * 0.22) T.set(x, 11, z, (-z) % 5 < 2 ? 0x4a3422 : grain(back, x, 1, z));
    for (const s of [-1, 1]) { tube(T, [[s * 2.4, 6, 1, 1], [s * 2.4, 3, 2, 0.6]], 0xd8a830); T.box(s * 2 - 1, 2, 2, s * 2 + 1, 2, 4, 0xd8a830); }
    const Hd = M.part('head', 'torso', [0, 13, 8]);
    Hd.ell(0, 14, 10.5, 3.4, 3.4, 3.6, (x, y, z) => (y > 14 ? grain(back, x, y, z) : pale));
    tube(Hd, [[0, 13.4, 14, 1.3], [0, 11.8, 16, 0.6]], 0x2a2420); Hd.box(-1, 13, 14, 1, 13, 14, 0xe0b030);
    for (const s of [-1, 1]) Hd.set(s * 3, 15, 13, 0xffc828).set(s * 3, 15, 14, 0x120c08).set(s * 3, 16, 13, 0x3a2818);
    for (const [id, s] of [['wingL', -1], ['wingR', 1]]) {
      const W = M.part(id, 'torso', [s * 4, 12, 2]);
      for (let i = 0; i <= 26; i++) { const c = 9 - Math.abs(i - 7) * 0.28 + (i > 18 ? (i % 3) * 1.4 - 1 : 0); for (let j = 0; j <= c; j++) { const z = 5 - j - i * 0.18; W.set(s * (4 + i), 12, z, j < 2 ? shade(back, 0.8) : j > c - 2 ? 0x3e2a1c : (i + j) % 4 ? grain(back, i, 0, j) : 0x8a6a48); if (j < 4 && i < 20) W.set(s * (4 + i), 13, z, grain(back, i, 1, j)); } }
    }
  } },
  // an old oak that has got up
  treant: { k: 1.75, move: 'heavy', build(M) { oak(M, [0x3a6a26, 0x528a34, 0x8abc48]); } },
  // the Leaf-Gatherer (data/newlegends.js): the same in autumn, half bare, with its scythe in one hand and a heap of leaves
  // at its feet
  autumn_oak: { k: 1.75, move: 'heavy', build(M) {
    const L = [0x8a2a12, 0xc8581c, 0xe8a030];
    oak(M, L);
    const A = M.part('armR', 'torso', [8, 41, 0]);
    for (let y = 2; y <= 66; y++) { const x = 17 + Math.round(Math.sin(y * 0.12) * 0.7); A.box(x - 1, y, 8, x, y, 9, y % 9 === 0 ? 0xd8d4cc : 0xb0aca4); }
    tube(A, [[14, 17, 6, 2], [17, 17, 9, 2.6]], (x, y, z) => grain(0x584230, x, y, z));
    for (let i = 0; i <= 90; i++) { const t = i / 90, x = 17 + t * 32, y = 67 + Math.sin(t * Math.PI * 0.72) * 5 - t * t * 17, w = (1 - t) * 6 + 0.8; for (let k = 0; k <= w; k++) for (const z of [8, 9]) A.set(Math.round(x), Math.round(y - k), z, k >= w - 1 ? 0xffffff : k < 1 ? 0xe8ecf0 : (Math.round(t * 87) + Math.round(k)) % 6 === 0 ? 0x98a0ac : 0xb8c0ca); }
    const T = M.grid('torso');
    for (let i = 0; i < 46; i++) { const a = H(i, 1, 2) * 6.28, r = 9 + H(i, 3, 4) * 17, y = i < 30 ? 0 : 6 + H(i, 5, 6) * 46; T.box(Math.round(Math.cos(a) * r), Math.round(y), Math.round(Math.sin(a) * r), Math.round(Math.cos(a) * r) + 1, Math.round(y), Math.round(Math.sin(a) * r) + 1, L[i % 3]); }
  } },
  // boulders that have taken a liking to each other, with moss on top and light in the cracks
  stone_spirit: { k: 1.8, move: 'heavy', build(M) {
    const rock = (x, y, z) => { const h = H(Math.floor(x / 2), Math.floor(y / 2), Math.floor(z / 2)); return h < 0.3 ? 0x6c6a66 : h > 0.8 ? 0x9a9890 : 0x82807a; };
    const moss = (g) => g.paint((x, y, z) => !g.has(x, y + 1, z) && H(x, 3, z) < 0.55, (x, y, z) => grain(0x5a7a34, x, y, z, 0.3));
    const T = M.part('torso', null, [0, 14, 0]);
    T.ell(0, 27, 0, 13, 11, 9.5, rock).ell(0, 17, 0, 9, 6, 7.5, rock); moss(T);
    for (const [x0, y0, x1, y1] of [[-6, 24, -2, 30], [-2, 30, 3, 27], [3, 27, 7, 33]]) for (let i = 0; i <= 8; i++) { const x = Math.round(x0 + (x1 - x0) * i / 8), y = Math.round(y0 + (y1 - y0) * i / 8), z = front(T, x, y); if (z != null) T.set(x, y, z, glow(0xffb848)); }
    const Hd = M.part('head', 'torso', [0, 37, 2]);
    Hd.ell(0, 41, 3, 6, 5, 5.5, rock); moss(Hd); eyes(Hd, 2, 41, glow(0xffc860), 2, 1);
    for (const [id, s] of [['armL', -1], ['armR', 1]]) {
      const A = M.part(id, 'torso', [s * 13, 32, 0]);
      A.ell(s * 15, 31, 0, 5, 5, 5, rock).ell(s * 17, 21, 1, 4.4, 6, 4.4, rock).ell(s * 17.5, 11, 3, 6.4, 6, 6.4, rock); moss(A);
    }
    for (const [id, s] of [['legL', -1], ['legR', 1]]) M.part(id, 'torso', [s * 5, 14, 0]).ell(s * 5.4, 10, 0, 4.4, 4.6, 4.6, rock).ell(s * 5.8, 3.4, 1, 5.4, 3.6, 6, rock);
  } },
  // a thunderhead with a temper
  storm_spirit: { k: 1.5, move: 'float', hover: 0.55, build(M) {
    const cloud = (x, y, z) => { const h = H(Math.floor(x / 3), Math.floor(y / 2), Math.floor(z / 3)); return y < 16 ? (h < 0.5 ? 0x3c4458 : 0x4c566c) : h < 0.35 ? 0x5a6680 : h > 0.8 ? 0x8a98b4 : 0x6e7c98; };
    const T = M.part('torso', null, [0, 18, 0]);
    for (const [x, y, z, r] of [[0, 24, 0, 10], [-9, 21, 1, 7], [9, 22, 0, 7.4], [-4, 30, -2, 7], [6, 30, 1, 6.4], [0, 19, 5, 6.6], [0, 20, -7, 6.6]]) T.ell(x, y, z, r, r * 0.8, r, cloud);
    tube(T, [[0, 15, 0, 6], [2, 8, 0, 3.6], [-1, 2, 1, 1.6]], (x, y, z) => grain(0x46506a, x, y, z, 0.3)); // it trails off below
    eyes(T, 3, 24, glow(0xfff080), 3, 2);
    const bolt = glow(0xffe860);
    for (const [pts] of [[[[-7, 15, 3], [-10, 10, 4], [-7, 9, 4], [-11, 2, 5]]], [[[8, 16, 2], [11, 11, 3], [8, 10, 3], [12, 3, 3]]]]) for (let i = 0; i + 1 < pts.length; i++) T.line(...pts[i], ...pts[i + 1], bolt, 0.5);
    for (const [id, s] of [['armL', -1], ['armR', 1]]) { const A = M.part(id, 'torso', [s * 13, 23, 1]); tube(A, [[s * 13, 23, 1, 4], [s * 19, 18, 4, 3.4], [s * 21, 13, 7, 3.8]], cloud); A.line(s * 21, 12, 8, s * 24, 6, 9, bolt, 0.5); }
  } },
  // a fire that burns with nothing under it: white at the heart, red at the edges, a cinder crust for a face (the fire
  // spirits of data/monsters.js)
  flame_spirit: { k: 1.4, move: 'float', hover: 0.3, build(M) {
    const W = glow(0xfff0a8), Y = glow(0xffc040), O = glow(0xff7c1c), R = glow(0xd83a10);
    const fire = (cx, cz, r) => (x, y, z) => { const d = Math.hypot(x - cx, z - cz) / r + (H(x, Math.floor(y / 3), z) - 0.5) * 0.5; return d < 0.45 ? W : d < 0.72 ? Y : d < 0.98 ? O : H(x, y, z) < 0.3 ? null : R; };
    const T = M.part('torso', null, [0, 18, 0]);
    for (let y = 2; y <= 38; y++) { const t = y / 38, r = 1.2 + Math.sin(Math.pow(t, 0.8) * Math.PI * 0.86) * 8, cx = Math.sin(y * 0.3) * (1 - t) * 2.4; T.ell(cx, y, 0, r, 1, r, fire(cx, 0, r)); }
    for (const [x, z, h] of [[-7, 2, 8], [6, -3, 10], [-4, -6, 7], [5, 5, 6]]) tube(T, [[x, 24, z, 2.2], [x * 1.4, 24 + h * 0.6, z * 1.4, 1.4], [x * 1.3, 24 + h, z * 1.3, 0.5]], (x2, y, z2) => (H(x2, y, z2) < 0.5 ? O : R)); // licks of it
    const Hd = M.part('head', 'torso', [0, 38, 0]);
    Hd.ell(0, 43, 0, 5.4, 6, 5.4, fire(0, 0, 5.4));
    for (const [x, z, h] of [[0, 0, 16], [-3, 1, 11], [3, -1, 12], [-1, -3, 9], [2, 2, 8]]) tube(Hd, [[x, 46, z, 2.4], [x * 1.5 + 1, 46 + h * 0.6, z * 1.4, 1.5], [x * 1.2 - 1, 46 + h, z, 0.5]], (x2, y, z2) => (y > 44 + h * 0.75 ? R : H(x2, y, z2) < 0.35 ? Y : O));
    for (let x = -3; x <= 3; x++) for (let y = 40; y <= 46; y++) { const z = front(Hd, x, y); if (z != null && Math.abs(x) + Math.abs(y - 43) < 6) Hd.set(x, y, z, Math.abs(x) >= 1 && Math.abs(x) <= 2 && y >= 43 && y <= 44 ? W : y === 41 && Math.abs(x) <= 1 ? Y : 0x2a1410); }
    for (const [id, s] of [['armL', -1], ['armR', 1]]) { const A = M.part(id, 'torso', [s * 8, 32, 0]); tube(A, [[s * 8, 32, 0, 3], [s * 14, 26, 3, 2.4], [s * 15, 18, 7, 2.8]], (x, y, z) => (H(x, Math.floor(y / 2), z) < 0.4 ? Y : H(x, y, z) > 0.86 ? 0x3a1a10 : O)); A.ell(s * 15, 16, 8, 2.4, 2.4, 2.4, W); }
  } },
  // a wave that stood up and stayed up
  tide_spirit: { k: 1.55, move: 'float', opacity: 0.88, build(M) {
    const water = (x, y, z) => { const b = Math.sin(y * 0.55 + x * 0.3 + z * 0.2); return y < 0 ? null : H(x, y, z) > 0.965 ? 0xe8fcff : b > 0.72 ? 0xa8e4f0 : b < -0.5 ? 0x1c5c8c : 0x2e86b4; };
    const T = M.part('torso', null, [0, 0, 0]);
    T.ell(0, 1, 0, 13, 2, 13, (x, y, z) => (y < 0 ? null : H(x, y, z) < 0.4 ? 0xd8f4fa : 0x4aa8cc)); // foam at the foot
    tube(T, [[0, 2, 0, 9], [0, 12, 0, 6.4], [0, 24, 0, 8], [0, 34, 1, 6]], water);
    const Hd = M.part('head', 'torso', [0, 36, 2]);
    Hd.ell(0, 41, 3, 5.6, 6, 5.6, water);
    tube(Hd, [[0, 46, 0, 4], [0, 53, 3, 3], [0, 55, 9, 1.8], [0, 52, 12, 0.8]], (x, y, z) => (y > 52 ? 0xe4faff : water(x, y, z))); // the curl of the crest
    eyes(Hd, 2, 41, glow(0xe0ffff), 2, 2);
    for (const [id, s] of [['armL', -1], ['armR', 1]]) { const A = M.part(id, 'torso', [s * 7, 29, 1]); tube(A, [[s * 7, 29, 1, 3], [s * 13, 23, 4, 2.8], [s * 15, 14, 8, 3.8]], water); A.ell(s * 15, 11, 9, 4, 2.4, 4, (x, y, z) => (H(x, y, z) < 0.5 ? 0xe4faff : 0x8cd4e8)); }
  } },
  // the little people of the groves: an acorn cap, a leaf coat, dragonfly wings, no bigger than a cat
  grove_sprite: { k: 1.1, move: 'fly', hover: 0.7, build(M) {
    const skin = 0xc8d890, coat = 0x4e8a38;
    const T = M.part('torso', null, [0, 12, 0]);
    T.ell(0, 14, 0, 3.6, 5, 3, of(coat, 0.25));
    for (let a = 0; a < 7; a++) { const t = a / 7 * Math.PI * 2; T.line(Math.cos(t) * 3, 11, Math.sin(t) * 3, Math.cos(t) * 5, 7.6, Math.sin(t) * 5, a % 2 ? 0x6cac48 : 0x8ac45c, 0.6); }
    const Hd = M.part('head', 'torso', [0, 19, 0]);
    Hd.ell(0, 23.4, 0, 5, 4.8, 4.6, of(skin, 0.06));
    Hd.ell(0, 27, 0, 5.8, 3.2, 5.4, (x, y, z) => (y < 26 ? null : (x + z + y) % 3 ? 0x7a5630 : 0x5c3e22)); Hd.box(0, 31, 0, 0, 33, 0, 0x4a3018);
    for (const s of [-1, 1]) { Hd.box(s * 2, 22, 5, s * 2, 24, 5, 0x1c2410); Hd.set(s * 2, 24, 6, 0xffffff); tube(Hd, [[s * 5, 23, 0, 1], [s * 8.5, 25, -1, 0.4]], skin); Hd.set(s * 3, 21, 5, 0xe49a8a); }
    Hd.box(-1, 20, 5, 1, 20, 5, 0x5a3a28);
    for (const [id, s] of [['armL', -1], ['armR', 1]]) tube(M.part(id, 'torso', [s * 3.6, 17, 0]), [[s * 4, 17, 0, 0.9], [s * 6.4, 13, 2, 0.8]], of(skin, 0.06));
    for (const [id, s] of [['legL', -1], ['legR', 1]]) tube(M.part(id, 'torso', [s * 1.6, 9, 0]), [[s * 1.6, 9, 0, 1], [s * 1.8, 3.4, 0.4, 0.9]], of(skin, 0.06));
    for (const [id, s] of [['wingL', -1], ['wingR', 1]]) { const W = M.part(id, 'torso', [s, 17, -3]); for (const [len, up, w] of [[15, 0.5, 2.6], [11, -0.35, 2.2]]) for (let i = 0; i <= len; i++) for (let j = -w; j <= w; j++) if (Math.abs(j) <= w * Math.sin(Math.PI * (i + 1) / (len + 2)) + 0.2) W.set(s * (1 + i), 17 + i * up + j, -4, Math.abs(j) > w - 1.2 || i % 4 === 0 ? 0xa8e8d4 : 0xdcfaf0); }
  } },
  // a golem of river clay: thumbprints, a round head, two buttons for eyes
  clay_golem: { k: 1.55, move: 'heavy', build(M) {
    const clay = (x, y, z) => { const h = H(Math.floor(x / 2), Math.floor(y / 3), Math.floor(z / 2)); return h < 0.16 ? 0x8a5638 : h > 0.86 ? 0xc48a62 : 0xa86c48; };
    const T = M.part('torso', null, [0, 16, 0]);
    T.ell(0, 28, 0, 11, 11, 8, clay).ell(0, 18, 0, 8.4, 5, 6.8, clay);
    for (const y of [24, 29]) { const z = front(T, 0, y); T.ell(0, y, z + 0.6, 1.4, 1.4, 0.4, 0x5a3220); }
    const Hd = M.part('head', 'torso', [0, 38, 0]);
    Hd.ell(0, 43, 1, 6.6, 6.2, 6, clay); tube(Hd, [[0, 48, 0, 1.6], [2, 52, 0, 0.8]], clay); // a twist of clay on top
    for (const s of [-1, 1]) { const z = front(Hd, s * 3, 44); Hd.ell(s * 3, 44, z + 0.4, 1.5, 1.5, 0.5, s < 0 ? 0x2e4a6a : 0x24201c); Hd.set(s * 3, 44, z + 1, 0xe8e0d0); }
    { const z = front(Hd, 0, 40); Hd.box(-2, 40, z, 2, 40, z, 0x5a3220).set(-3, 41, z, 0x5a3220).set(3, 41, z, 0x5a3220); }
    for (const [id, s] of [['armL', -1], ['armR', 1]]) { const A = M.part(id, 'torso', [s * 10, 34, 0]); tube(A, [[s * 11, 34, 0, 4], [s * 14, 24, 1, 3.4], [s * 14.4, 14, 3, 4.6]], clay); A.ell(s * 14.4, 11, 3, 5, 4.6, 5, clay); }
    for (const [id, s] of [['legL', -1], ['legR', 1]]) M.part(id, 'torso', [s * 4.6, 16, 0]).ell(s * 4.8, 10, 0, 4.2, 6, 4.4, clay).ell(s * 5, 2.6, 1, 4.8, 2.8, 5.6, clay);
  } },
  // brass plates over clockwork, a furnace door in the chest
  brass_golem: { k: 1.8, move: 'heavy', build(M) {
    const brass = (x, y, z) => { const h = H(x, y, z); return h > 0.95 ? 0xffe8a0 : y % 6 === 0 ? 0x8a6424 : h < 0.12 ? 0xa87c30 : 0xc89a3c; };
    const iron = of(0x4a4640, 0.15), fire = (x, y, z) => glow(H(x, y, z) < 0.5 ? 0xff8a20 : 0xffc850);
    const T = M.part('torso', null, [0, 18, 0]);
    T.box(-10, 22, -6, 10, 38, 6, brass).box(-12, 34, -7, 12, 39, 7, brass).box(-7, 17, -5, 7, 22, 5, iron);
    T.box(-5, 25, 7, 5, 33, 7, iron).box(-3, 26, 7, 3, 32, 7, fire); for (const x of [-2, 0, 2]) T.box(x, 26, 8, x, 32, 8, 0x3a3630);
    for (const [x, y] of [[-9, 23], [9, 23], [-9, 37], [9, 37]]) T.set(x, y, 7, 0xffe8a0);
    for (const s of [-1, 1]) T.box(s * 6, 39, -5, s * 8, 46, -3, iron); // two stubby chimneys
    const Hd = M.part('head', 'torso', [0, 39, 1]);
    Hd.box(-5, 40, -4, 5, 48, 5, brass).box(-6, 45, -5, 6, 46, 6, 0x8a6424).box(-4, 43, 6, 4, 44, 6, 0x2a2620); Hd.box(-3, 43, 6, -2, 44, 6, fire).box(2, 43, 6, 3, 44, 6, fire); Hd.box(-1, 49, -3, 1, 50, 3, 0x8a6424);
    for (const [id, s] of [['armL', -1], ['armR', 1]]) { const A = M.part(id, 'torso', [s * 13, 35, 0]); A.ell(s * 15, 36, 0, 5, 5, 5, brass); A.box(s * 13, 24, -2, s * 17, 32, 2, iron); A.box(s * 12, 11, -4, s * 19, 24, 5, brass).box(s * 12, 8, -3, s * 18, 11, 4, iron); }
    for (const [id, s] of [['legL', -1], ['legR', 1]]) { const G = M.part(id, 'torso', [s * 5, 18, 0]); G.box(s * 3, 12, -2, s * 7, 18, 2, iron).box(s * 2, 3, -4, s * 8, 12, 4, brass).box(s * 2, 0, -5, s * 9, 3, 7, iron); }
  } },
  // the Golemsmith's last work: a walking tower with windows and a clock
  colossus: { k: 3, move: 'heavy', build(M) {
    const stone = (x, y, z) => { const course = y % 5 === 0, joint = (x + z + (Math.floor(y / 5) % 2) * 4) % 8 === 0; return course || joint ? 0x7a7060 : grain(0xa89c86, x, y, z, 0.18); };
    const iron = of(0x4c4a48, 0.15), lamp = glow(0xffd070);
    const T = M.part('torso', null, [0, 20, 0]);
    T.box(-12, 24, -8, 12, 46, 8, stone).box(-9, 19, -6, 9, 24, 6, iron).box(-14, 42, -9, 14, 47, 9, stone);
    for (let a = -14; a <= 14; a += 4) { T.box(a, 48, 8, a + 1, 50, 9, stone).box(a, 48, -9, a + 1, 50, -8, stone); } // battlements
    for (const x of [-8, 7]) for (const y of [28, 35]) T.box(x, y, 9, x + 1, y + 3, 9, lamp);
    T.ell(0, 33, 8.4, 5, 5, 0.6, 0xf0e8d0); for (let a = 0; a < 12; a++) { const t = a / 12 * Math.PI * 2; T.set(Math.cos(t) * 4.6, 33 + Math.sin(t) * 4.6, 10, 0x2a2420); } T.line(0, 33, 10, 0, 36, 10, 0x1a1410).line(0, 33, 10, 2.6, 34, 10, 0x1a1410);
    const Hd = M.part('head', 'torso', [0, 48, 0]);
    Hd.box(-6, 48, -5, 6, 57, 6, stone).box(-7, 57, -6, 7, 58, 7, iron); for (let k = 0; k <= 6; k++) Hd.box(-6 + k, 59 + k, -5 + k, 6 - k, 59 + k, 6 - k, 0x6a3a30); // a tiled roof
    Hd.box(-4, 52, 7, -2, 54, 7, lamp).box(2, 52, 7, 4, 54, 7, lamp).box(-3, 49, 7, 3, 50, 7, 0x2a2420);
    for (const [id, s] of [['armL', -1], ['armR', 1]]) { const A = M.part(id, 'torso', [s * 15, 43, 0]); A.ell(s * 17, 42, 0, 5.6, 5.6, 5.6, iron); A.box(s * 14, 28, -3, s * 20, 38, 3, stone).box(s * 13, 12, -5, s * 22, 28, 6, stone).box(s * 13, 8, -4, s * 21, 12, 5, iron); }
    for (const [id, s] of [['legL', -1], ['legR', 1]]) { const G = M.part(id, 'torso', [s * 6, 20, 0]); G.box(s * 3, 13, -3, s * 9, 20, 3, iron).box(s * 2, 3, -5, s * 10, 14, 5, stone).box(s * 1, 0, -6, s * 11, 3, 8, stone); }
  } },
  // a Machinist's gun on three legs; the head of it turns to look
  gun_turret: { k: 1.25, move: 'turret', build(M) {
    const iron = of(0x54565c, 0.15), brass = of(0xc09a44, 0.12), wood = of(0x6e4a2c, 0.2);
    const T = M.part('torso', null, [0, 0, 0]);
    for (let a = 0; a < 3; a++) { const t = (a / 3) * Math.PI * 2 + Math.PI / 2; T.line(0, 17, 0, Math.cos(t) * 12, 1, Math.sin(t) * 12, wood, 1.1); T.ell(Math.cos(t) * 12, 1, Math.sin(t) * 12, 1.8, 1, 1.8, iron); }
    T.disc(0, 0, 3.6, 15, 18, iron).disc(0, 0, 2.2, 19, 20, brass);
    const B = M.part('barrel', 'torso', [0, 20, 0]);
    B.box(-4, 21, -7, 4, 28, 4, iron).box(-5, 23, -5, 5, 26, 2, brass); // the housing
    for (const [x, y] of [[-2, 23], [2, 23], [0, 26.4]]) { tube(B, [[x, y, 4, 1.3], [x, y, 20, 1.3]], iron); B.set(x, y, 22, 0x0c0c0e); }
    B.disc(0, 0, 0, 0, 0, null); B.box(-4, 21, 12, 4, 28, 12, brass); B.box(-3, 22, 12, 3, 27, 12, iron);
    B.box(5, 22, -4, 9, 27, 0, wood).box(5, 28, -3, 8, 28, -1, brass); // the ammunition box
    B.ell(0, 29.4, 0, 1.6, 1.4, 2.6, brass); B.set(0, 29, 3, glow(0xff5030)).set(0, 30, 3, glow(0xff5030)); // its eye
  } },
  // the third party to a Warlock's contract: horns, a waistcoat of cinders, a tail with a point
  pact_fiend: { k: 1.35, move: 'imp', build(M) {
    const hide = (x, y, z) => { const h = H(x, y, z); return h < 0.1 ? 0x5a1414 : h > 0.94 ? 0xd84a30 : 0x8c2420; }, coal = (x, y, z) => (H(x, y, z) > 0.94 ? glow(0xff7a28) : 0x221a1e);
    const T = M.part('torso', null, [0, 20, 0]);
    T.ell(0, 27, 0, 6.6, 8.4, 4.8, coal).ell(0, 31, 3.4, 2.4, 3.6, 2, hide).ell(0, 33, 0, 7.4, 3, 4.6, hide);
    tube(T, [[0, 21, -4, 1.4], [3, 14, -10, 1.1], [-2, 10, -16, 0.9], [2, 15, -20, 0.7]], hide); T.line(0, 16, -20, 4, 16, -20, 0x2a1014, 0.6).line(2, 14, -20, 2, 19, -21, 0x2a1014, 0.6);
    const Hd = M.part('head', 'torso', [0, 36, 1]);
    Hd.ell(0, 41, 2, 5.2, 5.4, 5, hide); tube(Hd, [[0, 38, 5.6, 1.8], [0, 34.6, 7, 0.8]], 0x2a1418);
    for (const s of [-1, 1]) { tube(Hd, [[s * 3, 45, 1, 1.6], [s * 7, 49, -1, 1.2], [s * 6, 54, -3, 0.6]], (x, y, z) => (y % 3 ? 0xd8c8a0 : 0x9a8860)); tube(Hd, [[s * 5, 41, 0, 1.2], [s * 9, 43, -2, 0.4]], hide); }
    eyes(Hd, 2, 41, glow(0xffd030), 2, 1); { const z = front(Hd, 0, 39); Hd.box(-2, 38, z + 1, 2, 38, z + 1, 0xf4ecd8); }
    for (const [id, s] of [['armL', -1], ['armR', 1]]) { const A = M.part(id, 'torso', [s * 7.4, 33, 0]); tube(A, [[s * 8, 33, 0, 2], [s * 11, 26, 1, 1.7], [s * 11.6, 19, 4, 1.7]], hide); for (const d of [-1.4, 0, 1.4]) A.line(s * 11.6 + d, 17.6, 5, s * 11.6 + d, 14.6, 6.4, 0x1a1014, 0.4); }
    A_scroll(M);
    for (const [id, s] of [['legL', -1], ['legR', 1]]) { const G = M.part(id, 'torso', [s * 3, 20, 0]); tube(G, [[s * 3.2, 20, 0, 3], [s * 4, 13, 3, 2.4], [s * 3.8, 6, -2, 1.7], [s * 3.8, 2.4, 0, 1.6]], hide); G.box(s * 3 - 1, 0, -1, s * 5, 1, 3, 0x1a1418); }
    for (const [id, s] of [['wingL', -1], ['wingR', 1]]) { const W = M.part(id, 'torso', [s * 3, 32, -4]); for (let i = 0; i <= 17; i++) { const top = 32 + i * 0.9 - (i > 11 ? (i - 11) * 1.4 : 0), low = 24 + i * 0.35 + (i % 6 === 0 ? -2 : 0); for (let y = low; y <= top; y++) W.set(s * (3 + i), y, -5 - i * 0.3, y > top - 1.4 || i % 6 === 0 ? 0x3a1418 : 0x6a1c1c); } }
  } },
  // something small that came through the hole in the air: mostly dark, and a good many eyes
  void_spawn: { k: 1.35, move: 'float', hover: 0.45, build(M) {
    const dark = (x, y, z) => { const h = H(x, y, z); return h > 0.975 ? glow(0x8a5cff) : h < 0.2 ? 0x0c0814 : 0x1a1228; };
    const T = M.part('torso', null, [0, 14, 0]);
    T.ell(0, 20, 0, 10, 10, 9, dark);
    for (const [x, y, r] of [[-4, 23, 2.2], [4, 25, 1.6], [1, 18, 2.8], [-6, 17, 1.3], [6, 19, 1.2], [-1, 27, 1.2]]) { const z = front(T, x, y); if (z == null) continue; T.ell(x, y, z, r, r, 0.7, glow(0xe8dcff)); T.ell(x, y, z + 0.9, r * 0.42, r * 0.62, 0.4, 0x100418); }
    for (let i = 0; i < 7; i++) { const t = (i / 7) * Math.PI * 2, x = Math.cos(t) * 7, z = Math.sin(t) * 6; tube(T, [[x, 13, z, 2], [x * 1.3, 7, z * 1.3, 1.4], [x * 0.9 + 2, 1 + (i % 3), z * 1.1, 0.5]], dark); }
    for (const [id, s] of [['armL', -1], ['armR', 1]]) tube(M.part(id, 'torso', [s * 9, 21, 2]), [[s * 9, 21, 2, 2], [s * 15, 18, 6, 1.5], [s * 14, 12, 12, 1.1], [s * 10, 11, 15, 0.5]], dark);
  } },
};
// the fiend's copy of the contract, in its left hand
function A_scroll(M) { const A = M.grid('armL'); A.box(-15, 15, 6, -9, 23, 6, 0xe8dcb8).box(-15, 23, 5, -9, 24, 7, 0xc8b48a).box(-15, 14, 5, -9, 15, 7, 0xc8b48a); for (const y of [21, 19, 17]) A.box(-14, y, 7, -10, y, 7, 0x8a1c1c); }

Object.assign(KINDS, purgatoryKinds({ tube, shade, tint, grain }), TEN_KINDS); // what lives in Purgatory, and in Sukuna's shadow
export const CALLED = Object.keys(KINDS);
const PARTS = ['torso', 'head', 'armL', 'armR', 'legL', 'legR', 'wingL', 'wingR', 'barrel', 'jaw'];

function calledData(id) {
  return cachedGeo('called:' + id + (BEAST_OPTS.merge ? ':m' : ''), () => {
    const M = new VX.Model(S);
    KINDS[id].build(M);
    let top = 0, half = 0, back = 0;
    M.grid('torso').each((x, y, z) => { if (-z > back) back = -z; });
    for (const n of M.order) M.parts[n].grid.each((x, y) => { if (y > top) top = y; if (Math.abs(x) > half && !n.startsWith('wing')) half = Math.abs(x); });
    return { ...meshModel(M), top: top + 1, half: half + 1, back };
  });
}
// id, { scale } → { body, rig, height, shadow } (models.js adds the shadow and the material's bits)
export function buildCalled(id, o, mat) {
  const K = KINDS[id], d = calledData(id), { root, joints } = assemble(d, mat), k = K.k * (o.scale || 1);
  const body = new THREE.Group(), lift = new THREE.Group(); lift.add(root); lift.scale.setScalar(k); body.add(lift);
  if (K.opacity) { mat.transparent = true; mat.opacity = K.opacity; }
  const rig = { kind: 'called', body, lift, move: K.move, hover: K.hover || 0, k, lie: K.move === 'fly' || K.move === 'imp' ? 5 * S * k : d.back * S * k };
  for (const p of PARTS) rig[p] = joints[p] || null;
  return { body, rig, height: d.top * S * k + (K.hover || 0), shadow: Math.max(0.3, d.half * 1.1 * S * k), opacity: K.opacity };
}

// Idle, walking, striking, reeling and falling, each in its own way.
export function animateCalled(R, t, dt, state, act) {
  const dead = state === 'dead', moving = state === 'walk' || state === 'run', p = act ? act.t / act.dur : 0, hitting = act && act.type !== 'stagger' && act.type !== 'dodge';
  const swing = hitting ? Math.sin(p * Math.PI) : 0, reel = act?.type === 'stagger' ? Math.sin(p * Math.PI) : 0, ease = Math.min(1, dt * 5);
  const L = R.lift;
  R.fall = (R.fall || 0) + ((dead ? 1 : 0) - (R.fall || 0)) * ease;
  const f = R.fall;
  if (R.move === 'gel') {
    const jump = moving ? Math.abs(Math.sin(t * 7)) : 0, h = (1 + 0.045 * Math.sin(t * 4) + (moving ? 0.4 * jump - 0.2 : 0) + 0.5 * swing - 0.2 * reel) * (1 - 0.72 * f), w = 1 / Math.sqrt(Math.max(0.25, h)) + 0.3 * swing;
    L.scale.set(R.k * w, R.k * h, R.k * w); L.position.set(0, 0.24 * jump * (1 - f), 0.35 * swing);
    return;
  }
  const flying = R.move === 'fly' || R.move === 'float';
  const bob = flying ? Math.sin(t * (R.move === 'fly' ? 3.4 : 1.8)) * 0.06 : R.move === 'heavy' && moving ? Math.abs(Math.sin(t * 4.4)) * 0.05 : 0;
  L.position.set(0, (R.hover + bob) * (1 - f) + (R.move === 'float' || R.move === 'turret' ? 0 : R.lie * f) + (R.move === 'imp' && !dead ? 0.02 * Math.sin(t * 3) : 0), 0.45 * swing * (R.move === 'heavy' ? 0.5 : R.move === 'turret' ? 0 : 1));
  // what falls: a turret slumps, a spirit sinks away, the rest go over on their backs
  if (R.move === 'turret') L.rotation.set(0, 0, 0.5 * f);
  else if (R.move === 'float') { L.scale.set(R.k * (1 + 0.5 * f), R.k * (1 - 0.8 * f), R.k * (1 + 0.5 * f)); L.rotation.set(0.22 * swing - 0.25 * reel + (moving ? 0.12 : 0), 0, Math.sin(t * 1.1) * 0.04); }
  else L.rotation.set((-Math.PI / 2) * f * (R.move === 'fly' ? 0.9 : 1) + (1 - f) * (0.25 * swing - 0.22 * reel + (moving && R.move === 'fly' ? 0.2 : 0)), 0, act?.type === 'dodge' ? Math.sin(p * Math.PI) * 0.3 * (act.dir || 1) : 0);
  const beat = R.move === 'heavy' ? 4.4 : 8, sw = moving ? Math.sin(t * beat) * (R.move === 'heavy' ? 0.42 : 0.6) : 0;
  if (R.legL) { R.legL.rotation.x = sw; R.legR.rotation.x = -sw; }
  if (R.armL) {
    const idle = Math.sin(t * 1.6) * 0.05, up = R.move === 'heavy' ? 2.5 : 1.9;
    R.armL.rotation.x = -sw * 0.7 + idle - (hitting && act.type === 'cast' ? swing * up : 0);
    R.armR.rotation.x = sw * 0.7 - idle - swing * up;
    R.armL.rotation.z = -(0.05 + 0.05 * Math.sin(t * 1.3)); R.armR.rotation.z = -R.armL.rotation.z;
  }
  if (R.wingL) { const fl = dead ? 0.1 : R.move === 'fly' ? Math.sin(t * (moving ? 16 : 11)) * 0.55 + 0.12 : Math.sin(t * 2) * 0.14 + 0.5 * swing; R.wingL.rotation.z = -fl; R.wingR.rotation.z = fl; }
  if (R.head) R.head.rotation.set(0.06 * Math.sin(t * 1.5) - 0.3 * swing, 0.14 * Math.sin(t * 0.7), 0);
  if (R.move === 'coil' && !dead) { L.rotation.x = 0.03 * Math.sin(t * 1.3) + 0.55 * swing; L.rotation.z = 0.05 * Math.sin(t * 0.9); if (R.head) R.head.rotation.x = 0.08 * Math.sin(t * 1.3 + 1) + 0.35 * swing; } // (it strikes from the ground up)
  if (R.jaw) R.jaw.rotation.x = 0.12 + 0.06 * Math.sin(t * 2) + 0.5 * swing;
  if (R.barrel) { R.barrel.rotation.set(dead ? 0.6 : reel * -0.2, dead ? 0 : Math.sin(t * 0.8) * 0.35 * (act ? 0 : 1), 0); R.barrel.position.z = hitting ? -Math.abs(Math.sin(p * Math.PI * 6)) * 0.06 : 0; }
}
