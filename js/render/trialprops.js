// What the mentors' tests are played with (ui/trials/; #372): the straw men and rams that come at you, clay discs and
// doves, the notes of a tune, a bandage and a lantern, little companies of soldiers. Each is painted voxel by voxel like
// everything else in the game (render/vox.js), sixteen to the metre unless said, once, and shared by all that stand
// about. prop(id, colour) gives a new group of its meshes: what stands on the ground has its foot at y 0, what flies or
// rolls has its middle at the origin. +z is the front.
import * as THREE from '../../vendor/three/three.module.min.js';
import { VX } from './vox.js';

const S = 1 / 16, mix = (a, b, k) => { const f = (s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k) << s; return f(16) | f(8) | f(0); };
const dark = (c, k = 0.3) => mix(c, 0x000000, k), pale = (c, k = 0.3) => mix(c, 0xffffff, k), glow = VX.glow, h3 = VX.hash3;
const WOOD = 0x8a5f36, WOOD_D = 0x5f3f22, IRON = 0x8d929c, IRON_D = 0x4e525c, STRAW = 0xd8b45a, GOLD = 0xe8bd48, BONE = 0xe6dcc4, ROPE = 0xb89a62;
// a ball of voxels, its colour from fn(x, y, z, how near the skin)
const ball = (g, cx, cy, cz, r, fn) => { for (let x = -Math.ceil(r); x <= r; x++) for (let y = -Math.ceil(r); y <= r; y++) for (let z = -Math.ceil(r); z <= r; z++) { const d = Math.hypot(x, y, z); if (d > r + 0.2) continue; const c = typeof fn === 'function' ? fn(x, y, z, r - d) : fn; if (c != null) g.set(cx + x, cy + y, cz + z, c); } };
// a wheel standing along z, its middle at (x, y, z)
const wheel = (g, x, y, z, r, c = WOOD) => { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const d = Math.hypot(a, b); if (d <= r + 0.3 && (d > r - 1.2 || a === 0 || b === 0)) g.set(x, y + a, z + b, d > r - 0.6 ? IRON_D : c); } g.set(x, y, z, IRON); };
const planks = (c) => (x, y, z) => ((x + 100) % 4 === 0 ? dark(c, 0.35) : h3(x, y, z) < 0.12 ? dark(c, 0.15) : c);

