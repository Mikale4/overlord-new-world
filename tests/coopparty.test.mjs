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

test('a member\'s hired characters count among what they bring; a player a member hires comes in through the leader', () => {
  const sa = [], sb = [];
  const gA = game({ party: [], companions: {} }), A = new CoopParty(gA, link('A', sa)); gA.party = A;
  const SB = { party: [], companions: {} }, gB = game(SB), lB = link('B', sb), B = new CoopParty(gB, lB); gB.party = B;
  A.add('B', 0);
  B.asked.set('A', Date.now());
  B.gotState('A', sa.find(([to, m]) => to === 'B' && m.k === 'p.state')[1]);
  // B hires a character whose player is away: it takes a place, so B asks the leader for one
  lB.hire = { placesTaken: () => 1 };
  gB.mode = 'explore'; gB.player = { body: { pos: { x: 0, z: 0 } } }; B.watch = () => {};
  sb.length = 0; B.update();
  assert.equal(sb.find(([to, m]) => to === 'A' && m.k === 'p.comps')?.[1].n, 1);
  sa.length = 0; A.gotComps('B', { n: 1 });
  B.gotState('A', sa.find(([to, m]) => to === 'B' && m.k === 'p.state')[1]);
  assert.equal(B.myComps(), 1);
  // a companion of B's on top: room for it only from the leader's free places, not the hired one's
  SB.party.push('hal'); SB.companions.hal = { name: 'Hal' };
  B.changed();
  assert.ok(!SB.companions.hal.waitAt, 'the leader has a place free for Hal');
  B.p.free = 0; B.changed();
  assert.ok(SB.companions.hal.waitAt && SB.companions.hal.coopAside, 'none free: Hal waits, the hired one keeps its place');
  // B hires a player who is here: the leader brings them in
  sb.length = 0; B.bring('R', 0);
  assert.deepEqual(sb.at(-1), ['A', { k: 'p.bring', key: 'R', comps: 0 }]);
  A.gotBring('B', { key: 'R', comps: 0 });
  assert.ok(A.inParty('R'), 'in the party');
  A.gotBring('Z', { key: 'Q', comps: 0 });
  assert.ok(!A.inParty('Q'), 'only a member can bring someone in');
});
