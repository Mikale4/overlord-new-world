// Deeper conversations with the story's people (data/convos.js, game/convo.js): every tree whole, several exchanges
// deep, topics that open on the story and on how they feel about you, effects that apply once, checks that stay as they
// fell, topics opened by what you said to someone else, and the talk kept when they join your guild.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { cityGenerator } = await import('../js/world/cities.js');
const { buildCityRoster } = await import('../js/sim/cityfolk.js');
const { buildDialogue } = await import('../js/game/dialogue.js');
const { CONVOS } = await import('../js/data/convos.js');
const CV = await import('../js/game/convo.js');

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Test', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road' });
  return g;
}
const talk = (g, id) => buildDialogue(g, 'npc', { npc: g.S.npcs[id], ent: null });
const pick = (node, re) => { const o = node.opts.find((x) => re.test(x.label)); assert.ok(o, `no option ${re} in: ${node.opts.map((x) => x.label).join(' | ')}`); return o.fn(); };
const topics = (g, id) => CV.topicsFor(g, g.S.npcs[id]);

test('every tree is whole: each topic and option leads to a node that exists, and every node is reachable', () => {
  for (const [id, C] of Object.entries(CONVOS)) {
    const reach = new Set();
    const walk = (k) => { if (!k || reach.has(k)) return; assert.ok(C.nodes[k], `${id}: missing node ${k}`); reach.add(k); for (const o of C.nodes[k].opts || []) { if (o.check) { walk(o.check.pass); walk(o.check.fail); } else walk(o.to); } };
    for (const T of C.topics) { assert.ok(T.id && T.label && T.to, `${id}: topic needs id, label, to`); walk(T.to); }
    for (const k of Object.keys(C.nodes)) assert.ok(reach.has(k), `${id}: node ${k} is reachable from no topic`);
    assert.equal(new Set(C.topics.map((T) => T.id)).size, C.topics.length, `${id}: topic ids repeat`);
  }
});

test('the main characters talk at length: many of them, each with a topic at least three exchanges deep', () => {
  const ids = Object.keys(CONVOS);
  assert.ok(ids.length >= 28, `${ids.length} characters`);
  for (const id of ids) {
    const deepest = Math.max(...CONVOS[id].topics.map((T) => CV.depthOf(id, T.to)));
    assert.ok(deepest >= 3, `${id}: deepest topic is ${deepest}`);
  }
  // the longest run four or more exchanges
  const four = ids.filter((id) => CONVOS[id].topics.some((T) => CV.depthOf(id, T.to) >= 4));
  assert.ok(four.length >= 11, `${four.length} characters with a four-deep topic`);
});

test('topics open on the story and on how they feel about you; what you say changes them, once', () => {
  const g = makeGame(), S = g.S, enri = S.npcs.enri;
  // before the raid there is nothing to talk about but the weather
  assert.ok(!topics(g, 'enri').some((T) => T.id === 'family'));
  g.setFlag('carne.raided', 1);
  const list = topics(g, 'enri');
  assert.ok(list.find((T) => T.id === 'family' && T.fresh && !T.off));
  // Nfirea is a subject only for someone she knows
  enri.aff = 0;
  const nf = topics(g, 'enri').find((T) => T.id === 'nfirea');
  assert.ok(nf.off && /know each other/.test(nf.why));
  // through the menu: "Let's talk." (1+ new) → the family → kindness → Nemu
  let node = talk(g, 'enri');
  const lt = node.opts.find((o) => /^"Let's talk\."/.test(o.label));
  assert.ok(lt && /new/.test(lt.label), node.opts.map((o) => o.label).join(' | '));
  node = lt.fn();
  node = pick(node, /Your family/);
  assert.match(node.text, /Father went to the door/);
  const a0 = enri.aff;
  const kind = node.opts.find((o) => /sorry/i.test(o.label));
  let n2 = kind.fn();
  assert.equal(enri.aff, a0 + 3);
  n2 = pick(n2, /kept Nemu alive/);
  assert.match(n2.text, /She knew/);
  assert.equal(enri.aff, a0 + 6);
  assert.ok(enri.trust >= 2);
  // said again, it changes nothing: each thing said counts once
  kind.fn();
  assert.equal(enri.aff, a0 + 6);
  // the topic is no longer new
  assert.ok(!topics(g, 'enri').find((T) => T.id === 'family').fresh);
  // a reply-only option goes back to the topic list with the reply as the text
  const back = pick(n2, /braver/);
  assert.match(back.text, /unbearable/);
  assert.ok(back.opts.some((o) => /Your family/.test(o.label)));
});

