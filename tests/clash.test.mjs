// Domains against domains (#464, in place of #459's "the faster one wins"). The owner: "that's not really a domain clash if
// one just takes over, right? ... No more of the who's faster. The prompt will still happen. And then anyone who has a domain
// can join in ... it's gonna be your health bar, but as a second bar, like a domain clash health bar. So whoever's health
// reaches zero, they're out of that clash." js/rpg/clash.js; the picture of it is game/clashview.js.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
await import('../js/game/game.js');
const { domainOf, domainName, JOIN_AT } = await import('../js/rpg/clash.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { CLASH_TEXT } = await import('../js/data/domains.js');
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
const unit = (who, side, o = {}) => {
  const c = who === 'hellsing' ? buildHellsing() : who === 'trick' ? buildTrapTrick(70) : buildSorcerer(who);
  c.rolls ||= {}; guestTo(c, 100); CH.suitSkills(c); CH.restore(c);
  const u = unitFromChar(c, side, { uid: o.uid || who, controlled: !!o.hand });
  u.abilities = [...u.abilities.filter((id) => !domainOf(ABILITIES[id])), DOM[who]]; u.maxHp = u.hp = o.hp || 90000; u.mp = u.maxMp = 2000;
  return u;
};
// allies, enemies: { uid: who }. The first ally opens (open(uid) for another)
const fight = (A, E, o = {}) => {
  const U = {}; for (const [uid, who] of Object.entries(A)) U[uid] = unit(who, 'ally', { uid, hand: true, hp: o.hp?.[uid] }); for (const [uid, who] of Object.entries(E)) U[uid] = unit(who, 'enemy', { uid, hand: o.hand, hp: o.hp?.[uid] });
  const extra = unitFromMonster('goblin', 'enemy', { lvl: 1, uid: 'gob' }), kind = { ...A, ...E }, B = new Battle({ grid: flat(), seed: o.seed || 3, allies: Object.keys(A).map((k) => U[k]), enemies: [...Object.keys(E).map((k) => U[k]), extra], inv: [] });
  if (o.hand) B.manual = () => true;
  const first = Object.keys(A)[0]; B.cur = U[first]; for (const u of B.units) u.acted = true; B.events.length = 0;
  return { ...U, U, B, dom: (uid) => DOM[kind[uid]], open: (uid = first) => { B.cur = U[uid]; U[uid].acted = false; return B.act(U[uid], DOM[kind[uid]], U[uid].x, U[uid].z); } };
};
const clash = (B) => B.events.find((e) => e.type === 'clash'), stands = (B) => B.domainUp()?.u.uid ?? null;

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
    B.clashAnswer(['y']); assert.equal(B.clash, null); const e = clash(B), w = e.win === 'x' ? x : y;
    assert.deepEqual(e.who.map((q) => [q.uid, q.hp, q.world]), [['x', 900, domainOf(ABILITIES[DOM[a]])], ['y', 1000, domainOf(ABILITIES[DOM[b]])]]);
    assert.ok(e.beats.length >= 3 && e.beats.length <= 20, `${e.beats.length} beats`); let hp = [900, 1000];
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
  assert.ok(odds({ hp: { x: 1400, y: 1000 } }) > even + 0.2); assert.ok(odds({ hp: { x: 700, y: 1000 } }) < even - 0.2);
  assert.ok(odds({ hp: { x: 1000, y: 1000 } }, ({ x }) => { x.s.matk *= 1.4; }) > even + 0.2);
  assert.ok(even > 0.1 && even < 0.9, `${even}`);
  let won = 0; for (let s = 1; s <= 60; s++) { const { x, y, B } = fight({ x: 'gojo' }, { y: 'sukuna' }, { hp: { x: 1000, y: 1000 } }); if (B.clashFight([x, y], new RNG(s * 991)).win === 'x') won++; }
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
  B.clashAnswer(['z']); const e = clash(B); assert.deepEqual(e.who.map((q) => q.uid).sort(), ['x', 'y', 'z']); assert.equal(stands(B), e.win); assert.equal(w.mp, 2000);
  assert.equal([B.jjDom, B.tkDom, B.hsDom].filter(Boolean).length, 1, 'one field, one world');
  // two against one: a beat of the one strikes both, and each of the two strikes only the one
  const L = [x, z, y], i = (u) => L.indexOf(u); for (const u of L) u.hp = 900;
  const F = B.clashFight(L, new RNG(9)), q = F.beats[0]; assert.equal(q.hit[i(x)], q.hit[i(z)]); assert.ok(q.hit[i(y)] > 0);
  let two = 0; for (let s = 1; s < 60; s++) if (B.clashFight(L, new RNG(s * 77)).win !== 'y') two++; assert.ok(two > 50, 'and two are far better than one');
  // nobody asks a friend when no foe is in it
  const t = fight({ x: 'gojo', z: 'trick' }, { y: 'sukuna' }, { hand: true }); t.open(); t.B.clashAnswer([]); assert.equal(t.B.clash, null); assert.equal(stands(t.B), 'x'); assert.equal(t.z.mp, 2000);
  // the side with someone left has it; if that is two friends, the one with more of the clash bar
  for (let s = 1; s < 25; s++) { const G = B.clashFight(L, new RNG(s * 13)); assert.equal(G.hp[i(L.find((u) => u.uid === G.win))], Math.max(...G.hp)); }
});

