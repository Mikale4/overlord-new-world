// The models of the class overhaul's 24 Legends and 8 World weapons (data/newlegends.js): scepters, rapiers, scythes,
// javelins, warhammers, crystal orbs, grimoires and war fans, each with a shape of its own, in the hand frame of
// render/newarms.js (the grip at the origin, the rest along +z, edges up and down (y); an orb and a grimoire held up on
// the palm, +z up; a fan is one of its pair). render/legend_models.js takes them in. All the looks are this game's own.
import { VX } from './vox.js';

const glow = VX.glow, TAU = Math.PI * 2, H = VX.hash3;
const GOLD_D = 0x9a7414, GOLD = 0xd4a82a, GOLD_L = 0xf8e070, SILVER = 0xd8dce4, SILVER_D = 0x8a8e96, BRASS = 0xb08a3a;
const LEATHER = 0x4a2e1c, LEATHER_L = 0x6a4a2e, BONE = 0xe8dcc0, BONE_D = 0xb8a888, WOOD = 0x6a4a2a, WOOD_D = 0x3a2414, WOOD_L = 0x8a6a42;
const IRON = 0x5a5e66, STEEL = 0xa4aab4, STEEL_L = 0xd2d8e0, BLACK = 0x16141a;
const G = (jit = 0.03) => { const g = new VX.Grid(); g.jit = jit; return g; };
const R5 = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
const wrap = (g, z0, z1, a, b, every = 1) => { for (let z = z0; z <= z1; z++) for (const [x, y] of R5) g.set(x, y, z, Math.floor((z - z0) / every) & 1 ? a : b); };
const pole = (g, z0, z1, col) => { for (let z = z0; z <= z1; z++) g.set(0, 0, z, typeof col === 'function' ? col(z) : col); };
const ringZ = (g, z, r, col, n = 28) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU; g.set(Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r), z, typeof col === 'function' ? col(i) : col); } };
const ringX = (g, cy, cz, r, col, n = 32, x = 0) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU; g.set(x, Math.round(cy + Math.cos(a) * r), Math.round(cz + Math.sin(a) * r), typeof col === 'function' ? col(i) : col); } };

// ----------------------------------------------------------------------------------------- scepters
function almonersRod() {
  const g = G(0.02), W = 0xf0f2f6;
  pole(g, -9, 15, (z) => (z % 6 === 0 ? SILVER_D : SILVER)); wrap(g, -6, 0, 0x5a4a3a, 0x7a6850); g.ell(0, 0, -10, 1.2, 1.2, 1.2, SILVER_D);
  // the alms bowl on its head, worn smooth, with coins in it
  for (let z = 16; z <= 21; z++) { const r = 1.4 + Math.sqrt(z - 15.5) * 1.75; ringZ(g, z, r, z === 21 ? W : (i) => (i % 9 === 0 ? SILVER_D : SILVER), 40); }
  g.ell(0, 0, 16, 1.6, 1.6, 0.8, SILVER_D);
  for (const [x, y, z] of [[0, 0, 19], [2, 1, 19], [-2, 1, 19], [0, -2, 19], [1, 2, 20], [-1, -1, 20], [2, -1, 20], [0, 1, 21]]) { g.set(x, y, z, GOLD_L); g.set(x + 1, y, z, GOLD); }
  g.set(0, 1, 22, glow(0xffe890));
  return g;
}
function morningtide() {
  const g = G(0.02), SUN = glow(0xffc850), RAY = glow(0xfff0a0), SEA = 0x8a3a5a, SEA_L = 0xc86a6a;
  pole(g, -9, 14, (z) => (z & 1 ? GOLD : GOLD_D)); wrap(g, -6, 0, 0x7a2a3a, 0xa04a4a); g.ell(0, 0, -10, 1.3, 1.3, 1.3, GOLD_L);
  for (const z of [4, 9]) g.ell(0, 0, z, 1.4, 1.4, 0.7, GOLD_L);
  // half a sun coming up over a rose horizon
  for (let y = -7; y <= 7; y++) for (let z = 15; z <= 17; z++) g.set(0, y, z, z === 17 && (y & 1) ? SEA_L : SEA);
  for (let y = -4; y <= 4; y++) for (let z = 18; z <= 22; z++) if (Math.hypot(y, z - 17.5) <= 4.4) { g.set(0, y, z, SUN); g.set(1, y, z, Math.hypot(y, z - 17.5) < 3 ? RAY : SUN); g.set(-1, y, z, Math.hypot(y, z - 17.5) < 3 ? RAY : SUN); }
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI, n = i & 1 ? 2 : 4; for (let k = 0; k < n; k++) g.set(0, Math.round(Math.cos(a) * (6 + k)), 17.5 + Math.round(Math.sin(a) * (6 + k)), k === n - 1 ? RAY : GOLD_L); }
  return g;
}
function mercyUnasked() {
  const g = G(0.02), IV = 0xf4f0e6, IVD = 0xd0c8b8, LIGHT = glow(0xfff8e0), PINK = glow(0xffc8d0);
  pole(g, -9, 15, (z) => (z % 5 === 0 ? IVD : IV)); wrap(g, -6, 0, 0xc8d8e8, 0x9ab0c8); g.ell(0, 0, -10, 1.2, 1.2, 1.2, PINK);
  g.ell(0, 0, 15, 1.7, 2.4, 1, IVD);
  // two open hands, palms up and out, with a light resting between them
  for (const s of [-1, 1]) {
    for (let k = 0; k <= 3; k++) g.box(-1, s * (2 + k), 16 + k, 1, s * (3 + k), 17 + k, IV);
    for (let f = -1; f <= 1; f++) for (let k = 0; k <= 4 - Math.abs(f); k++) g.set(f, s * (6 + Math.round(k * 0.4)), 20 + k, k > 2 ? IV : IVD);
    g.set(2, s * 4, 19, IV); g.set(2, s * 4, 20, IV); // a thumb
  }
  g.ell(0, 0, 22, 1.8, 1.8, 1.8, LIGHT); g.set(0, 0, 25, PINK); g.set(0, 0, 26, LIGHT);
  return g;
}
function firstMorning() {
  const g = G(0.015), PALE = 0xfff0c0, ROSE = 0xffc8b0, DROP = glow(0xffffff), DAWN = glow(0xffe090), SKY = glow(0xffc0a0);
  pole(g, -11, 17, (z) => (z % 4 === 0 ? ROSE : PALE)); wrap(g, -7, 0, 0xf4d8a0, 0xffffff);
  g.ell(0, 0, -12.5, 1.5, 1.5, 1.5, DAWN);
  for (let i = 0; i <= 40; i++) { const a = i * 0.5, z = 2 + i * 0.36; g.set(Math.round(Math.cos(a) * 1.5), Math.round(Math.sin(a) * 1.5), Math.round(z), i % 3 ? GOLD_L : SKY); } // a vine of gold, climbing
  // eight petals of a crown, opening, and the drop of the first light held over them
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; for (let k = 0; k <= 8; k++) { const r = 1.4 + Math.sin((k / 8) * Math.PI * 0.72) * (i & 1 ? 4 : 5.6); g.set(Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r), 17 + k, k > 6 ? DAWN : k > 3 ? GOLD_L : PALE); } }
  g.ell(0, 0, 24, 2.2, 2.2, 2.6, DROP); g.set(0, 0, 28, DROP); g.set(0, 0, 29, DAWN);
  ringZ(g, 24, 7.6, (i) => (i % 3 === 0 ? DROP : i % 3 === 1 ? DAWN : null), 36);
  return g;
}

