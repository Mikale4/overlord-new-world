// After the Kingdom's fall (sim/director.js refugee_road, elf_war, elf_journey, elf_king_dies; game/scenes.js
// s_refugee_road; rpg/war.js STORY.refugees): the refugees on the West Road (this game's own), and the Theocracy's war
// on the elves with the Sorcerer King's journey and the Elf King's death (the books, volumes 15 and 16), told.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { DAY, HOUR } = await import('../js/sim/time.js');
const { outcome, EVENT_BY_ID } = await import('../js/sim/director.js');
const WAR = await import('../js/rpg/war.js');
const { unitFromMonster, gridFromWorld } = await import('../js/rpg/combat.js');
const { TURNS } = await import('../js/rpg/milestones.js');
const { PRESETS } = await import('../js/render/models.js');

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
  g.player.body.pos.x = 1000; g.player.body.pos.z = 20;
  return g;
}
const until = (g, t) => g.advanceTime(Math.max(0, t - g.S.t));
// one world run to the days after the fall, copied for each way it can go
const base = makeGame();
until(base, at(255));
const SAVE = base.serialize();
const fromBase = () => { const g = makeGame(); g.loadState(JSON.parse(SAVE)); g.player.body.pos.x = 1000; g.player.body.pos.z = 20; return g; };

test('after the fall: the refugees robbed, then the Theocracy\'s war on the elves, the journey and the Elf King\'s death, in order', () => {
  const g = fromBase();
  assert.ok(g.S.flags['kingdom.fallen'], 'the Kingdom has fallen by day 255');
  until(g, at(282));
  for (const id of ['refugee_road', 'elf_war', 'elf_journey', 'elf_king_dies']) assert.equal(outcome(g.S, id), 'story', id);
  const ch = (id) => g.S.chronicle.find((c) => c.id === id)?.text || '';
  assert.match(ch('refugee_road'), /with nothing/);
  assert.match(ch('elf_war'), /Slane Theocracy/);
  assert.match(ch('elf_journey'), /Aura and Mare/);
  assert.match(ch('elf_king_dies'), /Antilene/);
  assert.match(ch('elf_king_dies'), /Decem Hougan/);
  assert.ok(g.S.flags['elfking.dead'] && !g.S.flags['ainz.journey'] && !g.S.flags['refugees.safe']);
  assert.ok(g.S.relations['theocracy|sorcerer'] <= -10);
  for (const id of ['elf_war', 'elf_journey', 'elf_king_dies']) assert.ok(!EVENT_BY_ID[id].scene && !EVENT_BY_ID[id].live, `${id} is told, not shown`);
});

test('breaking the robbers brings the column in, and the chronicle says so', () => {
  const g = fromBase();
  g.S.flags['refugees.safe'] = 1;
  until(g, at(257));
  assert.match(g.S.chronicle.find((c) => c.id === 'refugee_road').text, /breaks them/);
  assert.ok(Object.values(TURNS).some((T) => T.flags?.includes('refugees.safe')));
});

test('the fight on the road: the column and the robbers on open ground, and the event put to you', () => {
  const g = fromBase();
  const def = WAR.fieldDef('refugees', g.S);
  for (const P of [5, 40, 80]) {
    const F = WAR.forces(def, P, (m, s, o) => unitFromMonster(m, s, o));
    assert.ok(F.ally.length >= 4 && F.enemy.length >= 6, `at ${P}`);
    assert.ok(F.enemy.every((u) => u.lvl <= 30), 'robbers stay robbers');
  }
  const w = new World({}), f = def.field, G = gridFromWorld(w, f.x, f.z, w.surfaceY(f.x, f.z), 25, 19);
  let bl = 0; for (let i = 0; i < G.w * G.h; i++) bl += G.blocked[i] ? 1 : 0;
  assert.ok(bl < 8, `${bl} blocked`);
  const EV = EVENT_BY_ID.refugee_road;
  assert.ok(EV.live && EV.scene === 'refugee_road');
  assert.equal(EV.involves(g), null);
  g.S.rank = 'silver';
  assert.match(EV.involves(g), /escorts/);
  const L = EV.live(g, null);
  for (const b of L.beats) for (const [, preset] of b.put || []) assert.ok(preset === 'wagon' || PRESETS[preset], preset);
  const keys = new Set(L.beats.flatMap((b) => (b.put || []).map((p) => p[0]))), dropped = new Set(L.beats.flatMap((b) => b.drop || []));
  for (const k of keys) assert.ok(dropped.has(k), `${k} goes when it is over`);
});
