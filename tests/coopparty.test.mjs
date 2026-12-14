// Parties between players (game/coopparty.js): room for the companions a member takes on while in the party.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CoopParty } from '../js/game/coopparty.js';

const link = (me, sent) => ({ meKey: me, meName: me, on() {}, listen() {}, send: (to, m) => { sent.push([to, m]); return true; }, nameOf: (k) => k, person: () => ({}) });
const game = (S, maxBase = 3) => {
  const g = { S, ui: { coopChanged() {}, partyChanged() {}, toast() {} }, journal() {}, entities: { syncCompanions() {} }, companionWait(id) { S.companions[id].waitAt = { x: 0 }; } };
  g.maxParty = () => { const cp = g.party, mine = cp?.myComps(); return mine != null ? mine + cp.free() : maxBase - (cp?.taken() || 0); };
  return g;
};

test('a member who hires someone takes one of the leader\'s free places', () => {
  const sa = [], sb = [];
  const gA = game({ party: [], companions: {} }), A = new CoopParty(gA, link('A', sa)); gA.party = A;
  const SB = { party: [], companions: {} }, gB = game(SB), B = new CoopParty(gB, link('B', sb)); gB.party = B;
  A.add('B', 0); // B joins with nobody
  const told = sa.find(([to, m]) => to === 'B' && m.k === 'p.state');
  B.asked.set('A', Date.now());
  B.gotState('A', told[1]);
  assert.equal(B.myComps(), 0);
  assert.equal(B.free(), 2, 'the leader has two places free (three, less one for B)');
  assert.equal(gB.maxParty(), 2, 'so B can take someone on');
  // B hires someone: B's game asks the leader for a place, and is given it
  SB.party.push('hal'); SB.companions.hal = { name: 'Hal' };
  B.update = B.update.bind(B); gB.mode = 'explore'; gB.player = { body: { pos: { x: 0, z: 0 } } };
  sb.length = 0; B.watch = () => {}; B.update();
  const ask = sb.find(([to, m]) => to === 'A' && m.k === 'p.comps');
  assert.equal(ask?.[1].n, 1);
  sa.length = 0;
  A.gotComps('B', ask[1]);
  assert.equal(A.p.members.find((m) => m.key === 'B').comps, 1);
  B.gotState('A', sa.find(([to, m]) => to === 'B' && m.k === 'p.state')[1]);
  assert.equal(B.myComps(), 1); assert.equal(B.free(), 1);
  assert.ok(!SB.companions.hal.waitAt, 'Hal stays with B');
  // a leader with no room left: the newest one waits
  A.p.members.find((m) => m.key === 'B').comps = 1;
  sa.length = 0;
  A.room = () => 0;
  A.gotComps('B', { n: 2 });
  assert.equal(A.p.members.find((m) => m.key === 'B').comps, 1, 'no more room given');
});
