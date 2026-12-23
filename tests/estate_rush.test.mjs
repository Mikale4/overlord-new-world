// Hire workers on your land (rpg/estate.js rush): a building or the palisade going up is finished at once, at RUSH
// times its price for what is still to build.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as EST from '../js/rpg/estate.js';
import { DAY } from '../js/sim/time.js';

const land = (coin = 1e6) => { const S = { t: 100 * DAY, coin, inv: [], npcs: {}, estate: EST.newEstate('meadow', 100 * DAY) }; return S; };

test('a manor just ordered costs RUSH times its price, and stands once paid', () => {
  const S = land();
  assert.ok(EST.build(S, 15, 'manor', S.t));
  const paid = S.coin, price = EST.rushPrice(S, 15, S.t);
  assert.equal(price, EST.BUILDINGS.manor.cost * EST.RUSH);
  assert.equal(EST.rush(S, 15, S.t), null);
  assert.equal(S.coin, paid - price);
  assert.deepEqual(EST.finishBuilds(S, S.t), [{ lot: 15, kind: 'manor' }]);
  assert.ok(EST.manor(S));
  assert.equal(EST.rushPrice(S, 15, S.t), 0);
  assert.match(EST.rush(S, 15, S.t), /already built/);
});

test('half built costs half; too poor, and nothing there, are refused', () => {
  const S = land();
  EST.build(S, 15, 'manor', S.t);
  const half = S.t + (EST.BUILDINGS.manor.days * DAY) / 2;
  assert.equal(EST.rushPrice(S, 15, half), (EST.BUILDINGS.manor.cost * EST.RUSH) / 2);
  S.coin = 10;
  assert.match(EST.rush(S, 15, half), /A crew asks .* to finish it at once; you have/);
  assert.equal(S.coin, 10);
  assert.ok(S.estate.lots[15].building);
  assert.match(EST.rush(S, 3, half), /Nothing is being built there/);
});

test('the palisade can be rushed too', () => {
  const S = land();
  EST.build(S, 15, 'manor', S.t); EST.rush(S, 15, S.t); EST.finishBuilds(S, S.t);
  assert.ok(EST.buildWorks(S, 'palisade', S.t));
  assert.equal(EST.rushPrice(S, 'palisade', S.t), EST.WORKS.palisade.cost * EST.RUSH);
  assert.equal(EST.rush(S, 'palisade', S.t), null);
  assert.deepEqual(EST.finishBuilds(S, S.t), [{ works: 'palisade' }]);
  assert.ok(EST.worksDone(S, 'palisade'));
});
