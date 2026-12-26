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
import { step } from './stairs.js';
import { WORLD, BIOME } from './geo.js';
import { newPlan, Painter } from './structures.js';
import { idx, computeTop, tree, blob, quarters } from './gen.js';
import { fbm, hash2, smoothstep, clamp } from '../core/math.js';
import { DEEP_Z, deepZ, deepColumn, paintDeep, deepRegion, deepColour, libColour, libRegion, DEEP_LANDMARKS } from './deep.js';

const { CS, H } = WORLD;
export const TOMB = { X: 232, Z: 400, base: 24 }; // the deeper floors lie south of z 194 (world/deep.js)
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
// The Fifth Floor's other buildings (Stage 2): the white dome its Guardian lives in, ringed by six crystals where the
// spirits who wait on him live, and the Frozen Prison, a house of two storeys frozen over, its door frozen shut. The
// ways a guest's hosts walk between them (game/floor.js) are kept clear of spikes.
export const DOME5 = { x: 24, z: 88, r: 5.5, h: 6 };
export const CRYSTALS5 = [30, 90, 150, 210, 270, 330].map((a) => ({ x: Math.round(DOME5.x + 9 * Math.cos((a * Math.PI) / 180)), z: Math.round(DOME5.z + 9 * Math.sin((a * Math.PI) / 180)) }));
export const HOUSE5 = { x0: 18, x1: 28, z0: 40, z1: 48 };
const FIFTH_WAYS = [[46, 40, 46, 96], [30, 44, 46, 44], [19, 51, 46, 51], [29, 88, 46, 88], [18, 82, 46, 82], [18, 96, 46, 96], [34, 34, 46, 40]];
const SPIKES = [];
for (let i = 0; i < 70; i++) {
  const x = Math.floor(10 + hash2(i, 1, 811) * 50), z = Math.floor(30 + hash2(i, 2, 811) * 74);
  if (fieldD(x, z) > 0.86) continue;
  if (x >= PRISON.x0 - 3 && x <= YARD.x1 + 3 && z >= PRISON.z0 - 3 && z <= YARD.z1 + 3) continue;
  if (z >= 61 && z <= 71 && x >= 36 && x <= GATE_UP.x + 3) continue; // the path to the arch
  if (Math.hypot(x - 34, z - 96) < 6) continue; // where Cocytus stands
  if (Math.hypot(x - GATE_LAKE.x, z - GATE_LAKE.z - 3) < 7) continue; // before the arch to the lake
  if (Math.hypot(x - 24, z - 88) < 13 || (x >= 14 && x <= 32 && z >= 36 && z <= 53)) continue; // the dome and its crystals; the Frozen Prison
  if (FIFTH_WAYS.some(([a, b, c, d]) => x >= Math.min(a, c) - 2 && x <= Math.max(a, c) + 2 && z >= Math.min(b, d) - 2 && z <= Math.max(b, d) + 2)) continue; // the ways across the snow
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
export const NINTH = { x0: 134, x1: 229, z0: 4, z1: 123 };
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
// The east wing: a passage east from the gallery between the dining hall and the bar, into an arcade with rooms off
// both sides. The Guest Room, the Beauty Parlor and Photo Studio Tabula are rooms the story's reference pages name on
// the Ninth Floor (the Guest Room from the mobile game); the General Store and the Clothier are this game's own. How
// each is built, and who keeps it, is this game's own.
const CORR9 = { x0: 162, x1: 204, z0: 40, z1: 42, top: BASE + 4 };
const ARCADE9 = { x0: 205, x1: 219, z0: 16, z1: 66, top: BASE + 7 };
export const WING9 = {
  store: { x0: 196, x1: 203, z0: 18, z1: 30, top: BASE + 5, door: 24, side: 'W', name: 'the General Store', keeper: { x: 197, z: 24, yaw: Math.PI / 2 } },
  clothier: { x0: 196, x1: 203, z0: 52, z1: 64, top: BASE + 5, door: 58, side: 'W', name: 'the Clothier', keeper: { x: 197, z: 58, yaw: Math.PI / 2 } },
  parlor: { x0: 221, x1: 228, z0: 18, z1: 30, top: BASE + 5, door: 24, side: 'E', name: 'the Beauty Parlor', keeper: { x: 224, z: 21, yaw: -Math.PI / 2 } },
  studio: { x0: 221, x1: 228, z0: 34, z1: 46, top: BASE + 6, door: 40, side: 'E', name: 'Photo Studio Tabula', keeper: { x: 223, z: 36, yaw: -Math.PI / 2 } },
  guest: { x0: 221, x1: 228, z0: 50, z1: 64, top: BASE + 5, door: 57, side: 'E', name: 'the Guest Room', keeper: { x: 223, z: 52, yaw: -Math.PI / 2 }, bed: { x: 227, z: 61 } },
};
export const WING9_DOOR = { x: 163, z: 41 }; // where the passage leaves the gallery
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

// ------------------------------------------------------------------------------------------ the Sixth Floor
// The Jungle (this game's own layout, from what the story says is there): an open floor under the sky Blue Planet
// made for it, whose sun and stars keep the hours of the world outside; a jungle closed in by walls of rock hung
// with green; the Amphitheatre, built like the Colosseum, with golems in its stands for an audience; the Giant Tree,
// where Aura and Mare live; a pool; and Pinison's apple orchard. One path runs east from the Amphitheatre's gate past
// them all, and the floor's people walk it from place to place.
export const SIXTH = { x0: 6, x1: 186, z0: 130, z1: 188 };
export const sixthZ = (z) => z >= SIXTH.z0 - 6 && z < DEEP_Z; // the Sixth Floor's columns (and the rock round it)
const edge6 = (x, z) => Math.min(x - SIXTH.x0, SIXTH.x1 - x, z - SIXTH.z0, SIXTH.z1 - z); // < 0: rock; < 3: the walls
const AMPH = { x: 46, z: 159, rx: 26, rz: 21, qf: 0.56, qp: 0.62, qs: 0.92, top: BASE + 16 };
const amphQ = (x, z) => Math.hypot((x - AMPH.x) / AMPH.rx, (z - AMPH.z) / AMPH.rz);
function amphTop(q) { // the top solid block of the Amphitheatre at this distance out (null: the sand, or outside)
  if (q < AMPH.qf || q >= 1) return null;
  if (q < AMPH.qp) return BASE + 3; // the wall round the sand
  if (q < AMPH.qs) return BASE + 4 + Math.min(7, Math.floor((q - AMPH.qp) / ((AMPH.qs - AMPH.qp) / 8))); // eight tiers
  return AMPH.top; // the outer wall
}
const PATH6 = { z: 159, x0: AMPH.x + AMPH.rx, x1: 178 }; // the path east from the gate (z 158..160)
export const TREE6 = { x: 124, z: 146, r: 6, ri: 4, top: BASE + 30 }; // the Giant Tree: its trunk, and the room in it
export const SIXTH_BENCH = { x: 57, z: 156 }; // a bench on the arena sand, by the east gate
const POND = { cx: 98, cz: 175, rx: 8, rz: 5 };
const pondD = (x, z) => Math.hypot((x - POND.cx) / POND.rx, (z - POND.cz) / POND.rz);
const ORCHARD = { x0: 148, x1: 176, z0: 166, z1: 183 };
const APPLES = [];
for (let x = 150; x <= 174; x += 4) for (let z = 168; z <= 180; z += 4) APPLES.push({ x, z });
// the little paths off the main one: to the Giant Tree's door, down to the pool, into the orchard
const SIDE6 = [{ x: TREE6.x, z0: TREE6.z + TREE6.r, z1: PATH6.z }, { x: POND.cx, z0: PATH6.z, z1: POND.cz - POND.rz - 1 }, { x: 160, z0: PATH6.z, z1: ORCHARD.z0 }];
const onPath6 = (x, z) => (x >= PATH6.x0 && x <= PATH6.x1 && Math.abs(z - PATH6.z) <= 1) || SIDE6.some((s) => Math.abs(x - s.x) <= 1 && z >= s.z0 && z <= s.z1);
const JUNGLE = [];
for (let i = 0; i < 2400 && JUNGLE.length < 380; i++) {
  const x = Math.floor(SIXTH.x0 + 4 + hash2(i, 1, 6061) * (SIXTH.x1 - SIXTH.x0 - 8)), z = Math.floor(SIXTH.z0 + 4 + hash2(i, 2, 6061) * (SIXTH.z1 - SIXTH.z0 - 8));
  if (amphQ(x, z) < 1.22 || Math.hypot(x - TREE6.x, z - TREE6.z) < TREE6.r + 10 || (x >= ORCHARD.x0 - 4 && x <= ORCHARD.x1 + 4 && z >= ORCHARD.z0 - 4 && z <= ORCHARD.z1 + 4) || pondD(x, z) < 1.7) continue;
  if (x >= PATH6.x0 - 5 && Math.abs(z - PATH6.z) <= 5) continue;
  if (SIDE6.some((s) => Math.abs(x - s.x) <= 5 && z >= s.z0 - 2 && z <= s.z1 + 2)) continue;
  if (JUNGLE.some((t) => Math.abs(t.x - x) < 4 && Math.abs(t.z - z) < 4)) continue;
  const r = hash2(i, 3, 6061);
  JUNGLE.push({ x, z, kind: r < 0.25 ? 'bigoak' : r < 0.62 ? 'swamp' : 'oak', r: hash2(i, 4, 6061) });
}
// Where the Sixth Floor's people go (game/sixth.js), as on the Ninth Floor (above): the main way is the path, z 159.
export const SIXTH_PLACES = {
  arena: { name: 'the Amphitheatre', at: { x: 50, z: PATH6.z }, via: [],
    spots: [sp(42, 159, FW, 'work'), sp(37, 159, FE, 'work'), sp(46, 154, FS), sp(46, 164, FN), sp(52, 155, FW), sp(40, 154, FE, 'work'), sp(40, 164, FE, 'work'), sp(34, 156, FE)] },
  tree: { name: 'the Giant Tree', at: { x: TREE6.x, z: TREE6.z + 4 }, via: [{ x: TREE6.x, z: PATH6.z }, { x: TREE6.x, z: TREE6.z + 8 }],
    spots: [sp(121, 147, FS, 'sleep', [[124, 147]]), sp(127, 147, FS, 'sleep', [[124, 147]]), sp(123, 144, FE, 'sit', [[124, 147], [123, 146]]), sp(125, 144, FW, 'sit', [[124, 147], [125, 146]]),
      sp(124, 147, FN), sp(122, 146, FE, null, [[124, 147]]), sp(126, 146, FW, null, [[124, 147]])] },
  tree_out: { name: 'the foot of the Giant Tree', at: { x: TREE6.x, z: 156 }, via: [{ x: TREE6.x, z: PATH6.z }],
    spots: [sp(121, 156, FN), sp(127, 156, FN), sp(124, 157, FN), sp(119, 155, FE, 'sleep'), sp(129, 155, FW, 'sleep')] },
  pond: { name: 'the pool', at: { x: POND.cx, z: 168 }, via: [{ x: POND.cx, z: PATH6.z }],
    spots: [sp(96, 168, FS, 'work'), sp(100, 168, FS, 'work'), sp(98, 167, FS), sp(93, 168, FS), sp(103, 168, FS)] },
  orchard: { name: 'the orchard', at: { x: 160, z: 167 }, via: [{ x: 160, z: PATH6.z }],
    spots: [sp(156, 170, FW, 'work', [[160, 170]]), sp(164, 170, FE, 'work', [[160, 170]]), sp(156, 174, FW, 'work', [[160, 174]]), sp(164, 174, FE, 'work', [[160, 174]]),
      sp(160, 178, FS, 'work'), sp(160, 169, FS), sp(168, 178, FE, 'work', [[160, 178]])] },
  jungle_w: { name: 'the jungle, west of the Giant Tree', at: { x: 86, z: PATH6.z }, via: [],
    spots: [sp(86, 157, FS, 'work'), sp(86, 161, FN, 'work'), sp(89, 157, FS), sp(83, 161, FN), sp(85, 164, FN, 'sleep')] },
  jungle_e: { name: 'the jungle, east of the Giant Tree', at: { x: 146, z: PATH6.z }, via: [],
    spots: [sp(146, 157, FS, 'work'), sp(146, 161, FN, 'work'), sp(143, 161, FN), sp(149, 157, FS), sp(145, 164, FN, 'sleep')] },
};
for (const s of SIXTH_PLACES.tree.spots) if (s.act === 'sleep') s.bed = { x: s.x, z: s.z + 1 }; // the beds against the trunk's south wall

// Where the Fifth Floor's people go while a guest is there (game/floor.js): the main way is x 46, down the snow.
const v5 = (...pts) => pts.map(([x, z]) => ({ x, z }));
export const FIFTH_PLACES = {
  dome: { name: 'the dome', at: { x: 31, z: 88 }, via: v5([46, 88], [32, 88]),
    spots: [sp(31, 87, FW, 'work'), sp(31, 89, FW), sp(25, 88, FW, 'work', [[27, 88]]), sp(26, 86, FW, null, [[27, 88]])] },
  crystals_n: { name: 'the crystals north of the dome', at: { x: 28, z: 82 }, via: v5([46, 82], [29, 82]),
    spots: [sp(26, 80, FW, 'work', [[26, 82]]), sp(31, 84, FE, 'work'), sp(18, 84, FW, 'work', [[18, 82]]), sp(28, 82)] },
  crystals_s: { name: 'the crystals south of the dome', at: { x: 28, z: 96 }, via: v5([46, 96], [29, 96]),
    spots: [sp(26, 97, FW, 'work'), sp(31, 93, FE, 'work', [[31, 96]]), sp(18, 93, FW, 'work', [[18, 96]]), sp(28, 96)] },
  house_e: { name: 'the Frozen Prison', at: { x: 30, z: 44 }, via: v5([46, 44], [31, 44]), spots: [sp(30, 44, FW, 'watch'), sp(30, 41, FW), sp(30, 47, FW)] },
  house_s: { name: 'the door of the Frozen Prison', at: { x: 23, z: 51 }, via: v5([46, 51], [24, 51]), spots: [sp(23, 50, FS, 'watch'), sp(19, 51, FS), sp(27, 51, FS)] },
  porch: { name: 'the porch of the Frozen Prison', at: { x: 26, z: 51 }, via: v5([46, 51], [27, 51]), spots: [sp(26, 50, FS, 'sit'), sp(26, 53, FN)] },
  // where someone from the Fourth Floor comes out of the arch at the north end of the snow, and goes back into it
  arch5: { name: 'the arch to the Fourth Floor', at: { x: 34, z: 32 }, via: v5([46, 40], [34, 34]), spots: [sp(34, 32, FS)] },
  snow: { name: 'the snow', at: { x: 46, z: 72 }, via: [], spots: [sp(46, 70, FN), sp(44, 74, FW), sp(48, 68, FE)] },
};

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
  sixthIn: { x: 55, y: BASE + 1, z: 163, yaw: -Math.PI / 2 }, // on the Amphitheatre's sand, by its east gate, facing in
  sixthGate: { x: 57, y: BASE + 1, z: 165 }, // and the Gate out, behind you
  fifthIn: { x: 46, y: BASE + 1, z: 72, yaw: Math.PI }, // a guest on the Glacier: out of the Gate onto the snow, facing north
  fifthGate: { x: 49, y: BASE + 1, z: 74 },
  lakeGuestGate: { x: 118, y: BASE + 1, z: 74 }, // and by the Underground Lake, beside the arch
  cocytusHome: { x: DOME5.x - 1, y: BASE + 1, z: DOME5.z, yaw: Math.PI / 2 }, // in Snowball Earth, facing its door
};

