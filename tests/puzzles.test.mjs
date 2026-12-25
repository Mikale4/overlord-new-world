// The mentors' tests that are thought out (sim/puzzles.js, data/trialwords.js; #372): their words are whole, each can be
// done by whoever thinks, at every tier, and not by whoever guesses.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RNG } from '../js/core/math.js';
import { Riddle, Read, Tempt, Make, Command, Trade, Stairs, clash } from '../js/sim/puzzles.js';
import { RIDDLES, CASES, OFFERS, MAKES, MAKE_OF, GOODS } from '../js/data/trialwords.js';
import { MENTORS } from '../js/data/mentors.js';
import { ITEMS } from '../js/data/items.js';

const rate = (n, f) => { let k = 0; for (let s = 1; s <= n; s++) k += f(new RNG(s * 97 + 5), new RNG(s * 13 + 1)) ? 1 : 0; return k / n; };
const over = (T) => { assert.ok(T.over, 'ended'); assert.ok(!/undefined|NaN/.test(T.over.how), T.over.how); return T.over.pass; };

test('the words: whole, four different answers, pictures that exist, no dashes', () => {
  assert.equal(new Set(RIDDLES.map((r) => r[0])).size, RIDDLES.length); assert.ok(new Set(RIDDLES.map((r) => r[1])).size >= RIDDLES.length - 1, 'no answer twice');
  for (const [q, a, no, why] of RIDDLES) { assert.equal(new Set([a, ...no]).size, 4, q); assert.ok(why); assert.ok(RIDDLES.find((x) => x[0] === q)[4] || !q.toLowerCase().includes(a.toLowerCase().replace(/^(a|an|the|your) /, '') + ' '), 'gives itself away: ' + a); }
  for (const c of CASES) { assert.ok(c.what && c.facts.length && c.why); for (const [w, k] of c.lies) assert.ok(k === 0 ? c.who[w].says : c.who[w].ask[k - 1]?.[1], c.title); assert.equal(new Set(c.lies.map((l) => l[0])).size, 1, 'one liar: ' + c.title); }
  for (const t of [0, 1, 2]) assert.ok(CASES.filter((c) => c.t === t).length >= 3);
  for (const m of Object.values(MAKES)) { assert.equal(m.parts.length, 6); for (const p of m.parts) assert.ok(ITEMS[p[2]], p[2]); }
  for (const g of GOODS) assert.ok(ITEMS[g[2]]);
  for (const [id, m] of Object.entries(MENTORS)) if (m.test === 'make') assert.ok(MAKES[MAKE_OF[id]], id + ' makes something'); 
  assert.ok(!/—|–/.test(JSON.stringify([RIDDLES, CASES, OFFERS, MAKES])));
});
test('riddles: who knows passes, who guesses does not; the circle can always be lit', (t) => {
  for (const tier of [0, 1, 2]) {
    const play = (rng, r, good) => { const T = new Riddle(tier, rng); while (!T.over && T.list[T.k]) { const q = T.list[T.k]; T.answer(good ? q.right : r.int(0, 3)); T.next(); }
      if (T.ring && !T.over) { const R = T.ring, n = R.n; let best = null; for (let m = 1; m < 1 << n; m++) { const on = [...R.start]; let c = 0; for (let i = 0; i < n; i++) if (m >> i & 1) { T.turn(on, i); c++; } if (on.every(Boolean) && (!best || c < best.length)) best = [...Array(n).keys()].filter((i) => m >> i & 1); } assert.ok(best && best.length <= R.moves, 'the circle'); if (good) best.forEach((i) => T.touch(i)); else while (!T.over) { while (R.left > 0 && !T.over) T.touch(r.int(0, n - 1)); if (!T.over) T.again(); } } return over(T); };
    assert.equal(rate(40, (a, b) => play(a, b, true)), 1); const g = rate(300, (a, b) => play(a, b, false)); t.diagnostic(`tier ${tier} guessing: ${Math.round(g * 100)}%`); assert.ok(g < [0.2, 0.06, 0.03][tier]);
  }
  const T = new Riddle(0, new RNG(4), { asked: RIDDLES.map((_, i) => i).filter((i) => i > 5) }); assert.ok(T.list.every((r) => r.id <= 5), 'not the ones you have had');
});
test('the liar: found by whoever asks the right thing, never by pointing about', (t) => {
  CASES.forEach((c, i) => { // every lie not told unasked can be got at with the questions there are
    const T = new Read(c.t, new RNG(1)); T.cases = [i]; T.k = 0; T.open(); const [w, k] = c.lies[c.lies.length - 1]; if (k) assert.ok(T.ask(w, k)); assert.equal(T.accuse(w, k), true); T.next(); assert.ok(over(T));
  });
  for (const tier of [0, 1, 2]) { const g = rate(400, (a, r) => { const T = new Read(tier, a); while (!T.over) { const L = T.c.who.flatMap((p, w) => p.ask.map((_, k) => [w, k + 1]).filter(([x, y]) => !T.said[x][y])); if (T.left && L.length) { T.ask(...r.pick(L)); continue; } const H = T.said.flatMap((s, w) => Object.keys(s).map((k) => [w, +k])); if (T.accuse(...r.pick(H))) T.next(); } return over(T); }); t.diagnostic(`tier ${tier} pointing about: ${Math.round(g * 100)}%`); assert.ok(g < [0.4, 0.2, 0.2][tier]); }
});
test('the voice: listening passes, taking everything or nothing does not', (t) => {
  for (const tier of [0, 1, 2]) {
    const play = (rng, r, how) => { const T = new Tempt(tier, rng); assert.ok(T.need <= T.best()); while (!T.over) { const o = T.at; let take = how === 'all' ? true : how === 'none' ? false : how === 'coin' ? r.chance(0.5) : null; if (take == null) { const sure = r.chance(0.8), c = sure ? o.cost : (T.look() ? o.cost : Math.min(3, o.cost + 1)), left = T.list.length - T.k; take = c === 0 || (T.candles - c >= 1 && (c === 1 ? o.gain > 1 || left < 3 : c === 2 && left <= 3 && T.power < T.need)); } T.choose(take); T.next(); } return over(T); };
    const g = ['listen', 'all', 'none', 'coin'].map((h) => rate(300, (a, b) => play(a, b, h))); t.diagnostic(`tier ${tier} listening ${Math.round(g[0] * 100)}%, everything ${Math.round(g[1] * 100)}%, nothing ${Math.round(g[2] * 100)}%, a coin ${Math.round(g[3] * 100)}%`);
    assert.ok(g[0] > [0.85, 0.6, 0.5][tier], 'listening'); assert.equal(g[1], 0); assert.equal(g[2], 0); assert.ok(g[3] < [0.35, 0.2, 0.15][tier]);
  }
});
test('putting it together: the clues are true, enough, and few; the moment can be hit', (t) => {
  const all = (n) => { const out = []; const go = (a, L) => { if (!L.length) out.push(a); L.forEach((x) => go([...a, x], L.filter((y) => y !== x))); }; go([], [...Array(n).keys()]); return out; };
  for (const tier of [0, 1, 2]) { let most = 0, sum = 0; for (let s = 1; s <= 60; s++) {
    const T = new Make(tier, new RNG(s), { theme: Object.keys(MAKES)[s % 9] }); most = Math.max(most, T.clues.length); sum += T.clues.length; for (const c of T.clues) assert.ok(T.text(c) && !/undefined/.test(T.text(c)));
    assert.equal(new Set(T.clues.map(String)).size, T.clues.length);
    // a wrong order costs an attempt, and says how many were right
    const wrong = [...T.answer.slice(1), T.answer[0]]; wrong.forEach((i) => T.put(i)); assert.equal(T.submit(), 0); assert.ok(T.past[0].bad > 0, 'breaks a clue'); assert.equal(T.order.length, 0);
    T.answer.forEach((i) => T.put(i)); assert.equal(T.submit(), T.n); let n = 0; const late = new RNG(s); let aim = null; while (!T.over && n++ < 3000) { T.step(1 / 60); const H = T.heat; if (H.wait > 0) { aim = null; continue; } aim ??= H.band[0] + H.band[1] * late.float(0.1, 0.9); if (Math.abs(H.x - aim) < 0.03) T.strike(); } assert.ok(over(T));
  } t.diagnostic(`tier ${tier}: ${(sum / 60).toFixed(1)} clues, at most ${most}`); assert.ok(most <= [5, 7, 9][tier]); }
  assert.equal(all(4).length, 24);
});
test('command: the right arm in the right road; it can be done, and not by throwing them in', (t) => {
  assert.deepEqual(clash([0], { kind: 1, n: 1 }), { held: true, clean: true, fall: [] }); assert.deepEqual(clash([1], { kind: 1, n: 1 }).fall, [1]); assert.equal(clash([2], { kind: 1, n: 1 }).held, false); assert.ok(clash([0, 1], { kind: 1, n: 2 }).held);
  for (const tier of [0, 1, 2]) {
    const play = (rng, r, good) => { const T = new Command(tier, rng); assert.ok(T.best() >= T.need + 1, 'can be done');
      while (!T.over) { const W = T.waves[T.round].map((f, i) => [f, i]).sort((a, b) => a[0].n - b[0].n); for (const [f, i] of W) { if (!good) { if (r.chance(0.85)) T.place(i, r.int(0, 2)); continue; } const kind = f.hidden ? r.int(0, 2) : f.kind, win = (kind + 2) % 3; for (let k = 0; k < f.n; k++) if (T.free(win) > 0) T.place(i, win); if (!T.lanes[i].length) { if (T.free(kind) > 0) T.place(i, kind); if (f.n > 1 && T.free(kind) > 0) T.place(i, kind); } } T.fight(); } return over(T); };
    const g = rate(80, (a, b) => play(a, b, true)), b = rate(80, (a, c) => play(a, c, false)); t.diagnostic(`tier ${tier}: ${Math.round(g * 100)}% playing what fits, ${Math.round(b * 100)}% throwing them in`); assert.ok(g > [0.8, 0.5, 0.35][tier]); assert.ok(b < [0.3, 0.12, 0.09][tier]);
  }
});
test('the market: listening doubles the purse, buying anything does not', (t) => {
  const play = (rng, r, good) => { const T = new Trade(1, rng); while (!T.over) { if (good) { T.stock.forEach((n, i) => { if (n) T.sell(i, n); }); const u = T.talk.find((h) => h.dir > 0 && !h.seller), d = r.chance(0.15) ? r.pick(T.talk) : u; T.buy(d.good, 999); } else { T.stock.forEach((n, i) => { if (n && r.chance(0.5)) T.sell(i, n); }); T.buy(r.int(0, 3), 999); } T.wait(); } return over(T); };
  const g = rate(300, (a, b) => play(a, b, true)), b = rate(300, (a, c) => play(a, c, false)); t.diagnostic(`listening ${Math.round(g * 100)}%, anything ${Math.round(b * 100)}%`); assert.ok(g > 0.85); assert.ok(b < 0.12);
});
test('the back stairs: who remembers gets down, who guesses does not; the lamp and a step that is not there cost a glass', (t) => {
  // miss: how often they put a foot wrong where they might
  const walk = (tier, rng, r, miss) => { const T = new Stairs(tier, rng); for (let k = 0; !T.over && k < 5000; k++) { T.step(0.05); if (T.phase !== 'walk') continue; const want = T.path[T.i], may = [0, 1, 2].filter((c) => (!T.i || Math.abs(c - T.col) <= 1) && !T.gone.has(T.i + ':' + c)); assert.ok(may.includes(want)); const other = may.filter((c) => c !== want); T.tread(miss == null ? r.pick(may) : other.length && r.chance(miss) ? r.pick(other) : want); } return over(T); };
  for (const tier of [0, 1, 2]) {
    assert.equal(rate(60, (a, b) => walk(tier, a, b, 0)), 1); const ok = rate(300, (a, b) => walk(tier, a, b, 0.12)), g = rate(300, (a, b) => walk(tier, a, b)); t.diagnostic(`tier ${tier}: one step in eight forgotten ${Math.round(ok * 100)}%, guessing ${Math.round(g * 100)}%`);
    assert.ok(ok > 0.9, 'kind to a slip here and there'); if (tier) assert.ok(g < 0.08);
  }
  const T = new Stairs(2, new RNG(3)); assert.equal(T.tread(1), null, 'not while the lamp is up'); assert.equal(T.lamp(), false);
  for (const p of T.flights) for (let i = 1; i < p.length; i++) assert.ok(Math.abs(p[i] - p[i - 1]) <= 1);
  const go = () => { while (T.phase !== 'walk') T.step(0.1); }; go(); const wrong = [0, 1, 2].find((c) => c !== T.path[0]);
  assert.equal(T.tread(wrong), 'bad'); assert.equal(T.glasses, 10); assert.equal(T.tread(wrong), 'gone'); assert.equal(T.glasses, 10, 'not twice for the same step');
  assert.equal(T.lamp(), true); assert.equal(T.glasses, 9); assert.equal(T.phase, 'show'); go(); assert.equal(T.tread(T.path[0]), 'ok');
  for (let k = 0; k < 600; k++) T.step(0.5); assert.equal(T.over, null, 'no clock');
});
