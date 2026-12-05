// Working a job with another adventurer team (sim/teamup.js), and the story's people of the royal capital you can
// now meet there: Gazef Stronoff at home and at the palace gate, Climb, and Blue Rose with Evileye (sim/cityfolk.js
// addCapitalCanon). Teams never come because you call them: they ask you, or pin a job to the board.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { DAY, HOUR } = await import('../js/sim/time.js');
const { cityGenerator } = await import('../js/world/cities.js');
const { buildCityRoster, BLUE_ROSE } = await import('../js/sim/cityfolk.js');
const { scheduleFor } = await import('../js/sim/npcs.js');
const { BOARD_TEMPLATES } = await import('../js/sim/quests.js');
const { GAZEF_HOME } = await import('../js/sim/director.js');
const { RNG } = await import('../js/core/math.js');
const TU = await import('../js/sim/teamup.js');
const CH = await import('../js/rpg/character.js');
const TR = await import('../js/rpg/travel.js');
const TRE = await import('../js/data/treasure.js');
const { buildDialogue } = await import('../js/game/dialogue.js');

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
  g.player.body.pos.x = 1000; g.player.body.pos.z = 20;
  return g;
}
const capGen = cityGenerator('capital', {}), capPlan = capGen.plan;
// the capital's people, as if you had been there (game.js enterCity)
const visit = (g) => { const R = buildCityRoster(capPlan, 'capital'); for (const [id, n] of Object.entries(R)) if (!g.S.npcs[id]) g.S.npcs[id] = n; return R; };
const labels = (g, id) => (buildDialogue(g, 'npc', { npc: g.S.npcs[id], ent: null })?.opts || []).map((o) => o.label);

test('the capital\'s own: Gazef keeps a house near the palace gate, Climb lives in the barracks, Blue Rose at the inn', () => {
  const R = buildCityRoster(capPlan, 'capital');
  for (const id of ['gazef', 'climb', ...BLUE_ROSE]) assert.ok(R[id], id);
  for (const id of BLUE_ROSE) { assert.equal(R[id].team, 'bluerose'); assert.equal(R[id].plate, 'adamantite'); assert.equal(R[id].home, 'cap_inn'); assert.equal(R[id].sex, 'f'); }
  assert.equal(R.evileye.lvl, 45);
  assert.ok(capPlan.buildings[R.gazef.home], 'his house is one of the capital\'s');
  assert.equal(R.climb.home, 'cap_barracks');
  // by day both are at the gate; at night at home
  assert.equal(scheduleFor(R.gazef, 12, 4).anchor, 'work');
  assert.equal(scheduleFor(R.gazef, 23, 4).anchor, 'bed');
  // whoever else lives in Gazef's house keeps it for him
  const others = Object.values(R).filter((n) => n.home === R.gazef.home && n.id !== 'gazef' && n.role !== 'child');
  for (const n of others) assert.match(n.title, /Warrior-Captain/);
});

test('Gazef goes home to the capital after Carne, and away again for the muster at Katze', () => {
  const g = makeGame(), S = g.S;
  g.advanceTime(GAZEF_HOME + HOUR - S.t);
  const n = S.npcs.gazef;
  if (n.alive !== false && !S.flags['katze.camp']) { assert.equal(n.place, 'capital'); assert.ok(!n.away, 'home in the capital'); }
  // in the capital he takes the house the capital gave him (game.js settleCanon)
  g.city = { region: 'capital' }; g.world = { plan: capPlan };
  const R = visit(g);
  g.settleCanon(R);
  assert.equal(n.home, R.gazef.home);
  assert.equal(n.city, 'capital');
});

