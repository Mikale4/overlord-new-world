// Turns taken together in a fight between players' games (rpg/combat.js openTogether; game/coopbattle.js;
// game/battleview.js): when players' turns come back to back they are open at once, each player gives the orders for
// their own as they like, and the orders are played one at a time in the one order the fight's owner gives them, so
// every game still plays the same fight.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { newCharacter, addClassLevel, gainXP } from '../js/rpg/character.js';
import { startingKit } from '../js/data/kits.js';
import { CoopBattle, battleHash } from '../js/game/coopbattle.js';

const flatGrid = (w = 13, h = 11) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const hero = (cls, lvl, name) => {
  const c = newCharacter({ name, race: 'human', cls, equip: startingKit('human', cls).equip, attrs: { str: 14, dex: 14, con: 14, int: 14, wis: 14, cha: 10 } });
  for (let i = 1; i < lvl; i++) { gainXP(c, 1e6); addClassLevel(c, cls); }
  c.pendingLevels = 0;
  return c;
};
const link = (me, sent = []) => ({ meKey: me, on: () => {}, listen: () => {}, send: (to, m) => sent.push({ to, ...m }), party: { others: () => [] }, ticks: [], tags: [], menu: [] });
const game = () => ({ S: { inv: [], npcs: {}, companions: {}, player: null }, coop: null, battleView: {}, ui: { toast() {} }, journal() {}, mode: 'battle' });

// Ava and her mage Mir (player A), Bo (player B), four foes. shared: a fight between players' games.
function fight(seed = 77, shared = true) {
  const a = unitFromChar(hero('fighter', 4, 'Ava'), 'ally', { controlled: true, uid: 'player' });
  const m = unitFromChar(hero('mage', 4, 'Mir'), 'ally', { controlled: false, uid: 'mir' });
  const b2 = unitFromChar(hero('cleric', 4, 'Bo'), 'ally', { controlled: true, uid: 'B~player' });
  a.owner = 'A'; m.owner = 'A'; b2.owner = 'B';
  const foes = [0, 1, 2, 3].map((i) => unitFromMonster(i % 2 ? 'goblin' : 'wolf', 'enemy', { lvl: 4, uid: 'foe' + i }));
  for (const f of foes) f.owner = 'A';
  const b = new Battle({ grid: flatGrid(), seed, allies: [a, m, b2], enemies: foes, inv: [{ id: 'potion_minor', n: 2 }], placement: { anchor: { x: 6, z: 2 }, dir: { x: 0, z: 1 } } });
  b.shared = shared; b.invs = { A: b.inv, B: [{ id: 'potion_minor', n: 1 }] };
  b.coop = { bid: 'A:1', owner: 'A', players: ['A', 'B'], n: 0, taken: new Set(), auto: new Set(), watchers: [] };
  b.meta = {};
  b.events.length = 0;
  return b;
}
const U = (b, uid) => b.units.find((u) => u.uid === uid);
// who is ready first: the rest wait
function lineUp(b, cts) { for (const u of b.units) u.ct = cts[u.uid] ?? 0; }
// what a game does with an order (battleview.js applyOrder), for the engine's part of it
function apply(b, c) {
  const u = U(b, c.uid);
  if (b.open?.includes(u.uid)) b.cur = u;
  if (c.op === 'move') b.move(u, c.x, c.z);
  else if (c.op === 'end') b.endTurn(u);
  else if (c.op === 'ai') b.runAI(u);
  b.events.length = 0;
}

