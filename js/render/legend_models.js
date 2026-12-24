// The models of this game's own Legends and World weapons (data/legends.js): every one of the 96 has a model of its own,
// held and swung the way its base type is (folk.js weaponGrid's hand frame: the grip at the origin; a blade, haft or
// barrel along +z with its edges up and down (y); a staff or a bow along y; a shuriken flat in the y-z plane; knuckles
// and wraps round the fist, whose striking end is -y). render/signature.js takes them into SIGNATURE, with the
// affinities each shows as particles (render/weaponfx.js) and its own glow colour. All the looks are this game's own.
import { VX } from './vox.js';
import { NEW_LEGEND_MODELS } from './legend_new.js';

const glow = VX.glow, TAU = Math.PI * 2, H = VX.hash3;
const ch = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const rgb = (r, g, b) => { const f = (v) => Math.max(0, Math.min(255, Math.round(v))); return (f(r) << 16) | (f(g) << 8) | f(b); };
const shade = (c, k) => { const [r, g, b] = ch(c); return rgb(r * k, g * k, b * k); };
const tint = (c, k) => { const [r, g, b] = ch(c); return rgb(r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k); };
const mix = (a, b, t) => { const [r1, g1, b1] = ch(a), [r2, g2, b2] = ch(b); return rgb(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t); };
const GOLD_D = 0x9a7414, GOLD = 0xd4a82a, GOLD_L = 0xf8e070, SILVER = 0xd8dce4, SILVER_D = 0x8a8e96, BRASS = 0xb08a3a;
const LEATHER = 0x4a2e1c, LEATHER_L = 0x6a4a2e, BONE = 0xe8dcc0, BONE_D = 0xb8a888, WOOD = 0x6a4a2a, WOOD_D = 0x3a2414, WOOD_L = 0x8a6a42;
const IRON = 0x5a5e66, STEEL = 0xa4aab4, STEEL_L = 0xd2d8e0, BLACK = 0x16141a;

const G = (jit = 0.03) => { const g = new VX.Grid(); g.jit = jit; return g; };
const R5 = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
// a grip along z: a cross of five, banded a, b every `every` voxels
const wrap = (g, z0, z1, a, b, every = 1) => { for (let z = z0; z <= z1; z++) for (const [x, y] of R5) g.set(x, y, z, Math.floor((z - z0) / every) & 1 ? a : b); };
// a blade along z, edges along y: prof(z) = [lo, hi]; col(y, z, lo, hi) its colour (null: none); thick: a ridge either side
function edge(g, z0, z1, prof, col, thick) {
  for (let z = z0; z <= z1; z++) {
    const [lo, hi] = prof(z);
    for (let y = lo; y <= hi; y++) {
      const c = col(y, z, lo, hi);
      if (c == null) continue;
      g.set(0, y, z, c);
      if (thick && thick(y, z, lo, hi)) { g.set(1, y, z, c); g.set(-1, y, z, c); }
    }
  }
}
// half-width w, narrowing over the last `tip` voxels to a point at z1
const taper = (z1, w, tip, lo = -w, hi = w) => (z) => { const t = Math.min(1, Math.max(0, (z1 - z) / tip)); return [Math.round(lo * t), Math.round(hi * t)]; };
// a pole along y (staffs), or along z (hafts)
const poleY = (g, y0, y1, col) => { for (let y = y0; y <= y1; y++) g.set(0, y, 0, typeof col === 'function' ? col(y) : col); };
const poleZ = (g, z0, z1, col) => { for (let z = z0; z <= z1; z++) g.set(0, 0, z, typeof col === 'function' ? col(z) : col); };
// a ring in the x-y plane round the z axis (round a blade or a haft)
const ringZ = (g, z, r, col, n = 24) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU; g.set(Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r), z, typeof col === 'function' ? col(i) : col); } };
// a ring in the y-z plane (a disc seen side on: shuriken, a lyre's sun)
const ringX = (g, cy, cz, r, col, n = 28, x = 0) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU; g.set(x, Math.round(cy + Math.cos(a) * r), Math.round(cz + Math.sin(a) * r), typeof col === 'function' ? col(i) : col); } };
const sparkle = (g, pts, c) => { for (const [x, y, z] of pts) g.set(x, y, z, c); };

// ----------------------------------------------------------------------------------------- swords and daggers
// pommel and guard helpers for the straight blades
const ballPommel = (g, z, r, c, gem) => { g.ell(0, 0, z, r, r, r, c); if (gem != null) { g.set(1 + Math.floor(r), 0, z, gem); g.set(-1 - Math.floor(r), 0, z, gem); } };
const barGuard = (g, z, w, c, c2 = c, x = 1) => g.box(-x, -w, z, x, w, z + 1, (xx, y) => (Math.abs(y) === w ? c2 : c));

function mirrorfang() {
  const g = G(0.02), M = 0xe8f4fa, ML = 0xffffff, MD = 0xa8c0cc;
  wrap(g, -4, 0, 0xe8e4dc, SILVER_D);
  g.ell(0, 0, -5.6, 1.3, 1.3, 0.6, M); g.set(0, 0, -6.5, glow(0xffffff));
  barGuard(g, 1, 2, SILVER, M, 0);
  for (const s of [1, -1]) g.ell(0, s * 3.2, 1.5, 0.4, 1, 1, ML);
  edge(g, 2, 17, taper(17, 1, 5), (y, z, lo, hi) => (y === 0 ? (z % 4 === 1 ? glow(0xffffff) : ML) : z & 1 ? M : MD), (y, z) => y === 0 && z < 12);
  return g;
}
function widowsKiss() {
  const g = G(), BK = 0x1a161e, PU = 0x3a2440, VEN = glow(0x60e070);
  wrap(g, -4, 0, BK, PU);
  g.ell(0, 0, -5.4, 1, 1, 1, BK); g.set(0, 0, -7, 0x8a8e96); g.set(0, 0, -8, VEN); // the pin in its pommel
  for (let k = 0; k <= 3; k++) { g.set(0, 1 + k, 1 + (k >> 1), BK); g.set(0, -1 - k, 1 + (k >> 1), BK); }
  g.set(0, 4, 3, VEN); g.set(0, -4, 3, VEN);
  edge(g, 2, 19, (z) => (z < 6 ? [-1, 1] : [0, 0]), (y, z) => (y === 0 && z > 3 && z < 17 && z % 3 === 0 ? VEN : y === 0 ? 0x2a2630 : 0x4a4452), (y, z) => z > 3 && z < 15 && (z & 1));
  return g;
}
function lastBreath() {
  const g = G(), GR = 0x8a9098, PALE = 0xd0d8e0, BREATH = glow(0xbfe8ff);
  wrap(g, -4, 0, 0x3a3a42, 0x5a5a64);
  g.ell(0, 0, -5.5, 1.2, 1.2, 1.2, BONE); g.set(1, 0, -5, 0x1a1a1a); g.set(1, -1, -5, 0x1a1a1a); // a little skull for a pommel
  g.box(-1, -1, 1, 1, 1, 1, 0x5a5a64);
  // single-edged, the belly curving down below the spine
  edge(g, 2, 17, (z) => { const t = (z - 2) / 15, belly = Math.round(Math.sin(t * Math.PI) * 1.6); return z > 14 ? [-(17 - z) + 0, 0] : [-1 - belly, 1]; },
    (y, z, lo, hi) => (y === lo ? PALE : y === hi ? (z % 4 === 2 ? BREATH : 0x6a7078) : GR), (y) => y === 0);
  return g;
}
function lastThread() {
  const g = G(0.02), DK = 0x24222c, SIL = 0xc8ccd8, THREAD = glow(0xf0f4ff);
  for (let z = -5; z <= 0; z++) for (const [x, y] of R5) g.set(x, y, z, DK);
  for (let i = 0; i <= 24; i++) { const a = i * 0.9, z = -5 + i * 0.25; g.set(Math.round(Math.cos(a) * 1.4), Math.round(Math.sin(a) * 1.4), Math.round(z), THREAD); } // the thread wound round the grip
  g.ell(0, 0, -7, 0.8, 2.2, 0.8, SIL); // a spindle for a pommel
  for (let k = 0; k <= 9; k++) g.set(0, -1 - Math.round(k * 0.6), -7 - k, k > 7 ? glow(0xffffff) : THREAD); // and its loose end, trailing
  g.ell(0, 0, 1.4, 0.6, 2.6, 0.6, DK); g.set(0, 3, 1, THREAD); g.set(0, -3, 1, THREAD);
  edge(g, 2, 22, (z) => (z < 9 ? [-1, 1] : z < 19 ? [0, 0] : [0, 0]), (y, z) => (y !== 0 ? SIL : z % 5 === 0 ? glow(0xb8a0ff) : z > 19 ? glow(0xffffff) : DK), (y, z) => z < 14);
  return g;
}

function noonGladius() {
  const g = G(), SUN = glow(0xfff0a0);
  wrap(g, -5, 0, GOLD_D, 0x6a3a14);
  ballPommel(g, -6.5, 1.3, GOLD, SUN);
  for (let a = 0; a < 12; a++) { const t = (a / 12) * TAU; for (let r = 1; r <= (a & 1 ? 2 : 4); r++) g.set(Math.round(Math.cos(t) * r * 0.5), Math.round(Math.sin(t) * r), 1, r > 2 ? GOLD_L : GOLD); }
  // a gladius: waisted, swelling before its point
  edge(g, 2, 28, (z) => { if (z > 23) return taper(28, 2, 5)(z); return z < 9 ? [-1, 1] : [-2, 2]; }, (y, z, lo, hi) => (y === 0 ? (z & 1 ? SUN : GOLD_L) : Math.abs(y) === hi ? GOLD_L : GOLD), (y) => y === 0);
  return g;
}
function tidecaller() {
  const g = G(), SEA = 0x2a8a7a, FOAM = 0xb8f0e0, DEEP = 0x145a50, DROP = glow(0xc0f4ff);
  wrap(g, -5, 0, 0x1e4a5a, 0xd8c8a0);
  g.ell(0, 0, -6.5, 1.3, 1.3, 1, 0xe8d8c8); for (const y of [-1, 0, 1]) g.set(1, y, -6.5, 0xb8a890); // a shell
  for (const s of [1, -1]) for (let k = 0; k <= 6; k++) { const a = k * 0.8; g.set(0, s * (2 + Math.round(k * 0.5) + Math.round(Math.sin(a))), 1 + Math.round((1 - Math.cos(a)) * 1.2), k > 4 ? FOAM : SEA); }
  for (let z = 3; z <= 30; z++) {
    const off = Math.round(Math.sin(z * 0.4) * 1.1), w = z > 25 ? Math.max(0, Math.round((30 - z) / 2.5)) : 2;
    for (let y = -w; y <= w; y++) g.set(0, y + off, z, Math.abs(y) === w ? FOAM : y === 0 ? DEEP : SEA);
    if (z % 5 === 2) g.set(1, off + (z & 2 ? 1 : -1), z, DROP);
    if (z % 7 === 4) g.set(-1, off, z, DROP);
  }
  return g;
}
function wyrmtongue() {
  const g = G(), RED = 0xa82418, EDGE = glow(0xff7040), DARK = 0x5a0a08, EYE = glow(0xffa020);
  wrap(g, -5, 0, 0x3a1a10, 0x6a2a14);
  g.ell(0, 0, -6.6, 1.3, 1.1, 1.1, DARK); g.set(1, 0, -6.6, EYE); g.set(-1, 0, -6.6, EYE);
  for (let k = 0; k <= 4; k++) { g.set(0, 2 + k, 1 + Math.round(k * 0.7), DARK); g.set(0, -2 - k, 1 + Math.round(k * 0.7), DARK); } // a jaw for a guard
  sparkle(g, [[0, 6, 5], [0, -6, 5], [0, 4, 4], [0, -4, 4]], 0xf0e8d8);
  // the forked tongue: whole, then split in two prongs for the last seven
  edge(g, 3, 30, (z) => (z > 26 ? [-2 - Math.round((z - 26) * 0.4), 2 + Math.round((z - 26) * 0.4)] : [-2, 2]),
    (y, z, lo, hi) => (z > 23 && Math.abs(y) < 1 + Math.round((z - 23) * 0.4) ? null : Math.abs(y) === hi ? EDGE : y === 0 ? DARK : RED), (y) => y === 0);
  return g;
}
function evernoon() {
  const g = G(0.02), WG = 0xfff0b8, CORE = glow(0xfff8d0), HALO = glow(0xffe070);
  wrap(g, -5, 0, GOLD_D, 0xf0e0b0);
  g.ell(0, 0, -6.8, 1.5, 1.5, 1.5, glow(0xffe890));
  for (let a = 0; a < 8; a++) { const t = (a / 8) * TAU; for (let r = 2; r <= 5; r++) g.set(Math.round(Math.cos(t) * r * 0.6), Math.round(Math.sin(t) * r), 1, r === 5 ? GOLD_L : GOLD); }
  ringZ(g, 5, 4.5, (i) => (i & 1 ? HALO : GOLD_L), 28); // the little circle of midday it carries
  edge(g, 2, 30, taper(30, 2, 6), (y, z, lo, hi) => (y === 0 ? CORE : Math.abs(y) === hi ? glow(0xfffbe8) : WG), (y) => y === 0);
  return g;
}

