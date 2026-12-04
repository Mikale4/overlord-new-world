// The Great Tomb of Nazarick, inside: a map of its own (like the walkable cities, world/cities.js), entered only
// when the Tomb brings you in (game/tomb.js): taken by its watch, or sent for by its master. Two of its floors:
//
//  - the Fifth Floor, the Glacier: a snowfield under a white sky, deep underground, closed in by cliffs of ice,
//    with spikes of ice standing out of the snow. The Ice Prison is a row of five cells of ice with iron bars,
//    where Neuronist Painkill asks her questions; Cocytus, the floor's Guardian, stands far out on the snow.
//    An arch of black stone at the east end is the way up (the floors are joined by gates, not stairs).
//  - the Tenth Floor: the hall before the Throne Room, white marble and gold, its alcoves full of statues and two
//    Death Knights at the doors; and the Throne Room itself, its forty-one banners, its pillars and crystal
//    lights, the red carpet up to the steps of the dais, and the throne of crystal with the guild's great banner
//    behind it.
//
//  - the Fourth Floor, the Underground Lake: a great cavern of rock, dark water filling most of its floor, and
//    standing in the water Gargantua, the floor's Guardian, a golem of stone thirty metres tall. An arch at the
//    north end of the Glacier leads down to it, and another brings you back.
//
// Between and round them is rock (on the Fifth Floor, ice): nothing else of the Tomb is built here.
import { B } from '../data/blocks.js';
import { WORLD, BIOME } from './geo.js';
import { newPlan, Painter } from './structures.js';
import { idx, computeTop } from './gen.js';
import { fbm, hash2, smoothstep, clamp } from '../core/math.js';

const { CS, H } = WORLD;
export const TOMB = { X: 192, Z: 192, base: 24 };
const N = TOMB.X, BASE = TOMB.base;

// ------------------------------------------------------------------------------------------ the Fifth Floor
// the snowfield: an ellipse, cliffs of ice rising round it
const FIELD = { cx: 34, cz: 66, rx: 26, rz: 40 };
const fieldD = (x, z) => Math.hypot((x - FIELD.cx) / FIELD.rx, (z - FIELD.cz) / FIELD.rz); // < 1 on the snow
// the five cells, their insides x0..x0+3 by z 60..63, bars along z 64; the walls and the roof are ice
export const CELLS = [0, 1, 2, 3, 4].map((i) => ({ x0: 12 + i * 5, z0: 60, z1: 63 }));
const BARS_Z = 64, CELL_TOP = BASE + 3;
export const YOUR_CELL = 2; // where you wake (x 22..25)
const PRISON = { x0: 11, z0: 59, x1: 36, z1: BARS_Z }; // the block of cells, walls included
const YARD = { x0: 9, z0: 65, x1: 40, z1: 74 }; // the trodden snow in front of it
const GATE_UP = { x: 54, z: 66 }; // the arch of black stone: the way up to the Tenth Floor
const GATE_LAKE = { x: 34, z: 29 }; // the arch at the north end of the snow: the way to the Fourth Floor
// spikes of ice out on the snow, kept off the prison, the yard and the path to the arch
const SPIKES = [];
for (let i = 0; i < 70; i++) {
  const x = Math.floor(10 + hash2(i, 1, 811) * 50), z = Math.floor(30 + hash2(i, 2, 811) * 74);
  if (fieldD(x, z) > 0.86) continue;
  if (x >= PRISON.x0 - 3 && x <= YARD.x1 + 3 && z >= PRISON.z0 - 3 && z <= YARD.z1 + 3) continue;
  if (z >= 61 && z <= 71 && x >= 36 && x <= GATE_UP.x + 3) continue; // the path to the arch
  if (Math.hypot(x - 34, z - 96) < 6) continue; // where Cocytus stands
  if (Math.hypot(x - GATE_LAKE.x, z - GATE_LAKE.z - 3) < 7) continue; // before the arch to the lake
  SPIKES.push({ x, z, h: 3 + Math.floor(hash2(i, 3, 811) * 6), w: hash2(i, 4, 811) < 0.3 ? 2 : 1 });
}

// ------------------------------------------------------------------------------------------ the Tenth Floor
const THRONE = { x0: 83, z0: 11, x1: 109, z1: 61, top: BASE + 16 }; // inside: air from BASE+1 up to top
const HALL = { x0: 94, z0: 63, x1: 98, z1: 109, top: BASE + 8 }; // the hall of statues
const CARPET = { x0: 95, x1: 97 };
const DAIS = { x0: 88, x1: 104, z0: 11, z1: 21, top: BASE + 4 }; // the platform's top block; steps below it to z 27
const STEPS = [[22, 23, BASE + 3], [24, 25, BASE + 2], [26, 27, BASE + 1]]; // [z0, z1, top block]
const STAIR = { x0: 92, x1: 100 };
const PILLARS = [];
for (const x of [88, 104]) for (let z = 30; z <= 56; z += 6) PILLARS.push({ x, z });
const ALCOVES = [66, 74, 82, 90, 98, 106]; // z of each pair of alcoves along the hall (two blocks long)
const CHANDELIERS = [26, 38, 50];

// ------------------------------------------------------------------------------------------ the Fourth Floor
// the cavern (inside: air from BASE+1 up to top, less where the rock hangs down), the lake in it (an ellipse; its
// water from its bed up to BASE-1, a lip of rock a block above it), and the arch you come out of at the north end
export const LAKE = { x0: 105, z0: 70, x1: 123, z1: 122, top: BASE + 30, cx: 114, cz: 101, rx: 6.5, rz: 17 };
const lakeD = (x, z) => Math.hypot((x - LAKE.cx) / LAKE.rx, (z - LAKE.cz) / LAKE.rz); // < 1 in the water
const lakeBed = (x, z) => BASE - 1 - Math.round(8 * clamp(1 - lakeD(x, z) ** 2, 0.15, 1)); // the top block of rock under the water
const ARCH4 = { x: 114, z: LAKE.z0 }; // the arch in the cavern's north wall
// the forty-one banners of the guild's members: twenty down each side wall, and the guild's own behind the throne
const CLOTHS = [B.BANNER_AINZ, B.WOOL_RED, B.WOOL_BLUE, B.CLOTH_GREEN, B.WOOL_WHITE, B.BANNER_EMPIRE, B.BANNER_KING, B.DARK_PLANKS];
const MARKS = [B.GOLD, B.WOOL_WHITE, B.GOLD, B.BANNER_AINZ, B.GOLD, B.WOOL_RED];
const BANNERS = [];
for (const [side, x] of [[0, THRONE.x0], [1, THRONE.x1]]) for (let k = 0; k < 20; k++) {
  const i = side * 20 + k, cloth = CLOTHS[(i * 5 + (i >> 3)) % CLOTHS.length];
  let mark = MARKS[(i * 7 + 3) % MARKS.length];
  if (mark === cloth) mark = B.GOLD;
  BANNERS.push({ x, z: 14 + k * 2, cloth, mark, kind: (i * 3) % 4 });
}
export const BANNER_COUNT = BANNERS.length + 1;