// The low ground of the Fifth and Sixth Floors (TombGenerator.generate) stays off every way and spot their people walk
// and stand on, and off where a guest comes out and the arches: those are set at the floor's own height.
const KEEP_FLAT = new Set();
const flatAt = (x, z, r = 1) => { for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) KEEP_FLAT.add((Math.floor(x) + dx) * 4096 + Math.floor(z) + dz); };
const flatLine = (a, b) => { const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) * 2)); for (let j = 0; j <= n; j++) flatAt(a.x + ((b.x - a.x) * j) / n + 0.5, a.z + ((b.z - a.z) * j) / n + 0.5); };
for (const [places, start] of [[FIFTH_PLACES, () => SPOTS.fifthIn], [SIXTH_PLACES, (P) => ({ x: P.via[0]?.x ?? P.at.x, z: PATH6.z })]]) {
  for (const P of Object.values(places)) {
    const way = [start(P), ...P.via, P.at];
    for (let k = 1; k < way.length; k++) flatLine(way[k - 1], way[k]);
    for (const s of P.spots) { const pts = [P.at, ...(s.via || []), s]; for (let k = 1; k < pts.length; k++) flatLine(pts[k - 1], pts[k]); if (s.bed) flatAt(s.bed.x, s.bed.z); }
  }
}
for (const s of Object.values(SPOTS)) for (const p of [s].flat()) if (p.x != null && (p.x < 70 || sixthZ(p.z))) flatAt(p.x, p.z, 3);

