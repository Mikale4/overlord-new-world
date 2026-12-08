// Feo Berkana, the dwarves' old royal capital, lost two hundred years ago: a map of its own that you are brought into
// with the Sorcerer King's expedition (game/berkana.js), the way the Tomb's map is (world/tomb.js). From the books
// (volume 11): the city lies under the mountains beyond the quagoa's tunnels; the quagoa clans, made one by their
// lord Pe Riyuro, hold it; the frost dragons under Olasird'arc Haylilyal hold its royal palace; his son Hejinmal keeps
// to a room of the palace with the dwarves' old books. Everything you see is this game's: the road in, the broken
// gate and its fallen statue, the avenue, the square, the ruined halls, the quagoa's camp in the east quarter with its
// fires, bones and heaps of ore, the palace's hall cut into the rock with its pillars, throne, frost and hoard, and the
// room of books off its west side.
import { B } from '../data/blocks.js';
import { WORLD } from './geo.js';
import { newPlan } from './structures.js';
import { fbm, hash2 } from '../core/math.js';
import { MapCity, rect, inRect, lotGrid } from './citymap.js';

const { H } = WORLD;
export const BERK = { X: 192, Z: 200, base: 40 };
const SY = BERK.base, MOUNT = SY + 34;
// the road in from the quagoa's tunnels (the way from Feo Jera), and the city's gate at its head
export const ROAD = { x: 96, z0: 160, z1: 199, hw: 3, h: 6 };
export const GATE_Z = 158;
// the cavern the city fills
export const CAVE = { cx: 96, cz: 100, rx: 74, rz: 58 };
const caveE = (x, z) => Math.hypot((x - CAVE.cx) / CAVE.rx, (z - CAVE.cz) / CAVE.rz);
const ceilAt = (x, z) => SY + 9 + Math.floor(18 * Math.sqrt(Math.max(0, 1 - caveE(x, z) ** 2)));
export const SQUARE = { x: 96, z: 104, r: 12 };
// the quagoa's camp in the east quarter
export const CAMP = rect(124, 86, 158, 118);
export const CAMP_C = { x: 141, z: 102 };
// the street from the square east to the camp
export const EAST_ST = { z: 102, x0: 108, x1: 124 };
const onEastSt = (x, z) => Math.abs(z - EAST_ST.z) <= 2 && x >= EAST_ST.x0 && x <= EAST_ST.x1;
// the royal palace: its hall cut north into the rock from the cavern, and the room of books off its west side
export const HALL = rect(74, 10, 118, 44);
const HALL_TOP = SY + 16;
export const LIBRARY = rect(56, 14, 72, 32);
const LIB_TOP = SY + 9;
const LIB_DOOR = { z0: 20, z1: 25, h: 7 }; // through the hall's west wall
const HALL_DOOR = { hw: 4, h: 10 }; // the great door in the facade, on the avenue
export const DAIS = rect(86, 11, 106, 16);
export const THRONE = { x: 96, z: 12 };
const PILLARS = [];
for (const x of [83, 109]) for (const z of [18, 26, 34, 41]) PILLARS.push({ x, z });
const onAvenue = (x, z) => Math.abs(x - ROAD.x) <= 3 && z >= HALL.z1 && z <= GATE_Z;
const inRoad = (x, z) => Math.abs(x - ROAD.x) <= ROAD.hw && z >= ROAD.z0 - 2 && z <= ROAD.z1;
const inCave = (x, z) => caveE(x, z) < 1;
const inHall = (x, z) => inRect(HALL, x, z);
const inLib = (x, z) => inRect(LIBRARY, x, z);
const inLibDoor = (x, z) => x > LIBRARY.x1 && x < HALL.x0 + 1 && z >= LIB_DOOR.z0 && z <= LIB_DOOR.z1;

