// Your land (rpg/estate.js, world/estate.js): the charter, building over days, hands and wages, the daily work, the
// store, the market, raids, the guild's seat moving there, and travelling to and from it as a map of its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import { teachJobs, job } from './when.mjs';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const CH = await import('../js/rpg/character.js');
const CR = await import('../js/rpg/creation.js');
const EST = await import('../js/rpg/estate.js');
const GB = await import('../js/rpg/guildbase.js');
const W = await import('../js/world/estate.js');
const { DAY, HOUR } = await import('../js/sim/time.js');
const { ITEMS } = await import('../js/data/items.js');

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.opened = [];
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false, openChest: (c, o) => g.opened.push([c, o]) }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), comp: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, rebuildModels() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'road' });
  g.mode = 'explore';
  return g;
}
// land with a finished manor (and whatever else), as if built long ago
function landWith(g, site, kinds = {}) {
  const S = g.S;
  S.coin = 1e6;
  assert.equal(g.buyLand(site), null);
  S.estate.lots[0] = { b: 'manor', start: 0, done: 1 };
  let i = 1;
  for (const [k, n] of Object.entries(kinds)) for (let j = 0; j < n; j++) S.estate.lots[i++] = { b: k, start: 0, done: 1 };
  return S.estate;
}

test('a charter for land: three sites, one to a person', () => {
  const g = makeGame(), S = g.S;
  S.coin = 9000;
  assert.match(g.buyLand('hills'), /money/);
  assert.equal(g.buyLand('meadow'), null);
  assert.equal(S.coin, 1000);
  assert.equal(S.estate.site, 'meadow');
  assert.equal(S.estate.lots.length, EST.LOT_COUNT);
  assert.match(g.buyLand('forest'), /already/);
  for (const k of EST.SITE_ORDER) assert.ok(EST.SITES[k].desc.length > 40 && EST.SITES[k].price > 0, k);
  assert.ok(EST.BUILD_ORDER.length >= 20, 'many buildings to choose from');
  for (const k of EST.BUILD_ORDER) { const D = EST.BUILDINGS[k]; assert.ok(D.name && D.desc && D.cost > 0 && D.days > 0 && D.w <= W.LOT - 2 && D.d <= W.LOT - 2, k); }
});

test('building: the manor first, paid now with materials from the store (the rest bought in), standing days later', () => {
  const g = makeGame(), S = g.S;
  S.coin = 50000;
  g.buyLand('forest');
  assert.ok(EST.buildCheck(S, 3, 'farm').some((p) => /manor/.test(p)), 'nothing before the manor');
  const q = EST.quote(S, 'manor');
  assert.equal(q.buy, 60 * ITEMS.wood.value * 3 + 40 * ITEMS.stone.value * 3, 'an empty store: all of it bought in at three times its worth');
  CH.invAdd(S.estate.store.items, 'wood', 100);
  const q2 = EST.quote(S, 'manor');
  assert.equal(q2.buy, 40 * ITEMS.stone.value * 3);
  const c0 = S.coin;
  assert.ok(EST.build(S, 3, 'manor', S.t));
  assert.equal(S.coin, c0 - q2.total);
  assert.equal(EST.storeCount(S, 'wood'), 40, 'the store gave its timber');
  assert.ok(S.estate.lots[3].building);
  assert.equal(EST.manor(S), false, 'not standing yet');
  assert.ok(EST.buildCheck(S, 3, 'cottage').some((p) => /already stands/.test(p)));
  assert.ok(EST.buildCheck(S, 4, 'manor').some((p) => /already have one/.test(p)));
  g.advanceTime(4 * DAY + HOUR);
  assert.ok(EST.manor(S), 'the manor stands');
  assert.ok(S.journal.some((j) => /manor house on lot 4 is finished/.test(j.text || j)));
  assert.equal(CR.capacity(S).max, 1 + Math.floor(CH.totalLevel(S.player) / 5) + 2, 'it houses two more followers');
});

