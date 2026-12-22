// Commissions between players in a co-op world (game/coophire.js): the terms, the contract the host keeps, its pay
// for each battle or day, and what goes back to the hirer when it ends early. The host's side is run with the
// messages between games stood in for.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newCharacter } from '../js/rpg/character.js';
import { startingKit } from '../js/data/kits.js';
import { DAY, HOUR } from '../js/sim/time.js';
import { fmtCoins } from '../js/core/math.js';

const H = await import('../js/game/coophire.js');
const { CoopAway } = await import('../js/game/coopaway.js');

const hero = (name) => newCharacter({ name, race: 'human', cls: 'fighter', equip: startingKit('human', 'fighter').equip, attrs: { str: 15, dex: 13, con: 14, int: 12, wis: 12, cha: 10 } });

// Alda hosts (her game is the one here); Ren is a member, here or away as each test sets.
function world({ renHere = false } = {}) {
  const S = { t: 3 * DAY + 9 * HOUR, coin: 1000, coop: { id: 'w' }, player: hero('Alda'), companions: {}, party: [], journal: [] };
  const handlers = new Map(), sent = [], lines = [];
  const C = {
    meKey: 'A', meName: 'Alda', host: true, guest: false, online: true, ready: true, ticks: [], menu: [],
    world: { members: [{ key: 'A', name: 'Alda' }, { key: 'R', name: 'Ren' }] },
    here: { R: renHere },
    on(k, f) { handlers.set(k, f); }, listen(k, f) { (this.ls ||= []).push([k, f]); }, emit(k, v) { for (const [kk, f] of this.ls || []) if (kk === k) f(v); },
    nameOf: (k) => ({ A: 'Alda', R: 'Ren' })[k] || k, hostKey: () => 'A',
    connOf(k) { return this.here[k] ? { ok: true, key: k } : null; },
    person(k) { return this.here[k] ? { key: k, name: this.nameOf(k) } : null; },
    send(to, m) { if (to === 'A') { handlers.get(m.k)?.('A', m); return true; } if (!this.here[to]) return false; sent.push([to, m]); return true; },
    syncSoon() {}, mapId: () => 'world', players: new Map(),
    party: { p: null, leader: false, inParty: () => false, room: () => 3, activeComps: () => [], add(k, n) { this.added = [k, n]; }, bring(k, n) { this.brought = [k, n]; this.add(k, n); }, asked: new Map() },
    deliver(from, m) { handlers.get(m.k)?.(from, m); },
  };
  const g = { S, journal: (t) => lines.push(t), ui: { toast: (t) => lines.push('toast: ' + t) }, sfx() {}, entities: {}, maxParty: () => 3, partyChars: () => [S.player], monsterAlly() { throw new Error('none'); } };
  C.away = new CoopAway(g, C);
  C.hire = new H.CoopHire(g, C);
  return { S, C, g, sent, lines };
}
const renAway = (S, terms = { per: 40, n: 3, unit: 'battle' }) => {
  const c = JSON.parse(JSON.stringify(hero('Ren'))); c.isPlayer = true;
  S.coopAway = { R: { name: 'Ren', act: 'hire', coin: 200, terms, forHire: false, kit: { chars: [c] } } };
};

test('terms: kept within bounds; the price is paid whole', () => {
  assert.deepEqual(H.cleanTerms({ per: 40.7, n: 3, unit: 'battle' }), { per: 40, n: 3, unit: 'battle' });
  assert.deepEqual(H.cleanTerms({ per: -5, n: 99, unit: 'day' }), { per: 1, n: H.MAX_N.day, unit: 'day' });
  assert.deepEqual(H.cleanTerms({ per: 1e9, n: 0, unit: 'x' }), { per: H.MAX_PER, n: 1, unit: 'battle' });
  assert.equal(H.cleanTerms(null), null);
  assert.equal(H.priceOf({ per: 40, n: 3 }), 120);
  assert.equal(H.termsText({ per: 40, n: 3, unit: 'battle' }), `3 battles at ${fmtCoins(40)} each (${fmtCoins(120)})`);
  assert.equal(H.termsText({ per: 100, n: 1, unit: 'day' }), `1 day at ${fmtCoins(100)} each (${fmtCoins(100)})`);
});

