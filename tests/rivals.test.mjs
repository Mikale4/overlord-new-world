// Rival adventurer teams (rpg/rivals.js, and the game and dialogue hooks): they exist in every game and every old
// save, race you for contracts, rise in rank, stop you in the street, wait for you on the road, fight as real
// characters, and remember what you did.
import test from 'node:test';
import assert from 'node:assert/strict';
import { OVERHAUL } from './when.mjs';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { PLACES } = await import('../js/world/geo.js');
const RV = await import('../js/rpg/rivals.js');
const CH = await import('../js/rpg/character.js');
const { Battle, unitFromChar } = await import('../js/rpg/combat.js');
const { ITEMS } = await import('../js/data/items.js');
const { DAY, HOUR } = await import('../js/sim/time.js');

function makeGame(cfg = {}) {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.opened = [];
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false, openDialogue: (node) => g.opened.push(node) }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road', ...cfg });
  g.player.body.pos.x = 1000; g.player.body.pos.z = 20;
  g.mode = 'explore';
  return g;
}
// Run fn with Math.random fixed (the game rolls with it).
function rolling(v, fn) { const r = Math.random; Math.random = () => v; try { return fn(); } finally { Math.random = r; } }
const pick = (node, re) => { const o = node.opts.find((x) => re.test(x.label)); assert.ok(o, `no option ${re} in ${node.opts.map((x) => x.label).join(' | ')}`); return o.fn(); };
const guildJob = (S, o = {}) => ({ id: 'qt_' + Math.random().toString(36).slice(2), tpl: 'wolves', kind: 'kill', rank: 'copper', giver: 'guild', place: 'erantel', title: 'Wolves on the north road', desc: '', state: 'board', posted: S.t, deadline: S.t + 6 * DAY, progress: 0, target: { monster: ['wolf'], n: 3 }, reward: { coin: 120, pts: 3 }, ...o });

test('every game has the three rival teams, with real people in E-Rantel; saves from before get them on load', () => {
  const g = makeGame(), S = g.S;
  for (const [id, R] of Object.entries(RV.RIVALS)) {
    const tm = S.teams[id];
    assert.ok(tm && tm.rival && tm.alive && tm.status === 'town', id);
    assert.equal(tm.members.length, R.members.length);
    for (const m of R.members) {
      const n = S.npcs[m.id];
      assert.ok(n && n.alive && n.place === 'erantel' && n.team === id && n.rival === id && n.build, m.id);
      assert.ok(g.world.plan.buildings[n.home], `${m.id} lives somewhere that exists`);
      for (const it of Object.values(m.equip)) assert.ok(ITEMS[it], `${m.id}: no item ${it}`);
    }
    assert.ok(RV.leaderOf(S, id)?.leader, `${id} has a leader`);
  }
  // an old save: no rival teams or people in it
  S.teams.spur.grudge = 33;
  for (const id of Object.keys(RV.RIVALS)) { for (const m of S.teams[id].members) delete S.npcs[m]; delete S.teams[id]; }
  S.teams.spur = { ...structuredClone(S.teams.swords), name: 'kept' }; // a team already there is left as it is
  assert.ok(g.save('1'));
  assert.ok(g.load('1'));
  assert.equal(g.S.teams.spur.name, 'kept');
  assert.ok(g.S.teams.jackals.rival && g.S.teams.wardens.rival && g.S.npcs.warden_ilse && g.S.npcs.jackal_brock);
});

