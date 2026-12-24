// The city of the Argland Council State: a map of its own that you walk once the east road has brought you there
// (rpg/travel.js). From the books: a nation of many races ruled by a council of their representatives, five dragon
// lords among them, founded by the Platinum Dragon Lord, where humans are fewer than one in ten. The books give no
// plan of its city and no name for it, so everything you see is this game's: the grey walls with their rounded
// corners and the West Gate, the river through the city and its three bridges, the domed Council Hall on the east
// bank with its rings of benches and the five great seats of the Dragon Councillors, the Councillors' Court and its
// two obelisks, the market square, the Council Inn, the arcanists' house, the guard house, the houses and the coach
// yard.
import { mentorGrounds } from './grounds.js';
import { B } from '../data/blocks.js';
import { WORLD } from './geo.js';
import { building, newPlan } from './structures.js';
import { tree } from './gen.js';
import { fbm, smoothstep, lerp, hash2 } from '../core/math.js';
import { MapCity, rect, inRect, rectDist, lotGrid, signs, marketStalls, paintStalls, stallMeta } from './citymap.js';

const { H } = WORLD;
export const COUNCIL = { X: 224, Z: 224, base: 24, cx: 112, cz: 112, hw: 78, rc: 18 };
const BASE = COUNCIL.base, CX = COUNCIL.cx, CZ = COUNCIL.cz, HW = COUNCIL.hw, RC = COUNCIL.rc;
const WALL_H = 10;
// how far outside the wall line a point is: a square with rounded corners
export function wallSD(x, z) {
  const qx = Math.abs(x - CX) - (HW - RC), qz = Math.abs(z - CZ) - (HW - RC);
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - RC;
}
const GATE_X = CX - HW; // the West Gate, where the road from the Empire comes in
// the river runs north to south through the city, between stone quays
export const RIVER = { x: 128, w: 4 };
const riverD = (x) => Math.abs(x - RIVER.x);
const AVE_Z = CZ;
export const BRIDGES = [{ z: AVE_Z, h: 3 }, { z: CZ - 46, h: 2 }, { z: CZ + 46, h: 2 }];
const onBridge = (x, z) => riverD(x) <= RIVER.w + 1 && BRIDGES.some((b) => Math.abs(z - b.z) <= b.h + 1);
// the Council Hall on the east bank, its doors to the west and the bridge
export const HALL = { x: 168, z: CZ, r: 15 };
const DOOR_X = HALL.x - HALL.r;
const HALL_R = rect(HALL.x - HALL.r - 3, HALL.z - HALL.r - 3, HALL.x + HALL.r + 3, HALL.z + HALL.r + 3);
const FORECOURT = rect(RIVER.x + RIVER.w + 2, AVE_Z - 10, DOOR_X - 1, AVE_Z + 10);
const OBELISKS = [{ x: DOOR_X - 9, z: AVE_Z - 7 }, { x: DOOR_X - 9, z: AVE_Z + 7 }];
// the five great seats along the back of the hall, and the colour hung on the wall over each (the colours are this game's)
export const SEATS = [-0.62, -0.31, 0, 0.31, 0.62].map((a, k) => ({ a, x: Math.round(HALL.x + Math.cos(a) * 12), z: Math.round(HALL.z + Math.sin(a) * 12), b: [B.WOOL_BLUE, B.WOOL_RED, B.WOOL_WHITE, B.CLOTH_GREEN, B.GOLD][k] }));
const MARKET = { x: 80, z: AVE_Z, r: 12 };
const INN = rect(48, 88, 61, 100), BARRACKS = rect(48, 124, 58, 132), ARCANA = rect(104, 92, 114, 100);
const COACH = rect(6, CZ + 5, 30, CZ + 26); // the coach yard outside the West Gate

