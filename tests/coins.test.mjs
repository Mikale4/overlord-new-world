// Coins: copper, silver, gold and platinum (core/math.js fmtCoins). 10 copper = 1 silver, 10 silver = 1 gold,
// 100 gold = 1 platinum. Amounts are kept in copper; only the writing changes.
import test from 'node:test';
import assert from 'node:assert/strict';
const { fmtCoins } = await import('../js/core/math.js');

test('small sums are written as before', () => {
  assert.equal(fmtCoins(0), '0c');
  assert.equal(fmtCoins(7), '7c');
  assert.equal(fmtCoins(27), '2s 7c');
  assert.equal(fmtCoins(5650), '56g 5s');
  assert.equal(fmtCoins(9999), '99g 9s 9c');
});

test('100 gold make a platinum, and a fortune reads in platinum', () => {
  assert.equal(fmtCoins(10000), '1p');
  assert.equal(fmtCoins(600027), '60p 2s 7c', 'six thousand gold, two silver and seven copper');
  assert.equal(fmtCoins(1234567), '123p 45g 6s 7c');
  assert.equal(fmtCoins(-5), '0c');
  assert.equal(fmtCoins(10000.4), '1p');
});
