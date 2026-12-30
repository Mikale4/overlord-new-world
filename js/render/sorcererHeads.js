// The heads of Satoru Gojo and Ryomen Sukuna, after the owner's pictures: hair, blindfold, ears and faces, all in blocks
// half the size of the figure's own, because hair at whole blocks is a cap and a mouth is a stripe of paint.
// Positions are in whole blocks (locks.js): the chin is at 0, the eyes at 11, the skull's top at 28, the face to +z.
import { lock, cap, on, dice, blend, put } from './locks.js';

const { sin, cos, abs, max, min, hypot, round, sqrt, floor, PI } = Math;
export const INK = 0x10101b;
const turn = (n, from = 0, to = 360) => Array.from({ length: n }, (_, i) => from + (to - from) * i / n);
const side = (way) => { const w = ((way % 360) + 540) % 360 - 180; return w; }; // -180 to 180, 0 in front

// How wide the face is at a height, from the chin to the brow, and how far forward it comes at a place: a narrow jaw, the
// cheeks rounding off, a small nose, and above the brow the forehead leaning back into the skull.
const JAW = [[-0.6, 3], [0, 4.4], [1, 5.9], [2.5, 7.4], [5, 9.2], [8, 10.7], [11, 11.5], [30, 11.8]];
const along = (y, p) => { const i = max(1, p.findIndex((q) => q[0] > y)), [a, r] = p[i - 1], [b, q] = p[i]; return r + (q - r) * max(0, min(1, (y - a) / (b - a))); };
export function face(x, y) {
  const k = abs(x), w = along(y, JAW);
  let z = 12.4 - 3.4 * min(1.2, k / w) ** 4 - (y < 1 ? (1 - y) * 0.6 : 0);
  if (y > 6.4 && y < 11) z += max(0, 1.1 - k * 0.75) * (y < 7.2 ? 1 : (11 - y) / 3.2);
  if (y < 15) return z;
  const ball = -1 + 13.6 * sqrt(max(0, 1 - (k / 13) ** 2 - ((y - 14) / 15) ** 2));
  return z + (min(z, ball) - z) * min(1, (y - 15) / 4);
}

// Where Sukuna's forehead ends
const line = (x) => { const k = abs(x); return k < 3 ? 20.4 + k * 0.75 : k < 9 ? 22.6 - (k - 3) * 0.06 : 22.2 - (k - 9) * 2.4; };

