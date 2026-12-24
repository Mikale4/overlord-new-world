// The Fallen Angel (this game's own race, data/races.js fallen_angel; README "Fallen Angel"): its racial classes, the
// Fallen Host and Wings of Ruin (data/unique.js), fallen summons, Spiritualists of the angels and the fallen, a
// Fallen Angel Bard's Song of the Fall and freedom from the Bard's gear rule, Holy Water, the Fall, and its looks.
import './old_classes.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import { Battle, unitFromChar, unitFromMonster, FALLEN_MUSE } from '../js/rpg/combat.js';
import { ABILITIES } from '../js/data/abilities.js';
import { CLASSES } from '../js/data/classes.js';
import { RACES, RACE_ORDER } from '../js/data/races.js';
import { ITEMS, flaskHurts } from '../js/data/items.js';
import { FALLEN_PRAYERS } from '../js/data/spiritualist.js';
import { fallenHost, FALLEN_LINE } from '../js/data/unique.js';
import { lookOptions, randomLook } from '../js/data/looks.js';
import { lifespan } from '../js/rpg/lifespan.js';
import { canBear } from '../js/rpg/family.js';
import { startingKit } from '../js/data/kits.js';

const grid = (w = 13, h = 11) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const char = (race, cls = 'cleric', o = {}) => CH.newCharacter({ name: race, race, cls, isPlayer: true, rollSeed: 4242, attrs: { str: 12, dex: 12, con: 12, int: 10, wis: 14, cha: 14 }, ...o });
const take = (c, k, n) => { for (let i = 0; i < n; i++) { c.pendingLevels = (c.pendingLevels || 0) + 1; assert.ok(CH.addClassLevel(c, k), `${k} level`); } };
function battle(us, them, seed = 7) {
  const b = new Battle({ grid: grid(), seed, allies: us.map((a) => a[0]), enemies: them.map((a) => a[0]), inv: [], ctx: {} });
  for (const [u, x, z] of [...us, ...them]) { u.x = x; u.z = z; u.acted = u.moved = false; }
  b.cur = us[0][0]; b.events.length = 0;
  return b;
}

test('a new playable race, shunned, with five racial classes of its own', () => {
  const R = RACES.fallen_angel;
  assert.ok(RACE_ORDER.includes('fallen_angel'));
  assert.equal(R.acceptance, 'shunned');
  assert.ok(R.flying && R.resist.negative < 1 && R.resist.holy > 1);
  assert.deepEqual(FALLEN_LINE, ['fallen_angel', 'fallen_archangel', 'lord_of_the_fall', 'knight_of_ruin', 'apostate']);
  for (const k of FALLEN_LINE) assert.ok(CLASSES[k]?.racial && CLASSES[k].max === 5, k);
  assert.equal(lifespan('fallen_angel'), null, 'ageless');
  assert.equal(canBear('fallen_angel'), false, 'no children the way mortals have them');
});

test('Angels and Fallen Angels may become Spiritualists; a fallen one keeps its own racial classes beside it', () => {
  const req = CLASSES.spiritualist.req[0].race;
  assert.deepEqual(req, ['human', 'angel', 'fallen_angel']);
  // (a Spiritualist asks for Cleric 15, Bard 15 and Priest 10 together, data/classes.js)
  for (const race of ['angel', 'fallen_angel']) {
    const c = char(race);
    c.classes = { [race]: 5, cleric: 15, bard: 15, priest: 10 };
    assert.ok(CH.classStatus(c, 'spiritualist').ok, `${race} with its own racial levels`);
    c.classes.spiritualist = 1;
    const next = race === 'angel' ? 'virtue' : 'apostate';
    assert.ok(!CH.classStatus(c, next).locked, 'its racial line stays open');
    assert.equal(CH.classStatus(c, 'fighter').ok, false, 'but no other job');
  }
  const f = char('fallen_angel', 'fighter');
  f.classes = { fighter: 1, cleric: 15, bard: 15, priest: 10 };
  assert.equal(CH.classStatus(f, 'spiritualist').ok, false, 'a fighter level is not pure');
  const o = char('elf'); o.classes = { cleric: 15, bard: 15, priest: 10 };
  assert.equal(CH.classStatus(o, 'spiritualist').ok, false, 'an elf cannot');
});

