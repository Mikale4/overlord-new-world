// The north of the Roble Holy Kingdom: a map of its own that you ride to from Elmsport (rpg/travel.js; game.js
// enterNorth), two days up the coast road. From the books: the Great Wall that shuts the Holy Kingdom off from the
// demi-human tribes of the Abelion Hills; Jaldabaoth's army of the united tribes coming over it; the camps the
// demi-humans kept the north's people in; and the liberation army that the survivors of the northern army and the
// paladin order formed under Remedios Custodio and Gustav Montagnes. The books give no plan of any of it, so
// everything you see is this game's: this stretch of the Wall with its gate, towers and stair, the garrison's
// barracks behind it, the village of Varrow, the prison camp north of it, the liberation army's camp in the western
// hills, and the names.
//
// It follows the story's flags (sim/director.js holy_*): before the war the Wall is manned and Varrow lives as it
// always has; from 'holy.war' a stretch of the Wall lies broken, Varrow and the barracks are burned, the demi-humans'
// prison camp stands in the meadows and the liberation army camps in the hills; 'holy.camp_freed' (or 'holy.freed')
// tears the prison camp down; with 'holy.freed' the breach is shored up with timber; 'holy.rebuilt' rebuilds Varrow.
import { B } from '../data/blocks.js';
import { stairTo } from './stairs.js';
import { WORLD } from './geo.js';
import { building, newPlan } from './structures.js';
import { fbm, smoothstep, lerp, hash2 } from '../core/math.js';
import { MapCity, rect, inRect, rectDist, signs } from './citymap.js';

export const NORTH = { X: 224, Z: 224, base: 24 };
const BASE = NORTH.base, NX = NORTH.X, NZ = NORTH.Z;
// the Great Wall, north to south down the east of the map; its gate, its towers, and the stretch that falls
export const WALL = { x0: 184, x1: 187, h: 12 };
export const GATE = { z0: 98, z1: 102, h: 6, z: 100 };
const TOWERS = [20, 56, 92, 108, 160, 196];
export const BREACH = { z0: 126, z1: 138 };
const STAIR = { x0: 171, z0: 84, z1: 85 }; // up the west face, north of the gate yard
// the garrison's barracks behind the gate, the village of Varrow, the prison camp, the liberation army's camp
const FORT = rect(146, 110, 158, 120);
export const VILLAGE = { x: 100, z: 128 };
const VIL_R = rect(72, 104, 130, 152);
export const PRISON = rect(92, 22, 136, 56);
const PRISON_GATE = { x0: 111, x1: 117 };
export const LIB = rect(16, 50, 70, 100);
const LIB_GATE = { z0: 72, z1: 78 };
// the road up from Elmsport (the south edge), through Varrow to the Wall's gate; the tracks to the camps
const ROAD = [[64, 224], [64, 152], [96, 124], [140, 104], [182, 100]];
const TRACKS = [[[103, 124], [114, 58]], [[64, 152], [64, 120], [LIB.x1 + 2, 75]]];
function segDist(px, pz, [ax, az], [bx, bz]) {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}
const lineDist = (pts, x, z) => { let d = Infinity; for (let i = 1; i < pts.length; i++) d = Math.min(d, segDist(x, z, pts[i - 1], pts[i])); return d; };
const roadD = (x, z) => lineDist(ROAD, x, z);
const trackD = (x, z) => Math.min(...TRACKS.map((t) => lineDist(t, x, z)));
const onRoad = (x, z) => roadD(x, z) <= 2.2;
const onTrack = (x, z) => trackD(x, z) <= 1.2;
// where the fights are: the field battles (rpg/war.js STORY holy_wall, holy_camp) and the front's daily fight by phase
export const FIELDS = {
  wall: { x: 166, z: 100 },
  camp: { x: 114, z: 70 },
  front: { watch: { x: 205, z: 100 }, war: { x: 124, z: 88 }, after: { x: 206, z: 124 } },
};
export const SPOT = {
  arrival: { x: 64, y: BASE + 1, z: 212 }, arrivalYaw: 0,
  hq: { x: 43, z: 66 }, hospital: { x: 28, z: 86 }, quarter: { x: 58, z: 88 }, square: { x: VILLAGE.x, z: VILLAGE.z },
  gateYard: { x: 176, z: 100 }, preach: { x: 46, z: 76 },
};

