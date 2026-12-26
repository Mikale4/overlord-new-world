// Zaryusu Shasha: he comes with whoever leads a guild or a lair and stands as an Agent of the Tomb or better
// (game/dialogue.js zaryusuOptions, data/story_recruits.js), and the story of the lake goes on without him.
import test from 'node:test';
import assert from 'node:assert/strict';
import './when.mjs';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { DAY } = await import('../js/sim/time.js');
const { outcome } = await import('../js/sim/director.js');
const CHR = await import('../js/sim/chronicle.js');
const CH = await import('../js/rpg/character.js');
const C = await import('../js/rpg/combat.js');
const NZ = await import('../js/rpg/nazarick.js');
const { buildDialogue } = await import('../js/game/dialogue.js');

function makeGame({ guild = true } = {}) {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS }; g.world = new World({}); g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: true } };
  g.ui = new Proxy({ toast() {}, modalOpen: () => false }, { get: (t, k) => (k in t ? t[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {} };
  g.scenes = { start: () => false, active: null, clearActors() {}, yielded: (a, b) => b() };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} }; g.simAcc = 0; g.refreshPlayerModel = () => {}; g.autosave = () => {};
  g.newGame({ name: 'Test', sex: 'f', race: 'human', cls: 'jb_ranger', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road' });
  g.player.body.pos.x = 1000; g.player.body.pos.z = 20;
  if (guild) g.S.guild = { name: 'Red Wings', base: 'er_forsale_a', founded: 0, members: [], npcBudgetUsed: 0 };
  return g;
}
const ask = (g) => buildDialogue(g, 'npc', { npc: g.S.npcs.zaryusu, ent: null }).opts.find((o) => o.label === '"You were a traveller. Travel with me."');
const trust = (g, n = 100) => { NZ.naz(g.S).stance = 'servant'; NZ.addFavor(g.S, n); return g; };

test('not without the Tomb\'s favour, nor without a house of your own to come back to', () => {
  const g = makeGame();
  let d = ask(g).fn();
  assert.match(d.text, /90 favour/); assert.equal(d.opts.length, 1);
  trust(g, 89); d = ask(g).fn();
  assert.match(d.text, /You have 89/); assert.equal(d.opts.length, 1);
  const h = trust(makeGame({ guild: false })); d = ask(h).fn();
  assert.match(d.text, /guild or a lair/); assert.equal(d.opts.length, 1);
});

test('an Agent of the Tomb with a guild takes him along, Frost Pain in his hand', () => {
  const g = trust(makeGame()), S = g.S;
  const d = ask(g).fn();
  assert.deepEqual(d.opts.map((o) => o.label), ['Then come with me now', 'Go to the guild\'s house', 'Not yet']);
  d.opts[0].fn();
  const c = S.companions.zaryusu, n = S.npcs.zaryusu;
  assert.ok(S.party.includes('zaryusu') && n.guildNPC && S.flags['zaryusu.joined']);
  assert.equal(CH.totalLevel(c), 14);
  assert.equal(c.equip.main, 'frost_pain');
  assert.ok(S.canonGot.frost_pain);
  const u = C.unitFromChar(c, 'ally', { uid: 'zaryusu' });
  assert.ok(u.abilities.includes('icy_burst') && u.s.extra?.[0] === 'cold');
  assert.equal(ask(g), undefined, 'asked once');
  assert.ok(!CHR.sideNodes(g).some((p) => p.id === 'p:zaryusu'));
  // let go, he takes to the roads
  S.party.splice(S.party.indexOf('zaryusu'), 1); n.inParty = false;
});

test('Frost Pain already yours: he comes with a plain sword', () => {
  const g = trust(makeGame()); g.gotCanon('frost_pain');
  g.joinStory('zaryusu');
  assert.equal(g.S.companions.zaryusu.equip.main, 'longsword_steel');
});

test('after the tribes submit he can still be asked, and Cocytus lets him go', () => {
  const g = trust(makeGame()); g.S.flags['lizardmen.subjugated'] = 1;
  assert.match(ask(g).fn().text, /Cocytus-sama told me/);
});

test('the story of the lake with him gone to your guild: nobody waits for him', () => {
  const g = trust(makeGame()); g.joinStory('zaryusu');
  g.advanceTime(34 * DAY - g.S.t);
  assert.equal(outcome(g.S, 'zaryusu_duel'), 'with_you');
  assert.equal(outcome(g.S, 'lizard_first'), 'with_you');
  g.advanceTime(3 * DAY);
  assert.equal(outcome(g.S, 'lizard_second'), 'with_you');
  assert.ok(g.S.flags['lizardmen.subjugated'] && g.S.npcs.zaryusu.alive);
});

test('the Chronicle marks him once the Tomb counts you as its own', () => {
  const g = makeGame();
  assert.ok(!CHR.sideNodes(g).some((p) => p.id === 'p:zaryusu'));
  trust(g, 5);
  assert.ok(CHR.sideNodes(g).some((p) => p.id === 'p:zaryusu'));
});