test('a fallen Spiritualist prays in fallen light: never holy, its harm strikes every foe, and it never mends the undead by holy rule', () => {
  assert.equal(Object.keys(FALLEN_PRAYERS).length, 18);
  for (const [id, A] of Object.entries(FALLEN_PRAYERS)) {
    assert.ok(ABILITIES[id] && A.fallenOf && ABILITIES[A.fallenOf], id);
    assert.notEqual(A.dtype, 'holy', `${id} is not holy`);
    if (A.both) { assert.notEqual(A.both.harm, 'holy'); assert.equal(A.both.harmTags, undefined, `${id} harms every foe`); }
  }
  const c = char('fallen_angel'); take(c, 'fallen_angel', 5); take(c, 'cleric', 14); take(c, 'spiritualist', 5);
  const k = CH.knownAbilities(c);
  assert.ok(k.some((x) => FALLEN_PRAYERS[x]), 'it knows fallen prayers');
  assert.ok(!k.some((x) => ABILITIES[x]?.dtype === 'holy'), 'and nothing holy');
});

test('the Fallen Host: one Lesser Fallen Angel, one more and all stronger for each racial class taken to the full', () => {
  const c = char('fallen_angel');
  let H = fallenHost(c);
  assert.equal(H.n, 1); assert.equal(H.mul, 1);
  take(c, 'fallen_angel', 5); take(c, 'cleric', 10);
  H = fallenHost(c);
  assert.equal(H.full, 1); assert.equal(H.n, 2); assert.ok(Math.abs(H.mul - 1.1) < 1e-9);
  assert.equal(H.lvl, Math.round(16 * 0.55));
  take(c, 'fallen_archangel', 5);
  H = fallenHost(c);
  assert.equal(H.n, 3); assert.ok(H.abilities.includes('black_wings'));
  const full = { classes: Object.fromEntries(FALLEN_LINE.map((k) => [k, 5])) };
  assert.equal(fallenHost(full).n, 6, 'up to six');
  assert.ok(fallenHost(full).abilities.includes('grasp_of_ruin'));
  // in battle: they are there from the first moment, for the whole battle, on its side
  const u = unitFromChar(c, 'ally'), e = unitFromMonster('bandit', 'enemy', { lvl: 10 });
  u.x = 3; u.z = 5; e.x = 10; e.z = 5;
  const b = new Battle({ grid: grid(), seed: 3, allies: [u], enemies: [e], inv: [] });
  const host = b.units.filter((v) => v.monsterId === 'lesser_fallen_angel' || /Lesser Fallen Angel/.test(v.name));
  assert.equal(host.length, 3);
  for (const v of host) { assert.equal(v.side, 'ally'); assert.ok(v.summonTurns >= 90); assert.equal(v.lvl, H.lvl); assert.ok(v.tags.includes('fallen')); }
  const plain = unitFromMonster('lesser_fallen_angel', 'ally', { lvl: H.lvl });
  assert.ok(host[0].maxHp > plain.maxHp, 'stronger than a plain one');
});

test('Wings of Ruin: a foe that hits an ally beside a fallen angel takes a quarter back as negative damage; an undead one is spared', () => {
  const fa = unitFromChar(char('fallen_angel', 'fighter'), 'ally'), ally = unitFromChar(char('human', 'fighter'), 'ally');
  const foe = unitFromMonster('bandit', 'enemy', { lvl: 5 });
  const b = battle([[fa, 3, 5], [ally, 4, 5]], [[foe, 5, 5]]);
  for (const v of b.units) if (v.summonTurns >= 90) { v.alive = false; } // the host aside
  const hp = foe.hp;
  b.damage(ally, 40, 'slash', foe, {});
  assert.equal(hp - foe.hp, 10, 'a quarter of 40');
  b.damage(ally, 40, 'slash', foe, {});
  assert.equal(hp - foe.hp, 10, 'once a round');
  const sk = unitFromMonster('skeleton', 'enemy', { lvl: 5 });
  const b2 = battle([[unitFromChar(char('fallen_angel', 'fighter'), 'ally'), 3, 5], [ally, 4, 5]], [[sk, 5, 5]]);
  const h2 = sk.hp; b2.damage(ally, 40, 'slash', sk, {});
  assert.equal(sk.hp, h2, 'the undead drink negative energy: spared');
});

test('a fallen angel\'s Summon Angel calls a fallen one', () => {
  const c = char('fallen_angel'); take(c, 'fallen_angel', 5); take(c, 'cleric', 10); take(c, 'fallen_archangel', 5); take(c, 'lord_of_the_fall', 3);
  const u = unitFromChar(c, 'ally');
  const z = unitFromMonster('archangel_flame', 'ally', { lvl: 20 });
  const b = battle([[u, 3, 5]], [[unitFromMonster('bandit', 'enemy', { lvl: 5 }), 10, 5]]);
  b.fallSummon(u, z);
  assert.match(z.name, /^Fallen /);
  assert.ok(z.tags.includes('fallen') && !z.tags.includes('angel'));
  assert.notEqual(z.s.dtype, 'holy');
});

