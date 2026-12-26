// Feo Jera, the capital of the Dwarf Kingdom: a map of its own that you walk once the mountain trail has brought
// you there (rpg/travel.js). From the books: the dwarves' capital in the Azerlisia Mountains since their old royal
// capital, Feo Berkana, was lost two hundred years ago; the Great Rift guards its western side, crossed only by a
// suspension bridge watched over by a fortress; the Regency Council governs from a council chamber in the city;
// the quagoa press on its tunnels. Everything you see is this game's: the trail up the valley, the rift's depth, the
// bridge's ropes, the garrison's walls and towers, the gate tunnel with its two carved statues, the great cavern
// with its pillars and the crystals in its roof, the market and its statue, the Hammer and Keg, the smiths' row
// and its furnace, the mushroom farm, the Council Chamber with its eight chairs and the empty throne, the houses,
// and the outer tunnels with their barricade.
import { mentorGrounds } from './grounds.js';
import { B } from '../data/blocks.js';
import { step } from './stairs.js';
import { WORLD } from './geo.js';
import { building, newPlan } from './structures.js';
import { tree } from './gen.js';
import { fbm, smoothstep, lerp, hash2 } from '../core/math.js';
import { MapCity, rect, inRect, rectDist, lotGrid, signs, marketStalls, paintStalls, stallMeta } from './citymap.js';

const { H } = WORLD;
export const FEO = { X: 224, Z: 160, base: 40 };
const SY = FEO.base, TRAIL_Z = 80;
// the Great Rift, north to south across the map: the chasm is x 62..74, its floor far below
export const RIFT = { x: 68, w: 6, floor: 10 };
const inRift = (x) => Math.abs(x - RIFT.x) <= RIFT.w + 0.5;
const RIFT_W = RIFT.x - RIFT.w - 1, RIFT_E = RIFT.x + RIFT.w + 1; // the columns on the brink, where the parapets stand
// the suspension bridge: a deck five wide, railings on its outer rows
export const BRIDGE = { z: TRAIL_Z, h: 2 };
const onBridge = (x, z) => inRift(x) && Math.abs(z - BRIDGE.z) <= BRIDGE.h;
// the crystal-cutters' stairs: one up each wall of the rift from its floor to the brink beside the bridge (the
// dwarves go down for the crystals; and whoever falls in has a way out), a step a block, landing at the brink through
// a gap in the parapet. West: up the west wall going south to the brink north of the bridge; east: up the east wall
// going north to the brink south of it.
const STAIRS = [
  { x: RIFT_W + 1, brink: RIFT_W, top: BRIDGE.z - BRIDGE.h - 1, dir: -1 }, // landing z 75..77, foot at z 45
  { x: RIFT_E - 1, brink: RIFT_E, top: BRIDGE.z + BRIDGE.h + 1, dir: 1 }, // landing z 83..85, foot at z 115
];
const STAIR_RISE = SY - RIFT.floor, LANDING = 3;
// the top of the stair (or its landing) in this column, or null: counted from the landing beside the bridge (level
// with the brink, three long) down the stair away from it
function stairTop(x, z) {
  for (const S of STAIRS) {
    if (x !== S.x) continue;
    const i = (z - S.top) * S.dir;
    if (i >= 0 && i < LANDING) return SY;
    if (i >= LANDING && i < LANDING + STAIR_RISE - 1) return SY - (i - LANDING + 1);
  }
  return null;
}
const stairGap = (x, z) => STAIRS.some((S) => x === S.brink && (z - S.top) * S.dir >= 0 && (z - S.top) * S.dir < LANDING);
// the garrison: a wall with its gate facing the bridge, the yard behind it, the mountain face beyond
const WALL = { x0: 79, x1: 81 }, GARR = rect(76, 54, 95, 106), YARD = rect(82, 57, 95, 103), FACE_X = 96;
const BARRACKS = rect(84, 60, 94, 68);
// the gate tunnel through the rock, and the great cavern it opens into
const TUNNEL = { x0: FACE_X, x1: 114, hw: 2, h: 6 };
export const CAVE = { cx: 165, cz: 80, rx: 54, rz: 58 };
export const caveE = (x, z) => Math.hypot((x - CAVE.cx) / CAVE.rx, (z - CAVE.cz) / CAVE.rz);
export const ceilAt = (x, z) => SY + 8 + Math.floor(16 * Math.sqrt(Math.max(0, 1 - caveE(x, z) ** 2)));
const MOUNT = SY + 34;
// the outer tunnels, north of the cavern, where the quagoa come
export const GALLERY = rect(150, 3, 180, 27);
const BARRICADE_Z = 12;
const MARKET = { x: 145, z: TRAIL_Z, r: 11 };
const INN = rect(138, 55, 151, 67);
export const CHAMBER = rect(186, 72, 198, 88);
const SMITHS = [128, 140, 152].map((x) => rect(x, 102, x + 8, 109));
const FURNACE = rect(164, 102, 168, 106);
const FARM = rect(148, 114, 182, 128);
const PILLARS = [[124, 64], [124, 96], [178, 60], [178, 100]].map(([x, z]) => ({ x, z }));
// the streets of the cavern: the gate road, the north road to the outer tunnels, the lane south from the market, the smiths' street
const onGateRoad = (x, z) => Math.abs(z - TRAIL_Z) <= 3 && x >= TUNNEL.x1 - 2 && x < CHAMBER.x0;
const onNorthRoad = (x, z) => Math.abs(x - CAVE.cx) <= 2 && z >= GALLERY.z1 - 4 && z <= TRAIL_Z;
const onLane = (x, z) => Math.abs(x - MARKET.x) <= 2 && z >= TRAIL_Z && z <= 99;
const onSmithStreet = (x, z) => Math.abs(z - 99) <= 2 && x >= 124 && x <= 172;
const onStreet = (x, z) => onGateRoad(x, z) || onNorthRoad(x, z) || onLane(x, z) || onSmithStreet(x, z);
const inTunnel = (x, z) => x >= TUNNEL.x0 && x <= TUNNEL.x1 && Math.abs(z - TRAIL_Z) <= TUNNEL.hw;
const inCave = (x, z) => caveE(x, z) < 1 || inRect(GALLERY, x, z);

