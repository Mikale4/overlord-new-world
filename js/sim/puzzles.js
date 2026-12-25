// The mentors' tests that are thought out and not raced (docs/CLASS_PLAN.md; #372): the rules of the seven. No screen in
// here (ui/mentortests.js). Each: new X(tier, rng, opts); over: null, or { pass, how } once it has ended. tier 0 is a
// base job's (made easy), 1 an advancement's, 2 an awakening's. step(dt) only where something moves.
import { clamp } from '../core/math.js';
import { RIDDLES, CASES, OFFERS, MAKES, GOODS, TALK } from '../data/trialwords.js';

class Puzzle {
  constructor(tier, rng) { this.tier = tier; this.rng = rng; this.t = 0; this.ev = []; this.over = null; }
  end(pass, how) { if (!this.over) { this.over = { pass, how }; this.ev.push({ k: 'over', pass }); } }
  drain() { const e = this.ev; this.ev = []; return e; }
  step(dt) { if (!this.over) this.t += dt; }
}
const some = (rng, list, n) => { const L = [...list]; rng.shuffle(L); return L.slice(0, n); };

// ---------------- Riddles, and the circle ----------------
// A few riddles, and then a ring of runes: touching one turns it over, and the one on either side of it. All of them
// have to be alight at once, in so many touches; you may put it back as it was and begin again, a few times.
export class Riddle extends Puzzle {
  constructor(tier, rng, o = {}) {
    super(tier, rng);
    const fresh = RIDDLES.map((r, i) => i).filter((i) => !(o.asked || []).includes(i)), easy = fresh.filter((i) => !RIDDLES[i][4]), hard = fresh.filter((i) => RIDDLES[i][4]), n = [3, 4, 4][tier], h = [0, 1, 2][tier];
    const H = some(rng, hard.length >= h ? hard : RIDDLES.map((r, i) => i).filter((i) => RIDDLES[i][4]), h), E = some(rng, easy.length >= n - h ? easy : RIDDLES.map((r, i) => i).filter((i) => !RIDDLES[i][4]), n - h);
    this.list = [...E, ...H].map((i) => { const [q, a, no, why] = RIDDLES[i], opts = [a, ...no]; rng.shuffle(opts); return { id: i, q, opts, right: opts.indexOf(a), why, got: null }; });
    this.k = 0; this.need = [2, 4, 5][tier]; this.total = n + (tier ? 1 : 0); this.score = 0; this.ring = null;
  }
  get asked() { return this.list.slice(0, this.k).map((r) => r.id); }
  answer(i) {
    const r = this.list[this.k]; if (this.over || !r || r.got != null) return null;
    r.got = i; const ok = i === r.right; if (ok) this.score++;
    this.ev.push({ k: ok ? 'yes' : 'no' }); return ok;
  }
  next() {
    if (this.over || !this.list[this.k] || this.list[this.k].got == null) return;
    this.k++;
    if (this.k < this.list.length) return;
    if (!this.tier) return this.finish();
    const n = [0, 7, 8][this.tier], k = [0, 3, 4][this.tier], on = Array(n).fill(true), P = some(this.rng, on.map((_, i) => i), k);
    P.forEach((i) => this.turn(on, i)); if (on.every(Boolean)) this.turn(on, P[0]);
    this.ring = { n, start: [...on], on, left: k + 1, moves: k + 1, tries: 4 };
  }
  turn(on, i) { const n = on.length; for (const j of [i, (i + 1) % n, (i + n - 1) % n]) on[j] = !on[j]; }
  touch(i) {
    const R = this.ring; if (this.over || !R || R.left <= 0) return false;
    this.turn(R.on, i); R.left--; this.ev.push({ k: 'touch', i });
    if (R.on.every(Boolean)) { this.score++; this.ev.push({ k: 'yes' }); this.finish(); } else if (R.left <= 0) { this.ev.push({ k: 'no' }); if (R.tries <= 1) { R.tries = 0; this.finish(); } }
    return true;
  }
  again() { const R = this.ring; if (this.over || !R || R.tries <= 1) return false; R.tries--; R.on = [...R.start]; R.left = R.moves; return true; }
  finish() { this.end(this.score >= this.need, `${this.score} of ${this.total}; the mark is ${this.need}.`); }
}

