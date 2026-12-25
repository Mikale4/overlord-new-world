// Named gear for every stage of the game (data/gear.js) and the many places it comes from (data/treasure.js):
// what each piece really does in battle, tiers, tempering at the smith, the chests in the wild and their seals,
// shops that bring out better pieces for higher guild ranks, thieving, and the Kingdom's treasures on Gazef.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
globalThis.document ||= {}; globalThis.window ||= { addEventListener() {} };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const CH = await import('../js/rpg/character.js');
const SM = await import('../js/rpg/smithing.js');
const { ITEMS, RECIPES, WEAPONS, TIERS, tierOf, isEquip } = await import('../js/data/items.js');
const { defineGear } = await import('../js/data/gear.js');
const TRE = await import('../js/data/treasure.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const { gearSources } = await import('../js/ui/ui.js');
const { RNG } = await import('../js/core/math.js');

const GEAR = []; defineGear((id) => GEAR.push(id), WEAPONS);
function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.opened = []; g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false, openChest: (c, o) => g.opened.push({ chest: c, o }), openLock: (c, o) => g.opened.push({ lock: c, o }) }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], seesCrime: () => true, syncCompanions() {}, removePack() {} };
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
const grid = (w = 11, h = 9) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const hero = (equip = {}, lvl = 40) => {
  const c = CH.newCharacter({ name: 'H', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 12, int: 10, wis: 10, cha: 10 } });
  for (let i = 1; i < lvl; i++) { c.pendingLevels = 1; CH.addClassLevel(c, 'fighter', false, (i, o) => o[0]); }
  Object.assign(c.equip, equip);
  return c;
};
const fight = (u, foe) => { const b = new Battle({ grid: grid(), seed: 5, allies: [u], enemies: [foe], inv: [] }); u.x = 3; u.z = 4; foe.x = 4; foe.z = 4; foe.hp = foe.maxHp = 99999; b.cur = u; b.events.length = 0; return b; };

test('gear for every stage: each tier is well stocked and each piece asks for its tier\'s level', () => {
  const by = {};
  for (const it of Object.values(ITEMS)) if (isEquip(it)) { assert.ok(TIERS.includes(it.tier), it.id); by[it.tier] = (by[it.tier] || 0) + 1; assert.equal(it.tier, tierOf(it.lvl || 1)); }
  for (const t of TIERS) assert.ok(by[t] >= 20, `${t}: ${by[t]}`);
  assert.ok(GEAR.length >= 50, `${GEAR.length} named pieces`);
  for (const t of TIERS) assert.ok(GEAR.some((id) => ITEMS[id].tier === t), `named gear in the ${t} tier`);
});

test('every named piece can be found somewhere, and every source names real things', () => {
  const sources = (id) => gearSources(id).filter(([k]) => k !== 'Upgrade').length + RECIPES.filter((r) => r.out === id).length + Object.values(MONSTERS).filter((m) => m.loot?.some((l) => l[0] === id)).length;
  for (const id of GEAR) assert.ok(sources(id) > 0, `${id} comes from somewhere`);
  for (const c of TRE.WORLD_CHESTS) for (const i of c.always) assert.ok(ITEMS[i], `${c.id}: ${i}`);
});

