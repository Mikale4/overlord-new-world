// True Vampire: one level, opened only with Vampire, Blood Knight, Blood Magus and Night Stalker at max. It brings
// Daywalker (no sunlight weakness) and True Immortality (once a battle it rises from death with full HP, but no
// spells, scrolls or active skills after that).
import './old_classes.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { ABILITIES } from '../js/data/abilities.js';
import { CLASSES } from '../js/data/classes.js';

const LINE = ['vampire', 'true_vampire', 'blood_knight', 'blood_magus', 'night_stalker'];
const grid = (w = 13, h = 11) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
// a vampire who has taken the line: Vampire 5, True Vampire 5, and the three branches (with the jobs that open them)
function vampire(short = null) {
  const c = CH.newCharacter({ name: 'Vamp', race: 'vampire', cls: 'fighter', isPlayer: true, rollSeed: 4242, attrs: { str: 14, dex: 12, con: 12, int: 12, wis: 10, cha: 12 } });
  for (const [k, n] of [['fighter', 2], ['mage', 3], ['thief', 3]]) for (let i = 0; i < n; i++) CH.addClassLevel(c, k, true);
  for (const k of LINE) for (let i = (c.classes[k] || 0); i < CLASSES[k].max - (k === short ? 1 : 0); i++) CH.addClassLevel(c, k, true);
  CH.restore(c);
  return c;
}
function battle(u, e) {
  const b = new Battle({ grid: grid(), seed: 7, allies: [u], enemies: [e], inv: [] });
  u.x = 4; u.z = 5; e.x = 5; e.z = 5; b.cur = u; b.events.length = 0;
  return b;
}

