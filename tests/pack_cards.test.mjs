// Each piece of equipment in the pack says on its card what it gives, how that compares with what is worn there now, and
// whether it is better or worse for whoever is on show (ui.js packList; owner: "There should be details for the equipment
// here and whether it improves the user's current equipment or is like lower").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS } from '../js/data/items.js';
import * as CH from '../js/rpg/character.js';

test('a card in the pack: what a piece gives, against what is worn, and whether it is better', async () => {
  const AG = await import('../js/rpg/autogear.js');
  const c = CH.newCharacter({ name: 'Mihe', race: 'automaton', sex: 'f', cls: 'jb_ranger' });
  for (let i = 0; i < 11; i++) CH.addClassLevel(c, 'jb_ranger', true);
  c.equip.main = 'pistol_iron'; c.equip.off = null;
  const { stats } = CH.cardStats(ITEMS.pistol_steel, ITEMS.pistol_iron, 1, c), by = Object.fromEntries(stats.map((s) => [s.name, s]));
  assert.equal(by.Damage.cmp, 1); assert.match(by.Damage.value, /^\d+–\d+ pierce$/); assert.equal(by['Armour piercing'].cmp, 0);
  assert.ok(!stats.some((s) => /Tier|Requires|Hands|Taught/.test(s.name)), 'no filler');
  const sword = CH.cardStats(ITEMS.longsword_iron, ITEMS.pistol_iron, 1, c);
  assert.ok(sword.stats.find((s) => s.name === 'Armour piercing')?.lost, 'what is lost is said');
  // every piece of equipment makes a card, against something and against nothing
  for (const it of Object.values(ITEMS)) if (it.weapon || it.def || it.type === 'acc') for (const w of [null, ITEMS.pistol_iron]) for (const s of CH.cardStats(it, w, 1, c).stats) assert.ok(s.name && !/undefined|NaN/.test(`${s.name}${s.value}`), `${it.id} ${s.name} ${s.value}`);
  // where it is measured, and what keeps it off them, with what it would be worth in time
  const A = AG.autoCfg({}), high = Object.values(ITEMS).find((i) => i.weapon?.gun && i.lvl > 30 && !i.only && /^Requires level/.test(CH.equipProblem(c, i.id) || ''));
  const m = AG.gearFor(c, [{ id: 'pistol_steel', n: 1 }, { id: high.id, n: 1 }], A);
  assert.equal(m.get('pistol_steel').slot, 'main'); assert.ok(m.get('pistol_steel').gain > 0);
  assert.match(m.get(high.id).why, /^Requires level/); assert.ok(m.get(high.id).would > 0); assert.equal(m.get(high.id).ok, false);
});
