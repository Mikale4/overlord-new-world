// What somebody wears and carries that is theirs alone (look.worn: a list of [piece, ...how]), drawn on a finished
// person (render/folk.js dressFolk) at its voxel size: hats, shawls, sashes, medals, a lantern, a tray of buttons. The
// people who teach the classes are dressed with these (data/mentorlooks.js). Every shape is this game's own.
import { VX } from './vox.js';
import { OPS } from './evolve.js';
import { KIT } from './setgear.js';

const TAU = Math.PI * 2, H = VX.hash3, lit = VX.glow, { sin, cos, round, abs, max, min, PI, hypot, floor, ceil, sqrt, atan2 } = Math;
const ch = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255], cl = (v) => max(0, min(255, round(v)));
const rgb = (r, g, b) => (cl(r) << 16) | (cl(g) << 8) | cl(b);
const shade = (c, k) => { const [r, g, b] = ch(c); return rgb(r * k, g * k, b * k); };
const tint = (c, k) => { const [r, g, b] = ch(c); return rgb(r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k); };
const outer = (g, x, y, z) => !g.has(x + 1, y, z) || !g.has(x - 1, y, z) || !g.has(x, y, z + 1) || !g.has(x, y, z - 1) || !g.has(x, y + 1, z);
const BRASS = 0xc8a24a, WOOD = 0x7a5032, STRAP = 0x4a2e1c, PAPER = 0xf1e6cc, IRON = 0x5a5e68;
const BODY = ['torso', 'hips', 'skirt'], SLEEVES = ['uArmL', 'uArmR', 'fArmL', 'fArmR'];
const top = (r) => r.B + r.HR;

// recolour what shows of the clothes (never skin or hair); fn gives a colour, or null to leave it as it is
function dye(M, r, parts, fn) {
  for (const n of parts) {
    const g = M.parts[n]?.grid; if (!g) continue; const up = [];
    g.each((x, y, z, v) => { if (v === r.skin || v === r.skin2 || !outer(g, x, y, z)) return; const c = fn(x, y, z, n, v); if (c != null) up.push([x, y, z, c]); });
    for (const q of up) g.set(...q);
  }
}
const low = (g) => { let y0 = 99; g.each((x, y) => { if (y < y0) y0 = y; }); return y0; };
// the front of the body at a height, wherever it is highest: torso, skirt or hips
const front = (M, r, x, y) => { let z = null; for (const n of BODY) { const g = M.parts[n]?.grid; if (!g) continue; const q = r.frontOf(g, round(x), round(y)); if (q != null && (z == null || q > z)) z = q; } return z; };
const back = (M, r, x, y) => { let z = null; for (const n of BODY) { const g = M.parts[n]?.grid; if (!g) continue; const q = r.backOf(g, round(x), round(y)); if (q != null && (z == null || q < z)) z = q; } return z; };
const part = (M, r, y) => (y >= r.Wt ? M.parts.torso : M.parts.skirt || M.parts.hips).grid;
const ringOf = (g, cy, cx, cz, rx, rz, c, n = 60) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, v = typeof c === 'function' ? c(i, a) : c; if (v != null) g.set(cx + sin(a) * rx, cy, cz + cos(a) * rz, v); } };

