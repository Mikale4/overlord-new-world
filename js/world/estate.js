// Your land (rpg/estate.js) as a map of its own: a settlement of 24 lots along a main road and two lanes, round a
// paved square, in country that looks like the site you bought (meadow, forest or hills). Empty lots are staked
// out with a sign; a lot being built shows its foundations and scaffolding; a finished one shows the building, with
// real beds, chests and work stations (the smithy's forge and anvil, the still-room's alchemy bench, the chapel's
// altar). The plan is made from the save's S.estate when you arrive, and made again when a building goes up.
import { B } from '../data/blocks.js';
import { stairTo } from './stairs.js';
import { WORLD, BIOME } from './geo.js';
import { building, newPlan, Painter, frame } from './structures.js';
import { idx, computeTop, tree, quarters, PART_GROUND } from './gen.js';
import { fbm, smoothstep, lerp, hash2 } from '../core/math.js';
import { BUILDINGS, SITES, LOT_COUNT, isDone } from '../rpg/estate.js';

const { CS, H } = WORLD;
export const EST = { X: 160, Z: 160, base: 24 };
const BASE = EST.base, ROAD_Z = 80;
// the settlement: inside this the ground is level
const TOWN = { x0: 14, z0: 38, x1: 144, z1: 122 };
const PLAZA = { x0: 70, z0: 70, x1: 90, z1: 90 };
const COLS = [20, 36, 52, 92, 108, 124];
// four rows of lots: [z0, door side] (-1: the door faces north, +1: south) and the road each faces
export const ROWS = [{ z0: 49, face: -1, on: 'the north lane' }, { z0: 64, face: 1, on: 'the main road' }, { z0: 84, face: -1, on: 'the main road' }, { z0: 99, face: 1, on: 'the south lane' }];
export const LOT = 14;
export function lotRect(i) {
  const row = ROWS[Math.floor(i / COLS.length)], x0 = COLS[i % COLS.length], z0 = row.z0;
  return { x0, z0, x1: x0 + LOT - 1, z1: z0 + LOT - 1, face: row.face, on: row.on, cx: x0 + 7, cz: z0 + 7 };
}
export const lotName = (i) => `Lot ${i + 1}, on ${lotRect(i).on}`;
// the sign at the front of a lot, facing its road
export function lotSign(i) { const r = lotRect(i); return { x: r.x0 + 1, y: BASE + 2, z: r.face < 0 ? r.z0 : r.z1 }; }
export function lotAt(x, z) {
  for (let i = 0; i < LOT_COUNT; i++) { const r = lotRect(i); if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return i; }
  return -1;
}

// Where the guild's guards stand watch on the land when there is no vault to guard: at the foot of each watchtower's
// stair, and failing a tower, by the road where it comes in (rpg/owned.js leaves them without a room; game.js posts them).
export function guardPosts(E) {
  const out = [];
  (E?.lots || []).forEach((l, i) => { if (isDone(l) && l.b === 'watchtower') { const r = lotRect(i); out.push({ x: r.x0 + 1, y: BASE + 1, z: r.cz + 1 }, { x: r.x0 + 3, y: BASE + 1, z: r.cz + 1 }); } });
  if (!out.length) out.push({ x: TOWN.x0 + 4, y: BASE + 1, z: ROAD_Z - 3 }, { x: TOWN.x0 + 4, y: BASE + 1, z: ROAD_Z + 3 });
  return out;
}

const inRect = (r, x, z, m = 0) => x >= r.x0 - m && x <= r.x1 + m && z >= r.z0 - m && z <= r.z1 + m;
const rectDist = (r, x, z) => Math.max(r.x0 - x, x - r.x1, r.z0 - z, z - r.z1, 0);
function roadAt(x, z) {
  if (Math.abs(z - ROAD_Z) <= 2 && x <= 146) return true; // the main road, in from the west
  if (x >= 18 && x <= 142 && ((z >= 44 && z <= 47) || (z >= 113 && z <= 116))) return true; // the lanes
  if (Math.abs(x - 80) <= 2 && z >= 44 && z <= 116) return true; // the cross lane
  // paths from the lanes and the road to each lot's front
  for (let i = 0; i < LOT_COUNT; i++) { const r = lotRect(i); if (Math.abs(x - r.cx) <= 1 && (r.face < 0 ? z === r.z0 - 1 : z === r.z1 + 1)) return true; }
  return false;
}
export function estateHeight(site, x, z) {
  const d = rectDist(TOWN, x, z);
  const relief = site === 'hills' ? 16 : site === 'forest' ? 5 : 4;
  let h = BASE + (fbm(x / (site === 'hills' ? 26 : 40), z / (site === 'hills' ? 26 : 40), 5521, 3) - 0.35) * relief * smoothstep(0, 18, d);
  const e = Math.min(x, z, EST.X - 1 - x, EST.Z - 1 - z);
  h += smoothstep(24, 2, e) * (site === 'hills' ? 18 : 10) * smoothstep(0, 8, d); // the country rises toward the edges, not in the settlement
  if (x < TOWN.x0 + 2) h = lerp(h, BASE, smoothstep(8, 3, Math.abs(z - ROAD_Z))); // the road in, cut level through it
  return Math.max(BASE - 3, h);
}
function treeSpot(site, x, z) {
  if (rectDist(TOWN, x, z) < 4 || (x < TOWN.x0 + 2 && Math.abs(z - ROAD_Z) < 7)) return false;
  return x > 2 && z > 2 && x < EST.X - 3 && z < EST.Z - 3;
}
const DENSITY = { meadow: 0.05, forest: 0.55, hills: 0.12 };

