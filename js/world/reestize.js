// Re-Estize, the royal capital of the Kingdom: a map of its own that you walk once the West Road has brought you
// there (rpg/travel.js), built like Arwintar (world/arwintar.js) but nothing like it. Arwintar was laid out by an
// emperor; Re-Estize grew. Its old walls bend wherever the city pushed them out over the centuries, its streets
// wander, and its houses crowd in wherever there was room: the Noble Quarter's mansions and lawns under Ro-Lente
// Castle, the merchants' tall houses along the East Road, the Old Town round the Temple of the Four Gods, and the
// mud lanes, sheds and warehouses of the south, where the Eight Fingers keep a brothel with a back room.
// Ro-Lente Castle stands in the north-west behind its moat and its curtain wall of twelve towers, the Valencia
// Palace and its keep inside. Its gate stays shut, except for someone the King has agreed to receive (game/court.js):
// then the portcullis goes up and the palace doors open on the throne room, which runs the length of the palace's
// ground floor to the King's throne under the keep. After the night Jaldabaoth came (sim/director.js
// capital_riot) a part of the merchant district stands burned until it is rebuilt.
import { mentorGrounds } from './grounds.js';
import { B } from '../data/blocks.js';
import { step } from './stairs.js';
import { WORLD, BIOME } from './geo.js';
import { building, newPlan, Painter, frame, ladderAt } from './structures.js';
import { idx, computeTop, tree, quarters, PART_GROUND } from './gen.js';
import { fbm, smoothstep, lerp, hash2, segDist } from '../core/math.js';

const { CS, H } = WORLD;
export const CAP = { X: 256, Z: 256, base: 24, cx: 128, cz: 137 };
const BASE = CAP.base, N = CAP.X;
const WALL_H = 11;

// ------------------------------------------------------------------------------------------ the walls
// An irregular ring, grown outward over the centuries (x east, z south)
const WALL = [[60, 52], [118, 38], [178, 46], [210, 72], [218, 100], [220, 166], [204, 196], [166, 220], [112, 226], [62, 210], [32, 172], [28, 104]];
const GATE = { x: 219, z: 132 }; // the East Gate, where the road from E-Rantel comes in
function polySD(x, z) {
  let d = Infinity, inside = false;
  for (let i = 0, j = WALL.length - 1; i < WALL.length; j = i++) {
    const [xi, zi] = WALL[i], [xj, zj] = WALL[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
    d = Math.min(d, segDist(x, z, xi, zi, xj, zj));
  }
  return inside ? -d : d;
}
const SD = new Float32Array(N * N);
for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) SD[z * N + x] = polySD(x + 0.5, z + 0.5);
// < 0 inside the walls, in blocks
export function wallSD(x, z) { x = Math.floor(x); z = Math.floor(z); return x < 0 || z < 0 || x >= N || z >= N ? 99 : SD[z * N + x]; }
// round towers where the wall bends, and two over the East Gate
const TOWERS = WALL.map(([x, z]) => ({ x, z, r: 3, h: 15 }));
TOWERS.push({ x: GATE.x, z: GATE.z - 7, r: 3, h: 17, gate: true }, { x: GATE.x, z: GATE.z + 7, r: 3, h: 17, gate: true });

// ------------------------------------------------------------------------------------------ places
const rect = (x0, z0, x1, z1) => ({ x0, z0, x1, z1 });
const inRect = (r, x, z, m = 0) => x >= r.x0 - m && x <= r.x1 + m && z >= r.z0 - m && z <= r.z1 + m;
function rectDist(r, x, z) { return Math.max(r.x0 - x, x - r.x1, r.z0 - z, z - r.z1, 0); }
const CASTLE = rect(68, 62, 116, 104), MOAT = 4.5; // the curtain wall; the moat runs round it
const CX0 = 92; // the castle gate and the bridge, on its south side
const PALACE = rect(76, 70, 108, 90), KEEP = { x: 92, z: 75, r: 5, h: 30 };
// The throne room: the palace's ground floor, two storeys high, from the doors in its south front to the dais at
// the north end, under the keep. The layout is this game's; the books put the King's audiences in the Valencia
// Palace without drawing the room.
const ROOM = { x0: PALACE.x0 + 1, x1: PALACE.x1 - 1, z0: PALACE.z0 + 1, z1: PALACE.z1 - 1, top: BASE + 13 };
const RDAIS = { x0: 85, x1: 99, z0: ROOM.z0, z1: 75, top: BASE + 2 }, RSTEP = { x0: 88, x1: 96, z0: 76, z1: 77 };
const RTHRONE = { x: CX0, y: BASE + 3, z: 72 }; // the seat (whoever sits on it sits a block up)
const RPILLARS = [86, 98].flatMap((x) => [79, 83, 87].map((z) => ({ x, z })));
const PLAZA = rect(110, 124, 146, 150), WELL = { x: 128, z: 137 };
const COACH = rect(226, 116, 250, 147); // the coach station outside the East Gate
const FIRE = { x: 188, z: 152, r: 24 }; // where the flames went through the merchant district
// The Royal Lists (rpg/arena.js): the tilt-yard where the King's Tournament is fought, in the Old Town south-west of
// the plaza. The tournament is from the story; this ground is invented.
const LISTS = rect(92, 152, 115, 181), FIELD = rect(97, 155, 110, 178), LISTS_GATE = 103;
// the castle's twelve towers: four corners, two more along each side
const CTOWERS = [];
for (const x of [CASTLE.x0, CASTLE.x0 + 16, CASTLE.x0 + 32, CASTLE.x1]) for (const z of [CASTLE.z0, CASTLE.z1]) CTOWERS.push({ x, z });
for (const z of [CASTLE.z0 + 14, CASTLE.z0 + 28]) for (const x of [CASTLE.x0, CASTLE.x1]) CTOWERS.push({ x, z });

// ------------------------------------------------------------------------------------------ streets
// [points, half width, kind]: 2 a street, cobbled; 1 a lane, half cobble and half mud
const STREETS = [
  [[[255, 132], [GATE.x, 132], [200, 131], [182, 134], [164, 136], [146, 137]], 2.6, 2], // the East Road, in through the gate to the plaza
  [[[128, 124], [124, 118], [110, 113], [CX0, 111], [CX0, 105]], 2.2, 2], // up to the castle bridge
  [[[110, 137], [92, 139], [76, 140], [62, 141]], 2.2, 2], // west to the temple
  [[[128, 150], [125, 166], [117, 184], [106, 200], [96, 214]], 2.2, 2], // south, down into the warehouses
  [[[138, 124], [144, 110], [160, 96], [176, 78], [186, 62]], 2.2, 2], // north-east through the Noble Quarter
  [[[146, 148], [162, 164], [180, 182], [196, 190]], 2.0, 2], // south-east
  // lanes
  [[[72, 118], [90, 124], [110, 129]], 1.4, 1],
  [[[160, 96], [182, 102], [206, 98]], 1.4, 1],
  [[[144, 110], [139, 100], [140, 86], [134, 70], [146, 56]], 1.4, 1],
  [[[176, 78], [196, 84]], 1.4, 1],
  [[[182, 134], [190, 152], [200, 168], [208, 180]], 1.4, 1],
  [[[163, 136], [163, 112], [172, 104]], 1.4, 1],
  [[[125, 166], [146, 172], [162, 164]], 1.4, 1],
  [[[92, 139], [90, 158], [84, 176], [60, 186]], 1.4, 1],
  [[[60, 186], [84, 188], [106, 200], [130, 206], [156, 208]], 1.4, 1],
  [[[117, 184], [140, 190], [160, 196], [180, 182]], 1.4, 1],
  [[[76, 140], [62, 120], [46, 126]], 1.4, 1],
  [[[90, 158], [70, 160], [50, 166]], 1.4, 1],
  [[[106, 200], [96, 188], [84, 176]], 1.4, 1],
  [[[200, 168], [196, 190]], 1.4, 1],
];
// and a lane round the inside of the walls, wherever the castle and its moat leave room for one
{
  const ring = WALL.map(([x, z]) => { const dx = CAP.cx - x, dz = CAP.cz - z, l = Math.hypot(dx, dz); return [Math.round(x + (dx / l) * 9), Math.round(z + (dz / l) * 9)]; });
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    let ok = true;
    for (let k = 0; k <= 10 && ok; k++) { const x = a[0] + (b[0] - a[0]) * k / 10, z = a[1] + (b[1] - a[1]) * k / 10; if (Math.max(CASTLE.x0 - x, x - CASTLE.x1, CASTLE.z0 - z, z - CASTLE.z1, 0) < MOAT + 4) ok = false; }
    if (ok) STREETS.push([[a, b], 1.4, 1]);
  }
}
// to the Royal Lists: down from the temple street to its north gate, and from its south gate over to the warehouses'
// street (last, so the houses along the older streets keep their places)
STREETS.push([[[103, 139], [103, 153]], 1.4, 1], [[[104, 180], [110, 184], [117, 184]], 1.4, 1]);
const ROAD = new Uint8Array(N * N);
for (const [pts, hw, kind] of STREETS) for (let i = 0; i + 1 < pts.length; i++) {
  const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
  for (let z = Math.floor(Math.min(az, bz) - hw - 1); z <= Math.ceil(Math.max(az, bz) + hw + 1); z++) for (let x = Math.floor(Math.min(ax, bx) - hw - 1); x <= Math.ceil(Math.max(ax, bx) + hw + 1); x++) {
    if (x < 0 || z < 0 || x >= N || z >= N) continue;
    if (segDist(x + 0.5, z + 0.5, ax, az, bx, bz) <= hw) ROAD[z * N + x] = Math.max(ROAD[z * N + x], kind);
  }
}
const roadAt = (x, z) => (x < 0 || z < 0 || x >= N || z >= N ? 0 : ROAD[z * N + x]);
const onEastRoad = (x, z) => x >= GATE.x - 2 && Math.abs(z - 132) <= 2.6;

