// The models of the guns' 18 Legends and 6 World weapons (data/gunlegends.js): revolvers, shotguns, rifles, repeaters,
// assault rifles and hand cannons, each with a shape of its own. In the hand frame of render/folk.js weaponGrid (the grip
// at the origin, the barrel along +z, up y) but drawn at half the voxel (render/signature.js `fine: 2`), so the lines
// are fine enough to engrave. render/signature.js takes them in. All the looks are this game's own.
import { VX } from './vox.js';

const glow = VX.glow, TAU = Math.PI * 2, H = VX.hash3;
const GD = 0x8a6414, GO = 0xd4a82a, GL = 0xf8e070, BR = 0xb08a3a, BRL = 0xe0c070, BRD = 0x74561e, ST = 0x9aa2ae, STL = 0xd4dae2, STD = 0x5c626c, IR = 0x4a4e56, IRL = 0x767c86, IRD = 0x2c2f35, BK = 0x18161c, BKL = 0x302c38, INK = 0x0c0a10;
const G = (jit = 0.025) => { const g = new VX.Grid(); g.jit = jit; return g; };
const wood = (a, b, l) => (x, y, z) => (H(x >> 1, y, z >> 2) < 0.18 ? b : (y * 3 + z + 120) % 11 === 0 ? l : a);
const C = (c, x, y, z) => (typeof c === 'function' ? c(x, y, z) : c);
// a round bar of radius r about (cx, cy), from z0 to z1; hollow: the last few cells are open, this wide
function tube(g, cx, cy, r, z0, z1, col, hollow = 0) {
  const R = Math.ceil(r);
  for (let z = z0; z <= z1; z++) for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) {
    const d = Math.hypot(x, y); if (d > r + 0.15) continue;
    if (hollow && z > z1 - 5 && d < hollow) { if (z === z1 - 4) g.set(cx + x, cy + y, z, INK); continue; }
    g.set(cx + x, cy + y, z, C(col, x, y, z));
  }
}
const lit = (d, m, l) => (x, y) => (y > 0.8 ? l : y < -0.8 ? d : m); // lit from above
const band = (g, cx, cy, r, z, w, col) => { for (let i = 0; i < w; i++) for (let a = 0; a < 40; a++) { const t = (a / 40) * TAU; g.set(Math.round(cx + Math.cos(t) * r), Math.round(cy + Math.sin(t) * r), z + i, C(col, a, i, z)); } };
const ring = (g, x, cy, cz, ry, rz, col, n = 48) => { for (let a = 0; a < n; a++) { const t = (a / n) * TAU; g.set(x, Math.round(cy + Math.cos(t) * ry), Math.round(cz + Math.sin(t) * rz), C(col, a, 0, 0)); } };
const guard = (g, cz, col, ry = 4, rz = 6, trig = IRD) => { ring(g, 0, -4, cz, ry, rz, col); ring(g, 1, -4, cz, ry, rz, col); g.box(0, -5, cz, 0, -1, cz, trig); g.set(0, -6, cz - 1, trig); };
// a shoulder stock: from the wrist at z = -2 back to z0, dropping and deepening
function stock(g, o) {
  const z0 = o.z0 ?? -36, n = -2 - z0;
  for (let z = z0; z <= -2; z++) {
    const k = (-2 - z) / n, top = Math.round(3 - k * (o.drop ?? 7)), h = Math.round((o.wrist ?? 5) + (k < 0.2 ? 0 : (k - 0.2) / 0.8) * (o.deep ?? 8)), w = k < 0.18 ? 1 : (o.w ?? 2);
    for (let y = top - h; y <= top; y++) for (let x = -w; x <= w; x++) {
      if (Math.abs(x) === w && (y === top || y === top - h)) continue;
      g.set(x, y, z, z <= z0 + 2 ? C(o.butt, x, y, z) : C(o.col, x, y, z));
    }
  }
}
// a curved pistol grip under the hand
function pgrip(g, o) {
  for (let y = -13; y <= 2; y++) { const z = Math.round(y * 0.42), w = y < -10 ? 1 : 2, d = y < -9 ? 4 : 5; for (let x = -w; x <= w; x++) for (let k = -d; k <= 0; k++) if (!(Math.abs(x) === w && (k === -d || k === 0))) g.set(x, y, z + k + 1, y <= -12 ? C(o.cap, x, y, z) : C(o.col, x, y, k)); }
}
const plate = (g, x0, y0, z0, x1, y1, z1, a, edge) => g.box(x0, y0, z0, x1, y1, z1, (x, y, z) => ((y === y0 || y === y1) && (x === x0 || x === x1) ? null : edge && (y === y0 || y === y1 || z === z0 || z === z1) ? edge : C(a, x, y, z)));
// a cylinder with flutes, about (0, cy), from z0 to z1
function cylinder(g, cy, r, z0, z1, a, flute, end, n = 6) {
  const R = Math.ceil(r);
  for (let z = z0; z <= z1; z++) for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) {
    const d = Math.hypot(x, y); if (d > r + 0.1) continue;
    const k = Math.cos(Math.atan2(y, x) * n), groove = z > z0 + 2 && z < z1 - 1 && k > 0.55;
    if (groove && d > r - 1) continue;
    g.set(x, cy + y, z, z === z0 || z === z1 ? (d > r - 2.2 && k > 0.4 && d < r - 0.6 ? INK : C(end, x, y, z)) : groove ? C(flute, x, y, z) : C(a, x, y, z));
  }
}
const hammer = (g, y, z, col, l) => { g.box(-1, y, z, 1, y + 3, z + 2, col); g.box(0, y + 3, z - 1, 0, y + 5, z, col); g.set(0, y + 6, z - 2, l); };
const spark = (g, pts, col) => { for (const [x, y, z] of pts) g.set(x, y, z, col); };
const sides = (g, x, fn) => { for (const s of [-1, 1]) fn(s * x, s); };
// little pictures, laid on the side of something: '#' the first colour, '+' the second
const pic = (g, x, y, z, rows, a, b) => rows.forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') g.set(x, y - j, z + i, a); else if (c === '+') g.set(x, y - j, z + i, b); }));

