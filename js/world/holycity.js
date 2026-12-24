// The Holy City of the Slane Theocracy: a map of its own that you walk once the south road has brought you there
// (rpg/travel.js). From the books: the Theocracy's capital, the heart of the faith of the Six Great Gods (Fire, Water,
// Wind, Earth, Light and Darkness), where humans alone are suffered. Everything you see is this game's: the round
// white walls and the North Gate, the Plaza of the Six with a statue of each god, the Cathedral of the Six with its
// two spires, the market square, the Pilgrim's Rest, the Temple Guard's barracks, the houses and the coach yard.
import { mentorGrounds } from './grounds.js';
import { B } from '../data/blocks.js';
import { WORLD } from './geo.js';
import { building, newPlan } from './structures.js';
import { tree } from './gen.js';
import { fbm, smoothstep, lerp, hash2 } from '../core/math.js';
import { MapCity, rect, inRect, rectDist, lotGrid, signs, marketStalls, paintStalls, stallMeta } from './citymap.js';

const { H } = WORLD;
export const HOLY = { X: 224, Z: 224, base: 26, cx: 112, cz: 128, R: 80 };
const BASE = HOLY.base, CX = HOLY.cx, CZ = HOLY.cz, R = HOLY.R;
const WALL_H = 13;
export function wallSD(x, z) { return Math.hypot(x - CX, z - CZ) - R; }
const GATE_Z = CZ - R; // the North Gate, where the road from the Kingdom comes in

// the Plaza of the Six, the market square east of it, and the avenue between them
const PLAZA = { x: CX, z: 92, r: 13 }, MARKET = { x: CX + 36, z: 92, r: 13 }, AVE_Z = 92;
// the Cathedral of the Six, its door to the plaza (a temple: world/structures.js LAYOUTS.temple)
const CATH = { x: CX - 7, z: 112, w: 15, d: 23 };
const CATH_R = rect(CATH.x - 7, CATH.z - 7, CATH.x + CATH.w + 6, CATH.z + CATH.d + 5);
const SPIRES = [{ x0: CATH.x - 5, x1: CATH.x - 1 }, { x0: CATH.x + CATH.w, x1: CATH.x + CATH.w + 4 }].map((s) => ({ ...s, z0: CATH.z, z1: CATH.z + 4, top: BASE + 30 }));
const INN = rect(66, 72, 79, 84), BARRACKS = rect(92, 56, 100, 66);
const COACH = rect(CX + 4, 12, CX + 30, 34); // the coach yard outside the North Gate
// The Six: a statue of each round the plaza's fountain, with the god's colour on the plinth (the colours are this game's)
export const GODS = [
  { id: 'fire', name: 'the God of Fire', b: B.WOOL_RED }, { id: 'water', name: 'the God of Water', b: B.WOOL_BLUE },
  { id: 'wind', name: 'the God of Wind', b: B.CLOTH_GREEN }, { id: 'earth', name: 'the God of Earth', b: B.SANDSTONE },
  { id: 'light', name: 'the God of Light', b: B.GOLD }, { id: 'dark', name: 'the God of Darkness', b: B.OBSIDIAN },
];
const STATUES = GODS.map((g, k) => { const a = ((k * 60 + 30) * Math.PI) / 180; return { ...g, x: Math.round(PLAZA.x + Math.cos(a) * 9), z: Math.round(PLAZA.z + Math.sin(a) * 9) }; });