// ------------------------------------------------------------------------------------------ the land
// rock through and through: the hollows are cut out of it (groundPlan)
export function berkHeight(x, z) { return Math.min(H - 3, MOUNT + (fbm(x / 30, z / 30, 4135, 3) - 0.5) * 6); }
export function districtAt(x, z) {
  const P = 'Feo Berkana: ';
  if (inRoad(x, z) && z > GATE_Z + 1) return P + 'the road from Feo Jera';
  if (Math.abs(z - GATE_Z) <= 2 && Math.abs(x - ROAD.x) <= 5) return P + 'the great gate';
  if (inLib(x, z) || inLibDoor(x, z)) return P + 'a room full of books, in the royal palace';
  if (inHall(x, z)) return P + (inRect(DAIS, x, z, 1) ? 'the throne, in the royal palace' : 'the hall of the royal palace');
  if (!inCave(x, z)) return P + 'the rock';
  if (inRect(CAMP, x, z, 2)) return P + 'the quagoa\'s camp';
  if (Math.hypot(x - SQUARE.x, z - SQUARE.z) < SQUARE.r + 2) return P + 'the old square';
  if (onAvenue(x, z)) return P + 'the royal avenue';
  return P + (x < CAVE.cx ? 'the ruined halls of the west quarter' : 'the ruined halls of the east quarter');
}

// ------------------------------------------------------------------------------------------ the plan
// The hollows: the road in, the cavern and its streets, the palace's hall and the room of books.
function groundPlan(out) {
  out.push({
    id: 'berk_ground', bbox: [0, 0, 0, BERK.X - 1, H - 1, BERK.Z - 1],
    paint(p) {
      p.cols(p.x0, p.z0, p.x1, p.z1, (x, z) => {
        if (inRoad(x, z)) {
          p.set(x, SY, z, (x + z) % 3 ? B.STONEBRICK : B.COBBLE);
          for (let y = SY + 1; y <= SY + ROAD.h; y++) p.set(x, y, z, 0);
          if (Math.abs(x - ROAD.x) === ROAD.hw && z % 9 === 4 && z > GATE_Z + 3) p.set(x + Math.sign(x - ROAD.x), SY + 4, z, B.CRYSTAL); // crystals in the walls, the road's only light
        }
        if (inCave(x, z)) {
          const top = ceilAt(x, z);
          for (let y = SY + 1; y <= top; y++) p.set(x, y, z, 0);
          p.set(x, top + 1, z, hash2(x, z, 911) < 0.025 ? B.CRYSTAL : hash2(x, z, 912) < 0.3 ? B.DARKSTONE : B.STONE);
          let g = hash2(x, z, 913) < 0.12 ? B.GRAVEL : B.COBBLE;
          if (onAvenue(x, z) || onEastSt(x, z)) g = (x + z) % 4 ? B.STONEBRICK : B.COBBLE;
          const sr = Math.hypot(x - SQUARE.x, z - SQUARE.z);
          if (sr <= SQUARE.r) g = Math.floor(sr) % 4 === 3 ? B.DARKSTONE : B.STONEBRICK;
          if (inRect(CAMP, x, z)) g = hash2(x, z, 914) < 0.3 ? B.DIRT : hash2(x, z, 915) < 0.2 ? B.GRAVEL : B.MUD;
          p.set(x, SY, z, g);
        }
        // the hall: its walls of dressed stone, its floor furred with frost where the dragons lie
        // (not the row in front of it: the facade with its great door is the hall's south wall, on the avenue)
        if (inRect(HALL, x, z, 1) && z <= HALL.z1) {
          const wall = !inHall(x, z) || x === HALL.x0 || x === HALL.x1 || z === HALL.z0;
          if (wall) { for (let y = SY; y <= HALL_TOP + 1; y++) p.set(x, y, z, y % 5 === 0 ? B.DARKSTONE : B.STONEBRICK); }
          else {
            for (let y = SY + 1; y <= HALL_TOP; y++) p.set(x, y, z, 0);
            p.set(x, HALL_TOP + 1, z, B.DARKSTONE);
            p.set(x, SY, z, hash2(x, z, 921) < 0.22 ? B.ICE : (x + z) % 2 ? B.MARBLE : B.STONEBRICK);
          }
        }
        // the room of books, and the wide way through to it from the hall
        if (inRect(LIBRARY, x, z, 1)) {
          const wall = !inLib(x, z) || x === LIBRARY.x0 || z === LIBRARY.z0 || z === LIBRARY.z1;
          if (wall) { for (let y = SY; y <= LIB_TOP + 1; y++) p.set(x, y, z, B.STONEBRICK); }
          else { for (let y = SY + 1; y <= LIB_TOP; y++) p.set(x, y, z, 0); p.set(x, SY, z, (x * 3 + z) % 5 ? B.DARK_PLANKS : B.PLANKS); p.set(x, LIB_TOP + 1, z, B.STONEBRICK); }
        }
        if (inLibDoor(x, z)) { p.set(x, SY, z, B.STONEBRICK); for (let y = SY + 1; y <= SY + LIB_DOOR.h; y++) p.set(x, y, z, 0); }
      });
    },
  });
}

