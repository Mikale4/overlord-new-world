// The people of your land (rpg/tenants.js): who lives there and works where, families who know each other, raids
// you can go down to the road to meet (game.js landRaid...), and a spouse and children living at the manor.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const CH = await import('../js/rpg/character.js');
const EST = await import('../js/rpg/estate.js');
const TEN = await import('../js/rpg/tenants.js');
const GS = await import('../js/sim/gossip.js');
const { scheduleFor, resolveAnchor } = await import('../js/sim/npcs.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const { DAY, HOUR } = await import('../js/sim/time.js');

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.choices = [];
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false, choice: (text, opts) => g.choices.push({ text, opts }) }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = {
    list: [], npc: new Map(), comp: new Map(), packs: [], clear() { this.packs = []; }, remove() {}, witnesses: () => [], syncCompanions() {}, rebuildModels() {},
    addPack(o) { const p = { ents: [], ...o }; this.packs.push(p); return p; }, removePack(p) { this.packs.splice(this.packs.indexOf(p), 1); },
    whoHears: () => ({ join: [], flee: [] }), scare() {}, unaware: () => false,
  };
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
function landWith(g, site, kinds = {}) {
  const S = g.S;
  S.coin = 1e6;
  assert.equal(g.buyLand(site), null);
  S.estate.lots[0] = { b: 'manor', start: 0, done: 1 };
  let i = 1;
  for (const [k, n] of Object.entries(kinds)) for (let j = 0; j < n; j++) S.estate.lots[i++] = { b: k, start: 0, done: 1 };
  return S.estate;
}

test('the manor brings a steward and a housekeeper; each cottage a family of four with one surname', () => {
  const g = makeGame(), S = g.S;
  landWith(g, 'meadow', { cottage: 2 });
  const moved = TEN.syncFolk(S), folk = TEN.folkOf(S);
  assert.equal(folk.length, 2 + 8);
  assert.equal(moved.came.length, 10);
  for (const n of folk) { assert.equal(n.role, 'tenant'); assert.equal(n.place, 'estate'); assert.match(n.home, /^est_lot_\d+$/); }
  const hh = folk.filter((n) => n.id.startsWith('land_hh_'));
  assert.deepEqual(hh.map((n) => n.title).sort(), ['Housekeeper', 'Steward']);
  assert.ok(hh.every((n) => n.home === 'est_lot_0'));
  const fam = folk.filter((n) => n.land.lot === 1);
  assert.deepEqual(fam.map((n) => n.land.kin), ['husband', 'wife', 'child', 'sibling']);
  assert.equal(new Set(fam.map((n) => n.name.split(' ').pop())).size, 1, 'one surname');
  // the news of it
  const news = TEN.folkNews(moved);
  assert.ok(news.some((l) => /^Your steward .+ and your housekeeper .+ move into the manor house\.$/.test(l)), news[0]);
  assert.ok(news.some((l) => /family moves into the cottage on Lot 2/.test(l)));
  // nobody comes twice
  assert.equal(TEN.syncFolk(S).came.length, 0);
});

test('they work where hands are wanted; the quarry on its rim; spare hands stay home; unpaid, nobody works', () => {
  const g = makeGame(), S = g.S;
  landWith(g, 'hills', { cottage: 1, farm: 1, quarry: 1 });
  TEN.syncFolk(S); TEN.assignWork(S);
  const folk = TEN.folkOf(S), need = EST.staffing(S).filter((s) => s.ok).reduce((a, s) => a + s.need, 0);
  const working = folk.filter((n) => !n.id.startsWith('land_hh_') && n.job);
  assert.equal(working.length, Math.min(need, 4));
  for (const n of working) {
    if (n.job === 'quarry') assert.ok(n.workAt && !n.work, 'on the rim of the pit');
    else assert.match(n.work, /^est_lot_\d+:work$/);
    assert.equal(scheduleFor(n, 10, 3).act, 'work');
  }
  const hh = folk.find((n) => n.title === 'Steward');
  assert.equal(hh.work, 'est_lot_0:work');
  assert.equal(scheduleFor(hh, 23, 3).act, 'sleep');
  S.estate.unpaid = true; TEN.assignWork(S);
  assert.ok(folk.filter((n) => !n.id.startsWith('land_hh_')).every((n) => !n.job && !n.work && !n.workAt));
  assert.match(TEN.jobText(folk.find((n) => n.land.kin === 'wife')), /no work today/);
  // a day unpaid, they think less of you; paid, a little more
  const a0 = hh.aff; TEN.folkDaily(S, false); assert.equal(hh.aff, a0 - 3);
});

