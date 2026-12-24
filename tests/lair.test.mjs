// Lairs (rpg/lair.js): taken by beating their master in them, held by the peoples the cities hate or shun, governed
// by rank, dug out with materials and labour, raided, and challenged from within.
import test from 'node:test';
import assert from 'node:assert/strict';
import { teachJobs, job } from './when.mjs';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { DAY } = await import('../js/sim/time.js');
const LR = await import('../js/rpg/lair.js');
const CR = await import('../js/rpg/creation.js');
const CH = await import('../js/rpg/character.js');
const Q = await import('../js/sim/quests.js');
const { MONSTERS } = await import('../js/data/monsters.js');

function makeGame(o = {}) {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: false } };
  g.toasts = []; g.log = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false }, { get: (ob, k) => (k in ob ? ob[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {}, dropLoc() {} };
  g.scenes = { start: () => false, active: null, clearActors() {}, yielded: (_, f) => f(), lairClaim: (lid) => g.log.push('claim:' + lid), lairSubmit: (mid) => g.log.push('submit:' + mid) };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Test', sex: 'f', race: o.race || 'troll', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road' });
  g.autosave = () => {};
  const j = g.journal.bind(g);
  g.journal = (t, imp) => { g.log.push(t); return j(t, imp); };
  return g;
}
// the troll in the Old Iron Mine beaten (its group killed); the rest of the mine still standing
function takeMine(g) {
  const gi = Q.LOCATIONS.mine.groups.findIndex((x) => x.some(([m]) => m === 'troll'));
  g.S.locKilled.mine = [gi];
  return g.claimLair('mine');
}
const seq = (...v) => { let i = 0; return () => v[Math.min(i++, v.length - 1)]; };

test('only the peoples the cities hate or shun hold lairs, and never with a guild', () => {
  const S = makeGame({ race: 'human' }).S;
  assert.ok(!LR.canHold(S).ok);
  assert.match(LR.canHold(S).why, /found guilds/);
  const T = makeGame({ race: 'troll' }).S, G = makeGame({ race: 'goblin' }).S;
  assert.ok(LR.canHold(T).ok, 'trolls are hated');
  assert.ok(LR.canHold(G).ok, 'goblins are shunned');
  T.guild = { name: 'X', members: [] };
  assert.ok(!LR.canHold(T).ok);
  assert.match(LR.canClaim(T, 'mine').why, /guild/);
  assert.ok(!LR.canClaim(G, 'cemetery').ok, 'nothing inside a city is a lair');
  assert.ok(!LR.LAIRS.cemetery, 'the crypt under the cemetery is in a city');
  assert.ok(LR.LAIRS.hideout, 'the Death Contract\'s cave can be a monster\'s den');
  for (const [id, D] of Object.entries(LR.LAIRS)) {
    assert.ok(Q.LOCATIONS[id], id + ' is a real location');
    assert.equal(Q.LOCATIONS[id].boss, D.boss, id + ': its boss is its master');
    for (const k of D.kin) assert.ok(MONSTERS[k], k);
    for (const [m] of D.raiders.units) assert.ok(MONSTERS[m], m);
  }
});

test('the Goblin Camp has a chieftain to beat', () => {
  const L = Q.LOCATIONS.goblincamp;
  assert.equal(L.boss, 'goblin_chief');
  assert.ok(L.groups.some((g) => g.some(([m]) => m === 'goblin_chief')));
  assert.ok(MONSTERS.goblin_chief.lvl > MONSTERS.hobgoblin.lvl);
  assert.ok(!MONSTERS.goblin_chief.tags.includes('boss'), 'you can still run from him');
});

test('beating a lair\'s master in it offers the lair; a human is never asked', () => {
  for (const [race, want] of [['troll', true], ['human', false]]) {
    const g = makeGame({ race });
    g.lairAfterFight([{ loc: 'mine', members: [['troll', 18]] }]);
    assert.equal(g.log.includes('claim:mine'), want, race);
  }
  const g = makeGame();
  g.lairAfterFight([{ loc: 'mine', members: [['ogre', 9], ['goblin', 1]] }]);
  assert.ok(!g.log.includes('claim:mine'), 'not without its master');
});

