// Players on the wanted posters in a co-op world (game/coopwanted.js): who goes on them and when they come down, the
// poster each game puts in the world for its own player, the hunt's trail, bringing a wanted player in (online or
// away) and who is paid, paying the fine at a guard post, and the law in fights with a wanted player. The messages
// between games are stood in for, as in tests/coopguild.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newCharacter } from '../js/rpg/character.js';
import { startingKit } from '../js/data/kits.js';
import { DAY, HOUR } from '../js/sim/time.js';
import { felonPayFor } from '../js/sim/contracts.js';

const W = await import('../js/game/coopwanted.js');
const { CoopAway, settleReturn, carried } = await import('../js/game/coopaway.js');
const { CoopPvp } = await import('../js/game/cooppvp.js');

const hero = (name) => newCharacter({ name, race: 'human', cls: 'fighter', equip: startingKit('human', 'fighter').equip, attrs: { str: 15, dex: 13, con: 14, int: 12, wis: 12, cha: 10 } });
const kitOf = (name) => { const c = JSON.parse(JSON.stringify(hero(name))); c.isPlayer = true; return { chars: [c] }; };

// Alda hosts unless told otherwise. Ren and Tam are members, here or away as each test sets.
function world({ here = {}, me = 'A', host = true, pos = { x: 0, y: 10, z: 0 } } = {}) {
  const S = { t: 3 * DAY + 9 * HOUR, coin: 1000, coop: { id: 'w' }, player: hero({ A: 'Alda', R: 'Ren', T: 'Tam' }[me]), companions: {}, party: [], flags: {}, bounty: {}, crimes: [], rank: 'none', rankPts: 0 };
  const handlers = new Map(), sent = [], lines = [], crimes = [];
  const C = {
    meKey: me, meName: { A: 'Alda', R: 'Ren', T: 'Tam' }[me], host, guest: !host, online: true, ready: true, ticks: [], menu: [],
    world: { members: [{ key: 'A', name: 'Alda' }, { key: 'R', name: 'Ren' }, { key: 'T', name: 'Tam' }] },
    here: { A: true, [me]: true, ...here }, avs: {},
    on(k, f) { handlers.set(k, f); }, listen() {},
    nameOf: (k) => ({ A: 'Alda', R: 'Ren', T: 'Tam' })[k] || k, hostKey: () => 'A',
    connOf(k) { return this.here[k] ? { ok: true, key: k } : null; },
    person(k) { return this.here[k] ? { key: k, name: this.nameOf(k), av: this.avs[k] } : null; },
    send(to, m) { if (to === this.meKey) { handlers.get(m.k)?.(this.hostKey(), m); return true; } if (!this.here[to]) return false; sent.push([to, m]); return true; },
    syncSoon() {}, mapId: () => 'world', players: new Map(),
    party: { p: null, leader: false, inParty: () => false },
    deliver(from, m) { handlers.get(m.k)?.(from, m); },
  };
  const g = {
    S, mode: 'explore', player: { body: { pos } }, journal: (t) => lines.push(t), sfx() {}, entities: {}, partyChars: () => [S.player],
    ui: { toast: (t) => lines.push('toast: ' + t) },
    placeLabel: (p) => ({ erantel: 'E-Rantel', carne: 'Carne Village' })[p] || p,
    crime: (kind, place, v, desc) => crimes.push({ kind, place, desc }), placeAt: () => null,
  };
  C.away = new CoopAway(g, C);
  C.wanted = new W.CoopWanted(g, C);
  C.pvp = new CoopPvp(g, C);
  return { S, C, g, sent, lines, crimes };
}
const tick = (C) => { C.wanted.checkAt = -Infinity; C.wanted.tick(); };
const murder = (S, place = 'erantel', t = S.t - HOUR, desc = 'killed a watchman') => { S.crimes.push({ t, kind: 'murder', place, desc, witnesses: 2 }); S.bounty[place] = (S.bounty[place] || 0) + 200; };
// Ren's poster as Ren's game put it in the world
const renPoster = (o = {}) => ({ name: 'Ren', lvl: 6, fine: 200, reward: W.rewardFor(6, 200), why: ['killed a watchman (E-Rantel)'], since: 2 * DAY, at: { m: 'world', x: 300, y: 10, z: 400, t: 3 * DAY }, ...o });