function vowOfAsh() {
  const g = G(), ASH = 0x8a8480, ASH_L = 0xc8c0b8, EMBER = glow(0xff6020), VOW = 0x8a1a18;
  wrap(g, -5, 0, 0x2a2420, 0x4a4440);
  g.ell(0, 0, -6.5, 1.4, 1.4, 0.7, 0x5a5450);
  g.box(-1, -5, 1, 1, 5, 2, 0x5a5450); for (const s of [1, -1]) g.box(0, s * 5, 0, 0, s * 5, -1, 0x5a5450);
  for (let k = 0; k <= 7; k++) g.set(1, 2, 1 - k, k & 1 ? VOW : shade(VOW, 0.8)); // the vow, a red ribbon tied at the guard
  edge(g, 3, 38, taper(38, 1, 5), (y, z) => (y === 0 ? (H(0, y, z) < 0.35 ? EMBER : 0x4a4440) : H(1, y, z) < 0.08 ? EMBER : y === 0 ? ASH : ASH_L), (y) => y === 0);
  return g;
}
function stormsplitter() {
  const g = G(), PALE = 0xd8e0ea, WHITE = 0xf4f8ff, BOLT = glow(0x60c8ff);
  wrap(g, -5, 0, 0x2a3a5a, 0xc0c8d4);
  g.ell(0, 0, -6.5, 1.2, 1.2, 1.2, SILVER); g.set(1, 0, -6.5, BOLT); g.set(-1, 0, -6.5, BOLT);
  for (const s of [1, -1]) for (let k = 0; k <= 5; k++) g.set(0, s * (1 + k), 1 + (k % 2 ? 1 : 0) + (k > 3 ? 1 : 0), k > 3 ? WHITE : SILVER); // zig-zag quillons
  edge(g, 3, 38, taper(38, 2, 6), (y, z, lo, hi) => { const zig = Math.round(Math.sin(z * 0.9) * 0.9); return y === zig && z < 34 ? BOLT : Math.abs(y) === hi ? WHITE : PALE; }, (y) => y === 0);
  return g;
}
function kingsmourn() {
  const g = G(), BK = 0x1a1a22, EDGE = 0x6a6a78, CORE = 0x3a1a4a, RUBY = glow(0xc01830);
  wrap(g, -5, 0, BK, 0x3a3040);
  g.ell(0, 0, -6.5, 1.3, 1.3, 1.3, BK); g.set(1, 0, -6.5, RUBY); g.set(-1, 0, -6.5, RUBY);
  // a crown round the blade's root, upside down: its points toward the hand
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, x = Math.round(Math.cos(a) * 3), y = Math.round(Math.sin(a) * 3); g.set(x, y, 2, GOLD); g.set(x, y, 3, GOLD_D); if (i % 4 === 0) { g.set(x, y, 1, GOLD); g.set(x, y, 0, GOLD_L); } }
  edge(g, 3, 39, taper(39, 2, 6), (y, z, lo, hi) => (Math.abs(y) === hi ? EDGE : y === 0 ? CORE : BK), (y) => y === 0);
  return g;
}
function skyrender() {
  const g = G(0.02), SKY = glow(0x8ad0ff), CLOUD = glow(0xf4f8ff), WHITE = 0xf0f4fa, FEATH = 0xe8ecf4;
  wrap(g, -5, 0, 0x2a4a7a, WHITE);
  g.ell(0, 0, -6.8, 1.6, 1.3, 1.3, WHITE); g.set(0, 0, -8, SKY);
  for (const s of [1, -1]) for (let k = 0; k <= 7; k++) { g.set(0, s * (2 + k), 1 + Math.round(k * k * 0.12), k > 5 ? GOLD_L : FEATH); if (k > 1 && k < 7) g.set(0, s * (2 + k), 2 + Math.round(k * k * 0.12), shade(FEATH, 0.9)); } // wings
  edge(g, 3, 44, taper(44, 2, 7), (y, z, lo, hi) => (Math.abs(y) === hi ? CLOUD : H(z >> 1, y, 3) < 0.4 ? CLOUD : SKY), (y) => y === 0);
  return g;
}

function gravewarden() {
  const g = G(), ST = 0xb8bcc4, STL = 0xe0e4ea, PRAY = 0x3a3e48, HOLY = glow(0xfff4c0);
  wrap(g, -12, 0, 0x2a2420, 0x4a4038, 2);
  g.ell(0, 0, -13.8, 1.8, 1.8, 0.9, IRON);
  g.box(-1, -7, 1, 1, 7, 2, IRON); g.box(0, -1, 1, 0, 1, 4, IRON); g.set(0, 0, 4, HOLY);
  edge(g, 3, 54, taper(54, 3, 7), (y, z, lo, hi) => (Math.abs(y) === hi ? STL : Math.abs(y) === hi - 1 && z > 5 && z < 48 ? (z % 9 === 0 ? HOLY : z % 3 ? PRAY : ST) : ST), (y) => y === 0);
  return g;
}
function titanbone() {
  const g = G(0.05), CR = 0x8a7a62;
  wrap(g, -12, 0, 0x5a4028, 0x7a5a38, 3);
  g.ell(0, 0, -14, 2.2, 2.2, 1.6, BONE); g.ell(0, 1, -15, 1.4, 1.2, 1, BONE_D);
  g.ell(0, 0, 2, 2.6, 3.6, 1.8, BONE); // the joint's knob for a guard
  edge(g, 3, 54, (z) => { const w = Math.round(2.4 + Math.sin(z * 0.23) * 0.8); return z > 48 ? [-Math.max(0, 54 - z) >> 1, Math.max(0, 54 - z) >> 1] : [-w, w]; },
    (y, z, lo, hi) => (H(y, z, 7) < 0.07 ? CR : Math.abs(y) === hi ? 0xf4ecd8 : H(y, z, 2) < 0.3 ? BONE_D : BONE), (y, z, lo, hi) => Math.abs(y) < hi);
  return g;
}
function cindercrown() {
  const g = G(), IR = 0x3a3030, EMB = glow(0xff8a30), CORE = 0x6a1a10, FL = [glow(0xff6a1a), glow(0xffb040), glow(0xffe080)];
  wrap(g, -12, 0, 0x2a1a14, 0x4a2a1a, 2);
  g.ell(0, 0, -13.8, 1.6, 1.6, 1.6, IR); g.set(0, 0, -15.5, FL[1]);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, x = Math.round(Math.cos(a) * 4), y = Math.round(Math.sin(a) * 4); g.set(x, y, 1, IR); g.set(x, y, 2, IR); const h = 1 + ((i * 7) % 3); for (let k = 1; k <= h; k++) g.set(x, y, 2 + k, FL[Math.min(2, k - 1)]); }
  edge(g, 3, 54, taper(54, 2, 8), (y, z, lo, hi) => (Math.abs(y) === hi ? EMB : y === 0 ? CORE : IR), (y) => y === 0);
  return g;
}
function worldsunder() {
  const g = G(0.04), SL = 0x4a4c52, SLL = 0x6a6e76, SLD = 0x2e3036, CRACK = glow(0xff9a40), RUNE = glow(0xffc070);
  wrap(g, -12, 0, 0x1e1e22, 0x3a3a42, 2);
  g.ell(0, 0, -14.5, 2.2, 2.2, 1.8, SLD); g.set(0, 0, -16.5, CRACK); g.set(2, 0, -14.5, RUNE); g.set(-2, 0, -14.5, RUNE);
  g.box(-2, -9, 1, 2, 9, 3, SLD); for (const y of [-7, -4, 4, 7]) { g.set(2, y, 2, RUNE); g.set(-2, y, 2, RUNE); }
  edge(g, 4, 60, (z) => (z > 56 ? [-4 + (z - 56), 4 - (z - 56)] : [-4, 4]), (y, z, lo, hi) => { const cr = Math.round(Math.sin(z * 0.7) * 0.8); return y === cr ? CRACK : Math.abs(y) === hi ? SLL : H(y, z, 4) < 0.15 ? SLD : SL; }, (y, z, lo, hi) => Math.abs(y) < hi);
  return g;
}

// ----------------------------------------------------------------------------------------- axes
// a hand axe's or a battleaxe's haft (z0..z1), its grip wrapped near the bottom
const haft = (g, z0, z1, col, gripCol) => { poleZ(g, z0, z1, col); if (gripCol) for (let z = z0; z <= z0 + 5; z++) { g.set(1, 0, z, gripCol); g.set(-1, 0, z, gripCol); g.set(0, 1, z, gripCol); g.set(0, -1, z, gripCol); } };
// They are drawn with the head on +y; in the hand the edge faces down, -y, toward the foe, as a katana's does
// (render/folk.js 'axe'), so a one-sided axe is turned over once drawn.
const edgeDown = (build) => () => { const g = build(), up = []; g.each((x, y, z, v) => up.push([x, y, z, v])); g.m.clear(); for (const [x, y, z, v] of up) g.set(x, -y, z, v); return g; };
// an axe head on side s (+1: +y): for each z from zc-h to zc+h, voxels from y = 1 to ext(dz); col(y, z, ext)
function axeHead(g, zc, h, ext, col, s = 1) {
  for (let z = zc - h; z <= zc + h; z++) { const e = ext(z - zc); for (let y = 1; y <= e; y++) { const c = col(y, z, e); if (c != null) g.set(0, s * y, z, c); } }
}

function hearthguard() {
  const g = G(), M = STEEL, ML = STEEL_L, MD = 0x5a6068, HEARTH = BRASS, FIRE = glow(0xff8a30);
  haft(g, -8, 26, (z) => (z % 8 === 0 ? BRASS : WOOD_L), LEATHER);
  axeHead(g, 22, 5, (dz) => (dz < 0 ? 6 - Math.round(dz * -0.2) : 7 - dz), (y, z, e) => (y >= e - 1 ? ML : M));
  g.box(-1, -1, 20, 1, 1, 25, MD);
  // the hearth-mark on its cheek: a brass ring with a flame in it, both sides
  for (const x of [1, -1]) { for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; g.set(x, 4 + Math.round(Math.cos(a) * 1.6), 22 + Math.round(Math.sin(a) * 1.6), HEARTH); } g.set(x, 4, 22, FIRE); g.set(x, 4, 23, FIRE); }
  return g;
}
function rimefangHatchet() {
  const g = G(), ICE = 0x7ac8e8, ICE_L = glow(0xb8f0ff), ICE_D = 0x3a8ab0, FROST = 0xf0f8ff;
  haft(g, -8, 26, (z) => (H(0, 0, z) < 0.2 ? FROST : 0x3a2a24), 0x2a3a4a);
  axeHead(g, 22, 5, (dz) => 6 - Math.abs(dz) * 0.4, (y, z, e) => (y >= e - 0.5 ? ICE_L : (y + z) % 4 === 0 ? FROST : ICE));
  for (let k = 0; k <= 5; k++) g.set(0, 5 - Math.round(k * 0.3), 16 - k, k > 3 ? ICE_L : ICE); // an icicle fang hanging from its beard
  g.box(-1, -1, 20, 1, 1, 25, ICE_D);
  return g;
}
function bloodroot() {
  const g = G(0.05), BARK = 0x4a3020, BARK_L = 0x6a4a30, VEIN = glow(0xc01020), M = 0x4a4e56, EDGE = 0xc04048;
  for (let z = -8; z <= 26; z++) { const ox = Math.round(Math.sin(z * 0.35) * 0.7), oy = Math.round(Math.cos(z * 0.27) * 0.6); g.set(ox, oy, z, H(0, 0, z) < 0.15 ? VEIN : z & 2 ? BARK : BARK_L); if (z < 2) g.set(ox + 1, oy, z, BARK); }
  for (let k = 0; k < 6; k++) { g.set(Math.round(Math.cos(k) * 1.6), Math.round(Math.sin(k) * 1.6), 18 + k, BARK_L); } // roots grown over the head
  axeHead(g, 22, 5, (dz) => 6 - Math.round(Math.abs(dz + 1) * 0.5), (y, z, e) => (y >= e ? EDGE : M));
  g.box(-1, -1, 20, 1, 1, 25, BARK);
  g.set(0, 1, 26, VEIN); g.set(0, 2, 27, BARK_L);
  return g;
}
function homewardMoon() {
  const g = G(0.02), MOON = 0xe8eef8, MOON_L = glow(0xf4f8ff), MOON_D = 0xa8b4c4, TIP = glow(0xc0e0ff);
  haft(g, -6, 22, (z) => (z % 4 === 0 ? SILVER : 0x3a4458), 0x8a94a8);
  // a crescent: inside a circle round (zc, 2), outside another set back toward the haft
  const zc = 20;
  for (let z = zc - 9; z <= zc + 9; z++) for (let y = 1; y <= 11; y++) {
    const d1 = Math.hypot(z - zc, y - 2), d2 = Math.hypot(z - zc, y + 2.5);
    if (d1 <= 9.2 && d2 >= 8.6) g.set(0, y, z, d1 > 8.2 ? MOON_L : y < 4 ? MOON_D : MOON);
  }
  g.set(0, 2, zc - 9, TIP); g.set(0, 2, zc + 9, TIP); g.set(1, 9, zc, TIP); g.set(-1, 9, zc, TIP);
  g.box(-1, -1, 17, 1, 1, 22, MOON_D);
  return g;
}
function thornbark() {
  const g = G(0.05), M = 0x6a6e76, ML = 0xb4b8c0, THORN = 0x3a2a14, LEAF = 0x4a7a2a;
  haft(g, -8, 26, (z) => (z % 5 === 0 ? WOOD_D : WOOD), LEATHER);
  for (let z = -2; z <= 26; z += 4) g.set((z >> 2) & 1 ? 1 : -1, 0, z, THORN);
  axeHead(g, 22, 6, (dz) => (Math.abs(dz) > 4 ? 5 : 7), (y, z, e) => (y >= e ? ML : M));
  // the wood still round it, grown over its cheeks, and the thorns through it
  for (let z = 16; z <= 28; z++) for (let y = 1; y <= 4; y++) if (H(y, z, 9) < 0.55) { g.set(1, y, z, z & 1 ? WOOD : WOOD_D); g.set(-1, y, z, WOOD); }
  for (const [y, z] of [[2, 17], [4, 27], [1, 23], [3, 20], [5, 25]]) { g.set(2, y, z, THORN); g.set(-2, y, z + 1, THORN); }
  g.set(0, 0, 27, LEAF); g.set(1, 0, 28, LEAF); g.set(0, 1, 28, LEAF);
  return g;
}
function warlordsDue() {
  const g = G(), GD = GOLD, GL = GOLD_L, GDD = GOLD_D, RED = 0x8a1a18;
  haft(g, -8, 27, (z) => (z % 6 === 0 ? GD : 0x2a1a14), RED);
  axeHead(g, 22, 6, (dz) => (dz < 0 ? 8 + Math.round(dz * 0.3) : 9 - Math.round(dz * 0.9)), (y, z, e) => (y >= e - 1 ? GL : (y === 3 && z > 18) ? GDD : GD));
  for (let k = 1; k <= 4; k++) g.set(0, -k, 22, k === 4 ? GL : GD); // the back spike
  g.box(-1, -1, 19, 1, 1, 26, GDD); g.set(0, 0, 28, GL); g.set(0, 0, 29, GL);
  for (let k = 0; k <= 5; k++) g.set(1, -1, 18 - k, RED); // a red tassel
  return g;
}
function skullfire() {
  const g = G(), BK = 0x1a1a1e, EDGE = glow(0xff7a20), FIRE = glow(0xffa030);
  haft(g, -8, 26, (z) => (z & 4 ? 0x2a2420 : 0x1a1614), 0x3a2018);
  axeHead(g, 22, 6, (dz) => 7 - Math.round(Math.abs(dz) * 0.4), (y, z, e) => (y >= e ? EDGE : BK));
  for (const x of [1, -1]) { g.ell(x * 1.3, 4, 22, 0.6, 2, 2, BONE); g.set(x * 2, 4, 23, FIRE); g.set(x * 2, 3, 23, FIRE); } // the skull riveted on, its sockets alight
  g.ell(0, 4, 22, 1.4, 2.2, 2.2, BONE); g.set(2, 3, 23, FIRE); g.set(2, 5, 23, FIRE); g.set(-2, 3, 23, FIRE); g.set(-2, 5, 23, FIRE);
  g.box(-1, -1, 19, 1, 1, 25, BK);
  return g;
}
function kingsfall() {
  const g = G(), BK = 0x16141a, BK2 = 0x2a2630, EDGE = glow(0xb070ff), NOTCH = 0x8a7aa0;
  haft(g, -9, 28, (z) => (z > -2 && z < 19 && (z - 1) % 3 === 0 ? NOTCH : BK2), 0x3a2a40); // seven notches in the haft
  axeHead(g, 22, 7, (dz) => (dz < -3 ? 7 + Math.round((-3 - dz) * 0.8) : 10 - Math.round(Math.max(0, dz) * 0.8)), (y, z, e) => (y >= e ? EDGE : y === 2 ? BK2 : BK));
  for (let k = 1; k <= 5; k++) g.set(0, -k, 23, k === 5 ? EDGE : BK);
  ringZ(g, 18, 2, (i) => (i % 3 === 0 ? GOLD_L : GOLD_D), 12); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.3; g.set(Math.round(Math.cos(a) * 2), Math.round(Math.sin(a) * 2), 17, GOLD); } // a broken crown on its haft
  g.box(-1, -1, 19, 1, 1, 27, BK);
  return g;
}