// ------------------------------------------------------------------------------------------ the land
const onRoad = (x, z) => x <= GATE_X + 1 && Math.abs(z - CZ) <= 2.4;
export function councilHeight(x, z) {
  const sd = wallSD(x, z), d = riverD(x);
  if (d <= RIVER.w + 0.5) return BASE - 4; // the riverbed
  let h = BASE + (fbm(x / 36, z / 36, 5151, 3) - 0.5) * 7 * smoothstep(4, 28, sd);
  const e = Math.min(x, z, COUNCIL.X - 1 - x, COUNCIL.Z - 1 - z);
  h += smoothstep(30, 2, e) * 10;
  if (x < CX) h = lerp(h, BASE, smoothstep(9, 3, Math.abs(z - CZ))); // the road from the west comes in through the hills
  h = lerp(h, BASE, smoothstep(10, 0, rectDist(COACH, x, z)));
  if (sd < 3) h = BASE;
  if (sd >= 1.5) h = Math.min(h, BASE - 4 + (d - RIVER.w)); // outside the walls the banks come down a step at a time
  return Math.max(BASE - 4, h);
}
function treeSpot(x, z) {
  if (wallSD(x, z) < 10 || rectDist(COACH, x, z) < 4 || (x < CX && Math.abs(z - CZ) < 8) || riverD(x) < 9) return false;
  return x > 2 && z > 2 && x < COUNCIL.X - 3 && z < COUNCIL.Z - 3;
}
export function districtAt(x, z) {
  const sd = wallSD(x, z), P = 'The Council City: ';
  if (sd > 0.5) return P + (rectDist(COACH, x, z) < 6 || (x < GATE_X && Math.abs(z - CZ) < 10) ? 'the coach road' : riverD(x) < 9 ? 'the river' : 'outside the walls');
  if (Math.hypot(x - HALL.x, z - HALL.z) < HALL.r + 1) return P + 'the Council Hall';
  if (riverD(x) <= RIVER.w + 1) return P + (onBridge(x, z) ? 'the bridge' : 'the river');
  if (inRect(FORECOURT, x, z)) return P + 'the Councillors\' Court';
  if (Math.hypot(x - MARKET.x, z - MARKET.z) < MARKET.r + 3) return P + 'the market square';
  if (x < GATE_X + 20 && Math.abs(z - CZ) < 22) return P + 'the West Gate';
  if (Math.abs(z - AVE_Z) <= 3) return P + 'the Avenue of the Council';
  if (x > RIVER.x) return P + 'the east bank';
  return P + (z < CZ ? 'the north quarter' : 'the south quarter');
}

// ------------------------------------------------------------------------------------------ the plan
const TOWERS = [];
for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) TOWERS.push({ x: Math.round(CX + sx * (HW - RC + RC * Math.SQRT1_2)), z: Math.round(CZ + sz * (HW - RC + RC * Math.SQRT1_2)), r: 3, h: 15 });
TOWERS.push({ x: CX + HW, z: CZ, r: 3, h: 15 }); // behind the Council Hall
for (const z of [CZ - HW, CZ + HW]) for (const s of [-1, 1]) TOWERS.push({ x: RIVER.x + s * 8, z, r: 2, h: 14 }); // over the water gates
TOWERS.push({ x: GATE_X, z: CZ - 6, r: 2, h: 15, gate: true }, { x: GATE_X, z: CZ + 6, r: 2, h: 15, gate: true });
const LAMPS = [];
for (let x = GATE_X + 10; x <= DOOR_X - 4; x += 8) for (const s of [-5, 5]) {
  const z = AVE_Z + s;
  if (Math.hypot(x - MARKET.x, z - MARKET.z) < MARKET.r + 2 || riverD(x) < 7) continue;
  if ([INN, BARRACKS, ARCANA].some((r) => inRect(r, x, z, 2)) || OBELISKS.some((o) => Math.hypot(x - o.x, z - o.z) < 3)) continue;
  LAMPS.push({ x, z });
}
// steps up out of the river at the quays, away from the bridges
const STEPS = [];
for (let z = CZ - 66; z <= CZ + 66; z += 22) if (!BRIDGES.some((b) => Math.abs(z - b.z) < 6)) for (const s of [-1, 1]) STEPS.push({ x: RIVER.x + s * RIVER.w, z });
const STALLS = marketStalls(MARKET.x, MARKET.z, 7);
const BARBER = { x: MARKET.x - 4, z: MARKET.z + 11 };