// ------------------------------------------------------------------------------------------ the land
const onRoad = (x, z) => z <= GATE_Z + 1 && Math.abs(x - CX) <= 2.4;
export function holyHeight(x, z) {
  const sd = wallSD(x, z);
  let h = BASE + (fbm(x / 40, z / 40, 7717, 3) - 0.5) * 6 * smoothstep(4, 30, sd);
  const e = Math.min(x, z, HOLY.X - 1 - x, HOLY.Z - 1 - z);
  h += smoothstep(34, 2, e) * 12;
  if (z < CZ) h = lerp(h, BASE, smoothstep(9, 3, Math.abs(x - CX))); // the road from the north comes in through the hills
  h = lerp(h, BASE, smoothstep(10, 0, rectDist(COACH, x, z)));
  if (sd < 3) h = BASE;
  return Math.max(BASE - 4, h);
}
function treeSpot(x, z) {
  if (wallSD(x, z) < 10 || rectDist(COACH, x, z) < 4 || (z < CZ && Math.abs(x - CX) < 8)) return false;
  return x > 2 && z > 2 && x < HOLY.X - 3 && z < HOLY.Z - 3;
}
export function districtAt(x, z) {
  const sd = wallSD(x, z);
  if (sd > 0.5) return rectDist(COACH, x, z) < 6 || (z < GATE_Z && Math.abs(x - CX) < 10) ? 'The Holy City: the coach road' : 'The Holy City: outside the walls';
  if (inRect(rect(CATH.x, CATH.z, CATH.x + CATH.w - 1, CATH.z + CATH.d - 1), x, z)) return 'The Holy City: the Cathedral of the Six';
  if (Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + 3) return 'The Holy City: the Plaza of the Six';
  if (Math.hypot(x - MARKET.x, z - MARKET.z) < MARKET.r + 3) return 'The Holy City: the market square';
  if (z < GATE_Z + 22) return 'The Holy City: the North Gate';
  if (onAve(x, z)) return 'The Holy City: the Avenue of the Six';
  return 'The Holy City: ' + (z < CZ ? (x < CX ? 'the Pilgrims\' Quarter' : 'the Merchants\' Quarter') : (x < CX ? 'the Priests\' Quarter' : 'the Garden Quarter'));
}

// ------------------------------------------------------------------------------------------ the plan
const TOWERS = [];
for (let k = 0; k < 8; k++) { if (k === 6) continue; const a = (k * Math.PI) / 4; TOWERS.push({ x: Math.round(CX + Math.cos(a) * R), z: Math.round(CZ + Math.sin(a) * R), r: 3, h: 19 }); }
TOWERS.push({ x: CX - 6, z: GATE_Z + 1, r: 2, h: 18, gate: true }, { x: CX + 6, z: GATE_Z + 1, r: 2, h: 18, gate: true });
const onAve = (x, z) => (Math.abs(z - AVE_Z) <= 3 && wallSD(x, z) < -1) || (Math.abs(x - CX) <= 3 && z >= GATE_Z - 1 && z <= CATH.z);
const LAMPS = [];
for (let t = -70; t <= 70; t += 8) for (const s of [-5, 5]) {
  const pts = [[CX + t, AVE_Z + s]];
  if (t < 0 && AVE_Z + t > GATE_Z + 3) pts.push([CX + s, AVE_Z + t]); // and up the avenue to the gate
  for (const [x, z] of pts) {
    if (wallSD(x, z) > -5 || Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + 2 || Math.hypot(x - MARKET.x, z - MARKET.z) < MARKET.r + 2) continue;
    if ([INN, BARRACKS].some((rr) => inRect(rr, x, z, 3)) || inRect(CATH_R, x, z)) continue;
    LAMPS.push({ x, z });
  }
}
const STALLS = marketStalls(MARKET.x, MARKET.z, 7);
const BARBER = { x: MARKET.x - 4, z: MARKET.z + 11 };