// What a face does with itself (#485, the domain clash: "close-ups on face expressions ... varying face expressions based on
// whats happening"). open: how far the eyes are open, iris: how big what is in them, brow: how far the brows go up, and tilt:
// how far their inner ends come down (anger) or go up (fear); mouth: which of the shapes below.
export const MOODS = {
  calm: {}, smirk: { open: 0.86, brow: 0.3 }, grin: { open: 0.82, tilt: 0.7, mouth: 'grin' }, focus: { open: 0.62, tilt: 1.1, brow: -0.5, mouth: 'flat' },
  grit: { open: 0.7, tilt: 1.5, brow: -0.6, mouth: 'grit' }, shout: { open: 1.12, tilt: 1.4, mouth: 'shout' }, shock: { open: 1.42, iris: 0.72, brow: 1.5, tilt: -0.5, mouth: 'gasp' },
  hurt: { open: 0.3, tilt: -0.9, brow: -0.7, mouth: 'wince' }, talk: { mouth: 'talk' }, snarl: { open: 0.72, tilt: 1.5, brow: -0.5, mouth: 'talk' }, wild: { open: 1.25, iris: 0.8, tilt: 1, mouth: 'laugh' },
};
const WHITE = 0xf6f2ee, GAP = 0xa89a98, DARK = 0x2a0d12, TONGUE = 0xb4525a;
// a mouth that is doing something: its colour at a place, or nothing
function mouthAt(kind, x, y) {
  const teeth = (every = 1.3) => (abs(((x + 40.65) % every) - every / 2) > every / 2 - 0.27 ? GAP : WHITE);
  const inside = (cx, cy, rx, ry) => hypot((x - cx) / rx, (y - cy) / ry);
  if (kind === 'flat') { const t = 3.2 - 0.03 * x * x; return abs(x) < 3.5 && abs(y - t) < 0.3 ? DARK : null; }
  if (kind === 'grin' || kind === 'laugh') { // up at both ends, all teeth
    const w = kind === 'laugh' ? 5 : 4.6, k = abs(x) / w; if (k > 1.06) return null;
    const top = 3.7 + 1.35 * k * k, low = (kind === 'laugh' ? 0.75 : 1.9) + 2.9 * k * k + (kind === 'laugh' ? 0.3 : 0);
    if (y > top + 0.4 || y < low - 0.4 || low > top + 0.3) return null;
    if (y > top - 0.12 || y < low + 0.12 || k > 0.95) return DARK;
    if (kind === 'laugh') return y > top - 1.25 ? teeth() : y < low + 1.05 && k < 0.6 ? TONGUE : DARK;
    return teeth();
  }
  if (kind === 'grit') { // shut hard, and drawn back
    const k = abs(x) / 4.3, h = 1.45 * (1 - 0.35 * k * k), c = 2.75 - 0.35 * k * k; if (k > 1 || abs(y - c) > h) return null;
    return abs(y - c) > h - 0.36 || k > 0.92 || abs(y - c) < 0.24 ? DARK : teeth();
  }
  if (kind === 'wince') { const k = (x + 0.6) / 3.9, c = 2.7 + 0.5 * k, h = 1.05 * (1 - 0.4 * k * k); if (abs(k) > 1 || abs(y - c) > h) return null; return abs(y - c) > h - 0.34 || abs(k) > 0.9 ? DARK : teeth(); }
  if (kind === 'shout') { const d = inside(0, 2.6, 3.7, 2.35); if (d > 1) return null; return d > 0.86 ? DARK : y > 3.75 ? teeth() : y < 1.75 ? TONGUE : DARK; }
  if (kind === 'gasp') { const d = inside(0, 2.7, 1.9, 1.75); return d > 1 ? null : y < 1.9 && d < 0.8 ? TONGUE : DARK; }
  if (kind === 'talk') { const d = inside(0.2, 3, 2.8, 1.3); return d > 1 ? null : d > 0.8 ? DARK : y > 3.3 ? teeth() : y < 2.6 ? TONGUE : DARK; }
  return null;
}

// The head itself, with everything on it painted on: `paint(x, y)` is what the face has there, if anything.
// at (if given): called with every cell the face can change, for the same head with another look on it (jujutsu.js mood)
export function head(g, id, skin, at = null) {
  const king = id === 'sukuna_heian', masked = id === 'gojo', paint = features(id);
  const front = (x, y) => { const z = face(x, y); return masked && y > 8 && y < 20 ? min(z, under(x)) : z; };
  const solid = (x, y, z) => (x / 12.4) ** 2 + ((y - 14.3) / 14.3) ** 2 + (z / 12.4) ** 2 < 1 || z > max(0, 6 - y) * 0.9 && y > -0.5 && y < 24 && abs(x) < along(y, JAW) && z < front(x, y);
  for (let i = -26; i < 26; i++) for (let j = -2; j < 58; j++) {
    const x = (i + 0.5) / 2, y = (j + 0.5) / 2;
    let top = null;
    for (let l = 29; l > -27; l--) {
      const z = (l + 0.5) / 2;
      if (!solid(x, y, z)) continue;
      top ??= l;
      if (solid(x, y, z + 1.5) && solid(x + 1.5, y, z) && solid(x - 1.5, y, z) && solid(x, y + 1.5, z) && solid(x, y - 1.5, z) && solid(x, y, z - 1.5)) continue;
      const c = top - l < (abs(x) > 7.5 ? 1 : 3) && z > 2 ? paint(x, y) : null;
      const roots = !id.startsWith('gojo') && y > (z > 5 ? min(23, line(x) + 0.8) : z > -5 ? 13 + max(0, z) * 0.55 : 7.3 + max(0, z + 8) * 1.7); // (no skin to be seen between the locks)
      const bare = roots ? (king ? 0x7a2036 : 0x0b0b12) : skin;
      g.set(i, j, l, c ?? bare);
      if (at && top - l < (abs(x) > 7.5 ? 1 : 3) && z > 2 && y < 19) at(i, j, l, x, y, bare);
    }
  }
}

