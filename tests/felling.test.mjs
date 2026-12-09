// Chopping a tree fells all of it, crown and all (world.js fellTree): no trunk top or leaves left hanging in the air.
// A felled tree grows back an hour after it came down (growBack), not onto anyone; trees cut in saves from before
// trees grew back stand again as their ground loads.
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

test('trees cut in an old save stand again, whole, as their ground loads', () => {
  const trees = [[40, 40, 'pine', 0.95], [60, 40, 'oak', 0.9], [80, 40, 'giant', 0.5]];
  const fresh = new World({}, new FlatGen(trees));
  const all = () => [count(fresh, [B.LOG], 30, 90, 30, 50), count(fresh, [B.LEAVES, B.PINE_LEAVES], 30, 90, 30, 50)];
  const want = all();
  const old = new World({}, new FlatGen(trees));
  // what the old chop did (six blocks of one column), and what a whole-tree chop with no regrowing did
  const chop = (x, z) => { for (let y = G + 1; y < G + 7 && old.getBlock(x, y, z) === old.getBlock(x, G + 1, z); y++) old.setBlock(x, y, z, 0); };
  chop(40, 40); chop(80, 40); old.fellTree(60, G + 1, 40);
  assert.equal(count(old, [B.LOG], 60, 60, 40, 40), 0);
  const w = new World({}, new FlatGen(trees));
  w.loadEdits(old.serializeEdits());
  assert.deepEqual([count(w, [B.LOG], 30, 90, 30, 50), count(w, [B.LEAVES, B.PINE_LEAVES], 30, 90, 30, 50)], want, 'every tree standing, crown and all');
  assert.equal(w.edits.size, 0, 'and the cuts gone from the save');
  // the other edits of the old save are kept
  const o2 = new World({}, new FlatGen(trees));
  o2.setBlock(50, G, 50, 0); o2.fellTree(60, G + 1, 40);
  const w2 = new World({}, new FlatGen(trees));
  w2.loadEdits(o2.serializeEdits());
  assert.equal(w2.getBlock(50, G, 50), 0, 'a hole dug is still there');
  assert.equal(w2.getBlock(60, G + 1, 40), B.LOG);
});

test('a felled tree grows back an hour after it came down, as it was', () => {
  const w = new World({}, new FlatGen([[40, 40, 'oak', 0.9], [46, 40, 'pine', 0.95]]));
  const snap = () => { const o = []; for (let x = 30; x <= 56; x++) for (let z = 30; z <= 50; z++) for (let y = G; y <= G + 30; y++) o.push(w.getBlock(x, y, z)); return o.join(','); };
  const before = snap();
  assert.ok(w.fellTree(40, G + 1, 40, 1000) > 0 && w.fellTree(46, G + 1, 40, 1200) > 0);
  assert.equal(around(w, [B.LOG], 43, 40, 9), 0);
  assert.equal(w.growBack(1000 + 3599), 0, 'not before the hour');
  assert.equal(w.growBack(1000 + 3600), 1, 'the first one, an hour on');
  assert.ok(count(w, [B.LOG], 40, 40, 40, 40) > 4 && count(w, [B.LOG], 46, 46, 40, 40) === 0);
  assert.equal(w.growBack(1200 + 3600), 1);
  assert.equal(snap(), before, 'both standing again, every leaf of each its own kind');
  assert.equal(w.edits.size, 0, 'nothing of them left in the save');
});

test('a tree does not grow back onto someone standing there, nor over what was put in its place', () => {
  const w = new World({}, new FlatGen([[40, 40, 'oak', 0.9]]));
  const logs = count(w, [B.LOG], 40, 40, 40, 40);
  w.fellTree(40, G + 1, 40, 0);
  const at = 40 + 40 * w.X + (G + 1) * w.X * w.Z;
  assert.equal(w.growBack(5000, (gi) => gi === at), 0, 'someone stands on the stump');
  assert.equal(count(w, [B.LOG], 40, 40, 40, 40), 0);
  w.setBlock(40, G + 3, 40, B.STONE); // something in the way
  assert.equal(w.growBack(5000, () => false), 1, 'they stepped away');
  assert.equal(w.getBlock(40, G + 3, 40), B.STONE, 'what is there now stays');
  assert.equal(count(w, [B.LOG], 40, 40, 40, 40), logs - 1);
});

test('a tree growing back stays cut through a save and a load, and grows back after it', () => {
  const trees = [[40, 40, 'oak', 0.9]];
  const w = new World({}, new FlatGen(trees));
  const logs = count(w, [B.LOG], 40, 40, 40, 40);
  w.fellTree(40, G + 1, 40, 100);
  const saved = JSON.parse(JSON.stringify(w.serializeEdits()));
  const again = new World({}, new FlatGen(trees));
  again.loadEdits(saved);
  assert.equal(count(again, [B.LOG], 40, 40, 40, 40), 0, 'still down after the load');
  assert.equal(around(again, GREEN, 40, 40), 0);
  assert.ok(!again.edits.has('regrow'));
  // its ground unloaded when the hour comes: it stands when the ground loads again
  again.chunks.clear();
  assert.equal(again.growBack(100 + 3600), 1);
  assert.equal(count(again, [B.LOG], 40, 40, 40, 40), logs);
  assert.ok(around(again, GREEN, 40, 40) > 30);
  assert.equal(again.serializeEdits().length, 0);
});

test('monsters and people are put on the ground under a tree, not on its crown', () => {
  const w = new World({}, new FlatGen([[40, 40, 'oak', 0.9]]));
  let canopy = null;
  for (let x = 37; x <= 43 && !canopy; x++) for (let z = 37; z <= 43; z++) if (x !== 40 || z !== 40) { const t = w.topY(x, z); if (t > G + 2) { canopy = [x, z]; break; } }
  assert.ok(canopy, 'a spot under the crown');
  assert.equal(w.surfaceY(canopy[0], canopy[1]), G + 1, 'the ground under it');
  assert.equal(w.groundY(canopy[0], canopy[1]), G + 1);
  assert.equal(w.groundY(40, 40), null, 'no ground in the trunk');
  const g = w.groundNear(40, 40);
  assert.equal(g.y, G + 1);
  assert.ok(g.x !== 40 || g.z !== 40, 'beside the trunk');
  assert.equal(w.groundY(10, 10), G + 1, 'open ground as it was');
});
