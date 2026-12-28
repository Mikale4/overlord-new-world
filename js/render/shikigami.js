// The two greatest of Sukuna's ten shadows, after the owner's pictures, and the wheel.
//   Mahoraga  white and half as broad again as a man; four feathered wings where his eyes would be, a grin with the gums
//             showing, a ribbed tail off the back of his skull that ends in a whip; a chain with tassels, a dark skirt to
//             the knee under a pale sash, and a sword bound along his right forearm; the wheel floats over his head.
//   Agito     several of the others in one body: a mantle of orange fur down to the wrists, a mask with an eye like a
//             snail's shell on either side, black antlers, a serpent up behind the shoulder, a striped belly, black legs.
// The parts are in blocks of the figure's own grid (render/tailor.js fits them to the rig); the heads in half blocks.
import { Group } from '../../vendor/three/three.module.min.js';
import { oval, strand } from './voxelShapes.js';
import { blend } from './locks.js';

const { sin, cos, abs, max, min, round, floor, hypot, PI } = Math, sides = [-1, 1];
const along = (y, p) => { const j = p.findIndex((q) => q[0] > y), i = j < 0 ? p.length - 1 : max(1, j), [a, r] = p[i - 1], [b, q] = p[i]; return r + (q - r) * max(0, min(1, (y - a) / (b - a))); };
// a solid course of a squared-off oval; colour(x, z, angle), 0 in front
function slab(g, y, w, d, colour, n = 2.3, cz = 0) {
  const c = typeof colour === 'function' ? colour : () => colour, W = Math.ceil(w), D = Math.ceil(d);
  for (let x = -W; x <= W; x++) for (let z = -D; z <= D; z++) if ((abs(x) / w) ** n + (abs(z) / d) ** n <= 1) { const q = c(x, z, Math.atan2(x, z)); if (q != null) g.set(x, y, z + cz, q); }
}
// a line drawn on whatever is there, seen from the front (way 1) or from behind (-1); up: how far it stands out
function draw(g, way, c, up, ...p) {
  for (let i = 1; i < p.length; i++) {
    const [ax, ay] = p[i - 1], [bx, by] = p[i], n = Math.ceil(hypot(bx - ax, by - ay) * 2);
    for (let k = 0; k <= n; k++) {
      const x = round(ax + (bx - ax) * k / n), y = round(ay + (by - ay) * k / n);
      for (let z = 40; z > -10; z--) if (g.get(x, y, z * way) != null) { for (let u = up ? 1 : 0; u <= up; u++) g.set(x, y, (z + u) * way, c); break; }
    }
  }
}
// something round that bends, in rings: a dark seam at every so many blocks along it, and shade before the next
function ribbed(g, pts, pale, seam, every, under) {
  const at = new Map(); let run = 0;
  for (let i = 1; i < pts.length; i++) {
    const [x, y, z, r] = pts[i - 1], [X, Y, Z, R] = pts[i], long = hypot(X - x, Y - y, Z - z), n = Math.ceil(long * 1.4);
    for (let k = 0; k < n; k++) {
      const f = k / n, w = max(0.5, r + (R - r) * f), c = [x + f * (X - x), y + f * (Y - y), z + f * (Z - z)], q = Math.ceil(w), here = run + long * f;
      for (let a = -q; a <= q; a++) for (let b = -q; b <= q; b++) for (let d = -q; d <= q; d++) {
        const p = [round(c[0] + a), round(c[1] + b), round(c[2] + d)], e = hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) / w, key = p.join();
        if (e <= 1.05 && !(at.get(key)?.[0] <= e)) at.set(key, [e, here, p, w]);
      }
    }
    run += long;
  }
  for (const [, here, p, w] of at.values()) { const v = here % every; g.set(...p, w > 1.2 && v < 1 ? seam : w > 1.2 && v > every - 2.4 ? under : pale); }
}

