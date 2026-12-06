// The rest of the Great Tomb of Nazarick (Stage 2 of the Nazarick expansion): the floors world/tomb.js does not
// build, laid out south of the Sixth Floor on the same map, and the Great Library cut into the rock beside the
// Tenth Floor's Hall of Statues. Every layout here is this game's own architecture, built from what the story and
// its reference pages say each floor holds (README, "The rest of the Tomb"):
//
//  - the First, Second and Third Floors: the catacombs every intruder meets first, Shalltear's floors. Galleries of
//    the dead walled with bones, crypts, an ossuary, a chapel; on the Second Floor, the Great Hall and the Black
//    Capsule (a sealed room whose floor crawls); stairs down from each to the next, and from the Third to the Fourth.
//  - the Seventh Floor: a cavern of black rock crossed by rivers of lava, and the temple at its far end where its
//    Guardian keeps his residence; the way down to the Eighth is through the back of the temple.
//  - the Eighth Floor: a wilderness under an open sky, a single great living tree in the middle of it, and a
//    sanctuary of cherry trees in one corner.
//  - the Treasury: reached only by the Ring of Ainz Ooal Gown. Halls heaped with gold, and a black door that opens
//    to a spoken verse; beyond it the Hall of Arms where its Area Guardian keeps his post, and the Mausoleum, its
//    alcoves holding the thirty-seven Avatara and the pedestals made for the guild's World Items.
//  - the old passages: between the catacombs' galleries, mazes of narrow passages with traps in their floors.
//  - Ashurbanipal, the Great Library of the Tenth Floor: shelves, reading tables, and two golems at its door.
//
// The floors are joined by stairs that end in arches of black stone: walking into the dark in one takes you to the
// next floor (game/tomb.js), as the arches of the Fifth Floor already do.
import { B } from '../data/blocks.js';
import { blob } from './gen.js';
import { fbm, hash2 } from '../core/math.js';

const BASE = 24; // world/tomb.js TOMB.base (tests/deep_floors.test.mjs holds the two together)
export const DEEP_Z = 194; // the map's columns from here south belong to the floors in this file
const FE = Math.PI / 2, FW = -Math.PI / 2, FN = Math.PI, FS = 0;
const sp = (x, z, yaw, act, via) => ({ x, z, ...(yaw != null ? { yaw } : {}), ...(act ? { act } : {}), ...(via ? { via: via.map(([a, b]) => ({ x: a, z: b })) } : {}) });
const v = (...pts) => pts.map(([x, z]) => ({ x, z }));
const inBox = (b, x, z, m = 0) => x >= b.x0 - m && x <= b.x1 + m && z >= b.z0 - m && z <= b.z1 + m;
const R = (x0, z0, x1, z1, top, name, kind) => ({ x0, z0, x1, z1, top: BASE + top, name, kind });

export const ZONES = {
  f1: { x0: 4, x1: 60, z0: 196, z1: 268, floor: 'First Floor' },
  f2: { x0: 66, x1: 124, z0: 196, z1: 268, floor: 'Second Floor' },
  f3: { x0: 130, x1: 188, z0: 196, z1: 268, floor: 'Third Floor' },
  f7: { x0: 4, x1: 92, z0: 276, z1: 346, floor: 'Seventh Floor' },
  f8: { x0: 98, x1: 160, z0: 276, z1: 346, floor: 'Eighth Floor' },
  treasury: { x0: 166, x1: 188, z0: 276, z1: 397, floor: 'Treasury' },
};

// ------------------------------------------------------------------------------------------ the catacombs
// Each of the three floors: a hall at the north end (the stair down from the floor above comes into it), a spine
// running south from it, three galleries across the spine with a room at each end, and the hall of the stair down
// at the south end. The Second Floor's west side is the Great Hall instead, and its east side the Black Capsule.
const gal = (s, zc, x0, x1) => R(x0, zc - 1, x1, zc + 1, 4, 'the burial galleries', 'gallery');
const spine = (s) => R(s - 1, 211, s + 1, 255, 5, 'the catacombs', 'spine');
export const CATACOMBS = {
  f1: { s: 32, up: 32, down: 32, rooms: [
    R(22, 200, 42, 210, 7, 'the Stair Hall', 'hall'), spine(32), gal(32, 218, 17, 47), gal(32, 232, 17, 47), gal(32, 246, 17, 47),
    R(6, 212, 16, 224, 5, 'the Old Crypt', 'crypt'), R(48, 212, 58, 224, 5, 'the Guardroom', 'guard'),
    R(6, 226, 16, 238, 6, 'the Ossuary', 'ossuary'), R(48, 226, 58, 238, 7, 'the Chapel of the Dead', 'chapel'),
    R(6, 240, 16, 252, 5, 'the Hall of Coffins', 'coffins'), R(48, 240, 58, 252, 5, 'the South Watch', 'post'),
    R(24, 256, 40, 266, 7, 'the Stair Down', 'stair')] },
  f2: { s: 95, up: 95, down: 95, rooms: [
    R(84, 200, 106, 210, 7, 'the Upper Landing', 'hall'), spine(95),
    R(68, 212, 90, 244, 9, 'the Great Hall', 'greathall'), R(91, 227, 93, 229, 5, 'the Great Hall\'s door', 'door'),
    R(97, 217, 105, 219, 4, 'the burial galleries', 'gallery'), R(106, 211, 121, 225, 6, 'the Brides\' Chamber', 'brides'),
    R(97, 237, 100, 239, 4, 'the Black Capsule\'s door', 'door'), R(102, 230, 120, 246, 5, 'the Black Capsule', 'capsule'),
    R(68, 249, 122, 251, 4, 'the burial galleries', 'gallery'), R(84, 256, 106, 266, 7, 'the Stair Down', 'stair')] },
  f3: { s: 159, up: 159, down: 159, rooms: [
    R(148, 200, 170, 210, 7, 'the Upper Landing', 'hall'), spine(159), gal(159, 218, 147, 171), gal(159, 232, 147, 171), gal(159, 246, 147, 171),
    R(134, 212, 146, 224, 5, 'the Guardroom', 'guard'), R(172, 212, 186, 224, 5, 'the Sealed Vaults', 'crypt'),
    R(132, 226, 146, 240, 7, 'the Bone Pit', 'bonepit'), R(172, 226, 186, 240, 8, 'the Pillared Hall', 'pillared'),
    R(134, 242, 146, 252, 5, 'the Charnel House', 'charnel'), R(172, 242, 186, 252, 5, 'the East Crypts', 'coffins'),
    R(148, 256, 170, 266, 7, 'the Stair Down', 'stair')] },
};
const CAPSULE_BARS = { x: 101, z0: 237, z1: 239 }; // you can look into the Black Capsule through these, not go in

