// #364: one too big for a door (Hamsuke) is never sent indoors: she sleeps, rests and works out on the open grass of
// your land, takes no bed, and a person of her guild still goes in (sim/npcs.js tooBig, resolveAnchor, sleepPlaces)
import test from 'node:test';
import assert from 'node:assert/strict';
import { estatePlan } from '../js/world/estate.js';
import { resolveAnchor, sleepPlaces, tooBig } from '../js/sim/npcs.js';

const E = { site: 'meadow', lots: [] };
E.lots[0] = { b: 'manor', start: 0, done: 1 }; E.lots[7] = { b: 'g_barracks', start: 0, done: 1 }; E.lots[20] = { b: 'g_workshop', start: 0, done: 1 };
const plan = estatePlan(E);
const inBox = (b, p) => { const [x0, , z0, x1, , z1] = b.bbox; return p.x >= x0 && p.x <= x1 && p.z >= z0 && p.z <= z1; };
const ham = { id: 'hamsuke', preset: 'hamster', place: 'estate', home: 'est_lot_7', work: 'est_lot_20:work', alive: true };
const brain = { id: 'brain', place: 'estate', home: 'est_lot_7', alive: true };

test('who is too big for a door', () => {
  assert.ok(tooBig(ham));
  assert.ok(tooBig({ preset: 'skeletal_dragon' }));
  assert.ok(!tooBig(brain));
  assert.ok(!tooBig({ preset: 'dire_wolf' }));
});

test('Hamsuke sleeps, rests and works on the open grass, never in a building; Brain goes in', () => {
  const Y = plan.meta.estate.yard, B = plan.buildings;
  for (const a of ['bed', 'home', 'work']) {
    const p = resolveAnchor(plan, ham, a, 3);
    assert.ok(p.z === Y.north || p.z === Y.south, `${a}: on the yard (${p.x},${p.z})`);
    assert.ok(!Object.values(B).some((b) => b.bbox && inBox(b, p)), `${a}: in no building's bounds`);
  }
  // the barracks (a north-half lot) puts her north; the workshop (lot 20, a south-half lot) puts her south at work
  assert.equal(resolveAnchor(plan, ham, 'home', 3).z, Y.north);
  assert.equal(resolveAnchor(plan, ham, 'work', 3).z, Y.south);
  const pb = resolveAnchor(plan, brain, 'home', 3);
  assert.ok(inBox(B.est_lot_7, pb), 'Brain is at home in the barracks');
  // she takes no bed there; Brain does
  const sl = sleepPlaces(plan, { hamsuke: ham, brain });
  assert.ok(!sl.hamsuke && sl.brain);
});

test('anywhere else she waits out in front of the building, beside its door', () => {
  const b = plan.buildings.est_lot_7, away = { ...ham, place: 'erantel' };
  const p = resolveAnchor(plan, away, 'home', 3);
  assert.ok(Math.hypot(p.x - b.door.x, p.z - b.door.z) >= 4, 'clear of the doorway');
});
