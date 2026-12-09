import test from 'node:test';
import assert from 'node:assert/strict';
import { SCAR, DUEL_EVENT } from '../js/sim/tobscar.js';
import { SHALLTEAR_DUEL, SHALLTEAR_EVENT } from '../js/cine/scenes/shalltear.js';
import { checkAll } from '../js/cine/registry.js';
import { compileScene } from '../js/cine/compile.js';
import { occurrences, test as condition } from '../js/cine/format.js';
import { CineWorld, condCtx, verdict } from '../js/cine/world.js';
import { DAY, HOUR, MONTHS } from '../js/sim/time.js';
import { LIVE } from '../js/sim/live_events.js';
import { EVENT_BY_ID } from '../js/sim/director.js';
import { World } from '../js/world/world.js';
import { B } from '../js/data/blocks.js';

const start = 14 * DAY + 21 * HOUR;
const end = start + HOUR;
const state = () => ({
  t: start - 60, arcsDone: { world_item: 1 }, outcomes: { world_item: { how: 'story' } },
  flags: {}, player: { classes: { fighter: 40 } },
});

test('the playable duel replaces the dome and fits the original forest event at every clock speed', () => {
  assert.equal(LIVE[DUEL_EVENT], undefined);
  assert.equal(EVENT_BY_ID[DUEL_EVENT].scene, undefined);
  assert.equal(EVENT_BY_ID[DUEL_EVENT].t, end);
  assert.deepEqual(SHALLTEAR_EVENT.where, { x: SCAR.x, z: SCAR.z, label: 'the northern forest clearing' });
  assert.deepEqual(occurrences(SHALLTEAR_EVENT.when, start - DAY, start + DAY, MONTHS), [start]);
  for (const result of checkAll()) assert.deepEqual([...result.errors, ...result.warnings], []);
  const c = compileScene(SHALLTEAR_DUEL);
  assert.ok(c.length * 30 <= HOUR);
  assert.deepEqual(c.problems, []);
  assert.ok(c.steps.some((s) => s.do === 'cast' && s.spell === 'fallen_down'));
  assert.ok(c.steps.some((s) => s.do === 'transform' && s.into === 'shalltear_true'));
  assert.ok(c.steps.some((s) => s.do === 'revive'));
  assert.equal(c.vars.outcome, 'resurrected');
});

test('the forest gate checks level, service rank, hostility and whether you won the challenge', () => {
  const S = state();
  const x = { ...condCtx(S), level: 40, stance: 'neutral' };
  const gate = (ctx) => verdict(SHALLTEAR_EVENT, ctx, 'key').v;
  assert.equal(gate(x), 'blocked');
  S.naz = { rank: 2 };
  assert.equal(gate({ ...x, stance: 'servant' }), 'blocked');
  S.naz.rank = 3;
  assert.equal(gate({ ...x, stance: 'servant' }), 'watch');
  assert.equal(gate({ ...x, stance: 'enemy' }), 'hostile');
  S.cine = { beaten: { key: true } };
  assert.equal(gate(x), 'watch');
  assert.equal(gate({ ...x, level: 39 }), 'denied');
});

test('losing the World Item story branch or loading a completed duel does not replay it', () => {
  const S = state();
  const eligible = () => condition(SHALLTEAR_EVENT.requires, condCtx(S));
  assert.ok(eligible());
  S.outcomes.world_item.how = 'killed';
  assert.ok(!eligible());
  S.outcomes.world_item.how = 'story';
  S.arcsDone.god_battle = end;
  assert.ok(!eligible());
});

test('the scheduler records a missed duel, and the director preserves the same story result for a witness', () => {
  for (const seen of [false, true]) {
    const S = state(), log = [];
    const G = { S, settings: { timeScale: 20 }, journal() {}, chronicle(...args) { log.push(args); },
      rumor() {}, setFlag(k, v) { S.flags[k] = v; } };
    const world = new CineWorld(G);
    world.tick();
    S.t = end - 60;
    if (seen) world.finish(SHALLTEAR_EVENT, start, world.compiled(SHALLTEAR_EVENT, start).vars, 'cinematic');
    else world.tick();
    assert.equal(S.cine.vars[DUEL_EVENT].outcome, 'resurrected');
    assert.equal(S.cine.vars[DUEL_EVENT].seen, seen);
    S.outcomes[DUEL_EVENT] = { how: 'story' };
    EVENT_BY_ID[DUEL_EVENT].run(G, !seen);
    assert.equal(S.flags['tob.scar'], 1);
    assert.equal(S.outcomes[DUEL_EVENT].seen, seen);
    assert.equal(log[0][2].seen, seen);
  }
});

test('the fight leaves a burnt clearing in the forest: stumps and ash where the trees were', () => {
  const flags = {};
  const G = { S: {}, setFlag: (k, v) => { flags[k] = v; }, chronicle() {}, rumor() {} };
  EVENT_BY_ID.god_battle.run(G, false);
  assert.equal(flags['tob.scar'], 1);
  const count = (fl) => {
    const W = new World(fl), c = new Map();
    for (let x = SCAR.x - 12; x <= SCAR.x + 12; x++) for (let z = SCAR.z - 12; z <= SCAR.z + 12; z++) for (let y = 15; y < 70; y++) { const b = W.getBlock(x, y, z); c.set(b, (c.get(b) || 0) + 1); }
    return (b) => c.get(b) || 0;
  };
  const before = count({}), after = count(flags);
  assert.equal(before(B.ASH), 0);
  assert.ok(after(B.ASH) > 200, 'ash on the ground');
  assert.ok(after(B.CHARRED) > 0, 'stumps where trunks stood');
  for (const b of [B.LEAVES, B.PINE_LEAVES, B.BIRCH_LEAVES, B.TALLGRASS]) assert.equal(after(b), 0, 'nothing green left near the middle');
  assert.ok(before(B.LEAVES) + before(B.PINE_LEAVES) > 0, 'there was forest there');
});