// ----------------------------------------------------------------------------------------- revolvers
// o: grip, cap, frame [d, m, l], cyl, flute, barrel fn, len, r: the cylinder's, br: the barrel's
function revolver(g, o) {
  const [d, m, l] = o.frame, r = o.r ?? 5;
  pgrip(g, { col: o.grip, cap: o.cap });
  g.box(-2, 1, -5, 2, 12, -1, (x, y) => (Math.abs(x) === 2 && y > 10 ? null : y > 9 ? l : m)); g.box(-2, 0, 0, 2, 1, 16, d); g.box(-1, 12, 0, 1, 13, 14, l); g.box(-2, 1, 14, 2, 12, 17, (x, y) => (Math.abs(x) === 2 && y > 10 ? null : m));
  cylinder(g, 6, r, 1, 13, o.cyl, o.flute, o.end ?? d, 6);
  tube(g, 0, 8, o.br ?? 2.3, 17, 17 + o.len, o.barrel, 1.4);
  hammer(g, 10, -5, m, l); guard(g, 5, o.guard ?? m, 4, 6);
}
function smallBlind() {
  const g = G(), BLU = 0x2c3e5c, BLUL = 0x7088a8, BLUD = 0x1a2438, BZ = 0x1e6a3c, BZD = 0x14502c;
  const worn = (x, y, z) => (H(x, y, z >> 1) < 0.1 ? STL : y > 0.8 ? BLUL : y < -0.8 ? BLUD : BLU);
  revolver(g, { frame: [BLUD, BLU, BLUL], grip: (x, y, z) => (H(x, y, z) < 0.3 ? BZD : BZ), cap: BLUD, cyl: worn, flute: BLUD, barrel: worn, len: 34, guard: BLU });
  g.box(-1, 2, 18, 1, 5, 34, (x, y) => (y < 3 ? BLUD : BLU)); g.box(0, 11, 48, 0, 13, 50, STL);
  // a gaming chip let into each side of the grip
  sides(g, 3, (x) => { for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const q = Math.hypot(a, b); if (q <= 3.2) g.set(x, -5 + a, -3 + b, q > 2.2 ? (Math.round(Math.atan2(a, b) / TAU * 8 + 8) % 2 ? 0xf0e8d8 : 0xb02a2a) : q < 0.8 ? 0xb02a2a : 0xf0e8d8); } });
  return g;
}
function coldDeck() {
  const g = G(), IC = 0x9adcf4, ICL = 0xeefcff, ICD = 0x4a90b8, COR = glow(0xc8f8ff), W = 0xe4ecf2;
  const frost = (x, y, z) => (H(x, y, z) < 0.22 ? ICL : y > 0.8 ? ICL : y < -0.8 ? ICD : IC);
  revolver(g, { frame: [0x6a7c8c, 0xb4c4d0, 0xf0f8fc], grip: (x, y, z) => (z < -3 ? 0xa8bccc : (y & 3) === 0 ? 0xc4d4e0 : W), cap: ICD, cyl: frost, flute: COR, end: 0x6a7c8c, barrel: frost, len: 40, r: 5.3, br: 2.6, guard: 0xb4c4d0 });
  for (let z = 19; z <= 54; z += 3) { const n = 2 + Math.floor(H(z, 1, 4) * 6); for (let i = 0; i < n; i++) g.set(0, 5 - i, z, i === n - 1 ? COR : i ? IC : ICL); } // icicles under the barrel
  for (let z = 16; z <= 56; z++) if (H(z, 9, 2) < 0.7) g.set(0, 11, z, 0xffffff);
  g.set(0, 8, 57, COR); g.set(0, 9, 57, COR);
  sides(g, 3, (x) => pic(g, x, 9, 2, ['..#..', '#.#.#', '.###.', '#.#.#', '..#..'].map((r) => r + '....'), COR)); // a snowflake
  return g;
}
function tableStakes() {
  const g = G(), B2 = lit(BK, 0x24202c, 0x4c4658), RED = 0xd02838, WH = 0xf4f0e4;
  revolver(g, { frame: [BK, 0x24202c, 0x4c4658], grip: (x, y, z) => ((y + z) % 4 === 0 ? 0x5a1420 : 0x3a0c16), cap: GO, cyl: (x, y, z) => (y > 2 ? GL : y < -3 ? GD : GO), flute: GD, end: GD, barrel: (x, y, z) => ((z - 17) % 12 < 2 ? GO : B2(x, y)), len: 30, r: 6, br: 3, guard: GO });
  g.box(-1, 2, 18, 1, 5, 40, BK); g.box(0, 12, 45, 0, 14, 46, GL);
  // the four suits: two to each side, on ivory
  const S = { heart: ['.#.#.', '#####', '#####', '.###.', '..#..'], club: ['..#..', '.###.', '#.#.#', '#####', '..#..'], dia: ['..#..', '.###.', '#####', '.###.', '..#..'], spade: ['..#..', '.###.', '#####', '#.#.#', '..#..'] };
  const lay = (x, y, z, k, c) => { g.box(x, y - 5, z - 1, x, y + 1, z + 5, WH); pic(g, x + Math.sign(x), y, z, S[k], c); };
  lay(4, -1, -5, 'heart', RED); lay(-4, -1, -5, 'spade', BK); lay(4, 7, 20, 'club', BK); lay(-4, 7, 20, 'dia', RED);
  g.set(0, 8, 47, glow(0xff5040));
  return g;
}
function seventhChamber() {
  const g = G(0.015), N = 0x2a2658, NL = 0x5a54a8, ND = 0x161430, PALE = 0xe8e4f8, STAR = glow(0xfff4c8), BLUE = glow(0x9ab0ff), VIO = glow(0xc89aff);
  const sky = (x, y, z) => (H(x, y, z) < 0.07 ? STAR : H(x + 5, y, z) < 0.05 ? BLUE : y > 1 ? NL : y < -1 ? ND : N);
  revolver(g, { frame: [0x9a94b8, PALE, 0xffffff], grip: sky, cap: PALE, cyl: (x, y, z) => ((z + 1) % 6 === 0 ? 0xffffff : PALE), flute: BLUE, end: PALE, barrel: () => null, len: 0, r: 5.4, guard: PALE });
  // four rails for a barrel, with a line of light where the bore would be
  for (const [x, y] of [[-3, 5], [3, 5], [-3, 11], [3, 11]]) for (let z = 16; z <= 58; z++) { g.set(x, y, z, z % 9 === 0 ? 0xffffff : PALE); g.set(x - Math.sign(x), y, z, 0xb8b0d8); }
  for (const z of [16, 30, 44, 57]) for (let x = -3; x <= 3; x++) for (let y = 5; y <= 11; y++) if (Math.max(Math.abs(x), Math.abs(y - 8)) === 3) g.set(x, y, z, 0xffffff);
  for (let z = 17; z <= 60; z++) { g.set(0, 8, z, z % 7 === 3 ? VIO : BLUE); if (z % 14 < 3) for (const [x, y] of [[1, 8], [-1, 8], [0, 9], [0, 7]]) g.set(x, y, z, STAR); }
  // the seventh: a chamber by itself, hanging in the air over the six
  g.ell(0, 19, 7, 2.6, 2.6, 5, (x, y, z) => (Math.abs(x) + Math.abs(y - 19) < 2 ? STAR : VIO)); for (const z of [2, 12]) band(g, 0, 19, 3.6, z, 1, PALE);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; g.set(Math.round(Math.cos(a) * 7), Math.round(19 + Math.sin(a) * 4), 7, STAR); }
  return g;
}