export function features(id, mood = 'calm') {
  const M = MOODS[mood] || MOODS.calm, { open = 1, iris: seen = 1, brow = 0, tilt = 0 } = M, lift = (k) => brow - tilt * (1 - min(1, k / 8)); // (how far a brow is moved, k from the middle)
  const king = id === 'sukuna_heian', duel = id === 'gojo_shinjuku', gojo = duel || id === 'gojo', curse = !gojo;
  const near = (x, y, ...p) => { // how far a point lies from a line through these
    let best = 99;
    for (let i = 1; i < p.length; i++) {
      const [ax, ay] = p[i - 1], [bx, by] = p[i], dx = bx - ax, dy = by - ay, k = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
      best = min(best, hypot(x - ax - k * dx, y - ay - k * dy));
    }
    return best;
  };
  // an eye: its middle, half its width, how far it opens, the iris; the lids slant down to the nose
  const eye = (y, k, cy, h, iris, cx = 5.6, half = 3.1) => {
    h *= open;
    const u = (k - cx) / half; if (abs(u) > 1.12) return;
    const top = cy + h * (0.62 - 0.38 * u * u) + u * 0.55, low = cy - h * (0.55 - 0.5 * u * u) + u * 0.2;
    if (y > top - 0.12 && y < top + 0.62) return INK;
    if (abs(u) > 1 || y >= top || y <= low) return y <= low && y > low - 0.45 && abs(u) < 0.8 ? (curse ? 0x9a5a4e : 0xd3a596) : undefined;
    const d = hypot(k - cx + 0.3, (y - cy) * 0.92);
    if (d < 0.52 * seen) return INK;
    if (d < 1.62 * seen) return d > 1.2 * seen || y > cy + 0.3 ? iris[1] : iris[0];
    return y > top - 0.6 ? 0xc9c4d2 : 0xfdfbfb;
  };
  const dark = [0x6e2b2e, 0x2a1418], red = [0xc8323a, 0x5e1a20], blue = [0x4fc4ff, 0x1673c4];
  return (x, y) => {
    const k = abs(x), s = x < 0 ? -1 : 1; let c;
    if (duel) {
      c = eye(y, k, 10.9, 2, blue);
      if (!c && near(k, y - lift(k), [2.6, 14.2], [6, 15.5], [8.7, 14.9]) < 0.42) c = 0xb9b9cc;
    }
    if (curse) {
      const mark = (w, ...p) => { if (!c && near(k, y, ...p) < w) c = INK; };
      if (king && s > 0) { // (the other half is under what grew there: mask)
        c = eye(y, k, 12.9, 1.55, red, 5.5, 3.3) || eye(y + (k - 7.7) * 0.22, k, 9.7, 1.3, red, 7.7, 2.5);
        mark(0.4, [1.9, 14.9 + lift(1.9)], [4.6, 16.5 + lift(4.6)]); mark(0.4, [5.6, 17 + lift(5.6)], [9.6, 16.9 + brow]);       // the brow, broken
        if (k > 8 && y < 8.6 && near(k, y, [10.6, 6.4], [8.3, 7.6]) < 0.62 * (k - 7.6) / 3.8) c ||= INK; // the marks on the cheek
      }
      if (!king) {
        c = eye(y, k, 10.9, 1.7, dark);
        mark(0.44, [2.2, 13 + lift(2.2) * 0.8], [5.2, 14.5 + lift(5.2)], [9, 15.4 + brow]);                               // brow
        mark(0.36, [9.7, 9.4], [8.1, 8.2], [6.4, 8.1]); mark(0.3, [8.2, 8.2], [7.3, 7]); mark(0.3, [9.6, 8.1], [8.7, 6.9]); // the second pair, shut
      }
      mark(0.34, [9.9, 8.4], [9.3, 5.4], [7.2, 2.9], [4.7, 1.2]);                    // from the temple down the jaw
      mark(0.36, [2.7, 0.1], [3.1, 1.5]); mark(0.3, [1.1, 0], [1.4, 1]);
      if (!king) { // the forehead: a grain between two hooks; and over the nose
        if (!c && hypot(k / 0.62, (y - 18.5) / 1.1) < 1) c = INK;
        mark(0.34, [3, 20.2], [2.4, 18.3], [1.2, 17.5], [1.1, 15.9]); mark(0.3, [2.4, 18.3], [2.7, 16.9]);
        if (!c && k > 0.2 && k < 3.4 && abs(y - 8.4) < 0.62 * (1 - k / 4)) c = INK;
      }
    }
    if (!c && k < 0.6 && abs(y - 6.3) < 0.3) c = curse ? 0xc18b76 : 0xe0a493;
    const lip = king ? 0x43181f : curse ? 0x6d2f33 : 0xa9605c; // one thin line, up at one corner
    if (M.mouth) return mouthAt(M.mouth, x, y) ?? (y > 5.2 || abs(x) > 5.4 ? c : c === INK && k > 3.4 ? c : y > 0.4 && k < 5 ? null : c);
    if (!c && near(x, y, ...(king ? [[-4.6, 4.6], [-2.6, 3.7], [2.6, 3.7], [5, 5]] : gojo ? [[-3.4, 3.7], [-1.2, 3], [1.8, 3.05], [4, 4.2]] : [[-3.9, 3.7], [-1.4, 3], [2, 3.1], [4.8, 4.6]])) < 0.27) c = lip;
    return c;
  };
}

