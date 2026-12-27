// The four guests at character creation: Rimuru, Frieren, Trap Trick and Rudeus each have a box on the Origin step,
// and each can be added to a save later from Settings (Game.enableRimuru / enableFrieren / enableTrapTrick / enableRudeus).
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const world = new World({});

function makeGame(cfg = {}) {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world;
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), packs: [], clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {}, nearestTalkable: () => null };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mihe', sex: 'f', race: 'human', cls: 'cleric', attrs: { str: 10, dex: 10, con: 12, int: 10, wis: 16, cha: 10 }, look: {}, origin: 'road', ...cfg });
  g.mode = 'explore';
  return g;
}
const has = (S) => ['rimuru', 'frieren', 'trap_trick', 'rudeus', 'hellsing'].filter((id) => S.npcs[id]);

test('every box ticked (as the creation screen sends it): all five guests', () => {
  const g = makeGame({ rimuru: true, frieren: true, traptrick: true, rudeus: true, hellsing: true });
  assert.deepEqual(has(g.S), ['rimuru', 'frieren', 'trap_trick', 'rudeus', 'hellsing']);
});

test('every box cleared: none of them, and loading the save brings nobody back', () => {
  const g = makeGame({ rimuru: false, frieren: false, traptrick: false, rudeus: false, hellsing: false });
  assert.deepEqual(has(g.S), []);
  assert.equal(g.S.noGreyrat, true);
  g.loadState(g.S);
  assert.equal(g.S.npcs.rudeus, undefined, 'an unticked Rudeus stays out of that world');
  assert.equal(g.S.npcs.hellsing, undefined, 'and so does Hellsing');
});

test('Rudeus cleared, then added from Settings: he joins and stays on loading', () => {
  const g = makeGame({ rudeus: false });
  assert.equal(g.S.npcs.rudeus, undefined);
  g.enableRudeus();
  const n = g.S.npcs.rudeus;
  assert.ok(n?.traveler);
  assert.equal(n.lvl, 48);
  assert.equal(g.S.noGreyrat, undefined);
  g.enableRudeus();
  assert.equal(g.S.npcs.rudeus, n, 'adding him twice does nothing more');
  g.loadState(g.S);
  assert.equal(g.S.npcs.rudeus, n);
});

test('a save from before his box (no flag) still has Rudeus, as before', () => {
  const g = makeGame();
  assert.ok(g.S.npcs.rudeus);
  delete g.S.npcs.rudeus;
  g.loadState(g.S);
  assert.ok(g.S.npcs.rudeus, 'an older world without the flag gets him on loading, as it always did');
});
