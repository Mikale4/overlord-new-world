// The Bard chooses what its levels teach (no dice, no seal); Presence drives the odds of every Bard skill; a
// succubus's charms and sleeps hold through blows for every turn they were given.
import './old_classes.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import { Battle, unitFromChar, unitFromMonster, BARD_ODDS, HELD_MAX } from '../js/rpg/combat.js';
import { ABILITIES, abilityFacts } from '../js/data/abilities.js';
import { CLASSES } from '../js/data/classes.js';
import { RACES } from '../js/data/races.js';
import { MONSTERS } from '../js/data/monsters.js';

const grid = (w = 11, h = 9) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const char = (race, cls = 'bard', attrs = {}) => CH.newCharacter({ name: 'S', race, cls, isPlayer: true, rollSeed: 4242, attrs: { str: 8, dex: 12, con: 12, int: 10, wis: 10, cha: 16, ...attrs } });
const battle = (us, foes) => {
  const b = new Battle({ grid: grid(), seed: 11, allies: us, enemies: foes, inv: [] });
  us.forEach((u, i) => { u.x = 3; u.z = 3 + i; u.fx = 1; u.fz = 0; u.acted = u.moved = false; u.sp = 999; u.mp = 999; });
  foes.forEach((f, i) => { f.x = 6 + i; f.z = 4; f.fx = -1; f.fz = 0; f.hp = f.maxHp = 9999; });
  b.cur = us[0]; b.events.length = 0;
  return b;
};

test('every skill a Bard level can hold is marked as a Bard skill, songs only', () => {
  for (const id of ['vicious_mockery', 'honeyed_word', 'banshee_note', 'lullaby', 'siren_song', 'enthrall', 'seduce', 'word_of_command', 'echoing_refrain', 'shatter'])
    assert.ok(CH.BARD_SKILLS.has(id) && ABILITIES[id].bardic, id);
  for (const id of ['evasion', 'charm_gaze', 'charm_person', 'sleep']) assert.ok(!ABILITIES[id].bardic, `${id} is not a Bard skill`);
  assert.ok(abilityFacts('lullaby').some((f) => /Presence/.test(f)), 'the skill card says Presence drives its odds');
});

test('Presence drives the odds of a Bard skill: more Presence, better odds, within the limits', () => {
  const u = unitFromChar(char('human'), 'ally'), g = unitFromMonster('goblin', 'enemy', { lvl: 5 });
  const b = battle([u], [g]);
  const odds = (pres, id, sid) => { u.s.pres = pres; return b.landOdds(u, g, ABILITIES[id].status[0][1], sid, ABILITIES[id]); };
  const m = g.s.mdef;
  assert.ok(Math.abs(odds(20, 'lullaby', 'sleep') - 0.55 * (1 + (20 - 1.5 * m) / 50)) < 1e-9, 'the formula');
  let last = 0;
  for (const p of [0, 5, 10, 20, 30, 40]) { const o = odds(p, 'enthrall', 'charm'); assert.ok(o >= last, `rises with Presence (${p}: ${o})`); last = o; }
  assert.ok(odds(30, 'enthrall', 'charm') - odds(10, 'enthrall', 'charm') > 0.15, 'twenty more Presence is worth a lot');
  assert.equal(odds(1000, 'lullaby', 'sleep'), 0.55 * BARD_ODDS.hi, 'up to half as much again');
  assert.equal(odds(-1000, 'lullaby', 'sleep'), 0.55 * BARD_ODDS.lo, 'down to a third');
  assert.ok(odds(1000, 'seduce', 'charm') <= BARD_ODDS.cap, 'never past 95%');
  // the old curve for anything else: a Mage's Charm Person barely moves with power
  const charm = ABILITIES.charm_person;
  u.s.matk = 10; const lo = b.landOdds(u, g, 0.5, 'charm', charm); u.s.matk = 30; const hi = b.landOdds(u, g, 0.5, 'charm', charm);
  assert.ok(hi - lo < 0.1, 'other magic keeps its own odds');
  // a boss still shrugs off most of it
  const boss = unitFromMonster('goblin', 'enemy', { lvl: 5 }); boss.boss = true;
  u.s.pres = 1000;
  assert.ok(b.landOdds(u, boss, 0.6, 'charm', ABILITIES.seduce) <= 0.6 * 1.5 * 0.4 + 1e-9);
  // and the battle AI weighs the same odds it rolls
  assert.equal(b.landChance(u, g, 0.55, 'sleep', ABILITIES.lullaby), b.landOdds(u, g, 0.55, 'sleep', ABILITIES.lullaby));
});

