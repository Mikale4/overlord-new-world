// The story's other items (data/canon_items.js): the remaining World Items, the YGGDRASIL tools Ainz carries, and
// the New World's potions. Each is in the game, comes from somewhere, and does what its card says.
import test from 'node:test';
import assert from 'node:assert/strict';
import { OLD } from './when.mjs';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
globalThis.document ||= {}; globalThis.window ||= { addEventListener() {} };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const CH = await import('../js/rpg/character.js');
const { ITEMS } = await import('../js/data/items.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { RACES } = await import('../js/data/races.js');
const { saviorMul, saviorLastMul, exchangeable, CALORIC_ASKS } = await import('../js/data/canon_items.js');
const TRE = await import('../js/data/treasure.js');
const NZ = await import('../js/rpg/nazarick.js');
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const { gearSources } = await import('../js/ui/ui.js');

const NEW = ['world_savior', 'ouroboros', 'seeds_world_tree', 'two_worlds_mandala', 'caloric_stone', 'infinite_backpack', 'exchange_box', 'mirror_remote_viewing', 'hourglass_cash', 'potion_purple', 'horn_goblin', 'potion_red'];
const grid = (w = 13, h = 11) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const hero = (equip = {}, cls = 'fighter', lvl = 20) => {
  const c = CH.newCharacter({ name: 'H', race: 'human', cls, isPlayer: true, attrs: { str: 16, dex: 12, con: 14, int: 14, wis: 12, cha: 10 } });
  for (let i = 1; i < lvl; i++) { c.pendingLevels = 1; CH.addClassLevel(c, cls); }
  Object.assign(c.equip, equip);
  CH.restore(c);
  return c;
};
const battle = (us, foes, inv = []) => {
  const b = new Battle({ grid: grid(), seed: 5, allies: us, enemies: foes, inv });
  us.forEach((u, i) => { u.x = 3; u.z = 3 + i; u.fx = 1; u.fz = 0; u.acted = u.moved = false; });
  foes.forEach((f, i) => { f.x = 4 + i * 2; f.z = 3; f.fx = -1; f.fz = 0; });
  b.cur = us[0]; b.events.length = 0;
  return b;
};
const said = (b, re) => b.events.some((e) => re.test(e.text || ''));

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), packs: [], clear() {}, remove() {}, witnesses: () => [], seesCrime: () => true, syncCompanions() {}, removePack() {} };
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

test('the story\'s items are here, marked canon, with their class and holder, and each comes from somewhere', () => {
  for (const id of NEW) {
    const it = ITEMS[id];
    assert.ok(it?.canon && it.grade && it.holder && it.desc, id);
    assert.ok(gearSources(id).length, `${id} comes from somewhere`);
    for (const a of it.grants || []) assert.ok(ABILITIES[a], `${id} grants ${a}`);
  }
  for (const id of ['world_savior', 'ouroboros', 'seeds_world_tree', 'two_worlds_mandala', 'caloric_stone']) assert.equal(ITEMS[id].worldItem, true, id);
  for (const id of ['world_savior', 'ouroboros', 'seeds_world_tree', 'two_worlds_mandala']) assert.ok(TRE.WORLD_CHESTS.some((c) => c.always.includes(id) && c.seal && c.lock === 3), `${id} is in a sealed chest`);
  assert.ok(TRE.TREASURY_GIFTS.includes('mirror_remote_viewing'));
  // the Caloric Stone is a World Item: no gift, it lies under the black silk behind level-90 Avatara
  assert.ok(!TRE.TREASURY_GIFTS.includes('caloric_stone') && Object.values(TRE.UNDER_SILK).includes('caloric_stone'));
  for (const id of ['horn_goblin', 'infinite_backpack', 'exchange_box', 'hourglass_cash']) assert.ok(NZ.STOCK.some((s) => s.id === id), id);
  assert.match(ITEMS.potion_red.desc, /Blood of God/);
  assert.notEqual(ITEMS.horn_goblin.type, 'quest', 'the horn is something you can use now');
});