test('taking the Old Iron Mine: its followers submit, the strongest rank highest, and you lead one more', () => {
  const g = makeGame(), S = g.S;
  assert.equal(g.maxParty(), 3);
  takeMine(g);
  assert.ok(LR.holds(S));
  assert.equal(g.maxParty(), 4);
  const ids = LR.members(S);
  assert.equal(ids.length, 5, '3 ogres and 2 goblins were still standing');
  const sec = LR.ofRank(S, 'second');
  assert.equal(sec.length, 1);
  assert.equal(S.companions[sec[0]].monster, 'ogre', 'the strongest is second');
  assert.equal(LR.ofRank(S, 'lieutenant').length, 3);
  for (const id of ids) {
    assert.equal(S.made[id].method, 'lair');
    assert.ok(S.npcs[id].lairNPC && S.npcs[id].guildNPC && S.npcs[id].sched === 'lair');
    assert.equal(CH.totalLevel(S.companions[id]), MONSTERS[S.companions[id].monster].lvl);
  }
  assert.ok(S.cleared.mine, 'the mine counts as cleared');
  assert.ok(!g.guildRequirements().every((r) => r.ok), 'no guild while you hold a lair');
  const c = LR.canClaim(S, 'crypt');
  assert.ok(c.ok && c.swap === 'mine' && !c.lost, 'one lair at a time: taking another gives the mine up');
  // the members fight as their kind, at their level
  const u = g.lairUnit(sec[0], 'ally');
  assert.equal(u.mid, 'ogre');
});

test('ranks: raise and lower, one second, three lieutenants, thralls never rise', () => {
  const g = makeGame(), S = g.S;
  takeMine(g);
  const gob = LR.members(S).filter((id) => S.companions[id].monster === 'goblin');
  const lt = LR.ofRank(S, 'lieutenant');
  assert.match(LR.promote(S, lt[0]), /already have a second/);
  const mem = gob.find((id) => S.lair.ranks[id] === 'member');
  assert.match(LR.promote(S, mem), /lieutenants already/);
  assert.equal(LR.demote(S, lt[0]), null);
  assert.equal(S.lair.ranks[lt[0]], 'member');
  assert.ok(S.lair.m[lt[0]].amb > 0.4, 'put down, and resents it');
  assert.equal(LR.promote(S, mem), null);
  assert.equal(S.lair.ranks[mem], 'lieutenant');
  LR.demote(S, mem); LR.demote(S, mem);
  assert.equal(S.lair.ranks[mem], 'thrall');
  assert.match(LR.promote(S, mem), /captive/);
  assert.match(g.setJob(mem, 'fighter'), /thrall/);
  // command: those who command keep members in line
  const c = LR.command(S);
  assert.ok(c.cap >= c.n);
});

test('digging out a room takes materials and days of the members\' labour', () => {
  const g = makeGame(), S = g.S;
  takeMine(g);
  const ids = LR.members(S);
  assert.ok(LR.digCheck(S, 'dens', true).some((w) => /stone/.test(w)));
  CH.invAdd(S.inv, 'stone', 12); CH.invAdd(S.inv, 'wood', 8);
  LR.hoardAdd(S, 'stone', 4);
  assert.deepEqual(LR.digCheck(S, 'dens', false), [], 'away too, the hoard and your pack both count (the order goes through your second)');
  assert.equal(LR.orderDig(S, 'dens', false), null);
  assert.equal(LR.hoardN(S, 'stone'), 0, 'the hoard is spent first');
  assert.equal(S.inv.find((x) => x.id === 'stone')?.n || 0, 4, 'then only what is still needed from your pack');
  assert.equal(S.inv.find((x) => x.id === 'wood')?.n || 0, 0);
  CH.invRemove(S.inv, 'stone', 4);
  for (const id of ids) S.made[id].job = 'laborer';
  LR.hoardAdd(S, 'raw_meat', 40);
  const here = () => true;
  let built = null;
  for (let d = 0; d < 5 && !built; d++) built = LR.daily(S, { rng: () => 0.99, t: S.t + d * DAY, lord: 10, here }).built;
  assert.equal(built, 'dens');
  assert.equal(S.lair.rooms.dens, 1);
  assert.equal(LR.beds(S), LR.LAIRS.mine.beds + 4);
  // with nothing to dig, labourers gather what the mine has round it
  LR.daily(S, { rng: () => 0.99, t: S.t + 6 * DAY, lord: 10, here });
  assert.ok(LR.hoardN(S, 'iron_ore') > 0);
  // the rooms share no cap: past the mine's old size of 6, every room can still be dug to its own max
  S.lair.rooms = { dens: 3, larder: 1, armoury: 1, hoard: 1 };
  assert.ok(!LR.digCheck(S, 'walls', true).some((w) => /no more room|as much as/.test(w)));
  S.lair.rooms = Object.fromEntries(LR.ROOM_ORDER.map((r) => [r, LR.ROOMS[r].max]));
  assert.equal(Object.values(S.lair.rooms).reduce((x, y) => x + y, 0), LR.ROOMS_MAX);
  for (const r of LR.ROOM_ORDER) assert.ok(LR.digCheck(S, r, true).some((w) => /as much as the lair can take/.test(w)), r);
});

