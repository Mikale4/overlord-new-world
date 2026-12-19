// Geography of the playable region: the borderlands around E-Rantel, Carne and the Great Forest of Tob.
// Height and biome are pure functions of (x, z) so the world can be generated lazily, chunk by chunk.
import { fbm, vnoise, ridged, smoothstep, lerp, segDist, clamp } from '../core/math.js';

export const WORLD = { X: 1024, Z: 1024, H: 80, SEA: 21, CS: 32 };
export const SEED = 4127;

// Named places. kind drives map icons and discovery; r / rx,rz are the settlement footprint.
export const PLACES = {
  carne: { name: 'Carne Village', x: 470, z: 440, r: 40, kind: 'village', flat: true },
  hollin: { name: 'Hollin Hamlet', x: 330, z: 432, r: 24, kind: 'village', flat: true },
  erantel: { name: 'E-Rantel', x: 745, z: 700, rx: 122, rz: 98, kind: 'city', flat: true },
  nazarick: { name: 'Strange Tomb', x: 240, z: 600, r: 40, kind: 'tomb', flat: true, trueName: 'Great Tomb of Nazarick' },
  waystation: { name: 'Roadside Waystation', x: 602, z: 572, r: 14, kind: 'inn', flat: true },
  proving: { name: 'Proving Ground', x: 600, z: 736, r: 25, kind: 'arena', flat: true }, // E-Rantel's arena, outside the West Gate (rpg/arena.js; invented)
  tob: { name: 'Great Forest of Tob', x: 480, z: 240, kind: 'forest' },
  wiseking: { name: "Wise King's Hollow", x: 436, z: 322, kind: 'lair' },
  goblincamp: { name: 'Goblin Camp', x: 622, z: 182, r: 14, kind: 'camp', flat: true },
  lake: { name: 'Great Lake', x: 165, z: 185, kind: 'lake' },
  greenclaw: { name: 'Green Claw Village', x: 235, z: 200, kind: 'village' }, // on stilts over the lake: the shore runs 19 paces east
  // the other four tribes of the Great Lake (world/structures.js lizardVillagePlan; where each stands is this game's)
  smallfang: { name: 'Small Fang Village', x: 153, z: 247, kind: 'village', tribe: true },
  razortail: { name: 'Razor Tail Village', x: 84, z: 185, kind: 'village', tribe: true },
  redeye: { name: 'Red Eye Village', x: 117, z: 133, kind: 'village', tribe: true },
  dragontusk: { name: 'Dragon Tusk Village', x: 177, z: 123, kind: 'village', tribe: true },
  hideout: { name: 'Hillside Cave', x: 872, z: 318, kind: 'cave', trueName: 'Death Contract Hideout' },
  mine: { name: 'Old Iron Mine', x: 540, z: 96, kind: 'cave' },
  katze: { name: 'Katze Plains', x: 880, z: 930, kind: 'region' },
  crypt: { name: 'Sunken Crypt', x: 905, z: 900, r: 10, kind: 'dungeon', flat: true },
  mountains: { name: 'Azerlisia Foothills', x: 700, z: 40, kind: 'region' },
  edge_w: { name: 'West Road (to the Royal Capital and the Holy Kingdom)', x: 6, z: 712, kind: 'edge' },
  edge_e: { name: 'East Road (to the Baharuth Empire and the Council State)', x: 1017, z: 690, kind: 'edge' },
  edge_s: { name: 'South Road (to the Slane Theocracy)', x: 612, z: 1017, kind: 'edge' },
};

