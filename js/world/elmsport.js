// Elmsport, the walled port town in the quieter south of the Roble Holy Kingdom: a map of its own that you walk once
// the long west road has brought you there (rpg/travel.js CITY_MAPS). The Holy Kingdom, its paladins and its Great
// Wall are the books'; the town and everything in it are this game's: the quay and its two piers, the lighthouse at
// the end of the mole, the market square, the Lantern and Anchor, the Paladin Order's house, the East Gate with the
// coach yard outside it, and the hill above the town that ends in a cliff over the sea.
import { mentorGrounds } from './grounds.js';
import { B } from '../data/blocks.js';
import { WORLD } from './geo.js';
import { building, newPlan } from './structures.js';
import { tree } from './gen.js';
import { fbm, smoothstep, lerp, hash2 } from '../core/math.js';
import { PREVIEWS } from '../data/previews.js';
import { MapCity, rect, inRect, rectDist, lotGrid, signs, marketStalls, paintStalls, stallMeta } from './citymap.js';

const { H } = WORLD;
export const ELM = { X: 208, Z: 176, base: 26, sea: 24 };
const BASE = ELM.base, SEA = ELM.sea;
// the town inside its walls, open to the sea on the west
const TOWN = rect(50, 48, 166, 148), WALL_H = 9, T = 3;
const QUAY = rect(50, 51, 63, 145), MAIN_Z = 100, NORTH_X = 104;
const MARKET = { x: 85, z: MAIN_Z, r: 12 };
const ORDER = rect(110, 54, 143, 93); // the Paladin Order's precinct
const INN = rect(70, 114, 83, 126), CHAPEL = rect(84, 52, 100, 68);
const COACH = rect(171, 80, 193, 95);
const PIERS = [{ z: 77, x0: 26 }, { z: 125, x0: 24 }];
const MOLE = { z: 143, x0: 15 }, LIGHT = { x: 17, z: 143, r: 3, h: 17 };
const SHIPS = [{ x: 37, z: 71, len: 11 }, { x: 36, z: 131, len: 10 }];

