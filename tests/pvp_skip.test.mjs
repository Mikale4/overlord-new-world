// Skip in a fight between two players (game/cooppvp.js skipPress/skipHeard/CoopPvp.skipPress, game/battleview.js
// canSkip/pvpSkip). The owner: "pressing the skip button should prompt both players with a choice. if both players
// agree to skip then it happens. both players can skip as early as round 1. this exception is for real-time battles
// only. to prevent prompt spamming, the prompt only appears the first time. if players deny to skip, but then hit the
// skip button again, instead of a prompt, the skip button will now pulsate, alerting both players visually that it
// has been pressed again."
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.performance ||= { now: () => Date.now() };
const P = await import('../js/game/cooppvp.js');
const { BattleView } = await import('../js/game/battleview.js');
const { newVote, skipPress, skipHeard, skipPulsing, SKIP_ASK_MS, SKIP_PULSE_MS, CoopPvp } = P;

test('the vote: one prompt, then presses that pulse, and a press while the other pulses is the second yes', () => {
  const A = newVote('x'), B = newVote('x');
  assert.equal(skipPress(A, 1000), 'ask', 'the first press asks');
  assert.equal(skipPress(A, 2000), 'wait', 'pressing again while they have not answered: still waiting');
  assert.equal(skipHeard(B, 'ask', 1100), 'prompt', 'the other player is asked');
  A.waiting = 0; // (they said no: cooppvp.js gotSkip)
  assert.equal(skipPress(B, 3000), 'ping', 'the one asked presses later: no prompt, a pulse');
  assert.equal(skipPress(A, 5000), 'ping', 'and the one who asked: no second prompt either');
  assert.equal(skipHeard(B, 'ping', 5100), 'go', 'both pressed within the pulse: you both agree');
  const C = newVote('y'), D = newVote('y');
  skipPress(C, 0); skipHeard(D, 'ask', 10); C.waiting = 0;
  assert.equal(skipPress(C, 1000), 'ping');
  assert.equal(skipHeard(D, 'ping', 1010), 'pulse', 'the other one only pulses');
  assert.ok(skipPulsing(C, 2000) && skipPulsing(D, 2000), 'on both screens');
  assert.equal(skipPress(D, 1010 + SKIP_PULSE_MS - 1), 'go', 'pressing it while it pulses agrees');
  const E = newVote('z'), F = newVote('z');
  skipPress(E, 0); skipHeard(F, 'ask', 10); E.waiting = 0;
  skipPress(E, 1000); skipHeard(F, 'ping', 1010);
  assert.equal(skipPulsing(F, 1010 + SKIP_PULSE_MS + 1), false, 'the pulse runs out');
  assert.equal(skipPress(F, 1010 + SKIP_PULSE_MS + 1), 'ping', 'a press after it ran out is a fresh press, not a yes');
  const G = newVote('w'), H = newVote('w');
  skipPress(G, 100); skipPress(H, 105);
  assert.equal(skipHeard(G, 'ask', 120), 'go', 'both asked at once: both want it');
  const I = newVote('v');
  skipPress(I, 100);
  assert.equal(skipPress(I, 150), 'wait');
  assert.equal(skipPress(I, 100 + SKIP_ASK_MS + 4001), 'ping', 'an answer that never came lapses; the prompt is not shown again');
  I.done = true;
  assert.equal(skipPress(I, 0), 'done');
});

test('Skip in a fight between players: from round 1 for its players, not for watchers or other shared fights', () => {
  const v = Object.create(BattleView.prototype);
  v.g = { coop: { meKey: 'bob' } };
  v.watch = null; v.over = false; v.skip = false; v.auto = false;
  v.b = { state: 'active', round: 1, turn: 1, shared: true, coop: {}, meta: { coopPvp: true, pvpAtk: 'ann', pvpDef: 'bob' } };
  assert.equal(v.canSkip(), true, 'the one attacked, round 1');
  v.g.coop.meKey = 'ann';
  assert.equal(v.canSkip(), true, 'the attacker, round 1');
  v.b.coop.watch = true;
  assert.equal(v.canSkip(), false, 'someone watching their fight');
  v.b.coop.watch = false; v.g.coop.meKey = 'cat';
  assert.equal(v.canSkip(), false, 'not one of its two players');
  v.b.meta = {}; v.g.coop.meKey = 'ann';
  assert.equal(v.canSkip(), false, 'a fight together against monsters: still no Skip');
  v.b.meta = { coopPvp: true, pvpAtk: 'ann', pvpDef: 'bob' }; v.skip = true;
  assert.equal(v.canSkip(), false, 'already skipping');
});

