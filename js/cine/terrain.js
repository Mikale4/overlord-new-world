// What a cinematic does to the world's blocks: `destroy` blasts them away in a shape (a crater, a sphere, a column,
// a trench along a line, a ring, a box) and leaves ash, char, rubble or ice where the ground was laid bare; `build`
// raises blocks out of the ground (a wall, a pillar, spikes, a dome, a ring). Both work on any World (the
// borderlands, a city, the test stage) through its chunks, a chunk's heights worked out once for many blocks.
// Every change is written into a journal ([x, y, z, the block before]) so that a preview can be undone exactly;
// a world event's changes are recorded in the world's edits instead (persist), and saved with the game like any
// block someone dug or placed (world.js serializeEdits).
// No three.js: node tests run it on a real World.
import { B, BLOCKS } from '../data/blocks.js';
import { WORLD } from '../world/geo.js';
import { idx, computeTop } from '../world/gen.js';

const H = WORLD.H;
export const LEAVE_BLOCK = { none: 0, ash: B.ASH, charred: B.CHARRED, rubble: B.GRAVEL, scorch: B.CHARRED, ice: B.ICE, glass: B.OBSIDIAN };
// what a blast does not take: water and lava (they would flow nowhere in a voxel world and leave holes in the sea)
const KEEP = new Set([B.WATER, B.LAVA]);
const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// the top of the ground in a column: the y of the highest solid block that is not a plant or leaves (a tree's crown
// is not the ground)
export function groundTop(world, x, z) {
  const s = world.surfaceY(Math.floor(x), Math.floor(z));
  return s != null ? s - 1 : world.topY(Math.floor(x), Math.floor(z));
}
const inWorld = (world, x, y, z) => y >= 1 && y < H - 1 && x >= 0 && z >= 0 && x < world.X && z < world.Z;

// The cells a `destroy` step changes: [[x, y, z, block]] (block 0 for air, or what is left on the floor).
// at: { x, z, dy } in world coordinates; to: the same (for a line); s: the step.
export function destroyCells(world, s, at, to = null) {
  const out = new Map(), r = s.r ?? 4, leave = LEAVE_BLOCK[s.leave ?? 'ash'] ?? 0;
  const gx = Math.floor(at.x), gz = Math.floor(at.z), gy = groundTop(world, gx, gz) + Math.round(at.dy || 0);
  const put = (x, y, z, b) => { if (!inWorld(world, x, y, z)) return; const k = `${x},${y},${z}`; const was = world.getBlock(x, y, z); if (KEEP.has(was)) return; if (b === 0 && !was) return; out.set(k, [x, y, z, b]); };
  const floor = (x, z, under) => {
    // the floor below a cleared column: the first solid block under it takes what is left
    if (!leave) return;
    for (let y = under; y > under - 4; y--) { const b = world.getBlock(x, y, z); if (b && BLOCKS[b]?.solid && !KEEP.has(b)) { put(x, y, z, leave); return; } }
  };
  const shape = s.shape || 'crater';
  if (shape === 'crater') {
    const depth = s.depth ?? Math.max(1, r * 0.55), clear = s.clear ?? 4, R = Math.ceil(r + 1);
    for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
      const x = gx + dx, z = gz + dz, d2 = (dx * dx + dz * dz) / (r * r);
      const rag = 1 + (hash(x, 7, z) - 0.5) * 0.25;
      if (d2 > rag) continue;
      const top = groundTop(world, x, z), bowl = Math.round(depth * Math.sqrt(Math.max(0, 1 - d2 / rag)));
      let low = top;
      for (let y = top - bowl + 1; y <= top + clear; y++) { put(x, y, z, 0); low = Math.min(low, y); }
      // above that too, the column is swept clean of plants and anything light (a tree is felled at the stump)
      for (let y = top + clear + 1; y <= top + clear + 22 && d2 < 0.7; y++) { const b = world.getBlock(x, y, z); if (b && (BLOCKS[b]?.cross || /LEAVES|LOG|DEAD_WOOD/.test(BLOCKS[b]?.key || ''))) put(x, y, z, 0); }
      if (d2 < 0.85 * rag || hash(x, 3, z) < 0.5) floor(x, z, low - 1);
    }
  } else if (shape === 'sphere') {
    const cy = gy + 1 + (s.height ?? 1), R = Math.ceil(r);
    for (let dx = -R; dx <= R; dx++) for (let dy = -R; dy <= R; dy++) for (let dz = -R; dz <= R; dz++) {
      if (dx * dx + dy * dy + dz * dz > r * r * (1 + (hash(gx + dx, cy + dy, gz + dz) - 0.5) * 0.3)) continue;
      put(gx + dx, cy + dy, gz + dz, 0);
    }
  } else if (shape === 'column') {
    const depth = s.depth ?? 2, height = s.height ?? 12, R = Math.ceil(r);
    for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
      if (dx * dx + dz * dz > r * r) continue;
      const x = gx + dx, z = gz + dz, top = groundTop(world, x, z);
      for (let y = top - depth + 1; y <= top + height; y++) put(x, y, z, 0);
      floor(x, z, top - depth);
    }
  } else if (shape === 'line' || shape === 'ring') {
    const w = (s.width ?? 2) / 2, depth = s.depth ?? 1, clear = s.clear ?? 3;
    const pts = [];
    if (shape === 'line' && to) {
      const L = Math.hypot(to.x - at.x, to.z - at.z), n = Math.max(1, Math.ceil(L * 2));
      for (let i = 0; i <= n; i++) pts.push([at.x + ((to.x - at.x) * i) / n, at.z + ((to.z - at.z) * i) / n]);
    } else for (let i = 0; i < Math.ceil(r * 12); i++) { const a = (i / Math.ceil(r * 12)) * Math.PI * 2; pts.push([at.x + Math.sin(a) * r, at.z + Math.cos(a) * r]); }
    const done = new Set();
    for (const [px, pz] of pts) {
      const W = Math.ceil(w);
      for (let dx = -W; dx <= W; dx++) for (let dz = -W; dz <= W; dz++) {
        const x = Math.floor(px) + dx, z = Math.floor(pz) + dz;
        if (Math.hypot(x + 0.5 - px, z + 0.5 - pz) > w + 0.3 || done.has(x * 4096 + z)) continue;
        done.add(x * 4096 + z);
        const top = groundTop(world, x, z);
        for (let y = top - depth + 1; y <= top + clear; y++) put(x, y, z, 0);
        floor(x, z, top - depth);
      }
    }
  } else if (shape === 'box') {
    const [w, h, d] = Array.isArray(s.size) ? s.size : [3, 3, 1], x0 = gx - Math.floor(w / 2), z0 = gz - Math.floor(d / 2);
    for (let x = x0; x < x0 + w; x++) for (let z = z0; z < z0 + d; z++) for (let y = gy + 1; y < gy + 1 + h; y++) put(x, y, z, 0);
  }
  return [...out.values()];
}

