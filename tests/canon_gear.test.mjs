// The story's equipment (data/canon_gear.js): that each piece is in the game, comes from somewhere, and does what
// its card says, in battle and out of it.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
globalThis.document ||= {}; globalThis.window ||= { addEventListener() {} };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const CH = await import('../js/rpg/character.js');
const NZ = await import('../js/rpg/nazarick.js');
const TR = await import('../js/rpg/travel.js');
const { ITEMS, WEAPONS, isEquip } = await import('../js/data/items.js');
const { defineCanonGear } = await import('../js/data/canon_gear.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const TRE = await import('../js/data/treasure.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const { gearSources } = await import('../js/ui/ui.js');
const { PLACES } = await import('../js/world/geo.js');
const { RNG } = await import('../js/core/math.js');

const CANON = []; defineCanonGear((id) => CANON.push(id), WEAPONS);
const grid = (w = 11, h = 9) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const hero = (equip = {}, lvl = 90, cls = 'fighter') => {
  const c = CH.newCharacter({ name: 'H', race: 'human', cls, isPlayer: true, rollSeed: 11, attrs: { str: 14, dex: 12, con: 12, int: 12, wis: 10, cha: 10 } });
  for (let i = 1; i < lvl; i++) { c.pendingLevels = 1; CH.addClassLevel(c, cls); }
  Object.assign(c.equip, equip);
  return c;
};
const battle = (us, foes) => {
  const b = new Battle({ grid: grid(), seed: 3, allies: us, enemies: foes, inv: [] });
  us.forEach((u, i) => { u.x = 3; u.z = 3 + i; u.fx = 1; u.fz = 0; u.acted = u.moved = false; u.sp = 999; u.mp = 999; });
  foes.forEach((f, i) => { f.x = 4 + i * 2; f.z = 3; f.fx = -1; f.fz = 0; });
  b.cur = us[0]; b.events.length = 0;
  return b;
};
function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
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

test('the story\'s equipment is all here, marked as canon, with its class and holder', () => {
  assert.ok(CANON.length >= 45, `${CANON.length} pieces`);
  for (const name of ['Razor Edge', 'Amulet of Immortality', 'Rigrit\'s Ring', 'Orb of Death', 'Magic Sealing Crystal', 'Crown of Wisdom', 'Frost Pain', 'White Dragon Bone',
    'Great Wine Pot', 'Demon Sword Kilineiram', 'Fel Iron', 'Gaze Bane', 'Spuit Lance', 'Hermes Trismegistus', 'Ginnungagap', 'God Slaying Emperor Blade', 'Takemikazuchi MK 8',
    'Amaterasu & Tsukuyomi', 'Susanoo', 'Houyi\'s Bow', 'Ring of Ainz Ooal Gown', 'Shooting Star', 'Mask of Envy', 'Staff of Ainz Ooal Gown', 'Avarice and Generosity',
    'Downfall of Castle and Country', 'Longinus', 'Járngreipr', 'Haste Boots', 'Crown of Mental Barriers', 'Shadow of Yggdrasil', 'CZ\'s Scarf', 'Necroplasmic Mantle', 'Earth Recover']) {
    assert.ok(Object.values(ITEMS).some((it) => it.name === name && it.canon), name);
  }
  for (const id of CANON) {
    const it = ITEMS[id];
    assert.ok(it.canon && it.grade && it.holder && it.desc, id);
    for (const a of it.grants || []) assert.ok(ABILITIES[a], `${id} grants ${a}`);
  }
  // Brain's katana is no longer called Razor Edge (that is the Kingdom's sword); the Black Knight's swords have names
  assert.doesNotMatch(ITEMS.katana_brain.name, /Razor Edge/);
  assert.equal(ITEMS.sword_darkness.name, 'Crocdabal');
  for (const id of ['sword_darkness', 'kilineiram', 'sfeiz', 'hyumilis']) assert.equal(ITEMS[id].grade, 'Sword of Darkness');
});

test('every piece comes from somewhere, and its holders carry it into battle', async () => {
  const sources = (id) => gearSources(id).filter(([k]) => k !== 'Upgrade').length;
  for (const id of CANON) assert.ok(sources(id) > 0, `${id} comes from somewhere`);
  for (const [m, items] of Object.entries(TRE.CANON_HOLDERS)) {
    assert.ok(MONSTERS[m], m);
    for (const id of items) assert.ok(ITEMS[id], `${m}: ${id}`);
    assert.deepEqual(unitFromMonster(m, 'enemy').carries, items, `${m} carries its gear`);
  }
  // a holder you can never fight is no source: each one is put into a battle somewhere in the game's code (a scene,
  // the Tomb's watch, the war, or attacking a person in the world)
  const { readFileSync, readdirSync } = await import('node:fs');
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : e.name.endsWith('.js') ? [`${d}/${e.name}`] : []));
  const code = walk(new URL('../js', import.meta.url).pathname).filter((f) => !/\/(data|render)\//.test(f)).map((f) => readFileSync(f, 'utf8')).join('\n');
  for (const m of Object.keys(TRE.CANON_HOLDERS)) {
    assert.ok(new RegExp(`unitFromMonster\\('${m}'|\\['${m}', \\d|return \\['${m}'|R\\('${m}'`).test(code), `${m} is fought somewhere`);
  }
  const roster = readFileSync(new URL('../js/sim/npcs.js', import.meta.url), 'utf8');
  // (Blue Rose live in the capital's roster, sim/cityfolk.js addCapitalCanon: adventurers, with their shared fields first)
  const capital = await import('../js/sim/cityfolk.js');
  for (const [id, items] of Object.entries(TRE.CANON_POCKETS)) {
    const role = new RegExp(`id: '${id}',[^\\n]*?role: '(\\w+)'`).exec(roster)?.[1] || (capital.BLUE_ROSE.includes(id) ? 'adventurer' : undefined);
    assert.ok(role && role !== 'hero', `${id} is someone whose pocket can be picked (role ${role})`);
    for (const item of items) assert.ok(ITEMS[item], item);
  }
  for (const id of TRE.TREASURY_GIFTS) assert.ok(ITEMS[id], id);
  assert.ok(TRE.GAZEF_TREASURES.items.includes('razor_edge') && TRE.GAZEF_TREASURES.items.includes('amulet_immortality'));
  // Lakyus's sword and Gagaran's axe and gauntlets are on them in the capital now (Blue Rose), not for sale
  for (const id of ['kilineiram', 'fel_iron', 'gaze_bane']) { assert.ok(!TR.BLACKMARKET.includes(id), id); assert.ok(Object.values(TRE.CANON_POCKETS).flat().includes(id), id); }
});