test('what you say to one person opens a topic with another', () => {
  const g = makeGame(), S = g.S;
  g.setFlag('carne.raided', 1);
  S.npcs.enri.aff = 30;
  assert.ok(!topics(g, 'nfirea').some((T) => T.id === 'enri'));
  let node = CV.topicMenu(g, S.npcs.enri, { label: 'Back', fn: () => null });
  node = pick(node, /About Nfirea/);
  node = pick(node, /Only a friend/);
  node = pick(node, /day longer/);
  pick(node, /doesn't seem to want one/);
  const t = topics(g, 'nfirea').find((T) => T.id === 'enri');
  assert.ok(t && t.fresh);
  node = CV.topicMenu(g, S.npcs.nfirea, { label: 'Back', fn: () => null });
  node = pick(node, /Enri said something/);
  node = pick(node, /day longer/);
  node = pick(node, /Tell her the truth/);
  pick(node, /No 'probably'/);
  assert.ok(S.flags['nfirea.courage']);
  assert.ok(S.journal.some((j) => /Nfirea Bareare into telling Enri/.test(j.text || j)));
});

test('a persuasion check is tried once: it stays as it fell', () => {
  const g = makeGame(), S = g.S;
  S.arcsDone = { ...(S.arcsDone || {}), hideout_massacre: 12 };
  S.npcs.brita.aff = 20;
  const rnd = Math.random;
  try {
    Math.random = () => 0.99; // fails
    let node = CV.topicMenu(g, S.npcs.brita, { label: 'Back', fn: () => null });
    node = pick(node, /bandits' cave/);
    const lbl = node.opts.find((o) => /Persuade/.test(o.label)).label;
    assert.match(lbl, /Persuade \d+%/);
    const r = pick(node, /Persuade/);
    assert.match(r.text, /I said no/);
    Math.random = () => 0; // would pass now, but it was tried
    node = CV.topicMenu(g, S.npcs.brita, { label: 'Back', fn: () => null });
    node = pick(node, /bandits' cave/);
    assert.match(node.opts.find((o) => /Persuade/.test(o.label)).label, /failed/);
    assert.match(pick(node, /Persuade/).text, /I said no/);
  } finally { Math.random = rnd; }
});

test('the capital\'s people: Gazef\'s and Blue Rose\'s old topics are deeper now, and the practice bout stays', () => {
  const g = makeGame(), S = g.S, R = buildCityRoster(cityGenerator('capital', {}).plan, 'capital');
  for (const [id, n] of Object.entries(R)) if (!S.npcs[id]) S.npcs[id] = n;
  for (const [id, n] of Object.entries(R)) if (['gazef', 'climb', 'lakyus'].includes(id)) S.npcs[id] = n;
  S.npcs.gazef.alive = true;
  let node = talk(g, 'gazef');
  assert.ok(node.opts.some((o) => /^"Let's talk\."/.test(o.label)));
  node = pick(node, /^"Let's talk\."/);
  node = pick(node, /court/);
  assert.match(node.text, /Eight Fingers/);
  node = pick(node, /Why serve/);
  node = pick(node, /something better/);
  assert.match(node.text, /gave my word/);
  // Lakyus's sword: the second self she does not have
  node = CV.topicMenu(g, S.npcs.lakyus, { label: 'Back', fn: () => null });
  node = pick(node, /That sword/);
  node = pick(node, /talk to you/);
  assert.match(node.text, /second self/);
});

test('the story\'s people who are enemies or beasts first only talk of themselves once they are yours', () => {
  const g = makeGame(), S = g.S;
  S.npcs.brain ||= { id: 'brain', name: 'Brain Unglaus', alive: true, aff: 0, trust: 0, fear: 0, mem: [] };
  S.npcs.brain.alive = true;
  assert.equal(topics(g, 'brain').length, 0);
  S.npcs.brain.guildNPC = true;
  assert.ok(topics(g, 'brain').some((T) => T.id === 'why'));
  // Gazef's message opens a topic of Brain's
  g.setFlag('brain.beaten', 1);
  S.npcs.brain.guildNPC = true; S.companions.brain = { id: 'brain' };
  const R = buildCityRoster(cityGenerator('capital', {}).plan, 'capital');
  S.npcs.gazef = R.gazef; S.npcs.gazef.alive = true;
  let node = CV.topicMenu(g, S.npcs.gazef, { label: 'Back', fn: () => null });
  node = pick(node, /Brain Unglaus/);
  node = pick(node, /in my guild/);
  pick(node, /tell him/);
  assert.ok(topics(g, 'brain').some((T) => T.id === 'msg' && T.fresh));
  delete S.companions.brain;
});

test('what was said goes with them into your guild', () => {
  const g = makeGame(), S = g.S;
  g.foundGuild?.('Test Guild');
  if (!S.guild) S.guild = { name: 'Test Guild', members: [], level: 1 };
  // Gondo, at home in Feo Jera: talk runes first
  S.npcs.gondo ||= { id: 'gondo', name: 'Gondo Firebeard', race: 'dwarf', sex: 'm', alive: true, aff: 0, trust: 0, fear: 0, mem: [], place: 'feojera' };
  let node = CV.topicMenu(g, S.npcs.gondo, { label: 'Back', fn: () => null });
  node = pick(node, /runes/);
  node = pick(node, /Why did runes die/);
  node = pick(node, /Then why bother/);
  pick(node, /don't let it go/);
  const seen = [...S.npcs.gondo.talk.seen];
  const c = g.joinStory('gondo', false);
  assert.ok(c, 'Gondo joins');
  assert.deepEqual(S.npcs.gondo.talk.seen, seen);
  assert.ok(!CV.topicsFor(g, S.npcs.gondo).find((T) => T.id === 'runes').fresh);
  // in the party, the companion screen offers the talk as well
  S.npcs.gondo.inParty = true;
  const cm = buildDialogue(g, 'companion', { id: 'gondo' });
  assert.ok(cm.opts.some((o) => /^"Let's talk\."/.test(o.label)), cm.opts.map((o) => o.label).join(' | '));
});

test('Arche sees what you are: no caster, a caster, and something far past one', () => {
  const g = makeGame(), S = g.S;
  S.npcs.arche ||= { id: 'arche', name: 'Arche Eeb Rile Furt', sex: 'f', alive: true, aff: 0, trust: 0, fear: 0, mem: [] };
  const look = () => { let node = CV.topicMenu(g, S.npcs.arche, { label: 'Back', fn: () => null }); node = pick(node, /see magic/); return pick(node, /around me/).text; };
  assert.match(look(), /not a caster/);
  S.player.classes = { mage: 5 };
  assert.match(look(), /Not bad/);
  S.player.classes = { mage: 15, archmage: 15, eclipse: 40 };
  assert.match(look(), /Don't stand so close/);
});
