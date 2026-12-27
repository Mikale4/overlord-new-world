// Hand-designed and procedural structures. Each structure has a bounding box and a paint(p, flags) function
// that writes blocks into one chunk through a clipping Painter, so chunks can be generated lazily and
// regenerated when a world flag changes (a village burns, a wall is raised, banners change).
import { mentorGrounds } from './grounds.js';
import { B } from '../data/blocks.js';
import { WORLD, PLACES, heightAt, roadInfo, restY } from './geo.js';
import { hash2, hash3 } from '../core/math.js';
import { STOPS as COACH_STOPS } from '../rpg/coach.js';
import { TT_TRAIL } from './thistlewick.js';
import { previewsOn } from '../data/previews.js';
import { stairTo, step, guard } from './stairs.js';
import { WORLD_CHESTS } from '../data/treasure.js';
import { RELIC_SITES, relicSpots } from '../data/legends.js';
import { KEEPER_SITES, keeperSpots } from '../data/bosses.js';
import * as SAV from '../sim/savior.js';
import { SCAR as TOB_SCAR } from '../sim/tobscar.js';

const CS = WORLD.CS, H = WORLD.H;

export class Painter {
  constructor(chunk) {
    this.d = chunk.data; this.x0 = chunk.cx * CS; this.z0 = chunk.cz * CS;
    this.x1 = this.x0 + CS - 1; this.z1 = this.z0 + CS - 1;
  }
  set(x, y, z, b) {
    if (x < this.x0 || x > this.x1 || z < this.z0 || z > this.z1 || y < 0 || y >= H) return;
    this.d[(y * CS + (z - this.z0)) * CS + (x - this.x0)] = b;
  }
  get(x, y, z) {
    if (x < this.x0 || x > this.x1 || z < this.z0 || z > this.z1) return -1;
    if (y < 0) return B.STONE;
    if (y >= H) return 0;
    return this.d[(y * CS + (z - this.z0)) * CS + (x - this.x0)];
  }
  box(x0, y0, z0, x1, y1, z1, b) {
    const ax = Math.max(Math.min(x0, x1), this.x0), bx = Math.min(Math.max(x0, x1), this.x1);
    const az = Math.max(Math.min(z0, z1), this.z0), bz = Math.min(Math.max(z0, z1), this.z1);
    const ay = Math.max(Math.min(y0, y1), 0), by = Math.min(Math.max(y0, y1), H - 1);
    for (let y = ay; y <= by; y++) for (let z = az; z <= bz; z++) for (let x = ax; x <= bx; x++) this.d[(y * CS + (z - this.z0)) * CS + (x - this.x0)] = b;
  }
  // Iterate the columns of this chunk that fall inside a world-space rectangle.
  cols(x0, z0, x1, z1, fn) {
    const ax = Math.max(x0, this.x0), bx = Math.min(x1, this.x1), az = Math.max(z0, this.z0), bz = Math.min(z1, this.z1);
    for (let z = az; z <= bz; z++) for (let x = ax; x <= bx; x++) fn(x, z);
  }
}

// Local building frame: lx along the front, lz from the front (0) to the back (d-1), ly up from the floor.
// rot 0 faces north (-z), 1 east, 2 south, 3 west.
export function frame(ox, oy, oz, w, d, rot) {
  const tx = (lx, lz) => (rot === 0 ? ox + lx : rot === 1 ? ox + (d - 1 - lz) : rot === 2 ? ox + (w - 1 - lx) : ox + lz);
  const tz = (lx, lz) => (rot === 0 ? oz + lz : rot === 1 ? oz + lx : rot === 2 ? oz + (d - 1 - lz) : oz + (w - 1 - lx));
  const sx = rot % 2 === 0 ? w : d, sz = rot % 2 === 0 ? d : w;
  return {
    sx, sz,
    set(p, lx, ly, lz, b) { p.set(tx(lx, lz), oy + ly, tz(lx, lz), b); },
    get(p, lx, ly, lz) { return p.get(tx(lx, lz), oy + ly, tz(lx, lz)); },
    pt(lx, ly, lz) { return { x: tx(lx, lz), y: oy + ly, z: tz(lx, lz) }; },
    bbox(m = 2, up = 24) { return [ox - m, oy - 6, oz - m, ox + sx - 1 + m, oy + up, oz + sz - 1 + m]; },
  };
}

const STYLES = {
  village: { found: B.COBBLE, floor: B.PLANKS, wall: B.PLANKS, corner: B.LOG, beam: B.DARK_PLANKS, base: B.LOG, roof: B.HAY, gable: B.PLANKS },
  town: { found: B.COBBLE, floor: B.PLANKS, wall: B.PLASTER, corner: B.DARK_PLANKS, beam: B.DARK_PLANKS, base: B.COBBLE, roof: B.ROOF_RED, gable: B.PLASTER, posts: true },
  townslate: { found: B.COBBLE, floor: B.PLANKS, wall: B.PLASTER, corner: B.DARK_PLANKS, beam: B.DARK_PLANKS, base: B.COBBLE, roof: B.ROOF_SLATE, gable: B.PLASTER, posts: true },
  stone: { found: B.COBBLE, floor: B.STONEBRICK, wall: B.STONEBRICK, corner: B.COBBLE, beam: B.STONEBRICK, base: B.COBBLE, roof: B.ROOF_SLATE, gable: B.STONEBRICK },
  noble: { found: B.STONEBRICK, floor: B.PLANKS, wall: B.PLASTER, corner: B.STONEBRICK, beam: B.STONEBRICK, base: B.STONEBRICK, roof: B.ROOF_SLATE, gable: B.PLASTER },
  slum: { found: B.COBBLE, floor: B.PLANKS, wall: B.DARK_PLANKS, corner: B.LOG, beam: B.LOG, base: B.COBBLE, roof: B.HAY, gable: B.DARK_PLANKS },
  ruin: { found: B.MOSS, floor: B.STONEBRICK, wall: B.MOSS, corner: B.STONEBRICK, beam: B.STONEBRICK, base: B.STONEBRICK, roof: 0, gable: B.MOSS },
  // Arwintar (world/arwintar.js): white plaster on marble, copper roofs gone green, or the older red tile
  imperial: { found: B.MARBLE, floor: B.PLANKS, wall: B.PLASTER, corner: B.MARBLE, beam: B.STONEBRICK, base: B.MARBLE, roof: B.ROOF_COPPER, gable: B.PLASTER },
  imperialred: { found: B.MARBLE, floor: B.PLANKS, wall: B.PLASTER, corner: B.STONEBRICK, beam: B.DARK_PLANKS, base: B.STONEBRICK, roof: B.ROOF_RED, gable: B.PLASTER, posts: true },
  // the Holy City (world/holycity.js): white marble under slate, or whitewash on marble under red tile
  holy: { found: B.STONEBRICK, floor: B.MARBLE, wall: B.MARBLE, corner: B.STONEBRICK, beam: B.STONEBRICK, base: B.STONEBRICK, roof: B.ROOF_SLATE, gable: B.MARBLE },
  dwarf: { found: B.DARKSTONE, floor: B.STONEBRICK, wall: B.STONEBRICK, corner: B.DARKSTONE, beam: B.DARKSTONE, base: B.COBBLE, roof: B.DARKSTONE, gable: B.STONEBRICK },
  whitewash: { found: B.STONEBRICK, floor: B.PLANKS, wall: B.PLASTER, corner: B.MARBLE, beam: B.MARBLE, base: B.MARBLE, roof: B.ROOF_RED, gable: B.PLASTER },
};

// Interior layouts. Each pushes furniture [lx, ly, lz, block] and records anchors in meta (in local space,
// converted by the caller). Anchors are standing cells: the entity's feet occupy that cell.
const LAYOUTS = {
  home(w, d, f, m) {
    f.push([1, 1, d - 2, B.BED], [2, 1, d - 2, B.BED]);
    m.l.beds.push({ bed: [1, 1, d - 2], stand: [1, 1, d - 3] });
    if (w >= 8) { f.push([w - 2, 1, d - 2, B.BED], [w - 3, 1, d - 2, B.BED]); m.l.beds.push({ bed: [w - 2, 1, d - 2], stand: [w - 2, 1, d - 3] }); }
    f.push([w - 2, 1, 1, B.TABLE], [w - 2, 1, 2, B.CHAIR]);
    f.push([1, 1, 1, B.CHEST]); m.l.chests.push([1, 1, 1]);
    if (d >= 7) f.push([1, 1, 2, B.POTS]);
    if (d >= 8) f.push([w - 2, 1, Math.floor(d / 2), B.KITCHEN]);
    f.push([Math.floor(w / 2), 3, Math.floor(d / 2), B.LANTERN]);
    m.l.spots.push([Math.floor(w / 2), 1, Math.floor(d / 2) - 1]);
  },
  shop(w, d, f, m) {
    const dx = Math.floor(w / 2);
    for (let lx = 1; lx <= w - 3; lx++) f.push([lx, 1, d - 3, B.PLANKS]);
    f.push([1, 1, d - 2, B.BED], [2, 1, d - 2, B.BED]);
    m.l.beds.push({ bed: [1, 1, d - 2], stand: [dx, 1, d - 2] });
    f.push([w - 3, 1, d - 2, B.CRATE], [w - 3, 2, d - 2, B.BARREL]);
    f.push([1, 1, 1, B.BARREL], [w - 2, 1, 1, B.CRATE], [w - 2, 2, 1, B.CRATE]);
    f.push([1, 1, d - 4, B.CHEST]); m.l.chests.push([1, 1, d - 4]);
    f.push([w - 2, 1, 2, B.SACKS]);
    f.push([dx, 3, Math.floor(d / 2), B.LANTERN]);
    m.l.work = [dx, 1, d - 2]; m.l.customer = [dx, 1, d - 4];
  },
  smithy(w, d, f, m) {
    f.push([1, 1, d - 2, B.FORGE], [1, 2, d - 2, B.COBBLE], [3, 1, d - 3, B.ANVIL]);
    f.push([w - 2, 1, d - 2, B.BARREL], [w - 2, 1, d - 3, B.CRATE], [w - 2, 1, 1, B.CHEST], [1, 1, 1, B.RACK]);
    m.l.chests.push([w - 2, 1, 1]);
    m.l.work = [3, 1, d - 2]; m.l.customer = [3, 1, d - 5];
    // the smith's cot along the right wall, out of the forge's way
    if (d >= 8) { f.push([w - 2, 1, 2, B.BED], [w - 2, 1, 3, B.BED]); m.l.beds.push({ bed: [w - 2, 1, 2], stand: [w - 3, 1, 2] }); } else m.l.beds.push({ bed: null, stand: [3, 1, d - 2] });
    m.l.stations = [[1, 1, d - 2, 'forge'], [3, 1, d - 3, 'anvil']];
  },
  apothecary(w, d, f, m) {
    LAYOUTS.shop(w, d, f, m);
    f.push([w - 2, 1, Math.floor(d / 2), B.ALCHEMY], [1, 1, Math.floor(d / 2), B.BOOKSHELF], [1, 2, Math.floor(d / 2), B.BOOKSHELF]);
    m.l.stations = [[w - 2, 1, Math.floor(d / 2), 'alchemy']];
  },
  magic(w, d, f, m) {
    LAYOUTS.shop(w, d, f, m);
    for (let lz = 2; lz < d - 4; lz++) { f.push([1, 1, lz, B.BOOKSHELF], [1, 2, lz, B.BOOKSHELF], [w - 2, 1, lz, B.BOOKSHELF], [w - 2, 2, lz, B.BOOKSHELF]); }
    f.push([Math.floor(w / 2) - 2, 3, 2, B.CRYSTAL], [Math.floor(w / 2) + 2, 3, 2, B.CRYSTAL]);
  },
  inn(w, d, f, m) {
    // Bar along the back-left, tables in the hall, rooms along the right wall.
    for (let lx = 1; lx <= 4; lx++) f.push([lx, 1, d - 3, B.PLANKS]);
    f.push([1, 1, d - 2, B.KITCHEN], [4, 1, d - 2, B.BARREL], [4, 2, d - 2, B.BARREL]);
    m.l.work = [3, 1, d - 2]; m.l.customer = [3, 1, d - 4];
    // the rooms' partition must stay clear of the door column, or a narrow inn (E-Rantel caps them at 11) walls its own doorway shut
    const px = Math.max(w - 6, Math.floor(w / 2) + 1);
    for (let lz = 0; lz < d; lz++) for (let ly = 1; ly <= 3; ly++) f.push([px, ly, lz, B.PLANKS]);
    m.l.rooms = [];
    for (let rz = 1; rz + 2 <= d - 2; rz += 4) {
      for (let ly = 1; ly <= 3; ly++) { f.push([px, ly, rz + 1, 0]); if (rz + 3 < d - 1) for (let lx = px + 1; lx < w - 1; lx++) f.push([lx, ly, rz + 3, B.PLANKS]); }
      f.push([px, 3, rz + 1, B.PLANKS]);
      f.push([w - 2, 1, rz, B.BED], [w - 2, 1, rz + 1, B.BED]);
      f.push([px + 1, 1, rz, B.CHEST]);
      f.push([w - 3, 3, rz + 1, B.LANTERN]);
      m.l.rooms.push({ bed: [w - 2, 1, rz], stand: [w - 3, 1, rz + 1], chest: [px + 1, 1, rz] });
    }
    for (const [tx, tz] of [[2, 3], [2, 6], [px - 2, 3], [px - 2, 6]]) if (tz < d - 4 && tx > 1) { f.push([tx, 1, tz, B.TABLE], [tx, 1, tz - 1, B.CHAIR], [tx, 1, tz + 1, B.CHAIR]); m.l.spots.push([tx + 1, 1, tz]); m.l.spots.push([tx - 1, 1, tz]); }
    f.push([Math.floor(px / 2), 3, 2, B.LANTERN], [Math.floor(px / 2), 3, d - 5, B.LANTERN]);
    // the innkeeper's own bed at the back, between the bar and the rooms (guests take the rooms: sim/npcs.js sleepPlaces)
    // (a narrow inn has no room across the back: there the bed runs up the end of the walk from the door)
    if (px >= 7) { f.push([5, 1, d - 2, B.BED], [6, 1, d - 2, B.BED]); m.l.beds.push({ bed: [5, 1, d - 2], stand: [5, 1, d - 3] }); }
    else { f.push([px - 1, 1, d - 2, B.BED], [px - 1, 1, d - 3, B.BED]); m.l.beds.push({ bed: [px - 1, 1, d - 2], stand: [px - 1, 1, d - 4] }); }
  },
  guild(w, d, f, m) {
    const dx = Math.floor(w / 2);
    for (let lx = 2; lx <= w - 3; lx++) if (lx !== w - 3) f.push([lx, 1, d - 3, B.PLANKS]);
    f.push([1, 2, 3, B.BOARD], [1, 2, 4, B.BOARD], [1, 3, 3, B.BOARD], [1, 3, 4, B.BOARD]);
    m.l.board = [1, 2, 3]; m.l.boardStand = [2, 1, 3];
    for (const [tx, tz] of [[w - 4, 3], [w - 4, 5]]) { f.push([tx, 1, tz, B.TABLE], [tx, 1, tz - 1, B.CHAIR], [tx, 1, tz + 1, B.CHAIR]); m.l.spots.push([tx - 1, 1, tz]); m.l.spots.push([tx + 1, 1, tz]); }
    f.push([w - 2, 1, 1, B.RACK]);
    f.push([dx, 3, 3, B.LANTERN], [dx, 3, d - 4, B.LANTERN], [1, 1, d - 2, B.BOOKSHELF], [1, 2, d - 2, B.BOOKSHELF], [w - 2, 1, d - 2, B.CHEST]);
    m.l.chests.push([w - 2, 1, d - 2]);
    m.l.work = [dx, 1, d - 2]; m.l.customer = [dx, 1, d - 4]; m.l.master = [w - 3, 1, d - 2];
    // a bed behind the counter, at the far end from its gap, for whoever keeps the hall at night
    if (dx >= 5) { f.push([2, 1, d - 2, B.BED], [3, 1, d - 2, B.BED]); m.l.beds.push({ bed: [2, 1, d - 2], stand: [4, 1, d - 2] }); } else m.l.beds.push({ bed: null, stand: [dx, 1, d - 2] });
  },
  temple(w, d, f, m) {
    const dx = Math.floor(w / 2);
    f.push([dx, 1, d - 2, B.ALTAR], [dx, 3, d - 2, B.CRYSTAL]);
    for (let lz = 1; lz < d - 1; lz++) f.push([dx, 0, lz, B.CARPET]);
    for (let lz = 3; lz < d - 4; lz += 2) for (let lx = 1; lx < w - 1; lx++) if (Math.abs(lx - dx) > 1) f.push([lx, 1, lz, B.BENCH]);
    f.push([1, 3, d - 3, B.LANTERN], [w - 2, 3, d - 3, B.LANTERN], [dx, 4, 3, B.LANTERN]);
    m.l.work = [dx, 1, d - 3]; m.l.customer = [dx, 1, d - 5];
    m.l.stations = [[dx, 1, d - 2, 'altar']];
    // the priest's cot in the back corner, beside the altar
    if (dx >= 3) { f.push([1, 1, d - 2, B.BED], [2, 1, d - 2, B.BED]); m.l.beds.push({ bed: [1, 1, d - 2], stand: [1, 1, d - 3] }); } else m.l.beds.push({ bed: null, stand: [dx, 1, d - 3] });
    for (let lz = 4; lz < d - 4; lz += 2) m.l.spots.push([dx + 2, 1, lz]);
  },
  hall(w, d, f, m) {
    const dx = Math.floor(w / 2);
    for (let lz = 1; lz < d - 1; lz++) f.push([dx, 0, lz, B.CARPET], [dx - 1, 0, lz, B.CARPET]);
    for (let lx = dx - 3; lx <= dx + 2; lx++) f.push([lx, 1, d - 4, B.TABLE]);
    f.push([1, 2, d - 2, B.BANNER_KING], [1, 3, d - 2, B.BANNER_KING], [w - 2, 2, d - 2, B.BANNER_KING], [w - 2, 3, d - 2, B.BANNER_KING]);
    f.push([dx, 4, 3, B.LANTERN], [dx, 4, d - 3, B.LANTERN], [2, 1, 1, B.BOOKSHELF], [2, 2, 1, B.BOOKSHELF], [w - 3, 1, 1, B.CHEST]);
    m.l.chests.push([w - 3, 1, 1]);
    m.l.work = [dx, 1, d - 3]; m.l.customer = [dx, 1, d - 6];
    // the mayor's bed in the back corner, under the banner
    if (w >= 9) { f.push([w - 2, 1, d - 2, B.BED], [w - 3, 1, d - 2, B.BED]); m.l.beds.push({ bed: [w - 2, 1, d - 2], stand: [w - 2, 1, d - 3] }); } else m.l.beds.push({ bed: null, stand: [dx, 1, d - 3] });
    m.l.spots.push([2, 1, d - 3], [w - 3, 1, d - 3]);
  },
  barracks(w, d, f, m) {
    for (let lz = 1; lz < d - 1; lz += 2) {
      f.push([1, 1, lz, B.BED], [2, 1, lz, B.BED]); m.l.beds.push({ bed: [1, 1, lz], stand: [3, 1, lz] });
      if (w > 7) { f.push([w - 2, 1, lz, B.BED], [w - 3, 1, lz, B.BED]); m.l.beds.push({ bed: [w - 2, 1, lz], stand: [w - 4, 1, lz] }); }
    }
    f.push([Math.floor(w / 2), 3, Math.floor(d / 2), B.LANTERN], [Math.floor(w / 2), 1, d - 2, B.RACK]);
    m.l.spots.push([Math.floor(w / 2), 1, 2]);
  },
  warehouse(w, d, f, m) {
    for (let lx = 1; lx < w - 1; lx += 2) for (let lz = 2; lz < d - 1; lz += 3) {
      const r = hash2(lx, lz, 9);
      if (r < 0.2) { f.push([lx, 1, lz, B.SACKS]); continue; }
      if (r < 0.32) { f.push([lx, 1, lz, B.POTS]); continue; }
      f.push([lx, 1, lz, B.CRATE]); if (hash2(lx, lz, 7) > 0.5) f.push([lx, 2, lz, B.BARREL]);
    }
    f.push([Math.floor(w / 2), 3, 1, B.LANTERN]);
    m.l.spots.push([Math.floor(w / 2), 1, 1]);
    m.l.work = [Math.floor(w / 2), 1, 1];
  },
  den(w, d, f, m) {
    LAYOUTS.home(w, d, f, m);
    // the crates go by the table, not on the spot where the second sleeper stands to climb into bed
    f.push([w - 2, 1, 3, B.CRATE], [w - 2, 2, 3, B.CRATE], [w - 3, 1, 1, B.BARREL]);
    m.l.work = [Math.floor(w / 2), 1, d - 3];
  },
  empty(w, d, f, m) { m.l.spots.push([Math.floor(w / 2), 1, Math.floor(d / 2)]); },
  // the stable: four stalls along the back wall with a manger of hay in each, the stablemaster's cot by the door,
  // oats and tack
  stable(w, d, f, m) {
    for (let lx = 1; lx < w - 1; lx++) {
      const div = (lx - 1) % 3 === 2;
      if (div) for (let lz = d - 4; lz <= d - 2; lz++) f.push([lx, 1, lz, B.FENCE]);
      else f.push([lx, 1, d - 2, B.HAY]);
    }
    f.push([w - 2, 1, 1, B.BED], [w - 3, 1, 1, B.BED]);
    m.l.beds.push({ bed: [w - 2, 1, 1], stand: [w - 2, 1, 2] });
    f.push([1, 1, 1, B.SACKS], [1, 1, 2, B.SACKS], [2, 1, 1, B.BARREL], [1, 1, 3, B.CHEST]);
    m.l.chests.push([1, 1, 3]);
    f.push([Math.floor(w / 2), 3, 2, B.LANTERN]);
    m.l.work = [3, 1, 2];
    m.l.customer = [Math.floor(w / 2), 1, 1];
    m.l.spots.push([Math.floor(w / 2) + 1, 1, 2]);
  },
  shopfront(w, d, f, m) { m.l.spots.push([Math.floor(w / 2), 1, 1]); m.l.customer = [Math.floor(w / 2), 1, 2]; m.l.work = [Math.floor(w / 2) - 1, 1, d - 3]; },
};