test('a contract: each battle paid once, the last one ends it; ended early, the rest is owed back', () => {
  let j = H.openJob('x', { per: 40, n: 3, unit: 'battle', by: 'A', to: 'R' }, 100);
  assert.equal(j.held, 120);
  let r = H.payOne(j, 'b1'); j = r.job;
  assert.equal(r.coin, 40); assert.equal(j.done, 1); assert.equal(j.held, 80); assert.equal(j.unpaid, 40);
  r = H.payOne(j, 'b1');
  assert.equal(r.coin, 0, 'the same fight counts once'); assert.equal(r.job, j);
  j = H.payOne(j, 'b2').job;
  const early = H.endJob(j, 'quit');
  assert.equal(early.state, 'over'); assert.equal(early.owe, 40); assert.equal(early.held, 0);
  assert.equal(H.endJob(early, 'left'), early, 'ending what is over does nothing');
  j = H.payOne(j, 'b3').job;
  assert.equal(j.state, 'over'); assert.equal(j.why, 'done'); assert.equal(j.owe, 0); assert.equal(j.unpaid, 120);
  assert.equal(H.payOne(j, 'b4').coin, 0, 'nothing after it is over');
  // by the day: paid at each day's turn, no more than the days hired
  const d = H.openJob('d', { per: 100, n: 2, unit: 'day', by: 'A', to: 'R' }, 0);
  assert.equal(d.nextPay, DAY);
  assert.ok(d.until > 2 * DAY && d.until < 3 * DAY);
});

test('hiring a character whose player is away: paid up front, it fights for you, the rest comes back when you let it go', () => {
  const { S, C, lines } = world();
  renAway(S);
  const o = C.hire.offerOf('R');
  assert.ok(o && o.stand && !o.here, 'for hire while away');
  assert.equal(C.hire.problem('R'), null);
  assert.equal(C.hire.hire('R'), null);
  assert.equal(S.coin, 880, 'the whole price paid');
  const j = C.hire.standIns()[0];
  assert.ok(j && j.stand && j.by === 'A' && j.to === 'R' && j.held === 120);
  assert.ok(lines.some((l) => /You hire Ren/.test(l)));
  assert.ok(C.hire.busy('R'));
  assert.equal(C.hire.placesTaken(), 1);
  assert.match(C.away.problem('R') || '', /hired|not here/, 'not to be attacked while hired');
  // its units come into your fights, made afresh, owned by nobody's game but on Auto
  const us = C.hire.standUnits({ sun: true });
  assert.equal(us.length, 1);
  assert.equal(us[0].standIn, j.id); assert.equal(us[0].controlled, false); assert.equal(us[0].owner, undefined);
  // a won fight: its pay and half the lessons go into Ren's entry, for Ren's return
  const battle = { state: 'victory', seed: 7, units: [{ ...us[0], alive: true }, { side: 'enemy', mid: 'bandit', lvl: 3, alive: false }], meta: {} };
  C.hire.ended(battle);
  const e = S.coopAway.R, j2 = S.coopJobs[j.id];
  assert.equal(j2.done, 1); assert.equal(j2.held, 80);
  assert.equal(e.got.coin, 40);
  assert.ok(e.got.xp.player > 0, 'it learns from the fight');
  assert.ok(e.log.some((l) => l.includes(`fought for Alda (1 of 3): ${fmtCoins(40)}`)), e.log.join('|'));
  assert.equal(e.hrs.hired, 1);
  // let it go: the rest back to you
  C.hire.letGo(j.id);
  C.hire.flush();
  assert.equal(S.coopJobs[j.id].state, 'over');
  assert.equal(S.coin, 960, 'the 80c not earned come back');
  assert.ok(lines.some((l) => l.includes(`gives you back ${fmtCoins(80)}`)), lines.join('|'));
  assert.ok(S.coopAway.R.log.some((l) => /job for Alda is over/.test(l)));
  assert.equal(C.hire.placesTaken(), 0);
});

