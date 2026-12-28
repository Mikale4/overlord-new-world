// The Ten Shadows (data/kits/guest_sukuna.js gb_ten_shadows), all but Mahoraga and Agito, who are render/shikigami.js:
// the two dogs, the toads, the owl, the serpent, the elephant, the rabbits, the deer, the ox and the tiger. The dogs and
// the winged toads are called and fight (data/called.js); the others come up out of the shadow for one skill and go down
// into it again (game/shadowcalls.js). Drawn from the owner's reference pictures at the beasts' own 2.4 cm voxels:
// TEN_BEASTS go on four legs (render/beasts.js), TEN_KINDS have parts of their own (render/called_models.js).
import { VX } from './vox.js';

const H = VX.hash3, glow = VX.glow, { sin, cos, PI, hypot, round, floor, abs, max, min, sqrt } = Math;
const ch = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const rgb = (...v) => { const [r, g, b] = v.map((n) => max(0, min(255, round(n)))); return (r << 16) | (g << 8) | b; };
const shade = (c, k) => rgb(...ch(c).map((v) => v * k));
const tint = (c, k) => rgb(...ch(c).map((v) => v + (255 - v) * k));
const mix = (a, b, t) => { const A = ch(a), B = ch(b); return rgb(...A.map((v, i) => v + (B[i] - v) * t)); };
const grain = (c, x, y, z, k = 0.12) => { const h = H(x, y, z); return h < k ? shade(c, 0.86) : h > 1 - k * 0.7 ? tint(c, 0.1) : c; };
const of = (c, k) => (x, y, z) => grain(c, x, y, z, k);
const lerp = (a, b, t) => a + (b - a) * t;

// a tapering tube through points [x, y, z, r]; col may ask where along it a cell lies: col(x, y, z, t, dx, dy, dz)
function tube(g, pts, col, step = 1.5) {
  const f = typeof col === 'function' && col.length > 3;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay, az, ar] = pts[i], [bx, by, bz, br] = pts[i + 1], n = max(2, Math.ceil(hypot(bx - ax, by - ay, bz - az) * step));
    for (let j = 0; j <= n; j++) {
      const t = j / n, r = lerp(ar, br, t), x = lerp(ax, bx, t), y = lerp(ay, by, t), z = lerp(az, bz, t);
      g.ell(x, y, z, r, r, r, f ? (X, Y, Z) => col(X, Y, Z, i + t, X - x, Y - y, Z - z) : col);
    }
  }
  return g;
}
// a lock of fur from its root to its point, bent downward by `sag`
const lock = (g, [x, y, z], [dx, dy, dz], len, r, col, sag = 0) => { const n = max(3, round(len * 1.4)), l = hypot(dx, dy, dz) || 1; for (let i = 0; i <= n; i++) { const t = i / n, w = r * (1 - t) ** 0.8; const X = x + dx / l * len * t, Y = y + dy / l * len * t - sag * t * t, Z = z + dz / l * len * t; if (w < 0.55) g.set(round(X), round(Y), round(Z), typeof col === 'function' ? col(round(X), round(Y), round(Z), t) : col); else g.ell(X, Y, Z, w, w, w, col); } };
const front = (g, x, y) => { for (let z = 90; z > -90; z--) if (g.has(x, y, z)) return z; return null; };
const side = (g, s, y, z) => { for (let x = 60 * s; x * s >= 0; x -= s) if (g.has(x, y, z)) return x; return null; };
// one leg: the upper part (hip or shoulder) and the lower (elbow or hock)
function leg(M, id, up, lo, colU, colL) { const U = M.part('leg' + id, 'torso', up[0].slice(0, 3)); tube(U, up, colU); const D = M.part('shin' + id, 'leg' + id, lo[0].slice(0, 3)); tube(D, lo, colL); return [U, D]; }
const LEGS = ['FL', 'FR', 'BL', 'BR'], SIDE = { FL: -1, FR: 1, BL: -1, BR: 1 };
function paw(g, x, z, col, claw, r = 1.8) { g.ell(x, 1, z + 0.8, r, 1.2, r + 0.5, col); for (const dx of [-1, 0, 1]) { const xx = round(x + dx * r * 0.62), zf = front(g, xx, 0); if (zf != null) g.set(xx, 0, zf + 1, claw); } }
// an eye on each side of a head: the iris, the pupil before it, a dark lid over both
function eyes(g, y, z, iris, lid, pupil = 0x0a0808) { for (const s of [-1, 1]) { const x = side(g, s, y, z), p = side(g, s, y, z + 1), l = side(g, s, y + 1, z), q = side(g, s, y + 1, z + 1); if (x != null) g.set(x, y, z, iris); if (p != null) g.set(p, y, z + 1, pupil); if (lid != null) { if (l != null) g.set(l, y + 1, z, lid); if (q != null) g.set(q, y + 1, z + 1, lid); } } }
// a sign painted on whatever is under it: rows of a drawing, seen from the front, '#' in this colour ('.' in that one)
function sign(g, x0, y0, rows, a, b, z0 = null) { rows.forEach((row, j) => [...row].forEach((c, i) => { if (c === ' ') return; const x = x0 + i - (row.length - 1) / 2, y = y0 + (rows.length - 1) / 2 - j, X = round(x), Y = round(y), z = z0 ?? front(g, X, Y); if (z != null) g.set(X, Y, z, c === '#' ? a : b); })); }