test('hands and wages: tenants work the buildings in lot order; without hands a building stands idle', () => {
  const g = makeGame(), S = g.S;
  landWith(g, 'hills', { farm: 1, quarry: 1 });
  assert.equal(EST.hands(S), 2, 'the manor\'s household');
  let st = EST.staffing(S);
  assert.deepEqual(st.map((x) => [x.kind, x.ok]), [['farm', true], ['quarry', false]]);
  S.estate.lots[5] = { b: 'cottage', done: 1 };
  st = EST.staffing(S);
  assert.ok(st.every((x) => x.ok), 'a cottage brings four more hands');
  assert.equal(EST.wages(S), (2 + 3) * 3);
  const c0 = S.coin;
  EST.estateDaily(S, 1, true);
  assert.equal(S.coin, c0 - 15);
  assert.equal(EST.storeCount(S, 'wheat'), Math.round(24 * 0.7), 'poor fields in the hills');
  assert.equal(EST.storeCount(S, 'stone'), Math.round(18 * 1.6), 'good stone');
  assert.equal(EST.storeCount(S, 'iron_ore'), Math.round(3 * 1.7));
  S.coin = 3;
  const log = EST.estateDaily(S, 2, true);
  assert.ok(S.estate.unpaid && /could not pay/.test(log.join(' ')));
  assert.equal(EST.storeCount(S, 'wheat'), Math.round(24 * 0.7), 'nobody worked');
});

test('workshops turn the store\'s ore and herbs into ingots and potions; the store fills up; the market sells the surplus', () => {
  const g = makeGame(), S = g.S;
  landWith(g, 'meadow', { cottage: 2, smithy: 1, apothecary: 1, bakery: 1 });
  S.estate.lots[12] = { b: 'farm', done: 1 };
  CH.invAdd(S.estate.store.items, 'iron_ore', 9);
  CH.invAdd(S.estate.store.items, 'enfine_herb', 5);
  EST.estateDaily(S, 1, true);
  assert.equal(EST.storeCount(S, 'iron_ingot'), 4);
  assert.equal(EST.storeCount(S, 'iron_ore'), 1);
  assert.equal(EST.storeCount(S, 'potion_minor'), 2);
  assert.equal(EST.storeCount(S, 'enfine_herb'), 1);
  assert.equal(EST.storeCount(S, 'bread'), 16, 'the day\'s wheat (36 on the meadow) baked into bread, up to 24 of it');
  assert.equal(EST.storeCount(S, 'wheat'), 36 - 24);
  // the market sells what is over what the land keeps back
  S.estate.lots[13] = { b: 'market', done: 1 };
  const c0 = S.coin;
  CH.invAdd(S.estate.store.items, 'wood', 200);
  EST.estateDaily(S, 2, true);
  assert.ok(S.coin > c0 - EST.wages(S), 'it sold something');
  assert.ok(EST.storeCount(S, 'wood') >= 80, 'and kept back the timber the land builds with');
  // a full store
  S.estate.store.items = [{ id: 'stone', n: EST.storeCap(S) }];
  S.estate.lots[10] = { b: 'farm', done: 1 };
  const log = EST.estateDaily(S, 3, true);
  assert.ok(/store on your land is full/.test(log.join(' ')));
  assert.equal(EST.storeCount(S, 'wheat'), 0);
  S.estate.lots[11] = { b: 'storehouse', done: 1 };
  assert.equal(EST.storeCap(S), 300 + 600);
});

test('raids: away, they take a share; there, they come that night to be met; towers, a palisade and the guild\'s guards keep them off', () => {
  const g = makeGame(), S = g.S;
  landWith(g, 'forest', { farm: 1 });
  CH.invAdd(S.estate.store.items, 'wood', 100);
  const p0 = EST.raidChance(S);
  assert.equal(p0, 0.06);
  assert.equal(EST.estateDaily(S, 1, true, () => 0).some((l) => /Raiders/.test(l)), false, 'nothing taken while you are there');
  assert.equal(S.estate.raidAt.t, 86400 + 21 * 3600, 'they come up the road that night instead (game.js landRaid)');
  assert.equal(EST.storeCount(S, 'wood'), 100);
  delete S.estate.raidAt;
  const log = EST.estateDaily(S, 2, false, () => 0);
  assert.ok(log.some((l) => /Raiders/.test(l)));
  assert.equal(EST.storeCount(S, 'wood'), 70, 'they carried off a share');
  S.estate.lots[5] = { b: 'watchtower', done: 1 };
  assert.ok(Math.abs(EST.raidChance(S) - p0 * 0.6) < 1e-9);
  S.estate.works.palisade = { done: 1 };
  assert.ok(Math.abs(EST.raidChance(S) - p0 * 0.3) < 1e-9);
});