// ----------------------------------------------------------------------------------------- shotguns
// o: wood, butt, rec [d, m, l], barrel fn, z1, r: a barrel's radius, gap: half between the two, fore: its wood
function shotgun(g, o) {
  const [d, m, l] = o.rec, r = o.r ?? 2.9, gap = o.gap ?? 3;
  stock(g, { z0: -36, drop: 8, deep: 9, col: o.wood, butt: o.butt, w: 3 });
  g.box(-4, -2, -3, 4, 7, 13, (x, y, z) => (Math.abs(x) === 4 && (y === -2 || y === 7) ? null : Math.abs(x) === 4 ? C(o.side ?? m, x, y, z) : y === 7 ? l : y < 0 ? d : m));
  for (const s of [-1, 1]) { tube(g, s * gap, 5, r, 14, o.z1, o.barrel, r - 1.1); hammer(g, 7, -4, m, l); g.box(s * 3 - 1, 7, -4, s * 3 + 1, 9, -2, m); g.box(s * 3, 10, -5, s * 3, 12, -4, l); }
  g.box(0, 6, 14, 0, 8, o.z1, o.rib ?? d);
  for (let z = 15; z <= 44; z++) for (let x = -6; x <= 6; x++) for (let y = -3; y <= 3; y++) { if (Math.hypot(x / 6.2, (y - 2) / 5) > 1) continue; g.set(x, y, z, z === 15 || z >= 43 ? C(o.butt, x, y, z) : C(o.fore ?? o.wood, x, y, z)); }
  guard(g, 6, o.guard ?? m, 4, 7); g.box(0, -5, 3, 0, -2, 3, IRD);
}
function getOffMyLand() {
  const g = G(0.05), W = wood(0x9a8058, 0x7a6240, 0xb89c70), RUST = 0x7a4a30, ROPE = 0xc8b080;
  const old = (x, y, z) => (H(x, y, z >> 1) < 0.2 ? RUST : y > 1 ? IRL : y < -1 ? IRD : IR);
  shotgun(g, { wood: W, butt: 0x4a3a28, rec: [IRD, IR, IRL], barrel: old, z1: 72, rib: IRD });
  // a split in the stock, bound with rope; wire round the fore-end; a patch nailed on
  for (let z = -20; z <= -12; z++) { const k = (-2 - z) / 34, top = Math.round(3 - k * 8), h = Math.round(5 + (k < 0.2 ? 0 : (k - 0.2) / 0.8) * 9); for (let y = top - h - 1; y <= top + 1; y++) for (const x of [-4, 4]) g.set(x, y, z, z % 2 ? ROPE : 0x9a8458); for (let x = -4; x <= 4; x++) { g.set(x, top + 1, z, z % 2 ? ROPE : 0x9a8458); g.set(x, top - h - 1, z, z % 2 ? ROPE : 0x9a8458); } }
  sides(g, 4, (x) => { g.box(x, -10, -33, x, -5, -26, 0xb89468); for (const [y, z] of [[-10, -33], [-10, -26], [-5, -33], [-5, -26]]) g.set(x, y, z, IRL); });
  // a board hung from the barrels, with a line through what you are doing here
  for (const z of [50, 62]) g.box(0, -2, z, 0, 3, z, ROPE);
  g.box(-1, -13, 46, 1, -3, 66, (x, y, z) => (H(1, y, z >> 2) < 0.2 ? 0xa88a5c : 0xcab080));
  sides(g, 2, (x) => { for (let i = 0; i <= 8; i++) { g.set(x, -12 + i, 52 + i, 0xb02418); g.set(x, -12 + i, 53 + i, 0xb02418); g.set(x, -4 - i, 52 + i, 0xb02418); g.set(x, -4 - i, 53 + i, 0xb02418); } });
  return g;
}
function dragonsCough() {
  const g = G(), R1 = 0x9a2214, R2 = 0xd04a20, R3 = 0x5a100c, HORN = 0xe8d8b0, FIRE = glow(0xff7a20), HOT = glow(0xffd060), EYE = glow(0xffe840);
  const scale = (x, y, z) => ((z + (Math.round(Math.atan2(y, x) * 3) & 1) * 2) % 4 === 0 ? R3 : y > 1 ? R2 : R1);
  shotgun(g, { wood: wood(0x3a1a12, 0x260e0a, 0x5a2a1a), butt: HORN, rec: [R3, R1, R2], side: (x, y, z) => ((y + z) % 3 ? R1 : R2), barrel: scale, z1: 62, rib: R3, guard: HORN });
  // a head at the end of each: jaws open, fire at the back of the throat
  for (const s of [-1, 1]) {
    const x0 = s * 5;
    g.ell(x0, 7, 65, 4, 3.4, 6, (x, y, z) => ((x + y + z) % 3 ? R1 : R2)); g.ell(x0, 9, 71, 3.2, 2, 6, R1); g.ell(x0, 1, 70, 3, 1.4, 6, R3);
    g.ell(x0, 5, 69, 2.2, 2.4, 4, (x, y, z) => (z < 69 ? HOT : FIRE)); for (let i = 0; i < 5; i++) g.set(x0 + (i % 3) - 1, 5 + (i % 2), 73 + i, i < 2 ? HOT : FIRE);
    for (const dx of [-3, 3]) for (const z of [68, 71, 74]) { g.set(x0 + dx, 6, z, HORN); g.set(x0 + dx, 3, z + 1, HORN); }
    for (let i = 0; i <= 8; i++) g.ell(x0 + s * (2 + i * 0.3), 10 + i * 0.6, 64 - i * 1.6, 1.1 - i * 0.09, 1.1 - i * 0.09, 1, HORN);
    g.box(x0 + s * 4, 9, 67, x0 + s * 4, 10, 68, EYE); g.box(x0 - s * 4, 9, 67, x0 - s * 4, 10, 68, EYE); g.set(x0, 11, 76, R3);
  }
  for (let z = 16; z <= 58; z += 5) g.box(0, 9, z, 0, 11 - ((z / 5) & 1), z + 2, HORN); // a crest of spines
  return g;
}
function wakeNeighbours() {
  const g = G(0.02), W = 0xf0eee8, WD = 0xc4c0b8, PK = glow(0xffb0e0);
  shotgun(g, { wood: (x, y, z) => ((y * 2 + z + 90) % 9 === 0 ? WD : W), butt: GO, rec: [GD, GO, GL], side: (x, y, z) => ((y + z) % 5 === 0 ? GD : GO), barrel: (x, y, z) => (z % 13 < 2 ? GO : y > 1 ? 0xffffff : y < -1 ? WD : W), z1: 56, rib: GO, guard: GO });
  // two trumpets, side by side
  for (const s of [-1, 1]) for (let z = 55; z <= 74; z++) { const t = (z - 55) / 19, r = 2.8 + t * t * 6.2; for (let a = 0; a < 64; a++) { const th = (a / 64) * TAU, x = Math.cos(th) * r; if (s * x < -2.6) continue; g.set(Math.round(s * 4 + x), Math.round(5 + Math.sin(th) * r), z, z >= 73 ? GL : a % 16 < 2 ? GD : GO); } }
  for (const s of [-1, 1]) g.ell(s * 4, 5, 57, 1.6, 1.6, 1, PK);
  // valves on top, and a bell slung below
  for (const z of [20, 26, 32]) { tube(g, 0, 10, 1.6, z, z + 2, GO); g.box(-1, 11, z, 1, 15, z + 2, W); g.box(-1, 16, z, 1, 16, z + 2, GL); }
  g.box(0, -5, 50, 0, 2, 50, GD); for (let y = -14; y <= -5; y++) { const r = 1.5 + (-5 - y) * 0.42; for (let a = 0; a < 36; a++) { const t = (a / 36) * TAU; g.set(Math.round(Math.cos(t) * r), y, Math.round(50 + Math.sin(t) * r), y === -14 ? GL : GO); } } g.box(0, -16, 50, 0, -13, 50, GD);
  return g;
}
function threshold() {
  const g = G(0.02), DR = 0x143c30, DRL = 0x24604c, DRD = 0x0c241e, VO = glow(0x9a5aff), VOL = glow(0xe0c0ff);
  // the stock is a door: panels, hinges, and a keyhole with a light behind it
  stock(g, { z0: -38, drop: 5, deep: 11, w: 3, butt: BR, col: (x, y, z) => (Math.abs(x) === 3 ? ((z > -34 && z < -23 && y < -1) || (z > -20 && z < -9) ? ((y + z) % 7 === 0 ? DR : DRD) : DRL) : DR) });
  sides(g, 4, (x) => { g.box(x, -5, -30, x, -4, -28, VOL); g.box(x, -8, -29, x, -6, -29, VO); ring(g, x, -5, -14, 3, 3, GL, 24); g.box(x, -3, -15, x, -2, -13, BR); });
  // the barrels are the frame: two square posts, a lintel across the mouth, and something dark standing in it
  g.box(-4, -2, -3, 4, 7, 13, (x, y, z) => (Math.abs(x) === 4 && (y === -2 || y === 7) ? null : (z + 3) % 8 === 0 ? BR : BKL));
  sides(g, 1, (q, s) => { g.box(Math.min(s * 2, s * 6), 1, 14, Math.max(s * 2, s * 6), 8, 66, (x, y, z) => (y === 8 ? 0x4a4458 : Math.abs(x) === 2 ? BK : (z % 17) < 3 ? BR : BKL)); g.box(s * 7, 3, 24, s * 7, 5, 30, BR); g.box(s * 7, 3, 46, s * 7, 5, 52, BR); g.box(s * 3, 9, -4, s * 3, 12, -2, BR); });
  g.box(-1, 2, 14, 1, 7, 62, INK); g.box(-9, 9, 62, 9, 11, 68, (x, y, z) => (y === 11 ? BRL : BR)); g.box(-8, -2, 62, 8, 0, 68, (x, y) => (y === 0 ? BR : BRD)); // lintel and sill
  sides(g, 1, (q, s) => g.box(Math.min(s * 7, s * 8), 1, 62, Math.max(s * 7, s * 8), 8, 68, BKL));
  for (let x = -6; x <= 6; x++) for (let y = 1; y <= 8; y++) { const e = H(x, y, 3); g.set(x, y, 67, e < 0.12 ? VOL : e < 0.4 ? VO : INK); }
  for (let z = 15; z <= 44; z++) for (let x = -6; x <= 6; x++) for (let y = -3; y <= 0; y++) if (!(Math.abs(x) === 6 && y === -3)) g.set(x, y, z, z === 15 || z === 44 ? BR : (z - 15) % 14 < 2 ? DRL : DR);
  guard(g, 6, BR, 4, 7); spark(g, [[0, 13, 65], [-3, 13, 65], [3, 13, 65]], VOL);
  return g;
}