// -------------------------------------------------------------------------------------------- the Divine Dogs
const DOGS = [
  { back: 0xdfe3ec, side: 0xf0f2f7, low: 0xffffff, line: 0xb9c0cf, eye: glow(0xf2c81e), nose: 0x26262c, claw: 0x8a8f9c, lid: 0x3a3c46 },
  { back: 0x26262d, side: 0x35353d, low: 0x42424b, line: 0x565662, eye: glow(0xffd21e), nose: 0x08080a, claw: 0x55555e, lid: 0x050507 },
];
function dog(M, P) {
  const L = 25, T = M.part('torso', null, [0, L, 0]);
  const fur = (x, y, z) => { const c = y >= L + 14 + round(sin(z * 0.5) * 1.1) ? P.back : y <= L + 4 ? P.low : P.side; return H(x >> 1, y + (z >> 1), z >> 2) < 0.1 ? P.line : grain(c, x, y, z, 0.08); };
  T.ell(0, L + 9, 12, 6, 9, 8.5, fur); T.ell(0, L + 10.5, 1, 4.8, 6, 11, fur); T.ell(0, L + 10.5, -12, 5.4, 6.8, 7, fur);
  tube(T, [[0, L + 13, 15, 6], [0, L + 20, 20, 4.8], [0, L + 25, 23, 4]], fur);
  // the mane: row on row of locks round the neck, from behind the ears down over the shoulders, and hanging at the chest
  for (let r = 0; r < 7; r++) {
    const t = r / 6, cy = lerp(L + 25, L + 11, t), cz = lerp(21, 13, t), R = lerp(3.6, 6.4, t), n = 11 + r;
    for (let i = 0; i < n; i++) {
      const a = (i + (r % 2) * 0.5) / n * PI * 2, sx = sin(a), up = cos(a), h = H(i, r, 5);
      // (on top they lie back over the spine; under the throat they hang)
      lock(T, [sx * R * 0.8, cy + up * R * 0.7, cz - up * R * 0.45], [sx * 0.75, up > 0 ? 0.32 : -1.15, up > 0 ? -1 : 0.1 - (1 - abs(up)) * 0.5], 5.5 + h * 4, 1.9, h < 0.2 ? P.line : up > 0.35 ? P.back : up < -0.3 ? P.low : P.side, 1.5);
    }
  }
  for (let i = 0; i < 12; i++) lock(T, [0.8 * ((i % 3) - 1), L + 15.5, 8 - i * 1.9], [((i % 3) - 1) * 0.4, 0.7, -1], 4 + H(i, 2, 2) * 2.5, 1.2, i % 4 ? P.back : P.line, 1);
  for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1; lock(T, [s * 3.6, L + 6, 5 - i * 1.6], [s * 0.2, -1, -0.5], 4, 1.1, P.low); }
  // the head: long and narrow, the ears up
  const Hd = M.part('head', 'torso', [0, L + 24, 22]);
  const face = (x, y, z) => grain(y > L + 28 ? P.back : z > 28 && y < L + 25 ? P.low : P.side, x, y, z, 0.06);
  Hd.ell(0, L + 27, 25.5, 4.6, 4.3, 5, face); Hd.ell(0, L + 25, 27, 3.9, 3.2, 3.6, face);
  tube(Hd, [[0, L + 26.6, 29, 2.7], [0, L + 25.2, 34, 2.1], [0, L + 24.8, 37.5, 1.7]], face);
  Hd.ell(0, L + 25.8, 39, 1.3, 1, 1, P.nose);
  for (const s of [-1, 1]) {
    for (let k = 0; k <= 7; k++) for (let w = 0; w <= 3.6 - k * 0.52; w += 0.5) for (const b of [0, 1]) Hd.set(round(s * (1.7 + w + k * 0.3)), L + 30 + k, round(24.6 - k * 0.35 - b), b === 0 && w > 0.6 && w < 2.8 - k * 0.52 && k < 6 ? shade(P.low, 0.74) : P.back); // the ears, pointed
    for (let i = 0; i < 4; i++) lock(Hd, [s * 3.8, L + 26 - i * 1.4, 24], [s * 0.9, -0.5, -1], 4.5, 1.2, i % 2 ? P.side : P.low, 0.6); // the cheeks
    Hd.line(s * 1.9, L + 23.6, 30, s * 1.6, L + 23.6, 37, P.lid); // the line of the mouth
  }
  eyes(Hd, L + 28, 28, P.eye, P.lid); for (const s of [-1, 1]) { const x = side(Hd, s, L + 28, 27); if (x != null) Hd.set(x, L + 28, 27, P.eye); }
  // the mark on the brow, in red: a ring of dots
  for (const [x, z] of [[0, 28], [-2, 27], [2, 27], [0, 26], [-1, 24], [1, 24]]) for (let y = L + 36; y > L + 20; y--) if (Hd.has(x, y, z)) { Hd.set(x, y, z, 0xd8141e); break; }
  const J = M.part('jaw', 'head', [0, L + 23, 28]);
  tube(J, [[0, L + 22.4, 28.5, 1.7], [0, L + 22.6, 35, 1.2]], (x, y, z) => grain(P.low, x, y, z, 0.06)); J.box(0, L + 23, 30, 0, L + 23, 35, 0xb03a48);
  for (const s of [-1, 1]) J.set(s, L + 24, 35, 0xfaf6ea);
  const legC = (x, y, z) => grain(y > L + 2 ? P.side : y < 6 ? P.low : P.side, x, y, z, 0.08);
  for (const id of LEGS) {
    const s = SIDE[id];
    if (id[0] === 'F') {
      const x = s * 3.7, [U, D] = leg(M, id, [[x, L + 6, 12, 3.4], [x, L - 3, 13, 2.4], [x, 14, 12.6, 1.8]], [[x, 14, 12.6, 1.8], [x, 5, 13.4, 1.5], [x, 2, 14, 1.6]], legC, legC);
      for (let i = 0; i < 4; i++) lock(U, [x, L - 1 - i * 2.4, 11], [s * 0.15, -0.8, -1], 3.6, 1, P.line);
      paw(D, x, 14, P.low, P.claw);
    } else {
      const x = s * 3.8, [U, D] = leg(M, id, [[x, L + 8, -12, 4.4], [x, L - 2, -9.6, 3.2], [x, 14, -15, 1.8]], [[x, 14, -15, 1.8], [x, 10, -16.6, 1.5], [x, 2, -14.2, 1.5]], legC, legC);
      for (let i = 0; i < 4; i++) lock(U, [x, L + 2 - i * 2.4, -13.4], [s * 0.15, -1, -0.7], 4, 1.1, P.line);
      paw(D, x, -14, P.low, P.claw);
    }
  }
  // the tail: long, full, hanging in points
  const Tl = M.part('tail', 'torso', [0, L + 14, -17]), way = [[0, L + 14, -17, 2.2], [0, L + 11, -23, 3.4], [0, L + 3, -28, 4.2], [0, L - 6, -30, 3.4], [0, L - 14, -31, 1]];
  tube(Tl, way, (x, y, z) => grain(H(x, y >> 2, z) < 0.16 ? P.line : z > -25 && y < L + 6 ? P.low : P.back, x, y, z, 0.06));
  for (let i = 0; i < 26; i++) { const t = i / 26 * 3.4, k = floor(t), f = t - k, a = way[k], b = way[k + 1], q = i * 2.4; lock(Tl, [lerp(a[0], b[0], f) + sin(q) * 2.4, lerp(a[1], b[1], f), lerp(a[2], b[2], f) + cos(q) * 2.4], [sin(q) * 0.5, -1, -0.45 + cos(q) * 0.3], 6 + H(i, 9, 1) * 3, 1.5, i % 4 ? P.back : P.line); }
}