// A building of more than one storey: for each floor above the ground, a stair up along an inside wall (world/stairs.js:
// four cells of small treads, the last of them where the floor above opens; in the wood or the stone of the house's
// floors) with a banister down its open side, a hole in that floor over it with a balustrade round it, and
// the room up there furnished: a bedroom in a home, a store room anywhere else. Where no stair fits the floor is left
// out, and the room below goes up to the roof. Returns the floors that have no stair (none, if all of them do).
const STAIR_WALLS = (w, d) => [ // a line of cells along each inside wall: [cells, the way into the room]
  [Array.from({ length: w - 2 }, (_, i) => [1 + i, d - 2]), [0, -1]], [Array.from({ length: d - 2 }, (_, i) => [1, d - 2 - i]), [1, 0]],
  [Array.from({ length: d - 2 }, (_, i) => [w - 2, d - 2 - i]), [-1, 0]], [Array.from({ length: w - 2 }, (_, i) => [1 + i, 1]), [0, 1]],
];
function addStairs(w, d, floors, kind, furn, m, doorX, burnable, floor = B.PLANKS) {
  const stone = floor !== B.PLANKS && floor !== B.DARK_PLANKS;
  const k = (x, y, z) => `${x},${y},${z}`, taken = new Set(), noStair = [];
  for (const [lx, ly, lz, b] of furn) if (b) taken.add(k(lx, ly, lz));
  // where the people of the house stand (in bed, at work, at table), and the way in from the door
  const keep = new Set();
  const anchors = [...m.l.beds.map((b) => b.stand), ...m.l.spots, m.l.work, m.l.customer, m.l.master, m.l.boardStand, ...(m.l.rooms || []).map((r) => r.stand)];
  for (const a of anchors) if (a) keep.add(`${a[0]},${a[2]}`);
  for (let lz = 1; lz <= 2; lz++) for (let lx = doorX - 1; lx <= doorX + 1; lx++) keep.add(`${lx},${lz}`);
  // a house may become a guild's base, and then a stair goes down from its floor at the door's column toward the
  // back (undercroftPlan): the stair up keeps off it
  if (kind === 'home' || kind === 'den') for (let lz = d - 5; lz <= d - 2; lz++) for (const lx of [doorX, doorX + 1]) keep.add(`${lx},${lz}`);
  const inside = (x, z) => x >= 1 && x <= w - 2 && z >= 1 && z <= d - 2;
  let comeIn = null; // where the stair below lands you, on the floor above it
  for (let L = 1; L < floors; L++) {
    const y0 = (L - 1) * 4; // the floor this stair starts from (its top is y0, you stand at y0 + 1)
    const free = (x, z) => inside(x, z) && !(L === 1 && keep.has(`${x},${z}`)) && [1, 2, 3].every((dy) => !taken.has(k(x, y0 + dy, z)));
    const walk = (x, z) => inside(x, z) && !taken.has(k(x, y0 + 1, z)) && !taken.has(k(x, y0 + 2, z));
    // where you can walk on this floor from where you come onto it (the door, or the stair below), around `shut`
    const reach = (shut) => {
      const seen = new Set(), q = [L === 1 ? [doorX, 1] : comeIn];
      while (q.length) {
        const [x, z] = q.pop(), key = `${x},${z}`;
        if (seen.has(key) || !walk(x, z) || shut.has(key)) continue;
        seen.add(key);
        q.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]);
      }
      return seen;
    };
    // the places people need to get to (where they stand to sleep, work or sit; beside a chest) stay in reach
    const before = reach(new Set());
    const nb = ([x, , z]) => [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]].map(([a, c]) => `${a},${c}`);
    const keepNeeded = L === 1 ? [...keep].filter((c) => before.has(c)) : [];
    const chestsNeeded = m.l.chests.filter((c) => c[1] === y0 + 1 && nb(c).some((q) => before.has(q)));
    // (first a flight you come at from its foot; failing that one whose foot is in a corner: its first treads are then
    // open to the room beside them, with no banister)
    let found = null;
    for (const foot of [true, false]) for (const [line, [nx, nz]] of STAIR_WALLS(w, d)) {
      if (found) break;
      for (const dir of [1, -1]) {
        const cells = dir > 0 ? line : [...line].reverse();
        for (let i = 0; i + 3 < cells.length && !found; i++) {
          const steps = cells.slice(i, i + 3), land = cells[i + 3], prev = cells[i - 1], side = [steps[0][0] + nx, steps[0][1] + nz];
          if (!steps.every(([x, z]) => free(x, z)) || !inside(...land)) continue;
          const shut = new Set(steps.map(([x, z]) => `${x},${z}`)), after = reach(shut);
          const ok = (c) => c && after.has(`${c[0]},${c[1]}`) && !taken.has(k(c[0], y0 + 3, c[1])); // with headroom to step up
          if (!ok(foot ? prev : side)) continue;
          if (keepNeeded.every((c) => after.has(c)) && chestsNeeded.every((c) => nb(c).some((q) => after.has(q)))) found = { steps, land, prev, nx, nz, foot };
        }
        if (found) break;
      }
      if (found) break;
    }
    if (!found) { noStair.push(L); continue; }
    const { steps, land, prev, nx, nz, foot } = found;
    comeIn = land;
    // (a way up in the house's own directions: building() turns it with the house)
    const up1 = { stair: [land[0] - steps[2][0], land[1] - steps[2][1]], stone };
    furn.push([land[0], y0 + 4, land[1], up1]); // the last treads, where the floor above opens
    steps.forEach(([x, z], i) => {
      for (let dy = 1; dy <= i; dy++) { furn.push([x, y0 + dy, z, stone ? floor : B.STAIR_SIDE]); taken.add(k(x, y0 + dy, z)); }
      furn.push([x, y0 + i + 1, z, up1]); taken.add(k(x, y0 + i + 1, z));
      furn.push([x, y0 + 4, z, 0]); // the hole in the floor above
      if (i || foot) furn.push([x, y0 + i + 2, z, B.STAIR_RAIL]); // and the banister beside you
      for (let dy = 5; dy <= 7; dy++) taken.add(k(x, y0 + dy, z));
    });
    // the balustrade round the hole, upstairs: along its open side and across its end
    for (const [x, z] of [...steps.map(([x, z]) => [x + nx, z + nz]), ...(prev ? [prev] : [])]) if (inside(x, z)) { furn.push([x, y0 + 5, z, B.BANISTER]); taken.add(k(x, y0 + 5, z)); }
    // and keep the landing, and the floor round it, clear to walk off the stair
    const up = y0 + 4;
    const clear = new Set([[land[0], land[1]], [land[0] + nx, land[1] + nz], ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [land[0] + a, land[1] + b])].map(([x, z]) => `${x},${z}`));
    const room = (x, z) => inside(x, z) && !clear.has(`${x},${z}`) && !taken.has(k(x, up + 1, z)) && !taken.has(k(x, up + 2, z));
    const put = (x, z, b, h = 1) => { for (let dy = 1; dy <= h; dy++) { furn.push([x, up + dy, z, b]); taken.add(k(x, up + dy, z)); } };
    // the room up there, in its corners and along its walls
    const spots = [[1, d - 2], [w - 2, d - 2], [1, 1], [w - 2, 1], [Math.floor(w / 2), d - 2], [1, Math.floor(d / 2)], [w - 2, Math.floor(d / 2)]];
    if (kind === 'home' || kind === 'den') {
      for (const [[ax, az], [bx, bz]] of [[[1, d - 2], [2, d - 2]], [[w - 2, d - 2], [w - 3, d - 2]], [[w - 2, 1], [w - 3, 1]], [[1, 1], [2, 1]], [[1, d - 2], [1, d - 3]], [[w - 2, d - 2], [w - 2, d - 3]]]) {
        if (room(ax, az) && room(bx, bz) && room(ax + (ax === 1 ? 1 : -1), az + (az === 1 ? 1 : -1))) { put(ax, az, B.BED); put(bx, bz, B.BED); break; }
      }
      const want = [[B.CHEST, 1], [B.TABLE, 1], [B.BOOKSHELF, 2], [B.POTS, 1]];
      for (const [x, z] of spots) { if (!want.length) break; if (room(x, z)) { const [b, h] = want.shift(); put(x, z, b, h); if (b === B.CHEST && !burnable) m.l.chests.push([x, up + 1, z]); } } // (a burned house has no floor up there)
    } else {
      const want = [[B.CRATE, 2], [B.BARREL, 1], [B.SACKS, 1], [B.CHEST, 1], [B.BOOKSHELF, 2], [B.CRATE, 1]];
      for (const [x, z] of spots) { if (!want.length) break; if (room(x, z)) { const [b, h] = want.shift(); put(x, z, b, h); if (b === B.CHEST && !burnable) m.l.chests.push([x, up + 1, z]); } } // (a burned house has no floor up there)
    }
    if (!taken.has(k(Math.floor(w / 2), up + 3, Math.floor(d / 2)))) furn.push([Math.floor(w / 2), up + 3, Math.floor(d / 2), B.LANTERN]);
  }
  return noStair;
}

// A building: walls, floors, windows, door, gable roof and an interior layout.
export function building(o) {
  const { x, z, y, w, d, rot = 0, floors = 1, style = 'village', kind = 'home', id, place } = o;
  const F = frame(x, y, z, w, d, rot);
  const mat = STYLES[style];
  const Hh = floors * 4;
  const doorX = Math.floor(w / 2);
  const furn = [];
  const m = { l: { beds: [], chests: [], spots: [] } };
  (LAYOUTS[kind] || LAYOUTS.home)(w, d, furn, m);
  if (floors > 1) for (const f of furn) if (f[3] === B.LANTERN && f[1] === 4) f[1] = 3; // a lamp hangs under the floor above, not in a hole in it
  const open = floors > 1 ? addStairs(w, d, floors, kind, furn, m, doorX, !!o.burnFlag, mat.floor) : []; // floors left out: no stair fits
  for (const f of furn) if (f[3]?.stair) { const a = F.pt(0, 0, 0), b = F.pt(f[3].stair[0], 0, f[3].stair[1]); f[3] = stairTo(b.x - a.x, b.z - a.z, f[3].stone); }
  const P = (a) => (a ? F.pt(a[0], a[1], a[2]) : null);
  const meta = {
    id, kind, place, style, rot, w, d, floors, zone: o.zone, ox: x, oy: y, oz: z,
    door: F.pt(doorX, 1, -1), inside: F.pt(doorX, 1, 1),
    center: F.pt(doorX, 1, Math.floor(d / 2)),
    beds: m.l.beds.map((b) => ({ bed: P(b.bed), stand: P(b.stand) })),
    chests: m.l.chests.map(P), spots: m.l.spots.map(P),
    work: P(m.l.work), customer: P(m.l.customer), master: P(m.l.master),
    board: P(m.l.board), boardStand: P(m.l.boardStand),
    rooms: (m.l.rooms || []).map((r) => ({ bed: P(r.bed), stand: P(r.stand), chest: P(r.chest) })),
    stations: (m.l.stations || []).map((s) => ({ ...P(s), type: s[3] })),
    bbox: F.bbox(1, Hh + Math.ceil(d / 2) + 3), noStair: open,
    burnFlag: o.burnFlag, rebuildFlag: o.rebuildFlag,
  };
  const paint = (p, flags) => {
    const burned = o.burnFlag && flags[o.burnFlag] && !(o.rebuildFlag && flags[o.rebuildFlag]);
    const hole = (lx, ly, lz) => burned && hash3(F.pt(lx, ly, lz).x, ly, F.pt(lx, ly, lz).z, 99) < 0.35 + ly * 0.08;
    for (let lx = 0; lx < w; lx++) for (let lz = 0; lz < d; lz++) {
      for (let ly = -4; ly < 0; ly++) { const b = F.get(p, lx, ly, lz); if (b === 0 || b === B.WATER || ly === -1) F.set(p, lx, ly, lz, mat.found); }
      F.set(p, lx, 0, lz, burned && (lx + lz) % 3 === 0 ? B.CHARRED : mat.floor);
      const edge = lx === 0 || lz === 0 || lx === w - 1 || lz === d - 1;
      const corner = (lx === 0 || lx === w - 1) && (lz === 0 || lz === d - 1);
      for (let ly = 1; ly <= Hh + 1; ly++) {
        let b = 0;
        if (ly <= Hh && edge) {
          if (corner) b = mat.corner;
          else if (ly % 4 === 0) b = mat.beam;
          else if (ly === 1 && style !== 'village') b = mat.base;
          else if (mat.posts && ((lz === 0 || lz === d - 1) ? lx % 4 === 0 : lz % 4 === 0)) b = mat.corner;
          else b = mat.wall;
          const along = lz === 0 || lz === d - 1 ? lx : lz;
          if (ly % 4 === 2 && !corner && along % 3 === 1 && !(lz === 0 && Math.abs(lx - doorX) <= 1)) b = burned ? 0 : B.GLASS;
          if (burned && b) b = hole(lx, ly, lz) ? 0 : B.CHARRED;
        } else if (ly < Hh && ly % 4 === 0 && !open.includes(ly / 4)) b = burned ? 0 : mat.floor;
        F.set(p, lx, ly, lz, b);
      }
    }
    F.set(p, doorX, 1, 0, 0); F.set(p, doorX, 2, 0, 0);
    if (style !== 'village' && style !== 'slum' && !burned) F.set(p, doorX, 3, -1, B.LANTERN);
    // Gable roof running along lx.
    if (mat.roof) {
      for (let i = 0; ; i++) {
        const fz = -1 + i, bz = d - i;
        if (fz > bz) break;
        const ry = Hh + 1 + i;
        for (let lx = -1; lx <= w; lx++) {
          for (const rz of fz === bz ? [fz] : [fz, bz]) {
            if (burned && hash2(F.pt(lx, ry, rz).x, F.pt(lx, ry, rz).z, 5) < 0.7) continue;
            F.set(p, lx, ry, rz, mat.roof);
          }
        }
        for (let rz = fz + 1; rz <= bz - 1; rz++) for (const gx of [0, w - 1]) if (!burned || !hole(gx, ry, rz)) F.set(p, gx, ry, rz, burned ? B.CHARRED : mat.gable);
        for (let lx = 1; lx < w - 1; lx++) for (let rz = fz + 1; rz <= bz - 1; rz++) F.set(p, lx, ry, rz, 0);
      }
    }
    if (!burned) for (const [lx, ly, lz, b] of furn) F.set(p, lx, ly, lz, b);
  };
  return { id, bbox: meta.bbox, paint, meta };
}

function rotToward(x, z, tx, tz) {
  const dx = tx - x, dz = tz - z;
  if (Math.abs(dx) > Math.abs(dz)) return dx > 0 ? 1 : 3;
  return dz > 0 ? 2 : 0;
}
// Place a w x d building centred on (cx, cz) facing the point (tx, tz).
function placed(o) {
  const rot = o.rot ?? rotToward(o.cx, o.cz, o.tx, o.tz);
  const sx = rot % 2 === 0 ? o.w : o.d, sz = rot % 2 === 0 ? o.d : o.w;
  return building({ ...o, rot, x: Math.round(o.cx - sx / 2), z: Math.round(o.cz - sz / 2) });
}

// --- E-Rantel -------------------------------------------------------------------------------------
export const ER = {
  cx: PLACES.erantel.x, cz: PLACES.erantel.z,
  walls: [{ rx: 118, rz: 94, h: 12 }, { rx: 80, rz: 64, h: 10 }, { rx: 42, rz: 34, h: 8 }],
  cemetery: { x0: 644, z0: 660, x1: 676, z1: 692 },
  market: { x: 795, z: 688 },
};
export function ellSD(x, z, rx, rz, cx = ER.cx, cz = ER.cz) {
  const dx = x - cx, dz = z - cz;
  const e = Math.sqrt((dx * dx) / (rx * rx) + (dz * dz) / (rz * rz));
  if (e < 1e-6) return -Math.min(rx, rz);
  const gx = dx / (rx * rx) / e, gz = dz / (rz * rz) / e;
  return (e - 1) / Math.hypot(gx, gz);
}
export function erZone(x, z) {
  const [o, m, i] = ER.walls;
  if (ellSD(x, z, o.rx, o.rz) > 0) return -1;
  if (ellSD(x, z, i.rx, i.rz) < 0) return 0;
  if (ellSD(x, z, m.rx, m.rz) < 0) return 1;
  return 2;
}

