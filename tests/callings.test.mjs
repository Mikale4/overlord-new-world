// Racial classes by job: a racial class's abilities take the form of your calling, the kind of job you have the
// most levels in. A Vampire Fighter, a Vampire Mage and a Vampire Cleric get different things from the same
// Vampire levels, and the form follows the build as it changes.
import './old_classes.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES } from '../js/data/classes.js';
import { ABILITIES } from '../js/data/abilities.js';
import { FORMS, FORM_OF, CALLING_ORDER, GUN_FORMS, GUN_FORM_OF } from '../js/data/callings.js';
import { poolFor } from '../js/data/rolls.js';
import * as CH from '../js/rpg/character.js';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';

// (fixedKit: one who learns each class's own skills, not a roll among three: these are the forms of those skills; a
// rolled racial level is checked in tests/rolls.test.mjs)
const make = (race, cls, attrs = {}) => CH.newCharacter({ name: `${race} ${cls}`, race, cls, attrs: { str: 14, dex: 14, con: 12, int: 14, wis: 14, cha: 12, ...attrs }, fixedKit: true });
const grid = (w = 11, h = 9) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const CLS = { steel: 'fighter', shadow: 'thief', arcane: 'mage', divine: 'cleric', nature: 'druid' };
const racialGrants = () => new Set(Object.values(CLASSES).filter((c) => c.racial).flatMap((c) => Object.values(c.grants || {}).flat()));

test('every racial ability with forms has one per calling or keeps its own shape, all described', () => {
  const granted = racialGrants();
  for (const [base, forms] of Object.entries(FORM_OF)) {
    assert.ok(ABILITIES[base] && granted.has(base), `${base} is a racial class ability`);
    const names = new Set([ABILITIES[base].name]);
    for (const [cal, id] of Object.entries(forms)) {
      const A = ABILITIES[id];
      assert.ok(CALLING_ORDER.includes(cal) && A && A.formOf === base && A.calling === cal, id);
      assert.ok(A.desc.length > 60, `${id} is described`);
      names.add(A.name);
    }
    assert.equal(names.size, Object.keys(forms).length + 1, `${base}: every form has its own name`);
    assert.ok(Object.keys(forms).length >= 2, `${base} changes for at least two callings`);
  }
  // every racial-school ability a racial class grants has forms
  for (const id of granted) if (ABILITIES[id]?.school === 'racial') assert.ok(FORM_OF[id], `${id} has calling forms`);
});

test('the same Vampire levels give five different vampires', () => {
  const sets = CALLING_ORDER.map((cal) => {
    const c = make('vampire', CLS[cal]);
    c.classes.vampire = 5;
    assert.equal(CH.callingOf(c), cal);
    return CH.knownAbilities(c).filter((id) => ABILITIES[id].formOf || FORM_OF[id]).sort().join(',');
  });
  assert.equal(new Set(sets).size, 5, sets.join(' | '));
  const f = make('vampire', 'fighter'), m = make('vampire', 'mage'), cl = make('vampire', 'cleric');
  for (const c of [f, m, cl]) c.classes.vampire = 1;
  assert.ok(CH.knownAbilities(f).includes('rend_and_drink') && !CH.knownAbilities(f).includes('blood_drain'));
  assert.ok(CH.knownAbilities(m).includes('blood_bolt'));
  assert.ok(CH.knownAbilities(cl).includes('blood_rite'));
});

test('your calling is the kind of job you have most levels in; racial levels do not count; ties go to the first', () => {
  const c = make('vampire', 'fighter');
  CH.addClassLevel(c, 'vampire', true); CH.addClassLevel(c, 'vampire', true); CH.addClassLevel(c, 'vampire', true);
  assert.equal(CH.callingOf(c), 'steel', 'three Vampire levels do not outweigh one Fighter level');
  CH.addClassLevel(c, 'mage', true);
  assert.equal(CH.callingOf(c), 'steel', 'a tie stays with the job you took first');
  c.pendingLevels = 1;
  const r = CH.addClassLevel(c, 'mage');
  assert.deepEqual(r.calling, { from: 'steel', to: 'arcane' }, 'the level-up says the calling changed');
  assert.ok(r.newAbilities.includes('blood_bolt'), 'and the new form counts as learned');
  assert.ok(!CH.knownAbilities(c).includes('rend_and_drink'), 'the old form is gone');
  // job families group into callings: rogues and rangers together
  const t = make('goblin', 'thief'); t.classes.ranger = 2; t.classes.fighter = 2; t.classes.goblin_kin = 1;
  assert.equal(CH.callingOf(t), 'shadow');
  assert.ok(CH.knownAbilities(t).includes('cheap_shot'));
});

test('job abilities a racial class grants keep their shape', () => {
  const c = make('skeleton', 'mage');
  c.classes = { mage: 2, skeleton: 3, skeleton_mage: 3 };
  const k = CH.knownAbilities(c);
  assert.ok(k.includes('touch_of_undeath') && k.includes('fear'), 'Skeleton Mage spells are the same for everyone');
  assert.ok(k.includes('rune_bones') && k.includes('deathless_mind'), 'but the skeleton\'s own abilities follow the calling');
});

