// The Demo's sense of the borderlands map (demo/demo.js): how to get from where you stand to somewhere else, the
// way a player who knows the roads would. Long ways go by the roads (world/geo.js ROADS, joined where they meet and
// through E-Rantel's streets); the bits between are found on the ground itself, block by block, with the same rules
// as everyone's walking (game/physics.js: a step up of one, a drop of three, two blocks of head room).
import { ROADS, PLACES } from '../world/geo.js';
import { B } from '../data/blocks.js';

// ------------------------------------------------------------------ the road graph
// Nodes every few blocks along each road; roads that touch are joined; E-Rantel's gates are joined through its middle.
const STEP = 12;
let GRAPH = null;
function graph() {
  if (GRAPH) return GRAPH;
  const nodes = [], edges = [];
  const add = (x, z) => { for (let i = 0; i < nodes.length; i++) if (Math.hypot(nodes[i].x - x, nodes[i].z - z) < 3) return i; nodes.push({ x, z }); edges.push([]); return nodes.length - 1; };
  const link = (a, b) => { if (a === b) return; const d = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].z - nodes[b].z); edges[a].push([b, d]); edges[b].push([a, d]); };
  for (const { pts } of ROADS) {
    let prev = null;
    for (let i = 0; i < pts.length; i++) {
      const [x, z] = pts[i];
      if (i > 0) {
        const [px, pz] = pts[i - 1], L = Math.hypot(x - px, z - pz), n = Math.max(1, Math.round(L / STEP));
        for (let k = 1; k <= n; k++) { const j = add(px + (x - px) * k / n, pz + (z - pz) * k / n); link(prev, j); prev = j; }
      } else prev = add(x, z);
    }
  }
  // the city: its four gates to the square in the middle
  const E = PLACES.erantel, mid = add(E.x, E.z);
  for (const [gx, gz] of [[745, 600], [623, 700], [867, 700], [745, 798]]) {
    let gi = 0, best = 1e9;
    for (let i = 0; i < nodes.length; i++) { const d = Math.hypot(nodes[i].x - gx, nodes[i].z - gz); if (d < best) { best = d; gi = i; } }
    link(gi, mid);
  }
  // roads that come within a few blocks of each other meet
  for (let a = 0; a < nodes.length; a++) for (let b = a + 1; b < nodes.length; b++) if (Math.hypot(nodes[a].x - nodes[b].x, nodes[a].z - nodes[b].z) < 14 && !edges[a].some(([j]) => j === b)) link(a, b);
  // a trail that ends a little way short of another road (the cave trail, off the north gate): across the ground
  // between them, at the price of open country
  for (let a = 0; a < nodes.length; a++) for (let b = a + 1; b < nodes.length; b++) {
    if (a === mid || b === mid || edges[a].some(([j]) => j === b)) continue;
    const d = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].z - nodes[b].z);
    if (d < 60) { edges[a].push([b, d * OFF]); edges[b].push([a, d * OFF]); }
  }
  GRAPH = { nodes, edges, mid };
  return GRAPH;
}
// A pace over open country costs this many on a road: the ground is rough, wooded, hilly, cut by streams.
const OFF = 1.6;
// From where you stand to every node: across country to whichever road suits, then along the roads (not into the
// city's middle across its walls: only by its gates). Kept for the last place it was worked out from.
let FROM = null;
function fromStart(sx, sz) {
  const key = `${Math.round(sx / 4)},${Math.round(sz / 4)}`;
  if (FROM?.key === key) return FROM;
  const { nodes, edges, mid } = graph(), n = nodes.length;
  const dist = new Float64Array(n), prev = new Int32Array(n).fill(-1), done = new Uint8Array(n);
  for (let i = 0; i < n; i++) dist[i] = i === mid ? 1e18 : Math.hypot(nodes[i].x - sx, nodes[i].z - sz) * OFF;
  for (;;) {
    let u = -1, ud = 1e18;
    for (let i = 0; i < n; i++) if (!done[i] && dist[i] < ud) { ud = dist[i]; u = i; }
    if (u < 0) break;
    done[u] = 1;
    for (const [v, w] of edges[u]) if (ud + w < dist[v]) { dist[v] = ud + w; prev[v] = u; }
  }
  return (FROM = { key, dist, prev });
}
// A route of waypoints {x, z} from (sx, sz) to (tx, tz): straight there when that is near or the roads would not help,
// else across country to the road that suits, along the roads, and off them where it is best to leave them.
export function route(sx, sz, tx, tz) {
  const direct = Math.hypot(tx - sx, tz - sz);
  if (direct < 90) return [{ x: tx, z: tz }];
  const { nodes, mid } = graph(), F = fromStart(sx, sz);
  let bj = -1, bc = direct * OFF * 0.95; // the roads only when they are clearly better
  for (let j = 0; j < nodes.length; j++) {
    if (j === mid) continue;
    const c = F.dist[j] + Math.hypot(nodes[j].x - tx, nodes[j].z - tz) * OFF;
    if (c < bc) { bc = c; bj = j; }
  }
  if (bj < 0) return [{ x: tx, z: tz }];
  const pts = [];
  for (let v = bj; v >= 0; v = F.prev[v]) pts.push({ x: nodes[v].x, z: nodes[v].z });
  return [...pts.reverse(), { x: tx, z: tz }];
}
// How far it is by that route (for choosing between walking, riding and the coach).
export function routeLength(sx, sz, tx, tz) {
  const r = route(sx, sz, tx, tz);
  let L = 0, px = sx, pz = sz;
  for (const p of r) { L += Math.hypot(p.x - px, p.z - pz); px = p.x; pz = p.z; }
  return L;
}