test('they fight as characters of their class, level and gear, and at half strength while hurt', () => {
  const g = makeGame(), S = g.S;
  for (const id of Object.keys(RV.RIVALS)) for (const n of RV.membersOf(S, id)) {
    const c = RV.fighterOf(n, S.t);
    assert.equal(CH.totalLevel(c), n.lvl, n.id);
    if (!OVERHAUL) assert.equal(c.classes[n.build.cls], n.lvl, n.id); // (in the class tree: the job it is now, and its people's own line)
    for (const [slot, it] of Object.entries(n.build.equip)) assert.equal(c.equip[slot], it, `${n.id} ${slot}`);
    assert.equal(c.hp, CH.derived(c).maxHp);
    n.hurtUntil = S.t + DAY;
    assert.ok(RV.fighterOf(n, S.t).hp <= Math.ceil(CH.derived(c).maxHp / 2));
    n.hurtUntil = 0;
  }
  // a real fight: the Crimson Spur against a level-12 fighter, to the end, with no monster loot tables involved
  const flat = { w: 13, h: 11, ox: 0, oz: 0, height: new Int16Array(143).fill(20), blocked: new Uint8Array(143), water: new Uint8Array(143), blockH: new Float32Array(143) };
  const me = CH.newCharacter({ fixedKit: true, name: 'Hero', race: 'human', cls: 'fighter', isPlayer: true });
  for (let i = 1; i < 12; i++) { CH.gainXP(me, 1e6); CH.addClassLevel(me, 'fighter'); }
  me.equip.main = 'longsword_steel'; CH.restore(me);
  const b = new Battle({ grid: flat, seed: 3, allies: [unitFromChar(me, 'ally', { controlled: false })], enemies: RV.membersOf(S, 'spur').map((n) => unitFromChar(RV.fighterOf(n), 'enemy', { uid: n.id })), inv: [] });
  let turns = 0;
  while (b.state === 'active' && turns < 600) { const u = b.next(); if (!u) break; b.runAI(u); turns++; }
  assert.ok(['victory', 'defeat'].includes(b.state), `the fight ended (${b.state} after ${turns} turns)`);
  assert.equal(b.results().coin, 0);
});

test('a rival may race you for a guild contract; whoever reports first is paid', () => {
  const g = makeGame(), S = g.S;
  S.rank = 'copper';
  // a contract taken from the board: with the dice on their side, a team takes the same job
  const q = guildJob(S);
  S.board.push(q);
  rolling(0, () => g.acceptQuest(q));
  assert.ok(q.race, 'a race began');
  const tm = S.teams[q.race.team];
  assert.equal(tm.status, 'quest'); assert.equal(tm.racing, q.id);
  assert.ok(q.race.until <= q.deadline - 6 * HOUR && q.race.until - S.t >= 12 * HOUR);
  assert.ok(S.journal.some((j) => /took the same contract/.test(j.text || j)));
  // they get back first: the quest is lost, and they are paid for it
  const pts = tm.pts, fame = tm.fame;
  S.t = q.race.until + 1;
  g.hourly(12);
  assert.ok(!S.quests.includes(q) && q.state === 'failed');
  assert.ok(tm.pts > pts && tm.fame > fame && tm.status === 'town' && !tm.racing);
  assert.match(tm.mem.at(-1).text, /Beat you to/);
  // you get back first: they come home empty-handed and resent it
  const q2 = guildJob(S, { title: 'Ogres at the ford' });
  S.board.push(q2);
  rolling(0, () => g.acceptQuest(q2));
  const t2 = S.teams[q2.race.team], grudge = t2.grudge, rp = S.rankPts;
  g.completeQuest(q2);
  assert.ok(t2.grudge > grudge && t2.status === 'town');
  assert.equal(S.rankPts, rp + 3 + 2, 'the contract\'s points and 2 for beating them');
  assert.equal(RV.lastBeat(t2), 'Ogres at the ford');
  // a job that is not the guild's, or that you took while nobody could race, is nobody's race
  const own = guildJob(S, { giver: 'innkeeper_copper' });
  assert.equal(RV.contest(S, own, S.t, () => 0), null);
  const late = guildJob(S, { deadline: S.t + 10 * HOUR });
  assert.equal(RV.contest(S, late, S.t, () => 0), null, 'too little time left to race anyone');
  // a team that fears you, or has a truce with you, leaves your jobs alone
  for (const [, t] of RV.rivalTeams(S)) { t.status = 'town'; t.fear = 60; }
  assert.equal(RV.contest(S, guildJob(S), S.t, () => 0), null);
  for (const [, t] of RV.rivalTeams(S)) { t.fear = 0; t.truce = true; }
  assert.equal(RV.contest(S, guildJob(S), S.t, () => 0), null);
});