test('World Savior grows with every blow it lands, for good, and its Last Blow, once a battle, spends nothing', () => {
  const c = hero({ main: 'world_savior' });
  const run = (blows) => {
    const u = unitFromChar(c, 'ally'), t = unitFromMonster('ogre', 'enemy', { lvl: 20 });
    t.maxHp = t.hp = 1e7;
    const b = battle([u], [t]);
    let sum = 0;
    for (let i = 0; i < 30; i++) { c.saviorBlows = blows; sum += b.strike(u, t, ABILITIES.attack, 'attack') || 0; }
    return sum;
  };
  const weak = run(0), strong = run(100);
  assert.ok(strong / weak > 4.5 && strong / weak < 5.5, `100 blows make it about five times as strong (${(strong / weak).toFixed(2)})`);
  assert.equal(saviorMul({ saviorBlows: 100 }), 5);
  assert.equal(saviorMul({ saviorBlows: 9999 }), saviorMul({ saviorBlows: 250 }), 'it stops growing at 250 blows');
  // each blow it lands counts
  c.saviorBlows = 0;
  const u = unitFromChar(c, 'ally'), t = unitFromMonster('ogre', 'enemy', { lvl: 20 }); t.maxHp = t.hp = 1e7;
  const b = battle([u], [t]);
  let landed = 0;
  for (let i = 0; i < 10; i++) if (b.strike(u, t, ABILITIES.attack, 'attack')) landed++;
  assert.equal(c.saviorBlows, landed);
  // the Last Blow: many times a normal blow, once a battle, and the club stays
  c.saviorBlows = 50;
  assert.equal(saviorLastMul(c), 11);
  assert.ok(u.abilities.includes('savior_last_blow'));
  t.statuses.push({ id: 'stun', turns: 3 });
  const before = t.hp;
  u.acted = false;
  b.act(u, 'savior_last_blow', t.x, t.z);
  assert.ok(before - t.hp > 0 && said(b, /World Savior has become/), 'the last blow lands');
  assert.equal(c.equip.main, 'world_savior', 'World Savior never breaks');
  assert.ok(CH.knownAbilities(c).includes('savior_last_blow'));
  assert.ok(b.canUse(u, 'savior_last_blow'), 'once a battle');
});

test('World Savior\'s own stats, the sheet and the stats-if-taken-off show what it has grown to', () => {
  // the item's Damage row
  const plain = CH.itemStats(ITEMS.world_savior).find((r) => r.label === 'Damage');
  assert.equal(plain.value, `${ITEMS.world_savior.dmg[0]}–${ITEMS.world_savior.dmg[1]} blunt`, 'not grown yet: its own dice');
  const k = saviorMul({ saviorBlows: 41 }), grown = CH.itemStats(ITEMS.world_savior, k).find((r) => r.label === 'Damage');
  const lo = Math.round(ITEMS.world_savior.dmg[0] * k), hi = Math.round(ITEMS.world_savior.dmg[1] * k);
  assert.equal(grown.value, `${lo}–${hi} blunt (grown ×2.64 from ${ITEMS.world_savior.dmg[0]}–${ITEMS.world_savior.dmg[1]})`);
  assert.equal(CH.itemStats(ITEMS.longsword_iron, k).find((r) => r.label === 'Damage').value, `${ITEMS.longsword_iron.dmg[0]}–${ITEMS.longsword_iron.dmg[1]} ${ITEMS.longsword_iron.weapon.dtype}`, 'other weapons do not grow');
  // the sheet: the whole blow, as combat.js strikeRoll multiplies it
  const g = makeGame(), c = g.S.player;
  c.equip.main = 'world_savior';
  g.S.saviorBlows = 41;
  g.saviorSync();
  assert.equal(c.saviorBlows, 41, 'whoever holds it swings the club\'s count');
  const d = CH.derived(c), base = CH.hitDamage(d), real = CH.hitDamage(d, true);
  assert.equal(d.saviorK, k);
  assert.ok(real[1] > base[1] * 2.5, `the sheet's damage is the grown blow (${base} → ${real})`);
  // taking it off: the damage per hit falls from the grown blow
  const off = CH.equipPreview(c, null, 'main').diffs.find((x) => x.k === 'hit');
  assert.equal(off.from, `${real[0]}–${real[1]} blunt`);
  assert.ok(off.better < 0, 'taking it off is worse');
  // in the off hand it grows too (Two-Weapon Fighting)
  const o = CH.offHit({ ...d, offhand: { name: 'World Savior', dmg: ITEMS.world_savior.dmg, atkFlat: 10, dtype: 'blunt', acc: 90, crit: 5, saviorK: k } }, true);
  assert.equal(o.grownK, k);
  assert.equal(o.dmg[1], Math.round((ITEMS.world_savior.dmg[1] + 10) * k * (1 + (d.atkPct || 0))));
  // with nothing landed it is the plain number
  g.S.saviorBlows = 0; c.saviorBlows = 0;
  assert.deepEqual(CH.hitDamage(CH.derived(c), true), CH.hitDamage(CH.derived(c)));
});