// Two games and a watcher, wired by a fake network: what each player sees and does.
function world() {
  const games = {}, inbox = [];
  const mk = (me, other) => {
    const hand = {};
    const C = {
      meKey: me, on: (k, fn) => { hand[k] = fn; }, menu: [],
      send: (to, m) => { inbox.push({ to, from: me, m }); return true; },
      nameOf: (k) => k.toUpperCase(), person: (k) => (games[k] ? { name: k } : null),
    };
    const b = { shared: true, state: 'active', coop: { bid: 'f1', owner: 'ann', watchers: ['cat'], watch: me === 'cat' }, meta: { coopPvp: true, pvpAtk: 'ann', pvpDef: 'bob' } };
    const seen = { toasts: [], logs: [], pulses: 0, skipped: 0, prompts: [] };
    const view = { b, over: false, log: (h) => seen.logs.push(h), renderUI() {}, skipPulse: () => seen.pulses++, startSkip: (force) => { if (force) seen.skipped++; } };
    const g = {
      battle: b, battleView: view,
      ui: { toast: (t) => seen.toasts.push(t), coopPrompt: (html, y, n, cb) => { seen.prompts.push({ html, cb }); return () => {}; } },
    };
    const pvp = new CoopPvp(g, C);
    games[me] = { pvp, hand, seen, g };
  };
  mk('ann'); mk('bob'); mk('cat');
  const flush = () => { while (inbox.length) { const { to, from, m } = inbox.shift(); games[to]?.hand[m.k]?.(from, m); } };
  return { games, flush };
}

test('first press: the other player is asked once; a yes skips both games and the watcher', () => {
  const { games: W, flush } = world();
  W.ann.pvp.skipPress(); flush();
  assert.equal(W.bob.seen.prompts.length, 1, 'Bob is asked');
  assert.match(W.bob.seen.prompts[0].html, /ANN wants to skip/);
  assert.ok(W.ann.seen.toasts.some((t) => /Asking BOB/.test(t)));
  W.ann.pvp.skipPress(); flush();
  assert.equal(W.bob.seen.prompts.length, 1, 'pressing again while waiting does not ask again');
  W.bob.seen.prompts[0].cb(true); flush();
  assert.equal(W.ann.seen.skipped, 1, 'Ann skips');
  assert.equal(W.bob.seen.skipped, 1, 'Bob skips');
  assert.equal(W.cat.seen.skipped, 1, 'Cat, watching, races on with them');
});

test('a no, then presses pulse on both screens; pressing while it pulses skips', () => {
  const { games: W, flush } = world();
  W.ann.pvp.skipPress(); flush();
  W.bob.seen.prompts[0].cb(false); flush();
  assert.ok(W.ann.seen.toasts.some((t) => /BOB wants to fight on/.test(t)));
  assert.equal(W.ann.seen.skipped + W.bob.seen.skipped, 0);
  W.ann.pvp.skipPress(); flush();
  assert.equal(W.bob.seen.prompts.length, 1, 'no second prompt');
  assert.ok(W.ann.seen.pulses >= 2 && W.bob.seen.pulses >= 1, 'the button pulses on both screens');
  assert.equal(W.bob.pvp.skipLook().theirs, true, "Bob's button: Ann's press stands");
  assert.equal(W.ann.pvp.skipLook().pulse, true, "Ann's button pulses too");
  W.bob.pvp.skipPress(); flush();
  assert.equal(W.ann.seen.skipped, 1);
  assert.equal(W.bob.seen.skipped, 1);
  assert.equal(W.cat.seen.skipped, 1);
  W.ann.pvp.skipPress(); flush();
  assert.equal(W.ann.seen.skipped, 1, 'once skipped, a press does nothing more');
});

test('the one attacked can be the first to ask; an opponent who left the world is not waited on', () => {
  const { games: W, flush } = world();
  W.bob.pvp.skipPress(); flush();
  assert.equal(W.ann.seen.prompts.length, 1, 'Ann is asked');
  W.ann.seen.prompts[0].cb(true); flush();
  assert.equal(W.bob.seen.skipped, 1);
  assert.equal(W.cat.seen.skipped, 1, "the owner's game (Ann's) tells the watcher");
  const X = world();
  delete X.games.bob; // (Bob dropped out: Auto plays his side)
  X.games.ann.pvp.skipPress(); X.flush();
  assert.equal(X.games.ann.seen.skipped, 1, 'nobody to ask: it skips');
});
