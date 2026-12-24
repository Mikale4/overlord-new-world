// Under the class tree a mentor teaches the Priest class, so the temple no longer takes a gift for it: asked, Father
// Anselm names her, and she is marked on the map (game/dialogue.js ordainMenu, game/mentortalk.js askFor).
process.env.OVERHAUL = '1';
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { buildDialogue } = await import('../js/game/dialogue.js');
const MV = await import('../js/sim/monsterview.js');
const CAR = await import('../js/rpg/careers.js');
const CH = await import('../js/rpg/character.js');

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
  g.newGame({ name: 'Test', sex: 'f', race: o.race || 'human', attrs: { str: 8, dex: 12, con: 13, int: 8, wis: 17, cha: 10 }, look: {}, origin: 'road' });
  g.autosave = () => {};
  g.exposed = () => (o.exposed ?? 0);
  if (o.standing != null) g.standing = () => o.standing;
  return g;
}

const ask = (g) => { const n = g.S.npcs.priest_er, o = buildDialogue(g, 'npc', { npc: n, ent: null }).opts.find((x) => /priest of the Four|my vows/.test(x.label)); return o?.fn(); };

test('a cleric asks how to become a priest: a name and a mark on the map, and no gift taken', () => {
  const g = makeGame(), S = g.S, P = S.player;
  assert.equal(ask(g), undefined, 'only a cleric asks');
  P.classes.jb_cleric = 5; S.coin = 5000; S.factions.temple = 50; P.karma = 100;
  const a = ask(g);
  assert.match(a.text, /High Priestess Senn/);
  assert.equal(a.opts.length, 1, 'nothing to pay for');
  assert.equal(S.coin, 5000);
  assert.ok(S.mentors.ja_priest.heard != null);
  assert.match(ask(g).text, /You know the name already/);
  // vows taken before the tree came
  S.flags.temple_ordained = true;
  assert.match(ask(g).text, /You took the vows/);
  // and once she has taught you
  P.classes.ja_priest = 1;
  assert.match(ask(g).text, /the right person/);
  delete P.classes.ja_priest;
  S.npcs.m_ja_priest = { id: 'm_ja_priest', alive: false };
  assert.match(ask(g).text, /nobody now/);
});