// ------------------------------------------------------------------------------------------ the land
export function coastX(z) { // the sea lies west of this
  if (z >= TOWN.z0 && z <= TOWN.z1) return TOWN.x0;
  const n = (fbm(z / 17, 3.3, 5119, 2) - 0.5) * 9;
  return z < TOWN.z0 ? TOWN.x0 + (TOWN.z0 - z) * 0.22 + n * smoothstep(0, 14, TOWN.z0 - z) : TOWN.x0 + (z - TOWN.z1) * 0.8 + n * smoothstep(0, 14, z - TOWN.z1);
}
const inTown = (x, z, m = 0) => inRect(TOWN, x, z, m);
// the path from the postern in the north wall: up the hill, then west to the cliff and east to the cave
const PATH = [[[NORTH_X, 47], [NORTH_X, 34], [112, 29], [150, 32], [160, 33]], [[NORTH_X, 34], [96, 28], [86, 27]]];
function pathD(x, z) {
  let d = 99;
  for (const L of PATH) for (let i = 1; i < L.length; i++) {
    const [ax, az] = L[i - 1], [bx, bz] = L[i], vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)));
    d = Math.min(d, Math.hypot(x - ax - vx * t, z - az - vz * t));
  }
  return d;
}
const onRoad = (x, z) => (x > TOWN.x1 && Math.abs(z - MAIN_Z) <= 2.4) || (z < TOWN.z0 && pathD(x, z) <= 1.5);
export function elmHeight(x, z) {
  const c = coastX(z), out = rectDist(TOWN, x, z);
  if (x < c) return Math.max(15, SEA - 2 - (c - x) * (z > TOWN.z1 ? 0.35 : 1.6));
  if (out < 2) return BASE;
  let h = BASE + (fbm(x / 34, z / 34, 5121, 3) - 0.5) * 5 * smoothstep(3, 22, out);
  if (z < TOWN.z0) h += 11 * smoothstep(46, 16, z); // the hill over the town; where it meets the sea, a cliff
  h += smoothstep(26, 3, Math.min(ELM.X - 1 - x, ELM.Z - 1 - z)) * 9 * (z > TOWN.z1 ? smoothstep(4, 40, x - c) : 1);
  if (z > TOWN.z1) h = lerp(SEA - 0.2, h, smoothstep(0, 16, x - c)); // a beach to the south
  if (x > TOWN.x1) { h = lerp(h, BASE, smoothstep(11, 4, Math.abs(z - MAIN_Z))); h = lerp(h, BASE, smoothstep(9, 0, rectDist(COACH, x, z))); }
  return Math.max(SEA - 0.2, h);
}
function treeSpot(x, z) {
  if (rectDist(TOWN, x, z) < 6 || x < coastX(z) + 9 || rectDist(COACH, x, z) < 4 || pathD(x, z) < 5) return false;
  if (x > TOWN.x1 && Math.abs(z - MAIN_Z) < 7) return false;
  return x > 2 && z > 2 && x < ELM.X - 3 && z < ELM.Z - 3;
}
export function districtAt(x, z) {
  if (x < coastX(z)) return 'Elmsport: the harbour';
  if (!inTown(x, z)) return z < TOWN.z0 ? (x < 118 ? 'Elmsport: the cliff' : 'Elmsport: the hill above the town') : x > TOWN.x1 ? 'Elmsport: the coach road' : 'Elmsport: the beach';
  if (inRect(ORDER, x, z)) return 'Elmsport: the Paladin Order\'s house';
  if (inRect(QUAY, x, z)) return 'Elmsport: the quay';
  if (Math.hypot(x - MARKET.x, z - MARKET.z) < MARKET.r + 2) return 'Elmsport: the market square';
  if (x > TOWN.x1 - 14 && Math.abs(z - MAIN_Z) < 9) return 'Elmsport: the East Gate';
  return 'Elmsport: ' + (z < MAIN_Z ? 'the Chapel Quarter' : x < NORTH_X ? 'the Sailors\' Quarter' : 'the Ropemakers\' Quarter');
}

// ------------------------------------------------------------------------------------------ the plan
const onStreet = (x, z) => (Math.abs(z - MAIN_Z) <= 3 && x >= QUAY.x1) || (Math.abs(x - NORTH_X) <= 2) || (x >= 64 && x <= 68);
const TOWERS = [[52, 49], [52, 147], [165, 49], [165, 147], [NORTH_X + 32, 49], [NORTH_X - 24, 49], [90, 147], [128, 147], [165, 72], [165, 124]].map(([x, z]) => ({ x, z, r: 3, h: 13 }))
  .concat([[165, MAIN_Z - 6], [165, MAIN_Z + 6]].map(([x, z]) => ({ x, z, r: 2, h: 15, gate: true })));
const LAMPS = [];
for (let x = 72; x <= 160; x += 11) for (const s of [-5, 5]) if (Math.hypot(x - MARKET.x, s) > MARKET.r + 1) LAMPS.push({ x, z: MAIN_Z + s });
for (let z = 56; z <= 142; z += 10) if (Math.abs(z - MAIN_Z) > 6) LAMPS.push({ x: 64, z }, ...(z > MAIN_Z ? [{ x: NORTH_X + 4, z }] : [{ x: NORTH_X - 4, z }]));
const STALLS = marketStalls(MARKET.x, MARKET.z, 7);
const BARBER = { x: MARKET.x + 5, z: MARKET.z - 13 };