test('a stand-in that falls ends its job; its player coming back ends it too', () => {
  const { S, C } = world();
  renAway(S);
  C.hire.hire('R');
  const j = C.hire.standIns()[0], u = C.hire.standUnits({})[0];
  C.hire.ended({ state: 'defeat', seed: 1, units: [{ ...u, alive: false }], meta: {} });
  C.hire.flush();
  assert.equal(S.coopJobs[j.id].state, 'over'); assert.equal(S.coopJobs[j.id].why, 'fell');
  assert.equal(S.coin, 1000 - 40, 'the one battle fought is theirs; the rest comes back');
  // hired again, then Ren comes back into the world
  C.hire.hire('R');
  const j2 = C.hire.standIns()[0];
  C.here.R = true;
  C.hire.flush();
  assert.equal(S.coopJobs[j2.id].state, 'over'); assert.equal(S.coopJobs[j2.id].why, 'back');
  assert.equal(S.coin, 960, 'all of it back: none was earned');
});

test('hiring a player who is here: asked, then paid; each fight together paid once; leaving the world ends it', () => {
  const { S, C, sent, lines } = world({ renHere: true });
  renAway(S, { per: 50, n: 2, unit: 'battle' });
  S.coopAway.R.act = 'train'; S.coopAway.R.forHire = true;
  const o = C.hire.offerOf('R');
  assert.ok(o.here && !o.stand);
  assert.equal(C.hire.hire('R'), null);
  assert.equal(sent.at(-1)[1].k, 'h.ask', 'they are asked first');
  assert.equal(S.coin, 1000, 'nothing paid before they say yes');
  C.deliver('R', { k: 'h.yes', terms: { per: 50, n: 2, unit: 'battle' }, comps: 0 });
  assert.equal(S.coin, 900);
  const j = Object.values(S.coopJobs)[0];
  assert.ok(j && !j.stand && j.to === 'R');
  assert.deepEqual(C.party.added, ['R', 0], 'they join your party');
  assert.ok(sent.some(([to, m]) => to === 'R' && m.k === 'h.opened'), 'they are told');
  // the fight together, reported by them (twice: counted once)
  C.deliver('R', { k: 'h.fought', id: j.id, bid: 'A:1' });
  C.deliver('R', { k: 'h.fought', id: j.id, bid: 'A:1' });
  C.deliver('A', { k: 'h.fought', id: j.id, bid: 'A:2' }); // (not theirs to report)
  C.hire.flush();
  assert.equal(S.coopJobs[j.id].done, 1);
  const paid = sent.filter(([to, m]) => to === 'R' && m.k === 'h.paid');
  assert.equal(paid.length, 1); assert.equal(paid[0][1].coin, 50);
  // they leave the world: over, the rest back to Alda
  C.here.R = false;
  C.emit('left', 'R');
  C.hire.flush();
  assert.equal(S.coopJobs[j.id].why, 'left');
  assert.equal(S.coin, 950);
  assert.ok(lines.some((l) => l.includes(`gives you back ${fmtCoins(50)}`)), lines.join('|'));
});

test('the Guild turns down what cannot be: not for hire, terms changed, already working; the money comes back', () => {
  const { S, C, lines } = world();
  renAway(S);
  S.coopAway.R.act = 'board';
  assert.equal(C.hire.offerOf('R'), null);
  assert.match(C.hire.problem('R'), /not for hire/);
  // the terms changed between the look and the pay: turned down, money back
  S.coopAway.R.act = 'hire';
  C.hire.opening.set('R', { t: Date.now(), terms: { per: 10, n: 1, unit: 'battle' }, paid: 10, stand: true, comps: 0 });
  S.coin -= 10;
  C.deliver('A', { k: 'h.open', to: 'R', terms: { per: 10, n: 1, unit: 'battle' }, stand: true });
  assert.equal(S.coin, 1000);
  assert.ok(lines.some((l) => /not for hire at those terms/.test(l)));
  assert.equal(Object.keys(S.coopJobs || {}).length, 0);
  // not enough coin
  S.coin = 50;
  assert.match(C.hire.problem('R'), /cannot pay/);
});

