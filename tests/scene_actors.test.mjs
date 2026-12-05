// Where a scene puts its people: somewhere you can see them stand. On a slope, at a cliff's edge or by a wall, the
// spot straight ahead can be down behind a ledge or round a corner; the scene finds one nearby in plain sight.
import test from 'node:test';
import assert from 'node:assert/strict';

const { World } = await import('../js/world/world.js');
const { Scenes } = await import('../js/game/scenes.js');

const W = new World({});
function scenesAt(x, z, yaw) {
  const y = W.surfaceY(x, z);
  const g = { world: W, live: null, camera: { yaw: 0, pitch: 0.3 }, player: { body: { pos: { x: x + 0.5, y, z: z + 0.5 } }, yaw },
    entities: { makeEnt: (kind, model, ex, ey, ez, o) => ({ kind, body: { pos: { x: ex, y: ey, z: ez } }, ...o }), remove() {} } };
  return { s: new Scenes(g), g };
}
// from your eyes to their chest, through nothing solid
const inSight = (P, e) => {
  const ey = P.y + 1.6, tx = e.x - P.x, ty = e.y + 1.1 - ey, tz = e.z - P.z, L = Math.hypot(tx, ty, tz);
  return L < 0.8 || !W.raycast(P.x, ey, P.z, tx / L, ty / L, tz / L, L - 0.5);
};
// rough ground: the eastern hills, the edge of the Katze Plains, the forest, the lake shore, the foothills
const SPOTS = [];
for (const [cx, cz] of [[880, 300], [860, 900], [830, 380], [470, 260], [240, 205], [700, 80], [905, 880], [560, 140]])
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) SPOTS.push([cx - 20 + i * 10, cz - 20 + j * 10]);
const YAWS = [0, 0.8, 1.6, 2.4, 3.1, 3.9, 4.7, 5.5];

test('someone who comes up to you in a scene stands where you can see them', () => {
  let n = 0, hiddenBefore = 0, fallback = 0;
  for (const [x, z] of SPOTS) {
    if (W.isWater(x, W.surfaceY(x, z), z)) continue;
    for (const yaw of YAWS) {
      const { s, g } = scenesAt(x, z, yaw), P = g.player.body.pos;
      // what the scene asks for: six paces ahead, standing five off (Clementine coming back for you, say)
      const toward = { x: P.x + Math.sin(yaw) * 6, z: P.z + Math.cos(yaw) * 6 };
      const ax = P.x + Math.sin(yaw) * 5, az = P.z + Math.cos(yaw) * 5;
      const old = { x: ax, y: W.surfaceY(Math.floor(ax), Math.floor(az), P.y, 6, 10) ?? P.y, z: az };
      if (!inSight(P, old)) hiddenBefore++;
      if (!s.spotFor(ax, az)) fallback++;
      const e = s.actor('clementine', toward, 0, { dist: 5 }), q = e.body.pos;
      n++;
      if (s.spotFor(ax, az) === null) continue; // nowhere at all in sight: the old way, as a last resort
      assert.ok(inSight(P, q), `in sight from ${x},${z} facing ${yaw}`);
      assert.ok(q.y >= P.y - 3 && q.y <= P.y + 2, `on your level at ${x},${z} (${q.y} vs ${P.y})`);
      assert.ok(!W.isWater(Math.floor(q.x), q.y, Math.floor(q.z)), 'not under water');
      assert.ok(Math.hypot(q.x - P.x, q.z - P.z) >= 1.4, 'not on top of you');
      // the camera turns to face them
      assert.ok(Math.abs(Math.atan2(q.x - P.x, q.z - P.z) - g.player.yaw) < 1e-6);
    }
  }
  assert.ok(n > 200, `${n} cases`);
  assert.ok(hiddenBefore > 0, 'the old placement did hide people somewhere in this sample');
  assert.ok(fallback / n < 0.05, `found a spot in sight nearly everywhere (${fallback} of ${n} without)`);
});

test('someone who walks up to where you stand is put in front of you, not on you', () => {
  const { s, g } = scenesAt(745, 700, 1.2), P = g.player.body.pos;
  const e = s.actor('momon', P, 0, { dist: 3 }), q = e.body.pos;
  const d = Math.hypot(q.x - P.x, q.z - P.z);
  assert.ok(d >= 1.4 && d <= 4, `stands ${d.toFixed(1)} off`);
});

test('a group of them stand apart, all in sight', () => {
  for (const [x, z] of [[880, 300], [860, 900], [745, 700]]) {
    const { s, g } = scenesAt(x, z, 0.4), P = g.player.body.pos, at = { x: P.x + Math.sin(0.4) * 6, z: P.z + Math.cos(0.4) * 6 };
    const es = [0, 1, 2].map((i) => s.actor('vampire_bride', at, i, { dist: i ? 6 : 4.5 }).body.pos);
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) assert.ok(Math.hypot(es[i].x - es[j].x, es[i].z - es[j].z) >= 1.2, `${i} and ${j} apart at ${x},${z}`);
    for (const q of es) assert.ok(inSight(P, q), `in sight at ${x},${z}`);
  }
});
