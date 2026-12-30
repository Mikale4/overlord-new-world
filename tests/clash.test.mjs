// Domains against domains (#464, in place of #459's "the faster one wins"). The owner: "that's not really a domain clash if
// one just takes over, right? ... No more of the who's faster. The prompt will still happen. And then anyone who has a domain
// can join in ... it's gonna be your health bar, but as a second bar, like a domain clash health bar. So whoever's health
// reaches zero, they're out of that clash." And the two ways to swing one that is being lost (#485, "build both"): the choice of
// push, brace or feint, and the last stand. js/rpg/clash.js; the picture of it is game/clashview.js.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
await import('../js/game/game.js');
const { domainOf, domainName, JOIN_AT, WAYS, BEATS, HABIT, TELL, READ_AT, STAND_ODDS, STAND_BELOW } = await import('../js/rpg/clash.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { CLASH_TEXT, SIGNS } = await import('../js/data/domains.js');
const { fullText } = await import('../js/data/kitlang.js');
const { buildSorcerer } = await import('../js/sim/jujutsu.js');
const { buildHellsing } = await import('../js/sim/hellsing.js');
const { buildTrapTrick } = await import('../js/sim/traptrick.js');
const { guestTo } = await import('../js/rpg/guests.js');
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const { packBattle, unpackBattle } = await import('../js/rpg/battlepack.js');
const { battleHash } = await import('../js/game/coopbattle.js');
const { BattleTalk } = await import('../js/game/battletalk.js');
const { RNG } = await import('../js/core/math.js');
const CH = await import('../js/rpg/character.js');

const DOM = { gojo: 'k_unlimited_void', sukuna: 'k_malevolent_shrine', hellsing: 'purgatory', trick: 'wonderland' }, WHO = Object.keys(DOM);
const flat = () => ({ w: 14, h: 14, blocked: new Uint8Array(196), height: new Float32Array(196), water: new Uint8Array(196), ox: 0, oz: 0, blockH: 1 });
const BUILT = {}, built = (who) => { const c = who === 'hellsing' ? buildHellsing() : who === 'trick' ? buildTrapTrick(70) : buildSorcerer(who); c.rolls ||= {}; guestTo(c, 100); CH.suitSkills(c); CH.restore(c); return c; };
const unit = (who, side, o = {}) => {
  const c = structuredClone(BUILT[who] ||= built(who));
  const u = unitFromChar(c, side, { uid: o.uid || who, controlled: !!o.hand });
  u.abilities = [...u.abilities.filter((id) => !domainOf(ABILITIES[id])), DOM[who]]; u.maxHp = u.hp = o.hp || 90000; u.mp = u.maxMp = 2000;
  return u;
};
// allies, enemies: { uid: who }. The first ally opens (open(uid) for another)
const fight = (A, E, o = {}) => {
  const U = {}; for (const [uid, who] of Object.entries(A)) U[uid] = unit(who, 'ally', { uid, hand: true, hp: o.hp?.[uid] }); for (const [uid, who] of Object.entries(E)) U[uid] = unit(who, 'enemy', { uid, hand: o.hand, hp: o.hp?.[uid] });
  const extra = unitFromMonster('goblin', 'enemy', { lvl: 1, uid: 'gob' }), kind = { ...A, ...E }, B = new Battle({ grid: flat(), seed: o.seed || 3, allies: Object.keys(A).map((k) => U[k]), enemies: [...Object.keys(E).map((k) => U[k]), extra], inv: [] });
  if (o.hand || o.me) B.manual = () => true;
  const first = Object.keys(A)[0]; B.cur = U[first]; for (const u of B.units) u.acted = true; B.events.length = 0;
  return { ...U, U, B, dom: (uid) => DOM[kind[uid]], open: (uid = first) => { B.cur = U[uid]; U[uid].acted = false; return B.act(U[uid], DOM[kind[uid]], U[uid].x, U[uid].z); } };
};
// A clash that a person is asked something in comes in several parts (more: it breaks off here; on: it goes on). whole: all of them as one
const parts = (B) => B.events.filter((e) => e.type === 'clash'), whole = (L) => (L.length ? { ...L[0], more: undefined, win: L.at(-1).win, beats: L.flatMap((e) => e.beats), text: L.map((e) => e.text).filter(Boolean).join(' ') } : undefined);
const clash = (B) => whole(parts(B)), done = (B, way = 'push', stand = 'no') => { for (let i = 0; B.clash?.F && i < 20; i++) B.clashAnswer(B.clash.F.stage.kind === 'read' ? way : stand); return clash(B); };
// between these, played out by the rules alone, everybody judged for: { win, hp, beats }
const run = (B, L, seed) => { const F = B.clashStart(L), beats = []; assert.equal(B.clashRun(L, F, new RNG(seed), () => false, beats), null); return { win: L[B.clashWinner(F)].uid, hp: F.hp, beats, F }; };
const stands = (B) => B.domainUp()?.u.uid ?? null;

test('four can lay a world of their own over the field, and each card says what a clash is', () => {
  assert.deepEqual(WHO.map((w) => domainOf(ABILITIES[DOM[w]])), ['void', 'shrine', 'purgatory', 'wonder']);
  assert.equal(domainOf(ABILITIES.attack), null);
  for (const id of [...Object.values(DOM), 'k_boundless_void', 'k_unsealed_shrine']) { const A = ABILITIES[id]; assert.ok((A.desc || '').includes(CLASH_TEXT) || fullText(A).includes(CLASH_TEXT), id); }
  assert.doesNotMatch(CLASH_TEXT, /fast|speed/i);
});

test('his domain is Malevolent Shrine and the other one Unlimited Void, whichever skill opens it (#465)', () => {
  assert.equal(ABILITIES.k_unsealed_shrine.name, 'Malevolent Shrine: No Barrier'); assert.equal(ABILITIES.k_boundless_void.name, 'Unlimited Void: No Barrier');
  for (const id of ['k_unsealed_shrine', 'k_malevolent_shrine']) assert.equal(domainName(ABILITIES[id]), 'Malevolent Shrine');
  for (const id of ['k_boundless_void', 'k_unlimited_void']) assert.equal(domainName(ABILITIES[id]), 'Unlimited Void');
  assert.ok(!Object.values(ABILITIES).some((a) => /Unsealed Shrine|Boundless Void/.test(a.name + (a.desc || ''))));
  const { x, B } = fight({ x: 'sukuna' }, { y: 'hellsing' }); B.units.find((u) => u.uid === 'y').mp = 0; x.abilities.push('k_unsealed_shrine'); x.acted = false; B.act(x, 'k_unsealed_shrine', x.x, x.z);
  assert.equal(B.domainUp().name, 'Malevolent Shrine'); assert.equal(B.events.find((e) => e.dom === 'open').title, 'Malevolent Shrine');
});

test('a clash is fought out on bars of its own: a copy of their health, struck beat by beat, and nobody really loses any', () => {
  for (const a of WHO) for (const b of WHO) {
    if (a === b) continue;
    const { x, y, B, open } = fight({ x: a }, { y: b }, { hand: true, hp: { x: 900, y: 1000 } }), mx = x.mp, my = y.mp;
    open(); assert.deepEqual(B.clash.ask, ['y']); assert.equal(stands(B), null, 'nothing stands until the answer'); assert.ok(!x.acted && !B.events.length, 'and nothing is spent');
    B.clashAnswer(['y']); assert.ok(B.clash.F, 'the choice comes first'); const hx = x.hp, hy = y.hp, e = done(B); assert.equal(B.clash, null); const w = e.win === 'x' ? x : y;
    assert.ok(hx === 900 && hy === 1000 && e.beats.every((q) => !q.stand), 'and what the bars lose, they do not');
    assert.deepEqual(e.who.map((q) => [q.uid, q.hp, q.world]), [['x', 900, domainOf(ABILITIES[DOM[a]])], ['y', 1000, domainOf(ABILITIES[DOM[b]])]]);
    assert.ok(e.beats.length >= 4 && e.beats.length <= 22, `${e.beats.length} beats`); let hp = [900, 1000];
    for (const q of e.beats) { hp = hp.map((h, i) => Math.max(0, h - q.hit[i])); if (hp.every((h) => !h)) hp = q.hp; assert.deepEqual(q.hp, hp); }
    assert.ok(e.beats.slice(0, -1).every((q) => q.hp.every((h) => h > 0)), 'it is over as soon as one is empty'); assert.equal(hp[e.win === 'x' ? 1 : 0], 0); assert.ok(hp[e.win === 'x' ? 0 : 1] > 0);
    assert.equal(stands(B), e.win, `${a} against ${b}`); assert.ok(x.acted, 'the opener has acted'); assert.ok(y.acted, 'and joining in is not a turn');
    const lost = w === x ? y : x; assert.ok(lost.mp < (lost === x ? mx : my) || B.events.some((v) => v.type === 'callout'), 'the one that failed is spent (or there was the luck of a skill for nothing)');
    assert.deepEqual([...new Set(B.events.filter((v) => v.type === 'act').map((v) => v.uid))], [e.win], 'only the winner\'s opens');
    assert.match(e.text, /^Domain clash: .* is out of it, and .* has the field\.$/);
  }
});

test('speed has nothing to do with it: health and power do, and luck a little', () => {
  const odds = (o, f) => { const t = fight({ x: 'gojo' }, { y: 'sukuna' }, o); f?.(t); return t.B.clashOdds(t.x, [t.x, t.y]); };
  const even = odds({ hp: { x: 1000, y: 1000 } });
  assert.equal(odds({ hp: { x: 1000, y: 1000 } }, ({ B, x }) => B.applyStatus(x, x, 'haste', 5, 3)), even);
  // (whoever is behind has the choice and a last stand to turn it with, #485: it takes more to be sure of one)
  assert.ok(odds({ hp: { x: 1400, y: 1000 } }) > even + 0.15); assert.ok(odds({ hp: { x: 700, y: 1000 } }) < even - 0.1); assert.ok(odds({ hp: { x: 3000, y: 1000 } }) > 0.85); assert.ok(odds({ hp: { x: 300, y: 1000 } }) < 0.15);
  assert.ok(odds({ hp: { x: 1000, y: 1000 } }, ({ x }) => { x.s.matk *= 1.4; }) > even + 0.15);
  assert.ok(even > 0.1 && even < 0.9, `${even}`);
  let won = 0; for (let s = 1; s <= 60; s++) { const { x, y, B } = fight({ x: 'gojo' }, { y: 'sukuna' }, { hp: { x: 1000, y: 1000 } }); if (run(B, [x, y], s * 991).win === 'x') won++; }
  assert.ok(Math.abs(won / 60 - even) < 0.2, 'and the chance it names is the chance there is');
});

test('a person is asked and may stay out: then it simply opens', () => {
  const { y, B, open } = fight({ x: 'sukuna' }, { y: 'gojo' }, { hand: true }); open(); B.clashAnswer([]);
  assert.equal(B.clash, null); assert.ok(!clash(B)); assert.equal(stands(B), 'x'); assert.equal(y.mp, 2000);
  const t = fight({ x: 'sukuna' }, { y: 'gojo' }, { hand: true }); t.open(); t.B.clashAnswer(['x', 'gob', 'nobody']); assert.ok(!clash(t.B), 'only those who were asked'); assert.equal(stands(t.B), 'x');
});

test('anyone with a domain can join: every foe is asked, then the opener\'s friends; friends do not strike each other', () => {
  const { x, z, y, w, B, open } = fight({ x: 'gojo', z: 'trick' }, { y: 'sukuna', w: 'hellsing' }, { hand: true, hp: { x: 900, z: 900, y: 900, w: 900 } });
  open(); assert.deepEqual(B.clash.ask, ['y', 'w']); assert.deepEqual(B.clashAsked().map((u) => u.uid), ['y', 'w'], 'one player, one question');
  B.clashAnswer(['y']); assert.deepEqual(B.clash.in, ['x', 'y']); assert.deepEqual(B.clash.ask, ['z'], 'a foe is in it: now the opener\'s friends'); assert.ok(B.clash.friends);
  B.clashAnswer(['z']); const e = done(B); assert.deepEqual(e.who.map((q) => q.uid).sort(), ['x', 'y', 'z']); assert.equal(stands(B), e.win); assert.equal(w.mp, 2000);
  assert.equal([B.jjDom, B.tkDom, B.hsDom].filter(Boolean).length, 1, 'one field, one world');
  // two against one: a beat of the one strikes both, and each of the two strikes only the one
  const L = [x, z, y], i = (u) => L.indexOf(u); for (const u of L) u.hp = 900;
  const q = run(B, L, 9).beats[0]; assert.equal(q.hit[i(x)], q.hit[i(z)]); assert.ok(q.hit[i(y)] > 0);
  let two = 0; for (let s = 1; s < 60; s++) if (run(B, L, s * 77).win !== 'y') two++; assert.ok(two > 45, `and two are far better than one: ${two} of 59`);
  // nobody asks a friend when no foe is in it
  const t = fight({ x: 'gojo', z: 'trick' }, { y: 'sukuna' }, { hand: true }); t.open(); t.B.clashAnswer([]); assert.equal(t.B.clash, null); assert.equal(stands(t.B), 'x'); assert.equal(t.z.mp, 2000);
  // the side with someone left has it; if that is two friends, the one with more of the clash bar
  for (let s = 1; s < 25; s++) { const G = run(B, L, s * 13); assert.equal(G.hp[i(L.find((u) => u.uid === G.win))], Math.max(...G.hp)); }
});

test('the three of them: Gojo, Sukuna and Hellsing in one clash, for as long as two sides are left in it', () => {
  const seen = new Set();
  for (let s = 1; s <= 40; s++) {
    const { B, open } = fight({ x: 'gojo' }, { y: 'sukuna', w: 'hellsing' }, { hand: true, seed: s, hp: { x: 1500, y: 700, w: 700 } }); open(); B.clashAnswer(['y', 'w']); const e = done(B); seen.add(e.win);
    assert.equal(e.who.length, 3); assert.equal(e.beats.at(-1).hp.filter((h, i) => h > 0 && e.who[i].side === 'ally').length > 0, e.win === 'x'); assert.equal(stands(B), e.win);
    const out = e.who.map((_, i) => e.beats.findIndex((q) => q.hp[i] <= 0)); for (const [i, n] of out.entries()) if (n >= 0) assert.ok(e.beats.slice(n).every((q) => q.hp[i] === 0 || (n === e.beats.length - 1)), 'out is out');
  }
  assert.ok(seen.size >= 2, [...seen].join());
});

test('nobody can join in who is silenced, stunned, out of MP or has it on cooldown', () => {
  for (const f of [(y) => { y.statuses.push({ id: 'stun', turns: 2 }); }, (y) => { y.mp = 0; }, (y) => { y.cds[DOM.trick] = 9; }]) {
    const { y, B, open } = fight({ x: 'gojo' }, { y: 'trick' }); f(y);
    if (B.clashReady(y)) continue; // (a stun shrugged off)
    open(); assert.ok(!clash(B)); assert.equal(stands(B), 'x');
  }
  const { y, B } = fight({ x: 'gojo' }, { y: 'trick' }); y.mp = 0; assert.equal(B.clashReady(y), null);
});

test('opening one while a foe\'s stands is a clash with whoever holds it: they are in it at once, and it costs them nothing', () => {
  let kept = 0, taken = 0;
  for (let s = 1; s <= 14; s++) {
    const t = fight({ x: 'trick' }, { y: 'gojo' }, { seed: s, hp: { x: 1000, y: 1000 } }); t.y.mp = 0; t.open(); assert.equal(stands(t.B), 'x'); t.y.mp = 2000; t.y.statuses = []; t.B.events.length = 0; const mx = t.x.mp;
    assert.equal(t.B.canUse(Object.assign(t.y, { acted: false }), DOM.gojo), null, 'nothing keeps you from trying'); t.open('y');
    const e = clash(t.B); assert.equal(e.stood, 'x'); assert.deepEqual(e.who.map((q) => q.uid), ['y', 'x']); assert.equal(t.x.mp, mx - e.beats.reduce((n, q) => n + (q.stand?.[1]?.pay === 'mp' ? q.stand[1].cost : 0), 0), 'a last stand is all it can cost them'); assert.equal(stands(t.B), e.win);
    if (e.win === 'x') { kept++; assert.ok(!t.B.events.some((v) => v.dom), 'the one that stood goes on standing'); } else taken++;
    assert.equal([t.B.jjDom, t.B.tkDom, t.B.hsDom].filter(Boolean).length, 1, 'one field, one world');
  }
  assert.ok(kept && taken, `${kept} ${taken}`);
});

test('Auto and the foes always answer a foe\'s domain with their own (#484), and do not open one to have it broken', () => {
  const o = { hp: { x: 300, y: 3000 } }, { x, y, B } = fight({ x: 'gojo' }, { y: 'sukuna' }, o); assert.ok(B.clashLoses(x)); const n = B.clashNote(x, DOM.gojo); assert.ok(n.bad); assert.match(n.text, /Malevolent Shrine\) can answer .* chance to win the field is next to nothing/);
  assert.ok(!B.clashLoses(y)); assert.ok(B.clashJoins(y, [x])); assert.ok(B.clashJoins(x, [y]), 'however strong the foe'); assert.ok(JOIN_AT > 0.3);
  const t = fight({ x: 'gojo' }, { y: 'sukuna' }, o); t.open(); assert.equal(stands(t.B), 'y', 'judged for: in it, and won'); const r = fight({ x: 'sukuna' }, { y: 'gojo' }, { hp: { x: 3000, y: 300 } }); r.open(); assert.deepEqual(clash(r.B).who.map((q) => q.uid), ['x', 'y'], 'judged for: he answers it, though he is likely to lose'); assert.equal(stands(r.B), 'x'); assert.ok(r.y.mp < 2000, 'and it is spent');
  const k = fight({ x: 'sukuna' }, { y: 'gojo' }, { hp: { x: 3000, y: 300 } }); k.y.mp = 0; k.open(); assert.ok(!clash(k.B), 'nothing to answer it with');
  for (let i = 0; i < 12 && B.state === 'active'; i++) { const u = B.next(); if (!u) break; if (u === x) { B.runAI(u); assert.ok(!B.events.some((e) => e.type === 'clash' && e.uid === 'x')); break; } B.endTurn(u); }
  // two foes that could only win it together both go in
  const p = fight({ x: 'sukuna' }, { y: 'gojo', w: 'trick' }, { hp: { x: 1500, y: 900, w: 900 } }); assert.ok(p.B.clashOdds(p.y, [p.x, p.y]) < JOIN_AT); p.open(); assert.equal(clash(p.B)?.who.length, 3);
  // and a third is not wasted on what is won already
  const q = fight({ x: 'gojo' }, { y: 'sukuna', w: 'hellsing' }, { hp: { x: 300, y: 3000, w: 3000 } }); q.open(); assert.equal(clash(q.B).who.length, 2);
  // the rest of a turn that had to wait for an answer
  const h = fight({ x: 'trick' }, { y: 'hellsing' }, { hand: true }); h.x.controlled = false; h.B.turn++; h.B.cur = h.x; h.x.acted = false;
  h.B.act(h.x, DOM.trick, h.x.x, h.x.z); assert.ok(h.B.clash); h.B.clash.ai = true; h.B.clashAnswer([]); assert.equal(stands(h.B), 'x'); assert.notEqual(h.B.cur, h.x, 'its turn has gone on to its end');
});