test('every active form works in battle for a character of its calling', () => {
  const bad = [];
  for (const [, calling, id, a] of FORMS) {
    if (a.kind === 'passive') continue;
    const c = make('human', CLS[calling]);
    c.equip.main = calling === 'shadow' ? 'dagger_iron' : calling === 'steel' ? 'longsword_iron' : 'staff';
    const u = unitFromChar(c, 'ally'), f = unitFromChar(make('human', 'fighter'), 'ally'), g = unitFromMonster('ogre', 'enemy', { lvl: 6 });
    u.abilities.push(id); u.mp = u.sp = 99;
    const b = new Battle({ grid: grid(), seed: 5, allies: [u, f], enemies: [g], inv: [] });
    u.x = 4; u.z = 4; u.fx = 1; u.fz = 0; f.x = 4; f.z = 5; g.x = a.charge ? 7 : 5; g.z = 4; g.fx = -1; g.fz = 0;
    f.hp = Math.round(f.maxHp / 2); u.hp = Math.round(u.maxHp / 2);
    const tgt = a.target === 'self' ? u : a.target === 'ally' ? (a.range > 1 ? f : u) : g;
    b.cur = u;
    const why = b.canUse(u, id);
    const snap = () => JSON.stringify([u.hp, f.hp, g.hp, u.statuses.map((s) => s.id), f.statuses.map((s) => s.id), g.statuses.map((s) => s.id), u.x, u.z]);
    const s0 = snap();
    let ok = false;
    for (let i = 0; i < 6 && !ok; i++) { b.cur = u; u.acted = false; u.moved = false; u.cds = {}; b.act(u, id, tgt.x, tgt.z); ok = snap() !== s0; }
    if (why || !ok) bad.push(`${id}: ${why || 'did nothing'}`);
  }
  assert.deepEqual(bad, []);
});

test('every passive form changes the character sheet', () => {
  for (const [, calling, id, a] of FORMS) {
    if (a.kind !== 'passive') continue;
    const c = make('human', CLS[calling]);
    c.learned.push(id);
    const b = CH.passiveBreakdown(c).find((x) => x.id === id);
    assert.ok(b && b.active && (b.diffs.length + b.resist.length > 0 || CH.passiveEffectText(b)), `${id} shows an effect`);
  }
  const plain = make('human', 'fighter'), spurs = make('human', 'fighter');
  spurs.learned.push('bone_spurs');
  assert.equal(CH.derived(spurs).counter - CH.derived(plain).counter, 0.1);
});

test('Empowered raises spell damage and healing', () => {
  const c = make('vampire', 'cleric'); c.classes.vampire = 1;
  const u = unitFromChar(c, 'ally'), g = unitFromMonster('ogre', 'enemy', { lvl: 6 });
  const b = new Battle({ grid: grid(), seed: 5, allies: [u], enemies: [g], inv: [] });
  const p0 = b.spellPower(u, ABILITIES.dark_mending);
  b.applyStatus(u, u, 'empower', 1, 2, 0.25);
  assert.ok(Math.abs(b.spellPower(u, ABILITIES.dark_mending) - p0 * 1.25) < 1e-9);
  // a Blood Rite bite empowers the cleric
  u.x = 4; u.z = 4; g.x = 5; g.z = 4; u.statuses = []; u.sp = u.mp = 99; b.cur = u;
  b.act(u, 'blood_rite', g.x, g.z);
  assert.ok(u.statuses.some((s) => s.id === 'empower'));
});

test('the AI values what an attack does for you', () => {
  const c = make('vampire', 'cleric'); c.classes.vampire = 1;
  const u = unitFromChar(c, 'ally', { controlled: false }), g = unitFromMonster('goblin', 'enemy', { lvl: 3 });
  const b = new Battle({ grid: grid(), seed: 5, allies: [u], enemies: [g], inv: [] });
  u.x = 4; u.z = 4; g.x = 5; g.z = 4; u.mp = u.sp = 99; b.cur = u; u.moved = false; u.acted = false;
  b.runAI(u);
  assert.ok(u.acted, 'the vampire cleric acts');
});

// ---------------- Gun forms: a Gunner in a racial hunter line gets gun skills, not bow skills ----------------
const bowOnly = (id) => ABILITIES[id]?.requires?.weapon?.every((w) => w === 'bow');
const raceOfLine = (k) => { for (const r of CLASSES[k].req || []) { if (r.race) return r.race[0]; if (r.cls) return raceOfLine(r.cls); } return null; };

