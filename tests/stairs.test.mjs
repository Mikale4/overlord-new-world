// Buildings of two storeys (world/structures.js building, addStairs): the floor above is reached by a stair up
// along an inside wall, with a rail round the hole it comes up through, and it is furnished; where no stair fits, the
// floor is left out rather than sealed. The stair never cuts anyone off from their bed, work or chest.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { building } = await import('../js/world/structures.js');
const { B, BLOCKS } = await import('../js/data/blocks.js');
const { World } = await import('../js/world/world.js');

// paint a building into a map of its own, at the origin
function painted(o) {
  const b = building({ x: 0, z: 0, y: 0, id: 't', ...o }), g = new Map();
  b.paint({ get: (x, y, z) => g.get(`${x},${y},${z}`) || 0, set: (x, y, z, v) => g.set(`${x},${y},${z}`, v) }, {});
  const solid = (x, y, z) => { const v = g.get(`${x},${y},${z}`) || 0; return !!v && BLOCKS[v].solid !== false; };
  return { b, g, solid };
}
// every cell you can stand in from (x, y, z), stepping up or down a block at a time with your head clear
function walk(solid, start, box) {
  const ok = (x, y, z) => !solid(x, y, z) && !solid(x, y + 1, z) && solid(x, y - 1, z) && x >= box[0] && x <= box[1] && z >= box[2] && z <= box[3];
  const seen = new Set([start.join()]), q = [start];
  while (q.length) {
    const [x, y, z] = q.shift();
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const dy of [0, 1, -1]) {
      const nx = x + dx, ny = y + dy, nz = z + dz;
      if (!ok(nx, ny, nz) || (dy === 1 && solid(x, y + 2, z)) || (dy === -1 && solid(nx, y + 1, nz))) continue;
      const k = [nx, ny, nz].join();
      if (!seen.has(k)) { seen.add(k); q.push([nx, ny, nz]); }
    }
  }
  return seen;
}

test('every two-storey building has a stair up to its upper floor, or no upper floor at all', () => {
  let stairs = 0, open = 0;
  for (const kind of ['home', 'den', 'inn', 'magic', 'hall', 'temple', 'shop', 'guild', 'barracks', 'smithy'])
    for (let w = 7; w <= 14; w++) for (let d = 6; d <= 15; d++) {
      const { b, g, solid } = painted({ kind, w, d, floors: 2, style: 'town' });
      const seen = walk(solid, [b.meta.inside.x, 1, b.meta.inside.z], [1, w - 2, 1, d - 2]);
      const upstairs = [...seen].filter((k) => k.split(',')[1] === '5');
      const label = `${kind} ${w}x${d}`;
      if (b.meta.noStair.length) {
        open++;
        assert.equal(upstairs.length, 0, `${label}: no stair, so no floor above`);
        let floor = 0; for (let x = 1; x < w - 1; x++) for (let z = 1; z < d - 1; z++) if (solid(x, 4, z)) floor++;
        assert.ok(floor <= 3, `${label}: the floor is left out, not sealed (only a lamp or two up there)`);
        continue;
      }
      stairs++;
      assert.ok(upstairs.length > 6, `${label}: the floor above is reached on foot from the door`);
      // beds and places of work downstairs that are reached from the door in the same building of one storey still are
      const one = painted({ kind, w, d, floors: 1, style: 'town' }), seen1 = walk(one.solid, [b.meta.inside.x, 1, b.meta.inside.z], [1, w - 2, 1, d - 2]);
      for (const s of [...b.meta.beds.map((x) => x.stand), b.meta.work, b.meta.customer].filter(Boolean)) if (seen1.has([s.x, 1, s.z].join())) assert.ok(seen.has([s.x, 1, s.z].join()), `${label}: ${s.x},${s.z} still reached`);
      // upstairs: a rail of fence round the hole, and something in the room
      assert.ok([...g.values()].includes(B.FENCE), `${label}: a rail round the stairwell`);
      const furnished = [...g.entries()].some(([k, v]) => k.split(',')[1] === '5' && [B.BED, B.CHEST, B.CRATE, B.BOOKSHELF, B.TABLE, B.BARREL].includes(v));
      assert.ok(furnished, `${label}: the room upstairs is furnished`);
    }
  assert.ok(stairs > open * 2, `most two-storey buildings get a stair (${stairs} with, ${open} without)`);
});

test('a home upstairs is a bedroom with a chest, and its stair keeps off the way down to a guild\'s undercroft', () => {
  for (const [w, d] of [[9, 9], [7, 7], [7, 9]]) {
    const { b, g } = painted({ kind: 'home', w, d, floors: 2 });
    assert.deepEqual(b.meta.noStair, [], `${w}x${d}`);
    const up = [...g.entries()].filter(([k]) => k.split(',')[1] === '5').map(([, v]) => v);
    assert.ok(up.includes(B.BED) && up.includes(B.CHEST), `${w}x${d}: a bed and a chest upstairs`);
    assert.ok(b.meta.chests.some((c) => c.y === 5), `${w}x${d}: the chest upstairs is one of the house's chests`);
    const sx = Math.floor(w / 2);
    for (let z = d - 5; z <= d - 2; z++) for (const x of [sx, sx + 1]) assert.notEqual(g.get(`${x},1,${z}`), B.PLANKS, `${w}x${d}: no step at ${x},${z}`);
  }
});

test('the townhouse for sale in west E-Rantel: up its stair to the bedroom, in the world itself', () => {
  const world = new World({}), m = world.plan.buildings.er_forsale_a;
  assert.equal(m.floors, 2);
  assert.deepEqual(m.noStair, []);
  const solid = (x, y, z) => world.isSolid(x, y, z);
  const bb = m.bbox, box = [Math.min(bb[0], bb[3]), Math.max(bb[0], bb[3]), Math.min(bb[2], bb[5]), Math.max(bb[2], bb[5])];
  const seen = walk(solid, [m.inside.x, m.inside.y, m.inside.z], box);
  assert.ok([...seen].some((k) => +k.split(',')[1] === m.oy + 5), 'the upper floor is reached on foot from the front door');
});