test('a fight taken up in the middle of the question asks again, and two games agree on every beat of it', () => {
  const { B, open } = fight({ x: 'gojo' }, { y: 'sukuna' }, { hand: true, hp: { x: 1000, y: 1000 } }); open();
  const p = JSON.parse(JSON.stringify(packBattle(B))), C = unpackBattle(p); C.grid ||= B.grid;
  assert.deepEqual(C.clash, B.clash); assert.equal(battleHash(C), battleHash(B)); assert.equal(C.clashOdds(C.units[0], C.units.slice(0, 2)), B.clashOdds(B.units[0], B.units.slice(0, 2)));
  C.manual = () => true; C.clashAnswer(['y']); assert.notEqual(battleHash(C), battleHash(B)); B.clashAnswer(['y']); assert.equal(battleHash(C), battleHash(B));
  // in the middle of being fought out too, at either question
  let D = B, n = 0; const seen = [...clash(B).beats]; while (D.clash) { const f = D.clash.F.stage.kind, E = unpackBattle(JSON.parse(JSON.stringify(packBattle(D)))); E.grid ||= B.grid; E.manual = () => true; assert.deepEqual(E.clash, D.clash); assert.equal(battleHash(E), battleHash(D)); const by = f === 'read' ? 'feint' : 'mp'; E.clashAnswer(by); D.clashAnswer(by); assert.equal(battleHash(E), battleHash(D)); assert.deepEqual(parts(E).at(-1), parts(D).at(-1)); seen.push(...parts(E).at(-1).beats); n++; D = E; }
  assert.ok(n >= 2, `${n} questions`); assert.deepEqual(done(C, 'feint', 'mp').beats, seen); assert.equal(stands(C), stands(D));
  const q = fight({ x: 'gojo' }, { y: 'sukuna' }, { hand: true, hp: { x: 900, y: 3000 } }); q.open(); q.B.manual = null; q.B.next(); assert.equal(q.B.clash, null, 'nobody there to ask: judged for them'); assert.equal(stands(q.B), 'y');
});