test('the map of your land: lots, a sign on each empty one, real buildings with beds, chests, stations and the store', () => {
  const E = EST.newEstate('forest', 0);
  E.lots[0] = { b: 'manor', done: 1 }; E.lots[1] = { b: 'smithy', done: 1 }; E.lots[2] = { b: 'storehouse', done: 1 }; E.lots[3] = { b: 'farm', done: 5, building: true };
  E.lots[4] = { b: 'quarry', done: 1 }; E.lots[5] = { b: 'watchtower', done: 1 }; E.lots[6] = { b: 'g_yard', done: 1 }; E.lots[7] = { b: 'chapel', done: 1 };
  const gen = new W.EstateGenerator({}, E), plan = gen.plan;
  const manor = plan.buildings.est_lot_0;
  assert.ok(manor.beds.length >= 2 && manor.chests.length >= 1 && manor.floors === 2);
  assert.ok(plan.buildings.est_lot_1.stations.some((s) => s.type === 'forge') && plan.buildings.est_lot_1.stations.some((s) => s.type === 'anvil'));
  assert.ok(plan.buildings.est_lot_7.stations.some((s) => s.type === 'altar'));
  const inter = [...plan.interact.values()];
  assert.equal(inter.filter((v) => v.store).length, 2, 'the manor\'s chest and the storehouse\'s open the store');
  assert.ok(inter.some((v) => v.type === 'lot' && v.lot === 3 && /being built/.test(v.label)));
  assert.equal(inter.filter((v) => v.type === 'lot').length, EST.LOT_COUNT - 7);
  for (let i = 0; i < EST.LOT_COUNT; i++) for (let j = i + 1; j < EST.LOT_COUNT; j++) { const a = W.lotRect(i), b = W.lotRect(j); assert.ok(a.x1 < b.x0 || b.x1 < a.x0 || a.z1 < b.z0 || b.z1 < a.z0, `lots ${i} and ${j} overlap`); }
  // every chunk paints, and the manor's door is open onto its road
  for (let cx = 0; cx < 5; cx++) for (let cz = 0; cz < 5; cz++) gen.generate(cx, cz);
  const w = new World({}, gen), d = manor.door;
  assert.ok(w.standable(d.x, d.y, d.z), 'a way in at the door');
  assert.ok(w.standable(manor.inside.x, manor.inside.y, manor.inside.z));
  assert.equal(gen.mapImage().length, 160 * 160 * 4);
  assert.equal(gen.placeAt(80, 80), null, 'no watch and no crimes on your own land');
  assert.ok(gen.exitAt(5, 80));
});

test('travel: your land is a map of its own; time passes on the road; saves keep where you stand there', () => {
  const g = makeGame(), S = g.S;
  landWith(g, 'meadow', {});
  const t0 = S.t, at = { ...g.player.body.pos };
  assert.equal(g.goToLand(), null);
  assert.ok(g.city?.estate);
  assert.equal(S.t - t0, 6 * HOUR);
  assert.ok(Math.abs(S.pos.x - at.x) < 1e-6 && Math.abs(S.pos.z - at.z) < 1e-6, 'where you left the borderlands is kept');
  assert.match(g.goToLand(), /on your land/);
  g.player.body.pos.x = 60.5; g.player.body.pos.z = 81.5;
  const saved = JSON.parse(g.serialize());
  assert.ok(saved.estate.here && Math.abs(saved.estate.pos.x - 60.5) < 1e-6);
  // a bed and a chest on your land are yours
  g.opened = [];
  g.openChest({ x: 1, y: 25, z: 1 }, { store: true });
  assert.equal(g.opened[0][0], S.estate.store);
  // load it again: back on your land where you stood
  const g2 = makeGame();
  const S2 = JSON.parse(JSON.stringify(saved)); S2.settings = g2.settings;
  g2.S = S2; g2.enterEstate(S2.estate.pos);
  assert.ok(g2.city?.estate && Math.abs(g2.player.body.pos.x - 60.5) < 1e-6);
  // and home again
  const t1 = S.t;
  g.leaveEstate();
  assert.equal(g.city, null);
  assert.equal(S.t - t1, 6 * HOUR);
  assert.ok(Math.abs(g.player.body.pos.x - at.x) < 1e-6 && Math.abs(g.player.body.pos.z - at.z) < 1e-6);
  assert.equal(S.estate.here, false);
  S.horse = { id: 'x' }; S.estate.lots[9] = { b: 'stable', done: 1 };
  assert.equal(EST.travelHours(S), 4, 'quicker with a horse and stables');
});

