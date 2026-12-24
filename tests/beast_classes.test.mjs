// A monster in your service learns its classes as anyone does (game.js monsterAlly): their skills to use in battle,
// their passives and battle traits, except what needs something held (character.handsNeed / noHands, combat.js
// canUse). Hamsuke can take the Magical Beast racial line (character.classRace). A magical beast or a frost dragon
// cannot take up a calling done with hands (data/rolls.js BARRED: thief, ranger, samurai, gunner, alchemist, bard); in
// the rest only the skills done with a bow, a gun, a sword, a staff, a flask or a lockpick are
// beyond it.
import './old_classes.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { BASE_CLASSES } = await import('../js/data/classes.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const CH = await import('../js/rpg/character.js');

function hamsuke() {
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
  return { g, c: g.S.companions.hamsuke };
}
const flatGrid = (w = 13, h = 11) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });

test('Hamsuke can take the Magical Beast line: her kind is a magical beast, whatever her record says', () => {
  const { c } = hamsuke();
  assert.equal(CH.classRace(c), 'magical_beast');
  const ids = CH.levelChoices(c).map((s) => s.id);
  assert.ok(ids.includes('magical_beast'), ids.join(' '));
  assert.ok(CH.classStatus(c, 'magical_beast').ok);
  assert.ok(!ids.some((id) => ['human_racial', 'human'].includes(id) && CH.classStatus(c, id).racial), 'not a human\'s line');
});

test('her classes\' skills are hers in battle, and their passives and traits count', () => {
  const { g, c } = hamsuke();
  c.classes = { monk: 8, warrior: 6 };
  const u = g.monsterAlly(c);
  for (const id of ['ki_strike', 'flurry', 'iron_body', 'evasion', 'cleave', 'charge', 'war_cry', 'whirlwind']) assert.ok(u.abilities.includes(id), `${ABILITIES[id].name} (${u.abilities.join(' ')})`);
  const K = CH.classMods(c);
  assert.equal(K.atkFlat, 2, 'Brawn (Warrior): +2 attack');
  assert.ok(Math.abs(K.hpPct - 0.1) < 1e-9, 'and +10% HP');
  for (const t of ['combo', 'flow', 'fury']) assert.ok(u.traits.has(t), t);
  // the shaman's Ancestors' Watch (level 9): she does not fall at the first killing blow
  c.classes = { shaman: 9 };
  assert.ok(g.monsterAlly(c).undying >= 1);
});

test('only what needs hands is beyond her: a bow, a katana, a flask; the rest works', () => {
  const { g, c } = hamsuke();
  c.classes = { ranger: 4, samurai: 5, alchemist: 1, thief: 5, fighter: 4 };
  assert.match(CH.handsNeed(c, 'aimed_shot'), /No hands to hold a bow/);
  assert.match(CH.handsNeed(c, 'iaijutsu'), /No hands to hold a katana/);
  assert.match(CH.handsNeed(c, 'acid_flask'), /flask/);
  for (const id of ['hunters_mark', 'kesa_giri', 'minds_eye', 'backstab', 'smoke_bomb', 'shield_bash', 'fortress']) assert.equal(CH.handsNeed(c, id), null, id);
  const u = g.monsterAlly(c);
  assert.ok(!u.traits.has('iaido') && !u.traits.has('overwatch'), 'no drawn-blade or bow-watch traits without hands');
  const b = new Battle({ grid: flatGrid(), seed: 5, allies: [u], enemies: [unitFromMonster('wolf', 'enemy')], inv: [] });
  const me = b.units.find((x) => x.side === 'ally');
  me.mp = me.maxMp = 99; me.sp = me.maxSp = 99;
  assert.match(b.canUse(me, 'aimed_shot') || '', /No hands to hold a bow/);
  assert.match(b.canUse(me, 'acid_flask') || '', /No hands to throw or pour a flask/);
  for (const id of ['backstab', 'kesa_giri', 'shield_bash', 'smoke_bomb']) assert.equal(b.canUse(me, id), null, `${id}: ${b.canUse(me, id)}`);
  assert.match(ABILITIES.shield_bash.desc, /magical beast/, 'Shield Bash says how a beast does it');
});

test('a magical beast or a frost dragon is barred from the callings done with hands; a calling it already holds stays', () => {
  for (const race of ['magical_beast', 'frost_dragon']) {
    for (const cls of BASE_CLASSES) assert.equal(CH.classAllowed(race, cls), !['thief', 'ranger', 'samurai', 'gunner', 'alchemist', 'bard'].includes(cls), `${race} ${cls}`);
    const c = CH.newCharacter({ name: 'n', race, cls: 'fighter', isPlayer: true });
    c.classes.thief = 3; // a thief from before the bar (an old save) keeps the class
    assert.equal(CH.classStatus(c, 'thief').barred, undefined);
    assert.equal(CH.noHands(c), true);
    const u = unitFromChar(c, 'ally', { controlled: true });
    const b = new Battle({ grid: flatGrid(), seed: 3, allies: [u], enemies: [unitFromMonster('wolf', 'enemy')], inv: [] });
    const me = b.units.find((x) => x.side === 'ally');
    me.sp = me.maxSp = 99;
    assert.equal(b.canUse(me, 'backstab'), null, `${race}: claws are blades enough to backstab (${b.canUse(me, 'backstab')})`);
    assert.equal(Game.prototype.canPick.call({}, c), false, `${race}: no fingers for a lock`);
  }
  const bard = CH.newCharacter({ name: 'b', race: 'magical_beast', cls: 'fighter', isPlayer: true });
  bard.classes.bard = 1;
  assert.equal(CH.handsNeed(bard, 'vicious_mockery'), null, 'a beast that speaks can mock and sing');
});

test('someone of the story keeps the story\'s kit: Hamsuke rolls nothing, joined now or in a save from before rolls', () => {
  const { g, c } = hamsuke();
  assert.equal(c.fixedKit, true);
  assert.equal(CH.rollsOn(c), false);
  assert.ok(!Object.keys(c.rolls || {}).length, 'nothing rolled as she joined');
  delete c.fixedKit; // a save from before rolls
  g.loadState(g.S);
  assert.equal(g.S.companions.hamsuke.fixedKit, true, 'given back when the save is loaded');
  assert.equal(CH.rollsOn(g.S.player), true, 'the player rolls');
});
