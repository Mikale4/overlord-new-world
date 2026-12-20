// Chunk generator: terrain columns, vegetation, ores, then structures stamped on top.
import { B, BLOCKS } from '../data/blocks.js';
import { WORLD, SEED, heightAt, biomeAt, BIOME, roadInfo, forestMask, settlementAt } from './geo.js';
import { buildPlan, Painter } from './structures.js';
import { hash2, hash3 } from '../core/math.js';
import { RELIC_SITES } from '../data/legends.js';
import { KEEPER_SITES } from '../data/bosses.js';

const { CS, H, SEA } = WORLD;
export const idx = (lx, y, lz) => (y * CS + lz) * CS + lx;

// Quarter-metre ground. The land's true height runs smoothly between whole blocks; where it stands a quarter, a half
// or three quarters above the last whole block, a block of the surface's own stuff (grass, sand, snow, a road's
// gravel) sits on top only that high. chunk.part holds it per column: (y << 2) | quarters, 0 for none. It stays
// that low only while nothing solid stands on it: a tree, a wall or a floor laid over it makes it a whole block
// again (anything not solid, like grass or a bush, sits down on it instead).
export const PART_GROUND = new Uint8Array(256), PART_UNDER = new Uint8Array(256);
for (const k of ['GRASS', 'DIRT', 'SAND', 'SNOW', 'STONE', 'GRAVEL', 'PATH', 'ASH', 'MUD']) PART_GROUND[B[k]] = 1;
for (const b of BLOCKS) if (b && !b.solid && !b.liquid) PART_UNDER[b.id] = 1;
PART_UNDER[0] = 1;
export const quarters = (hf, h) => Math.min(3, Math.floor((hf - h) * 4 + 1e-6));
// How high the block at (lx, y, lz) of a chunk stands (1, or 0.25 to 0.75 for a low top of ground).
export function fillOf(chunk, lx, y, lz) {
  const pt = chunk.part ? chunk.part[lz * CS + lx] : 0;
  if (!pt || pt >> 2 !== y) return 1;
  const d = chunk.data;
  if (!PART_GROUND[d[idx(lx, y, lz)]] || (y + 1 < H && !PART_UNDER[d[idx(lx, y + 1, lz)]])) return 1;
  return (pt & 3) / 4;
}

export class Generator {
  constructor(flags = {}) {
    this.flags = flags;
    this.plan = buildPlan();
    this.byChunk = new Map();
    this.byId = new Map();
    for (const s of this.plan) {
      this.byId.set(s.id, s);
      if (s.id === 'signs') { // only index the chunks that hold a sign
        for (const sg of s.small) this.addIndex(s, sg.x >> 5, sg.z >> 5);
        continue;
      }
      const [x0, , z0, x1, , z1] = s.bbox;
      for (let cx = Math.max(0, x0 >> 5); cx <= Math.min((WORLD.X - 1) >> 5, x1 >> 5); cx++)
        for (let cz = Math.max(0, z0 >> 5); cz <= Math.min((WORLD.Z - 1) >> 5, z1 >> 5); cz++) this.addIndex(s, cx, cz);
    }
  }
  addIndex(s, cx, cz) {
    const k = cx + cz * 64;
    let a = this.byChunk.get(k);
    if (!a) this.byChunk.set(k, (a = []));
    if (!a.includes(s)) a.push(s);
  }
  // Chunks touched by a structure (used to regenerate when a flag changes).
  chunksOf(id) {
    const s = this.byId.get(id);
    if (!s) return [];
    const [x0, , z0, x1, , z1] = s.bbox, out = [];
    for (let cx = Math.max(0, x0 >> 5); cx <= Math.min(31, x1 >> 5); cx++) for (let cz = Math.max(0, z0 >> 5); cz <= Math.min(31, z1 >> 5); cz++) out.push([cx, cz]);
    return out;
  }

