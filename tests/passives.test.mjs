// Every starting class has a passive, passives show exactly what they change, and skill text is complete.
import './old_classes.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES, BASE_CLASSES } from '../js/data/classes.js';
import { ABILITIES, abilityFacts } from '../js/data/abilities.js';
import { ITEMS } from '../js/data/items.js';
import * as CH from '../js/rpg/character.js';

const make = (cls, o = {}) => CH.newCharacter({ fixedKit: true, cls, race: 'human', attrs: { str: 12, dex: 14, con: 12, int: 12, wis: 14, cha: 10 }, ...o });

test('every base class starts with a passive that visibly changes a stat', () => {
  for (const id of BASE_CLASSES) {
    const pas = (CLASSES[id].grants[1] || []).filter((a) => ABILITIES[a]?.kind === 'passive');
    assert.ok(pas.length >= 1, id + ' has a level-1 passive');
    const c = make(id);
    // give rangers their bow so Keen Eye is on, and gunners their musket for Firearms Training
    if (id === 'ranger') c.equip.main = 'shortbow';
    if (id === 'gunner') c.equip.main = 'musket_iron';
    const b = CH.passiveBreakdown(c).find((x) => x.id === pas[0]);
    assert.ok(b.active, id + ': ' + b.why);
    assert.ok(b.diffs.length + b.resist.length > 0, id + ' passive changes something on the sheet');
  }
});

test('Unarmoured Discipline: on in cloth, off in armour (and says why), and the sheet matches the stats', () => {
  const c = make('monk', { attrs: { str: 12, dex: 16, con: 14, int: 12, wis: 8, cha: 10 } }); // DEX, CON and WIS all differ
  c.equip.body = 'gi';
  const on = CH.passiveBreakdown(c).find((x) => x.id === 'unarmored');
  assert.ok(on.active);
  const def = on.diffs.find((d) => d.k === 'def').v, mv = on.diffs.find((d) => d.k === 'move').v;
  assert.equal(def, Math.max(0, CH.mod(CH.effAttrs(c).dex)) + Math.floor(CH.totalLevel(c) / 3), 'Dexterity, not Wisdom');
  assert.equal(mv, 1);
  assert.equal(Math.round(CH.derived(c).def) - Math.round(CH.derived(c, { without: 'unarmored' }).def), def);
  const light = Object.keys(ITEMS).find((k) => ITEMS[k].type === 'armor' && ITEMS[k].wc === 'light');
  c.equip.body = light;
  const off = CH.passiveBreakdown(c).find((x) => x.id === 'unarmored');
  assert.equal(off.active, false);
  assert.match(off.why, /wearing/);
});

test('hand wraps and knuckles add to bare fists, so they never fall behind monk training', () => {
  const c = make('monk');
  for (const lv of [1, 2, 4, 8, 15]) {
    c.classes.monk = lv;
    c.equip.main = null; const bare = CH.derived(c).dmg;
    for (const w of ['wraps', 'knuckles_iron', 'knuckles_mithril']) {
      c.equip.main = w; const d = CH.derived(c).dmg;
      assert.ok(d[0] > bare[0] && d[1] > bare[1], `${w} at monk ${lv}: ${d} vs bare ${bare}`);
    }
  }
});

test('every ability a character can learn has a description and a facts line', () => {
  const learnable = new Set(Object.values(CLASSES).flatMap((c) => Object.values(c.grants || {}).flat()));
  for (const id of learnable) {
    const A = ABILITIES[id];
    assert.ok(A, id + ' exists');
    assert.ok((A.desc || '').length > 20, id + ' is described');
    assert.ok(abilityFacts(id).length > 0, id + ' has facts');
  }
});
