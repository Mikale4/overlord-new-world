// E-Rantel's market stalls (world/structures.js erantelPlan, sim/npcs.js buildRoster): every keeper stands in the
// open where you can walk up and trade, none inside the inner wall's gate tower that cuts the square's west end,
// and the herb stall has a place on the square itself.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../js/world/world.js';
import { ER } from '../js/world/structures.js';
import { SHOPS } from '../js/sim/society.js';
import { buildRoster, scheduleFor, resolveAnchor } from '../js/sim/npcs.js';
import { findPath } from '../js/game/physics.js';

test('every stall keeper stands in the open, and can be walked up to from the fountain', () => {
  const w = new World({}), M = w.plan.meta.market, roster = buildRoster(w.plan);
  assert.equal(M.stalls.length, 6);
  for (let i = 0; i < M.stalls.length; i++) {
    const n = roster[`stall_${i}`], s = M.stalls[i];
    assert.ok(n && n.stall === i && SHOPS[n.shop], `stall_${i} keeps a stall with a shop`);
    for (const [what, q] of [['keeper', s.work], ['customer', s.customer]]) {
      assert.ok(w.standable(q.x, q.y, q.z), `stall_${i} (${SHOPS[n.shop].name}): the ${what} has somewhere to stand`);
      const p = findPath(w, M.center.x, M.center.y, M.center.z, q.x, q.y, q.z, 20000);
      assert.ok(p && p.complete, `stall_${i} (${SHOPS[n.shop].name}): the ${what}'s spot can be walked to`);
    }
    for (const t of ER.towers) assert.ok(Math.hypot(s.work.x - t.x, s.work.z - t.z) > t.r + 1, `stall_${i} is not in a wall tower`);
    const sc = scheduleFor(n, 10, 3);
    const spot = resolveAnchor(w.plan, n, sc.anchor, 3);
    assert.deepEqual([spot.x, spot.z], [s.work.x, s.work.z], `stall_${i} is at the stall by day`);
  }
});

test('the herb stall stands on the square, and sells Enfine Herb', () => {
  const w = new World({}), M = w.plan.meta.market, roster = buildRoster(w.plan);
  const herb = Object.values(roster).filter((n) => n.stall != null && n.place === 'erantel' && n.shop === 'herbs');
  assert.equal(herb.length, 1, 'one herb stall');
  const s = M.stalls[herb[0].stall].work;
  assert.ok(Math.abs(s.x - ER.market.x) <= 13 && Math.abs(s.z - ER.market.z) <= 11, 'on the paved square');
  assert.ok(SHOPS.herbs.items.includes('enfine_herb'));
});
