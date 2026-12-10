// Boxes for a platform that draws with boxes rather than triangle meshes. The Roblox build (tools/roblox) draws the
// world and the figures as Parts: each chunk's visible blocks, and each voxel model's voxels, merged into as few
// boxes of one colour as it can. No three.js here: it runs in Node for the tests and in Luau on Roblox.
//
// A box list is a flat array, BOX numbers per box: x0, y0, z0, x1, y1, z1 (the box's corners, in blocks for a chunk
// and in voxels for a grid; y may be fractional for a low top of ground), colour (0xRRGGBB), material (an index
// into MATERIALS), kind (SOLID, GLASS, WATER, GLOW).
import { BLOCKS, B } from '../data/blocks.js';
import { WORLD, BIOME } from '../world/geo.js';
import { isCross, fillOf, idx } from '../world/gen.js';
import { PROP, PROP_TINT, propShape } from '../world/props.js';

const { CS, H } = WORLD;
export const BOX = 9;
export const KIND = { SOLID: 0, GLASS: 1, WATER: 2, GLOW: 3 };
// Roblox's materials, which stand in for the web build's painted patterns (bricks, boards, tiles, thatch...)
export const MATERIALS = ['SmoothPlastic', 'Grass', 'Ground', 'Slate', 'Cobblestone', 'Pebble', 'Brick', 'WoodPlanks', 'Wood',
  'LeafyGrass', 'ClayRoofTiles', 'Plaster', 'Fabric', 'Marble', 'Glass', 'Metal', 'Sandstone', 'Sand', 'Snow', 'Ice',
  'Limestone', 'Neon', 'Mud', 'RoofShingles'];
const MAT = Object.fromEntries(MATERIALS.map((m, i) => [m, i]));
const MAT_OF = new Uint8Array(256);
for (const [k, m] of Object.entries({
  GRASS: 'Ground', DIRT: 'Ground', MUD: 'Mud', ASH: 'Ground', STONE: 'Slate', DARKSTONE: 'Slate', IRON_ORE: 'Slate', MITHRIL_ORE: 'Slate',
  TOMBSTONE: 'Slate', OBSIDIAN: 'Slate', COBBLE: 'Cobblestone', MOSS: 'Cobblestone', GRAVEL: 'Pebble', PATH: 'Pebble', BONE: 'Pebble',
  BRICK: 'Brick', KITCHEN: 'Brick', PLANKS: 'WoodPlanks', DARK_PLANKS: 'WoodPlanks', CHEST: 'WoodPlanks', BOARD: 'WoodPlanks',
  ALCHEMY: 'WoodPlanks', SIGN: 'WoodPlanks', BOOKSHELF: 'WoodPlanks', CRATE: 'WoodPlanks', BARREL: 'Wood', LOG: 'Wood',
  BIRCH_LOG: 'Wood', DEAD_WOOD: 'Wood', CHARRED: 'Wood', LEAVES: 'LeafyGrass', PINE_LEAVES: 'LeafyGrass', BIRCH_LEAVES: 'LeafyGrass',
  APPLES: 'LeafyGrass', BLOSSOM: 'LeafyGrass', ROOF_RED: 'ClayRoofTiles', ROOF_COPPER: 'ClayRoofTiles', ROOF_SLATE: 'RoofShingles',
  PLASTER: 'Plaster', HAY: 'Fabric', WOOL_RED: 'Fabric', WOOL_BLUE: 'Fabric', WOOL_WHITE: 'Fabric', CLOTH_GREEN: 'Fabric',
  CARPET: 'Fabric', BANNER_KING: 'Fabric', BANNER_AINZ: 'Fabric', BANNER_EMPIRE: 'Fabric', BED: 'Fabric', MARBLE: 'Marble',
  ALTAR: 'Marble', FARMLAND: 'Mud', SAND: 'Sand', SNOW: 'Snow', ICE: 'Ice', GLASS: 'Glass', ANVIL: 'Metal', GOLD: 'Metal',
  IRON_BARS: 'Metal', FORGE: 'Slate', SANDSTONE: 'Sandstone', STONEBRICK: 'Limestone', BLOODSTONE: 'Limestone', LANTERN: 'Neon',
})) if (B[k] != null) MAT_OF[B[k]] = MAT[m];

