// Chests: their contents in sections by kind of thing (sim/society.storeSection), and the locks on other people's
// chests that lockpicks (and main strength) get you past (Game.openChest / pickLock / forceLock).
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS, chestLock, lockChance, forceChance, breakChance, forceOdds } = await import('../js/game/game.js');
const { B } = await import('../js/data/blocks.js');
const { World } = await import('../js/world/world.js');
const SOC = await import('../js/sim/society.js');
const CH = await import('../js/rpg/character.js');
const { ITEMS } = await import('../js/data/items.js');
const { RNG } = await import('../js/core/math.js');

function makeGame(cfg = {}) {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.opened = [];
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false, openChest: (c, o) => g.opened.push({ chest: c, o }), openLock: (c, o) => g.opened.push({ lock: c, o }) }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], seesCrime: () => true, syncCompanions() {}, removePack() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'road', ...cfg });
  g.mode = 'explore';
  return g;
}
const withRandom = (vals, fn) => { const r = Math.random; let i = 0; Math.random = () => vals[Math.min(i++, vals.length - 1)]; try { return fn(); } finally { Math.random = r; } };

test('every item falls in one of the storage sections; tools, raw meat, weapons and potions where you would look', () => {
  const keys = new Set(SOC.STORE_SECTIONS.map(([k]) => k));
  for (const id of Object.keys(ITEMS)) assert.ok(keys.has(SOC.storeSection(id)), id);
  assert.equal(SOC.storeSection('lockpick'), 'tool');
  assert.equal(SOC.storeSection('pickaxe'), 'tool');
  const meat = Object.keys(ITEMS).find((id) => /meat/.test(id) && ITEMS[id].type === 'material');
  if (meat) assert.equal(SOC.storeSection(meat), 'food');
  assert.equal(SOC.storeSection('dagger_steel'), 'weapon');
  assert.equal(SOC.storeSection('potion_minor'), 'potion');
  assert.equal(SOC.storeSection('iron_ore'), 'ore');
  assert.equal(SOC.storeSection('nonsense'), 'misc');
});

test('who locks their chests: shops and halls nearly always, homes often, your own and the wild never; caches always', () => {
  const rate = (kind) => { let n = 0, hi = 0; for (let i = 1; i <= 2000; i++) { const l = chestLock(kind, null, true, new RNG(i)); if (l) n++; hi = Math.max(hi, l); } return { r: n / 2000, hi }; };
  const shop = rate('shop'), home = rate('home');
  assert.ok(shop.r > 0.8 && shop.r < 0.9, `shops ${shop.r}`);
  assert.ok(home.r > 0.55 && home.r < 0.65, `homes ${home.r}`);
  assert.equal(shop.hi, 3); assert.equal(home.hi, 2, 'a home lock is simple or fair');
  assert.equal(chestLock(null, null, true, new RNG(3)), 0, 'your own chest');
  assert.equal(chestLock('home', null, false, new RNG(3)), 0, 'nobody lives there');
  assert.equal(chestLock(null, 'bandit_cache', false, new RNG(3)), 2);
  assert.equal(chestLock(null, 'crypt_hoard', false, new RNG(3)), 3);
  assert.equal(chestLock(null, 'wild', false, new RNG(3)), 0);
});

test('the chance at a lock rises with skill, Dexterity and a thief\'s training, falls with the lock, and stays in 5-95%', () => {
  assert.ok(lockChance(1, 40, 12, false) > lockChance(1, 0, 12, false));
  assert.ok(lockChance(1, 0, 16, false) > lockChance(1, 0, 10, false));
  assert.ok(lockChance(2, 0, 10, true) > lockChance(2, 0, 10, false));
  assert.ok(lockChance(3, 20, 12, false) < lockChance(1, 20, 12, false));
  assert.equal(lockChance(3, 0, 3, false), 0.05);
  assert.equal(lockChance(1, 100, 30, true), 0.95);
  assert.ok(Math.abs(lockChance(1, 0, 10, false) - 0.25) < 1e-9, 'an untrained hand opens a simple lock one try in four');
  assert.ok(forceChance(1, 18) > forceChance(1, 10) && forceChance(3, 10) < forceChance(1, 10));
});