// Roads as polylines. Width is the half-width of the packed surface.
export const ROADS = [
  { id: 'carne_erantel', w: 2.2, pts: [[470, 476], [520, 520], [602, 572], [690, 590], [745, 600]] },
  { id: 'hollin_carne', w: 1.6, pts: [[330, 444], [380, 462], [430, 462], [470, 450]] },
  // the three edge roads end a few paces short of the map's edge at a stop where your wagon crosses (rpg/careers.js)
  { id: 'west', w: 2.4, pts: [[623, 700], [520, 704], [400, 690], [260, 706], [120, 712], [10, 712], [0, 712]] },
  { id: 'east', w: 2.4, pts: [[867, 700], [940, 694], [1013, 690], [1023, 690]] },
  { id: 'south', w: 2.4, pts: [[745, 798], [722, 860], [680, 930], [618, 1015], [612, 1023]] },
  { id: 'hideout_trail', w: 1.3, pts: [[790, 606], [830, 520], [860, 420], [868, 340]] },
  { id: 'crypt_trail', w: 1.3, pts: [[716, 872], [800, 890], [896, 900]] },
  { id: 'mine_trail', w: 1.3, pts: [[520, 520], [512, 430], [500, 300], [520, 180], [540, 110]] },
  // a cart track round Hollin and north through the edge of the forest to Green Claw's landing on the lake
  { id: 'greenclaw_trail', w: 1.3, pts: [[330, 444], [338, 430], [336, 400], [300, 330], [280, 262], [268, 226], [262, 200]] },
  // off the mine trail and up into the Azerlisia foothills, where the dwarves' mule track begins
  { id: 'mountain_trail', w: 1.3, pts: [[520, 180], [600, 150], [660, 95], [690, 62]] },
];

const SEGS = [];
for (const r of ROADS) for (let i = 0; i < r.pts.length - 1; i++) {
  const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1];
  SEGS.push({ ax, az, bx, bz, w: r.w, id: r.id, minx: Math.min(ax, bx) - 12, maxx: Math.max(ax, bx) + 12, minz: Math.min(az, bz) - 12, maxz: Math.max(az, bz) + 12 });
}

export function roadInfo(x, z) {
  let best = 1e9, w = 0;
  for (const s of SEGS) {
    if (x < s.minx || x > s.maxx || z < s.minz || z > s.maxz) continue;
    const d = segDist(x, z, s.ax, s.az, s.bx, s.bz);
    if (d < best) { best = d; w = s.w; }
  }
  return { d: best, w };
}

export function mountainMask(x, z) {
  const edge = 122 + (vnoise(x / 80, 0.5, SEED + 3) - 0.5) * 70;
  return smoothstep(edge, edge - 90, z);
}
export function forestMask(x, z) {
  const dx = (x - 480) / 250, dz = (z - 240) / 155;
  const d = Math.sqrt(dx * dx + dz * dz) + (fbm(x / 60, z / 60, SEED + 41, 3) - 0.5) * 0.45;
  return smoothstep(1.0, 0.8, d);
}
export function katzeMask(x, z) {
  const kd = Math.hypot(x - 930, z - 975) + (vnoise(x / 50, z / 50, SEED + 33) - 0.5) * 50;
  return smoothstep(245, 160, kd);
}
export function lakeDist(x, z) {
  return Math.hypot((x - 165) / 1.1, z - 185) + (vnoise(x / 25, z / 25, SEED + 5) - 0.5) * 30;
}

function lowHeight(x, z) {
  return 28 + (fbm(x / 230, z / 230, SEED, 4) - 0.5) * 16;
}

export function rawHeight(x, z) {
  let h = lowHeight(x, z) + (fbm(x / 55, z / 55, SEED + 7, 3) - 0.5) * 5;
  const mt = mountainMask(x, z);
  if (mt > 0) h += mt * (10 + ridged(x / 75, z / 75, SEED + 11, 4) * 40);
  const hd = Math.hypot(x - 880, z - 300);
  const hill = smoothstep(140, 30, hd);
  if (hill > 0) h += hill * (8 + fbm(x / 30, z / 30, SEED + 21, 3) * 16);
  const ld = lakeDist(x, z);
  if (ld < 110) h = lerp(h, 15 + (ld / 70) * 4, smoothstep(105, 70, ld));
  const kz = katzeMask(x, z);
  if (kz > 0) h = lerp(h, 25 + (fbm(x / 40, z / 40, SEED + 31, 2) - 0.5) * 3, kz * 0.85);
  return h;
}

// Settlement plateaus. Base heights are sampled once from the raw terrain.
const FLATS = [];
for (const [id, p] of Object.entries(PLACES)) {
  if (!p.flat) continue;
  const base = Math.max(WORLD.SEA + 2, Math.round(rawHeight(p.x, p.z)));
  FLATS.push({ id, x: p.x, z: p.z, rx: p.rx || p.r, rz: p.rz || p.r, base });
  p.base = base;
}
export function flatDist(f, x, z) {
  const dx = (x - f.x) / f.rx, dz = (z - f.z) / f.rz;
  return (Math.sqrt(dx * dx + dz * dz) - 1) * Math.min(f.rx, f.rz); // < 0 inside, in blocks
}
export function settlementAt(x, z, margin = 0) {
  for (const f of FLATS) if (flatDist(f, x, z) < margin) return f.id;
  return null;
}