test('they work the board on their own, grow a level every third job and earn the next plate', () => {
  const g = makeGame(), S = g.S, tm = S.teams.jackals;
  const lv = RV.membersOf(S, 'jackals').map((n) => n.lvl);
  let up = null;
  for (let i = 0; i < 20 && tm.rank === 'copper'; i++) {
    tm.status = 'quest'; tm.until = S.t;
    for (const l of RV.hourly(S, S.t)) if (/iron-plate/.test(l.text)) up = l;
  }
  assert.equal(tm.rank, 'iron');
  assert.ok(up && up.chronicle && up.rumor);
  assert.ok(RV.membersOf(S, 'jackals').every((n, i) => n.lvl > lv[i] && n.plate === 'iron'));
  // while they are out on a job, their people are not in town
  tm.status = 'quest'; tm.until = S.t + DAY;
  RV.hourly(S, S.t);
  assert.ok(RV.membersOf(S, 'jackals').every((n) => n.away));
});

test('a team that loses too many people breaks up', () => {
  const g = makeGame(), S = g.S;
  g.npcDie('jackal_tamsin', 'test'); g.npcDie('jackal_oddo', 'test');
  const log = RV.hourly(S, S.t);
  assert.ok(!S.teams.jackals.alive && log.some((l) => /broken up/.test(l.text)));
  assert.equal(RV.contest(S, guildJob(S), S.t, () => 0) === 'jackals', false);
});

test('who stops you in the street, and who waits for you on the road', () => {
  const g = makeGame(), S = g.S;
  const spur = S.teams.spur, wardens = S.teams.wardens;
  spur.grudge = 34; assert.ok(!RV.wouldConfront(S, 'spur', S.t));
  spur.grudge = 35; assert.ok(RV.wouldConfront(S, 'spur', S.t));
  wardens.grudge = 50; assert.ok(!RV.wouldConfront(S, 'wardens', S.t), 'the Wardens take more to come to words');
  wardens.grudge = 60; assert.ok(RV.wouldConfront(S, 'wardens', S.t));
  spur.fear = 50; assert.ok(!RV.wouldConfront(S, 'spur', S.t), 'not if they fear you'); spur.fear = 0;
  spur.confronted = S.t - DAY; assert.ok(!RV.wouldConfront(S, 'spur', S.t), 'not twice in two days'); spur.confronted = 0;
  // the street: the leader sees you in E-Rantel
  const P = PLACES.erantel;
  g.player.body.pos.x = P.x; g.player.body.pos.z = P.z;
  assert.equal(g.placeAt(), 'erantel');
  wardens.grudge = 0;
  g.entities.npc.set('spur_gerd', { body: { pos: { x: P.x + 3, y: 30, z: P.z } }, state: 'idle' });
  g.rivalCheck();
  assert.equal(g.opened.length, 1);
  assert.match(g.opened[0].text, /Crimson Spur/);
  g.rivalCheck();
  assert.equal(g.opened.length, 1, 'once is enough');
  // the road: a team that hates you, and thinks it can take you, goes hunting
  wardens.grudge = 90;
  assert.equal(RV.daily(S, S.t, 1, () => 0), null, 'the Wardens never lie in wait for anyone');
  spur.grudge = 90;
  assert.equal(RV.daily(S, S.t, 1, () => 0.9), null, 'nobody goes out on a bad roll');
  assert.equal(RV.daily(S, S.t, 1, () => 0), 'spur', 'the Spur go out; the Wardens never ambush anyone');
  assert.equal(spur.status, 'hunting');
  assert.ok(RV.membersOf(S, 'spur').every((n) => n.away));
  assert.equal(RV.hunter(S), 'spur');
  // too strong a target: they would not try it
  const jack = S.teams.jackals; jack.grudge = 90;
  assert.equal(RV.daily(S, S.t, 30, () => 0), null);
  // open ground away from every settlement, an hour's chance at a time
  let spot = null;
  for (let a = 0; a < 64 && !spot; a++) for (const d of [80, 120, 160, 220]) {
    const x = P.x + Math.cos(a / 10) * d, z = P.z + Math.sin(a / 10) * d;
    g.player.body.pos.x = x; g.player.body.pos.z = z;
    if (!g.placeAt()) { spot = { x, z }; break; }
  }
  assert.ok(spot);
  rolling(0, () => g.rivalCheck());
  assert.equal(g.opened.length, 2);
  assert.match(g.opened[1].text, /Crimson Spur|Gerd/);
  assert.ok(spur.ambushed === S.t);
});

