// What Satoru Gojo and Ryomen Sukuna wear below the neck, after the owner's pictures (their heads: sorcererHeads.js).
//   uniform  Gojo's school uniform: a straight dark jacket under a tall loose collar
//   duel     Gojo at Shinjuku: a tight dark shirt, very full white trousers gathered at the ankle, a sash tied in a bow
//   cloak    Sukuna: a black haori hung open over a white kimono and a high dark undershirt
//   fight    Sukuna stripped for a fight: a white gi without sleeves, crossed with black, over full white trousers
//   king     Sukuna as he was: four arms, the marks, a mouth in his belly, a blue hakama, the trident and the short staff
// All in blocks of the figure's own grid; render/tailor.js fits each part to the rig.
import { Group } from '../../vendor/three/three.module.min.js';
import { oval, strand } from './voxelShapes.js';
import { blend } from './locks.js';

const { sin, cos, abs, max, min, round, hypot, floor, PI } = Math;
const INK = 0x10101b, sides = [-1, 1];
const CLOTH = { uniform: 0x262639, duel: 0x20202c, white: 0xecebf3, haori: 0x181820, navy: 0x1d2333, hakama: 0x26335e, black: 0x16161e };
const along = (y, p) => { const i = max(1, p.findIndex((q) => q[0] > y)), j = p.findIndex((q) => q[0] > y) < 0 ? p.length - 1 : i, [a, r] = p[j - 1], [b, q] = p[j]; return r + (q - r) * max(0, min(1, (y - a) / (b - a))); };

// one course of a hollow, squared-off oval; colour(x, z, angle) may leave a place out (0 is in front)
function ring(g, y, w, d, colour, n = 2.35, thick = 1.6) {
  const c = typeof colour === 'function' ? colour : () => colour, W = Math.ceil(w), D = Math.ceil(d);
  for (let x = -W; x <= W; x++) for (let z = -D; z <= D; z++) {
    if ((abs(x) / w) ** n + (abs(z) / d) ** n > 1 || w > thick && d > thick && (abs(x) / (w - thick)) ** n + (abs(z) / (d - thick)) ** n < 1) continue;
    const q = c(x, z, Math.atan2(x, z));
    if (q != null) g.set(x, y, z, q);
  }
}
// folds that hang: darker and lighter lines down the cloth, wandering a little, wider as they go
const folds = (base, deep, lit, many, lean = 0.05, seed = 0) => (a, y) => {
  const v = sin(a * many + sin(y * 0.11 + seed) * 0.7 + y * lean + seed * 3);
  return v > 0.86 ? deep : v > 0.68 ? blend(base, deep, 0.4) : v < -0.88 ? lit : base;
};
const PALE = [CLOTH.white, 0xaeb2c8, 0xffffff];

