// Careers: titles and lands, shops and caravans, service in the armies.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as CAR from '../js/rpg/careers.js';
import { newCharacter, addClassLevel, gainXP, invAdd, invCount } from '../js/rpg/character.js';
import { initFactions, initMarkets } from '../js/sim/society.js';

const DAY = 86400;
function state(lvl = 1, o = {}) {
  const p = newCharacter({ id: 'player', name: 'Ilse', sex: 'f', race: o.race || 'human', cls: 'fighter', isPlayer: true });
  for (let i = 1; i < lvl; i++) { gainXP(p, 1e6); addClassLevel(p, 'fighter'); }
  p.pendingLevels = 0;
  return { player: p, inv: [], coin: o.coin ?? 500000, factions: initFactions(), flags: {}, markets: initMarkets(), companions: {}, party: [], made: {}, t: o.t ?? 20 * DAY, arcsDone: {}, quests: [] };
}
const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };

test('titles: requirements, petitions, bought patents and promotions in order', () => {
  const S = state(4);
  let q = CAR.titleCheck(S, 'knight', 'merit', { now: S.t });
  assert.ok(q.problems.some((p) => /Level 5/.test(p)) && q.problems.some((p) => /Crown/.test(p)) && q.problems.some((p) => /deed/.test(p)));
  assert.ok(CAR.titleCheck(S, 'baron', 'merit', { now: S.t }).problems.some((p) => /first be made Knight/.test(p)), 'titles come in order');
  const R = state(6); R.factions.crown = 55;
  q = CAR.titleCheck(R, 'knight', 'merit', { now: R.t });
  assert.deepEqual(q.problems, []);
  const coin = R.coin;
  assert.ok(CAR.petition(R, q, R.t));
  assert.equal(R.coin, coin - CAR.TITLES.knight.fee);
  assert.equal(CAR.resolvePetition(R, R.t + DAY), null, 'the patent takes days');
  assert.match(CAR.resolvePetition(R, R.t + 7 * DAY), /Dame Ilse/);
  assert.equal(R.title.id, 'knight');
  // a bought patent needs no deed or standing, costs far more and the old nobility sneers
  const B = state(6);
  const qb = CAR.titleCheck(B, 'knight', 'buy', { now: B.t });
  assert.deepEqual(qb.problems, []);
  CAR.petition(B, qb, B.t); CAR.resolvePetition(B, B.t + 4 * DAY);
  assert.ok(B.title.bought && B.factions.crown < 0);
  assert.ok(CAR.titleCheck(B, 'count', 'buy', { now: B.t }).problems.length, 'a count\'s patent cannot be bought');
  // not for heteromorphs in the Kingdom, unless disguised
  assert.ok(CAR.titleCheck(state(6, { race: 'skeleton' }), 'knight', 'buy', { acceptance: 'hostile', exposed: 1 }).problems.some((p) => /Crown will not/.test(p)));
  // under the Sorcerer King, standing with Nazarick counts and nothing is for sale
  const Z = state(6); Z.flags['erantel.sorcerer'] = 1; Z.factions.nazarick = 30;
  assert.ok(CAR.titleCheck(Z, 'knight', 'buy', {}).problems.some((p) => /not for sale/.test(p)));
  assert.deepEqual(CAR.titleCheck(Z, 'knight', 'merit', {}).problems, []);
});

test('fiefs pay taxes; heavy taxes anger people until they revolt', () => {
  const S = state(12); S.factions.crown = 60;
  CAR.grantTitle(S, 'knight', 'kingdom', { now: 0 });
  CAR.grantTitle(S, 'baron', 'kingdom', { now: 0 });
  assert.deepEqual(S.title.fiefs, ['hollin']);
  const c0 = S.coin;
  const r = CAR.fiefDaily(S, seq(0.5));
  assert.ok(r.coin > 0 && S.coin === c0 + r.coin);
  S.title.tax = 'crushing';
  let fair = 0, crush = 0;
  { const T = state(12); CAR.grantTitle(T, 'baron', 'kingdom', { now: 0 }); fair = CAR.fiefDaily(T, seq(0.5)).coin; }
  crush = CAR.fiefDaily(S, seq(0.5)).coin;
  assert.ok(crush > fair, 'heavier taxes pay more at first');
  let lost = false;
  for (let i = 0; i < 80 && !lost; i++) { const x = CAR.fiefDaily(S, seq(0.9)); lost = x.log.some((l) => /lost Hollin/.test(l)); }
  assert.ok(lost && !S.title.fiefs.length, 'the peasants rise up');
});

