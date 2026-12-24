// Getting MP back: the casters' first passives and two accessories give a share of maximum MP at the start of each
// of your turns in battle (character.derived mpRegen, combat.startTurn), and everyone gets 15% of their maximum MP
// back when a battle ends (game.endBattle, MP_AFTER_BATTLE). Out of battle MP still comes back by the hour.
import './old_classes.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
globalThis.document ||= {}; globalThis.window ||= { addEventListener() {} };

const { Game, DEFAULT_SETTINGS, MP_AFTER_BATTLE } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const CH = await import('../js/rpg/character.js');
const { ITEMS } = await import('../js/data/items.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { CLASSES } = await import('../js/data/classes.js');
const TRE = await import('../js/data/treasure.js');
const { gearSources } = await import('../js/ui/ui.js');
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');

const grid = (w = 9, h = 7) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const caster = (cls, equip = {}) => { const c = CH.newCharacter({ fixedKit: true, name: 'x', race: 'human', cls, attrs: { int: 16, wis: 16 } }); Object.assign(c.equip, equip); return c; };
const fight = (u) => new Battle({ grid: grid(), seed: 1, allies: [u], enemies: [unitFromMonster('goblin', 'enemy', { lvl: 1 })], inv: [] });

test('the casters\' first passives give back 2% of maximum MP each turn, and say so', () => {
  for (const [cls, id] of [['mage', 'arcane_well'], ['cleric', 'devotion'], ['druid', 'natures_bond'], ['shaman', 'spirit_ward']]) {
    assert.ok(CLASSES[cls].grants[1].includes(id), `${cls} starts with ${id}`);
    assert.equal(ABILITIES[id].mods.mpRegen, 0.02, id);
    assert.match(ABILITIES[id].desc, /2% of your maximum MP/, id);
    assert.equal(CH.derived(caster(cls)).mpRegen, 0.02, cls);
  }
  assert.equal(CH.derived(caster('fighter')).mpRegen, 0, 'a fighter has none');
  assert.ok(CH.SHEET_STATS.some(([k, label]) => k === 'mpRegen' && label === 'MP regeneration'), 'on the character sheet');
});

test('a Wellspring Ring and a Moonwell Amulet add to it, and both can be had', () => {
  assert.equal(CH.derived(caster('mage', { acc1: 'wellspring_ring' })).mpRegen, 0.05);
  const both = CH.derived(caster('mage', { acc1: 'wellspring_ring', acc2: 'moonwell_amulet' }));
  assert.ok(Math.abs(both.mpRegen - 0.08) < 1e-9);
  assert.ok(both.maxMp > CH.derived(caster('mage', { acc1: 'wellspring_ring' })).maxMp, 'the amulet also deepens the well');
  const rows = (id) => Object.fromEntries(CH.itemStats(ITEMS[id]).map((r) => [r.label, r.value]));
  assert.equal(rows('wellspring_ring')['MP regeneration'], '3% MP per turn');
  assert.equal(rows('moonwell_amulet')['MP regeneration'], '3% MP per turn');
  for (const id of ['wellspring_ring', 'moonwell_amulet']) assert.ok(gearSources(id).length > 0, `${id} comes from somewhere`);
  assert.ok(TRE.SHOP_RANKS.magic.some(([, ids]) => ids.includes('wellspring_ring')), 'the magic shop sells the ring');
  assert.ok(TRE.SHOP_RANKS.magic.some(([, ids]) => ids.includes('moonwell_amulet')), 'and the amulet, to higher ranks');
});

test('in battle the MP comes back at the start of each turn, never past the maximum', () => {
  const u = unitFromChar(caster('mage', { acc1: 'wellspring_ring' }), 'ally'), b = fight(u);
  u.mp = 0;
  b.startTurn(u);
  assert.equal(u.mp, Math.max(1, Math.round(u.maxMp * 0.05)));
  u.mp = u.maxMp - 1;
  b.startTurn(u);
  assert.equal(u.mp, u.maxMp);
  const f = unitFromChar(caster('fighter'), 'ally'), b2 = fight(f);
  const before = f.mp;
  b2.startTurn(f);
  assert.equal(f.mp, before, 'nothing for someone without it');
});

test('when a battle ends everyone catches their breath: 15% of maximum MP back', () => {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: false } };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Test', sex: 'f', race: 'human', cls: 'mage', attrs: { str: 10, dex: 12, con: 12, int: 16, wis: 12, cha: 10 }, look: {}, origin: 'road' });
  g.battleView = { end() {} };
  g.autosave = () => {};
  assert.equal(MP_AFTER_BATTLE, 0.15);
  const S = g.S, max = CH.derived(S.player).maxMp;
  const u = unitFromChar(S.player, 'ally');
  u.mp = 0;
  g.endBattle({ meta: { duel: true, spar: true, solo: true }, units: [u, { side: 'enemy', alive: false, mid: 'goblin', lvl: 1, kind: 'monster' }], state: 'victory', results: () => ({ coin: 0, items: [] }) });
  assert.equal(S.player.mp, Math.round(max * 0.15));
  const u2 = unitFromChar(S.player, 'ally');
  u2.mp = max - 1;
  g.endBattle({ meta: { duel: true, spar: true, solo: true }, units: [u2], state: 'victory', results: () => ({ coin: 0, items: [] }) });
  assert.equal(S.player.mp, max, 'never past the maximum');
});