function groundPlan(out) {
  const x0 = CX - HW - 4, x1 = CX + HW + 4, z0 = CZ - HW - 4, z1 = CZ + HW + 4;
  out.push({
    id: 'cc_ground', bbox: [x0, 0, z0, x1, H - 1, z1],
    paint(p) {
      p.cols(x0, z0, x1, z1, (x, z) => {
        const sd = wallSD(x, z), d = riverD(x);
        if (sd > 6) return;
        if (sd <= 1.5) {
          if (d <= RIVER.w + 0.5) { // the river between its quays
            p.set(x, BASE - 4, z, B.GRAVEL);
            for (let y = BASE - 3; y <= BASE - 1; y++) p.set(x, y, z, B.WATER);
            for (let y = BASE; y <= BASE + 30; y++) p.set(x, y, z, 0);
          } else {
            const mr = Math.hypot(x - MARKET.x, z - MARKET.z), hr = Math.hypot(x - HALL.x, z - HALL.z);
            let g = (x * 5 + z * 7) % 13 === 0 ? B.GRAVEL : B.COBBLE;
            if (Math.abs(z - AVE_Z) <= 3) g = (x + z) % 3 ? B.STONEBRICK : B.COBBLE;
            if (d <= RIVER.w + 1.5) g = B.STONEBRICK; // the quay's edge
            if (mr <= MARKET.r) g = Math.floor(mr) % 4 === 3 ? B.SANDSTONE : B.STONEBRICK;
            if (inRect(FORECOURT, x, z)) g = Math.abs(z - AVE_Z) <= 3 || (x + z) % 2 ? B.MARBLE : B.STONEBRICK;
            if (hr <= HALL.r + 3) g = B.MARBLE;
            if (d <= RIVER.w + 1.5) for (let y = BASE - 4; y < BASE; y++) p.set(x, y, z, B.STONEBRICK); // the quay wall
            p.set(x, BASE, z, g);
            for (let y = BASE + 1; y <= BASE + 30; y++) p.set(x, y, z, 0);
            // the fountain in the middle of the market
            if (mr < 3.5) {
              p.set(x, BASE, z, B.STONEBRICK);
              if (mr >= 2.5) p.set(x, BASE + 1, z, B.STONEBRICK);
              else if (mr < 1) { for (let y = BASE + 1; y <= BASE + 2; y++) p.set(x, y, z, B.STONEBRICK); p.set(x, BASE + 3, z, B.CRYSTAL); }
              else p.set(x, BASE + 1, z, B.WATER);
            }
          }
        }
        // the walls, grey, with the West Gate under its arch and a grille where the river passes under them
        if (sd > -3 && sd <= 0.5) {
          const gate = x < CX && Math.abs(z - CZ) <= 3, water = d <= RIVER.w + 0.5;
          for (let y = water ? BASE - 3 : BASE + 1; y <= BASE + WALL_H; y++) {
            if (gate && y <= BASE + 6 - (Math.abs(z - CZ) === 3 ? 1 : 0)) continue;
            if (water && y <= BASE + 2) { if (sd > -2 && sd <= -1) p.set(x, y, z, B.IRON_BARS); continue; }
            p.set(x, y, z, y >= BASE + WALL_H ? B.DARKSTONE : y <= BASE + 1 ? B.COBBLE : B.STONEBRICK);
          }
          if (sd > -1.2 && (x + z) % 2 === 0) p.set(x, BASE + WALL_H + 1, z, B.DARKSTONE);
          if (gate) p.set(x, BASE, z, B.STONEBRICK);
        }
        for (const t of TOWERS) {
          const dx = x - t.x, dz = z - t.z, dd = Math.hypot(dx, dz);
          if (dd > t.r + 0.5) continue;
          for (let y = BASE + 1; y <= BASE + t.h; y++) p.set(x, y, z, y % 4 === 0 ? B.DARKSTONE : B.STONEBRICK);
          for (let k = 0; k <= t.r + 1; k++) if (dd <= t.r + 0.5 - k * 0.9) p.set(x, BASE + t.h + 1 + k, z, B.ROOF_COPPER);
          if (t.gate && dx === -t.r && Math.abs(dz) <= 1) for (let y = BASE + 7; y <= BASE + 13; y++) p.set(x, y, z, dz ? B.CLOTH_GREEN : B.GOLD); // a green banner, gold down the middle, facing the road
        }
      });
      // the bridges: a stone deck over the water, a parapet each side with a lamp at each end
      for (const b of BRIDGES) for (let x = RIVER.x - RIVER.w - 1; x <= RIVER.x + RIVER.w + 1; x++) for (let z = b.z - b.h - 1; z <= b.z + b.h + 1; z++) {
        if (x < p.x0 || x > p.x1 || z < p.z0 || z > p.z1) continue;
        p.set(x, BASE, z, Math.abs(z - b.z) <= b.h ? B.STONEBRICK : B.COBBLE);
        if (Math.abs(z - b.z) === b.h + 1) {
          p.set(x, BASE + 1, z, B.STONEBRICK);
          if (riverD(x) === RIVER.w + 1) p.set(x, BASE + 2, z, B.LANTERN);
        }
      }
      for (const s of STEPS) if (s.x >= p.x0 && s.x <= p.x1 && s.z >= p.z0 && s.z <= p.z1) for (let z = s.z - 1; z <= s.z + 1; z++) { p.set(s.x, BASE - 1, z, B.STONEBRICK); p.set(s.x, BASE - 2, z, B.STONEBRICK); }
      for (const l of LAMPS) if (l.x >= p.x0 && l.x <= p.x1 && l.z >= p.z0 && l.z <= p.z1) { for (let y = BASE + 1; y <= BASE + 3; y++) p.set(l.x, y, l.z, B.STONEBRICK); p.set(l.x, BASE + 4, l.z, B.LANTERN); }
      // the two obelisks of the Councillors' Court: five bands of gold on each, one for each dragon of the council
      for (const o of OBELISKS) {
        if (o.x < p.x0 || o.x > p.x1 || o.z < p.z0 || o.z > p.z1) continue;
        for (let k = 1; k <= 10; k++) p.set(o.x, BASE + k, o.z, k % 2 === 0 ? B.GOLD : B.MARBLE);
        p.set(o.x, BASE + 11, o.z, B.CRYSTAL);
      }
      paintStalls(p, STALLS, BASE, [B.CLOTH_GREEN, B.WOOL_WHITE]);
      p.set(BARBER.x, BASE + 1, BARBER.z, B.CHAIR); p.set(BARBER.x, BASE + 1, BARBER.z + 1, B.BARREL);
    },
  });
  out.meta.market = { center: { x: MARKET.x, y: BASE + 1, z: MARKET.z + 10 }, stalls: stallMeta(STALLS, BASE), barber: { work: { x: BARBER.x + 1, y: BASE + 1, z: BARBER.z }, chair: { x: BARBER.x, y: BASE + 1, z: BARBER.z } } };
}