// The great gate at the head of the road: a frame of dark stone, one carved king still standing at its side and the
// other fallen across the cobbles.
function gatePlan(out) {
  out.push({
    id: 'berk_gate', bbox: [ROAD.x - 8, SY, GATE_Z - 6, ROAD.x + 8, SY + 12, GATE_Z + 2],
    paint(p) {
      for (let x = ROAD.x - 5; x <= ROAD.x + 5; x++) for (let y = SY + 1; y <= SY + 9; y++) {
        const side = Math.abs(x - ROAD.x) >= 4, lintel = y >= SY + 8;
        if (!(side || lintel)) continue;
        if (lintel && hash2(x, y, 931) < 0.25) continue; // broken
        p.set(x, y, GATE_Z, y === SY + 9 ? B.DARKSTONE : B.STONEBRICK);
      }
      // the king that still stands, west of the gate, and the one that fell, lying east of the road
      p.set(ROAD.x - 7, SY + 1, GATE_Z - 2, B.DARKSTONE);
      for (let y = SY + 2; y <= SY + 5; y++) p.set(ROAD.x - 7, y, GATE_Z - 2, B.STATUE);
      p.set(ROAD.x + 7, SY + 1, GATE_Z - 2, B.DARKSTONE);
      for (let z = GATE_Z - 6; z <= GATE_Z - 3; z++) p.set(ROAD.x + 6, SY + 1, z, B.STATUE);
      p.set(ROAD.x + 5, SY + 1, GATE_Z - 4, B.ROCKS); p.set(ROAD.x + 7, SY + 1, GATE_Z - 5, B.ROCKS);
    },
  });
}

// The old square: the plinth of a statue of a dwarf king, the statue broken off it and lying in pieces, and the
// pillars that hold up the roof.
function squarePlan(out) {
  const S = SQUARE;
  out.push({
    id: 'berk_square', bbox: [S.x - S.r - 2, SY, S.z - S.r - 2, S.x + S.r + 2, SY + 30, S.z + S.r + 2],
    paint(p) {
      p.box(S.x - 1, SY + 1, S.z - 1, S.x + 1, SY + 1, S.z + 1, B.DARKSTONE);
      p.set(S.x, SY + 2, S.z, B.STATUE);
      for (const [dx, dz] of [[3, 2], [4, 3], [5, 3], [-3, -4]]) p.set(S.x + dx, SY + 1, S.z + dz, B.STATUE);
      for (const [dx, dz] of [[2, -3], [-4, 2], [6, 1]]) p.set(S.x + dx, SY + 1, S.z + dz, B.ROCKS);
      for (const [dx, dz] of [[-10, -10], [10, -10], [-10, 10], [10, 10]]) {
        const x = S.x + dx, z = S.z + dz;
        p.box(x - 1, SY + 1, z - 1, x + 1, ceilAt(x, z) + 1, z + 1, B.STONEBRICK);
        p.box(x - 1, SY + 1, z - 1, x + 1, SY + 1, z + 1, B.DARKSTONE);
      }
    },
  });
}

