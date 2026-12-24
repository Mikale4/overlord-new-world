// The bodies a race's advancements and awakenings give (data/bodies.js says which has what): horns, crowns, halos, wings,
// mantles, stone or bark or scale over the skin, lights under it, and what floats round someone who is hardly mortal any
// more. Every shape is this game's own. Drawn on top of a finished person (render/folk.js dressFolk), at its voxel size.
import { VX } from './vox.js';

const TAU = Math.PI * 2, H = VX.hash3, lit = VX.glow, { sin, cos, round, abs, max, min, PI, hypot } = Math;
const ch = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255], cl = (v) => max(0, min(255, round(v)));
const rgb = (r, g, b) => (cl(r) << 16) | (cl(g) << 8) | cl(b);
const shade = (c, k) => { const [r, g, b] = ch(c); return rgb(r * k, g * k, b * k); };
const tint = (c, k) => { const [r, g, b] = ch(c); return rgb(r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k); };
export const mixCol = (a, b, t) => { const A = ch(a), B = ch(b); return rgb(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); };
const outer = (g, x, y, z) => !g.has(x + 1, y, z) || !g.has(x - 1, y, z) || !g.has(x, y, z + 1) || !g.has(x, y, z - 1) || !g.has(x, y + 1, z);
const SIDES = [['L', 1], ['R', -1]], LIMBS = ['uArmL', 'uArmR', 'fArmL', 'fArmR', 'thighL', 'thighR', 'shinL', 'shinR'];
const clear = (g) => g.m.clear();

// how a hide of each kind is coloured: (x, y, z) -> colour, from its own colour
const HIDE = {
  bark: (c) => (x, y, z) => { const h = H(round(x * 1.5), y >> 2, round(z * 1.5)); return h < 0.3 ? shade(c, 0.68) : h > 0.86 ? tint(c, 0.16) : c; },
  stone: (c) => (x, y, z) => { const h = H(x >> 1, y >> 1, z >> 1); return h < 0.24 ? shade(c, 0.76) : h > 0.84 ? tint(c, 0.2) : H(x, y, z) < 0.1 ? shade(c, 0.86) : c; },
  scale: (c) => (x, y, z) => ((x + y * 2 + z) % 3 === 0 ? shade(c, 0.72) : (y & 3) === 1 && (x & 1) ? tint(c, 0.2) : c),
  metal: (c) => (x, y, z) => (y % 5 === 0 ? shade(c, 0.6) : H(x, y >> 1, z) < 0.08 ? tint(c, 0.3) : c),
  fur: (c) => (x, y, z) => { const h = H(x, y >> 1, z); return h < 0.32 ? shade(c, 0.8) : h > 0.88 ? tint(c, 0.2) : c; },
  flesh: (c) => (x, y, z) => { const p = H((x + 40) >> 3, (y + 1) >> 3, (z + 40) >> 3), b = p < 0.3 ? shade(c, 0.78) : p > 0.72 ? mixCol(c, 0x8a4a4a, 0.4) : c; return ((x + 40) & 7) === 0 || (y & 7) === 0 ? (((x + y + z) & 1) ? 0x2a1a1a : b) : H(x, y, z) < 0.08 ? shade(b, 0.8) : b; },
  gel: (c) => (x, y, z) => { const h = H(x * 3 + 1, y, z * 5); return h < 0.09 ? tint(c, 0.55) : h < 0.16 ? shade(c, 0.7) : c; },
  marble: (c) => (x, y, z) => (abs(sin(x * 0.55 + y * 0.3 + H(x >> 2, y >> 2, z >> 2) * 3)) < 0.1 ? shade(c, 0.86) : c),
  night: (c) => (x, y, z) => { const h = H(x * 5, y * 3, z * 7); return h < 0.012 ? lit(0xf4f0ff) : h < 0.024 ? lit(tint(c, 0.6)) : h > 0.8 ? shade(c, 0.8) : c; },
  bone: (c) => (x, y, z) => (H(x, y >> 1, z) < 0.12 ? shade(c, 0.75) : c),
};
const hide = (kind, c) => (HIDE[kind] || HIDE.bone)(c);
const flame = (c) => (k) => (k > 0.72 ? lit(tint(c, 0.75)) : k > 0.35 ? lit(c) : lit(shade(c, 0.72)));
// a point of light, a shard, a drop...: the small things that float round someone
const BIT = {
  mote: (g, x, y, z, c) => { g.ell(x, y, z, 0.9, 0.9, 0.9, lit(c)); g.set(x, y + 2, z, lit(tint(c, 0.5))); },
  star: (g, x, y, z, c) => { for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0, 2], [0, -2]]) g.set(x + a, y + b, z, lit(a || b ? c : 0xffffff)); },
  shard: (g, x, y, z, c) => { for (let k = -3; k <= 3; k++) { const w = 1.4 * (1 - abs(k) / 3.6); g.ell(x, y + k, z, w, 0.4, w, (X, Y, Z) => (X + Z > x + z ? lit(tint(c, 0.4)) : lit(c))); } },
  rune: (g, x, y, z, c) => { g.box(x - 1, y - 2, z, x + 1, y + 2, z, 0x6a6e78); g.box(x, y - 1, z + 1, x, y + 1, z + 1, lit(c)); g.set(x + 1, y + 1, z + 1, lit(c)); g.set(x, y, z - 1, lit(c)); },
  drop: (g, x, y, z, c) => { g.ell(x, y, z, 1.3, 1.2, 1.3, (X, Y) => (Y > y ? tint(c, 0.35) : c)); g.set(x, y + 2, z, c); g.set(x + 1, y + 1, z + 1, 0xffffff); },
  leaf: (g, x, y, z, c) => { g.box(x - 1, y, z, x + 1, y + 1, z, c); g.set(x, y + 2, z, tint(c, 0.3)); g.set(x, y - 1, z, shade(c, 0.6)); },
  blade: (g, x, y, z, c) => { g.box(x, y - 5, z, x, y + 2, z, tint(c, 0.4)); g.box(x + 1, y - 4, z, x + 1, y + 2, z, c); g.set(x, y - 6, z, lit(tint(c, 0.7))); g.box(x - 1, y + 3, z, x + 2, y + 3, z, 0xc8a24a); g.box(x, y + 4, z, x, y + 5, z, 0x4a2e1c); },
  skull: (g, x, y, z, c) => { g.ell(x, y, z, 1.8, 1.7, 1.8, 0xe4dcc8); g.box(x - 1, y - 3, z, x + 1, y - 2, z + 1, 0xcfc6b0); for (const s of [-1, 1]) g.set(x + s, y, z + 2, lit(c)); },
  eye: (g, x, y, z, c) => { g.ell(x, y, z, 1.8, 1.8, 1.8, 0xf0ece4); g.ell(x, y, z + 1.6, 0.9, 0.9, 0.6, lit(c)); g.set(x, y, z + 3, 0x100810); },
  mask: (g, x, y, z, c) => { for (let a = -2; a <= 2; a++) for (let b = -3; b <= 2; b++) if (hypot(a / 2.4, b / 3.3) <= 1) g.set(x + a, y + b, z, c); for (const s of [-1, 1]) g.set(x + s, y, z + 1, 0x14101a); g.box(x - 1, y - 2, z + 1, x + 1, y - 2, z + 1, 0x7a2a3a); },
  book: (g, x, y, z, c) => { g.box(x - 2, y - 2, z - 1, x + 2, y + 2, z + 1, c); g.box(x - 1, y - 2, z, x + 2, y + 2, z, 0xf0e8d0); g.set(x, y, z + 1, 0xd8b048); },
  fly: (g, x, y, z, c) => { g.box(x, y, z, x + 1, y, z, 0x1a1a14); g.set(x, y + 1, z - 1, tint(c, 0.6)); g.set(x + 1, y + 1, z - 1, tint(c, 0.6)); },
  pan: (g, x, y, z, c, i) => { if (i % 3 === 0) BIT.book(g, x, y, z, 0x6a2a3a); else if (i % 3 === 1) { g.box(x - 2, y, z - 2, x + 2, y, z + 2, 0x7a5032); g.box(x - 2, y, z - 2, x + 2, y + 4, z - 2, 0x8a5e3a); for (const a of [-2, 2]) for (const b of [-2, 2]) g.box(x + a, y - 3, z + b, x + a, y, z + b, 0x5a3a22); } else { g.box(x, y - 1, z, x, y + 4, z, 0xc0c6cc); g.box(x, y - 4, z, x, y - 2, z, 0x4a2e1c); } },
};