function groundPlan(out) {
  // the sea, from the quay out to the edge of the map
  out.push({
    id: 'elm_sea', bbox: [0, 0, 0, 100, H - 1, ELM.Z - 1],
    paint(p) {
      p.cols(0, 0, 100, ELM.Z - 1, (x, z) => {
        const h = Math.floor(elmHeight(x, z));
        for (let y = h + 1; y <= SEA; y++) if (p.get(x, y, z) === 0) p.set(x, y, z, B.WATER);
      });
    },
  });
  out.push({
    id: 'elm_ground', bbox: [TOWN.x0 - 5, 0, TOWN.z0 - 5, TOWN.x1 + 5, H - 1, TOWN.z1 + 5],
    paint(p) {
      p.cols(TOWN.x0 - 5, TOWN.z0 - 5, TOWN.x1 + 5, TOWN.z1 + 5, (x, z) => {
        if (inTown(x, z)) {
          const mr = Math.hypot(x - MARKET.x, z - MARKET.z), k = (x * 7 + z * 3) % 11;
          let g = k === 0 ? B.GRAVEL : k < 4 ? B.PATH : B.COBBLE;
          if (onStreet(x, z)) g = (x + z) % 2 ? B.SANDSTONE : B.COBBLE;
          if (inRect(QUAY, x, z)) g = x === QUAY.x0 ? B.STONEBRICK : (x + z * 2) % 7 === 0 ? B.COBBLE : B.STONEBRICK;
          if (inRect(ORDER, x, z)) g = (x + z) % 5 === 0 ? B.MARBLE : B.SANDSTONE;
          if (mr <= MARKET.r) g = Math.floor(mr) % 4 === 3 ? B.STONEBRICK : B.SANDSTONE;
          p.set(x, BASE, z, g);
          for (let y = BASE + 1; y <= BASE + 26; y++) p.set(x, y, z, 0);
          if (x === TOWN.x0) for (let y = 15; y < BASE; y++) p.set(x, y, z, B.STONEBRICK); // the quay's face
          // a well in the middle of the market
          if (mr < 2.3) p.set(x, BASE + 1, z, mr > 1.1 ? B.COBBLE : B.WATER);
          // the walls on the three sides that are land
          const w = Math.min(z - TOWN.z0, TOWN.z1 - z, TOWN.x1 - x);
          if (w < T) {
            const east = TOWN.x1 - x < T, gate = (east && Math.abs(z - MAIN_Z) <= 3 && x > 100) || (z - TOWN.z0 < T && Math.abs(x - NORTH_X) <= 1);
            const arch = east ? 6 : 4;
            for (let y = BASE + 1; y <= BASE + WALL_H; y++) if (!(gate && y <= BASE + arch)) p.set(x, y, z, y >= BASE + WALL_H ? B.SANDSTONE : y <= BASE + 2 ? B.STONEBRICK : (x + y * 3 + z) % 13 === 0 ? B.COBBLE : B.SANDSTONE);
            if (w === 0 && (x + z) % 2 === 0) p.set(x, BASE + WALL_H + 1, z, B.SANDSTONE);
          }
        }
        for (const t of TOWERS) {
          const d = Math.hypot(x - t.x, z - t.z); if (d > t.r + 0.5) continue;
          if (x > TOWN.x1 - 6 && Math.abs(z - MAIN_Z) <= 3) continue; // never in the gateway
          for (let y = BASE - 3; y <= BASE + t.h; y++) p.set(x, y, z, y % 6 === 0 ? B.STONEBRICK : B.SANDSTONE);
          for (let k = 0; k <= t.r + 1; k++) if (d <= t.r + 0.5 - k * 0.9) p.set(x, BASE + t.h + 1 + k, z, B.ROOF_RED);
          if (t.gate && x === t.x + t.r && Math.abs(z - t.z) <= 1) for (let y = BASE + 8; y <= BASE + 13; y++) p.set(x, y, z, z === t.z ? B.GOLD : B.WOOL_WHITE); // the Order's white and gold over the road
        }
      });
      for (const l of LAMPS) if (l.x >= p.x0 && l.x <= p.x1 && l.z >= p.z0 && l.z <= p.z1 && !inRect(ORDER, l.x, l.z)) { for (let y = BASE + 1; y <= BASE + 3; y++) p.set(l.x, y, l.z, B.LOG); p.set(l.x, BASE + 4, l.z, B.LANTERN); }
      paintStalls(p, STALLS, BASE, [B.WOOL_WHITE, B.WOOL_BLUE]);
      p.set(BARBER.x, BASE + 1, BARBER.z, B.CHAIR); p.set(BARBER.x, BASE + 1, BARBER.z - 1, B.BARREL);
      // the quay: bollards along the edge, barrels, crates and sacks of the day's landings
      for (let z = 54; z <= 142; z += 6) p.set(TOWN.x0, BASE + 1, z, B.LOG);
      for (let z = 56; z <= 140; z += 7) {
        const r = hash2(z, 5, 71); if (Math.abs(z - PIERS[0].z) < 4 || Math.abs(z - PIERS[1].z) < 4 || Math.abs(z - MAIN_Z) < 6 || (z > 78 && z < 92)) continue;
        p.set(61, BASE + 1, z, B.CRATE); p.set(62, BASE + 1, z, r < 0.5 ? B.BARREL : B.SACKS); p.set(61, BASE + 1, z + 1, r > 0.4 ? B.BARREL : B.POTS); if (r > 0.6) p.set(61, BASE + 2, z, B.CRATE);
      }
    },
  });
  // the piers, the mole and its lighthouse, and two ships at their moorings
  out.push({
    id: 'elm_piers', bbox: [0, 12, 60, TOWN.x0, BASE + 24, 160],
    paint(p) {
      for (const P of PIERS) for (let x = P.x0; x < TOWN.x0; x++) for (let z = P.z - 1; z <= P.z + 1; z++) {
        p.set(x, BASE, z, B.PLANKS);
        if (z !== P.z && (x - P.x0) % 5 === 0) { for (let y = 15; y < BASE; y++) p.set(x, y, z, B.LOG); p.set(x, BASE + 1, z, B.LOG); }
      }
      for (const P of PIERS) { p.set(P.x0, BASE + 1, P.z, B.LOG); p.set(P.x0, BASE + 2, P.z, B.LANTERN); }
      for (let x = MOLE.x0 - 3; x < TOWN.x0; x++) for (let z = MOLE.z - 2; z <= MOLE.z + 2; z++) {
        for (let y = 13; y <= BASE; y++) p.set(x, y, z, y === BASE ? ((x + z) % 3 ? B.STONEBRICK : B.COBBLE) : B.STONE);
        if (Math.abs(z - MOLE.z) === 2 && x % 3 === 0) p.set(x, BASE + 1, z, B.COBBLE);
      }
      for (let x = LIGHT.x - 4; x <= LIGHT.x + 4; x++) for (let z = LIGHT.z - 4; z <= LIGHT.z + 4; z++) {
        const d = Math.hypot(x - LIGHT.x, z - LIGHT.z); if (d > LIGHT.r + 1.4) continue;
        for (let y = 13; y <= BASE; y++) p.set(x, y, z, y === BASE ? B.STONEBRICK : B.STONE);
        const lit = BASE + LIGHT.h;
        if (d <= LIGHT.r + 0.3) for (let y = BASE + 1; y <= lit; y++) p.set(x, y, z, Math.floor((y - BASE) / 4) % 2 ? B.WOOL_RED : B.PLASTER);
        if (d <= LIGHT.r + 1.4) p.set(x, lit + 1, z, B.STONEBRICK);
        if (d <= 1.5) for (let y = lit + 2; y <= lit + 3; y++) p.set(x, y, z, d < 0.5 ? B.LANTERN : d <= 1.1 ? B.GLASS : B.GLASS);
        if (d <= 2.3) p.set(x, lit + 4, z, B.ROOF_RED); if (d <= 1.1) p.set(x, lit + 5, z, B.ROOF_RED); if (d < 0.5) p.set(x, lit + 6, z, B.GOLD);
      }
      p.set(LIGHT.x + LIGHT.r, BASE + 1, LIGHT.z, B.DARK_PLANKS); p.set(LIGHT.x + LIGHT.r, BASE + 2, LIGHT.z, B.DARK_PLANKS); // its shut door
      for (const s of SHIPS) {
        for (let u = -s.len; u <= s.len; u++) {
          const f = Math.abs(u) / s.len, beam = 3.4 * (1 - f ** 3), up = f > 0.8 ? 1 : 0;
          for (let w = -3; w <= 3; w++) {
            if (Math.abs(w) > beam) continue;
            const edge = Math.abs(w) + 1 > beam || Math.abs(u) === s.len;
            for (let y = SEA - 2; y <= SEA + 2 + up; y++) {
              const b = edge ? (y === SEA + 2 + up ? B.LOG : y >= SEA + 1 ? B.PLANKS : B.DARK_PLANKS) : y === SEA + 1 + up ? B.PLANKS : y <= SEA - 1 ? B.DARK_PLANKS : 0;
              p.set(s.x + u, y, s.z + w, b);
            }
          }
        }
        for (const [u, h] of [[-4, 13], [4, 15]]) {
          for (let y = SEA + 1; y <= SEA + h; y++) p.set(s.x + u, y, s.z, B.LOG);
          for (let w = -3; w <= 3; w++) { p.set(s.x + u, SEA + h - 2, s.z + w, B.LOG); if (Math.abs(w) < 3) p.set(s.x + u, SEA + h - 3, s.z + w, B.WOOL_WHITE); } // sails furled on their yards
        }
        p.set(s.x - 1, SEA + 2, s.z + 1, B.CRATE); p.set(s.x + 1, SEA + 2, s.z - 1, B.BARREL); p.set(s.x + s.len - 2, SEA + 3, s.z, B.LANTERN);
      }
    },
  });
  out.meta.market = { center: { x: MARKET.x, y: BASE + 1, z: MARKET.z + 10 }, stalls: stallMeta(STALLS, BASE), barber: { work: { x: BARBER.x + 1, y: BASE + 1, z: BARBER.z }, chair: { x: BARBER.x, y: BASE + 1, z: BARBER.z } } };
}

