// Where there is a law to break (rpg/law.js; the owner: "not every area has guards or a system where wanted matters"):
// a price on your head only where a watch would collect it; Carne Village's dead cost you the Tomb's favour, or make it
// your enemy; Hollin Hamlet's are on your conscience and nothing else.
import test from 'node:test';
import assert from 'node:assert/strict';
import { OVERHAUL } from './when.mjs';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { cityGenerator } = await import('../js/world/cities.js');
const { buildCityRoster } = await import('../js/sim/cityfolk.js');
const { buildRoster } = await import('../js/sim/npcs.js');
const { startNPCFight } = await import('../js/game/dialogue.js');
const { GUARD_ROLES } = await import('../js/game/entities.js');
const NZ = await import('../js/rpg/nazarick.js');
const LAW = await import('../js/rpg/law.js');
const { CARNE_FAVOR } = await import('../js/rpg/wards.js');

function makeGame(at = 'carne') {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS }; g.world = new World({}); g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: false } };
  g.toasts = []; g.jailed = 0;
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => g.eyes, seesCrime: () => true, raiseCry() {}, syncCompanions() {}, removePack() {}, respawnNPC() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } }; g.input = { clearMove() {} }; g.simAcc = 0; g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Test', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road' });
  g.autosave = () => {}; g.placeAt = () => at; g.jail = () => { g.jailed++; };
  // a neighbour who sees everything
  g.eyes = [{ npcId: Object.values(g.S.npcs).find((n) => n.place === at && !['enri', 'nemu'].includes(n.id))?.id }];
  g.startBattle = (o) => { g.fight = o; };
  return g;
}
// Attacked, and killed (or you are beaten): the fight's own ending (game/dialogue.js startNPCFight)
const kill = (g, id) => { const n = g.S.npcs[id]; startNPCFight(g, [n], n.place, 'attacked'); g.fight.onEnd({ state: 'victory' }, { units: g.fight.enemies.map((u) => ({ ...u, alive: false })) }); };
const someone = (g, place) => Object.values(g.S.npcs).find((n) => n.place === place && n.alive && !n.canon && ['villager', 'farmer'].includes(n.role) && !g.eyes.some((e) => e.npcId === n.id));

test('there is a law exactly where there are guards', () => {
  const guards = new Set(), all = new Set();
  const add = (r) => { for (const n of Object.values(r)) { all.add(n.place); if (GUARD_ROLES.has(n.role)) guards.add(n.place); } };
  add(buildRoster(new World({}).plan, 1));
  for (const c of ['capital', 'arwintar', 'argland', 'dwarves', 'theocracy', 'holy']) add(buildCityRoster(new World({}, cityGenerator(c)).plan, c, 1));
  assert.deepEqual([...all].filter(LAW.lawful).sort(), [...guards].sort());
  assert.ok(!LAW.lawful('carne') && !LAW.lawful('hollin') && LAW.lawful('erantel'));
});

test('Hollin Hamlet: a killing costs karma, and no wanted level, no standing, no favour', () => {
  const g = makeGame('hollin'), S = g.S, f = JSON.stringify(S.factions), v = someone(g, 'hollin');
  Object.assign(NZ.naz(S), { stance: 'servant', favor: 100 });
  kill(g, v.id);
  assert.equal(v.alive, false);
  assert.ok(S.player.karma <= -60, 'karma');
  assert.deepEqual([S.bounty, S.crimes.length, JSON.stringify(S.factions), NZ.naz(S).favor, NZ.naz(S).stance], [{}, 0, f, 100, 'servant']);
  assert.equal(g.wantedHere(), null);
  // and beaten by them, there is no cell to be put in
  const w = someone(g, 'hollin'); startNPCFight(g, [w], 'hollin', 'attacked'); g.fight.onEnd({ state: 'defeat' }, { units: [] });
  assert.equal(g.jailed, 0);
});

test('Carne Village: no wanted level; each of its dead costs you favour with the Tomb, and its people of the story make it your enemy', () => {
  const g = makeGame('carne'), S = g.S, N = NZ.naz(S), v = someone(g, 'carne');
  Object.assign(N, { stance: 'servant', favor: 100 });
  kill(g, v.id);
  assert.deepEqual([S.bounty, N.favor, N.stance], [{}, 100 - CARNE_FAVOR, 'servant']);
  assert.ok(S.journal.some((j) => /costs you favour with Nazarick/.test(j.text)));
  kill(g, someone(g, 'carne').id); kill(g, someone(g, 'carne').id); kill(g, someone(g, 'carne').id);
  assert.deepEqual([N.favor, N.stance], [0, 'servant'], 'never below nothing');
  for (const id of ['enri', 'nemu', 'nfirea', 'lizzie', 'lupusregina']) {
    const h = makeGame('carne'), n = h.S.npcs[id];
    assert.ok(n, id); Object.assign(NZ.naz(h.S), { stance: 'servant', favor: 100 });
    n.place = 'carne'; n.away = false;
    kill(h, id);
    if (OVERHAUL && ['nfirea', 'lizzie'].includes(id)) { assert.ok(n.alive !== false && NZ.naz(h.S).stance === 'servant', `${id} teaches a class: beaten, never killed`); continue; }
    assert.deepEqual([NZ.naz(h.S).stance, h.S.bounty], ['enemy', {}], id);
  }
});

test('E-Rantel and the cities: as it always was', () => {
  const g = makeGame('erantel'), S = g.S, v = someone(g, 'erantel');
  kill(g, v.id);
  assert.ok(S.bounty.erantel >= 250 && S.crimes.some((c) => c.kind === 'murder' && c.place === 'erantel'));
  assert.deepEqual(g.wantedHere(), { place: 'erantel', monster: false });
  startNPCFight(g, [someone(g, 'erantel')], 'erantel', 'attacked'); g.fight.onEnd({ state: 'defeat' }, { units: [] });
  assert.equal(g.jailed, 1);
  // an older save with a price on your head where nobody would collect it
  S.bounty.carne = 300; S.bounty.hollin = 40; LAW.tidy(S);
  assert.deepEqual(Object.keys(S.bounty), ['erantel']);
});
