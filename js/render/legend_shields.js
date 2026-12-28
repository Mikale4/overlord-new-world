// The models of the three Legends and the World shield (data/shieldlegends.js). In the hand frame of render/folk.js
// shieldGrid (the fist at the origin, the face of the shield out along +x, y up, z across) but drawn at half the voxel
// (render/signature.js `fine: 2`): 2 cells here are one of a plain shield's. All the looks are this game's own.
import { VX } from './vox.js';

const glow = VX.glow, TAU = Math.PI * 2, H = VX.hash3;
const G = (jit = 0.025) => { const g = new VX.Grid(); g.jit = jit; return g; };
const IR = 0x4a4e56, IRL = 0x7c828c, IRD = 0x2c2f35, BR = 0xb08a3a, BRL = 0xe0c070, LE = 0x4a2f1c, LEL = 0x6a4630;
const mix = (a, b, k) => { const f = (s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k); return (f(16) << 16) | (f(8) << 8) | f(0); };
// what the arm goes through, and what the hand holds
const straps = (g, x = 4) => { g.box(x - 2, -4, -1, x, 4, 1, LE); g.box(x - 2, -1, -4, x - 2, 1, 4, LEL); g.box(x - 1, -1, -5, x, 1, -4, LE).box(x - 1, -1, 4, x, 1, 5, LE); };
const cup = (g, x, y, z, r, col, w = 1) => { for (let a = 0; a < 60; a++) { const t = (a / 60) * TAU; for (let i = 0; i < w; i++) g.set(x, Math.round(y + Math.cos(t) * (r - i)), Math.round(z + Math.sin(t) * (r - i)), col); } };

// The top of a round oak table: seven planks, an iron band, the marks of a great many mugs, and somebody's fork
function innkeepersTable() {
  const g = G(0.03), W = [0x8a5a2c, 0x9a6832, 0x7c4f26, 0x94622e, 0x865628], R = 20;
  straps(g);
  for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) {
    const d = Math.hypot(y, z); if (d > R + 0.3) continue;
    const p = Math.floor((z + 24) / 6), seam = (z + 24) % 6 === 0, knot = Math.hypot((y + p * 13) % 17 - 6, (z + 24) % 6 - 3) < 1.6;
    const col = d > R - 1.6 ? (Math.floor(Math.atan2(y, z) * 6) % 3 ? IR : IRL) : seam ? 0x4a2e16 : knot ? 0x5e3a1a : H(p, y >> 2, z) < 0.2 ? 0xa87438 : W[p % 5];
    g.set(5, y, z, d > R - 1.6 ? IRD : 0x5e3c1e); g.set(6, y, z, col);
    if (d > R - 1.6) g.set(7, y, z, col); // the iron stands a little proud
  }
  for (let a = 0; a < 12; a++) { const t = (a / 12) * TAU; g.set(8, Math.round(Math.cos(t) * (R - 1)), Math.round(Math.sin(t) * (R - 1)), IRL); }
  // rings left by mugs, a burn from a candle, and two letters inside a heart
  cup(g, 6, 9, -8, 4, 0x5a3818); cup(g, 6, 6, -4, 4, 0x64401e); cup(g, 6, -12, 5, 4, 0x5a3818);
  g.ell(6, -9, -10, 0.4, 2.4, 2, 0x20140c);
  for (const [y, z] of [[13, 6], [14, 5], [14, 4], [13, 3], [12, 3], [11, 4], [10, 5], [9, 6], [14, 7], [14, 8], [13, 9], [12, 9], [11, 8], [10, 7]]) g.set(6, y, z, 0xd8a868);
  // where the leg was: a stump with an iron shoe, which does very well for a boss
  for (let x = 7; x <= 11; x++) for (let y = -5; y <= 5; y++) for (let z = -5; z <= 5; z++) { const d = Math.hypot(y, z), r = x < 9 ? 5 : 4.2; if (d <= r) g.set(x, y, z, x === 8 || x === 11 ? (d > r - 1.2 ? IRL : IR) : d > r - 1.2 ? 0x6a421e : 0x9a6832); }
  g.set(12, 0, 0, IRL);
  // the fork
  g.box(7, 3, 12, 12, 3, 12, 0xd8dce4); g.box(12, 2, 12, 13, 4, 12, 0xd8dce4); g.box(13, 1, 12, 17, 1, 12, 0xeef2f6).box(13, 3, 12, 17, 3, 12, 0xeef2f6).box(13, 5, 12, 17, 5, 12, 0xeef2f6).box(13, 1, 12, 13, 5, 12, 0xd8dce4);
  // a stub of candle, stood on the rim and still alight
  g.box(5, 20, -3, 8, 23, 0, 0xf4ead0).set(8, 24, -2, 0xf4ead0).set(9, 21, -1, 0xfff6e0).set(9, 20, -1, 0xf4ead0).box(6, 24, -2, 7, 24, -1, 0xe8dcc0).set(6, 25, -1, 0x2a1a10); g.box(6, 26, -1, 6, 27, -1, glow(0xffb040)).set(6, 28, -1, glow(0xfff0a0));
  return g;
}

