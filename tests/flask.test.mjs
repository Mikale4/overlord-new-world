// Thrown flasks: holy water burns undead and demons and nothing else; the popup says what each consumable does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { ITEMS } from '../js/data/items.js';

const grid = (w = 11, h = 9) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const cleric = () => unitFromChar(CH.newCharacter({ name: 'C', race: 'human', cls: 'cleric', attrs: { wis: 16 } }), 'ally');

test('holy water leaves living goblins untouched and burns a skeleton', () => {
  const u = cleric(), g1 = unitFromMonster('goblin', 'enemy', { lvl: 2 }), g2 = unitFromMonster('goblin', 'enemy', { lvl: 2 }), sk = unitFromMonster('skeleton', 'enemy', { lvl: 3 });
  const b = new Battle({ grid: grid(), seed: 3, allies: [u], enemies: [g1, g2, sk], inv: [{ id: 'holy_water', n: 2 }] });
  u.x = 2; u.z = 4; g1.x = 5; g1.z = 4; g2.x = 5; g2.z = 5; sk.x = 6; sk.z = 4; sk.hp = sk.maxHp = 500;
  const hp = [g1.hp, g2.hp];
  b.cur = u; u.acted = u.moved = false; b.events.length = 0;
  assert.ok(b.useItem(u, 'holy_water', 5, 4));
  assert.deepEqual([g1.hp, g2.hp], hp, 'the living are only splashed');
  assert.equal(b.events.filter((e) => e.type === 'immune').length, 2, 'and the log says so');
  const d = 500 - sk.hp, base = 26 * 1.6 * (sk.resist.holy ?? 1); // skeletons are also weak to holy
  assert.ok(d >= Math.round(base * 0.9) - 1 && d <= Math.round(base * 1.1) + 1, `the skeleton burns (${d} of ${base})`);
});

test('the party AI never wastes holy water on living enemies', () => {
  const u = cleric(), gs = [0, 1, 2].map(() => unitFromMonster('goblin', 'enemy', { lvl: 2 }));
  const b = new Battle({ grid: grid(), seed: 9, allies: [u], enemies: gs, inv: [{ id: 'holy_water', n: 3 }] });
  u.x = 2; u.z = 4; gs.forEach((g, k) => { g.x = 5; g.z = 3 + k; });
  for (let i = 0; i < 6; i++) { b.cur = u; u.acted = u.moved = false; b.events.length = 0; b.runAI(u); if (b.state !== 'active') break; }
  assert.equal(b.inv.find((s) => s.id === 'holy_water')?.n, 3, 'still three vials');
});

test('consumable popups list what they do', () => {
  const rows = (id) => Object.fromEntries(CH.itemStats(ITEMS[id]).map((r) => [r.label, r.value]));
  const hw = rows('holy_water');
  assert.equal(hw['Harms'], 'only the undead, demons and fallen angels');
  assert.match(hw['Thrown damage'], /^42 holy/);
  assert.equal(hw['Area'], '3×3 cells');
  assert.ok(rows('potion_healing')['Restores HP']);
  assert.equal(rows('smoke_pellet')['Effect'], 'your whole party escapes the battle');
});
