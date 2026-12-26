// The arenas (rpg/arena.js): the Proving Ground outside E-Rantel, the Royal Lists in the capital and the Imperial
// Arena at Arwintar. These check that every fighter is a real character with real gear, that bouts nobody you know
// fights in are fought out by the battle engine, that each mode keeps its own rules (one a day, the gauntlet's pot,
// the tournament's bracket every day with your party in it, the champion once a day and stronger after every bout,
// the house's odds), that the arenas stand in the world with
// their people, and that a fight there pays its prize and nothing else.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
globalThis.document ||= {}; globalThis.window ||= { addEventListener() {} };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { cityGenerator } = await import('../js/world/cities.js');
const { buildRoster, scheduleFor } = await import('../js/sim/npcs.js');
const { buildCityRoster } = await import('../js/sim/cityfolk.js');
const { regionName, PLACES } = await import('../js/world/geo.js');
const ARN = await import('../js/rpg/arena.js');
const CH = await import('../js/rpg/character.js');
const { ITEMS } = await import('../js/data/items.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const { gearSources } = await import('../js/ui/ui.js');
const { DAY, HOUR, dayOf } = await import('../js/sim/time.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { AFFIXES } = await import('../js/data/affixes.js');

const world = new World({});
function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world;
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 600, y: 40, z: 700 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: true } };
  g.toasts = []; g.opened = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false, openArena: (...a) => g.opened.push(a) }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), comp: new Map(), packs: [], clear() {}, witnesses: () => [], seesCrime: () => true, syncCompanions() {}, removePack() {}, unaware: () => false, groundY: () => null, nearestTalkable: () => null,
    makeEnt(kind, model, x, y, z, o = {}) { const e = { kind, model, body: { pos: { x, y, z } }, ...o }; this.list.push(e); return e; },
    remove(e) { const i = this.list.indexOf(e); if (i >= 0) this.list.splice(i, 1); } };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'road' });
  g.mode = 'explore';
  return g;
}
// a bare save state for the pure rules
const state = (day = 20, coin = 100000) => ({ t: day * DAY + 10 * HOUR, coin, inv: [], flags: {} });
const levelTo = (c, n) => { while (CH.totalLevel(c) < n) { CH.gainXP(c, CH.xpToNext(CH.totalLevel(c))); CH.addClassLevel(c, c.classes ? Object.keys(c.classes)[0] : 'fighter'); } CH.restore(c); };

