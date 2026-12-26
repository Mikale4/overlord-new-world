// Small-voxel props: every prop meshes, turns to suit its neighbours, and has a cheaper far version.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { B, BLOCKS } from '../js/data/blocks.js';
import { PROP, propShape, propMesh } from '../js/world/props.js';
import { World } from '../js/world/world.js';
import { CityGenerator } from '../js/world/arwintar.js';
import { meshChunk } from '../js/world/mesher.js';

const opaque = (id) => !!BLOCKS[id]?.opaque;
// a little world of neighbours: { 'dx,dy,dz': id }
const around = (m) => (dx, dy, dz) => m[dx + ',' + dy + ',' + dz] ?? (dy < 0 ? B.STONE : 0);

// what is only there beside something else: a flight's banister over a stair, a balustrade at the edge of an opening
const BESIDE = { [B.STAIR_RAIL]: { '0,0,0': B.STAIR_RAIL, '0,-1,0': B.STAIR0, '1,-1,0': 0 }, [B.BANISTER]: { '1,-1,0': 0, '0,-1,0': B.PLANKS } };

test('every prop builds a mesh inside its block, and a far version with fewer faces', () => {
  const ids = BLOCKS.filter((b) => b && PROP[b.id]).map((b) => b.id);
  assert.ok(ids.length >= 20, 'props: ' + ids.length);
  for (const id of ids) {
    assert.equal(BLOCKS[id].opaque, false, BLOCKS[id].key + ' lets light and sight past it');
    const { key, ctx } = propShape(id, around(BESIDE[id] || {}), 0.4, opaque);
    const m = propMesh(id, key, ctx), f = propMesh(id, key, ctx, true);
    assert.ok(m.f.length > 0, BLOCKS[id].key + ' has faces');
    assert.ok(f.f.length <= m.f.length, BLOCKS[id].key + ' far is cheaper');
    for (let i = 0; i < m.q.length; i += 29) for (let c = 0; c < 4; c++) for (let a = 0; a < 3; a++) { const v = m.q[i + c * 7 + a]; assert.ok(v >= 0 && v <= 1, BLOCKS[id].key + ' stays in its block'); }
  }
});

test('props suit their neighbours: beds join head to foot, chairs face tables, lanterns hang or stand', () => {
  // a bed along x against a wall at -x: the half by the wall is the head, the other the foot
  const head = propShape(B.BED, around({ '1,0,0': B.BED, '-1,0,0': B.PLANKS }), 0.1, opaque).ctx;
  const foot = propShape(B.BED, around({ '-1,0,0': B.BED, '-2,0,0': B.PLANKS }), 0.1, opaque).ctx;
  assert.equal(head.role, 'head'); assert.equal(foot.role, 'foot');
  assert.equal(head.r, 1, 'the head looks toward its foot (+x)'); assert.equal(foot.r, 1, 'the foot runs on the same way');
  // a chair with a table to its -z faces it
  assert.equal(propShape(B.CHAIR, around({ '0,0,-1': B.TABLE }), 0.1, opaque).ctx.r, 2);
  // a lantern under a ceiling hangs; on a floor it stands; on a wall it juts out from it
  assert.equal(propShape(B.LANTERN, around({ '0,1,0': B.PLANKS, '0,-1,0': 0 }), 0.1, opaque).ctx.mount, 'hang');
  assert.equal(propShape(B.LANTERN, around({ '0,-1,0': B.PLANKS }), 0.1, opaque).ctx.mount, 'stand');
  const wall = propShape(B.LANTERN, around({ '0,-1,0': 0, '-1,0,0': B.PLASTER }), 0.1, opaque).ctx;
  assert.equal(wall.mount, 'wall'); assert.equal(wall.r, 1, 'out from the wall (+x)');
  // with nothing next to it, a lantern hangs on a chain from a ceiling further up, or else stands on a post
  const chained = propShape(B.LANTERN, around({ '0,-1,0': 0, '0,-2,0': 0, '0,-3,0': 0, '0,4,0': B.PLANKS }), 0.1, opaque).ctx;
  assert.equal(chained.mount, 'hang'); assert.equal(chained.chain, 3, 'three blocks of chain up to the beam');
  const post = propShape(B.LANTERN, around({ '0,-1,0': 0, '0,-2,0': 0 }), 0.1, opaque).ctx;
  assert.equal(post.mount, 'post'); assert.equal(post.post, 2, 'two blocks of post down to the ground');
  // fences and tables join their own kind
  assert.equal(propShape(B.FENCE, around({ '1,0,0': B.FENCE, '0,0,-1': B.FENCE }), 0.1, opaque).ctx.mask, 1 | 8);
  // a bookshelf turns its back to the wall
  assert.equal(propShape(B.BOOKSHELF, around({ '0,0,1': B.PLASTER }), 0.1, opaque).ctx.r, 2);
});