// ------------------------------------------------------------------------------------------ the land
export function capHeight(x, z) {
  const sd = wallSD(x, z);
  let h = BASE + (fbm(x / 38, z / 38, 5521, 3) - 0.5) * 7 * smoothstep(4, 30, sd);
  const e = Math.min(x, z, N - 1 - x, N - 1 - z);
  h += smoothstep(30, 2, e) * 12; // hills close the country in at the edges
  if (x > GATE.x) h = lerp(h, BASE, smoothstep(10, 3, Math.abs(z - 132))); // the East Road comes in through them
  h = lerp(h, BASE, smoothstep(10, 0, rectDist(COACH, x, z)));
  if (sd < 3) h = BASE;
  return Math.max(BASE - 4, h);
}
function treeSpot(x, z) {
  if (wallSD(x, z) < 10 || rectDist(COACH, x, z) < 4 || (x > GATE.x - 4 && Math.abs(z - 132) < 8)) return false;
  return x > 2 && z > 2 && x < N - 3 && z < N - 3;
}

// ------------------------------------------------------------------------------------------ districts
export function capDistrictAt(x, z) {
  const sd = wallSD(x, z);
  if (sd > 0.5) return rectDist(COACH, x, z) < 6 || (x > GATE.x && Math.abs(z - 132) < 10) ? 'Re-Estize: the East Road' : 'Re-Estize: outside the walls';
  if (inRect(ROOM, x, z)) return 'Ro-Lente Castle: the throne room';
  if (rectDist(CASTLE, x, z) <= MOAT + 1) return 'Re-Estize: Ro-Lente Castle';
  if (inRect(PLAZA, x, z, 3)) return 'Re-Estize: the Central Plaza';
  if (x > 196 && Math.abs(z - 132) < 14) return 'Re-Estize: the East Gate';
  if (z >= 178) return 'Re-Estize: the Warehouse District';
  if (z < 114 && x > 118) return 'Re-Estize: the Noble Quarter';
  if (x >= 146) return 'Re-Estize: the Merchant District';
  if (x < 74 && z > 128 && z < 160) return 'Re-Estize: the Temple of the Four';
  return 'Re-Estize: the Old Town';
}
const districtKind = (x, z) => (z >= 178 ? 'south' : z < 114 && x > 118 ? 'noble' : x >= 146 ? 'merchant' : 'old');

export class CapitalGenerator {
  constructor(flags = {}) {
    this.flags = flags;
    this.X = N; this.Z = CAP.Z; this.region = 'capital';
    this.plan = capitalPlan();
    this.byChunk = new Map();
    this.byId = new Map();
    for (const s of this.plan) {
      this.byId.set(s.id, s);
      for (const [cx, cz] of this.span(s.bbox)) { const k = cx + cz * 64; let a = this.byChunk.get(k); if (!a) this.byChunk.set(k, (a = [])); a.push(s); }
    }
  }
  span(bb) {
    const out = [], [x0, , z0, x1, , z1] = bb;
    for (let cx = Math.max(0, x0 >> 5); cx <= Math.min((N - 1) >> 5, x1 >> 5); cx++) for (let cz = Math.max(0, z0 >> 5); cz <= Math.min((CAP.Z - 1) >> 5, z1 >> 5); cz++) out.push([cx, cz]);
    return out;
  }
  chunksOf(id) { const s = this.byId.get(id); return s ? this.span(s.bbox) : []; }
  // the structures painted from a world flag (the burned houses), to repaint when it changes
  flagged(k) { return this.plan.filter((s) => s.meta && (s.meta.burnFlag === k || s.meta.rebuildFlag === k)).map((s) => s.id); }
  placeAt(x, z) { return wallSD(x, z) < 2 ? this.region : null; }
  regionName(x, z) { return capDistrictAt(x, z); }
  get margin() { return 8; }
  // the East Road leaves the map to the east, past the coach station
  exitAt(x, z) { return x > N - 14 && Math.abs(z - 132) < 7; }
  get exitLabel() { return 'Travel: the East Road back to E-Rantel'; }
  heightAt(x, z) { return capHeight(x, z); }
  mapImage() { return capitalMapImage(this.plan, this.flags); }

