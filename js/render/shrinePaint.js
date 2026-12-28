// Ryomen Sukuna's Malevolent Shrine (#460), after the owner's five pictures: one great temple standing on a heap of
// horned skulls. A tiled hip-and-gable roof with its corners flicked up, round tile ends along the eaves and rafters
// under them; huge ribbed horns curling off the roof; thick pillars with beasts' heads for capitals; a slatted frieze; a
// giant mouth for a doorway, a small one in the gable and one more breaking out of each side; bare black trees; skulls
// hung on cords from the eaves. Painted in this game's own blocks (vox.js), an eighth of a metre each: the front looks to
// +z, the ground is at y 0, the middle of the house is the origin.
// Painting it takes seconds, so tools/bake_shrine.mjs does it once, into assets/domains/shrine.bin.gz, whenever this file
// changes; the game loads that (malevolentShrine.js).
import { VX } from './vox.js';
import { heapH, footDist } from './malevolentShrine.js';

const H = VX.hash3, G = VX.Grid, S = 1 / 8;
const pick = (r, ...c) => c[Math.min(c.length - 1, Math.floor(r * c.length))];
const mix = (a, b, k) => { k = Math.max(0, Math.min(1, k)); let o = 0; for (const s of [16, 8, 0]) o |= Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k) << s; return o; };
const bez = (P, t) => [0, 1, 2].map((k) => P[0][k] * (1 - t) ** 3 + 3 * P[1][k] * t * (1 - t) ** 2 + 3 * P[2][k] * t * t * (1 - t) + P[3][k] * t ** 3);
const mirror = (P) => P.map(([x, y, z]) => [-x, y, z]);

// a horn along a curve: thick at the root, ringed all the way, dark at the root and pale at the point
function horn(g, P, r0, o = {}) {
  const [root, mid, tip, ring] = o.c || [0x6f6051, 0xc2b498, 0xece4d1, 0x8f7f68], q = (k) => Math.round(k * 5) / 5;
  let len = 0, a = bez(P, 0); const N = 90, at = [0];
  for (let i = 1; i <= N; i++) { const b = bez(P, i / N); len += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); at.push(len); a = b; }
  for (let i = 0; i <= N; i++) {
    const t = i / N, [x, y, z] = bez(P, t), r = r0 * (1 - t) ** 0.72, d = at[i], rib = (d / (o.rib || 3.2)) % 1 < 0.34 && t < 0.86;
    const c = rib ? mix(ring, mid, q(t * 0.8)) : t < 0.35 ? mix(root, mid, q(t / 0.35)) : mix(mid, tip, q((t - 0.35) / 0.5)), R = Math.max(0.2, r + (rib ? 0.45 : -0.2)), dk = mix(c, 0x3a2f29, 0.3);
    g.ell(x, y, z, R, R, R, (X, Y, Z) => (Y < y - r * 0.45 ? dk : c));
  }
}