// the things that hang at a belt (y: the belt's row; x: where along it, + the wearer's left)
const HANG = {
  lantern(g, x, y, z, c = 0xffc04a) { g.set(x, y - 1, z, IRON); g.box(x - 1, y - 2, z - 1, x + 1, y - 2, z + 1, IRON); g.box(x - 1, y - 6, z - 1, x + 1, y - 3, z + 1, (X, Y, Z) => (abs(X - x) === 1 && abs(Z - z) === 1 ? IRON : lit(c))); g.box(x - 1, y - 7, z - 1, x + 1, y - 7, z + 1, IRON); },
  book(g, x, y, z, c = 0x7a2a2a) { g.box(x - 2, y - 7, z, x + 2, y - 1, z + 1, (X, Y, Z) => (Y === y - 7 || X === x + 2 ? PAPER : Y === y - 4 && Z === z + 1 ? BRASS : c)); },
  bell(g, x, y, z, c = 0xe0b040) { g.set(x, y - 1, z, STRAP); g.ell(x, y - 3, z, 1.2, 1.4, 1.2, c); g.box(x - 2, y - 5, z - 1, x + 2, y - 5, z + 1, shade(c, 0.85)); g.box(x - 1, y - 4, z - 1, x + 1, y - 4, z + 1, c); g.set(x, y - 6, z, 0x6a5020); },
  skull(g, x, y, z, c = 0x140e0c) { g.ell(x, y - 3, z, 1.7, 1.6, 1.5, 0xe4dcc8); g.box(x - 1, y - 5, z, x + 1, y - 5, z + 1, 0xcfc6b0); for (const e of [-1, 1]) g.set(x + e, y - 3, z + 2, c); },
  scroll(g, x, y, z, c = 0xa83a3a) { g.box(x - 1, y - 7, z, x, y - 1, z + 1, (X, Y) => (Y === y - 4 ? c : Y === y - 7 || Y === y - 1 ? 0xc8b890 : PAPER)); },
  pouch(g, x, y, z, c = 0x7a5032) { g.box(x - 2, y - 5, z, x + 2, y - 1, z + 1, c); g.box(x - 2, y - 2, z + 1, x + 2, y - 2, z + 2, shade(c, 0.7)); g.set(x, y - 3, z + 2, BRASS); },
  keys(g, x, y, z, c = 0xd8c070) { ringOf(g, y - 2, x, z, 1.6, 0.6, c, 12); for (const [dx, l] of [[-1, 5], [0, 7], [1, 4]]) { for (let k = 2; k <= l; k++) g.set(x + dx, y - k, z + 1, dx ? c : shade(c, 0.75)); g.set(x + dx + 1, y - l, z + 1, c); } },
  knife(g, x, y, z, c = 0xc8ccd4) { g.box(x, y - 8, z, x + 1, y - 3, z, c); g.box(x - 1, y - 2, z, x + 2, y - 2, z + 1, BRASS); g.box(x, y - 1, z, x + 1, y + 2, z, WOOD); },
  gourd(g, x, y, z, c = 0xc88a3a) { g.ell(x, y - 6, z + 1, 2, 2, 1.8, c); g.ell(x, y - 3, z + 1, 1.2, 1.2, 1.2, tint(c, 0.15)); g.set(x, y - 1, z + 1, 0x5a3a1a); },
  flask(g, x, y, z, c = 0x6ad0a0) { g.box(x, y - 2, z + 1, x, y - 1, z + 1, 0xc8b890); g.ell(x, y - 5, z + 1, 1.8, 1.8, 1.5, (X, Y) => (Y > y - 5 ? 0xd8e8ec : lit(c))); },
  fish(g, x, y, z, c = 0x8ab0c8) { g.ell(x, y - 5, z + 1, 1.2, 3, 0.8, (X, Y) => ((X + Y) & 1 ? tint(c, 0.35) : c)); g.box(x - 1, y - 9, z + 1, x + 1, y - 9, z + 1, shade(c, 0.8)); g.set(x, y - 1, z + 1, STRAP); },
  mask(g, x, y, z, c = 0xf4f0e8) { g.ell(x, y - 4, z + 1, 2, 2.8, 0.7, c); for (const e of [-1, 1]) g.set(x + e, y - 3, z + 2, 0x141018); g.box(x - 1, y - 5, z + 2, x + 1, y - 5, z + 2, 0xc0303a); },
  doll(g, x, y, z, c = 0xb84a5a) { g.ell(x, y - 2, z + 1, 1.2, 1.2, 1, 0xe8c8a0); g.box(x - 1, y - 7, z, x + 1, y - 4, z + 1, c); g.set(x - 2, y - 4, z + 1, c); g.set(x + 2, y - 4, z + 1, c); },
  leaf(g, x, y, z, c = 0x6aa03a) { for (let k = 0; k < 8; k++) { g.set(x + (k & 1), y - 1 - k, z + 1, k % 3 ? c : tint(c, 0.35)); if (k % 2) g.set(x - 1, y - 1 - k, z + 1, shade(c, 0.75)); } },
  coins(g, x, y, z, c = 0xf0c850) { for (let k = 0; k < 6; k++) { g.set(x + (k % 2), y - 1 - k, z + 1, c); g.set(x + (k % 2), y - 1 - k, z + 2, k % 2 ? tint(c, 0.4) : c); } },
};
// the things held in a hand. (g: the forearm's grid; x: the hand's middle; y: the bottom of the fist; o: the outward side)
const HOLD = {
  lantern(g, x, y, o, c = 0xffc04a) { g.line(x, y, 0, x, y - 2, 0, IRON); g.disc(x, 0, 2, y - 3, y - 3, IRON); g.disc(x, 0, 2.4, y - 9, y - 4, (X, Y, Z) => (hypot(X - x, Z) > 1.9 && (round(atan2(X - x, Z) * 4 / PI) & 1) ? IRON : lit((X + Y + Z) % 3 ? c : tint(c, 0.5)))); g.disc(x, 0, 2.6, y - 10, y - 10, IRON); },
  book(g, x, y, o, c = 0x7a2a3a) { g.box(x + o, y - 6, -4, x + o * 3, y + 3, 4, (X, Y, Z) => (X === x + o * 2 && (Z === 4 || Y === y + 3 || Y === y - 6) ? PAPER : X === x + o * 2 ? PAPER : abs(Z) === 3 && abs(Y - y + 1) >= 4 ? BRASS : c)); g.box(x + o, y - 6, -4, x + o * 3, y + 3, -4, shade(c, 0.75)); g.box(x + o * 3, y - 2, -1, x + o * 3, y, 1, BRASS); },
  orb(g, x, y, o, c = 0x9ad8ff) { g.ell(x, y + 1, 5, 3, 3, 3, (X, Y, Z) => (hypot(X - x + 1, Y - y - 2, Z - 6) < 1.3 ? lit(0xffffff) : lit((X * 3 + Y + Z * 2) % 5 ? c : tint(c, 0.4)))); g.disc(x, 5, 1.6, y - 3, y - 3, BRASS); },
  mug(g, x, y, o, c = 0x8a5a32) { g.disc(x, 4.5, 2.3, y - 2, y + 3, (X, Y, Z) => (Y === y - 1 || Y === y + 2 ? IRON : Y === y + 3 ? 0xfaf4e4 : (X + Z) & 1 ? c : shade(c, 0.85))); g.ell(x, y + 4, 4.5, 1.8, 0.9, 1.8, 0xfaf4e4); },
  scroll(g, x, y, o, c = 0xa83a3a) { g.box(x - 1, y - 1, -5, x + 1, y + 1, 7, (X, Y, Z) => (abs(X - x) + abs(Y - y) === 2 ? -1 : Z === 1 ? c : Z === -5 || Z === 7 ? 0xc8b890 : PAPER)); },
  flowers(g, x, y, o, c = 0xe85a7a) { g.line(x, y + 1, 0, x, y - 3, -2, 0x4a7a34, 0.7); const C = [c, 0xf4d050, 0xf8f4f0, tint(c, 0.4), 0x9a6ae0]; for (let i = 0; i < 9; i++) { const a = i * 2.4, q = i ? 2.4 : 0, fx = x + sin(a) * q, fy = y + 4 + (i % 3), fz = 3 + cos(a) * q; g.line(x, y + 1, 1, fx, fy, fz, 0x5a8a3a); g.ell(fx, fy + 0.6, fz, 1.1, 0.9, 1.1, C[i % 5]); } },
  basket(g, x, y, o, c = 0xc0303a) { const by = y - 8, bx = x + o * 3; for (let Y = by - 3; Y <= by + 2; Y++) for (let X = bx - 3; X <= bx + 3; X++) for (let Z = -3; Z <= 3; Z++) { const e = abs(X - bx) === 3 || abs(Z) === 3; if (abs(X - bx) === 3 && abs(Z) === 3) continue; if (Y === by + 2 && !e) { g.set(X, Y, Z, (X * 3 + Z * 5) % 4 ? c : 0x7aa83a); continue; } g.set(X, Y, Z, (X + Y + Z) & 1 ? 0xb08850 : 0x8e6a3c); } g.line(bx, by + 3, -3, x, y - 1, 0, 0x9a7440); g.line(bx, by + 3, 3, x, y - 1, 0, 0x9a7440); },
  salver(g, x, y, o, c = 0xd8dce4) { g.disc(x, 5, 5, y + 2, y + 2, (X, Y, Z) => (hypot(X - x, Z - 5) > 4 ? tint(c, 0.4) : c)); g.box(x + 1, y + 3, 5, x + 1, y + 6, 5, 0xe8f0f4); g.ell(x + 1, y + 7, 5, 1.2, 1.4, 1.2, 0x8a1a2a); g.ell(x - 2, y + 3.6, 6, 1.6, 1.2, 1.6, 0xf4f0e4); },
  cards(g, x, y, o, c = 0x8a2a5a) { for (let i = -1; i <= 1; i++) for (let k = 0; k <= 6; k++) for (let w = -1; w <= 1; w++) g.set(x + i * (1.6 + k * 0.34) + w, y + 1 + k - abs(i) * 1.2, 3 + i * 0.5, k === 0 || k === 6 || abs(w) === 1 ? 0xf4efe2 : k === 3 && !w ? BRASS : c); },
  spyglass(g, x, y, o, c = BRASS) { g.box(x - 1, y - 1, -4, x + 1, y + 1, 2, (X, Y, Z) => (abs(X - x) + abs(Y - y) === 2 ? -1 : Z === 2 || Z === -4 ? tint(c, 0.4) : 0x5a2a1c)); g.box(x - 1, y - 1, 3, x + 1, y + 1, 9, (X, Y, Z) => (abs(X - x) + abs(Y - y) === 2 ? -1 : Z === 9 ? 0x9ad8ff : c)); },
  joint(g, x, y, o, c = 0xb8603a) { g.box(x, y - 1, 1, x, y + 1, 1, 0xf0e8d8); g.ell(x, y, 6, 2.8, 2.6, 3.8, (X, Y, Z) => (H(X, Y, Z) < 0.2 ? tint(c, 0.25) : Z < 4 ? shade(c, 0.8) : c)); g.ell(x, y, -1, 1, 1.4, 1, 0xf0e8d8); },
  bottle(g, x, y, o, c = 0x3a7a4a) { g.disc(x, 3, 1.7, y - 4, y + 2, (X, Y) => (Y === y - 1 || Y === y ? PAPER : c)); g.box(x, y + 3, 3, x, y + 6, 3, c); g.set(x, y + 7, 3, 0xc8a070); },
  mirror(g, x, y, o, c = BRASS) { g.box(x, y - 3, 2, x, y + 2, 2, c); g.disc(x, 2, 0, y, y, c); for (let X = -3; X <= 3; X++) for (let Y = -4; Y <= 4; Y++) { const d = hypot(X / 3, Y / 4); if (d <= 1.05) g.set(x + X, y + 7 + Y, 3, d > 0.78 ? c : (X + Y) % 5 === 0 ? 0xffffff : 0xb8dcec); } },
  wrench(g, x, y, o, c = 0xb0b6c0) { g.box(x, y - 1, -4, x, y + 1, 9, c); for (const s of [-2, -1, 1, 2]) g.box(x, y + s, 9, x, y + s, 12, abs(s) === 2 ? tint(c, 0.3) : c); },
  wool(g, x, y, o, c = 0xd87a5a) { g.ell(x, y, 5, 2.8, 2.7, 2.8, (X, Y, Z) => ((X + Y * 2 + Z) % 3 === 0 ? shade(c, 0.8) : c)); for (const s of [-1, 1]) g.line(x + s * 2, y - 1, 3, x - s * 3, y + 5, 7, 0xe8dcc0); },
  brush(g, x, y, o, c = 0xe8c84a) { g.box(x, y, -5, x, y, 6, WOOD); g.ell(x, y, 8, 0.9, 1.2, 2, (X, Y, Z) => (Z > 8 ? c : 0x3a2a1a)); },
  pot(g, x, y, o, c = 0xb8643a) { g.ell(x, y - 1, 4.5, 3, 2.8, 3, (X, Y) => (Y > y ? -1 : Y === y - 1 ? tint(c, 0.4) : c)); g.disc(x, 4.5, 2.6, y + 1, y + 1, (X, Y, Z) => (hypot(X - x, Z - 4.5) > 1.6 ? shade(c, 0.8) : 0x3a2a20)); },
  dove(g, x, y, o, c = 0xf8f8fc) { g.ell(x, y + 3, 3.5, 1.8, 1.7, 2.8, c); g.ell(x, y + 5.5, 5.2, 1.3, 1.3, 1.3, c); g.set(x, y + 5, 7, 0xe8a030); for (const s of [-1, 1]) { g.set(x + s, y + 6, 6, 0x141018); g.ell(x + s * 1.6, y + 3.6, 2.4, 0.6, 1.3, 2.4, shade(c, 0.86)); } g.box(x - 1, y + 3, -1, x + 1, y + 3, 1, shade(c, 0.92)); },
  bird(g, x, y, o, c = 0x5a3a24) { HOLD.dove(g, x, y, o, c); },
};