// ---------------- Who is lying ----------------
// What can be seen, and what each of them says. You may put a few questions, and then you point at the line that is
// not true. One wrong finger is forgiven.
export class Read extends Puzzle {
  constructor(tier, rng, o = {}) {
    super(tier, rng);
    const L = CASES.map((c, i) => i).filter((i) => CASES[i].t === tier), fresh = L.filter((i) => !(o.asked || []).includes(i)), n = [1, 2, 2][tier];
    this.cases = some(rng, fresh.length >= n ? fresh : L, n); this.k = 0; this.wrong = 0; this.allow = 1; this.open();
  }
  get asked() { return this.cases.slice(0, this.k + 1); }
  open() { this.c = CASES[this.cases[this.k]]; this.said = this.c.who.map(() => ({ 0: true })); this.left = [3, 3, 2][this.tier] + (this.c.who.length > 3 && this.tier === 1 ? 1 : 0); this.found = false; }
  // the lie can only be pointed at once it has been told: with one you have not heard, there is always a question left
  ask(w, k) { if (this.over || this.found || this.left <= 0 || this.said[w][k] || !this.c.who[w].ask[k - 1]) return false; this.said[w][k] = true; this.left--; this.ev.push({ k: 'ask', w }); return true; }
  accuse(w, k) {
    if (this.over || this.found || !this.said[w][k]) return null;
    const ok = this.c.lies.some(([a, b]) => a === w && b === k);
    if (ok) { this.found = true; this.ev.push({ k: 'yes', w }); } else { this.wrong++; this.ev.push({ k: 'no', w }); if (this.wrong > this.allow) this.end(false, 'You called two honest people liars.'); }
    return ok;
  }
  next() { if (this.over || !this.found) return; if (this.k + 1 < this.cases.length) { this.k++; this.open(); } else this.end(true, this.wrong ? 'You found the liar, at the second try.' : this.cases.length > 1 ? 'You found them both, at the first try.' : 'You found the liar, at the first try.'); }
}

// ---------------- What it offers ----------------
// A voice, and some candles. Each thing you take makes you stronger, and puts out as many candles as it costs you; how
// many, it does not say, but the words do. You may look closer a few times. Finish strong enough, with a flame left.
export class Tempt extends Puzzle {
  constructor(tier, rng) {
    super(tier, rng);
    const deck = [[2, 3, 1, 1], [1, 3, 2, 2], [1, 3, 2, 3]][tier], of = (c) => OFFERS.filter((o) => o[2] === c);
    this.list = deck.flatMap((n, c) => some(rng, of(c), n)).map(([says, gain, cost, truth]) => ({ says, gain, cost, truth, looked: false, took: null })); rng.shuffle(this.list);
    this.most = this.candles = [5, 4, 4][tier]; this.looks = [3, 2, 2][tier]; this.power = 0; this.k = 0; this.need = Math.max(4, this.best() - [2, 1, 1][tier]);
  }
  // the most that can be carried away with one flame left
  best() { let B = Array(this.most).fill(0); for (const o of this.list) B = B.map((b, c) => (c >= o.cost ? Math.max(b, B[c - o.cost] + o.gain) : b)); return Math.max(...B); }
  get at() { return this.list[this.k]; }
  look() { const o = this.at; if (this.over || !o || o.looked || o.took != null || this.looks <= 0) return false; o.looked = true; this.looks--; this.ev.push({ k: 'look' }); return true; }
  choose(take) {
    const o = this.at; if (this.over || !o || o.took != null) return false;
    o.took = take;
    if (take) { this.power += o.gain; this.candles = Math.max(0, this.candles - o.cost); this.ev.push({ k: 'take', cost: o.cost, gain: o.gain }); } else this.ev.push({ k: 'leave' });
    if (this.candles <= 0) this.end(false, 'The last candle went out, and it was still talking.');
    return true;
  }
  next() { if (this.over || this.at?.took == null) return; this.k++; if (this.k >= this.list.length) this.end(this.power >= this.need, `Strength ${this.power}, the mark is ${this.need}, and ${this.candles} candle${this.candles === 1 ? '' : 's'} still burning.`); }
}