test('a level-10 Bard with Charisma lands charms far more often than the listed odds', () => {
  const c = char('succubus');
  for (let i = 1; i < 10; i++) { c.pendingLevels = 1; CH.addClassLevel(c, 'bard'); }
  const u = unitFromChar(c, 'ally'), g = unitFromMonster('goblin', 'enemy', { lvl: 10 });
  const b = battle([u], [g]);
  const o = b.landOdds(u, g, 0.3, 'charm', ABILITIES.honeyed_word);
  assert.ok(o > 0.3 * 1.3, `Honeyed Word at Bard 10: ${o}`);
});

test('a Bard chooses each level: no seal needed or spent; others still need one', () => {
  const c = char('human'), inv = [];
  c.pendingLevels = 2;
  let picks = {}, plan;
  while ((plan = CH.pickLevel(c, 'bard', inv, picks)).next) picks = { ...picks, [plan.next.id]: plan.next.options.at(-1) };
  const want = picks.ballad_of_valor;
  assert.ok(want, 'Bard 2 offers a choice');
  const r = CH.pickLevel(c, 'bard', inv, picks, true);
  assert.ok(r && c.classes.bard === 2);
  assert.equal(c.rolls['bard:ballad_of_valor'], want, 'what was chosen is what it learns');
  assert.ok(c.picked['bard:ballad_of_valor'], 'marked as chosen');
  assert.equal(CH.pickLevel(c, 'fighter', inv, {}), null, 'a Fighter without a seal rolls the dice');
  assert.ok(CLASSES.bard.choose && !CLASSES.fighter.choose);
});

test('a new Bard takes the first-level skills chosen on the creation screen', () => {
  const opts = CH.rollsTaken(char('succubus'));
  assert.ok(opts.length === 2 && opts.every((r) => r.options.length > 1));
  const picks = Object.fromEntries(opts.map((r) => [r.id, r.options.at(-1)]));
  const c = CH.newCharacter({ name: 'S', race: 'succubus', cls: 'bard', rollSeed: 4242, picks });
  for (const r of opts) { assert.equal(c.rolls[`bard:${r.id}`], picks[r.id]); assert.ok(c.picked[`bard:${r.id}`]); }
  assert.deepEqual(CH.unchosenSlots(c), [], 'nothing left to the dice');
  // a bad pick falls back to the dice, never an error
  const d = CH.newCharacter({ name: 'S', race: 'human', cls: 'bard', rollSeed: 4242, picks: { vicious_mockery: 'fireball' } });
  assert.ok(CH.slotOptions(d, 'bard', 'vicious_mockery').includes(d.rolls['bard:vicious_mockery']));
});

test('a Bard whose skills the dice picked (an old save) chooses each of them once', () => {
  const c = CH.newCharacter({ name: 'S', race: 'succubus', cls: 'bard', rollSeed: 77 });
  for (let i = 1; i < 10; i++) { c.pendingLevels = 1; CH.addClassLevel(c, 'bard'); }
  const slots = CH.unchosenSlots(c);
  assert.ok(slots.length >= 5, `dice-picked slots to choose (${slots.length})`);
  const [cls, id] = slots.find(([, s]) => s === 'enthrall');
  const choices = CH.slotChoices(c, cls, id);
  assert.ok(choices.includes('seduce'), 'a succubus may choose Seduce');
  assert.ok(CH.chooseSlot(c, cls, id, 'seduce'));
  assert.ok(CH.knownAbilities(c).includes('seduce'));
  assert.ok(!CH.chooseSlot(c, cls, id, 'enthrall'), 'once only');
  assert.ok(!CH.chooseSlot(c, 'bard', 'lullaby', 'fireball'), 'only from its own options');
  assert.equal(CH.unchosenSlots(c).length, slots.length - 1);
  const f = CH.newCharacter({ name: 'F', race: 'human', cls: 'fighter', rollSeed: 77 });
  assert.deepEqual(CH.unchosenSlots(f), [], 'other classes keep their dice');
});

test('a succubus\'s charm and sleep hold through blows for every turn they were given', () => {
  const s = unitFromChar(char('succubus'), 'ally'), h = unitFromChar(char('human'), 'ally');
  const a = unitFromMonster('goblin', 'enemy', { lvl: 1 }), z = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  const b = battle([s, h], [a, z]);
  assert.ok(b.applyStatus(s, a, 'sleep', 1, 2, 0, { ...ABILITIES.lullaby, irresistible: true }));
  const st = b.stat(a, 'sleep');
  assert.equal(st.turns, 3, 'Beguiling: a turn longer');
  assert.ok(st.held);
  b.damage(a, 5, 'slash', h);
  assert.ok(b.has(a, 'sleep'), 'a blow does not wake it');
  // a human's sleep breaks as before
  b.applyStatus(h, z, 'sleep', 1, 2, 0, { ...ABILITIES.lullaby, irresistible: true });
  assert.ok(b.has(z, 'sleep') && !b.stat(z, 'sleep').held);
  b.damage(z, 5, 'slash', s);
  assert.ok(!b.has(z, 'sleep'), 'anyone else\'s sleep ends on a blow');
  // and it runs out: three turns, then it is gone
  for (let i = 0; i < 3; i++) b.endTurn(a, true);
  assert.ok(!b.has(a, 'sleep'), 'held for its turns, then over');
  // charm the same way
  b.applyStatus(s, z, 'charm', 1, 2, 0, { ...ABILITIES.seduce, irresistible: true });
  b.damage(z, 5, 'slash', h);
  assert.ok(b.has(z, 'charm') && b.stat(z, 'charm').turns === 3);
});