// ------------------------------------------------------------------------------------------ the old passages
// Mazes of narrow passages in the rock between the catacombs' galleries (on the First and Third Floors), and either
// side of the Second Floor's stair down: this game's own layout. Each is a grid of cells two blocks square with a
// wall of one block between them (a pitch of 3), so nx cells span 3*nx+1 blocks from its outer wall at x0 (and z0).
// Its ways out: [i, j, side, len], a cell on its edge and the side it opens through, len blocks of wall and rock to
// cut through to the gallery, the spine or the stair hall beyond. The passages are not on the household's ways, and
// the traps in them (TRAPS) are for whoever goes in.
const MZ = (floor, x0, z0, nx, nz, doors) => ({ floor, x0, z0, nx, nz, doors, x1: x0 + 3 * nx, z1: z0 + 3 * nz });
export const MAZES = [
  MZ('f1', 18, 220, 4, 3, [[0, 0, 'N', 1], [3, 1, 'E', 1], [2, 2, 'S', 2]]),
  MZ('f1', 34, 220, 4, 3, [[3, 0, 'N', 1], [0, 1, 'W', 1], [1, 2, 'S', 2]]),
  MZ('f1', 18, 234, 4, 3, [[1, 0, 'N', 1], [3, 2, 'E', 1], [0, 2, 'S', 2]]),
  MZ('f1', 34, 234, 4, 3, [[2, 0, 'N', 1], [0, 2, 'W', 1], [3, 2, 'S', 2]]),
  MZ('f2', 68, 252, 5, 5, [[1, 0, 'N', 1], [4, 4, 'E', 1]]),
  MZ('f2', 107, 252, 5, 5, [[3, 0, 'N', 1], [0, 4, 'W', 1]]),
  MZ('f3', 147, 220, 3, 3, [[0, 0, 'N', 1], [2, 1, 'E', 2], [1, 2, 'S', 2]]),
  MZ('f3', 162, 220, 3, 3, [[2, 0, 'N', 1], [0, 1, 'W', 2], [1, 2, 'S', 2]]),
  MZ('f3', 147, 234, 3, 3, [[1, 0, 'N', 1], [2, 2, 'E', 2], [0, 2, 'S', 2]]),
  MZ('f3', 162, 234, 3, 3, [[1, 0, 'N', 1], [0, 2, 'W', 2], [2, 2, 'S', 2]]),
];
// the block a cell's passage starts at (its north-west corner)
export const cellAt = (m, i, j) => ({ x: m.x0 + 1 + 3 * i, z: m.z0 + 1 + 3 * j });
// Each maze's walls, cut by a walk that wanders from its first cell and backs up when it is boxed in (so every cell
// can be reached), then one more wall knocked through to make a loop. E: the walls on the east of cell "i,j" that
// are open; S: those on its south.
function mazeOf(m, k) {
  const seen = new Set(['0,0']), E = new Set(), S = new Set(), stack = [[0, 0]];
  let n = 0;
  while (stack.length) {
    const [i, j] = stack[stack.length - 1];
    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i + a, j + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < m.nx && b < m.nz && !seen.has(a + ',' + b));
    if (!nb.length) { stack.pop(); continue; }
    const [a, b] = nb[Math.floor(hash2(k * 97 + n++, i * 7 + j, 4243) * nb.length)];
    if (a !== i) E.add(`${Math.min(a, i)},${j}`); else S.add(`${i},${Math.min(b, j)}`);
    seen.add(a + ',' + b); stack.push([a, b]);
  }
  for (let t = 0; t < 20; t++) { // the loop: a wall not yet open
    const i = Math.floor(hash2(k, t, 4247) * (m.nx - 1)), j = Math.floor(hash2(t, k, 4249) * m.nz);
    if (!E.has(`${i},${j}`)) { E.add(`${i},${j}`); break; }
  }
  return { E, S };
}
const MAZE_WALLS = MAZES.map((m, k) => mazeOf(m, k));
// Whether a block of a maze is passage (true), wall (false), or not in it (null).
export function mazeOpen(x, z) {
  for (const [k, m] of MAZES.entries()) {
    if (x < m.x0 || x > m.x1 || z < m.z0 || z > m.z1) continue;
    const dx = x - m.x0, dz = z - m.z0, i = Math.floor((dx - 1) / 3), j = Math.floor((dz - 1) / 3), wx = dx % 3 === 0, wz = dz % 3 === 0, W = MAZE_WALLS[k];
    if (wx && wz) return false;
    if (wx) return i >= 0 && i < m.nx - 1 && W.E.has(`${i},${j}`);
    if (wz) return j >= 0 && j < m.nz - 1 && W.S.has(`${i},${j}`);
    return true;
  }
  return null;
}
// the blocks a maze's way out cuts through its outer wall (and the rock beyond)
function mazeDoorBlocks(m, [i, j, side, len]) {
  const c = cellAt(m, i, j), out = [];
  for (let s = 0; s < len; s++) for (let w = 0; w < 2; w++) {
    if (side === 'N') out.push([c.x + w, m.z0 - s]);
    if (side === 'S') out.push([c.x + w, m.z1 + s]);
    if (side === 'W') out.push([m.x0 - s, c.z + w]);
    if (side === 'E') out.push([m.x1 + s, c.z + w]);
  }
  return out;
}
// The traps: two in each maze, in cells that are not a way out; each fills its cell's floor. blade: blades from the
// walls; pit: the floor gives way into the dark of a teleport, and you come down in a maze on another floor; alarm:
// bells in the walls, and the floor's watch comes running.
export const TRAPS = [];
for (const [k, m] of MAZES.entries()) {
  const doorCells = new Set(m.doors.map(([i, j]) => i + ',' + j)), cells = [];
  for (let j = 0; j < m.nz; j++) for (let i = 0; i < m.nx; i++) if (!doorCells.has(i + ',' + j)) cells.push([i, j]);
  const picks = [];
  for (let t = 0; picks.length < 2 && t < 40; t++) { const c = cells[Math.floor(hash2(k, t, 4251) * cells.length)]; if (!picks.includes(c)) picks.push(c); }
  for (const [t, [i, j]] of picks.entries()) {
    const kind = ['blade', 'pit', 'alarm'][(k * 2 + t) % 3], c = cellAt(m, i, j);
    TRAPS.push({ id: `trap${TRAPS.length}`, floor: m.floor, maze: k, x: c.x, z: c.z, kind });
  }
}
// where each pit lets you down: the first cell of a maze on another floor
for (const [n, tp] of TRAPS.entries()) {
  if (tp.kind !== 'pit') continue;
  const others = MAZES.map((m, k) => k).filter((k) => MAZES[k].floor !== tp.floor), k = others[Math.floor(hash2(n, 3, 4253) * others.length)], c = cellAt(MAZES[k], 1, 1);
  tp.to = { floor: MAZES[k].floor, x: c.x, z: c.z };
}
export const trapAt = (floor, x, z) => TRAPS.find((t) => t.floor === floor && x >= t.x && x <= t.x + 1 && z >= t.z && z <= t.z + 1) || null;
// the way out of each maze nearest a point: where the floor's watch walks a guest who set off an alarm
export function mazeExit(k) { const m = MAZES[k], [i, j, side, len] = m.doors[0], c = cellAt(m, i, j); return side === 'N' ? { x: c.x, z: m.z0 - len - 1 } : side === 'S' ? { x: c.x, z: m.z1 + len + 1 } : side === 'W' ? { x: m.x0 - len - 1, z: c.z } : { x: m.x1 + len + 1, z: c.z }; }

// ------------------------------------------------------------------------------------------ the Seventh Floor
const CAVE7 = { x0: 6, x1: 90, z0: 278, z1: 344, top: BASE + 22 };
const LANDING7 = { x0: 38, x1: 54, z0: 280, z1: 288 };
const WAY7 = { x0: 45, x1: 47, z0: 289, z1: 321 }; // the road from the landing to the temple, over the bridge
export const TEMPLE7 = { x0: 22, x1: 70, z0: 314, z1: 344, roof: BASE + 13 };
const CELLA7 = { x0: 30, x1: 62, z0: 322, z1: 343 }; // its walls; inside x 31..61, z 323..342
const zrA = (x) => 300 + Math.round(3 * Math.sin(x / 7)); // the river of lava across the cavern
const xrB = (z) => 82 + Math.round(2 * Math.sin(z / 6)); // and the one that runs into it from the south
export const lava7 = (x, z) => inBox(CAVE7, x, z) && (Math.abs(z - zrA(x)) <= 2 || (z >= 300 && Math.abs(x - xrB(z)) <= 2));
const bridge7 = (x, z) => x >= WAY7.x0 && x <= WAY7.x1 && Math.abs(z - zrA(x)) <= 2;
const BRAZIERS7 = [[25, 326], [25, 334], [25, 342], [67, 326], [67, 334], [67, 342], [34, 326], [58, 326], [34, 336], [58, 336]];
const SPIRES7 = [];
for (let i = 0; i < 400 && SPIRES7.length < 16; i++) {
  const x = Math.floor(CAVE7.x0 + 3 + hash2(i, 1, 7071) * (CAVE7.x1 - CAVE7.x0 - 6)), z = Math.floor(CAVE7.z0 + 3 + hash2(i, 2, 7071) * (CAVE7.z1 - CAVE7.z0 - 6));
  const r = hash2(i, 3, 7071) < 0.4 ? 2 : 1;
  if (x >= 36 && x <= 56 && z <= 322) continue; // the landing and the road
  if (inBox(TEMPLE7, x, z, 4)) continue;
  let wet = false;
  for (let dz = -r - 2; dz <= r + 2 && !wet; dz++) for (let dx = -r - 2; dx <= r + 2; dx++) if (lava7(x + dx, z + dz)) { wet = true; break; }
  if (wet || SPIRES7.some((s) => Math.hypot(s.x - x, s.z - z) < 9)) continue;
  SPIRES7.push({ x, z, r });
}

// ------------------------------------------------------------------------------------------ the Eighth Floor
export const OPEN8 = { x0: 100, x1: 158, z0: 278, z1: 344 }; // the wilderness, open to its sky
export const TREE8 = { x: 128, z: 312, r: 3 };
export const SANCT8 = { x0: 138, x1: 156, z0: 280, z1: 298 };
const SHRINE8 = { x0: 144, x1: 150, z0: 282, z1: 286 };
const BLOSSOMS8 = [[141, 285], [140, 292], [153, 284], [153, 291], [152, 297], [141, 297]];
const ROAD8 = (x, z) => (z >= 280 && z <= 282 && x >= 102 && x <= 140) || (x >= 127 && x <= 129 && z >= 282 && z <= TREE8.z - 5);
const DEAD8 = [];
for (let i = 0; i < 600 && DEAD8.length < 34; i++) {
  const x = Math.floor(OPEN8.x0 + 3 + hash2(i, 1, 8081) * (OPEN8.x1 - OPEN8.x0 - 6)), z = Math.floor(OPEN8.z0 + 3 + hash2(i, 2, 8081) * (OPEN8.z1 - OPEN8.z0 - 6));
  if (Math.hypot(x - TREE8.x, z - TREE8.z) < 16 || inBox(SANCT8, x, z, 3) || (x < 112 && z < 292)) continue;
  if (ROAD8(x, z) || ROAD8(x + 2, z) || ROAD8(x - 2, z) || ROAD8(x, z + 2) || ROAD8(x, z - 2)) continue;
  if (DEAD8.some((t) => Math.hypot(t.x - x, t.z - z) < 6)) continue;
  DEAD8.push({ x, z, kind: hash2(i, 3, 8081) < 0.3 ? 'rock' : 'dead', h: 3 + Math.floor(hash2(i, 4, 8081) * 4) });
}

