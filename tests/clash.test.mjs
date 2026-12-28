// Domain against domain (#459). The owner: "No, no, just no 730. The faster one wins the domain." js/rpg/clash.js.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
await import('../js/game/game.js');
const { domainOf } = await import('../js/rpg/clash.js');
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
const CH = await import('../js/rpg/character.js');

const DOM = { gojo: 'k_unlimited_void', sukuna: 'k_malevolent_shrine', hellsing: 'purgatory', trick: 'wonderland' }, WHO = Object.keys(DOM);
const flat = () => ({ w: 14, h: 14, blocked: new Uint8Array(196), height: new Float32Array(196), water: new Uint8Array(196), ox: 0, oz: 0, blockH: 1 });
const unit = (who, side, o = {}) => {
  const c = who === 'hellsing' ? buildHellsing() : who === 'trick' ? buildTrapTrick(70) : buildSorcerer(who);
  c.rolls ||= {}; guestTo(c, 100); CH.suitSkills(c); CH.restore(c);
  const u = unitFromChar(c, side, { uid: o.uid || who, controlled: !!o.hand });
  u.abilities = [...u.abilities.filter((id) => !domainOf(ABILITIES[id])), DOM[who]]; u.maxHp = u.hp = 90000; u.mp = u.maxMp = 2000;
  return u;
};
const fight = (a, b, o = {}) => {
  const x = unit(a, 'ally', { hand: true, uid: 'x' }), y = unit(b, 'enemy', { hand: o.hand, uid: 'y' }), B = new Battle({ grid: flat(), seed: o.seed || 3, allies: [x, ...(o.allies || [])], enemies: [y, ...(o.enemies || [])], inv: [] });
  if (o.hand) B.manual = () => true;
  B.cur = x; x.acted = false; y.acted = true; B.events.length = 0;
  return { x, y, B, open: (u = x) => { B.cur = u; u.acted = false; return B.act(u, DOM[u === x ? a : b], u.x, u.z); } };
};
const clash = (B) => B.events.find((e) => e.type === 'clash');

test('four can lay a world of their own over the field, and each card says what another domain does to it', () => {
  assert.deepEqual(WHO.map((w) => domainOf(ABILITIES[DOM[w]])), ['void', 'shrine', 'purgatory', 'wonder']);
  assert.equal(domainOf(ABILITIES.attack), null);
  for (const id of [...Object.values(DOM), 'k_boundless_void', 'k_unsealed_shrine']) { const A = ABILITIES[id]; assert.ok((A.desc || '').includes(CLASH_TEXT) || fullText(A).includes(CLASH_TEXT), id); }
});

test('whoever is the faster has the field, whichever of the two opened first; the other one\'s is spent for nothing', () => {
  for (const a of WHO) for (const b of WHO) {
    if (a === b) continue;
    const { x, y, B, open } = fight(a, b), fast = B.speedOf(y) > B.speedOf(x), mx = x.mp;
    assert.ok(open());
    assert.equal(B.clash ?? null, null, 'nobody is waited for');
    assert.equal(B.domainUp().u, fast ? y : x, `${a} opens, ${b} faster: ${fast}`);
    if (!fast) { assert.ok(!clash(B), 'a slower one, judged for, keeps its own back'); assert.ok(!y.cds[DOM[b]]); continue; }
    const e = clash(B); assert.equal(e.win, 'y'); assert.equal(e.uid, 'x'); assert.ok(e.a.speed < e.b.speed); assert.match(e.text, / fails, and the field is /);
    assert.ok(x.acted, 'the opener has acted'); assert.ok(x.mp < mx || B.events.some((v) => v.type === 'callout'), 'and has paid (or had the luck of a skill for nothing)');
    assert.equal(B.events.filter((v) => v.type === 'act').length, 1, 'only one of them opened');
    assert.ok(y.acted, 'and the answer is not the answerer\'s next turn');
  }
});

test('haste and slow count, and as fast as each other the first to open has it', () => {
  const { x, y, B, open } = fight('gojo', 'sukuna');
  assert.ok(B.speedOf(y) > B.speedOf(x)); B.applyStatus(x, x, 'haste', 5, 3); assert.ok(B.speedOf(x) > B.speedOf(y));
  open(); assert.equal(B.domainUp().u, x);
  const t = fight('gojo', 'sukuna', { hand: true }); t.y.s.spd = t.x.s.spd; t.y.spd = t.x.spd; t.B.speedOf = () => 50;
  t.open(); assert.ok(t.B.clash); t.B.clashAnswer('y'); assert.equal(clash(t.B).win, 'x'); assert.equal(t.B.domainUp().u, t.x); assert.match(clash(t.B).text, /as fast as each other/);
});