function lotsPlan(out) {
  const avoid = [INN, ORDER, CHAPEL, rect(64, 70, 82, 93), rect(64, 128, 86, 144), rect(NORTH_X - 3, TOWN.z0, NORTH_X + 3, TOWN.z1)];
  const ok = (l) => {
    if (l.z1 > TOWN.z1 - T - 2 || l.x1 > TOWN.x1 - T - 2 || l.z0 < TOWN.z0 + T + 1) return false;
    if (l.z1 >= MAIN_Z - 5 && l.z0 <= MAIN_Z + 5) return false;
    if ([[l.x0, l.z0], [l.x1, l.z0], [l.x0, l.z1], [l.x1, l.z1]].some(([x, z]) => Math.hypot(x - MARKET.x, z - MARKET.z) < MARKET.r + 2)) return false;
    return !avoid.some((r) => l.x1 >= r.x0 - 1 && l.x0 <= r.x1 + 1 && l.z1 >= r.z0 - 1 && l.z0 <= r.z1 + 1);
  };
  // either side of the cliff street, either side of the main street
  const lots = [[71, 53], [88, 70], [109, 53], [146, 53], [88, 114], [109, 107]].flatMap(([x, z]) => lotGrid(x, z, x < 109 ? 101 : 161, z < MAIN_Z ? 95 : 144, 12, 11, ok))
    .filter((l, i, all) => !all.slice(0, i).some((o) => l.x0 <= o.x1 + 1 && l.x1 >= o.x0 - 1 && l.z0 <= o.z1 + 1 && l.z1 >= o.z0 - 1));
  let n = 0;
  for (const l of lots) {
    const hs = hash2(l.x0, l.z0, 31);
    const w = 7 + Math.floor(hash2(l.x0, l.z0, 3) * 4), d = 7 + Math.floor(hash2(l.x0, l.z0, 4) * 4);
    const rot = Math.abs(l.cz - MAIN_Z) < 16 ? (l.cz > MAIN_Z ? 0 : 2) : l.cx > NORTH_X ? 3 : 1;
    const sx = rot % 2 === 0 ? w : d, sz = rot % 2 === 0 ? d : w;
    out.addBuilding([building({ id: 'elm_house_' + n++, kind: 'home', place: 'holy', style: hs < 0.7 ? 'whitewash' : 'town', floors: hash2(l.x0, l.z0, 9) < 0.35 ? 2 : 1, w, d, rot, y: BASE, x: l.x0 + Math.floor((11 - sx) / 2), z: l.z0 + Math.floor((11 - sz) / 2) })]);
  }
}