test('Razor Edge cuts through armour, the Amulet of Immortality mends, Houyi\'s Bow ignores protection against shots', () => {
  // (a fighter's rolled passives can add their own armour-cutting: measure the sword's share on one hero)
  const edged = hero({ main: 'razor_edge' }), own = CH.derived(edged).ignoreDef;
  edged.equip.main = 'longsword_iron'; // (some of those want a blade in hand)
  assert.ok(Math.abs(own - CH.derived(edged).ignoreDef - 0.6) < 1e-9, `Razor Edge adds 0.6 (${own})`);
  assert.equal(CH.derived(hero({ acc1: 'amulet_immortality' })).regen, 0.05);
  const foe = unitFromMonster('death_knight', 'enemy', { lvl: 35 });
  const plain = unitFromChar(hero({ main: 'razor_edge' }), 'ally');
  const b = battle([plain], [foe]);
  const cut = b.attackCalc(plain, foe, ABILITIES.attack).lo;
  plain.s.ignoreDef = 0;
  const blunt = b.attackCalc(plain, foe, ABILITIES.attack).lo;
  assert.ok(cut > blunt * 1.3, `${cut} against ${blunt}`);
  const bow = unitFromChar(hero({ main: 'houyi_bow' }), 'ally');
  assert.equal(bow.s.pierce, 0.6);
  assert.deepEqual(bow.s.extra, ['holy', 14]);
});