// ---- hair ----
const GOJO = { root: 0xa3a0cc, low: 0xc9c8e4, white: 0xf7f7fd, edge: 0xd3d3e8 };

// With the blindfold on it stands straight up off the band and flares, wide as a brush: white, lavender at the roots.
function standing(g) {
  const r = dice(7), tone = (y, line = 0) => blend(y < 23.5 ? blend(GOJO.root, GOJO.low, (y - 19) / 4.5) : blend(GOJO.low, GOJO.white, (y - 23.5) / 5.5), GOJO.root, line);
  cap(g, 0, 14.2, 0, 13.1, 15, 13.1, (x, y, z) => (z < -3 - max(0, y - 9) * 0.1 && y > 4.6 + abs(x) * 0.12 && y < 20 ? (floor(y * 2 + x) % 5 ? 0xa9a6d0 : 0x9a97c4) : null)); // cropped close below the band
  // the mass of it, one shape and nearly smooth, which only comes apart into points at the top and round the rim
  const wide = [[19.2, 12.9], [23, 15.2], [28, 17], [32, 17], [35.5, 15], [38.5, 11], [40.5, 6], [41.5, 0]];
  const strokes = Array.from({ length: 26 }, () => [r(360), r(29, 20), r(9, 4), r(14, -14)]);
  for (let y = 19.2; y < 41.5; y += 0.5) {
    const i = wide.findIndex((w) => w[0] > y), [a, p] = wide[i - 1], [b, q] = wide[i], w = p + (q - p) * (y - a) / (b - a), n = Math.ceil(w * 14);
    for (let k = 0; k < n; k++) {
      const way = k / n * 360, line = strokes.some(([at, low, long, lean]) => y > low && y < low + long && abs(side(way - at - lean * (y - low) / long)) < 1.5) ? 0.42 : 0;
      for (const t of [0, 0.5, 1, 1.5, ...(y > 34 ? [2, 2.5, 3, 3.5] : [])]) if (w > t) put(g, (w - t) * sin(way * PI / 180), y, -0.6 + (w - t) * cos(way * PI / 180), tone(y - 1, line));
    }
  }
  // the points: every one goes up first, and then out
  [[17, 20.5, 21.5, 7.5, 1.9, 0.62, 0.45], [15, 25, 22, 14.5, 2.7, 0.4, 0.8], [12, 30, 20, 21.5, 3.2, 0.32, 0.86], [8, 34, 13.5, 25.5, 3.3, 0.36, 0.86], [4, 37, 5.5, 27.5, 3.1, 0.4, 0.8]].forEach(([n, from, out, high, w, f, up], c) => {
    const at = [12.6, 13.6, 14, 9.5, 3.5][c];
    for (const a of turn(n, c * 11)) {
      const way = a + r(7, -7), k = way * PI / 180, o = out * r(1.14, 0.9), h = 19.5 + high + r(2.6, -2.6), bend = r(4, -4);
      const root = [at * sin(k), from, -0.6 + at * cos(k)], tip = [o * sin(k) + bend * cos(k), h, -1.2 + o * cos(k) - bend * sin(k)];
      lock(g, [root, root.map((v, j) => v + (tip[j] - v) * (j === 1 ? up : f)), tip], w * r(1.12, 0.85), 1.5, (t, u) => tone(from + (h - from) * t, abs(u) > 0.7 ? 0.4 * min(1, max(0, t - 0.25) * 2.4) : 0));
    }
  });
}

