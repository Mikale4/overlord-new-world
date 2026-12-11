// Events that last (sim/spans.js): each opens when the event it starts from has happened, holds while it runs, and
// closes at its end; and what happens at the close turns on what came before.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { DAY, HOUR } = await import('../js/sim/time.js');
const { outcome, divergences } = await import('../js/sim/director.js');
const { SPANS, runSpans, goingOn, cityTrust, LEVY } = await import('../js/sim/spans.js');
const { whereabouts, facts } = await import('../js/sim/gossip.js');
const { talkCtx } = await import('../js/sim/talk.js');

const at = (d, h = 0) => d * DAY + h * HOUR;
function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Test', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road' });
  g.player.body.pos.x = 1000; g.player.body.pos.z = 20; // far from every event
  return g;
}
const until = (g, t) => g.advanceTime(Math.max(0, t - g.S.t));
const sp = (g, id) => g.S.spans?.[id];
const levied = (g) => Object.values(g.S.npcs).filter((n) => n.levy);
const katzeDead = (g) => Object.values(g.S.npcs).filter((n) => /Katze Plains, with/.test(n.deathCause || ''));

// one world left alone to day 200, looked at on the way (the runs below change one thing each)
const base = makeGame();
const seen = {};
until(base, at(14)); seen.d14 = goingOn(base, true).map((o) => o.id);
until(base, at(155));
seen.d155 = { going: goingOn(base, true).map((o) => o.id), away: levied(base).filter((n) => n.away && n.levy === 'katze').length, targets: JSON.parse(JSON.stringify(base.S.marketTargets)) };
const someMan = levied(base)[0];
seen.where = someMan && whereabouts(someMan, 12, 155);
const hollinFarmer = Object.values(base.S.npcs).find((n) => n.place === 'hollin' && n.role === 'farmer' && n.alive && !n.away);
seen.ctx = hollinFarmer && talkCtx(base.S, hollinFarmer).span('katze_levy');
until(base, at(162));
seen.d162 = { home: levied(base).filter((n) => n.levy === 'home').length, dead: katzeDead(base).length };
until(base, at(176));
seen.d176 = { left: Object.values(base.S.npcs).filter((n) => n.left === 'cession' && n.away).length, going: goingOn(base, true).map((o) => o.id) };
until(base, at(256)); // (past the Holy Kingdom's war and the Kingdom's fall too)

test('left alone, every span opens after the event it starts from and closes at its end, in order', () => {
  const S = base.S;
  for (const d of SPANS) {
    const s = sp(base, d.id);
    assert.ok(s, `${d.id} opened`);
    assert.ok(s.to != null && s.to >= s.from, `${d.id} closed`);
    assert.ok(!s.quiet, `${d.id} played out`);
    assert.ok(s.from >= S.arcsDone[d.from], `${d.id} opens after ${d.from}`);
    if (d.ends) { assert.equal(s.how, d.ends); assert.ok(Math.abs(s.to - S.arcsDone[d.ends]) < HOUR, `${d.id} closes at ${d.ends}`); }
  }
  assert.deepEqual(seen.d14, ['vampire_hunt'], 'the hunt is going on in the second week');
  assert.ok(sp(base, 'homecoming').how === 'home', 'the homecoming ends when the last man is home');
  assert.ok(sp(base, 'homecoming').to < at(160.5) + 14 * DAY);
  assert.ok(!S.flags['lake.war'], 'the lake is at peace again');
});

test('the levy takes men of the borderlands to Katze; prices climb; at the battle many die, and the rest walk home', () => {
  const L = sp(base, 'katze_levy');
  assert.ok(L.men.length >= 4, `the levy took men (${L.men.length})`);
  for (const id of L.men) {
    const n = base.S.npcs[id];
    assert.equal(n.sex, 'm'); assert.ok(LEVY.places.includes(n.place) && LEVY.roles.includes(n.role) && !n.canon, id);
  }
  assert.equal(seen.d155.away, L.men.length, 'all of them away at the camp before the battle');
  assert.ok(seen.d155.going.includes('katze_levy'));
  assert.ok(seen.d155.targets.erantel.food < 1 && seen.d155.targets.erantel.weapon < 1, 'the army buys up grain and arms');
  assert.match(seen.where, /went with the levy to the Katze Plains/);
  assert.equal(seen.ctx, true, 'what people say knows the levy is out');
  assert.equal(L.dead.length + L.back.length, L.men.length);
  assert.ok(L.dead.length > 0 && L.back.length > 0, `some die, some live (${L.dead.length}/${L.back.length})`);
  assert.equal(katzeDead(base).length, L.dead.length);
  assert.equal(seen.d162.dead, L.dead.length);
  assert.ok(seen.d162.home > 0, 'two days after the battle the living are still on the road');
  // all home by now, and in their places again
  for (const id of L.back) { const n = base.S.npcs[id]; assert.ok(n.alive && !n.away && !n.levy, `${id} home`); }
  assert.deepEqual(base.S.marketTargets.erantel, {}, 'prices settle');
  // people remember who did not come back
  const widow = Object.values(base.S.npcs).find((n) => n.alive && n.place === base.S.npcs[L.dead[0]].place && !n.away);
  assert.ok(widow);
  const f = facts(base.S, null, widow, [{ m: base.S.npcs[L.dead[0]], rel: { kind: 'neighbour' } }]);
  assert.ok(f.some((x) => /Died at the Katze Plains/.test(x.text)));
});

