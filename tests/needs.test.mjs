// Necessary (rpg/needs.js, rpg/lair.js and rpg/creation.js assignNeeds): someone set to it does whatever their lair,
// or your home and guild, needs most that day, and the work they switch to is the work that gets done. Also the
// auto-equip groups of the Party, Followers and Lair tabs (game.js autoGroup): the party's gear is never touched for
// your people or the lair, and they pass gear between themselves.
import test from 'node:test';
import assert from 'node:assert/strict';
import { OVERHAUL } from './when.mjs';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { DAY } = await import('../js/sim/time.js');
const LR = await import('../js/rpg/lair.js');
const CR = await import('../js/rpg/creation.js');
const NEED = await import('../js/rpg/needs.js');
const CH = await import('../js/rpg/character.js');
const AG = await import('../js/rpg/autogear.js');
const Q = await import('../js/sim/quests.js');

const world = new World({});
function makeGame(race = 'troll') {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world;
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: false } };
  g.log = [];
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), packs: [], clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {}, dropLoc() {} };
  g.scenes = { start: () => false, active: null, clearActors() {}, yielded: (_, f) => f(), lairClaim() {}, lairSubmit() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Test', sex: 'f', race, cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road' });
  g.autosave = () => {};
  const j = g.journal.bind(g);
  g.journal = (t, imp) => { g.log.push(t); return j(t, imp); };
  return g;
}
function takeMine(g) {
  const gi = Q.LOCATIONS.mine.groups.findIndex((x) => x.some(([m]) => m === 'troll'));
  g.S.locKilled.mine = [gi];
  return g.claimLair('mine');
}
const here = () => true;

test('a lair set to Necessary: to arms when raiders come, hunting when food runs short, digging what you ordered', () => {
  const g = makeGame(), S = g.S;
  takeMine(g);
  const ids = LR.members(S);
  for (const id of ids) assert.equal(g.setJob(id, 'need'), null);
  // food: the hoard is empty, so some go hunting, and the meat they bring in is real
  S.lair.hoard = [];
  LR.assignNeeds(S, { here });
  const hunters = ids.filter((id) => S.made[id].now === 'hunter');
  assert.ok(hunters.length >= 1, 'someone hunts');
  assert.match(S.made[hunters[0]].why, /food/);
  assert.equal(NEED.jobNow(S.made[hunters[0]]), 'hunter', 'their work today is hunting');
  LR.daily(S, { rng: () => 0.99, t: S.t + DAY, lord: 10, here });
  assert.ok(LR.hoardN(S, 'raw_meat') > 0 || S.lair.books.at(-1).gain > 0, 'meat came in');
  // raiders on the way: everyone set to Necessary stands guard, and the garrison is not caught unready
  LR.hoardAdd(S, 'raw_meat', 60);
  S.lair.raid = { kind: 'kin', at: S.t + 3600, seed: 1 };
  LR.assignNeeds(S, { here });
  assert.ok(ids.every((id) => S.made[id].now === 'guard'), 'all to arms');
  assert.ok(ids.some((id) => NEED.jobNow(S.made[id]) === 'guard'));
  S.lair.raid = null;
  // a room ordered: those who can dig, dig, and the room gets dug
  CH.invAdd(S.inv, 'stone', 12); CH.invAdd(S.inv, 'wood', 8);
  assert.equal(LR.orderDig(S, 'dens', true), null);
  LR.assignNeeds(S, { here });
  assert.ok(ids.filter((id) => S.made[id].now === 'laborer').length >= 3, 'diggers');
  let built = null;
  for (let d = 2; d < 8 && !built; d++) { LR.hoardAdd(S, 'raw_meat', 20); built = LR.daily(S, { rng: () => 0.99, t: S.t + d * DAY, lord: 10, here }).built; }
  assert.equal(built, 'dens', 'Necessary dug it out');
  // nothing pressing (every room dug to its max, food for weeks): they keep watch
  S.lair.rooms = Object.fromEntries(LR.ROOM_ORDER.map((r) => [r, LR.ROOMS[r].max]));
  S.lair.dig = null;
  LR.hoardAdd(S, 'raw_meat', 100);
  const lines = LR.assignNeeds(S, { here });
  assert.ok(ids.every((id) => S.made[id].now === 'guard' && /keeping watch/.test(S.made[id].why)), JSON.stringify(ids.map((id) => [S.made[id].now, S.made[id].why])));
  assert.ok(Array.isArray(lines));
});

test('Necessary is only for those with more than one kind of work; switching back clears it', () => {
  const g = makeGame(), S = g.S;
  takeMine(g);
  const id = LR.members(S).find((x) => LR.rankOf(S, x) === 'member') || LR.members(S).at(-1);
  LR.demote(S, id); LR.demote(S, id);
  if (S.lair.ranks[id] === 'thrall') { S.made[id].types = ['laborer']; S.made[id].job = 'laborer'; }
  assert.match(String(g.setJob(id, 'need')), /one kind of work/);
  const other = LR.members(S).find((x) => x !== id);
  assert.equal(g.setJob(other, 'need'), null);
  assert.ok('now' in S.made[other]);
  assert.equal(g.setJob(other, 'guard'), null);
  assert.ok(!('now' in S.made[other]) && NEED.jobNow(S.made[other]) === 'guard');
});

