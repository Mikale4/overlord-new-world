// The story's last events here (sim/director.js kingdom_war, kingdom_falls): the Sorcerer Kingdom's war on the
// Re-Estize Kingdom and the Kingdom's end. While the war lasts the Kingdom is shut to anyone from E-Rantel: the road,
// the capital's gates, wagons sent there (rpg/careers.js regionClosed, caravanTick; game.js shutOut, warExpel); after
// it, the Kingdom is no more.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { DAY, HOUR } = await import('../js/sim/time.js');
const { outcome, EVENT_BY_ID } = await import('../js/sim/director.js');
const { goingOn } = await import('../js/sim/spans.js');
const TR = await import('../js/rpg/travel.js');
const CAR = await import('../js/rpg/careers.js');
const { newCharacter, invAdd } = await import('../js/rpg/character.js');
const SOC = await import('../js/sim/society.js');
const { roadConf } = await import('../js/world/longroad.js');
const { talkCtx } = await import('../js/sim/talk.js');
const { TALK } = await import('../js/data/lines.js');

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
  g.enterRoad = () => { g.onRoad = true; }; // (the long road's own map is not built here)
  return g;
}
const until = (g, t) => g.advanceTime(Math.max(0, t - g.S.t));
const tick = () => new Promise((r) => setTimeout(r, 0));
const shut = (flags, dest = 'capital') => TR.journeyQuote({ coin: 5000, inv: [], flags, t: at(240) }, dest, 'coach', { party: 0 }).problems;

// one world left alone through the war, looked at on the way
const base = makeGame();
const seen = {};
until(base, at(236));
seen.d236 = { rel: base.S.relations['kingdom|sorcerer'], kingdom: { ...base.S.nations.kingdom } };
until(base, at(245));
seen.d245 = { flags: { ...base.S.flags }, going: goingOn(base, true).find((o) => o.id === 'kingdom_war'), misc: base.S.marketTargets?.erantel?.misc };
until(base, at(260));

test('the Sorcerer Kingdom goes to war with the Re-Estize Kingdom, and the Kingdom falls, in order and on their days', () => {
  const S = base.S;
  let last = 0;
  for (const id of ['kingdom_war', 'kingdom_falls']) {
    assert.equal(outcome(S, id), 'story', id);
    assert.ok(S.arcsDone[id] >= last, `${id} after the one before`);
    assert.ok(Math.abs(S.arcsDone[id] - EVENT_BY_ID[id].t) < 2 * HOUR, `${id} on its day`);
    last = S.arcsDone[id];
    assert.ok(S.chronicle.some((c) => c.id === id), `${id} in the chronicle`);
    assert.ok(S.rumors.some((r) => r.id === id), `${id} told in E-Rantel`);
  }
  assert.ok(S.chronicle.find((c) => c.id === 'kingdom_falls').spoiler, 'the end is a spoiler');
  assert.ok(seen.d245.flags['kingdom.war'] && !seen.d245.flags['kingdom.fallen']);
  assert.ok(!S.flags['kingdom.war'] && S.flags['kingdom.fallen']);
  assert.ok(seen.d236.kingdom.exists && !S.nations.kingdom.exists, 'the Kingdom is no more');
  assert.equal(S.relations['kingdom|sorcerer'], -100);
  assert.equal(SOC.relLabel(S.relations['kingdom|sorcerer']), 'At war');
});

test('the war is a span: on while it lasts, with goods from the west short in E-Rantel; over when the capital falls', () => {
  assert.ok(seen.d245.going, 'going on at day 245');
  assert.match(seen.d245.going.text, /road to the royal capital is shut/);
  assert.equal(seen.d245.misc, 0.8);
  const W = base.S.spans.kingdom_war;
  assert.equal(W.how, 'kingdom_falls');
  assert.ok(Math.abs(W.from - base.S.arcsDone.kingdom_war) < HOUR);
  assert.equal(base.S.marketTargets?.erantel?.misc, undefined, 'prices back once it is over');
  assert.ok(!goingOn(base, true).some((o) => o.id === 'kingdom_war'));
});