test('E-Rantel after the cession: people leave over the first days, and some come back when the guild is remade', () => {
  const U = sp(base, 'erantel_unrest');
  assert.equal(U.trust, 2, 'Momon ended the Dance of Death and was made adamantite for the vampire');
  assert.ok(U.leavers.length > 0);
  assert.ok(seen.d176.left > 0 && seen.d176.going.includes('erantel_unrest'));
  assert.equal(U.how, 'guild_reform');
  assert.equal(U.back.length + U.gone.length, U.leavers.filter((id) => base.S.npcs[id].alive).length);
  for (const id of U.back) assert.ok(!base.S.npcs[id].away && !base.S.npcs[id].left);
  for (const id of U.gone) assert.ok(base.S.npcs[id].away && base.S.npcs[id].left === 'gone');
  assert.ok(base.S.rumors.some((r) => r.id === 'exodus'));
  assert.ok(base.S.chronicle.some((c) => /E-Rantel settles under the Sorcerer King/.test(c.text)));
});

test('how E-Rantel takes the cession turns on the first arcs and on you', () => {
  const S = { arcsDone: { momon_ends: 1, adamantite: 2, sorcerer_kingdom: 3 }, outcomes: { momon_ends: { how: 'lesser' }, adamantite: { how: 'no_vampire' }, sorcerer_kingdom: { how: 'story', seen: true } }, factions: { erantel: 0 } };
  assert.equal(cityTrust({ S }), 0);
  S.outcomes.momon_ends.how = 'story'; assert.equal(cityTrust({ S }), 1);
  S.outcomes.adamantite.how = 'story'; assert.equal(cityTrust({ S }), 2);
  S.factions.erantel = 45; assert.equal(cityTrust({ S }), 3, 'one of its own, there when it is ceded');
  S.outcomes.sorcerer_kingdom.seen = false; assert.equal(cityTrust({ S }), 2, 'but not if you were away');
  // played: with Clementine dead before the shop, the Dance is a lesser rite and Momon ends a lesser night; with
  // nothing for him to be the hero of, more leave
  const g = makeGame();
  until(g, at(6, 12));
  g.setFlag('clementine.dead', 1);
  until(g, at(172));
  assert.equal(outcome(g.S, 'momon_ends'), 'lesser');
  assert.equal(sp(g, 'erantel_unrest').trust, 1);
  assert.match(g.S.rumors.find((r) => r.id === 'exodus').text, /whole streets/);
});

test('without Gazef Stronoff at Katze more of the levy die; without Guildmaster Ainzach fewer come back to E-Rantel', () => {
  const g = makeGame();
  until(g, at(100));
  g.npcDie('gazef', 'test');
  g.npcDie('ainzach', 'test');
  until(g, at(200));
  assert.equal(outcome(g.S, 'massacre'), 'no_gazef');
  const L = sp(g, 'katze_levy'), B = sp(base, 'katze_levy');
  assert.deepEqual(L.men, B.men, 'the same men go');
  assert.ok(L.dead.length >= B.dead.length, `more die (${L.dead.length} >= ${B.dead.length})`);
  for (const id of B.dead) assert.ok(L.dead.includes(id), 'everyone who died on the story\'s day dies on a worse one');
  assert.equal(outcome(g.S, 'guild_reform'), 'no_ainzach');
  assert.ok(divergences(g.S).some((d) => d.id === 'guild_reform' && /Ainzach was dead/.test(d.note)));
  const U = sp(g, 'erantel_unrest');
  assert.equal(U.how, 'guild_reform');
  assert.ok(U.back.length <= sp(base, 'erantel_unrest').back.length + 1);
});

test('a lord who sent men from their lands to Katze pays for it in their people\'s mood', () => {
  const g = makeGame();
  until(g, at(149));
  g.S.title = { id: 'baron', realm: 'kingdom', fiefs: ['hollin'], tax: 'normal', mood: 60, levy: null };
  until(g, at(151));
  assert.ok(g.S.title.levy, 'the muster asks the lord for the levy');
  g.S.title.levy.choice = 'men';
  until(g, at(160, 11));
  const before = g.S.title.mood;
  until(g, at(160, 16)); // the battle at noon (and no day's taxes in between)
  assert.ok(Math.abs(g.S.title.mood - Math.max(0, before - 12)) < 0.01, `mood ${before} -> ${g.S.title.mood}`);
  assert.ok(g.S.journal.some((j) => /your lands sent to Katze/.test(j.text || j)));
});

test('an older save, loaded after a span has come and gone, closes it quietly and plays nothing out', () => {
  const g = makeGame();
  until(g, at(256));
  delete g.S.spans;
  const before = JSON.stringify(Object.values(g.S.npcs).map((n) => [n.id, n.alive, !!n.away]));
  runSpans(g, g.S.t);
  for (const d of SPANS) assert.ok(g.S.spans[d.id].quiet && g.S.spans[d.id].to != null, d.id);
  assert.equal(JSON.stringify(Object.values(g.S.npcs).map((n) => [n.id, n.alive, !!n.away])), before);
  assert.deepEqual(goingOn(g, true), []);
});

test('the World tab lists what is going on only once you have heard of it (or with spoilers on)', () => {
  const g = makeGame();
  until(g, at(151));
  g.S.heard = {};
  assert.deepEqual(goingOn(g, false), []);
  assert.deepEqual(goingOn(g, true).map((o) => o.id), ['katze_levy']);
  g.S.heard.muster = g.S.t;
  const [o] = goingOn(g, false);
  assert.equal(o.id, 'katze_levy');
  assert.match(o.text, /levy has taken \d+ men/);
});
