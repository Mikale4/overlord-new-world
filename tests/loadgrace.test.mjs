// After a load (game/entities.js updatePack, LOAD_WINDOW / LOAD_GRACE): every fight autosaves first, so losing one
// puts you back standing beside the enemy. Loading that save must not throw you straight back into the fight: the
// group beside you goes back to its place and gives you time to walk away, as when you get away from a fight. Stay
// put and they come for you again; a group you meet once the load is behind you gets no such grace.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { Entities, LOAD_WINDOW, LOAD_GRACE } = await import('../js/game/entities.js');

function rig({ loadedAgo = null, gap = 0.8 } = {}) {
  const engaged = [], notes = [];
  const g = { S: { t: 12 * 3600, inv: [] }, mode: 'explore', loadedAt: loadedAgo == null ? undefined : performance.now() - loadedAgo, engagePack: (p) => engaged.push(p), loadGraceNote: () => notes.push(1), sfx() {} };
  const E = Object.create(Entities.prototype);
  E.g = g; E.noticeRate = () => 0; E.removePack = () => {};
  const P = { x: 100, y: 20, z: 100 };
  // held: they stay where they stand (no walking about), so only the choice to fight is under test
  const pack = { members: [['wolf', 1]], ents: [{ body: { pos: { x: 100 + gap, y: 20, z: 100 } } }], home: { x: 104, z: 100 }, state: 'wander', cool: 0, notice: 0, held: true };
  const run = (secs) => { for (let t = 0; t < secs; t += 0.1) E.updatePack(pack, 0.1, P); };
  return { pack, engaged, notes, run };
}

test('with no load behind you, walking into a group starts the fight', () => {
  const r = rig();
  r.run(0.1);
  assert.equal(r.engaged.length, 1);
});

test('loaded beside them: no fight for ten seconds, they go back to their place, and you are told to back away', () => {
  const r = rig({ loadedAgo: 0 });
  r.run(10);
  assert.equal(r.engaged.length, 0, 'not thrown back into the fight');
  assert.equal(r.pack.state, 'return', 'they go back to where they were');
  assert.equal(r.notes.length, 1, 'one note to say so');
  assert.ok(LOAD_GRACE > 10);
  // standing there regardless: they come for you once the moment has passed
  r.run(LOAD_GRACE);
  assert.ok(r.engaged.length >= 1, 'the grace is a moment, not a truce');
});

test('a group met after the load has settled gets no grace, nor one far off when you loaded', () => {
  const late = rig({ loadedAgo: LOAD_WINDOW + 1000 });
  late.run(0.1);
  assert.equal(late.engaged.length, 1);
  const far = rig({ loadedAgo: 0, gap: 40 });
  far.run(0.1);
  assert.equal(far.pack.cool, 0);
  assert.equal(far.notes.length, 0);
});