test('who is wanted: a murder people saw while that town holds its bounty, or karma sunk to Extremely Evil', () => {
  const S = { player: { karma: 0 }, crimes: [], bounty: {}, t: 10 * DAY };
  assert.equal(W.wantedOf(S, 5), null, 'nothing done');
  S.crimes.push({ t: DAY, kind: 'murder', place: 'carne', desc: 'killed a farmer', witnesses: 0 });
  assert.equal(W.wantedOf(S, 5), null, 'a murder nobody saw puts nobody on the posters');
  S.crimes.push({ t: 2 * DAY, kind: 'assault', place: 'erantel', desc: 'struck a guard', witnesses: 1 }); S.bounty.erantel = 40;
  assert.equal(W.wantedOf(S, 5), null, 'an assault is no poster');
  S.crimes.push({ t: 3 * DAY, kind: 'murder', place: 'erantel', desc: 'killed a watchman', witnesses: 2 }); S.bounty.erantel += 200;
  let w = W.wantedOf(S, 5);
  assert.deepEqual(w.murders.map((m) => m.desc), ['killed a watchman']);
  assert.equal(w.karma, false);
  assert.equal(w.fine, 240, 'the fine is every bounty they owe');
  S.bounty.erantel = 0;
  assert.equal(W.wantedOf(S, 5), null, 'the town\'s bounty paid (or served in the cells): off the posters');
  // karma alone
  S.player.karma = -499; assert.equal(W.wantedOf(S, 5), null);
  S.player.karma = -500; w = W.wantedOf(S, 12);
  assert.equal(w.karma, true);
  assert.equal(w.fine, W.karmaFine(12));
  assert.equal(W.karmaFine(12), felonPayFor(12).coin / 2);
  // brought in (or paid) at -520: karma alone puts them back only another 100 lower; a new murder seen does it at once
  S.player.karma = -520; S.coopCleared = { t: 4 * DAY, karma: -520 };
  assert.equal(W.wantedOf(S, 12), null);
  S.player.karma = -600; assert.equal(W.wantedOf(S, 12), null);
  S.player.karma = -620; assert.equal(W.wantedOf(S, 12).karma, true);
  S.player.karma = -530; S.crimes.push({ t: 5 * DAY, kind: 'murder', place: 'carne', desc: 'killed Tam', witnesses: 1 }); S.bounty.carne = 200;
  w = W.wantedOf(S, 12);
  assert.deepEqual(w.murders.map((m) => m.desc), ['killed Tam'], 'murders from before the poster came down are settled');
  assert.equal(w.karma, false);
});

test('the price: what the town pays for a felon of their level, never less than they owe', () => {
  assert.deepEqual(felonPayFor(1), { coin: 160, pts: 6 });
  assert.deepEqual(felonPayFor(12), { coin: 1100, pts: 20 });
  assert.deepEqual(felonPayFor(50), { coin: 75000, pts: 400 });
  assert.ok(felonPayFor(30).coin > felonPayFor(20).coin, 'it rises with level');
  assert.equal(W.rewardFor(3, 900).coin, 900);
  assert.equal(W.rewardFor(3, 100).coin, 160);
});

test('your own poster: put in the world once, with why and where you were last seen; a guard post takes it down', () => {
  const { S, C, lines } = world({ me: 'R', host: false, pos: { x: 120, y: 10, z: 340 } });
  tick(C);
  assert.equal(S.coopWanted?.R, undefined, 'not wanted: no poster');
  murder(S);
  tick(C);
  const p = S.coopWanted.R;
  assert.equal(p.name, 'Ren');
  assert.equal(p.fine, 200);
  assert.deepEqual(p.why, ['killed a watchman (E-Rantel)']);
  assert.deepEqual(p.reward, W.rewardFor(p.lvl, 200));
  assert.deepEqual([p.at.m, p.at.x, p.at.z], ['world', 120, 340]);
  assert.ok(lines.some((l) => /You are on the wanted posters now, for killed a watchman \(E-Rantel\)/.test(l)));
  const n = lines.length;
  tick(C); tick(C);
  assert.equal(lines.length, n, 'said once');
  assert.equal(S.coopWanted.R, p, 'unchanged, not written again');
  // at a guard post: without the coin, nothing; with it, every bounty paid and the posters down
  S.coin = 100;
  assert.equal(C.wanted.payFine(), null);
  S.coin = 1000; S.bounty.carne = 40;
  assert.equal(C.wanted.mine().fine, 240);
  assert.equal(C.wanted.payFine(), 240);
  assert.equal(S.coin, 760);
  assert.deepEqual(S.bounty, { erantel: 0, carne: 0 });
  assert.equal(S.coopWanted.R, undefined);
  assert.ok(lines.some((l) => /Paid the price on your head/.test(l)));
  assert.ok(lines.some((l) => /You are off the wanted posters/.test(l)));
});