test('they have a word to say about it: Gojo and Sukuna to each other, the others too', () => {
  for (const [a, b] of [['gojo', 'sukuna'], ['hellsing', 'trick'], ['gojo', 'hellsing']]) for (const strong of ['x', 'y']) {
    const { x, y, B, open } = fight({ x: a }, { y: b }, { hand: true, hp: { x: 500, y: 500, [strong]: 9000 } }); open(); B.clashAnswer(['y']); const e = done(B); assert.equal(e.win, strong);
    for (let seed = 1; seed < 8; seed++) {
      const t = new BattleTalk({ units: () => [x, y], mode: () => 'Everyone', mine: () => false, seed, bout: true, mood: () => 0 }); t.did.add('start');
      const at = { alive: true, statuses: [], hp: 500, maxHp: 500 }, L = t.hear({ ...e, snap: { x: at, y: at } }); // (as it was then: the loser is caught in the other's world right after)
      assert.ok(L.length >= 2, `${a} ${b}`); assert.equal(new Set(L.map((l) => l.uid)).size, 2); assert.ok(L[1].delay > L[0].delay);
      assert.deepEqual(t.hear({ type: 'act', uid: e.win, ability: DOM[e.win === 'x' ? a : b], snap: null }), []);
    }
  }
});

// the two ways to swing one that is being lost (#485)
const ask = (o = {}) => { const t = fight({ x: o.a || 'gojo' }, { y: o.b || 'sukuna' }, { me: true, seed: o.seed, hp: o.hp || { x: 1000, y: 1000 } }); t.open(); return t; }; // (x a person's, y judged for, and always in it: #484)