function erantelPlan(out) {
  const base = PLACES.erantel.base;
  const { cx, cz } = ER;
  const towers = [];
  ER.walls.forEach((wl, wi) => {
    const n = wi === 0 ? 16 : wi === 1 ? 12 : 8;
    for (let k = 0; k < n; k++) {
      const a = ((k + 0.5) / n) * Math.PI * 2;
      towers.push({ x: Math.round(cx + Math.cos(a) * (wl.rx - 1.5)), z: Math.round(cz + Math.sin(a) * (wl.rz - 1.5)), h: wl.h + 4, r: 3 });
    }
    for (const [gx, gz] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const tx = cx + gx * (wl.rx - 1.5), tz = cz + gz * (wl.rz - 1.5);
      for (const s of [-1, 1]) towers.push({ x: Math.round(tx + (gz ? s * 6 : 0)), z: Math.round(tz + (gx ? s * 6 : 0)), h: wl.h + 6, r: 2, gate: wi });
    }
  });
  ER.towers = towers;
  const [ow] = ER.walls;
  // Ground, avenues, walls, towers, gates and banners, painted column by column.
  out.push({
    id: 'erantel_base', bbox: [cx - ow.rx - 2, 0, cz - ow.rz - 2, cx + ow.rx + 2, H - 1, cz + ow.rz + 2],
    paint(p, flags) {
      const sorc = !!flags['erantel.sorcerer'];
      p.cols(cx - ow.rx - 2, cz - ow.rz - 2, cx + ow.rx + 2, cz + ow.rz + 2, (x, z) => {
        const sdO = ellSD(x, z, ow.rx, ow.rz);
        if (sdO > 0.5) return;
        const avenue = Math.abs(x - cx) <= 3 || Math.abs(z - cz) <= 3;
        const zone = erZone(x, z);
        let ground = zone === 2 ? B.PATH : B.COBBLE;
        if (avenue) ground = B.COBBLE;
        p.set(x, base, z, ground);
        for (let y = base + 1; y < base + 30; y++) p.set(x, y, z, 0);
        // walls
        ER.walls.forEach((wl, wi) => {
          const sd = ellSD(x, z, wl.rx, wl.rz);
          if (sd > -3 && sd <= 0.5) {
            const gate = avenue;
            for (let y = base + 1; y <= base + wl.h; y++) {
              if (gate && y <= base + 6) continue;
              p.set(x, y, z, sd > -1 && y > base + wl.h - 2 ? B.STONEBRICK : y === base + 1 ? B.COBBLE : B.STONEBRICK);
            }
            if (sd > -1.2 && (x + z) % 2 === 0) p.set(x, base + wl.h + 1, z, B.STONEBRICK);
            if (gate) p.set(x, base, z, B.COBBLE);
          }
        });
        for (const t of towers) {
          if (Math.abs(x - t.x) <= t.r && Math.abs(z - t.z) <= t.r) {
            const edge = Math.abs(x - t.x) === t.r || Math.abs(z - t.z) === t.r;
            for (let y = base + 1; y <= base + t.h; y++) p.set(x, y, z, edge || y === base + t.h ? B.STONEBRICK : 0);
            if (edge && (x + z) % 2 === 0) p.set(x, base + t.h + 1, z, B.STONEBRICK);
            if (t.gate !== undefined && edge && (Math.abs(x - cx) <= 3 || Math.abs(z - cz) <= 3) === false) {
              const outward = ellSD(x, z, ER.walls[t.gate].rx, ER.walls[t.gate].rz) > -0.5;
              if (outward) for (let y = base + t.h - 5; y <= base + t.h - 2; y++) p.set(x, y, z, sorc ? B.BANNER_AINZ : B.BANNER_KING);
            }
          }
        }
        // lamp posts along the avenues
        const onX = Math.abs(x - cx) === 5 && (z - cz) % 12 === 6, onZ = Math.abs(z - cz) === 5 && (x - cx) % 12 === 6;
        if ((onX || onZ) && sdO < -4 && zone >= 0) {
          let clear = true;
          ER.walls.forEach((wl) => { if (Math.abs(ellSD(x, z, wl.rx, wl.rz) + 1.5) < 3) clear = false; });
          if (clear) { for (let y = base + 1; y <= base + 3; y++) p.set(x, y, z, B.DARK_PLANKS); p.set(x, base + 4, z, B.LANTERN); }
        }
      });
    },
  });

  // Cemetery with a mausoleum hiding a crypt (used by the Zurrernorn plot).
  const cm = ER.cemetery;
  const mx = Math.round((cm.x0 + cm.x1) / 2), mz = Math.round((cm.z0 + cm.z1) / 2) - 4;
  const cryptY = base - 7;
  out.push({
    id: 'erantel_cemetery', bbox: [cm.x0, cryptY - 2, cm.z0, cm.x1, base + 12, cm.z1],
    paint(p) {
      p.cols(cm.x0, cm.z0, cm.x1, cm.z1, (x, z) => {
        const edge = x === cm.x0 || x === cm.x1 || z === cm.z0 || z === cm.z1;
        p.set(x, base, z, B.GRASS);
        if (edge && !(z === cm.z1 && Math.abs(x - mx) <= 1)) { p.set(x, base + 1, z, B.COBBLE); p.set(x, base + 2, z, (x + z) % 2 ? B.COBBLE : 0); }
        else if (!edge && (x - cm.x0) % 3 === 1 && (z - cm.z0) % 4 === 2 && Math.abs(x - mx) > 5) p.set(x, base + 1, z, B.TOMBSTONE);
      });
      // mausoleum 7x7
      p.box(mx - 3, base + 1, mz - 3, mx + 3, base + 6, mz + 3, B.STONEBRICK);
      p.box(mx - 2, base + 1, mz - 2, mx + 2, base + 5, mz + 2, 0);
      p.box(mx - 4, base + 7, mz - 4, mx + 4, base + 7, mz + 4, B.ROOF_SLATE);
      p.box(mx - 1, base + 1, mz + 3, mx + 1, base + 3, mz + 3, 0);
      // stairs down to the crypt, then the crypt chamber
      for (let i = 0; i <= 6; i++) p.box(mx - 1, base - i, mz + 1 - i, mx + 1, base + 3 - i, mz + 1 - i, 0);
      p.box(mx - 1, cryptY - 1, mz - 6, mx + 1, cryptY - 1, mz + 1, B.STONEBRICK);
      for (let i = -1; i <= 6; i++) for (let x = mx - 1; x <= mx + 1; x++) step(p, x, base - i - 1, mz + 1 - i, 0, 1);
      for (let i = 0; i <= 3; i++) for (const x of [mx - 2, mx + 2]) guard(p, x, base + 1, mz + 1 - i);
      p.box(mx - 5, cryptY, mz - 14, mx + 5, cryptY + 4, mz - 6, 0);
      p.box(mx - 5, cryptY - 1, mz - 14, mx + 5, cryptY - 1, mz - 6, B.BLOODSTONE);
      p.set(mx, cryptY, mz - 13, B.ALTAR); p.set(mx - 4, cryptY + 3, mz - 10, B.LANTERN); p.set(mx + 4, cryptY + 3, mz - 10, B.LANTERN);
      p.set(mx - 3, cryptY, mz - 13, B.BONE); p.set(mx + 3, cryptY, mz - 12, B.BONE);
    },
  });
  out.meta.cemetery = { gate: { x: mx, y: base + 1, z: cm.z1 + 1 }, mausoleum: { x: mx, y: base + 1, z: mz + 4 }, crypt: { x: mx, y: cryptY, z: mz - 10 }, center: { x: mx, y: base + 1, z: mz + 8 } };

  // Market square stalls.
  const mk = ER.market;
  // (the south row's west end is under the inner wall's east gate tower, so that row's third stall stands out on the
  // strip of street east of the square, before the middle wall's tower; the herb stall, stall 3, has the square's
  // south-east corner, which a third food stall used to have)
  const stalls = [];
  for (const [ox, oz] of [[-8, -6], [0, -6], [8, -6], [8, 6], [0, 6], [20, 6]]) stalls.push({ x: mk.x + ox, z: mk.z + oz });
  out.push({
    id: 'erantel_market', bbox: [mk.x - 14, base, mk.z - 12, mk.x + 23, base + 6, mk.z + 12],
    paint(p) {
      p.cols(mk.x - 13, mk.z - 11, mk.x + 13, mk.z + 11, (x, z) => p.set(x, base, z, (x + z) % 5 === 0 ? B.STONEBRICK : B.COBBLE));
      for (const s of stalls) {
        for (const [dx, dz] of [[-2, -1], [2, -1], [-2, 1], [2, 1]]) for (let y = base + 1; y <= base + 3; y++) p.set(s.x + dx, y, s.z + dz, B.LOG);
        p.box(s.x - 2, base + 4, s.z - 1, s.x + 2, base + 4, s.z + 1, (s.x + s.z) % 2 ? B.CLOTH_GREEN : B.WOOL_RED);
        p.box(s.x - 1, base + 1, s.z, s.x + 1, base + 1, s.z, B.CRATE);
        p.set(s.x, base + 1, s.z, (s.x + s.z) % 3 ? B.SACKS : B.POTS);
        p.set(s.x + 1, base + 2, s.z, B.BARREL);
      }
      // the fountain: a stone basin of water round a pillar with a lantern on top
      p.box(mk.x - 2, base + 1, mk.z - 2, mk.x + 2, base + 1, mk.z + 2, B.STONEBRICK);
      p.box(mk.x - 1, base + 1, mk.z - 1, mk.x + 1, base + 1, mk.z + 1, B.WATER);
      p.set(mk.x, base + 1, mk.z, B.STONEBRICK); p.set(mk.x, base + 2, mk.z, B.STONEBRICK); p.set(mk.x, base + 3, mk.z, B.LANTERN);
      // the barber's chair east of the fountain (rpg/barber.js), with a barrel of water beside it
      p.set(mk.x + 9, base + 1, mk.z, B.CHAIR); p.set(mk.x + 9, base + 1, mk.z + 1, B.BARREL);
    },
  });
  // The shopfront you can buy (rpg/careers.js er_shop) stands on the strip of street east of the square, facing it.
  out.addBuilding([building({ id: 'er_shopfront', kind: 'shopfront', place: 'erantel', zone: 1, style: 'townslate', x: mk.x + 15, z: mk.z - 7, y: base, w: 9, d: 7, rot: 3 })]);
  out.meta.market = { stalls: stalls.map((s) => ({ work: { x: s.x, y: base + 1, z: s.z + (s.z < mk.z ? -1 : 1) }, customer: { x: s.x, y: base + 1, z: s.z + (s.z < mk.z ? 2 : -2) } })), center: { x: mk.x, y: base + 1, z: mk.z + 3 },
    barber: { work: { x: mk.x + 10, y: base + 1, z: mk.z }, chair: { x: mk.x + 9, y: base + 1, z: mk.z } } };

  // Lots.
  const lots = [];
  const cmb = ER.cemetery;
  for (let ix = -9; ix <= 8; ix++) for (let iz = -7; iz <= 6; iz++) {
    const x0 = ix >= 0 ? cx + 5 + ix * 14 : cx - 16 + (ix + 1) * 14;
    const z0 = iz >= 0 ? cz + 5 + iz * 14 : cz - 16 + (iz + 1) * 14;
    const cs = [[x0 - 1, z0 - 1], [x0 + 11, z0 - 1], [x0 - 1, z0 + 11], [x0 + 11, z0 + 11]];
    const sd = (wl) => cs.map(([x, z]) => ellSD(x, z, wl.rx, wl.rz));
    const so = sd(ER.walls[0]), sm = sd(ER.walls[1]), si = sd(ER.walls[2]);
    if (so.some((v) => v > -5)) continue;
    let zone = -1;
    if (si.every((v) => v < -3)) zone = 0;
    else if (si.every((v) => v > 2) && sm.every((v) => v < -3)) zone = 1;
    else if (sm.every((v) => v > 2)) zone = 2;
    if (zone < 0) continue;
    if (x0 + 12 > cmb.x0 - 2 && x0 - 2 < cmb.x1 + 2 && z0 + 12 > cmb.z0 - 2 && z0 - 2 < cmb.z1 + 2) continue;
    if (Math.abs(x0 + 5 - mk.x) < 20 && Math.abs(z0 + 5 - mk.z) < 18) continue;
    let towerHit = false;
    for (const t of towers) if (t.x + t.r + 1 >= x0 - 1 && t.x - t.r - 1 <= x0 + 11 && t.z + t.r + 1 >= z0 - 1 && t.z - t.r - 1 <= z0 + 11) towerHit = true;
    if (towerHit) continue;
    lots.push({ x0, z0, cx: x0 + 5, cz: z0 + 5, zone, used: false });
  }
  const specials = [
    { kind: 'guild', id: 'er_guild', zone: 1, at: [760, 668], w: 11, d: 11, style: 'stone' },
    { kind: 'inn', id: 'er_inn_copper', zone: 1, at: [722, 668], w: 13, d: 11, style: 'town' },
    { kind: 'inn', id: 'er_inn_silver', zone: 1, at: [772, 730], w: 13, d: 11, style: 'noble', floors: 2 },
    { kind: 'temple', id: 'er_temple', zone: 1, at: [716, 730], w: 9, d: 11, style: 'stone' },
    { kind: 'apothecary', id: 'er_bareare', zone: 1, at: [702, 712], w: 9, d: 9, style: 'town' },
    { kind: 'smithy', id: 'er_smithy', zone: 1, at: [800, 662], w: 9, d: 9, style: 'stone' },
    { kind: 'shop', id: 'er_general', zone: 1, at: [716, 684], w: 9, d: 9, style: 'town' },
    { kind: 'magic', id: 'er_magicguild', zone: 1, at: [790, 738], w: 11, d: 11, style: 'stone', floors: 2 },
    { kind: 'shop', id: 'er_armory', zone: 1, at: [810, 690], w: 9, d: 9, style: 'townslate' },
    { kind: 'home', id: 'er_forsale_a', zone: 1, at: [700, 740], w: 9, d: 9, style: 'town', floors: 2 },
    { kind: 'home', id: 'er_forsale_b', zone: 2, at: [700, 790], w: 9, d: 9, style: 'town' },
    { kind: 'hall', id: 'er_hall', zone: 0, at: [758, 690], w: 11, d: 11, style: 'noble', floors: 2 },
    { kind: 'warehouse', id: 'er_granary', zone: 0, at: [730, 712], w: 11, d: 9, style: 'stone' },
    { kind: 'barracks', id: 'er_barracks_n', zone: 2, at: [722, 622], w: 11, d: 9, style: 'stone' },
    { kind: 'barracks', id: 'er_barracks_e', zone: 2, at: [838, 676], w: 11, d: 9, style: 'stone' },
    { kind: 'den', id: 'er_den', zone: 2, at: [830, 752], w: 8, d: 8, style: 'slum' },
    { kind: 'warehouse', id: 'er_warehouse', zone: 2, at: [850, 712], w: 11, d: 9, style: 'townslate' },
  ];
  for (const s of specials) {
    let best = null, bd = 1e9;
    for (const l of lots) if (!l.used && l.zone === s.zone) { const dd = Math.hypot(l.cx - s.at[0], l.cz - s.at[1]); if (dd < bd) { bd = dd; best = l; } }
    if (!best) continue;
    best.used = true;
    out.addBuilding(lotBuilding(best, s, base));
  }
  let n = 0;
  for (const l of lots) {
    if (l.used) continue;
    l.used = true;
    const hsh = hash2(l.x0, l.z0, 17);
    if (l.zone === 2 && hsh < 0.12) { // training yard / garden
      out.push({ id: 'er_yard_' + n++, bbox: [l.x0, base, l.z0, l.x0 + 10, base + 3, l.z0 + 10], paint(p) { p.cols(l.x0, l.z0, l.x0 + 10, l.z0 + 10, (x, z) => { p.set(x, base, z, B.GRASS); if ((x - l.x0) % 4 === 1 && (z - l.z0) % 4 === 1) { p.set(x, base + 1, z, B.LOG); p.set(x, base + 2, z, B.HAY); } }); } });
      continue;
    }
    const w = 7 + Math.floor(hash2(l.x0, l.z0, 3) * 4), d = 7 + Math.floor(hash2(l.x0, l.z0, 4) * 4);
    const style = l.zone === 0 ? 'noble' : l.zone === 1 ? (hsh < 0.5 ? 'town' : 'townslate') : (hsh < 0.4 ? 'slum' : 'town');
    const floors = l.zone < 2 && hash2(l.x0, l.z0, 9) < 0.55 ? 2 : 1;
    const kind = l.zone === 2 && hash2(l.x0, l.z0, 11) < 0.15 ? 'warehouse' : 'home';
    out.addBuilding(lotBuilding(l, { kind, id: 'er_house_' + n++, zone: l.zone, w, d, style, floors }, base));
  }
}
function lotBuilding(l, s, base) {
  const { cx, cz } = ER;
  const dxA = Math.abs(l.cx - cx), dzA = Math.abs(l.cz - cz);
  let rot;
  if (dxA < dzA) rot = l.cx > cx ? 3 : 1; else rot = l.cz > cz ? 0 : 2;
  const w = Math.min(s.w, 11), d = Math.min(s.d, 11);
  const sx = rot % 2 === 0 ? w : d, sz = rot % 2 === 0 ? d : w;
  const b = building({ ...s, place: 'erantel', zone: l.zone, rot, w, d, y: base, x: l.x0 + Math.floor((11 - sx) / 2), z: l.z0 + Math.floor((11 - sz) / 2) });
  const yard = { id: s.id + '_yard', bbox: [l.x0, base, l.z0, l.x0 + 10, base, l.z0 + 10], paint(p) { p.cols(l.x0, l.z0, l.x0 + 10, l.z0 + 10, (x, z) => p.set(x, base, z, l.zone === 2 ? B.GRASS : B.PATH)); } };
  return [yard, b];
}

// The ladder of plates that stands on an arena's sand (#412): use any of its three blocks for the Ranked Ladder.
export function ladderAt(out, L, arena) { for (let k = 0; k < 3; k++) out.interact.set(`${L.x},${L.y + k},${L.z}`, { type: 'ladder', arena }); }