test('the muster and the cession make nobles and soldiers choose', () => {
  const S = state(12);
  CAR.grantTitle(S, 'baron', 'kingdom', { now: 0 });
  const log = CAR.onMuster(S, 150 * DAY);
  assert.ok(log.length && S.title.levy && !S.title.levy.choice);
  assert.match(CAR.answerLevy(S, 'scutage', 150 * DAY) ?? 'ok', /ok/);
  assert.equal(S.title.levy.choice, 'scutage');
  const N = state(12); CAR.grantTitle(N, 'baron', 'kingdom', { now: 0 }); CAR.onMuster(N, 150 * DAY);
  const crown = N.factions.crown;
  CAR.levyDaily(N, 160 * DAY);
  assert.ok(N.factions.crown < crown, 'silence is refusal');
  CAR.onCession(N, 170 * DAY);
  assert.ok(N.title.cede);
  CAR.answerCession(N, 'swear');
  assert.equal(N.title.realm, 'sorcerer');
  assert.deepEqual(N.title.fiefs, ['hollin']);
});

test('a shop sells only with someone behind the counter, and rent must be paid', () => {
  const S = state(5);
  assert.ok(CAR.premisesCheck(S, 'er_stall').problems.some((p) => /licence/.test(p)));
  const lq = CAR.licenceCheck(S, {});
  assert.ok(CAR.buyLicence(S, lq, S.t));
  assert.equal(CAR.takePremises(S, 'er_stall', S.t), null);
  invAdd(S.inv, 'potion_minor', 20); invAdd(S.inv, 'wolf_pelt', 30);
  assert.equal(CAR.stockShop(S, 'er_stall', 'potion_minor', 20), null);
  assert.equal(CAR.stockShop(S, 'er_stall', 'wolf_pelt', 30), null);
  assert.equal(invCount(S.inv, 'wolf_pelt'), 0);
  const sh = CAR.biz(S).shops.er_stall;
  CAR.shopDaily(S, seq(0.7), S.t);
  assert.equal(sh.sold, 0, 'nobody minding the shop');
  sh.clerk = 'hired';
  for (let i = 0; i < 5; i++) CAR.shopDaily(S, seq(0.7, 0.3), S.t + i * DAY);
  assert.ok(sh.sold > 0 && sh.till > 0, 'customers buy');
  // high prices scare customers away
  const H = state(5); CAR.buyLicence(H, CAR.licenceCheck(H, {}), H.t); CAR.takePremises(H, 'er_stall', H.t); invAdd(H.inv, 'wolf_pelt', 30); CAR.stockShop(H, 'er_stall', 'wolf_pelt', 30);
  const hs = CAR.biz(H).shops.er_stall; hs.clerk = 'hired'; hs.markup = 0.6;
  const L = state(5); CAR.buyLicence(L, CAR.licenceCheck(L, {}), L.t); CAR.takePremises(L, 'er_stall', L.t); invAdd(L.inv, 'wolf_pelt', 30); CAR.stockShop(L, 'er_stall', 'wolf_pelt', 30);
  const ls = CAR.biz(L).shops.er_stall; ls.clerk = 'hired'; ls.markup = 0;
  for (let i = 0; i < 4; i++) { CAR.shopDaily(H, seq(0.7, 0.3), H.t); CAR.shopDaily(L, seq(0.7, 0.3), L.t); }
  assert.ok(ls.sold > hs.sold);
  // unpaid rent: the landlord takes the stall back
  const P = state(5, { coin: 600 }); CAR.buyLicence(P, CAR.licenceCheck(P, {}), P.t); CAR.takePremises(P, 'er_stall', P.t);
  P.coin = 0;
  for (let i = 0; i < 25; i++) CAR.shopDaily(P, seq(0.5), P.t);
  assert.equal(CAR.biz(P).shops.er_stall, undefined);
});