// ---- chest and neck ----
export function chest(g, fig, skin) {
  const king = fig === 'king', uniform = fig === 'uniform', robe = fig === 'cloak' || fig === 'fight';
  const line = blend(skin, 0x7d4a3c, 0.45);
  const W = king ? [[0, 14], [10, 13.4], [24, 18], [34, 20], [38, 19], [41, 13], [44, 8]] : uniform ? [[0, 14.4], [12, 14.4], [26, 17], [35, 19], [38, 18], [41, 13], [44, 9]] : [[0, 12.6], [9, 12.2], [24, 16.4], [34, 18.6], [38, 17.6], [41, 12.4], [44, 7]];
  const D = king ? [[0, 10], [12, 10], [28, 13], [36, 11], [42, 7]] : uniform ? [[0, 10.6], [26, 12], [35, 11.4], [42, 7.6]] : [[0, 9], [12, 9], [28, 11.6], [36, 10.4], [42, 6.6]];
  const cloth = uniform ? folds(CLOTH.uniform, 0x1a1a28, 0x33334a, 3, 0.12) : fig === 'duel' ? folds(CLOTH.duel, 0x181822, 0x2b2b39, 4, 0.2) : robe ? folds(...PALE, 5, 0.1) : () => skin;
  for (let y = -1; y <= 44; y++) ring(g, y, along(y, W), along(y, D), (x, z, a) => (z < 0 && !king ? cloth(a, y) : uniform || king || fig === 'duel' ? (y > 36 ? cloth(a, 36) : cloth(a, y)) : cloth(a * 0.6, y)));
  for (let y = 38; y <= 49; y++) ring(g, y, 6.4, 7, robe ? (x, z, a) => (sin(a * 6 + y * 0.3) > 0.8 ? 0x141926 : CLOTH.navy) : skin, 2);
  const front = (x, y) => { for (let z = 20; z > 0; z--) if (g.get(x, y, z) != null) return z; return 0; };
  const draw = (c, up, ...p) => { // a line drawn on whatever is there
    for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i], n = Math.ceil(hypot(bx - ax, by - ay) * 2); for (let k = 0; k <= n; k++) { const x = round(ax + (bx - ax) * k / n), y = round(ay + (by - ay) * k / n), z = front(x, y); if (z) for (let u = 0; u <= up; u++) g.set(x, y, z + u, c); } }
  };
  if (king || fig === 'duel') { // the build under it, or under a shirt that hides none of it
    const c = king ? skin : CLOTH.duel, dark = king ? line : 0x12121a, lit = king ? blend(skin, 0xffffff, 0.16) : 0x343447, B = king ? 1.14 : 1;
    for (const s of sides) {
      oval(g, c, s * 7.4 * B, 31, 7.4 * B, 7.4 * B, 6, 5.4);
      for (let j = 0; j < 3; j++) oval(g, c, s * 3.6, 4.5 + j * 6, 6.6 * B, 3.6, 2.9, 3.6);
      oval(g, c, s * 12 * B, 14, 4, 3, 8, 6);
      draw(dark, 0, [s * 0.6, 27], [s * 5, 25.4], [s * 12 * B, 27]); draw(dark, 0, [s * 12 * B, 27], [s * 15 * B, 32]);
      draw(lit, 0, [s * 3, 35], [s * 10, 34.6]);
      for (let j = 0; j < 3; j++) if (!king || j !== 1) draw(dark, 0, [s * 1, 1.6 + j * 6], [s * 6, 1.8 + j * 6]);
      draw(dark, 0, [s * 8, 3], [s * 8.4, 20]); draw(dark, 0, [s * 1.4, 41], [s * 9, 38.6]);
    }
    if (!king) draw(dark, 0, [0, 2], [0, 34]); else draw(dark, 0, [0, 24], [0, 34]);
  }
  if (king) {
    for (let x = -11; x <= 11; x++) for (let y = 4; y <= 19; y++) { // the mouth in his belly
      const k = abs(x) / 11, top = 15.5 - k * k * 3, low = 15.5 - k * k * 3 - 9.5 * (1 - k ** 2.4), z = front(x, y);
      if (y > top + 1.2 || y < low - 1.2 || !z) continue;
      const gum = y > top || y < low, tooth = (y > top - 2.6 || y < low + 2.2) && x % 3;
      g.set(x, y, z + (gum ? 1 : 0), gum ? 0x9a4a48 : tooth ? 0xf4efe4 : y < low + 5 && k < 0.6 ? 0xa83440 : 0x2a0810);
    }
    for (const s of sides) { // the marks: bars broken off one after another, from the neck to a crooked end on the breast
      for (const [x0, y0, x1, y1] of [[4, 41, 7, 39], [9, 38, 12, 35], [12, 33, 12, 30], [11, 28, 9, 26.4], [9, 26, 11, 23], [11, 23, 7.4, 22]]) for (const o of [-1, 0, 1]) draw(INK, 0, [s * (x0 + o), y0], [s * (x1 + o), y1]);
      for (let y = 34; y < 43; y++) for (let x = 5; x < 15; x++) for (let z = -14; z < 0; z++) if (g.get(s * x, y, z) != null && abs(x - 5 - (43 - y) * 0.9) < 1.8 && floor(y / 3) % 2) g.set(s * x, y, z, INK);
    }
    return;
  }
  if (uniform) {
    for (let y = -1; y <= 38; y++) { // the placket, lapped to one side
      for (let x = -2; x <= 3; x++) { const z = front(x, y); if (z) g.set(x, y, z + 1, x === -2 || x === 3 ? 0x14141f : 0x2b2b40); }
    }
    for (const s of sides) { draw(0x171723, 0, [s * 5, 34], [s * 13, 30]); draw(0x171723, 0, [s * 14, 20], [s * 8, 16]); draw(0x34344b, 0, [s * 14, 21], [s * 8, 17]); }
    // the collar: as wide as his head, open at the throat, and tall enough to lose a chin in; it folds once on itself
    for (let y = 35; y <= 52; y++) {
      const t = (y - 35) / 17, w = 14 + 7.4 * t ** 0.8 - (y > 40 && y < 43 ? 1.6 : 0), d = 11.4 + 5.6 * t ** 0.8 - (y > 40 && y < 43 ? 1.2 : 0);
      ring(g, y, w, d, (x, z, a) => {
        const f = max(0, cos(a)), rim = 55 - 10 * f ** 2 + (abs(x) < 3 ? -0.5 : 0);
        if (y > rim) return null;
        if (z > 0 && abs(x + 0.5) < 3 && abs(x + 0.5) > 1.9) return 0x14141f; // where it is done up
        if (y > rim - 1) return 0x3e3e58;
        return y > 40 && y < 43 ? 0x171723 : sin(a * 5 + y * 0.5) > 0.9 ? 0x1a1a28 : CLOTH.uniform;
      }, 2.2, 2);
    }
    return;
  }
  if (!robe) return;
  // crossed, his left side over his right: a broad band down each edge, and the undershirt in the opening
  const band = fig === 'fight' ? [CLOTH.black, 0x2c2c38] : [0xffffff, 0xb4b8cc], near = (x, y) => 7 + (y - 43) * 0.42, far = (x, y) => -7 + (43 - y) * 0.42;
  for (let y = 0; y <= 43; y++) for (let x = -13; x <= 13; x++) {
    const z = front(x, y); if (!z) continue;
    const a = x - near(x, y), b = x - far(x, y), over = abs(a) < 2.9, below = y > 24 && abs(b) < 2.9 && a < 0;
    if (over) g.set(x, y, z + 1, a < -1.9 ? band[1] : band[0]).set(x, y, z, band[0]);
    else if (below) g.set(x, y, z, b > 1.9 ? band[1] : band[0]);
    else if (y > 26 && a < 0 && b > 0) g.set(x, y, z, (x * 3 + y) % 11 ? CLOTH.navy : 0x141926).set(x, y, z + 1, null);
  }
  for (let y = 40; y <= 46; y++) ring(g, y, 9.2, 9.6, (x, z) => (z > 1 ? null : band[y > 45 ? 1 : 0]), 2, 1.8);
  if (fig === 'fight') { // it stands out past the shoulder, and is hemmed there
    for (let y = 30; y <= 41; y++) ring(g, y, 21.5 - max(0, y - 37) * 1.5, 9.5 - max(0, y - 38), (x, z) => (abs(x) < 15 ? null : y < 32 || abs(x) > 20 ? 0xb9bdd0 : CLOTH.white), 2.6, 1.8);
    return;
  }
  haori(g, -1, 43, (y) => 21 - max(0, y - 36) * 1.1, (y) => 13.6 - max(0, y - 36) * 0.6, (y) => 8 + (43 - y) * 0.09);
}
// the coat over everything: open in front from edge to edge, faced with a plainer black
function haori(g, y0, y1, w, d, open) {
  const c = folds(CLOTH.haori, 0x0d0d13, 0x262632, 4, 0.04, 2);
  for (let y = y0; y <= y1; y++) ring(g, y, w(y), d(y), (x, z, a) => (z > 0 && abs(x) < open(y) ? null : z > 0 && abs(x) < open(y) + 3 ? 0x0c0c12 : c(a, y)), 2.8, 1.8);
}