test('players\' turns back to back open together: one each, on one side, theirs to command', () => {
  const b = fight();
  lineUp(b, { player: 120, 'B~player': 110, mir: 105 });
  const t0 = b.turn;
  const u = b.next();
  assert.equal(u.uid, 'player');
  assert.deepEqual(b.open, ['player', 'B~player'], 'Bo\'s turn, next in line, is open too');
  assert.equal(b.turn, t0 + 2, 'two turns begun');
  assert.equal(b.cur, u);
  assert.ok(U(b, 'B~player').ct < 100 && !U(b, 'B~player').acted);
  assert.ok(b.events.some((e) => e.type === 'together' && /Ava and Bo act at the same time/.test(e.text)));
  // Bo's player answers first: Bo moves and ends; Ava's turn is still open, and no new turn begins for it
  const bo = U(b, 'B~player');
  apply(b, { op: 'move', uid: 'B~player', x: bo.x + 1, z: bo.z });
  assert.equal(bo.moved, true);
  apply(b, { op: 'end', uid: 'B~player' });
  assert.deepEqual(b.open, ['player']);
  const again = b.next();
  assert.equal(again.uid, 'player'); assert.equal(b.turn, t0 + 2, 'the same turn, not a new one');
  apply(b, { op: 'end', uid: 'player' });
  const n = b.next();
  assert.ok(n && n.uid !== 'player' && b.turn === t0 + 3, 'and then the fight goes on');
});

test('not together: the next in line a foe, a companion the AI runs, the same player\'s, or a fight on one game', () => {
  for (const [cts, why] of [
    [{ player: 120, foe0: 115, 'B~player': 110 }, 'a foe between them'],
    [{ player: 120, mir: 115, 'B~player': 110 }, 'Mir, on the AI, between them'],
  ]) {
    const b = fight();
    lineUp(b, cts);
    b.next();
    assert.ok(!b.open?.length, why);
  }
  const b = fight();
  U(b, 'mir').controlled = true;
  lineUp(b, { player: 120, mir: 115 });
  b.next();
  assert.ok(!b.open?.length, 'Mir is Ava\'s player\'s too: one at a time for them');
  const solo = fight(77, false);
  lineUp(solo, { player: 120, 'B~player': 110 });
  solo.next();
  assert.ok(!solo.open?.length, 'only in a fight shared between games');
});

test('a status put on a turn open together counts from that unit\'s next turn, as on its own', () => {
  const b = fight();
  lineUp(b, { player: 120, 'B~player': 110 });
  b.next();
  const bo = U(b, 'B~player');
  b.applyStatus(U(b, 'player'), bo, 'haste', 1, 3);
  assert.equal(bo.statuses.find((s) => s.id === 'haste')?.fresh, true);
});

test('every game plays the same fight, whichever player\'s orders come first', () => {
  const run = (rev) => {
    const own = fight(91), net = new CoopBattle(game(), link('A'));
    // Ava and Bo as quick as each other, a step apart: their turns keep coming back to back
    U(own, 'player').s.speed = U(own, 'B~player').s.speed = 12;
    lineUp(own, { player: 90, 'B~player': 88 });
    const copy = new CoopBattle(game(), link('B')).unpack(net.pack(own));
    copy.coop = own.coop;
    let groups = 0, turns = 0;
    while (own.state === 'active' && turns++ < 400) {
      const u = own.next(), v = copy.next();
      assert.equal(v?.uid, u?.uid);
      if (!u) break;
      if (own.open?.length > 1) groups++;
      assert.deepEqual(copy.open, own.open);
      const open = own.open?.length ? own.openUnits().map((w) => w.uid) : [u.uid];
      for (const id of rev ? [...open].reverse() : open) {
        if (own.state !== 'active' || !own.isOpen(U(own, id))) continue;
        apply(own, { op: 'ai', uid: id }); apply(copy, { op: 'ai', uid: id });
        assert.equal(battleHash(copy), battleHash(own), `the same after ${id}'s turn (${turns})`);
      }
      own.events.length = copy.events.length = 0;
    }
    assert.notEqual(own.state, 'active', 'the fight ended');
    assert.equal(copy.state, own.state);
    return groups;
  };
  assert.ok(run(false) > 0, 'turns were taken together');
  assert.ok(run(true) > 0);
});