// Hired hands (the Lair tab's Hire hands): a crew that digs the whole room out at once, for a steep price: the labour
// at the work's day rate, times the danger money, times RUSH, and dearer for each room the lair has already.
test('hired hands dig a room out at once, for a steep price; the materials are still the lair\'s', () => {
  const g = makeGame(), S = g.S;
  takeMine(g);
  const ids = LR.members(S);
  // the work and the danger set the rate: cutting rock among monsters (the mine), more among the dead, less in a bandits' cave
  assert.equal(LR.handWage(S, 'tunnel'), Math.round(LR.WORK.rock.wage * 2));
  assert.equal(LR.handWage(S, 'armoury'), Math.round(LR.WORK.iron.wage * 2));
  assert.equal(LR.handsDanger(LR.LAIRS.hideout).x, 1.5);
  assert.equal(LR.handsDanger(LR.LAIRS.crypt).x, 3);
  S.lair.rooms = {};
  const price = LR.hirePrice(S, 'tunnel');
  assert.equal(price, LR.ROOMS.tunnel.labour * LR.handWage(S, 'tunnel') * LR.RUSH, 'ten days of rock-cutting, at a rush');
  assert.ok(price >= 20000, 'a considerable sum: ' + price);
  // you need the price, and the materials
  CH.invAdd(S.inv, 'stone', 10);
  S.coin = price - 1;
  assert.ok(LR.hireCheck(S, 'tunnel', true).some((w) => /asks .* to dig it out at once/.test(w)));
  S.coin = price;
  // away with no second, nobody is there to take them on
  for (const id of ids) if (S.lair.ranks[id] === 'second') S.lair.ranks[id] = 'member';
  assert.ok(LR.hireCheck(S, 'tunnel', false).some((w) => /be at the lair, or name a second/.test(w)));
  // paid: it is dug, at once, with its materials gone into it
  assert.equal(LR.hireHands(S, 'tunnel', true), null);
  assert.equal(S.lair.rooms.tunnel, 1, 'dug out now');
  assert.equal(S.lair.dig, null, 'nothing left to dig');
  assert.equal(S.coin, 0);
  assert.equal(S.inv.find((x) => x.id === 'stone')?.n || 0, 0, 'its materials went into it');
  assert.ok(S.lair.log.some((e) => /paid a crew .* at once/.test(e.text)));
  // the next room is dearer: the lair has one already
  assert.equal(LR.hirePrice(S, 'hoard'), Math.round(LR.ROOMS.hoard.labour * LR.handWage(S, 'hoard') * LR.RUSH * 1.25));
  // a room your own are digging: the crew finishes what is left, at what is left's price
  CH.invAdd(S.inv, 'stone', 16);
  assert.equal(LR.orderDig(S, 'hoard', true), null);
  S.lair.dig.left = 2;
  const rest = LR.hirePrice(S, 'hoard');
  assert.equal(rest, Math.round(2 * LR.handWage(S, 'hoard') * LR.RUSH * 1.25));
  assert.ok(LR.hireCheck(S, 'dens', true).some((w) => /being dug: a crew can only be hired to finish that/.test(w)));
  S.coin = rest + 5;
  assert.equal(LR.hireHands(S, 'hoard', true), null);
  assert.equal(S.lair.rooms.hoard, 1);
  assert.equal(S.coin, 5);
  // hands hired by the day in an older save just go home
  CH.invAdd(S.inv, 'stone', 20); CH.invAdd(S.inv, 'wood', 10);
  assert.equal(LR.orderDig(S, 'walls', true), null);
  S.lair.dig.hands = { n: 4, wage: 80, paid: 160, done: 0 };
  LR.daily(S, { rng: () => 0.99, t: S.t + DAY, lord: 10, here: () => true });
  assert.ok(!S.lair.dig || !S.lair.dig.hands);
});

test('they eat: a hungry lair loses its weakest', () => {
  const g = makeGame(), S = g.S;
  takeMine(g);
  S.lair.hoard = [];
  const n = LR.members(S).length;
  let out = [];
  for (let d = 0; d < 3; d++) out = out.concat(LR.daily(S, { rng: () => 0.99, t: S.t + d * DAY, lord: 10, here: () => true }).desert);
  assert.equal(out.length, 1);
  assert.equal(S.companions[out[0]].monster, 'goblin', 'the weakest goes');
  g.lairGone(out[0], 'hungry');
  assert.equal(LR.members(S).length, n - 1);
  assert.equal(S.made[out[0]].gone, 'left');
});