// Outside the walls the river runs on through the hills, north and south off the map.
function riverPlan(out) {
  out.push({
    id: 'cc_river', bbox: [RIVER.x - 9, BASE - 5, 0, RIVER.x + 9, BASE, COUNCIL.Z - 1],
    paint(p) {
      p.cols(RIVER.x - 9, 0, RIVER.x + 9, COUNCIL.Z - 1, (x, z) => {
        if (wallSD(x, z) <= 1.5) return;
        const h = Math.floor(councilHeight(x, z));
        if (h < BASE - 1) { p.set(x, h, z, riverD(x) <= RIVER.w + 0.5 ? B.GRAVEL : B.SAND); for (let y = h + 1; y <= BASE - 1; y++) p.set(x, y, z, B.WATER); }
      });
    },
  });
}

// The Council Hall: a round hall under a copper dome. Two rings of benches for the representatives of the races
// round a floor of sandstone; along the back the five great seats of the Dragon Councillors, each under its own
// colour; desks for the clerks inside the doors. (Real dragons could not sit in it: in this game the seats are
// kept for them, and the council's work is done by those who can.)
function hallPlan(out) {
  const R = HALL.r, top = BASE + 12, DOME = 11;
  const inAisle = (dx, dz, a) => (dx < 0 && Math.abs(dz) <= 2.5) || Math.abs(dx) <= 1.2 || Math.abs(Math.abs(a) - Math.PI / 4) < 0.12 || Math.abs(Math.abs(a) - (3 * Math.PI) / 4) < 0.1;
  out.push({
    id: 'cc_hall', bbox: [HALL.x - R - 2, BASE - 1, HALL.z - R - 2, HALL.x + R + 2, top + DOME + 5, HALL.z + R + 2],
    paint(p) {
      p.cols(HALL.x - R - 1, HALL.z - R - 1, HALL.x + R + 1, HALL.z + R + 1, (x, z) => {
        const dx = x - HALL.x, dz = z - HALL.z, d = Math.hypot(dx, dz), a = Math.atan2(dz, dx);
        if (d > R + 0.5) return;
        const door = dx < 0 && Math.abs(dz) <= 2;
        p.set(x, BASE, z, Math.abs(d - 5) < 0.5 ? B.GOLD : d < 4.5 ? B.SANDSTONE : (Math.floor(d) % 3 === 0 ? B.STONEBRICK : B.MARBLE));
        for (let y = BASE + 1; y <= top; y++) p.set(x, y, z, 0);
        // the round wall, with tall windows round it
        if (d > R - 1) {
          const k = Math.round(a / (Math.PI / 6)), win = Math.abs((a - (k * Math.PI) / 6) * R) < 1 && Math.abs(k) !== 6 && Math.abs(k) > 1;
          for (let y = BASE + 1; y <= top; y++) {
            if (door && y <= BASE + 7) continue;
            p.set(x, y, z, win && y >= BASE + 4 && y <= BASE + 9 ? B.GLASS : y <= BASE + 1 ? B.COBBLE : y === top ? B.DARKSTONE : B.STONEBRICK);
          }
        }
        // the dome
        for (let j = 1; j <= DOME; j++) {
          const rj = R * Math.sqrt(1 - (j / (DOME + 1)) ** 2);
          if (d <= rj + 0.5 && (d > rj - 1.6 || j === DOME)) p.set(x, top + j, z, B.ROOF_COPPER);
        }
        if (d < 0.5) for (let y = top + DOME + 1; y <= top + DOME + 3; y++) p.set(x, y, z, B.GOLD);
        // two rings of benches, with aisles from the doors and across the hall
        if (!inAisle(dx, dz, a) && ((d >= 7.5 && d < 8.5) || (d >= 10.5 && d < 11.5 && !(dx > 0 && Math.abs(a) < 0.95)))) p.set(x, BASE + 1, z, B.BENCH);
      });
      // the five great seats, and over each a hanging of its colour on the wall
      for (const s of SEATS) {
        p.box(s.x - 1, BASE + 1, s.z - 1, s.x + 1, BASE + 1, s.z + 1, B.MARBLE);
        p.set(s.x, BASE + 1, s.z, B.GOLD);
        const wx = Math.round(HALL.x + Math.cos(s.a) * (R - 0.6)), wz = Math.round(HALL.z + Math.sin(s.a) * (R - 0.6));
        for (let y = BASE + 3; y <= BASE + 8; y++) p.set(wx, y, wz, s.b);
      }
      // the speaker's stone in the middle, the clerks' desks inside the doors, and lamps round the walls
      p.set(HALL.x, BASE + 1, HALL.z, B.MARBLE); p.set(HALL.x, BASE + 2, HALL.z, B.CRYSTAL);
      for (const s of [-5, 5]) { p.set(HALL.x - 12, BASE + 1, HALL.z + s, B.DESK); p.set(HALL.x - 12, BASE + 1, HALL.z + s + Math.sign(s), B.BOOKSHELF); p.set(HALL.x - 12, BASE + 2, HALL.z + s + Math.sign(s), B.BOOKSHELF); }
      for (let k = 0; k < 8; k++) { if (k === 4) continue; const a = (k * Math.PI) / 4; p.set(Math.round(HALL.x + Math.cos(a) * (R - 2)), BASE + 6, Math.round(HALL.z + Math.sin(a) * (R - 2)), B.LANTERN); }
    },
  });
  const P = (x, z) => ({ x, y: BASE + 1, z });
  out.meta.council = {
    door: P(DOOR_X - 1, HALL.z), envoy: P(HALL.x - 3, HALL.z),
    clerks: [P(HALL.x - 11, HALL.z - 5), P(HALL.x - 11, HALL.z + 5)],
    // where the representatives sit by day: the walk between the rings of benches
    seats: [-5, -4, -2, 2, 4, 5, 3, -3].map((k) => { const a = (k * Math.PI) / 6; return P(Math.round(HALL.x + Math.cos(a) * 9.5), Math.round(HALL.z + Math.sin(a) * 9.5)); }),
  };
}