test('the Kingdom is shut while the war lasts and closed after it; the Holy Kingdom beyond it stays open', () => {
  assert.deepEqual(shut({}), []);
  assert.match(shut({ 'kingdom.war': 1 })[0], /at war with the Sorcerer Kingdom/);
  assert.match(shut({ 'kingdom.fallen': 1 })[0], /no more/);
  assert.deepEqual(shut({ 'kingdom.war': 1 }, 'holy'), []);
  assert.deepEqual(shut({ 'kingdom.fallen': 1 }, 'holy'), []);
  // after the fall, the Kingdom's land on the road west flies the Sorcerer Kingdom's banners
  const f = { 'erantel.sorcerer': 1, 'kingdom.fallen': 1 };
  assert.deepEqual(roadConf('holy', { 'erantel.sorcerer': 1 }).lands.map(([k]) => k), ['sorcerer', 'kingdom', 'holy']);
  assert.deepEqual(roadConf('holy', f).lands.map(([k]) => k), ['sorcerer', 'sorcerer', 'holy']);
  assert.deepEqual(roadConf('capital', f).lands.map(([k]) => k), ['sorcerer', 'sorcerer']);
});

test('a wagon sent to the royal capital before the war is turned back at its gate, cargo and all', () => {
  const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };
  const p = newCharacter({ id: 'player', name: 'Ilse', sex: 'f', race: 'human', cls: 'fighter', isPlayer: true });
  const S = { player: p, inv: [], coin: 500000, factions: SOC.initFactions(), flags: {}, markets: SOC.initMarkets(), companions: {}, party: [], made: {}, t: 230 * DAY, arcsDone: {}, quests: [] };
  CAR.buyLicence(S, CAR.licenceCheck(S, {}), S.t);
  CAR.buyWagon(S, 'erantel', S.t);
  const w = CAR.biz(S).wagons.at(-1);
  invAdd(S.inv, 'wolf_pelt', 40); CAR.loadWagon(S, w, 'wolf_pelt', 40);
  assert.equal(CAR.sendCaravan(S, w, CAR.caravanPlan(S, w, 'capital', { guards: 0 }, S.t), S.t, seq(0.99)), null);
  const T = w.trip, coin = S.coin;
  S.flags['kingdom.war'] = 1;
  const log = CAR.caravanTick(S, T.arrive + 60, seq(0.99));
  assert.ok(log.some((l) => /shut against it, and turns for home with its cargo unsold/.test(l)), log.join(' | '));
  assert.equal(T.stage, 'back');
  assert.equal(w.cargo.reduce((a, c) => a + c.n, 0), 40, 'nothing sold');
  CAR.caravanTick(S, T.back + 60, seq(0.99));
  assert.equal(w.trip, null, 'home');
  assert.equal(S.coin, coin, 'and nothing earned');
  assert.equal(w.cargo.reduce((a, c) => a + c.n, 0), 40);
});

test('in the royal capital when war comes, you are put out of it, on foot along the road home', () => {
  const g = makeGame();
  until(g, at(237));
  g.S.abroad = { region: 'capital', since: g.S.t, mode: 'coach', court: false };
  until(g, at(239));
  const c = g.S.chronicle.find((x) => x.id === 'kingdom_war');
  assert.ok(c.heard, 'you hear of the war where you are');
  g.city = { region: 'capital', gen: { regionName: () => 'the plaza' } };
  g.mode = 'explore';
  g.cityPeriodic();
  assert.equal(g.S.abroad, null);
  assert.equal(g.S.road.region, 'capital');
  assert.ok(g.S.road.home && g.onRoad, 'on the road home');
  assert.ok(g.S.journal.some((j) => /putting everyone from E-Rantel out of the royal capital/.test(j.text)));
});

test('reaching the capital after the war has begun: turned back at its gates, by coach if you can pay, else on foot', async () => {
  const g = makeGame();
  until(g, at(239));
  g.S.coin = 5000;
  g.arriveAbroad('capital', 'coach');
  assert.ok(g.S.journal.some((j) => /turned back at the gates of/.test(j.text)));
  await tick();
  assert.equal(g.S.abroad, null);
  assert.ok(g.S.road.home && g.S.road.coach, 'on the coach home');
  const h = makeGame();
  until(h, at(239));
  h.S.coin = 0;
  h.arriveAbroad('capital', 'coach');
  await tick();
  assert.ok(h.S.road.home && !h.S.road.coach, 'no fare: on foot');
  // the Empire's border was never shut by this war
  const e = makeGame();
  until(e, at(239));
  e.enterCity = () => {};
  e.arriveAbroad('arwintar', 'coach');
  assert.equal(e.S.abroad.region, 'arwintar');
});

