// Trap Trick's places as maps of this game (game/ttland.js walks them): Thistlewick, her town; Reiner's farm down the
// lane from its south gate; the Mage Academy up the east road; and her Wonder Garden through the door in the alley.
// Each is a map of its own, like a foreign city: the ground is a level floor of TT_GROUND, never drawn, at TT_Y, and
// what stands on it is her own scenery, drawn by js/tt/land.js at an offset (TT_PLACES[place].O) so that her place's
// own metres (x, z) are this map's x - O[0], z - O[1]. What is in the way, and the Academy's upper floors, are hers
// too (js/tt/walk.js, through game/physics.js's world.after).
import { B } from '../data/blocks.js';
import { WORLD, BIOME } from './geo.js';
import { idx, computeTop } from './gen.js';

const { CS, H } = WORLD;
export const TT_Y = 24;          // the height of her ground in this game's blocks
export const TT_MAP_PPM = 6;     // the overhead maps (tools/tt_map.mjs): pixels to the metre
// what each overhead map covers, in her place's own metres: [x0, z0, x1, z1]
export const TT_MAP = { town: [-42, -50, 70, 42], farm: [-36, -26, 28, 34], academy: [-52, -48, 52, 52], garden: [-14, -14, 14, 14] };

// O: where her place's own (0, 0) is on this map. X, Z: the map's size (whole chunks). arrive: where you come in, by the
// way you came (her coordinates, and the way you face). The Academy's and the farm's houses stand far off at x 600,
// as in her game: their doors take you there.
export const TT_PLACES = {
  town: {
    O: [80, 80], X: 160, Z: 160, name: 'Thistlewick', full: 'Thistlewick, a market town of Trap Trick\'s own world',
    arrive: { trail: [0, 29.5, Math.PI], farm: [0, 29.5, Math.PI], academy: [60, 0, -Math.PI / 2], garden: [-17.7, -4.5, Math.PI / 2] },
    landmarks: [['the fountain', 0, 0], ['the forge', 10.5, -6.5], ['the bakery stall', 0.5, -8.6], ['the alley', -16, -4.5], ['the south gate', 0, 32], ['the east gate', 32, 0], ['the windmill', 48, -9], ['the road to the Academy', 50, 0]],
  },
  farm: {
    O: [48, 40], X: 672, Z: 96, name: 'Reiner\'s farm', full: 'Reiner\'s farm, outside Thistlewick',
    arrive: { town: [0.5, 19.2, Math.PI], kitchenOut: [-7, -3.6, 0], kitchenIn: [601.73, -2.0, 0] },
    landmarks: [['the farmhouse', -7, -8], ['the barn', 6, -9], ['the well', 4.2, 0.4], ['the hen run', -10.6, 12.6], ['the beehives', -16.2, 6.7], ['the old oak', -20.4, -2.2], ['the lane to town', 0.5, 19]],
  },
  academy: {
    O: [64, 64], X: 704, Z: 160, name: 'the Mage Academy', full: 'the Mage Academy, on its hill east of Thistlewick',
    arrive: { town: [0, 37.5, Math.PI] }, // (inside the gate, so the camera behind you is in the grounds)
    landmarks: [['the great hall', 0, -14], ['the astrolabe', 0, 14], ['Owl House', -28.2, 21], ['Hare House', 28.2, 21], ['the yard', -38, -8], ['the observatory', 35.4, -29.4], ['the gate', 0, 45.9]],
  },
  garden: {
    O: [32, 32], X: 64, Z: 64, name: 'the Wonder Garden', full: 'the Wonder Garden, Trap Trick\'s own dimension',
    arrive: { town: [0, 0.6, 0] },
    landmarks: [['the circle home', 0, 0]],
  },
};
// The trail off the borderlands (world/structures.js ttTrail): its signpost south of the Roadside Waystation, where you
// come back to, and the hours it takes on foot.
export const TT_TRAIL = { sign: [603, 588], back: [603.5, 590.5], hours: 3 };
export const TT_REGIONS = Object.fromEntries(Object.keys(TT_PLACES).map((k) => ['tt_' + k, k]));

const inR = (r, x, z) => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3];

