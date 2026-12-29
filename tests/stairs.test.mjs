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
const { STAIR, DIRS, SIDE, stairRise, stairTo, railed, throughRail } = await import('../js/world/stairs.js');
const { moveBody, findPath } = await import('../js/game/physics.js');
const { cityGenerator } = await import('../js/world/cities.js');
const { presetModel, animate } = await import('../js/render/models.js');
const { fitGel } = await import('../js/game/gelfit.js');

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
      // upstairs: a banister round the hole, and something in the room
      assert.ok([...g.values()].includes(B.BANISTER), `${label}: a rail round the stairwell`);
      assert.ok(![...g.entries()].some(([k, v]) => k.split(',')[1] === '4' && v === B.LANTERN), `${label}: no lamp in a hole in the floor upstairs`);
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

// ------------------------------------------------------------------------------- stairs you walk up, not blocks (#413)
// a body walked along a path at a stroll: { there, step: the most it rose or fell in one frame }
function stroll(world, path, pace = 2.6) {
  const body = { pos: { ...path[0] }, vel: { x: 0, y: 0, z: 0 }, onGround: true };
  let i = 1, step = 0;
  for (let t = 0; i < path.length && t < 25; t += 1 / 60) {
    const ex = path[i].x - body.pos.x, ez = path[i].z - body.pos.z, d = Math.hypot(ex, ez), y = body.pos.y;
    if (d < 0.2) { i++; continue; }
    moveBody(world, body, { x: (ex / d) * pace, z: (ez / d) * pace }, 1 / 60);
    if (t > 0.2) step = Math.max(step, Math.abs(body.pos.y - y));
  }
  return { there: i >= path.length, step, pos: body.pos };
}
// the flights of a stretch of the world: [{ x, y, z (the lowest stair), r, n }]
function flights(world, [x0, y0, z0], [x1, y1, z1]) {
  const at = (x, y, z) => STAIR[world.getBlock(x, y, z)], out = [];
  for (let cx = x0 >> 5; cx <= x1 >> 5; cx++) for (let cz = z0 >> 5; cz <= z1 >> 5; cz++) world.getChunk(cx, cz);
  for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    const r = at(x, y, z);
    if (r < 0 || at(x - DIRS[r][0], y - 1, z - DIRS[r][1]) === r) continue;
    let n = 1; while (at(x + DIRS[r][0] * n, y + n, z + DIRS[r][1] * n) === r) n++;
    out.push({ x, y, z, r, n });
  }
  return out;
}

test('a stair is a slope of small treads underfoot: from the floor to a whole block, no higher', () => {
  for (let r = 0; r < 4; r++) {
    const [dx, dz] = DIRS[r];
    assert.equal(STAIR[stairTo(dx, dz)], r); assert.equal(STAIR[stairTo(dx, dz, true)], r);
    const h = [0.05, 0.3, 0.55, 0.8, 1].map((t) => stairRise(r, 0.5 + dx * (t - 0.5), 0.5 + dz * (t - 0.5)));
    assert.ok(h.every((v, i) => v > 0 && v <= 1 && (!i || v > h[i - 1])), `${r}: ${h}`);
    assert.equal(stairRise(r, 0.5 - dx, 0.5 - dz), -1, 'nothing before its foot');
    for (const b of [stairTo(dx, dz), stairTo(dx, dz, true)]) assert.ok(BLOCKS[b].solid && !BLOCKS[b].opaque);
  }
});

test('up and down the stairs of houses in E-Rantel, smoothly, and no way through a banister', () => {
  const world = new World({});
  for (const id of ['er_hall', 'er_forsale_a']) {
    const m = world.plan.buildings[id], b = m.bbox;
    const [f] = flights(world, [b[0], m.oy, b[2]], [b[3], m.oy + 4, b[5]]).filter((q) => q.y === m.oy + 1);
    assert.ok(f && f.n >= 3, `${id}: a flight up from the ground floor`);
    const [dx, dz] = DIRS[f.r], [sx, sz] = SIDE[f.r];
    const foot = { x: f.x - dx, y: f.y, z: f.z - dz }, head = { x: f.x + dx * f.n, y: f.y + f.n, z: f.z + dz * f.n };
    const way = findPath(world, foot.x, foot.y, foot.z, head.x, head.y, head.z, 3000);
    assert.ok(way?.complete, `${id}: a way up`);
    const up = stroll(world, way), down = stroll(world, [...way].reverse());
    assert.ok(up.there && down.there, `${id}: walked up and down`);
    assert.ok(up.step < 0.2 && down.step < 0.2, `${id}: smoothly (${up.step.toFixed(2)}, ${down.step.toFixed(2)})`);
    // the banister: on an open side halfway up, it keeps you on the stair, and out of it
    const k = 1, c = { x: f.x + dx * k, y: f.y + k, z: f.z + dz * k }, at = (a, e, q) => world.getBlock(c.x + a, c.y + e, c.z + q);
    for (const s of [1, -1]) {
      if (!railed(at, f.r, sx * s, sz * s)) continue;
      assert.ok(throughRail(world, c.x, c.y + 1, c.z, c.x + sx * s, c.y + 1, c.z + sz * s), `${id}: nobody is sent over it`);
      const body = { pos: { x: c.x + 0.5, y: c.y + 0.6, z: c.z + 0.5 }, vel: { x: 0, y: 0, z: 0 }, onGround: true };
      for (let t = 0; t < 1.5; t += 1 / 60) moveBody(world, body, { x: sx * s * 3, z: sz * s * 3 }, 1 / 60);
      assert.ok(Math.floor(body.pos.x) === c.x && Math.floor(body.pos.z) === c.z, `${id}: nor walks over it`);
      return;
    }
  }
  assert.fail('neither house has a banister on an open side');
});