test('Ouroboros copies a World Item your side holds, once, with its price; the Two-Worlds Mandala turns World Items aside', () => {
  const c = hero({ acc1: 'ouroboros' });
  let u = unitFromChar(c, 'ally'), t = unitFromMonster('ogre', 'enemy', { lvl: 20 });
  let b = battle([u], [t], []);
  assert.match(b.canUse(u, 'ouroboros_erase'), /holds no Longinus/);
  assert.match(b.canUse(u, 'ouroboros_downfall'), /holds no Downfall/);
  b = battle([u], [t], [{ id: 'longinus', n: 1 }]);
  assert.equal(b.canUse(u, 'ouroboros_erase'), null);
  b.act(u, 'ouroboros_erase', t.x, t.z);
  assert.ok(!t.alive && !u.alive, 'the foe is erased, and the price is paid');
  assert.equal(c.equip.acc1, null, 'the ring is spent');
  assert.ok(b.inv.some((s) => s.id === 'longinus'), 'the spear is not');
  // Downfall, copied, against someone wearing the Mandala
  const c2 = hero({ acc1: 'ouroboros' }), foeC = hero({ acc1: 'two_worlds_mandala' });
  const ally = unitFromChar(hero({ body: 'downfall_castle' }), 'ally');
  u = unitFromChar(c2, 'ally'); const f = unitFromChar(foeC, 'enemy');
  assert.equal(f.worldItem, true);
  b = battle([u, ally], [f]);
  assert.equal(b.canUse(u, 'ouroboros_downfall'), null, 'an ally wears Downfall of Castle and Country');
  b.act(u, 'ouroboros_downfall', f.x, f.z);
  assert.equal(f.side, 'enemy', 'the Mandala holds');
  assert.ok(said(b, /turns the power aside/));
  // and against someone without it
  const c3 = hero({ acc1: 'ouroboros' }), plain = unitFromMonster('ogre', 'enemy', { lvl: 20 });
  u = unitFromChar(c3, 'ally');
  b = battle([u, unitFromChar(hero({ body: 'downfall_castle' }), 'ally')], [plain, unitFromMonster('ogre', 'enemy', { lvl: 20 })]);
  b.act(u, 'ouroboros_downfall', plain.x, plain.z);
  assert.equal(plain.side, 'ally');
});

test('the Seeds of the World Tree make you another race: racial levels the new body cannot hold come back to choose', OLD, () => {
  const g = makeGame(), S = g.S, c = S.player;
  c.race = 'goblin';
  for (let i = 0; i < 2; i++) { c.pendingLevels = 1; assert.ok(CH.addClassLevel(c, 'goblin_kin')); }
  const fighter = c.classes.fighter, cha = c.attrs.cha, pending = c.pendingLevels;
  CH.invAdd(S.inv, 'seeds_world_tree', 1);
  assert.match(g.useItem('seeds_world_tree', c), /Choose/);
  assert.match(g.specialUse('seeds_world_tree', c, 'goblin'), /already/);
  assert.equal(g.specialUse('seeds_world_tree', c, 'human'), null);
  assert.equal(c.race, 'human');
  assert.equal(c.classes.goblin_kin, undefined);
  assert.equal(c.classes.fighter, fighter, 'job levels stay');
  assert.equal(c.pendingLevels, pending + 2, 'the two goblin levels wait to be chosen again');
  assert.equal(c.attrs.cha, cha + (RACES.human.attr.cha || 0) - (RACES.goblin.attr.cha || 0));
  assert.equal(CH.invCount(S.inv, 'seeds_world_tree'), 0, 'used up');
});

test('the Caloric Stone, the Exchange Box, the Mirror of Remote Viewing and the Infinite Backpack', () => {
  const g = makeGame(), S = g.S, c = S.player;
  // Caloric Stone: ask, receive, and it is gone
  CH.invAdd(S.inv, 'caloric_stone', 1);
  const ad = CH.invCount(S.inv, 'adamantite_ingot');
  assert.equal(g.specialUse('caloric_stone', c, 0), null);
  assert.equal(CH.invCount(S.inv, 'adamantite_ingot'), ad + CALORIC_ASKS[0].give[0][1]);
  assert.equal(CH.invCount(S.inv, 'caloric_stone'), 0);
  // Exchange Box: metal into gold at 60%, nothing that was ever alive, and the box stays
  CH.invAdd(S.inv, 'exchange_box', 1);
  CH.invAdd(S.inv, 'longsword_steel', 1); CH.invAdd(S.inv, 'leather', 1);
  assert.ok(exchangeable(ITEMS.longsword_steel, 'longsword_steel'));
  assert.ok(!exchangeable(ITEMS.leather, 'leather') && !exchangeable(ITEMS.bread, 'bread') && !exchangeable(ITEMS.longinus, 'longinus'));
  const coin = S.coin;
  assert.equal(g.specialUse('exchange_box', c, 'longsword_steel'), null);
  assert.equal(S.coin, coin + Math.floor(ITEMS.longsword_steel.value * 0.6));
  assert.match(g.specialUse('exchange_box', c, 'leather'), /never alive/);
  assert.equal(CH.invCount(S.inv, 'exchange_box'), 1);
  // Mirror: shows the monster bands within 300 paces, and stays
  CH.invAdd(S.inv, 'mirror_remote_viewing', 1);
  const P = g.player.body.pos;
  g.entities.packs = [{ ents: [{ body: { pos: { x: P.x + 100, y: 30, z: P.z } } }], members: [['wolf', 1], ['wolf', 1]], home: { x: P.x + 100, z: P.z } }];
  assert.equal(g.specialUse('mirror_remote_viewing', c), null);
  assert.match(g.lastUseMsg, /2 Grey Wolves, about 100 paces east/);
  assert.equal(CH.invCount(S.inv, 'mirror_remote_viewing'), 1);
  // nothing shows inside the Tomb: its crystal throne is the Throne of Kings
  g.tomb = {};
  assert.match(g.specialUse('mirror_remote_viewing', c), /Throne of Kings/);
  g.tomb = null;
  // Infinite Backpack: +80 to what you can carry, once
  const lim = g.weightLimit();
  CH.invAdd(S.inv, 'infinite_backpack', 2);
  assert.equal(g.weightLimit(), lim + 80);
});

