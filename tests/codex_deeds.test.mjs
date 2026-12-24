// No class is earned twice (rpg/character.js creditClassDeeds, unmakeLevels; game/game.js joinStory): a story recruit
// joins with the deeds the classes they came with asked for, and the Codex of Unmaking keeps the deeds of the classes
// it unwrites, so they can be chosen again. Level, attributes and the rest are asked again.
import './old_classes.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const CH = await import('../js/rpg/character.js');

const world = new World({});
function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world;
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mihe', sex: 'f', race: 'human', cls: 'cleric', attrs: { str: 10, dex: 10, con: 12, int: 10, wis: 16, cha: 10 }, look: {}, origin: 'road' });
  g.S.guild = { name: 'T', base: 'er_forsale_a', founded: 0, members: [], npcBudgetUsed: 0 };
  g.mode = 'explore';
  return g;
}
// choose the levels again in this order, each only if the class is open to them then (as the level-up screen allows)
function choose(c, order) {
  for (const id of order) {
    const st = CH.classStatus(c, id);
    assert.ok(st.ok, `${c.name}: ${id} ${st.cur + 1} open (${st.reqs.filter((r) => !r.ok).map((r) => r.text).join(', ')})`);
    assert.ok(CH.addClassLevel(c, id));
  }
}
const times = (id, n) => Array(n).fill(id);

test('Brain and Clementine join with the deeds of the classes they came with, and nothing past them', () => {
  const g = makeGame();
  g.joinStory('brain', true); g.joinStory('clementine', true);
  const B = g.S.companions.brain, C = g.S.companions.clementine;
  assert.equal(B.deeds.crits_sword, 40, 'Sword Master: forty critical hits with a sword');
  assert.equal(C.deeds.sneak_kills, 8, 'Assassin: eight sneak kills');
  assert.ok(!B.deeds.boss_kills, 'Sword Saint is still his to earn');
  assert.ok(!CH.classStatus(B, 'sword_saint').ok);
});

test('Brain unmade, from a save from before (no deeds): he can take his own classes back, and Samurai to Issen', () => {
  const g = makeGame();
  g.joinStory('brain', true);
  const B = g.S.companions.brain;
  B.deeds = { crits_sword: 3 }; // joined before this was fixed: only what he did with you
  g.S.inv.push({ id: 'codex_unmaking', n: 1 });
  assert.equal(g.unmake(B), null);
  assert.equal(CH.totalLevel(B), 0);
  assert.equal(B.pendingLevels, 30);
  assert.equal(B.deeds.crits_sword, 40, 'the Codex kept what Sword Master asked of him');
  // Sword Master is not open at once: Fighter 8, level 15 and Dexterity 14 come first, as for anyone
  const st = CH.classStatus(B, 'swordmaster');
  assert.ok(!st.ok && st.reqs.find((r) => r.text === 'Land 40 critical hits with swords').ok);
  assert.equal(CH.effAttrs(B).dex, 10);
  choose(B, [...times('fighter', 8), ...times('samurai', 12), ...times('swordmaster', 10)]);
  assert.deepEqual({ ...B.classes }, { fighter: 8, samurai: 12, swordmaster: 10 });
  assert.equal(B.pendingLevels, 0);
  assert.ok(CH.knownAbilities(B).includes('issen') && CH.knownAbilities(B).includes('sixfold_slash'));
});

test('a higher count is kept, and the Codex read to Clementine lets her take Assassin back', () => {
  const g = makeGame();
  g.joinStory('clementine', true);
  const C = g.S.companions.clementine;
  C.deeds.sneak_kills = 23;
  CH.creditClassDeeds(C);
  assert.equal(C.deeds.sneak_kills, 23);
  CH.unmakeLevels(C);
  choose(C, [...times('thief', 10), ...times('fighter', 10), ...times('assassin', 10)]);
  assert.equal(CH.totalLevel(C), 30);
});