// ---- hips ----
export function waist(g, fig, skin) {
  if (fig === 'uniform') {
    const c = folds(CLOTH.uniform, 0x1a1a28, 0x33334a, 3, 0.12);
    for (let y = -13; y <= 5; y++) ring(g, y, 15.2 + (5 - y) * 0.05, 11, (x, z, a) => (y < -11 ? 0x3a3a54 : z > 0 && (x === -2 || x === 3) ? 0x14141f : c(a, y)));
    for (let y = -16; y < -8; y++) ring(g, y, 13.4, 9, 0x1e1e2b);
    return;
  }
  const king = fig === 'king', c = king ? folds(CLOTH.hakama, 0x161d3a, 0x3a4a80, 5, 0) : folds(...PALE, 5, 0.03);
  for (let y = -11; y <= 5; y++) ring(g, y, 14.6 + (y < 0 ? 1.4 : 0), 10 + (y < 0 ? 1 : 0), (x, z, a) => c(a, y));
  if (fig === 'fight') for (let y = -14; y <= 0; y++) ring(g, y, 16 - y * 0.2, 11 - y * 0.2, (x, z, a) => (z > 0 && x > -3 + y * 0.25 && x < 1 + y * 0.1 ? 0xaeb2c8 : y < -12 ? 0xb9bdd0 : c(a, y + 20))); // the skirt of the jacket
  const wide = fig === 'fight' ? [0, 4] : fig === 'king' ? [-1, 5] : fig === 'duel' ? [-1, 6] : [0, 5];
  for (let y = wide[0]; y <= wide[1]; y++) ring(g, y, 16.8, 12.2, (x, z, a) => ((y + floor(a * 2)) % 3 ? CLOTH.black : 0x272732));
  const z = 12.5, big = fig === 'duel' ? 1.5 : 1; // tied in front
  for (const s of sides) {
    const loop = (k) => [s * k * 7 * big, 3 + k * 1.5, z + 1.5 * sin(k * PI)];
    if (big > 1) for (let i = 0; i <= 46; i++) { const q = i / 46 * 2 * PI, x = s * (6.6 - 6.4 * cos(q)), y = 4.6 + 4 * sin(q) * (1 - 0.35 * cos(q)); oval(g, i % 9 ? 0x2a2a37 : 0x454556, x, y, z + 2.4, 1.3, 1.3, 1.6); if (i % 2) strand(g, 0x0d0d12, [s * 6, 4.4, z + 0.6, 1], [x, y, z + 0.6, 0]); } // (a loop you can see into)
    else for (let k = 0; k <= 1; k += 0.05) { const p = loop(k); oval(g, k > 0.4 && k < 0.7 ? 0x2b2b38 : CLOTH.black, p[0], p[1], p[2], 1.2, 1 + 2 * big * sin(k * PI), 1.2); }
    strand(g, CLOTH.black, [s, 2, z + 1, 1.8 * big], [s * 3.4, -6 * big, z + 2.5, 2 * big], [s * (s > 0 ? 5 : 4), (s > 0 ? -15 : -12) * big, z + 1.5, 1.6 * big]);
    strand(g, 0x2f2f3e, [s, 1, z + 3, 0], [s * 3.4, -6 * big, z + 4 + big, 0], [s * 4.4, -11 * big, z + 3 + big, 0]);
  }
  oval(g, 0x23232e, 0, 2.5, z + 1, 2.4 * big, 2.4 * big, 2);
  if (fig === 'cloak') haori(g, -33, 5, (y) => 21 + (5 - y) * 0.17, (y) => 13.6 + (5 - y) * 0.12, (y) => 11 + (5 - y) * 0.12);
}

