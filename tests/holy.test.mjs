// The story past the Sorcerer Kingdom's founding (sim/director.js empire_vassal, holy_*): the Empire made a vassal,
// and the Holy Kingdom's war with Jaldabaoth, its spans (sim/spans.js), the land itself beyond the West Road
// (data/regions.js holy, rpg/travel.js) and its front, whose fights follow the war.
import test from 'node:test';
import assert from 'node:assert/strict';
import { OVERHAUL } from './when.mjs';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { DAY, HOUR } = await import('../js/sim/time.js');
const { outcome, EVENT_BY_ID } = await import('../js/sim/director.js');
const { goingOn } = await import('../js/sim/spans.js');
const TR = await import('../js/rpg/travel.js');
const { REGIONS } = await import('../js/data/regions.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const { ITEMS } = await import('../js/data/items.js');
const { PRESETS: HUMANOID } = await import('../js/render/models.js');
const SOC = await import('../js/sim/society.js');
const { roadConf, landName } = await import('../js/world/longroad.js');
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
  return g;
}
const until = (g, t) => g.advanceTime(Math.max(0, t - g.S.t));
const HOLY = ['holy_invasion', 'holy_envoys', 'holy_aid', 'holy_fall', 'holy_return'];

// one world left alone through the war, looked at on the way
const base = makeGame();
const seen = {};
until(base, at(190));
seen.d190 = { phase: TR.frontPhase(base.S), holy: { ...base.S.nations.holy } };
until(base, at(200));
seen.d200 = { phase: TR.frontPhase(base.S), holy: { ...base.S.nations.holy }, going: goingOn(base, true).map((o) => o.id) };
until(base, at(212));
seen.d212 = goingOn(base, true).find((o) => o.id === 'sorcerer_abroad')?.text;
until(base, at(224));
seen.d224 = { abroad: goingOn(base, true).find((o) => o.id === 'sorcerer_abroad')?.text, flags: { fallen: base.S.flags['sorcerer.fallen'] } };
until(base, at(232));

test('the Empire is made a vassal, then the Holy Kingdom\'s war runs from the Wall\'s fall to Jaldabaoth\'s end, in order', () => {
  const S = base.S;
  assert.equal(outcome(S, 'empire_vassal'), 'story');
  assert.ok(S.flags['empire.vassal']);
  assert.ok(S.chronicle.some((c) => c.id === 'empire_vassal' && /vassal state of the Sorcerer Kingdom/.test(c.text)));
  let last = 0;
  for (const id of HOLY) {
    assert.equal(outcome(S, id), 'story', id);
    assert.ok(S.arcsDone[id] >= last, `${id} after the one before`);
    assert.ok(Math.abs(S.arcsDone[id] - EVENT_BY_ID[id].t) < 2 * HOUR, `${id} on its day`);
    last = S.arcsDone[id];
    assert.ok(S.chronicle.some((c) => c.id === id), `${id} in the chronicle`);
    assert.ok(S.rumors.some((r) => r.id === id), `${id} told in E-Rantel`);
  }
  assert.ok(S.chronicle.find((c) => c.id === 'holy_fall').spoiler && S.chronicle.find((c) => c.id === 'holy_return').spoiler, 'his fall and return are spoilers');
  assert.ok(S.flags['holy.freed'] && !S.flags['sorcerer.fallen'] && !S.flags['sorcerer.abroad']);
  assert.ok(!S.flags['holy.asked'], 'nobody asked for you: you never fought Jaldabaoth');
  assert.ok(!/Test/.test(S.chronicle.find((c) => c.id === 'holy_return').text), 'nor named you: you never fought there');
});