test('a locked chest in someone\'s house: the lock screen first, a pick opens it, the skill grows, and it stays open', () => {
  const g = makeGame();
  const S = g.S;
  const owner = Object.values(S.npcs).find((n) => n.alive && n.home && g.world.plan.buildings[n.home]);
  assert.ok(owner, 'someone lives somewhere');
  const b = g.world.plan.buildings[owner.home];
  const blk = { x: b.ox + 1, y: b.oy + 1, z: b.oz + 1 };
  g.openChest(blk, { building: owner.home });
  const key = `${blk.x},${blk.y},${blk.z}`;
  const chest = S.chests[key];
  chest.lock = 2; g.opened.length = 0;
  g.openChest(blk, { building: owner.home });
  assert.ok(g.opened[0].lock === chest, 'a locked chest shows the lock, not its contents');
  assert.equal(g.opened[0].o.owner, owner);

  CH.invRemove(S.inv, 'lockpick', CH.invCount(S.inv, 'lockpick'));
  assert.equal(g.pickLock(chest, g.opened[0].o).open, false, 'no picks, no try');
  CH.invAdd(S.inv, 'lockpick', 3);
  const crimes = S.stats.crimes, t0 = S.t;
  const r1 = withRandom([0.99, 0.99], () => g.pickLock(chest, g.opened[0].o)); // fails, the pick holds
  assert.equal(r1.open, false); assert.equal(chest.lock, 2);
  assert.equal(CH.invCount(S.inv, 'lockpick'), 3);
  assert.ok(S.t - t0 >= 60, 'a try takes a minute');
  assert.equal(S.stats.crimes, crimes + 1, 'picking a lock is a crime');
  withRandom([0.99, 0.1], () => g.pickLock(chest, g.opened[0].o)); // fails, the pick snaps
  assert.equal(CH.invCount(S.inv, 'lockpick'), 2);
  assert.equal(S.stats.crimes, crimes + 1, 'counted once a chest');
  const sk = S.player.skills.lockpicking || 0;
  const r = withRandom([0], () => g.pickLock(chest, g.opened[0].o));
  assert.equal(r.open, true); assert.equal(chest.lock, 0);
  assert.ok(S.player.skills.lockpicking > sk, 'the skill grows');
  g.opened.length = 0;
  g.openChest(blk, { building: owner.home });
  assert.ok(g.opened[0].chest === chest, 'it stays open');
});

test('forcing a lock: no picks needed, loud, and the lock is broken for good', () => {
  const g = makeGame();
  const S = g.S;
  const owner = Object.values(S.npcs).find((n) => n.alive && n.home && g.world.plan.buildings[n.home]);
  const b = g.world.plan.buildings[owner.home];
  const blk = { x: b.ox + 2, y: b.oy + 1, z: b.oz + 2 };
  g.openChest(blk, { building: owner.home });
  const chest = S.chests[`${blk.x},${blk.y},${blk.z}`];
  chest.lock = 3;
  let loud = null;
  const crime = g.crime; g.crime = function (...a) { loud = a[5]?.loud; return crime.apply(this, a); };
  const t0 = S.t;
  assert.equal(withRandom([0.99], () => g.forceLock(chest, { owned: true, owner })).open, false);
  assert.equal(loud, true, 'heard like violence');
  assert.ok(S.t - t0 >= 120);
  assert.equal(withRandom([0], () => g.forceLock(chest, { owned: true, owner })).open, true);
  assert.equal(chest.lock, 0); assert.equal(chest.broken, true);
});

test('forcing can split the chest: likelier with a better lock and with every try', () => {
  assert.ok(breakChance(1, 0) > 0, 'even the first try can split it');
  assert.ok(breakChance(3, 0) > breakChance(1, 0), 'more iron to tear at');
  for (let n = 0; n < 12; n++) assert.ok(breakChance(2, n + 1) >= breakChance(2, n) && breakChance(2, n + 1) <= 0.95, `try ${n + 1}`);
  assert.ok(breakChance(2, 3) > breakChance(2, 0) + 0.2, 'it climbs fast');
  for (const g of [1, 2, 3]) for (const str of [6, 10, 18, 30]) for (let n = 0; n < 15; n++) {
    const o = forceOdds(g, str, n);
    assert.ok(o.open + o.smash <= 1 + 1e-9 && o.open >= 0 && o.open <= forceChance(g, str), `${g}/${str}/${n}`);
  }
  const g = makeGame();
  const S = g.S;
  const owner = Object.values(S.npcs).find((n) => n.alive && n.home && g.world.plan.buildings[n.home]);
  const b = g.world.plan.buildings[owner.home];
  const blk = { x: b.ox + 2, y: b.oy + 1, z: b.oz + 2 };
  g.openChest(blk, { building: owner.home });
  const chest = S.chests[`${blk.x},${blk.y},${blk.z}`];
  chest.lock = 2;
  const before = g.forceOdds(chest).smash;
  assert.equal(withRandom([0.999], () => g.forceLock(chest, { owned: true, owner })).open, false);
  assert.equal(chest.forceTries, 1);
  assert.ok(g.forceOdds(chest).smash > before, 'the next try is likelier to split it');
});

