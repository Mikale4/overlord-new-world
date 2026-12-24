// Staffs of somebody's own (render/folk.js weaponGrid 'staff'), named in a look's metal: 'top:<kind>:<colour>:<wood>',
// colours in hex without the 0x. The shaft runs along y in the fist; the head sits from y 40 up.
import { VX } from './vox.js';

const TAU = Math.PI * 2, lit = VX.glow, { sin, cos, abs, hypot, round } = Math;
const ch = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255], cl = (v) => Math.max(0, Math.min(255, round(v)));
const shade = (c, k) => { const [r, g, b] = ch(c); return (cl(r * k) << 16) | (cl(g * k) << 8) | cl(b * k); };
const tint = (c, k) => { const [r, g, b] = ch(c); return (cl(r + (255 - r) * k) << 16) | (cl(g + (255 - g) * k) << 8) | cl(b + (255 - b) * k); };
const TOPS = {
  // an open book of brass leaves with a light over it
  book(g, c, w) { for (const s of [-1, 1]) for (let k = 0; k <= 6; k++) for (let y = 0; y <= 6; y++) g.set(s * k, 43 + y + round(k * 0.35), 0, k === 6 || y === 0 || y === 6 ? 0xc8a24a : (y & 1) ? 0xf4ecd8 : 0xe0d4b8); g.ell(0, 53, 0, 1.8, 1.8, 1.8, lit(c)); },
  // a crook with leaves and a flower growing out of it
  crook(g, c, w) { for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU * 0.78, X = 4.5 - cos(a) * 4.5, Y = 43 + sin(a) * 5; g.ell(X, Y, 0, 0.9, 0.9, 0.9, i % 9 === 0 ? shade(w, 0.7) : w); } for (const [x, y] of [[0, 38], [-1, 42], [3, 48], [8, 46]]) { g.set(x - 1, y, 1, c); g.set(x - 2, y + 1, 1, tint(c, 0.3)); g.set(x - 1, y + 1, 0, shade(c, 0.8)); } g.ell(4, 42, 0, 1.3, 1.3, 1.3, 0xf8f4e0); g.set(4, 42, 1, 0xf0c040); },
  // a sun with rays; a moon on its back; a star
  sun(g, c, w) { for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) if (hypot(x, y) <= 4.2) g.box(x, 48 + y, 0, x, 48 + y, hypot(x, y) < 2.4 ? 1 : 0, hypot(x, y) < 2.4 ? lit(tint(c, 0.4)) : c); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, n = i % 2 ? 7 : 9; for (let k = 5; k <= n; k++) g.set(sin(a) * k, 48 + cos(a) * k, 0, k > n - 2 ? tint(c, 0.4) : c); } },
  moon(g, c, w) { for (let x = -7; x <= 7; x++) for (let y = -7; y <= 7; y++) if (hypot(x, y) <= 7 && hypot(x - 2.6, y - 1) > 5.6) g.box(x, 49 + y, 0, x, 49 + y, 1, hypot(x, y) > 6 ? tint(c, 0.4) : c); g.ell(2, 50, 0, 1.4, 1.4, 1.4, lit(0xffffff)); },
  star(g, c, w) { for (let x = -7; x <= 7; x++) for (let y = -7; y <= 7; y++) { const a = Math.atan2(x, y), q = 3.2 + 3.8 * Math.pow(abs(cos(a * 2.5)), 1.4); if (hypot(x, y) <= q) g.box(x, 49 + y, 0, x, 49 + y, hypot(x, y) < 2.5 ? 1 : 0, hypot(x, y) < 2.5 ? lit(tint(c, 0.5)) : c); } },
  // an hourglass in a brass frame
  glass(g, c, w) { for (const y of [43, 44, 56, 57]) g.disc(0, 0, 3.6, y, y, c); for (const [x, z] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) g.box(x, 45, z, x, 55, z, c); for (let y = 45; y <= 55; y++) { const q = abs(y - 50) * 0.42 + 0.4; g.disc(0, 0, q, y, y, y < 48 || (y > 50 && y < 53) ? lit(0xf4dc90) : 0xbfe4ec); } },
  // a pilgrim's ring hung with smaller rings
  ring(g, c, w) { for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; g.ell(sin(a) * 5, 48 + cos(a) * 5.5, 0, 0.8, 0.8, 0.6, c); } for (const s of [-1, 1]) for (const y of [44, 48]) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; g.set(s * 6 + sin(a) * 1.6 * s, y - 1 + cos(a) * 1.8, 0, tint(c, 0.35)); } g.ell(0, 49, 0, 0.9, 3, 0.9, c); },
  // a cross of gold with a gem at the heart of it
  cross(g, c, w) { g.box(-1, 42, 0, 1, 57, 1, c).box(-5, 50, 0, 5, 52, 1, c); for (const [x, y] of [[0, 58], [-6, 51], [6, 51]]) g.ell(x, y, 0.5, 1.3, 1.3, 1, tint(c, 0.4)); g.ell(0, 51, 1, 1.4, 1.4, 1.4, lit(0xc89aff)); },
  // thorns wound round a red rose
  rose(g, c, w) { for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * TAU * 2.5; g.ell(sin(a) * (1 + t * 3.4), 36 + t * 15, cos(a) * (1 + t * 3.4), 0.7, 0.7, 0.7, i % 10 === 0 ? 0xd8c8a0 : shade(w, 0.8)); } g.ell(0, 50, 0, 3, 2.6, 3, (x, y, z) => ((x + y * 2 + z + 60) % 3 === 0 ? shade(c, 0.7) : (x + z + 40) % 4 === 0 ? tint(c, 0.3) : c)); for (const s of [-1, 1]) g.box(s * 2, 47, 0, s * 4, 47, 1, 0x3a7a3a); },
  // a small skull with coloured lights for eyes, feathers and beads under it
  skull(g, c, w) { g.ell(0, 47, 0, 3.4, 3.2, 3.6, 0xe8e0cc); g.box(-2, 43, 0, 2, 44, 3, 0xd8ceb4); for (const s of [-1, 1]) { g.box(s * 1.6 - 0.5, 46, 3, s * 1.6 + 0.5, 47, 4, lit(c)); for (let k = 0; k < 7; k++) g.set(s * (2 + (k > 3 ? 1 : 0)), 41 - k, 0, k > 4 ? tint(c, 0.4) : c); } },
  // a crystal held in a fork of the wood
  crystal(g, c, w) { for (const s of [-1, 1]) g.line(0, 40, 0, s * 4, 49, 0, w); for (let k = 0; k <= 12; k++) { const q = k < 4 ? 0.8 + k * 0.5 : 2.6 * (1 - (k - 4) / 9); g.ell(0, 43 + k, 0, q, 0.6, q, k % 3 === 0 ? lit(tint(c, 0.4)) : c); } },
};
export const STAFF_TOPS = Object.keys(TOPS);
export function staffTop(g, how) {
  const [, kind, c, w] = how.split(':'), col = parseInt(c, 16), wood = parseInt(w || '7a5032', 16);
  g.box(0, -30, 0, 0, 42, 0, (x, y) => (y % 13 === 0 ? shade(wood, 0.7) : y > 39 || y < -27 ? tint(wood, 0.25) : wood));
  TOPS[kind](g, col, wood);
  return g;
}