test('the vampire line is the five vampire racial classes', () => {
  assert.deepEqual(CH.racialLine('vampire').sort(), [...LINE].sort());
  for (const id of ['daywalker', 'true_immortality']) {
    assert.equal(ABILITIES[id].kind, 'passive');
    assert.match(ABILITIES[id].desc, /^True Vampire \(the vampire's last racial class/);
  }
});

test('True Vampire is one level, and opens only when the other four are all at max', () => {
  assert.equal(CLASSES.true_vampire.max, 1);
  for (const k of ['vampire', 'blood_knight', 'blood_magus', 'night_stalker']) {
    const c = vampire(k); c.classes.true_vampire = 0;
    const st = CH.classStatus(c, 'true_vampire');
    assert.equal(st.ok, false, `locked with ${k} one short`);
  }
  const c = vampire('true_vampire');
  assert.equal(c.classes.true_vampire || 0, 0);
  assert.equal(CH.classStatus(c, 'true_vampire').ok, true, 'open with all four at max');
  c.pendingLevels = 1;
  assert.ok(CH.addClassLevel(c, 'true_vampire'));
  assert.equal(CH.classStatus(c, 'true_vampire').maxed, true, 'and maxed at its one level');
  assert.ok(CH.knownAbilities(c).includes('true_immortality'));
});

test('an older save with True Vampire over 1 gets the extra levels back to choose again', () => {
  const c = vampire();
  const total = CH.totalLevel(c), str = c.grow.str;
  c.classes.true_vampire = 5; c.grow.str += 0.6 * 4;
  const was = c.pendingLevels || 0;
  assert.equal(CH.trimTrueVampire(c), 4);
  assert.equal(c.classes.true_vampire, 1);
  assert.equal(c.pendingLevels, was + 4);
  assert.equal(CH.totalLevel(c), total);
  assert.ok(Math.abs(c.grow.str - str) < 1e-9, 'the growth those levels gave goes with them');
  assert.equal(CH.trimTrueVampire(c), 0, 'once');
});

test('one level short of the whole line gives neither passive; the whole line gives both', () => {
  for (const k of LINE) {
    const c = vampire(k);
    assert.equal(CH.lineMastered(c, 'vampire'), false, `${k} one short`);
    const known = CH.knownAbilities(c);
    assert.ok(!known.includes('daywalker') && !known.includes('true_immortality'));
  }
  const c = vampire();
  for (const k of LINE) assert.equal(c.classes[k], CLASSES[k].max);
  assert.ok(CH.lineMastered(c, 'vampire'));
  const known = CH.knownAbilities(c);
  assert.ok(known.includes('daywalker') && known.includes('true_immortality'));
  // another race can never master it
  const h = CH.newCharacter({ name: 'H', race: 'human', cls: 'fighter', rollSeed: 1 });
  h.classes = { ...c.classes };
  assert.equal(CH.lineMastered(h, 'vampire'), false);
});

test('Daywalker: no sunlight weakness by day, and the Sunlight spell cannot leave it weakened', () => {
  const short = vampire('night_stalker'), full = vampire();
  const ds = CH.derived(short, { sun: true }), dn = CH.derived(short, {});
  assert.equal(ds.sunWeak, true);
  assert.ok(ds.def < dn.def, 'the unmastered vampire still burns');
  const fs = CH.derived(full, { sun: true }), fn = CH.derived(full, {});
  assert.equal(fs.sunWeak, false);
  assert.equal(fs.def, fn.def);
  assert.ok(fs.immune.includes('sunweak'));
  assert.ok((fs.resist.holy || 1) > 1, 'holy still hurts');
  // in battle: no Sunlight weakness status at the start, and the Sunlight spell's weakness does not take
  const u = unitFromChar(full, 'ally', { ctx: { sun: true } }), e = unitFromMonster('bandit', 'enemy', { lvl: 5 });
  const b = battle(u, e);
  assert.ok(!u.statuses.some((s) => s.id === 'sunweak'));
  assert.ok(unitFromChar(short, 'ally', { ctx: { sun: true } }).statuses.some((s) => s.id === 'sunweak'), 'the unmastered one starts weakened');
  b.rng.chance = () => true; b.rng.float = () => 0;
  b.applyStatus(e, u, 'sunweak', 1, 3, 0);
  assert.ok(!u.statuses.some((s) => s.id === 'sunweak'));
});

test('True Immortality: dies once, rises with full HP, then only plain attacks; the second death is final', () => {
  const u = unitFromChar(vampire(), 'ally'), e = unitFromMonster('bandit', 'enemy', { lvl: 5 });
  const b = battle(u, e);
  assert.equal(u.immortal, 1);
  u.statuses.push({ id: 'poison', turns: 3, value: 5 });
  b.damage(u, u.hp + 50, 'true', e);
  assert.ok(u.alive, 'it rises');
  assert.equal(u.hp, u.maxHp);
  assert.ok(u.risen);
  assert.ok(!u.statuses.some((s) => s.id === 'poison'), 'what was on it died with it');
  assert.ok(b.events.some((ev) => ev.type === 'death' && ev.uid === u.uid));
  const rev = b.events.find((ev) => ev.type === 'revive' && ev.uid === u.uid);
  assert.ok(rev && rev.label === 'True Immortality' && rev.amount === u.maxHp);
  assert.equal(b.canUse(u, 'attack'), null, 'the plain attack is still there');
  const skills = u.abilities.filter((id) => id !== 'attack' && ABILITIES[id] && ABILITIES[id].kind !== 'passive');
  assert.ok(skills.length >= 5, 'a mastered vampire has plenty of skills to lose');
  for (const id of skills) assert.match(b.canUse(u, id) || '', /Risen/, id);
  assert.ok(u.passives.includes('true_immortality') || CH.knownAbilities(u.ref).includes('true_immortality'), 'passives stay');
  b.damage(u, u.hp + 50, 'true', e);
  assert.equal(u.alive, false, 'once a battle');
});

test('a vampire short of the line dies as anyone does; Longinus erases even a true immortal', () => {
  const s = unitFromChar(vampire('blood_magus'), 'ally'), e = unitFromMonster('bandit', 'enemy', { lvl: 5 });
  const b = battle(s, e);
  assert.equal(s.immortal, 0);
  b.damage(s, s.hp + 50, 'true', e);
  assert.equal(s.alive, false);
  const u = unitFromChar(vampire(), 'enemy'), a = unitFromMonster('bandit', 'ally', { lvl: 5 });
  const b2 = battle(a, u);
  b2.erase(a, u, 'longinus');
  assert.equal(u.alive, false, 'erased is not a death you rise from');
  assert.ok(!u.risen);
});