// -------------------------------------------------------------------------------------------- the four-legged ones
const PINK = 0xf0acbf, GOLD = 0xa9861c, RIM = 0xc4222c;
function elephant(M) {
  const L = 22, T = M.part('torso', null, [0, L, 0]);
  // gold on the back: an oval within an oval, and dots about it
  const hide = (x, y, z) => {
    const q = hypot(x / 9, (z + 3) / 13);
    if (y > L + 30) { if (q < 0.62 || (q > 0.82 && q < 1.02)) return grain(GOLD, x, y, z, 0.05); if (q > 1.25 && q < 1.5 && floor((Math.atan2(x, z + 3) + PI) * 3.5) % 2 === 0) return GOLD; }
    return grain(y < L + 8 ? shade(PINK, 0.8) : H(x >> 2, y >> 1, z >> 2) < 0.07 ? shade(PINK, 0.9) : PINK, x, y, z, 0.05);
  };
  T.ell(0, L + 18, 4, 15, 16.5, 16, hide); T.ell(0, L + 17, -10, 14.5, 16, 16, hide);
  const Hd = M.part('head', 'torso', [0, L + 26, 17]), face = (x, y, z) => grain(PINK, x, y, z, 0.05);
  Hd.ell(0, L + 28, 24, 10.5, 12, 10, face); Hd.ell(0, L + 36, 23, 8, 7, 7.5, face);
  tube(Hd, [[0, L + 24, 31, 6], [0, L + 14, 37, 4.8], [0, L + 2, 39.5, 4], [0, L - 9, 40.5, 3.4], [0, L - 15, 43.5, 2.8], [0, L - 15.5, 47, 2.4]], (x, y, z) => ((y & 3) === 0 && y < L + 18 ? shade(PINK, 0.84) : y < L - 9 && y > L - 13 ? GOLD : grain(PINK, x, y, z, 0.04)));
  // the plate of gold on the brow, and what runs down from it over the trunk
  Hd.paint((x, y, z) => z > 24 && y > L + 33 && hypot(x / 6.4, (y - L - 38) / 5.4) < 1, GOLD);
  Hd.paint((x, y, z) => z > 24 && y > L + 32 && abs(hypot(x / 8.4, (y - L - 38) / 7.6) - 1) < 0.09, GOLD);
  sign(Hd, 0, L + 27.5, ['#   #   #', '#  ###  #', ' ## # ## ', '    #    ', '  #####  ', ' #  #  # ', '#  # #  #'], GOLD, null);
  for (const s of [-1, 1]) {
    // the ears: a great fan each side, red along the whole edge
    for (let u = 0; u <= 24; u++) for (let v = -20; v <= 15; v++) {
      // (round at the top, long and narrowing below, as wide as the head again)
      const c0 = 2 - u * 0.24, up = 13.5 * sqrt(max(0, 1 - ((u - 8) / 16.4) ** 2)), dn = 17.5 * sqrt(max(0, 1 - ((u - 10) / 14.4) ** 2)), d = v - c0, edge = u < 4 ? 9 : min((d > 0 ? up : dn) - abs(d), 24.2 - u);
      if ((d > 0 ? up : dn) < abs(d)) continue;
      const x = s * (8 + u * 0.94), y = L + 29 + v, z = 23 - u * 0.36 + sin(u * 0.42) * 1.3, red = edge < 2.8 && u > 3;
      Hd.set(round(x), y, round(z), red ? grain(RIM, u, v, 1, 0.1) : u > 6 && (u + (v >> 2)) % 7 === 0 ? shade(PINK, 0.8) : PINK); Hd.set(round(x), y, round(z) - 1, red ? shade(RIM, 0.8) : shade(PINK, 0.86));
    }
    tube(Hd, [[s * 6, L + 19, 31, 1.9], [s * 8.4, L + 15, 36, 1.6], [s * 8.8, L + 16, 41, 1.1], [s * 8, L + 19, 44.5, 0.5]], of(0xf6f1e2, 0.05));
    const x = s * 7; for (const [dx, dy, c] of [[0, 0, 0x101014], [0, 1, 0x101014], [s, 0, 0xffffff], [-s, 0, 0xffffff], [0, 2, shade(PINK, 0.6)], [s, 2, shade(PINK, 0.6)], [-s, 2, shade(PINK, 0.6)], [0, -1, shade(PINK, 0.7)]]) { const z = front(Hd, x + dx, L + 28 + dy); if (z != null) Hd.set(x + dx, L + 28 + dy, z, c); }
  }
  const skin = (x, y, z) => { const r = y === 7 || y === 15; return r ? GOLD : grain(y < 3 ? shade(PINK, 0.86) : PINK, x, y, z, 0.05); };
  for (const id of LEGS) {
    const s = SIDE[id], f = id[0] === 'F', x = s * 8.6, z = f ? 11 : -14, [, D] = leg(M, id, [[x, L + 8, z, 6.6], [x, 16, z, 5.6]], [[x, 16, z, 5.4], [x, 4, z, 5], [x, 2.2, z, 5.4]], skin, skin);
    D.paint((X, Y, Z) => abs(hypot(X - x, (Y - 11)) - 2.6) < 0.55 && Z > z, GOLD); D.paint((X, Y, Z) => hypot(X - x, Y - 11) < 1.1 && Z > z, GOLD);
    for (const dx of [-3, 0, 3]) for (const y of [0, 1]) { const zf = front(D, round(x + dx), y); if (zf != null) { D.set(round(x + dx), y, zf + 1, 0x17151a); D.set(round(x + dx) + 1, y, zf + 1, 0x17151a); } }
  }
  const Tl = M.part('tail', 'torso', [0, L + 24, -25]); tube(Tl, [[0, L + 24, -25, 1.5], [0, L + 14, -28.5, 1.1], [0, L + 6, -28.5, 0.8]], PINK); Tl.ell(0, L + 3, -28.5, 1.6, 3, 1.6, RIM);
}