// ------------------------------------------------------------------------------------------ the Ninth Floor
// The Royal Suite, where the guild lived (this game's own architecture, from what the story says is there): a
// long gallery running south from the Pleiades' station at the foot of the way up to the Tenth Floor, the guild
// members' doors down its west side, and off its east side the dining hall and its kitchen, the bar, the great bath,
// and the maids' hall.
export const NINTH = { x0: 134, x1: 189, z0: 4, z1: 123 };
const GALLERY = { x0: 155, x1: 161, z0: 13, z1: 120, top: BASE + 7 };
const STATION = { x0: 147, x1: 169, z0: 5, z1: 14, top: BASE + 7 };
const ROOMS = {
  dining: { x0: 164, x1: 176, z0: 18, z1: 38, top: BASE + 6, door: 28 },
  kitchen: { x0: 178, x1: 187, z0: 18, z1: 38, top: BASE + 5 },
  bar: { x0: 164, x1: 177, z0: 44, z1: 58, top: BASE + 5, door: 51 },
  spa: { x0: 164, x1: 187, z0: 64, z1: 96, top: BASE + 8, door: 80 },
  maids: { x0: 164, x1: 187, z0: 102, z1: 120, top: BASE + 5, door: 111 },
};
const POOL = { x0: 168, x1: 183, z0: 70, z1: 90 };
const MEMBER_DOORS = []; // the guild members' rooms, down the gallery's west wall (the master's is the first, wider)
for (let z = 24; z <= 116; z += 4) MEMBER_DOORS.push(z);
const MASTER_DOOR = 18;
// Where the Ninth Floor's people go (game/ninth.js): each place, and the way to it from the gallery (via: points
// from the gallery's middle line into the place). Everyone walks the gallery between them.
//
// spots: where in the place each person stands, sits or sleeps, in order (data/ninth_folk.js hands them out). A spot
// has its own via from the place's point when the straight way is blocked (a table, the bath), a yaw to face, and an
// act: 'sit' (a chair: people sit in it), 'sleep' (the stand beside a bed: they lie down on it), 'work'; no act: they stand.
const GX = 158;
const FE = Math.PI / 2, FW = -Math.PI / 2, FN = Math.PI, FS = 0; // facing east (+x), west, north (-z), south (+z)
const sp = (x, z, yaw, act, via) => ({ x, z, ...(yaw != null ? { yaw } : {}), ...(act ? { act } : {}), ...(via ? { via: via.map(([a, b]) => ({ x: a, z: b })) } : {}) });
const chairsW = (x, zs) => zs.map((z) => sp(x, z, FE, 'sit', [[165, 28], [165, z]])); // the dining hall's west chairs, from its west aisle
export const NINTH_PLACES = {
  station: { name: 'the Pleiades\' station', at: { x: 158, z: 9 }, via: [],
    spots: [sp(158, 10, FS, 'watch'), sp(155, 9, FS, 'watch'), sp(161, 9, FS, 'watch'), sp(153, 12, 0.6, 'watch'), sp(163, 12, -0.6, 'watch'), sp(158, 7, FS), sp(150, 13, FS), sp(166, 13, FS)] },
  master: { name: 'the master\'s door', at: { x: 157, z: MASTER_DOOR }, via: [],
    spots: [sp(156, MASTER_DOOR + 2, FE, 'watch'), sp(156, MASTER_DOOR - 2, FE, 'watch'), sp(157, MASTER_DOOR, FW)] },
  gallery_n: { name: 'the gallery', at: { x: GX, z: 30 }, via: [], spots: [sp(158, 30), sp(157, 40), sp(159, 24), sp(157, 34)] },
  gallery_s: { name: 'the gallery', at: { x: GX, z: 100 }, via: [], spots: [sp(158, 100), sp(157, 90), sp(159, 110), sp(159, 84)] },
  dining: { name: 'the dining hall', at: { x: 170, z: 28 }, via: [{ x: GX, z: 28 }, { x: 165, z: 28 }],
    spots: [sp(170, 28), sp(169, 24), sp(170, 33), sp(175, 24, null, null, [[174, 28]]), sp(175, 33, null, null, [[174, 28]]), sp(176, 28),
      ...chairsW(166, [24, 25, 31, 32]), sp(168, 24, FW, 'sit', [[169, 24]]), sp(168, 25, FW, 'sit', [[169, 25]]), sp(171, 24, FE, 'sit', [[170, 24]]), sp(171, 25, FE, 'sit', [[170, 25]]),
      sp(168, 31, FW, 'sit', [[169, 31]]), sp(168, 32, FW, 'sit', [[169, 32]]), sp(171, 31, FE, 'sit', [[170, 31]]), sp(173, 24, FW, 'sit', [[174, 28], [174, 24]])] },
  kitchen: { name: 'the kitchen', at: { x: 183, z: 28 }, via: [{ x: GX, z: 28 }, { x: 165, z: 28 }, { x: 177, z: 28 }],
    spots: [sp(185, 24, FE, 'work'), sp(185, 32, FE, 'work'), sp(183, 28), sp(182, 22, FW, 'work'), sp(182, 34, FW, 'work')] },
  bar: { name: 'the bar', at: { x: 175, z: 51 }, via: [{ x: GX, z: 51 }, { x: 165, z: 51 }, { x: 170, z: 57 }, { x: 175, z: 57 }],
    spots: [sp(175, 51, FW), sp(175, 47, FW), sp(176, 54, FE, 'work')] },
  bar_seat: { name: 'the bar', at: { x: 170, z: 50 }, via: [{ x: GX, z: 51 }, { x: 165, z: 51 }],
    spots: [sp(169, 51), sp(168, 48), sp(171, 48, FE, 'sit'), sp(171, 50, FE, 'sit'), sp(171, 52, FE, 'sit'), sp(171, 54, FE, 'sit'), sp(167, 46, FW, 'sit'), sp(167, 56, FW, 'sit')] },
  spa: { name: 'the great bath', at: { x: 166, z: 80 }, via: [{ x: GX, z: 80 }, { x: 165, z: 80 }],
    spots: [sp(166, 80, FE), sp(166, 67, FE), sp(166, 93, FE), sp(176, 93, FN, null, [[166, 93]]), sp(185, 67, FW, null, [[166, 67]])] },
  maids: { name: 'the maids\' hall', at: { x: 175, z: 111 }, via: [{ x: GX, z: 111 }, { x: 165, z: 111 }],
    spots: [sp(175, 111), sp(167, 111), sp(182, 111), sp(175, 113), sp(170, 113), sp(172, 113), sp(178, 113), sp(180, 111), sp(170, 111),
      ...[169, 171, 173, 175, 177, 179].map((x) => sp(x, 109, FN, 'sit')),
      ...[168, 171, 174, 177, 180, 183].map((x) => ({ ...sp(x, 118, FN, 'sleep'), bed: { x, z: 119 } }))] },
  maids_desk: { name: 'the maids\' hall', at: { x: 184, z: 105 }, via: [{ x: GX, z: 111 }, { x: 165, z: 111 }, { x: 184, z: 111 }],
    spots: [sp(185, 105, FN, 'sit'), sp(183, 106)] },
};
// the doors down the gallery's west wall, as the floor's people and its guests meet them: each member's, then the master's
export const NINTH_DOORS = [...MEMBER_DOORS.map((z) => ({ x: GALLERY.x0, z, kind: 'member' })), { x: GALLERY.x0, z: MASTER_DOOR, kind: 'master' }];
// the benches at the station, where a guest may sit and let an hour go by
export const NINTH_BENCH = { x: STATION.x0 + 2, z: STATION.z0 + 5 };
// the arch of black stone at the station's north wall: the way up to the Tenth Floor (only by the Tomb's leave),
// and the ring of gold in the station's floor where a Gate opens to take a guest back out
const ARCH9 = { x: 158, z: STATION.z0 };
const RING9 = { x: 151, z: 10 };

