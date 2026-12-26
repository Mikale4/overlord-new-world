// Arwintar, capital of the Baharuth Empire: a map of its own that you walk once the East Road has brought you there
// (rpg/travel.js). It is the same chunked World as the borderlands (world/world.js) with its own generator: the
// country round the city, the walls and gates, the Central Plaza and its market, the Imperial Palace behind its
// garden wall, the Imperial Arena, the Imperial Magic Academy and its tower, the Singing Apple Pavilion, the
// armoury, the knights' barracks and the houses of the people who live here (sim/cityfolk.js), with the anchors
// they use (sim/npcs.js resolveAnchor) in its plan.
import { mentorGrounds } from './grounds.js';
import { B } from '../data/blocks.js';
import { step, stairTo, DIRS } from './stairs.js';
import { WORLD, BIOME } from './geo.js';
import { building, newPlan, Painter, ladderAt } from './structures.js';
import { idx, computeTop, tree, quarters, PART_GROUND } from './gen.js';
import { fbm, smoothstep, lerp, hash2 } from '../core/math.js';

const { CS, H } = WORLD;
export const ARW = { X: 256, Z: 256, base: 26, cx: 128, cz: 128, R: 92 };
const BASE = ARW.base, CX = ARW.cx, CZ = ARW.cz, R = ARW.R;
const WALL_H = 14, PLAZA_R = 18;
// the walls are an octagon: a square with its corners cut. < 0 inside, in blocks
export function wallSD(x, z) { const dx = Math.abs(x - CX), dz = Math.abs(z - CZ); return Math.max(dx, dz, (dx + dz) * 0.75) - R; }
const GATE_X = CX - R; // the West Gate, where the road from the Kingdom comes in

// the Imperial Arena: an oval, its sand floor, a podium wall, six tiers of seats and an arcaded outer wall
const AR = { x: 186, z: 128, rx: 26, rz: 20, qf: 0.54, qp: 0.6, qs: 0.93 };
const arenaQ = (x, z) => Math.hypot((x - AR.x) / AR.rx, (z - AR.z) / AR.rz);
function arenaTop(q) { // the top solid block of the stands at this distance out (null: the open floor or outside)
  if (q < AR.qf || q >= 1) return null;
  if (q < AR.qp) return BASE + 3;
  if (q < AR.qs) return BASE + 4 + Math.min(5, Math.floor((q - AR.qp) / ((AR.qs - AR.qp) / 6)));
  return BASE + 13;
}

const rect = (x0, z0, x1, z1) => ({ x0, z0, x1, z1 });
const inRect = (r, x, z, m = 0) => x >= r.x0 - m && x <= r.x1 + m && z >= r.z0 - m && z <= r.z1 + m;
// The throne hall in the middle of the palace's ground floor, three storeys high, with the Emperor's throne on a
// dais at its north end; walls of marble shut it off from the rest of the floor. The layout is this game's.
const HALL = { x0: 118, x1: 138, z0: 47, z1: 61, top: BASE + 15 };
const ADAIS = { x0: 122, x1: 134, z0: 47, z1: 50, top: BASE + 2 }, ASTEP = { x0: 124, x1: 132, z0: 51, z1: 52 };
const ATHRONE = { x: 128, y: BASE + 3, z: 48 }; // the seat
const APILLARS = [123, 133].flatMap((x) => [55, 59].map((z) => ({ x, z })));
const PALACE = rect(94, 42, 162, 78), ACADEMY = rect(114, 158, 154, 190), INN = rect(144, 106, 162, 123);
const ARMOURY = rect(80, 133, 94, 145), BARRACKS = rect(42, 106, 57, 119), STORES = rect(42, 138, 72, 150);
const COACH = rect(8, 120, 34, 144); // the coach station outside the West Gate
const TOWER = { x: 145, z: 176, r: 4.5, top: BASE + 29, rise: 14 }; // the Academy's tower, with a stair to its top

// ------------------------------------------------------------------------------------------ the land
const onRoad = (x, z) => x <= GATE_X + 1 && Math.abs(z - CZ) <= 2.4;
function rectDist(r, x, z) { return Math.max(r.x0 - x, x - r.x1, r.z0 - z, z - r.z1, 0); }
export function cityHeight(x, z) {
  const sd = wallSD(x, z);
  let h = BASE + (fbm(x / 40, z / 40, 9301, 3) - 0.5) * 6 * smoothstep(4, 30, sd);
  const e = Math.min(x, z, ARW.X - 1 - x, ARW.Z - 1 - z);
  h += smoothstep(34, 2, e) * 14; // hills close the country in at the edges of the map
  if (x < CX) h = lerp(h, BASE, smoothstep(9, 3, Math.abs(z - CZ))); // the road from the Kingdom comes in through them
  h = lerp(h, BASE, smoothstep(10, 0, rectDist(COACH, x, z)));
  if (sd < 3) h = BASE;
  return Math.max(BASE - 4, h);
}
function treeSpot(x, z) {
  if (wallSD(x, z) < 10 || rectDist(COACH, x, z) < 4 || (x < CX && Math.abs(z - CZ) < 8)) return false;
  return x > 2 && z > 2 && x < ARW.X - 3 && z < ARW.Z - 3;
}

export class CityGenerator {
  constructor(flags = {}) {
    this.flags = flags;
    this.X = ARW.X; this.Z = ARW.Z; this.region = 'arwintar';
    this.plan = arwintarPlan();
    this.byChunk = new Map();
    this.byId = new Map();
    for (const s of this.plan) {
      this.byId.set(s.id, s);
      for (const [cx, cz] of this.span(s.bbox)) { const k = cx + cz * 64; let a = this.byChunk.get(k); if (!a) this.byChunk.set(k, (a = [])); a.push(s); }
    }
  }
  span(bb) {
    const out = [], [x0, , z0, x1, , z1] = bb;
    for (let cx = Math.max(0, x0 >> 5); cx <= Math.min((ARW.X - 1) >> 5, x1 >> 5); cx++) for (let cz = Math.max(0, z0 >> 5); cz <= Math.min((ARW.Z - 1) >> 5, z1 >> 5); cz++) out.push([cx, cz]);
    return out;
  }
  chunksOf(id) { const s = this.byId.get(id); return s ? this.span(s.bbox) : []; }
  // inside the walls is the city: crimes there are crimes in Arwintar
  placeAt(x, z) { return wallSD(x, z) < 2 ? this.region : null; }
  regionName(x, z) { return districtAt(x, z); }
  // the coach road leaves by the west; nobody walks the last stretch of map to its very edge (game.js clamps to margin)
  get margin() { return 8; }
  exitAt(x, z) { return x < 14 && Math.abs(z - CZ) < 7; }
  get exitLabel() { return 'Travel: the road back to the Kingdom'; }
  heightAt(x, z) { return cityHeight(x, z); }
  mapImage() { return cityMapImage(this.plan); }
  flagged() { return []; }

