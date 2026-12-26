// The crowd in an arena's stands and the ladder on its sand (#411, #412): rpg/crowd.js attendance and seatPlan,
// render/stands.js, world plans' meta.arena { stands, full, ladder }.
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
import test from 'node:test';
import assert from 'node:assert/strict';
import { attendance, seatPlan, LADDER_TIERS } from '../js/rpg/crowd.js';
import { buildPlan } from '../js/world/structures.js';
import { arwintarPlan } from '../js/world/arwintar.js';
import { capitalPlan } from '../js/world/reestize.js';
import { PG_TIERS } from '../server/worker.js';
import { B, BLOCKS } from '../js/data/blocks.js';
import { PROP } from '../js/world/props.js';
import * as ARN from '../js/rpg/arena.js';

const PLANS = { erantel: buildPlan(), arwintar: arwintarPlan(), capital: capitalPlan() };
const up = (xs) => xs.every((x, i) => !i || x > xs[i - 1]);

test('more come the more there is at stake: the tiers, the rounds of a tournament, the fights of the gauntlet', () => {
  const tiers = Array.from({ length: LADDER_TIERS }, (_, tier) => attendance('ladder', { tier, of: LADDER_TIERS }));
  if (PG_TIERS) assert.equal(PG_TIERS.length, LADDER_TIERS);
  assert.ok(up(tiers), tiers.join(' '));
  assert.ok(tiers[0] >= 0.3 && tiers[0] <= 0.45, 'some at Copper, not many');
  assert.equal(tiers.at(-1), 1);
  for (const rounds of [3, 4]) {
    const cup = Array.from({ length: rounds }, (_, round) => attendance('cup', { round, rounds }));
    assert.ok(up(cup), cup.join(' ')); assert.equal(cup.at(-1), 1, 'the final is a full house');
  }
  const run = Array.from({ length: ARN.GAUNTLET_WAVES }, (_, i) => attendance('gauntlet', { fight: i + 1 }));
  assert.ok(up(run), run.join(' ')); assert.equal(run.at(-1), 1);
  assert.equal(attendance('champion'), 1, 'a fight with the champion always fills every seat');
  // never empty, whatever the hour, and fewer at night; whoever waits for your next fight stays
  for (let hour = 0; hour < 24; hour++) assert.ok(attendance('idle', { hour }) >= 0.1);
  assert.ok(attendance('idle', { hour: 12 }) > attendance('idle', { hour: 20 }) && attendance('idle', { hour: 20 }) > attendance('idle', { hour: 3 }));
  assert.ok(attendance('idle', { hour: 12, next: 1 }) > 0.8);
});

test('every arena has its seats: enough to fill the place, on the edge of a step, nobody in anyone\'s lap', () => {
  for (const [id, plan] of Object.entries(PLANS)) {
    const A = plan.meta.arena, all = seatPlan(A.stands, A.floor, A.full, 3), tops = new Map(A.stands.map((s) => [`${s.x},${s.z}`, s.y]));
    assert.ok(all.length >= A.full * 0.95, `${id}: ${all.length} of ${A.full}`);
    assert.ok(all.length <= 160, `${id}: not hundreds`);
    all.forEach((q, i) => {
      assert.equal(tops.get(`${Math.floor(q.x)},${Math.floor(q.z)}`) ?? q.y, q.y, `${id}: on their step`);
      const ahead = tops.get(`${Math.floor(q.x + Math.sin(q.yaw) * 0.7)},${Math.floor(q.z + Math.cos(q.yaw) * 0.7)}`);
      assert.ok(ahead !== q.y, `${id}: knees over the edge`);
      for (let j = 0; j < i; j++) assert.ok(Math.hypot(q.x - all[j].x, q.z - all[j].z) > 1, `${id}: room to sit`);
    });
    // a smaller crowd is the start of the bigger one, so people only join it
    assert.deepEqual(seatPlan(A.stands, A.floor, 20, 3), all.slice(0, 20));
    // and all round: a full house leaves no quarter of the ring empty
    if (id !== 'capital') for (let k = 0; k < 8; k++) assert.ok(all.some((q) => { const a = (Math.atan2(q.z - A.floor.z, q.x - A.floor.x) + Math.PI * 2) % (Math.PI * 2); return Math.floor(a / (Math.PI / 4)) === k; }), `${id}: ${k}`);
  }
});

test('the Ranked Ladder\'s ladder stands on the sand of every arena, clear of the fight', () => {
  assert.equal(BLOCKS[B.LADDER_POST].interact, 'ladder');
  assert.ok(PROP[B.LADDER_POST], 'it has a model');
  for (const [id, plan] of Object.entries(PLANS)) {
    const A = plan.meta.arena, L = A.ladder;
    assert.ok(ARN.ARENAS[id]);
    for (let k = 0; k < 3; k++) assert.deepEqual(plan.interact.get(`${L.x},${L.y + k},${L.z}`), { type: 'ladder', arena: id });
    assert.equal(L.y, A.floor.y);
    // a battle is 13 by 11 cells about its middle (js/rpg/arena.js)
    assert.ok(Math.abs(L.x - A.fight.x) > 6 || Math.abs(L.z - A.fight.z) > 5, `${id}: not on the fighting floor`);
    assert.ok(!A.stands.some((s) => s.x === L.x && s.z === L.z));
  }
});