// ------------------------------------------------------------------ the pieces: (M, r, ...how), in order of the list
export const WORN = {
  ...KIT,
  // ---- the cloth itself
  // a pattern over the clothes: stripes | bands | checks | motley | argyle | zigzag | dots | flowers | patches | weave
  pattern(M, r, kind, col, o = {}) {
    const n = o.n || 6, col2 = o.col2 ?? tint(col, 0.35), sk = M.parts.skirt?.grid, hem = sk ? low(sk) : r.Hp - 6;
    dye(M, r, o.on || [...BODY, ...(o.arms === false ? [] : SLEEVES)], (x, y, z, p) => {
      const arm = p.includes('Arm'), a = atan2(arm ? x - (p.endsWith('L') ? 1 : -1) * r.armX : x, z), u = round((a / TAU + 1) * (arm ? 6 : n * 2)), v = round(y + 60);
      if (o.below != null && y > o.below) return null;
      if (kind === 'stripes') return u & 1 ? col : null;
      if (kind === 'bands') return v % n < (o.w || 2) ? col : null;
      if (kind === 'checks') return ((x + 60) >> 1 & 1) ^ (v >> 1 & 1) ? col : null;
      if (kind === 'motley') return (x > 0) === (arm ? p[0] === 'u' : y >= r.Wt) ? col : null;
      if (kind === 'argyle') { const d = abs(((x + 60) % 6) - 3) + abs((v % 8) - 4) * 0.75; return d < 1.4 ? col : d < 3 ? null : d < 3.4 ? col2 : null; }
      if (kind === 'zigzag') return abs((v % n) - abs(((x + z + 60) % 6) - 3)) < 1 ? col : null;
      if (kind === 'dots') return H(x >> 1, y >> 1, z >> 1) < (o.k || 0.1) ? (H(x >> 1, z >> 1, 3) < 0.5 ? col : col2) : null;
      if (kind === 'patches') { const h = H((x + 60) >> 2, v >> 2, z > 0 ? 1 : 2); return h < 0.13 ? col : h < 0.24 ? col2 : h < 0.31 ? (o.col3 ?? shade(col, 0.6)) : null; }
      if (kind === 'weave') return (x + y * 2 + z + 90) % 4 === 0 ? col : null;
      if (kind === 'hem') return y <= hem + n - 1 ? (y === hem + n - 1 || y === hem ? col2 : (x + z + 60) % 4 < 2 ? col : col2) : null;
      return null;
    });
    if (kind === 'flowers') for (const p of o.on || BODY) { const g = M.parts[p]?.grid; if (!g) continue; const at = []; g.each((x, y, z, v) => { if (v !== r.skin && v !== r.skin2 && z > 0 && outer(g, x, y, z) && x % 4 === 0 && (y + (x & 4 ? 2 : 0)) % 5 === 0) at.push([x, y, z]); }); for (const [x, y, z] of at) { for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (g.has(x + dx, y + dy, z)) g.set(x + dx, y + dy, z, col); g.set(x, y, z, col2); } }
  },
  // a panel of another colour down the front of a robe or a dress, edged
  panel(M, r, col, edge = BRASS, w = 3) { dye(M, r, ['torso', 'hips', 'skirt'], (x, y, z, p) => { const W = w + (p === 'skirt' ? max(0, (r.Wt - y) * 0.09) : 0); return z > 0 && abs(x) <= W + 0.5 ? (abs(x) > W - 0.6 ? edge : (y + 60) % 7 === 0 && x === 0 ? edge : col) : null; }); },
  // a coat's lapels, turned back over a shirt, and its two rows of buttons
  lapels(M, r, col, shirt = 0xf4efe2, button = BRASS) {
    const g = M.parts.torso.grid, h = r.topRow - r.Wt;
    for (let y = round(r.Wt); y <= r.topRow; y++) { const t = (y - r.Wt) / h, w = max(0, (t - 0.45) * 7); for (let x = -5; x <= 5; x++) { const z = r.frontOf(g, x, y); if (z == null || z < 1) continue; if (abs(x) < w) g.set(x, y, z, x === 0 ? shade(shirt, 0.85) : shirt); else if (t > 0.45 && abs(x) < w + 2) g.set(x, y, z + 1, col); else if (t <= 0.5 && abs(x) === 2 && (y & 1)) g.set(x, y, z + 1, button); } }
  },
  sleeves(M, r, col, cuff) { dye(M, r, SLEEVES, (x, y) => (cuff != null && y < r.Wr + 2 ? cuff : (y & 7) === 0 ? shade(col, 0.88) : col)); },
  legs(M, r, col, stripe) { dye(M, r, ['thighL', 'thighR', 'shinL', 'shinR'], (x, y, z, p) => (y < 4 ? null : stripe != null && abs(z) <= 0 && (p.endsWith('L') ? x > r.b.legX : x < -r.b.legX) ? stripe : col)); },
  // ---- the neck and shoulders
  scarf(M, r, col, trim, size = 1) { KIT.collar(M, r, 'scarf', col, trim, size); },
  mantle(M, r, col, trim, size = 1) { KIT.collar(M, r, 'cape', col, trim, size); },
  // a shawl: over the shoulders, knotted in front, a point down the back, fringed
  shawl(M, r, col, fringe = tint(col, 0.4)) {
    KIT.collar(M, r, 'cape', col, fringe, 1.15); const g = M.parts.torso.grid;
    for (let y = round(r.topRow - 2); y >= r.Wt - 2; y--) { const w = (y - r.Wt + 3) * 0.62; for (let x = -round(w); x <= w; x++) { const z = (r.backOf(g, x, max(y, round(r.Wt))) ?? -3) - 1; g.set(x, y, z, abs(x) >= w - 1 ? fringe : (x + y) % 4 === 0 ? shade(col, 0.8) : col); } }
    const z = (r.frontOf(g, 0, round(r.topRow - 4)) ?? 3) + 1; g.ell(0, r.topRow - 4, z, 1.7, 1.3, 1, shade(col, 0.88)); for (const s of [-1, 1]) for (let k = 0; k < 6; k++) g.set(s * (1 + k * 0.3), r.topRow - 5 - k, z, k > 4 ? fringe : col);
  },
  // a poncho: a square of cloth over the shoulders to the waist, its hem in points
  poncho(M, r, col, trim, o = {}) {
    const g = M.parts.torso.grid, y1 = r.topRow + 0.5, len = o.len || 11, n = 84;
    for (let k = 0; k <= len + 3; k++) { const t = k / len, rx = 3.6 + min(1, t * 2.4) * (r.chestX - 0.4) + t * 2.2, rz = 3.2 + min(1, t * 2) * (r.b.dC - 1.4) + t * 2.4; for (let i = 0; i < n; i++) { const a = i / n * TAU, e = len - 1 + cos(a * 2) * 2.4; if (k > e) continue; const c = k > e - 1.4 ? trim : o.bands && k % 5 === 3 ? trim : o.bands && k % 5 === 1 ? tint(trim, 0.4) : H(i >> 2, k, 4) < 0.14 ? shade(col, 0.86) : col; g.set(sin(a) * rx, y1 - k, cos(a) * rz - 0.3, c); } }
  },
  // the two long bands a priest wears, from the neck to the knee, with a sign on each
  stole(M, r, col, mark = BRASS, len = 24) { for (const s of [-1, 1]) for (let k = 0; k <= len; k++) { const y = round(r.topRow - k), z = front(M, r, s * 3, y); if (z == null) continue; const g = part(M, r, y); for (const d of [2, 3, 4]) g.set(s * d, y, (front(M, r, s * d, y) ?? z) + 1, k > len - 2 ? mark : d === 3 && (k === 7 || (k > len - 9 && k < len - 4)) ? mark : d !== 3 && k === len - 6 ? mark : col); } },
  // a chain of office, or beads, or teeth on a string: down the chest, a medal at the bottom
  chain(M, r, col, medal, o = {}) { const g = M.parts.torso.grid, w = o.w || 4.4, d = o.d || 8; for (let i = 0; i <= 40; i++) { const t = i / 40 * 2 - 1, x = t * w, y = r.topRow - d * sqrt(max(0, 1 - t * t)), z = r.frontOf(g, round(x), round(y)); if (z == null) continue; if (!o.beads) g.set(x, y, z + 1, i % 3 ? col : shade(col, 0.7)); else if (i % 3 === 0) g.ell(x, y, z + 1, 0.8 * (o.big || 1), 0.8 * (o.big || 1), 0.7, Array.isArray(col) ? col[(i / 3) % col.length] : col); } if (medal != null) { const y = r.topRow - d, z = (r.frontOf(g, 0, round(y)) ?? 3) + 1; g.ell(0, y - 1, z, 1.6, 1.6, 0.8, o.beads ? medal : col); g.set(0, y - 1, z + 1, o.lit ? lit(medal) : medal); } },
  teeth(M, r, col = 0xf0e8d4, cord = STRAP) { const g = M.parts.torso.grid; for (let i = 0; i <= 30; i++) { const t = i / 30 * 2 - 1, x = t * 4.4, y = r.topRow - 6 * sqrt(max(0, 1 - t * t)), z = r.frontOf(g, round(x), round(y)); if (z == null) continue; g.set(x, y, z + 1, cord); if (i % 4 === 2) for (let k = 1; k <= 3; k++) g.set(x, y - k, z + 1, k === 3 ? shade(col, 0.8) : col); } },
  // shoulder-boards with a fringe; medals in a row on the left breast; a knot of cord from the shoulder
  epaulettes(M, r, col, fringe = tint(col, 0.3)) { for (const [n, s] of [['L', 1], ['R', -1]]) { const g = M.parts['uArm' + n].grid, x = s * (r.armX + 0.4); g.ell(x, r.Sh + 0.8, 0, r.b.upR + 1.6, 1, r.b.upR + 1.4, col); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; if (sin(a) * s < -0.35) continue; for (let k = 0; k < 3; k++) g.set(x + sin(a) * (r.b.upR + 1.7), r.Sh + 0.4 - k, cos(a) * (r.b.upR + 1.5), i & 1 ? fringe : shade(fringe, 0.78)); } } },
  medals(M, r, n = 3) { const g = M.parts.torso.grid, y = round(r.Wt + (r.topRow - r.Wt) * 0.72), R = [0xc0303a, 0x2a5ab0, 0x3a8a4a, 0xe0c050]; for (let i = 0; i < n; i++) { const x = 2 + (i % 3) * 2, Y = y - floor(i / 3) * 4, z = r.frontOf(g, x, Y); if (z == null) continue; g.box(x, Y - 1, z + 1, x, Y, z + 1, R[i % 4]); g.set(x, Y - 2, z + 1, i % 2 ? 0xe8ecf4 : 0xf0c850); } },
  cord(M, r, col) { const g = M.parts.torso.grid; for (const d of [4, 6]) for (let t = 0; t <= 1; t += 0.04) { const x = -r.chestX + 1 + t * (r.chestX - 1), y = r.topRow - 1 - sin(t * PI) * d - t * 1.5, z = r.frontOf(g, round(x), round(y)); if (z != null) g.set(x, y, z + 1, round(t * 25) % 2 ? col : tint(col, 0.35)); } },
  // ---- the back
  quiver(M, r, col, fletch = 0xc0303a) { const g = M.parts.torso.grid, z = (r.backOf(g, 0, round(r.Sh - 6)) ?? -4) - 2.4; for (let t = 0; t <= 1; t += 0.05) g.ell(3.5 - t * 6, r.Sh + 1 - t * 14, z, 1.9, 0.8, 1.7, t < 0.08 || (t > 0.5 && t < 0.58) ? tint(col, 0.3) : col); for (const [dx, dz, l] of [[0, 0, 7], [1.2, 0.8, 6], [-1.1, 0.6, 8], [0.4, -1, 6.5]]) { g.line(3.8 + dx, r.Sh + 1, z + dz, 4.6 + dx * 1.3, r.Sh + 1 + l - 2, z + dz, 0xc8a878); for (let k = 0; k < 3; k++) for (const e of [-1, 1]) g.set(4.6 + dx * 1.3 + e * 0.6, r.Sh - 1 + l + k, z + dz, k === 1 ? tint(fletch, 0.4) : fletch); } KIT.strap(M, r, STRAP, [], 'stud'); },
  pack(M, r, col, roll = 0x9a5a3a) { const g = M.parts.torso.grid, z = (r.backOf(g, 0, round(r.Sh - 6)) ?? -4) - 1, y0 = round(r.Wt - 1), y1 = round(r.Sh); g.box(-5, y0, z - 4, 5, y1 - 2, z, (x, y, Z) => (abs(x) === 5 && (Z === z - 4 || y === y0) ? -1 : y === y1 - 5 ? shade(col, 0.6) : abs(x) === 3 && Z === z - 4 ? STRAP : H(x, y, Z) < 0.12 ? shade(col, 0.85) : col)); for (let x = -7; x <= 7; x++) g.ell(x, y1, z - 2, 0.6, 2.1, 2.1, abs(x) === 7 ? tint(roll, 0.35) : abs(x) === 4 ? STRAP : x & 1 ? roll : shade(roll, 0.88)); for (const s of [-1, 1]) for (let y = y1; y >= y0 + 3; y--) { const f = r.frontOf(g, s * 4, y); if (f != null) g.set(s * 4, y, f + 1, STRAP); } },
  rope(M, r, col = 0xc8a868) { const g = M.parts.torso.grid, h = r.topRow - r.Wt; for (let k = -1; k <= h + 1; k += 0.4) for (const d of [0, 1, 2, 3]) for (const s of [1, -1]) { const x = -5 + k / h * 9 + d - 1, y = r.Wt + k, z = s > 0 ? r.frontOf(g, round(x), round(y)) : r.backOf(g, round(x), round(y)); if (z != null) g.set(x, y, z + s * (g.get(round(x), round(y), z) === col ? 0 : 1), (round(k * 2) + d) % 3 ? col : shade(col, 0.72)); } },
  net(M, r, col = 0x9ab0a0) { dye(M, r, ['torso', 'hips'], (x, y, z) => (y > r.Wt - 6 && x + (y - r.Wt) * 0.7 > 0 && ((x + y + 60) % 4 === 0 || (x - y + 90) % 4 === 0) ? col : null)); },
  bigsack(M, r, col, x = 0) { const g = M.parts.torso.grid, z = (r.backOf(g, 0, round(r.Sh - 6)) ?? -4) - 4; g.ell(x, r.Sh - 7, z, 6.6, 8, 5, (X, Y, Z) => (H(X >> 1, Y >> 1, Z >> 1) < 0.14 ? shade(col, 0.84) : col)); g.ell(x, r.Sh + 1.6, z + 1, 2, 1.6, 2, shade(col, 0.72)); g.ell(x, r.Sh + 3.4, z + 1, 2.8, 1.2, 2.6, col); },
  // ---- the waist
  hang(M, r, kind, x, col) { const g = M.parts.hips.grid, y = round(r.Wt - 1), z = (front(M, r, x, y - 3) ?? round(r.b.dW + 2)) + 1; HANG[kind](g, x, y, max(z, round(r.b.dW + 1)), col); },
  tray(M, r, col, goods) { const g = M.parts.torso.grid, y = round(r.Wt + 1), z0 = round(r.b.dC + 2); g.box(-8, y, z0, 8, y + 1, z0 + 7, (x, Y, z) => (abs(x) === 8 || z === z0 || z === z0 + 7 ? (Y === y + 1 ? tint(col, 0.25) : col) : Y === y ? shade(col, 0.7) : -1)); for (let x = -7; x <= 7; x++) for (let z = z0 + 1; z < z0 + 7; z++) { const h = H(x, z, 9); if (h < 0.8) { const c = goods[floor(H(z, x, 4) * goods.length)]; g.set(x, y + 1, z, c); if (h < 0.5) g.set(x, y + 2, z, tint(c, 0.12)); if (h < 0.2) g.set(x, y + 3, z, c); } } for (const s of [-1, 1]) for (let t = 0; t <= 1; t += 0.05) g.set(s * (3 + t * 5), r.topRow - t * (r.topRow - y - 1), z0 - 2 + t * 2, STRAP); },
  apron(M, r, col, bib = true, o = {}) { const y0 = r.Hp - (o.len ?? 9); for (let y = round(y0); y <= r.Wt + (bib ? (r.topRow - r.Wt) * 0.66 : 0); y++) for (let x = -6; x <= 6; x++) { if (y > r.Wt && abs(x) > 4) continue; const g = part(M, r, y); let z = front(M, r, x, y); if (y < r.Hp - 5 && !M.parts.skirt) z = front(M, r, 0, round(r.Hp - 4)); if (z == null || z < 0) continue; g.set(x, y, z + 1, y === round(y0) ? shade(col, 0.8) : y === round(r.Wt - 1) ? shade(col, 0.6) : o.pocket != null && y > r.Hp - 5 && y < r.Hp && abs(x) < 4 ? (y === round(r.Hp - 1) ? shade(col, 0.55) : tint(col, 0.12)) : o.stain != null && H(x >> 1, y >> 1, 7) < 0.16 ? o.stain : col); } },
  // ---- the head
  feather(M, r, col, side = 1, tip) { KIT.plume(M, r, col, 9, { side, y: r.B + 11, z: 1, tip: tip ?? shade(col, 0.6) }); },
  flowers(M, r, cols, leaf = 0x5a8a3a) { const hd = M.parts.head.grid, y = r.B + r.HR - 3, rx = r.W + 1.4, rz = (r.FZ - r.Z0) / 2 + 1.8, n = 13; ringOf(hd, y, 0, r.hcz, rx, rz, (i) => (i % 3 ? leaf : shade(leaf, 0.75)), 72); for (let i = 0; i < n; i++) { const a = i / n * TAU, x = sin(a) * rx, z = r.hcz + cos(a) * rz, c = cols[i % cols.length]; hd.ell(x * 1.06, y + 0.8, z * 1.04, 1.2, 1.1, 1.2, c); hd.set(x * 1.18, y + 1, r.hcz + (z - r.hcz) * 1.18, c === 0xf4d050 ? 0x8a5a2a : 0xf4d050); } },
  moss(M, r, col, bloom = 0xf4f0c0) { const hd = M.parts.head.grid, up = []; hd.each((x, y, z, v) => { if (v !== r.hairC && v !== r.hairD || !outer(hd, x, y, z)) return; const h = H(x, y, z); if (h < 0.4) up.push([x, y, z, h < 0.05 ? bloom : h < 0.2 ? tint(col, 0.25) : shade(col, 0.75)]); }); for (const q of up) hd.set(...q); for (let i = 0; i < 7; i++) { const a = i * 1.9, x = sin(a) * (r.W - 1), z = r.hcz + cos(a) * 4; for (let k = 0; k < 3; k++) hd.set(x, top(r) + k, z, k === 2 ? bloom : shade(col, 0.8)); } },
  goggles(M, r, band, rim, lens, down = false) { const hd = M.parts.head.grid, y = r.B + (down ? 7 : 12), z = r.FZ + (down ? 1 : 2); ringOf(hd, y, 0, r.hcz, r.W + 1.2, (r.FZ - r.Z0) / 2 + 1.6, (i, a) => (cos(a) > 0.8 && !down ? band : shade(band, 0.9)), 72); for (const s of [1, -1]) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const d = hypot(i, j); if (d > 2.4) continue; hd.set(s * 3 + i, y + j, z, d > 1.5 ? rim : lens); if (d <= 1.5) hd.set(s * 3 + i, y + j, z + 1, i === -1 && j === 1 ? tint(lens, 0.7) : lens); else hd.set(s * 3 + i, y + j, z + 1, rim); } },
  eyepatch(M, r, col = 0x16141a, side = 1) { const hd = M.parts.head.grid; for (let x = 1; x <= 5; x++) for (let y = 4; y <= 8; y++) if (abs(x - 3) + abs(y - 6) < 4) hd.set(side * x, r.B + y, r.FZ + 1, col); for (let t = 0; t <= 1; t += 0.02) { const a = t * TAU; hd.set(sin(a) * (r.W + 0.7), r.B + 9 + sin(a) * side * -2.4, r.hcz + cos(a) * ((r.FZ - r.Z0) / 2 + 1), col); } },
  monocle(M, r, col = BRASS, side = 1) { const hd = M.parts.head.grid; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; hd.set(side * 3 + cos(a) * 2, r.B + 6.5 + sin(a) * 2, r.FZ + 1, col); } hd.set(side * 3, r.B + 7, r.FZ + 1, 0xd8f0f8); for (let k = 0; k < 6; k++) hd.set(side * (5 + (k > 2 ? 1 : 0)), r.B + 4 - k, r.FZ, k & 1 ? col : shade(col, 0.7)); },
  // a turban, wound, a jewel and a feather at the front
  turban(M, r, col, jewel, plume) { const hd = M.parts.head.grid, y0 = r.B + 10, cz = r.hcz; KIT.clearHair(M, r, y0); for (let k = 0; k <= 8; k++) { const q = sqrt(max(0, 1 - ((k - 3) / 7) ** 2)); hd.disc(0, cz, (r.W + 2.2) * q, y0 + k, y0 + k, (x, y, z) => (abs(((x * 0.6 + k * 1.5 + z * 0.3 + 60) % 4) - 2) < 0.6 ? shade(col, 0.76) : col)); } if (jewel != null) { hd.box(-1, y0 + 3, round(cz + r.W + 2), 1, y0 + 5, round(cz + r.W + 2), BRASS); hd.set(0, y0 + 4, round(cz + r.W + 3), lit(jewel)); } if (plume != null) for (let k = 0; k < 9; k++) { hd.set(sin(k * 0.3), y0 + 6 + k, cz + r.W + 1 - k * 0.5, plume); if (k > 2) for (const s of [-1, 1]) hd.set(s + sin(k * 0.3), y0 + 5.5 + k, cz + r.W + 1 - k * 0.5, tint(plume, 0.3)); } },
  // a tall mitre, split at the top
  mitre(M, r, col, trim) { const hd = M.parts.head.grid, y0 = r.B + 11, cz = r.hcz; KIT.clearHair(M, r, y0); for (let k = 0; k <= 15; k++) for (const s of [1, -1]) { const w = k < 5 ? r.W + 0.8 : (r.W + 0.8) * (1 - (k - 5) / 11.5); for (let x = -round(w); x <= w; x++) { const z = cz + s * (sqrt(max(0, 1 - (x / (r.W + 1.4)) ** 2)) * (r.W + 0.4) - k * 0.18); hd.set(x, y0 + k, z, k < 2 || abs(x) >= w - 1 || x === 0 ? trim : col); if (k < 6) hd.set(x, y0 + k, z - s, col); } } for (const s of [-1, 1]) for (let k = 0; k < 14; k++) for (const d of [2, 3]) hd.set(s * d, y0 - k, r.Z0 - 2 - (k > 6 ? 1 : 0), k > 11 ? trim : col); },
  // a veil: down the back from a band; or (face) over the mouth
  veil(M, r, col, band = BRASS, face = false) { const hd = M.parts.head.grid, rx = r.W + 1.8, rz = (r.FZ - r.Z0) / 2 + 2; for (let k = -3; k <= r.HR + 3; k++) for (let i = 0; i < 48; i++) { const a = PI + (i / 47 - 0.5) * PI * 1.15, t = (r.HR - k) / r.HR; hd.set(sin(a) * (rx + max(0, t) * 0.8), r.B + min(k, r.HR), r.hcz + cos(a) * (rz + max(0, t) * 1.6), k < -1 ? band : (i + k) % 6 === 0 ? tint(col, 0.35) : col); } hd.ell(0, top(r) - 0.5, r.hcz - 0.6, rx - 0.2, 2.2, rz, (x, y) => (y < top(r) - 1 ? -1 : col)); ringOf(hd, r.B + 12, 0, r.hcz, r.W + 1.2, rz - 0.4, (i, a) => (cos(a) > 0 ? (i % 4 ? band : tint(band, 0.5)) : null), 72); if (face) for (let x = -r.W + 1; x < r.W; x++) for (let y = -2; y <= 4; y++) if (y > -1 || abs(x) < 4) hd.set(x, r.B + y, r.FZ + 1 - (abs(x) > r.W - 2 ? 1 : 0), y === 4 ? band : (x + y) & 1 ? col : tint(col, 0.2)); },
  // a scholar's flat board, its tassel over the left side
  mortarboard(M, r, col, tassel = BRASS) { const hd = M.parts.head.grid, y0 = top(r) + 1, cz = r.hcz; KIT.clearHair(M, r, y0 + 1); ringOf(hd, y0 - 2, 0, cz, r.W + 0.8, r.W + 0.8, () => col, 72); ringOf(hd, y0 - 1, 0, cz, r.W + 0.8, r.W + 0.8, () => shade(col, 0.8), 72); const q = r.W + 4; for (let x = -q; x <= q; x++) for (let z = -q; z <= q; z++) if (abs(x) + abs(z) <= q * 1.35) hd.set(x, y0, cz + z, abs(x) + abs(z) > q * 1.35 - 1.5 ? tint(col, 0.35) : col); hd.set(0, y0 + 1, cz, tassel); for (let k = 0; k <= q; k++) hd.set(k, y0 + 1, cz, tassel); for (let k = 0; k <= 8; k++) hd.set(q + 1, y0 + 1 - k, cz, k > 4 ? tint(tassel, 0.3) : tassel); hd.set(q + 1, y0 - 7, cz + 1, tassel); hd.set(q + 1, y0 - 7, cz - 1, tassel); },
  // stars, or motes of light, worked into the cloth of the parts named
  stars(M, r, on, col, k = 0.02) { KIT.sparkle(M, on, r, col, k); },
  // a key to wind somebody up by, big as a horseshoe, standing out of the middle of the back
  windkey(M, r, col = BRASS) {
    const g = M.parts.torso.grid, y = round(r.Wt + (r.topRow - r.Wt) * 0.55), z = (r.backOf(g, 0, y) ?? -4) - 1;
    g.box(-1, y - 1, z - 5, 1, y + 1, z, (X, Y) => (abs(X) + abs(Y - y) === 2 ? -1 : shade(col, 0.8))); g.box(-2, y - 2, z, 2, y + 2, z, shade(col, 0.7));
    for (const s of [-1, 1]) for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; for (const q of [2.4, 3.3]) for (const d of [0, 1]) g.set(s * 4 + cos(a) * q, y + sin(a) * q, z - 5 - d, i % 10 < 3 ? tint(col, 0.4) : col); }
    g.box(-1, y, z - 6, 1, y, z - 5, col);
  },
  // a light in the chest, ringed with metal
  core(M, r, col, size = 2, ring = BRASS) { OPS.core(M, r, [col, size, ring]); },
  bow(M, r, col, y = 10) { const hd = M.parts.head.grid, z = r.Z0 - 3; for (const s of [-1, 1]) { hd.ell(s * 3.4, r.B + y, z, 2.8, 2.1, 1, (X, Y) => (abs(X) < 2 ? shade(col, 0.75) : col)); for (let k = 0; k < 8; k++) for (const d of [0, 1]) hd.set(s * (1 + k * 0.4) + d * s, r.B + y - 2 - k, z, k > 6 ? tint(col, 0.35) : col); } hd.ell(0, r.B + y, z - 0.6, 1.1, 1.2, 1, shade(col, 0.82)); },
  bandana(M, r, col) { const hd = M.parts.head.grid; KIT.clearHair(M, r, r.B + 12); KIT.bowl(M, r, col, { brow: 11, rim: shade(col, 0.8) }); const z = r.Z0 - 2; hd.ell(0, r.B + 10, z - 0.6, 1.4, 1.1, 1, shade(col, 0.8)); for (const s of [-1, 1]) for (let k = 0; k < 7; k++) hd.set(s * (0.6 + k * 0.4), r.B + 9 - k, z - 1 - k * 0.3, col); hd.paint((x, y, zz, v) => v === col && y > r.B + 11 && H(x >> 1, y >> 1, zz >> 1) < 0.12, 0xf4efe2); },
  earmuffs(M, r, col) { const hd = M.parts.head.grid; for (const s of [-1, 1]) hd.ell(s * (r.W + 1.4), r.B + 6, r.hcz, 1.8, 2.8, 2.6, (x, y, z) => (H(x, y, z) < 0.3 ? tint(col, 0.3) : col)); for (let i = 0; i <= 30; i++) { const a = (i / 30 - 0.5) * PI; hd.set(sin(a) * (r.W + 1.6), r.B + 7 + cos(a) * (r.HR - 5), r.hcz, shade(col, 0.6)); } },
  pipe(M, r) { const hd = M.parts.head.grid, B = r.B; hd.line(2, B + 2, r.FZ + 1, 3, B, r.FZ + 5, 0x3a2418); hd.ell(3, B + 0.6, r.FZ + 6, 1.2, 1.6, 1.2, (x, y) => (y > B + 1 ? lit(0xff8a3a) : 0x6a3a20)); },
  // ---- the hands
  // (what hangs below the fist, a lantern or a basket, is held clear of a wide skirt or a coat)
  hold(M, r, kind, side = -1, col) {
    const g = M.parts['fArm' + (side > 0 ? 'L' : 'R')].grid, y = round(r.Wr - 2); let x = side * r.armX;
    if (kind === 'lantern' || kind === 'basket') {
      let far = 0; for (const n of ['hips', 'skirt']) M.parts[n]?.grid.each((X, Y, Z) => { if (Y <= y - 3 && Y >= y - 10 && abs(Z) < 4 && X * side > far) far = X * side; });
      const out = far + (kind === 'lantern' ? 3 : 1); if (out > r.armX) { g.line(x, y, 0, side * out, y - 2, 0, IRON); x = side * out; }
    }
    HOLD[kind](g, x, y, side, col);
  },
  rings(M, r, col = 0xf0c850, n = 2) { for (const [k, s] of [['L', 1], ['R', -1]]) { const g = M.parts['fArm' + k].grid; for (let q = 0; q < n; q++) ringOf(g, r.Wr + 1 + q * 2, s * r.armX, 0, r.b.foR + 1, r.b.foR + 1, (i) => (i % 5 ? col : tint(col, 0.5)), 24); } },
  bandage(M, r, on = ['fArmL', 'fArmR'], col = 0xe8e0cc) { for (const n of on) { const g = M.parts[n]?.grid; if (!g) continue; const up = []; g.each((x, y, z) => { if (outer(g, x, y, z) && (y + x * 0.4 + 60) % 5 < 3.2 && (n !== 'head' || y > r.B + 8 || (y > r.B + 4 && x > 0))) up.push([x, y, z]); }); for (const [x, y, z] of up) g.set(x, y, z, (y & 1) ? col : shade(col, 0.88)); } },
  // ---- anything of the evolved bodies' (render/evolve.js): horns, crowns, halos, mantles, lights
  op(M, r, op, ...a) { OPS[op](M, r, a, { helm: 'none' }, this?.extras || []); },
};
export const WORN_PIECES = Object.keys(WORN), HANG_KINDS = Object.keys(HANG), HOLD_KINDS = Object.keys(HOLD);
export function wearOwn(M, r, sp, extras) { for (const [piece, ...how] of sp.worn) WORN[piece].call({ extras }, M, r, ...how); }