// ------------------------------------------------------------------------------------------ the land
const onTrail = (x, z) => x < RIFT_W && Math.abs(z - TRAIL_Z) <= 2.4;
export function feoHeight(x, z) {
  if (inRift(x)) return RIFT.floor;
  const dz = Math.abs(z - TRAIL_Z);
  if (x < RIFT.x) { // the valley the trail comes up, between snowy slopes
    let h = SY + smoothstep(6, 44, dz) * 28 + (fbm(x / 22, z / 22, 3131, 3) - 0.5) * 8 * smoothstep(5, 22, dz);
    h += smoothstep(14, 2, x) * 6 * smoothstep(4, 12, dz);
    return Math.max(SY, Math.min(H - 4, h));
  }
  if (x < FACE_X) { // the brink, the garrison's ground, and the mountainside either side of it
    const out = Math.max(GARR.z0 - z, z - GARR.z1, 0);
    return Math.min(MOUNT, SY + smoothstep(0, 26, out) * 34 + (out > 2 ? (fbm(x / 9, z / 9, 3133, 2) - 0.5) * 6 : 0));
  }
  return Math.min(H - 3, MOUNT + (fbm(x / 30, z / 30, 3135, 3) - 0.5) * 6);
}
function treeSpot(x, z) { return x > 3 && z > 3 && z < FEO.Z - 4 && x < RIFT_W - 3 && Math.abs(z - TRAIL_Z) > 7 && feoHeight(x, z) < SY + 16; }
export function districtAt(x, z) {
  const P = 'Feo Jera: ';
  if (x < RIFT_W) return P + (Math.abs(z - TRAIL_Z) < 10 ? 'the mountain trail' : 'the mountainside');
  if (inRift(x)) return P + (onBridge(x, z) ? 'the bridge over the Great Rift' : 'the Great Rift');
  if (x < FACE_X) return P + (inRect(GARR, x, z) ? 'the garrison' : 'the mountainside');
  if (inTunnel(x, z)) return P + 'the gate tunnel';
  if (inRect(GALLERY, x, z) && caveE(x, z) >= 1) return P + 'the outer tunnels';
  if (caveE(x, z) >= 1) return P + 'the rock';
  if (inRect(CHAMBER, x, z, 1)) return P + 'the Council Chamber';
  if (Math.hypot(x - MARKET.x, z - MARKET.z) < MARKET.r + 3) return P + 'the market';
  if (inRect(INN, x, z, 1)) return P + 'the Hammer and Keg';
  if (z >= 96 && z <= 112 && x >= 124 && x <= 172) return P + 'the smiths\' row';
  if (inRect(FARM, x, z, 1)) return P + 'the mushroom farm';
  if (onGateRoad(x, z)) return P + 'the gate road';
  return P + (z < TRAIL_Z ? 'the north halls' : 'the south halls');
}

// ------------------------------------------------------------------------------------------ the plan
const LAMPS = [];
{
  const ok = (x, z) => !(Math.hypot(x - MARKET.x, z - MARKET.z) < MARKET.r + 2 || PILLARS.some((p) => Math.hypot(x - p.x, z - p.z) < 4) || [INN, CHAMBER, FURNACE, FARM, ...SMITHS].some((r) => inRect(r, x, z, 2)) || !(caveE(x, z) < 0.95));
  for (let x = TUNNEL.x1 + 2; x < CHAMBER.x0 - 2; x += 8) for (const s of [-4, 4]) if (ok(x, TRAIL_Z + s)) LAMPS.push({ x, z: TRAIL_Z + s });
  for (let z = GALLERY.z1 + 2; z < TRAIL_Z - 6; z += 8) for (const s of [-3, 3]) if (ok(CAVE.cx + s, z)) LAMPS.push({ x: CAVE.cx + s, z });
  for (let x = 126; x <= 170; x += 8) if (ok(x, 96)) LAMPS.push({ x, z: 96 });
}
const STALLS = marketStalls(MARKET.x, MARKET.z, 7);
const BARBER = { x: MARKET.x - 4, z: MARKET.z + 11 };

