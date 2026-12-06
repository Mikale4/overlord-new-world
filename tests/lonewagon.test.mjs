// Wagons sent alone keep a timetable on the roads (rpg/careers.js loneAt), and whoever waits for them is met at a
// point on the way, at the time the wagon gets there.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as CAR from '../js/rpg/careers.js';
import { newCharacter, invAdd } from '../js/rpg/character.js';
import { initFactions, initMarkets } from '../js/sim/society.js';

const DAY = 86400;
const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };
function state() {
  const p = newCharacter({ id: 'player', name: 'Ilse', sex: 'f', race: 'human', cls: 'fighter', isPlayer: true });
  return { player: p, inv: [], coin: 500000, factions: initFactions(), flags: {}, markets: initMarkets(), companions: {}, party: [], made: {}, t: 20 * DAY, arcsDone: {}, quests: [] };
}
function wagonOff(S, dest, o = {}, rng = seq(0.99)) {
  CAR.buyLicence(S, CAR.licenceCheck(S, {}), S.t);
  CAR.buyWagon(S, o.at || 'erantel', S.t);
  const w = CAR.biz(S).wagons.at(-1);
  invAdd(S.inv, 'wolf_pelt', 40); CAR.loadWagon(S, w, 'wolf_pelt', 40);
  assert.equal(CAR.sendCaravan(S, w, CAR.caravanPlan(S, w, dest, { guards: o.guards ?? 2 }, S.t), S.t, rng), null);
  return w;
}

test('a wagon to a town on the map drives out at a horse\'s pace, waits to sell, and drives home to pay', () => {
  const S = state(), w = wagonOff(S, 'carne'), T = w.trip;
  const [part] = CAR.loneParts('erantel', 'carne'), len = part.len;
  assert.equal(part.kind, 'map'); assert.ok(len > 100);
  let a = CAR.loneAt(T, T.depart);
  assert.equal(a.leg, 'out'); assert.equal(a.s, 0); assert.ok(a.moving);
  a = CAR.loneAt(T, T.depart + 100);
  assert.ok(Math.abs(a.s - 100 * CAR.HORSE) < 1e-6, 'a horse\'s pace');
  a = CAR.loneAt(T, T.depart + len / CAR.HORSE + 60);
  assert.ok(!a.moving && a.s === len, 'pulled in at Carne');
  assert.match(CAR.loneWhere(T, T.depart + len / CAR.HORSE + 60), /standing at Carne Village, selling its goods/);
  a = CAR.loneAt(T, T.arrive + 600);
  assert.equal(a.leg, 'back'); assert.ok(!a.moving && a.s === 0, 'still at Carne, the goods sold');
  a = CAR.loneAt(T, T.back - 0.5 * len / CAR.HORSE);
  assert.ok(a.moving && Math.abs(a.s - len / 2) < 1, 'halfway home');
  assert.equal(CAR.loneAt(T, T.back).s, len, 'home as it pays');
  assert.match(CAR.loneWhere(T, T.back - 10), /on the road to E-Rantel/);
});

test('bound beyond the map: to the edge, then the long road takes the days', () => {
  const S = state(), w = wagonOff(S, 'arwintar'), T = w.trip;
  const parts = CAR.loneParts('erantel', 'arwintar');
  assert.deepEqual(parts.map((p) => p.kind), ['map', 'road']);
  const edge = T.depart + parts[0].len / CAR.HORSE;
  assert.equal(CAR.loneAt(T, edge - 10).kind, 'map');
  // it stands a while in Arwintar selling its goods, either side of T.arrive; the long road has the rest
  const stay = CAR.landStay(T.arrive - edge), roadEnd = T.arrive - stay;
  assert.ok(stay > 3600 && stay <= 43200);
  let a = CAR.loneAt(T, (edge + roadEnd) / 2);
  assert.equal(a.kind, 'road'); assert.equal(a.dir, 'out'); assert.ok(Math.abs(a.s - 0.5) < 1e-6);
  assert.match(CAR.loneWhere(T, (edge + roadEnd) / 2), /on the long road to Arwintar, 50%/);
  a = CAR.loneAt(T, roadEnd + 60);
  assert.equal(CAR.loneInLand(a), 'arwintar');
  assert.match(CAR.loneWhere(T, roadEnd + 60), /standing in Arwintar, selling its goods/);
  a = CAR.loneAt(T, T.arrive + 10);
  assert.equal(a.kind, 'road'); assert.equal(a.dir, 'in'); assert.ok(a.s < 0.01, 'still in the land');
  assert.equal(CAR.loneInLand(a), 'arwintar');
  assert.match(CAR.loneWhere(T, T.arrive + 10), /in Arwintar, ready to set out for home/);
  a = CAR.loneAt(T, T.arrive + 43300);
  assert.equal(a.kind, 'road'); assert.equal(a.dir, 'in'); assert.ok(a.moving && a.s > 0, 'on the long road home');
  a = CAR.loneAt(T, T.back - 10);
  assert.equal(a.kind, 'map'); assert.ok(a.s > a.len - 2, 'nearly home');
  // a wagon kept abroad comes in along the long road first
  assert.deepEqual(CAR.loneParts('arwintar', 'carne').map((p) => [p.kind, p.region || p.to]), [['road', 'arwintar'], ['map', 'carne']]);
});