// ------------------------------------------------------------------------------------------ where things are
export const SPOTS = {
  cell: { x: 23, y: BASE + 1, z: 61, yaw: 0 }, // where you wake, facing the bars
  bars: [{ x: 23, y: BASE + 1, z: BARS_Z }, { x: 24, y: BASE + 1, z: BARS_Z }, { x: 23, y: BASE + 2, z: BARS_Z }, { x: 24, y: BASE + 2, z: BARS_Z }, { x: 23, y: BASE + 3, z: BARS_Z }, { x: 24, y: BASE + 3, z: BARS_Z }], // the door in them
  neuronist: { x: 24, y: BASE + 1, z: 67, yaw: Math.PI }, // on her stool, facing your cell
  outside: { x: 24, y: BASE + 1, z: 66, yaw: Math.PI }, // just outside your bars
  cocytus: { x: 34, y: BASE + 1, z: 96, yaw: Math.PI },
  gateUp: { x: GATE_UP.x, y: BASE + 1, z: GATE_UP.z, yaw: Math.PI / 2 }, // the way up (you step into it walking east)
  hallIn: { x: 96, y: BASE + 1, z: 106, yaw: Math.PI }, // out of the gate onto the Tenth Floor, facing the doors
  hallGate: { x: 96, y: BASE + 1, z: 108 }, // where that gate stands
  summoned: { x: 96, y: BASE + 1, z: 72, yaw: Math.PI }, // sent for: the Gate sets you down near the doors
  doors: { x: 96, y: BASE + 1, z: 64 },
  knights: [{ x: 91.5, y: BASE + 1, z: 66.5, yaw: Math.PI / 2 }, { x: 101.5, y: BASE + 1, z: 66.5, yaw: -Math.PI / 2 }],
  liches: [{ x: 91.5, y: BASE + 1, z: 82.5, yaw: Math.PI / 2 }, { x: 101.5, y: BASE + 1, z: 82.5, yaw: -Math.PI / 2 }],
  footOfDais: { x: 96, y: BASE + 1, z: 30 }, // the audience begins when you come this far up the carpet
  ainz: { x: 96, y: BASE + 5, z: 14, yaw: 0 },
  albedo: { x: 98.5, y: BASE + 5, z: 16.5, yaw: -0.25 },
  gateLake: { x: GATE_LAKE.x, y: BASE + 1, z: GATE_LAKE.z }, // the arch to the Fourth Floor (you step into it walking north)
  fromLake: { x: GATE_LAKE.x, y: BASE + 1, z: GATE_LAKE.z + 3, yaw: 0 }, // back out of it onto the snow, facing south
  lakeIn: { x: ARCH4.x, y: BASE + 1, z: ARCH4.z + 3, yaw: 0 }, // out of the arch on the Fourth Floor, facing the lake
  lakeGate: { x: ARCH4.x, y: BASE + 1, z: ARCH4.z + 1 }, // the dark in that arch: the way back
  gargantua: { x: LAKE.cx, y: BASE - 8, z: LAKE.cz + 3, yaw: Math.PI }, // on the lake's bed, facing the arch
  lakeShore: { x: LAKE.cx, y: BASE + 1, z: LAKE.cz - LAKE.rz - 2 }, // the water's north edge, under him
  guardians: [
    { who: 'cocytus', x: 93, y: BASE + 1, z: 32, yaw: Math.PI / 2 },
    { who: 'demiurge', x: 93, y: BASE + 1, z: 36, yaw: Math.PI / 2 },
    { who: 'aura', x: 99, y: BASE + 1, z: 31.5, yaw: -Math.PI / 2 },
    { who: 'mare', x: 99, y: BASE + 1, z: 33.5, yaw: -Math.PI / 2 },
    { who: 'shalltear', x: 99, y: BASE + 1, z: 36, yaw: -Math.PI / 2 },
    { who: 'victim', x: 93, y: BASE + 1, z: 40, yaw: Math.PI / 2 }, // it floats a little above the floor
    { who: 'pandora', x: 99, y: BASE + 1, z: 40, yaw: -Math.PI / 2 },
  ],
  leaveGate: { x: 96, y: BASE + 1, z: 33 }, // where the Gate out opens after the audience (on the carpet, below the steps)
  ninthIn: { x: 151, y: BASE + 1, z: 12, yaw: 0 }, // a guest comes out of the Gate here, facing the gallery
  ninthRing: { x: RING9.x, y: BASE + 1, z: RING9.z }, // and leaves by a Gate opened over the ring
};