test('a split chest takes what is in it, all but World Items; the coin spills out; an empty wreck is gone', () => {
  const g = makeGame();
  const S = g.S;
  const owner = Object.values(S.npcs).find((n) => n.alive && n.home && g.world.plan.buildings[n.home]);
  const b = g.world.plan.buildings[owner.home];
  const blk = { x: b.ox + 2, y: b.oy + 1, z: b.oz + 2 }, key = `${blk.x},${blk.y},${blk.z}`;
  g.world.setBlock(blk.x, blk.y, blk.z, B.CHEST);
  g.openChest(blk, { building: owner.home });
  const chest = S.chests[key];
  chest.lock = 3; chest.forceTries = 4; chest.coin = 120;
  chest.items = [{ id: 'potion_greater', n: 3 }, { id: 'world_savior', n: 1 }, { id: 'brigandine', n: 1 }];
  const odds = g.forceOdds(chest);
  const r = withRandom([odds.open + odds.smash / 2], () => g.forceLock(chest, { owned: true, owner, key }));
  assert.equal(r.smashed, true); assert.equal(r.open, true, 'something is left to take');
  assert.deepEqual(chest.items.map((it) => it.id), ['world_savior'], 'only the World Item comes through');
  assert.deepEqual(r.lost.map((it) => it.id).sort(), ['brigandine', 'potion_greater']);
  assert.equal(chest.coin, 120, 'the coin spills out');
  assert.equal(chest.lock, 0); assert.equal(chest.smashed, true);
  assert.match(r.text, /splits/); assert.match(r.text, /World Savior/);
  assert.equal(g.world.getBlock(blk.x, blk.y, blk.z), B.CHEST, 'the wreck stays while something is in it');
  g.opened.length = 0;
  g.openChest(blk, { building: owner.home });
  assert.ok(g.opened[0].chest === chest, 'what came through can be taken');
  chest.items = []; chest.coin = 0;
  g.opened.length = 0;
  g.openChest(blk, { building: owner.home });
  assert.equal(g.opened.length, 0, 'nothing to open');
  assert.equal(g.world.getBlock(blk.x, blk.y, blk.z), B.AIR, 'the splinters are cleared away');
  assert.ok(g.world.serializeEdits().some(([, v]) => v === B.AIR), 'and stay gone in the save');
});

test('a split chest with nothing that survives is gone at once', () => {
  const g = makeGame();
  const S = g.S;
  const blk = { x: 40, y: 30, z: 40 }, key = `${blk.x},${blk.y},${blk.z}`;
  g.world.setBlock(blk.x, blk.y, blk.z, B.CHEST);
  S.chests = { [key]: { items: [{ id: 'potion_greater', n: 2 }], coin: 0, lock: 1 } };
  const chest = S.chests[key];
  const odds = g.forceOdds(chest);
  const r = withRandom([odds.open + odds.smash / 2], () => g.forceLock(chest, { owned: false, owner: null, key }));
  assert.equal(r.smashed, true); assert.equal(r.open, false);
  assert.equal(chest.items.length, 0);
  assert.equal(g.world.getBlock(blk.x, blk.y, blk.z), B.AIR);
});