  generate(cx, cz) {
    const data = new Uint8Array(CS * CS * H), biome = new Uint8Array(CS * CS), heights = new Int16Array(CS * CS), part = new Uint16Array(CS * CS);
    const x0 = cx * CS, z0 = cz * CS;
    for (let lz = 0; lz < CS; lz++) for (let lx = 0; lx < CS; lx++) {
      const x = x0 + lx, z = z0 + lz, hf = capHeight(x, z), h = Math.floor(hf), sd = wallSD(x, z);
      heights[lz * CS + lx] = h;
      biome[lz * CS + lx] = sd < 4 ? BIOME.TOWN : BIOME.PLAINS;
      const road = onEastRoad(x, z) || (x >= GATE.x && Math.abs(z - 132) <= 3.6 && hash2(x, z, 9) < 0.5);
      const top = road ? B.PATH : B.GRASS;
      for (let y = 0; y <= h; y++) data[idx(lx, y, lz)] = y === h ? top : y >= h - 3 ? B.DIRT : B.STONE;
      // the low top of the ground where the land stands between whole blocks (world/gen.js), on natural ground only
      const q = PART_GROUND[top] && h + 3 < H ? quarters(hf, h) : 0;
      if (q) { data[idx(lx, h + 1, lz)] = top; part[lz * CS + lx] = ((h + 1) << 2) | q; }
      const gy = h + 1 + (q ? 1 : 0);
      if (!road && sd > 3 && gy < H && rectDist(COACH, x, z) > 0) {
        const r = hash2(x, z, 77);
        const plant = r < 0.14 ? B.TALLGRASS : r < 0.155 ? B.FLOWER_YELLOW : r < 0.17 ? B.FLOWER_RED : r > 0.998 ? B.BUSH : r > 0.9965 ? B.ROCKS : 0;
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
    const G = 5, M = 7;
    for (let gx = Math.floor((x0 - M) / G); gx <= Math.floor((x0 + CS + M) / G); gx++)
      for (let gz = Math.floor((z0 - M) / G); gz <= Math.floor((z0 + CS + M) / G); gz++) {
        const tx = gx * G + Math.floor(hash2(gx, gz, 6101) * G), tz = gz * G + Math.floor(hash2(gx, gz, 6102) * G);
        if (!treeSpot(tx, tz)) continue;
        const e = Math.min(tx, tz, N - 1 - tx, N - 1 - tz);
        if (hash2(gx, gz, 6103) >= 0.07 + smoothstep(46, 12, e) * 0.6) continue;
        const k = hash2(gx, gz, 6104), kind = k < 0.3 ? 'bigoak' : k < 0.45 && e < 24 ? 'pine' : k < 0.6 ? 'birch' : 'oak';
        tree(p, tx, Math.floor(capHeight(tx, tz)) + 1, tz, kind, hash2(gx, gz, 6105));
      }
  }
}

// ------------------------------------------------------------------------------------------ the plan
// Cells something is built on or must be kept clear (streets, doorsteps), for placing the houses.
const TAKEN = new Uint8Array(N * N);
function take(x0, z0, x1, z1) { for (let z = Math.max(0, z0); z <= Math.min(N - 1, z1); z++) for (let x = Math.max(0, x0); x <= Math.min(N - 1, x1); x++) TAKEN[z * N + x] = 1; }
function free(x0, z0, x1, z1) {
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (x < 0 || z < 0 || x >= N || z >= N || TAKEN[z * N + x] || ROAD[z * N + x] || SD[z * N + x] > -5) return false;
  return true;
}
// the cells a building() stands on, from its meta
function footprint(m) { const [x0, , z0, x1, , z1] = m.bbox; return [x0 + 1, z0 + 1, x1 - 1, z1 - 1]; }
// in front of a door, three cells kept clear
function apron(m) { const d = m.door, i = m.inside, dx = Math.sign(d.x - i.x), dz = Math.sign(d.z - i.z); take(Math.min(d.x, d.x + dx * 3) - 1, Math.min(d.z, d.z + dz * 3) - 1, Math.max(d.x, d.x + dx * 3) + 1, Math.max(d.z, d.z + dz * 3) + 1); }
function place(out, o) {
  const b = building({ place: 'capital', y: BASE, ...o });
  out.addBuilding([b]);
  const [x0, z0, x1, z1] = footprint(b.meta);
  take(x0 - 1, z0 - 1, x1 + 1, z1 + 1); apron(b.meta);
  return b.meta;
}
// Which way a site should face: toward the nearest street or lane within reach.
function facing(cx, cz) {
  let best = null;
  for (const [rot, dx, dz] of [[0, 0, -1], [1, 1, 0], [2, 0, 1], [3, -1, 0]]) for (let k = 1; k <= 14; k++) {
    if (roadAt(cx + dx * k, cz + dz * k)) { if (!best || k < best.k) best = { rot, k }; break; }
  }
  return best;
}

function groundPlan(out) {
  const x0 = 20, x1 = 228, z0 = 30, z1 = 234;
  out.push({
    id: 'cap_ground', bbox: [x0, 0, z0, x1, H - 1, z1],
    paint(p) {
      p.cols(x0, z0, x1, z1, (x, z) => {
        const sd = SD[z * N + x];
        if (sd > 6) return;
        if (sd <= 1.5) {
          // the ground inside: worn cobbles on the streets, packed earth and gravel between the houses, lawns
          // in the Noble Quarter, mud in the south
          const r = hash2(x, z, 31), road = ROAD[z * N + x], dk = districtKind(x, z);
          let g;
          if (road === 2) g = r < 0.1 ? B.GRAVEL : r < 0.55 ? B.COBBLE : B.STONEBRICK;
          else if (road === 1) g = dk === 'south' ? (r < 0.3 ? B.MUD : r < 0.6 ? B.PATH : B.COBBLE) : r < 0.5 ? B.COBBLE : r < 0.8 ? B.PATH : B.GRAVEL;
          else if (dk === 'noble') g = r < 0.08 ? B.GRAVEL : B.GRASS;
          else if (dk === 'south') g = r < 0.35 ? B.MUD : r < 0.75 ? B.DIRT : B.PATH;
          else g = r < 0.45 ? B.PATH : r < 0.7 ? B.DIRT : r < 0.9 ? B.GRAVEL : B.COBBLE;
          if (inRect(PLAZA, x, z)) { const ring = Math.max(Math.abs(x - WELL.x), Math.abs(z - WELL.z)); g = ring % 6 === 5 ? B.STONEBRICK : (x + z) % 2 ? B.COBBLE : r < 0.15 ? B.GRAVEL : B.COBBLE; }
          p.set(x, BASE, z, g);
          for (let y = BASE + 1; y <= BASE + 30; y++) p.set(x, y, z, 0);
          if (dk === 'noble' && !road && r > 0.985) p.set(x, BASE + 1, z, r > 0.993 ? B.FLOWER_RED : B.FLOWER_YELLOW);
          if (dk === 'south' && !road && r > 0.992) p.set(x, BASE + 1, z, hash2(x, z, 5) < 0.5 ? B.BARREL : B.CRATE); // junk in the yards
        }
        // the walls: old stone gone green at the foot, the East Gate under its arch
        if (sd > -3 && sd <= 0.5) {
          const gate = x > CAP.cx && Math.abs(z - GATE.z) <= 3;
          for (let y = BASE + 1; y <= BASE + WALL_H; y++) {
            if (gate && y <= BASE + 6 - (Math.abs(z - GATE.z) === 3 ? 1 : 0)) continue;
            const h = hash2(x, y * 7 + z, 13);
            p.set(x, y, z, y >= BASE + WALL_H - 1 ? B.STONEBRICK : y <= BASE + 2 && h < 0.35 ? B.MOSS : h < 0.12 ? B.COBBLE : B.STONEBRICK);
          }
          if (sd > -1.2 && (x + z) % 2 === 0) p.set(x, BASE + WALL_H + 1, z, B.STONEBRICK);
          if (gate) p.set(x, BASE, z, B.STONEBRICK);
        }
        for (const t of TOWERS) {
          const dx = x - t.x, dz = z - t.z, r = Math.hypot(dx, dz);
          if (r > t.r + 0.5) continue;
          for (let y = BASE - 1; y <= BASE + t.h; y++) p.set(x, y, z, y <= BASE + 2 && hash2(x, y, z) < 0.3 ? B.MOSS : y % 5 === 0 ? B.COBBLE : B.STONEBRICK);
          const edge = r > t.r - 0.6;
          if (edge && Math.abs(Math.sin(Math.atan2(dz, dx) * 2)) < 0.25) for (const y of [BASE + 7, BASE + 12]) p.set(x, y, z, B.GLASS);
          // a cone of slate, and the Kingdom's red on the gate towers, facing the road in
          for (let k = 0; k <= t.r + 1; k++) if (r <= t.r + 0.5 - k && r > t.r - 0.5 - k) p.set(x, BASE + t.h + 1 + k, z, B.ROOF_SLATE);
          if (!dx && !dz) { p.set(x, BASE + t.h + t.r + 2, z, B.ROOF_SLATE); p.set(x, BASE + t.h + t.r + 3, z, B.GOLD); }
          if (t.gate && dx === t.r && Math.abs(dz) <= 1) for (let y = BASE + 6; y <= BASE + 13; y++) p.set(x, y, z, B.BANNER_KING);
        }
      });
    },
  });
}

// Ro-Lente Castle: the moat and its bridge, the curtain wall and its twelve towers, the shut gate, and inside, the
// Valencia Palace with its keep.
function castlePlan(out) {
  const C = CASTLE, m = Math.ceil(MOAT) + 2, x0 = C.x0 - m, x1 = C.x1 + m, z0 = C.z0 - m, z1 = C.z1 + m;
  const P = PALACE, K = KEEP;
  const courtTrees = [[74, 96], [110, 96], [74, 68], [111, 67], [100, 97]];
  out.push({
    id: 'cap_castle', bbox: [x0, BASE - 3, z0, x1, BASE + K.h + 12, z1],
    paint(p) {
      p.cols(x0, z0, x1, z1, (x, z) => {
        const rd = rectDist(C, x, z), bridge = z > C.z1 && Math.abs(x - CX0) <= 3;
        if (rd > 0) { // outside the curtain wall: the moat, its stone lip, and the bridge to the gate
          if (rd <= MOAT) {
            p.set(x, BASE - 1, z, B.STONEBRICK);
            p.set(x, BASE, z, bridge ? B.STONEBRICK : B.WATER);
            for (let y = BASE + 1; y <= BASE + 4; y++) p.set(x, y, z, 0);
            if (bridge && Math.abs(x - CX0) === 3) p.set(x, BASE + 1, z, B.STONEBRICK); // its parapets
          } else if (rd <= MOAT + 1) p.set(x, BASE, z, B.STONEBRICK);
          return;
        }
        const inD = Math.min(x - C.x0, C.x1 - x, z - C.z0, C.z1 - z);
        for (let y = BASE + 1; y <= BASE + 34; y++) p.set(x, y, z, 0);
        if (inD <= 2) { // the curtain wall
          const gate = z > C.z1 - 3 && Math.abs(x - CX0) <= 2;
          p.set(x, BASE, z, B.STONEBRICK);
          for (let y = BASE + 1; y <= BASE + 12; y++) {
            const h = hash2(x, y * 5 + z, 17);
            let b = y <= BASE + 2 && h < 0.3 ? B.MOSS : h < 0.1 ? B.COBBLE : B.STONEBRICK;
            if (gate && y <= BASE + 6) b = z === C.z1 ? B.IRON_BARS : z === C.z1 - 2 ? B.DARK_PLANKS : 0; // the portcullis, the doors behind it, shut
            if (gate && y === BASE + 8 && z === C.z1) b = B.BANNER_KING;
            p.set(x, y, z, b);
          }
          if (inD === 0 && (x + z) % 2 === 0) p.set(x, BASE + 13, z, B.STONEBRICK);
          return;
        }
        // the courtyard: lawn, a gravel way from the gate to the palace doors
        p.set(x, BASE, z, Math.abs(x - CX0) <= 2 && z > P.z1 ? B.GRAVEL : hash2(x, z, 3) < 0.06 ? B.GRAVEL : B.GRASS);
        if (Math.abs(x - CX0) === 4 && z > P.z1 + 4 && z < C.z1 - 3 && z % 3) p.set(x, BASE + 1, z, B.LEAVES); // hedges
        // the Valencia Palace: white plaster on a stone base, tall windows in two storeys, a slate roof
        if (inRect(P, x, z)) {
          const shell = x === P.x0 || x === P.x1 || z === P.z0 || z === P.z1;
          p.set(x, BASE, z, z === P.z1 && Math.abs(x - CX0) <= 1 ? B.CARPET : B.STONEBRICK);
          for (let y = BASE + 1; y <= BASE + 14; y++) {
            let b = 0;
            if (shell) {
              b = y <= BASE + 2 ? B.STONEBRICK : y === BASE + 7 || y === BASE + 14 ? B.STONEBRICK : B.PLASTER;
              const along = z === P.z0 || z === P.z1 ? x - P.x0 : z - P.z0;
              if ((y >= BASE + 4 && y <= BASE + 5 || y >= BASE + 10 && y <= BASE + 11) && along % 4 === 2) b = B.GLASS;
              if (z === P.z1 && Math.abs(x - CX0) <= 1 && y <= BASE + 4) b = 0; // the doorway behind the porch doors
            }
            p.set(x, y, z, b);
          }
          for (let i = 0; i <= 8; i++) {
            if (x < P.x0 + i || x > P.x1 - i || z < P.z0 + i || z > P.z1 - i) break;
            const ring = x === P.x0 + i || x === P.x1 - i || z === P.z0 + i || z === P.z1 - i;
            if (ring || i === 8) p.set(x, BASE + 15 + i, z, B.ROOF_SLATE);
          }
        }
        // the porch over the palace doors, toward the gate
        if (Math.abs(x - CX0) <= 5 && z > P.z1 && z <= P.z1 + 3) {
          const side = Math.abs(x - CX0) === 5, front = z === P.z1 + 3;
          p.set(x, BASE, z, B.STONEBRICK);
          for (let y = BASE + 1; y <= BASE + 11; y++) {
            let b = 0;
            if (side || (front && y >= BASE + 9)) b = B.STONEBRICK;
            if (front && Math.abs(x - CX0) % 2 === 1 && !side && y < BASE + 9) b = B.STONEBRICK; // columns
            if (z === P.z1 + 1 && Math.abs(x - CX0) <= 1 && y <= BASE + 4) b = B.DARK_PLANKS; // the doors, shut
            p.set(x, y, z, b);
          }
          p.set(x, BASE + 12, z, B.ROOF_SLATE);
          if (front && (x === CX0 - 3 || x === CX0 + 3)) for (let y = BASE + 5; y <= BASE + 8; y++) p.set(x, y, z, B.BANNER_KING);
        }
        // the keep, rising out of the palace's back: the King's own tower
        const kr = Math.hypot(x - K.x, z - K.z);
        if (kr <= K.r + 0.5) {
          const edge = kr > K.r - 0.6;
          for (let y = BASE + 1; y <= BASE + K.h; y++) p.set(x, y, z, edge ? (y % 6 === 0 ? B.STONEBRICK : B.PLASTER) : y > BASE + 14 ? 0 : B.PLANKS);
          if (edge && Math.abs(Math.sin(Math.atan2(z - K.z, x - K.x) * 3)) < 0.2) for (const y of [BASE + 18, BASE + 23, BASE + 27]) p.set(x, y, z, B.GLASS);
          if (edge && (x + z) % 2) p.set(x, BASE + K.h + 1, z, B.STONEBRICK);
          for (let k = 0; k <= K.r + 2; k++) if (kr <= K.r + 0.5 - k * 0.7 && kr > K.r - 0.6 - k * 0.7) p.set(x, BASE + K.h + 2 + k, z, B.ROOF_SLATE);
          if (Math.round(x) === K.x && Math.round(z) === K.z) { for (let y = BASE + K.h + 2; y <= BASE + K.h + 9; y++) p.set(x, y, z, B.ROOF_SLATE); p.set(x, BASE + K.h + 10, z, B.GOLD); p.set(x, BASE + K.h + 11, z, B.BANNER_KING); }
        }
        if (inRect(ROOM, x, z)) throneRoom(p, x, z); // through the keep's foot: the keep rises from its ceiling
      });
      // the twelve towers, standing out into the moat
      for (const t of CTOWERS) p.cols(t.x - 4, t.z - 4, t.x + 4, t.z + 4, (x, z) => {
        const dx = x - t.x, dz = z - t.z, r = Math.hypot(dx, dz);
        if (r > 3.6) return;
        for (let y = BASE - 1; y <= BASE + 17; y++) p.set(x, y, z, y <= BASE + 2 && hash2(x, y, z) < 0.3 ? B.MOSS : y % 6 === 0 ? B.COBBLE : B.STONEBRICK);
        if (r > 3 && Math.abs(Math.sin(Math.atan2(dz, dx) * 2)) < 0.25) for (const y of [BASE + 8, BASE + 13]) p.set(x, y, z, B.GLASS);
        for (let k = 0; k <= 4; k++) if (r <= 4.1 - k && r > 3.1 - k) p.set(x, BASE + 18 + k, z, B.ROOF_SLATE);
        if (!dx && !dz) { p.set(x, BASE + 22, z, B.ROOF_SLATE); p.set(x, BASE + 23, z, B.ROOF_SLATE); p.set(x, BASE + 24, z, B.BANNER_KING); }
        if (t.z === C.z1 && dz === 3 && Math.abs(dx) <= 1) for (let y = BASE + 7; y <= BASE + 13; y++) p.set(x, y, z, B.BANNER_KING); // banners over the moat
      });
      for (const [tx, tz] of courtTrees) if (tx >= p.x0 - 5 && tx <= p.x1 + 5 && tz >= p.z0 - 5 && tz <= p.z1 + 5) tree(p, tx, BASE + 1, tz, 'oak', hash2(tx, tz, 5));
    },
  });
  take(x0, z0, x1, z1);
}

// One column of the throne room: marble floor with a border of gold, the red carpet from the doors to the throne,
// the dais and its step, the throne of gold and red velvet with the Kingdom's banner behind it, two rows of pillars
// with lanterns, banners down the walls between the windows, chandeliers, and a coffered ceiling of dark wood.
function throneRoom(p, x, z) {
  const T = ROOM, carpet = Math.abs(x - CX0) <= 1, border = x === T.x0 + 1 || x === T.x1 - 1 || z === T.z1 - 1;
  p.set(x, BASE, z, carpet && z > RTHRONE.z ? B.CARPET : border ? B.GOLD : B.MARBLE);
  for (let y = BASE + 1; y <= T.top; y++) p.set(x, y, z, 0);
  p.set(x, T.top + 1, z, (x - CX0) % 4 === 0 && (z - T.z0) % 4 === 1 ? B.GOLD : B.DARK_PLANKS);
  if (inRect(RDAIS, x, z)) {
    p.set(x, BASE + 1, z, B.MARBLE);
    p.set(x, RDAIS.top, z, carpet && z > RTHRONE.z ? B.CARPET : z === RDAIS.z1 || x === RDAIS.x0 || x === RDAIS.x1 ? B.GOLD : B.MARBLE);
  }
  if (inRect(RSTEP, x, z)) p.set(x, BASE + 1, z, carpet ? B.CARPET : B.MARBLE);
  if (x >= RSTEP.x0 && x <= RSTEP.x1) for (const [sz, sy] of [[RSTEP.z1, BASE + 1], [RDAIS.z1, RDAIS.top]]) if (z === sz) step(p, x, sy, z, 0, -1, carpet ? B.CARPET : B.MARBLE); // small treads up to each
  // the throne: a high back of red velvet in a frame of gold, gold arms, a red seat
  if (z === RTHRONE.z - 1 && Math.abs(x - CX0) <= 1) for (let y = RTHRONE.y; y <= RTHRONE.y + 4; y++) p.set(x, y, z, x === CX0 && y > RTHRONE.y && y < RTHRONE.y + 4 ? B.WOOL_RED : B.GOLD);
  if (z === RTHRONE.z - 1 && x === CX0) p.set(x, RTHRONE.y + 5, z, B.GOLD);
  if (z === RTHRONE.z && Math.abs(x - CX0) <= 1) p.set(x, RTHRONE.y, z, x === CX0 ? B.WOOL_RED : B.GOLD);
  if (z === RTHRONE.z && Math.abs(x - CX0) === 4) p.set(x, RTHRONE.y, z, B.LANTERN); // lanterns either side of it
  // the Kingdom's banner on the wall behind the throne, on a rod of gold
  if (z === T.z0 && Math.abs(x - CX0) <= 3) { for (let y = BASE + 9; y <= BASE + 12; y++) p.set(x, y, z, B.BANNER_KING); p.set(x, BASE + 13, z, B.GOLD); }
  // banners down the side walls between the windows, a lantern under each
  if ((x === T.x0 || x === T.x1) && (z - PALACE.z0) % 4 === 0) { for (let y = BASE + 6; y <= BASE + 9; y++) p.set(x, y, z, B.BANNER_KING); p.set(x, BASE + 4, z, B.LANTERN); }
  // the pillars, gilt at foot and head, a lantern on the side toward the carpet
  for (const q of RPILLARS) {
    if (q.x === x && q.z === z) { for (let y = BASE + 1; y <= T.top; y++) p.set(x, y, z, y === BASE + 1 || y >= T.top - 1 ? B.GOLD : B.MARBLE); }
    if (q.x + (q.x < CX0 ? 1 : -1) === x && q.z === z) p.set(x, BASE + 5, z, B.LANTERN);
  }
  // two chandeliers over the carpet, on chains of gold
  if (x === CX0 && (z === 81 || z === 86)) { for (let y = BASE + 11; y <= T.top; y++) p.set(x, y, z, B.GOLD); p.set(x, BASE + 10, z, B.LANTERN); }
}

// The Central Plaza: a well under a little roof, the market stalls, benches, lamps.
const STALLS = [[114, 129, 1], [121, 129, 1], [135, 129, 1], [121, 145, -1], [135, 145, -1], [142, 145, -1]].map(([x, z, dir], i) => ({ x, z, dir, kind: i % 4 }));
const BARBER = { x: 142, z: 130 }; // the barber's chair
const WARES = [[B.SHELF, B.CRATE, B.SHELF], [B.BARREL, B.SACKS, B.BARREL], [B.CRATE, B.RACK, B.CRATE], [B.SACKS, B.POTS, B.BARREL]];
const LAMPS = [[111, 125], [145, 125], [111, 149], [145, 149], [GATE.x - 6, 127], [GATE.x - 6, 137], [CX0 - 4, 113], [CX0 + 4, 113], [63, 135], [63, 147]];
function plazaPlan(out) {
  const P = PLAZA;
  out.push({
    id: 'cap_plaza', bbox: [P.x0 - 2, BASE, P.z0 - 2, P.x1 + 2, BASE + 6, P.z1 + 2],
    paint(p) {
      // the well: a stone curb round the water, four posts and a red roof
      p.cols(WELL.x - 1, WELL.z - 1, WELL.x + 1, WELL.z + 1, (x, z) => {
        const ring = x !== WELL.x || z !== WELL.z;
        p.set(x, BASE, z, B.COBBLE);
        p.set(x, BASE + 1, z, ring ? B.COBBLE : B.WATER);
        if (Math.abs(x - WELL.x) === 1 && Math.abs(z - WELL.z) === 1) for (let y = BASE + 2; y <= BASE + 3; y++) p.set(x, y, z, B.DARK_PLANKS);
        p.set(x, BASE + 4, z, B.ROOF_RED);
      });
      p.set(WELL.x, BASE + 3, WELL.z, B.LANTERN);
      for (const s of STALLS) {
        const fz = s.z + s.dir, bz = s.z - s.dir;
        for (const dx of [-2, 2]) for (const zz of [fz, bz]) for (let y = BASE + 1; y <= BASE + 3; y++) p.set(s.x + dx, y, zz, B.LOG);
        for (let dx = -2; dx <= 2; dx++) for (let zz = Math.min(fz, bz) - 1; zz <= Math.max(fz, bz) + 1; zz++) p.set(s.x + dx, BASE + 4, zz, (dx + 2) % 2 ? B.WOOL_WHITE : B.WOOL_RED);
        for (let dx = -1; dx <= 1; dx++) { p.set(s.x + dx, BASE + 1, fz, B.TABLE); p.set(s.x + dx, BASE + 1, bz, WARES[s.kind][dx + 1]); }
      }
      for (const [x, z] of [[118, 137], [138, 137]]) for (const dz of [-1, 0, 1]) p.set(x, BASE + 1, z + dz, B.BENCH);
      // the barber's chair at the east end of the north stalls (rpg/barber.js), with a barrel of water beside it
      p.set(BARBER.x, BASE + 1, BARBER.z, B.CHAIR); p.set(BARBER.x, BASE + 1, BARBER.z - 1, B.BARREL);
    },
  });
  take(P.x0 - 1, P.z0 - 1, P.x1 + 1, P.z1 + 1);
  out.meta.market = {
    center: { x: WELL.x, y: BASE + 1, z: WELL.z + 4 },
    stalls: STALLS.map((s) => ({ work: { x: s.x, y: BASE + 1, z: s.z }, customer: { x: s.x, y: BASE + 1, z: s.z + 2 * s.dir } })),
    barber: { work: { x: BARBER.x - 1, y: BASE + 1, z: BARBER.z }, chair: { x: BARBER.x, y: BASE + 1, z: BARBER.z } },
  };
}

function lampsPlan(out) {
  out.push({
    id: 'cap_lamps', bbox: [40, BASE, 100, 230, BASE + 5, 160],
    paint(p) { for (const [x, z] of LAMPS) { if (x < p.x0 || x > p.x1 || z < p.z0 || z > p.z1) continue; for (let y = BASE + 1; y <= BASE + 3; y++) p.set(x, y, z, B.DARK_PLANKS); p.set(x, BASE + 4, z, B.LANTERN); } },
  });
  for (const [x, z] of LAMPS) take(x, z, x, z);
}

// The coach station outside the East Gate, where the coaches from E-Rantel stop.
function coachPlan(out) {
  const m = place(out, { id: 'cap_coach', kind: 'empty', style: 'village', x: 232, z: 119, w: 9, d: 7, rot: 2 });
  void m;
  out.push({
    id: 'cap_coachyard', bbox: [COACH.x0, BASE - 1, COACH.z0, COACH.x1, BASE + 8, COACH.z1],
    paint(p) {
      p.cols(227, 138, 233, 143, (x, z) => { if ((x + z) % 3 === 0) p.set(x, BASE + 1, z, B.HAY); });
      // a Kingdom post coach: a closed body on four wheels, a red roof, a lamp by the box
      p.box(241, BASE + 1, 120, 246, BASE + 1, 120, B.FENCE);
      for (const [x, z] of [[242, 121], [245, 121], [242, 124], [245, 124]]) p.set(x, BASE + 1, z, B.LOG);
      p.box(242, BASE + 2, 121, 245, BASE + 3, 124, B.DARK_PLANKS);
      p.set(243, BASE + 3, 121, B.GLASS); p.set(244, BASE + 3, 124, B.GLASS);
      p.box(242, BASE + 4, 121, 245, BASE + 4, 124, B.WOOL_RED);
      p.set(246, BASE + 3, 121, B.LANTERN);
      for (let x = 228; x <= 250; x += 6) p.set(x, BASE + 1, 146, B.FENCE);
    },
  });
  take(240, 119, 247, 125);
}

// Houses, mansions, sheds and warehouses. First a row along each side of every street and lane, facing it,
// wall to wall as a city's houses stand, with now and then a gap for a passage behind; then whatever room is
// left between the rows, facing the nearest way out.
const SIZES = { noble: [10, 13, 9, 11], merchant: [7, 10, 7, 9], old: [6, 9, 6, 8], south: [5, 7, 5, 7] };
let houseN = 0, gardenN = 0;
// (px, pz) is the middle of the site; with a street's normal (nx, nz) and half width hw it is a point on the
// street instead, and the house is set back from it far enough to clear it however the street runs.
function house(out, px, pz, rot, seed, margin, nx = 0, nz = 0, hw = null) {
  const dk = districtKind(Math.round(px), Math.round(pz)), hs = hash2(seed, 7, 3), S = SIZES[dk], wh = dk === 'south' && hs > 0.62;
  const w = wh ? 11 : S[0] + Math.floor(hash2(seed, 7, 4) * (S[1] - S[0] + 1)), d = wh ? 9 : S[2] + Math.floor(hash2(seed, 7, 5) * (S[3] - S[2] + 1));
  const sx = rot % 2 === 0 ? w : d, sz = rot % 2 === 0 ? d : w;
  const off = hw == null ? 0 : hw + 1.3 + (sx * Math.abs(nx) + sz * Math.abs(nz)) / 2;
  const cx = px + nx * off, cz = pz + nz * off;
  const x0 = Math.round(cx - sx / 2), z0 = Math.round(cz - sz / 2);
  // the footprint (and, away from a street, a cell round it) must be clear, and so must the way out of the door
  if (!free(x0 - margin, z0 - margin, x0 + sx - 1 + margin, z0 + sz - 1 + margin)) return null;
  const dx = [0, 1, 0, -1][rot], dz = [-1, 0, 1, 0][rot];
  const door = frame(x0, BASE, z0, w, d, rot).pt(Math.floor(w / 2), 1, -1);
  for (let k = 0; k < 3; k++) { const x = door.x + dx * k, z = door.z + dz * k; if (x < 0 || z < 0 || x >= N || z >= N || TAKEN[z * N + x] || SD[z * N + x] > -3) return null; }
  const style = dk === 'noble' ? 'noble' : dk === 'south' ? (wh ? (hs > 0.88 ? 'stone' : 'townslate') : 'slum') : dk === 'merchant' ? (hs < 0.55 ? 'town' : 'townslate') : hs < 0.35 ? 'town' : hs < 0.85 ? 'townslate' : 'stone';
  const floors = dk === 'noble' || (dk === 'merchant' && hs < 0.7) || (dk === 'old' && hs < 0.4) ? 2 : 1;
  const burn = dk === 'merchant' && Math.hypot(cx - FIRE.x, cz - FIRE.z) < FIRE.r;
  const id = (dk === 'noble' ? 'cap_manor_' : wh ? 'cap_store_' : 'cap_house_') + houseN++;
  const b = building({ place: 'capital', y: BASE, id, kind: wh ? 'warehouse' : 'home', style, floors, w, d, rot, x: x0, z: z0, zone: dk, burnFlag: burn ? 'capital.fire' : null, rebuildFlag: burn ? 'capital.rebuilt' : null });
  out.addBuilding([b]);
  take(x0, z0, x0 + sx - 1, z0 + sz - 1); apron(b.meta);
  return { sx, sz };
}
function garden(out, cx, cz) {
  if (!free(cx - 5, cz - 5, cx + 5, cz + 5)) return false;
  const id = 'cap_garden_' + gardenN++, l = { x0: cx - 4, z0: cz - 4 };
  out.push({
    id, bbox: [l.x0 - 4, BASE, l.z0 - 4, l.x0 + 12, BASE + 14, l.z0 + 12],
    paint(p) {
      p.cols(l.x0, l.z0, l.x0 + 8, l.z0 + 8, (x, z) => {
        const r = hash2(x, z, 61), edge = x === l.x0 || z === l.z0 || x === l.x0 + 8 || z === l.z0 + 8;
        p.set(x, BASE, z, B.GRASS);
        if (edge && (x + z) % 4) p.set(x, BASE + 1, z, B.LEAVES); // a clipped hedge, with gaps
        else if (r < 0.1) p.set(x, BASE + 1, z, r < 0.05 ? B.FLOWER_RED : B.FLOWER_YELLOW);
      });
      tree(p, l.x0 + 4, BASE + 1, l.z0 + 4, 'birch', hash2(l.x0, l.z0, 4));
      p.box(l.x0 + 2, BASE + 1, l.z0 + 6, l.x0 + 3, BASE + 1, l.z0 + 6, B.BENCH);
      p.set(l.x0 + 6, BASE + 1, l.z0 + 2, B.STATUE);
    },
  });
  take(cx - 5, cz - 5, cx + 5, cz + 5);
  return true;
}
function lotsPlan(out) {
  // the rows along the streets
  STREETS.forEach(([pts, hw], si) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
      for (const side of [1, -1]) {
        const nx = -uz * side, nz = ux * side; // away from the street, on this side
        const rot = Math.abs(nx) > Math.abs(nz) ? (nx > 0 ? 3 : 1) : nz > 0 ? 0 : 2; // facing back onto it
        let t = 1 + hash2(si, i, side + 5) * 4, k = 0;
        while (t < L - 1) {
          const seed = si * 1000 + i * 100 + (side > 0 ? 50 : 0) + k++;
          const px = ax + ux * t, pz = az + uz * t;
          const dk = districtKind(Math.round(px), Math.round(pz));
          if (dk === 'noble' && hash2(seed, 1, 9) < 0.3 && garden(out, Math.round(px + nx * (hw + 6)), Math.round(pz + nz * (hw + 6)))) { t += 12; continue; }
          const got = house(out, px, pz, rot, seed, 0, nx, nz, hw);
          if (got) {
            const along = rot % 2 === 0 ? got.sx : got.sz, cos = Math.max(0.55, rot % 2 === 0 ? Math.abs(ux) : Math.abs(uz));
            // wall to wall, but a passage now and then (and the grand houses stand apart)
            t += along / cos + (dk === 'noble' ? 3 : hash2(seed, 2, 2) < 0.25 ? 2 : 0.3);
          } else t += 1.5;
        }
      }
    }
  });
  // and the room left behind them
  for (let gz = 44; gz <= 226; gz += 6) for (let gx = 30 + ((gz / 6) % 2) * 3; gx <= 222; gx += 6) {
    const cx = gx + Math.floor((hash2(gx, gz, 1) - 0.5) * 3), cz = gz + Math.floor((hash2(gx, gz, 2) - 0.5) * 3);
    if (cx < 0 || cz < 0 || cx >= N || cz >= N || SD[cz * N + cx] > -7 || TAKEN[cz * N + cx] || ROAD[cz * N + cx]) continue;
    const f = facing(cx, cz);
    if (f) house(out, cx, cz, f.rot, 90000 + gx * 300 + gz, 1);
  }
}

