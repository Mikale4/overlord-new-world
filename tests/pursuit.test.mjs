import {test} from 'node:test';
import assert from 'node:assert/strict';
import {canPursue, canRecall, recall, nextHunt, huntDue} from '../js/game/pursuit.js';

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

test('she comes back every day', () => {
  const D = 86400, H = 3600;
  for (const t of [2 * D + 8.5 * H, 2 * D + 60, 2 * D + 23.9 * H]) for (const r of [0, 0.4, 0.999]) {
    const n = nextHunt(t, r);
    assert.equal(Math.floor(n / D), 3, 'the very next day');
    assert.ok(n % D >= 6 * H && n % D < 18 * H, 'by daylight');
  }
  // a hunt the older rule had put further off comes forward; one that is due is due
  const S = { t: 2 * D + 20 * H, clem: { n: 1, next: 4 * D + 2 * H } };
  assert.ok(!huntDue(S)); assert.equal(Math.floor(S.clem.next / D), 3);
  S.t = 3 * D + 18 * H; assert.ok(huntDue(S));
});
