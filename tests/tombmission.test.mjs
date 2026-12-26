// Work with the Tomb's own people (data/tomb_missions.js, game/tombmission.js): who trusts you, while the Tomb thinks
// well of you, joins your party for one piece of work and then goes home. Nobody of the Tomb is recruited for good.
import test from 'node:test';
import assert from 'node:assert/strict';
import './when.mjs';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { heightAt } = await import('../js/world/geo.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const { MISSIONS, FRIENDS, BOUT, SPOTS, POOLS } = await import('../js/data/tomb_missions.js');
const { DAY, HOUR, dayOf } = await import('../js/sim/time.js');
const { questTargets } = await import('../js/ui/minimap.js');
const { landingSpot } = await import('../js/rpg/travel.js');
const { rosterOf } = await import('../js/game/pground.js');
const { orderFor } = await import('../js/data/named_days.js');
const Q = await import('../js/sim/quests.js');
const CH = await import('../js/rpg/character.js');
const C = await import('../js/rpg/combat.js');
const NZ = await import('../js/rpg/nazarick.js');
const CV = await import('../js/game/convo.js');
const MIS = await import('../js/game/tombmission.js');
const { buildDialogue } = await import('../js/game/dialogue.js');

function makeGame(o = {}) {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: true } };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false }, { get: (t, k) => (k in t ? t[k] : () => {}) });
  g.entities = { list: [], packs: [], comp: new Map(), npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, respawnNPC() {},
    addPack(p) { const x = { id: 'p1', ents: [], ...p }; this.packs.push(x); return x; }, removePack(p) { this.packs = this.packs.filter((x) => x !== p); }, whoHears: () => ({ join: [], flee: [] }) };
  g.scenes = { start: () => false, active: null, clearActors() {}, yielded: (a, b) => b() };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0; g.refreshPlayerModel = () => {}; g.autosave = () => {};
  g.newGame({ name: 'Test', sex: 'f', race: 'human', cls: 'jb_ranger', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road', ...o });
  g.player.body.pos.x = 1000; g.player.body.pos.z = 20;
  g.S.t = 5 * DAY + 10 * HOUR; // (a day the story wants none of them on)
  return g;
}
const stand = (g, favor = 600) => { const N = NZ.naz(g.S); N.stance = 'servant'; N.favor = 0; NZ.addFavor(g.S, favor); return g; };
const W = (g, id) => { const n = id === 'lupusregina' ? g.S.npcs.lupusregina : null; return { id, name: MISSIONS[id].name, n }; };
const trust = (g, id, v = 80) => { CV.talkRec(g.S, id, MISSIONS[id].name).trust = v; return g; };
const work = (g, id) => MIS.options(g, W(g, id)).find((o) => /work we could do/.test(o.label));
const go = (g, id) => { const node = work(g, id).fn(), o = node.opts[0]; assert.match(o.label, /^Yes\. Let's go/, node.text); return o.fn(); };
// The fight at the marked place, as the world runs it: the pack is there, and is fought.
function meet(g, { down = [], state = 'victory', pack = true, meta = null } = {}) {
  const S = g.S, q = S.quests.find((x) => x.kind === 'mission');
  g.mode = 'explore'; g.battle = null;
  let P = null, onEnd = null, foes;
  if (pack) {
    g.player.body.pos.x = q.spawn.x + 10; g.player.body.pos.z = q.spawn.z;
    g.careersPeriodic();
    P = g.entities.packs.find((p) => p.questId === q.id);
    assert.ok(P, 'they are where the map says');
    g.startBattle = (o) => { onEnd = o.onEnd; foes = o.enemies; return {}; };
    g.engagePack(P);
    delete g.startBattle;
    assert.equal(foes.length, q.target.n);
  } else foes = [C.unitFromMonster('wolf', 'enemy', { lvl: 2 })];
  const units = [C.unitFromChar(S.player, 'ally', { uid: 'player' })];
  for (const id of S.party) { const c = S.companions[id]; units.push(c.monster ? g.monsterAlly(c) : C.unitFromChar(c, 'ally', { uid: id })); }
  for (const u of units) if (down.includes(u.uid)) { u.alive = false; u.hp = 0; }
  if (state === 'victory') for (const u of foes) { u.alive = false; u.hp = 0; }
  const b = { units: [...units, ...foes], state, meta: meta || {}, results: () => ({ state, coin: 0, items: [], xp: 0, kills: [] }), log: [], onEnd: onEnd && ((res) => onEnd({ state }, b)) };
  g.battle = b; g.battleView = { end() {} }; g.hidden = []; g.defeat = () => {}; g.mode = 'battle';
  g.endBattle(b);
  g.mode = 'explore';
  return b;
}
const gone = (g, id) => { assert.ok(!g.S.party.includes(id)); assert.equal(g.S.companions[id], undefined); assert.ok(!NZ.isFallen(g.S, id, g.S.t)); assert.equal(g.S.quests.filter((q) => q.kind === 'mission').length, 0); };

test('the data: everyone has two pieces of work, with places to land, foes who exist and words for each end', () => {
  const world = new World({});
  for (const [k, P] of Object.entries(SPOTS)) assert.ok(landingSpot(world, P.x, P.z, heightAt, null), `${k}: ground to stand on`);
  for (const [k, rows] of Object.entries(POOLS)) { assert.equal(rows.at(-1)[0], 999); for (const [, lead, rest] of rows) for (const m of [lead, ...rest]) assert.ok(MONSTERS[m], `${k}: ${m}`); }
  for (const [id, M] of Object.entries(MISSIONS)) {
    assert.equal(M.jobs.length, 2, id);
    assert.ok(MONSTERS[id]?.unique, `${id} fights as themselves`);
    assert.deepEqual([M.favor, M.trust], id === 'albedo' ? [600, 80] : ['yuri', 'cz', 'solution', 'entoma', 'lupusregina', 'sebas'].includes(id) ? [200, 40] : [400, 60], id);
    for (const J of M.jobs) { for (const k of ['title', 'ask', 'log', 'go', 'done', 'hurt']) assert.ok(J[k]?.length > 5, `${id} ${k}`); for (const a of J.at) assert.ok(SPOTS[a], a); assert.ok(POOLS[J.foes]); assert.ok(J.n >= 4 && J.n <= 6); }
  }
  for (const id of ['ainz', 'momon', 'victim', 'rubedo', 'gargantua']) assert.equal(MISSIONS[id], undefined);
});

test('it takes the Tomb\'s favour and their own trust, and says how much of each', () => {
  const g = makeGame();
  assert.deepEqual(MIS.options(g, W(g, 'yuri')), [], 'a stranger to the Tomb is offered nothing');
  stand(g, 40);
  let t = work(g, 'yuri').fn().text;
  assert.match(t, /200 favour with the Tomb \(you have 40\)/);
  assert.match(t, /her trust at 40 \(it is 0/);
  stand(g, 200); trust(g, 'yuri', 39);
  t = work(g, 'yuri').fn().text;
  assert.doesNotMatch(t, /favour/); assert.match(t, /trust at 40 \(it is 39/);
  trust(g, 'yuri', 40);
  assert.match(work(g, 'yuri').fn().text, /joins your party until it is done/);
  trust(g, 'shalltear', 60);
  assert.match(work(g, 'shalltear').fn().text, /400 favour with the Tomb \(you have 200/);
  stand(g, 599); trust(g, 'albedo', 80);
  assert.match(work(g, 'albedo').fn().text, /600 favour with the Tomb \(you have 599/);
  NZ.naz(g.S).stance = 'enemy';
  assert.deepEqual(MIS.options(g, W(g, 'yuri')), []);
});

test('an hour in their company, once a day, wins trust; so does carrying out an order for Lupusregina', () => {
  const g = stand(makeGame()), hour = () => MIS.options(g, W(g, 'cocytus'))[0], t0 = g.S.t;
  for (let d = 1; d <= 15; d++) {
    assert.ok(!hour().off); const node = hour().fn();
    assert.match(node.text, /\+4 trust/); assert.equal(MIS.trustIn(g.S, 'cocytus'), 4 * d);
    assert.ok(hour().off, 'not twice in a day');
    g.S.t += DAY;
  }
  assert.ok(g.S.t >= t0 + 15 * DAY + HOUR * 14, 'the hours go by');
  assert.ok(MIS.trustIn(g.S, 'cocytus') >= MISSIONS.cocytus.trust, 'fifteen days are enough');
  const n = g.S.npcs.lupusregina, was = n.trust || 0, q = NZ.orderFor(g.S, g.S.t, 10);
  g.S.quests.push(q); g.completeQuest(q);
  assert.equal(n.trust, was + MIS.ORDER_TRUST);
});

test('everyone: they join as themselves, the foes are at the marked place, and they go home when it is done', () => {
  for (const id of Object.keys(MISSIONS)) {
    const g = trust(stand(makeGame()), id), S = g.S, N = NZ.naz(S);
    if (id === 'lupusregina') S.npcs.lupusregina.trust = 80;
    for (let k = 0; k < 2; k++) {
      while (MIS.busyUntil(S, id)) S.t += DAY;
      const f0 = N.favor, c0 = S.coin, t0 = MIS.trustIn(S, id), node = go(g, id), q = S.quests.find((x) => x.kind === 'mission'), c = S.companions[id];
      assert.ok(node.text.length > 20);
      assert.equal(q.title, MISSIONS[id].jobs[k].title, `${id}: the other piece of work the second time`);
      assert.ok(S.party.includes(id) && c.asIs && c.monster === id && CH.totalLevel(c) === MONSTERS[id].lvl);
      assert.ok(NZ.isFallen(S, id, S.t), 'not on their floor meanwhile');
      assert.ok(!NZ.isMinded(S, id));
      const mark = questTargets(g).find((x) => x.q === q);
      assert.ok(mark && Math.hypot(mark.x - q.spawn.x, mark.z - q.spawn.z) < 2, 'marked on the map');
      assert.match(Q.questProgressText(q, g.questCtx()), new RegExp(`with ${MISSIONS[id].name}`));
      assert.ok(!rosterOf(g).includes(c), 'the Ranked Ladder is not for them');
      assert.equal(CH.gainXP(c, 1000).xp, 0);
      const u = g.monsterAlly(c); assert.equal(u.abilities.length > 3, true);
      meet(g);
      gone(g, id);
      assert.equal(g.lastMission.down, false);
      assert.match(g.lastMission.text, /\+8 trust/);
      assert.ok(N.favor >= f0 + 15, id); assert.ok(S.coin > c0);
      assert.ok(MIS.trustIn(S, id) >= t0 + 8, `${id}: ${t0} -> ${MIS.trustIn(S, id)}`);
      assert.match(work(g, id).fn().text, /Not again so soon/);
      S.t += DAY;
    }
    if (id === 'lupusregina') assert.ok(S.npcs.lupusregina.alive && !S.npcs.lupusregina.inParty);
  }
});

test('they go down in it: done, for less trust. Beaten, out of time or sent home: it fails, and they go home', () => {
  let g = trust(stand(makeGame()), 'yuri'); go(g, 'yuri');
  let t0 = MIS.trustIn(g.S, 'yuri');
  meet(g, { down: ['yuri'] }); gone(g, 'yuri');
  assert.equal(g.lastMission.down, true); assert.equal(MIS.trustIn(g.S, 'yuri'), t0 + MIS.HURT_TRUST);
  assert.equal(NZ.naz(g.S).stance, 'servant', 'nobody holds it against you');

  // down in some other fight on the way
  g = trust(stand(makeGame()), 'yuri'); go(g, 'yuri'); t0 = MIS.trustIn(g.S, 'yuri');
  meet(g, { pack: false }); assert.ok(g.S.party.includes('yuri'), 'another fight won changes nothing');
  meet(g, { pack: false, down: ['yuri'] }); gone(g, 'yuri');
  assert.equal(MIS.trustIn(g.S, 'yuri'), t0 + MIS.FAIL_TRUST);

  // your side beaten
  g = trust(stand(makeGame()), 'sebas'); go(g, 'sebas');
  meet(g, { state: 'defeat', down: ['player'] }); gone(g, 'sebas');
  assert.ok(g.S.journal.some((j) => /Quest failed: /.test(j.text)));

  // a practice bout breaks nothing
  g = trust(stand(makeGame()), 'sebas'); go(g, 'sebas');
  meet(g, { pack: false, state: 'defeat', down: ['sebas'], meta: { duel: 'x', spar: true, unhurt: true } });
  assert.ok(g.S.party.includes('sebas'));

  // out of time
  g.S.t += 3 * DAY; g.checkDeadlines(); gone(g, 'sebas');

  // sent home from the party screen, and by the quest log
  g = trust(stand(makeGame()), 'cz'); go(g, 'cz'); g.dismiss('cz'); gone(g, 'cz');
  g = trust(stand(makeGame()), 'cz'); go(g, 'cz'); g.failQuest(g.S.quests.find((q) => q.kind === 'mission'), 'Abandoned.'); gone(g, 'cz');
  assert.match(work(g, 'cz').fn().text, /in 2 days/);
});

test('the dress turned on one of the Tomb ends the work of another', async () => {
  const MIND = await import('../js/game/mindcontrol.js');
  const g = trust(stand(makeGame()), 'yuri'), S = g.S; go(g, 'yuri');
  S.player.equip.body = 'downfall_castle';
  const r = Math.random; Math.random = () => 0;
  try { MIND.mindOption(g, MIND.whoOf(S.npcs.lupusregina)).fn().opts[0].fn(); } finally { Math.random = r; }
  gone(g, 'yuri'); assert.ok(S.party.includes('lupusregina')); assert.ok(NZ.intruder(S));
  assert.deepEqual(MIS.options(g, W(g, 'yuri')), []);
});

test('one at a time, only with room in the party, and never on a day the story needs them', () => {
  const g = trust(trust(stand(makeGame()), 'yuri'), 'cz');
  go(g, 'yuri');
  assert.match(work(g, 'cz').fn().text, /with Yuri Alpha already/);
  g.dismiss('yuri');
  const max = g.maxParty; g.maxParty = () => 0;
  assert.match(work(g, 'cz').fn().text, /party is full/);
  g.maxParty = max;
  // Shalltear is on the roads on days 10 and 11, and lost to the Tomb from day 12 to 14
  trust(g, 'shalltear');
  g.S.t = 9 * DAY + 10 * HOUR;
  assert.match(work(g, 'shalltear').fn().text, /orders from the master/);
  for (const id of Object.keys(MISSIONS)) if (id !== 'lupusregina') for (let d = 0; d < 300; d += 1) {
    if (MIS.busyUntil(g.S, id, d)) continue;
    for (let k = 0; k <= MIS.DAYS; k++) { const o = orderFor(id, d + k, g.S.arcsDone); assert.ok(!o || !(o.task.canon || o.task.whole), `${id} day ${d + k}`); }
  }
});

test('Lupusregina asks in Carne; what is said to them on the way; the save', () => {
  const g = stand(makeGame()), S = g.S, n = S.npcs.lupusregina;
  n.trust = 60;
  const node = buildDialogue(g, 'npc', { npc: n, ent: null });
  assert.ok(node.opts.some((o) => /^Spend an hour with her/.test(o.label)));
  node.opts.find((o) => /work we could do/.test(o.label)).fn().opts[0].fn();
  assert.ok(S.party.includes('lupusregina') && n.inParty);
  const talk = buildDialogue(g, 'companion', { id: 'lupusregina' });
  assert.match(talk.sub, /With you for a piece of work/);
  assert.ok(talk.opts.some((o) => /^Go there now/.test(o.label)));
  assert.ok(!talk.opts.some((o) => /join|Part ways|Mind Control/.test(o.label)), 'nothing here to keep them by');
  const S2 = JSON.parse(JSON.stringify(S));
  assert.equal(MIS.out(S2).q.title, MIS.out(S).q.title);
  talk.opts.find((o) => /^Go home/.test(o.label)).fn().opts[0].fn();
  gone(g, 'lupusregina'); assert.ok(n.alive && !n.inParty);
});

test('foes to match: nearer yours when they are the stronger, nearer theirs when you are', () => {
  assert.equal(MIS.foeLevel(40, 100), 55);
  assert.equal(MIS.foeLevel(100, 100), 95);
  assert.ok(MIS.foeLevel(100, 51) < 75);
  for (const k of Object.keys(POOLS)) for (const L of [4, 20, 50, 95]) { const f = MIS.foesOf(k, L, 6); assert.equal(f.length, 6); for (const [m, l] of f) assert.ok(MONSTERS[m] && l >= 3 && l <= 97); }
});

test('inside the Tomb, each of them offers it from their own menu, and a Gate takes you both straight there', async () => {
  const { Scenes } = await import('../js/game/scenes.js');
  const { FLOOR_DEFS } = await import('../js/game/floor.js');
  const g = makeGame(), S = g.S, E = g.entities;
  Object.assign(E, { nearestTalkable: () => null, groundY: () => null, clear() { this.list = []; },
    makeEnt(kind, model, x, y, z, o = {}) { const e = { kind, model, body: { pos: { x, y, z }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, state: 'idle', ...o }; this.list.push(e); return e; },
    remove(e) { this.list = this.list.filter((x) => x !== e); } });
  Object.assign(g.ui, { openScene: (s) => { g.shown = s; }, closeScene: () => { g.shown = null; } });
  g.scenes = new Scenes(g);
  stand(g, 620);
  for (const id of Object.keys(MISSIONS)) trust(g, id);
  g.mode = 'explore'; g.enterTomb('guest');
  const left = new Set(Object.keys(MISSIONS).filter((id) => id !== 'lupusregina')), pick = (re) => { const o = g.shown?.opts.find((x) => re.test(x.label)); if (o) o.fn(); return !!o; };
  const floors = ['ninth', 'sixth', ...Object.keys(FLOOR_DEFS)];
  for (let day = 5; day < 40 && left.size; day += 1) for (const h of [9, 13, 17, 21]) {
    S.t = day * DAY + h * HOUR;
    for (const f of floors) {
      if (!left.size) break;
      if (f === 'ninth') g.tomb.toNinth?.(); else if (f === 'sixth') g.tomb.toSixth?.(); else g.tomb.toFloor(f);
      for (const e of [...g.tomb.ents]) {
        const who = g.tomb.personOf(e), id = who && (who.id === 'cocytus5' ? 'cocytus' : who.id);
        if (!left.has(id) || NZ.isFallen(S, id, S.t)) continue;
        g.shown = null; g.tomb.use(e);
        const at = g.shown?.opts.find((x) => /work we could do/.test(x.label));
        if (!at) continue;
        assert.ok(g.shown.opts.some((x) => /^Spend an hour with/.test(x.label)), id);
        at.fn();
        assert.ok(g.shown.text.length > 40 && g.shown.opts.length, id);
        assert.ok(pick(/^(Back|Not today)$/), id);
        assert.ok(g.shown.opts.some((x) => /work we could do/.test(x.label)), `${id}: back to their menu`);
        left.delete(id);
      }
    }
  }
  assert.deepEqual([...left], [], 'everyone was found, and offers it');
  // and off with one of them, out of the Tomb
  let e = null;
  for (let day = 41; day < 60 && !e; day++) { S.t = day * DAY + 10 * HOUR; g.tomb.toNinth(); e = g.tomb.ents.find((x) => { const w = g.tomb.personOf(x); return w?.id === 'yuri' && !MIS.busyUntil(S, 'yuri'); }); }
  g.tomb.use(e); assert.ok(pick(/work we could do/)); assert.ok(pick(/^Yes\. Let's go/), g.shown.text);
  assert.ok(!g.tomb.ents.includes(e), 'no second Yuri left standing there');
  assert.ok(pick(/^Go there now, through a Gate/));
  const q = S.quests.find((x) => x.kind === 'mission'), P = g.player.body.pos;
  assert.ok(!g.tomb && !g.city, 'out of the Tomb');
  assert.ok(Math.hypot(P.x - q.spawn.x, P.z - q.spawn.z) < 70, 'by the place on the map');
  assert.ok(S.party.includes('yuri'));
});

test('Zenberu: he never leaves his tribe for you, but a bout a day wins his trust, and at 60 he goes out on work with you, and home', () => {
  const g = makeGame(), S = g.S, n = S.npcs.zenberu, F = FRIENDS.zenberu;
  S.guild = { name: 'Red Wings', base: 'er_forsale_a', founded: 0, members: [], npcBudgetUsed: 0 };
  S.flags['zenberu.beaten'] = 1; n.trust = 0;
  const menu = () => buildDialogue(g, 'npc', { npc: n, ent: null }).opts, ask = () => menu().find((o) => /bigger fight out there/.test(o.label));
  assert.equal(F.jobs.length, 3);
  for (const J of F.jobs) { for (const k of ['title', 'ask', 'log', 'go', 'done', 'hurt']) assert.ok(J[k]?.length > 5, k); for (const a of J.at) assert.ok(SPOTS[a], a); assert.ok(POOLS[J.foes]); }
  assert.ok(!menu().some((o) => /guild|join/i.test(o.label)), menu().map((o) => o.label).join(' / '));
  const no = ask().fn(); assert.match(no.text, /his trust at 60\. It is 0: a bout with him, once a day, adds 15 if you win and 8 if you lose/); assert.equal(no.opts.length, 1);
  assert.ok(menu().some((o) => /I challenge you, chief/.test(o.label)));
  assert.match(menu().find((o) => /I challenge you/.test(o.label)).fn().text, /\+15 trust if you win, \+8 if you lose/);
  n.trust = 60;
  for (let k = 0; k < 3; k++) {
    const t0 = n.trust, c0 = S.coin, r0 = S.factions.lizardmen || 0, f0 = NZ.naz(S).favor, node = ask().fn();
    assert.ok(!/favour/.test(node.text) && /a better name among the lizardmen/.test(node.text), node.text);
    const after = node.opts[0].fn(), q = S.quests.find((x) => x.kind === 'mission'), c = S.companions.zenberu;
    assert.ok(!after.opts.some((o) => /Gate/.test(o.label)), 'on foot');
    assert.equal(q.title, F.jobs[k].title); assert.equal(q.giver, 'zenberu');
    assert.ok(S.party.includes('zenberu') && c.asIs && c.monster === 'zenberu' && CH.totalLevel(c) === 18 && !n.guildNPC);
    assert.equal(g.zenberuDuel(), null, 'no bout while he is out with you');
    const talk = buildDialogue(g, 'companion', { id: 'zenberu' }).opts.map((o) => o.label);
    assert.ok(!talk.some((l) => /Gate/.test(l)) && talk.some((l) => /Go home/.test(l)), talk.join(' / '));
    meet(g);
    gone(g, 'zenberu');
    assert.ok(n.alive && !n.inParty && n.place === 'dragontusk' && !n.guildNPC, 'their chief is home');
    assert.match(g.lastMission.text, /goes home to the Dragon Tusk, singing/); assert.ok(!/favour|oval/.test(g.lastMission.text));
    assert.equal(n.trust, Math.min(100, t0 + 8)); assert.ok(S.coin > c0 && S.factions.lizardmen > r0); assert.equal(NZ.naz(S).favor, f0);
    assert.match(ask().fn().text, /Not again so soon/);
    S.t += DAY;
  }
  // he goes down in it: hurt for a day, no bout and no work
  ask().fn().opts[0].fn(); meet(g, { down: ['zenberu'] }); gone(g, 'zenberu');
  assert.ok(g.zenberuDuel().sore); assert.match(ask().fn().text, /hurt, and will be on his feet again tomorrow/);
  S.t += 2 * DAY;
  // beaten: home, and a little less trust
  const t1 = n.trust; ask().fn().opts[0].fn(); meet(g, { state: 'defeat' }); gone(g, 'zenberu'); assert.equal(n.trust, t1 - 5);
  // the days the lake needs him; and once it is the Tomb's, not beside the Tomb's enemy
  S.t = 30 * DAY; assert.match(ask().fn().text, /stays where his tribe is/);
  g.advanceTime(38 * DAY - S.t); assert.ok(S.flags['lizardmen.subjugated'] && n.alive);
  n.trust = 60; n.hurtUntil = 0; S.t = 45 * DAY; assert.match(ask().fn().opts[0].label, /^Yes\. Let's go, Zenberu/);
  NZ.naz(S).stance = 'enemy'; assert.match(ask().fn().text, /Not while you are the Tomb's enemy/);
});

test('the dress turned on one of the Tomb does not end Zenberu\'s work', async () => {
  const g = stand(makeGame()), S = g.S, n = S.npcs.zenberu, MIND = await import('../js/game/mindcontrol.js'); n.trust = 60;
  MIS.options(g, { id: 'zenberu', name: n.name, n })[0].fn().opts[0].fn();
  MIND.defy?.(g);
  assert.ok(S.party.includes('zenberu') && S.quests.some((q) => q.with === 'zenberu'));
});
