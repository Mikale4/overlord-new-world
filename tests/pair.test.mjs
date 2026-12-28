// Gojo and Sukuna, who come as a pair (#455): the scene in which they arrive (js/cine/scenes/sorcerers.js), who sees it and
// where it fits, the road they share (js/sim/roamers.js), and what is between them once they are with you (js/game/rivals.js).
import test from 'node:test';
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const { Game } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const R = await import('../js/game/rivals.js');
const { takeToRoad } = await import('../js/sim/roamers.js');
const JJ = await import('../js/sim/jujutsu.js');
const ROAD = await import('../js/sim/roamers.js');
const SC = await import('../js/cine/scenes/sorcerers.js');
const H = await import('../js/cine/scenes/hunter.js');
const CV = await import('../js/data/convos_jujutsu.js');
const CH = await import('../js/rpg/character.js');
const { buildDialogue } = await import('../js/game/dialogue.js');
const { unitFromChar } = await import('../js/rpg/combat.js');
const { DAY, HOUR } = await import('../js/sim/time.js');
const { gameRegistry } = await import('../js/cine/registry.js');
gameRegistry();
const world = (created = 7) => { const S = { created, t: 9 * HOUR, npcs: {}, flags: {}, party: [], companions: {}, made: {}, stats: { won: 0 }, player: { name: 'You' } }; for (const id of JJ.PAIR) JJ.spawnSorcerer(S, id); return S; };
const flat = { surfaceY: () => 30, getBlock: () => 0, raycast: () => null };

test('the scene: three endings, no mistakes in any, and each as long wherever it is played', () => {
  for (const who of ['both', 'gojo', 'sukuna']) {
    const lens = new Set();
    for (const [yaw, way] of [[0, 0], [90, 90], [200, 245], [-30, -100]]) { const c = SC.arrival({ x: 500, y: 30, z: 500 }, yaw, {}, who, way); assert.deepEqual(c.problems, []); lens.add(c.length.toFixed(3)); }
    assert.equal(lens.size, 1, who); assert.equal(SC.arrival({ x: 0, z: 0 }, 0, {}, who).length.toFixed(3), [...lens][0], 'and to the others in a shared world');
  }
  const c = SC.arrival({ x: 500, y: 30, z: 500 }, 0), T = (s) => s.t ?? s.t0, gates = c.steps.filter((s) => s.do === 'gate'), says = c.steps.filter((s) => s.do === 'say');
  const open = gates.find((s) => s.open === 1), shut = gates.findLast((s) => s.open === 0), out = (w) => c.steps.find((s) => s.do === 'move' && s.who === w);
  assert.ok(T(open) <= T(out('gojo')) && T(out('gojo')) < T(out('sukuna')) && T(out('sukuna')) < T(shut), 'it is cut open, they come out one after the other, and it shuts behind them');
  const lost = says.find((s) => /city go/.test(s.text)), seen = says.find((s) => /being watched/.test(s.text)), hits = c.steps.filter((s) => s.do === 'technique' && ['cleave', 'flurry', 'blue'].includes(s.kind));
  assert.ok(hits.length >= 4 && hits.every((s) => T(s) < T(lost)), 'they fight, and stop when they notice where they are');
  assert.ok(T(lost) < T(shut) && T(shut) < T(seen), 'and only then do they notice you');
});

test('they start at the same stop, a few metres apart, and not the same one in every world', () => {
  const at = new Set();
  for (let i = 0; i < 40; i++) { const S = world(i * 7919), [a, b] = JJ.PAIR.map((id) => S.npcs[id]); assert.equal(a.place, b.place); assert.equal(Math.hypot(a.route.x - b.route.x, a.route.z - b.route.z), Math.hypot(...ROAD.BESIDE)); at.add(a.place); }
  assert.ok(at.size >= 4, [...at].join());
});