const LINE = 0x5a4436; // (between one tooth and the next)
// A mouth in a wall. put(u, v, w, colour): u across, v up, w out of the wall (below 0: into the house).
const TOOTH = [0xf0e7d0, 0xe2d6b9, 0xcdbd9b], GUM = [0x96484a, 0x72343a, 0x4c2128];
function mouth(put, W, HT, o) {
  const out = o.out || 0, deep = o.deep || 24, vc = HT / 2, e = 2.7;
  const jut = (u) => out * Math.max(0, 1 - 0.8 * (u / W) ** 2);                                     // (a jaw that stands out is a muzzle: its corners lie back)
  const inside = (u, v, k) => Math.abs(u / (W * k)) ** e + Math.abs((v - vc) / (HT / 2 * k)) ** e < 1;
  const top = (u, k = 1) => vc + (HT / 2 * k) * Math.max(0, 1 - Math.abs(u / (W * k)) ** e) ** (1 / e);
  // lips and gums: a thick rounded ring that swells out of the wall
  const lip = o.lip || 7, kOut = 1 + lip / Math.min(W, HT / 2);
  for (let u = Math.floor(-W * kOut); u <= W * kOut; u++) for (let v = Math.floor(vc - HT / 2 * kOut); v <= vc + HT / 2 * kOut; v++) {
    if (inside(u, v, 1) || !inside(u, v, kOut)) continue;
    let k = 0; while (k < 1 && !inside(u, v, 1 + (kOut - 1) * k)) k += 0.125;                     // 0 at the opening … 1 at the wall
    const bulge = Math.round(jut(u) + (o.swell || 5) * Math.sin(Math.min(1, (1 - k) * 0.75 + 0.18) * Math.PI) ** 0.8), wr = H(u >> 1, v, 3);
    const c = k > 0.8 ? 0x4a2a2a : pick(k + wr * 0.4 - 0.2, ...GUM);
    for (let w = o.back || -2; w <= bulge; w++) put(u, v, w, w === bulge && wr > 0.9 ? 0xa85c5a : w < bulge - 3 && w % 4 === 0 ? mix(c, 0, 0.4) : c);
  }
  // the throat: rings that close in, each with a lighter edge, down to a slit of light
  for (let d = 0; d <= deep; d++) {
    const k = 1 - 0.62 * (d / deep) ** 0.85, step = d % 5 === 0, kk = step ? k * 0.93 : k, c = mix(step ? 0x8a3c40 : 0x52202a, 0x12060a, (d / deep) ** 0.7);
    for (let u = -W - 2; u <= W + 2; u++) for (let v = -2; v <= HT + 2; v++) if (inside(u, v, k + 0.16) && !inside(u, v, kk)) put(u, v, -d, c);
  }
  for (let u = -W; u <= W; u++) for (let v = 0; v <= HT; v++) if (inside(u, v, 0.42)) put(u, v, -deep, u === 0 && deep > 5 && Math.abs(v - vc) < HT * 0.2 ? VX.glow(0xd8402c) : 0x0c0406);
  // the tongue, and what hangs at the back of the throat
  for (let d = -1; d <= deep * 0.72; d++) for (let u = -W; u <= W; u++) {
    const w = W * (0.62 - 0.2 * d / deep), h = HT * (0.2 + 0.12 * d / deep) * Math.sqrt(Math.max(0, 1 - (u / w) ** 2)) - (Math.abs(u) < 1.5 ? 1.3 : 0);
    for (let v = 1; v < h; v++) put(u, v, -d - 1, mix(0xa04e52, 0x3a1019, Math.round(d / deep * 6) / 6.6));
  }
  for (let v = Math.round(HT * 0.62); v < HT * 0.9; v++) { const r = v < HT * 0.68 ? 2 : 1; for (let u = -r; u <= r; u++) for (let q = -r; q <= r; q++) if (Math.abs(u) + Math.abs(q) <= r + 1) put(u, v, -Math.round(deep * 0.36) + q, 0x8a3a40); }
  // the teeth: big and square with rounded ends, following the arch down its sides, a dark line between each and the next
  const n = o.teeth || 9, tw = 2 * W * 0.96 / n;
  for (const up of [1, -1]) for (let i = 0; i < n; i++) {
    const u0 = -W * 0.96 + i * tw, um = u0 + tw / 2, side = Math.abs(um) / W, L = (up > 0 ? o.upper || 11 : o.lower || 9) * (1 - 0.3 * side * side) * (0.92 + H(i, up, 7) * 0.16), hw = tw / 2;
    const root = up > 0 ? top(Math.max(-W * 0.93, Math.min(W * 0.93, um))) + 1 : 2 * vc - top(Math.max(-W * 0.93, Math.min(W * 0.93, um))) - 1;
    for (let u = Math.round(u0); u < Math.round(u0 + tw); u++) for (let j = -3; j <= L; j++) {
      const q = Math.abs(u + 0.5 - um) / hw, edge = u === Math.round(u0) || u === Math.round(u0 + tw) - 1, end = L - (edge ? 2 : q > 0.55 ? 0.6 : 0), v = Math.round(root - up * j); if (j > end) continue;
      const front = Math.round(jut(um) + (out ? 4 : 2) + 2.4 * Math.sqrt(Math.max(0, 1 - q * q * 0.8)) - (j > L - 1.5 ? 1 : 0) - (edge && u === Math.round(u0) ? 1 : 0)), c = u === Math.round(u0) ? LINE : j < 1 ? TOOTH[2] : edge || j > L * 0.82 ? TOOTH[1] : TOOTH[0];
      const crack = H(i, 5, up) > 0.72 && Math.abs(u - um - Math.round((H(i, j >> 1, 9) - 0.5) * 2)) < 0.6 && j > 1 && j < L * 0.7;
      for (let w = Math.max(-3, front - (out ? 9 : 5)); w <= front; w++) put(u, v, w, crack && w === front ? 0xbfae8c : c);
    }
  }
}

