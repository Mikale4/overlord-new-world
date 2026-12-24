// What stands beside the weapons in the pictures of the classes (data/classpics.js): fists, books' company, a crown, an
// hourglass. In small cubes like everything else, each this game's own. Drawn facing +x, +z up, y across (the hand
// frame of render/folk.js weaponGrid seen from its side), so a picture lays them out like the weapons.
import { VX } from './vox.js';

const glow = VX.glow, TAU = Math.PI * 2;
const GOLD = [0x9a7414, 0xd4a82a, 0xf8e070], IRON = [0x4a4e56, 0x8a8e96, 0xc4c8d0], BRASS = [0x7a5a1a, 0xb8902a, 0xe8c860];
const CRYSTAL = { flame: 0xff6a20, cold: 0x7ad0ff, storm: 0xe8d840, heal: 0x60e8a0, arcane: 0xa060ff, wood: 0x58c850, gold: 0xf0c040, blood: 0xe01830, stone: 0xa08058 };
const dark = (c, k) => ((((c >> 16) & 255) * k) << 16) | ((((c >> 8) & 255) * k) << 8) | ((c & 255) * k);
const FIST = { cloth: [0xe0b890, 0xe8e0cc, 0xb8b098], monk: [0xe0b890, 0xd87830, 0xa85418], gold: [0xf8d8a8, 0xf8e070, 0xd4a82a], iron: [0xd8a880, 0x9a9ea6, 0x5a5e66], flame: [0xff9a40, 0x5a1a10, 0x3a0c08], leather: [0xc89068, 0x7a3a24, 0x52241a], stone: [0x9a9488, 0x7a7468, 0x5a564c], rune: [0x6a7080, 0x4a5060, 0x343844] };

// a magic circle, facing us: two rings, marks between them, and a star of `n` points (n 0: none) drawn as far round as `part`
const sigil = (g, R, X, c1, c2, n = 6, Y = 0, Z = 0, part = 1) => {
  const dot = (a, r, c) => g.set(X, Math.round(Y + Math.cos(a) * r), Math.round(Z + Math.sin(a) * r), c), N = R * 9;
  for (let k = 0; k < N * part; k++) { const a = TAU / 4 - (k / N) * TAU; dot(a, R, c1); dot(a, R - 0.8, c1); if (R > 8) dot(a, R - 4, c2); }
  if (R > 8) for (let k = 0; k < 18 * part; k++) { const a = TAU / 4 - ((k + 0.5) / 18) * TAU; dot(a, R - 2.4, c1); if (k % 3) dot(a + 0.05, R - 2.4, c2); }
  for (let k = 0; k < n * part; k++) { const p = (i) => TAU / 4 - (i / n) * TAU, r = R > 8 ? R - 4 : R - 1, [a, b] = [p(k), p(k + (n > 4 ? 2 : 1))]; for (let t = 0; t <= 1; t += 0.5 / r) g.set(X, Math.round(Y + r * (Math.cos(a) * (1 - t) + Math.cos(b) * t)), Math.round(Z + r * (Math.sin(a) * (1 - t) + Math.sin(b) * t)), c2); }
};
// a beam of pure magic from (y, z) along angle a: white at the heart, violet at its edges
const beam = (g, x0, x1, y, z, a, len, w0, w1) => {
  const cy = Math.cos(a), cz = Math.sin(a);
  for (let i = 0; i <= len; i += 0.6) { const t = i / len, w = w0 + (w1 - w0) * t, W = Math.ceil(w); for (let v = -W; v <= W; v++) for (let u = -W; u <= W; u++) { if (Math.hypot(v, u) > w) continue; const e = Math.abs(v * cz - u * cy) / w; g.set(Math.round(x0 + (x1 - x0) * t), Math.round(y + i * cy + v), Math.round(z + i * cz + u), glow(e < 0.4 ? 0xffffff : e < 0.7 ? 0xd4c0ff : 0x9468ff)); } }
};

// the same grid, drawn on from somewhere else
const off = (g, X, Y, Z) => ({ set: (x, y, z, c) => g.set(x + X, y + Y, z + Z, c), box: (a, b, c, d, e, f, k) => g.box(a + X, b + Y, c + Z, d + X, e + Y, f + Z, k), ell: (x, y, z, a, b, c, k) => g.ell(x + X, y + Y, z + Z, a, b, c, k) });
const tube = (g, a, b, r0, r1, c) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 1.4) || 1; for (let i = 0; i <= n; i++) { const t = i / n, r = r0 + (r1 - r0) * t; g.ell(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, r, r, r, c); } };