// ----------------------------------------------------------------------------------------- rapiers
// the needle itself, z 4 to z1: col(z) for the core, ridge(z) for its upper edge
const needle = (g, z1, col, ridge) => { for (let z = 4; z <= z1; z++) { g.set(0, 0, z, typeof col === 'function' ? col(z) : col); const r = ridge?.(z); if (r != null) g.set(0, 1, z, r); } };
const knuckleBow = (g, c, c2 = c) => { for (let i = 0; i <= 16; i++) { const t = i / 16; g.set(0, -Math.round(1 + Math.sin(t * Math.PI) * 4.4), Math.round(1 - t * 8), i & 1 ? c : c2); } };
function civilAnswer() {
  const g = G(0.02);
  wrap(g, -6, 0, 0x2a2a34, 0x4a4a58); g.ell(0, 0, -7.6, 1.4, 1.4, 1.4, STEEL);
  // a plain deep cup, polished, and straight quillons
  for (let k = 0; k <= 4; k++) ringZ(g, 1 + k, 4.4 - Math.pow(4 - k, 1.6) * 0.32, k === 4 ? STEEL_L : STEEL, 40);
  g.ell(0, 0, 1, 2.6, 2.6, 0.6, SILVER_D);
  g.box(0, -9, 1, 0, 9, 1, STEEL_L); g.ell(0, 9, 1, 0.8, 0.8, 0.8, STEEL); g.ell(0, -9, 1, 0.8, 0.8, 0.8, STEEL);
  needle(g, 45, (z) => (z > 41 ? 0xffffff : STEEL_L), (z) => (z < 26 ? STEEL : null));
  g.box(0, -1, 6, 0, -1, 11, 0x8a1a2a); // one line of red enamel at the root of it
  return g;
}
function swallowtail() {
  const g = G(0.02), B = 0x2a3a6a, BL = 0x4a6ab0, WH = 0xf0f4fa;
  wrap(g, -6, 0, 0x1a2040, B); g.ell(0, 0, -7.5, 1.1, 1.1, 1.5, WH);
  // wings for a guard, swept back
  for (const s of [-1, 1]) for (let k = 0; k <= 9; k++) { const z = 2 - Math.round(k * k * 0.09); g.set(0, s * (1 + k), z, BL); g.set(0, s * (1 + k), z - 1, B); if (k < 7) g.set(0, s * (1 + k), z - 2, B); if (k > 7) g.set(0, s * (1 + k), z - 2, WH); }
  g.ell(0, 0, 2, 1.4, 1.4, 1.2, WH);
  needle(g, 38, (z) => (z & 7 ? WH : BL), (z) => (z < 30 ? BL : null));
  for (let k = 0; k <= 8; k++) { const y = 1 + Math.round(k * 0.34); g.set(0, y, 39 + k, k > 6 ? 0xffffff : WH); g.set(0, -y, 39 + k, k > 6 ? 0xffffff : WH); } // forked, at the last
  return g;
}
function winterthorn() {
  const g = G(0.03), ICE = 0xb8ecff, ICE_L = glow(0xe0faff), DEEP = 0x5ab0dc, TH = 0x1a1a22, TH_L = 0x3a3a48;
  wrap(g, -6, 0, TH, TH_L); g.ell(0, 0, -7.6, 1.2, 1.2, 1.2, ICE_L);
  // a cage of black thorns round the hand
  for (let j = 0; j < 4; j++) { const a0 = (j / 4) * TAU + 0.4; for (let k = 0; k <= 10; k++) { const t = k / 10, r = 1.4 + Math.sin(t * Math.PI) * 3.6, x = Math.round(Math.cos(a0 + t) * r), y = Math.round(Math.sin(a0 + t) * r), z = Math.round(4 - t * 10); g.set(x, y, z, TH); if (k % 3 === 1) g.set(Math.round(Math.cos(a0 + t) * (r + 1.6)), Math.round(Math.sin(a0 + t) * (r + 1.6)), z + 1, TH_L); } }
  needle(g, 46, (z) => (z > 40 ? ICE_L : z % 5 === 0 ? DEEP : ICE), (z) => (z < 34 ? (z % 6 < 2 ? ICE_L : DEEP) : null));
  for (const [z, s] of [[10, 1], [15, -1], [21, 1], [27, -1], [33, 1]]) { g.set(0, s * 2, z, ICE); g.set(0, s * 3, z - 1, ICE_L); g.set(0, s, z, DEEP); }
  return g;
}
function noReturn() {
  const g = G(0.015), N = 0x1c1e3a, NL = 0x3a3e78, ST = glow(0xdce4ff), LINE = glow(0x9ab8ff), VI = glow(0xc8a8ff);
  wrap(g, -7, 0, N, NL); g.ell(0, 0, -8.6, 1.3, 1.3, 1.3, ST);
  // rings closing on a vanishing point, one inside the other, up the root of the blade
  for (const [z, r, c] of [[1, 5.4, NL], [3, 4.3, GOLD_L], [5, 3.2, NL], [7, 2.2, GOLD_L], [9, 1.4, ST]]) ringZ(g, z, r, c, 44);
  for (const a of [0, TAU / 4, TAU / 2, TAU * 3 / 4]) for (let k = 0; k <= 8; k++) g.set(Math.round(Math.cos(a) * (5.4 - k * 0.52)), Math.round(Math.sin(a) * (5.4 - k * 0.52)), 1 + k, NL);
  knuckleBow(g, GOLD_L, NL);
  needle(g, 36, (z) => (z % 3 ? 0xe8ecff : LINE), (z) => (z < 22 ? NL : null));
  for (let z = 37; z <= 56; z++) if (z < 42 || (z < 49 ? z & 1 : z % 3 === 0)) g.set(0, 0, z, z > 48 ? VI : ST); // and then less and less of it
  return g;
}

