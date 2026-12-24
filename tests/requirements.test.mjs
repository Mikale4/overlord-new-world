// Every class, race, skill and passive asks for the thing its effect actually depends on: spells scale with
// the stat of their own tradition, weapon techniques need the right weapon in hand, gear passives need the
// gear, and a class never teaches a spell its own prerequisites leave you unable to cast.
import './old_classes.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES } from '../js/data/classes.js';
import { ABILITIES } from '../js/data/abilities.js';
import * as CH from '../js/rpg/character.js';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { METHODS } from '../js/rpg/creation.js';
import { FAMILY } from '../js/data/raceclass.js';

const make = (cls, attrs = {}, o = {}) => CH.newCharacter({ name: cls, cls, race: 'human', attrs: { str: 12, dex: 12, con: 12, int: 12, wis: 12, cha: 12, ...attrs }, ...o });
const grid = (w = 9, h = 7) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
function battle(c, equip = {}) {
  Object.assign(c.equip, equip);
  const u = unitFromChar(c, 'ally', { controlled: true }), g = unitFromMonster('goblin', 'enemy', { lvl: 3 });
  const b = new Battle({ grid: grid(), seed: 1, allies: [u], enemies: [g], inv: [] });
  return { b, u, g };
}
// the smallest set of class levels that lets you take class k
function minimal(k, out = {}) {
  for (const r of CLASSES[k].req || []) {
    if (r.cls) { out[r.cls] = Math.max(out[r.cls] || 0, r.lvl); minimal(r.cls, out); }
    // levels in a kind of job: the base job of that kind (a Blood Magus's 3 arcane levels are Mage 3)
    if (r.family) { const j = Object.keys(FAMILY).find((x) => FAMILY[x] === [].concat(r.family)[0] && CLASSES[x]?.tier === 'base'); out[j] = Math.max(out[j] || 0, r.lvl); }
  }
  return out;
}

test('a class teaches each spell at a level where its own prerequisites let you cast it', () => {
  const beyond = [];
  // (Rudeus is a mage before he takes any of his own, so their spells are never beyond him)
  for (const [k, C] of Object.entries(CLASSES).filter(([, C]) => C.only !== 'rudeus')) for (const [lv, ids] of Object.entries(C.grants || {})) for (const id of ids) {
    const c = { classes: { ...minimal(k), [k]: +lv }, learned: [] };
    const want = C.racial ? CH.callingSwap(c, id) : id; // a racial class's ability comes in the form of your calling
    if (!CH.knownAbilities(c).includes(want)) beyond.push(`${k} ${lv}: ${id}`);
  }
  // Raise Dead is 5th tier (divine caster level 20): a priest needs cleric levels beyond the minimum for it,
  // and the class says so
  assert.deepEqual(beyond, ['priest 10: raise_dead']);
  assert.match(CLASSES.priest.desc, /caster level of 20/);
  const c = { classes: { cleric: 5, priest: 10 }, learned: [] };
  assert.deepEqual(CH.pendingSpells(c).map((p) => [p.id, p.need, p.have]), [['raise_dead', 20, 15]], 'the sheet shows what it waits for');
  c.classes.cleric = 10;
  assert.ok(CH.knownAbilities(c).includes('raise_dead'));
  assert.equal(CH.pendingSpells(c).length, 0);
});

test('a level-up announces every spell it makes castable, including ones that only waited for the tier', () => {
  const c = make('mage', { int: 16 });
  for (let i = 1; i < 3; i++) { c.pendingLevels = 1; CH.addClassLevel(c, 'mage'); }
  c.learned.push('acid_arrow'); // a 2nd-tier spell from a tome, studied early
  assert.ok(!CH.knownAbilities(c).includes('acid_arrow'));
  c.pendingLevels = 1;
  const r = CH.addClassLevel(c, 'mage'); // mage 4: caster level 4 opens the 2nd tier
  // (the 4th level's Frost Ray slot is rolled: what it rolled is what is announced)
  assert.deepEqual(new Set(r.newAbilities), new Set([CH.slotPick(c, 'mage', 'frost_ray'), 'acid_arrow']));
  assert.deepEqual(r.waiting, []);
});