function signsPlan(out) {
  const signs = [
    { x: 147, z: 132, label: 'Signpost', text: 'The Central Plaza of Re-Estize. North: Ro-Lente Castle. North-east: the Noble Quarter. East: the merchants of the East Road and the East Gate. South: the Warehouse District. West: the Temple of the Four Gods.' },
    { x: GATE.x - 4, z: 128, label: 'The East Gate', text: 'Re-Estize, royal capital of the Kingdom, under His Majesty King Ramposa III. Keep the King\'s peace.' },
    { x: 147, z: 129, label: 'The Rock Dragon\'s Tail', text: 'The Rock Dragon\'s Tail. Rooms by the night, hot food, and the best cellar on the plaza.' },
    { x: 64, z: 138, label: 'The Temple of the Four', text: 'The Temple of the Four Great Gods: Fire, Water, Wind and Earth. Healing for those who ask, for an offering.' },
    { x: 89, z: 114, label: 'Ro-Lente Castle', text: 'Ro-Lente Castle and the Valencia Palace. Petitioners to the royal court apply to the Chamberlain at the bridge. Nobles only.' },
    { x: 230, z: 129, label: 'Coach station', text: 'Kingdom post coaches to E-Rantel leave by the East Road; ask the coachmaster. Walk on down the road to set out on foot.' },
    { x: 100, z: 148, label: 'The Royal Lists', text: 'The Royal Lists. Bouts and wagers most days; challengers give their names to the Herald at the north gate. The King\'s Tournament on the fifteenth day of every month.' },
  ];
  out.push({
    id: 'cap_signs', bbox: [0, BASE, 0, N - 1, BASE + 3, CAP.Z - 1],
    paint(p) { for (const s of signs) { if (s.x < p.x0 || s.x > p.x1 || s.z < p.z0 || s.z > p.z1) continue; p.set(s.x, BASE + 1, s.z, B.LOG); p.set(s.x, BASE + 2, s.z, B.SIGN); } },
  });
  for (const s of signs) { out.interact.set(`${s.x},${BASE + 2},${s.z}`, { type: 'sign', text: s.text, label: s.label }); take(s.x, s.z, s.x, s.z); }
}

