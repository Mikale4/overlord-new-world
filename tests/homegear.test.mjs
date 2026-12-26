// Gear you keep at home (js/rpg/homegear.js): what lies in your own chests can be put on from the menus and counts in
// every auto-equip, without being carried.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage ||= { getItem: () => null, setItem() {}, removeItem() {} };
const { Game } = await import('../js/game/game.js');
const HG = await import('../js/rpg/homegear.js');
const CH = await import('../js/rpg/character.js');
const AG = await import('../js/rpg/autogear.js');
const LR = await import('../js/rpg/lair.js');
const { buildPlan } = await import('../js/world/structures.js');

const plan = buildPlan();
const who = (name, cls = 'jb_warrior') => CH.newCharacter({ fixedKit: true, name, sex: 'f', race: 'human', cls, isPlayer: name === 'Tess', attrs: { str: 16, dex: 12, con: 14, int: 8, wis: 10, cha: 10 } });
const chestOf = (bid) => [...plan.interact].find(([, v]) => v.type === 'chest' && v.building === bid)[0];
const lairChestOf = (loot) => [...plan.interact].find(([, v]) => v.loot === loot)[0];
const state = (o = {}) => ({ player: who('Tess'), inv: [], coin: 0, party: [], companions: {}, chests: {}, made: {}, npcs: {}, flags: {}, t: 0, ...o });
// the game's own methods over a save, without a screen
const game = (S) => Object.assign(Object.create(Game.prototype), { S, city: null, world: { plan }, saviorSync() {}, redressed() {}, refreshPlayerModel() {} });