// A white garden gate, off its hinges: five pales with pointed heads, two rails, a brace, and the roses
function keepOffTheRoses() {
  const g = G(0.02), W = 0xf0ece0, WD = 0xc8c2b0, WS = 0xa8a290, GR = 0x3a6a2a, GL = 0x5c9440, GD = 0x274c1e;
  straps(g);
  const top = [22, 26, 29, 26, 22];
  for (let i = 0; i < 5; i++) {
    const z0 = -18 + i * 8;
    for (let y = -26; y <= top[i]; y++) for (let k = 0; k < 5; k++) {
      const tip = top[i] - y; if (tip < 3 && Math.abs(k - 2) > tip) continue; // a pointed head
      g.set(6, y, z0 + k, k === 0 ? W : k === 4 ? WS : H(i, y >> 1, k) < 0.12 ? WD : W); g.set(5, y, z0 + k, WD);
    }
  }
  for (const y0 of [-18, 12]) g.box(4, y0, -18, 4, y0 + 4, 18, (x, y) => (y === y0 ? WS : WD)).box(7, y0, -19, 7, y0 + 4, 19, (x, y) => (y === y0 ? WS : y === y0 + 4 ? 0xfffdf4 : W));
  for (let k = 0; k <= 120; k++) { const t = k / 120, y = -14 + t * 26, z = -16 + t * 32; for (let w = 0; w < 4; w++) g.set(7, Math.round(y + w), Math.round(z), w === 0 ? WS : W); } // the brace
  g.box(7, 13, 17, 9, 15, 20, IR).box(9, 12, 19, 9, 16, 19, IRL); for (const y of [-17, 13]) g.box(8, y, -18, 8, y + 2, -10, IR).set(9, y + 1, -11, IRL).set(9, y + 1, -16, IRL); // the latch, the hinges
  // the briar: two stems that go up through the pales, in front of one and behind the next
  const stems = [[-27, 14, 0.9, 1.4], [-27, -14, -0.8, 0.2]], buds = [];
  for (const [y0, z0, turn, ph] of stems) for (let k = 0; k <= 170; k++) {
    const t = k / 170, y = y0 + t * 54, z = z0 - turn * t * 24 + Math.sin(t * 9 + ph) * 4, x = 8 + Math.sin(t * 14 + ph) * 1.8;
    g.ell(x, y, z, 0.8, 0.8, 0.8, H(k, 1, 2) < 0.3 ? GD : GR);
    if (k % 9 === 4) { const s = k % 18 < 9 ? 1 : -1; g.set(Math.round(x), Math.round(y + 1), Math.round(z + s * 2), 0xc05a40); } // a thorn
    if (k % 15 === 7) { const s = k % 30 < 15 ? 1 : -1; for (const [a, b] of [[0, 2], [1, 2], [1, 3], [0, 3], [-1, 3], [0, 4]]) g.set(Math.round(x), Math.round(y + a), Math.round(z + s * b), b === 3 ? GL : GR); }
    if (k % 34 === 17) buds.push([x + 2, y, z]);
  }
  // the roses: a ball of petals, darker in the fold and lightest at the rim
  buds.push([10, 23, -4], [10, -5, 12]);
  buds.forEach(([x, y, z], i) => { const c = i % 3 === 1 ? [0xf4a8b8, 0xd8607c, 0xffd8e0] : i % 3 === 2 ? [0xf8f0e4, 0xe0c0a8, 0xffffff] : [0xc82438, 0x86101e, 0xf05a68], r = i % 4 === 3 ? 2.4 : 3.4;
    for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) for (let e = -2; e <= 3; e++) { const d = Math.hypot(a, b, e * 1.3); if (d > r) continue; const q = Math.hypot(a, b), w = (Math.atan2(a, b) * 2.2 + q * 1.5) % 2; g.set(Math.round(x + e), Math.round(y + a), Math.round(z + b), q < 0.8 ? c[1] : Math.abs(w) < 0.5 ? c[1] : q > r - 1 ? c[2] : c[0]); }
    g.set(Math.round(x), Math.round(y - r - 1), Math.round(z), GR).set(Math.round(x), Math.round(y - r), Math.round(z + 1), GL); });
  return g;
}