test('by the day: one day\'s pay at each day\'s turn; it runs out', () => {
  const { S, C } = world();
  renAway(S, { per: 100, n: 2, unit: 'day' });
  C.hire.hire('R');
  const j = C.hire.standIns()[0];
  assert.equal(S.coin, 800);
  S.t += 12 * HOUR; C.hire.hourly();
  assert.equal(S.coopJobs[j.id].done, 0);
  S.t += 12 * HOUR; C.hire.hourly();
  assert.equal(S.coopJobs[j.id].done, 1);
  assert.equal(S.coopAway.R.got.coin, 100);
  S.t += DAY; C.hire.hourly();
  assert.equal(S.coopJobs[j.id].state, 'over'); assert.equal(S.coopJobs[j.id].why, 'done');
  assert.equal(S.coopAway.R.got.coin, 200);
  C.hire.flush();
  assert.equal(S.coin, 800, 'all earned: nothing back');
});

test('a member of a party hires too; a player they hire joins the party through its leader', () => {
  const { S, C, sent } = world({ renHere: true });
  renAway(S, { per: 50, n: 2, unit: 'battle' });
  S.coopAway.R.act = 'train'; S.coopAway.R.forHire = true;
  // Alda is a member of Bea's party, which has a place free
  C.party.p = { id: 'p1', leader: 'B', members: [{ key: 'B' }, { key: 'A' }] }; C.party.leader = false;
  assert.equal(C.hire.problem('R'), null, 'not only the leader');
  assert.equal(C.hire.hire('R'), null);
  assert.equal(sent.at(-1)[1].k, 'h.ask');
  assert.equal(sent.at(-1)[1].lead, 'B', 'they are told whose party they would join');
  C.deliver('R', { k: 'h.yes', terms: { per: 50, n: 2, unit: 'battle' }, comps: 0 });
  assert.deepEqual(C.party.brought, ['R', 0], 'brought in through the leader');
  // no free place in the party: refused before anything is paid
  C.party.room = () => 0;
  S.coopJobs = {};
  assert.match(C.hire.problem('R'), /no free place/);
});

test('the one asked by a member takes the word of that member\'s leader', () => {
  const { S, C } = world({ renHere: true });
  S.coopForHire = true; S.coopTerms = { per: 50, n: 2, unit: 'battle' };
  C.here.B = true;
  let answer = null;
  C.hire.g.ui.coopPrompt = (text, y, n, cb) => { answer = cb; };
  C.deliver('B', { k: 'h.ask', terms: { per: 50, n: 2, unit: 'battle' }, lead: 'K' });
  answer(true);
  assert.ok(C.party.asked.has('B') && C.party.asked.has('K'), 'the hirer and their party\'s leader');
});

test('a member\'s stand-ins come into the fights the others start, by the contracts their kit names', () => {
  const { S, C } = world();
  renAway(S);
  const j = H.openJob('B>R:1', { per: 40, n: 3, unit: 'battle', by: 'B', byName: 'Bea', to: 'R', toName: 'Ren', stand: true, comps: 0 }, S.t);
  S.coopJobs = { [j.id]: j };
  const us = C.hire.memberStands('B', [j.id], {});
  assert.equal(us.length, 1);
  assert.equal(us[0].standIn, j.id); assert.equal(us[0].owner, 'B', 'under the member who hired them'); assert.equal(us[0].controlled, false, 'on Auto');
  assert.deepEqual(C.hire.memberStands('X', [j.id], {}), [], 'not theirs: nobody');
  assert.deepEqual(C.hire.memberStands('B', ['B>R:other'], {}), [], 'a contract this game does not know: nobody');
  S.coopJobs[j.id] = H.endJob(j, 'let_go');
  assert.deepEqual(C.hire.memberStands('B', [j.id], {}), [], 'a contract that is over: nobody');
});