export class EstateGenerator {
  constructor(flags = {}, estate) {
    this.flags = flags; this.estate = estate;
    this.X = EST.X; this.Z = EST.Z; this.region = 'estate';
    this.site = estate?.site || 'meadow';
    this.plan = estatePlan(estate);
    this.byChunk = new Map();
    this.byId = new Map();
    for (const s of this.plan) {
      this.byId.set(s.id, s);
      for (const [cx, cz] of this.span(s.bbox)) { const k = cx + cz * 64; let a = this.byChunk.get(k); if (!a) this.byChunk.set(k, (a = [])); a.push(s); }
    }
  }
  span(bb) {
    const out = [], [x0, , z0, x1, , z1] = bb;
    for (let cx = Math.max(0, x0 >> 5); cx <= Math.min((EST.X - 1) >> 5, x1 >> 5); cx++) for (let cz = Math.max(0, z0 >> 5); cz <= Math.min((EST.Z - 1) >> 5, z1 >> 5); cz++) out.push([cx, cz]);
    return out;
  }
  chunksOf(id) { const s = this.byId.get(id); return s ? this.span(s.bbox) : []; }
  placeAt() { return null; } // your own land: no watch, no crimes
  regionName(x, z) {
    const S = SITES[this.site].short;
    if (inRect(PLAZA, x, z)) return `Your land (${S}): the square`;
    const i = lotAt(x, z);
    if (i >= 0) { const l = this.estate?.lots?.[i]; return `Your land (${S}): lot ${i + 1}${l ? ` · ${BUILDINGS[l.b].name}${l.building ? ' (being built)' : ''}` : ''}`; }
    if (inRect(TOWN, x, z)) return `Your land (${S})`;
    return `Your land (${S}): the ${this.site === 'forest' ? 'woods' : this.site === 'hills' ? 'hills' : 'meadows'}`;
  }
  get full() { return 'Your land: ' + SITES[this.site].name.replace(/^./, (c) => c.toLowerCase()); }
  get margin() { return 8; }
  exitAt(x, z) { return x < 12 && Math.abs(z - ROAD_Z) < 6; }
  get exitLabel() { return 'Travel: the road back to the borderlands'; }
  heightAt(x, z) { return estateHeight(this.site, x, z); }
  mapImage() { return estateMapImage(this.estate); }
  flagged() { return []; }