function lotsPlan(out) {
  const avoid = [INN, BARRACKS, ARCANA, COACH, HALL_R, FORECOURT];
  const lots = lotGrid(CX - HW + 4, CZ - HW + 4, CX + HW - 4, CZ + HW - 4, 13, 11, (l) => {
    const cs = [[l.x0, l.z0], [l.x1, l.z0], [l.x0, l.z1], [l.x1, l.z1]];
    if (cs.some(([x, z]) => wallSD(x, z) > -6)) return false;
    if (Math.abs(l.cz - AVE_Z) < 10) return false;
    if (l.x1 >= RIVER.x - 9 && l.x0 <= RIVER.x + 9) return false;
    if (cs.some(([x, z]) => Math.hypot(x - MARKET.x, z - MARKET.z) < MARKET.r + 5)) return false;
    return !avoid.some((r) => l.x1 >= r.x0 - 2 && l.x0 <= r.x1 + 2 && l.z1 >= r.z0 - 2 && l.z0 <= r.z1 + 2);
  });
  let n = 0, gi = 0;
  for (const l of lots) {
    const hs = hash2(l.x0, l.z0, 31);
    if (hs < 0.1) { // a garden: lawn, two trees, flowers, a bench and a lamp
      const trees = [[l.x0 + 2, l.z0 + 3], [l.x0 + 8, l.z0 + 7]];
      out.push({
        id: 'cc_garden_' + gi++, bbox: [l.x0 - 4, BASE, l.z0 - 4, l.x0 + 14, BASE + 14, l.z0 + 14],
        paint(p) {
          p.cols(l.x0, l.z0, l.x1, l.z1, (x, z) => {
            p.set(x, BASE, z, B.GRASS);
            const r = hash2(x, z, 67);
            if (r < 0.09) p.set(x, BASE + 1, z, r < 0.045 ? B.FLOWER_RED : B.FLOWER_YELLOW); else if (r > 0.94) p.set(x, BASE + 1, z, B.TALLGRASS);
          });
          for (const [x, z] of trees) tree(p, x, BASE + 1, z, hash2(x, z, 5) < 0.5 ? 'oak' : 'birch', hash2(x, z, 4));
          p.box(l.x0 + 4, BASE + 1, l.z0 + 5, l.x0 + 6, BASE + 1, l.z0 + 5, B.BENCH);
          for (let y = BASE + 1; y <= BASE + 3; y++) p.set(l.x0 + 5, y, l.z0 + 7, B.STONEBRICK);
          p.set(l.x0 + 5, BASE + 4, l.z0 + 7, B.LANTERN);
        },
      });
      continue;
    }
    // the houses of many peoples, in many fashions
    const w = 7 + Math.floor(hash2(l.x0, l.z0, 3) * 4), d = 7 + Math.floor(hash2(l.x0, l.z0, 4) * 4);
    const style = hs < 0.3 ? 'town' : hs < 0.48 ? 'townslate' : hs < 0.64 ? 'stone' : hs < 0.78 ? 'village' : hs < 0.9 ? 'noble' : 'imperialred';
    const floors = hash2(l.x0, l.z0, 9) < 0.45 ? 2 : 1;
    const rot = l.cx > RIVER.x ? 3 : l.cz > AVE_Z ? 0 : 2;
    const sx = rot % 2 === 0 ? w : d, sz = rot % 2 === 0 ? d : w;
    out.addBuilding([building({ id: 'cc_house_' + n++, kind: 'home', place: 'argland', style, floors, w, d, rot, y: BASE, x: l.x0 + Math.floor((11 - sx) / 2), z: l.z0 + Math.floor((11 - sz) / 2) })]);
  }
}