  generate(cx, cz) {
    const data = new Uint8Array(CS * CS * H), biome = new Uint8Array(CS * CS), heights = new Int16Array(CS * CS), part = new Uint16Array(CS * CS);
    const x0 = cx * CS, z0 = cz * CS;
    for (let lz = 0; lz < CS; lz++) for (let lx = 0; lx < CS; lx++) {
      const x = x0 + lx, z = z0 + lz, hf = cityHeight(x, z), h = Math.floor(hf), sd = wallSD(x, z);
      heights[lz * CS + lx] = h;
      biome[lz * CS + lx] = sd < 4 ? BIOME.TOWN : BIOME.PLAINS;
      const road = onRoad(x, z) || (x <= GATE_X + 1 && Math.abs(z - CZ) <= 3.4 && hash2(x, z, 9) < 0.5);
      const top = road ? B.PATH : B.GRASS;
      for (let y = 0; y <= h; y++) data[idx(lx, y, lz)] = y === h ? top : y >= h - 3 ? B.DIRT : B.STONE;
      // the low top of the ground where the land stands between whole blocks (world/gen.js), on natural ground only
      const q = PART_GROUND[top] && h + 3 < H ? quarters(hf, h) : 0;
      if (q) { data[idx(lx, h + 1, lz)] = top; part[lz * CS + lx] = ((h + 1) << 2) | q; }
      const gy = h + 1 + (q ? 1 : 0);
      if (!road && sd > 3 && gy < H && rectDist(COACH, x, z) > 0) {
        const r = hash2(x, z, 77);
        const plant = r < 0.13 ? B.TALLGRASS : r < 0.15 ? B.FLOWER_YELLOW : r < 0.165 ? B.FLOWER_RED : r > 0.998 ? B.BUSH : r > 0.9965 ? B.ROCKS : 0;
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
  // woods thicken toward the hills at the edges; nothing grows on the road or under the walls
  trees(p, x0, z0) {
    const G = 5, M = 7;
    for (let gx = Math.floor((x0 - M) / G); gx <= Math.floor((x0 + CS + M) / G); gx++)
      for (let gz = Math.floor((z0 - M) / G); gz <= Math.floor((z0 + CS + M) / G); gz++) {
        const tx = gx * G + Math.floor(hash2(gx, gz, 7101) * G), tz = gz * G + Math.floor(hash2(gx, gz, 7102) * G);
        if (!treeSpot(tx, tz)) continue;
        const e = Math.min(tx, tz, ARW.X - 1 - tx, ARW.Z - 1 - tz);
        const r = hash2(gx, gz, 7103);
        if (r >= 0.06 + smoothstep(46, 12, e) * 0.6) continue;
        const k = hash2(gx, gz, 7104), kind = k < 0.25 ? 'birch' : k < 0.4 && e < 30 ? 'bigoak' : k < 0.5 && e < 20 ? 'pine' : 'oak';
        tree(p, tx, Math.floor(cityHeight(tx, tz)) + 1, tz, kind, hash2(gx, gz, 7105));
      }
  }
}

// ------------------------------------------------------------------------------------------ districts
export function districtAt(x, z) {
  const sd = wallSD(x, z);
  if (sd > 0.5) return rectDist(COACH, x, z) < 6 || (x < GATE_X && Math.abs(z - CZ) < 10) ? 'Arwintar: the coach road' : 'Arwintar: outside the walls';
  if (inRect(HALL, x, z)) return 'The Imperial Palace: the throne hall';
  if (inRect(PALACE, x, z, 2)) return 'Arwintar: the Imperial Palace';
  if (arenaQ(x, z) < 1.12) return 'Arwintar: the Imperial Arena';
  if (inRect(ACADEMY, x, z, 2)) return 'Arwintar: the Imperial Magic Academy';
  if (Math.hypot(x - CX, z - CZ) < PLAZA_R + 3) return 'Arwintar: the Central Plaza';
  if (x < GATE_X + 24) return 'Arwintar: the West Gate';
  return 'Arwintar: ' + (z < CZ ? (x < CX ? 'the Old Town' : 'the Merchants\' Quarter') : (x < CX ? 'the Artisans\' Quarter' : 'the Garden Quarter'));
}

// ------------------------------------------------------------------------------------------ the plan
const TOWERS = [];
for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
  TOWERS.push({ x: CX + sx * 90, z: CZ + sz * 30, r: 4, h: 22 }, { x: CX + sx * 30, z: CZ + sz * 90, r: 4, h: 22 }, { x: CX + sx * 60, z: CZ + sz * 60, r: 3, h: 19 });
}
TOWERS.push({ x: CX + 90, z: CZ, r: 3, h: 19 }, { x: CX, z: CZ + 90, r: 3, h: 19 }, { x: CX, z: CZ - 90, r: 3, h: 19 });
TOWERS.push({ x: GATE_X + 2, z: CZ - 7, r: 3, h: 20, gate: true }, { x: GATE_X + 2, z: CZ + 7, r: 3, h: 20, gate: true });
// planters with trees and lamp posts along the four avenues
const AVENUE_TREES = [], LAMPS = [];
for (let t = -R + 8; t <= R - 8; t += 6) {
  if (Math.abs(t) < PLAZA_R + 4) continue;
  const tree6 = (Math.abs(t) / 6) % 2 === 0;
  for (const s of [-5, 5]) {
    const pts = [[CX + t, CZ + s], [CX + s, CZ + t]];
    for (const [x, z] of pts) {
      if (wallSD(x, z) > -6 || inRect(PALACE, x, z, 1) || inRect(ACADEMY, x, z, 1) || arenaQ(x, z) < 1.08) continue;
      if ([INN, ARMOURY, BARRACKS, STORES].some((rr) => inRect(rr, x, z, 3))) continue; // nothing in front of a door
      (tree6 ? AVENUE_TREES : LAMPS).push({ x, z });
    }
  }
}
for (let k = 0; k < 8; k++) { // round the plaza: a lamp and a bench at each of eight points
  const a = ((k + 0.5) / 8) * Math.PI * 2;
  LAMPS.push({ x: Math.round(CX + Math.cos(a) * 17.5), z: Math.round(CZ + Math.sin(a) * 17.5) });
}
const STALLS = [[-10, -10, 0], [10, -10, 1], [-10, 10, 2], [10, 10, 3]].map(([dx, dz, kind]) => ({ x: CX + dx, z: CZ + dz, kind, dir: dz < 0 ? 1 : -1 }));
const BARBER = { x: CX - 14, z: CZ + 13 }; // the barber's chair, south-west of the fountain
const WARES = [[B.SHELF, B.CRATE, B.SHELF], [B.BARREL, B.SHELF, B.BARREL], [B.CRATE, B.RACK, B.CRATE], [B.SACKS, B.POTS, B.BARREL]];

function groundPlan(out) {
  const x0 = CX - R - 2, x1 = CX + R + 2, z0 = CZ - R - 2, z1 = CZ + R + 2;
  out.push({
    id: 'arw_ground', bbox: [x0, 0, z0, x1, H - 1, z1],
    paint(p) {
      p.cols(x0, z0, x1, z1, (x, z) => {
        const sd = wallSD(x, z);
        if (sd > 6) return;
        const ax = Math.abs(x - CX), az = Math.abs(z - CZ), r = Math.hypot(x - CX, z - CZ);
        const ew = az <= 3, ns = ax <= 3;
        if (sd <= 1.5) {
        let g = B.COBBLE;
        if (ew || ns) g = (ew && az === 3 && !ns) || (ns && ax === 3 && !ew) ? B.COBBLE : (x * 3 + z) % 7 === 0 ? B.MARBLE : B.STONEBRICK;
        if (r <= PLAZA_R) { const ring = Math.floor(r); g = ring % 5 === 4 ? B.MARBLE : Math.floor((Math.atan2(z - CZ, x - CX) + Math.PI) / (Math.PI / 12)) % 2 ? B.STONEBRICK : B.COBBLE; }
        p.set(x, BASE, z, g);
        for (let y = BASE + 1; y <= BASE + 30; y++) p.set(x, y, z, 0);
        }
        // the fountain: a basin, a pillar, the Emperor of old on top
        if (r < 5.5) {
          p.set(x, BASE, z, B.MARBLE);
          if (r >= 4.5) p.set(x, BASE + 1, z, B.MARBLE);
          else if (ax <= 1 && az <= 1) { for (let y = BASE + 1; y <= BASE + 3; y++) p.set(x, y, z, B.MARBLE); if (ax && az) p.set(x, BASE + 4, z, B.LANTERN); }
          else p.set(x, BASE + 1, z, B.WATER);
          if (!ax && !az) for (let y = BASE + 4; y <= BASE + 6; y++) p.set(x, y, z, B.STATUE);
        }
        // the walls, the West Gate under its arch
        if (sd > -3 && sd <= 0.5) {
          const gate = x < CX && az <= 3;
          for (let y = BASE + 1; y <= BASE + WALL_H; y++) {
            if (gate && y <= BASE + 7 - (az === 3 ? 1 : 0)) continue;
            p.set(x, y, z, y >= BASE + WALL_H - 1 ? B.MARBLE : y === BASE + 1 ? B.COBBLE : B.STONEBRICK);
          }
          if (sd > -1.2 && (x + z) % 2 === 0) p.set(x, BASE + WALL_H + 1, z, B.MARBLE);
          if (gate) p.set(x, BASE, z, B.STONEBRICK);
        }
        for (const t of TOWERS) {
          const dx = Math.abs(x - t.x), dz = Math.abs(z - t.z);
          if (dx > t.r || dz > t.r) continue;
          const edge = dx === t.r || dz === t.r;
          for (let y = BASE + 1; y <= BASE + t.h; y++) p.set(x, y, z, y % 6 === 0 ? B.MARBLE : B.STONEBRICK);
          if (edge && (dx === 0 || dz === 0) && (t.h - 8) > 0) for (const y of [BASE + 9, BASE + 15]) p.set(x, y, z, B.GLASS);
          if (edge && (x + z) % 2 === 0) p.set(x, BASE + t.h + 1, z, B.MARBLE);
          for (let k = 0; k <= t.r; k++) if (Math.max(dx, dz) === t.r - k) p.set(x, BASE + t.h + 2 + k, z, B.ROOF_COPPER);
          if (!dx && !dz) { p.set(x, BASE + t.h + 3 + t.r, z, B.GOLD); }
          // the Empire's banners on the gate towers, facing the road
          if (t.gate && x === t.x - t.r && dz <= 1) for (let y = BASE + 9; y <= BASE + 16; y++) p.set(x, y, z, B.BANNER_EMPIRE);
        }
      });
      for (const l of LAMPS) if (l.x >= p.x0 && l.x <= p.x1 && l.z >= p.z0 && l.z <= p.z1) { for (let y = BASE + 1; y <= BASE + 3; y++) p.set(l.x, y, l.z, B.DARK_PLANKS); p.set(l.x, BASE + 4, l.z, B.LANTERN); }
      for (const t of AVENUE_TREES) {
        if (t.x < p.x0 - 4 || t.x > p.x1 + 4 || t.z < p.z0 - 4 || t.z > p.z1 + 4) continue;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) p.set(t.x + dx, BASE + 1, t.z + dz, B.FENCE);
        p.set(t.x, BASE, t.z, B.GRASS);
        tree(p, t.x, BASE + 1, t.z, 'birch', hash2(t.x, t.z, 3));
      }
      // round the plaza: benches between the lamps, and the market stalls
      for (let k = 0; k < 8; k++) {
        const a = ((k + 0.5) / 8) * Math.PI * 2, tx = -Math.sin(a), tz = Math.cos(a);
        for (const s of [-1, 0, 1]) p.set(Math.round(CX + Math.cos(a) * 15.5 + tx * s), BASE + 1, Math.round(CZ + Math.sin(a) * 15.5 + tz * s), B.BENCH);
      }
      for (const s of STALLS) {
        const fz = s.z + s.dir, bz = s.z - s.dir;
        for (const dx of [-2, 2]) for (const zz of [fz, bz]) for (let y = BASE + 1; y <= BASE + 3; y++) p.set(s.x + dx, y, zz, B.LOG);
        for (let dx = -2; dx <= 2; dx++) for (let zz = Math.min(fz, bz) - 1; zz <= Math.max(fz, bz) + 1; zz++) p.set(s.x + dx, BASE + 4, zz, (dx + 2) % 2 ? B.WOOL_WHITE : B.WOOL_BLUE);
        for (let dx = -1; dx <= 1; dx++) { p.set(s.x + dx, BASE + 1, fz, B.TABLE); p.set(s.x + dx, BASE + 1, bz, WARES[s.kind][dx + 1]); }
        p.set(s.x + (s.kind % 2 ? -1 : 1), BASE + 3, s.z, B.LANTERN);
      }
      // the barber's chair west of the stalls (rpg/barber.js), with a barrel of water beside it
      p.set(BARBER.x, BASE + 1, BARBER.z, B.CHAIR); p.set(BARBER.x, BASE + 1, BARBER.z + 1, B.BARREL);
    },
  });
  out.meta.market = {
    center: { x: CX, y: BASE + 1, z: CZ + 12 },
    stalls: STALLS.map((s) => ({ work: { x: s.x, y: BASE + 1, z: s.z }, customer: { x: s.x, y: BASE + 1, z: s.z + 2 * s.dir } })),
    barber: { work: { x: BARBER.x + 1, y: BASE + 1, z: BARBER.z }, chair: { x: BARBER.x, y: BASE + 1, z: BARBER.z } },
  };
}

// The Imperial Palace behind its garden wall. Its gate stays shut: the Emperor receives nobody unsummoned.
function palacePlan(out) {
  const P = PALACE, mx0 = 104, mx1 = 152, mz0 = 46, mz1 = 62;
  const towers = [[mx0, mz0], [mx1, mz0], [mx0, mz1], [mx1, mz1]];
  const gardenTrees = [[CX - 18, 70], [CX + 18, 70], [CX - 28, 67], [CX + 28, 67], [CX - 22, 74], [CX + 22, 74]];
  out.push({
    id: 'arw_palace', bbox: [P.x0 - 4, BASE - 2, P.z0 - 4, P.x1 + 4, BASE + 40, P.z1 + 4],
    paint(p) {
      p.cols(P.x0, P.z0, P.x1, P.z1, (x, z) => {
        const edge = x === P.x0 || x === P.x1 || z === P.z0 || z === P.z1;
        const path = Math.abs(x - CX) <= 2 && z > mz1;
        p.set(x, BASE, z, path ? B.MARBLE : B.GRASS);
        for (let y = BASE + 1; y <= BASE + 34; y++) p.set(x, y, z, 0);
        if (edge) {
          const gate = z === P.z1 && Math.abs(x - CX) <= 2, pier = (x - P.x0) % 6 === 0 || (z - P.z0) % 6 === 0;
          for (let y = BASE + 1; y <= BASE + 4; y++) p.set(x, y, z, gate ? B.IRON_BARS : y === BASE + 4 ? B.STONEBRICK : B.MARBLE);
          if (pier && !gate) { p.set(x, BASE + 5, z, B.MARBLE); p.set(x, BASE + 6, z, B.GOLD); }
          if (gate) p.set(x, BASE + 5, z, B.MARBLE);
          return;
        }
        if (Math.abs(x - CX) === 4 && z > mz1 + 4 && z < P.z1 - 1 && (z % 5)) p.set(x, BASE + 1, z, B.LEAVES); // hedges along the path
        if (!path && z > mz1 + 2 && hash2(x, z, 41) < 0.07) p.set(x, BASE + 1, z, hash2(x, z, 42) < 0.5 ? B.FLOWER_RED : B.FLOWER_YELLOW);
        // the palace: marble on a stone base, windows in two storeys, a gilt cornice
        if (x >= mx0 && x <= mx1 && z >= mz0 && z <= mz1) {
          const shell = x === mx0 || x === mx1 || z === mz0 || z === mz1;
          p.set(x, BASE, z, B.MARBLE);
          for (let y = BASE + 1; y <= BASE + 16; y++) {
            let b = 0;
            if (shell) {
              b = y <= BASE + 2 ? B.STONEBRICK : y === BASE + 16 ? B.GOLD : y === BASE + 8 ? B.STONEBRICK : B.MARBLE;
              const along = z === mz0 || z === mz1 ? x - mx0 : z - mz0;
              if ((y === BASE + 4 || y === BASE + 5 || y === BASE + 11 || y === BASE + 12) && along % 3 === 1) b = B.GLASS;
              if (z === mz1 && Math.abs(x - CX) <= 1 && y <= BASE + 4) b = 0; // the doorway behind the pavilion doors
            } else if (y === BASE + 8) b = B.PLANKS;
            else if ((y === BASE + 3 || y === BASE + 11) && (x - mx0) % 8 === 4 && (z - mz0) % 8 === 4) b = B.LANTERN;
            p.set(x, y, z, b);
          }
          // a hipped roof of copper
          for (let i = 0; i <= 8; i++) {
            if (x < mx0 + i || x > mx1 - i || z < mz0 + i || z > mz1 - i) break;
            const ring = x === mx0 + i || x === mx1 - i || z === mz0 + i || z === mz1 - i;
            if (ring || i === 8) p.set(x, BASE + 17 + i, z, B.ROOF_COPPER);
          }
        }
        // the front pavilion: a tall porch with a gable over the doors
        if (Math.abs(x - CX) <= 7 && z > mz1 && z <= mz1 + 4) {
          const side = Math.abs(x - CX) === 7, front = z === mz1 + 4;
          p.set(x, BASE, z, B.MARBLE);
          for (let y = BASE + 1; y <= BASE + 18; y++) {
            let b = 0;
            if (side || (front && y > BASE + 14)) b = y === BASE + 18 ? B.GOLD : B.MARBLE;
            if (front && Math.abs(x - CX) % 3 === 2 && !side && y <= BASE + 14) b = B.MARBLE; // columns
            if (z === mz1 + 1 && Math.abs(x - CX) <= 1 && y <= BASE + 4) b = B.DARK_PLANKS; // the doors, shut
            p.set(x, y, z, b);
          }
          const gy = BASE + 19 + (7 - Math.abs(x - CX)) / 2;
          for (let y = BASE + 19; y <= gy; y++) p.set(x, y, z, front && y === Math.floor(gy) ? B.ROOF_COPPER : front ? B.MARBLE : 0);
          if (!front) p.set(x, Math.floor(gy), z, B.ROOF_COPPER);
          if (front && Math.abs(x - CX) <= 1) p.set(x, BASE + 21, z, B.GOLD);
        }
        for (const [tx, tz] of towers) {
          const dx = Math.abs(x - tx), dz = Math.abs(z - tz);
          if (dx > 3 || dz > 3) continue;
          for (let y = BASE + 1; y <= BASE + 26; y++) p.set(x, y, z, y % 7 === 0 ? B.STONEBRICK : B.MARBLE);
          if ((dx === 3 || dz === 3) && (dx === 0 || dz === 0)) for (const y of [BASE + 5, BASE + 12, BASE + 19]) p.set(x, y, z, B.GLASS);
          for (let k = 0; k <= 3; k++) if (Math.max(dx, dz) === 3 - k) p.set(x, BASE + 27 + k, z, B.ROOF_COPPER);
          if (!dx && !dz) { p.set(x, BASE + 31, z, B.GOLD); p.set(x, BASE + 32, z, B.GOLD); }
          if (tz === mz1 && z === tz + 3 && dx <= 1) for (let y = BASE + 12; y <= BASE + 20; y++) p.set(x, y, z, B.BANNER_EMPIRE);
        }
        if (x >= HALL.x0 - 1 && x <= HALL.x1 + 1 && z >= HALL.z0 && z <= HALL.z1) throneHall(p, x, z);
        if (z === mz1 && Math.abs(x - CX) <= 1) p.set(x, BASE, z, B.WOOL_BLUE); // the carpet through the doorway
      });
      for (const [tx, tz] of gardenTrees) if (tx >= p.x0 - 5 && tx <= p.x1 + 5 && tz >= p.z0 - 5 && tz <= p.z1 + 5) tree(p, tx, BASE + 1, tz, 'oak', hash2(tx, tz, 5));
      // banners on the gate piers, facing the avenue
      for (const s of [-3, 3]) for (let y = BASE + 1; y <= BASE + 4; y++) p.set(CX + s, y, P.z1 + 1, B.BANNER_EMPIRE);
    },
  });
}

// One column of the throne hall (or of the marble walls either side of it): a marble floor with a border of gold,
// the Empire's blue carpet from the doors up the dais, the throne of gold and blue velvet with the Imperial banner
// behind it, pillars with lanterns, banners down the walls, chandeliers and a ceiling of marble and gold.
function throneHall(p, x, z) {
  const T = HALL;
  if (x < T.x0 || x > T.x1) { for (let y = BASE + 1; y <= T.top; y++) p.set(x, y, z, y === BASE + 8 ? B.GOLD : B.MARBLE); return; }
  const carpet = Math.abs(x - CX) <= 1, border = x === T.x0 + 1 || x === T.x1 - 1 || z === T.z1 - 1;
  p.set(x, BASE, z, carpet && z > ATHRONE.z ? B.WOOL_BLUE : border ? B.GOLD : B.MARBLE);
  for (let y = BASE + 1; y <= T.top; y++) p.set(x, y, z, 0);
  p.set(x, T.top + 1, z, (x - CX) % 4 === 0 && (z - T.z0) % 4 === 2 ? B.GOLD : B.MARBLE);
  if (inRect(ADAIS, x, z)) {
    p.set(x, BASE + 1, z, B.MARBLE);
    p.set(x, ADAIS.top, z, carpet && z > ATHRONE.z ? B.WOOL_BLUE : z === ADAIS.z1 || x === ADAIS.x0 || x === ADAIS.x1 ? B.GOLD : B.MARBLE);
  }
  if (inRect(ASTEP, x, z)) p.set(x, BASE + 1, z, carpet ? B.WOOL_BLUE : B.MARBLE);
  if (x >= ASTEP.x0 && x <= ASTEP.x1) for (const [sz, sy] of [[ASTEP.z1, BASE + 1], [ADAIS.z1, ADAIS.top]]) if (z === sz) step(p, x, sy, z, 0, -1, carpet ? B.WOOL_BLUE : B.MARBLE); // small treads up to each
  // the throne: a tall back of blue velvet in a frame of gold, gold arms, a blue seat
  if (z === ATHRONE.z - 1 && Math.abs(x - CX) <= 1) for (let y = ATHRONE.y; y <= ATHRONE.y + 5; y++) p.set(x, y, z, x === CX && y > ATHRONE.y && y < ATHRONE.y + 5 ? B.WOOL_BLUE : B.GOLD);
  if (z === ATHRONE.z - 1 && x === CX) { p.set(x, ATHRONE.y + 6, z, B.GOLD); p.set(x, ATHRONE.y + 7, z, B.GOLD); }
  if (z === ATHRONE.z && Math.abs(x - CX) <= 1) p.set(x, ATHRONE.y, z, x === CX ? B.WOOL_BLUE : B.GOLD);
  if (z === ATHRONE.z && Math.abs(x - CX) === 4) p.set(x, ATHRONE.y, z, B.LANTERN);
  // the Imperial banner behind the throne, and banners down the side walls, lanterns under them
  if (z === T.z0 && Math.abs(x - CX) <= 3) { for (let y = BASE + 10; y <= BASE + 14; y++) p.set(x, y, z, B.BANNER_EMPIRE); p.set(x, BASE + 15, z, B.GOLD); }
  if ((x === T.x0 || x === T.x1) && (z - T.z0) % 4 === 3) { for (let y = BASE + 6; y <= BASE + 11; y++) p.set(x, y, z, B.BANNER_EMPIRE); p.set(x, BASE + 4, z, B.LANTERN); }
  for (const q of APILLARS) {
    if (q.x === x && q.z === z) for (let y = BASE + 1; y <= T.top; y++) p.set(x, y, z, y === BASE + 1 || y >= T.top - 1 ? B.GOLD : B.MARBLE);
    if (q.x + (q.x < CX ? 1 : -1) === x && q.z === z) p.set(x, BASE + 5, z, B.LANTERN);
  }
  if (x === CX && (z === 54 || z === 59)) { for (let y = BASE + 12; y <= T.top; y++) p.set(x, y, z, B.GOLD); p.set(x, BASE + 11, z, B.LANTERN); }
}

// The Imperial Arena. The west tunnel comes up onto the sand; covered stairs on the north and south axes climb
// into the stands. Bouts are fought on the sand (game.js abroadBattle moves you there).
const AR_LADDER = { x: AR.x + Math.floor(AR.rx * AR.qf), y: BASE + 1, z: AR.z };
function arenaPlan(out) {
  const x0 = AR.x - AR.rx - 1, x1 = AR.x + AR.rx + 1, z0 = AR.z - AR.rz - 1, z1 = AR.z + AR.rz + 1;
  const boxQ = AR.qp + 4 * (AR.qs - AR.qp) / 6;
  out.push({
    id: 'arw_arena', bbox: [x0, BASE - 1, z0, x1, BASE + 20, z1],
    paint(p) {
      p.cols(x0, z0, x1, z1, (x, z) => {
        const dx = x - AR.x, dz = z - AR.z, q = arenaQ(x, z);
        if (q >= 1) return;
        for (let y = BASE + 1; y <= BASE + 20; y++) p.set(x, y, z, 0);
        let T = arenaTop(q);
        if (T == null) { // the sand
          p.set(x, BASE, z, hash2(x, z, 13) < 0.06 ? B.GRAVEL : B.SAND);
          return;
        }
        p.set(x, BASE, z, B.STONEBRICK);
        const seat = q >= AR.qp && q < AR.qs, facade = q >= AR.qs;
        for (let y = BASE + 1; y <= T; y++) {
          let b = B.STONEBRICK;
          if (y === T) b = facade ? B.STONEBRICK : seat ? ((T - BASE) % 2 ? B.MARBLE : B.STONEBRICK) : B.MARBLE;
          if (facade) {
            b = y >= BASE + 12 ? B.STONEBRICK : B.MARBLE;
            const ang = Math.atan2(dz / AR.rz, dx / AR.rx), cell = ((ang + Math.PI) / (Math.PI * 2)) * 44, frac = cell - Math.floor(cell);
            const niche = q > 0.965 && frac > 0.22 && frac < 0.78;
            if (niche && ((y >= BASE + 1 && y <= BASE + 3) || (y >= BASE + 6 && y <= BASE + 8))) b = 0;
            if (niche && (y === BASE + 4 || y === BASE + 9)) b = B.STONEBRICK;
            if (q > 0.965 && frac < 0.08 && Math.floor(cell) % 4 === 0 && y >= BASE + 10 && y <= BASE + 11) b = B.BANNER_EMPIRE;
          }
          p.set(x, y, z, b);
        }
        if (facade && (x + z) % 2 === 0) p.set(x, BASE + 14, z, B.STONEBRICK);
        // the Imperial box over the north stands, under a copper canopy
        if (seat && dz < 0 && Math.abs(dx) <= 6 && q >= boxQ) {
          p.set(x, T, z, B.CARPET);
          p.set(x, BASE + 13, z, B.ROOF_COPPER);
          if (Math.abs(dx) === 6) for (let y = T + 1; y <= BASE + 12; y++) p.set(x, y, z, B.MARBLE);
        }
        // the west tunnel onto the sand
        if (dx < 0 && Math.abs(dz) <= 2) {
          p.set(x, BASE, z, B.STONEBRICK);
          for (let y = BASE + 1; y <= BASE + 3; y++) p.set(x, y, z, 0);
          if (T <= BASE + 3) p.set(x, BASE + 4, z, B.MARBLE); // the lintel over the gate onto the sand
          else if (T === BASE + 4) p.set(x, BASE + 4, z, B.STONEBRICK);
          if (Math.abs(dz) === 2 && seat && (x - AR.x) % 4 === 0) p.set(x, BASE + 3, z, B.LANTERN);
        }
        // covered stairs up into the stands, north and south
        if (Math.abs(dx) <= 1 && q >= AR.qp) {
          const rise = (v) => BASE + Math.max(0, Math.floor((1 - v) * AR.rz + 0.2)), W = rise(q), out1 = Math.sign(dz);
          if (W < T) { if (rise(arenaQ(x, z + out1)) === W - 1) step(p, x, W, z, 0, -out1); else p.set(x, W, z, B.STONEBRICK); for (let y = W + 1; y <= W + 3; y++) p.set(x, y, z, 0); }
        }
      });
      // straight ahead as you come up the tunnel, under the far podium: the Ranked Ladder's ladder of plates
      for (let k = 0; k < 3; k++) p.set(AR_LADDER.x, AR_LADDER.y + k, AR_LADDER.z, B.LADDER_POST);
      // racks of practice arms by the gate onto the sand
      for (const s of [-4, 4]) p.set(AR.x - 12, BASE + 1, AR.z + s, B.RACK);
    },
  });
  ladderAt(out, AR_LADDER, 'arwintar');
  // where spectators sit: the middle tiers all round, clear of the tunnel, the stairs and the Imperial box
  const seats = [];
  for (let k = 1; k <= 4; k++) for (let a = 0; a < 360; a += 9) {
    const q = AR.qp + (k + 0.5) * (AR.qs - AR.qp) / 6, t = (a * Math.PI) / 180;
    const x = Math.round(AR.x + Math.cos(t) * q * AR.rx), z = Math.round(AR.z + Math.sin(t) * q * AR.rz), dx = x - AR.x, dz = z - AR.z;
    if ((dx < 0 && Math.abs(dz) <= 3) || Math.abs(dx) <= 2 || (dz < 0 && Math.abs(dx) <= 7)) continue;
    const T = arenaTop(arenaQ(x, z));
    if (T == null || T < BASE + 4 || T > BASE + 9) continue;
    if (!seats.some((s) => s.x === x && s.z === z)) seats.push({ x, y: T + 1, z });
  }
  // every place there is to sit in the six tiers, for the crowd (rpg/crowd.js seatPlan, game/stands.js): the Imperial
  // box is the court's
  const stands = [];
  for (let x = AR.x - AR.rx; x <= AR.x + AR.rx; x++) for (let z = AR.z - AR.rz; z <= AR.z + AR.rz; z++) {
    const q = arenaQ(x, z), dx = x - AR.x, dz = z - AR.z;
    if (q < AR.qp + 0.01 || q >= AR.qs - 0.01 || (dx < 0 && Math.abs(dz) <= 3) || Math.abs(dx) <= 2 || (dz < 0 && Math.abs(dx) <= 7 && q >= boxQ - 0.06)) continue;
    const T = arenaTop(q);
    stands.push({ x, y: T + 1, z, r: T - BASE - 4 });
  }
  out.meta.arena = {
    id: 'arwintar', stands, full: 150, ladder: AR_LADDER, floor: { x: AR.x, y: BASE + 1, z: AR.z }, fight: { x: AR.x - 3, y: BASE + 1, z: AR.z }, from: { x: AR.x + 3, z: AR.z },
    gate: { x: AR.x - AR.rx - 2, y: BASE + 1, z: AR.z - 4 }, out: { x: AR.x - AR.rx - 3, y: BASE + 1, z: AR.z + 1 }, seats,
  };
}

// The Imperial Magic Academy: its hall on a marble forecourt, and a round tower with a stair to the top.
function academyPlan(out) {
  const A = ACADEMY;
  out.push({
    id: 'arw_forecourt', bbox: [A.x0, BASE, A.z0, A.x1, BASE + 2, 169],
    paint(p) { p.cols(A.x0, A.z0, A.x1, 169, (x, z) => p.set(x, BASE, z, (x + z) % 4 === 0 ? B.STONEBRICK : B.MARBLE)); },
  });
  out.addBuilding([building({ id: 'arw_academy', kind: 'magic', place: 'arwintar', style: 'imperial', x: 121, z: 170, y: BASE, w: 15, d: 11, rot: 0, floors: 2 })]);
  const T = TOWER, x0 = Math.floor(T.x - T.r - 1), x1 = Math.ceil(T.x + T.r + 1), z0 = Math.floor(T.z - T.r - 1), z1 = Math.ceil(T.z + T.r + 1);
  const door = Math.PI; // the door faces west
  out.push({
    id: 'arw_tower', bbox: [x0, BASE - 1, z0, x1, T.top + 8, z1],
    paint(p) {
      p.cols(x0, z0, x1, z1, (x, z) => {
        const dx = x - T.x, dz = z - T.z, r = Math.hypot(dx, dz);
        if (r > T.r + 0.6) return;
        p.set(x, BASE, z, B.STONEBRICK);
        for (let y = BASE + 1; y <= T.top + 6; y++) p.set(x, y, z, 0);
        const ang = Math.atan2(dz, dx);
        if (r > T.r - 0.9) { // the wall, banded in marble, with slit windows
          for (let y = BASE + 1; y <= T.top; y++) p.set(x, y, z, (y - BASE) % 7 === 0 ? B.MARBLE : B.STONEBRICK);
          const slit = Math.abs(Math.sin(ang * 3)) < 0.18;
          if (slit) for (let y = BASE + 5; y < T.top; y += 6) p.set(x, y, z, B.GLASS);
          if (Math.abs(dz) <= 0.5 && dx < 0) for (let y = BASE + 1; y <= BASE + 3; y++) p.set(x, y, z, 0); // the door
          p.set(x, T.top + 1, z, (x + z) % 2 ? B.MARBLE : 0); // a parapet round the top
          return;
        }
        if (r < 1.3) { // the newel up the middle, lit every few turns
          for (let y = BASE + 1; y < T.top; y++) p.set(x, y, z, B.MARBLE);
          if (dx || dz) for (let y = BASE + 3; y < T.top - 2; y += 7) if ((y - BASE) % 14 === 3 ? dx : dz) p.set(x, y, z, B.LANTERN);
          if (!dx && !dz) { p.set(x, T.top, z, B.MARBLE); p.set(x, T.top + 1, z, B.CRYSTAL); }
          return;
        }
        // the stair: a step every cell round, a full turn every T.rise blocks up, from the door to the top
        // (small treads: world/stairs.js, going up the way that leads most nearly round, from the cell one step lower)
        const stepAt = (ex, ez) => { const e = Math.hypot(ex, ez); if (e < 1.3 || e > T.r - 0.9) return null; let a = Math.atan2(ez, ex) - door; while (a < 0) a += Math.PI * 2; while (a >= Math.PI * 2) a -= Math.PI * 2; return Math.floor((a / (Math.PI * 2)) * T.rise); };
        const s0 = stepAt(dx, dz), h0 = BASE + 1 + s0;
        const way = DIRS.map(([ax, az]) => [(ax * -dz + az * dx) / r, ax, az]).filter(([c, ax, az]) => { const b = c > 0.1 ? stepAt(dx - ax, dz - az) : null; return b != null && (s0 - b + T.rise) % T.rise === 1; }).sort((a, b) => b[0] - a[0])[0];
        let topStep = null;
        for (let y = h0; y < T.top; y += T.rise) { p.set(x, y, z, way ? stairTo(way[1], way[2], true) : B.STONEBRICK); topStep = y; }
        // the platform at the top, with a hole where the stair comes up through it
        if (topStep == null || topStep < T.top - 3) p.set(x, T.top, z, B.STONEBRICK);
      });
    },
  });
  out.meta.tower = { door: { x: T.x - 6, y: BASE + 1, z: T.z }, top: { x: T.x + 2, y: T.top + 1, z: T.z } };
}

// The coach station outside the West Gate, where the coaches from the Kingdom stop.
function coachPlan(out) {
  out.addBuilding([building({ id: 'arw_coach', kind: 'empty', place: 'arwintar', style: 'village', x: 14, z: 134, y: BASE, w: 9, d: 7, rot: 0 })]);
  out.push({
    id: 'arw_coachyard', bbox: [COACH.x0, BASE - 1, COACH.z0, COACH.x1, BASE + 8, COACH.z1],
    paint(p) {
      // hay on the floor of the coach house, either side of an aisle from the door (x 18) to the back wall: a bale
      // stood just inside the door, where a lintel overhead leaves no room to step up onto it
      p.cols(15, 135, 21, 139, (x, z) => { if ((x + z) % 3 === 0 && Math.abs(x - 18) > 1 && z > 135) p.set(x, BASE + 1, z, B.HAY); });
      // a coach of the Imperial post: a closed body on four wheels, a blue roof, a lamp by the box
      p.box(25, BASE + 1, 134, 29, BASE + 1, 134, B.FENCE);
      for (const [x, z] of [[26, 135], [29, 135], [26, 138], [29, 138]]) p.set(x, BASE + 1, z, B.LOG);
      p.box(26, BASE + 2, 135, 29, BASE + 3, 138, B.DARK_PLANKS);
      p.set(27, BASE + 3, 135, B.GLASS); p.set(28, BASE + 3, 138, B.GLASS);
      p.box(26, BASE + 4, 135, 29, BASE + 4, 138, B.WOOL_BLUE);
      p.set(30, BASE + 3, 135, B.LANTERN);
      for (let x = 10; x <= 34; x += 6) { p.set(x, BASE + 1, 132, B.FENCE); }
    },
  });
}

// Building sites on a grid between the avenues; a few become small gardens.
function lotsPlan(out) {
  const lots = [];
  for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) {
    const x0 = 40 + i * 14, z0 = 42 + j * 14, x1 = x0 + 10, z1 = z0 + 10;
    const cs = [[x0, z0], [x1, z0], [x0, z1], [x1, z1]];
    if (cs.some(([x, z]) => wallSD(x, z) > -6)) continue;
    if (Math.abs(x0 + 5 - CX) < 11 || Math.abs(z0 + 5 - CZ) < 11) continue; // the avenues
    if (cs.some(([x, z]) => Math.hypot(x - CX, z - CZ) < PLAZA_R + 5)) continue;
    const hit = (r) => x1 >= r.x0 - 2 && x0 <= r.x1 + 2 && z1 >= r.z0 - 2 && z0 <= r.z1 + 2;
    if ([PALACE, ACADEMY, INN, ARMOURY, BARRACKS, STORES].some(hit)) continue;
    if ([...cs, [x0 + 5, z0 + 5], [x0 + 5, z0], [x0 + 5, z1], [x0, z0 + 5], [x1, z0 + 5]].some(([x, z]) => arenaQ(x, z) < 1.12)) continue;
    lots.push({ x0, z0, cx: x0 + 5, cz: z0 + 5 });
  }
  let n = 0, gi = 0;
  for (const l of lots) {
    const hs = hash2(l.x0, l.z0, 23);
    if (hs < 0.1) { // a garden: lawn, two trees, flowers, a bench and a lamp
      const id = 'arw_garden_' + gi++, trees = [[l.x0 + 2, l.z0 + 3], [l.x0 + 8, l.z0 + 7]];
      out.push({
        id, bbox: [l.x0 - 4, BASE, l.z0 - 4, l.x0 + 14, BASE + 14, l.z0 + 14],
        paint(p) {
          p.cols(l.x0, l.z0, l.x0 + 10, l.z0 + 10, (x, z) => {
            p.set(x, BASE, z, B.GRASS);
            const r = hash2(x, z, 61);
            if (r < 0.09) p.set(x, BASE + 1, z, r < 0.045 ? B.FLOWER_RED : B.FLOWER_YELLOW); else if (r > 0.94) p.set(x, BASE + 1, z, B.TALLGRASS);
          });
          for (const [x, z] of trees) tree(p, x, BASE + 1, z, hash2(x, z, 2) < 0.5 ? 'oak' : 'birch', hash2(x, z, 4));
          p.box(l.x0 + 4, BASE + 1, l.z0 + 5, l.x0 + 6, BASE + 1, l.z0 + 5, B.BENCH);
          for (let y = BASE + 1; y <= BASE + 3; y++) p.set(l.x0 + 5, y, l.z0 + 7, B.DARK_PLANKS);
          p.set(l.x0 + 5, BASE + 4, l.z0 + 7, B.LANTERN);
        },
      });
      continue;
    }
    const w = 7 + Math.floor(hash2(l.x0, l.z0, 3) * 4), d = 7 + Math.floor(hash2(l.x0, l.z0, 4) * 4);
    const style = hs < 0.55 ? 'imperial' : hs < 0.85 ? 'imperialred' : 'townslate';
    const floors = hash2(l.x0, l.z0, 9) < 0.55 ? 2 : 1;
    const dxA = Math.abs(l.cx - CX), dzA = Math.abs(l.cz - CZ);
    const rot = dxA < dzA ? (l.cx > CX ? 3 : 1) : (l.cz > CZ ? 0 : 2);
    const sx = rot % 2 === 0 ? w : d, sz = rot % 2 === 0 ? d : w;
    const house = building({ id: 'arw_house_' + n++, kind: 'home', place: 'arwintar', style, floors, w, d, rot, y: BASE, x: l.x0 + Math.floor((11 - sx) / 2), z: l.z0 + Math.floor((11 - sz) / 2) });
    // no lamp post or avenue tree on the step or in the way of a front door: one stood on arw_house_6's doorstep
    const m = house.meta, ox = Math.sign(m.door.x - m.inside.x), oz = Math.sign(m.door.z - m.inside.z);
    const inFront = (q, wide) => { const ax = (q.x - m.door.x) * ox + (q.z - m.door.z) * oz, lat = Math.abs((q.x - m.door.x) * oz - (q.z - m.door.z) * ox); return ax >= 0 && ax <= 2 + wide && lat <= 1 + wide; };
    for (const [list, wide] of [[LAMPS, 0], [AVENUE_TREES, 1]]) for (let i = list.length - 1; i >= 0; i--) if (inFront(list[i], wide)) list.splice(i, 1);
    out.addBuilding([house]);
  }
}