// ----------------------------------------------------------------------------------------- rifles
// o: wood, butt, rec, barrel fn, z1, br, fz: where the fore-end stops, bolt, z0, w
function rifle(g, o) {
  const [d, m, l] = o.rec;
  stock(g, { z0: o.z0 ?? -38, drop: 7, deep: 7, w: 2, col: o.wood, butt: o.butt });
  g.box(-2, 0, -1, 2, 3, o.fz ?? 66, (x, y, z) => (Math.abs(x) === 2 && (y === 0 || y === 3) ? null : z >= (o.fz ?? 66) - 2 ? C(o.butt, x, y, z) : C(o.wood, x, y, z)));
  plate(g, -2, 4, -3, 2, 7, 18, m); tube(g, 0, 5, o.br ?? 2, 19, o.z1, o.barrel, 1.2);
  g.box(2, 6, 0, 6, 6, 1, l); g.ell(7, 5, 0.5, 1.4, 1.4, 1.4, o.bolt ?? l); guard(g, 5, o.guard ?? m, 4, 6); g.box(0, 8, o.z1 - 3, 0, 9, o.z1 - 2, l);
}
const scope = (g, y, z0, z1, a, b, lens, r = 2.3) => { tube(g, 0, y, r - 0.7, z0, z1, a); tube(g, 0, y, r, z0, z0 + 5, (x, yy, z) => (z === z0 ? lens : b)); tube(g, 0, y, r + 0.6, z1 - 6, z1, (x, yy, z) => (z === z1 && Math.hypot(x, yy) < r - 0.2 ? lens : b)); for (const k of [0.3, 0.7]) { const z = Math.round(z0 + (z1 - z0) * k); g.box(0, 7, z, 0, y - 1, z + 1, a); } };
function patience() {
  const g = G(0.03), W = wood(0x6a4a2c, 0x50361e, 0x8a6640), MO = 0x5a7a3a;
  rifle(g, { wood: W, butt: BR, rec: [STD, ST, STL], barrel: lit(STD, 0x7a828e, STL), z1: 104, fz: 74 });
  // the winters: a hundred and four notches, in fives, all the way along
  sides(g, 2, (x) => { for (let i = 0; i < 52; i++) if (i % 5 !== 4) g.set(x, 1, 21 + i, 0xe8d8b0); });
  for (let z = -30; z <= -20; z++) sides(g, 3, (x) => { if (H(z, x, 1) < 0.6) g.box(x, -7 - (z & 1), z, x, -5, z, MO); }); // it has stood still long enough for moss
  // a snail in brass, going along the top of the barrel
  g.ell(0, 11, 58, 1.8, 2.6, 2.6, (x, y, z) => ((Math.round(Math.hypot(y - 11, z - 58) * 1.4) & 1) ? BRD : BRL)); g.box(-1, 8, 55, 1, 8, 64, BRL); g.box(0, 9, 63, 0, 11, 64, BRL); g.set(1, 12, 64, BRL); g.set(-1, 12, 64, BRL);
  g.box(-1, 8, 10, 1, 11, 11, STD); g.set(0, 11, 10, null); for (let z = -10; z <= -4; z++) for (const x of [-2, 2]) g.box(x, -2, z, x, 2, z, z & 1 ? 0x7a5a3a : 0x5a4028);
  return g;
}
function frostbiteMile() {
  const g = G(), W = wood(0xe8ecee, 0xc8d2d8, 0xffffff), B1 = 0x3a78a8, BL = 0xa8e4ff, COR = glow(0xc0f4ff), FUR = 0xf4f4f0;
  rifle(g, { wood: W, butt: B1, rec: [0x24506e, B1, BL], barrel: (x, y, z) => (z > 60 && H(x, y, z) < (z - 60) / 50 ? (H(z, x, y) < 0.3 ? COR : 0xe8fbff) : y > 0.8 ? BL : y < -0.8 ? 0x24506e : B1), z1: 100, fz: 64, bolt: COR });
  scope(g, 11, -4, 26, 0x24506e, B1, COR);
  // fur where the hands go, and it has begun to grow crystals toward the far end
  for (const [a, b] of [[24, 40], [-9, -3]]) for (let z = a; z <= b; z++) for (let x = -4; x <= 4; x++) for (let y = -2; y <= 5; y++) if (Math.hypot(x / 4, (y - 1.5) / 3.6) <= 1.05 && Math.hypot(x / 3, (y - 1.5) / 2.6) > 1 && H(x, y, z) < 0.8 && !(a < 0 && y > 3)) g.set(x, y, z, H(z, x, y) < 0.3 ? 0xd4d8d8 : FUR);
  for (let i = 0; i < 15; i++) { const z = 68 + i * 2.2, a = i * 2.3, n = 3 + Math.floor(H(i, 2, 3) * 5); g.line(0, 5, z, Math.cos(a) * n, 5 + Math.sin(a) * n, z + 3, (x, y, zz) => ((x + y + zz) & 1 ? COR : 0xe0f8ff), 0.6); }
  return g;
}
function antlerAndBrass() {
  const g = G(), A = 0xd8c8a4, AL = 0xf4ecd4, AD = 0xa08a64, DW = wood(0x4a2a18, 0x341c0e, 0x6a4026);
  rifle(g, { wood: DW, butt: A, rec: [BRD, BR, BRL], barrel: (x, y, z) => (z % 22 < 3 ? BRL : y > 0.8 ? STL : 0x5a5450), z1: 98, fz: 60, guard: BRL, bolt: A });
  scope(g, 11, -2, 24, BRD, BR, glow(0xffe8a0));
  // the stag, engraved, on the brass; and he has the rifle
  sides(g, 3, (x) => pic(g, x, 7, 2, ['#.#....', '.#.....', '.##..##', '..####.', '..#..#.', '.......'], INK));
  // branches of antler that run along under the barrel and rise at the end
  const prong = (x0, y0, z0, x1, y1, z1, r) => g.line(x0, y0, z0, x1, y1, z1, (x, y, z) => ((x + y * 2 + z) % 5 === 0 ? AD : y > (y0 + y1) / 2 ? AL : A), r);
  for (const s of [-1, 1]) {
    prong(s * 3, 1, 34, s * 4, -1, 62, 1.3); prong(s * 4, -1, 62, s * 7, 6, 80, 1.1);
    prong(s * 4, 0, 46, s * 7, 7, 52, 0.8); prong(s * 4, -1, 56, s * 8, 9, 64, 0.8); prong(s * 6, 3, 72, s * 9, 13, 76, 0.7); prong(s * 7, 6, 80, s * 6, 12, 90, 0.6);
    prong(s * 2, -8, -36, s * 4, -14, -30, 0.9); prong(s * 2, -6, -28, s * 3, -13, -20, 0.8);
  }
  return g;
}
function thousandYardSilence() {
  const g = G(0.015), P = 0xdce8ea, PL = 0xffffff, PD = 0x8aa0a8, DK = 0x2a3a48, LN = glow(0x8ad8ff), LNL = glow(0xe0faff);
  rifle(g, { wood: (x, y, z) => ((z + 200) % 16 === 0 ? PD : y > 2 ? PL : P), butt: DK, rec: [PD, P, PL], barrel: (x, y, z) => (y > 0.8 ? PL : y < -0.8 ? PD : P), z1: 112, fz: 70, bolt: LN, guard: DK });
  g.box(-2, -9, -24, 2, -3, -16, null); // the stock is cut away in the middle
  // a line of cold light runs the length of it
  sides(g, 3, (x) => { for (let z = 0; z <= 68; z++) if (z % 10 < 8) g.set(x, 2, z, LN); });
  scope(g, 12, -6, 24, DK, 0x4a6070, LNL, 2.6); scope(g, 12, 36, 58, DK, 0x4a6070, LNL, 2.2); // one for the target, one for the weather
  g.box(0, 8, 44, 0, 10, 50, DK); g.box(0, 15, 46, 0, 19, 46, DK); for (const [z, y] of [[42, 20], [43, 19], [44, 18], [48, 18], [49, 19], [50, 20], [46, 20], [46, 21]]) g.set(0, y, z, LNL); // (a vane)
  // the mouth: rings that hang round the barrel without touching it, and swallow the sound
  for (let i = 0; i < 7; i++) { const z = 84 + i * 5, r = 4.6 + Math.sin(i * 0.52) * 2; band(g, 0, 5, r, z, 2, (a) => (a % 10 === 0 ? LN : i & 1 ? DK : P)); }
  g.set(0, 5, 113, LNL); g.set(0, 5, 114, LN);
  // a folded stand
  sides(g, 1, (q, s) => g.line(s * 2, 0, 66, s * 5, -4, 40, DK, 0.7));
  return g;
}