function ironwake() {
  const g = G(), AD = 0x3a4048, ADL = 0x8a9ab8, ADD = 0x24304a;
  poleZ(g, -16, 36, (z) => (z % 7 === 0 ? ADD : 0x2a2a30)); wrap(g, -16, -10, 0x3a3a42, 0x24242a);
  for (const s of [1, -1]) axeHead(g, 29, 7, (dz) => 10 - Math.round(Math.abs(dz - 2) * 0.7) + (dz > 3 ? 1 : 0), (y, z, e) => (y >= e - 1 ? ADL : y === 1 ? ADD : AD), s); // edges like a ship's prow
  g.box(-1, -1, 25, 1, 1, 34, ADD);
  for (let k = 37; k <= 41; k++) g.set(0, 0, k, k > 39 ? ADL : AD);
  return g;
}
function avalanche() {
  const g = G(), WI = 0xe8f0f8, WD = 0xb0c4d8, FROST = glow(0xbff4ff);
  poleZ(g, -16, 34, (z) => (z % 6 === 0 ? WD : 0x4a5a6a)); wrap(g, -16, -10, 0x6a7a8a, WI);
  for (const s of [1, -1]) {
    axeHead(g, 29, 6, (dz) => 10 - Math.round(Math.abs(dz) * 0.6), (y, z, e) => (y >= e - 1 ? FROST : WI), s);
    for (const y of [3, 6, 8]) for (let k = 0; k < 4 - (y >> 2); k++) g.set(0, s * y, 22 - k, k > 1 ? FROST : WD); // icicles
  }
  g.box(-1, -1, 25, 1, 1, 33, WD);
  return g;
}
function redHarvest() {
  const g = G(), RED = 0x6a1418, REDL = 0xb03038, BLD = glow(0xd02030);
  poleZ(g, -16, 34, (z) => (z % 9 === 0 ? 0x2a1414 : 0x3a2018)); wrap(g, -16, -10, RED, 0x2a1414);
  // one great reaping blade, curving down like a scythe's
  for (let z = 20; z <= 36; z++) { const t = (z - 20) / 16, top = Math.round(4 + Math.sin(t * Math.PI) * 8), bot = 1; for (let y = bot; y <= top; y++) g.set(0, y, z - Math.round(Math.pow(y / 12, 2) * 6), y >= top - 1 ? REDL : y === top - 2 && z % 3 === 0 ? BLD : RED); }
  for (let k = 1; k <= 4; k++) g.set(0, -k, 30, k === 4 ? REDL : RED);
  g.box(-1, -1, 25, 1, 1, 34, 0x2a1414);
  return g;
}
function redTithe() {
  const g = G(0.02), RED = 0x8a1018, REDL = glow(0xff3040), DARK = 0x3a0a10, BOX = GOLD_D;
  poleZ(g, -16, 36, (z) => (z % 5 === 0 ? GOLD_D : 0x1e1416)); wrap(g, -16, -10, 0x3a1418, 0x1a1012);
  // a red half-moon
  const zc = 29;
  for (let z = zc - 11; z <= zc + 11; z++) for (let y = 1; y <= 12; y++) { const d = Math.hypot(z - zc, y - 1); if (d <= 11.3 && (d > 5 || y > 9)) g.set(0, y, z, d > 10.3 ? REDL : (Math.round(d) + z) % 6 === 0 ? DARK : RED); }
  // and the tithe-box in its socket, a slot of light in its lid
  g.box(-2, -2, 25, 2, 2, 32, (x, y, z) => (Math.abs(x) === 2 && Math.abs(y) <= 1 && z > 26 && z < 31 ? glow(0xff6050) : BOX));
  g.box(-1, -1, 33, 1, 1, 33, GOLD_L);
  for (let k = 1; k <= 5; k++) g.set(0, -2 - k, 29, k === 5 ? REDL : RED);
  return g;
}

// ----------------------------------------------------------------------------------------- maces and clubs
const maceShaft = (g, top, col, gripA, gripB) => { poleZ(g, -6, top, col); wrap(g, -6, -1, gripA, gripB); };
function pilgrimsMercy() {
  const g = G(), SUN = glow(0xfff0a0);
  maceShaft(g, 16, WOOD_L, 0xe8e0c8, BRASS);
  g.ell(0, 0, 19, 2.2, 2.2, 2.2, GOLD);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, b = i & 1 ? 0.6 : -0.4; for (let r = 3; r <= 5; r++) g.set(Math.round(Math.cos(a) * Math.cos(b) * r), Math.round(Math.sin(a) * Math.cos(b) * r), Math.round(19 + Math.sin(b) * r), r === 5 ? SUN : GOLD_L); } // a sunburst
  g.set(0, 0, 22, SUN); g.set(0, 0, 23, SUN);
  for (let k = 0; k < 4; k++) g.set(1, 1, 8 - k, 0xe8e0c8); // a pilgrim's ribbon
  return g;
}
function thundercall() {
  const g = G(), BS = 0x8aa0c0, BSL = 0xd8e8f8, SP = glow(0x80d0ff);
  maceShaft(g, 16, 0x5a6a80, 0x2a3a5a, SILVER);
  g.ell(0, 0, 19, 1.6, 1.6, 3, BS);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; for (let r = 2; r <= 4; r++) for (let z = 16; z <= 22; z++) if (r < 4 || (z > 16 && z < 22)) g.set(Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r), z, r === 4 ? BSL : BS); g.set(Math.round(Math.cos(a + 0.5) * 3), Math.round(Math.sin(a + 0.5) * 3), 19, SP); }
  g.set(0, 0, 23, BSL); g.set(0, 0, 24, SP);
  return g;
}
function reliquaryMace() {
  const g = G(), WIN = glow(0xc8e8ff), RELIC = 0xf4ecd8;
  maceShaft(g, 15, GOLD_D, 0x6a1a20, GOLD);
  g.box(-2, -2, 16, 2, 2, 22, (x, y, z) => (Math.abs(x) === 2 && Math.abs(y) <= 1 && z >= 17 && z <= 21 ? WIN : (Math.abs(x) === 2 && Math.abs(y) === 2) || z === 16 || z === 22 ? GOLD_L : GOLD));
  for (let z = 17; z <= 21; z++) g.set(0, 0, z, RELIC); // the finger-bone inside, seen through the crystal
  for (let k = 23; k <= 26; k++) g.set(0, 0, k, GOLD_L); g.box(0, -1, 25, 0, 1, 25, GOLD_L); // a cross on its lid
  for (const [x, y] of [[2, 2], [-2, 2], [2, -2], [-2, -2]]) g.set(x + Math.sign(x), y + Math.sign(y), 19, GOLD_L);
  return g;
}
function lastToll() {
  const g = G(0.02), BR = 0xb07a3a, BRL = 0xe0b070, BRD = 0x6a4220, CRACK = glow(0xffe0a0), TOLL = glow(0xfff0c0);
  maceShaft(g, 15, 0x2a1a14, BRD, GOLD);
  // a small bell, its mouth outward, cracked down one side
  for (let z = 15; z <= 25; z++) { const r = 1.2 + Math.pow((z - 15) / 10, 1.6) * 3.4; for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, x = Math.round(Math.cos(a) * r), y = Math.round(Math.sin(a) * r); g.set(x, y, z, i === 3 && z > 17 ? CRACK : z === 25 ? BRL : z === 22 ? BRD : BR); } }
  g.ell(0, 0, 15, 1.4, 1.4, 1, BR);
  poleZ(g, 16, 23, BRD); g.ell(0, 0, 23.5, 0.8, 0.8, 0.8, TOLL); // its clapper
  ringZ(g, 27, 5.5, (i) => (i % 3 === 0 ? TOLL : null), 18); // the toll, rung out round it
  return g;
}
// a club's body: radius rr(z) from z0 to z1, coloured col(x, y, z, r)
function clubBody(g, z0, z1, rr, col) {
  for (let z = z0; z <= z1; z++) { const r = rr(z); for (let x = -5; x <= 5; x++) for (let y = -5; y <= 5; y++) { const d = Math.hypot(x, y); if (d <= r + 0.3) { const c = col(x, y, z, d, r); if (c != null) g.set(x, y, z, c); } } }
}
function oakheart() {
  const g = G(0.05), BARK = 0x5a3a22, BARK_L = 0x7a5a38, GREEN = glow(0x70e070), LEAF = 0x4a8a2a;
  clubBody(g, -4, 22, (z) => 0.8 + Math.max(0, z) * 0.09, (x, y, z, d, r) => (d > r - 1 && H(x, y, z) < 0.1 && z > 6 ? GREEN : (x + z) % 5 === 0 ? BARK : BARK_L));
  for (let z = 6; z <= 20; z += 3) g.set(0, Math.round(0.8 + z * 0.09) + 1, z, GREEN); // the green heart showing in its splits
  for (const [x, y, z] of [[2, 2, 18], [-2, 1, 12], [2, -2, 21], [-1, -3, 16]]) { g.set(x, y, z, LEAF); g.set(x + Math.sign(x), y, z + 1, LEAF); }
  return g;
}
function giantsKnucklebone() {
  const g = G(0.05);
  clubBody(g, -6, 16, (z) => 1.1 + Math.max(0, z) * 0.06, (x, y, z) => (z < 1 ? (z & 1 ? LEATHER : LEATHER_L) : H(x, y, z) < 0.12 ? BONE_D : BONE));
  // the knuckle: two lobes and the hollow between them
  g.ell(0, 2, 20, 2.6, 2.6, 3.4, BONE); g.ell(0, -2, 20, 2.6, 2.6, 3.4, BONE); g.ell(0, 0, 18, 2.4, 3, 2.4, BONE_D);
  g.cut(0, -1, 23, 0, 1, 24); for (const z of [17, 21]) g.set(3, 0, z, BONE_D);
  return g;
}
function starfallCudgel() {
  const g = G(0.05), KN = 0x3a2a1e, KNL = 0x5a4430, STONE = 0x1a1820, STAR = [glow(0xffffff), glow(0xc0a0ff), glow(0x9ad0ff)];
  clubBody(g, -4, 19, (z) => 0.8 + Math.max(0, z) * 0.08 + (z % 6 === 3 ? 0.6 : 0), (x, y, z) => ((x * 3 + y + z) % 4 === 0 ? KN : KNL));
  g.ell(0, 0, 21.5, 2.8, 2.8, 2.8, STONE); // the fallen star set in its head
  for (let i = 0; i < 9; i++) { const a = i * 2.4, b = (i / 9) * Math.PI - 1.2; g.set(Math.round(Math.cos(a) * Math.cos(b) * 3.2), Math.round(Math.sin(a) * Math.cos(b) * 3.2), Math.round(21.5 + Math.sin(b) * 3.2), STAR[i % 3]); }
  for (const s of [1, -1]) g.box(s * 2, -1, 18, s * 2, 1, 19, KN);
  return g;
}
function mountainsRoot() {
  const g = G(0.06), RT = 0x6a6258, RTD = 0x4a4038, EARTH = 0x5a3a22, PEB = 0x8a8a8a, VEIN = glow(0xffb050);
  clubBody(g, -5, 24, (z) => 1 + Math.max(0, z) * 0.1 + Math.sin(z * 0.6) * 0.3, (x, y, z, d, r) => (d > r - 1 && H(x, y, z) < 0.07 ? VEIN : H(x, y, z + 3) < 0.25 ? RTD : RT));
  for (let i = 0; i < 4; i++) for (let k = 0; k <= 14; k++) { const a = i * 1.57 + k * 0.35, r = 1.6 + k * 0.12; g.set(Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r), 8 + k, k > 12 ? RTD : RT); } // roots twisted round it
  for (const [x, y, z] of [[3, 0, 20], [-2, 2, 23], [1, -3, 17], [-3, -1, 14]]) g.ell(x, y, z, 0.8, 0.8, 0.8, EARTH);
  for (const [x, y, z] of [[2, 3, 22], [-3, -2, 19], [3, -1, 25]]) g.set(x, y, z, PEB);
  for (let k = 0; k < 5; k++) g.set(Math.round(Math.cos(k * 1.3) * 1.5), Math.round(Math.sin(k * 1.3) * 1.5), 26 + (k >> 1), RTD); // root ends past its head
  return g;
}

