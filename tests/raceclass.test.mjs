// Every class plays differently depending on race: each race has its own feature for every class family,
// and divine and nature magic follows the caster's nature (a Zombie Cleric's healing is negative energy).
import './old_classes.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES, BASE_CLASSES } from '../js/data/classes.js';
import { ABILITIES } from '../js/data/abilities.js';
import { RACE_ORDER } from '../js/data/races.js';
import { FAMILY, FAMILY_NAME, RACE_CLASS, ENERGY, rcId } from '../js/data/raceclass.js';
import { startingKit } from '../js/data/kits.js';
import * as CH from '../js/rpg/character.js';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';

const make = (race, cls, attrs = {}) => CH.newCharacter({ fixedKit: true, name: `${race} ${cls}`, race, cls, attrs: { str: 12, dex: 12, con: 12, int: 12, wis: 14, cha: 12, ...attrs } });
const grid = (w = 11, h = 9) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
// a battle with every unit standing where the test put it (the battle deploys them itself, so put them back)
function field(allies, enemies) {
  const at = [...allies, ...enemies].map((u) => [u, u.x, u.z, u.fx, u.fz]);
  const b = new Battle({ grid: grid(), seed: 3, allies, enemies, inv: [] });
  for (const [u, x, z, fx, fz] of at) { u.x = x; u.z = z; u.fx = fx; u.fz = fz; }
  return b;
}
const place = (u, x, z) => { u.x = x; u.z = z; return u; };

test('every job class belongs to a family, and every race has its own feature for every family', () => {
  for (const [k, C] of Object.entries(CLASSES)) if (!C.racial) assert.ok(FAMILY[k], `${k} has a family`);
  for (const race of RACE_ORDER) for (const fam of Object.keys(FAMILY_NAME)) {
    const A = ABILITIES[rcId(race, fam)];
    assert.ok(A && A.kind === 'passive' && A.desc.length > 40, `${race} ${fam}`);
  }
  // within a family no two races share a feature name or the same effect
  for (const fam of Object.keys(FAMILY_NAME)) {
    const names = RACE_ORDER.map((r) => RACE_CLASS[r][fam].name), mods = RACE_ORDER.map((r) => JSON.stringify(RACE_CLASS[r][fam].mods));
    assert.equal(new Set(names).size, names.length, `${fam}: names differ`);
    assert.equal(new Set(mods).size, mods.length, `${fam}: effects differ`);
  }
});

test('a character picks up the feature with their first level in a family, and it really changes them', () => {
  for (const race of RACE_ORDER) for (const cls of BASE_CLASSES) {
    if (!CH.classAllowed(race, cls)) continue;
    const c = make(race, cls);
    const id = rcId(race, FAMILY[cls]);
    assert.ok(CH.knownAbilities(c).includes(id), `${race} ${cls} has ${id}`);
    const A = ABILITIES[id], m = A.mods;
    if (m.when) continue; // conditional ones are checked with the right gear below
    const b = CH.passiveBreakdown(c).find((x) => x.id === id);
    assert.ok(b.active && b.diffs.length + b.resist.length > 0, `${race} ${cls}: ${A.name} shows an effect (${JSON.stringify(b.diffs)})`);
  }
  const c = make('dwarf', 'fighter');
  CH.addClassLevel(c, 'mage', true);
  const r = CH.knownAbilities(c).filter((x) => x.startsWith('rc_'));
  assert.deepEqual(new Set(r), new Set(['rc_dwarf_martial', 'rc_dwarf_arcane']), 'one feature per family');
});

test('gear-bound features switch on with the gear', () => {
  const ranger = make('goblin', 'ranger');
  const off = CH.passiveBreakdown(ranger).find((x) => x.id === 'rc_goblin_hunter');
  assert.equal(off.active, false);
  ranger.equip.main = 'shortbow';
  assert.ok(CH.passiveBreakdown(ranger).find((x) => x.id === 'rc_goblin_hunter').active);
  assert.ok(unitFromChar(ranger, 'ally').traits.has('ambush'), 'a goblin archer starts the fight hidden');
  assert.ok(!unitFromChar(make('human', 'ranger'), 'ally').traits.has('ambush'));
  const sk = make('skeleton', 'warrior');
  sk.equip.main = 'handaxe_iron';
  assert.ok(!unitFromChar(sk, 'ally').traits.has('block'));
  sk.equip.off = 'wooden_shield';
  assert.ok(unitFromChar(sk, 'ally').traits.has('block'), 'skeleton warriors block like the old phalanx');
});

