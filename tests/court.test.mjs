// Audiences at court (rpg/court.js, game/court.js): the throne rooms of the Valencia Palace in Re-Estize and the
// Imperial Palace in Arwintar are real rooms behind gates that open only for someone the ruler will receive; who
// that is, when, and what can come of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cityGenerator } from '../js/world/cities.js';
import { World } from '../js/world/world.js';
import { findPath } from '../js/game/physics.js';
import { B } from '../js/data/blocks.js';
import { buildCityRoster } from '../js/sim/cityfolk.js';
import { PRESETS } from '../js/render/models.js';
import * as CT from '../js/rpg/court.js';
import { newCharacter, addClassLevel, gainXP } from '../js/rpg/character.js';
import { initFactions } from '../js/sim/society.js';

const DAY = 86400, HOUR = 3600;
function state(lvl = 1, o = {}) {
  const p = newCharacter({ id: 'player', name: 'Ilse', sex: 'f', race: 'human', cls: 'fighter', isPlayer: true });
  for (let i = 1; i < lvl; i++) { gainXP(p, 1e6); addClassLevel(p, 'fighter'); }
  p.pendingLevels = 0;
  return { player: p, inv: [], coin: o.coin ?? 1000, factions: initFactions(), flags: {}, npcs: {}, t: o.t ?? 20 * DAY + 10 * HOUR, arcsDone: {}, abroad: { region: o.region || 'capital' }, quests: [] };
}

for (const region of ['capital', 'arwintar']) {
  test(`${region}: the throne room is a real room, shut until an audience opens its gates`, () => {
    const world = new World({}, cityGenerator(region, {})), M = world.plan.meta.court;
    assert.ok(M && M.gates.length >= 12, 'the gates and doors that open for an audience');
    for (const c of M.gates) assert.equal(world.getBlock(c.x, c.y, c.z), c.b, `shut at ${c.x},${c.y},${c.z}`);
    const T = M.throne;
    assert.equal(world.getBlock(T.x, T.y, T.z), region === 'capital' ? B.WOOL_RED : B.WOOL_BLUE, 'the seat of the throne');
    assert.equal(world.getBlock(T.x, T.y + 1, T.z), 0, 'room to sit on it');
    assert.ok(world.isSolid(T.x, T.y + 1, T.z - 1), 'its back');
    const F = M.foot, U = M.usher, go = () => !!findPath(world, U.x, U.y, U.z, F.x, F.y, F.z, 60000)?.complete;
    assert.ok(world.standable(F.x, F.y, F.z) && world.standable(U.x, U.y, U.z));
    assert.equal(go(), false, 'with the gates shut there is no way in');
    for (const c of M.gates) world.setBlock(c.x, c.y, c.z, 0, false);
    assert.ok(go(), 'with them open you can walk from the gate to the foot of the dais');
    for (const q of M.path) assert.ok(world.surfaceY(q.x, q.z, F.y, 2, 2) != null, `the guard can walk ${q.x},${q.z}`);
    const sp = M.spots;
    for (const s of [...sp.guards, ...sp.nobles, ...Object.values(sp).filter((v) => !Array.isArray(v))]) assert.ok(world.standable(s.x, s.y, s.z), `a place to stand at ${s.x},${s.y},${s.z}`);
    assert.ok(world.standable(M.out.x, M.out.y, M.out.z), 'and a place outside the gate to be shown out to');
    assert.ok(F.z > M.stepZ + 1, 'the foot of the dais is below its step');
    for (const c of M.gates) world.setBlock(c.x, c.y, c.z, c.b, false);
    assert.equal(go(), false, 'shut again');
  });
}

test('the Chamberlain in Re-Estize and the Palace Secretary in Arwintar keep the lists', () => {
  for (const [region, id] of [['capital', 'cap_chamberlain'], ['arwintar', 'arw_secretary']]) {
    const world = new World({}, cityGenerator(region, {})), n = buildCityRoster(world.plan, region)[id];
    assert.ok(n && n.venue === 'court', id);
    const w = n.workAt;
    assert.ok(world.standable(w.x, w.y, w.z), `${id} stands somewhere`);
  }
});

test('who the King receives, and when', () => {
  const S = state(6);
  assert.ok(CT.audienceCheck(S, 'capital').some((p) => /nobles of the Kingdom/.test(p)), 'a commoner nobody knows is not received');
  S.title = { id: 'knight', realm: 'kingdom' };
  assert.deepEqual(CT.audienceCheck(S, 'capital'), []);
  assert.ok(CT.audienceCheck({ ...S, t: 21 * DAY + 7 * HOUR }, 'capital').some((p) => /receives from/.test(p)), 'by day only');
  assert.ok(CT.audienceCheck({ ...S, coin: 100 }, 'capital').some((p) => /300c/.test(p)), 'gifts');
  const R = state(6); R.factions.crown = 30;
  assert.deepEqual(CT.audienceCheck(R, 'capital'), [], 'the Crown\'s friends are received');
  assert.deepEqual(CT.audienceCheck(state(6), 'capital', { rank: CT.MITHRIL }), [], 'and mithril adventurers');
  assert.ok(CT.audienceCheck(R, 'capital', { exposed: 0.8, acceptance: 'hostile' }).some((p) => /guards will not/.test(p)), 'not a monster the Kingdom knows for one');
  CT.grant(S, 'capital');
  assert.equal(S.coin, 700);
  assert.ok(CT.audienceCheck(S, 'capital').some((p) => /this visit/.test(p)));
  S.abroad = { region: 'capital' }; S.t += 3 * DAY;
  assert.ok(CT.audienceCheck(S, 'capital').some((p) => /so soon/.test(p)), 'not twice in a week');
  S.t += 5 * DAY;
  assert.deepEqual(CT.audienceCheck(S, 'capital'), []);
});

