// The night Jaldabaoth came to the royal capital (rpg/riot.js, game/riot.js, world/reestize.js riotMeta): the wall of
// flame round the burning block, the line outside it, the demons and their captives inside it, Jaldabaoth in the
// road, and what the night is worth.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cityGenerator } from '../js/world/cities.js';
import { World } from '../js/world/world.js';
import { MONSTERS } from '../js/data/monsters.js';
import { ABILITIES } from '../js/data/abilities.js';
import { PRESETS, randomLook, RACE_LOOK } from '../js/render/models.js';
import { buildFolk } from '../js/render/folk.js';
import * as RT from '../js/rpg/riot.js';

const DAY = 86400, HOUR = 3600;
const flags = { 'capital.fire': 1 };
const world = new World(flags, cityGenerator('capital', flags)), M = world.plan.meta.riot;
const stand = (p, what) => assert.ok(world.standable(p.x, p.y, p.z), `${what} stands on ground at ${p.x},${p.y},${p.z}`);
const dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);

test('the night\'s places are real ground in the burned city: the line outside the flames, the demons and their captives inside', () => {
  assert.ok(M && M.r > 20 && M.h > 20, 'the wall of flame');
  const L = M.line;
  for (const [k, v] of Object.entries(L)) for (const p of Array.isArray(v) ? v : [v]) { stand(p, `the line (${k})`); assert.ok(dist(p, M.c) > M.r, `${k} stands outside the flames`); }
  stand(M.jal, 'Jaldabaoth'); M.maids.forEach((p, i) => stand(p, `maid ${i}`));
  assert.ok(dist(M.jal, M.c) < M.r - 4, 'he stands well inside the wall');
  for (const k of ['from', 'meet', 'to']) stand(M.momon[k], `Momon (${k})`);
  // Momon walks the East Road from the line to the demon: nothing in the way
  for (let x = M.momon.meet.x; x <= M.momon.to.x; x++) assert.ok(world.standable(x, M.momon.to.y, M.momon.to.z), `the road is open at ${x}`);
  assert.ok(dist(M.momon.to, M.jal) < 4.5, 'he stops face to face with the demon');
  for (const p of M.packs) {
    assert.ok(dist(p, M.c) < M.r - 2, `${p.id} is inside the wall`);
    assert.ok(RT.TIERS[p.tier], `${p.id} has a tier`);
    // where the pack's members stand (entities.js addPack: two by two from the home)
    for (let i = 0; i < 4; i++) stand({ x: Math.floor(p.x + (i % 2) * 1.5 - 0.5 + 0.5), y: p.y, z: Math.floor(p.z + Math.floor(i / 2) * 1.5 - 0.5 + 0.5) }, `${p.id} member ${i}`);
    assert.ok(dist(p, L.stand) > 9, `${p.id} does not fall on the line the moment you get there`);
  }
  const spots = [[0, 0], [1, 0], [0, 1], [1, 1]];
  for (const c of M.captives) {
    const g = M.packs.find((p) => p.id === c.guard);
    assert.ok(g && dist(c, g) < 7, `${c.id} is watched by ${c.guard}`);
    for (let i = 0; i < c.n; i++) stand({ x: c.x + spots[i][0], y: c.y, z: c.z + spots[i][1] }, `${c.id} captive ${i}`);
  }
});

test('the hours of the night', () => {
  const S = { t: RT.RIOT.start - HOUR };
  const at = (t) => RT.phase({ ...S, t });
  assert.equal(at(RT.RIOT.start - 1), 'before');
  assert.equal(at(RT.RIOT.start), 'fire');
  assert.equal(at(RT.RIOT.momon), 'momon');
  assert.equal(at(RT.RIOT.duel), 'duel');
  assert.equal(at(RT.RIOT.gone), 'after');
  assert.equal(at(RT.RIOT.end), 'done');
  assert.ok(RT.RIOT.start < 58 * DAY && RT.RIOT.gone > 58 * DAY, 'it spans midnight, when the rest of the world hears of it (sim/director.js capital_riot)');
  assert.equal(RT.phase({ t: RT.RIOT.momon, riot: { jal: 'beaten' } }), 'after', 'beat him yourself, and it is over early');
  assert.equal(RT.riotOn({ t: RT.RIOT.duel }), true);
  assert.equal(RT.riotOn({ t: RT.RIOT.duel, riot: { over: 1 } }), false);
});