const P = {
  // ---------------- hold the line: what comes down the lanes
  // a straw man on a little cart, a round shield before him and a wooden sword
  dummy(g, col = 0xa8322c) {
    g.box(-6, 3, -5, 6, 4, 5, planks(WOOD)); for (const x of [-7, 7]) for (const z of [-4, 4]) wheel(g, x, 3, z, 3);
    g.box(-1, 5, -1, 1, 12, 1, WOOD_D);
    for (let y = 9; y <= 19; y++) { const r = y > 17 ? 3 : 4; for (let x = -r; x <= r; x++) for (let z = -3; z <= 3; z++) if (Math.hypot(x / r, z / 3) <= 1.08) g.set(x, y, z, y === 13 ? ROPE : h3(x, y, z) < 0.3 ? dark(STRAW, 0.2) : h3(x, y, z) > 0.8 ? pale(STRAW, 0.25) : STRAW); }
    g.box(-9, 16, -1, 9, 17, 0, WOOD_D); for (const s of [-1, 1]) { g.box(s * 6, 15, -1, s * 9, 18, 1, STRAW); g.set(s * 10, 15, 0, STRAW).set(s * 10, 18, 1, dark(STRAW, 0.2)); }
    ball(g, 0, 23, 0, 3.6, (x, y, z, d) => (y === -3 ? ROPE : z >= 3 && y === 0 && Math.abs(x) === 1 ? 0x2a1c12 : z >= 3 && y === -1 && Math.abs(x) <= 1 ? 0x6a3a22 : h3(x, y, z) < 0.25 ? 0xb09462 : 0xc8ab74));
    g.box(-4, 26, -4, 4, 26, 4, (x, y, z) => (Math.hypot(x, z) < 4.5 ? dark(col, 0.2) : null)); g.box(-2, 27, -2, 2, 28, 2, col);
    for (let x = -5; x <= 5; x++) for (let y = -5; y <= 5; y++) { const d = Math.hypot(x, y); if (d <= 5.3) g.set(5 + x * 0.9, 13 + y, 5, d > 4.4 ? IRON : d < 1.4 ? GOLD : (x + y + 20) % 5 < 1 ? dark(col, 0.2) : col); }
    g.box(-9, 13, 2, -9, 14, 12, 0xb58a56); g.box(-10, 13, 4, -8, 14, 4, WOOD_D);
  },
  // a ram on four wheels, its head shod with iron and painted
  ram(g, col = 0xa8322c) {
    g.box(-7, 4, -13, 7, 5, 9, planks(WOOD)); for (const x of [-9, 9]) for (const z of [-9, 6]) wheel(g, x, 4, z, 4);
    for (const x of [-6, 6]) for (const z of [-11, 7]) g.box(x, 6, z, x + (x < 0 ? 1 : -1), 20, z + 1, WOOD_D);
    for (let k = 0; k < 9; k++) for (const s of [-1, 1]) g.box(s * (9 - k), 20 + k * 0.7, -13, s * (9 - k), 21 + k * 0.7, 9, (x, y, z) => ((z + 40) % 5 === 0 ? dark(col, 0.35) : col));
    for (let z = -14; z <= 17; z++) for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) { const d = Math.hypot(x, y); if (d <= (z > 13 ? 4.6 : 3.6)) g.set(x, 12 + y, z, z > 13 ? (d > 3.4 ? IRON_D : IRON) : z === -8 || z === 4 ? ROPE : h3(x, y, z) < 0.2 ? WOOD_D : 0x7a5230); }
    for (const x of [-2, 2]) g.set(x, 14, 18, 0xe8d8a8); g.box(-2, 10, 18, 2, 10, 18, 0x2a1c12); // (a face someone gave it)
  },
  bolt(g, col = 0xa8322c) { g.box(0, 0, -9, 1, 1, 8, 0xb58a56); ball(g, 0.5, 0.5, 9, 2.4, (x, y, z) => ((x + z + 20) % 3 ? col : dark(col, 0.25))); for (const [x, y] of [[-1, 0], [2, 1], [0, 2], [1, -1]]) g.box(x, y, -9, x, y, -5, 0xf0ead8); },
  // bones: a wheel of them rolling, and the hands that come out of the earth
  boneball(g) {
    ball(g, 0, 0, 0, 10, (x, y, z, d) => (d > 2.4 ? 0x3a3026 : h3(x >> 1, y >> 1, z >> 1) < 0.58 ? (h3(x, y, z) < 0.2 ? dark(BONE, 0.22) : BONE) : d < 1 ? null : 0x54483a));
    for (const [x, y, z] of [[0, 0, 10], [9, 4, 2], [-8, 5, -3], [0, 10, 0], [2, -9, 4], [0, 1, -10]]) { ball(g, x, y, z, 2.6, BONE); const n = [Math.sign(Math.round(x / 6)), Math.sign(Math.round(y / 6)), Math.sign(Math.round(z / 6))]; g.set(x + n[0] * 2 + (n[2] ? -1 : 0), y + n[1] * 2 + (n[1] ? 0 : 1), z + n[2] * 2, 0x1c1410).set(x + n[0] * 2 + (n[2] ? 1 : 0), y + n[1] * 2 + (n[1] ? 0 : 1), z + n[2] * 2 + (n[0] ? 1 : 0), glow(0x7ad0ff)); }
  },
  shin(g) { g.box(0, 0, -8, 1, 1, 7, BONE); for (const z of [-9, 8]) { g.box(-1, 0, z - 1, 0, 2, z, pale(BONE)); g.box(1, 0, z - 1, 2, 2, z, BONE); } g.set(0, 0, 10, dark(BONE)); },
  // stone: a boulder, a great one bound with iron and cut with runes, a flint
  boulder(g, col = 0x8c8a86) { ball(g, 0, 0, 0, 8.4, (x, y, z, d) => (d < 1 && h3(x >> 1, y >> 1, z >> 1) < 0.2 ? null : h3(x >> 1, y >> 1, z) < 0.22 ? dark(col, 0.25) : h3(x, y, z) > 0.88 ? 0x6e8a4c : h3(x, y, z) > 0.75 ? pale(col, 0.18) : col)); },
  runestone(g, col = 0x6e7078) {
    ball(g, 0, 0, 0, 11.5, (x, y, z, d) => (Math.abs(x) <= 1 ? (d < 1.2 ? IRON_D : col) : Math.abs(x) === 7 && d < 1.2 ? IRON : h3(x >> 1, y >> 1, z >> 1) < 0.25 ? dark(col, 0.22) : col));
    for (let a = 0; a < 6; a++) { const t = a / 6 * Math.PI * 2, y = Math.sin(t) * 11, z = Math.cos(t) * 11; for (const s of [-4, 4]) for (const [dx, k] of [[-1, 0], [0, 1], [1, 0], [0, -1], [0, 0]]) g.set(s + dx, y + Math.cos(t) * k * 1.5, z - Math.sin(t) * k * 1.5, glow(0xffa040)); }
  },
  flint(g) { for (let z = -8; z <= 8; z++) { const r = 2.4 * (1 - Math.abs(z + 2) / 11); for (let x = -3; x <= 3; x++) for (let y = -2; y <= 2; y++) if (Math.abs(x) + Math.abs(y) * 1.4 <= r + 0.6) g.set(x, y, z, h3(x, y, z) < 0.3 ? 0x6a6e78 : 0x9aa0aa); } },
  // thorns: a ball of briar, a great one in flower, a single dart
  briar(g) { ball(g, 0, 0, 0, 9, (x, y, z, d) => (d > 3 ? null : Math.sin(x * 1.1 + y * 0.7) + Math.sin(z * 1.2 - y * 0.9) + Math.sin((x - z) * 0.8) > 0.15 ? (h3(x, y, z) < 0.3 ? 0x5c7a34 : 0x6a4a2c) : null)); for (let i = 0; i < 40; i++) { const a = i * 2.4, b = Math.acos(1 - 2 * (i + 0.5) / 40), r = 10; g.set(Math.cos(a) * Math.sin(b) * r, Math.cos(b) * r, Math.sin(a) * Math.sin(b) * r, i % 5 ? 0x3e5a24 : 0xc82838); } },
  bramble(g) {
    ball(g, 0, 0, 0, 12, (x, y, z, d) => (d > 4 ? 0x2e2016 : Math.sin(x * 0.8 + y * 0.6) + Math.sin(z * 0.9 - y * 0.7) + Math.sin((x - z) * 0.6) > -0.1 ? (h3(x, y, z) < 0.35 ? 0x4c6a2c : 0x553a22) : null));
    for (let i = 0; i < 34; i++) { const a = i * 2.4, b = Math.acos(1 - 2 * (i + 0.5) / 34), r = 12.6, X = Math.cos(a) * Math.sin(b) * r, Y = Math.cos(b) * r, Z = Math.sin(a) * Math.sin(b) * r; if (i % 3 === 0) { ball(g, X, Y, Z, 1.6, 0xe2487a); g.set(X * 1.12, Y * 1.12, Z * 1.12, 0xf8d860); } else g.line?.(X, Y, Z, X * 1.22, Y * 1.22, Z * 1.22, 0xcab890); }
  },
  dart(g) { for (let z = -7; z <= 8; z++) { const r = z > 3 ? (8 - z) * 0.35 : 1.4; for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) if (Math.hypot(x, y) <= r) g.set(x, y, z, z > 3 ? 0xd8c69a : h3(x, y, z) < 0.4 ? 0x5c7a34 : 0x6a4a2c); } for (const [x, y] of [[-3, 0], [3, 0], [0, 3], [0, -3]]) g.box(x, y, -7, x * 0.6, y * 0.6, -4, 0x7ca23e); },
  // iron: a rolling sentry with one eye, a press on tracks, a hot rivet
  sentry(g, col = 0x7c8894) {
    ball(g, 0, 11, 0, 7.6, (x, y, z, d) => (z >= 6 && Math.hypot(x, y) < 2.4 ? glow(0xffa030) : z >= 5 && Math.hypot(x, y) < 3.8 ? IRON_D : Math.abs(y) === 0 ? GOLD : h3(x, y, z) < 0.12 ? dark(col, 0.2) : col));
    wheel(g, 0, 4, 0, 4, IRON); wheel(g, 1, 4, 0, 4, IRON); for (const x of [-3, 4]) g.box(x, 4, -1, x, 8, 1, IRON_D);
    for (const s of [-1, 1]) { g.box(s * 8, 10, -1, s * 11, 12, 1, IRON_D); g.box(s * 11, 9, 0, s * 12, 13, 7, col); g.box(s * 11, 10, 8, s * 11, 12, 9, IRON); } g.box(0, 19, 0, 0, 23, 0, IRON_D).set(0, 24, 0, glow(0xff5a30));
  },
  press(g, col = 0x6a7480) {
    g.box(-9, 4, -9, 9, 18, 7, (x, y, z) => ((x + 20) % 6 === 0 && (y + 1) % 5 === 0 ? GOLD : y === 18 || y === 4 ? IRON_D : h3(x, y, z) < 0.1 ? dark(col, 0.2) : col));
    for (const s of [-1, 1]) g.box(s * 10, 0, -10, s * 12, 7, 8, (x, y, z) => ((y === 0 || y === 7 || z === -10 || z === 8) ? ((z + y + 40) % 3 ? 0x33363e : IRON_D) : IRON));
    g.box(-10, 3, 8, 10, 17, 10, (x, y) => ((x + y + 60) % 8 < 4 ? 0xe0a820 : 0x2a2a30)); g.box(-3, 19, -7, -1, 25, -5, IRON_D).box(2, 19, -7, 4, 23, -5, IRON_D); for (const x of [-5, 5]) g.box(x - 1, 14, 11, x + 1, 15, 11, glow(0xffb040));
  },
  rivet(g) { g.box(-1, -1, -8, 1, 1, 5, (x, y, z) => (z > 0 ? glow(mix(0xff8020, 0xffe080, z / 6)) : IRON)); g.box(-2, -2, 5, 2, 2, 8, glow(0xffd070)); },
  // light: a spark with wings, a bell of it, a lance
  spark(g) { ball(g, 0, 12, 0, 4.6, (x, y, z, d) => (d > 1.2 ? glow(0xffffff) : glow(0xffe890))); for (const s of [-1, 1]) for (let k = 0; k < 9; k++) g.box(s * (5 + k), 12 + Math.round(k * 0.8), -1, s * (5 + k), 15 + Math.round(k * (k < 6 ? 1.2 : 0.8)) - (k > 6 ? 3 : 0), 0, k % 3 ? 0xfff6dc : glow(0xffe6a0)); for (let a = 0; a < 20; a++) g.set(Math.cos(a / 20 * 6.283) * 4, 20, Math.sin(a / 20 * 6.283) * 4, glow(0xffd860)); },
  bell(g) { for (let y = 0; y <= 20; y++) { const r = y < 3 ? 11 : 9.5 - Math.pow(y / 20, 2.4) * 6; for (let x = -12; x <= 12; x++) for (let z = -12; z <= 12; z++) { const d = Math.hypot(x, z); if (d <= r + 0.3 && d > r - 1.6) g.set(x, y + 3, z, y === 3 || y === 14 ? 0xb8862a : h3(x, y, z) < 0.1 ? pale(GOLD) : GOLD); } } g.box(-3, 23, -1, 3, 24, 1, GOLD).box(-3, 24, 0, -3, 27, 0, GOLD).box(3, 24, 0, 3, 27, 0, GOLD).box(-3, 28, 0, 3, 28, 0, GOLD); ball(g, 0, 3, 0, 3, glow(0xfff2c0)); for (let a = 0; a < 6; a++) g.box(Math.cos(a * 1.047) * 9, 9, Math.sin(a * 1.047) * 9, Math.cos(a * 1.047) * 9, 14, Math.sin(a * 1.047) * 9, glow(0xffe9a0)); },
  lance(g, col = 0xffe890) { for (let z = -12; z <= 10; z++) { const r = z > 5 ? (10 - z) * 0.4 : 1; for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) if (Math.abs(x) + Math.abs(y) <= r) g.set(x, y, z, glow(z > 2 ? 0xffffff : col)); } },
  // a farmyard: turnips fly
  turnip(g) { ball(g, 0, 0, 0, 4.4, (x, y, z) => (y > 1 ? 0xa04a88 : 0xf0e6da)); g.box(0, -7, 0, 0, -5, 0, 0xe0d2c0); for (const [x, z] of [[0, 0], [-1, 1], [2, -1]]) g.box(x, 5, z, x * 2, 9, z * 2, 0x5c9a3c); },
  glob(g, col = 0x6ad06a) { ball(g, 0, 0, 0, 4.6, (x, y, z, d) => (y > 1 && x < 0 && d < 1.2 ? pale(col, 0.7) : h3(x, y, z) < 0.2 ? dark(col, 0.12) : col)); },

  // ---------------- hit the marks
  clay(g, col = 0xe07a34) { for (let x = -8; x <= 8; x++) for (let y = -8; y <= 8; y++) { const d = Math.hypot(x, y); if (d <= 8.2) g.box(x, y, d < 5 ? -1 : 0, x, y, 1, d > 6.6 ? dark(col, 0.25) : d > 4.4 ? 0xf6efe0 : d > 2.2 ? col : 0xf6efe0); } },
  goldmark(g) { for (let x = -9; x <= 9; x++) for (let y = -9; y <= 9; y++) { const d = Math.hypot(x, y); if (d <= 9.2) g.box(x, y, 0, x, y, 1, d > 7.4 ? 0xb8862a : d > 5 ? GOLD : glow(0xfff0a8)); } for (let k = 0; k < 8; k++) { const a = k * 0.785; g.box(Math.cos(a) * 11, Math.sin(a) * 11, 0, Math.cos(a) * 12, Math.sin(a) * 12, 0, glow(0xffe070)); } },
  plate(g, col = 0x3a6ab0) { for (let x = -8; x <= 8; x++) for (let y = -8; y <= 8; y++) { const d = Math.hypot(x, y); if (d <= 8.2) g.set(x, y, d > 6 ? 1 : 0, d > 7.2 ? col : d > 5.6 ? 0xf8f6f0 : d > 4.4 ? pale(col, 0.4) : Math.abs(x) + Math.abs(y) < 3 ? col : 0xf8f6f0); } },
  skull(g) { ball(g, 0, 1, 0, 6.6, (x, y, z) => (z > 3 && y < 2 && y > -3 && Math.abs(Math.abs(x) - 3) < 1.6 ? (z > 5 ? 0x181010 : glow(0xff5a30)) : z > 5 && y < -2 && y > -4 && Math.abs(x) < 1 ? 0x181010 : h3(x, y, z) < 0.12 ? dark(BONE, 0.15) : BONE)); g.box(-4, -8, 0, 4, -5, 5, (x, y, z) => (z === 5 && (x + 10) % 2 ? 0x4a3c30 : BONE)); },
  halo(g, col = 0xffe070) { for (let a = 0; a < 80; a++) { const t = a / 80 * 6.283; for (const r of [7, 8, 9]) g.set(Math.cos(t) * r, Math.sin(t) * r, 0, glow(r === 8 ? 0xffffff : col)); } ball(g, 0, 0, 0, 2.4, glow(0xfff6d8)); for (const [x, y] of [[0, 5], [0, -5], [5, 0], [-5, 0]]) g.box(Math.min(0, x), Math.min(0, y), 0, Math.max(0, x), Math.max(0, y), 0, glow(col)); },
  gourd(g, col = 0xd8a03a) { ball(g, 0, -3, 0, 5.8, (x, y, z) => ((Math.round(Math.atan2(x, z) * 3) + 30) % 3 === 0 ? dark(col, 0.22) : col)); ball(g, 0, 4, 0, 3.6, col); g.box(0, 8, 0, 1, 10, 0, 0x4c7a2c).box(2, 9, 0, 4, 9, 1, 0x6a9a3c); for (const z of [5]) g.box(-2, -4, z + 1, 2, -2, z + 1, 0xc83a2a); },
  leaf(g, col = 0xd87a2a) { for (let y = -9; y <= 8; y++) { const w = Math.round(6.5 * Math.sin(Math.PI * Math.min(1, (y + 9) / 18)) + ((y & 3) === 0 ? 1.4 : 0)); g.box(-w, y, 0, w, y, 0, (x) => (x === 0 ? pale(col, 0.45) : (x + y + 40) % 5 === 0 ? dark(col, 0.2) : col)); } g.box(0, -13, 0, 0, -9, 0, 0x6a4a2c); },
  kite(g, col = 0xc8344a) { for (let y = -11; y <= 9; y++) { const w = y > 1 ? 9 - y : Math.round((y + 11) * 0.72); g.box(-w, y, 0, w, y, 0, (x) => (x === 0 || y === 1 ? WOOD : (x > 0) === (y > 1) ? col : 0xf4ead0)); } for (let k = 0; k < 4; k++) g.box(-1 + (k & 1) * 2, -14 - k * 3, 0, (k & 1) * 2, -13 - k * 3, 0, k & 1 ? 0xf0c040 : col); },
  bubble(g, col = 0xa8e83a) { ball(g, 0, 0, 0, 7.6, (x, y, z, d) => (d < 1.1 ? (x < -2 && y > 2 ? 0xf6ffe0 : h3(x >> 1, y >> 1, z >> 1) < 0.25 ? pale(col, 0.35) : col) : null)); },
  gear(g, col = 0xc89a3a) { for (let x = -10; x <= 10; x++) for (let y = -10; y <= 10; y++) { const d = Math.hypot(x, y), t = Math.cos(Math.atan2(y, x) * 8) > 0.1; if (d > 2.4 && d <= (t ? 10 : 7.6)) g.box(x, y, 0, x, y, 1, d < 4 ? IRON_D : d > 6 ? col : (x === 0 || y === 0 || d > 5.4) ? dark(col, 0.2) : null); } },
  // a white dove, wings apart from the body: 'dove' and 'dovewing' (mirrored for the other side)
  dove(g) { for (let z = -6; z <= 5; z++) { const r = 2.6 * Math.sqrt(Math.max(0, 1 - (z / 6.6) ** 2)); for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) if (Math.hypot(x, y) <= r) g.set(x, y, z, y < -1 ? 0xe4e8f0 : 0xffffff); } ball(g, 0, 2, 6, 2, 0xffffff); g.set(-2, 2, 7, 0x1a1a20).set(2, 2, 7, 0x1a1a20).set(0, 2, 8, 0xe8a040).set(0, 1, 9, 0xe8a040); for (let k = 0; k < 5; k++) g.box(-1 - (k >> 1), 0, -7 - k, 1 + (k >> 1), 0, -7 - k, k > 2 ? 0xdfe5f0 : 0xffffff); },
  dovewing(g) { for (let x = 0; x <= 11; x++) g.box(x, 0, -3 - (x > 5 ? 2 : Math.round(x / 3)), x, 0, 3 - Math.round(x * 0.45), x > 8 ? 0xc8d2e4 : x > 5 ? 0xeef2fa : 0xffffff); },
  // what you shoot, apart from an arrow
  javelin(g) { g.box(0, 0, -14, 0, 0, 9, WOOD); g.box(-1, -1, 8, 1, 1, 10, IRON).box(0, 0, 11, 0, 0, 13, 0xd8dde6); g.box(-1, 0, -12, 1, 0, -10, 0xc83a3a); },
  feather(g) { for (let z = -8; z <= 8; z++) g.box(-Math.round(1.6 - Math.abs(z) * 0.15), 0, z, Math.round(1.6 - Math.abs(z) * 0.15), 0, z, glow(z > 3 ? 0xffffff : 0xffe7a0)); },

  // ---------------- keep time: a note, faced with gold, in its lane's colour
  note(g, col = 0xe0484e) { g.box(-7, 0, -3, 7, 2, 3, (x, y, z) => (Math.abs(x) === 7 || Math.abs(z) === 3 ? GOLD : y === 2 ? glow(dark(col, 0.42)) : dark(col, 0.1))); g.box(-4, 3, -1, 4, 3, 1, glow(pale(col, 0.3))); },

  // ---------------- the sickroom
  cot(g, col = 0x7a94b8) { g.box(-7, 2, -16, 7, 4, 15, planks(WOOD)); for (const x of [-6, 6]) for (const z of [-15, 14]) g.box(x, 0, z, x, 7, z, WOOD_D); g.box(-6, 5, -15, 6, 6, 14, 0xf0ead8); g.box(-5, 7, -15, 5, 8, -10, 0xffffff); g.box(-7, 5, 0, 7, 7, 15, (x, y, z) => (z === 1 ? pale(col, 0.4) : (x + z + 60) % 6 === 0 ? dark(col, 0.14) : col)); },
  bandage(g) { ball(g, 0, 4, 0, 4, (x, y, z) => (Math.abs(x) <= 3 ? (Math.hypot(y, z) < 1.4 ? 0xb8a888 : (Math.round(Math.hypot(y, z) * 1.2) & 1 ? 0xf6f0e2 : 0xe2d8c4)) : null)); g.box(-3, 0, 4, 3, 0, 9, 0xf6f0e2); g.box(3, 3, -1, 3, 5, 1, 0xd8483a).box(3, 4, -2, 3, 4, 2, 0xd8483a); },
  antidote(g) { g.box(-3, 0, -3, 3, 7, 3, (x, y, z) => (Math.abs(x) === 3 && Math.abs(z) === 3 ? null : y < 6 ? (x < -1 && z > 1 ? 0xb8ffb0 : 0x46b850) : 0xcfe8e0)); g.box(-1, 8, -1, 1, 10, 1, 0xcfe8e0).box(-1, 11, -1, 1, 12, 1, 0xa8743a); g.box(-2, 2, 4, 2, 5, 4, 0xf4ead0).set(0, 3, 5, 0x3a7a3a).set(0, 4, 5, 0x3a7a3a).set(-1, 4, 5, 0x3a7a3a).set(1, 4, 5, 0x3a7a3a); },
  water(g) { for (let y = 0; y <= 9; y++) { const r = 4 + y * 0.2; for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) { const d = Math.hypot(x, z); if (d <= r && (d > r - 1.3 || y === 0 || y === 8)) g.set(x, y, z, y === 8 && d <= r - 1.3 ? glow(0x5ab8f0) : y === 2 || y === 7 ? IRON_D : (Math.round(Math.atan2(z, x) * 4) & 1) ? WOOD : dark(WOOD, 0.14)); } } },
  // ---------------- what a thief comes for
  chalice(g) { g.box(-3, 0, -3, 3, 0, 3, GOLD).box(-1, 1, -1, 1, 5, 1, 0xc99a3a); for (let y = 6; y <= 12; y++) { const r = 2.4 + (y - 6) * 0.4; for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) { const d = Math.hypot(x, z); if (d <= r && (d > r - 1.2 || y === 6 || y === 11)) g.set(x, y, z, y === 11 && d <= r - 1.2 ? glow(0xe0304a) : y === 9 && (x === 0 || z === 0) ? glow(0x60c0ff) : GOLD); } } },
  plinth(g) { g.box(-6, 0, -6, 6, 1, 6, 0xb8b4ac).box(-4, 2, -4, 4, 11, 4, (x, y, z) => ((x + 20) % 4 === 0 || (z + 20) % 4 === 0 ? 0xa39f97 : 0xd0ccc4)).box(-6, 12, -6, 6, 13, 6, 0xdedad2).box(-5, 14, -5, 5, 14, 5, 0x9a2438); },
  // what there is to hide in: a bush, a clump of reeds, a clothes rail with its curtains
  bush(g) { ball(g, 0, 6, 0, 7.6, (x, y, z, d) => (d > 1.6 ? 0x24421c : h3(x, y, z) < 0.12 ? null : h3(x >> 1, y >> 1, z >> 1) < 0.3 ? 0x3a6a26 : h3(x, y, z) > 0.96 ? 0xe04a5a : h3(x, y, z) > 0.7 ? 0x72a83e : 0x4f8a30)); },
  reeds(g) { for (let i = 0; i < 46; i++) { const x = Math.round((h3(i, 1, 2) - 0.5) * 14), z = Math.round((h3(i, 5, 9) - 0.5) * 14), h = 11 + Math.round(h3(i, 3, 3) * 9), c = h3(i, 7, 7) < 0.4 ? 0x5a5648 : 0x787058; for (let y = 0; y <= h; y++) g.set(x + (y > h * 0.7 ? (i & 1 ? 1 : -1) : 0), y, z, y > h - 3 ? 0x9a4a5a : c); } g.box(-7, 0, -7, 7, 0, 7, (x, y, z) => (h3(x, y, z) < 0.5 ? 0x3e3a32 : null)); },
  drape(g, col = 0x7a2438) { for (const x of [-7, 7]) for (const z of [-6, 6]) g.box(x, 0, z, x, 21, z, WOOD_D); for (const z of [-6, 6]) g.box(-7, 21, z, 7, 21, z, WOOD); for (const x of [-7, 7]) g.box(x, 21, -6, x, 21, 6, WOOD); g.box(-6, 20, -5, 6, 20, 5, dark(col, 0.25)); for (let x = -6; x <= 6; x++) { const f = Math.abs(((x + 20) % 4) - 2); if (Math.abs(x) > 1) g.box(x, 1, 6 - (f > 1 ? 1 : 0), x, 20, 6 - (f > 1 ? 1 : 0), f > 1 ? dark(col, 0.25) : col); g.box(x, 1, -6 + (f > 1 ? 1 : 0), x, 20, -6 + (f > 1 ? 1 : 0), f > 1 ? dark(col, 0.25) : col); } for (let z = -5; z <= 5; z++) for (const s of [-7, 7]) g.box(s, 1, z, s, 20, z, (z + 20) % 4 < 2 ? dark(col, 0.2) : col); g.box(-6, 10, 6, -3, 11, 7, GOLD).box(3, 10, 6, 6, 11, 7, GOLD); },
  // ---------------- the bench and the market: things to put together, buy and sell
  herb(g, col) { for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, r = 2 + (i % 3); for (let k = 0; k <= 8; k++) { const q = k / 8 * r; g.set(Math.cos(a) * q, 1 + k, Math.sin(a) * q, k > 2 ? col : dark(col, 0.35)); if (k > 3) g.set(Math.cos(a) * q + 1, 1 + k, Math.sin(a) * q, pale(col, 0.18)).set(Math.cos(a) * q, 1 + k, Math.sin(a) * q + 1, dark(col, 0.14)); } } g.box(-1, 0, -1, 1, 2, 1, ROPE); },
  heap(g, col) { for (let y = 0; y <= 3; y++) for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) { const d = Math.hypot(x, z), r = 3.6 + y * 0.8; if (d <= r && (d > r - 1.3 || y === 0)) g.set(x, y, z, y === 3 ? GOLD : 0x6a4a2c); } for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) { const h = 7 - Math.hypot(x, z) * 0.95; if (h > 1.5) g.box(x, 1, z, x, h, z, (a, b, c) => (h3(a, b, c) < 0.2 ? dark(col, 0.15) : col)); } },
  shroom(g, col) { for (const [x, z, h, r] of [[0, 0, 7, 5], [-5, 2, 4, 3], [4, 3, 3, 3]]) { g.box(x - 1, 0, z - 1, x, h, z, 0xefe4d0); for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) { const d = Math.hypot(a, c); if (d <= r) g.box(x + a, h, z + c, x + a, h + Math.max(0, Math.round((r - d) * 0.7)), z + c, h3(a, x, c) > 0.82 ? 0xf8f0e0 : col); } } },
  vial(g, col) { ball(g, 0, 4, 0, 4.4, (x, y, z, d) => (y > 1 ? 0xd4ecf4 : d < 1.1 ? col : pale(col, 0.25))); g.box(-1, 8, -1, 1, 11, 1, 0xd4ecf4).box(-1, 12, -1, 1, 13, 1, 0xa8743a); g.set(-2, 6, 4, 0xffffff).set(-3, 5, 3, 0xffffff); },
  coal(g, col) { ball(g, 0, 4, 0, 5, (x, y, z, d) => (h3(x >> 1, y >> 1, z >> 1) < 0.45 ? glow(col) : d < 1 ? 0x2a1a14 : glow(pale(col, 0.4)))); },
  ingot(g, col) { for (const [x, y, z] of [[-4, 0, 0], [4, 0, 0], [0, 4, 0]]) for (let k = 0; k <= 3; k++) g.box(x - 3 + (k > 1 ? 1 : 0), y + k, z - 6 + (k > 1 ? 1 : 0), x + 3 - (k > 1 ? 1 : 0), y + k, z + 6 - (k > 1 ? 1 : 0), k === 3 ? pale(col, 0.3) : k === 0 ? dark(col, 0.2) : col); },
  bolt_cloth(g, col) { for (const [x, y, c] of [[-4, 3, col], [4, 3, pale(col, 0.25)], [0, 9, dark(col, 0.12)]]) for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const d = Math.hypot(a, b); if (d <= 3.4) g.box(x + a, y + b, -7, x + a, y + b, 7, (q, w, z) => (d < 1 ? 0x8a6a42 : Math.abs(z) === 7 ? (Math.round(d) & 1 ? dark(c, 0.25) : c) : c)); } },
  glass(g, col) { for (const [x, z, h, r] of [[-4, -1, 9, 3], [4, 1, 7, 3], [0, 4, 5, 2]]) { for (let y = 0; y <= h; y++) for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) { const d = Math.hypot(a, c), q = y > h - 3 ? r - 1.4 : r; if (d <= q + 0.2 && (d > q - 1.2 || y === 0)) g.set(x + a, y, z + c, (a + c + y) % 5 === 0 ? 0xffffff : y > h - 1 ? GOLD : col); } } },
  planks(g, col) { for (let k = 0; k < 4; k++) g.box(-7 + (k & 1), k * 2, -6, 7 - (k & 1), k * 2 + 1, 6, (x, y, z) => ((z + 12) % 4 === 0 ? dark(col, 0.35) : Math.abs(x) > 5 ? pale(col, 0.2) : h3(x, k, z) < 0.15 ? dark(col, 0.15) : col)); g.box(-1, 0, -7, 1, 8, -7, ROPE).box(-1, 8, -6, 1, 8, 6, ROPE).box(-1, 0, 7, 1, 8, 7, ROPE); },
  lump(g, col) { ball(g, 0, 4, 0, 5.4, (x, y, z, d) => (y < -4 ? null : d < 1 && h3(x >> 1, y >> 1, z >> 1) < 0.18 ? null : h3(x >> 1, y >> 1, z) < 0.3 ? dark(col, 0.22) : h3(x, y, z) > 0.84 ? pale(col, 0.35) : col)); },
  gem(g, col) { for (const [x, z, h, r] of [[0, 0, 13, 3.4], [-5, 2, 8, 2.2], [4, 3, 7, 2.2]]) for (let y = 0; y <= h; y++) { const q = y > h * 0.6 ? r * (h - y + 0.6) / (h * 0.4) : r * (0.72 + 0.28 * y / (h * 0.6)); for (let a = -4; a <= 4; a++) for (let c = -4; c <= 4; c++) if (Math.abs(a) + Math.abs(c) * 0.8 <= q) g.set(x + a, y, z + c, a < 0 ? pale(col, 0.35) : c > 0 ? col : dark(col, 0.18)); } g.set(-1, 9, 3, glow(pale(col, 0.7))).set(-1, 8, 3, glow(pale(col, 0.7))); },
  scroll(g, col) { g.box(-6, 2, -5, 6, 2, 5, (x, y, z) => (Math.abs(x) < 5 && Math.abs(z) < 5 && (z + 10) % 2 === 0 && h3(x, 1, z) < 0.75 ? 0x4a3420 : col)); for (const x of [-7, 7]) { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) g.box(x + a, 2 + b, -6, x + a, 2 + b, 6, pale(col, 0.2)); g.set(x, 2, -7, GOLD).set(x, 2, 7, GOLD); } },
  scale(g, col) { for (let y = 0; y <= 12; y++) { const w = Math.round(6 * Math.sqrt(Math.max(0, 1 - ((y - 5) / 8) ** 2)) * (y > 8 ? 0.8 : 1)); g.box(-w, y, Math.round(Math.abs(y - 6) * -0.3), w, y, 1 + Math.round(Math.abs(y - 6) * -0.3), (x) => (Math.abs(x) >= w ? dark(col, 0.35) : (x * x + y * 3) % 7 < 2 ? pale(col, 0.25) : col)); } },
  shard(g, col) { for (let y = 0; y <= 14; y++) { const r = y > 9 ? (15 - y) * 0.6 : 2 + y * 0.18; for (let a = -4; a <= 4; a++) for (let c = -3; c <= 3; c++) if (Math.abs(a) + Math.abs(c) <= r) g.set(a + Math.round(y * 0.25) - 1, y, c, (a + y) % 6 === 0 ? glow(pale(col, 0.6)) : a < 0 ? pale(col, 0.4) : col); } },
  tuft(g, col) { for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 1 + (i % 5) * 0.9; for (let y = 0; y <= 9; y++) g.set(Math.cos(a) * r * (0.5 + Math.abs(y - 4) * 0.16), y, Math.sin(a) * r * (0.5 + Math.abs(y - 4) * 0.16), i % 3 ? col : pale(col, 0.25)); } g.box(-3, 4, -3, 3, 5, 3, (x, y, z) => (Math.hypot(x, z) < 3.6 ? 0xc83a3a : null)); },
  pin(g, col) { g.box(-1, 0, -1, 0, 13, 0, col); g.box(-3, 12, -2, 2, 14, 1, pale(col, 0.2)); g.box(-3, 0, -2, 2, 1, 1, pale(col, 0.1)); g.box(4, 0, -1, 5, 9, 0, dark(col, 0.12)); g.box(3, 9, -2, 6, 10, 1, col); },
  wisp(g, col) { for (let y = 0; y <= 13; y++) { const r = y < 6 ? 2 + y * 0.5 : (14 - y) * 0.6, x0 = Math.round(Math.sin(y * 0.7) * 1.4); for (let a = -5; a <= 5; a++) for (let c = -4; c <= 4; c++) { const d = Math.hypot(a, c); if (d <= r) g.set(a + x0, y, c, d < r - 1.6 ? glow(pale(col, 0.6)) : glow(col)); } } },
  sacks(g) { for (const [x, z, c] of [[-4, -2, 0xe0a020], [4, -1, 0xc84a28], [0, 4, 0x8a9a30]]) { for (let y = 0; y <= 6; y++) { const r = 3.6 - Math.abs(y - 3) * 0.25; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) if (Math.hypot(a, b) <= r) g.set(x + a, y, z + b, y === 6 ? 0xd8c49a : h3(a, y, b) < 0.15 ? 0xa88c5c : 0xbfa270); } for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const h = 9 - Math.hypot(a, b); if (h > 6.5) g.box(x + a, 7, z + b, x + a, h, z + b, h3(a, x, b) < 0.3 ? dark(c, 0.15) : c); } } },
  runechip(g, col) { g.box(-5, 0, -2, 5, 13, 2, (x, y, z) => ((Math.abs(x) === 5 && (y === 0 || y === 13)) ? null : h3(x, y, z) < 0.2 ? 0x4c5060 : 0x62667a)); for (const [x, y] of [[0, 3], [0, 4], [0, 5], [0, 6], [0, 7], [0, 8], [0, 9], [0, 10], [-1, 9], [-2, 8], [1, 9], [2, 8], [-1, 5], [-2, 4], [1, 5], [2, 4]]) g.set(x, y, 3, glow(col)); },
  // ---------------- the test of hard choices
  // the back stairs: a step, a landing, a post, the tray and what is on it, the lamp, and what floats about a dream
  tread(g, col = 0x6a5478) { g.box(-8, -3, -8, 8, 0, 7, (x, y, z) => (y === 0 && z >= 6 ? 0xb08a3c : y < 0 ? (z === 7 ? dark(col, 0.45) : dark(col, 0.6)) : Math.abs(x) <= 4 ? (Math.abs(x) === 4 ? 0xb08a3c : h3(x >> 1, 1, z >> 1) < 0.2 ? 0x7a2a3c : 0x8c3044) : planks(col)(x, y, z))); },
  landing(g, col = 0x6a5478) { g.box(-31, -4, -12, 31, 0, 12, (x, y, z) => (y < -1 && Math.abs(x) < 30 && Math.abs(z) < 11 ? null : y === 0 && (Math.abs(x) >= 30 || Math.abs(z) >= 11) ? 0xb08a3c : y < 0 ? dark(col, 0.5) : Math.abs(x) <= 25 && Math.abs(z) <= 8 ? (Math.abs(x) === 25 || Math.abs(z) === 8 ? 0xb08a3c : (Math.abs(x) + Math.abs(z)) % 9 === 0 ? 0xa84a58 : 0x8c3044) : planks(col)(x, y, z))); },
  newel(g, col = 0x6a5478) { g.box(-2, 0, -2, 2, 15, 2, (x, y, z) => (y === 0 || y === 12 ? 0xb08a3c : (Math.abs(x) === 2 && Math.abs(z) === 2) ? dark(col, 0.35) : col)); g.box(-3, 16, -3, 3, 16, 3, 0xb08a3c); g.box(-1, 17, -1, 1, 22, 1, 0xf2ead4); g.box(0, 23, 0, 0, 24, 0, glow(0xffa030)).set(0, 25, 0, glow(0xfff0a0)); },
  tray(g) { for (let x = -9; x <= 9; x++) for (let z = -6; z <= 6; z++) { const d = Math.hypot(x / 9.4, z / 6.4); if (d <= 1) { g.set(x, 0, z, d > 0.82 ? 0xf2f4fa : (x + z + 40) % 7 === 0 ? 0xc6ccd8 : 0xaab2c2); if (d > 0.86) g.set(x, 1, z, 0xdfe4ee); } } g.box(-11, 1, -1, -10, 1, 1, GOLD).box(10, 1, -1, 11, 1, 1, GOLD); },
  goblet(g, col = 0x94d2f4) { g.box(-2, 0, -2, 2, 0, 2, (x, y, z) => (Math.abs(x) + Math.abs(z) < 4 ? pale(col, 0.5) : null)).box(0, 1, 0, 0, 3, 0, 0xffffff); for (let y = 4; y <= 9; y++) for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) { const d = Math.hypot(x, z), r = y === 4 ? 1.6 : 2.7; if (d <= r + 0.2 && (d > r - 1 || y === 4)) g.set(x, y, z, y === 9 ? 0xffffff : x < 0 && z > 0 ? glow(pale(col, 0.4)) : col); } },
  lantern(g) { g.box(-3, 0, -3, 3, 0, 3, 0x8a6a2a).box(-3, 9, -3, 3, 9, 3, 0x8a6a2a).box(-2, 10, -2, 2, 11, 2, 0xb08a3c).box(-1, 12, 0, 1, 14, 0, (x, y) => (x === 0 && y === 13 ? null : 0x8a6a2a)); g.box(-2, 1, -2, 2, 8, 2, (x, y, z) => (Math.abs(x) < 2 && Math.abs(z) < 2 ? glow(0xfff0b0) : Math.abs(x) === 2 && Math.abs(z) === 2 ? 0x8a6a2a : glow(0xffc860))); },
  door(g, col = 0x5a4a78) { g.box(-8, 0, -1, 8, 33, 1, (x, y) => (Math.abs(x) >= 7 || y >= 32 ? 0xb08a3c : (Math.abs(x) <= 5 && Math.abs(x) >= 1 && ((y > 4 && y < 14) || (y > 17 && y < 29)) ? dark(col, 0.25) : planks(col)(x, y, 0)))); g.box(5, 15, 2, 6, 16, 3, GOLD).box(5, 15, -3, 6, 16, -2, GOLD); },
  sidetable(g, col = 0x7a5a3a) { g.box(-14, 13, -8, 14, 14, 8, (x, y, z) => (y === 14 ? (Math.abs(x) > 12 || Math.abs(z) > 6 ? 0xe8e2f0 : 0xf8f6ff) : planks(col)(x, y, z))); for (const x of [-14, 14]) g.box(x - (x > 0 ? 0 : -1), 10, -8, x, 13, 8, 0xe8e2f0); for (const x of [-12, 12]) for (const z of [-6, 6]) g.box(x, 0, z, x + 1, 12, z + 1, dark(col, 0.2)); },
  candle(g) { g.box(-3, 0, -3, 3, 0, 3, 0x8a6a2a).box(-1, 1, -1, 1, 9, 1, (x, y, z) => (h3(x, y, z) < 0.15 ? 0xd8ccae : 0xf2ead4)).set(2, 7, 0, 0xf2ead4).set(2, 6, 0, 0xf2ead4).set(0, 10, 0, 0x2a2018); },
  flame(g) { g.box(-1, 0, -1, 1, 2, 1, glow(0xffa030)).box(0, 1, 0, 0, 5, 0, glow(0xfff0a0)).set(0, 6, 0, glow(0xffc050)); },
  rune(g, col = 0x5a5e70) { g.box(-6, 0, -3, 6, 17, 3, (x, y, z) => (y > 14 && Math.abs(x) > 19 - y ? null : h3(x, y, z) < 0.14 ? dark(col, 0.2) : h3(x, y, z) > 0.92 ? 0x6a8a50 : col)); g.box(-7, 0, -4, 7, 1, 4, dark(col, 0.25)); },
};
// little soldiers for the test of command, eight to the metre: kind 0 spears, 1 horse, 2 bows
for (const [name, kind] of [['spears', 0], ['horse', 1], ['bows', 2]]) P[name] = (g, col = 0x2a5ab0) => {
  const y = kind === 1 ? 6 : 0;
  if (kind === 1) { const c = 0x6a4428; g.box(-1, 4, -4, 1, 7, 3, c).box(-1, 7, 3, 1, 10, 5, c).box(0, 8, 6, 0, 9, 7, c).box(0, 8, 2, 0, 11, 3, 0x2a1a10).box(0, 3, -6, 0, 7, -5, 0x2a1a10); for (const x of [-1, 1]) for (const z of [-3, 3]) g.box(x, 0, z, x, 3, z, dark(c, 0.2)); g.box(-2, 5, -2, 2, 7, 1, col); }
  if (kind !== 1) for (const x of [-1, 1]) g.box(x, 0, 0, x, 2, 1, 0x3a2c22);
  g.box(-2, y + 3, -1, 2, y + 6, 1, (x, a) => (a === y + 4 ? 0x4a3420 : col)); g.box(-3, y + 4, 0, -3, y + 6, 0, dark(col, 0.2)).box(3, y + 4, 0, 3, y + 6, 0, dark(col, 0.2));
  g.box(-1, y + 7, -1, 1, y + 9, 1, 0xe8bc94).box(-1, y + 9, -1, 1, y + 10, 1, kind === 2 ? dark(col, 0.25) : IRON).set(-1, y + 8, 2, 0x201810).set(1, y + 8, 2, 0x201810);
  if (kind === 0) { g.box(4, 0, 1, 4, 14, 1, WOOD).box(4, 15, 1, 4, 17, 1, 0xdfe4ec); g.box(-4, 2, 2, -1, 6, 2, (x, a) => (a === 4 ? GOLD : col)); }
  if (kind === 1) { g.box(4, y + 4, -5, 4, y + 4, 9, WOOD).set(4, y + 4, 10, 0xdfe4ec).set(4, y + 5, 7, 0xf0e0a0); }
  if (kind === 2) { for (let k = -4; k <= 4; k++) g.set(3, y + 5 + k, 4 - Math.round(k * k / 7), 0x9a6a38); g.box(-1, y + 3, -2, 1, y + 8, -2, 0x7a4a28).set(0, y + 9, -2, 0xf0ead8); }
};
const SCALE = { spears: 1 / 8, horse: 1 / 8, bows: 1 / 8 };