  generate(cx, cz) {
    const data = new Uint8Array(CS * CS * H);
    const biome = new Uint8Array(CS * CS);
    const heights = new Int16Array(CS * CS);
    const part = new Uint16Array(CS * CS);
    const x0 = cx * CS, z0 = cz * CS;
    for (let lz = 0; lz < CS; lz++) for (let lx = 0; lx < CS; lx++) {
      const x = x0 + lx, z = z0 + lz;
      const hf = heightAt(x, z), h = Math.floor(hf);
      const bi = biomeAt(x, z, h);
      biome[lz * CS + lx] = bi;
      heights[lz * CS + lx] = h;
      const road = roadInfo(x, z);
      let top = B.GRASS, sub = B.DIRT;
      if (h < SEA) { top = bi === BIOME.MARSH && hash2(x, z, 1) < 0.6 ? B.MUD : hash2(x, z, 2) < 0.5 ? B.SAND : B.GRAVEL; sub = B.DIRT; }
      else if (bi === BIOME.SNOW) { top = B.SNOW; sub = B.STONE; }
      else if (bi === BIOME.MOUNTAIN) { top = hash2(x, z, 3) < 0.2 ? B.GRAVEL : B.STONE; sub = B.STONE; }
      else if (bi === BIOME.KATZE) { top = hash2(x, z, 4) < 0.15 ? B.GRAVEL : B.ASH; sub = B.ASH; }
      else if (bi === BIOME.MARSH && h <= SEA + 1) { top = hash2(x, z, 5) < 0.5 ? B.MUD : B.SAND; }
      else if (bi === BIOME.HILLS && hash2(x >> 2, z >> 2, 6) < 0.12) { top = B.STONE; sub = B.STONE; }
      if (road.d < road.w && h >= SEA) top = B.PATH;
      else if (road.d < road.w + 1 && h >= SEA && hash2(x, z, 9) < 0.5) top = B.PATH;
      for (let y = 0; y <= h; y++) {
        let b = y === h ? top : y >= h - 3 ? sub : B.STONE;
        if (b === B.STONE && y < h - 4 && (bi === BIOME.MOUNTAIN || bi === BIOME.SNOW || bi === BIOME.HILLS)) {
          const r = hash3(x, y, z, 31);
          if (r < 0.008) b = B.IRON_ORE; else if (r < 0.0095 && y < 30) b = B.MITHRIL_ORE;
        }
        data[idx(lx, y, lz)] = b;
      }
      for (let y = h + 1; y <= SEA; y++) data[idx(lx, y, lz)] = B.WATER;
      // the low top of ground, where the land stands between whole blocks (and what grows there grows on it)
      const q = h >= SEA && h + 3 < H ? quarters(hf, h) : 0;
      if (q) { data[idx(lx, h + 1, lz)] = top; part[lz * CS + lx] = ((h + 1) << 2) | q; }
      const gy = h + 1 + (q ? 1 : 0);
      // ground plants
      if (h >= SEA && gy < H && !settlementAt(x, z, 2) && road.d > road.w + 1) {
        const r = hash2(x, z, 77);
        let plant = 0;
        // (and now and then a small-voxel prop: a bush, a stump, a few rocks; bones and stones on the Katze Plains)
        if (top === B.GRASS) {
          if (bi === BIOME.FOREST) plant = r < 0.1 ? B.TALLGRASS : r < 0.112 ? B.MUSHROOM : r < 0.118 ? B.FLOWER_RED : r < (x < 470 ? 0.1235 : 0.1205) ? B.HERB : r > 0.997 ? B.BUSH : r > 0.9955 ? B.ROCKS : r > 0.9945 ? B.STUMP : 0;
          else if (bi === BIOME.PLAINS || bi === BIOME.HILLS) plant = r < 0.14 ? B.TALLGRASS : r < 0.16 ? B.FLOWER_YELLOW : r < 0.172 ? B.FLOWER_RED : r > 0.9985 ? B.BUSH : r > (bi === BIOME.HILLS ? 0.995 : 0.9975) ? B.ROCKS : 0;
          else if (bi === BIOME.MARSH) plant = r < 0.16 ? B.REEDS : r < 0.24 ? B.TALLGRASS : r > 0.997 ? B.STUMP : 0;
        } else if (top === B.MUD && r < 0.3) plant = B.REEDS;
        else if (top === B.ASH && r < 0.006) plant = B.BONE;
        else if (top === B.ASH && r > 0.995) plant = B.ROCKS;
        else if (top === B.STONE && (bi === BIOME.MOUNTAIN || bi === BIOME.HILLS) && r > 0.993) plant = B.ROCKS;
        if (plant) data[idx(lx, gy, lz)] = plant;
      }
    }
    const chunk = { cx, cz, data, biome, heights, part, top: new Int16Array(CS * CS), version: 0 };
    const p = new Painter(chunk);
    this.trees(p, x0, z0);
    const list = this.byChunk.get(cx + cz * 64);
    if (list) for (const s of list) s.paint(p, this.flags);
    computeTop(chunk);
    return chunk;
  }