test('no charm or sleep lasts the battle out, so a succubus\'s hold always ends', () => {
  let longest = 0;
  const check = (where, sts) => { for (const [sid, , turns] of sts || []) if (sid === 'charm' || sid === 'sleep') { assert.equal(typeof turns, 'number', where); longest = Math.max(longest, turns); } };
  for (const [k, a] of Object.entries(ABILITIES)) if (!a.worldPower) { check(k, a.status); check(k, a.harmStatus); }
  for (const [k, m] of Object.entries(MONSTERS)) check(k, m.onHit ? [m.onHit] : []);
  assert.ok(longest + RACES.succubus.beguile <= HELD_MAX, `the longest (${longest}) with Beguiling fits the hold`);
  // a World Item's charm is not a status at all: the target changes sides (combat.js worldPower)
  for (const k of ['downfall', 'ouroboros_downfall']) assert.ok(ABILITIES[k].worldPower);
});

test('a Bard\'s songs cost no MP: each has a cooldown instead, and Silence still stops them', () => {
  for (const id of CH.BARD_SKILLS) {
    const a = ABILITIES[id];
    if (a.kind === 'passive') continue;
    assert.ok(!a.mp && a.cd >= 1, `${id}: no MP, a cooldown`);
  }
  const c = char('succubus');
  const u = unitFromChar(c, 'ally'), g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  const b = battle([u], [g]);
  u.mp = 0;
  assert.equal(b.canUse(u, 'vicious_mockery') || b.canUse(u, 'honeyed_word') ? 'blocked' : 'free', 'free', 'usable with no MP');
  const id = u.abilities.find((x) => ABILITIES[x]?.bardic && ABILITIES[x].kind !== 'passive');
  b.act(u, id, g.x, g.z);
  assert.equal(u.mp, 0, 'spends no MP');
  assert.ok(u.cds[id] > 0, 'goes on cooldown');
  u.cds = {}; u.acted = u.moved = false; u.statuses.push({ id: 'silence', turns: 2 });
  assert.equal(b.canUse(u, id), 'Silenced');
});

test('the Bard gives no MP: half a point of Dexterity a level in its place, and old Bard levels are made good once', () => {
  assert.equal(CLASSES.bard.mp || 0, 0);
  assert.equal(CLASSES.bard.growth.dex, 0.5);
  const lv = (c, n) => { for (let i = 0; i < n; i++) { c.pendingLevels = 1; CH.addClassLevel(c, 'bard'); } };
  const c = char('human');
  const dex0 = CH.effAttrs(c).dex, mp0 = CH.derived(c).maxMp;
  lv(c, 9); // Bard 10
  assert.equal(CH.effAttrs(c).dex - dex0, 5, 'Bard 1 to 10: half a point to five whole points');
  assert.equal(CH.derived(c).maxMp, mp0, 'no MP from the Bard');
  assert.equal(c.gv, CH.GROWTH_V);
  assert.equal(CH.upgradeGrowth(c), 0, 'a new character is never credited');
  // an old save: ten Bard levels grown at a quarter point each, no growth version, MP from the old pool
  const old = char('human');
  lv(old, 9);
  old.grow.dex -= 0.25 * 10; delete old.gv; old.mp = 30;
  const before = CH.effAttrs(old).dex;
  assert.equal(CH.upgradeGrowth(old), 2.5);
  assert.equal(CH.effAttrs(old).dex, CH.effAttrs(c).dex, 'its old levels now count as new ones');
  assert.ok(CH.effAttrs(old).dex > before);
  assert.equal(CH.upgradeGrowth(old), 0, 'only once');
  CH.clampVitals(old);
  assert.equal(old.mp, CH.derived(old).maxMp, 'MP the class no longer gives is let go');
  // an old character that levels before it is ever loaded again is made good first, then grows at the new rate
  const o2 = char('human'); lv(o2, 9); o2.grow.dex -= 2.5; delete o2.gv;
  lv(o2, 1); lv(c, 1);
  assert.equal(CH.effAttrs(o2).dex, CH.effAttrs(c).dex);
});