// ---- the wheel: a ring and a hub, eight spokes that run out past the ring, and a ball on the end of each ----
export function wheel(R, own, holder, size, key = 'wheel') {
  const w = R.wheel = new Group(), gold = 0xd9a336, lit = 0xffdf85, dim = 0x94641c;
  holder.add(w); w.userData = { to: 0 };
  own(w, key, (g) => {
    for (let k = 0; k < 540; k++) { const a = k * PI / 270; for (let r = 17; r <= 20; r++) for (let d = -1; d <= 1; d++) g.set(round(r * sin(a)), d, round(r * cos(a)), r === 20 || r === 17 ? dim : d ? lit : gold); }
    oval(g, gold, 0, 0, 0, 6, 3, 6); for (const d of [-1, 1]) { oval(g, lit, 0, d * 2, 0, 3.6, 2, 3.6); oval(g, dim, 0, d * 4, 0, 1.4, 1, 1.4); }
    for (let k = 0; k < 8; k++) {
      const x = sin(k * PI / 4), q = cos(k * PI / 4);
      strand(g, gold, [x * 4, 0, q * 4, 1.4], [x * 29, 0, q * 29, 1.2]); for (const d of [-1, 1]) strand(g, lit, [x * 5, d, q * 5, 0], [x * 28, d, q * 28, 0]);
      oval(g, dim, x * 25.5, 0, q * 25.5, 2.2);
      oval(g, gold, x * 32, 0, q * 32, 5.2); for (const d of [-1, 1]) { oval(g, lit, x * 32 - 1, d * 2, q * 32 + 1, 3.6); oval(g, 0xfff4cc, x * 32 - 1.6, d * 4, q * 32 + 1.6, 1.2); }
    }
  }).scale.setScalar(size);
  return w;
}
// Sukuna's own, standing upright behind him like a halo, its hub at the nape of his neck
export function halo(R, own, king) {
  const stand = new Group();
  R.torso.add(stand); stand.position.set(0, king ? 0.6 : 0.58, king ? -0.34 : -0.29); stand.rotation.x = PI / 2;
  wheel(R, own, stand, king ? 1.3 : 1.22, 'halo').userData.worn = true;
}

// ---- Mahoraga ----
const W = 0xffffff, W1 = 0xe0e4ee, W2 = 0xa9b0c4, LINE = 0x747c96, IRON = 0x34384a, BLACK = 0x15151d, SASH = 0xb9c8d8, SKIRT = 0x3a4e49, S1 = 0x263632, S2 = 0x4c635c;
const muscle = (y, a, seed = 0) => (sin(a * 3 + y * 0.35 + seed) > 0.93 ? W1 : W);