// --- The Proving Ground: E-Rantel's old amphitheatre outside the West Gate (rpg/arena.js; invented) --------
// An oval of rough stone on ground levelled for it: a sand floor inside a podium wall, four tiers of seats, an
// outer wall with banners of the Kingdom. A tunnel through the north side leads from the lane off the West Road
// onto the sand, where the Master of the Ring keeps his booth; stairs on the east and west climb into the stands.
export const PROVING = { x: PLACES.proving.x, z: PLACES.proving.z, rx: 20, rz: 15, qf: 0.58, qp: 0.64, qs: 0.92 };
const provQ = (x, z) => Math.hypot((x - PROVING.x) / PROVING.rx, (z - PROVING.z) / PROVING.rz);
function provTop(base, q) { // the top solid block of the stands at this distance out (null: the open floor or outside)
  const P = PROVING;
  if (q < P.qf || q >= 1) return null;
  if (q < P.qp) return base + 2;
  if (q < P.qs) return base + 3 + Math.min(3, Math.floor((q - P.qp) / ((P.qs - P.qp) / 4)));
  return base + 8;
}
const provLadder = (base) => ({ x: PROVING.x, y: base + 1, z: PROVING.z + Math.floor(PROVING.rz * PROVING.qf) });
function provingPlan(out) {
  const P = PROVING, base = PLACES.proving.base, x0 = P.x - P.rx - 2, x1 = P.x + P.rx + 2, z0 = P.z - P.rz - 2, z1 = P.z + P.rz + 2;
  const lane = { z0: Math.round(roadZ(P.x)) + 2, z1: P.z - P.rz }; // from the West Road down to the north gate
  out.push({
    id: 'proving_ground', bbox: [x0, base - 4, Math.min(z0, lane.z0 - 1), x1, base + 12, z1],
    paint(p) {
      p.cols(x0, z0, x1, z1, (x, z) => {
        const dx = x - P.x, dz = z - P.z, q = provQ(x, z);
        if (q >= 1.08) return;
        for (let y = base - 4; y < base; y++) p.set(x, y, z, B.DIRT);
        for (let y = base + 1; y <= base + 12; y++) p.set(x, y, z, 0);
        if (q >= 1) { p.set(x, base, z, B.PATH); return; } // a trodden ring round the outside
        const T = provTop(base, q);
        if (T == null) { p.set(x, base, z, hash2(x, z, 21) < 0.08 ? B.GRAVEL : B.SAND); return; }
        p.set(x, base, z, B.COBBLE);
        const seat = q >= P.qp && q < P.qs, facade = q >= P.qs;
        for (let y = base + 1; y <= T; y++) {
          let b = facade ? (y >= base + 7 ? B.STONEBRICK : B.COBBLE) : y === T && seat ? ((T - base) % 2 ? B.PLANKS : B.STONEBRICK) : B.STONEBRICK;
          if (facade) {
            const ang = Math.atan2(dz / P.rz, dx / P.rx), cell = ((ang + Math.PI) / (Math.PI * 2)) * 32, frac = cell - Math.floor(cell);
            if (q > 0.96 && frac > 0.25 && frac < 0.75 && y >= base + 1 && y <= base + 3) b = 0; // arches round the outside
            if (q > 0.96 && frac > 0.25 && frac < 0.75 && y === base + 4) b = B.STONEBRICK;
            if (q > 0.96 && frac < 0.1 && Math.floor(cell) % 4 === 0 && y >= base + 5 && y <= base + 6) b = B.BANNER_KING;
          }
          p.set(x, y, z, b);
        }
        if (facade && (x + z) % 2 === 0) p.set(x, base + 9, z, B.STONEBRICK);
        // the north tunnel onto the sand
        if (dz < 0 && Math.abs(dx) <= 2) {
          for (let y = base + 1; y <= base + 3; y++) p.set(x, y, z, 0);
          if (T >= base + 4) p.set(x, base + 4, z, B.STONEBRICK);
          if (Math.abs(dx) === 2 && seat && (z - P.z) % 3 === 0) p.set(x, base + 3, z, B.LANTERN);
        }
        // stairs up into the stands, east and west
        if (Math.abs(dz) <= 1 && q >= P.qp) {
          const rise = (v) => base + Math.max(0, Math.floor((1 - v) * P.rx * 0.9 + 0.2)), W = rise(q), out1 = Math.sign(dx);
          if (W < T) { if (rise(provQ(x + out1, z)) === W - 1) step(p, x, W, z, -out1, 0); else p.set(x, W, z, B.STONEBRICK); for (let y = W + 1; y <= W + 3; y++) p.set(x, y, z, 0); }
        }
      });
      // the lane from the road to the gate, levelled into whatever is there
      p.cols(P.x - 2, lane.z0, P.x + 2, lane.z1, (x, z) => {
        if (provQ(x, z) < 1.08) return;
        const top = Math.floor(heightAt(x, z));
        for (let y = Math.min(top, base) - 2; y < base; y++) p.set(x, y, z, B.DIRT);
        p.set(x, base, z, Math.abs(x - P.x) <= 1 ? B.PATH : B.GRASS);
        for (let y = base + 1; y <= Math.max(top, base) + 4; y++) p.set(x, y, z, 0);
      });
      // practice arms by the gate, a dummy and a target on the sand's edge, a lantern post at the lane's end
      const gz = P.z - Math.round(P.rz * P.qf) + 1;
      for (const s of [-4, 4]) p.set(P.x + s, base + 1, gz, B.RACK);
      // straight ahead as you come in, under the far podium: the Ranked Ladder's ladder of plates
      { const L = provLadder(base); for (let k = 0; k < 3; k++) p.set(L.x, L.y + k, L.z, B.LADDER_POST); }
      p.set(P.x - 7, base + 1, gz + 1, B.DUMMY); p.set(P.x + 7, base + 1, gz + 1, B.TARGET);
      // the Master of the Ring's booth outside the gate: a table, a stool, a chalkboard of today's card, an awning
      const bx = P.x + 4, bz = P.z - P.rz - 3;
      p.set(bx, base + 1, bz, B.TABLE); p.set(bx + 1, base + 1, bz, B.CHAIR); p.set(bx - 1, base + 1, bz, B.BOARD);
      p.box(bx - 1, base + 4, bz - 1, bx + 1, base + 4, bz + 1, B.WOOL_RED);
      for (const [ax, az] of [[bx - 1, bz - 1], [bx + 1, bz - 1], [bx - 1, bz + 1], [bx + 1, bz + 1]]) if (!(ax === bx - 1 && az === bz) && !(ax === bx + 1 && az === bz)) for (let y = base + 1; y <= base + 3; y++) p.set(ax, y, az, B.LOG);
      p.set(P.x - 3, base + 1, lane.z0 + 1, B.LOG); p.set(P.x - 3, base + 2, lane.z0 + 1, B.LOG); p.set(P.x - 3, base + 3, lane.z0 + 1, B.LANTERN);
      p.set(P.x + 3, base + 1, lane.z0 + 1, B.LOG); p.set(P.x + 3, base + 2, lane.z0 + 1, B.SIGN);
    },
  });
  out.interact.set(`${P.x + 3},${base + 2},${lane.z0 + 1}`, { type: 'sign', label: 'The Proving Ground', text: 'The Proving Ground. Bouts every day; the Master of the Ring keeps the card at his booth by the gate. Fights are to submission. The Garrison Cup every tenth day.' });
  ladderAt(out, provLadder(base), 'erantel');
  // where spectators sit: the middle tiers all round, clear of the tunnel and the stairs
  const seats = [];
  for (let k = 1; k <= 3; k++) for (let a = 0; a < 360; a += 10) {
    const q = P.qp + (k + 0.5) * (P.qs - P.qp) / 4, t = (a * Math.PI) / 180;
    const x = Math.round(P.x + Math.cos(t) * q * P.rx), z = Math.round(P.z + Math.sin(t) * q * P.rz), dx = x - P.x, dz = z - P.z;
    if ((dz < 0 && Math.abs(dx) <= 3) || Math.abs(dz) <= 2) continue;
    const T = provTop(base, provQ(x, z));
    if (T == null || T < base + 3) continue;
    if (!seats.some((s) => s.x === x && s.z === z)) seats.push({ x, y: T + 1, z });
  }
  // every place there is to sit in the four tiers, for the crowd (rpg/crowd.js seatPlan, game/stands.js)
  const stands = [];
  for (let x = P.x - P.rx; x <= P.x + P.rx; x++) for (let z = P.z - P.rz; z <= P.z + P.rz; z++) {
    const q = provQ(x, z), dx = x - P.x, dz = z - P.z;
    if (q < P.qp + 0.01 || q >= P.qs - 0.01 || (dz < 0 && Math.abs(dx) <= 3) || Math.abs(dz) <= 2) continue;
    const T = provTop(base, q);
    stands.push({ x, y: T + 1, z, r: T - base - 3 });
  }
  out.meta.arena = {
    id: 'erantel', stands, full: 120, ladder: provLadder(base), floor: { x: P.x, y: base + 1, z: P.z }, fight: { x: P.x, y: base + 1, z: P.z - 2 }, from: { x: P.x, z: P.z + 4 },
    gate: { x: P.x + 4, y: base + 1, z: P.z - P.rz - 2 }, out: { x: P.x - 2, y: base + 1, z: P.z - P.rz - 4 }, seats,
  };
}
// where the West Road runs at this x (it leaves the West Gate heading west)
function roadZ(x) { let best = 0, bd = 1e9; for (let z = 680; z <= 730; z++) { const r = roadInfo(x, z); if (r.d < bd) { bd = r.d; best = z; } } return best; }

// --- Villages ------------------------------------------------------------------------------------
function carnePlan(out) {
  const c = PLACES.carne, base = c.base;
  const houses = [
    { id: 'carne_chief', at: [470, 418], w: 9, d: 8, kind: 'home' },
    { id: 'carne_emmot', at: [497, 412], w: 7, d: 7, kind: 'home' },
    { id: 'carne_h1', at: [448, 424], w: 7, d: 7 }, { id: 'carne_h2', at: [442, 442], w: 7, d: 6, burn: true },
    { id: 'carne_h3', at: [450, 461], w: 8, d: 7 }, { id: 'carne_h4', at: [470, 466], w: 7, d: 7, burn: true },
    { id: 'carne_h5', at: [490, 462], w: 7, d: 7 }, { id: 'carne_h6', at: [499, 443], w: 8, d: 7, burn: true },
    { id: 'carne_h7', at: [490, 424], w: 7, d: 6 }, { id: 'carne_store', at: [455, 405], w: 7, d: 7, kind: 'shop' },
    { id: 'carne_barn', at: [430, 462], w: 9, d: 7, kind: 'warehouse' },
  ];
  const built = houses.map((h) => placed({ ...h, cx: h.at[0], cz: h.at[1], tx: c.x, tz: c.z, y: base, style: 'village', place: 'carne', kind: h.kind || 'home', burnFlag: h.burn ? 'carne.raided' : null, rebuildFlag: 'carne.rebuilt' }));
  for (const b of built) out.addBuilding([b]);
  // where the palisade meets a house it stops at the walls (the house becomes part of the wall line), and it never
  // stands across a doorway: the ring runs through Emmot's house and the store's front otherwise
  const inHouse = (x, z) => built.some(({ meta: m }) => x >= m.bbox[0] + 1 && x <= m.bbox[3] - 1 && z >= m.bbox[2] + 1 && z <= m.bbox[5] - 1);
  const byDoor = (x, z) => built.some(({ meta: m }) => Math.abs(x - m.door.x) <= 1 && Math.abs(z - m.door.z) <= 1);
  // Well, fields, palisade (grows as the village fortifies), goblin tents.
  out.push({
    id: 'carne_grounds', bbox: [c.x - 70, base - 2, c.z - 50, c.x + 70, base + 8, c.z + 70],
    paint(p, flags) {
      p.box(c.x - 1, base, c.z - 1, c.x + 1, base + 1, c.z + 1, B.COBBLE);
      p.set(c.x, base, c.z, B.WATER); p.set(c.x, base + 1, c.z, B.WATER);
      for (const [dx, dz] of [[-1, -1], [1, 1]]) for (let y = base + 2; y <= base + 3; y++) p.set(c.x + dx, y, c.z + dz, B.LOG);
      p.box(c.x - 1, base + 4, c.z - 1, c.x + 1, base + 4, c.z + 1, B.HAY);
      // fields south and east
      const fields = [[440, 478, 500, 500, 'n'], [508, 425, 528, 470, 'w']];
      for (const [x0, z0, x1, z1] of fields) p.cols(x0, z0, x1, z1, (x, z) => {
        if ((x - x0) % 5 === 2) { p.set(x, base, z, B.WATER); p.set(x, base + 1, z, 0); }
        else { p.set(x, base, z, B.FARMLAND); p.set(x, base + 1, z, B.WHEAT); }
      });
      // a rail fence round each field, a gate toward the village, left open where the road crosses
      for (const [x0, z0, x1, z1, gate] of fields) p.cols(x0 - 1, z0 - 1, x1 + 1, z1 + 1, (x, z) => {
        if (x !== x0 - 1 && x !== x1 + 1 && z !== z0 - 1 && z !== z1 + 1) return;
        const mx = (x0 + x1) >> 1, mz = (z0 + z1) >> 1;
        if (gate === 'n' && z === z0 - 1 && Math.abs(x - mx) <= 2) return;
        if (gate === 'w' && x === x0 - 1 && Math.abs(z - mz) <= 2) return;
        const rd = roadInfo(x, z); if (rd.d < rd.w + 1.5) return;
        if (Math.abs(heightAt(x, z) - base) > 1.5) return;
        p.set(x, base + 1, z, B.FENCE);
      });
      p.box(c.x + 3, base + 1, c.z - 1, c.x + 3, base + 1, c.z + 1, B.BENCH);
      p.set(c.x - 3, base + 1, c.z - 3, B.SACKS);
      const prog = flags['carne.palisade'] || 0;
      if (prog > 0) {
        p.cols(c.x - 40, c.z - 40, c.x + 40, c.z + 40, (x, z) => {
          const d = Math.hypot(x - c.x, z - c.z);
          if (d < 36.5 || d > 37.6) return;
          let a = Math.atan2(z - c.z, x - c.x) / (Math.PI * 2); if (a < 0) a += 1;
          if (a > prog) return;
          if (Math.abs(x - c.x) <= 2 && z > c.z) return; // south gate (road)
          if (Math.abs(x - c.x) <= 2 && z < c.z) return; // north gate (forest)
          if (z > c.z + 25 && x > c.x - 4 && x < c.x + 30) return; // road to E-Rantel
          if (inHouse(x, z) || byDoor(x, z)) return;
          for (let y = base + 1; y <= base + 4; y++) p.set(x, y, z, B.LOG);
          if ((x + z) % 2 === 0) p.set(x, base + 5, z, B.LOG);
        });
        if (prog >= 1) { // watchtower at the south gate
          const tx = c.x + 5, tz = c.z + 36;
          for (const [dx, dz] of [[0, 0], [2, 0], [0, 2], [2, 2]]) for (let y = base + 1; y <= base + 7; y++) p.set(tx + dx, y, tz + dz, B.LOG);
          p.box(tx, base + 7, tz, tx + 2, base + 7, tz + 2, B.PLANKS);
          p.box(tx, base + 9, tz, tx + 2, base + 9, tz + 2, B.HAY);
          p.set(tx + 1, base + 8, tz + 1, B.LANTERN);
        }
      }
      // a tent of green cloth and a fire, on the ground where they stand (the land rises east of the village: the
      // village's own level would bury them)
      const ground = (x, z) => Math.max(base, Math.round(heightAt(x, z)));
      const tent = (gx, gz) => { const y0 = ground(gx, gz); for (let i = 0; i < 3; i++) for (let dz = -2; dz <= 2; dz++) { p.set(gx - 2 + i, y0 + 1 + i, gz + dz, B.CLOTH_GREEN); p.set(gx + 2 - i, y0 + 1 + i, gz + dz, B.CLOTH_GREEN); } };
      const fire = (x, z) => p.set(x, ground(x, z) + 1, z, B.CAMPFIRE);
      if (flags['carne.goblins']) {
        for (const [gx, gz] of [[515, 410], [522, 418], [512, 400]]) tent(gx, gz);
        fire(518, 408);
      }
      // the Goblin General's army camps outside the palisade after the Third Battle (sim/director.js carne_third): rows
      // of its tents east of the village, beyond the goblins' own and the east field (where, and how many, is this game's)
      if (flags['carne.goblin_army']) {
        for (let r = 0; r < 5; r++) for (let k = 0; k < 2; k++) tent(531 + k * 7, 392 + r * 7);
        fire(534, 402); fire(534, 416);
      }
    },
  });
  out.meta.carne = { center: { x: c.x, y: base + 1, z: c.z + 3 }, fields: [{ x: 470, y: base + 1, z: 488 }, { x: 515, y: base + 1, z: 448 }, { x: 452, y: base + 1, z: 490 }], goblins: { x: 518, y: base + 1, z: 412 }, gateS: { x: c.x, y: base + 1, z: c.z + 40 }, gateN: { x: c.x, y: base + 1, z: c.z - 40 } };
}

function hollinPlan(out) {
  const c = PLACES.hollin, base = c.base;
  const hs = [[318, 422], [342, 420], [312, 440], [348, 442], [330, 452], [324, 412]];
  hs.forEach((h, i) => out.addBuilding([placed({ id: 'hollin_h' + i, cx: h[0], cz: h[1], tx: c.x, tz: c.z, w: 7, d: 6, y: base, style: 'village', place: 'hollin', kind: i === 0 ? 'shop' : 'home', burnFlag: 'hollin.burned' })]));
  out.push({
    id: 'hollin_grounds', bbox: [c.x - 40, base - 1, c.z - 30, c.x + 10, base + 4, c.z + 30],
    paint(p, flags) {
      p.cols(296, 425, 306, 450, (x, z) => { p.set(x, base, z, (x % 4 === 0) ? B.WATER : B.FARMLAND); p.set(x, base + 1, z, x % 4 === 0 || flags['hollin.burned'] ? 0 : B.WHEAT); });
      p.box(c.x, base, c.z, c.x, base + 1, c.z, B.COBBLE);
    },
  });
  out.meta.hollin = { center: { x: c.x, y: base + 1, z: c.z + 2 }, fields: [{ x: 301, y: base + 1, z: 437 }] };
}

function waystationPlan(out) {
  const c = PLACES.waystation, base = c.base;
  out.addBuilding([placed({ id: 'way_inn', cx: c.x, cz: c.z - 2, rot: 2, w: 13, d: 11, y: base, style: 'village', place: 'waystation', kind: 'inn' })]);
  out.push({ id: 'way_well', bbox: [c.x - 12, base, c.z + 4, c.x + 12, base + 4, c.z + 12], paint(p) { for (let y = base + 1; y <= base + 2; y++) for (const dx of [-9, -5]) p.set(c.x + dx, y, c.z + 8, B.LOG); p.box(c.x - 9, base + 3, c.z + 8, c.x - 5, base + 3, c.z + 8, B.LOG); p.box(c.x - 8, base + 1, c.z + 7, c.x - 6, base + 1, c.z + 9, B.HAY); } });
}

// --- The stable outside E-Rantel's north gate, and the coach stops ------------------------------------
// A yard cut level into the rise east of the Carne road, just outside the gate: a timber stable facing the gate,
// a fenced paddock with the horses for sale (game/entities.js walks them), a trough and hay. The stablemaster
// (sim/npcs.js stable_er) sells and buys horses (rpg/horses.js) and keeps the coach timetable (rpg/coach.js).
export const STABLE = { x0: 756, z0: 584, x1: 786, z1: 601, paddock: [771, 586, 785, 598], gate: 592 };
const LANE = [757, 593, 746, 599]; // from the yard's west side down to the road
const segDist = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(ax + dx * t - x, az + dz * t - z); };
const PLANT_BLOCKS = new Set([B.TALLGRASS, B.FLOWER_RED, B.FLOWER_YELLOW, B.HERB, B.MUSHROOM, B.REEDS, B.WHEAT]);
function groundAt(p, x, z, from) { for (let y = from; y > 4; y--) { const b = p.get(x, y, z); if (b > 0 && b !== B.WATER && !PLANT_BLOCKS.has(b) && b !== B.LEAVES) return y; } return null; }
function stablePlan(out) {
  const base = PLACES.erantel.base, S = STABLE, [px0, pz0, px1, pz1] = S.paddock;
  out.push({
    id: 'er_stable_yard', bbox: [S.x0 - 1, base - 3, S.z0 - 1, S.x1 + 1, base + 14, S.z1 + 1],
    paint(p) {
      p.cols(S.x0, S.z0, S.x1, S.z1, (x, z) => {
        const top = groundAt(p, x, z, base + 12) ?? base;
        const edge = z === S.z0 || x === S.x1 || x === S.x0;
        for (let y = base - 3; y < base; y++) p.set(x, y, z, B.DIRT);
        // a dry-stone wall where the yard is cut into the rise; level ground, and nothing standing, inside
        if (edge && top > base) { p.set(x, base, z, B.COBBLE); for (let y = base + 1; y <= top; y++) p.set(x, y, z, B.COBBLE); for (let y = top + 1; y <= base + 12; y++) p.set(x, y, z, 0); return; }
        const lane = (z >= S.gate - 1 && z <= S.gate + 1 && x <= px0) || (x >= 761 && x <= 765 && z >= 591 && z <= S.gate + 1) || segDist(x, z, ...LANE) <= 1.3;
        p.set(x, base, z, lane ? B.PATH : B.GRASS);
        for (let y = base + 1; y <= base + 12; y++) p.set(x, y, z, 0);
      });
      // the lane down to the Carne road, past the coach stop
      p.cols(LANE[2] - 2, LANE[1] - 2, S.x0 - 1, LANE[3] + 2, (x, z) => {
        if (segDist(x, z, ...LANE) > 1.3) return;
        const top = groundAt(p, x, z, base + 6) ?? base;
        if (top > base + 1) return;
        for (let y = top; y < base; y++) p.set(x, y, z, B.DIRT);
        p.set(x, base, z, B.PATH);
        for (let y = base + 1; y <= base + 4; y++) p.set(x, y, z, 0);
      });
      // the paddock: a rail fence with a gate toward the stable, a trough, hay, a post with a lantern by the gate
      for (let x = px0; x <= px1; x++) for (let z = pz0; z <= pz1; z++) {
        const ring = x === px0 || x === px1 || z === pz0 || z === pz1;
        if (!ring) continue;
        if (x === px0 && Math.abs(z - S.gate) <= 1) continue;
        p.set(x, base + 1, z, B.FENCE);
      }
      for (let x = px1 - 6; x <= px1 - 3; x++) { p.set(x, base, pz1 - 1, B.WATER); p.set(x, base - 1, pz1 - 1, B.PLANKS); }
      p.set(px1 - 7, base, pz1 - 1, B.PLANKS); p.set(px1 - 2, base, pz1 - 1, B.PLANKS);
      for (const [x, z, h] of [[px1 - 1, pz0 + 1, 2], [px1 - 2, pz0 + 1, 1], [px1 - 1, pz0 + 2, 1]]) for (let y = 1; y <= h; y++) p.set(x, base + y, z, B.HAY);
      p.set(px0 - 1, base + 1, S.gate + 2, B.LOG); p.set(px0 - 1, base + 2, S.gate + 2, B.LOG); p.set(px0 - 1, base + 3, S.gate + 2, B.LANTERN);
    },
  });
  const st = placed({ id: 'er_stable', cx: 763, cz: 587, rot: 2, w: 11, d: 7, y: base, style: 'village', place: 'erantel', kind: 'stable' });
  st.meta.outside = true; // E-Rantel's, but outside its walls
  out.addBuilding([st]);
}
// The Borderland Post's stops: a signpost and a bench by the road, set on whatever ground is there.
function coachStops(out, stops) {
  for (const [id, st] of Object.entries(stops)) {
    const [sx, sz] = st.sign, bx = st.bench[0], bz = st.bench[1];
    out.push({
      id: 'coach_' + id, bbox: [Math.min(sx, bx) - 1, 4, Math.min(sz, bz) - 1, Math.max(sx, bx) + 2, 60, Math.max(sz, bz) + 1],
      paint(p) {
        const g = groundAt(p, sx, sz, 58);
        if (g != null) { p.set(sx, g + 1, sz, B.LOG); p.set(sx, g + 2, sz, B.SIGN); p.set(sx + 1, g + 1, sz, B.FENCE); p.set(sx + 1, g + 2, sz, B.FENCE); p.set(sx + 1, g + 3, sz, B.LANTERN); }
        for (let i = 0; i < 2; i++) { const gb = groundAt(p, bx + i, bz, 58); if (gb != null) p.set(bx + i, gb + 1, bz, B.BENCH); }
      },
    });
  }
}
// The stones the floating previews of other lands stand over (data/previews.js), beside the roads off the map.
function viewStones(out) {
  for (const V of previewsOn('world')) {
    if (V.bare) continue;
    const x = Math.floor(V.x), z = Math.floor(V.z);
    out.push({
      id: 'view_' + V.id, bbox: [x - 2, 4, z - 2, x + 2, 70, z + 2],
      paint(p) {
        const g = groundAt(p, x, z, 66);
        if (g == null) return;
        for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (let y = g + 1; y <= g + 3; y++) if (PLANT_BLOCKS.has(p.get(x + i, y, z + k))) p.set(x + i, y, z + k, 0);
        p.set(x, g + 1, z, B.VIEW_STONE); p.set(x, g + 2, z, B.VIEW_STONE);
      },
    });
    out.meta.views = out.meta.views || {}; out.meta.views[`${x},${z}`] = V.id;
  }
}
// The trail to Trap Trick's town (world/thistlewick.js TT_TRAIL): a signpost with a lantern, and the trail running off
// south through the grass.
function ttTrail(out) {
  const [sx, sz] = TT_TRAIL.sign;
  out.push({
    id: 'tt_trail', bbox: [sx - 1, 4, sz - 1, sx + 3, 60, sz + 9],
    paint(p) {
      const g = groundAt(p, sx, sz, 58);
      if (g != null) { p.set(sx, g + 1, sz, B.LOG); p.set(sx, g + 2, sz, B.SIGN); p.set(sx + 1, g + 1, sz, B.FENCE); p.set(sx + 1, g + 2, sz, B.FENCE); p.set(sx + 1, g + 3, sz, B.LANTERN); }
      for (let i = 1; i <= 8; i++) { const x = sx + (i > 4 ? 1 : 0), z = sz + i, gy = groundAt(p, x, z, 58); if (gy != null) { p.set(x, gy, z, B.PATH); if (PLANT_BLOCKS.has(p.get(x, gy + 1, z))) p.set(x, gy + 1, z, 0); } }
    },
  });
}

