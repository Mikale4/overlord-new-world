// The night the northern forest lit up (sim/director.js god_battle): the dome you can watch but not walk into, its
// hour of lights (game/skyshow.js), and the burnt clearing it leaves (world/structures.js tobScarPlan).
import test from 'node:test';
import assert from 'node:assert/strict';
import { SCAR, WARD, SHOW_FROM, SHOW_TO, domeUp, outsideWard, intensity } from '../js/sim/tobscar.js';
import { LIVE } from '../js/sim/live_events.js';
import { EVENT_BY_ID } from '../js/sim/director.js';
import { World } from '../js/world/world.js';
import { B } from '../js/data/blocks.js';

test('the dome stands for the hour before the fight is over, and nobody gets inside it while it does', () => {
  assert.ok(domeUp(SHOW_FROM) && domeUp(-1) && !domeUp(SHOW_TO) && !domeUp(SHOW_FROM - 1));
  const inside = { x: SCAR.x + 10, z: SCAR.z + 20 };
  const out = outsideWard(inside, -30);
  assert.ok(out, 'turned back');
  assert.ok(Math.hypot(out.x - SCAR.x, out.z - SCAR.z) > WARD, 'put outside it');
  // on the side you came from
  assert.ok(out.x > SCAR.x && out.z > SCAR.z);
  assert.equal(outsideWard({ x: SCAR.x + WARD + 5, z: SCAR.z }, -30), null, 'outside it, you stand where you are');
  assert.equal(outsideWard(inside, 0), null, 'once it is over, the ground is open');
  // the lights start a while after the dome goes up, and come faster to the end
  assert.equal(intensity(SHOW_FROM + 2), 0);
  assert.ok(intensity(-5) > intensity(-40) && intensity(-40) > 0);
});

test('going to see it: you stand outside the dome, and the show starts with the first beat', () => {
  const def = LIVE.god_battle();
  assert.deepEqual(def.at, { x: SCAR.x, z: SCAR.z });
  assert.ok(def.view > WARD + 10, 'where you are put to watch is outside the dome');
  assert.equal(def.beats[0].m, SHOW_FROM);
  let made = 0;
  const L = { run: {} };
  def.beats[0].do({ skyShow: () => ({ made: ++made }) }, L);
  def.beats[0].do({ skyShow: () => ({ made: ++made }) }, L);
  assert.equal(made, 1, 'one show, however often the beat is caught up');
  assert.ok(def.beats.at(-1).scene, 'its end is the scene');
  assert.deepEqual([EVENT_BY_ID.god_battle.where.x, EVENT_BY_ID.god_battle.where.z], [SCAR.x, SCAR.z]);
});

test('the fight leaves a burnt clearing in the forest: stumps and ash where the trees were', () => {
  const flags = {};
  const G = { setFlag: (k, v) => { flags[k] = v; }, chronicle() {}, rumor() {} };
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