// home and guild: a plain state, as rpg/creation.js sees it
function home(o = {}) {
  const p = CH.newCharacter({ id: 'player', name: 'P', race: 'human', cls: 'fighter', isPlayer: true });
  const S = { player: p, inv: [], coin: o.coin ?? 100000, house: 'carne_h7', houseChest: [], companions: {}, party: [], made: {}, guild: o.guild || null, discovered: {}, t: 0, npcs: {}, estate: o.estate || null };
  const types = Object.keys(CR.NPC_TYPES).filter((t) => t !== 'mount' && t !== 'familiar');
  for (const [i, lvl] of (o.lvls || [5, 4, 3]).entries()) {
    const id = 'w' + i, c = CH.newCharacter({ id, name: 'Worker' + i, race: 'human', cls: 'fighter' });
    for (let k = 1; k < lvl; k++) { c.pendingLevels++; CH.addClassLevel(c, 'fighter'); }
    S.companions[id] = c; S.npcs[id] = { id, alive: true };
    S.made[id] = { method: 'guild', job: 'need', types, pending: 0, upkeep: 0 };
  }
  return S;
}
const now = (S) => Object.values(S.made).map((m) => m.now).sort();

test('your people set to Necessary: guard the chest, tend the hurt, smelt the ore waiting', () => {
  const S = home();
  S.player.injured = 3;
  S.houseChest = [{ id: 'iron_ore', n: 6 }, { id: 'wood', n: 30 }, { id: 'stone', n: 30 }, { id: 'roast_meat', n: 10 }];
  CR.assignNeeds(S, { day: 1 });
  assert.deepEqual(now(S), ['guard', 'healer', 'smith'], 'a guard for the chest, a healer for you, a smith for the ore');
  const smith = Object.values(S.made).find((m) => m.now === 'smith');
  assert.match(smith.why, /ore/);
  // and the work is done: the ore is smelted
  CR.dailyWork(S, { rng: () => 0.99, day: 1 });
  assert.ok(S.houseChest.some((x) => x.id === 'iron_ingot'), 'smelted');
  // the hurt healed, the ore smelted: nothing pressing, so the purse is filled (trade) instead
  S.player.injured = 0;
  S.houseChest = S.houseChest.filter((x) => x.id !== 'iron_ore' && x.id !== 'iron_ingot');
  const lines = CR.assignNeeds(S, { day: 2, vault: true });
  assert.ok(lines.some((l) => /turned to/.test(l)), 'the change is told');
  assert.ok(Object.values(S.made).every((m) => m.now === 'merchant'), JSON.stringify(now(S)));
});

test('your people set to Necessary: short stores, an empty purse, and raiders at your land', () => {
  const S = home({ coin: 20 });
  CR.assignNeeds(S, { day: 1, vault: true });
  const jobs = now(S);
  assert.ok(jobs.includes('laborer'), 'the stores want wood and stone: ' + jobs);
  assert.ok(jobs.includes('merchant'), 'the purse is nearly empty: ' + jobs);
  assert.ok(jobs.includes('hunter'), 'the stores want food: ' + jobs);
  // the guild sits on your land and raiders come tonight: every guild member set to it stands guard
  const R = home({ guild: { members: ['w0', 'w1', 'w2'], base: 'estate' }, estate: { lots: [], store: { items: [] }, raidAt: { t: 100, seed: 1, kind: 'band' } } });
  R.house = 'carne_h7';
  CR.assignNeeds(R, { day: 1, vault: true });
  assert.deepEqual(now(R), ['guard', 'guard', 'guard']);
});