test('demons beaten, people led out, and what the Crown pays in the morning', () => {
  const S = { t: RT.RIOT.start + HOUR, coin: 100, flags: {} };
  assert.equal(RT.packsLeft(S, M).length, M.packs.length);
  const c = M.captives[0];
  assert.equal(RT.canFree(S, M, c.id), false, 'not while the demons watching them are there');
  assert.equal(RT.free(S, M, c.id), null);
  const g = M.packs.find((p) => p.id === c.guard);
  const r = RT.packBeaten(S, M, g.id);
  assert.ok(r.rep.crown > 0 && r.karma > 0 && r.guards.includes(c.id));
  assert.equal(RT.packBeaten(S, M, g.id), null, 'a pack is beaten once');
  assert.equal(RT.packsLeft(S, M).length, M.packs.length - 1);
  assert.ok(RT.canFree(S, M, c.id));
  const f = RT.free(S, M, c.id);
  assert.equal(f.n, c.n);
  assert.equal(RT.free(S, M, c.id), null, 'led out once');
  S.t = RT.RIOT.gone;
  const m = RT.settle(S, M);
  const held = M.captives.filter((x) => x.id !== c.id).reduce((n, x) => n + x.n, 0);
  assert.equal(m.saved, c.n); assert.equal(m.taken, held, 'the rest were carried off');
  assert.equal(m.pay, RT.PAY.pack * g.tier + RT.PAY.captive * c.n);
  assert.equal(S.coin, 100 + m.pay);
  assert.equal(RT.settle(S, M), null, 'settled once');
  assert.match(RT.chronicleLine(S, 'Ilse'), /Ilse cut down a pack of demons .* brought \d+ people/);
  // indoors with the shutters closed: nothing done, nothing paid, and nothing said of you
  const T = { t: RT.RIOT.gone, coin: 0, riot: { started: 1, choice: 'shelter', beaten: [], freed: [], purse: 0 } };
  assert.equal(RT.settle(T, M).pay, 0);
  assert.equal(RT.chronicleLine(T, 'Ilse'), null);
});

test('the demons, and the demon emperor', () => {
  for (const id of ['imp', 'hell_hound', 'jaldabaoth']) {
    const m = MONSTERS[id];
    assert.ok(m && m.tags.includes('demon'), id);
    for (const a of m.abilities) assert.ok(a === 'attack' || ABILITIES[a], `${id}: ${a}`);
    assert.ok(PRESETS[m.model] || ['hell_hound'].includes(m.model), `${id} has a body`);
  }
  for (const t of Object.values(RT.TIERS)) for (const [mid, lvl] of t) assert.ok(MONSTERS[mid] && lvl > 0);
  assert.ok(MONSTERS.jaldabaoth.lvl >= 90 && MONSTERS.jaldabaoth.unique, 'nobody in the capital can fight him and live');
  // the people of the night, drawn: Jaldabaoth masked, his maids and Evileye masked, Blue Rose as women
  for (const [k, sex] of [['jaldabaoth', 'm'], ['lakyus', 'f'], ['evileye', 'f'], ['tina', 'f'], ['masked_maid', 'f']]) assert.equal(PRESETS[k].sex, sex, k);
  const draw = (k) => { const p = PRESETS[k]; const sp = randomLook('t_' + k, p.race, p); return buildFolk(sp, RACE_LOOK[p.race]); };
  for (const k of ['jaldabaoth', 'demiurge', 'masked_maid', 'evileye', 'lakyus', 'tina', 'adventurer']) assert.ok(draw(k).data, k);
  assert.equal(randomLook('x', 'human', PRESETS.evileye).faceMask, 'evileye', 'the mask is kept in the look');
});