test('the street confrontation: back down, face them down, pay, or settle it in a bout', () => {
  const g = makeGame(), S = g.S, spur = S.teams.spur;
  spur.grudge = 50; spur.respect = 20;
  let node = g.dialogueFor('rival_confront', { team: 'spur' });
  assert.match(node.text, /Every contract we want/);
  pick(node, /stay off your jobs/);
  assert.ok(spur.grudge < 50 && spur.respect < 20);
  // pay: the price, their grudge
  spur.grudge = 50; S.coin = 100000;
  const cost = RV.payOff(S, 'spur');
  node = g.dialogueFor('rival_confront', { team: 'spur' });
  pick(node, /Pay them/);
  assert.equal(S.coin, 100000 - cost);
  assert.ok(spur.grudge <= 15);
  // the Wardens take no money, and offer a fair bout
  const w = S.teams.wardens; w.grudge = 70;
  S.teams.wardens.mem.push({ day: 0, text: 'You beat us to "The bandit fort"' });
  node = g.dialogueFor('rival_confront', { team: 'wardens' });
  assert.match(node.text, /You beat us to 'The bandit fort'/);
  assert.ok(!node.opts.some((o) => /Pay/.test(o.label)));
  let fight = null;
  g.startBattle = (o) => { fight = o; };
  node = pick(node, /Accept the bout/);
  pick(node, /^Fight$/);
  assert.ok(fight && fight.solo && fight.meta.duel && fight.enemies.length === 1 && fight.enemies[0].npcId === 'warden_ilse');
  // you win: they yield, are hurt for days, and think better of you
  const rp = S.rankPts, respect = w.respect;
  for (const u of fight.enemies) u.alive = false;
  fight.onEnd({ state: 'victory' }, { units: fight.enemies });
  assert.ok(S.npcs.warden_ilse.alive && S.npcs.warden_ilse.hurtUntil > S.t);
  assert.ok(w.grudge < 70 && w.respect > respect && S.rankPts === rp + 2);
  // the Spur fight as a team
  spur.grudge = 50;
  node = g.dialogueFor('rival_confront', { team: 'spur' });
  node = pick(node, /your team against theirs/);
  pick(node, /^Fight$/);
  assert.equal(fight.enemies.length, 4);
  assert.ok(!fight.solo);
});

test('the road: pay, talk, run or fight; beaten, their lives are yours', async () => {
  const g = makeGame(), S = g.S, spur = S.teams.spur;
  const hunt = () => { spur.status = 'hunting'; spur.hunt = S.t + DAY; spur.grudge = 90; for (const n of RV.membersOf(S, 'spur')) n.away = true; };
  hunt(); S.coin = 1000;
  let node = g.dialogueFor('rival_ambush', { team: 'spur' });
  pick(node, /coin to let it go/);
  assert.equal(S.coin, 700);
  assert.ok(spur.status === 'town' && spur.grudge === 60 && RV.membersOf(S, 'spur').every((n) => !n.away));
  // talking them down works sometimes
  hunt();
  node = g.dialogueFor('rival_ambush', { team: 'spur' });
  rolling(0, () => pick(node, /Talk them out/));
  assert.equal(spur.status, 'town');
  // fight and win: hurt for days, and you decide
  hunt();
  let fight = null;
  g.startBattle = (o) => { fight = o; };
  node = g.dialogueFor('rival_ambush', { team: 'spur' });
  pick(node, /^Fight$/);
  assert.ok(fight.meta.lethal === false && fight.meta.take === 0.3 && fight.enemies.length === 4);
  assert.ok(fight.enemies.every((u) => u.kind === 'char' && u.npcId));
  for (const u of fight.enemies) u.alive = false;
  fight.onEnd({ state: 'victory' }, { units: fight.enemies });
  assert.equal(spur.status, 'hurt');
  await new Promise((r) => setTimeout(r, 5));
  const spare = g.opened.at(-1);
  assert.match(spare.text, /no guard will ever know/);
  const coin = S.coin, karma = S.player.karma;
  node = pick(spare, /Finish them/);
  pick(node, /Do it/);
  assert.ok(RV.membersOf(S, 'spur').length === 0 && S.coin > coin && S.player.karma < karma - 100);
  assert.ok(S.rumors.some((r) => /never came back/.test(r.text)));
  RV.hourly(S, S.t);
  assert.ok(!S.teams.spur.alive);
  // the Jackals, let go: they owe you their lives, and fear you
  const jack = S.teams.jackals; jack.status = 'hunting'; jack.grudge = 80;
  node = g.dialogueFor('rival_ambush', { team: 'jackals' });
  pick(node, /^Fight$/);
  for (const u of fight.enemies) u.alive = false;
  fight.onEnd({ state: 'victory' }, { units: fight.enemies });
  await new Promise((r) => setTimeout(r, 5));
  pick(g.opened.at(-1), /^Let them go$/);
  assert.ok(jack.grudge < 80 && jack.fear >= 30 && RV.membersOf(S, 'jackals').length === 3);
});

