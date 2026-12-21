// (owner's rule) The Tomb's loyal subjects (rpg/wards.js): killed by a player out in the world, the Sorcerer King
// raises them again in a day or two, and the Tomb comes after whoever did it (game/game.js wardKilled).
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const NZ = await import('../js/rpg/nazarick.js');
const { loyal } = await import('../js/rpg/wards.js');
const { HOUR } = await import('../js/sim/time.js');

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: false } };
  g.ui = new Proxy({ toast() {}, modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {} };
  g.scenes = { start: () => false, active: null, clearActors() {}, yielded: (_, f) => f(), nazarickHunt() { g.hunted = (g.hunted || 0) + 1; }, nazarickRevenge() { g.revenge = (g.revenge || 0) + 1; }, nazarickSummons() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Test', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road' });
  g.autosave = () => {};
  return g;
}
const kill = (g, id) => { g.npcDie(id, 'Killed by Test'); return g.wardKilled(id); };
const raiseAll = (g) => { g.S.t += 50 * HOUR; g.nazarickPeriodic(); };

test('Enri Emmot: under his protection from the first day; the Tomb comes, and she is raised', () => {
  const g = makeGame(), S = g.S;
  assert.ok(loyal(S, 'nemu') && loyal(S, 'lizzie'), 'Nemu and Lizzie Bareare too, from the first day');
  assert.equal(kill(g, 'enri'), true);
  const N = NZ.naz(S);
  assert.deepEqual([N.stance, N.heat, N.huntDue], ['enemy', 100, true], 'its shadows come for you at once');
  assert.ok(N.wards.enri.back - S.t >= 24 * HOUR && N.wards.enri.back - S.t <= 48 * HOUR);
  raiseAll(g);
  assert.ok(g.hunted, 'and the Tomb\'s shadows come');
  assert.ok(S.npcs.enri.alive && !N.wards.enri);
  assert.ok(S.chronicle.some((c) => /raises Enri Emmot from the dead/.test(c.text)));
});

test('Hamsuke: the Sorcerer King\'s once Momon has tamed her, not if you got to her first', () => {
  const g = makeGame(), S = g.S;
  g.setFlag('hamsuke.gone', 1);
  g.uniqueKilled('hamsuke');
  assert.ok(S.flags['hamsuke.dead'] && NZ.naz(S).wards.hamsuke && NZ.naz(S).stance === 'enemy');
  raiseAll(g);
  assert.ok(!S.flags['hamsuke.dead'] && S.chronicle.some((c) => /raises Hamsuke/.test(c.text)));
  // beaten by you before Momon came: just the Wise King of the Forest, slain
  const h = makeGame();
  h.uniqueKilled('hamsuke');
  assert.ok(h.S.flags['hamsuke.dead'] && !NZ.naz(h.S).wards?.hamsuke);
});

test('the Tomb\'s own out in the world, the lake under Cocytus, and the rest of the world', () => {
  const g = makeGame(), S = g.S;
  // Lupusregina at Carne: one of the Tomb's, raised like any of them, with its revenge planned
  if (S.npcs.lupusregina) {
    assert.equal(kill(g, 'lupusregina'), true);
    assert.ok(NZ.naz(S).fallen.lupusregina && NZ.naz(S).revenge);
    S.t = NZ.naz(S).fallen.lupusregina.back + 1; g.nazarickPeriodic();
    assert.ok(S.npcs.lupusregina.alive);
  }
  // the lizardmen are Cocytus's once he has the lake
  assert.equal(loyal(S, 'zaryusu'), false);
  S.arcsDone.lizard_second = 1;
  assert.ok(loyal(S, 'zaryusu') && loyal(S, 'crusch'));
  // Princess Renner, Demiurge's ally from the Night of the Demons
  assert.equal(loyal(S, 'renner'), false);
  S.arcsDone.capital_riot = 1;
  assert.ok(loyal(S, 'renner'));
  // an ordinary villager is nobody's but their own
  const someone = Object.values(S.npcs).find((n) => n.place === 'erantel' && n.role === 'villager');
  assert.ok(someone && !loyal(S, someone.id));
  // Nfirea from the morning Momon takes his job
  assert.equal(loyal(S, 'nfirea'), false);
  S.arcsDone.herb_trip = 1;
  assert.ok(loyal(S, 'nfirea'));
});
