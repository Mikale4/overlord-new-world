// Chopping a tree fells all of it, crown and all (world.js fellTree): no trunk top or leaves left hanging in the air.
// Trees cut in saves from before, when a chop took only six blocks of one trunk column, are cleared as their ground
// loads (settleFelled).
import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../js/world/world.js';
import { tree, idx, computeTop } from '../js/world/gen.js';
import { Painter } from '../js/world/structures.js';
import { WORLD } from '../js/world/geo.js';
import { B } from '../js/data/blocks.js';

const { CS, H } = WORLD;
const G = 20; // the ground: grass at 20, trees stand from 21
// flat ground with the trees given, made the way the borderlands make theirs (gen.js tree)
class FlatGen {
  constructor(trees, extra) { this.trees = trees; this.extra = extra; this.plan = []; this.X = 128; this.Z = 128; }
  generate(cx, cz) {
    const data = new Uint8Array(CS * CS * H);
    for (let lz = 0; lz < CS; lz++) for (let lx = 0; lx < CS; lx++) for (let y = 0; y <= G; y++) data[idx(lx, y, lz)] = y === G ? B.GRASS : y > G - 4 ? B.DIRT : B.STONE;
    const chunk = { cx, cz, data, biome: new Uint8Array(CS * CS), heights: new Int16Array(CS * CS).fill(G), part: new Uint16Array(CS * CS), top: new Int16Array(CS * CS), version: 0 };
    const p = new Painter(chunk);
    for (const [x, z, kind, r] of this.trees) tree(p, x, G + 1, z, kind, r);
    this.extra?.(p);
    computeTop(chunk);
    return chunk;
  }
}
const count = (w, kinds, x0, x1, z0, z1, y0 = G, y1 = G + 30) => {
  let n = 0;
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) if (kinds.includes(w.getBlock(x, y, z))) n++;
  return n;
};
const around = (w, kinds, x, z, r = 9) => count(w, kinds, x - r, x + r, z - r, z + r);
const GREEN = [B.LEAVES, B.PINE_LEAVES];

test('an oak chopped at the foot comes down whole: trunk and crown', () => {
  const w = new World({}, new FlatGen([[40, 40, 'oak', 0.9]]));
  const logs = count(w, [B.LOG], 40, 40, 40, 40);
  assert.ok(logs >= 4 && around(w, GREEN, 40, 40) > 30, 'a tree to chop');
  assert.equal(w.fellTree(40, G + 1, 40), logs);
  assert.equal(around(w, [B.LOG], 40, 40), 0);
  assert.equal(around(w, GREEN, 40, 40), 0, 'no leaves left in the air');
  // and the save remembers it
  assert.equal(w.edits.get(40 + 40 * w.X + (G + 1) * w.X * w.Z), 0);
});

test('a tall pine is felled to the top, not six blocks of it', () => {
  const w = new World({}, new FlatGen([[40, 40, 'pine', 0.95]]));
  const logs = count(w, [B.LOG], 40, 40, 40, 40);
  assert.ok(logs > 6, 'taller than one old chop took: ' + logs);
  assert.equal(w.fellTree(40, G + 1, 40), logs);
  assert.equal(around(w, [B.LOG, B.PINE_LEAVES], 40, 40), 0);
});

test('a giant oak (a trunk two blocks wide, with roots) falls from one chop; what is in the ground stays', () => {
  const w = new World({}, new FlatGen([[40, 40, 'giant', 0.5]]));
  const above = count(w, [B.LOG], 38, 43, 38, 43, G + 1);
  assert.ok(above > 40);
  assert.equal(w.fellTree(41, G + 1, 40), above, 'all four columns and the roots');
  assert.equal(count(w, [B.LOG], 30, 52, 30, 52, G + 1), 0);
  assert.equal(count(w, [B.LOG], 38, 43, 38, 43, G, G), 4, 'the trunk\'s foot in the ground');
  assert.equal(around(w, GREEN, 41, 41, 10), 0);
});