test('arcane spells follow Intelligence, nature spells Wisdom, divine magic Wisdom through Healing power', () => {
  const sage = make('druid', { int: 8, wis: 18 }), scholar = make('mage', { int: 18, wis: 8 });
  const ds = CH.derived(sage), ms = CH.derived(scholar);
  assert.ok(ds.natk > ds.matk, 'a wise druid hits harder with nature than with arcane');
  assert.ok(ms.matk > ms.natk, 'a clever mage the other way round');
  const { b, u } = battle(sage);
  assert.equal(b.spellPower(u, ABILITIES.thorn_lash), u.s.natk);
  assert.equal(b.spellPower(u, ABILITIES.holy_smite), u.s.heal);
  assert.equal(b.spellPower(u, ABILITIES.magic_arrow), u.s.matk);
});

test('MP comes from the casting stat of your own tradition', () => {
  const mp = (cls, a) => CH.derived(make(cls, a)).maxMp;
  assert.ok(mp('mage', { int: 18, wis: 8 }) > mp('mage', { int: 8, wis: 18 }), 'a mage draws on Intelligence');
  assert.ok(mp('druid', { int: 8, wis: 18 }) > mp('druid', { int: 18, wis: 8 }), 'a druid draws on Wisdom');
  assert.ok(mp('cleric', { int: 8, wis: 18 }) > mp('cleric', { int: 18, wis: 8 }), 'a cleric draws on Wisdom');
});

test('a wand is aimed with the mind, a bow with the hand', () => {
  const acc = (dex, main) => { const c = make('mage', { int: 16, dex }); c.equip.main = main; return CH.derived(c).acc; };
  assert.equal(acc(8, 'wand'), acc(18, 'wand'), 'Dexterity does not steer a wand');
  assert.ok(acc(18, 'shortbow') > acc(8, 'shortbow'), 'but it does a bow');
});

test('status chances: techniques against Fortitude, threats against the will, spells against magic defence', () => {
  const { b, u, g } = battle(make('fighter', { str: 16 }), { main: 'longsword_iron', off: 'wooden_shield' });
  assert.deepEqual(b.statusOdds(u, g, 'stun', ABILITIES.shield_bash), [u.s.patk, g.s.fort]);
  assert.deepEqual(b.statusOdds(u, g, 'taunt', ABILITIES.taunt), [u.s.pres, g.s.mdef]);
  assert.deepEqual(b.statusOdds(u, g, 'sleep', ABILITIES.sleep), [u.s.matk, g.s.mdef]);
  assert.deepEqual(b.statusOdds(u, g, 'fear', ABILITIES.turn_undead), [u.s.heal, g.s.mdef]);
  // a strong fighter's bash lands more often than a weak one's
  const weak = battle(make('fighter', { str: 8 }), { main: 'longsword_iron', off: 'wooden_shield' });
  assert.ok(u.s.patk > weak.u.s.patk);
  const tough = make('fighter', { con: 18 }), frail = make('fighter', { con: 8 });
  assert.ok(CH.derived(tough).fort > CH.derived(frail).fort, 'Constitution resists stuns and poison');
});

test('techniques need the right thing in hand', () => {
  const need = (cls, equip, id) => { const { b, u } = battle(make(cls), equip); u.sp = u.mp = 999; return b.canUse(u, id); };
  assert.equal(need('monk', {}, 'ki_strike'), null, 'bare fists');
  assert.equal(need('monk', { main: 'knuckles_iron' }, 'ki_strike'), null, 'knuckles are still fists');
  assert.match(need('monk', { main: 'staff' }, 'ki_strike'), /bare fists/);
  assert.equal(need('monk', { main: 'staff' }, 'flurry'), null, 'a staff flurry');
  assert.match(need('monk', { main: 'dagger_iron' }, 'flurry'), /Needs/);
  assert.match(need('fighter', { main: 'shortbow' }, 'cleave'), /melee/);
  assert.equal(need('fighter', { main: 'longsword_iron' }, 'cleave'), null);
  assert.match(need('rogue', { main: 'club' }, 'poison_blade'), /blade or point/);
  assert.equal(need('rogue', { main: 'dagger_iron' }, 'poison_blade'), null);
  assert.match(need('rogue', { main: 'shortbow' }, 'backstab'), /melee/);
  // a monster's claws are always to hand
  const { b, g } = battle(make('fighter'));
  g.s.ranged = true; g.sp = g.mp = 999; b.cur = g;
  assert.doesNotMatch(String(b.canUse(g, 'cleave')), /Needs/);
  for (const id of ['blood_drain', 'infectious_bite']) assert.equal(ABILITIES[id].dtype, 'pierce', id + ' is a bite, whatever is in your hand');
});