test('after the third beat everyone in it chooses: brace throws a push back, feint gets round a brace, push runs over a feint', () => {
  assert.deepEqual(BEATS, { push: 'feint', brace: 'push', feint: 'brace' }); for (const w of WAYS) assert.equal(new Set([w, BEATS[w], BEATS[BEATS[w]]]).size, 3);
  let right = 0, wrong = 0, same = 0;
  for (const by of WAYS) for (let seed = 1; seed <= 12; seed++) {
    const t = ask({ seed }), { B } = t, F = B.clash.F; assert.equal(F.stage.kind, 'read'); assert.equal(F.n, READ_AT); assert.equal(clash(B).beats.length, READ_AT); assert.ok(clash(B).who.length === 2 && parts(B)[0].more && !clash(B).win);
    assert.deepEqual(B.clashAsked().map((u) => u.uid), ['x']); assert.ok(WAYS.includes(F.stage.sign[1]), 'the foe gives a sign'); assert.equal(F.stage.sign[0], undefined);
    const was = [...F.hp], his = F.stage.said[1], P = [...F.P]; B.clashAnswer(by); const q = parts(B)[1].beats[0]; assert.deepEqual(q.way, [by, his]); assert.ok(parts(B)[1].on);
    if (by === his) { same++; assert.deepEqual(q.won, []); assert.ok(q.hit[0] > 0 && q.hit[1] > 0, 'two of a mind trade a strike'); }
    else { const w = BEATS[by] === his ? 0 : 1; w ? wrong++ : right++; assert.deepEqual(q.won, [[w, 1 - w]]); assert.equal(q.hit[w], 0, 'whoever read the other takes nothing'); assert.ok(Math.abs(q.hit[1 - w] - P[w] * 3 * 1.24) <= 1, 'and strikes as hard as three'); assert.match(clash(B).text, / read .* right: /); }
    assert.deepEqual(q.hp, was.map((h, i) => Math.max(0, h - q.hit[i])));
    done(B); assert.equal(clash(B).beats.filter((v) => v.way).length, 1, 'once in a clash');
  }
  assert.ok(right && wrong && same);
  // and nobody is gone, or down to a last stand, before they have had it: however hurt they went in
  for (const hp of [{ x: 40, y: 4000 }, { x: 4000, y: 40 }]) for (let seed = 1; seed <= 25; seed++) { const { x, y, B } = fight({ x: 'gojo' }, { y: 'sukuna' }, { hp }), b = run(B, [x, y], seed * 7).beats; assert.equal(b.findIndex((q) => q.way), READ_AT); assert.ok(b.slice(0, READ_AT).every((q) => q.hp[0] > 0 && q.hp[1] > 0 && !q.stand)); }
});