test('there is room for the scene at every stop of theirs, with a clear view', () => {
  const w = new World({});
  for (const s of ROAD.stopsOf('gojo')) {
    const x = s.x + ROAD.BESIDE[0] / 2, z = s.z + ROAD.BESIDE[1] / 2, y = w.surfaceY(Math.floor(x), Math.floor(z), null, 3, 3); let ok = 0;
    for (let i = 0; i < 16; i++) { const t = i / 16 * Math.PI * 2, px = x + Math.sin(t) * 9, pz = z + Math.cos(t) * 9, py = w.surfaceY(px, pz, y, 3, 3); if (py != null && H.gateWay(w, { x, y, z }, { x: px, y: py, z: pz }, SC.ROOM)) ok++; }
    assert.ok(ok >= 5, `${s.place}: from ${ok} of 16 sides`);
  }
});

test('nobody in it ends up on a signpost or inside a coach, and with friends near it stands in one place for all', () => {
  const w = new World({}), cells = SC.ROOM.stand;
  for (const s of ROAD.stopsOf('gojo')) {
    const f = { x: s.x + 1.5, z: s.z + 1 }; f.y = w.surfaceY(Math.floor(f.x), Math.floor(f.z), null, 3, 3);
    // a coach across the middle of it, as game.js coachOnRoad would have it
    const e = { body: { pos: f }, blockGrid(G) { for (let x = -1; x <= 1; x++) for (let z = -2; z <= 3; z++) G.blocked[(Math.floor(f.z) + z - G.oz) * G.w + Math.floor(f.x) + x - G.ox] = 1; } };
    const G = H.cartsNear({ entities: { list: [e] } }, f); let ok = 0;
    for (let i = 0; i < 16; i++) {
      const t = i / 16 * Math.PI * 2, px = f.x + Math.sin(t) * 9, pz = f.z + Math.cos(t) * 9, py = w.surfaceY(px, pz, f.y, 3, 3), r = py != null && H.gateWay(w, f, { x: px, y: py, z: pz }, SC.ROOM, G); if (!r) continue; ok++;
      const a = r.way * Math.PI / 180, S = Math.sin(a), C = Math.cos(a);
      for (const [l, q] of cells) { const x = Math.floor(r.x + S * l + C * q), z = Math.floor(r.z + C * l - S * q); assert.ok(!G.blocked[(z - G.oz) * G.w + x - G.ox], `${s.place}: in the coach`); assert.ok(Math.abs(w.surfaceY(x, z, r.y, 8, 16) - r.y) <= 1.1, `${s.place}: up on something`); }
    }
    assert.ok(ok >= 3, `${s.place}: ${ok}`);
  }
  assert.equal(H.cartsNear({ entities: { list: [] } }, { x: 0, y: 0, z: 0 }), null);
  const spot = { x: 10, y: 5, z: 10, yaw: 0, way: 0 };
  assert.equal(H.sharedSpot(spot, { x: 14, y: 5, z: 10 }), spot);
  for (const bad of [undefined, { ...spot, x: 'a' }, { ...spot, x: 90 }, { ...spot, y: 40 }]) assert.equal(H.sharedSpot(bad, { x: 14, y: 5, z: 10 }), null);
});

test('they keep to one road until somebody takes one of them along', () => {
  const S = world(), [a, b] = JJ.PAIR.map((id) => S.npcs[id]), idle = () => false, apart = () => Math.hypot(a.route.x + ROAD.BESIDE[0] - b.route.x, a.route.z + ROAD.BESIDE[1] - b.route.z), places = new Set();
  for (let h = 0; h < 24 * 12; h++) { S.t += HOUR; ROAD.roamHour(S, Math.floor(S.t / HOUR) % 24, idle); assert.ok(apart() < 0.01, `hour ${h}`); assert.equal(a.place, b.place); places.add(a.place); }
  assert.ok(places.size >= 3, 'and they do get about');
  const was = [a.route.x, a.route.z]; a.route.rest = 0;
  for (let h = 0; h < 8; h++) { S.t += HOUR; ROAD.roamHour(S, 10 + h % 8, (id) => id === 'sukuna'); } assert.deepEqual([a.route.x, a.route.z], was, 'Gojo waits while you are talking to Sukuna');
  a.inParty = true; for (let h = 0; h < 24 * 4; h++) { S.t += HOUR; ROAD.roamHour(S, Math.floor(S.t / HOUR) % 24, idle); } assert.ok(apart() > 60, 'on his own, he goes where he likes');
  a.inParty = false; for (let h = 0; h < 24 * 5 && apart() > 0.01; h++) { S.t += HOUR; ROAD.roamHour(S, Math.floor(S.t / HOUR) % 24, idle); } assert.ok(apart() < 0.01, 'and catches the other one up again');
});

