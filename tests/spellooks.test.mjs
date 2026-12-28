// What every skill and spell looks like in battle (#368): data/spellooks.js chooses, game/spectacle.js draws.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ABILITIES } from '../js/data/abilities.js';
import { EL, SIGN, lookOf, rankOf } from '../js/data/spellooks.js';
import { battleFxOptions } from '../js/game/battlecine.js';

const src = readFileSync(new URL('../js/game/spectacle.js', import.meta.url), 'utf8');
const has = (n) => new RegExp(`^  (async )?${n}\\(`, 'm').test(src);
const active = Object.entries(ABILITIES).filter(([, a]) => a.kind !== 'passive');
const KINDS = ['arcane', 'holy', 'nature', 'dark', 'song', 'spirit', 'trick', 'blood', 'cursed', null];

test('every active skill has a look that can be drawn', () => {
  const missing = [];
  for (const [id, a] of active) {
    const L = lookOf(id, a);
    assert.ok(EL[L.el], `${id}: colours ${L.el}`);
    assert.ok(KINDS.includes(L.circle), `${id}: circle ${L.circle}`);
    assert.ok(L.rank >= 0 && L.rank <= 4);
    // a blow is drawn by melee(), a shot by shot() (any form will do there), the rest by magic()
    if (id === 'attack' || a.kind === 'ranged') continue;
    if (!has((a.kind === 'melee' ? 'm_' : 'f_') + L.form)) missing.push(`${id} (${a.kind}): ${L.form}`);
  }
  assert.deepEqual(missing, []);
});

test('the famous ones are real skills, each with colours of its own list', () => {
  const gone = Object.keys(SIGN).filter((id) => !ABILITIES[id]);
  assert.deepEqual(gone, []);
  for (const [id, s] of Object.entries(SIGN)) assert.ok(EL[s.el], id);
  assert.equal(lookOf('fallen_down').form, 'fallen');
  assert.equal(lookOf('reality_slash').form, 'cut');
  assert.equal(lookOf('grasp_heart').form, 'heart');
  assert.equal(lookOf('dragon_lightning').form, 'dragon');
});

test('skills do not share one look', () => {
  const count = {};
  for (const [id, a] of active) { if (a.pawOf) continue; /* (the form of it for somebody with no hands is the same skill: tests/paws.test.mjs) */ const L = lookOf(id, a), k = L.form + '/' + L.el; count[k] = (count[k] || 0) + 1; }
  assert.ok(Object.keys(count).length > 300, `${Object.keys(count).length} looks`);
  assert.ok(Math.max(...Object.values(count)) < Math.max(40, active.length * 0.03)); // (the class overhaul has some 4000 skills)
  assert.ok(new Set(active.map(([id, a]) => lookOf(id, a).form)).size > 60);
});

test('the greater the skill, the higher its rank; the plain blow is the plainest', () => {
  assert.equal(lookOf('attack').rank, 0);
  assert.equal(rankOf(ABILITIES.fallen_down), 4);
  assert.ok(rankOf({ tier: 1 }) < rankOf({ tier: 5 }) && rankOf({ tier: 5 }) < rankOf({ tier: 8 }));
});

test('its setting', () => {
  const o = battleFxOptions.find(([k]) => k === 'spellFx');
  assert.deepEqual(o.slice(2), [['Spectacular', 'Simple'], 'Spectacular']);
});