// The Royal Lists: a sand field inside a rail, timber stands of four steps on both long sides under the banners of
// the great houses, the royal box with its canopy in the middle of the west stand, the fighters' pavilions at the
// ends, and gates at both ends of the field.
function listsPlan(out) {
  const L = LISTS, F = FIELD;
  take(L.x0, L.z0, L.x1, L.z1);
  const boxZ = [163, 170], post = { x: F.x1, y: BASE + 1, z: 166 }; // the Ranked Ladder's ladder of plates, across the field from the royal box
  out.push({
    id: 'cap_lists', bbox: [L.x0, BASE - 1, L.z0, L.x1, BASE + 9, L.z1],
    paint(p) {
      p.cols(L.x0, L.z0, L.x1, L.z1, (x, z) => {
        for (let y = BASE + 1; y <= BASE + 9; y++) p.set(x, y, z, 0);
        const inField = inRect(F, x, z), r = hash2(x, z, 41);
        if (inField) { p.set(x, BASE, z, r < 0.07 ? B.GRAVEL : B.SAND); return; }
        p.set(x, BASE, z, r < 0.5 ? B.PATH : B.DIRT);
        // the stands, stepping up away from the field; the back row a timber wall with banners
        const step = x < F.x0 ? F.x0 - x : x > F.x1 ? x - F.x1 : 0;
        if (step && z >= F.z0 && z <= F.z1) {
          const top = BASE + Math.min(step, 5);
          for (let y = BASE + 1; y <= top; y++) p.set(x, y, z, y === top ? (step === 5 ? B.DARK_PLANKS : B.PLANKS) : B.DARK_PLANKS);
          if (step === 5) { p.set(x, BASE + 6, z, (z - F.z0) % 2 ? B.FENCE : B.DARK_PLANKS); if ((z - F.z0) % 6 === 3) { p.set(x, BASE + 7, z, B.LOG); p.set(x, BASE + 8, z, B.BANNER_KING); } }
          // the royal box: carpet on the west stand's steps, a red canopy over it on posts
          if (x < F.x0 && z >= boxZ[0] && z <= boxZ[1]) {
            p.set(x, top, z, B.CARPET);
            p.set(x, BASE + 8, z, B.WOOL_RED);
            if ((z === boxZ[0] || z === boxZ[1]) && step === 1) for (let y = top + 1; y <= BASE + 7; y++) p.set(x, y, z, B.LOG);
          }
        }
      });
      for (let k = 0; k < 3; k++) p.set(post.x, post.y + k, post.z, B.LADDER_POST);
      // the rail round the field, open at the gates in the middle of each end
      for (let x = F.x0; x <= F.x1; x++) for (const z of [F.z0 - 1, F.z1 + 1]) if (Math.abs(x - LISTS_GATE - 0.5) > 2) p.set(x, BASE + 1, z, B.FENCE);
      // the fighters' pavilions at the corners: striped tents, a rack of arms and a barrel of water by each
      for (const [cx, cz, col] of [[94, 154, B.WOOL_RED], [113, 154, B.WOOL_BLUE], [94, 179, B.WOOL_BLUE], [113, 179, B.WOOL_RED]]) {
        for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.set(cx + dx, BASE + 1, cz + dz, B.LOG);
        p.box(cx - 1, BASE + 2, cz - 1, cx + 1, BASE + 2, cz + 1, col);
        p.set(cx, BASE + 3, cz, col);
      }
      p.set(97, BASE + 1, 153, B.RACK); p.set(110, BASE + 1, 153, B.BARREL); p.set(97, BASE + 1, 180, B.BARREL); p.set(110, BASE + 1, 180, B.RACK);
      // the herald's table by the north gate, where challengers put their names down
      p.set(LISTS_GATE + 3, BASE + 1, 153, B.TABLE); p.set(LISTS_GATE + 4, BASE + 1, 153, B.BOARD);
    },
  });
  ladderAt(out, post, 'capital');
  // where spectators sit: the middle steps of both stands, clear of the royal box
  const seats = [];
  for (let z = F.z0 + 1; z <= F.z1 - 1; z += 2) for (const x of [F.x0 - 2, F.x0 - 3, F.x1 + 2, F.x1 + 3]) {
    if (x < F.x0 && z >= boxZ[0] - 1 && z <= boxZ[1] + 1) continue;
    seats.push({ x, y: BASE + 1 + (x < F.x0 ? F.x0 - x : x - F.x1), z });
  }
  // every place there is to sit on the four steps of both stands, for the crowd (rpg/crowd.js seatPlan, game/stands.js):
  // the royal box is the King's
  const stands = [];
  for (let z = F.z0; z <= F.z1; z++) for (let r = 0; r < 4; r++) for (const x of [F.x0 - 1 - r, F.x1 + 1 + r]) {
    if (x < F.x0 && z >= boxZ[0] - 1 && z <= boxZ[1] + 1) continue;
    stands.push({ x, y: BASE + 2 + r, z, r });
  }
  out.meta.arena = {
    id: 'capital', stands, full: 72, ladder: post, floor: { x: LISTS_GATE, y: BASE + 1, z: 166 }, fight: { x: LISTS_GATE, y: BASE + 1, z: 162 }, from: { x: LISTS_GATE, z: 170 },
    gate: { x: LISTS_GATE + 3, y: BASE + 1, z: 152 }, out: { x: LISTS_GATE, y: BASE + 1, z: 150 }, seats, box: { x: F.x0 - 2, z: 166 },
  };
}