test('a teammate takes a turn at the lock on their own hands, gets three tries at a chest, then gives up on it; you never do', () => {
  const g = makeGame();
  const S = g.S;
  const thief = CH.newCharacter({ name: 'Nell', race: 'human', cls: 'thief', attrs: { str: 8, dex: 18, con: 10, int: 10, wis: 10, cha: 10 } });
  const brute = CH.newCharacter({ name: 'Ox', race: 'human', cls: 'fighter', attrs: { str: 18, dex: 8, con: 14, int: 8, wis: 8, cha: 8 } });
  thief.skills.lockpicking = 30;
  for (const c of [thief, brute]) { S.companions[c.id] = c; S.party.push(c.id); }
  const blk = { x: 40, y: 30, z: 40 }, key = `${blk.x},${blk.y},${blk.z}`;
  S.chests = { [key]: { items: [{ id: 'potion_greater', n: 1 }], coin: 10, lock: 2 } };
  const chest = S.chests[key], o = { owned: false, owner: null, key };
  // their own odds: the thief's hands at a pick, the fighter's back at forcing it
  assert.ok(g.lockChance(2, thief) > g.lockChance(2, S.player) && g.lockChance(2, thief) > g.lockChance(2, brute));
  assert.ok(g.forceOdds(chest, brute).open > g.forceOdds(chest, thief).open);
  assert.equal(g.lockTriesLeft(chest, S.player), Infinity);
  assert.equal(g.lockTriesLeft(chest, thief), 3);
  CH.invAdd(S.inv, 'lockpick', 10);
  const sk = thief.skills.lockpicking;
  // three misses, picking and forcing together, and the thief is done with it
  let r = withRandom([0.99, 0.99], () => g.pickLock(chest, o, thief));
  assert.equal(r.open, false); assert.match(r.text, /Nell's pick slips/);
  assert.ok(thief.skills.lockpicking > sk, 'the one at the lock learns from it');
  assert.equal(g.lockTriesLeft(chest, thief), 2);
  withRandom([0.99, 0.99], () => g.forceLock(chest, o, thief));
  assert.equal(chest.forceTries, 1, 'the wood splits whoever pried at it');
  r = withRandom([0.99, 0.99], () => g.pickLock(chest, o, thief));
  assert.match(r.text, /Nell's last try: they give up on it/);
  assert.equal(g.lockTriesLeft(chest, thief), 0);
  const t0 = S.t, picks = CH.invCount(S.inv, 'lockpick');
  assert.match(g.pickLock(chest, o, thief).text, /given up/);
  assert.match(g.forceLock(chest, o, thief).text, /given up/);
  assert.equal(S.t, t0, 'no time spent on a try that is not made'); assert.equal(CH.invCount(S.inv, 'lockpick'), picks);
  assert.equal(chest.forceTries, 1);
  // the others still have theirs, and you have as many as you like
  assert.equal(g.lockTriesLeft(chest, brute), 3);
  for (let i = 0; i < 5; i++) withRandom([0.99, 0.99], () => g.pickLock(chest, o, S.player));
  assert.equal(g.lockTriesLeft(chest, S.player), Infinity);
  assert.equal(chest.lock, 2);
  // the fighter tears it open
  r = withRandom([0], () => g.forceLock(chest, o, brute));
  assert.equal(r.open, true); assert.match(r.text, /Ox tears the hasp free/);
  assert.equal(chest.lock, 0); assert.equal(chest.broken, true);
  // the count is kept on that chest, in the save: another chest, three fresh tries
  assert.deepEqual(JSON.parse(JSON.stringify(chest.tries)), { [thief.id]: 3, [brute.id]: 1 });
  const other = { items: [], coin: 5, lock: 1 };
  assert.equal(g.lockTriesLeft(other, thief), 3);
  const win = withRandom([0], () => g.pickLock(other, o, thief));
  assert.equal(win.open, true); assert.match(win.text, /Nell gets the lock open/);
});

test('a beast in the party has no hands for a pick but can still force a chest', () => {
  const g = makeGame();
  const S = g.S;
  const beast = CH.newCharacter({ name: 'Fang', race: 'human', cls: 'fighter', attrs: { str: 16, dex: 12, con: 14, int: 4, wis: 10, cha: 6 } });
  beast.beast = true;
  S.companions[beast.id] = beast; S.party.push(beast.id);
  assert.ok(g.partyChars().includes(beast));
  const chest = { items: [], coin: 5, lock: 1 }, o = { owned: false, owner: null };
  CH.invAdd(S.inv, 'lockpick', 3);
  assert.equal(g.canPick(beast), false); assert.equal(g.canPick(S.player), true);
  const t0 = S.t;
  assert.match(g.pickLock(chest, o, beast).text, /no hands/);
  assert.equal(S.t, t0); assert.equal(g.lockTriesLeft(chest, beast), 3, 'not a try');
  withRandom([0.99], () => g.forceLock(chest, o, beast));
  assert.equal(g.lockTriesLeft(chest, beast), 2);
});

test('your own chests are never locked', () => {
  const g = makeGame();
  const S = g.S;
  const bid = Object.keys(g.world.plan.buildings).find((id) => g.chestOwner(id));
  S.house = bid;
  const b = g.world.plan.buildings[bid];
  for (let i = 0; i < 6; i++) { g.opened.length = 0; g.openChest({ x: b.ox + 1 + i, y: b.oy + 1, z: b.oz + 1 }, { building: bid }); assert.ok(g.opened[0].chest, 'opens straight away'); assert.equal(g.opened[0].o.mine, true); }
});