test('Gazef and Climb spar in the yard by day, once a day, to the first to yield', () => {
  const g = makeGame(), S = g.S;
  S.npcs.gazef.place = 'capital'; S.npcs.gazef.away = false;
  g.city = { region: 'capital', gen: capGen }; g.cityShelter = () => {};
  g.settleCanon(visit(g)); // (game.js enterCity)
  S.t = 10 * DAY + 12 * HOUR;
  let o = null;
  g.startBattle = (x) => { o = x; };
  assert.deepEqual(g.sparWith(S.npcs.climb), { ready: true });
  assert.equal(g.startSpar(S.npcs.climb), null);
  assert.ok(o.solo && o.meta.duel && o.meta.spar && o.meta.lethal === false && !o.canFlee);
  assert.equal(o.enemies[0].mid, 'climb');
  o.onEnd({ state: 'victory' });
  assert.equal(S.flags['climb.spar_won'], 1);
  assert.equal(g.sparWith(S.npcs.climb).ready, false, 'once a day');
  S.t = 11 * DAY + 2 * HOUR;
  assert.equal(g.sparWith(S.npcs.gazef).ready, false, 'not at night');
  S.t = 11 * DAY + 10 * HOUR;
  assert.equal(g.sparWith(S.npcs.gazef).ready, true);
  assert.ok(labels(g, 'gazef').some((l) => /cross swords/i.test(l)), 'offered in talk');
  assert.equal(g.sparWith(S.npcs.peter), null, 'nobody else');
});

test('a spar teaches a little and kills nobody: no treasures, no slain count, no quest kills', () => {
  const g = makeGame(), S = g.S;
  S.t = 70 * DAY + 12 * HOUR;
  g.battleView = { end() {} };
  g.player.model = { visible: false };
  g.ui.showHUD = () => {};
  g.autosave = () => {};
  const u = { side: 'enemy', alive: false, mid: 'gazef', lvl: 32, kind: 'monster' };
  const xp0 = S.player.xp;
  g.endBattle({ meta: { duel: true, spar: true, solo: true }, units: [u], state: 'victory', results: () => ({ coin: 0, items: [] }) });
  assert.ok(!CH.invCount(S.inv, 'razor_edge'), 'Gazef\'s treasures stay with him');
  assert.ok(!S.slain?.gazef);
  assert.ok(S.player.xp > xp0, 'something learned');
});

test('who asks: a team you have met, near your rank; the Swords only after the Bareare shop', () => {
  const g = makeGame(), S = g.S;
  S.rank = 'silver';
  assert.equal(TU.wouldAsk(S, 'kralgra'), false, 'never met Igvarge');
  S.npcs.igvarge.met = true;
  assert.equal(TU.wouldAsk(S, 'kralgra'), false, 'mithril asks no silver');
  S.rank = 'gold';
  assert.equal(TU.wouldAsk(S, 'kralgra'), false, 'nor gold: one rank below at most');
  S.rank = 'platinum';
  assert.equal(TU.wouldAsk(S, 'kralgra'), true);
  // the Swords of Darkness are on the herb trip until Clementine's night is over
  delete S.arcsDone.clementine;
  assert.equal(TU.free(S, 'swords'), false);
  S.arcsDone.clementine = 5 * DAY;
  assert.equal(TU.free(S, 'swords'), S.teams.swords.alive && TU.members(S, 'swords').length > 0);
  // Blue Rose: not until you have been to the capital (their records live there), and they never post on E-Rantel's board
  assert.equal(TU.members(S, 'bluerose').length, 0);
  visit(g);
  assert.equal(TU.members(S, 'bluerose').length, 5);
  assert.equal(TU.TEAMUP.bluerose.post, false);
  S.rank = 'iron'; S.npcs.lakyus.met = true;
  assert.equal(TU.wouldAsk(S, 'bluerose'), false);
  S.riot = { choice: 'line', beaten: [], freed: [] };
  assert.equal(TU.wouldAsk(S, 'bluerose'), true, 'stood on their line the night of the demons');
});

