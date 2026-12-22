// Characters made in online worlds can be brought into another world (Online, Join: "Bring a character") and can
// found a new world (Online, New world: "Play as"): Game.onlineChars / onlineSnapshot, coopNewWorld with a visitor.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const CH = await import('../js/rpg/character.js');
const { record, whoOf } = await import('../js/game/coopkeep.js');
const world = new World({});
const KEY = 'a:me';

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
// one online world on this device ("Alpha"), with Mihe as this device's character and Aisha kept by the world
function setup() {
  const g = makeGame();
  for (let i = 0; i < 6; i++) CH.addClassLevel(g.S.player, 'cleric', true);
  g.S.coin = 4321;
  CH.invAdd(g.S.inv, 'potion_minor', 7);
  g.S.coop = { id: 'w1', name: 'Alpha', founder: KEY, persistent: false, members: [{ key: KEY, name: 'Me' }], code: 'ABCDE' };
  const alpha = JSON.parse(JSON.stringify(g.S));
  const aisha = JSON.parse(JSON.stringify(g.S));
  aisha.created = alpha.created + 99; aisha.player.name = 'Aisha'; aisha.coin = 12;
  const rec = record(JSON.stringify(aisha));
  alpha.coopKept = { [KEY]: rec };
  const saves = { w1: alpha };
  g.coop = { me: () => ({ key: KEY, name: 'Me' }), worlds: () => [{ id: 'w1', name: 'Alpha', meta: {} }], savedWorld: (id) => saves[id] && JSON.parse(JSON.stringify(saves[id])), openHost: async () => true };
  return { g, saves, alpha, aisha };
}

test('your characters in online worlds on this device are listed: this device\'s own and the ones the world keeps', () => {
  const { g, alpha, aisha } = setup();
  const list = g.onlineChars();
  assert.deepEqual(list.map((c) => [c.world, c.name]), [['Alpha', 'Mihe'], ['Alpha', 'Aisha']]);
  assert.equal(list[0].who, whoOf(alpha));
  assert.equal(list[1].who, whoOf(aisha));
  assert.equal(list[0].lvl, CH.totalLevel(alpha.player));
});

test('a copy of either can be taken out, with its gear and bag; a dead one cannot', () => {
  const { g, saves, alpha, aisha } = setup();
  const m = g.onlineSnapshot('w1', whoOf(alpha));
  assert.equal(m.player.name, 'Mihe');
  assert.equal(m.coin, 4321);
  assert.ok(m.inv.some((x) => x.id === 'potion_minor' && x.n >= 7));
  const a = g.onlineSnapshot('w1', whoOf(aisha));
  assert.equal(a.player.name, 'Aisha');
  assert.equal(a.coin, 12);
  m.player.name = 'changed';
  assert.equal(saves.w1.player.name, 'Mihe', 'the world it came from is untouched');
  saves.w1.dead = true;
  assert.deepEqual(g.onlineChars().map((c) => c.name), ['Aisha']);
  assert.throws(() => g.onlineSnapshot('w1', whoOf(alpha)), /living/);
});

test('an online character founds a new world: its levels, gear and bag come along, and the guests chosen there', async () => {
  const { g, saves, alpha } = setup();
  const v = g.onlineSnapshot('w1', whoOf(alpha));
  const W = { id: 'w2', name: 'Beta', made: Date.now(), founder: KEY, members: [{ key: KEY, name: 'Me' }] };
  await g.coopNewWorld({ origin: 'carne', rimuru: false, frieren: false, traptrick: false, rudeus: true }, W, v);
  const S = g.S;
  assert.equal(S.coop.id, 'w2');
  assert.equal(S.coop.founder, KEY);
  assert.equal(S.player.name, 'Mihe');
  assert.deepEqual(S.player.classes, alpha.player.classes);
  assert.equal(S.coin, 4321);
  assert.ok(S.inv.some((x) => x.id === 'potion_minor' && x.n >= 7));
  assert.ok(S.npcs.rudeus && !S.npcs.rimuru && !S.npcs.frieren && !S.npcs.trap_trick);
  assert.equal(S.coopKept, undefined, 'none of the old world comes along');
  assert.equal(saves.w1.coop.id, 'w1');
  assert.ok(S.journal.some((j) => /You arrive in Beta/.test(j.text || j)));
});

test('a new world made without bringing anyone is a fresh character, as before', async () => {
  const { g } = setup();
  const W = { id: 'w3', name: 'Gamma', made: Date.now(), founder: KEY, members: [{ key: KEY, name: 'Me' }] };
  await g.coopNewWorld({ name: 'Nova', sex: 'm', race: 'elf', cls: 'ranger', attrs: { str: 10, dex: 16, con: 10, int: 10, wis: 12, cha: 10 }, look: {}, origin: 'carne' }, W);
  assert.equal(g.S.player.name, 'Nova');
  assert.equal(CH.totalLevel(g.S.player), 1);
});
