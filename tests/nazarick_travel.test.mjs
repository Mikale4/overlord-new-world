// Nazarick relations, journeys beyond the map, and the guild's base.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as NZ from '../js/rpg/nazarick.js';
import * as TR from '../js/rpg/travel.js';
import * as GB from '../js/rpg/guildbase.js';
import { ITEMS } from '../js/data/items.js';
import { MONSTERS } from '../js/data/monsters.js';
import { REGIONS } from '../js/data/regions.js';
import { PLACES } from '../js/world/geo.js';
import { newCharacter, addClassLevel, gainXP, invAdd, invCount, totalLevel } from '../js/rpg/character.js';
import { initFactions, initMarkets } from '../js/sim/society.js';
import * as Q from '../js/sim/quests.js';

const DAY = 86400;
function state(lvl = 1, o = {}) {
  const p = newCharacter({ id: 'player', name: 'Ilse', sex: 'f', race: o.race || 'human', cls: 'fighter', isPlayer: true });
  for (let i = 1; i < lvl; i++) { gainXP(p, 1e6); addClassLevel(p, 'fighter'); }
  p.pendingLevels = 0;
  return { player: p, inv: [], coin: o.coin ?? 50000, factions: initFactions(), flags: {}, markets: initMarkets(), companions: {}, party: [], made: {}, t: o.t ?? 20 * DAY, arcsDone: {}, quests: [], npcs: {} };
}
const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };

test('nazarick: the summons, the audience and each stance', () => {
  const S = state(5);
  assert.ok(NZ.scheduleSummons(S, S.t, 1.5));
  assert.ok(!NZ.summonsDue(S, S.t + DAY), 'not before its time');
  assert.ok(NZ.summonsDue(S, S.t + 2 * DAY));
  assert.ok(!NZ.scheduleSummons(S, S.t, 1), 'only one summons pending');
  NZ.answerAudience(S, 'serve');
  assert.equal(NZ.naz(S).stance, 'servant');
  assert.ok(!NZ.summonsDue(S, S.t + 9 * DAY));
  assert.ok(NZ.friendly(S) && S.factions.nazarick > 0);
  const D = state(5); NZ.scheduleSummons(D, D.t, 1); NZ.answerAudience(D, 'defy');
  assert.equal(NZ.naz(D).stance, 'enemy');
  assert.ok(NZ.naz(D).heat >= 30 && D.factions.nazarick < 0);
  const T = state(5); NZ.answerAudience(T, 'trade');
  assert.ok(NZ.canTrade(T) && !NZ.activeOrder(T, 'servant'));
});

test('nazarick: orders, favour, ranks, gifts, failure and leaving', () => {
  const S = state(8); NZ.answerAudience(S, 'serve');
  const kinds = new Set();
  for (let d = 0; d < 8; d++) {
    const q = NZ.orderFor(S, S.t + d * DAY, 8);
    kinds.add(q.kind);
    assert.equal(q.giver, 'lupusregina');
    assert.equal(q.naz, 'servant');
    assert.ok(q.reward.favor > 0 && q.deadline > q.posted);
    if (q.kind === 'bring') assert.ok(ITEMS[q.target.item]);
    if (q.kind === 'deliver') assert.ok(ITEMS[q.target.item] && q.give?.length);
    if (q.kind === 'kill') assert.ok(q.spawn.members.every(([m]) => MONSTERS[m]) && q.target.n === q.spawn.members.length);
    if (q.kind === 'watch') assert.ok(PLACES[q.target.place] || q.target.place === 'katze');
  }
  assert.deepEqual([...kinds].sort(), ['bring', 'deliver', 'watch'], 'a Curiosity is not yet sent to kill');
  // a watch order is ready to report once the hours are done, and says so
  const ctx = { count: () => 0, npcName: (id) => id };
  let w; for (let d = 0; !w; d++) { const q = NZ.orderFor(S, S.t + d * DAY, 8); if (q.kind === 'watch') w = q; }
  assert.ok(!Q.questReady(w, ctx) && /0\/3 hours/.test(Q.questProgressText(w, ctx)));
  w.progress = w.target.n;
  assert.ok(Q.questReady(w, ctx) && /report to lupusregina/.test(Q.questProgressText(w, ctx)));
  const up = NZ.addFavor(S, 100);
  assert.deepEqual(up, [1, 2]);
  assert.equal(NZ.rankName(S), 'Agent');
  const k = new Set(); for (let d = 0; d < 8; d++) k.add(NZ.orderFor(S, S.t + d * DAY, 8).kind);
  assert.ok(k.has('kill'), 'agents get blood on their hands');
  assert.ok(NZ.rankGift(S, 3).items.length && NZ.rankGift(S, 4).items.every(([id]) => ITEMS[id]));
  // the shadow guard: once a day, only for agents
  assert.ok(NZ.shadowGuard(S, S.t, 8));
  assert.equal(NZ.shadowGuard(S, S.t + 100, 8), null);
  assert.ok(NZ.shadowGuard(S, S.t + DAY, 8));
  // three failures and you are discarded
  assert.equal(NZ.orderFailed(S), 'failed'); NZ.orderFailed(S);
  assert.equal(NZ.orderFailed(S), 'dismissed');
  assert.equal(NZ.naz(S).stance, 'dismissed');
  // leaving: easy while you know little, betrayal once you are an agent
  const L = state(5); NZ.answerAudience(L, 'serve');
  assert.equal(NZ.leaveService(L), 'left');
  const B = state(5); NZ.answerAudience(B, 'serve'); NZ.addFavor(B, 100);
  assert.equal(NZ.leaveService(B), 'betrayed');
  assert.ok(NZ.naz(B).stance === 'enemy' && NZ.naz(B).heat >= 50);
});