// Without it the hair falls: a fringe in points down to the eyes, longer at the sides, and a few hairs that will not lie.
function falling(g) {
  const r = dice(23);
  const tone = (t, u, deep = 0) => { const c = blend(GOJO.white, GOJO.low, (t - 0.45) / 0.55 + deep); return abs(u) > 0.72 ? blend(c, GOJO.root, 0.42 * min(1, max(0, t - 0.2) * 2)) : c; };
  cap(g, 0, 14.2, 0, 13.1, 15, 13.1, (x, y, z) => (z < -4 && y > 4.6 + abs(x) * 0.12 && y < 16 ? 0xa9a6d0 : null));
  cap(g, 0, 15, -0.8, 13.6, 15.2, 13.6, (x, y, z) => (y > 21 - (z < 4 ? 5 : 0) ? blend(GOJO.low, GOJO.white, (y - 19) / 8) : null), 2);
  // under: to the ears and the nape, in the shade
  for (const a of turn(17, 48, 312)) {
    const way = a + 8 + r(4, -4), k = way * PI / 180, back = abs(side(way)) > 125, low = back ? r(9, 6.5) : r(9.5, 5.5), o = back ? 14.6 : 15.6;
    lock(g, [on(way, 38, 13, 14, 13), on(way, 8, 16.5, 14, 16), [o * sin(k), low, -1 + o * cos(k)]], 2.7, 1.2, (t, u) => tone(t, u, 0.45));
  }
  // over: down off the crown and then out, so that the points stand away from the head
  [[15, 14, 13.5, 19.5, 2.9], [15, 32, 20.5, 21.5, 3.1], [12, 50, 27, 19, 3.2], [7, 68, 32, 12.5, 3]].forEach(([n, up, low, out, w], c) => {
    for (const a of turn(n, c * 10 + 4)) {
      const way = a + r(8, -8), s = abs(side(way)), k = way * PI / 180;
      if (s < [50, 38, 0, 0][c]) continue;
      const o = out * r(1.14, 0.88) * (s < 40 ? 0.84 : 1), h = low + r(3, -3) + (s < 40 ? 2 : 0), root = on(way, min(86, up + 34), 12.5, 14, 12.5);
      const q = (o + 11) / 2 + 2, sway = r(4, -4);
      lock(g, [root, on(way, up + 24, 17, 17, 17), [q * sin(k), h - 2.2, -1 + q * cos(k)], [o * sin(k) + sway * cos(k), h, -1 + o * cos(k) - sway * sin(k)]], w * r(1.12, 0.85), 1.35, (t, u) => tone(t * 0.8, u));
    }
  });
  // the fringe: in points, crooked, some of it between the eyes and one lock nearly over an eye
  for (const [x, to, low, w, out] of [[-11.4, -15, 9, 2.4, 1], [-8.8, -11.6, 11.8, 2.7, 0.4], [-5.6, -7.6, 12.8, 2.6, 0], [-2.8, -4.4, 11.4, 2.5, 0], [0, -0.9, 9.6, 2.4, 0], [2.4, 2.8, 12.4, 2.2, 0.4], [5, 6.4, 13.6, 2.5, 0], [8, 10.6, 12.2, 2.6, 0.4], [11, 15, 10.4, 2.6, 1]]) {
    const z = 14.4 - x * x * 0.03;
    lock(g, [[x * 0.4, 28.6, 3 - abs(x) * 0.2], [x * 0.95, 28, z + 2.4 - abs(x) * 0.1], [x * 1.05, 18, z + 1.6], [to, low, face(min(11, abs(to)), low) + 1.5 + out]], w, 1.2, (t, u) => tone(t * 0.95, u));
  }
  for (const [x, z, dx, dy, dz] of [[-5, 1, -9, 6.5, 1], [-2, -2, -5, 10, -1], [1.5, -4, 1, 11, -3], [4, -1, 6.5, 8.5, 1], [6, -4, 9, 4.5, -2], [-3, -7, -5, 6, -8], [3, -8, 4, 7, -8]]) {
    const y = 28.4 - (x * x + (z + 1) ** 2) * 0.05;
    lock(g, [[x, y, z], [x + dx * 0.1, y + dy * 1.05, z + dz * 0.2], [x + dx, y + dy, z + dz]], 1.7, 1, (t, u) => tone(0.2, u));
  }
}

