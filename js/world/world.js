// Chunked voxel store with lazy generation, player edits and spatial queries. The borderlands use the default
// generator (gen.js); a foreign city you can walk (world/arwintar.js) passes its own, with its own size.
import { B, BLOCKS } from '../data/blocks.js';
import { WORLD } from './geo.js';
import { Generator, idx, computeTop, fillOf } from './gen.js';

const { CS, H, X, Z } = WORLD;
// A tree's wood and the leaves it bears (gen.js tree): oaks and pines bear green leaves on plain logs, birches their
// own, and a dead tree none.
const WOOD = new Set([B.LOG, B.BIRCH_LOG, B.DEAD_WOOD]);
const LEAVES_OF = { [B.LOG]: [B.LEAVES, B.PINE_LEAVES], [B.BIRCH_LOG]: [B.BIRCH_LEAVES], [B.DEAD_WOOD]: [] };
const TREE_MAX = 120; // more wood than the biggest tree (a giant oak, about 80 blocks): a building's timbers

export class World {
  constructor(flags, gen = null) {
    this.gen = gen || new Generator(flags);
    this.X = this.gen.X || X; this.Z = this.gen.Z || Z;
    this.plan = this.gen.plan;
    this.chunks = new Map();
    this.edits = new Map(); // global index -> block
    this.dirty = new Set(); // chunk keys needing a remesh
    this.onChunkChanged = null;
    // trees cut before chopping felled the whole tree: where wood was taken, to clear what was left hanging (settleFelled)
    this.felled = new Map(); this.settled = new Set();
  }
  set flags(f) { this.gen.flags = f; }
  static key(cx, cz) { return cx + cz * 64; }
  hasChunk(cx, cz) { return this.chunks.has(cx + cz * 64); }
  getChunk(cx, cz) {
    const k = cx + cz * 64;
    let c = this.chunks.get(k);
    if (!c) {
      c = this.gen.generate(cx, cz);
      this.applyEdits(c);
      this.chunks.set(k, c);
    }
    return c;
  }
  applyEdits(c) {
    if (!this.edits.size) return;
    const x0 = c.cx * CS, z0 = c.cz * CS;
    let any = false;
    for (const [gi, b] of this.edits) {
      const x = gi % this.X, z = Math.floor(gi / this.X) % this.Z, y = Math.floor(gi / (this.X * this.Z));
      if (x >= x0 && x < x0 + CS && z >= z0 && z < z0 + CS) {
        const i = idx(x - x0, y, z - z0);
        if (!b && WOOD.has(c.data[i]) && !this.settled.has(gi)) this.felled.set(gi, [x, y, z, c.data[i]]);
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
  // to the trunk of any tree still standing (where crowns meet, each keeps its own). Returns how many fell.
  dropLeaves(tree, wood) {
    const kinds = LEAVES_OF[wood];
    if (!kinds?.length || !tree.length) return 0;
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
      if (near(others, x, y, z, dt + 1) > dt) drop.push([x, y, z]);
    }
    if (drop.length) this.setMany(drop, 0);
    return drop.length;
  }
  // Chop the tree whose wood is at (x, y, z): all of it from there up comes down (a stump below stays), and the leaves
  // it bore with it. What is not a tree (a building's posts, too much timber, wood with no leaves on it) loses only the
  // column struck, as before. Returns the blocks of wood taken.
  fellTree(x, y, z) {
    const wood = this.getBlock(x, y, z);
    if (!WOOD.has(wood)) return 0;
    const tree = this.woodFrom([[x, y, z]], wood, x, y, z);
    if (!tree || (wood !== B.DEAD_WOOD && !this.leafy(tree, LEAVES_OF[wood]))) {
      let n = 0;
      for (let dy = 0; dy < 6 && this.getBlock(x, y + dy, z) === wood; dy++) { this.setBlock(x, y + dy, z, 0); n++; }
      return n;
    }
    const cut = tree.filter(([, b]) => b >= y);
    this.dropLeaves(tree, wood);
    this.setMany(cut, 0);
    return cut.length;
  }
  // Trees cut before a chop felled the whole tree took only six blocks of trunk: the crown, and the top of a tall
  // trunk, were left in the air. Where wood was taken (applyEdits notes it as each chunk loads), whatever of that tree
  // no longer stands on anything comes down, with its leaves. A tree with a column of its trunk still standing (one of
  // a giant oak's four) is left as it is. Does at most `max` trees a call.
  settleFelled(max = 2) {
    let done = 0;
    for (const [gi, [x, y, z, wood]] of this.felled) {
      if (done >= max) break;
      this.felled.delete(gi);
      if (this.settled.has(gi)) continue;
      // the rest of what was cut from that tree: the spots beside it, so a tree is settled once
      const cut = [[x, y, z]];
      this.settled.add(gi);
      for (const [g2, s] of this.felled) if (s[3] === wood && Math.abs(s[0] - x) <= 3 && Math.abs(s[2] - z) <= 3 && Math.abs(s[1] - y) <= 26) { cut.push(s); this.settled.add(g2); this.felled.delete(g2); }
      done++;
      let lo = Infinity; for (const s of cut) lo = Math.min(lo, s[1]);
      const seeds = [];
      for (const [cx, , cz] of cut) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (let yy = lo; yy <= lo + 24; yy++) if (this.getBlock(cx + dx, yy, cz + dz) === wood) seeds.push([cx + dx, yy, cz + dz]);
      const rest = this.woodFrom(seeds, wood, x, lo, z);
      if (!rest) continue; // a building's timbers
      const stands = rest.some(([a, b, c]) => { const u = this.getBlock(a, b - 1, c); return u !== wood && BLOCKS[u]?.solid && !LEAVES_OF[B.LOG].includes(u) && u !== B.BIRCH_LEAVES; });
      if (stands) continue;
      const tree = [...rest, ...cut.map(([a, b, c]) => [a, b, c])];
      if (wood !== B.DEAD_WOOD && !this.leafy(tree, LEAVES_OF[wood])) continue;
      this.dropLeaves(tree, wood);
      if (rest.length) this.setMany(rest, 0);
    }
    return done;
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
    return c && c.part ? fillOf(c, x & 31, y, z & 31) : 1;
  }
  // Where the feet of someone standing in cell y (from surfaceY) really are: lower than y over a low top of ground.
  floorY(x, y, z) { x = Math.floor(x); z = Math.floor(z); return y - 1 + this.fill(x, y - 1, z); }
  isWater(x, y, z) { return this.getBlock(x, y, z) === B.WATER; }
  // A cell an entity can stand in: solid below, two free cells.
  standable(x, y, z) {
    return this.isSolid(x, y - 1, z) && !this.isSolid(x, y, z) && !this.isSolid(x, y + 1, z);
  }
  // Highest standable cell at (x,z), or the nearest one to `near` within a vertical window.
  surfaceY(x, z, near = null, up = 4, down = 10) {
    x = Math.floor(x); z = Math.floor(z);
    if (near == null) {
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
  serializeEdits() { return Array.from(this.edits.entries()); }
  loadEdits(arr) {
    this.edits = new Map(arr || []);
    this.chunks.clear();
  }
}