test('features give battle traits a class does not have by itself', () => {
  assert.ok(unitFromChar(make('dwarf', 'warrior'), 'ally').traits.has('guardstance'));
  assert.ok(!unitFromChar(make('human', 'warrior'), 'ally').traits.has('guardstance'));
  assert.ok(unitFromChar(make('orc', 'mage'), 'ally').traits.has('fury'), 'an orc mage builds Fury');
  assert.ok(unitFromChar(make('goblin', 'fighter'), 'ally').traits.has('slippery'));
  assert.ok(unitFromChar(make('insectoid', 'fighter'), 'ally').traits.has('deflect'));
});

test('damage features: a demon mage\'s fire, an angel soldier against the undead', () => {
  const demon = unitFromChar(make('demon', 'mage', { int: 16 }), 'ally'), human = unitFromChar(make('human', 'mage', { int: 16 }), 'ally');
  const g = unitFromMonster('goblin', 'enemy', { lvl: 3 });
  const b = field([place(demon, 1, 1), place(human, 1, 3)], [place(g, 5, 2)]);
  const fire = { ...ABILITIES.magic_arrow, dtype: 'fire' };
  assert.ok(Math.abs(b.attackCalc(demon, g, fire).mult - b.attackCalc(human, g, fire).mult - 0.15) < 0.01 + (demon.s.atkPct || 0));
  const angel = unitFromChar(make('angel', 'fighter'), 'ally'), man = unitFromChar(make('human', 'fighter'), 'ally');
  const sk = unitFromMonster('skeleton', 'enemy', { lvl: 3 });
  const b2 = field([place(angel, 2, 3), place(man, 2, 5)], [place(sk, 3, 3)]);
  const from = (u) => { u.x = 2; u.z = 3; return b2.attackCalc(u, sk, ABILITIES.attack).mult; }; // the same square, so flanking is equal
  assert.ok(Math.abs(from(angel) - from(man) - 0.15) < 1e-9, 'an angel hits the undead 15% harder');
  const gob = unitFromMonster('goblin', 'enemy', { lvl: 3 }); b2.add(place(gob, 3, 2));
  const at = (u) => { u.x = 2; u.z = 2; return b2.attackCalc(u, gob, ABILITIES.attack).mult; };
  assert.ok(Math.abs(at(angel) - at(man)) < 1e-9, 'but a goblin no harder than a human would');
});

test('a Zombie Cleric prays with negative energy; a Human Cleric with life', () => {
  const z = make('zombie', 'cleric'), h = make('human', 'cleric');
  for (let i = 0; i < 9; i++) { CH.addClassLevel(z, 'cleric', true); CH.addClassLevel(h, 'cleric', true); }
  const zk = CH.knownAbilities(z), hk = CH.knownAbilities(h);
  for (const [life, death] of Object.entries(ENERGY.death.swap)) {
    if (!hk.includes(life)) continue;
    assert.ok(zk.includes(death) && !zk.includes(life), `${life} becomes ${death}`);
  }
  assert.ok(zk.includes('dark_mending') && zk.includes('unholy_smite') && zk.includes('desecrate') && zk.includes('rebuke_life'));
  assert.ok(hk.includes('light_healing') && hk.includes('holy_smite'));
  assert.equal(startingKit('zombie', 'cleric').equip.acc1, 'dark_symbol');
  assert.equal(startingKit('human', 'cleric').equip.acc1, 'holy_symbol');
});

