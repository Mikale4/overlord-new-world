// Paying a fine (game/dialogue.js fineOpt): a guard takes what you owe their town whether they are arresting you,
// squaring up to you because you are a monster, or just being talked to. Paying clears the bounty; it does not make a
// monster welcome, so the guard's other choices stay.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { buildDialogue } = await import('../js/game/dialogue.js');

function makeGame(o = {}) {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: false } };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false }, { get: (ob, k) => (k in ob ? ob[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {} };
  g.scenes = { start: () => false, active: null, clearActors() {}, yielded: (_, f) => f() };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Test', sex: 'f', race: o.race || 'human', cls: 'cleric', attrs: { str: 8, dex: 12, con: 13, int: 8, wis: 17, cha: 10 }, look: {}, origin: 'road' });
  g.autosave = () => {};
  g.exposed = () => (o.exposed ?? 0);
  g.placeAt = () => 'erantel';
  g.S.bounty.erantel = o.bounty ?? 800;
  g.S.coin = o.coin ?? 4258;
  return g;
}
const guardOf = (g) => Object.values(g.S.npcs).find((n) => n.role === 'guard' && n.place === 'erantel' && n.alive);
const labels = (node) => node.opts.map((o) => o.label);
const fineOf = (node) => node.opts.find((o) => /^Pay your fine/.test(o.label));

test('a guard squaring up to a ghost takes the fine, and still stands in the way', () => {
  const g = makeGame({ race: 'ghost', exposed: 1 });
  const n = guardOf(g);
  assert.ok(n, 'E-Rantel has guards');
  const node = buildDialogue(g, 'monster_challenge', { npc: n, ent: null, place: 'erantel' });
  const pay = fineOf(node);
  assert.ok(pay, `the fine is offered: ${JSON.stringify(labels(node))}`);
  assert.equal(pay.label, 'Pay your fine (8g)');
  assert.equal(pay.off, false);
  const after = pay.fn();
  assert.equal(g.S.bounty.erantel, 0, 'the bounty is cleared');
  assert.equal(g.S.coin, 4258 - 800, 'and the coin taken');
  assert.match(after.text, /doesn't make you welcome/);
  assert.ok(!fineOf(after), 'nothing more to pay');
  assert.ok(labels(after).includes('Fight') && labels(after).includes('Walk away'), 'the rest of the choices stay');
});

test('without the coin the fine is shown but closed; nobody but the watch takes it', () => {
  const g = makeGame({ race: 'ghost', exposed: 1, coin: 100 });
  const node = buildDialogue(g, 'monster_challenge', { npc: guardOf(g), ent: null, place: 'erantel' });
  assert.equal(fineOf(node).off, true);
  const farmer = Object.values(g.S.npcs).find((n) => !['guard', 'captain', 'undead_guard'].includes(n.role) && n.alive && n.place === 'erantel');
  const f = buildDialogue(g, 'monster_challenge', { npc: farmer, ent: null, place: 'erantel' });
  assert.ok(!fineOf(f), `${farmer.role} does not collect fines`);
});

test('guards arresting a monster take the fine too, and the spears stay up', () => {
  const g = makeGame({ race: 'ghost', exposed: 1 });
  const n = guardOf(g);
  const node = buildDialogue(g, 'guard_confront', { guards: [{ npcId: n.id }], monster: true, place: 'erantel' });
  const after = fineOf(node).fn();
  assert.equal(g.S.bounty.erantel, 0);
  assert.match(after.text, /fine paid.*still a ghost/s);
  assert.ok(!fineOf(after));
  assert.ok(labels(after).includes('Fight'));
});

test('anyone can walk up to a guard and settle what they owe', () => {
  const g = makeGame();
  const n = guardOf(g);
  const node = buildDialogue(g, 'npc', { npc: n, ent: null });
  const after = fineOf(node).fn();
  assert.equal(g.S.bounty.erantel, 0);
  assert.match(after.text, /Paid in full/);
  assert.ok(!fineOf(buildDialogue(g, 'npc', { npc: n, ent: null })), 'and once paid it is gone from the menu');
});