test('the board: the posters up, but yours, and only of members not yet brought in', () => {
  const { S, C } = world({ here: { R: true } });
  S.coopWanted = { R: renPoster(), A: renPoster({ name: 'Alda' }), X: renPoster({ name: 'Gone' }) };
  assert.deepEqual(C.wanted.posters().map((x) => [x.key, x.online]), [['R', true]], 'not your own; not one removed from the world');
  S.coopCaught = { R: { by: 'T' } };
  assert.deepEqual(C.wanted.posters(), [], 'brought in: down');
});

test('the hunt is a trail: reach the marker and it moves to where they are now, until you catch up', () => {
  const pos = { x: 0, y: 10, z: 0 };
  const { S, C, lines } = world({ here: { R: true }, pos });
  S.coopWanted = { R: renPoster() };
  assert.match(C.wanted.take('A') || '', /of you|down/);
  assert.equal(C.wanted.take('R'), null);
  assert.match(C.wanted.take('R'), /already/);
  assert.deepEqual(S.coopHunts.R.mark, { m: 'world', x: 300, y: 10, z: 400 }, 'the marker: where they were last seen');
  assert.ok(lines.some((l) => /You took the poster for Ren/.test(l)));
  let t = C.wanted.targets();
  assert.deepEqual([t[0].title, t[0].x, t[0].z], ['Wanted: Ren', 300, 400], 'on the map, with the quests');
  // far from it: nothing moves
  C.avs.R = { m: 'world', x: 800, y: 12, z: 900, mode: 'explore' };
  tick(C);
  assert.equal(S.coopHunts.R.legs, 0);
  // at it: Ren has gone on; the trail leads to where Ren stands now
  pos.x = 305; pos.z = 398;
  tick(C);
  assert.deepEqual(S.coopHunts.R.mark, { m: 'world', x: 800, y: 12, z: 900 });
  assert.equal(S.coopHunts.R.legs, 1);
  assert.ok(lines.some((l) => /Ren is not here any more\. The trail leads on/.test(l)));
  // into a city: the marker is off this map, but the trail says where
  pos.x = 801; pos.z = 899; C.avs.R = { m: 'city:empire', x: 5, y: 1, z: 5, mode: 'explore' };
  tick(C);
  t = C.wanted.targets();
  assert.equal(t[0].x, null);
  assert.match(t[0].what, /last seen in empire/);
  // caught up: they stand at the marker
  S.coopHunts.R.mark = { m: 'world', x: 50, y: 10, z: 50 }; pos.x = 50; pos.z = 52; C.avs.R = { m: 'world', x: 51, y: 10, z: 51, mode: 'explore' };
  tick(C);
  assert.ok(lines.includes('toast: Ren is here.'));
  assert.equal(S.coopHunts.R.legs, 2, 'no new leg: they are here');
  // the poster comes down (they paid): the hunt ends
  delete S.coopWanted.R;
  tick(C);
  assert.equal(S.coopHunts.R, undefined);
  assert.ok(lines.some((l) => /The poster for Ren is down/.test(l)));
});

