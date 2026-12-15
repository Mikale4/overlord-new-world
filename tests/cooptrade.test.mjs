import test from 'node:test';
import assert from 'node:assert/strict';
import { CoopTrade } from '../js/game/cooptrade.js';

function pair() {
  const peers = {};
  for (const key of ['a', 'b']) {
    const g = { mode: 'explore', S: { coop: {}, inv: [{ id: 'wood', n: 3 }], coin: 42 },
      save: () => true, ui: { toast() {}, coopPrompt(_, y, n, fn) { g.respond = fn; } } };
    const C = { handlers: {}, on(k, f) { this.handlers[k] = f; }, listen() {}, person: k => peers[k], nameOf: k => k,
      send(to, m) { if (m.k === 'trade.answer') g.answer = m;
        if (!this.drop || m.k !== this.drop) peers[to].C.handlers[m.k](key, m);
        return true; } };
    peers[key] = { g, C, S: g.S, t: new CoopTrade(g, C) };
  }
  return peers;
}
const wood = { id: 'wood', n: 2 }, coin = { id: '$', n: 12 };
test('trade retries after lost receipt and settles exactly once', () => {
  const { a, b } = pair();
  a.C.drop = 'trade.result';
  assert.equal(a.t.offer('b', wood, coin), null);
  b.g.respond(true);
  assert.equal(b.S.coin, 30);
  assert.ok(b.S.tradePending);
  a.C.drop = null;
  b.C.ticks[0]();
  b.C.send('a', b.g.answer);
  assert.deepEqual([a.S.coin, b.S.coin, a.S.inv[0].n, b.S.inv[0].n], [54, 30, 1, 5]);
  assert.equal(b.S.tradePending, null);
});
test('gifts require consent, changed inventory or failed save returns payment', () => {
  const { a, b } = pair();
  a.t.offer('b', coin, null); b.g.respond(false);
  assert.equal(b.S.coin, 42);
  a.t.offer('b', coin, null); b.g.respond(true);
  assert.deepEqual([a.S.coin, b.S.coin], [30, 54]);
  a.t.offer('b', wood, coin); a.S.inv[0].n = 1; b.g.respond(true);
  assert.equal(b.S.coin, 54);
  a.S.inv[0].n = 3; a.g.save = () => false;
  a.t.offer('b', wood, coin); b.g.respond(true);
  assert.deepEqual([a.S.coin, b.S.coin, a.S.inv[0].n], [30, 54, 3]);
  for (const x of [{ id: 'package', n: 1 }, { id: '$', n: -1 }, { id: 'wood', n: 1.5 }]) assert.ok(a.t.offer('b', x, null));
});