// ------------------------------------------------------------------------------------------ the Treasury
const TREAS = {
  entry: R(168, 278, 186, 288, 6, 'the Treasury\'s anteroom', 'entry'), hall: R(168, 289, 186, 320, 10, 'the Treasury', 'gold'),
  // beyond the black door (z 321): the Hall of Arms, and through it the Mausoleum
  arms: R(168, 322, 186, 331, 8, 'the Hall of Arms', 'arms'), maus: R(172, 333, 182, 394, 10, 'the Mausoleum', 'maus'),
};
export const TREASURY_DOOR = { x0: 174, x1: 180, z: 321, top: BASE + 7 }; // the black stone that opens to the verse
const MAUS_DOOR = { x0: 175, x1: 179, z: 332 }; // the way from the Hall of Arms into the Mausoleum
// The Avatara's alcoves: nineteen down the Mausoleum's west wall and eighteen down its east, thirty-seven in all
// (one for each of the members who quit the game: forty-one, less the four who were still members at the end, as
// the story's reference pages count them; that the Mausoleum holds exactly one for each of those is this game's
// inference); each two blocks long and two deep, the golem at the back of it.
export const AVATARA = [];
for (let k = 0; k < 19; k++) AVATARA.push({ x: 169, z: 336 + 3 * k, side: 'W' });
for (let k = 0; k < 18; k++) AVATARA.push({ x: 185, z: 336 + 3 * k, side: 'E' });
// the pedestals made for the guild's World Items, in two rows either side of the way down the middle
export const PEDESTALS = [];
for (let k = 0; k < 5; k++) for (const x of [174, 180]) PEDESTALS.push({ x, z: 340 + 12 * k });
export const MOUNDS = [[171, 294, 3], [183, 296, 3.5], [171, 305, 3.5], [184, 308, 3], [171, 316, 3], [183, 317, 3]];
const coinH = (x, z) => { let h = 0; for (const [mx, mz, r] of MOUNDS) h = Math.max(h, Math.round(5 * (1 - Math.hypot(x - mx, z - mz) / r))); return x >= 175 && x <= 179 ? 0 : h; };

// ------------------------------------------------------------------------------------------ the Great Library (Tenth Floor)
export const LIB = { x0: 72, x1: 89, z0: 84, z1: 120, top: BASE + 9 };
const LIBWAY = { x0: 90, x1: 93, z0: 101, z1: 103, top: BASE + 5 }; // the passage from the Hall of Statues to its door
const SHELF_ROWS = [86, 89, 92, 95, 98, 106, 109, 112, 115, 118];
const LIB_DESKS = [[74, 99, 100], [77, 99, 100], [84, 105, 104], [87, 105, 104]]; // [x, desk z, chair z]

// ------------------------------------------------------------------------------------------ the columns
// A column of the map in these floors: rock (cut into rooms below), or in the Eighth Floor's wilderness, earth
// under an open sky. Returns the top block's height.
export const deepZ = (z) => z >= DEEP_Z;
export const open8 = (x, z) => inBox(OPEN8, x, z);
const wall8 = (x, z) => Math.round(BASE + 14 + fbm(x / 6, z / 6, 8071, 2) * 8);
export function deepColumn(x, z, set) {
  if (open8(x, z)) {
    for (let y = 0; y <= BASE; y++) set(y, y < BASE - 3 ? B.STONE : y < BASE ? B.DIRT : ground8(x, z));
    return BASE;
  }
  const top = inBox(ZONES.f8, x, z) ? wall8(x, z) : BASE + 30;
  for (let y = 0; y <= top; y++) set(y, y > top - 2 ? B.DARKSTONE : B.STONE);
  return top;
}
function ground8(x, z) {
  if (ROAD8(x, z)) return B.GRAVEL;
  if (inBox(SANCT8, x, z)) return B.GRASS;
  const n = fbm(x / 9, z / 9, 8077, 3);
  return n > 0.62 ? B.ASH : n > 0.5 ? B.GRAVEL : n < 0.3 ? B.MUD : B.DIRT;
}
export const deepHeight = (x, z) => (open8(x, z) ? BASE : BASE);

