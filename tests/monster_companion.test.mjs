// A monster in your service (Hamsuke, a beast you made) fights in its own body, with its kind's own attacks
// (game.js monsterAlly): its level sets its strength, and the attribute points you spend on it add what they would add
// to anyone else of its level (rpg/character.js attrGain). Its sheet names what it is (data/monsters.js monsterKind).
import test from 'node:test';
import assert from 'node:assert/strict';
import { OVERHAUL } from './when.mjs';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { MONSTERS, monsterKind } = await import('../js/data/monsters.js');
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
  g.S.guild = { name: 'Test Guild', base: 'er_forsale_a', founded: 0, members: [], npcBudgetUsed: 0 };
  g.mode = 'explore';
  return g;
}
const num = (u) => ({ maxHp: u.maxHp, dmg: u.s.dmg.map((x) => Math.round(x * 100) / 100), def: u.s.def, acc: u.s.acc, eva: u.s.eva, mdef: u.s.mdef, pres: u.s.pres, speed: u.s.speed });

test('Hamsuke is a magical beast: it fights as the Wise King of the Forest, with its own attacks', () => {
  const g = makeGame();
  g.joinStory('hamsuke', false);
  const c = g.S.companions.hamsuke;
  assert.equal(c.monster, 'hamsuke');
  assert.equal(monsterKind(MONSTERS.hamsuke), 'Magical Beast');
  assert.equal(monsterKind(MONSTERS[Object.keys(MONSTERS).find((k) => MONSTERS[k].tags.includes('undead'))]), 'Undead');
  const u = g.monsterAlly(c);
  assert.equal(u.kind, 'monster');
  assert.deepEqual(u.abilities.filter((a) => ['bite', 'tail_lash', 'fear_aura'].includes(a)).sort(), ['bite', 'fear_aura', 'tail_lash']);
  // and what her classes teach, as anyone's do (tests/beast_classes.test.mjs): Cleave from Warrior, Power Strike from Fighter
  assert.ok(OVERHAUL ? CH.knownAbilities(c).filter((a) => u.abilities.includes(a)).length >= 8 : u.abilities.includes('cleave') && u.abilities.includes('power_strike'), 'her classes\' skills too: ' + u.abilities.join(' '));
  // no points spent: its kind's stats at its level, and what its temper adds (Loyal to a fault, Glutton)
  assert.deepEqual(c.traits.sort(), ['glutton', 'loyal']);
  const G = CH.attrGain(c);
  assert.equal(G.def, 2, 'Loyal to a fault: +2 defence');
  assert.ok(G.maxHp > 0, 'a glutton: more HP');
  assert.equal(G.hit, 0);
  c.traits = [];
  assert.equal(CH.attrGain(c), null, 'no points and no temper: its kind at its level, nothing more');
});

test('the attribute points spent on it count in battle, each where it would count for anyone', () => {
  const g = makeGame();
  g.joinStory('hamsuke', false);
  const c = g.S.companions.hamsuke;
  c.attrPoints = 10;
  const before = num(g.monsterAlly(c)), A0 = { ...c.attrs };
  // Constitution in a step of two: one more on its modifier, and that is one more HP for each of its levels
  CH.spendAttr(c, 'con'); CH.spendAttr(c, 'con');
  assert.deepEqual(c.baseAttrs, A0, 'what it had before the first point is kept');
  let u = g.monsterAlly(c), L = CH.totalLevel(c);
  const step = (a) => Math.floor((a - 10) / 2);
  const hp = 2 + (step(A0.con + 2) - step(A0.con)) * L;
  // (and whatever its passives multiply HP by: which of them she has, the dice choose)
  assert.ok(u.maxHp - before.maxHp >= hp && u.maxHp - before.maxHp <= hp * 2.2, `Constitution: +${u.maxHp - before.maxHp} HP (at least ${hp})`);
  assert.ok(u.s.def >= before.def, 'and a little defence');
  // Strength (the higher of it and Dexterity, bare of a weapon): its damage
  CH.spendAttr(c, 'str'); CH.spendAttr(c, 'str');
  u = g.monsterAlly(c);
  assert.ok(u.s.dmg[0] > before.dmg[0] && u.s.dmg[1] > before.dmg[1], 'Strength: more damage on every blow');
  // Dexterity: accuracy, evasion and speed
  CH.spendAttr(c, 'dex'); CH.spendAttr(c, 'dex');
  u = g.monsterAlly(c);
  assert.ok(u.s.acc > before.acc && u.s.eva > before.eva && u.s.speed > before.speed, 'Dexterity: accuracy, evasion and speed');
  // Wisdom and Charisma: magic defence, and the hold of its fear (the Aura of Despair works with presence)
  CH.spendAttr(c, 'wis'); CH.spendAttr(c, 'wis'); CH.spendAttr(c, 'cha'); CH.spendAttr(c, 'cha');
  u = g.monsterAlly(c);
  assert.ok(u.s.mdef > before.mdef, 'Wisdom: magic defence');
  assert.ok(u.s.pres > before.pres, 'Charisma: presence');
  assert.equal(c.attrPoints, 0);
  // its HP in battle is its HP out of it, as a share: hurt, it comes in hurt
  c.hp = Math.round(CH.derived(c).maxHp / 2);
  u = g.monsterAlly(c);
  assert.ok(Math.abs(u.hp / u.maxHp - 0.5) < 0.02, `half: ${u.hp}/${u.maxHp}`);
});

test('a person in your guild is untouched: points go to them as they always did', () => {
  const g = makeGame();
  g.joinStory('brain', false);
  const c = g.S.companions.brain;
  c.attrPoints = 1;
  CH.spendAttr(c, 'str');
  assert.equal(c.baseAttrs, undefined);
  assert.equal(CH.attrGain(c), null);
});

test('a beast wears no person\'s gear: no sword, no armour, no ring on Hamsuke', () => {
  const g = makeGame(), S = g.S;
  g.joinStory('hamsuke', false);
  const c = g.S.companions.hamsuke;
  for (const id of ['longsword_iron', 'chainshirt_iron', 'ring_protection']) {
    assert.match(CH.equipProblem(c, id) || '', /fights in its own body/, id);
    CH.invAdd(S.inv, id, 1);
    assert.match(CH.equipItem(c, S.inv, id) || '', /no use for a person's gear/);
    assert.equal(CH.invCount(S.inv, id), 1, 'still in the pack');
  }
  assert.deepEqual(Object.values(c.equip).filter(Boolean), []);
  // a person still can
  assert.equal(CH.equipProblem(S.player, 'longsword_iron'), null);
});