test('a family knows its own: wife, husband, son or daughter, brother-in-law, aunt, niece', () => {
  const g = makeGame(), S = g.S;
  landWith(g, 'forest', { cottage: 1 });
  TEN.syncFolk(S);
  const [hus, wife, kid, sib] = ['husband', 'wife', 'child', 'sibling'].map((k) => TEN.folkOf(S).find((n) => n.land?.kin === k));
  const word = (a, b) => GS.relation(a, b, null).word;
  assert.equal(word(hus, wife), 'wife');
  assert.equal(word(wife, hus), 'husband');
  assert.equal(word(hus, kid), kid.sex === 'f' ? 'daughter' : 'son');
  assert.equal(word(kid, wife), 'mother');
  assert.equal(word(wife, sib), sib.sex === 'f' ? 'sister-in-law' : 'brother-in-law');
  assert.equal(word(kid, sib), sib.sex === 'f' ? 'aunt' : 'uncle');
  assert.equal(word(sib, kid), kid.sex === 'f' ? 'niece' : 'nephew');
});

test('a cottage pulled down: its family leaves; built again, a new family comes', () => {
  const g = makeGame(), S = g.S;
  landWith(g, 'meadow', { cottage: 1 });
  g.landFolk(true);
  const before = TEN.folkOf(S).filter((n) => n.land.lot === 1).map((n) => n.id);
  assert.equal(EST.demolish(S, 1), '');
  const moved = TEN.syncFolk(S);
  assert.equal(moved.left.length, 4);
  for (const id of before) { assert.equal(S.npcs[id].place, 'gone'); assert.ok(S.npcs[id].away); }
  assert.match(TEN.folkNews(moved)[0], /family leaves your land/);
  S.estate.lots[1] = { b: 'cottage', done: 1 };
  TEN.syncFolk(S);
  const after = TEN.folkOf(S).filter((n) => n.land.lot === 1).map((n) => n.id);
  assert.equal(after.length, 4);
  assert.ok(after.every((id) => !before.includes(id)), 'not the same people back');
});

test('raid bands: by the country round the land, bigger as it grows, one ogre at most', () => {
  const g = makeGame(), S = g.S;
  landWith(g, 'meadow', {});
  const small = TEN.raidBand(S, 1);
  assert.equal(small.length, 3);
  assert.ok(small.every(([m]) => m.startsWith('bandit')));
  S.estate.site = 'forest';
  for (let i = 1; i < 20; i++) S.estate.lots[i] = { b: 'cottage', done: 1 };
  for (let seed = 1; seed < 60; seed++) {
    const b = TEN.raidBand(S, seed);
    assert.equal(b.length, 7);
    assert.ok(b.every(([m, up]) => MONSTERS[m] && up === 5));
    assert.ok(b.filter(([m]) => m === 'ogre').length <= 1);
  }
});

test('a raid while you are there: shouting from the road; bar the doors and they take a share', () => {
  const g = makeGame(), S = g.S;
  landWith(g, 'forest', { cottage: 1, farm: 1 });
  g.enterEstate(null);
  CH.invAdd(S.estate.store.items, 'wood', 100);
  S.estate.raidAt = { t: S.t - 60, seed: 7 };
  g.landRaidCheck();
  assert.equal(g.choices.length, 1);
  const c = g.choices[0];
  assert.match(c.text, /Raiders out of the forest: .+, with torches/);
  assert.match(c.text, /come running to stand with you/, 'your people come out');
  assert.ok(c.opts[0].threat?.danger, 'the danger of meeting them is shown');
  const aff = TEN.folkOf(S)[0].aff;
  c.opts[1].fn(); // bar the doors
  assert.equal(EST.storeCount(S, 'wood'), 70);
  assert.ok(!S.estate.raidAt);
  assert.equal(TEN.folkOf(S)[0].aff, aff - 4);
  assert.equal(S.estate.raids, 1);
});