// a beast's head at the top of a pillar
function capital(g, cx, cy, cz, dx, dz) {
  const at = (u, v, w, c) => g.set(cx + (dx ? w * dx : u), cy + v, cz + (dx ? u : w * dz), c), B = 0xb3a488, D = 0x857660, E = 0x1b1210;
  for (let u = -7; u <= 7; u++) for (let v = -9; v <= 8; v++) for (let w = 0; w <= 10; w++) {
    const jaw = v < -5, snout = v >= -5 && v <= 0 && Math.abs(u) <= 4; if ((u / 7.4) ** 2 + ((v - 2) / (jaw ? 11 : 7)) ** 2 + (w / (snout ? 11 : 7.4)) ** 2 > 1) continue;
    const a = Math.abs(u), eye = a >= 2 && a <= 5 && v >= 1 && v <= 4, mouthGap = v === -5 && a <= 5, brow = v === 5 && a >= 1 && a <= 6;
    if ((eye || mouthGap) && w > 3) continue;
    at(u, v, w, eye || mouthGap ? E : a <= 1 && v === -1 && w > 8 ? E : (v === -4 || v === -6) && a <= 5 ? (u & 1 ? 0xeee4cc : D) : brow || jaw ? D : B);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) for (let k = 0; k < (i < 4 ? 2 : 1); k++) at(s * (6 + Math.round(Math.sin(i * 0.42) * 4) + k), 6 + i, 2, i > 5 ? 0xe0d5bb : 0x978769);
}

const EX = 84, EZ = 64, GZ = 45, EAVE = 80, TOP = 37;
const sideH = (x) => { const u = Math.max(0, 1 - Math.abs(x) / EX); return TOP * (0.3 * u + 0.7 * u ** 2.1); };
const frontH = (z) => { const v = Math.max(0, (EZ - Math.abs(z)) / (EZ - GZ)); return 11 * (0.55 * v + 0.45 * v * v); };
const lift = (x, z) => 7 * Math.max(0, (Math.abs(x) / EX + Math.abs(z) / EZ) / 2 - 0.7) ** 2 / 0.09 + 1.2 * (Math.abs(x) / EX) ** 4;
const roofY = (x, z) => EAVE + 3 + (Math.abs(z) > GZ + 4 ? Math.min(sideH(x), frontH(z)) : sideH(x)) + lift(x, z);