// The ground: the trail, the rift and its parapets, the garrison's ground, the rock of the mountain, and the cavern
// and its tunnels hollowed out of it.
function groundPlan(out) {
  out.push({
    id: 'feo_ground', bbox: [0, 0, 0, FEO.X - 1, H - 1, FEO.Z - 1],
    paint(p) {
      p.cols(p.x0, p.z0, p.x1, p.z1, (x, z) => {
        const h = Math.floor(feoHeight(x, z));
        // the parapets along the brink of the rift, save where the bridge comes in
        if ((x === RIFT_W || x === RIFT_E) && Math.abs(z - BRIDGE.z) > BRIDGE.h - 1 && !stairGap(x, z)) for (let y = h + 1; y <= h + 2; y++) p.set(x, y, z, y === h + 2 ? B.STONEBRICK : B.COBBLE);
        // the crystal-cutters' stairs up the rift's walls
        const st = stairTop(x, z);
        if (st != null) {
          for (let y = RIFT.floor + 1; y <= st; y++) p.set(x, y, z, y === st ? B.STONEBRICK : B.STONE);
          const S = STAIRS.find((q) => q.x === x), i = (z - S.top) * S.dir;
          // small treads up to the landing, with a rail along the drop (world/stairs.js)
          if (i >= LANDING - 1) { step(p, x, st, z, 0, -S.dir); p.set(x, st + 1, z, B.STAIR_RAIL); } else p.set(x, st + 1, z, B.BANISTER);
        }
        // crystals glimmer at the bottom of the rift
        if (inRift(x) && hash2(x, z, 3141) < 0.02) p.set(x, RIFT.floor + 1, z, B.CRYSTAL);
        if (inRect(GARR, x, z) && x > RIFT_E) p.set(x, SY, z, (x * 3 + z) % 7 === 0 ? B.GRAVEL : B.COBBLE);
        // hollows in the rock: the gate tunnel, the cavern, the outer tunnels
        if (inTunnel(x, z)) {
          p.set(x, SY, z, B.STONEBRICK);
          for (let y = SY + 1; y <= SY + TUNNEL.h; y++) p.set(x, y, z, 0);
          if (Math.abs(z - TRAIL_Z) === TUNNEL.hw && (x - TUNNEL.x0) % 6 === 3) p.set(x, SY + 4, z + Math.sign(z - TRAIL_Z), B.LANTERN);
        }
        if (inCave(x, z)) {
          const e = caveE(x, z), gal = e >= 1;
          const top = gal ? SY + 6 + (Math.abs(x - CAVE.cx) <= 3 ? 1 : 0) : ceilAt(x, z);
          for (let y = SY + 1; y <= top; y++) p.set(x, y, z, 0);
          p.set(x, top + 1, z, hash2(x, z, 811) < (gal ? 0.004 : 0.03) ? B.CRYSTAL : hash2(x, z, 812) < 0.3 ? B.DARKSTONE : B.STONE);
          let g = hash2(x, z, 813) < 0.08 ? B.GRAVEL : B.COBBLE;
          if (onStreet(x, z)) g = (x + z) % 4 ? B.STONEBRICK : B.COBBLE;
          const mr = Math.hypot(x - MARKET.x, z - MARKET.z);
          if (mr <= MARKET.r) g = Math.floor(mr) % 3 === 2 ? B.DARKSTONE : B.STONEBRICK;
          if (inRect(FARM, x, z)) g = B.DIRT;
          if (gal) g = hash2(x, z, 814) < 0.25 ? B.GRAVEL : B.STONE;
          p.set(x, SY, z, g);
        }
      });
      // the market's statue of a dwarf of old on its plinth, lamps at its corners, and lamps hung from the roof on chains
      if (inRect(rect(p.x0, p.z0, p.x1, p.z1), MARKET.x, MARKET.z, 4)) {
        p.box(MARKET.x - 1, SY + 1, MARKET.z - 1, MARKET.x + 1, SY + 1, MARKET.z + 1, B.DARKSTONE);
        p.set(MARKET.x, SY + 2, MARKET.z, B.STATUE); p.set(MARKET.x, SY + 3, MARKET.z, B.STATUE);
        for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.set(MARKET.x + dx, SY + 2, MARKET.z + dz, B.LANTERN);
      }
      for (const [dx, dz] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) {
        const x = MARKET.x + dx, z = MARKET.z + dz;
        if (x < p.x0 || x > p.x1 || z < p.z0 || z > p.z1) continue;
        for (let y = SY + 10; y <= ceilAt(x, z); y++) p.set(x, y, z, B.FENCE);
        p.set(x, SY + 9, z, B.LANTERN);
      }
      for (const l of LAMPS) if (l.x >= p.x0 && l.x <= p.x1 && l.z >= p.z0 && l.z <= p.z1) { for (let y = SY + 1; y <= SY + 3; y++) p.set(l.x, y, l.z, B.DARKSTONE); p.set(l.x, SY + 4, l.z, B.LANTERN); }
      // the pillars that hold up the roof, a lamp on each face
      for (const c of PILLARS) {
        if (c.x + 2 < p.x0 || c.x - 2 > p.x1 || c.z + 2 < p.z0 || c.z - 2 > p.z1) continue;
        p.box(c.x - 1, SY + 1, c.z - 1, c.x + 1, ceilAt(c.x, c.z) + 1, c.z + 1, B.STONEBRICK);
        p.box(c.x - 1, SY + 1, c.z - 1, c.x + 1, SY + 1, c.z + 1, B.DARKSTONE);
        for (const [dx, dz] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) p.set(c.x + dx, SY + 4, c.z + dz, B.LANTERN);
      }
      paintStalls(p, STALLS, SY, [B.WOOL_RED, B.DARK_PLANKS]);
      p.set(BARBER.x, SY + 1, BARBER.z, B.CHAIR); p.set(BARBER.x, SY + 1, BARBER.z + 1, B.BARREL);
    },
  });
  out.meta.market = { center: { x: MARKET.x, y: SY + 1, z: MARKET.z + 9 }, stalls: stallMeta(STALLS, SY), barber: { work: { x: BARBER.x + 1, y: SY + 1, z: BARBER.z }, chair: { x: BARBER.x, y: SY + 1, z: BARBER.z } } };
}