// --- Nazarick (surface) ---------------------------------------------------------------------------
function nazarickPlan(out) {
  const c = PLACES.nazarick, base = c.base;
  const R = 30;
  out.push({
    id: 'nazarick', bbox: [c.x - 62, base - 2, c.z - 62, c.x + 62, base + 22, c.z + 62],
    paint(p, flags) {
      const hill = flags['nazarick.hill'] || 0;
      p.cols(c.x - 62, c.z - 62, c.x + 62, c.z + 62, (x, z) => {
        const dx = x - c.x, dz = z - c.z;
        const ax = Math.abs(dx), az = Math.abs(dz);
        if (ax <= R && az <= R) {
          const edge = ax === R || az === R;
          const gate = (ax <= 1 && az === R) || (az <= 1 && ax === R);
          p.set(x, base, z, (ax <= 2 || az <= 2) ? B.STONEBRICK : B.GRASS);
          if (edge && !gate) { for (let y = base + 1; y <= base + 3; y++) p.set(x, y, z, B.DARKSTONE); if ((x + z) % 2 === 0) p.set(x, base + 4, z, B.DARKSTONE); }
          else if (!edge && ax > 12 && az > 12 && dx % 3 === 0 && dz % 4 === 0) { p.set(x, base + 1, z, B.TOMBSTONE); if (hash2(x, z, 1) < 0.3) p.set(x, base + 2, z, B.TOMBSTONE); }
          else if (!edge && hash2(x, z, 2) < 0.012) { for (let y = base + 1; y <= base + 4; y++) p.set(x, y, z, B.DEAD_WOOD); }
        }
        // corner crypts
        for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          const kx = c.x + sx * 22, kz = c.z + sz * 22;
          if (Math.abs(x - kx) <= 3 && Math.abs(z - kz) <= 3) {
            const e = Math.abs(x - kx) === 3 || Math.abs(z - kz) === 3;
            for (let y = base + 1; y <= base + 6; y++) p.set(x, y, z, e ? (y === base + 6 ? B.MARBLE : B.DARKSTONE) : (y === base + 6 ? B.DARKSTONE : 0));
            if (Math.abs(x - kx) <= 4 && Math.abs(z - kz) <= 4) p.set(x, base + 7, z, B.MARBLE);
          }
        }
        // central mausoleum: stepped marble base, dark walls, marble pillars
        if (ax <= 12 && az <= 12) {
          const step = Math.max(0, Math.min(3, 12 - Math.max(ax, az)));
          for (let y = base + 1; y <= base + step; y++) p.set(x, y, z, B.MARBLE);
          if (ax <= 8 && az <= 8) {
            const wall = ax === 8 || az === 8;
            const pillar = wall && ((ax === 8 && dz % 3 === 0) || (az === 8 && dx % 3 === 0));
            for (let y = base + 4; y <= base + 14; y++) p.set(x, y, z, wall ? (pillar ? B.MARBLE : B.DARKSTONE) : (y === base + 14 ? B.DARKSTONE : 0));
            p.set(x, base + 15, z, ax === 8 || az === 8 ? B.GOLD : B.MARBLE);
            if (ax <= 4 && az <= 4) p.set(x, base + 16, z, ax === 4 || az === 4 ? B.MARBLE : B.DARKSTONE);
            if (dz === 8 && ax <= 2) for (let y = base + 4; y <= base + 8; y++) p.set(x, y, z, B.OBSIDIAN);
          }
          if (dz >= 9 && ax <= 3) for (let y = base + 1; y <= base + 3; y++) p.set(x, y, z, y <= base + Math.max(0, 12 - dz) ? B.MARBLE : 0);
          if (dz === 9 && ax === 3) { p.set(x, base + 4, z, B.MARBLE); p.set(x, base + 5, z, B.MARBLE); p.set(x, base + 6, z, B.CRYSTAL); }
        }
        // Aura and Mare's earthen embankment, raised over several days
        if (hill > 0) {
          const d = Math.hypot(dx, dz);
          if (d > 40 && d < 60) {
            const t = 1 - Math.abs(d - 50) / 10;
            const hh = Math.round(hill * 9 * Math.sin(t * Math.PI / 2) + (hash2(x, z, 8) - 0.5) * hill);
            for (let y = base + 1; y <= base + hh; y++) p.set(x, y, z, y === base + hh ? B.GRASS : B.DIRT);
          }
        }
      });
    },
  });
  out.interact.set(`${c.x},${base + 4},${c.z + 8}`, { type: 'sealed', label: 'the doors of the mausoleum' });
  for (let dx = -2; dx <= 2; dx++) for (let y = base + 4; y <= base + 8; y++) out.interact.set(`${c.x + dx},${y},${c.z + 8}`, { type: 'sealed', label: 'the doors of the mausoleum' });
  out.meta.nazarick = { gate: { x: c.x, y: base + 4, z: c.z + 10 }, center: { x: c.x, y: base + 1, z: c.z + 16 }, outside: { x: c.x, y: base + 1, z: c.z + 34 } };
}

// --- Wilderness sites -----------------------------------------------------------------------------
function surf(x, z) { return Math.floor(heightAt(x, z)); }
function minSurf(x0, z0, x1, z1) {
  let m = 1e9;
  for (let x = x0; x <= x1; x += 2) for (let z = z0; z <= z1; z += 2) m = Math.min(m, surf(x, z));
  return m;
}

function wiseKingPlan(out) {
  const c = PLACES.wiseking;
  const by = surf(c.x, c.z);
  out.push({
    id: 'wiseking', bbox: [c.x - 14, by - 3, c.z - 14, c.x + 14, by + 36, c.z + 14],
    paint(p) {
      for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
        if (Math.abs(dx) === 3 && Math.abs(dz) === 3) continue;
        for (let y = by - 2; y <= by + 24; y++) p.set(c.x + dx, y, c.z + dz, B.LOG);
      }
      p.box(c.x - 2, by + 1, c.z - 2, c.x + 2, by + 4, c.z + 2, 0);
      p.box(c.x - 1, by + 1, c.z + 3, c.x + 1, by + 3, c.z + 3, 0);
      p.box(c.x - 2, by, c.z - 2, c.x + 2, by, c.z + 2, B.DIRT);
      p.set(c.x - 1, by + 1, c.z - 2, B.BONE); p.set(c.x + 2, by + 1, c.z - 1, B.HAY); p.set(c.x + 2, by + 1, c.z, B.HAY);
      for (const [rx, rz] of [[-5, 0], [5, 1], [0, -5], [1, 5], [-4, -4], [4, 4]]) for (let y = by - 1; y <= by + 1; y++) p.set(c.x + rx, y, c.z + rz, B.LOG);
      for (let dx = -12; dx <= 12; dx++) for (let dz = -12; dz <= 12; dz++) for (let dy = -5; dy <= 6; dy++) {
        const d = Math.hypot(dx, dz * 1.0, dy * 1.6);
        if (d < 11.5 - hash3(dx, dy, dz, 4) * 2.5) p.set(c.x + dx, by + 26 + dy, c.z + dz, B.LEAVES);
      }
      for (let y = by + 22; y <= by + 28; y++) for (const [dx, dz] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) p.set(c.x + dx, y, c.z + dz, B.LOG);
    },
  });
  out.meta.wiseking = { den: { x: c.x, y: by + 1, z: c.z }, front: { x: c.x, y: by + 1, z: c.z + 7 } };
}

function goblinCampPlan(out) {
  const c = PLACES.goblincamp, base = c.base;
  out.push({
    id: 'goblincamp', bbox: [c.x - 14, base - 1, c.z - 14, c.x + 14, base + 6, c.z + 14],
    paint(p) {
      const tents = [[-6, -5], [5, -6], [-7, 5], [6, 4], [0, 8]];
      for (const [tx, tz] of tents) for (let i = 0; i < 3; i++) for (let dz = -1; dz <= 1; dz++) {
        p.set(c.x + tx - 2 + i, base + 1 + i, c.z + tz + dz, i === 2 ? B.HAY : B.CLOTH_GREEN);
        p.set(c.x + tx + 2 - i, base + 1 + i, c.z + tz + dz, i === 2 ? B.HAY : B.CLOTH_GREEN);
      }
      p.set(c.x, base + 1, c.z, B.CAMPFIRE);
      p.set(c.x + 2, base + 1, c.z - 2, B.CHEST);
      p.set(c.x - 3, base + 1, c.z + 1, B.BONE);
      for (let a = 0; a < 40; a++) {
        const ang = (a / 40) * Math.PI * 2; if (Math.abs(Math.sin(ang)) > 0.9 && Math.cos(ang) < 0) continue;
        const x = Math.round(c.x + Math.cos(ang) * 12), z = Math.round(c.z + Math.sin(ang) * 12);
        if (hash2(x, z, 3) < 0.7) for (let y = base + 1; y <= base + 2 + (a % 2); y++) p.set(x, y, z, B.LOG);
      }
    },
  });
  out.interact.set(`${c.x + 2},${base + 1},${c.z - 2}`, { type: 'chest', owner: 'goblins', loot: 'goblin_cache', label: 'Goblin stash' });
  out.meta.goblincamp = { center: { x: c.x, y: base + 1, z: c.z + 3 } };
}

// A buried complex: a stair tunnel from the surface down to rooms carved at a safe depth.
function dig(out, o) {
  const { id, ex, ez, dirz = -1, rooms, depth = 7, lantern = true, deco } = o;
  let rx0 = 1e9, rz0 = 1e9, rx1 = -1e9, rz1 = -1e9;
  for (const r of rooms) { rx0 = Math.min(rx0, r[0]); rz0 = Math.min(rz0, r[1]); rx1 = Math.max(rx1, r[2]); rz1 = Math.max(rz1, r[3]); }
  const floor = Math.min(minSurf(rx0, rz0, rx1, rz1), surf(ex, ez)) - depth;
  // the top of the stair is level with the lowest of the ground you come in from, so that you can walk onto it anywhere
  const ey = Math.min(...[-1, 0, 1].flatMap((i) => [surf(ex + i, ez), surf(ex + i, ez - dirz)])) + 1;
  const steps = [];
  let y = ey, z = ez;
  while (y > floor) { steps.push([z, y]); y--; z += dirz; }
  const tunnelEnd = z;
  out.push({
    id, bbox: [Math.min(rx0, ex - 2) - 1, floor - 2, Math.min(rz0, ez, tunnelEnd) - 2, Math.max(rx1, ex + 2) + 1, ey + 6, Math.max(rz1, ez, tunnelEnd) + 2],
    paint(p, flags) {
      for (const r of rooms) {
        const [x0, z0, x1, z1, hh = 4] = r;
        p.box(x0, floor, z0, x1, floor + hh - 1, z1, 0);
        p.box(x0, floor - 1, z0, x1, floor - 1, z1, o.floorBlock || B.COBBLE);
        if (lantern && x1 - x0 >= 2) { p.set(x0 + 1, floor + hh - 1, z0 + 1, B.LANTERN); if (x1 - x0 > 6 || z1 - z0 > 6) p.set(x1 - 1, floor + hh - 1, z1 - 1, B.LANTERN); }
      }
      // from the foot of the stair, a passage on to the nearest room it points at (a shallow stair can stop short)
      const ahead = rooms.filter((r) => r[0] <= ex && ex <= r[2]).map((r) => (dirz < 0 ? r[3] : r[1])).filter((e) => (e - tunnelEnd) * dirz >= 0);
      if (ahead.length) {
        const to = dirz < 0 ? Math.max(...ahead) : Math.min(...ahead);
        p.box(ex - 1, floor, Math.min(tunnelEnd, to), ex + 1, floor + 3, Math.max(tunnelEnd, to), 0);
        p.box(ex - 1, floor - 1, Math.min(tunnelEnd, to), ex + 1, floor - 1, Math.max(tunnelEnd, to), o.floorBlock || B.COBBLE);
      }
      // the stair after the rooms, so a room that reaches the foot of the stair can't carve away its last step
      for (const [sz, sy] of steps) {
        p.box(ex - 1, sy, sz, ex + 1, sy + 3, sz, 0);
        for (let x = ex - 1; x <= ex + 1; x++) step(p, x, sy - 1, sz, 0, -dirz, B.COBBLE);
        p.set(ex - 2, sy + 3, sz, B.PLANKS); p.set(ex + 2, sy + 3, sz, B.PLANKS);
      }
      if (deco) deco(p, floor, flags);
    },
  });
  return { floor, entrance: { x: ex, y: ey, z: ez + (dirz > 0 ? -1 : 1) }, bottom: { x: ex, y: floor, z: tunnelEnd } };
}

function hideoutPlan(out) {
  const ex = 872, ez = 342;
  const info = dig(out, {
    id: 'hideout', ex, ez, depth: 8, rooms: [
      [870, 310, 874, 342 - 6, 4], // corridor (overlaps the stair end)
      [862, 298, 882, 310, 5], // main hall
      [884, 300, 891, 307, 4], [883, 303, 884, 304, 3], // Brain's room + passage
      [853, 300, 860, 307, 4], [860, 303, 862, 304, 3], // storage
      [870, 288, 874, 298, 4], // back passage
    ],
    deco(p, f, flags) {
      const gone = flags['hideout.massacre'];
      for (let x = 863; x <= 881; x += 3) { p.set(x, f, 299, B.BED); p.set(x, f, 300, B.BED); }
      for (const [tx, tz] of [[868, 305], [876, 305]]) { p.set(tx, f, tz, B.PLANKS); p.set(tx + 1, f, tz, B.PLANKS); }
      p.set(889, f, 302, B.BED); p.set(889, f, 303, B.BED); p.set(886, f, 306, B.CHEST);
      p.set(854, f, 301, B.CHEST); p.set(855, f, 301, B.CRATE); p.set(854, f, 306, B.BARREL); p.set(858, f, 306, B.CRATE); p.set(858, f + 1, 306, B.CRATE);
      if (gone) for (let i = 0; i < 14; i++) p.set(863 + ((i * 7) % 19), f, 302 + ((i * 5) % 8), B.BONE);
    },
  });
  out.interact.set(`886,${info.floor},306`, { type: 'chest', owner: 'brain', loot: 'brain_chest', label: 'Iron-bound chest' });
  out.interact.set(`854,${info.floor},301`, { type: 'chest', owner: 'mercs', loot: 'bandit_cache', label: 'Mercenary stores' });
  out.meta.hideout = { ...info, hall: { x: 872, y: info.floor, z: 304 }, brain: { x: 887, y: info.floor, z: 304 }, storage: { x: 857, y: info.floor, z: 304 } };
}

function minePlan(out) {
  const ex = 540, ez = 114;
  const info = dig(out, {
    id: 'mine', ex, ez, depth: 6, rooms: [
      [538, 80, 542, 104, 4], [522, 90, 538, 92, 4], [542, 82, 558, 84, 4], [518, 86, 523, 94, 4], [557, 78, 563, 86, 4],
    ],
    deco(p, f) {
      for (let z = 82; z <= 104; z += 5) { for (let y = f; y <= f + 2; y++) { p.set(537, y, z, B.LOG); p.set(543, y, z, B.LOG); } p.box(537, f + 3, z, 543, f + 3, z, B.PLANKS); }
      for (let x = 516; x <= 565; x++) for (let z = 76; z <= 106; z++) for (let y = f - 1; y <= f + 4; y++) {
        const b = p.get(x, y, z);
        if (b !== B.STONE && b !== B.DIRT) continue;
        let air = false;
        for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) if (p.get(x + dx, y + dy, z + dz) === 0) air = true;
        if (!air) continue;
        const r = hash3(x, y, z, 77);
        if (r < 0.16) p.set(x, y, z, B.IRON_ORE); else if (r < 0.175 && (x < 524 || x > 556)) p.set(x, y, z, B.MITHRIL_ORE);
      }
      p.set(560, f, 80, B.CHEST);
    },
  });
  out.interact.set(`560,${info.floor},80`, { type: 'chest', owner: 'none', loot: 'mine_cache', label: 'Abandoned miner\'s chest' });
  out.meta.mine = { ...info, deep: { x: 560, y: info.floor, z: 82 } };
}

function cryptPlan(out) {
  const c = PLACES.crypt, base = c.base;
  const chapel = building({ id: 'crypt_chapel', x: c.x - 4, z: c.z - 5, y: base, w: 9, d: 11, rot: 0, style: 'ruin', kind: 'empty', place: 'crypt' });
  chapel.meta.spots = [{ x: c.x - 3, y: base + 1, z: c.z - 1 }]; // the middle of the nave is the stairwell
  out.addBuilding([chapel]);
  const fy = base - 9;
  out.push({
    id: 'crypt_under', bbox: [c.x - 16, fy - 2, c.z - 30, c.x + 16, base + 2, c.z + 6],
    paint(p) {
      const rooms = [[c.x - 1, c.z - 16, c.x + 1, c.z - 6], [c.x - 10, c.z - 14, c.x - 3, c.z - 8], [c.x + 3, c.z - 14, c.x + 10, c.z - 8], [c.x - 2, c.z - 15, c.x - 2, c.z - 11], [c.x + 2, c.z - 13, c.x + 2, c.z - 11], [c.x - 6, c.z - 28, c.x + 6, c.z - 17]];
      for (const [x0, z0, x1, z1] of rooms) { p.box(x0, fy, z0, x1, fy + 3, z1, 0); p.box(x0, fy - 1, z0, x1, fy - 1, z1, B.STONEBRICK); }
      // the stair down from the chapel, after the rooms: carved first, the hall used to swallow its bottom step
      for (let i = 0; i < 9; i++) { p.box(c.x - 1, base - i, c.z + 2 - i, c.x + 1, base + 3 - i, c.z + 2 - i, 0); for (let x = c.x - 1; x <= c.x + 1; x++) step(p, x, base - i - 1, c.z + 2 - i, 0, 1); }
      for (let x = c.x - 1; x <= c.x + 1; x++) step(p, x, base, c.z + 3, 0, 1); // the last treads, at the chapel's floor
      for (let i = 0; i <= 3; i++) for (const x of [c.x - 2, c.x + 2]) guard(p, x, base + 1, c.z + 2 - i); // and a balustrade round the opening in it
      for (let x = c.x - 1; x <= c.x + 1; x++) guard(p, x, base + 1, c.z - 2);
      for (let x = c.x - 9; x <= c.x - 4; x += 2) { p.set(x, fy, c.z - 13, B.TOMBSTONE); p.set(x, fy, c.z - 9, B.BONE); }
      for (let x = c.x + 4; x <= c.x + 9; x += 2) { p.set(x, fy, c.z - 13, B.TOMBSTONE); p.set(x, fy, c.z - 9, B.TOMBSTONE); }
      p.box(c.x - 1, fy, c.z - 26, c.x + 1, fy, c.z - 24, B.DARKSTONE);
      p.set(c.x, fy + 1, c.z - 25, B.CHEST);
      for (const [x, z] of [[c.x - 5, c.z - 18], [c.x + 5, c.z - 18], [c.x - 5, c.z - 27], [c.x + 5, c.z - 27], [c.x, c.z - 7]]) p.set(x, fy + 3, z, B.CRYSTAL);
    },
  });
  out.interact.set(`${c.x},${fy + 1},${c.z - 25}`, { type: 'chest', owner: 'none', loot: 'crypt_hoard', label: 'Sarcophagus hoard' });
  out.meta.crypt = { top: { x: c.x, y: base + 1, z: c.z + 3 }, hall: { x: c.x, y: fy, z: c.z - 10 }, boss: { x: c.x, y: fy, z: c.z - 21 }, sideL: { x: c.x - 7, y: fy, z: c.z - 11 }, sideR: { x: c.x + 7, y: fy, z: c.z - 11 } };
}