// ------------------------------------------------------------------------------------------ the land
const wallBand = (x) => x >= WALL.x0 - 14 && x <= WALL.x1 + 3;
export function northHeight(x, z) {
  let h = BASE + (fbm(x / 42, z / 42, 4242, 3) - 0.5) * 8;
  h += smoothstep(WALL.x1 + 2, NX - 4, x) * 13 + (x > WALL.x1 ? (fbm(x / 14, z / 14, 4343, 2) - 0.5) * 6 * smoothstep(WALL.x1 + 6, WALL.x1 + 24, x) : 0); // the Abelion Hills
  const e = Math.min(x, z, NX - 1 - x, NZ - 1 - z);
  if (!(z > NZ - 30 && Math.abs(x - 64) < 10)) h += smoothstep(24, 2, e) * 8;
  // level ground: the roads, the Wall's foot and the ground just past it, the village, the camps, the barracks and the fields of battle
  let t = 0;
  t = Math.max(t, smoothstep(7, 2, roadD(x, z)), smoothstep(4, 1, trackD(x, z)));
  if (x >= WALL.x0 - 16 && x <= WALL.x1 + 6) t = Math.max(t, smoothstep(WALL.x1 + 10, WALL.x1 + 4, x));
  for (const r of [VIL_R, PRISON, LIB, FORT]) t = Math.max(t, smoothstep(10, 2, rectDist(r, x, z)));
  // (past the gate, the hills are cleared and levelled for a bowshot: the garrison's killing ground)
  for (const f of [FIELDS.wall, FIELDS.camp, FIELDS.front.war, FIELDS.front.watch, FIELDS.front.after]) t = Math.max(t, smoothstep(20, 13, Math.max(Math.abs(x - f.x), Math.abs(z - f.z))));
  return lerp(h, BASE, t);
}
function treeSpot(x, z) {
  if (x >= WALL.x0 - 18 && x <= WALL.x1 + 8) return false;
  if (roadD(x, z) < 5 || trackD(x, z) < 4) return false;
  for (const r of [VIL_R, PRISON, LIB, FORT]) if (rectDist(r, x, z) < 6) return false;
  for (const f of [FIELDS.wall, FIELDS.camp, FIELDS.front.war, FIELDS.front.watch, FIELDS.front.after]) if (Math.max(Math.abs(x - f.x), Math.abs(z - f.z)) < 15) return false;
  return x > 2 && z > 2 && x < NX - 3 && z < NZ - 3;
}
const gy = (x, z) => Math.floor(northHeight(x, z));