export function elmPlan() {
  const out = newPlan();
  groundPlan(out);
  out.addBuilding([
    building({ id: 'elm_inn', kind: 'inn', place: 'holy', style: 'whitewash', x: INN.x0, z: INN.z0, y: BASE, w: 14, d: 13, rot: 0, floors: 2 }),
    building({ id: 'elm_order', kind: 'barracks', place: 'holy', style: 'holy', x: 120, z: 79, y: BASE, w: 15, d: 11, rot: 2 }),
    building({ id: 'elm_harbour', kind: 'home', place: 'holy', style: 'noble', x: 71, z: 71, y: BASE, w: 9, d: 8, rot: 3 }),
    building({ id: 'elm_store_0', kind: 'warehouse', place: 'holy', style: 'townslate', x: 70, z: 82, y: BASE, w: 11, d: 11, rot: 3 }),
    building({ id: 'elm_store_1', kind: 'warehouse', place: 'holy', style: 'townslate', x: 70, z: 130, y: BASE, w: 13, d: 12, rot: 3 }),
    building({ id: 'elm_coach', kind: 'empty', place: 'holy', style: 'village', x: 183, z: 84, y: BASE, w: 9, d: 7, rot: 2 }),
  ]);
  out.push({
    id: 'elm_coachyard', bbox: [COACH.x0, BASE - 1, COACH.z0, COACH.x1, BASE + 8, COACH.z1],
    paint(p) { // the Holy Kingdom's road coach: a white body on four wheels, a blue roof, a lamp by the box
      for (const [x, z] of [[173, 86], [173, 89], [176, 86], [176, 89]]) p.set(x, BASE + 1, z, B.LOG);
      p.box(173, BASE + 2, 86, 176, BASE + 3, 89, B.PLASTER); p.set(173, BASE + 3, 87, B.GLASS); p.set(176, BASE + 3, 88, B.GLASS);
      p.box(173, BASE + 4, 86, 176, BASE + 4, 89, B.WOOL_BLUE); p.set(177, BASE + 3, 86, B.LANTERN);
      for (let x = 172; x <= 193; x += 4) p.set(x, BASE + 1, 81, B.FENCE);
      { const V = PREVIEWS.holy_north, x = Math.floor(V.x), z = Math.floor(V.z); p.set(x, BASE + 1, z, B.VIEW_STONE); p.set(x, BASE + 2, z, B.VIEW_STONE); } // the north, floating over its stone
    },
  });
  lotsPlan(out);
  signs(out, 'elm_signs', [
    { x: MARKET.x + 13, z: MAIN_Z + 5, label: 'Signpost', text: 'Elmsport. West: the market and the quay. East: the East Gate and the coach yard. North: the Paladin Order\'s house, and the postern to the cliff.' },
    { x: INN.x0 + 3, z: INN.z0 - 2, label: 'The Lantern and Anchor', text: 'The Lantern and Anchor. Beds, ale, and a lamp in the window for every ship that is late.' },
    { x: 118, z: 94, label: 'The Paladin Order', text: 'The house of the Paladin Order in Elmsport. Volunteers for the Great Wall: ask for the recruiting sergeant.' },
    { x: 64, z: 80, label: 'The harbour', text: 'Harbour of Elmsport. Pay your dues to the harbour-master before you unload.' },
    { x: NORTH_X + 3, z: 53, label: 'The postern', text: 'The cliff path. Mind the edge in a west wind.' },
    { x: 170, z: 95, label: 'Coach yard', text: 'Coaches to the Re-Estize Kingdom leave by the east road; ask the coachmaster. Walk on up the road to set out on foot.' },
  ], BASE, ELM.X, ELM.Z);
  const ord = out.buildings.elm_order;
  out.meta.holy = {
    center: { x: MARKET.x, y: BASE + 1, z: MAIN_Z - 10 },
    arrival: { x: 178, y: BASE + 1, z: MAIN_Z }, arrivalYaw: -Math.PI / 2,
    jail: { x: ord.door.x + 2, y: BASE + 1, z: ord.door.z },
    exitNote: 'The coach road home leaves by the East Gate.',
    landmarks: [
      { id: 'market', name: 'the market square', short: 'Market', x: MARKET.x, z: MARKET.z },
      { id: 'quay', name: 'the quay and its piers', short: 'Quay', x: 56, z: 100 },
      { id: 'order', name: 'the Paladin Order\'s house', short: 'Paladin Order', x: ord.door.x, z: ord.door.z + 1 },
      { id: 'inn', name: 'the Lantern and Anchor', short: 'Lantern and Anchor (inn)', x: INN.x0 + 7, z: INN.z0 - 1 },
      { id: 'light', name: 'the lighthouse', short: 'Lighthouse', x: LIGHT.x + 6, z: LIGHT.z },
      { id: 'gate', name: 'the East Gate and the coach yard', short: 'East Gate', x: TOWN.x1, z: MAIN_Z },
    ],
    field: { x: 192, y: BASE + 1, z: MAIN_Z }, // where the war bands are met when you volunteer (ui.js openAbroad 'front')
  };
  const streets = [];
  for (let x = 72; x <= 158; x += 9) if (Math.abs(x - MARKET.x) > MARKET.r) streets.push({ x, y: BASE + 1, z: MAIN_Z });
  for (let z = 58; z <= 140; z += 9) { if (Math.abs(z - MAIN_Z) > 6) streets.push({ x: NORTH_X, y: BASE + 1, z }); streets.push({ x: 57, y: BASE + 1, z }); }
  out.meta.holy.streets = streets;
  out.meta.posts = [
    { x: 160, y: BASE + 1, z: MAIN_Z - 3 }, { x: 160, y: BASE + 1, z: MAIN_Z + 3 }, { x: 114, y: BASE + 1, z: 92 }, { x: 139, y: BASE + 1, z: 92 },
    { x: 59, y: BASE + 1, z: 97 }, { x: MARKET.x + 2, y: BASE + 1, z: MAIN_Z + 11 },
  ];
  out.meta.coach = { work: { x: 179, y: BASE + 1, z: 90 } };
  out.meta.quay = [[56, 72], [54, 95], [57, 108], [55, 118], [58, 134], [40, 77], [34, 125], [44, 143]].map(([x, z]) => ({ x, y: BASE + 1, z }));
  return mentorGrounds(out, 'holy');
}

