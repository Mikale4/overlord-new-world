// The mountain, hill and forest peoples (data/races.js): troll, beastman, bafolk, birdman, naga, frost giant, quagoa and
// zern. Each is playable from creation, has its own racial line and branches, and its body changes what it can do and
// how it is drawn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RACES, RACE_ORDER } from '../js/data/races.js';
import { CLASSES } from '../js/data/classes.js';
import { newCharacter, equipProblem, disguiseLevel } from '../js/rpg/character.js';
import { buildFolk } from '../js/render/folk.js';
import { RACE_LOOK, randomLook } from '../js/render/models.js';

const NEW = ['troll', 'beastman', 'bafolk', 'birdman', 'naga', 'frost_giant', 'quagoa', 'zern'];
const parts = (race, o = {}) => buildFolk(randomLook('r8', race, { sex: 'm', ...o }), RACE_LOOK[race]).data;

test('the eight peoples can be chosen at creation and each has a racial line of its own', () => {
  for (const race of NEW) {
    assert.ok(RACE_ORDER.includes(race) && RACES[race], race);
    for (const k of RACES[race].racial) assert.ok(CLASSES[k] && CLASSES[k].racial, `${race}: ${k}`);
    const c = newCharacter({ name: 'x', race, cls: 'fighter', isPlayer: true });
    assert.equal(c.race, race);
  }
});

test('a naga has no feet to put boots on; everyone else can wear them', () => {
  const naga = newCharacter({ name: 'n', race: 'naga', cls: 'fighter', isPlayer: true }), troll = newCharacter({ name: 't', race: 'troll', cls: 'fighter', isPlayer: true });
  assert.match(equipProblem(naga, 'boots') || '', /no feet/);
  assert.equal(equipProblem(troll, 'boots'), null);
});

test('a serpent\'s body, wings and a giant\'s size are hard to hide under a disguise', () => {
  const c = (race) => { const x = newCharacter({ name: 'd', race, cls: 'thief', isPlayer: true }); x.equip.cloak = 'cloak'; x.equip.head = 'hood_mask'; x.equip.body = null; return x; };
  const ogre = disguiseLevel(c('ogre')), troll = disguiseLevel(c('troll'));
  assert.ok(ogre > 0.7 && troll < ogre, 'a troll\'s shape shows through a hood');
  for (const race of ['naga', 'birdman', 'frost_giant']) assert.ok(disguiseLevel(c(race)) < troll, race);
});

test('the bodies are drawn as they are: a naga\'s tail for legs, a birdman\'s wings and talons, a beastman\'s tail', () => {
  const naga = parts('naga');
  for (const n of ['thighL', 'thighR', 'shinL', 'shinR']) assert.ok(!naga.parts[n], `a naga has no ${n}`);
  assert.ok(naga.parts.tail && naga.pivots.tail[1] === 'hips', 'the serpent body hangs from the hips');
  assert.ok(parts('birdman').parts.wingL && parts('birdman').parts.wingR, 'a birdman has wings');
  assert.ok(parts('beastman').parts.tail && parts('bafolk').parts.tail, 'a beastman and a bafolk have tails');
  assert.ok(!parts('troll').parts.tail && !parts('troll').parts.wingL);
  // a frost giant is drawn the tallest of the eight, a quagoa the shortest
  const h = (race) => buildFolk(randomLook('h', race, { sex: 'm' }), RACE_LOOK[race]).data.r.top * buildFolk(randomLook('h', race, { sex: 'm' }), RACE_LOOK[race]).scale;
  const hs = Object.fromEntries(NEW.map((r) => [r, h(r)]));
  assert.equal(Object.entries(hs).sort((a, b) => b[1] - a[1])[0][0], 'frost_giant');
  assert.equal(Object.entries(hs).sort((a, b) => a[1] - b[1])[0][0], 'quagoa');
});