// ------------------------------------------------------------------------------------------ painting
// Everything that reaches into this chunk (x0, z0, CS wide).
export function paintDeep(p, x0, z0, CS) {
  const near = (b, m = 2) => b.x1 >= x0 - m && b.x0 <= x0 + CS - 1 + m && b.z1 >= z0 - m && b.z0 <= z0 + CS - 1 + m;
  for (const [id, F] of Object.entries(CATACOMBS)) if (near(ZONES[id], 4)) catacomb(p, id, F);
  if (near(ZONES.f7, 4)) paintF7(p, near);
  if (near(ZONES.f8, 12)) paintF8(p, near);
  if (near(ZONES.treasury, 2)) paintTreasury(p);
  if (near(LIB, 6)) paintLibrary(p);
}
function carve(p, r, floor = B.STONEBRICK) {
  p.box(r.x0, BASE + 1, r.z0, r.x1, r.top, r.z1, 0);
  p.box(r.x0, BASE, r.z0, r.x1, BASE, r.z1, floor);
}
// an arch of black stone in a wall, the dark standing in it; dir: which way the wall's back lies (-1 north, +1 south)
function arch(p, x, zw, dir) {
  for (const dx of [-3, 3]) p.box(x + dx, BASE + 1, zw, x + dx, BASE + 5, zw, B.DARKSTONE);
  p.box(x - 3, BASE + 6, zw, x + 3, BASE + 6, zw, B.DARKSTONE);
  p.box(x - 2, BASE + 1, zw + dir, x + 2, BASE + 5, zw + dir, B.OBSIDIAN);
  p.box(x - 2, BASE + 1, zw, x + 2, BASE + 5, zw, 0);
  p.box(x - 2, BASE, zw, x + 2, BASE, zw, B.STONEBRICK);
}
function catacomb(p, id, F) {
  const s = F.s;
  for (const r of F.rooms) carve(p, r, r.kind === 'capsule' ? B.SWARM : r.kind === 'bonepit' ? B.ASH : r.kind === 'greathall' ? B.MARBLE : B.STONEBRICK);
  for (const [k, m] of MAZES.entries()) if (m.floor === id) paintMaze(p, m, k);
  for (const r of F.rooms) dress(p, r, s);
  const hall = F.rooms[0], stair = F.rooms[F.rooms.length - 1];
  // the arch at the head of each floor: on the First Floor it is the foot of the stair up to the surface, to the
  // mausoleum's door on the grassland; on the others, the stair up to the floor above
  arch(p, F.up, hall.z0 - 1, -1);
  arch(p, F.down, stair.z1 + 1, 1);
}
// A maze of the old passages: built walls of stone brick with the dead in them here and there, two-block passages
// three high, a lamp in a few of them, and its ways out cut through to the galleries.
function paintMaze(p, m, k) {
  if (m.x1 < p.x0 - 3 || m.x0 > p.x1 + 3 || m.z1 < p.z0 - 3 || m.z0 > p.z1 + 3) return;
  for (let z = m.z0; z <= m.z1; z++) for (let x = m.x0; x <= m.x1; x++) {
    const o = mazeOpen(x, z);
    if (o) { p.set(x, BASE, z, B.STONEBRICK); for (let y = BASE + 1; y <= BASE + 3; y++) p.set(x, y, z, 0); p.set(x, BASE + 4, z, B.STONE); continue; }
    for (let y = BASE + 1; y <= BASE + 3; y++) p.set(x, y, z, y === BASE + 2 && hash2(x, z, 4255) < 0.18 ? B.BONE : B.STONEBRICK);
  }
  const cut = new Set();
  for (const d of m.doors) for (const [x, z] of mazeDoorBlocks(m, d)) { cut.add(x + ',' + z); p.set(x, BASE, z, B.STONEBRICK); for (let y = BASE + 1; y <= BASE + 3; y++) p.set(x, y, z, 0); }
  // a lamp on the wall of about every third cell
  for (let j = 0; j < m.nz; j++) for (let i = 0; i < m.nx; i++) {
    if (hash2(k * 11 + i, j, 4257) > 0.34) continue;
    const c = cellAt(m, i, j);
    if (!mazeOpen(c.x - 1, c.z) && !cut.has(`${c.x - 1},${c.z}`)) p.set(c.x - 1, BASE + 2, c.z, B.LANTERN);
  }
}
// Each kind of room, furnished. (Who stands where is in the places below; the furniture keeps clear of them.)
function dress(p, r, s) {
  const { x0, x1, z0, z1, top } = r, cx = (x0 + x1) >> 1, cz = (z0 + z1) >> 1;
  const light = (step) => { for (let z = z0 + 2; z <= z1 - 1; z += step) for (let x = x0 + 2; x <= x1 - 1; x += step) p.set(x, top, z, B.LANTERN); };
  switch (r.kind) {
    case 'spine':
      for (let z = z0 + 3; z <= z1; z += 7) { p.set(x0 - 1, BASE + 3, z, B.LANTERN); p.set(x1 + 1, BASE + 3, z + 3, B.LANTERN); }
      break;
    case 'gallery': // the dead walled into both sides, skulls at chest height, a lamp now and then
      for (let x = x0; x <= x1; x++) {
        if (Math.abs(x - s) <= 2) continue;
        for (const zw of [z0 - 1, z1 + 1]) {
          if (p.get(x, BASE + 2, zw) === 0) continue; // a room's open side
          p.set(x, BASE + 1, zw, B.STONEBRICK); p.set(x, BASE + 3, zw, B.STONEBRICK);
          p.set(x, BASE + 2, zw, x % 6 === 3 ? B.LANTERN : x % 2 ? B.STONEBRICK : B.BONE);
        }
      }
      break;
    case 'hall': case 'stair':
      light(6);
      for (let z = z0 + 1; z <= z1 - 1; z += 3) for (const x of [x0, x1]) p.box(x, BASE + 1, z, x, top, z, B.DARKSTONE); // pillars down the side walls, the ends kept clear for the stairs
      break;
    case 'crypt': // stone coffins in rows along both walls, the middle kept clear
      light(5);
      for (let x = x0 + 1; x <= x1 - 2; x += 3) for (const z of [z0 + 1, z1 - 1]) { p.set(x, BASE + 1, z, B.DARKSTONE); p.set(x + 1, BASE + 1, z, B.DARKSTONE); }
      break;
    case 'guard': // weapons on racks, armour on stands, a table nobody sits at
      light(5);
      for (let z = z0 + 1; z <= z1 - 1; z += 2) { const x = x0 > s ? x1 : x0; p.set(x, BASE + 1, z, z % 4 === 1 ? B.ARMORSTAND : B.RACK); }
      p.set(cx, BASE + 1, z0 + 1, B.TABLE); p.set(cx + 1, BASE + 1, z0 + 1, B.TABLE);
      break;
    case 'ossuary': // walls of bone, and a heap of it in the middle
      light(5);
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        const rim = x === x0 || x === x1 || z === z0 || z === z1;
        if (!rim || (Math.abs(z - cz) <= 1 && (x === x1 || x === x0) && (x > s ? x === x0 : x === x1))) continue;
        p.box(x, BASE + 1, z, x, BASE + 4, z, (x + z) % 3 ? B.BONE : B.TOMBSTONE);
      }
      blob(p, x0 < s ? x0 + 3.5 : x1 - 3.5, BASE + 0.5, cz + 0.5, 2.2, 1.6, 2.2, B.BONE, 101 + x0);
      break;
    case 'chapel': { // an altar at the far end, candles either side, benches facing it, an aisle down the middle
      light(5);
      const far = x0 > s ? x1 : x0, dir = x0 > s ? 1 : -1;
      p.set(far, BASE + 1, cz, B.ALTAR); p.set(far, BASE + 1, cz - 1, B.LANTERN); p.set(far, BASE + 1, cz + 1, B.LANTERN);
      for (const x of [far - dir * 4, far - dir * 6]) for (const z of [z0 + 2, z0 + 3, z0 + 4, z1 - 4, z1 - 3, z1 - 2]) p.set(x, BASE + 1, z, B.BENCH);
      break;
    }
    case 'coffins': // wooden coffins in rows
      light(5);
      for (let x = x0 + 1; x <= x1 - 1; x += 2) for (const z of [z0 + 1, z1 - 2]) { p.set(x, BASE + 1, z, B.DARK_PLANKS); p.set(x, BASE + 1, z + 1, B.DARK_PLANKS); }
      break;
    case 'post':
      light(5);
      for (const [x, z] of [[x0 + 1, z0 + 1], [x1 - 1, z0 + 1], [x0 + 1, z1 - 1], [x1 - 1, z1 - 1]]) p.set(x, BASE + 1, z, B.ARMORSTAND);
      break;
    case 'bonepit': // ash underfoot, and the bones of a great many heaped at the far end
      light(6);
      for (let z = z0 + 1; z <= z1 - 1; z += 4) blob(p, x0 + 3, BASE + 0.5, z + 0.5, 2.6, 2, 2.2, B.BONE, 300 + z);
      break;
    case 'pillared':
      light(6);
      for (const x of [175, 179, 183]) for (const z of [228, 237]) p.box(x, BASE + 1, z, x, top, z, B.DARKSTONE);
      break;
    case 'charnel':
      light(5);
      for (const x of [x0 + 2, x0 + 5]) { p.set(x, BASE + 1, z0 + 1, B.TABLE); p.set(x, BASE + 1, z1 - 1, B.TABLE); }
      p.box(x0, BASE + 1, z0 + 3, x0, BASE + 2, z1 - 3, B.BONE);
      break;
    case 'greathall': greatHall(p, r); break;
    case 'brides': // three beds along the north wall, a dressing table in the corner, a rug
      light(5);
      for (const x of [109, 113, 117]) { p.set(x, BASE + 1, 212, B.BED); p.set(x - 1, BASE + 1, 212, B.LANTERN); }
      p.set(120, BASE + 1, 222, B.TABLE); p.set(119, BASE + 1, 222, B.CHAIR);
      p.box(108, BASE, 216, 118, BASE, 220, B.WOOL_RED);
      break;
    case 'capsule': { // the Black Capsule: walls, floor and roof crawling; bars across its door
      p.box(x0 - 1, BASE, z0 - 1, x1 + 1, top + 1, z1 + 1, B.SWARM);
      p.box(x0, BASE + 1, z0, x1, top, z1, 0);
      p.set(cx, top, cz, B.LANTERN);
      const C = CAPSULE_BARS;
      p.box(C.x, BASE + 1, C.z0, C.x, BASE + 4, C.z1, B.CELL_BARS);
      break;
    }
    default: break;
  }
}
// The Second Floor's Great Hall: a red carpet up the middle to a high seat under a hanging of red, rows of pillars,
// candles on stands, and pale figures standing along the walls.
function greatHall(p, r) {
  const { x0, x1, z0, z1, top } = r;
  p.box(78, BASE, z0, 80, BASE, z1, B.CARPET);
  for (const x of [72, 86]) for (const z of [215, 221, 235, 241]) { p.box(x, BASE + 1, z, x, top, z, B.DARKSTONE); p.set(x, top, z, B.GOLD); }
  for (let z = z0 + 2; z <= z1 - 2; z += 3) for (const x of [x0, x1]) {
    if (x === x1 && z >= 226 && z <= 230) continue; // the door
    p.set(x, BASE + 1, z, B.STATUE); p.set(x, BASE + 2, z, B.STATUE);
  }
  for (let z = z0 + 4; z <= z1 - 2; z += 8) for (const x of [75, 83]) { p.set(x, BASE + 1, z, B.FENCE); p.set(x, BASE + 2, z, B.LANTERN); }
  p.set(79, BASE + 1, z0 + 1, B.CHAIR);
  p.box(77, BASE + 2, z0 - 1, 81, BASE + 7, z0 - 1, B.WOOL_RED);
  p.set(79, BASE + 8, z0 - 1, B.GOLD);
  p.set(74, BASE + 1, z0 + 1, B.DARK_PLANKS); p.set(74, BASE + 1, z0 + 2, B.DARK_PLANKS); // a coffin of black wood
  for (let x = x0 + 3; x <= x1 - 3; x += 6) for (let z = z0 + 6; z <= z1 - 4; z += 10) p.set(x, top, z, B.LANTERN);
}