test('a challenge: rare, from the top ranks; beaten, they train and come back stronger, then give up', () => {
  const g = makeGame(), S = g.S;
  takeMine(g);
  const L = S.lair, sec = LR.ofRank(S, 'second')[0];
  LR.hoardAdd(S, 'raw_meat', 60);
  assert.equal(LR.daily(S, { rng: () => 0, t: S.t, lord: 10, here: () => true }).challenge, null, 'not in the first days');
  L.calm = 0; L.m[sec].amb = 0.8; L.m[sec].accepted = false; L.m[sec].grit = 2;
  for (const id of LR.ofRank(S, 'lieutenant')) L.m[id].amb = 0;
  const ev = LR.daily(S, { rng: () => 0, t: S.t + 9 * DAY, lord: 10, here: () => true });
  assert.equal(ev.challenge, sec);
  const lv = CH.totalLevel(S.companions[sec]);
  let r = g.lairChallengeWon(sec, 'keep');
  assert.ok(!r.gaveUp);
  assert.equal(CH.totalLevel(S.companions[sec]), lv + LR.CHALLENGE.grow, 'they trained');
  assert.ok(L.calm > S.t + 10 * DAY, 'not again soon');
  assert.ok(L.m[sec].next > S.t);
  r = g.lairChallengeWon(sec, 'keep');
  assert.ok(r.gaveUp, 'two tries and done');
  assert.ok(L.m[sec].accepted);
  assert.equal(CH.totalLevel(S.companions[sec]), lv + LR.CHALLENGE.grow, 'no more training once they give up');
  for (let d = 0; d < 30; d++) {
    L.calm = 0; L.challenge = null;
    assert.notEqual(LR.daily(S, { rng: () => 0, t: S.t + (60 + d) * DAY, lord: 10, here: () => true }).challenge, sec, 'accepted, they never try again');
  }
});

test('losing a challenge loses the lair to the challenger; beating them takes it back', () => {
  const g = makeGame(), S = g.S;
  takeMine(g);
  const sec = LR.ofRank(S, 'second')[0], lt = LR.ofRank(S, 'lieutenant')[0];
  g.setJob(lt, 'fighter');
  assert.ok(S.party.includes(lt));
  g.lairLose(sec);
  assert.ok(!LR.holds(S) && S.lair.lost.by === sec);
  assert.ok(!S.party.includes(lt), 'those of the lair go back to it');
  assert.equal(S.made[lt].gone, 'lair');
  assert.equal(g.maxParty(), 3);
  assert.match(g.recruit(S.npcs[lt]), /answer to/);
  const H = LR.holders(S);
  assert.equal(H[0], sec);
  assert.ok(H.length > 1 && H.length <= 4);
  g.lairRetaken();
  assert.ok(LR.holds(S));
  assert.ok(!S.made[lt].gone);
  assert.equal(S.lair.ranks[sec], 'second', 'the ranks are as they were');
});

test('stepping down: your second takes it; with no second it is abandoned', () => {
  const g = makeGame(), S = g.S;
  takeMine(g);
  const sec = LR.ofRank(S, 'second')[0];
  g.lairStepDown();
  assert.equal(S.lair.lost.by, sec);
  assert.ok(S.lair.lost.stepped);
  g.lairAbandon();
  assert.equal(S.lair, null);
  assert.ok(g.guildRequirements().every((r) => r.ok || !/lair/.test(r.text)));
});

test('raids: fought out of your sight; lost, the hoard is plundered and those who fell die, unless there is a back tunnel', () => {
  const g = makeGame(), S = g.S;
  S.player.classes = { fighter: 1 };
  takeMine(g);
  const L = S.lair;
  LR.hoardAdd(S, 'iron_ore', 20);
  // a troll and two ogres at full strength against a lair of goblins: they lose
  for (const id of LR.members(S)) if (S.companions[id].monster === 'ogre') g.lairGone(id, 'test');
  const before = LR.members(S).length;
  L.raid = { kind: 'kin', at: S.t, seed: 7 };
  g.lairRaidUnseen();
  assert.ok(LR.hoardN(S, 'iron_ore') <= 10, 'half the hoard taken');
  assert.ok(LR.members(S).length < before, 'the fallen died');
  assert.ok(L.nextRaid > S.t + 10 * DAY && !L.raid);
  // with a back tunnel nobody dies
  const g2 = makeGame(), S2 = g2.S;
  takeMine(g2);
  for (const id of LR.members(S2)) if (S2.companions[id].monster === 'ogre') g2.lairGone(id, 'test');
  S2.lair.rooms.tunnel = 1;
  const n2 = LR.members(S2).length;
  S2.lair.raid = { kind: 'kin', at: S2.t, seed: 7 };
  g2.lairRaidUnseen();
  assert.equal(LR.members(S2).length, n2);
});