test('nazarick: trade pays most for this week\'s requisitions and stock grows with trust', () => {
  const S = state(5); NZ.answerAudience(S, 'trade');
  const req = NZ.requisitions(S.t);
  assert.equal(new Set(req).size, 3);
  assert.ok(req.every((id) => ITEMS[id]));
  assert.notDeepEqual(NZ.requisitions(S.t + 7 * DAY), req, 'the list changes weekly');
  const other = ['wolf_pelt', 'enfine_herb', 'gemstone', 'mithril_ore', 'troll_hide'].find((id) => !req.includes(id));
  assert.ok(NZ.nazSellPrice(S, req[0], S.t) >= ITEMS[req[0]].value);
  assert.ok(NZ.nazSellPrice(S, other, S.t) < ITEMS[other].value && NZ.nazSellPrice(S, other, S.t) > 0);
  assert.equal(NZ.nazSellPrice(S, 'longsword_iron', S.t), 0, 'the Tomb has its own weapons');
  invAdd(S.inv, req[0], 2);
  const c = S.coin;
  assert.ok(NZ.nazSell(S, req[0], S.t) > 0);
  assert.ok(S.coin > c && invCount(S.inv, req[0]) === 1 && NZ.naz(S).traded > 0);
  const before = NZ.nazStock(S).length;
  NZ.naz(S).traded = 5000;
  assert.ok(NZ.nazStock(S).length > before);
  const coin = S.coin;
  assert.ok(NZ.nazBuy(S, 'potion_red'));
  assert.ok(S.coin < coin && invCount(S.inv, 'potion_red') === 1);
});