test('where two crowns meet, the tree left standing keeps its own leaves', () => {
  const w = new World({}, new FlatGen([[40, 40, 'oak', 0.9], [45, 40, 'oak', 0.9]]));
  const theirs = () => count(w, GREEN, 44, 52, 32, 48); // the side of the other tree away from the felled one
  const before = theirs(), standing = count(w, [B.LOG], 45, 45, 40, 40);
  w.fellTree(40, G + 1, 40);
  assert.equal(count(w, [B.LOG], 45, 45, 40, 40), standing, 'the other trunk untouched');
  assert.equal(theirs(), before, 'and its crown');
  assert.equal(count(w, GREEN, 34, 41, 32, 48), 0, 'the felled one\'s crown is gone');
});

test('a building\'s timbers are not a tree: only the column struck goes, as before', () => {
  // a log-walled cabin, 7 by 7, 4 high: more wood than any tree, and no leaves on it
  const cabin = (p) => { for (let x = 60; x <= 66; x++) for (let z = 60; z <= 66; z++) if (x === 60 || x === 66 || z === 60 || z === 66) for (let y = G + 1; y <= G + 4; y++) p.set(x, y, z, B.LOG); };
  const w = new World({}, new FlatGen([], cabin));
  const before = count(w, [B.LOG], 60, 66, 60, 66);
  assert.equal(w.fellTree(60, G + 1, 63), 4);
  assert.equal(count(w, [B.LOG], 60, 66, 60, 66), before - 4);
  // a lone post with no leaves: the same
  const w2 = new World({}, new FlatGen([], (p) => { for (let y = G + 1; y <= G + 3; y++) p.set(70, y, 70, B.LOG); p.set(71, G + 1, 70, B.LOG); }));
  assert.equal(w2.fellTree(70, G + 1, 70), 3);
  assert.equal(w2.getBlock(71, G + 1, 70), B.LOG);
});

test('trees cut in an old save (six blocks of one column) are cleared when their ground loads', () => {
  const trees = [[40, 40, 'pine', 0.95], [60, 40, 'oak', 0.9], [80, 40, 'giant', 0.5]];
  const old = new World({}, new FlatGen(trees));
  // what the old chop did: the column struck and up to five more above it
  const chop = (x, z) => { for (let y = G + 1; y < G + 7 && old.getBlock(x, y, z) === old.getBlock(x, G + 1, z); y++) old.setBlock(x, y, z, 0); };
  const pineLogs = count(old, [B.LOG], 40, 40, 40, 40);
  chop(40, 40); chop(60, 40); chop(80, 40); // the giant: one of its four columns
  assert.ok(count(old, [B.LOG], 40, 40, 40, 40, G + 7) === pineLogs - 6, 'the pine\'s top left hanging');
  assert.ok(around(old, GREEN, 60, 40) > 30, 'the oak\'s crown in the air');
  const giantWood = count(old, [B.LOG], 78, 83, 38, 43), giantLeaves = around(old, GREEN, 81, 41, 10);
  // load the save
  const w = new World({}, new FlatGen(trees));
  w.loadEdits(old.serializeEdits());
  w.getBlock(40, G, 40); w.getBlock(80, G, 40);
  assert.ok(w.felled.size > 0, 'the cut places are noted as their chunks load');
  while (w.felled.size) w.settleFelled(2);
  assert.equal(around(w, [B.LOG, B.PINE_LEAVES], 40, 40), 0, 'the pine\'s top and crown are down');
  assert.equal(around(w, [B.LOG, B.LEAVES], 60, 40), 0, 'the oak\'s crown is down');
  assert.equal(count(w, [B.LOG], 78, 83, 38, 43), giantWood, 'the giant still stands on its other three columns');
  assert.equal(around(w, GREEN, 81, 41, 10), giantLeaves, 'with its crown');
  // a chop of the giant now brings the rest of it down
  assert.ok(w.fellTree(81, G + 1, 40) > 30);
  assert.equal(count(w, [B.LOG], 76, 85, 36, 45, G + 1), 0);
  // the clearing is in the save: loaded again, nothing is left to do
  const again = new World({}, new FlatGen(trees));
  again.loadEdits(w.serializeEdits());
  assert.equal(around(again, [B.LOG, B.PINE_LEAVES], 40, 40), 0);
  while (again.felled.size) again.settleFelled(2);
  assert.equal(JSON.stringify(again.serializeEdits()), JSON.stringify(w.serializeEdits()));
});