// ----------------------------------------------------------------------------------------- scythes
// the blade, out and down from the head of the haft at z `top`: reach along -y, w its depth, col(t, k, w)
function sweep(g, top, reach, w0, drop, col, x = 0) {
  for (let i = 0; i <= reach * 3; i++) {
    const t = i / (reach * 3), y = -1 - t * reach, z = top + Math.sin(t * Math.PI * 0.72) * 5 - t * t * drop, w = Math.max(0, (1 - t) * w0 + 0.8);
    for (let k = 0; k <= w; k++) { const c = col(t, k, w); if (c != null) g.set(x, Math.round(y), Math.round(z - k), c); }
  }
}
const snath = (g, z0, z1, c, c2, gripC) => { for (let z = z0; z <= z1; z++) g.set(0, 0, z, z % 8 === 0 ? c2 : c); wrap(g, -3, 3, gripC, c2); g.box(0, -1, 14, 0, -4, 14, c2); g.ell(0, -4.5, 14, 0.9, 0.9, 1.5, gripC); };
function gleanersMoon() {
  const g = G(0.03), M = 0xc8d4e4, ML = 0xf0f6ff;
  snath(g, -26, 42, WOOD_L, WOOD, LEATHER);
  g.box(-1, -1, 39, 1, 1, 42, IRON);
  // a thin new moon, points and all, hung by its back
  for (let y = -26; y <= 2; y++) for (let z = 20; z <= 48; z++) { const a = Math.hypot(y + 12, z - 34), b = Math.hypot(y + 11, z - 29.5); if (a <= 13.4 && b > 12.6) g.set(0, y, z, a > 12.4 ? M : b < 13.6 ? ML : 0xdce6f4); }
  for (const [y, z] of [[1, 44], [1, 45], [-2, -20], [1, -18]]) g.set(0, y, z, 0xe0c060); // a straw or two still tied to it
  for (let k = 0; k < 5; k++) { g.set(1, -k, 37 - k, 0xe0c060); g.set(-1, -k, 36 - k, 0xc8a040); }
  return g;
}
function fallowmaker() {
  const g = G(0.05), BK = 0x1c1a1e, BKL = 0x3a363c, RUST = 0x6a3420, V = glow(0x9a50ff);
  for (let z = -26; z <= 42; z++) g.set(Math.round(Math.sin(z * 0.3) * 0.6), 0, z, z % 5 === 0 ? 0x2a2018 : 0x40342a); // a dead branch, not turned
  wrap(g, -3, 3, 0x2a1a30, 0x3a2a44); g.box(0, -1, 14, 0, -5, 14, 0x40342a); g.set(0, -6, 15, 0x40342a);
  for (const [z, s] of [[-14, 1], [22, 1], [30, -1], [35, 1]]) { g.set(s, 1, z, 0x40342a); g.set(s * 2, 2, z + 1, 0x2a2018); }
  g.box(-1, -1, 38, 1, 1, 43, BKL); g.set(0, 1, 45, BK); g.set(0, 2, 47, BK); g.set(0, 1, 44, BKL); g.set(0, 2, 46, BKL);
  sweep(g, 42, 27, 7, 19, (t, k, w) => (k >= w - 1 ? ((t * 40) & 3 ? BKL : null) : k < 1 ? RUST : H(Math.round(t * 60), k, 1) < 0.1 ? V : BK)); // broad and jagged
  for (let i = 0; i < 6; i++) g.set(1, -3 - i * 3, 40 - Math.round(i * i * 0.4), V);
  return g;
}
function quietHarvest() {
  const g = G(0.015), P = 0xe8ecf0, PD = 0xb8c0ca, HUSH = glow(0xd0e0f0);
  for (let z = -26; z <= 42; z++) g.set(0, 0, z, z & 1 ? 0xd8d4cc : 0xc0bcb4); wrap(g, -3, 3, 0x8a909c, 0xa8b0bc); g.box(0, -1, 14, 0, -4, 14, 0xc0bcb4); g.set(0, -5, 14, HUSH);
  g.ell(0, 0, 42, 1.6, 1.6, 1.6, P);
  // a feather for a blade, its vane cut in barbs
  sweep(g, 43, 29, 5.6, 14, (t, k, w) => (k < 1 ? P : (Math.round(t * 87) + Math.round(k)) % 6 === 0 && k > 1.4 ? null : k >= w - 1 ? 0xffffff : PD));
  for (let i = 0; i < 5; i++) g.set(0, 1 + i, 44 + Math.round(i * 0.6), i > 3 ? HUSH : P);
  return g;
}
function worldsAutumn() {
  const g = G(0.04), LEAF = [0xc83a1a, 0xe07820, 0xf0b030, 0x9a2414], BARK = 0x3a281c, BARK_L = 0x5a4030, EMB = glow(0xffa030), EDGE = glow(0xffe080);
  for (let z = -28; z <= 43; z++) { const x = Math.round(Math.sin(z * 0.16) * 0.8); g.set(x, 0, z, z % 6 === 0 ? BARK_L : BARK); g.set(x, 1, z, z % 9 === 4 ? EMB : BARK); }
  wrap(g, -3, 3, 0x6a2a14, GOLD_D); g.box(0, -1, 14, 0, -5, 14, BARK_L); g.ell(0, -5.5, 14, 1, 1, 1.6, 0x6a2a14);
  sweep(g, 45, 31, 7.4, 18, (t, k, w) => (k >= w - 1 ? EDGE : k < 1 ? GOLD : LEAF[Math.floor(H(Math.round(t * 30), Math.round(k * 0.7), 3) * 4)]));
  sweep(g, 45, 24, 3.4, 13, (t, k) => (k < 2 ? GOLD_L : LEAF[Math.floor(H(Math.round(t * 30), Math.round(k), 5) * 4)]), 1);
  // leaves still on it, and a few coming down
  for (const [x, y, z, i] of [[1, 2, 46, 0], [-1, 3, 44, 1], [0, 4, 47, 2], [1, 3, 41, 3], [-2, 1, 40, 0], [2, -9, 30, 1], [-2, -15, 24, 2], [1, -21, 15, 0], [-1, -6, 20, 3], [0, -12, 14, 1], [1, 2, 33, 2]]) { g.set(x, y, z, LEAF[i]); g.set(x, y + 1, z, LEAF[(i + 1) & 3]); g.set(x, y, z + 1, LEAF[i]); }
  g.ell(0, 0, 45, 1.4, 1.4, 1.4, EMB);
  return g;
}