test('Rimuru as a slime goes up and down a stair on its steps, not through them, and inside its wall and banister (#474)', () => {
  const world = new World({}), m = world.plan.buildings.er_forsale_a, b = m.bbox;
  const [f] = flights(world, [b[0], m.oy, b[2]], [b[3], m.oy + 4, b[5]]).filter((q) => q.y === m.oy + 1), [dx, dz] = DIRS[f.r], [sx, sz] = SIDE[f.r];
  // how far his body, as it is drawn, reaches past the sides of the flight and down into the steps
  const worst = (fit, back, side) => {
    const gel = presetModel('rimuru'), body = { pos: { x: f.x + 0.5 - dx + sx * side, y: f.y, z: f.z + 0.5 - dz + sz * side }, vel: { x: 0, y: 0, z: 0 }, onGround: true }, w = { side: 0, sunk: 0, n: 0 };
    if (back) { body.pos.x += dx * (f.n + 0.6); body.pos.z += dz * (f.n + 0.6); body.pos.y += f.n; }
    const s = back ? -1 : 1, v = gel.position.clone();
    for (let i = 0; i < 150; i++) {
      moveBody(world, body, { x: dx * 2.6 * s, z: dz * 2.6 * s }, 1 / 60);
      gel.position.set(body.pos.x, body.pos.y, body.pos.z); gel.rotation.y = Math.atan2(dx * s, dz * s);
      animate(gel, 1 / 60, 'walk'); if (fit) fitGel(world, gel, body.pos, 1 / 60);
      const t = (body.pos.x - f.x - 0.5) * dx + (body.pos.z - f.z - 0.5) * dz;
      if (i < 12 || i % 6 || t < -0.4 || t > f.n - 1.1) continue; // (on the flight itself)
      gel.updateMatrixWorld(true); w.n++;
      gel.traverse((o) => {
        if (!o.isMesh || o === gel.userData.shadow) return;
        const p = o.geometry.attributes.position;
        for (let k = 0; k < p.count; k += 7) {
          v.fromBufferAttribute(p, k).applyMatrix4(o.matrixWorld);
          const out = Math.abs((v.x - f.x - 0.5) * sx + (v.z - f.z - 0.5) * sz) - 0.5, a = (v.x - f.x - 0.5) * dx + (v.z - f.z - 0.5) * dz + 0.5;
          w.side = Math.max(w.side, out); w.sunk = Math.max(w.sunk, f.y + Math.min(f.n, a) - v.y);
        }
      });
    }
    return w;
  };
  const was = worst(false, false, 0);
  assert.ok(was.n > 5 && was.sunk > 0.4 && was.side > 0.02, `upright, he stood in them: ${JSON.stringify(was)}`);
  for (const back of [false, true]) for (const side of [0, 0.18, -0.18]) {
    const w = worst(true, back, side);
    assert.ok(w.n > 5 && w.sunk < 0.05 && w.side < 0.005, `${back ? 'down' : 'up'} ${side}: ${JSON.stringify(w)}`);
  }
  // off the stair he sits level again; and nobody else's body is touched
  const gel = presetModel('rimuru'), someone = presetModel('gazef'), in_ = { x: m.inside.x + 0.5, y: m.inside.y, z: m.inside.z + 0.5 };
  for (let i = 0; i < 60; i++) { animate(gel, 1 / 60, 'idle'); fitGel(world, gel, in_, 1 / 60); }
  assert.ok(Math.abs(gel.userData.rig.body.quaternion.w - 1) < 1e-6, 'level on a floor');
  const before = JSON.stringify(someone.userData.rig.body.matrix.toArray()); fitGel(world, someone, { x: f.x + 0.5, y: f.y + 0.6, z: f.z + 0.5 }, 1 / 60);
  assert.equal(JSON.stringify(someone.userData.rig.body.matrix.toArray()), before); assert.equal(someone.userData.rig.fit, undefined);
});

test('no house anywhere has steps of whole blocks: every flight in the cities is a stair with somewhere to go', () => {
  for (const city of ['arwintar', 'capital', 'holy', 'theocracy', 'argland', 'dwarves']) {
    const world = new World({}, cityGenerator(city));
    let seen = 0;
    for (const m of Object.values(world.plan.buildings)) {
      if (!(m.floors > 1) || m.noStair?.length) continue;
      const b = m.bbox, fs = flights(world, [Math.min(b[0], b[3]), m.oy, Math.min(b[2], b[5])], [Math.max(b[0], b[3]), m.oy + 4, Math.max(b[2], b[5])]);
      assert.ok(fs.some((f) => f.y === m.oy + 1 && f.n >= 3), `${city} ${m.id}: a stair up`);
      if (++seen >= 12) break;
    }
  }
});
