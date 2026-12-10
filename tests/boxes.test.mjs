// Boxes for platforms that draw with boxes (render/boxes.js, used by the Roblox build): every face that shows is
// inside a box of its block's colour, no box covers air or a block that would show in another colour, and the
// boxes are far fewer than the blocks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../js/world/world.js';
import { chunkBoxes, gridBoxes, BOX, KIND, CAP } from '../js/render/boxes.js';
import { BLOCKS, B } from '../js/data/blocks.js';
import { WORLD } from '../js/world/geo.js';
import { idx, isCross, fillOf } from '../js/world/gen.js';
import { PROP } from '../js/world/props.js';

const { CS, H } = WORLD;
const world = new World({});

function check(cx, cz) {
  const { boxes, plants, props } = chunkBoxes(world, cx, cz);
  const c = world.getChunk(cx, cz);
  const x0 = cx * CS, z0 = cz * CS;
  const at = (x, y, z) => (y < 0 ? B.STONE : y >= H ? 0 : world.getBlock(x, y, z));
  const whole = (x, y, z) => { const b = at(x, y, z); if (!b || !BLOCKS[b].opaque || isCross(b) || PROP[b] || BLOCKS[b].liquid || BLOCKS[b].light) return false; if (y < 0) return true; const ch = world.getChunk(x >> 5, z >> 5); return fillOf(ch, x & 31, y, z & 31) === 1; };
  // which box holds each cell (bodies only: caps sit above their block)
  const holder = new Map();
  let bodies = 0;
  for (let i = 0; i < boxes.length; i += BOX) {
    const [bx0, by0, bz0, bx1, by1, bz1] = boxes.slice(i, i + 6);
    if (by1 - Math.floor(by1) > 0 && by1 - Math.floor(by1) <= CAP + 1e-9 && by1 - by0 <= CAP + 1e-9) continue; // a cap
    bodies++;
    for (let y = Math.floor(by0); y < Math.ceil(by1); y++) for (let z = bz0; z < bz1; z++) for (let x = bx0; x < bx1; x++) {
      const b = at(x, y, z);
      assert.ok(b && !isCross(b) && !PROP[b], `box ${i / BOX} of chunk ${cx},${cz} covers ${b ? BLOCKS[b].key : 'air'} at ${x},${y},${z}`);
      holder.set(`${x},${y},${z}`, i);
    }
  }
  let shown = 0, blocks = 0;
  for (let y = 0; y < H; y++) for (let lz = 0; lz < CS; lz++) for (let lx = 0; lx < CS; lx++) {
    const b = c.data[idx(lx, y, lz)];
    if (!b || isCross(b) || PROP[b]) continue;
    blocks++;
    const x = x0 + lx, z = z0 + lz;
    const hidden = whole(x, y, z) && whole(x + 1, y, z) && whole(x - 1, y, z) && whole(x, y + 1, z) && whole(x, y - 1, z) && whole(x, y, z + 1) && whole(x, y, z - 1);
    if (BLOCKS[b].liquid) {
      const open = (xx, yy, zz) => { const n = at(xx, yy, zz); return n !== B.WATER && !(n && BLOCKS[n].opaque && !isCross(n) && !PROP[n] && !BLOCKS[n].light); };
      if (!(open(x + 1, y, z) || open(x - 1, y, z) || open(x, y + 1, z) || open(x, y, z + 1) || open(x, y, z - 1))) continue;
    } else if (hidden) continue;
    shown++;
    const i = holder.get(`${x},${y},${z}`);
    assert.ok(i != null, `the ${BLOCKS[b].key} at ${x},${y},${z} shows but no box holds it`);
    const kind = boxes[i + 8];
    assert.equal(kind, BLOCKS[b].liquid ? KIND.WATER : BLOCKS[b].light ? KIND.GLOW : BLOCKS[b].opaque ? KIND.SOLID : KIND.GLASS, `kind at ${x},${y},${z}`);
  }
  // a box never mixes blocks that show in different colours
  const colourOf = new Map();
  for (const [k, i] of holder) {
    const [x, y, z] = k.split(',').map(Number);
    const b = at(x, y, z);
    if (whole(x, y, z) && whole(x + 1, y, z) && whole(x - 1, y, z) && whole(x, y + 1, z) && whole(x, y - 1, z) && whole(x, y, z + 1) && whole(x, y, z - 1)) continue;
    const prev = colourOf.get(i);
    if (prev == null) colourOf.set(i, b);
    else assert.equal(BLOCKS[b].side, BLOCKS[prev].side, `box ${i / BOX} holds ${BLOCKS[b].key} and ${BLOCKS[prev].key}`);
  }
  return { bodies, shown, blocks, plants: plants.length / 6, props: props.length / 6 };
}

