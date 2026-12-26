// Every creature that holds a place stands inside it, on open floor you can walk to from the way in, never in the
// rock (#415: "most of the trolls are inside of the mines. They're like stuck inside of it"). And underground they
// come round the corners after you, and home again.
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
import test from 'node:test';
import assert from 'node:assert/strict';
await import('../js/game/game.js');
const { Entities } = await import('../js/game/entities.js');
const { World } = await import('../js/world/world.js');
const { LOCATIONS } = await import('../js/sim/quests.js');
const { findPath } = await import('../js/game/physics.js');
const { floorAt, squeeze, wayThrough } = await import('../js/game/ways.js');

const flags = { 'savior.found': 1, 'savior.chains': 1 };
const world = new World(flags), M = world.plan.meta;
const spot = (k) => { const [m, a] = k.split('.'), p = M[m]?.[a]; return p && { x: p.x, y: p.y ?? world.groundNear(p.x, p.z)?.y ?? world.surfaceY(p.x, p.z), z: p.z }; };
const rig = (lid, o = {}) => {
  const a = spot(LOCATIONS[lid].anchor);
  const S = { flags, cleared: {}, locKilled: {}, t: 86400 * 2, companions: {}, npcs: {}, settings: {}, player: {}, ...o };
  const g = { r: { scene: { add() {}, remove() {} } }, world, S, mode: 'explore', player: { body: { pos: { ...a } }, yaw: 0 }, engaged: [], engagePack(p) { this.engaged.push(p); } };
  const E = new Entities(g); g.entities = E;
  E.syncLocations();
  return { E, g, S, packs: E.packs.filter((p) => p.loc === lid) };
};
const cell = (e) => ({ x: Math.floor(e.body.pos.x), y: Math.round(e.body.pos.y), z: Math.floor(e.body.pos.z) });
const reach = (a, b) => findPath(world, a.x, a.y, a.z, b.x, b.y, b.z, 60000)?.complete;

test('everything that holds a place stands on open floor that you can walk to from the way in', () => {
  for (const [lid, L] of Object.entries(LOCATIONS)) {
    const { packs } = rig(lid), a = spot(L.anchor);
    assert.ok(packs.length, `${lid}: someone is there`);
    // the way in: its mouth, when that is underground's; in the open, the ground at its heart
    const e = L.entry && spot(L.entry), from = floorAt(world, e && e.y - a.y >= 4 ? e : a);
    for (const p of packs) for (const x of p.ents) {
      const c = cell(x), who = `${lid}, group ${p.gi}, ${x.mid} at ${c.x},${c.y},${c.z}`;
      assert.ok(world.standable(c.x, c.y, c.z), `${who}: not in a wall`);
      assert.ok(reach(from, c), `${who}: can be walked to`);
    }
    const all = packs.flatMap((p) => p.ents);
    for (const x of all) for (const y of all) if (x !== y) assert.ok(Math.hypot(x.body.pos.x - y.body.pos.x, x.body.pos.z - y.body.pos.z) > 0.8, `${lid}: ${x.mid} and ${y.mid} stand apart`);
  }
});

test('the Old Iron Mine: three groups along its tunnels, the troll at the far end, and room for the big ones', () => {
  const { packs } = rig('mine');
  assert.deepEqual(packs.map((p) => p.gi), [0, 1, 2]);
  const F = M.mine.floor;
  for (const p of packs) for (const e of p.ents) {
    assert.equal(cell(e).y, F, `${e.mid} is down in the mine`);
    assert.equal(squeeze(world, cell(e), e.tall, e.wide), 0, `${e.mid}: its head is under the roof and its shoulders clear of the walls`);
  }
  const way = wayThrough(world, spot('mine.entrance'), spot('mine.deep')), along = (p) => way.reduce((b, c, i) => { const d = Math.hypot(c.x - p.home.x, c.z - p.home.z); return d < b[0] ? [d, i] : b; }, [1e9, 0])[1];
  assert.ok(along(packs[0]) < along(packs[1]) && along(packs[1]) < along(packs[2]), 'one after another on the way in');
  assert.ok(packs[2].ents.some((e) => e.mid === 'troll') && Math.hypot(packs[2].home.x - M.mine.deep.x, packs[2].home.z - M.mine.deep.z) < 3);
});

test('in the mine they come round the corner after you, and go home again, without sticking in the rock', () => {
  const { E, g, packs } = rig('mine'), pack = packs[1], P = g.player.body.pos;
  E.packs = [pack]; g.safeTime = false; g.S.settings.encounters = false;
  E.aggroOf = () => 60; // (they have seen you: the chase is what is looked at here)
  E.noticeRate = () => 0;
  Object.assign(P, { x: 540.5, y: M.mine.floor, z: 101.5 });
  pack.state = 'chase';
  const step = (secs, until) => { for (let t = 0; t < secs; t += 0.05) { E.pathBudget = 2; E.updatePack(pack, 0.05, P); for (const e of pack.ents) { const c = cell(e); assert.ok(!world.isSolid(c.x, c.y, c.z), `${e.mid} is never inside the rock`); } if (until()) return t; } return null; };
  assert.ok(step(30, () => g.engaged.length > 0) != null, 'they reach you');
  P.x = 900; P.z = 900; pack.state = 'return'; pack.cool = 30;
  assert.ok(step(40, () => pack.state === 'wander') != null, 'and find their way back');
  step(20, () => false);
  for (const e of pack.ents) { const c = cell(e); assert.ok(world.standable(c.x, c.y, c.z)); }
});

test('the members of a lair taken underground stay on its floor', () => {
  const { E, S } = rig('mine');
  for (const lid of ['mine', 'crypt', 'hideout']) {
    const L = LOCATIONS[lid], from = floorAt(world, spot(L.entry)), F = floorAt(world, spot(L.anchor)).y;
    for (let i = 0; i < 12; i++) {
      const n = { id: 'lr_' + lid + i, lairAt: L.anchor, lairFrom: L.entry, place: lid, role: 'lair_member' };
      const p = E.lairFloor(n, { x: spot(L.entry).x + (spot(L.anchor).x - spot(L.entry).x) * (i / 12), y: F, z: spot(L.entry).z + (spot(L.anchor).z - spot(L.entry).z) * (i / 12) });
      assert.ok(world.standable(p.x, p.y, p.z) && reach(from, p), `${lid}: ${p.x},${p.y},${p.z}`);
    }
  }
  assert.ok(S);
});