test('the three of them: Gojo, Sukuna and Hellsing in one clash, for as long as two sides are left in it', () => {
  const seen = new Set();
  for (let s = 1; s <= 40; s++) {
    const { B, open } = fight({ x: 'gojo' }, { y: 'sukuna', w: 'hellsing' }, { hand: true, seed: s, hp: { x: 1500, y: 700, w: 700 } }); open(); B.clashAnswer(['y', 'w']); const e = clash(B); seen.add(e.win);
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
    const e = clash(t.B); assert.equal(e.stood, 'x'); assert.deepEqual(e.who.map((q) => q.uid), ['y', 'x']); assert.equal(t.x.mp, mx); assert.equal(stands(t.B), e.win);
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
  C.manual = () => true; C.clashAnswer(['y']); assert.notEqual(battleHash(C), battleHash(B)); B.clashAnswer(['y']); assert.equal(battleHash(C), battleHash(B)); assert.deepEqual(clash(C).beats, clash(B).beats); assert.equal(stands(C), stands(B));
  const q = fight({ x: 'gojo' }, { y: 'sukuna' }, { hand: true, hp: { x: 900, y: 3000 } }); q.open(); q.B.manual = null; q.B.next(); assert.equal(q.B.clash, null, 'nobody there to ask: judged for them'); assert.equal(stands(q.B), 'y');
});

test('they have a word to say about it: Gojo and Sukuna to each other, the others too', () => {
  for (const [a, b] of [['gojo', 'sukuna'], ['hellsing', 'trick'], ['gojo', 'hellsing']]) for (const strong of ['x', 'y']) {
    const { x, y, B, open } = fight({ x: a }, { y: b }, { hand: true, hp: { x: 500, y: 500, [strong]: 9000 } }); open(); B.clashAnswer(['y']); const e = clash(B); assert.equal(e.win, strong);
    for (let seed = 1; seed < 8; seed++) {
      const t = new BattleTalk({ units: () => [x, y], mode: () => 'Everyone', mine: () => false, seed, bout: true, mood: () => 0 }); t.did.add('start');
      const at = { alive: true, statuses: [], hp: 500, maxHp: 500 }, L = t.hear({ ...e, snap: { x: at, y: at } }); // (as it was then: the loser is caught in the other's world right after)
      assert.ok(L.length >= 2, `${a} ${b}`); assert.equal(new Set(L.map((l) => l.uid)).size, 2); assert.ok(L[1].delay > L[0].delay);
      assert.deepEqual(t.hear({ type: 'act', uid: e.win, ability: DOM[e.win === 'x' ? a : b], snap: null }), []);
    }
  }
});