function groundPlan(out) {
  const x0 = CX - R - 4, x1 = CX + R + 4, z0 = CZ - R - 4, z1 = CZ + R + 4;
  out.push({
    id: 'holy_ground', bbox: [x0, 0, z0, x1, H - 1, z1],
    paint(p) {
      p.cols(x0, z0, x1, z1, (x, z) => {
        const sd = wallSD(x, z);
        if (sd > 6) return;
        if (sd <= 1.5) {
          const pr = Math.hypot(x - PLAZA.x, z - PLAZA.z), mr = Math.hypot(x - MARKET.x, z - MARKET.z);
          let g = (x * 7 + z * 3) % 11 === 0 ? B.STONEBRICK : B.COBBLE;
          if (onAve(x, z)) g = (x + z) % 2 ? B.MARBLE : B.STONEBRICK;
          if (pr <= PLAZA.r) g = Math.floor(pr) % 4 === 3 ? B.GOLD : B.MARBLE;
          else if (mr <= MARKET.r) g = Math.floor(mr) % 5 === 4 ? B.MARBLE : B.STONEBRICK;
          if (inRect(rect(CX - 6, PLAZA.z + PLAZA.r, CX + 6, CATH.z - 1), x, z)) g = B.MARBLE; // the forecourt
          p.set(x, BASE, z, g);
          for (let y = BASE + 1; y <= BASE + 30; y++) p.set(x, y, z, 0);
          // the fountain in the middle of the plaza
          if (pr < 4.5) {
            p.set(x, BASE, z, B.MARBLE);
            if (pr >= 3.5) p.set(x, BASE + 1, z, B.MARBLE);
            else if (pr < 1) { for (let y = BASE + 1; y <= BASE + 3; y++) p.set(x, y, z, B.MARBLE); p.set(x, BASE + 4, z, B.CRYSTAL); }
            else p.set(x, BASE + 1, z, B.WATER);
          }
        }
        // the walls, white, with the North Gate under its arch
        if (sd > -3 && sd <= 0.5) {
          const gate = z < CZ && Math.abs(x - CX) <= 3;
          for (let y = BASE + 1; y <= BASE + WALL_H; y++) {
            if (gate && y <= BASE + 7 - (Math.abs(x - CX) === 3 ? 1 : 0)) continue;
            p.set(x, y, z, y >= BASE + WALL_H - 1 ? B.MARBLE : y <= BASE + 2 ? B.STONEBRICK : B.PLASTER);
          }
          if (sd > -1.2 && (x + z) % 2 === 0) p.set(x, BASE + WALL_H + 1, z, B.MARBLE);
          if (gate) p.set(x, BASE, z, B.MARBLE);
        }
        for (const t of TOWERS) {
          const dx = x - t.x, dz = z - t.z, d = Math.hypot(dx, dz);
          if (d > t.r + 0.5) continue;
          for (let y = BASE + 1; y <= BASE + t.h; y++) p.set(x, y, z, y % 5 === 0 ? B.MARBLE : B.PLASTER);
          for (let k = 0; k <= t.r + 1; k++) if (d <= t.r + 0.5 - k * 0.9) p.set(x, BASE + t.h + 1 + k, z, B.ROOF_SLATE);
          if (!dx && !dz) p.set(x, BASE + t.h + t.r + 3, z, B.GOLD);
          if (t.gate && dz === -t.r && Math.abs(dx) <= 1) for (let y = BASE + 9; y <= BASE + 15; y++) p.set(x, y, z, dx ? B.WOOL_WHITE : B.GOLD); // a white banner, gold down the middle, facing the road
        }
      });
      for (const l of LAMPS) if (l.x >= p.x0 && l.x <= p.x1 && l.z >= p.z0 && l.z <= p.z1) { for (let y = BASE + 1; y <= BASE + 3; y++) p.set(l.x, y, l.z, B.MARBLE); p.set(l.x, BASE + 4, l.z, B.LANTERN); }
      // the Six round the fountain: a plinth, the god's colour, the statue, a light
      for (const s of STATUES) {
        if (s.x < p.x0 || s.x > p.x1 || s.z < p.z0 || s.z > p.z1) continue;
        p.set(s.x, BASE + 1, s.z, B.MARBLE); p.set(s.x, BASE + 2, s.z, s.b);
        p.set(s.x, BASE + 3, s.z, B.STATUE); p.set(s.x, BASE + 4, s.z, B.STATUE); p.set(s.x, BASE + 5, s.z, B.LANTERN);
      }
      // benches round the plaza between the statues
      for (let k = 0; k < 6; k++) {
        const a = (k * 60 * Math.PI) / 180, tx = -Math.sin(a), tz = Math.cos(a);
        for (const s of [-1, 0, 1]) p.set(Math.round(PLAZA.x + Math.cos(a) * 11 + tx * s), BASE + 1, Math.round(PLAZA.z + Math.sin(a) * 11 + tz * s), B.BENCH);
      }
      paintStalls(p, STALLS, BASE, [B.WOOL_WHITE, B.GOLD]);
      p.set(BARBER.x, BASE + 1, BARBER.z, B.CHAIR); p.set(BARBER.x, BASE + 1, BARBER.z + 1, B.BARREL);
    },
  });
  out.meta.market = { center: { x: MARKET.x, y: BASE + 1, z: MARKET.z + 10 }, stalls: stallMeta(STALLS, BASE), barber: { work: { x: BARBER.x + 1, y: BASE + 1, z: BARBER.z }, chair: { x: BARBER.x, y: BASE + 1, z: BARBER.z } } };
}