function deer(M) {
  const L = 34, C = 0x8c4418, D0 = 0x5a280d, T = M.part('torso', null, [0, L, 0]);
  const coat = (x, y, z) => grain(H(x >> 1, y >> 2, z >> 1) < 0.16 ? D0 : y < L + 5 ? shade(C, 0.8) : C, x, y, z, 0.12);
  // all shoulder: a great round of it, higher than the head
  T.ell(0, L + 18, 5, 14.5, 19, 13, coat); T.ell(0, L + 13, -12, 11, 14, 14, coat); T.ell(0, L + 6, 13, 8, 12, 7, coat); T.ell(0, L + 16, -4, 12.6, 15.5, 11, coat);
  for (let i = 0; i < 9; i++) lock(T, [((i % 3) - 1) * 2.5, L + 3 - i * 0.6, 17], [((i % 3) - 1) * 0.3, -1, 0.2], 6, 1.5, i % 2 ? D0 : C);
  const Hd = M.part('head', 'torso', [0, L + 18, 17]), face = (x, y, z) => grain(abs(x) < 1.5 && z > 26 ? tint(C, 0.16) : C, x, y, z, 0.1);
  tube(Hd, [[0, L + 18, 16, 7], [0, L + 25, 21, 5.6]], coat); Hd.ell(0, L + 27, 23.5, 5, 5.6, 5, face);
  tube(Hd, [[0, L + 25, 26.5, 4], [0, L + 18, 30, 2.9], [0, L + 15, 31, 2.5]], face); Hd.ell(0, L + 15.4, 33, 2, 1.4, 1, 0x1a0e0a);
  for (const s of [-1, 1]) {
    // four eyes, one pair over the other
    for (const [x, y] of [[4, 27], [3, 23]]) { const z = front(Hd, s * x, L + y); if (z != null) { Hd.set(s * x, L + y, z, glow(0xffe9b0)); Hd.set(s * (x - 1), L + y, front(Hd, s * (x - 1), L + y) ?? z, 0x140a06); const q = front(Hd, s * x, L + y + 1); if (q != null) Hd.set(s * x, L + y + 1, q, 0x2c1408); } }
    tube(Hd, [[s * 4, L + 31, 21, 1.6], [s * 6, L + 36, 20, 1.6], [s * 6.6, L + 40, 19.6, 0.6]], C); Hd.line(s * 4.4, L + 32, 22.6, s * 6.2, L + 37, 21.4, tint(C, 0.35), 0.4);
    // the antlers: out, and up, and open at the end like hands
    const bone = (x, y, z) => grain(0xefdfae, x, y, z, 0.08);
    tube(Hd, [[s * 2.6, L + 31, 21, 2], [s * 8, L + 36, 20, 1.7], [s * 15, L + 38, 20, 1.6], [s * 21, L + 42, 20, 1.9]], bone);
    Hd.ell(s * 22.5, L + 43.6, 20, 3.4, 3, 1.4, bone);
    for (const [a, len] of [[-0.5, 7], [0.05, 11], [0.45, 12], [0.85, 11], [1.35, 8]]) tube(Hd, [[s * 23.5, L + 44, 20, 1.3], [s * (23.5 + cos(a) * len * 0.55), L + 44 + sin(a) * len * 0.55, 20.6, 1.15], [s * (23.5 + cos(a * 1.25) * len), L + 44 + sin(a * 1.25) * len, 21.4, 0.6]], bone);
  }
  for (const id of LEGS) {
    const s = SIDE[id], f = id[0] === 'F', x = s * (f ? 7.4 : 6.4), z = f ? 8 : -15, low = (X, Y, Z) => grain(Y < 9 ? 0x2a120a : Y > 20 ? C : D0, X, Y, Z, 0.12);
    const [, D] = leg(M, id, f ? [[x, L + 10, z, 7], [x, L - 2, z, 4.6], [x, 17, z, 3.2]] : [[x, L + 10, z + 2, 7], [x, L - 4, z + 3, 4.4], [x, 17, z - 2.6, 2.9]], [[x, 17, f ? z : z - 2.6, 3], [x, 6, z, 2.5], [x, 3.4, z + 0.4, 3]], coat, low);
    D.disc(x, z + 0.6, 3.1, 0, 3, (X, Y, Z) => grain(0x1c0f0b, X, Y, Z, 0.1)); for (let y = 0; y < 4; y++) D.del(round(x), y, round(z + 3.6));
  }
  const Tl = M.part('tail', 'torso', [0, L + 18, -24]); tube(Tl, [[0, L + 18, -24, 2.4], [0, L + 12, -27, 2.6], [0, L + 7, -27, 0.8]], coat);
}