test('in battle: dark mending mends the undead and withers the living; light healing does the opposite', () => {
  const zc = unitFromChar(make('zombie', 'cleric'), 'ally'), zb = unitFromChar(make('skeleton', 'fighter'), 'ally'), hm = unitFromChar(make('human', 'fighter'), 'ally');
  const hc = unitFromChar(make('human', 'cleric'), 'ally');
  const gob = unitFromMonster('goblin', 'enemy', { lvl: 3 });
  const b = field([place(zc, 2, 2), place(zb, 3, 2), place(hm, 2, 4), place(hc, 1, 1)], [place(gob, 4, 3)]);
  for (const u of [zc, zb, hm, hc]) { u.mp = 99; u.hp = Math.round(u.maxHp / 2); }
  const cast = (u, id, t) => { b.cur = u; u.acted = false; u.cds = {}; return b.act(u, id, t.x, t.z); };
  let h0 = zb.hp; cast(zc, 'dark_mending', zb); assert.ok(zb.hp > h0, 'heals the skeleton');
  h0 = gob.hp; cast(zc, 'dark_mending', gob); assert.ok(gob.hp < h0, 'withers the goblin');
  h0 = hm.hp; cast(zc, 'dark_mending', hm); assert.ok(hm.hp < h0, 'and would wither a living friend too');
  assert.match(b.forecast(zc, hm, 'dark_mending').notes.join(), /withers the living/, 'the preview warns');
  h0 = zb.hp; cast(hc, 'light_healing', zb); assert.ok(zb.hp < h0, 'a human cleric\'s heal burns the skeleton');
  h0 = hm.hp; cast(hc, 'light_healing', hm); assert.ok(hm.hp > h0);
  // unholy smite mends an undead foe, holy smite burns it
  const sk = place(unitFromMonster('skeleton', 'enemy', { lvl: 3 }), 6, 6);
  b.add(sk); sk.hp = Math.round(sk.maxHp / 2);
  h0 = sk.hp; b.damage(sk, 10, 'negative', zc, {}); assert.ok(sk.hp >= h0, 'negative energy does not hurt the dead');
});

test('Desecrate mends your undead and withers living foes; Consecrate burns undead friends', () => {
  const zc = unitFromChar(make('zombie', 'cleric'), 'ally'), gob = unitFromMonster('goblin', 'enemy', { lvl: 3 });
  const b = field([place(zc, 3, 3)], [place(gob, 4, 3)]);
  zc.hp = Math.round(zc.maxHp / 2);
  b.addGround([[3, 3], [4, 3]], 'unholy', 3, zc);
  const z0 = zc.hp, g0 = gob.hp;
  b.hazard(zc, b.groundAt(3, 3), false); b.hazard(gob, b.groundAt(4, 3), false);
  assert.ok(zc.hp > z0 && gob.hp < g0);
  b.addGround([[3, 3]], 'holy', 3, zc);
  const z1 = zc.hp; b.hazard(zc, b.groundAt(3, 3), false);
  assert.ok(zc.hp < z1, 'holy ground burns a zombie whoever laid it');
});

test('Rebuke Life spares the undead and constructs; Turn Undead hits only the undead', () => {
  const zc = unitFromChar(make('zombie', 'cleric'), 'ally');
  const gob = unitFromMonster('goblin', 'enemy', { lvl: 3 }), sk = unitFromMonster('skeleton', 'enemy', { lvl: 3 });
  const b = field([place(zc, 3, 3)], [place(gob, 4, 3), place(sk, 3, 4)]);
  zc.mp = 99; b.cur = zc;
  const g0 = gob.hp, s0 = sk.hp;
  b.act(zc, 'rebuke_life', zc.x, zc.z);
  assert.ok(gob.hp < g0 && sk.hp === s0);
  // a human cleric's Turn Undead is the mirror image
  const hc = unitFromChar(make('human', 'cleric'), 'ally'), gob2 = unitFromMonster('goblin', 'enemy', { lvl: 3 }), sk2 = unitFromMonster('skeleton', 'enemy', { lvl: 3 });
  const b2 = field([place(hc, 3, 3)], [place(gob2, 4, 3), place(sk2, 3, 4)]);
  hc.mp = 99; hc.abilities.push('turn_undead'); b2.cur = hc;
  const g1 = gob2.hp, s1 = sk2.hp;
  b2.act(hc, 'turn_undead', hc.x, hc.z);
  assert.ok(gob2.hp === g1 && sk2.hp < s1);
});

test('a demon priest calls hellfire, and demons and angels count as what they are', () => {
  const d = make('demon', 'cleric');
  for (let i = 0; i < 9; i++) CH.addClassLevel(d, 'cleric', true);
  const k = CH.knownAbilities(d);
  assert.ok(k.includes('hellfire_smite') && k.includes('desecrate') && k.includes('hellfire_burst') && !k.includes('holy_smite'));
  assert.equal(ABILITIES.hellfire_smite.dtype, 'fire');
  assert.ok(k.includes('light_healing'), 'life energy still mends a living demon');
  assert.ok(unitFromChar(d, 'ally').tags.includes('demon'));
  assert.ok(unitFromChar(make('angel', 'cleric'), 'ally').tags.includes('angel'));
  assert.ok(unitFromChar(make('automaton', 'fighter'), 'ally').tags.includes('construct'));
});