test('the sign a foe gives is true more often than not, and each of them has habits', () => {
  for (const b of WHO) {
    const n = { push: 0, brace: 0, feint: 0 }, { x, y, B } = fight({ x: b === 'gojo' ? 'sukuna' : 'gojo' }, { y: b }, { hp: { x: 1000, y: 1000 } }), rng = new RNG(77); let yes = 0; const N = 600;
    for (let i = 0; i < N; i++) { const F = B.clashStart([x, y]); assert.deepEqual(B.clashRun([x, y], F, rng, (v) => v === x), [0]); n[F.stage.said[1]]++; if (F.stage.said[1] === F.stage.sign[1]) yes++; }
    assert.ok(Math.abs(yes / N - TELL) < 0.06, `${b}: ${yes / N}`); const H = HABIT[domainOf(ABILITIES[DOM[b]])]; WAYS.forEach((w, i) => assert.ok(Math.abs(n[w] / N - H[i] / 100) < 0.07, `${b} ${w}: ${n[w] / N}`)); assert.equal(H.reduce((a, c) => a + c), 100);
    for (const w of WAYS) { const S = SIGNS[domainOf(ABILITIES[DOM[b]])][w]; assert.ok(S.length >= 2 && S.every((l) => l.includes('{n}') && !/push|brace|feint/i.test(l)), 'a sign has to be read'); }
  }
});