test('the guild sends a team fit for you, a rank higher after each that fails; the cells keep some alive', () => {
  assert.equal(LR.advRank(3), 'copper');
  assert.equal(LR.advRank(10), 'silver');
  assert.equal(LR.advRank(10, 1), 'gold');
  const P = LR.advParty('silver', 42);
  assert.deepEqual(P, LR.advParty('silver', 42), 'the same team each time it is looked at');
  assert.equal(P.members.length, 4);
  const g = makeGame(), S = g.S;
  takeMine(g);
  S.lair.rooms.cells = 1;
  const R = g.lairRaiders({ kind: 'adventurers', rank: 'copper', seed: 3 });
  assert.equal(R.units.length, 4);
  assert.ok(R.units.every((u) => u.kind === 'char'));
  g.lairRaidAfter({ kind: 'adventurers', rank: 'copper', seed: 3 }, R, true, [], false);
  const th = LR.ofRank(S, 'thrall');
  assert.ok(th.length >= 1, 'taken alive');
  assert.equal(S.companions[th[0]].race, 'human');
  assert.deepEqual(S.made[th[0]].types, ['laborer']);
  assert.equal(S.lair.failed, 1);
});

test('a beaten wild monster may submit, if there is a bed; an undead lord can bind the dead', () => {
  const g = makeGame(), S = g.S;
  assert.equal(LR.submits(S, ['ogre'], () => 0), null, 'no lair, nowhere to go');
  takeMine(g);
  assert.equal(LR.submits(S, ['goblin', 'ogre'], () => 0), 'ogre', 'the strongest');
  assert.equal(LR.submits(S, ['ogre'], () => 0.5), null, 'not often');
  assert.equal(LR.submits(S, ['skeleton'], () => 0), null, 'the dead do not yield to a troll');
  assert.equal(LR.submits(S, ['hamsuke', 'brain'], () => 0), null, 'nor the story\'s');
  g.lairAfterFight([{ members: [['dire_wolf', 7]] }]);
  // (the roll decides whether it is offered; when it is, the scene takes it in)
  const id = g.makeLairMember('dire_wolf', { lvl: 7 });
  assert.ok(S.companions[id].beast);
  assert.ok(S.npcs[id].silent, 'a wolf has nothing to say');
  assert.deepEqual(S.made[id].types, ['fighter', 'guard', 'hunter']);
});

test('someone of the story joins your lair, as your second if they yielded in it', () => {
  const g = makeGame(), S = g.S;
  g.claimLair('wiseking', { story: 'hamsuke' });
  assert.ok(LR.holds(S));
  assert.equal(S.lair.ranks.hamsuke, 'second');
  assert.ok(S.npcs.hamsuke.lairNPC && S.flags['hamsuke.joined']);
  assert.equal(S.made.hamsuke.method, 'lair');
  assert.equal(S.lair.m.hamsuke.amb, 0, 'the most loyal retainer that ever lived');
  // and someone else of the story, later, joins as a member
  g.joinStory('clementine');
  assert.equal(S.lair.ranks.clementine, 'member');
  assert.ok(S.lair.m.clementine.amb > 0, 'she may want more, one day');
});

test('a co-op world turned back to Day 1: Clementine, killed in your lair since, is back in it', async () => {
  const CS = await import('../js/game/coopsync.js');
  const V = await import('../js/game/coopvote.js');
  const { START_TIME } = await import('../js/sim/time.js');
  const g = makeGame(), S = g.S;
  g.claimLair('wiseking', { story: 'hamsuke' });
  S.t += 2 * DAY;
  g.joinStory('clementine');
  const rank = S.lair.ranks.clementine;
  S.t += DAY;
  g.lairGone('clementine', 'Killed by a vampire in a ball gown, the night she came for the Death Contract', true);
  g.lairGone('hamsuke', 'Went hungry in your lair, and left');
  assert.equal(S.npcs.clementine.alive, false);
  assert.ok(!S.lair.m.clementine && S.flags['clementine.dead']);
  assert.equal(S.made.clementine.gone, 'dead');
  // the first morning, as a new world begins (Game.startingWorld), and the world turned back to it
  const W = g.startingWorld();
  assert.equal(W.t, START_TIME);
  assert.ok(Object.keys(W.npcs).length > 50 && W.factions && W.board.length, 'people, standing and a board, as a new game has');
  const res = V.rewound(CS.index(S, []), CS.index(W, []), S.npcs, W.t);
  CS.applyWhole(S, V.shareOf(res));
  S.t = W.t;
  assert.equal(S.npcs.clementine.alive, true);
  assert.ok(S.flags['clementine.joined'] && !S.flags['clementine.dead']);
  const back = V.reviveOwn(S);
  assert.deepEqual(back.sort(), ['clementine', 'hamsuke']);
  const names = g.reviveFallen(back);
  assert.equal(names.length, 2);
  assert.equal(S.lair.ranks.clementine, rank, 'back in your lair, at her rank');
  assert.ok(S.lair.m.clementine && S.lair.m.hamsuke, 'Hamsuke too, who left since');
  assert.ok(LR.members(S).includes('clementine'));
  assert.equal(S.made.clementine.gone, undefined);
  assert.ok(g.log.some((t) => /alive again/.test(t)));
  assert.deepEqual(S.fallen, {}, 'nothing left to bring back');
});