  trees(p, x0, z0) {
    const G = 4, M = 7;
    for (let gx = Math.floor((x0 - M) / G); gx <= Math.floor((x0 + CS + M) / G); gx++)
      for (let gz = Math.floor((z0 - M) / G); gz <= Math.floor((z0 + CS + M) / G); gz++) {
        const tx = gx * G + Math.floor(hash2(gx, gz, SEED + 1) * G), tz = gz * G + Math.floor(hash2(gx, gz, SEED + 2) * G);
        if (tx < 2 || tz < 2 || tx > WORLD.X - 3 || tz > WORLD.Z - 3) continue;
        const r = hash2(gx, gz, SEED + 3);
        const hf = heightAt(tx, tz);
        const h = Math.floor(hf);
        if (h < SEA) continue;
        const bi = biomeAt(tx, tz, h);
        let dens = 0, kind = 'oak';
        const fm = forestMask(tx, tz);
        switch (bi) {
          case BIOME.FOREST: dens = 0.25 + 0.5 * fm; kind = r < 0.1 * fm ? 'giant' : hash2(gx, gz, 5) < 0.2 ? 'birch' : hash2(gx, gz, 6) < 0.15 ? 'bigoak' : 'oak'; if (tz < 140) kind = 'pine'; break;
          case BIOME.MOUNTAIN: dens = 0.14; kind = 'pine'; break;
          case BIOME.SNOW: dens = 0.03; kind = 'pine'; break;
          case BIOME.HILLS: dens = 0.06; kind = hash2(gx, gz, 6) < 0.5 ? 'pine' : 'oak'; break;
          case BIOME.PLAINS: dens = 0.018 + fm * 0.2; kind = hash2(gx, gz, 6) < 0.3 ? 'birch' : 'oak'; break;
          case BIOME.MARSH: dens = 0.05; kind = 'swamp'; break;
          case BIOME.KATZE: dens = 0.025; kind = 'dead'; break;
          default: dens = 0;
        }
        if (r >= dens) continue;
        if (settlementAt(tx, tz, 8)) continue;
        const rd = roadInfo(tx, tz);
        if (rd.d < rd.w + 3) continue;
        if (Math.hypot(tx - 436, tz - 322) < 16 || Math.hypot(tx - 872, tz - 330) < 16 || Math.hypot(tx - 540, tz - 110) < 10) continue;
        if (RELIC_SITES.some((q) => Math.hypot(tx - q.x, tz - q.z) < 12) || KEEPER_SITES.some((q) => Math.hypot(tx - q.x, tz - q.z) < 10)) continue; // a glade round each World weapon's reliquary (data/legends.js), and round each World Item keeper's chest (data/bosses.js)
        tree(p, tx, h + 1, tz, kind, hash2(gx, gz, SEED + 9));
      }
  }
}