test('a last stand, once each: a quarter of real HP or a third of full MP, and four times in ten it strikes', () => {
  let hit = 0, all = 0, asked = 0, slim = 0, better = 0;
  for (let seed = 1; seed <= 90; seed++) {
    const t = ask({ seed, hp: { x: 1000, y: 1700 } }), { x, B } = t; B.clashAnswer('push'); if (!B.clash) continue;
    const F = B.clash.F; assert.equal(F.stage.kind, 'stand'); assert.deepEqual(B.clashAsked().map((u) => u.uid), ['x']); assert.ok(F.hp[0] > 0 && F.hp[0] < F.full[0] * STAND_BELOW); asked++;
    const O = B.standOdds(x); assert.ok(O.hold >= 0 && O.hold < 1.001 && O.stake >= 0 && O.stake < 1.001); if (O.hold < 0.1) { slim++; better += O.stake - O.hold; }
    const pay = seed % 2 ? 'hp' : 'mp', hp = x.hp, mp = x.mp, was = [...F.hp], k = parts(B).length; B.clashAnswer(pay); const q = parts(B)[k].beats[0], s = q.stand[0]; all++;
    assert.equal(s.pay, pay); assert.equal(s.cost, pay === 'hp' ? Math.round(hp / 4) : Math.round(x.maxMp / 3)); if (pay === 'hp') assert.ok(B.clash ? x.hp === hp - s.cost : x.hp <= hp - s.cost, 'burnt for good (and then the winner\'s world is upon them)'); else assert.ok(x.mp <= mp - s.cost); assert.match(clash(B).text, /burns \d+ (HP|MP) for a last stand/);
    if (s.ok) { hit++; assert.ok(Math.abs(q.hit[1] - Math.min(F.P[0] * 5 * 1.24, 1e9)) <= 1); assert.equal(q.hp[0], was[0]); } else { assert.equal(q.hp[0], 0); assert.equal(clash(B).win, 'y'); assert.equal(B.clash, null, 'and it is over'); }
    done(B); assert.equal(clash(B).beats.filter((v) => v.stand?.[0]).length, 1, 'once');
  }
  assert.ok(asked > 40, `${asked}`); assert.ok(slim > 20 && better / slim > 0.12, `with hardly a chance left, it is the better one: ${better / slim}`); assert.ok(Math.abs(hit / all - STAND_ODDS) < 0.17, `${hit} of ${all}`);
  // holding on costs nothing
  const h = ask({ hp: { x: 1000, y: 2600 } }); h.B.clashAnswer('push'); if (h.B.clash) { const n = parts(h.B).length; h.B.clashAnswer('no'); assert.ok(parts(h.B).slice(n).every((e) => e.beats.every((q) => !q.stand?.[0]))); }
  // MP only on top of what the domain costs, so that it can never fail to open for want of it; and nothing at all to burn: no question
  const { x, B } = fight({ x: 'gojo' }, { y: 'sukuna' }), c = ABILITIES[DOM.gojo].mp; x.maxMp = 300; x.mp = c + 99; assert.equal(B.standCost(x, c).mp, 0); x.mp = c + 100; assert.equal(B.standCost(x, c).mp, 100); x.hp = 1; assert.equal(B.standCost(x, c).hp, 0);
});

