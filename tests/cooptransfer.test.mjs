import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const world = new World({});
function makeGame() {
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
  g.newGame({ name: 'Mihe', sex: 'f', race: 'human', cls: 'cleric', attrs: { str: 10, dex: 10, con: 12, int: 10, wis: 16, cha: 10 }, look: {}, origin: 'road' });
  g.mode = 'explore';
  return g;
}

const { Coop } = await import('../js/game/coop.js');
const CS = await import('../js/game/coopsync.js');

test('host preserves source slot, returns to a separate solo slot and can reopen with membership intact', async () => {
  const g = makeGame();
  const C = g.coop = new Coop(g);
  C.setName('Host');
  g.S.coin = 404;
  assert.ok(g.save('1'));
  assert.ok(g.hostSnapshot(await g.soloSnapshot('1'), 'Our world'));
  const W = g.S.coop;
  W.code = 'ABCDE';
  W.members.push({key:'friend',name:'Friend'});
  g.S.coin = 505;
  assert.ok(g.returnToSolo('2'));
  assert.ok(!g.S.coop);
  assert.equal((await g.soloSnapshot('1')).coin, 404);
  const solo = await g.soloSnapshot('2');
  assert.equal(solo.coin, 505);
  assert.ok(g.hostSnapshot(solo, 'Ignored'));
  assert.deepEqual(g.S.coop, W);
  g.S.coop.founder = 'friend';
  assert.equal(g.returnToSolo('1'), false);
});

test('first-time visitor keeps their build and possessions but takes the host world and time', async () => {
  const g = makeGame();
  const C = g.coop = new Coop(g);
  C.setName('Visitor');
  g.S.coin = 909;
  g.S.player.xp = 77;
  g.S.flags.personalTest = true;
  g.S.player.metFlowers = true;
  g.S.inv.push({id:'potion_minor',n:10});
  g.S.quests.push({id:'home'});
  assert.ok(g.save('3'));
  const guest = await g.soloSnapshot('3');
  const host = makeGame();
  host.S.flags.hostTest = true;
  const world = C.newWorld('Visit');
  C.started = () => {};
  g.coopNewCharacter({origin:'carne'}, {world,share:CS.whole(host.S,[]),time:99999}, guest);
  assert.equal(g.S.t,99999);
  assert.equal(g.S.player.xp,77);
  assert.equal(g.S.coin,909);
  assert.equal(g.S.flags.hostTest,true);
  assert.ok(!g.S.flags.personalTest && !g.S.player.metFlowers);
  assert.equal(g.S.quests.length,0);
  assert.deepEqual(g.S.inv,(await g.soloSnapshot('3')).inv);
  assert.equal((await g.soloSnapshot('3')).player.metFlowers,true);
});