test('worn items grant their powers whatever your classes: Rigrit\'s Ring, the Orb of Death, Frost Pain', () => {
  const c = hero({ acc1: 'rigrits_ring', acc2: 'orb_of_death', main: 'frost_pain' }, 20);
  const known = CH.knownAbilities(c);
  for (const a of ['rigrit_surge', 'summon_skeleton', 'animate_dead', 'icy_burst']) assert.ok(known.includes(a), a);
  assert.ok(!CH.knownAbilities(hero({}, 20)).includes('summon_skeleton'), 'a fighter has no necromancy of his own');
  const u = unitFromChar(c, 'ally'), f = unitFromMonster('ogre', 'enemy', { lvl: 9 });
  const b = battle([u], [f]);
  assert.ok(b.act(u, 'rigrit_surge', u.x, u.z));
  assert.ok(b.has(u, 'atk_up') && b.has(u, 'def_up'));
  u.acted = false;
  assert.equal(b.canUse(u, 'rigrit_surge'), 'Already used', 'once a battle');
  assert.equal(CH.derived(c).dmgTypePct.negative, 0.25, 'the Orb stores negative energy');
});

test('Shooting Star: three wishes in all, each healing your side in full, then the ring is spent', () => {
  const c = hero({ acc1: 'shooting_star' });
  for (let i = 1; i <= 3; i++) {
    c.hp = 1;
    const u = unitFromChar(c, 'ally'), f = unitFromMonster('ogre', 'enemy', { lvl: 9 });
    const b = battle([u], [f]);
    u.hp = 1; u.statuses.push({ id: 'poison', turns: 3, value: 5 });
    assert.ok(b.act(u, 'wish_upon_star', u.x, u.z), `wish ${i}`);
    assert.equal(u.hp, u.maxHp);
    assert.ok(!b.has(u, 'poison'));
    assert.equal(CH.chargesLeft(c, 'shooting_star'), 3 - i);
  }
  assert.equal(c.equip.acc1, null, 'no wishes left: the ring is gone');
  assert.ok(!CH.knownAbilities(c).includes('wish_upon_star'));
});

test('Longinus erases anything that bears no World Item, and its user; Downfall takes a mind that no immunity guards', () => {
  const c = hero({ main: 'longinus' });
  let u = unitFromChar(c, 'ally'), boss = unitFromMonster('death_knight', 'enemy', { lvl: 35 });
  boss.hp = boss.maxHp = 999999;
  let b = battle([u], [boss]);
  boss.x = 4; boss.z = 3;
  assert.ok(b.act(u, 'longinus_erase', boss.x, boss.z));
  assert.ok(!boss.alive, 'the Death Knight is erased, undying or not');
  assert.ok(!u.alive, 'and so is the one who used it');
  assert.equal(c.equip.main, null, 'the spear is gone');
  // against the Sorcerer King, who bears a World Item: nothing happens
  const c2 = hero({ main: 'longinus' });
  u = unitFromChar(c2, 'ally'); const ainz = unitFromMonster('ainz', 'enemy');
  b = battle([u], [ainz]); ainz.x = 4; ainz.z = 3;
  b.act(u, 'longinus_erase', ainz.x, ainz.z);
  assert.ok(ainz.alive && u.alive);
  // Downfall: Cocytus is immune to charm (as a boss resists most things) and still turns
  const d = unitFromChar(hero({ body: 'downfall_castle' }), 'ally'), coc = unitFromMonster('death_knight', 'enemy', { lvl: 35 }), other = unitFromMonster('ogre', 'enemy', { lvl: 9 });
  coc.immune = ['charm', 'fear', 'sleep'];
  b = battle([d], [coc, other]);
  assert.ok(b.act(d, 'downfall', coc.x, coc.z));
  assert.equal(coc.side, 'ally', 'its mind is taken: it fights for you');
  assert.equal(coc.controlled, false, 'on its own');
  const wearer = unitFromChar(hero({ body: 'downfall_castle' }), 'ally'), al = unitFromMonster('albedo', 'enemy');
  b = battle([wearer], [al]);
  b.act(wearer, 'downfall', al.x, al.z);
  assert.equal(al.side, 'enemy', 'Albedo holds Ginnungagap: a World Item guards her');
});

