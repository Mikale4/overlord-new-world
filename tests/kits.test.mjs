// Starting kits: every race and class combination is valid and they really differ.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startingKit } from '../js/data/kits.js';
import { RACES, RACE_ORDER } from '../js/data/races.js';
import { BASE_CLASSES } from '../js/data/classes.js';
import { ITEMS } from '../js/data/items.js';
import { newCharacter, invAdd, equipItem, equipWarnings } from '../js/rpg/character.js';

test('every race and class gets a valid kit it can use', () => {
  for (const race of RACE_ORDER) for (const cls of BASE_CLASSES) {
    const k = startingKit(race, cls);
    const c = newCharacter({ name: 'x', race, cls, isPlayer: true });
    const inv = [];
    for (const [slot, id] of Object.entries(k.equip)) {
      assert.ok(ITEMS[id], `${race} ${cls}: ${id} exists`);
      invAdd(inv, id, 1);
      assert.equal(equipItem(c, inv, id, slot), null, `${race} ${cls} can equip ${id}`);
      assert.deepEqual(equipWarnings(c, id), [], `${race} ${cls} is trained for ${id}`);
    }
    for (const [id, n] of k.items) assert.ok(ITEMS[id] && n > 0, `${race} ${cls}: ${id}`);
    assert.ok(k.coin > 0 && k.notes.length === 2);
    const undead = RACES[race].undead;
    const heals = k.items.map(([id]) => id);
    if (undead) { assert.ok(heals.includes('dark_salve'), `${race} carries grave salve`); assert.ok(!heals.includes('potion_minor'), `${race} has no potion that would burn it`); }
    else assert.ok(heals.includes('potion_minor'), `${race} ${cls} has a potion`);
  }
});

test('kits differ by class and by race', () => {
  const weapons = new Set(BASE_CLASSES.map((c) => startingKit('human', c).equip.main));
  assert.ok(weapons.size >= 7, 'classes start with different weapons');
  assert.ok(ITEMS[startingKit('human', 'ranger').equip.main].weapon.ranged, 'rangers start with a bow');
  assert.notDeepEqual(startingKit('dwarf', 'fighter').equip, startingKit('human', 'fighter').equip);
  assert.equal(startingKit('lizardman', 'warrior').equip.main, 'spear_crude');
  assert.equal(startingKit('elf', 'ranger').equip.main, 'longbow_crude');
  assert.ok(startingKit('goblin', 'thief').coin < startingKit('human', 'thief').coin);
  const sigs = new Set(RACE_ORDER.map((r) => JSON.stringify(startingKit(r, 'fighter'))));
  assert.equal(sigs.size, RACE_ORDER.length, 'every race changes the fighter kit somehow');
});