function roof(g) {
  const T = [0x4a4a52, 0x424249, 0x53535c], RIB = 0x676770, SEAM = 0x2b2b30, y = new Map(), key = (x, z) => x * 1000 + z;
  for (let x = -EX; x <= EX; x++) for (let z = -EZ; z <= EZ; z++) y.set(key(x, z), Math.round(roofY(x, z)));
  for (let x = -EX; x <= EX; x++) for (let z = -EZ; z <= EZ; z++) {
    const Y = y.get(key(x, z)), over = Math.abs(z) > GZ + 4, side = !over || sideH(x) <= frontH(z), low = Math.min(...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => y.get(key(x + a, z + b)) ?? Y));
    const hip = over && Math.abs(sideH(x) - frontH(z)) < 1.3, across = side ? z : x, along = side ? EX - Math.abs(x) : EZ - Math.abs(z), rib = ((across % 5) + 5) % 5 === 0, near = ((across % 5) + 5) % 5 === 1 || ((across % 5) + 5) % 5 === 4;
    const c = along % 8 === 0 ? SEAM : rib ? RIB : near ? pick(H(x >> 2, 1, z >> 2), ...T) : 0x34343d;
    const down = Math.max(1, Math.min(9, Y - low + 1));
    for (let j = Y - down; j <= Y; j++) g.set(x, j, z, j < Y - 1 ? 0x2c2622 : c);
    if (hip) for (let j = 1; j <= 3; j++) g.set(x, Y + j, z, j === 3 ? 0x70707a : 0x3d3d47);
    else if (rib) g.set(x, Y + 1, z, along % 8 === 0 ? 0x4a4a56 : RIB);
  }
  // the ends of the round tiles along the eaves, and the board under them
  const cap = (x, Y, z, dx, dz) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) g.set(x + (dx || a), Y + b, z + (dz || (dx ? a : 0)), a || b ? 0x7c7c84 : 0x23232a); };
  for (let x = -EX; x <= EX; x++) for (const s of [-1, 1]) { const Y = y.get(key(x, s * EZ)); if (((x % 5) + 5) % 5 === 0) cap(x, Y, s * EZ, 0, s); for (let j = 2; j <= 4; j++) g.set(x, Y - j, s * (EZ - 1), j === 3 ? 0x8a7563 : 0x5e4d42); }
  for (let z = -EZ; z <= EZ; z++) for (const s of [-1, 1]) { const Y = y.get(key(s * EX, z)); if (((z % 5) + 5) % 5 === 0) cap(s * EX, Y, z, s, 0); for (let j = 2; j <= 4; j++) g.set(s * (EX - 1), Y - j, z, j === 3 ? 0x8a7563 : 0x5e4d42); }
  // rafters under the eaves, in two rows
  for (let k = 0; k < 2; k++) {
    const rx = EX - 3 - k * 15, rz = EZ - 3 - k * 9, dn = 4 + k * 4, C = k ? 0x5f4e43 : 0x6f5c4e, E = 0xa18a75;
    for (let x = -rx; x <= rx; x++) if (((x % 4) + 4) % 4 < 2) for (const s of [-1, 1]) for (let z = 30; z <= rz; z++) { const Y = Math.round(EAVE + 3 + lift(x, EZ * Math.min(1, z / rz)) * (z / EZ) ** 2) - dn; g.set(x, Y, s * z, z === rz ? E : C); g.set(x, Y - 1, s * z, z === rz ? E : C); }
    for (let z = -rz; z <= rz; z++) if (((z % 4) + 4) % 4 < 2) for (const s of [-1, 1]) for (let x = 42; x <= rx; x++) { const Y = Math.round(EAVE + 3 + lift(EX * Math.min(1, x / rx), z) * (x / EX) ** 2) - dn; g.set(s * x, Y, z, x === rx ? E : C); g.set(s * x, Y - 1, z, x === rx ? E : C); }
  }
  g.box(-EX + 6, EAVE, -EZ + 6, EX - 6, EAVE + 1, EZ - 6, (x, Y, z) => (Math.abs(x) > 40 || Math.abs(z) > 28 ? 0x3b302a : -1));
  // the gables: a wall, a heavy board along the slope, and the ridge with its beast
  for (const s of [-1, 1]) {
    for (let x = -EX; x <= EX; x++) {
      const t = Math.round(EAVE + 3 + sideH(x)); if (sideH(x) < 9) continue;
      for (let Y = EAVE + 8; Y < t; Y++) g.set(x, Y, s * (GZ - 3), Math.abs(x) % 6 === 0 ? 0x57463b : pick(H(x, Y, 5), 0x3e2f2a, 0x46362f));
      for (let w = GZ - 1; w <= GZ + 4; w++) for (let j = -5; j <= 1; j++) g.set(x, t + j, s * w, j > 0 ? RIB : j < -3 ? 0x8c7663 : w === GZ + 4 ? 0x6b5749 : 0x4a3a31);
      if (((x % 5) + 5) % 5 === 0) cap(x, t + 1, s * (GZ + 4), 0, s);
    }
    // the corner tiles: rolled up and out, round-ended
    for (const q of [-1, 1]) for (let i = 0; i <= 12; i++) { const Y = roofY(EX, EZ) + i * 0.45; const e = i > 10 ? 1.8 : 2.6; g.ell(q * (EX - 4 + i), Y + 1, s * (EZ - 4 + i * 0.7), e, e, e, i > 10 ? 0x24242b : i > 8 ? 0x8c8c94 : 0x56565e); }
  }
  const R = Math.round(EAVE + 3 + TOP);
  g.box(-3, R - 1, -GZ - 6, 3, R + 4, GZ + 6, (x, Y, z) => (Math.abs(x) === 3 && Y > R + 2 ? -1 : Y === R + 1 ? 0x7e7e88 : z % 7 === 0 ? 0x30303a : 0x50505e));
}