// The cell a thing set down on the open ground at (x, z) stands in (a chest left in the wild): on the ground as it is
// drawn round about, the low tops of ground counted (world/gen.js quarters: up to three quarters of a block above the
// last whole one), so it is neither sunk in a hole a block deep nor perched up on a step. A block of ground is put
// under it where it stands above its own column (world/structures.js treasurePlan).
export function restY(x, z) {
  const h = Math.floor(heightAt(x, z));
  if (h < WORLD.SEA) return h + 1;
  const surf = (a, b) => { const hf = heightAt(a, b), k = Math.floor(hf); return k < WORLD.SEA ? k + 1 : k + 1 + Math.min(3, Math.floor((hf - k) * 4 + 1e-6)) / 4; };
  const avg = (surf(x, z) + surf(x + 1, z) + surf(x - 1, z) + surf(x, z + 1) + surf(x, z - 1)) / 5;
  return Math.min(h + 2, Math.max(h + 1, Math.round(avg)));
}
export function heightAt(x, z) {
  let h = rawHeight(x, z);
  const r = roadInfo(x, z);
  if (r.d < 9) h = lerp(h, lowHeight(x, z) + 1, smoothstep(9, r.w + 0.5, r.d) * 0.85);
  for (const f of FLATS) {
    const d = flatDist(f, x, z);
    if (d < 30) h = lerp(h, f.base, smoothstep(30, 0, d));
  }
  return clamp(h, 4, WORLD.H - 14);
}

// Biome ids used for surface blocks, vegetation and grass tint.
export const BIOME = { PLAINS: 0, FOREST: 1, MOUNTAIN: 2, KATZE: 3, MARSH: 4, HILLS: 5, SNOW: 6, TOWN: 7 };
export const BIOME_NAMES = ['Plains', 'Forest', 'Mountains', 'Katze Plains', 'Lakeshore', 'Hills', 'Snowfields', 'Settlement'];

export function biomeAt(x, z, h) {
  if (settlementAt(x, z, 4)) return BIOME.TOWN;
  const mt = mountainMask(x, z);
  if (mt > 0.35 && h > 58) return BIOME.SNOW;
  if (mt > 0.35 && h > 44) return BIOME.MOUNTAIN;
  if (katzeMask(x, z) > 0.5) return BIOME.KATZE;
  if (lakeDist(x, z) < 112) return BIOME.MARSH;
  if (forestMask(x, z) > 0.5) return BIOME.FOREST;
  if (Math.hypot(x - 880, z - 300) < 110) return BIOME.HILLS;
  return BIOME.PLAINS;
}

// Region naming for the HUD.
export function regionName(x, z) {
  for (const [id, p] of Object.entries(PLACES)) {
    if (id === 'nazarick') continue;
    if (p.kind === 'city' && flatDist({ x: p.x, z: p.z, rx: p.rx, rz: p.rz }, x, z) < 6) return p.name;
    if ((p.kind === 'village' || p.kind === 'camp' || p.kind === 'tomb' || p.kind === 'inn' || p.kind === 'dungeon' || p.kind === 'arena') && Math.hypot(x - p.x, z - p.z) < (p.r || 20) + 8) return p.name;
  }
  if (Math.hypot(x - PLACES.nazarick.x, z - PLACES.nazarick.z) < 60) return 'Grassland (an eerie mound)';
  if (Math.hypot(x - PLACES.wiseking.x, z - PLACES.wiseking.z) < 30) return PLACES.wiseking.name;
  if (Math.hypot(x - PLACES.hideout.x, z - PLACES.hideout.z) < 40) return 'Eastern Hills';
  const h = heightAt(x, z);
  const b = biomeAt(x, z, h);
  if (b === BIOME.FOREST) return 'Great Forest of Tob';
  if (b === BIOME.KATZE) return 'Katze Plains';
  if (b === BIOME.MARSH) return 'Lakeshore Marsh';
  if (b === BIOME.MOUNTAIN || b === BIOME.SNOW) return 'Azerlisia Foothills';
  if (b === BIOME.HILLS) return 'Eastern Hills';
  return 'Re-Estize Borderlands';
}
