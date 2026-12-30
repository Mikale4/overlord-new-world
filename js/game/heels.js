// Your party at your heels under the ground (#483): in the Great Tomb of Nazarick there are walls on every side,
// passages that turn, a river of lava and a lake, so nobody can simply walk straight at you as they do on a road.
//  - stepsClear: can somebody walk straight from one spot to another?
//  - Trail: the way you came. Whoever cannot walk straight to their place goes along it, as you did.
//  - heelSpot: a follower's place: behind you and to one side, or in file along the way you came where there is no room.
//  - besideYou: where they are put down when you come out somewhere (a Gate, an arch, a stair).
// Nothing here touches the page or a model: only the world's blocks and spots { x, y, z }.
import { B } from '../data/blocks.js';

const HALF = 0.2999; // half as wide as a body is (game/physics.js R), and a hair under: along a wall they brush is still clear
const CORNERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
// the cell someone stands in at (x, z), near the height y: null where they could not (a wall, a drop), or should not
// (lava, or in over the ankles)
export function footing(w, x, z, y, up = 1, down = 2) {
  const at = w.surfaceY(x, z, y, up, down);
  if (at == null) return null;
  const X = Math.floor(x), Z = Math.floor(z);
  return w.getBlock(X, at - 1, Z) === B.LAVA || w.getBlock(X, at, Z) === B.WATER ? null : at;
}
// A body is a square that keeps its sides to the compass, so it is the square that is tried along the way, not a line: one
// thin enough to slip past a corner on paper hangs up on it in the passage. From where they stand it is only their own
// spot that has to be good (they may be pressed against something already).
export function stepsClear(w, a, b, half = HALF) {
  const dx = b.x - a.x, dz = b.z - a.z, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.25));
  let y = footing(w, a.x, a.z, a.y);
  if (y == null) return false;
  for (let i = 1; i <= n; i++) {
    const x = a.x + (dx * i) / n, z = a.z + (dz * i) / n;
    let here = null;
    for (const [cx, cz] of CORNERS) {
      const at = footing(w, x + cx * half, z + cz * half, y);
      if (at == null) return false;
      if (here == null || at > here) here = at;
    }
    y = here;
  }
  return b.y == null || Math.abs(y - Math.floor(b.y + 0.1)) <= 1;
}

export class Trail {
  constructor() { this.pts = []; }
  // each frame: where you are now. A leap (a Gate, a trap) starts it afresh.
  add(P) {
    const q = this.pts[this.pts.length - 1];
    if (q) {
      const d = Math.hypot(P.x - q.x, P.z - q.z);
      if (d > 4 || Math.abs(P.y - q.y) > 4) this.pts = [];
      else if (d < 0.35) return;
    }
    this.pts.push({ x: P.x, y: P.y, z: P.z });
    if (this.pts.length > 100) this.pts.shift();
  }
  // the spot this far back along it
  back(P, need) {
    let q = P;
    for (let i = this.pts.length - 1; i >= 0; i--) {
      const t = this.pts[i], d = Math.hypot(t.x - q.x, t.z - q.z);
      if (d >= need) { const k = need / d; return { x: q.x + (t.x - q.x) * k, y: k > 0.5 ? t.y : q.y, z: q.z + (t.z - q.z) * k }; }
      need -= d; q = t;
    }
    return { x: q.x, y: q.y, z: q.z };
  }
  // where on it someone at p goes next: the newest spot they can walk straight to, or, once they are at that, the one after
  // it (you went round a corner there: a step at a time, as you did, they get round it too)
  pickUp(w, p) {
    for (let i = this.pts.length - 1; i >= 0; i--) {
      const q = this.pts[i], d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d < 14 && stepsClear(w, p, q)) return d < 0.4 && this.pts[i + 1] || q;
    }
    return null;
  }
}

// their places: two and two behind you, to the left and to the right (nobody in the middle, where they would hide you from
// the camera), or, with a wall at your back (where the camera is pressed up close too), at your sides
const RANK = (slot) => (slot % 2 ? 1 : -1) * (0.72 - Math.floor(slot / 2) * 0.14);
const DEEP = (slot) => 1.8 + Math.floor(slot / 2) * 1.3;
const SIDE = (slot) => (slot % 2 ? 1 : -1) * 1.25;
const wall = (w, P, yaw) => !stepsClear(w, P, { x: P.x - Math.sin(yaw) * 4.5, y: null, z: P.z - Math.cos(yaw) * 4.5 });
const out = (P, a, r) => ({ x: P.x + Math.sin(a) * r, y: null, z: P.z + Math.cos(a) * r });
export function heelSpot(w, trail, P, yaw, slot) {
  const back = yaw + Math.PI, near = wall(w, P, yaw);
  const at = near ? out(P, back + SIDE(slot), 1.5 + Math.floor(slot / 2) * 1.1) : out(P, back + RANK(slot), DEEP(slot));
  if (stepsClear(w, P, at)) return at;
  // in file, to one side of the passage or the other, where there is room, so that you can still be seen from behind them
  const q = trail.back(P, 1.5 + slot * 0.9), dx = P.x - q.x, dz = P.z - q.z, d = Math.hypot(dx, dz) || 1;
  for (const k of [0.9, 0.6, -0.9, -0.6]) { const s = SIDE(slot) > 0 ? k : -k, aside = { x: q.x + (dz / d) * s, y: q.y, z: q.z - (dx / d) * s }; if (stepsClear(w, q, aside)) return aside; }
  return q;
}

// taken: spots already stood on (the others of the party, the Tomb's own people, its Gate)
export function besideYou(w, P, yaw, slot, taken = []) {
  const near = wall(w, P, yaw), first = yaw + Math.PI + (near ? SIDE(slot) : RANK(slot)), r0 = near ? 1.5 + Math.floor(slot / 2) * 1.1 : DEEP(slot);
  const free = (q, gap) => taken.every((t) => Math.hypot(t.x - q.x, t.z - q.z) >= gap);
  for (const gap of [0.9, 0.5]) for (const r of [r0, 1.4, 2.6, 3.4]) for (const da of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2, 2.6, -2.6, Math.PI]) {
    const q = out(P, first + da, r);
    if (!free(q, gap) || !stepsClear(w, P, q)) continue;
    q.y = footing(w, q.x, q.z, P.y, 2, 3) ?? P.y;
    return q;
  }
  return { x: P.x, y: P.y, z: P.z }; // (no room at all: on your own spot, and out of it as you walk on)
}