// ---- arms ----
export function arm(g, fig, skin, s) {
  const sleeve = fig === 'uniform' || fig === 'cloak', line = blend(skin, 0x7d4a3c, 0.3);
  const P = fig === 'uniform' ? [[-3, 2.6], [-2, 4.4], [0, 6], [3, 7], [8, 7], [18, 6.6], [22, 7], [30, 6.2], [36, 6], [38, 6.4]]
    : fig === 'cloak' ? [[-3, 2.6], [-2, 4.6], [0, 6.2], [3, 7.4], [10, 7.6], [20, 8], [30, 9.4], [37, 10.4]]
      : [[-3, 2.4], [-2, 4.2], [0, 5.6], [3, 6.6], [6, 6.8], [11, 6.3], [16, 5.6], [20, 4.9], [24, 5.7], [28, 5.2], [34, 3.8], [38, 3.4]];
  const c = fig === 'uniform' ? folds(CLOTH.uniform, 0x1a1a28, 0x33334a, 3, 0.3, s) : fig === 'cloak' ? folds(CLOTH.haori, 0x0d0d13, 0x262632, 4, 0.1, s) : null;
  for (let y = -3; y <= P.at(-1)[0]; y++) { // (a round shoulder, closed at the top)
    const w = along(y, P), z0 = !sleeve && y > 7 && y < 17 ? 0.6 : 0, shirt = fig === 'duel' && y < 11.5;
    ring(g, -y, w, w * (sleeve ? 1 : 1.04) + z0, (x, z, a) => {
      if (c) return y > P.at(-1)[0] - 1.2 ? (fig === 'cloak' ? 0x0c0c12 : 0x3e3e58) : fig === 'uniform' && abs(y - 20 - sin(a * 2) * 2) < 0.7 ? 0x171723 : c(a, y);
      if (shirt) return y > 10 ? 0x12121a : sin(a * 3 + y * 0.4) > 0.9 ? 0x181822 : CLOTH.duel;
      if (fig === 'fight' && z < 5 && s * x > 2 && hypot(z, y - 1) < 3.1 && hypot(z, y - 1) > 1.7) return INK; // a ring on the shoulder
      if (fig === 'fight' && (y >= 11 && y <= 12 || y >= 15 && y <= 16 || y >= 31 && y <= 32 || y >= 35 && y <= 36)) return INK;
      return y > 12 && y < 19 && abs(a - s * 1.6) < 0.16 || y === 8 && abs(a) > 1.2 ? line : skin;
    }, 2, y < 1 ? 9 : 1.8);
  }
  if (fig === 'cloak') for (let y = 34; y < 39; y++) ring(g, -y, 5, 5, y > 36 ? CLOTH.navy : 0xecebf3, 2);
  // the hand: a palm, four fingers and a thumb, nails black on Sukuna
  oval(g, skin, 0, -40, 1, 3.9, 4, 3.4);
  for (let i = 0; i < 4; i++) { const z = -2 + i * 2; strand(g, skin, [s * -0.6, -42, z, 1.3], [s * -1.2, -46 + (i === 0 || i === 3 ? 1 : 0), z + 0.5, 1]); if (fig !== 'uniform' && fig !== 'duel') g.set(round(s * -0.4), -46 + (i === 0 || i === 3 ? 1 : 0), round(z + 0.5), INK); }
  strand(g, skin, [-s * 2, -38, 4, 1.5], [-s * 2.6, -42, 5.4, 1.1]);
}
// ---- Sukuna's four arms as he was: long, heavy at the shoulder, narrow at the elbow and the wrist ----
export const KING_CUT = 20; // (where an arm bends, as tailor.js cuts it)
const ARM_W = [[-3, 2.8], [-2, 4.8], [0, 6.8], [3, 8], [6, 7.8], [9, 6.6], [12, 6.9], [15, 6.2], [18, 4.9], [20, 4.7], [22, 5.6], [25, 6.4], [28, 5.7], [32, 4.4], [35, 3.5], [38, 3.4]];
const ARM_D = [[-3, 2.4], [-2, 4.2], [0, 6], [3, 7.2], [7, 7], [11, 7.6], [15, 6.8], [18, 5.2], [20, 4.8], [23, 5.8], [27, 5.4], [32, 4.4], [35, 3.7], [38, 3.6]];
// s: which side it is on; fist: the hand is closed round something held along z
export function kingArm(g, skin, s, fist = false) {
  const line = blend(skin, 0x7d4a3c, 0.42), soft = blend(skin, 0x7d4a3c, 0.2), lit = blend(skin, 0xffffff, 0.16);
  for (let y = -3; y <= 38; y++) {
    const w = along(y, ARM_W), d = along(y, ARM_D), front = y > 8 && y < 17 ? 1 : 0; // (the muscle in front of the upper arm)
    ring(g, -y, w, d + front * 0.5, (x, z, a) => {
      const out = a * s; // 0 in front, PI/2 outward, -PI/2 toward the body
      if (z < 5 && s * x > 2 && hypot(z, y - 1.5) < 3.6) return INK; // the disc on the shoulder
      if (y >= 13 && y <= 15 || y >= 33 && y <= 34) return INK;
      if (abs(y - 9.4 + abs(out - 1.45) * 1.9) < 0.6 && out > 0.1 && out < 2.7) return line; // where the shoulder ends
      if (y > 9 && y < 18 && (abs(out - 0.95) < 0.13 || abs(out + 0.75) < 0.13)) return line; // on both sides of that muscle
      if (y === 18 && abs(a) < 0.8 || y === 19 && abs(a) < 1.1) return line; // the crease of the elbow
      if (y > 21 && y < 31 && abs(out - 0.55 + (y - 21) * 0.05) < 0.12) return line; // down the forearm
      if (y > 23 && y < 31 && abs(out + 0.9) < 0.1) return soft;
      return y > 3 && y < 7 && out > 0.7 && out < 1.5 ? lit : skin;
    }, 2, y < 1 ? 9 : 2);
  }
  oval(g, skin, 0, -38, 0, 3.4, 2, 3.4);
  if (fist) {
    oval(g, skin, s * 0.6, -42, 0, 3.6, 4.4, 4.4); // the back of the hand and the palm
    for (let i = 0; i < 4; i++) { const z = -3.6 + i * 2.4; strand(g, i % 2 ? skin : soft, [s * 3, -45, z, 1.3], [s * 0.6, -47.4, z, 1.4], [-s * 3, -46, z, 1.3], [-s * 4, -43, z, 1.1]); g.set(round(-s * 4.8), -42, round(z), INK); }
    strand(g, skin, [-s * 1.6, -39, 4.6, 1.6], [-s * 4.4, -41.5, 4.4, 1.3], [-s * 5.2, -44, 3, 1]);
    return;
  }
  oval(g, skin, 0, -41.5, 0.4, 3.4, 4, 4.4);
  strand(g, line, [-s * 3, -39, -2, 0], [-s * 3.2, -42.5, 1.4, 0]);
  for (let i = 0; i < 4; i++) { // the fingers, curled a little toward the palm, with black nails
    const z = -3.4 + i * 2.4, end = -51 + (i === 0 ? 2 : i === 3 ? 1 : 0);
    strand(g, i % 2 ? skin : soft, [s * 0.2, -44, z, 1.3], [-s * 0.4, -47.5, z + 0.3, 1.2], [-s * 1.8, end, z + 0.6, 1]);
    g.set(round(-s * 1.2), end - 1, round(z + 0.6), INK);
  }
  strand(g, skin, [-s * 1.2, -39, 4, 1.7], [-s * 2.6, -42.5, 6.2, 1.4], [-s * 3.2, -46, 6.8, 1.1]);
  g.set(round(-s * 3.2), -47, 7, INK);
}
// the joint itself: a ball both halves turn on, with the point of the elbow behind (it goes with the forearm)
export function elbowBall(g, skin) {
  const line = blend(skin, 0x7d4a3c, 0.42);
  oval(g, skin, 0, 0, 0, 5, 5.4, 5);
  oval(g, skin, 0, -0.5, -4.4, 2.6, 3.4, 2);
  for (const s of sides) strand(g, line, [s * 3, 2.4, -4, 0], [s * 3.4, -0.6, -4.4, 0], [s * 2, -3.6, -5, 0]);
}
// his second pair, as strong as the first and set lower, with what they hold: on his right the trident, on his left the short staff
export function second(R, own, skin, s, cell, reach) {
  const joint = new Group(), elbow = new Group(), held = new Group(), upper = 0.24 * reach * 0.94, k = upper / (KING_CUT * cell), w = 0.63;
  R.torso.add(joint); joint.position.set(s * 0.185, 0.235, 0.03);
  joint.add(elbow); elbow.position.y = -upper;
  const lower = 0.0124 * reach * 0.94 / cell;
  for (const low of [false, true]) {
    const m = own(low ? elbow : joint, 'aux' + s + low, (g) => {
      kingArm(g, skin, s, true);
      for (const q of g.m.keys()) { const y = ((q >> 8) & 255) - 128; if (low ? y > 1 - KING_CUT : y < -KING_CUT - 2) g.m.delete(q); }
    });
    m.scale.set(w, low ? lower : k, w * 1.08);
    if (low) m.position.y = KING_CUT * lower * cell;
  }
  own(elbow, 'auxball', (g) => elbowBall(g, skin)).scale.set(w, lower, w * 1.08);
  elbow.add(held); held.position.set(-s * 0.012, (-43 + KING_CUT) * lower * cell, 0);
  own(held, 'held' + s, (g) => (s < 0 ? trident : vajra)(g)).scale.setScalar(0.86);
  return { joint, elbow, s, held };
}
function trident(g) {
  const steel = 0xc9ccd8, edge = 0xf2f4fa, bronze = 0x9a6a3c, wood = 0x3a1c22;
  for (let y = -52; y <= 52; y++) oval(g, y % 13 === 0 ? 0x6a3a34 : wood, 0, y, 0, 1.4);
  for (let y = -5; y <= 20; y++) if (y > 9) oval(g, (y >> 1) % 2 ? 0xe9e6de : 0xc4c0b8, 0, y, 0, 2.1); // the wrapping, and its loose end
  strand(g, 0xe9e6de, [2, 11, 0, 1], [5, 4, 1, 1], [4, -4, 2, 0]);
  for (let y = 44; y <= 52; y++) oval(g, bronze, 0, y, 0, y % 4 ? 2.4 : 3.2);
  for (const s of sides) { strand(g, bronze, [0, 50, 0, 2], [s * 7, 51, 0, 1.8], [s * 11, 56, 0, 1.6], [s * 10, 63, 0, 1.2], [s * 13, 70, 0, 0]); strand(g, 0xc89058, [s * 9, 57, 1, 0], [s * 9, 63, 1, 0]); }
  for (let y = 53; y <= 82; y++) { const w = y < 58 ? 2 + (y - 53) * 0.4 : 4 * (1 - (y - 58) / 25); for (let x = -round(w); x <= round(w); x++) for (const z of [0, abs(x) < 1.5 ? 1 : 0]) g.set(x, y, z, abs(x) >= round(w) ? edge : x === 0 ? 0x8a3a3e : steel); }
  oval(g, bronze, 0, -53, 0, 2.6);
}
function vajra(g) { // two heads of prongs closed on themselves, with a waist between them to hold
  const gold = 0xc9a050, dark = 0x7a5a28;
  for (let y = -6; y <= 6; y++) oval(g, y % 3 ? gold : dark, 0, y, 0, abs(y) > 4 ? 2.6 : 1.6);
  for (const s of sides) {
    for (let k = 0; k < 4; k++) { const a = k * PI / 2, x = sin(a), z = cos(a); strand(g, k % 2 ? gold : 0xe4c070, [x * 1.5, s * 6, z * 1.5, 1], [x * 5, s * 11, z * 5, 1], [x * 4, s * 17, z * 4, 0], [0, s * 21, 0, 0]); }
    strand(g, 0xe4c070, [0, s * 6, 0, 1.2], [0, s * 24, 0, 0]);
  }
}