test('a notice board of four tiles faces one way, flat on its wall, even with a window behind one tile (#359)', () => {
  // the E-Rantel guild's: a 2 x 2 board on the wall at +z; behind the lower right tile is a window's glass
  const wallZ = (x, y) => (x === 1 && y === 0 ? B.GLASS : B.PLASTER);
  const tile = (x, y) => {
    const m = {};
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) {
      const X = x + dx, Y = y + dy;
      m[`${dx},${dy},0`] = X >= 0 && X <= 1 && Y >= 0 && Y <= 1 ? B.BOARD : 0;
      m[`${dx},${dy},-1`] = 0; // the room in front
      m[`${dx},${dy},1`] = wallZ(X, Y);
    }
    return propShape(B.BOARD, around(m), 0.3, opaque).ctx;
  };
  for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) assert.equal(tile(x, y).r, 2, `tile ${x},${y} faces the room (-z), its back to the wall`);
  // a board alone before a window still turns its back to the glass
  assert.equal(propShape(B.BOARD, around({ '0,0,1': B.GLASS }), 0.3, opaque).ctx.r, 2);
  // a shelf with another behind it (not beside it) is not swayed by it: against its own wall it faces the room
  assert.equal(propShape(B.BOOKSHELF, around({ '0,0,1': B.PLASTER, '0,0,-1': B.BOOKSHELF, '0,0,-2': B.PLASTER, '1,0,0': 0, '-1,0,0': 0 }), 0.3, opaque).ctx.r, 2);
});

test('a chunk with furniture meshes its props, and the far version is lighter', () => {
  const w = new World({});
  // the waystation inn (tables, chairs, beds, chests, lanterns)
  const cx = 600 >> 5, cz = 570 >> 5, c = w.getChunk(cx, cz);
  let n = 0; for (const b of c.data) if (PROP[b]) n++;
  assert.ok(n > 10, 'props in the inn chunk: ' + n);
  const near = meshChunk(w, cx, cz), far = meshChunk(w, cx, cz, { far: true });
  assert.ok(near.opaque.idx.length > far.opaque.idx.length, 'far is lighter');
});

test('no lantern anywhere floats: each stands, hangs, juts from a wall, or has a chain or a post', () => {
  for (const w of [new World({}), new World({}, new CityGenerator({}))]) {
    let n = 0;
    const floating = [];
    for (let cx = 0; cx < w.X / 32; cx++) for (let cz = 0; cz < w.Z / 32; cz++) {
      const c = w.getChunk(cx, cz);
      for (let i = 0; i < c.data.length; i++) {
        if (c.data[i] !== B.LANTERN) continue;
        n++;
        const x = cx * 32 + (i & 31), z = cz * 32 + ((i >> 5) & 31), y = i >> 10;
        const at = (dx, dy, dz) => w.getBlock(x + dx, y + dy, z + dz);
        const { ctx } = propShape(B.LANTERN, at, 0.5, opaque);
        if (ctx.mount === 'hang' && !opaque(at(0, 1, 0)) && !ctx.chain) floating.push([x, y, z].join(','));
      }
    }
    assert.ok(n > 100, 'lanterns: ' + n);
    assert.deepEqual(floating, [], 'floating lanterns');
  }
  // and a chunk with a lantern on a long chain meshes
  const w = new World({});
  assert.ok(meshChunk(w, 692 >> 5, 675 >> 5).opaque.idx.length > 0);
});