// The Cathedral of the Six: a temple (pews, an aisle, the altar and the priest's place) with two spires beside its
// doors, a window of glass over them, and the colours of the Six in the wall behind the altar.
function cathedralPlan(out) {
  const C = CATH;
  out.addBuilding([building({ id: 'holy_cathedral', kind: 'temple', place: 'theocracy', style: 'holy', x: C.x, z: C.z, y: BASE, w: C.w, d: C.d, rot: 0 })]);
  out.push({
    id: 'holy_spires', bbox: [C.x - 6, BASE - 1, C.z - 1, C.x + C.w + 5, BASE + 40, C.z + C.d],
    paint(p) {
      for (const s of SPIRES) {
        p.box(s.x0, BASE, s.z0, s.x1, BASE, s.z1, B.MARBLE);
        for (let x = s.x0; x <= s.x1; x++) for (let z = s.z0; z <= s.z1; z++) {
          const edge = x === s.x0 || x === s.x1 || z === s.z0 || z === s.z1;
          for (let y = BASE + 1; y <= s.top; y++) p.set(x, y, z, edge ? ((y - BASE) % 8 === 0 ? B.GOLD : B.MARBLE) : 0);
          if (edge && (x === s.x0 + 2 || z === s.z0 + 2)) for (const y of [BASE + 10, BASE + 11, BASE + 20, BASE + 21]) p.set(x, y, z, B.GLASS);
        }
        // a stepped white spire, gold at the tip
        for (let k = 0; k < 3; k++) p.box(s.x0 + k, s.top + 1 + k * 2, s.z0 + k, s.x1 - k, s.top + 2 + k * 2, s.z1 - k, k === 2 ? B.GOLD : B.ROOF_SLATE);
        p.set(s.x0 + 2, s.top + 7, s.z0 + 2, B.GOLD); p.set(s.x0 + 2, s.top + 8, s.z0 + 2, B.GOLD);
      }
      // glass over the doors, and the Six behind the altar
      for (let x = C.x + 5; x <= C.x + 9; x++) p.set(x, BASE + 4, C.z, B.GLASS);
      GODS.forEach((g, k) => { const x = C.x + 1 + k * 2 + (k >= 3 ? 1 : 0); for (let y = BASE + 3; y <= BASE + 5; y++) p.set(x, y, C.z + C.d - 1, g.b); });
    },
  });
}