test('Auto and the foes choose and gamble too, a last stand only when they are losing, and never with HP they need', () => {
  const n = {}; for (let s = 1; s <= 120; s++) { const { x, y, B } = fight({ x: 'gojo' }, { y: 'hellsing' }, { hp: { x: 1000, y: 4000 } }); for (const q of run(B, [x, y], s * 31).beats) for (const i in q.stand || {}) { n[i] = (n[i] || 0) + 1; n[q.stand[i].pay] = (n[q.stand[i].pay] || 0) + 1; } }
  assert.ok(n[0] > 40 && n[0] > 3 * (n[1] || 0), JSON.stringify(n)); assert.ok(!n.hp, 'MP first, while there is any');
  const { x, y, B } = fight({ x: 'gojo' }, { y: 'hellsing' }, { hp: { x: 1000, y: 3000 } }), F = B.clashStart([x, y]); F.hp = [200, 2500]; x.mp = 150; x.maxHp = 1000; assert.equal(B.clashStake([x, y], F, 0), 'hp'); x.maxHp = 2000; assert.equal(B.clashStake([x, y], F, 0), 'no'); F.hp = [200, 40]; x.maxHp = 1000; assert.equal(B.clashStake([x, y], F, 0), 'no');
  // nobody there to ask, in the middle of it: the rest is judged for them
  const t = ask(); t.B.manual = null; t.B.next(); assert.equal(t.B.clash, null); assert.equal(stands(t.B), clash(t.B).win);
  // and an answer that makes no sense is judged for as well
  const g = ask(); g.B.clashAnswer(['y']); assert.notEqual(g.B.clash?.F.stage.kind, 'read');
});

test('two players in it: each chooses for their own, in turn, and one choice does for all of a player\'s', () => {
  const { x, z, y, B, open } = fight({ x: 'gojo', z: 'trick' }, { y: 'sukuna' }, { hand: true, hp: { x: 3000, z: 3000, y: 3000 } }); B.shared = true; x.owner = z.owner = 'A'; y.owner = 'B'; open();
  B.clashAnswer(['y']); assert.deepEqual(B.clash.ask, ['z']); B.clashAnswer(['z']); assert.equal(B.clash.F.stage.kind, 'read'); assert.deepEqual(B.clash.F.stage.sign, {}, 'no sign between players');
  assert.deepEqual(B.clashAsked().map((u) => u.uid), ['x', 'z']); B.clashAnswer('brace'); assert.equal(parts(B).at(-1).beats.length, 0, 'nothing is seen until all have said'); assert.deepEqual(B.clashAsked().map((u) => u.uid), ['y']); B.clashAnswer('push');
  const q = parts(B).at(-1).beats[0]; assert.deepEqual(q.way, B.clashIn().length ? q.way : ['brace', 'push', 'brace']); assert.equal(q.won.length, 2, 'both threw it back'); assert.equal(q.way.filter((w) => w === 'brace').length, 2);
});
