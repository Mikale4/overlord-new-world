// The owner's weapons for the classes that had none of their own (this game's own): a Ninja's shuriken and kunai
// (thrown at range, with Dexterity), more daggers for an Assassin, whips for a Beast Tamer; the weapon arts that
// go with each; where each is sold or found.
import './old_classes.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import { ITEMS, WEAPONS } from '../js/data/items.js';
import { ABILITIES } from '../js/data/abilities.js';
import { CLASSES } from '../js/data/classes.js';
import { POOLS } from '../js/data/rolls.js';
import * as TRE from '../js/data/treasure.js';
import { SHOPS } from '../js/sim/society.js';
import { WEAPON_ESSENCE } from '../js/rpg/forge.js';

const char = (cls, lvl = 1, equip = {}, attrs = { str: 10, dex: 16, con: 12, int: 10, wis: 10, cha: 10 }) => {
  const c = CH.newCharacter({ fixedKit: true, name: cls, race: 'human', cls, isPlayer: true, attrs });
  for (let i = 1; i < lvl; i++) { c.pendingLevels = 1; CH.addClassLevel(c, cls); }
  for (const k of Object.keys(c.equip)) c.equip[k] = null;
  Object.assign(c.equip, equip);
  return c;
};
const NEW = {
  dagger: ['cutpurse_knife', 'parrying_dagger', 'moonsilver_kris', 'nightshade_stiletto', 'kingsbane_dirk'],
  shuriken: ['shadowpetal_star', 'windmill_shuriken', 'eclipse_star'],
  kunai: ['scout_kunai', 'serpent_kunai', 'black_lotus_kunai'],
  whip: ['braided_bullwhip', 'barbed_lash', 'thornvine_whip', 'chain_whip', 'dragonsinew_whip'],
};

test('shuriken and kunai are thrown at range, from iron to adamantite; a whip reaches two cells', () => {
  for (const k of ['shuriken', 'kunai']) {
    assert.ok(WEAPONS[k].thrown && WEAPONS[k].ranged && !WEAPONS[k].two && !WEAPONS[k].minRange, k);
    for (const m of ['iron', 'steel', 'mithril', 'orichalcum', 'adamantite']) assert.equal(ITEMS[`${k}_${m}`]?.kind, k, `${k}_${m}`);
    assert.ok(!ITEMS[`${k}_crude`], `no crude ${k}`);
    assert.ok(WEAPON_ESSENCE[k], `${k} has an essence`);
  }
  assert.equal(ITEMS.whip.kind, 'whip');
  assert.equal(WEAPONS.whip.range, 2);
  assert.ok(!WEAPONS.whip.two && WEAPONS.whip.finesse && !WEAPONS.whip.ranged);
  const rows = Object.fromEntries(CH.itemStats(ITEMS.kunai_steel).map((r) => [r.k || r.label || r[0], r]));
  const text = JSON.stringify(CH.itemStats(ITEMS.kunai_steel));
  assert.match(text, /Thrown/);
  assert.match(text, /Dexterity/);
  assert.ok(rows);
});

test('a thrown weapon hits with Dexterity, at its range', () => {
  const a = CH.derived(char('thief', 1, { main: 'shuriken_iron' }, { str: 10, dex: 18, con: 12, int: 10, wis: 10, cha: 10 }));
  const b = CH.derived(char('thief', 1, { main: 'shuriken_iron' }, { str: 18, dex: 10, con: 12, int: 10, wis: 10, cha: 10 }));
  assert.ok(a.ranged && a.range === 5, `range ${a.range}`);
  assert.ok(a.atkFlat > b.atkFlat, 'Dexterity, not Strength, adds to the throw');
});

test('a pair of throwing weapons can be thrown, one from each hand; not a shuriken beside a sword', () => {
  const t = char('thief', 3, { main: 'shuriken_iron' });
  assert.ok(CH.canDualWield(t));
  assert.equal(CH.equipProblem(t, 'kunai_iron', 'off'), null);
  t.equip.off = 'kunai_iron';
  assert.equal(CH.derived(t).offhand?.ranged, true);
  const s = char('thief', 3, { main: 'shortsword_iron' });
  assert.match(CH.equipProblem(s, 'shuriken_iron', 'off'), /shuriken or kunai in the main hand/);
});

test('the weapon arts: Ninja, Assassin and Beast Tamer learn one at level 2, and it works only with its weapon', () => {
  for (const [cls, id] of [['ninja', 'shuriken_arts'], ['assassin', 'knife_work'], ['beast_tamer', 'whip_crack']]) {
    assert.deepEqual(CLASSES[cls].grants[2], [id], cls);
    assert.equal(POOLS[id][0], id);
    assert.equal(POOLS[id].length, 3);
    for (const x of POOLS[id]) assert.ok(ABILITIES[x]?.kind === 'passive' && ABILITIES[x].mods.when === ABILITIES[id].mods.when, `${x} needs the same weapon as ${id}`);
  }
  const c = char('thief', 1, { main: 'shuriken_iron' });
  c.classes.ninja = 2; // (the level is all that matters here: knownAbilities reads the grants)
  const on = CH.derived(c), off = CH.derived(c, { without: 'shuriken_arts' });
  assert.ok(on.passives.find((p) => p.id === 'shuriken_arts')?.active, 'Shuriken Arts with a shuriken in hand');
  assert.equal(on.range, off.range + 1);
  assert.equal(Math.round(on.acc - off.acc), 8);
  c.equip.main = 'dagger_iron';
  const d = CH.derived(c).passives.find((p) => p.id === 'shuriken_arts');
  assert.ok(d && !d.active && /shuriken or kunai/.test(d.why));
  const k = char('thief', 1, { main: 'kunai_iron' });
  k.classes.assassin = 2;
  assert.ok(CH.derived(k).passives.find((p) => p.id === 'knife_work')?.active, 'Knife Work counts a kunai as a knife');
  const w = char('ranger', 1, { main: 'whip' });
  w.classes.beast_tamer = 2;
  assert.ok(CH.derived(w).passives.find((p) => p.id === 'whip_crack')?.active);
});

test('every new dagger, shuriken, kunai and whip is sold somewhere or found', () => {
  const found = new Set();
  for (const tiers of Object.values(TRE.SHOP_RANKS)) for (const [, ids] of tiers) ids.forEach((i) => found.add(i));
  for (const s of Object.values(SHOPS)) s.items.forEach((i) => found.add(i));
  for (const b of Object.values(TRE.BOSS_GEAR)) (b.loot || []).forEach(([i]) => found.add(i));
  for (const b of Object.values(TRE.BUILDING_LOOT)) b.pool.forEach((i) => found.add(i));
  for (const [kind, ids] of Object.entries(NEW)) for (const id of ids) {
    assert.equal(ITEMS[id]?.kind, kind, id);
    assert.ok(found.has(id), `${id} is nowhere to be had`);
    assert.ok(ITEMS[id].desc && ITEMS[id].lvl, id);
  }
  for (const id of ['shuriken_iron', 'kunai_iron', 'whip', 'shuriken_steel', 'kunai_steel']) assert.ok(found.has(id), id);
});
