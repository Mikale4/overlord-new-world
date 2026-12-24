// The mentors' own ground (docs/CLASS_PLAN.md "Mentors": "each mentor gets a small area of their own to live and train
// in, built for them"): twenty-odd kinds of small place, each set down where data/mentors.js says. In a town that is a
// spare corner inside the walls, or the lot of a plain house that makes way for it. All of them are this game's own.
// A kind is drawn round its middle on level ground, its front toward +z before it is turned (rot: quarter turns), and
// gives the places its mentor uses: stand (where they teach), train, sit, bed.
import { B, BLOCKS } from '../data/blocks.js';
import { heightAt } from './geo.js';
import { hash2 } from '../core/math.js';
import { OVERHAUL } from '../data/overhaul.js';
import { groundsOn } from '../data/mentors.js';

const TURN = [(x, z) => [x, z], (x, z) => [z, -x], (x, z) => [-x, -z], (x, z) => [-z, x]];
const NATURAL = new Set([B.LOG, B.LEAVES, B.PINE_LEAVES, B.BIRCH_LOG, B.BIRCH_LEAVES, B.DEAD_WOOD, ...BLOCKS.filter((b) => b && !b.solid && !b.liquid && b.id).map((b) => b.id)]);

// ---- the pencils: g.set(x, up, z, block), g.box, g.floor(block or list, radius), all round the middle
class Ground {
  constructor(p, o) { this.p = p; this.o = o; this.t = TURN[o.rot || 0]; this.h = o.h; }
  set(x, y, z, b) { const [a, c] = this.t(x, z); this.p.set(this.o.x + a, this.o.y + y, this.o.z + c, b); }
  box(x0, y0, z0, x1, y1, z1, b) { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.set(x, y, z, b); }
  floor(b, r = this.h) { const l = [].concat(b); for (let z = -r; z <= r; z++) for (let x = -r; x <= r; x++) this.set(x, 0, z, l[Math.floor(hash2(x + this.o.x, z + this.o.z, 77) * l.length)]); }
  disc(y, r, b) { const l = [].concat(b); for (let z = -r; z <= r; z++) for (let x = -r; x <= r; x++) if (Math.hypot(x, z) <= r + 0.3) this.set(x, y, z, l[Math.floor(hash2(x * 3 + this.o.x, z * 5 + this.o.z, 78) * l.length)]); }
  ring(y, r, b, gap = null) { for (let z = -r; z <= r; z++) for (let x = -r; x <= r; x++) if (Math.max(Math.abs(x), Math.abs(z)) === r && !(gap && gap(x, z))) this.set(x, y, z, b); }
  hoop(y, r, b, gap = null) { for (let z = -r - 1; z <= r + 1; z++) for (let x = -r - 1; x <= r + 1; x++) if (Math.abs(Math.hypot(x, z) - r) < 0.5 && !(gap && gap(x, z))) this.set(x, y, z, b); }
  post(x, z, h, b = B.LOG, top = null) { for (let y = 1; y <= h; y++) this.set(x, y, z, b); if (top != null) this.set(x, h + 1, z, top); }
  bed(x, z) { this.set(x, 1, z, B.BED); this.set(x, 1, z + 1, B.BED); }
  // a lean-to over (x0..x1, z0..z1): posts at the corners and a roof one block thick, open in front
  shelter(x0, z0, x1, z1, h = 3, post = B.LOG, roof = B.PLANKS, wall = null) {
    for (const x of [x0, x1]) for (const z of [z0, z1]) for (let y = 1; y <= h; y++) this.set(x, y, z, post);
    if (wall != null) { this.box(x0 + 1, 1, z0, x1 - 1, h, z0, wall); for (const x of [x0, x1]) this.box(x, 1, z0 + 1, x, h, z1 - 1, wall); }
    this.box(x0, h + 1, z0, x1, h + 1, z1, roof);
  }
  // a small house: walls, a door in front, windows, a stepped roof
  house(x0, z0, x1, z1, wall, roof, floor = B.PLANKS, h = 3, glass = B.GLASS) {
    this.box(x0, 0, z0, x1, 0, z1, floor);
    for (let y = 1; y <= h; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.set(x, y, z, x === x0 || x === x1 || z === z0 || z === z1 ? wall : B.AIR);
    const mx = Math.round((x0 + x1) / 2);
    this.set(mx, 1, z1, B.AIR); this.set(mx, 2, z1, B.AIR);
    if (glass != null) { this.set(x0, 2, Math.round((z0 + z1) / 2), glass); this.set(x1, 2, Math.round((z0 + z1) / 2), glass); }
    for (let k = 0; x0 - 1 + k <= x1 + 1 - k; k++) this.box(x0 - 1 + k, h + 1 + k, z0 - 1, x1 + 1 - k, h + 1 + k, z1 + 1, roof);
    this.set(mx, h, Math.round((z0 + z1) / 2), B.LANTERN);
  }
}
const at = (stand, sit, train, bed) => ({ stand, sit, train, bed });

// ---- the kinds. size: how far it reaches from its middle · draw · the places, in its own frame [x, up, z]
export const KINDS = {
  // a fenced sparring yard: dummies, a rack, a tent of planks to sleep under
  yard: { h: 5, at: at([0, 1, 2], [3, 1, -2], [-2, 1, 0], [3, 1, -3]), draw(g) {
    const c = g.o.col; g.floor([B.DIRT, B.DIRT, B.SAND, B.GRAVEL]); g.ring(1, g.h, B.FENCE, (x, z) => z === g.h && Math.abs(x) <= 1);
    for (const x of [-g.h, g.h]) for (const z of [-g.h, g.h]) g.post(x, z, 2, B.LOG, B.LANTERN);
    g.set(-3, 1, -3, B.DUMMY); g.set(-1, 1, -3, B.DUMMY); g.set(-3, 1, -1, B.DUMMY); g.set(-4, 1, 2, B.RACK); g.set(-4, 1, 3, B.ARMORSTAND);
    g.shelter(1, -4, 4, -1, 2, B.LOG, c || B.CLOTH_GREEN); g.bed(3, -3); g.set(2, 1, -3, B.CRATE); g.set(3, 1, 1, B.BENCH); } },
  // a swordsman's reach: a ring of raked sand three paces across, straw men and cut posts round it, and a
  // place out of the wind to sit and sharpen (Brain Unglaus's, on the hill above the cave)
  reach: { h: 5, at: at([0, 1, 3], [3, 1, -3], [0, 1, 0], [3, 1, -4]), draw(g) {
    g.floor([B.GRASS, B.GRASS, B.DIRT, B.MOSS]); g.disc(0, 4, [B.DIRT, B.GRAVEL]); g.disc(0, 3, B.SAND);
    for (const [x, z] of [[-4, -2], [-3, 3], [4, 2]]) g.set(x, 1, z, B.DUMMY);
    for (const [x, z, k] of [[-4, 1, 1], [-1, -4, 2], [1, 4, 1], [3, 4, 2]]) { g.set(x, 0, z, B.GRAVEL); g.post(x, z, k, B.FENCE); } // posts, cut shorter and shorter
    for (const [x, z] of [[-5, -3], [5, 4]]) g.set(x, 1, z, B.STUMP);
    g.set(-5, 1, -4, B.HAY); g.set(-4, 1, -5, B.HAY); g.set(-5, 1, -5, B.HAY); g.set(-5, 2, -5, B.HAY); g.set(-3, 1, -5, B.SACKS); // the straw for the next one
    g.shelter(2, -5, 5, -3, 2, B.LOG, B.DARK_PLANKS); g.bed(4, -5); g.set(2, 1, -4, B.BARREL); g.set(1, 1, -4, B.RACK); g.set(5, 1, -2, B.CAMPFIRE); g.post(-5, 5, 2, B.LOG, B.LANTERN); g.post(5, 5, 2, B.LOG, B.LANTERN); g.set(-2, 1, 5, B.BENCH); } },
  // a ring of ropes and sand with benches round it, for fighting without weapons
  pit: { h: 4, at: at([0, 1, 1], [3, 1, 0], [0, 1, -1], [3, 1, -3]), draw(g) {
    g.floor(B.COBBLE); g.box(-2, 0, -2, 2, 0, 2, B.SAND); g.ring(1, 4, B.STONEBRICK, (x, z) => z === 4 && Math.abs(x) <= 1);
    for (const x of [-3, 3]) for (const z of [-3, 3]) g.post(x, z, 2, B.LOG, B.LANTERN);
    g.set(-3, 1, -1, B.BENCH); g.set(-3, 1, 1, B.BENCH); g.set(3, 1, 1, B.BENCH); g.set(-1, 1, -3, B.BARREL); g.set(0, 1, -3, B.DUMMY); g.shelter(1, -4, 4, -2, 2, B.LOG, B.WOOL_RED); g.bed(3, -4); g.set(2, 1, -3, B.POTS); } },
  // a small house with a porch, a bench and a kitchen garden
  cottage: { h: 4, at: at([0, 1, 3], [-2, 1, 3], [2, 1, 3], [-2, 1, -2]), draw(g) {
    g.floor([B.GRASS, B.GRASS, B.PATH]); g.house(-3, -3, 3, 1, g.o.wall || B.PLASTER, g.o.roof || B.ROOF_RED); g.box(0, 0, 2, 0, 0, 4, B.PATH);
    g.bed(-2, -2); g.set(2, 1, -2, B.BOOKSHELF); g.set(2, 2, -2, B.BOOKSHELF); g.set(2, 1, 0, B.TABLE); g.set(1, 1, -2, B.CRATE); g.set(-2, 1, 3, B.BENCH); g.set(3, 1, 3, B.HERB); g.set(3, 1, 4, B.FLOWER_YELLOW); g.set(-4, 1, 2, B.BARREL); } },
  // a workshop open in front: forge, anvil, benches of half-made things
  workshop: { h: 4, at: at([0, 1, 2], [-2, 1, 2], [1, 1, 0], [-2, 1, -3]), draw(g) {
    g.floor(B.COBBLE); g.box(-3, 1, -4, 3, 3, -4, B.STONEBRICK); g.shelter(-4, -4, 4, 1, 3, B.LOG, g.o.roof || B.ROOF_SLATE);
    g.set(3, 1, -3, B.FORGE); g.set(1, 1, -2, B.ANVIL); g.set(2, 1, 1, B.TABLE); g.set(3, 1, -1, B.CRATE); g.set(3, 2, -1, B.CRATE); g.set(-3, 1, 0, B.RACK); g.set(-3, 1, 1, B.SHELF); g.bed(-3, -3); g.set(0, 3, -1, B.LANTERN); g.set(-2, 1, 3, B.BENCH); g.set(3, 1, 3, g.o.piece || B.BARREL); } },
  // shelves under a roof, a desk, a lamp: a scholar's open study
  study: { h: 4, at: at([0, 1, 2], [0, 1, -1], [2, 1, 2], [3, 1, -3]), draw(g) {
    const s = g.o.wall || B.BRICK; g.floor(g.o.floor || B.PLANKS); g.shelter(-4, -4, 4, 1, 3, s, g.o.roof || B.ROOF_SLATE, s);
    for (const x of [-3, -2, -1, 1]) for (const y of [1, 2, 3]) g.set(x, y, -3, B.BOOKSHELF);
    for (const y of [1, 2]) g.set(-3, y, -1, B.BOOKSHELF); g.set(0, 1, -2, B.DESK); g.set(0, 1, -1, B.CHAIR); g.bed(3, -3); g.set(-2, 1, 0, B.TABLE); g.set(0, 3, -1, B.LANTERN); g.set(-3, 1, 3, B.LANTERN); g.set(3, 1, 3, B.LANTERN); } },
  // a hut with a pot over the fire and things drying
  hut: { h: 5, at: at([2, 1, 3], [-2, 1, 3], [0, 1, 4], [-2, 1, -3]), draw(g) {
    g.floor([B.MOSS, B.GRASS, B.MUD, B.DIRT]); g.house(-3, -4, 3, 0, B.DARK_PLANKS, B.HAY, B.DIRT, 3, null); g.bed(-2, -3); g.set(2, 1, -3, B.POTS); g.set(2, 1, -2, B.ALCHEMY); g.set(0, 1, -3, B.SHELF); g.set(-2, 1, 3, B.STUMP);
    g.set(0, 1, 3, B.CAMPFIRE); g.set(-4, 1, 2, B.BONE); g.set(-4, 2, 2, B.LANTERN); g.set(4, 1, -1, B.MUSHROOM); g.set(4, 1, 1, B.HERB); g.set(4, 1, 2, B.MUSHROOM); g.set(-4, 1, -2, B.BUSH); } },
  // an old watchtower with its top gone
  watchtower: { h: 5, at: at([0, 1, 3], [3, 1, 3], [-2, 1, 3], [1, 1, -1]), draw(g) {
    g.floor([B.DIRT, B.GRAVEL, B.COBBLE]);
    for (let z = -3; z <= 1; z++) for (let x = -2; x <= 2; x++) { const e = Math.abs(x) === 2 || z === -3 || z === 1, n = hash2(x + g.o.x, z + g.o.z, 9), top = 4 + Math.floor(n * 4); for (let y = 1; y <= top; y++) g.set(x, y, z, e ? (n > 0.6 ? B.COBBLE : B.STONEBRICK) : B.AIR); g.set(x, 0, z, B.STONEBRICK); }
    g.set(0, 1, 1, B.AIR); g.set(0, 2, 1, B.AIR); g.bed(1, -2); g.set(-1, 1, -2, B.ARMORSTAND); g.set(-1, 1, -1, B.LANTERN); g.set(3, 1, 3, B.ROCKS); g.set(-4, 1, 1, B.TOMBSTONE); g.set(-4, 1, -1, B.TOMBSTONE); g.set(4, 1, 0, B.DUMMY); g.set(3, 1, 4, B.CAMPFIRE); g.set(-4, 1, 4, B.ROCKS); } },
  // stones stood on end in a ring, older than anybody
  stones: { h: 5, at: at([0, 1, 1], [2, 1, 2], [-1, 1, -1], [3, 1, -2]), draw(g) {
    g.floor([B.GRASS, B.MOSS, B.GRASS]); g.disc(0, 2, [B.MOSS, B.COBBLE]);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + 0.39, x = Math.round(Math.cos(a) * 4), z = Math.round(Math.sin(a) * 4), h = 3 + (k * 5) % 3; for (let y = 1; y <= h; y++) g.set(x, y, z, y === h && k % 2 ? B.MOSS : B.STONE); }
    g.set(0, 1, 0, B.CAMPFIRE); g.set(2, 1, 2, B.STUMP); g.set(-2, 1, 0, B.ALTAR); g.set(3, 1, -2, B.HAY); g.set(3, 1, -1, B.HAY); } },
  // a chapel with the roof fallen in
  chapel: { h: 5, at: at([0, 1, 1], [-1, 1, 2], [1, 1, 3], [2, 1, -2]), draw(g) {
    g.floor([B.STONEBRICK, B.COBBLE, B.MOSS]);
    for (let z = -4; z <= 4; z++) for (const x of [-3, 3]) { const h = 1 + Math.floor(hash2(x + g.o.x, z + g.o.z, 5) * 5); for (let y = 1; y <= h; y++) g.set(x, y, z, B.STONEBRICK); }
    for (let x = -3; x <= 3; x++) for (let y = 1; y <= 6 - Math.abs(x); y++) g.set(x, y, -4, x === 0 && y > 2 && y < 6 ? B.GLASS : B.STONEBRICK);
    g.set(0, 1, -3, B.ALTAR); g.set(-1, 1, -3, B.LANTERN); g.set(1, 1, -3, B.LANTERN); g.set(-2, 1, 0, B.BENCH); g.set(2, 1, 0, B.BENCH); g.set(-2, 1, 2, B.BENCH); g.set(2, 1, -3, B.CARPET); g.set(2, 1, -2, B.CARPET); g.set(g.h, 1, 3, B.TOMBSTONE); g.set(-g.h, 1, 1, B.TOMBSTONE); } },
  // a shrine kept neat: a stone, lamps, offerings
  shrine: { h: 4, at: at([0, 1, 1], [2, 1, 2], [-2, 1, 1], [3, 1, -2]), draw(g) {
    g.floor([B.GRASS, B.GRAVEL]); g.box(0, 0, 0, 0, 0, 4, B.PATH); g.shelter(-2, -4, 2, -2, 3, B.LOG, B.ROOF_RED); g.set(0, 1, -3, B.ALTAR); g.set(-1, 1, -3, B.TOMBSTONE); g.set(1, 1, -3, B.TOMBSTONE);
    for (const x of [-2, 2]) g.post(x, 4, 1, B.STONEBRICK, B.LANTERN); g.set(-1, 1, -2, B.FLOWER_RED); g.set(1, 1, -2, B.APPLES); g.set(2, 1, 2, B.BENCH); g.shelter(2, -3, 4, -1, 2, B.LOG, B.HAY); g.bed(3, -3); g.set(-3, 1, 2, B.FLOWER_YELLOW); g.set(-3, 1, -1, B.BLOSSOM); } },
  // a hole burned in the ground that nothing has grown back into
  crater: { h: 5, at: at([0, 0, 2], [3, 1, 3], [0, -1, 0], [-3, 1, -4]), draw(g) {
    for (let z = -5; z <= 5; z++) for (let x = -5; x <= 5; x++) { const d = Math.hypot(x, z), n = hash2(x + g.o.x, z + g.o.z, 3), low = d < 2 ? 2 : d < 3.6 ? 1 : 0; for (let y = 0; y > -low; y--) g.set(x, y, z, B.AIR); g.set(x, -low, z, d < 2 ? (n < 0.5 ? B.OBSIDIAN : B.DARKSTONE) : n < 0.4 ? B.CHARRED : B.ASH); if (d > 4.4 && n < 0.35) g.set(x, 1, z, B.DARKSTONE); }
    g.set(-1, -1, -1, B.CRYSTAL); g.set(3, 1, 3, B.ROCKS); g.set(-3, 1, -4, B.CARPET); g.set(-3, 1, -3, B.CARPET); } },
  // a shelf of rock with a brazier and a banner in the wind
  ledge: { h: 5, at: at([0, 1, 2], [2, 1, 0], [-2, 1, 2], [2, 1, -3]), draw(g) {
    g.floor([B.STONE, B.STONE, B.GRAVEL]); for (let x = -5; x <= 5; x++) { const h = 1 + Math.floor(hash2(x + g.o.x, 3, 4) * 4); for (let y = 1; y <= h; y++) { g.set(x, y, -5, B.STONE); if (y < h) g.set(x, y, -4, B.STONE); } }
    g.post(-4, 4, 4, B.LOG); for (let y = 2; y <= 4; y++) g.set(-3, y, 4, g.o.col || B.WOOL_BLUE); g.post(4, 4, 1, B.STONEBRICK, B.CAMPFIRE); g.shelter(1, -4, 4, -2, 2, B.LOG, B.HAY); g.bed(2, -4); g.set(3, 1, -3, B.CRATE); g.set(-3, 1, -2, B.DUMMY); g.set(2, 1, 0, B.ROCKS); } },
  // a dome with a slit in it, and the long brass eye that looks out
  observatory: { h: 5, at: at([0, 1, 4], [-3, 1, 4], [0, 1, 2], [-2, 1, -1]), draw(g) {
    g.floor(B.STONE); for (let y = 1; y <= 3; y++) g.hoop(y, 4, B.STONEBRICK, (x, z) => z > 3 && x === 0 && y < 3); g.hoop(4, 4, B.ROOF_COPPER); g.hoop(5, 3, B.ROOF_COPPER, (x) => x === 0); g.hoop(6, 2, B.ROOF_COPPER, (x) => x === 0); g.disc(7, 1, B.ROOF_COPPER);
    for (let k = 0; k < 4; k++) g.set(0, 2 + k, k - 1, k === 3 ? B.CRYSTAL : B.GOLD); g.set(0, 1, -1, B.STONEBRICK); g.bed(-2, -1); g.set(2, 1, -1, B.DESK); g.set(2, 1, 0, B.BOOKSHELF); g.set(1, 1, -2, B.LANTERN); g.set(-3, 1, 4, B.BENCH); } },
  // a tower with its clock faces all at different hours; parts of it hang in the air
  clocktower: { h: 5, at: at([0, 1, 4], [3, 1, 3], [-3, 1, 3], [1, 1, -1]), draw(g) {
    g.floor([B.GRASS, B.COBBLE]); for (let y = 0; y <= 9; y++) for (let z = -2; z <= 2; z++) for (let x = -2; x <= 2; x++) { const e = Math.abs(x) === 2 || Math.abs(z) === 2, gap = y > 3 && y < 6 && hash2(x * 3 + y, z * 5, 6) < 0.75; g.set(x, y, z, e ? (gap ? B.AIR : y === 7 && (x === 0 || z === 0) ? B.GOLD : B.STONEBRICK) : y === 0 ? B.PLANKS : B.AIR); }
    g.box(-2, 10, -2, 2, 10, 2, B.ROOF_SLATE); g.box(-1, 11, -1, 1, 11, 1, B.ROOF_SLATE); g.set(0, 12, 0, B.GOLD); g.set(0, 1, 2, B.AIR); g.set(0, 2, 2, B.AIR); g.bed(1, -1); g.set(-1, 1, -1, B.DESK); g.set(-1, 3, 0, B.LANTERN);
    g.set(4, 3, -3, B.STONEBRICK); g.set(4, 4, -3, B.STONEBRICK); g.set(-4, 5, 1, B.GOLD); g.set(-4, 2, -3, B.STONEBRICK); g.set(3, 1, 3, B.BENCH); g.set(-4, 1, 3, B.FLOWER_RED); g.set(-4, 1, 4, B.DEAD_WOOD); } },
  // a lookout in the top of a great tree, and the ladder of roots under it
  treetop: { h: 5, at: at([1, 8, 2], [-1, 8, 2], [2, 8, 1], [-2, 8, -1]), draw(g) {
    g.floor([B.GRASS, B.MOSS]); for (let y = 1; y <= 12; y++) { g.box(-1, y, -1, 0, y, 0, B.LOG); } g.disc(7, 4, B.PLANKS); g.box(-1, 7, -1, 0, 7, 0, B.LOG);
    // the stair that winds up the trunk, a step a block
    const st = [[1, 0], [1, 1], [0, 1], [-1, 1], [-2, 1], [-2, 0], [-2, -1]]; g.set(4, 7, 0, B.PLANKS);
    const w = [[4, 1], [4, 2], [3, 3], [2, 4], [1, 4], [0, 4], [-1, 4]]; w.forEach(([x, z], k) => { g.set(x, k + 1, z, B.PLANKS); for (let y = k + 2; y <= k + 4; y++) g.set(x, y, z, B.AIR); }); g.set(-2, 7, 4, B.PLANKS); void st;
    g.hoop(8, 4, B.FENCE, (x, z) => z >= 3 && x <= 1); g.disc(12, 4, B.LEAVES); g.disc(13, 5, B.LEAVES); g.disc(14, 4, B.LEAVES); g.disc(15, 2, B.LEAVES); g.bed(-3, -1); g.set(2, 8, -2, B.TARGET); g.set(3, 8, 0, B.RACK); g.set(-1, 9, 1, B.LANTERN); g.set(1, 8, -3, B.CRATE); g.set(-3, 8, -1, B.BED); g.set(-3, 8, 0, B.BED); g.set(-3, 1, -1, B.BUSH); g.set(-3, 1, 0, B.AIR); } },
  // water coming up between stones
  spring: { h: 5, at: at([0, 1, 3], [3, 1, 2], [-3, 1, 1], [3, 1, -3]), draw(g) {
    g.floor([B.GRASS, B.MOSS, B.GRASS]); g.disc(0, 2, B.WATER); g.disc(-1, 2, B.SAND); g.hoop(0, 3, B.MOSS); for (const [x, z] of [[-3, -1], [3, -1], [-2, -3], [2, 2], [0, -3]]) g.set(x, 1, z, B.ROCKS); g.post(0, -4, 3, B.STONE, B.CRYSTAL); g.post(-3, -4, 1, B.STONE); g.post(3, -4, 1, B.STONE);
    for (const [x, z, b] of [[-4, 2, B.BLOSSOM], [4, 0, B.FLOWER_RED], [-4, -2, B.FLOWER_YELLOW], [2, 4, B.HERB], [-2, 4, B.BLOSSOM], [-3, 0, B.REEDS]]) g.set(x, 1, z, b); g.set(3, 1, 2, B.STUMP); g.set(4, 1, -3, B.HAY); g.set(4, 1, -2, B.HAY); } },
  // one very old tree, and somebody who looks after it
  oldtree: { h: 5, at: at([0, 1, 4], [3, 1, 3], [-3, 1, 3], [3, 1, -2]), draw(g) {
    g.floor([B.GRASS, B.MOSS]); g.box(-2, 1, -2, 1, 3, 1, B.LOG); g.box(-1, 4, -2, 1, 9, 1, B.LOG); for (const [x, z] of [[-3, -1], [2, 0], [0, 2], [-1, -3], [-3, 1], [2, -3]]) g.set(x, 1, z, B.LOG);
    g.disc(9, 4, B.LEAVES); g.disc(10, 5, B.LEAVES); g.disc(11, 5, B.LEAVES); g.disc(12, 4, B.LEAVES); g.disc(13, 2, B.LEAVES); g.box(-1, 9, -2, 1, 10, 1, B.LOG); g.set(-1, 1, 1, B.AIR); g.set(-1, 2, 1, B.LANTERN);
    g.set(3, 1, 3, B.STUMP); g.set(3, 1, -3, B.HAY); g.set(3, 1, -2, B.HAY); g.set(-4, 1, 3, B.HERB); g.set(-4, 1, 2, B.HERB); g.set(4, 1, 1, B.BLOSSOM); g.set(-4, 1, -3, B.POTS); } },
  // a hollow in the thorns with one way in
  bramble: { h: 5, at: at([0, 1, 0], [-2, 1, -1], [2, 1, 1], [2, 1, -3]), draw(g) {
    g.floor([B.MOSS, B.DIRT, B.GRASS]); for (let z = -5; z <= 5; z++) for (let x = -5; x <= 5; x++) { const d = Math.hypot(x, z), n = hash2(x + g.o.x, z + g.o.z, 11); if (d > 3.7 && !(z > 0 && Math.abs(x) <= 1)) for (let y = 1; y <= 1 + Math.floor(n * 3.4); y++) g.set(x, y, z, n < 0.2 ? B.DEAD_WOOD : B.LEAVES); }
    g.set(-2, 1, -1, B.STUMP); g.set(0, 1, -2, B.CAMPFIRE); g.set(2, 1, -3, B.HAY); g.set(2, 1, -2, B.HAY); g.set(-1, 1, -3, B.FLOWER_RED); g.set(3, 1, 0, B.FLOWER_RED); g.set(-3, 1, 1, B.FLOWER_RED); } },
  // a den dug under rocks: bones, furs, a fire
  den: { h: 5, at: at([0, 1, 3], [2, 1, 3], [-2, 1, 3], [-1, 1, -2]), draw(g) {
    g.floor([B.DIRT, B.MOSS, B.GRAVEL]); for (let z = -5; z <= 1; z++) for (let x = -4; x <= 4; x++) { const d = Math.hypot(x / 4.4, (z + 2) / 3.4), h = Math.round((1 - d * d) * 5 + hash2(x, z, 13)); if (h > 0) for (let y = 1; y <= h; y++) g.set(x, y, z, Math.abs(x) <= 2 && z >= -3 && y <= 2 ? B.AIR : hash2(x + y, z, 14) < 0.3 ? B.MOSS : B.STONE); }
    g.box(-1, 1, 0, 1, 2, 1, B.AIR); g.set(-1, 1, -3, B.HAY); g.set(-1, 1, -2, B.HAY); g.set(1, 1, -3, B.HAY); g.set(2, 1, -2, B.BONE); g.set(0, 1, 4, B.CAMPFIRE); g.set(2, 1, 3, B.STUMP); g.set(-3, 1, 3, B.BONE); g.set(4, 1, 2, B.ROCKS); } },
  // what is left of a battle, and one who never left it
  oldfield: { h: 5, at: at([0, 1, 1], [2, 1, 3], [-2, 1, 1], [3, 1, -3]), draw(g) {
    g.floor([B.ASH, B.DIRT, B.GRAVEL, B.MUD]); for (const [x, z] of [[-4, -3], [-2, -4], [0, -3], [2, -4], [4, -2]]) g.set(x, 1, z, B.TOMBSTONE); g.post(-4, 1, 3, B.DEAD_WOOD); g.set(-3, 3, 1, B.WOOL_RED); g.set(-3, 2, 1, B.WOOL_RED); g.post(4, 2, 2, B.DEAD_WOOD); g.set(3, 2, 2, B.WOOL_BLUE);
    g.set(1, 1, 4, B.BONE); g.set(-3, 1, 4, B.ARMORSTAND); g.set(3, 1, -1, B.RACK); g.set(-1, 1, -1, B.BONE); g.set(2, 1, 3, B.ROCKS); g.set(0, 1, 3, B.CAMPFIRE); g.set(3, 1, -3, B.CARPET); g.set(3, 1, -4, B.CARPET); } },
  // a long lane with targets at the far end
  range: { h: 5, at: at([0, 1, 3], [-3, 1, 4], [1, 1, 3], [-3, 1, 2]), draw(g) {
    g.floor([B.GRASS, B.DIRT, B.GRASS]); g.box(-5, 1, -5, 5, 2, -5, B.HAY); g.set(-3, 2, -4, B.TARGET); g.set(0, 1, -4, B.TARGET); g.set(3, 2, -4, B.TARGET); g.set(-3, 1, -4, B.HAY); g.set(3, 1, -4, B.HAY); g.set(4, 1, -1, B.TARGET);
    g.box(-1, 1, 1, 2, 1, 1, B.FENCE); g.shelter(-5, 0, -2, 3, 2, B.LOG, g.o.roof || B.PLANKS); g.bed(-4, 1); g.set(-3, 1, 0, B.RACK); g.set(-3, 1, 4, B.BENCH); g.set(4, 1, 3, B.CRATE); g.set(4, 1, 4, B.BARREL); g.post(5, 5, 2, B.LOG, B.LANTERN); } },
  // pens, troughs, hay and something looking at you through the rails
  pens: { h: 5, at: at([0, 1, 3], [2, 1, 4], [-2, 1, 3], [3, 1, 1]), draw(g) {
    g.floor([B.GRASS, B.DIRT, B.HAY]); for (const [a, b] of [[-5, -2], [-1, 2]]) { g.box(a, 1, -5, b, 1, -5, B.FENCE); g.box(a, 1, -1, b, 1, -1, B.FENCE); g.box(a, 1, -5, a, 1, -1, B.FENCE); g.box(b, 1, -5, b, 1, -1, B.FENCE); }
    g.set(-4, 1, -4, B.HAY); g.set(-3, 1, -4, B.HAY); g.set(0, 1, -4, B.HAY); g.set(1, 1, -2, B.SACKS); g.shelter(3, -4, 5, 3, 2, B.LOG, B.CLOTH_GREEN); g.bed(4, 0); g.set(4, 1, -2, B.CRATE); g.set(0, 1, 5, B.CAMPFIRE); g.set(2, 1, 4, B.STUMP); g.set(-4, 1, 2, B.BARREL); g.set(-4, 1, 3, B.BONE); } },
  // a little stage with a curtain, and benches in front
  stage: { h: 4, at: at([0, 1, 1], [-2, 1, 3], [0, 2, -2], [3, 1, -4]), draw(g) {
    g.floor(B.PLANKS); g.box(-3, 1, -4, 3, 1, -1, B.DARK_PLANKS); g.box(-4, 1, -4, -4, 4, -1, g.o.col || B.WOOL_RED); g.box(4, 1, -4, 4, 4, -1, g.o.col || B.WOOL_RED); g.box(-3, 2, -4, 3, 4, -4, g.o.col || B.WOOL_RED); g.box(-4, 5, -4, 4, 5, 0, B.ROOF_SLATE);
    g.set(-3, 2, -1, B.LANTERN); g.set(3, 2, -1, B.LANTERN); for (const x of [-3, -2, 2, 3]) { g.set(x, 1, 2, B.BENCH); g.set(x, 1, 4, B.BENCH); } g.set(3, 2, -3, B.CARPET); g.set(2, 2, -3, B.CARPET); } },
  // a striped tent with a table and a cloth over it
  tent: { h: 4, at: at([0, 1, 2], [0, 1, -1], [2, 1, 3], [-2, 1, -2]), draw(g) {
    const c = g.o.col || B.WOOL_BLUE; g.floor(g.o.floor || [B.GRASS, B.PATH]); g.box(-3, 0, -3, 3, 0, 1, B.CARPET); for (let k = 0; k <= 3; k++) for (let z = -3; z <= 1; z++) for (const s of [-1, 1]) { g.set(s * (3 - k), k + 1, z, (z + k) % 2 ? c : B.WOOL_WHITE); if (k < 3) g.set(s * (3 - k), k + 2, z, (z + k) % 2 ? c : B.WOOL_WHITE); }
    for (let x = -2; x <= 2; x++) for (let y = 1; y <= 4 - Math.abs(x); y++) g.set(x, y, -3, c); g.set(0, 1, 0, B.TABLE); g.set(0, 3, -1, B.LANTERN); g.set(0, 1, -2, B.CHAIR); g.bed(-1, -2); g.set(1, 1, -2, B.CRATE); g.set(3, 1, 3, B.CRATE); g.set(-3, 1, 3, B.BARREL); } },
  // graves, a lantern, a door in the ground
  graves: { h: 4, at: at([0, 1, 2], [2, 1, 2], [-2, 1, 1], [0, 1, -3]), draw(g) {
    g.floor([B.DIRT, B.MOSS, B.GRASS]); for (const x of [-3, -1, 1, 3]) { g.set(x, 1, 0, B.TOMBSTONE); g.set(x, 0, 1, B.MUD); } g.box(-2, 1, -4, 2, 3, -2, B.STONEBRICK); g.box(-1, 1, -3, 1, 2, -2, B.AIR); g.box(-3, 4, -4, 3, 4, -1, B.ROOF_SLATE); g.set(-1, 1, -3, B.CARPET); g.set(0, 1, -3, B.CARPET); g.set(1, 1, -3, B.LANTERN); g.set(3, 1, 3, B.DEAD_WOOD); g.set(3, 2, 3, B.DEAD_WOOD); g.set(-3, 1, 3, B.LANTERN); g.set(2, 1, 2, B.BENCH); } },
  // an iron floor over a channel of lava, and a forge that has never been let go out
  lavaforge: { h: 4, at: at([0, 1, 2], [-3, 1, 2], [1, 1, -1], [-3, 1, -4]), draw(g) {
    g.floor(B.DARKSTONE); g.box(-4, 0, 0, 4, 0, 0, B.LAVA); g.box(-4, -1, 0, 4, -1, 0, B.DARKSTONE); g.box(-1, 0, 0, 1, 0, 0, B.IRON_BARS); g.set(2, 1, -3, B.FORGE); g.set(3, 1, -3, B.FORGE); g.set(0, 1, -2, B.ANVIL); g.set(2, 1, 2, B.ANVIL); g.set(-3, 1, 3, B.RACK); g.bed(-3, -4); g.set(-1, 1, -4, B.CRATE);
    for (const x of [-4, 4]) for (const z of [-4, 4]) g.post(x, z, 3, B.STONEBRICK, B.LANTERN); g.set(3, 1, 3, B.CRATE); } },
  // big half-finished figures standing about, and tables of parts
  golemhall: { h: 5, at: at([0, 1, 3], [3, 1, 3], [-1, 1, 1], [3, 1, -4]), draw(g) {
    g.floor(B.COBBLE); for (const [x, done] of [[-3, 1], [0, 0], [3, 2]]) { const z = x === 3 ? 0 : -3; g.box(x, 1, z, x, done ? 3 : 2, z, B.STONE); if (done) { g.set(x - 1, 2, z, B.STONEBRICK); g.set(x + 1, 2, z, B.STONEBRICK); g.set(x - 1, 1, z, B.STONEBRICK); g.set(x, 4, z, done > 1 ? B.LANTERN : B.STONEBRICK); } }
    g.set(-4, 1, 0, B.TABLE); g.set(-4, 1, 1, B.CRATE); g.set(-3, 1, 2, B.ANVIL); g.set(1, 1, -1, B.ROCKS); g.set(2, 1, -4, B.CRATE); g.bed(4, -5); g.set(3, 1, 3, B.BENCH); for (const x of [-5, 5]) g.post(x, 5, 3, B.STONEBRICK, B.LANTERN); } },
  // a boathouse corner: nets, barrels, a fire in a drum
  quay: { h: 4, at: at([0, 1, 2], [2, 1, 2], [-2, 1, 1], [-3, 1, -3]), draw(g) {
    g.floor(B.PLANKS); g.shelter(-4, -4, -1, -1, 2, B.LOG, B.ROOF_SLATE); g.bed(-3, -3); g.set(1, 1, -3, B.CRATE); g.set(2, 1, -3, B.CRATE); g.set(2, 2, -3, B.CRATE); g.set(3, 1, -2, B.BARREL); g.set(4, 1, -2, B.BARREL); g.set(0, 1, 0, B.CAMPFIRE); g.set(2, 1, 2, B.BENCH); g.set(-4, 1, 3, B.SACKS); g.post(4, 4, 3, B.LOG, B.LANTERN); g.post(4, 0, 2, B.LOG); } },
};