function signsPlan(out) {
  const signs = [
    { x: CX + 5, z: CZ - 20, label: 'Signpost', text: 'The Central Plaza of Arwintar. North: the Imperial Palace. East: the Imperial Arena. South: the Imperial Magic Academy. West: the West Gate and the road to the Kingdom.' },
    { x: 150, z: 122, label: 'The Singing Apple Pavilion', text: 'The Singing Apple Pavilion. Rooms, wine, and a good table. Ask the innkeeper for a room.' },
    { x: 85, z: 133, label: 'The Imperial Armoury', text: 'The Imperial Armoury. Arms and armour of steel and mithril, made for the Emperor\'s knights and sold to anyone who can pay.' },
    { x: AR.x - AR.rx - 2, z: AR.z + 5, label: 'The Imperial Arena', text: 'The Imperial Arena. Bouts every day; challengers see the Master of the Arena at the gate. Fights are to submission. The Emperor\'s Games every fifteenth day.' },
    { x: 124, z: 168, label: 'The Imperial Magic Academy', text: 'The Imperial Magic Academy. Tomes, scrolls and mana potions from the registrar inside. The tower is open to visitors: mind the stair.' },
    { x: 24, z: 133, label: 'Imperial coach station', text: 'Imperial coach station. Coaches to the Kingdom leave by the West Road; ask the coachmaster. Walk on down the road to set out on foot.' },
    { x: GATE_X + 5, z: CZ - 4, label: 'The West Gate', text: 'Arwintar, capital of the Baharuth Empire, by the grace of His Majesty Jircniv Rune Farlord El Nix. Keep the peace within these walls.' },
  ];
  out.push({
    id: 'arw_signs', bbox: [0, BASE, 0, ARW.X - 1, BASE + 3, ARW.Z - 1],
    paint(p) { for (const s of signs) { if (s.x < p.x0 || s.x > p.x1 || s.z < p.z0 || s.z > p.z1) continue; p.set(s.x, BASE + 1, s.z, B.LOG); p.set(s.x, BASE + 2, s.z, B.SIGN); } },
  });
  for (const s of signs) out.interact.set(`${s.x},${BASE + 2},${s.z}`, { type: 'sign', text: s.text, label: s.label });
}