// One plate off a shell as old as a hill: six sides, a ring for every hundred years, and what has grown on it
function pieceOfTheHill() {
  const g = G(0.03), RINGS = [0xc89a4a, 0xa87a34, 0x8a6228, 0x74521f, 0x92702e, 0x5e4a20, 0x7a6a2c, 0x4c4a1e], M = 0x5a7a2a, ML = 0x86a844, MD = 0x3c5a1e;
  straps(g);
  const six = (y, z) => Math.max(Math.abs(z) / 21, (Math.abs(y) / 26) * 0.98, (Math.abs(z) * 0.55 / 21 + Math.abs(y) / 26) * 0.86);
  for (let y = -27; y <= 27; y++) for (let z = -22; z <= 22; z++) {
    const d = six(y, z); if (d > 1) continue;
    const x = 5 + Math.round(6 * Math.sqrt(1 - d * d * 0.92)), ring = Math.floor(d * 8 + H(y, z, 1) * 0.25), edge = Math.floor(d * 8) !== Math.floor((d + 0.035) * 8);
    const c = d > 0.95 ? 0x3a3418 : edge ? mix(RINGS[ring] ?? RINGS[7], 0x201808, 0.45) : RINGS[Math.min(7, ring)];
    for (let k = Math.max(5, x - 3); k <= x; k++) g.set(k, y, z, k === x ? c : 0x4a3a1a);
    // moss, thick along the top and thinner down the sides
    const moss = (y + 6) / 30 + Math.sin(z * 0.6) * 0.12 + H(z, y, 5) * 0.34;
    if (moss > 0.72) { g.set(x + 1, y, z, H(y, z, 9) < 0.25 ? ML : H(y, z, 8) < 0.3 ? MD : M); if (moss > 1.02) g.set(x + 2, y, z, H(y, z, 3) < 0.4 ? ML : M); }
  }
  // a grass verge, a daisy or three, two mushrooms, and a snail who lives here
  for (let i = 0; i < 26; i++) { const z = -15 + i * 1.2, n = 2 + Math.floor(H(i, 4, 4) * 5); for (let k = 0; k < n; k++) g.set(7 + (i % 3), 24 + k - Math.round(Math.abs(z) * 0.18), Math.round(z), k === n - 1 ? 0xb0d060 : k ? ML : M); }
  for (const [y, z, c] of [[29, -7, 0xfffdf0], [30, 3, 0xfffdf0], [27, 9, 0xf8c0d0]]) { g.box(9, y - 3, z, 9, y - 1, z, M); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.set(9, y + a, z + b, c); g.set(10, y, z, 0xf0c030).set(9, y, z, 0xf0c030); }
  for (const [y, z, r] of [[-9, -12, 2.4], [-13, -9, 1.6]]) { g.box(9, y, z, 11, y, z, 0xf0e4c8); g.ell(12, y + 0.6, z, 1.2, r, r, (x, yy, zz) => (H(yy, zz, 7) < 0.22 ? 0xfff6e8 : 0xc8442c)); }
  g.ell(12, -6, 8, 1.8, 2.2, 2.2, (x, y, z) => ((Math.round(Math.hypot(y + 6, z - 8) * 1.4)) % 2 ? 0xd8a060 : 0x9a5c30)); g.box(11, -9, 6, 11, -9, 12, 0xd8c8a0).set(12, -8, 12, 0xd8c8a0).set(12, -7, 13, 0x4a3a2a);
  return g;
}