// ------------------------------------------------------------------------------------------ what stands on it
const war = (f) => !!f['holy.war'];
const freed = (f) => !!f['holy.freed'];
const campStands = (f) => war(f) && !f['holy.camp_freed'] && !freed(f);
// The Wall: stone brick with a walk along the top and merlons on the hills' side, towers along it, the gate; from the
// war a stretch of it broken down to rubble; after the war, that stretch shored up with timber.
function wallPlan(out) {
  out.push({
    id: 'rn_wall', bbox: [WALL.x0 - 6, 0, 0, WALL.x1 + 4, BASE + 20, NZ - 1],
    paint(p, f) {
      const broke = war(f), shored = freed(f);
      p.cols(WALL.x0 - 5, 0, WALL.x1 + 3, NZ - 1, (x, z) => {
        const g = BASE;
        const inBreach = broke && z >= BREACH.z0 && z <= BREACH.z1;
        const tower = TOWERS.find((c) => Math.abs(z - c) <= 4);
        const inGate = z >= GATE.z0 && z <= GATE.z1;
        if (x >= WALL.x0 && x <= WALL.x1) {
          for (let y = g - 3; y <= g; y++) p.set(x, y, z, B.STONEBRICK);
          let top = g + WALL.h;
          if (inBreach) {
            const k = Math.min(z - BREACH.z0, BREACH.z1 - z);
            top = g + (shored ? Math.min(6, 2 + k) : Math.min(3, Math.floor(hash2(x, z, 61) * 2) + (k > 2 ? 0 : k)));
          }
          // the gate stands open: the garrison rides out through it, and comes back the same way
          for (let y = g + 1; y <= top; y++) p.set(x, y, z, inGate && y <= g + GATE.h ? 0 : B.STONEBRICK);
          if (inGate) p.set(x, g, z, broke && x === WALL.x0 ? B.CHARRED : B.COBBLE);
          if (inGate && !broke && x === WALL.x0 && (z === GATE.z0 || z === GATE.z1)) p.set(x - 1, g + 1, z, B.LANTERN);
          if (!inBreach && x === WALL.x1 && z % 2 === 0) p.set(x, top + 1, z, B.STONEBRICK); // the merlons, toward the hills
          if (!inBreach && x === WALL.x0 && z % 6 === 3 && !inGate) p.set(x, top + 1, z, B.LANTERN);
          if (inBreach && shored && x === WALL.x0) for (let y = g + 1; y <= g + 8; y++) p.set(x - 1, y, z, z % 3 === 0 ? B.LOG : 0);
          if (inBreach && shored && x === WALL.x0 && z % 3 === 1) p.set(x - 1, g + 4, z, B.PLANKS);
        }
        // the rubble of the breach, spilled on both sides
        if (inBreach && !shored && (x < WALL.x0 || x > WALL.x1) && Math.abs(x - (WALL.x0 + 1.5)) <= 5 && hash2(x, z, 62) < 0.55 - Math.abs(x - (WALL.x0 + 1.5)) * 0.08) p.set(x, g + 1, z, hash2(x, z, 63) < 0.5 ? B.COBBLE : B.GRAVEL);
        if (inBreach && shored && x === WALL.x0 - 3 && z % 4 === 0) { p.set(x, g + 1, z, B.CRATE); }
        // the towers: solid stone, crenellated, a banner of the Holy Kingdom (white and gold, this game's) on each until the war
        if (tower !== undefined && x >= WALL.x0 - 3 && x <= WALL.x1 + 3 && !(broke && tower === 160 && hash2(x, z, 64) < 0.5)) {
          const th = g + WALL.h + 4, dz = z - tower;
          for (let y = g - 2; y <= th; y++) p.set(x, y, z, B.STONEBRICK);
          if ((x === WALL.x0 - 3 || x === WALL.x1 + 3 || Math.abs(dz) === 4) && (x + z) % 2 === 0) p.set(x, th + 1, z, B.STONEBRICK);
          if (x === WALL.x0 - 3 && dz === 0) { p.set(x, th - 3, z, broke ? B.CHARRED : B.GLASS); p.set(x - 1, th - 2, z, broke ? 0 : B.WOOL_WHITE); p.set(x - 1, th - 3, z, broke ? 0 : B.GOLD); p.set(x - 1, th - 4, z, broke ? 0 : B.WOOL_WHITE); }
        }
      });
      // the stair up the west face: twelve steps, north of the gate yard
      for (let k = 0; k < WALL.h; k++) for (let z = STAIR.z0; z <= STAIR.z1; z++) { const x = STAIR.x0 + k; if (x < p.x0 || x > p.x1 || z < p.z0 || z > p.z1) continue; for (let y = BASE + 1; y <= BASE + 1 + k; y++) p.set(x, y, z, y === BASE + 1 + k ? stairTo(1, 0, true) : B.STONEBRICK); p.set(x, BASE + 2 + k, z, B.STAIR_RAIL); }
      for (let x = STAIR.x0 + WALL.h; x < WALL.x0; x++) for (let z = STAIR.z0; z <= STAIR.z1; z++) { p.set(x, BASE + WALL.h, z, B.COBBLE); p.set(x, BASE + WALL.h + 1, z, B.BANISTER); }
    },
  });
}
// A canvas tent with its ridge running north to south: `w` across (odd), `len` long, open at both ends.
function tent(p, cx, z0, len, w, cloth, trim) {
  const half = (w - 1) / 2;
  for (let z = z0; z < z0 + len; z++) {
    const g = gy(cx, z);
    for (let dx = -half; dx <= half; dx++) {
      const y = g + 1 + (half - Math.abs(dx));
      p.set(cx + dx, y, z, Math.abs(dx) === half || dx === 0 ? trim : cloth);
      if ((z === z0 || z === z0 + len - 1) && Math.abs(dx) === half) for (let yy = g + 1; yy < y; yy++) p.set(cx + dx, yy, z, B.LOG);
    }
  }
}
// The liberation army's camp in the western hills (from 'holy.war'): a ring of sharpened logs, the command tent under
// the Holy Kingdom's banner, the field hospital, rows of tents, cookfires, a quartermaster's stores and a drill
// ground. After the war it stays, a garrison until the north is rebuilt.
function libPlan(out) {
  out.push({
    id: 'rn_libcamp', bbox: [LIB.x0 - 1, BASE - 4, LIB.z0 - 1, LIB.x1 + 1, BASE + 14, LIB.z1 + 1],
    paint(p, f) {
      if (!war(f) || f['holy.rebuilt']) return;
      p.cols(LIB.x0, LIB.z0, LIB.x1, LIB.z1, (x, z) => {
        const edge = x === LIB.x0 || x === LIB.x1 || z === LIB.z0 || z === LIB.z1;
        if (!edge || (x === LIB.x1 && z >= LIB_GATE.z0 && z <= LIB_GATE.z1)) return;
        const g = gy(x, z);
        for (let y = g + 1; y <= g + 3; y++) p.set(x, y, z, B.LOG);
        if ((x + z) % 2 === 0) p.set(x, g + 4, z, B.DEAD_WOOD);
      });
      // the command tent and its banner
      tent(p, SPOT.hq.x, SPOT.hq.z - 5, 9, 9, B.WOOL_WHITE, B.GOLD);
      { const x = SPOT.hq.x + 6, z = SPOT.hq.z, g = gy(x, z); for (let y = g + 1; y <= g + 8; y++) p.set(x, y, z, B.LOG); p.set(x + 1, g + 8, z, B.WOOL_WHITE); p.set(x + 1, g + 7, z, B.GOLD); p.set(x + 2, g + 8, z, B.WOOL_WHITE); p.set(x + 2, g + 7, z, B.WOOL_WHITE); }
      { const g = gy(SPOT.hq.x, SPOT.hq.z); p.set(SPOT.hq.x - 1, g + 1, SPOT.hq.z, B.TABLE); p.set(SPOT.hq.x + 1, g + 1, SPOT.hq.z, B.TABLE); p.set(SPOT.hq.x, g + 1, SPOT.hq.z + 2, B.CHEST); }
      // the field hospital: cots under white canvas with a red line
      tent(p, SPOT.hospital.x, SPOT.hospital.z - 4, 9, 7, B.WOOL_WHITE, B.WOOL_RED);
      for (let k = 0; k < 4; k++) { const z = SPOT.hospital.z - 3 + k * 2, g = gy(SPOT.hospital.x - 2, z); p.set(SPOT.hospital.x - 2, g + 1, z, B.BED); p.set(SPOT.hospital.x + 2, g + 1, z, B.BED); }
      // the rows of tents
      for (const [x, z] of [[24, 56], [32, 56], [56, 56], [64, 56], [24, 66], [56, 66], [64, 66], [32, 92], [40, 92], [48, 92], [64, 92]]) tent(p, x, z, 5, 5, (x + z) % 3 ? B.WOOL_WHITE : B.CLOTH_GREEN, B.WOOL_BLUE);
      // cookfires with benches round them
      for (const [x, z] of [[36, 76], [54, 76]]) { const g = gy(x, z); p.set(x, g + 1, z, B.CAMPFIRE); p.set(x - 2, g + 1, z, B.BENCH); p.set(x + 2, g + 1, z, B.BENCH); p.set(x, g + 1, z + 2, B.BENCH); }
      // the quartermaster's stores
      { const { x, z } = SPOT.quarter; const g = gy(x, z); for (const [dx, dz, b] of [[-2, 1, B.CRATE], [-1, 1, B.BARREL], [0, 1, B.COUNTER], [1, 1, B.SACKS], [2, 1, B.CRATE], [-2, 2, B.CRATE], [2, 2, B.BARREL], [-3, 3, B.RACK], [3, 3, B.ARMORSTAND]]) p.set(x + dx, g + 1, z + dz, b); p.set(x - 2, g + 2, z + 2, B.CRATE); }
      // the drill ground
      for (const [x, z, b] of [[22, 74, B.DUMMY], [22, 78, B.DUMMY], [26, 72, B.TARGET], [26, 80, B.TARGET], [20, 76, B.RACK]]) p.set(x, gy(x, z) + 1, z, b);
    },
  });
}
// The demi-humans' prison camp in the meadows north of Varrow (the books: the north's people were taken to camps; this
// one is this game's): a log palisade with two watchtowers, pens for the prisoners, the war bands' hide tents. Torn
// down once the liberation army has raided it ('holy.camp_freed') or the war is over.
function prisonPlan(out) {
  out.push({
    id: 'rn_prison', bbox: [PRISON.x0 - 1, BASE - 4, PRISON.z0 - 1, PRISON.x1 + 1, BASE + 14, PRISON.z1 + 1],
    paint(p, f) {
      if (!war(f)) return;
      const up = campStands(f);
      p.cols(PRISON.x0, PRISON.z0, PRISON.x1, PRISON.z1, (x, z) => {
        const g = gy(x, z), edge = x === PRISON.x0 || x === PRISON.x1 || z === PRISON.z0 || z === PRISON.z1;
        if (edge && !(z === PRISON.z1 && x >= PRISON_GATE.x0 && x <= PRISON_GATE.x1)) {
          if (up) { for (let y = g + 1; y <= g + 4; y++) p.set(x, y, z, B.LOG); if ((x + z) % 2 === 0) p.set(x, g + 5, z, B.DEAD_WOOD); }
          else if (hash2(x, z, 71) < 0.35) p.set(x, g + 1, z, hash2(x, z, 72) < 0.5 ? B.LOG : B.CHARRED);
          return;
        }
        // the pens in the west half: fenced, straw underfoot
        const inPens = x < 112 && x > PRISON.x0 + 1 && z > PRISON.z0 + 1 && z < PRISON.z1 - 3;
        if (inPens) {
          const lx = (x - PRISON.x0 - 2) % 6, lz = (z - PRISON.z0 - 2) % 8, wall = lx === 0 || lz === 0;
          const door = (lx === 0 && lz === 4) || (lz === 0 && lx === 3); // (each pen's gate, barred from outside by the guards, not by the fence)
          if (up) { p.set(x, g, z, B.HAY); if (wall && !door) p.set(x, g + 1, z, B.FENCE); }
          else if (wall && hash2(x, z, 73) < 0.25) p.set(x, g + 1, z, B.FENCE);
        }
        if (!up && hash2(x, z, 74) < 0.03) p.set(x, g, z, B.ASH);
      });
      if (!up) return;
      // the war bands' tents of hide in the east half, and their fire
      for (const [x, z] of [[120, 28], [128, 28], [120, 38], [128, 38]]) tent(p, x, z, 5, 5, B.MUD, B.DEAD_WOOD);
      { const g = gy(124, 48); p.set(124, g + 1, 48, B.CAMPFIRE); p.set(126, g + 1, 48, B.BONE); p.set(122, g + 1, 49, B.BONE); }
      // two watchtowers on the south corners
      for (const tx of [PRISON.x0 + 2, PRISON.x1 - 2]) {
        const tz = PRISON.z1 - 2, g = gy(tx, tz);
        for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (let y = g + 1; y <= g + 6; y++) p.set(tx + dx, y, tz + dz, B.LOG);
        for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { p.set(tx + dx, g + 6, tz + dz, B.PLANKS); if (dx || dz) p.set(tx + dx, g + 7, tz + dz, B.FENCE); }
      }
    },
  });
}
// The village of Varrow (this game's): eight houses round a square with a well. Burned from the war ('holy.war')
// until it is rebuilt ('holy.rebuilt').
const HOUSES = [[84, 106, 2], [96, 106, 2], [108, 106, 2], [84, 143, 0], [96, 143, 0], [108, 143, 0], [74, 122, 2], [120, 122, 0]];
function villagePlan(out) {
  out.addBuilding(HOUSES.map(([x, z, rot], i) => building({ id: `rn_house_${i}`, kind: 'home', place: 'holy_north', style: 'village', x, z, y: BASE, w: 7, d: 6, rot, burnFlag: 'holy.war', rebuildFlag: 'holy.rebuilt' })));
  out.addBuilding([building({ id: 'rn_barracks', kind: 'barracks', place: 'holy_north', style: 'stone', x: FORT.x0, z: FORT.z0, y: BASE, w: 11, d: 9, rot: 0, burnFlag: 'holy.war', rebuildFlag: 'holy.freed' })]);
  out.push({
    id: 'rn_well', bbox: [VILLAGE.x - 3, BASE - 4, VILLAGE.z - 3, VILLAGE.x + 3, BASE + 4, VILLAGE.z + 3],
    paint(p) {
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        const x = VILLAGE.x + dx, z = VILLAGE.z + dz;
        if (dx || dz) { p.set(x, BASE + 1, z, B.COBBLE); p.set(x, BASE, z, B.COBBLE); } else { p.set(x, BASE, z, B.WATER); p.set(x, BASE - 1, z, B.WATER); p.set(x, BASE + 1, z, 0); }
      }
      p.set(VILLAGE.x - 1, BASE + 2, VILLAGE.z - 1, B.LOG); p.set(VILLAGE.x + 1, BASE + 2, VILLAGE.z - 1, B.LOG);
    },
  });
}