const CACHE = new Map();
export const PROP_IDS = Object.keys(P);
export function propGeo(id, col) {
  const k = id + ':' + (col ?? '') + (VX.LOOK.vivid ? 'v' : 'l');
  let G = CACHE.get(k);
  if (!G) { const g = new VX.Grid(); P[id](g, col); G = VX.meshGrid(g, SCALE[id] || S, {}); CACHE.set(k, G); }
  return G;
}
// o.scale; a group of the prop's meshes, lit ones and burning ones
export function prop(id, col, o = {}) {
  const G = propGeo(id, col), g = new THREE.Group(), inner = VX.meshPair(G);
  g.add(inner); if (o.scale) inner.scale.setScalar(o.scale);
  return g;
}

// What a thing of a craft or of the market looks like (data/trialwords.js names them by item).
const PART = { enfine_herb: 'herb', salt: 'heap', bone_dust: 'heap', lich_dust: 'heap', mushroom: 'shroom', holy_water: 'vial', unholy_water: 'vial', raw_meat: 'vial', ember_core: 'coal', iron_ingot: 'ingot', steel_ingot: 'ingot', mithril_ingot: 'ingot', leather: 'bolt_cloth', cloth: 'bolt_cloth', silk: 'bolt_cloth', glassware: 'glass', wood: 'planks', stone: 'lump', iron_ore: 'lump', mithril_ore: 'lump', dark_salve: 'lump', gemstone: 'gem', tome_mana_sight: 'scroll', dragon_scale: 'scale', storm_glass: 'shard', rime_shard: 'shard', wolf_pelt: 'tuft', bone: 'pin', ectoplasm: 'wisp', spices: 'sacks' };
export const partProp = (item, theme) => (theme === 'runes' ? 'runechip' : PART[item] || 'lump');
// A little picture of a prop, drawn once by the game's own renderer: an image URL. (The page's canvas is drawn on for
// it, so ask while something covers the page.)
const PICS = new Map(); let PS = null;
export function propPic(gl, id, col, px = 132, bg = 0x1b1428) {
  const k = id + ':' + (col ?? '') + ':' + bg; if (PICS.has(k)) return PICS.get(k);
  if (!PS) { PS = { sc: new THREE.Scene(), cam: new THREE.PerspectiveCamera(26, 1, 0.1, 50) }; const d = new THREE.DirectionalLight(0xfff2e0, 2.6); d.position.set(2, 4, 3); PS.sc.add(d, new THREE.HemisphereLight(0xdfe8ff, 0x5a4a5a, 1.7)); }
  const o = prop(id, col), box = new THREE.Box3().setFromObject(o), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), r = Math.max(s.x, s.y, s.z) * 0.62, dist = r / Math.tan(13 * Math.PI / 180);
  o.rotation.y = -0.5; PS.sc.background = new THREE.Color(bg); PS.sc.add(o); PS.cam.position.set(c.x * 0.8, c.y + dist * 0.42, c.z + dist * 0.92); PS.cam.lookAt(0, c.y, 0);
  const pr = gl.getPixelRatio(), size = Math.min(px, Math.floor(Math.min(gl.domElement.width, gl.domElement.height))), vp = gl.getViewport(new THREE.Vector4()), css = size / pr;
  gl.setViewport(0, 0, css, css); gl.setScissor(0, 0, css, css); gl.setScissorTest(true); gl.render(PS.sc, PS.cam); gl.setScissorTest(false); gl.setViewport(vp);
  const cv = document.createElement('canvas'); cv.width = cv.height = size; cv.getContext('2d').drawImage(gl.domElement, 0, gl.domElement.height - size, size, size, 0, 0, size, size);
  PS.sc.remove(o); const url = cv.toDataURL('image/png'); PICS.set(k, url); return url;
}