// ---------------- Put together ----------------
// So many things, and one right order. What is known of it is written down, and it is enough. Then the last step, which
// is all in the moment: stop the needle in the bright part, twice out of three.
const perms = (n) => { const out = [], go = (a, left) => { if (!left.length) out.push(a); for (const x of left) go([...a, x], left.filter((y) => y !== x)); }; go([], Array.from({ length: n }, (_, i) => i)); return out; };
const HOLDS = { before: (p, [a, b]) => p.indexOf(a) < p.indexOf(b), after1: (p, [a, b]) => p.indexOf(b) === p.indexOf(a) + 1, beside: (p, [a, b]) => Math.abs(p.indexOf(a) - p.indexOf(b)) === 1, apart: (p, [a, b]) => Math.abs(p.indexOf(a) - p.indexOf(b)) > 1, first: (p, [a]) => p[0] === a, notfirst: (p, [a]) => p[0] !== a, notlast: (p, [a]) => p[p.length - 1] !== a, ends: (p, [a]) => p[0] === a || p[p.length - 1] === a, two: (p, [a, b]) => p.indexOf(b) - p.indexOf(a) === 2 };
export class Make extends Puzzle {
  constructor(tier, rng, o = {}) {
    super(tier, rng);
    this.theme = MAKES[o.theme] || MAKES.potion; this.n = [4, 5, 6][tier]; this.parts = some(rng, this.theme.parts, this.n); this.tries = [3, 3, 2][tier];
    this.answer = Array.from({ length: this.n }, (_, i) => i); rng.shuffle(this.answer); this.clues = this.tell(); this.order = []; this.past = [];
    this.heat = null;
  }
  // clues that are true, as few as will do, and not the kind that simply says it
  tell() {
    const { rng, n, answer } = this, all = [], kinds = this.tier ? ['before', 'beside', 'apart', 'notfirst', 'notlast', 'ends', 'two'] : ['before', 'after1', 'first', 'notfirst', 'notlast', 'beside'];
    for (const k of kinds) for (let a = 0; a < n; a++) { if (['first', 'notfirst', 'notlast', 'ends'].includes(k)) { if (HOLDS[k](answer, [a])) all.push([k, a]); continue; } for (let b = 0; b < n; b++) if (a !== b && (!['beside', 'apart'].includes(k) || a < b) && HOLDS[k](answer, [a, b])) all.push([k, a, b]); }
    rng.shuffle(all);
    let P = perms(n), used = {}; const out = [];
    while (P.length > 1) {
      // the clue that tells most, out of a handful: so there are few of them; no kind more than twice if it can be helped
      const C = all.filter((c) => !out.includes(c) && (used[c[0]] || 0) < 2), L = (C.length ? C : all.filter((c) => !out.includes(c))).slice(0, 14).map((c) => [c, P.filter((p) => HOLDS[c[0]](p, c.slice(1)))]).filter(([, q]) => q.length < P.length).sort((x, y) => x[1].length - y[1].length);
      if (!L.length) { used = {}; rng.shuffle(all); continue; }
      const [c, q] = L[Math.min(L.length - 1, this.tier ? 0 : 1)]; out.push(c); used[c[0]] = (used[c[0]] || 0) + 1; P = q;
    }
    const need = out.filter((c, i) => perms(n).filter((p) => out.every((d, j) => (j === i || HOLDS[d[0]](p, d.slice(1))))).length > 1);
    return perms(n).filter((p) => need.every((d) => HOLDS[d[0]](p, d.slice(1)))).length === 1 ? need : out;
  }
  text([k, a, b]) {
    const A = this.parts[a][0], B = b == null ? '' : this.parts[b][0], v = this.theme.verb, U = A[0].toUpperCase() + A.slice(1);
    return { before: `${U} ${v} some time before ${B}.`, after1: `${U} ${v}, and straight after it ${B}.`, beside: `${U} and ${B} come one next to the other.`, apart: `${U} and ${B} must never come next to each other.`, first: `${U} ${v} first of all.`, notfirst: `Never begin with ${A}.`, notlast: `Never end with ${A}.`, ends: `${U} either begins it or ends it.`, two: `${U} ${v}, then one other thing, and then ${B}.` }[k];
  }
  put(i) { if (this.over || this.heat || this.order.includes(i)) return false; this.order.push(i); this.ev.push({ k: 'put', i }); return true; }
  back(i) { if (this.over || this.heat) return false; const at = this.order.indexOf(i); if (at < 0) return false; this.order.splice(at, 1); return true; }
  submit() {
    if (this.over || this.heat || this.order.length < this.n) return null;
    const right = this.order.filter((x, i) => x === this.answer[i]).length;
    if (right === this.n) { this.ev.push({ k: 'yes' }); this.heat = { t: 0, x: 0, hits: 0, n: 0, wait: 0, band: this.band() }; return right; }
    this.tries--; this.past.push({ order: [...this.order], right, bad: this.clues.filter((c) => !HOLDS[c[0]](this.order, c.slice(1))).length }); this.ev.push({ k: 'no' });
    if (this.tries <= 0) this.end(false, 'It went wrong once too often, and there is nothing left to try with.'); else this.order = [];
    return right;
  }
  band() { const w = [0.24, 0.17, 0.13][this.tier]; return [this.rng.float(0.3, 0.92 - w), w]; }
  step(dt) { super.step(dt); const H = this.heat; if (!H || this.over) return; if (H.wait > 0) { H.wait -= dt; if (H.wait <= 0) H.band = this.band(); return; } H.t += dt; const T = [2.1, 1.7, 1.4][this.tier] / (1 + H.n * 0.12), u = (H.t / T) % 2; H.x = u < 1 ? u : 2 - u; }
  strike() {
    const H = this.heat; if (!H || this.over || H.wait > 0) return null;
    const ok = H.x >= H.band[0] - 0.008 && H.x <= H.band[0] + H.band[1] + 0.008;
    H.n++; H.hits += ok ? 1 : 0; H.wait = 0.7; H.last = ok; this.ev.push({ k: ok ? 'hit' : 'miss' });
    if (H.hits >= 2) this.end(true, this.past.length ? `Right at attempt ${this.past.length + 1}, and right in the moment.` : 'Right the first time, and right in the moment.'); else if (H.n - H.hits >= 2) this.end(false, 'It was all in the right order, and you missed the moment.');
    return ok;
  }
}