test('your lair is a home for what you make: their goods go into the hoard', () => {
  const g = makeGame(), S = g.S;
  assert.ok(!CR.hasHome(S));
  const cap0 = CR.capacity(S).max;
  takeMine(g);
  assert.ok(CR.hasHome(S));
  assert.equal(CR.capacity(S).max, cap0 + 2);
  assert.equal(CR.capacity(S).used, 0, 'the lair\'s members are not your creations');
  S.made.w1 = { method: 'kin', job: 'laborer', pending: 0, upkeep: 0 };
  S.companions.w1 = CH.newCharacter({ id: 'w1', name: 'W', race: 'troll', cls: 'warrior' });
  CR.dailyWork(S, { rng: () => 0.9, day: 1 });
  assert.ok(LR.hoardN(S, 'wood') > 0 && LR.hoardN(S, 'stone') > 0);
});

test('raising your own in a lair: only your own people and the peoples already in it', async () => {
  const g = makeGame({ race: 'ghost' }), S = g.S;
  for (let i = 0; i < 4; i++) { S.player.pendingLevels++; CH.addClassLevel(S.player, 'fighter'); }
  teachJobs(S.player);
  const gi = Q.LOCATIONS.crypt.groups.findIndex((x) => x.some(([m]) => m === 'elder_lich'));
  S.locKilled.crypt = [gi];
  g.claimLair('crypt');
  g.joinStory('clementine');
  const R = LR.lairRaces(S);
  for (const r of ['ghost', 'skeleton', 'human']) assert.ok(R.includes(r), r);
  assert.ok(R.every((r) => ['ghost', 'skeleton', 'zombie', 'human'].includes(r)), R.join());
  const w = { atLair: true };
  g.creationWhere = () => w;
  assert.deepEqual(CR.status(S, 'lair', w).opts.races, R);
  assert.deepEqual(CR.status(S, 'lair', w).opts.types, Object.keys(LR.JOBS), 'only the lair\'s jobs');
  assert.ok(CR.status(S, 'lair', { atLair: false }).why.some((x) => /at your lair/i.test(x)));
  assert.ok(CR.status(S, 'lair', w).why.some((x) => /bed/.test(x)), 'the crypt is full');
  while (LR.bedsUsed(S) >= LR.beds(S)) g.lairGone(LR.ofRank(S, 'member').find((id) => id !== 'clementine'), 'test');
  assert.ok(CR.status(S, 'lair', w).ok);
  const o = { name: 'Vex', sex: 'f', lvl: 3, type: 'hunter', race: 'elf', cls: job('ranger'), traits: ['loyal'] };
  assert.ok(CR.quote(S, 'lair', o, w).problems.some((p) => /race/.test(p)), 'no elves in this lair');
  o.race = 'skeleton';
  assert.ok(CR.quote(S, 'lair', o, w).problems.some((p) => /Bone/.test(p)), 'the dead are raised with bone');
  assert.ok(!CR.quote(S, 'lair', o, w).coin, 'never coin');
  CH.invAdd(S.inv, 'bone', 20);
  const r = g.createNPC('lair', o);
  assert.ok(r.id, r.err);
  assert.equal(S.lair.ranks[r.id], 'member');
  assert.equal(S.lair.m[r.id].amb, 0, 'loyal to a fault');
  assert.equal(S.made[r.id].method, 'lair');
  assert.equal(S.made[r.id].job, 'hunter');
  assert.ok(S.npcs[r.id].lairNPC && S.npcs[r.id].sched === 'lair');
  assert.equal(S.lair.npcBudgetUsed, 3);
  assert.equal(S.inv.find((x) => x.id === 'bone').n, 20 - 8);
  assert.equal(CR.capacity(S).used, 0, 'not counted among your creations');
  // the budget: twice your level
  assert.ok(CR.quote(S, 'lair', { ...o, name: 'Wren', lvl: 5 }, w).problems.some((p) => /budget|bed/.test(p)));
  // sent away, they leave the lair
  g.releaseMade(r.id);
  assert.ok(!LR.members(S).includes(r.id));
  // how much someone you raised wants to climb is in their nature
  assert.equal(LR.madeAmbition([]), 0.15);
  assert.equal(LR.madeAmbition(['cruel']), 0.45);
  assert.equal(LR.madeAmbition(['devoted', 'cruel']), 0);
});

