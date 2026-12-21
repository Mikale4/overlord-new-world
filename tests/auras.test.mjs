// Auras: what someone's aura shows is decided by level steps, class kinds, karma, mastered classes and World Items
import test from 'node:test';
import assert from 'node:assert/strict';
import { auraTier, kindOfClass, auraKind, karmaAura, masteredClasses, AURA_KINDS, auraOptions, flameShape } from '../js/render/auras.js';
import { CLASSES } from '../js/data/classes.js';

test('the aura changes shape at 45, 60, 75, 90 and 100', () => {
  assert.deepEqual([29, 30, 44, 45, 59, 60, 74, 75, 89, 90, 99, 100].map(auraTier), [0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5]);
});

test('classes have kinds of aura, and every class gets one that exists', () => {
  assert.equal(kindOfClass('fighter'), 'flame');
  assert.equal(kindOfClass('monk'), 'ki');
  assert.equal(kindOfClass('bard'), 'song');
  assert.equal(kindOfClass('assassin'), 'shadow');
  assert.equal(kindOfClass('necromancer'), 'death');
  assert.equal(kindOfClass('frost_giant'), 'frost');
  assert.equal(kindOfClass('storm_caller'), 'storm');
  assert.equal(kindOfClass('demon'), 'infernal');
  assert.equal(kindOfClass('dragon_lord'), 'dragon');
  assert.equal(kindOfClass('gunner'), 'spark');
  assert.equal(kindOfClass('cleric'), 'divine');
  assert.equal(kindOfClass('mage'), 'arcane');
  for (const id of Object.keys(CLASSES)) assert.ok(AURA_KINDS[kindOfClass(id)], id);
});

test('the kind is the one most of your class levels are', () => {
  assert.equal(auraKind({ classes: { fighter: 15, mage: 15, elementalist: 20 } }), 'arcane');
  assert.equal(auraKind({ classes: { cleric: 15, monk: 15, fighter: 30 } }), 'flame');
});

test('karma at its ends shows: saint, good, evil, fiend', () => {
  assert.deepEqual([1000, 500, 499, 150, 149, 0, -149, -150, -499, -500, -1000].map(karmaAura),
    ['saint', 'saint', 'good', 'good', null, null, null, 'evil', 'evil', 'fiend', 'fiend']);
});

test('a class counts as mastered at its last level', () => {
  const max = CLASSES.fighter.max;
  assert.deepEqual(masteredClasses({ classes: { fighter: max, mage: CLASSES.mage.max - 1 } }), ['fighter']);
  assert.deepEqual(masteredClasses({}), []);
});

test('the aura settings exist, with Flame and everything shown by default', () => {
  const o = Object.fromEntries(auraOptions.map(([k, , c, d]) => [k, { c, d }]));
  assert.deepEqual(o.auraStyle.c, ['Flame', 'Dynamic', 'Classic']);
  assert.equal(o.auraStyle.d, 'Flame');
  assert.equal(o.auraLayers.d, 'Everything');
  assert.equal(o.auraMotion.d, 'Flowing');
});

test('the flame climbs the body and lengthens with the level, past the head from 75, embers from 90', () => {
  const L = [30, 45, 60, 75, 90, 100].map(flameShape);
  for (let i = 1; i < L.length; i++) { assert.ok(L[i].reach >= L[i - 1].reach); assert.ok(L[i].len > L[i - 1].len); }
  assert.ok(L[0].reach < 0.5, 'at 30 it stays low on the body');
  assert.ok(L[5].reach <= 0.95);
  assert.deepEqual(L.map((x) => x.tall), [false, false, false, true, true, true]);
  assert.deepEqual(L.map((x) => x.embers), [false, false, false, false, true, true]);
});

test('every kind of power has the colours its flame needs', () => {
  for (const [k, K] of Object.entries(AURA_KINDS)) {
    assert.equal(K.col.length, 2, k);
    if (K.fire) assert.equal(K.fire.length, 3, k);
  }
});