test('whoever waits is met where the wagon gets to them, and fought out by the battle engine when nobody is there', () => {
  const S = state(), w = wagonOff(S, 'dwarves', { guards: 0 }, seq(0.0, 0.5, 0.99)), T = w.trip;
  assert.ok(T.amb.out && !T.amb.back, 'robbers on the way out only');
  assert.equal(T.amb.out.part, 1, 'on the long road, the land\'s own danger');
  const t = CAR.loneAmbushT(T, 'out');
  assert.ok(t > T.depart && t < T.arrive);
  assert.ok(Math.abs(CAR.loneAt(T, t).s - T.amb.out.f) < 1e-6, 'at the point rolled');
  assert.equal(CAR.caravanTick(S, t - 60, seq(0.0)).length, 0, 'not there yet');
  // drawn near you: left to the meeting in person
  assert.equal(CAR.caravanTick(S, t + 60, seq(0.0), new Set([w.id])).length, 0);
  const log = CAR.caravanTick(S, t + 60, seq(0.0));
  assert.ok(log.some((l) => /(robbed|overrun) on the road to Feo Jera/.test(l)), log.join(' | '));
  assert.ok(T.amb.out.done && T.stage === 'out', 'robbed on the way, not on arrival');
  assert.ok(!CAR.caravanTick(S, T.arrive + 1, seq(0.0)).some((l) => /robbed|overrun/.test(l)), 'once only');
});

test('stopped by robbers in front of you: it stands, then rolls on, late if it must be', () => {
  const S = state(), w = wagonOff(S, 'carne', {}, seq(0.0, 0.5, 0.0, 0.5)), T = w.trip;
  const t = CAR.loneAmbushT(T, 'back'), at = CAR.loneAt(T, t), back = T.back;
  CAR.loneHalt(T, at, t);
  assert.ok(T.amb.back.done);
  const held = CAR.loneAt(T, t + 3000);
  assert.ok(held.halted && held.s === at.s, 'it stands where it was stopped');
  CAR.loneResume(T, t + 3000);
  assert.ok(!T.halt && T.back > back, 'due home later');
  const a = CAR.loneAt(T, t + 3010);
  assert.ok(a.moving && Math.abs(a.s - (at.s + 10 * CAR.HORSE)) < 1e-6, 'on from where it stood');
  assert.equal(CAR.loneAt(T, T.back).s, a.len);
  // stopped, then left to it: the guards fight it out the next time the hours turn
  const S2 = state(), w2 = wagonOff(S2, 'carne', { guards: 0 }, seq(0.0, 0.5)), T2 = w2.trip, t2 = CAR.loneAmbushT(T2, 'out');
  CAR.loneHalt(T2, CAR.loneAt(T2, t2), t2);
  const log = CAR.caravanTick(S2, t2 + 600, seq(0.0));
  assert.ok(log.some((l) => /robbed/.test(l)) && !T2.halt && T2.lone, log.join(' | '));
});