test('the Goblin General\'s Horn calls a troop for the whole battle; the Hourglass lets super-tier magic come again', () => {
  const u = unitFromChar(hero(), 'ally'), t = unitFromMonster('ogre', 'enemy', { lvl: 20 });
  const b = battle([u], [t], [{ id: 'horn_goblin', n: 1 }]);
  assert.ok(b.useItem(u, 'horn_goblin', 3, 5));
  const troop = b.units.filter((v) => v.summoner === u.uid);
  assert.equal(troop.length, 6);
  assert.ok(troop.every((v) => v.side === 'ally' && v.summonTurns >= 99));
  assert.equal(b.inv.length, 0, 'the horn is used up');
  // Hourglass
  const m = hero({}, 'mage', 80);
  m.learned = ['fallen_down'];
  const mu = unitFromChar(m, 'ally');
  mu.abilities = [...new Set([...mu.abilities, 'fallen_down'])];
  const b2 = battle([mu], [unitFromMonster('ogre', 'enemy', { lvl: 20 })], [{ id: 'hourglass_cash', n: 1 }]);
  mu.hurry = true; assert.equal(b2.useItem(mu, 'hourglass_cash', mu.x, mu.z), false, 'one is turned already, and nothing spent: kept'); mu.hurry = false;
  { const bare = [...mu.abilities]; mu.abilities = ['attack']; assert.equal(b2.useItem(mu, 'hourglass_cash', mu.x, mu.z), false, 'no super-tier magic to hurry'); mu.abilities = bare; }
  mu.uses.fallen_down = 1;
  assert.equal(b2.canUse(mu, 'fallen_down'), 'Already used');
  assert.ok(b2.useItem(mu, 'hourglass_cash', mu.x, mu.z));
  assert.equal(b2.canUse(mu, 'fallen_down'), null);
  assert.equal(mu.acted, false, 'it costs no turn');
  assert.ok(mu.hurry, 'and the next one goes off at once (rpg/supercast.js)');
});

test('the auto battle blows the horn when the fight is long and hard, and keeps the Hourglass for you', () => {
  const u = unitFromChar(hero({}, 'fighter', 3), 'ally');
  const foes = [unitFromMonster('ogre', 'enemy', { lvl: 30 }), unitFromMonster('ogre', 'enemy', { lvl: 30 })];
  const b = battle([u], foes, [{ id: 'horn_goblin', n: 1 }, { id: 'hourglass_cash', n: 1 }]);
  foes.forEach((f, i) => { f.x = 10; f.z = 2 + i * 4; });
  b.runAI(u);
  assert.ok(b.units.some((v) => v.summoner === u.uid), 'the troop came');
  assert.ok(b.inv.some((s) => s.id === 'hourglass_cash'));
});

test('the Bareares\' purple potion is sold once you are known, and the red one when Nfirea has made it', () => {
  const g = makeGame(), S = g.S;
  assert.equal(ITEMS.potion_purple.use.healPct, 0.4);
  S.rank = 'silver';
  assert.ok(!g.shopItems('alchemy').includes('potion_purple'));
  S.rank = 'gold';
  assert.ok(g.shopItems('alchemy').includes('potion_purple') && !g.shopItems('alchemy').includes('potion_red'));
  S.rank = 'adamantite';
  assert.ok(g.shopItems('alchemy').includes('potion_red'));
  // and it heals as its card says, outside battle
  const c = S.player, max = CH.derived(c).maxHp;
  c.hp = 1;
  CH.invAdd(S.inv, 'potion_purple', 1);
  assert.equal(g.useItem('potion_purple', c), null);
  assert.equal(c.hp, Math.min(max, 1 + max * 0.4));
});