// The quagoa's camp: their fires, the bones of what they ate, the ore they eat too, heaped up, and their sleeping
// heaps of sacks.
export const FIRES = [{ x: 134, z: 96 }, { x: 148, z: 98 }, { x: 140, z: 110 }, { x: 152, z: 108 }];
function campPlan(out) {
  const C = CAMP;
  out.push({
    id: 'berk_camp', bbox: [C.x0, SY, C.z0, C.x1, SY + 4, C.z1],
    paint(p) {
      for (const f of FIRES) {
        p.set(f.x, SY + 1, f.z, B.CAMPFIRE);
        for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) p.set(f.x + dx * 2, SY + 1, f.z + dz * 2, hash2(f.x + dx, f.z + dz, 941) < 0.5 ? B.ROCKS : B.BONE);
      }
      p.cols(C.x0, C.z0, C.x1, C.z1, (x, z) => {
        if (FIRES.some((f) => Math.abs(f.x - x) <= 3 && Math.abs(f.z - z) <= 3)) return;
        if (Math.hypot(x - CAMP_C.x, z - CAMP_C.z) < 6) return; // the open ground in the middle, where they gather
        const h = hash2(x, z, 942);
        if (h < 0.025) p.set(x, SY + 1, z, B.BONE);
        else if (h < 0.035) p.set(x, SY + 1, z, B.SACKS);
        else if (h < 0.042) { p.set(x, SY + 1, z, B.IRON_ORE); if (hash2(x, z, 943) < 0.4) p.set(x, SY + 2, z, B.IRON_ORE); }
        else if (h < 0.046) p.set(x, SY + 1, z, B.MITHRIL_ORE);
      });
    },
  });
}

// The palace's hall: two rows of pillars, the dais and the dwarves' old throne at the north end, banners on the walls,
// the hoard the dragons sleep on round the dais, and drifts of snow along the walls. The room of books off its west
// side: shelves round the walls, and books in heaps on the floor where a dragon lies reading them.
function palacePlan(out) {
  const Hl = HALL;
  out.push({
    id: 'berk_palace', bbox: [LIBRARY.x0, SY, Hl.z0, Hl.x1, HALL_TOP + 1, Hl.z1 + 2],
    paint(p) {
      for (const c of PILLARS) {
        p.box(c.x - 1, SY + 1, c.z - 1, c.x + 1, HALL_TOP, c.z + 1, B.STONEBRICK);
        p.box(c.x - 1, SY + 1, c.z - 1, c.x + 1, SY + 1, c.z + 1, B.DARKSTONE);
        p.box(c.x - 1, SY + 7, c.z - 1, c.x + 1, SY + 7, c.z + 1, B.GOLD);
      }
      // the dais and the throne
      p.box(DAIS.x0, SY + 1, DAIS.z0, DAIS.x1, SY + 1, DAIS.z1, B.MARBLE);
      p.set(THRONE.x, SY + 2, THRONE.z, B.GOLD); p.set(THRONE.x, SY + 3, THRONE.z, B.CHAIR);
      for (const dx of [-1, 1]) for (let y = SY + 2; y <= SY + 5; y++) p.set(THRONE.x + dx, y, THRONE.z - 1, B.GOLD);
      // the hoard round the dais, and the snow along the walls
      for (let x = Hl.x0 + 1; x < Hl.x1; x++) for (let z = Hl.z0 + 1; z < Hl.z1; z++) {
        if (PILLARS.some((c) => Math.abs(c.x - x) <= 1 && Math.abs(c.z - z) <= 1)) continue;
        if (inRect(DAIS, x, z)) continue;
        const d = Math.hypot(x - THRONE.x, (z - THRONE.z) * 1.6), h = hash2(x, z, 951);
        if (d < 15 && d > 6 && Math.abs(x - THRONE.x) > 4 && h < 0.16) p.set(x, SY + 1, z, h < 0.05 ? B.GOLD : B.COINS);
        else if ((x <= Hl.x0 + 2 || x >= Hl.x1 - 2) && h < 0.5 && !(x <= Hl.x0 + 2 && z >= LIB_DOOR.z0 - 1 && z <= LIB_DOOR.z1 + 1)) p.set(x, SY + 1, z, B.SNOW);
      }
      // the banners of the dwarves' kings, faded, between the pillars
      for (const z of [22, 30, 38]) for (const x of [Hl.x0 + 1, Hl.x1 - 1]) { if (x === Hl.x0 + 1 && z >= LIB_DOOR.z0 - 1 && z <= LIB_DOOR.z1 + 1) continue; for (let y = SY + 5; y <= SY + 10; y++) p.set(x, y, z, y === SY + 10 ? B.GOLD : B.WOOL_BLUE); }
      for (const [x, z] of [[Hl.x0 + 1, 14], [Hl.x1 - 1, 14], [Hl.x0 + 1, 42], [Hl.x1 - 1, 42]]) p.set(x, SY + 6, z, B.LANTERN);
      // the facade on the avenue: the great door, and a carved king either side of it
      for (let x = Hl.x0; x <= Hl.x1; x++) for (let y = SY + 1; y <= HALL_TOP + 1; y++) {
        if (Math.abs(x - ROAD.x) <= HALL_DOOR.hw && y <= SY + HALL_DOOR.h) { p.set(x, y, Hl.z1, 0); p.set(x, SY, Hl.z1, B.STONEBRICK); continue; }
        p.set(x, y, Hl.z1, y === SY + HALL_DOOR.h + 1 || y === HALL_TOP + 1 ? B.DARKSTONE : B.STONEBRICK);
      }
      for (const dx of [-7, 7]) { p.set(ROAD.x + dx, SY + 1, Hl.z1 + 1, B.DARKSTONE); for (let y = SY + 2; y <= SY + 6; y++) p.set(ROAD.x + dx, y, Hl.z1 + 1, B.STATUE); }
      // the room of books
      const Lb = LIBRARY;
      for (let x = Lb.x0 + 1; x < Lb.x1; x++) for (const z of [Lb.z0 + 1, Lb.z1 - 1]) for (let y = SY + 1; y <= SY + 3; y++) p.set(x, y, z, B.BOOKSHELF);
      for (let z = Lb.z0 + 1; z < Lb.z1; z++) for (let y = SY + 1; y <= SY + 3; y++) p.set(Lb.x0 + 1, y, z, B.BOOKSHELF);
      for (const [x, z] of [[60, 20], [61, 21], [60, 26], [62, 27], [66, 18], [67, 29], [64, 24]]) p.set(x, SY + 1, z, hash2(x, z, 961) < 0.5 ? B.BOOKSHELF : B.SHELF);
      p.set(68, SY + 1, 23, B.DESK); p.set(68, SY + 2, 23, B.LANTERN);
    },
  });
}