// ---------------- Command ----------------
// Three roads into the field, three times over. Spears stop horses, horses ride down bows, bows shoot down spears. You
// have so many companies for the whole of it, and what you lose is lost.
export const ARMS = ['spears', 'horse', 'bows']; // each beats the next one round
const beats = (a, b) => (a + 1) % 3 === b;
// how companies (kinds) fare against a wave: held? and which of them fall
export function clash(own, foe) {
  if (!foe) return { held: true, clean: true, fall: [] };
  const v = own.map((a) => (beats(a, foe.kind) ? 2 : a === foe.kind ? 1 : 0)), s = v.reduce((a, b) => a + b, 0), held = s >= foe.n;
  if (!held) return { held, clean: false, fall: [...own] };
  if (s >= foe.n * 2) return { held, clean: true, fall: [] };
  return { held, clean: false, fall: [own[v.indexOf(Math.min(...v))]] };
}
export class Command extends Puzzle {
  constructor(tier, rng) {
    super(tier, rng);
    this.rounds = 3; this.round = 0; this.held = 0; this.need = [6, 7, 7][tier];
    for (let k = 0; k < 300; k++) { this.make(); const b = this.best(); if (b >= this.need + [2, 1, 1][tier]) break; }
    this.lanes = [[], [], []]; this.log = [];
  }
  make() {
    const { rng, tier } = this;
    this.waves = Array.from({ length: 3 }, (_, r) => { const big = r ? rng.int(0, 2) : -1; return [0, 1, 2].map((i) => ({ kind: rng.int(0, 2), n: i === big || (tier === 2 && r === 2 && rng.chance(0.4)) ? 2 : 1 })); });
    this.waves[1][rng.int(0, 2)].hidden = tier > 0; if (tier > 1) this.waves[2][rng.int(0, 2)].hidden = true;
    // what is needed to stop most of it with the right arm, and a few of any kind
    const have = [0, 0, 0]; this.waves.forEach((w, r) => w.forEach((f) => { const a = (f.kind + 2) % 3; if (r === 2 || rng.chance(0.45)) have[a] = Math.max(have[a], Math.min(3, have[a] + 1)); }));
    let left = [8, 7, 6][tier] - have.reduce((a, b) => a + b, 0); while (left-- > 0) have[rng.int(0, 2)]++;
    this.have = have; this.start = [...have];
  }
  // the most roads that could be held, by whoever saw everything
  best() {
    const memo = new Map(), sets = [[], [0], [1], [2], [0, 0], [0, 1], [0, 2], [1, 1], [1, 2], [2, 2]], go = (r, h) => {
      if (r === 3) return 0; const key = r + '|' + h; if (memo.has(key)) return memo.get(key); let b = 0;
      for (const A of sets) for (const B of sets) for (const C of sets) { const use = [0, 0, 0]; for (const a of [...A, ...B, ...C]) use[a]++; if (use.some((u, i) => u > h[i])) continue; const n = [...h]; let k = 0; [A, B, C].forEach((L, i) => { const res = clash(L, this.waves[r][i]); if (res.held) k++; for (const f of res.fall) n[f]--; }); b = Math.max(b, k + go(r + 1, n)); if (b === (3 - r) * 3) break; }
      memo.set(key, b); return b;
    };
    return go(0, this.have);
  }
  free(a) { return this.have[a] - this.lanes.flat().filter((x) => x === a).length; }
  place(lane, a) { if (this.over || this.lanes[lane].length >= 2 || this.free(a) <= 0) return false; this.lanes[lane].push(a); this.ev.push({ k: 'place', lane }); return true; }
  take(lane, i) { if (this.over || this.lanes[lane][i] == null) return false; this.lanes[lane].splice(i, 1); return true; }
  fight() {
    if (this.over) return null;
    const w = this.waves[this.round], res = w.map((f, i) => ({ ...clash(this.lanes[i], f), foe: f, own: [...this.lanes[i]] }));
    for (const r of res) { if (r.held) this.held++; for (const a of r.fall) this.have[a]--; }
    this.log.push(res); this.ev.push({ k: 'fight' }); this.lanes = [[], [], []]; this.round++;
    if (this.round >= this.rounds) this.end(this.held >= this.need, `${this.held} of 9 roads held; the mark is ${this.need}.`);
    return res;
  }
}