test('a beast in the lair stands for the beastmen', () => {
  const g = makeGame(), S = g.S;
  g.claimLair('wiseking', { story: 'hamsuke' });
  assert.deepEqual(LR.lairRaces(S), ['troll', 'beastman']);
  g.makeLairMember('wolf', { lvl: 2 });
  assert.deepEqual(LR.lairRaces(S), ['troll', 'beastman'], 'a wolf is no human');
});

test('the Hillside Cave: beat Brain in it and it can be your lair, with what is left of his company', async () => {
  const { TIMELINE } = await import('../js/sim/director.js');
  assert.equal(LR.LAIRS.hideout.boss, Q.LOCATIONS.hideout.boss);
  const g = makeGame(), S = g.S;
  g.lairAfterFight([{ loc: 'hideout', members: [['brain', 30]] }]);
  assert.ok(!g.log.includes('claim:hideout'), 'his own scene asks; nothing else does while he is in it');
  const gi = Q.LOCATIONS.hideout.groups.findIndex((x) => x.some(([m]) => m === 'brain'));
  S.locKilled.hideout = [gi];
  g.claimLair('hideout', { story: 'brain' });
  assert.equal(S.lair.ranks.brain, 'second');
  assert.equal(S.made.brain.method, 'lair');
  const men = LR.members(S).filter((id) => id !== 'brain');
  assert.equal(men.length, LR.LAIRS.hideout.beds - 1, 'as many as there are beds stay');
  assert.ok(g.log.some((t) => /scatter/.test(t)), 'the rest scatter');
  assert.ok(men.every((id) => !/Mercenary|Bandit|Lieutenant/.test(S.companions[id].name)), 'men have names');
  assert.ok(LR.lairRaces(S).includes('human'));
  assert.ok(!S.lair.log.some((e) => /broken by an adventurer/.test(e.text)));
  // the night Shalltear comes for the Death Contract: its men at the cave die, Brain runs, the rest are left alone
  const ev = TIMELINE.find((e) => e.id === 'hideout_massacre');
  assert.equal(ev.needs(g), 'lair');
  const wolf = g.makeLairMember('dire_wolf', { lvl: 7 });
  const spared = men[0];
  assert.equal(g.setJob(spared, 'fighter'), null);
  const line = ev.alt(g, false, 'lair');
  assert.match(line, /Shalltear/);
  assert.ok(S.flags['hideout.massacre'] && S.flags['brain.fled']);
  assert.ok(S.npcs.brain.away && S.npcs.brain.alive, 'Brain runs, and lives');
  assert.ok(LR.members(S).includes('brain') && LR.members(S).includes(wolf) && LR.members(S).includes(spared));
  for (const id of men.slice(1)) assert.equal(S.made[id].gone, 'dead');
});

test('an empty lair is yours for the walking in: Brain serving in your Goblin Camp, his company gone, the cave is free', () => {
  const g = makeGame({ race: 'goblin' }), S = g.S;
  const chief = Q.LOCATIONS.goblincamp.groups.findIndex((x) => x.some(([m]) => m === 'goblin_chief'));
  S.locKilled.goblincamp = [chief];
  assert.ok(g.claimLair('goblincamp'));
  const goblins = LR.members(S);
  g.joinStory('brain', false);
  assert.ok(LR.members(S).includes('brain'), 'Brain serves in the camp');
  g.entities.nearestTalkable = () => null;
  const hall = g.world.plan.meta.hideout.hall, p = g.player.body.pos;
  Object.assign(p, { x: hall.x + 0.5, y: hall.y, z: hall.z + 0.5 });
  // his company still holds the cave: nothing to take without a fight
  assert.equal(g.lairEmpty('hideout'), null);
  assert.ok(!g.lookTarget()?.lairEmpty);
  // the company beaten: nobody holds it, and its heart offers it
  S.locKilled.hideout = Q.LOCATIONS.hideout.groups.map((x, i) => i).filter((i) => !Q.LOCATIONS.hideout.groups[i].some(([m]) => m === 'brain'));
  assert.equal(g.lairEmpty('hideout'), 'yours');
  const t = g.lookTarget();
  assert.equal(t?.label, 'Make Hillside Cave your lair');
  g.interact();
  assert.ok(g.log.includes('claim:hideout'), 'the scene asks first');
  // taken: your people come with you, Brain among them
  assert.ok(g.claimLair('hideout', { empty: true }));
  assert.equal(S.lair.id, 'hideout');
  for (const id of [...goblins, 'brain']) assert.ok(LR.members(S).includes(id), `${S.companions[id].name} came along`);
  assert.ok(!S.rumors?.some?.((r) => /beaten in the Death Contract/.test(r.text || '')), 'nobody says Brain was beaten in it');
  assert.equal(g.lairEmpty('hideout'), null, 'it is yours now');
  assert.equal(g.lairEmpty('goblincamp'), 'dead', 'and the camp you left stands empty for whoever walks in');
  // a lair whose master is still in it is never empty, whoever else is gone; nor is a human ever offered one
  assert.equal(g.lairEmpty('mine'), null);
  const h = makeGame({ race: 'human' });
  h.S.locKilled.hideout = [0, 1, 2]; h.S.flags['brain.dead'] = 1; h.entities.nearestTalkable = () => null;
  assert.equal(h.lairEmpty('hideout'), 'dead');
  Object.assign(h.player.body.pos, { x: hall.x + 0.5, y: hall.y, z: hall.z + 0.5 });
  assert.ok(!h.lookTarget()?.lairEmpty, 'the peoples who found guilds are not offered it');
});