test('a thief can lift what a holder carries; the rest falls with them. The Sealing Crystal calls a Dominion Authority', () => {
  const thief = unitFromChar(hero({}, 30, 'thief'), 'ally');
  // Gazef has Rigrit's Ring on him: lift it mid-fight
  const gz = unitFromMonster('gazef', 'enemy');
  let b = battle([thief], [gz]); thief.x = gz.x - 1; thief.z = gz.z;
  for (let i = 0; i < 40 && gz.carries.length; i++) { b.rng = new RNG(i + 9); b.steal(thief, gz); }
  assert.ok(b.itemLoot.some(([id]) => id === 'rigrits_ring'), 'stolen');
  assert.deepEqual(gz.carries, [], 'he fights on without it');
  // Shalltear's lance and armour fall with her
  const sh = unitFromMonster('shalltear', 'enemy'); b = battle([thief], [sh]);
  b.kill(sh, thief);
  for (const id of ['spuit_lance', 'shalltear_plate']) assert.ok(b.itemLoot.some(([i]) => i === id), id);
  // the Orb of Death is with Ainz, who can be fought; Khajit and Nigun, who never are, carry nothing
  assert.ok(unitFromMonster('ainz', 'enemy').carries.includes('orb_of_death'));
  for (const m of ['khajit', 'nigun', 'cocytus']) assert.deepEqual(unitFromMonster(m, 'enemy').carries, [], m);
  // the crystal, bought on the black market and broken in battle, brings the angel to your side
  assert.ok(TR.BLACKMARKET.includes('sealing_crystal') && TRE.BLACKMARKET_CANON.includes('sealing_crystal'));
  const me = unitFromChar(hero({}, 20), 'ally'), f = unitFromMonster('ogre', 'enemy', { lvl: 9 });
  b = battle([me], [f]);
  assert.ok(b.act(me, 'summon_dominion', me.x, me.z + 1) || b.act(me, 'summon_dominion', me.x - 1, me.z));
  assert.ok(b.units.some((v) => v.mid === 'dominion_authority' && v.side === 'ally' && v.alive), 'the Dominion Authority comes');
});

test('the Crown of Wisdom takes your will and breaks when it comes off; the White Dragon Bone eats Intelligence', () => {
  const c = hero({ head: 'crown_wisdom' }, 20);
  const u = unitFromChar(c, 'ally');
  assert.equal(u.controlled, false, 'the battle plays you');
  assert.ok(CH.knownAbilities(c).includes('undead_army'));
  const inv = [];
  assert.equal(CH.unequip(c, inv, 'head'), 'broken');
  assert.equal(CH.invCount(inv, 'crown_wisdom'), 0, 'it does not come back whole');
  const b = hero({ body: 'white_dragon_bone' }, 20), def0 = CH.derived(b).def, int0 = b.attrs.int;
  assert.ok(CH.feedBone(b));
  assert.equal(b.attrs.int, int0 - 1);
  assert.equal(Math.round((CH.derived(b).def - def0) * 10) / 10, CH.BONE.perWin);
  for (let i = 0; i < 20; i++) CH.feedBone(b);
  assert.ok(CH.boneHardness(b) <= CH.BONE.max && b.attrs.int >= CH.BONE.floor);
});

