// Brain Unglaus teaches, and he is one of the story's recruits as well (#486): beaten where he teaches, he joins.
import { test } from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.requestAnimationFrame ||= () => 0;
await import('../js/rpg/arena.js');
const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { Scenes } = await import('../js/game/scenes.js');
const { World } = await import('../js/world/world.js');
const { buildDialogue } = await import('../js/game/dialogue.js');
const MT = await import('../js/game/mentortalk.js');
const M = await import('../js/sim/mentors.js');
const H = await import('../js/sim/mentorhomes.js');
const CHR = await import('../js/sim/chronicle.js');
const CMP = await import('../js/game/completion.js');
const LR = await import('../js/rpg/lair.js');
const { DAY, HOUR } = await import('../js/sim/time.js');
const at = (d, h = 10) => d * DAY + h * HOUR;
const world = new World({}), ID = 'ja_samurai';

function makeGame({ race = 'human', guild = true } = {}) {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS }; g.world = world; g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 884, y: 60, z: 278 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.fights = []; g.says = []; g.nodes = []; g.crimes = [];
  g.ui = new Proxy({ modalOpen: () => false, openDialogue: (n) => g.nodes.push(n), openScene: (s) => { g.says.push(s); }, closeScene() {} }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), packs: [], clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, dropLoc() {}, respawnNPC() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } }; g.input = { clearMove() {} }; g.simAcc = 0; g.refreshPlayerModel = () => {};
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.newGame({ name: 'Test', sex: 'f', race, cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road' });
  g.scenes = new Scenes(g); g.mode = 'explore';
  g.startBattle = (o) => { g.fights.push(o); return {}; }; g.crime = (...a) => g.crimes.push(a); g.autosave = () => {}; g.assignGuildRooms = () => {};
  if (guild) { g.S.house = 'er_forsale_a'; g.S.guild = { name: 'Red Wings', base: 'er_forsale_a', founded: 0, members: [], npcBudgetUsed: 0, rooms: {} }; }
  return g;
}
const man = (g) => { MT.settle(g); return M.mentorNpc(g.S, ID); };
const root = (g) => { g.mode = 'explore'; return buildDialogue(g, 'npc', { npc: man(g), ent: null }); };
const find = (node, re) => node.opts.find((o) => re.test(o.label));
const pick = (node, re) => { const o = find(node, re); assert.ok(o && !o.off, `no option ${re} in: ${node.opts.map((x) => x.label + (x.off ? ' (off)' : '')).join(' | ')}`); return o.fn(); };
const ASK = /^Would you come and fight for me/;
const last = (a) => a[a.length - 1];

test('on his hill: beat him, and he joins your guild with all that he remembers', () => {
  const g = makeGame(), S = g.S; S.t = at(2, 9);
  const n = man(g); assert.equal(n.id, H.BRAIN); n.trust = 34;
  const node = pick(root(g), ASK);
  assert.match(node.text, /serves a king/); assert.match(node.text, /Beat him and he will join you/); assert.ok(!/neither yet/.test(node.text), 'there is a guild to join');
  pick(node, /^Then draw/);
  const f = last(g.fights); assert.equal(f.enemies[0].mid, 'brain'); assert.equal(f.meta.lethal, false);
  assert.equal(g.crimes.length, 0, 'he agreed to it');
  f.onEnd({ state: 'victory' });
  assert.equal(n.trust, 34, 'a fight is what he wants: it costs none of his trust');
  assert.ok(S.flags['brain.beaten']); const s = last(g.says); assert.match(s.text, /Let me follow you/);
  assert.ok(!s.opts.some((o) => /Hillside Cave/.test(o.label)), 'the cave is not yours for this: his company is still in it');
  s.opts.find((o) => /take them with you/.test(o.label)).fn(); last(g.says).opts[0].fn();
  assert.ok(S.flags['brain.joined'] && S.npcs.brain.guildNPC && S.party.includes('brain')); assert.ok(!S.npcs[H.BRAIN], 'one man'); assert.equal(S.npcs.brain.trust, 34);
  assert.ok(S.guild.members.includes('brain')); assert.equal(g.mode, 'explore');
  MT.settle(g); assert.ok(!S.npcs[H.BRAIN]); assert.equal(M.mentorNpc(S, ID).id, 'brain', 'and he still teaches');
});

test('the plain Challenge wins him over as well; "not now", and he comes whenever he is asked', () => {
  const g = makeGame(), S = g.S; S.t = at(3, 18);
  const node = pick(root(g), /^Challenge$/); assert.match(node.text, /none of his trust/); pick(node, /^Yes, challenge/);
  last(g.fights).onEnd({ state: 'victory' }); last(g.says).opts.find((o) => /^Not now/.test(o.label)).fn(); assert.match(last(g.says).text, /whenever you ask/); last(g.says).opts[0].fn();
  assert.ok(!S.flags['brain.joined'] && S.npcs[H.BRAIN]);
  S.t = at(4, 9); assert.equal(pick(root(g), ASK), null); assert.equal(g.fights.length, 1, 'no second fight');
  last(g.says).opts.find((o) => /guild's house/.test(o.label)).fn(); assert.ok(S.npcs.brain.guildNPC && !S.party.includes('brain'));
});

test('beaten by him: nothing lost, and another try tomorrow', async () => {
  const g = makeGame(), S = g.S; S.t = at(3, 9); const n = man(g); n.trust = 20;
  pick(pick(root(g), ASK), /^Then draw/); last(g.fights).onEnd({ state: 'defeat' }); await new Promise((r) => setTimeout(r, 5));
  assert.equal(n.trust, 20); assert.ok(!S.flags['brain.beaten']); assert.match(last(g.nodes).text, /Come back when you can/);
  assert.ok(find(pick(root(g), ASK), /not again today/).off); S.t = at(4, 9); assert.ok(!find(pick(root(g), ASK), /^Then draw/).off);
});

test('no guild and no lair: you are told so, he remembers, and joins once there is somewhere to go', () => {
  const g = makeGame({ guild: false }), S = g.S; S.t = at(2, 9);
  const node = pick(root(g), ASK); assert.match(node.text, /neither yet/); pick(node, /^Then draw/); last(g.fights).onEnd({ state: 'victory' });
  assert.match(last(g.says).text, /neither yet/); assert.equal(last(g.says).opts.length, 1); last(g.says).opts[0].fn();
  assert.match(pick(root(g), ASK).text, /neither yet/);
  S.house = 'er_forsale_a'; S.guild = { name: 'Red Wings', base: 'er_forsale_a', founded: 0, members: [], npcBudgetUsed: 0, rooms: {} };
  assert.equal(pick(root(g), ASK), null); last(g.says).opts[0].fn(); assert.ok(S.flags['brain.joined']);
});

test('a lair takes him in as well', () => {
  const g = makeGame({ race: 'goblin', guild: false }), S = g.S; S.t = at(2, 9);
  assert.ok(g.claimLair('goblincamp'));
  pick(pick(root(g), ASK), /^Then draw/); last(g.fights).onEnd({ state: 'victory' });
  last(g.says).opts.find((o) => /to the lair/.test(o.label)).fn(); assert.ok(LR.members(S).includes('brain'));
});

test('after the vampire: not while he cannot draw his sword; help him, or beat him, and he comes, till the city falls', () => {
  const g = makeGame(), S = g.S, F = S.flags; Object.assign(F, { 'hideout.massacre': 1, 'brain.fled': 1 }); S.t = at(20, 16);
  let node = root(g); assert.ok(find(node, /^Challenge \(he cannot/).off); node = pick(node, ASK); assert.match(node.text, /Look at my hand/); assert.equal(node.opts.length, 1);
  F['brain.beaten'] = 1; assert.match(pick(root(g), ASK).text, /Look at my hand/, 'beaten before: not in this state all the same');
  // helped to pick it up again: he owes nobody a fight
  delete F['brain.beaten']; F['brain.mended'] = 1; assert.equal(pick(root(g), ASK), null); assert.match(last(g.says).text, /packed since you left/);
  last(g.says).opts.find((o) => /guild's house/.test(o.label)).fn(); assert.ok(F['brain.joined']);
  // nobody helped: himself again after the raid, and beaten in the street before supper
  const h = makeGame(), T = h.S; Object.assign(T.flags, { 'hideout.massacre': 1, 'brain.fled': 1 }); T.t = at(61, 16);
  node = pick(root(h), ASK); assert.match(node.text, /somebody who can beat me/); pick(node, /^Then draw/); assert.equal(h.crimes.length, 0, 'a bout, and no brawl');
  last(h.fights).onEnd({ state: 'victory' }); assert.match(last(h.says).text, /across his knees/);
  // after Katze, in the empty house
  const k = makeGame(), U = k.S; Object.assign(U.flags, { 'hideout.massacre': 1, 'brain.fled': 1, 'gazef.dead': 1 }); U.arcsDone.massacre = at(80); U.t = at(170, 16);
  assert.ok(!CMP.completion(U).parts.find((p) => p.id === 'recruits').items.find((i) => i.id === 'brain').missed, 'still to be won over');
  pick(pick(root(k), ASK), /^Then draw/); last(k.fights).onEnd({ state: 'victory' }); last(k.says).opts[0].fn(); assert.ok(U.flags['brain.joined']);
  assert.equal(H.stateOf(U, ID), 'after', 'at your guild he does not tell people to mind Gazef\'s chair');
});

test('the Chronicle map marks him while he is on his hill', () => {
  const g = makeGame(), S = g.S; S.t = at(2, 9); man(g);
  const p = CHR.sideNodes(g).find((x) => x.id === 'p:brain'); assert.ok(p); assert.match(p.what, /5:30 am to 12 pm and 4 pm to 10 pm/);
  pick(pick(root(g), ASK), /^Then draw/); last(g.fights).onEnd({ state: 'victory' }); last(g.says).opts[0].fn();
  assert.ok(!CHR.sideNodes(g).some((x) => x.id === 'p:brain'), 'with you now');
});