// A plank walk on the lake villages' deck level, from one point to another in steps you can walk (never corner to
// corner), round nothing: it goes over open water and under nobody's wall.
function lakeWalk(p, fy, x0, z0, x1, z1, plan = null) {
  const lay = plan ? (x, z) => plan.add(x + ',' + z) : (x, z) => { const up = p.get(x, fy + 1, z), at = p.get(x, fy, z); if ((up <= 0 || up === B.WATER) && (at <= 0 || at === B.WATER)) p.set(x, fy, z, B.PLANKS); };
  const sx = Math.sign(x1 - x0), sz = Math.sign(z1 - z0), ax = Math.abs(x1 - x0), az = Math.abs(z1 - z0);
  let x = x0, z = z0;
  lay(x, z);
  while (x !== x1 || z !== z1) {
    if (z === z1 || (x !== x1 && Math.abs(x - x0) * az <= Math.abs(z - z0) * ax)) x += sx; else z += sz;
    lay(x, z);
  }
}
// A corner of a lake village's middle deck that no walkway crosses (for the Sorcerer King's banner).
function lakeCorner(c, walks) {
  return [[c.x + 3, c.z - 3], [c.x - 3, c.z + 3], [c.x + 3, c.z + 3], [c.x - 3, c.z - 3], [c.x + 3, c.z], [c.x - 3, c.z], [c.x, c.z + 3], [c.x, c.z - 3]].find(([x, z]) => !walks.has(x + ',' + z)) || [c.x + 3, c.z - 3];
}
// The cell just outside a lake hut's door (the door faces the village's middle, on the hut's longer side to it).
function hutDoor(x, z, hx, hz, r) {
  const ddx = Math.sign(-hx) || 1, ddz = Math.sign(-hz) || 1;
  return Math.abs(hx) > Math.abs(hz) ? { x: x + (r + 1) * ddx, z } : { x, z: z + (r + 1) * ddz };
}

function greenClawPlan(out) {
  const c = PLACES.greenclaw, fy = WORLD.SEA + 2;
  const huts = [[-9, -6], [-2, -10], [6, -8], [-10, 4], [-3, 9], [7, 7]];
  let ex = c.x, steps = 0;
  while (heightAt(ex, c.z) < fy - 0.5 && steps < 80) { ex++; steps++; }
  out.push({
    id: 'greenclaw', bbox: [c.x - 16, 8, c.z - 16, ex + 2, fy + 8, c.z + 16],
    paint(p, flags) {
      const nazBanner = flags['lizardmen.subjugated'];
      const platform = (x0, z0, x1, z1) => {
        p.box(x0, fy, z0, x1, fy, z1, B.PLANKS);
        for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) for (let y = fy - 1; y >= 8; y--) { const b = p.get(x, y, z); if (b > 0 && b !== B.WATER) break; p.set(x, y, z, B.LOG); }
      };
      platform(c.x - 3, c.z - 3, c.x + 3, c.z + 3);
      p.set(c.x, fy + 1, c.z, B.CAMPFIRE);
      const walks = new Set();
      for (const [hx, hz] of huts) { const d = hutDoor(c.x + hx, c.z + hz, hx, hz, 2); lakeWalk(p, fy, c.x, c.z, d.x, d.z, walks); }
      if (nazBanner) { const [bx, bz] = lakeCorner(c, walks); for (let y = fy + 1; y <= fy + 5; y++) p.set(bx, y, bz, y > fy + 2 ? B.BANNER_AINZ : B.LOG); }
      for (const [hx, hz] of huts) {
        const x = c.x + hx, z = c.z + hz;
        platform(x - 2, z - 2, x + 2, z + 2);
        for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
          const e = Math.abs(dx) === 2 || Math.abs(dz) === 2;
          for (let y = fy + 1; y <= fy + 3; y++) p.set(x + dx, y, z + dz, e ? B.HAY : 0);
        }
        const ddx = Math.sign(-hx) || 1, ddz = Math.sign(-hz) || 1;
        if (Math.abs(hx) > Math.abs(hz)) { p.set(x + 2 * ddx, fy + 1, z, 0); p.set(x + 2 * ddx, fy + 2, z, 0); }
        else { p.set(x, fy + 1, z + 2 * ddz, 0); p.set(x, fy + 2, z + 2 * ddz, 0); }
        for (let i = 0; i < 3; i++) p.box(x - 2 + i, fy + 4 + i, z - 2 + i, x + 2 - i, fy + 4 + i, z + 2 - i, B.HAY);
        // walkway from the centre to its door
        const d = hutDoor(x, z, hx, hz, 2);
        lakeWalk(p, fy, c.x, c.z, d.x, d.z);
      }
      for (let x = c.x + 3; x <= ex + 1; x++) { p.set(x, fy, c.z, B.PLANKS); p.set(x, fy, c.z + 1, B.PLANKS); if (x % 4 === 0) for (let y = fy - 1; y >= 8; y--) { const b = p.get(x, y, c.z); if (b > 0 && b !== B.WATER) break; p.set(x, y, c.z, B.LOG); } }
    },
  });
  out.meta.greenclaw = { center: { x: c.x + 1, y: fy + 1, z: c.z + 1 }, shore: { x: ex + 2, y: Math.floor(heightAt(ex + 2, c.z)) + 1, z: c.z }, huts: huts.map(([hx, hz]) => ({ x: c.x + hx, y: fy + 1, z: c.z + hz })) };
}

// The other four tribes of the Great Lake, built on stilts over the water as Green Claw is, each with a plank
// causeway to its own shore. The story names the five tribes and their chiefs; where each village stands, how many
// huts it has, and what marks it out (Small Fang's fish pens, Razor Tail's totem, Red Eye's shrine, Dragon Tusk's
// palisade hung with bones) are this game's.
export const LIZARD_VILLAGES = {
  smallfang: { huts: [[-8, -5], [0, -9], [8, -4], [-7, 6], [6, 7]], chief: 1, mark: 'pens' },
  razortail: { huts: [[-9, -6], [-2, -10], [6, -8], [-10, 4], [-3, 9], [7, 7], [10, 0]], chief: 2, mark: 'totem' },
  redeye: { huts: [[-8, -5], [6, -7], [-6, 7], [8, 5]], chief: 0, mark: 'shrine' },
  dragontusk: { huts: [[-7, -8], [-10, 0], [7, -8], [-5, 9], [4, 10], [10, 3]], chief: 1, mark: 'palisade' }, // the causeway runs out north, between the first and third
};
function lizardVillagePlan(out, id) {
  const c = PLACES[id], V = LIZARD_VILLAGES[id], fy = WORLD.SEA + 2;
  // the causeway runs straight out from the lake's middle to the nearest dry ground
  const ux0 = (c.x - 165) / 1.1, uz0 = c.z - 185, L = Math.hypot(ux0, uz0) || 1, ux = ux0 / L, uz = uz0 / L;
  let reach = 0;
  while (heightAt(Math.round(c.x + ux * reach), Math.round(c.z + uz * reach)) < fy - 0.5 && reach < 80) reach++;
  const end = { x: Math.round(c.x + ux * (reach + 2)), z: Math.round(c.z + uz * (reach + 2)) };
  const R = V.mark === 'palisade' ? 15 : 13;
  out.push({
    id, bbox: [Math.min(c.x - R - 2, end.x - 2), 8, Math.min(c.z - R - 2, end.z - 2), Math.max(c.x + R + 2, end.x + 2), fy + 9, Math.max(c.z + R + 2, end.z + 2)],
    paint(p, flags) {
      const post = (x, z) => { for (let y = fy - 1; y >= 8; y--) { const b = p.get(x, y, z); if (b > 0 && b !== B.WATER) break; p.set(x, y, z, B.LOG); } };
      const platform = (x0, z0, x1, z1) => { p.box(x0, fy, z0, x1, fy, z1, B.PLANKS); for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) post(x, z); };
      platform(c.x - 3, c.z - 3, c.x + 3, c.z + 3);
      p.set(c.x, fy + 1, c.z, B.CAMPFIRE);
      V.huts.forEach(([hx, hz], i) => {
        const x = c.x + hx, z = c.z + hz, r = i === V.chief ? 3 : 2;
        platform(x - r, z - r, x + r, z + r);
        for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
          const e = Math.abs(dx) === r || Math.abs(dz) === r;
          for (let y = fy + 1; y <= fy + 3; y++) p.set(x + dx, y, z + dz, e ? B.HAY : 0);
        }
        const ddx = Math.sign(-hx) || 1, ddz = Math.sign(-hz) || 1;
        if (Math.abs(hx) > Math.abs(hz)) { p.set(x + r * ddx, fy + 1, z, 0); p.set(x + r * ddx, fy + 2, z, 0); }
        else { p.set(x, fy + 1, z + r * ddz, 0); p.set(x, fy + 2, z + r * ddz, 0); }
        for (let k = 0; k <= r; k++) p.box(x - r + k, fy + 4 + k, z - r + k, x + r - k, fy + 4 + k, z + r - k, B.HAY);
        if (i === V.chief) p.set(x, fy + 1, z - ddz * (r - 1), B.BONE); // a trophy by the chief's sleeping place
      });
      // walkways from the middle to every door, once all the huts stand (so none runs under a wall); worked out first,
      // so that nothing the village puts on its deck stands in one
      const doors = V.huts.map(([hx, hz], i) => hutDoor(c.x + hx, c.z + hz, hx, hz, i === V.chief ? 3 : 2)), walks = new Set();
      for (const d of doors) lakeWalk(p, fy, c.x, c.z, d.x, d.z, walks);
      const put = (x, z, y, b) => { if (!walks.has(x + ',' + z)) p.set(x, y, z, b); };
      if (flags['lizardmen.subjugated']) { const [bx, bz] = lakeCorner(c, walks); walks.add(bx + ',' + bz); for (let y = fy + 1; y <= fy + 5; y++) p.set(bx, y, bz, y > fy + 2 ? B.BANNER_AINZ : B.LOG); }
      // the causeway, two planks wide however it runs, on posts every few paces
      for (let t = 3; t <= reach + 2; t++) {
        const x = Math.round(c.x + ux * t), z = Math.round(c.z + uz * t);
        for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (p.get(x + a, fy + 1, z + b) <= 0 || p.get(x + a, fy + 1, z + b) === B.WATER) p.set(x + a, fy, z + b, B.PLANKS);
        if (t % 4 === 0) post(x, z);
      }
      if (V.mark === 'pens') { // fish pens in the shallows beside the village: posts standing out of the water
        const px = c.x - Math.round(uz * 11), pz = c.z + Math.round(ux * 11);
        for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
          if ((Math.abs(dx) === 3 || Math.abs(dz) === 3) && (dx + dz) % 2 === 0) { post(px + dx, pz + dz); p.set(px + dx, fy, pz + dz, B.LOG); }
        }
      }
      if (V.mark === 'totem') { const [tx, tz] = [[c.x - 2, c.z + 2], [c.x + 2, c.z + 2], [c.x - 2, c.z - 2], [c.x + 2, c.z - 2]].find(([x, z]) => !walks.has(x + ',' + z)) || [c.x - 2, c.z + 2]; for (let y = fy + 1; y <= fy + 6; y++) put(tx, tz, y, y % 2 ? B.LOG : B.BONE); put(tx, tz, fy + 7, B.BONE); }
      if (V.mark === 'shrine') { // where the tribe's druids pray for rain and fish
        // on the middle deck, wherever no walkway runs: the altar, a white cloth, and two lanterns on posts
        const deck = [];
        for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) if ((Math.abs(dx) >= 2 || Math.abs(dz) >= 2) && !walks.has((c.x + dx) + ',' + (c.z + dz))) deck.push([c.x + dx, c.z + dz]);
        const take = () => { const k = deck.shift(); if (k) walks.add(k.join(',')); return k; };
        const [ax, az] = take() || [], [wx, wz] = take() || [];
        if (ax != null) p.set(ax, fy + 1, az, B.ALTAR);
        if (wx != null) p.set(wx, fy + 1, wz, B.WOOL_WHITE);
        for (const k of [deck.pop(), deck.pop()]) if (k) { p.set(k[0], fy + 1, k[1], B.LOG); p.set(k[0], fy + 2, k[1], B.LANTERN); }
      }
      if (V.mark === 'palisade') { // a ring of stakes standing in the water, bones on top, open toward the shore
        for (let a = 0; a < 360; a += 4) {
          const ar = (a * Math.PI) / 180, dx = Math.cos(ar), dz = Math.sin(ar);
          if (dx * ux + dz * uz > 0.93) continue; // the gate, where the causeway runs out
          const x = Math.round(c.x + dx * R), z = Math.round(c.z + dz * R);
          post(x, z);
          for (let y = fy; y <= fy + 2; y++) p.set(x, y, z, B.LOG);
          if (a % 12 === 0) p.set(x, fy + 3, z, B.BONE);
        }
      }
      for (const d of doors) lakeWalk(p, fy, c.x, c.z, d.x, d.z);
    },
  });
  out.meta[id] = { center: { x: c.x + 1, y: fy + 1, z: c.z + 1 }, shore: { x: end.x, y: Math.floor(heightAt(end.x, end.z)) + 1, z: end.z },
    huts: V.huts.map(([hx, hz]) => ({ x: c.x + hx, y: fy + 1, z: c.z + hz })), chief: { x: c.x + V.huts[V.chief][0], y: fy + 1, z: c.z + V.huts[V.chief][1] } };
}

// Chests left out in the wild, JRPG fashion (data/treasure.js WORLD_CHESTS): each on the open ground where it lies.
function treasurePlan(out) {
  for (const c of WORLD_CHESTS) {
    const y = restY(c.x, c.z), h = Math.floor(heightAt(c.x, c.z));
    out.push({ id: 'chest_' + c.id, bbox: [c.x - 1, h, c.z - 1, c.x + 1, y + 1, c.z + 1], paint(p) {
      // ground under it where it stands above its own column (a low top under it is drawn whole once it bears it)
      for (let k = h + 1; k < y; k++) { const b = p.get(c.x, k, c.z); if (b === 0 || PLANT_BLOCKS.has(b)) p.set(c.x, k, c.z, k === y - 1 ? B.GRASS : B.DIRT); }
      p.set(c.x, y, c.z, B.CHEST);
      if (PLANT_BLOCKS.has(p.get(c.x, y + 1, c.z))) p.set(c.x, y + 1, c.z, 0); // no flower growing out of the lid
    } });
    out.interact.set(`${c.x},${y},${c.z}`, { type: 'chest', owner: 'none', loot: 'tc_' + c.id, label: c.label });
  }
}
// World Savior's bone-chained coffer on the Katze Plains (sim/savior.js, this game's own): at the far end of each of
// its three chains a ring of bone posts round the iron-barred stake the chain is made fast to, and the chain itself, a
// line of bone set into the ground from the stake to the coffer, so the chains lead you to what holds them. A broken
// chain (flags savior.west / .south / .east) leaves stumps and a cold stake; while the warden is up (savior.chains,
// not yet savior.free) the ground round the coffer is torn open. Where the holders and the warden stand: meta.savior
// (sim/quests.js LOCATIONS savior_*).
function saviorPlan(out) {
  const yAt = (x, z) => Math.floor(heightAt(x, z)) + 1, at = (q) => ({ x: q.x, y: yAt(q.x, q.z), z: q.z });
  const C = SAV.COFFER;
  out.meta.savior = { warden: at(SAV.WARDEN) };
  for (const s of Object.values(SAV.SITES)) {
    out.meta.savior[s.key] = at(s);
    out.meta.savior[s.key + 'Gate'] = at(s.gate);
    const flag = 'savior.' + s.key, y0 = yAt(s.x, s.z);
    const dx = C.x - s.x, dz = C.z - s.z, len = Math.hypot(dx, dz), line = [];
    for (let i = 2; i <= Math.floor(len) - 2; i++) line.push([Math.round(s.x + (dx * i) / len), Math.round(s.z + (dz * i) / len)]);
    const xs = [s.x, C.x], zs = [s.z, C.z];
    out.push({
      id: 'savior_' + s.key, bbox: [Math.min(...xs) - 6, y0 - 6, Math.min(...zs) - 6, Math.max(...xs) + 6, y0 + 8, Math.max(...zs) + 6],
      paint(p, flags) {
        const done = !!flags[flag];
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3 + 0.3, px = Math.round(s.x + Math.cos(a) * 5), pz = Math.round(s.z + Math.sin(a) * 5), y = yAt(px, pz);
          const h = done ? 1 : 3 + Math.floor(hash2(px, pz) * 2);
          for (let k = 0; k < h; k++) p.set(px, y + k, pz, B.BONE);
        }
        p.set(s.x, y0, s.z, B.DARKSTONE);
        if (!done) { p.set(s.x, y0 + 1, s.z, B.DARKSTONE); p.set(s.x, y0 + 2, s.z, B.IRON_BARS); }
        else for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) p.set(s.x + ox, yAt(s.x + ox, s.z + oz) - 1, s.z + oz, B.ASH);
        if (!done) for (const [x, z] of line) p.set(x, yAt(x, z) - 1, z, B.BONE);
      },
    });
  }
  out.push({
    id: 'savior_coffer', bbox: [C.x - 4, yAt(C.x, C.z) - 3, C.z - 4, C.x + 4, yAt(C.x, C.z) + 2, C.z + 4],
    paint(p, flags) {
      if (!flags['savior.chains'] || flags['savior.free']) return;
      for (let x = C.x - 3; x <= C.x + 3; x++) for (let z = C.z - 3; z <= C.z + 3; z++) {
        const d = Math.hypot(x - C.x, z - C.z);
        if (d < 1.5 || d > 3.4 || hash2(x * 7, z * 3) < 0.33) continue;
        p.set(x, yAt(x, z) - 1, z, d > 2.6 ? B.MUD : B.DARKSTONE);
      }
    },
  });
}
// The reliquaries of this game's own World weapons (data/legends.js RELIC_SITES): round each sealed chest a paved
// ring (its four sides left clear, to open it from any of them) and eight standing stones, crowned while the seal
// holds and broken down once the guardian falls (flag 'relic.<kind>', game.js locationCleared). The ring is open on
// the side you come from, where the guardian stands (meta.relic[kind]); its escorts come out toward the gate.
function relicPlan(out) {
  const yAt = (x, z) => Math.floor(heightAt(x, z)) + 1, at = (q) => ({ x: q.x, y: yAt(q.x, q.z), z: q.z });
  out.meta.relic = {};
  // the four keepers of the story's World Items (data/bosses.js): where each stands by its chest, and where its escorts come from
  out.meta.keeper = {};
  for (const s of KEEPER_SITES) { const sp = keeperSpots(s); out.meta.keeper[s.key] = at(sp.anchor); out.meta.keeper[s.key + 'Gate'] = at(sp.gate); }
  for (const s of RELIC_SITES) {
    const sp = relicSpots(s);
    out.meta.relic[s.kind] = at(sp.anchor);
    out.meta.relic[s.kind + 'Gate'] = at(sp.gate);
    const flag = 'relic.' + s.kind, stone = B[s.stone], cap = B[s.cap], y0 = yAt(s.x, s.z);
    const face = Math.atan2(512 - s.z, 512 - s.x), posts = [];
    for (let i = 0; i < 8; i++) { const a = face + Math.PI / 8 + (i * Math.PI) / 4; posts.push([Math.round(s.x + Math.cos(a) * 6), Math.round(s.z + Math.sin(a) * 6)]); }
    out.push({
      id: 'relic_' + s.kind, bbox: [s.x - 7, y0 - 9, s.z - 7, s.x + 7, y0 + 11, s.z + 7],
      paint(p, flags) {
        const done = !!flags[flag];
        for (let x = s.x - 3; x <= s.x + 3; x++) for (let z = s.z - 3; z <= s.z + 3; z++) {
          const d = Math.hypot(x - s.x, z - s.z);
          if (d >= 1.9 && d <= 3.2) p.set(x, yAt(x, z) - 1, z, stone);
        }
        posts.forEach(([px, pz], i) => {
          const y = yAt(px, pz), h = done ? 1 + (hash2(px, pz) < 0.5 ? 1 : 0) : 3 + (i % 2);
          for (let k = 0; k < h; k++) p.set(px, y + k, pz, stone);
          if (!done) p.set(px, y + h, pz, cap);
          else p.set(px + (i % 2 ? 1 : 0), yAt(px + (i % 2 ? 1 : 0), pz + (i % 2 ? 0 : 1)), pz + (i % 2 ? 0 : 1), stone); // a fallen block beside it
        });
      },
    });
  }
}
function signsPlan(out) {
  const signs = [
    { x: 476, z: 478, text: 'Carne Village. E-Rantel lies along the road to the south-east.' },
    { x: 751, z: 592, text: 'E-Rantel, fortress city of the Re-Estize Kingdom. North Gate.' },
    { x: 603, z: 585, text: 'Roadside Waystation. North-west: Carne Village. South-east: E-Rantel.' },
    { x: 516, z: 528, text: 'North: the old mine trail, through the Great Forest of Tob. Travellers beware.' },
    { x: 727, z: 875, text: 'East: the crypt trail into the Katze Plains. The mist hides the dead.' },
    { x: 798, z: 604, text: 'North-east: hill trail. Mercenaries have been seen in the eastern hills.' },
    { x: 10, z: 716, text: 'The road west continues for days toward the Royal Capital of Re-Estize. Walk on to the end of the road to set out.' },
    { x: 1013, z: 694, text: 'The road east leads to Arwintar, capital of the Baharuth Empire, and on to the Argland Council State. Walk on to the end of the road to set out.' },
    { x: 617, z: 1013, text: 'The road south leads to the Holy City of the Slane Theocracy. Walk on to the end of the road to set out.' },
    { x: 336, z: 446, text: 'Hollin Hamlet.' },
  ];
  out.push({
    id: 'signs', bbox: [0, 0, 0, WORLD.X - 1, H - 1, WORLD.Z - 1], small: signs,
    paint(p) {
      for (const s of signs) {
        if (s.x < p.x0 || s.x > p.x1 || s.z < p.z0 || s.z > p.z1) continue;
        const y = Math.floor(heightAt(s.x, s.z)) + 1;
        p.set(s.x, y, s.z, B.LOG); p.set(s.x, y + 1, s.z, B.SIGN);
      }
    },
  });
  for (const s of signs) out.interact.set(`${s.x},${Math.floor(heightAt(s.x, s.z)) + 2},${s.z}`, { type: 'sign', text: s.text, label: 'Signpost' });
}