// ------------------------------------------------------------------------------------------ the map screen
export function elmMapImage(plan) {
  const { X, Z } = ELM, img = new Uint8ClampedArray(X * Z * 4);
  const roof = { holy: [220, 218, 210], whitewash: [168, 76, 58], town: [150, 66, 50], noble: [86, 92, 110], townslate: [96, 104, 122], village: [176, 150, 80] };
  const owner = new Int32Array(X * Z).fill(-1), list = Object.values(plan.buildings);
  list.forEach((b, i) => { const [x0, , z0, x1, , z1] = b.bbox; for (let z = Math.max(0, z0 + 1); z <= Math.min(Z - 1, z1 - 1); z++) for (let x = Math.max(0, x0 + 1); x <= Math.min(X - 1, x1 - 1); x++) owner[z * X + x] = i; });
  for (let z = 0; z < Z; z++) for (let x = 0; x < X; x++) {
    let c;
    const h = elmHeight(x, z);
    if (PIERS.some((P) => Math.abs(z - P.z) <= 1 && x >= P.x0 && x < TOWN.x0)) c = [150, 112, 70];
    else if (Math.abs(z - MOLE.z) <= 2 && x >= MOLE.x0 - 3 && x < TOWN.x0) c = Math.hypot(x - LIGHT.x, z - LIGHT.z) < 3.5 ? [214, 70, 60] : [140, 138, 132];
    else if (SHIPS.some((s) => Math.abs(z - s.z) <= 3 && Math.abs(x - s.x) <= s.len && Math.abs(z - s.z) <= 3.4 * (1 - (Math.abs(x - s.x) / s.len) ** 3))) c = [128, 88, 52];
    else if (x < coastX(z)) c = [44 + (h - 15) * 3, 100 + (h - 15) * 4, 150];
    else if (!inTown(x, z)) {
      const e = Math.min(x, z, X - 1 - x, Z - 1 - z), t = treeSpot(x, z) && hash2(x >> 2, z >> 2, 7) < 0.08 + smoothstep(46, 12, e) * 0.6;
      c = onRoad(x, z) ? [176, 150, 100] : z > TOWN.z1 && x - coastX(z) < 12 ? [214, 198, 150] : t ? [52, 92, 44] : [98 + (h - BASE) * 4, 146, 70];
    } else if (Math.min(z - TOWN.z0, TOWN.z1 - z, TOWN.x1 - x) < T) c = [206, 188, 146];
    else if (owner[z * X + x] >= 0) c = roof[list[owner[z * X + x]].style] || [150, 120, 90];
    else if (Math.hypot(x - MARKET.x, z - MARKET.z) <= MARKET.r) c = [206, 192, 156];
    else if (inRect(ORDER, x, z)) c = [224, 214, 186];
    else if (inRect(QUAY, x, z)) c = [140, 138, 132];
    else if (onStreet(x, z)) c = [196, 180, 146];
    else c = [160, 150, 130];
    const i = (z * X + x) * 4;
    img[i] = c[0]; img[i + 1] = c[1]; img[i + 2] = c[2]; img[i + 3] = 255;
  }
  return img;
}