// The cells a `build` step fills: [[x, y, z, block]], lowest first (so they rise out of the ground).
export function buildCells(world, s, at, to = null) {
  const b = typeof s.material === 'number' ? s.material : B[s.material] ?? B.STONE, out = new Map();
  const gx = Math.floor(at.x), gz = Math.floor(at.z);
  const put = (x, y, z) => { if (!inWorld(world, x, y, z)) return; const was = world.getBlock(x, y, z); if (was && BLOCKS[was]?.solid) return; out.set(`${x},${y},${z}`, [x, y, z, b]); };
  const column = (x, z, h) => { const top = groundTop(world, x, z); for (let y = top + 1; y <= top + h; y++) put(x, y, z); };
  const shape = s.shape || 'wall', r = s.r ?? 3, h = s.height ?? 4;
  if (shape === 'wall') {
    const end = to || { x: at.x + 6, z: at.z }, L = Math.hypot(end.x - at.x, end.z - at.z), n = Math.max(1, Math.ceil(L * 2)), w = (s.width ?? 1) / 2;
    const seen = new Set();
    for (let i = 0; i <= n; i++) {
      const px = at.x + ((end.x - at.x) * i) / n, pz = at.z + ((end.z - at.z) * i) / n;
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        const x = Math.floor(px) + dx, z = Math.floor(pz) + dz;
        if (Math.hypot(x + 0.5 - px, z + 0.5 - pz) > w + 0.2 || seen.has(x * 4096 + z)) continue;
        seen.add(x * 4096 + z); column(x, z, h);
      }
    }
  } else if (shape === 'pillar') {
    const R = Math.ceil(r);
    for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) if (dx * dx + dz * dz <= r * r) column(gx + dx, gz + dz, h);
  } else if (shape === 'spikes') {
    const n = s.count ?? 9;
    for (let i = 0; i < n; i++) {
      const a = hash(gx, i, gz) * Math.PI * 2, d = Math.sqrt(hash(gz, i, gx)) * r;
      column(Math.floor(at.x + Math.sin(a) * d), Math.floor(at.z + Math.cos(a) * d), Math.max(1, Math.round(h * (0.5 + hash(i, gx, gz) * 0.6))));
    }
  } else if (shape === 'dome') {
    const top = groundTop(world, gx, gz), R = Math.ceil(r);
    for (let dx = -R; dx <= R; dx++) for (let dy = 0; dy <= R; dy++) for (let dz = -R; dz <= R; dz++) {
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d <= r && d > r - 1.1) put(gx + dx, top + 1 + dy, gz + dz);
    }
  } else if (shape === 'ring') {
    const n = Math.ceil(r * 8), seen = new Set();
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, x = Math.floor(at.x + Math.sin(a) * r), z = Math.floor(at.z + Math.cos(a) * r); if (!seen.has(x * 4096 + z)) { seen.add(x * 4096 + z); column(x, z, h); } }
  }
  return [...out.values()].sort((p, q) => p[1] - q[1]);
}

// Set cells, journaling what was there; persist: written into the world's edits (saved with the game).
// Each touched chunk's heights are worked out once. Returns the cells' blocks before, for debris.
export function applyCells(world, cells, journal = null, persist = false) {
  const touched = new Set(), before = [];
  for (const [x, y, z, b] of cells) {
    if (!inWorld(world, x, y, z)) continue;
    const c = world.getChunk(x >> 5, z >> 5), i = idx(x & 31, y, z & 31), was = c.data[i];
    if (was === b) continue;
    c.data[i] = b;
    if (journal) journal.push([x, y, z, was]);
    if (persist) world.edits.set(x + z * world.X + y * world.X * world.Z, b);
    before.push(was);
    touched.add(c); world.markDirty(x, z);
  }
  for (const c of touched) { c.version++; computeTop(c); }
  return before;
}
// Undo a journal, last change first.
export function undoCells(world, journal) {
  const touched = new Set();
  for (let j = journal.length - 1; j >= 0; j--) {
    const [x, y, z, b] = journal[j], c = world.getChunk(x >> 5, z >> 5);
    c.data[idx(x & 31, y, z & 31)] = b; touched.add(c); world.markDirty(x, z);
  }
  for (const c of touched) { c.version++; computeTop(c); }
  journal.length = 0;
}
// A block's colour, for the chips a blast throws up.
export function blockColor(b) { const c = BLOCKS[b]?.color; return c ? parseInt(c.slice(1), 16) : 0x7a6a58; }