test('nazarick: the resistance, scouting, heat and hunters', () => {
  const S = state(9);
  assert.ok(!NZ.canResist(S), 'you have to know the Tomb exists');
  S.flags['nazarick.seen'] = 1;
  assert.ok(NZ.canResist(S));
  assert.equal(NZ.joinResistance(S), 'joined');
  let q = NZ.jobFor(S, S.t, 9, true);
  assert.equal(q.kind, 'scout');
  S.quests.push(q);
  assert.equal(NZ.scoutHour(S, 20, true, () => 0.9), null, 'too close: that is not scouting, that is dying');
  assert.equal(NZ.scoutHour(S, 45, false, () => 0.9), null, 'by day you see nothing');
  assert.equal(NZ.scoutHour(S, 45, true, () => 0.9), 'ok');
  assert.equal(NZ.scoutHour(S, 45, true, () => 0.01), 'seen');
  assert.equal(q.progress, 2);
  S.quests = []; NZ.naz(S).jobs = 1;
  q = NZ.jobFor(S, S.t, 9, true);
  assert.equal(q.kind, 'abroad'); assert.equal(q.target.region, 'theocracy');
  assert.equal(NZ.jobFor(S, S.t, 9, false).target.region, 'argland', 'the Theocracy will not have non-humans');
  NZ.naz(S).jobs = 2;
  q = NZ.jobFor(S, S.t, 9, true);
  assert.equal(q.kind, 'kill'); assert.ok(q.spawn.members.every(([m]) => MONSTERS[m]));
  // heat
  NZ.naz(S).heat = 70;
  assert.equal(NZ.heatDaily(S, () => 0.0, false), 'hunt');
  assert.equal(NZ.hunters(S, 9).length, 2);
  assert.ok(NZ.hunters(S, 9).every((h) => MONSTERS[h.mid] && h.lvl >= 14));
  NZ.huntSurvived(S);
  assert.ok(NZ.naz(S).heat < 50 && !NZ.naz(S).huntDue && NZ.naz(S).hunts === 1);
  const h = NZ.naz(S).heat;
  NZ.heatDaily(S, () => 0.99, true);
  assert.equal(NZ.naz(S).heat, h - 5, 'abroad, the Tomb loses track of you faster');
  // betrayal costs more than joining
  const V = state(9); NZ.answerAudience(V, 'serve'); NZ.addFavor(V, 100);
  assert.equal(NZ.joinResistance(V), 'betrayed');
  assert.ok(NZ.naz(V).heat >= 60);
});

test('travel: edges, quotes, closed borders, rations and ambushes', () => {
  assert.equal(TR.edgeAt(PLACES, PLACES.edge_w.x + 3, PLACES.edge_w.z), 'edge_w');
  assert.equal(TR.edgeAt(PLACES, 500, 500), null);
  for (const [e, E] of Object.entries(TR.EDGES)) { assert.ok(PLACES[e], e); for (const d of E.dests) { assert.ok(REGIONS[d], d); assert.equal(TR.edgeOf(d), e); assert.ok(TR.CITIES[d], d); } }
  const S = state(6, { coin: 1000 });
  let q = TR.journeyQuote(S, 'capital', 'coach', { party: 1, race: 'human' });
  assert.deepEqual(q.problems, []);
  assert.equal(q.fare, TR.MODES.coach.fare * q.days * 2);
  assert.ok(q.days < REGIONS.capital.days, 'the coach is faster');
  q = TR.journeyQuote(S, 'theocracy', 'walk', { party: 0, race: 'dwarf' });
  assert.ok(q.problems.some((p) => /non-human/.test(p)));
  assert.ok(TR.journeyQuote(S, 'dwarves', 'coach', { race: 'human' }).problems.some((p) => /coach/.test(p)));
  S.t = 155 * DAY;
  assert.ok(TR.journeyQuote(S, 'arwintar', 'walk', { race: 'human' }).problems.some((p) => /border is closed/.test(p)));
  S.t = 20 * DAY;
  // on foot you eat rations; without enough you are slower
  q = TR.journeyQuote(S, 'capital', 'walk', { party: 1, race: 'human' });
  assert.ok(q.warnings.length && q.short === q.days * 0 + REGIONS.capital.days * 2 && q.days > REGIONS.capital.days);
  invAdd(S.inv, 'rations', 30);
  q = TR.journeyQuote(S, 'capital', 'walk', { party: 1, race: 'human' });
  assert.ok(!q.warnings.length && q.rations === REGIONS.capital.days * 2);
  TR.payJourney(S, q);
  assert.equal(invCount(S.inv, 'rations'), 30 - REGIONS.capital.days * 2);
  for (const d of Object.keys(REGIONS)) {
    const a = TR.ambushParty(d, 8, seq(0.99));
    assert.ok(a.members.length >= 2 && a.members.every(([m, l]) => MONSTERS[m] && l >= 2), d);
  }
});