export const PROPS = {
  fist(g, m) {
    // a clenched fist, knuckles up, and the wrist below it wound in cloth, plated or carved
    const [skin, wrap, wrapD] = FIST[m] || FIST.cloth, rock = m === 'stone' || m === 'rune';
    g.box(-4, -5, 0, 3, 4, 9, skin);
    for (let i = 0; i < 4; i++) { const y = -5 + i * 2.5; g.box(-1, y, 8, 4, y + 1.6, 12, skin); g.box(4, y, 5, 5, y + 1.6, 11, skin); g.box(4, y + 1.6, 5, 4, y + 2, 11, dark(skin, 0.6)); }
    g.box(4, -5, 2, 6, 3, 4, dark(skin, 0.93)); g.box(5, 2, 2, 6, 5, 5, skin); // the thumb over the fingers
    for (let z = -11; z <= 1; z++) for (let x = -3; x <= 3; x++) for (let y = -4; y <= 4; y++) if (x * x / 12 + y * y / 18 <= 1) g.set(x, y, z, (z + (y >> 1)) % 3 === 0 ? wrapD : wrap);
    if (!rock && m !== 'flame') for (let z = 5; z <= 7; z++) g.box(5, -5, z, 5, 4, z, z === 6 ? wrapD : wrap);
    if (m === 'iron') for (let i = 0; i < 4; i++) g.box(1, -5 + i * 2.5, 12, 4, -3.6 + i * 2.5, 14, IRON[2]);
    if (m === 'flame') for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 3 + (i % 3); g.box(Math.cos(a) * r, Math.sin(a) * r * 1.2, 12, Math.cos(a) * r, Math.sin(a) * r * 1.2, 13 + (i * 7) % 6, glow(i % 3 ? 0xff8a20 : 0xffe060)); }
    if (m === 'gold') for (let a = 0; a < 40; a++) g.set(-4, Math.round(Math.cos(a / 40 * TAU) * 12), Math.round(5 + Math.sin(a / 40 * TAU) * 12), glow(0xffe890));
    if (rock) for (let i = 0; i < 22; i++) g.set(m === 'rune' ? 6 : 5, ((i * 5) % 10) - 5, (i * 7) % 11, m === 'rune' ? glow(0x60f0ff) : 0x5a564c);
  },
  arrow(g, m) {
    const tip = { iron: IRON[1], steel: IRON[2], arcane: glow(0xb070ff), star: glow(0xe0f0ff) }[m] || IRON[1], fl = { iron: 0xd8d0c0, steel: 0x3a8a5a, arcane: 0x7a3ad0, star: 0xa0c8ff }[m] || 0xd8d0c0;
    g.box(0, 0, -22, 0, 0, 20, (x, y, z) => (z % 7 === 0 ? 0x6a4a2a : 0x8a6238));
    for (let k = 0; k < 7; k++) { const w = Math.max(0, 3 - (k >> 1)); g.box(0, -w, 20 + k, 0, w, 20 + k, tip); }
    for (let z = -22; z <= -13; z++) for (const s of [1, -1]) g.box(0, s, z, 0, s * Math.min(4, 1 + ((-12 - z) >> 1)), z, fl);
  },
  paw(g, m) {
    // a great paw raised: pads, toes, claws
    const [fur, furD, pad, claw] = { wolf: [0x6a6e78, 0x4a4e58, 0x2a2428, 0xe8e0cc], lion: [0xc89040, 0x9a6a28, 0x4a2a20, 0xf4ecd8], dragon: [0x8a2a20, 0x5e1812, 0x3a100c, 0xf0d890], cat: [0x2a2632, 0x1c1924, 0xf098b0, 0xf4f0e8] }[m] || [0x6a6e78, 0x4a4e58, 0x2a2428, 0xe8e0cc];
    for (let z = -12; z <= 0; z++) for (let x = -3; x <= 3; x++) for (let y = -4; y <= 4; y++) if (x * x / 12 + y * y / 20 <= 1) g.set(x, y, z, (x * 3 + y * 5 + z) % 7 === 0 ? furD : fur);
    g.ell(0, 0, 4, 3, 6.5, 5, fur); g.ell(3, 0, 3, 1.4, 3.4, 2.4, pad);
    for (const [y, z] of [[-6, 7], [-2.2, 10], [2.2, 10], [6, 7]]) { g.ell(0.5, y, z, 2.4, 1.9, 2.6, fur); g.ell(2.8, y, z, 1, 1.1, 1.4, pad); for (let k = 0; k < (m === 'cat' ? 3 : 5); k++) g.set(1 + (k > 2 ? 1 : 0), y, z + 3 + k, claw); }
  },
  crown(g, m) {
    const [d, c, l] = m === 'dark' ? [0x1a1420, 0x3a2a48, 0x6a4a88] : GOLD, gem = m === 'dark' ? [0xff3040] : [0xe02840, 0x3080ff, 0x30c060];
    for (let a = 0; a < 96; a++) { const t = (a / 96) * TAU, x = Math.round(Math.cos(t) * 5), y = Math.round(Math.sin(t) * 9), p = Math.abs(((a / 96) * 8) % 1 - 0.5) * 2, h = Math.round(5 + p * 7); for (let z = 0; z <= h; z++) g.set(x, y, z, z <= 1 ? l : z === h ? l : z === 4 ? d : c); }
    [-6, 0, 6].forEach((y, i) => g.ell(y ? 4 : 5, y, 3, 1, 1, 1.2, glow(gem[i % gem.length])));
  },
  mask(g, m) {
    const [c, d, t] = { white: [0xf4f0e8, 0xc8c0b4, 0xd4a82a], violet: [0x6a3aa0, 0x44246c, 0xf0c8ff], gold: [0xe8c050, 0x9a7414, 0xc02848] }[m] || [0xf4f0e8, 0xc8c0b4, 0xd4a82a];
    for (let y = -9; y <= 9; y++) for (let z = -7; z <= 8; z++) {
      const top = 5 + Math.abs(y) * 0.35, low = -3.5 + Math.abs(y) * 0.32 - (Math.abs(y) < 2 ? 2 : 0);
      if (z > top || z < low || Math.abs(y) > 9) continue;
      const eye = ((Math.abs(y) - 4.6) / 2.6) ** 2 + ((z - 1.4) / 1.5) ** 2 < 1, x = 3 - Math.round((y * y) / 22);
      if (eye) { g.set(x - 1, y, z, 0x0c0a10); continue; }
      g.set(x, y, z, z > top - 1 || z < low + 1 ? t : y > 0 ? d : c);
      if (Math.abs(y) <= 1 && z < 1) g.set(x + 1, y, z, c);
    }
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) g.set(0, s * (8 + (k >> 1)), 7 + k, t);
  },
  coin(g) { for (let y = -7; y <= 7; y++) for (let z = -7; z <= 7; z++) { const r = Math.hypot(y, z); if (r > 7.3) continue; g.set(0, y, z, GOLD[0]); g.set(1, y, z, r > 6 ? GOLD[2] : Math.abs(y) + Math.abs(z) < 4 && Math.abs(y) + Math.abs(z) > 1 ? GOLD[2] : GOLD[1]); } },
  hourglass(g, m) {
    const [d, c, l] = m === 'gold' ? GOLD : BRASS, sand = m === 'gold' ? glow(0xffe890) : 0xe8c078;
    for (const z of [-13, -12, 12, 13]) g.box(-5, -7, z, 5, 7, z, Math.abs(z) === 13 ? c : l);
    for (const [x, y] of [[-4, -6], [-4, 6], [4, -6], [4, 6]]) g.box(x, y, -11, x, y, 11, d);
    for (let z = -11; z <= 11; z++) { const r = 0.8 + Math.pow(Math.abs(z) / 11, 0.8) * 4.4; for (let x = -5; x <= 5; x++) for (let y = -5; y <= 5; y++) { const q = Math.hypot(x, y); if (q > r) continue; const full = z < 0 ? z < -5 - q * 0.4 : z > 1 && z < 7; if (full || (q < 0.8 && z <= 1)) g.set(x, y, z, sand); else if (q > r - 1) g.set(x, y, z, 0xc8e4f0); } }
  },
  skull(g, m) {
    const c = m === 'dark' ? 0x4a4450 : 0xe8e0cc, d = m === 'dark' ? 0x2a2630 : 0xb8ac90, eye = glow(m === 'dark' ? 0xff3040 : 0x80ff90);
    g.ell(0, 0, 5, 6, 6, 5.6, c); g.box(1, -3, -3, 5, 3, 0, c);
    for (const s of [-1, 1]) { g.ell(5, s * 2.8, 4, 1.5, 1.4, 1.5, 0x14101a); g.set(6, s * 3, 4, eye); g.set(5, s * 3, 4, eye); }
    g.box(6, 0, 1, 6, 0, 2, 0x14101a); for (let y = -3; y <= 3; y++) g.box(5, y, -4, 5, y, -2, y & 1 ? d : c);
  },
  crystal(g, m) {
    const c = CRYSTAL[m] || CRYSTAL.arcane;
    const shard = (y0, z0, h, r, lean) => { for (let z = 0; z <= h; z++) { const t = z / h, w = t < 0.7 ? r : r * (1 - (t - 0.7) / 0.3); for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) if (Math.abs(x) + Math.abs(y) <= w * 1.3) g.set(x, y0 + y + Math.round(lean * z), z0 + z, x + y > w * 0.6 ? glow(c) : x - y > 0 ? c : dark(c, 0.72)); } };
    shard(0, -9, 22, 3, 0); shard(-5, -9, 12, 2, -0.25); shard(5, -9, 14, 2, 0.22);
    for (let y = -8; y <= 8; y++) for (let x = -4; x <= 4; x++) if (x * x / 18 + y * y / 70 < 1) g.box(x, y, -11, x, y, -9, (x * 5 + y * 3) % 4 ? 0x5a5650 : 0x44403c);
  },
  hexwall(g, m) {
    // defensive magic: a wall of light in six-sided panels, bright at the seams, bowed toward whoever is outside it and
    // coming apart into loose panels at its edge. 'zoltraak': the same, with a beam of pure magic fired out through it
    const R = 6.6, W = R * Math.sqrt(3), z1 = m === 'zoltraak', seam = glow(z1 ? 0xf0ecff : 0xe4f4ff), rim = glow(z1 ? 0xb49cff : 0x86ccff), pane = [glow(z1 ? 0x5c48a8 : 0x3874b8), glow(z1 ? 0x6c58bc : 0x4486ca), glow(z1 ? 0x4c3c92 : 0x2f64a4)];
    for (let q = -3; q <= 3; q++) for (let r = -3; r <= 3; r++) {
      const ring = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
      if (ring > 3 || ring === 3 && (q * 5 + r * 11 + 60) % 3) continue;
      const k = ring === 3 ? 1.1 : 1, cy = (q + r / 2) * W * k, cz = r * R * 1.5 * k, size = ring === 3 ? 0.74 : 1;
      if (z1 && ring === 0) continue; // the panel the beam goes through
      for (let y = -7; y <= 7; y++) for (let z = -7; z <= 7; z++) {
        const d = Math.max(Math.abs(y), Math.abs(y) / 2 + Math.abs(z) * Math.sqrt(3) / 2) / (W / 2 * size); // 1 at the panel's edge
        if (d > 0.98) continue;
        const Y = Math.round(cy + y), Z = Math.round(cz + z), x = Math.round(7 - (Y * Y + Z * Z) / 90);
        g.set(x, Y, Z, d > 0.8 ? (ring === 3 ? rim : seam) : d > 0.62 ? rim : pane[(q * 7 + r * 3 + 30) % 3]);
      }
    }
    if (!z1) return;
    const A = 0.5, cy = Math.cos(A), cz = Math.sin(A); // the beam: out of the gap and toward us, wider as it comes, white at the heart
    for (let i = 0; i <= 46; i += 0.7) {
      const t = i / 46, w = 2.6 + t * 4.4;
      for (let y = -9; y <= 9; y++) for (let z = -9; z <= 9; z++) {
        const d = Math.hypot(y, z); if (d > w) continue;
        const e = Math.abs(y * cz - z * cy) / w; // how far off its middle line, as we see it
        g.set(Math.round(5 + t * 20), Math.round(i * cy + y), Math.round(i * cz + z), glow(e < 0.34 ? 0xffffff : e < 0.64 ? 0xd4c0ff : 0x9468ff));
      }
    }
    // one bright ring about the gap, and light spilling off the beam's edge
    for (let k = 0; k < 160; k++) { const t = (k / 160) * TAU; for (const [r, c] of [[9, 0xffffff], [10, 0xffffff], [11, 0xa888ff]]) g.set(8, Math.round(Math.cos(t) * r), Math.round(Math.sin(t) * r), glow(c)); }
    for (let k = 0; k < 8; k++) { const i = 12 + k * 5, o = (k % 2 ? -1 : 1) * (9 + (k * 5) % 6), n = 2 + k % 3; for (let q = 0; q < n; q++) g.box(20, Math.round((i + q * 2) * cy - o * cz), Math.round((i + q * 2) * cz + o * cy), 20, Math.round((i + q * 2) * cy - o * cz) + 1, Math.round((i + q * 2) * cz + o * cy), glow(q ? 0xc8b0ff : 0xffffff)); }
  },
  zoltraak(g, m) {
    // 'barrage': a gate of light standing side on to us, and a storm of bolts pouring out of it; else one great circle, and beams bursting from it
    if (m === 'barrage') {
      sigil({ set: (x, y, z, c) => g.box(x, -26 + y * 0.34 - 0.4, z, x + 1, -26 + y * 0.34 + 0.4, z, c) }, 23, -3, glow(0xe8f4ff), glow(0x4a8cff), 6);
      const C = [0x1c3a9a, 0x2f66e8, 0x62a4ff, 0xb4dcff, 0xffffff];
      [[-22, 15, 20, 1.5], [-20, -15, 21, 1.5], [-6, 21, 22, 1.7], [-22, 3, 24, 1.9], [-4, -20, 20, 1.6], [-8, -8, 28, 2.3], [-6, 8, 30, 2.7], [8, 15, 27, 2.4], [10, -14, 25, 2.2], [14, -2, 31, 3.4], [26, 9, 20, 2.4]].forEach(([y, z, l, w], k) => {
        for (let i = 0; i <= l; i += 0.5) {
          const t = i / l, r = t > 0.9 ? w * Math.sqrt(1 - ((t - 0.9) / 0.1) ** 2 * 0.8) : w * Math.pow(t / 0.9, 0.8), Y = y + i * 0.97, Z = z + i * 0.2;
          for (let v = -Math.ceil(r); v <= r; v++) for (let x = -Math.ceil(r); x <= r; x++) { const d = Math.hypot(v, x); if (d > r + 0.2) continue; const q = t * 4.4 + (Math.abs(v) < r * 0.45 ? 0.9 : -0.5); g.set(k + x, Math.round(Y), Math.round(Z + v), glow(C[Math.max(0, Math.min(4, Math.round(q)))])); }
        }
      });
      return;
    }
    sigil(g, 14, 0, glow(0xffffff), glow(0xa078ff), 6);
    [[1.62, 27, 2.6], [1.2, 33, 3.4], [0.78, 38, 4.4], [0.36, 33, 3.4], [-0.06, 27, 2.6]].forEach(([a, l, w], k) => beam(g, 3 + (k === 2 ? 4 : 0), 14 + (k === 2 ? 6 : 0), Math.cos(a) * 3, Math.sin(a) * 3, a, l, 1.2, w));
    for (let y = -6; y <= 6; y++) for (let z = -6; z <= 6; z++) { const d = Math.hypot(y, z); if (d <= 6) g.set(8, y, z, glow(d < 4.4 ? 0xffffff : 0xd4c0ff)); }
  },
  circle(g, m) {
    // a spell being drawn, the last of it still to come, its ruled lines showing; 'origin': three circles, one behind another, about the first
    // spark; 'broken': one cracked clean through, the halves coming apart
    if (m === 'broken') {
      const crack = (z) => [0, 1.5, 3, 1, -1.5, -3, -1][((Math.round(z) % 7) + 7) % 7];
      sigil({ set: (x, y, z, c) => { const e = y * 0.86 - z * 0.5 + crack(z); if (Math.abs(e) < 1) return; const k = e > 0 ? 1 : -1; g.box(x, y + k * 3, z - k * 3, x + 1, y + k * 3, z - k * 3, c); } }, 15, 0, glow(0xe8fbff), glow(0x40c8f0), 6);
      for (let z = -15; z <= 15; z++) { const y = Math.round(z * 0.58 - crack(z)); if (Math.hypot(y, z) < 16) { g.set(2, y, z, glow(0xffffff)); if (z % 3) g.set(2, y + (z % 2 ? 1 : -1), z, glow(0xffe060)); } }
      for (const [y, z, q] of [[-8, 15, 2], [9, -15, 2], [2, 19, 1], [-1, -20, 1], [17, 9, 1], [-17, -9, 1]]) g.box(3, y, z, 3, y + q, z + q - 1, glow(0x90e8ff));
      return;
    }
    if (m !== 'origin') {
      for (let k = -15; k <= 15; k += 5) { g.box(-1, k, -15, -1, k, 15, 0x2c4a78); g.box(-1, -15, k, -1, 15, k, 0x2c4a78); }
      sigil(g, 13, 0, glow(0xe8f6ff), glow(0x5ab8ff), 5, 0, 0, 0.72);
      const [y, z] = [Math.cos(TAU / 4 - 0.72 * TAU) * 13, Math.sin(TAU / 4 - 0.72 * TAU) * 13]; g.ell(1, y, z, 1.4, 1.8, 1.8, glow(0xffffff)); // the point it is being drawn from
      for (let i = 1; i < 12; i++) g.box(2, y - i * 0.75 - 1, z + i * 1.1, 3, y - i * 0.75, z + i * 1.1 + 1, i < 3 ? BRASS[2] : 0x7a5230);
      return;
    }
    sigil(g, 17, -5, glow(0xffd870), glow(0xb07820), 0); sigil(g, 13, 0, glow(0xffffff), glow(0xffd870), 8); sigil(g, 7, 5, glow(0xffffff), glow(0x90e8ff), 0);
    for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU, l = k % 3 ? 4 : 9; for (let r = 0; r <= l; r += 0.5) g.set(6, Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r), glow(r < l * 0.6 ? 0xffffff : 0x90e8ff)); }
    g.ell(6, 0, 0, 2, 2.6, 2.6, glow(0xffffff));
  },
  nova(g) {
    // a small sun going off: a round, boiling body, hot where it faces us and red at its edge; loops of fire standing off it, tongues behind
    // them, and the circle that holds it passing before and behind
    const H = [0x7a1410, 0xc42a10, 0xf05a14, 0xff9224, 0xffc440, 0xffe88a, 0xfffdf0], hot = (h) => glow(H[Math.max(0, Math.min(6, Math.round(h * 6)))]), R = 15;
    const boil = (x, y, z) => Math.sin(y * 0.52 + z * 0.3) + Math.sin(z * 0.6 - x * 0.45 + 1) + Math.sin(x * 0.5 + y * 0.37 + 2);
    for (const [n, len, X, h, tw] of [[13, 15, -7, 0.06, 0.5], [17, 10, -3, 0.34, -0.4]]) for (let k = 0; k < n; k++) { const a = (k / n) * TAU + n, l = len * (0.65 + ((k * 7) % 5) * 0.12); for (let r = R - 3; r <= R + l; r += 0.5) { const t = (r - R + 3) / (l + 3), w = 3.6 * (1 - t), b = a + t * tw; for (let u = -w; u <= w; u += 0.7) g.set(X + t * 3, Math.round(Math.cos(b) * r - Math.sin(b) * u), Math.round(Math.sin(b) * r + Math.cos(b) * u), hot(h + (1 - t) * 0.22)); } }
    for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) { const d = (y * y + z * z) / (R * R); if (d > 1) continue; const X = Math.sqrt(1 - d) * R; for (let x = Math.round(X); x >= Math.max(-1, X - 7); x--) { const n = X / R; g.set(x, y, z, hot(0.02 + n * 0.62 + (z / R) * 0.16 - (y / R) * 0.1 + boil(x, y, z) * 0.1)); } }
    for (const [a, q, r, w, X] of [[0.5, 1, 7, 1.7, 7], [2.0, -1, 8, 1.8, 5], [3.3, 1, 6, 1.5, 8], [4.3, -1, 8, 1.8, 6], [5.5, 1, 6, 1.5, 9]]) { // a loop: up out of the body, over toward us, and down into it again
      const cy = Math.cos(a) * (R - 2), cz = Math.sin(a) * (R - 2); for (let t = 0; t <= 1; t += 0.012) { const e = t * Math.PI, o = Math.sin(e) * r * 1.5, u = Math.cos(e) * r * q; g.ell(X + Math.sin(e) * 5, cy + Math.cos(a) * o - Math.sin(a) * u, cz + Math.sin(a) * o + Math.cos(a) * u, w * 0.6, w * (1.1 - Math.sin(e) * 0.4), w * (1.1 - Math.sin(e) * 0.4), hot(0.86 - Math.sin(e) * 0.34)); } }
    for (let k = 0; k < 420; k++) { const a = (k / 420) * TAU, c = Math.cos(a), q = Math.sin(a), put = (r, col, b = 0) => { const x = q * r * 0.93, y = c * r * 0.96 + q * r * 0.08, z = c * r * 0.3 - q * r * 0.34; g.box(x, y, z - b, x, y, z + b, col); }; put(27, glow(0xffe88a)); put(31, glow(0xffc440)); if (k % 14 < 7) put(29, glow(k % 28 < 14 ? 0xfffdf0 : 0xff9224), k % 14 < 2 ? 1 : 0); }
  },
  rift(g) {
    // the world cut open: a slanting tear, night and stars on the far side of it, and pieces of this side falling away
    const J = [0, 2, 1, -2, -1, 2, -1, 1], jag = (z) => { const k = Math.floor((z + 80) / 5), t = ((z + 80) % 5) / 5; return J[k % 8] * (1 - t) + J[(k + 1) % 8] * t; };
    for (let z = -23; z <= 23; z++) {
      const w = 9.5 * Math.pow(1 - Math.abs(z) / 23.5, 0.62), c = z * 0.4, lo = Math.round(c - w + jag(z)), hi = Math.round(c + w + jag(z + 13));
      for (let y = lo; y <= hi; y++) {
        const e = Math.min(y - lo, hi - y), n = (y * 31 + z * 17 + 900) % 41, m = Math.sin(y * 0.45 + z * 0.3) + Math.sin(z * 0.38 - y * 0.2);
        if (e < 1) g.box(1, y, z, 3, y, z, glow(0xc8f6ff)); else if (e < 2) g.set(1, y, z, glow(0x30a8f0));
        else g.set(0, y, z, n === 0 ? glow(0xffffff) : n === 9 ? glow(0xffd070) : m > 0.9 ? glow(0xa03ac8) : m > 0.2 ? glow(0x4a1c8a) : m > -0.6 ? glow(0x18185c) : glow(0x080618));
      }
    }
    for (const [y, z, a, b] of [[-17, 8, 4, 2], [-18, -4, 2, 3], [-22, 3, 2, 1], [17, -9, 4, 2], [20, 3, 2, 3], [14, -19, 3, 1], [-9, 20, 3, 2]]) for (let u = 0; u <= a + b; u++) for (let v = -Math.round(Math.min(u, a + b - u) * 0.8); v <= Math.round(Math.min(u, a + b - u) * 0.6); v++) g.set(4, y + u - 2, z + v + (u >> 1), glow(v > 0 ? 0xd8f8ff : 0x4a98d8));
  },
  books(g, m) {
    // a heap of them, no two bound alike; or 'shelf': a case full to the top, and some of the spines awake
    const C = [0x8a2a30, 0x2a5a8a, 0x3a7a4a, 0x7a4a9a, 0xb8862a, 0x5a3a2a, 0x2a7a7a, 0xa04a6a], page = 0xf0e6cc;
    if (m === 'shelf') {
      const W = 0x6a4426, D = 0x452a16; g.box(-4, -14, -17, -4, 14, 17, D); for (const y of [-15, 14]) g.box(-4, y, -18, 3, y + 1, 18, W); for (const z of [-18, -7, 4, 17]) g.box(-4, -15, z, 4, 15, z + 1, W);
      g.box(-4, -16, 18, 5, 16, 20, 0x80552e);
      [-16, -5, 6].forEach((z0, r) => { for (let y = -13, i = r * 3; y <= 12; i++) { const w = 1 + (i * 5) % 3, h = 7 + (i * 3) % 3, on = i % 4 === 1, c = C[(i * 5 + r) % 8]; if (y + w > 13) break; g.box(-3, y, z0, 2, y + w, z0 + h - 1, on ? glow([0xffe890, 0x90e8ff, 0xe0a0ff][i % 3]) : c); if (!on) { g.box(3, y, z0 + 1, 2, y + w, z0 + 1, 0xe8c860); g.box(3, y, z0 + h - 3, 3, y + w, z0 + h - 3, 0xe8c860); } y += w + 1; } });
      return;
    }
    [[0, 12, 4, 0], [1, 10, 3, 1], [-1, 11, 4, 4], [2, 9, 3, 3], [-1, 10, 4, 2], [1, 8, 3, 6]].reduce((z, [o, w, h, c], i) => { g.box(-7, o - w, z, 6, o + w, z, C[c]); g.box(-7, o - w, z + h, 6, o + w, z + h, C[c]); g.box(-6, o - w + 1, z + 1, 5, o + w - 1, z + h - 1, page); const e = i % 2 ? o + w : o - w; g.box(-7, e, z, 6, e, z + h, C[c]); for (const q of [-4, 3]) g.box(q, e, z, q, e, z + h, 0xe8c860); if (i % 2 === 0) g.box(6, o + 2, z - 3, 6, o + 3, z + 1, 0xd03040); return z + h + 1; }, -14);
  },
  flowers(g, m) {
    // a handful of the field: five petals each, pale at the heart, on thin stems
    const [p, q, h] = m === 'blue' ? [0x5a86f0, 0x9ab8ff, 0xfff0a0] : [0xf080b0, 0xffb8d8, 0xffe070];
    [[-9, 6, 5], [9, 7, 5], [0, 13, 6], [-5, -2, 4], [7, -3, 4]].forEach(([y, z, R], i) => {
      for (let t = 0; t <= 1; t += 0.02) g.set(-2 - (i % 2), Math.round(y * (1 - t) + (i - 2) * t), Math.round(z * (1 - t) - 18 * t), 0x3a8a3a);
      for (let k = 0; k < 5; k++) { const a = TAU / 4 + (k / 5) * TAU + i * 0.3; for (let r = 0.5; r <= R; r += 0.5) { const w = Math.sin((r / R) * Math.PI * 0.85) * R * 0.42; for (let u = -w; u <= w; u += 0.6) g.set(r > R * 0.6 ? 2 : 1, Math.round(y + Math.cos(a) * r - Math.sin(a) * u), Math.round(z + Math.sin(a) * r + Math.cos(a) * u), Math.abs(u) < 0.7 || r > R * 0.8 ? q : p); } }
      g.ell(2, y, z, 1, 1.3, 1.3, h);
    });
    for (const [y, z, k] of [[-4, -10, -1], [4, -11, 1], [0, -7, 1]]) for (let t = 0; t < 7; t++) g.box(-1, y + k * t, z + t * 0.5 - Math.sin(t / 6 * Math.PI) * 1.5, -1, y + k * t, z + t * 0.5 + Math.sin(t / 6 * Math.PI) * 1.5, t % 2 ? 0x58b048 : 0x449838);
  },
  cap(g, m) {
    // a fool's cap: three drooping horns in two colours, a bell on each, and a dagged collar
    const [A, B] = { pink: [0xe0307a, 0x5a2a9a], gold: [0xe8a830, 0x2a6a48], blue: [0x3a6ae0, 0xf0f0f8] }[m] || [0xe0307a, 0x5a2a9a];
    for (let z = -8; z <= 3; z++) for (let y = -9; y <= 9; y++) for (let x = -7; x <= 7; x++) { const w = 1 - Math.max(0, z) * 0.06; if ((x * x) / 50 + (y * y) / 80 <= w * w) g.set(x, y, z, z < -6 ? 0xf0d060 : y > 0 ? A : B); }
    for (const [d, c, h] of [[-1, B, 12], [1, A, 12], [0, 0xf0f0f8, 15]]) for (let t = 0; t <= 1; t += 0.02) { const y = d * (4 + t * 13), z = 2 + Math.sin(t * Math.PI * (d ? 0.78 : 0.5)) * h, r = 5 * (1 - t) + 1.3; g.ell(d ? 0 : 1, d ? y : t * 3, z, r * 0.9, r, r, c); if (t > 0.97) g.ell(1, d ? y : 3, z - (d ? 2 : -2), 2, 2.2, 2.2, GOLD[2]); }
    for (let k = -2; k <= 2; k++) for (let v = 0; v < 5; v++) g.box(6 - Math.abs(k), k * 4 - (4 - v) * 0.45, -9 - v, 7 - Math.abs(k), k * 4 + (4 - v) * 0.45, -9 - v, k % 2 ? A : B);
  },
  mirror(g) {
    // a standing glass in a gilded frame, and it is not the room it shows: a violet eye, open
    for (let y = -11; y <= 11; y++) for (let z = -17; z <= 17; z++) { const d = (y / 10) ** 2 + (z / 16) ** 2; if (d > 1.15) continue; if (d > 0.82) { g.box(-1, y, z, 2, y, z, d > 1 ? GOLD[0] : GOLD[2]); continue; }
      const lid = Math.abs(z) - 5.4 * (1 - (y / 9) ** 2), r = Math.hypot(y, z); g.set(0, y, z, lid > 0 ? (lid < 1 ? glow(0xffffff) : glow((y + z + 60) % 13 < 2 ? 0x8a6ae0 : 0x3a2470)) : r < 1.6 ? 0x0a0614 : r < 4 ? glow(0xff70e0) : glow(0xf4ecff)); }
    g.ell(1, 0, 19, 2, 3, 2.4, GOLD[1]); g.ell(2, 0, 19, 1.4, 1.4, 1.4, glow(0xff50c0)); g.box(-1, -8, -20, 3, 8, -18, GOLD[0]);
  },
  door(g) {
    // a small round-topped door standing by itself, ajar, and a garden's light behind it
    const top = (y) => 9 + Math.sqrt(Math.max(0, 100 - y * y)) * 0.9;
    for (let y = -12; y <= 12; y++) for (let z = -18; z <= 21; z++) { const t = 9 + Math.sqrt(Math.max(0, 144 - y * y)) * 0.95; if (z > t) continue; if (Math.abs(y) > 9 || z > top(y)) g.box(-3, y, z, 2, y, z, (y * 3 + z * 5 + 90) % 11 < 2 ? 0xb8a8c8 : 0x8a7a9c); else g.set(-3, y, z, glow(z > -6 + Math.sin(y) * 2 ? ((y * 5 + z * 9 + 99) % 29 === 0 ? 0xffffff : z > 6 ? 0xffe0f4 : 0xffb0dc) : (y * 7 + z * 3 + 99) % 13 < 2 ? 0xff60a0 : 0x68d068)); }
    for (let i = 0; i <= 11; i++) for (let z = -18; z <= 18; z++) { const y = -9 + i * 1.6; if (z > top(y)) continue; g.set(2 + Math.round(i * 1.5), Math.round(-9 - i * 0.35), z, i % 4 === 0 ? 0x3a1450 : 0x7a2a8a); }
    g.ell(17, -12, -1, 1.4, 1.4, 1.4, GOLD[2]); g.box(-4, -14, -20, 6, 14, -19, 0x5a4e68);
    for (const [y, z] of [[-4, -17], [1, -16], [5, -17], [8, -15]]) { g.box(0, y, -18, 0, y, z, 0x3a8a3a); g.ell(0, y, z + 1, 1, 1.4, 1.4, glow(y % 2 ? 0xffe070 : 0xff70b0)); }
  },
  marionette(g) {
    // the crossed bars above, five strings, and what hangs from them
    for (let i = -12; i <= 12; i++) { g.box(0, i, 17 + i * 0.15, 1, i, 18 + i * 0.15, 0x8a5a30); if (Math.abs(i) < 8) g.box(i, -1, 18, i, 1, 19, 0x6a4020); }
    const s = (y0, z0, y1, z1) => { for (let t = 0; t <= 1; t += 0.02) g.set(1, Math.round(y0 + (y1 - y0) * t), Math.round(z0 + (z1 - z0) * t), glow(0xe8c8ff)); };
    s(-12, 15, -9, 1); s(12, 18, 10, 4); s(0, 17, 0, 8); s(-5, 16, -5, -13); s(6, 17, 6, -9);
    g.ell(1, 0, 5, 3.4, 3.8, 3.8, 0xf4e0c8); for (const y of [-1.6, 1.6]) g.box(4, y, 5, 5, y, 6, 0x2a1430); g.box(4, -1, 3, 5, 1, 3, 0xd03060); g.ell(0, 0, 8, 3.4, 4, 2, 0x7a2a8a);
    for (let z = -8; z <= 1; z++) { const w = 3 + (1 - z) * 0.45; g.box(-2, -w, z, 3, w, z, (z & 1) ? 0xc02868 : 0xe04888); }
    for (const [y0, z0, y1, z1] of [[-3, 0, -9, 1], [3, 0, 10, 4], [-3, -8, -5, -14], [3, -8, 6, -10], [6, -10, 5, -15]]) for (let t = 0; t <= 1; t += 0.1) g.ell(1, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t, 1.3, 1.3, 1.3, 0xe8ccaa);
  },
  spiral(g) {
    // look into it: two arms of light winding in to nothing
    for (let y = -18; y <= 18; y++) for (let z = -18; z <= 18; z++) { const d = Math.hypot(y, z); if (d > 18) continue; const a = Math.atan2(z, y), k = ((a / TAU) * 2 + Math.pow(d, 0.8) * 0.26 + 40) % 1; g.set(Math.round(d * 0.28), y, z, d > 16.8 ? GOLD[2] : d < 1.8 ? glow(0xffffff) : glow(k < 0.44 ? 0xff60d0 : k < 0.52 ? 0xffd0f4 : 0x2a0e4a)); }
  },
  tent(g) {
    // the big top: striped, scalloped, a flag at the peak
    const c = (k) => (((k % 2) + 2) % 2 ? 0xe02858 : 0xf8f0e4);
    for (let z = -15; z <= 1; z++) for (let k = 0; k < 160; k++) { const a = (k / 160) * TAU, x = Math.cos(a) * 9, y = Math.sin(a) * 14; if (x > 3 && Math.abs(y) < 3 + (1 - z) * 0.12) { g.set(Math.round(x) - 3, Math.round(y), z, glow(0xffd070)); continue; } g.set(Math.round(x), Math.round(y), z, c(Math.floor(k / 10))); }
    for (let z = 1; z <= 17; z++) { const t = (z - 1) / 16, r = 1.18 * Math.pow(1 - t, 1.25) + 0.03; for (let k = 0; k < 160; k++) { const a = (k / 160) * TAU; g.set(Math.round(Math.cos(a) * 9 * r), Math.round(Math.sin(a) * 14 * r), z, c(Math.floor(k / 10))); } }
    for (let k = 0; k < 160; k++) { const a = (k / 160) * TAU, h = 1 + Math.round(Math.abs(Math.sin(k / 10 * Math.PI)) * 2); g.box(Math.cos(a) * 10.6, Math.sin(a) * 16.4, 1 - h, Math.cos(a) * 10.6, Math.sin(a) * 16.4, 1, 0xf0c040); }
    g.box(0, 0, 17, 0, 0, 23, 0xe8c860); g.box(0, 1, 20, 0, 6, 23, 0x5a2a9a); g.box(-9, -16, -17, 9, 16, -16, 0x4a7a3a);
  },
  mushroom(g) {
    for (let z = -14; z <= 1; z++) g.ell(0, Math.sin(z * 0.2) * 1.2, z, 3.4, 3.6 + Math.max(0, -z - 9) * 0.3, 1, z % 5 ? 0xf4ead8 : 0xdccfb8);
    for (let z = 0; z <= 11; z++) { const r = 13 * Math.sqrt(1 - (z / 11.5) ** 2); for (let x = -r * 0.8; x <= r * 0.8; x++) for (let y = -r; y <= r; y++) if ((x / 0.8) ** 2 + y * y <= r * r) g.set(Math.round(x), Math.round(y), z, z === 0 ? 0xf0d8c0 : 0xe03058); }
    for (const [y, z, r] of [[-7, 4, 2.2], [1, 6, 2.6], [8, 3, 1.8], [-2, 1.5, 1.4], [5, 9, 1.4]]) g.ell(Math.sqrt(Math.max(0, 1 - (y / 13) ** 2 - (z / 11.5) ** 2)) * 10.4, y, z, 1.2, r, r, 0xfff8f0);
  },
  cat(g) {
    // the black cat from Trap Trick's own game, sitting: a wine collar and its bell, four white feet, a white tip to the tail
    const F = (x, y, z) => ((x * 3 + y * 5 + z * 7 + 90) % 11 < 3 ? 0x38334a : 0x2a2638), W = 0xf4f0e8;
    for (let t = 0; t <= 1; t += 0.015) g.ell(-3 + t * 3, 8 + Math.sin(t * 3.4) * 6, -15 + t * 24, 1.8, 1.8, 1.8, t > 0.86 ? W : F);
    g.ell(-3, 0, -7, 7, 7.5, 10, F); g.ell(1, 0, -3, 5, 5.5, 8, F);
    for (const q of [-1, 1]) { g.ell(-1, q * 6, -12, 6.5, 3.4, 5, F); g.ell(6, q * 7.4, -16.4, 2.8, 2, 1.2, W); g.box(4, q * 3 - 1.6, -16, 7, q * 3 + 1.6, -5, F); g.box(4, q * 3 - 1.8, -17, 8, q * 3 + 1.8, -14, W); }
    for (let k = 0; k < 90; k++) { const a = (k / 90) * TAU; g.box(1 + Math.cos(a) * 6, Math.sin(a) * 6.2, 2, 1 + Math.cos(a) * 6, Math.sin(a) * 6.2, 4, 0x9a1c44); }
    g.ell(3, 0, 10, 6.5, 8, 6.8, F); g.ell(8.6, 0, 7, 1.8, 3, 2, 0x4a4560);
    for (const q of [-1, 1]) {
      for (let k = 0; k <= 8; k++) { const w = 3.4 * (1 - k / 9); g.box(1, q * (5 + k * 0.25) - w, 14 + k, 4, q * (5 + k * 0.25) + w, 14 + k, F); if (w > 1.2) g.box(5, q * (5 + k * 0.25) - w + 1.2, 14 + k, 5, q * (5 + k * 0.25) + w - 1.2, 14 + k, 0xd87898); }
      g.ell(8.6, q * 3.6, 11, 1.2, 1.9, 1.8, glow(0xf8d040)); g.box(10, q * 3.6, 10, 10, q * 3.6, 12, 0x120c18);
      for (const [z, d] of [[7, 0.05], [6, -0.12]]) for (let y = 4; y <= 12; y++) g.set(8, q * y, Math.round(z + (y - 4) * d), 0xd8d4e0);
    }
    g.box(10, -1, 8, 10, 1, 8, 0xf08ca8); g.set(10, 0, 7, 0xc05878);
    g.ell(8, 0, 0.5, 2, 2.4, 2.4, GOLD[2]); g.box(10, -1, -0.5, 10, 1, -0.5, 0x5a4010); g.set(10, 0, -1.5, 0x5a4010);
  },
  slash(g) {
    // four claws' worth, all at once
    for (let k = 0; k < 4; k++) for (let t = 0; t <= 1; t += 0.012) { const w = Math.sin(t * Math.PI) * 1.9 + 0.2, y = -14 + k * 8 + (1 - t) * 11 + Math.sin(t * Math.PI) * 2.5, z = 17 - t * 34 - Math.abs(k - 1.5) * 2; for (let u = -w - 0.8; u <= w + 0.8; u += 0.5) g.set(k, Math.round(y + u), Math.round(z + u * 0.3), glow(Math.abs(u) < w * 0.55 ? 0xffffff : 0xff4a90)); }
  },
  panther(g) {
    // the cat as the dark would have it: a great head, lamps for eyes, the night still coming off it
    const F = (x, y, z) => ((x * 3 + y * 5 + z * 7 + 200) % 13 < 3 ? 0x3c2c5c : 0x281e42), E = glow(0xff50e0);
    for (let k = 0; k < 13; k++) { const a = (k / 12) * Math.PI * 1.3 - 0.47, l = 8 + (k * 5) % 7; for (let t = 0; t <= 1; t += 0.03) { const r = 12 + t * l, b = a + Math.sin(t * 3) * 0.22, w = 2.6 * (1 - t); g.ell(-5, Math.cos(b) * r * 1.1, Math.sin(b) * r + 1, 0.6, w, w, glow(t < 0.45 ? 0x3a1c78 : 0x7a3ad0)); } }
    g.ell(0, 0, 2, 9, 14, 12, F); g.ell(4, 0, 6, 7, 10, 6, F);
    for (const q of [-1, 1]) {
      g.ell(-1, q * 11, 13, 2.6, 4.6, 5, F); g.ell(1.6, q * 11, 13, 1, 2.6, 3, 0x6a3a7a);
      g.ell(7, q * 8, -3, 4, 5, 5, F);
      for (let y = 3; y <= 10; y++) { const h = y < 5 ? 0 : y < 9 ? 1 : 0; g.box(10, q * y, 4 + (y - 3) * 0.45 - h, 12, q * y, 4 + (y - 3) * 0.45 + h, y === 6 || y === 7 ? glow(0xffffff) : E); g.box(9, q * y, 7 + (y - 3) * 0.5, 13, q * y, 8 + (y - 3) * 0.5, 0x1a1230); }
    }
    g.ell(9, 0, 0, 5, 4, 5, F); g.ell(11, 0, -3, 4.6, 6.4, 3.4, F); g.box(14, -2, 0, 16, 2, 1, 0xb04a80); g.box(15, -1, -1, 15, 1, -1, 0xb04a80);
    g.box(8, -6, -11, 14, 6, -6, 0x30081c); g.box(9, -4, -11, 15, 4, -10, 0xd04870); g.ell(6, 0, -13, 6, 7, 2.4, F);
    for (const q of [-1, 1]) { for (let k = 0; k < 6; k++) g.box(14, q * 4.4 - (k < 2 ? 1 : 0), -6 - k, 15, q * 4.4 + (k < 4 ? 1 : 0), -6 - k, 0xfff8ea); for (let k = 0; k < 4; k++) g.box(13, q * 3.6, -11 + k, 14, q * 3.6 + (k < 2 ? 1 : 0), -11 + k, 0xfff8ea); for (let y = 0; y <= 2; y++) g.box(14, q * y, -6, 14, q * y, -6, 0xf0e8d8); }
  },
  bell(g) {
    // the bell off its collar, and the wine ribbon it hangs from
    g.ell(0, 0, -3, 10, 11, 11, (x, y, z) => (y < -4 && z > 0 ? GOLD[2] : z < -9 || y > 7 ? GOLD[0] : GOLD[1]));
    for (let a = 0; a < 140; a++) { const t = (a / 140) * TAU; g.box(Math.cos(t) * 10.8, Math.sin(t) * 11.8, -4, Math.cos(t) * 10.8, Math.sin(t) * 11.8, -2, GOLD[2]); }
    g.box(6, -1, -14, 11, 1, -6, 0x2a1a08); g.ell(9.6, 0, -7, 1.6, 2.6, 2.6, 0x2a1a08); g.ell(8.6, 0, -11, 1.6, 1.6, 1.6, 0x8a8e96);
    const W = (x, y, z) => ((y + z + 90) % 7 < 2 ? 0x7a1434 : 0xb42452);
    for (const q of [-1, 1]) { for (let t = 0; t <= 1; t += 0.02) { const w = Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.8) * 5; g.box(2, q * (1 + t * 14), 12 + t * 3 - w, 4, q * (1 + t * 14), 12 + t * 3 + w, W); } for (let t = 0; t < 11; t++) g.box(4, q * (2 + t * 0.9) - 1.6, 11 - t, 5, q * (2 + t * 0.9) + 1.6, 11 - t, W); }
    g.ell(4, 0, 12, 2.4, 2.8, 3, 0xd83a68);
  },
  lives(g) {
    // nine of them: eight small and pale about one that is still burning, with ears
    const heart = (X, Y, Z, s, f) => { for (let y = -s * 1.3; y <= s * 1.3; y += 0.5) for (let z = -s * 1.3; z <= s * 1.3; z += 0.5) { const a = y / s, b = z / s, k = (a * a + b * b - 1) ** 3 - a * a * b * b * b; if (k <= 0) g.box(X - 1, Y + y, Z + z, X + Math.round(Math.max(0, 1 - a * a - b * b) * s * 0.5), Y + y, Z + z, f(a, b)); } };
    for (let k = 0; k < 8; k++) { const a = TAU / 4 + (k / 8) * TAU; heart(0, Math.cos(a) * 19, Math.sin(a) * 19, 3.4, (u, v) => glow(v > 0.3 && u < 0 ? 0xffffff : k % 2 ? 0xff9ac8 : 0xc8a0ff)); }
    for (const q of [-1, 1]) for (let k = 0; k <= 7; k++) { const w = 3.4 * (1 - k / 8); g.box(1, q * 6.4 - w, 7 + k, 3, q * 6.4 + w, 7 + k, glow(k < 5 && w > 1.4 ? 0xff5a90 : 0xf02a68)); }
    heart(2, 0, 0, 9.5, (u, v) => glow(u < -0.25 && v > 0.35 && u > -0.75 ? 0xffd0e0 : u * u + v * v > 0.85 || v < -0.6 ? 0xc01850 : 0xf03a74));
    for (const q of [-1, 1]) { g.ell(8, q * 3.6, 1.4, 1, 1.7, 1.9, glow(0xffe060)); g.box(9, q * 3.6, 0, 9, q * 3.6, 3, 0x2a0818); }
  },
  grin(g) {
    // what is left when the cat has gone
    for (let y = -19; y <= 19; y++) {
      const e = Math.abs(y) / 19, hi = Math.round(-9 + e * e * 17), lo = Math.round(-17 + e * e * 25.5 - (1 - e) * 1); const x = Math.round((1 - e * e) * 6);
      for (let z = lo; z <= hi; z++) { const edge = z === lo || z === hi || Math.abs(y) > 17, gap = (y + 80) % 5 === 0, mid = z === Math.round((lo + hi) / 2); g.box(x - 2, y, z, x, y, z, edge ? glow(0xff50c8) : gap || mid ? glow(0x8a2a8a) : glow(z > (lo + hi) / 2 ? 0xffffff : 0xf0e4ff)); }
    }
    for (const q of [-1, 1]) for (let y = -6; y <= 6; y++) for (let z = -5; z <= 5; z++) { const Z = z - q * y * 0.25, d = (y / 6) ** 2 + (Z / 4.2) ** 2; if (d <= 1) g.set(3, q * 9 + y, 9 + z, Math.abs(y) < 1.2 ? 0x18081c : glow(d > 0.72 ? 0x58c020 : d > 0.3 ? 0xb8f040 : 0xf4ffa0)); }
    for (const [y0, z0, l, d] of [[-21, 17, 8, 1], [14, 19, 8, -1], [-24, 4, 6, 1], [19, 4, 6, -1]]) for (let t = 0; t <= 1; t += 0.05) g.box(-2, y0 + t * l, z0 + Math.sin(t * Math.PI) * 2.4 * 1 + t * d * 2, -1, y0 + t * l, z0 + 1 + Math.sin(t * Math.PI) * 2.4 + t * d * 2, glow(0xb040c0));
  },
  trapeze(g) {
    // out over the crowd: the ropes, the bar, somebody hanging from it by the hands at the top of the swing
    const k = 0.42, B = 6, at = (y, z) => y + (z - 24) * k;
    for (const y of [-7, 7]) for (let z = B; z <= 24; z += 0.4) g.box(0, at(y, z), z, 1, at(y, z), z, (Math.floor(z * 1.4) % 3) ? 0xf0e4c8 : 0xc8b488);
    g.box(-1, at(-10, B), B, 2, at(10, B), B + 1, GOLD[1]); for (const y of [-10, 10]) g.ell(0, at(y, B), B + 0.5, 1.6, 1.6, 1.6, GOLD[2]);
    const limb = (a, b, r, c) => { for (let t = 0; t <= 1; t += 0.05) g.ell(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, r, r, r, c); }, O = at(0, B), SK = 0xf4dcc4, D = (x, y, z) => ((Math.floor((y + z + 90) / 3) + Math.floor((y - z + 90) / 3)) % 2 ? 0x3a6ae0 : 0xf4f4fa);
    limb([1, O - 4, B], [1, O - 5, B - 7], 1.1, SK); limb([1, O + 3, B], [1, O - 1, B - 7], 1.1, SK);
    g.ell(2, O - 3, B - 5, 2.8, 3, 3, SK); g.ell(1, O - 2.4, B - 4, 3, 3.4, 3, 0xf2559f); limb([0, O - 1, B - 4], [-1, O + 6, B - 5], 1.4, 0xf2559f);
    limb([1, O - 3.4, B - 9], [1, O - 6, B - 16], 2.6, D); limb([1, O - 6, B - 16], [1, O - 13, B - 23], 1.7, D); limb([1, O - 6, B - 16], [2, O - 18, B - 17], 1.7, D); limb([1, O - 13, B - 23], [1, O - 15, B - 26], 1.2, 0xe0307a); limb([2, O - 18, B - 17], [2, O - 22, B - 17], 1.2, 0xe0307a);
  },
  bigtop(g) {
    // a striped drum in the ring, two spotlights crossed, and the star of it in the air above
    for (const q of [-1, 1]) for (let z = -16; z <= 24; z++) { const t = (z + 16) / 40, c = q * (18 - t * 30), w = 2 + t * 6; for (let y = -w; y <= w; y += 0.7) g.set(-9 + (q > 0 ? 1 : 0), Math.round(c + y), z, glow(Math.abs(y) > w * 0.72 ? 0x5a4a28 : 0x8a7238)); }
    for (let z = -18; z <= -9; z++) for (let k = 0; k < 130; k++) { const a = (k / 130) * TAU, r = 1 + (-9 - z) * 0.025; g.set(Math.round(Math.cos(a) * 9 * r), Math.round(Math.sin(a) * 12 * r), z, z === -9 || z === -18 ? 0xf0c040 : Math.floor(k / 10) % 2 ? 0xe02858 : 0xf8f0e4); }
    g.ell(0, 0, -9, 8.6, 11.6, 0.4, 0xf8dc80);
    for (let y = -15; y <= 15; y++) for (let z = -15; z <= 15; z++) { const d = Math.hypot(y, z), a = Math.atan2(y, z), k = Math.abs((((a / TAU) * 5 + 10.5) % 1) - 0.5) * 2, R = 14.5 * (1 - 0.56 * k), e = d / R; if (e > 1) continue; const side = ((a / TAU) * 10 + 20) % 2 < 1; g.box(0, y, z + 9, Math.round((1 - e) * 5), y, z + 9, e > 0.9 ? GOLD[0] : side ? 0xffe880 : 0xe0a828); }
    for (const [y, z] of [[-19, 18], [18, 20], [-16, 2], [19, 3], [0, 27]]) { g.box(0, y - 1, z, 0, y + 1, z, glow(0xffffff)); g.box(0, y, z - 1, 0, y, z + 1, glow(0xffffff)); }
  },
  elements(g) {
    // fire, water, earth and wind, called with not a word said: the ring that joins them, and nothing at the middle but the thought
    for (let k = 0; k < 120; k++) { const t = (k / 120) * TAU; if (k % 6 < 4) g.set(-3, Math.round(Math.cos(t) * 14), Math.round(Math.sin(t) * 14), glow(0x7a8cf0)); }
    for (let i = 0; i <= 26; i++) { const t = i / 26, r = 6.2 * Math.sin(Math.min(1, t * 1.6) * Math.PI * 0.5) * (1 - t) ** 0.7 * 1.25; g.ell(0, Math.sin(t * 5) * t * 2, 8 + t * 17, r, r, 0.6, (x, y) => glow(Math.hypot(x, y) < r * 0.45 ? 0xfff0a0 : t < 0.45 ? 0xff9a28 : 0xf04a18)); } // fire, above
    for (let i = 0; i <= 22; i++) { const t = i / 22, r = t < 0.45 ? 6 * Math.sqrt(1 - ((0.45 - t) / 0.45) ** 2) : 6 * (1 - (t - 0.45) / 0.55) ** 0.9; g.ell(0, 14, -8 + t * 17, r, r, 0.6, (x, y) => (y < 12 && x > 1 && t < 0.6 && t > 0.3 ? 0xffffff : t < 0.3 ? 0x2468d8 : 0x4aa8ff)); } // water, to one side
    g.ell(0, 0, -15, 6, 7, 5.4, (x, y, z) => ((x * 7 + y * 3 + z * 5 + 300) % 9 < 2 ? 0x5e5244 : z > -13 ? 0xb8a488 : 0x8c7a62)); g.ell(2, 4, -11, 3, 3.4, 3, 0xa8947a); g.ell(1, -5, -18, 4, 3, 2.6, 0x6e604e); // earth, below
    for (let k = 0; k < 3; k++) for (let i = 0; i < 60; i++) { const t = i / 60, b = t * 4.4 + k * 2.1, r = 2 + t * 6; g.ell(Math.sin(b) * 2, -14 + Math.cos(b) * r, Math.sin(b) * r, 0.6, 0.9, 0.9, glow(t > 0.6 ? 0xd8ffe8 : 0x70e8b0)); } // wind, the other
    g.ell(1, 0, 0, 1.6, 1.8, 1.8, glow(0xffffff)); for (const [y, z] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) g.set(1, y, z, glow(0xc0d0ff));
  },
  mud(g) {
    // the ground gone to soup under somebody: a sinking helm, the hilt of a sword, a hand
    const at = (u, v) => [-v * 0.9, u, -8 + v * 0.5];
    for (let u = -24; u <= 24; u += 0.8) for (let v = -14; v <= 14; v += 0.6) { const d = Math.hypot(u / 23, v / 13); if (d > 1) continue; const [x, y, z] = at(u, v), a = Math.atan2(v / 13, u / 23), w = Math.sin(d * 15 - a * 2); g.box(x, y, z - (d > 0.88 ? 3 : 1), x, y, z, d > 0.9 ? 0x5a4026 : w > 0.55 ? 0xa87a48 : w > -0.2 ? 0x7e5830 : 0x5e3e20); }
    for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU, [x, y, z] = at(Math.cos(a) * 24, Math.sin(a) * 13.6); g.ell(x, y, z, 2.4, 2.6 + (k % 3), 2 + (k % 2), k % 2 ? 0x8c7a62 : 0x6e604e); }
    const h = off(g, 5, -8, -7); h.ell(0, 0, 0, 5, 5.4, 6.4, (x, y, z) => (z < -7 ? -1 : 0x9aa2b0)); h.box(4, -4, 0, 5, 4, 1, 0x14141a); h.box(4, 0, -3, 5, 0, 3, 0x14141a); for (let k = 0; k < 7; k++) h.ell(-k * 0.8, 0, 7 + Math.sin(k * 0.5) * 2, 1, 1.2, 1.6, 0xc02838);
    tube(g, [2, 9, -8], [2, 13, 9], 0.9, 0.9, 0xc8ccd8); tube(g, [2, 8.6, 7], [2, 17, 5], 1, 1, GOLD[1]); tube(g, [2, 13, 9], [2, 14, 13], 1, 1, 0x5a3218); g.ell(2, 14.4, 14.6, 1.5, 1.5, 1.5, GOLD[2]);
    tube(g, [-7, 2, -5], [-6, 0, 5], 1.7, 1.5, 0x7a8292); g.ell(-6, 0, 7, 1.6, 2.2, 2, 0xe0b890); for (let k = -1; k <= 2; k++) tube(g, [-6, k * 1.4 - 0.6, 8], [-5.4, k * 2.1 - 0.8, 12 - Math.abs(k - 0.5)], 0.6, 0.5, 0xe0b890);
    for (const [u, v, r] of [[0, -7, 1.8], [16, -4, 1.4], [-17, 1, 1.6], [6, -10, 1.2]]) { const [x, y, z] = at(u, v); g.ell(x, y, z + 1, r, r, r, 0xc09058); }
  },
  cloud(g, m) {
    // a thunderhead with the rain under it; 'emperor': the whole sky's worth, three bolts at once, and it wears a crown
    const big = m === 'emperor', puffs = big ? [[0, 0, 4, 9, 14, 7], [-1, -13, 2, 7, 9, 6], [-1, 13, 2, 7, 9, 6], [0, -6, 10, 7, 9, 6], [0, 7, 10, 7, 9, 6], [2, 0, 13, 6, 8, 5]] : [[0, 0, 6, 8, 12, 6], [-1, -11, 4, 6, 7, 5], [-1, 11, 4, 6, 8, 5], [0, -4, 11, 6, 8, 5], [0, 6, 10, 5, 6, 4]];
    for (const [x, y, z, a, b, c] of puffs) g.ell(x, y, z, a, b, c, (X, Y, Z) => { const t = (Z - z) / c + ((X * 3 + Y * 5 + Z * 7 + 300) % 7) * 0.04; return t > 0.45 ? (big ? 0x8a86b8 : 0xb8c4d8) : t > -0.1 ? (big ? 0x5a5690 : 0x7a88a4) : big ? 0x34305e : 0x4a566e; });
    const bolt = (y, z, k, s) => { let p = [y, z]; for (const [dy, dz] of [[-4, -8], [5, -2], [-5, -9], [3.4, -1.4], [-3, -7]]) { const q = [p[0] + dy * s, p[1] + dz * s]; for (let t = 0; t <= 1; t += 0.03) for (let u = -1.4 * s; u <= 1.4 * s; u += 0.6) g.box(6 + k, p[0] + (q[0] - p[0]) * t + u, p[1] + (q[1] - p[1]) * t, 7 + k, p[0] + (q[0] - p[0]) * t + u, p[1] + (q[1] - p[1]) * t, glow(Math.abs(u) < 0.6 ? 0xffffff : 0xffe040)); p = q; } };
    if (big) { bolt(1, 0, 3, 1.05); bolt(-12, -1, 0, 0.8); bolt(14, -1, 0, 0.8); PROPS.crown(off(g, 2, 0, 18), 'gold'); } else { bolt(1, 1, 2, 1); for (let k = 0; k < 15; k++) { const y = -16 + k * 2.4, z = -6 - (k * 7) % 11; if (Math.abs(y) < 4) continue; g.box((k % 3) * 3 - 4, y, z - 4, (k % 3) * 3 - 4, y, z, 0x70b0f0); } }
  },
  wave(g, m) {
    // a great wave with its lip curling over; 'frozen': the same one, stopped, and the spikes it stopped into
    const ice = m === 'frozen', C = ice ? [0x5aa8e0, 0x90d0f8, 0xc8ecff, 0xffffff] : [0x1448a8, 0x2478e0, 0x50b0ff, 0xf4fcff];
    for (let x = -7; x <= 7; x++) {
      const s = Math.sin(x * 0.5) * 0.9, put = (y, z, c) => g.set(x, Math.round(y), Math.round(z + s), c);
      for (let i = 0; i <= 150; i++) { const t = i / 150, a = 3.6 - t * 5.4, r = 17 - t * 8.5, w = 7.5 * (1 - t) ** 0.7 + 1.2, cy = 3, cz = 1; for (let u = 0; u <= w; u += 0.6) { const R = r + u - 2; put(cy + Math.cos(a) * R, cz + Math.sin(a) * R, t > 0.8 || u > w - 1.2 && t > 0.3 ? C[3] : (Math.floor(u * 0.6 + t * 9) % 3 === 0) ? C[2] : u < w * 0.4 ? C[0] : C[1]); } }
      for (let y = -20; y <= 21; y++) { const h = -13 + Math.sin(y * 0.4 + x * 0.3) * 1.4; for (let z = -18; z <= h; z++) put(y, z, z > h - 1.4 ? (ice || (y + x) % 4 ? C[2] : C[3]) : z > -16 ? C[1] : C[0]); }
    }
    if (ice) for (const [y, z, h, l, x] of [[-17, -14, 26, -0.25, 7], [-9, -15, 18, 0.1, 9], [14, -14, 24, 0.3, 7], [7, -15, 13, -0.15, 10], [20, -15, 14, 0.4, 4]]) for (let k = 0; k <= h; k++) { const w = 3.2 * (1 - k / h) + 0.3; for (let u = -w; u <= w; u += 0.7) g.box(x - w * 0.6, y + k * l + u, z + k, x + w * 0.6 - Math.abs(u) * 0.5, y + k * l + u, z + k, u < 0 ? 0xf0fbff : 0x9ad8f8); }
    else for (const [y, z] of [[-6, 21], [2, 23], [11, 20], [16, 13], [18, 6], [-12, 17]]) g.ell(4, y, z, 1, 1.3, 1.3, 0xf4fcff);
  },
  snow(g) {
    // winter come to stay: one flake as big as a gate, over the spikes it grew
    for (let k = 0; k < 6; k++) { const a = Math.PI / 2 + k * TAU / 6, P = (r, b = 0) => [4, Math.cos(a) * r - Math.sin(a) * b, 4 + Math.sin(a) * r + Math.cos(a) * b], c = (x) => (x > 5 ? 0xffffff : x > 3 ? 0xc8ecff : 0x78bcec);
      tube(g, P(2), P(19), 1.7, 1.1, c); for (const [r, l] of [[8, 5], [13, 6.4]]) for (const q of [-1, 1]) tube(g, P(r), P(r + l * 0.75, q * l), 1.2, 0.7, c); g.ell(...P(20), 1.6, 1.8, 1.8, glow(0xe8faff)); }
    for (let y = -5; y <= 5; y++) for (let z = -5; z <= 5; z++) if (Math.abs(z) <= 4.4 && Math.abs(y) + Math.abs(z) * 0.55 <= 5) g.box(3, y, 4 + z, 7, y, 4 + z, Math.abs(y) + Math.abs(z) < 2.6 ? glow(0xffffff) : z > 0 ? 0xa8dcff : 0x5aa4e0);
    for (const [y, h, l, x] of [[-17, 15, -0.3, 0], [-11, 10, -0.1, 6], [17, 17, 0.3, 0], [11, 9, 0.15, 6], [0, 7, 0, 8], [-22, 8, -0.5, 4], [22, 8, 0.5, 4]]) for (let k = 0; k <= h; k += 0.6) { const w = 3 * (1 - k / h) + 0.3; for (let u = -w; u <= w; u += 0.7) g.box(x - w * 0.7, y + k * l + u, -21 + k, x + w * 0.7 - Math.abs(u) * 0.5, y + k * l + u, -21 + k, u < -w * 0.2 ? 0xf0fbff : u < w * 0.4 ? 0x9ad8f8 : 0x5a9cd8); }
    g.ell(0, 0, -21, 10, 24, 1.8, 0xe8f6ff);
  },
  mech(g, m) {
    // the Magic Armor, standing: plates over a stone frame, the pilot's light in the chest; 'zero': the last of them, white and gold and winged
    const z0 = m === 'zero', P = z0 ? 0xe8e8f0 : 0x6a7890, D = z0 ? 0x9a9cb0 : 0x46526a, T = z0 ? GOLD[2] : 0xb8862a, L = glow(z0 ? 0x70f0ff : 0xffc050);
    if (z0) for (const q of [-1, 1]) for (let k = 0; k < 4; k++) tube(g, [-6, q * 5, 10 - k * 2], [-8, q * (17 + k * 2.5 - (k > 2 ? 3 : 0)), 24 - k * 8.5], 1.6, 0.5, k % 2 ? GOLD[1] : glow(0x60d8ff));
    for (const q of [-1, 1]) {
      g.box(-3, q * 5 - 2, -19, 3, q * 5 + 2, -8, D); g.box(-4, q * 5.4 - 3, -20, 6, q * 5.4 + 3, -17, P); g.box(1, q * 5 - 3, -16, 4, q * 5 + 3, -9, P); g.box(4, q * 5 - 1, -13, 5, q * 5 + 1, -10, T);
      g.ell(0, q * 12, 7, 5.4, 5.4, 5, P); g.box(4, q * 12 - 3, 6, 5, q * 12 + 3, 7, T); g.box(-2, q * 13.4 - 2, -3, 2, q * 13.4 + 2, 4, D); g.box(-3, q * 13.6 - 3, -10, 5, q * 13.6 + 3, -3, P); g.ell(3, q * 13.6, -12, 3.4, 3, 2.6, D);
    }
    g.box(-4, -5, -9, 4, 5, -4, D); g.box(-5, -8, -4, 5, 8, 10, P); g.box(5, -7, -2, 6, 7, 8, (x, y, z) => (Math.abs(y) + Math.abs(z - 3) < 9 ? P : D)); g.box(6, -6, 7, 7, 6, 8, T); g.ell(6, 0, 2.5, 1.6, 2.8, 2.8, L); g.ell(7, 0, 2.5, 1.2, 1.3, 1.3, glow(0xffffff));
    g.box(-3, -4, 11, 4, 4, 18, P); g.box(5, -3, 14, 5, 3, 15, L); g.box(4, -4, 11, 5, 4, 12, D); g.box(-2, -1, 18, 5, 1, z0 ? 23 : 20, T); if (z0) for (const q of [-1, 1]) tube(g, [2, q * 3, 17], [0, q * 8, 24], 1, 0.4, GOLD[2]);
  },
  gatling(g, m) {
    // six barrels and the stone rounds that go through them
    const k = 0.42, M = m === 'gold' ? [0x9a7414, 0xe0b840, 0xfff0a0] : [0x3a4250, 0x6a7688, 0xb0bccc], at = (y, z) => z + y * k;
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, X = Math.cos(a) * 4, Z = Math.sin(a) * 4; for (let y = -2; y <= 21; y += 0.6) g.ell(X, y, at(y, Z), 1.4, 0.6, 1.4, i % 2 ? M[1] : M[2]); g.ell(X, 21.6, at(21.6, Z), 0.8, 0.6, 0.8, 0x0c0c12); }
    for (const y of [2, 11, 19]) for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU; g.box(Math.cos(a) * 6, y, at(y, Math.sin(a) * 6), Math.cos(a) * 6, y + 1, at(y, Math.sin(a) * 6), M[0]); }
    for (let y = -15; y <= -2; y += 0.6) g.ell(0, y, at(y, 0), 6.6, 0.8, 6.6, y > -4 || y < -13 ? M[2] : M[1]); tube(g, [2, -10, at(-10, 7)], [2, -14, at(-14, 14)], 1.2, 1.2, 0x5a3218); tube(g, [2, -14, at(-14, 14)], [2, -8, at(-8, 14)], 1.2, 1.2, 0x5a3218);
    for (let i = 0; i < 9; i++) { const t = i / 8, y = -8 + t * 13, z = at(-8, -6) - Math.sin(t * 2.4) * 11 - t * 2; g.box(4, y - 1, z - 2, 7, y, z + 2, i % 2 ? 0x9a8a72 : 0xb8a68a); g.box(4, y - 1, z + 2, 7, y, z + 3, GOLD[1]); }
    for (let i = 0; i < 9; i++) { const a = i * 0.7, r = 3 + (i % 3) * 2.4; g.ell(Math.cos(a) * r, 25 + (i % 4), at(25, Math.sin(a) * r), 0.6, 1.6, 1, glow(i % 2 ? 0xffe070 : 0xff9a28)); }
  },
  figurine(g, m) {
    // carved as small as a hand and fussed over for a month: a girl in a wide hat with a staff
    const s = m === 'gold' ? [0x9a7414, 0xd4a82a, 0xf8e070] : m === 'dark' ? [0x3e3a48, 0x5e5a6c, 0x8a869a] : [0x7c7060, 0xa89a84, 0xd4c8b0], F = (x, y, z) => s[(x * 3 + y * 5 + z * 7 + 300) % 11 < 2 ? 0 : z > 6 || x > 3 ? 2 : 1];
    g.box(-8, -9, -19, 8, 9, -16, 0x5a3218); g.box(-7, -8, -15, 7, 8, -15, GOLD[1]);
    for (let z = -14; z <= 2; z++) { const r = 6.6 - (z + 14) * 0.24; g.ell(0, 0, z, r, r, 0.4, F); } for (const q of [-1, 1]) { tube(g, [0, q * 3, 1], [3, q * 6, -5], 1.6, 1.4, F); tube(g, [-2, q * 3.4, 5], [-1, q * 5.4, -8], 1.5, 0.9, s[0]); }
    g.ell(0, 0, 6, 4, 4.4, 4.2, F); for (const q of [-1, 1]) g.box(4, q * 1.8, 6, 4, q * 1.8, 7, s[0]); g.ell(0, 0, 9.4, 8.6, 9.6, 0.8, s[2]); for (let z = 10; z <= 20; z++) { const r = 5 * (1 - (z - 10) / 11); g.ell(-(z - 10) * 0.2, (z - 10) ** 2 * 0.03, z, r, r, 0.4, z < 12 ? s[0] : F); }
    tube(g, [4, 7.4, -14], [4, 7.4, 13], 0.7, 0.7, s[0]); g.ell(4, 7.4, 15, 1.8, 1.8, 2, m === 'gold' ? glow(0xfff0a0) : s[2]);
  },
  eye(g) {
    // the demon's eye: it saw that a moment ago
    for (let y = -20; y <= 20; y++) { const h = 10.5 * (1 - (y / 20.5) ** 2) ** 0.8; for (let z = -h; z <= h; z++) { const r = Math.hypot(y, z), x = Math.round(Math.sqrt(Math.max(0, 1 - (y / 21) ** 2)) * 6), a = Math.atan2(z, y); let c = glow((y * 3 + z * 7 + 200) % 31 === 0 ? 0xff9090 : 0xf4e8f0); if (r < 9) c = glow(r > 8 ? 0x3a0a5a : Math.abs(y) < 1.3 && Math.abs(z) < 7.4 ? 0x0a0410 : Math.sin(a * 14) > 0.3 ? 0xff50a0 : r < 4.6 ? 0xffc060 : 0xb030e0); if (r < 9 && Math.hypot(y + 3, z - 4) < 1.6) c = glow(0xffffff); g.box(x - 2, y, z, x, y, z, c); } for (const q of [-1, 1]) { const z = q * (h + 1); g.box(3, y, z - 1, 7, y, z + 1, 0x1c1026); } }
    for (let k = 0; k < 9; k++) { const y = -16 + k * 4, h = 10.5 * (1 - (y / 20.5) ** 2) ** 0.8 + 1; tube(g, [4, y, h], [2, y * 1.25, h + 7 - Math.abs(k - 4) * 0.6], 1.2, 0.4, 0x2a1838); }
    for (const [y, z, l] of [[-22, -9, 7], [15, -12, 8], [-6, -16, 9]]) for (let t = 0; t < l; t++) g.box(0, y + t, z - Math.sin(t / l * 3) * 1.4, 0, y + t, z, glow(0x8a30c0));
  },
  echo(g) {
    // where they were, where they were after that, and where they are; the arrow has gone through the first two
    const man = (Y, l, C, X) => { const c = (x, y, z) => glow(C[(z + 60) % 6 < 1 ? 0 : 1]); tube(g, [X, Y, 12], [X, Y, 12], 3.4, 3.4, c); tube(g, [X, Y + l, 7], [X, Y + l * 2, -3], 3.4, 2.8, c); tube(g, [X, Y + l * 2, -4], [X, Y + 5 + l, -11], 1.9, 1.5, c); tube(g, [X, Y + 5 + l, -11], [X, Y + 3 + l, -18], 1.5, 1.4, c); tube(g, [X, Y + l * 2, -4], [X, Y - 5 + l, -10], 1.9, 1.5, c); tube(g, [X, Y - 5 + l, -10], [X, Y - 9 + l, -17], 1.5, 1.4, c); tube(g, [X, Y + l, 6], [X, Y + 7, 1], 1.5, 1.2, c); tube(g, [X, Y + l, 6], [X, Y - 6, 2], 1.5, 1.2, c); };
    man(-16, -0.6, [0x24386a, 0x2c4888], -7); man(-3, -1, [0x3464c0, 0x4080e0], -1); man(13, -1.6, [0xffffff, 0xb0f0ff], 6);
    tube(g, [2, -26, 5], [2, 4, 5], 0.7, 0.7, 0x9a7048); for (let k = 0; k < 6; k++) g.box(2, 4 + k, 5 - (5 - k) * 0.5, 2, 4 + k, 5 + (5 - k) * 0.5, IRON[2]); for (let k = 0; k < 6; k++) g.box(2, -26 + k, 5 - 2.4 + k * 0.2, 2, -26 + k, 5 + 2.4 - k * 0.2, 0xd03040);
  },
  scope(g) {
    // a very long way off, and in the middle of the glass
    for (let y = -20; y <= 20; y++) for (let z = -20; z <= 20; z++) { const d = Math.hypot(y, z); if (d > 20) continue; if (d > 16.6) { g.box(-1, y, z, d > 18.6 ? 2 : 4, y, z, d > 18.6 ? 0x2a2e38 : d > 17.6 ? 0x7a8292 : 0x14161c); continue; }
      const hill = -3 + Math.sin(y * 0.24 + 1) * 3, near = -9 + Math.sin(y * 0.17 + 3) * 3; g.set(0, y, z, glow(z < near ? 0x2c5a34 : z < hill ? 0x4a7aa0 : z > 9 ? 0x6ab0f0 : z > 3 ? 0x94ccf8 : 0xc8e8ff)); }
    g.box(1, -2, -2, 1, 2, 5, 0x5a4a58); for (const y of [-2, 0, 2]) g.box(1, y, 6, 1, y, 6, 0x5a4a58); g.box(1, 0, 6, 1, 0, 9, 0x3a2a30); g.box(1, 1, 8, 1, 3, 9, 0xe03040);
    for (let k = 4; k <= 16; k++) for (const [y, z] of [[k, 0], [-k, 0], [0, k], [0, -k]]) g.box(2, y, z + 1, 2, y, z + 1, glow(0xff3050)); for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU; g.set(2, Math.round(Math.cos(a) * 9), Math.round(1 + Math.sin(a) * 9), glow(0xff3050)); }
  },
  slug(g) {
    // one stone, pressed as hard as stone will go, and the air it has already broken
    const A = 0.5, c = Math.cos(A), s = Math.sin(A), U = (i, v) => [i * c - v * s, i * s + v * c];
    for (const [i, r, col] of [[-6, 11, 0xffffff], [-15, 14, 0xa0d8ff], [-24, 16, 0x5a90d0]]) for (let k = 0; k < 130; k++) { const a = (k / 130) * TAU, [y, z] = U(i + Math.cos(a) * r * 0.28, Math.sin(a) * r); g.ell(Math.cos(a) * r * 0.8, y, z, 0.6, 0.7, 0.7, glow(col)); }
    for (let i = -10; i <= 19; i += 0.5) { const t = (i + 10) / 29, r = t < 0.5 ? 6.4 : 6.4 * Math.sqrt(Math.max(0, 1 - ((t - 0.5) / 0.5) ** 2)), [y, z] = U(i, 0); g.ell(4, y, z, r, r, r * 0.9, (X, Y, Z) => (t > 0.86 ? glow(0xfff0b0) : t > 0.74 ? glow(0xff9a28) : (Math.floor(i * 0.5) + Math.floor((Z - Y) * 0.22) + 90) % 5 === 0 ? 0x4a4c58 : (X + Y * 3 + Z + 300) % 7 < 2 ? 0x8a8c98 : (Z > z ? 0xb8bac6 : 0x9a9ca8))); }
    for (let k = 0; k < 14; k++) { const [y, z] = U(-12 - (k * 7) % 20, ((k * 5) % 19) - 9); g.ell(3, y, z, 1, 1 + (k % 2), 1, k % 3 ? 0x8a7a64 : glow(0xffc060)); }
  },
  absorb(g) {
    // a black stone in a gold setting, and somebody's spell going into it
    for (let k = 0; k < 5; k++) for (let i = 0; i <= 70; i++) { const t = i / 70, a = (k / 5) * TAU + t * 2.3, r = 25 * (1 - t) + 7, w = 0.5 + Math.sin(t * Math.PI * 0.8) * 1.6; g.ell(2 + (1 - t) * 3, Math.cos(a) * r, Math.sin(a) * r, 0.7, w, w, glow([0x60e0ff, 0xff70c0, 0xffd060, 0x80ff90, 0xb080ff][k])); }
    for (let y = -10; y <= 10; y++) for (let z = -10; z <= 10; z++) { const d = Math.max(Math.abs(y), Math.abs(z), (Math.abs(y) + Math.abs(z)) * 0.72); if (d > 10) continue; const x = Math.round(5 + (d > 7 ? 0 : (7 - d) * 0.5)); if (d > 8) g.box(2, y, z, 6, y, z, d > 9 ? GOLD[0] : GOLD[2]); else g.box(2, y, z, x, y, z, Math.hypot(y + 3, z - 3) < 1.6 ? glow(0xffffff) : y + z * 1.6 > 6 ? 0x4a3a78 : (y - z + 40) % 9 < 1 ? glow(0x7a40d0) : 0x140e24); }
    for (const [y, z] of [[10, 10], [-10, 10], [10, -10], [-10, -10]]) g.ell(4, y * 0.8, z * 0.8, 2, 1.8, 1.8, GOLD[1]);
  },
  maw(g) {
    // it has swallowed the spell whole and is looking for another
    for (let k = 0; k < 220; k++) { const a = (k / 220) * TAU; for (let r = 13; r <= 20; r++) { const y = Math.cos(a) * r * 1.08, z = Math.sin(a) * r; g.ell((20 - Math.abs(r - 16) * 1.6) * 0.4 - 3, y, z, 1.4, 0.7, 0.7, (Math.floor(k / 8) + r) % 3 === 0 ? 0x1c4a46 : (Math.floor(k / 8) + r) % 3 === 1 ? 0x2c7068 : 0x3e9484); } }
    for (let y = -14; y <= 14; y++) for (let z = -13; z <= 13; z++) { const d = Math.hypot(y / 1.08, z); if (d < 13.4) g.set(-4, y, z, d > 10 ? 0x7a1838 : d > 7 ? 0x4a0c28 : 0x180410); }
    for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU + 0.2, l = k % 2 ? 5 : 7.5; for (let t = 0; t <= 1; t += 0.06) { const r = 14 - t * l; g.ell(4 + t * 2, Math.cos(a) * r * 1.08, Math.sin(a) * r, 0.7, 1.9 * (1 - t), 1.9 * (1 - t), 0xfff8ea); } }
    const S = off(g, -1, 0, 0); sigil(S, 5.6, 0, glow(0xffffff), glow(0x60e0ff), 5); for (let k = 0; k < 10; k++) { const a = k * 2.4, r = 6 + (k % 4); g.set(1, Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r), glow(k % 2 ? 0x60e0ff : 0xffffff)); }
    for (const q of [-1, 1]) { g.ell(4, q * 14, 15, 3, 3.6, 3, 0x2c7068); g.ell(6.6, q * 14, 15.4, 1, 2, 1.6, glow(0xffd040)); g.box(8, q * 14, 14, 8, q * 14, 17, 0x101010); }
  },
  moon(g, m) { const c = { gold: 0xffe080, silver: 0xd8e8ff, violet: 0xff80e0 }[m] || 0xffe080; for (let y = -10; y <= 10; y++) for (let z = -10; z <= 10; z++) if (Math.hypot(y, z) <= 10.2 && Math.hypot(y - 5, z - 2) > 8.6) for (const x of [0, 1]) g.set(x, y, z, x ? glow(c) : dark(c, 0.7)); },
  horns(g, m) {
    const [c, d, tip] = { demon: [0x3a1a20, 0x220e14, 0xe04030], dragon: [0xd8c8a0, 0xa08c60, 0xfff4d0], beast: [0x8a7050, 0x5e4a34, 0xe8dcc0] }[m] || [0x3a1a20, 0x220e14, 0xe04030];
    for (const s of [-1, 1]) for (let i = 0; i <= 44; i++) { const t = i / 44, a = t * 2.3, r = Math.max(0.5, 2.9 * (1 - t)); g.ell(0, s * (3 + Math.sin(a) * 9), -6 + t * 6 + (1 - Math.cos(a)) * 6.5, r, r, r, t > 0.86 ? tip : i % 6 === 0 ? d : c); }
    g.box(-2, -4, -8, 2, 4, -5, d);
  },
  leaf(g, m) { const [c, d, v] = m === 'gold' ? GOLD.slice().reverse() : [0x5ac04a, 0x348a30, 0xb0f090]; for (let z = -4; z <= 14; z++) { const t = (z + 4) / 18, w = Math.sin(Math.pow(t, 0.8) * Math.PI) * 6; for (let y = -Math.round(w); y <= w; y++) g.set(-Math.round(Math.abs(y) * 0.3), y, z, y === 0 || Math.abs(y) === ((z + 20) % 4) + 1 && Math.abs(y) < w - 1 ? v : y < 0 ? c : d); } g.box(0, 0, -11, 0, 0, -4, d); },
  totem(g, m) {
    const sp = m === 'spirit', w = sp ? 0x3a6a80 : 0x7a5230, d = sp ? 0x284a5c : 0x523620, e = glow(sp ? 0x90f8ff : 0xffb040);
    g.box(-4, -4, -16, 4, 4, 16, (x, y, z) => ((x * 3 + y * 5 + z * 2) % 9 === 0 ? d : w));
    for (const z of [-9, 1, 11]) { g.box(5, -4, z - 4, 5, 4, z - 4, d); for (const s of [-1, 1]) g.box(5, s * 3, z + 1, 5, s * 2, z + 2, e); g.box(5, -3, z - 2, 5, 3, z - 2, 0x1a120c); g.box(5, 0, z - 1, 6, 0, z + 1, sp ? 0xd8f8ff : 0xd04a2a); }
    for (const s of [-1, 1]) for (let k = 0; k < 9; k++) g.box(0, s * (5 + k), 9 + (k >> 1), 0, s * (5 + k), 13 + (k >> 2), k & 1 ? (sp ? 0xa0f0ff : 0xd8a030) : (sp ? 0x60b0d0 : 0xb03a28));
  },
  feather(g, m) { const [c, d] = { red: [0xd04030, 0x8a2018], blue: [0x4a90e0, 0x2a5a9a], gold: [0xf8d860, 0xc09020] }[m] || [0xd8d0c0, 0x9a9080]; for (let z = -8; z <= 14; z++) { const t = (z + 8) / 22, w = Math.round(Math.sin(Math.pow(t, 0.7) * Math.PI) * 4); for (let y = -w; y <= w; y++) if (!(Math.abs(y) === w && z % 5 === 0)) g.set(0, y + Math.round(t * t * 3), z, y === 0 ? 0xf4ecd8 : z > 9 ? d : c); } g.box(0, 0, -13, 0, 0, -8, 0xf4ecd8); },
  star(g, m) { const c = m === 'silver' ? 0xd8e8ff : 0xffe070; for (let y = -10; y <= 10; y++) for (let z = -10; z <= 10; z++) { const r = Math.hypot(y, z), a = Math.atan2(y, z), k = Math.abs((((a / TAU) * 5 + 10.5) % 1) - 0.5) * 2, R = 4.2 + (1 - k) * 0 + Math.pow(1 - Math.abs((((a / TAU) * 5 + 10) % 1) - 0.5) * 2, 1) * 0 + Math.pow(k, 1.3) * 6; if (r <= R) { g.set(0, y, z, dark(c, 0.75)); g.set(1, y, z, r < R - 1.5 ? glow(c) : c); } } },
  dice(g) { const c = 0xf4ecd8, p = 0x2a1a2a; g.box(-5, -5, -5, 5, 5, 5, c); for (const [y, z] of [[-3, -3], [3, 3], [0, 0], [-3, 3], [3, -3]]) g.box(5, y, z, 5, y + (y ? 0 : 1), z + (z ? 0 : 1), p); for (const [x, y] of [[-2, -2], [2, 2]]) g.box(x, y, 5, x + 1, y + 1, 5, 0xc02838); for (const [x, z] of [[-3, -3], [0, 0], [3, 3]]) g.box(x, -5, z, x + 1, -5, z + 1, p); },
  gear(g, m) { const [d, c, l] = m === 'brass' ? BRASS : IRON; for (let y = -12; y <= 12; y++) for (let z = -12; z <= 12; z++) { const r = Math.hypot(y, z), a = Math.atan2(y, z), tooth = Math.abs((((a / TAU) * 10 + 10) % 1) - 0.5) < 0.27, R = tooth ? 11.6 : 9; if (r > R || r < 3) continue; const spoke = r > 6.4 || r < 4.6 || Math.abs((((a / TAU) * 5 + 10) % 1) - 0.5) < 0.16; if (!spoke) continue; for (let x = -1; x <= 1; x++) g.set(x, y, z, x === 1 ? (r > R - 1 || r < 4 ? l : c) : d); } },
  cannon(g) {
    // along +z like a gun, its wheel below
    for (let z = -12; z <= 20; z++) { const r = z < -8 ? 3.6 : 5 - (z + 8) * 0.05 + (z > 17 ? 1 : 0); for (let x = -7; x <= 7; x++) for (let y = -7; y <= 7; y++) { const q = Math.hypot(x, y); if (q <= r && !(z > 12 && q < r - 2)) g.set(x, y, z, z % 9 === 0 || z > 17 ? BRASS[1] : q > r - 1 && x + y > 3 ? 0x6a6e78 : 0x3a3c44); } }
    for (let y = -9; y <= 9; y++) for (let z = -9; z <= 9; z++) { const r = Math.hypot(y, z); if (r <= 9.3 && (r > 7 || r < 2 || Math.abs(y) < 1 || Math.abs(z) < 1)) g.box(7, y - 6, z - 1, 8, y - 6, z - 1, r > 7 ? 0x6a4424 : 0x8a6238); }
    for (let i = 0; i < 12; i++) g.set(((i * 5) % 7) - 3, ((i * 3) % 7) - 3, 22 + (i % 4), glow(i & 1 ? 0xffb040 : 0xff6a20));
  },
  card(g, m) {
    const [c, pip] = { red: [0xf4f0e8, 0xc82038], blue: [0x2a3a7a, 0xa0c8ff], violet: [0x3a1a5a, 0xe090ff], gold: [0xf0d070, 0x8a1a48], black: [0xf4f0e8, 0x16121c] }[m] || [0xf4f0e8, 0xc82038];
    g.box(0, -7, -11, 0, 7, 11, (x, y, z) => (Math.abs(y) === 7 && Math.abs(z) === 11 ? -1 : Math.abs(y) === 7 || Math.abs(z) === 11 ? dark(c, 0.8) : c));
    for (let y = -5; y <= 5; y++) for (let z = -5; z <= 6; z++) { const spade = m === 'black', zz = spade ? z : -z + 1, on = Math.abs(y) + Math.abs(zz) * 0.8 < 4.4 && !(zz < -3) || (spade && y === 0 && z > -6 && z < 0) || (!spade && Math.hypot(Math.abs(y) - 2, z - 2) < 2.3); if (on) g.set(1, y, z, m === 'blue' || m === 'violet' || m === 'gold' ? glow(pip) : pip); }
    for (const s of [-1, 1]) g.box(1, s * 5, s * 8, 1, s * 5, s * 9, pip);
  },
  anvil(g) { g.box(-4, -11, 5, 4, 8, 9, (x, y, z) => (z === 9 ? 0x9a9ea8 : 0x4a4e58)); for (let k = 0; k < 7; k++) g.box(-3 + (k >> 1), 9 + k, 6 + (k >> 1), 3 - (k >> 1), 9 + k, 9, 0x5a5e68); g.box(-3, -5, 0, 3, 4, 4, 0x3a3e48); g.box(-5, -8, -4, 5, 7, -1, 0x4a4e58); g.box(-6, -9, -12, 6, 8, -5, (x, y, z) => ((y + z) % 5 === 0 ? 0x4a3018 : 0x6a4626)); },
  hat(g, m) { const [c, d, b] = m === 'green' ? [0x2a6a48, 0x1a4830, 0xe8a830] : [0x1e1a28, 0x12101a, 0xe0307a]; for (let z = 0; z <= 1; z++) g.disc(0, 0, 0, 0, -1, c); for (let x = -12; x <= 12; x++) for (let y = -12; y <= 12; y++) { const r = Math.hypot(x, y); if (r <= 12) g.set(x, y, r > 10.5 ? 1 : 0, r > 11 ? c : d); } for (let z = 1; z <= 17; z++) { const r = 7 + Math.max(0, z - 10) * 0.18; for (let x = -9; x <= 9; x++) for (let y = -9; y <= 9; y++) if (Math.hypot(x, y) <= r) g.set(x, y, z, z <= 4 ? b : (x + y + z) % 11 === 0 ? d : c); } g.box(7, 3, 4, 7, 6, 11, 0xf4f0e8); g.box(8, 4, 7, 8, 5, 8, b); },
};
