// Small-voxel props: furniture and clutter drawn inside their 1 m block at 1/16 m voxels, so a barrel has staves
// and hoops, a bookshelf holds books, a bed has a pillow and a blanket, a lantern has a cage and a flame. Each prop
// is meshed once per shape (face-culled, corner ambient occlusion, flat faces of one colour merged into rectangles)
// and the chunk mesher copies those faces into the chunk with the cell's light, so props are lit like the world
// round them, darken indoors and at night, and glow where they burn. Many shapes depend on the neighbours: a prop
// turns its back to the wall, a chair faces its table, a bed joins head to foot, fences and tables join up, a
// lantern hangs from a ceiling, stands on a floor or juts from a wall. No three.js here (the mesher runs in Node).
import { B, BLOCKS } from '../data/blocks.js';
import { STAIR, SIDE, DIRS as WAYS, isStone, railed, overEdge } from './stairs.js';

const N = 16, GLOW = 0x1000000;
const glow = (c) => (c & 0xffffff) | GLOW;
const h3 = (x, y, z, s = 0) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647 + s * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const ch = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const rgb = (r, g, b) => { const f = (v) => Math.max(0, Math.min(255, Math.round(v))); return (f(r) << 16) | (f(g) << 8) | f(b); };
const shade = (c, k) => { const [r, g, b] = ch(c); return rgb(r * k, g * k, b * k); };

// ------------------------------------------------------------------------------------------ a tiny voxel grid
class G {
  constructor() { this.m = new Map(); }
  static k(x, y, z) { return (x + 8) * 4096 + (y + 8) * 64 + (z + 8); }
  set(x, y, z, c) { x = Math.round(x); y = Math.round(y); z = Math.round(z); if (x < 0 || y < 0 || z < 0 || x >= N || y >= N || z >= N) return this; if (c == null || c < 0) this.m.delete(G.k(x, y, z)); else this.m.set(G.k(x, y, z), c); return this; }
  get(x, y, z) { const v = this.m.get(G.k(x, y, z)); return v === undefined ? -1 : v; }
  has(x, y, z) { return this.m.has(G.k(x, y, z)); }
  box(x0, y0, z0, x1, y1, z1, c) { for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) this.set(x, y, z, typeof c === 'function' ? c(x, y, z) : c); return this; }
  ell(cx, cy, cz, rx, ry, rz, c) {
    for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) for (let z = Math.floor(cz - rz - 1); z <= Math.ceil(cz + rz + 1); z++) {
      if (((x - cx) / (rx + 0.5)) ** 2 + ((y - cy) / (ry + 0.5)) ** 2 + ((z - cz) / (rz + 0.5)) ** 2 <= 1) this.set(x, y, z, typeof c === 'function' ? c(x, y, z) : c);
    }
    return this;
  }
  disc(cx, cz, r, y0, y1, c) { for (let y = y0; y <= y1; y++) for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) for (let z = Math.floor(cz - r - 1); z <= Math.ceil(cz + r + 1); z++) if ((x - cx) ** 2 + (z - cz) ** 2 <= (r + 0.3) ** 2) this.set(x, y, z, typeof c === 'function' ? c(x, y, z) : c); return this; }
  line(x0, y0, z0, x1, y1, z1, c, r = 0) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)) * 2));
    for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, z = z0 + (z1 - z0) * t; if (r) this.ell(x, y, z, r, r, r, c); else this.set(x, y, z, typeof c === 'function' ? c(Math.round(x), Math.round(y), Math.round(z)) : c); }
    return this;
  }
  each(fn) { for (const [k, v] of this.m) fn(Math.floor(k / 4096) - 8, (Math.floor(k / 64) % 64) - 8, (k % 64) - 8, v); }
  // turned about the vertical axis so the model's front (+z) faces direction r: 0 +z, 1 +x, 2 -z, 3 -x
  turned(r) {
    if (!r) return this;
    const o = new G();
    this.each((x, y, z, v) => { const [a, b] = r === 1 ? [z, N - 1 - x] : r === 2 ? [N - 1 - x, N - 1 - z] : [N - 1 - z, x]; o.m.set(G.k(a, y, b), v); });
    return o;
  }
}

// ------------------------------------------------------------------------------------------ palette
const WOOD = 0x8f6a43, WOOD_D = 0x6a4b2e, WOOD_L = 0xab8456, DARKWOOD = 0x4e3a28, DARKWOOD_L = 0x664c34, PINE = 0xa88456, PINE_D = 0x86683f;
const IRON = 0x4c4c54, IRON_L = 0x74747e, IRON_D = 0x2e2e34, GOLD = 0xd4a82a, GOLD_D = 0x9c7a1c;
const STONE = 0x85858a, STONE_D = 0x66666c, STONE_L = 0xa2a2a8, MOSS = 0x5d7a3e, MARBLE = 0xd6d2cc, MARBLE_D = 0xb6b2ac;
const LINEN = 0xe2dccc, LINEN_D = 0xc4bca8, RED = 0xa8302e, RED_D = 0x84221f, PAPER = 0xe8dcc0, PAPER_D = 0xc8b898, INK = 0x3a3028;
const BONE = 0xddd6c3, BONE_D = 0xb2aa94, SOCKET = 0x2a2420, LEAF = 0x4f7e34, LEAF_D = 0x39602a, LEAF_L = 0x6e9e42, BERRY = 0xb02a3a;
const BARK = 0x5a4029, BARK_D = 0x45301e, RING = 0xb08a5a, RING_D = 0x8e6a42, BURLAP = 0xb8a070, BURLAP_D = 0x9a845a, CLAY = 0xb0603a, CLAY_D = 0x8a4628, CLAY_L = 0xc8784c;
const FLAME = 0xffc060, FLAME_HOT = 0xfff0b0, EMBER = 0xff5a1a, PANE = 0xffd27a, SOIL = 0x6b5236, CORK = 0x9a7448, CORK_D = 0x80603a;
const BOOKS = [0x8a2a2a, 0x2a4a7a, 0x3a6a3a, 0x6a4a2a, 0x7a2a5a, 0x9a7a2a, 0x2a2a2a, 0x5a3a6a];

// ------------------------------------------------------------------------------------------ the models
// ctx: { v: variant 0..2, mask: neighbours of the same kind (1 +x, 2 -x, 4 +z, 8 -z), role, mount, below, above }

function barrel(g, { v }) {
  const st = v === 1 ? DARKWOOD_L : WOOD, sd = v === 1 ? DARKWOOD : WOOD_D;
  for (let y = 0; y <= 14; y++) {
    // the bulge in three steps (so the staves run straight between the hoops and merge into long faces)
    const r = y <= 2 || y >= 12 ? 6.1 : y <= 4 || y >= 10 ? 6.8 : 7.3, hoop = y === 1 || y === 2 || y === 12 || y === 13;
    for (let x = 0; x < N; x++) for (let z = 0; z < N; z++) {
      const d = Math.hypot(x - 7.5, z - 7.5); if (d > r) continue;
      const rim = d > r - 1.3;
      if (y === 14 && !rim) continue; // the lid sits a voxel down inside the staves
      if (!rim) { g.set(x, y, z, y === 13 ? (x % 4 === 0 ? sd : st) : sd); continue; }
      const sector = Math.floor(((Math.atan2(z - 7.5, x - 7.5) + Math.PI) / (Math.PI * 2)) * 14);
      g.set(x, y, z, hoop ? (y === 2 || y === 13 ? IRON_L : IRON) : sector % 2 ? st : sd);
    }
  }
  g.set(7, 7, 15, IRON_D); g.set(8, 7, 15, IRON_D); // the bung
}

function crate(g, { v }) {
  const w = v === 1 ? WOOD : PINE, wd = v === 1 ? WOOD_D : PINE_D, fr = v === 1 ? DARKWOOD : WOOD_D;
  g.box(1, 1, 1, 14, 14, 14, (x, y, z) => (y % 4 === 0 || (y === 14 && x % 4 === 0) ? wd : w));
  // the frame along every edge, standing proud of the boards
  const e = (a) => a <= 1 || a >= 14;
  for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) for (let z = 0; z < N; z++) {
    const n = (e(x) ? 1 : 0) + (e(y) ? 1 : 0) + (e(z) ? 1 : 0);
    if (n >= 2 && (x === 0 || x === 15 || y === 0 || y === 15 || z === 0 || z === 15)) g.set(x, y, z, fr);
  }
  // a diagonal brace across each side, let into the boards
  for (let i = 2; i <= 13; i++) { g.set(i, i, 1, fr); g.set(i, i, 14, fr); g.set(1, i, 15 - i, fr); g.set(14, i, 15 - i, fr); }
  g.set(2, 2, 1, IRON); g.set(13, 13, 1, IRON); g.set(2, 2, 14, IRON); g.set(13, 13, 14, IRON);
}

function chest(g) {
  g.box(1, 0, 3, 14, 8, 13, (x, y) => (y === 0 ? WOOD_D : y % 3 === 0 ? WOOD_D : WOOD));
  for (let z = 3; z <= 13; z++) { const top = z === 3 || z === 13 ? 10 : z === 4 || z === 12 ? 11 : 12; g.box(1, 9, z, 14, top, z, (x, y) => (y === top ? WOOD_L : WOOD)); }
  // iron bands round body and lid, corner brackets, a gold lock
  for (const bx of [3, 12]) for (let y = 0; y <= 12; y++) for (let z = 2; z <= 14; z++) { const s = g.get(bx, y, z); if (s >= 0 && (!g.has(bx, y, z + 1) || !g.has(bx, y, z - 1) || !g.has(bx, y + 1, z))) g.set(bx, y, z, IRON); }
  for (const [x, z] of [[1, 13], [14, 13], [1, 3], [14, 3]]) g.box(x, 0, z, x, 2, z, IRON_D);
  g.box(7, 6, 14, 8, 9, 14, GOLD); g.set(7, 7, 14, IRON_D); g.set(8, 7, 14, GOLD_D);
}

