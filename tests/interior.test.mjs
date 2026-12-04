// Indoors and out (game/game.js interior) and the camera inside a building (updateCamera). Being indoors cuts the
// building's roof away, tips the camera down into the room and makes you leave your horse at the door, so it has to
// be right everywhere: never out in the street under a roof's eaves, and never missing a patch of floor under a tall
// hall's ridge (a camera that flips between the two views as you cross a hall bobs up and down).
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game } = await import('../js/game/game.js');
const { THREE } = await import('../js/render/renderer.js');
const { World } = await import('../js/world/world.js');
const { cityGenerator } = await import('../js/world/cities.js');

const borderlands = new World({});
function makeGame(world = borderlands) {
  const g = Object.create(Game.prototype);
  g.world = world;
  g.S = { flags: {} };
  g.camera = { yaw: 0, pitch: 0.4, dist: 8 };
  g.player = { body: { pos: { x: 0, y: 0, z: 0 } }, model: { visible: true } };
  g.r = { camera: new THREE.PerspectiveCamera(60, 1.6, 0.1, 500), setCutaway() {} };
  g.mode = 'explore';
  return g;
}
const at = (g, x, y, z) => { const p = g.player.body.pos; p.x = x + 0.5; p.y = y; p.z = z + 0.5; g.intKey = null; };
// floor cells you can stand in, strictly inside a building's walls (its box is the walls and a block of eaves all
// round) and under its roof
function* floors(W, b) {
  const bb = b.bbox;
  for (let x = bb[0] + 1; x < bb[3]; x++) for (let z = bb[2] + 1; z < bb[5]; z++) for (let y = bb[1]; y < bb[4]; y++) {
    if (!W.isSolid(x, y - 1, z) || W.isSolid(x, y, z) || W.isSolid(x, y + 1, z)) continue;
    let roofed = false;
    for (let dy = 2; dy <= 40 && !roofed; dy++) if (W.isSolid(x, y + dy, z)) roofed = true;
    if (roofed) yield [x, y, z];
  }
}

test('out in the street under the eaves is outdoors: your horse stays under you', () => {
  const g = makeGame(), W = g.world, bb = W.plan.buildings.er_inn_copper.bbox;
  // the Copper inn's north-west corner: its roof tiles hang over the cobbles here
  const x = bb[0], z = bb[2], y = W.surfaceY(x, z, 27, 4, 8);
  let over = false;
  for (let dy = 2; dy <= 8; dy++) if (W.isSolid(x, y + dy, z)) over = true;
  assert.ok(over, 'the eaves overhang the street at the corner');
  at(g, x, y, z);
  assert.equal(g.interior(), null);
  // and every edge cell of every building's box is outside its walls
  for (const [id, b] of Object.entries(W.plan.buildings)) {
    const B0 = b.bbox;
    for (const [ex, ez] of [[B0[0], B0[2] + 3], [B0[3], B0[2] + 3], [B0[0] + 3, B0[2]], [B0[0] + 3, B0[5]]]) {
      const ey = W.surfaceY(ex, ez, B0[1] + 7, 4, 8);
      if (ey == null) continue;
      at(g, ex, ey, ez);
      assert.equal(g.interior(), null, `${id} edge ${ex},${ez}`);
    }
  }
});

test('every floor under a roof counts as indoors, the middle of a tall hall included', () => {
  for (const [name, W] of [['borderlands', borderlands], ['arwintar', new World({}, cityGenerator('arwintar', {}))], ['capital', new World({}, cityGenerator('capital', {}))]]) {
    const g = makeGame(W);
    let n = 0;
    for (const [id, b] of Object.entries(W.plan.buildings)) {
      for (const [x, y, z] of floors(W, b)) {
        at(g, x, y, z);
        const ins = g.interior();
        assert.ok(ins, `${name}: ${id} floor ${x},${y},${z} counts as outdoors`);
        assert.equal(ins.bid, id);
        n++;
      }
    }
    assert.ok(n > 1000, `${name}: ${n} floor cells checked`);
  }
  // the guild hall's ridge is ten blocks over its floor
  const g = makeGame(), b = borderlands.plan.buildings.er_guild;
  at(g, b.center.x, b.center.y, b.center.z);
  assert.equal(g.interior()?.bid, 'er_guild');
});

// run the camera for a while, standing or walking, and count the times its pitch or distance turns back on itself
function film(g, frames, step) {
  const ps = [], ds = [];
  for (let i = 0; i < frames; i++) { step?.(i); g.updateCamera(1 / 60); ps.push(g.camPitchEff); ds.push(g.camSmooth); }
  const turns = (a) => { let n = 0, last = 0; for (let i = 1; i < a.length; i++) { const d = a[i] - a[i - 1]; if (Math.abs(d) < 1e-4) continue; const s = Math.sign(d); if (last && s !== last) n++; last = s; } return n; };
  return { pitch: turns(ps), dist: turns(ds), last: ps[ps.length - 1] };
}

test('indoors the camera settles and holds still, against a wall or in the middle of the room', () => {
  const g = makeGame(), b = borderlands.plan.buildings.er_guild, y = b.center.y;
  // walls at ox-1.. (the box is a block wider all round): stand against each wall with the camera behind you
  const [x0, , z0, x1, , z1] = b.bbox;
  const spots = [[b.center.x, z1 - 2, 0], [b.center.x, z0 + 2, Math.PI], [x1 - 2, b.center.z, Math.PI / 2], [x0 + 2, b.center.z, -Math.PI / 2], [x1 - 2, z1 - 2, Math.PI / 4], [b.center.x, b.center.z, 0.3]];
  for (const [x, z, yaw] of spots) {
    at(g, x, y, z);
    assert.ok(g.interior(), `${x},${z} indoors`);
    g.camera.yaw = yaw;
    film(g, 90); // settling in
    const r = film(g, 240);
    assert.equal(r.pitch, 0, `pitch bobs at ${x},${z}`);
    assert.equal(r.dist, 0, `distance pumps at ${x},${z}`);
  }
});

test('walking along a wall indoors the camera does not bob', () => {
  const g = makeGame(), b = borderlands.plan.buildings.er_guild, y = b.center.y;
  const [x0, , z0, x1, , z1] = b.bbox;
  // up the east side, a hand's breadth off the wall, the camera looking over it from outside; then across the hall
  at(g, x1 - 2, y, z0 + 2);
  g.camera.yaw = Math.PI / 2 + 0.2;
  film(g, 60);
  const p = g.player.body.pos;
  const along = film(g, 300, () => { p.z = Math.min(z1 - 1.5, p.z + 0.03); g.intKey = null; });
  assert.ok(along.pitch <= 1, `pitch turned ${along.pitch} times walking along the wall`);
  g.camera.yaw = 0;
  const across = film(g, 400, () => { p.x = Math.max(x0 + 2.5, p.x - 0.025); g.intKey = null; });
  assert.ok(across.pitch <= 2, `pitch turned ${across.pitch} times crossing the hall`);
});