function paintF7(p, near) {
  const C = CAVE7;
  p.box(C.x0, BASE + 1, C.z0, C.x1, C.top, C.z1, 0);
  p.cols(C.x0, C.z0, C.x1, C.z1, (x, z) => {
    if (lava7(x, z) && !bridge7(x, z)) { p.set(x, BASE, z, B.LAVA); p.set(x, BASE - 1, z, B.LAVA); return; }
    const h = hash2(x, z, 7073);
    p.set(x, BASE, z, h < 0.3 ? B.ASH : h < 0.45 ? B.CHARRED : B.DARKSTONE);
    // a low wall of black stone along the banks, but not across the road
    const wet = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => lava7(x + a, z + b) && !bridge7(x + a, z + b));
    if (wet && !bridge7(x, z) && !(x >= WAY7.x0 && x <= WAY7.x1)) p.set(x, BASE + 1, z, B.OBSIDIAN);
  });
  // the bridge: the road over the lava, walled on both sides
  p.cols(WAY7.x0 - 1, 290, WAY7.x1 + 1, 312, (x, z) => {
    if (bridge7(x, z)) p.set(x, BASE, z, B.STONEBRICK);
    else if ((x === WAY7.x0 - 1 || x === WAY7.x1 + 1) && Math.abs(z - zrA(x)) <= 2) p.set(x, BASE + 1, z, B.OBSIDIAN);
  });
  // the landing, and the road to the temple
  p.box(LANDING7.x0, BASE, LANDING7.z0, LANDING7.x1, BASE, LANDING7.z1, B.STONEBRICK);
  p.cols(WAY7.x0, WAY7.z0, WAY7.x1, WAY7.z1, (x, z) => { if (!bridge7(x, z)) p.set(x, BASE, z, B.STONEBRICK); });
  for (const [x, z] of [[LANDING7.x0, LANDING7.z0], [LANDING7.x1, LANDING7.z0], [LANDING7.x0, LANDING7.z1], [LANDING7.x1, LANDING7.z1]]) { p.set(x, BASE + 1, z, B.DARKSTONE); p.set(x, BASE + 2, z, B.CAMPFIRE); }
  // the rock: spires from floor to roof
  for (const s of SPIRES7) if (near({ x0: s.x - 3, x1: s.x + 3, z0: s.z - 3, z1: s.z + 3 }, 0)) {
    for (let dz = -s.r; dz <= s.r; dz++) for (let dx = -s.r; dx <= s.r; dx++) if (dx * dx + dz * dz <= s.r * s.r + 1) p.box(s.x + dx, BASE + 1, s.z + dz, s.x + dx, C.top, s.z + dz, B.DARKSTONE);
  }
  if (near(TEMPLE7, 2)) temple7(p);
}
// The temple: a hall of red stone under a black roof, columns round it, braziers burning, and inside, behind a
// red carpet, the desk and shelves of the floor's Guardian, and the arch that leads down to the Eighth Floor.
function temple7(p) {
  const T = TEMPLE7, Cl = CELLA7;
  p.box(T.x0, BASE, T.z0, T.x1, BASE, T.z1, B.BLOODSTONE);
  p.box(T.x0, T.roof, T.z0, T.x1, T.roof, T.z1, B.DARKSTONE);
  for (const x of [26, 32, 38, 54, 60, 66]) { p.box(x, BASE + 1, T.z0 + 2, x, T.roof - 1, T.z0 + 2, B.BLOODSTONE); p.set(x, T.roof - 1, T.z0 + 2, B.GOLD); }
  for (const x of [T.x0 + 2, T.x1 - 2]) for (let z = T.z0 + 2; z <= T.z1 - 2; z += 6) { p.box(x, BASE + 1, z, x, T.roof - 1, z, B.BLOODSTONE); p.set(x, T.roof - 1, z, B.GOLD); }
  // the cella: its walls, the door in its front, the carpet, the braziers, the Guardian's corner
  p.box(Cl.x0, BASE + 1, Cl.z0, Cl.x1, T.roof - 1, Cl.z1, B.BLOODSTONE);
  p.box(Cl.x0 + 1, BASE + 1, Cl.z0 + 1, Cl.x1 - 1, T.roof - 1, Cl.z1 - 1, 0);
  p.box(44, BASE + 1, Cl.z0, 48, BASE + 5, Cl.z0, 0);
  p.box(45, BASE, Cl.z0, 47, BASE, Cl.z1 - 1, B.CARPET);
  for (const [x, z] of BRAZIERS7) { p.set(x, BASE + 1, z, B.DARKSTONE); p.set(x, BASE + 2, z, B.CAMPFIRE); }
  p.set(37, BASE + 1, 338, B.DESK); p.set(38, BASE + 1, 338, B.CHAIR);
  p.set(55, BASE + 1, 338, B.DESK); p.set(54, BASE + 1, 338, B.CHAIR); // the Magister's (data/deep_folk.js)
  for (let z = 330; z <= 341; z++) for (const x of [Cl.x0 + 1, Cl.x1 - 1]) p.box(x, BASE + 1, z, x, BASE + 4, z, B.BOOKSHELF);
  for (let x = 33; x <= 41; x += 4) for (const z of [326, 336]) p.set(x, T.roof - 2, z, B.LANTERN);
  arch(p, 46, Cl.z1, 1);
}

function paintF8(p, near) {
  // the wilderness: dead trees and broken rock across bare earth
  for (const t of DEAD8) {
    if (!near({ x0: t.x - 3, x1: t.x + 3, z0: t.z - 3, z1: t.z + 3 }, 0)) continue;
    if (t.kind === 'rock') { blob(p, t.x + 0.5, BASE + 1, t.z + 0.5, 1.6, t.h / 2, 1.4, B.STONE, 8090 + t.x); continue; }
    p.box(t.x, BASE + 1, t.z, t.x, BASE + t.h, t.z, B.DEAD_WOOD);
    const d = (t.x + t.z) % 2 ? 1 : -1;
    p.set(t.x + d, BASE + t.h - 1, t.z, B.DEAD_WOOD); p.set(t.x + d * 2, BASE + t.h, t.z, B.DEAD_WOOD);
    p.set(t.x, BASE + t.h - 2, t.z - d, B.DEAD_WOOD);
  }
  // in the middle, one great living tree
  if (near({ x0: TREE8.x - 14, x1: TREE8.x + 14, z0: TREE8.z - 14, z1: TREE8.z + 14 }, 0)) {
    const T = TREE8;
    for (let dz = -T.r; dz <= T.r; dz++) for (let dx = -T.r; dx <= T.r; dx++) if (dx * dx + dz * dz <= T.r * T.r + 1) p.box(T.x + dx, BASE + 1, T.z + dz, T.x + dx, BASE + 22, T.z + dz, B.LOG);
    for (const [dx, dz] of [[4, 0], [-4, 0], [0, 4], [0, -4], [5, 1], [-5, -1], [1, -5], [-1, 5]]) p.set(T.x + dx, BASE + 1, T.z + dz, B.LOG);
    blob(p, T.x + 0.5, BASE + 23, T.z + 0.5, 10, 6, 10, B.LEAVES, 8083);
    for (const [dx, dz] of [[6, 0], [-6, 0], [0, 6], [0, -6]]) p.box(T.x + Math.sign(dx) * 3, BASE + 18, T.z + Math.sign(dz) * 3, T.x + dx, BASE + 19, T.z + dz, B.LOG);
  }
  // in the north-east corner, the sanctuary: cherry trees in blossom, a little shrine, a gate of red posts
  if (near(SANCT8, 4)) {
    const S = SANCT8;
    for (const [x, z] of BLOSSOMS8) { p.box(x, BASE + 1, z, x, BASE + 3, z, B.LOG); blob(p, x + 0.5, BASE + 4.5, z + 0.5, 2.4, 1.8, 2.4, B.BLOSSOM, 8085 + x + z); }
    p.cols(S.x0, S.z0, S.x1, S.z1, (x, z) => { if (hash2(x, z, 8087) < 0.05 && p.get(x, BASE + 1, z) === 0) p.set(x, BASE + 1, z, B.FLOWER_RED); });
    const H = SHRINE8;
    p.box(H.x0, BASE + 1, H.z0, H.x1, BASE + 4, H.z1, B.DARK_PLANKS);
    p.box(H.x0 + 1, BASE + 1, H.z0 + 1, H.x1 - 1, BASE + 3, H.z1 - 1, 0);
    p.box(146, BASE + 1, H.z1, 148, BASE + 3, H.z1, 0);
    p.box(H.x0 - 1, BASE + 5, H.z0 - 1, H.x1 + 1, BASE + 5, H.z1 + 1, B.ROOF_RED);
    p.box(H.x0 + 1, BASE + 6, H.z0, H.x1 - 1, BASE + 6, H.z1, B.ROOF_RED);
    p.set(147, BASE + 1, H.z0 + 1, B.ALTAR);
    for (const x of [144, 150]) p.box(x, BASE + 1, 292, x, BASE + 5, 292, B.WOOL_RED);
    p.box(143, BASE + 6, 292, 151, BASE + 6, 292, B.WOOL_RED);
    p.box(146, BASE, 287, 148, BASE, S.z1, B.STONEBRICK);
  }
  // the arch in the north wall: the way back up to the Seventh Floor
  if (near({ x0: 100, x1: 108, z0: 275, z1: 279 }, 0)) arch(p, 104, OPEN8.z0 - 1, -1);
}