function bed(g, { role }) {
  const frame = DARKWOOD, frameL = DARKWOOD_L, blanket = RED, blanketD = RED_D;
  if (role !== 'foot') {
    // the head end: a headboard with posts, a pillow, the blanket turned down
    g.box(0, 0, 0, 1, 13, 1, frameL); g.box(14, 0, 0, 15, 13, 1, frameL); g.box(2, 4, 0, 13, 12, 1, (x, y) => (y === 12 || y === 4 ? frameL : x % 3 === 0 ? shade(frame, 0.85) : frame));
    g.box(0, 0, 14, 1, 3, 15, frame); g.box(14, 0, 14, 15, 3, 15, frame);
    g.box(1, 3, 2, 14, 4, 15, frame);
    g.box(1, 5, 2, 14, 6, 15, LINEN_D);
    g.box(3, 7, 2, 12, 9, 5, (x, y) => (y === 9 ? LINEN : x === 3 || x === 12 ? LINEN_D : LINEN));
    g.box(1, 7, 8, 14, 7, 15, blanket); g.box(1, 7, 6, 14, 7, 7, LINEN); // the sheet folded over the blanket
    for (let z = 8; z <= 15; z++) { g.set(0, 6, z, blanketD); g.set(15, 6, z, blanketD); g.set(0, 5, z, blanketD); g.set(15, 5, z, blanketD); }
    if (role === 'single') { g.box(0, 0, 14, 15, 9, 15, frame); g.box(1, 7, 8, 14, 7, 13, blanket); }
  } else {
    // the foot end: the blanket over the feet, a footboard
    g.box(0, 0, 0, 1, 3, 1, frame); g.box(14, 0, 0, 15, 3, 1, frame);
    g.box(1, 3, 0, 14, 4, 13, frame);
    g.box(1, 5, 0, 14, 6, 13, LINEN_D);
    g.box(1, 7, 0, 14, 8, 12, (x, y, z) => (y === 8 && (z + x) % 5 === 0 ? blanketD : blanket));
    for (let z = 0; z <= 12; z++) for (let y = 4; y <= 6; y++) { g.set(0, y, z, blanketD); g.set(15, y, z, blanketD); }
    g.box(0, 0, 14, 15, 9, 15, (x, y) => (x <= 1 || x >= 14 || y === 9 ? frameL : frame));
  }
}

function bookshelf(g, { v, above }) {
  const fr = DARKWOOD, frL = DARKWOOD_L;
  g.box(0, 0, 0, 1, 15, 15, fr); g.box(14, 0, 0, 15, 15, 15, fr); g.box(2, 0, 0, 13, 15, 1, shade(fr, 0.8));
  g.box(2, 0, 2, 13, 1, 15, frL); g.box(2, 7, 2, 13, 8, 15, frL);
  if (!above) g.box(0, 14, 0, 15, 15, 15, frL);
  for (const [y0, h] of [[2, 4], [9, 4]]) {
    let x = 2;
    while (x <= 13) {
      const r = h3(x, y0, v, 5), wdt = r < 0.7 ? 1 : 2, hgt = h - (r < 0.3 ? 1 : 0) + (r > 0.85 ? 0 : 0);
      if (r > 0.92) { x += 1; continue; } // a gap
      const col = BOOKS[Math.floor(h3(x, y0, v, 9) * BOOKS.length)], dep = 9 + Math.floor(h3(x, y0, v, 4) * 3);
      for (let i = 0; i < wdt && x + i <= 13; i++) g.box(x + i, y0, 3, x + i, y0 + hgt - 1, 2 + dep, (xx, yy) => (yy === y0 + hgt - 2 && i === 0 ? GOLD_D : col));
      x += wdt;
    }
  }
}

function lantern(g, { mount }) {
  // a caged lantern: dark iron frame, warm panes, a flame inside; on the floor, hanging on a chain, on a bracket,
  // or on top of an iron post
  const cx = 7.5, cz = mount === 'wall' ? 9.5 : 7.5, y0 = mount === 'hang' ? 4 : mount === 'wall' ? 3 : mount === 'post' ? 4 : 0;
  const zc = Math.round(cz - 0.5);
  if (mount === 'post') { g.box(7, 0, 7, 8, 2, 8, IRON_D); g.box(6, 3, 6, 9, 3, 9, IRON); }
  g.box(6, y0, zc - 1, 9, y0, zc + 2, IRON_D);
  for (const [x, z] of [[6, zc - 1], [9, zc - 1], [6, zc + 2], [9, zc + 2]]) g.box(x, y0 + 1, z, x, y0 + 6, z, IRON);
  g.box(7, y0 + 1, zc - 1, 8, y0 + 6, zc - 1, glow(PANE)); g.box(7, y0 + 1, zc + 2, 8, y0 + 6, zc + 2, glow(PANE));
  g.box(6, y0 + 1, zc, 6, y0 + 6, zc + 1, glow(PANE)); g.box(9, y0 + 1, zc, 9, y0 + 6, zc + 1, glow(PANE));
  g.box(7, y0 + 2, zc, 8, y0 + 4, zc + 1, glow(FLAME_HOT));
  g.box(6, y0 + 7, zc - 1, 9, y0 + 7, zc + 2, IRON_D); g.box(7, y0 + 8, zc, 8, y0 + 8, zc + 1, IRON);
  g.set(7, y0 + 9, zc, IRON_L); g.set(8, y0 + 9, zc + 1, IRON_L);
  if (mount === 'hang') for (let y = y0 + 10; y < N; y++) g.set(y % 2 ? 7 : 8, y, zc + (y % 2), IRON_D);
  if (mount === 'wall') { g.box(7, 13, 0, 8, 13, zc + 1, IRON_D); g.box(7, 12, 0, 8, 14, 1, IRON); for (let y = 10; y <= 12; y++) g.set(7, y, zc, IRON_D); }
  void cx;
}

function anvil(g) {
  // a squat block of oak under a horned iron anvil
  g.box(4, 0, 4, 11, 5, 11, (x, y, z) => (y === 5 ? RING : (x + z) % 3 === 0 ? BARK_D : BARK));
  g.box(6, 6, 6, 9, 8, 9, IRON_D);
  g.box(3, 9, 5, 12, 11, 10, (x, y) => (y === 11 ? IRON_L : IRON));
  g.box(1, 10, 6, 2, 11, 9, IRON); g.box(0, 11, 7, 0, 11, 8, IRON);
  for (let i = 0; i < 3; i++) g.box(13 + i, 10 + (i > 1 ? 1 : 0), 6 + i, 13 + i, 11, 9 - i, i === 2 ? IRON_L : IRON);
  g.set(10, 12, 7, IRON_D); g.set(11, 12, 7, IRON_D); // a pair of tongs left on it
}

function campfire(g, { v }) {
  for (let a = 0; a < 10; a++) {
    const t = (a / 10) * Math.PI * 2, x = 7.5 + Math.cos(t) * 5.6, z = 7.5 + Math.sin(t) * 5.6;
    g.ell(x, 0.5, z, 1, 0.8, 1, (xx, yy, zz) => (h3(xx, yy, zz, a) < 0.3 ? STONE_D : yy > 0 ? STONE_L : STONE));
  }
  for (let k = 0; k < 4; k++) { const t = (k / 4) * Math.PI * 2 + 0.4 + v, x = 7.5 + Math.cos(t) * 4.8, z = 7.5 + Math.sin(t) * 4.8; g.line(x, 1, z, 7.5 + Math.cos(t) * 1.2, 5, 7.5 + Math.sin(t) * 1.2, (xx, yy) => (yy <= 1 ? RING : BARK), 0.6); }
  g.ell(7.5, 1, 7.5, 2.2, 0.6, 2.2, glow(EMBER));
  for (let y = 2; y <= 9; y++) { const r = Math.max(0, 2.6 - (y - 2) * 0.36); for (let x = 5; x <= 10; x++) for (let z = 5; z <= 10; z++) { const d = Math.hypot(x - 7.5, z - 7.5); if (d < r && h3(x, y, z, 3) < 0.8 - y * 0.05) g.set(x, y, z, glow(d < r - 1 ? FLAME_HOT : y > 6 ? EMBER : FLAME)); } }
}

function alchemy(g) {
  g.box(0, 8, 1, 15, 9, 14, (x, y) => (y === 9 ? (x % 5 === 0 ? WOOD_D : WOOD_L) : WOOD));
  for (const [x, z] of [[1, 2], [13, 2], [1, 12], [13, 12]]) g.box(x, 0, z, x + 1, 7, z + 1, WOOD_D);
  g.box(1, 2, 2, 14, 2, 13, WOOD_D);
  g.ell(4, 2 + 2.5, 7, 1.6, 1.6, 1.6, CLAY); g.ell(10, 4.4, 8, 1.4, 1.8, 1.4, CLAY_D); // jars on the shelf below
  // a round flask of green, a tall vial of blue, a mortar, an open book
  g.ell(3.5, 12, 4.5, 1.6, 1.6, 1.6, glow(0x5ae07a)); g.box(3, 14, 4, 4, 15, 5, 0xc8e0e0);
  g.box(8, 10, 3, 8, 14, 3, glow(0x5a8aff)); g.set(8, 15, 3, 0xc8e0e0);
  g.disc(11.5, 5.5, 1.6, 10, 11, STONE); g.box(11, 12, 5, 11, 13, 5, WOOD_L);
  g.box(5, 10, 9, 12, 10, 13, (x) => (x === 8 || x === 9 ? PAPER_D : PAPER)); for (let x = 5; x <= 12; x++) if (x !== 8 && x !== 9 && x % 2) g.set(x, 10, 11, INK);
}

function board(g, { above, below }) {
  // a notice board on the wall, pinned with papers
  g.box(1, 0, 0, 14, 15, 1, (x, y) => (h3(x, y, 1, 2) < 0.2 ? CORK_D : CORK));
  g.box(0, 0, 0, 0, 15, 2, DARKWOOD); g.box(15, 0, 0, 15, 15, 2, DARKWOOD);
  if (!above) g.box(0, 14, 0, 15, 15, 2, DARKWOOD_L);
  if (!below) g.box(0, 0, 0, 15, 1, 2, DARKWOOD_L);
  const papers = [[2, 4, 6, 10], [8, 3, 12, 8], [9, 10, 13, 13], [3, 11, 6, 13]];
  for (const [x0, y0, x1, y1] of papers) {
    g.box(x0, y0, 2, x1, y1, 2, (x, y) => ((y - y0) % 2 === 1 && x > x0 && x < x1 && y < y1 ? INK : PAPER));
    g.set(Math.round((x0 + x1) / 2), y1, 3, RED);
  }
}