test('caravans sell where they arrive, bring goods back, and can be robbed', () => {
  const S = state(5);
  CAR.buyLicence(S, CAR.licenceCheck(S, {}), S.t);
  assert.equal(CAR.buyWagon(S, 'erantel', S.t), null);
  const w = CAR.biz(S).wagons[0];
  invAdd(S.inv, 'enfine_herb', 60);
  assert.equal(CAR.loadWagon(S, w, 'enfine_herb', 60), null);
  const plan = CAR.caravanPlan(S, w, 'arwintar', { guards: 4, budget: 1000 }, S.t);
  assert.deepEqual(plan.problems, []);
  assert.ok(plan.days >= 7 && plan.wages > 0 && plan.value > 60 * 14 * 0.8);
  const c0 = S.coin;
  assert.equal(CAR.sendCaravan(S, w, plan, S.t, seq(0.99)), null); // nobody waits on the road
  assert.equal(S.coin, c0 - plan.wages - 1000);
  let log = CAR.caravanTick(S, S.t + 3 * DAY, seq(0.99));
  assert.equal(log.length, 0, 'still on the road');
  log = CAR.caravanTick(S, w.trip.arrive + 1, seq(0.99));
  assert.ok(log.some((l) => /sold 60 goods/.test(l)) && w.cargo.length > 0, 'sold the herbs and bought return goods');
  assert.ok(w.cargo.some((c) => ['fine_silk', 'glassware', 'steel_ingot', 'wine'].includes(c.id)));
  log = CAR.caravanTick(S, w.trip.back + 1, seq(0.99));
  assert.ok(!w.trip && w.at === 'erantel' && S.coin > c0 - plan.wages - 1000, 'back home with the money');
  // the Imperial border is closed during the war
  assert.ok(CAR.routes(S, 'erantel', 155 * DAY).find((r) => r.id === 'arwintar').why);
  // no guards on a dangerous road: robbed
  const R = state(5); CAR.buyLicence(R, CAR.licenceCheck(R, {}), R.t); CAR.buyWagon(R, 'erantel', R.t);
  const rw = CAR.biz(R).wagons[0]; invAdd(R.inv, 'wolf_pelt', 50); CAR.loadWagon(R, rw, 'wolf_pelt', 50);
  const rp = CAR.caravanPlan(R, rw, 'dwarves', { guards: 0 }, R.t);
  assert.ok(rp.risk > CAR.caravanPlan(S, rw, 'dwarves', { guards: 6 }, R.t).risk, 'guards lower the risk');
  CAR.sendCaravan(R, rw, rp, R.t, seq(0.0, 0.5)); // robbers wait on the way out
  log = CAR.caravanTick(R, rw.trip.arrive + 1, seq(0.0, 0.0, 0.99));
  assert.ok(log.some((l) => /robbed|overrun/.test(l)));
});