// ------------------------------------------------------------------------------------------ the land
// The top of the ground in a column outside the rooms: the cliffs of ice round the snowfield, rock elsewhere.
function cliff(x, z) {
  const d = fieldD(x, z);
  return Math.round(BASE + clamp((d - 1) * 34, 0, 18) + fbm(x / 9, z / 9, 4401, 3) * 6 * smoothstep(0.98, 1.15, d));
}
const inBox = (b, x, z, m = 0) => x >= b.x0 - m && x <= b.x1 + m && z >= b.z0 - m && z <= b.z1 + m;
const fifth = (x) => x < 70;
export function tombRegion(x, z) {
  if (x >= NINTH.x0 - 2) {
    for (const [k, r] of Object.entries(ROOMS)) if (inBox(r, x, z)) return `Nazarick: the ${{ dining: 'Dining Hall', kitchen: 'Kitchen', bar: 'Bar', spa: 'Great Bath', maids: 'Maids\' Hall' }[k]} (Ninth Floor)`;
    if (inBox(STATION, x, z)) return 'Nazarick: the Pleiades\' Station (Ninth Floor)';
    return 'Nazarick: the Royal Suite (Ninth Floor)';
  }
  if (fifth(x)) return inBox({ x0: PRISON.x0, z0: PRISON.z0, x1: YARD.x1, z1: YARD.z1 }, x, z, 3) ? 'Nazarick: the Ice Prison (Fifth Floor)' : 'Nazarick: the Glacier (Fifth Floor)';
  if (inBox(LAKE, x, z, 1)) return 'Nazarick: the Underground Lake (Fourth Floor)';
  if (z <= THRONE.z1 + 1) return 'Nazarick: the Throne Room (Tenth Floor)';
  return 'Nazarick: the Hall of Statues (Tenth Floor)';
}

export class TombGenerator {
  constructor(flags = {}) {
    this.flags = flags;
    this.X = N; this.Z = TOMB.Z; this.region = 'nazarick';
    this.full = 'the Great Tomb of Nazarick';
    this.plan = tombPlan();
  }
  span() { return []; }
  chunksOf() { return []; }
  flagged() { return []; }
  placeAt() { return null; } // nobody's town: no watch, no crimes; the Tomb has its own ways
  regionName(x, z) { return tombRegion(x, z); }
  get margin() { return 4; }
  exitAt() { return false; } // there is no way out but the one the Tomb gives you
  get exitLabel() { return ''; }
  heightAt(x, z) { return fifth(x) ? (fieldD(x, z) < 1 ? BASE : cliff(x, z)) : BASE; }
  mapImage() { return tombMapImage(); }

  generate(cx, cz) {
    const data = new Uint8Array(CS * CS * H), biome = new Uint8Array(CS * CS), heights = new Int16Array(CS * CS);
    const x0 = cx * CS, z0 = cz * CS;
    const chunk = { cx, cz, data, biome, heights, top: new Int16Array(CS * CS), version: 0 };
    for (let lz = 0; lz < CS; lz++) for (let lx = 0; lx < CS; lx++) {
      const x = x0 + lx, z = z0 + lz;
      biome[lz * CS + lx] = fifth(x) ? BIOME.SNOW : BIOME.PLAINS;
      if (fifth(x)) {
        // the Glacier: snow over ice over rock, cliffs of ice round it; a frozen pool or two in the snow
        const d = fieldD(x, z), h = d < 1 ? BASE : cliff(x, z);
        heights[lz * CS + lx] = h;
        for (let y = 0; y <= h; y++) data[idx(lx, y, lz)] = y < BASE - 4 ? B.STONE : y === h ? (d >= 1 && h > BASE + 3 && hash2(x, z, 51) < 0.35 ? B.ICE : B.SNOW) : y > BASE - 2 ? B.ICE : B.STONE;
        if (d < 1 && fbm(x / 7, z / 7, 991, 2) > 0.68 && !inBox(YARD, x, z, 2) && !inBox(PRISON, x, z, 2)) data[idx(lx, BASE, lz)] = B.ICE;
      } else {
        // the Tenth Floor: solid rock, the rooms cut out of it below (and, higher over the cavern, the Fourth Floor)
        const top = inBox(LAKE, x, z, 2) ? LAKE.top + 2 : BASE + 20;
        heights[lz * CS + lx] = top;
        for (let y = 0; y <= top; y++) data[idx(lx, y, lz)] = y > top - 2 ? B.DARKSTONE : B.STONE;
      }
    }
    const p = new Painter(chunk);
    paintFifth(p);
    paintHall(p);
    paintThrone(p);
    paintLake(p);
    paintNinth(p);
    computeTop(chunk);
    return chunk;
  }
}

// ------------------------------------------------------------------------------------------ painting
function paintFifth(p) {
  // spikes of ice
  for (const s of SPIKES) {
    p.box(s.x, BASE + 1, s.z, s.x + s.w - 1, BASE + s.h, s.z + s.w - 1, B.ICE);
    if (s.w === 2) p.box(s.x, BASE + s.h + 1, s.z, s.x, BASE + s.h + 2, s.z, B.ICE);
    else p.set(s.x, BASE + s.h + 1, s.z, B.SNOW);
  }
  // the yard: trodden snow, posts of ice with crystals that light it, a table of instruments by her stool
  p.box(YARD.x0, BASE, YARD.z0, YARD.x1, BASE, YARD.z1, B.SNOW);
  for (const x of [10, 21, 27, 38]) { p.box(x, BASE + 1, 70, x, BASE + 2, 70, B.ICE); p.set(x, BASE + 3, 70, B.LANTERN); }
  p.set(SPOTS.neuronist.x, BASE + 1, SPOTS.neuronist.z, B.CHAIR);
  p.set(27, BASE + 1, 68, B.TABLE); p.set(28, BASE + 1, 68, B.TABLE);
  p.set(29, BASE + 1, 69, B.RACK);
  // the cells: a block of ice, five rooms in a row, a floor of ice, iron bars across the fronts
  p.box(PRISON.x0, BASE, PRISON.z0, PRISON.x1, BASE, PRISON.z1, B.ICE);
  p.box(PRISON.x0, BASE + 1, PRISON.z0, PRISON.x1, CELL_TOP + 1, PRISON.z1, B.ICE);
  for (const [i, c] of CELLS.entries()) {
    p.box(c.x0, BASE + 1, c.z0, c.x0 + 3, CELL_TOP, c.z1, 0);
    p.box(c.x0, BASE + 1, BARS_Z, c.x0 + 3, CELL_TOP, BARS_Z, B.CELL_BARS);
    p.set(c.x0 + 1, CELL_TOP, PRISON.z0, B.CRYSTAL); // a crystal frozen into the back wall: the only light
    if (i === 0) { p.set(c.x0, BASE + 1, c.z0, B.BONE); p.set(c.x0 + 1, BASE + 1, c.z0, B.BONE); }
    if (i === 4) { p.set(c.x0 + 3, BASE + 1, c.z0 + 1, B.BONE); p.set(c.x0 + 2, BASE + 1, c.z0, B.BONE); }
    if (i === 3) p.set(c.x0 + 3, BASE + 1, c.z0, B.BONE);
  }
  p.box(PRISON.x0, CELL_TOP + 2, PRISON.z0, PRISON.x1, CELL_TOP + 2, PRISON.z1, B.SNOW); // snow on the roof
  // the way up: an arch of black stone and gold at the east end of the trodden path, with a dark gate in it
  const G = GATE_UP;
  for (let x = 37; x <= G.x - 2; x++) for (let z = 65; z <= 67; z++) p.set(x, BASE, z, B.SNOW);
  p.box(G.x - 1, BASE, G.z - 3, G.x + 2, BASE, G.z + 3, B.DARKSTONE);
  for (const dz of [-3, 3]) { p.box(G.x, BASE + 1, G.z + dz, G.x, BASE + 5, G.z + dz, B.DARKSTONE); p.set(G.x, BASE + 6, G.z + dz, B.GOLD); p.set(G.x, BASE + 1, G.z + dz, B.GOLD); }
  p.box(G.x, BASE + 6, G.z - 2, G.x, BASE + 6, G.z + 2, B.OBSIDIAN);
  p.set(G.x, BASE + 7, G.z, B.GOLD);
  p.box(G.x + 1, BASE + 1, G.z - 3, G.x + 2, BASE + 7, G.z + 3, B.DARKSTONE); // nothing past it but rock
  for (const dz of [-2, 2]) p.set(G.x - 1, BASE + 1, G.z + dz, B.LANTERN);
  // the way to the Fourth Floor: an arch like it at the north end of the snow, facing south, rock behind it
  const L = GATE_LAKE;
  p.box(L.x - 3, BASE, L.z, L.x + 3, BASE, L.z + 1, B.DARKSTONE);
  for (const dx of [-3, 3]) { p.box(L.x + dx, BASE + 1, L.z, L.x + dx, BASE + 5, L.z, B.DARKSTONE); p.set(L.x + dx, BASE + 6, L.z, B.GOLD); p.set(L.x + dx, BASE + 1, L.z, B.GOLD); }
  p.box(L.x - 2, BASE + 6, L.z, L.x + 2, BASE + 6, L.z, B.OBSIDIAN);
  p.set(L.x, BASE + 7, L.z, B.GOLD);
  p.box(L.x - 3, BASE + 1, L.z - 2, L.x + 3, BASE + 7, L.z - 1, B.DARKSTONE);
  for (const dx of [-2, 2]) p.set(L.x + dx, BASE + 1, L.z + 1, B.LANTERN);
}