test('every bow skill a racial hunter line can roll has a gun form that needs a gun, with its own name and numbers', () => {
  const missing = [];
  for (const [k, cl] of Object.entries(CLASSES)) {
    if (!cl.racial || !(cl.req || []).some((r) => r.family?.includes('hunter'))) continue;
    for (const ids of Object.values(cl.grants || {})) for (const id of ids)
      for (const x of poolFor(raceOfLine(k), k, id, ABILITIES)) if (bowOnly(x) && !GUN_FORM_OF[x]) missing.push(`${k}: ${x}`);
  }
  assert.deepEqual(missing, []);
  const names = new Set(Object.values(ABILITIES).filter((a) => !a.gunOf).map((a) => a.name));
  for (const [base, id, a] of GUN_FORMS) {
    const A = ABILITIES[id];
    assert.ok(bowOnly(base), `${base} is a bow skill`);
    assert.ok(A && A.gunOf === base && A.requires.weapon.includes('gun') && !A.requires.weapon.includes('bow'), id);
    assert.ok(!names.has(A.name), `${id}: a name of its own`); names.add(A.name);
    assert.equal(A.kind, ABILITIES[base].kind, `${id}: the same kind of skill`);
    assert.ok(a.desc.includes(`${Math.round(a.power * 100)}%`) && a.desc.includes(`in place of ${ABILITIES[base].name}`), `${id}: its text`);
  }
});

test('a Gunner Frame Gunner gets a gun skill for Volley; a Ranger keeps Volley; mixed builds follow the most levels', () => {
  const a = make('automaton', 'gunner'); a.classes = { gunner: 4, automaton: 3, gunner_frame: 3 };
  let k = CH.knownAbilities(a);
  assert.ok(k.includes('grapeshot') && !k.includes('volley'), 'the automaton gunner fires Grapeshot');
  a.rolls = { 'gunner_frame:volley': 'barrage' };
  assert.ok(CH.knownAbilities(a).includes('rolling_fire'), 'a roll that landed on Barrage is Rolling Fire');
  assert.equal(CH.slotPick(a, 'gunner_frame', 'volley'), 'rolling_fire', 'and the level-up roll shows the gun form');
  const r = make('automaton', 'ranger'); r.classes = { ranger: 4, automaton: 3, gunner_frame: 3 };
  assert.ok(CH.knownAbilities(r).includes('volley') && !CH.knownAbilities(r).includes('grapeshot'), 'an automaton ranger keeps Volley');
  // a Birdman with both: the bow skills follow whichever has more levels, and a Ranger's own Volley never goes
  const b = make('birdman', 'ranger'); b.classes = { ranger: 7, gunner: 6, birdman: 3, sky_archer: 3 };
  k = CH.knownAbilities(b);
  assert.ok(!CH.huntsWithGun(b) && k.includes('raptors_eye') && k.includes('volley') && !k.includes('falcons_shot'));
  b.classes.gunner = 8;
  k = CH.knownAbilities(b);
  assert.ok(CH.huntsWithGun(b) && k.includes('falcons_shot') && k.includes('grapeshot'), 'more Gunner levels: gun forms');
  assert.ok(k.includes('volley'), 'the Ranger\'s own Volley (Ranger level 7) stays');
  b.classes.gunner = 7;
  assert.equal(CH.huntsWithGun(b), false, 'a tie goes to the one taken first');
  // Skeleton Archer's job skills too
  const s = make('skeleton', 'gunner'); s.classes = { gunner: 3, skeleton: 3, bone_archer: 3 };
  k = CH.knownAbilities(s);
  assert.ok(k.includes('bone_ball') && k.includes('unshaking_shot') && !k.includes('aimed_shot'));
});

test('every gun form works in battle with a gun in hand', () => {
  const bad = [];
  for (const [, id, a] of GUN_FORMS) {
    const c = make('human', 'gunner'); c.equip.main = 'musket_iron';
    const u = unitFromChar(c, 'ally'), g = unitFromMonster('ogre', 'enemy', { lvl: 6 });
    u.abilities.push(id); u.mp = u.sp = 99;
    const b = new Battle({ grid: grid(), seed: 5, allies: [u], enemies: [g], inv: [] });
    u.x = 2; u.z = 4; u.fx = 1; u.fz = 0; g.x = 5; g.z = 4; g.fx = -1; g.fz = 0;
    b.cur = u;
    const why = b.canUse(u, id);
    let ok = false;
    for (let i = 0; i < 6 && !ok; i++) { const h = g.hp; b.cur = u; u.acted = false; u.moved = false; u.cds = {}; b.act(u, id, g.x, g.z); ok = g.hp < h; }
    if (why || !ok) bad.push(`${id}: ${why || 'did nothing'}`);
    // and a bow in hand will not fire it
    const d = make('human', 'gunner'); d.equip.main = 'longbow';
    const v = unitFromChar(d, 'ally'); v.abilities.push(id); v.sp = 99;
    const b2 = new Battle({ grid: grid(), seed: 5, allies: [v], enemies: [unitFromMonster('ogre', 'enemy', { lvl: 6 })], inv: [] });
    b2.cur = v;
    if (!b2.canUse(v, id)) bad.push(`${id}: fires from a bow`);
  }
  assert.deepEqual(bad, []);
});
