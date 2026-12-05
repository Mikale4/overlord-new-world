// What every walkable foreign city after Arwintar and Re-Estize shares (world/holycity.js and the rest): a map of
// its own size, chunked like the borderlands (world/world.js), the ground from the city's own height and surface,
// woods toward the edges, and the city's plan painted on top. The city gives the rest: its plan, districts, the way
// out and its picture for the Map tab.
import { B } from '../data/blocks.js';
import { WORLD, BIOME } from './geo.js';
import { Painter } from './structures.js';
import { idx, computeTop, tree, quarters, PART_GROUND } from './gen.js';
import { smoothstep, hash2 } from '../core/math.js';

const { CS, H } = WORLD;

// o: { region, X, Z, plan, height(x, z), top(x, z, h) -> the surface block, wild(x, z) -> grass and flowers may grow,
//      treeSpot(x, z), inside(x, z) -> in the city (crimes there are the city's), district(x, z), exit(x, z),
//      exitLabel, image(plan), seed, under(x, z, y, h) -> the block below the surface (default dirt over stone) }
export class MapCity {
  constructor(o) {
    this.o = o;
    this.flags = o.flags || {};
    this.X = o.X; this.Z = o.Z; this.region = o.region;
    this.plan = o.plan;
    this.byChunk = new Map();
    this.byId = new Map();
    for (const s of this.plan) {
      this.byId.set(s.id, s);
      for (const [cx, cz] of this.span(s.bbox)) { const k = cx + cz * 64; let a = this.byChunk.get(k); if (!a) this.byChunk.set(k, (a = [])); a.push(s); }
    }
  }
  span(bb) {
    const out = [], [x0, , z0, x1, , z1] = bb;
    for (let cx = Math.max(0, x0 >> 5); cx <= Math.min((this.X - 1) >> 5, x1 >> 5); cx++) for (let cz = Math.max(0, z0 >> 5); cz <= Math.min((this.Z - 1) >> 5, z1 >> 5); cz++) out.push([cx, cz]);
    return out;
  }
  chunksOf(id) { const s = this.byId.get(id); return s ? this.span(s.bbox) : []; }
  placeAt(x, z) { return this.o.inside(x, z) ? this.region : null; }
  regionName(x, z) { return this.o.district(x, z); }
  get margin() { return 8; }
  exitAt(x, z) { return this.o.exit(x, z); }
  get exitLabel() { return this.o.exitLabel; }
  heightAt(x, z) { return this.o.height(x, z); }
  mapImage() { return this.o.image(this.plan); }
  flagged() { return []; }

  generate(cx, cz) {
    const o = this.o, data = new Uint8Array(CS * CS * H), biome = new Uint8Array(CS * CS), heights = new Int16Array(CS * CS), part = new Uint16Array(CS * CS);
    const x0 = cx * CS, z0 = cz * CS;
    for (let lz = 0; lz < CS; lz++) for (let lx = 0; lx < CS; lx++) {
      const x = x0 + lx, z = z0 + lz, hf = o.height(x, z), h = Math.max(1, Math.min(H - 2, Math.floor(hf)));
      heights[lz * CS + lx] = h;
      biome[lz * CS + lx] = o.inside(x, z) ? BIOME.TOWN : BIOME.PLAINS;
      const top = o.top(x, z, h);
      for (let y = 0; y <= h; y++) data[idx(lx, y, lz)] = y === h ? top : o.under ? o.under(x, z, y, h) : y >= h - 3 ? B.DIRT : B.STONE;
      // the low top of the ground where the land stands between whole blocks (world/gen.js), on natural ground only
      const q = PART_GROUND[top] && h === Math.floor(hf) && h + 3 < H ? quarters(hf, h) : 0;
      if (q) { data[idx(lx, h + 1, lz)] = top; part[lz * CS + lx] = ((h + 1) << 2) | q; }
      const gy = h + 1 + (q ? 1 : 0);
      if (top === B.GRASS && o.wild(x, z) && gy < H) {
        const r = hash2(x, z, 77 + (o.seed || 0));
        const plant = r < 0.13 ? B.TALLGRASS : r < 0.15 ? B.FLOWER_YELLOW : r < 0.165 ? B.FLOWER_RED : r > 0.998 ? B.BUSH : r > 0.9965 ? B.ROCKS : 0;
        if (plant) data[idx(lx, gy, lz)] = plant;
      }
    }
    const chunk = { cx, cz, data, biome, heights, part, top: new Int16Array(CS * CS), version: 0 };
    const p = new Painter(chunk);
    if (o.treeSpot) this.trees(p, x0, z0);
    const list = this.byChunk.get(cx + cz * 64);
    if (list) for (const s of list) s.paint(p, this.flags);
    computeTop(chunk);
    return chunk;
  }
  // woods thicken toward the edges of the map (the city says where nothing may grow)
  trees(p, x0, z0) {
    const o = this.o, G = 5, M = 7, sd = o.seed || 0;
    for (let gx = Math.floor((x0 - M) / G); gx <= Math.floor((x0 + CS + M) / G); gx++)
      for (let gz = Math.floor((z0 - M) / G); gz <= Math.floor((z0 + CS + M) / G); gz++) {
        const tx = gx * G + Math.floor(hash2(gx, gz, 7101 + sd) * G), tz = gz * G + Math.floor(hash2(gx, gz, 7102 + sd) * G);
        if (!o.treeSpot(tx, tz)) continue;
        const e = Math.min(tx, tz, this.X - 1 - tx, this.Z - 1 - tz);
        if (hash2(gx, gz, 7103 + sd) >= 0.06 + smoothstep(46, 12, e) * 0.6) continue;
        const k = hash2(gx, gz, 7104 + sd), kind = o.treeKind ? o.treeKind(k, e) : k < 0.25 ? 'birch' : k < 0.4 && e < 30 ? 'bigoak' : k < 0.5 && e < 20 ? 'pine' : 'oak';
        tree(p, tx, Math.floor(o.height(tx, tz)) + 1, tz, kind, hash2(gx, gz, 7105 + sd));
      }
  }
}