export function northPlan() {
  const out = newPlan();
  wallPlan(out);
  libPlan(out);
  prisonPlan(out);
  villagePlan(out);
  signs(out, 'rn_signs', [
    { x: 67, z: 206, label: 'The north road', text: 'North: Varrow, and the Great Wall. South: the coast road to Elmsport, two days.' },
    { x: 67, z: 150, label: 'Signpost', text: 'East: Varrow and the Wall. West: the hills.' },
    { x: VILLAGE.x + 4, z: VILLAGE.z + 4, label: 'Varrow', text: 'Varrow. Its well is the last good water before the Wall.' },
    { x: 178, z: 96, label: 'The Wall gate', text: 'The Great Wall of the Roble Holy Kingdom. Beyond it, the Abelion Hills, and the demi-human tribes. Keep the gate.' },
  ], BASE, NX, NZ);
  const bar = out.buildings.rn_barracks;
  out.meta.holy_north = {
    center: { x: VILLAGE.x, y: BASE + 1, z: VILLAGE.z + 4 },
    arrival: SPOT.arrival, arrivalYaw: 0,
    jail: { x: bar.door.x, y: BASE + 1, z: bar.door.z - 2 },
    exitNote: 'The coast road back to Elmsport leaves by the south of the map.',
    landmarks: [
      { id: 'wall', name: 'the Great Wall and its gate', short: 'The Wall gate', x: WALL.x0 - 4, z: GATE.z },
      { id: 'varrow', name: 'the village of Varrow', short: 'Varrow', x: VILLAGE.x, z: VILLAGE.z },
      { id: 'prison', name: 'the prison camp', short: 'Prison camp', x: (PRISON.x0 + PRISON.x1) >> 1, z: PRISON.z1 + 2 },
      { id: 'camp', name: 'the liberation army\'s camp', short: 'Liberation army', x: SPOT.hq.x, z: SPOT.hq.z },
    ],
    streets: [[64, 196], [64, 172], [72, 146], [88, 132], [100, 134], [112, 120], [130, 108], [150, 104], [166, 102]].map(([x, z]) => ({ x, y: BASE + 1, z })),
    camp: [[30, 70], [44, 74], [50, 84], [38, 86], [60, 72], [34, 60], [58, 62]].map(([x, z]) => ({ x, y: BASE + 1, z })),
    pens: [[98, 30], [104, 38], [98, 46], [104, 30], [98, 38]].map(([x, z]) => ({ x, y: BASE + 1, z })),
    wallTop: [64, 72, 80, 86].map((z) => ({ x: WALL.x0 + 1, y: BASE + WALL.h + 1, z })), // (the walk between the towers the stair comes up to)
  };
  // the posts of the Wall's garrison (before the war) or the liberation army's sentries (during it)
  out.meta.posts = [
    { x: 178, y: BASE + 1, z: 97 }, { x: 178, y: BASE + 1, z: 103 }, { x: WALL.x0 + 1, y: BASE + WALL.h + 1, z: 68 }, { x: WALL.x0 + 1, y: BASE + WALL.h + 1, z: 82 },
    { x: LIB.x1 + 2, y: BASE + 1, z: 71 }, { x: LIB.x1 + 2, y: BASE + 1, z: 79 },
  ];
  out.meta.spots = SPOT;
  return out;
}