// Sukuna's, black: up and back off an open forehead that it comes down to in a point, and out in spines all the way round.
// As it was when he had a body of his own it is the colour of raw meat, and lies further back.
function swept(g, king) {
  const r = dice(king ? 41 : 11), C = king ? { base: 0xb4485c, edge: 0x7b2742, lit: 0xe58a90 } : { base: 0x171823, edge: 0x0b0b11, lit: 0x474d63 };
  const tone = (t, u, streak) => (abs(u) > 0.7 ? C.edge : streak && abs(u) < 0.24 && t > streak && t < streak + 0.36 ? C.lit : king ? blend(C.base, C.lit, (t - 0.2) * 0.55) : C.base);
  cap(g, 0, 14.3, -0.6, 12.9, 15, 13.2, (x, y, z) => (z > 5 ? y > line(x) : z > -5 ? y > (z < 1.5 && z > -1 ? 10.6 : 12.4 + max(0, z) * 0.55) : y > 6.5 + max(0, z + 8) * 1.7) ? (floor(x * 1.4 + 60) % 3 ? C.base : C.edge) : null, 1.8);
  const spine = (root, tip, lift, w) => {
    const mid = root.map((v, j) => v + (tip[j] - v) * 0.42); mid[1] += lift; if (root[2] > 0) mid[2] += 2.2;
    const streak = r() < 0.55 ? r(0.42, 0.1) : 0;
    lock(g, [root, mid, tip], w, 1.05, (t, u) => tone(t, u, streak));
  };
  // along the hairline
  for (let i = -8; i <= 8; i++) {
    if (king && i < -1 && i > -8) continue; // (what grew there stands in the way)
    const x = i * 1.45, k = abs(x), y = line(x), root = [x, y, face(x, y) + 0.1], f = i / 8;
    spine(root, king ? [x * 1.45 + r(2, -2), 36 - k * 0.5 + r(1.5, -1.5), -4 + r(2, -2)] : [x * 1.75 + r(2, -2), 38.5 - f * f * 8 + r(2, -2), 1 - f * f * 3 + r(3, -3)], king ? 4.2 : 3, 2);
  }
  // then in courses to the nape
  const rows = king ? [[62, 11, 11.5, 39, 2.6], [40, 15, 16, 34.5, 2.7], [18, 17, 18, 27.5, 2.6], [-4, 15, 17.5, 19, 2.4], [-24, 11, 15.5, 10.5, 2.1]]
    : [[70, 9, 8, 42, 2.1], [48, 15, 15.5, 38, 2.2], [28, 19, 19.5, 31.5, 2.2], [10, 19, 21, 25, 2.1], [-4, 18, 20, 18.5, 2.1], [-18, 15, 17.5, 12, 2], [-33, 11, 14.8, 6.5, 1.8]];
  rows.forEach(([up, n, out, high, w], c) => {
    for (const a of turn(n, c * 13)) {
      const way = a + r(5, -5), s = abs(side(way)), k = way * PI / 180;
      if (s < (up > 60 ? 0 : up > 35 ? 28 : up > 0 ? 58 : up > -10 ? 80 : up > -20 ? 98 : 120)) continue;
      const o = out * r(1.1, 0.92), back = king ? 5.5 : 2.5;
      spine(on(way, up, 12.4, 13.8, 12.6), [o * sin(k) + r(2, -2) * cos(k), high + r(2, -2), -1 - back * (up > 0 ? 1 : 0.4) + o * cos(k) * (cos(k) < 0 ? 1 : 0.7)], king ? 3 : 1.6, w * r(1.1, 0.88));
    }
  });
}
export const hair = (g, id) => (id === 'gojo' ? standing(g) : id === 'gojo_shinjuku' ? falling(g) : swept(g, id === 'sukuna_heian'));