// ---------------- A day in the market ----------------
// One purse, eight hours, four goods. What people say of a price comes true within the hour; what the one who sells it
// says is worth what a seller's word is worth. Double the purse.
export class Trade extends Puzzle {
  constructor(tier, rng) {
    super(tier, rng);
    this.hours = 8; this.hour = 0; this.start = this.purse = 100; this.goal = 200; this.stock = GOODS.map(() => 0); this.paid = GOODS.map(() => 0);
    this.price = GOODS.map(([, p]) => Math.max(1, Math.round(p * rng.float(0.85, 1.15)))); this.was = [...this.price]; this.used = []; this.hear();
  }
  hear() {
    const { rng } = this, L = rng.shuffle(GOODS.map((_, i) => i)), up = this.pick('up'), down = this.pick('down'), line = (i, dir, [who, t], seller) => ({ good: i, dir, who, seller, text: t.replace(/\{g\}/g, GOODS[i][0].toLowerCase()) });
    this.talk = [line(L[0], 1, up), line(L[1], -1, down)];
    if (rng.chance(0.75)) { const s = rng.chance(0.7) ? 'up' : 'down'; this.talk.push(line(L[2], s === 'up' ? 1 : -1, ['The one who sells it', TALK.seller[s]], true)); }
    rng.shuffle(this.talk);
    this.next = this.price.map((p, i) => { const h = this.talk.find((x) => x.good === i), base = GOODS[i][1], f = !h ? rng.float(0.9, 1.1) : h.seller ? (h.dir > 0 ? rng.float(0.68, 0.9) : rng.float(1.1, 1.3)) : h.dir > 0 ? rng.float(1.2, 1.36) : rng.float(0.6, 0.76); let q = p * f; if (!h) q += (base - q) * 0.25; return Math.max(1, Math.round(clamp(q, base * 0.3, base * 3.2))); });
    // said to go up, it does
    for (const h of this.talk) if (!h.seller) { const i = h.good; if (h.dir > 0 && this.next[i] <= this.price[i]) this.next[i] = this.price[i] + 1; if (h.dir < 0 && this.next[i] >= this.price[i]) this.next[i] = Math.max(1, this.price[i] - 1); }
  }
  pick(k) { const L = TALK[k].filter((x) => !this.used.includes(x)); const x = this.rng.pick(L.length ? L : TALK[k]); this.used = [...this.used, x].slice(-7); return x; }
  get worth() { return this.purse + this.stock.reduce((a, n, i) => a + n * this.price[i], 0); }
  buy(i, n = 1) { n = Math.min(n, Math.floor(this.purse / this.price[i])); if (this.over || n <= 0) return 0; this.paid[i] = (this.paid[i] * this.stock[i] + this.price[i] * n) / (this.stock[i] + n); this.purse -= n * this.price[i]; this.stock[i] += n; this.ev.push({ k: 'buy', i, n }); return n; }
  sell(i, n = 1) { n = Math.min(n, this.stock[i]); if (this.over || n <= 0) return 0; this.purse += n * this.price[i]; this.stock[i] -= n; this.ev.push({ k: 'sell', i, n, gain: n * (this.price[i] - this.paid[i]) }); return n; }
  wait() {
    if (this.over) return;
    this.hour++; this.was = this.price; this.price = this.next; this.ev.push({ k: 'hour' });
    if (this.worth >= this.goal) return this.end(true, `${this.worth} from a purse of ${this.start}, with ${this.hours - this.hour} hour${this.hours - this.hour === 1 ? '' : 's'} to spare.`);
    if (this.hour >= this.hours) return this.end(false, `${this.worth} from a purse of ${this.start}; it had to be ${this.goal}.`);
    this.hear();
  }
}

