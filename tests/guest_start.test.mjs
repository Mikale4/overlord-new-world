// Day 1: the guests start at one of their own route's stops, picked at random for each new world, not always in Carne
// (the owner: "on day 1, have rimuru always start in a random place on the map instead of always starting in carne
// village. actually, that goes for all guest characters"). Trap Trick already starts each night at a haunt of her own
// (sim/traptrick.js hauntOf).
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 };
const R = await import('../js/sim/rimuru.js');
const F = await import('../js/sim/frieren.js');

test('Rimuru and Frieren start at a stop of their own route, and not the same one in every world', () => {
  for (const [M, spawn, id] of [[R, R.spawnRimuru, 'rimuru'], [F, F.spawnFrieren, 'frieren']]) {
    const seen = new Set();
    for (let k = 1; k <= 40; k++) {
      const S = { created: 1700000000000 + k * 7919, npcs: {} }, n = spawn(S);
      const i = M.firstStop(S);
      assert.equal(n.route.stop, i, id);
      seen.add(`${n.route.x},${n.route.z}`);
      assert.ok(['carne', 'hollin', 'erantel'].includes(n.place), `${id}: ${n.place}`);
      assert.equal(spawn(S), n, 'spawned once: a second call changes nothing');
    }
    assert.ok(seen.size >= 3, `${id} starts in ${seen.size} different places over 40 worlds`);
  }
});

test('the start is the same for the same world (a co-op world is spawned once, by its host)', () => {
  const a = R.spawnRimuru({ created: 123456, npcs: {} }), b = R.spawnRimuru({ created: 123456, npcs: {} });
  assert.deepEqual(a.route, b.route);
  const c = F.spawnFrieren({ created: 123456, npcs: {} }), d = F.spawnFrieren({ created: 123456, npcs: {} });
  assert.deepEqual(c.route, d.route);
});