function altar(g) {
  g.box(1, 0, 3, 14, 9, 12, (x, y) => (y === 0 || y === 9 ? MARBLE_D : x === 1 || x === 14 ? MARBLE_D : MARBLE));
  g.box(0, 10, 2, 15, 11, 13, (x, y) => (y === 11 ? MARBLE : MARBLE_D));
  g.box(5, 5, 13, 10, 11, 14, (x, y) => (x === 5 || x === 10 || y === 5 ? GOLD : RED)); g.box(5, 11, 2, 10, 11, 13, RED);
  for (const x of [2, 13]) { g.box(x, 12, 7, x, 14, 7, LINEN); g.set(x, 15, 7, glow(FLAME_HOT)); }
  g.box(7, 12, 7, 8, 12, 8, GOLD); g.box(7, 13, 7, 8, 13, 8, GOLD_D); g.box(6, 14, 7, 9, 14, 8, GOLD);
}

function sign(g) {
  g.box(7, 0, 7, 8, 13, 8, WOOD_D);
  g.box(1, 8, 6, 14, 14, 6, (x, y) => (y === 8 || y === 14 || x === 1 || x === 14 ? WOOD_D : WOOD_L));
  g.box(1, 8, 9, 14, 14, 9, (x, y) => (y === 8 || y === 14 || x === 1 || x === 14 ? WOOD_D : WOOD_L));
  g.box(1, 8, 7, 14, 14, 8, WOOD);
  for (const z of [6, 9]) for (let x = 3; x <= 12; x++) { if (x % 3 !== 2) g.set(x, 12, z, INK); if (x % 4 !== 1 && x < 11) g.set(x, 10, z, INK); }
}

function tombstone(g, { v, above, below }) {
  if (below) { // the top of a tall stone: a pointed cap
    g.box(4, 0, 5, 11, 3, 10, STONE); g.box(5, 4, 6, 10, 6, 9, STONE); g.box(6, 7, 7, 9, 9, 8, STONE_L); g.box(7, 10, 7, 8, 11, 8, STONE_L); return;
  }
  if (above) { g.box(4, 0, 5, 11, 15, 10, (x, y, z) => (h3(x, y, z, 1) < 0.1 ? MOSS : z === 10 && y > 3 && y < 13 && x > 5 && x < 10 && (y % 3 === 0) ? STONE_D : STONE)); return; }
  g.box(2, 0, 9, 13, 1, 15, (x, y, z) => (h3(x, y, z, 4) < 0.15 ? MOSS : SOIL)); // the grave mound
  if (v === 1) {
    // a stone cross
    g.box(6, 0, 6, 9, 14, 8, (x, y, z) => (h3(x, y, z, 2) < 0.12 ? MOSS : STONE));
    g.box(2, 9, 6, 13, 11, 8, (x, y, z) => (h3(x, y, z, 3) < 0.12 ? MOSS : STONE_L));
  } else {
    // a headstone, rounded at the top, carved
    for (let x = 3; x <= 12; x++) { const top = 13 - Math.round(((x - 7.5) / 4.5) ** 2 * 3); g.box(x, 0, 6, x, top, 8, (xx, y, z) => (h3(xx, y, z, 1) < 0.1 ? MOSS : y === top ? STONE_L : STONE)); }
    for (let x = 5; x <= 10; x++) { if (x % 2) g.set(x, 9, 9, STONE_D); g.set(x, 7, 9, STONE_D); }
    g.box(7, 10, 9, 8, 11, 9, STONE_D);
  }
}

function bones(g, { v }) {
  const bone = (x0, z0, x1, z1, y = 0) => { g.line(x0, y, z0, x1, y, z1, BONE); g.ell(x0, y, z0, 0.6, 0.4, 0.6, BONE_D); g.ell(x1, y, z1, 0.6, 0.4, 0.6, BONE_D); };
  bone(2, 3, 11, 6); bone(4, 12, 12, 9); bone(9 - v, 2, 13, 13, 1);
  for (let k = 0; k < 4; k++) { const z = 6 + k * 2; g.line(3, 0, z, 6, 1, z, BONE); g.line(6, 1, z, 9, 0, z + 1, BONE_D); }
  // a skull
  const sx = v === 2 ? 11 : 4, sz = v === 1 ? 11 : 9;
  g.ell(sx, 2, sz, 2.2, 2, 2.4, BONE);
  g.set(sx - 1, 2, sz + 2, SOCKET); g.set(sx + 1, 2, sz + 2, SOCKET); g.set(sx, 1, sz + 3, BONE_D); g.box(sx - 1, 0, sz + 2, sx + 1, 0, sz + 2, BONE_D);
}

function table(g, { mask, v }) {
  const E = mask & 1, W = mask & 2, S = mask & 4, Nn = mask & 8;
  g.box(0, 13, 0, 15, 14, 15, (x, y, z) => (y === 14 ? (x % 4 === 0 ? WOOD : WOOD_L) : WOOD));
  // an apron under the top where the table ends, legs at its outer corners
  if (!W) g.box(1, 11, 1, 1, 12, 14, WOOD_D); if (!E) g.box(14, 11, 1, 14, 12, 14, WOOD_D);
  if (!Nn) g.box(1, 11, 1, 14, 12, 1, WOOD_D); if (!S) g.box(1, 11, 14, 14, 12, 14, WOOD_D);
  for (const [lx, lz, a, b] of [[1, 1, W, Nn], [13, 1, E, Nn], [1, 13, W, S], [13, 13, E, S]]) if (!a && !b) g.box(lx, 0, lz, lx + 1, 12, lz + 1, WOOD_D);
  if (v === 1) { g.disc(5, 6, 2.2, 15, 15, LINEN); g.box(4, 15, 5, 6, 15, 7, 0xc08a4a); g.box(10, 15, 9, 11, 15, 10, IRON); g.disc(10.5, 9.5, 1.2, 15, 15, IRON); }
  if (v === 2) { g.set(11, 15, 4, glow(FLAME_HOT)); g.box(4, 15, 9, 8, 15, 12, (x) => (x === 6 ? PAPER_D : PAPER)); } // a candle and an open book
}

function chair(g) {
  g.box(3, 6, 3, 12, 7, 12, (x, y) => (y === 7 ? WOOD_L : WOOD));
  for (const [x, z] of [[3, 3], [11, 3], [3, 11], [11, 11]]) g.box(x, 0, z, x + 1, 5, z + 1, WOOD_D);
  g.box(3, 8, 3, 4, 15, 4, WOOD_D); g.box(11, 8, 3, 12, 15, 4, WOOD_D);
  for (const y of [10, 13]) g.box(5, y, 3, 10, y + 1, 3, WOOD);
  g.box(3, 2, 4, 3, 2, 11, WOOD_D); g.box(12, 2, 4, 12, 2, 11, WOOD_D);
}

function bench(g, { mask }) {
  const alongX = (mask & 3) || !(mask & 12);
  const lo = alongX ? (mask & 2) : (mask & 8), hi = alongX ? (mask & 1) : (mask & 4);
  const put = (a0, y0, b0, a1, y1, b1, c) => (alongX ? g.box(a0, y0, b0, a1, y1, b1, c) : g.box(b0, y0, a0, b1, y1, a1, c));
  put(0, 6, 4, 15, 7, 11, (x, y) => (y === 7 ? DARKWOOD_L : DARKWOOD));
  if (!lo) put(1, 0, 5, 2, 5, 10, DARKWOOD); if (!hi) put(13, 0, 5, 14, 5, 10, DARKWOOD);
  put(0, 3, 7, 15, 3, 8, DARKWOOD);
  if (!lo && !hi) put(7, 0, 5, 8, 5, 10, DARKWOOD);
}

function fence(g, { mask }) {
  g.box(6, 0, 6, 9, 14, 9, (x, y, z) => ((x + z) % 3 === 0 ? WOOD_D : WOOD)); g.box(6, 15, 6, 9, 15, 9, WOOD_L);
  for (const y of [4, 10]) {
    if (mask & 1) g.box(10, y, 7, 15, y + 1, 8, WOOD); if (mask & 2) g.box(0, y, 7, 5, y + 1, 8, WOOD);
    if (mask & 4) g.box(7, y, 10, 8, y + 1, 15, WOOD); if (mask & 8) g.box(7, y, 0, 8, y + 1, 5, WOOD);
  }
}

// a cell's bars: upright iron rods across the block, held by a rail top and bottom,
// frost on the rods; they run along whichever way their neighbours (more bars, or the cell walls) lie
function cellBars(g, { mask }) {
  const alongZ = (mask & 12) && !(mask & 3), FROST = 0xdcecf4;
  const rod = (a, y0, y1) => { for (let y = y0; y <= y1; y++) { const c = h3(a, y, 3, 9) < 0.12 ? FROST : (a + y) % 5 === 0 ? IRON_D : IRON; if (alongZ) g.box(7, y, a, 8, y, a + 1, c); else g.box(a, y, 7, a + 1, y, 8, c); } };
  for (const a of [3, 11]) rod(a, 0, 15); // two rods a block, so you can see through them
  for (const y of [0, 15]) { if (alongZ) g.box(6, y, 0, 9, y, 15, IRON_D); else g.box(0, y, 6, 15, y, 9, IRON_D); }
}

function rocks(g, { v }) {
  const stones = [[[6, 6, 4.2, 2.6], [11.5, 11, 2.2, 1.6], [3, 12, 1.6, 1.1]], [[8, 8, 5.2, 3.6], [2.5, 3, 1.5, 1]], [[5, 10, 3, 2], [10.5, 5, 3.2, 2.2], [12, 12, 1.4, 1]]][v];
  for (const [x, z, r, h] of stones) g.ell(x, 0, z, r, h, r * 0.85, (xx, yy, zz) => (yy >= h - 0.5 && h3(xx, yy, zz, 7) < 0.5 ? MOSS : h3(xx, yy, zz, 8) < 0.25 ? STONE_D : yy > h * 0.5 ? STONE_L : STONE));
}