// ---------------- The back stairs ----------------
// A tray of glasses, carried down a staircase in a dream (Crispin Knock's; #398). Three steps to a row, and only one of
// them is there. A lamp shows the way down a flight, one step after another, and goes out; then you walk it from memory.
// The way never moves more than one step to the side. A step that is not there costs a glass, and so does asking for
// the lamp again. No clock, and nothing to aim at.
export class Stairs extends Puzzle {
  constructor(tier, rng) {
    super(tier, rng);
    this.flights = [[3, 4], [4, 5, 5], [4, 5, 6, 7]][tier].map((n) => this.way(n));
    this.full = this.glasses = 11; this.need = [4, 5, 5][tier]; this.each = [0.5, 0.42, 0.36][tier]; this.hold = [2, 1.7, 1.5][tier];
    this.f = 0; this.begin(0.9);
  }
  way(n) {
    for (;;) { const w = [this.rng.int(0, 2)]; while (w.length < n) { const c = w[w.length - 1] + this.rng.int(-1, 1); if (c >= 0 && c <= 2) w.push(c); } if (new Set(w).size > 1) return w; }
  }
  get path() { return this.flights[this.f]; }
  // a flight, from its top: i steps down it, in column col
  begin(wait) { this.i = 0; this.col = 1; this.gone = new Set(); this.show(wait); }
  show(wait) { this.phase = 'show'; this.st = -wait; this.lit = 0; this.ev.push({ k: 'show', f: this.f }); }
  step(dt) {
    if (this.over) return;
    this.t += dt;
    if (this.phase === 'show') {
      this.st += dt; const n = this.path.length;
      while (this.lit < n && this.st >= this.lit * this.each) { this.ev.push({ k: 'lit', row: this.lit, col: this.path[this.lit] }); this.lit++; }
      if (this.st >= n * this.each + this.hold) { this.phase = 'walk'; this.ev.push({ k: 'dark' }); }
    } else if (this.phase === 'land' && (this.wait -= dt) <= 0) { this.f++; this.begin(0.9); }
  }
  lose() {
    this.glasses--; this.ev.push({ k: 'glass' });
    if (this.glasses < this.need) this.end(false, `The tray went over on flight ${this.f + 1} of ${this.flights.length}. You had to get down with ${this.need} glasses or more.`);
  }
  lamp() { if (this.over || this.phase !== 'walk') return false; this.lose(); if (!this.over) this.show(0.35); return true; }
  // onto the next row, in column c: 'ok', 'bad' (it was not there), 'gone' (you know that already), 'far', or null: not now
  tread(c) {
    if (this.over || this.phase !== 'walk') return null;
    if (this.i && Math.abs(c - this.col) > 1) return 'far';
    const key = this.i + ':' + c; if (this.gone.has(key)) return 'gone';
    if (this.path[this.i] !== c) { this.gone.add(key); this.ev.push({ k: 'creak', row: this.i, col: c }); this.lose(); return 'bad'; }
    this.col = c; this.i++; this.ev.push({ k: 'step', row: this.i - 1, col: c });
    if (this.i === this.path.length) {
      if (this.f === this.flights.length - 1) this.end(true, `You put the tray down with ${this.glasses} of the ${this.full} glasses still on it.`);
      else { this.phase = 'land'; this.wait = 1.5; this.ev.push({ k: 'landing', f: this.f }); }
    }
    return 'ok';
  }
}
export const PUZZLES = { riddle: Riddle, read: Read, tempt: Tempt, make: Make, command: Command, trade: Trade, stairs: Stairs };