function house(g) {
  const W1 = [0x5d4a40, 0x54423a, 0x66534a], wood = (x, y, z) => pick(H(x, y >> 3, z), ...W1);
  // a stone foot
  g.box(-66, 0, -46, 66, 4, 46, (x, y, z) => (Math.abs(x) < 62 && Math.abs(z) < 42 && y < 4 ? -1 : (y === 4 ? x % 9 === 0 || z % 9 === 0 : (x + z + (y > 2 ? 4 : 0)) % 9 === 0) ? 0x2f2b2e : pick(H(x >> 2, y, z >> 2), 0x57525a, 0x4e4a51)));
  // walls in heavy upright folds, more like a throat's than a house's
  const fold = (u) => Math.round(1.1 + 1.1 * Math.sin(u * 0.82 + Math.sin(u * 0.21) * 1.4)), FC = [0x3d2024, 0x5a2f32, 0x744144];
  for (let y = 5; y <= 62; y++) {
    for (let x = -44; x <= 44; x++) for (const s of [-1, 1]) { const f = fold(x); for (let w = 0; w <= f; w++) g.set(x, y, s * (29 + w), w === f ? FC[f] : FC[0]); }
    for (let z = -30; z <= 30; z++) for (const s of [-1, 1]) { const f = fold(z + 40); for (let w = 0; w <= f; w++) g.set(s * (41 + w), y, z, w === f ? FC[f] : FC[0]); }
  }
  // the mouths. (the front one fills the doorway; the side ones stand well out of the walls, to be seen from the front)
  const hole = (x, y, z) => g.del(x, y, z);
  const cutOut = (W, HT, at) => { for (let u = -W; u <= W; u++) for (let v = 0; v <= HT; v++) if (Math.abs(u / W) ** 2.7 + Math.abs((v - HT / 2) / (HT / 2)) ** 2.7 < 1) for (let w = 0; w < 5; w++) at(u, v, w); };
  cutOut(28, 45, (u, v, w) => hole(u, 5 + v, 28 + w));
  mouth((u, v, w, c) => g.set(u, 5 + v, 32 + w, c), 28, 45, { teeth: 8, upper: 14, lower: 11, deep: 27, lip: 7, swell: 4 });
  mouth((u, v, w, c) => { if (w <= 0) return; g.set(u, 5 + v, -32 - w, c); }, 22, 42, { teeth: 7, upper: 11, lower: 9, deep: 1, lip: 6, swell: 4 });
  for (let u = -20; u <= 20; u++) for (let v = 2; v < 40; v++) if (Math.abs(u / 21) ** 2.7 + Math.abs((v - 21) / 20) ** 2.7 < 1) g.set(u, 5 + v, -33, 0x14070b);
  for (const s of [-1, 1]) {
    cutOut(23, 44, (u, v, w) => hole(s * (40 + w), 6 + v, -2 + u));
    mouth((u, v, w, c) => g.set(s * (45 + w), 6 + v, -2 + u, c), 23, 44, { teeth: 7, upper: 14, lower: 12, deep: 22, lip: 6, swell: 5, out: 15 });
  }
  // the pillars, square feet and beasts' heads
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    g.disc(sx * 47, sz * 37, 6, 5, 74, (x, y, z) => { const r = Math.hypot(x - sx * 47, z - sz * 37); return r < 4.6 ? -1 : H(Math.round(Math.atan2(z - sz * 37, x - sx * 47) * 5), y >> 4, 2) > 0.7 ? 0x4c3a31 : wood(x, y, z); });
    g.disc(sx * 47, sz * 37, 7, 5, 9, 0x3f3b40); g.disc(sx * 47, sz * 37, 7, 48, 50, 0x8a7461);
    capital(g, sx * 47, 58, sz * 43, 0, sz); capital(g, sx * 53, 58, sz * 37, sx, 0);
    // the beams that stick out past the pillars, in steps
    for (const [y, l] of [[72, 27], [65, 21], [53, 15]]) { g.box(sx * 47, y, sz * 34, sx * (47 + l), y + 2, sz * 38, (x) => (Math.abs(x) >= 46 + l ? 0xa58d77 : wood(x, y, 1))); g.box(sx * 45, y, sz * 37, sx * 49, y + 2, sz * (37 + l * 0.8 | 0), (x, Y, z) => (Math.abs(z) >= 36 + (l * 0.8 | 0) ? 0xa58d77 : wood(z, y, 2))); }
  }
  // the frieze: a beam, upright slats with the dark behind them, two rows of small square holes, a beam
  const band = (u, y) => (y < 63 || y > 75 ? wood(u, y, 0) : y <= 69 ? (u % 3 === 0 ? 0x2a1d1a : 0x86705e) : y === 70 || y === 73 ? 0x6f5b4e : ((u % 4) + 4) % 4 < 2 ? 0x1d1413 : 0x7b6656);
  for (let x = -46; x <= 46; x++) for (let y = 60; y <= 79; y++) for (const s of [-1, 1]) { const c = band(x, y), in_ = c === 0x2a1d1a || c === 0x1d1413 ? 1 : 0; g.set(x, y, s * (34 - in_), c); if (y < 63 || y > 75) g.set(x, y, s * 35, c); g.set(x, y, s * 32, 0x1d1413); }
  for (let z = -36; z <= 36; z++) for (let y = 60; y <= 79; y++) for (const s of [-1, 1]) { const c = band(z, y), in_ = c === 0x2a1d1a || c === 0x1d1413 ? 1 : 0; g.set(s * (46 - in_), y, z, c); if (y < 63 || y > 75) g.set(s * 47, y, z, c); g.set(s * 44, y, z, 0x1d1413); }
  // the stepped frame over the doorway, with its lattice
  for (const [a, b, y] of [[0, 27, 56], [25, 33, 52], [31, 42, 48]]) for (const s of [-1, 1]) g.box(s * a, y, 36, s * b, y + 3, 39, (x, Y, z) => (Y === y + 3 ? 0x9a836f : wood(x, Y, z)));
  for (const s of [-1, 1]) g.box(s * 33, 51, 37, s * 41, 59, 37, (x, y) => (Math.abs(x) % 4 === 1 || y % 4 === 3 ? 0x7d6858 : 0x211716));
  // the small mouth in the gable
  for (const s of [-1, 1]) mouth((u, v, w, c) => { if (w >= -1) g.set(u, EAVE + 13 + v, s * (GZ - 2 + w), c); }, 11, 14, { teeth: 4, upper: 6.5, lower: 6, deep: 1, lip: 3, swell: 2 });
  for (const s of [-1, 1]) for (let u = -9; u <= 9; u++) for (let v = 1; v < 13; v++) if (Math.abs(u / 11) ** 2.7 + Math.abs((v - 7) / 7) ** 2.7 < 1 && !g.has(u, EAVE + 13 + v, s * (GZ - 2))) g.set(u, EAVE + 13 + v, s * (GZ - 3), 0x14070b);
}