// ----------------------------------------------------------------------------------------- repeaters
// o: wood, butt, rec, side fn, barrel fn, tubeC, z1, w: half the receiver's width, lever, fore
function repeater(g, o) {
  const [d, m, l] = o.rec, w = o.w ?? 2;
  stock(g, { z0: -32, drop: 9, deep: 6, w: 2, col: o.wood, butt: o.butt });
  g.box(-w, 0, -2, w, 9, 20, (x, y, z) => (Math.abs(x) === w && (y === 0 || y === 9) ? null : Math.abs(x) === w ? C(o.side ?? m, x, y, z) : y === 9 ? l : m));
  ring(g, 0, -6, 4, 5, 9, o.lever ?? m, 70); ring(g, 1, -6, 4, 5, 9, o.lever ?? m, 70); g.box(0, -4, 9, 0, -1, 9, IRD); g.set(0, -5, 8, IRD);
  for (let z = 21; z <= o.z1; z++) { for (let x = -2; x <= 2; x++) for (let y = 4; y <= 8; y++) { if (Math.abs(x) + Math.abs(y - 6) > 3) continue; if (z > o.z1 - 4 && Math.abs(x) + Math.abs(y - 6) < 2) { if (z === o.z1 - 3) g.set(x, y, z, INK); continue; } g.set(x, y, z, C(o.barrel, x, y - 6, z)); } }
  tube(g, 0, 1, 1.5, 21, o.z1 - 8, o.tube ?? d); g.box(-1, 0, o.z1 - 7, 1, 2, o.z1 - 6, l);
  g.box(-3, 0, 22, 3, 4, 46, (x, y, z) => (Math.abs(x) === 3 && (y === 0 || y === 4) ? null : z === 22 || z === 46 ? C(o.butt, x, y, z) : C(o.fore ?? o.wood, x, y, z)));
  if (!o.noHammer) hammer(g, 9, -4, m, l); g.box(0, 9, o.z1 - 5, 0, 11, o.z1 - 4, l);
}
function wordInEdgeways() {
  const g = G(0.02), ASH = wood(0xd8c4a0, 0xc0a880, 0xecdcc0), RIB = 0x3a5a9a;
  repeater(g, { wood: ASH, butt: STD, rec: [STD, ST, STL], side: (x, y, z) => ((z + 2) % 6 === 0 ? STL : ST), barrel: lit(STD, ST, STL), z1: 88, w: 1, lever: STL });
  // as narrow as a sentence: a slit right through the receiver, and a blue ribbon tied round its wrist
  g.box(-1, 4, 2, 1, 4, 17, null); g.box(0, 5, 2, 0, 5, 17, STL);
  for (let z = -9; z <= -6; z++) for (let y = -4; y <= 3; y++) for (const x of [-2, 2]) g.set(x, y, z, RIB); g.box(-2, 3, -9, 2, 3, -6, RIB); g.box(-2, -4, -9, 2, -4, -6, RIB);
  for (const s of [-1, 1]) { g.ell(s * 4, 0, -7, 2, 1.6, 1.6, (x, y) => (Math.abs(x) === 4 && y === 0 ? RIB : 0x5a80c8)); g.line(s * 3, -3, -8, s * 5, -13, -11, RIB, 0.6); }
  // eight small quotation marks along the barrel
  sides(g, 3, (x) => { for (let z = 50; z <= 80; z += 8) { g.set(x - Math.sign(x), 7, z, BRL); g.set(x - Math.sign(x), 6, z, BRL); g.set(x - Math.sign(x), 7, z + 2, BRL); g.set(x - Math.sign(x), 6, z + 2, BRL); } });
  return g;
}
function nettlebed() {
  const g = G(), V = 0x6a8a3a, VL = 0xa8c050, VD = 0x3a5a24, STING = glow(0xc8ff70);
  repeater(g, { wood: wood(0x3a3420, 0x2a2616, 0x5a5030), butt: V, rec: [VD, V, VL], side: (x, y, z) => (H(x, y, z) < 0.25 ? VL : V), barrel: (x, y, z) => ((z >> 2) % 3 === 0 ? VD : y > 0 ? 0x9a8a5a : 0x6a5c38), z1: 82, lever: VL });
  // a stem wound along the barrel, with toothed leaves off it in pairs
  for (let z = 14; z <= 84; z++) { const a = z * 0.22; g.set(Math.round(Math.cos(a) * 3.4), Math.round(5 + Math.sin(a) * 4), z, VD); }
  const leaf = (x, y, z, s, up, n) => { for (let i = 0; i <= n; i++) { const w = Math.round(Math.sin((i / n) * Math.PI) * 2.4) + (i % 2); for (let k = -w; k <= w; k++) g.set(x + s * i * 0.9, y + up * i * 0.7, z + k, k === 0 ? VL : Math.abs(k) === w && i % 2 ? STING : V); } };
  for (let i = 0; i < 8; i++) { const z = 24 + i * 8, n = 5 + (i % 3); leaf(2, 5, z, 1, i & 1 ? 1 : -0.6, n); leaf(-2, 5, z + 3, -1, i & 1 ? -0.6 : 1, n); }
  leaf(2, -6, -24, 1, 0.8, 5); leaf(-2, -6, -24, -1, 0.8, 5); g.set(0, 6, 83, STING); g.set(0, 6, 84, STING);
  return g;
}
function finalOffer() {
  const g = G(0.02), VEL = (x, y, z) => ((x + y + z) % 3 === 0 ? 0x7a1428 : 0x5a0e1e), IV = 0xf4ecd8;
  repeater(g, { wood: VEL, butt: GO, rec: [GD, GO, GL], side: (x, y, z) => (Math.sin(z * 0.8) * 2 + 4.5 - y > -0.7 && Math.sin(z * 0.8) * 2 + 4.5 - y < 0.7 ? GD : GO), barrel: lit(GD, GO, GL), z1: 80, lever: GL, noHammer: true });
  // the hammer is a gavel
  g.box(0, 9, -5, 0, 14, -3, 0x5a2e18); tube(g, 0, 16, 2.6, -10, 0, (x, y, z) => (z === -10 || z === 0 || z === -5 ? GL : 0x6a3a20));
  // studs along the velvet; the ticket on its string: LOT, and a number
  for (let z = -28; z <= -8; z += 4) sides(g, 3, (x) => g.set(x, Math.round(-1 + (z + 8) * 0.28), z, GL));
  g.line(0, 0, 52, 0, -6, 54, IV, 0.4); g.box(-1, -19, 49, 1, -7, 59, (x, y, z) => ((y === -7 && Math.abs(z - 54) > 3) || (y === -8 && Math.abs(z - 54) > 4) ? null : IV));
  sides(g, 2, (x) => pic(g, x, -10, 51, ['##.#.##', '#..#.#.', '##.#.##', '.#.#.#.', '##.#.##'], 0x8a1a1a));
  for (const z of [50, 60, 70]) g.box(-3, 3, z, 3, 9, z + 1, (x, y) => (Math.abs(x) + Math.abs(y - 6) > 4 || Math.abs(x) + Math.abs(y - 6) < 3 ? null : 0xffffff));
  return g;
}
function anotherThing() {
  const g = G(0.015), N = 0x2c3e6a, NL = 0x6a88c8, ND = 0x16203c, BO = glow(0x8ac8ff), BOL = glow(0xffffff), SH = glow(0xffd86a);
  repeater(g, { wood: (x, y, z) => (H(x, y, z) < 0.06 ? BOL : (y * 2 + z + 80) % 9 === 0 ? NL : N), butt: STL, rec: [0x8a94a8, 0xd0d8e8, 0xffffff], side: (x, y, z) => ((Math.abs(((z + 40) % 8) - 4) + 2 === y || Math.abs(((z + 40) % 8) - 4) + 3 === y) ? BO : 0xd0d8e8), barrel: (x, y, z) => (z % 10 < 2 ? STL : y > 0 ? NL : N), z1: 90, lever: 0xffffff });
  // the shells go round it without end: a figure of eight, over the receiver and under, never coming out the same place
  for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, z = 26 + Math.sin(a) * 26, x = Math.sin(a * 2) * 7, y = 5 + Math.cos(a) * 9; g.ell(x, y, z, 1.3, 1.3, 2.1, (X, Y, Z) => (Z > z + 0.6 ? BRL : i % 3 === 0 ? SH : BR)); }
  // and lightning, between one word and the next, along the top
  let y = 10; for (let z = 22; z <= 88; z++) { y += H(z, 3, 3) < 0.5 ? 1 : -1; y = Math.max(9, Math.min(13, y)); g.set(0, y, z, z % 4 ? BO : BOL); }
  g.set(0, 6, 91, BOL); g.set(0, 6, 92, BO);
  return g;
}