test('the guild\'s seat moves to your land: its rooms are buildings there, its people live and work there', () => {
  const g = makeGame(), S = g.S;
  for (let i = 0; i < 16; i++) { CH.gainXP(S.player, CH.xpToNext(CH.totalLevel(S.player) + S.player.pendingLevels)); CH.addClassLevel(S.player, 'fighter'); }
  teachJobs(S.player);
  S.coin = 1e7;
  S.house = Object.keys(g.world.plan.buildings).find((id) => g.world.plan.buildings[id].kind === 'home');
  S.guild = { name: 'Sky Sleeper', base: S.house, founded: S.t, members: [], npcBudgetUsed: 0, rooms: { infirmary: 1 } };
  const r = g.createNPC('guild', { name: 'Ana', sex: 'f', lvl: 1, type: 'guard', race: 'human', cls: job('fighter'), look: {}, traits: [] });
  const n = S.npcs[r.id];
  assert.equal(n.home, S.house);
  g.buyLand('meadow');
  assert.ok(EST.buildCheck(S, 2, 'g_barracks').some((p) => /seat/.test(p)), 'guild buildings need the seat on your land');
  assert.match(g.moveGuildSeat('estate'), /manor/);
  S.estate.lots[0] = { b: 'manor', done: 1 };
  assert.equal(g.moveGuildSeat('estate'), null);
  assert.equal(S.guild.base, 'estate');
  assert.deepEqual(S.guild.rooms, {}, 'no rooms on the land yet');
  assert.equal(n.place, 'estate'); assert.equal(n.home, 'est_lot_0', 'they live in the manor for now');
  assert.ok(EST.build(S, 2, 'g_barracks', S.t));
  assert.ok(EST.build(S, 3, 'g_vault', S.t));
  g.advanceTime(3 * DAY + HOUR);
  assert.ok(GB.built(S, 'barracks') && GB.built(S, 'vault'));
  assert.equal(n.home, 'est_lot_2', 'into the barracks');
  assert.equal(n.work, 'est_lot_3:work', 'a guard keeps the vault');
  assert.equal(GB.partyBonus(S), 1, 'the barracks there let one more travel with you, as under a house');
  assert.equal(EST.guardsAtLand(S), 1);
  assert.ok(EST.raidChance(S) < EST.SITES.meadow.raid, 'its guards keep raiders off');
  assert.match(EST.demolish(S, 0), /seat/);
  assert.equal(EST.demolish(S, 3), '');
  g.landChanged([3]);
  assert.equal(GB.built(S, 'vault'), false, 'pulled down, the room is gone');
  assert.equal(n.work, null);
  assert.deepEqual(n.workAt, W.guardPosts(S.estate)[0], 'with no vault to mind, a guard stands watch by the road in');
  assert.ok(EST.build(S, 4, 'watchtower', S.t)); g.advanceTime(3 * DAY + HOUR);
  const t = W.lotRect(4);
  assert.ok(Math.abs(n.workAt.x - t.x0) < 4 && Math.abs(n.workAt.z - t.cz) < 2, 'or at the foot of a watchtower\'s stair');
  assert.equal(g.moveGuildSeat('house'), null);
  assert.deepEqual(S.guild.rooms, { infirmary: 1 }, 'the rooms under the house are the guild\'s again');
  assert.equal(n.home, S.house);
});

