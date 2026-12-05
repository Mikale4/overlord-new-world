// The Forty-One (data/guild_members.js): as in the story, none of the guild but Ainz is in this world. They appear
// nowhere in the game: no camp, no figure, no homecoming, no light under their doors. The Tomb's people talk about
// them, and the records of who made whom name them, and that is all.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
globalThis.document ||= {}; globalThis.window ||= { addEventListener() {} };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const NZ = await import('../js/rpg/nazarick.js');
const { MEMBERS, MEMBER, GUILD_SIZE } = await import('../js/data/guild_members.js');
const { buildDialogue } = await import('../js/game/dialogue.js');
const { DAY } = await import('../js/sim/time.js');

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), packs: [], clear() {}, remove() {}, witnesses: () => [], seesCrime: () => true, syncCompanions() {}, removePack() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'road' });
  g.mode = 'explore';
  return g;
}

test('what the game keeps of them: a name, a title, who they made, and a few words, to be talked about', () => {
  assert.equal(MEMBERS.length, 20, 'the members this game could confirm a name for');
  assert.ok(MEMBERS.length < GUILD_SIZE);
  for (const m of MEMBERS) {
    assert.ok(m.name && m.title && m.desc, m.id);
    assert.deepEqual(Object.keys(m).sort(), ['desc', 'id', 'made', 'name', 'title'], `${m.id}: nothing about being on the road`);
    assert.equal(MEMBER[m.id], m);
  }
  // the code that put them in the world is gone
  for (const f of ['../js/rpg/supreme.js', '../js/render/camp.js']) assert.ok(!existsSync(new URL(f, import.meta.url)), f);
  for (const f of ['game.js', 'entities.js', 'dialogue.js', 'ninth.js']) {
    const src = readFileSync(new URL(`../js/game/${f}`, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /guildCamp|syncCamps|supremeDaily|campTell|campHelp|homeSoFar/, f);
  }
});

test('the days go by and none of them turns up: no camp, no news, no homecoming', () => {
  const g = makeGame(), S = g.S;
  NZ.naz(S).stance = 'servant'; // a friend of the Tomb would have heard
  for (let d = 1; d <= 120; d++) { S.t = d * DAY; g.daily(d); }
  assert.equal(S.supreme, undefined);
  const names = new RegExp(MEMBERS.map((m) => m.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'));
  for (const j of S.journal) assert.doesNotMatch(j.text || j, /Forty-One ha(s|ve) come home|has reached the Great Tomb/, 'no news of a homecoming');
  for (const j of S.journal) assert.doesNotMatch(j.text || j, names, 'none of them is met or heard of');
  assert.ok(!(S.rumors || []).some((r) => /^supreme_/.test(r.id) || /hood up has made camp/.test(r.text)), 'no camps on the road');
  assert.ok(!g.entities.list.some((e) => e.guildCamp), 'and nothing of theirs stands in the world');
});

test('Lupusregina talks about them: who they were, all of them gone but Ainz', () => {
  const g = makeGame(), S = g.S;
  NZ.naz(S).stance = 'servant';
  let node = buildDialogue(g, 'npc', { npc: S.npcs.lupusregina }).opts.find((o) => /Supreme Beings/.test(o.label)).fn();
  assert.match(node.text, /only Lord Ainz was left/);
  const asked = [];
  for (let page = 0; page < 5; page++) {
    for (const o of node.opts.filter((x) => MEMBER[MEMBERS.find((m) => m.name === x.label)?.id])) {
      const r = o.fn();
      assert.ok(r.text.includes(MEMBERS.find((m) => m.name === o.label).desc));
      asked.push(o.label);
    }
    const more = node.opts.find((o) => /Others/.test(o.label));
    if (!more) break;
    node = more.fn();
  }
  assert.deepEqual(asked.sort(), MEMBERS.map((m) => m.name).sort(), 'she can tell you about every one of them');
  // a stranger to the Tomb hears none of it
  const h = makeGame();
  assert.ok(!buildDialogue(h, 'npc', { npc: h.S.npcs.lupusregina }).opts.some((o) => /Supreme Beings/.test(o.label)));
});
