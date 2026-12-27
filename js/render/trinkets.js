// The little things people wear that are too small to draw on them (data/gearpics.js): rings, pendants, belts, stones
// and World Items, as voxel models for the equipment screen's pictures. Every shape is this game's own.
import { VX } from './vox.js';

const { sin, cos, PI, hypot, abs, round, min, max, floor } = Math, TAU = PI * 2, H = VX.hash3, lit = VX.glow;
const ch = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255], cl = (v) => max(0, min(255, round(v)));
const rgb = (r, g, b) => (cl(r) << 16) | (cl(g) << 8) | cl(b);
export const shade = (c, k) => { const [r, g, b] = ch(c); return rgb(r * k, g * k, b * k); };
export const tint = (c, k) => { const [r, g, b] = ch(c); return rgb(r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k); };
// Drawn facing us: u to the right, v up, d towards us.
export function face(g) {
  const set = (u, v, d, c) => g.set(round(d), round(u), round(v), c);
  const ell = (u, v, d, a, b, e, c) => { for (let U = Math.ceil(u - a); U <= u + a; U++) for (let V = Math.ceil(v - b); V <= v + b; V++) for (let D = Math.ceil(d - e); D <= d + e; D++) { if (((U - u) / a) ** 2 + ((V - v) / b) ** 2 + ((D - d) / e) ** 2 > 1) continue; const k = typeof c === 'function' ? c(U, V, D) : c; if (k !== -1) set(U, V, D, k); } };
  const box = (u0, v0, d0, u1, v1, d1, c) => { for (let u = u0; u <= u1; u++) for (let v = v0; v <= v1; v++) for (let d = d0; d <= d1; d++) { const k = typeof c === 'function' ? c(u, v, d) : c; if (k !== -1) set(u, v, d, k); } };
  const line = (a, b, r, c) => { const n = Math.ceil(hypot(b[0] - a[0], b[1] - a[1], (b[2] || 0) - (a[2] || 0)) * 1.5) || 1; for (let i = 0; i <= n; i++) { const t = i / n; r < 0.8 ? set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (a[2] || 0) + ((b[2] || 0) - (a[2] || 0)) * t, c) : ell(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (a[2] || 0) + ((b[2] || 0) - (a[2] || 0)) * t, r, r, r, c); } };
  // a ring in the picture's plane: R across the middle of the band, r thick (rd: how deep)
  const hoop = (u, v, d, R, r, rd, c, a0 = 0, a1 = TAU) => { for (let U = floor(u - R - r); U <= u + R + r; U++) for (let V = floor(v - R - r); V <= v + R + r; V++) for (let D = -Math.ceil(rd); D <= rd; D++) { const q = hypot(U - u, V - v) - R; if ((q / r) ** 2 + (D / rd) ** 2 > 1) continue; let a = Math.atan2(U - u, V - v); if (a < 0) a += TAU; if (a < a0 || a > a1) continue; const k = typeof c === 'function' ? c(U, V, D, a, q) : c; if (k !== -1) set(U, V, d + D, k); } };
  return { set, ell, box, line, hoop };
}
// a cut stone's colours: bright where it faces the light, deep below
export const stone = (c, u0, v0, r) => (u, v, d) => { const t = (v - v0 - (u - u0) * 0.7) / r; return t > 0.75 ? tint(c, 0.65) : t > 0.2 ? tint(c, 0.28) : t < -0.7 ? shade(c, 0.55) : ((u + v + d) & 3) === 0 ? tint(c, 0.12) : c; };
const metal = (c) => (u, v, d, a, q = 0) => (q < -0.7 ? shade(c, 0.62) : v - u > 9 ? tint(c, 0.4) : v - u < -11 ? shade(c, 0.76) : c);

