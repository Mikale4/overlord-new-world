// Monsters shared between players (game/coopmon.js): how a group of yours is described to the others, and how one of
// theirs reads on your game.
import test from 'node:test';
import assert from 'node:assert/strict';
import { packEntry, mirrorState, avatarMove } from '../js/game/coopmon.js';
import { RUN } from '../js/sim/senses.js';

const ent = (x, z, s = 'walk') => ({ body: { pos: { x, y: 20, z } }, yaw: 1.234567, state: s });
const pack = (o = {}) => ({ id: 'p3', gid: 'A:p3', members: [['wolf', 3], ['wolf', 3], ['ogre', 9, 'Big Grum']], home: { x: 10, y: 20, z: 12 }, r: 14, state: 'wander', cool: 2.6, notice: 0.4321, ents: [ent(10.123, 12.456), ent(11.5, 13)], ...o });

test('a group of yours, as the other players are told of it', () => {
  const e = packEntry(pack(), 'A');
  assert.equal(e.i, 'A:p3');
  assert.deepEqual(e.m, [['wolf', 3], ['wolf', 3], ['ogre', 9, 'Big Grum']], 'every member, a named one with its name');
  assert.equal(e.st, 'wander');
  assert.equal(e.c, 3);
  assert.equal(e.t, 'A', 'after nobody else: you');
  assert.equal(e.n, 0.43);
  assert.deepEqual(e.e[0], [10.12, 20, 12.46, 1.23, 'walk']);
  assert.equal(e.e.length, 2, 'only the members shown');
  assert.equal(packEntry(pack({ inFight: true }), 'A').st, 'f', 'in a fight');
  assert.equal(packEntry(pack({ tk: 'B', state: 'chase' }), 'A').t, 'B', 'after another player');
  assert.doesNotThrow(() => JSON.stringify(e));
});

test('another player\'s group on your game: after you, after someone else, or fighting', () => {
  assert.deepEqual(mirrorState({ st: 'chase', t: 'B', n: 0 }, 'B'), { state: 'chase', notice: 0 }, 'it is coming for you');
  assert.deepEqual(mirrorState({ st: 'chase', t: 'C', n: 0 }, 'B'), { state: 'busy', notice: 0 }, 'it is after someone else');
  assert.deepEqual(mirrorState({ st: 'wander', t: 'B', n: 0.6 }, 'B'), { state: 'wander', notice: 0.6 }, 'it is noticing you');
  assert.deepEqual(mirrorState({ st: 'wander', t: 'A', n: 0.6 }, 'B'), { state: 'wander', notice: 0 }, 'it is noticing someone else');
  assert.deepEqual(mirrorState({ st: 'f', t: 'A', n: 0 }, 'B'), { state: 'fight', notice: 0 });
});

test('how loud another player is, from what their body is doing', () => {
  assert.ok(avatarMove('run') > RUN, 'running is loud');
  assert.ok(avatarMove('walk') < RUN && avatarMove('walk') > 0);
  assert.equal(avatarMove('idle'), 0);
});