// ---- legs ----
export function leg(g, fig, skin, s) {
  const full = fig === 'duel' || fig === 'cloak' || fig === 'fight', king = fig === 'king';
  const P = fig === 'uniform' ? [[-5, 7.2], [2, 7.6], [12, 7.2], [24, 6], [30, 6.2], [40, 5.4], [46, 5.2]] : king ? [[-5, 10], [6, 11], [24, 13], [42, 15]] : [[-5, 6.6], [2, 8.4], [8, 10.6], [14, 11], [25, 12], [33, 12.4], [37, 11.4], [39, 8.4], [40.4, 5]];
  const c = fig === 'uniform' ? folds(0x212130, 0x171722, 0x2b2b3d, 3, 0.05, s) : king ? folds(CLOTH.hakama, 0x161d3a, 0x3a4a80, 6, 0, s) : folds(...PALE, 5, 0.06, s);
  const end = P.at(-1)[0];
  for (let y = -5; y <= end; y++) ring(g, -y, along(y, P), along(y, P) * 0.94, (x, z, a) => (full && y > 37 ? (sin(a * 9) > 0 ? 0xaeb2c8 : 0xd4d6e2) : fig === 'uniform' && abs(y - 24) < 0.6 && abs(a) < 1 ? 0x171722 : king && y > end - 1.5 ? 0x161d3a : c(a, y)), 2.1, 1.8);
  if (fig === 'uniform') { // a crease down the front
    for (let y = 2; y < 44; y++) g.set(0, -y, round(along(y, P) * 0.94), 0x2f2f43);
  } else for (let y = min(38, end - 6); y <= 47; y++) ring(g, -y, y > 44 ? 4.4 : 3.9, 4.2, fig === 'fight' || fig === 'cloak' ? CLOTH.black : skin, 2);
  if (king) {
    ring(g, -44, 4.8, 5, INK, 2);
    oval(g, skin, 0, -47, 3, 5, 2.6, 8);
    for (let i = 0; i < 5; i++) { const x = -3.6 + i * 1.8, z = 11.5 - abs(i - (s < 0 ? 3.4 : 0.6)) * 0.8; strand(g, skin, [x, -48, 7, 1.2], [x, -48.6, z, 0.9]); g.set(round(x), -48, round(z + 0.6), INK); }
    return;
  }
  // a low shoe with a heel, a rounded toe and a sole you can see; Sukuna's is a split sock in a sandal
  const upper = fig === 'uniform' ? 0x14141d : CLOTH.black, sole = fig === 'duel' ? 0xd8d2c4 : fig === 'uniform' ? 0x2c2c38 : 0x4a2f24;
  for (let z = -5; z <= 12; z++) {
    const w = z < -3 ? 3.6 : z < 3 ? 4.8 : z < 9 ? 5.4 : 5.4 - (z - 8) * 0.7, top = z < 4 ? -44 : z < 7 ? -45 : z < 10 ? -46 : -47;
    for (let x = -round(w); x <= round(w); x++) { for (let y = -49; y <= top - (abs(x) > w - 1 ? 1 : 0); y++) g.set(x, y, z, (fig === 'fight' || fig === 'cloak') && x === (s < 0 ? 2 : -2) && z > 5 ? 0x08080c : upper); g.set(x, -50, z, sole); if (abs(x) < w - 0.5) g.set(x, -51, z, sole); }
  }
  if (fig === 'fight' || fig === 'cloak') for (const k of sides) strand(g, 0x7a4a34, [k * 5, -47, 1, 0], [s < 0 ? 2 : -2, -45, 8, 0]); // the thong
}