// Helpers the cities share.
export const rect = (x0, z0, x1, z1) => ({ x0, z0, x1, z1 });
export const inRect = (r, x, z, m = 0) => x >= r.x0 - m && x <= r.x1 + m && z >= r.z0 - m && z <= r.z1 + m;
export function rectDist(r, x, z) { return Math.max(r.x0 - x, x - r.x1, r.z0 - z, z - r.z1, 0); }
// Building sites on a grid (cells of `step`, lots of `size`), kept where `ok(lot)` says; each lot { x0, z0, x1, z1, cx, cz }.
export function lotGrid(x0, z0, x1, z1, step, size, ok) {
  const out = [];
  for (let x = x0; x + size <= x1; x += step) for (let z = z0; z + size <= z1; z += step) {
    const l = { x0: x, z0: z, x1: x + size - 1, z1: z + size - 1, cx: x + Math.floor(size / 2), cz: z + Math.floor(size / 2) };
    if (ok(l)) out.push(l);
  }
  return out;
}
// Signposts: a post and a sign at each, and what it says when read.
export function signs(out, id, list, base, X, Z) {
  out.push({
    id, bbox: [0, base, 0, X - 1, base + 3, Z - 1],
    paint(p) { for (const s of list) { if (s.x < p.x0 || s.x > p.x1 || s.z < p.z0 || s.z > p.z1) continue; p.set(s.x, base + 1, s.z, B.LOG); p.set(s.x, base + 2, s.z, B.SIGN); } },
  });
  for (const s of list) out.interact.set(`${s.x},${base + 2},${s.z}`, { type: 'sign', text: s.text, label: s.label });
}
// A 4-stall market round a point: the stalls, their awnings and wares, and the anchors for keepers and customers.
const WARES = [[B.SHELF, B.CRATE, B.SHELF], [B.BARREL, B.SHELF, B.BARREL], [B.CRATE, B.RACK, B.CRATE], [B.SACKS, B.POTS, B.BARREL]];
export function marketStalls(cx, cz, off = 8) {
  return [[-off, -off, 0], [off, -off, 1], [-off, off, 2], [off, off, 3]].map(([dx, dz, kind]) => ({ x: cx + dx, z: cz + dz, kind, dir: dz < 0 ? 1 : -1 }));
}
export function paintStalls(p, stalls, y, cloth = [B.WOOL_WHITE, B.WOOL_BLUE]) {
  for (const s of stalls) {
    const fz = s.z + s.dir, bz = s.z - s.dir;
    for (const dx of [-2, 2]) for (const zz of [fz, bz]) for (let k = 1; k <= 3; k++) p.set(s.x + dx, y + k, zz, B.LOG);
    for (let dx = -2; dx <= 2; dx++) for (let zz = Math.min(fz, bz) - 1; zz <= Math.max(fz, bz) + 1; zz++) p.set(s.x + dx, y + 4, zz, (dx + 2) % 2 ? cloth[0] : cloth[1]);
    for (let dx = -1; dx <= 1; dx++) { p.set(s.x + dx, y + 1, fz, B.TABLE); p.set(s.x + dx, y + 1, bz, WARES[s.kind][dx + 1]); }
    p.set(s.x + (s.kind % 2 ? -1 : 1), y + 3, s.z, B.LANTERN);
  }
}
export function stallMeta(stalls, y) { return stalls.map((s) => ({ work: { x: s.x, y: y + 1, z: s.z }, customer: { x: s.x, y: y + 1, z: s.z + 2 * s.dir } })); }