function paintTreasury(p) {
  const { entry: E, hall: Hh } = TREAS;
  carve(p, E, B.MARBLE); carve(p, Hh, B.MARBLE);
  for (let x = E.x0 + 2; x <= E.x1 - 2; x += 4) p.set(x, E.top, (E.z0 + E.z1) >> 1, B.LANTERN);
  // gold, in heaps taller than a man, either side of a way kept clear down the middle
  p.cols(Hh.x0, Hh.z0, Hh.x1, Hh.z1, (x, z) => { const h = coinH(x, z); if (h > 0) p.box(x, BASE + 1, z, x, BASE + h, z, B.COINS); });
  p.box(176, BASE, Hh.z0, 178, BASE, Hh.z1, B.CARPET);
  for (let z = Hh.z0 + 2; z <= Hh.z1 - 2; z += 4) { p.set(175, BASE + 1, z, (z >> 2) % 2 ? B.ARMORSTAND : B.RACK); p.set(179, BASE + 1, z, (z >> 2) % 2 ? B.CHEST : B.ARMORSTAND); }
  for (let z = Hh.z0 + 3; z <= Hh.z1; z += 6) for (const x of [172, 182]) p.set(x, Hh.top, z, B.LANTERN);
  // the door at the end: black, framed in gold, shut (game/floor.js opens it to the verse, for the visit)
  const zd = Hh.z1 + 1, Dr = TREASURY_DOOR;
  p.box(173, BASE + 1, zd, 181, BASE + 8, zd, B.GOLD);
  p.box(Dr.x0, BASE + 1, zd, Dr.x1, Dr.top, zd, B.OBSIDIAN);
  // the Hall of Arms: the guild's arms and armour on racks and stands down both walls, a long table and chairs, a
  // couch, and lamps overhead
  const A = TREAS.arms, M = TREAS.maus;
  carve(p, A, B.MARBLE);
  p.box(176, BASE, A.z0, 178, BASE, A.z1, B.CARPET);
  for (let z = A.z0 + 1; z <= A.z1 - 1; z++) for (const x of [A.x0, A.x1]) p.set(x, BASE + 1, z, z % 2 ? B.RACK : B.ARMORSTAND);
  for (let x = 171; x <= 173; x++) { p.set(x, BASE + 1, 326, B.TABLE); p.set(x, BASE + 1, 325, B.CHAIR); p.set(x, BASE + 1, 327, B.CHAIR); }
  for (let x = 181; x <= 183; x++) p.set(x, BASE + 1, 329, B.BENCH);
  for (let z = A.z0 + 2; z <= A.z1; z += 4) for (const x of [172, 182]) p.set(x, A.top, z, B.LANTERN);
  // the Mausoleum: a long hall of black stone, the way into it from the Hall of Arms, the Avatara in their alcoves,
  // the pedestals, and the guild's great banner on the far wall
  carve(p, M, B.DARKSTONE);
  p.box(M.x0 - 1, BASE + 1, M.z0 - 1, M.x1 + 1, M.top + 1, M.z0 - 1, B.DARKSTONE);
  p.box(MAUS_DOOR.x0, BASE + 1, MAUS_DOOR.z, MAUS_DOOR.x1, BASE + 5, MAUS_DOOR.z, 0);
  p.box(MAUS_DOOR.x0, BASE, MAUS_DOOR.z, MAUS_DOOR.x1, BASE, MAUS_DOOR.z, B.MARBLE);
  for (const x of [MAUS_DOOR.x0 - 1, MAUS_DOOR.x1 + 1]) p.box(x, BASE + 1, MAUS_DOOR.z, x, BASE + 6, MAUS_DOOR.z, B.GOLD);
  p.box(176, BASE, M.z0, 178, BASE, M.z1, B.CARPET);
  for (const a of AVATARA) {
    const xa = a.side === 'W' ? a.x : M.x1 + 1, xb = a.side === 'W' ? M.x0 - 1 : a.x;
    p.box(xa, BASE + 1, a.z, xb, BASE + 5, a.z + 1, 0);
    p.box(xa, BASE, a.z, xb, BASE, a.z + 1, B.MARBLE);
    p.box(xa, BASE + 6, a.z, xb, BASE + 6, a.z + 1, B.GOLD);
    for (const z of [a.z, a.z + 1]) for (let y = BASE + 1; y <= BASE + 3; y++) p.set(a.x, y, z, B.STATUE);
  }
  for (const q of PEDESTALS) { p.set(q.x, BASE + 1, q.z, B.DARKSTONE); p.set(q.x, BASE + 2, q.z, B.GLASS); }
  p.box(174, BASE + 2, M.z1, 180, BASE + 8, M.z1, B.BANNER_AINZ);
  for (let z = M.z0 + 3; z <= M.z1; z += 6) p.set(177, M.top, z, B.CRYSTAL);
}

function paintLibrary(p) {
  const L = LIB;
  p.box(L.x0, BASE + 1, L.z0, L.x1, L.top, L.z1, 0);
  p.box(L.x0, BASE, L.z0, L.x1, BASE, L.z1, B.DARK_PLANKS);
  p.box(LIBWAY.x0, BASE + 1, LIBWAY.z0, LIBWAY.x1, LIBWAY.top, LIBWAY.z1, 0);
  p.box(LIBWAY.x0, BASE, LIBWAY.z0, LIBWAY.x1, BASE, LIBWAY.z1, B.MARBLE);
  p.box(79, BASE, L.z0, 82, BASE, L.z1, B.CARPET);
  p.box(L.x0, BASE, 101, L.x1, BASE, 103, B.CARPET);
  for (const z of SHELF_ROWS) for (const [a, b] of [[73, 78], [83, 88]]) p.box(a, BASE + 1, z, b, BASE + 4, z, B.BOOKSHELF);
  for (let z = L.z0; z <= L.z1; z++) for (const x of [L.x0 - 1, L.x1 + 1]) if (!(x === L.x1 + 1 && z >= 101 && z <= 103)) p.box(x, BASE + 1, z, x, BASE + 6, z, B.BOOKSHELF);
  for (const [x, dz, cz] of LIB_DESKS) { p.set(x, BASE + 1, dz, B.DESK); p.set(x, BASE + 1, cz, B.CHAIR); }
  for (let z = L.z0 + 3; z <= L.z1; z += 6) for (const x of [76, 85]) p.set(x, L.top, z, B.CRYSTAL);
  // the front door: a frame of gold on the passage's end
  for (const z of [100, 104]) p.box(L.x1 + 1, BASE + 1, z, L.x1 + 1, BASE + 5, z, B.GOLD);
  p.box(L.x1 + 1, BASE + 5, 100, L.x1 + 1, BASE + 5, 104, B.GOLD);
}

// ------------------------------------------------------------------------------------------ where things are
// The way into each floor: where a guest comes out of the Gate (and the Gate stands), where you come out of the
// stair from the floor above (from) and below (back), and the arches you walk into to leave by the stairs.
export const DEEP_SPOTS = {
  f1: { in: { x: 32, z: 205, yaw: FS }, gate: { x: 36, z: 203 }, fromUp: { x: 32, z: 202, yaw: FS }, up: { x: 32, z: 199, to: 'surface' }, down: { x: 32, z: 267, to: 'f2' } },
  f2: { in: { x: 95, z: 205, yaw: FS }, gate: { x: 99, z: 203 }, fromUp: { x: 95, z: 202, yaw: FS }, fromDown: { x: 95, z: 263, yaw: FN }, up: { x: 95, z: 199, to: 'f1' }, down: { x: 95, z: 267, to: 'f3' } },
  f3: { in: { x: 159, z: 205, yaw: FS }, gate: { x: 163, z: 203 }, fromUp: { x: 159, z: 202, yaw: FS }, fromDown: { x: 159, z: 263, yaw: FN }, up: { x: 159, z: 199, to: 'f2' }, down: { x: 159, z: 267, to: 'f4' } },
  f7: { in: { x: 46, z: 284, yaw: FS }, gate: { x: 50, z: 282 }, fromDown: { x: 46, z: 340, yaw: FN }, down: { x: 46, z: 343, to: 'f8' } },
  f8: { in: { x: 104, z: 282, yaw: FS }, gate: { x: 108, z: 281 }, fromUp: { x: 104, z: 280, yaw: FS }, up: { x: 104, z: 277, to: 'f7' } },
  treasury: { in: { x: 177, z: 282, yaw: FS }, gate: { x: 181, z: 280 }, door: { x: 177, z: 320 }, arms: { x: 177, z: 323, yaw: FS },
    pandora: { x: 177, z: 328, yaw: FN }, maus: { z: MAUS_DOOR.z + 1 }, mausBack: { x: 177, z: 329, yaw: FN } },
};
for (const s of Object.values(DEEP_SPOTS)) s.fromUp ||= s.in;
export const LIB_DOOR = { x: 91, z: 102 };