test('the boxes of a chunk hold every block that shows, and nothing else', () => {
  for (const [cx, cz] of [[23, 21], [10, 10], [9, 9], [15, 25]]) {
    const r = check(cx, cz);
    assert.ok(r.shown > 0 && r.bodies < r.shown / 3, `${cx},${cz}: ${r.bodies} boxes for ${r.shown} blocks that show`);
  }
});

test('plants and props are listed apart from the boxes', () => {
  const r = chunkBoxes(world, 10, 10);
  assert.ok(r.plants.length > 0 && r.plants.length % 6 === 0);
  for (let i = 0; i < r.plants.length; i += 6) assert.ok(isCross(r.plants[i + 3]));
  const town = chunkBoxes(world, 23, 21);
  assert.ok(town.props.length > 0 && town.props.length % 6 === 0);
  for (let i = 0; i < town.props.length; i += 6) assert.ok(PROP[town.props[i + 3]] && typeof town.props[i + 4] === 'string');
});

test('a voxel grid becomes boxes of one colour each, covering every voxel that shows and no empty cell', () => {
  const cells = new Map();
  const put = (x, y, z, c) => cells.set(`${x},${y},${z}`, c);
  for (let x = 0; x < 6; x++) for (let y = 0; y < 9; y++) for (let z = 0; z < 4; z++) put(x, y, z, y < 4 ? 0x884422 : 0x2244aa);
  put(2, 9, 1, 0x1ffcc00); // a glowing voxel on top
  for (let y = 0; y < 3; y++) put(-1, y, 0, 0x884422);
  const each = (fn) => { for (const [k, c] of cells) { const [x, y, z] = k.split(',').map(Number); fn(x, y, z, c); } };
  const boxes = gridBoxes(each);
  const covered = new Map();
  for (let i = 0; i < boxes.length; i += BOX) {
    for (let x = boxes[i]; x < boxes[i + 3]; x++) for (let y = boxes[i + 1]; y < boxes[i + 4]; y++) for (let z = boxes[i + 2]; z < boxes[i + 5]; z++) {
      const c = cells.get(`${x},${y},${z}`);
      assert.ok(c != null, `box ${i / BOX} covers the empty cell ${x},${y},${z}`);
      covered.set(`${x},${y},${z}`, i);
    }
  }
  const has = (x, y, z) => cells.has(`${x},${y},${z}`);
  for (const [k, c] of cells) {
    const [x, y, z] = k.split(',').map(Number);
    if (has(x + 1, y, z) && has(x - 1, y, z) && has(x, y + 1, z) && has(x, y - 1, z) && has(x, y, z + 1) && has(x, y, z - 1)) continue;
    const i = covered.get(k);
    assert.ok(i != null, `voxel ${k} shows but no box holds it`);
    assert.equal(boxes[i + 6], c & 0xffffff);
    assert.equal(boxes[i + 8], c > 0xffffff ? KIND.GLOW : KIND.SOLID);
  }
  assert.ok(boxes.length / BOX <= 5, `${boxes.length / BOX} boxes`);
});