export function arwintarPlan() {
  const out = newPlan();
  groundPlan(out);
  out.addBuilding([
    building({ id: 'arw_inn', kind: 'inn', place: 'arwintar', style: 'imperialred', x: 146, z: 108, y: BASE, w: 14, d: 13, rot: 2, floors: 2 }),
    building({ id: 'arw_armoury', kind: 'smithy', place: 'arwintar', style: 'stone', x: 82, z: 135, y: BASE, w: 11, d: 9, rot: 0 }),
    building({ id: 'arw_barracks', kind: 'barracks', place: 'arwintar', style: 'stone', x: 44, z: 108, y: BASE, w: 11, d: 9, rot: 2 }),
    building({ id: 'arw_store_a', kind: 'warehouse', place: 'arwintar', style: 'townslate', x: 44, z: 140, y: BASE, w: 11, d: 9, rot: 0 }),
    building({ id: 'arw_store_b', kind: 'warehouse', place: 'arwintar', style: 'townslate', x: 60, z: 140, y: BASE, w: 11, d: 9, rot: 0 }),
  ]);
  palacePlan(out);
  arenaPlan(out);
  academyPlan(out);
  coachPlan(out);
  lotsPlan(out);
  signsPlan(out);
  const bar = out.buildings.arw_barracks;
  out.meta.arwintar = {
    center: { x: CX, y: BASE + 1, z: CZ + 12 },
    arrival: { x: 24, y: BASE + 1, z: CZ + 1 }, arrivalYaw: Math.PI / 2,
    jail: { x: bar.door.x, y: BASE + 1, z: bar.door.z + 2 },
    exitNote: 'The coach road home leaves by the West Gate.',
    landmarks: [
      { id: 'plaza', name: 'the Central Plaza and the market', short: 'Central Plaza', x: CX, z: CZ },
      { id: 'palace', name: 'the Imperial Palace', short: 'Imperial Palace', x: CX, z: PALACE.z1 },
      { id: 'arena', name: 'the Imperial Arena', short: 'Arena', x: AR.x - AR.rx, z: AR.z },
      { id: 'academy', name: 'the Imperial Magic Academy', short: 'Magic Academy', x: CX, z: 169 },
      { id: 'inn', name: 'the Singing Apple Pavilion', short: 'Singing Apple (inn)', x: 152, z: 121 },
      { id: 'armoury', name: 'the Imperial Armoury', short: 'Armoury', x: 87, z: 134 },
      { id: 'gate', name: 'the West Gate and the coach station', short: 'West Gate', x: GATE_X, z: CZ },
    ],
  };
  // where the city's people stroll and stand about by day (sim/npcs.js 'center' and 'field'): the middle of the
  // four avenues, clear of their trees and lamps, and the open ring of the plaza round the fountain
  const streets = [];
  for (const t of [-84, -74, -64, -54, -44, -34, -24, 24, 34, 44, 54]) for (const [x, z] of [[CX + t, CZ], [CX, CZ + t]]) {
    if (wallSD(x, z) > -6 || inRect(PALACE, x, z, 1) || inRect(ACADEMY, x, z, 1) || arenaQ(x, z) < 1.1) continue;
    streets.push({ x, y: BASE + 1, z });
  }
  for (const [dx, dz] of [[12, 0], [-12, 0], [0, 12], [0, -12], [15, 4], [-15, -4], [4, -15], [-4, 15]]) streets.push({ x: CX + dx, y: BASE + 1, z: CZ + dz });
  out.meta.arwintar.streets = streets;
  out.meta.posts = [
    { x: GATE_X + 6, y: BASE + 1, z: CZ - 6 }, { x: GATE_X + 6, y: BASE + 1, z: CZ + 6 },
    { x: CX - 8, y: BASE + 1, z: CZ - 21 }, { x: CX + 8, y: BASE + 1, z: CZ + 21 },
    { x: CX - 5, y: BASE + 1, z: PALACE.z1 + 4 }, { x: CX + 5, y: BASE + 1, z: PALACE.z1 + 4 },
    { x: AR.x - AR.rx - 3, y: BASE + 1, z: AR.z + 7 }, { x: CX + 6, y: BASE + 1, z: 164 },
  ];
  out.meta.coach = { work: { x: 18, y: BASE + 1, z: 131 } };
  out.meta.court = courtMeta();
  out.meta.palaceGate = { x: CX - 3, y: BASE + 1, z: PALACE.z1 + 3 }; // the Palace Secretary, who keeps the Emperor's list
  return mentorGrounds(out, 'arwintar');
}