// The suspension bridge over the rift: a plank deck on ropes slung from posts at either brink.
function bridgePlan(out) {
  out.push({
    id: 'feo_bridge', bbox: [RIFT_W, SY - 2, BRIDGE.z - BRIDGE.h - 1, RIFT_E, SY + 6, BRIDGE.z + BRIDGE.h + 1],
    paint(p) {
      const span = RIFT_E - RIFT_W;
      for (let x = RIFT_W + 1; x < RIFT_E; x++) for (let z = BRIDGE.z - BRIDGE.h; z <= BRIDGE.z + BRIDGE.h; z++) {
        p.set(x, SY, z, (x + z) % 5 === 0 ? B.DARK_PLANKS : B.PLANKS);
        if (Math.abs(z - BRIDGE.z) === BRIDGE.h) {
          p.set(x, SY + 1, z, B.FENCE);
          // the hand-ropes droop from the posts toward the middle of the span
          const t = (x - RIFT_W) / span, y = SY + 1 + Math.round(3 * (1 - 4 * t * (1 - t)));
          if (y > SY + 1) p.set(x, y, z, B.FENCE);
        }
      }
      for (const x of [RIFT_W, RIFT_E]) for (const z of [BRIDGE.z - BRIDGE.h, BRIDGE.z + BRIDGE.h]) { for (let y = SY + 1; y <= SY + 4; y++) p.set(x, y, z, B.LOG); p.set(x, SY + 5, z, B.LANTERN); }
    },
  });
}

// The garrison: the wall facing the bridge with its gate and towers, the walls back to the mountain, the yard, and
// the mouth of the gate tunnel in the mountain's face between two carved statues.
function garrisonPlan(out) {
  const TOWERS = [{ x: 80, z: GARR.z0, r: 3, h: 14 }, { x: 80, z: GARR.z1, r: 3, h: 14 }, { x: 80, z: TRAIL_Z - 5, r: 2, h: 13, gate: true }, { x: 80, z: TRAIL_Z + 5, r: 2, h: 13, gate: true }];
  out.push({
    id: 'feo_garrison', bbox: [GARR.x0 - 4, SY - 1, GARR.z0 - 4, FACE_X + 1, SY + 20, GARR.z1 + 4],
    paint(p) {
      p.cols(GARR.x0 - 3, GARR.z0 - 3, FACE_X, GARR.z1 + 3, (x, z) => {
        const front = x >= WALL.x0 && x <= WALL.x1 && z >= GARR.z0 && z <= GARR.z1;
        const side = (z >= GARR.z0 && z <= GARR.z0 + 2 || z >= GARR.z1 - 2 && z <= GARR.z1) && x >= WALL.x0 && x < FACE_X;
        if (front || side) {
          const gate = front && Math.abs(z - TRAIL_Z) <= 2;
          for (let y = SY + 1; y <= SY + 9; y++) { if (gate && y <= SY + 5) continue; p.set(x, y, z, y <= SY + 1 ? B.COBBLE : y === SY + 9 ? B.DARKSTONE : B.STONEBRICK); }
          if ((x === WALL.x0 || z === GARR.z0 || z === GARR.z1) && (x + z) % 2 === 0) p.set(x, SY + 10, z, B.DARKSTONE);
          if (gate) p.set(x, SY, z, B.STONEBRICK);
        }
        for (const t of TOWERS) {
          const dx = x - t.x, dz = z - t.z, d = Math.hypot(dx, dz);
          if (d > t.r + 0.5) continue;
          for (let y = SY + 1; y <= SY + t.h; y++) p.set(x, y, z, y % 4 === 0 ? B.DARKSTONE : B.STONEBRICK);
          if (d > t.r - 0.6 && (x + z) % 2 === 0) p.set(x, SY + t.h + 1, z, B.DARKSTONE);
          if (t.gate && dx === -t.r && Math.abs(dz) <= 1) for (let y = SY + 6; y <= SY + 11; y++) p.set(x, y, z, dz ? B.WOOL_RED : B.GOLD); // a red banner, gold down the middle, facing the bridge
        }
      });
      // the mouth of the gate tunnel: a frame of dark stone, and a dwarf carved in the rock either side
      for (let z = TRAIL_Z - 3; z <= TRAIL_Z + 3; z++) for (let y = SY + 1; y <= SY + 7; y++) if (Math.abs(z - TRAIL_Z) === 3 || y === SY + 7) p.set(FACE_X, y, z, B.DARKSTONE);
      for (const z of [TRAIL_Z - 6, TRAIL_Z + 6]) { p.set(FACE_X - 1, SY + 1, z, B.DARKSTONE); for (let y = SY + 2; y <= SY + 5; y++) p.set(FACE_X - 1, y, z, B.STATUE); p.set(FACE_X - 1, SY + 6, z, B.LANTERN); }
      for (const z of [TRAIL_Z - 4, TRAIL_Z + 4]) for (const x of [WALL.x1 + 1, WALL.x0 - 1]) p.set(x, SY + 4, z, B.LANTERN);
    },
  });
}