// The Fourth Floor: the cavern, the lake, the arch, and lights along the shore.
function paintLake(p) {
  const L = LAKE;
  for (let z = L.z0; z <= L.z1; z++) for (let x = L.x0; x <= L.x1; x++) {
    // the roof is rough: the rock hangs down in places, more toward the walls, never low over the water
    const edge = Math.min(x - L.x0, L.x1 - x, z - L.z0, L.z1 - z), wet = lakeD(x, z) < 1.15;
    const hang = wet ? 0 : Math.floor(clamp(fbm(x / 5, z / 5, 4471, 2) * 8 - edge * 0.5, 0, 6)) + (hash2(x, z, 4473) < 0.04 && !wet ? 3 : 0);
    p.box(x, BASE + 1, z, x, L.top - hang, z, 0);
    if (lakeD(x, z) < 1) {
      const bed = lakeBed(x, z);
      p.box(x, bed + 1, z, x, BASE - 1, z, B.WATER);
      p.box(x, bed - 1, z, x, bed, z, B.STONE);
      p.set(x, BASE, z, 0);
    } else p.set(x, BASE, z, hash2(x, z, 4475) < 0.12 ? B.GRAVEL : B.STONE);
  }
  // the arch you come out of: black stone and gold in the north wall, the dark in it
  const A = ARCH4;
  for (const dx of [-3, 3]) { p.box(A.x + dx, BASE + 1, A.z, A.x + dx, BASE + 5, A.z, B.DARKSTONE); p.set(A.x + dx, BASE + 6, A.z, B.GOLD); p.set(A.x + dx, BASE + 1, A.z, B.GOLD); }
  p.box(A.x - 2, BASE + 6, A.z, A.x + 2, BASE + 6, A.z, B.OBSIDIAN);
  p.set(A.x, BASE + 7, A.z, B.GOLD);
  p.box(A.x - 2, BASE + 1, A.z - 1, A.x + 2, BASE + 5, A.z - 1, B.DARKSTONE);
  p.box(A.x - 3, BASE, A.z, A.x + 3, BASE, A.z + 2, B.DARKSTONE);
  // posts with lanterns along the shore, and a few crystals in the roof
  for (let i = 0; i < 14; i++) {
    const t = ((i + 0.5) / 14) * Math.PI * 2, x = Math.round(L.cx + Math.sin(t) * (L.rx + 1.6)), z = Math.round(L.cz + Math.cos(t) * (L.rz + 1.6));
    if (inBox(L, x, z, -1) && lakeD(x, z) >= 1.05) { p.set(x, BASE + 1, z, B.DARKSTONE); p.set(x, BASE + 2, z, B.LANTERN); }
  }
  for (const [x, z] of [[108, 76], [120, 80], [110, 120], [121, 114], [106, 98]]) p.set(x, L.top - 2, z, B.CRYSTAL);
  for (const dx of [-2, 2]) p.set(A.x + dx, BASE + 1, A.z + 2, B.LANTERN);
}