// ----------------------------------------------------------------------------------------- assault rifles
// o: body [d, m, l], side fn, grip, stockC, mag: 'curve' | 'drum' | false, shroud fn, z1, sight
function assault(g, o) {
  const [d, m, l] = o.body;
  pgrip(g, { col: o.grip ?? ((x, y) => (y % 2 ? BKL : BK)), cap: d });
  g.box(-3, 2, -16, 3, 12, 28, (x, y, z) => (Math.abs(x) === 3 && (y === 2 || y === 12) ? null : Math.abs(x) === 3 ? C(o.side ?? m, x, y, z) : y === 12 ? l : y === 2 ? d : m));
  g.box(-2, 5, -38, 2, 10, -17, (x, y, z) => (y === 10 ? l : C(o.stockC ?? d, x, y, z))); g.box(-2, -3, -42, 2, 11, -38, (x, y) => (y % 2 ? d : m)); g.line(0, 4, -18, 0, -2, -38, d, 0.9);
  if (o.mag !== 'drum' && o.mag !== false) for (let y = 1; y >= -18; y--) { const z = 15 + Math.round(y * y * 0.024); g.box(-2, y, z, 2, y, z + 8, y === -18 ? l : y % 5 === 0 ? d : m); }
  if (o.mag === 'drum') { for (let x = -3; x <= 3; x++) for (let y = -9; y <= 9; y++) for (let z = -9; z <= 9; z++) { const q = Math.hypot(y, z); if (q <= 8.6) g.set(x, -8 + y, 19 + z, Math.abs(x) === 3 ? (q > 7.4 ? l : Math.round(Math.atan2(y, z) / TAU * 12 + 12) % 2 ? m : d) : m); } g.box(-2, 0, 15, 2, 2, 23, d); }
  g.box(-3, 3, 29, 3, 11, 58, (x, y, z) => (Math.abs(x) === 3 && (y === 3 || y === 11) ? null : C(o.shroud ?? ((X, Y, Z) => (Math.abs(X) === 3 && Y > 4 && Y < 10 && Z % 8 < 4 ? INK : Y === 11 ? l : m)), x, y, z)));
  tube(g, 0, 7, 1.7, 59, o.z1, o.barrel ?? lit(d, m, l), 1.1);
  if (!o.noRail) g.box(-1, 13, -10, 1, 13, 48, (x, y, z) => (z % 4 < 2 ? d : m));
  guard(g, 6, d, 3, 6);
}
function atEase() {
  const g = G(0.03), A = 0x7c828a, AL = 0xacb2ba, AD = 0x565c64, STR = 0x8a7450, LF = 0x4a8a3a;
  assault(g, { body: [AD, A, AL], side: (x, y, z) => (y === 7 && z > -12 && z < 24 ? AD : A), z1: 78, grip: (x, y) => (y % 3 ? 0x6a5030 : 0x54401f), stockC: wood(0x7a5c3a, 0x5c4428, 0x9a7a54) });
  g.box(-2, 14, 0, 2, 18, 3, AD); g.box(0, 14, 44, 0, 18, 45, AD); g.box(-1, 16, 0, 1, 17, 3, null);
  for (let i = 0; i <= 90; i++) { const k = i / 90, z = -38 + k * 92, y = 1 - Math.sin(k * Math.PI) * 17 + k * 1; g.box(-1, Math.round(y), Math.round(z), 1, Math.round(y), Math.round(z), i % 6 ? STR : 0xa89068); } // a strap, worn soft
  // someone has put a poppy in it
  g.line(0, 7, 78, 1, 12, 86, LF, 0.5); g.ell(1, 9, 82, 2, 0.6, 1, LF);
  for (let a = 0; a < 5; a++) { const t = (a / 5) * TAU; g.ell(1 + Math.cos(t) * 2.6, 13 + Math.sin(t) * 2.6, 87, 2, 2, 1, (x, y) => ((x + y) & 1 ? 0xe03020 : 0xc02018)); } g.ell(1, 13, 88, 1.2, 1.2, 1, BK); g.set(1, 13, 89, 0xf0d060);
  return g;
}
function stormDrill() {
  const g = G(0.02), W = 0xe0e8ea, WD = 0x94a6ac, WL = 0xffffff, CU = 0xc87840, CUL = 0xf0b078, BO = glow(0x8ac0ff), BOL = glow(0xffffff);
  assault(g, { body: [WD, W, WL], side: (x, y, z) => (y === 5 && (z + 60) % 6 < 3 ? BO : W), z1: 84, shroud: (x, y, z) => (Math.abs(x) <= 1 && y > 4 && y < 10 ? BO : null), noRail: true });
  // copper, wound and wound round the barrel, and what it has gathered jumping between the turns
  for (let i = 0; i < 520; i++) { const a = i * 0.16, z = 29 + i * 0.058, r = 5.2; g.set(Math.round(Math.cos(a) * r), Math.round(7 + Math.sin(a) * r), Math.round(z), (i >> 2) % 5 === 0 ? CUL : CU); }
  tube(g, 0, 7, 2.4, 29, 58, (x, y, z) => ((z + (x > 0 ? 2 : 0)) % 5 < 2 ? BOL : BO));
  for (const z of [28, 60, 82]) band(g, 0, 7, z === 28 || z === 60 ? 6.2 : 3.4, z, 2, WD);
  for (const s of [-1, 1]) { g.line(s * 3, 13, 20, s * 6, 20, 28, CU, 0.8); g.ell(s * 6, 21, 29, 1.6, 1.6, 1.6, BO); }
  let x = -6; for (let i = 0; i <= 12; i++) g.set(x + i, 21 + (i % 3) - 1, 29, i % 2 ? BO : BOL); // an arc from one post to the other
  g.box(-1, 13, -8, 1, 14, 12, WD); g.set(0, 7, 85, BOL);
  return g;
}
function nobodysOrders() {
  const g = G(0.03), SCR = 0x8a8e96;
  // black all over, and filed bright where it used to say something
  const filed = (y0, y1, z0, z1) => (y, z) => y >= y0 && y <= y1 && z >= z0 && z <= z1, F = [filed(5, 9, -10, 0), filed(4, 6, 6, 16), filed(8, 10, 12, 24)];
  assault(g, { body: [BK, 0x26242c, 0x46424e], side: (x, y, z) => (F.some((f) => f(y, z)) ? ((y * 2 + z + 40) % 4 === 0 ? 0xc8ccd4 : SCR) : H(x, y, z) < 0.05 ? 0x46424e : 0x26242c), z1: 70, mag: 'drum', stockC: BK });
  tube(g, 0, 7, 3.2, 66, 82, (x, y, z) => (z % 5 === 0 ? INK : y > 1 ? 0x46424e : 0x26242c), 1.6); // a fat black muzzle
  g.box(-2, 14, -2, 2, 19, 12, (x, y, z) => (Math.abs(x) === 2 && y === 19 ? null : z === 12 && Math.abs(x) < 2 && y > 15 && y < 19 ? glow(0xff3a2a) : z === -2 && Math.abs(x) < 2 && y > 15 && y < 19 ? 0x5a1410 : BK));
  g.line(-3, 1, 40, -3, -9, 46, BK, 1.4); g.line(3, 1, 40, 3, -9, 46, BK, 1.4); g.box(-3, -11, 45, 3, -9, 48, 0x26242c); // a grip for the other hand
  sides(g, 4, (x) => { g.line(x, 11, 32, x, 4, 54, 0x6a1418, 0.5); }); // one red stripe that nobody gave leave for
  return g;
}
function lastOrder() {
  const g = G(0.015), N = 0x2e3c5c, NL = 0x5c74a4, ND = 0x18203a, TIN = 0xa8a294, FIRE = glow(0xff8a30), HOT = glow(0xffe08a);
  assault(g, { body: [ND, N, NL], z1: 92, mag: 'curve', stockC: N, grip: (x, y) => (y % 3 ? 0x5a4028 : BR),
    side: (x, y, z) => (y === 4 && z % 2 ? BRL : y === 10 && z % 3 ? BRL : N), // (the whole of her orders, in very small letters)
    shroud: (x, y, z) => (y === 11 ? BR : y === 3 ? BRD : Math.abs(x) === 3 && y > 4 && y < 10 && (z + y) % 7 < 3 ? (z % 2 ? FIRE : HOT) : N) });
  const gear = (x, y, z, r, n, c, c2) => { for (let a = -r - 1; a <= r + 1; a++) for (let b = -r - 1; b <= r + 1; b++) { const q = Math.hypot(a, b), tooth = Math.cos(Math.atan2(a, b) * n) > 0.2 ? 1 : 0; if (q <= r + tooth && q > r * 0.35) g.set(x, y + a, z + b, q > r - 1 ? c : (Math.round(Math.atan2(a, b) / TAU * 5 + 5) & 1) ? c2 : null); else if (q <= 1) g.set(x, y + a, z + b, GL); } };
  sides(g, 4, (x) => { gear(x, 7, -6, 5, 10, BRL, BR); gear(x, 6, 7, 4, 8, BR, BRD); gear(x, 8, 18, 5, 10, BRL, BR); });
  // the key in it, still wound; the colours of the regiment, tied under the barrel; a lamp for a sight
  g.box(0, 13, -12, 0, 20, -12, BR); ring(g, 0, 23, -16, 3, 3, BRL, 26); ring(g, 0, 23, -8, 3, 3, BRL, 26); g.box(0, 20, -13, 0, 22, -11, BRL);
  g.box(-2, 14, 18, 2, 21, 24, (x, y, z) => (Math.abs(x) === 2 && Math.abs(z - 21) === 3 ? BR : y === 14 || y === 21 ? BRL : Math.abs(x) < 2 && Math.abs(z - 21) < 3 ? HOT : FIRE)); g.box(0, 22, 21, 0, 23, 21, BR);
  for (let i = 0; i <= 16; i++) { const y = 2 - i, z0 = 62 + Math.round(Math.sin(i * 0.5) * 1.4); g.box(0, y, z0, 0, y, z0 + 9 - (i > 12 ? (i - 12) * 2 : 0), i % 5 === 4 ? GL : (i % 10) < 5 ? 0x8a1c24 : TIN); }
  for (const z of [60, 74, 88]) band(g, 0, 7, 3, z, 2, BRL); g.set(0, 7, 93, HOT); g.set(0, 7, 94, FIRE);
  return g;
}