function coachPlan(out) {
  out.addBuilding([building({ id: 'cc_coach', kind: 'empty', place: 'argland', style: 'village', x: 12, z: CZ + 16, y: BASE, w: 9, d: 7, rot: 0 })]);
  out.push({
    id: 'cc_coachyard', bbox: [COACH.x0, BASE - 1, COACH.z0, COACH.x1, BASE + 8, COACH.z1],
    paint(p) {
      // a long-distance coach: a closed green body on four wheels, a roof rail, a lamp by the box
      for (const [x, z] of [[22, CZ + 8], [22, CZ + 11], [25, CZ + 8], [25, CZ + 11]]) p.set(x, BASE + 1, z, B.LOG);
      p.box(22, BASE + 2, CZ + 8, 25, BASE + 3, CZ + 11, B.DARK_PLANKS);
      p.set(22, BASE + 3, CZ + 9, B.GLASS); p.set(25, BASE + 3, CZ + 10, B.GLASS);
      p.box(22, BASE + 4, CZ + 8, 25, BASE + 4, CZ + 11, B.CLOTH_GREEN);
      p.set(26, BASE + 3, CZ + 8, B.LANTERN);
      for (let z = CZ + 8; z <= CZ + 26; z += 5) p.set(30, BASE + 1, z, B.FENCE);
    },
  });
}

