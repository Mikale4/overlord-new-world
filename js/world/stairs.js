// Stairs you walk up (#413): a flight is a line of cells, each one block higher than the last, whose top block is a
// stair (data/blocks.js STAIR0..3 in wood, STONE_STAIR0..3 in stone; the number is the way up: DIRS). A stair block is
// drawn as four treads of a quarter of a block (world/props.js), and a body walks up it as up a slope: how high it
// stands under you depends on where in it you are (stairRise). To everything that counts in whole blocks (paths, where
// people are sent, a battle's floor) it is a block like any other, so a flight joins its floors as steps of whole
// blocks did.
// Along an open side runs a banister: the cell over a stair holds STAIR_RAIL, and the rail stands on every side of it
// that has no wall and no stair beside it (railed). Round a stairwell upstairs stands BANISTER, on the edges of its cell
// that look down into the opening (overEdge). Neither fills its cell: only the edge is in your way (game/physics.js).
import { B, BLOCKS } from '../data/blocks.js';

export const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]];
// the sides of a flight, on its own right as it is drawn (world/props.js G.turned): the other side is the opposite
export const SIDE = [[1, 0], [0, -1], [-1, 0], [0, 1]];
// the way up of a stair block, or -1
export const STAIR = new Int8Array(256).fill(-1);
for (let r = 0; r < 4; r++) { STAIR[B.STAIR0 + r] = r; STAIR[B.STONE_STAIR0 + r] = r; }
export const isStone = (b) => b >= B.STONE_STAIR0 && b < B.STONE_STAIR0 + 4;
// the stair block that goes up toward (dx, dz)
export function stairTo(dx, dz, stone = false) { return (stone ? B.STONE_STAIR0 : B.STAIR0) + DIRS.findIndex(([a, c]) => a === Math.sign(dx) && c === Math.sign(dz)); }

// For the builders of the world (p: a Painter, structures.js): one stair of a flight in stone, y its top block, going up
// toward (dx, dz), standing on `under` (whose colour it takes); and a balustrade in a cell beside an opening, where
// nothing else stands.
export function step(p, x, y, z, dx, dz, under = B.STONEBRICK) { p.set(x, y - 1, z, under); p.set(x, y, z, stairTo(dx, dz, true)); }
export function guard(p, x, y, z) { if (!p.get(x, y, z)) p.set(x, y, z, B.BANISTER); }

// How high a stair stands (0..1) under a point (fx, fz) counted from its cell's corner, which may lie outside the cell:
// before its foot it is not in the way at all (-1), past its head it is a whole block.
export function stairRise(r, fx, fz) {
  const t = r === 0 ? fz : r === 1 ? fx : r === 2 ? 1 - fz : 1 - fx;
  return t <= 0 ? -1 : Math.min(1, t + 0.08);
}
// at(dx, dy, dz) reads blocks round the stair (or the banister) itself.
// Has the stair going up toward r a banister on its side (sx, sz)?
export function railed(at, r, sx, sz) {
  if (at(0, 1, 0) !== B.STAIR_RAIL) return false;
  const n = at(sx, 0, sz);
  return !BLOCKS[n].opaque && n !== B.GLASS && STAIR[n] !== r;
}
// Does a banister's cell look down into an opening on its side (dx, dz)?
export const overEdge = (at, dx, dz) => !BLOCKS[at(dx, -1, dz)].solid;

// Would a step from the cell (x, y, z) to (nx, ny, nz) next to it go through a banister? (y, ny: where the feet are)
export function throughRail(world, x, y, z, nx, ny, nz) {
  const dx = nx - x, dz = nz - z, get = (a, b, c) => world.getBlock(a, b, c);
  const side = (cx, cy, cz, sx, sz) => {
    const r = STAIR[get(cx, cy - 1, cz)];
    if (r >= 0 && DIRS[r][0] * sx + DIRS[r][1] * sz === 0 && railed((a, b, c) => get(cx + a, cy - 1 + b, cz + c), r, sx, sz)) return true;
    return get(cx, cy, cz) === B.BANISTER && overEdge((a, b, c) => get(cx + a, cy + b, cz + c), sx, sz);
  };
  return side(x, y, z, dx, dz) || side(nx, ny, nz, -dx, -dz);
}