// ----------------------------------------------------------------------------------------- javelins
const head = (g, z0, W, mid, edgeC, core) => W.forEach((w, k) => { for (let y = -w; y <= w; y++) g.set(0, y, z0 + k, Math.abs(y) === w ? edgeC : y === 0 && core != null ? core : mid); });
function droversLuck() {
  const g = G(0.04), ASH = 0xb89868, ASH_D = 0x8a6e48, RED = 0xb8281e;
  pole(g, -21, 24, (z) => (z % 7 === 0 ? ASH_D : ASH)); wrap(g, -3, 3, 0x5a3a22, LEATHER_L);
  for (let z = 4; z <= 14; z++) g.set(z & 1 ? 1 : -1, z % 3 === 0 ? 1 : 0, z, RED);
  for (let k = 0; k <= 7; k++) g.set(1, -Math.round(k * 0.5), 4 - k, RED); // the cord's loose end
  head(g, 25, [1, 2, 2, 2, 2, 1, 1, 1, 0, 0], STEEL, STEEL_L, IRON);
  g.set(0, 0, 24, IRON); g.set(1, 0, 25, IRON); g.set(-1, 0, 25, IRON);
  g.ell(1.4, 0, -14, 0.6, 1.6, 1.6, 0xc8a040); g.set(2, 0, -14, 0x4a3414); // a cow's bell tag, for luck
  return g;
}
function cloudsplitter() {
  const g = G(0.02), B = 0x3a4a7a, BL = 0x6a8ad0, BOLT = glow(0xfff8c0), BOLT_B = glow(0x9ac8ff);
  pole(g, -20, 20, (z) => (z % 6 < 2 ? BL : B)); wrap(g, -3, 3, 0xe8ecf4, 0xb0bcd4);
  // a bolt of lightning, struck flat: it steps from side to side on its way to the point
  const Z = [[21, 0], [25, 3], [26, -2], [32, 2], [33, -2], [42, 0]];
  for (let i = 0; i < Z.length - 1; i++) { const [z0, y0] = Z[i], [z1, y1] = Z[i + 1]; g.line(0, y0, z0, 0, y1, z1, BOLT); g.line(0, y0 + 1, z0, 0, y1 + (i > 3 ? 0 : 1), z1, BOLT_B); g.line(0, y0 - 1, z0, 0, y1 - (i > 3 ? 0 : 1), z1, BOLT_B); }
  g.ell(0, 0, -21, 1, 1, 1.4, BOLT_B);
  for (const s of [-1, 1]) for (let k = 0; k <= 5; k++) g.set(0, s * (1 + Math.round(k * 0.7)), -14 - k, k & 1 ? 0xf0f4fa : 0xc0cce0); // cloud-white fletching
  return g;
}
function longfall() {
  const g = G(0.02), BK = 0x121218, BKL = 0x2c2c38, V = glow(0x5a50a0);
  pole(g, -16, 18, (z) => (z % 5 === 0 ? BKL : BK)); wrap(g, -3, 3, BKL, 0x3c3c4c);
  // a plumb-bob of a head, much too heavy for the shaft
  for (let z = 17; z <= 38; z++) { const r = z < 23 ? (z - 16) * 0.62 : (38 - z) * 0.26; for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) if (Math.hypot(x, y) <= r) g.set(x, y, z, Math.hypot(x, y) > r - 0.8 && z % 6 === 0 ? V : (x + y + z) % 5 === 0 ? BKL : BK); }
  for (const [x, y, z] of [[5, 0, 14], [-4, 3, 12], [0, -6, 11], [3, 4, 8], [-5, -2, 7]]) g.set(x, y, z, V); // things fall toward it
  g.ell(0, 0, -17, 1, 1, 1, BKL);
  return g;
}
function sunchaser() {
  const g = G(0.015), RG = 0xd87838, RGL = 0xf8b060, SUN = glow(0xffd050), HOT = glow(0xfff4c0), FL = glow(0xff7a20);
  pole(g, -22, 24, (z) => (z % 7 === 0 ? GOLD_L : z & 1 ? RG : RGL)); wrap(g, -3, 3, 0x7a2a14, 0xa84a20);
  // the sun it caught, ringed round the root of the head
  ringX(g, 0, 26, 5.4, (i) => (i % 4 === 0 ? HOT : SUN), 40);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; for (let k = 0; k < (i & 1 ? 1 : 3); k++) g.set(0, Math.round(Math.cos(a) * (6.6 + k)), 26 + Math.round(Math.sin(a) * (6.6 + k)), k ? FL : SUN); }
  head(g, 24, [1, 2, 3, 3, 3, 2, 2, 2, 1, 1, 1, 1, 1, 0, 0, 0, 0], RGL, SUN, HOT);
  for (let k = 0; k <= 9; k++) for (const s of [-1, 1]) { g.set(0, s * (1 + Math.round(Math.sin(k * 0.9) * 0.8 + k * 0.32)), -14 - k, k & 1 ? FL : SUN); } // the fire it trails
  g.set(0, 0, -23, FL); g.set(0, 0, -24, SUN); g.set(0, 0, -26, FL);
  return g;
}