// ----------------------------------------------------------------------------------------- hand cannons
// o: wood, butt, prof(z) -> the barrel's radius, col fn, z0, z1, bore
function cannon(g, o) {
  stock(g, { z0: o.sz ?? -28, drop: 8, deep: 9, w: 3, wrist: 6, col: o.wood, butt: o.butt });
  const cy = o.cy ?? 6;
  for (let z = o.z0 ?? -3; z <= o.z1; z++) { const r = o.prof(z), R = Math.ceil(r); for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) { const q = Math.hypot(x, y); if (q > r + 0.1) continue; if (z > o.z1 - 9 && q < (o.bore ?? 4)) { if (z === o.z1 - 8) g.set(x, cy + y, z, C(o.throat ?? INK, x, y, z)); continue; } g.set(x, cy + y, z, C(o.col, x, y, z)); } }
  g.box(-2, -4, 26, 2, -1, 38, (x, y, z) => (Math.abs(x) === 2 && y === -4 ? null : z === 26 || z === 38 ? C(o.butt, x, y, z) : C(o.wood, x, y, z))); guard(g, 2, o.guard ?? IR, 4, 6);
}
function cooksRevenge() {
  const g = G(0.05), P = (x, y, z) => (H(x, y, z >> 1) < 0.14 ? 0x5a3a2a : y > 3 ? IRL : y < -3 ? IRD : IR), WD = wood(0x8a6238, 0x6a4828, 0xaa8252), CUP = 0xb87040;
  // a pot with its bottom bored through: the round belly at the back, the rim for a mouth, and its two ears still on
  cannon(g, { wood: WD, butt: 0xb8a078, prof: (z) => (z < 0 ? 4 : z < 30 ? 7 + Math.sin(((z) / 30) * Math.PI) * 3.4 : z < 34 ? 7 : z < 48 ? 7.4 : 9), col: P, z1: 52, bore: 5.6 });
  sides(g, 1, (q, s) => ring(g, s * 12, 7, 15, 3, 4, CUP, 28)); for (const s of [-1, 1]) for (const z of [11, 19]) g.box(Math.min(s * 10, s * 12), 7, z, Math.max(s * 10, s * 12), 7, z, CUP);
  for (const z of [1, 31, 49]) band(g, 0, 6, z === 49 ? 9.5 : 7.6, z, 1, CUP);
  // the lid is the hammer; the spoon is still in the sling; and something is catching
  for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) if (Math.hypot(x, z) <= 5) g.set(x, 17 + (Math.hypot(x, z) < 3 ? 1 : 0), 14 + z, IRL); g.box(0, 19, 14, 0, 20, 14, CUP); g.ell(0, 21, 14, 1.4, 1, 1.4, CUP);
  g.line(8, -2, -6, 9, 0, 34, 0xd8b880, 0.8); g.ell(9, 0, 38, 1.6, 2.6, 3.6, 0xe8cc98);
  spark(g, [[0, 6, 50], [1, 8, 51], [-2, 7, 52]], glow(0xff8a30)); spark(g, [[3, 16, 48], [-2, 18, 50], [1, 21, 53]], 0xd8d8d0);
  return g;
}
function icebreaker() {
  const g = G(0.03), W = 0xe8f0f4, WD = 0xa8bcc8, BLU = 0x3a6a98, HN = 0xd8c8a8, HND = 0xa08c68, COR = glow(0xb0f0ff), PL = wood(0x4a5a68, 0x34424e, 0x68808e);
  cannon(g, { wood: PL, butt: BLU, prof: (z) => (z < 2 ? 5 : z < 34 ? 6.6 : 7.6), col: (x, y, z) => (z % 11 < 2 ? BLU : y > 3 ? 0xffffff : y < -3 ? WD : W), z1: 44, bore: 4.6, guard: BLU });
  // a ram's head round the mouth, off the prow of a ship: brow, muzzle, and two great curls of horn
  g.ell(0, 14, 40, 6, 4, 7, (x, y, z) => ((x * 3 + y + z) % 4 ? W : WD)); g.ell(0, 13, 48, 4, 3.4, 5, W); g.box(-2, 11, 52, 2, 12, 53, BK); g.box(-1, 14, 53, -1, 14, 53, BK); g.box(1, 14, 53, 1, 14, 53, BK);
  for (const s of [-1, 1]) {
    g.box(s * 5, 14, 44, s * 5, 15, 45, COR); g.ell(s * 8, 13, 36, 2.6, 1, 1.4, WD);
    for (let i = 0; i <= 90; i++) { const a = i / 90, t = -0.6 + a * TAU * 1.05, r = 9 - a * 5; g.ell(s * (7 + a * 4), 10 + Math.cos(t) * r, 36 - Math.sin(t) * r, 2.8 - a * 1.8, 2.8 - a * 1.8, 2.8 - a * 1.8, (x, y, z) => (Math.round(a * 26) % 3 === 0 ? HND : HN)); }
  }
  for (let i = 0; i < 9; i++) { const x = -5 + i * 1.25, n = 3 + Math.floor(H(i, 1, 1) * 6); for (let k = 0; k < n; k++) g.set(x, -1 - k, 41 + (i % 2), k === n - 1 ? COR : 0xc8ecfa); }
  g.ell(0, 6, 38, 3, 3, 1.5, COR);
  return g;
}
function nineAtOnce() {
  const g = G(0.015), PIN = 0xf8f4ea, REDP = 0xc83030;
  cannon(g, { wood: wood(0x8a4a24, 0x6a3418, 0xb06a38), butt: GO, prof: (z) => (z < 2 ? 5 : z < 30 ? 6.4 : 6.4 + ((z - 30) / 16) ** 2 * 4.6), col: (x, y, z) => (z % 10 === 0 ? GD : y > 3 ? GL : y < -3 ? GD : GO), z1: 46, bore: 5, guard: GO });
  // nine little ninepins stood round the mouth of it, and one of them just going over
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.35, cx = Math.cos(a) * 12.5, cy = 6 + Math.sin(a) * 12.5, tip = i === 2 ? 3 : 0; for (let k = 0; k <= 9; k++) { const r = [1.2, 1.7, 1.9, 1.6, 1.1, 0.8, 0.9, 1.2, 1.1, 0.5][k]; g.ell(cx + (tip * k) / 9, cy - (tip * k) / 6, 36 + k * 1.1, r, r, 0.8, k === 5 || k === 6 ? REDP : PIN); } g.line(Math.cos(a) * 8, 6 + Math.sin(a) * 8, 40, cx, cy, 38, GD, 0.5); }
  // the next ball, sitting ready on top, polished
  g.ell(0, 17, 12, 4.4, 4.4, 4.4, (x, y, z) => (y > 18.5 && x < 1 && z > 12 ? 0xb8c0cc : y > 16 ? 0x50545e : 0x2c2e36)); band(g, 0, 6, 7.2, 11, 3, GL); g.box(-3, 12, 8, 3, 12, 16, GO);
  return g;
}
function fullStop() {
  const g = G(0.01), N = 0x201c30, NL = 0x4a4470, ND = 0x100e1a, RIM = glow(0xfff0c8), HAL = glow(0xc0a0ff), HOLE = 0x020104;
  cannon(g, { wood: (x, y, z) => (H(x, y, z) < 0.05 ? RIM : (y + z + 80) % 8 === 0 ? NL : N), butt: 0xd8d4e8, prof: (z) => (z < 2 ? 5 : z < 26 ? 6.2 : 7.4), col: (x, y, z) => (z % 8 === 0 ? 0xd8d4e8 : H(x, y, z) < 0.05 ? HAL : y > 3 ? NL : y < -3 ? ND : N), z1: 30, bore: 5, guard: 0xd8d4e8, throat: HOLE });
  // what it fires: a round black nothing held in front of the mouth, with the light bent into a ring about it
  g.ell(0, 6, 43, 7.4, 7.4, 7.4, HOLE);
  for (let a = 0; a < 150; a++) { const t = (a / 150) * TAU; for (const [r, c, w] of [[9, RIM, 0], [10, RIM, 1], [11, HAL, 1]]) g.set(Math.round(Math.cos(t) * r), Math.round(6 + Math.sin(t) * r), 43 + (a % 3 ? 0 : w), c); }
  for (let a = 0; a < 130; a++) { const t = (a / 130) * TAU; g.set(Math.round(Math.cos(t) * 13), Math.round(6 + Math.cos(t) * 2), Math.round(43 + Math.sin(t) * 13), a % 6 === 0 ? RIM : HAL); g.set(Math.round(Math.cos(t) * 12), Math.round(6 + Math.cos(t) * 2), Math.round(43 + Math.sin(t) * 12), HAL); }
  // three claws that hold it there
  for (let i = 0; i < 3; i++) { const t = (i / 3) * TAU + Math.PI / 2; g.line(Math.cos(t) * 7, 6 + Math.sin(t) * 7, 28, Math.cos(t) * 13, 6 + Math.sin(t) * 13, 36, 0xd8d4e8, 1); g.line(Math.cos(t) * 13, 6 + Math.sin(t) * 13, 36, Math.cos(t) * 11, 6 + Math.sin(t) * 11, 48, 0xd8d4e8, 0.8); }
  return g;
}