// The Council Chamber, where the Regency Council sits: a stone hall, a long table and eight chairs, and at the back
// the throne of the dwarves' kings, empty (this game's furnishing).
function chamberPlan(out) {
  const C = CHAMBER;
  out.addBuilding([building({ id: 'feo_chamber', kind: 'empty', place: 'dwarves', style: 'dwarf', x: C.x0, z: C.z0, y: SY, w: C.z1 - C.z0 + 1, d: C.x1 - C.x0 + 1, rot: 3 })]);
  out.push({
    id: 'feo_chamber_furniture', bbox: [C.x0, SY, C.z0, C.x1, SY + 5, C.z1],
    paint(p) {
      const cz = TRAIL_Z;
      p.box(191, SY + 1, cz - 3, 192, SY + 1, cz + 3, B.TABLE);
      for (const z of [cz - 2, cz, cz + 2]) { p.set(190, SY + 1, z, B.CHAIR); p.set(193, SY + 1, z, B.CHAIR); }
      p.set(191, SY + 1, cz - 4, B.CHAIR); p.set(192, SY + 1, cz + 4, B.CHAIR);
      p.set(C.x1 - 1, SY + 1, cz, B.GOLD); p.set(C.x1 - 1, SY + 2, cz, B.CHAIR); // the throne, kept empty
      for (const z of [cz - 2, cz + 2]) for (let y = SY + 2; y <= SY + 4; y++) p.set(C.x1 - 1, y, z, B.WOOL_RED);
      for (const z of [C.z0 + 2, C.z0 + 3, C.z1 - 3, C.z1 - 2]) { p.set(C.x1 - 1, SY + 1, z, B.BOOKSHELF); p.set(C.x1 - 1, SY + 2, z, B.BOOKSHELF); }
      for (const [x, z] of [[C.x0 + 2, C.z0 + 1], [C.x1 - 2, C.z0 + 1], [C.x0 + 2, C.z1 - 1], [C.x1 - 2, C.z1 - 1]]) p.set(x, SY + 3, z, B.LANTERN);
    },
  });
}

// The smiths' row: three forges side by side, and the great furnace beside them, its fire behind bars.
function smithsPlan(out) {
  out.addBuilding(SMITHS.map((r, i) => building({ id: 'feo_smith_' + i, kind: 'smithy', place: 'dwarves', style: 'dwarf', x: r.x0, z: r.z0, y: SY, w: 9, d: 8, rot: 0 })));
  const F = FURNACE;
  out.push({
    id: 'feo_furnace', bbox: [F.x0 - 1, SY - 1, F.z0 - 1, F.x1 + 1, SY + 14, F.z1 + 1],
    paint(p) {
      for (let x = F.x0; x <= F.x1; x++) for (let z = F.z0; z <= F.z1; z++) {
        const rim = x === F.x0 || x === F.x1 || z === F.z0 || z === F.z1;
        if (!rim) { p.set(x, SY, z, B.LAVA); p.set(x, SY - 1, z, B.STONE); continue; }
        for (let y = SY + 1; y <= SY + 2; y++) p.set(x, y, z, z === F.z0 && x > F.x0 && x < F.x1 ? B.IRON_BARS : B.STONEBRICK);
        for (let y = SY + 3; y <= SY + 5; y++) p.set(x, y, z, B.DARKSTONE);
      }
      // the chimney up into the roof
      for (let y = SY + 6; y <= ceilAt(F.x0 + 2, F.z0 + 2) + 1; y++) for (let x = F.x0 + 1; x <= F.x1 - 1; x++) for (let z = F.z0 + 1; z <= F.z1 - 1; z++) if (x !== F.x0 + 2 || z !== F.z0 + 2) p.set(x, y, z, B.DARKSTONE);
    },
  });
}