test('the battle AI heals the right side of the grave', () => {
  const zc = unitFromChar(make('zombie', 'cleric', { wis: 16 }), 'ally', { controlled: false }), zb = unitFromChar(make('skeleton', 'fighter'), 'ally', { controlled: false });
  const hm = unitFromChar(make('human', 'fighter'), 'ally', { controlled: false });
  // a foe too tough to finish with one spell, so mending is the better use of the turn
  const gob = unitFromMonster('ogre', 'enemy', { lvl: 9 });
  const b = field([place(zc, 2, 3), place(zb, 3, 3), place(hm, 3, 5)], [place(gob, 10, 8)]);
  zc.mp = 99; zb.hp = Math.round(zb.maxHp * 0.3); hm.hp = Math.round(hm.maxHp * 0.3);
  const before = { zb: zb.hp, hm: hm.hp };
  b.cur = zc; zc.moved = false; zc.acted = false;
  b.runAI(zc);
  assert.ok(hm.hp >= before.hm, 'never withers its living friend');
  assert.ok(zb.hp > before.zb, 'mends the hurt skeleton');
});

test('race traits that were only words now work', () => {
  const elf = make('elf', 'ranger');
  assert.equal(CH.derived(elf, { forest: true }).eva - CH.derived(elf).eva, 10, 'elves are harder to hit among the trees');
  const gob = unitFromChar(make('goblin', 'thief'), 'ally'), man = unitFromChar(make('human', 'thief'), 'ally');
  const t = unitFromMonster('goblin', 'enemy', { lvl: 3 });
  const b = field([place(gob, 2, 2), place(man, 2, 6)], [place(t, 3, 3)]);
  t.fx = 1; t.fz = 1; // facing away from both
  const mg = b.attackCalc(gob, t, ABILITIES.attack, true).mult, mh = b.attackCalc(man, t, ABILITIES.attack, true).mult;
  assert.ok(mg - mh >= 0.15 - 1e-9, `goblin sneak attacks +15% (${mg} vs ${mh})`);
});

// Every undead race channels negative energy, not only the ones first listed: a Death Knight or Ghost Cleric's
// own healing used to be life energy and burn it (Light Healing took 42 HP off a level-10 Death Knight).
test('every undead race heals with negative energy, and its healing mends it', async () => {
  const { RACES } = await import('../js/data/races.js');
  const flat = () => ({ w: 13, h: 11, ox: 0, oz: 0, height: new Int16Array(143).fill(20), blocked: new Uint8Array(143), water: new Uint8Array(143), blockH: new Float32Array(143) });
  const undead = Object.keys(RACES).filter((r) => RACES[r].undead);
  assert.ok(undead.includes('death_knight') && undead.includes('ghost'));
  for (const race of undead) {
    assert.equal(CH.energyOf(race)?.name, 'Negative energy', race);
    const c = CH.newCharacter({ fixedKit: true, name: 'x', race, cls: 'cleric', attrs: { str: 10, dex: 10, con: 12, int: 10, wis: 16, cha: 10 } });
    for (let i = 0; i < 9; i++) { c.pendingLevels = 1; CH.addClassLevel(c, 'cleric'); }
    const k = CH.knownAbilities(c);
    assert.ok(k.includes('dark_mending') && !k.includes('light_healing'), `${race}: ${k.join(',')}`);
    const u = unitFromChar(c, 'ally'); u.x = 3; u.z = 5;
    const e = unitFromMonster('goblin', 'enemy'); e.x = 10; e.z = 5;
    const b = new Battle({ grid: flat(), seed: 3, allies: [u], enemies: [e], inv: [] });
    u.hp = Math.round(u.maxHp / 2); const h0 = u.hp;
    b.cur = u; b.startTurn(u); u.acted = false; u.mp = u.maxMp;
    b.act(u, 'dark_mending', u.x, u.z);
    assert.ok(u.hp > h0, `${race}: its own healing mends it (${h0} -> ${u.hp})`);
  }
});

