// The Fall in the game (Game.fallCheck, offerFall, doFall): an angel whose karma sinks to −150 is asked once, never
// falls unasked, is asked again only after rising above it and sinking again; falling changes its race and look.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const CH = await import('../js/rpg/character.js');

function makeGame(asked) {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false, choice: (text, opts) => asked.push({ text, opts }) }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Seraphine', sex: 'f', race: 'angel', cls: 'cleric', attrs: { str: 10, dex: 12, con: 12, int: 10, wis: 14, cha: 14 }, look: { wings: 0xf4f4ff }, origin: 'road' });
  g.mode = 'explore';
  return g;
}

test('an angel at −150 karma is asked once; holding on keeps it an angel; it is asked again only after rising and sinking', () => {
  const asked = [], g = makeGame(asked), P = g.S.player;
  g.fallCheck();
  assert.equal(asked.length, 0, 'not at karma 0');
  P.karma = -160;
  g.fallCheck();
  assert.equal(asked.length, 1);
  assert.match(asked[0].text, /fall/);
  asked[0].opts.find((o) => /Hold on/.test(o.label)).fn();
  assert.equal(P.race, 'angel', 'it never falls unasked');
  g.fallCheck(); g.fallCheck();
  assert.equal(asked.length, 1, 'not asked every hour');
  P.karma = -100; g.fallCheck();
  P.karma = -150; g.fallCheck();
  assert.equal(asked.length, 2, 'asked again after rising and sinking');
  asked[1].opts.find((o) => o.label === 'Fall').fn();
  assert.equal(P.race, 'fallen_angel');
  assert.equal(P.look.wings, undefined, 'an angel\'s white wings are not a fallen one\'s: drawn black');
  assert.ok(CH.knownAbilities(P).includes('uq_fallen_angel'));
  g.fallCheck();
  assert.equal(asked.length, 2, 'a fallen angel is not asked');
});
