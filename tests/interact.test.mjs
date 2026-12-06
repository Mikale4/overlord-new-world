// What is in reach to use (game/entities.js nearestTalkable): a monster in front of you is something to attack. A
// monster's entity carries its monster id as `mid`; the coach's reach is measured from its middle (`reachMid`), and the
// two must not be confused, or no monster can be reached at all and a peaceful one (Clementine on her days out) can
// never be fought.
import test from 'node:test';
import assert from 'node:assert/strict';

const { Entities } = await import('../js/game/entities.js');
const near = (list, P, yaw) => Entities.prototype.nearestTalkable.call({ list }, P, yaw);
const ent = (o) => ({ body: { pos: { x: 10, y: 20, z: 10 } }, yaw: 0, ...o });

test('a monster in front of you is in reach, whatever its monster id is', () => {
  const clem = ent({ kind: 'monster', mid: 'clementine', name: 'Clementine', packId: 1 });
  const P = { x: 11.5, y: 20, z: 10.5 };
  const yaw = Math.atan2(10 - P.x, 10 - P.z); // facing her
  assert.equal(near([clem], P, yaw), clem);
  // with your back to her and not right on top of her, she is not what you would use
  assert.equal(near([clem], { x: 12.5, y: 20, z: 10 }, yaw + Math.PI), null);
  // too far, or a floor apart
  assert.equal(near([clem], { x: 14, y: 20, z: 10 }, -Math.PI / 2), null);
  assert.equal(near([clem], { x: 11.5, y: 23, z: 10.5 }, yaw), null);
});

test('a long thing is reached along its length, measured from its middle', () => {
  const coach = ent({ kind: 'scene', talkable: true, reach: 3.4, reachMid: 1.05, yaw: 0 });
  // 3.9 from its origin but 2.9 from its middle, ahead of the origin along its yaw
  const P = { x: 10, y: 20, z: 13.9 };
  assert.equal(near([coach], P, Math.PI), coach);
  assert.equal(near([{ ...coach, reachMid: 0 }], P, Math.PI), null);
});