test('a raid you meet: down to the road, your people beside you, the band coming up it; beaten off, nothing is lost', () => {
  const g = makeGame(), S = g.S;
  landWith(g, 'meadow', { cottage: 1, farm: 1 });
  g.enterEstate(null);
  CH.invAdd(S.estate.store.items, 'wood', 100);
  S.estate.raidAt = { t: S.t - 60, seed: 3 };
  g.landRaidCheck();
  g.choices[0].opts[0].fn(); // meet them
  const M = g.world.plan.meta.estate;
  assert.ok(Math.abs(g.player.body.pos.x - 40.5) < 1e-6 && Math.abs(g.player.body.pos.z - (M.arrival.z + 0.5)) < 1e-6, 'on the road in');
  const pack = g.raid;
  assert.ok(pack && pack.raid && pack.state === 'chase' && pack.home.x < 20, 'the band comes up the road from the west');
  assert.deepEqual(pack.members.map(([m]) => m), TEN.raidBand(S, 3).map(([m]) => m));
  const mustered = Object.values(S.npcs).filter((n) => n.muster);
  assert.equal(mustered.length, 3, 'three of your people stand with you');
  for (const n of mustered) {
    assert.equal(scheduleFor(n, 23, 3).act, 'guard');
    assert.deepEqual(resolveAnchor(g.world.plan, n, 'muster'), n.muster);
    assert.ok(Math.hypot(n.muster.x - 40, n.muster.z - M.arrival.z) < 4);
  }
  // the fight: they are on your side of it, as themselves
  let o = null;
  g.startBattle = (x) => { o = x; };
  g.engagePack(pack);
  assert.ok(o.meta.raid);
  const mil = o.allies.filter((u) => u.militia);
  assert.equal(mil.length, 3);
  assert.ok(mil.every((u) => u.npcRec && u.side === 'ally'));
  // beaten off: nothing taken, one of them hurt, and they remember
  mil[0].alive = false;
  o.onEnd({ state: 'victory' }, { units: mil });
  assert.equal(EST.storeCount(S, 'wood'), 100);
  assert.ok(!S.estate.raidAt && !g.raid && !Object.values(S.npcs).some((n) => n.muster));
  assert.equal(S.estate.raidsBeaten, 1);
  assert.ok(S.npcs[mil[0].uid].injuredTill > S.t, 'hurt, mending');
  assert.ok(!TEN.militia(S, 4).some((n) => n.id === mil[0].uid), 'and not fit to fight again yet');
  assert.ok(S.npcs[mil[1].uid].mem.some((m) => /Stood beside me/.test(m.text)));
});

test('a raid you meet and lose, or run from: they get into the store; leave before they come, they come anyway', () => {
  const g = makeGame(), S = g.S;
  landWith(g, 'meadow', { cottage: 1 });
  g.enterEstate(null);
  CH.invAdd(S.estate.store.items, 'wood', 100);
  S.estate.raidAt = { t: S.t, seed: 2 };
  g.raidOver({ state: 'fled' }, null);
  assert.equal(EST.storeCount(S, 'wood'), 70);
  // due tonight, and you set off home first
  S.estate.raidAt = { t: S.t + 2 * HOUR, seed: 2 };
  g.leaveEstate();
  g.estateHourly();
  assert.ok(!S.estate.raidAt);
  assert.equal(EST.storeCount(S, 'wood'), 49);
});

test('your spouse and children can live at the manor on your land: the hearth, a child on the way, the move back', () => {
  const g = makeGame(), S = g.S;
  landWith(g, 'meadow', {});
  const sp = Object.values(S.npcs).find((n) => n.role === 'villager' && n.sex === 'm' && n.race === 'human' && n.alive);
  sp.romance = 4; S.spouse = sp.id;
  assert.deepEqual(g.homes().map((h) => h.id), ['est_lot_0']);
  assert.match(g.familyCan().why, /move in/);
  g.spouseMoveIn(sp, 'est_lot_0');
  assert.equal(sp.home, 'est_lot_0'); assert.equal(sp.place, 'estate'); assert.equal(sp.sched, 'home');
  assert.ok(g.familyCan().ok, 'a home of your own together');
  assert.equal(scheduleFor(sp, 23, 3).act, 'sleep', 'keeping house: asleep at night');
  // the manor cannot come down over their heads
  assert.match(EST.demolish(S, 0), /family lives in the manor/);
  // a child born there lives there
  const k = g.addChild({ name: 'Lio', sex: 'm', race: 'human', look: {} });
  assert.equal(k.home, 'est_lot_0'); assert.equal(k.place, 'estate');
  // a meal for the store
  g.daily(5);
  assert.ok(S.estate.store.items.some((x) => x.id === 'herb_stew' || x.id === 'roast_meat'));
  // and with a house in town too, they can be asked to move there, children and all
  S.house = Object.keys(g.world.plan.buildings).find((id) => g.world.plan.buildings[id].kind === 'home' && g.world.plan.buildings[id].place === 'erantel');
  assert.equal(g.homes().length, 2);
  g.spouseMoveIn(sp, S.house);
  assert.equal(sp.place, 'erantel'); assert.equal(k.home, S.house);
});