test('a duel lost or a road fight lost costs what it should', () => {
  const g = makeGame(), S = g.S;
  g.battleCtx = () => ({ sun: 1 });
  // lose a bout: you yield, hurt but not robbed of half your coin, and not dead
  S.coin = 1000;
  g.defeat({ meta: { duel: true, solo: true, yieldText: 'You yield.' }, units: [] });
  assert.equal(S.coin, 1000);
  assert.ok(!S.dead && S.player.injured >= 2);
  // lose on the road: robbed of a third, left in the road
  g.defeat({ meta: { lethal: false, take: 0.3 }, units: [] });
  assert.equal(S.coin, 700);
  assert.ok(!S.dead);
});

test('beating rivals who fight as characters is worth experience', () => {
  const g = makeGame(), S = g.S;
  g.player.model = { visible: false };
  const foes = RV.membersOf(S, 'jackals').map((n) => { const u = unitFromChar(RV.fighterOf(n), 'enemy', { uid: n.id }); u.npcId = n.id; u.alive = false; return u; });
  const me = unitFromChar(S.player, 'ally', { uid: 'player' });
  const battle = { state: 'victory', units: [me, ...foes], meta: {}, results: () => ({ state: 'victory', coin: 0, items: [], units: [me, ...foes] }) };
  const xp = S.player.xp;
  g.endBattle(battle);
  assert.ok(S.player.xp > xp, 'experience for beating them');
});

test('talking to them in town: what they remember, apologies, taunts, truces', () => {
  const g = makeGame(), S = g.S, w = S.teams.wardens;
  const ilse = S.npcs.warden_ilse, ent = null;
  w.grudge = 40;
  RV.note(S, 'wardens', 'You beat us to "The bandit fort"', [0, 0, 0]);
  let node = g.dialogueFor('npc', { npc: ilse, ent });
  assert.match(node.text, /We'll talk, you and I/);
  node = pick(node, /About this rivalry/);
  assert.match(node.text, /The bandit fort/);
  pick(node, /sorry/);
  assert.equal(w.grudge, 28);
  node = g.dialogueFor('npc', { npc: ilse, ent });
  node = pick(pick(node, /About this rivalry/), /sorry/);
  assert.match(node.text, /said that already/);
  assert.equal(w.grudge, 28);
  // a truce needs their respect first
  node = pick(g.dialogueFor('npc', { npc: ilse, ent }), /About this rivalry/);
  assert.ok(node.opts.find((o) => /Propose a truce/.test(o.label)).off);
  w.respect = 45; w.grudge = 10;
  node = pick(g.dialogueFor('npc', { npc: ilse, ent }), /About this rivalry/);
  pick(node, /Propose a truce/);
  assert.ok(w.truce);
  assert.equal(RV.contest(S, guildJob(S, { rank: 'gold' }), S.t, () => 0), null, 'no races under a truce');
  // a taunt breaks it
  node = pick(g.dialogueFor('npc', { npc: ilse, ent }), /About this rivalry/);
  node = pick(node, /is a joke/);
  assert.match(node.text, /So much for the truce/);
  assert.ok(!w.truce && w.grudge === 12);
  // the others talk about the team, not the rivalry's terms
  node = pick(g.dialogueFor('npc', { npc: S.npcs.warden_benno, ent }), /About your team/);
  assert.match(node.text, /Lantern Wardens: gold-plate adventurers, 4 of them/);
  assert.equal(node.opts.length, 1);
});