// The mushroom farm: beds of dark earth with mushrooms in rows, fenced, with lamps.
function farmPlan(out) {
  const F = FARM;
  out.push({
    id: 'feo_farm', bbox: [F.x0, SY, F.z0, F.x1, SY + 4, F.z1],
    paint(p) {
      p.cols(F.x0, F.z0, F.x1, F.z1, (x, z) => {
        const edge = x === F.x0 || x === F.x1 || z === F.z0 || z === F.z1;
        if (edge) { if (!(z === F.z0 && Math.abs(x - MARKET.x - 18) <= 1)) p.set(x, SY + 1, z, B.FENCE); return; }
        if ((z - F.z0) % 3 === 0) { p.set(x, SY, z, B.COBBLE); return; } // the paths between the beds
        p.set(x, SY, z, B.MUD);
        if (hash2(x, z, 4441) < 0.7) p.set(x, SY + 1, z, B.MUSHROOM);
      });
      for (let x = F.x0 + 4; x < F.x1; x += 10) for (const z of [F.z0 + 3, F.z1 - 2]) { p.set(x, SY + 1, z, B.DARKSTONE); p.set(x, SY + 2, z, B.LANTERN); }
    },
  });
}

// The outer tunnels: a gallery of rough rock north of the cavern, a barricade across it with a gap the guards hold,
// and the dark tunnel beyond, where the quagoa come from.
function galleryPlan(out) {
  const G = GALLERY;
  out.push({
    id: 'feo_gallery', bbox: [G.x0, SY, G.z0, G.x1, SY + 8, G.z1],
    paint(p) {
      for (let x = G.x0 + 1; x < G.x1; x++) {
        if (Math.abs(x - CAVE.cx) <= 2) continue;
        p.set(x, SY + 1, BARRICADE_Z, (x % 3) === 0 ? B.CRATE : B.LOG);
        if (x % 2 === 0) p.set(x, SY + 2, BARRICADE_Z, B.FENCE);
      }
      for (const x of [CAVE.cx - 3, CAVE.cx + 3]) { p.set(x, SY + 2, BARRICADE_Z, B.LOG); p.set(x, SY + 3, BARRICADE_Z, B.LANTERN); }
      for (const x of [G.x0 + 3, G.x1 - 3]) { p.set(x, SY + 1, BARRICADE_Z + 4, B.DARKSTONE); p.set(x, SY + 2, BARRICADE_Z + 4, B.LANTERN); }
    },
  });
}

function lotsPlan(out) {
  const avoid = [INN, CHAMBER, FURNACE, FARM, ...SMITHS];
  const lots = lotGrid(TUNNEL.x1 + 4, 26, 218, 136, 13, 11, (l) => {
    const cs = [[l.x0, l.z0], [l.x1, l.z0], [l.x0, l.z1], [l.x1, l.z1]];
    if (cs.some(([x, z]) => caveE(x, z) > 0.84)) return false;
    if (Math.abs(l.cz - TRAIL_Z) < 9) return false;
    if (l.x1 >= CAVE.cx - 4 && l.x0 <= CAVE.cx + 4 && l.cz < TRAIL_Z + 4) return false;
    if (l.x1 >= MARKET.x - 4 && l.x0 <= MARKET.x + 4 && l.cz > TRAIL_Z - 4 && l.cz < 104) return false;
    if (l.z1 >= 95 && l.z0 <= 103 && l.x1 >= 122 && l.x0 <= 174) return false;
    if (cs.some(([x, z]) => Math.hypot(x - MARKET.x, z - MARKET.z) < MARKET.r + 4)) return false;
    if (PILLARS.some((c) => rectDist(l, c.x, c.z) < 4)) return false;
    return !avoid.some((r) => l.x1 >= r.x0 - 2 && l.x0 <= r.x1 + 2 && l.z1 >= r.z0 - 2 && l.z0 <= r.z1 + 2);
  });
  let n = 0;
  for (const l of lots) {
    const w = 7 + Math.floor(hash2(l.x0, l.z0, 3) * 4), d = 7 + Math.floor(hash2(l.x0, l.z0, 4) * 3);
    const floors = caveE(l.cx, l.cz) < 0.6 && hash2(l.x0, l.z0, 9) < 0.45 ? 2 : 1;
    const rot = l.cz < TRAIL_Z ? 2 : 0;
    const sx = rot % 2 === 0 ? w : d, sz = rot % 2 === 0 ? d : w;
    out.addBuilding([building({ id: 'feo_house_' + n++, kind: 'home', place: 'dwarves', style: hash2(l.x0, l.z0, 7) < 0.8 ? 'dwarf' : 'stone', floors, w, d, rot, y: SY, x: l.x0 + Math.floor((11 - sx) / 2), z: l.z0 + Math.floor((11 - sz) / 2) })]);
  }
}