// Where an audience happens (game/court.js): the garden gate and the pavilion doors that open for it, the throne,
// the foot of the dais, where the court stands, the way in, and the palace grounds you are shown out of afterwards.
function courtMeta() {
  const gates = [], P = PALACE, mz1 = 62, y = BASE + 1, dy = ADAIS.top + 1;
  for (let x = CX - 2; x <= CX + 2; x++) for (let k = 1; k <= 4; k++) gates.push({ x, y: BASE + k, z: P.z1, b: B.IRON_BARS });
  for (let x = CX - 1; x <= CX + 1; x++) for (let k = 1; k <= 4; k++) gates.push({ x, y: BASE + k, z: mz1 + 1, b: B.DARK_PLANKS });
  return {
    gates, grounds: { x0: P.x0, z0: P.z0, x1: P.x1, z1: P.z1 }, room: { ...HALL },
    throne: { ...ATHRONE }, foot: { x: CX, y, z: ASTEP.z1 + 2 }, stepZ: ASTEP.z0,
    usher: { x: CX + 2, y, z: P.z1 + 2 }, out: { x: CX, y, z: P.z1 + 6 },
    path: [{ x: CX, z: P.z1 + 1 }, { x: CX, z: P.z1 - 6 }, { x: CX, z: mz1 + 6 }, { x: CX, z: mz1 - 1 }, { x: CX, z: ASTEP.z1 + 6 }, { x: CX + 3, z: ASTEP.z1 + 8 }],
    spots: {
      baziwood: { x: ADAIS.x0 + 1, y, z: ADAIS.z1 + 2, yaw: 0.25 }, nimble: { x: ADAIS.x1 - 1, y, z: ADAIS.z1 + 2, yaw: -0.25 },
      fluder: { x: CX - 4, y: dy, z: ATHRONE.z + 1, yaw: 0.3 },
      guards: [[CX - 2, 56, Math.PI / 2], [CX + 2, 56, -Math.PI / 2], [CX - 2, 60, Math.PI / 2], [CX + 2, 60, -Math.PI / 2]].map(([x, z, yaw]) => ({ x, y, z, yaw })),
      nobles: [[120, 54, 1.3], [121, 58, 1.6], [136, 54, -1.3], [135, 58, -1.6]].map(([x, z, yaw]) => ({ x, y, z, yaw })),
    },
  };
}

