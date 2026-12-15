import {test} from 'node:test';
import assert from 'node:assert/strict';
import {canPursue, canRecall, recall} from '../js/game/pursuit.js';

const old = () => ({
  t: 9000, coop: {founder:'Wawa'}, lair:{id:'tiz'}, clem:{n:3},
  flags:{'clementine.spared':1,'clementine.gone':1}
});

test('old hunts stay with creator and new hunts stay with initiator', () => {
  const S = old();
  assert.ok(canPursue(S,'Wawa'));
  assert.ok(!canPursue(S,'Mihe'));
  S.clem.owner='Mikhail';
  assert.ok(!canPursue(S,'Wawa'));
  assert.ok(canPursue(S,'Mikhail'));
  delete S.coop;
  assert.ok(canPursue(S));
});

test('legacy departure may be recovered once, without changing the world clock', () => {
  const S = old();
  assert.ok(!recall(S,'Mihe'));
  assert.ok(recall(S,'Wawa'));
  assert.deepEqual(S.clem,{owner:'Wawa',n:2,next:12600});
  assert.equal(S.t,9000);
  assert.ok(!S.flags['clementine.gone']);
  S.flags['clementine.gone']=1;
  S.clem.n=3;
  assert.ok(!recall(S,'Wawa'));
});

test('no reset of deaths, recruitment, active hunts or lost lairs', () => {
  for (const flag of ['dead','joined']) {
    const S = old();
    S.flags['clementine.'+flag]=1;
    assert.ok(!canRecall(S,'Wawa'));
  }
  const S=old();
  S.lair.lost=true;
  assert.ok(!canRecall(S,'Wawa'));
  S.guild={};
  delete S.flags['clementine.gone'];
  assert.ok(!canRecall(S,'Wawa'));
});