test('an older world: the two of them are put on the same road once, unless one of them has served somebody', () => {
  const old = () => { const S = world(); delete S.flags['sorcerers.paired']; Object.assign(S.npcs.sukuna.route, { x: 1, z: 1 }); return S; };
  const S = old(); assert.ok(JJ.pairUp(S)); assert.equal(S.npcs.sukuna.route.x, S.npcs.gojo.route.x + ROAD.BESIDE[0]); assert.equal(JJ.arriving(S), 'both'); S.npcs.sukuna.route.x = 5; assert.ok(!JJ.pairUp(S), 'once');
  const Q = old(); Q.npcs.gojo.inParty = true; assert.ok(!JJ.pairUp(Q)); assert.equal(Q.npcs.sukuna.route.x, 1); assert.equal(JJ.arriving(Q), null);
  const P = world(); delete P.npcs.sukuna; assert.equal(JJ.arriving(P), 'gojo'); P.npcs.gojo.leftAt = 0; assert.equal(JJ.arriving(P), null, 'he has been here for a while');
  const D = world(); D.npcs.gojo.alive = false; assert.equal(JJ.arriving(D), null);
});

const stage = (S = world()) => {
  const ent = (x) => ({ model: { visible: true }, body: { pos: { x, y: 30, z: 100 } } }), E = new Map([['gojo', ent(98.5)], ['sukuna', ent(101.5)]]), g = { S, mode: 'explore', cinema: null, ui: { modalOpen: () => false }, world: flat, entities: { npc: E }, player: { body: { pos: { x: 100, y: 30, z: 130 } } } };
  g.playCinema = (c, o) => (g.played = { c, o, P: {} }).P; return { g, E, S };
};
test('nobody sees either of them before that; once met they stand where the scene left them', () => {
  const { g, E, S } = stage();
  R.meetSorcerers(g); assert.ok([...E.values()].every((e) => e.unseen) && !g.played, 'too far off');
  g.player.body.pos.z = 111; R.meetSorcerers(g); assert.ok(g.played && [...E.values()].every((e) => e.sceneHidden && !e.model.visible));
  g.played.o.onEnd({ skipped: true }); assert.ok(S.player.metSorcerers && [...E.values()].every((e) => !e.unseen && !e.sceneHidden && e.model.visible));
  assert.ok(Math.abs(E.get('gojo').body.pos.x - (100 - SC.APART)) < 0.01 && Math.abs(E.get('sukuna').body.pos.x - (100 + SC.APART)) < 0.01, JSON.stringify([...E.values()].map((e) => e.body.pos)));
  g.played = null; R.meetSorcerers(g); assert.ok(!g.played, 'only once');
  const two = stage(); delete two.S.npcs.sukuna; two.E.delete('sukuna'); two.g.player.body.pos.z = 111; R.meetSorcerers(two.g); assert.ok(two.g.played.c.steps.some((s) => s.do === 'say' && /way home/.test(s.text)), 'one alone, where the world has only him');
  const on = stage(); on.S.npcs.gojo.inParty = true; delete on.S.npcs.gojo.traveler; on.g.player.body.pos.z = 111; R.meetSorcerers(on.g); assert.ok(!on.g.played && !on.E.get('sukuna').unseen, 'no scene when one of them is with somebody already');
});