test('a title of the Kingdom outlives it: kept, and marked as of a kingdom that is no more', () => {
  const g = makeGame();
  until(g, at(250));
  g.S.title = { id: 'knight', realm: 'kingdom', fiefs: [], since: g.S.t };
  until(g, at(253));
  assert.ok(g.S.journal.some((j) => /You are still Dame Test, Knight, but of a kingdom that no longer exists/.test(j.text)));
});

test('what people say while the war lasts, and once word of the fall has come', () => {
  const g = makeGame();
  until(g, at(245));
  const n = Object.values(g.S.npcs).find((x) => x.place === 'erantel' && x.alive && !x.canon && !x.away);
  const lines = TALK.filter((L) => Array.isArray(L.at) && L.at.includes('erantel') && /kingdom_war/.test(String(L.when)));
  assert.equal(lines.length, 2);
  let c = talkCtx(g.S, n);
  assert.deepEqual(lines.map((L) => !!L.when(c)), [true, false]);
  until(g, at(256));
  c = talkCtx(g.S, n);
  assert.deepEqual(lines.map((L) => !!L.when(c)), [false, true]);
  // and abroad: every land the story reaches hears of it, by day
  for (const city of ['arwintar', 'theocracy', 'argland', 'dwarves', 'holy']) assert.ok(TR.CITIES[city].rumours.some(([d, t]) => d >= 252 && /Re-Estize/.test(t)), city);
});

// (owner's rule: build the story up to the fall) Why the war comes, the Royal Army's end, and what the fall does to
// the people of the story: Brain (unless ever yours), Climb, King Ramposa III, Renner, Blue Rose; and before it, the
// Imperial Palace's day (Nazami Enec) and Gazef at Katze. The ladder's house teams follow them (game/pghouse.js).
test('the war\'s story: the caravan, the plains, the fall; and the house teams as the world has them after', async () => {
  const S = base.S, { houseTeam } = await import('../js/game/pghouse.js');
  let last = 0;
  for (const id of ['palace_visit', 'caravan_attacked', 'kingdom_war', 'royal_army', 'kingdom_falls']) {
    assert.ok(outcome(S, id) != null, id);
    const c = S.chronicle.find((x) => x.id === id);
    assert.ok(c && c.t >= last, `${id} in order`); last = c.t;
  }
  assert.match(S.chronicle.find((x) => x.id === 'palace_visit').text, /Aura and Mare.*Nazami Enec/);
  assert.match(S.chronicle.find((x) => x.id === 'royal_army').text, /400,000.*King Regent Zanac.*under an hour/);
  const fall = S.chronicle.find((x) => x.id === 'kingdom_falls').text;
  assert.match(fall, /Brain Unglaus makes a last stand against the Floor Guardian Cocytus/);
  assert.match(fall, /Renner kills her father, King Ramposa III/);
  assert.match(fall, /only Ro-Lente Castle is left standing/);
  for (const f of ['nazami.dead', 'zanac.dead', 'ramposa.dead', 'renner.taken', 'brain.dead', 'climb.dead', 'gazef.dead', 'kingdom.fallen']) assert.ok(S.flags[f], f);
  assert.equal(S.npcs.gazef.alive, false);
  // the teams: Gazef's knights disbanded with him; the Four Imperial Knights three; the Six Arms gone; Sebas with two
  // maids in Brain's and Climb's places; Darkness as it was
  assert.ok(houseTeam('kings_blades', S).empty);
  assert.equal(houseTeam('four_knights', S).chars.length, 3);
  assert.ok(houseTeam('six_arms', S).empty);
  const sb = houseTeam('capital_raid', S);
  assert.deepEqual([sb.mons.length + sb.chars.length, sb.fell.length, sb.stood.length], [4, 2, 2]);
  const D = houseTeam('darkness', S);
  assert.equal(D.mons.length + D.chars.length, 4);
});

test('Brain lives through the fall if he was ever in your guild: he was not there', () => {
  const g = makeGame();
  until(g, at(251));
  g.setFlag('brain.joined', 1);
  until(g, at(253));
  assert.ok(!g.S.flags['brain.dead']);
  assert.doesNotMatch(g.S.chronicle.find((x) => x.id === 'kingdom_falls').text, /Brain/);
});