// ----------------------------------------------------------------------------------------- spears and halberds
const shaft = (g, z0, z1, col, gripA, gripB) => { poleZ(g, z0, z1, col); wrap(g, -3, 3, gripA, gripB); };
function heronsBill() {
  const g = G(), ASH = 0xe8e0d0, ASHD = 0xb8b0a0, M = STEEL, ML = STEEL_L, FEATH = [0xf4f4f0, 0x9aa0a8, 0x4a5058];
  shaft(g, -26, 44, (z) => (z % 23 === 0 ? ASHD : ASH), 0x9aa0a8, ASH);
  g.box(-1, -1, 43, 1, 1, 44, 0x5a6068);
  edge(g, 45, 62, (z) => (z < 48 ? [-1, 1] : [0, 0]), (y, z) => (y === 0 && z > 59 ? ML : y === 0 ? M : ML));
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; for (let r = 0; r < 3; r++) g.set(Math.round(Math.cos(a) * 1.5), Math.round(Math.sin(a) * 1.5), 42 - r, FEATH[(k + r) % 3]); } // a heron's tuft below its head
  return g;
}
function stormlance() {
  const g = G(), BW = 0xd8ecff, BLUE = glow(0x60c0ff), SH = 0x4a5a7a;
  shaft(g, -26, 44, (z) => (z % 11 === 0 ? SILVER : SH), 0x2a3a5a, SILVER);
  g.box(-1, -1, 42, 1, 1, 44, SILVER);
  const BL = [1, 2, 2, 3, 3, 3, 2, 2, 1, 1, 0, 0];
  for (let k = 0; k < BL.length; k++) for (let y = -BL[k]; y <= BL[k]; y++) g.set(0, y, 45 + k, Math.abs(y) === BL[k] ? BLUE : y === 0 ? glow(0xffffff) : BW);
  sparkle(g, [[1, 4, 48], [-1, -4, 50], [0, 3, 54], [0, -3, 46], [1, 0, 57]], BLUE); // its crackle
  return g;
}
function dragonsbanePike() {
  const g = G(), AD = 0x3a4048, ADL = 0x8a9ab8, ICE = glow(0x9ae8ff), SCALE = [0x2a3a3a, 0x3a4a48];
  shaft(g, -26, 44, (z) => SCALE[(z >> 1) & 1], 0x24242a, 0x4a3a2a);
  g.box(-1, -1, 41, 1, 1, 44, AD);
  edge(g, 45, 58, taper(58, 2, 6), (y, z, lo, hi) => (Math.abs(y) === hi ? ICE : y === 0 ? ADL : AD), (y) => y === 0);
  for (const s of [1, -1]) for (let k = 0; k < 4; k++) g.set(0, s * (2 + k), 46 - k, k === 3 ? ADL : AD); // hooks to catch between scales
  return g;
}
function starpiercer() {
  const g = G(0.02), STAR = glow(0xfffbe8), STARG = glow(0xffe890), TRAIL = glow(0xc0d8ff), SH = SILVER;
  shaft(g, -26, 44, (z) => (z % 8 === 0 ? GOLD : SH), 0x3a4458, SILVER);
  g.box(-1, -1, 42, 1, 1, 44, GOLD_D);
  // a sliver of a falling star: a long diamond of light
  for (let z = 45; z <= 62; z++) { const t = (z - 45) / 17, w = Math.round(Math.sin(Math.min(1, t * 1.6) * Math.PI * 0.5) * 3 * (1 - t) + (t < 0.2 ? 1 : 0)); for (let y = -w; y <= w; y++) g.set(0, y, z, Math.abs(y) === w ? STARG : STAR); if (w > 1) { g.set(1, 0, z, STAR); g.set(-1, 0, z, STAR); } }
  for (let k = 0; k < 12; k++) g.set(0, 2 + Math.round(k * 0.25), 41 - k * 2, k & 1 ? TRAIL : STARG); // still trailing light
  return g;
}
function halberdShaft(g, col, a, b) { poleZ(g, -26, 40, col); wrap(g, -3, 3, a, b); }
function watchmansVigil() {
  const g = G(), M = STEEL, ML = STEEL_L, MD = 0x5a6068, LAMP = glow(0xffd070);
  halberdShaft(g, (z) => (z % 23 === 0 ? WOOD_D : WOOD_L), LEATHER, LEATHER_L);
  g.box(-1, -1, 36, 1, 1, 42, MD);
  for (let z = 32; z <= 45; z++) for (let y = 1; y <= 7; y++) g.set(0, -y, z, y >= 6 ? ML : y === 1 ? MD : (z === 32 || z === 45) ? MD : M); // a broad square blade
  for (let k = 0; k < 4; k++) g.set(0, 1 + k, 38 + (k >> 1), MD);
  for (let z = 42; z <= 53; z++) { const w = z > 50 ? 0 : 1; for (let y = -w; y <= w; y++) g.set(0, y, z, y === 0 ? M : ML); }
  for (let k = 0; k < 3; k++) g.set(0, 5, 39 - k, 0x2a2a2a); g.box(-1, 4, 33, 1, 6, 35, 0x2a2a2a); g.set(0, 5, 34, LAMP); g.set(1, 5, 34, LAMP); g.set(-1, 5, 34, LAMP); // a lantern hung from its hook
  return g;
}
function crescentMoon() {
  const g = G(0.02), PALE = 0xd8e4f0, PL = glow(0xeef6ff), PD = 0x8a9ab0;
  halberdShaft(g, (z) => (z % 9 === 0 ? SILVER : 0x4a5468), 0x2a3448, SILVER);
  g.box(-1, -1, 37, 1, 1, 41, PD);
  const zc = 38;
  for (let z = zc - 9; z <= zc + 9; z++) for (let y = 1; y <= 10; y++) { const d1 = Math.hypot(z - zc, y - 1), d2 = Math.hypot(z - zc, y - 1 + 4); if (d1 <= 9.2 && d2 > 8.8) g.set(0, -y, z, d1 > 8.3 ? PL : PALE); }
  for (let z = 42; z <= 54; z++) g.set(0, 0, z, z > 51 ? PL : PALE);
  return g;
}
function headsmansMoon() {
  const g = G(), BK = 0x1a1a1e, BKL = 0x4a4a54, MOON = glow(0xe8ecf4), BL = 0x2a2a30;
  halberdShaft(g, (z) => (z % 10 === 0 ? BKL : BK), 0x3a1414, BK);
  g.box(-1, -1, 35, 1, 1, 42, BL);
  for (let z = 30; z <= 46; z++) { const w = z < 33 ? 4 + (z - 30) : z > 43 ? 8 - (z - 43) * 2 : 8; for (let y = 1; y <= w; y++) g.set(0, -y, z, y >= w - 1 ? BKL : BK); }
  for (const x of [2, -2]) for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.set(x, Math.round(Math.cos(a) * 1.6), 38 + Math.round(Math.sin(a) * 1.6), MOON); } // a moon worked into its socket
  for (let z = 43; z <= 50; z++) g.set(0, 0, z, z > 48 ? BKL : BK);
  return g;
}
function horizonReaper() {
  const g = G(0.02), SUNSET = [0xffd060, 0xff9a40, 0xff5a30, 0xc02a4a, 0x6a2a7a], EDGE = glow(0xffc060), FL = glow(0xff7030);
  halberdShaft(g, (z) => (z % 6 === 0 ? 0x6a2a2a : 0x2a1a1e), 0x4a1a1a, 0x2a1a1e);
  g.box(-1, -1, 34, 1, 1, 41, 0x4a2a2a);
  // a blade as long as an arm, the colours of a sunset along it
  for (let z = 22; z <= 48; z++) { const t = (z - 22) / 26, w = z < 25 ? 3 + (z - 22) : z > 45 ? 6 - (z - 45) * 2 : 6; for (let y = 1; y <= w; y++) g.set(0, -y, z, y >= w ? EDGE : SUNSET[Math.min(4, Math.floor(t * 5))]); }
  for (let z = 42; z <= 54; z++) { const off = Math.round(Math.sin(z * 0.8) * 0.8); g.set(0, off, z, z > 51 ? glow(0xffe080) : FL); } // a flame for a spike
  return g;
}

// ----------------------------------------------------------------------------------------- bows
// limbs along y from -L to L, bent back to z = 3 - depth at the tips; col(y) the limb's colour; the string between the tips
function bow(g, L, depth, col, str, thick = 3) {
  for (let y = -L; y <= L; y++) { const z = Math.round(Math.pow(Math.abs(y) / L, 2) * -depth) + 3; g.set(0, y, z, col(y)); if (Math.abs(y) < thick) { g.set(1, y, z, col(y)); g.set(-1, y, z, col(y)); } }
  if (str != null) for (let y = -L + 1; y <= L - 1; y++) g.set(0, y, 3 - depth, str);
}
function sparrowhawk() {
  const g = G(), HORN = 0x3a2a1a, HORNL = 0xd8c8a0, SIN = 0xc8b088, FEATH = [0x8a6a4a, 0xc8b090, 0x5a3a24];
  bow(g, 17, 4, (y) => (Math.abs(y) < 3 ? LEATHER : Math.abs(y) > 13 ? HORNL : (y & 3) === 0 ? SIN : HORN), 0xe8e0c8);
  for (const s of [1, -1]) { g.set(0, s * 18, 0, HORNL); g.set(0, s * 18, 1, HORNL); g.set(0, s * 17, 2, HORNL); } // recurved tips
  for (let k = 0; k < 4; k++) { g.set(1, 2, 4 + k, FEATH[k % 3]); g.set(-1, -2, 4 + k, FEATH[(k + 1) % 3]); }
  return g;
}
function nightjar() {
  const g = G(), BK = 0x16141a, BK2 = 0x2a2630, STR = glow(0x9a60ff), WING = [0x3a3640, 0x5a5462];
  bow(g, 18, 5, (y) => (Math.abs(y) < 3 ? 0x3a2a40 : (y & 2) ? BK : BK2), STR);
  for (const s of [1, -1]) for (let k = 0; k < 5; k++) { g.set(0, s * (14 + k), Math.round(Math.pow((14 + k) / 18, 2) * -5) + 4 + (k >> 1), WING[k & 1]); g.set(0, s * (13 + k), Math.round(Math.pow((13 + k) / 18, 2) * -5) + 5, WING[(k + 1) & 1]); } // feathered limb tips, like a nightjar's wings
  g.set(1, 0, 3, STR); g.set(-1, 0, 3, STR);
  return g;
}
function galeharp() {
  const g = G(), WD = 0x9a7a4a, WDL = 0xc8a870, STR = glow(0xe8f4ff), STR2 = glow(0xb8e0ff);
  bow(g, 18, 5, (y) => (Math.abs(y) < 3 ? LEATHER_L : (y % 5 === 0 ? WOOD : WD)), STR);
  for (const [y0, z] of [[13, -1], [9, 0]]) for (let y = -y0; y <= y0; y++) g.set(0, y, z, Math.abs(y) % 3 === 0 ? STR2 : STR); // a harp's strings across its belly
  for (const s of [1, -1]) { g.ell(0, s * 19, -1, 0.6, 1, 1, WDL); g.set(0, s * 19, 0, WOOD_D); } // scrolled tips
  return g;
}
function hundredwind() {
  const g = G(0.02), PALE = 0xe8dcc0, PALED = 0xb8ac90, WIND = glow(0xc8f0ff), FEATH = [0xffffff, 0xb8c0d0, 0x8aa8d0, glow(0xd8f0ff)];
  bow(g, 18, 5, (y) => (Math.abs(y) < 4 ? PALED : PALE), glow(0xf4fbff));
  // a hundred tiny feathers set round its grip
  for (let y = -4; y <= 4; y++) for (const [x, z] of [[1, 3], [-1, 3], [0, 4], [1, 4], [-1, 4], [0, 2]]) if (H(x, y, z) < 0.75) g.set(x * 2, y, z + (H(y, x, z) < 0.5 ? 1 : 0), FEATH[(y + z + x + 8) % 4]);
  for (let i = 0; i < 16; i++) { const y = -17 + i * 2.2, a = i * 1.1; g.set(Math.round(Math.cos(a) * 2), Math.round(y), Math.round(Math.pow(Math.abs(y) / 18, 2) * -5) + 3 + Math.round(Math.sin(a) * 2), WIND); } // the wind round it
  return g;
}
function yewheart() {
  const g = G(0.05), HEART = 0x7a3a1a, SAP = 0xd8b880, KNOT = 0x4a2a14, LEAF = 0x3a6a2a;
  for (let y = -25; y <= 25; y++) { const z = Math.round(Math.pow(Math.abs(y) / 25, 2) * -6) + 3; g.set(0, y, z, Math.abs(y) < 3 ? LEATHER : H(0, y, 1) < 0.1 ? KNOT : HEART); g.set(1, y, z, SAP); if (Math.abs(y) < 4) g.set(-1, y, z, HEART); }
  for (let y = -24; y <= 24; y++) g.set(0, y, -3, 0xe8e0c8);
  for (const y of [-19, -11, 8, 15, 21]) { const z = Math.round(Math.pow(Math.abs(y) / 25, 2) * -6) + 4; g.set(0, y, z, LEAF); g.set(1, y + 1, z, LEAF); g.set(0, y + 1, z + 1, LEAF); } // it still grows
  return g;
}
function emberfletch() {
  const g = G(), RED = 0x8a1a10, REDL = 0xc03a20, STR = glow(0xff8a30), FL = [glow(0xff6a1a), glow(0xffb040), glow(0xffe080)];
  bow(g, 24, 6, (y) => (Math.abs(y) < 3 ? 0x2a1410 : (y & 3) === 1 ? REDL : RED), STR);
  for (const s of [1, -1]) for (let k = 0; k < 5; k++) g.set(0, s * (24 + (k >> 1)), -3 + k, FL[Math.min(2, k >> 1)]); // flame-tipped
  g.set(1, 0, 4, FL[2]); g.set(-1, 0, 4, FL[2]);
  return g;
}
function moonsilverLongbow() {
  const g = G(0.02), SIL = 0xc8d0dc, SILL = 0xeef2f8, STR = glow(0xd8ecff), MOON = glow(0xf0f6ff);
  bow(g, 24, 6, (y) => (Math.abs(y) < 3 ? 0x3a4458 : (y % 4 === 0 ? SILL : SIL)), STR);
  for (const s of [1, -1]) for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; g.set(0, s * (25 + Math.round(Math.sin(a) * 2)), -3 + Math.round(-Math.cos(a) * 2.5), i === 0 || i === 8 ? MOON : SILL); } // crescent-moon tips
  return g;
}
function farstar() {
  const g = G(0.02), GD = GOLD, GL = GOLD_L, STR = glow(0xfffbf0), STAR = glow(0xfff4c0);
  bow(g, 25, 6, (y) => (Math.abs(y) < 3 ? 0x6a1a20 : (y % 6 === 0 ? GL : GD)), STR);
  // a star at its grip, and one at each tip
  for (let k = -4; k <= 4; k++) { g.set(0, k, 6 + (4 - Math.abs(k)) * 0, Math.abs(k) < 2 ? STAR : GL); g.set(0, 0, 6 + k, Math.abs(k) < 2 ? STAR : GL); }
  g.set(0, 1, 7, STAR); g.set(0, -1, 5, STAR); g.set(0, 1, 5, STAR); g.set(0, -1, 7, STAR);
  for (const s of [1, -1]) { g.ell(0, s * 26, -3, 0.8, 0.8, 0.8, STAR); g.set(0, s * 28, -3, STAR); g.set(0, s * 26, -5, STAR); g.set(0, s * 26, -1, STAR); }
  return g;
}