test('enchantments are real: added damage, on-hit statuses, regeneration, drain, Move, range, immunity', () => {
  const foe = () => unitFromMonster('ogre', 'enemy', { lvl: 9 });
  // Ember Blade: +3 fire with every blow
  let u = unitFromChar(hero({ main: 'ember_blade' }), 'ally'), f = foe(), b = fight(u, f);
  assert.deepEqual(u.s.extra, ['fire', 3]);
  u.acted = false; b.act(u, 'attack', f.x, f.z);
  assert.ok(b.events.some((e) => e.type === 'damage' && e.dtype === 'fire' && e.uid === f.uid), 'a fire hit lands');
  // Viper's Fang: poison often enough
  let poisoned = 0;
  for (let i = 0; i < 30; i++) { u = unitFromChar(hero({ main: 'viper_fang' }), 'ally'); f = foe(); b = fight(u, f); b.rng = new RNG(i + 1); u.s.acc = 999; b.act(u, 'attack', f.x, f.z); if (b.has(f, 'poison')) poisoned++; }
  assert.ok(poisoned > 3, `poisoned ${poisoned}/30`);
  // a ring of regeneration, life drain, boots of striding, a ranger's cloak, a snake-stone
  const plain = CH.derived(hero());
  assert.equal(CH.derived(hero({ acc1: 'trollblood_ring' })).regen, 0.03);
  assert.equal(CH.derived(hero({ main: 'bloodthirst' })).drain, 0.15);
  assert.equal(CH.derived(hero({ feet: 'boots_striding' })).move, plain.move + 1);
  assert.equal(CH.derived(hero({ main: 'longbow_iron', cloak: 'ranger_cloak' })).range, CH.derived(hero({ main: 'longbow_iron' })).range + 1);
  assert.equal(CH.derived(hero({ main: 'longsword_iron', cloak: 'ranger_cloak' })).range, 1, 'not with a sword');
  assert.ok(CH.derived(hero({ acc1: 'snakestone' })).immune.includes('poison'));
  // the sheet says so
  const rows = (id) => Object.fromEntries(CH.itemStats(ITEMS[id]).map((r) => [r.label, r.value]));
  assert.equal(rows('ember_blade')['Added damage'], '+3 fire per hit');
  assert.match(rows('viper_fang')['On hit'], /35% chance: Poison/);
  assert.equal(rows('trollblood_ring').Regeneration, '3% HP per turn, not while festering');
  assert.equal(rows('guardian_armor').Tier, 'End game');
});

test('the Kingdom\'s treasures: the Guardian Armour turns a killing blow once, the Gauntlets of Endurance refill SP', () => {
  const u = unitFromChar(hero({ body: 'guardian_armor', hands: 'gauntlets_endurance' }), 'ally'), f = unitFromMonster('ogre', 'enemy', { lvl: 9 });
  const b = fight(u, f);
  assert.ok(u.undying);
  b.damage(u, u.hp + 500, 'blunt', f, {});
  assert.ok(u.alive && u.hp === 1, 'left standing at 1 HP');
  b.damage(u, 500, 'blunt', f, {});
  assert.ok(!u.alive, 'only once');
  const v = unitFromChar(hero({ hands: 'gauntlets_endurance' }), 'ally'), b2 = fight(v, unitFromMonster('ogre', 'enemy', { lvl: 9 }));
  v.sp = 0; b2.startTurn(v);
  assert.equal(v.sp, v.maxSp);
  assert.ok(ITEMS.guardian_armor.canon && ITEMS.gauntlets_endurance.canon);
});