// The front wall of the first house: fieldstone, a door, a window with the lamp still lit behind it, and the eaves
function hearthwall() {
  const g = G(0.02), ST = [0xb8ae9a, 0xa89c86, 0xc6bca6, 0x988c78, 0xb0a48c], MO = 0x7a7060, TI = 0x5a3a20, TIL = 0x7a5430, L = glow(0xffc860), LL = glow(0xfff0b8), Y0 = -36, Y1 = 26, W = 21;
  straps(g);
  // stones laid by hand: courses of five, no two joints above each other
  for (let y = Y0; y <= Y1; y++) for (let z = -W; z <= W; z++) {
    const course = Math.floor((y - Y0) / 5), off = (course * 7 + (H(course, 3, 1) * 5 | 0)) % 9, u = z + 40 + off, len = 9, n = Math.floor(u / len), joint = (y - Y0) % 5 === 0 || u % len === 0;
    g.set(5, y, z, MO); g.set(6, y, z, joint ? MO : ST[(n * 3 + course * 5) % 5]); if (!joint && H(n, course, 2) < 0.4) g.set(7, y, z, mix(ST[(n * 3 + course * 5) % 5], 0xffffff, 0.12));
  }
  // corner posts and a beam
  for (const z of [-W - 1, W - 1]) g.box(5, Y0, z, 8, Y1, z + 2, (x, y, zz) => ((y + 60) % 9 === 0 ? TI : zz === z ? TIL : TI));
  g.box(5, 24, -W - 1, 8, 27, W + 1, (x, y) => (y === 27 ? TIL : TI));
  // the door: round-headed, four boards, painted once a year, with an iron ring to knock with
  for (let y = Y0; y <= 2; y++) for (let z = -17; z <= -1; z++) {
    const dz = z + 9, h = 2 - Y0 - 8, inn = y - Y0 <= h ? Math.abs(dz) <= 8 : Math.hypot(dz, y - Y0 - h) <= 8.3; if (!inn) continue;
    const frame = y - Y0 <= h ? Math.abs(dz) >= 7 : Math.hypot(dz, y - Y0 - h) >= 6.9;
    g.set(7, y, z, frame ? TIL : (z + 30) % 4 === 0 ? 0x6a1c18 : H(z >> 2, y >> 3, 1) < 0.3 ? 0xb8382c : 0xa82e26); if (frame) g.set(8, y, z, y % 7 === 0 ? TI : TIL); else g.set(6, y, z, 0x6a1c18);
  }
  for (const y of [-29, -9]) g.box(8, y, -15, 8, y, -6, IR).set(8, y + 1, -6, IR).set(8, y - 1, -6, IR);
  cup(g, 9, -17, -5, 2, BRL); g.box(8, -15, -5, 9, -15, -5, BR); g.set(9, -19, -5, BR);
  g.box(6, Y0 - 2, -19, 12, Y0, 1, (x, y) => (y === Y0 ? 0xd0c6b0 : 0x9a907c)); // the step, worn in the middle
  g.box(9, Y0, -12, 11, Y0, -6, 0xb8ae98);
  // a horseshoe over the door, the right way up
  for (let a = 0; a <= 20; a++) { const t = Math.PI * (1 + a / 20); g.set(8, Math.round(11 + Math.sin(t) * 3.4), Math.round(-9 + Math.cos(t) * 3), a % 4 === 2 ? IRL : IR); } g.box(8, 11, -12, 8, 13, -12, IR).box(8, 11, -6, 8, 13, -6, IR);
  // the window: four panes, the lamp behind them, and a box of flowers under it
  for (let y = -12; y <= 8; y++) for (let z = 3; z <= 17; z++) {
    const frame = y <= -11 || y >= 7 || z <= 4 || z >= 16, bar = y === -2 || z === 10, lamp = Math.hypot((y + 5) * 0.8, z - 12);
    g.set(7, y, z, frame ? TIL : bar ? TI : lamp < 3 ? LL : lamp < 6.5 ? L : glow(0xe89038)); if (frame || bar) g.set(8, y, z, frame ? TIL : TI);
  }
  g.box(8, -16, 2, 12, -13, 18, (x, y, z) => (y === -13 && x > 8 && x < 12 && z > 2 && z < 18 ? 0x3a2818 : (z + 20) % 6 === 0 ? TI : TIL));
  for (let i = 0; i < 9; i++) { const z = 3 + i * 1.8, y = -11 + (i % 3), c = [0xf0503c, 0xffd050, 0xf8f4ea, 0xc878e0][i % 4]; g.box(10 + (i % 2), -12, Math.round(z), 10 + (i % 2), y, Math.round(z), 0x4a7a30); g.ell(10.5 + (i % 2), y + 1, z, 1.1, 1.1, 1.1, c); }
  // the eaves: thatch, thick, cut straight, coming to a low point in the middle
  for (let y = 24; y <= 41; y++) for (let z = -W - 5; z <= W + 5; z++) {
    const peak = 40 - Math.abs(z) * 0.42, low = 28 - (H(z, 3, 3) * 3 | 0) - (z % 3 === 0 ? 1 : 0); if (y > peak || y < low) continue;
    const x1 = Math.round(7 + (peak - y) * 0.5); const c = H(z, y >> 2, 1) < 0.25 ? 0x9a7a34 : H(z, y >> 1, 4) < 0.3 ? 0xe0c070 : 0xc8a24c;
    for (let x = 4; x <= Math.min(13, x1); x++) g.set(x, y, z, y >= peak - 1.4 ? 0x8a6a2c : c);
  }
  for (let z = -W; z <= W; z += 6) { const y = Math.round(37 - Math.abs(z) * 0.42); g.box(9, y, z - 1, 9, y, z + 1, 0x7a5a24); }
  // a little ivy, up the right-hand post
  for (let k = 0; k <= 60; k++) { const y = Y0 + k * 0.9, z = 18 + Math.sin(k * 0.4) * 2.4; g.set(9, Math.round(y), Math.round(z), 0x2e5a24); if (k % 3 === 0) g.ell(9.4, y, z + (k % 2 ? 1.6 : -1.6), 0.7, 1.1, 1.1, k % 4 ? 0x4a8434 : 0x72ac4a); }
  return g;
}

// id → as render/legend_models.js LEGEND_MODELS; shield: worn on the off arm (render/folk.js heldGeos, render/models.js)
const M = (build, fx, col, world) => ({ build, fine: 2, fx, col, shield: true, ...(world ? { world: true } : {}) });
export const SHIELD_LEGEND_MODELS = {
  innkeepers_table: M(innkeepersTable, ['glint'], 0xffd890), keep_off_the_roses: M(keepOffTheRoses, ['nature'], 0xf8a8b8),
  piece_of_the_hill: M(pieceOfTheHill, ['nature', 'glint'], 0xc0d870), hearthwall: M(hearthwall, ['holy', 'glint'], 0xffd070, true),
};