// the grass and foliage tint per biome, as the web build's mesher (world/mesher.js) multiplies it in
const TINT = [];
TINT[BIOME.PLAINS] = [1.0, 1.0, 0.95];
TINT[BIOME.FOREST] = [0.72, 0.86, 0.78];
TINT[BIOME.MOUNTAIN] = [0.85, 0.9, 0.9];
TINT[BIOME.KATZE] = [0.85, 0.8, 0.7];
TINT[BIOME.MARSH] = [0.86, 0.9, 0.7];
TINT[BIOME.HILLS] = [1.05, 0.98, 0.85];
TINT[BIOME.SNOW] = [0.85, 0.95, 0.95];
TINT[BIOME.TOWN] = [0.95, 1.0, 0.9];
const TINTED = new Set([B.GRASS, B.TALLGRASS, B.LEAVES, B.PINE_LEAVES, B.BIRCH_LEAVES, B.REEDS]);
const hex = (h) => parseInt(h.slice(1), 16);
const tint = (c, t) => {
  if (!t) return c;
  const f = (v, k) => Math.max(0, Math.min(255, Math.round(v * k)));
  return (f((c >> 16) & 255, t[0]) << 16) | (f((c >> 8) & 255, t[1]) << 8) | f(c & 255, t[2]);
};

// How each block is drawn: 0 not as a box (air, plants, props), 1 an opaque block, 2 glass and other see-through
// solids, 3 water, 4 a block that gives light (drawn glowing)
const DRAW = new Uint8Array(256);
for (const b of BLOCKS) {
  if (!b || !b.id || isCross(b.id) || PROP[b.id]) continue;
  DRAW[b.id] = b.liquid ? 3 : b.light ? 4 : b.opaque ? 1 : 2;
}
const SIDE = BLOCKS.map((b) => (b ? hex(b.side) : 0)), TOP = BLOCKS.map((b) => (b ? hex(b.top) : 0));
// the thin layer a block whose top differs from its sides (grass, a log's rings) shows on top, as a fraction of a block
export const CAP = 0.06;

// Greedy merging over a dense W x HH x D grid of keys: key[i] > 0 is a cell to draw with key k, -1 a hidden cell any
// box may pass through (it is boxed in on all sides, so nothing shows), 0 empty. emit(x0, y0, z0, x1, y1, z1, key)
// gets each box, exclusive at the far corner. Boxes grow along x, then z, then y.
function greedy(key, W, HH, D, emit) {
  const at = (x, y, z) => (y * D + z) * W + x;
  const done = new Uint8Array(key.length);
  const fits = (x, y, z, k) => { const i = at(x, y, z), v = key[i]; return v === -1 || (v === k && !done[i]); };
  for (let y = 0; y < HH; y++) for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const i0 = at(x, y, z), k = key[i0];
    if (k <= 0 || done[i0]) continue;
    let x1 = x + 1;
    while (x1 < W && fits(x1, y, z, k)) x1++;
    let z1 = z + 1;
    grow: while (z1 < D) { for (let xx = x; xx < x1; xx++) if (!fits(xx, y, z1, k)) break grow; z1++; }
    let y1 = y + 1;
    up: while (y1 < HH) { for (let zz = z; zz < z1; zz++) for (let xx = x; xx < x1; xx++) if (!fits(xx, y1, zz, k)) break up; y1++; }
    // trailing rows and layers made only of hidden cells add nothing: trim them
    const only = (xa, xb, ya, yb, za, zb) => { for (let yy = ya; yy < yb; yy++) for (let zz = za; zz < zb; zz++) for (let xx = xa; xx < xb; xx++) if (key[at(xx, yy, zz)] === k) return false; return true; };
    while (y1 - 1 > y && only(x, x1, y1 - 1, y1, z, z1)) y1--;
    while (z1 - 1 > z && only(x, x1, y, y1, z1 - 1, z1)) z1--;
    while (x1 - 1 > x && only(x1 - 1, x1, y, y1, z, z1)) x1--;
    for (let yy = y; yy < y1; yy++) for (let zz = z; zz < z1; zz++) for (let xx = x; xx < x1; xx++) { const i = at(xx, yy, zz); if (key[i] === k) done[i] = 1; }
    emit(x, y, z, x1, y1, z1, k);
  }
}

