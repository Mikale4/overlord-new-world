// The first meeting with Hellsing (#434): the gate out of Purgatory (js/render/hellgate.js), the scene (js/cine/scenes/hunter.js:
// he steps out, something tries to follow, he shoots it back in, the gate shuts), where it can stand, and nobody seeing him before.
import test from 'node:test';
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { cityGenerator } = await import('../js/world/cities.js');
const { BLOCKS } = await import('../js/data/blocks.js');
const M = await import('../js/render/models.js');
const HG = await import('../js/render/hellgate.js');
const H = await import('../js/cine/scenes/hunter.js');
const HS = await import('../js/sim/hellsing.js');
const { gameRegistry } = await import('../js/cine/registry.js');
gameRegistry();
const mats = (m) => { const out = []; m.traverse((o) => { if (o.isMesh) out.push(...[].concat(o.material)); }); return out; };

test('the scene: the same length wherever it is played, no mistakes in it, and it goes as it should', () => {
  const lens = new Set();
  for (const [yaw, way] of [[0, 0], [90, 90], [200, 245], [-30, -100]]) { const c = H.roadside({ x: 500, y: 30, z: 500 }, yaw, 'hellsing', way); assert.deepEqual(c.problems, []); lens.add(c.length.toFixed(3)); }
  assert.equal(lens.size, 1); assert.equal(H.roadside({ x: 1, z: 2 }, 0).length.toFixed(3), [...lens][0], 'and to the others in a shared world');
  const c = H.roadside({ x: 500, y: 41, z: 500 }, 0), at = (f) => c.steps.find(f), T = (s) => s.t ?? s.t0;
  assert.equal(c.origin.y, 41, 'on the floor he stands on, not on whatever is over it');
  const gates = c.steps.filter((s) => s.do === 'gate'); assert.deepEqual(gates.map((s) => s.open > 0.5 ? 1 : 0), [0, 1, 0]); assert.deepEqual(gates[0].through, ['him', 'beast']);
  const shots = c.steps.filter((s) => s.do === 'act' && s.who === 'him' && s.anim === 'shoot'), hits = c.steps.filter((s) => s.do === 'hit' && s.who === 'beast');
  assert.equal(shots.length, 2); assert.equal(hits.length, 2);
  const out = at((s) => s.do === 'move' && s.who === 'him');
  assert.ok(T(gates[1]) <= T(out) && T(out) < T(shots[0]) && T(shots[0]) < T(hits[0]) && T(hits[0]) < T(shots[1]) && T(shots[1]) < T(hits[1]) && T(hits[1]) < T(gates[2]), 'opens, he comes out, two shots, and it shuts');
  assert.ok(hits[1].knock >= 6, 'the second puts it well past the doorway');
  assert.ok(c.steps.filter((s) => s.do === 'say' && T(s) > T(gates[2])).length >= 2, 'and then he has a word with you');
});

test('the gate: opens and shuts, cuts whoever is half way through it, and gives them back whole', () => {
  const g = M.presetModel('prop_hellgate'); assert.ok(HG.isGate(g));
  g.position.set(10, 0, 10); g.updateMatrixWorld(true);
  HG.setGate(g, 0); M.animate(g, 0.1, 'idle'); HG.setGate(g, 1); for (let i = 0; i < 30; i++) M.animate(g, 0.1, 'idle');
  g.traverse((o) => { for (const v of o.matrix.elements) assert.ok(Number.isFinite(v)); });
  assert.ok(!HG.beyondGate(g, 10, 12) && HG.beyondGate(g, 10, 8), 'this side of it, and the other');
  const m = M.presetModel('hellsing'), before = new Set(mats(m)); let n = 0; m.traverse(() => n++);
  HG.throughGate(g, m); assert.ok(mats(m).some((k) => k.clippingPlanes?.length)); let more = 0; m.traverse(() => more++); assert.ok(more > n, 'the part of him that is still beyond is drawn too');
  M.animate(g, 0.1, 'idle'); HG.throughGate(g, m); let same = 0; m.traverse(() => same++); assert.equal(same, more, 'once');
  HG.leaveGate(g, m); let after = 0; m.traverse(() => after++); assert.equal(after, n);
  assert.ok(mats(m).every((k) => !k.clippingPlanes?.length && before.has(k)), 'his own materials again');
  M.disposeModel?.(g);
});

test('there is room for it on open ground and in every city his work takes him to, with a clear view; and none between walls', () => {
  const flat = { surfaceY: (x, z) => 30, getBlock: () => 0, raycast: () => null };
  const a = H.gateWay(flat, { x: 100, y: 30, z: 100 }, { x: 100, y: 30, z: 110 }); assert.deepEqual([a.x, a.z, Math.round(a.way), Math.round(a.yaw)], [100, 100, 0, 0], 'straight behind him, as you see him');
  const solid = +Object.keys(BLOCKS).find((k) => BLOCKS[k]?.solid && +k > 0);
  const lane = { ...flat, getBlock: (x) => (x === 100 ? 0 : solid) }; assert.equal(H.gateWay(lane, { x: 100.5, y: 30, z: 100 }, { x: 100.5, y: 30, z: 106 }), null);
  for (const c of Object.keys(HS.CITY_SPOTS)) {
    const w = new World({}, cityGenerator(c, {})), [x, z] = HS.CITY_SPOTS[c], y = w.surfaceY(x, z, c === 'dwarves' ? 41 : null, 10, 10); let ok = 0;
    for (let i = 0; i < 16; i++) { const t = i / 16 * Math.PI * 2, px = x + 0.5 + Math.sin(t) * 9, pz = z + 0.5 + Math.cos(t) * 9, py = w.surfaceY(px, pz, y, 3, 3); if (py != null && H.gateWay(w, { x: x + 0.5, y, z: z + 0.5 }, { x: px, y: py, z: pz })) ok++; }
    assert.ok(ok >= 6, `${c}: from ${ok} of 16 sides`);
  }
});

test('nobody sees him before that; once met he stands where the scene left him', () => {
  const n = { id: 'hellsing', alive: true, traveler: {}, preset: 'hellsing' }, e = { model: { visible: true }, body: { pos: { x: 100, y: 30, z: 100 } } };
  let played = null;
  const g = { S: { player: {}, npcs: { hellsing: n } }, mode: 'explore', cinema: null, ui: { modalOpen: () => false }, world: { surfaceY: () => 30, getBlock: () => 0, raycast: () => null },
    entities: { npc: new Map([['hellsing', e]]) }, player: { body: { pos: { x: 100, y: 30, z: 130 } } }, playCinema: (c, o) => (played = { c, o }) };
  H.meetHellsing(g); assert.ok(e.unseen && !played, 'too far off: he is there, and you do not know it');
  g.player.body.pos.z = 111; H.meetHellsing(g); assert.ok(played && e.sceneHidden && !g.S.player.metHellsing);
  played.o.onEnd({ skipped: false }); assert.ok(g.S.player.metHellsing && !e.unseen && !e.sceneHidden && e.model.visible); assert.ok(Math.abs(e.yaw) < 0.01, 'facing you');
  played = null; H.meetHellsing(g); assert.ok(!played && !e.unseen, 'only once');
});