function skull(g) { // in half blocks: the crown a dome in plates, the cheeks hollow, no eyes and no nose
  for (let y = 0; y <= 56; y++) {
    const w = along(y, [[0, 9], [5, 13], [12, 16], [22, 19], [34, 21], [44, 18], [51, 12], [56, 4]]), d = along(y, [[0, 12], [6, 17], [14, 19], [24, 21], [36, 23], [46, 19], [52, 13], [56, 4]]);
    slab(g, y, w, d, (x, z, a) => {
      if (y > 26) { const arc = hypot(x * 0.55, (z + 30) * 0.62, y - 8); return arc % 11 < 1 ? W2 : arc % 11 < 2.4 ? W1 : W; }
      return abs(a) < 1.3 && y < 22 ? (y > 15 && abs(x) < 12 ? W2 : (x * 2 + floor(y / 9)) % 9 === 0 ? W1 : W) : W;
    }, 2.1, -1);
  }
  strand(g, W, [0, 55, 2, 3], [0, 44, 17, 4], [0, 30, 22, 3], [0, 20, 21, 1.4]); // the ridge down between the wings
  strand(g, W1, [0, 46, 20, 0], [0, 32, 26, 0], [0, 20, 23, 0]);
  for (const s of sides) for (let i = 0; i < 4; i++) strand(g, W2, [s * (3 + i * 3), 25 - i, 21 - i, 0], [s * (5 + i * 3.4), 19 - i * 0.6, 20 - i * 1.4, 0]);
  // the grin: lips drawn back off both rows
  for (let x = -13; x <= 13; x++) {
    const k = abs(x) / 13, lift = k * k * 4, top = 16 + lift * 0.8, low = 5.5 + lift * 1.9, z = round(19.5 - k * k * 7);
    for (let y = floor(low) - 1; y <= top + 1; y++) {
      const mid = (top + low) / 2, t = y > top || y < low ? 'lip' : abs(y - mid) < 0.6 ? 'gap' : y > top - 2 || y < low + 1.4 ? 'gum' : 'tooth', wide = abs(x) < 2 ? 0 : 1;
      const gap = [2, 5, 8, 10, 12].includes(abs(x)) || x === 0;
      for (let q = z - 3; q <= z + (t === 'lip' ? 1 : t === 'tooth' ? 1 : 0); q++) g.set(x, y, q, t === 'lip' ? 0x5c5f72 : t === 'gap' || k > 0.97 ? BLACK : t === 'gum' ? 0xc98489 : gap ? 0x9a937f : wide && y < mid ? 0xeae4d2 : 0xfaf6ea);
    }
  }
  for (let x = -7; x <= 7; x += 2) for (let y = -1; y <= 3; y++) for (let z = 26; z > 0; z--) if (g.get(x, y, z) != null) { g.set(x, y, z, W2); break; } // the chin, lined
}
// A wing: a bare bone out of the eye socket and two rows of feathers along the edge of it, each a blade with a quill, that
// lie over one another like tiles; they stand off it at the root and run on along it at the tip.
function wing(g, s, bone, root, tip, long, plumes) {
  const at = (t) => { const n = bone.length - 1, i = min(n - 1, floor(t * n)), f = t * n - i; return bone[i].map((v, j) => v + (bone[i + 1][j] - v) * f); };
  const feather = (a, d, L, w, back, n) => {
    const px = -d[1], py = d[0], steps = Math.ceil(L * 1.5);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, h = w * (t < 0.7 ? 0.72 + t * 0.4 : Math.sqrt(max(0, 1 - ((t - 0.7) / 0.3) ** 2)));
      for (let u = -h; u <= h + 1e-6; u += 0.55) {
        const e = u / max(0.5, h), x = round(s * (a[0] + d[0] * L * t + px * u)), y = round(a[1] + d[1] * L * t + py * u);
        if (abs(x) < 125 && y < 125) g.set(x, y, round(a[2] + d[2] * L * t - back), e < -0.7 ? W2 : abs(u) < 0.3 ? W1 : n % 2 ? W : 0xf2f4f9);
      }
    }
  };
  for (let row = 0; row < 3; row++) for (let i = plumes; i >= 0; i--) {
    const t = 0.06 + 0.92 * i / plumes, d = root.map((v, j) => v + (tip[j] - v) * t ** 1.3), l = hypot(...d);
    feather(at(t), d.map((v) => v / l), long * [1, 0.62, 0.32][row] * (0.45 + 0.75 * sin(PI * (0.1 + 0.72 * t))), [3.7, 3, 2.4][row], 1.6 - row * 1.4 + (i % 2) * 0.5, i);
  }
  for (let i = 1; i < bone.length; i++) { const [x, y, z, r] = bone[i - 1], [X, Y, Z, q] = bone[i]; strand(g, W, [s * x, y, z, r], [s * X, Y, Z, q]); strand(g, W1, [s * x, y - r * 0.9, z + r * 0.4, 0], [s * X, Y - q * 0.9, Z + q * 0.4, 0]); }
  const [x, y, z] = bone[0]; oval(g, 0x6d7288, s * x, y, z - 2, 5, 4, 2);
}
export function mahoraga(R, part, own, fine) {
  for (const l of ['L', 'R']) { R['arm' + l].parent.position.x *= 1.52; R['leg' + l].position.x *= 1.65; }
  R.head.position.y -= 0.045; R.head.position.z += 0.07;
  fine('head', (g) => {
    skull(g);
    for (const s of sides) {
      wing(g, s, [[8, 30, 17, 3.6], [20, 38, 20, 3], [32, 54, 15, 2.6], [41, 74, 5, 2], [48, 94, -6, 0.6]], [0.94, -0.1, -0.3], [0.55, 0.85, -0.12], 46, 17);
      wing(g, s, [[8, 21, 18, 3.2], [23, 18, 23, 2.8], [44, 20, 18, 2.4], [68, 27, 8, 1.8], [96, 40, -3, 0.6]], [0.42, -0.85, -0.3], [0.94, 0.3, -0.1], 27, 17);
    }
  });
  own(R.head, 'tail', (g) => ribbed(g, [[0, 20, -5, 9.5], [1, 29, -13, 9.4], [8, 32, -24, 8.8], [21, 28, -33, 7.8], [34, 16, -37, 6.6], [42, -2, -37, 5.2], [42, -20, -35, 3.8], [34, -35, -34, 2.6], [20, -43, -34, 1.6], [6, -42, -35, 1], [-6, -34, -36, 0.7], [-16, -33, -38, 0]], W, LINE, 9, W1)).scale.setScalar(0.9);
  part(R.torso, 'torso', (g) => {
    for (let y = -2; y <= 43; y++) slab(g, y, along(y, [[-2, 17], [6, 16.4], [14, 19], [24, 26], [32, 29], [38, 27], [43, 15]]), along(y, [[-2, 12], [8, 11.6], [20, 14], [30, 15], [38, 12.6], [43, 9]]), (x, z, a) => muscle(y, a));
    for (let y = 38; y <= 51; y++) slab(g, y, 9.6, 9.6, W);
    for (const s of sides) {
      oval(g, W, s * 12.4, 31, 7, 13, 8, 10.6); // the breast
      oval(g, W, s * 9.6, 42, -2, 13, 6, 9); // the shoulder up into the neck
      oval(g, W, s * 19, 24, -4, 9, 14, 9); // the back spreads out under the arm
      for (let j = 0; j < 4; j++) oval(g, W, s * 4.6, 2.5 + j * 5.6, 9.4, 4.6, 2.9, 4.4 - (j > 2 ? 0.8 : 0));
      for (let j = 0; j < 4; j++) oval(g, W, s * (15 + j * 1.6), 9 + j * 5, 7 - j * 0.6, 4, 2.4, 5);
      for (const [c, up, ...p] of [[LINE, 0, [s, 25], [s * 7, 23], [s * 17, 23.6], [s * 24, 28]], [W2, 0, [s, 24], [s * 8, 22], [s * 18, 22.6]], [W2, 0, [s * 24, 28], [s * 25, 36]], [LINE, 0, [s * 2, 41], [s * 9, 39.6], [s * 19, 41]], [W1, 0, [s * 6, 36], [s * 15, 35]], [W1, 0, [s * 5, 30], [s * 13, 28]], [W2, 0, [s * 9.6, 1], [s * 10, 12], [s * 11, 21]], [LINE, 0, [s * 10, -2], [s * 13, 4]]]) draw(g, 1, c, up, ...p);
      for (let j = 0; j < 4; j++) { draw(g, 1, j ? W2 : LINE, 0, [s, j * 5.6 - 0.4], [s * 8, j * 5.6]); draw(g, 1, W2, 0, [s * (12 + j * 1.4), 6 + j * 5], [s * (18 + j * 1.4), 9 + j * 5]); }
      for (const [c, ...p] of [[LINE, [s * 3, 36], [s * 13, 38], [s * 21, 33]], [W2, [s * 21, 33], [s * 12, 24], [s * 4, 20]], [W2, [s * 24, 26], [s * 17, 12], [s * 9, 5]], [W1, [s * 5, 32], [s * 14, 30]], [W1, [s * 6, 16], [s * 12, 18]], [W2, [s * 3, 14], [s * 4, 2]]]) draw(g, -1, c, 0, ...p);
    }
    draw(g, 1, LINE, 0, [0, -2], [0, 35]); draw(g, -1, LINE, 0, [0, 0], [0, 42]); g.set(0, 4, 14, IRON);
    // a chain of plates and rings round the neck, a tassel under every ring
    const hang = (x) => 35.5 - 7 * cos(min(1, abs(x) / 14) * PI / 2) ** 1.2;
    for (let x = -14; x <= 14; x++) if (![-13, -8, 8, 13].includes(x)) draw(g, 1, IRON, abs(x) < 4 || abs(abs(x) - 10.5) < 1.6 ? 2 : 1, [x, hang(x)], [x, hang(x) + (abs(x) < 4 ? 1.6 : 0.6)]);
    for (const x of [-13, -8, 0, 8, 13]) { const y = hang(x); draw(g, 1, 0x565c72, 2, [x - 1, y], [x + 1, y]); draw(g, 1, 0x565c72, 2, [x - 1, y - 2], [x + 1, y - 2]); draw(g, 1, IRON, 2, [x, y - 3], [x, y - 9]); draw(g, 1, IRON, 2, [x - 1, y - 6], [x - 1, y - 9]); draw(g, 1, 0x232634, 2, [x + 1, y - 6], [x + 1, y - 9]); }
  });
  part(R.hips, 'belt', (g) => {
    const cloth = (a, y) => (sin(a * 9 + y * 0.05) > 0.8 ? S1 : sin(a * 9 + y * 0.05) < -0.85 ? S2 : SKIRT);
    for (let y = -10; y <= 1; y++) slab(g, y, 20.5 - y * 0.12, 14.4 - y * 0.12, (x, z, a) => cloth(a, y));
    for (let y = -2; y <= 6; y++) slab(g, y, 21 - (y > 4 ? 1 : 0), 15, (x, z, a) => { const q = y + sin(a * 2) * 1.6; return floor(q) % 3 === 0 ? 0x8797ac : floor(q) % 3 === 1 ? SASH : 0xc9d5e0; });
    // the plate over his belly, behind the knot; and a second one below it
    for (let x = -7; x <= 7; x++) for (let y = 4; y <= 12; y++) if (abs(x) + max(0, y - 9) < 8.5) g.set(x, y, 15, abs(x) > 5 || y > 10 ? 0x6b7390 : IRON).set(x, y, 14, IRON);
    oval(g, SASH, 1, 3, 17, 4.6, 3.4, 3.4); strand(g, 0x8797ac, [-3, 4, 20, 0], [2, 1, 20, 0], [5, 4, 19, 0]);
    strand(g, 0xc9d5e0, [4, 4, 17, 2.4], [10, 5, 17, 2], [15, 2, 14, 1]);
    for (let y = 1; y >= -31; y--) { const w = 3 + min(3.4, -y * 0.13), cx = 1 + sin(y * 0.11) * 1.4; for (let x = -w; x <= w; x++) g.set(round(cx + x), y, 17 - (y < -20 ? 1 : 0), y < -29 ? 0x8797ac : abs(x) > w - 1 ? 0x93a3b7 : round(x + y * 0.1) % 4 === 0 ? 0x9fafc2 : SASH).set(round(cx + x), y, 16 - (y < -20 ? 1 : 0), 0x93a3b7); }
    for (let y = 1; y >= -17; y--) for (let x = -2; x <= 2; x++) g.set(round(-5 - y * -0.12 + x), y, 16, x === -2 ? 0x8797ac : SASH);
  });
  for (const s of sides) {
    part(s < 0 ? R.armL : R.armR, 'arm' + s, (g) => {
      const P = [[-7, 6], [-3, 11.4], [3, 13], [9, 11.6], [14, 10.4], [19, 8.4], [23, 10.4], [27, 9.8], [33, 7], [38, 6]];
      for (let y = -7; y <= 38; y++) { const w = along(y, P); slab(g, -y, w, w, (x, z, a) => (sin(a * 2 + y * 0.45) > 0.95 ? W1 : W), 2, y > 7 && y < 17 ? 1 : 0); }
      for (const [c, ...p] of [[LINE, [s * 9, -8], [s * 2, -13], [-s * 5, -9]], [W2, [s * 3, 2], [s * 2, -11]], [W2, [-s * 4, -12], [-s * 3, -19]], [LINE, [-s * 7, -20], [s * 6, -21]], [W2, [s * 2, -23], [s * 1, -33]]]) { draw(g, 1, c, 0, ...p); draw(g, -1, c, 0, ...p); }
      if (s < 0) for (let y = 21; y <= 37; y++) slab(g, -y, along(y, P) + 0.9, along(y, P) + 0.9, (x, z, a) => { const q = (y + sin(a) * 1.6) % 4; return (q + 4) % 4 < 1 ? 0x7f8ca0 : (q + 4) % 4 < 2 ? 0xa9b5c6 : 0xc7d0dc; }, 2); // bound in cloth
      for (const y of [36, 37]) slab(g, -y, 8.4, 8.4, BLACK, 2);
      oval(g, W, 0, -42, 1, 6.6, 5.4, 6.4);
      for (let i = 0; i < 4; i++) { const z = -4 + i * 3.2, long = i === 0 || i === 3 ? 1.5 : 0; strand(g, W, [-s, -45, z, 1.9], [-s * 1.4, -50 + long, z + 1, 1.7], [-s * 3.4, -54 + long, z + 1.6, 1.2]); oval(g, BLACK, -s * 3.4 + s * 1.2, -55 + long, z + 1.6, 1.2, 1.6, 1); g.set(round(-s * 1), -47, round(z), LINE); }
      strand(g, W, [-s * 4, -40, 6, 2.2], [-s * 6, -46, 8.4, 1.6]); oval(g, BLACK, -s * 6, -48, 8.8, 1, 1.4, 1);
      if (s < 0) for (let y = -19; y >= -96; y--) { // the sword along the outside of it
        const x = s * 11, tip = y < -82 ? (96 + y) / 14 : 1, a = -4.6 * tip, b = 5.4 * tip + (y < -82 ? 0 : 0.4);
        for (let z = round(a); z <= round(b); z++) g.set(x, y, z, z >= round(b) ? 0xffffff : z <= round(a) ? 0x676e80 : abs(z) < 1 && tip === 1 ? 0x7b8396 : 0xaab1c0).set(x - 1, y, z, z >= round(b) ? 0xf1f4fa : z <= round(a) ? 0x5b6274 : 0x9aa2b3);
      }
      if (s < 0) for (const y of [23, 24, 29, 30, 35]) slab(g, -y, 12.6, 7.6, (x) => (x > 2 ? null : 0xc7d0dc), 2.6); // and what holds it there
    });
    part(s < 0 ? R.legL : R.legR, 'leg' + s, (g) => {
      const c = (a, y) => { const v = sin(a * 6 + s + y * 0.04); return v > 0.78 ? S1 : v < -0.84 ? S2 : SKIRT; };
      for (let y = 25; y <= 45; y++) { const w = along(y, [[20, 9], [26, 9.4], [31, 9.6], [37, 7], [41, 5.8], [45, 6.2]]); slab(g, -y, w, w, (x, z, a) => (sin(a * 2 + y * 0.4 + s) > 0.94 ? W1 : W), 2, y > 25 && y < 36 ? -1 : 0); }
      for (let y = -4; y <= 26; y++) { const w = along(y, [[-4, 13], [6, 14.4], [18, 16], [26, 17.6]]); slab(g, -y, w, w * 0.93, (x, z, a) => (y > 24 ? S1 : c(a, y)), 2.2); }
      draw(g, 1, W2, 0, [-3, -28], [-4, -38]); draw(g, 1, W2, 0, [4, -28], [3, -40]); draw(g, -1, W2, 0, [0, -27], [0, -36]);
      for (const y of [42, 43]) slab(g, -y, 7.8, 7.8, y > 42 ? BLACK : IRON, 2);
      oval(g, W, 0, -47, 3, 7.6, 3.6, 10.4);
      for (let i = 0; i < 5; i++) { const x = -5.6 + i * 2.8, z = 15 - abs(i - (s < 0 ? 3.4 : 0.6)) * 1.3; strand(g, W, [x, -48.4, 9, 1.8], [x, -49, z, 1.4]); g.set(round(x), -48, round(z + 1), LINE).set(round(x), -47, round(z), BLACK); strand(g, W2, [x + 1.4, -46.6, 10, 0], [x + 1.4, -48, z - 1, 0]); }
      draw(g, 1, W2, 0, [-3, -45], [-2, -47]);
    });
  }
  const over = new Group(); R.torso.add(over); over.position.set(0, R.head.position.y + 0.66, 0.02);
  wheel(R, own, over, 0.92);
}

