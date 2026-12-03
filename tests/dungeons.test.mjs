// Every place underground can be walked out of the way you came in: the stair from the surface reaches the floor
// one step at a time, and from the deepest room you can climb back to daylight. (A missing bottom step once left
// you stranded in the Sunken Crypt.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../js/world/world.js';
import { findPath } from '../js/game/physics.js';

const world = new World({});
const M = world.plan.meta;
const stand = (p) => { const y = world.standable(p.x, p.y, p.z) ? p.y : world.surfaceY(p.x, p.z, p.y, 3, 3); assert.ok(y != null, `standable near ${p.x},${p.y},${p.z}`); return { x: p.x, y, z: p.z }; };
const both = (name, a, b) => {
  const A = stand(a), Bp = stand(b);
  assert.ok(findPath(world, A.x, A.y, A.z, Bp.x, Bp.y, Bp.z, 60000)?.complete, `${name}: down from ${A.x},${A.y},${A.z} to ${Bp.x},${Bp.y},${Bp.z}`);
  assert.ok(findPath(world, Bp.x, Bp.y, Bp.z, A.x, A.y, A.z, 60000)?.complete, `${name}: and back up again`);
};

test('the Sunken Crypt: down the chapel stair to the hall, the side vaults and the hoard, and back out', () => {
  const C = M.crypt;
  for (const k of ['hall', 'sideL', 'sideR', 'boss']) both('crypt ' + k, C.top, C[k]);
});

test('the dug places (the old mine, Brain\'s hideout) and the cemetery crypt can all be climbed out of', () => {
  both('mine', M.mine.entrance, M.mine.deep);
  both('hideout', M.hideout.entrance, M.hideout.brain);
  both('cemetery crypt', M.cemetery.mausoleum, M.cemetery.crypt);
});