// ----------------------------------------------------------------------------------------- warhammers
const haft = (g, z0, z1, c, c2, l1 = LEATHER, l2 = LEATHER_L) => { for (let z = z0; z <= z1; z++) for (const [x, y] of [[0, 0], [1, 0], [0, 1]]) g.set(x, y, z, z % 9 === 0 ? c2 : c); wrap(g, -12, 1, l1, l2); };
function gatebreaker() {
  const g = G(0.05), OAK = 0x7a5a34;
  haft(g, -14, 22, WOOD, WOOD_D); g.ell(0, 0, -15, 1.4, 1.4, 1.2, IRON);
  // a ram's square iron head, banded, studded, with bits of somebody's gate still in the face
  g.box(-4, -9, 21, 4, 7, 30, (x, y, z) => (y === -4 || y === 3 ? 0x3a3e46 : (Math.abs(x) === 4 && (z + y) % 4 === 0) ? STEEL_L : IRON));
  g.box(-5, -10, 20, 5, -10, 31, (x, y, z) => ((x + z) % 3 ? STEEL : IRON));
  for (const [x, z, n] of [[-2, 23, 3], [1, 26, 4], [3, 22, 2], [-3, 29, 3], [0, 21, 2], [2, 30, 3]]) for (let k = 0; k < n; k++) g.set(x, -11 - k, z + (k & 1), k === n - 1 ? 0xc8a878 : OAK);
  g.box(-2, 8, 23, 2, 8, 28, 0x3a3e46); for (const s of [-1, 1]) g.set(s, 9, 25, STEEL);
  return g;
}
function anvilsGrudge() {
  const g = G(0.04), AN = 0x34323a, ANL = 0x5a565e, CR = glow(0xff7a28), OR = 0xc87a3a;
  haft(g, -14, 22, 0x4a3a30, OR, 0x3a1a14, 0x5a2a1c); g.ell(0, 0, -15, 1.3, 1.3, 1.3, OR);
  // an anvil, whole: flat face one way, the horn the other, waisted, cracked with heat
  g.box(-4, -9, 26, 4, 3, 31, (x, y, z) => (z === 31 ? ANL : AN));
  for (let k = 0; k <= 7; k++) { const r = Math.max(0, 3 - Math.floor(k * 0.45)); g.box(-r, 4 + k, 31 - r - Math.floor(k * 0.3), r, 4 + k, 31 - Math.floor(k * 0.3), k > 5 ? ANL : AN); } // the horn
  g.box(-2, -5, 22, 2, 1, 25, AN); g.box(-4, -7, 19, 4, 3, 21, (x, y, z) => (z === 19 ? AN : ANL));
  for (const [x, y, z] of [[4, -8, 28], [4, -7, 29], [4, -6, 29], [4, -5, 28], [4, -4, 29], [4, -3, 30], [-4, -2, 27], [-4, -3, 28], [-4, -4, 28], [-4, -5, 29], [-4, 0, 30], [2, -3, 24], [-2, -2, 23], [2, -4, 23], [4, 1, 28], [4, 0, 29]]) g.set(x, y, z, CR);
  for (const [x, y] of [[-3, -8], [0, -6], [2, -2], [-2, 1], [3, 0], [-1, -4]]) g.set(x, y, 32, H(x, y, 1) < 0.5 ? CR : 0x24222a); // ten thousand dents
  return g;
}
function giantsDebt() {
  const g = G(0.05), BI = 0x2a2c34, BIL = 0x5a5e6a;
  haft(g, -15, 20, 0x3a3034, BI, BI, 0x44464e); g.ell(0, 0, -16, 1.5, 1.5, 1.5, BI);
  // a giant's knuckle, the bone as wide as a barrel, bound on with black iron
  g.ell(0, -6, 25, 4.8, 4.2, 5.2, (x, y, z) => (H(x, y, z) < 0.18 ? BONE_D : BONE)); g.ell(0, 6, 25, 4.4, 3.8, 4.8, (x, y, z) => (H(x, y, z) < 0.18 ? BONE_D : BONE));
  g.box(-3, -4, 22, 3, 4, 28, (x, y, z) => (H(z, y, x) < 0.2 ? BONE_D : BONE));
  for (const s of [-1, 1]) g.ell(0, s * 7 - 1, 29.5, 1.8, 1.6, 1.2, BONE_D);
  for (const y of [-2, 2]) for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; g.set(Math.round(Math.cos(a) * 4.2), y, Math.round(25 + Math.sin(a) * 4.2), i % 5 === 0 ? BIL : BI); }
  for (let k = 0; k <= 4; k++) { g.set(0, k & 1 ? -1 : 1, 31 + k, BIL); } g.set(4, -7, 26, 0x4a3a2a); g.set(5, -6, 25, 0x4a3a2a); g.set(4, -5, 24, 0x4a3a2a); // a crack, where it was pulled out
  return g;
}
function worldforge() {
  const g = G(0.03), ST = 0x3a3640, STL = 0x6a6470, WH = glow(0xffffff), HOT = glow(0xffd070), RED = glow(0xff6a20);
  haft(g, -16, 22, 0x5a3a2a, GOLD, 0x7a2a14, 0x3a1a10); g.ell(0, 0, -17.4, 1.8, 1.8, 1.6, HOT);
  for (const z of [6, 13, 20]) g.ell(0, 0, z, 1.8, 1.8, 0.8, GOLD);
  // a smith's hammer cut out of a mountain: ridges along its back, and one face at white heat
  for (let y = -10; y <= 8; y++) for (let x = -5; x <= 5; x++) for (let z = 21; z <= 31; z++) {
    if (Math.abs(x) + Math.abs(z - 26) > 8.6) continue;
    g.set(x, y, z, y <= -9 ? WH : y <= -7 ? HOT : y === -6 ? RED : H(x, y, z) < 0.07 ? RED : (x + z + y) % 6 === 0 ? STL : ST);
  }
  for (let y = -5; y <= 8; y++) { const h = Math.round(Math.abs(Math.sin(y * 0.9)) * 3.4); for (let k = 0; k <= h; k++) for (let x = -Math.max(0, 2 - k); x <= Math.max(0, 2 - k); x++) g.set(x, y, 32 + k, k >= 3 ? 0xf4f8ff : k > 1 ? STL : ST); } // the peaks, with snow on them
  g.box(-6, -2, 24, -6, 1, 28, GOLD); g.box(6, -2, 24, 6, 1, 28, GOLD); g.set(-7, 0, 26, HOT); g.set(7, 0, 26, HOT); g.set(-7, -1, 26, HOT); g.set(7, -1, 26, HOT);
  return g;
}

