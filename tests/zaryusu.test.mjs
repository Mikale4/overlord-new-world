// Zaryusu Shasha: he comes with whoever leads a guild or a lair and has won his trust, before the tribes submit to the
// Tomb and never after (game/dialogue.js zaryusuOptions, data/story_recruits.js); the story of the lake goes on without him.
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
const { buildDialogue, ZARYUSU_TRUST } = await import('../js/game/dialogue.js');
const { CONVOS } = await import('../js/data/convos.js');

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
const trust = (g, n = ZARYUSU_TRUST) => { g.S.npcs.zaryusu.trust = n; return g; };

test('not a stranger, nor without a house of your own to come back to; the Tomb has no say in it', () => {
  const g = makeGame();
  NZ.naz(g.S).stance = 'servant'; NZ.addFavor(g.S, 500);
  let d = ask(g).fn();
  assert.match(d.text, /0 of 30 trust/); assert.equal(d.opts.length, 1);
  trust(g, 29); d = ask(g).fn();
  assert.match(d.text, /29 of 30/); assert.equal(d.opts.length, 1);
  const h = trust(makeGame({ guild: false })); d = ask(h).fn();
  assert.match(d.text, /guild or a lair/); assert.equal(d.opts.length, 1);
});

test('talking with him is the way to his trust', () => {
  let sum = 0;
  for (const N of Object.values(CONVOS.zaryusu.nodes)) for (const o of N.opts) sum += o.trust || 0;
  assert.equal(sum, 22); // the rest: gifts, 2 each
});

test('trusted, and with a guild of your own, you take him along, Frost Pain in his hand', () => {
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

test('once the tribes have submitted he cannot be asked, however well you stand; Zenberu never can', () => {
  const g = trust(makeGame(), 100), S = g.S;
  S.flags['zenberu.beaten'] = 1;
  S.npcs.zenberu.trust = S.npcs.zenberu.aff = 100;
  const zen = () => buildDialogue(g, 'npc', { npc: S.npcs.zenberu, ent: null }).opts.find((o) => /come with|with my guild|join/i.test(o.label));
  assert.ok(!zen() && ask(g).fn().opts.length === 3);
  NZ.naz(S).stance = 'servant'; NZ.addFavor(S, 500);
  S.flags['lizardmen.subjugated'] = 1;
  assert.ok(!zen());
  const d = ask(g).fn();
  assert.match(d.text, /serve the Great Tomb of Nazarick now/); assert.equal(d.opts.length, 1);
  assert.ok(!CHR.sideNodes(g).some((p) => p.id === 'p:zaryusu' || p.id === 'p:zenberu'));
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

test('the Chronicle marks him, and says how long there is', () => {
  const p = CHR.sideNodes(makeGame()).find((x) => x.id === 'p:zaryusu');
  assert.match(p.what, /trust \(30\).*until the undead take the lake \(Day 37 at/i);
});