test('a person is asked either way, and may let it open', () => {
  for (const [a, b] of [['gojo', 'sukuna'], ['trick', 'gojo']]) for (const say of ['y', '']) {
    const { x, y, B, open } = fight(a, b, { hand: true }), fast = B.speedOf(y) > B.speedOf(x), mp = y.mp;
    open(); assert.deepEqual(B.clash.ask, ['y']); assert.equal(B.domainUp(), null, 'nothing stands until the answer');
    assert.ok(!x.acted && !B.events.length, 'and nothing is spent');
    B.clashAnswer(say); assert.equal(B.clash, null);
    assert.equal(B.domainUp().u, say && fast ? y : x); assert.equal(!!clash(B), !!say);
    assert.equal(y.mp < mp, !!say, 'answering costs what it costs, won or lost');
  }
});

test('nobody can answer who is silenced, stunned, out of MP or has it on cooldown', () => {
  for (const f of [(B, y) => { y.statuses.push({ id: 'stun', turns: 2 }); }, (B, y) => { y.mp = 0; }, (B, y) => { y.cds[DOM.trick] = 9; }]) {
    const { x, y, B, open } = fight('gojo', 'trick'); f(B, y);
    if (B.clashReady(y)) continue; // (a stun shrugged off)
    open(); assert.ok(!clash(B)); assert.equal(B.domainUp().u, x);
  }
  const { y, B } = fight('gojo', 'trick'); y.mp = 0; assert.equal(B.clashReady(y), null);
});

test('one that stands is held the same way: only a faster foe opens another over it', () => {
  const a = fight('trick', 'gojo'); a.y.mp = 0; a.open(); assert.equal(a.B.domainUp().u, a.x); a.y.mp = 2000;
  a.B.cur = a.y; a.y.acted = false; assert.match(a.B.canUse(a.y, DOM.gojo), /holds: .* is faster/);
  const b = fight('gojo', 'trick'); b.y.mp = 0; b.open(); assert.equal(b.B.domainUp().u, b.x); b.y.mp = 2000; b.B.removeStatus?.(b.y, 'silence'); b.y.statuses = b.y.statuses.filter((s) => !['silence', 'stun', 'slow'].includes(s.id));
  b.open(b.y); assert.equal(b.B.domainUp().u, b.y); assert.equal([b.B.jjDom, b.B.tkDom, b.B.hsDom].filter(Boolean).length, 1, 'one field, one world');
});

test('the battle AI knows who is faster: it does not open one to have it thrown back, and finishes its turn after an answer', () => {
  const { x, B } = fight('gojo', 'trick'); assert.ok(B.clashLoses(x)); assert.match(B.clashNote(x, DOM.gojo).text, /is faster/); assert.ok(B.clashNote(x, DOM.gojo).bad);
  for (let i = 0; i < 12 && B.state === 'active'; i++) { const u = B.next(); if (!u) break; if (u === x) { B.runAI(u); assert.ok(!B.events.some((e) => e.type === 'act' && e.uid === 'x' && e.ability === DOM.gojo && !B.jjDom)); } else B.endTurn(u); }
  const h = fight('trick', 'hellsing', { hand: true }); h.x.controlled = false; h.B.turn++; h.B.cur = h.x; h.x.acted = false;
  const run = h.B.bestPlan; h.B.act(h.x, DOM.trick, h.x.x, h.x.z); assert.ok(h.B.clash && run); h.B.clash.ai = true; h.B.clashAnswer(''); assert.equal(h.B.domainUp().u, h.x); assert.notEqual(h.B.cur, h.x, 'its turn has gone on to its end');
});

test('a fight taken up in the middle of the question asks again, and two games agree on it', () => {
  const { B, open } = fight('gojo', 'sukuna', { hand: true }); open();
  const p = JSON.parse(JSON.stringify(packBattle(B))), C = unpackBattle(p); C.grid ||= B.grid;
  assert.deepEqual(C.clash, B.clash); assert.equal(battleHash(C), battleHash(B));
  C.manual = () => true; C.clashAnswer('y'); assert.notEqual(battleHash(C), battleHash(B)); B.clashAnswer('y'); assert.equal(battleHash(C), battleHash(B)); assert.equal(C.domainUp().u.uid, 'y');
  const q = fight('gojo', 'sukuna', { hand: true }); q.open(); q.B.manual = null; q.B.next(); assert.equal(q.B.clash, null, 'nobody there to ask: judged for them'); assert.equal(q.B.domainUp().u, q.y);
});

test('they have a word to say about it: Gojo and Sukuna to each other, the others too', () => {
  for (const [a, b] of [['gojo', 'sukuna'], ['hellsing', 'trick'], ['gojo', 'hellsing']]) {
    const { x, y, B, open } = fight(a, b); open(); const e = clash(B); assert.ok(e, a + b);
    for (let seed = 1; seed < 8; seed++) {
      const t = new BattleTalk({ units: () => [x, y], mode: () => 'Everyone', mine: () => false, seed, bout: true, mood: () => 0 }); t.did.add('start');
      const L = t.hear({ ...e, snap: null }); assert.ok(L.length >= 2, `${a} ${b}`); assert.equal(new Set(L.map((l) => l.uid)).size, 2); assert.ok(L[1].delay > L[0].delay);
      assert.deepEqual(t.hear({ type: 'act', uid: 'y', ability: DOM[b], snap: null }), []);
    }
  }
});