// ----------------------------------------------------------------------------------------- crystal orbs (held on the palm)
const claw = (g, n, c, c2, r1 = 4.4, up = 6) => { for (let a = 0; a < n; a++) for (let k = 0; k <= up; k++) { const t = (a / n) * TAU + 0.6, r = 1 + Math.sin((k / up) * Math.PI * 0.55) * r1; g.set(Math.round(Math.cos(t) * r), Math.round(Math.sin(t) * r), k - 1, k > up - 2 ? c2 : c); } g.ell(0, 0, -1, 1.6, 1.6, 1, c); };
const ball = (g, cz, R, inner, col) => { const n = Math.ceil(R); for (let x = -n; x <= n; x++) for (let y = -n; y <= n; y++) for (let z = -n; z <= n; z++) { const r = Math.hypot(x, y, z); if (r > R || r < inner) continue; const c = col(x, y, z, r); if (c != null) g.set(x, y, z + cz, c); } };
function rainwatcher() {
  const g = G(0.02), GL = 0xc8e4f0, CL = 0x8a9aac, CLD = 0x5a6a7c, RAIN = glow(0x8ad0ff);
  claw(g, 3, SILVER_D, SILVER);
  // clear glass: a cloud across the top of it, rain below, a puddle at the bottom
  ball(g, 8, 5.7, 4.4, (x, y, z) => (z >= 2 ? (H(x, y, z) < 0.35 ? CL : CLD) : z <= -4 ? 0x3a6a9a : (x + y * 2 + 20) % 4 === 0 && (z + x + 20) % 3 !== 0 ? RAIN : GL));
  for (const [x, y] of [[-3, 1], [0, -4], [4, 0], [2, 3]]) g.ell(x, y, 13, 1.7, 1.7, 0.9, CL); // a wisp of it got out
  return g;
}
function unblinkingEye() {
  const g = G(0.02), AM = 0xe89a20, AML = 0xffc850, AMD = 0xa85a10, SLIT = 0x120804, GL = glow(0xffd860);
  claw(g, 4, 0x3a5a2a, 0x5a7a3a, 4.6, 5);
  // the eye looks forward (+y) and the lids are scaled
  ball(g, 8, 6, 4.4, (x, y, z) => { const f = y > 0, d = Math.hypot(x, z); if (f && Math.abs(x) <= (Math.abs(z) < 3 ? 1 : 0) && Math.abs(z) <= 4) return SLIT; if (f && d < 3.2) return GL; if (f && d < 4.4) return AML; if (Math.abs(z) > 4 || y < -2) return (x + y + z) & 1 ? 0x4a6a2a : 0x34501e; return H(x, y, z) < 0.3 ? AMD : AM; });
  ball(g, 8, 6, 4.4, (x, y, z) => (y < 0 && Math.abs(x) <= 0 && Math.abs(z) <= 3 ? SLIT : null)); // and it looks back, too
  for (let x = -4; x <= 4; x += 2) { g.set(x, 4, 13 - Math.abs(x) * 0.3, 0x34501e); g.set(x, 5, 14 - Math.abs(x) * 0.3, 0x5a7a3a); } // lashes, or thorns
  return g;
}
function drownedMoon() {
  const g = G(0.02), W = 0x0c1a2c, WL = 0x1a3a5a, MOON = glow(0xf0f4e0), MOOND = glow(0xc8d0c0), FISH = glow(0x5ad8c8);
  claw(g, 5, 0x2a4a5a, 0x7ab0c0, 4.4, 7);
  ball(g, 9, 6, 4.8, (x, y, z) => { const d = Math.hypot(x - 1, z + 1.5); if (Math.abs(y) > 2 && d < 3.3) return H(x, y, z) < 0.25 ? MOOND : MOON; return z > 4 ? 0x5a9ab8 : (Math.round(z + Math.sin(x + y)) & 3) === 0 ? WL : W; });
  for (const s of [-1, 1]) for (let k = 0; k <= 4; k++) g.set(-3 + k, s * 5, 11 + (k & 1 ? 1 : 0) - (k > 3 ? 1 : 0), FISH); // whatever is swimming across it
  for (const [x, y, z] of [[2, 0, 15], [3, 1, 17], [-1, 1, 16]]) g.set(x, y, z, 0x5a9ab8);
  return g;
}
function heldMoment() {
  const g = G(0.01), GL = 0x9ab0e0, NIGHT = 0x1a2050, ST = glow(0xe8ecff), HAND = glow(0xffe0a0), BIRD = 0xffffff;
  // no claw: three gold rings stopped in the middle of turning, each at its own angle, and the globe between them
  g.ell(0, 0, -0.6, 1.8, 1.8, 1, GOLD_D); g.set(0, 0, 1, GOLD);
  for (const [tx, ty, c] of [[0.2, 0, GOLD], [1.15, 0.5, GOLD_L], [-0.9, 1.1, GOLD]]) for (let i = 0; i < 64; i++) { const a = (i / 64) * TAU; let x = Math.cos(a) * 8, y = Math.sin(a) * 8, z = 0; [y, z] = [y * Math.cos(tx) - z * Math.sin(tx), y * Math.sin(tx) + z * Math.cos(tx)]; [x, z] = [x * Math.cos(ty) + z * Math.sin(ty), -x * Math.sin(ty) + z * Math.cos(ty)]; g.set(Math.round(x), Math.round(y), Math.round(z) + 10, i % 16 === 0 ? ST : c); }
  ball(g, 10, 5.4, 4.2, (x, y, z, r) => (Math.abs(x) + Math.abs(y) < 1.5 ? HAND : H(x, y, z) < 0.12 ? ST : z > 2 ? GL : NIGHT));
  // the bird, the cup, the drop that has not landed
  for (const s of [-1, 1]) { g.set(s, 5, 12, BIRD); g.set(s * 2, 5, 13, BIRD); g.set(s, -5, 9, HAND); } g.set(0, 5, 11, BIRD); g.set(0, -5, 8, HAND); g.set(0, -5, 10, ST); g.set(1, -5, 12, ST);
  g.set(0, 0, 19, ST); g.set(0, 0, 21, HAND);
  return g;
}

// ----------------------------------------------------------------------------------------- grimoires (open on the palm)
// w half the width, h the height; cover(x, z, edge), page(x, z) the top of the leaves; k how far the covers fold down
function book(g, w, h, cover, page, k = 0.28, leaf = 0xd8ccae) {
  for (let x = -w; x <= w; x++) for (let z = 0; z <= h; z++) {
    const d = Math.round(Math.abs(x) * k);
    const c = cover(x, z, Math.abs(x) === w || z === 0 || z === h); if (c != null) g.set(x, -d - 1, z, c);
    if (Math.abs(x) < w && z >= 1 && z < h) { g.set(x, -d, z, leaf); const p = page(x, z); if (p != null) g.set(x, -d + 1, z, p); }
  }
}
function marginalia() {
  const g = G(0.04), COV = 0x7a6a54, INKS = [0x2a3a8a, 0x8a2a2a, 0x2a6a3a, 0x5a2a7a];
  // the middle of every page is grey and unread; the margins are full, in nine hands
  book(g, 9, 12, (x, z, e) => (e ? 0x5a4c3a : COV), (x, z) => { const m = Math.abs(x) > 6 || Math.abs(x) < 3 || z < 3 || z > 9; return m ? (H(x, z, 2) < 0.62 && x !== 0 ? INKS[Math.floor(H(x, z, 7) * 4)] : 0xf0e6cc) : (z & 1 ? 0xb8b0a0 : 0xe8dec6); });
  for (const [x, z, c] of [[-6, 13, 0xf0d040], [-3, 14, 0xe07a9a], [4, 13, 0x8ad0e0], [7, 14, 0xf0d040], [2, 13, 0x9ad07a]]) { g.set(x, -1, z, c); g.set(x + 1, -1, z, c); } // slips of paper
  for (let k = 0; k <= 6; k++) g.set(8 + Math.round(k * 0.5), 1 + k, 6 + Math.round(k * 0.3), k < 2 ? 0x1a1a1a : 0xf0f0ea); // a quill left in it
  return g;
}
function smallHours() {
  const g = G(0.02), BK = 0x100e18, BKL = 0x2a2440, MOON = glow(0xd8dcff), INK = glow(0x7a5ae0), PG = 0x1c1a2c;
  book(g, 9, 13, (x, z, e) => (e ? SILVER_D : BK), (x, z) => { const m = Math.hypot(x - 5, z - 8), n = Math.hypot(x - 6.2, z - 8.6); if (m < 3 && n > 2.4) return MOON; return x < -1 && x > -8 && (z & 1) && z > 1 && ((x * 7 + z * 5) & 7) > 1 ? INK : H(x, z, 4) < 0.07 ? MOON : PG; }, 0.28, BKL);
  g.box(-10, -4, 4, -10, -2, 9, SILVER_D); g.box(10, -4, 4, 10, -2, 9, SILVER_D);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.set(-5 + Math.round(Math.cos(a) * 3), 1, 7 + Math.round(Math.sin(a) * 3), i === 3 || i === 7 ? MOON : null); } // hands of a clock
  for (const [x, y, z] of [[-3, 4, 15], [4, 5, 13], [0, 7, 17], [6, 4, 17]]) g.set(x, y, z, MOON);
  return g;
}
function ashTestament() {
  const g = G(0.06), CH = 0x1e1a18, CHL = 0x3a3430, EM = glow(0xff6a1a), EML = glow(0xffc060), ASH = 0x8a8682, ASHL = 0xb8b4ae;
  // burned right through at the corners, and still burning along the tear
  const gone = (x, z) => { const d = Math.min(Math.hypot(Math.abs(x) - 10, z - 13), Math.hypot(Math.abs(x) - 10, z + 1) * 1.25); return d < 3.2 + H(x, z, 9) * 1.6 ? 2 : d < 5 ? 1 : 0; };
  book(g, 9, 12, (x, z, e) => (gone(x, z) === 2 ? null : gone(x, z) === 1 ? EM : e ? CHL : CH), (x, z) => { const b = gone(x, z); return b === 2 ? null : b === 1 ? EML : x === 0 ? CH : (z & 1) && Math.abs(x) > 1 && ((x * 5 + z * 11) & 7) > 1 ? EM : H(x, z, 6) < 0.3 ? ASHL : ASH; }, 0.28, 0x5a5652);
  for (const [x, y, z] of [[-6, 3, 13], [-3, 5, 14], [2, 4, 12], [5, 6, 15], [7, 3, 12], [0, 8, 16], [-7, 7, 17]]) g.set(x, y, z, (x + y) & 1 ? EM : ASHL); // it goes up as it is read
  return g;
}
function elsewhereAtlas() {
  const g = G(0.02), COV = 0x1a2a5a, SEA = 0x2a5a8a, SEAL = 0x4a8ab8, LAND = 0x6a9a4a, LANDL = 0xa8b860, SAND = 0xe0cc90, SNOW = 0xf4f8ff, RT = glow(0xff8a50), ST = glow(0xd8e4ff);
  const hgt = (x, z) => Math.sin(x * 0.55 + (x > 0 ? 2 : 0)) + Math.cos(z * 0.6 + x * 0.2) + H(x, z, 3) * 0.7;
  // a great atlas; the country on its pages has got up off them
  book(g, 11, 14, (x, z, e) => (e ? GOLD : COV), (x, z) => { if (x === 0) return 0xc8b890; const h = hgt(x, z); return h < 0.1 ? (h < -0.7 ? SEA : SEAL) : h < 0.5 ? SAND : h < 1.4 ? LAND : LANDL; }, 0.24);
  for (let x = -10; x <= 10; x++) for (let z = 1; z <= 13; z++) { const h = hgt(x, z); if (x === 0 || h < 1.35) continue; const n = Math.round((h - 1.1) * 2.6), d = Math.round(Math.abs(x) * 0.24); for (let k = 1; k <= n; k++) g.set(x, 1 - d + k, z, k >= 3 ? SNOW : k === 2 ? 0x8a8a7a : LANDL); }
  for (let i = 0; i <= 12; i++) { const x = -8 + i * 1.35, z = 5 + Math.sin(i * 0.8) * 3; if (i & 1) g.set(Math.round(x), 2 - Math.round(Math.abs(x) * 0.24), Math.round(z), RT); } // a road, in red dashes, across both
  for (let k = 0; k < 4; k++) { const [dx, dz] = [[0, 1], [1, 0], [0, -1], [-1, 0]][k]; for (let j = 1; j <= 3; j++) g.set(dx * j, 9, 10 + dz * j, j === 3 ? ST : GOLD_L); } g.set(0, 9, 10, ST); // a compass rose, turning over it, unhelpfully
  for (const s of [-1, 1]) for (const z of [0, 14]) g.box(s * 10, -4, z - (z ? 1 : 0), s * 12, -3, z + (z ? 0 : 1), GOLD_L);
  return g;
}