function ox(M) {
  const L = 17, C = 0x2c1519, C2 = 0x45202a, T = M.part('torso', null, [0, L, 0]);
  const hide = (x, y, z) => grain(y > L + 21 || (z > 2 && y > L + 14) ? 0x3a2329 : H(x >> 2, y >> 2, z >> 2) < 0.18 ? C2 : C, x, y, z, 0.1);
  T.ell(0, L + 15, 7, 11.5, 15.5, 12, hide); T.ell(0, L + 21, 6, 8.5, 11, 10, hide); T.ell(0, L + 15.5, -3, 9.4, 12.5, 11, hide); T.ell(0, L + 11, -11, 9.5, 11.5, 13, hide);
  const Hd = M.part('head', 'torso', [0, L + 15, 16]);
  Hd.ell(0, L + 15, 18, 7, 8, 6, hide); Hd.ell(0, L + 14, 25, 5.8, 6, 6, hide); tube(Hd, [[0, L + 11, 28, 4.6], [0, L + 7, 33, 3.8]], hide);
  Hd.ell(0, L + 8.6, 36, 2.6, 1.3, 1, 0x150a0c); for (const s of [-1, 1]) Hd.set(s * 2, L + 9, 37, 0x000000);
  // the teeth, bared
  for (let x = -3; x <= 3; x++) { const z = front(Hd, x, L + 4); if (z != null) for (const y of [L + 4, L + 5, L + 6]) { const q = front(Hd, x, y); if (q != null) Hd.set(x, y, q + 1, y === L + 5 ? 0x2a1214 : abs(x) % 2 === 1 ? 0xdcd4c4 : 0xf4efe2); } }
  // the plate on the brow, blue-grey, with writing on it
  for (let x = -3; x <= 3; x++) for (let y = L + 15; y <= L + 20; y++) { const z = front(Hd, x, y); if (z != null) Hd.set(x, y, z + 1, (x * 3 + y * 5) % 7 < 2 ? 0x263844 : 0x7fa0b2); }
  for (const s of [-1, 1]) {
    tube(Hd, [[s * 5, L + 18, 22, 2.8], [s * 9.5, L + 19, 23, 2.4], [s * 12, L + 23, 25, 1.9], [s * 11, L + 29, 27, 0.7]], (x, y, z) => grain((y + abs(x)) % 6 < 1 ? 0xcfc6b0 : 0xf2ecdc, x, y, z, 0.06));
    tube(Hd, [[s * 6, L + 13, 20, 2], [s * 11, L + 12, 18.5, 1.6], [s * 13.5, L + 10.5, 18, 0.6]], C2);
  }
  eyes(Hd, L + 13, 28, glow(0xff2a1e), 0x0a0405, glow(0xff5a3a));
  const low = (x, y, z) => grain(C, x, y, z, 0.12);
  for (const id of LEGS) {
    const s = SIDE[id], f = id[0] === 'F', x = s * (f ? 7 : 6), z = f ? 10 : -15, [, D] = leg(M, id, f ? [[x, L + 9, z - 1, 6.4], [x, 12, z, 4]] : [[x, L + 9, z + 2, 6.6], [x, 12, z, 3.8]], [[x, 12, z, 3.6], [x, 5, z, 3], [x, 3, z, 3.2]], hide, low);
    D.disc(x, z + 0.5, 3.4, 0, 3, (X, Y, Z) => grain(0xe6dcc6, X, Y, Z, 0.08)); for (let y = 0; y < 4; y++) D.del(round(x), y, round(z + 3.8));
  }
  const Tl = M.part('tail', 'torso', [0, L + 17, -23]); tube(Tl, [[0, L + 17, -23, 1.4], [0, L + 17, -31, 1], [0, L + 13, -36, 0.9]], C); Tl.ell(0, L + 11, -38, 1.8, 2.4, 2.6, 0xe6dcc6);
}

function tiger(M) {
  const L = 16, C = 0x9a7458, B = 0x16120f, T = M.part('torso', null, [0, L, 0]);
  // stripes that run down round the body, thick and broken, and a back gone dark
  const bar = (x, y, z) => sin(z * 0.62 + sin(y * 0.35) * 1.5 + abs(x) * 0.12) > 0.52;
  const coat = (x, y, z) => (y > L + 18 && z > 4 ? grain(H(x, y >> 1, z) < 0.6 ? 0x4a463c : 0x2c2a26, x, y, z) : bar(x, y, z) ? B : grain(y < L + 4 ? 0xcbb8a2 : C, x, y, z, 0.1));
  T.ell(0, L + 12, 11, 8.5, 11, 9.5, coat); T.ell(0, L + 9.5, 0, 6.8, 8, 11, coat); T.ell(0, L + 10, -13, 7.4, 9, 8.5, coat);
  for (let i = 0; i < 16; i++) lock(T, [((i % 5) - 2) * 2, L + 20 + (i % 3), 14 - i * 0.7], [((i % 5) - 2) * 0.3, 0.5, -1], 5, 1.4, i % 2 ? 0x4a463c : B);
  // the head low, black, and running
  const Hd = M.part('head', 'torso', [0, L + 13, 18]);
  Hd.ell(0, L + 13, 22.5, 7.2, 6.8, 6.5, of(B, 0.2)); Hd.ell(0, L + 9.5, 27.5, 4.6, 3.8, 4, of(0x1c1815, 0.2));
  for (const s of [-1, 1]) {
    tube(Hd, [[s * 5, L + 18, 21, 2.2], [s * 6.6, L + 21.5, 20, 1.3]], B);
    for (const [x, y] of [[2, 14], [3, 14], [4, 14], [2, 15], [3, 15], [4, 15], [3, 16], [3, 13]]) { const z = front(Hd, s * x, L + y); if (z != null) Hd.set(s * x, L + y, z + 1, x === 3 && (y === 14 || y === 15) ? 0x3a2404 : glow(0xffcc18)); }
    lock(Hd, [s * 6, L + 9, 22], [s * 0.6, -0.6, -0.3], 4, 1.3, 0xd8d2c4);
  }
  for (let x = -4; x <= 4; x++) for (const y of [L + 7, L + 8]) { const z = front(Hd, x, y); if (z != null) Hd.set(x, y, z + 1, abs(x) === 3 ? 0xffffff : x % 2 ? 0xe6dfce : 0x171310); }
  for (const s of [-1, 1]) for (let y = 4; y < 8; y++) Hd.set(s * 3, L + y, 32 - (8 - y) * 0.2, 0xfdf8ea);
  // (what it is made of runs off it in strings)
  for (let i = 0; i < 15; i++) { const x = (i - 7) * 0.95, z = 27 - abs(i - 7) * 0.7, n = 5 + round(H(i, 4, 4) * 9); for (let k = 0; k < n; k++) Hd.set(round(x + sin(k * 0.4 + i) * 0.5), round(L + 6 - k), round(z), B); }
  const legC = (x, y, z) => (sin(y * 0.95 + z * 0.2) > 0.6 ? B : grain(y < 6 ? 0xb99a80 : C, x, y, z, 0.1));
  for (const id of LEGS) {
    const s = SIDE[id], f = id[0] === 'F', x = s * (f ? 6.2 : 5.6);
    const [, D] = leg(M, id, f ? [[x, L + 8, 11, 5.4], [x, 10, 14, 3.8]] : [[x, L + 8, -12, 6], [x, L - 3, -9, 4.4], [x, 8, -16, 2.7]], f ? [[x, 10, 14, 3.6], [x, 3, 16, 3.2]] : [[x, 8, -16, 2.7], [x, 3, -14.5, 2.7]], legC, legC);
    paw(D, x, f ? 17 : -13.4, 0xa88a70, 0x0c0a08, 3.4);
  }
  const Tl = M.part('tail', 'torso', [0, L + 13, -20]);
  tube(Tl, [[0, L + 13, -20, 2], [0, L + 15, -28, 1.9], [0, L + 23, -33, 1.8], [0, L + 30, -30, 1.7], [0, L + 32, -24, 1.4]], (x, y, z, t) => (floor(t * 4.6) % 2 ? B : grain(C, x, y, z)));
}