// The war camps on the Katze Plains, standing from the Kingdom's muster (day 150) until the Sorcerer King's spell
// (day 160): the Royal Army's sprawl of tents on the west of the plain with a stake line before it, and the
// Empire's ordered camp inside a palisade on the east with a forward post west of its gate. Each has a command
// pavilion where the battle orders are posted (rpg/war.js CAMPS).
const gy = (x, z) => Math.floor(heightAt(x, z));
// Make the ground under a rectangle level at y (fill up with dirt, cut down to air), for a tent or pavilion.
function level(p, x0, z0, x1, z1, y, top = B.GRASS) {
  p.cols(x0, z0, x1, z1, (x, z) => {
    const g = gy(x, z);
    for (let yy = Math.min(g, y) - 1; yy <= y; yy++) p.set(x, yy, z, yy === y ? top : B.DIRT);
    for (let yy = y + 1; yy <= Math.max(g, y) + 3; yy++) p.set(x, yy, z, B.AIR);
  });
}
// A ridge tent 5 wide (across) and len long, its open end at the + end of its length (along 'x' or 'z'): canvas
// in two colours (body below, band and ridge above), a closed back, a pole and a bedroll inside.
function tent(p, cx, cz, along, len, body, band, ridge) {
  const y = gy(cx, cz), half = len >> 1;
  const at = (t, a, h, b) => (along === 'x' ? p.set(cx + t, y + h, cz + a, b) : p.set(cx + a, y + h, cz + t, b));
  level(p, cx - (along === 'x' ? half : 2), cz - (along === 'x' ? 2 : half), cx + (along === 'x' ? half + 1 : 2), cz + (along === 'x' ? 2 : half + 1), y);
  for (let t = -half; t <= half; t++) {
    for (let k = 0; k < 3; k++) { const c = k === 2 ? ridge : k === 1 ? band : body; at(t, -(2 - k), 1 + k, c); at(t, 2 - k, 1 + k, c); }
    if (t === -half) { at(t, -1, 1, body); at(t, 0, 1, body); at(t, 1, 1, body); at(t, 0, 2, band); } // the back, closed
  }
  at(half + 1, 0, 1, B.FENCE); at(half + 1, 0, 2, B.FENCE); // the front pole
  at(-half + 1, 0, 1, B.CARPET); at(-half + 2, 0, 1, B.CARPET); // a bedroll
}
// A command pavilion: an open-fronted canopy on posts, walls on three sides, a table with the campaign map, and the
// battle-orders board against the back wall. Its front faces -z. Returns the board's cell.
function pavilion(p, cx, cz, body, stripe, banner) {
  const y = gy(cx, cz), x0 = cx - 4, x1 = cx + 4, z0 = cz - 3, z1 = cz + 3;
  level(p, x0 - 1, z0 - 2, x1 + 1, z1 + 1, y, B.PATH);
  for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [cx, z0], [cx, z1]]) p.box(x, y + 1, z, x, y + 4, z, B.LOG);
  // walls: the back and both sides, cloth two high
  for (let x = x0; x <= x1; x++) for (let h = 1; h <= 2; h++) if (p.get(x, y + h, z1) === B.AIR) p.set(x, y + h, z1, h === 2 ? stripe : body);
  for (let z = z0 + 1; z < z1; z++) for (let h = 1; h <= 2; h++) { p.set(x0, y + h, z, h === 2 ? stripe : body); p.set(x1, y + h, z, h === 2 ? stripe : body); }
  // the roof: a gable along x, striped
  for (let x = x0 - 1; x <= x1 + 1; x++) {
    const c = (x & 1) ? body : stripe;
    for (let z = z0 - 1; z <= z1 + 1; z++) p.set(x, y + 4, z, c);
    for (let z = z0 + 1; z <= z1 - 1; z++) p.set(x, y + 5, z, c);
    p.set(x, y + 6, cz, B.WOOL_WHITE);
  }
  // the map table and the officers' chairs
  for (let x = cx - 1; x <= cx + 1; x++) p.set(x, y + 1, cz, B.TABLE);
  p.set(cx - 2, y + 1, cz, B.CHAIR); p.set(cx + 2, y + 1, cz, B.CHAIR); p.set(cx, y + 1, cz - 1, B.CHAIR);
  p.set(x0 + 1, y + 1, z1 - 1, B.CHEST); p.set(x1 - 1, y + 1, z1 - 1, B.DESK); p.set(x1 - 1, y + 1, z0 + 1, B.RACK);
  p.set(cx, y + 1, z1 - 1, B.BOARD);
  // banners on poles either side of the open front
  for (const x of [x0 - 2, x1 + 2]) { p.box(x, y + 1, z0 - 1, x, y + 5, z0 - 1, B.FENCE); p.set(x, y + 6, z0 - 1, banner); p.set(x, y + 5, z0 - 2, banner); }
  p.set(cx - 2, y + 4, z0 - 1, B.LANTERN); p.set(cx + 2, y + 4, z0 - 1, B.LANTERN);
  return { x: cx, y: y + 1, z: z1 - 1 };
}
// a cookfire with log seats round it
function cookfire(p, x, z) {
  const y = gy(x, z);
  p.set(x, y + 1, z, B.CAMPFIRE);
  for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2]]) p.set(x + dx, y + 1, z + dz, B.BENCH);
  p.set(x, y, z, B.COBBLE);
}
// The clearing the fight in the northern forest burned into the trees (sim/director.js god_battle sets 'tob.scar';
// the trees burn to stumps and leave ash and fused stone. Before the duel, the clearing is unburnt.
const TREE = new Set([B.LOG, B.LEAVES, B.PINE_LEAVES, B.BIRCH_LOG, B.BIRCH_LEAVES, B.BUSH, B.TALLGRASS, B.FLOWER_RED, B.FLOWER_YELLOW, B.MUSHROOM, B.HERB]);
const TRUNK = new Set([B.LOG, B.BIRCH_LOG]);
function tobScarPlan(out) {
  const { x: cx, z: cz, r } = TOB_SCAR, y0 = gy(cx, cz);
  out.push({
    id: 'tob_scar', bbox: [cx - r - 2, y0 - 8, cz - r - 2, cx + r + 2, y0 + 30, cz + r + 2],
    paint(p, flags) {
      const burnt = flags['tob.scar'];
      if (!burnt && !flags['tob.clearing']) return;
      p.cols(cx - r - 2, cz - r - 2, cx + r + 2, cz + r + 2, (x, z) => {
        const d = Math.hypot(x - cx, z - cz), n = hash2(x * 7 + 3, z * 13 + 1);
        const edge = r + (n - 0.5) * 4; // a ragged edge, not a circle
        if (d > edge) return;
        // the top of the ground here (under whatever grew on it)
        let y = gy(x, z) + 3;
        while (y > 1 && (p.get(x, y, z) === 0 || TREE.has(p.get(x, y, z)))) y--;
        if (p.get(x, y, z) < 0) return;
        // everything that grew here burned: a trunk leaves a charred stump, the rest is gone
        const trunk = TRUNK.has(p.get(x, y + 1, z));
        for (let k = 1; k <= 26; k++) { const b = p.get(x, y + k, z); if (b === 0 || TREE.has(b)) p.set(x, y + k, z, 0); }
        if (!burnt) return;
        if (trunk && d > 6) for (let k = 1, h = 1 + Math.floor(n * 3); k <= h; k++) p.set(x, y + k, z, B.CHARRED);
        // the ground: fused stone at the heart, a step down; grey ash round it; scorched earth to the edge
        if (d < 5) { p.set(x, y, z, 0); p.set(x, y - 1, z, n < 0.6 ? B.STONE : B.COBBLE); }
        else if (d < edge * 0.7) p.set(x, y, z, n < 0.15 ? B.GRAVEL : B.ASH);
        else p.set(x, y, z, n < 0.55 ? B.ASH : B.DIRT);
      });
    },
  });
}
function katzeCampPlan(out) {
  // --- the Royal Army: a sprawl of red-and-white tents round lanes, the stake line before it to the east
  const cx = 790, cz = 878;
  const KB = { x: cx, y: gy(cx, cz + 1) + 1, z: cz + 3 }; // pavilion() at (cx, cz + 1) puts its board here
  out.push({
    id: 'katze_camp', bbox: [cx - 40, 10, cz - 24, cx + 52, 50, cz + 24],
    paint(p, flags) {
      if (!flags['katze.camp']) return;
      // lanes: east–west through the middle and north–south past the pavilion
      p.cols(cx - 38, cz - 1, cx + 38, cz + 1, (x, z) => { const y = gy(x, z); if (p.get(x, y, z) === B.GRASS || p.get(x, y, z) === B.DIRT) p.set(x, y, z, B.PATH); });
      for (let i = -4; i <= 4; i++) for (let j = -2; j <= 2; j++) {
        if (Math.abs(i) <= 1 && Math.abs(j) <= 1) continue; // the pavilion's square
        if (j === 0) continue; // the lane
        const tx = cx + i * 8, tz = cz + j * 9 + (j > 0 ? 1 : -1);
        tent(p, tx, tz, 'z', 5, B.WOOL_WHITE, B.WOOL_RED, B.WOOL_RED);
        if ((i + j + 9) % 3 === 0) cookfire(p, tx + 4, tz + (j > 0 ? -4 : 4));
        else if ((i + j + 9) % 3 === 1) { const y = gy(tx + 4, tz); p.set(tx + 4, y + 1, tz, B.BARREL); p.set(tx + 4, y + 1, tz + 1, B.CRATE); }
        else { const y = gy(tx + 4, tz); p.set(tx + 4, y + 1, tz, B.RACK); }
      }
      pavilion(p, cx, cz + 1, B.WOOL_WHITE, B.WOOL_RED, B.BANNER_KING);
      // the horse lines and hay on the north edge
      for (let x = cx - 30; x <= cx - 14; x++) { const y = gy(x, cz - 22); p.set(x, y + 1, cz - 22, (x & 3) === 0 ? B.LOG : B.FENCE); }
      for (const x of [cx - 26, cx - 18]) { const y = gy(x, cz - 20); p.set(x, y + 1, cz - 20, B.HAY); }
      // the stake line: a row of sharpened stakes leaning east, with gaps for the army's own sorties
      for (let z = cz - 22; z <= cz + 22; z++) {
        if ((z >= cz - 5 && z <= cz - 4) || (z >= cz + 4 && z <= cz + 5) || (z >= cz - 16 && z <= cz - 15) || (z >= cz + 15 && z <= cz + 16)) continue;
        const x = cx + 48, y = gy(x, z);
        p.set(x, y + 1, z, B.LOG); p.set(x, y + 2, z, B.FENCE);
        if (z & 1) p.set(x + 1, y + 1, z, B.FENCE);
      }
    },
  });
  out.interact.set(`${KB.x},${KB.y},${KB.z}`, { type: 'board', war: 'kingdom', label: 'Battle orders of the Royal Army' });
  out.meta.katzeCamp = { center: { x: cx, z: cz }, board: KB, stakes: cx + 48 };
  // --- the Empire: ordered rows of blue tents inside a log palisade, gates west and east, a forward post outside
  const ex = 968, ez = 846, X0 = ex - 24, X1 = ex + 24, Z0 = ez - 20, Z1 = ez + 20;
  const EB = { x: ex, y: gy(ex, ez + 1) + 1, z: ez + 3 };
  out.push({
    id: 'imperial_camp', bbox: [X0 - 40, 10, Z0 - 2, X1 + 2, 50, Z1 + 2],
    paint(p, flags) {
      if (!flags['katze.camp']) return;
      // the palisade, with a walk of packed earth inside it and gates in the middle of the west and east sides
      for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) {
        const edge = x === X0 || x === X1 || z === Z0 || z === Z1;
        if (!edge) continue;
        if ((x === X0 || x === X1) && Math.abs(z - ez) <= 2) continue;
        const y = gy(x, z);
        p.box(x, y + 1, z, x, y + 3, z, B.LOG);
        if (((x + z) & 1) === 0) p.set(x, y + 4, z, B.FENCE);
      }
      for (const x of [X0, X1]) for (const dz of [-3, 3]) { const y = gy(x, ez + dz); p.box(x, y + 1, ez + dz, x, y + 5, ez + dz, B.LOG); p.set(x, y + 6, ez + dz, B.BANNER_EMPIRE); }
      p.cols(X0 - 12, ez - 1, X1 + 1, ez + 1, (x, z) => { const y = gy(x, z); p.set(x, y, z, B.PATH); });
      for (let i = -3; i <= 3; i++) for (const j of [-2, -1, 1, 2]) {
        if (Math.abs(i) <= 1 && Math.abs(j) <= 1) continue;
        tent(p, ex + i * 6, ez + j * 8 + (j > 0 ? 0 : -1), 'z', 5, B.WOOL_BLUE, B.WOOL_BLUE, B.WOOL_WHITE);
      }
      pavilion(p, ex, ez + 1, B.WOOL_BLUE, B.WOOL_WHITE, B.BANNER_EMPIRE);
      for (const [x, z] of [[ex - 14, ez + 4], [ex + 14, ez + 4]]) cookfire(p, x, z);
      for (const [x, z] of [[ex - 18, ez - 4], [ex + 18, ez - 4], [ex - 10, ez - 4]]) { const y = gy(x, z); p.set(x, y + 1, z, B.RACK); p.set(x + 1, y + 1, z, B.ARMORSTAND); }
      // the forward post west of the gate: a few tents, braziers, a supply wagon's load of crates and sacks
      const fx = X0 - 12;
      for (const [x, z] of [[fx, ez - 6], [fx - 6, ez - 6], [fx, ez + 6]]) tent(p, x, z, 'z', 5, B.WOOL_BLUE, B.WOOL_BLUE, B.WOOL_WHITE);
      for (const [x, z] of [[fx + 4, ez - 3], [fx - 4, ez + 3]]) { const y = gy(x, z); p.set(x, y + 1, z, B.COBBLE); p.set(x, y + 2, z, B.CAMPFIRE); }
      { const x = fx - 6, z = ez + 6, y = gy(x, z); p.box(x - 1, y + 1, z - 1, x + 1, y + 1, z + 1, B.CRATE); p.set(x, y + 2, z, B.SACKS); p.set(x + 2, y + 1, z, B.BARREL); }
    },
  });
  out.interact.set(`${EB.x},${EB.y},${EB.z}`, { type: 'board', war: 'empire', label: 'Battle orders of the Imperial army' });
  out.meta.imperialCamp = { center: { x: ex, z: ez }, board: EB, gate: { x: X0, z: ez }, post: { x: X0 - 12, z: ez } };
}

// --- Plan ---------------------------------------------------------------------------------------
// An empty plan: the structures, the anchors people use (meta), the buildings by id and what can be used in them.
export function newPlan() {
  const out = [];
  out.meta = {};
  out.buildings = {};
  out.interact = new Map();
  out.addBuilding = (parts) => {
    for (const s of parts) {
      out.push(s);
      if (!s.meta) continue;
      out.buildings[s.id] = s.meta;
      const m = s.meta;
      m.beds.forEach((b) => { if (b.bed) out.interact.set(`${b.bed.x},${b.bed.y},${b.bed.z}`, { type: 'bed', building: m.id, label: 'Bed' }); });
      m.rooms.forEach((r, i) => {
        const info = { type: 'bed', building: m.id, room: i, label: 'Inn bed (room ' + (i + 1) + ')' };
        for (const dz of [0, 1]) {
          const off = frameOffset(m, dz);
          out.interact.set(`${r.bed.x + off.x},${r.bed.y},${r.bed.z + off.z}`, info);
        }
        if (r.chest) out.interact.set(`${r.chest.x},${r.chest.y},${r.chest.z}`, { type: 'chest', building: m.id, room: i, owner: 'inn', label: 'Room chest' });
      });
      m.chests.forEach((c) => out.interact.set(`${c.x},${c.y},${c.z}`, { type: 'chest', building: m.id, label: 'Chest' }));
      if (m.board) for (const [dx, dy] of [[0, 0], [0, 1]]) for (const dz of [0, 1]) { const q = { x: m.board.x, y: m.board.y + dy, z: m.board.z }; const alt = frameOffset(m, dz); out.interact.set(`${q.x + alt.x},${q.y},${q.z + alt.z}`, { type: 'board', building: m.id, place: m.place, label: 'Quest board' }); }
      m.stations.forEach((st) => out.interact.set(`${st.x},${st.y},${st.z}`, { type: st.type, building: m.id, label: st.type[0].toUpperCase() + st.type.slice(1) }));
    }
  };
  return out;
}
export function buildPlan() {
  const out = newPlan();
  erantelPlan(out);
  carnePlan(out);
  hollinPlan(out);
  waystationPlan(out);
  stablePlan(out);
  provingPlan(out);
  coachStops(out, COACH_STOPS);
  ttTrail(out);
  viewStones(out);
  nazarickPlan(out);
  wiseKingPlan(out);
  goblinCampPlan(out);
  hideoutPlan(out);
  minePlan(out);
  cryptPlan(out);
  greenClawPlan(out);
  for (const id of Object.keys(LIZARD_VILLAGES)) lizardVillagePlan(out, id);
  signsPlan(out);
  saviorPlan(out);
  relicPlan(out);
  treasurePlan(out);
  katzeCampPlan(out);
  tobScarPlan(out);
  mentorGrounds(out, 'land'); // the mentors' own ground (world/grounds.js)
  ownedPlan(out); // last, so it paints over what stands there
  return out;
}
// The notice board spans two cells along the wall; compute the offset of the second one.
function frameOffset(m, dz) {
  if (!dz) return { x: 0, z: 0 };
  const r = m.rot;
  // local +lz maps to: rot0 +z, rot1 -x, rot2 -z, rot3 +x
  return r === 0 ? { x: 0, z: 1 } : r === 1 ? { x: -1, z: 0 } : r === 2 ? { x: 0, z: -1 } : { x: 1, z: 0 };
}