// ----------------------------------------------------------------------------------------- war fans (one of the pair)
// R its length, half its opening each way, ribs how many; col(r, a, rib, f) with f the place between two ribs, 0 to 1
function fan(g, R, half, ribs, col, r0 = 1) {
  const n = Math.ceil(R);
  for (let y = -n; y <= n; y++) for (let z = -2; z <= n; z++) {
    const r = Math.hypot(y, z), a = Math.atan2(y, z);
    if (r > R || r < r0 || Math.abs(a) > half) continue;
    const u = ((a + half) / (half * 2)) * ribs, f = u - Math.floor(u), rib = Math.min(f, 1 - f) * ((half * 2) / ribs) * Math.max(1, r) < 0.6, c = col(r, a, rib, f, Math.floor(u));
    if (c != null) g.set(0, y, z, c);
  }
}
const tassel = (g, c, c2) => { g.box(0, 0, -7, 0, 0, -2, c); g.set(0, 0, -8, c2); g.set(0, 1, -8, c); g.set(0, -1, -8, c); };
function paperCranes() {
  const g = G(0.02), P = 0xfaf8f2, PD = 0xd8d4ca, CR = 0x2a3a5a, RED = 0xd03028;
  fan(g, 19, 1.05, 8, (r, a, rib, f, i) => (r < 6 ? (rib ? 0xc8b088 : null) : rib ? 0xe8e0d0 : i & 1 ? P : PD)); // folded in pleats
  for (const [y, z] of [[-9, 11], [-3, 15], [3, 10], [9, 13], [0, 8]]) { g.set(1, y, z, CR); g.set(1, y - 1, z + 1, CR); g.set(1, y + 1, z + 1, CR); g.set(1, y - 2, z + 2, 0x8a94a8); g.set(1, y + 2, z + 2, 0x8a94a8); g.set(1, y, z - 1, RED); g.set(-1, y, z, CR); g.set(-1, y - 1, z + 1, CR); g.set(-1, y + 1, z + 1, CR); }
  g.ell(0, 0, 0, 1, 1, 1, 0xc8b088); tassel(g, 0xf0f0f0, RED);
  return g;
}
function redLeafPair() {
  const g = G(0.04), L = [0xb01e14, 0xd03a18, 0xe86a20], V = 0x5a0e0a, ST = STEEL_L;
  // a maple leaf: five long points, veined, with steel along each vein
  for (let y = -19; y <= 19; y++) for (let z = -1; z <= 20; z++) {
    const r = Math.hypot(y, z), a = Math.atan2(y, z); if (Math.abs(a) > 1.42 || r < 1.4) continue;
    const u = (a + 1.42) / 0.568, d = Math.abs(u - Math.round(u - 0.5) - 0.5), len = 19.6 - Math.pow(d * 2, 0.8) * 10.5 - (Math.round(r) % 4 === 0 ? 1 : 0);
    if (r > len) continue;
    g.set(0, y, z, d < 0.06 + 0.5 / Math.max(3, r) ? (r > len - 4 ? ST : V) : L[Math.floor(H(y, z, 2) * 3)]);
  }
  g.ell(0, 0, 0, 1.1, 1.1, 1.1, V); g.box(0, 0, -6, 0, 0, -1, 0x7a3a20); g.set(0, 1, -7, 0x7a3a20);
  return g;
}
function swallowCourt() {
  const g = G(0.02), NB = 0x141a34, BL = 0x2a3f86, SH = 0x5a7ad8, WH = 0xf0f2f8, RU = 0xb84a28;
  // long feathers, each its own length, the outermost pair streaming like a swallow's tail
  for (let i = 0; i < 9; i++) {
    const a = ((i - 4) / 4) * 1.15, out = Math.abs(i - 4), len = out === 4 ? 24 : 17 + (i & 1);
    for (let r = 2; r <= len; r++) { const w = r < 8 ? 0 : out === 4 ? 1 : r < len - 2 ? 1.4 : 0.6; for (let s = -w; s <= w; s += 0.5) { const y = Math.sin(a) * r + Math.cos(a) * s, z = Math.cos(a) * r - Math.sin(a) * s; g.set(i & 1 ? 0 : 1, y, z, s === 0 ? (r > len - 2 ? 0xffffff : STEEL_L) : r > len - 4 ? WH : (r + i) % 4 === 0 ? SH : i & 1 ? BL : NB); } }
  }
  g.ell(0, 0, 1, 1.6, 2.4, 2, RU); g.ell(0, 0, 0, 1.2, 1.4, 1.2, WH); tassel(g, NB, RU);
  return g;
}
function curtainfall() {
  const g = G(0.02), V = 0x8a1020, VD = 0x5a0814, VL = 0xb82a38, FR = GOLD_L, LIME = glow(0xfff0c0), FOOT = glow(0xffc860);
  // heavy velvet in deep folds, a pelmet of gold at the rim, and the lights along the bottom of the stage
  fan(g, 20, 1.2, 9, (r, a, rib, f, i) => { if (r < 5) return rib ? GOLD : null; if (r > 18.6) return i & 1 ? FR : GOLD; if (r > 16.6) return Math.abs(f - 0.5) < (18.8 - r) * 0.22 ? FR : V; if (r < 6.4) return Math.round(a * 14) & 1 ? FOOT : GOLD_D; return rib ? VD : f < 0.35 ? VL : f > 0.75 ? VD : V; });
  for (let i = 0; i < 9; i++) { const a = -1.2 + ((i + 0.5) / 9) * 2.4; g.set(1, Math.sin(a) * 15, Math.cos(a) * 15, VL); g.set(-1, Math.sin(a) * 15, Math.cos(a) * 15, VL); g.set(1, Math.sin(a) * 10, Math.cos(a) * 10, VL); g.set(-1, Math.sin(a) * 10, Math.cos(a) * 10, VL); }
  // two masks at the parting, one of them laughing
  for (const [s, m] of [[-1, 1], [1, 0]]) { const y0 = s * 4, z0 = 12; for (const x of [1, 2]) for (let y = -2; y <= 2; y++) for (let z = -3; z <= 2; z++) if (Math.hypot(y, z * 0.8) <= 2.5) g.set(x, y0 + y, z0 + z, 0xf4ecd8); for (const d of [-1, 1]) g.set(3, y0 + d, z0 + 1, BLACK); g.set(3, y0, z0 - 1, BLACK); for (const d of [-1, 1]) g.set(3, y0 + d, z0 - 1 + (m ? 1 : -1) * 0.6, BLACK); }
  g.ell(0, 0, 0, 1.4, 1.4, 1.4, LIME); g.box(0, 0, -8, 0, 0, -2, GOLD); g.box(-1, -1, -11, 1, 1, -8, (x, y, z) => (z === -8 ? GOLD_L : V)); g.set(0, 0, -12, GOLD_L);
  return g;
}