// id → as render/legend_models.js LEGEND_MODELS
const M = (build, fx, col, world) => ({ build, fine: 2, fx, col, ...(world ? { world: true } : {}) });
export const GUN_LEGEND_MODELS = {
  small_blind: M(smallBlind, ['glint'], 0x9ab8e0), cold_deck: M(coldDeck, ['cold'], 0xb8f0ff), table_stakes: M(tableStakes, ['dark', 'glint'], 0xf8d060), seventh_chamber: M(seventhChamber, ['star', 'arcane'], 0xb8a8ff, true),
  get_off_my_land: M(getOffMyLand, ['glint'], 0xd8c090), dragons_cough: M(dragonsCough, ['fire'], 0xff7a30), wake_neighbours: M(wakeNeighbours, ['sonic', 'glint'], 0xffc8e8), threshold: M(threshold, ['dark'], 0xa070ff, true),
  patience: M(patience, ['nature'], 0xb8d890), frostbite_mile: M(frostbiteMile, ['cold'], 0xc0f0ff), antler_and_brass: M(antlerAndBrass, ['glint'], 0xf8d888), thousand_yard_silence: M(thousandYardSilence, ['arcane', 'cold'], 0x9ae0ff, true),
  word_in_edgeways: M(wordInEdgeways, ['glint'], 0xb8ccf0), nettlebed: M(nettlebed, ['poison', 'nature'], 0xb8f060), final_offer: M(finalOffer, ['holy', 'glint'], 0xf8e080), another_thing: M(anotherThing, ['lightning', 'star'], 0x9ad0ff, true),
  at_ease: M(atEase, ['nature'], 0xf08070), storm_drill: M(stormDrill, ['lightning'], 0x90c8ff), nobodys_orders: M(nobodysOrders, ['dark'], 0xff5040), last_order: M(lastOrder, ['fire', 'glint'], 0xffa850, true),
  cooks_revenge: M(cooksRevenge, ['fire'], 0xffa060), icebreaker: M(icebreaker, ['cold'], 0xc0f4ff), nine_at_once: M(nineAtOnce, ['sonic', 'glint'], 0xffe080), full_stop: M(fullStop, ['dark', 'star'], 0xd0b0ff, true),
};