test('auto-equip for your people and the lair never touches the party\'s gear, and passes gear between them', () => {
  const g = makeGame('human'), S = g.S;
  // two of your people at home, one in your party
  const mk = (id, cls, equip = {}) => {
    const c = CH.newCharacter({ id, name: id, race: 'human', sex: 'm', cls });
    while (CH.totalLevel(c) < 6) { CH.gainXP(c, CH.xpToNext(CH.totalLevel(c))); CH.addClassLevel(c, cls); }
    Object.assign(c.equip, equip); CH.restore(c);
    S.companions[id] = c; S.npcs[id] = { id, alive: true };
    S.made[id] = { method: 'guild', job: null, types: ['guard', 'laborer'], pending: 0, upkeep: 0 };
    return c;
  };
  const home1 = mk('hob', 'mage', { main: 'longsword_steel' }), home2 = mk('ann', 'fighter'), mate = mk('pal', 'fighter', { main: 'greatsword_iron' });
  S.party.push('pal');
  const grp = g.autoGroup('followers');
  assert.ok(grp.includes(home1) && grp.includes(home2) && !grp.includes(mate) && !grp.includes(S.player), 'your people, not the party');
  assert.ok(g.autoGroup('party').includes(mate) && g.autoGroup('party').includes(S.player));
  // shared between them: the steel sword the mage carries goes to the fighter, whose class it suits (#420)
  const A = g.autoCfg();
  A.order = ['ann', 'hob'];
  const p = g.autoEquipPlan(g.autoSort(grp), 'followers');
  assert.equal(p.rows[0].c, home2);
  assert.equal(p.rows[0].to.main, 'longsword_steel', 'passed from one of your people to another');
  assert.ok(!p.rows.some((r) => r.c === mate), 'the party is not in it');
  g.autoEquipApply(p);
  assert.equal(home2.equip.main, 'longsword_steel');
  assert.equal(mate.equip.main, 'greatsword_iron', 'the party\'s gear untouched');
  // with sharing off for your people, nobody takes what another has on
  A.equip.shareFollowers = false;
  const q = g.autoEquipPlan(g.autoSort(grp), 'followers');
  assert.ok(!q.rows.some((r) => r.changes.some((x) => x.to === 'longsword_steel')));
  // a made form (a golem) wears nothing
  mk('gol', 'warrior').form = 'golem';
  assert.ok(!g.autoGroup('followers').some((c) => c.id === 'gol'));
  assert.equal(AG.planEquip([S.companions.gol], S.inv, A).rows.length, 0);
});

test('goblins and their like in the lair wear gear, and it counts in battle; a beast is left out and told why', () => {
  const g = makeGame('goblin'), S = g.S;
  const gi = Q.LOCATIONS.goblincamp.groups.findIndex((x) => x.some(([m]) => m === 'goblin_chief'));
  S.locKilled.goblincamp = [gi];
  g.claimLair('goblincamp');
  const hob = g.makeLairMember('hobgoblin', { lvl: 5 }), wolf = g.makeLairMember('wolf', { lvl: 4 });
  const hc = S.companions[hob], wc = S.companions[wolf];
  assert.ok(CH.wearsGear(hc) && !CH.wearsGear(wc));
  assert.equal(CH.equipProblem(hc, 'longsword_iron', 'main'), null, 'a hobgoblin can take a sword');
  assert.ok(CH.equipProblem(wc, 'longsword_iron', 'main'), 'a wolf cannot');
  assert.ok(CH.wearsGear({ monster: 'skeleton', equip: {} }) && !CH.wearsGear({ monster: 'hamsuke', beast: true, equip: {} }));
  // the lair's auto-equip: the hobgoblin is in it, the wolf is named as left out
  const grp = g.autoGroup('lair');
  assert.ok(grp.includes(hc) && !grp.includes(wc));
  assert.ok(g.autoLeftOut('lair').some((x) => x.name === wc.name && /beast/.test(x.why)));
  // gear it wears adds to the body it fights in
  const bare = g.monsterAlly(hc);
  hc.equip.main = 'longsword_steel'; hc.equip.body = 'chainmail_iron';
  const armed = g.monsterAlly(hc);
  assert.ok(armed.s.dmg[0] > bare.s.dmg[0] && armed.s.def > bare.s.def, 'harder blows and better armour');
  assert.equal(armed.s.dtype, 'slash');
  // a bow gives it a bow's reach
  hc.equip.main = 'longbow_iron'; hc.equip.body = null;
  const bow = g.monsterAlly(hc);
  assert.ok(bow.s.ranged && bow.s.range > 1);
  // auto-equip puts the pack's gear on it (a warrior's, which in the class tree is an axe)
  const arm = OVERHAUL ? 'battleaxe_steel' : 'longsword_steel';
  hc.equip.main = null;
  CH.invAdd(S.inv, arm, 1);
  const all = g.autoEquipPlan(g.autoGroup('lair'), 'lair');
  assert.ok(all.rows.some((r) => r.changes.some((x) => x.to === arm)), 'the weapon goes to one of the goblins');
  const p = g.autoEquipPlan([hc], 'lair');
  assert.ok(p.rows[0].changes.some((x) => x.slot === 'main' && x.to), 'something for its hand');
  // loading keeps a goblin's gear, and still takes a beast's back into the pack
  hc.equip.main = 'longsword_steel'; wc.equip.main = 'dagger_iron';
  assert.ok(g.save('1'));
  assert.ok(g.load('1'));
  assert.equal(g.S.companions[hob].equip.main, 'longsword_steel', 'the hobgoblin keeps its sword');
  assert.equal(g.S.companions[wolf].equip.main, null, 'the wolf\'s dagger is back in the pack');
  assert.ok(CH.invCount(g.S.inv, 'dagger_iron') >= 1);
});