test('travel: city markets, the arena ladder, the tunnels and the court', () => {
  for (const d of Object.keys(TR.CITIES)) {
    const st = TR.cityStock(d);
    assert.ok(st.length >= 5 && st.every((x) => ITEMS[x.id] && x.price > 0), d);
    assert.ok(TR.rumoursAt(d, 200 * DAY, seq(0.1, 0.5, 0.9, 0.3, 0.7)).length >= 2, d);
  }
  // what a city wants sells higher there than what it makes itself
  assert.ok(TR.citySellPrice('dwarves', 'wheat') > ITEMS.wheat.value * 0.8 * 1.2);
  assert.ok(TR.citySellPrice('arwintar', 'fine_silk') < ITEMS.fine_silk.value * 0.8);
  assert.equal(TR.citySellPrice('capital', 'sealed_report'), 0);
  assert.ok(TR.BLACKMARKET.every((id) => ITEMS[id]));
  const S = state(10);
  let b = TR.arenaBout(S, 10);
  assert.equal(b.tier, 0); assert.ok(!b.done);
  assert.ok(b.members.every(([m]) => MONSTERS[m]));
  TR.arenaWin(S);
  assert.ok(TR.arenaBout(S, 10).done, 'one bout a day');
  S.t += DAY;
  b = TR.arenaBout(S, 10);
  assert.equal(b.tier, 1); assert.ok(!b.done && b.prize > TR.ARENA[0].prize);
  for (let i = 0; i < 6; i++) TR.arenaWin(S);
  assert.equal(TR.arenaBout(S, 10).tier, TR.ARENA.length - 1);
  assert.ok(TR.tunnelFight(10).members.every(([m]) => MONSTERS[m]));
  assert.ok(TR.courtCheck(S).some((p) => /nobles/.test(p)));
  S.title = { id: 'knight' }; S.abroad = { region: 'capital', court: false };
  assert.deepEqual(TR.courtCheck(S), []);
});

test('guild base: building rooms, upkeep, training, contracts, the vault', () => {
  const S = state(16, { coin: 20000 });
  assert.ok(GB.buildCheck(S, 'barracks').some((p) => /guild first/.test(p)));
  S.house = 'er_forsale_a';
  S.guild = { name: 'Black Banner', base: 'er_forsale_a', members: [], npcBudgetUsed: 0 };
  assert.deepEqual(GB.buildCheck(S, 'barracks'), []);
  assert.equal(GB.partyBonus(S), 0);
  assert.ok(GB.build(S, 'barracks', S.t));
  assert.equal(S.coin, 20000 - GB.UPGRADES.barracks.cost);
  assert.equal(GB.partyBonus(S), 1);
  assert.ok(GB.buildCheck(S, 'barracks').some((p) => /Already/.test(p)));
  for (const id of ['yard', 'office', 'vault', 'workshop', 'infirmary']) assert.ok(GB.build(S, id, S.t), id);
  assert.equal(GB.workMul(S), 1.25);
  // an idle member trains and takes contracts; one with a job does not
  const m = newCharacter({ id: 'm1', name: 'Rolf', sex: 'm', race: 'human', cls: 'fighter' });
  const w = newCharacter({ id: 'm2', name: 'Greta', sex: 'f', race: 'human', cls: 'fighter' });
  S.companions = { m1: m, m2: w }; S.guild.members = ['m1', 'm2']; S.made = { m2: { job: 'farmer' } };
  assert.deepEqual(GB.idleAtBase(S).map((c) => c.id), ['m1']);
  const xp = m.xp, coin = S.coin;
  GB.guildDaily(S, 3);
  assert.ok(m.xp > xp, 'trained');
  assert.equal(S.coin, coin - GB.upkeep(S) + 3 * totalLevel(m), 'upkeep paid, contract earned');
  // the vault: deposits earn interest weekly
  assert.equal(GB.deposit(S, 1000), 1000);
  GB.guildDaily(S, 7);
  assert.equal(S.guild.treasury, 1010);
  assert.equal(GB.withdraw(S, 5000), 1010);
  // unpaid upkeep: the rooms stop working until paid
  S.coin = 1;
  const log = GB.guildDaily(S, 8);
  assert.ok(log.some((l) => /could not pay/.test(l)) && S.guild.unpaid);
  assert.equal(GB.partyBonus(S), 0);
  S.coin = 1000; GB.guildDaily(S, 9);
  assert.ok(!S.guild.unpaid && GB.partyBonus(S) === 1);
  // losing the house means losing the base
  S.house = null;
  assert.ok(GB.buildCheck(S, 'barracks').some((p) => /no base/.test(p)));
});