test('every arena\'s beasts, champions, prizes and stock are real', () => {
  for (const [id, A] of Object.entries(ARN.ARENAS)) {
    for (const [mid] of A.beasts) assert.ok(MONSTERS[mid], `${id}: ${mid}`);
    for (const [it] of A.shop) assert.ok(ITEMS[it], `${id} sells ${it}`);
    for (const it of [...A.cup.items, ...A.championPrize.items]) assert.ok(ITEMS[it], `${id} prize ${it}`);
    const C = A.champion;
    if (C.kind === 'beast') assert.ok(MONSTERS[C.mid], C.mid);
    else for (const it of Object.values(C.equip)) assert.ok(ITEMS[it], `${id} champion wears ${it}`);
    assert.ok(ARN.cupDay(A, 0) && ARN.cupDay(A, 7) && ARN.cupDay(A, 101), `${id}: a tournament every day`);
    // what the champion takes up as it grows is real
    const G = C.grow;
    for (const a of G.skills) assert.ok(ABILITIES[a], `${id} champion learns ${a}`);
    for (const it of Object.values(G.extra || {})) assert.ok(ITEMS[it], `${id} champion takes up ${it}`);
    for (const ks of Object.values(G.affix || {})) for (const k of ks) assert.ok(AFFIXES[k], `${id} champion's gear takes ${k}`);
    for (const a of G.train || []) assert.ok(CH.ATTRS.includes(a));
  }
  assert.ok(MONSTERS.go_gin.unique && MONSTERS.go_gin.tags.includes('boss'), 'Go Gin, the Martial Lord');
  // the prizes say where they come from
  assert.ok(gearSources('champion_belt').some(([k, v]) => k === 'In the arena' && /Imperial Arena/.test(v)));
  assert.ok(gearSources('proving_gladius').some(([k, v]) => k === 'In the arena' && /22 arena marks/.test(v)));
  assert.ok(gearSources('kings_champion_sword').some(([, v]) => /King's Tournament/.test(v)));
  // the arena is not the only way to a Champion's Belt: Adamantite contracts that pay in end-game gear can give one
  assert.ok(gearSources('champion_belt').some(([k, v]) => k === 'Paid by' && /Adamantite rank/.test(v)));
  assert.ok(gearSources('peacock_mantle').some(([k, v]) => k === 'Paid by' && /Mithril or Orichalcum rank/.test(v)));
  assert.doesNotMatch(ITEMS.champion_belt.desc, /Only the arena/);
});

test('the card: the same fighters all day, real characters in real gear, new ones tomorrow', () => {
  const S = state(20);
  const a = ARN.offers(S, 'capital', 12, 3), b = ARN.offers(S, 'capital', 12, 3);
  assert.deepEqual(a.map((o) => o.title), b.map((o) => o.title), 'the same card all day');
  assert.deepEqual(a.map((o) => o.key), ['bout0', 'bout1', 'bout2', 'beasts', 'duel', 'team']);
  for (const o of a) {
    assert.ok(o.prize > 0 && o.foes.length >= 1, o.key);
    for (const f of o.foes) {
      if (f.kind === 'beast') { assert.ok(MONSTERS[f.mid]); continue; }
      for (const it of Object.values(f.equip)) assert.ok(ITEMS[it], `${f.name} wears ${it}`);
      assert.ok(f.lvl >= 1);
    }
  }
  assert.equal(a.find((o) => o.key === 'team').foes.length, 3, 'a team the size of yours');
  assert.equal(a.find((o) => o.key === 'bout2').foes.length, 4, 'the hard bout puts one more against you');
  assert.ok(a.find((o) => o.key === 'duel').solo && !a.find((o) => o.key === 'team').solo);
  assert.ok(a[0].prize < a[1].prize && a[1].prize < a[2].prize, 'harder pays more');
  // levels stay in the arena's band as it stands today (it grows: rpg/arena.js growth): a hard bout is one over it
  const top = ARN.bandOf(S, 'erantel')[1];
  assert.ok(top < 40);
  for (const o of ARN.offers(S, 'erantel', 40, 1)) assert.ok(o.lvl <= top + 1, `${o.key} lv ${o.lvl}`);
  S.t += DAY;
  assert.notDeepEqual(ARN.offers(S, 'capital', 12, 3).map((o) => o.title), a.map((o) => o.title), 'a new card tomorrow');
  // the gladiator fights as what they are: every level of their class, their gear on
  const f = a.find((o) => o.key === 'duel').foes[0], c = ARN.fighterChar(f);
  assert.equal(CH.totalLevel(c), f.lvl);
  assert.deepEqual(Object.fromEntries(Object.entries(c.equip).filter(([, v]) => v)), f.equip);
  assert.equal(c.hp, CH.derived(c).maxHp, 'fresh');
  // gear worked up and tempered with level
  const lo = ARN.gearFor('human', 'fighter', 3), hi = ARN.gearFor('human', 'fighter', 28);
  assert.ok(!Object.values(lo).some((id) => id.includes('+')));
  assert.ok(Object.values(hi).some((id) => id.endsWith('+3')), JSON.stringify(hi));
});

test('ranks open the harder modes; one of each bout a day', () => {
  const S = state(30), r = ARN.rec(S, 'erantel');
  let o = ARN.offers(S, 'erantel', 5, 1);
  assert.ok(!o.find((x) => x.key === 'bout0').locked);
  assert.match(o.find((x) => x.key === 'duel').locked, /Novice/);
  assert.equal(ARN.rankName(r), 'Unknown');
  const got = ARN.won(S, 'erantel', o.find((x) => x.key === 'bout1'));
  assert.equal(got.coin, o.find((x) => x.key === 'bout1').prize);
  assert.equal(r.wins, 1); assert.equal(r.fame, 6); assert.equal(r.marks, 4);
  r.fame = 10;
  o = ARN.offers(S, 'erantel', 5, 1);
  assert.ok(o.find((x) => x.key === 'bout1').done, 'fought today');
  assert.ok(!o.find((x) => x.key === 'duel').locked, 'a Novice may fight single combat');
  assert.equal(ARN.rankName(r), 'Novice');
  ARN.lost(S, 'erantel', o.find((x) => x.key === 'duel'));
  assert.equal(r.losses, 1); assert.equal(r.fame, 9);
  S.t += DAY;
  assert.ok(!ARN.offers(S, 'erantel', 5, 1).some((x) => x.done), 'a new day');
});

test('bouts between others are fought out by the battle engine, the same way for the same seed', () => {
  const A = [ARN.gladiator('arwintar', 'x1', 12)], B = [ARN.gladiator('arwintar', 'x2', 12)];
  const r1 = ARN.simulate(A, B, 77), r2 = ARN.simulate(A, B, 77);
  assert.ok(['A', 'B'].includes(r1.winner));
  assert.deepEqual(r1, r2);
  assert.ok(r1.rounds >= 1);
  // a much stronger fighter nearly always wins
  let strong = 0;
  for (let s = 1; s <= 4; s++) if (ARN.simulate([ARN.gladiator('arwintar', 'big', 30)], [ARN.gladiator('arwintar', 'small', 4)], s).winner === 'A') strong++;
  assert.ok(strong >= 3, `${strong} of 4`);
});

test('wagers: a card of four bouts, the house sets odds from its trials, pays at them, one bet on each', () => {
  const S = state(40, 5000), card = ARN.wagerCard(S, 'arwintar', 14);
  assert.deepEqual(card.map((W) => W.kind), ['single', 'pairs', 'beast', 'team']);
  assert.equal(card[3].a.length, 3, 'three against three');
  assert.equal(card[2].b[0].kind, 'beast');
  for (const W of card) {
    assert.ok(W.pA > 0 && W.pA < 1);
    assert.ok(W.payA >= 1.1 && W.payB >= 1.1 && W.payA <= 9);
    assert.ok((W.pA >= 0.5) === (W.payA <= W.payB), 'the favourite pays less');
  }
  const W = card[0];
  assert.equal(ARN.wager(S, 'arwintar', 14, 'w0', 'a', 999999), 'You don\'t have that much.');
  const res = ARN.wager(S, 'arwintar', 14, 'w0', 'a', 100);
  assert.equal(typeof res, 'object');
  assert.equal(S.coin, 5000 - 100 + res.pay);
  assert.equal(res.pay, res.hit ? Math.round(100 * W.payA) : 0);
  const r = ARN.rec(S, 'arwintar');
  assert.equal(r.lastBet.stake, 100); assert.equal(r.lastBet.hit, res.hit);
  assert.match(ARN.wager(S, 'arwintar', 14, 'w0', 'b', 20), /fought today/);
  // the other bouts are still open
  const c1 = S.coin, res3 = ARN.wager(S, 'arwintar', 14, 'w3', 'b', 20);
  assert.equal(typeof res3, 'object');
  assert.equal(S.coin, c1 - 20 + res3.pay);
  assert.equal(ARN.wagerCard(S, 'arwintar', 14).filter((x) => x.done).length, 2);
  assert.equal(r.bets, 2);
  // the same bout for anyone betting on it today: the result does not depend on which side you took
  const S2 = state(40, 5000), res2 = ARN.wager(S2, 'arwintar', 14, 'w0', 'b', 100);
  assert.equal(res2.winner, res.winner);
});

test('backing yourself: the house\'s odds follow the reckoning, and it pays when you win', () => {
  const S = state(40, 5000);
  assert.ok(ARN.selfOdds(0.8) > ARN.selfOdds(0) && ARN.selfOdds(0) > ARN.selfOdds(-0.8));
  assert.ok(ARN.payAt(ARN.selfOdds(0.9)) < ARN.payAt(ARN.selfOdds(-0.9)), 'an easy fight pays little');
  assert.equal(ARN.backSelf(S, 'erantel', 0, 0), null, 'no stake, no bet');
  assert.match(ARN.backSelf(S, 'erantel', 999999, 0), /much/);
  const bet = ARN.backSelf(S, 'erantel', 100, 0.2);
  assert.equal(S.coin, 4900);
  const won = ARN.backSelfSettle(S, 'erantel', bet, true);
  assert.equal(won.pay, Math.round(100 * bet.pays));
  assert.equal(S.coin, 4900 + won.pay);
  const bet2 = ARN.backSelf(S, 'erantel', 100, 0.2), c = S.coin;
  assert.equal(ARN.backSelfSettle(S, 'erantel', bet2, false).pay, 0);
  assert.equal(S.coin, c);
});

test('the tournament: bet on the matches you are not in, or watch it all from the stands', () => {
  const A = ARN.ARENAS.erantel, day = ARN.nextCup(A, 3);
  const S = { t: day * 86400 + 9.5 * 3600, coin: 9000, arenas: {} };
  ARN.rec(S, 'erantel').fame = 500;
  assert.equal(ARN.cupEnter(S, 'erantel', 8, 'You'), null);
  const ms = ARN.cupMatches(S, 'erantel');
  assert.equal(ms.length, 3, 'three quarter-finals besides yours');
  assert.ok(ms.every((m) => !m.a.you && !m.b.you && m.payA >= 1.1));
  assert.equal(ARN.cupBet(S, 'erantel', ms[0].key, 'a', 100), null);
  assert.match(ARN.cupBet(S, 'erantel', ms[0].key, 'b', 100), /bet on that/);
  const c0 = S.coin, after = ARN.cupAfter(S, 'erantel', true);
  const bet = ARN.cupState(S, 'erantel').bets[ms[0].key];
  assert.ok(bet.settled, 'settled as the round is fought');
  assert.equal(S.coin, c0 + bet.pay);
  assert.ok(after.lines.some((l) => /Your .* (paid|is the house)/.test(l)));
  // from the stands: eight fighters, none of them you, a round at a time
  const S2 = { t: day * 86400 + 9.5 * 3600, coin: 9000, arenas: {} };
  assert.equal(ARN.cupWatch(S2, 'erantel', 8), null);
  const c = ARN.cupState(S2, 'erantel');
  assert.ok(c.watching && c.slots.length === 8 && !c.slots.some((x) => x.you));
  assert.equal(ARN.cupMatches(S2, 'erantel').length, 4);
  const m = ARN.cupMatches(S2, 'erantel')[2];
  assert.equal(ARN.cupBet(S2, 'erantel', m.key, 'b', 500), null);
  let champ = null;
  for (let k = 0; k < 3; k++) { const r = ARN.cupWatchRound(S2, 'erantel'); champ = r.champion; }
  assert.ok(champ, 'the final is fought and someone wins it');
  assert.ok(c.bets[m.key].settled);
  assert.equal(ARN.cupWatchRound(S2, 'erantel'), null, 'nothing left to watch');
  assert.match(ARN.cupEnter(S2, 'erantel', 8, 'You'), /today/, 'watched, not fought');
});

test('the gauntlet: five fights, the pot grows, falling loses it, walking off pays it', () => {
  const S = state(50), r = ARN.rec(S, 'capital');
  assert.match(ARN.gauntletStart(S, 'capital'), /Novice/);
  r.fame = 15;
  assert.equal(ARN.gauntletStart(S, 'capital'), null);
  assert.match(ARN.gauntletStart(S, 'capital'), /today/, 'once a day');
  const w1 = ARN.gauntletWave(S, 'capital', 10, 2, 1), w5 = ARN.gauntletWave(S, 'capital', 10, 2, 5);
  assert.ok(w1.foes.every((f) => f.kind === 'beast'), 'the first is beasts');
  assert.ok(w5.lvl > w1.lvl && w5.prize > w1.prize, 'harder each time');
  assert.deepEqual(ARN.gauntletResult(S, 'capital', w1, true), { next: 2 });
  const pot = ARN.gauntletState(S, 'capital').pot;
  assert.equal(pot, w1.prize);
  assert.ok(!ARN.gauntletLeft(S, 'capital'));
  S.t += 3 * HOUR;
  assert.ok(ARN.gauntletLeft(S, 'capital'), 'gone from the sand too long');
  S.t -= 3 * HOUR;
  const w2 = ARN.gauntletWave(S, 'capital', 10, 2, 2);
  assert.ok(w2.foes.every((f) => f.kind === 'char'), 'then gladiators');
  const lost = ARN.gauntletResult(S, 'capital', w2, false);
  assert.equal(lost.lost, pot);
  assert.equal(ARN.gauntletState(S, 'capital'), null);
  // a full run the next day pays the pot and the bonus
  S.t += DAY;
  ARN.gauntletStart(S, 'capital');
  let last, sum = 0;
  for (let w = 1; w <= ARN.GAUNTLET_WAVES; w++) { const wave = ARN.gauntletWave(S, 'capital', 10, 2, w); sum += wave.prize; last = ARN.gauntletResult(S, 'capital', wave, true); }
  assert.ok(last.done);
  assert.equal(last.coin, sum);
  assert.equal(last.waves, 5);
  assert.ok(last.fame >= 10 + 3 * 5);
});

test('the tournament: fee, draw, three rounds fought by the engine, a prize for the winner', () => {
  const A = ARN.ARENAS.erantel, d0 = 100;
  assert.equal(ARN.nextCup(A, d0), d0, 'held every day');
  const S = state(d0, 1000);
  assert.match(ARN.cupEnter(S, 'erantel', 8, 'Mira'), /Novice/);
  ARN.rec(S, 'erantel').fame = 12;
  assert.equal(ARN.cupEnter(S, 'erantel', 8, 'Mira'), null);
  assert.equal(S.coin, 1000 - A.cup.fee);
  const c = ARN.cupState(S, 'erantel');
  assert.equal(c.slots.length, 8);
  assert.equal(c.slots.filter((s) => s.you).length, 1);
  let nx = ARN.cupNext(S, 'erantel');
  assert.equal(nx.name, 'the quarter-final');
  assert.ok(nx.opp && !nx.opp.you);
  let out = ARN.cupAfter(S, 'erantel', true);
  assert.equal(out.lines.length, 3, 'the other three quarter-finals');
  assert.equal(out.next.name, 'the semi-final');
  out = ARN.cupAfter(S, 'erantel', true);
  assert.equal(out.next.name, 'the final');
  out = ARN.cupAfter(S, 'erantel', true);
  assert.deepEqual(out.won.items, A.cup.items);
  assert.equal(out.won.coin, A.cup.prize);
  assert.equal(ARN.rec(S, 'erantel').cups, 1);
  assert.equal(ARN.cupNext(S, 'erantel'), null);
  assert.match(ARN.cupEnter(S, 'erantel', 8, 'Mira'), /today/);
  // lose in the first round and you go up into the stands to watch the rest (and bet on it)
  const S2 = state(d0, 1000); ARN.rec(S2, 'erantel').fame = 12;
  ARN.cupEnter(S2, 'erantel', 8, 'Mira');
  const o2 = ARN.cupAfter(S2, 'erantel', false);
  assert.ok(o2.out && !o2.won && o2.next === null);
  assert.equal(o2.lines.length, 3 + 1, 'the other quarter-finals, and the rest for the stands');
  const c2 = ARN.cupState(S2, 'erantel');
  assert.ok(c2.watching && c2.champion == null);
  assert.equal(ARN.cupMatches(S2, 'erantel').length, 2, 'both semi-finals are open to bets');
  ARN.cupWatchRound(S2, 'erantel');
  const last = ARN.cupWatchRound(S2, 'erantel');
  assert.ok(last.champion && c2.champion != null && !c2.slots[c2.champion].you, 'someone else won it');
});

test('watching: a bout you watch settles your bet by what you saw, and cannot be bet on after', () => {
  const S = state(40, 5000), L = 14;
  const o = ARN.wagerOpen(S, 'arwintar', L, 'w1', 'b', 100);
  assert.equal(S.coin, 4900, 'the stake is taken when you sit down');
  assert.ok(o.W && o.bet.side === 'b');
  assert.match(ARN.wagerOpen(S, 'arwintar', L, 'w1', 'a', 100), /fought today/, 'one bet, and the bout is fought once');
  // the side you backed wins in front of you: paid at the house's odds
  const res = ARN.wagerSettle(S, 'arwintar', o.W, o.bet, 'b', { rounds: 7, decision: false, watched: true });
  assert.ok(res.hit && res.pay === Math.round(100 * o.W.payB));
  assert.equal(S.coin, 4900 + res.pay);
  assert.ok(ARN.rec(S, 'arwintar').betLog.list[0].watched);
  // watched without a bet: no money moves, and no bet on it afterwards
  const w = ARN.wagerOpen(S, 'arwintar', L, 'w2', null, 0), c = S.coin;
  assert.equal(w.bet, null);
  const r2 = ARN.wagerSettle(S, 'arwintar', w.W, null, 'a', { rounds: 3 });
  assert.ok(!r2.hit && r2.pay === 0 && S.coin === c);
  assert.match(ARN.wager(S, 'arwintar', L, 'w2', 'a', 20), /fought today/);
  assert.equal(ARN.wagerCard(S, 'arwintar', L).find((x) => x.key === 'w2').result.winner, w.W.nameA);
  // the tournament: a match watched stands for the round, whatever the engine would have made of it unseen
  const A = ARN.ARENAS.erantel, day = ARN.nextCup(A, 3), S2 = { t: day * 86400 + 9.5 * 3600, coin: 9000, arenas: {} };
  ARN.cupWatch(S2, 'erantel', 8);
  const m = ARN.cupMatches(S2, 'erantel')[0];
  assert.equal(ARN.cupBet(S2, 'erantel', m.key, 'a', 100), null);
  assert.deepEqual(ARN.cupBetsOpen(S2, 'erantel'), [m.key]);
  const [fa, fb] = ARN.cupPair(S2, 'erantel', m.key);
  assert.equal(fa.name, m.a.name);
  ARN.cupDecide(S2, 'erantel', m.key, { winner: 'a', rounds: 4 });
  assert.equal(ARN.cupPair(S2, 'erantel', m.key), null);
  assert.ok(!ARN.cupMatches(S2, 'erantel').some((x) => x.key === m.key), 'no more bets on it');
  assert.match(ARN.cupBet(S2, 'erantel', m.key, 'b', 100), /has been fought/);
  const r = ARN.cupWatchRound(S2, 'erantel');
  assert.ok(r.lines.some((l) => l.includes(`${fa.name} beat ${fb.name}`) && /you watched it/.test(l)));
  assert.ok(ARN.cupState(S2, 'erantel').bets[m.key].hit, 'the bet went the way you saw');
});

test('the champion: only for a Veteran, once a day, the prize the first time', () => {
  const S = state(200), r = ARN.rec(S, 'arwintar');
  let o = ARN.champion(S, 'arwintar');
  assert.match(o.locked, /Veteran/);
  assert.equal(o.foes[0].mid, 'go_gin');
  assert.ok(!o.solo, 'your whole party may face Go Gin');
  r.fame = 100;
  o = ARN.champion(S, 'arwintar');
  assert.ok(!o.locked && !o.done);
  assert.equal(ARN.championTried(S, 'arwintar', false), null);
  assert.ok(ARN.champion(S, 'arwintar').done, 'not again today');
  S.t += ARN.CHAMP_DAYS * DAY;
  const got = ARN.championTried(S, 'arwintar', true);
  assert.deepEqual(got.items, ['champion_belt']);
  assert.equal(got.coin, ARN.ARENAS.arwintar.championPrize.coin);
  S.t += ARN.CHAMP_DAYS * DAY;
  const again = ARN.championTried(S, 'arwintar', true);
  assert.deepEqual(again.items, []);
  assert.ok(again.coin < got.coin, 'a rematch pays less');
  // the knight at the Royal Lists fights you alone
  assert.ok(ARN.champion(S, 'capital').solo);
  assert.equal(ARN.champion(S, 'capital').foes[0].name, 'Sir Roland Ashworth the King\'s Lance');
});

test('marks buy from the quartermaster; the old Imperial Arena ladder carries over', () => {
  const S = state(10), r = ARN.rec(S, 'erantel');
  assert.match(ARN.buy(S, 'erantel', 'proving_gladius'), /22 marks/);
  assert.match(ARN.buy(S, 'erantel', 'champion_belt'), /Not sold/);
  r.marks = 25;
  assert.equal(ARN.buy(S, 'erantel', 'proving_gladius'), null);
  assert.equal(r.marks, 3);
  assert.equal(CH.invCount(S.inv, 'proving_gladius'), 1);
  const S2 = state(10); S2.arena = { wins: 5, lastDay: 3 };
  const r2 = ARN.rec(S2, 'arwintar');
  assert.equal(r2.fame, 75); assert.equal(r2.wins, 5); assert.equal(r2.champ, 1);
  assert.equal(ARN.rec(S2, 'arwintar').fame, 75, 'counted once');
});

test('the arenas stand in the world, with stands, a way in and their people', () => {
  // the Proving Ground, outside E-Rantel's West Gate
  const M = world.plan.meta.arena;
  assert.equal(M.id, 'erantel');
  assert.equal(regionName(M.fight.x, M.fight.z), 'Proving Ground');
  assert.ok(PLACES.proving);
  assert.ok(world.standable(Math.floor(M.fight.x), M.fight.y, Math.floor(M.fight.z)) || world.standable(Math.floor(M.fight.x), M.fight.y + 1, Math.floor(M.fight.z)), 'the sand to fight on');
  assert.ok(M.seats.length >= 20, `${M.seats.length} seats`);
  const ok = M.seats.filter((s) => !world.isSolid(Math.floor(s.x), s.y, Math.floor(s.z)) && world.isSolid(Math.floor(s.x), s.y - 1, Math.floor(s.z)));
  assert.ok(ok.length >= M.seats.length * 0.9, `${ok.length} of ${M.seats.length} seats to sit on`);
  const npcs = buildRoster(world.plan);
  assert.equal(npcs.ring_er.arena, 'erantel');
  assert.ok(npcs.ring_er.late, 'added to old saves');
  const fans = Object.values(npcs).filter((n) => n.sched === 'arena');
  assert.ok(fans.length >= 4);
  // the Royal Lists in the capital
  const cap = new World({}, cityGenerator('capital', {}));
  const C = cap.plan.meta.arena;
  assert.equal(C.id, 'capital');
  assert.ok(C.seats.length >= 20);
  const folk = buildCityRoster(cap.plan, 'capital');
  assert.equal(folk.cap_herald.venue, 'arena');
  assert.ok(Object.values(folk).filter((n) => n.sched === 'arena').length >= 6);
  void scheduleFor;
});

test('a fight on the sand: the prize and nothing else; a loss is not the end', () => {
  const g = makeGame(), S = g.S;
  S.t = dayOf(S.t) * DAY + 10 * HOUR;
  const M = world.plan.meta.arena, side = g.arenaSide();
  const o = ARN.offers(S, 'erantel', side.L, side.P).find((x) => x.key === 'bout0');
  const coin0 = S.coin, inv0 = S.inv.length, slain0 = JSON.stringify(S.slain || {});
  assert.equal(g.arenaOffer('erantel', 'bout0'), null);
  const b = g.battle;
  assert.equal(b.meta.arena, 'erantel');
  assert.ok(!b.canFlee);
  assert.ok(Math.hypot(g.player.body.pos.x - M.fight.x, g.player.body.pos.z - M.fight.z) < 3, 'out on the sand');
  for (const u of b.units) if (u.side === 'enemy') { u.alive = false; u.hp = 0; }
  b.state = 'victory';
  g.endBattle(b);
  assert.equal(S.coin, coin0 + o.prize, 'the purse, and not what the gladiators carried');
  assert.equal(S.inv.length, inv0);
  assert.equal(JSON.stringify(S.slain || {}), slain0, 'gladiators are not kills');
  assert.ok(ARN.rec(S, 'erantel').done.bout0);
  assert.match(g.arenaOffer('erantel', 'bout0'), /today/);
  // off the sand: back in front of the master of the ring (at the gate), turned to face him
  const near = () => Math.hypot(g.player.body.pos.x - (M.gate.x + 0.5), g.player.body.pos.z - (M.gate.z + 0.5));
  assert.ok(near() < 3.5 && near() > 0.5, `in front of the master after a win (${near().toFixed(1)} away)`);
  const face = Math.atan2(M.gate.x + 0.5 - g.player.body.pos.x, M.gate.z + 0.5 - g.player.body.pos.z);
  assert.ok(Math.abs(Math.atan2(Math.sin(g.player.yaw - face), Math.cos(g.player.yaw - face))) < 0.3, 'facing him');
  // lose one: hurt, carried out, alive
  assert.equal(g.arenaOffer('erantel', 'bout2'), null);
  const b2 = g.battle;
  for (const u of b2.units) if (u.side === 'ally') { u.alive = false; u.hp = 0; }
  b2.state = 'defeat';
  g.endBattle(b2);
  assert.ok(!S.dead, 'not dead');
  assert.ok(S.player.hp > 0);
  assert.ok(near() < 3.5, 'carried out to the master, and set down in front of him');
  assert.equal(ARN.rec(S, 'erantel').losses, 1);
});

test('after a fight, every walkable arena has open ground in front of its master', () => {
  for (const [id, W] of [['erantel', world], ['arwintar', new World({}, cityGenerator('arwintar', {}))], ['capital', new World({}, cityGenerator('capital', {}))]]) {
    const M = W.plan.meta.arena;
    for (const q of [M.gate]) W.getChunk(q.x >> 5, q.z >> 5);
    const spot = Game.prototype.arenaSpot.call({ S: { npcs: {} }, world: W, entities: { list: [] } }, id);
    assert.ok(spot && spot.yaw != null, `${id}: a spot to stand`);
    const d = Math.hypot(spot.x + 0.5 - (M.gate.x + 0.5), spot.z + 0.5 - (M.gate.z + 0.5));
    assert.ok(d >= 0.9 && d <= 3.5, `${id}: ${d.toFixed(1)} from the master`);
    assert.ok(Math.abs(spot.y - M.gate.y) <= 1.5, `${id}: on the same ground`);
  }
});

test('backing yourself through the gauntlet: priced on every fight to come, paid when you win that one, lost if you fall or cash out first', () => {
  const S = state(60), r = ARN.rec(S, 'capital');
  r.fame = 15;
  assert.match(ARN.gauntletBack(S, 'capital', 3, 100, [0, 0, 0]), /not begun/);
  assert.equal(ARN.gauntletStart(S, 'capital'), null);
  // the odds multiply: three even fights are about one in nine, and pay accordingly (capped at 25×)
  const p3 = ARN.gauntletOdds([0, 0, 0]), p5 = ARN.gauntletOdds([0, 0, 0, 0, 0]);
  assert.ok(Math.abs(p3 - 0.125) < 1e-9 && p5 < p3);
  assert.ok(ARN.gauntletPays(p3) > ARN.gauntletPays(ARN.gauntletOdds([0.8, 0.8, 0.8])), 'a strong fighter is paid less');
  assert.equal(ARN.gauntletPays(0.001), 25);
  assert.match(ARN.gauntletBack(S, 'capital', 4, 100, [0, 0, 0, 0]), /third fight or the fifth/);
  const coin = S.coin;
  const b = ARN.gauntletBack(S, 'capital', 3, 100, [0, 0, 0, 0, 0]);
  assert.equal(b.target, 3); assert.equal(S.coin, coin - 100);
  assert.match(ARN.gauntletBack(S, 'capital', 5, 100, [0, 0, 0, 0, 0]), /before the first fight/, 'one bet');
  // win the first two: nothing yet; the third: paid at once
  for (let w = 1; w <= 2; w++) assert.equal(ARN.gauntletResult(S, 'capital', ARN.gauntletWave(S, 'capital', 10, 2, w), true).bet, undefined);
  const c3 = S.coin, got = ARN.gauntletResult(S, 'capital', ARN.gauntletWave(S, 'capital', 10, 2, 3), true);
  assert.ok(got.bet.hit); assert.equal(got.bet.pay, Math.round(100 * b.pays)); assert.equal(S.coin, c3 + got.bet.pay);
  // falling after it costs the pot, not the bet already paid
  const fell = ARN.gauntletResult(S, 'capital', ARN.gauntletWave(S, 'capital', 10, 2, 4), false);
  assert.equal(fell.bet, undefined);
  // the next day: backed to the end, and the pot taken after two: the stake is the house's
  S.t += DAY;
  ARN.gauntletStart(S, 'capital');
  ARN.gauntletBack(S, 'capital', 5, 200, [0, 0, 0, 0, 0]);
  for (let w = 1; w <= 2; w++) ARN.gauntletResult(S, 'capital', ARN.gauntletWave(S, 'capital', 10, 2, w), true);
  const cash = ARN.gauntletCash(S, 'capital');
  assert.equal(cash.lostBet.hit, false); assert.equal(cash.lostBet.stake, 200);
  assert.equal(r.bets, 2);
});

test('the crowd answers the fight: roars for blows, kills and a turned fight, boos running, and pays for a show', async () => {
  const CR = await import('../js/rpg/crowd.js');
  const u = (uid, side, hp, maxHp = 100) => ({ uid, side, hp, maxHp, alive: hp > 0 });
  const C = CR.newCrowd(), units = [u('a', 'ally', 100), u('b', 'enemy', 100)];
  // a scratch: a little louder, no roar
  assert.equal(CR.crowdHear(C, { type: 'damage', uid: 'b', src: 'a', amount: 5 }, units), null);
  const ex0 = C.ex;
  // a heavy blow and a critical: a roar
  units[1].hp = 60;
  assert.equal(CR.crowdHear(C, { type: 'damage', uid: 'b', src: 'a', amount: 30 }, units).kind, 'roar');
  assert.equal(CR.crowdHear(C, { type: 'damage', uid: 'b', src: 'a', amount: 10, crit: true }, units).size, 2);
  assert.ok(C.ex > ex0);
  // the losing side behind: the crowd takes its part
  units[0].hp = 20;
  CR.crowdHear(C, { type: 'damage', uid: 'a', src: 'b', amount: 5 }, units);
  assert.equal(C.fav, 'ally');
  // the side that was losing lands a big one: a turned fight, the loudest roar
  const before = C.ex, turn = CR.crowdHear(C, { type: 'damage', uid: 'b', src: 'a', amount: 30 }, units);
  assert.equal(turn.size, 3); assert.ok(C.ex - before >= 15);
  // running from it, three misses in a row, a long heal: boos and groans
  assert.equal(CR.crowdHear(C, { type: 'flee', uid: 'b' }, units).kind, 'boo');
  CR.crowdHear(C, { type: 'miss', uid: 'b', src: 'a' }, units); CR.crowdHear(C, { type: 'miss', uid: 'b', src: 'a' }, units);
  assert.equal(CR.crowdHear(C, { type: 'miss', uid: 'b', src: 'a' }, units).kind, 'groan');
  assert.equal(CR.crowdHear(C, { type: 'heal', uid: 'a', amount: 40 }, units).kind, 'boo');
  // a fight that drags lets it sink
  const ex1 = C.ex;
  for (let i = 0; i < 10; i++) CR.crowdHear(C, { type: 'act' }, units);
  assert.ok(C.ex < ex1);
  // the purse: a roused crowd throws coins for a win, applauds a good loss; a dull fight gets nothing
  assert.deepEqual(CR.crowdPurse(CR.newCrowd(), 400, true), { coin: 0, fame: 0, text: '' });
  const hot = { ...CR.newCrowd(), ex: 90, peak: 95 };
  const p = CR.crowdPurse(hot, 400, true);
  assert.ok(p.coin > 0 && p.coin <= 200 && p.fame === 3 && /on its feet/.test(p.text));
  assert.equal(CR.crowdPurse(hot, 400, false).fame, 1);
  assert.equal(CR.moodOf(85), 'on its feet');
});

test('an arena fight carries its crowd; the stands are the arena-goers near the sand, and a show pays at the end', () => {
  const g = makeGame(), S = g.S;
  S.npcs.cg = { id: 'cg', name: 'Lists-goer', sched: 'arena', alive: true };
  g.entities.list.push({ kind: 'npc', npcId: 'cg', body: { pos: { x: 605, y: 45, z: 700 } }, model: {} }, { kind: 'npc', npcId: 'cg', body: { pos: { x: 900, y: 45, z: 700 } }, model: {} });
  assert.equal(g.crowdNear({ x: 600, z: 700 }).length, 1, 'only those in the stands round the sand');
  let started = null;
  g.startBattle = (o) => { started = o; };
  ARN.rec(S, 'capital').fame = 0;
  const o = { title: 'A bout', foes: [ARN.gladiator('capital', 'x', 5)], prize: 400, solo: true };
  g.arenaFight('capital', o, () => {});
  assert.ok(started.meta.crowd && started.meta.arena === 'capital');
  // the fight was a show: coins and fame when it ends in a win
  Object.assign(started.meta.crowd, { ex: 90, peak: 95 });
  const coin = S.coin;
  started.onEnd({ state: 'victory' });
  assert.ok(S.coin > coin);
  assert.equal(ARN.rec(S, 'capital').fame, 3);
  assert.ok(S.journal.some((j) => /coins rain onto the sand/.test(j.text)));
});

test('the Proving Ground grows stronger by the day, with the story and with you; the other arenas keep their bands', () => {
  const g = makeGame(), S = g.S, t0 = S.t;
  // the first day, a level 1 fighter: as it was built
  let G = ARN.growth(S, 'erantel');
  assert.deepEqual([G.add, G.floor, G.top, G.champ], [0, 1, 18, 18]);
  assert.deepEqual(ARN.champion(S, 'erantel').foes[0].equip, ARN.ARENAS.erantel.champion.equip, 'Hilde as she was');
  assert.ok(ARN.offers(S, 'erantel', 40, 1).every((o) => o.lvl <= 19));
  // by the day: a level every six days, the weakest fights climbing a third as fast
  S.t = t0 + 60 * DAY;
  G = ARN.growth(S, 'erantel');
  assert.deepEqual([G.days, G.floor, G.top, G.champ], [10, 4, 28, 28]);
  const late = ARN.offers(S, 'erantel', 40, 1);
  assert.ok(late.some((o) => o.lvl > 19) && late.every((o) => o.lvl <= 29), late.map((o) => o.lvl).join(' '));
  assert.equal(ARN.offers(S, 'erantel', 1, 1).find((o) => o.key === 'bout1').lvl, 4, 'an even bout is no longer level 1');
  const hilde = ARN.champion(S, 'erantel');
  assert.equal(hilde.foes[0].lvl, 28);
  assert.equal(hilde.foes[0].equip.main, 'flamberge+3', 'her gear worked up to her level');
  assert.ok(ARN.gauntletWave(S, 'erantel', 40, 1, 5).lvl > 18 + 2);
  assert.ok(ARN.cupField(S, 'erantel', 40).every((f) => f.lvl <= 30) && ARN.cupField(S, 'erantel', 40).some((f) => f.lvl > 20));
  assert.ok(ARN.wagerCard(S, 'erantel', 40).every((W) => [...W.a, ...W.b].every((f) => f.lvl >= 1)));
  // the days stop adding after a year or so
  S.t = t0 + 5000 * DAY;
  assert.equal(ARN.growth(S, 'erantel').days, ARN.GROW.dayCap);
  S.t = t0;
  // by the story: each turn of it adds, and says why; its beasts come only once it has happened
  const beastsAt = () => new Set(ARN.offers(S, 'erantel', 99, 3).find((o) => o.key === 'beasts').foes.map((f) => f.mid));
  const pens = () => { const all = new Set(); for (let k = 0; k < 12; k++) { S.t = t0 + k * DAY; for (const m of beastsAt()) all.add(m); } S.t = t0; return all; };
  for (let i = 1; i < 60; i++) { CH.gainXP(S.player, CH.xpToNext(CH.totalLevel(S.player))); CH.addClassLevel(S.player, 'fighter'); }
  assert.equal(CH.totalLevel(S.player), 60);
  assert.ok(![...pens()].some((m) => MONSTERS[m].tags?.includes('undead') && m !== 'wraith'), 'no undead from the Tomb before the city is his');
  S.arcsDone.dance_of_death = S.t; S.arcsDone.massacre = S.t; S.flags['erantel.sorcerer'] = 1;
  G = ARN.growth(S, 'erantel');
  assert.equal(G.story, 2 + 4 + 4);
  assert.equal(G.why.length, 3);
  assert.ok(G.why.some((w) => /Sorcerer King/.test(w)) && G.why.some((w) => /Katze/.test(w)));
  const undead = pens();
  assert.ok([...undead].some((m) => ['death_knight', 'soul_eater', 'skeletal_dragon'].includes(m)), [...undead].join(' '));
  // by you: a level 60 fighter finds fighters a little better than them, and a champion to match
  assert.equal(G.top, 62); assert.equal(G.champ, 62);
  assert.equal(ARN.offers(S, 'erantel', 60, 1, 60).find((o) => o.key === 'duel').lvl, 61);
  for (const o of ARN.offers(S, 'erantel', 60, 3, 60)) assert.ok(ARN.foeUnits(o.foes).every((u) => u.hp > 0), `${o.key} can be fought`);
  assert.ok(ARN.foeUnits(ARN.champion(S, 'erantel').foes)[0].lvl >= 62);
  // beating the champion: she trains harder
  const before = ARN.growth(S, 'erantel').add;
  ARN.rec(S, 'erantel').champ = 2;
  assert.equal(ARN.growth(S, 'erantel').add, before + 2 * ARN.GROW.champWins);
  // the Royal Lists and the Imperial Arena are what they are
  S.t = t0 + 300 * DAY;
  for (const id of ['capital', 'arwintar']) {
    assert.deepEqual(ARN.bandOf(S, id), ARN.ARENAS[id].band);
    assert.equal(ARN.champion(S, id).lvl, ARN.ARENAS[id].champion.lvl);
  }
});

test('a beast hunt is your party\'s worth of beasts: many wolves, or a few dragons, never six of the great ones', () => {
  // the pens once filled with one beast more than there are of you whatever the beast, so six frost dragons and elder
  // liches stood against a party of five at its own level: a fight no party could win
  assert.equal(ARN.beastWorth('wolf'), 1);
  assert.ok(ARN.beastWorth('troll') > 1.8 && ARN.beastWorth('troll') < 2.4, ARN.beastWorth('troll'));
  assert.ok(ARN.beastWorth('frost_dragon') > 2.4 && ARN.beastWorth('frost_dragon') < 3, ARN.beastWorth('frost_dragon'));
  assert.ok(ARN.beastWorth('elder_lich') > ARN.beastWorth('troll') * 1.3, 'the great ones count half as much again');
  const late = { t: 268 * DAY + HOUR, arcsDone: { feo_berkana: 1, dance_of_death: 1 }, flags: { 'erantel.sorcerer': 1 }, arenas: {}, player: null };
  for (let k = 0; k < 10; k++) {
    late.t = (268 + k) * DAY + HOUR;
    for (const P of [1, 3, 6]) {
      const o = ARN.offers(late, 'erantel', 31, P, 31).find((x) => x.key === 'beasts');
      const worth = o.foes.reduce((s, f) => s + ARN.beastWorth(f.mid), 0);
      assert.ok(o.foes.length >= 1 && o.foes.length <= 6);
      assert.ok(worth <= Math.min(6, Math.max(2, P + 1)) + 0.4 || o.foes.length === 1, `${P}: ${o.title} is worth ${worth.toFixed(1)}`);
    }
  }
  // early on, the pens' small beasts: one more than there are of you, as ever
  const early = { t: 5 * DAY + HOUR, arcsDone: {}, flags: {}, arenas: {}, player: null };
  const o = ARN.offers(early, 'erantel', 3, 3, 3).find((x) => x.key === 'beasts');
  assert.equal(o.foes.length, 4, o.title);
  // and the gauntlet's beast waves the same
  const w = ARN.gauntletWave(late, 'erantel', 31, 6, 3);
  assert.ok(w.foes.reduce((s, f) => s + ARN.beastWorth(f.mid), 0) <= 7.4, w.title);
});

test('a tournament every day; your party goes in as fighters of their own, can meet, and any of them winning pays', () => {
  const S = state(40, 10000), A = ARN.ARENAS.capital;
  ARN.rec(S, 'capital').fame = 200;
  assert.match(ARN.cupEnter(S, 'capital', 15, null, []), /at least one/);
  assert.match(ARN.cupEnter(S, 'capital', 15, 'Mira', [{ char: 'brain', name: 'Brain' }, { char: 'hamsuke', name: 'Hamsuke' }]), /No more than 2/, 'two of yours at most');
  assert.equal(S.coin, 10000, 'and nothing paid for it');
  assert.equal(ARN.cupEnter(S, 'capital', 15, 'Mira', [{ char: 'brain', name: 'Brain' }]), null);
  assert.equal(S.coin, 10000 - 2 * A.cup.fee, 'a fee each');
  const c = ARN.cupState(S, 'capital');
  assert.equal(c.slots.length, 8);
  assert.equal(c.slots.filter(ARN.cupOwn).length, 2);
  assert.equal(c.slots.filter((x) => x.you).length, 1);
  assert.ok(ARN.cupMatches(S, 'capital').every((m) => !ARN.cupOwn(m.a) && !ARN.cupOwn(m.b)), 'no house odds on your own matches');
  // every match of yours in a round is decided before the rest of it is fought out; yours win against the house's,
  // and where two of yours meet, the first
  const first = ARN.cupMine(S, 'capital');
  assert.ok(first.length >= 1);
  let r = ARN.cupFought(S, 'capital', first[0].key, first[0].mine === 'b' ? 'b' : 'a', { rounds: 2 });
  if (first.length > 1) assert.ok(!r.roundDone && c.round === 0, 'the round waits for the rest of yours');
  assert.match(r.lines[0], /^The quarter-final: /);
  let met = first.some((m) => m.mine === 'both');
  for (let guard = 0; guard < 12 && c.champion == null; guard++) {
    const m = ARN.cupNext(S, 'capital');
    met ||= m.mine === 'both';
    r = ARN.cupFought(S, 'capital', m.key, m.mine === 'b' ? 'b' : 'a', { rounds: 3 });
  }
  assert.ok(met, 'two of yours who always win meet each other by the final');
  assert.ok(ARN.cupOwn(c.slots[c.champion]));
  assert.equal(r.won.coin, A.cup.prize);
  assert.deepEqual(r.won.items, A.cup.items, 'the trophy the first time');
  // the next day, only your companions go in: one of them wins it, and the purse is yours; the trophy is not given twice
  S.t += DAY;
  assert.equal(ARN.cupEnter(S, 'capital', 15, null, [{ char: 'brain', name: 'Brain' }, { char: 'hamsuke', name: 'Hamsuke' }]), null);
  const c2 = ARN.cupState(S, 'capital');
  assert.ok(!c2.slots.some((x) => x.you) && c2.slots.filter(ARN.cupOwn).length === 2);
  for (let guard = 0; guard < 12 && c2.champion == null; guard++) { const m = ARN.cupNext(S, 'capital'); r = ARN.cupFought(S, 'capital', m.key, m.mine === 'b' ? 'b' : 'a'); }
  assert.ok(['brain', 'hamsuke'].includes(r.won.by));
  assert.match(r.lines.at(-1), /(Brain|Hamsuke) won the King's Tournament for you!/);
  assert.equal(r.won.coin, A.cup.prize);
  assert.deepEqual(r.won.items, []);
  assert.equal(ARN.rec(S, 'capital').cups, 2);
  // all of yours beaten: up into the stands
  S.t += DAY;
  ARN.cupEnter(S, 'capital', 15, 'Mira', [{ char: 'brain', name: 'Brain' }]);
  const c3 = ARN.cupState(S, 'capital');
  for (let guard = 0; guard < 4 && !c3.out; guard++) { const m = ARN.cupNext(S, 'capital'); r = ARN.cupFought(S, 'capital', m.key, m.mine === 'both' ? 'a' : m.mine === 'a' ? 'b' : 'a'); }
  assert.ok(c3.out && ARN.cupNext(S, 'capital') === null);
  assert.ok(c3.watching || c3.champion != null);
});

test('the draw you choose: eight or sixteen, up to two of yours, and a first round before the quarter-finals in sixteen', () => {
  const S = state(41, 10000);
  ARN.rec(S, 'erantel').fame = 50;
  const others = ['a', 'b', 'c', 'd'].map((k) => ({ char: k, name: `Comp ${k}` }));
  assert.deepEqual(ARN.CUP_SIZES, [8, 16]);
  assert.equal(ARN.CUP_MINE, 2);
  assert.match(ARN.cupEnter(S, 'erantel', 10, 'Mira', others.slice(0, 2), 16), /No more than 2/, 'three of yours is too many');
  assert.match(ARN.cupEnter(S, 'erantel', 10, 'Mira', others.slice(0, 1), 12), /eight or sixteen/);
  assert.equal(S.coin, 10000, 'nothing paid');
  const S8 = state(41, 10000);
  ARN.rec(S8, 'erantel').fame = 50;
  assert.equal(ARN.cupEnter(S8, 'erantel', 10, 'Mira', others.slice(0, 1)), null);
  assert.equal(ARN.cupState(S8, 'erantel').slots.length, 8, 'eight unless you say');
  assert.equal(ARN.cupEnter(S, 'erantel', 10, 'Mira', others.slice(0, 1), 16), null);
  const c = ARN.cupState(S, 'erantel');
  assert.equal(c.slots.filter(ARN.cupOwn).length, 2);
  assert.equal(c.slots.length, 16);
  assert.deepEqual(ARN.cupRounds(c), ['the first round', 'the quarter-final', 'the semi-final', 'the final']);
  assert.equal(ARN.cupNext(S, 'erantel').name, 'the first round');
  const seen = new Set();
  for (let guard = 0; guard < 20 && c.champion == null; guard++) { const m = ARN.cupNext(S, 'erantel'); seen.add(m.name); ARN.cupFought(S, 'erantel', m.key, m.mine === 'b' ? 'b' : 'a'); }
  assert.deepEqual([...seen], ARN.cupRounds(c), 'four rounds');
  assert.ok(ARN.cupOwn(c.slots[c.champion]));
});

test('in the game: a companion fights their own tournament match alone, played by you; watched or unseen it is decided too', () => {
  const g = makeGame(), S = g.S;
  const comp = CH.newCharacter({ id: 'brainx', name: 'Brain', race: 'human', sex: 'm', cls: 'warrior' });
  levelTo(comp, 8);
  S.companions.brainx = comp; S.party.push('brainx');
  ARN.rec(S, 'erantel').fame = 50;
  S.coin = 5000;
  assert.equal(g.arenaCup('erantel', 0, false, { who: ['player', 'brainx'] }), null);
  assert.equal(S.coin, 5000 - 2 * ARN.ARENAS.erantel.cup.fee);
  assert.ok(S.journal.some((j) => /your own name and Brain's/.test(j.text)));
  const c = ARN.cupState(S, 'erantel'), m = ARN.cupMine(S, 'erantel').find((x) => x.a.char === 'brainx' || x.b.char === 'brainx');
  // fought: Brain alone on the sand, played by you; the stretcher carries him, not you, and you stay at the arena
  let started = null;
  g.startBattle = (o) => { started = o; return {}; };
  assert.equal(g.arenaCup('erantel', 0, false, { key: m.key, as: 'brainx' }), null);
  assert.equal(started.as, 'brainx');
  assert.ok(started.solo && started.meta.cup && started.meta.as === 'brainx');
  assert.equal(started.enemies.length, 1);
  assert.deepEqual(g.soloChars(started.meta), [comp], 'what the fight teaches is his');
  started.onEnd({ state: 'victory' });
  assert.ok(c.decided[m.key]?.own, 'his match is decided');
  // the other of yours: fought out unseen
  const m2 = ARN.cupMine(S, 'erantel')[0];
  if (m2) { assert.equal(g.arenaCup('erantel', 0, false, { key: m2.key, how: 'result' }), null); assert.ok(c.decided[`0:${m2.k}`] || c.round > 0); }
  // one of yours who is not with you (waiting at home, or at the guild or the lair) fights on their own: you can watch it
  // or have it fought, not play them
  const S2 = makeGame();
  const comp2 = CH.newCharacter({ id: 'clemx', name: 'Clem', race: 'human', sex: 'f', cls: 'thief' });
  S2.S.companions.clemx = comp2; S2.S.party.push('clemx');
  ARN.rec(S2.S, 'erantel').fame = 50;
  S2.arenaCup('erantel', 0, false, { who: ['clemx'] });
  comp2.waitAt = { place: 'home' };
  assert.match(S2.arenaCup('erantel', 0, false, {}), /Clem is not in your party here/);
  const m3 = ARN.cupMine(S2.S, 'erantel')[0];
  assert.equal(S2.arenaCup('erantel', 0, false, { key: m3.key, how: 'result' }), null);
  assert.ok(ARN.cupState(S2.S, 'erantel').decided[m3.key], 'fought, unseen');
  // and one no longer yours to send (dead) does not come out: the match goes to the other
  const S3 = makeGame();
  const comp3 = CH.newCharacter({ id: 'clemy', name: 'Clem', race: 'human', sex: 'f', cls: 'thief' });
  S3.S.companions.clemy = comp3; S3.S.party.push('clemy');
  ARN.rec(S3.S, 'erantel').fame = 50;
  S3.arenaCup('erantel', 0, false, { who: ['clemy'] });
  S3.S.npcs.clemy = { alive: false };
  assert.equal(S3.arenaCup('erantel', 0, false, {}), null);
  assert.ok(S3.S.journal.some((j) => /Clem is not here to fight/.test(j.text)));
  assert.ok(ARN.cupState(S3.S, 'erantel').out);
});

test('in the game: up to two go in from your party, guild and lair, in the draw you choose', () => {
  const g = makeGame(), S = g.S;
  ARN.rec(S, 'erantel').fame = 50;
  S.coin = 5000;
  const mk = (id, nm) => { const c = CH.newCharacter({ id, name: nm, race: 'human', sex: 'm', cls: 'fighter' }); levelTo(c, 6); S.companions[id] = c; return c; };
  mk('p1', 'Pell'); S.party.push('p1');
  mk('g1', 'Gorm'); S.made = { ...(S.made || {}), g1: {} }; // made at the guild, not in the party
  mk('g2', 'Grell'); S.made.g2 = {};
  mk('g3', 'Gwen'); S.made.g3 = {};
  assert.match(g.arenaCup('erantel', 0, false, { who: ['player', 'p1', 'g1'], size: 16 }), /No more than 2/);
  assert.equal(g.arenaCup('erantel', 0, false, { who: ['p1', 'g1'], size: 16 }), null);
  const c = ARN.cupState(S, 'erantel');
  assert.equal(c.size, 16);
  assert.deepEqual(c.slots.filter(ARN.cupOwn).map((x) => x.char).sort(), ['g1', 'p1']);
  // Gorm is at the guild: his match is watched or fought unseen, not played
  const m = ARN.cupMine(S, 'erantel').find((x) => [x.a.char, x.b.char].includes('g1') && x.mine !== 'both');
  if (m) {
    assert.match(g.arenaCup('erantel', 0, false, { key: m.key, as: 'g1' }), /not in your party here/);
    assert.equal(g.arenaCup('erantel', 0, false, { key: m.key, how: 'result' }), null);
    assert.ok(c.decided[m.key]);
  }
});

test('the real fight: a companion alone on the sand is the only one of yours in it', () => {
  const g = makeGame(), S = g.S;
  const comp = CH.newCharacter({ id: 'zenx', name: 'Zen', race: 'human', sex: 'm', cls: 'monk' });
  levelTo(comp, 5);
  S.companions.zenx = comp; S.party.push('zenx');
  const b = g.startBattle({ enemies: ARN.foeUnits([ARN.gladiator('erantel', 'zz', 4)]), title: 'A match', solo: true, as: 'zenx', canFlee: false, meta: { arena: 'erantel', solo: true, as: 'zenx', cup: true } });
  assert.ok(b && b.units, 'the fight starts');
  const mine = b.units.filter((u) => u.side === 'ally');
  assert.deepEqual(mine.map((u) => u.uid), ['zenx']);
  assert.ok(mine[0].controlled, 'you play him');
});

test('the champion fights every day and comes back stronger from every bout: levels, gear, martial arts, drills', () => {
  const S = state(30);
  assert.deepEqual([...ARN.champSteps('capital', 6)].sort(), [...ARN.CHAMP_STEPS].sort(), 'each block of six: two levels, two of gear, an art and drills');
  for (const id of ARN.ARENA_IDS) {
    ARN.rec(S, id).fame = 500;
    const o0 = ARN.champion(S, id), u0 = ARN.foeUnits(o0.foes)[0];
    assert.ok(!o0.done);
    assert.equal(ARN.championTried(S, id, false), null);
    assert.ok(ARN.champion(S, id).done, 'once a day');
    assert.ok(ARN.champGrew(S, id), 'the bout made something of them, lost or not');
    S.t += DAY;
    assert.ok(!ARN.champion(S, id).done, 'and again the next day');
    for (let k = 1; k < 18; k++) { ARN.championTried(S, id, k % 4 === 0); S.t += DAY; }
    const o = ARN.champion(S, id), K = o.kit, u = ARN.foeUnits(o.foes)[0];
    assert.equal(o.bouts, 18);
    assert.equal(K.steps.length, 18);
    const kinds = new Set(K.steps.map((x) => x.kind));
    for (const k of ['level', 'gear', 'skill']) assert.ok(kinds.has(k), `${id}: ${k}`);
    assert.ok(o.lvl > o0.lvl && o.lvl - o0.lvl < 18, `${id}: stronger, and not only by levels (${o0.lvl} to ${o.lvl})`);
    assert.ok(K.learned.length >= 2 && K.learned.every((a) => u.abilities.includes(a) || u.passives.includes(a)), `${id}: fights with what it took up`);
    assert.ok(u.maxHp > u0.maxHp, `${id}: hit points`);
    if (A_isBeast(id)) {
      assert.ok(u.s.def > u0.s.def || u.s.dmg[1] > u0.s.dmg[1] || u.s.mdef > u0.s.mdef, 'the house did its work on the beast');
    } else {
      const was = o0.foes[0].equip, now = K.equip;
      for (const it of Object.values(now)) assert.ok(ITEMS[it], `${id}: ${it}`);
      assert.ok(Object.keys(now).length > Object.keys(was).length || Object.entries(now).some(([sl, it]) => it !== was[sl]), `${id}: better gear`);
      const f0 = ARN.fighterChar(o0.foes[0]), f1 = ARN.fighterChar(o.foes[0]);
      assert.ok(CH.ATTRS.some((a) => f1.attrs[a] > f0.attrs[a]) || !Object.keys(K.train).length, `${id}: drilled`);
    }
    // a rematch pays more as the champion grows
    assert.ok(o.prize >= Math.round(ARN.ARENAS[id].championPrize.coin / 5), id);
  }
});
const A_isBeast = (id) => ARN.ARENAS[id].champion.kind === 'beast';

// #417 "There's a visual bug that shows my team while I'm spectating two teams fight in arena."
test('your team is out of the picture while you watch a bout, and back when it ends', () => {
  const at = (x, y, z) => ({ x, y, z, set(a, b, c) { Object.assign(this, { x: a, y: b, z: c }); } });
  const A = world.plan.meta.arena, F = A.fight, run = (id, o = {}) => {
    const g = makeGame(), stood = { x: F.x + 0.5, y: F.y, z: F.z + 8.5 };
    Object.assign(g.player.body.pos, stood);
    g.player.model = { visible: true, position: at(stood.x, stood.y, stood.z), rotation: { y: 0 } };
    const put = (kind, x, z, more = {}, y = F.y) => { const e = { kind, model: { visible: true, position: at(x, y, z), rotation: { y: 0 } }, body: { pos: { x, y, z } }, ...more }; g.entities.list.push(e); return e; };
    const team = ['frieren', 'rudeus', 'traptrick'].map((id, i) => { const e = put('comp', F.x + i, F.z + 9.5, { compId: id }); g.entities.comp.set(id, e); return e; });
    // (the regulars in the stands, who watch it with you)
    const fan = put('npc', F.x, F.z + 15.5, { npcId: 'fan' }, F.y + 6);
    let done = 0;
    g.spectateBout(id, [{ kind: 'beast', mid: 'ogre', name: 'A', lvl: 5 }], [{ kind: 'beast', mid: 'goblin', name: 'B', lvl: 5 }], { title: 'T', onDone: () => done++, ...o });
    assert.equal(g.mode, 'battle');
    g.keepWorldHidden();
    return { g, team, fan, stood, end: () => { g.endSpectate(g.battle); return done; } };
  };
  // from a seat of the arena you are in: your team is not drawn; you are, sitting in the stands
  const a = run('erantel');
  assert.deepEqual(a.team.map((e) => [e.model.visible, e.battleHidden]), [[false, true], [false, true], [false, true]]);
  assert.equal(a.fan.model.visible, true, 'the crowd stays');
  const me = a.g.player, sat = a.g.battle.meta.spectate.you;
  assert.equal(sat, 'sit');
  assert.equal(me.model.visible, true);
  assert.ok(me.body.pos.y > F.y + 1.5, 'up in the stands');
  for (const k of ['x', 'y', 'z']) assert.ok(Math.abs(me.model.position[k] - me.body.pos[k]) < 1e-6, `your figure is in the seat, not where you stood (${k})`);
  assert.equal(a.end(), 1);
  assert.ok(a.team.every((e) => e.model.visible && !e.battleHidden) && me.model.visible, 'everyone is back');
  for (const e of a.team) for (const k of ['x', 'y', 'z']) assert.ok(Math.abs(e.model.position[k] - e.body.pos[k]) < 1e-6, 'and drawn where they are');
  // a match of another arena, fought where you stand: neither you nor your team in the middle of it
  const b = run(null);
  assert.ok(b.team.every((e) => !e.model.visible));
  assert.equal(b.g.player.model.visible, false);
  b.end(); assert.ok(b.g.player.model.visible && b.team.every((e) => e.model.visible));
  // your own Ranked bout: your four are on the sand already, so no second copy of any of them
  const c = run('erantel', { play: true });
  assert.ok(c.team.every((e) => !e.model.visible) && !c.g.player.model.visible);
});