// The Ninth Floor: marble and dark wood, carpets, gold, lights in the ceiling; every room furnished for its use.
function room(p, r, wall = B.MARBLE, floor = B.MARBLE) {
  p.box(r.x0 - 1, BASE, r.z0 - 1, r.x1 + 1, r.top + 1, r.z1 + 1, wall);
  p.box(r.x0, BASE + 1, r.z0, r.x1, r.top, r.z1, 0);
  p.box(r.x0, BASE, r.z0, r.x1, BASE, r.z1, floor);
}
function paintNinth(p) {
  const G = GALLERY, T = STATION;
  room(p, G); room(p, T); // the station after the gallery, so the gallery's end wall does not cut it off
  p.box(G.x0, BASE + 1, T.z1, G.x1, G.top, T.z1 + 1, 0); // the station opens onto the gallery
  // the gallery: a carpet down its middle, gold along the walls at shoulder height, lights overhead
  p.box(G.x0 + 2, BASE, G.z0, G.x1 - 2, BASE, G.z1, B.CARPET);
  for (let z = T.z1 + 2; z <= G.z1; z++) { p.set(G.x0 - 1, BASE + 5, z, B.GOLD); p.set(G.x1 + 1, BASE + 5, z, B.GOLD); }
  for (let z = G.z0 + 2; z <= G.z1; z += 6) p.set(GX, G.top, z, B.LANTERN);
  // the members' doors: dark wood framed in gold, a banner over each; the master's wider, at the north end
  for (const z of MEMBER_DOORS) {
    p.box(G.x0 - 1, BASE + 1, z, G.x0 - 1, BASE + 3, z, B.DARK_PLANKS);
    p.set(G.x0 - 1, BASE + 4, z, B.GOLD);
    p.set(G.x0 - 1, BASE + 6, z, (z / 4) % 2 ? B.BANNER_AINZ : B.WOOL_RED);
  }
  p.box(G.x0 - 1, BASE + 1, MASTER_DOOR - 1, G.x0 - 1, BASE + 4, MASTER_DOOR + 1, B.DARK_PLANKS);
  p.box(G.x0 - 1, BASE + 5, MASTER_DOOR - 1, G.x0 - 1, BASE + 5, MASTER_DOOR + 1, B.GOLD);
  p.set(G.x0 - 1, BASE + 6, MASTER_DOOR, B.BANNER_AINZ);
  // the station: the way up in its north wall, the ring for Gates in its floor, benches for the maids on watch
  const A = ARCH9;
  for (const dx of [-3, 3]) { p.box(A.x + dx, BASE + 1, A.z, A.x + dx, BASE + 5, A.z, B.DARKSTONE); p.set(A.x + dx, BASE + 6, A.z, B.GOLD); }
  p.box(A.x - 2, BASE + 6, A.z, A.x + 2, BASE + 6, A.z, B.OBSIDIAN);
  p.box(A.x - 2, BASE + 1, A.z - 1, A.x + 2, BASE + 5, A.z - 1, B.OBSIDIAN);
  p.box(A.x - 2, BASE + 1, A.z, A.x + 2, BASE + 5, A.z, 0);
  const R = RING9;
  for (const [dx, dz] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) p.set(R.x + dx, BASE, R.z + dz, B.GOLD);
  p.set(R.x, BASE, R.z, B.OBSIDIAN);
  for (const x of [T.x0 + 1, T.x1 - 1]) for (const z of [T.z0 + 2, T.z0 + 5]) p.set(x, BASE + 1, z, B.BENCH);
  for (const x of [T.x0 + 4, T.x1 - 4]) p.set(x, T.top, 9, B.LANTERN);
  // the rooms off the east side, each with a doorway three blocks wide from the gallery
  for (const r of Object.values(ROOMS)) room(p, r, B.MARBLE, r === ROOMS.bar ? B.DARK_PLANKS : B.MARBLE);
  for (const r of Object.values(ROOMS)) if (r.door) p.box(G.x1 + 1, BASE + 1, r.door - 1, r.x0 - 1, BASE + 4, r.door + 1, 0);
  for (const r of Object.values(ROOMS)) if (r.door) p.box(G.x1 + 1, BASE, r.door - 1, r.x0 - 1, BASE, r.door + 1, B.CARPET);
  // the dining hall: long tables with chairs down both sides, lights; through to the kitchen at its far end
  const D = ROOMS.dining, K = ROOMS.kitchen;
  for (const x of [167, 172]) for (let z = D.z0 + 3; z <= D.z1 - 3; z++) {
    if (z === D.door) continue;
    p.set(x, BASE + 1, z, B.TABLE); p.set(x - 1, BASE + 1, z, B.CHAIR); p.set(x + 1, BASE + 1, z, B.CHAIR);
  }
  for (let z = D.z0 + 2; z <= D.z1; z += 5) for (const x of [167, 172]) p.set(x, D.top, z, B.LANTERN);
  p.box(D.x1 + 1, BASE + 1, D.door - 1, K.x0 - 1, BASE + 3, D.door + 1, 0);
  // the kitchen: ovens and stoves down the east wall, a long counter, shelves of pots and stores
  for (let z = K.z0; z <= K.z1; z++) p.set(K.x1, BASE + 1, z, z % 3 ? B.KITCHEN : B.SHELF);
  for (let z = K.z0 + 3; z <= K.z1 - 3; z++) if (Math.abs(z - D.door) > 1) p.set(181, BASE + 1, z, B.COUNTER);
  for (const z of [K.z0, K.z1]) for (let x = K.x0 + 1; x <= K.x1 - 1; x += 2) p.set(x, BASE + 1, z, x % 4 ? B.BARREL : B.POTS);
  for (let z = K.z0 + 2; z <= K.z1; z += 6) p.set(183, K.top, z, B.LANTERN);
  // the bar: a counter, stools before it, bottles on the shelves behind, a few tables, low warm lights
  const Br = ROOMS.bar;
  for (let z = Br.z0 + 2; z <= Br.z1 - 3; z++) { p.set(173, BASE + 1, z, B.COUNTER); p.set(171, BASE + 1, z, B.CHAIR); }
  for (let z = Br.z0; z <= Br.z1; z++) p.set(Br.x1, BASE + 1, z, z % 2 ? B.SHELF : B.BARREL);
  for (const [x, z] of [[166, 46], [166, 56]]) { p.set(x, BASE + 1, z, B.TABLE); p.set(x + 1, BASE + 1, z, B.CHAIR); p.set(x, BASE + 1, z + 1, B.CHAIR); }
  for (let z = Br.z0 + 2; z <= Br.z1; z += 4) p.set(172, Br.top, z, B.LANTERN);
  // the great bath: a pool sunk in the marble floor, benches round it, gold at its rim, high lights
  for (let z = POOL.z0; z <= POOL.z1; z++) for (let x = POOL.x0; x <= POOL.x1; x++) {
    const rim = x === POOL.x0 || x === POOL.x1 || z === POOL.z0 || z === POOL.z1;
    if (rim) { p.set(x, BASE, z, B.GOLD); continue; }
    p.set(x, BASE - 2, z, B.MARBLE); p.set(x, BASE - 1, z, B.WATER); p.set(x, BASE, z, B.WATER);
  }
  for (let z = POOL.z0; z <= POOL.z1; z += 4) for (const x of [ROOMS.spa.x0 + 1, ROOMS.spa.x1 - 1]) p.set(x, BASE + 1, z, B.BENCH);
  for (let z = ROOMS.spa.z0 + 3; z <= ROOMS.spa.z1; z += 8) for (const x of [170, 181]) p.set(x, ROOMS.spa.top, z, B.LANTERN);
  // the maids' hall: rows of beds, a long bench and table, and the head maid's desk in the corner
  const M = ROOMS.maids;
  for (const z of [M.z0 + 1, M.z1 - 1]) for (let x = M.x0 + 4; x <= M.x1 - 2; x += 3) p.set(x, BASE + 1, z, B.BED);
  for (let x = 168; x <= 180; x++) { p.set(x, BASE + 1, 108, B.TABLE); if (x % 2) { p.set(x, BASE + 1, 107, B.CHAIR); p.set(x, BASE + 1, 109, B.CHAIR); } }
  p.set(185, BASE + 1, 104, B.DESK); p.set(185, BASE + 1, 105, B.CHAIR); p.set(187, BASE + 1, 104, B.SHELF);
  for (let z = M.z0 + 3; z <= M.z1; z += 6) for (const x of [170, 181]) p.set(x, M.top, z, B.LANTERN);
}
// one of the doors to the guild members' rooms, or the master's, at this block? (game/tomb.js: they stay shut)
export const memberDoorAt = (x, z) => x === GALLERY.x0 - 1 && (MEMBER_DOORS.includes(z) ? 'member' : Math.abs(z - MASTER_DOOR) <= 1 ? 'master' : null);