function stump(g, { v }) {
  g.disc(7.5, 7.5, 4.6, 0, 5, (x, y, z) => (y === 5 ? (Math.round(Math.hypot(x - 7.5, z - 7.5)) % 2 ? RING : RING_D) : (Math.round(Math.atan2(z - 7.5, x - 7.5) * 4) % 2 ? BARK : BARK_D)));
  g.disc(7.5, 7.5, 3.6, 5, 5, (x, y, z) => (Math.round(Math.hypot(x - 7.5, z - 7.5)) % 2 ? RING : RING_D));
  for (let k = 0; k < 4; k++) { const t = (k / 4) * Math.PI * 2 + 0.5 + v; g.line(7.5 + Math.cos(t) * 3.6, 1.5, 7.5 + Math.sin(t) * 3.6, 7.5 + Math.cos(t) * 7.2, 0, 7.5 + Math.sin(t) * 7.2, BARK, 0.7); }
  if (v === 1) { g.box(10, 2, 3, 11, 2, 4, 0xc04a2a); g.set(10, 3, 3, 0xe8d8c0); } // a shelf fungus
  if (v === 2) { g.line(7, 6, 7, 12, 10, 9, WOOD_D); g.box(11, 9, 8, 13, 11, 9, IRON_L); } // an axe left in it
}

function bush(g, { v }) {
  const blobs = [[[7.5, 4.5, 7.5, 5.5, 4.5, 5.5]], [[5.5, 4, 6.5, 4.5, 4, 4.5], [10.5, 3.5, 9.5, 4, 3.5, 4]], [[7.5, 3.5, 7.5, 5.5, 3.5, 5.5], [8.5, 7.5, 7, 3, 2, 3]]][v];
  // leaves in clumps of 2 x 2 x 2 (so faces of one shade merge), darker underneath, a few light tips on top
  for (const [x, y, z, rx, ry, rz] of blobs) g.ell(x, y, z, rx, ry, rz, (xx, yy, zz) => { const r = h3(xx >> 1, yy >> 1, zz >> 1, 11); return yy < y - ry * 0.3 ? LEAF_D : r < 0.25 ? LEAF_D : yy > y + ry * 0.4 && r > 0.8 ? LEAF_L : LEAF; });
  g.box(7, 0, 7, 8, 2, 8, BARK);
  if (v === 1) for (let k = 0; k < 9; k++) { const x = Math.round(3 + h3(k, 1, 2) * 10), y = Math.round(3 + h3(k, 2, 3) * 5), z = Math.round(3 + h3(k, 3, 4) * 10); if (g.has(x, y, z)) g.set(x, y, z, BERRY); }
}

function sacks(g, { v }) {
  const bag = (x, z, r, h, c) => {
    g.ell(x, h * 0.45, z, r, h * 0.5, r * 0.9, (xx, yy, zz) => (h3(xx, yy, zz, 6) < 0.15 ? shade(c, 0.88) : c));
    g.box(Math.round(x) - 1, Math.round(h), Math.round(z) - 1, Math.round(x), Math.round(h) + 1, Math.round(z), shade(c, 0.85));
    g.set(Math.round(x), Math.round(h * 0.82), Math.round(z), 0x6a5030);
  };
  bag(5, 5.5, 3.6, 9, BURLAP); bag(10.5, 9.5, 3.4, 8, BURLAP_D);
  if (v !== 1) bag(5, 11.5, 2.8, 6, BURLAP);
  if (v === 2) for (let k = 0; k < 6; k++) g.set(11 + (k % 3), 0, 3 + Math.floor(k / 3), 0xd8c070); // spilt grain
}

function pots(g, { v }) {
  const pot = (x, z, r, h, c, lid) => {
    for (let y = 0; y <= h; y++) { const t = y / h, rr = r * (0.7 + 0.5 * Math.sin(t * Math.PI * 0.9 + 0.2)); g.disc(x, z, y === h ? r * 0.55 : rr, y, y, (xx, yy, zz) => (y === Math.round(h * 0.55) || y === Math.round(h * 0.6) ? CLAY_D : yy === h ? CLAY_L : c)); }
    g.disc(x, z, r * 0.6, h + 1, h + 1, lid ? CLAY_D : CLAY_L);
    if (!lid) g.disc(x, z, r * 0.35, h + 1, h + 1, -1);
  };
  pot(5, 6, 3.4, 8, CLAY, v === 1); pot(11, 10, 2.6, 6, CLAY_L, false);
  if (v !== 2) pot(11, 4, 2, 4, CLAY_D, true);
}

function rack(g) {
  g.box(1, 0, 3, 2, 14, 4, DARKWOOD); g.box(13, 0, 3, 14, 14, 4, DARKWOOD);
  g.box(1, 12, 3, 14, 13, 4, DARKWOOD_L); g.box(1, 2, 3, 14, 3, 4, DARKWOOD_L); g.box(1, 1, 5, 14, 1, 9, DARKWOOD);
  // a spear, a sword, an axe resting in it
  g.box(4, 1, 6, 4, 15, 6, WOOD_D); g.box(4, 14, 5, 4, 15, 7, IRON_L);
  g.box(8, 2, 6, 8, 3, 6, WOOD_D); g.box(7, 4, 6, 9, 4, 6, IRON); g.box(8, 5, 6, 8, 13, 6, IRON_L);
  g.box(11, 1, 6, 11, 12, 6, WOOD); g.box(11, 10, 7, 11, 13, 8, IRON_L); g.box(11, 11, 9, 11, 12, 9, IRON);
}

// --- furniture for the shops you run and the rooms under your guild house
const STRAW = 0xc8a850, STRAW_D = 0xa88a3a, STRAW_L = 0xdcc070, BRASS = 0xc89a3a, BRASS_D = 0x9a7428;
const GLASSES = [0x3a8a5a, 0x8a2a3a, 0x2a5a9a, 0x9a7a2a, 0x6a3a8a, 0x3a9a9a];

function dummy(g, { above, below }) {
  // a straw-stuffed sparring dummy on a post: two blocks tall when stacked, a short one alone
  const torso = (y0, y1) => g.ell(7.5, (y0 + y1) / 2, 7.5, 3.6, (y1 - y0) / 2, 2.8, (x, y, z) => (y % 4 === 0 ? BURLAP_D : h3(x, y, z, 3) < 0.25 ? STRAW_D : STRAW));
  if (above) {
    g.box(2, 0, 6, 13, 1, 9, DARKWOOD); g.box(6, 0, 2, 9, 1, 13, DARKWOOD); // the cross-foot
    g.box(7, 2, 7, 8, 15, 8, WOOD_D);
    torso(9, 18);
    g.box(5, 9, 5, 10, 9, 10, BURLAP_D); // the rope cinch at the waist
  } else if (below) {
    torso(-3, 7);
    g.box(1, 4, 7, 14, 5, 8, WOOD_D); // the cross-bar arms, wrapped at the ends
    g.box(0, 3, 6, 1, 6, 9, STRAW_D); g.box(14, 3, 6, 15, 6, 9, STRAW_D);
    g.ell(7.5, 11, 7.5, 2.6, 2.6, 2.6, (x, y, z) => (h3(x, y, z, 5) < 0.2 ? BURLAP_D : BURLAP));
    g.box(7, 8, 7, 8, 9, 8, BURLAP_D);
    g.box(6, 11, 10, 6, 12, 10, INK); g.box(9, 11, 10, 9, 12, 10, INK); // a face daubed on the sack
    g.box(4, 2, 10, 5, 3, 10, RED); g.box(10, 0, 10, 11, 1, 10, RED); // and old hits in red paint
  } else {
    g.box(4, 0, 6, 11, 1, 9, DARKWOOD); g.box(7, 2, 7, 8, 6, 8, WOOD_D);
    torso(5, 12);
    g.box(2, 10, 7, 13, 10, 8, WOOD_D);
    g.ell(7.5, 14, 7.5, 1.6, 1.6, 1.6, BURLAP);
  }
}

function target(g) {
  // an archery butt: a coil of straw on an A-frame, painted in rings, an arrow in the gold
  for (const x of [3, 12]) for (let y = 0; y <= 14; y++) g.set(x + Math.round((y - 7) * (x < 8 ? 0.12 : -0.12)), y, 5, DARKWOOD);
  g.box(3, 0, 11, 3, 2, 11, DARKWOOD); g.box(12, 0, 11, 12, 2, 11, DARKWOOD);
  g.line(3, 2, 10, 4, 8, 6, DARKWOOD); g.line(12, 2, 10, 11, 8, 6, DARKWOOD);
  const cx = 7.5, cy = 8;
  for (let x = 0; x < N; x++) for (let y = 1; y < N; y++) {
    const d = Math.hypot(x - cx, y - cy); if (d > 6.9) continue;
    for (let z = 6; z <= 9; z++) g.set(x, y, z, z === 9 ? (d < 1.6 ? GOLD : d < 3 ? RED : d < 4.4 ? 0x2a5a9a : d < 5.6 ? INK : LINEN) : (x + y + z) % 3 ? STRAW : STRAW_D);
  }
  g.line(9, 9, 10, 11.5, 11, 15, WOOD_L); g.set(12, 11, 15, LINEN); g.set(11, 12, 15, LINEN); // fletching
}