// ------------------------------------------------------------------------------------------ the land
// The top of the ground in a column outside the rooms: the cliffs of ice round the snowfield, rock elsewhere.
function cliff(x, z) {
  const d = fieldD(x, z);
  return Math.round(BASE + clamp((d - 1) * 34, 0, 18) + fbm(x / 9, z / 9, 4401, 3) * 6 * smoothstep(0.98, 1.15, d));
}
const inBox = (b, x, z, m = 0) => x >= b.x0 - m && x <= b.x1 + m && z >= b.z0 - m && z <= b.z1 + m;
const fifth = (x) => x < 70;
export function tombRegion(x, z) {
  if (deepZ(z)) return deepRegion(x, z);
  const lib = libRegion(x, z);
  if (lib) return lib;
  if (fifth(x) && Math.hypot(x - DOME5.x, z - DOME5.z) < DOME5.r) return 'Nazarick: Snowball Earth, Cocytus\'s dome (Fifth Floor)';
  if (fifth(x) && Math.hypot(x - DOME5.x, z - DOME5.z) < 12) return 'Nazarick: Snowball Earth and its crystals (Fifth Floor)';
  if (fifth(x) && inBox(HOUSE5, Math.floor(x), Math.floor(z), -1)) return 'Nazarick: the Room of Truth, in the Frozen Prison (Fifth Floor)'; // inside its walls
  if (fifth(x) && inBox(HOUSE5, x, z, 4)) return 'Nazarick: the Frozen Prison (Fifth Floor)';
  if (sixthZ(z)) {
    if (amphQ(x, z) < 1.02) return 'Nazarick: the Amphitheatre (Sixth Floor)';
    if (Math.hypot(x - TREE6.x, z - TREE6.z) <= TREE6.r + 1.5) return 'Nazarick: the Giant Tree (Sixth Floor)';
    if (inBox(ORCHARD, x, z)) return 'Nazarick: the Orchard (Sixth Floor)';
    return 'Nazarick: the Jungle (Sixth Floor)';
  }
  if (x >= NINTH.x0 - 2) {
    for (const [k, r] of Object.entries(ROOMS)) if (inBox(r, x, z)) return `Nazarick: the ${{ dining: 'Dining Hall', kitchen: 'Kitchen', bar: 'Bar', spa: 'Great Bath', maids: 'Maids\' Hall' }[k]} (Ninth Floor)`;
    for (const r of Object.values(WING9)) if (inBox(r, x, z)) return `Nazarick: ${r.name[0].toUpperCase() + r.name.slice(1)} (Ninth Floor)`;
    if (inBox(ARCADE9, x, z) || inBox(CORR9, x, z)) return 'Nazarick: the east wing (Ninth Floor)';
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
  heightAt(x, z) { return deepZ(z) ? BASE : sixthZ(z) ? (edge6(x, z) < 0 ? BASE + 20 : wall6(x, z)) : fifth(x) ? (fieldD(x, z) < 1 ? BASE : cliff(x, z)) : BASE; }
  mapImage() { return tombMapImage(); }

  generate(cx, cz) {
    const data = new Uint8Array(CS * CS * H), biome = new Uint8Array(CS * CS), heights = new Int16Array(CS * CS), part = new Uint16Array(CS * CS);
    const x0 = cx * CS, z0 = cz * CS;
    const chunk = { cx, cz, data, biome, heights, part, top: new Int16Array(CS * CS), version: 0 };
    // the low top of the ground (world/gen.js): `lift` metres of the surface's own stuff on the floor at BASE
    const low = (lx, lz, lift, blk) => { const q = lift > 0 && !KEEP_FLAT.has((x0 + lx) * 4096 + z0 + lz) ? quarters(BASE + Math.min(0.99, lift), BASE) : 0; if (q) { data[idx(lx, BASE + 1, lz)] = blk; part[lz * CS + lx] = ((BASE + 1) << 2) | q; } return q ? 1 : 0; };
    for (let lz = 0; lz < CS; lz++) for (let lx = 0; lx < CS; lx++) {
      const x = x0 + lx, z = z0 + lz;
      biome[lz * CS + lx] = sixthZ(z) ? BIOME.FOREST : deepZ(z) ? BIOME.PLAINS : fifth(x) ? BIOME.SNOW : BIOME.PLAINS;
      if (deepZ(z)) {
        heights[lz * CS + lx] = deepColumn(x, z, (y, b) => { data[idx(lx, y, lz)] = b; });
      } else if (sixthZ(z)) {
        // the Sixth Floor: earth and grass open to its sky, undergrowth under the trees, walls of rock round it all
        const e = edge6(x, z), h = e < 0 ? BASE + 20 : wall6(x, z);
        heights[lz * CS + lx] = h;
        for (let y = 0; y <= h; y++) data[idx(lx, y, lz)] = e < 0 ? (y > h - 2 ? B.DARKSTONE : B.STONE) : y < BASE - 3 ? B.STONE : y < h ? (h > BASE ? B.STONE : B.DIRT) : h > BASE ? B.MOSS : B.GRASS;
        if (e >= 0 && h > BASE && hash2(x, z, 6075) < 0.55) data[idx(lx, h + 1, lz)] = B.LEAVES; // green hanging over the top of the walls
        if (e >= 3 && !onPath6(x, z) && amphQ(x, z) >= 1.02 && !inBox(ORCHARD, x, z)) {
          // the jungle floor rises and falls in low mounds, a quarter to three quarters of a metre, away from the paths
          const up = h === BASE ? low(lx, lz, (fbm(x / 9, z / 9, 6081, 2) - 0.47) * 2.4 * smoothstep(3, 6, e) * (onPath6(x - 1, z) || onPath6(x + 1, z) || onPath6(x, z - 1) || onPath6(x, z + 1) ? 0 : 1), B.GRASS) : 0;
          const r = hash2(x, z, 6077);
          if (r < 0.16) data[idx(lx, BASE + 1 + up, lz)] = r < 0.012 ? B.FLOWER_RED : r < 0.022 ? B.FLOWER_YELLOW : r < 0.03 ? B.MUSHROOM : B.TALLGRASS;
        }
      } else if (fifth(x)) {
        // the Glacier: snow over ice over rock, cliffs of ice round it; a frozen pool or two in the snow
        const d = fieldD(x, z), h = d < 1 ? BASE : cliff(x, z);
        heights[lz * CS + lx] = h;
        for (let y = 0; y <= h; y++) data[idx(lx, y, lz)] = y < BASE - 4 ? B.STONE : y === h ? (d >= 1 && h > BASE + 3 && hash2(x, z, 51) < 0.35 ? B.ICE : B.SNOW) : y > BASE - 2 ? B.ICE : B.STONE;
        if (d < 1 && fbm(x / 7, z / 7, 991, 2) > 0.68 && !inBox(YARD, x, z, 2) && !inBox(PRISON, x, z, 2)) data[idx(lx, BASE, lz)] = B.ICE;
        // drifts of snow on the field, a quarter to three quarters of a metre deep, clear of the prison, the house and the dome
        else if (d < 1 && !inBox(YARD, x, z, 3) && !inBox(PRISON, x, z, 3) && !inBox(HOUSE5, x, z, 3) && Math.hypot(x - DOME5.x, z - DOME5.z) > DOME5.r + 12) low(lx, lz, (fbm(x / 6, z / 11, 5521, 2) - 0.5) * 2.6, B.SNOW);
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
    if (sixthZ(z0 + CS) || sixthZ(z0)) paintSixth(p, x0, z0);
    paintDeep(p, x0, z0, CS);
    computeTop(chunk);
    return chunk;
  }
}

// ------------------------------------------------------------------------------------------ painting
// The Fifth Floor's dome, Snowball Earth, where Cocytus lives: white, in layered bands like a wasp's nest turned over,
// ringed by six crystals that house the Frost Virgins; and the Frozen Prison. (What they are is the story's; how this
// game builds them is its own.)
function paintFifthMore(p) {
  if (p.x0 > 48 || p.z1 < 30 || p.z0 > 104) return;
  const D = DOME5;
  for (let z = D.z - 6; z <= D.z + 6; z++) for (let x = D.x - 6; x <= D.x + 6; x++) {
    const d = Math.hypot(x - D.x, z - D.z);
    if (d > D.r) continue;
    const top = BASE + Math.max(1, Math.round(D.h * Math.sqrt(1 - (d / D.r) ** 2))), band = (y) => ((y - BASE) % 2 ? B.SNOW : B.WOOL_WHITE);
    if (d > D.r - 1.3) for (let y = BASE + 1; y <= top; y++) p.set(x, y, z, band(y));
    else { for (let y = BASE + 1; y < top; y++) p.set(x, y, z, 0); p.set(x, top, z, band(top)); p.set(x, BASE, z, B.ICE); }
  }
  p.box(D.x + 4, BASE + 1, D.z - 1, D.x + 6, BASE + 3, D.z + 1, 0); // its door, facing east
  // inside, his weapons on racks and his armour on stands round the wall
  p.set(D.x - 3, BASE + 1, D.z - 2, B.ARMORSTAND); p.set(D.x - 3, BASE + 1, D.z + 2, B.RACK); p.set(D.x - 4, BASE + 1, D.z, B.ARMORSTAND);
  p.set(D.x + 1, BASE + 1, D.z - 3, B.RACK); p.set(D.x + 1, BASE + 1, D.z + 3, B.RACK); p.set(D.x - 1, BASE + 1, D.z - 4, B.RACK); p.set(D.x - 1, BASE + 1, D.z + 4, B.RACK);
  p.set(D.x, BASE + D.h - 1, D.z, B.CRYSTAL);
  for (const c of CRYSTALS5) { p.box(c.x, BASE + 1, c.z, c.x + 1, BASE + 5, c.z + 1, B.ICE); p.box(c.x, BASE + 6, c.z, c.x + 1, BASE + 6, c.z + 1, B.CRYSTAL); p.set(c.x, BASE + 7, c.z, B.CRYSTAL); }
  // the Frozen Prison: a house of two storeys under a pitched roof, ice over its boards, its door frozen shut
  const Hs = HOUSE5;
  p.box(Hs.x0, BASE + 1, Hs.z0, Hs.x1, BASE + 8, Hs.z1, B.PLANKS);
  p.box(Hs.x0 + 1, BASE + 1, Hs.z0 + 1, Hs.x1 - 1, BASE + 8, Hs.z1 - 1, 0);
  p.box(Hs.x0 + 1, BASE + 4, Hs.z0 + 1, Hs.x1 - 1, BASE + 4, Hs.z1 - 1, B.DARK_PLANKS);
  for (let y = BASE + 1; y <= BASE + 8; y++) for (let x = Hs.x0; x <= Hs.x1; x++) for (let z = Hs.z0; z <= Hs.z1; z++) {
    if (x !== Hs.x0 && x !== Hs.x1 && z !== Hs.z0 && z !== Hs.z1) continue;
    if (hash2(x * 13 + y, z, 5051) < 0.45) p.set(x, y, z, B.ICE);
  }
  for (const y of [BASE + 2, BASE + 6]) {
    for (const x of [Hs.x0 + 2, Hs.x0 + 5, Hs.x0 + 8]) { p.set(x, y, Hs.z0, B.GLASS); p.set(x, y, Hs.z1, B.GLASS); }
    for (const z of [Hs.z0 + 2, Hs.z0 + 6]) { p.set(Hs.x0, y, z, B.GLASS); p.set(Hs.x1, y, z, B.GLASS); }
  }
  for (let k = 0; k <= 5; k++) p.box(Hs.x0 - 1, BASE + 9 + k, Hs.z0 - 1 + k, Hs.x1 + 1, BASE + 9 + k, Hs.z1 + 1 - k, k === 5 ? B.SNOW : B.ROOF_SLATE);
  for (let x = Hs.x0 - 1; x <= Hs.x1 + 1; x += 2) { p.set(x, BASE + 8, Hs.z0 - 1, B.ICE); p.set(x, BASE + 8, Hs.z1 + 1, B.ICE); }
  for (const x of [22, 24]) p.box(x, BASE + 1, Hs.z1, x, BASE + 3, Hs.z1, B.DARK_PLANKS);
  p.set(23, BASE + 3, Hs.z1, B.DARK_PLANKS);
  p.box(23, BASE + 1, Hs.z1, 23, BASE + 2, Hs.z1, B.ICE);
  p.set(26, BASE + 1, Hs.z1 + 2, B.CHAIR); // the frost-reader's seat by the door (data/deep_folk.js)
  // inside, on the ground floor, the Room of Truth (game/raid.js): the long table, Neuronist Painkill's chair at its
  // east end, racks of instruments in the corners, and lamps hung from the boards overhead
  p.set(23, BASE + 1, 44, B.TABLE); p.set(24, BASE + 1, 44, B.TABLE);
  p.set(26, BASE + 1, 44, B.CHAIR);
  p.set(Hs.x1 - 1, BASE + 1, Hs.z0 + 1, B.RACK); p.set(Hs.x1 - 1, BASE + 1, Hs.z1 - 1, B.RACK); p.set(Hs.x0 + 3, BASE + 1, Hs.z0 + 1, B.RACK);
  for (const z of [Hs.z0 + 2, Hs.z1 - 2]) p.set(23, BASE + 3, z, B.LANTERN);
}
function paintFifth(p) {
  paintFifthMore(p);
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

// The Sixth Floor's walls: rock rising out of the jungle at the floor's edges, a little ragged along the top.
function wall6(x, z) {
  const e = edge6(x, z);
  return e >= 3 ? BASE : Math.round(BASE + (3 - e) * 5 + fbm(x / 6, z / 6, 6071, 2) * 4);
}
// The Sixth Floor: the jungle's trees, the paths, the Amphitheatre, the Giant Tree and the room in it, the pool and
// the orchard. Only what reaches into this chunk (x0, z0) is painted.
function paintSixth(p, x0, z0) {
  const near = (x, z, m) => x >= x0 - m && x < x0 + CS + m && z >= z0 - m && z < z0 + CS + m;
  for (const t of JUNGLE) if (near(t.x, t.z, 10)) tree(p, t.x, BASE + 1, t.z, t.kind, t.r);
  // the paths: trodden earth, kept clear
  for (let z = SIXTH.z0; z <= SIXTH.z1; z++) for (let x = SIXTH.x0; x <= SIXTH.x1; x++) if (near(x, z, 0) && onPath6(x, z)) { p.set(x, BASE, z, B.PATH); p.set(x, BASE + 1, z, 0); }
  for (let x = PATH6.x0 + 6; x <= PATH6.x1; x += 12) for (const dz of [-2, 2]) if (near(x, PATH6.z + dz, 0)) { p.set(x, BASE + 1, PATH6.z + dz, B.FENCE); p.set(x, BASE + 2, PATH6.z + dz, B.LANTERN); }
  if (near(AMPH.x, AMPH.z, AMPH.rx + 2)) paintAmph(p);
  if (near(TREE6.x, TREE6.z, 18)) paintTree6(p);
  // the pool: clear water over sand, reeds at its edge
  if (near(POND.cx, POND.cz, POND.rx + 2)) for (let z = POND.cz - POND.rz - 2; z <= POND.cz + POND.rz + 2; z++) for (let x = POND.cx - POND.rx - 2; x <= POND.cx + POND.rx + 2; x++) {
    const d = pondD(x, z);
    if (d < 1) { p.set(x, BASE - 2, z, B.SAND); p.set(x, BASE - 1, z, B.WATER); p.set(x, BASE, z, B.WATER); p.set(x, BASE + 1, z, 0); }
    else if (d < 1.2 && !onPath6(x, z) && hash2(x, z, 6079) < 0.5) p.set(x, BASE + 1, z, B.REEDS);
  }
  // the orchard: rows of apple trees inside a fence, a gap in it where the path comes in
  if (near(ORCHARD.x0 + 14, ORCHARD.z0 + 8, 24)) {
    const O = ORCHARD;
    for (let z = O.z0; z <= O.z1; z++) for (let x = O.x0; x <= O.x1; x++) {
      const rim = x === O.x0 || x === O.x1 || z === O.z0 || z === O.z1;
      p.set(x, BASE + 1, z, rim && !(z === O.z0 && Math.abs(x - 160) <= 1) ? B.FENCE : 0);
      if (!rim) p.set(x, BASE, z, hash2(x, z, 6081) < 0.2 ? B.DIRT : B.GRASS);
    }
    for (const [i, a] of APPLES.entries()) appleTree(p, a.x, a.z, i);
  }
}
// An apple tree of Pinison's orchard: a short trunk, a round crown, and red apples wherever the crown shows.
function appleTree(p, x, z, i) {
  for (let y = BASE + 1; y <= BASE + 3; y++) p.set(x, y, z, B.LOG);
  const cy = BASE + 5;
  blob(p, x + 0.5, cy, z + 0.5, 2.1, 1.7, 2.1, B.LEAVES, 6090 + i);
  for (let y = cy - 2; y <= cy + 2; y++) for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
    const X = x + dx, Z = z + dz;
    if (p.get(X, y, Z) !== B.LEAVES || hash2(X * 7 + y, Z, 6091) > 0.2) continue;
    if ([[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]].some(([a, b, c]) => p.get(X + a, y + b, Z + c) === 0)) p.set(X, y, Z, B.APPLES);
  }
}
// The Amphitheatre: a great oval of white stone like the Colosseum, sand on its floor, a wall round the sand, eight
// tiers of seats with golems sitting in them for an audience, the guild's box over the north stands under a gold
// canopy, the guild's banners on the outer wall, and one gate, to the east, where the path begins.
function paintAmph(p) {
  const A = AMPH, x0 = A.x - A.rx - 1, x1 = A.x + A.rx + 1, z0 = A.z - A.rz - 1, z1 = A.z + A.rz + 1;
  const boxQ = A.qp + 5 * (A.qs - A.qp) / 8;
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    const dx = x - A.x, dz = z - A.z, q = amphQ(x, z);
    if (q >= 1) continue;
    for (let y = BASE + 1; y <= A.top + 2; y++) p.set(x, y, z, 0);
    const T = amphTop(q);
    if (T == null) { p.set(x, BASE, z, hash2(x, z, 6083) < 0.05 ? B.GRAVEL : B.SAND); continue; }
    p.set(x, BASE, z, B.STONEBRICK);
    const seat = q >= A.qp && q < A.qs, facade = q >= A.qs;
    for (let y = BASE + 1; y <= T; y++) {
      let b = B.MARBLE;
      if (y === T && seat) b = (T - BASE) % 2 ? B.MARBLE : B.STONEBRICK;
      if (facade) {
        const ang = Math.atan2(dz / A.rz, dx / A.rx), cell = ((ang + Math.PI) / (Math.PI * 2)) * 48, frac = cell - Math.floor(cell);
        const arch = q > 0.965 && frac > 0.22 && frac < 0.78;
        if (arch && ((y >= BASE + 1 && y <= BASE + 4) || (y >= BASE + 7 && y <= BASE + 9))) b = 0;
        if (q > 0.965 && frac < 0.08 && Math.floor(cell) % 4 === 0 && y >= BASE + 11 && y <= BASE + 13) b = B.BANNER_AINZ;
        if (y === T) b = B.GOLD;
      }
      p.set(x, y, z, b);
    }
    // the guild's box over the north stands, under a canopy of gold
    if (seat && dz < 0 && Math.abs(dx) <= 7 && q >= boxQ) {
      p.set(x, T, z, B.CARPET);
      p.set(x, A.top - 1, z, B.GOLD);
      if (Math.abs(dx) === 7) for (let y = T + 1; y <= A.top - 2; y++) p.set(x, y, z, B.MARBLE);
    }
    // the east gate onto the sand
    if (dx > 0 && Math.abs(dz) <= 2) {
      p.set(x, BASE, z, B.STONEBRICK);
      for (let y = BASE + 1; y <= BASE + 4; y++) p.set(x, y, z, 0);
      if (T > BASE + 4) p.set(x, BASE + 5, z, B.MARBLE);
      if (Math.abs(dz) === 2 && seat && dx % 4 === 0) p.set(x, BASE + 3, z, B.LANTERN);
    }
  }
  // the audience: golems in the stands, row upon row, clear of the gate and the guild's box
  for (let k = 1; k <= 7; k++) for (let a = 0; a < 360; a += 5) {
    const q = A.qp + (k + 0.5) * (A.qs - A.qp) / 8, t = (a * Math.PI) / 180;
    const x = Math.round(A.x + Math.cos(t) * q * A.rx), z = Math.round(A.z + Math.sin(t) * q * A.rz), dx = x - A.x, dz = z - A.z;
    if ((dx > 0 && Math.abs(dz) <= 3) || (dz < 0 && Math.abs(dx) <= 8) || hash2(x, z, 6085) < 0.25) continue;
    const T = amphTop(amphQ(x, z));
    if (T == null || T < BASE + 4 || T > BASE + 11) continue;
    p.set(x, T + 1, z, B.STATUE);
  }
  // a rack of training gear, and posts for tethering the beasts, by the wall
  for (const s of [-6, 6]) p.set(A.x - 12, BASE + 1, A.z + s, B.RACK);
  for (const s of [-9, 9]) { p.set(A.x + s, BASE + 1, A.z - 10, B.FENCE); p.set(A.x + s, BASE + 1, A.z + 10, B.FENCE); }
  p.set(SIXTH_BENCH.x, BASE + 1, SIXTH_BENCH.z, B.BENCH);
}
// The Giant Tree: a trunk wider than a house, its roots spread at its foot, its crown far overhead; a door in its
// south side, and inside it the twins' room: two beds, a table and two chairs, a shelf of books, a lantern.
function paintTree6(p) {
  const T = TREE6;
  for (let z = T.z - T.r - 3; z <= T.z + T.r + 3; z++) for (let x = T.x - T.r - 3; x <= T.x + T.r + 3; x++) {
    const d = Math.hypot(x - T.x, z - T.z);
    for (let y = BASE + 1; y <= T.top; y++) {
      const rr = T.r - (y - BASE) * 0.04 + Math.max(0, 1.8 - (y - BASE - 1) * 0.7);
      if (d <= rr) p.set(x, y, z, B.LOG);
    }
    if (d <= T.ri) { p.set(x, BASE, z, B.PLANKS); for (let y = BASE + 1; y <= BASE + 5; y++) p.set(x, y, z, 0); }
  }
  for (let z = T.z + T.ri; z <= T.z + T.r + 3; z++) for (let dx = -1; dx <= 1; dx++) { for (let y = BASE + 1; y <= BASE + 3; y++) p.set(T.x + dx, y, z, 0); p.set(T.x + dx, BASE, z, B.PLANKS); }
  for (const dx of [-2, 2]) p.set(T.x + dx, BASE + 2, T.z + T.r + 2, B.LANTERN);
  for (const s of SIXTH_PLACES.tree.spots) if (s.bed) p.set(s.bed.x, BASE + 1, s.bed.z, B.BED);
  p.set(T.x, BASE + 1, T.z - 2, B.TABLE); p.set(T.x - 1, BASE + 1, T.z - 2, B.CHAIR); p.set(T.x + 1, BASE + 1, T.z - 2, B.CHAIR);
  p.set(T.x - 3, BASE + 1, T.z - 2, B.BOOKSHELF); p.set(T.x - 3, BASE + 2, T.z - 2, B.BOOKSHELF); p.set(T.x, BASE + 1, T.z - 4, B.SHELF);
  p.set(T.x, BASE + 5, T.z, B.LANTERN);
  // boughs, and the crown
  for (let k = 0; k < 7; k++) {
    const a = k * 0.9 + 0.3, L = 9 + (k % 3) * 2;
    for (let i = 0; i <= L; i++) p.set(Math.round(T.x + Math.cos(a) * (T.r - 1 + i)), T.top - 5 + Math.floor(i / 3), Math.round(T.z + Math.sin(a) * (T.r - 1 + i)), B.LOG);
  }
  blob(p, T.x + 0.5, T.top + 3, T.z + 0.5, 17, 6, 17, B.LEAVES, 6087);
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
  if (p.x1 >= CORR9.x0 - 1) paintWing9(p);
}
// The east wing: the passage from the gallery, the arcade, and the rooms off it, each furnished for its use.
function paintWing9(p) {
  const Cr = CORR9, Ar = ARCADE9, W = WING9;
  for (const r of Object.values(W)) room(p, r);
  room(p, Ar);
  p.box(Cr.x0, BASE, Cr.z0 - 1, Cr.x1, Cr.top + 1, Cr.z1 + 1, B.MARBLE);
  p.box(Cr.x0, BASE + 1, Cr.z0, Cr.x1, Cr.top, Cr.z1, 0);
  p.box(Cr.x0, BASE, Cr.z0, Cr.x1, BASE, Cr.z1, B.CARPET);
  for (let x = Cr.x0 + 4; x <= Cr.x1; x += 8) p.set(x, Cr.top, 41, B.LANTERN);
  for (let x = Cr.x0 + 2; x <= Cr.x1; x++) { p.set(x, BASE + 4, Cr.z0 - 1, B.GOLD); p.set(x, BASE + 4, Cr.z1 + 1, B.GOLD); }
  // the arcade: a carpet down the middle, benches along the walls between the doors, lights overhead
  p.box(211, BASE, Ar.z0, 213, BASE, Ar.z1, B.CARPET);
  for (let z = Ar.z0 + 2; z <= Ar.z1; z += 6) for (const x of [208, 216]) p.set(x, Ar.top, z, B.LANTERN);
  for (const [x, z] of [[205, 34], [205, 48], [219, 32], [219, 48], [219, 66]]) p.set(x, BASE + 1, z, B.BENCH);
  for (const r of Object.values(W)) {
    const xa = r.side === 'W' ? r.x1 + 1 : Ar.x1 + 1, xb = r.side === 'W' ? Ar.x0 - 1 : r.x0 - 1;
    p.box(xa, BASE + 1, r.door - 1, xb, BASE + 4, r.door + 1, 0);
    p.box(xa, BASE, r.door - 1, xb, BASE, r.door + 1, B.CARPET);
    p.set(xa, BASE + 5, r.door, B.GOLD);
  }
  // the General Store: a counter across the room, shelves of stock behind it, barrels and crates by the walls
  const St = W.store;
  for (let z = St.z0 + 2; z <= St.z1 - 2; z++) if (Math.abs(z - St.door) > 0) p.set(199, BASE + 1, z, B.COUNTER);
  for (let z = St.z0; z <= St.z1; z++) p.set(St.x0, BASE + 1, z, z % 3 ? B.SHELF : B.BARREL);
  for (const z of [St.z0, St.z1]) for (let x = 200; x <= St.x1; x += 2) p.set(x, BASE + 1, z, B.BARREL);
  // the Clothier: the counter, garments on stands down the walls, a long mirror
  const Cl = W.clothier;
  for (let z = Cl.z0 + 2; z <= Cl.z1 - 2; z++) if (Math.abs(z - Cl.door) > 0) p.set(199, BASE + 1, z, B.COUNTER);
  for (let z = Cl.z0; z <= Cl.z1; z += 2) p.set(Cl.x0, BASE + 1, z, B.ARMORSTAND);
  for (let x = 200; x <= Cl.x1; x += 2) { p.set(x, BASE + 1, Cl.z0, B.ARMORSTAND); p.set(x, BASE + 1, Cl.z1, B.ARMORSTAND); }
  p.box(Cl.x0, BASE + 2, Cl.z0 + 3, Cl.x0, BASE + 3, Cl.z0 + 4, B.GLASS);
  // the Beauty Parlor: chairs before mirrors down the far wall, a basin, a table of combs and bottles
  const Pa = W.parlor;
  for (const z of [20, 23, 26, 29]) { p.set(Pa.x1, BASE + 1, z, B.CHAIR); p.set(Pa.x1, BASE + 2, z, B.GLASS); p.set(Pa.x1, BASE + 3, z, B.GLASS); }
  p.set(222, BASE + 1, Pa.z1, B.TABLE); p.set(223, BASE + 1, Pa.z1, B.POTS); p.set(Pa.x0, BASE + 1, Pa.z0, B.SHELF);
  // Photo Studio Tabula: a backdrop of white cloth on the far wall, a stool before it, lamps on stands either side
  const Sd = W.studio;
  p.box(Sd.x1, BASE + 1, Sd.z0 + 2, Sd.x1, BASE + 5, Sd.z1 - 2, B.WOOL_WHITE);
  p.box(Sd.x1 - 2, BASE, Sd.z0 + 3, Sd.x1, BASE, Sd.z1 - 3, B.WOOL_WHITE);
  p.set(Sd.x1 - 1, BASE + 1, Sd.door, B.CHAIR);
  for (const z of [Sd.z0 + 2, Sd.z1 - 2]) { p.set(Sd.x1 - 3, BASE + 1, z, B.FENCE); p.set(Sd.x1 - 3, BASE + 2, z, B.LANTERN); }
  p.set(Sd.x0, BASE + 1, Sd.z1, B.SHELF); p.set(Sd.x0 + 1, BASE + 1, Sd.z1, B.TABLE);
  // the Guest Room: a bed under a canopy, a wardrobe, a writing desk, a rug, lamps
  const Gr = W.guest;
  p.box(Gr.x0 + 1, BASE, Gr.z0 + 3, Gr.x1 - 1, BASE, Gr.z1 - 1, B.WOOL_RED);
  p.set(Gr.bed.x, BASE + 1, Gr.bed.z, B.BED); p.set(Gr.bed.x, BASE + 1, Gr.bed.z + 1, B.BED);
  for (const [x, z] of [[Gr.x1, Gr.z1 - 3], [Gr.x1, Gr.z1]]) p.box(x, BASE + 1, z, x, BASE + 3, z, B.DARK_PLANKS);
  p.box(Gr.x1, BASE + 4, Gr.z1 - 3, Gr.x1, BASE + 4, Gr.z1, B.WOOL_RED);
  p.set(Gr.x0 + 2, BASE + 1, Gr.z1, B.SHELF); p.set(Gr.x0 + 3, BASE + 1, Gr.z1, B.SHELF);
  p.set(Gr.x1, BASE + 1, Gr.z0 + 1, B.DESK); p.set(Gr.x1 - 1, BASE + 1, Gr.z0 + 1, B.CHAIR);
  for (const z of [Gr.z0 + 3, Gr.z1 - 3]) p.set(224, Gr.top, z, B.LANTERN);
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
  const upTo = (z, ty) => { for (let x = STAIR.x0; x <= STAIR.x1; x++) step(p, x, ty, z, 0, -1, x >= CARPET.x0 && x <= CARPET.x1 ? B.CARPET : B.MARBLE); }; // four small treads up to each (world/stairs.js)
  for (const [, zb, ty] of STEPS) upTo(zb, ty);
  p.box(CARPET.x0, DAIS.top, 15, CARPET.x1, DAIS.top, DAIS.z1, B.CARPET);
  for (let x = DAIS.x0; x <= DAIS.x1; x++) p.set(x, DAIS.top, DAIS.z1, x >= CARPET.x0 && x <= CARPET.x1 ? B.CARPET : B.GOLD);
  upTo(DAIS.z1, DAIS.top);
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
      { id: 'amph', name: 'the Amphitheatre', short: 'Amphitheatre', x: AMPH.x, z: AMPH.z },
      { id: 'tree6', name: 'the Giant Tree', short: 'Giant Tree', x: TREE6.x, z: TREE6.z },
      { id: 'pool6', name: 'the pool', short: 'Pool', x: POND.cx, z: POND.cz },
      { id: 'orchard', name: 'the orchard', short: 'Orchard', x: 162, z: 175 },
      { id: 'dome5', name: 'Snowball Earth, Cocytus\'s dome', short: 'Snowball Earth', x: DOME5.x, z: DOME5.z },
      { id: 'wing9', name: 'the Ninth Floor\'s east wing', short: 'East wing', x: 212, z: 41 },
      { id: 'guest9', name: 'the Guest Room', short: 'Guest Room', x: 225, z: 57 },
      { id: 'house5', name: 'the Frozen Prison', short: 'Frozen Prison', x: 23, z: 44 },
      ...DEEP_LANDMARKS,
    ],
  };
  PLAN = out;
  return out;
}