export function feoPlan() {
  const out = newPlan();
  groundPlan(out);
  bridgePlan(out);
  garrisonPlan(out);
  out.addBuilding([
    building({ id: 'feo_barracks', kind: 'barracks', place: 'dwarves', style: 'dwarf', x: BARRACKS.x0, z: BARRACKS.z0, y: SY, w: 11, d: 9, rot: 2 }),
    building({ id: 'feo_inn', kind: 'inn', place: 'dwarves', style: 'dwarf', x: INN.x0, z: INN.z0, y: SY, w: 14, d: 13, rot: 2, floors: 2 }),
  ]);
  chamberPlan(out);
  smithsPlan(out);
  farmPlan(out);
  galleryPlan(out);
  lotsPlan(out);
  signs(out, 'feo_signs', [
    { x: 30, z: TRAIL_Z - 4, label: 'Waymark', text: 'Feo Jera, the Dwarf Kingdom. East: the bridge over the Great Rift and the garrison. Keep to the bridge.' },
    { x: 84, z: TRAIL_Z - 4, label: 'The garrison', text: 'Feo Jera\'s garrison holds the bridge. Visitors are welcome inside; the gatewarden will see you on your way home.' },
    { x: TUNNEL.x1 + 3, z: TRAIL_Z - 5, label: 'Signpost', text: 'Feo Jera. Ahead: the market and the Council Chamber. North: the outer tunnels. South: the smiths\' row and the farm. The Hammer and Keg is on the market\'s north side.' },
    { x: INN.x0 + 3, z: INN.z1 + 3, label: 'The Hammer and Keg', text: 'The Hammer and Keg. Ale, a bed, and no questions about your beard or the lack of one.' },
    { x: CHAMBER.x0 - 3, z: TRAIL_Z - 5, label: 'The Council Chamber', text: 'The Council Chamber, where the Regency Council governs the Dwarf Kingdom.' },
    { x: CAVE.cx + 4, z: GALLERY.z1 + 2, label: 'The outer tunnels', text: 'The outer tunnels. The quagoa come up them at night. The Council pays a bounty for every band driven back: ask the warden at the barricade.' },
    { x: 124, z: 97, label: 'The smiths\' row', text: 'The smiths\' row. The master smith works every metal, adamantite too.' },
  ], SY, FEO.X, FEO.Z);
  const bar = out.buildings.feo_barracks;
  out.meta.dwarves = {
    center: { x: MARKET.x, y: SY + 1, z: MARKET.z - 9 },
    arrival: { x: 20, y: SY + 1, z: TRAIL_Z + 1 }, arrivalYaw: Math.PI / 2, // facing east, up the trail to the rift
    jail: { x: bar.door.x + 2, y: SY + 1, z: bar.door.z },
    exitNote: 'The mountain trail home leads west, back over the bridge across the Great Rift.',
    landmarks: [
      { id: 'market', name: 'the market', short: 'Market', x: MARKET.x, z: MARKET.z },
      { id: 'chamber', name: 'the Council Chamber', short: 'Council Chamber', x: CHAMBER.x0, z: TRAIL_Z },
      { id: 'inn', name: 'the Hammer and Keg', short: 'Hammer and Keg (inn)', x: INN.x0 + 7, z: INN.z1 + 1 },
      { id: 'smiths', name: 'the smiths\' row', short: 'Smiths', x: 144, z: 99 },
      { id: 'tunnels', name: 'the outer tunnels', short: 'Outer tunnels', x: CAVE.cx, z: BARRICADE_Z + 4 },
      { id: 'bridge', name: 'the bridge over the Great Rift', short: 'Bridge', x: RIFT.x, z: TRAIL_Z },
      { id: 'garrison', name: 'the garrison', short: 'Garrison', x: 88, z: TRAIL_Z },
    ],
  };
  const streets = [];
  for (let x = TUNNEL.x1 + 4; x < CHAMBER.x0 - 2; x += 9) if (Math.hypot(x - MARKET.x, 0) > 4) streets.push({ x, y: SY + 1, z: TRAIL_Z });
  for (let z = GALLERY.z1 + 1; z < TRAIL_Z - 4; z += 9) streets.push({ x: CAVE.cx, y: SY + 1, z });
  for (let x = 128; x <= 170; x += 7) streets.push({ x, y: SY + 1, z: 99 });
  out.meta.dwarves.streets = streets;
  out.meta.posts = [
    { x: 77, y: SY + 1, z: TRAIL_Z - 3 }, { x: 77, y: SY + 1, z: TRAIL_Z + 3 },
    { x: 86, y: SY + 1, z: TRAIL_Z - 4 }, { x: 86, y: SY + 1, z: TRAIL_Z + 4 },
    { x: TUNNEL.x1 + 3, y: SY + 1, z: TRAIL_Z - 3 }, { x: TUNNEL.x1 + 3, y: SY + 1, z: TRAIL_Z + 3 }, // beside the first lamps, not on them
    { x: CHAMBER.x0 - 2, y: SY + 1, z: TRAIL_Z - 4 }, { x: CHAMBER.x0 - 2, y: SY + 1, z: TRAIL_Z + 4 },
    { x: CAVE.cx - 4, y: SY + 1, z: BARRICADE_Z + 2 }, { x: CAVE.cx + 4, y: SY + 1, z: BARRICADE_Z + 2 },
  ];
  out.meta.coach = { work: { x: 88, y: SY + 1, z: TRAIL_Z + 6 } }; // the gatewarden: no coach comes up the mountain
  out.meta.chamber = { clerk: { x: CHAMBER.x0 + 2, y: SY + 1, z: TRAIL_Z - 3 }, door: out.buildings.feo_chamber.door };
  out.meta.tunnels = { warden: { x: CAVE.cx - 2, y: SY + 1, z: BARRICADE_Z + 5 }, fight: { x: CAVE.cx, y: SY + 1, z: BARRICADE_Z + 3 }, from: { x: CAVE.cx, z: BARRICADE_Z - 6 }, yaw: Math.PI };
  return mentorGrounds(out, 'dwarves');
}