function shelfFrame(g, above, below) {
  const fr = WOOD_D, frL = WOOD;
  g.box(0, 0, 0, 1, 15, 15, fr); g.box(14, 0, 0, 15, 15, 15, fr); g.box(2, 0, 0, 13, 15, 1, shade(WOOD_D, 0.8));
  if (!below) g.box(2, 0, 2, 13, 1, 15, frL);
  g.box(2, 7, 2, 13, 7, 15, frL);
  if (!above) g.box(0, 14, 0, 15, 15, 15, frL);
}
function shelf(g, { v, above, below }) {
  // a shop shelf stocked with wares: bottles and jars, bolts of cloth and boxes, or a mix
  shelfFrame(g, above, below);
  for (const y0 of [below ? 0 : 2, 8]) {
    let x = 2;
    while (x <= 12) {
      const r = h3(x, y0, v, 11), kind = v === 0 ? (r < 0.7 ? 0 : 2) : v === 1 ? (r < 0.5 ? 1 : 3) : Math.floor(r * 4);
      if (kind === 0) { // a stoppered bottle
        const c = GLASSES[Math.floor(h3(x, y0, v, 2) * GLASSES.length)], h = 3 + Math.floor(r * 3);
        g.box(x, y0, 9, x + 1, y0 + h - 2, 10, c); g.set(x, y0 + h - 1, 9, shade(c, 1.2)); g.set(x, y0 + h, 9, CORK); x += 3;
      } else if (kind === 1) { // a folded bolt of cloth
        const c = [RED, 0x2a5a9a, LINEN, 0x3a6a3a][Math.floor(h3(x, y0, v, 4) * 4)];
        g.box(x, y0, 4, x + 3, y0 + 2, 12, (xx, yy) => (yy % 2 ? shade(c, 0.85) : c)); x += 5;
      } else if (kind === 2) { // a clay jar with a lid
        g.box(x, y0, 6, x + 2, y0 + 3, 8, CLAY); g.box(x, y0 + 4, 6, x + 2, y0 + 4, 8, CLAY_D); x += 4;
      } else { // a small iron-cornered box
        g.box(x, y0, 5, x + 2, y0 + 2, 9, PINE); g.set(x, y0 + 2, 9, IRON); g.set(x + 2, y0 + 2, 9, IRON); x += 4;
      }
    }
  }
}
function shelfBare(g, { above, below }) {
  // the same shelf with nothing on it but dust and a forgotten jar
  shelfFrame(g, above, below);
  g.box(3, 8, 10, 4, 10, 11, CLAY_D);
}

function counter(g, { mask, v }) {
  // a shop counter: a panelled front, a worn top that runs on into the next counter, a few things on it
  const E = mask & 1, W = mask & 2;
  g.box(0, 0, 2, 15, 12, 13, (x, y, z) => (y === 0 ? DARKWOOD : (z === 2 || z === 13) && (x % 5 === 0 || y === 6) ? DARKWOOD_L : WOOD_D));
  g.box(0, 13, 0, 15, 14, 15, (x, y) => (y === 14 ? (x % 5 === 0 ? WOOD : WOOD_L) : WOOD));
  if (!W) g.box(0, 0, 2, 0, 12, 13, DARKWOOD_L); if (!E) g.box(15, 0, 2, 15, 12, 13, DARKWOOD_L);
  if (v === 0) { // brass scales
    g.box(5, 15, 7, 10, 15, 8, BRASS_D); g.box(2, 15, 6, 4, 15, 9, BRASS); g.box(11, 15, 6, 13, 15, 9, BRASS);
  } else if (v === 1) { // a ledger and an inkpot with a quill
    g.box(3, 15, 4, 9, 15, 10, (x) => (x === 6 ? PAPER_D : PAPER)); g.box(11, 15, 5, 12, 15, 6, INK); g.set(12, 15, 7, LINEN);
  } else { // a coin tray
    g.box(4, 15, 5, 11, 15, 10, DARKWOOD); for (const [x, z] of [[5, 6], [7, 7], [9, 6], [6, 9], [10, 9]]) g.set(x, 15, z, GOLD);
  }
}

function strongbox(g) {
  // an iron-bound strongbox with a heavy hasp, a stack of coin and a purse beside it
  g.box(1, 0, 4, 12, 8, 13, (x, y, z) => (y === 0 || y === 8 ? IRON_D : x % 4 === 1 || z === 4 && y % 3 === 0 ? IRON : DARKWOOD));
  for (const x of [1, 12]) for (const z of [4, 13]) g.box(x, 0, z, x, 8, z, IRON_L);
  for (const [x, y] of [[3, 2], [3, 6], [10, 2], [10, 6]]) g.set(x, y, 14, IRON_L); // rivets
  g.box(5, 4, 14, 8, 7, 14, IRON_D); g.box(6, 5, 15, 7, 6, 15, GOLD_D); // the hasp and its lock
  g.box(1, 9, 4, 12, 9, 13, IRON); g.box(2, 10, 5, 11, 10, 12, DARKWOOD_L);
  for (let i = 0; i < 4; i++) g.box(13, i, 3, 14, i, 4, i % 2 ? GOLD_D : GOLD); // a stack of coin
  g.ell(13.5, 1.5, 11, 1.6, 1.6, 1.6, RED_D); g.set(13, 3, 11, GOLD);
}

function desk(g) {
  // a clerk's writing desk: drawers on one side, the ledger open, an inkpot and quill, a candle
  g.box(0, 11, 1, 15, 12, 14, (x, y) => (y === 12 ? (x % 4 === 0 ? DARKWOOD : DARKWOOD_L) : DARKWOOD));
  g.box(0, 0, 1, 4, 10, 13, (x, y) => (y % 4 === 3 ? DARKWOOD_L : DARKWOOD)); // the drawer stack
  for (const y of [2, 6, 9]) g.set(2, y, 14, BRASS);
  g.box(14, 0, 1, 14, 10, 2, DARKWOOD); g.box(14, 0, 12, 14, 10, 13, DARKWOOD);
  g.box(5, 10, 1, 15, 10, 1, DARKWOOD); // a modesty panel at the back
  g.box(5, 13, 6, 11, 13, 11, (x) => (x === 8 ? PAPER_D : PAPER)); for (let z = 7; z <= 10; z += 2) { g.box(5, 13, z, 7, 13, z, INK); g.box(9, 13, z, 11, 13, z, INK); }
  g.box(12, 13, 3, 13, 14, 4, INK); g.line(13, 15, 4, 11, 13, 2, LINEN);
  g.box(2, 13, 3, 3, 15, 4, LINEN); g.set(2, 15, 3, glow(FLAME_HOT)); // a stub of candle
  g.box(1, 13, 9, 3, 14, 12, (x, y) => (y === 14 ? PAPER : 0x7a5a30)); // a closed book
}

function armorstand(g, { above, below }) {
  // a wooden stand wearing a mail shirt and breastplate, a helm on top: two blocks tall when stacked
  const plate = (x, y, z) => (y % 3 === 0 ? IRON : (x + y) % 2 ? IRON_L : 0x8a8a94);
  if (above) {
    g.box(3, 0, 4, 12, 1, 11, DARKWOOD); g.box(7, 2, 7, 8, 15, 8, WOOD_D);
    g.box(4, 11, 5, 11, 15, 10, (x, y) => ((x + y) % 2 ? IRON : IRON_D)); // the mail skirt
    g.box(5, 7, 7, 6, 10, 8, IRON_D); g.box(9, 7, 7, 10, 10, 8, IRON_D); // greaves hung on pegs
  } else if (below) {
    g.box(4, 0, 5, 11, 8, 10, plate); g.box(5, 1, 10, 10, 7, 11, (x, y) => (y === 4 ? IRON_D : IRON_L)); // breastplate
    g.box(1, 6, 5, 3, 9, 10, IRON); g.box(12, 6, 5, 14, 9, 10, IRON); // pauldrons
    g.box(7, 9, 7, 8, 9, 8, WOOD_D);
    g.box(5, 10, 5, 10, 14, 10, (x, y, z) => (y === 12 && z === 10 && x > 5 && x < 10 ? IRON_D : plate(x, y, z))); // the helm, a slit for the eyes
    g.box(7, 15, 7, 8, 15, 8, RED); // a plume stub
  } else {
    g.box(4, 0, 5, 11, 1, 10, DARKWOOD); g.box(7, 2, 7, 8, 4, 8, WOOD_D);
    g.box(4, 5, 5, 11, 11, 10, plate); g.box(2, 9, 5, 3, 11, 10, IRON); g.box(12, 9, 5, 13, 11, 10, IRON);
    g.box(6, 12, 6, 9, 15, 9, plate);
  }
}

function statue(g, { above, below }) {
  // a marble emperor of old on a plinth, three blocks tall when stacked: a laurel in gilt, a sword held high
  const robe = (x, y, z) => ((x + (y >> 2)) % 3 === 0 ? MARBLE_D : MARBLE); // the folds run down the robe
  if (above && !below) { // the plinth, and the hem of the robe on it
    g.box(0, 0, 0, 15, 2, 15, MARBLE_D); g.box(1, 3, 1, 14, 4, 14, MARBLE); g.box(1, 5, 1, 14, 5, 14, MARBLE_D);
    g.box(5, 1, 15, 10, 2, 15, GOLD_D); // the inscription plate
    g.ell(7.5, 13, 7.5, 4.6, 7.5, 3.8, robe);
    g.box(5, 6, 10, 6, 7, 12, MARBLE_D); g.box(9, 6, 10, 10, 7, 12, MARBLE_D); // sandalled feet under the hem
  } else if (above && below) { // the body: robe, belt, cloak, the left hand on a shield
    g.ell(7.5, 2, 7.5, 4.2, 6, 3.6, robe);
    g.box(3, 5, 5, 12, 13, 10, robe);
    g.box(3, 7, 5, 12, 7, 10, GOLD); // the belt
    g.box(2, 4, 4, 13, 14, 4, MARBLE_D); // the cloak down the back
    g.box(2, 12, 5, 13, 15, 10, MARBLE); g.box(1, 13, 6, 2, 15, 9, MARBLE_D); g.box(13, 13, 6, 14, 15, 9, MARBLE_D); // shoulders
    g.box(1, 6, 6, 2, 12, 9, MARBLE); g.ell(1.5, 6, 9.5, 1.6, 3.6, 2.8, MARBLE_D); // the left arm, a shield at the side
    g.box(13, 11, 6, 14, 15, 8, MARBLE); // the right arm, raised
  } else if (below) { // head, laurel, the arm and the sword in the air
    g.box(6, 0, 6, 9, 1, 9, MARBLE);
    g.ell(7.5, 4.5, 7.5, 2.8, 3.2, 2.8, MARBLE);
    g.box(6, 4, 10, 6, 4, 10, MARBLE_D); g.box(9, 4, 10, 9, 4, 10, MARBLE_D); // the eyes carved
    for (let a = 0; a < 16; a++) { const t = (a / 16) * Math.PI * 2; g.set(Math.round(7.5 + Math.cos(t) * 3), 6, Math.round(7.5 + Math.sin(t) * 3), a % 2 ? GOLD : GOLD_D); }
    g.box(13, 0, 6, 14, 5, 8, MARBLE); g.box(12, 5, 6, 15, 7, 8, MARBLE_D); // forearm and fist
    g.box(11, 8, 7, 15, 8, 7, GOLD); g.box(13, 9, 7, 13, 15, 7, STONE_L); g.box(13, 6, 7, 13, 7, 7, GOLD_D); // hilt and blade
  } else { // alone: a bust on a pedestal
    g.box(3, 0, 3, 12, 1, 12, MARBLE_D); g.box(5, 2, 5, 10, 6, 10, MARBLE);
    g.ell(7.5, 9, 7.5, 3.6, 2.2, 2.4, MARBLE_D); g.ell(7.5, 12.5, 7.5, 2.4, 2.8, 2.4, MARBLE);
    for (let a = 0; a < 12; a++) { const t = (a / 12) * Math.PI * 2; g.set(Math.round(7.5 + Math.cos(t) * 2.5), 14, Math.round(7.5 + Math.sin(t) * 2.5), GOLD); }
  }
}