test('offline: the trail goes from where they were last online to where their character is; left with nothing to do, it lies low there', () => {
  const { S, C } = world();
  S.coopWanted = { R: renPoster() };
  S.coopAway = { R: { name: 'Ren', act: 'away', kit: kitOf('Ren'), coin: 500, home: { m: 'world', x: 10, y: 5, z: 20 } } };
  assert.deepEqual(C.away.placeOf('R', S.coopAway.R, 'world'), { m: 'world', x: 300, y: 10, z: 400, r: 0, s: 'idle' }, 'wanted and away: still in the world, where last seen');
  assert.equal(C.away.doing(S.coopAway.R, 'R'), 'lying low');
  assert.deepEqual(C.wanted.whereNow('R'), { m: 'world', x: 300, y: 10, z: 400 });
  // last seen where nobody can follow (their own land): it lies low where it last slept
  S.coopWanted.R.at = { m: 'estate:R', x: 1, y: 1, z: 1 };
  assert.deepEqual(C.away.placeOf('R', S.coopAway.R, 'world'), { m: 'world', x: 10, y: 5, z: 20, r: 0, s: 'idle' });
  // not wanted: away is away
  delete S.coopWanted.R;
  assert.equal(C.away.placeOf('R', S.coopAway.R, 'world'), null);
});

test('caught while away: the host takes the fine from what the character carries; the first hunter is paid, a second is too late; it is in the summary on return', () => {
  const { S, C, lines, sent } = world({ here: { T: true } });
  S.coopWanted = { R: renPoster() };
  S.coopAway = { R: { name: 'Ren', act: 'train', kit: kitOf('Ren'), coin: 150, home: null } };
  C.wanted.take('R');
  assert.equal(C.wanted.caught('T', 'in'), false, 'no poster held: nothing');
  assert.equal(C.wanted.caught('R', 'away'), true);
  // (the host is this game: it took it in at once)
  assert.deepEqual(S.coopCaught.R, { by: 'A', byName: 'Alda', t: S.t, how: 'away', took: 150 });
  assert.equal(S.coopAway.R.lost, 150, 'all it carried, short of the 200 fine');
  assert.match(S.coopAway.R.log.at(-1), /Alda caught you for the price on your head, and your fine was paid from your purse \(1g 5s\)/);
  assert.equal(S.coin, 1000 + W.rewardFor(6, 200).coin, 'the town pays the hunter');
  assert.equal(S.coopHunts.R, undefined);
  assert.ok(lines.some((l) => /You brought in Ren, wanted on the posters: the town pays you/.test(l)));
  // Tam brings Ren in too, a moment later: too late
  C.deliver('T', { k: 'n.caught', key: 'R', how: 'in' });
  assert.deepEqual(sent.at(-1), ['T', { k: 'n.late', key: 'R', name: 'Ren' }]);
  assert.equal(S.coopCaught.R.by, 'A');
  // a guest's word only counts from the host
  const before = S.coin;
  C.deliver('T', { k: 'n.paid', key: 'X', reward: { coin: 99999 } });
  assert.equal(S.coin, before);

  // Ren comes back: the summary has it; the fine was paid from the character already, the posters come down
  const r = world({ me: 'R', host: false });
  r.S.coin = 150; murder(r.S);
  r.S.coopAway = { R: S.coopAway.R }; r.S.coopCaught = { R: S.coopCaught.R }; r.S.coopWanted = { R: S.coopWanted.R };
  const back = settleReturn(r.S.coopAway.R);
  assert.equal(back.lost, 150);
  assert.ok(back.log.some((l) => /caught you for the price on your head/.test(l)));
  tick(r.C);
  assert.equal(r.S.coin, 150, 'not taken twice (the summary takes it)');
  assert.deepEqual(r.S.bounty, { erantel: 0 });
  assert.equal(r.S.coopCaught.R, undefined);
  assert.equal(r.S.coopWanted.R, undefined);
  assert.deepEqual(r.S.coopCleared, { t: r.S.t, karma: r.S.player.karma });
  assert.ok(r.lines.some((l) => /Alda caught your character while you were away for the price on your head\. Your fine was paid from your purse: 1g 5s \(all there was; the rest is let go\)/.test(l)));
  tick(r.C);
  assert.equal(r.S.coopWanted.R, undefined, 'and they stay off: that murder is settled');
});