export class ElmsportGenerator extends MapCity {
  constructor(flags = {}) {
    super({
      region: 'holy', X: ELM.X, Z: ELM.Z, flags, plan: elmPlan(), seed: 23,
      height: elmHeight, treeSpot,
      top: (x, z, h) => {
        const c = coastX(z);
        if (x < c) return h > SEA - 6 ? B.SAND : B.GRAVEL;
        if (onRoad(x, z)) return B.PATH;
        if (z > TOWN.z1 && x - c < 13 + hash2(x, z, 5) * 3) return B.SAND;
        if (z < TOWN.z0 && x - c < 3 + hash2(x, z, 6) * 2) return B.STONE;
        return B.GRASS;
      },
      under: (x, z, y, h) => (z < TOWN.z0 && x - coastX(z) < 8 ? B.STONE : y >= h - 3 ? B.DIRT : B.STONE),
      wild: (x, z) => !inTown(x, z, 2) && x > coastX(z) && rectDist(COACH, x, z) > 0,
      treeKind: (k, e) => (k < 0.3 ? 'pine' : k < 0.45 && e < 30 ? 'bigoak' : 'oak'),
      inside: (x, z) => inTown(x, z, 1),
      district: districtAt,
      exit: (x, z) => x > ELM.X - 11 && Math.abs(z - MAIN_Z) < 7,
      exitLabel: 'Travel: the road back to the Kingdom',
      image: elmMapImage,
    });
  }
}
