// Death in a co-op world (game/coopdeath.js): the rules that decide it, as plain functions.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import { ITEMS } from '../js/data/items.js';
import { dropOf, lootChance, lootable, rollProblem, raisers, feeOf, LOOT_CHANCE, LOOT_COOL_MS, DOWN_MS } from '../js/game/coopdeath.js';
import { SHARED, index } from '../js/game/coopsync.js';

test('half the coin you carry drops, rounded down', () => {
  assert.equal(dropOf(0), 0);
  assert.equal(dropOf(1), 0);
  assert.equal(dropOf(101), 50);
  assert.equal(dropOf(5000), 2500);
  assert.equal(DOWN_MS, 180000);
});

test('the chance at a piece falls with its rarity', () => {
  const by = (r) => Object.keys(ITEMS).find((id) => ITEMS[id].slot && ITEMS[id].rarity === r);
  for (const [r, p] of Object.entries({ common: 0.6, fine: 0.4, rare: 0.2, legend: 0.08, divine: 0.03, world: 0.01 })) {
    assert.equal(LOOT_CHANCE[r], p);
    const id = by(r);
    if (id) assert.equal(lootChance(id), p, `${r}: ${id}`);
  }
  const plain = Object.keys(ITEMS).find((id) => ITEMS[id].slot && !ITEMS[id].rarity);
  assert.equal(lootChance(plain), 0.6, 'a piece with no rarity counts as common');
});

test('only what is worn can be tried for', () => {
  const c = CH.newCharacter({ id: 'p', name: 'P', race: 'human', cls: 'fighter' });
  c.equip.main = Object.keys(ITEMS).find((id) => ITEMS[id].type === 'weapon' && !ITEMS[id].rarity);
  c.equip.body = Object.keys(ITEMS).find((id) => ITEMS[id].slot === 'body' && ITEMS[id].rarity === 'rare');
  const worn = Object.values(c.equip).filter(Boolean);
  assert.equal(worn.length, 2);
  assert.ok(worn.length);
  c.inv = [{ id: worn[0], n: 1 }];
  const L = lootable(c);
  assert.deepEqual(L.map((x) => x.id).sort(), worn.slice().sort());
  assert.ok(L.every((x) => x.chance > 0 && x.chance <= 0.6));
});

test('one try per death: the killer, or the first to reach you; then an hour', () => {
  const now = 1e12;
  // a player put you down: only they may try
  const pv = { by: 'a:kim', first: null, rolled: false };
  assert.equal(rollProblem(pv, 'a:kim', now), null);
  assert.match(rollProblem(pv, 'a:lee', now), /whoever beat them/);
  // monsters put you down: the first player to reach you
  const mon = { by: null, first: null, rolled: false };
  assert.equal(rollProblem(mon, 'a:lee', now), null);
  assert.match(rollProblem({ ...mon, first: 'a:kim' }, 'a:lee', now), /reached them first/);
  assert.equal(rollProblem({ ...mon, first: 'a:kim' }, 'a:kim', now), null);
  // one try only
  assert.match(rollProblem({ ...pv, rolled: true }, 'a:kim', now), /already tried/);
  // and not again for an hour after the last
  assert.match(rollProblem(pv, 'a:kim', now, now + 1), /less than an hour/);
  assert.equal(rollProblem(pv, 'a:kim', now + LOOT_COOL_MS, now + LOOT_COOL_MS), null);
  assert.match(rollProblem(null, 'a:kim', now), /not down/);
});

test('raising needs Raise Dead or Resurrection, and the MP for it', () => {
  const pr = CH.newCharacter({ id: 'pr', name: 'Pr', race: 'human', cls: 'cleric' });
  pr.mp = 9999;
  assert.equal(raisers([pr]).length, 0, 'a new cleric cannot');
  pr.classes = { cleric: 10, priest: 10 }; // Raise Dead: the Priest class at its 10th level, with a divine caster level of 20
  pr.mp = 0;
  assert.equal(raisers([pr]).length, 0, 'no MP, no rite');
  pr.mp = 9999;
  const r = raisers([pr]);
  assert.deepEqual(r.map((x) => x.id), ['raise_dead']);
});

test('the priests ask a fee for each of you', () => {
  assert.equal(feeOf(0), 40);
  assert.equal(feeOf(3), 160);
});

test('the pouches are part of the shared world', () => {
  assert.equal(SHARED.coopPouches, 1);
  const S = { coopPouches: { 'a:kim-1': { x: 1, y: 2, z: 3, m: 'world', coin: 50, of: 'Kim', t: 1 } } };
  const ix = index(S, []);
  assert.ok([...ix.keys()].some((k) => k.startsWith('coopPouches')));
});