// The Ranked Ladder's own ladder (#412), three blocks tall, on the sand of every arena: two iron-shod posts on a stone
// step, and for rungs the eight plates of the ranks, Copper at the foot to Adamantite at the top, each with a lit stone in
// it; a gilt crown over them all.
const PLATES = [[0xb8703c, 0xffb070], [0x7d838c, 0xc8d4e0], [0xcfd6de, 0xffffff], [0xe8b52e, 0xfff09a], [0xdfe9e6, 0xe8fff8], [0x7cc4e6, 0xc8f4ff], [0xd8683e, 0xffb08a], [0x5a4fb0, 0xb8a8ff]];
function ladderPost(g, { above, below }) {
  const at = above && !below ? 0 : above ? 16 : below ? 32 : 0; // which of the three this is: the foot, the middle, the head
  const put = (x0, y0, z0, x1, y1, z1, c) => { const a = Math.max(0, y0 - at), b = Math.min(15, y1 - at); if (a <= b) g.box(x0, a, z0, x1, b, z1, typeof c === 'function' ? (x, y, z) => c(x, y + at, z) : c); };
  put(0, 0, 3, 15, 1, 13, STONE_D); put(1, 2, 4, 14, 2, 12, STONE);
  for (const x of [1, 13]) {
    put(x, 3, 6, x + 1, 44, 8, (_, y) => (y % 9 === 0 ? DARKWOOD_L : DARKWOOD));
    put(x, 3, 5, x + 1, 5, 9, IRON); put(x, 43, 5, x + 1, 44, 9, IRON_L);
  }
  PLATES.forEach(([c, lit], i) => {
    const y = 5 + i * 5, d = shade(c, 0.72), l = shade(c, 1.18);
    put(3, y, 7, 12, y + 3, 8, (x, yy) => (yy === y ? d : yy === y + 3 ? l : c));
    put(3, y, 9, 12, y, 9, d); put(3, y + 3, 9, 12, y + 3, 9, l); put(3, y + 1, 9, 3, y + 2, 9, l); put(12, y + 1, 9, 12, y + 2, 9, d);
    put(7, y + 1, 9, 8, y + 2, 9, glow(lit)); // the stone in the plate
  });
  put(5, 45, 6, 10, 45, 8, GOLD_D); for (const x of [5, 7, 8, 10]) put(x, 46, 6, x, x === 7 || x === 8 ? 47 : 46, 8, GOLD); put(7, 46, 8, 8, 46, 8, glow(0xff6a5a));
}

// a view stone: a stepped foot, a tapering pillar with lit marks cut in its four faces, and over its cup a crystal in
// three gilt claws
function viewStone(g, { above, below }) {
  const at = below && !above ? 16 : 0, put = (x0, y0, z0, x1, y1, z1, c) => { const a = Math.max(0, y0 - at), b = Math.min(15, y1 - at); if (a <= b) g.box(x0, a, z0, x1, b, z1, c); };
  put(1, 0, 1, 14, 0, 14, STONE_D); put(2, 1, 2, 13, 2, 13, STONE); put(3, 3, 3, 12, 3, 12, STONE_L);
  put(4, 4, 4, 11, 13, 11, STONE_D); put(5, 14, 5, 10, 14, 10, STONE_D); put(4, 15, 4, 11, 15, 11, STONE_L); put(3, 16, 3, 12, 16, 12, STONE); put(4, 17, 4, 11, 17, 11, GOLD_D);
  const m = glow(0xd8c2ff);
  for (const [x, y] of [[7, 5], [8, 5], [6, 6], [9, 6], [7, 7], [8, 7], [7, 9], [8, 9], [7, 10], [6, 11], [9, 11], [7, 12], [8, 12]]) { put(x, y, 4, x, y, 4, m); put(15 - x, y, 11, 15 - x, y, 11, m); put(4, y, 15 - x, 4, y, 15 - x, m); put(11, y, x, 11, y, x, m); }
  for (const [x, z, a, b] of [[4, 4, 5, 5], [11, 4, 10, 5], [4, 11, 5, 10], [11, 11, 10, 10]]) { put(x, 18, z, x, 20, z, GOLD); put(a, 21, b, a, 22, b, GOLD); }
  const c = (h) => glow([0xb48cff, 0xc9a8ff, 0xe6d6ff, 0xffffff][h]);
  put(7, 18, 7, 8, 18, 8, c(0)); put(6, 19, 6, 9, 20, 9, c(1)); put(6, 21, 6, 9, 23, 9, c(2)); put(7, 24, 7, 8, 25, 8, c(3)); put(7, 26, 7, 7, 26, 7, c(3));
}

// ---- stairs (world/stairs.js): drawn going up toward +z. A flight's line runs from the foot of each cell to its head,
// y = z in small voxels; the treads are four voxels deep and four high, two boards to a tread, with a nosing over the
// riser; the side is closed in by a string board under the treads and upright boards below it.
const wood = { tread: WOOD_L, edge: shade(WOOD_L, 1.1), riser: 0x77573a, string: DARKWOOD_L, board: WOOD, groove: WOOD_D, rail: DARKWOOD_L, rail2: shade(DARKWOOD_L, 1.22), post: DARKWOOD, bal: WOOD_L };
const darkw = { ...wood, tread: 0x7a5a3c, edge: 0x8a6846, riser: DARKWOOD, string: 0x3e2d1f, board: 0x5e452f, groove: 0x3e2d1f, bal: 0x7a5a3c };
const stonew = (c) => ({ tread: shade(c, 1.14), edge: shade(c, 1.24), riser: shade(c, 0.82), string: shade(c, 0.92), board: c, groove: shade(c, 0.8), rail: IRON, rail2: IRON_L, post: IRON_D, bal: IRON });
const hex = (b) => parseInt(BLOCKS[b].color.slice(1), 16);
const matOf = (m) => (m === 'w' ? wood : m === 'd' ? darkw : stonew(hex(+m)));
// the colour of a flight's side at (z, y), y counted from the foot of the cell the treads are in
function sideAt(M, z, y, floor, x) {
  const line = y - z;
  if (line >= -5) return line <= -4 ? M.groove : M.string;
  if (floor) return y - floor.y < 2 ? M.string : (floor.end ? x : z) % 4 === 3 ? M.groove : M.board;
  return z % 4 === 3 ? M.groove : M.board;
}
// the banister of one cell (sides: 1 the right, 2 the left), y0: how far up the cell being drawn starts
function railing(g, M, sides, first, last, y0) {
  for (const [bit, x] of [[1, 14], [2, 1]]) {
    if (!(sides & bit)) continue;
    for (let q = 0; q < 4; q++) { const z = q * 4 + 2; g.box(x, q * 4 + 4 - y0, z, x, z + 14 - y0, z, M.bal); }
    for (let z = 0; z < N; z++) { g.box(x - 1, z + 15 - y0, z, x + 1, z + 15 - y0, z, M.rail); g.box(x - 1, z + 16 - y0, z, x + 1, z + 16 - y0, z, M.rail2); }
    if (first & bit) { g.box(x - 1, -y0, 0, x + 1, 21 - y0, 2, (a, y) => (y + y0 === 3 || y + y0 === 18 ? M.rail2 : M.post)); g.box(x - 1, 22 - y0, 0, x + 1, 22 - y0, 2, M.rail2); g.box(x, 23 - y0, 1, x, 24 - y0, 1, M.rail2); }
    if (last & bit) g.box(x - 1, 16 - y0, 13, x + 1, 31 - y0, 15, M.post);
  }
}
function stair(g, { m, sides, first, last, open }) {
  const M = matOf(m);
  for (let q = 0; q < 4; q++) {
    const z0 = q * 4, top = z0 + 3;
    for (let z = z0; z < z0 + 4; z++) for (let y = open ? Math.max(0, z - 4) : 0; y < top; y++) for (let x = 0; x < N; x++) {
      const face = x === 0 || x === N - 1;
      g.set(x, y, z, face ? sideAt(M, z, y) : y >= z0 && z === z0 ? M.riser : open && y <= z - 3 ? M.board : M.string);
    }
    g.box(0, top, Math.max(0, z0 - 1), N - 1, top, z0 + 3, (x, y, z) => (z === z0 - 1 || (z === 0 && !q) ? M.edge : z === z0 + 1 ? shade(M.tread, 0.95) : M.tread));
  }
  railing(g, M, sides, first, last, 0);
}
function stairRail(g, { m, sides, first, last }) { if (m) railing(g, matOf(m), sides, first, last, 16); }
function stairSide(g, { m, up, low }) {
  const M = matOf(m);
  g.box(0, 0, 0, N - 1, N - 1, N - 1, (x, y, z) => (z === 15 && x > 0 && x < 15 ? (low && y < 2 ? M.string : x % 4 === 3 ? M.groove : M.board) : low && y < 2 ? M.string : sideAt(M, z, y - 16 * up)));
}
// the balustrade round a stairwell: on the edges in mask, with a post where a run of it ends (ends: two bits an edge)
function banister(g, { m, mask, ends }) {
  const M = matOf(m);
  for (let e = 0; e < 4; e++) {
    if (!(mask & (1 << e))) continue;
    const at = (a, d, y0, y1, c, a1 = a, d1 = d) => { // a: along the edge, d: in from it
      const f = (u, v) => (e === 0 ? [15 - v, u] : e === 1 ? [v, u] : e === 2 ? [u, 15 - v] : [u, v]), p = f(a, d), q = f(a1, d1);
      g.box(p[0], y0, p[1], q[0], y1, q[1], c);
    };
    at(0, 1, 0, 0, M.string, 15, 1);
    for (let a = 2; a < N; a += 4) at(a, 1, 1, 12, M.bal);
    at(0, 0, 13, 13, M.rail, 15, 2); at(0, 0, 14, 14, M.rail2, 15, 2);
    if (ends & (1 << (e * 2))) at(0, 0, 0, 15, M.post, 2, 2);
    if (ends & (2 << (e * 2))) at(13, 0, 0, 15, M.post, 15, 2);
  }
}
// What a stair (or the cell over one, or the boards under one) is made of and which of its sides have a banister.
// Wood; or stone, the colour of what it stands on. at: the blocks round the stair itself.
function stairCtx(ctx, b, at) {
  const r = Math.max(0, STAIR[b]), [dx, dz] = WAYS[r], [sx, sz] = SIDE[r];
  ctx.r = r;
  const base = [at(0, -1, 0), at(dx, 0, dz), at(-dx, -2, -dz)].find((k) => k && BLOCKS[k].opaque);
  ctx.m = isStone(b) ? String(base || B.STONEBRICK) : base === B.DARK_PLANKS ? 'd' : 'w';
  ctx.sides = (railed(at, r, sx, sz) ? 1 : 0) | (railed(at, r, -sx, -sz) ? 2 : 0);
  const next = (k) => (a, y, c) => at(a + dx * k, y + k, c + dz * k), has = (k, s) => STAIR[at(dx * k, k, dz * k)] === r && railed(next(k), r, sx * s, sz * s);
  ctx.first = (has(-1, 1) ? 0 : 1) | (has(-1, -1) ? 0 : 2); ctx.last = (has(1, 1) ? 0 : 1) | (has(1, -1) ? 0 : 2);
  ctx.open = !BLOCKS[at(0, -1, 0)].solid;
}
const STAIR_SHAPE = {
  stair(ctx, at) { stairCtx(ctx, at(0, 0, 0), at); ctx.k = ctx.m + ctx.sides + ctx.first + ctx.last + (ctx.open ? 'o' : ''); },
  rail(ctx, at) { const b = at(0, -1, 0); if (STAIR[b] < 0) { ctx.k = ''; return; } stairCtx(ctx, b, (x, y, z) => at(x, y - 1, z)); ctx.k = ctx.m + ctx.sides + ctx.first + ctx.last; },
  side(ctx, at) {
    let k = 1; while (k < 12 && at(0, k, 0) === B.STAIR_SIDE) k++;
    const b = at(0, k, 0) || 0; ctx.up = Math.min(k, 2); ctx.low = at(0, -1, 0) !== B.STAIR_SIDE; ctx.r = Math.max(0, STAIR[b]);
    ctx.m = 'w'; ctx.k = ctx.m + ctx.up + (ctx.low ? 'l' : '');
  },
  banister(ctx, at) {
    const E = [[1, 0], [-1, 0], [0, 1], [0, -1]]; ctx.mask = 0; ctx.ends = 0;
    E.forEach(([dx, dz], e) => {
      if (!overEdge(at, dx, dz)) return;
      ctx.mask |= 1 << e;
      const on = (s) => { const ax = dx ? 0 : s, az = dx ? s : 0; return at(ax, 0, az) === B.BANISTER && overEdge((x, y, z) => at(x + ax, y, z + az), dx, dz); };
      if (!on(-1)) ctx.ends |= 1 << (e * 2); if (!on(1)) ctx.ends |= 2 << (e * 2);
    });
    const f = at(0, -1, 0);
    ctx.m = f === B.DARK_PLANKS ? 'd' : f === B.PLANKS || !BLOCKS[f].opaque ? 'w' : String(f); ctx.k = ctx.m + ctx.ends;
  },
};