test('soldiering: enlist, pay, missions, promotion and desertion', () => {
  const S = state(4);
  assert.deepEqual(CAR.enlistCheck(S, 'kingdom', { acceptance: 'accepted', exposed: 0 }).problems, []);
  assert.ok(CAR.enlistCheck(S, 'empire', {}).problems.length, 'the Empire is not hiring before the ultimatum');
  assert.ok(CAR.enlistCheck(state(4, { race: 'goblin' }), 'kingdom', { acceptance: 'shunned', exposed: 1 }).problems.some((p) => /only takes humans/.test(p)));
  CAR.enlist(S, 'kingdom', S.t);
  assert.equal(CAR.rankName(S), 'Levy');
  CAR.serviceDaily(S, S.t + DAY);
  assert.ok(S.service.owed > 0);
  const c0 = S.coin; assert.ok(CAR.reportIn(S, S.t + DAY) > 0 && S.coin > c0);
  const q = CAR.missionFor(S, 'road_patrol', S.t);
  assert.equal(q.giver, 'guard_captain');
  assert.ok(q.spawn && q.target.n === q.spawn.members.length && q.reward.merit > 0);
  assert.ok(CAR.promotionCheck(S).problems.some((p) => /merit/.test(p)));
  CAR.addMerit(S, 20);
  assert.equal(CAR.promote(S), null);
  assert.equal(CAR.rankName(S), 'Soldier');
  // two weeks without reporting: deserter
  const log = [];
  for (let d = 2; d < 17; d++) log.push(...CAR.serviceDaily(S, S.t + d * DAY));
  assert.ok(log.some((l) => /deserter/.test(l)) && !S.service.army && S.flags['kingdom.deserter']);
  assert.ok(CAR.enlistCheck(S, 'kingdom', {}).problems.some((p) => /Deserters/.test(p)));
  // the muster: report to the camp in time or be a deserter
  const M = state(6); CAR.enlist(M, 'kingdom', 140 * DAY);
  CAR.onMuster(M, 150 * DAY);
  assert.ok(M.service.orders.camp);
  CAR.serviceDaily(M, 159 * DAY);
  assert.ok(M.flags['kingdom.deserter']);
  const K = state(6); CAR.enlist(K, 'kingdom', 140 * DAY); CAR.onMuster(K, 150 * DAY); K.service.orders.reported = 152 * DAY;
  CAR.serviceDaily(K, 159 * DAY);
  assert.equal(K.service.army, 'kingdom');
  // after the cession the Royal Army is gone from E-Rantel
  CAR.onCession(K, 170 * DAY);
  assert.ok(!K.service.army);
  K.flags['erantel.sorcerer'] = 1;
  assert.ok(CAR.enlistCheck(K, 'kingdom', {}).problems.some((p) => /Sorcerer King/.test(p)));
});