// The ruined halls of the city: walls broken off at every height, doorways open, rubble and old soot inside, no roof
// left on any of them.
function ruinsPlan(out) {
  const lots = lotGrid(30, 52, 164, 154, 12, 11, (l) => {
    const cs = [[l.x0, l.z0], [l.x1, l.z0], [l.x0, l.z1], [l.x1, l.z1]];
    if (cs.some(([x, z]) => caveE(x, z) > 0.86)) return false;
    if (l.x1 >= ROAD.x - 6 && l.x0 <= ROAD.x + 6) return false;
    if (cs.some(([x, z]) => Math.hypot(x - SQUARE.x, z - SQUARE.z) < SQUARE.r + 4)) return false;
    if (l.x1 >= CAMP.x0 - 3 && l.x0 <= CAMP.x1 + 3 && l.z1 >= CAMP.z0 - 3 && l.z0 <= CAMP.z1 + 3) return false;
    if (l.z0 < HALL.z1 + 6 && l.x1 >= HALL.x0 - 4 && l.x0 <= HALL.x1 + 4) return false;
    if (l.z1 >= EAST_ST.z - 4 && l.z0 <= EAST_ST.z + 4 && l.x1 >= ROAD.x && l.x0 <= CAMP.x0) return false; // the street east to the camp
    if (l.z1 > GATE_Z - 8 && l.x1 >= ROAD.x - 10 && l.x0 <= ROAD.x + 10) return false;
    return Math.hypot(l.cx - SQUARE.x, l.cz - SQUARE.z) > SQUARE.r + 8;
  });
  const ruins = lots.map((l, i) => {
    const w = 6 + Math.floor(hash2(l.x0, l.z0, 971) * 4), d = 6 + Math.floor(hash2(l.x0, l.z0, 972) * 3);
    const x0 = l.x0 + 1, z0 = l.z0 + 1;
    return { i, x0, z0, x1: x0 + w, z1: z0 + d, tall: hash2(l.x0, l.z0, 973) < 0.3, door: l.cx < ROAD.x ? 'E' : 'W' };
  });
  out.push({
    id: 'berk_ruins', bbox: [30, SY, 52, 164, SY + 6, 154],
    paint(p) {
      for (const r of ruins) {
        if (r.x1 < p.x0 || r.x0 > p.x1 || r.z1 < p.z0 || r.z0 > p.z1) continue;
        const dz = Math.floor((r.z0 + r.z1) / 2);
        for (let x = r.x0; x <= r.x1; x++) for (let z = r.z0; z <= r.z1; z++) {
          const edge = x === r.x0 || x === r.x1 || z === r.z0 || z === r.z1;
          if (!edge) { const h = hash2(x, z, 974); if (h < 0.08) p.set(x, SY + 1, z, B.ROCKS); else if (h < 0.12) p.set(x, SY, z, B.CHARRED); else if (h < 0.3) p.set(x, SY, z, B.GRAVEL); continue; }
          const door = (r.door === 'E' ? x === r.x1 : x === r.x0) && Math.abs(z - dz) <= 1;
          if (door) continue;
          const top = r.tall ? 3 + Math.floor(hash2(x, z, 975) * 3) : Math.floor(hash2(x, z, 976) * 4);
          for (let y = SY + 1; y <= SY + top; y++) p.set(x, y, z, hash2(x, y * 7, z) < 0.3 ? B.COBBLE : B.STONEBRICK);
        }
      }
    },
  });
  return ruins;
}