function paintHall(p) {
  const { x0, z0, x1, z1, top } = HALL;
  p.box(x0 - 1, BASE, z0, x1 + 1, top + 1, z1 + 1, B.MARBLE); // walls, floor and ceiling of marble
  p.box(x0, BASE + 1, z0, x1, top, z1, 0);
  p.box(CARPET.x0, BASE, z0, CARPET.x1, BASE, z1 - 2, B.CARPET);
  for (let z = z0; z <= z1; z++) { p.set(x0 - 1, BASE + 5, z, B.GOLD); p.set(x1 + 1, BASE + 5, z, B.GOLD); p.set(x0, top + 1, z, B.GOLD); p.set(x1, top + 1, z, B.GOLD); }
  // the alcoves: two blocks long, two deep, a statue in each (or one of the Tomb's undead standing in it)
  // (its walls go no further in than the hall's own wall: the hall stays clear)
  for (const z of ALCOVES) for (const [xa, xb, xs, wa, wb] of [[x0 - 3, x0 - 1, x0 - 3, x0 - 4, x0 - 1], [x1 + 1, x1 + 3, x1 + 3, x1 + 1, x1 + 4]]) {
    p.box(wa, BASE, z - 1, wb, BASE + 6, z + 2, B.MARBLE);
    p.box(xa, BASE + 1, z, xb, BASE + 5, z + 1, 0);
    p.box(xa, BASE + 6, z, xb, BASE + 6, z + 1, B.GOLD);
    const kept = SPOTS.knights.concat(SPOTS.liches).some((s) => Math.floor(s.z) === z);
    if (!kept) for (const zz of [z, z + 1]) { p.set(xs, BASE + 1, zz, B.STATUE); p.set(xs, BASE + 2, zz, B.STATUE); p.set(xs, BASE + 3, zz, B.STATUE); }
  }
  for (let z = z0 + 3; z <= z1; z += 6) p.set(96, top, z, B.LANTERN);
  // the gate that brings you up from the Fifth Floor stands at the south end, a ring of gold in the floor
  const g = SPOTS.hallGate;
  for (const [dx, dz] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) p.set(g.x + dx, BASE, g.z + dz, B.GOLD);
  p.set(g.x, BASE, g.z, B.OBSIDIAN);
  // the doors of the Throne Room, taller than a house, gold round them
  for (let y = BASE + 1; y <= top + 1; y++) { p.set(x0 - 1, y, z0, B.GOLD); p.set(x1 + 1, y, z0, B.GOLD); }
}

function paintThrone(p) {
  const T = THRONE;
  p.box(T.x0 - 1, BASE, T.z0 - 1, T.x1 + 1, T.top + 1, T.z1 + 1, B.MARBLE);
  p.box(T.x0, BASE + 1, T.z0, T.x1, T.top, T.z1, 0);
  // the floor: marble, a border of gold inlay, the red carpet from the doors to the throne
  for (let x = T.x0; x <= T.x1; x++) { p.set(x, BASE, T.z0 + 1, B.GOLD); p.set(x, BASE, T.z1 - 1, B.GOLD); }
  for (let z = T.z0 + 1; z <= T.z1 - 1; z++) { p.set(T.x0 + 1, BASE, z, B.GOLD); p.set(T.x1 - 1, BASE, z, B.GOLD); }
  p.box(CARPET.x0, BASE, DAIS.z1 + 1, CARPET.x1, BASE, T.z1 + 1, B.CARPET);
  // the doorway into the hall, and the doors swung back against the wall either side of it
  p.box(HALL.x0, BASE + 1, T.z1 + 1, HALL.x1, HALL.top, T.z1 + 1, 0);
  p.box(CARPET.x0, BASE, T.z1 + 1, CARPET.x1, BASE, T.z1 + 1, B.CARPET);
  for (const [a, b] of [[HALL.x0 - 6, HALL.x0 - 1], [HALL.x1 + 1, HALL.x1 + 6]]) {
    p.box(a, BASE + 1, T.z1, b, HALL.top, T.z1, B.DARK_PLANKS);
    for (const y of [BASE + 2, BASE + 5, HALL.top - 1]) p.box(a, y, T.z1, b, y, T.z1, B.GOLD);
  }
  // the dais and its steps, carpeted up the middle
  p.box(DAIS.x0, BASE + 1, DAIS.z0, DAIS.x1, DAIS.top, DAIS.z1, B.MARBLE);
  for (const [za, zb, ty] of STEPS) p.box(STAIR.x0, BASE + 1, za, STAIR.x1, ty, zb, B.MARBLE);
  for (const [za, zb, ty] of STEPS) p.box(CARPET.x0, ty, za, CARPET.x1, ty, zb, B.CARPET);
  p.box(CARPET.x0, DAIS.top, 15, CARPET.x1, DAIS.top, DAIS.z1, B.CARPET);
  for (let x = DAIS.x0; x <= DAIS.x1; x++) p.set(x, DAIS.top, DAIS.z1, x >= CARPET.x0 && x <= CARPET.x1 ? B.CARPET : B.GOLD);
  // the throne: one great crystal, cut into a seat, glowing
  const A = SPOTS.ainz;
  p.box(A.x - 1, A.y, A.z - 1, A.x + 1, A.y + 3, A.z - 1, B.CRYSTAL);
  p.set(A.x, A.y + 4, A.z - 1, B.CRYSTAL);
  p.set(A.x - 1, A.y, A.z, B.CRYSTAL); p.set(A.x + 1, A.y, A.z, B.CRYSTAL);
  p.set(A.x, A.y, A.z, B.CRYSTAL); // the seat (whoever sits on it sits a block up)
  // the guild's banner behind it, purple and gold, the sign of Ainz Ooal Gown on it
  p.box(A.x - 3, BASE + 7, T.z0, A.x + 3, BASE + 15, T.z0, B.BANNER_AINZ);
  p.box(A.x - 3, BASE + 16, T.z0, A.x + 3, BASE + 16, T.z0, B.GOLD);
  for (const [dx, dy] of [[0, 13], [0, 12], [0, 11], [0, 10], [-1, 12], [1, 12], [-2, 11], [2, 11], [-1, 9], [1, 9]]) p.set(A.x + dx, BASE + dy, T.z0, B.GOLD);
  // the forty banners down the walls: each its member's colours and mark, on a rod of gold
  for (const b of BANNERS) {
    const x = b.x;
    p.set(x, BASE + 14, b.z, B.GOLD);
    p.box(x, BASE + 6, b.z, x, BASE + 13, b.z, b.cloth);
    if (b.kind === 0) p.box(x, BASE + 10, b.z, x, BASE + 11, b.z, b.mark);
    else if (b.kind === 1) p.set(x, BASE + 12, b.z, b.mark);
    else if (b.kind === 2) { p.set(x, BASE + 9, b.z, b.mark); p.set(x, BASE + 12, b.z, b.mark); }
    else p.box(x, BASE + 6, b.z, x, BASE + 7, b.z, b.mark);
  }
  // the pillars, gilt at foot and head, lanterns on the side toward the carpet
  for (const q of PILLARS) {
    p.box(q.x, BASE + 1, q.z, q.x, T.top, q.z, B.MARBLE);
    p.set(q.x, BASE + 1, q.z, B.GOLD); p.set(q.x, T.top, q.z, B.GOLD); p.set(q.x, T.top - 1, q.z, B.GOLD);
    p.set(q.x + (q.x < 96 ? 1 : -1), BASE + 5, q.z, B.LANTERN);
  }
  // three chandeliers of crystal down the middle, on chains of gold, lanterns hanging from them
  for (const z of CHANDELIERS) {
    p.box(96, BASE + 13, z, 96, T.top, z, B.GOLD);
    for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) p.set(96 + dx, BASE + 12, z + dz, B.CRYSTAL);
    for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) { p.set(96 + dx, BASE + 12, z + dz, B.GOLD); p.set(96 + dx, BASE + 11, z + dz, B.LANTERN); }
  }
  // lanterns either side of the throne, and down the walls between the banners
  for (const dx of [-5, 5]) p.set(96 + dx, DAIS.top + 1, 13, B.LANTERN);
  for (const x of [T.x0, T.x1]) for (let z = 15; z <= 53; z += 6) p.set(x, BASE + 4, z, B.LANTERN); // under the banners, off the wall
}