// ----------------------------------------------------------------------------------------- staffs and wands
function ashenCrook() {
  const g = G(0.05), BURNT = 0x2a2420, BURNT2 = 0x3a302a, EMBER = glow(0xff4a10), EMBER2 = glow(0xffa040);
  poleY(g, -30, 40, (y) => (H(0, y, 0) < 0.15 ? EMBER : y % 5 === 0 ? BURNT2 : BURNT));
  let p = [0, 40, 0];
  for (let k = 1; k <= 18; k++) { const a = (k / 18) * Math.PI * 1.3, q = [0, 40 + Math.sin(a) * 6, -Math.round((1 - Math.cos(a)) * 3.5)]; g.line(...p, ...q, k % 4 === 0 ? EMBER : BURNT); p = q; } // a shepherd's crook
  g.set(0, 41, -7, EMBER2); g.set(0, 40, -7, EMBER);
  return g;
}
function tidemoonStaff() {
  const g = G(0.05), DRIFT = 0xd8ccb0, DRIFTD = 0xa89c80, PEARL = glow(0xf4f0ff), PEARL2 = glow(0xd8d8f8);
  for (let y = -30; y <= 41; y++) { const bx = Math.round(Math.sin(y * 0.17) * 0.7); g.set(bx, y, 0, y % 6 === 0 ? DRIFTD : DRIFT); }
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; g.line(0, 41, 0, Math.cos(a) * 2.6, 45, Math.sin(a) * 2.6, DRIFTD); g.set(Math.round(Math.cos(a) * 2.6), 46, Math.round(Math.sin(a) * 2.6), DRIFT); } // claws round the pearl
  g.ell(0, 46.5, 0, 2.4, 2.4, 2.4, (x, y, z) => (x + z > 2 ? PEARL2 : PEARL));
  return g;
}
function starwellStaff() {
  const g = G(0.03), BK = 0x1a1a22, BKL = 0x3a3a4a, STARS = [glow(0xffffff), glow(0xa0c8ff), glow(0xc8a0ff)], WELL = glow(0x1a2050);
  poleY(g, -30, 41, (y) => (y % 9 === 0 ? BKL : BK));
  // a hollow ring with a well of stars inside it
  for (let i = 0; i < 32; i++) { const a = (i / 32) * TAU; g.set(0, Math.round(48 + Math.cos(a) * 5.5), Math.round(Math.sin(a) * 5.5), i % 8 === 0 ? BKL : BK); g.set(1, Math.round(48 + Math.cos(a) * 5.5), Math.round(Math.sin(a) * 5.5), BK); }
  for (let y = 44; y <= 52; y++) for (let z = -4; z <= 4; z++) if (Math.hypot(y - 48, z) < 4.4 && H(0, y, z) < 0.3) g.set(0, y, z, H(1, y, z) < 0.35 ? STARS[(y + z + 9) % 3] : WELL);
  g.line(0, 41, 0, 0, 43, 0, BKL);
  return g;
}
function aeonwell() {
  const g = G(0.02), WH = 0xf0ece0, WHD = 0xc8c0b0, WATER = glow(0x4a9ae8), WATER_L = glow(0x9ad0ff), BOLT = glow(0xfffbd0);
  poleY(g, -30, 41, (y) => (y % 8 === 0 ? WHD : WH));
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; g.line(0, 40, 0, Math.cos(a) * 3, 44, Math.sin(a) * 3, WHD); }
  // a sphere of water above its head, with a storm turning inside it
  const cy = 50;
  for (let x = -5; x <= 5; x++) for (let y = cy - 5; y <= cy + 5; y++) for (let z = -5; z <= 5; z++) { const d = Math.hypot(x, y - cy, z); if (d <= 4.8 && d > 3.9 && H(z, x, y) < 0.68) g.set(x, y, z, H(x, y, z) < 0.25 ? WATER_L : WATER); } // (gaps in the water, so the storm shows)
  let p = [0, cy + 3, 0];
  for (let k = 1; k <= 6; k++) { const q = [((k * 5) % 3) - 1, cy + 3 - k, (k & 1 ? 1 : -1)]; g.line(...p, ...q, BOLT); p = q; }
  g.ell(0, cy, 0, 1.6, 1.6, 1.6, (x, y, z) => (H(x, y, z) < 0.4 ? BOLT : glow(0x2a5ab0))); // the eye of the storm
  return g;
}
function quillwand() {
  const g = G(0.02), QUILL = 0xf0ece0, VANE = 0xe0dcd4, VANED = 0x9aa0a8, INK = 0x101828, INKG = glow(0x4a6ad0);
  poleZ(g, -3, 16, (z) => (z < 0 ? 0xc8b890 : QUILL));
  for (let z = 3; z <= 16; z++) { const w = Math.round(Math.sin(((z - 3) / 13) * Math.PI * 0.9 + 0.2) * 3); for (let y = 1; y <= w; y++) { g.set(0, y, z, (y + z) % 4 === 0 ? VANED : VANE); if (y < w) g.set(0, -y, z + 1, VANE); } }
  g.set(0, 0, -4, INK); g.set(0, 0, -5, INKG); // its nib, still inked
  return g;
}
function emberwand() {
  const g = G(0.02), GLASS = glow(0xc02a1a), GLASS_L = glow(0xff6a40), COAL = 0x2a1410, HOT = glow(0xffb040);
  poleZ(g, -2, 0, BRASS); g.box(-1, -1, -3, 1, 1, -3, BRASS);
  for (let z = 1; z <= 13; z++) for (const [x, y] of R5) g.set(x, y, z, x === 0 && y === 0 ? (z > 5 && z < 10 ? (z & 1 ? HOT : COAL) : GLASS) : z % 4 === 0 ? GLASS_L : GLASS);
  g.box(-1, -1, 14, 1, 1, 14, BRASS); g.set(0, 0, 15, HOT);
  return g;
}
function voidthorn() {
  const g = G(0.03), BK = 0x141218, BK2 = 0x2a2430, COLD = glow(0x9a80ff), BAND = 0x4a3a58;
  wrap(g, -3, 1, BK, BAND);
  g.ell(0, 0, -4.2, 1, 1, 1, BK2);
  // a black thorn grown into a wand: thick at the hand, bending as it thins, with thorns of its own along it
  for (let z = 2; z <= 16; z++) {
    const y = Math.round(Math.pow(z / 16, 2) * 3), thick = z < 9;
    g.set(0, y, z, z & 1 ? BK : BK2);
    if (thick) { g.set(1, y, z, BK); g.set(-1, y, z, BK2); g.set(0, y - 1, z, BK); }
    if (z % 4 === 1) { g.set(0, y + 1, z, BK2); g.set(0, y + 2, z + 1, BK); g.set(0, y + 3, z + 2, z > 8 ? COLD : BK2); }
    if (z % 4 === 3) { g.set(thick ? 2 : 1, y, z, BK2); g.set(thick ? 3 : 2, y, z + 1, BK); }
    if (z % 6 === 0) g.set(-1, y - 1, z, COLD);
  }
  g.set(0, 3, 17, COLD); g.set(0, 4, 17, COLD); g.set(0, 3, 18, glow(0xc8b8ff));
  return g;
}
function wordOfEnding() {
  const g = G(0.04), ST = 0x6a6a70, STD = 0x4a4a50, RUNE = glow(0xb070ff), GLYPH = glow(0xd8b0ff);
  for (let z = -3; z <= 15; z++) for (const [x, y] of z < 12 ? R5 : [[0, 0]]) g.set(x, y, z, x === 1 && z % 3 === 1 && z > 0 ? RUNE : H(x, y, z) < 0.3 ? STD : ST);
  g.ell(0, 0, 16, 1.2, 1.2, 1.2, STD);
  ringZ(g, 18, 3, (i) => (i % 2 ? GLYPH : null), 14); g.set(0, 0, 19, GLYPH); // the word, hanging in the air at its tip
  return g;
}