function lotsPlan(out) {
  const avoid = [INN, BARRACKS, CATH_R, COACH];
  const lots = lotGrid(CX - R + 4, CZ - R + 4, CX + R - 4, CZ + R - 4, 13, 11, (l) => {
    const cs = [[l.x0, l.z0], [l.x1, l.z0], [l.x0, l.z1], [l.x1, l.z1]];
    if (cs.some(([x, z]) => wallSD(x, z) > -6)) return false;
    if (Math.abs(l.cz - AVE_Z) < 10) return false;
    if (l.cz < CATH.z && Math.abs(l.cx - CX) < 11) return false;
    if (cs.some(([x, z]) => Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + 5 || Math.hypot(x - MARKET.x, z - MARKET.z) < MARKET.r + 5)) return false;
    return !avoid.some((r) => l.x1 >= r.x0 - 2 && l.x0 <= r.x1 + 2 && l.z1 >= r.z0 - 2 && l.z0 <= r.z1 + 2);
  });
  let n = 0, gi = 0;
  for (const l of lots) {
    const hs = hash2(l.x0, l.z0, 29);
    if (hs < 0.12) { // a garden: lawn, two trees, flowers, a bench and a lamp
      const trees = [[l.x0 + 2, l.z0 + 3], [l.x0 + 8, l.z0 + 7]];
      out.push({
        id: 'holy_garden_' + gi++, bbox: [l.x0 - 4, BASE, l.z0 - 4, l.x0 + 14, BASE + 14, l.z0 + 14],
        paint(p) {
          p.cols(l.x0, l.z0, l.x1, l.z1, (x, z) => {
            p.set(x, BASE, z, B.GRASS);
            const r = hash2(x, z, 63);
            if (r < 0.09) p.set(x, BASE + 1, z, r < 0.045 ? B.FLOWER_RED : B.FLOWER_YELLOW); else if (r > 0.94) p.set(x, BASE + 1, z, B.TALLGRASS);
          });
          for (const [x, z] of trees) tree(p, x, BASE + 1, z, 'birch', hash2(x, z, 4));
          p.box(l.x0 + 4, BASE + 1, l.z0 + 5, l.x0 + 6, BASE + 1, l.z0 + 5, B.BENCH);
          for (let y = BASE + 1; y <= BASE + 3; y++) p.set(l.x0 + 5, y, l.z0 + 7, B.MARBLE);
          p.set(l.x0 + 5, BASE + 4, l.z0 + 7, B.LANTERN);
        },
      });
      continue;
    }
    const w = 7 + Math.floor(hash2(l.x0, l.z0, 3) * 4), d = 7 + Math.floor(hash2(l.x0, l.z0, 4) * 4);
    const style = hs < 0.6 ? 'whitewash' : hs < 0.85 ? 'holy' : 'noble';
    const floors = hash2(l.x0, l.z0, 9) < 0.5 ? 2 : 1;
    const dxA = Math.abs(l.cx - CX), dzA = Math.abs(l.cz - AVE_Z);
    const rot = dzA < 30 && dzA > dxA * 0.3 ? (l.cz > AVE_Z ? 0 : 2) : l.cx > CX ? 3 : 1;
    const sx = rot % 2 === 0 ? w : d, sz = rot % 2 === 0 ? d : w;
    out.addBuilding([building({ id: 'holy_house_' + n++, kind: 'home', place: 'theocracy', style, floors, w, d, rot, y: BASE, x: l.x0 + Math.floor((11 - sx) / 2), z: l.z0 + Math.floor((11 - sz) / 2) })]);
  }
}

function coachPlan(out) {
  out.addBuilding([building({ id: 'holy_coach', kind: 'empty', place: 'theocracy', style: 'village', x: CX + 18, z: 16, y: BASE, w: 9, d: 7, rot: 3 })]);
  out.push({
    id: 'holy_coachyard', bbox: [COACH.x0, BASE - 1, COACH.z0, COACH.x1, BASE + 8, COACH.z1],
    paint(p) {
      // a pilgrims' coach: a closed white body on four wheels, a gold roof rail, a lamp by the box
      for (const [x, z] of [[CX + 8, 27], [CX + 8, 30], [CX + 11, 27], [CX + 11, 30]]) p.set(x, BASE + 1, z, B.LOG);
      p.box(CX + 8, BASE + 2, 27, CX + 11, BASE + 3, 30, B.PLASTER);
      p.set(CX + 8, BASE + 3, 28, B.GLASS); p.set(CX + 11, BASE + 3, 29, B.GLASS);
      p.box(CX + 8, BASE + 4, 27, CX + 11, BASE + 4, 30, B.WOOL_WHITE);
      p.set(CX + 9, BASE + 5, 27, B.GOLD); p.set(CX + 10, BASE + 5, 30, B.GOLD);
      p.set(CX + 12, BASE + 3, 27, B.LANTERN);
      for (let z = 14; z <= 34; z += 5) p.set(CX + 30, BASE + 1, z, B.FENCE);
    },
  });
}

