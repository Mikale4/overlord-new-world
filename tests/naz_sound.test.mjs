// Lupusregina's orders to sound out a place (rpg/nazarick.js soundOrder; game.js nazSoundTalk): talking with its
// people there, each one once, in place of standing in it for three hours. Old orders to watch a place become them.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), get length() { return store.size; }, key: (i) => [...store.keys()][i] ?? null };
const NZ = await import('../js/rpg/nazarick.js');
const Q = await import('../js/sim/quests.js');
const { Game } = await import('../js/game/game.js');
const { PLACES } = await import('../js/world/geo.js');

function game(at) {
  const g = Object.create(Game.prototype), notes = [];
  g.S = { t: 0, quests: [], npcs: {}, companions: {}, flags: {} };
  g.player = { body: { pos: { x: at.x, y: 30, z: at.z } } };
  g.ui = { toast: (t) => notes.push(t) };
  g.journal = (t) => notes.push(t);
  return { g, notes };
}
const order = (place) => ({ naz: 'servant', giver: 'lupusregina', state: 'active', posted: 0, deadline: 7 * 86400, progress: 0, ...NZ.soundOrder({}, place, 0, 0) });

test('talking with three different people in the place sounds it out; the same one twice counts once', () => {
  const { g, notes } = game(PLACES.hollin);
  const q = order('hollin'); g.S.quests.push(q);
  for (const id of ['h1', 'h2', 'h3']) g.S.npcs[id] = { id, name: id.toUpperCase(), alive: true, place: 'hollin' };
  g.nazSoundTalk(g.S.npcs.h1); g.nazSoundTalk(g.S.npcs.h1);
  assert.equal(q.progress, 1);
  g.nazSoundTalk(g.S.npcs.h2); g.nazSoundTalk(g.S.npcs.h3);
  assert.equal(q.progress, 3);
  assert.ok(Q.questReady(q, { count: () => 0 }));
  assert.match(notes.at(-1), /sounded out Hollin Hamlet: H1, H2, H3\. Report to Lupusregina/);
});

test('only there, and not with the Tomb\'s own or your own companions', () => {
  const { g } = game(PLACES.carne);
  const q = order('erantel'); g.S.quests.push(q);
  g.S.npcs.a = { id: 'a', name: 'A', alive: true };
  g.nazSoundTalk(g.S.npcs.a);
  assert.equal(q.progress, 0, 'talked with in Carne, not E-Rantel');
  g.player.body.pos = { x: PLACES.erantel.x, y: 30, z: PLACES.erantel.z };
  g.S.npcs.momon = { id: 'momon', name: 'Momon', alive: true };
  g.S.npcs.brain = { id: 'brain', name: 'Brain', alive: true }; g.S.companions.brain = {};
  g.nazSoundTalk(g.S.npcs.momon); g.nazSoundTalk(g.S.npcs.brain);
  assert.equal(q.progress, 0);
  g.nazSoundTalk(g.S.npcs.a);
  assert.equal(q.progress, 1);
});

test('the waystation, where few stay, asks for two; an old order to watch a place becomes one to sound it out', () => {
  assert.equal(order('waystation').target.n, 2);
  const S = { quests: [
    { naz: 'servant', kind: 'watch', state: 'active', posted: 86400, progress: 2, title: 'Watch the Katze Plains', target: { place: 'katze', n: 3 } },
    { naz: 'servant', kind: 'watch', state: 'active', posted: 86400, progress: 1, title: 'Watch Hollin Hamlet', target: { place: 'hollin', n: 3 } },
  ], nazarick: {} };
  NZ.soundOrders(S);
  assert.deepEqual(S.quests.map((q) => [q.kind, q.target.place, q.progress]), [['sound', 'erantel', 0], ['sound', 'hollin', 0]]);
  assert.match(S.quests[1].title, /^Sound out Hollin Hamlet$/);
});