// id → model, and how its shape depends on its neighbours (face: turn its front to the open side; conn: join
// up with its own kind; bed / lantern / chair / stack: special rules), and how many variants it has
const DEFS = {};
const def = (key, fn, o = {}) => { if (B[key] != null) DEFS[B[key]] = { fn, ...o }; };
def('BARREL', barrel, { vars: 2, shadow: 1 });
def('CRATE', crate, { vars: 2, shadow: 1 });
def('CHEST', chest, { face: true, shadow: 1 });
def('BED', bed, { bed: true, shadow: 1 });
def('BOOKSHELF', bookshelf, { face: true, vars: 3, stack: true, shadow: 1 });
def('LANTERN', lantern, { lantern: true });
def('ANVIL', anvil, { face: true, shadow: 1 });
def('CAMPFIRE', campfire, { vars: 2 });
def('ALCHEMY', alchemy, { face: true, shadow: 1 });
def('BOARD', board, { face: true, stack: true });
def('ALTAR', altar, { face: true, shadow: 1 });
def('SIGN', sign, { vars: 1, spin: true });
def('TOMBSTONE', tombstone, { face: true, vars: 2, stack: true });
def('BONE', bones, { vars: 3, spin: true });
def('TABLE', table, { conn: true, vars: 3, shadow: 1 });
def('CHAIR', chair, { chair: true });
def('BENCH', bench, { conn: true });
def('FENCE', fence, { conn: true, connOpaque: true });
def('CELL_BARS', cellBars, { conn: true, connOpaque: true });
def('ROCKS', rocks, { vars: 3, spin: true });
def('STUMP', stump, { vars: 3, spin: true });
def('BUSH', bush, { vars: 3, spin: true, tint: true });
def('SACKS', sacks, { vars: 3, spin: true });
def('POTS', pots, { vars: 3, spin: true });
def('RACK', rack, { face: true, shadow: 1 });
def('DUMMY', dummy, { face: true, stack: true, shadow: 1 });
def('TARGET', target, { face: true, shadow: 1 });
def('SHELF', shelf, { face: true, vars: 3, stack: true, shadow: 1 });
def('SHELF_BARE', shelfBare, { face: true, stack: true, shadow: 1 });
def('COUNTER', counter, { conn: true, vars: 3, shadow: 1 });
def('STRONGBOX', strongbox, { face: true, shadow: 1 });
def('DESK', desk, { face: true, shadow: 1 });
def('ARMORSTAND', armorstand, { face: true, stack: true, shadow: 1 });
def('STATUE', statue, { face: true, stack: true, shadow: 1 });
def('LADDER_POST', ladderPost, { face: true, stack: true, shadow: 1 });
def('VIEW_STONE', viewStone, { stack: true, shadow: 1 });
for (let r = 0; r < 4; r++) { def('STAIR' + r, stair, { shape: STAIR_SHAPE.stair, shadow: 1 }); def('STONE_STAIR' + r, stair, { shape: STAIR_SHAPE.stair, shadow: 1 }); }
def('STAIR_RAIL', stairRail, { shape: STAIR_SHAPE.rail });
def('BANISTER', banister, { shape: STAIR_SHAPE.banister });
def('STAIR_SIDE', stairSide, { shape: STAIR_SHAPE.side, shadow: 1 });

export const PROP = new Uint8Array(256), PROP_SHADOW = new Uint8Array(256), PROP_TINT = new Uint8Array(256);
for (const id in DEFS) { PROP[id] = 1; PROP_SHADOW[id] = DEFS[id].shadow ? 1 : 0; PROP_TINT[id] = DEFS[id].tint ? 1 : 0; }

// ------------------------------------------------------------------------------------------ choosing the shape
const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // r: the way the front faces (+z, +x, -z, -x)
// Which way a two-block bed lies, by the same rule propShape draws it with: the half with a wall past its end
// (or else the one nearer the origin) is the head. at(x, y, z) reads world blocks. Returns the head and foot
// blocks [x, z], or null for a bed of one block.
export function bedLie(x, y, z, at, opaque) {
  const id = at(x, y, z);
  for (const [dx, dz] of DIRS) {
    if (at(x + dx, y, z + dz) !== id) continue;
    const wallMine = opaque(at(x - dx, y, z - dz)), wallTheirs = opaque(at(x + 2 * dx, y, z + 2 * dz));
    const head = wallMine !== wallTheirs ? wallMine : dx + dz > 0;
    return head ? { head: [x, z], foot: [x + dx, z + dz] } : { head: [x + dx, z + dz], foot: [x, z] };
  }
  return null;
}
// at(dx, dy, dz) → the block id next door. Returns the cache key and the build context.
export function propShape(id, at, hash, opaque) {
  const D = DEFS[id];
  const ctx = { v: D.vars ? Math.floor(hash * 997) % D.vars : 0, mask: 0, r: 0 };
  if (D.spin) ctx.r = Math.floor(hash * 4) % 4;
  if (D.shape) D.shape(ctx, at); // stairs and their banisters
  if (D.stack) { ctx.above = at(0, 1, 0) === id ? 1 : 0; ctx.below = at(0, -1, 0) === id ? 1 : 0; }
  if (D.conn) {
    const join = (b) => b === id || (D.connOpaque && opaque(b));
    ctx.mask = (join(at(1, 0, 0)) ? 1 : 0) | (join(at(-1, 0, 0)) ? 2 : 0) | (join(at(0, 0, 1)) ? 4 : 0) | (join(at(0, 0, -1)) ? 8 : 0);
  }
  if (D.face || D.chair) {
    // the front toward the open side, the back to a wall (a window's glass is wall too); a chair faces a table. A
    // prop of several tiles (a notice board) faces one way as a whole: each tile weighs its neighbours' sides with its
    // own (those beside it and above or below it), so the tile with a window behind it does not turn round on its own
    // and stand out from the wall (#359)
    const wall = (b) => opaque(b) || b === B.GLASS;
    const tiles = [[0, 0, 0]];
    if (D.stack) for (const [ox, oy, oz] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]]) if (at(ox, oy, oz) === id) tiles.push([ox, oy, oz]);
    let best = 0, score = -Infinity;
    for (let r = 0; r < 4; r++) {
      const [dx, dz] = DIRS[r];
      let s = -r * 0.01;
      for (const [ox, oy, oz] of tiles) {
        if (ox * dx + oz * dz !== 0) continue; // (one in front or behind is not part of this face: two back to back)
        const fr = at(ox + dx, oy, oz + dz), bk = at(ox - dx, oy, oz - dz);
        s += (wall(fr) ? -4 : 1) + (wall(bk) ? 2 : 0) + (D.chair && fr === B.TABLE ? 6 : 0);
      }
      if (s > score) { score = s; best = r; }
    }
    ctx.r = best;
  }
  if (D.lantern) {
    // standing on something, hanging from a ceiling, or on a bracket from a wall; with nothing next to it, on a
    // chain from a ceiling further up (a tall room, a hall), or else on an iron post from the ground (the mesher
    // draws the chain or post through the empty blocks between: chainSeg, postSeg)
    const up = opaque(at(0, 1, 0)), dn = opaque(at(0, -1, 0)) || PROP[at(0, -1, 0)];
    ctx.mount = dn ? 'stand' : 'hang';
    if (!dn && !up) for (let r = 0; r < 4; r++) { const [dx, dz] = DIRS[r]; if (opaque(at(-dx, 0, -dz))) { ctx.mount = 'wall'; ctx.r = r; break; } }
    if (ctx.mount === 'hang' && !up) {
      for (let k = 1; k <= 12; k++) { const b = at(0, k, 0); if (opaque(b)) { ctx.chain = k - 1; break; } if (b) break; }
      if (!ctx.chain) for (let k = 1; k <= 8; k++) { const b = at(0, -k, 0); if (opaque(b) || PROP[b]) { ctx.mount = 'post'; ctx.post = k - 1; break; } if (b && b !== B.WATER) break; }
    }
  }
  if (D.bed) {
    // a bed is two blocks: the half with a wall past its end (or else the one nearer the origin) is the head
    let p = -1;
    for (let r = 0; r < 4; r++) { const [dx, dz] = DIRS[r]; if (at(dx, 0, dz) === id) { p = r; break; } }
    if (p < 0) { ctx.role = 'single'; let r0 = 0; for (let r = 0; r < 4; r++) { const [dx, dz] = DIRS[r]; if (!opaque(at(dx, 0, dz)) && opaque(at(-dx, 0, -dz))) { r0 = r; break; } } ctx.r = r0; }
    else {
      const [dx, dz] = DIRS[p];
      const wallMine = opaque(at(-dx, 0, -dz)), wallTheirs = opaque(at(2 * dx, 0, 2 * dz));
      const head = wallMine !== wallTheirs ? wallMine : dx + dz > 0;
      ctx.role = head ? 'head' : 'foot';
      ctx.r = head ? p : (p + 2) % 4;
    }
  }
  const key = id + ':' + ctx.v + ':' + ctx.mask + ':' + ctx.r + ':' + (ctx.role || '') + ':' + (ctx.mount || '') + ':' + (ctx.above || 0) + (ctx.below || 0) + (ctx.k ? ':' + ctx.k : '');
  return { key, ctx };
}

