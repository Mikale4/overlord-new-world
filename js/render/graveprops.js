// What stands for Hellsing's own classes in the pictures of the classes (data/classpics.js): graves and what gets out of
// them, blood, silver, and the way down. Drawn like render/classprops.js's (facing +x, +z up, y across), each this
// game's own.
import { VX } from './vox.js';

const glow = VX.glow, TAU = Math.PI * 2, H = VX.hash3;
const SILVER = [0x7c8494, 0xb8c0cc, 0xf0f4fa], IRON = [0x2c2e36, 0x4a4e58, 0x7a808c], GOLD = [0x9a7414, 0xd4a82a, 0xf8e070], WOOD = [0x3a2218, 0x5a3624, 0x7c4e34], BONE = [0x9c927c, 0xd8ceb6, 0xf4ecd8], RED = [0x5a0610, 0xb01424, 0xf04050];
const tube = (g, a, b, r0, r1, c) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 1.5) || 1; for (let i = 0; i <= n; i++) { const t = i / n, r = r0 + (r1 - r0) * t; g.ell(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, r, r, r, typeof c === 'function' ? c : t > 2 ? 0 : c); } };
const line = (g, P, r0, r1, c) => { for (let i = 0; i < P.length - 1; i++) tube(g, P[i], P[i + 1], r0 + (r1 - r0) * (i / (P.length - 1)), r0 + (r1 - r0) * ((i + 1) / (P.length - 1)), c); };
// a tongue of fire standing on (y, z), w wide and h tall: pale at the heart
const FIRE = { hell: [0x9a1408, 0xff5a14, 0xffd860], grave: [0x0a6a48, 0x30e090, 0xd8ffe0], red: [0x700818, 0xff3040, 0xffb0a0], gold: [0xb07010, 0xffc030, 0xfff8c0], blue: [0x2040a0, 0x60b0ff, 0xe8f8ff], violet: [0x501890, 0xb060ff, 0xf0d8ff], pink: [0x90205a, 0xff70b8, 0xffe0f0], orange: [0xa04008, 0xff9030, 0xfff0b0] };
const fire = (g, x, y, z, w, h, m = 'hell', lean = 0) => { const [a, b, c] = FIRE[m] || FIRE.hell; for (let k = 0; k <= h; k++) { const t = k / h, r = w * Math.sin(Math.PI * Math.min(1, 0.32 + t * 0.68)) * (1 - t * 0.25), Y = y + Math.sin(t * 5 + y) * w * 0.28 * t + lean * t * h; for (let j = -Math.ceil(r); j <= r; j++) { const q = Math.abs(j) / Math.max(0.6, r); if (q > 1) continue; const c0 = q > 0.72 || t > 0.86 ? a : q > 0.36 || t > 0.55 ? b : c; for (let X = 0; X <= (q < 0.6 ? 1 : 0); X++) g.set(x + X, Math.round(Y + j), z + k, glow(c0)); } } };
// a chain along points, link by link
const chain = (g, P, c = SILVER, s = 1) => { let n = 0; for (let i = 0; i < P.length - 1; i++) { const [a, b] = [P[i], P[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), m = Math.max(1, Math.round(L / (3 * s))); for (let k = 0; k < m; k++, n++) { const t = (k + 0.5) / m, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t, an = Math.atan2(b[2] - a[2], b[1] - a[1]); for (let q = 0; q < 14; q++) { const w = (q / 14) * TAU, u = Math.cos(w) * 2.3 * s, v = Math.sin(w) * 1.5 * s, col = c[q > 1 && q < 6 ? 2 : q > 8 ? 0 : 1]; if (n & 1) g.set(x + v * 0.8, y + Math.cos(an) * u, z + Math.sin(an) * u, col); else g.set(x, y + Math.cos(an) * u - Math.sin(an) * v, z + Math.sin(an) * u + Math.cos(an) * v, col); } } } };
const skull = (g, y, z, k = 1, eye = 0xff3020, x = 0) => { g.ell(x, y, z, 3.6 * k, 4 * k, 3.8 * k, (X, Y, Z) => (H(X, Y, Z) < 0.1 ? BONE[0] : BONE[1])); g.box(x - k, y - 2.2 * k, z - 5.6 * k, x + 2.6 * k, y + 2.2 * k, z - 2.6 * k, (X, Y, Z) => (Z < z - 4 * k && ((Y - y + 20) | 0) % 2 ? BONE[0] : BONE[1])); for (const s of [-1, 1]) g.ell(x + 3.1 * k, y + s * 1.7 * k, z - 0.4 * k, 1 * k, 1.1 * k, 1.1 * k, (X) => (X > x + 3.4 * k ? glow(eye) : 0x140c10)); g.set(x + 3.6 * k, y, z - 2 * k, 0x20161a); };
// a six-sided coffin standing up, its lid's face toward us
const box6 = (g, o, y0 = 0, x0 = 0) => { for (let z = -20; z <= 20; z++) { const w = z > 9 ? 9 - (z - 9) * 0.42 : 9 - (9 - z) * 0.14; for (let y = -Math.round(w); y <= Math.round(w); y++) for (let x = -3; x <= 3; x++) { const e = Math.abs(y) >= Math.round(w) - 1 || Math.abs(z) >= 19; if (o.open && x > -2 && !e) continue; g.set(x + x0, y + y0, z, o.open && x === -2 && !e ? o.open(y, z) : e ? o.c[0] : x === 3 ? o.face?.(y, z) ?? ((y + 40) % 5 === 0 ? o.c[0] : H(y, z >> 2, 1) < 0.2 ? o.c[2] : o.c[1]) : o.c[1]); } } };
const cross = (g, x, y, z, k, c) => { g.box(x, y - 0.6 * k, z - 6 * k, x + 1, y + 0.6 * k, z + 4 * k, c); g.box(x, y - 3.4 * k, z, x + 1, y + 3.4 * k, z + 1.2 * k, c); };

export const GRAVE_PROPS = {
  rood(g) {
    // a hunter's cross in worked silver, a red stone where the arms meet
    const c = (x, y, z) => SILVER[x > 1 ? 2 : (y + z + 60) % 6 === 0 ? 0 : 1];
    g.box(-2, -2, -20, 2, 2, 16, c); g.box(-2, -11, 3, 2, 11, 7, c);
    for (const [y, z] of [[0, 17], [-12, 5], [12, 5], [0, -21]]) { g.ell(0, y, z, 2.4, 3.8, 3.8, c); g.ell(2, y, z, 1, 1.4, 1.4, SILVER[0]); }
    for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; g.set(0, Math.round(Math.cos(a) * 7), Math.round(5 + Math.sin(a) * 7), SILVER[2]); g.set(1, Math.round(Math.cos(a) * 7), Math.round(5 + Math.sin(a) * 7), SILVER[0]); }
    g.ell(3, 0, 5, 1.8, 2.6, 2.6, (x, y, z) => glow(y < 0 && z > 5 ? 0xff9098 : 0xe01830));
  },
  round(g, m) {
    // one cartridge, standing: silver, gold, or already alight
    const tip = m === 'gold' ? GOLD : m === 'fire' ? [0x8a1408, 0xff6a18, 0xffe080] : SILVER, lit = m === 'fire';
    for (let z = -18; z <= 18; z++) { const r = z < -15 ? 6 : z < 4 ? 5 : 5 * Math.sqrt(Math.max(0, 1 - ((z - 4) / 15) ** 2)); for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) { const q = Math.hypot(x, y); if (q > r) continue; const c = z < 4 ? (z === -14 || z === 3 ? 0x6a4a12 : y < -2 ? 0xf0d070 : y > 2 ? 0x8a6418 : 0xc89a30) : tip[y < -1 ? 2 : y > 2 ? 0 : 1]; g.set(x, y, z, lit && z >= 4 ? glow(c) : c); } }
    cross(g, 5, 0, -4, 0.8, lit ? glow(0xffb040) : SILVER[2]);
    if (lit) for (const [y, h] of [[-5, 9], [0, 14], [5, 8]]) fire(g, 1, y, 14, 3, h, 'hell');
  },
  sunrise(g) {
    // the first light over the edge of the world, and a gravestone's shadow in it
    for (let i = 0; i < 13; i++) { const a = (i / 12) * Math.PI, l = i % 2 ? 16 : 23; for (let r = 11.5; r < l; r += 0.5) { const w = (1 - (r - 11.5) / (l - 11.5)) * 1.6; g.box(-1, Math.cos(a) * r - w * Math.sin(a), -8 + Math.sin(a) * r, -1, Math.cos(a) * r + w * Math.sin(a), -8 + Math.sin(a) * r, glow(i % 2 ? 0xffb050 : 0xffe890)); } }
    for (let y = -10; y <= 10; y++) for (let z = 0; z <= 10; z++) if (Math.hypot(y, z) <= 10.3) g.box(-1, y, z - 8, 0, y, z - 8, glow(Math.hypot(y, z) < 6 ? 0xfffbe0 : z > 5 ? 0xffe070 : 0xffa848));
    for (let y = -24; y <= 24; y++) g.box(0, y, -13 + Math.round(Math.sin(y * 0.3) * 0.8), 2, y, -9 + Math.round(Math.sin(y * 0.22) * 1.2), (x, Y, z) => (z > -10 ? 0x4a3a48 : 0x2a2030));
    g.box(2, -3, -9, 3, 3, -3, 0x241c2a); g.ell(2.5, 0, -3, 0.8, 3.4, 3, 0x241c2a);
  },
  chain(g) {
    // consecrated chain, coiled, a hook at one end and a red weight at the other
    const P = []; for (let i = 0; i <= 34; i++) { const a = i / 34 * TAU * 2.1, r = 6 + i * 0.32; P.push([i * 0.12 - 2, Math.cos(a) * r, Math.sin(a) * r * 0.9]); }
    chain(g, P, SILVER, 1.1); const e = P[34]; chain(g, [e, [2, e[1] + 3, e[2] - 8], [2, e[1] + 1, e[2] - 15]], SILVER, 1.1);
    g.ell(2, e[1] + 1, e[2] - 20, 3.4, 3.4, 4.4, (x, y, z) => (z > e[2] - 17 ? SILVER[1] : y < e[1] ? RED[2] : RED[1])); cross(g, 5, e[1] + 1, e[2] - 20, 0.5, SILVER[2]);
    line(g, [[-2, 6, 0], [0, 1, 3], [1, -4, 0], [1, -3, -5], [1, 1, -6]], 1.5, 0.6, SILVER[2]);
  },
  cage(g) {
    // four chains from nowhere, and what they hold: a red thing with its head down
    g.ell(0, 0, -2, 4, 5, 8, (x, y, z) => (H(x, y, z) < 0.2 ? RED[0] : 0x7a1018)); g.ell(1, 0, 8, 3.6, 4, 4, 0x8a1420); for (const s of [-1, 1]) { g.ell(4.4, s * 1.7, 8, 0.8, 1, 0.8, glow(0xffd040)); tube(g, [0, s * 4, 3], [0, s * 10, 8], 1.7, 1.2, 0x7a1018); line(g, [[0, s * 2, 11], [0, s * 5, 15], [0, s * 4, 19]], 1.4, 0.4, 0x2a1418); tube(g, [0, s * 3, -8], [0, s * 5, -16], 2, 1.6, 0x5a0c14); }
    for (const [y, z] of [[-24, 20], [24, 20], [-24, -18], [24, -18]]) chain(g, [[2, y, z], [3, y * 0.34, z * 0.3 + 2]], SILVER, 0.9);
    for (const z of [-5, 1, 6]) { const P = []; for (let i = 0; i <= 16; i++) { const a = (i / 16 - 0.5) * Math.PI * 1.2; P.push([Math.cos(a) * 5.5, Math.sin(a) * 6.5, z + Math.sin(a * 2)]); } chain(g, P, [0xb09020, 0xf0d060, 0xfff4b0], 0.7); }
  },
  syringe(g, m) {
    const c = m === 'blood' ? RED : [0x5a7a90, 0xb8e0f0, 0xffffff];
    for (let z = -8; z <= 9; z++) for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) { const q = Math.hypot(x, y); if (q <= 4.4) g.set(x, y, z, q > 3.4 ? (z % 4 === 0 && y > 0 && x > 2 ? 0x30343c : 0xd8e8f0) : c[y < 0 ? 2 : 1]); }
    for (let z = -8; z <= 4; z++) for (let y = -3; y <= 3; y++) g.set(4, y, z, glow(c[y < -1 ? 2 : 1]));
    g.box(-5, -5, 9, 5, 5, 11, SILVER[1]); g.box(-1, -1, 11, 1, 1, 19, SILVER[1]); g.box(-3, -5, 19, 3, 5, 21, SILVER[2]); g.box(-3, -3, -11, 3, 3, -9, SILVER[1]); g.box(-1, -1, -14, 1, 1, -12, SILVER[2]); g.box(0, 0, -23, 0, 0, -15, SILVER[2]);
    g.ell(0, 0, -25, 0.9, 0.9, 1.2, glow(c[1]));
  },
  beak(g) {
    // the plague doctor's long face
    g.ell(-1, 0, 4, 7, 8, 9, (x, y, z) => (z > 9 ? 0x1c1a20 : H(x, y >> 1, z >> 1) < 0.18 ? 0x3a2c28 : 0x4c3a32));
    for (let i = 0; i <= 26; i++) { const t = i / 26, r = 4.4 * (1 - t) + 0.5; g.ell(5 + t * 3, -2 - t * 13, 0 - t * 11 - Math.sin(t * 3) * 1.5, r, r, r, (x, y, z) => (((i / 5) | 0) % 2 && t < 0.8 ? 0x3a2a24 : 0x6a5040)); }
    for (const [y, x] of [[4.5, 4.6], [-3.6, 5.4]]) { g.ell(x, y, 5, 1.8, 3, 3, SILVER[1]); g.ell(x + 1, y, 5, 1.4, 2, 2, glow(0x70f0a0)); }
    for (let y = -13; y <= 13; y++) for (let x = -13; x <= 13; x++) if (Math.hypot(x, y) <= 13) g.box(x, y, 12, x, y, 13, 0x201c26); g.box(-6, -7, 13, 6, 7, 21, (x, y, z) => (z < 16 ? 0x7a1420 : 0x201c26));
    for (let k = 0; k < 9; k++) g.box(5, -5 + k, -4 - (k % 2), 5, -5 + k, -4, 0x20181c);
  },
  gravehand(g) {
    // somebody is getting up
    for (let y = -20; y <= 20; y++) for (let x = -6; x <= 6; x++) { const h = 5 * Math.sqrt(Math.max(0, 1 - (y / 21) ** 2 - (x / 9) ** 2)) + H(x, y, 3) * 2; for (let z = -20; z <= -18 + h; z++) g.set(x, y, z, z > -19 + h && H(x, y, 5) < 0.35 ? 0x5a7a3a : H(x, y, z) < 0.25 ? 0x3a2a1e : 0x56402c); }
    const s = (x, y, z) => (H(x, y, z) < 0.16 ? 0x6a7868 : y < 0 ? 0xb0bca8 : 0x8c9a86);
    tube(g, [0, 1, -16], [0, 0, 2], 3.6, 3, s); g.ell(0, 0, 6, 2.6, 5.4, 5, s); for (let k = 0; k < 3; k++) g.box(-4, -4, -7 + k * 2, 4, 4, -7 + k * 2, (x, y) => (Math.hypot(x, y) < 4.2 ? 0x3a2c30 : -1));
    for (const [y, a, l] of [[-5, -0.5, 9], [-2, -0.16, 12], [1.6, 0.1, 12], [5, 0.42, 10]]) { const k = [1, y + Math.sin(a) * l * 0.6, 10 + Math.cos(a) * l * 0.55]; tube(g, [0, y, 9], k, 1.5, 1.4, s); tube(g, k, [4, k[1] + Math.sin(a) * l * 0.3, k[2] + l * 0.38], 1.3, 0.8, s); g.set(5, Math.round(k[1] + Math.sin(a) * l * 0.32), Math.round(k[2] + l * 0.42), 0x2a2020); }
    line(g, [[1, 5, 3], [3, 9, 6], [4, 10, 10]], 1.7, 0.9, s);
  },
  heart(g) {
    // a heart that has been stopped before, sewn up and beating
    const c = (x, y, z) => (H(x, y >> 1, z >> 1) < 0.16 ? RED[0] : y < -3 && z > 2 ? RED[2] : RED[1]);
    for (let z = -15; z <= 11; z++) for (let y = -14; y <= 14; y++) for (let x = -5; x <= 5; x++) { const v = z < 0 ? Math.abs(y) < 13 * (1 - (-z / 15) ** 1.4) : Math.min(Math.hypot((y - 6) / 7.6, (z - 2) / 8.4), Math.hypot((y + 6) / 7.6, (z - 2) / 8.4)) < 1; if (v && Math.abs(x) < 5.5 - Math.abs(y) * 0.2) g.set(x, y, z, c(x, y, z)); }
    tube(g, [0, -2, 9], [0, -5, 18], 2.6, 2, 0x8a1420); tube(g, [0, 4, 9], [0, 9, 16], 2, 1.6, 0x5a3a70);
    for (let k = 0; k < 9; k++) { const y = -7 + k * 1.7, z = 5 - k * 2; g.set(6, Math.round(y), Math.round(z), 0x1a1014); g.set(5, Math.round(y), Math.round(z), 0x1a1014); for (let q = -2; q <= 2; q++) g.set(6, Math.round(y + q * 0.7), Math.round(z + q * 0.7), 0xe8e0c8); }
    for (let k = 0; k < 3; k++) for (let a = 0; a < 26; a++) { const t = (a / 26 - 0.5) * 1.3; for (const s of [-1, 1]) g.set(-3, Math.round(s * Math.cos(t) * (17 + k * 3)), Math.round(Math.sin(t) * (15 + k * 3)), glow(k ? 0x8a1420 : 0xff4050)); }
  },
  coffin(g, m) {
    if (m === 'iron') { box6(g, { c: IRON, face: (y, z) => ((z + 40) % 10 === 0 ? 0x2c2e36 : Math.abs(y) === 5 && (z + 40) % 10 === 5 ? 0xa8b0bc : null) }); g.box(3, -5, 9, 5, 5, 12, IRON[0]); g.box(5, -4, 10, 5, 4, 11, glow(0xff4030)); for (const z of [-12, 0]) g.box(3, -9, z, 5, 9, z + 2, IRON[2]); g.box(5, -2, -8, 6, 2, -3, IRON[0]); return; }
    if (m === 'open') { box6(g, { c: WOOD, open: (y, z) => glow(Math.hypot(y, z * 0.6) < 5 ? 0xfffbe0 : Math.hypot(y, z * 0.6) < 9 ? 0xffe090 : 0xffa850) }); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; for (let r = 24; r < 24 + (i % 2 ? 4 : 8); r += 0.5) g.set(-4, Math.round(Math.cos(a) * r * 0.62), Math.round(Math.sin(a) * r * 0.95), glow(0xffd080)); } for (let k = -16; k <= 16; k++) for (let j = 0; j <= 9; j++) g.box(0 + j * 0.4, 12 + j + Math.abs(k) * 0.08, k - 2, 1 + j * 0.4, 12 + j + Math.abs(k) * 0.08, k - 2, j === 0 || j === 9 || Math.abs(k) > 14 ? WOOD[0] : WOOD[1]); return; }
    box6(g, { c: WOOD }); cross(g, 4, 0, 6, 1.3, GOLD[1]);
    if (m === 'chained') { chain(g, [[5, -11, 12], [6, 0, 5], [5, 11, -3]], SILVER, 1); chain(g, [[5, 11, 12], [7, 0, 5], [5, -11, -3]], SILVER, 1); chain(g, [[5, -10, -13], [6, 0, -14], [5, 10, -13]], SILVER, 1); g.box(6, -3, 1, 8, 3, 7, GOLD[1]); g.box(9, -1, 3, 9, 0, 5, 0x1a1210); for (let a = 0; a < 14; a++) g.set(7, Math.round(Math.cos(a / 13 * Math.PI) * 3), Math.round(7 + Math.sin(a / 13 * Math.PI) * 4), SILVER[1]); }
  },
  shade(g, m) {
    // what is left of someone when only the grudge gets up
    const w = m === 'wrath', c = w ? [0x2a0a10, 0x4a1018, 0x7a1a20] : [0x2a303c, 0x46505f, 0x6c7888], e = w ? 0xffd040 : 0xa0e8ff;
    for (let z = -22; z <= 6; z++) { const t = (6 - z) / 28, r = 7 + t * 4, rag = z < -12 ? (H(z, 1, 2) * 0.5 + (-12 - z) / 14) : 0; for (let a = 0; a < 56; a++) { const q = a / 56 * TAU; if (H(a >> 1, z >> 2, 7) < rag) continue; for (const k of [1, 0.8]) g.set(Math.round(Math.cos(q) * r * 0.6 * k), Math.round(Math.sin(q) * r * k + Math.sin(z * 0.3) * 1.5 * t), z, c[(a + (z >> 2)) % 7 === 0 ? 0 : a % 9 < 2 ? 2 : 1]); } }
    g.ell(0, 0, 11, 7, 8, 8.6, (x, y, z) => (x > 2 && Math.hypot(y, z - 10) < 5.4 ? -1 : H(x, y, z) < 0.15 ? c[2] : c[1])); g.ell(2, 0, 10, 3, 5, 5, 0x0c0a10); for (const s of [-1, 1]) { g.ell(5, s * 2.4, 10.6, 0.8, 1.3, 0.8, glow(e)); tube(g, [2, s * 8, 3], [6, s * 14, -2], 2.8, 1.8, c[1]); for (let k = -1; k <= 1; k++) tube(g, [6, s * 14, -2], [8, s * 16 + k * 1.6, -8 - (k ? 0 : 1)], 0.8, 0.4, w ? 0x1a080c : 0x90a0b0); }
    if (w) { for (const [y, h] of [[-9, 13], [-4, 18], [2, 21], [7, 15]]) fire(g, -4, y, 10, 3.4, h, 'red'); for (const s of [-1, 1]) { tube(g, [7, s * 15, -6], [9, s * 21, 14], 0.9, 0.5, SILVER[2]); tube(g, [7, s * 15, -9], [7, s * 15, -5], 1.1, 1.1, WOOD[0]); } }
  },
  pierced(g) {
    // five swords in, and still grinning
    skull(g, 0, 1, 2.3, 0xff4030);
    for (const [a, b] of [[[-3, -14, 24], [0, 5, -12]], [[-3, 15, 23], [0, -6, -10]], [[2, -24, 6], [0, 13, -2]], [[2, 24, 9], [0, -12, -4]], [[-1, 1, 28], [0, 0, -16]]]) { const at = (t) => a.map((v, i) => v + (b[i] - v) * t); tube(g, at(0.16), at(1), 1, 0.6, SILVER[1]); tube(g, at(0), at(0.14), 1, 1, 0x4a1820); g.ell(...at(0), 1.6, 1.6, 1.6, GOLD[1]); const [, y, z] = at(0.16), q = Math.atan2(b[2] - a[2], b[1] - a[1]) + Math.PI / 2; for (let k = -4; k <= 4; k++) g.box(at(0.16)[0], y + Math.cos(q) * k, z + Math.sin(q) * k, at(0.16)[0] + 1, y + Math.cos(q) * k, z + Math.sin(q) * k, GOLD[1]); }
  },
  pitgate(g, m) {
    // the black gate: ajar, or thrown wide with everything behind it looking out
    const wide = m === 'wide', gap = wide ? 11 : 3;
    for (let z = -20; z <= 18; z++) for (let y = -13; y <= 13; y++) { if (z > 6 && Math.hypot(y / 13, (z - 6) / 12) > 1) continue; const q = Math.abs(y) / gap; g.set(-4, y, z, glow(q < 0.5 ? 0xffd060 : q < 1 ? 0xff6a20 : z < -8 ? 0xc02810 : 0x8a1408)); }
    for (const s of [-1, 1]) { for (let z = -21; z <= 20; z++) g.box(-4, s * 14, z, 2, s * 18, z, (x, y, Z) => ((Z + 40) % 6 === 0 ? 0x1a181e : H(x, y, Z >> 1) < 0.2 ? 0x4a464e : 0x34313a)); g.box(-5, s * 13, 20, 3, s * 19, 22, 0x4a464e); skull(g, s * 16, 27, 1, 0xff5020, 0); }
    for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI; g.box(-3, Math.cos(a) * 14.5, 7 + Math.sin(a) * 13, 1, Math.cos(a) * 14.5, 9 + Math.sin(a) * 13, 0x34313a); }
    // the leaves: bars with points, swung out by how wide it stands
    for (const s of [-1, 1]) for (let k = 0; k <= 5; k++) { const t = k / 5, out = wide ? t * 9 : t * 2.4, y = s * (13 - t * (wide ? 3 : 10)); for (let z = -20; z <= 10 + Math.round((1 - t) * (wide ? 0 : 0) + t * 5); z++) g.box(out - 1, y, z, out, y, z, 0x1c1a22); g.set(out, y, 17, 0x6a6472); if (k < 5) for (const z of [-14, 0, 8]) tube(g, [out, y, z], [out + (wide ? 1.8 : 0.5), s * (13 - (t + 0.2) * (wide ? 3 : 10)), z], 0.6, 0.6, 0x2a2732); }
    if (wide) { for (const [y, z, k] of [[-5, -2, 1], [4, 4, 1.2], [0, -12, 0.9]]) for (const s of [-1, 1]) g.ell(-2, y + s * 1.6 * k, z, 0.8, 1 * k, 0.8 * k, glow(0xfff8c0)); for (const [y, z] of [[-6, -14], [6, -10], [1, 8]]) { tube(g, [-3, y, z], [6, y * 1.2, z + 3], 1.5, 1.1, 0x240c10); for (let k = -1; k <= 1; k++) tube(g, [6, y * 1.2, z + 3], [10, y * 1.2 + k * 2.4, z + 3 - Math.abs(k)], 0.8, 0.4, 0x240c10); } }
  },
  key(g, m) {
    const c = m === 'bone' ? BONE : IRON;
    for (let i = 0; i < 70; i++) { const a = i / 70 * TAU; for (const r of [7, 6]) g.box(-1, Math.cos(a) * r, 13 + Math.sin(a) * r, 1, Math.cos(a) * r, 13 + Math.sin(a) * r, c[r === 7 ? 1 : 2]); }
    skull(g, 0, 14, 0.9, m === 'bone' ? 0x60ffa0 : 0xff4020, -1); tube(g, [0, 0, 6], [0, 0, -21], 1.9, 1.9, (x, y) => c[y < 0 ? 2 : 1]); for (const z of [5, 1]) g.ell(0, 0, z, 2.9, 2.9, 1, c[0]);
    g.box(-1, 1, -21, 1, 9, -19, c[1]); g.box(-1, 1, -15, 1, 7, -13, c[1]); g.box(-1, 7, -19, 1, 9, -16, c[2]); g.box(-1, 5, -13, 1, 7, -10, c[2]);
  },
  ferry(g, m) {
    // the boat, the lantern, and whether anyone is in it
    const d = m === 'damned', L = d ? 0x50ff9a : 0xffc860;
    for (let y = -22; y <= 22; y++) { const t = y / 22, up = Math.abs(t) ** 3 * 13, w = 6 * Math.sqrt(1 - Math.min(0.96, t * t * 0.9)); for (let z = 0; z <= 6; z++) for (const x of [-w * (0.6 + z * 0.07), w * (0.6 + z * 0.07)]) g.box(x, y, -12 + up + z, x + 0.5, y, -12 + up + z, z === 6 ? 0x6a5a48 : (z + (y >> 3)) % 3 === 0 ? 0x241c1a : 0x3c302a); g.box(-w * 0.6, y, -12 + up, w * 0.6, y, -12 + up, 0x241c1a); }
    tube(g, [0, 19, 0], [0, 21, 22], 0.9, 0.8, 0x4a3a2c); line(g, [[0, 21, 22], [0, 17, 24], [0, 14, 21]], 0.8, 0.6, 0x4a3a2c); g.box(-2, 12, 13, 2, 16, 19, (x, y, z) => (Math.abs(x) === 2 && Math.abs(y - 14) === 2 ? 0x20181c : glow(z > 15 ? L : 0xffffff))); g.box(-2, 12, 20, 2, 16, 20, 0x20181c);
    tube(g, [4, -20, -16], [4, -12, 20], 0.9, 0.9, 0x5a4634);
    if (d) for (const [y, z, k] of [[-9, 0, 1], [-1, 1, 1.15], [7, 0, 1], [-5, 7, 0.9], [4, 8, 0.95]]) skull(g, y, z, k, 0x50ff9a, 1); else { for (let z = -8; z <= 8; z++) { const r = 4.6 - Math.max(0, z) * 0.12; g.ell(0, -3, z, r * 0.8, r, 1, z % 5 === 0 ? 0x20242e : 0x323846); } g.ell(0, -3, 11, 3.6, 4, 4.4, (x, y, z) => (x > 1.6 && Math.abs(y + 3) < 2.4 && z < 13 ? 0x0c0c12 : 0x323846)); }
    for (let k = 0; k < 4; k++) for (let y = -26 + k; y <= 26 - k; y++) g.set(6 - k * 3, y, Math.round(-14 + Math.sin(y * 0.5 + k * 2) * 1.2), glow(d ? 0x2a8a60 : 0x3a6a8a));
  },
  chalice(g, m) {
    const sin = m === 'sin', c = sin ? [0x1c1822, 0x3a3044, 0x74608a] : GOLD, l = sin ? 0x9a40d0 : 0xe01830;
    for (let z = -20; z <= 16; z++) { const r = z < -16 ? 8 - (z + 20) * 0.8 : z < -2 ? 2.2 + (Math.abs(z + 9) < 2 ? 1.8 : 0) : 3.5 + Math.sqrt(Math.max(0, (z + 2) / 18)) * 8; for (let a = 0; a < 64; a++) { const t = a / 64 * TAU; for (const q of [r, r - 0.9]) g.set(Math.round(Math.cos(t) * q), Math.round(Math.sin(t) * q), z, c[Math.sin(t) < -0.3 ? 2 : Math.sin(t) > 0.55 ? 0 : 1]); } }
    for (let x = -10; x <= 10; x++) for (let y = -10; y <= 10; y++) if (Math.hypot(x, y) < 10.6) g.set(x, y, 15, glow(H(x, y, 1) < 0.2 ? 0xffffff : l));
    for (const [y, k] of [[-8, 9], [3, 14], [9, 7]]) for (let z = 0; z <= k; z++) g.box(Math.sqrt(Math.max(0, 118 - y * y)) + 0.3 - z * 0.25, y, 16 - z, Math.sqrt(Math.max(0, 118 - y * y)) + 1 - z * 0.25, y + (z < 3 ? 1 : 0), 16 - z, glow(l));
    if (sin) for (const [y, z] of [[-5, 20], [1, 24], [6, 19]]) { g.ell(0, y, z, 2, 2.3, 2.6, glow(0xc080f0)); for (const s of [-1, 1]) g.set(2, y + s, z, 0x1a0c24); g.set(2, y, z - 2, 0x1a0c24); } else for (const t of [-0.7, 0, 0.7]) g.ell(Math.cos(t) * 9.4, Math.sin(t) * 9.4, 6, 1.2, 1.4, 1.6, glow(0xff5060));
  },
  sevenfires(g) {
    // seven flames, each its own colour, about the first bite anyone took
    ['red', 'orange', 'gold', 'grave', 'blue', 'violet', 'pink'].forEach((m, i) => { const a = TAU / 4 - i / 7 * TAU, y = Math.round(Math.cos(a) * 17), z = Math.round(Math.sin(a) * 17); g.box(-1, y - 1, z - 6, 1, y + 1, z - 3, 0xe8e0cc); fire(g, 0, y, z - 3, 3.6, 10, m); });
    for (let k = 0; k < 90; k++) { const a = k / 90 * TAU; g.set(-2, Math.round(Math.cos(a) * 10), Math.round(Math.sin(a) * 10), glow(0x8a4060)); }
    g.ell(0, 0, -1, 5, 6.6, 6, (x, y, z) => (Math.hypot(y - 6.4, z - 1.4) < 3.9 ? -1 : Math.hypot(y - 6.4, z - 1.4) < 5 ? 0xf8ecc8 : z > 3 && Math.abs(y) < 1.5 ? 0x5a0a18 : y < -2 && z > 0 && x > 2 ? 0xff7080 : H(x, y, z) < 0.12 ? 0x8a0c1c : 0xc81830)); tube(g, [0, 0, 4], [0, 1.5, 9], 0.8, 0.6, 0x4a2e1c); g.ell(0, 4, 8, 0.9, 2.8, 1.4, 0x4a9a3a);
  },
  blooddrop(g, m) {
    const k = m === 'orbit' ? 0.72 : 1;
    for (let z = -13; z <= 20; z++) { const r = (z < 0 ? Math.sqrt(Math.max(0, 1 - (z / 13) ** 2)) : (1 - z / 20) ** 1.25) * 12 * k; for (let x = -12; x <= 12; x++) for (let y = -12; y <= 12; y++) { const q = Math.hypot(x, y); if (q <= r) g.set(x * 0.8, y, z * k, y < -r * 0.35 && x > r * 0.3 ? (y < -r * 0.5 && z < 2 && z > -8 ? glow(0xffd0d0) : RED[2]) : y > r * 0.5 ? RED[0] : RED[1]); } }
    if (m === 'orbit') { const at = (a, q) => { const u = Math.cos(a) * 21, v = Math.sin(a) * 7.5; return [Math.sin(a) * 13, u * Math.cos(q) - v * Math.sin(q), u * Math.sin(q) + v * Math.cos(q) - 1]; }; for (const q of [0.5, -0.62]) { for (let i = 0; i < 170; i++) if (i % 17 < 14) g.set(...at(i / 170 * TAU, q).map(Math.round), glow(i % 17 < 5 ? 0xff8088 : 0xd01c34)); for (const a of q > 0 ? [0.9, 3.4] : [2, 5.1]) g.ell(...at(a, q), 2.2, 2.2, 2.4, glow(0xff3048)); } } else for (const [y, z, r] of [[-14, 12, 2.4], [15, 3, 2], [13, 15, 1.4]]) g.ell(0, y, z, r, r, r * 1.2, RED[1]);
  },
  bloodblade(g) {
    // a sword nobody forged: blood, holding still
    for (let z = -10; z <= 24; z++) { const w = z > 17 ? (24 - z) * 0.42 : 2.6 + Math.sin(z * 0.9) * 0.6; for (let y = -Math.round(w); y <= Math.round(w); y++) g.box(-1, y, z, y === 0 ? 1 : 0, y, z, glow(y < 0 ? 0xff5060 : y === 0 ? 0xffa0a0 : 0xa01020)); }
    line(g, [[0, -9, -7], [0, -4, -10], [0, 0, -11], [0, 4, -10], [0, 9, -7]], 1.3, 1.3, 0x8a0c1a); tube(g, [0, 0, -12], [0, 0, -21], 1.4, 1.2, 0x5a0610); g.ell(0, 0, -23, 2.2, 2.2, 2.2, glow(0xff2038)); for (const [y, z] of [[4, 4], [-4, 10], [3, 14]]) { g.ell(0, y, z, 0.9, 0.9, 1.6, RED[1]); g.set(0, y, z - 4, RED[2]); }
  },
  fangs(g) {
    // the Thirst, from the wrong side of it
    for (let y = -18; y <= 18; y++) for (let z = -15; z <= 15; z++) { const q = Math.hypot(y / 18, z / (13 + Math.cos(y * 0.35) * 1.4)); if (q > 1) continue; g.box(-2, y, z, q > 0.82 ? 2 : q > 0.72 ? 0 : -1, y, z, q > 0.82 ? (z > 0 ? 0xb03040 : 0xd04858) : q > 0.72 ? 0x7a1424 : z < -4 && Math.abs(y) < 9 ? 0xc0404c : 0x16060a); }
    for (let i = -5; i <= 5; i++) { const fang = Math.abs(i) === 3, y = i * 2.5, top = 9.4 - Math.abs(i) * 0.5, l = fang ? 11 : 4; for (let k = 0; k <= l; k++) { const w = 1.2 * (1 - (k / l) ** (fang ? 1.2 : 4)); g.box(0, y - w, top - k, 2, y + w, top - k, fang && k > l - 3 ? glow(0xff3040) : BONE[2]); } for (let k = 0; k <= (Math.abs(i) === 2 ? 6 : 3); k++) { const w = 1.1 * (1 - k / 8); g.box(0, y - w, -9.6 + Math.abs(i) * 0.5 + k, 2, y + w, -9.6 + Math.abs(i) * 0.5 + k, BONE[2]); } }
    for (const s of [-1, 1]) { g.ell(2, s * 7.5, -5, 1.2, 1.2, 1.8, glow(0xff2038)); g.box(2, s * 7.5, -20, 2, s * 7.5, -15, glow(0xd01428)); }
  },
  tombstone(g) {
    const st = (x, y, z) => { const h = H(x, y >> 1, z >> 1); return z < -8 && h < 0.4 ? 0x5a7a46 : y < -8 && h < 0.35 ? 0x6a8a52 : h < 0.2 ? 0x6e7278 : h > 0.86 ? 0xa8acb2 : 0x8a8e94; };
    for (let z = -16; z <= 15; z++) for (let y = -11; y <= 11; y++) if (z < 5 || Math.hypot(y / 11.4, (z - 5) / 11) <= 1) g.box(-3, y, z, 3, y, z, st); g.box(-5, -14, -20, 5, 14, -17, st);
    cross(g, 3, 0, 8, 0.9, 0x3c4048); for (let k = 0; k < 4; k++) g.box(4, -7 + (k % 2), -2 - k * 3, 4, 7 - k, -2 - k * 3, 0x4c5058);
    line(g, [[4, 10, 9], [4, 8, 4], [4, 9, 0], [4, 7, -4]], 0.4, 0.4, 0x4a4e56);
    for (const y of [-17, -14, 14, 17]) for (let k = 0; k < 5; k++) g.set(3, y + (k >> 1) * Math.sign(y), -20 + k, 0x5a8a3a); g.ell(5, -7, -15, 1.6, 1.8, 1.8, 0xc02838); g.ell(5, -9, -16, 1.4, 1.4, 1.4, 0xe04858); g.box(5, -8, -20, 5, -8, -17, 0x3a6a2a);
  },
  spade(g) {
    tube(g, [0, 0, -6], [0, 0, 20], 1.4, 1.4, (x, y, z) => WOOD[y < 0 ? 2 : 1]); g.box(-1, -4, 20, 1, 4, 22, WOOD[1]); g.box(-1, -4, 22, 1, -3, 25, WOOD[1]); g.box(-1, 3, 22, 1, 4, 25, WOOD[1]); g.box(-1, -4, 25, 1, 4, 26, WOOD[2]);
    for (let z = -24; z <= -5; z++) { const w = z < -16 ? Math.sqrt(Math.max(0, 1 - ((-16 - z) / 9) ** 2)) * 7 : 7; for (let y = -Math.round(w); y <= Math.round(w); y++) g.box(Math.abs(y) > 5 ? 1 : 0, y, z, Math.abs(y) > 5 ? 2 : 1, y, z, z < -18 ? 0x4a3626 : Math.abs(y) >= Math.round(w) ? IRON[2] : H(y, z, 2) < 0.15 ? 0x6a4a30 : 0x646a76); }
    g.box(-1, -2, -8, 2, 2, -3, IRON[1]);
  },
  lantern(g) {
    for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI; g.box(0, Math.cos(a) * 7, 14 + Math.sin(a) * 8, 0, Math.cos(a) * 7, 15 + Math.sin(a) * 8, IRON[1]); }
    for (const [z, r] of [[14, 3], [13, 5], [12, 7], [-11, 7], [-12, 8]]) for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) if (Math.hypot(x, y) <= r + 0.3) g.set(x, y, z, IRON[z > 0 ? 1 : 0]);
    for (let z = -10; z <= 11; z++) for (let a = 0; a < 44; a++) { const t = a / 44 * TAU, x = Math.round(Math.cos(t) * 6), y = Math.round(Math.sin(t) * 6); if (a % 11 < 2) g.set(x, y, z, IRON[1]); else if (x < 0 || H(a, z, 1) < 0.1) g.set(x, y, z, glow(0xc88030)); }
    fire(g, 0, 0, -9, 3.6, 16, 'gold'); fire(g, 2, 0, -9, 2.4, 11, 'orange');
  },
  candle(g) {
    for (let z = -16; z <= 8; z++) for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) if (Math.hypot(x, y) <= 3.4) g.set(x, y, z, y < -1 ? 0xfff8e4 : y > 1 ? 0xc8bca0 : 0xe8dec8); for (const [y, l] of [[-3, 8], [1, 5], [3, 11]]) g.box(3, y, 8 - l, 4, y, 8, 0xfff8e4); g.box(0, 0, 9, 0, 0, 11, 0x2a2020); fire(g, 0, 0, 10, 2.6, 11, 'gold'); for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) if (Math.hypot(x, y) <= 7) g.box(x, y, -18, x, y, -17, SILVER[1]);
  },
  tollbell(g, m) {
    // the churchyard bell; the last time it was rung it cracked
    const b = m === 'broken', c = b ? [0x2a3a3a, 0x4a6464, 0x90b8b0] : [0x3a3430, 0x6a5e50, 0xa89880];
    for (let z = -15; z <= 13; z++) { const t = (13 - z) / 28, r = 4 + t * 6 + Math.max(0, t - 0.75) * 18; for (let a = 0; a < 90; a++) { const q = a / 90 * TAU, x = Math.cos(q) * r, y = Math.sin(q) * r; if (b && x > 0 && Math.abs(y - 2 - Math.sin(z * 0.9) * 1.6) < 0.9 + Math.max(0, -z) * 0.09) continue; for (const k of [1, 0.88]) g.set(Math.round(x * k), Math.round(y * k), z, z === -13 || z === 4 || z === 6 ? c[0] : c[y < -r * 0.3 ? 2 : y > r * 0.6 ? 0 : 1]); } }
    g.ell(0, 0, 14, 4, 4, 2.4, c[1]); g.box(-2, -2, 16, 2, 2, 19, c[0]); g.box(-3, -16, 19, 3, 16, 22, (x, y) => WOOD[(y + 40) % 7 === 0 ? 0 : 1]); tube(g, [0, 0, -8], [0, b ? 5 : 0, -20], 1, 1, 0x1a181a); g.ell(0, b ? 5 : 0, -20, 3, 3, 3, 0x2a282c);
    if (b) for (let k = 1; k <= 3; k++) for (const s of [-1, 1]) for (let a = -8; a <= 8; a++) g.set(-2, Math.round(s * Math.cos(a / 14) * (17 + k * 3)), Math.round(-4 + Math.sin(a / 14) * (17 + k * 3)), glow(k === 1 ? 0xb0ffe8 : 0x50b8a0)); else cross(g, 7, 0, -1, 0.8, c[2]);
  },
  flamelet(g, m) { for (const [x, y, w, h] of [[-2, -6, 6, 26], [-2, 6, 6, 22], [0, 0, 8, 34], [2, -3, 4, 18], [2, 4, 4, 14]]) fire(g, x, y, -16, w, h, m === 'grave' ? 'grave' : 'hell'); if (m === 'grave') skull(g, 0, -9, 1.5, 0x60ffa0, 3); else { g.ell(3, 0, -13, 4, 10, 3.4, (x, y, z) => (H(x, y, z) < 0.35 ? glow(0xff7a20) : 0x241614)); } },
  muzzle(g) {
    // down the barrel, and something at the bottom of it looking up
    const ring = (r0, r1, X, f) => { for (let y = -24; y <= 24; y++) for (let z = -24; z <= 24; z++) { const q = Math.hypot(y, z); if (q <= r1 && q > r0) g.set(X, y, z, f(y, z, Math.atan2(z, y), q)); } };
    ring(18, 23, 4, (y, z, a, q) => (q > 21.8 ? 0x24262e : a > 0.6 && a < 2.6 ? 0xb0b8c6 : a < -0.6 && a > -2.6 ? 0x3a3e4a : 0x6c7280)); ring(15, 18, 2, (y, z, a) => (Math.floor((a + 7) * 3.2 + Math.hypot(y, z) * 0.2) % 2 ? 0x1c1c26 : 0x343846)); ring(11, 15, 0, (y, z, a) => (Math.floor((a + 7) * 3.2 + 0.7) % 2 ? 0x181426 : 0x2a2240)); ring(0, 11, -3, (y, z, a, q) => (q > 9 ? 0x120a20 : glow(q > 6 ? 0x3a1470 : 0x5a20a8)));
    for (let y = -8; y <= 8; y++) { const h = 4.6 * Math.sqrt(1 - (y / 8.6) ** 2); for (let z = -Math.round(h); z <= Math.round(h); z++) g.set(-1, y, z, glow(Math.abs(y) < 1.4 ? 0x10041c : Math.hypot(y, z) < 4.2 ? 0xff60c0 : 0xf0d8ff)); }
    cross(g, 5, 0, 20, 0.4, SILVER[2]); for (const a of [0.8, 2.34, 3.93, 5.5]) g.ell(5, Math.cos(a) * 20.4, Math.sin(a) * 20.4, 0.9, 1.1, 1.1, 0xe02840);
  },
  hellmouth(g) {
    // the mouth of the pit, with teeth, and what lives in it breathing out
    for (let y = -20; y <= 20; y++) for (let z = -19; z <= 19; z++) { const q = Math.hypot(y / 20, z / 19 + (z > 8 ? 0.1 : 0)); if (q > 1) continue; const m = Math.hypot(y / 14, (z + 6) / 10); if (m < 1) g.set(-3, y, z, glow(m < 0.4 ? 0xfff0a0 : m < 0.75 ? 0xffa030 : 0xd83410)); else g.box(-3, y, z, m < 1.16 ? 3 : 2 - Math.round(q * 3), y, z, H(y >> 1, z >> 1, 2) < 0.22 ? 0x5a1c18 : m < 1.16 ? 0x7a2a20 : 0x3a1214); }
    for (let i = -4; i <= 4; i++) { const y = i * 2.9, l = Math.abs(i) === 3 ? 8 : 5; for (let k = 0; k <= l; k++) { const w = 1.3 * (1 - k / (l + 1)); g.box(1, y - w, 3 - Math.abs(i) * 0.7 - k, 3, y + w, 3 - Math.abs(i) * 0.7 - k, BONE[2]); g.box(1, y - w + 1.4, -15 + Math.abs(i) * 0.8 + k * 0.8, 3, y + w + 1.4, -15 + Math.abs(i) * 0.8 + k * 0.8, BONE[1]); } }
    for (const s of [-1, 1]) { for (let k = 0; k <= 6; k++) g.box(2, s * (4 + k), 8 + k * 0.55, 3, s * (4 + k), 11 + k * 0.4, glow(k === 3 ? 0xffffff : 0xffc030)); line(g, [[0, s * 11, 15], [1, s * 17, 20], [1, s * 18, 27]], 3, 0.6, 0x1c0e12); }
    for (const [y, h] of [[-7, 12], [0, 17], [7, 11]]) fire(g, 0, y, -12, 3.4, h, 'hell');
  },
  judgeeye(g) {
    // the cross-hairs, and an eye of fire on the far side of them
    for (let y = -13; y <= 13; y++) { const h = 7.4 * (1 - Math.abs(y / 13.6) ** 1.7); for (let z = -Math.round(h); z <= Math.round(h); z++) { const q = Math.hypot(y, z); g.set(0, y, z, glow(q < 1.8 ? 0x200808 : q < 5.4 ? (q > 4.4 ? 0xc02008 : 0xff7a18) : 0xfff4d0)); } } for (let k = 0; k <= 5; k++) g.box(1, 0, -k, 1, 0, k, 0x200808);
    for (let i = -4; i <= 4; i++) fire(g, -2, i * 3, 5 - Math.abs(i), 2.6, 12 - Math.abs(i) * 1.6, i % 2 ? 'hell' : 'gold'); 
    for (let k = 0; k < 200; k++) { const a = k / 200 * TAU; for (const [r, c] of [[23, IRON[2]], [22, IRON[1]], [21, IRON[0]]]) g.box(2, Math.cos(a) * r, Math.sin(a) * r, 3, Math.cos(a) * r, Math.sin(a) * r, c); }
    for (const [a, b] of [[[0, 1], [0, 1]], [[1, 0], [1, 0]]]) for (const s of [-1, 1]) for (let r = 9; r <= 21; r++) g.set(3, a[0] * r * s, b[1] * r * s, r % 4 === 0 ? glow(0xffe0a0) : 0x1c1c22);
    for (const s of [-1, 1]) { for (let r = 9; r <= 21; r++) { g.set(3, 0, s * r, 0x1c1c22); g.set(3, s * r, 0, 0x1c1c22); } }
  },
};