export function holyPlan() {
  const out = newPlan();
  groundPlan(out);
  cathedralPlan(out);
  out.addBuilding([
    building({ id: 'holy_inn', kind: 'inn', place: 'theocracy', style: 'whitewash', x: INN.x0, z: INN.z0, y: BASE, w: 14, d: 13, rot: 2, floors: 2 }),
    building({ id: 'holy_barracks', kind: 'barracks', place: 'theocracy', style: 'stone', x: BARRACKS.x0, z: BARRACKS.z0, y: BASE, w: 11, d: 9, rot: 1 }),
  ]);
  coachPlan(out);
  lotsPlan(out);
  signs(out, 'holy_signs', [
    { x: CX + 5, z: PLAZA.z - 15, label: 'Signpost', text: 'The Plaza of the Six. South: the Cathedral of the Six. East: the market square. West: the Pilgrim\'s Rest. North: the North Gate and the road to the Kingdom.' },
    { x: INN.x0 + 4, z: INN.z1 + 3, label: 'The Pilgrim\'s Rest', text: 'The Pilgrim\'s Rest. Beds for the faithful. Ask the innkeeper for a room.' },
    { x: CX + 7, z: CATH.z - 3, label: 'The Cathedral of the Six', text: 'The Cathedral of the Six Great Gods. The priests heal the faithful for an offering; the sacristan sells holy water, scrolls and books of prayer.' },
    { x: MARKET.x - MARKET.r - 2, z: AVE_Z - 5, label: 'The market square', text: 'The market square. Stalls from the seventh hour to the evening bell.' },
    { x: CX - 6, z: 24, label: 'Coach yard', text: 'The coach yard of the Holy City. Coaches to the Kingdom leave by the north road; ask the coachmaster. Walk on up the road to set out on foot.' },
    { x: CX + 5, z: GATE_Z + 5, label: 'The North Gate', text: 'The Holy City of the Slane Theocracy. Humanity endures by the grace of the Six. Keep their peace within these walls.' },
  ], BASE, HOLY.X, HOLY.Z);
  const bar = out.buildings.holy_barracks;
  out.meta.theocracy = {
    center: { x: PLAZA.x, y: BASE + 1, z: PLAZA.z - 11 },
    arrival: { x: CX + 4, y: BASE + 1, z: 24 }, arrivalYaw: 0,
    jail: { x: bar.door.x + 2, y: BASE + 1, z: bar.door.z },
    exitNote: 'The coach road home leaves by the North Gate.',
    landmarks: [
      { id: 'plaza', name: 'the Plaza of the Six', short: 'Plaza of the Six', x: PLAZA.x, z: PLAZA.z },
      { id: 'cathedral', name: 'the Cathedral of the Six', short: 'Cathedral', x: CX, z: CATH.z - 1 },
      { id: 'market', name: 'the market square', short: 'Market', x: MARKET.x, z: MARKET.z },
      { id: 'inn', name: 'the Pilgrim\'s Rest', short: 'Pilgrim\'s Rest (inn)', x: INN.x0 + 7, z: INN.z1 + 1 },
      { id: 'gate', name: 'the North Gate and the coach yard', short: 'North Gate', x: CX, z: GATE_Z },
    ],
  };
  // where the city's people stroll by day: the avenues and the ring of the plaza
  const streets = [];
  for (let t = -66; t <= 66; t += 9) { const x = CX + t; if (wallSD(x, AVE_Z) < -6 && Math.hypot(x - PLAZA.x, AVE_Z - PLAZA.z) > PLAZA.r + 1 && Math.hypot(x - MARKET.x, AVE_Z - MARKET.z) > MARKET.r) streets.push({ x, y: BASE + 1, z: AVE_Z }); }
  for (let z = GATE_Z + 8; z < PLAZA.z - PLAZA.r - 2; z += 8) streets.push({ x: CX, y: BASE + 1, z });
  for (let k = 0; k < 6; k++) { const a = ((k * 60 + 30) * Math.PI) / 180; streets.push({ x: Math.round(PLAZA.x + Math.cos(a) * 6), y: BASE + 1, z: Math.round(PLAZA.z + Math.sin(a) * 6) }); }
  out.meta.theocracy.streets = streets;
  out.meta.posts = [
    { x: CX - 4, y: BASE + 1, z: GATE_Z + 8 }, { x: CX + 4, y: BASE + 1, z: GATE_Z + 8 },
    { x: CX - 8, y: BASE + 1, z: PLAZA.z - 14 }, { x: CX + 8, y: BASE + 1, z: PLAZA.z - 14 },
    { x: CX - 4, y: BASE + 1, z: CATH.z - 3 }, { x: CX + 4, y: BASE + 1, z: CATH.z - 3 },
    { x: MARKET.x, y: BASE + 1, z: MARKET.z - 16 }, { x: INN.x0 + 10, y: BASE + 1, z: AVE_Z - 4 },
  ];
  out.meta.coach = { work: { x: CX + 6, y: BASE + 1, z: 20 } };
  const cath = out.buildings.holy_cathedral;
  out.meta.cathedral = { door: cath.door, priest: cath.work, sacristan: { x: CATH.x + 12, y: BASE + 1, z: CATH.z + 1 }, pews: cath.spots };
  return mentorGrounds(out, 'theocracy');
}