function hornsOf(g) {
  const both = (P, r, o) => { horn(g, P, r, o); horn(g, mirror(P), r, o); };
  // the owner's first picture, from outside in: two huge ones that curl back over the roof, then thin ones that curl away
  both([[-54, 80, 24], [-102, 90, 26], [-96, 146, 26], [-54, 144, 30]], 10.5);
  both([[-37, 88, 12], [-78, 106, 12], [-66, 162, 14], [-15, 148, 20]], 10);
  both([[-12, 108, 2], [-34, 104, 4], [-54, 118, 6], [-46, 142, 8]], 5.4);
  both([[-8, 112, -20], [-22, 124, -22], [-30, 146, -22], [-13, 158, -20]], 5);
  both([[-58, 80, -26], [-100, 92, -30], [-90, 134, -32], [-60, 132, -26]], 8.6);
  both([[-28, 92, -40], [-54, 110, -48], [-50, 142, -50], [-24, 140, -44]], 7.4);
  // small ones breaking through the tiles, and one at each corner of the eaves
  both([[-40, 86, 38], [-52, 90, 44], [-52, 102, 48], [-42, 106, 48]], 3.6); both([[-20, 92, 52], [-27, 95, 60], [-28, 104, 64], [-21, 109, 62]], 3);
  both([[-64, 82, 44], [-82, 82, 60], [-98, 94, 68], [-96, 114, 66]], 5.6); both([[-64, 82, -46], [-82, 84, -60], [-98, 94, -66], [-95, 112, -64]], 5.6);
  both([[-70, 82, -4], [-90, 82, -4], [-106, 92, -6], [-106, 110, -8]], 5);
  // the beast on the ridge, front and back
  for (const s of [-1, 1]) {
    const y = EAVE + TOP + 9; g.ell(0, y, s * 50, 5, 5, 4, (x, Y, z) => (Math.abs(Math.abs(x) - 2) <= 0.6 && Y === y + 1 && Math.abs(z) > 52 ? 0x1b1210 : 0xa3937a)); g.box(-3, y - 4, s * 52, 3, y - 3, s * 55, (x) => (x & 1 ? 0xeee4cc : 0x6f604c));
    both([[-3, y + 3, s * 50], [-11, y + 5, s * 50], [-12, y + 14, s * 50], [-6, y + 17, s * 50]], 2.2);
  }
}