test('no healing an undead can learn burns it: every class and tome heal has a negative-energy form', async () => {
  const { ABILITIES } = await import('../js/data/abilities.js');
  const { CLASSES } = await import('../js/data/classes.js');
  // what a job grants, and every tiered spell (tomes and scrolls teach those); racial classes of living races and
  // items keep their own light, and say so
  const learnable = new Set(Object.values(ABILITIES).length ? Object.keys(ABILITIES).filter((id) => ABILITIES[id].tier) : []);
  // (a class no undead can take, like the humans' Spiritualist, is not theirs to learn from)
  const undead = ['vampire', 'skeleton', 'zombie', 'dullahan', 'death_knight', 'ghost'];
  for (const [k, cl] of Object.entries(CLASSES)) if (!cl.racial && undead.some((r) => CH.classAllowed(r, k))) for (const ids of Object.values(cl.grants || {})) ids.forEach((id) => learnable.add(id));
  // a kin's own rolled skills reach only that kin (data/rolls.js): an angel's touch is not an undead's to learn
  const { KIN_SKILLS } = await import('../js/data/roll_kin.js');
  const { KIN_POOLS, RACE_POOLS, kinOf } = await import('../js/data/rolls.js');
  const theirs = new Set(undead.flatMap((r) => [...Object.values(KIN_POOLS[kinOf(r)] || {}), ...Object.values(RACE_POOLS[r] || {})].flat()));
  for (const id of Object.keys(KIN_SKILLS)) if (!theirs.has(id)) learnable.delete(id);
  // (a cleric's faint spells of the other energy are that on purpose: tests/energy_ai.test.mjs)
  const heals = [...learnable].filter((id) => ABILITIES[id]?.kind === 'heal' && !ABILITIES[id].revive && !ABILITIES[id].otherEnergy && !['negative', 'spirit', 'none'].includes(ABILITIES[id].energy));
  const other = Object.keys(ABILITIES).filter((id) => ABILITIES[id].otherEnergy);
  assert.deepEqual(other.sort(), ['faint_cure', 'faint_dark_cure', 'faint_dark_mending', 'faint_light'], 'only the faint heals are of the other energy');
  for (const id of ['faint_dark_mending', 'faint_dark_cure']) assert.ok(!ABILITIES[CH.raceSwap({ race: 'death_knight' }, id)].energy, `an undead cleric's ${id} is life energy, for its living friends`);
  assert.ok(heals.includes('light_healing') && heals.includes('heavy_recover') && heals.includes('lay_on_hands'));
  for (const id of heals) {
    const f = CH.raceSwap({ race: 'death_knight' }, id);
    assert.equal(ABILITIES[f]?.energy, 'negative', `${id} becomes ${f}, which must be negative energy`);
    if (ABILITIES[id].school === 'divine' && f !== 'purge') assert.ok(ABILITIES[f].power >= ABILITIES[id].power * 0.9, `${f} is no weaker than ${id}`);
  }
  // a Shaman's Spirit Mend is neither: spirits mend the living and the dead, in battle and out of it
  assert.equal(ABILITIES.spirit_mend.energy, 'spirit');
});

test('a ward against negative energy never stops it mending the undead', async () => {
  const { ITEMS } = await import('../js/data/items.js');
  const dk = CH.newCharacter({ fixedKit: true, name: 'x', race: 'death_knight', cls: 'shaman', attrs: { str: 12, dex: 10, con: 14, int: 10, wis: 16, cha: 8 } });
  assert.equal(CH.derived(dk).resist.negative, -1, 'a Death Knight is mended in full by negative energy');
  for (const id of ['necroplasmic_mantle', 'aegis_dawn']) {
    const slot = ITEMS[id].slot;
    assert.ok(slot in dk.equip, slot);
    const was = dk.equip[slot]; dk.equip[slot] = id;
    assert.equal(CH.derived(dk).resist.negative, -1, `${id} on a Death Knight`);
    dk.equip[slot] = was;
  }
  assert.ok(CH.knownAbilities(dk).includes('spirit_ward'));
  assert.equal(CH.derived(dk).resist.negative, -1, 'Spirit Ward on a Death Knight Shaman');
  const man = CH.newCharacter({ fixedKit: true, name: 'y', race: 'human', cls: 'shaman', attrs: { str: 12, dex: 10, con: 14, int: 10, wis: 16, cha: 8 } });
  assert.equal(CH.derived(man).resist.negative, 0.75, 'on the living, Spirit Ward still takes a quarter off');
});

test('the Necromancer\'s "or be undead" means every undead race', async () => {
  const { RACES } = await import('../js/data/races.js');
  const { CLASSES } = await import('../js/data/classes.js');
  const alt = CLASSES.necromancer.req.find((r) => r.anyOf).anyOf.find((r) => r.race).race;
  for (const r of Object.keys(RACES)) assert.equal(alt.includes(r), !!RACES[r].undead, r);
});