function rabbit(M) {
  const L = 5, W = 0xffffff, fur = (x, y, z) => grain(H(x >> 1, y >> 1, z >> 1) < 0.12 ? 0xdfe2ea : W, x, y, z, 0.05), T = M.part('torso', null, [0, L, 0]);
  T.ell(0, L + 5.5, -4, 5.4, 6.4, 6.6, fur); T.ell(0, L + 5.5, 3, 4.2, 5, 5, fur);
  const Hd = M.part('head', 'torso', [0, L + 9, 6]); Hd.ell(0, L + 12, 8, 4, 4, 4.6, fur); Hd.ell(0, L + 10.6, 11.4, 2.4, 2.1, 1.8, fur); Hd.set(0, L + 11, 13, 0xe89aa6); Hd.set(0, L + 10, 13, 0x8a5a62);
  for (const s of [-1, 1]) { tube(Hd, [[s * 1.8, L + 15, 7, 1.2], [s * 2.6, L + 20, 5.4, 1.5], [s * 3, L + 25, 4, 0.6]], W); Hd.line(s * 2, L + 16.5, 8, s * 2.8, L + 23, 6, 0xf0a8b4, 0.4); }
  eyes(Hd, L + 13, 10, 0xd8202c, null, 0x8a0c14);
  for (const id of LEGS) {
    const s = SIDE[id], f = id[0] === 'F', x = s * (f ? 2.4 : 3.8);
    const [, D] = leg(M, id, f ? [[x, L + 3, 5, 1.8], [x, 3.4, 6, 1.4]] : [[x, L + 3, -4, 3.4], [x, 3.4, -3, 2]], f ? [[x, 3.4, 6, 1.3], [x, 1.2, 7, 1.2]] : [[x, 3, -4, 1.6], [x, 1.2, -1, 1.4]], fur, fur);
    D.ell(x, 0.6, f ? 7.6 : 0.4, 1.3, 0.9, f ? 1.8 : 3, W);
  }
  const Tl = M.part('tail', 'torso', [0, L + 6, -10]); Tl.ell(0, L + 6.6, -11, 2, 2, 1.8, W);
}

export const TEN_BEASTS = {
  divine_dog: { k: 1.08, variants: DOGS.length, build: (M, v) => dog(M, DOGS[v]) },
  shadow_elephant: { heavy: true, k: 2, variants: 1, build: (M) => elephant(M) },
  shadow_deer: { heavy: true, k: 1.65, variants: 1, build: (M) => deer(M) },
  shadow_ox: { heavy: true, k: 1.75, variants: 1, build: (M) => ox(M) },
  shadow_tiger: { k: 1.6, variants: 1, build: (M) => tiger(M) },
  shadow_rabbit: { k: 0.95, variants: 1, build: (M) => rabbit(M) },
};