// Where the people of each floor go (game/floor.js), as world/tomb.js NINTH_PLACES: the main way of the catacombs
// is each floor's spine, of the Seventh Floor its road, of the Tenth the Hall of Statues and the passage west.
const rooms3 = (s, zc, west, east, wName, eName, wSpots, eSpots) => ({
  [west]: { name: wName, at: { x: s - 17, z: zc }, via: v([s, zc], [s - 14, zc]), spots: wSpots },
  [east]: { name: eName, at: { x: s + 17, z: zc }, via: v([s, zc], [s + 14, zc]), spots: eSpots },
});
const hallPl = (s, name) => ({ name, at: { x: s, z: 206 }, via: [], spots: [sp(s - 3, 202, FS, 'watch'), sp(s + 3, 202, FS, 'watch'), sp(s, 207), sp(s - 6, 205, FE), sp(s + 6, 205, FW)] });
const stairPl = (s) => ({ name: 'the Stair Down', at: { x: s, z: 260 }, via: [], spots: [sp(s - 3, 264, FN, 'watch'), sp(s + 3, 264, FN, 'watch'), sp(s, 259)] });
export const F1_PLACES = {
  hall1: hallPl(32, 'the Stair Hall'),
  ...rooms3(32, 218, 'crypt1', 'guard1', 'the Old Crypt', 'the Guardroom',
    [sp(14, 218, FW, 'watch'), sp(10, 216, FN, 'work'), sp(10, 220, FS, 'work'), sp(13, 221)],
    [sp(50, 218, FW, 'watch'), sp(54, 216, FE), sp(54, 220, FE), sp(52, 221)]),
  ...rooms3(32, 232, 'ossuary', 'chapel', 'the Ossuary', 'the Chapel of the Dead',
    [sp(14, 232, FW), sp(13, 229, FW, 'work'), sp(13, 235, FW, 'work'), sp(15, 228)],
    [sp(55, 232, FE, 'work'), sp(49, 229, FE, 'watch'), sp(50, 235, FE), sp(52, 232, FE)]),
  ...rooms3(32, 246, 'coffins', 'post1', 'the Hall of Coffins', 'the South Watch',
    [sp(12, 246, FW), sp(10, 244, FN, 'work'), sp(13, 248, FS, 'work'), sp(8, 246)],
    [sp(52, 246, FW, 'watch'), sp(56, 243, FW), sp(56, 249, FW), sp(54, 246)]),
  stair1: stairPl(32),
  door_down: { name: 'the stair down to the Second Floor', at: { x: 32, z: 263 }, via: [], spots: [sp(32, 263, FN)] },
};
export const F2_PLACES = {
  hall2: hallPl(95, 'the Upper Landing'),
  greathall: { name: 'the Great Hall', at: { x: 84, z: 228 }, via: v([95, 228], [90, 228]),
    spots: [sp(79, 216, FN, 'work', [[79, 228]]), sp(76, 224, FE, 'work', [[79, 228]]), sp(82, 224, FW, 'work', [[79, 228]]), sp(76, 233, FE, 'work', [[79, 228]]), sp(82, 233, FW, 'work', [[79, 228]]),
      sp(88, 226, FW, 'watch'), sp(88, 230, FW, 'watch'), sp(79, 230, FN), sp(79, 213, FS, 'sit', [[79, 228]])] },
  brides: { name: 'the Brides\' Chamber', at: { x: 110, z: 218 }, via: v([95, 218], [106, 218]),
    spots: [{ ...sp(109, 213, FS, 'sleep', [[109, 218]]), bed: { x: 109, z: 212 } }, { ...sp(113, 213, FS, 'sleep', [[113, 218]]), bed: { x: 113, z: 212 } }, { ...sp(117, 213, FS, 'sleep', [[117, 218]]), bed: { x: 117, z: 212 } },
      sp(119, 222, FE, 'sit', [[119, 218]]), sp(111, 220), sp(115, 222), sp(114, 216)] },
  capsule: { name: 'the door of the Black Capsule', at: { x: 98, z: 238 }, via: v([95, 238]), spots: [sp(99, 238, FE, 'watch'), sp(98, 237, FE), sp(98, 239, FE), sp(100, 237, FE, 'work'), sp(100, 239, FE)] },
  gal2w: { name: 'the burial galleries', at: { x: 80, z: 250 }, via: v([95, 250]), spots: [sp(80, 250, FW), sp(74, 250, FW, 'work')] },
  gal2e: { name: 'the burial galleries', at: { x: 110, z: 250 }, via: v([95, 250]), spots: [sp(110, 250, FE), sp(116, 250, FE, 'work')] },
  stair2: stairPl(95),
  door_up: { name: 'the stair up to the First Floor', at: { x: 95, z: 202 }, via: [], spots: [sp(95, 202, FS)] },
  door_down: { name: 'the stair down to the Third Floor', at: { x: 95, z: 263 }, via: [], spots: [sp(95, 263, FN)] },
};
export const F3_PLACES = {
  hall3: hallPl(159, 'the Upper Landing'),
  ...rooms3(159, 218, 'guard3', 'vaults', 'the Guardroom', 'the Sealed Vaults',
    [sp(141, 218, FE, 'watch'), sp(138, 215, FE), sp(138, 221, FE)],
    [sp(177, 218, FW, 'watch'), sp(181, 216, FE, 'work'), sp(181, 220, FE, 'work')]),
  ...rooms3(159, 232, 'bonepit', 'pillared', 'the Bone Pit', 'the Pillared Hall',
    [sp(141, 232, FW, 'work'), sp(140, 228, FW, 'work'), sp(140, 236, FW, 'work'), sp(144, 230)],
    [sp(177, 232, FE), sp(181, 232, FE, 'watch'), sp(184, 230), sp(184, 234)]),
  ...rooms3(159, 246, 'charnel', 'crypts3', 'the Charnel House', 'the East Crypts',
    [sp(141, 246, FW, 'work'), sp(137, 245, FW, 'work'), sp(138, 248, FN)],
    [sp(177, 246, FE), sp(181, 247, FE, 'work'), sp(184, 246, FE)]),
  stair3: stairPl(159),
  door_up: { name: 'the stair up to the Second Floor', at: { x: 159, z: 202 }, via: [], spots: [sp(159, 202, FS)] },
};
export const F7_PLACES = {
  landing: { name: 'the landing', at: { x: 46, z: 284 }, via: [], spots: [sp(42, 283, FS), sp(50, 283, FS), sp(46, 286), sp(44, 286), sp(40, 285, FE), sp(52, 285, FW)] },
  bridge: { name: 'the bridge over the lava', at: { x: 46, z: 301 }, via: [], spots: [sp(46, 301, FE, 'watch'), sp(46, 297), sp(46, 305)] },
  steps: { name: 'the temple steps', at: { x: 46, z: 318 }, via: [], spots: [sp(43, 319, FN, 'watch'), sp(49, 319, FN, 'watch'), sp(46, 317), sp(46, 320)] },
  braziers_w: { name: 'the west colonnade', at: { x: 27, z: 330 }, via: v([46, 318], [27, 318]), spots: [sp(26, 326, FW, 'work'), sp(26, 334, FW, 'work'), sp(27, 340, FW, 'work')] },
  braziers_e: { name: 'the east colonnade', at: { x: 65, z: 330 }, via: v([46, 318], [65, 318]), spots: [sp(66, 326, FE, 'work'), sp(66, 334, FE, 'work'), sp(65, 340, FE, 'work')] },
  cella: { name: 'the temple hall', at: { x: 46, z: 330 }, via: v([46, 322]), spots: [sp(42, 330, FE, 'work'), sp(50, 330, FW, 'work'), sp(46, 333), sp(35, 327, FW, 'work', [[46, 327]])] },
  sanctum: { name: 'the Guardian\'s study', at: { x: 41, z: 337 }, via: v([46, 322], [46, 337]),
    spots: [sp(38, 338, FW, 'sit'), sp(41, 340, FW), sp(52, 340, FE), sp(54, 338, FE, 'sit')] },
  gate7: { name: 'the Gate on the landing', at: { x: 50, z: 282 }, via: [], spots: [sp(50, 282, FS)] }, // where Orvhal takes a Gate to the Tenth Floor
};
// The Fourth Floor's shore (world/tomb.js builds the lake): its head under the arch, the lanterns down both sides,
// and its foot. The main way runs round the shore from the arch.
export const F4_PLACES = {
  head4: { name: 'the head of the lake', at: { x: 114, z: 76 }, via: [], spots: [sp(114, 77, FS, 'watch'), sp(110, 76, FS)] },
  lamps_w: { name: 'the lanterns on the west shore', at: { x: 105, z: 100 }, via: v([105, 74]), spots: [sp(105, 100, FE, 'work'), sp(105, 90, FE, 'work'), sp(105, 112, FE, 'work')] },
  lamps_e: { name: 'the lanterns on the east shore', at: { x: 123, z: 100 }, via: v([123, 74]), spots: [sp(123, 100, FW, 'work'), sp(123, 90, FW, 'work'), sp(123, 112, FW, 'work')] },
  foot4: { name: 'the foot of the lake', at: { x: 114, z: 120 }, via: v([105, 74], [105, 120]), spots: [sp(114, 120, FN, 'watch'), sp(110, 121, FN)] },
  arch4: { name: 'the arch at the head of the lake', at: { x: 114, z: 72 }, via: [], spots: [sp(114, 72, FS)] }, // the way up to the Glacier
};
// The Eighth Floor: the roots of the great tree, three posts out on the wilderness, and the shrine among the cherry
// trees. The main way runs east from the arch along the floor's north edge.
export const F8_PLACES = {
  roots: { name: 'the roots of the great tree', at: { x: 132, z: 321 }, via: v([136, 281], [136, 321]), spots: [sp(128, 321, FN, 'work'), sp(132, 320, FN, 'work'), sp(136, 323, FW)] },
  post_w: { name: 'the western reach of the wilderness', at: { x: 112, z: 300 }, via: v([112, 281]), spots: [sp(112, 300, FW, 'watch')] },
  post_s: { name: 'the southern reach of the wilderness', at: { x: 118, z: 335 }, via: v([118, 281], [118, 300]), spots: [sp(118, 335, FS, 'watch')] },
  post_e: { name: 'the eastern reach of the wilderness', at: { x: 150, z: 320 }, via: v([136, 281], [136, 300], [150, 300]), spots: [sp(150, 320, FE, 'watch')] },
  shrine: { name: 'the cherry-blossom shrine', at: { x: 147, z: 290 }, via: v([152, 281], [152, 290]), spots: [sp(145, 290, FN, 'work'), sp(149, 290, FN, 'work'), sp(147, 291, FN)] },
};
// The Treasury's first hall: the anteroom, the way down the middle, the heaps either side, and the black door.
export const TREASURY_PLACES = {
  ante: { name: 'the anteroom', at: { x: 177, z: 283 }, via: [], spots: [sp(174, 283, FS), sp(180, 283, FS)] },
  hall_t: { name: 'the hall of gold', at: { x: 177, z: 300 }, via: [], spots: [sp(176, 300, FE, 'work'), sp(178, 300, FW)] },
  heaps_w: { name: 'the western heaps', at: { x: 174, z: 297 }, via: v([177, 297]), spots: [sp(174, 297, FW, 'work'), sp(174, 301, FW, 'work')] },
  heaps_e: { name: 'the eastern heaps', at: { x: 181, z: 301 }, via: v([177, 301]), spots: [sp(181, 301, FE, 'work'), sp(180, 309, FE, 'work')] },
  vault: { name: 'the black door', at: { x: 177, z: 319 }, via: [], spots: [sp(175, 319, FS, 'watch'), sp(179, 319, FS)] },
};
export const F10_PLACES = {
  doors10: { name: 'the doors of the Throne Room', at: { x: 96, z: 70 }, via: [], spots: [sp(91, 66, FE, 'watch', [[96, 66]]), sp(101, 66, FW, 'watch', [[96, 66]])] },
  hall10: { name: 'the Hall of Statues', at: { x: 96, z: 84 }, via: [], spots: [sp(91, 82, FE, 'watch', [[96, 82]]), sp(101, 82, FW, 'watch', [[96, 82]])] },
  libdoor: { name: 'the door of the Great Library', at: { x: 91, z: 102 }, via: v([96, 102]), spots: [sp(91, 101, FE, 'watch'), sp(91, 103, FE, 'watch')] },
  shelves_n: { name: 'the Great Library', at: { x: 81, z: 93 }, via: v([96, 102], [81, 102]), spots: [sp(79, 91, FW, 'work'), sp(82, 94, FE, 'work'), sp(80, 87)] },
  shelves_s: { name: 'the Great Library', at: { x: 81, z: 111 }, via: v([96, 102], [81, 102]), spots: [sp(79, 111, FW, 'work'), sp(82, 113, FE, 'work'), sp(80, 117)] },
  gate10: { name: 'the Gate in the Hall of Statues', at: { x: 96, z: 108 }, via: [], spots: [sp(96, 108, FN)] }, // where a visitor from another floor comes out of a Gate
  tables: { name: 'the Great Library\'s reading tables', at: { x: 81, z: 102 }, via: v([96, 102]),
    spots: [...LIB_DESKS.map(([x, , cz]) => sp(x, cz, cz < 102 ? FN : FS, 'sit', [[x, 102]])), sp(81, 102)] },
};