// ------------------------------------------------------------------------------------------ the map screen
export function holyMapImage(plan) {
  const N = HOLY.X, img = new Uint8ClampedArray(N * N * 4);
  const roof = { holy: [200, 200, 210], whitewash: [168, 76, 58], noble: [86, 92, 110], stone: [120, 118, 112], village: [176, 150, 80] };
  const owner = new Int32Array(N * N).fill(-1), list = Object.values(plan.buildings);
  list.forEach((b, i) => { const [x0, , z0, x1, , z1] = b.bbox; for (let z = Math.max(0, z0 + 1); z <= Math.min(N - 1, z1 - 1); z++) for (let x = Math.max(0, x0 + 1); x <= Math.min(N - 1, x1 - 1); x++) owner[z * N + x] = i; });
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const sd = wallSD(x, z);
    let c;
    if (sd > 0.5) {
      const e = Math.min(x, z, N - 1 - x, N - 1 - z), t = treeSpot(x, z) && hash2(x >> 2, z >> 2, 7) < 0.08 + smoothstep(46, 12, e) * 0.6;
      c = onRoad(x, z) ? [176, 150, 100] : t ? [52, 92, 44] : [104 + (holyHeight(x, z) - BASE) * 3, 146, 70];
    } else if (sd > -3) c = [228, 226, 218];
    else if (SPIRES.some((s) => inRect(rect(s.x0, s.z0, s.x1, s.z1), x, z))) c = [240, 236, 220];
    else if (owner[z * N + x] >= 0) c = roof[list[owner[z * N + x]].style] || [150, 120, 90];
    else if (Math.hypot(x - PLAZA.x, z - PLAZA.z) <= PLAZA.r) c = Math.hypot(x - PLAZA.x, z - PLAZA.z) < 4 ? [70, 120, 170] : [236, 230, 210];
    else if (Math.hypot(x - MARKET.x, z - MARKET.z) <= MARKET.r) c = [200, 196, 186];
    else if (onAve(x, z)) c = [214, 210, 200];
    else c = [150, 148, 144];
    const i = (z * N + x) * 4;
    img[i] = c[0]; img[i + 1] = c[1]; img[i + 2] = c[2]; img[i + 3] = 255;
  }
  return img;
}

export class HolyCityGenerator extends MapCity {
  constructor(flags = {}) {
    super({
      region: 'theocracy', X: HOLY.X, Z: HOLY.Z, flags, plan: holyPlan(), seed: 11,
      height: holyHeight, treeSpot,
      top: (x, z) => (onRoad(x, z) || (z <= GATE_Z + 1 && Math.abs(x - CX) <= 3.4 && hash2(x, z, 9) < 0.5) ? B.PATH : B.GRASS),
      wild: (x, z) => wallSD(x, z) > 3 && rectDist(COACH, x, z) > 0,
      inside: (x, z) => wallSD(x, z) < 2,
      district: districtAt,
      exit: (x, z) => z < 14 && Math.abs(x - CX) < 7,
      exitLabel: 'Travel: the road back to the Kingdom',
      image: holyMapImage,
    });
  }
}