test('whose chest it is: your house, your guild\'s house, your land, your lair, and nobody else\'s', () => {
  const S = state({ chests: {
    [chestOf('er_forsale_a')]: { items: [{ id: 'longsword_iron', n: 1 }] },
    [chestOf('carne_h7')]: { items: [{ id: 'greatsword_iron', n: 1 }] },
    [lairChestOf('mine_cache')]: { items: [{ id: 'mace_iron', n: 1 }] },
    'estate:10,30,10': { items: [{ id: 'dagger_iron', n: 1 }] },
    'capital:10,30,10': { items: [{ id: 'warhammer_iron', n: 1 }] },
  } });
  const where = () => Object.fromEntries(HG.gear(S, plan).map((x) => [x.id, x.where]));
  assert.deepEqual(where(), {}, 'nothing is yours');
  S.house = 'er_forsale_a';
  assert.deepEqual(where(), { longsword_iron: 'in a chest at your house' });
  S.guild = { name: 'Red Wings', base: 'carne_h7', members: [] };
  assert.equal(where().greatsword_iron, 'in a chest at your guild\'s house');
  S.estate = { store: { items: [{ id: 'iron_shield', n: 2 }, { id: 'wood', n: 40 }] } };
  assert.equal(where().dagger_iron, 'in a chest on your land');
  assert.equal(where().iron_shield, 'in your land\'s store');
  assert.equal(where().wood, undefined, 'only gear');
  S.lair = { id: 'crypt', hoard: [{ id: 'leather_armor', n: 1 }], lost: null };
  assert.equal(where().leather_armor, 'in your lair\'s hoard');
  assert.equal(where().mace_iron, undefined, 'the chest of a lair you do not hold');
  S.lair.id = 'mine';
  assert.equal(where().mace_iron, 'in a chest at your lair');
  S.chests[lairChestOf('mine_cache')].lock = 1;
  assert.equal(where().mace_iron, undefined, 'still locked');
  S.lair.lost = { by: 'x' };
  assert.equal(where().leather_armor, undefined, 'the lair was taken from you');
  assert.equal(where().warhammer_iron, undefined, 'a chest in a city abroad');
  S.houseChest = [{ id: 'longbow_iron', n: 1 }];
  assert.match(where().longbow_iron, /people's store/);
});

test('one piece out of its chest: that one, in its own colours, and back again', () => {
  const S = state({ house: 'er_forsale_a' }), key = chestOf('er_forsale_a');
  S.chests[key] = { items: [{ id: 'clothes', n: 1 }, { id: 'clothes', n: 1, col: { shirt: '#ff0000' } }] };
  const red = HG.gear(S, plan).find((x) => x.col);
  const got = HG.take(S, plan, 'clothes', red);
  assert.deepEqual(got.entry.col, { shirt: '#ff0000' });
  assert.equal(S.chests[key].items.length, 1);
  got.back();
  assert.equal(S.inv.length, 0);
  assert.equal(S.chests[key].items.length, 2);
  assert.equal(HG.take(S, plan, 'greatsword_iron'), null, 'not there');
});

test('auto-equip takes from the chests what is better, says where from, and leaves the rest', () => {
  const S = state({ house: 'er_forsale_a' }), key = chestOf('er_forsale_a'), c = S.player, g = game(S);
  const best = ['greatsword_iron', 'banded_iron', 'greathelm'].filter((id) => !CH.equipProblem(c, id));
  assert.ok(best.length, 'something she can put on');
  S.chests[key] = { items: [...best.map((id) => ({ id, n: 1 })), { id: 'club', n: 1 }].filter((x) => x.id), coin: 0 };
  const p = g.autoEquipPlan([c], 'party'), ch = p.rows[0].changes.filter((x) => x.home);
  assert.ok(ch.length, 'takes something from the chest');
  assert.ok(ch.every((x) => x.home === 'in a chest at your house'));
  const wore = ch.map((x) => x.from).filter(Boolean), res = g.autoEquipApply(p);
  assert.deepEqual(res.errs, []);
  for (const x of ch) { assert.equal(c.equip[x.slot], x.to); assert.ok(!S.chests[key].items.some((y) => y.id === x.to), 'out of the chest'); }
  for (const id of wore) assert.ok(CH.invCount(S.inv, id) >= 1, 'what came off is in the pack');
  assert.equal(g.autoEquipPlan([c], 'party').rows[0].changes.length, 0, 'nothing more to do');
  // from anywhere: a city abroad has a map of its own, and your chests are still found
  const n = g.homeGear().length;
  assert.ok(n > 0);
  Object.assign(g, { city: { region: 'capital' }, world: { plan: { interact: new Map(), buildings: {} } } });
  assert.equal(g.homeGear().length, n);
});

test('what the pack has is used before the chest is opened', () => {
  const S = state({ house: 'er_forsale_a' }), key = chestOf('er_forsale_a'), c = S.player, g = game(S);
  S.inv.push({ id: 'greatsword_iron', n: 1 });
  S.chests[key] = { items: [{ id: 'greatsword_iron', n: 1 }], coin: 0 };
  const p = g.autoEquipPlan([c], 'party'), sw = p.rows[0].changes.find((x) => x.to === 'greatsword_iron');
  assert.ok(sw && !sw.home);
  g.autoEquipApply(p);
  assert.equal(S.chests[key].items.length, 1);
});

test('two of the same land in one co-op world do not share a chest', () => {
  const S = state({ coop: { id: 'w', members: [{ key: 'a' }, { key: 'b' }] }, estate: { store: { items: [] } }, chests: { 'estate:1,2,3': { items: [{ id: 'dagger_iron', n: 1 }], coin: 5 } } });
  assert.equal(HG.gear(S, plan).length, 0, 'not known to be yours yet');
  HG.claimLand(S, true); // you come home to it
  assert.equal(HG.gear(S, plan).length, 1);
  assert.ok(!S.chests['estate:1,2,3']);
  const T = state({ coop: S.coop, estate: { store: { items: [] } }, chests: S.chests });
  assert.equal(HG.gear(T, plan).length, 0, 'the other player\'s land');
  assert.notEqual(HG.landKey(S), HG.landKey(T));
  const U = state({ coop: { id: 'w', members: [{ key: 'a' }] }, estate: { store: { items: [] } }, chests: { 'estate:1,2,3': { items: [{ id: 'dagger_iron', n: 1 }], coin: 5 } } });
  assert.equal(HG.gear(U, plan).length, 1, 'alone in the world: yours at once');
});

test('gear in the lair\'s hoard: raiders do not carry it off, and it comes with you when you give the lair up', () => {
  const S = state({ lair: null });
  LR.claim(S, 'mine', 0);
  S.lair.hoard = [{ id: 'greatsword_iron', n: 2 }, { id: 'bread', n: 10 }];
  LR.raidOver(S, { kind: 'kin' }, false, [], 0, () => 0.5);
  assert.deepEqual(S.lair.hoard, [{ id: 'greatsword_iron', n: 2 }, { id: 'bread', n: 5 }]);
  assert.equal(HG.emptyHoard(S), 2);
  assert.equal(CH.invCount(S.inv, 'greatsword_iron'), 2);
  assert.deepEqual(S.lair.hoard, [{ id: 'bread', n: 5 }]);
});
