// How people take a monster (sim/monsterview.js): not everyone is afraid; fear falls with the level gap, your karma and
// your standing; the story's people take you as they would in the books; the guild registers every race; standing opens
// the doors that were shut (the King, the Emperor, titles, the armies, the adventurers for hire); and a thief caught in
// the act can be set on there and then.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { buildDialogue } = await import('../js/game/dialogue.js');
const MV = await import('../js/sim/monsterview.js');
const CT = await import('../js/rpg/court.js');
const CAR = await import('../js/rpg/careers.js');
const CM = await import('../js/sim/commission.js');
const CH = await import('../js/rpg/character.js');
const { cityGenerator } = await import('../js/world/cities.js');
const { buildCityRoster } = await import('../js/sim/cityfolk.js');
const capPlan = cityGenerator('capital', {}).plan;
const visit = (g) => { const R = buildCityRoster(capPlan, 'capital'); for (const [id, n] of Object.entries(R)) if (!g.S.npcs[id]) g.S.npcs[id] = n; };

function makeGame(o = {}) {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: false } };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false }, { get: (ob, k) => (k in ob ? ob[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {} };
  g.scenes = { start: () => false, active: null, clearActors() {}, yielded: (_, f) => f() };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Test', sex: 'f', race: o.race || 'ghost', cls: 'cleric', attrs: { str: 8, dex: 12, con: 13, int: 8, wis: 17, cha: 10 }, look: {}, origin: 'road' });
  g.autosave = () => {};
  g.exposed = () => (o.exposed ?? 1);
  return g;
}
const levelUp = (g, L) => { const P = g.S.player; while (CH.totalLevel(P) < L) { CH.gainXP(P, CH.xpToNext(CH.totalLevel(P))); CH.addClassLevel(P, 'cleric'); } };
const npc = (id, role, lvl, extra = {}) => ({ id, name: id, role, lvl, place: 'erantel', alive: true, aff: 0, trust: 0, fear: 0, mem: [], ...extra });
const ctx = (o = {}) => ({ acc: 'hostile', ex: 1, lvl: 1, npcLvl: 1, karma: 0, standing: 0, ...o });
const labels = (node) => node.opts.map((o) => o.label);
const pick = (node, re) => { const o = node.opts.find((x) => re.test(x.label)); assert.ok(o, `no option ${re} in ${JSON.stringify(labels(node))}`); return o; };

test('not everyone is afraid: ordinary people take a monster in different ways, the same way each time', () => {
  const seen = { afraid: 0, wary: 0, hostile: 0, kind: 0, drawn: 0, indifferent: 0 };
  for (let i = 0; i < 400; i++) seen[MV.temperOf(npc('villager_' + i + 'x', 'villager', 1))]++;
  for (const t of Object.keys(seen)) assert.ok(seen[t] > 0, `some villagers are ${t}: ${JSON.stringify(seen)}`);
  assert.ok(seen.afraid < 300, 'most, not all, are afraid');
  // guards and adventurers lean towards a fight; the same person always has the same temper
  let fighters = 0;
  for (let i = 0; i < 200; i++) if (MV.temperOf(npc('guard_' + i + 'y', 'guard', 8)) === 'hostile') fighters++;
  assert.ok(fighters > 80, `guards would rather fight (${fighters}/200)`);
  assert.equal(MV.temperOf(npc('baker_7', 'villager', 1)), MV.temperOf(npc('baker_7', 'villager', 1)));
  // someone who is not human themselves is seldom afraid of another people
  for (let i = 0; i < 100; i++) assert.notEqual(MV.temperOf(npc('dwarf_' + i, 'villager', 1, { race: 'dwarf' })), 'afraid');
});

test('the story\'s people take a monster as they would in the books', () => {
  const T = (id, role = 'hero') => MV.temperOf(npc(id, role, 10));
  assert.equal(T('enri', 'farmer'), 'kind');
  assert.equal(T('nemu', 'child'), 'kind');
  assert.equal(T('ainz'), 'kind', 'a heteromorph guild\'s master');
  assert.equal(T('nabe', 'adventurer'), 'kind', 'kinder to a heteromorph than to the humans she despises');
  assert.equal(T('sebas'), 'kind');
  assert.equal(T('evileye'), 'kind');
  assert.equal(T('renner'), 'drawn');
  assert.equal(T('fluder'), 'drawn');
  assert.equal(T('igvarge', 'adventurer'), 'hostile');
  assert.equal(T('climb'), 'wary');
  assert.equal(T('momon', 'adventurer'), 'indifferent');
  assert.equal(T('zaryusu', 'lizardman'), 'indifferent');
  // Lakyus: a priestess who puts the evil dead back in the ground, and minds a good name
  const L = MV.CANON.lakyus.line;
  assert.match(L({ undead: true, karma: 0 }), /back in the ground/);
  assert.match(L({ undead: true, karma: 300 }), /isn't always the monster/);
  // Brain has met a vampire
  assert.match(MV.CANON.brain.line({ race: 'vampire' }), /not her/);
});

test('fear scales with level: someone far above you is not afraid at all; someone far below is more afraid', () => {
  const f0 = MV.fearOf(ctx({ lvl: 1, npcLvl: 1 }));
  assert.equal(f0, 1);
  assert.ok(MV.fearOf(ctx({ lvl: 1, npcLvl: 7 })) < 0.6, 'six levels above you: wary, not panicking');
  assert.equal(MV.fearOf(ctx({ lvl: 1, npcLvl: 13 })), 0, 'twelve levels above you: not afraid at all');
  assert.ok(MV.fearOf(ctx({ lvl: 10, npcLvl: 2 })) > f0, 'far below you: more afraid');
  const r = MV.reaction(ctx({ lvl: 1, npcLvl: 20 }), 'afraid');
  assert.equal(r.react, 'calm');
  assert.equal(r.why, 'stronger');
  // under a good disguise nobody sees a monster to fear
  assert.equal(MV.reaction(ctx({ ex: 0.2 }), 'afraid').react, 'calm');
});

test('karma and standing win people over; some stay wary whatever you do', () => {
  assert.equal(MV.reaction(ctx(), 'afraid').react, 'panic');
  assert.equal(MV.reaction(ctx({ karma: 300 }), 'afraid').react, 'wary', 'a good name: they hold their ground');
  const won = MV.reaction(ctx({ karma: 600, standing: 70 }), 'afraid');
  assert.equal(won.react, 'calm');
  assert.equal(won.why, 'name');
  assert.ok(MV.fearOf(ctx({ karma: -500 })) > MV.fearOf(ctx()), 'an evil name makes it worse');
  // the always-wary never come all the way round
  assert.equal(MV.reaction(ctx({ karma: 999, standing: 100 }), 'wary').react, 'wary');
  // the hostile fight what they can, and run from what they can't; a proven name cools them
  assert.equal(MV.reaction(ctx({ lvl: 5, npcLvl: 8 }), 'hostile').react, 'fight');
  assert.equal(MV.reaction(ctx({ lvl: 20, npcLvl: 3 }), 'hostile').react, 'panic');
  assert.notEqual(MV.reaction(ctx({ lvl: 5, npcLvl: 8, karma: 500, standing: 60 }), 'hostile').react, 'fight');
  // the kind are kind (unless you are a terror), the drawn are drawn, and the unbothered do not care
  assert.equal(MV.reaction(ctx(), 'kind').react, 'kind');
  assert.equal(MV.reaction(ctx({ karma: -400 }), 'kind').react, 'wary');
  assert.equal(MV.reaction(ctx(), 'drawn').react, 'drawn');
  assert.equal(MV.reaction(ctx(), 'indifferent').react, 'calm');
  // shunned (not hated) races are never panicked at or fought
  for (const t of Object.keys(MV.TEMPERS)) assert.ok(!MV.refuses(MV.reaction(ctx({ acc: 'shunned' }), t).react), t);
  // prices: the wary charge more, the kind less
  assert.ok(MV.priceFactor('wary', 'hostile') > 1 && MV.priceFactor('kind', 'hostile') < 1);
});

test('standing: karma, plate, quests, kills, level and this place\'s people, and a ruler\'s writ', () => {
  const g = makeGame(), S = g.S;
  const s0 = g.standing('erantel');
  assert.ok(s0 < 5, `a new monster is nobody (${s0})`);
  S.player.karma = 300; S.rank = 'gold'; S.player.deeds.quests = 12; S.stats.kills = 80; S.factions.erantel = 40; levelUp(g, 16);
  const SO = g.standingOf('erantel');
  assert.deepEqual(Object.fromEntries(SO.parts), { karma: 30, plate: 16, quests: 12, kills: 10, level: 8, 'name here': 10 });
  assert.equal(SO.score, 86);
  S.player.karma = 0; S.rank = 'copper';
  const before = g.standing('carne');
  S.flags['writ.crown'] = 1;
  assert.equal(g.standing('carne'), before + MV.WRIT, 'the King\'s writ holds in the Kingdom');
  assert.equal(g.writRealm('arwintar'), null, 'and not in the Empire');
  S.flags['erantel.sorcerer'] = 1;
  assert.equal(g.writRealm('erantel'), null, 'nor in the Sorcerer King\'s E-Rantel');
});

test('every guild receptionist registers every race, even a level-30 ghost in plain sight', () => {
  const g = makeGame(), S = g.S;
  levelUp(g, 30);
  const clerk = S.npcs.guild_clerk;
  assert.equal(g.monsterReaction(clerk).react, 'wary', 'she is uneasy, but she does not run');
  const root = buildDialogue(g, 'npc', { npc: clerk, ent: null });
  const reg = pick(root, /register as an adventurer/).fn();
  assert.equal(S.rank, 'copper');
  assert.match(reg.text, /registers anyone who can do the work/);
  // a receptionist abroad, or one who would otherwise panic: the guild's people never do
  assert.equal(MV.reaction(ctx({ lvl: 60, npcLvl: 2, role: 'receptionist' }), 'wary').react, 'wary');
});

test('a frightened villager panics; a kind one welcomes you; one who wants a fight squares up', () => {
  const g = makeGame(), S = g.S;
  const find = (role, temper) => Object.values(S.npcs).find((n) => n.role === role && n.alive && !n.canon && !n.unique && MV.temperOf(n) === temper && (n.lvl || 1) <= 2);
  const scared = find('villager', 'afraid') || find('farmer', 'afraid');
  assert.match(buildDialogue(g, 'npc', { npc: scared, ent: null }).text, /M-monster/);
  const kind = find('villager', 'kind') || find('farmer', 'kind');
  const k = buildDialogue(g, 'npc', { npc: kind, ent: null });
  assert.doesNotMatch(k.text, /M-monster/);
  assert.ok(g.priceMods(kind) < g.priceMods(null) + 0.0001, 'the kind charge less');
  // Enri, in the books, judges by deeds
  const enri = buildDialogue(g, 'npc', { npc: S.npcs.enri, ent: null });
  assert.match(enri.text, /what something looks like and what it does/);
  // someone hostile and strong enough: a challenge, with a fight on offer
  const tough = npc('bruiser_1', 'guard', 9, { monsterTemper: 'hostile' }); S.npcs.bruiser_1 = tough;
  const ch = buildDialogue(g, 'npc', { npc: tough, ent: null });
  assert.match(ch.text, /steps into your path/);
  assert.ok(labels(ch).includes('Fight') && labels(ch).includes('Walk away'));
  // the drawn would come along
  const drawn = npc('drifter_1', 'traveler', 3, { monsterTemper: 'drawn', aff: 12 }); S.npcs.drifter_1 = drawn;
  const d = buildDialogue(g, 'npc', { npc: drawn, ent: null });
  pick(d, /Come with me/).fn();
  assert.ok(S.party.includes('drifter_1'), 'they join you');
});

test('the doors that were shut to monsters open with standing', () => {
  const g = makeGame(), S = g.S;
  const mon = (st) => ({ acceptance: 'hostile', exposed: 1, standing: st, rank: 8 });
  S.t = 10 * 3600 + 30 * 86400; S.coin = 99999;
  assert.ok(CT.audienceCheck(S, 'capital', mon(49)).some((p) => /guards will not/.test(p)));
  assert.ok(!CT.audienceCheck(S, 'capital', mon(50)).some((p) => /guards will not/.test(p)), 'the King receives a proven monster');
  assert.ok(!CT.audienceCheck(S, 'arwintar', mon(35)).some((p) => /guards will not/.test(p)), 'the Emperor sooner');
  assert.ok(CAR.enlistCheck(S, 'kingdom', mon(39)).problems.some((p) => /only takes humans/.test(p)));
  assert.ok(!CAR.enlistCheck(S, 'kingdom', mon(40)).problems.some((p) => /only takes humans/.test(p)));
  assert.ok(CAR.licenceCheck(S, mon(10)).problems.some((p) => /will not register/.test(p)));
  assert.ok(!CAR.licenceCheck(S, mon(15)).problems.some((p) => /will not register/.test(p)));
  // kneel before the King, seen for what you are, and he takes you under his protection
  S.player.karma = 10;
  const res = CT.answer(S, 'capital', 'swear', { ctx: mon(55) });
  assert.ok(res.writ && res.flag === 'writ.crown');
  CT.settle(S, res);
  assert.ok(S.flags['writ.crown']);
  assert.ok(!CT.answer(S, 'capital', 'swear', { ctx: mon(55) }).writ, 'once');
  S.player.karma = -50;
  assert.ok(!CT.answer(S, 'arwintar', 'serve', { ctx: { acceptance: 'hostile', exposed: 0 } }).writ, 'not when he cannot see what you are');
  assert.ok(CT.answer(S, 'arwintar', 'serve', { ctx: mon(40) }).writ, 'the Emperor cares only that you are useful');
});

test('adventurers for hire take a monster with a name; Igvarge never; the twins never cared', () => {
  const g = makeGame({ race: 'skeleton' }), S = g.S;
  visit(g);
  S.rank = 'adamantite'; S.hiredOnce = { lakyus: 1 };
  const T = (id) => CM.terms(S, id, g.commissionCtx());
  const monsterLine = (id) => T(id).lines.find((l) => /what you are|sees the dead/.test(l.text));
  assert.ok(!monsterLine('moknach').ok);
  S.player.karma = 400; S.factions.erantel = 60; // standing 32 + 40 + 15 (+ level)
  assert.ok(g.commissionCtx().standing >= 70);
  assert.ok(monsterLine('moknach').ok, 'Moknach has heard what you have done');
  assert.ok(!monsterLine('igvarge').ok, 'Igvarge never');
  assert.ok(monsterLine('tia').ok, 'Tia does not care');
  assert.ok(monsterLine('lakyus').ok, 'Lakyus, for a proven name and a good heart');
  S.player.karma = 100;
  assert.ok(!monsterLine('lakyus').ok, 'but not for a merely decent one');
});

test('caught stealing: some only shout, some go for you, and the story\'s strongest nearly always do', () => {
  assert.equal(MV.catchFightChance({ id: 'ainz', role: 'hero' }), 1);
  assert.ok(MV.catchFightChance({ id: 'nabe', role: 'adventurer' }) >= 0.9);
  assert.ok(MV.catchFightChance({ id: 'momon', role: 'adventurer' }) >= 0.6);
  const farmer = { id: 'f1', role: 'farmer', lvl: 1 }, guard = { id: 'g1', role: 'guard', lvl: 9 };
  assert.ok(MV.catchFightChance(farmer, { lvl: 1 }) < 0.2);
  assert.ok(MV.catchFightChance(guard, { lvl: 1 }) > MV.catchFightChance(guard, { lvl: 20 }), 'they know when they are outmatched');
  assert.equal(MV.catchFightChance({ id: 'c1', role: 'child', lvl: 1 }), 0);
  // the gap in levels makes it hard to twist free of a much stronger grip
  assert.ok(MV.breakFreeChance(1, 0, 60, 5) < 0.05);
  assert.ok(MV.breakFreeChance(3, 50, 3, 5) > 0.5);

  // in the game: your hand in Nabe's pocket, caught; she goes for you, and you can fight or try to twist free
  const g = makeGame({ race: 'human', exposed: 0 }), S = g.S;
  let battle = null;
  g.startBattle = (b) => { battle = b; };
  const r = Math.random;
  Math.random = () => 0.99; // the lift fails...
  const nabe = S.npcs.nabe;
  const root = buildDialogue(g, 'npc', { npc: nabe, ent: null });
  Math.random = () => 0.5; // ...and she does not stop at shouting
  const fail = pick(root, /Pick their pocket/);
  Math.random = (() => { const seq = [0.99, 0.5]; let i = 0; return () => seq[Math.min(i++, seq.length - 1)]; })();
  const caught = fail.fn();
  Math.random = r;
  assert.match(caught.text, /louse/);
  assert.ok(labels(caught).includes('Fight') && labels(caught).some((l) => /Twist free/.test(l)));
  assert.ok(S.bounty.erantel > 0 || Object.values(S.bounty).some((v) => v > 0), 'still a theft on your record');
  pick(caught, /^Fight$/).fn();
  assert.ok(battle, 'a fight starts');
  assert.equal(battle.meta.lethal, false, 'a caught thief is beaten and robbed, not killed');
  assert.ok(battle.meta.caught);
});

test('the stare: only those who would run or fight build it; the kind and the unbothered never cry out', () => {
  const g = makeGame(), S = g.S;
  g.placeAt = () => 'erantel';
  g.mode = 'explore';
  const people = (temper, n = 3) => Array.from({ length: n }, (_, i) => { const id = `${temper}_${i}`; S.npcs[id] = npc(id, 'villager', 1, { monsterTemper: temper }); return { npcId: id, body: { pos: { x: 1000 + i, y: 30, z: 21 } } }; });
  // three people who don't mind monsters: nothing builds, nobody shouts
  let w = people('indifferent').concat(people('kind'));
  g.entities.witnesses = () => w;
  for (let i = 0; i < 30; i++) g.exposureCheck();
  assert.ok(!g.alarm, 'no alarm');
  assert.equal(g.exposeT || 0, 0);
  // three frightened ones: the stare fills, they cry out, and the guards are called
  w = people('afraid');
  for (let i = 0; i < 5 && !g.alarm; i++) g.exposureCheck();
  assert.ok(g.alarm && g.alarm.place === 'erantel', 'the frightened cry out');
  assert.ok(w.every((e) => e.flee > 0), 'and run');
  // only wary watchers: it fills, more slowly, and they keep their distance without crying out
  g.alarm = null; g.toasts.length = 0; g.exposeT = 0;
  S.player.karma = 200; // (the wary panic too, at a bare monster with no name at all)
  w = people('wary');
  for (let i = 0; i < 10; i++) g.exposureCheck();
  assert.ok(!g.alarm);
  assert.ok(g.toasts.some((t) => /keep their distance/.test(t)));
  // someone strong who wants a fight: they square up to you
  g.exposeT = 0;
  const opened = [];
  g.ui.openDialogue = (d) => opened.push(d);
  S.npcs.tough_0 = npc('tough_0', 'guard', 9, { monsterTemper: 'hostile' });
  w = [{ npcId: 'tough_0', body: { pos: { x: 1001, y: 30, z: 21 } } }];
  for (let i = 0; i < 5 && !opened.length; i++) g.exposureCheck();
  assert.match(opened[0]?.text || '', /steps into your path/);
});