test('the Holy Kingdom is a nation: broken by the invasion, mending after; its spans open and close with the war', () => {
  assert.ok(seen.d190.holy.exists);
  assert.ok(seen.d200.holy.military <= seen.d190.holy.military - 30, 'its army broken at the Wall');
  assert.ok(seen.d200.holy.stability < seen.d190.holy.stability - 20);
  assert.ok(base.S.nations.holy.stability > seen.d200.holy.stability, 'mending once the north is free');
  assert.ok(base.S.relations['holy|sorcerer'] >= 40, 'and grateful to the Sorcerer Kingdom');
  assert.ok(seen.d200.going.includes('holy_war'));
  const W = base.S.spans.holy_war, A = base.S.spans.sorcerer_abroad;
  assert.equal(W.how, 'holy_return'); assert.equal(A.how, 'holy_return');
  assert.ok(Math.abs(W.from - base.S.arcsDone.holy_invasion) < HOUR && Math.abs(A.from - base.S.arcsDone.holy_aid) < HOUR);
  assert.match(seen.d212, /Neia Baraja/);
  assert.match(seen.d224.abroad, /fighting Jaldabaoth's army/, 'his fall is not told before you have heard of it');
  assert.equal(seen.d224.flags.fallen, 1);
  assert.deepEqual(goingOn(base, true).filter((o) => /holy|sorcerer/.test(o.id)), [], 'over when he comes back');
});

test('the front follows the war: wall raids before it, the liberation army during it, the last bands after', () => {
  assert.equal(seen.d190.phase, 'watch');
  assert.equal(seen.d200.phase, 'war');
  assert.equal(TR.frontPhase(base.S), 'after');
  const S = { flags: {} }, w = TR.frontFight(S, 14);
  S.flags['holy.war'] = 1; const x = TR.frontFight(S, 14);
  S.flags['holy.freed'] = 1; const a = TR.frontFight(S, 14);
  assert.deepEqual([w.phase, x.phase, a.phase], ['watch', 'war', 'after']);
  assert.ok(x.members.length > w.members.length && w.members.length > a.members.length, 'the war\'s fights are the biggest');
  assert.ok(x.bounty > w.bounty && w.bounty > a.bounty, 'and pay the most');
  for (const f of [w, x, a]) for (const [id, l] of f.members) { assert.ok(MONSTERS[id], id); assert.ok(l >= 5 && l <= 43); }
  S.flags['holy.asked'] = 1;
  assert.equal(TR.frontFight(S, 14).bounty, Math.round(a.bounty * 1.25), 'asked for by name: paid more');
  for (const ph of ['watch', 'war', 'after']) assert.ok(TR.FRONT_TEXT[ph].tab && TR.FRONT_TEXT[ph].go && TR.FRONT_TEXT[ph].about);
});

test('the land: down the West Road through the Kingdom, a city screen with its market, inn, rumours and front', () => {
  const R = REGIONS.holy, C = TR.CITIES.holy;
  assert.equal(R.edge, 'edge_w');
  assert.ok(TR.EDGES.edge_w.dests.includes('holy') && TR.edgeOf('holy') === 'edge_w');
  assert.equal(!!TR.CITY_MAPS.holy, OVERHAUL, 'the city screen; walked since the class tree, whose teachers live in it');
  assert.ok(C.special.includes('front'));
  for (const id of C.shop) assert.ok(ITEMS[id], id);
  assert.ok(TR.cityStock('holy').length === C.shop.length);
  assert.ok(TR.citySellPrice('holy', 'potion_healing') > 0);
  const q = TR.journeyQuote({ coin: 5000, inv: [], flags: {}, t: at(10) }, 'holy', 'coach', { party: 0, race: 'bafolk' });
  assert.deepEqual(q.problems, [], 'open to anyone who can pay, whatever their race');
  assert.equal(q.days, Math.round(R.days * TR.MODES.coach.speed));
  const conf = roadConf('holy', {});
  assert.deepEqual(conf.lands.map(([k]) => k), ['kingdom', 'kingdom', 'holy']);
  assert.equal(landName('holy'), 'the Roble Holy Kingdom');
  const amb = TR.ambushParty('holy', 10, () => 0.99);
  assert.ok(amb.members.every(([id]) => MONSTERS[id]) && /Holy Kingdom/.test(amb.title));
  // what Elmsport says follows the war
  let k = 0; const early = TR.rumoursAt('holy', at(100), () => (k++ * 0.37) % 1), late = TR.CITIES.holy.rumours.filter(([d]) => d > 190);
  assert.ok(early.every((t) => !/Jaldabaoth/.test(t)) && late.length >= 4);
  for (const id of ['bafolk_warrior', 'bafolk_archer', 'bafolk_shaman', 'bafolk_chief']) assert.ok(MONSTERS[id].tags.includes('demihuman'), id);
  if (HUMANOID) for (const id of ['bafolk_warrior', 'bafolk_chief']) assert.equal(HUMANOID[id]?.race, 'bafolk');
});

test('the envoys ask for you if Jaldabaoth withdrew from you in the capital; fight with the liberation army and it names you', () => {
  const g = makeGame();
  until(g, at(190));
  g.setFlag('jaldabaoth.beaten', 1);
  const rep = g.S.factions.holy || 0;
  until(g, at(205));
  assert.ok(g.S.flags['holy.asked']);
  assert.equal(g.S.factions.holy, rep + 10);
  assert.ok(g.S.chronicle.find((c) => c.id === 'holy_envoys').text.includes('They ask for Test too'));
  g.S.holyFront = { won: 4, lost: 0, warWon: 3 };
  until(g, at(228));
  assert.match(g.S.chronicle.find((c) => c.id === 'holy_return').text, /it names Test/);
  assert.equal(g.S.factions.holy, rep + 20);
});

test('in the Holy Kingdom when its news comes, you hear it there and then', () => {
  const g = makeGame();
  until(g, at(194));
  g.S.abroad = { region: 'holy', since: g.S.t, mode: 'coach', court: false };
  g.S.heard = {};
  until(g, at(196));
  const c = g.S.chronicle.find((x) => x.id === 'holy_invasion');
  assert.ok(c.heard && !c.seen, 'heard, not witnessed: the Wall is far to the north');
  assert.ok(g.S.heard.holy_invasion, 'the rumour too');
  assert.ok(g.S.journal.some((j) => /^Word comes to the city: Jaldabaoth leads/.test(j.text)));
  assert.ok(goingOn(g, false).some((o) => o.id === 'holy_war'), 'and the World tab knows the war is on');
  // at home, you hear of it only when the rumour reaches you
  const h = makeGame();
  until(h, at(196));
  assert.ok(!h.S.chronicle.find((x) => x.id === 'holy_invasion').heard);
});

test('what people in E-Rantel say while the Sorcerer King is away, and once word of his fall has come', () => {
  const g = makeGame();
  until(g, at(212));
  const n = Object.values(g.S.npcs).find((x) => x.place === 'erantel' && x.alive && !x.canon && !x.away);
  const away = TALK.filter((L) => L.at === 'erantel' && /sorcerer_abroad/.test(String(L.when)));
  assert.equal(away.length, 2);
  let c = talkCtx(g.S, n);
  assert.deepEqual(away.map((L) => !!L.when(c)), [true, false]);
  until(g, at(225));
  c = talkCtx(g.S, n);
  assert.deepEqual(away.map((L) => !!L.when(c)), [false, true], 'word of his fall has reached the city');
});

test('an older save gets the Holy Kingdom as a nation, its relation and its faction when loaded', () => {
  const g = makeGame();
  const S = g.S;
  delete S.nations.holy; delete S.relations['holy|sorcerer']; delete S.factions.holy;
  g.loadState(S);
  assert.ok(S.nations.holy?.exists);
  assert.equal(S.relations['holy|sorcerer'], SOC.initRelations()['holy|sorcerer']);
  assert.equal(S.factions.holy, 0);
});