// ------------------------------------------------------------------------------------------ the map screen
export function northMapImage(plan, flags = {}) {
  const N = NX, img = new Uint8ClampedArray(N * N * 4);
  const houses = Object.values(plan.buildings);
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const h = northHeight(x, z);
    let c = x > WALL.x1 ? [128 + (h - BASE) * 3, 128, 84] : [100 + (h - BASE) * 3, 142, 70];
    if (treeSpot(x, z) && hash2(x >> 2, z >> 2, 7) < 0.12) c = [52, 92, 44];
    if (onRoad(x, z) || onTrack(x, z)) c = [176, 150, 100];
    if (x >= WALL.x0 && x <= WALL.x1) c = war(flags) && z >= BREACH.z0 && z <= BREACH.z1 && !freed(flags) ? [120, 112, 100] : [204, 200, 190];
    if (TOWERS.some((t) => Math.abs(z - t) <= 4) && x >= WALL.x0 - 3 && x <= WALL.x1 + 3) c = [226, 222, 212];
    if (houses.some((b) => x >= b.bbox[0] + 2 && x <= b.bbox[3] - 2 && z >= b.bbox[2] + 2 && z <= b.bbox[5] - 2)) c = war(flags) && !flags['holy.rebuilt'] ? [70, 60, 54] : [176, 150, 80];
    if (inRect(PRISON, x, z) && campStands(flags)) c = (x === PRISON.x0 || x === PRISON.x1 || z === PRISON.z0 || z === PRISON.z1) ? [90, 64, 40] : [150, 130, 90];
    if (inRect(LIB, x, z) && war(flags) && !flags['holy.rebuilt']) c = (x === LIB.x0 || x === LIB.x1 || z === LIB.z0 || z === LIB.z1) ? [110, 80, 50] : [214, 210, 196];
    const i = (z * N + x) * 4;
    img[i] = c[0]; img[i + 1] = c[1]; img[i + 2] = c[2]; img[i + 3] = 255;
  }
  return img;
}