// --- What you own ---------------------------------------------------------------------------------
// The premises you trade from (rpg/careers.js PREMISES) and the rooms under your guild house (rpg/guildbase.js),
// painted last over whatever stands there and only while a world flag says so. game.js keeps the flags in step
// with the save: 'shop.<premises>' is 0 while the place is not yours, else what is on show (the letters of the
// kinds of goods, most stocked first, then how many display places they fill); 'guild.base' names the house
// that is the guild's base, and 'guild.room.<id>' is 2 for a built room, 1 for one standing unstaffed.
export const BASE_HOUSES = ['er_forsale_a', 'er_forsale_b', 'carne_h7'];
export const ROOM_ORDER = ['barracks', 'infirmary', 'workshop', 'yard', 'office', 'vault'];
// goods by kind (the letters of rpg/owned.js WARE_LETTER), each as a prop, two high where it stacks
const WARE = { w: [B.RACK], a: [B.ARMORSTAND, B.ARMORSTAND], p: [B.SHELF, B.SHELF], f: [B.BARREL], h: [B.SACKS], o: [B.CRATE, B.CRATE], d: [B.CRATE], m: [B.BOOKSHELF, B.BOOKSHELF], x: [B.SHELF, B.SHELF] };
export function displayOf(v) {
  if (!v) return null;
  const s = String(v);
  return { cats: s.replace(/[^a-z]/g, '').split('').filter((c) => WARE[c]), n: +(s.match(/\d+/)?.[0] || 0) };
}
// Fill display cells [lx, lz] (most prominent first) with the goods on show, cycling through the kinds;
// the cells left over get `bare` (an empty shelf) or nothing.
function showWares(F, p, cells, v, bare) {
  const D = displayOf(v);
  cells.forEach(([lx, lz], i) => {
    const k = D && D.cats.length && i < D.n ? D.cats[i % D.cats.length] : null;
    for (let ly = 1; ly <= 2; ly++) F.set(p, lx, ly, lz, 0);
    (k ? WARE[k] : bare || []).forEach((b, dy) => F.set(p, lx, 1 + dy, lz, b));
  });
}
const pkey = (q) => `${q.x},${q.y},${q.z}`;

function ownedPlan(out) {
  const mk = ER.market, erBase = PLACES.erantel.base, way = PLACES.waystation;
  // where whoever minds each one stands, behind its counter and facing it (game/entities.js syncClerks)
  const clerks = out.meta.clerks = {};
  const behind = (pid, F, stand, counter) => { const a = F.pt(...stand), b = F.pt(...counter); clerks[pid] = { ...a, yaw: Math.atan2(b.x - a.x, b.z - a.z) }; };
  // a market stall on E-Rantel's square, between the rows and facing the fountain (the inner wall cuts across the
  // square's west end); another in the waystation yard
  stallPlan(out, 'er_stall', mk.x - 9, mk.z - 2, 1, erBase, behind);
  stallPlan(out, 'way_stall', way.x + 3, way.z + 8, 0, way.base, behind);
  // a corner of the Carne store, by the door: a counter where the sacks stood, a column of your goods
  {
    const st = out.buildings.carne_store, F = frame(st.ox, st.oy, st.oz, st.w, st.d, st.rot);
    out.interact.set(pkey(F.pt(st.w - 2, 1, 2)), { type: 'counter', shop: 'carne_corner', label: 'your corner of the store' });
    behind('carne_corner', F, [st.w - 2, 1, 3], [st.w - 2, 1, 2]);
    out.push({
      id: 'shop_carne_corner', bbox: st.bbox,
      paint(p, flags) {
        const v = flags['shop.carne_corner'];
        if (!v) return;
        F.set(p, st.w - 2, 1, 2, B.COUNTER);
        showWares(F, p, [[st.w - 2, 1]], v, null);
      },
    });
  }
  // the shopfront on the square: bare and for sale, or a counter across the room and shelves of your goods
  {
    const m = out.buildings.er_shopfront, F = frame(m.ox, m.oy, m.oz, m.w, m.d, m.rot);
    const sign = F.pt(Math.floor(m.w / 2) + 2, 1, -1);
    out.interact.set(pkey(sign), { type: 'sign', premises: 'er_shop', label: 'For sale' });
    for (let lx = 1; lx <= m.w - 4; lx++) out.interact.set(pkey(F.pt(lx, 1, 3)), { type: 'counter', shop: 'er_shop', label: 'your shop' });
    behind('er_shop', F, [3, 1, 4], [3, 1, 3]); // between the counter and the shelves
    out.push({
      id: 'shop_er_shop', bbox: m.bbox,
      paint(p, flags) {
        const v = flags['shop.er_shop'];
        if (!v) { F.set(p, Math.floor(m.w / 2) + 2, 1, -1, B.SIGN); return; }
        for (let lx = 1; lx <= m.w - 4; lx++) F.set(p, lx, 1, 3, B.COUNTER);
        const back = []; for (let lx = 1; lx <= m.w - 2; lx++) back.push([lx, m.d - 2]);
        const D = displayOf(v);
        showWares(F, p, back, D && D.n ? v : null, [B.SHELF_BARE, B.SHELF_BARE]);
        if (D && D.n > back.length) showWares(F, p, [[1, 1], [m.w - 2, 1]], D.cats.join('') + (D.n - back.length), null);
        F.set(p, Math.floor(m.w / 2), 3, 2, B.LANTERN); F.set(p, Math.floor(m.w / 2), 3, m.d - 3, B.LANTERN);
      },
    });
  }
  for (const id of BASE_HOUSES) if (out.buildings[id]) undercroftPlan(out, out.buildings[id]);
}

// A stall five wide and four deep: a counter along the front (lz 0), the stallholder's row, your goods in a row
// with one more at the side, and a cloth wall at the back between the corner posts, under a striped awning; to
// let, it is the bare posts and a sign where the counter would be.
function stallPlan(out, pid, ox, oz, rot, base, behind) {
  const F = frame(ox, base, oz, 5, 4, rot);
  behind?.(pid, F, [2, 1, 1], [2, 1, 0]);
  for (const lx of [1, 2, 3]) out.interact.set(pkey(F.pt(lx, 1, 0)), { type: 'counter', shop: pid, label: 'your stall' });
  out.interact.set(pkey(F.pt(2, 1, 0)), { type: 'counter', shop: pid, premises: pid, label: 'your stall' });
  out.push({
    id: 'shop_' + pid, bbox: F.bbox(2, 6),
    paint(p, flags) {
      const v = flags['shop.' + pid];
      for (const [lx, lz] of [[0, 0], [4, 0], [0, 3], [4, 3]]) for (let ly = 1; ly <= 3; ly++) F.set(p, lx, ly, lz, B.LOG);
      if (!v) { F.set(p, 2, 1, 0, B.SIGN); return; }
      for (let lx = 0; lx <= 4; lx++) for (let lz = -1; lz <= 3; lz++) F.set(p, lx, 4, lz, lx % 2 ? B.WOOL_WHITE : B.WOOL_BLUE);
      for (let lx = 1; lx <= 3; lx++) for (let ly = 1; ly <= 3; ly++) F.set(p, lx, ly, 3, ly === 3 ? B.WOOL_BLUE : B.CLOTH_GREEN);
      for (const lx of [1, 2, 3]) F.set(p, lx, 1, 0, B.COUNTER);
      showWares(F, p, [[2, 2], [1, 2], [3, 2], [0, 1]], v, null);
      F.set(p, 2, 3, 1, B.LANTERN);
    },
  });
}

// The guild's undercroft: from the floor of the house a stair (two wide, at the door's column) runs down under
// the back wall to a vaulted corridor; off it, three chambers a side, one for each room of the base. A room you
// have not built is a bricked-up arch with a sign; a built one is furnished, and lit while its upkeep is paid.
const ROOM_NAME = { barracks: 'Barracks', infirmary: 'Infirmary', workshop: 'Workshops', yard: 'Training hall', office: 'Contract office', vault: 'Vault' };
function undercroftPlan(out, m) {
  const F = frame(m.ox, m.oy, m.oz, m.w, m.d, m.rot);
  const sx = Math.floor(m.w / 2), s0 = m.d - 5, z0 = s0 + 8, c0 = sx - 1, c1 = sx + 2;
  const FL = -8, feet = FL + 1; // the floor block; rooms are air from -7 to -4, the vault overhead at -3
  const sides = [{ dir: -1, wall: c0 - 1, u0: c0 - 2 }, { dir: 1, wall: c1 + 1, u0: c1 + 2 }];
  const rooms = ROOM_ORDER.map((id, i) => ({ id, s: sides[i % 2], k: Math.floor(i / 2) }));
  const at = (r, u, v) => [r.s.u0 + r.s.dir * u, z0 + 1 + 7 * r.k + v]; // u: 0 by the corridor .. 5 at the far wall
  const pt = (r, u, v, dy = 0) => { const [lx, lz] = at(r, u, v); return F.pt(lx, feet + dy, lz); };
  // furniture: [u, v, dy, block, interact?]
  const FURN = {
    barracks: [[5, 0, 0, B.BED], [4, 0, 0, B.BED], [5, 2, 0, B.BED], [4, 2, 0, B.BED], [5, 4, 0, B.BED], [4, 4, 0, B.BED], [3, 0, 0, B.CHEST, 'locker'], [3, 4, 0, B.CHEST, 'locker'],
      [1, 5, 0, B.TABLE], [2, 5, 0, B.TABLE], [1, 4, 0, B.BENCH], [2, 4, 0, B.BENCH], [0, 0, 0, B.RACK], [2, 2, 3, B.LANTERN]],
    infirmary: [[5, 0, 0, B.BED], [5, 2, 0, B.BED], [5, 4, 0, B.BED], [5, 1, 0, B.POTS], [5, 3, 0, B.POTS], [0, 5, 0, B.SHELF], [0, 5, 1, B.SHELF], [1, 5, 0, B.SHELF], [1, 5, 1, B.SHELF],
      [1, 0, 0, B.TABLE], [2, 0, 0, B.TABLE], [1, 1, 0, B.CHAIR], [3, 2, 3, B.LANTERN]],
    workshop: [[5, 0, 0, B.FORGE, 'forge'], [5, 0, 1, B.COBBLE], [5, 0, 2, B.COBBLE], [5, 0, 3, B.COBBLE], [5, 1, 0, B.BARREL], [3, 0, 0, B.ANVIL, 'anvil'], [5, 4, 0, B.ALCHEMY, 'alchemy'], [5, 5, 0, B.SHELF], [5, 5, 1, B.SHELF],
      [0, 5, 0, B.KITCHEN, 'kitchen'], [1, 5, 0, B.SACKS], [0, 0, 0, B.CRATE], [0, 0, 1, B.CRATE], [2, 3, 3, B.LANTERN]],
    yard: [[2, 1, 0, B.DUMMY], [2, 1, 1, B.DUMMY], [2, 4, 0, B.DUMMY], [2, 4, 1, B.DUMMY], [5, 2, 0, B.TARGET], [5, 3, 0, B.TARGET], [0, 0, 0, B.RACK], [0, 5, 0, B.ARMORSTAND], [0, 5, 1, B.ARMORSTAND],
      [4, 0, 0, B.BARREL], [3, 3, 3, B.LANTERN]],
    office: [[5, 2, 0, B.DESK, 'ledger'], [4, 3, 0, B.CHAIR], [1, 0, 0, B.BOOKSHELF], [1, 0, 1, B.BOOKSHELF], [2, 0, 0, B.BOOKSHELF], [2, 0, 1, B.BOOKSHELF], [3, 0, 0, B.BOOKSHELF], [3, 0, 1, B.BOOKSHELF],
      [2, 5, 1, B.BOARD, 'cboard'], [3, 5, 1, B.BOARD, 'cboard'], [2, 5, 2, B.BOARD, 'cboard'], [3, 5, 2, B.BOARD, 'cboard'], [5, 5, 0, B.CHEST, 'files'], [2, 2, 3, B.LANTERN]],
    vault: [[5, 2, 0, B.STRONGBOX, 'treasury'], [5, 3, 0, B.STRONGBOX, 'treasury'], [5, 0, 0, B.CRATE], [4, 0, 0, B.CRATE], [5, 0, 1, B.CRATE], [5, 5, 0, B.BARREL], [4, 5, 0, B.POTS], [2, 2, 3, B.LANTERN]],
  };
  const LABEL = { locker: 'Footlocker', forge: 'Forge', anvil: 'Anvil', alchemy: 'Alchemy', kitchen: 'Kitchen', ledger: 'Guild ledger', cboard: 'Contract board', files: 'Contract files', treasury: 'Guild treasury' };
  // interactions are fixed; the blocks that answer them are only there while the room is
  for (const r of rooms) for (const [u, v, dy, b, what] of FURN[r.id]) {
    const q = pt(r, u, v, dy), key = pkey(q);
    if (b === B.BED) out.interact.set(key, { type: 'bed', building: m.id, label: r.id === 'infirmary' ? 'Cot' : 'Bunk' });
    else if (b === B.CHEST) out.interact.set(key, { type: 'chest', building: m.id, label: LABEL[what], undercroft: true });
    else if (what === 'cboard') out.interact.set(key, { type: 'board', building: m.id, guild: true, label: LABEL[what] });
    else if (what) out.interact.set(key, { type: what, building: m.id, label: LABEL[what] });
  }
  for (const r of rooms) {
    const [lx, lz] = [r.s.wall - r.s.dir, z0 + 1 + 7 * r.k + 2];
    out.interact.set(pkey(F.pt(lx, feet, lz)), { type: 'sign', room: r.id, label: ROOM_NAME[r.id] });
  }
  // where guild members stand at work in each room, and where they sleep once there are bunks
  const STAND = { barracks: [2, 2], infirmary: [3, 2], workshop: [3, 1], yard: [3, 2], office: [4, 2], vault: [3, 2] };
  for (const r of rooms) m['gr_' + r.id] = pt(r, ...STAND[r.id]);
  m.gr_bunk_0 = pt(rooms[0], 3, 1); m.gr_bunk_1 = pt(rooms[0], 3, 2); m.gr_bunk_2 = pt(rooms[0], 3, 5);
  m.gr_hall = F.pt(sx, feet, z0 + 4);
  // bounding box over the stair and the whole vault, in world space
  const cs = [F.pt(c0 - 8, -10, s0), F.pt(c1 + 8, -10, s0), F.pt(c0 - 8, -10, z0 + 22), F.pt(c1 + 8, -10, z0 + 22)];
  const bbox = [Math.min(...cs.map((q) => q.x)), m.oy - 10, Math.min(...cs.map((q) => q.z)), Math.max(...cs.map((q) => q.x)), m.oy + 2, Math.max(...cs.map((q) => q.z))];
  // floorY: the house floor; below it, inside box [x0, z0, x1, z1], you are in the undercroft (game.js interior)
  m.undercroft = { stairTop: F.pt(sx, 1, s0), landing: F.pt(sx, feet, z0 + 1), floorY: m.oy, box: [bbox[0], bbox[2], bbox[3], bbox[5]] };
  const box = (x0, y0, z0_, x1, y1, z1, b) => { for (let lx = Math.min(x0, x1); lx <= Math.max(x0, x1); lx++) for (let ly = Math.min(y0, y1); ly <= Math.max(y0, y1); ly++) for (let lz = Math.min(z0_, z1); lz <= Math.max(z0_, z1); lz++) b(lx, ly, lz); };
  out.push({
    id: 'under_' + m.id, bbox,
    paint(p, flags) {
      if (flags['guild.base'] !== m.id) return;
      const set = (b) => (lx, ly, lz) => F.set(p, lx, ly, lz, b);
      // solid rock and masonry round everything first, then cut the spaces out of it
      box(sx - 1, -9, s0 + 1, sx + 2, -1, z0 - 1, set(B.STONEBRICK));
      box(c0 - 8, -9, z0 - 1, c1 + 8, -3, z0 + 22, set(B.STONEBRICK));
      box(c0, -7, z0, c1, -4, z0 + 21, set(0)); // the corridor
      for (let lz = z0; lz <= z0 + 21; lz++) for (let lx = sx; lx <= sx + 1; lx++) F.set(p, lx, FL, lz, B.CARPET);
      for (const lz of [z0 + 3, z0 + 10, z0 + 17]) F.set(p, sx, -4, lz, B.LANTERN);
      // the end of the corridor: the guild's colours on the wall, a bench under them
      box(sx, -6, z0 + 22, sx + 1, -5, z0 + 22, set(B.WOOL_BLUE)); F.set(p, sx, -4, z0 + 22, B.GOLD); F.set(p, sx + 1, -4, z0 + 22, B.GOLD);
      box(c0, -7, z0 + 21, c1, -7, z0 + 21, set(B.BENCH));
      // the stair: step i's tread is at -i, with three cells of headroom over it (cutting the floor above steps 1-3)
      // (world/stairs.js: small treads all the way, from the floor of the corridor to the floor of the house, and a
      // balustrade down either side of the opening up there)
      const foot = F.pt(0, 0, 1), head = F.pt(0, 0, 0), up = stairTo(head.x - foot.x, head.z - foot.z, true);
      for (let lx = sx; lx <= sx + 1; lx++) { F.set(p, lx, -1, s0, B.STONEBRICK); F.set(p, lx, 0, s0, up); }
      for (let i = 1; i <= 3; i++) for (const lx of [sx - 1, sx + 2]) { const q = F.pt(lx, 1, s0 + i); guard(p, q.x, q.y, q.z); }
      for (let i = 1; i <= 8; i++) for (let lx = sx; lx <= sx + 1; lx++) {
        const lz = s0 + i;
        F.set(p, lx, -i, lz, i < 8 ? up : B.STONEBRICK);
        if (i < 8) F.set(p, lx, -i - 1, lz, B.STONEBRICK);
        for (let ly = -i + 1; ly <= Math.min(-i + 3, 0); ly++) F.set(p, lx, ly, lz, 0);
        if (-i + 4 <= -1) F.set(p, lx, -i + 4, lz, B.STONEBRICK);
      }
      for (const i of [4, 7]) F.set(p, sx - 1, -i + 2, s0 + i, B.LANTERN); // lamps in niches down the stair
      for (const r of rooms) {
        const st = flags['guild.room.' + r.id] || 0;
        const [dl, dz] = [r.s.wall, z0 + 1 + 7 * r.k + 2];
        if (!st) { F.set(p, dl - r.s.dir, feet, dz, B.SIGN); continue; } // bricked up, with a sign
        for (let u = 0; u <= 5; u++) for (let v = 0; v <= 5; v++) {
          const [lx, lz] = at(r, u, v);
          for (let ly = -7; ly <= -4; ly++) F.set(p, lx, ly, lz, 0);
          F.set(p, lx, FL, lz, r.id === 'yard' ? B.SAND : r.id === 'vault' ? B.STONEBRICK : B.PLANKS);
        }
        for (let ly = -7; ly <= -5; ly++) for (const dv of [0, 1]) F.set(p, dl, ly, dz + dv, 0); // the arch
        for (const [u, v, dy, b] of FURN[r.id]) if (b !== B.LANTERN || st === 2) { const [lx, lz] = at(r, u, v); F.set(p, lx, feet + dy, lz, b); }
        if (st === 1) F.set(p, dl - r.s.dir, feet, dz, B.SIGN); // unstaffed: a sign says why it is dark
      }
    },
  });
}