// ------------------------------------------------------------------------------------------ names, and the map
export function deepRegion(x, z) {
  for (const m of MAZES) if (inBox(m, x, z)) return `Nazarick: the old passages (${ZONES[m.floor].floor})`;
  for (const [id, F] of Object.entries(CATACOMBS)) if (inBox(ZONES[id], x, z)) {
    const r = [...F.rooms].reverse().find((q) => inBox(q, x, z, q.kind === 'gallery' || q.kind === 'spine' ? 0 : 1));
    return `Nazarick: ${r ? r.name : 'the catacombs'} (${ZONES[id].floor})`;
  }
  if (inBox(ZONES.f7, x, z)) return `Nazarick: ${inBox(TEMPLE7, x, z, 1) ? 'the Temple' : 'the Lava'} (Seventh Floor)`;
  if (inBox(ZONES.f8, x, z)) return `Nazarick: ${inBox(SANCT8, x, z, 1) ? 'the Cherry-Blossom Sanctuary' : Math.hypot(x - TREE8.x, z - TREE8.z) < 12 ? 'the Great Tree' : 'the Wilderness'} (Eighth Floor)`;
  if (inBox(ZONES.treasury, x, z)) return `Nazarick: ${inBox(TREAS.maus, x, z, 3) ? 'the Mausoleum (Treasury)' : inBox(TREAS.arms, x, z) ? 'the Hall of Arms (Treasury)' : 'the Treasury'}`;
  return 'Nazarick: the rock between the floors';
}
// the colour of a column on the Tomb's map, or null for rock
export function deepColour(x, z) {
  for (const [id, F] of Object.entries(CATACOMBS)) if (inBox(ZONES[id], x, z)) {
    const r = F.rooms.find((q) => inBox(q, x, z));
    if (!r) return mazeOpen(x, z) ? [120, 116, 110] : null;
    return r.kind === 'capsule' ? [60, 40, 28] : r.kind === 'greathall' ? (x >= 78 && x <= 80 ? [140, 34, 44] : [200, 196, 190]) : r.kind === 'gallery' || r.kind === 'spine' ? [150, 146, 140] : [176, 170, 162];
  }
  if (inBox(CAVE7, x, z)) return lava7(x, z) && !bridge7(x, z) ? [226, 96, 34] : inBox(TEMPLE7, x, z) ? [120, 40, 44] : (x >= WAY7.x0 && x <= WAY7.x1 && z <= WAY7.z1) || inBox(LANDING7, x, z) ? [140, 136, 132] : [70, 62, 62];
  if (open8(x, z)) return inBox(SANCT8, x, z) ? [226, 170, 190] : Math.hypot(x - TREE8.x, z - TREE8.z) <= 9 ? [54, 110, 50] : ROAD8(x, z) ? [150, 140, 128] : [128, 110, 88];
  for (const r of [TREAS.entry, TREAS.hall]) if (inBox(r, x, z)) return coinH(x, z) > 0 ? [224, 178, 58] : [214, 210, 204];
  if (inBox(TREAS.arms, x, z)) return [196, 188, 176];
  if (inBox(TREAS.maus, x, z)) return x >= 176 && x <= 178 ? [140, 34, 44] : [70, 66, 72];
  return null;
}
export function libColour(x, z) {
  if (inBox(LIBWAY, x, z)) return [214, 210, 204];
  if (!inBox(LIB, x, z)) return null;
  if (SHELF_ROWS.includes(z) && ((x >= 73 && x <= 78) || (x >= 83 && x <= 88))) return [96, 64, 40];
  return [150, 110, 80];
}
export const libRegion = (x, z) => (inBox(LIB, x, z) || inBox(LIBWAY, x, z) ? 'Nazarick: Ashurbanipal, the Great Library (Tenth Floor)' : null);
export const DEEP_LANDMARKS = [
  { id: 'f1hall', name: 'the First Floor\'s Stair Hall', short: 'First Floor', x: 32, z: 205 },
  { id: 'ossuary', name: 'the Ossuary', short: 'Ossuary', x: 11, z: 232 },
  { id: 'chapel1', name: 'the Chapel of the Dead', short: 'Chapel', x: 53, z: 232 },
  { id: 'f2hall', name: 'the Great Hall', short: 'Great Hall', x: 79, z: 228 },
  { id: 'capsule', name: 'the Black Capsule', short: 'Black Capsule', x: 111, z: 238 },
  { id: 'bonepit', name: 'the Bone Pit', short: 'Bone Pit', x: 139, z: 233 },
  { id: 'temple7', name: 'the Temple of the Seventh Floor', short: 'Temple', x: 46, z: 330 },
  { id: 'tree8', name: 'the great tree of the Eighth Floor', short: 'Great Tree', x: TREE8.x, z: TREE8.z },
  { id: 'sanct8', name: 'the cherry-blossom sanctuary', short: 'Sanctuary', x: 147, z: 289 },
  { id: 'treasury', name: 'the Treasury', short: 'Treasury', x: 177, z: 300 },
  { id: 'mausoleum', name: 'the Mausoleum of the Treasury', short: 'Mausoleum', x: 177, z: 360 },
  { id: 'library', name: 'Ashurbanipal, the Great Library', short: 'Great Library', x: 80, z: 102 },
];
export const DEEP_PARTS = { CAVE7, LANDING7, WAY7, CELLA7, SHRINE8, TREAS, LIBWAY, SHELF_ROWS, CAPSULE_BARS, BRAZIERS7, MAUS_DOOR };