// ---- Agito ----
const LILAC = 0xc9bde4, LILAC1 = 0x9d8fc6, STRIPE = 0x2a1a22, PINK = 0xd98fc4;
const FUR = [0xf07a48, 0xd9583a, 0xa8434a, 0x7d3648, 0x542637], PELT = [0x15151b, 0x22222b, 0x0c0c10];
// a coat of tufts laid down a surface like tiles: at(u, v) gives a place and the way out of it; lower ones first
function coat(g, rows, count, at, long, colour, r = 1.9) {
  for (let v = rows - 1; v >= 0; v--) for (let i = 0; i < count(v); i++) {
    const a = (i + (v % 2) * 0.5) / count(v), [x, y, z, ox, oz] = at(a, v / max(1, rows - 1)), j = sin(i * 12.9 + v * 78.2) * 0.5 + 0.5, L = long * (0.75 + j * 0.6), c = colour(a, v / max(1, rows - 1), j);
    strand(g, c, [x, y, z, r], [x + ox * L * 0.5, y - L * 0.55, z + oz * L * 0.5, r * 0.8], [x + ox * L * 0.7, y - L * 1.25, z + oz * L * 0.7, 0]);
    strand(g, blend(c, 0x3a1626, 0.4), [x + ox * L * 0.55 + 0.6, y - L * 0.6, z + oz * L * 0.55 + 0.6, 0], [x + ox * L * 0.7, y - L * 1.3, z + oz * L * 0.7, 0]);
  }
}
const fur = (h, j) => FUR[max(0, min(4, round(h * 3.4 + (j - 0.5) * 1.6)))];
export function agito(R, part, own, fine) {
  for (const l of ['L', 'R']) { R['arm' + l].parent.position.x *= 1.36; R['leg' + l].position.x *= 1.5; }
  R.head.position.y -= 0.06; R.head.position.z += 0.11;
  fine('head', (g) => {
    for (let y = -2; y <= 52; y++) slab(g, y, along(y, [[-2, 9], [6, 14], [16, 18], [30, 21], [42, 17], [52, 6]]), along(y, [[-2, 11], [8, 17], [20, 20], [34, 21], [46, 15], [52, 6]]), (x, z) => (z > 4 && y < 20 ? LILAC : FUR[3]), 2.1);
    // the mask: a smooth dome over all but the mouth, a rim round it, and an eye on either side like a snail's shell
    for (let y = 13; y <= 46; y++) for (let x = -24; x <= 24; x++) {
      const h = 1 - (x / 24) ** 2 - ((y - 27) / 21) ** 2; if (h < 0) continue;
      const low = 15 + (abs(x) / 24) ** 2 * 10 - (abs(x) < 4 ? 3 : 0); if (y < low) continue;
      const z = round(25 * Math.sqrt(h)), rim = y < low + 2 || h < 0.1, ex = Math.asin(min(1, abs(x) / 24)) * 24 - 23, ey = y - 27, e = hypot(ex, ey);
      const swirl = e < 9.6 ? ((e * 0.42 + Math.atan2(ey, ex * (x < 0 ? 1 : -1)) / (2 * PI) + 4) % 1 < 0.36 && e > 1 ? 0x9a6240 : 0xf3dca6) : null;
      for (let q = max(3, z - 3); q <= z; q++) g.set(x, y, q, swirl ?? (e < 11.4 ? 0x5a2c44 : rim ? 0xc9a0b4 : x % 12 === 0 ? 0x6e3a54 : y > 38 ? 0x9c6680 : 0x86506c));
      if (swirl != null) g.set(x, y, z + 1, swirl);
    }
    for (let x = -9; x <= 9; x++) for (let y = 4; y <= 10; y++) { const k = abs(x) / 9; if (y < 4 + k * k * 4) continue; const z = round(19 - k * k * 5); for (let q = z - 2; q <= z; q++) g.set(x, y, q, y === 10 || y < 5 + k * k * 4 ? 0x6a3f63 : y === 7 ? STRIPE : x % 3 === 0 ? 0xa49a86 : 0xf6efdc); }
    for (const s of sides) {
      for (const p of [[[7, 46, 4, 3], [11, 62, 0, 2.8], [20, 78, -5, 2.4], [22, 98, -6, 2], [17, 116, -3, 0]], [[12, 64, 0, 2.2], [20, 70, 10, 1.6], [21, 82, 15, 0]], [[20, 79, -5, 2.2], [32, 86, -8, 1.6], [37, 100, -8, 0]], [[22, 96, -6, 1.6], [29, 104, -4, 1], [30, 113, -3, 0]]]) strand(g, 0x17161c, ...p.map(([x, y, z, r]) => [s * x, y, z, r]));
      strand(g, 0x3c3a46, [s * 8, 48, 7, 0], [s * 12, 62, 3, 0], [s * 21, 78, -3, 0], [s * 23, 98, -4, 0]);
    }
    const hood = (n, tilt, y0, L) => { for (let i = 0; i < n; i++) { const a = 0.95 + (i / (n - 1)) * (2 * PI - 1.9), j = sin(i * 7.7 + n) * 0.5 + 0.5, x = sin(a), z = cos(a), l = L * (0.75 + j * 0.5); strand(g, fur(tilt, j), [x * 17, y0, z * 17 - 2, 4], [x * (23 + l * 0.3), y0 - l * 0.3, z * (23 + l * 0.3) - 3, 3], [x * (24 + l * 0.55), y0 - l, z * (24 + l * 0.55) - 4, 0]); } };
    hood(17, 0.75, 14, 20); hood(17, 0.45, 26, 20); hood(15, 0.2, 38, 19); hood(11, 0, 48, 16);
    for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.3; strand(g, FUR[i % 2], [sin(a) * 10, 47, 7, 3.4], [sin(a) * 13, 55, 3, 2.4], [sin(a) * 15, 61 - abs(a) * 3, -4, 0]); }
  });
  part(R.torso, 'torso', (g) => {
    for (let y = -2; y <= 43; y++) slab(g, y, along(y, [[-2, 12.6], [8, 11.6], [18, 14], [28, 20], [36, 19], [43, 11]]), along(y, [[-2, 9.6], [8, 9], [22, 11.6], [32, 12], [43, 8]]), (x, z, a) => (z < 1 ? FUR[3] : sin(a * 4 + y * 0.3) > 0.93 ? LILAC1 : LILAC));
    slab(g, 44, 8, 8, LILAC); for (let y = 45; y < 50; y++) slab(g, y, 7, 7, LILAC);
    for (const s of sides) {
      oval(g, LILAC, s * 7.4, 29, 7, 7.6, 6, 6.4); for (let j = 0; j < 3; j++) oval(g, LILAC, s * 3.4, 3 + j * 5.6, 7.4, 3.4, 2.8, 3);
      draw(g, 1, LILAC1, 0, [s, 24], [s * 8, 23], [s * 14, 25]); draw(g, 1, LILAC1, 0, [s * 7, 1], [s * 7.6, 18]);
      for (let j = 0; j < 3; j++) draw(g, 1, LILAC1, 0, [s, j * 5.6], [s * 6, j * 5.6 + 0.4]);
      for (const [a, b, c] of [[[17, 34], [11, 32], [5, 28]], [[17, 29], [12, 27], [7, 26]], [[14, 21], [9, 20], [4, 17]], [[13, 15], [8, 14], [4, 12]], [[12, 8], [8, 7.6], [4, 5]], [[12, 2], [8, 2], [5, 0]]]) { const q = (p, d = 0) => [s * p[0], p[1] + d]; draw(g, 1, STRIPE, 0, q(a), q(b), q(c)); draw(g, 1, STRIPE, 0, q(a, 1), q(b, 1)); draw(g, 1, STRIPE, 0, q(a, 2), [s * (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 1]); }
    }
    draw(g, 1, LILAC1, 0, [0, 0], [0, 33]);
    // the mantle: over the shoulders and all down the back, short on the breast
    coat(g, 8, () => 13, (a, v) => { const w = (a - 0.5) * PI * 1.28 + PI, y = 43 - v * 40, b = along(y, [[0, 13], [28, 21], [38, 20], [43, 12]]); return [sin(w) * b, y, cos(w) * along(y, [[0, 10], [30, 12.6], [43, 9]]), sin(w) * 0.55, cos(w) * 0.7]; }, 9, (a, v, j) => fur(v * 0.9, j), 2.4);
    coat(g, 3, () => 8, (a, v) => { const s = a < 0.5 ? -1 : 1, t = a < 0.5 ? a * 2 : a * 2 - 1; return [s * (8 + t * 13), 42 - v * 5 - t * 3, 9 - t * 6 - v, s * 0.4, 0.6]; }, 8, (a, v, j) => fur(0.25 + v * 0.4, j), 2.4);
    // the serpent: in plates, up out of the small of his back and over the right shoulder
    ribbed(g, [[-5, 6, -12, 4.2], [-17, 4, -20, 4.6], [-28, 14, -22, 4.8], [-31, 30, -20, 4.6], [-28, 46, -17, 4.2], [-27, 56, -11, 4]], 0xf0dfae, 0xa8875a, 5, 0xdcc48e);
    oval(g, 0xf4e6ba, -27, 60, -6, 5.6, 5, 9); oval(g, 0xdcc48e, -27, 57, -4, 4.6, 2.4, 9); strand(g, 0x7a4a34, [-31, 58, 1, 0], [-27, 57.6, 5, 0], [-23, 58, 1, 0]);
    for (const s of sides) { oval(g, 0xe07a30, -27 + s * 5, 62, -4, 1.4, 1.8, 2); g.set(-27 + s * 6, 62, -4, STRIPE).set(-27 + s * 6, 63, -4, STRIPE); }
  });
  part(R.hips, 'belt', (g) => {
    for (let y = -10; y <= 4; y++) slab(g, y, 14.4 - y * 0.24, 10.6 - y * 0.2, (x, z, a) => (y > 2 && sin(a * 9) > 0 ? LILAC : PELT[abs(round(a * 7)) % 3]));
    coat(g, 3, () => 14, (a, v) => { const w = a * 2 * PI; return [sin(w) * 14, 4 - v * 7, cos(w) * 10.4, sin(w) * 0.3, cos(w) * 0.3]; }, 7, (a, v, j) => PELT[floor(j * 2.99)], 1.8);
  });
  for (const s of sides) {
    part(s < 0 ? R.armL : R.armR, 'arm' + s, (g) => {
      const P = [[-5, 6], [0, 10], [8, 9.6], [18, 8.4], [26, 8], [33, 6.4], [37, 4.6]];
      for (let y = -5; y <= 37; y++) slab(g, -y, along(y, P), along(y, P), FUR[y < 6 ? 1 : y < 20 ? 2 : 3], 2);
      coat(g, 9, () => 9, (a, v) => { const w = a * 2 * PI, y = -4 + v * 34, b = along(y, P); return [sin(w) * b, -y, cos(w) * b, sin(w) * 0.6, cos(w) * 0.6]; }, 8.6, (a, v, j) => fur(0.15 + v * 0.7 + cos(a * 2 * PI - (s > 0 ? 1 : 5)) * -0.12, j), 2.3);
      oval(g, PINK, 0, -41, 1, 5, 4.6, 5);
      for (let i = 0; i < 4; i++) { const z = -3.4 + i * 2.6; strand(g, PINK, [-s, -44, z, 1.6], [-s * 2, -49, z + 1, 1.3]); strand(g, 0x6d5a8c, [-s * 2, -50, z + 1, 1], [-s * 3.4, -55, z + 2, 0]); }
      strand(g, PINK, [-s * 3, -39, 5, 1.7], [-s * 5, -44, 7, 1.2]);
    });
    part(s < 0 ? R.legL : R.legR, 'leg' + s, (g) => {
      const P = [[-5, 10], [4, 14], [14, 14.6], [22, 12], [28, 9], [35, 6.6], [39, 4.8]];
      for (let y = -5; y <= 38; y++) slab(g, -y, along(y, P), along(y, P) * 1.04, (x, z, a) => PELT[abs(round(a * 6 + y * 0.2)) % 3], 2.1);
      coat(g, 8, () => 10, (a, v) => { const w = a * 2 * PI, y = -2 + v * 34, b = along(y, P); return [sin(w) * b, -y, cos(w) * b, sin(w) * 0.32, cos(w) * 0.32]; }, 7, (a, v, j) => PELT[floor(j * 2.99)], 1.9);
      for (let y = 34; y <= 46; y++) slab(g, -y, y < 40 ? 4.6 : 4.4 + (y - 40) * 0.2, 5, PINK, 2);
      oval(g, PINK, 0, -47, 3, 6, 3.4, 9);
      for (let i = 0; i < 4; i++) { const x = -4.2 + i * 2.8; oval(g, PINK, x, -48.4, 11, 1.6, 1.6, 3); g.set(round(x), -48, 14, 0x9a5c8c); strand(g, 0xb06da0, [x + 1.4, -46.5, 9, 0], [x + 1.4, -48, 12, 0]); }
    });
  }
}