// ---- the blindfold: one band of soft black cloth over the eyes and round over the ears. It comes to a point on each
// cheek and is lifted off them by the nose, and it is creased where it is drawn tight.
export function blindfold(g) {
  for (let y = 7; y <= 21; y += 0.5) for (let i = 0; i < 900; i++) {
    const a = i / 900 * 2 * PI, s = sin(a), c = cos(a), n = 2.9, q = (abs(s) ** n + abs(c) ** n) ** (-1 / n);
    const x = 13.2 * q * s, z = 13.6 * q * c, k = abs(x), front = z > 5;
    const low = front ? (k < 5.6 ? 10.4 - 2.3 * sin(min(1, k / 5.6) * PI / 2) ** 1.6 : 8.1 + (k - 5.6) * 0.42) : 11.2 - max(0, -z) * 0.04;
    const high = front ? 19.6 + k * 0.03 : 20 + max(0, -z) * 0.03;
    if (y < low || y > high) continue;
    // creases: from the nose out and up on each side, a long one round the back, and the hem that catches the light
    const crease = front ? abs(y - (12 + (k - 1) * 0.42)) < 0.4 && k > 1.4 && k < 6.5 || abs(y - (16.6 - (k - 7) * 0.5)) < 0.3 && k > 6.5 : abs(y - 14 - sin(a * 3)) < 0.3 || abs(y - 17.4 + cos(a * 2)) < 0.3 && k > 6;
    const lit = y > high - 0.6 || front && abs(y - (13.1 + (k - 1) * 0.42)) < 0.4 && k > 1.8 && k < 6;
    for (const t of [1, 0.965, 0.93]) put(g, x * t, y, z * t, crease ? 0x08080d : lit ? 0x34343f : 0x1b1b25);
  }
}

// ---- what grew over the right half of his face when he had a body of his own: a hard ridged thing like half a mask, from up
// in his hair to the cheek and round to the temple, with two eyes in it, one above the other, too wide open and with rings in
// them. It is a layer laid over the head: `u` is how far from the middle of the face, going on round the side.
const EDGE = [[4.2, 27.2], [2.9, 24.6], [2.1, 21], [0.7, 17.6], [1.5, 13.4], [0.8, 10.4], [2.2, 7.4], [4.4, 5.6], [6.4, 3.2], [8.6, 4.8], [12, 6.2], [15.8, 8.4], [17.4, 11.6], [15.6, 14], [18, 17], [15.2, 19.4], [15.6, 23], [12, 22], [10.8, 27.6], [8.2, 24.6], [6.6, 29.6]];
const FURROWS = [[[6.6, 27.5], [5.4, 23.6], [2.6, 19.6]], [[13.4, 21], [10.4, 22.8], [6.6, 22], [3.6, 18.6]], [[17, 16.6], [12, 14.4], [8, 12.6], [3.6, 11.9], [1.4, 12.4]], [[16.8, 11.2], [13.6, 9.2]],
  [[14.4, 7.8], [10.4, 6.6], [6, 6.8], [2.2, 8.6]], [[9, 5], [6.6, 5.1], [4.6, 6.2]], [[9.6, 26], [9, 24], [10.4, 22.8]]];