function tree(g, x, z, h, seed) {
  let n = 0; const r = () => H(seed, n++, 17), C = (a, b, c) => pick(H(a >> 1, b >> 2, c >> 1), 0x241c1f, 0x1b1517, 0x2f2528);
  const limb = (p, d, len, rad, left) => {
    let q = p.slice(), v = d.slice(); const seg = 4;
    for (let i = 0; i < seg; i++) { const e = q.map((a, k) => a + v[k] * len / seg); g.line(...q, ...e, C, Math.max(0.35, rad * (1 - i / seg * 0.45))); q = e; v = [v[0] + (r() - 0.5) * 0.7, v[1] + (r() - 0.35) * 0.4, v[2] + (r() - 0.5) * 0.7]; const l = Math.hypot(...v); v = v.map((a) => a / l); }
    if (left > 0) for (let i = 0, m = left > 2 ? 3 : 2; i < m; i++) { const a = r() * 6.28, s = 0.75 + r() * 0.4; limb(q, [v[0] * 0.5 + Math.cos(a) * s, v[1] * 0.45 + 0.35, v[2] * 0.5 + Math.sin(a) * s].map((k) => k * 0.8), len * (0.66 + r() * 0.2), rad * 0.62, left - 1); }
  };
  limb([x, 0, z], [0, 1, 0], h, 3.1, 4);
}

// a horned beast's skull, muzzle to +z, lying on its jaw; and a man's, for the cords
function beastSkull(dark) {
  const g = new G(); g.jit = 0.05; const c = (x, y, z) => (H(x >> 1, y >> 1, z >> 2) > 0.72 ? 0xb9b2a3 : 0xcdc6b7);
  g.ell(0, 8, -5, 5, 4.4, 4.6, c);
  for (let z = -2; z <= 15; z++) { const k = (z + 2) / 17, w = 4.6 - 2.1 * k + (z > 12 ? 0.5 : 0), t = 11.4 - 5.2 * k, b = 3 - 1.4 * k; for (let x = -Math.round(w); x <= Math.round(w); x++) for (let y = Math.round(b); y <= Math.round(t - (Math.abs(x) > w - 1.2 ? 1.5 : 0)); y++) g.set(x, y, z, c(x, y, z)); }
  for (const s of [-1, 1]) {
    g.ell(s * 5, 8.6, -0.5, 1.6, 1.8, 1.8, 0x17100f); g.ell(s * 5, 8.6, -0.5, 0.6, 0.8, 0.8, 0x080505); g.box(s * 5, 11, -3, s * 6, 11, 1, 0xcac3b3);
    g.box(s * 1, 6, 15, s * 2, 6, 16, 0x2a1f1c); g.box(s * 1, 5, 16, s * 1, 5, 16, 0x2a1f1c); for (let z = 3; z <= 12; z += 2) g.box(s * 3, 1, z, s * 3, 2, z, 0xeee7d4);
    horn(g, dark ? [[s * 4, 11, -6], [s * 11, 13, -8], [s * 17, 12, -5], [s * 19, 17, 1]] : [[s * 4, 11, -6], [s * 14, 13, -9], [s * 21, 16, -6], [s * 19, 27, -1]], dark ? 2.2 : 2.3, { rib: 2.4, c: dark ? [0x2b2422, 0x3b3230, 0x5a4c45, 0x1d1817] : [0x8f8576, 0xbdb4a3, 0xdcd4c4, 0x9b9182] });
  }
  return g;
}
function manSkull() {
  const g = new G(); g.jit = 0.04; const c = (x, y, z) => (H(x, y >> 1, z) > 0.8 ? 0xb9b1a0 : 0xcfc8b8);
  g.ell(0, 7, -1, 4.4, 4.2, 4.8, c); g.box(-3, 1, 0, 3, 4, 3, c);
  for (const s of [-1, 1]) g.box(s * 1, 5, 2, s * 3, 7, 4, (x, y, z) => (z > 2 ? -1 : 0x140d0c)), g.cut(s * 1, 5, 3, s * 3, 7, 5);
  g.cut(0, 4, 3, 0, 4, 4); for (let x = -3; x <= 3; x++) g.set(x, 2, 4, x & 1 ? 0x2a1d1a : 0xefe8d6);
  g.box(0, 12, -1, 0, 26, -1, 0x4a3a30);
  return g;
}