// ------------------------------------------------------------------------------------------ the plan
let PLAN = null;
export function tombPlan() {
  if (PLAN) return PLAN;
  const out = newPlan();
  out.meta.nazarick = {
    arrival: { ...SPOTS.summoned }, arrivalYaw: Math.PI,
    exitNote: 'There is no way out of the Tomb but the one it gives you.',
    landmarks: [
      { id: 'prison', name: 'the Ice Prison', short: 'Ice Prison', x: 24, z: 62 },
      { id: 'glacier', name: 'the Glacier', short: 'The Glacier', x: 34, z: 92 },
      { id: 'gate_up', name: 'the way up', short: 'The way up', x: GATE_UP.x, z: GATE_UP.z },
      { id: 'hall', name: 'the Hall of Statues', short: 'Hall of Statues', x: 96, z: 92 },
      { id: 'throne', name: 'the Throne Room', short: 'Throne Room', x: 96, z: 36 },
      { id: 'gate_lake', name: 'the arch to the Fourth Floor', short: 'Way to the lake', x: GATE_LAKE.x, z: GATE_LAKE.z },
      { id: 'lake', name: 'the Underground Lake', short: 'Underground Lake', x: LAKE.cx, z: LAKE.cz },
    ],
  };
  PLAN = out;
  return out;
}

// ------------------------------------------------------------------------------------------ the map picture
export function tombMapImage() {
  const img = new Uint8ClampedArray(N * N * 4);
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    let c;
    if (fifth(x)) {
      const d = fieldD(x, z);
      if (d >= 1) { const h = cliff(x, z) - BASE; c = [150 - h * 3, 178 - h * 2, 200 - h]; }
      else c = [232, 238, 244];
      if (inBox(PRISON, x, z)) c = [120, 160, 190];
      if (inBox(YARD, x, z)) c = [214, 222, 230];
      if (SPIKES.some((s) => x >= s.x && x < s.x + s.w && z >= s.z && z < s.z + s.w)) c = [150, 196, 226];
      if (Math.abs(x - GATE_UP.x) <= 1 && Math.abs(z - GATE_UP.z) <= 3) c = [40, 36, 50];
      if (Math.abs(z - GATE_LAKE.z) <= 1 && Math.abs(x - GATE_LAKE.x) <= 3) c = [40, 36, 50];
    } else {
      c = [34, 32, 40];
      if (inBox(LAKE, x, z)) c = lakeD(x, z) < 1 ? [26, 52, 92] : [92, 88, 96];
      if (Math.hypot(x - SPOTS.gargantua.x, z - SPOTS.gargantua.z) < 2.5) c = [120, 112, 104];
      if (inBox(HALL, x, z) || inBox(THRONE, x, z) || (x >= HALL.x0 && x <= HALL.x1 && z === THRONE.z1 + 1)) c = [214, 210, 204];
      if (ALCOVES.some((a) => z >= a && z <= a + 1 && ((x >= HALL.x0 - 3 && x < HALL.x0) || (x > HALL.x1 && x <= HALL.x1 + 3)))) c = [190, 186, 180];
      if (x >= CARPET.x0 && x <= CARPET.x1 && z >= DAIS.z0 + 4 && z <= HALL.z1 - 2) c = [140, 34, 44];
      if (inBox(DAIS, x, z) && !(x >= CARPET.x0 && x <= CARPET.x1)) c = [196, 190, 182];
      if (PILLARS.some((q) => q.x === x && q.z === z)) c = [212, 168, 42];
      if (BANNERS.some((b) => b.x === x && b.z === z)) c = [120, 60, 150];
      if (Math.abs(x - 96) <= 1 && z === 13) c = [154, 106, 216];
      if (inBox(GALLERY, x, z) || inBox(STATION, x, z)) c = x >= GALLERY.x0 + 2 && x <= GALLERY.x1 - 2 && z >= GALLERY.z0 ? [140, 34, 44] : [214, 210, 204];
      for (const r of Object.values(ROOMS)) if (inBox(r, x, z)) c = r === ROOMS.bar ? [110, 80, 56] : [204, 200, 194];
      if (inBox(POOL, x, z)) c = [70, 150, 190];
    }
    const i = (z * N + x) * 4;
    img[i] = c[0]; img[i + 1] = c[1]; img[i + 2] = c[2]; img[i + 3] = 255;
  }
  return img;
}