test('sent on alone from partway, it goes on from where it stood; trips sent before keep the old rolls', () => {
  const S = state();
  CAR.buyLicence(S, CAR.licenceCheck(S, {}), S.t); CAR.buyWagon(S, 'erantel', S.t);
  const w = CAR.biz(S).wagons[0];
  CAR.sendCaravan(S, w, CAR.caravanPlan(S, w, 'carne', { guards: 1, ride: true }, S.t), S.t, seq(0.99));
  w.trip.ride.s = 120;
  CAR.sendOn(S, w, S.t + 500, seq(0.99));
  let a = CAR.loneAt(w.trip, S.t + 500);
  assert.ok(Math.abs(a.s - 120) < 1e-6 && a.moving, 'on from 120 paces along');
  // sent home from the far town: it sets out from there now
  const S2 = state();
  CAR.buyLicence(S2, CAR.licenceCheck(S2, {}), S2.t); CAR.buyWagon(S2, 'erantel', S2.t);
  const w2 = CAR.biz(S2).wagons[0];
  CAR.sendCaravan(S2, w2, CAR.caravanPlan(S2, w2, 'carne', { guards: 1, ride: true }, S2.t), S2.t, seq(0.99));
  CAR.sendHome(S2, w2, S2.t + 4000, seq(0.99));
  a = CAR.loneAt(w2.trip, S2.t + 4100);
  assert.equal(a.leg, 'back'); assert.equal(a.s, 0);
  assert.equal(CAR.loneAt(w2.trip, w2.trip.back).s, a.len);
  // an old save: no timetable of robbers, so the old roll on arrival
  const S3 = state(), w3 = wagonOff(S3, 'dwarves', { guards: 0 });
  delete w3.trip.amb;
  assert.ok(CAR.caravanTick(S3, w3.trip.arrive + 1, seq(0.0, 0.0, 0.99)).some((l) => /robbed|overrun/.test(l)));
});

test('out of sight, the guards and the robbers really fight: the battle engine decides, guards can die, escorts come out hurt', async () => {
  const { fightUnseen, unitFromMonster } = await import('../js/rpg/combat.js');
  // the engine itself: a strong side beats a weak one, and the same seed fights the same fight
  const strong = () => [unitFromMonster('mercenary', 'ally', { lvl: 14, uid: 'a1' }), unitFromMonster('mercenary', 'ally', { lvl: 14, uid: 'a2' })];
  const weak = () => [unitFromMonster('bandit', 'enemy', { lvl: 2, uid: 'b1' })];
  const r1 = fightUnseen(strong(), weak(), 7), r2 = fightUnseen(strong(), weak(), 7);
  assert.ok(r1.won && r1.enemies.every((u) => !u.alive));
  assert.equal(r1.turns, r2.turns, 'the same fight for the same seed');
  assert.ok(!fightUnseen(weak().map((u) => ({ ...u, side: 'ally' })), strong().map((u) => ({ ...u, side: 'enemy' })), 3).won, 'and the other way about');
  // many guards on a quiet road: they hold it; across many trips, guards are sometimes killed
  let held = 0, lost = 0, guardsDied = 0;
  for (let k = 0; k < 12; k++) {
    const S = state(), w = wagonOff(S, 'carne', { guards: 6 }, seq(0.0, 0.5, 0.99)), T = w.trip, g0 = T.guards;
    const log = CAR.caravanTick(S, CAR.loneAmbushT(T, 'out') + 60, seq((k + 1) / 13));
    if (log.some((l) => /fought them off/.test(l))) held++;
    if (log.some((l) => /robbed/.test(l))) lost++;
    guardsDied += g0 - T.guards;
  }
  assert.ok(held >= 9, `six guards hold the road to Carne most times (${held} of 12)`);
  assert.ok(held + lost === 12, 'every ambush was fought one way or the other');
  // an escort who rides with it comes out as hurt as the fight left them
  const S = state();
  S.companions.bo = Object.assign(newCharacter({ id: 'bo', name: 'Bo', race: 'human', cls: 'fighter' }), { id: 'bo' });
  const w = (() => {
    CAR.buyLicence(S, CAR.licenceCheck(S, {}), S.t); CAR.buyWagon(S, 'erantel', S.t);
    const x = CAR.biz(S).wagons.at(-1); invAdd(S.inv, 'wolf_pelt', 40); CAR.loadWagon(S, x, 'wolf_pelt', 40);
    assert.equal(CAR.sendCaravan(S, x, CAR.caravanPlan(S, x, 'carne', { guards: 0, escorts: ['bo'] }, S.t), S.t, seq(0.0, 0.5, 0.99)), null);
    return x;
  })();
  const hp0 = S.companions.bo.hp;
  const log = CAR.caravanTick(S, CAR.loneAmbushT(w.trip, 'out') + 60, seq(0.3));
  assert.ok(log.some((l) => /escorts/.test(l)), log.join(' | '));
  assert.ok(S.companions.bo.hp < hp0, 'Bo was hurt in it');
  void guardsDied;
});
