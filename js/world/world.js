// Chunked voxel store with lazy generation, player edits and spatial queries. The borderlands use the default
// generator (gen.js); a foreign city you can walk (world/arwintar.js) passes its own, with its own size.
import { B, BLOCKS } from '../data/blocks.js';
import { WORLD } from './geo.js';
import { Generator, idx, computeTop, fillOf } from './gen.js';
import { STAIR } from './stairs.js';
import { landChests } from '../data/landchests.js';

const { CS, H, X, Z } = WORLD;
// A tree's wood and the leaves it bears (gen.js tree): oaks and pines bear green leaves on plain logs, birches their
// own, and a dead tree none.
const WOOD = new Set([B.LOG, B.BIRCH_LOG, B.DEAD_WOOD]);
const LEAVES_OF = { [B.LOG]: [B.LEAVES, B.PINE_LEAVES], [B.BIRCH_LOG]: [B.BIRCH_LEAVES], [B.DEAD_WOOD]: [] };
const TREE = new Set([...WOOD, B.LEAVES, B.PINE_LEAVES, B.BIRCH_LEAVES]); // what someone put on a tree would stand on
const GROW_BACK = 3600; // a felled tree stands again an hour (game time) after it came down
const TREE_MAX = 120; // more wood than the biggest tree (a giant oak, about 80 blocks): a building's timbers