function heapOf() {
  const g = new G(), s = 1 / 4; g.jit = 0.1;
  for (let x = -52; x <= 52; x++) for (let z = -46; z <= 46; z++) {
    const d = footDist(x * s, z * s); if (d <= 0.01 || (Math.abs(x) < 16 && z > 0 && d < 1.2)) continue;
    const y = heapH(d) / s * (0.75 + 0.5 * H(x >> 1, 4, z >> 1)) - 1.2; for (let j = Math.max(0, Math.floor(y) - 2); j <= y; j++) g.set(x, j, z, pick(H(x, j, z), 0x5e5750, 0x4a433e, 0x857d70, 0x3a3331));
  }
  return { g, s };
}

// The air nothing outside can see (the attic, the rooms round the throats, a horn's root) is found by filling in from
// outside, and what faces it is not drawn.
function sealed(g, core = () => false) {
  let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; g.each((x, y, z) => { a = [Math.min(a[0], x), Math.min(a[1], y), Math.min(a[2], z)]; b = [Math.max(b[0], x), Math.max(b[1], y), Math.max(b[2], z)]; });
  a = a.map((v) => v - 1); b = b.map((v) => v + 1); const n = b.map((v, k) => v - a[k] + 1), at = (x, y, z) => ((x - a[0]) * n[1] + y - a[1]) * n[2] + z - a[2], seen = new Uint8Array(n[0] * n[1] * n[2]);
  const st = [a[0], a[1], a[2]]; seen[0] = 1;
  while (st.length) { const z = st.pop(), y = st.pop(), x = st.pop(); for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const X = x + dx, Y = y + dy, Z = z + dz; if (X < a[0] || Y < a[1] || Z < a[2] || X > b[0] || Y > b[1] || Z > b[2]) continue; const i = at(X, Y, Z); if (seen[i] || g.has(X, Y, Z) || core(X, Y, Z)) continue; seen[i] = 1; st.push(X, Y, Z); } }
  g.inside = (x, y, z) => !(x < a[0] || y < a[1] || z < a[2] || x > b[0] || y > b[1] || z > b[2]) && !seen[at(x, y, z)] || y < 0;
  return g;
}
let made = null;
// every part as { grid, s }; the coarse ones (each two blocks to one) are for phones, Fast graphics and the reflection
export function shrineGrids(coarsen) {
  const attic = (x, y, z) => (Math.abs(z) < GZ - 4 && y > EAVE + 1 && y < roofY(x, z) - 6) || (y > 64 && y <= EAVE + 1 && Math.abs(x) < 40 && Math.abs(z) < 27);
  const a = new G(), h = new G(), t = new G(); house(a); roof(a); hornsOf(h);
  tree(t, -86, 54, 22, 3); tree(t, 88, 52, 21, 8); tree(t, -104, -30, 23, 21); tree(t, 102, -36, 22, 34);
  const heap = heapOf(), out = { house: { g: a, s: S, core: attic }, horns: { g: h, s: S }, trees: { g: t, s: S }, heap: { g: heap.g, s: heap.s }, skull: { g: beastSkull(false), s: 0.11 }, skullDark: { g: beastSkull(true), s: 0.11 }, hung: { g: manSkull(), s: 0.07 } };
  for (const k of ['house', 'horns', 'trees', 'heap', 'skull', 'skullDark', 'hung']) out[k + '~'] = { g: coarsen(out[k].g), s: out[k].s * 2, off: [-0.5, -0.5, -0.5] };
  // (a line one block wide is lost when two blocks are made one: the ones between the teeth are drawn in again)
  const lines = new Map(), K = (x) => Math.floor(x / 2), big = out['house~'].g; a.each((x, y, z, c) => { if (c === LINE) { const k = [K(x), K(y), K(z)].join(); lines.set(k, (lines.get(k) || 0) + 1); } });
  for (const [k, n] of lines) { const [x, y, z] = k.split(',').map(Number); if (n > 2 && big.has(x, y, z)) big.set(x, y, z, LINE); }
  for (const o of Object.values(out)) { sealed(o.g, o.core); o.g.jit = 0; }
  return out;
}