test('with one of them on your team the other will not come, unless he trusts you very much', () => {
  const S = world(); S.guild = { name: 'Red Wings', members: [] };
  const g = Object.assign(Object.create(Game.prototype), { S, entities: { npc: new Map() }, journal() {}, ui: {}, coop: null });
  g.maxParty = () => 5;
  assert.equal(JJ.rivalErr(S, 'sukuna'), null);
  assert.equal(g.recruit(S.npcs.gojo), null); assert.ok(S.party.includes('gojo'));
  const no = g.recruit(S.npcs.sukuna); assert.match(no, /will not join you while Satoru Gojo is on your team, unless his own trust in you is 75 or more/); assert.ok(!S.party.includes('sukuna'));
  assert.equal(g.guestJoinErr('sukuna', 'guild'), no, 'nor your guild');
  S.npcs.sukuna.trust = 74; assert.ok(g.recruit(S.npcs.sukuna)); S.npcs.sukuna.trust = 75; assert.equal(g.recruit(S.npcs.sukuna), null); assert.deepEqual(S.party, ['gojo', 'sukuna']);
  const Q = world(), q = Object.assign(Object.create(Game.prototype), { S: Q, entities: { npc: new Map() }, journal() {}, ui: {}, coop: null }); q.maxParty = () => 5; q.recruit(Q.npcs.sukuna); assert.match(q.recruit(Q.npcs.gojo), /Ryomen Sukuna is on your team/); assert.equal(q.recruit(Q.npcs.gojo, 0, { forced: true }), null, 'the dress asks nobody');
});

test('what they say when you first speak to them fits what you saw, and so does what they say of each other', () => {
  const S = world(); S.inv = []; S.quests = []; S.player = CH.newCharacter({ name: 'You', race: 'human', sex: 'f', cls: null, isPlayer: true }); S.player.metSorcerers = 1;
  const g = { S, ui: {}, journal() {}, partyChars: () => [S.player], monsterReaction: () => ({ why: 'unseen' }), entities: { npc: new Map() }, coop: null }, c = { S, n: { trust: 0 } };
  const k1 = CV.GOJO.nodes.k1.text, g1 = CV.SUKUNA.nodes.g1.text; assert.match(k1(c), /going the same way/); assert.match(g1(c), /where I can see him/); S.npcs.gojo.inParty = true; assert.match(k1(c), /I know where he is/); assert.match(g1(c), /I can hear him/); S.npcs.gojo.inParty = false;
  for (const [id, re] of [['gojo', /Not my world, then/], ['sukuna', /cut further than I meant to/]]) { const node = buildDialogue(g, 'npc', { npc: S.npcs[id], ent: null }); assert.match(node.text, re); assert.ok(node.opts.some((o) => o.label === 'Travel with me')); assert.doesNotMatch(buildDialogue(g, 'npc', { npc: S.npcs[id], ent: null }).text, re); }
});

// ---- with you
const party = (trust = 0) => {
  const S = world(); S.player = CH.newCharacter({ name: 'You', race: 'human', sex: 'f', cls: null, isPlayer: true });
  for (const id of JJ.PAIR) { const n = S.npcs[id]; S.companions[id] = n.traveler; delete n.traveler; n.inParty = true; n.trust = trust; S.party.push(id); }
  const log = [], g = { S, mode: 'explore', cinema: null, log, asked: null, ui: { modalOpen: () => false, choice: (text, opts) => { g.asked = { text, opts }; }, toast() {} }, entities: { packs: [], npc: new Map() }, journal: (t) => log.push(t), camera: { yaw: 0 }, threat: () => null, startBattle: (o) => { g.fight = o; return {}; } };
  return { S, g, J: () => S.player.jj };
};
const pick = (g, re) => { const o = g.asked.opts.find((x) => re.test(x.label)); assert.ok(o, g.asked.opts.map((x) => x.label).join(' | ')); g.asked = null; o.fn(); };