// id → { build, fx: affinities shown (render/weaponfx.js), col: its own glow, world: a World Item }
export const NEW_LEGEND_MODELS = {
  almoners_rod: { build: almonersRod, fx: ['holy'], col: 0xfff0c0 },
  morningtide: { build: morningtide, fx: ['holy', 'glint'], col: 0xffd070 },
  mercy_unasked: { build: mercyUnasked, fx: ['holy'], col: 0xfff4f0 },
  first_morning: { build: firstMorning, fx: ['holy', 'star'], col: 0xfff0b0, world: true },
  civil_answer: { build: civilAnswer, fx: ['glint'], col: 0xe8ecff },
  swallowtail: { build: swallowtail, fx: ['glint'], col: 0x9ac0ff },
  winterthorn: { build: winterthorn, fx: ['cold'], col: 0xb8f0ff },
  no_return: { build: noReturn, fx: ['arcane', 'star'], col: 0xb0c0ff, world: true },
  gleaners_moon: { build: gleanersMoon, fx: ['glint'], col: 0xd8e8ff },
  fallowmaker: { build: fallowmaker, fx: ['dark'], col: 0x9a50ff },
  quiet_harvest: { build: quietHarvest, fx: ['dark', 'glint'], col: 0xe0ecf8 },
  worlds_autumn: { build: worldsAutumn, fx: ['nature', 'dark'], col: 0xffa040, world: true },
  drovers_luck: { build: droversLuck, fx: ['glint'], col: 0xffd890 },
  cloudsplitter: { build: cloudsplitter, fx: ['lightning'], col: 0xb8d8ff },
  longfall: { build: longfall, fx: ['dark'], col: 0x6a60b0 },
  sunchaser: { build: sunchaser, fx: ['fire', 'holy'], col: 0xffb040, world: true },
  gatebreaker: { build: gatebreaker, fx: ['glint'], col: 0xc8ccd8 },
  anvils_grudge: { build: anvilsGrudge, fx: ['fire'], col: 0xff8a40 },
  giants_debt: { build: giantsDebt, fx: ['fear'], col: 0xe8dcc0 },
  worldforge: { build: worldforge, fx: ['fire', 'star'], col: 0xffc870, world: true },
  rainwatcher: { build: rainwatcher, fx: ['water'], col: 0x9ad8ff },
  unblinking_eye: { build: unblinkingEye, fx: ['fear'], col: 0xffd050 },
  drowned_moon: { build: drownedMoon, fx: ['cold', 'water'], col: 0xc8e8f0 },
  held_moment: { build: heldMoment, fx: ['arcane', 'star'], col: 0xffe8b0, world: true },
  marginalia: { build: marginalia, fx: ['glint'], col: 0xf0e0b0 },
  small_hours: { build: smallHours, fx: ['dark', 'star'], col: 0xa090ff },
  ash_testament: { build: ashTestament, fx: ['fire'], col: 0xff8a3a },
  elsewhere_atlas: { build: elsewhereAtlas, fx: ['arcane', 'star'], col: 0xa8d0ff, world: true },
  paper_cranes: { build: paperCranes, fx: ['glint'], col: 0xffffff },
  red_leaf_pair: { build: redLeafPair, fx: ['fire', 'blood'], col: 0xff5a30 },
  swallow_court: { build: swallowCourt, fx: ['glint'], col: 0x8aa8ff },
  curtainfall: { build: curtainfall, fx: ['sonic', 'holy'], col: 0xffc880, world: true },
};