test('Song of the Fall: a Fallen Angel Bard charms angels and humans more easily, and nobody else', () => {
  const plain = char('fallen_angel', 'fighter');
  assert.ok(!CH.knownAbilities(plain).includes('fallen_muse'));
  const c = char('fallen_angel', 'bard');
  assert.ok(CH.knownAbilities(c).includes('fallen_muse'));
  const elf = char('elf', 'bard');
  const ab = { ...ABILITIES.enthrall, bardic: true };
  const odds = (src, tgt) => { const b = battle([[src, 3, 5]], [[tgt, 5, 5]]); return b.landOdds(src, tgt, 0.4, 'charm', ab); };
  const human = () => unitFromMonster('bandit', 'enemy', { lvl: 5 }), wolf = () => unitFromMonster('wolf', 'enemy', { lvl: 5 });
  const withMuse = odds(unitFromChar(c, 'ally'), human()), without = odds(unitFromChar(elf, 'ally'), human());
  assert.ok(withMuse > without, `${withMuse} > ${without} against a human`);
  const b = battle([[unitFromChar(c, 'ally'), 3, 5]], [[human(), 5, 5]]);
  assert.equal(b.fallenMuse(b.units[0], b.units.find((v) => v.side === 'enemy' && v.tags.includes('human')), 'charm'), true);
  assert.equal(b.fallenMuse(b.units[0], wolf(), 'charm'), false, 'not a beast');
  assert.equal(b.fallenMuse(b.units[0], human(), 'fear'), false, 'only charm');
  assert.deepEqual(FALLEN_MUSE, { chance: 1.25, resist: 0.75 });
});

test('a Fallen Angel Bard is free of the Bard\'s gear rule', () => {
  const c = char('fallen_angel', 'bard');
  assert.equal(CH.bardRefuses(c, ITEMS.longsword_iron || { type: 'weapon' }), false);
  c.equip.body = 'leather_armor';
  assert.deepEqual(CH.bardMisfits(c), []);
  const h = char('human', 'bard');
  assert.equal(CH.bardRefuses(h, ITEMS.leather_armor), true, 'anyone else still is');
  const k = startingKit('fallen_angel', 'bard');
  assert.ok(Object.values(k.equip).includes('dark_symbol'), 'its kit keeps its dark focus');
});

test('Holy Water burns a fallen angel', () => {
  const U = ITEMS.holy_water.use;
  assert.ok(flaskHurts(U, { tags: ['humanoid', 'demihuman', 'fallen'] }));
  assert.ok(!flaskHurts(U, { tags: ['humanoid', 'human'] }));
  assert.ok(unitFromChar(char('fallen_angel'), 'ally').tags.includes('fallen'));
});

test('the Fall: an angel at −150 karma may fall, and its classes become the fallen ones at the same levels', () => {
  const c = char('angel');
  take(c, 'angel', 5); take(c, 'cleric', 6); take(c, 'virtue', 3); take(c, 'archangel', 2);
  const L = CH.totalLevel(c);
  assert.equal(CH.canFall(c), false);
  assert.ok(CH.fall(c), 'refused at karma 0');
  c.karma = -150;
  assert.equal(CH.canFall(c), true);
  assert.equal(CH.fall(c), null);
  assert.equal(c.race, 'fallen_angel');
  assert.deepEqual({ ...c.classes }, { cleric: 7, fallen_angel: 5, apostate: 3, fallen_archangel: 2 });
  assert.equal(CH.totalLevel(c), L);
  assert.equal(c.pendingLevels || 0, 0, 'nothing to choose again');
  assert.ok(!Object.keys(c.rolls).some((k) => /^(angel|archangel|virtue):/.test(k)), 'no angel rolls left');
  assert.ok(!CH.knownAbilities(c).some((x) => ABILITIES[x]?.dtype === 'holy'), 'nothing holy left');
  assert.ok(CH.knownAbilities(c).includes('uq_fallen_angel'));
});

test('looks: black or ash wings, crimson tips, a cracked halo or none, one to three pairs', () => {
  const rows = lookOptions('fallen_angel', 'f'), keys = rows.map((r) => r.key);
  for (const k of ['wings', 'wingTips', 'noHalo', 'wingPairs', 'skin', 'hair', 'eyes']) assert.ok(keys.includes(k), k);
  assert.deepEqual(rows.find((r) => r.key === 'noHalo').values.map((v) => v[1]), ['Cracked', 'None']);
  // each sex's random look uses only that sex's rows (a woman's gown hides her legwear, so she has no Legwear row)
  for (const sex of ['m', 'f']) {
    const own = lookOptions('fallen_angel', sex).map((r) => r.key);
    for (let i = 0; i < 30; i++) for (const k of Object.keys(randomLook('fallen_angel', sex, i))) assert.ok(own.includes(k), `${sex} ${k}`);
  }
});
