// The Demo's ways over the ground (demo/nav.js groundPath) are ones the game's own movement can walk (game/physics.js
// moveBody): no step up higher than a step or a jump, from where your feet really are over a low top of ground; and
// a body that keeps to the way, jumping where it stalls, as the Demo does, gets there. The case is the one the Demo
// was stuck on: from the hill over the Abandoned Mine down to the miner's chest in its lowest gallery, by a way that
// had it climbing onto pine tops it could not get up onto.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { World } = await import('../js/world/world.js');
const { groundPath, thin } = await import('../js/demo/nav.js');
const { moveBody } = await import('../js/game/physics.js');

const w = new World({});
const CHEST = { x: 560, y: 24, z: 81 };

test('every step up on a way found is one the body can make, from where its feet are', () => {
  for (const [sx, sz] of [[558, 73], [625, 181], [600, 120]]) {
    const p = groundPath(w, sx + 0.5, w.surfaceY(sx, sz), sz + 0.5, CHEST.x + 0.5, CHEST.y, CHEST.z + 0.5, 300000);
    const e = p?.[p.length - 1];
    assert.ok(e && Math.floor(e.x) === CHEST.x && Math.floor(e.z) === CHEST.z && e.y === CHEST.y, `from ${sx},${sz}: a way to the chest`);
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i];
      if (b.y <= a.y) continue;
      const rise = w.floorY(b.x, b.y, b.z) - w.floorY(a.x, a.y, a.z);
      assert.ok(rise <= 1.15, `from ${sx},${sz}: up ${rise.toFixed(2)} at ${a.x},${a.y},${a.z} -> ${b.x},${b.y},${b.z}`);
    }
  }
});

test('walked as the Demo walks it (keeping to the way, jumping where it stalls), the way gets to the chest', () => {
  const [sx, sz] = [558, 73];
  const path = thin(groundPath(w, sx + 0.5, w.surfaceY(sx, sz), sz + 0.5, CHEST.x + 0.5, CHEST.y, CHEST.z + 0.5, 300000), 3);
  const body = { pos: { x: sx + 0.5, y: w.floorY(sx, w.surfaceY(sx, sz), sz), z: sz + 0.5 }, vel: { x: 0, y: 0, z: 0 }, onGround: true };
  const P = body.pos, dt = 1 / 30;
  let pi = 1, last = { x: P.x, z: P.z }, still = 0;
  for (let t = 0; t < 120 && pi < path.length; t += dt) {
    const q = path[pi];
    if (Math.hypot(q.x - P.x, q.z - P.z) < 0.9 && P.y > q.y - 1.6 && P.y < q.y + 1) { pi++; continue; }
    const dx = q.x - P.x, dz = q.z - P.z, d = Math.hypot(dx, dz) || 1;
    if (Math.hypot(P.x - last.x, P.z - last.z) > 0.3) { last = { x: P.x, z: P.z }; still = 0; } else still += dt;
    moveBody(w, body, { x: (dx / d) * 6, z: (dz / d) * 6 }, dt, { jump: still > 0.6 && body.onGround, unwedge: true });
  }
  assert.ok(pi >= path.length && Math.abs(P.y - CHEST.y) < 1.2, `got to ${P.x.toFixed(1)},${P.y.toFixed(1)},${P.z.toFixed(1)}, point ${pi} of ${path.length}`);
});
