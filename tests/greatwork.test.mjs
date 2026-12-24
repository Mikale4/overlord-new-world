// The Philosopher's Stone (docs/CLASS_PLAN.md; data/newgear.js STONES): a Philosopher makes it black and then white, a
// Grand Alchemist makes it red, and in a Grand Alchemist's hands it raises a friend once a battle.
process.env.OVERHAUL = '1';
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
globalThis.document ||= {}; globalThis.window ||= { addEventListener() {} };
const { Game } = await import('../js/game/game.js');
const { ITEMS, RECIPES } = await import('../js/data/items.js');
const { STONES, STONE_RECIPES } = await import('../js/data/newgear.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { raisers } = await import('../js/game/coopdeath.js');
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const CH = await import('../js/rpg/character.js');

const LINE = { base: { jb_alchemist: 15 }, wise: { jb_alchemist: 15, ja_philosopher: 10 }, grand: { jb_alchemist: 15, ja_philosopher: 10, jw_grand_alchemist: 5 } };
const person = (name, classes, o = {}) => { const c = CH.newCharacter({ id: name, name, race: 'human', sex: 'f', attrs: { str: 10, dex: 12, con: 14, int: 18, wis: 12, cha: 14 }, rollSeed: 7, ...o }); c.classes = { rb_human: 15, ...classes }; CH.restore(c); return c; };
const game = (...party) => {
  const g = Object.create(Game.prototype);
  Object.assign(g, { S: { t: 86400 * 3, player: party[0], party: [], inv: [], coin: 0, arcsDone: {}, flags: {} }, hours: 0, firstXP() {}, partyChars: () => party });
  g.advanceTime = (s) => { g.S.t += s; g.hours += s / 3600; };
  return g;
};
const stock = (g, r) => { for (const [id, n] of Object.entries(r.in)) CH.invAdd(g.S.inv, id, n); };
const flat = (w = 13, h = 11) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });

test('the Great Work: each stone from the last, by the right hands, with gold in the pot', () => {
  assert.equal(RECIPES.filter((r) => r.cls).length, 4);
  for (const r of STONE_RECIPES) for (const id of [...Object.keys(r.in), r.out, r.keep]) if (id) assert.ok(ITEMS[id], id);
  const g = game(person('Ada', LINE.wise)), [black, white, red, gold] = STONE_RECIPES;
  assert.match(g.craft('black_stone', 'alchemy'), /Missing/);
  stock(g, black);
  assert.match(g.craft('black_stone', 'alchemy'), /goes into the pot/);
  g.S.coin = black.coin + white.coin + red.coin;
  assert.equal(g.craft('black_stone', 'alchemy'), null);
  assert.equal(CH.invCount(g.S.inv, 'black_stone'), 1);
  assert.equal(g.S.coin, white.coin + red.coin);
  assert.equal(g.hours, 8);
  stock(g, white); CH.invRemove(g.S.inv, 'black_stone', 1);
  assert.equal(g.craft('white_stone', 'alchemy'), null);
  assert.equal(CH.invCount(g.S.inv, 'black_stone'), 0, 'the black one went into it');
  stock(g, red); CH.invRemove(g.S.inv, 'white_stone', 1);
  assert.match(g.craft('philosophers_stone', 'alchemy'), /Only a Grand Alchemist/);
  // a companion who is one will do
  const g2 = game(g.S.player, person('Bea', LINE.grand));
  Object.assign(g2.S, { inv: g.S.inv, coin: g.S.coin });
  assert.equal(g2.craftMaker(red).name, 'Bea');
  assert.equal(g2.craft('philosophers_stone', 'alchemy'), null);
  assert.equal(CH.invCount(g2.S.inv, 'philosophers_stone'), 1);
  assert.equal(g2.S.coin, 0);
  // and gold out of iron, once a day
  CH.invAdd(g2.S.inv, 'iron_ingot', 20);
  assert.equal(g2.craft(gold.id, 'alchemy'), null);
  assert.equal(g2.S.coin, gold.pays);
  assert.match(g2.craft(gold.id, 'alchemy'), /Once a day/);
  g2.S.t += 86400;
  assert.equal(g2.craft(gold.id, 'alchemy'), null);
  assert.equal(CH.invCount(g2.S.inv, 'philosophers_stone'), 1, 'the Stone is not used up');
});