// ------------------------------------------------------------------------------------------ meshing a prop
const FACES = [
  { n: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] },
  { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], u: [0, 0, 1], v: [1, 0, 0] },
  { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { n: [0, 0, -1], u: [0, 1, 0], v: [1, 0, 0] },
];
const CORN = [[0, 0], [1, 0], [1, 1], [0, 1]];
const AO = [0.5, 0.68, 0.84, 1];
const SHADE = [0.8, 0.8, 1, 0.62, 0.88, 0.88];
const axis = (v) => (v[0] ? 0 : v[1] ? 1 : 2);

// → { q: Float32Array of quads: per vertex x y z (block units), r g b (0..255, shaded), glow; f: face index per quad; edge: plane at the block's side }
function meshGrid(g) {
  const out = [], faces = [], edges = [];
  for (let f = 0; f < 6; f++) {
    const F = FACES[f], na = axis(F.n), ua = axis(F.u), va = axis(F.v), pos = F.n[na] > 0;
    for (let s = 0; s < N; s++) {
      // the faces in this slice: colour, and whether all four corners are fully lit (only those merge)
      const cell = new Array(N * N).fill(null);
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const p = [0, 0, 0]; p[na] = s; p[ua] = i; p[va] = j;
        const c = g.get(p[0], p[1], p[2]); if (c < 0) continue;
        const q = [p[0] + F.n[0], p[1] + F.n[1], p[2] + F.n[2]];
        if (g.has(q[0], q[1], q[2])) continue;
        const ao = [];
        for (let k = 0; k < 4; k++) {
          const [cu, cv] = CORN[k], su = cu ? 1 : -1, sv = cv ? 1 : -1;
          const a = [q[0] + F.u[0] * su, q[1] + F.u[1] * su, q[2] + F.u[2] * su], b = [q[0] + F.v[0] * sv, q[1] + F.v[1] * sv, q[2] + F.v[2] * sv];
          const s1 = g.has(...a) ? 1 : 0, s2 = g.has(...b) ? 1 : 0, s3 = g.has(a[0] + F.v[0] * sv, a[1] + F.v[1] * sv, a[2] + F.v[2] * sv) ? 1 : 0;
          ao.push(c & GLOW ? 3 : s1 && s2 ? 0 : 3 - (s1 + s2 + s3));
        }
        cell[i * N + j] = { c, ao, flat: ao[0] === 3 && ao[1] === 3 && ao[2] === 3 && ao[3] === 3, k: c + ':' + ao.join('') };
      }
      // merge: flat faces of one colour into rectangles; shaded faces into strips along the way their shading
      // doesn't change (corners 0,1 lie along u, 0,3 along v), so the merged quad shades exactly as the voxels did
      const same = (o, e) => o && o.k === e.k;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const e = cell[i * N + j]; if (!e) continue;
        let wu = 1, wv = 1;
        const alongU = e.flat || (e.ao[0] === e.ao[1] && e.ao[3] === e.ao[2]), alongV = e.flat || (e.ao[0] === e.ao[3] && e.ao[1] === e.ao[2]);
        if (alongU) while (i + wu < N && same(cell[(i + wu) * N + j], e)) wu++;
        if (alongV && (e.flat || wu === 1)) {
          let ok = true;
          while (ok && j + wv < N) { for (let k = 0; k < wu; k++) { if (!same(cell[(i + k) * N + j + wv], e)) { ok = false; break; } } if (ok) wv++; }
        }
        for (let a = 0; a < wu; a++) for (let b = 0; b < wv; b++) cell[(i + a) * N + j + b] = null;
        const base = [0, 0, 0]; base[na] = s + (pos ? 1 : 0); base[ua] = i; base[va] = j;
        const lit = e.c & GLOW, [r, gg, bb] = ch(e.c);
        for (let k = 0; k < 4; k++) {
          const [cu, cv] = CORN[k], a = lit ? 1 : AO[e.ao[k]] * SHADE[f];
          const x = base[0] + F.u[0] * cu * wu + F.v[0] * cv * wv, y = base[1] + F.u[1] * cu * wu + F.v[1] * cv * wv, z = base[2] + F.u[2] * cu * wu + F.v[2] * cv * wv;
          out.push(x / N, y / N, z / N, r * a, gg * a, bb * a, lit ? 1 : 0);
        }
        faces.push(f); edges.push(base[na] === 0 || base[na] === N ? 1 : 0);
        // flip the diagonal where the occlusion runs the other way (as the world mesher does)
        out.push(e.ao[0] + e.ao[2] < e.ao[1] + e.ao[3] ? 1 : 0);
      }
    }
  }
  return { q: new Float32Array(out), f: new Uint8Array(faces), edge: new Uint8Array(edges) };
}

// The far version: each 4 x 4 x 4 cell of the model becomes one block of its commonest colour (kept if a fifth
// full, and burning if a few of its voxels burn), so a prop keeps its shape and glow at a fraction of the faces.
function coarse(g) {
  const o = new G(), cells = new Map();
  g.each((x, y, z, v) => { const k = (x >> 2) * 16 + (y >> 2) * 4 + (z >> 2); let c = cells.get(k); if (!c) cells.set(k, (c = { n: 0, glow: 0, col: new Map() })); c.n++; if (v & GLOW) c.glow++; c.col.set(v, (c.col.get(v) || 0) + 1); });
  for (const [k, c] of cells) {
    if (c.n < 13 && c.glow < 4) continue;
    let best = 0, bn = -1; for (const [v, n] of c.col) if ((c.glow >= 4 ? v & GLOW : 1) && n > bn) { bn = n; best = v; }
    const cx = (k >> 4) * 4, cy = ((k >> 2) & 3) * 4, cz = (k & 3) * 4;
    o.box(cx, cy, cz, cx + 3, cy + 3, cz + 3, best);
  }
  return o;
}
const CACHE = new Map();
export function propMesh(id, key, ctx, lod = false) {
  const ck = lod ? key + ':far' : key;
  let m = CACHE.get(ck);
  if (!m) { const g = new G(); DEFS[id].fn(g, ctx); const t = ctx.r ? g.turned(ctx.r) : g; m = meshGrid(lod ? coarse(t) : t); CACHE.set(ck, m); }
  return m;
}
// A block's length of a hanging lantern's chain, or of a lamp post (its foot where it meets the ground): drawn by
// the mesher in the empty blocks between a lantern and the ceiling it hangs from, or the ground it stands on.
function chainSeg(g) { for (let y = 0; y < N; y++) g.set(y % 2 ? 7 : 8, y, 7 + (y % 2), IRON_D); }
function postSeg(g, foot) {
  g.box(7, 0, 7, 8, N - 1, 8, (x, y, z) => (x === 8 && z === 7 ? IRON : IRON_D));
  g.box(6, 11, 6, 9, 11, 9, IRON); // a collar
  if (foot) { g.box(5, 0, 5, 10, 0, 10, IRON_D); g.box(6, 1, 6, 9, 2, 9, IRON); }
}
export function propSegMesh(kind, lod = false) {
  const ck = 'seg:' + kind + (lod ? ':far' : '');
  let m = CACHE.get(ck);
  if (!m) { const g = new G(); if (kind === 'chain') chainSeg(g); else postSeg(g, kind === 'foot'); m = meshGrid(lod ? coarse(g) : g); CACHE.set(ck, m); }
  return m;
}
export const PROP_FACES = FACES;
// how many prop shapes have been meshed (for tests)
export const propCacheSize = () => CACHE.size;
