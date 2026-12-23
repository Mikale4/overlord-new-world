// Remove and Remove all (game.js stripGear): everything a character wears goes into your pack, for one character
// (the Inventory tab's Remove), the whole party (its Remove all) and the guild's or the lair's members (their tabs'
// Remove all). A cursed piece that breaks when taken off is left on.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), key: (i) => [...store.keys()][i] ?? null, get length() { return store.size; } };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const CH = await import('../js/rpg/character.js');

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.ui = new Proxy({ toast() {}, modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  let rebuilt = 0;
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {}, rebuildModels() { rebuilt++; } };
  g.rebuilt = () => rebuilt;
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Test', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road' });
  g.mode = 'explore';
  return g;
}
const count = (inv, id) => inv.filter((e) => e.id === id).reduce((n, e) => n + (e.n || 1), 0);
const worn = (c) => CH.SLOTS.filter((s) => c.equip[s]);
function companion(g, id, name, gear) {
  const c = CH.newCharacter({ name, race: 'human', cls: 'fighter', sex: 'm', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 } });
  c.id = id;
  for (const s of CH.SLOTS) c.equip[s] = null;
  Object.assign(c.equip, gear);
  g.S.companions[id] = c;
  return c;
}

test('Remove takes off everything one character wears and puts it in the pack', () => {
  const g = makeGame(), S = g.S, P = S.player;
  for (const s of CH.SLOTS) P.equip[s] = null;
  Object.assign(P.equip, { main: 'dagger_steel', head: 'iron_helm', hands: 'gauntlets' });
  const before = { d: count(S.inv, 'dagger_steel'), h: count(S.inv, 'iron_helm'), g: count(S.inv, 'gauntlets') };
  assert.equal(g.gearWorn([P]), 3);
  assert.deepEqual(g.stripGear([P]), { n: 3, kept: 0 });
  assert.deepEqual(worn(P), []);
  assert.equal(count(S.inv, 'dagger_steel'), before.d + 1);
  assert.equal(count(S.inv, 'iron_helm'), before.h + 1);
  assert.equal(count(S.inv, 'gauntlets'), before.g + 1);
  assert.equal(g.gearWorn([P]), 0);
  assert.deepEqual(g.stripGear([P]), { n: 0, kept: 0 });
});

test('a cursed piece that breaks when taken off is left on', () => {
  const g = makeGame(), S = g.S, P = S.player;
  for (const s of CH.SLOTS) P.equip[s] = null;
  Object.assign(P.equip, { main: 'dagger_steel', head: 'crown_wisdom' });
  assert.equal(g.gearWorn([P]), 1, 'the crown is not counted');
  assert.deepEqual(g.stripGear([P]), { n: 1, kept: 1 });
  assert.equal(P.equip.head, 'crown_wisdom');
  assert.equal(count(S.inv, 'crown_wisdom'), 0);
});

test('Remove all takes off the whole party\'s gear, those waiting somewhere too, and the guild\'s and the lair\'s', () => {
  const g = makeGame(), S = g.S, P = S.player;
  for (const s of CH.SLOTS) P.equip[s] = null;
  P.equip.main = 'dagger_iron';
  const a = companion(g, 'pal_a', 'Ana', { main: 'dagger_steel', head: 'leather_cap' });
  const b = companion(g, 'pal_b', 'Bo', { hands: 'leather_gloves' });
  b.waitAt = { place: 'erantel' };
  S.party = ['pal_a', 'pal_b'];
  const party = g.autoMembers('party');
  assert.equal(party.length, 3);
  assert.equal(g.gearWorn(party), 4);
  const r0 = g.rebuilt();
  assert.deepEqual(g.stripGear(party), { n: 4, kept: 0 });
  assert.equal(g.rebuilt() - r0, 1, 'the models are rebuilt once, not once a character');
  for (const c of [P, a, b]) assert.deepEqual(worn(c), []);

  // the guild's members (the Guild tab passes S.guild.members' characters) and the lair's
  const m1 = companion(g, 'gm_1', 'Cid', { main: 'dagger_crude', feet: null });
  const m2 = companion(g, 'gm_2', 'Dee', { head: 'greathelm' });
  const n0 = count(S.inv, 'greathelm');
  assert.deepEqual(g.stripGear([m1, m2, undefined]), { n: 2, kept: 0 });
  assert.equal(count(S.inv, 'greathelm'), n0 + 1);
  assert.deepEqual(worn(m1), []);
  assert.deepEqual(worn(m2), []);
});