export class World {
  constructor(flags, gen = null) {
    this.gen = gen || new Generator(flags);
    this.X = this.gen.X || X; this.Z = this.gen.Z || Z;
    this.plan = this.gen.plan;
    // the chests left about in a land beyond the borderlands (data/landchests.js): set down as its chunks are made
    this.landChests = landChests(this.gen);
    for (const c of this.landChests) this.plan.interact.set(`${c.x},${c.y},${c.z}`, { type: 'chest', owner: 'none', loot: 'tc_' + c.id, label: c.label });
    this.chunks = new Map();
    this.edits = new Map(); // global index -> block
    this.dirty = new Set(); // chunk keys needing a remesh
    this.onChunkChanged = null;
    // Trees felled and growing back (growBack): { t: when it came down (game seconds), cells: [index, block, ...] },
    // and their cells, which stay cut until then. Saved with the edits (serializeEdits).
    this.regrow = []; this.growing = new Set();
  }
  set flags(f) { this.gen.flags = f; }
  static key(cx, cz) { return cx + cz * 64; }
  hasChunk(cx, cz) { return this.chunks.has(cx + cz * 64); }
  getChunk(cx, cz) {
    const k = cx + cz * 64;
    let c = this.chunks.get(k);
    if (!c) {
      c = this.gen.generate(cx, cz);
      this.setChests(c);
      this.applyEdits(c);
      this.chunks.set(k, c);
    }
    return c;
  }
  setChests(c) {
    let any = false;
    for (const q of this.landChests) if (q.x >> 5 === c.cx && q.z >> 5 === c.cz) { c.data[idx(q.x & 31, q.y, q.z & 31)] = B.CHEST; any = true; }
    if (any) computeTop(c);
  }
  applyEdits(c) {
    if (!this.edits.size) return;
    const x0 = c.cx * CS, z0 = c.cz * CS;
    let any = false;
    for (const [gi, b] of this.edits) {
      const x = gi % this.X, z = Math.floor(gi / this.X) % this.Z, y = Math.floor(gi / (this.X * this.Z));
      if (x >= x0 && x < x0 + CS && z >= z0 && z < z0 + CS) {
        const i = idx(x - x0, y, z - z0);
        // a tree cut down before trees grew back (or a regrowing one's record lost) is standing again
        if (!b && TREE.has(c.data[i]) && !this.growing.has(gi)) { this.edits.delete(gi); continue; }
        c.data[i] = b; any = true;
      }
    }
    if (any) computeTop(c);
  }
  getBlock(x, y, z) {
    if (y < 0) return B.STONE;
    if (y >= H || x < 0 || z < 0 || x >= this.X || z >= this.Z) return 0;
    const c = this.getChunk(x >> 5, z >> 5);
    return c.data[idx(x & 31, y, z & 31)];
  }
  // Fast read that never generates: returns -1 when the chunk is absent.
  peek(x, y, z) {
    if (y < 0) return B.STONE;
    if (y >= H || x < 0 || z < 0 || x >= this.X || z >= this.Z) return 0;
    const c = this.chunks.get((x >> 5) + (z >> 5) * 64);
    return c ? c.data[idx(x & 31, y, z & 31)] : -1;
  }
  setBlock(x, y, z, b, record = true) {
    if (y < 0 || y >= H || x < 0 || z < 0 || x >= this.X || z >= this.Z) return;
    const c = this.getChunk(x >> 5, z >> 5);
    c.data[idx(x & 31, y, z & 31)] = b;
    c.version++;
    if (record) this.edits.set(x + z * this.X + y * this.X * this.Z, b);
    computeTop(c);
    this.markDirty(x, z);
  }
  // Set many blocks at once, working out each touched chunk's heights once (a felled tree's hundreds of leaves).
  setMany(cells, b) {
    const touched = new Set();
    for (const [x, y, z] of cells) {
      if (y < 0 || y >= H || x < 0 || z < 0 || x >= this.X || z >= this.Z) continue;
      const c = this.getChunk(x >> 5, z >> 5);
      c.data[idx(x & 31, y, z & 31)] = b;
      this.edits.set(x + z * this.X + y * this.X * this.Z, b);
      touched.add(c);
      this.markDirty(x, z);
    }
    for (const c of touched) { c.version++; computeTop(c); }
  }
  // ------------------------------------------------------------ felling trees
  // The wood of one tree: every block of its kind joined to the seeds, corner to corner, within 3 cells of the trunk
  // (a giant oak's roots, a dead tree's branches) and 26 above. null when there is more than any tree has: a building.
  woodFrom(seeds, wood, ox, oy, oz) {
    const key = (x, y, z) => x + z * this.X + y * this.X * this.Z;
    const seen = new Set(), out = [], q = [];
    for (const [x, y, z] of seeds) if (this.getBlock(x, y, z) === wood && !seen.has(key(x, y, z))) { seen.add(key(x, y, z)); q.push([x, y, z]); }
    while (q.length) {
      const [x, y, z] = q.pop();
      out.push([x, y, z]);
      if (out.length > TREE_MAX) return null;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        const nx = x + dx, ny = y + dy, nz = z + dz;
        if (Math.abs(nx - ox) > 3 || Math.abs(nz - oz) > 3 || ny < oy - 2 || ny > oy + 26) continue;
        const k = key(nx, ny, nz);
        if (seen.has(k) || this.getBlock(nx, ny, nz) !== wood) continue;
        seen.add(k); q.push([nx, ny, nz]);
      }
    }
    return out;
  }
  // whether any of these cells has a leaf of the given kinds beside it (corner to corner)
  leafy(cells, kinds) {
    for (const [x, y, z] of cells) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if (kinds.includes(this.getBlock(x + dx, y + dy, z + dz))) return true;
    return false;
  }
  // The leaves a tree bore, once it is down: every leaf of its kind within 9 cells of its wood that is nearer to it than
  // to the trunk of any tree still standing (where crowns meet, each keeps its own). Returns the cells that fell.
  dropLeaves(tree, wood) {
    const kinds = LEAVES_OF[wood];
    if (!kinds?.length || !tree.length) return [];
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const [x, y, z] of tree) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const mine = new Set(tree.map(([x, y, z]) => x + z * this.X + y * this.X * this.Z));
    // the trunks around that could hold some of these leaves
    const others = [];
    for (let x = x0 - 16; x <= x1 + 16; x++) for (let z = z0 - 16; z <= z1 + 16; z++) for (let y = Math.max(0, y0 - 4); y <= Math.min(H - 1, y1 + 10); y++) {
      if (this.getBlock(x, y, z) === wood && !mine.has(x + z * this.X + y * this.X * this.Z)) others.push([x, y, z]);
    }
    const near = (list, x, y, z, lim) => { let best = lim; for (const [a, b, c] of list) { const d = (a - x) ** 2 + (b - y) ** 2 + (c - z) ** 2; if (d < best) best = d; } return best; };
    const drop = [];
    for (let x = x0 - 8; x <= x1 + 8; x++) for (let z = z0 - 8; z <= z1 + 8; z++) for (let y = Math.max(0, y0 - 1); y <= Math.min(H - 1, y1 + 8); y++) {
      if (!kinds.includes(this.getBlock(x, y, z))) continue;
      const dt = near(tree, x, y, z, 82);
      if (dt > 81) continue;
      if (near(others, x, y, z, dt + 1) > dt) drop.push([x, y, z, this.getBlock(x, y, z)]);
    }
    if (drop.length) this.setMany(drop, 0);
    return drop;
  }
  // Chop the tree whose wood is at (x, y, z): all of it from there up comes down (a stump below stays), and the leaves
  // it bore with it. What is not a tree (a building's posts, too much timber, wood with no leaves on it) loses only the
  // column struck, as before. Returns the blocks of wood taken. With t (game seconds), what was cut grows back an hour
  // after t (growBack).
  fellTree(x, y, z, t = null) {
    const wood = this.getBlock(x, y, z);
    if (!WOOD.has(wood)) return 0;
    const tree = this.woodFrom([[x, y, z]], wood, x, y, z);
    let cut, leaves = [];
    if (!tree || (wood !== B.DEAD_WOOD && !this.leafy(tree, LEAVES_OF[wood]))) {
      cut = [];
      for (let dy = 0; dy < 6 && this.getBlock(x, y + dy, z) === wood; dy++) cut.push([x, y + dy, z]);
    } else {
      cut = tree.filter(([, b]) => b >= y);
      leaves = this.dropLeaves(tree, wood);
    }
    if (t != null && cut.length) {
      // what grows back: the wood, and each leaf as it was
      const cells = [];
      for (const [a, b, c] of cut) cells.push(a + c * this.X + b * this.X * this.Z, wood);
      for (const [a, b, c, k] of leaves) cells.push(a + c * this.X + b * this.X * this.Z, k);
      this.regrow.push({ t, cells });
      for (let i = 0; i < cells.length; i += 2) this.growing.add(cells[i]);
    }
    this.setMany(cut, 0);
    return cut.length;
  }
  // A felled tree grows back an hour (game time) after it came down, unless someone stands where it would grow
  // (busy(index) is true there): then as soon as they step away. Each block comes back as it was. Returns how many
  // trees grew back.
  growBack(now, busy = null) {
    let n = 0;
    this.regrow = this.regrow.filter((r) => {
      if (now - r.t < GROW_BACK) return true;
      if (busy) for (let i = 0; i < r.cells.length; i += 2) if (busy(r.cells[i])) return true;
      const touched = new Set();
      for (let i = 0; i < r.cells.length; i += 2) {
        const gi = r.cells[i];
        this.growing.delete(gi);
        if (this.edits.get(gi) !== 0) continue; // something else is there now
        this.edits.delete(gi);
        const x = gi % this.X, z = Math.floor(gi / this.X) % this.Z, y = Math.floor(gi / (this.X * this.Z));
        const c = this.chunks.get((x >> 5) + (z >> 5) * 64);
        if (!c) continue; // not loaded: its ground makes it again when it loads
        c.data[idx(x & 31, y, z & 31)] = r.cells[i + 1];
        touched.add(c); this.markDirty(x, z);
      }
      for (const c of touched) { c.version++; computeTop(c); }
      n++;
      return false;
    });
    return n;
  }
  markDirty(x, z) {
    const cx = x >> 5, cz = z >> 5;
    this.dirty.add(cx + cz * 64);
    const lx = x & 31, lz = z & 31;
    if (lx < 8) this.dirty.add(cx - 1 + cz * 64);
    if (lx > 23) this.dirty.add(cx + 1 + cz * 64);
    if (lz < 8) this.dirty.add(cx + (cz - 1) * 64);
    if (lz > 23) this.dirty.add(cx + (cz + 1) * 64);
  }
  // Regenerate the chunks a structure touches (called when a world flag changes).
  regenerateStructure(id) {
    for (const [cx, cz] of this.gen.chunksOf(id)) {
      const k = cx + cz * 64;
      if (this.chunks.has(k)) {
        this.chunks.delete(k);
        this.getChunk(cx, cz);
        for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) this.dirty.add(cx + dx + (cz + dz) * 64);
      }
    }
  }
  unloadFar(px, pz, radius) {
    for (const [k, c] of this.chunks) {
      const dx = c.cx * CS + 16 - px, dz = c.cz * CS + 16 - pz;
      if (Math.abs(dx) > radius || Math.abs(dz) > radius) this.chunks.delete(k);
    }
  }
  isSolid(x, y, z) { const b = this.getBlock(x, y, z); return BLOCKS[b].solid; }
  // How high the block at (x, y, z) stands: 1, or a quarter to three quarters for a low top of ground (gen.js).
  fill(x, y, z) {
    if (y < 0 || y >= H || x < 0 || z < 0 || x >= this.X || z >= this.Z) return 1;
    const c = this.chunks.get((x >> 5) + (z >> 5) * 64);
    if (c && STAIR[this.getBlock(x, y, z)] >= 0) return 0.58; // (the middle of a stair: world/stairs.js)
    return c && c.part ? fillOf(c, x & 31, y, z & 31) : 1;
  }
  // Where the feet of someone standing in cell y (from surfaceY) really are: lower than y over a low top of ground.
  floorY(x, y, z) { x = Math.floor(x); z = Math.floor(z); return y - 1 + this.fill(x, y - 1, z); }
  isWater(x, y, z) { return this.getBlock(x, y, z) === B.WATER; }
  // A cell an entity can stand in: solid below, two free cells.
  standable(x, y, z) {
    return this.isSolid(x, y - 1, z) && !this.isSolid(x, y, z) && !this.isSolid(x, y + 1, z);
  }
  // Where someone on foot would stand at (x, z): on the ground beneath a tree's crown, not on top of its leaves.
  // null where there is no ground to stand on in that column (a tree's trunk, water, a roof with no room above).
  groundY(x, z) {
    x = Math.floor(x); z = Math.floor(z);
    const c = this.getChunk(x >> 5, z >> 5);
    let y = c.top[(z & 31) * CS + (x & 31)], b;
    // down through leaves, wood, the air between and the tall grass and flowers on the ground (but not into water)
    while (y > 0 && (TREE.has(b = this.getBlock(x, y, z)) || (!BLOCKS[b].solid && !BLOCKS[b].liquid))) y--;
    return this.standable(x, y + 1, z) ? y + 1 : null;
  }
  // The nearest column to (x, z), within r, with ground to stand on (groundY): { x, y, z }, or null.
  groundNear(x, z, r = 2) {
    x = Math.floor(x); z = Math.floor(z);
    for (let d = 0; d <= r; d++) for (let dx = -d; dx <= d; dx++) for (let dz = -d; dz <= d; dz++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== d) continue;
      const y = this.groundY(x + dx, z + dz);
      if (y != null) return { x: x + dx, y, z: z + dz };
    }
    return null;
  }
  // Highest standable cell at (x,z) (under a tree, the ground below its crown), or the nearest one to `near` within
  // a vertical window.
  surfaceY(x, z, near = null, up = 4, down = 10) {
    x = Math.floor(x); z = Math.floor(z);
    if (near == null) {
      const g = this.groundY(x, z);
      if (g != null) return g;
      const c = this.getChunk(x >> 5, z >> 5);
      let y = c.top[(z & 31) * CS + (x & 31)] + 1;
      while (y < H - 2 && !this.standable(x, y, z)) y++;
      return y;
    }
    const n = Math.floor(near);
    for (let dy = 0; dy <= Math.max(up, down); dy++) {
      if (dy <= up && this.standable(x, n + dy, z)) return n + dy;
      if (dy && dy <= down && this.standable(x, n - dy, z)) return n - dy;
    }
    return null;
  }
  topY(x, z) {
    const c = this.getChunk(x >> 5, z >> 5);
    return c.top[(z & 31) * CS + (x & 31)];
  }
  // Voxel DDA raycast. Returns {x,y,z,nx,ny,nz,b,dist} of the first block for which test(b) is true.
  raycast(ox, oy, oz, dx, dy, dz, maxDist, test = (b) => BLOCKS[b].solid) {
    let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
    const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    const tdx = Math.abs(1 / (dx || 1e-9)), tdy = Math.abs(1 / (dy || 1e-9)), tdz = Math.abs(1 / (dz || 1e-9));
    let tx = (dx > 0 ? x + 1 - ox : ox - x) * tdx, ty = (dy > 0 ? y + 1 - oy : oy - y) * tdy, tz = (dz > 0 ? z + 1 - oz : oz - z) * tdz;
    let nx = 0, ny = 0, nz = 0, t = 0;
    while (t <= maxDist) {
      const b = this.getBlock(x, y, z);
      if (b && test(b, x, y, z)) return { x, y, z, nx, ny, nz, b, dist: t };
      if (tx < ty && tx < tz) { x += sx; t = tx; tx += tdx; nx = -sx; ny = 0; nz = 0; }
      else if (ty < tz) { y += sy; t = ty; ty += tdy; nx = 0; ny = -sy; nz = 0; }
      else { z += sz; t = tz; tz += tdz; nx = 0; ny = 0; nz = -sz; }
    }
    return null;
  }
  // The edits, and the trees growing back after them (one last entry, ['regrow', [...]], when there are any).
  serializeEdits() {
    const out = Array.from(this.edits.entries());
    if (this.regrow.length) out.push(['regrow', this.regrow.map((r) => ({ t: r.t, cells: r.cells.slice() }))]);
    return out;
  }
  loadEdits(arr) {
    const list = arr || [], last = list[list.length - 1];
    const grow = last?.[0] === 'regrow' ? last[1] : [];
    this.edits = new Map(last?.[0] === 'regrow' ? list.slice(0, -1) : list);
    this.regrow = grow.map((r) => ({ t: r.t, cells: r.cells.slice() }));
    this.growing = new Set();
    for (const r of this.regrow) for (let i = 0; i < r.cells.length; i += 2) this.growing.add(r.cells[i]);
    this.chunks.clear();
  }
}
