// Women of every people (render/people.js, render/folk.js, data/looks.js): a woman's frame for the big peoples, the
// clothes her people wear in plain clothes (FEM_WEAR), hair a woman of the hairless peoples may choose (FEM_HAIR), and
// the beasts and animal heads left as they are.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PEOPLE } from '../js/render/people.js';
import { buildFolk, femWear, FEM_HAIR } from '../js/render/folk.js';
import { RACE_LOOK } from '../js/render/models.js';
import { RACE_ORDER } from '../js/data/races.js';
import * as LK from '../js/data/looks.js';

const sig = (sp, only) => {
  const b = buildFolk(sp, RACE_LOOK[sp.race] || RACE_LOOK.human);
  let h = 7;
  for (const n of Object.keys(b.data.parts).sort()) if (!only || only.includes(n)) for (const g of [b.data.parts[n].lit, b.data.parts[n].glow]) if (g) for (const k of ['position', 'color']) { const a = g.attributes?.[k]?.array || g[k] || []; for (let i = 0; i < a.length; i += 7) h = (h * 31 + Math.round(a[i] * 1000)) >>> 0; }
  return h;
};
const look = (race, sex, o = {}) => ({ race, sex, skin: (RACE_LOOK[race] || RACE_LOOK.human).skins[0], hair: 0x5a3a1a, shirt: 0x7a5a3a, pants: 0x4a3a2a, armor: 'cloth', weapon: 'none', ...o });

test('the big peoples\' women are drawn on a woman\'s big frame, their men on the big one', () => {
  const w = PEOPLE.build({ fem: true, big: true, skin: 0x8a9a5a }).raw, m = PEOPLE.build({ big: true, skin: 0x8a9a5a }).raw;
  assert.equal(w.kind, 'bigwoman'); assert.equal(w.fem, true); assert.ok(w.b.bust > 0);
  assert.equal(m.kind, 'big'); assert.equal(m.fem, false);
  // broad, but shorter than the men and taller than other women
  const plain = PEOPLE.build({ fem: true, skin: 0xe8b894 }).raw;
  assert.ok(w.Sh < m.Sh && w.Sh > plain.Sh, 'a big woman stands between a woman and a big man');
  // every big people's woman builds (orc, ogre, minotaur, troll, dwarf, quagoa, frost giant, brain eater, death knight)
  for (const race of ['orc', 'ogre', 'minotaur', 'troll', 'dwarf', 'quagoa', 'frost_giant', 'brain_eater', 'death_knight']) assert.doesNotThrow(() => sig(look(race, 'f')), race);
});

test('a woman wears her people\'s clothes: a dress, a gown, a wrap, a succubus\'s revealing clothes, a naga\'s top', () => {
  assert.equal(femWear('human'), 'dress'); assert.equal(femWear('elf'), 'dress'); assert.equal(femWear('automaton'), 'dress');
  assert.equal(femWear('succubus'), 'revealing');
  for (const r of ['vampire', 'angel', 'fallen_angel', 'ghost', 'demon']) assert.equal(femWear(r), 'gown', r);
  for (const r of ['lizardman', 'orc', 'ogre', 'troll', 'goblin', 'beastman', 'minotaur', 'bafolk', 'birdman', 'quagoa', 'frost_giant', 'zern', 'insectoid']) assert.equal(femWear(r), 'wrap', r);
  assert.equal(femWear('naga'), 'top');
  // the rows name what she wears, and there is no legwear row where no legs show
  const rows = (race, sex) => Object.fromEntries(LK.lookOptions(race, sex).filter((r) => r.group === 'Clothes').map((r) => [r.key, r.label]));
  assert.deepEqual(rows('succubus', 'f'), { shirt: 'Outfit', pants: 'Stockings and gloves' });
  assert.deepEqual(rows('orc', 'f'), { shirt: 'Wraps' });
  assert.deepEqual(rows('vampire', 'f'), { shirt: 'Gown' });
  assert.deepEqual(rows('naga', 'f'), { shirt: 'Top', pants: 'Hip cloth' });
  assert.deepEqual(rows('human', 'f'), { shirt: 'Dress', pants: 'Legwear' });
  assert.deepEqual(rows('succubus', 'm'), { shirt: 'Clothes', pants: 'Trousers' });
  // a succubus's stockings and gloves take the legwear colour; a wrap is the same whatever the legwear (bare legs)
  assert.notEqual(sig(look('succubus', 'f', { pants: 0x1a1a1e })), sig(look('succubus', 'f', { pants: 0x5a2a2a })));
  const LEGS = ['hips', 'thighL', 'thighR', 'shinL', 'shinR', 'skirt'];
  assert.equal(sig(look('orc', 'f', { pants: 0x1a1a1e }), LEGS), sig(look('orc', 'f', { pants: 0x5a2a2a }), LEGS));
  // she is drawn differently from a human woman in the same colours (not one dress for every people)
  assert.notEqual(sig(look('succubus', 'f')), sig(look('succubus', 'f', { armor: 'leather' })));
  // armed: a wrap and a succubus's clothes stay; a dress gives way to working clothes, as before
  for (const race of RACE_ORDER) for (const weapon of ['none', 'sword']) assert.doesNotThrow(() => sig(look(race, 'f', { weapon })), `${race} ${weapon}`);
});

test('a woman of the hairless peoples may choose hair; the beasts and animal heads keep their own heads', () => {
  assert.deepEqual([...FEM_HAIR].sort(), ['automaton', 'death_knight', 'doppelganger']);
  const style = (race, sex) => LK.lookOptions(race, sex).find((r) => r.key === 'hairStyle');
  for (const race of FEM_HAIR) {
    const row = style(race, 'f');
    assert.ok(row, race); assert.equal(row.values[0][0], null, `${race}: none unless she chooses`);
    assert.equal(style(race, 'm'), undefined, `${race} men: no hair`);
    assert.equal(LK.lookValue({}, 'hairStyle', race, 'f'), null);
    // chosen, it is drawn; for a man it never is
    assert.notEqual(sig(look(race, 'f', { hairStyle: 1 })), sig(look(race, 'f')), race);
    assert.equal(sig(look(race, 'm', { hairStyle: 1 })), sig(look(race, 'm')), `${race} m`);
  }
  for (const race of ['beastman', 'bafolk', 'minotaur', 'birdman', 'quagoa', 'zern', 'lizardman', 'insectoid', 'brain_eater', 'skeleton', 'frost_dragon', 'magical_beast']) assert.equal(style(race, 'f'), undefined, race);
  // a bafolk woman's beard only if she chooses one
  const tuft = LK.lookOptions('bafolk', 'f').find((r) => r.key === 'tuft');
  assert.equal(tuft.values[0][1], 'None');
  assert.notEqual(sig(look('bafolk', 'f', { tuft: 'goatee' })), sig(look('bafolk', 'f')));
  assert.equal(sig(look('bafolk', 'm')), sig(look('bafolk', 'm', { tuft: 'goatee' })), 'a man\'s goatee as before');
  // Shizu (CZ2128 Delta) has the hair her record gives her
  assert.notEqual(sig({ race: 'automaton', sex: 'f', armor: 'priest', helm: 'maid', hair: 0xe8d8c0, hairStyle: 3 }), sig({ race: 'automaton', sex: 'f', armor: 'priest', helm: 'maid', hair: 0xe8d8c0 }));
  // random looks: sometimes with hair, sometimes without
  const n = Array.from({ length: 40 }, (_, i) => LK.randomLook('automaton', 'f', i)).filter((L) => L.hairStyle != null).length;
  assert.ok(n > 5 && n < 35, `automaton women with hair: ${n}/40`);
});