export class NorthGenerator extends MapCity {
  constructor(flags = {}) {
    super({
      region: 'holy_north', X: NX, Z: NZ, flags, plan: northPlan(), seed: 23,
      height: northHeight, treeSpot,
      treeKind: (k, e) => (k < 0.3 ? 'pine' : k < 0.45 ? 'birch' : 'oak'),
      top: (x, z) => (onRoad(x, z) || (onTrack(x, z) && hash2(x, z, 9) < 0.7) ? B.PATH : B.GRASS),
      wild: (x, z) => !onRoad(x, z) && !(x >= WALL.x0 - 1 && x <= WALL.x1 + 1),
      inside: (x, z) => x < WALL.x1 + 1,
      district: (x, z) => {
        if (x > WALL.x1) return 'The Abelion Hills, beyond the Wall';
        if (x >= WALL.x0 - 3) return 'The Great Wall';
        if (inRect(FORT, x, z, 6) || (x > 160 && Math.abs(z - GATE.z) < 12)) return 'The Wall garrison';
        if (inRect(VIL_R, x, z)) return 'Varrow';
        if (inRect(PRISON, x, z, 4)) return campStands(this.flags) ? 'The prison camp' : war(this.flags) ? 'Where the prison camp stood' : 'The north meadows';
        if (inRect(LIB, x, z, 4)) return war(this.flags) && !this.flags['holy.rebuilt'] ? 'The liberation army\'s camp' : 'The western hills';
        return 'The north of the Holy Kingdom';
      },
      exit: (x, z) => z > NZ - 10 && Math.abs(x - 64) < 7,
      exitLabel: 'Travel: the coast road back to Elmsport (two days)',
      image: (plan) => northMapImage(plan, this.flags),
    });
  }
  // what is painted from the story's flags, repainted when one changes while you are here (game.js flagChanged)
  flagged(k) { return k.startsWith('holy.') ? ['rn_wall', 'rn_libcamp', 'rn_prison', ...HOUSES.map((_, i) => `rn_house_${i}`), 'rn_barracks'] : []; }
}