// The owner's game, with Ava's and Bo's turns open together: its view stands choosing for Ava.
function owned() {
  const sent = [], g = game(), C = link('A', sent), net = new CoopBattle(g, C), b = fight();
  net.reset(b);
  g.battle = b;
  lineUp(b, { player: 120, 'B~player': 110 });
  b.next();
  const v = g.battleView, played = [];
  Object.assign(v, { b, mode: 'idle', cur: U(b, 'player'), mine: (u) => u?.owner === 'A', waitingOrder: false, busy: false, playing: 0, inFlight: null,
    applyOrder(c) { played.push(c.uid + ':' + c.op); apply(b, c); if (!b.cur) b.next(); v.cur = b.openUnits().find((u) => u.owner === 'A') || b.cur; } });
  return { b, net, sent, v, played };
}

test('the owner plays an order for a turn open together that was given before another player\'s was played', () => {
  const { b, net, sent, played } = owned();
  const h0 = battleHash(b);
  // the owner (Ava) moves first; Bo's order was made before that move was played on Bo's game
  const ava = U(b, 'player');
  net.order(b, { op: 'move', uid: 'player', x: ava.x + 1, z: ava.z });
  assert.equal(net.applied, 1);
  net.gotReq('B', { bid: b.coop.bid, t: b.turn, n: 0, h: h0, c: { op: 'end', uid: 'B~player' } });
  net.tick();
  assert.deepEqual(played, ['player:move', 'B~player:end']);
  assert.equal(net.applied, 2);
  assert.ok(!sent.some((m) => m.k === 'b.start' && m.why === 'sync'), 'nobody is put right: nothing drifted');
  assert.deepEqual(sent.filter((m) => m.k === 'b.o').map((m) => m.n), [1, 2]);
  // Bo's turn is over now: an order for it made before is out of date (Bo's game is sent the battle as it stands)
  net.gotReq('B', { bid: b.coop.bid, t: b.turn, n: 1, h: h0, c: { op: 'move', uid: 'B~player', x: 1, z: 1 } });
  assert.equal(sent.at(-1).why, 'sync');
});

test('a player who does nothing with a turn open together is played by Auto, while the owner still chooses', () => {
  const { b, net, played } = owned();
  net.tick();
  const key = 'B~player:' + b.turn;
  assert.ok(b.coop.waits.has(key), 'Bo\'s turn is timed');
  b.coop.waits.set(key, performance.now() - 130000);
  net.tick();
  assert.deepEqual(played, ['B~player:ai']);
  assert.ok(b.coop.auto.has('B') && b.coop.taken.has(b.turn + ':B~player'));
});

test('on another game, an order for a turn open together is played while that player chooses for their own', () => {
  const sent = [], g = game(), C = link('B', sent), net = new CoopBattle(g, C), b = fight();
  net.reset(b);
  g.battle = b;
  lineUp(b, { player: 120, 'B~player': 110 });
  b.next();
  const v = g.battleView, played = [];
  Object.assign(v, { b, mode: 'idle', cur: U(b, 'B~player'), mine: (u) => u?.owner === 'B', waitingOrder: false, busy: false, playing: 0, inFlight: null,
    applyOrder(c, mine) { played.push([c.uid, mine]); apply(b, c); } });
  // Ava's move comes from the owner while Bo's player is still choosing
  net.gotOrder('A', { bid: b.coop.bid, n: 1, c: { op: 'move', uid: 'player', x: 7, z: 3 } });
  assert.deepEqual(played, [['player', false]]);
  // not while a blow is still playing here
  v.playing = 1;
  net.gotOrder('A', { bid: b.coop.bid, n: 2, c: { op: 'end', uid: 'player' } });
  assert.equal(played.length, 1);
  v.playing = 0; net.pump();
  assert.deepEqual(played.at(-1), ['player', false]);
  // Bo's own order, sent and come back, is Bo's
  v.inFlight = 'B~player'; v.waitingOrder = true;
  net.gotOrder('A', { bid: b.coop.bid, n: 3, c: { op: 'end', uid: 'B~player' } });
  assert.deepEqual(played.at(-1), ['B~player', true]);
  assert.equal(v.inFlight, null);
});