const EYES = [[6.6, 17, 0.5, 4.9, 2.6, -0.9], [8.6, 9.9, 0.36, 4.7, 2.45, 0.5]]; // middle, tilt, half its length, how far it opens, where it looks
export function mask(g) {
  const from = (x, y, L) => { let best = 99; for (let i = 1; i < L.length; i++) { const [ax, ay] = L[i - 1], [bx, by] = L[i], dx = bx - ax, dy = by - ay, k = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); best = min(best, hypot(x - ax - k * dx, y - ay - k * dy)); } return best; };
  const inside = (x, y) => { let c = false; for (let i = 0, j = EDGE.length - 1; i < EDGE.length; j = i++) { const [ax, ay] = EDGE[i], [bx, by] = EDGE[j]; if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) c = !c; } return c; };
  const rim = [...EDGE, EDGE[0]];
  // at a place on it: how thick it is there, and its colour on the outside
  const at = (u, y) => {
    if (!inside(u, y)) return null;
    const e = from(u, y, rim), f = min(...FURROWS.map((q) => from(u, y, q)));
    for (const [cx, cy, tilt, a, b, look] of EYES) {
      const p = (u - cx) * cos(tilt) + (y - cy) * sin(tilt), q = -(u - cx) * sin(tilt) + (y - cy) * cos(tilt), w = p / a, lid = b * (1 - w * w), out = abs(w) < 1 ? abs(q) - lid : 9;
      if (out < 0) {
        const d = hypot(p - look, q);
        if (d < 2.35) return [1.5 + 0.55 * (1 - d / 2.35), d < 0.5 ? 0x14060a : d < 1 ? 0xf0463c : d < 1.42 ? 0x7c0f18 : d < 1.95 ? 0xf0463c : INK];
        return [1.35, out > -0.42 && q > 0 ? 0xbfb3bb : 0xf3eef0];
      }
      if (out < 0.6 || abs(w) >= 1 && hypot(abs(p) - a, q) < 0.5) return [2.2, 0x35101c];
      if (out < 1.35) return [2.9, 0xd0a3a8];
    }
    if (e < 0.5) return [1.1, 0x4a1a28];
    if (f < 0.42) return [1.3, 0x5a2937];
    const lit = f < 1.1 || e < 1.1;
    return [2 + min(0.9, min(e, f) * 0.45) + (y > 20 ? min(2.4, (y - 20) * 0.6) : 0), lit ? 0x99626e : (floor(u * 0.7 + y * 1.3) % 5 ? 0xb8818b : 0xc7969d)];
  };
  const body = (x, y, z) => (x / 12.4) ** 2 + ((y - 14.3) / 14.3) ** 2 + (z / 12.4) ** 2 < 1 || z > 0 && y > -0.5 && y < 24 && abs(x) < along(y, JAW) && z < face(x, y);
  for (let i = -36; i < 0; i++) for (let j = 4; j < 62; j++) for (let l = -12; l < 36; l++) {
    const x = (i + 0.5) / 2, y = (j + 0.5) / 2, z = (l + 0.5) / 2; if (body(x, y, z)) continue;
    const r = hypot(x, z + 1), nx = x / r, nz = (z + 1) / r;
    let t = 0.25; while (t < 6 && !body(x - nx * t, y, z - nz * t)) t += 0.25; if (t >= 6) continue; // how far off the head
    const bx = x - nx * t, bz = z - nz * t, u = bz > 8.4 ? -bx : max(-bx, 10.4) + (8.4 - bz) * 0.95, m = at(u, y); // (where on it)
    if (m && t <= m[0] + 0.12) g.set(i, j, l, m[1]);
  }
}

export const under = (x) => 13.6 * max(0, 1 - (abs(x) / 13.2) ** 2.9) ** (1 / 2.9) - 1.4; // how far forward the face may come beneath it

export function ears(g, skin, ring = false) {
  const dark = blend(skin, 0x7a3f38, 0.4);
  for (const s of [-1, 1]) for (let y = -3.6; y <= 3.6; y += 0.5) for (let z = -2.4; z <= 2.4; z += 0.5) {
    const w = 2.2 - max(0, -y) * 0.2, h = (y / 3.6) ** 2 + (z / w) ** 2;
    if (h > 1) continue;
    const at = [s * 12.2, 10 + y, -1.2 + z - y * 0.12];
    for (let k = 0; k < (h > 0.4 ? 2.4 : 1.6); k += 0.5) put(g, at[0] + s * k, at[1], at[2], h < 0.4 && k > 1 ? dark : skin);
  }
  if (ring) for (const s of [-1, 1]) for (let y = -1.5; y <= 1.5; y += 0.5) for (let z = -1.5; z <= 1.5; z += 0.5) { const d = hypot(y, z); if (d < 1.55) for (const k of [2.4, 2.9]) put(g, s * (12.2 + k), 7 + y, -0.8 + z, d > 0.9 ? 0x17141c : 0x8a7f86); }
}