// The boxes of chunk (cx, cz) of a world (world/world.js), in world blocks, plus the plants and props it holds:
// { boxes, plants: [x, y, z, block, height, colour, ...], props: [x, y, z, block, key, ctx, ...] }.
// Neighbouring chunks are read to see which faces show at the edges.
export function chunkBoxes(world, cx, cz) {
  const chunk = world.getChunk(cx, cz);
  const d = chunk.data, biome = chunk.biome;
  const x0 = cx * CS, z0 = cz * CS;
  const inWorld = (x, z) => x >= 0 && z >= 0 && x < (world.X || WORLD.X) && z < (world.Z || WORLD.Z);
  const blockAt = (x, y, z) => {
    if (y < 0) return B.STONE;
    if (y >= H) return 0;
    const lx = x - x0, lz = z - z0;
    if (lx >= 0 && lz >= 0 && lx < CS && lz < CS) return d[idx(lx, y, lz)];
    return inWorld(x, z) ? world.getChunk(x >> 5, z >> 5).data[idx(x & 31, y, z & 31)] : 0;
  };
  const fillAt = (x, y, z) => {
    const lx = x - x0, lz = z - z0;
    if (lx >= 0 && lz >= 0 && lx < CS && lz < CS) return fillOf(chunk, lx, y, lz);
    return inWorld(x, z) ? fillOf(world.getChunk(x >> 5, z >> 5), x & 31, y, z & 31) : 1;
  };
  // a neighbour hides a face when it is an opaque whole block
  const hides = (x, y, z) => { if (y < 0) return true; const b = blockAt(x, y, z); return DRAW[b] === 1 && fillAt(x, y, z) === 1; };
  const keys = new Map(), list = [];
  const keyOf = (colour, mat, kind, h) => {
    const s = colour + ':' + mat + ':' + kind + ':' + h;
    let k = keys.get(s);
    if (!k) { list.push([colour, mat, kind, h]); k = list.length; keys.set(s, k); }
    return k;
  };
  const key = new Int32Array(CS * H * CS), cap = new Int32Array(CS * H * CS);
  const plants = [], props = [];
  for (let y = 0; y < H; y++) for (let lz = 0; lz < CS; lz++) for (let lx = 0; lx < CS; lx++) {
    const i = idx(lx, y, lz), b = d[i];
    if (!b) continue;
    const x = x0 + lx, z = z0 + lz;
    const t = TINTED.has(b) || PROP_TINT[b] ? TINT[biome[lz * CS + lx]] || TINT[0] : null;
    if (isCross(b)) {
      const h = b === B.WHEAT ? 0.9 : b === B.REEDS ? 1.4 : b === B.MUSHROOM ? 0.45 : b === B.HERB ? 0.55 : 0.8;
      plants.push(x, y - (y > 0 ? 1 - fillAt(x, y - 1, z) : 0), z, b, h, tint(SIDE[b], t));
      continue;
    }
    if (PROP[b]) {
      const at = (dx, dy, dz) => blockAt(x + dx, y + dy, z + dz);
      const { key: pk, ctx } = propShape(b, at, propHash(x, y, z), (id) => DRAW[id] === 1);
      props.push(x, y - (y > 0 ? 1 - fillAt(x, y - 1, z) : 0), z, b, pk, ctx);
      continue;
    }
    const draw = DRAW[b];
    if (!draw) continue;
    const fill = fillOf(chunk, lx, y, lz);
    const kind = draw === 2 ? KIND.GLASS : draw === 3 ? KIND.WATER : draw === 4 ? KIND.GLOW : KIND.SOLID;
    if (draw === 3) {
      // water shows where it meets air or anything see-through that is not water
      const open = (xx, yy, zz) => { const n = blockAt(xx, yy, zz); return n !== B.WATER && DRAW[n] !== 1; };
      key[i] = open(x + 1, y, z) || open(x - 1, y, z) || open(x, y + 1, z) || open(x, y, z + 1) || open(x, y, z - 1) ? keyOf(SIDE[b], MAT.Glass, kind, 1) : 0;
      continue;
    }
    const shown = fill < 1 || draw !== 1 || !hides(x + 1, y, z) || !hides(x - 1, y, z) || !hides(x, y + 1, z) || !hides(x, y - 1, z) || !hides(x, y, z + 1) || !hides(x, y, z - 1);
    if (!shown) { key[i] = -1; continue; }
    key[i] = keyOf(tint(SIDE[b], b === B.GRASS ? null : t), MAT_OF[b], kind, fill);
    // a top unlike the sides shows as a thin layer on top, where nothing opaque stands on it
    if (TOP[b] !== SIDE[b] && !hides(x, y + 1, z)) cap[i] = keyOf(tint(TOP[b], t), b === B.GRASS ? MAT.Grass : MAT_OF[b], kind, fill);
  }
  const boxes = [];
  // boxes of different heights (a low top of ground) or kinds never merge: each key is its own colour, material, kind
  // and height, and only whole opaque blocks are hidden cells
  greedy(key, CS, H, CS, (ax, ay, az, bx, by, bz, k) => {
    const [colour, mat, kind, h] = list[k - 1];
    boxes.push(x0 + ax, ay, z0 + az, x0 + bx, by - 1 + h, z0 + bz, colour, mat, kind);
  });
  // caps: one layer each, merged across the layer
  for (let y = 0; y < H; y++) {
    const layer = cap.subarray(y * CS * CS, (y + 1) * CS * CS);
    let any = false;
    for (let i = 0; i < layer.length; i++) if (layer[i]) { any = true; break; }
    if (!any) continue;
    greedy(layer, CS, 1, CS, (ax, _ay, az, bx, _by, bz, k) => {
      const [colour, mat, kind, h] = list[k - 1];
      boxes.push(x0 + ax, y + h, z0 + az, x0 + bx, y + h + CAP, z0 + bz, colour, mat, kind);
    });
  }
  return { boxes, plants, props };
}
// the same hash the web build's mesher gives propShape for a prop's variant and turn
function propHash(x, y, z) { let h = (x * 374761393 + y * 668265263 + z * 2147483647 + 5 * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

// The boxes of a voxel grid (render/vox.js Grid, world/props.js G): each(fn) calls fn(x, y, z, colour) for every
// voxel; colours over 0xffffff carry the glow bit (0x1000000). In voxel units, with kind GLOW for glowing voxels.
export function gridBoxes(each) {
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  const vox = [];
  each((x, y, z, c) => {
    vox.push(x, y, z, c);
    if (x < x0) x0 = x; if (y < y0) y0 = y; if (z < z0) z0 = z;
    if (x > x1) x1 = x; if (y > y1) y1 = y; if (z > z1) z1 = z;
  });
  if (!vox.length) return [];
  const W = x1 - x0 + 1, HH = y1 - y0 + 1, D = z1 - z0 + 1;
  const at = (x, y, z) => ((y - y0) * D + (z - z0)) * W + (x - x0);
  const filled = new Uint8Array(W * HH * D), key = new Int32Array(W * HH * D);
  const keys = new Map(), list = [];
  for (let i = 0; i < vox.length; i += 4) filled[at(vox[i], vox[i + 1], vox[i + 2])] = 1;
  const has = (x, y, z) => x >= x0 && y >= y0 && z >= z0 && x <= x1 && y <= y1 && z <= z1 && filled[at(x, y, z)] === 1;
  for (let i = 0; i < vox.length; i += 4) {
    const x = vox[i], y = vox[i + 1], z = vox[i + 2], c = vox[i + 3];
    const hidden = has(x + 1, y, z) && has(x - 1, y, z) && has(x, y + 1, z) && has(x, y - 1, z) && has(x, y, z + 1) && has(x, y, z - 1);
    if (hidden) { key[at(x, y, z)] = -1; continue; }
    let k = keys.get(c);
    if (!k) { list.push(c); k = list.length; keys.set(c, k); }
    key[at(x, y, z)] = k;
  }
  const boxes = [];
  greedy(key, W, HH, D, (ax, ay, az, bx, by, bz, k) => {
    const c = list[k - 1], glow = c > 0xffffff;
    boxes.push(x0 + ax, y0 + ay, z0 + az, x0 + bx, y0 + by, z0 + bz, c & 0xffffff, glow ? MAT.Neon : MAT.SmoothPlastic, glow ? KIND.GLOW : KIND.SOLID);
  });
  return boxes;
}