  generate(cx, cz) {
    const data = new Uint8Array(CS * CS * H), biome = new Uint8Array(CS * CS), heights = new Int16Array(CS * CS), part = new Uint16Array(CS * CS);
    const x0 = cx * CS, z0 = cz * CS, site = this.site;
    for (let lz = 0; lz < CS; lz++) for (let lx = 0; lx < CS; lx++) {
      const x = x0 + lx, z = z0 + lz, hf = estateHeight(site, x, z), h = Math.floor(hf), town = inRect(TOWN, x, z);
      heights[lz * CS + lx] = h;
      biome[lz * CS + lx] = town ? BIOME.TOWN : site === 'forest' ? BIOME.FOREST : BIOME.PLAINS;
      const road = town ? roadAt(x, z) || inRect(PLAZA, x, z) : x < TOWN.x0 && Math.abs(z - ROAD_Z) <= 2;
      const rocky = site === 'hills' && !town && h - BASE > 7 && hash2(x, z, 31) < 0.5;
      const top = inRect(PLAZA, x, z) ? B.COBBLE : road ? B.PATH : rocky ? (hash2(x, z, 33) < 0.3 ? B.GRAVEL : B.STONE) : B.GRASS;
      for (let y = 0; y <= h; y++) data[idx(lx, y, lz)] = y === h ? top : y >= h - 3 ? B.DIRT : B.STONE;
      // the low top of the ground where the land stands between whole blocks (world/gen.js), on natural ground only
      const q = PART_GROUND[top] && h + 3 < H ? quarters(hf, h) : 0;
      if (q) { data[idx(lx, h + 1, lz)] = top; part[lz * CS + lx] = ((h + 1) << 2) | q; }
      const gy = h + 1 + (q ? 1 : 0);
      if (!road && gy < H && top === B.GRASS && lotAt(x, z) < 0) {
        const r = hash2(x, z, 77);
        let plant = 0;
        if (site === 'forest' && !town) plant = r < 0.12 ? B.TALLGRASS : r < 0.135 ? B.MUSHROOM : r < 0.142 ? B.HERB : r > 0.995 ? B.BUSH : r > 0.992 ? B.STUMP : 0;
        else if (site === 'hills') plant = r < 0.08 ? B.TALLGRASS : r > 0.985 ? B.ROCKS : r > 0.982 ? B.BUSH : 0;
        else plant = r < 0.16 ? B.TALLGRASS : r < 0.18 ? B.FLOWER_YELLOW : r < 0.195 ? B.FLOWER_RED : r > 0.998 ? B.BUSH : 0;
        if (town && plant !== B.TALLGRASS && plant !== B.FLOWER_RED && plant !== B.FLOWER_YELLOW) plant = 0;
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
    const G = 5, M = 7, site = this.site;
    for (let gx = Math.floor((x0 - M) / G); gx <= Math.floor((x0 + CS + M) / G); gx++)
      for (let gz = Math.floor((z0 - M) / G); gz <= Math.floor((z0 + CS + M) / G); gz++) {
        const tx = gx * G + Math.floor(hash2(gx, gz, 8101) * G), tz = gz * G + Math.floor(hash2(gx, gz, 8102) * G);
        if (!treeSpot(site, tx, tz)) continue;
        const e = Math.min(tx, tz, EST.X - 1 - tx, EST.Z - 1 - tz);
        if (hash2(gx, gz, 8103) >= DENSITY[site] + smoothstep(30, 8, e) * 0.4) continue;
        const k = hash2(gx, gz, 8104);
        const kind = site === 'hills' ? (k < 0.7 ? 'pine' : 'oak') : site === 'forest' ? (k < 0.25 ? 'bigoak' : k < 0.45 ? 'birch' : 'oak') : (k < 0.4 ? 'birch' : 'oak');
        tree(p, tx, Math.floor(estateHeight(site, tx, tz)) + 1, tz, kind, hash2(gx, gz, 8105));
      }
  }
}

// ------------------------------------------------------------------------------------------ what stands on a lot
// Where a building of w x d stands on its lot: centred across, its front on the lot's road side.
function footprint(i, w, d) {
  const r = lotRect(i), x = r.x0 + Math.floor((LOT - w) / 2);
  return r.face < 0 ? { x, z: r.z0 + 1, rot: 0, r } : { x, z: r.z1 - d, rot: 2, r };
}
// the part of the lot behind a building (away from the road): [z from, z to]
function behind(f, d) { return f.r.face < 0 ? [f.z + d + 1, f.r.z1] : [f.r.z0, f.z - 2]; }
const lotBox = (r) => [r.x0 - 1, BASE - 6, r.z0 - 1, r.x1 + 1, BASE + 26, r.z1 + 1];

function emptyLot(id, i) {
  const r = lotRect(i), s = lotSign(i);
  return {
    id, bbox: lotBox(r),
    paint(p) {
      for (const [x, z] of [[r.x0, r.z0], [r.x1, r.z0], [r.x0, r.z1], [r.x1, r.z1]]) p.set(x, BASE + 1, z, B.FENCE);
      p.set(s.x, BASE + 1, s.z, B.LOG); p.set(s.x, BASE + 2, s.z, B.SIGN);
    },
  };
}
// foundations, scaffolding, timber and stone waiting
function underway(id, i, D) {
  const f = footprint(i, D.w, D.d), r = f.r, s = lotSign(i);
  const sx = f.rot % 2 === 0 ? D.w : D.d, sz = f.rot % 2 === 0 ? D.d : D.w;
  return {
    id, bbox: lotBox(r),
    paint(p) {
      for (let x = f.x; x < f.x + sx; x++) for (let z = f.z; z < f.z + sz; z++) {
        const edge = x === f.x || z === f.z || x === f.x + sx - 1 || z === f.z + sz - 1;
        p.set(x, BASE, z, edge ? B.COBBLE : B.DIRT);
        if (edge && hash2(x, z, 5) < 0.55) p.set(x, BASE + 1, z, B.COBBLE);
      }
      for (const [x, z] of [[f.x, f.z], [f.x + sx - 1, f.z], [f.x, f.z + sz - 1], [f.x + sx - 1, f.z + sz - 1]]) for (let y = BASE + 1; y <= BASE + 5; y++) p.set(x, y, z, B.LOG);
      for (let x = f.x; x < f.x + sx; x++) { p.set(x, BASE + 5, f.z, B.PLANKS); p.set(x, BASE + 5, f.z + sz - 1, B.PLANKS); }
      const side = r.face < 0 ? r.z1 - 1 : r.z0 + 1;
      p.set(r.x0 + 1, BASE + 1, side, B.LOG); p.set(r.x0 + 2, BASE + 1, side, B.LOG); p.set(r.x0 + 1, BASE + 2, side, B.LOG);
      p.set(r.x1 - 1, BASE + 1, side, B.COBBLE); p.set(r.x1 - 2, BASE + 1, side, B.CRATE); p.set(r.x1 - 1, BASE + 2, side, B.SACKS);
      p.set(s.x, BASE + 1, s.z, B.LOG); p.set(s.x, BASE + 2, s.z, B.SIGN);
    },
  };
}
// A finished building: the house itself (structures.js building) and what goes round it on the lot.
const LOOK = {
  manor: { kind: 'home', style: 'noble', floors: 2 }, cottage: { kind: 'home', style: 'village' }, farm: { kind: 'warehouse', style: 'village' },
  lumber: { kind: 'warehouse', style: 'village' }, herbs: { kind: 'warehouse', style: 'village' }, smithy: { kind: 'smithy', style: 'stone' },
  apothecary: { kind: 'apothecary', style: 'town' }, bakery: { kind: 'home', style: 'town' }, storehouse: { kind: 'warehouse', style: 'townslate' }, market: { kind: 'shop', style: 'town' },
  chapel: { kind: 'temple', style: 'stone' }, stable: { kind: 'stable', style: 'village' },
  g_barracks: { kind: 'barracks', style: 'stone' }, g_infirmary: { kind: 'barracks', style: 'town' }, g_workshop: { kind: 'smithy', style: 'stone' },
  g_office: { kind: 'hall', style: 'townslate' }, g_vault: { kind: 'warehouse', style: 'stone' },
};
function finished(id, i, kind) {
  const D = BUILDINGS[kind], r = lotRect(i);
  if (kind === 'quarry') return quarry(id, i);
  if (kind === 'watchtower') return watchtower(id, i);
  if (kind === 'g_yard') return yard(id, i);
  // the building at the front of the lot, toward its road; fields, stacks or a garden fill the rest
  const L = LOOK[kind];
  const f = footprint(i, D.w, D.d);
  const b = building({ id, kind: L.kind, place: 'estate', style: L.style, floors: L.floors || 1, x: f.x, z: f.z, y: BASE, w: D.w, d: D.d, rot: f.rot });
  const extra = [];
  const [bz0, bz1] = behind(f, D.d);
  if (kind === 'farm') extra.push((p) => { // fields of wheat behind the barn, a path between the strips
    for (let x = r.x0 + 1; x <= r.x1 - 1; x++) for (let z = bz0; z <= bz1; z++) {
      if (x === r.cx) { p.set(x, BASE, z, B.PATH); continue; }
      p.set(x, BASE, z, B.FARMLAND); p.set(x, BASE + 1, z, B.WHEAT);
    }
    for (let x = r.x0; x <= r.x1; x++) for (const z of [bz0 - 1, bz1 + 1]) if (z >= r.z0 && z <= r.z1 && x !== r.cx) p.set(x, BASE + 1, z, B.FENCE);
  });
  if (kind === 'lumber') extra.push((p) => { // log stacks, stumps and a saw horse
    for (let k = 0; k < 4; k++) for (let y = 1; y <= 2 - (k % 2); y++) p.box(r.x0 + 1 + k * 3, BASE + y, bz0 + 1, r.x0 + 2 + k * 3, BASE + y, bz0 + 1, B.LOG);
    for (const [x, z] of [[r.x0 + 2, bz1 - 1], [r.x0 + 6, bz1], [r.x1 - 2, bz1 - 2]]) if (z >= r.z0 && z <= r.z1) p.set(x, BASE + 1, z, B.STUMP);
    p.set(r.x1 - 3, BASE + 1, bz0 + 3, B.FENCE); p.set(r.x1 - 1, BASE + 1, bz0 + 3, B.FENCE); p.box(r.x1 - 3, BASE + 2, bz0 + 3, r.x1 - 1, BASE + 2, bz0 + 3, B.PLANKS);
  });
  if (kind === 'herbs') extra.push((p) => { // raised beds of Enfine herb and mushrooms in the shade
    for (let x = r.x0 + 1; x <= r.x1 - 1; x++) for (let z = bz0; z <= bz1; z++) {
      if ((z - bz0) % 3 === 2 || x === r.cx) { p.set(x, BASE, z, B.PATH); continue; }
      p.set(x, BASE, z, B.FARMLAND); p.set(x, BASE + 1, z, (x + z) % 4 === 0 ? B.MUSHROOM : B.HERB);
    }
  });
  if (kind === 'bakery') extra.push((p) => { // the mill's sails on a post by the house, sacks of flour
    const mx = r.face < 0 ? r.x1 - 1 : r.x0 + 1, mz = r.cz;
    for (let y = BASE + 1; y <= BASE + 7; y++) p.set(mx, y, mz, B.LOG);
    for (let k = -3; k <= 3; k++) { if (k) { p.set(mx, BASE + 7 + k, mz, B.WOOL_WHITE); p.set(mx, BASE + 7, mz + k, B.WOOL_WHITE); } }
    p.set(mx, BASE + 1, mz + 1, B.SACKS); p.set(mx, BASE + 1, mz - 1, B.SACKS);
  });
  if (kind === 'stable') extra.push((p) => { // a paddock
    for (let x = r.x0 + 1; x <= r.x1 - 1; x++) for (const z of [bz0, bz1]) if (z >= r.z0 && z <= r.z1) p.set(x, BASE + 1, z, B.FENCE);
    for (let z = bz0; z <= bz1; z++) for (const x of [r.x0 + 1, r.x1 - 1]) p.set(x, BASE + 1, z, B.FENCE);
    p.set(r.cx, BASE + 1, bz0 + 1, B.HAY);
  });
  if (kind === 'manor' || kind === 'chapel') extra.push((p) => { // a garden behind
    for (let x = r.x0 + 1; x <= r.x1 - 1; x++) for (let z = bz0; z <= bz1; z++) { const q = hash2(x, z, 41); if (q < 0.12) p.set(x, BASE + 1, z, q < 0.06 ? B.FLOWER_RED : B.FLOWER_YELLOW); }
    if (bz1 - bz0 >= 2) { p.set(r.x0 + 2, BASE + 1, bz0 + 1, B.BENCH); p.set(r.x1 - 2, BASE + 1, bz0 + 1, B.BENCH); }
  });
  if (kind === 'market') extra.push((p) => { // crates and sacks along its sides
    for (const x of [r.x0, r.x1]) for (let z = f.z; z < f.z + D.d; z += 2) p.set(x, BASE + 1, z, z % 4 ? B.CRATE : B.SACKS);
  });
  if (kind === 'g_vault') extra.push((p) => { const c = b.meta.center; p.set(c.x, BASE + 1, c.z, B.STRONGBOX); }); // the strongbox
  if (kind === 'storehouse') { // a chest by the door (the warehouse layout has none of its own): it opens the land's store
    const c = frame(f.x, BASE, f.z, D.w, D.d, f.rot).pt(D.w - 2, 1, 1);
    b.meta.chests.push(c);
    extra.push((p) => p.set(c.x, c.y, c.z, B.CHEST));
  }
  const paint = (p, fl) => { b.paint(p, fl); for (const e of extra) e(p); };
  return { id, bbox: lotBox(r), paint, meta: b.meta };
}
// A building as it stands once finished, on lot i (for its picture in the Land tab, render/thumbs.js): what the
// land draws for it, the same blocks.
export function lotPicture(i, kind) { return finished('pic_' + kind, i, kind); }
// a stepped cut into the rock with iron in its walls, a hoist and the quarrymen's carts
function quarry(id, i) {
  const r = lotRect(i);
  return {
    id, bbox: lotBox(r),
    paint(p) {
      for (let x = r.x0 + 1; x <= r.x1 - 1; x++) for (let z = r.z0 + 1; z <= r.z1 - 1; z++) {
        const q = Math.max(Math.abs(x - r.cx + 0.5), Math.abs(z - r.cz + 0.5)); // 0.5 .. 6
        const depth = q > 5 ? 0 : q > 4 ? 1 : q > 3 ? 2 : q > 2 ? 3 : 4;
        for (let y = BASE - depth + 1; y <= BASE; y++) p.set(x, y, z, 0);
        p.set(x, BASE - depth, z, depth ? (hash2(x, z, 3) < 0.15 ? B.GRAVEL : B.STONE) : B.STONE);
        for (let y = BASE - depth - 3; y < BASE - depth; y++) p.set(x, y, z, hash2(x, y * 7 + z, 9) < 0.12 ? B.IRON_ORE : B.STONE);
        if (depth > 0 && depth < 4) { // ore showing in the step faces
          const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => { const qq = Math.max(Math.abs(x + dx - r.cx + 0.5), Math.abs(z + dz - r.cz + 0.5)); return qq > q && Math.floor(qq) !== Math.floor(q); });
          if (nb && hash2(x, z, 13) < 0.18) p.set(x, BASE - depth + 1, z, B.ROCKS);
        }
      }
      // the hoist: a frame of logs over the cut
      for (let y = BASE + 1; y <= BASE + 5; y++) { p.set(r.x0 + 1, y, r.cz, B.LOG); }
      for (let x = r.x0 + 1; x <= r.x0 + 4; x++) p.set(x, BASE + 6, r.cz, B.LOG);
      p.set(r.x0 + 4, BASE + 5, r.cz, B.FENCE);
      p.set(r.x1 - 1, BASE + 1, r.z0 + 1, B.CRATE); p.set(r.x1 - 2, BASE + 1, r.z0 + 1, B.ROCKS); p.set(r.x1 - 1, BASE + 1, r.z1 - 1, B.SACKS);
    },
  };
}
// a stone tower with a stair up its side to a lookout under a roof
function watchtower(id, i) {
  const r = lotRect(i), tx0 = r.x0 + 8, tz0 = r.cz - 2, top = BASE + 9;
  return {
    id, bbox: lotBox(r),
    paint(p) {
      for (let x = tx0; x <= tx0 + 4; x++) for (let z = tz0; z <= tz0 + 4; z++) {
        const edge = x === tx0 || x === tx0 + 4 || z === tz0 || z === tz0 + 4, corner = (x === tx0 || x === tx0 + 4) && (z === tz0 || z === tz0 + 4);
        p.set(x, BASE, z, B.COBBLE);
        for (let y = BASE + 1; y < top; y++) p.set(x, y, z, edge ? (corner ? B.STONEBRICK : y % 3 === 0 ? B.STONEBRICK : B.COBBLE) : 0);
        p.set(x, top, z, B.PLANKS);
        if (edge && !(x === tx0 && z === tz0 + 2)) p.set(x, top + 1, z, B.FENCE);
        if (corner) for (let y = top + 1; y <= top + 3; y++) p.set(x, y, z, B.LOG);
      }
      for (let k = 0; k <= 3; k++) for (let x = tx0 - 1 + k; x <= tx0 + 5 - k; x++) for (let z = tz0 - 1 + k; z <= tz0 + 5 - k; z++) if (k === 3 || x === tx0 - 1 + k || x === tx0 + 5 - k || z === tz0 - 1 + k || z === tz0 + 5 - k) p.set(x, top + 4 + k, z, B.ROOF_SLATE);
      p.set(tx0 + 2, top + 1, tz0 + 2, B.LANTERN);
      // the stair: eight steps along the west, up to the lookout's gap
      for (let k = 1; k <= top - BASE - 1; k++) { const x = tx0 - (top - BASE) + k; for (let y = BASE + 1; y <= BASE + k; y++) p.set(x, y, tz0 + 2, y === BASE + k ? stairTo(1, 0) : B.COBBLE); p.set(x, BASE + k + 1, tz0 + 2, B.STAIR_RAIL); }
      p.set(tx0, top, tz0 + 2, stairTo(1, 0));
      p.set(tx0 + 2, top - 2, tz0 - 1, B.BANNER_KING);
    },
  };
}
// the training yard: sand inside a fence, straw men and butts, a weapon rack and a bench
function yard(id, i) {
  const r = lotRect(i);
  const shed = building({ id, kind: 'barracks', place: 'estate', style: 'village', x: r.x0 + 1, z: r.face < 0 ? r.z1 - 4 : r.z0 + 1, y: BASE, w: 6, d: 4, rot: r.face < 0 ? 0 : 2 }); // its door on the yard
  return {
    id, bbox: lotBox(r), meta: { ...shed.meta, work: { x: r.cx, y: BASE + 1, z: r.cz }, spots: [{ x: r.cx - 2, y: BASE + 1, z: r.cz }, { x: r.cx + 2, y: BASE + 1, z: r.cz + 1 }] },
    paint(p, fl) {
      shed.paint(p, fl);
      const zs = r.face < 0 ? [r.z0 + 1, r.z1 - 6] : [r.z0 + 6, r.z1 - 1];
      for (let x = r.x0 + 1; x <= r.x1 - 1; x++) for (let z = zs[0]; z <= zs[1]; z++) {
        p.set(x, BASE, z, B.SAND);
        const edge = x === r.x0 + 1 || x === r.x1 - 1 || z === zs[0] || z === zs[1];
        if (edge && x !== r.cx) p.set(x, BASE + 1, z, B.FENCE);
      }
      for (const dx of [-3, 0, 3]) p.set(r.cx + dx, BASE + 1, zs[0] + 2, B.DUMMY);
      for (const dx of [-2, 2]) p.set(r.cx + dx, BASE + 1, zs[1] - 1, B.TARGET);
      p.set(r.x1 - 2, BASE + 1, zs[0] + 1, B.RACK); p.set(r.x0 + 2, BASE + 1, zs[1] - 1, B.BENCH);
    },
  };
}

// ------------------------------------------------------------------------------------------ the plan
export function estatePlan(E) {
  const out = newPlan();
  const lots = E?.lots || [];
  for (let i = 0; i < LOT_COUNT; i++) {
    const id = 'est_lot_' + i, l = lots[i];
    const s = !l ? emptyLot(id, i) : !isDone(l) ? underway(id, i, BUILDINGS[l.b]) : finished(id, i, l.b);
    if (s.meta) out.addBuilding([s]); else out.push(s);
    const sg = lotSign(i);
    if (!l || !isDone(l)) out.interact.set(`${sg.x},${sg.y},${sg.z}`, { type: 'lot', lot: i, label: !l ? `${lotName(i)}: build here` : `${lotName(i)}: ${BUILDINGS[l.b].name} being built` });
    if (l && isDone(l)) {
      const m = s.meta;
      // the storehouse's chests, and the first chest in the manor, open the land's store
      if (m && (l.b === 'storehouse' || l.b === 'manor')) {
        const c = m.chests[0];
        if (c) out.interact.set(`${c.x},${c.y},${c.z}`, { type: 'chest', building: id, store: true, label: 'The land\'s store' });
      }
      if (l.b === 'g_vault' && m) { const c = m.center; out.interact.set(`${c.x},${BASE + 1},${c.z}`, { type: 'chest', building: id, label: 'Strongbox' }); }
    }
  }
  // the square: paving, a statue on a plinth, benches, lamps and the signpost
  out.push({
    id: 'est_square', bbox: [PLAZA.x0 - 1, BASE - 2, PLAZA.z0 - 1, PLAZA.x1 + 1, BASE + 8, PLAZA.z1 + 1],
    paint(p) {
      p.box(79, BASE + 1, 79, 81, BASE + 1, 81, B.STONEBRICK); p.set(80, BASE + 2, 80, B.STATUE);
      for (const [x, z] of [[74, 74], [86, 74], [74, 86], [86, 86]]) { for (let y = BASE + 1; y <= BASE + 3; y++) p.set(x, y, z, B.DARK_PLANKS); p.set(x, BASE + 4, z, B.LANTERN); }
      for (const [x, z] of [[76, 77], [84, 77], [76, 83], [84, 83]]) p.set(x, BASE + 1, z, B.BENCH);
      p.set(84, BASE + 1, 75, B.LOG); p.set(84, BASE + 2, 75, B.SIGN);
    },
  });
  out.interact.set(`84,${BASE + 2},75`, { type: 'sign', label: 'Signpost', text: 'Your land. The road west goes back to the borderlands (six hours, or four with a horse and stables here). Read a lot\'s sign, or open the Land tab, to build on it.' });
  // the palisade, once it is built: sharpened logs round the settlement, a gate on the road
  if (E?.works?.palisade && !E.works.palisade.building) {
    const P = { x0: TOWN.x0 + 1, z0: TOWN.z0 + 1, x1: TOWN.x1 - 1, z1: TOWN.z1 - 1 };
    out.push({
      id: 'est_palisade', bbox: [P.x0, BASE - 2, P.z0, P.x1, BASE + 6, P.z1],
      paint(p) {
        const post = (x, z) => { const gate = Math.abs(z - ROAD_Z) <= 3 && (x === P.x0 || x === P.x1); for (let y = BASE + 1; y <= BASE + 4; y++) p.set(x, y, z, gate ? (y === BASE + 4 ? B.LOG : 0) : B.LOG); if (!gate) p.set(x, BASE + 5, z, (x + z) % 2 ? B.FENCE : 0); };
        for (let x = P.x0; x <= P.x1; x++) { post(x, P.z0); post(x, P.z1); }
        for (let z = P.z0; z <= P.z1; z++) { post(P.x0, z); post(P.x1, z); }
      },
    });
  }
  // where people wander by day (sim/npcs.js 'center' and 'field'): the roads and the square
  const streets = [];
  for (let x = 24; x <= 140; x += 12) streets.push({ x, y: BASE + 1, z: ROAD_Z });
  for (const [x, z] of [[76, 80], [84, 80], [80, 76], [80, 84], [80, 46], [80, 114], [50, 46], [110, 114]]) streets.push({ x, y: BASE + 1, z });
  const mi = lots.findIndex((l) => l && l.b === 'manor' && isDone(l));
  out.meta.estate = {
    center: { x: 80, y: BASE + 1, z: 82 },
    arrival: { x: 14, y: BASE + 1, z: ROAD_Z }, arrivalYaw: Math.PI / 2,
    jail: { x: 14, y: BASE + 1, z: ROAD_Z },
    streets,
    // the open grass inside the palisade, north of the north lane and south of the south lane: where those too big for
    // a door sleep and wait (sim/npcs.js tooBig); lane: the main road, which side is which
    yard: { x0: TOWN.x0 + 6, x1: TOWN.x1 - 6, y: BASE + 1, north: TOWN.z0 + 3, south: TOWN.z1 - 3, lane: ROAD_Z },
    landmarks: [
      { id: 'square', name: 'the square', short: 'The square', x: 80, z: 80 },
      ...(mi >= 0 ? [{ id: 'manor', name: 'your manor house', short: 'Manor house', x: lotRect(mi).cx, z: lotRect(mi).cz }] : []),
      { id: 'road', name: 'the road back to the borderlands', short: 'Road out', x: 10, z: ROAD_Z },
    ],
  };
  return out;
}

// ------------------------------------------------------------------------------------------ the map screen
export function estateMapImage(E) {
  const N = EST.X, img = new Uint8ClampedArray(N * N * 4), site = E?.site || 'meadow';
  const roof = { manor: [120, 118, 140], cottage: [190, 160, 90], farm: [200, 180, 80], lumber: [140, 100, 60], quarry: [130, 128, 124], herbs: [90, 170, 120], smithy: [100, 100, 104], apothecary: [150, 90, 150], bakery: [200, 150, 110], storehouse: [110, 112, 130], market: [190, 100, 70], chapel: [210, 206, 190], stable: [170, 130, 80], watchtower: [90, 90, 96] };
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const i = (z * N + x) * 4, h = estateHeight(site, x, z), town = inRect(TOWN, x, z), li = lotAt(x, z);
    let c;
    if (inRect(PLAZA, x, z)) c = [196, 192, 184];
    else if (town ? roadAt(x, z) : x < TOWN.x0 && Math.abs(z - ROAD_Z) <= 2) c = [176, 150, 100];
    else if (li >= 0) {
      const l = E?.lots?.[li], r = lotRect(li), edge = x === r.x0 || x === r.x1 || z === r.z0 || z === r.z1;
      c = !l ? (edge ? [150, 170, 110] : [118, 160, 84]) : !isDone(l) ? [160, 140, 110] : roof[l.b] || [120, 120, 150];
    } else {
      const tr = treeSpot(site, x, z) && hash2(x >> 2, z >> 2, 7) < DENSITY[site] * 0.9 + smoothstep(30, 8, Math.min(x, z, N - 1 - x, N - 1 - z)) * 0.4;
      c = tr ? [52, 92, 44] : site === 'hills' && h - BASE > 7 ? [140, 136, 128] : [104 + (h - BASE) * 3, 150, 72];
    }
    img[i] = c[0]; img[i + 1] = c[1]; img[i + 2] = c[2]; img[i + 3] = 255;
  }
  if (E?.works?.palisade && !E.works.palisade.building) {
    for (let x = TOWN.x0 + 1; x <= TOWN.x1 - 1; x++) for (const z of [TOWN.z0 + 1, TOWN.z1 - 1]) { const i = (z * N + x) * 4; img[i] = 90; img[i + 1] = 60; img[i + 2] = 30; }
    for (let z = TOWN.z0 + 1; z <= TOWN.z1 - 1; z++) for (const x of [TOWN.x0 + 1, TOWN.x1 - 1]) if (Math.abs(z - ROAD_Z) > 3) { const i = (z * N + x) * 4; img[i] = 90; img[i + 1] = 60; img[i + 2] = 30; }
  }
  return img;
}