test('riding with a wagon: road routes, robbers placed on the way, selling in person, and the ways home', () => {
  // roads join E-Rantel, the waystation, Carne and Hollin; Carne's two roads meet across the village; a cart
  // track runs on from Hollin to Green Claw's landing; the roads out of the borderlands run through E-Rantel
  const r = CAR.roadRoute('erantel', 'hollin');
  assert.deepEqual(r[0], CAR.STOPS.erantel); assert.deepEqual(r[r.length - 1], CAR.STOPS.hollin);
  assert.ok(Math.abs(CAR.routeLength(r) - 480) < 5, CAR.routeLength(r));
  const gc = CAR.roadRoute('erantel', 'greenclaw');
  assert.deepEqual(gc[gc.length - 1], CAR.STOPS.greenclaw, 'the track to Green Claw');
  assert.ok(gc.some((p) => p[0] === 330 && p[1] === 444), 'by way of Hollin');
  const ar = CAR.roadRoute('carne', 'arwintar');
  assert.deepEqual(ar[ar.length - 1], CAR.EDGE_STOPS.edge_e, 'to the stop where the East Road leaves the map');
  assert.ok(ar.some((p) => p[0] === 745 && p[1] === 700), 'through E-Rantel\'s central square');
  assert.ok(CAR.canRide('erantel', 'arwintar') && CAR.canRide('hollin', 'dwarves') && CAR.canRide('waystation', 'theocracy'));
  assert.ok(!CAR.canRide('capital', 'arwintar'), 'not from one land beyond the map to another');
  const S = state(5);
  CAR.buyLicence(S, CAR.licenceCheck(S, {}), S.t); CAR.buyWagon(S, 'erantel', S.t);
  const w = CAR.biz(S).wagons[0];
  invAdd(S.inv, 'wolf_pelt', 40); CAR.loadWagon(S, w, 'wolf_pelt', 40);
  const alone = CAR.caravanPlan(S, w, 'carne', { guards: 0 }, S.t), plan = CAR.caravanPlan(S, w, 'carne', { guards: 0, ride: true }, S.t);
  assert.ok(plan.risk < alone.risk, 'you are counted among its defenders');
  assert.deepEqual(plan.problems, []);
  assert.equal(CAR.sendCaravan(S, w, plan, S.t, seq(0.0, 0.5)), null);
  const L = w.trip.ride;
  assert.ok(L.dir === 'out' && L.s === 0 && Math.abs(L.len - 309) < 3);
  assert.ok(L.ambushAt > L.len * 0.3 && L.ambushAt < L.len * 0.75, 'robbers wait a third to three quarters of the way');
  // the wagon you ride with is not moved by the daily tick
  assert.equal(CAR.caravanTick(S, S.t + 30 * DAY, seq(0.0)).length, 0);
  assert.ok(w.trip.ride);
  // robbed on the way: a share of the goods
  const log = [];
  CAR.robWagon(S, w, 0.35, log);
  assert.equal(w.cargo[0].n, 26); assert.ok(L.robbed && /looted/.test(log[0]));
  // pulls in: sold in person, a tenth over what the wagon gets alone, paid at once
  const c0 = S.coin, each = CAR.sellAt(S, 'carne', 'wolf_pelt', true);
  assert.ok(each > CAR.sellAt(S, 'carne', 'wolf_pelt', false));
  const res = CAR.rideArrive(S, w, []);
  assert.ok(res.got > 0 && S.coin === c0 + res.got && w.cargo.every((c) => c.id !== 'wolf_pelt'));
  // ride back, then home
  CAR.rideBack(S, w, seq(0.99));
  assert.ok(w.trip.stage === 'back' && w.trip.ride.dir === 'back' && w.trip.ride.ambushAt == null);
  assert.ok(CAR.rideArrive(S, w, []).home && w.at === 'erantel' && !w.trip);
  // or leave it halfway: it goes on alone, due in proportion to the road left
  CAR.loadWagon(S, w, 'wolf_pelt', 0);
  const p2 = CAR.caravanPlan(S, w, 'hollin', { guards: 1, ride: true }, S.t);
  CAR.sendCaravan(S, w, p2, S.t, seq(0.99));
  w.trip.ride.s = w.trip.ride.len / 2;
  CAR.sendOn(S, w, S.t);
  assert.ok(!w.trip.ride && Math.abs(w.trip.arrive - (S.t + p2.days * 0.5 * DAY)) < 1 && w.trip.back > w.trip.arrive);
  CAR.caravanTick(S, w.trip.back + 1, seq(0.99));
  assert.ok(!w.trip && w.at === 'erantel', 'and comes home on its own');
  // sold at the far end but left waiting there: sending it off brings it home, without trading a second time
  CAR.loadWagon(S, w, 'wolf_pelt', 0);
  invAdd(S.inv, 'wolf_pelt', 10); CAR.loadWagon(S, w, 'wolf_pelt', 10);
  CAR.sendCaravan(S, w, CAR.caravanPlan(S, w, 'carne', { guards: 0, ride: true, budget: 0 }, S.t), S.t, seq(0.99));
  w.trip.ride.s = w.trip.ride.len;
  const c1 = S.coin, sale = CAR.rideArrive(S, w, []);
  assert.ok(w.trip.ride.sold && sale.sale > 0 && sale.left === 0 && S.coin === c1 + sale.sale);
  CAR.sendOn(S, w, S.t);
  assert.ok(!w.trip.ride && w.trip.stage === 'back' && !w.trip.purse);
  const c2 = S.coin;
  CAR.caravanTick(S, w.trip.back + 1, seq(0.99));
  assert.ok(!w.trip && w.at === 'erantel' && S.coin === c2, 'home, and not paid twice');
});