export function councilPlan() {
  const out = newPlan();
  groundPlan(out);
  riverPlan(out);
  hallPlan(out);
  out.addBuilding([
    building({ id: 'cc_inn', kind: 'inn', place: 'argland', style: 'town', x: INN.x0, z: INN.z0, y: BASE, w: 14, d: 13, rot: 2, floors: 2 }),
    building({ id: 'cc_barracks', kind: 'barracks', place: 'argland', style: 'stone', x: BARRACKS.x0, z: BARRACKS.z0, y: BASE, w: 11, d: 9, rot: 0 }),
    building({ id: 'cc_arcana', kind: 'magic', place: 'argland', style: 'imperial', x: ARCANA.x0, z: ARCANA.z0, y: BASE, w: 11, d: 9, rot: 2 }),
  ]);
  coachPlan(out);
  lotsPlan(out);
  signs(out, 'cc_signs', [
    { x: MARKET.x + 15, z: AVE_Z - 5, label: 'Signpost', text: 'The market square. East: the arcanists\' house, the bridge and the Council Hall. West: the Council Inn, the guard house and the West Gate, and the road to the Empire.' },
    { x: INN.x0 + 3, z: INN.z1 + 3, label: 'The Council Inn', text: 'The Council Inn. Rooms for travellers of every people, beds long and short. Ask the innkeeper.' },
    { x: ARCANA.x0 - 2, z: ARCANA.z1 + 3, label: 'The arcanists\' house', text: 'The arcanists\' house. Potions, rings and books of magic. They buy magic and potions.' },
    { x: DOOR_X - 3, z: AVE_Z - 4, label: 'The Council Hall', text: 'The Council Hall of the Argland Council State. Here the representatives of the peoples sit in council, and five great seats are kept for the dragon lords. The Council\'s envoy hears travellers from the Kingdom.' },
    { x: 20, z: CZ - 5, label: 'Coach yard', text: 'The coach yard of the Council City. Coaches west to the Empire and the Kingdom; ask the coachmaster. Walk on down the road to set out on foot.' },
    { x: GATE_X + 5, z: CZ - 5, label: 'The West Gate', text: 'The Argland Council State. All peoples who keep the Council\'s peace are welcome within these walls.' },
  ], BASE, COUNCIL.X, COUNCIL.Z);
  const bar = out.buildings.cc_barracks;
  out.meta.argland = {
    center: { x: MARKET.x, y: BASE + 1, z: MARKET.z - 10 },
    arrival: { x: 24, y: BASE + 1, z: CZ + 4 }, arrivalYaw: Math.PI / 2, // facing east, up the road to the gate
    jail: { x: bar.door.x + 2, y: BASE + 1, z: bar.door.z },
    exitNote: 'The coach road home leaves by the West Gate.',
    landmarks: [
      { id: 'hall', name: 'the Council Hall', short: 'Council Hall', x: HALL.x, z: HALL.z },
      { id: 'market', name: 'the market square', short: 'Market', x: MARKET.x, z: MARKET.z },
      { id: 'inn', name: 'the Council Inn', short: 'Council Inn', x: INN.x0 + 7, z: INN.z1 + 1 },
      { id: 'arcana', name: 'the arcanists\' house', short: 'Arcanists', x: ARCANA.x0 + 5, z: ARCANA.z1 + 1 },
      { id: 'bridge', name: 'the bridge', short: 'Bridge', x: RIVER.x, z: AVE_Z },
      { id: 'gate', name: 'the West Gate and the coach yard', short: 'West Gate', x: GATE_X, z: CZ },
    ],
  };
  // where the city's people stroll by day: the avenue, the quays and the Councillors' Court
  const streets = [];
  for (let x = GATE_X + 8; x <= DOOR_X - 3; x += 9) if (riverD(x) > 6 && Math.hypot(x - MARKET.x, AVE_Z - MARKET.z) > 4) streets.push({ x, y: BASE + 1, z: AVE_Z });
  for (let z = CZ - 60; z <= CZ + 60; z += 12) for (const s of [-7, 7]) if (Math.abs(z - AVE_Z) > 4) streets.push({ x: RIVER.x + s, y: BASE + 1, z });
  out.meta.argland.streets = streets;
  out.meta.posts = [
    { x: GATE_X + 6, y: BASE + 1, z: CZ - 4 }, { x: GATE_X + 6, y: BASE + 1, z: CZ + 4 },
    { x: MARKET.x, y: BASE + 1, z: MARKET.z - 15 }, { x: MARKET.x, y: BASE + 1, z: MARKET.z + 15 },
    { x: RIVER.x + 8, y: BASE + 1, z: AVE_Z - 5 }, { x: RIVER.x + 8, y: BASE + 1, z: AVE_Z + 5 },
    { x: DOOR_X - 2, y: BASE + 1, z: AVE_Z - 4 }, { x: DOOR_X - 2, y: BASE + 1, z: AVE_Z + 4 },
  ];
  out.meta.coach = { work: { x: 16, y: BASE + 1, z: CZ + 12 } };
  return mentorGrounds(out, 'argland');
}