test('gear passives only work with the gear', () => {
  const c = make('fighter');
  c.learned.push('heavy_armor_training', 'domain');
  const on = (id) => CH.passiveBreakdown(c).find((x) => x.id === id);
  c.equip.body = 'leather_armor'; c.equip.main = 'mace_iron';
  assert.equal(on('heavy_armor_training').active, false, 'nothing to train for in leather');
  assert.match(on('heavy_armor_training').why, /lighter than medium/);
  assert.equal(on('domain').active, false);
  c.equip.body = 'chainshirt_iron'; c.equip.main = 'longsword_iron';
  assert.ok(on('heavy_armor_training').active, 'medium armour');
  assert.ok(on('domain').active, 'a sword in hand');
});

test('weapon training sharpens weapons, not spells', () => {
  const calc = (trained) => {
    const c = make('mage', { int: 16 });
    if (trained) c.learned.push('weapon_mastery');
    const { b, u, g } = battle(c, { main: 'staff' });
    return [b.attackCalc(u, g, ABILITIES.attack).mult, b.attackCalc(u, g, ABILITIES.magic_arrow).mult];
  };
  const [hit0, bolt0] = calc(false), [hit1, bolt1] = calc(true);
  assert.ok(Math.abs(hit1 - hit0 - 0.1) < 1e-9, `the staff hits 10% harder (${hit0} → ${hit1})`);
  assert.equal(bolt1, bolt0, 'the Magic Arrow does not');
});

test('sunlight costs a vampire 15% of its damage once, not twice', () => {
  const v = CH.newCharacter({ name: 'V', cls: 'fighter', race: 'vampire', attrs: { str: 14, dex: 12, con: 12, int: 10, wis: 10, cha: 12 } });
  v.equip.main = 'longsword_iron';
  const night = CH.derived(v), day = CH.derived(v, { sun: true });
  assert.ok(day.sunWeak && !night.sunWeak);
  assert.equal(day.atkPct, night.atkPct, 'the stat itself is untouched');
  const [n0, n1] = CH.hitDamage(night), [d0, d1] = CH.hitDamage(day);
  assert.ok(Math.abs(d1 / n1 - 0.85) < 0.06 && d0 <= n0, `sheet shows the cut (${n0}-${n1} → ${d0}-${d1})`);
  const u = unitFromChar(v, 'ally', { ctx: { sun: true } }), g = unitFromMonster('goblin', 'enemy', { lvl: 3 });
  const b = new Battle({ grid: grid(), seed: 1, allies: [u], enemies: [g], inv: [] });
  const un = unitFromChar(v, 'ally'), b2 = new Battle({ grid: grid(), seed: 1, allies: [un], enemies: [unitFromMonster('goblin', 'enemy', { lvl: 3 })], inv: [] });
  const m = b.attackCalc(u, g, ABILITIES.attack).mult, m0 = b2.attackCalc(un, b2.units.find((x) => x.side === 'enemy'), ABILITIES.attack).mult;
  assert.ok(Math.abs(m0 - m - 0.15) < 1e-9, `one 15% cut in battle (${m0} → ${m})`);
});

test('racial casters count as casters for what needs caster levels', () => {
  const c = make('mage', { int: 16 }, { race: 'skeleton' });
  c.classes = { mage: 2, skeleton: 3, skeleton_mage: 3 };
  assert.equal(CH.casterLevels(c).arcane, 5);
  const S = { player: c, house: 'somewhere' };
  assert.deepEqual(METHODS.homunculus.who(S), [], 'a Skeleton Mage 3 / Mage 2 is a 5th-level arcane caster');
  c.classes = { mage: 2, skeleton: 3 };
  assert.equal(METHODS.homunculus.who(S).length, 1);
});
