// Appearance options (data/looks.js): every choice the creation screens offer is drawn on the figure. A figure is built
// for each value of each row and the voxels must differ, so no option can be a name with nothing behind it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildFolk } from '../js/render/folk.js';
import { RACE_LOOK, randomLook as modelLook, LOOK_EXTRAS } from '../js/render/models.js';
import { RACE_ORDER } from '../js/data/races.js';
import * as LK from '../js/data/looks.js';

// a hash of every vertex and colour of the meshed figure
const sig = (sp) => {
  const b = buildFolk(sp, RACE_LOOK[sp.race] || RACE_LOOK.human);
  let h = 7;
  for (const n of Object.keys(b.data.parts).sort()) for (const g of [b.data.parts[n].lit, b.data.parts[n].glow]) if (g) for (const k of ['position', 'color']) { const a = g.attributes[k]?.array || []; h = (h * 31 + a.length) >>> 0; for (let i = 0; i < a.length; i++) h = (h * 31 + Math.round(a[i] * 4096)) >>> 0; }
  return `${h}:${b.scale}`;
};
// a plain figure in a shirt, eyes in a colour no row offers, so every eye choice shows
const base = (race, sex) => modelLook('looktest', race, { sex, skin: (RACE_LOOK[race] || RACE_LOOK.human).skins[0], hair: 0x5a3a1a, hairStyle: 0, shirt: 0x7a5a3a, pants: 0x4a3a2a, eyes: 0x123456 });

function checkRows(race, sex, every) {
  const bad = [];
  for (const row of LK.lookOptions(race, sex)) {
    const vals = [...(row.none ? [null] : []), ...(row.kind === 'swatch' ? row.values : row.values.map((x) => x[0]))];
    const pick = every ? vals : [...new Set([vals[0], vals[vals.length - 1], vals[1]])];
    const seen = new Map();
    for (const v of pick) {
      const sp = LK.setLook(base(race, sex), row.key, v);
      const s = sig(sp);
      if (seen.has(s)) bad.push(`${race} ${sex} ${row.key}: ${JSON.stringify(v)} draws the same as ${JSON.stringify(seen.get(s))}`);
      seen.set(s, v);
    }
  }
  return bad;
}

test('every appearance choice for a human man and woman changes the figure', () => {
  assert.deepEqual([...checkRows('human', 'm', true), ...checkRows('human', 'f', true)], []);
});

test('every race\'s appearance rows change its figure', () => {
  const bad = [];
  for (const race of RACE_ORDER) for (const sex of ['m', 'f']) bad.push(...checkRows(race, sex, false));
  assert.deepEqual(bad, []);
});

test('the rows suit the race: no hair rows for the hairless, no face marks where there is no face, the race\'s own features', () => {
  const keys = (r, s = 'm') => LK.lookOptions(r, s).map((x) => x.key);
  assert.ok(!keys('skeleton').includes('hair') && !keys('automaton').includes('beard') && !keys('insectoid').includes('scar'));
  assert.ok(keys('skeleton').includes('eyes'), 'a skeleton chooses the colour of its eye-lights');
  assert.ok(!keys('doppelganger').includes('eyes'), 'a doppelganger\'s face is holes');
  assert.ok(!keys('goblin').includes('height'), 'a goblin\'s height is its own');
  assert.ok(keys('demon').includes('noHorns') && keys('angel').includes('wings') && !keys('human').includes('wings'));
  assert.ok(!keys('human', 'f').includes('beard'));
  for (const race of RACE_ORDER) assert.ok(LK.lookOptions(race, 'f').length >= 4 && LK.lookOptions(race, 'f').reduce((n, r) => n + r.values.length, 0) >= 15, `${race}: a real choice of looks`);
});

test('a random look uses only the rows its race has, and spreads over them', () => {
  for (const race of RACE_ORDER) for (const sex of ['m', 'f']) {
    const ok = new Set(LK.lookOptions(race, sex).map((r) => r.key));
    for (let i = 0; i < 40; i++) for (const k of Object.keys(LK.randomLook(race, sex, i))) assert.ok(ok.has(k), `${race} ${sex}: ${k}`);
  }
  const many = Array.from({ length: 300 }, (_, i) => LK.randomLook('human', 'm', i));
  for (const k of ['height', 'build', 'beard', 'eyes', 'freckles', 'scar', 'earring']) assert.ok(many.some((l) => l[k] != null), `${k} comes up`);
  assert.ok(new Set(many.map((l) => l.hairStyle)).size >= 10, 'most hair styles come up');
});

test('the people you make keep every choice: a townsperson\'s model is built from all of it', () => {
  const base = new Set(['skin', 'hair', 'hairStyle', 'shirt', 'pants', 'beard', 'glasses', 'noHorns', 'tailCol']);
  for (const race of RACE_ORDER) for (const row of LK.lookOptions(race, 'm')) assert.ok(base.has(row.key) || LOOK_EXTRAS.includes(row.key), `${row.key} reaches an NPC's model`);
  const L = { sex: 'f', scar: 'cheek', height: 4, build: 'slim', eye2: 0x30c0a0, freckles: true, earring: 'silver' };
  const sp = modelLook('npc', 'human', L);
  for (const k of Object.keys(L)) assert.deepEqual(sp[k], L[k], k);
});

test('what the designer shows as chosen matches the figure: a dwarf man is drawn with a long beard until he chooses otherwise', () => {
  assert.equal(LK.lookValue({}, 'beard', 'dwarf', 'm'), 'long');
  assert.equal(LK.lookValue({}, 'beard', 'dwarf', 'f'), 'none');
  const plain = sig({ ...base('dwarf', 'm'), beard: undefined }), long = sig({ ...base('dwarf', 'm'), beard: 'long' }), none = sig({ ...base('dwarf', 'm'), beard: 'none' });
  assert.equal(plain, long); assert.notEqual(none, long);
  assert.equal(LK.lookValue({}, 'height', 'human', 'm'), 0);
  assert.equal(LK.lookValue({ height: 2 }, 'height', 'human', 'm'), 2);
});