// the elder lich in the Sunken Crypt beaten (its group killed)
function beatCryptLich(g) {
  const gi = Q.LOCATIONS.crypt.groups.findIndex((x) => x.some(([m]) => m === 'elder_lich'));
  g.S.locKilled.crypt = [gi];
}

test('tired of your lair: take another, and your people and the hoard come with you; what you dug stays', () => {
  const g = makeGame(), S = g.S;
  takeMine(g);
  const mine = LR.members(S), sec = LR.ofRank(S, 'second')[0];
  LR.hoardAdd(S, 'iron_ore', 12);
  S.lair.rooms.dens = 1;
  S.lair.notoriety = 20;
  beatCryptLich(g);
  const c = LR.canClaim(S, 'crypt');
  assert.ok(c.ok && c.swap === 'mine');
  assert.ok(g.claimLair('crypt'));
  assert.equal(S.lair.id, 'crypt');
  assert.ok(LR.holds(S));
  for (const id of mine) assert.ok(LR.members(S).includes(id), `${S.companions[id].name} came along`);
  assert.ok(LR.members(S).length <= LR.LAIRS.crypt.beds, 'the crypt\'s old followers stay only while there are beds');
  assert.equal(LR.hoardN(S, 'iron_ore'), 12, 'the hoard is carried');
  assert.deepEqual(S.lair.rooms, {}, 'what was dug stays in the mine');
  assert.equal(S.lair.notoriety, 10, 'word of the new place takes a while to get round');
  assert.deepEqual(S.lair.left, ['mine']);
  assert.ok(!S.flags['lair_mine.held'] && S.flags['lair_crypt.held']);
  for (const id of mine) assert.equal(S.npcs[id].place, 'crypt', 'they live at the crypt now');
  assert.equal(S.npcs[sec].title, LR.LAIRS.crypt.name);
  assert.ok(g.log.some((t) => /You leave Old Iron Mine for Sunken Crypt/.test(t)));
  assert.ok(!LR.canClaim(S, 'crypt').ok, 'it is yours already');
});

test('a lair held against you is let go for good when you take another: those you raised yourself come with you', () => {
  const g = makeGame(), S = g.S;
  takeMine(g);
  const raised = g.makeLairMember('goblin', { kind: 'made', why: 'Raised by you' });
  const sec = LR.ofRank(S, 'second')[0], follower = LR.members(S).find((id) => id !== sec && id !== raised);
  g.lairLose(sec);
  assert.ok(S.lair.lost);
  const c = LR.canClaim(S, 'crypt');
  assert.ok(c.ok && c.swap === 'mine' && c.lost, 'no longer stuck: you may take another');
  beatCryptLich(g);
  g.claimLair('crypt');
  assert.equal(S.lair.id, 'crypt');
  assert.ok(LR.holds(S));
  assert.ok(LR.members(S).includes(raised), 'the one you raised follows you to the crypt');
  assert.ok(!S.made[raised].gone);
  assert.ok(!LR.members(S).includes(sec) && S.npcs[sec].alive === false, 'the one who beat you keeps the mine');
  assert.ok(!LR.members(S).includes(follower), 'and the mine\'s followers stay with them');
  assert.ok(g.log.some((t) => /let Old Iron Mine go for good/.test(t)));
});

test('Rimuru retains his learned techniques and evolution on entering a lair',()=>{
  const g=makeGame();
  takeMine(g);
  g.enableRimuru();
  const c=g.S.npcs.rimuru.traveler;
  CH.gainXP(c,2000);
  c.learned.push('bite');
  assert.ok(g.joinStory('rimuru'));
  assert.equal(g.S.companions.rimuru,c);
  assert.equal(g.S.npcs.rimuru.traveler,undefined);
  assert.equal(g.S.lair.ranks.rimuru,'member');
  assert.ok(CH.knownAbilities(c).includes('bite'));
  assert.equal(g.joinStory('rimuru'),null);
});