test('who the Emperor receives: ability, friends of the Empire, and anyone who has seen the Tomb; no gifts', () => {
  const S = state(6, { coin: 0, region: 'arwintar' });
  assert.ok(CT.audienceCheck(S, 'arwintar').some((p) => /real ability/.test(p)));
  S.title = { id: 'knight', realm: 'kingdom' };
  assert.ok(CT.audienceCheck(S, 'arwintar').length, 'a title alone is nothing to him');
  S.flags['nazarick.seen'] = 1;
  assert.deepEqual(CT.audienceCheck(S, 'arwintar'), [], 'he wants to hear about the Tomb, and takes no money for it');
  assert.deepEqual(CT.audienceCheck(state(20, { region: 'arwintar' }), 'arwintar'), [], 'level 20');
  CT.grant(S, 'arwintar');
  assert.equal(S.coin, 0);
});

test('what you can ask for, and what comes of it', () => {
  const S = state(6, { coin: 5000 }); S.factions.crown = 55;
  const ctx = { rank: 0, now: S.t };
  let asks = CT.petitions(S, 'capital', ctx);
  const t = asks.find((a) => a.id === 'title');
  assert.ok(t && t.ready && t.title === 'knight', 'knighted in person when you qualify');
  assert.ok(asks.some((a) => a.id === 'reward') && asks.some((a) => a.id === 'swear') && !asks.some((a) => a.id === 'tomb'));
  let res = CT.settle(S, CT.answer(S, 'capital', 'title', { ctx }));
  assert.equal(S.title.id, 'knight'); assert.equal(S.coin, 2500, 'the patent fee');
  // a petition already paid for is granted in the hall instead, without paying twice
  const P = state(11, { coin: 40000 }); P.factions.crown = 60; P.title = { id: 'knight', realm: 'kingdom', since: 0, fiefs: [] }; P.petition = { id: 'baron', route: 'merit', realm: 'kingdom', due: P.t + 6 * DAY };
  res = CT.answer(P, 'capital', 'title', { ctx: { now: P.t } });
  assert.equal(res.title, 'baron'); assert.equal(res.coin, 0);
  CT.settle(P, res);
  assert.equal(P.title.id, 'baron'); assert.equal(P.petition, null); assert.equal(P.coin, 40000);
  // the Tomb's secrets: told once, paid for, and the Tomb hears of it if you work for it
  S.flags['ainz.met'] = 1;
  assert.ok(CT.petitions(S, 'arwintar').some((a) => a.id === 'tomb'));
  res = CT.answer(S, 'arwintar', 'tomb', { friendly: true });
  assert.ok(res.naz && res.rep.nazarick < 0 && res.rep.empire > 0 && res.coin === 1200);
  CT.settle(S, res);
  assert.ok(!CT.petitions(S, 'arwintar').some((a) => a.id === 'tomb'), 'once');
  assert.ok(CT.petitions(S, 'capital').some((a) => a.id === 'tomb'), 'the King has not heard it yet');
  S.arcsDone.ultimatum = 140 * DAY;
  assert.equal(CT.tombPrice(S, 'arwintar'), 2400, 'worth more to him once he has been there himself');
  // a reward for service, once a month
  res = CT.settle(S, CT.answer(S, 'capital', 'reward'));
  assert.ok(res.coin > 0 && !CT.petitions(S, 'capital').some((a) => a.id === 'reward'));
  S.t += 31 * DAY;
  assert.ok(CT.petitions(S, 'capital').some((a) => a.id === 'reward'));
});

test('who stands at court follows the story', () => {
  const S = state(6);
  assert.ok(CT.gazefAlive(S) && CT.fluderAtCourt(S));
  S.arcsDone.ultimatum = 140 * DAY;
  assert.ok(!CT.fluderAtCourt(S), 'Fluder is gone from the Emperor\'s side after the visit to the Tomb');
  S.arcsDone.massacre = 160 * DAY;
  assert.ok(!CT.gazefAlive(S), 'Gazef dies at the Katze Plains');
  S.arcsDone = {}; S.npcs.gazef = { alive: false };
  assert.ok(!CT.gazefAlive(S), 'or before, if someone killed him');
  for (const [k, sex] of [['ramposa', 'm'], ['jircniv', 'm'], ['fluder', 'm'], ['baziwood', 'm'], ['nimble', 'm'], ['renner', 'f']]) assert.equal(PRESETS[k].sex, sex, k);
});
