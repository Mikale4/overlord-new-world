// Equipment on a shop's shelf (rpg/autogear.js shelfGear, shown by ui.js shelfHTML in every shop): the level a piece
// needs, who in the party can put it on and why the others can't, and whether it is stronger (gain > 0) or weaker
// (gain < 0) than what each of them has on now. Anything that is not equipment has no such line.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import * as AG from '../js/rpg/autogear.js';
import { ITEMS } from '../js/data/items.js';

const fighter = (main, lvl = 1) => {
  const c = CH.newCharacter({ name: 'F', race: 'human', cls: 'fighter', isPlayer: true, attrs: { str: 14, dex: 12, con: 12, int: 10, wis: 10, cha: 10 } });
  for (const k of Object.keys(c.equip)) c.equip[k] = null;
  c.equip.main = main;
  c.classes.fighter = lvl;
  return c;
};
const A = AG.autoCfg({});

test('only equipment gets a shelf line', () => {
  assert.equal(AG.shelfGear([fighter('club')], A, 'bread'), null);
  assert.ok(AG.shelfGear([fighter('club')], A, 'longsword_iron'));
});

test('the level a piece needs, and who is too low for it', () => {
  const lo = fighter('club', 1), hi = fighter('club', 25);
  const sg = AG.shelfGear([lo, hi], A, 'bloodthirst');
  assert.equal(sg.lv, ITEMS.bloodthirst.lvl);
  const [a, b] = sg.who;
  assert.match(a.why, /Requires level 22/);
  assert.equal(a.gain, null);
  assert.equal(b.why, null, 'a level 25 fighter can wield it');
  assert.ok(b.gain > 0, 'and it is stronger than a club');
});

test('green for stronger, red for weaker than what is worn', () => {
  const withClub = fighter('club'), withSword = fighter('longsword_iron');
  const [up] = AG.shelfGear([withClub], A, 'longsword_iron').who, [down] = AG.shelfGear([withSword], A, 'club').who;
  assert.ok(up.gain > 0, `a longsword over a club: ${up.gain}`);
  assert.ok(down.gain < 0, `a club over a longsword: ${down.gain}`);
  assert.equal(up.slot, 'main');
  // an empty hand: anything is stronger
  const bare = fighter(null);
  assert.ok(AG.shelfGear([bare], A, 'club').who[0].gain > 0);
});

test('someone who cannot wear a person\'s gear says why', () => {
  const beast = { ...fighter('club'), beast: true, name: 'Wolf' };
  const [w] = AG.shelfGear([beast], A, 'longsword_iron').who;
  assert.match(w.why, /own body/);
});