test('jobs and the split: fights only, their top two tiers, half the purse and less of the points', () => {
  const g = makeGame(), S = g.S;
  const jobs = TU.jobsFor(S, 'kralgra', S.t);
  assert.ok(jobs.length);
  for (const tpl of jobs) { const p = tpl.make(new RNG(1)); assert.ok(['kill', 'clear'].includes(p.kind), tpl.k); assert.ok(!tpl.once); }
  const tpl = BOARD_TEMPLATES.find((x) => x.k === 'ogres');
  const q = TU.jointQuest(S, 'kralgra', tpl, new RNG(5), S.t);
  assert.equal(q.team, 'kralgra');
  assert.match(q.title, /^Kralgra: /);
  assert.equal(q.reward.coin, Math.round(q.purse * (1 - TU.SHARE)));
  assert.ok(q.reward.pts >= 1);
});

test('each morning a team may ask or post; never both, never while busy', () => {
  const g = makeGame(), S = g.S;
  S.rank = 'platinum'; S.npcs.igvarge.met = true; S.arcsDone.clementine = 1;
  let asks = 0, posts = 0;
  for (let d = 0; d < 200; d++) {
    for (const tm of Object.values(S.teams)) tm.ask = null;
    S.board = S.board.filter((q) => !q.team);
    for (const a of TU.daily(S, S.t, d * 53 + 11)) { if (a.kind === 'ask') asks++; if (a.kind === 'post') posts++; }
    for (const tid of Object.keys(TU.TEAMUP)) assert.ok(!(S.teams[tid]?.ask && S.board.some((q) => q.team === tid)), tid);
  }
  assert.ok(asks > 0 && posts > 0, `${asks} asks, ${posts} posts`);
  // a team out on its own job asks nobody
  S.teams.kralgra.status = 'quest'; S.teams.kralgra.ask = null;
  for (let d = 0; d < 50; d++) for (const a of TU.daily(S, S.t, d)) assert.notEqual(a.team, 'kralgra');
});

test('taking a joint job: they come along, fight beside you as themselves, and take their share at the end', () => {
  const g = makeGame(), S = g.S;
  S.rank = 'gold';
  const q = TU.jointQuest(S, 'kralgra', BOARD_TEMPLATES.find((x) => x.k === 'ogres'), new RNG(3), S.t);
  S.board.push(q);
  assert.equal(g.takeJointQuest(q), null);
  assert.deepEqual(S.teamUp.ids, ['igvarge']);
  assert.ok(S.npcs.igvarge.inParty);
  assert.ok(!q.race, 'nobody races a team out on it');
  // in a fight, Igvarge stands with you as a character of his build, on his own judgement
  const al = g.battleAllies({});
  const u = al.find((x) => x.uid === 'igvarge');
  assert.ok(u && u.kind === 'char' && u.side === 'ally' && !u.controlled);
  assert.equal(u.lvl, 22);
  assert.equal(u.npcRec, S.npcs.igvarge);
  // reported: half the purse is theirs, they go home
  const coin = S.coin;
  g.completeQuest(q);
  assert.equal(S.coin - coin, q.reward.coin);
  assert.equal(S.teamUp, null);
  assert.ok(!S.npcs.igvarge.inParty);
  assert.equal(S.teams.kralgra.status, 'town');
  assert.ok(S.npcs.igvarge.mem.some((m) => /split it fairly/.test(m.text)), 'he remembers it');
});

test('a member who falls goes home to mend; failing the job sends the rest home', () => {
  const g = makeGame(), S = g.S;
  visit(g); S.arcsDone.clementine = 1;
  const q = TU.jointQuest(S, 'bluerose', BOARD_TEMPLATES.find((x) => x.k === 'ogres'), new RNG(3), S.t);
  assert.equal(g.takeJointQuest(q), null);
  assert.equal(S.teamUp.ids.length, 5);
  const n = TU.drop(S, 'gagaran', S.t);
  assert.ok(n && !n.inParty && n.hurtUntil > S.t);
  assert.equal(S.teamUp.ids.length, 4);
  assert.equal(TU.free(S, 'bluerose'), false, 'not free while one of them mends');
  g.failQuest(q, 'test');
  assert.equal(S.teamUp, null);
  for (const id of BLUE_ROSE) assert.ok(!S.npcs[id].inParty, id);
});