// ------------------------------------------------------------------------------------------ the map screen
export function feoMapImage(plan) {
  const NX = FEO.X, NZ = FEO.Z, img = new Uint8ClampedArray(NX * NZ * 4);
  const owner = new Int32Array(NX * NZ).fill(-1), list = Object.values(plan.buildings);
  list.forEach((b, i) => { const [x0, , z0, x1, , z1] = b.bbox; for (let z = Math.max(0, z0 + 1); z <= Math.min(NZ - 1, z1 - 1); z++) for (let x = Math.max(0, x0 + 1); x <= Math.min(NX - 1, x1 - 1); x++) owner[z * NX + x] = i; });
  for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) {
    let c;
    const h = feoHeight(x, z);
    if (inRift(x)) c = onBridge(x, z) ? [150, 110, 60] : [20, 18, 24];
    else if (x < RIFT.x) c = onTrail(x, z) ? [176, 150, 100] : h > SY + 14 ? [232, 236, 240] : h > SY + 6 ? [128, 126, 120] : [100, 140, 70];
    else if (owner[z * NX + x] >= 0) c = [92, 88, 84];
    else if (inRect(GARR, x, z)) c = [150, 146, 138];
    else if (inTunnel(x, z) || inCave(x, z)) {
      c = [118, 112, 104];
      if (onStreet(x, z)) c = [150, 144, 132];
      if (Math.hypot(x - MARKET.x, z - MARKET.z) <= MARKET.r) c = [170, 150, 110];
      if (inRect(FARM, x, z)) c = [96, 70, 52];
      if (inRect(FURNACE, x, z)) c = [226, 86, 28];
    } else c = h > MOUNT - 1 ? [214, 218, 224] : [70, 68, 66];
    const i = (z * NX + x) * 4;
    img[i] = c[0]; img[i + 1] = c[1]; img[i + 2] = c[2]; img[i + 3] = 255;
  }
  return img;
}

export class FeoJeraGenerator extends MapCity {
  constructor(flags = {}) {
    super({
      region: 'dwarves', X: FEO.X, Z: FEO.Z, flags, plan: feoPlan(), seed: 37,
      height: feoHeight, treeSpot, treeKind: () => 'pine',
      top: (x, z, h) => (inRift(x) ? B.STONE : onTrail(x, z) ? B.PATH : h > SY + 14 ? B.SNOW : h > SY + 6 ? (hash2(x, z, 17) < 0.4 ? B.GRAVEL : B.STONE) : x < RIFT.x ? B.GRASS : B.STONE),
      // the mountain is rock through and through, with veins of iron in it
      under: (x, z, y, h) => (x < RIFT_W && y >= h - 3 ? B.DIRT : hash2(x * 31 + y, z, 913) < 0.015 ? B.IRON_ORE : B.STONE),
      wild: (x, z) => x < RIFT_W - 1 && !onTrail(x, z),
      inside: (x, z) => x > RIFT_E,
      district: districtAt,
      exit: (x, z) => x < 11 && Math.abs(z - TRAIL_Z) < 7, // the map stops you 8 short of its edge (MapCity.margin)
      exitLabel: 'Travel: the mountain trail back down',
      image: feoMapImage,
    });
  }
  // under the mountain: the gate tunnel, the cavern and the outer tunnels, where no sky shows and only lamps,
  // crystals and forges give light (game/game.js envUpdate darkens the fog and the light on people there)
  underground(x, z) { return x >= FACE_X && (inTunnel(x, z) || inCave(x, z)); }
}