test('tempering: +1 to +3 at a smith, better each time, paid in the tier\'s ingots; a tempered piece is not reworked', () => {
  const p = SM.temperPlan('longsword_steel');
  assert.deepEqual([p.to, p.metal, p.need], ['longsword_steel+1', 'steel', 1]);
  assert.equal(SM.temperPlan('ember_blade').metal, 'steel', 'early gear: steel');
  assert.equal(SM.temperPlan('flamberge').metal, 'mithril', 'mid gear: mithril');
  assert.equal(SM.temperPlan('staff_sage').metal, 'adamantite');
  assert.equal(SM.temperPlan('guardian_armor')?.to, 'guardian_armor+1', 'a Legendary piece of the story\'s own is tempered like any other');
  assert.equal(SM.temperPlan('spuit_lance')?.to, 'spuit_lance+1', 'a Floor Guardian\'s own weapon too');
  assert.equal(SM.temperPlan('ring_aog')?.to, 'ring_aog+1', 'and a Legendary ring');
  assert.equal(SM.temperPlan('ginnungagap+2')?.to, 'ginnungagap+3', 'and a World Item, to +3');
  assert.equal(SM.temperPlan('ginnungagap+3'), null);
  assert.ok(ITEMS['ginnungagap+3'].worldItem && ITEMS['ginnungagap+3'].grants.includes('ginnungagap_rift'), 'it keeps what it is');
  assert.equal(SM.temperPlan('longsword_steel+3'), null, 'three times at most');
  assert.equal(SM.temperPlan('ring_mana'), null, 'rings are not tempered');
  assert.equal(SM.reworkPlan('longsword_steel+1'), null);
  const a = ITEMS.longsword_steel, t3 = ITEMS['longsword_steel+3'];
  assert.ok(t3.dmg[0] === a.dmg[0] + 3 && t3.dmg[1] > a.dmg[1] && t3.value > a.value && t3.name === 'Steel Longsword +3');
  assert.equal(ITEMS['brigandine+2'].def, ITEMS.brigandine.def + 2);
  // at Gerd's forge in E-Rantel
  const g = makeGame(), S = g.S, gerd = S.npcs.smith_er;
  S.coin = 99999; S.player.equip.main = 'longsword_iron';
  const ref = g.reworkables('temper').find((r) => r.who === 'player' && r.slot === 'main');
  assert.ok(ref && ref.plan.to === 'longsword_iron+1');
  const res = g.rework(ref, gerd);
  assert.equal(typeof res, 'object', String(res));
  assert.equal(S.player.equip.main, 'longsword_iron+1');
  assert.ok(CH.derived(S.player).dmg[0] > ITEMS.longsword_iron.dmg[0]);
  assert.match(S.journal.at(-1).text, /tempered your Iron Longsword/);
  // a piece you are too green for goes back in your pack
  S.player.equip.main = 'longsword_steel';
  g.rework(g.reworkables('temper').find((r) => r.who === 'player' && r.slot === 'main'), gerd);
  assert.equal(S.player.equip.main, null);
  assert.equal(CH.invCount(S.inv, 'longsword_steel+1'), 1);
  // Gerd can't work mithril, so mid-game gear goes to the capital
  CH.invAdd(S.inv, 'flamberge', 1);
  const fl = g.reworkables('temper').find((r) => r.id === 'flamberge');
  assert.match(g.rework(fl, gerd), /can't work mithril/);
});

test('chests in the wild: placed on open ground, some locked, some sealed until their condition is met', () => {
  const g = makeGame(), S = g.S;
  const find = (id) => [...g.world.plan.interact].find(([, v]) => v.loot === 'tc_' + id);
  for (const c of TRE.WORLD_CHESTS) assert.ok(find(c.id), `${c.id} is in the world`);
  const open = (id) => { const [k, info] = find(id); const [x, y, z] = k.split(',').map(Number); g.opened.length = 0; g.openChest({ x, y, z }, info); return g.opened.at(-1); };
  // an open one near Carne
  const first = open('carne_meadow');
  assert.ok(first.chest.items.some((i) => i.id === 'rusty_blade'));
  // a locked one
  assert.ok(open('tob_oak').lock, 'the hunter\'s cache is locked');
  // sealed until the elder lich dies
  assert.equal(open('katze_deep'), undefined, 'it does not open');
  assert.match(g.toasts.at(-1), /Sealed\. .*Sunken Crypt/);
  S.slain = { elder_lich: 1 };
  assert.ok(open('katze_deep'), 'now it does (locked, as it says)');
  // sealed by guild rank
  assert.equal(open('foothills'), undefined);
  S.rank = 'gold';
  assert.ok(open('foothills'));
  // sealed until a story day
  assert.equal(TRE.sealState(S, { day: 160 }, () => 0).open, false);
  S.t = 161 * 86400;
  assert.equal(TRE.sealState(S, { day: 160 }, () => 0).open, true);
});

test('shops bring out better pieces as your guild rank rises', () => {
  const g = makeGame(), S = g.S;
  S.rank = 'copper';
  assert.ok(!g.shopItems('smith').includes('ember_blade'));
  assert.ok(g.shopItems('general').includes('gambeson'));
  S.rank = 'silver';
  assert.ok(g.shopItems('smith').includes('ember_blade') && g.shopItems('smith').includes('kite_shield'));
  assert.ok(!g.shopItems('smith').includes('thunderhead_spear'));
  S.rank = 'platinum';
  assert.ok(g.shopItems('smith').includes('thunderhead_spear'));
});

test('thieves: a boss carries something to lift once a battle; Gazef has the treasures only from the muster', () => {
  const thief = unitFromChar(hero(), 'ally'), drake = unitFromMonster('skeletal_dragon', 'enemy', { lvl: 30 });
  const b = fight(thief, drake);
  for (let i = 0; i < 30; i++) { b.rng = new RNG(i + 3); b.steal(thief, drake); }
  assert.equal(b.itemLoot.filter(([id]) => id === 'dragon_scale').length, 1, 'the scale, once');
  assert.ok(drake.robbed);
  assert.ok(MONSTERS.troll.loot.some((l) => l[0] === 'trollblood_ring'));
  assert.equal(TRE.GAZEF_TREASURES.from, 150);
});
