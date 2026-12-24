// #365: each level-90 site (the reliquaries, the keepers' chests, the coffer's three chains) is held by one group, the
// guardian with all its escorts, fought at once; no member is dropped. (game/entities.js syncLocations builds it from
// the place's groups; a save with one of them beaten before keeps that.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { LOCATIONS } from '../js/sim/quests.js';
import { RELIC_SITES } from '../js/data/legends.js';
import { KEEPER_SITES } from '../js/data/bosses.js';
import { packSlot } from '../js/game/entities.js';

test('every level-90 site is held as one, and no other place is', () => {
  const want = [...RELIC_SITES.map((s) => 'relic_' + s.kind), ...KEEPER_SITES.map((s) => 'keeper_' + s.key), 'savior_west', 'savior_south', 'savior_east'];
  for (const id of want) assert.ok(LOCATIONS[id]?.together, id);
  for (const [id, L] of Object.entries(LOCATIONS)) if (!want.includes(id)) assert.ok(!L.together, id);
  assert.equal(want.length, RELIC_SITES.length + 7); // (24 reliquaries, 32 with the class overhaul on)
});

test('the one group has every escort and guard the two had', () => {
  for (const s of RELIC_SITES) {
    const L = LOCATIONS['relic_' + s.kind], n = (g) => g.reduce((a, [, k]) => a + k, 0);
    const all = L.groups.reduce((a, g) => a + n(g), 0);
    assert.equal(all, 1 + n(s.escorts) + n(s.guards), s.kind);
    assert.ok(L.groups.flat().some(([m]) => m === s.boss));
  }
});

test('a big group stands three abreast, a small one as before', () => {
  assert.deepEqual(packSlot(4, 3), [1.5, 1.5]);
  const seen = new Set();
  for (let i = 0; i < 7; i++) { const [x, z] = packSlot(7, i); assert.ok(Math.abs(x) <= 2 && z <= 4); seen.add(x + ',' + z); }
  assert.equal(seen.size, 7, 'no two stand on the same spot');
});