test('Avarice stores what you earn and Generosity gives it; the Wine Pot never empties; the guild ring opens the Tomb', () => {
  const g = makeGame(), S = g.S, me = S.player;
  me.equip.hands = 'avarice_generosity';
  assert.ok(CH.wears(me, 'avarice') && CH.wears(me, 'worldItem'));
  me.avarice = 500;
  const xp0 = me.xp;
  assert.equal(g.pourAvarice(me, me), null);
  assert.equal(me.avarice, 0);
  assert.ok(me.xp + me.pendingLevels * 1000 > xp0, 'the experience went somewhere');
  // the Great Wine Pot
  CH.invAdd(S.inv, 'great_wine_pot', 1); me.sp = 0;
  assert.equal(g.useItem('great_wine_pot', me), null);
  assert.equal(g.useItem('great_wine_pot', me), null);
  assert.equal(CH.invCount(S.inv, 'great_wine_pot'), 1);
  assert.ok(me.sp > 0);
  // the guild ring: the Tomb's watch never comes, and Teleportation reaches it
  S.naz = { ...NZ.naz(S), stance: 'enemy' };
  assert.equal(NZ.watchComes(S, S.t, 5, null, null), true);
  me.equip.acc1 = 'ring_aog';
  assert.equal(NZ.watchComes(S, S.t, 5, null, null), false);
  S.visited = { nazarick: true };
  assert.ok(TR.teleportPlaces(S, PLACES, { x: 0, z: 0 }).some((d) => d.id === 'nazarick'));
  me.equip.acc1 = null;
  assert.ok(!TR.teleportPlaces(S, PLACES, { x: 0, z: 0 }).some((d) => d.id === 'nazarick'), 'without the ring the wards hold');
});

test('the Treasury of Nazarick gives its pieces one by one to an Honoured Servant', () => {
  const S = { factions: {}, naz: null };
  const N = NZ.naz(S);
  N.stance = 'servant'; N.rank = NZ.RANKS.length - 1; N.favor = NZ.RANKS.at(-1).favor;
  assert.equal(NZ.treasuryGift(S), null, 'nothing until 100 favour more');
  N.favor += 100;
  assert.equal(NZ.treasuryGift(S).id, TRE.TREASURY_GIFTS[0]);
  assert.equal(NZ.treasuryGift(S), null, 'one at a time');
  N.favor += 250;
  assert.equal(NZ.treasuryGift(S).id, TRE.TREASURY_GIFTS[1]);
  assert.equal(NZ.treasuryGift(S).id, TRE.TREASURY_GIFTS[2]);
  assert.equal(NZ.treasuryGift(S), null);
  N.stance = 'trader'; N.favor += 1000;
  assert.equal(NZ.treasuryGift(S), null, 'only for its servants');
});

test('the item card shows every canon power', () => {
  const rows = (id) => Object.fromEntries(CH.itemStats(ITEMS[id]).map((r) => [r.label, r.value]));
  assert.match(rows('razor_edge')['Ignores armour'], /60%/);
  assert.match(rows('shooting_star').Charges, /3/);
  assert.match(rows('ginnungagap')['World Item'], /untouched/);
  assert.match(rows('crown_wisdom').Cursed, /destroys/);
  assert.ok(Object.keys(rows('orb_of_death')).some((k) => /^Grants: (Summon Undead|Animate Dead)/.test(k)), 'the power it grants, named');
  assert.ok(rows('white_dragon_bone')['Feeds on the mind']);
  assert.ok(rows('avarice_generosity')['Avarice and Generosity']);
  for (const id of CANON.filter((i) => isEquip(ITEMS[i]))) assert.ok(CH.itemStats(ITEMS[id]).length > 1, id);
});

test('experience is not split: every party member gets the whole of it', async () => {
  const { xpShare } = await import('../js/rpg/combat.js');
  for (const n of [1, 2, 4, 6]) assert.equal(xpShare(300, n), 300, `${n} in the party`);
});
