// Character creation's preview (ui.js renderCreate, game.js setPreview): the figure turns when dragged, by mouse or by
// touch anywhere on it, and every colour you choose shows on it in the starting kit of every class.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildFolk } from '../js/render/folk.js';
import { RACE_LOOK } from '../js/render/models.js';
import { lookForChar } from '../js/game/entities.js';
import { startingKit } from '../js/data/kits.js';
import { BASE_CLASSES } from '../js/data/classes.js';
import * as LK from '../js/data/looks.js';

test('the creation screen lets drags through to the figure behind it, with no walking joystick', () => {
  const css = readFileSync(new URL('../css/game.css', import.meta.url), 'utf8');
  // "#ui > *" turns pointer events on for every screen; the creation screen (all but its panel) must turn them off
  // with a rule at least as strong, or the figure behind it never feels the drag
  assert.match(css, /#ui > \*\s*\{\s*pointer-events:\s*auto/);
  assert.match(css, /#ui > \.screen\.create\s*\{\s*pointer-events:\s*none/);
  assert.match(css, /\.create-panel\s*\{[^}]*pointer-events:\s*auto/);
  const game = readFileSync(new URL('../js/game/game.js', import.meta.url), 'utf8');
  assert.match(game, /moveEnabled = this\.mode !== 'battle' && this\.mode !== 'create'/, 'a touch on the left of the screen turns the figure, not a joystick');
});

const sig = (sp) => {
  const b = buildFolk(sp, RACE_LOOK[sp.race] || RACE_LOOK.human);
  let h = 7;
  for (const n of Object.keys(b.data.parts).sort()) for (const g of [b.data.parts[n].lit, b.data.parts[n].glow]) if (g) { const a = g.attributes?.color?.array || []; for (let i = 0; i < a.length; i += 3) h = (h * 31 + Math.round(a[i] * 1000)) >>> 0; }
  return h;
};

test('the Clothes and Trousers colours show on the starting kit of every class', () => {
  const bad = [];
  for (const [race, sex] of [['human', 'm'], ['human', 'f'], ['elf', 'f'], ['orc', 'f'], ['orc', 'm'], ['succubus', 'f'], ['dwarf', 'm']]) {
    const base = LK.randomLook(race, sex, 1);
    for (const cls of BASE_CLASSES) {
      const kit = startingKit(race, cls);
      const fig = (o) => sig(lookForChar({ id: 'preview', race, sex, look: { ...base, ...o }, equip: kit.equip }));
      const s0 = fig({ shirt: 0x7a5a3a, pants: 0x4a3a2a });
      if (s0 === fig({ shirt: 0x2a3a7a, pants: 0x4a3a2a })) bad.push(`${race} ${sex} ${cls} (${kit.equip.body}): Clothes`);
      if (s0 === fig({ shirt: 0x7a5a3a, pants: 0x8a1a2a })) bad.push(`${race} ${sex} ${cls} (${kit.equip.body}): Trousers`);
    }
  }
  assert.deepEqual(bad, []);
});

test('a plain cloth garment takes the Clothes colour unless a tailor dyed it; armour and coloured garments keep theirs', () => {
  const ch = (body, look) => lookForChar({ id: 'x', race: 'human', sex: 'm', look: { shirt: 0x2a3a7a, armorCol: 0x555555, ...look }, equip: { body } });
  assert.equal(ch('robe', {}).armorCol, 0x2a3a7a);
  assert.equal(ch('robe', { dye: 0x8a1a2a }).armorCol, 0x8a1a2a);
  assert.equal(ch('gi', {}).armorCol, 0x2a3a7a);
  assert.equal(ch('vestments', {}).armorCol, 0x2a3a7a);
  assert.equal(ch('leather_armor', {}).armorCol, 0x555555, 'armour keeps its own colour');
  assert.equal(ch('minstrel_doublet', {}).armorCol, 0x7a2a3a, 'a garment of its own colour keeps it');
});