export class TTGenerator {
  constructor(place, flags = {}) {
    const P = TT_PLACES[place];
    this.flags = flags; this.place = place; this.P = P;
    this.X = P.X; this.Z = P.Z; this.region = 'tt_' + place;
    this.O = P.O;
    this.tt = true;
    const plan = []; // (an empty plan, as world/structures.js newPlan makes one: nothing of this game's is built here)
    plan.meta = {}; plan.buildings = {}; plan.interact = new Map(); plan.addBuilding = () => {};
    const [ox, oz] = P.O;
    plan.meta[this.region] = {
      center: { x: ox, z: oz },
      landmarks: P.landmarks.map(([name, x, z]) => ({ name, x: x + ox, z: z + oz })),
      exitNote: place === 'garden' ? 'Step into the circle in the middle of the garden to go back.' : place === 'town' ? 'The south gate leads out to the trail and to Reiner\'s farm; the east road to the Academy.' : place === 'farm' ? 'The lane at the south end goes back to Thistlewick.' : 'The gate at the foot of the grounds goes back down to Thistlewick.',
    };
    this.plan = plan;
    this.picture = null; // the overhead map, once loaded (setPicture)
  }
  // where her (x, z) is on this map, and back
  toWorld(x, z) { return { x: x + this.O[0], z: z + this.O[1] }; }
  toTT(x, z) { return { x: x - this.O[0], z: z - this.O[1] }; }
  chunksOf() { return []; }
  placeAt() { return null; } // no watch, no crimes: her places are not this game's settlements
  get full() { return this.P.full; }
  get margin() { return 1; }
  exitAt() { return false; } // (the ways out are her own: game/ttland.js)
  get exitLabel() { return ''; }
  heightAt() { return TT_Y - 1; }
  flagged() { return []; }
  regionName(wx, wz) {
    const { x, z } = this.toTT(wx, wz), n = this.P.name.replace(/^./, (c) => c.toUpperCase());
    if (this.place === 'town') {
      const part = inR([-12, -10, 12, 10], x, z) ? 'the market square' : inR([-21, -6, -11, -3], x, z) ? 'the alley' : inR([-3, 9, 3, 31], x, z) ? 'the south street' : inR([11, -3, 28, 3], x, z) ? 'the east street' : x > 27 ? 'the road to the Academy' : '';
      return part ? `${n}: ${part}` : n;
    }
    if (this.place === 'farm') return x > 500 ? `${n}: the kitchen` : `${n}: the yard`;
    if (this.place === 'academy') return x > 500 ? (z < 30 ? 'The Mage Academy: Owl House' : 'The Mage Academy: Hare House') : z > 30 ? 'The Mage Academy: the gate' : 'The Mage Academy';
    return n;
  }
  /** What the overhead map covers, in this map's blocks: [x0, z0, x1, z1] (TT_MAP, moved by O). */
  view() { const r = TT_MAP[this.place], [ox, oz] = this.O; return [r[0] + ox, r[1] + oz, r[2] + ox, r[3] + oz]; }
  /** The overhead map (tools/tt_map.mjs), once its picture has loaded: an image, and what it covers in this map's blocks. */
  setPicture(img) {
    const r = TT_MAP[this.place], [ox, oz] = this.O;
    this.picture = { img, x0: r[0] + ox, z0: r[1] + oz, x1: r[2] + ox, z1: r[3] + oz };
    this.mapData = null;
  }
  // the map's own picture, a pixel to a block (the corner map, the Map tab without the finer picture)
  mapImage() {
    if (this.mapData) return this.mapData;
    const W = this.X, Hh = this.Z, out = new Uint8ClampedArray(W * Hh * 4), far = this.place === 'garden' ? [34, 36, 52] : [74, 106, 58];
    for (let i = 0; i < W * Hh; i++) { out[i * 4] = far[0]; out[i * 4 + 1] = far[1]; out[i * 4 + 2] = far[2]; out[i * 4 + 3] = 255; }
    const pic = this.picture;
    if (pic && typeof document !== 'undefined') {
      const c = document.createElement('canvas'); c.width = W; c.height = Hh;
      const g = c.getContext('2d'); g.drawImage(pic.img, pic.x0, pic.z0, pic.x1 - pic.x0, pic.z1 - pic.z0);
      const d = g.getImageData(0, 0, W, Hh).data;
      for (let i = 0; i < W * Hh; i++) if (d[i * 4 + 3] > 0) { out[i * 4] = d[i * 4]; out[i * 4 + 1] = d[i * 4 + 1]; out[i * 4 + 2] = d[i * 4 + 2]; }
    }
    return (this.mapData = out);
  }
  generate(cx, cz) {
    const data = new Uint8Array(CS * CS * H), biome = new Uint8Array(CS * CS), heights = new Int16Array(CS * CS), part = new Uint16Array(CS * CS);
    for (let lz = 0; lz < CS; lz++) for (let lx = 0; lx < CS; lx++) {
      heights[lz * CS + lx] = TT_Y - 1;
      biome[lz * CS + lx] = BIOME.TOWN;
      for (let y = 0; y < TT_Y; y++) data[idx(lx, y, lz)] = B.TT_GROUND;
    }
    const chunk = { cx, cz, data, biome, heights, part, top: new Int16Array(CS * CS), version: 0 };
    computeTop(chunk);
    return chunk;
  }
}