let PLAN = null;
export function capitalPlan() {
  if (PLAN) return PLAN; // TAKEN is filled as the plan is laid out, so it is laid out once
  const out = newPlan();
  groundPlan(out);
  castlePlan(out);
  plazaPlan(out);
  lampsPlan(out);
  signsPlan(out);
  take(GATE.x - 8, GATE.z - 4, GATE.x + 4, GATE.z + 4); // inside the gate, open ground
  listsPlan(out);
  // the named buildings first, then houses wherever there is room left
  const inn = place(out, { id: 'cap_inn', kind: 'inn', style: 'town', x: 149, z: 114, w: 14, d: 13, rot: 3, floors: 2 });
  const temple = place(out, { id: 'cap_temple', kind: 'temple', style: 'stone', x: 46, z: 136, w: 11, d: 15, rot: 1, floors: 2 });
  const bar = place(out, { id: 'cap_barracks', kind: 'barracks', style: 'stone', x: 124, z: 95, w: 11, d: 9, rot: 2 });
  const smith = place(out, { id: 'cap_smith', kind: 'smithy', style: 'stone', x: 164, z: 141, w: 11, d: 9, rot: 0 });
  const guild = place(out, { id: 'cap_magic', kind: 'magic', style: 'townslate', x: 176, z: 120, w: 9, d: 9, rot: 2, floors: 2 });
  const apo = place(out, { id: 'cap_apothecary', kind: 'apothecary', style: 'town', x: 166, z: 121, w: 8, d: 8, rot: 2 });
  const den = place(out, { id: 'cap_den', kind: 'den', style: 'slum', x: 70, z: 191, w: 9, d: 8, rot: 0 });
  coachPlan(out);
  lotsPlan(out);
  const M = out.meta;
  M.capital = {
    center: { x: WELL.x, y: BASE + 1, z: WELL.z + 5 },
    arrival: { x: 233, y: BASE + 1, z: 133 }, arrivalYaw: -Math.PI / 2,
    jail: { x: bar.door.x, y: BASE + 1, z: bar.door.z + 2 },
    exitNote: 'The road home to E-Rantel leaves by the East Gate.',
    landmarks: [
      { id: 'plaza', name: 'the Central Plaza and the market', short: 'Central Plaza', x: WELL.x, z: WELL.z },
      { id: 'castle', name: 'Ro-Lente Castle', short: 'Ro-Lente Castle', x: CX0, z: CASTLE.z1 + 6 },
      { id: 'inn', name: 'the Rock Dragon\'s Tail', short: 'Rock Dragon\'s Tail (inn)', x: inn.door.x, z: inn.door.z },
      { id: 'temple', name: 'the Temple of the Four Gods', short: 'Temple of the Four', x: temple.door.x, z: temple.door.z },
      { id: 'magic', name: 'the Magic Guild', short: 'Magic Guild', x: guild.door.x, z: guild.door.z },
      { id: 'apothecary', name: 'the apothecary on the East Road', short: 'Apothecary', x: apo.door.x, z: apo.door.z },
      { id: 'smith', name: 'the smith on the East Road', short: 'Smith', x: smith.door.x, z: smith.door.z },
      { id: 'barracks', name: 'the barracks of the Royal Army', short: 'Barracks', x: bar.door.x, z: bar.door.z },
      { id: 'warehouses', name: 'the Warehouse District', short: 'Warehouse District', x: 112, z: 196 },
      { id: 'nobles', name: 'the Noble Quarter', short: 'Noble Quarter', x: 168, z: 84 },
      { id: 'gate', name: 'the East Gate and the coach station', short: 'East Gate', x: GATE.x, z: GATE.z },
      { id: 'lists', name: 'the Royal Lists', short: 'Royal Lists', x: LISTS_GATE, z: LISTS.z0 },
    ],
  };
  void den;
  // where the city's people walk by day: along its streets, inside the walls, and round the plaza
  const streets = [], alleys = [];
  for (const [pts, , kind] of STREETS) for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az);
    for (let s = 0; s < L; s += 9) {
      const x = Math.round(ax + (bx - ax) * (s / L)), z = Math.round(az + (bz - az) * (s / L));
      if (SD[z * N + x] > -6 || rectDist(CASTLE, x, z) <= MOAT + 1 || inRect(PLAZA, x, z, 1) || LAMPS.some(([lx, lz]) => lx === x && lz === z)) continue;
      (kind === 1 && (z >= 160 || x < 100) ? alleys : streets).push({ x, y: BASE + 1, z });
    }
  }
  for (const [dx, dz] of [[8, 0], [-8, 0], [0, 6], [0, -6], [12, 5], [-12, -5], [5, -9], [-5, 9]]) streets.push({ x: WELL.x + dx, y: BASE + 1, z: WELL.z + dz });
  M.capital.streets = streets;
  M.alleys = alleys;
  M.posts = [
    { x: GATE.x - 7, y: BASE + 1, z: GATE.z - 5 }, { x: GATE.x - 7, y: BASE + 1, z: GATE.z + 5 },
    { x: 124, y: BASE + 1, z: 132 }, { x: 133, y: BASE + 1, z: 141 },
    { x: CX0 - 3, y: BASE + 1, z: CASTLE.z1 + 8 }, { x: CX0 + 3, y: BASE + 1, z: CASTLE.z1 + 8 }, // the Royal Guard, either side of the bridge
    { x: 112, y: BASE + 1, z: 194 }, { x: 176, y: BASE + 1, z: 139 },
  ];
  M.coach = { work: { x: 236, y: BASE + 1, z: 128 } };
  M.castleGate = { x: CX0 + 2, y: BASE + 1, z: CASTLE.z1 + 7 };
  M.court = courtMeta();
  M.fire = FIRE;
  M.riot = riotMeta();
  PLAN = out;
  return mentorGrounds(out, 'capital');
}