test('with no house in town, the manor on your land is your home: workers live there and keep their goods in the land\'s store', () => {
  const g = makeGame(), S = g.S;
  for (let i = 0; i < 12; i++) { CH.gainXP(S.player, CH.xpToNext(CH.totalLevel(S.player) + S.player.pendingLevels)); CH.addClassLevel(S.player, 'fighter'); }
  teachJobs(S.player);
  S.coin = 1e7; S.rank = 'iron';
  assert.equal(CR.hasHome(S), false);
  assert.ok(CR.METHODS.apprentice.who(S).some((x) => /home/.test(x)));
  landWith(g, 'hills');
  assert.equal(CR.hasHome(S), true, 'the manor counts');
  assert.equal(CR.METHODS.apprentice.who(S).some((x) => /home/.test(x)), false);
  assert.equal(g.foundGuild('Sky Sleeper'), null);
  assert.equal(S.guild.base, 'estate');
  const r = g.createNPC('guild', { name: 'Bram', sex: 'm', lvl: 3, type: 'laborer', race: 'dwarf', cls: job('fighter'), look: {}, traits: [] });
  assert.equal(r.err, null, 'a worker can be commissioned with only the manor for a home');
  assert.equal(S.npcs[r.id].place, 'estate');
  S.made[r.id].job = 'laborer';
  const before = EST.storeUsed(S);
  CR.dailyWork(S, { rng: () => 0.9, day: 1 });
  assert.ok(EST.storeCount(S, 'wood') > 0 && EST.storeCount(S, 'stone') > 0, 'the labourer\'s wood and stone go to the land\'s store');
  assert.ok(EST.storeUsed(S) > before);
  assert.equal((S.houseChest || []).length, 0, 'not to a house you do not have');
  S.estate.store.items = [{ id: 'iron_ore', n: EST.storeCap(S) }];
  CR.dailyWork(S, { rng: () => 0.9, day: 2 });
  assert.equal(EST.storeUsed(S), EST.storeCap(S), 'a full store takes nothing more');
});

test('a feared or shunned monster is sold no charter until the city will vouch for it: karma 150, standing 40, silver plate, no bounty', () => {
  for (const race of ['goblin', 'vampire']) { // shunned, feared
    const g = makeGame(), S = g.S;
    S.player.race = race;
    S.coin = 1e6;
    const bars = g.charterBars();
    assert.equal(bars.length, 3, `${race}: karma, standing and a plate (${bars.join('; ')})`);
    assert.match(g.buyLand('meadow'), /karma 150 or more/);
    assert.ok(!S.estate, 'no land');
    assert.equal(S.coin, 1e6, 'no money taken');
    // a disguise does not get a charter: the office seals land to what you are
    S.player.equip = { ...S.player.equip, head: 'mask_disguise' };
    assert.ok(g.charterBars().length > 0);
    // the city has heard only good of you, and you have made a name
    S.player.karma = 150;
    S.rank = 'silver';
    S.player.deeds = { ...(S.player.deeds || {}), quests: 15 };
    assert.ok(g.standing('erantel') >= EST.MONSTER_CHARTER.standing, `standing ${g.standing('erantel')}`);
    assert.deepEqual(g.charterBars(), []);
    // but not while the watch is after you
    S.bounty = { erantel: 50 };
    assert.match(g.buyLand('meadow'), /no bounty/);
    S.bounty = {};
    assert.equal(g.buyLand('meadow'), null);
    assert.equal(S.estate.site, 'meadow');
  }
  // people (and an angel) are sold one as before
  for (const race of ['human', 'elf', 'angel']) assert.deepEqual(EST.charterBars({ acceptance: race === 'angel' ? 'awe' : 'accepted', karma: -500 }), []);
  assert.equal(EST.charterBars({ acceptance: 'shunned', karma: 149, standing: 40, rank: 3 }).length, 1, 'karma 149 is not enough');
});