// ------------------------------------------------------------------------------------------ the map screen
// A 256 x 256 picture of the city for the Map tab: roofs by colour, streets, the walls, the green outside.
export function cityMapImage(plan) {
  const N = ARW.X, img = new Uint8ClampedArray(N * N * 4);
  const roof = { imperial: [80, 140, 120], imperialred: [168, 76, 58], townslate: [86, 92, 110], stone: [120, 118, 112], village: [176, 150, 80] };
  const owner = new Int32Array(N * N).fill(-1), list = Object.values(plan.buildings);
  list.forEach((b, i) => { const [x0, , z0, x1, , z1] = b.bbox; for (let z = Math.max(0, z0 + 1); z <= Math.min(N - 1, z1 - 1); z++) for (let x = Math.max(0, x0 + 1); x <= Math.min(N - 1, x1 - 1); x++) owner[z * N + x] = i; });
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const sd = wallSD(x, z), q = arenaQ(x, z);
    let c;
    if (sd > 0.5) {
      const e = Math.min(x, z, N - 1 - x, N - 1 - z), t = treeSpot(x, z) && hash2(x >> 2, z >> 2, 7) < 0.08 + smoothstep(46, 12, e) * 0.6;
      c = onRoad(x, z) ? [176, 150, 100] : t ? [52, 92, 44] : [104 + (cityHeight(x, z) - BASE) * 3, 146, 70];
    } else if (sd > -3) c = [70, 70, 76];
    else if (q < AR.qf) c = [214, 194, 140];
    else if (q < 1) c = [150, 146, 140];
    else if (inRect(PALACE, x, z)) c = x >= 104 && x <= 152 && z >= 46 && z <= 66 && !(z > 62 && Math.abs(x - CX) > 7) ? [80, 140, 120] : Math.abs(x - CX) <= 2 ? [226, 222, 214] : [92, 138, 70];
    else if (Math.hypot(x - TOWER.x, z - TOWER.z) <= TOWER.r) c = [110, 110, 120];
    else if (owner[z * N + x] >= 0) c = roof[list[owner[z * N + x]].style] || [150, 120, 90];
    else if (Math.hypot(x - CX, z - CZ) <= PLAZA_R) c = Math.hypot(x - CX, z - CZ) < 5 ? [70, 120, 170] : [214, 210, 200];
    else if (Math.abs(x - CX) <= 3 || Math.abs(z - CZ) <= 3) c = [190, 186, 178];
    else c = [150, 148, 144];
    const i = (z * N + x) * 4;
    img[i] = c[0]; img[i + 1] = c[1]; img[i + 2] = c[2]; img[i + 3] = 255;
  }
  for (const t of TOWERS) for (let z = t.z - t.r; z <= t.z + t.r; z++) for (let x = t.x - t.r; x <= t.x + t.r; x++) { const i = (z * N + x) * 4; img[i] = 80; img[i + 1] = 130; img[i + 2] = 116; }
  return img;
}