// The night Jaldabaoth came (rpg/riot.js, game/riot.js): the wall of flame round the burning block, the adventurers'
// line on the East Road outside it, where he stands in the road inside it with his maids, the way Momon comes up the
// road to him, and the streets his demons hold, some with people they have taken. The books put the wall of flame
// round a district of the capital and the adventurers' line outside it; every place here is this game's.
function riotMeta() {
  const y = BASE + 1, at = (x, z) => ({ x, y, z });
  return {
    c: { x: FIRE.x, z: FIRE.z }, r: 30, h: 46,
    line: {
      lakyus: at(160, 132), evileye: at(159, 130), tina: at(159, 135), climb: at(157, 130), brain: at(157, 134),
      gagaran: at(160, 137), tia: at(159, 138), // on the line beside Tina; raised that night, they sit it out behind it (rest)
      rest: [at(152, 134), at(152, 136)],
      adventurers: [at(161, 129), at(161, 136), at(158, 128), at(158, 137)], soldiers: [at(156, 129), at(156, 135), at(155, 132)],
      stand: at(157, 132), // where the line puts you back on your feet
    },
    jal: at(188, 133), maids: [at(186, 130), at(186, 136)],
    momon: { from: at(146, 136), meet: at(161, 133), to: at(185, 133) },
    // tier: how far in, and how bad (rpg/riot.js TIERS)
    packs: [
      { id: 'r1', x: 166, z: 139, tier: 1 }, { id: 'r2', x: 164, z: 161, tier: 1 }, { id: 'r3', x: 176, z: 175, tier: 1 },
      { id: 'r4', x: 211, z: 164, tier: 1 }, { id: 'r5', x: 212, z: 144, tier: 1 }, { id: 'r6', x: 196, z: 176, tier: 2 },
      { id: 'r7', x: 174, z: 151, tier: 2 }, { id: 'r8', x: 197, z: 162, tier: 2 }, { id: 'r9', x: 188, z: 152, tier: 3 }, { id: 'r10', x: 195, z: 141, tier: 3 },
    ].map((p) => ({ ...p, y })),
    // people the demons have taken, held in the street until they can be carried off, each group watched by a pack
    captives: [
      { id: 'c1', x: 178, z: 151, guard: 'r7', n: 3 }, { id: 'c2', x: 201, z: 162, guard: 'r8', n: 3 },
      { id: 'c3', x: 200, z: 176, guard: 'r6', n: 2 }, { id: 'c4', x: 192, z: 152, guard: 'r9', n: 4 },
    ].map((c) => ({ ...c, y })),
  };
}

