// Children (rpg/family.js): who can have a child together, how a child grows, what they look like, the temple's
// orphans, and the routines of a baby and a youth (sim/npcs.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as FAM from '../js/rpg/family.js';
import * as LK from '../js/data/looks.js';
import { scheduleFor } from '../js/sim/npcs.js';

const p = (race, sex, name = 'X') => ({ race, sex, name });

test('a man and a woman of one people, or of humans and elves, can have a child; others adopt', () => {
  assert.deepEqual(FAM.conceivable(p('human', 'm'), p('human', 'f')), { carrier: 'b', race: 'human' });
  assert.deepEqual(FAM.conceivable(p('human', 'f'), p('human', 'm')), { carrier: 'a', race: 'human' });
  assert.equal(FAM.conceivable(p('human', 'm'), p('elf', 'f')).race, 'half_elf');
  assert.equal(FAM.conceivable(p('half_elf', 'f'), p('elf', 'm')).race, 'half_elf');
  assert.equal(FAM.conceivable(p('elf', 'm'), p('dark_elf', 'f')).race, 'dark_elf', 'the mother\'s people');
  assert.equal(FAM.conceivable(p('dwarf', 'm'), p('dwarf', 'f')).race, 'dwarf');
  assert.match(FAM.conceivable(p('human', 'm'), p('orc', 'f')).why, /too far apart/);
  assert.match(FAM.conceivable(p('human', 'f'), p('human', 'f')).why, /cannot have a child together/);
  assert.match(FAM.conceivable(p('vampire', 'm'), p('human', 'f')).why, /dead/);
  assert.match(FAM.conceivable(p('human', 'm'), p('skeleton', 'f', 'Bones')).why, /Bones/);
  assert.match(FAM.conceivable(p('automaton', 'm'), p('human', 'f')).why, /made/);
});

test('a child grows from a baby to a youth, changing size, routine and title', () => {
  const kid = { id: 'kin_1', name: 'Emma Lind', sex: 'f', born: 10, parents: ['player', 'n1'], look: { skin: 1 } };
  assert.equal(FAM.stageOf(kid, 10), 'baby');
  assert.equal(FAM.stageOf(kid, 29), 'baby');
  assert.equal(FAM.stageOf(kid, 30), 'child');
  assert.equal(FAM.stageOf(kid, 130), 'youth');
  const b = FAM.stageFields(kid, 'baby'), c = FAM.stageFields(kid, 'child'), y = FAM.stageFields(kid, 'youth');
  assert.equal(b.sched, 'baby'); assert.ok(b.look.baby && b.look.scale <= 0.72);
  assert.equal(c.sched, 'child'); assert.ok(!c.look.baby && c.look.scale <= 0.72, 'a child is drawn on the child\'s frame');
  assert.equal(y.sched, 'youth'); assert.ok(y.look.teen && !y.look.scale, 'a youth on the young person\'s');
  assert.equal(y.title, 'Your daughter');
  assert.ok(y.recruit && !b.recruit, 'only a youth can come on the road');
  assert.equal(b.look.skin, 1, 'the look is kept');
});

test('a baby stays home; a child plays in the street by day; a youth is about the town', () => {
  const at = (sched, h) => scheduleFor({ sched }, h, 3);
  for (const h of [0, 7, 14, 20, 23]) assert.equal(at('baby', h).act, 'sleep');
  for (const h of [9, 11, 16, 18]) assert.equal(at('baby', h).anchor, 'home');
  assert.equal(at('child', 12).act, 'play');
  assert.equal(at('youth', 12).act, 'wander');
  assert.equal(at('youth', 23).act, 'sleep');
  assert.equal(at('youth', 19).anchor, 'home');
});

test('a child takes after their parents, where their people can', () => {
  const mum = { skin: LK.skinsFor('human')[2], hair: LK.hairsFor('human')[4], eyes: LK.eyesFor('human')[1] };
  const dad = { skin: LK.skinsFor('human')[2], hair: LK.hairsFor('human')[4], eyes: LK.eyesFor('human')[1] };
  for (let s = 1; s < 20; s++) {
    const L = FAM.childLook('human', s % 2 ? 'm' : 'f', mum, dad, s);
    assert.equal(L.skin, mum.skin); assert.equal(L.hair, mum.hair); assert.equal(L.eyes, mum.eyes);
    for (const k of ['beard', 'scar', 'paint', 'earring', 'height', 'build']) assert.equal(L[k], undefined, k);
  }
  // a colour the child's people cannot have is not passed on
  const odd = { skin: 0x123456 };
  assert.ok(LK.skinsFor('human').includes(FAM.childLook('human', 'f', odd, odd, 5).skin));
});

test('the temple keeps a few orphans a week; one taken home is gone from the list', () => {
  const a = FAM.orphans('er_temple', 14), b = FAM.orphans('er_temple', 15);
  assert.ok(a.length >= 2 && a.length <= 4);
  assert.deepEqual(a, b, 'the same children all week');
  const c = FAM.orphans('er_temple', 14, [a[0].id]);
  assert.equal(c.length, a.length - 1);
  assert.ok(a.every((o) => o.name && o.race === 'human' && o.age >= 3));
  const names = FAM.nameChoices('f', 7, 6, ['Emma']);
  assert.equal(names.length, 6); assert.ok(!names.includes('Emma'));
});