// ----------------------------------------------------------------------------------------- wraps and knuckles
// wraps: bands round the hand and wrist (|x| or |z| = 2), from the knuckles (-y) up the wrist; col(x, y, z)
function wraps(g, y0, y1, col) { for (let y = y0; y <= y1; y++) for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (Math.abs(x) === 2 || Math.abs(z) === 2) { const c = col(x, y, z); if (c != null) g.set(x, y, z, c); } }
function pilgrimsWraps() {
  const g = G(0.04), LIN = 0xe8e0c8, LIND = 0xc8bca0, INK = 0x3a2a1a, TAG = 0xd8c8a0;
  wraps(g, -3, 6, (x, y, z) => ((x + y * 2 + z) % 7 === 0 && Math.abs(z) === 2 ? INK : (y & 1) ? LIN : LIND));
  for (let k = 0; k <= 5; k++) g.set(-2, 6 + k, -2 - (k >> 1), k & 1 ? LIN : LIND); // a loose end
  g.box(-2, 11, -5, -2, 13, -4, TAG); g.set(-2, 12, -5, INK); // a prayer tag on it
  return g;
}
function tigerstripeWraps() {
  const g = G(0.04), OR = 0xe08a2a, ORD = 0xb86a1a, STRIPE = 0x1a1410, STUD = 0x8a8e96;
  wraps(g, -3, 6, (x, y, z) => (((y + Math.abs(x) - Math.abs(z)) % 4 === 0) ? STRIPE : (y & 1) ? OR : ORD));
  for (let x = -2; x <= 2; x += 2) g.set(x, -4, 2, STUD); g.set(-1, -4, 2, 0x5a5e66); g.set(1, -4, 2, 0x5a5e66); // the iron sewn into its knuckles
  return g;
}
function windwalkerWraps() {
  const g = G(0.03), GREY = 0xa8acb4, GREYL = 0xd0d4da, WISP = glow(0xe0ecf4);
  wraps(g, -3, 5, (x, y, z) => ((y + x) % 3 === 0 ? GREYL : GREY));
  for (const [sx, sz] of [[2, -2], [-2, -2]]) for (let k = 0; k <= 9; k++) g.set(sx, 5 + k, sz - Math.round(k * 0.6) - Math.round(Math.sin(k * 0.8)), k > 7 ? WISP : k & 1 ? GREYL : GREY); // tails trailing like smoke
  return g;
}
function hundredHandBindings() {
  const g = G(0.02), WH = 0xf4f0e4, GT = glow(0xffd860), SIG = glow(0xfff0a0), GHOST = glow(0xfff4c8);
  wraps(g, -4, 7, (x, y, z) => ((y + x + z) % 4 === 0 ? GT : WH));
  for (const [y, z] of [[1, 2], [3, 2], [2, 2]]) g.set(2, y, z, SIG); g.set(-2, 2, 2, SIG);
  // the afterimages of the hundred blows round the knuckles
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; g.set(Math.round(Math.cos(a) * 4), -5 - (i & 1), Math.round(Math.sin(a) * 4), i & 1 ? GHOST : GT); }
  for (let k = 0; k <= 6; k++) g.set(2, 7 + k, -2 - (k >> 1), k & 1 ? GT : WH);
  return g;
}
// knuckles: the ring round the fingers at y = -3, as folk.js knuckleGrid, built on
const knuckleRing = (g, c, cl) => { for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (Math.abs(x) === 2 || Math.abs(z) === 2) { g.set(x, -3, z, z === 2 ? cl : c); g.set(x, -2, z, c); } };
function ironLotus() {
  const g = G(), M = STEEL, ML = STEEL_L, MD = 0x5a6068, PINK = 0xd8a0b0;
  knuckleRing(g, MD, M);
  // a closed lotus over the fist, each petal a guard
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; for (let k = 0; k <= 4; k++) { const r = 3 - Math.round(k * 0.4); g.set(Math.round(Math.cos(a) * r), -3 - k, Math.round(Math.sin(a) * r) + 1, k === 4 ? ML : k === 3 ? PINK : M); } }
  g.set(0, -7, 1, ML); g.set(0, -8, 1, PINK);
  for (let x = -2; x <= 2; x++) for (const z of [-2, 2]) g.set(x, -1, z, MD); // a band round the palm
  return g;
}
function dragonfist() {
  const g = G(), BR = 0x8a2a14, BRL = 0xc04a20, TOOTH = glow(0xffc060), EYE = glow(0xffe040);
  knuckleRing(g, BR, BRL);
  // a dragon's jaws closing over the fist: the upper over the back of the hand, the lower under, teeth at the knuckles
  for (let x = -2; x <= 2; x++) for (let k = 0; k <= 5; k++) { g.set(x, -3 - k, 3, k > 3 ? BRL : BR); g.set(x, -3 - (k >> 1), -3, BR); }
  for (let x = -2; x <= 2; x += 2) { g.set(x, -9, 2, TOOTH); g.set(x, -6, -2, TOOTH); }
  for (const x of [3, -3]) { g.set(x, -4, 3, EYE); g.set(x, -3, 2, BR); g.set(x, -2, 3, BRL); g.set(x, -1, 4, BRL); } // eyes, and swept-back horns
  return g;
}
function mountainbreaker() {
  const g = G(), AD = 0x3a4048, ADL = 0x8a9ab8, ADD = 0x24304a, RIV = 0xb4b8c0;
  knuckleRing(g, ADD, AD);
  g.box(-4, -6, -3, 4, -4, 3, (x, y, z) => (Math.abs(x) === 4 || y === -6 ? ADL : AD)); // a heavy bar across the fist
  for (const x of [-3, 0, 3]) g.set(x, -6, 3, RIV); for (const x of [-3, 3]) g.set(x, -5, -3, RIV);
  return g;
}
function heavenshaker() {
  const g = G(0.02), GD = GOLD, GL = GOLD_L, CLOUD = 0x9aa0a8, CLOUDL = glow(0xd8e0e8), BOLT = glow(0xfff0a0);
  knuckleRing(g, GD, GL);
  for (let x = -2; x <= 2; x++) g.set(x, -4, 2, GL);
  // a crown of storm-clouds in grey crystal over the knuckles, and the lightning between them
  for (const [x, y, z, r] of [[-2, -6, 1, 1.6], [1, -7, 0, 1.9], [3, -6, 2, 1.4], [0, -6, 3, 1.3], [-1, -7, -2, 1.3]]) g.ell(x, y, z, r, r * 0.8, r, (xx, yy, zz) => (H(xx, yy, zz) < 0.35 ? CLOUDL : CLOUD));
  for (const [x, z] of [[-1, 2], [2, 1]]) for (let k = 0; k < 3; k++) g.set(x + (k & 1), -3 - k, z + 2, BOLT);
  return g;
}

// ----------------------------------------------------------------------------------------- katanas
// tsuka (grip) -9..0 with diamond wrap, kashira at -10, tsuba at z=1, habaki at 2, the curved blade 3..L
function katana(o) {
  const g = G(0.02);
  for (let z = -9; z <= 0; z++) for (const [x, y] of R5) g.set(x, y, z, ((z + (x + y) * 2) & 3) === 0 && x + y !== 0 ? o.ray : o.silk);
  g.ell(0, 0, -10.2, 1.1, 1.1, 0.8, o.kashira);
  o.tsuba(g);
  g.box(0, -1, 2, 0, 1, 2, o.habaki ?? BRASS);
  const L = o.L || 40;
  for (let z = 3; z <= L; z++) {
    const k = (z - 3) / (L - 3), lift = Math.round(k * k * 3.2), tip = L - z, hi = 1 + lift, lo = tip < 3 ? hi - tip : -1 + lift;
    for (let y = lo; y <= hi; y++) g.set(0, y, z, y === lo ? o.edge(z) : y === hi && tip > 0 ? o.spine : y === lo + 1 && o.hamon ? o.hamon(z) : o.body);
  }
  o.deco?.(g);
  return g;
}
function fallingPetal() {
  const PINK = 0xf0b0c4, PINKG = glow(0xffc8d8);
  return katana({
    silk: 0xe8d0d8, ray: 0xffffff, kashira: SILVER, body: 0xd2d8e0, spine: 0x8a8e96, edge: () => 0xf4f8ff, hamon: (z) => (z % 5 === 0 ? PINKG : z % 5 === 2 ? PINK : 0xe8eef4),
    tsuba: (g) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; g.ell(Math.cos(a) * 2, Math.sin(a) * 2, 1, 1.1, 1.1, 0.3, PINK); } g.set(0, 0, 1, 0xf8e070); }, // a five-petalled guard
    deco: (g) => { for (const [y, z] of [[4, 12], [5, 20], [6, 28]]) g.set(1, y, z, PINKG); }, // a petal or two, drifting
  });
}
function moonlessNight() {
  const TARN = 0x8a8478;
  return katana({
    silk: 0x101014, ray: 0x3a3a44, kashira: TARN, body: 0x101014, spine: 0x2a2a34, edge: () => 0xc8ccd8,
    tsuba: (g) => { for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) { const d = x * x + y * y; if (d <= 10 && !(Math.hypot(x - 1, y - 1) < 1.8)) g.set(x, y, 1, d >= 7 ? TARN : 0x5a564e); } }, // tarnished silver, a crescent cut from it
    habaki: TARN,
  });
}
function stormfall() {
  const BOLT = glow(0xfff0a0), BOLTB = glow(0x9ad8ff);
  return katana({
    silk: 0x2a3a6a, ray: 0xd8e0ea, kashira: 0x5a98b0, body: 0xa8e0f0, spine: 0x5a98b0, edge: (z) => (z % 6 === 0 ? BOLTB : 0xe8fbff), hamon: (z) => ((z >> 1) & 1 ? BOLT : 0xd8f0f8),
    tsuba: (g) => { for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) if (Math.max(Math.abs(x), Math.abs(y)) === 3 || (x === y && Math.abs(x) < 3)) g.set(x, y, 1, Math.abs(x) === 3 ? 0x5a98b0 : BOLTB); },
  });
}
function unreturningEdge() {
  const ICE = glow(0xc8f4ff), MIST = glow(0xe8fbff);
  return katana({
    L: 46, silk: 0xf4f4f0, ray: 0xb8c0cc, kashira: SILVER, body: 0xe8f4fa, spine: 0xa8c0d0, edge: () => ICE, hamon: (z) => (z % 4 === 0 ? MIST : 0xd8ecf4),
    tsuba: (g) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; for (let r = 0; r <= 3; r++) g.set(Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r), 1, r === 3 ? ICE : SILVER); } }, // a snowflake for a guard
    deco: (g) => { for (const [x, y, z] of [[1, 3, 16], [-1, 4, 24], [1, 5, 33], [-1, 6, 41], [0, 7, 45]]) g.set(x, y, z, MIST); },
  });
}

// ----------------------------------------------------------------------------------------- guns
// a musket's stock (z -15..0, dropping), its wooden fore-end and a barrel (y = 2) to z = bz
function musket(g, o) {
  for (let z = -15; z <= 0; z++) { const drop = Math.round(-z * 0.18), h = 1 + Math.round(-z * 0.12); for (let y = -drop - h; y <= 1 - drop; y++) g.set(0, y, z, z <= -14 ? o.butt : (y + z) % 5 === 0 ? o.woodD : o.wood); if (z > -12) g.set(1, -drop, z, o.inlay ?? o.woodD); }
  for (let z = 1; z <= o.fore; z++) { g.set(0, 1, z, z % 9 === 0 ? o.woodD : o.wood); g.set(0, 0, z, o.woodD); }
  for (let z = -1; z <= o.bz; z++) { g.set(0, 2, z, o.barrel(z)); g.set(1, 2, z, o.barrel2 ? o.barrel2(z) : o.barrel(z)); }
  g.box(1, 2, 0, 1, 3, 3, o.lock); g.set(0, 4, 0, o.lock); g.set(0, 4, -1, o.lock); g.set(0, 5, 0, o.hammer ?? o.lock);
  g.box(0, -2, 1, 0, -2, 4, o.guard); g.set(0, -1, 1, o.guard); g.set(0, -1, 4, o.guard); g.set(0, 0, 2, o.lock);
}
function longshot() {
  const g = G();
  musket(g, { wood: 0x8a6a42, woodD: 0x5a4028, butt: STEEL, fore: 44, bz: 58, barrel: (z) => (z % 8 === 0 ? STEEL_L : 0x5a6068), lock: 0x5a6068, guard: BRASS });
  for (const z of [16, 30, 44]) g.box(-1, 1, z, 1, 3, z, STEEL_L);
  g.set(0, 3, 57, STEEL_L); g.box(0, 3, 2, 0, 4, 4, 0x2a2a2a); g.set(0, 4, 8, 0x2a2a2a); // a sight down its long barrel
  return g;
}
function dragonmouth() {
  const g = G(), BR = 0x8a2a14, BRL = 0xc04a20, FIRE = glow(0xff7a20), TOOTH = 0xf0e0c0;
  musket(g, { wood: 0x4a2a1a, woodD: 0x2a1810, butt: BR, fore: 34, bz: 40, barrel: (z) => (z % 5 === 0 ? BRL : BR), lock: BRL, guard: BRL });
  // the muzzle cast as a dragon's open mouth, fire in its throat
  g.ell(0, 3, 42, 1.6, 1.6, 2, BR); g.ell(0, 1, 43, 1.2, 0.8, 2, BR);
  for (let z = 42; z <= 46; z++) { g.set(0, 5, z, BRL); g.set(0, 0, z, BR); }
  sparkle(g, [[0, 4, 46], [0, 1, 46], [1, 4, 45], [-1, 1, 45]], TOOTH);
  g.set(0, 3, 44, FIRE); g.set(0, 2, 44, FIRE); g.set(0, 3, 45, FIRE);
  for (const x of [1, -1]) { g.set(x * 2, 4, 41, glow(0xffe040)); g.set(x, 6, 40, BRL); g.set(x, 7, 39, BRL); }
  return g;
}
function silverWidow() {
  const g = G(), SIL = SILVER, SILD = 0x8a8e96, BLESS = glow(0xfff8e0), WD = 0x2a1a14;
  musket(g, { wood: 0x3a2418, woodD: WD, butt: SIL, fore: 36, bz: 46, barrel: (z) => ((z * 3) % 7 === 1 ? SILD : SIL), barrel2: (z) => (z % 4 === 0 ? 0xb8bcc8 : SIL), lock: SIL, guard: SIL, inlay: SIL });
  for (let z = 4; z <= 34; z += 5) g.set(1, 1, z, SIL); // silver chased along its stock
  g.set(0, 4, 42, BLESS); g.box(0, 3, 41, 0, 5, 41, BLESS); g.set(0, 4, 40, BLESS); // a little blessing at its muzzle
  return g;
}
function doomsayer() {
  const g = G(0.02), BK = 0x16141a, BK2 = 0x2a2630, BONEW = 0xd8d0c0, RUNE = glow(0xff3020), MUZ = glow(0xff6040);
  musket(g, { wood: BK2, woodD: BK, butt: BONEW, fore: 42, bz: 54, barrel: () => BK, barrel2: (z) => (z > 3 && z < 50 && (z % 3 !== 0) && H(1, 2, z) < 0.6 ? RUNE : BK), lock: 0x4a3a58, guard: BONEW, inlay: BONEW });
  // the barrel flares at its mouth like a herald's horn
  for (let z = 52; z <= 57; z++) { const r = 1 + (z - 52) * 0.4; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.set(Math.round(Math.cos(a) * r), 2 + Math.round(Math.sin(a) * r), z, z === 57 ? MUZ : BK2); } }
  return g;
}
// a pistol: its grip (y -4..1) angled back, a barrel (y = 2) to z = bz
function pistol(g, o) {
  for (let y = -5; y <= 1; y++) for (let z = -2 + Math.round(y * 0.3) - (o.wide && y > -4 && y < 0 ? 1 : 0); z <= Math.round(y * 0.3) + (o.wide && y > -4 && y < 0 ? 1 : 0); z++) g.set(0, y, z, o.grip(y, z));
  g.ell(0, -6, -2.4, 1, 1, 1, o.cap);
  for (let z = -1; z <= o.bz; z++) { g.set(0, 2, z, o.barrel(z)); g.set(0, 1, z, z < o.bz - 5 ? o.under : o.barrel(z)); }
  g.set(0, 3, o.bz - 1, o.barrel(0)); g.set(1, 2, 1, o.lock); g.set(0, 3, 0, o.lock);
  g.box(0, -1, 1, 0, -1, 3, o.guard); g.set(0, 0, 3, o.guard); g.set(0, 0, 2, o.lock);
}
function duelistsPride() {
  const g = G(0.02), PEARL = [0xf4f0f4, 0xe8f0f8, 0xf0e4f0];
  pistol(g, { grip: (y, z) => PEARL[(y + z + 9) % 3], cap: GOLD, bz: 17, barrel: (z) => (z % 5 === 0 ? GOLD_L : GOLD), under: GOLD_D, lock: GOLD_L, guard: GOLD_L });
  g.set(0, 4, -1, GOLD_L); g.set(0, 5, -1, GOLD_L); g.set(1, 2, 8, GOLD_L); g.set(1, 2, 12, GOLD_L);
  return g;
}
function hellcat() {
  const g = G(), RB = 0x3a1410, RED = 0x8a2a14, FIRE = glow(0xff7a20), EYE = glow(0xffe040);
  pistol(g, { grip: (y) => (y & 1 ? RB : 0x1a0a08), cap: RED, bz: 11, barrel: (z) => (z % 3 === 0 ? RED : RB), under: RB, lock: RED, guard: RED });
  for (let z = 9; z <= 12; z++) for (const [x, y] of [[1, 2], [-1, 2], [0, 3], [0, 1]]) g.set(x, y, z, RB); // a snub, flared barrel
  g.set(0, 2, 13, FIRE); g.set(0, 3, 12, FIRE);
  g.ell(0, 5, -1, 1, 1, 1, RED); g.set(1, 6, -2, RED); g.set(-1, 6, -2, RED); g.set(1, 5, 0, EYE); g.set(-1, 5, 0, EYE); // a cat's head on its hammer
  return g;
}
function gravecaller() {
  const g = G(), BI = 0x24222a, BI2 = 0x3a3842, BONEC = 0xd8d0c0, MUZ = glow(0x9a80ff);
  pistol(g, { wide: true, grip: (y, z) => (y === -2 && z === -1 ? BONEC : (y === -3 || y === -1) && z === -1 ? BONEC : BI), cap: BI2, bz: 15, barrel: (z) => (z % 4 === 0 ? BI2 : BI), under: BI, lock: BI2, guard: BI2 });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; g.set(Math.round(Math.cos(a) * 1.5), 2 + Math.round(Math.sin(a) * 1.5), 16, BI2); } // a bell's mouth
  g.set(0, 2, 16, MUZ);
  return g;
}
function sixfoldVerdict() {
  const g = G(0.02), WH = 0xf4f0e8, MUZ = glow(0xfff8e0), SCALE = glow(0xffe890);
  pistol(g, { grip: (y) => (y & 1 ? WH : 0xe0d8c8), cap: GOLD, bz: 2, barrel: () => GOLD, under: GOLD_D, lock: GOLD_L, guard: GOLD_L });
  // six barrels round a gold core
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, x = Math.round(Math.cos(a) * 1.6), y = 3 + Math.round(Math.sin(a) * 1.6); for (let z = 1; z <= 17; z++) g.set(x, y, z, z === 17 ? MUZ : z % 6 === 0 ? GOLD : WH); }
  for (let z = 1; z <= 17; z++) g.set(0, 3, z, GOLD_D);
  ringZ(g, 2, 2.6, GOLD, 16); ringZ(g, 12, 2.6, GOLD_L, 16);
  g.set(1, -2, -1, SCALE); g.set(1, -2, -3, SCALE); g.set(1, -1, -2, GOLD_L); g.set(1, -3, -2, GOLD_L); // a judge's scales on its grip
  return g;
}

