// The five tribes of the Great Lake: four more villages on stilts beside Green Claw, each with its chief and its people,
// and what the battle with Cocytus does to the chiefs.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { PLACES, regionName } = await import('../js/world/geo.js');
const { B } = await import('../js/data/blocks.js');
const { buildRoster, resolveAnchor, scheduleFor } = await import('../js/sim/npcs.js');
const { DAY, HOUR } = await import('../js/sim/time.js');
const { outcome } = await import('../js/sim/director.js');

const TRIBES = { smallfang: 'sukyu', razortail: 'kyuku', redeye: 'crusch', dragontusk: 'zenberu' };

test('each tribe has a village on the lake, with a causeway to its shore, and its own name on the map', () => {
  const W = new World({});
  for (const id of Object.keys(TRIBES)) {
    const P = PLACES[id], M = W.plan.meta[id];
    assert.ok(M?.huts?.length >= 4, `${id} has huts`);
    assert.equal(regionName(P.x, P.z), P.name);
    assert.ok(W.isWater(P.x, 20, P.z) || W.isWater(P.x + 5, 20, P.z + 5), `${id} stands over water`);
    assert.equal(W.getBlock(M.center.x - 1, M.center.y - 1, M.center.z - 1), B.PLANKS, `${id} has a deck`);
    assert.ok(!W.isWater(M.shore.x, M.shore.y, M.shore.z) && W.isSolid(M.shore.x, M.shore.y - 1, M.shore.z), `${id}'s causeway ends on dry land`);
  }
  // what marks each out
  const near = (id, b, r = 16) => { const P = PLACES[id]; for (let x = P.x - r; x <= P.x + r; x++) for (let z = P.z - r; z <= P.z + r; z++) for (let y = 22; y < 32; y++) if (W.getBlock(x, y, z) === b) return true; return false; };
  assert.ok(near('redeye', B.ALTAR), 'Red Eye\'s shrine');
  assert.ok(near('razortail', B.BONE), 'Razor Tail\'s totem');
  assert.ok(near('dragontusk', B.BONE, 17), 'Dragon Tusk\'s palisade');
});

test('the chiefs and their people live in their own villages, and sleep in their own huts', () => {
  const W = new World({}), npcs = buildRoster(W.plan);
  const chiefs = { sukyu: 'Sukyu Juju', kyuku: 'Kyuku Zuzu', crusch: 'Crusch Lulu', zenberu: 'Zenberu Gugu' };
  for (const [place, id] of Object.entries(TRIBES)) {
    const n = npcs[id];
    assert.equal(n.name, chiefs[id]); assert.equal(n.place, place); assert.equal(n.race, 'lizardman'); assert.ok(n.canon);
    const s = scheduleFor(n, 2, 1);
    assert.equal(s.anchor, 'hut');
    const h = resolveAnchor(W.plan, n, 'hut'), hut = W.plan.meta[place].huts[n.hut];
    assert.deepEqual([h.x, h.z], [hut.x, hut.z], `${id} sleeps in the chief's hut`);
    const folk = Object.values(npcs).filter((x) => x.place === place && x.id !== id);
    assert.ok(folk.length >= 3 && folk.every((x) => x.race === 'lizardman' && x.late), `${place} has its own people`);
  }
  assert.equal(npcs.crusch.sex, 'f');
  assert.equal(npcs.crusch.look.eyes, 0xd02020);
  // nobody of the older roster changes name (the tribes have their own seed)
  assert.equal(npcs.lizard_0.name, 'Kesh');
});

test('Cocytus at the lake: the Small Fang\'s chief dies with Shasryu; Zenberu is raised again', () => {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Test', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road' });
  g.player.body.pos.x = 1000; g.player.body.pos.z = 20;
  g.advanceTime(37 * DAY - g.S.t);
  assert.equal(outcome(g.S, 'lizard_second'), 'story');
  assert.equal(g.S.npcs.sukyu.alive, false);
  assert.equal(g.S.npcs.zenberu.alive, true);
  assert.equal(g.S.npcs.crusch.alive, true);
  assert.ok(g.S.chronicle.some((c) => /Sukyu Juju of the Small Fang/.test(c.text) && /Zenberu Gugu is raised/.test(c.text)));
  void HOUR;
});