// ------------------------------------------------------------------------------------------ the map screen
export function councilMapImage(plan) {
  const N = COUNCIL.X, img = new Uint8ClampedArray(N * N * 4);
  const roof = { town: [168, 76, 58], townslate: [86, 92, 110], stone: [120, 118, 112], village: [176, 150, 80], noble: [86, 92, 110], imperialred: [168, 76, 58], imperial: [90, 150, 130] };
  const owner = new Int32Array(N * N).fill(-1), list = Object.values(plan.buildings);
  list.forEach((b, i) => { const [x0, , z0, x1, , z1] = b.bbox; for (let z = Math.max(0, z0 + 1); z <= Math.min(N - 1, z1 - 1); z++) for (let x = Math.max(0, x0 + 1); x <= Math.min(N - 1, x1 - 1); x++) owner[z * N + x] = i; });
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const sd = wallSD(x, z), d = riverD(x);
    let c;
    if (d <= RIVER.w + 0.5 && !(sd <= 1.5 && onBridge(x, z))) c = [60, 110, 160];
    else if (sd > 0.5) {
      const e = Math.min(x, z, N - 1 - x, N - 1 - z), t = treeSpot(x, z) && hash2(x >> 2, z >> 2, 7) < 0.08 + smoothstep(46, 12, e) * 0.6;
      c = onRoad(x, z) ? [176, 150, 100] : t ? [52, 92, 44] : [104 + (councilHeight(x, z) - BASE) * 3, 146, 70];
    } else if (sd > -3) c = [110, 110, 112];
    else if (Math.hypot(x - HALL.x, z - HALL.z) <= HALL.r + 0.5) c = [96, 160, 136];
    else if (owner[z * N + x] >= 0) c = roof[list[owner[z * N + x]].style] || [150, 120, 90];
    else if (Math.hypot(x - MARKET.x, z - MARKET.z) <= MARKET.r) c = Math.hypot(x - MARKET.x, z - MARKET.z) < 3 ? [70, 120, 170] : [196, 186, 160];
    else if (inRect(FORECOURT, x, z)) c = [226, 222, 212];
    else if (Math.abs(z - AVE_Z) <= 3 || onBridge(x, z)) c = [184, 180, 172];
    else c = [140, 138, 134];
    const i = (z * N + x) * 4;
    img[i] = c[0]; img[i + 1] = c[1]; img[i + 2] = c[2]; img[i + 3] = 255;
  }
  return img;
}

export class CouncilCityGenerator extends MapCity {
  constructor(flags = {}) {
    super({
      region: 'argland', X: COUNCIL.X, Z: COUNCIL.Z, flags, plan: councilPlan(), seed: 23,
      height: councilHeight, treeSpot,
      top: (x, z) => (onRoad(x, z) || (x <= GATE_X + 1 && Math.abs(z - CZ) <= 3.4 && hash2(x, z, 9) < 0.5) ? B.PATH : B.GRASS),
      wild: (x, z) => wallSD(x, z) > 3 && rectDist(COACH, x, z) > 0 && riverD(x) > RIVER.w + 3,
      inside: (x, z) => wallSD(x, z) < 2,
      district: districtAt,
      exit: (x, z) => x < 10 && Math.abs(z - CZ) < 7,
      exitLabel: 'Travel: the road back west',
      image: councilMapImage,
    });
  }
}