// -------------------------------------------------------------------------------------------- the toads, the owl, the serpent
const GREEN = 0x3f7a2e, PALE = 0xd9d3b4;
// the seal on the belly: a black ring, and the sign in it
const SEAL = ['   #####   ', ' ##.....## ', ' #...#...# ', '#...###...#', '#.#..#..#.#', '#..#####..#', '#....#....#', '#.##.#.##.#', ' #.#...#.# ', ' ##.....## ', '   #####   '];
const slick = (x, y, z) => { const h = H(x >> 1, y >> 1, z >> 1); return grain(h < 0.14 ? 0x2c5a22 : h > 0.93 ? 0x5a9a42 : GREEN, x, y, z, 0.06); };
function toadHead(Hd, y, z, open) {
  Hd.ell(0, y, z, 8, 5.4, 7, (X, Y, Z) => (Y < y - 2.4 ? grain(PALE, X, Y, Z, 0.05) : slick(X, Y, Z))); Hd.ell(0, y + 0.6, z + 4, 6.6, 3.6, 5, (X, Y, Z) => (Y < y - 1.4 ? grain(PALE, X, Y, Z, 0.05) : slick(X, Y, Z)));
  for (const s of [-1, 1]) {
    Hd.ell(s * 5.4, y + 5.6, z + 1.4, 3, 3, 3, slick);
    // the eyes: white, ringed, with a bar of black
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) {
      const q = hypot(a, b), c = q > 3.2 ? null : q > 2.4 ? 0x24421a : abs(b) < 1 && abs(a) < 2 ? 0x0c0c10 : 0xf4f6f2; if (c == null) continue;
      const X = round(s * 5.4) + a, Y = round(y + 5.8) + b, f = front(Hd, X, Y); if (f != null) Hd.set(X, Y, f, c); const Z = round(z + 1.4) + a, sx = side(Hd, s, Y, Z); if (sx != null) Hd.set(sx, Y, Z, c);
    }
    Hd.set(s * 2, y + 2, front(Hd, s * 2, round(y + 2)) ?? 0, 0x16260f);
  }
  for (let a = -30; a <= 30; a++) { const t = a / 30, X = round(sin(t * 1.75) * 7.6), Y = round(y - 1.6 - (1 - abs(t)) * (open ? 0.4 : 0) - abs(t) * 0.8), q = front(Hd, X, Y); if (q != null) { Hd.set(X, Y, q, 0x1a2a12); if (open && abs(t) < 0.55) for (let k = 1; k < 3; k++) { const p = front(Hd, X, Y - k); if (p != null) Hd.set(X, Y - k, p, 0x6a1c24); } } }
}
const hand = (g, x, y, z, s, dz = 1) => { for (const [a, b] of [[-2.4, 1.6], [0, 3], [2.4, 1.6]]) { tube(g, [[x, y, z, 0.9], [x + a, y - (dz ? 0.6 : b), z + b * dz, 0.6]], slick); g.ell(x + a, y - (dz ? 0.6 : b), z + b * dz, 0.9, 0.8, 0.9, 0x5a9a42); } };
function wellToad(M) {
  // it hangs in the air by a pair of white wings a good deal too small for it, legs trailing
  const T = M.part('torso', null, [0, 16, 0]);
  tube(T, [[0, 16, 0, 5], [0, 22, 0.8, 7], [0, 30, 0, 6.2], [0, 35, 0, 5]], (x, y, z) => (z > 2 && abs(x) < 5 ? grain(PALE, x, y, z, 0.05) : slick(x, y, z)));
  sign(T, 0, 23, SEAL, 0x101014, 0xf2f1ea);
  const Hd = M.part('head', 'torso', [0, 36, 0]); toadHead(Hd, 40, 2.4, false);
  for (const [id, s] of [['armL', -1], ['armR', 1]]) { const A = M.part(id, 'torso', [s * 6, 33, 0]); tube(A, [[s * 6, 33, 0, 2.2], [s * 9.4, 25, 1.6, 1.7], [s * 8.6, 16, 4, 1.3]], slick); hand(A, s * 8.6, 15, 4, s, 0); }
  for (const [id, s] of [['legL', -1], ['legR', 1]]) { const G = M.part(id, 'torso', [s * 3.6, 17, 0]); tube(G, [[s * 3.6, 17, 0, 3], [s * 6.4, 10, 3, 2.4], [s * 5.4, 2, -1.6, 1.6], [s * 5.6, -4, 0.4, 1.3]], slick); hand(G, s * 5.6, -5, 0.6, s, 0); }
  for (const [id, s] of [['wingL', -1], ['wingR', 1]]) {
    const W = M.part(id, 'torso', [s * 4, 33, -5]);
    tube(W, [[s * 4, 33, -5, 1.4], [s * 11, 39, -7, 1.5], [s * 20, 43, -8, 1]], of(0xffffff, 0.06));
    for (let i = 0; i < 9; i++) { const k = i / 8, x = s * lerp(5, 20, k), y = lerp(34, 43, k), a = lerp(-1.45, 0.35, k), n = lerp(7, 13, sin(k * PI * 0.62)); tube(W, [[x, y, -7, 1.5], [x + s * cos(a) * n * 0.6, y + sin(a) * n * 0.6, -7.6, 1.5], [x + s * cos(a) * n, y + sin(a) * n, -8, 0.6]], (X, Y, Z) => (i % 2 ? 0xe4e9f4 : 0xffffff)); }
  }
}
function toad(M) {
  // sat down, mouth open: the hands on the floor before it, the knees out as wide as it is high
  const T = M.part('torso', null, [0, 6, 0]);
  T.ell(0, 13, -1, 11, 11, 9.5, (x, y, z) => (z > 1 && abs(x) < 9.6 && y < 22 ? grain(PALE, x, y, z, 0.05) : slick(x, y, z))); T.ell(0, 21, -1, 8.6, 6, 7.6, slick);
  sign(T, 0, 11, SEAL, 0x101014, 0xf2f1ea);
  const Hd = M.part('head', 'torso', [0, 22, 0]); toadHead(Hd, 27, 2, true);
  for (const [id, s] of [['armL', -1], ['armR', 1]]) { const A = M.part(id, 'torso', [s * 9, 19, 1]); tube(A, [[s * 9, 19, 1, 2.6], [s * 14, 12, 6, 2.1], [s * 13, 2, 11, 1.6]], slick); hand(A, s * 13, 1.2, 11.6, s); }
  for (const [id, s] of [['legL', -1], ['legR', 1]]) { const G = M.part(id, 'torso', [s * 7, 7, -3]); tube(G, [[s * 7, 7, -3, 4.4], [s * 17, 13, 3, 3.6], [s * 21, 11, 5, 2.8]], slick); tube(G, [[s * 21, 11, 5, 2.8], [s * 14, 4, -5, 2.4], [s * 16, 1.6, 3, 1.7]], slick); hand(G, s * 17, 1, 4, s); }
}
function owl(M) {
  const RED = 0xb4442a, DEEP = 0x742619, LIT = 0xdd6f45, plume = (x, y, z) => { const h = H(x, y >> 1, z); return h < 0.2 ? DEEP : h > 0.84 ? LIT : RED; };
  const T = M.part('torso', null, [0, 14, 0]);
  T.ell(0, 16, 0, 7.6, 10.5, 7, plume);
  for (let r = 0; r < 6; r++) for (let i = 0; i < 12; i++) { const a = (i + r * 0.5) / 12 * PI * 2; lock(T, [sin(a) * 6.2, 24 - r * 3.4, cos(a) * 5.6], [sin(a) * 0.6, -1, cos(a) * 0.6], 5, 1.4, H(i, r, 3) < 0.3 ? DEEP : H(i, r, 4) > 0.75 ? LIT : RED); }
  for (let i = -3; i <= 3; i++) tube(T, [[i * 1.2, 9, -5, 1.6], [i * 2.4, 1, -14 + abs(i), 0.9]], i % 2 ? DEEP : RED); // the tail
  for (const [id, s] of [['legL', -1], ['legR', 1]]) { const G = M.part(id, 'torso', [s * 3, 8, 1]); G.ell(s * 3, 6, 1, 2.6, 4, 2.6, plume); tube(G, [[s * 3, 3, 1, 1], [s * 3, -4, 2.4, 0.9]], 0x17161a); for (const d of [-1.8, 0, 1.8]) tube(G, [[s * 3, -4, 2.4, 0.8], [s * 3 + d, -5.4, 5.6, 0.6]], 0x17161a); tube(G, [[s * 3, -4, 2.4, 0.8], [s * 3, -5, -0.6, 0.5]], 0x17161a); }
  const Hd = M.part('head', 'torso', [0, 24, 1]); Hd.ell(0, 29, 1.6, 6.8, 6.4, 6.4, plume);
  for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2; lock(Hd, [sin(a) * 4.6, 32 + cos(i * 3) * 1.6, 1 + cos(a) * 3.6], [sin(a) * 0.75, 1, -0.35 + cos(a) * 0.25], 5.4 + H(i, 1, 1) * 2.5, 1.5, i % 3 ? RED : i % 2 ? LIT : DEEP); }
  for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; lock(Hd, [s * (1 + (i >> 1) * 0.9), 25.5, 5.4 - (i >> 1) * 0.5], [s * 0.3, -1, 0.25], 5.5, 1.3, i % 3 ? RED : LIT); }
  // the mask: a skull's upper half, laid over the face
  for (let x = -5; x <= 5; x++) for (let y = 24; y <= 33; y++) {
    if (hypot(x / 5.4, (y - 29) / 4.8) > 1) continue; const z = front(Hd, x, y); if (z == null) continue;
    const ax = abs(x), eye = ax >= 1 && ax <= 4 && (y === 29 || y === 30), pupil = ax === 2 && y === 29, brow = (y === 31 && ax > 0) || (y === 28 && ax > 0 && ax < 5), nose = x === 0 && y === 27, tooth = y <= 25;
    Hd.set(x, y, z + 1, pupil ? 0x140c08 : eye ? glow(0xffd428) : brow ? 0x5a4a48 : nose ? 0x2a1c1a : tooth ? (ax % 2 ? 0x3a2826 : 0xf6efe4) : grain(0xe6d8cc, x, y, z, 0.1));
  }
  for (const [id, s] of [['wingL', -1], ['wingR', 1]]) {
    const W = M.part(id, 'torso', [s * 6, 22, -1]), bone = [[s * 6, 22, -1, 3], [s * 19, 27, -2, 2.8], [s * 36, 30, -3, 2.2], [s * 48, 33, -3, 1.2]];
    const at = (k) => { const t = k * 3, i = min(2, floor(t)), f = t - i, a = bone[i], b = bone[i + 1]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; };
    // the long ones first, edged pale; two shorter rows over the roots of them; then the arm of the wing
    for (const [n, len, w, back, tone] of [[17, 25, 2, -1.6, RED], [15, 13, 1.7, 0, LIT], [15, 7, 1.6, 1.2, DEEP]]) for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n, [x, y, z] = at(k), a = lerp(-1.75, 0.5, k ** 1.4), l = len * (0.62 + 0.5 * sin(k * PI * 0.72)), m = max(4, round(l * 1.3)), e = i % 2 ? shade(tone, 0.82) : tone;
      for (let j = 0; j <= m; j++) { const t = j / m, ww = w * (t > 0.8 ? (1 - t) * 4 + 0.3 : 1), X = x + s * cos(a) * l * t, Y = y + sin(a) * l * t; for (let q = -ww; q <= ww; q += 0.5) { const px = X - s * sin(a) * q, py = Y + cos(a) * q; W.set(round(px), round(py), round(z + back - t * 1.4), abs(q) > ww - 0.5 && len > 20 ? shade(e, 0.62) : abs(q) < 0.3 && len > 10 ? tint(e, 0.16) : e); } }
    }
    tube(W, bone, plume);
  }
}
function serpent(M) {
  const PALEB = 0xf0f1f2, INK = 0x17171c, OLIVE = 0xa09a4c, OL2 = 0x6c682e;
  // the back white with black running down it, the belly banded in olive. (bx, by, bz): which way the belly looks there
  const skin = (belly) => (x, y, z, t, dx, dy, dz) => {
    const [bx, by, bz] = belly(t), l = hypot(dx, dy, dz) || 1, d = (dx * bx + dy * by + dz * bz) / l, k = t * 7;
    if (d > 0.35) return grain(k % 1 < 0.2 ? OL2 : OLIVE, x, y, z, 0.05);
    if (d < -0.55 + 0.25 * sin(k * 0.8)) return grain(INK, x, y, z, 0.06);
    return grain(PALEB, x, y, z, 0.07);
  };
  const T = M.part('torso', null, [0, 4, 0]), coil = [];
  for (let i = 0; i <= 15; i++) { const a = -0.4 - i / 15 * 6.6, r = 21 - i * 0.55; coil.push([sin(a) * r, 5.6 + max(0, i - 11) * 1.6, cos(a) * r - 6, lerp(1.2, 6.8, min(1, i / 9))]); }
  tube(T, coil, skin((t) => { const a = -0.4 - t / 15 * 6.6; return [sin(a) * 0.5, -0.87, cos(a) * 0.5]; }), 1.2);
  const e = coil[15]; tube(T, [e, [6, 16, -4, 7], [2, 26, -9, 7], [0, 38, -11, 6.8], [0, 50, -7, 6.4], [0, 58, 0, 6]], skin((t) => (t < 1 ? [0, -0.6, 0.8] : [0, -0.1 - max(0, t - 3) * 0.35, 1])), 1.2);
  const Hd = M.part('head', 'torso', [0, 58, 0]), top = (x, y, z) => grain(H(x >> 1, 2, z >> 1) < 0.12 ? 0xc4c8d0 : PALEB, x, y, z, 0.06);
  Hd.ell(0, 61, 4, 8, 6, 8.5, top); Hd.ell(0, 61.5, 12, 6.6, 4.2, 8, top); Hd.ell(0, 62, 18.5, 4.4, 2.8, 3.4, top);
  // on the crown, the seal: a ring, and an eye of black in it
  Hd.paint((x, y, z) => y > 62 && (abs(hypot(x, z - 5) - 5.2) < 0.7 || hypot(x, z - 5) < 2.2), INK);
  Hd.paint((x, y, z) => y < 59 && z > 4, 0x4a1c4a);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 6; k++) Hd.set(round(s * 5), 57 - k, 17 - (k >> 2), 0xfbf7ea).set(round(s * 5), 57 - k, 16 - (k >> 2), 0xe9e2d0);
    Hd.line(s * 6.4, 64, 12, s * 3, 65, 18, INK, 0.6);
  }
  eyes(Hd, 62, 13, glow(0xffd22a), INK); for (const s of [-1, 1]) { const x = side(Hd, s, 62, 12); if (x != null) Hd.set(x, 62, 12, glow(0xffd22a)); }
  const J = M.part('jaw', 'head', [0, 57, 3]);
  J.ell(0, 51.5, 10, 6, 2.4, 9, (x, y, z) => (y > 52 ? 0x6a2456 : grain(z % 3 === 0 ? OL2 : PALEB, x, y, z, 0.05))); J.ell(0, 54, 2.6, 6, 4, 4, top);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) J.set(round(s * 4), 53 + k, 16, 0xfbf7ea);
  tube(J, [[0, 54, 8, 1.3], [0, 54.6, 17, 1.1], [0, 51, 22, 0.9], [0, 45, 23, 0.8]], 0xd01c2c); for (const s of [-1, 1]) J.line(0, 45, 23, s * 2, 41, 24, 0xd01c2c, 0.5);
}
export const TEN_KINDS = {
  well_toad: { k: 1.15, move: 'fly', hover: 0.5, build: wellToad },
  shadow_toad: { k: 1.6, move: 'squat', build: toad },
  shadow_owl: { k: 1.5, move: 'fly', hover: 1.7, build: owl },
  shadow_serpent: { k: 2, move: 'coil', build: serpent },
};