test('every now and then they want to fight each other; with enough trust from both, no more', () => {
  const { S, g, J } = party(); R.rivalTick(g); assert.ok(!g.asked && J().quarrelAt > S.t && J().duelAt > S.t);
  J().sated = true; let n = 0;
  for (let d = 0; d < 40 * 4; d++) { S.t += DAY / 4; R.rivalTick(g); if (g.asked) { n++; assert.match(g.asked.text, /want to fight each other/); pick(g, /^Keep walking/); g.asked = null; } }
  assert.ok(n >= 9 && n <= 21, `${n} times in 40 days`);
  J().quarrelAt = S.t; const was = [S.npcs.gojo.trust, S.npcs.sukuna.trust], rnd = Math.random; Math.random = () => 0; R.rivalTick(g); pick(g, /^Step between them \(30%\)|^Step between them/); Math.random = rnd; assert.deepEqual([S.npcs.gojo.trust, S.npcs.sukuna.trust], was.map((x) => x + 3));
  J().quarrelAt = S.t; g.city = {}; g.asked = null; R.rivalTick(g); assert.ok(!g.asked, 'not in the middle of a city'); delete g.city;
  S.companions.gojo.waitAt = {}; R.rivalTick(g); assert.ok(!g.asked, 'nor while one of them is waiting somewhere'); delete S.companions.gojo.waitAt;
  S.npcs.gojo.trust = 90; S.npcs.sukuna.trust = 89; R.rivalTick(g); assert.match(g.asked.text, /They want to fight/); pick(g, /^Keep walking/);
  S.npcs.sukuna.trust = 90; g.asked = null; R.rivalTick(g); assert.match(g.asked.text, /will not fight each other any more/); g.asked = null; J().quarrelAt = 0;
  for (let d = 0; d < 80; d++) { S.t += DAY / 2; R.rivalTick(g); } assert.ok(!g.asked && J().peace);
});

test('Sukuna wants to fight you once a day, and will not hear no; beat him and he trusts you more, until he trusts you completely (#463)', () => {
  const { S, g, J } = party(); J(); R.rivalTick(g); J().quarrelAt = Infinity; const n = S.npcs.sukuna, day = () => Math.floor(S.t / DAY);
  assert.equal(Math.floor(J().duelAt / DAY), day() + 1, 'the day after he joins');
  J().duelAt = S.t + 4.5 * DAY; R.rivalTick(g); assert.equal(Math.floor(J().duelAt / DAY), day() + 1, 'a save from when he asked every few days');
  J().duelAt = S.t; R.rivalTick(g); assert.match(g.asked.text, /follows nobody/); assert.deepEqual(g.asked.opts.map((o) => o.label), ['Fight him', '"Gojo, would you mind?"']);
  g.asked = null; R.rivalTick(g); assert.ok(g.asked, 'closed without an answer, he asks again');
  S.player.hp = 3; pick(g, /^Fight him/); assert.ok(g.fight.solo && !g.fight.canFlee && g.fight.meta.spar && g.fight.meta.lethal === false && g.fight.enemies.length === 1); assert.ok(S.player.hp > 3, 'he waits until you have your breath back');
  const L = CH.totalLevel(g.fight.enemies[0].ref); assert.equal(L, Math.max(10, CH.totalLevel(S.player) + R.ABOVE)); assert.equal(g.fight.enemies[0].name, 'Ryomen Sukuna');
  g.fight.onEnd({ state: 'victory' }); assert.equal(n.trust, R.GAIN.won); assert.equal(S.player.hp, 3, 'and you are as you were'); assert.ok(S.party.includes('sukuna')); g.rivalWait = 0;
  const T = S.t; let asked = 0; for (let h = 0; h < 10 * 24; h++) { S.t += DAY / 24; g.asked = null; R.rivalTick(g); if (g.asked) { asked++; J().d++; J().duelAt = undefined; } } assert.ok(asked >= 9 && asked <= 10, `${asked} times in 10 days`); S.t = T;
  n.trust = 99; J().duelAt = S.t; g.asked = null; R.rivalTick(g); assert.match(g.asked.text, /until his trust in you is 100/);
  n.trust = 100; g.asked = null; R.rivalTick(g); assert.match(g.asked.text, /will not ask you to fight him any more/); g.asked = null; J().duelAt = 0; for (let d = 0; d < 40; d++) { S.t += DAY; R.rivalTick(g); } assert.ok(!g.asked && J().sated);
});