// One mentor's ground as a piece of a plan (world/structures.js newPlan): o { id, kind, x, y, z, rot, ... }.
export function groundPiece(o) {
  const K = KINDS[o.kind], h = K.h;
  if (o.y == null) { let s = 0, n = 0; for (let z = -h; z <= h; z += 2) for (let x = -h; x <= h; x += 2) { s += Math.floor(heightAt(o.x + x, o.z + z)); n++; } o = { ...o, y: Math.round(s / n) }; }
  o = { ...o, h };
  return {
    id: 'mg_' + o.id, bbox: [o.x - h - 3, o.y - 6, o.z - h - 3, o.x + h + 3, o.y + 20, o.z + h + 3], o,
    paint(p) {
      // level ground first: filled under, cleared over, and a rim that steps up or down to the land about it
      p.cols(o.x - h - 3, o.z - h - 3, o.x + h + 3, o.z + h + 3, (x, z) => {
        const out = Math.max(Math.abs(x - o.x), Math.abs(z - o.z)) - h;
        if (out > 0 && o.town) return;
        let g = o.y + 14; while (g > 1 && (p.get(x, g, z) === 0 || NATURAL.has(p.get(x, g, z)))) g--;
        if (out <= 0) {
          for (let y = Math.min(g, o.y) - 1; y <= o.y; y++) if (y > g || y === o.y) p.set(x, y, z, y === o.y ? B.GRASS : B.DIRT);
          for (let y = o.y + 1; y <= Math.max(g, o.y) + 16 && y < o.y + 20; y++) p.set(x, y, z, B.AIR);
        } else if (g > o.y + out) { const top = p.get(x, g, z); for (let y = o.y + out + 1; y <= g + 1; y++) p.set(x, y, z, B.AIR); p.set(x, o.y + out, z, top); } else if (g < o.y - out) { const top = p.get(x, g, z); for (let y = g; y <= o.y - out; y++) p.set(x, y, z, y === o.y - out ? top : B.DIRT); }
      });
      K.draw(new Ground(p, o));
    },
  };
}
// The places of a ground in the world: { stand, sit, train, bed } as { x, y, z }.
export function groundSpots(piece) {
  const { o } = piece, t = TURN[o.rot || 0], out = {};
  for (const [k, [x, y, z]] of Object.entries(KINDS[o.kind].at)) { const [a, c] = t(x, z); out[k] = { x: o.x + a, y: o.y + y, z: o.z + c }; }
  return out;
}
// The middle of the 11 by 11 lot a house stands on (structures.js lotBuilding and the cities' own set it in the same way).
export function lotOf(b) {
  const sx = b.rot % 2 === 0 ? b.w : b.d, sz = b.rot % 2 === 0 ? b.d : b.w;
  return { x: b.ox - Math.floor((11 - sx) / 2) + 5, z: b.oz - Math.floor((11 - sz) / 2) + 5 };
}
// Set every mentor's ground into a map's plan (list: data/mentors.js groundsOn). A house on the lot makes way.
export function addGrounds(plan, list) {
  plan.meta.grounds ||= {};
  for (const m of list) {
    if (m.house) {
      const b = plan.buildings[m.house], i = plan.findIndex((s) => s.id === m.house && s.meta);
      if (!b) continue;
      const L = lotOf(b); m.x = L.x; m.z = L.z; m.y = b.oy; m.town = 1;
      if (i >= 0) plan.splice(i, 1);
      delete plan.buildings[m.house];
      for (const [k, v] of [...plan.interact]) if (v.building === m.house) plan.interact.delete(k);
    }
    const piece = groundPiece(m);
    plan.push(piece);
    plan.meta.grounds[m.id] = { ...groundSpots(piece), x: m.x, y: piece.o.y, z: m.z, h: piece.o.h };
  }
}
// The mentors who live on this map get their ground (nothing at all while the class overhaul is off).
export function mentorGrounds(plan, map) { if (OVERHAUL) addGrounds(plan, groundsOn(map, B)); return plan; }
