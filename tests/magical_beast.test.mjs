// The Magical Beast: a race you can start as (data/races.js magical_beast), drawn on four legs in a body of its own
// (render/beasts.js magicalBeast), not Hamsuke's, who is the only one of her shape. Its race features are shared with
// her: a monster in your service whose kind is a race takes that race's class features (character.featureRace), and
// they count in battle (game.js monsterAlly). And a Skeletal Dragon is drawn as one, not as a big Death Knight.
import test from 'node:test';
import assert from 'node:assert/strict';
import { OLD } from './when.mjs';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { RACES, RACE_ORDER } = await import('../js/data/races.js');
const { CLASSES } = await import('../js/data/classes.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const { startingKit } = await import('../js/data/kits.js');
const CH = await import('../js/rpg/character.js');
const LK = await import('../js/data/looks.js');
const { humanoid, randomLook, presetModel, RACE_LOOK } = await import('../js/render/models.js');
const { magicalBeastData, BEASTS } = await import('../js/render/beasts.js');
const { lifespan } = await import('../js/rpg/lifespan.js');
const { lookForChar } = await import('../js/game/entities.js');

const make = (cls = 'fighter') => { const c = CH.newCharacter({ fixedKit: true, name: 'x', race: 'magical_beast', cls, isPlayer: true }); Object.assign(c.equip, startingKit('magical_beast', Object.keys(c.classes)[0]).equip); return c; };
const voxels = (d) => Object.values(d.parts).reduce((n, p) => n + (p.lit?.attributes.position.count || 0) + (p.glow?.attributes.position.count || 0), 0);

test('a magical beast can be chosen at creation, with a racial line that branches by job', OLD, () => {
  assert.ok(RACE_ORDER.includes('magical_beast'));
  assert.equal(RACES.magical_beast.cat, 'Magical Beast');
  for (const k of RACES.magical_beast.racial) assert.ok(CLASSES[k]?.racial, k);
  const c = make();
  c.classes.magical_beast = 3; c.classes.fighter = 3;
  const ids = CH.levelChoices(c).map((s) => s.id);
  assert.ok(ids.includes('warbeast') && ids.includes('sage_beast'), ids.join(' '));
  assert.ok(CH.classStatus(c, 'warbeast').ok, 'three warrior levels open the Warbeast');
  assert.equal(CH.classStatus(c, 'sage_beast').ok, false, 'but not the Sage Beast');
  assert.equal(lifespan('magical_beast'), 300);
});

test('it fights with claws and fangs, wears only barding, rings and an amulet, and has no hands for a bow or a lute', OLD, () => {
  const c = make();
  assert.deepEqual(Object.keys(c.equip).filter((s) => c.equip[s]).sort(), ['body'], 'its calling\'s armour, nothing to hold');
  const w = CH.weaponOf(c);
  assert.equal(w.name, 'Claws and fangs');
  c.classes.fighter = 20;
  assert.ok(CH.weaponOf(c).dmg[1] > w.dmg[1], 'and they grow with it');
  assert.match(CH.equipProblem(c, 'iron_helm') || '', /magical beast has no hands/);
  assert.match(CH.equipProblem(c, 'dagger_iron') || '', /magical beast has no hands/);
  assert.equal(CH.equipProblem(c, 'leather_armor'), null, 'armour, made into barding');
  assert.equal(CH.equipProblem(c, 'ring_protection'), null, 'a ring');
  // a calling that is all about something held is closed to it, and says why (rolls.BARRED); the rest are open,
  // and only what is done with something held is not (character.handsNeed)
  const shut = ['ranger', 'thief', 'samurai', 'gunner', 'alchemist', 'bard'];
  for (const cls of Object.keys(CLASSES).filter((k) => CLASSES[k].tier === 'base')) assert.equal(CH.classAllowed('magical_beast', cls), !shut.includes(cls), cls);
  assert.match(CH.classStatus(c, 'ranger').why || '', /No hands to draw a bow/);
  assert.equal(CH.newCharacter({ fixedKit: true, name: 'n', race: 'magical_beast', cls: 'ranger' }).classes.fighter, 1, 'asked for a ranger, it starts a fighter');
  assert.match(CH.handsNeed(c, 'aimed_shot') || '', /No hands to hold a bow/);
  assert.equal(CH.disguiseLevel(c), 0, 'nothing hides a beast on four legs');
  assert.equal(CH.derived(c).move, CH.derived(CH.newCharacter({ fixedKit: true, name: 'h', race: 'human', cls: 'fighter' })).move + 1, 'four legs: a cell further in battle');
  assert.ok(RACES.magical_beast.darkvision);
});

test('it is drawn on four legs in its own body, not Hamsuke\'s, with every look option changing it', () => {
  const look = { ...randomLook('mb', 'magical_beast'), race: 'magical_beast' };
  const m = humanoid(look);
  assert.equal(m.userData.rig.kind, 'quad');
  assert.ok(RACE_LOOK.magical_beast.beast === 'magical_beast' && MONSTERS.hamsuke.model === 'hamster', 'Hamsuke keeps her own body');
  assert.ok(humanoid({ ...look, scale: 1.5 }).userData.height > m.userData.height * 1.4, 'it grows');
  const keys = LK.lookOptions('magical_beast', 'f').map((r) => r.key);
  for (const k of ['skin', 'eyes', 'feature', 'horns', 'ears', 'mane', 'tailShape']) assert.ok(keys.includes(k), k);
  // armour shows as barding over its back
  const sig = (d) => { let h = 7; for (const n of Object.keys(d.parts).sort()) for (const a of [d.parts[n].lit?.attributes.color?.array || []]) for (let i = 0; i < a.length; i += 7) h = (h * 31 + Math.round(a[i] * 255)) >>> 0; return h; };
  assert.notEqual(sig(magicalBeastData({ ...look, barding: { body: 0xb8bcc4, trim: 0x6a6e78 } })), sig(magicalBeastData(look)), 'barding is drawn over its back');
  assert.ok(voxels(magicalBeastData(look)) > 0);
  const c = make();
  assert.equal(lookForChar(c).barding, 'leather', 'a fighter\'s leather armour is drawn as leather barding');
  c.equip.body = null;
  assert.equal(lookForChar(c).barding, null);
});

test('its class cards say "As a Magical Beast", and Hamsuke\'s say the same', () => {
  const c = make();
  assert.deepEqual(CH.raceFeatures(c), ['rc_magical_beast_martial']);
  assert.equal(CH.featureAs(c), 'a Magical Beast');
  const h = { name: 'Hamsuke', race: 'human', monster: 'hamsuke', classes: { warrior: 15, fighter: 15 }, attrs: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, equip: {} };
  assert.equal(CH.featureRace(h), 'magical_beast');
  assert.equal(CH.featureAs(h), 'a Magical Beast');
  assert.equal(CH.raceFeatureFor(CH.featureRace(h), 'warrior'), 'rc_magical_beast_martial');
  assert.equal(ABILITIES.rc_magical_beast_martial.name, 'Beast of Legend');
  const wolf = { ...h, name: 'Grey', monster: 'wolf', beast: true };
  assert.equal(CH.featureAs(wolf), 'a beast', 'a tamed wolf is a beast, not a human');
  assert.equal(CH.featureAs({ race: 'elf' }), 'an Elf');
});

test('Hamsuke\'s Magical Beast features count in battle, one for each kind of class she has', () => {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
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
  g.S.guild = { name: 'Test Guild', base: 'er_forsale_a', founded: 0, members: [], npcBudgetUsed: 0 };
  g.mode = 'explore';
  g.joinStory('hamsuke', false);
  const c = g.S.companions.hamsuke, L = CH.totalLevel(c);
  const warrior = g.monsterAlly(c);
  // the same levels as nothing but a mage: the mage's feature instead of the warrior's
  c.classes = { mage: L };
  const mage = g.monsterAlly(c);
  assert.equal(warrior.kind, 'monster');
  assert.ok(warrior.maxHp > mage.maxHp && warrior.s.def > mage.s.def, `Beast of Legend: more HP and defence (${warrior.maxHp}/${mage.maxHp}, ${warrior.s.def}/${mage.s.def})`);
  assert.ok(mage.s.mdef > warrior.s.mdef, 'Mana-Steeped: more magic defence');
  // both at once
  c.classes = { warrior: Math.floor(L / 2), mage: L - Math.floor(L / 2) };
  const both = g.monsterAlly(c);
  assert.ok(both.maxHp > mage.maxHp && both.s.mdef > warrior.s.mdef);
});

test('a Skeletal Dragon is drawn as a dragon\'s bones on four legs, wings raised, not as a Death Knight', () => {
  assert.equal(MONSTERS.skeletal_dragon.model, 'skeletal_dragon');
  assert.ok(BEASTS.includes('skeletal_dragon'));
  const m = presetModel('skeletal_dragon', { seed: 'sd' });
  assert.equal(m.userData.rig.kind, 'quad');
  assert.ok(m.userData.rig.jaw && m.userData.rig.tail, 'a jaw to bite with and a tail');
  assert.ok(m.userData.height > presetModel('death_knight', { seed: 'dk' }).userData.height, 'and it towers over a Death Knight');
});