// Where an audience happens (game/court.js): the blocks that open for it (the portcullis and the doors behind it,
// the palace doors), the throne and the foot of its dais, where the court stands, the way in, and the palace
// grounds you are shown out of afterwards.
function courtMeta() {
  const gates = [], C = CASTLE, P = PALACE;
  for (let x = CX0 - 2; x <= CX0 + 2; x++) for (let y = BASE + 1; y <= BASE + 6; y++) { gates.push({ x, y, z: C.z1, b: B.IRON_BARS }); gates.push({ x, y, z: C.z1 - 2, b: B.DARK_PLANKS }); }
  for (let x = CX0 - 1; x <= CX0 + 1; x++) for (let y = BASE + 1; y <= BASE + 4; y++) gates.push({ x, y, z: P.z1 + 1, b: B.DARK_PLANKS });
  const y = BASE + 1, dy = RDAIS.top + 1;
  return {
    gates, grounds: { x0: C.x0, z0: C.z0, x1: C.x1, z1: C.z1 }, room: { ...ROOM },
    throne: { ...RTHRONE }, foot: { x: CX0, y, z: RSTEP.z1 + 2 }, stepZ: RSTEP.z0, // you may come no nearer than the foot of the step
    usher: { x: CX0 + 2, y, z: C.z1 + 4 }, out: { x: CX0, y, z: C.z1 + 8 },
    path: [{ x: CX0, z: C.z1 + 3 }, { x: CX0, z: C.z1 - 6 }, { x: CX0, z: P.z1 + 6 }, { x: CX0, z: P.z1 - 1 }, { x: CX0, z: RSTEP.z1 + 7 }, { x: CX0 - 3, z: RSTEP.z1 + 9 }],
    spots: {
      gazef: { x: CX0 + 3, y: dy, z: RTHRONE.z + 2, yaw: -0.3 },
      renner: { x: CX0 - 4, y: dy, z: RTHRONE.z + 2, yaw: 0.3 }, climb: { x: RDAIS.x0 - 1, y, z: RDAIS.z1 + 1, yaw: 0.6 },
      guards: [[CX0 - 2, 82, Math.PI / 2], [CX0 + 2, 82, -Math.PI / 2], [CX0 - 2, 86, Math.PI / 2], [CX0 + 2, 86, -Math.PI / 2]].map(([x, z, yaw]) => ({ x, y, z, yaw })),
      nobles: [[82, 81, 1.2], [83, 85, 1.5], [81, 88, 1.9], [102, 80, -1.3], [101, 84, -1.6], [103, 87, -1.4]].map(([x, z, yaw]) => ({ x, y, z, yaw })),
    },
  };
}

// ------------------------------------------------------------------------------------------ the map screen
export function capitalMapImage(plan, flags = {}) {
  const img = new Uint8ClampedArray(N * N * 4);
  const roof = { town: [168, 76, 58], townslate: [86, 92, 110], stone: [120, 118, 112], village: [176, 150, 80], noble: [96, 100, 118], slum: [150, 130, 80] };
  const owner = new Int32Array(N * N).fill(-1), list = Object.values(plan.buildings);
  list.forEach((b, i) => { const [x0, , z0, x1, , z1] = b.bbox; for (let z = Math.max(0, z0 + 1); z <= Math.min(N - 1, z1 - 1); z++) for (let x = Math.max(0, x0 + 1); x <= Math.min(N - 1, x1 - 1); x++) owner[z * N + x] = i; });
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const sd = SD[z * N + x], rd = rectDist(CASTLE, x, z), dk = districtKind(x, z);
    let c;
    if (sd > 0.5) {
      const e = Math.min(x, z, N - 1 - x, N - 1 - z), t = treeSpot(x, z) && hash2(x >> 2, z >> 2, 7) < 0.08 + smoothstep(46, 12, e) * 0.6;
      c = onEastRoad(x, z) ? [176, 150, 100] : t ? [52, 92, 44] : [104 + (capHeight(x, z) - BASE) * 3, 146, 70];
    } else if (sd > -3) c = [70, 70, 76];
    else if (rd > 0 && rd <= MOAT) c = z > CASTLE.z1 && Math.abs(x - CX0) <= 3 ? [130, 128, 124] : [60, 100, 150];
    else if (rd === 0) c = Math.min(x - CASTLE.x0, CASTLE.x1 - x, z - CASTLE.z0, CASTLE.z1 - z) <= 2 ? [96, 96, 102] : inRect(PALACE, x, z) || Math.hypot(x - KEEP.x, z - KEEP.z) <= KEEP.r ? [74, 80, 96] : [92, 138, 70];
    else if (inRect(FIELD, x, z)) c = [214, 196, 150];
    else if (inRect(LISTS, x, z)) c = (x < FIELD.x0 || x > FIELD.x1) && z >= FIELD.z0 && z <= FIELD.z1 ? [122, 92, 62] : [150, 136, 110];
    else if (owner[z * N + x] >= 0) { const b = list[owner[z * N + x]]; c = b.burnFlag && flags[b.burnFlag] && !(b.rebuildFlag && flags[b.rebuildFlag]) ? [50, 44, 40] : roof[b.style] || [150, 120, 90]; }
    else if (inRect(PLAZA, x, z)) c = Math.hypot(x - WELL.x, z - WELL.z) < 2 ? [70, 120, 170] : [204, 198, 186];
    else if (ROAD[z * N + x] === 2) c = [186, 180, 170];
    else if (ROAD[z * N + x] === 1) c = [168, 156, 136];
    else c = dk === 'noble' ? [110, 150, 84] : dk === 'south' ? [120, 104, 84] : [150, 140, 124];
    const i = (z * N + x) * 4;
    img[i] = c[0]; img[i + 1] = c[1]; img[i + 2] = c[2]; img[i + 3] = 255;
  }
  for (const t of [...TOWERS, ...CTOWERS.map((q) => ({ ...q, r: 3 }))]) for (let z = t.z - t.r; z <= t.z + t.r; z++) for (let x = t.x - t.r; x <= t.x + t.r; x++) {
    if (x < 0 || z < 0 || x >= N || z >= N || Math.hypot(x - t.x, z - t.z) > t.r + 0.3) continue;
    const i = (z * N + x) * 4; img[i] = 84; img[i + 1] = 90; img[i + 2] = 104;
  }
  return img;
}