export function berkPlan() {
  const out = newPlan();
  groundPlan(out);
  gatePlan(out);
  squarePlan(out);
  campPlan(out);
  palacePlan(out);
  ruinsPlan(out);
  out.meta.berkana = {
    center: { x: SQUARE.x, y: SY + 1, z: SQUARE.z },
    arrival: { x: ROAD.x, y: SY + 1, z: 186 }, arrivalYaw: Math.PI, // facing north, up the road to the gate
    landmarks: [
      { id: 'gate', name: 'the great gate', short: 'Gate', x: ROAD.x, z: GATE_Z },
      { id: 'square', name: 'the old square', short: 'Square', x: SQUARE.x, z: SQUARE.z },
      { id: 'camp', name: 'the quagoa\'s camp', short: 'Quagoa camp', x: CAMP_C.x, z: CAMP_C.z },
      { id: 'palace', name: 'the royal palace', short: 'Palace', x: ROAD.x, z: HALL.z1 },
    ],
  };
  return out;
}

// ------------------------------------------------------------------------------------------ the map screen
export function berkMapImage() {
  const NX = BERK.X, NZ = BERK.Z, img = new Uint8ClampedArray(NX * NZ * 4);
  for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) {
    let c = [58, 56, 60];
    if (inRoad(x, z) || inCave(x, z)) {
      c = [112, 108, 104];
      if (onAvenue(x, z) || inRoad(x, z) || onEastSt(x, z)) c = [150, 144, 132];
      if (Math.hypot(x - SQUARE.x, z - SQUARE.z) <= SQUARE.r) c = [164, 156, 140];
      if (inRect(CAMP, x, z)) c = [96, 72, 54];
      if (FIRES.some((f) => Math.abs(f.x - x) <= 1 && Math.abs(f.z - z) <= 1)) c = [226, 120, 40];
    }
    if (inRect(HALL, x, z)) c = inRect(DAIS, x, z) ? [214, 186, 90] : [176, 196, 212];
    if (inRect(LIBRARY, x, z) || inLibDoor(x, z)) c = [120, 90, 60];
    const i = (z * NX + x) * 4;
    img[i] = c[0]; img[i + 1] = c[1]; img[i + 2] = c[2]; img[i + 3] = 255;
  }
  return img;
}

export class FeoBerkanaGenerator extends MapCity {
  constructor(flags = {}) {
    super({
      region: 'berkana', X: BERK.X, Z: BERK.Z, flags, plan: berkPlan(), seed: 41,
      height: berkHeight,
      top: () => B.STONE,
      under: (x, z, y) => (hash2(x * 31 + y, z, 983) < 0.012 ? B.IRON_ORE : B.STONE),
      wild: () => false,
      inside: () => false, // nobody's town now: no watch, no crimes
      district: districtAt,
      exit: () => false, // the way out is the way you came, with the expedition (game/berkana.js)
      exitLabel: '',
      image: berkMapImage,
    });
    this.full = 'Feo Berkana';
  }
  get margin() { return 4; }
  underground() { return true; }
}
