// Named people look the same wherever they are drawn: in a battle (seeded by the unit), a scene (by the actor) or the
// world (by the record). A preset that leaves sex or hair to the seed would change them from one fight to the next.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS, randomLook } from '../js/render/models.js';
import { HAIR_STYLES } from '../js/render/folk.js';

const NAMED_MEN = ['momon', 'gazef', 'nigun', 'khajit', 'brain', 'sebas', 'climb'];

test('named men are always drawn as men, with the same hair', () => {
  for (const k of NAMED_MEN) {
    const p = PRESETS[k], looks = Array.from({ length: 60 }, (_, i) => randomLook('seed' + i, p.race, p));
    assert.ok(looks.every((L) => L.sex === 'm'), k + ' drawn as a woman');
    assert.equal(new Set(looks.map((L) => L.hairStyle)).size, 1, k + "'s hair changes with the seed");
  }
});

test("Gazef's canon look: short black hair, black eyes, a dark lined face, a beard, a heavy build", () => {
  const L = randomLook('u17', 'human', PRESETS.gazef);
  assert.equal(HAIR_STYLES.m[L.hairStyle], 'short');
  assert.equal(L.hair, 0x141414);
  assert.equal(L.eyes, 0x141414);
  assert.equal(L.lines, true);
  assert.equal(L.beard, 'short');
  assert.equal(L.build, 'stocky');
  assert.equal(L.armor, 'plate');
  // sun-darkened: darker than the townsfolk's lightest skins
  const lum = (c) => ((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11;
  assert.ok(lum(L.skin) < lum(0xe8b894) - 30);
  assert.equal(HAIR_STYLES.m[PRESETS.sebas.hairStyle], 'swept');
});