const HANG = {
  cross(f, o) { for (let y = -18; y <= 0; y++) f.box(-1, y, -1, 1, y, 1, y > -2 ? tint(o.col, 0.35) : o.col); for (let x = -7; x <= 7; x++) f.box(x, -7, -1, x, -5, 1, abs(x) > 5 ? tint(o.col, 0.35) : o.col); for (const [x, y, w, h] of [[0, 0, 2.6, 1], [0, -18, 2.6, 1], [-7, -6, 1, 2.6], [7, -6, 1, 2.6]]) f.ell(x, y, 0, w, h, 1.4, tint(o.col, 0.3)); f.ell(0, -6, 1.4, 2.6, 2.6, 1.6, (u, v) => (hypot(u, v + 6) < 1.4 ? lit(o.gem) : o.gem)); },
  gem(f, o) { f.ell(0, -7, 0, 7.4, 7.4, 2, (u, v) => (hypot(u, v + 7) > 5.6 ? tint(o.col, v > -6 ? 0.25 : 0) : o.col)); f.ell(0, -7, 2, 4.8, 4.8, 2.6, stone(o.gem, 0, -7, 4.8)); },
  plate(f, o) { f.box(-5, -13, -1, 5, 0, 1, (u, v) => (abs(u) === 5 && (v === -13 || v === 0) ? -1 : abs(u) === 5 || v === -13 || v === 0 ? tint(o.col, 0.35) : o.col)); f.ell(0, -6.5, 2, 2.6, 3.4, 1.4, stone(o.gem, 0, -6.5, 3)); },
  feathers(f, o) { f.ell(0, -3, 0, 3.4, 3, 2.6, o.col); for (const s of [-1, 1]) f.set(s * 1.4, -2.5, 3, 0x1c1410); f.line([0, -5, 2], [0, -8, 3], 0.9, 0xc89a40); [[-5, o.gem], [0, 0xf0e8d8], [5, 0x3a6a8a]].forEach(([x, c], i) => { for (let k = 0; k <= 13 - (i & 1) * -3; k++) { const w = k < 2 ? 0 : min(2, k * 0.6), y = -6 - k; for (let q = -w; q <= w; q++) f.set(x * (0.5 + k * 0.06) + q, y, i === 1 ? 1 : 0, q === 0 ? shade(c, 0.6) : k > 10 ? 0x2a2420 : (k + q) & 3 ? c : shade(c, 0.85)); } }); },
  clover(f, o) { f.ell(0, -7, 0, 8, 8, 1.6, (u, v) => (hypot(u, v + 7) > 6.6 ? tint(o.col, v > -7 ? 0.3 : 0) : 0xf0e4c0)); for (const [x, y] of [[0, 3], [3, 0], [-3, 0], [0, -3]]) f.ell(x, -7 + y, 2, 1.7, 1.7, 1.2, (u, v) => (u - x + v + 7 - y > 1 ? tint(o.gem, 0.35) : o.gem)); f.set(0, -7, 2, shade(o.gem, 0.6)); f.line([1, -9, 2], [4, -12, 2], 0.5, shade(o.gem, 0.6)); },
  sun(f, o) { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, l = i % 3 ? 7.4 : 10; f.line([sin(a) * 4, -8 + cos(a) * 4, 0], [sin(a) * l, -8 + cos(a) * l, 0], i % 3 ? 0.5 : 1, i % 3 ? shade(o.col, 0.85) : tint(o.col, 0.25)); } f.ell(0, -8, 0, 4.6, 4.6, 2.2, (u, v, d) => (hypot(u, v + 8) < 2.6 && d > 0 ? lit(o.gem) : tint(o.col, 0.15))); },
  skull(f, o) { f.ell(0, -6, 0, 6, 5.6, 4, o.col); f.box(-3, -14, -1, 3, -9, 3, (u, v) => (v < -11 && (u & 1) ? shade(o.col, 0.55) : v === -11 ? 0x2a2018 : o.col)); for (const s of [-1, 1]) f.ell(s * 2.6, -6.4, 3.4, 1.7, 1.8, 1.4, (u, v, d) => (d > 3 ? (abs(u - s * 2.6) < 0.9 && abs(v + 6.4) < 0.9 ? lit(o.gem) : 0x1c1210) : 0x1c1210)); f.box(0, -9, 3, 0, -8, 4, 0x2a2018); },
  foot(f, o) { f.box(-3, -2, -2, 3, 1, 2, (u, v) => (v > 0 ? tint(o.gem, 0.35) : o.gem)); f.ell(0, -8, 0, 3.7, 6.5, 3.2, (u, v, d) => (H(u, v, d) < 0.25 ? shade(o.col, 0.82) : o.col)); f.ell(0, -13, 1.4, 4, 3.2, 3.6, (u, v, d) => (H(u, v, d) < 0.2 ? shade(o.col, 0.86) : tint(o.col, 0.25))); for (const s of [-2, 0, 2]) f.line([s, -16, 3], [s, -14, 4], 0.5, 0x5a4636); },
  wired(f, o) { f.ell(0, -8, 0, 5.4, 7, 3.6, (u, v, d) => (v - u > -2 && v - u < 1 ? tint(o.gem, 0.45) : o.gem)); for (let k = 0; k < 60; k++) { const t = k / 60, y = -2 - t * 12, w = Math.sqrt(max(0, 1 - ((y + 8) / 7) ** 2)); f.set(sin(t * TAU * 3) * 5.8 * w, y, cos(t * TAU * 3) * 4 * w, o.col); } },
  moon(f, o) { f.ell(0, -8, 0, 8, 8, 1.8, (u, v) => (hypot(u, v + 8) > 6.7 ? tint(o.col, 0.2) : 0x3a4470)); f.ell(0, -8, 2, 5.8, 5.8, 1.2, (u, v) => (hypot(u - 2.6, v + 7) < 4.4 ? -1 : lit(o.gem))); for (const [x, y] of [[3, -6], [2, -10], [4, -9]]) f.set(x, y, 2, 0xffffff); },
  wards(f, o) { f.ell(0, -8, 0, 8, 8, 1.6, (u, v) => { const q = hypot(u, v + 8); return q > 6.8 ? tint(o.col, 0.35) : q > 5 ? shade(o.col, 0.7) : q > 4.2 ? lit(o.gem) : o.col; }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; f.set(sin(a) * 6, -8 + cos(a) * 6, 2, lit(o.gem)); } f.box(-1, -9, 2, 1, -7, 2, lit(tint(o.gem, 0.5))); },
  locket(f, o) { f.ell(0, -8, 0, 6.4, 7.6, 1.8, (u, v) => (hypot(u / 6.4, (v + 8) / 7.6) > 0.82 ? shade(o.col, 0.72) : tint(o.col, v - u > -7 ? 0.25 : 0))); f.box(-2, -11, 2, 2, -5, 2, o.gem); for (const y of [-6, -8, -10]) f.box(-1, y, 3, 1, y, 3, 0x4a3a2a); f.box(6, -9, 0, 7, -7, 1, tint(o.col, 0.4)); },
  face(f, o) { f.ell(0, -8, 0, 5.6, 8, 3, (u, v, d) => (v > -4 ? tint(o.col, 0.4) : v - u > -5 ? tint(o.col, 0.15) : o.col)); for (const s of [-1, 1]) f.box(s < 0 ? -3 : 1, -7, 3, s < 0 ? -1 : 3, -7, 3, 0x16305a); f.box(0, -10, 3, 0, -8, 4, lit(o.gem)); f.box(-1, -12, 3, 1, -12, 3, 0x2a4a8a); },
  fork(f, o) { f.line([0, -2, 0], [0, -8, 0], 1, o.col); for (const s of [-1, 1]) { f.line([0, -8, 0], [s * 3, -10, 0], 1, o.col); f.line([s * 3, -10, 0], [s * 3, -20, 0], 1, (u, v) => (v < -18 ? tint(o.col, 0.5) : o.col)); } for (const s of [-1, 1]) for (let k = 0; k < 3; k++) f.hoop(s * 3, -17, 0, 4 + k * 2.4, 0.6, 0.6, lit(0xbfe8ff), s > 0 ? PI * 0.32 : PI * 1.32, s > 0 ? PI * 0.68 : PI * 1.68); },
  knot(f, o) { for (let i = 0; i < 150; i++) { const a = i / 150 * TAU, R = 5.4 + cos(a * 3) * 2.8; f.ell(sin(a * 2) * R, -9 + cos(a * 2) * R, sin(a * 3) * 1.8, 1.2, 1.2, 1.2, i % 9 ? o.col : tint(o.col, 0.45)); } f.ell(0, -9, 1, 2.7, 2.7, 2.4, (u, v, d) => (d > 1 ? lit(o.gem) : o.gem)); },
  acorn(f, o) { f.ell(0, -10, 0, 4.8, 7, 4.8, (u, v, d) => (v - u > -7 && d > 2 ? tint(o.col, 0.5) : o.col)); f.ell(0, -5.5, 0, 6, 3.4, 6, (u, v, d) => (v < -6 ? -1 : (u + v * 2 + d) % 3 === 0 ? shade(o.gem, 0.75) : o.gem)); f.box(0, -3, 0, 1, 0, 1, shade(o.gem, 0.8)); },
};
const CUT = {
  none() {},
  small(f, o, y) { f.box(-3, y, -1, 3, y + 1, 1, tint(o.band, 0.2)); f.ell(0, y + 2.4, 0, 2.2, 2, 2, stone(o.gem, 0, y + 2.4, 2)); },
  round(f, o, y) { f.ell(0, y + 1, 0, 4.4, 2, 3.4, tint(o.band, 0.2)); f.ell(0, y + 4, 0, 4, 3.8, 3.4, stone(o.gem, 0, y + 4, 3.8)); if (o.live) f.ell(0, y + 4, 2.6, 1.4, 1.4, 1.4, lit(o.live)); },
  square(f, o, y) { f.box(-5, y, -3, 5, y + 1, 3, tint(o.band, 0.2)); f.box(-4, y + 2, -3, 4, y + 7, 3, (u, v, d) => (abs(u) === 4 && v === y + 7 ? -1 : stone(o.gem, 0, y + 4.5, 4)(u, v, d))); for (const s of [-5, 5]) f.box(s, y + 1, 0, s, y + 4, 1, tint(o.band, 0.35)); },
  eye(f, o, y) { f.ell(0, y + 3, 0, 6, 3.6, 2.4, (u, v) => (hypot(u / 6, (v - y - 3) / 3.6) > 0.76 ? tint(o.band, 0.1) : o.gem)); f.ell(0, y + 3, 2, 1.9, 1.9, 1, 0x4a8ae0); f.set(0, y + 3, 3, 0x0e1424); },
  drop(f, o, y) { f.ell(0, y + 0.5, 0, 4, 1.6, 3, tint(o.band, 0.25)); for (let k = 0; k <= 8; k++) { const w = k < 4 ? 3.4 : 3.4 * (1 - (k - 3) / 6); f.ell(0, y + 2 + k, 0, max(0.6, w), 0.8, max(0.6, w), (u, v) => (u < -0.5 && k > 2 ? lit(0xffffff) : lit(o.gem))); } },
  claw(f, o, y) { f.ell(0, y + 4.4, 0, 4.4, 4.6, 3.6, (u, v, d) => (d > 2 && hypot(u, v - y - 4.4) < 2 ? lit(o.live) : stone(o.gem, 0, y + 4.4, 4.4)(u, v, d))); for (const s of [-1, 0, 1]) for (let t = 0; t <= 1; t += 0.1) f.ell(s * (5.4 - t * t * 2.6), y - 1 + t * 8.4, s ? 1 : 3.4, 1, 1, 1, t > 0.7 ? tint(o.band, 0.55) : o.band); },
  flow(f, o, y) { for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; f.ell(sin(a) * 12, cos(a) * 12, 0, 2.6 + (i % 3) * 0.6, 2.6, 2.6, stone(o.band, sin(a) * 12, cos(a) * 12, 3)); } f.ell(6, 17, 0, 1.4, 1.6, 1.4, tint(o.band, 0.4)); f.ell(9, 19, 0, 0.9, 1, 0.9, tint(o.band, 0.6)); },
  notes(f, o) { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; f.ell(sin(a) * 11, cos(a) * 11, 2.6, 1.2, 1, 0.8, 0x4a2e14); f.line([sin(a) * 11 + 1, cos(a) * 11, 2.6], [sin(a) * 11 + 1, cos(a) * 11 + 3, 2.6], 0.5, 0x4a2e14); } },
  lyre(f, o, y) { f.ell(0, y + 5, 0, 7, 7, 2, (u, v) => (hypot(u, v - y - 5) > 5.7 ? tint(o.band, 0.35) : shade(o.band, 0.85))); const c = 0x5a3408; for (const s of [-1, 1]) { f.line([s * 1.4, y + 1, 2.4], [s * 3.4, y + 4, 2.4], 0.5, c); f.line([s * 3.4, y + 4, 2.4], [s * 2.6, y + 9, 2.4], 0.5, c); f.set(s, y + 5, 2.4, c); } f.box(-3, y + 8, 2, 3, y + 8, 2, c); f.box(-1, y + 1, 2, 1, y + 1, 2, c); f.box(0, y + 2, 2, 0, y + 8, 2, c); },
  crest(f, o, y) { f.ell(0, y + 5, 0, 7.4, 7.4, 2.2, (u, v) => (hypot(u, v - y - 5) > 6 ? tint(o.band, 0.3) : shade(o.gem, 0.8))); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; f.line([0, y + 5, 2.6], [sin(a) * 5, y + 5 + cos(a) * 5, 2.6], 0.5, tint(o.band, 0.45)); } f.ell(0, y + 5, 2.4, 2, 2, 1.4, lit(0xff5a4a)); },
  stars(f, o, y) { [[-5, 1.5, 2.6], [0, 5, 3.8], [5, 1.5, 2.6]].forEach(([x, h, r]) => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; f.line([x, y + h, 1], [x + sin(a) * r, y + h + cos(a) * r, 1], 0.8, lit(o.gem)); } f.ell(x, y + h, 1, r * 0.45, r * 0.45, 1.4, lit(0xffffff)); }); },
  snake() {},
};
export const TRINKETS = {
  ring(g, o) {
    const f = face(g), R = 11, r = o.thick || 1.9;
    if (o.cut === 'snake') {
      // a serpent with its own tail in its mouth
      f.hoop(0, 0, 0, R, 2.6, 2.6, (u, v, d, a, q) => { const t = a / TAU, w = 2.6 * (0.45 + 0.55 * min(1, t * 2.4)); if (hypot(q, d) > w) return -1; return d > 0.8 && floor(a * 9) % 2 ? tint(o.band, 0.3) : q < -0.8 ? 0xd8d090 : o.band; }, 0.1, TAU - 0.12);
      f.ell(-1.6, R + 0.4, 0.4, 4.4, 3.4, 3.2, (u, v) => (v < R - 0.4 ? 0xd8d090 : tint(o.band, 0.12))); f.ell(-2.2, R + 1.8, 3, 1, 1, 0.8, lit(o.gem)); for (const x of [1.4, 2.4]) f.box(round(x), R - 3, 2, round(x), R - 1, 2, 0xf8f4e8);
      return;
    }
    f.hoop(0, 0, 0, R, r, 2.4, metal(o.band));
    CUT[o.cut](f, o, R + 1);
  },
  pendant(g, o) {
    const f = face(g);
    for (const s of [-1, 1]) for (let i = 0; i <= 22; i++) { const t = i / 22, u = s * (1 + 12 * Math.pow(t, 0.72)), v = 1 + 19 * t; f.ell(u, v, 0, 0.9, 0.9, 0.9, i & 1 ? o.chain : shade(o.chain, 0.72)); }
    f.hoop(0, 1, 0, 1.4, 0.8, 0.8, tint(o.chain, 0.2));
    HANG[o.kind](f, o);
  },
  earrings(g, o) { const f = face(g); for (const [x, y] of [[-6, 0], [6, -2]]) { f.hoop(x, y + 10, 0, 2.4, 0.9, 0.9, metal(o.col)); f.box(x, y + 5, 0, x, y + 7, 0, o.col); f.box(x - 2, y + 4, -1, x + 2, y + 4, 1, tint(o.col, 0.3)); for (let k = 0; k <= 13; k++) { const w = k < 9 ? 1 + k * 0.28 : 3.4 - (k - 8) * 0.6; f.ell(x, y + 3 - k, 0, max(0.6, w), 0.8, max(0.6, w * 0.8), stone(o.gem, x, y - 4, 7)); } } },
  belt(g, o) {
    const f = face(g);
    f.hoop(0, 0, 0, 15, 1.2, 4.6, (u, v, d, a, q) => (abs(d) > 3.4 ? shade(o.col, 0.65) : q < 0 ? shade(o.col, 0.55) : floor(a * 14) % 6 === 0 && abs(d) < 1 && o.gem ? tint(o.plate, 0.2) : o.col));
    // seen from a little above: the plate stands at the front, facing us
    for (let u = -9; u <= 9; u++) for (let v = -6; v <= 6; v++) { const q = hypot(u / 9, v / 6.4); if (q > 1) continue; f.box(u, v - 15, 4, u, v - 15, 6, q > 0.84 ? tint(o.plate, 0.45) : (v - u) > 3 ? tint(o.plate, 0.22) : o.plate); }
    if (o.gem) { f.ell(0, -15, 7, 3, 3, 2, stone(o.gem, 0, -15, 3)); for (const s of [-6, 6]) f.ell(s, -15, 7, 1.2, 1.2, 1, stone(o.gem, s, -15, 1.2)); } else { f.box(-5, -17, 7, 5, -13, 7, (u, v) => (abs(u) > 3 || abs(v + 15) > 1 ? 0x9aa0b0 : 0x101018)); f.box(0, -15, 7, 6, -15, 8, 0xc8ccd8); }
  },
  torc(g, o) { const f = face(g); f.hoop(0, 0, 0, 12, 2.2, 2.2, (u, v, d, a, q) => ((floor(a * 11 + q + d * 0.6) & 1) ? shade(o.col, 0.76) : v > 4 ? tint(o.col, 0.3) : o.col), 0, PI - 0.36); f.hoop(0, 0, 0, 12, 2.2, 2.2, (u, v, d, a, q) => ((floor(a * 11 + q + d * 0.6) & 1) ? shade(o.col, 0.76) : v > 4 ? tint(o.col, 0.3) : o.col), PI + 0.36, TAU); for (const s of [-1, 1]) f.ell(s * 4.4, -11.4, 0, 3.4, 3.4, 3.4, stone(o.tip, s * 4.4, -11.4, 3.4)); },
  bird(g, o) {
    const f = face(g), c = o.col;
    f.ell(-1, -1, 0, 8, 5.6, 3, stone(c, -1, -1, 6)); f.ell(7, 6, 0, 4.2, 4, 3, stone(c, 7, 6, 4)); f.line([10, 8, 0], [14, 10, 0], 0.9, 0xe8b848); f.line([10, 6, 0], [13.6, 5, 0], 0.9, 0xe8b848); f.set(8, 7, 3, o.eye); f.set(8, 7, 4, o.eye);
    for (let k = 0; k < 5; k++) f.line([-6, -2 + k * 0.5, 0], [-16 + k, -7 + k * 2.4, 0], 0.9, k & 1 ? shade(c, 0.75) : tint(c, 0.2)); // the tail
    for (let k = 0; k < 5; k++) f.line([1 - k * 0.6, 2 - k * 0.8, 3], [-8 - k * 0.4, 9 - k * 2.8, 3], 1, k & 1 ? shade(c, 0.8) : tint(c, 0.35)); // the wing
    f.line([-1, -6, 0], [-2, -11, 0], 0.5, 0xe8b848); f.line([2, -6, 0], [2, -11, 0], 0.5, 0xe8b848); f.line([-10, -12, 0], [10, -11, 0], 1.1, 0x9a8a6a);
  },
  lump(g, o) {
    const f = face(g);
    f.ell(0, 0, 0, 12, 10, 9, (u, v, d) => { const q = hypot(u / 12, v / 10, d / 9), n = H(u >> 1, v >> 1, d >> 1); if (q > 0.78 + n * 0.24) return -1; const w = abs(sin(u * 0.42 + v * 0.3) + sin(v * 0.5 - d * 0.36 + 1.3)); return w < 0.2 ? (o.live ? lit(o.vein) : o.vein) : v - u > 6 ? tint(o.col, 0.22) : v - u < -8 ? shade(o.col, 0.62) : n < 0.3 ? shade(o.col, 0.85) : o.col; });
    if (o.live) for (let i = 0; i < 9; i++) { const a = i * 2.4; f.set(sin(a) * (13 + i % 3), cos(a) * (11 + i % 4), 0, lit(o.vein)); }
  },
  ball(g, o) { const f = face(g); f.ell(0, 0, 0, 11, 11, 11, (u, v, d) => { const w = sin(u * 0.5 + sin(v * 0.4) * 2) + cos(v * 0.45 + d * 0.3); return hypot(u + 4, v - 5, d - 8) < 2.6 ? 0xf0e8ff : abs(w) < 0.22 ? lit(o.glow) : v < -5 ? shade(o.col, 0.6) : o.col; }); for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; f.set(sin(a) * (13 + sin(a * 5)), cos(a) * (13 + sin(a * 5)), -2, i % 3 ? lit(o.glow) : lit(tint(o.glow, 0.5))); } },
  mandala(g, o) {
    const f = face(g);
    for (const [R, r, c] of [[14, 1, o.col], [10, 0.8, o.a], [6, 0.8, o.b]]) f.hoop(0, 0, 0, R, r, 1, c === o.col ? metal(c) : lit(c));
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, c = i & 1 ? o.a : o.b; f.ell(sin(a) * 12, cos(a) * 12, 0, 1.3, 1.3, 1, lit(c)); if (i % 2 === 0) for (let t = 0; t <= 1; t += 0.08) { const w = sin(t * PI) * 0.2; for (const s of [-1, 1]) f.set(sin(a + s * w) * (3 + t * 7), cos(a + s * w) * (3 + t * 7), 0, i % 4 ? o.a : o.b); } }
    f.ell(0, 0, 0, 3.4, 3.4, 2, (u) => (u < 0 ? lit(o.a) : lit(o.b)));
  },
  chalice(g, o) { const f = face(g), m = o.col; for (let v = -14; v <= 12; v++) { const R = v < -12 ? 6.5 : v < -10 ? 4 : v < -1 ? (v === -6 ? 2.6 : 1.4) : 2 + Math.sqrt((v + 1) / 13) * 6; f.ell(0, v, 0, R, 0.8, R, (u, V, d) => (v > 8 && hypot(u, d) < R - 1.6 ? (v < 11 ? lit(o.wine) : -1) : v === 4 && (round(Math.atan2(u, d) * 5) & 1) ? 0x4ab08a : u < -R * 0.3 && u > -R * 0.75 ? tint(m, 0.5) : u > R * 0.55 ? shade(m, 0.75) : m)); } for (const s of [-1, 1]) f.hoop(s * 8.6, 5, 0, 3, 0.9, 0.9, metal(m)); f.line([-3, 14, 0], [-3, 14, 0], 0.5, lit(o.wine)); f.set(2, 16, 0, lit(o.wine)); f.set(4, 13, 1, lit(tint(o.wine, 0.5))); },
  handglass(g, o) { const f = face(g); f.ell(0, 5, 0, 8.6, 10, 1.6, (u, v) => { const q = hypot(u / 8.6, (v - 5) / 10); return q > 0.8 ? tint(o.col, v - u > 6 ? 0.35 : 0.08) : abs(v - u - 6) < 1 ? 0x3a3648 : o.glass; }); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; f.ell(sin(a) * 9, 5 + cos(a) * 10.4, 0, 1.1, 1.1, 1.1, tint(o.col, 0.3)); } f.line([0, -5, 0], [0, -17, 0], 1.4, (u, v) => (v % 3 === 0 ? tint(o.col, 0.35) : o.col)); f.ell(0, -18, 0, 2.2, 2, 2, tint(o.col, 0.2)); },
  timeglass(g, o) { const f = face(g); for (const v of [-13, 13]) f.ell(0, v, 0, 8.6, 1.4, 8.6, (u, V, d) => (u < -3 ? tint(o.col, 0.35) : o.col)); for (let v = -12; v <= 12; v++) { const R = 0.8 + Math.pow(abs(v) / 12, 0.7) * 5.6; f.hoop(0, v, 0, 0.01, 0.01, 0.01, -1); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, u = sin(a) * R, d = cos(a) * R; f.set(u, v, d, u < -R * 0.4 ? tint(o.glass, 0.6) : u > R * 0.5 ? shade(o.glass, 0.7) : o.glass); } } for (const [u, d] of [[-7, 3], [7, 3], [-7, -3], [7, -3]]) f.box(u, -12, d, u, 12, d, (U, v) => (v % 6 === 0 ? tint(o.col, 0.3) : shade(o.col, 0.8))); for (let v = -8; v <= 8; v += 3) f.set(0, v, 0, lit(0xffffff)); },
  ironcrown(g, o) { const f = face(g); for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, u = sin(a) * 12, d = cos(a) * 9, p = i % 15, h = 7 + (p < 8 ? max(0, 5 - abs(p - 3.5) * 1.6) : 0); for (let v = -4; v <= h - 1; v++) for (const q of [0, 1]) f.set(u * (1 - q * 0.08), v, d * (1 - q * 0.1), v === -4 || v === 2 ? shade(o.col, 0.65) : H(i, v, q) < 0.12 ? 0x5a4a40 : u < -4 && u > -8 ? tint(o.col, 0.22) : o.col); } for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; f.set(sin(a) * 12.4, -1, cos(a) * 9.6, 0x6a6670); } },
  // a hanging scroll half let down: mountains in mist, a red sun, a river, and a corner of it on fire
  painting(g, o) {
    const f = face(g);
    for (const v of [15, -15]) { f.line([-12, v, 0], [12, v, 0], 1.7, (u) => (abs(u) > 10 ? tint(0xe0b040, 0.2) : u % 3 === 0 ? tint(o.col, 0.25) : o.col)); for (const s of [-1, 1]) f.ell(s * 13, v, 0, 1.8, 2.2, 2.2, 0xe0b040); }
    for (let u = -10; u <= 10; u++) for (let v = -13; v <= 13; v++) {
      const far = -1 + sin(u * 0.5 + 1) * 3 + sin(u * 1.1) * 1.4 + 4, near = -5 + sin(u * 0.33 - 1) * 3.4, river = abs(u - sin(v * 0.5) * 3 + 2) < 1.4 + (-v - 5) * 0.12;
      const edge = abs(u) > 8 || abs(v) > 11, sun = hypot(u - 4, v - 8);
      f.set(u, v, 0, edge ? (H(u, v, 1) < 0.18 ? tint(o.silk, 0.35) : o.silk) : v < near ? (river && v < -5 ? lit(0x5ac8f0) : u > 4 && H(u, v, 5) < 0.6 ? lit(v < -8 ? 0xffb030 : 0xff5a20) : shade(0x3a5a48, 0.8 + H(u, v, 2) * 0.4)) : v < far ? (v > far - 1.6 ? 0xf4f0ff : tint(0x4a5a80, (v + 6) * 0.05)) : sun < 2.6 ? lit(0xf04a30) : tint(o.sky, H(u, v, 7) * 0.3));
      f.set(u, v, -1, shade(o.silk, 0.6));
    }
    f.line([-8, 17, 0], [0, 21, 0], 0.5, 0xc02a3a); f.line([8, 17, 0], [0, 21, 0], 0.5, 0xc02a3a);
  },
  // a shrine bell on a knotted cord
  bell(g, o) {
    const f = face(g);
    f.ell(0, -4, 0, 9, 9, 9, (u, v, d) => (abs(v + 5) < 0.6 ? shade(o.col, 0.5) : d > 2 && abs(u) < 5 && abs(v + 9) < 1 ? 0x14161e : hypot(u - 4, v + 9, d - 7) < 1.6 || hypot(u + 4, v + 9, d - 7) < 1.6 ? 0x14161e : u < -2 && v > -2 && u + v > -6 ? tint(o.col, 0.8) : u > 5 || v < -9 ? shade(o.col, 0.7) : o.col));
    f.hoop(0, 7, 0, 2.4, 0.9, 0.9, metal(o.col));
    for (const s of [-1, 1]) { f.line([s, 9, 0], [s * 5, 15, 0], 1, o.cord); f.line([s * 5, 15, 0], [s, 20, 0], 1, shade(o.cord, 0.85)); f.line([s * 2, 9, 1], [s * 9, 4, 2], 0.9, o.cord); f.ell(s * 9.5, 2, 2, 1.5, 3, 1.5, (u, v) => (v % 2 ? tint(o.cord, 0.25) : o.cord)); }
    f.ell(0, 9, 1, 2.4, 2, 2, tint(o.cord, 0.2));
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2; f.set(sin(a) * 13, -4 + cos(a) * 13, 0, lit(0xb0d0ff)); }
  },
  map(g, o) {
    const f = face(g);
    for (let u = -15; u <= 15; u++) for (let v = -11; v <= 11; v++) { const fold = abs(((u + 45) % 10) - 5) * 0.6; if (H(u, v, 3) < 0.25 && (abs(u) === 15 || abs(v) === 11)) continue; const n = sin(u * 0.32 + 1) + cos(v * 0.38 + u * 0.12), edge = abs(u) > 13 || abs(v) > 9; f.set(u, v, fold, edge ? shade(o.col, 0.86) : n < -0.7 ? o.sea : abs(n) < 0.1 ? o.ink : (u + 45) % 10 === 0 ? shade(o.col, 0.8) : o.col); f.set(u, v, fold - 1, shade(o.col, 0.7)); }
    for (let i = 0; i < 9; i++) f.set(-9 + i * 2, -5 + round(sin(i * 1.1) * 3 + i * 0.7), abs(((-9 + i * 2 + 45) % 10) - 5) * 0.6 + 1, 0xc02a2a); for (const [a, b] of [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]]) f.set(9 + a, 4 + b, 3, lit(0xff4a3a));
  },
  // a brew in its bottle
  flask(g, o) {
    const f = face(g), glass = 0xd4e6ee;
    f.ell(0, -4, 0, 9, 8.4, 9, (u, v, d) => (v > -1 ? (v - u > 5 ? 0xffffff : glass) : v > -2.2 ? tint(o.col, 0.55) : u < -4 && v > -8 && d > 3 ? tint(o.col, 0.6) : (u * 3 + v * 5 + d * 7) % 19 === 0 ? lit(tint(o.col, 0.5)) : v - u < -9 ? shade(o.col, 0.7) : o.col));
    for (let v = 3; v <= 9; v++) f.ell(0, v, 0, v > 7 ? 3.8 : 2.9, 0.8, v > 7 ? 3.8 : 2.9, (u) => (u < -1 ? 0xffffff : u > 1.6 ? shade(glass, 0.76) : glass));
    for (let v = 10; v <= 13; v++) f.ell(0, v, 0, 2.6, 0.8, 2.6, (u) => (u < 0 ? 0xb07a48 : 0x8a5a32));
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; f.set(sin(a) * 3.4, 4, cos(a) * 3.4, 0x8a6a3a); }
  },
  // a scarf, wound twice, its ends hanging in front
  scarf(g, o) {
    const f = face(g), knit = (n) => (u, v, d) => (n % 9 === 0 ? o.trim : (u + v * 2 + d) % 4 === 0 ? shade(o.col, 0.8) : v > 6 ? tint(o.col, 0.12) : o.col);
    for (const [y, R, w] of [[8, 9.4, 3.3], [4, 10.6, 3.6]]) for (let i = 0; i < 90; i++) { const a = i / 90 * TAU; f.ell(sin(a) * R, y - cos(a) * 2.4 + sin(a) * 0.8, cos(a) * 7, w, 2.6, 2.8, knit(floor(i / 2))); }
    for (const [x, l, s] of [[-3, 19, -1], [3.4, 14, 1]]) for (let k = 0; k <= l; k++) { const u = x + s * k * 0.16 + sin(k * 0.4 + x) * 0.6, d = 9.6 - k * 0.12; f.box(round(u) - 3, 2 - k, round(d) - 1, round(u) + 3, 2 - k, round(d), (U, v, D) => (k > l - 1 && (U & 1) ? -1 : k > l - 4 && k < l - 1 || k === l - 6 ? o.trim : (U + k) % 4 === 0 ? shade(o.col, 0.82) : o.col)); }
  },
  // a pair of gloves, backs to us, one before the other. o: col, cuff, plate (lames), wrap (bandages), fingerless, gem,
  // back (a plate on the back of the hand), flare, spike, ring(s); o2: the other hand's, when they are not a pair
  gloves(g, o) {
    const f = face(g);
    [[o.o2 || o, 8, 1, -4, -1], [o, -6, -2, 3, 1]].forEach(([p, U, V, D, s]) => {
      const c = p.col, cuff = p.cuff ?? shade(c, 0.78), h = min(12, p.h ?? 5), lame = (v, k = 3) => p.plate && ((v % k) + k) % k === 0;
      const tone = (u, v, d) => (p.wrap ? ((v * 2 + u + 90) % 6 < 2 ? shade(c, 0.78) : c) : lame(v) ? shade(c, 0.66) : u - v < -7 ? tint(c, 0.16) : H(u, v, d) < 0.1 ? shade(c, 0.9) : c);
      f.ell(U, V, D, 6, 6.4, 3, (u, v, d) => tone(u - U, v - V, d)); // the hand
      [[-4.4, 7.6], [-1.5, 9.8], [1.5, 9.4], [4.4, 7]].forEach(([x, l], i) => { // the fingers
        const n = p.fingerless ? 2.6 : l; for (let k = 0; k <= n; k += 0.5) f.ell(U + x * (1 + k * 0.02), V + 3.4 + k, D, 1.35, 1, 1.7, (u, v, d) => (p.fingerless && k > n - 0.6 ? cuff : p.plate && Math.floor(k + i) % 3 === 0 ? shade(c, 0.62) : tone(u - U, v - V, d)));
        if (p.plate) f.ell(U + x, V + 4, D + 2.2, 1.3, 1.2, 1, tint(c, 0.35)); // a knuckle
      });
      for (let k = 0; k <= (p.fingerless ? 3 : 7); k += 0.5) f.ell(U + s * (5.2 + k * 0.62), V - 2 + k * 0.72, D + 0.6, 1.6, 1.4, 1.6, (u, v, d) => tone(u - U, v - V, d)); // the thumb
      for (let k = 0; k <= h; k++) { const t = k / max(1, h), q = 4.6 + (p.flare || 0) * 2.6 * t, top = k > h - 2; f.ell(U, V - 5.4 - k, D, q + (top ? 0.6 : 0), 0.8, 3 + (p.flare || 0) * 1.4 * t + (top ? 0.4 : 0), (u, v, d) => (top ? (u - U < -q * 0.35 ? tint(cuff, 0.25) : cuff) : p.ring && k % 3 === 1 ? p.ring : tone(u - U, v - V, d))); }
      if (p.back) f.ell(U, V, D + 3, 3.8, 4, 1, (u, v) => (hypot(u - U, v - V) > 3 ? shade(p.back, 0.75) : v - V - u + U > 1 ? tint(p.back, 0.35) : p.back));
      if (p.gem) f.ell(U, V, D + 4, 1.9, 1.9, 1.2, (u, v) => (v - V > 0.5 && u - U < 0.5 ? lit(tint(p.gem, 0.6)) : lit(p.gem)));
      if (p.spike) for (const e of [-1, 1]) for (let k = 0; k < 5; k++) f.ell(U + e * (6 + k), V - 5 - h * 0.6 + k * 0.6, D + 1, max(0.6, 1.7 - k * 0.28), max(0.6, 1.7 - k * 0.28), 1, tint(p.spike, k * 0.1));
    });
  },
  // a round shield of metal: a rim, rivets, and a spike or a sun on it
  disc(g, o) {
    const f = face(g), R = o.r;
    f.ell(0, 0, 0, R, R, 3, (u, v, d) => { const q = hypot(u, v); if (d < 0) return -1; return q > R - 1.8 ? (v - u > 2 ? tint(o.rim, 0.3) : o.rim) : o.sun && floor(Math.atan2(u, v) / TAU * 32 + 64) % 2 && q > R * 0.42 ? tint(o.sun, 0.1) : v - u > R * 0.7 ? tint(o.col, 0.3) : v - u < -R * 0.8 ? shade(o.col, 0.72) : o.col; });
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; f.set(sin(a) * (R - 1), cos(a) * (R - 1), 2, tint(o.rim, 0.55)); }
    if (o.sun) f.ell(0, 0, 2.4, R * 0.36, R * 0.36, 1.8, (u, v, d) => (d > 3 ? lit(o.sun) : o.sun)); else f.ell(0, 0, 2.6, R * 0.3, R * 0.3, 2.4, stone(tint(o.col, 0.25), 0, 0, R * 0.3));
    if (o.spike) { for (let k = 0; k <= 9; k++) f.ell(0, 0, 4 + k, max(0.6, 2.4 - k * 0.24), max(0.6, 2.4 - k * 0.24), 0.8, k > 6 ? tint(o.spike, 0.6) : o.spike); for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * TAU; for (let k = 0; k < 4; k++) f.ell(sin(a) * R * 0.66, cos(a) * R * 0.66, 2.6 + k, max(0.5, 1.3 - k * 0.25), max(0.5, 1.3 - k * 0.25), 0.7, tint(o.spike, k * 0.12)); } }
  },
};