// ------------------------------------------------------------------ on the ground
// A* over the blocks, with a heap, weighted to head for the goal (good enough, and quick): the same moves as
// game/physics.js findPath, and off a ledge too high to step down (no harm comes of a fall). Returns [{x, y, z}] (block centres) to the goal, or to the nearest it got within budget.
export function groundPath(world, sx, sy, sz, tx, ty, tz, budget = 30000, slack = 1.6) {
  sx = Math.floor(sx); sz = Math.floor(sz); tx = Math.floor(tx); tz = Math.floor(tz);
  const fix = (x, y, z) => (world.standable(x, Math.round(y), z) ? Math.round(y) : world.surfaceY(x, z, Math.round(y), 3, 4));
  sy = fix(sx, sy, sz); ty = ty == null ? null : fix(tx, ty, tz);
  if (sy == null) return null;
  const key = (x, y, z) => ((x + 64) * 2048 + (z + 64)) * 256 + y;
  const H = (x, y, z) => Math.hypot(x - tx, z - tz) + (ty == null ? 0 : Math.abs(y - ty) * 0.5);
  const nodes = [{ x: sx, y: sy, z: sz, g: 0, p: -1 }], heap = [[H(sx, sy, sz) * slack, 0]], best = new Map([[key(sx, sy, sz), 0]]);
  const push = (f, i) => { heap.push([f, i]); let c = heap.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let c = 0; for (;;) { const l = 2 * c + 1, r = l + 1; let m = c; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m; } } return top; };
  let near = 0, nearH = H(sx, sy, sz), it = 0;
  const D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const DY = [0, 1, -1, -2, -3, -4, -5, -6, -7, -8, -9, -10, -11, -12];
  // somewhere to put your feet: not the top of a fence or a railing (round a stairwell), which nobody walks along
  const stand = (x, y, z) => world.standable(x, y, z) && world.getBlock(x, y - 1, z) !== B.FENCE;
  // where your feet really are (over a low top of ground, below the cell: world.js floorY), for how high a step is
  const floor = (x, y, z) => (world.floorY ? world.floorY(x, y, z) : y);
  // treetops: walkable, but nobody's way if there is another
  const LEAF = new Set([B.LEAVES, B.PINE_LEAVES, B.BIRCH_LEAVES]);
  while (heap.length && it++ < budget) {
    const [, ci] = pop(), c = nodes[ci];
    if (best.get(key(c.x, c.y, c.z)) < c.g) continue;
    const h = H(c.x, c.y, c.z);
    if (h < nearH) { nearH = h; near = ci; }
    if (c.x === tx && c.z === tz && (ty == null || Math.abs(c.y - ty) <= 1)) { near = ci; break; }
    for (const [dx, dz] of D8) {
      const x = c.x + dx, z = c.z + dz, diag = dx && dz;
      for (const dy of DY) {
        const y = c.y + dy;
        if (!stand(x, y, z)) continue;
        if (dy > 0 && world.isSolid(c.x, c.y + 2, c.z)) break; // head room to step up
        // up no higher than a step, or a jump (game/physics.js: a step of 1.05, a jump of a little over 1.2), from
        // where your feet are to the top of what you step onto
        if (dy > 0 && floor(x, y, z) - floor(c.x, c.y, c.z) > 1.15) break;
        if (dy < 0 && world.isSolid(x, c.y + 1, z)) break;
        // off a ledge: straight down through open air to where you land (a fall does you no harm)
        if (dy < -3) { let open = true; for (let yy = y + 2; yy <= c.y; yy++) if (world.isSolid(x, yy, z)) { open = false; break; } if (!open) break; }
        // a corner cut only where both sides are open
        if (diag && (!stand(c.x + dx, y, c.z) || !stand(c.x, y, c.z + dz))) break;
        const k = key(x, y, z), g = c.g + (diag ? 1.414 : 1) + (dy > 0 ? 0.6 : 0) + (dy < -3 ? (-dy - 3) * 0.5 : 0) + (world.isWater(x, y, z) ? 4 : 0) + (LEAF.has(world.getBlock(x, y - 1, z)) ? 2 : 0);
        if ((best.get(k) ?? 1e9) <= g) break;
        best.set(k, g);
        nodes.push({ x, y, z, g, p: ci });
        push(g + H(x, y, z) * slack, nodes.length - 1);
        break;
      }
    }
  }
  const out = [];
  for (let i = near; i >= 0; i = nodes[i].p) out.push({ x: nodes[i].x + 0.5, y: nodes[i].y, z: nodes[i].z + 0.5 });
  out.reverse();
  return out.length > 1 ? out : null;
}
// Fewer points: keep one where the way turns or climbs, and at least every few blocks.
export function thin(path, every = 4) {
  if (!path || path.length < 3) return path;
  const out = [path[0]];
  for (let i = 1; i < path.length - 1; i++) {
    const a = out[out.length - 1], b = path[i], c = path[i + 1];
    const turn = Math.sign(b.x - a.x) !== Math.sign(c.x - b.x) || Math.sign(b.z - a.z) !== Math.sign(c.z - b.z);
    if (turn || b.y !== a.y || Math.hypot(b.x - a.x, b.z - a.z) >= every) out.push(b);
  }
  out.push(path[path.length - 1]);
  return out;
}