// ----------------------------------------------------------------------------------------- throwing steel
// a star flat in the y-z plane round (0, 7): n points of length R, inner radius r; col(i, k) for point i at step k
function star(g, n, R, r, col, rot = 0) {
  for (let i = 0; i < n; i++) { const a = rot + (i / n) * TAU; for (let k = 0; k <= R * 2; k++) { const d = k / 2, w = d < r ? r : Math.max(0, (R - d) / (R - r)) * 1.2; for (let s = -w; s <= w; s += 0.5) { const y = Math.cos(a) * d - Math.sin(a) * s, z = Math.sin(a) * d + Math.cos(a) * s; g.set(0, Math.round(y), Math.round(7 + z), col(i, d, R)); } } }
}
function snowpetal() {
  const g = G(0.02), FR = 0xd8ecf8, FRL = glow(0xe8fbff), FRD = 0x8ab0c8;
  star(g, 6, 6, 1.2, (i, d, R) => (d > R - 1 ? FRL : d < 1.5 ? FRD : FR));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; for (const s of [1, -1]) { const b = a + s * 0.7; g.set(0, Math.round(Math.cos(a) * 3.5 + Math.cos(b) * 1.3), Math.round(7 + Math.sin(a) * 3.5 + Math.sin(b) * 1.3), FRL); } } // a snowflake's branches
  g.set(0, 0, 7, 0x1a2a3a);
  return g;
}
function crowFeathers() {
  const g = G(0.02), BK = 0x16141a, SHEEN = 0x3a2a5a, SH2 = 0x24303a;
  // three feather-blades fanned from the fingertips
  for (const [a, len] of [[-0.45, 10], [0, 12], [0.45, 10]]) for (let k = 0; k <= len; k++) { const w = k < 2 ? 0 : Math.round(Math.sin((k / len) * Math.PI) * 2); for (let s = -w; s <= w; s++) { const y = Math.sin(a) * k + Math.cos(a) * s * 0.7, z = Math.cos(a) * k - Math.sin(a) * s * 0.7; g.set(0, Math.round(y), Math.round(z), s === 0 ? SH2 : (k + s) % 3 === 0 ? SHEEN : BK); } }
  return g;
}
function thunderLotus() {
  const g = G(0.02), MI = 0xa8e0f0, MIL = 0xe8fbff, BOLT = glow(0x80d8ff);
  star(g, 8, 6, 1.4, (i, d, R) => (d > R - 1 ? MIL : i & 1 ? MI : 0x7ac0d8), 0.2);
  for (let i = 0; i < 8; i++) { const a = 0.2 + ((i + 0.5) / 8) * TAU; g.set(0, Math.round(Math.cos(a) * 3), Math.round(7 + Math.sin(a) * 3), 0x5a98b0); }
  g.ell(0, 0, 7, 0.5, 1.2, 1.2, BOLT); g.set(1, 0, 7, BOLT); g.set(-1, 0, 7, BOLT);
  return g;
}
function myriadStar() {
  const g = G(0.02), GD = GOLD, GL = glow(0xfff0a0), ARC = glow(0xc080ff);
  star(g, 12, 7, 1.6, (i, d, R) => (d > R - 1 ? GL : i & 1 ? GOLD_L : GD));
  star(g, 12, 4.5, 1.2, () => GOLD_D, Math.PI / 12);
  g.ell(0, 0, 7, 0.6, 1.4, 1.4, ARC); g.set(1, 0, 7, ARC); g.set(-1, 0, 7, ARC);
  return g;
}
// a kunai: its ring at z -7, a grip, a leaf blade from z 1 to L, half-width w
function kunai(g, o) {
  const rr = o.ring || 2;
  for (let a = 0; a < 14; a++) { const t = (a / 14) * TAU; g.set(0, Math.round(Math.sin(t) * rr), -5 - rr + Math.round(Math.cos(t) * rr), o.ringCol(a)); }
  wrap(g, -4, 0, o.gripA, o.gripB);
  edge(g, 1, o.L, taper(o.L, o.w, o.tip), o.col, (y) => y === 0);
}
function shadowstitch() {
  const g = G(), BK = 0x141218, BK2 = 0x2a2430, SHADOW = glow(0x5a3a8a);
  kunai(g, { ringCol: (a) => (a & 1 ? SHADOW : BK), gripA: BK, gripB: 0x3a2a4a, L: 14, w: 2, tip: 7, col: (y, z, lo, hi) => (Math.abs(y) === hi ? BK2 : BK) });
  for (let k = 0; k <= 8; k++) g.set(0, Math.round(Math.sin(k * 0.7) * 1.5), -10 - k, k > 6 ? SHADOW : BK2); // a stitch of shadow, trailing from its ring
  return g;
}
function ghostNeedle() {
  const g = G(0.02), GH = glow(0xd8f0ff), GHD = 0xa8c8d8;
  kunai(g, { ringCol: () => SILVER, gripA: 0x8a9aa8, gripB: 0xd8e0ea, L: 17, w: 1, tip: 12, col: (y, z) => (y === 0 ? (z & 1 ? GH : GHD) : H(0, y, z) < 0.5 ? GH : null) });
  return g;
}
function hellfireKunai() {
  const g = G(), HOT = [glow(0xffe080), glow(0xffa040), glow(0xff5a20), 0x8a2a14];
  kunai(g, { ringCol: (a) => (a & 1 ? IRON : 0x3a3a42), gripA: BLACK, gripB: 0x3a1a14, L: 15, w: 2, tip: 7, col: (y, z, lo, hi) => HOT[Math.min(3, Math.floor((z / 15) * 3) + (Math.abs(y) === hi ? 0 : 1))] });
  g.set(0, 0, 16, HOT[0]);
  return g;
}
function moonlessStep() {
  const g = G(0.02), BK = 0x101014, RIM = glow(0x9a60ff), DARK = 0x05050a, EDGE = glow(0xc0a0ff);
  kunai(g, { ring: 3, ringCol: (a) => (a & 1 ? RIM : 0x3a2a4a), gripA: BK, gripB: 0x2a2430, L: 16, w: 2, tip: 8, col: (y, z, lo, hi) => (Math.abs(y) === hi ? EDGE : BK) });
  g.ell(0, 0, -8, 0.4, 1.8, 1.8, DARK); // the scrap of darkness its ring holds
  return g;
}

// ----------------------------------------------------------------------------------------- whips
// the lash: n steps from the grip, hanging in a slack curve to -y; col(i, t)
function lash(g, n, len, drop, col, each) {
  for (let i = 0; i <= n; i++) { const t = i / n, z = 3 + Math.round(t * len), y = -Math.round(t * t * drop - Math.sin(t * 5) * 1.5); g.set(0, y, z, col(i, t)); each?.(i, t, y, z); }
}
function briarlash() {
  const g = G(0.04), GR = 0x3a6a2a, GRD = 0x2a4a1e, THORN = 0xb8c890, LEAF = 0x5a9a3a;
  wrap(g, -6, 2, WOOD_D, WOOD); g.ell(0, 0, -7.5, 1.2, 1.2, 1.2, WOOD_D);
  lash(g, 48, 22, 17, (i) => ((i >> 1) & 1 ? GR : GRD), (i, t, y, z) => { if (i % 4 === 1) g.set(0, y + 1, z, THORN); if (i % 4 === 3) g.set(1, y, z, THORN); if (i % 11 === 5) { g.set(-1, y, z, LEAF); g.set(-1, y + 1, z + 1, LEAF); } });
  return g;
}
function stormlash() {
  const g = G(0.02), W = 0xc8d0dc, WD = 0x8a94a8, SP = glow(0x9ad8ff), TIP = glow(0xffffff);
  wrap(g, -6, 2, 0x2a3a5a, SILVER); g.ell(0, 0, -7.5, 1.2, 1.2, 1.2, SILVER);
  lash(g, 46, 22, 16, (i, t) => (t > 0.95 ? TIP : i % 6 === 0 ? SP : i & 1 ? W : WD), (i, t, y, z) => { if (i % 9 === 4) g.set(1, y + 1, z, SP); });
  return g;
}
function hellchain() {
  const g = G(), HOT = glow(0xff5020), HOT2 = 0xa02010, CORE = glow(0xffa040);
  wrap(g, -6, 2, BLACK, 0x3a3a42); g.ell(0, 0, -7.5, 1.3, 1.3, 1.3, IRON);
  lash(g, 44, 21, 15, (i) => (i & 2 ? HOT : HOT2), (i, t, y, z) => { if (i % 4 === 0) { g.set(1, y, z, i % 8 === 0 ? CORE : HOT2); g.set(-1, y, z, HOT2); } });
  return g;
}
function dominionLeash() {
  const g = G(0.02), CORD = glow(0xffd860), CORDD = GOLD, GEM = glow(0xc080ff);
  wrap(g, -6, 2, 0x4a1a5a, GOLD); g.ell(0, 0, -7.6, 1.3, 1.3, 1.3, GOLD);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; g.set(Math.round(Math.cos(a) * 1.4), Math.round(Math.sin(a) * 1.4), -9, GOLD_L); } // a little crown for a pommel
  let end = null;
  lash(g, 52, 26, 18, (i) => (i & 1 ? CORD : CORDD), (i, t, y, z) => { end = [y, z]; });
  // the collar's clasp at its tip
  const [ey, ez] = end;
  for (let a = 0; a < 12; a++) { const t = (a / 12) * TAU; g.set(Math.round(Math.cos(t) * 2.2), ey - 2 + Math.round(Math.sin(t) * 2.2), ez, GOLD_L); }
  g.set(0, ey - 4, ez, GEM);
  return g;
}