test('lose to him and he leaves your team, with all he has; he can be asked back from the next day (#463)', () => {
  const { S, g, J } = party(); R.rivalTick(g); J().quarrelAt = Infinity; const n = S.npcs.sukuna, c = S.companions.sukuna;
  g.toRoad = (id, o) => takeToRoad(S, id, { ...o, at: { x: 300, z: 300 } });
  S.companions.gojo.waitAt = {}; J().duelAt = S.t; R.rivalTick(g); assert.deepEqual(g.asked.opts.map((o) => o.label), ['Fight him'], 'with Gojo somewhere else'); delete S.companions.gojo.waitAt; g.asked = null; R.rivalTick(g);
  const aff = n.aff || 0; pick(g, /^Fight him/); g.fight.onEnd({ state: 'defeat' });
  assert.ok(!S.party.includes('sukuna') && !S.companions.sukuna && n.traveler === c && !n.inParty && n.roamer, 'on the road, as he was'); assert.equal(n.trust, 0); assert.ok((n.aff || 0) >= aff, 'no hard feelings'); assert.ok(g.log.some((l) => /has left your team/.test(l)));
  assert.ok(S.party.includes('gojo')); g.rivalWait = 0; g.asked = null; R.rivalTick(g); assert.ok(!g.asked);
  assert.match(JJ.rivalErr(S, 'sukuna'), /before tomorrow/); n.trust = 80; S.t += DAY; assert.equal(JJ.rivalErr(S, 'sukuna'), null); n.trust = 10; assert.match(JJ.rivalErr(S, 'sukuna'), /75/, 'and with Gojo there, the old rule');
  // the fight that Gojo takes for you costs you nobody
  const q = party(); R.rivalTick(q.g); q.J().quarrelAt = Infinity; q.J().duelAt = q.S.t; R.rivalTick(q.g); pick(q.g, /^"Gojo/); assert.match(q.g.asked.text, /never ask/); assert.ok(q.S.party.includes('sukuna') && q.J().duelAt > q.S.t);
});

test('a battle won beside them counts once a day, and nobody under your control warms to you', () => {
  const { S, g, J } = party(); R.rivalTick(g); J().quarrelAt = Infinity; J().sated = true; const T = () => [S.npcs.gojo.trust, S.npcs.sukuna.trust];
  S.stats.won++; R.rivalTick(g); S.stats.won++; R.rivalTick(g); assert.deepEqual(T(), [2, 2]); S.t += DAY; S.stats.won++; R.rivalTick(g); assert.deepEqual(T(), [4, 4]);
  J().sated = false; S.companions.sukuna.thrall = { t: 0 }; S.t += DAY; S.stats.won++; R.rivalTick(g); assert.deepEqual(T(), [6, 4]); J().duelAt = J().quarrelAt = 0; R.rivalTick(g); assert.ok(!g.asked);
});

test('he holds himself down to a little over your level; if his own is no higher, he is as he is', () => {
  const { S } = party();
  for (const lvl of [12, 40, 69]) { S.player.classes = { jb_warrior: lvl }; const c = R.sukunaFor(S); assert.equal(CH.totalLevel(c), Math.min(70, lvl + R.ABOVE)); const u = unitFromChar(c, 'enemy', { uid: 'x' }); assert.ok(u.maxHp > 0 && c.equip.main && c.equip.body, `${lvl}`); }
  S.player.classes = { jb_warrior: 90 }; assert.equal(CH.totalLevel(R.sukunaFor(S)), 70); assert.notEqual(R.sukunaFor(S), S.companions.sukuna);
});