export const OPS = {
  // ---- on the head
  horns(M, r, [kind, col, o = {}]) {
    const hd = M.parts.head.grid, { B, HR } = r, k0 = o.size || 1, tip = o.tip ?? tint(col, 0.5), c = (t, C = col) => (t > 0.76 ? tip : t > 0.4 ? C : shade(C, 0.8));
    const run = (f, r0 = 1.7) => { for (const [, s] of SIDES) for (let t = 0; t <= 1; t += 0.025) { const [x, y, z] = f(t), w = max(0.35, r0 * (1 - t * 0.85)); hd.ell(s * x, y, z, w, w, w, c(t)); } };
    const top = B + HR - 1;
    if (kind === 'sweep') run((t) => [4.5 + t * 2 * k0, top + t * 4 * k0 - t * t * 2, 2 - t * 11 * k0]);
    if (kind === 'up') run((t) => [4 + sin(t * PI) * 3 * k0, top + t * 10 * k0, 1 - t * 2]);
    if (kind === 'side') run((t) => [5 + sin(t * PI * 0.6) * 8 * k0, top - 2 + t * t * 9 * k0, 0 - sin(t * PI) * 1.5], 2);
    if (kind === 'ram') run((t) => { const a = t * TAU * 0.95, q = (4.4 - t * 2.2) * k0; return [r.W + 1 + t * 2.6, top - 3 + cos(a) * q, -1 - sin(a) * q]; }, 1.9);
    if (kind === 'stub') run((t) => [3.6 + t, top + t * 4 * k0, 2 + t], 1.4);
    if (kind === 'brow') for (let t = 0; t <= 1; t += 0.04) hd.ell(0, top - 3 + t * 7 * k0, r.FZ + t * 4, 1.4 * (1 - t), 1, 1.4 * (1 - t), c(t));
    if (kind === 'quad') { OPS.horns(M, r, ['sweep', col, o]); OPS.horns(M, r, ['up', col, { ...o, size: k0 * 0.75 }]); }
    if (kind === 'antler') for (const [, s] of SIDES) {
      const P = (t) => [s * (3.5 + sin(t * 1.9) * 7 * k0), top + t * 13 * k0, -1 - sin(t * PI) * 3];
      for (let t = 0; t <= 1; t += 0.03) hd.ell(...P(t), 1 - t * 0.5, 0.6, 1 - t * 0.5, c(t));
      for (const [t, dx, dy, dz] of [[0.25, -1, 4, 4], [0.5, 4, 4, 1], [0.72, -2, 5, 1], [0.85, 4, 2, -1]]) { const [x, y, z] = P(t); hd.line(x, y, z, x + s * dx * k0, y + dy * k0, z + dz * k0, c(0.5)); hd.set(x + s * dx * k0, y + dy * k0, z + dz * k0, tip); if (o.bloom) hd.ell(x + s * dx * k0, y + dy * k0 + 1, z + dz * k0, 1, 0.8, 1, (X, Y, Z) => ((X + Y + Z) & 1 ? o.bloom : tint(o.bloom, 0.35))); }
    }
  },
  crown(M, r, [kind, col, o = {}], sp) {
    if (sp.helm && sp.helm !== 'none') return;
    const hd = M.parts.head.grid, y0 = r.B + r.HR - 3, rx = r.W + 0.6, rz = (r.FZ - r.Z0) / 2 + 1, cz = r.hcz, h = o.h || 4, n = o.n || 9, f = flame(col), gem = o.gem;
    const at = (a, k = 1) => [sin(a) * rx * k, cz + cos(a) * rz * k];
    const ring = (c, y = y0) => { for (let i = 0; i < 64; i++) { const [x, z] = at(i / 64 * TAU); hd.set(x, y, z, typeof c === 'function' ? c(i) : c); } };
    if (kind === 'laurel') { for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, [x, z] = at(a, 1.06); if (abs(sin(a)) < 0.12 && cos(a) > 0) continue; const y = y0 + (cos(a) > 0 ? 1 : 0); hd.set(x, y, z, shade(col, 0.75)); hd.set(x, y + 1, z, i % 2 ? col : tint(col, 0.25)); if (i % 2) hd.set(x * 1.1, y + 2, z, tint(col, 0.15)); if (gem && i % 4 === 1) hd.ell(x * 1.1, y + 1, z * 1.05, 0.8, 0.8, 0.8, gem); } return; }
    if (kind === 'circlet') { ring((i) => (i % 8 === 0 ? tint(col, 0.4) : col)); const z = r.FZ + 1; hd.box(-1, y0, z, 1, y0 + 1, z, col); hd.box(0, y0 - 1, z, 0, y0 + 2, z, col); hd.set(0, y0, z + 1, lit(gem ?? 0x9ad8ff)); hd.set(0, y0 + 1, z + 1, lit(gem ?? 0x9ad8ff)); return; }
    if (kind === 'cap') { hd.ell(0, r.B + r.HR - 0.5, cz, r.W + 1, 3.4, rz + 0.6, (x, y, z) => (y < r.B + r.HR - 3 ? -1 : H(x, y, z) < 0.2 ? shade(col, 0.8) : col)); for (let t = 0; t <= 1; t += 0.08) hd.ell(sin(t * 2) * 4, r.B + r.HR + 2 + sin(t * 2.4) * 3, cz - t * 9, 2.6 * (1 - t * 0.7), 2 * (1 - t * 0.6), 2.4 * (1 - t * 0.7), H(round(t * 20), 1, 2) < 0.3 ? shade(col, 0.8) : col); for (const [x, l] of [[-4, 3], [2, 4], [5, 2]]) for (let k = 0; k < l; k++) hd.set(x, r.B + r.HR - 3 - k, r.FZ - (abs(x) > 4 ? 1 : 0) + 1, shade(col, 0.7)); return; }
    if (kind === 'feather') { ring(0x6a4228); for (let i = 0; i < n; i++) { const a = PI + (i / (n - 1) - 0.5) * PI * 1.25, [x, z] = at(a), len = h * (1.5 - abs(i - (n - 1) / 2) / n); for (let k = 0; k <= len; k++) { const q = 1 + k * 0.05, C = k > len - 2 ? (o.tip ?? 0x1a1a1a) : i % 2 ? col : tint(col, 0.35); hd.set(x * q, y0 + k, z * q - k * 0.3, C); if (k > 1 && k < len) hd.set(x * q + (cos(a) ? 1 : 0), y0 + k, z * q - k * 0.3, shade(C, 0.85)); } } return; }
    if (kind !== 'float') ring(kind === 'flame' ? lit(shade(col, 0.8)) : col);
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, big = i % 2 === 0, len = big ? h : h * 0.6, up = kind === 'float' ? 4 : 0, q0 = kind === 'float' ? 1.05 : 1, [x, z] = at(a, q0);
      for (let k = 0; k <= len; k += 0.5) {
        const t = k / len, lean = kind === 'thorn' ? 1 + t * 0.35 : kind === 'bone' ? 1 + sin(t * 2) * 0.22 : kind === 'flame' ? 1 - t * 0.15 : 1 + t * 0.06, w = (kind === 'crystal' ? 1.3 : kind === 'flame' ? 1.5 : 0.8) * (1 - t * 0.8), X = x * lean, Z = cz + (z - cz) * lean;
        const c = kind === 'flame' ? f(t) : kind === 'crystal' ? (t > 0.6 ? lit(tint(col, 0.6)) : H(i, round(k), 3) < 0.4 ? tint(col, 0.3) : col) : t > 0.8 ? (o.glow ? lit(o.glow) : tint(col, 0.45)) : kind === 'float' ? lit(col) : t > 0.4 ? col : shade(col, 0.82);
        if (w > 0.7) hd.ell(X, y0 + up + k, Z, w, 0.4, w, c); else hd.set(X, y0 + up + k, Z, c);
      }
    }
    if (gem) { hd.set(0, y0, r.FZ + 1, lit(gem)); hd.set(0, y0 + 1, r.FZ + 1, lit(gem)); }
  },
  halo(M, r, [kind, col, o = {}]) {
    const hd = M.parts.head.grid, g = lit(col), pale = lit(tint(col, 0.55)), cy = r.B + r.HR * 0.62, zb = r.Z0 - (o.back || 3), R = (o.r || 1) * 9;
    const flat = (rad, y, c, skip) => { const n = round(rad * 7); for (let i = 0; i < n; i++) { if (skip && skip(i / n)) continue; const t = i / n * TAU; hd.set(sin(t) * rad, y, r.hcz + cos(t) * rad * 0.95, typeof c === 'function' ? c(i) : c); } };
    const up = (rad, c, skip, z = zb) => { const n = round(rad * 8); for (let i = 0; i < n; i++) { if (skip && skip(i / n)) continue; const t = i / n * TAU; hd.set(sin(t) * rad, cy + cos(t) * rad, z, typeof c === 'function' ? c(i, n) : c); } };
    const y = r.B + r.HR + 4;
    if (kind === 'double') { flat(5.5, y, g); flat(8, y + 2, (i) => (i % 6 < 4 ? pale : g)); }
    if (kind === 'crossed') { for (let i = 0; i < 90; i++) { const t = i / 90 * TAU; for (const s of [1, -1]) hd.set(sin(t) * 7.5, y + 1 + sin(t) * 2.6 * s, r.hcz + cos(t) * 7, s > 0 ? g : pale); } }
    if (kind === 'rays') { up(R * 0.72, g); up(R * 0.72 - 1, pale); for (let i = 0; i < 16; i++) { const t = i / 16 * TAU, l = i % 2 ? R * 0.95 : R * 1.35; hd.line(sin(t) * (R * 0.8), cy + cos(t) * (R * 0.8), zb, sin(t) * l, cy + cos(t) * l, zb, i % 2 ? g : pale); } }
    if (kind === 'moon') for (let x = -R; x <= R; x++) for (let v = -R; v <= R; v++) { const d = hypot(x, v), e = hypot(x - R * 0.42, v - R * 0.22); if (d <= R && e > R * 0.78) hd.set(x, cy + v, zb, d > R - 1.2 ? pale : H(x >> 1, v >> 1, 3) < 0.25 ? lit(shade(col, 0.82)) : g); }
    if (kind === 'full') for (let x = -R; x <= R; x++) for (let v = -R; v <= R; v++) { const d = hypot(x, v); if (d <= R) hd.set(x, cy + v, zb - 1, d > R - 1.3 ? pale : H(x >> 2, v >> 2, 5) < 0.3 ? shade(col, 0.72) : H(x, v, 1) < 0.1 ? tint(col, 0.3) : shade(col, 0.92)); }
    if (kind === 'blades') { up(R * 0.55, g); for (let i = 0; i < 9; i++) { const t = (i / 8 - 0.5) * PI * 1.35, a = R * 0.72, b = R * 1.5; hd.line(sin(t) * a, cy + cos(t) * a, zb, sin(t) * b, cy + cos(t) * b, zb, o.blade ?? 0xe8ecf4); hd.line(sin(t + 0.07) * a, cy + cos(t + 0.07) * a, zb, sin(t) * (b - 2), cy + cos(t) * (b - 2), zb, tint(o.blade ?? 0xe8ecf4, 0.4)); hd.ell(sin(t) * a, cy + cos(t) * a, zb, 0.9, 0.9, 0.4, 0xc8a24a); hd.set(sin(t) * b, cy + cos(t) * b, zb, pale); } }
    if (kind === 'thorn') { for (let i = 0; i < 70; i++) { const t = i / 70 * TAU, q = 6.6 + sin(t * 7) * 0.7; hd.set(sin(t) * q, y + cos(t * 7) * 0.7, r.hcz + cos(t) * q, i % 9 === 0 ? g : 0x2a2024); if (i % 7 === 0) hd.line(sin(t) * q, y, r.hcz + cos(t) * q, sin(t) * (q + 2.4), y + 1.6, r.hcz + cos(t) * (q + 2.4), 0x4a3438); } }
    if (kind === 'broken') { up(R * 0.85, (i) => (i % 5 === 0 ? pale : g), (k) => (k > 0.06 && k < 0.14) || (k > 0.4 && k < 0.6) || (k > 0.8 && k < 0.84)); for (const [x, v] of [[R * 0.55, R * 0.9], [R * 0.75, R * 0.72], [-R * 0.95, R * 0.4]]) hd.ell(x, cy + v, zb, 0.8, 0.8, 0.4, g); }
    if (kind === 'runes') { up(R * 0.8, g); up(R * 1.18, g); for (let i = 0; i < 12; i++) { const t = i / 12 * TAU, q = R; hd.set(sin(t) * q, cy + cos(t) * q, zb, pale); hd.set(sin(t) * q + (i % 2 ? 1 : 0), cy + cos(t) * q + (i % 3 ? 1 : -1), zb, pale); } }
    if (kind === 'gear') { up(R * 0.9, 0x9a8a5a); up(R * 0.9 - 1, 0xc8b070); for (let i = 0; i < 12; i++) { const t = i / 12 * TAU; for (const q of [0.98, 1.08]) hd.ell(sin(t) * R * q, cy + cos(t) * R * q, zb, 0.9, 0.9, 0.4, 0x9a8a5a); if (i % 3 === 0) hd.line(sin(t) * R * 0.3, cy + cos(t) * R * 0.3, zb, sin(t) * R * 0.85, cy + cos(t) * R * 0.85, zb, g); } }
    if (kind === 'fire') for (let i = 0; i < 30; i++) { const t = i / 30 * TAU, l = 3 + H(i, 2, 5) * 4; for (let k = 0; k <= l; k += 0.5) hd.set(sin(t) * (R * 0.75 + k), cy + cos(t) * (R * 0.75 + k), zb, flame(col)(k / l)); }
  },
  mane(M, r, [kind, col, size = 1]) {
    const tor = M.parts.torso.grid, hd = M.parts.head.grid, y = r.topRow + 1, f = flame(col), n = 44;
    for (let i = 0; i < n; i++) for (const row of [0, 1, 2]) {
      const t = i / n * TAU, h = H(i, row, 7), len = (3 + h * 3) * size, q = r.b.wC * 0.62 + row * 1.2, x = sin(t) * q, z = cos(t) * q * 0.72 - 0.5;
      for (let k = 0; k <= len; k += 0.5) { const u = k / len, X = x + sin(t) * k * 0.8, Z = z + cos(t) * k * 0.7, Y = y + 1 - row * 0.8 - k * (kind === 'flame' ? -0.6 : 0.75); const g = kind === 'flame' && row === 0 && cos(t) > 0.3 ? hd : tor; g.set(X, Y, Z, kind === 'flame' ? f(u) : kind === 'leaf' ? (u > 0.7 ? tint(col, 0.3) : (i + row) % 2 ? col : shade(col, 0.8)) : u > 0.75 ? tint(col, 0.28) : h < 0.4 ? shade(col, 0.8) : col); }
    }
  },
  // lights and marks on the face
  mark(M, r, [kind, col]) {
    const hd = M.parts.head.grid, { B, FZ } = r, g = lit(col), p = (x, y) => { let z = FZ + 1; while (z > FZ - 4 && !hd.has(x, y, z)) z--; hd.set(x, y, z, g); };
    if (kind === 'eye') { for (const [x, y] of [[-1, 10], [0, 9], [1, 10], [0, 11]]) p(x, B + y); hd.set(0, B + 10, FZ + 1, 0x140810); }
    if (kind === 'rune') for (const [x, y] of [[0, 9], [0, 10], [0, 11], [-1, 11], [1, 10]]) p(x, B + y);
    if (kind === 'moon') for (const [x, y] of [[0, 9], [1, 9], [-1, 10], [-1, 11], [0, 12], [1, 12]]) p(x, B + y);
    if (kind === 'stripes') for (const s of [1, -1]) for (const [x, y] of [[5, 6], [4, 5], [5, 4], [4, 3], [5, 10], [4, 11]]) p(s * x, B + y);
    if (kind === 'tears') for (const s of [1, -1]) for (let y = 1; y <= 5; y++) p(s * 3, B + y);
    if (kind === 'crack') for (const [x, y] of [[3, 13], [3, 12], [4, 11], [3, 10], [4, 9], [5, 5], [4, 4], [4, 3], [3, 2]]) p(x, B + y);
    if (kind === 'scope') { hd.disc(3, FZ, 1.6, B + 6, B + 8, 0x3a3e46); hd.box(2, B + 6, FZ + 2, 4, B + 8, FZ + 3, 0x50545e); hd.box(3, B + 7, FZ + 4, 3, B + 7, FZ + 4, g); }
  },
  fangs(M, r, [col = 0xf4eed8, k = 1]) { const hd = M.parts.head.grid; for (const s of [1, -1]) for (let i = 0; i <= 3 * k; i++) hd.set(s * (3 + (i > 2 ? 1 : 0)), r.B + 1 + i, r.FZ + 1, i > 2 * k ? tint(col, 0.4) : col); },
  ears(M, r, [col, k = 1]) { const hd = M.parts.head.grid; for (const [, s] of SIDES) for (let t = 0; t <= 1; t += 0.05) hd.ell(s * (r.W + 0.5 + t * 4 * k), r.B + 6 + t * 7 * k, -1 - t * 3, 0.5, 2 * (1 - t), 1.6 * (1 - t), t < 0.7 && s ? col : shade(col, 0.8)); },
  // a wolf's whole head: muzzle, teeth, ears, a ruff down the neck
  wolf(M, r, [col, o = {}], sp) {
    const hd = M.parts.head.grid, { B, W, FZ, HR, hcz } = r, lo = shade(col, 0.78), pale = tint(col, 0.5), f = hide('fur', col), eye = lit(o.eye ?? 0xffc040);
    clear(hd);
    hd.ell(0, B + 7, hcz, W, 6, (FZ - r.Z0) / 2, f); hd.ell(0, B + 2, hcz - 1, W - 1.2, 3.6, 4, f);
    hd.ell(0, B + 4.4, FZ + 2, 2.6, 2.2, 4.6, (x, y) => (y < B + 4 ? pale : col)); hd.box(-1, B + 6, FZ + 5, 1, B + 7, FZ + 7, 0x16120f); hd.box(-2, B + 3, FZ + 1, 2, B + 3, FZ + 6, 0x3a1418);
    for (const s of [1, -1]) {
      for (const z of [2, 4, 6]) hd.set(s * 2, B + 3, FZ + z, 0xf8f4e8); hd.box(s * 2, B + 1, FZ + 5, s * 2, B + 3, FZ + 5, 0xf8f4e8);
      hd.box(s * 3, B + 8, FZ, s * 4, B + 8, FZ + 1, eye); hd.box(s * 2, B + 9, FZ, s * 5, B + 10, FZ + 1, lo);
      for (let k = 0; k <= 7; k++) { const w = 2.4 * (1 - k / 7.5); hd.ell(s * (4 + k * 0.25), B + HR - 2 + k, hcz, w, 0.6, 1, (x, y, z) => (z > hcz && abs(x - s * (4 + k * 0.25)) < w - 0.8 ? 0x8a5a5a : f(x, y, z))); }
      hd.ell(s * (W - 0.5), B + 3, hcz + 1, 1.6, 3.6, 2.6, (x, y, z) => (y < B + 1 ? pale : f(x, y, z)));
    }
    void sp;
  },
  // a dragon's whole head: long jaws, nostrils, a ridge of scales
  dragon(M, r, [col, o = {}]) {
    const hd = M.parts.head.grid, { B, W, FZ, hcz } = r, f = hide('scale', col), lo = shade(col, 0.66), belly = o.belly ?? tint(col, 0.55), eye = lit(o.eye ?? 0xffc040);
    clear(hd);
    hd.ell(0, B + 7, hcz, W - 0.4, 5.2, (FZ - r.Z0) / 2, f); hd.ell(0, B + 1.5, hcz - 1, 3.8, 4, 3.6, (x, y, z) => (z > 0 && abs(x) < 3 ? ((y & 1) ? shade(belly, 0.72) : belly) : f(x, y, z)));
    for (let k = 0; k <= 9; k++) { const w = 4 - k * 0.22, y = B + 6 - k * 0.12; hd.box(-round(w), round(y), FZ - 1 + k, round(w), round(y + 2 - k * 0.1), FZ - 1 + k, f); hd.box(-round(w) + 1, round(y) - 2, FZ - 2 + k, round(w) - 1, round(y) - 1, FZ - 2 + k, (x, y) => (k > 6 || abs(x) >= round(w) - 1 || y === round(B + 6 - k * 0.12) - 1 ? col : belly)); if (k % 2) for (const s of [1, -1]) hd.set(s * round(w), round(y) - 1, FZ - 1 + k, 0xf8f4e8); }
    for (const s of [1, -1]) { hd.set(s * 2, B + 8, FZ + 8, lo); hd.box(s * 4, B + 9, FZ - 1, s * 4, B + 9, FZ + 1, eye); hd.box(s * 3, B + 10, FZ - 2, s * 5, B + 11, FZ + 1, lo); for (let k = 0; k < 4; k++) hd.ell(s * (W + k * 0.9), B + 5 - k, hcz - 1 - k, 0.8, 0.8, 1.3, k > 2 ? tint(col, 0.4) : lo); }
    for (let z = FZ - 1; z >= r.Z0; z -= 2) hd.box(0, B + 12, z, 0, B + 13 + ((z & 2) ? 1 : 0), z, lo);
  },
  brain(M, r, [col]) { const hd = M.parts.head.grid; hd.ell(0, r.B + r.HR, r.hcz - 0.5, r.W + 1.6, 5.6, (r.FZ - r.Z0) / 2 + 1.6, (x, y, z) => (y < r.B + r.HR - 3 ? -1 : x === 0 ? shade(col, 0.55) : abs(sin(x * 1.1 + sin(z * 0.9 + y * 0.6) * 1.6)) < 0.32 ? shade(col, 0.68) : H(x, y, z) < 0.1 ? tint(col, 0.3) : col)); },
  feelers(M, r, [col, n = 6, len = 9]) { const hd = M.parts.head.grid; for (let i = 0; i < n; i++) { const x0 = (i / (n - 1) - 0.5) * 7, l = len * (1 - abs(i - (n - 1) / 2) * 0.12); for (let k = 0; k <= l; k += 0.5) hd.ell(x0 + sin(k * 0.5 + i) * 0.9 + x0 * k * 0.03, r.B + 2 - k, r.FZ - 0.4 + sin(k * 0.35 + i * 2) * 1.2, 0.8 * (1 - k / l * 0.6), 0.5, 0.8 * (1 - k / l * 0.6), round(k) % 3 === 0 ? shade(col, 0.78) : col); } },
  // no face at all: smooth from brow to chin
  blank(M, r, [col, line]) { const hd = M.parts.head.grid; for (let y = r.B; y <= r.B + 10; y++) for (let x = -r.W + 1; x <= r.W - 1; x++) { hd.del(x, y, r.FZ + 1); if (hd.has(x, y, r.FZ)) hd.set(x, y, r.FZ, col); } if (line != null) for (let y = r.B; y <= r.B + 11; y++) hd.set(round(sin(y * 0.6)), y, r.FZ, lit(line)); },
  // ---- shoulders
  shoulder(M, r, [kind, col, o = {}]) {
    for (const [n, s] of SIDES) {
      if (o.one && s !== o.one) continue;
      const g = M.parts['uArm' + n].grid, x = s * (r.armX + 0.6), y = r.Sh, R = r.b.upR + 1.6, k = o.size || 1;
      if (kind === 'spikes') { g.ell(x, y - 0.5, 0, R * k, 2 * k, R * k, (X, Y, Z) => (Y < y - 2 ? -1 : H(X, Y, Z) < 0.2 ? shade(col, 0.75) : col)); for (const [dx, dz, l] of [[3, 0, 7], [1.5, -2.5, 5], [1.5, 2.5, 5]]) for (let t = 0; t <= 1; t += 0.07) g.ell(x + s * dx * t * k, y + 1 + l * t * k, dz * (0.4 + t * 0.6), 1.1 * (1 - t), 0.5, 1.1 * (1 - t), t > 0.7 ? (o.tip != null ? lit(o.tip) : tint(col, 0.5)) : col); }
      if (kind === 'rock') { const f = hide('stone', col); for (const [dx, dy, dz, q] of [[0, 0, 0, 2.8], [2, 2, -1, 2], [-0.5, 2.6, 1.4, 1.6], [2.4, -1, 1.6, 1.6]]) g.ell(x + s * dx * k, y + dy * k, dz * k, q * k, q * k * 0.9, q * k, (X, Y, Z) => (o.glow && H(X, Y, Z) < 0.07 ? lit(o.glow) : f(X, Y, Z))); }
      if (kind === 'crystal') for (const [dx, dy, dz, l] of [[1, 0, 0, 9], [3, -1, 1, 6], [0, 0, -2.4, 6], [2, 0, 2.4, 5]]) for (let t = 0; t <= 1; t += 0.06) { const w = 1.5 * k * (1 - t * 0.85); g.ell(x + s * (dx + t * 2.4) * k, y + dy + l * t * k, dz, w, 0.5, w, t > 0.65 ? lit(tint(col, 0.5)) : H(round(t * 9), dx, dz) < 0.35 ? tint(col, 0.35) : col); }
      if (kind === 'leaf' || kind === 'fur' || kind === 'feather') for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, l = (4 + H(i, s, 4) * 3) * k; for (let t = 0; t <= l; t += 0.5) { const u = t / l; g.set(x + sin(a) * (R * 0.5 + t * 0.55) + s * 0.6, y + 2.4 - u * u * l * 0.9, cos(a) * (R * 0.5 + t * 0.5), u > 0.72 ? (o.tip ?? tint(col, 0.35)) : i % 3 === 0 ? shade(col, 0.76) : col); } g.ell(x, y + 1.6, 0, R * 0.7, 1, R * 0.7, col); }
      if (kind === 'skull') { g.ell(x + s, y + 1.6, 0.4, 2.9, 2.7, 2.9, (X, Y, Z) => (H(X, Y, Z) < 0.1 ? 0xb8ae98 : 0xe4dcc8)); g.box(round(x + s) - 1, y - 2, 2, round(x + s) + 1, y - 1, 3, 0xcfc6b0); for (const e of [-1, 1]) { g.set(round(x + s) + e, y + 1, 3, lit(col)); g.set(round(x + s) + e, y + 2, 3, 0x140e0c); } if (o.horn) for (const e of [-1, 1]) for (let t = 0; t <= 1; t += 0.12) g.ell(x + s + e * (2 + t * 2), y + 3 + t * 4, 0, 0.7 * (1 - t), 0.5, 0.7 * (1 - t), 0xa89e88); }
      if (kind === 'plate') { for (let q = 0; q < 3; q++) g.ell(x + s * 0.6, y + 0.8 - q * 1.7, 0, (R + 0.9 - q * 0.4) * k, 1.5, (R + 0.6 - q * 0.3) * k, (X, Y, Z) => (Y < y - 3.4 - q * 1.7 ? -1 : q === 0 ? (o.trim ?? tint(col, 0.35)) : q === 1 ? col : shade(col, 0.76))); if (o.gem) g.ell(x + s * (R + 0.6) * k, y + 0.5, 0, 0.8, 1.1, 1.1, lit(o.gem)); if (o.wing) for (let i = 0; i < 4; i++) g.line(x + s * (1 + i), y + 2, -1, x + s * (4 + i * 1.6), y + 7 - i * 1.3, -4, i % 2 ? o.wing : shade(o.wing, 0.85)); }
      if (kind === 'flame') { const f = flame(col); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, l = (5 + H(i, s, 9) * 5) * k; for (let t = 0; t <= l; t += 0.5) g.set(x + sin(a) * (2.4 - t * 0.12) + s * t * 0.12, y + 1 + t, cos(a) * (2.4 - t * 0.12) - t * 0.2, f(t / l)); } }
      if (kind === 'gun') { const m = 0x50545e; g.box(round(x) - 2, y + 1, -3, round(x) + 2, y + 3, 2, col); g.box(round(x) - 1, y + 4, -7, round(x) + 1, y + 6, 9, (X, Y, Z) => (Z % 4 === 0 ? 0x2e3138 : m)); g.box(round(x), y + 5, 9, round(x), y + 5, 9, lit(o.glow ?? 0xff8a3a)); g.box(round(x) - 2, y + 3, -8, round(x) + 2, y + 7, -5, col); }
      if (kind === 'stone') { g.box(round(x) - 2, y + 1, -1, round(x) + 2, y + 8, 1, (X, Y, Z) => (Y === y + 8 && abs(X - round(x)) === 2 ? -1 : hide('stone', col)(X, Y, Z))); g.box(round(x), y + 3, 2, round(x), y + 6, 2, 0x3a3e40); g.box(round(x) - 1, y + 5, 2, round(x) + 1, y + 5, 2, 0x3a3e40); }
    }
  },
  // ---- the body
  // skin turned to bark, stone, scale...: what is bare of it, or (all) everything but the head and its hair
  hide(M, r, [kind, col, o = {}]) {
    const f = hide(kind, col), all = o.all;
    for (const n in M.parts) { if (['orbit', 'cape', 'wingL', 'wingR', 'eyes', 'mouth'].includes(n)) continue; const g = M.parts[n].grid, head = n === 'head', up = []; g.each((x, y, z, v) => { const bare = v === r.skin || v === r.skin2; if (head ? bare && (o.head || H(x, y, z) < (o.face ?? 0.16)) : bare || all) up.push([x, y, z]); }); for (const q of up) g.set(...q, f(...q)); }
  },
  // light under the skin: cracks (lava), veins, straight circuits, or rings round the limbs
  light(M, r, [kind, col, o = {}]) {
    const g1 = lit(col), g2 = lit(tint(col, 0.4)), on = o.on || ['torso', ...LIMBS, ...(o.head ? ['head'] : [])], k = o.k || 1;
    for (const n of on) {
      const g = M.parts[n]?.grid; if (!g) continue; const out = [];
      g.each((x, y, z) => {
        if (!outer(g, x, y, z)) return;
        const a = Math.atan2(x - (n.endsWith('L') ? 1 : n.endsWith('R') ? -1 : 0) * (n.includes('Arm') ? r.armX : r.b.legX) * (n === 'torso' || n === 'head' ? 0 : 1), z);
        const hit = kind === 'cracks' ? abs(sin(a * 2 + y * 0.34 + sin(y * 0.55 + a * 1.7) * 1.5)) < 0.2 * k : kind === 'veins' ? abs(sin(a * 1.5 + sin(y * 0.42) * 1.3)) < 0.15 * k && (y + 60) % 11 > 1
          : kind === 'circuit' ? (n === 'torso' ? (abs(x) === 3 && z > 0 && y % 9 < 7) || (y % 9 === 7 && abs(x) <= 3 && z > 0) : abs(a) < 0.16 && y % 7 !== 0) : n !== 'torso' && n !== 'head' && y % 6 === 2 && abs(y - (n.includes('Arm') ? r.E : r.K)) > 1;
        if (hit) out.push([x, y, z]);
      });
      for (const q of out) g.set(...q, H(...q) < 0.25 ? g2 : g1);
    }
  },
  core(M, r, [col, size = 2, ringC]) { const g = M.parts.torso.grid, y = round(r.Wt + (r.topRow - r.Wt) * 0.62), z = (r.frontOf(g, 0, y) ?? 3); g.ell(0, y, z, size + 0.9, size + 0.9, 0.9, ringC ?? 0x3a3e46); g.ell(0, y, z + 0.8, size - 0.2, size - 0.2, 0.9, (X, Y) => lit(hypot(X, Y - y) < size * 0.45 ? tint(col, 0.75) : col)); },
  maw(M, r, [col, tooth = 0xf8f0dc, k = 1]) {
    const g = M.parts.torso.grid, y = r.Wt + (r.topRow - r.Wt) * 0.42, w = r.b.wC * 0.92 * k, h = 4.6 * k;
    for (let X = -round(w); X <= round(w); X++) for (let Y = round(y - h); Y <= round(y + h); Y++) { const e = hypot(X / w, (Y - y) / h); if (e > 1.12) continue; const z = r.frontOf(g, X, Y); if (z == null) continue; if (e > 0.9) g.set(X, Y, z + 1, shade(col, 1.4)); else { g.del(X, Y, z); g.set(X, Y, z - 1, e < 0.45 ? lit(col) : shade(col, 0.45)); const edge = h * Math.sqrt(1 - (X / w) ** 2), d = edge - abs(Y - y); if ((X & 1) === 0 && d < 2.6 * k) { g.set(X, Y, z, tooth); g.set(X, Y, z + 1, d < 1.5 * k ? tooth : -1); } } }
  },
  eyes(M, r, [col, n = 5]) { const g = M.parts.torso.grid; for (let i = 0; i < n; i++) { const x = round((H(i, 3, 5) - 0.5) * r.b.wC * 1.7), y = round(r.Wt + 3 + H(i, 9, 1) * (r.topRow - r.Wt - 5)), z = r.frontOf(g, x, y); if (z == null) continue; g.ell(x, y, z, 1.5, 1.2, 0.8, 0xf0ece0); g.set(x, y, z + 1, lit(col)); } },
  spots(M, r, [col, k = 0.02]) { for (const n of ['torso', 'uArmL', 'uArmR', 'head', 'fArmL', 'fArmR']) { const g = M.parts[n].grid, out = []; g.each((x, y, z) => { if (outer(g, x, y, z) && H(x * 3, y * 5, z * 7) < k && (n !== 'head' || z < r.FZ)) out.push([x, y, z]); }); for (const [x, y, z] of out) g.ell(x, y, z, 0.9, 0.9, 0.9, (X, Y, Z) => (X === x && Y === y ? lit(tint(col, 0.4)) : col)); } },
  // ---- arms and feet
  gaunt(M, r, [kind, col, o = {}]) {
    const f = hide(kind, col), k = o.size ?? 0.8;
    for (const [n, s] of SIDES) { if (o.one && s !== o.one) continue; const g = M.parts['fArm' + n].grid, ax = s * r.armX, low = r.Wr - 4; const c = (x, y, z) => (o.glow && abs(sin(Math.atan2(x - ax, z) * 2 + y * 0.5 + sin(y * 0.8) * 1.2)) < 0.2 ? lit(o.glow) : f(x, y, z));
      for (let y = low; y <= r.E - 1; y++) { const t = (y - low) / (r.E - 1 - low), q = r.b.foR + k * (y < r.Wr ? 0.9 : 0.5 + t * 0.7); g.disc(ax, 0, q, y, y, c); }
      if (o.spike) for (let t = 0; t <= 1; t += 0.1) g.ell(ax + s * (1 + t * 2), r.E - 1 + t * 6, -1 - t * 4, 1.1 * (1 - t), 0.5, 1.1 * (1 - t), t > 0.7 ? tint(o.spike, 0.4) : o.spike); }
  },
  claws(M, r, [col, len = 3]) { for (const [n, s] of SIDES) { const g = M.parts['fArm' + n].grid, ax = s * r.armX; let low = 99; g.each((x, y) => { if (y < low) low = y; }); for (const [dx, dz] of [[-1, 1.5], [0.4, 2], [1.4, 0.6], [0, -1.6]]) for (let t = 0; t <= len; t += 0.5) g.set(ax + s * dx * (1 + t * 0.1), low + 1 - t, dz + sin(t / len * 2) * 1.2, t > len * 0.6 ? tint(col, 0.35) : col); } },
  arms(M, r, [col, kind = 'flesh', n = 1]) {
    const f = hide(kind, col); for (let i = 0; i < n; i++) for (const [q, s] of SIDES) { const P = M.part('xArm' + i + q, 'torso', [s * r.b.wC, r.Sh - 8 - i * 5, -1]), g = P, x0 = s * (r.b.wC - 1), y0 = r.Sh - 8 - i * 5; g.line(x0, y0, -1, x0 + s * 7, y0 - 5, 1, f, 1.9); g.line(x0 + s * 7, y0 - 5, 1, x0 + s * 9, y0 + 1, 8, f, 1.6); g.ell(x0 + s * 9, y0 + 2, 9, 2, 1.9, 2, f); for (const d of [-1, 1]) g.line(x0 + s * 9 + d, y0 + 3, 10, x0 + s * 8 + d, y0 + 5, 12, tint(col, 0.5)); }
  },
  feet(M, r, [kind, col]) { for (const [n, s] of SIDES) { const g = M.parts['shin' + n].grid, cx = s * r.b.legX; if (kind === 'claw') for (const dx of [-1.4, 0, 1.4]) for (let t = 0; t <= 3; t += 0.5) g.set(cx + dx, 1.6 - t * 0.5, 6 + t, tint(col, t > 2 ? 0.5 : 0.2)); if (kind === 'root') for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; g.line(cx, 4, 0, cx + sin(a) * 5, 0, cos(a) * 5 + 1, i % 2 ? col : shade(col, 0.75), 0.7); } if (kind === 'boot') { g.disc(cx, 0, r.b.caR + 1.4, 0, 9, (x, y, z) => (y === 9 || y === 4 ? shade(col, 0.6) : hide('metal', col)(x, y, z))); g.box(cx - 2, 0, 0, cx + 2, 3, 6, (x, y, z) => (y === 0 ? shade(col, 0.6) : col)); } } },
  // ---- the back
  spines(M, r, [col, len = 5, tip]) { const g = M.parts.torso.grid; for (let i = 0; i < 6; i++) { const y = r.topRow - 1 - i * (r.topRow - r.Wt) / 6, zb = r.backOf(g, 0, round(y)) ?? -3, l = len * (1 - abs(i - 1.6) * 0.13); for (let t = 0; t <= 1; t += 0.08) g.ell(0, y + t * l * 0.7, zb - t * l, 0.7, 1.4 * (1 - t), 1 * (1 - t), t > 0.65 ? (tip != null ? lit(tip) : tint(col, 0.45)) : col); } },
  wings(M, r, [kind, col, o = {}], sp, extras) {
    const y0 = r.topRow - 3, zb = (r.backOf(M.parts.torso.grid, 0, y0) ?? -3) - 1 - (sp.cape ? 1 : 0), span = (kind === 'light' || kind === 'blade' ? 31 : 27) * (o.span || 1), edge = o.edge ?? tint(col, 0.35), f = flame(col), pairs = o.pairs || 1;
    for (const [n, s] of SIDES) for (let p = 0; p < pairs; p++) {
      const name = (p ? 'wing' + (p + 1) : 'wing') + n; if (M.parts[name]) clear(M.parts[name].grid);
      const yy = y0 - p * 8, g = M.parts[name]?.grid || M.part(name, p ? 'wing' + n : 'torso', [s * 2, yy, zb - p]), sc = 1 - p * 0.32, S = span * sc, z0 = zb - p;
      const armY = (x) => yy + sin(min(1, x / S) * PI * 0.72) * 11 * sc;
      if (kind === 'bat' || kind === 'bone') {
        const F = [0.36, 0.66, 1], hang = (x) => { const u = x / S; let d = 99; for (const q of F) d = min(d, abs(u - q)); return (17 + u * 5) * sc * (1 - min(0.42, d * 2.1)); };
        for (let i = 0; i <= S; i++) { const x = s * (2 + i), top = armY(i); if (kind === 'bat') for (let k = 0; k <= hang(i); k++) g.set(x, top - k, z0 - (k > 9 ? 1 : 0), k > hang(i) - 1.2 ? edge : H(x, round(top - k), 2) < 0.16 ? shade(col, 0.82) : col); g.ell(x, top, z0, 0.6, 0.9, 0.7, kind === 'bone' ? 0xddd6c3 : edge); }
        for (const q of F) { const i = q * S, x = s * (2 + i), top = armY(i), l = 20 * sc; for (let k = 0; k <= l; k++) g.set(x + s * sin(k / l * 2) * 1.5 * (q - 0.4), top - k, z0 + 1, kind === 'bone' ? (k % 5 === 4 ? 0xa89e88 : 0xddd6c3) : edge); g.ell(x, top + 1.5, z0, 0.6, 1.4, 0.6, tint(edge, 0.4)); if (kind === 'bone') for (let k = 3; k < l - 3; k += 1) if (H(round(x), k, 5) < 0.5) for (let j = 1; j < 4; j++) g.set(x - s * j, top - k - j * 0.5, z0, col); }
      } else if (kind === 'light') for (let i = 0; i < 8; i++) { const a = (0.12 + i / 8 * 0.62) * PI, l = S * (1.08 - abs(i - 2.6) * 0.09); for (let k = 3; k <= l; k += 0.5) { const u = k / l, w = sin(min(1, u * 1.15) * PI) * (i % 2 ? 0.8 : 1.7); for (let j = -w; j <= w; j += 0.6) g.set(s * sin(a) * k + cos(a) * j, yy + cos(a) * k * 0.92 + 2 - sin(a) * j, z0 - u * 2 - (i % 2), f(abs(j) > 0.9 ? u * 0.6 : u)); } }
      else if (kind === 'blade') for (let i = 0; i < 7; i++) { const a = (0.14 + i / 7 * 0.6) * PI, l = S * (1.05 - i * 0.055); for (let k = 5; k <= l; k += 0.5) { const w = k > l - 3 ? 0 : k > l * 0.35 && i % 2 === 0 ? 2 : 1; for (let j = -w; j <= w; j++) g.set(s * sin(a) * k + cos(a) * j, yy + cos(a) * k * 0.92 + 1 - sin(a) * j * 0.8, z0 - i * 0.2, k > l - 2 ? lit(edge) : j === 0 ? shade(col, 0.72) : j < 0 ? tint(col, 0.25) : col); } }
      else if (kind === 'leaf') for (let i = 0; i < 6; i++) { const a = (0.12 + i / 6 * 0.62) * PI, l = S * (1 - abs(i - 2) * 0.08); for (let k = 3; k <= l; k += 0.5) { const u = k / l, w = sin(u * PI) * 3.4 * sc; for (let j = -w; j <= w; j += 0.7) g.set(s * sin(a) * k + cos(a) * j, yy + cos(a) * k * 0.92 + 1 - sin(a) * j, z0 - (i % 2), abs(j) < 0.5 ? edge : abs(j) > w - 1 ? shade(col, 0.76) : col); } }
      else if (kind === 'tatter') for (let i = 0; i <= S; i++) { const x = s * (2 + i), top = armY(i) - 1, l = (12 + i * 0.6) * sc * (0.55 + H(i >> 1, p, 3) * 0.7); for (let k = 0; k <= l; k++) { if (H(i, k, 8) < 0.1 + k / l * 0.24) continue; g.set(x, top - k, z0 - (k > l * 0.5 ? 1 : 0), k > l * 0.8 ? edge : H(x, k, 1) < 0.25 ? shade(col, 0.75) : col); } g.set(x, top + 1, z0, edge); }
      if (!extras.includes(name)) extras.push(name);
    }
  },
  mantle(M, r, [kind, col, o = {}], sp, extras) {
    if (sp.cape || M.parts.cape) return;
    const zb = (r.backOf(M.parts.torso.grid, 0, r.topRow - 3) ?? -3) - 1, g = M.part('cape', 'torso', [0, r.topRow, zb]), bot = round(o.short ? r.Hp : r.K - 6), hgt = r.topRow - bot, trim = o.trim ?? tint(col, 0.35), nf = hide('night', col), ff = hide('fur', col);
    for (let y = bot; y <= r.topRow; y++) { const t = (r.topRow - y) / hgt, hw = round(r.chestX + 1 + t * (kind === 'shadow' ? 6 : 4.4)); for (let x = -hw; x <= hw; x++) {
      const rag = kind === 'fur' ? H(x >> 1, 3, 1) * 0.08 : kind === 'royal' ? 0 : kind === 'star' || kind === 'blood' ? 0.02 + abs(sin(x * 0.6)) * 0.05 : H(x >> 1, 5, 2) * 0.3; if (t > 1 - rag) continue;
      const fold = cos(x * 0.9 + t), z = round(zb - 0.4 - t * 2.2 - fold * 0.6 * t); let c = fold < -0.4 ? shade(col, 0.78) : col;
      if (kind === 'leaf') c = (y + (x & 1)) % 4 === 0 ? shade(col, 0.62) : (y + (x & 1)) % 4 === 3 ? tint(col, 0.22) : H(x >> 1, y >> 2, 6) < 0.2 ? trim : c;
      if (kind === 'feather') c = (y + abs(x % 3)) % 5 === 0 ? shade(col, 0.6) : (y + abs(x % 3)) % 5 === 1 ? trim : c;
      if (kind === 'royal') { const e = hw - abs(x) < 2 || y - bot < 3; c = e ? trim : c; const v = y - (r.Wt + 2), d = abs(x) + abs(v); if (d === 5 || (d < 3 && d !== 1)) c = trim; }
      if (kind === 'fur') c = ff(x, y, z); if (kind === 'star') c = t > 0.94 - rag ? trim : nf(x, y, z);
      if (kind === 'shadow') { if (H(x, y, 9) < t * 0.34) continue; c = H(x, y, z) < 0.05 ? lit(trim) : c; }
      if (kind === 'blood') c = t > 0.9 - rag ? lit(tint(col, 0.15)) : H(x >> 1, y >> 2, 1) < 0.2 ? tint(col, 0.12) : c;
      if (kind === 'flame') c = flame(col)(1 - abs(t - 0.75) * 1.3);
      g.set(x, y, z, c); if (kind === 'fur' && H(x, y, 2) < 0.35) g.set(x, y, z - 1, c); } }
    if (!extras.includes('cape')) extras.push('cape');
  },
  // what is built or grown on the back: a tree's boughs, crags, chimneys, a rack of guns, thorn-boughs, a reactor
  back(M, r, [kind, col, o = {}]) {
    const g = M.parts.torso.grid, y = r.topRow - 4, zb = (r.backOf(g, 0, y) ?? -3) - 1, k = o.size || 1;
    if (kind === 'boughs' || kind === 'thorns') { const f = hide('bark', col); g.ell(0, y - 2, zb - 0.5, 3, 5, 1.6, f); for (const [, s] of SIDES) for (const [dx, dy, dz, l] of [[13, 15, -4, 1], [17, 7, -3, 0.9], [7, 20, -5, 0.9], ...(kind === 'thorns' ? [[15, -2, -3, 0.8]] : [])]) { let p = [0, y, zb]; const n = 26; for (let i = 1; i <= n; i++) { const t = i / n, q = [s * dx * k * t * l + sin(t * 9 + dx) * 0.8, y + dy * k * l * sin(t * PI * 0.55) * 1.05, zb + dz * t], w = 1.5 * (1 - t * 0.72); g.ell(...q, w, w, w, f); if (kind === 'boughs' && t > 0.42 && i % 3 === 0) g.ell(q[0] + s * H(i, dx, 1) * 2, q[1] + 1.4, q[2], 2.2, 1.6, 1.8, (X, Y, Z) => (H(X, Y, Z) < 0.3 ? shade(o.leaf, 0.75) : H(X, Y, Z) > 0.86 ? lit(o.bloom ?? tint(o.leaf, 0.5)) : H(X, Z, Y) < 0.75 ? o.leaf : -1)); if (kind === 'thorns' && i % 4 === 0) g.line(...q, q[0] + s * 1.5, q[1] + 3, q[2] - 1, t > 0.7 ? lit(o.tip ?? 0xff5030) : tint(col, 0.3)); p = q; } void p; } }
    if (kind === 'crags') { const f = hide('stone', col); for (const [x, h, w] of [[0, 13, 2.6], [-4, 9, 2.4], [4, 10, 2.4], [-7, 5, 2], [7, 6, 2]]) for (let t = 0; t <= 1; t += 0.05) g.ell(x * k * (1 + t * 0.25), y - 2 + h * t * k, zb - 1.5 - t * 3, w * k * (1 - t * 0.8), 0.7, w * k * (1 - t * 0.8), (X, Y, Z) => (t > 0.8 && o.snow ? 0xf0f4f8 : o.glow && H(X, Y, Z) < 0.1 ? lit(o.glow) : f(X, Y, Z))); }
    if (kind === 'chimneys') for (const [, s] of SIDES) { g.disc(s * 5, zb - 2, 2 * k, y - 6, y + 9, (x, Y, z) => (hypot(x - s * 5, z - zb + 2) < 1 && Y > y + 6 ? lit(o.glow) : Y > y + 7 || Y % 5 === 0 ? shade(col, 0.6) : col)); for (let i = 0; i < 6; i++) g.ell(s * 5 + sin(i) * 1.3, y + 11 + i * 1.6, zb - 2 - i * 0.7, 1.4 - i * 0.12, 0.9, 1.4 - i * 0.12, o.smoke ? (H(i, s, 2) < 0.4 ? 0x5a565c : 0x3e3a40) : flame(o.glow)(i / 6)); }
    if (kind === 'guns') for (const [, s] of SIDES) { const x = s * 7; g.box(x - 3, y - 4, zb - 5, x + 3, y + 8, zb - 1, (X, Y, Z) => (Y % 4 === 0 ? shade(col, 0.6) : hide('metal', col)(X, Y, Z))); for (const [dx, dy] of [[-2, 6], [0, 6], [2, 6], [-2, 3], [0, 3], [2, 3]]) { g.set(x + dx, y + dy, zb, 0x1a1c20); g.set(x + dx, y + dy, zb + 1, lit(o.glow ?? 0xff8a3a)); } const bx = s * 13; g.line(s * 9, y + 4, zb - 2, bx, y + 9, zb - 1, 0x3a3e46, 1); g.box(bx - 1, y + 8, zb - 7, bx + 1, y + 10, zb + 13, (X, Y, Z) => (abs(Z) % 5 === 0 ? 0x2a2d34 : 0x6a6f7a)); g.box(bx - 2, y + 7, zb - 8, bx + 2, y + 11, zb - 3, col); g.set(bx, y + 9, zb + 14, lit(o.glow ?? 0xff8a3a)); }
    if (kind === 'reactor') { g.disc(0, zb - 2, 4 * k, y - 6, y + 2, (x, Y, z) => (Y % 3 === 0 ? shade(col, 0.6) : hypot(x, z - zb + 2) > 3 * k ? ((round(Math.atan2(x, z - zb + 2) * 3) & 1) ? lit(o.glow) : col) : col)); for (const [, s] of SIDES) g.line(s * 3, y - 2, zb - 2, s * 9, y + 6, zb - 4, col, 0.9); }
    if (kind === 'tendrils') for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, a = 0.5 + (i >> 1) * 0.55; for (let t = 0; t <= 1; t += 0.03) { const w = 1.6 * (1 - t * 0.8), d = 17 * t * k; g.ell(s * (2 + sin(a) * d + sin(t * 7 + i) * 1.6), y - 3 + cos(a) * d + sin(t * 5 + i) * 1.4, zb - 1 - sin(t * PI) * 4, w, w, w, t > 0.9 ? lit(o.glow ?? tint(col, 0.5)) : round(t * 20) % 3 === 0 ? shade(col, 0.75) : col); } }
  },
  tail(M, r, [kind, col, o = {}], sp, extras) {
    const zb = (r.backOf(M.parts.hips.grid, 0, r.Wt - 3) ?? -3) - 0.5, y0 = r.Wt - 3, g = M.parts.tail?.grid || M.part('tail', 'hips', [0, y0, zb]), n = o.n || 1, len = o.len || 1, f = hide(kind === 'fur' ? 'fur' : 'scale', col), tip = o.tip ?? tint(col, 0.55);
    clear(g);
    for (let j = 0; j < n; j++) { const side = n > 1 ? (j - (n - 1) / 2) : 0; for (let t = 0; t <= 1; t += 0.03) {
      const k = kind === 'fur' ? [side * 6 * t + sin(t * 2.5) * 0.8, y0 - t * 12 * len + (n > 1 ? sin(t * PI) * 6 : 0), zb - 1.5 - sin(t * 2.2) * 5 * len, 1.1 + sin(t * PI) * 2.3] : [side * 5 * t + sin(t * 3) * 1.8, y0 - t * 10 - t * t * 6, zb - t * 21 * len, kind === 'bone' ? 1 - t * 0.4 : 2.5 - t * 1.8];
      g.ell(k[0], k[1], k[2], k[3], k[3] * 0.92, k[3], (x, y, z) => (t > 0.86 ? (o.glow ? lit(tip) : tip) : kind === 'bone' && round(t * 22) % 2 ? shade(col, 0.72) : f(x, y, z)));
      if (o.ridge && round(t * 33) % 4 === 0) g.ell(k[0], k[1] + k[3] + 0.8, k[2], 0.4, 1.1, 0.6, o.ridge); } }
    if (!extras.includes('tail')) extras.push('tail');
  },
  // ---- round them
  mist(M, r, [col, o = {}]) { const g = M.parts.mist?.grid || M.part('mist', 'hips', [0, 0, 0]), f = flame(col); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, q = 6 + H(i, 1, 1) * 5, l = 2 + H(i, 2, 2) * (o.h || 5); for (let k = 0; k <= l; k += 0.7) { if (H(i, round(k), 4) < 0.25) continue; const w = 1.5 * (1 - k / l * 0.7); g.ell(sin(a + k * 0.08) * q, 0.6 + k, cos(a + k * 0.08) * q, w, 0.6, w, o.glow ? f(k / l) : H(i, round(k), 1) < 0.4 ? tint(col, 0.2) : col); } } },
  orbit(M, r, [kind, col, n = 4, o = {}]) { const g = M.parts.orbit?.grid || M.part('orbit', 'torso', [0, r.Wt, 0]), y = r.Wt + (r.topRow - r.Wt) * (o.y ?? 0.75), q = o.r || 17; for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.5; BIT[kind](g, round(sin(a) * q), round(y + (i % 2 ? 4 : -2) + H(i, 4, n) * 4), round(cos(a) * q), col, i); } },
};
export const EVOLVE_OPS = Object.keys(OPS), ORBIT_BITS = Object.keys(BIT);

// Draw a body's growths on a finished person. `body`: a data/bodies.js entry; extras: the parts that swing.
export function evolveFolk(M, r, sp, body, extras) { for (const [op, ...a] of body.ops || []) OPS[op](M, r, a, sp, extras); }
// Settings → Evolved bodies: off draws everyone in the body they were born with.
export const BODY_OPTS = { on: true };
// The look it starts from: the person's own colours pulled toward the body's, its eyes, its size.
export function evolvedLook(sp, body) {
  const s = body.look || {}, out = { ...sp, scaleUp: (sp.scaleUp || 1) * (body.size || 1) };
  for (const k in s) if (!['skin', 'hair', 'bare', 'helm'].includes(k)) out[k] = s[k];
  if (s.skin) out.skin = mixCol(sp.skin ?? 0xe8b894, s.skin[0], s.skin[1]);
  if (s.hair) out.hair = mixCol(sp.hair ?? 0x3a2a1a, s.hair[0], s.hair[1]);
  if (s.helm && (!sp.helm || sp.helm === 'none')) out.helm = s.helm;
  if (s.bare != null) { out.armor = 'gi'; out.armorCol = s.bare; out.pants = s.bare; delete out.gown; }
  return out;
}
