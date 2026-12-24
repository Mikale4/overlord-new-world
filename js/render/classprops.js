// What stands beside the weapons in the pictures of the classes (data/classpics.js): fists, books' company, a crown, an
// hourglass. In small cubes like everything else, each this game's own. Drawn facing +x, +z up, y across (the hand
// frame of render/folk.js weaponGrid seen from its side), so a picture lays them out like the weapons.
import { VX } from './vox.js';

const glow = VX.glow, TAU = Math.PI * 2;
const GOLD = [0x9a7414, 0xd4a82a, 0xf8e070], IRON = [0x4a4e56, 0x8a8e96, 0xc4c8d0], BRASS = [0x7a5a1a, 0xb8902a, 0xe8c860];
const CRYSTAL = { flame: 0xff6a20, cold: 0x7ad0ff, storm: 0xe8d840, heal: 0x60e8a0, arcane: 0xa060ff, wood: 0x58c850, gold: 0xf0c040, blood: 0xe01830, stone: 0xa08058 };
const dark = (c, k) => ((((c >> 16) & 255) * k) << 16) | ((((c >> 8) & 255) * k) << 8) | ((c & 255) * k);
const FIST = { cloth: [0xe0b890, 0xe8e0cc, 0xb8b098], monk: [0xe0b890, 0xd87830, 0xa85418], gold: [0xf8d8a8, 0xf8e070, 0xd4a82a], iron: [0xd8a880, 0x9a9ea6, 0x5a5e66], flame: [0xff9a40, 0x5a1a10, 0x3a0c08], leather: [0xc89068, 0x7a3a24, 0x52241a], stone: [0x9a9488, 0x7a7468, 0x5a564c], rune: [0x6a7080, 0x4a5060, 0x343844] };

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
