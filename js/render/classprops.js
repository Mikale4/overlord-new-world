// What stands beside the weapons in the pictures of the classes (data/classpics.js): fists, books' company, a crown, an
// hourglass. In small cubes like everything else, each this game's own. Drawn facing +x, +z up, y across (the hand
// frame of render/folk.js weaponGrid seen from its side), so a picture lays them out like the weapons.
import { VX } from './vox.js';
import { GRAVE_PROPS } from './graveprops.js';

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
  // ---- slimes, and what Rimuru has made of being one
  slime(g, m) {
    const C = { blue: [0x3a78d8, 0x6ab8f8, 0xc8f0ff], demon: [0x2a2c8a, 0x4a68d8, 0xb0b8ff], master: [0x3a90e0, 0x80d8ff, 0xf0ffff], eater: [0x1c6a5a, 0x34a888, 0xa8f8d8], acid: [0x4a8a10, 0x90d828, 0xf0ffa0] }[m] || [0x3a78d8, 0x6ab8f8, 0xc8f0ff];
    const Z = m === 'master' ? -5 : -7, R = m === 'master' ? 18 : 16, H = R * 0.74, flat = Z - H * 0.62;
    if (m === 'master') { // a halo of small lights behind, and a crown
      for (let k = 0; k < 220; k++) { const a = (k / 220) * TAU; for (const r of [22, 23]) g.set(-6, Math.round(Math.cos(a) * r), Math.round(1 + Math.sin(a) * r), glow(k % 22 < 3 ? 0xffffff : 0xf8d050)); } for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU + 0.15; g.ell(-6, Math.cos(a) * 22.5, 1 + Math.sin(a) * 22.5, 1, 2, 2, glow(0xfff4c0)); }
    }
    if (m === 'demon') for (const q of [-1, 1]) { // bat wings
      for (let k = 0; k <= 60; k++) { const t = k / 60, y = 11 + t * 17, top = 1 + Math.sin(t * 2.2) * 15, bot = -3 + t * 8 + Math.abs(Math.sin(t * Math.PI * 3)) * 5; for (let z = Math.min(bot, top); z <= top; z++) g.set(-7, Math.round(q * y), Math.round(z), Math.abs((t * 3) % 1) < 0.09 || z > top - 2 ? 0x1a1028 : 0x5a1c50); }
    }
    for (let x = -11; x <= 11; x++) for (let y = -R; y <= R; y++) for (let z = Math.ceil(-H); z <= H; z++) {
      const low = z < 0 ? 1.18 : 1, d = (x / 11.5) ** 2 + (y / (R * low)) ** 2 + (z / H) ** 2; if (d > 1 || Z + z < flat || d < 0.62) continue;
      const u = (z + H * 0.62) / (H * 1.62), spot = Math.hypot(y + R * 0.5, (z - H * 0.66) * 1.3) < 2.7 && x > 0, spark = Math.hypot(y + R * 0.24, z - H * 0.78) < 1.2 && x > 0, rim = d > 0.9 && u > 0.55 && Math.abs(y) > R * 0.5;
      const mix = (p, q, t) => [16, 8, 0].reduce((v, h) => v | (Math.round(((p >> h) & 255) * (1 - t) + ((q >> h) & 255) * t) << h), 0), c = u < 0.5 ? mix(C[0], C[1], u * 2) : mix(C[1], C[2], (u - 0.5) * 1.3);
      g.set(x, y, Z + z, spot || spark ? glow(0xffffff) : rim ? C[2] : (x * 5 + y * 3 + z * 7 + 400) % 41 === 0 ? glow(C[2]) : c);
    }
    const face = (y, z, c) => { for (let x = 12; x > -4; x--) if (g.has(x, y, z)) { g.set(x + 1, y, z, c); return; } };
    if (m === 'blue' || m === 'demon' || m === 'master') {
      for (const q of [-1, 1]) for (let k = 0; k < 7; k++) { const y = Math.round(q * (3 + k)), z = Math.round(Z + 1 + (m === 'demon' ? k * 0.75 : -k * 0.36 + 1)); for (const w of [0, 1]) face(y, z + w, m === 'demon' ? glow(0xffd040) : 0x14285a); }
      if (m !== 'demon') for (const q of [-1, 1]) for (let k = 0; k < 3; k++) face(q * (10 + k * 0.6), Z - 2, 0xff9ac8);
    }
    if (m === 'demon') { for (let y = -4; y <= 4; y++) face(y, Math.round(Z - 4 + (y * y) * 0.12), 0x14103a); face(-3, Z - 4, 0xffffff); face(3, Z - 4, 0xffffff); for (const q of [-1, 1]) for (let i = 0; i <= 34; i++) { const t = i / 34; g.ell(1, q * (6 + Math.sin(t * 2.4) * 7), Z + H - 2 + t * 14, 2.6 * (1 - t) + 0.4, 2.6 * (1 - t) + 0.4, 2.6 * (1 - t) + 0.4, t > 0.75 ? 0xff5040 : i % 7 < 2 ? 0x1a1020 : 0x34203c); } g.ell(8, 0, Z + H - 3, 2, 1.8, 2.4, glow(0xff3060)); }
    if (m === 'master') { const K = off(g, 1, 0, Z + H - 2); for (let a = 0; a < 110; a++) { const t = (a / 110) * TAU, x = Math.cos(t) * 5, y = Math.sin(t) * 9, p = Math.abs(((a / 110) * 7) % 1 - 0.5) * 2, h = 4 + p * 8; for (let z = 0; z <= h; z++) K.set(Math.round(x), Math.round(y), z, z < 2 || z > h - 1 ? GOLD[2] : z === 3 ? GOLD[0] : GOLD[1]); } for (const [y, c] of [[-6, 0x3080ff], [0, 0xff3060], [6, 0x40e080]]) K.ell(y ? 4 : 5.4, y, 3, 1, 1.4, 1.6, glow(c)); }
    if (m === 'eater') { // a mouth all the way across, and a sword that somebody no longer needs
      for (let y = -12; y <= 12; y++) { const h = 6.6 * Math.sqrt(1 - (y / 12.6) ** 2); for (let z = -h; z <= h; z++) for (let x = 13; x > 3; x--) g.del(x, y, Math.round(Z + z)); for (let z = -h; z <= h; z++) g.set(3, y, Math.round(Z + z), Math.abs(z) > h - 1.6 ? 0x8a1c48 : 0x2a0818); }
      for (let k = -5; k <= 5; k++) for (const q of [-1, 1]) { const y = k * 2.2 + (q > 0 ? 0 : 1.1), h = 6.6 * Math.sqrt(Math.max(0, 1 - (y / 12.6) ** 2)); for (let t = 0; t < 3.4; t += 0.5) g.box(9, y - 0.9 * (1 - t / 3.6), Z + q * (h - t), 10, y + 0.9 * (1 - t / 3.6), Z + q * (h - t), 0xfffaf0); }
      for (let k = 0; k <= 26; k++) g.box(5, -6 + k * 0.62, Z - 3 + k * 0.94, 6, -4.6 + k * 0.62, Z - 3 + k * 0.94, k > 19 ? 0x6a4424 : IRON[2]); for (let k = -4; k <= 4; k++) g.box(5, 5.6 + k * 0.8, Z + 14.6 - k * 0.5, 7, 6 + k * 0.8, Z + 15.4 - k * 0.5, GOLD[1]);
      for (const q of [-1, 1]) { g.ell(6, q * 6, Z + 9, 3, 2.6, 2.4, 0xf4fff0); g.box(9, q * 6 - 1, Z + 8, 9, q * 6, Z + 10, 0x102018); }
    }
    if (m === 'acid') { // a helmet, or what is left of one, and it is smoking
      for (let y = -8; y <= 8; y++) for (let z = 0; z <= 11; z++) for (let x = -8; x <= 8; x++) { const d = Math.hypot(x, y, (z - 2) * 0.95); if (d < 8.6 && d > 7 && !((x * 7 + y * 5 + z * 3 + 200) % 9 < 3 && y > -2)) g.set(x + 1, y, Z + H - 3 + z, z === 3 ? 0x14161c : y > 3 ? 0x8a7a40 : IRON[(x + y + z + 60) % 3]); }
      for (let k = 0; k < 9; k++) { const y = -13 + k * 3.2, l = 3 + (k * 5) % 5; for (let z = 0; z < l; z++) g.box(7, y, flat + 3 - z, 8, y + 1, flat + 3 - z, glow(z > l - 2 ? 0xf0ff80 : 0xa8e830)); }
      for (let k = 0; k < 13; k++) { const y = Math.sin(k * 2.7) * 15, z = Z + H + 4 + (k * 7) % 15; g.ell(3, y, z, 1, 1 + (k % 3) * 0.6, 1 + (k % 3) * 0.6, glow(k % 2 ? 0xd8ff60 : 0x90e030)); }
      for (const q of [-1, 1]) for (const z of [0, 1, 2]) face(q * 6, Z + z, glow(0xfff080));
    }
  },
  gel(g, m) {
    // more of what one slime can be: plain, part wolf, a great many beasts at once, dividing, and a whole crowd of them
    const mix = (p, q, t) => [16, 8, 0].reduce((v, h) => v | (Math.round(((p >> h) & 255) * (1 - t) + ((q >> h) & 255) * t) << h), 0);
    const blob = (X, Y, Z, R, C, eyes = 1) => { const H = R * 0.78; for (let x = -Math.ceil(R * 0.8); x <= R * 0.8; x++) for (let y = -Math.ceil(R); y <= R; y++) for (let z = -Math.ceil(H * 0.5); z <= H; z++) { const d = (x / (R * 0.8)) ** 2 + (y / R) ** 2 + (z / H) ** 2; if (d > 1 || (d < 0.5 && R > 5)) continue; const u = (z + H * 0.5) / (H * 1.5), hi = Math.hypot(y + R * 0.45, z - H * 0.55) < R * 0.17 && x > 0; g.set(Math.round(X + x), Math.round(Y + y), Math.round(Z + z), hi ? glow(0xffffff) : u < 0.5 ? mix(C[0], C[1], u * 2) : mix(C[1], C[2], u * 1.3 - 0.65)); }
      const face = (y, z, c) => { for (let x = Math.ceil(X + R); x > X - 4; x--) if (g.has(x, Math.round(Y + y), Math.round(Z + z))) { g.set(x + 1, Math.round(Y + y), Math.round(Z + z), c); return; } }; if (eyes) for (const q of [-1, 1]) for (let k = 0; k < Math.max(2, R * 0.36); k++) { face(q * (R * 0.2 + k), R * 0.12 - k * 0.35, 0x14285a); if (R > 7) face(q * (R * 0.2 + k), R * 0.12 - k * 0.35 + 1, 0x14285a); } return face; };
    const B = [0x3a78d8, 0x6ab8f8, 0xc8f0ff];
    if (m === 'plain') { const f = blob(0, 0, -5, 17, [0x2a8a88, 0x58c8b8, 0xd0fff0], 0); for (const q of [-1, 1]) for (let y = -1; y <= 1; y++) for (let z = -2; z <= 2; z++) f(q * 5 + y, 3 + z, z === 2 && y === -1 ? 0xffffff : 0x10302c); for (let y = -2; y <= 2; y++) f(y, -2 - (Math.abs(y) < 2 ? 1 : 0), 0x10302c); for (let k = 0; k < 5; k++) g.ell(2, -15 + k * 8, 14 + (k * 5) % 8, 1, 1.2, 1.2, 0x9af0dc); }
    if (m === 'wolf') { // half of it has remembered a wolf
      blob(0, -6, -8, 15, B, 0); const F = (x, y, z) => ((x * 3 + y * 5 + z * 7 + 90) % 9 < 3 ? 0x98a4bc : z > 9 ? 0x58647e : 0x74809a), W = (x, y, z) => ((x + y * 3 + z + 90) % 7 === 0 ? 0xc8d0dc : 0xf0f4fa);
      g.ell(0, 4, 5, 8, 8.6, 8, F); for (const q of [-1, 1]) { g.ell(3, 4 + q * 8, 1, 4, 4, 5, W); for (let k = 0; k <= 7; k++) { const w = 2.9 * (1 - k / 8); g.box(-1, 4 + q * 5.4 - w, 11 + k, 2, 4 + q * 5.4 + w, 11 + k, F(0, k, 12)); if (w > 1.2) g.box(3, 4 + q * 5.4 - w + 1.1, 11 + k, 3, 4 + q * 5.4 + w - 1.1, 11 + k, 0x2c3040); } g.box(8, 4 + q * 3.6 - 1.6, 7, 8, 4 + q * 3.6 + 1.6, 8, glow(0xffd040)); g.box(8, 4 + q * 3.6 + q * 1.6, 9, 8, 4 + q * 3.6 + q * 1.6, 9, glow(0xffd040)); g.box(9, 4 + q * 3.2, 7, 9, 4 + q * 3.2, 8, 0x100810); }
      tube(g, [6, 4, 3], [19, 4, 1], 4, 2.6, (x, y, z) => (z > 3 ? F(x, y, z) : W(x, y, z))); tube(g, [6, 4, -2.4], [16, 4, -3.4], 2.6, 1.8, W); g.ell(21, 4, 2.4, 1.4, 1.8, 1.4, 0x100c14); for (const y of [1.6, 6.4]) for (const x of [12, 15, 18]) g.box(x, y, -2, x, y, x === 18 ? -4 : -3, 0xfffaf0);
      for (let i = 0; i <= 40; i++) { const t = i / 40; g.ell(-4, -19 - Math.sin(t * 2.2) * 5, -6 + t * 22, 4.2 * Math.sin(0.35 + t * 2.5), 4.2 * Math.sin(0.35 + t * 2.5), 2.6, t > 0.78 ? 0xf0f4fa : F(i, 0, i)); } for (let k = 0; k < 8; k++) { const y = -7 + k * 2.6, l = 2 + (k * 5) % 6; for (let z = 0; z < l; z++) g.box(8, y, -2 - z, 9, y + 1, -2 - z, z > l - 2 ? 0xc8f0ff : 0x6ab8f8); } }
    if (m === 'beasts') { // wolf, serpent, bat and bull, and one slime under all of them
      blob(0, 0, -13, 15, B, 1);
      const neck = (P, r, c1, c2) => { for (let i = 0; i < P.length - 1; i++) tube(g, P[i], P[i + 1], r, r * 0.94, (x, y, z) => ((x + y * 2 + z * 3 + 300) % 7 < 2 ? c2 : c1)); };
      neck([[0, -8, -6], [0, -15, 2], [2, -17, 9]], 3.6, 0x34384e, 0x565c78); g.ell(3, -18, 13, 5, 5, 4.6, 0x3c4058); tube(g, [6, -19, 11], [11, -20, 10], 2.4, 1.6, 0x565c78); for (const q of [-1, 1]) { for (let k = 0; k < 6; k++) g.box(1, -18 + q * 3.4 - (5 - k) * 0.3, 17 + k, 3, -18 + q * 3.4 + (5 - k) * 0.3, 17 + k, 0x34384e); g.ell(7.4, -18 + q * 2.4, 14, 0.8, 1, 1, glow(0xffd040)); }
      neck([[0, 8, -6], [1, 17, -2], [2, 14, 6], [2, 18, 12]], 2.8, 0x2f8a3a, 0x70c850); g.ell(4, 18.4, 14.6, 4, 3.8, 3, 0x3fa04a); for (const q of [-1, 1]) g.ell(7, 18.4 + q * 2.2, 15.6, 0.8, 0.9, 1, glow(0xff5030)); tube(g, [8, 18.4, 13], [12, 18.8, 11.4], 0.5, 0.4, 0xe03050);
      neck([[0, 0, -3], [0, 0, 8], [1, 0, 13]], 3.8, 0x7a4a2a, 0x9a6640); g.ell(3, 0, 18, 5, 6, 5, 0x8a5630); g.ell(7.4, 0, 15.4, 2.4, 3.6, 2.4, 0xd8b090); for (const q of [-1, 1]) { g.ell(7.4, q * 3, 19.4, 0.9, 1.2, 1.1, glow(0xffa030)); g.box(9, q * 1.4, 15, 10, q * 1.4, 15, 0x2a1810); for (let i = 0; i <= 20; i++) { const t = i / 20; g.ell(2, q * (5.4 + Math.sin(t * 2) * 5), 21 + t * 7, 1.7 * (1 - t) + 0.4, 1.7 * (1 - t) + 0.4, 1.7 * (1 - t) + 0.4, t > 0.7 ? 0xfff4d8 : 0xc8b890); } }
      for (const q of [-1, 1]) for (let k = 0; k <= 40; k++) { const t = k / 40, y = 11 + t * 13, top = -8 + Math.sin(t * 2) * 9, bot = -12 + t * 7 + Math.abs(Math.sin(t * Math.PI * 3)) * 3; for (let z = Math.min(bot, top); z <= top; z++) g.set(-6, Math.round(q * y), Math.round(z), Math.abs((t * 3) % 1) < 0.1 || z > top - 1.6 ? 0x2a1838 : 0x74408a); } }
    if (m === 'split') { blob(0, -11, -4, 13, B); blob(1, 10, -5, 11, [0x4a88e8, 0x8accff, 0xe0f8ff]); tube(g, [0, -3, -5], [0, 4, -5], 4.6, 4, (x, y, z) => (z > -3 ? 0x9adcff : 0x5aa8f0)); for (let k = -2; k <= 2; k++) g.ell(4.4, 0.6 + k * 0.4, -5 + k * 1.6, 0.8, 0.7, 0.8, glow(0xffffff)); blob(6, 2, -14, 4.6, [0x4a88e8, 0x9ad8ff, 0xf0fcff]); for (const [y, z] of [[-1, 9], [3, 13], [-4, 15]]) g.ell(1, y, z, 1.6, 1.8, 1.8, 0xa8e4ff); }
    if (m === 'swarm') { const T = [B, [0x3a8ad0, 0x70c8f0, 0xd8f8ff], [0x4a68d8, 0x88a0ff, 0xdce4ff]]; let k = 0; for (const [n, Z, X] of [[5, -17, 6], [4, -9, 2], [3, -1, 0], [2, 7, -1]]) for (let i = 0; i < n; i++) blob(X, (i - (n - 1) / 2) * 11, Z, 5.8, T[k++ % 3]); blob(0, 0, 16, 7, B);
      const K = off(g, 0, 0, 21); for (let a = 0; a < 60; a++) { const t = (a / 60) * TAU, h = 2 + Math.abs(((a / 60) * 5) % 1 - 0.5) * 8; for (let z = 0; z <= h; z++) K.set(Math.round(Math.cos(t) * 2.4), Math.round(Math.sin(t) * 3.8), z, z > h - 1 ? GOLD[2] : GOLD[1]); }
      for (const [y, z, c] of [[-23, -8, 0xe04050], [23, -8, 0xe04050], [-17, 2, 0xf0b030], [17, 2, 0xf0b030]]) { g.box(4, y, z - 5, 4, y, z + 13, 0x7a5030); for (let u = 0; u < 6; u++) for (let v = 0; v < 5 - Math.abs(u - 3) * 0.4; v++) g.set(4, y + (y > 0 ? -1 : 1) * (u + 1), z + 12 - v, c); } }
  },
  merciless(g) {
    // a cold black hand, and a small light that has stopped arguing
    const K = (x, y, z) => ((x * 3 + y * 5 + z * 7 + 300) % 11 < 2 ? 0x4a3a78 : 0x1c1630);
    tube(g, [0, 4, -24], [0, 2, -12], 6, 5.4, K); g.ell(0, 1, -7, 4, 9, 6, K); for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU; g.ell(0 + Math.cos(a) * 5.6, 3 + Math.sin(a) * 6.4, -14, 1, 1, 1.2, glow(0x8a50ff)); }
    for (const [y0, y1, y2, z2] of [[-8, -15, -9, 13], [-3, -6, -4, 18], [3, 5, 4, 19], [8, 14, 9, 14]]) { tube(g, [2, y0, -4], [4, y1, 6], 2.4, 2, K); tube(g, [4, y1, 6], [7, y2, z2], 1.9, 1, K); tube(g, [7, y2, z2], [9, y2 * 0.75, z2 - 3 + 4], 0.9, 0.4, glow(0xc8a0ff)); } tube(g, [3, -9, -9], [8, -15, -2], 2.4, 1.8, K); tube(g, [8, -15, -2], [10, -11, 4], 1.7, 0.6, K);
    for (let z = -3; z <= 12; z++) { const t = (z + 3) / 15, w = Math.sin(Math.pow(1 - t, 0.75) * Math.PI) * 4.8 + (z < 0 ? 0.5 : 0); for (let y = -w; y <= w; y++) g.box(6, y + Math.sin(z * 0.7) * 0.9, z, 8, y + Math.sin(z * 0.7) * 0.9, z, glow(Math.abs(y) < w * 0.45 ? 0xffffff : 0x70e0ff)); } g.box(9, -2, 2, 9, -1, 3, 0x1a3a60); g.box(9, 1, 2, 9, 2, 3, 0x1a3a60);
  },
  harvest(g) {
    // the scythe, and everybody it has called home
    for (let i = 0; i <= 60; i++) { const t = i / 60; g.ell(0, 14 - t * 5, -26 + t * 48, 1.5, 1.6, 1.4, i % 10 < 2 ? GOLD[1] : 0x3a2c54); } g.ell(0, 9, 20, 2.6, 3, 3, GOLD[1]); g.ell(3, 9, 20, 1, 1.5, 1.5, glow(0xff3060)); tube(g, [0, 12, -6], [3, 18, -8], 1.2, 1, GOLD[0]);
    for (let i = 0; i <= 220; i++) { const t = i / 220, a = t * 1.85, w = 8.4 * Math.pow(1 - t, 0.62) + 0.4, oy = 9 - Math.sin(a) * 31, oz = -1 + Math.cos(a) * 22, d = Math.hypot(oy - 9, oz + 3) || 1, ny = (9 - oy) / d, nz = (-3 - oz) / d; for (let v = 0; v <= w; v += 0.5) g.box(-1, oy + ny * v, oz + nz * v, 1, oy + ny * v, oz + nz * v, v > w - 1.7 ? glow(0xf0d8ff) : v < 1.2 ? 0x2c2044 : v < w * 0.45 ? 0x6a54a0 : 0x9a84d0); }
    for (const [Y, Z, r] of [[-8, -4, 3.2], [-17, -12, 2.6], [-4, -16, 2.8], [3, 3, 2.2], [21, 8, 2.6], [22, -14, 2.2], [-22, -22, 2]]) { for (let z = -r; z <= r * 2.6; z++) { const t = (z + r) / (r * 3.6), w = Math.sin(Math.pow(1 - t, 0.75) * Math.PI) * r + 0.3; g.box(4, Y - w + Math.sin(z + Y) * 0.7, Z + z, 6, Y + w + Math.sin(z + Y) * 0.7, Z + z, glow(t < 0.45 ? 0xe8fcff : 0x60c8ff)); } if (r > 2.4) for (const q of [-1, 1]) g.box(7, Y + q * 1.2, Z, 7, Y + q * 1.2, Z + 1, 0x16305a); }
  },
  spider(g) {
    // it has been waiting in the middle all along
    const W = 0xe8f0ff; for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; for (let r = 3; r < 25; r += 0.5) g.set(-4, Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r), W); } for (const R of [8, 13, 18, 23]) for (let k = 0; k < 12; k++) { const p = (i) => (i / 12) * TAU; for (let t = 0; t <= 1; t += 0.04) { const q = R * (1 - Math.sin(t * Math.PI) * 0.1); const a = p(k + t); g.set(-4, Math.round(Math.cos(a) * q), Math.round(Math.sin(a) * q), (k + R) % 5 === 0 ? glow(0xb0e8ff) : 0xc0ccdc); } }
    const K = (x, y, z) => ((x * 3 + y * 7 + z * 5 + 300) % 10 < 2 ? 0x54406a : 0x201a2c); g.ell(2, 0, 7, 6, 7, 7.6, K); g.ell(4, 0, -4, 4.6, 5, 4.4, K); for (const [y, z] of [[0, 10], [0, 6]]) for (let v = -3; v <= 3; v++) g.box(8, y + v, z + (3 - Math.abs(v)) * (z > 8 ? 0.8 : -0.8), 8, y + v, z, glow(0xff3050));
    for (const [y, z, r] of [[-1.8, -5, 1.2], [1.8, -5, 1.2], [-3.8, -3.4, 0.9], [3.8, -3.4, 0.9]]) g.ell(8.4, y, z, 1, r, r, glow(0xff5060)); for (const q of [-1, 1]) { tube(g, [7, q * 1.6, -7], [8, q * 1.2, -11], 1, 0.4, 0xe8e0d0); for (const [a, b, c, d] of [[13, 6, 17, 17], [15, 0, 21, 6], [14, -7, 21, -9], [9, -11, 13, -21]]) { tube(g, [3, q * 4, -2], [6, q * a, b + 3], 1.3, 1.1, K); tube(g, [6, q * a, b + 3], [2, q * c, d], 1, 0.5, K); } }
  },
  weaver(g) {
    // the whole world on a spool, and the needle still in it
    g.ell(0, 0, 0, 15, 16, 16, (x, y, z) => { const n = Math.sin(y * 0.32 + 1) + Math.cos(z * 0.36 + x * 0.2) + Math.sin((y + z) * 0.2); return n > 0.5 ? (z > 11 || z < -12 ? 0xf0f8ff : (y + z + 90) % 5 === 0 ? 0x4aa04c : 0x3a8a44) : (y * 3 + z + 90) % 9 === 0 ? 0x4a9ae8 : 0x2c6cc0; });
    for (const [tx, ty] of [[0.5, 0.2], [-0.45, 0.4], [0.05, -0.6], [0.9, -0.1], [-0.9, -0.2]]) for (let k = 0; k < 200; k++) { const a = (k / 200) * TAU, x = Math.cos(a), y = Math.sin(a), z = y * tx + x * ty, n = Math.hypot(x, y, z); const P = [x / n * 16.4, y / n * 17.4, z / n * 17.4]; g.set(Math.round(P[0]), Math.round(P[1]), Math.round(P[2]), glow(k % 7 < 2 ? 0xffffff : 0xb8d8ff)); }
    for (let i = 0; i <= 80; i++) { const t = i / 80; g.ell(13 + t * 4, -21 + t * 40, 21 - t * 36, 1.5 - t, 1.5 - t, 1.5 - t, i < 6 ? 0xffffff : i % 13 < 2 ? 0xffffff : IRON[2]); } g.box(12, -21, 20, 16, -20, 21, 0x101018); for (let i = 0; i <= 60; i++) { const t = i / 60; g.set(14, Math.round(-21 - Math.sin(t * 4) * 4 + t * 3), Math.round(21 - t * 40), glow(0xb8d8ff)); }
  },
  fuse(g) {
    // one skill and another skill, and what they are together
    const orb = (Y, Z, r, a, b) => g.ell(0, Y, Z, r * 0.8, r, r, (x, y, z) => (Math.hypot(y - Y + r * 0.35, z - Z - r * 0.4) < r * 0.28 ? glow(0xffffff) : (x + y * 2 + z * 3 + 90) % 6 === 0 ? glow(b) : x > 0 && z > Z ? glow(a) : a));
    for (const q of [-1, 1]) for (let i = 0; i <= 60; i++) { const t = i / 60, a = Math.PI * 0.75 - t * 2.1; g.ell(-1, q * (Math.cos(a) * -12 + 7), -6 + Math.sin(a) * 15 * (1 - t * 0.2), 0.8, 2.4 * (1 - t) + 0.7, 2.4 * (1 - t) + 0.7, glow(q < 0 ? (i % 6 < 3 ? 0xff7040 : 0xffb070) : i % 6 < 3 ? 0x4090ff : 0x90c8ff)); }
    orb(-15, -11, 8, 0xe84828, 0xffc060); orb(15, -11, 8, 0x2868e0, 0x90e0ff); orb(0, 12, 9.6, 0xb060f0, 0xffffff); for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU, l = k % 2 ? 4 : 7; for (let i = 0; i < l; i++) g.set(-2, Math.round(Math.cos(a) * (12 + i)), Math.round(12 + Math.sin(a) * (12 + i)), glow(k % 2 ? 0xffe8a0 : 0xffffff)); }
    g.box(7, -17, -12, 7, -13, -10, 0xffe0a0); g.box(7, -16, -14, 7, -14, -8, 0xffe0a0); g.box(7, 13, -11, 7, 17, -10, 0xd8f0ff); g.box(7, 14, -14, 7, 16, -7, 0xd8f0ff); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; tube(g, [8, 0, 12], [8, Math.cos(a) * 5, 12 + Math.sin(a) * 5], 0.7, 0.5, glow(0xffffff)); }
  },
  covenant(g) {
    // a promise with a lock on it: three walls of light, one behind another
    const hex = (y, z) => Math.max(Math.abs(z), Math.abs(y) * 0.866 + Math.abs(z) * 0.5); for (const [R, X, c, d] of [[23, -6, 0x2c5aa0, 0x5090e0], [17.5, -1, 0x3a90d0, 0x80d0ff], [12, 4, 0x60c8f0, 0xd0f8ff]]) for (let y = -28; y <= 28; y++) for (let z = -24; z <= 24; z++) { const h = hex(y, z); if (h > R || h < R - 3.6) continue; g.set(X, y, z, h > R - 1.1 ? glow(0xffffff) : (y + z * 2 + 90) % 6 === 0 ? glow(d) : h < R - 2.6 ? glow(d) : c); }
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; g.ell(-4, Math.cos(a) * 24, Math.sin(a) * 22, 1.4, 2, 2, GOLD[2]); }
    g.box(5, -6, -8, 9, 6, 2, (x, y, z) => (Math.abs(y) > 5 || z === -8 || z === 2 ? GOLD[0] : (y + z + 60) % 6 === 0 ? GOLD[2] : GOLD[1])); for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI; for (const x of [6, 7, 8]) g.ell(x, Math.cos(a) * 4.4, 3 + Math.sin(a) * 6, 0.6, 1, 1, IRON[2]); } g.ell(10, 0, -2, 0.8, 1.6, 1.6, 0x201408); g.box(10, 0, -6, 10, 0, -3, 0x201408);
  },
  bastion(g) {
    // nothing goes in, nothing comes out, and it is quite calm inside
    const G2 = (k) => glow(k ? 0xfff6c8 : 0xffd860); const N = 13, P = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) P.push([x * N * 0.8, y * N, z * N]);
    for (const [i, a] of P.entries()) for (const b of P.slice(i + 1)) if (a.filter((v, k) => v !== b[k]).length === 1) tube(g, a, b, 1.1, 1.1, (x, y, z) => ((x + y + z + 90) % 5 === 0 ? GOLD[2] : GOLD[1])); for (const a of P) g.ell(...a, 2, 2, 2, G2(1));
    for (let y = -11; y <= 11; y++) for (let z = -11; z <= 11; z++) if ((y + z + 60) % 6 === 0 || (y - z + 60) % 6 === 0) g.set(-11, y, z, 0x4a6ab0); g.ell(0, 0, 0, 5, 5.4, 5.4, (x, y, z) => glow(Math.hypot(y + 1.6, z - 1.8) < 1.9 ? 0xffffff : 0x90d8ff));
    for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + TAU / 8; for (let i = 0; i < 9; i++) { const r = 19.6 + i * 1.5, y = Math.cos(a) * r, z = Math.sin(a) * r; if (i % 2) g.ell(0, y, z, 0.6, 1.6, 1.6, 0x8a90a0); else { g.ell(0, y, z, 1.6, 0.9, 0.9, 0xc4c8d0); } } }
    for (let i = 0; i < 160; i++) { const a = (i / 160) * TAU; g.set(6 + Math.round(Math.sin(a) * 5), Math.round(Math.cos(a) * 20), Math.round(Math.sin(a) * 6), glow(i % 10 < 2 ? 0xffffff : 0xffe48a)); }
  },
  lens(g) {
    // one drop of water, held just so
    for (let k = 0; k < 7; k++) for (let i = 0; i <= 24; i++) { const t = i / 24, y = -21 + k * 7; g.ell(-1, y * (1 - t * 0.62), 26 - t * 13, 0.6, 0.9, 0.9, glow(k % 2 ? 0xffe890 : 0xffc040)); }
    for (let z = -11; z <= 17; z++) { const t = (z + 11) / 28, w = t < 0.42 ? Math.sqrt(1 - ((0.42 - t) / 0.42) ** 2) * 11.6 : 11.6 * Math.pow(1 - (t - 0.42) / 0.58, 0.8); for (let y = -w; y <= w; y++) for (let x = -Math.round(w * 0.6); x <= w * 0.6; x++) { const d = Math.hypot(x / 0.6, y) / (w || 1); if (d > 1 || (d < 0.55 && w > 3 && x < 0)) continue; g.set(x, Math.round(y), z, Math.hypot(y + 4.6, z + 1) < 2.8 && x > 2 ? glow(0xffffff) : d > 0.86 ? 0xc8f4ff : z < -5 ? 0x2c78d0 : (x * 3 + y + z * 2 + 90) % 13 < 1 ? glow(0xe8ffff) : t < 0.5 ? 0x4aa4f0 : 0x7accff); } }
    for (let i = 0; i <= 30; i++) { const t = i / 30; g.ell(3, 0, -12 - t * 10, 1, 3.4 * (1 - t) + 0.7, 0.9, glow(t > 0.6 ? 0xffffff : 0xffe070)); } for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU, l = k % 2 ? 5 : 9; for (let i = 0; i < l; i++) g.set(4, Math.round(Math.cos(a) * i), Math.round(-23 + Math.sin(a) * i * 0.45), glow(i < 3 ? 0xffffff : 0xff9a30)); }
  },
  judgment(g) {
    // noon, with the whole sky pointed at one place
    g.ell(0, 0, 19, 3, 8.4, 8.4, (x, y, z) => glow(Math.hypot(y, z - 19) < 5 ? 0xffffff : 0xffd040)); for (let k = 0; k < 20; k++) { const a = (k / 20) * TAU, l = k % 2 ? 3 : 6; for (let i = 0; i < l; i++) g.box(-1, Math.cos(a) * (10 + i), 19 + Math.sin(a) * (10 + i), 0, Math.cos(a) * (10 + i), 19 + Math.sin(a) * (10 + i), glow(0xffb020)); }
    [[-22, 7], [-13, 3], [-5, 6], [4, 3], [13, 6], [21, 3]].forEach(([y, z], k) => { const Y = y * 0.86 + (k % 2 ? 2 : -2); for (let i = 0; i <= 40; i++) { const t = i / 40; g.ell(1, y + (Y - y) * t, z - 3 - t * (z + 15), 0.6, 1.1, 1, glow(i % 5 < 2 ? 0xffffff : 0xffe070)); } g.ell(3, y, z, 2.6, 3.2, 3.2, (x, yy, zz) => (zz > z + 1 && yy < y ? glow(0xffffff) : 0x5ab4f8)); for (let q = 0; q < 9; q++) { const a = (q / 9) * TAU; tube(g, [3, Y, -18], [4, Y + Math.cos(a) * 4, -18 + Math.abs(Math.sin(a)) * 6], 1, 0.4, glow(q % 2 ? 0xff7a20 : 0xffe080)); } });
    for (let y = -26; y <= 26; y++) for (let x = -4; x <= 6; x++) for (let z = -22; z <= -19; z++) g.set(x, y, z, z === -19 ? ((x * 5 + y * 3 + 90) % 7 < 2 ? 0x3a2a20 : 0x5a4434) : 0x3a2c24);
  },
  blackstorm(g) {
    // black flame below, black lightning through it, and an eye that is not looking at you yet
    for (let k = 0; k < 3; k++) for (let i = 0; i <= 120; i++) { const t = i / 120, a = (k / 3) * TAU + t * 3.6, r = 8 + t * 16, w = Math.sin((1 - t) * 2.6) * 3 + 0.6; g.ell(-2, Math.cos(a) * r, Math.sin(a) * r, 1, w, w, (x, y, z) => (Math.hypot(y, z) % 5 < 1 ? glow(0x8a50ff) : (y + z + 90) % 5 === 0 ? 0x5a4a90 : 0x201830)); }
    g.ell(0, 0, 0, 4, 8.6, 8.6, (x, y, z) => (Math.hypot(y, z) > 7 ? GOLD[1] : Math.hypot(y, z) > 5.8 ? GOLD[0] : Math.abs(y) < 1.4 - Math.abs(z) * 0.1 ? 0x100808 : glow(Math.hypot(y, z) > 4 ? 0xff9020 : 0xffd840)));
    for (const [P, c] of [[[[-24, 20], [-15, 13], [-18, 9], [-9, 5]], 0xffe890], [[[24, -18], [16, -13], [19, -8], [9, -4]], 0xffe890], [[[8, 25], [9, 17], [4, 15], [6, 9]], 0xc0a0ff], [[[-8, -25], [-10, -17], [-4, -15], [-6, -9]], 0xc0a0ff]]) for (let i = 0; i < 3; i++) tube(g, [5, ...P[i]], [5, ...P[i + 1]], 1.1, 0.9, glow(c));
  },
  dragonclaw(g) {
    // out of the black fire, and in no hurry
    const S = (x, y, z) => ((x * 3 + y * 2 + z * 5 + 300) % 11 < 2 ? 0x5a68a0 : (x + z + 200) % 4 === 0 ? 0x1c2240 : 0x323a66);
    for (let k = 0; k < 15; k++) { const y0 = (k - 7) * 2.9, h = 25 + ((k * 7) % 5) * 3.4 - Math.abs(k - 7) * 1.7; for (let i = 0; i <= h * 2; i++) { const t = i / (h * 2), w = 4 * Math.sin(Math.pow(1 - t, 0.75) * Math.PI) + 0.5, y = y0 * (1 + t * 0.16) + Math.sin(t * 6 + k * 1.7) * 2.2, z = -15 + t * h * 1.36; for (let v = -w; v <= w; v++) g.set(-6 + (k % 3), Math.round(y + v), Math.round(z), Math.abs(v) > w - 1.2 ? glow(t > 0.6 ? 0xffc0ff : 0xc050ff) : Math.abs(v) > w - 2.4 ? 0x6a24b0 : 0x140a20); } }
    tube(g, [-6, 5, 9], [5, 1, 2], 7, 5.6, S); g.ell(8, 0, 0, 5.4, 7.4, 6, S); for (let k = 0; k < 4; k++) g.ell(3 + k * 2.4, 2 - k * 0.6, 8.4 - k * 1.3, 1.2, 2, 1.8, k % 2 ? GOLD[1] : GOLD[2]);
    for (const [y0, y1, z1, y2, z2] of [[-5, -13, 2, -15, -9], [-1.6, -5, -4, -6, -16], [2.4, 4, -4, 4, -16], [6, 12, 2, 13, -9]]) { tube(g, [10, y0, 0], [14, y1, z1], 2.7, 2.4, S); tube(g, [14, y1, z1], [16, y2, z2 + 5], 2.3, 1.8, S); g.ell(16, y1, z1 + 1, 1.4, 1.8, 1.8, GOLD[1]); tube(g, [16, y2, z2 + 5], [18, y2 * 0.94, z2 - 3], 1.7, 0.4, 0xfff4d8); }
  },
  hellwyrm(g) {
    // the same dragon, with the fire let all the way out
    const S = (x, y, z) => { const n = Math.sin(y * 0.8 + z * 0.5) + Math.sin(z * 0.9 - x * 0.6); return n > 1.25 ? glow(0xe070ff) : (x * 3 + y * 2 + z * 5 + 300) % 7 < 2 ? 0x3a2450 : 0x1a1028; };
    const lick = (x, y, z, dy, dz, l, w0) => { for (let i = 0; i <= l * 2; i++) { const t = i / (l * 2), w = w0 * Math.sin(Math.pow(1 - t, 0.8) * Math.PI) + 0.5, Y = y + dy * t * l + Math.sin(t * 5 + y) * 1.3, Z = z + dz * t * l + t * t * 4; for (let a = -w; a <= w; a++) g.set(Math.round(x), Math.round(Y - dz * a), Math.round(Z + dy * a), Math.abs(a) > w - 1.1 ? glow(t > 0.65 ? 0xffd0ff : 0xd060ff) : Math.abs(a) > w - 2.2 ? 0x7a2cc0 : 0x180c26); } };
    for (const q of [-1, 1]) for (let k = 0; k < 7; k++) { const a = 1.25 - k * 0.3; lick(-6 + (k % 2), q * 5, 1 - k * 1.2, q * Math.cos(a), Math.sin(a), 24 - Math.abs(k - 2) * 1.8, 3.6); }
    tube(g, [0, 0, -24], [2, 0, 4], 8, 6, S); for (let k = 0; k < 7; k++) g.box(8, -3 + (k < 1 ? 1 : 0), -23 + k * 4, 9, 3 - (k < 1 ? 1 : 0), -21 + k * 4, k % 2 ? 0x54307a : 0x6a3c98);
    g.ell(4, 0, 9, 7, 7.6, 6.6, S); for (const q of [-1, 1]) { tube(g, [9, q * 3.4, 8], [16, q * 2.4, 6], 2.6, 2.2, S); for (let v = 0; v < 4; v++) g.box(11, q * (2.2 + v), 11 + v * 0.7, 12, q * (2.2 + v), 12 + v * 0.7, glow(0xff50c0)); for (let i = 0; i <= 40; i++) { const t = i / 40; g.ell(2 - t * 3, q * (5 + t * 9), 13 + t * 14 - Math.sin(t * 3) * 1, 2.4 * (1 - t) + 0.4, 2.4 * (1 - t) + 0.4, 2.4 * (1 - t) + 0.4, t > 0.6 ? glow(0xe070ff) : i % 8 < 2 ? 0x54307a : 0x2a1a3c); } }
    tube(g, [8, 0, 8.6], [16, 0, 7.4], 3.4, 2.6, S); for (const q of [-1, 1]) for (const x of [12, 14, 16]) g.box(x, q * 3, 2, x, q * 3, 4, 0xfff4f8); tube(g, [6, 0, -1], [14, 0, -5], 3.4, 2.6, S); g.ell(12, 0, 0.6, 4, 3.8, 3.4, (x, y, z) => glow(Math.hypot(y, z - 0.6) < 2 ? 0xffffff : 0xe080ff)); for (let i = 0; i <= 26; i++) { const t = i / 26; g.ell(16 + t * 3, Math.sin(t * 7) * 1.4, -1 - t * 18, 1, 2.4 + t * 3.4, 1.4, (x, y, z) => (Math.abs(y) > 1.4 + t * 3 ? 0x3a1460 : (i + Math.round(y) + 60) % 4 === 0 ? glow(0xffe0ff) : glow(0xb050f0))); }
  },
  dragonmail(g) {
    // two of them, one suit of armour
    const S = (x, y, z) => ((y + (Math.floor(z / 3) % 2 ? 2 : 0) + 100) % 4 === 0 || (z + 90) % 3 === 0 ? 0x1c2240 : 0x3c4680);
    for (const q of [-1, 1]) { for (let k = 0; k <= 100; k++) { const t = k / 100, y = 8 + t * 19, top = 6 + Math.sin(Math.min(1, t * 1.25) * 1.9) * 19 - Math.max(0, t - 0.7) * 24, bot = -14 + t * 17 + Math.abs(Math.sin(t * Math.PI * 4)) * 5; for (let z = Math.min(bot, top); z <= top; z++) g.set(-7, Math.round(q * y), Math.round(z), z > top - 2 ? GOLD[1] : Math.abs((t * 4) % 1) < 0.1 ? GOLD[0] : z - bot < 2 ? glow(0x9a70ff) : 0x44348a); }
      g.ell(0, q * 10, 5, 6, 5, 5, S); for (let k = 0; k < 3; k++) tube(g, [0, q * (10 + k * 1.6), 9 - k * 2], [-1, q * (13 + k * 2.6), 15 - k * 3], 1.7, 0.4, GOLD[2]); }
    for (let z = -17; z <= 7; z++) { const w = z > 2 ? 10 - (z - 2) * 0.5 : z > -8 ? 8 + (z + 8) * 0.2 : 8 + (-8 - z) * 0.35; for (let y = -w; y <= w; y++) { const x = Math.round(6.4 * Math.sqrt(Math.max(0, 1 - (y / (w + 1)) ** 2))); g.box(x - 2, y, z, x, y, z, Math.abs(Math.abs(y) - w * 0.62) < 0.8 ? GOLD[1] : z === -8 || z === -9 ? GOLD[0] : S(x, Math.round(y), z)); } }
    g.ell(7, 0, -1, 2, 4.4, 4.4, GOLD[1]); g.ell(9, 0, -1, 1, 3, 3, glow(0xc8f4ff)); for (const P of [[[-2, 4], [1, 0], [-1, -1], [2, -6]]]) for (let i = 0; i < 3; i++) tube(g, [10, ...P[i]], [10, ...P[i + 1]], 0.7, 0.6, glow(0xffe060));
    g.ell(1, 0, 14, 5.6, 5.8, 6, S); for (const q of [-1, 1]) { g.box(6, q * 2.6 - 1, 13, 7, q * 2.6 + 1, 14, glow(0xffd020)); for (let i = 0; i <= 30; i++) { const t = i / 30; g.ell(0 - t * 2, q * (4.6 + t * 7), 17 + t * 9 - Math.sin(t * 3) * 1.6, 1.8 * (1 - t) + 0.4, 1.8 * (1 - t) + 0.4, 1.8 * (1 - t) + 0.4, i % 7 < 2 ? GOLD[0] : GOLD[2]); } } tube(g, [6, 0, 16], [7, 0, 10], 1, 2, GOLD[1]); for (let k = -1; k <= 1; k++) g.box(7, k * 2, 9, 7, k * 2, 9, 0xfff4d8);
  },
  deathstorm(g) {
    // the whole sky is him
    for (let z = -23; z <= 21; z++) { const t = (z + 23) / 44, R = 2.6 + Math.pow(t, 1.3) * 20, cy = Math.sin(z * 0.22) * 3.4 * (1 - t); for (let k = 0; k < R * 8; k++) { const a = (k / (R * 8)) * TAU, s = (a / TAU * 3 + z * 0.09) % 1; if (s < 0.2) continue; g.set(Math.round(Math.cos(a) * R * 0.6), Math.round(cy + Math.sin(a) * R), z, s < 0.3 ? glow(0x9a70ff) : s < 0.5 ? 0x5a5a98 : s > 0.86 ? 0x7a80b8 : (k + z + 90) % 7 === 0 ? 0x34386a : 0x1c2040); } }
    for (const q of [-1, 1]) { for (let v = -4; v <= 4; v++) for (let u = 0; u < 3.4 - Math.abs(v) * 0.6; u++) g.box(14, q * 7 + v * 1.0, 9 + u + v * q * 0.5, 15, q * 7 + v * 1.0, 9 + u + v * q * 0.5, glow(0xffd020)); g.box(16, q * 6.6, 8, 16, q * 6.6, 12, 0x100808); for (let i = 0; i <= 40; i++) { const t = i / 40; g.ell(9 - t * 6, q * (10 + t * 13), 17 + t * 9 - Math.sin(t * 3) * 3, 2.3 * (1 - t) + 0.5, 2.3 * (1 - t) + 0.5, 2.3 * (1 - t) + 0.5, i % 8 < 2 ? GOLD[0] : GOLD[2]); } }
    for (let k = 0; k < 7; k++) { const y = -9 + k * 3; for (let i = 0; i < 5; i++) { const w = 1.5 * (1 - i / 5); g.box(13, y - w, 3 - i, 14, y + w, 3 - i, 0xfff4e0); } }
    for (const P of [[[-21, 6], [-15, -2], [-19, -6], [-13, -16], [-16, -18], [-12, -26]], [[21, 6], [15, -4], [19, -8], [12, -17], [16, -19], [11, -26]]]) for (let i = 0; i < 5; i++) { tube(g, [8, ...P[i]], [8, ...P[i + 1]], 1.9, 1.6, glow(0xe0d0ff)); tube(g, [10, ...P[i]], [10, ...P[i + 1]], 1, 0.7, 0x0c0818); }
  },
  truedragon(g) {
    // all of him this time, and the village he is minding
    const S = (x, y, z) => ((x * 3 + y * 2 + z * 5 + 300) % 11 < 2 ? 0x4a5684 : (y + z + 200) % 5 === 0 ? 0x161a30 : 0x282e50);
    for (const q of [-1, 1]) { for (let k = 0; k <= 90; k++) { const t = k / 90, y = 5 + t * 23, top = 4 + Math.sin(Math.min(1, t * 1.25) * 1.9) * 18 - Math.max(0, t - 0.7) * 20, bot = -9 + t * 15 + Math.abs(Math.sin(t * Math.PI * 4)) * 5; for (let z = Math.min(bot, top); z <= top; z++) g.set(-6, Math.round(q * y), Math.round(z), z > top - 2 ? GOLD[1] : Math.abs((t * 4) % 1) < 0.1 ? GOLD[0] : (z - bot) < 2 ? 0x7a5ad8 : 0x3a2c74); }
      tube(g, [2, q * 6, -4], [5, q * 9, -13], 4, 3, S); tube(g, [5, q * 9, -13], [8, q * 8, -20], 2.8, 2.4, S); for (let k = -1; k <= 1; k++) tube(g, [9, q * 8 + k * 2, -21], [13, q * 8 + k * 2.6, -22], 1.2, 0.5, 0xfff0d0); tube(g, [3, q * 6, 3], [9, q * 9, -2], 2.6, 2, S); for (let k = -1; k <= 1; k++) tube(g, [9, q * 9 + k * 1.4, -2], [12, q * 8.4 + k * 1.8, -5], 0.8, 0.4, 0xfff0d0);
      for (let i = 0; i <= 26; i++) { const t = i / 26; g.ell(1 - t * 4, q * (3.4 + t * 8), 21 + t * 6 - Math.sin(t * 3) * 2, 1.7 * (1 - t) + 0.4, 1.7 * (1 - t) + 0.4, 1.7 * (1 - t) + 0.4, i % 6 < 2 ? GOLD[0] : GOLD[2]); } g.ell(8, q * 2.8, 18, 1, 1.4, 1.2, glow(0xffd020)); }
    g.ell(1, 0, -4, 7, 8.6, 10, (x, y, z) => (x > 5 && Math.abs(y) < 5 ? (z % 3 === 0 ? GOLD[0] : GOLD[1]) : S(x, y, z))); tube(g, [2, 0, 4], [4, 0, 15], 5.4, 4, (x, y, z) => (x > 6 && Math.abs(y) < 3 ? (z % 3 === 0 ? GOLD[0] : GOLD[1]) : S(x, y, z))); g.ell(5, 0, 17.6, 5, 5, 4.4, S); g.ell(10, 0, 15.4, 4.4, 3.6, 2.6, S); for (const y of [-2.4, 2.4]) g.box(13, y, 11, 14, y, 13, 0xfffaf0); g.box(14, -1.6, 17, 14, -1.6, 17, 0x08080c); g.box(14, 1.6, 17, 14, 1.6, 17, 0x08080c);
    for (let i = 0; i <= 50; i++) { const t = i / 50; g.ell(-3 + t * 6, 6 + Math.sin(t * 2.6) * 15, -13 - Math.sin(t * 3) * 9, 3.2 * (1 - t) + 0.6, 3.2 * (1 - t) + 0.6, 3.2 * (1 - t) + 0.6, S); }
    for (let y = -27; y <= 27; y++) for (let x = -8; x <= 21; x++) if ((x - 6) ** 2 / 230 + y * y / 740 <= 1) g.box(x, y, -26, x, y, -24, (x * 5 + y * 3 + 200) % 7 < 2 ? 0x3f7a3a : 0x55984a);
    for (const [x, y, c] of [[17, -14, 0xc84838], [19, -5, 0xd89030], [18, 5, 0xc84838], [16, 15, 0x4878c8], [9, -21, 0xd89030], [9, 21, 0xc84838]]) { g.box(x - 1, y - 2, -23, x + 1, y + 2, -20, 0xf0e2c4); g.box(x + 2, y, -23, x + 2, y, -22, 0x5a3a20); for (let k = 0; k < 4; k++) g.box(x - 2, y - 3 + k, -19 + k, x + 2, y + 3 - k, -19 + k, c); } for (const y of [-10, 10]) { g.box(19, y, -23, 19, y, -22, 0x6a4a2a); g.ell(19, y, -20, 1.6, 1.8, 2.2, 0x2f7a38); }
  },
  devour(g) {
    // it has got as far as the tower
    const S = (x, y, z) => ((x * 3 + y * 5 + z * 7 + 300) % 13 < 3 ? 0x3a1450 : z > 2 ? 0x8a3cb0 : 0x5c2480);
    for (let y = -22; y <= 22; y++) for (let z = -18; z <= 12; z++) for (let x = -8; x <= 9; x++) { const d = (y / 22.6) ** 2 + ((z + 6) / 17) ** 2 + (x / 10) ** 2; if (d > 1 || z < -17) continue; const open = (y / 16) ** 2 + ((z + 2) / 11.5) ** 2 < 1; if (open && x > -5) { if (x === -4) g.set(x, y, z, 0x1a0418); continue; } g.set(x, y, z, S(x, y, z)); }
    for (let k = 0; k < 26; k++) { const a = (k / 26) * TAU, l = k % 2 ? 4 : 6.4; for (let t = 0; t <= 1; t += 0.08) g.ell(8, Math.cos(a) * (16 - t * l), -2 + Math.sin(a) * (11.6 - t * l * 0.9), 0.8, 1.5 * (1 - t), 1.5 * (1 - t), 0xfff8e8); }
    for (let z = -8; z <= 22; z++) for (let y = -5; y <= 5; y++) for (let x = -3; x <= 5; x++) { if (Math.hypot(x - 1, y) > 5.4) continue; const w = z > 5 && z < 10 && Math.abs(y) < 2 && x > 4; g.set(x + 1, y + z * 0.18, z, w ? glow(0xffd060) : (z % 4 === 0 || (y + (z >> 2) * 3 + 40) % 5 === 0) ? 0x6a6470 : 0xa8a0a8); }
    for (let k = 0; k <= 9; k++) g.ell(2, 4.2 + k * 0.15, 23 + k, 1.2 + (9 - k) * 0.55, (9 - k) * 0.82, 0.6, k % 2 ? 0xc03a34 : 0x9a2824);
    for (const [y, z, r] of [[-17, 6, 3.6], [17, 6, 3.6], [-9, 11, 2.4], [-20, -4, 2], [20, -5, 2.2]]) { g.ell(8, y, z, 2.4, r, r, glow(0xffe060)); g.box(11, y, z - r * 0.6, 11, y, z + r * 0.6, 0x180818); }
  },
  double(g) {
    // half of somebody, and the other half coming along nicely
    const N = (y, z) => y > 0.6 + Math.sin(z * 0.6) * 1.4, SK = 0xf0c8a4, SD = 0xd8a888, G1 = 0x7a5ad0, G2 = 0xa890f0, G3 = 0xd8ccff;
    for (let y = -11; y <= 11; y++) for (let z = -13; z <= 13; z++) for (let x = -9; x <= 9; x++) { const d = (y / 10.4) ** 2 + ((z - 1) / 12.4) ** 2 + (x / 9.4) ** 2; if (d > 1 || d < 0.6) continue; g.set(x, y, z, N(y, z) ? (z > 8 ? G3 : (x + y * 3 + z * 5 + 90) % 9 === 0 ? glow(G3) : z < -4 ? G1 : G2) : x < 2 || z > 7 || y < -8.4 ? ((y + z + 60) % 3 ? 0x5a3420 : 0x7a4a2c) : y < -7 ? SD : SK); }
    g.box(8, -6, 0, 10, -2, 2, 0xffffff); g.box(10, -5, 0, 10, -3, 2, 0x2a6a4a); g.box(10, -4, 1, 10, -4, 1, 0x101010); g.box(9, -7, 4, 10, -2, 4, 0x4a2a18); g.box(9, -1, -4, 11, 0, 0, SD); g.box(9, -5, -7, 10, 0, -7, 0xa84a48);
    g.ell(9, 5, 1, 1.4, 2.6, 2.6, glow(0xffffff)); g.ell(10.4, 5, 1, 1, 1, 1.4, 0x2a1060); for (let k = 0; k < 6; k++) { const y = 2 + k * 1.7, l = 5 + (k * 5) % 9; for (let z = 0; z < l; z++) g.ell(5 - k * 0.4, y, -10 - z, 1, 1 - z / l * 0.4, 1, z > l - 2 ? glow(G3) : G2); }
    for (let y = -14; y <= 14; y++) for (let z = -21; z <= -13; z++) for (let x = -5; x <= 5; x++) if (Math.abs(y) < 8 + (-13 - z) * 1.2 && Math.hypot(x, y * 0.4) < 6) g.set(x, y, z, N(y, z) ? (z % 3 ? G1 : G2) : Math.abs(y + 1) < 2 ? 0xf0e8d8 : 0x8a2a3a);
  },
  faceless(g) {
    // nobody in particular; the face it wore last is in its hand
    for (let y = -15; y <= 15; y++) for (let z = -20; z <= 17; z++) for (let x = -9; x <= 8; x++) { const w = z > -6 ? 12 : 12 + (-6 - z) * 0.7, d = z > -4 ? (y / 12) ** 2 + ((z - 2) / 15) ** 2 + (x / 9.4) ** 2 : (y / w) ** 2 + (x / 9) ** 2; if (d > 1 || d < 0.56) continue; const hole = (y / 8) ** 2 + ((z - 1) / 10.6) ** 2 < 1 && x > -1 && z > -10; if (hole) continue; g.set(x, y, z, (y * 3 + z + 90) % 7 === 0 ? 0x1c1430 : d > 0.9 && z > 8 ? 0x4a3a78 : 0x2c2048); }
    g.ell(-1, 0, 1, 5, 7, 9, (x, y, z) => (y > 3 ? 0xc8c0d8 : z > 6 ? 0xffffff : 0xece6f6)); for (let k = 0; k < 5; k++) g.box(4, -3 + k * 1.4, -3 - (k === 2 ? 1 : 0), 4, -3 + k * 1.4, -3, 0xd8d0e4);
    const K = off(g, 9, 9, -11); for (let y = -5; y <= 5; y++) for (let z = -6; z <= 6; z++) { if ((y / 5.4) ** 2 + (z / 6.6) ** 2 > 1) continue; const eye = z > 0 && z < 3 && Math.abs(Math.abs(y) - 2.4) < 1.2; K.set(eye ? 0 : 1 - Math.round(y * y * 0.05), y, z, eye ? 0x100818 : z < -2 && z > -5 && Math.abs(y) < 3 - Math.abs(z + 3) ? 0xc03050 : z > 4 ? 0x8a5a30 : 0xf0c8a4); }
    tube(g, [6, 16, -18], [9, 13, -15], 2, 1.8, 0xece6f6); for (let k = 0; k < 3; k++) tube(g, [9, 13, -15 + k * 1.6], [11, 9.5, -14 + k * 2.2], 0.9, 0.7, 0xffffff);
  },
  flood(g) {
    // the whole of it, coming over the wall, with all its eyes open
    for (let y = -24; y <= 24; y++) { const t = (y + 24) / 48, top = -4 + Math.sin(t * 2.5) * 20 + Math.sin(y * 0.5) * 1.6, curl = Math.max(0, t - 0.35) * 9; for (let z = -20; z <= top; z++) { const u = (z + 20) / (top + 20), X = Math.round(curl * u + Math.sin(y * 0.4 + z * 0.3) * 1.2); for (let x = X - 3; x <= X; x++) g.set(x, y, z, u > 0.93 ? glow(0xf0ffb0) : (Math.round(z + y * 0.5) + 80) % 7 < 2 ? 0xa8e030 : u > 0.6 ? 0x70b820 : u > 0.3 ? 0x4a8c1c : 0x30641a); } }
    for (const [y, z, r] of [[-3, 6, 3.4], [6, 9, 2.6], [-11, 0, 2.6], [12, 2, 3], [2, -3, 2.2], [-17, -7, 2], [9, -8, 2.4], [-6, -10, 2.6], [18, 7, 2]]) { const X = 4 + Math.max(0, (y + 24) / 48 - 0.35) * 5; g.ell(X, y, z, 1.8, r, r * 0.8, glow(0xfff8d0)); g.box(X + 2, y, z - r * 0.5, X + 2, y, z + r * 0.5, 0x1a2008); }
    for (let k = 0; k < 11; k++) { const y = -22 + k * 4.6; g.ell(6, y, -20, 1.6, 2.2, 1.6 + (k % 3) * 0.6, glow(k % 2 ? 0xe8ff90 : 0x98dc30)); } for (const [y, z, r] of [[-17, 6, 1.4], [-11, 13, 1], [-5, 21, 1.6], [16, 22, 1], [21, 17, 1.4]]) g.ell(5, y, z, 0.8, r, r, glow(0xc8f060));
    for (let y = -24; y <= -8; y++) for (let z = -20; z <= -14; z++) if (!((z === -14) && (y & 3) < 2)) g.box(7, y, z, 9, y, z, (z % 3 === 0 || (y + (z > -17 ? 2 : 0)) % 4 === 0) ? 0x5a5460 : 0x9a94a0);
  },
  swallow(g) {
    // something with horns, on its way to being a skill
    for (let k = 0; k < 900; k++) { const a = (k / 900) * TAU; for (let r = 18; r <= 22; r++) { const w = r + Math.sin(a * 5) * 0.8, z = Math.sin(a) * w; g.set(r > 20 ? -2 : r > 19 ? 0 : -1, Math.round(Math.cos(a) * w), Math.round(z), r === 22 ? 0xa8e4ff : r > 19 ? (z > 4 ? 0x70c0fa : 0x4a94e8) : 0x2c5cb8); } }
    for (let y = -19; y <= 19; y++) for (let z = -19; z <= 19; z++) { const d = Math.hypot(y, z); if (d < 19) g.set(-4, y, z, d > 15 ? 0x1c3a80 : d > 10 ? 0x142a60 : 0x0e1c44); }
    const B = 0xf0e8d0, D = 0xb8a888; g.ell(1, 0, 3, 4, 8, 6.6, (x, y, z) => ((y * 3 + z * 5 + 90) % 11 === 0 ? D : B)); g.box(-1, -4, -8, 4, 4, -2, B); for (let k = -4; k <= 4; k += 2) g.box(5, k, -8, 5, k, -5, D); g.box(5, -1, -3, 5, 1, -1, 0x141830);
    for (const q of [-1, 1]) { g.ell(4.4, q * 3.6, 2, 1.4, 2.2, 2.2, 0x101430); g.ell(5.6, q * 3.6, 2, 0.8, 0.9, 0.9, glow(0xff6050)); for (let i = 0; i <= 26; i++) { const t = i / 26; g.ell(0, q * (7 + Math.sin(t * 2.2) * 6), 5 + t * 9, 2 * (1 - t) + 0.5, 2 * (1 - t) + 0.5, 2 * (1 - t) + 0.5, i % 5 < 1 ? 0x5a4a3a : 0x8a7050); } }
    for (const [y, z, r] of [[-12, -9, 1.8], [12, -10, 1.4], [-14, 5, 1.2], [6, -14, 1.7], [14, 3, 1], [-4, -15, 1.1], [2, 16, 1.2]]) g.ell(1, y, z, 1, r, r, glow(0xa0e8ff)); for (let i = 0; i < 26; i++) { const a = 2.1 + i * 0.03; g.ell(1, Math.cos(a) * 20, Math.sin(a) * 20, 1, 1, 1, glow(0xffffff)); }
  },
  glutton(g) {
    // black, turning, and there is always room
    for (let k = 0; k < 4; k++) for (let i = 0; i <= 150; i++) { const t = i / 150, a = (k / 4) * TAU + t * 4.4, r = 25 * (1 - t) + 6, w = t > 0.72 ? 0.7 : 0.8 + Math.sin(t * 2.9) * 2.1; g.ell(-1 - (1 - t) * 2, Math.cos(a) * r, Math.sin(a) * r * 0.9, 0.8, w, w, t > 0.7 ? glow(0xff70d0) : k % 2 ? (i % 9 < 3 ? glow(0xb050ff) : 0x4a1a78) : (i % 9 < 3 ? glow(0x7a3af0) : 0x2c1050)); }
    g.ell(0, 0, 0, 3, 8, 7.4, 0x05020a); for (let k = 0; k < 90; k++) { const a = (k / 90) * TAU; g.ell(2, Math.cos(a) * 8.4, Math.sin(a) * 7.8, 0.8, 0.8, 0.8, glow(k % 9 < 5 ? 0xffd0ff : 0xff60c0)); }
    g.box(5, -17, 13, 6, -9, 15, 0x9a6a3a); g.box(4, -15, 9, 6, -13, 19, 0x7a5028); g.box(4, 12, 9, 7, 17, 13, 0xa8a0a8); g.box(4, 13, 14, 6, 15, 15, 0x8a8490); for (let k = 0; k < 12; k++) g.box(5, 15 + k * 0.4, -18 + k * 0.9, 6, 16 + k * 0.4, -18 + k * 0.9, k > 8 ? GOLD[1] : IRON[2]); for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; g.box(4, -17 + Math.cos(a) * 4, -12 + Math.sin(a) * 4, 6, -17 + Math.cos(a) * 4, -12 + Math.sin(a) * 4, GOLD[i % 3]); }
  },
  flylord(g) {
    // the lord of flies, crowned
    for (const q of [-1, 1]) for (const [ang, len, wid] of [[0.95, 24, 6.4], [0.2, 20, 5.2]]) for (let i = 0; i <= len * 2; i++) { const t = i / (len * 2), w = Math.sin(Math.pow(t, 0.7) * Math.PI) * wid, cy = Math.cos(ang), cz = Math.sin(ang); for (let v = -w; v <= w; v += 0.5) { const y = 4 + t * len * cy - v * cz, z = 1 + t * len * cz + v * cy; g.set(-3, Math.round(q * y), Math.round(z), Math.abs(v) > w - 1 || i % 11 === 0 || Math.abs(v) < 0.4 ? 0x6a4a9a : glow((i + Math.round(v)) % 5 === 0 ? 0xe0a0ff : 0x9a70d0)); } }
    for (let z = -20; z <= 0; z++) { const w = 6.4 * Math.sin(((z + 21) / 24) * Math.PI) + 1; g.ell(0, 0, z, w * 0.8, w, 0.7, (z + 40) % 4 < 1 ? glow(0xc040e0) : (z + 40) % 4 < 2 ? 0x120a1e : 0x2c1a44); }
    g.ell(0, 0, 2, 6, 7, 6, (x, y, z) => ((y * y + z * 3 + 60) % 7 < 2 ? 0x4a2c70 : 0x1e1230)); g.ell(2, 0, 11, 5, 6, 5, 0x1e1230);
    for (const q of [-1, 1]) { g.ell(4, q * 5, 12, 4, 4.2, 5, (x, y, z) => ((y + z + x + 90) % 3 === 0 ? 0x8a0c28 : glow(z > 13 ? 0xff7060 : 0xe82040))); tube(g, [6, q * 1.6, 8], [8, q * 2.4, 3], 1, 0.6, 0x120a1e); for (const [z, l] of [[3, 9], [-1, 11], [-5, 12]]) { tube(g, [3, q * 6, z], [6, q * (6 + l * 0.7), z - 4], 1, 0.8, 0x120a1e); tube(g, [6, q * (6 + l * 0.7), z - 4], [6, q * (5 + l), z - 11], 0.8, 0.5, 0x2c1a44); } }
    const K = off(g, 1, 0, 16); for (let a = 0; a < 90; a++) { const t = (a / 90) * TAU, p = Math.abs(((a / 90) * 6) % 1 - 0.5) * 2, h = 3 + p * 6; for (let z = 0; z <= h; z++) K.set(Math.round(Math.cos(t) * 3.4), Math.round(Math.sin(t) * 6), z, z < 1 || z > h - 1 ? GOLD[2] : GOLD[1]); } K.ell(4, 0, 2, 1, 1.2, 1.2, glow(0xc040ff));
  },
  mind(g) {
    // a voice that has already worked it out: rings of reckoning about a clear stone
    const ring = (r, X, c1, c2, gap, tick) => { for (let k = 0; k < r * 12; k++) { const a = (k / (r * 12)) * TAU; if (((a / TAU) * gap) % 1 < 0.14) continue; g.set(X, Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r), glow(c1)); if (((a / TAU) * tick) % 1 < 0.3) { g.set(X, Math.round(Math.cos(a) * (r - 1.4)), Math.round(Math.sin(a) * (r - 1.4)), glow(c2)); g.set(X, Math.round(Math.cos(a) * (r - 2.4)), Math.round(Math.sin(a) * (r - 2.4)), glow(c2)); } } };
    ring(23, -3, 0x40a0ff, 0x2868c0, 3, 36); ring(17, -1, 0x80e0ff, 0x4090e0, 4, 20); ring(11.5, 1, 0xc8f8ff, 0x70c8ff, 2, 14);
    for (let z = -8; z <= 8; z++) { const w = 6 * (1 - Math.abs(z) / 8.6); for (let y = -w; y <= w; y++) for (let x = 0; x <= Math.max(0, (w - Math.abs(y)) * 0.8); x++) g.set(x + 2, Math.round(y), z, glow(y < -w * 0.3 ? 0xffffff : z > 0 ? 0xa0ecff : y > w * 0.4 ? 0x3a80e0 : 0x68c0ff)); }
    const pane = (Y, Z, w, h, seed) => { g.box(4, Y, Z, 4, Y + w, Z + h, 0x123060); for (let y = Y; y <= Y + w; y++) for (const z of [Z, Z + h]) g.set(5, y, z, glow(0x60c8ff)); for (let z = Z; z <= Z + h; z++) for (const y of [Y, Y + w]) g.set(5, y, z, glow(0x60c8ff)); for (let z = Z + 2; z < Z + h - 1; z += 2) for (let y = Y + 2; y < Y + 2 + (w - 3) * (0.45 + ((z * seed) % 5 + 5) % 5 * 0.13); y++) g.set(5, y, z, glow(0xe0fbff)); };
    pane(-24, 6, 11, 11, 3); pane(13, 8, 11, 8, 7); pane(12, -18, 12, 10, 5); pane(-23, -16, 10, 7, 2);
  },
  seraph(g) {
    // six wings, and an answer to everything between them
    // an arm of light, and feathers hanging from it, longest at the tip
    const wing = (q, ang, len, c, hang) => { const A = (t) => [6 + t * len * Math.cos(ang), 1 + t * len * Math.sin(ang) + Math.sin(t * Math.PI) * 4]; for (let k = 0; k <= 9; k++) { const [y, z] = A(k / 9), a = ang - hang + (k / 9) * hang * 0.72, l = 8 + k * 1.75; for (let i = 0; i <= l; i += 0.4) { const t = i / l; g.ell(-3 - (k % 2), q * (y + Math.cos(a) * i), z + Math.sin(a) * i, 0.4, t > 0.85 ? 0.5 : 1.2, t > 0.85 ? 0.5 : 1.2, t > 0.78 ? c[0] : k % 2 ? c[1] : glow(c[2])); } } for (let i = 0; i <= 40; i++) { const [y, z] = A(i / 40); g.ell(-1, q * y, z, 1, 1.5 - i * 0.015, 1.5 - i * 0.015, i % 8 === 0 ? c[1] : glow(0xffffff)); } };
    for (const q of [-1, 1]) { wing(q, 1.0, 24, [0xc88a18, 0xf0c050, 0xffeaa0], 1.5); wing(q, 0.16, 21, [0xb84820, 0xf08850, 0xffc898], 1.2); wing(q, -0.62, 16, [0xa83068, 0xe870a0, 0xffb8d8], 0.95); }
    g.ell(3, 0, 1, 6, 7.6, 7.6, (x, y, z) => glow(Math.hypot(y + 2, z - 3) < 2.4 ? 0xffffff : z < -1 ? 0x70c8ff : 0xc8f4ff)); for (let k = 0; k < 120; k++) { const a = (k / 120) * TAU; g.set(4 + Math.round(Math.sin(a) * 3), Math.round(Math.cos(a) * 9), Math.round(1 + Math.sin(a) * 3), glow(0xffd860)); g.box(3, Math.cos(a) * 7, 18 + Math.sin(a) * 2, 4, Math.cos(a) * 7, 19 + Math.sin(a) * 2, glow(0xffe070)); }
  },
  stormwyrm(g, m) {
    // the storm dragon's head, sideways on, in a good mood
    const S = (x, y, z) => ((x * 3 + y * 2 + z * 5 + 300) % 11 < 2 ? 0x4a5684 : (y + z + 200) % 5 === 0 ? 0x1a1e34 : 0x2a3050), GD = [0x9a7414, 0xe0b030, 0xffe890];
    tube(g, [-2, 12, -22], [0, 8, -4], 9, 7.4, S); g.ell(0, 5, 4, 7, 9, 7.6, S); g.ell(0, -8, 3, 5.4, 11, 4.4, S); g.ell(0, -16, 3, 4.6, 5, 3.6, S); tube(g, [0, 2, -5], [0, -15, -7], 3.6, 2.2, S); g.box(-3, -16, -3, 3, 0, -2, 0x8a1c30);
    for (let k = 0; k < 7; k++) for (const x of [-4, 4]) { for (let t = 0; t < 3.4; t += 0.5) g.box(x, -18 + k * 2.6 - (1 - t / 3.6), 0 - t, x, -18 + k * 2.6 + (1 - t / 3.6), 0 - t, 0xfff6e0); if (k > 0) for (let t = 0; t < 2.6; t += 0.5) g.box(x, -17 + k * 2.6 - (1 - t / 2.8), -5.4 + t, x, -17 + k * 2.6 + (1 - t / 2.8), -5.4 + t, 0xe8dcc0); }
    g.ell(6.4, 0, 6.4, 1.2, 2.8, 1.8, glow(0xffd020)); g.box(8, 0, 5, 8, 0, 8, 0x100808); g.box(5, -4, 8, 7, 3, 9, GD[1]); g.box(4, -19, 4, 5, -18, 5, 0x0c0e18);
    for (const [sx, b, up, l] of [[3, 7, 9, 24], [4, 9, 4, 17]]) for (let i = 0; i <= 50; i++) { const t = i / 50, r = 2.7 * (1 - t) + 0.4; g.ell(sx, b + t * l * 0.8, up + t * l * 0.5 + Math.sin(t * 3) * 3, r, r, r, i % 8 < 2 ? GD[0] : t > 0.8 ? GD[2] : GD[1]); }
    for (let k = 0; k < 6; k++) tube(g, [2, 11 + k * 1.1, 2 - k * 4.4], [1, 20 + k * 0.8, 6 - k * 4.4], 1.9, 0.4, k % 2 ? GD[1] : 0x4a5684);
    const bolt = (P, c, w) => { for (let i = 0; i < P.length - 1; i++) tube(g, [7, ...P[i]], [7, ...P[i + 1]], w, w * 0.8, glow(c)); };
    bolt([[-20, 24], [-13, 17], [-17, 14], [-8, 9]], 0x90e8ff, 0.9); bolt([[-24, -8], [-17, -12], [-20, -16], [-10, -22]], 0xfff0a0, 0.9); bolt([[-3, 25], [-1, 19], [-6, 18], [-2, 13]], 0xfff0a0, 0.8); bolt([[20, -10], [15, -14], [19, -18], [13, -24]], 0x90e8ff, 0.8);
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
Object.assign(PROPS, GRAVE_PROPS); // Hellsing's classes' (render/graveprops.js)