test('a plain Alchemist can make none of it, and it never pays to sell one', () => {
  const g = game(person('Ada', LINE.base));
  for (const r of STONE_RECIPES) assert.match(g.craftProblem(r), /^Only a /);
  let spent = 0;
  for (const r of STONE_RECIPES.slice(0, 3)) { spent += r.coin; assert.ok(ITEMS[r.out].value * 0.5 < spent, r.out); }
});

test('it can be made as soon as the class is taken', () => {
  const at = (cls) => CH.craftSkill(person('N', cls), 'alchemy');
  assert.ok(at({ jb_alchemist: 15, ja_philosopher: 1 }) >= STONE_RECIPES[0].lvl);
  assert.ok(at(LINE.wise) >= STONE_RECIPES[1].lvl);
  assert.ok(at({ ...LINE.wise, jw_grand_alchemist: 1 }) >= STONE_RECIPES[2].lvl);
});

test('worn by a Grand Alchemist it raises a friend once a battle; in anyone else\'s hands it does not', () => {
  const wise = person('Ada', LINE.wise), grand = person('Bea', LINE.grand), friend = person('Cid', { jb_warrior: 15 });
  for (const c of [wise, grand]) { c.equip.acc1 = 'philosophers_stone'; CH.restore(c); }
  assert.ok(!CH.itemGrants(wise).includes('elixir_of_life'));
  assert.ok(CH.itemGrants(grand).includes('elixir_of_life'));
  const [u, f] = [grand, friend].map((c) => unitFromChar(c, 'ally')), foe = unitFromMonster('ogre', 'enemy');
  const b = new Battle({ grid: flat(), seed: 5, allies: [u, f], enemies: [foe], inv: [] });
  u.x = 3; u.z = 3; f.x = 5; f.z = 3; foe.x = 11; foe.z = 9;
  const fall = () => { b.damage(f, 99999, 'slash', foe, {}); assert.ok(!f.alive); u.acted = false; u.mp = u.maxMp; b.cur = u; };
  fall();
  assert.equal(b.canUse(u, 'elixir_of_life'), null);
  assert.ok(b.act(u, 'elixir_of_life', 5, 3));
  assert.ok(f.alive);
  assert.equal(f.hp, Math.round(f.maxHp * ABILITIES.elixir_of_life.revive));
  fall();
  assert.ok(b.canUse(u, 'elixir_of_life'), 'once a battle');
  // a Grand Alchemist on Auto uses it
  const u2 = unitFromChar(grand, 'ally', { controlled: false }), f2 = unitFromChar(friend, 'ally', { controlled: false }), foe2 = unitFromMonster('ogre', 'enemy');
  const b2 = new Battle({ grid: flat(), seed: 5, allies: [u2, f2], enemies: [foe2], inv: [] });
  foe2.hp = foe2.maxHp = 5000; u2.x = 3; u2.z = 3; f2.x = 5; f2.z = 3; foe2.x = 11; foe2.z = 9;
  b2.damage(f2, 99999, 'slash', foe2, {});
  for (let i = 0; i < 4 && !f2.alive; i++) { u2.acted = u2.moved = false; u2.extraMove = 0; b2.cur = u2; b2.runAI(u2); }
  assert.ok(f2.alive, 'Auto raises the fallen friend');
  // and a fallen player in an online world
  assert.deepEqual(raisers([grand]).map((r) => r.id).filter((x) => x === 'elixir_of_life'), ['elixir_of_life']);
});

test('its card says all of it', () => {
  const row = (id) => Object.fromEntries(CH.itemStats(ITEMS[id]).map((r) => [r.label, r.value]));
  for (const id of Object.keys(STONES)) assert.match(row(id).Purse, /each time your purse doubles/);
  assert.match(row('philosophers_stone')['Grants: Elixir of Life'], /^Only to a Grand Alchemist\. .*once a battle/);
});
