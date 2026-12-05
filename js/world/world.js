// Chunked voxel store with lazy generation, player edits and spatial queries. The borderlands use the default
// generator (gen.js); a foreign city you can walk (world/arwintar.js) passes its own, with its own size.
import { B, BLOCKS } from '../data/blocks.js';
import { WORLD } from './geo.js';
import { Generator, idx, computeTop, fillOf } from './gen.js';

const { CS, H, X, Z } = WORLD;

export class World {
  constructor(flags, gen = null) {
    this.gen = gen || new Generator(flags);
    this.X = this.gen.X || X; this.Z = this.gen.Z || Z;
    this.plan = this.gen.plan;
    this.chunks = new Map();
    this.edits = new Map(); // global index -> block
    this.dirty = new Set(); // chunk keys needing a remesh
    this.onChunkChanged = null;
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
      if (x >= x0 && x < x0 + CS && z >= z0 && z < z0 + CS) { c.data[idx(x - x0, y, z - z0)] = b; any = true; }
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
