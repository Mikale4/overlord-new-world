// Stone for the player's own hands: bare rock quarried with a pickaxe, loose stones picked up from the grass
// (game.js lookAhead / canQuarry / gather). Not in towns, not from a building's walls, never inside the Tomb.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { B } = await import('../js/data/blocks.js');
const { PLACES } = await import('../js/world/geo.js');
const CH = await import('../js/rpg/character.js');
const { ITEMS } = await import('../js/data/items.js');

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 560, y: 30, z: 520 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { userData: {} } };
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), comp: new Map(), clear() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, groundY: () => null, nearestTalkable: () => null,
    makeEnt(kind, model, x, y, z, o = {}) { const e = { kind, model, body: { pos: { x, y, z } }, ...o }; this.list.push(e); return e; },
    remove(e) { const i = this.list.indexOf(e); if (i >= 0) this.list.splice(i, 1); } };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'road' });
  return g;
}
// a block of `b` set in front of you (you face -x), where you stand at (x+1, y, z) on what is under you
function setUp(g, x, z, b) {
  const W = g.world, y = W.surfaceY(x + 1, z);
  for (let dy = 0; dy < 3; dy++) { W.setBlock(x + 1, y + dy, z, 0); W.setBlock(x, y + dy, z, 0); }
  W.setBlock(x, y, z, b);
  const p = g.player.body.pos; p.x = x + 1.5; p.y = y; p.z = z + 0.5; g.player.yaw = -Math.PI / 2;
  return { x, y, z };
}
const stone = (g) => CH.invCount(g.S.inv, 'stone');

test('a pickaxe quarries bare rock for two stone, a quarter of an hour a block; without one you cannot', () => {
  const g = makeGame();
  let x = 560, z = 520; while (g.placeAt(x, z) || g.placeAt(x + 1, z) || g.buildingAt(x, z)) x += 7;
  CH.invRemove(g.S.inv, 'pickaxe', 9);
  const at = setUp(g, x, z, B.STONE);
  assert.notEqual(g.lookAhead()?.label, 'Quarry stone', 'no pickaxe, no quarrying');
  CH.invAdd(g.S.inv, 'pickaxe', 1);
  const t = g.lookAhead();
  assert.equal(t?.label, 'Quarry stone');
  const s0 = stone(g), t0 = g.S.t, m0 = g.S.player.skills.mining || 0;
  g.gather(t.gather);
  assert.ok(stone(g) - s0 >= 2, 'two stone at least: ' + (stone(g) - s0));
  assert.equal(Math.round((g.S.t - t0) / 60), 15);
  assert.equal(g.world.getBlock(at.x, at.y, at.z), 0, 'the rock is gone from the face');
  assert.ok((g.S.player.skills.mining || 0) > m0, 'it trains Mining');
  assert.match(ITEMS.pickaxe.desc, /stone/);
});

test('loose stones in the grass are picked up by hand, one at a time', () => {
  const g = makeGame();
  let x = 560, z = 540; while (g.placeAt(x, z) || g.placeAt(x + 1, z) || g.buildingAt(x, z)) x += 7;
  CH.invRemove(g.S.inv, 'pickaxe', 9);
  const at = setUp(g, x, z, B.ROCKS);
  const t = g.lookAhead();
  assert.equal(t?.label, 'Pick up loose stones');
  const s0 = stone(g), t0 = g.S.t;
  g.gather(t.gather);
  assert.equal(stone(g) - s0, 1);
  assert.equal(Math.round((g.S.t - t0) / 60), 2);
  assert.equal(g.world.getBlock(at.x, at.y, at.z), 0);
});

test('no quarrying in a town, from a building, or inside the Tomb', () => {
  const g = makeGame();
  CH.invAdd(g.S.inv, 'pickaxe', 1);
  const c = PLACES.carne;
  assert.equal(g.canQuarry(c.x, c.z), false, 'Carne is a village');
  setUp(g, c.x, c.z, B.STONE);
  assert.notEqual(g.lookAhead()?.label, 'Quarry stone');
  const [id, bd] = Object.entries(g.world.plan.buildings)[0];
  assert.equal(g.canQuarry(Math.round((bd.bbox[0] + bd.bbox[3]) / 2), Math.round((bd.bbox[2] + bd.bbox[5]) / 2)), false, 'not from ' + id);
  let x = 560, z = 520; while (g.placeAt(x, z) || g.buildingAt(x, z)) x += 7;
  assert.equal(g.canQuarry(x, z), true);
  g.tomb = {}; assert.equal(g.canQuarry(x, z), false, 'nothing is taken from the Tomb'); g.tomb = null;
});
