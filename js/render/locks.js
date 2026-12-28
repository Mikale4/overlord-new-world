// Hair that is made of locks, in blocks half the size of the head's. A lock is a blade, not a tube: broad and flat where
// it leaves the scalp, bent along a curve, and it ends in a point. It lies flat against the head whichever way it runs,
// and is darker along both edges, so that the ones beside each other stay apart to the eye. Positions are in blocks of
// the head's own grid (the skull is an oval of 12, 14 and 12 round 0, 14.5, 0; the chin at 0, the face towards +z).
const { sin, cos, floor, hypot, sqrt, abs, max, min, PI } = Math;

export const HEART = [0, 15, -1];
const put = (g, x, y, z, c) => g.set(floor(x * 2), floor(y * 2), floor(z * 2), c);

// p: the points of the curve (it starts at the first, ends at the last, and is drawn towards the others); w half its
// width and k half its thickness at the broadest; colour(t, u, n): how far along, how far across (-1 to 1), and outward
export function lock(g, p, w, k, colour, heart = HEART) {
  const at = (t) => { let q = p; while (q.length > 1) q = q.slice(1).map((b, i) => b.map((v, j) => q[i][j] + (v - q[i][j]) * t)); return q[0]; };
  let long = 0, last = p[0];
  for (let i = 1; i <= 8; i++) { const q = at(i / 8); long += hypot(q[0] - last[0], q[1] - last[1], q[2] - last[2]); last = q; }
  const steps = Math.ceil(long / 0.36);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, a = at(max(0, t - 0.03)), b = at(min(1, t + 0.03)), c = at(t);
    const T = unit(b.map((v, j) => v - a[j])), o = c.map((v, j) => v - heart[j]), d = dot(o, T);
    const N = unit(o.map((v, j) => v - d * T[j])), S = [T[1] * N[2] - T[2] * N[1], T[2] * N[0] - T[0] * N[2], T[0] * N[1] - T[1] * N[0]];
    const f = t < 0.3 ? 0.78 + 0.73 * t : 1 - ((t - 0.3) / 0.7) ** 1.5, W = max(0.12, w * f), K = max(0.1, k * f);
    for (let u = -W; u <= W + 1e-6; u += 0.36) {
      const h = K * sqrt(max(0, 1 - (u / W) ** 2));
      for (let n = -h; n <= h + 1e-6; n += 0.4) put(g, c[0] + S[0] * u + N[0] * n, c[1] + S[1] * u + N[1] * n, c[2] + S[2] * u + N[2] * n, colour(t, u / W, n));
    }
  }
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v) => { const l = hypot(...v) || 1; return v.map((x) => x / l); };

// a hollow oval round (x, y, z): what the locks grow out of, or hair cut too short to lie in locks. colour(x, y, z)
// may leave a place bare
export function cap(g, x, y, z, a, b, d, colour, deep = 1.2) {
  for (let i = -a; i <= a; i += 0.5) for (let j = -b; j <= b; j += 0.5) for (let k = -d; k <= d; k += 0.5) {
    if ((i / a) ** 2 + (j / b) ** 2 + (k / d) ** 2 > 1 || (i / (a - deep)) ** 2 + (j / (b - deep)) ** 2 + (k / (d - deep)) ** 2 < 1) continue;
    const c = colour(x + i, y + j, z + k);
    if (c != null) put(g, x + i, y + j, z + k, c);
  }
}
// where a line from the heart leaves an oval round it: way (0 in front, a quarter turn to +x) and height, in degrees
export function on(way, up, a = 12.4, b = 13.6, d = 12.6, heart = HEART) {
  const w = way * PI / 180, h = up * PI / 180;
  return [heart[0] + a * sin(w) * cos(h), heart[1] + b * sin(h), heart[2] + d * cos(w) * cos(h)];
}
const chance = (n) => { const x = sin(n * 127.1 + 311.7) * 43758.5453; return x - floor(x); };
export const dice = (seed) => { let n = seed; return (a = 1, b = 0) => b + (a - b) * chance(++n); };
export const blend = (a, b, t) => { const q = max(0, min(1, t)); let c = 0; for (const s of [16, 8, 0]) c |= Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * q) << s; return c; };
export { put, abs };