// ------------------------------------------------------------------------------------------ the map picture
export function tombMapImage() {
  const img = new Uint8ClampedArray(N * TOMB.Z * 4);
  for (let z = 0; z < TOMB.Z; z++) for (let x = 0; x < N; x++) {
    let c;
    if (deepZ(z)) c = deepColour(x, z) || [34, 32, 40];
    else if (sixthZ(z)) {
      const e = edge6(x, z);
      c = e < 0 ? [34, 32, 40] : e < 3 ? [92, 96, 80] : [64, 112, 52];
      if (e >= 3 && JUNGLE.some((t) => Math.abs(t.x - x) <= 2 && Math.abs(t.z - z) <= 2)) c = [38, 82, 40];
      if (e >= 3 && onPath6(x, z)) c = [166, 140, 96];
      const q = amphQ(x, z);
      if (q < 1) c = q < AMPH.qf ? [222, 204, 160] : [204, 200, 194];
      if (q < 1 && q >= AMPH.qf && x > AMPH.x && Math.abs(z - AMPH.z) <= 2) c = [166, 140, 96];
      if (Math.hypot(x - TREE6.x, z - TREE6.z) <= TREE6.r) c = [104, 72, 44];
      if (pondD(x, z) < 1) c = [70, 140, 180];
      if (inBox(ORCHARD, x, z)) c = APPLES.some((a) => Math.abs(a.x - x) <= 1 && Math.abs(a.z - z) <= 1) ? [70, 120, 50] : [96, 140, 70];
    } else if (fifth(x)) {
      const d = fieldD(x, z);
      if (d >= 1) { const h = cliff(x, z) - BASE; c = [150 - h * 3, 178 - h * 2, 200 - h]; }
      else c = [232, 238, 244];
      if (inBox(PRISON, x, z)) c = [120, 160, 190];
      if (inBox(YARD, x, z)) c = [214, 222, 230];
      if (SPIKES.some((s) => x >= s.x && x < s.x + s.w && z >= s.z && z < s.z + s.w)) c = [150, 196, 226];
      if (Math.abs(x - GATE_UP.x) <= 1 && Math.abs(z - GATE_UP.z) <= 3) c = [40, 36, 50];
      if (Math.abs(z - GATE_LAKE.z) <= 1 && Math.abs(x - GATE_LAKE.x) <= 3) c = [40, 36, 50];
      if (Math.hypot(x - DOME5.x, z - DOME5.z) <= DOME5.r) c = [246, 246, 250];
      if (CRYSTALS5.some((q) => x >= q.x && x <= q.x + 1 && z >= q.z && z <= q.z + 1)) c = [170, 150, 230];
      if (inBox(HOUSE5, x, z)) c = [110, 96, 80];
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
      if (inBox(CORR9, x, z) || inBox(ARCADE9, x, z)) c = (z >= CORR9.z0 && z <= CORR9.z1) || (x >= 211 && x <= 213) ? [140, 34, 44] : [214, 210, 204];
      for (const r of Object.values(WING9)) if (inBox(r, x, z)) c = [196, 190, 182];
      if (inBox(POOL, x, z)) c = [70, 150, 190];
      c = libColour(x, z) || c;
    }
    const i = (z * N + x) * 4;
    img[i] = c[0]; img[i + 1] = c[1]; img[i + 2] = c[2]; img[i + 3] = 255;
  }
  return img;
}