// ----------------------------------------------------------------------------------------- instruments
function nightingaleFlute() {
  const g = G(0.02), SIL = 0xd8dce4, SILL = 0xf4f8ff, KEY = glow(0xc8e0ff), BIRD = 0x8a6a4a, BIRDL = 0xc8a882;
  for (let z = -8; z <= 28; z++) { g.set(0, 0, z, SIL); g.set(0, 1, z, (z & 3) === 0 ? SILL : SIL); }
  for (const z of [6, 9, 12, 15, 18, 21]) g.set(1, 0, z, KEY);
  g.set(1, 0, 25, 0x1a1a1e); g.box(-1, 0, 27, 1, 1, 28, SILL);
  // a nightingale perched at its end
  g.ell(0, 3.5, 24, 1, 1.4, 1.8, BIRD); g.ell(0, 5, 26, 0.8, 0.9, 0.9, BIRD); g.set(0, 5, 27.5, 0xc8a040); g.set(1, 5, 26, 0x101010); g.set(-1, 5, 26, 0x101010);
  for (let k = 0; k < 3; k++) g.set(0, 3 + k, 21 - k, BIRDL); g.set(0, 2, 24, BIRDL);
  return g;
}
function earthsongDrum() {
  const g = G(0.04), SHELL = 0x5a4a3a, SKIN = 0x7a6a52, SKIND = 0x5a4a38, STONE = 0x8a8a8a, ROOT = 0x4a3a22, RUNE = glow(0xffb050);
  const R = 9, cz = R + 1, depth = 5;
  for (let y = -10; y <= 10; y++) for (let z = 0; z <= cz + 10; z++) {
    const r = Math.hypot(y, z - cz);
    if (r > R + 0.5) continue;
    const ring = r > R - 0.9;
    for (let x = -depth; x <= depth; x++) {
      if (ring) g.set(x, y, z, (x + y + z) % 5 === 0 ? STONE : SHELL);
      else if (Math.abs(x) === depth) g.set(x, y, z, Math.abs(y) < 1 && Math.abs(z - cz) < 5 || Math.abs(z - cz) < 1 && Math.abs(y) < 5 ? RUNE : H(x, y, z) < 0.2 ? SKIND : SKIN);
    }
  }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; for (let x = -depth; x <= depth; x += 2) g.set(x, Math.round(Math.cos(a + x * 0.2) * (R + 1)), Math.round(cz + Math.sin(a + x * 0.2) * (R + 1)), ROOT); } // roots holding the shell
  return g;
}
function dawnsongLyre() {
  const g = G(0.02), STR = [glow(0xffc8a0), glow(0xffe0b0), glow(0xffb0c0)], SUN = glow(0xfff0a0);
  g.box(-1, -4, -1, 1, 4, 4, GOLD_D);
  for (const s of [-1, 1]) { for (let z = 4; z <= 20; z++) { const t = (z - 4) / 16, y = s * (4 + Math.round(Math.sin(t * Math.PI) * 2.5)); g.set(0, y, z, GOLD); g.set(-1, y, z, GOLD_D); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; g.set(0, s * 6 + Math.round(Math.cos(a) * 2), 22 + Math.round(Math.sin(a) * 2), i & 1 ? SUN : GOLD_L); } g.set(0, s * 6, 22, SUN); } // a sun on each arm
  g.box(0, -5, 19, 0, 5, 20, GOLD_L);
  for (let y = -3; y <= 3; y += 2) for (let z = 5; z <= 18; z++) g.set(1, y, z, STR[((y + 3) >> 1) % 3]);
  return g;
}
function choirOfWorld() {
  const g = G(0.02), DW = 0x2a1a24, DWL = 0x4a2a3a, STR = glow(0xe8f0ff), STR2 = glow(0xb8d0ff), STAR = glow(0xfff4c0);
  for (let z = -2; z <= 36; z++) { g.set(0, 0, z, DW); g.set(-1, 0, z, DW); if (z % 9 === 0) g.set(1, 0, z, STAR); }
  const neck = (y) => 36 - Math.round(y * 0.45 + Math.sin((y / 19) * Math.PI) * 2.5);
  for (let y = 0; y <= 19; y++) { g.set(0, y, neck(y), DWL); g.set(0, y, neck(y) + 1, DW); if (y % 4 === 2) g.set(0, y, neck(y) + 2, STAR); }
  for (let k = 0; k <= 32; k++) { const y = 2 + Math.round(k * 17 / 32), z = 1 + k; for (let x = -2; x <= 1; x++) g.set(x, y, z, x === -2 ? DWL : H(x, y, z) < 0.08 ? STAR : DW); }
  for (let y = 4; y <= 18; y += 2) { const zb = 1 + Math.round((y - 2) * 32 / 17) + 1, zt = neck(y) - 1; for (let z = zb; z <= zt; z++) g.set(0, y, z, (y >> 1) & 1 ? STR : STR2); }
  return g;
}

// id → { build, fx: affinities shown (render/weaponfx.js), col: its own glow, world: a World Item }
export const LEGEND_MODELS = {
  mirrorfang: { build: mirrorfang, fx: ['glint'], col: 0xffffff },
  widows_kiss: { build: widowsKiss, fx: ['poison'], col: 0x60e070 },
  last_breath: { build: lastBreath, fx: ['dark', 'cold'], col: 0xbfe8ff },
  last_thread: { build: lastThread, fx: ['dark', 'blood'], col: 0xf0f4ff, world: true },
  noon_gladius: { build: noonGladius, fx: ['holy'], col: 0xfff0a0 },
  tidecaller: { build: tidecaller, fx: ['water', 'cold'], col: 0xc0f4ff },
  wyrmtongue: { build: wyrmtongue, fx: ['fire'], col: 0xff7040 },
  evernoon: { build: evernoon, fx: ['holy', 'star'], col: 0xffe070, world: true },
  vow_of_ash: { build: vowOfAsh, fx: ['fire'], col: 0xff6020 },
  stormsplitter: { build: stormsplitter, fx: ['lightning'], col: 0x60c8ff },
  kingsmourn: { build: kingsmourn, fx: ['dark', 'blood'], col: 0xc01830 },
  skyrender: { build: skyrender, fx: ['lightning', 'star'], col: 0x8ad0ff, world: true },
  gravewarden: { build: gravewarden, fx: ['holy'], col: 0xfff4c0 },
  titanbone: { build: titanbone, fx: ['glint'], col: 0xf4ecd8 },
  cindercrown: { build: cindercrown, fx: ['fire'], col: 0xff8a30 },
  worldsunder: { build: worldsunder, fx: ['fire', 'glint'], col: 0xff9a40, world: true },
  hearthguard: { build: edgeDown(hearthguard), fx: ['fire'], col: 0xff8a30 },
  rimefang_hatchet: { build: edgeDown(rimefangHatchet), fx: ['cold'], col: 0xb8f0ff },
  bloodroot: { build: edgeDown(bloodroot), fx: ['blood', 'nature'], col: 0xc01020 },
  homeward_moon: { build: edgeDown(homewardMoon), fx: ['cold', 'star'], col: 0xc0e0ff, world: true },
  thornbark: { build: edgeDown(thornbark), fx: ['nature', 'blood'], col: 0x8ac060 },
  warlords_due: { build: edgeDown(warlordsDue), fx: ['glint'], col: 0xf8e070 },
  skullfire: { build: edgeDown(skullfire), fx: ['fire', 'fear'], col: 0xffa030 },
  kingsfall: { build: edgeDown(kingsfall), fx: ['dark'], col: 0xb070ff, world: true },
  ironwake: { build: ironwake, fx: ['glint'], col: 0x8a9ab8 },
  avalanche: { build: avalanche, fx: ['cold'], col: 0xbff4ff },
  red_harvest: { build: edgeDown(redHarvest), fx: ['blood'], col: 0xd02030 },
  red_tithe: { build: edgeDown(redTithe), fx: ['blood', 'dark'], col: 0xff3040, world: true },
  pilgrims_mercy: { build: pilgrimsMercy, fx: ['holy'], col: 0xfff0a0 },
  thundercall: { build: thundercall, fx: ['lightning'], col: 0x80d0ff },
  reliquary_mace: { build: reliquaryMace, fx: ['holy'], col: 0xc8e8ff },
  last_toll: { build: lastToll, fx: ['sonic', 'holy'], col: 0xfff0c0, world: true },
  oakheart_cudgel: { build: oakheart, fx: ['nature'], col: 0x70e070 },
  giants_knucklebone: { build: giantsKnucklebone, fx: ['glint'], col: 0xf4ecd8 },
  starfall_cudgel: { build: starfallCudgel, fx: ['arcane', 'star'], col: 0xc0a0ff },
  mountains_root: { build: mountainsRoot, fx: ['nature', 'glint'], col: 0xffb050, world: true },
  herons_bill: { build: heronsBill, fx: ['glint'], col: 0xf4f8ff },
  stormlance: { build: stormlance, fx: ['lightning'], col: 0x60c0ff },
  dragonsbane_pike: { build: dragonsbanePike, fx: ['cold'], col: 0x9ae8ff },
  starpiercer: { build: starpiercer, fx: ['star', 'arcane'], col: 0xfffbe8, world: true },
  watchmans_vigil: { build: watchmansVigil, fx: ['glint'], col: 0xffd070 },
  crescent_moon: { build: crescentMoon, fx: ['cold', 'star'], col: 0xeef6ff },
  headsmans_moon: { build: headsmansMoon, fx: ['blood', 'dark'], col: 0xe8ecf4 },
  horizon_reaper: { build: horizonReaper, fx: ['fire'], col: 0xffc060, world: true },
  sparrowhawk: { build: sparrowhawk, fx: ['glint'], col: 0xe8e0c8 },
  nightjar: { build: nightjar, fx: ['dark'], col: 0x9a60ff },
  galeharp: { build: galeharp, fx: ['sonic'], col: 0xe8f4ff },
  hundredwind: { build: hundredwind, fx: ['lightning', 'sonic'], col: 0xc8f0ff, world: true },
  yewheart: { build: yewheart, fx: ['nature'], col: 0x8ac060 },
  emberfletch: { build: emberfletch, fx: ['fire'], col: 0xff8a30 },
  moonsilver_longbow: { build: moonsilverLongbow, fx: ['holy', 'star'], col: 0xd8ecff },
  farstar: { build: farstar, fx: ['holy', 'star'], col: 0xfff4c0, world: true },
  ashen_crook: { build: ashenCrook, fx: ['fire'], col: 0xff4a10 },
  tidemoon_staff: { build: tidemoonStaff, fx: ['water', 'arcane'], col: 0xf4f0ff },
  starwell_staff: { build: starwellStaff, fx: ['star', 'arcane'], col: 0xa0c8ff },
  aeonwell: { build: aeonwell, fx: ['water', 'lightning'], col: 0x9ad0ff, world: true },
  quillwand: { build: quillwand, fx: ['arcane'], col: 0x4a6ad0 },
  emberwand: { build: emberwand, fx: ['fire'], col: 0xff6a40 },
  voidthorn: { build: voidthorn, fx: ['dark', 'cold'], col: 0x9a80ff },
  word_of_ending: { build: wordOfEnding, fx: ['arcane', 'dark'], col: 0xb070ff, world: true },
  pilgrims_wraps: { build: pilgrimsWraps, fx: ['holy'], col: 0xfff4d8 },
  tigerstripe_wraps: { build: tigerstripeWraps, fx: ['blood'], col: 0xe08a2a },
  windwalker_wraps: { build: windwalkerWraps, fx: ['glint'], col: 0xe0ecf4 },
  hundred_hand_bindings: { build: hundredHandBindings, fx: ['holy', 'star'], col: 0xffd860, world: true },
  iron_lotus: { build: ironLotus, fx: ['glint'], col: 0xf0d0d8 },
  dragonfist: { build: dragonfist, fx: ['fire'], col: 0xffc060 },
  mountainbreaker: { build: mountainbreaker, fx: ['glint'], col: 0x8a9ab8 },
  heavenshaker: { build: heavenshaker, fx: ['lightning'], col: 0xfff0a0, world: true },
  falling_petal: { build: fallingPetal, fx: ['blood', 'glint'], col: 0xffc8d8 },
  moonless_night: { build: moonlessNight, fx: ['dark'], col: 0xc8ccd8 },
  stormfall_katana: { build: stormfall, fx: ['lightning'], col: 0xfff0a0 },
  unreturning_edge: { build: unreturningEdge, fx: ['cold', 'glint'], col: 0xc8f4ff, world: true },
  longshot: { build: longshot, fx: ['glint'], col: 0xd2d8e0 },
  dragonmouth: { build: dragonmouth, fx: ['fire'], col: 0xff7a20 },
  silver_widow: { build: silverWidow, fx: ['holy'], col: 0xfff8e0 },
  doomsayer: { build: doomsayer, fx: ['fire', 'dark'], col: 0xff3020, world: true },
  duelists_pride: { build: duelistsPride, fx: ['glint'], col: 0xf8e070 },
  hellcat: { build: hellcat, fx: ['fire'], col: 0xff7a20 },
  gravecaller: { build: gravecaller, fx: ['dark', 'fear'], col: 0x9a80ff },
  sixfold_verdict: { build: sixfoldVerdict, fx: ['holy', 'glint'], col: 0xfff8e0, world: true },
  snowpetal_star: { build: snowpetal, fx: ['cold'], col: 0xe8fbff },
  crow_feathers: { build: crowFeathers, fx: ['dark'], col: 0x8a6ac0 },
  thunder_lotus: { build: thunderLotus, fx: ['lightning'], col: 0x80d8ff },
  myriad_star: { build: myriadStar, fx: ['arcane', 'star'], col: 0xfff0a0, world: true },
  shadowstitch: { build: shadowstitch, fx: ['dark', 'nature'], col: 0x5a3a8a },
  ghost_needle: { build: ghostNeedle, fx: ['glint'], col: 0xd8f0ff },
  hellfire_kunai: { build: hellfireKunai, fx: ['fire'], col: 0xffa040 },
  moonless_step: { build: moonlessStep, fx: ['dark'], col: 0x9a60ff, world: true },
  briarlash: { build: briarlash, fx: ['nature', 'blood'], col: 0x8ac060 },
  stormlash: { build: stormlash, fx: ['lightning'], col: 0x9ad8ff },
  hellchain: { build: hellchain, fx: ['fire'], col: 0xff5020 },
  dominion_leash: { build: dominionLeash, fx: ['arcane'], col: 0xffd860, world: true },
  nightingale_flute: { build: nightingaleFlute, fx: ['sonic'], col: 0xc8e0ff },
  earthsong_drum: { build: earthsongDrum, fx: ['sonic', 'nature'], col: 0xffb050 },
  dawnsong_lyre: { build: dawnsongLyre, fx: ['sonic', 'holy'], col: 0xffe0b0 },
  choir_of_world: { build: choirOfWorld, fx: ['sonic', 'star'], col: 0xe8f0ff, world: true },
  ...NEW_LEGEND_MODELS, // the class overhaul's eight new kinds
};