test('riding with a wagon beyond the map: to the edge, the long road, selling in person there, and home with it', () => {
  const S = state(6);
  S.coin = 50000;
  CAR.buyLicence(S, CAR.licenceCheck(S, {}), S.t); CAR.buyWagon(S, 'carne', S.t);
  const w = CAR.biz(S).wagons[0];
  invAdd(S.inv, 'wolf_pelt', 30); CAR.loadWagon(S, w, 'wolf_pelt', 30);
  const plan = CAR.caravanPlan(S, w, 'capital', { guards: 2, ride: true, budget: 400 }, S.t);
  assert.deepEqual(plan.problems, []);
  assert.ok(plan.off && plan.mapRisk < plan.risk, 'the road to the edge is safer than the long road beyond it');
  assert.ok(Math.abs(plan.total - (1 - (1 - plan.mapRisk) * (1 - plan.risk))) < 1e-9);
  const c0 = S.coin;
  CAR.sendCaravan(S, w, plan, S.t, seq(0.99));
  const T = w.trip;
  assert.ok(T.off && T.ride.dir === 'out' && T.ride.ambushAt == null && S.coin === c0 - plan.wages - plan.budget);
  assert.ok(Math.abs(T.ride.len - CAR.routeLength(CAR.roadRoute('carne', 'capital'))) < 1e-6 && T.ride.len > 1000, 'Carne to the West Road\'s end');
  // the daily tick leaves a wagon you ride with alone, on the map or abroad
  assert.equal(CAR.caravanTick(S, S.t + 40 * DAY, seq(0)).length, 0);
  // whoever waits on the long road: rolled with the land's own danger, a little less on the way home
  assert.ok(CAR.crossRoll(S, w, 'out', () => T.risk - 0.001) && !CAR.crossRoll(S, w, 'back', () => T.risk * 0.7 + 0.001));
  // across: sold in person in the capital and paid at once; it waits there for you
  T.ride.s = T.ride.len;
  const c1 = S.coin, sold = CAR.crossArrive(S, w, []);
  assert.ok(sold.sale > 0 && S.coin === c1 + sold.got && sold.got === sold.sale + sold.left);
  assert.ok(w.cargo.every((c) => c.id !== 'wolf_pelt'), 'the pelts are sold');
  assert.equal(CAR.sellAt(S, 'capital', 'wolf_pelt', true), Math.round(CAR.sellAt(S, 'capital', 'wolf_pelt', false) * 1.1) || CAR.sellAt(S, 'capital', 'wolf_pelt', true));
  assert.equal(CAR.wagonWaiting(S, 'capital'), w); assert.equal(CAR.wagonWaiting(S, 'arwintar'), null);
  // home with it: the road on the map from the West Road's end back to Carne
  CAR.rideHomeFromAbroad(S, w, seq(0.99));
  assert.ok(w.trip.stage === 'back' && w.trip.ride.dir === 'back' && !w.trip.ride.abroad);
  const back = CAR.roadRoute(w.trip.to, w.trip.from);
  assert.deepEqual(back[0], CAR.EDGE_STOPS.edge_w); assert.deepEqual(back[back.length - 1], CAR.STOPS.carne);
  assert.ok(CAR.rideArrive(S, w, []).home && w.at === 'carne' && !w.trip, 'home, and unloaded where it stands');
  // at the edge you can still turn back: the goods come home unsold and the buying money comes back
  invAdd(S.inv, 'wolf_pelt', 10); CAR.loadWagon(S, w, 'wolf_pelt', 10);
  CAR.sendCaravan(S, w, CAR.caravanPlan(S, w, 'arwintar', { guards: 0, ride: true, budget: 300 }, S.t), S.t, seq(0.99));
  w.trip.ride.s = w.trip.ride.len;
  const c2 = S.coin, aboard = CAR.cargoCount(w);
  assert.ok(aboard >= 10, 'the pelts, and what it bought in the capital');
  CAR.turnBack(S, w, seq(0.99));
  assert.ok(S.coin === c2 + 300 && w.trip.ride.dir === 'back' && CAR.cargoCount(w) === aboard);
  assert.ok(CAR.rideArrive(S, w, []).home && w.at === 'carne' && CAR.cargoCount(w) === aboard);
  // or send it on without you from the edge: the whole long road is still ahead of it
  CAR.sendCaravan(S, w, CAR.caravanPlan(S, w, 'dwarves', { guards: 0, ride: true }, S.t), S.t, seq(0.99));
  const days = w.trip.days;
  w.trip.ride.s = w.trip.ride.len;
  CAR.sendOn(S, w, S.t);
  assert.ok(!w.trip.ride && Math.abs(w.trip.arrive - (S.t + days * DAY)) < 1);
});