test('builds: each member fights at their own level, a raised Gagaran weaker, and without gear already yours', () => {
  const g = makeGame(), S = g.S;
  visit(g);
  for (const [id, B] of Object.entries(TU.BUILDS)) {
    const n = S.npcs[id];
    if (!n) continue;
    const c = TU.fighterFor(n);
    assert.equal(CH.totalLevel(c), n.lvl, `${id} at level ${n.lvl}`);
    assert.equal(c.pendingLevels, 0, id);
  }
  // raised from the dead after the riot: five levels fewer (game.js settleCanon), once
  g.city = { region: 'capital' }; g.world = { plan: capPlan };
  S.flags['bluerose.raised'] = 1;
  g.settleCanon(); g.settleCanon();
  assert.equal(S.npcs.gagaran.lvl, 25);
  assert.equal(S.npcs.tia.lvl, 24);
  assert.equal(CH.totalLevel(TU.fighterFor(S.npcs.gagaran)), 25);
  // Lakyus's sword is hers until it is yours
  assert.equal(TU.unitFor(S, S.npcs.lakyus, 'ally').ref.equip.main, 'kilineiram');
  S.canonGot = { kilineiram: 1 };
  assert.notEqual(TU.unitFor(S, S.npcs.lakyus, 'ally').ref.equip.main, 'kilineiram');
  // and as enemies they carry the story's pieces
  S.canonGot = {};
  assert.deepEqual(TU.unitFor(S, S.npcs.gagaran, 'enemy').carries, TRE.CANON_POCKETS.gagaran);
  for (const id of ['kilineiram', 'fel_iron', 'gaze_bane']) assert.ok(!TR.BLACKMARKET.includes(id), id);
});

test('Blue Rose: away on their own jobs some days, and back when they are done', () => {
  const g = makeGame(), S = g.S;
  visit(g);
  let away = 0;
  for (let d = 0; d < 60 && !away; d++) for (const a of TU.daily(S, 20 * DAY, d)) if (a.team === 'bluerose' && a.kind === 'away') away++;
  assert.ok(away, 'they go');
  g.settleCanon();
  for (const id of BLUE_ROSE) assert.ok(S.npcs[id].away, `${id} away with them`);
  S.t = S.teams.bluerose.until + 1;
  g.hourly(10);
  assert.equal(S.teams.bluerose.status, 'town');
  for (const id of BLUE_ROSE) assert.ok(!S.npcs[id].away, `${id} home`);
  // never in the days of the demons in the capital
  S.teams.bluerose.status = 'town';
  for (let d = 0; d < 80; d++) for (const a of TU.daily(S, 56 * DAY, d)) assert.ok(!(a.team === 'bluerose' && a.kind === 'away'));
});

test('the capital\'s people talk: each has things to say, and an asking team puts its job to you', () => {
  const g = makeGame(), S = g.S;
  visit(g);
  S.npcs.gazef.place = 'capital'; S.npcs.gazef.city = 'capital'; S.npcs.gazef.away = false;
  for (const id of ['gazef', 'climb', ...BLUE_ROSE]) assert.ok(labels(g, id).length > 2, `${id}: ${labels(g, id).join(' | ')}`);
  S.rank = 'adamantite';
  S.teams.bluerose.ask = { tpl: 'ogres', seed: 9, made: S.t, until: S.t + 3 * DAY };
  assert.ok(labels(g, 'tina').some((l) => /Blue Rose want another blade/.test(l)), 'any of them will put it to you');
  const d = buildDialogue(g, 'npc', { npc: S.npcs.lakyus, ent: null });
  const o = d.opts.find((x) => /another blade/.test(x.label));
  assert.ok(o);
});

test('offStage: nobody is drawn twice (in an event, on the riot line, at court)', () => {
  const g = makeGame();
  g.live = { run: { actors: { climb: {} } } };
  g.riot = { actors: {}, hides: (id) => id === 'lakyus' };
  g.court = { find: (id) => (id === 'gazef' ? {} : null) };
  assert.ok(g.offStage('climb') && g.offStage('lakyus') && g.offStage('gazef'));
  assert.ok(!g.offStage('tina'));
});