function leaf(p, x, y, z, b) {
  const cur = p.get(x, y, z);
  if (cur === 0 || cur === B.TALLGRASS || cur === B.FLOWER_RED || cur === B.FLOWER_YELLOW) p.set(x, y, z, b);
}
export function blob(p, cx, cy, cz, rx, ry, rz, b, seed) {
  for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry, dz = (z - cz) / rz;
        const d = dx * dx + dy * dy + dz * dz;
        if (d < 1 - hash3(x, y, z, seed) * 0.35) leaf(p, x, y, z, b);
      }
}
export function tree(p, x, y, z, kind, r) {
  if (kind === 'oak' || kind === 'swamp') {
    const th = kind === 'swamp' ? 3 + Math.floor(r * 2) : 4 + Math.floor(r * 3);
    for (let i = 0; i < th; i++) p.set(x, y + i, z, B.LOG);
    if (kind === 'swamp') blob(p, x + 0.5, y + th + 0.5, z + 0.5, 3.6, 1.6, 3.6, B.LEAVES, 3);
    else blob(p, x + 0.5, y + th + 0.5, z + 0.5, 2.6 + r * 0.6, 2.4, 2.6 + r * 0.6, B.LEAVES, 3);
  } else if (kind === 'bigoak' || kind === 'giant') {
    const big = kind === 'giant';
    const th = big ? 11 + Math.floor(r * 5) : 7 + Math.floor(r * 3);
    for (let i = -1; i < th; i++) for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) p.set(x + dx, y + i, z + dz, B.LOG);
    if (big) for (const [dx, dz] of [[-1, 0], [2, 1], [0, -1], [1, 2]]) { p.set(x + dx, y, z + dz, B.LOG); p.set(x + dx, y + 1, z + dz, B.LOG); }
    const R = big ? 6 : 4.2;
    blob(p, x + 1, y + th + 0.5, z + 1, R, R * 0.6, R, B.LEAVES, 4);
    blob(p, x + 1 + R * 0.5, y + th - 1.5, z + 1, R * 0.55, R * 0.4, R * 0.55, B.LEAVES, 5);
    blob(p, x + 1 - R * 0.5, y + th - 2, z + 1 + R * 0.3, R * 0.55, R * 0.4, R * 0.55, B.LEAVES, 6);
  } else if (kind === 'birch') {
    const th = 5 + Math.floor(r * 3);
    for (let i = 0; i < th; i++) p.set(x, y + i, z, B.BIRCH_LOG);
    blob(p, x + 0.5, y + th, z + 0.5, 2.1, 2.6, 2.1, B.BIRCH_LEAVES, 7);
  } else if (kind === 'pine') {
    const th = 7 + Math.floor(r * 5);
    for (let i = 0; i < th; i++) p.set(x, y + i, z, B.LOG);
    for (let i = 2; i <= th + 1; i++) {
      const rad = Math.max(0.5, (th + 1 - i) * 0.42) * (i % 2 ? 1 : 0.8);
      for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) if (dx * dx + dz * dz <= rad * rad + 0.3) leaf(p, x + dx, y + i, z + dz, B.PINE_LEAVES);
    }
  } else if (kind === 'dead') {
    const th = 3 + Math.floor(r * 4);
    for (let i = 0; i < th; i++) p.set(x, y + i, z, B.DEAD_WOOD);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let k = 0; k < 2 + Math.floor(r * 2); k++) {
      const [dx, dz] = dirs[(k + Math.floor(r * 4)) % 4];
      const by = y + th - 1 - k;
      p.set(x + dx, by, z + dz, B.DEAD_WOOD); p.set(x + dx * 2, by + 1, z + dz * 2, B.DEAD_WOOD);
    }
  }
}

export function computeTop(chunk) {
  const { data, top } = chunk;
  for (let lz = 0; lz < CS; lz++) for (let lx = 0; lx < CS; lx++) {
    let y = H - 1;
    while (y > 0) { const b = data[idx(lx, y, lz)]; if (b && b !== B.WATER && !isCross(b) && b !== B.GLASS && b !== B.LANTERN) break; y--; }
    top[lz * CS + lx] = y;
  }
}
const CROSS = new Set([B.WHEAT, B.TALLGRASS, B.FLOWER_RED, B.FLOWER_YELLOW, B.HERB, B.REEDS, B.MUSHROOM]);
export const isCross = (b) => CROSS.has(b);