test('caught while online: their own game pays the fine from their purse', () => {
  const r = world({ me: 'R', host: false });
  murder(r.S); r.S.coin = 1000;
  tick(r.C);
  r.S.coopCaught = { R: { by: 'T', byName: 'Tam', t: r.S.t, how: 'dead' } };
  tick(r.C);
  assert.equal(r.S.coin, 800);
  assert.ok(r.lines.some((l) => /Tam killed you for the price on your head\. Your fine was paid from your purse: 2g\./.test(l)));
  assert.equal(r.S.coopWanted.R, undefined);
});

test('the host takes no capture of a poster that is down, of yourself, or by someone not in the world', () => {
  const { S, C, sent } = world({ here: { R: true, T: true } });
  S.coopWanted = { R: renPoster() };
  C.deliver('R', { k: 'n.caught', key: 'R', how: 'in' });
  C.deliver('X', { k: 'n.caught', key: 'R', how: 'in' });
  assert.equal(S.coopCaught?.R, undefined);
  assert.equal(sent.filter(([, m]) => m.k === 'n.late').length, 1, '(the stranger is not in the world to be told)');
  C.deliver('T', { k: 'n.caught', key: 'R', how: 'dead' });
  assert.deepEqual(S.coopCaught.R, { by: 'T', byName: 'Tam', t: S.t, how: 'dead' }, 'online: no fine taken here; their game pays it');
  assert.deepEqual(sent.at(-1), ['T', { k: 'n.paid', key: 'R', name: 'Ren', reward: S.coopWanted.R.reward, how: 'dead' }]);
});

test('the law: beating a player whose poster you hold is no murder, and brings them in', () => {
  const { S, C, crimes, sent } = world({ me: 'T', host: false, here: { R: true } });
  S.coopWanted = { R: renPoster() };
  C.wanted.take('R');
  // Tam attacks Ren outside a town and wins
  C.pvp.ended({ state: 'victory', meta: { pvpAtk: 'T', pvpDef: 'R', pvpTown: false, pvpFirst: false, pvpHunt: true } });
  assert.deepEqual(crimes, []);
  assert.deepEqual(sent.at(-1), ['A', { k: 'n.caught', key: 'R', how: 'dead' }]);
  // without the poster it is murder, as before
  const o = world({ me: 'T', host: false, here: { R: true } });
  o.S.coopWanted = { R: renPoster() };
  o.C.pvp.ended({ state: 'victory', meta: { pvpAtk: 'T', pvpDef: 'R', pvpTown: false, pvpFirst: false } });
  assert.deepEqual(o.crimes.map((c) => c.kind), ['murder']);
  // Ren attacks Tam (who holds the poster) in a town and loses: brought in
  const d = world({ me: 'T', host: false, here: { R: true } });
  d.S.coopWanted = { R: renPoster() };
  d.C.wanted.take('R');
  d.C.pvp.ended({ state: 'defeat', meta: { pvpAtk: 'R', pvpDef: 'T', pvpTown: true } });
  assert.deepEqual(d.sent.at(-1), ['A', { k: 'n.caught', key: 'R', how: 'in' }]);
  assert.deepEqual(d.crimes, []);
});

test('helpers: the marker reached, and where a marker is in words', () => {
  assert.equal(W.reached({ m: 'world', x: 0, z: 0 }, 'world', 8, 8), true);
  assert.equal(W.reached({ m: 'world', x: 0, z: 0 }, 'world', 10, 10), false);
  assert.equal(W.reached({ m: 'city:empire', x: 0, z: 0 }, 'world', 0, 0), false);
  const g = { placeLabel: (p) => (p === 'empire' ? 'Arwintar' : p) };
  assert.equal(W.markWords(g, { m: 'city:empire' }), 'in Arwintar');
  assert.equal(W.markWords(g, { m: 'tomb' }), 'in the Great Tomb of Nazarick');
  assert.equal(W.markWords(g, { m: 'road:x' }), 'somewhere you cannot follow');
  assert.match(W.markWords(g, { m: 'world', x: 512, z: 512 }), /^(at|near) /);
  assert.equal(W.markWords(g, { m: 'world', x: 745, z: 700 }), 'in E-Rantel', 'inside a settlement: in it');
  assert.equal(W.markWords(g, null), 'nobody knows where');
  assert.equal(carried({ coin: 100, got: { coin: 20 }, lost: 30 }), 90);
});
