// The four peoples added for "not every creature in the books is a playable race" (data/races.js): a young frost
// dragon, a Death Knight, a ghost and a succubus. Each is playable from creation, has a racial line that branches by
// job, and its nature changes what it can wear, how it fights and how it is drawn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RACES, RACE_ORDER } from '../js/data/races.js';
import { CLASSES, BASE_CLASSES } from '../js/data/classes.js';
import * as CH from '../js/rpg/character.js';
import { startingKit } from '../js/data/kits.js';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { buildFolk } from '../js/render/folk.js';
import { RACE_LOOK, randomLook, humanoid } from '../js/render/models.js';
import { lifespan } from '../js/rpg/lifespan.js';
import { OVERHAUL } from './when.mjs';

const NEW = ['frost_dragon', 'death_knight', 'ghost', 'succubus'];
const make = (race, cls = 'fighter') => { const c = CH.newCharacter({ fixedKit: true, name: 'x', race, cls, isPlayer: true }); Object.assign(c.equip, startingKit(race, cls).equip); return c; };
const grid = (w = 9, h = 7) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const voxels = (d, n) => d.parts[n]?.lit?.attributes.position.count || 0;

test('the four can be chosen at creation and each has a racial line of its own', () => {
  for (const race of NEW) {
    assert.ok(RACE_ORDER.includes(race) && RACES[race], race);
    for (const k of RACES[race].racial) assert.ok(CLASSES[k]?.racial, `${race}: ${k}`);
    assert.equal(make(race).race, race);
  }
  assert.ok(RACES.death_knight.undead && RACES.ghost.undead, 'the dead are undead');
  assert.equal(lifespan('frost_dragon'), 1500, 'a dragon lives very long');
  assert.equal(lifespan('succubus'), null, 'a devil does not age');
});

test('a dragon wears only rings and an amulet, fights with claws and teeth, and cannot take the classes that need hands', () => {
  const d = make('frost_dragon');
  for (const s of ['main', 'off', 'body', 'head', 'feet', 'cloak']) assert.equal(d.equip[s], null, `no ${s} in a dragon's kit`);
  assert.match(CH.equipProblem(d, 'iron_helm') || '', /dragon/);
  assert.match(CH.equipProblem(d, 'dagger_iron') || '', /dragon/);
  assert.equal(CH.equipProblem(d, 'ring_protection'), null, 'a ring is fine');
  const w = CH.weaponOf(d);
  assert.equal(w.name, 'Claws and teeth');
  assert.equal(w.dtype, 'slash');
  const fist = CH.weaponOf(make('human', 'monk')).dmg;
  assert.ok(w.dmg[1] > fist[1], 'claws hit harder than an untrained fist');
  d.classes.fighter = 20;
  assert.ok(CH.weaponOf(d).dmg[1] > w.dmg[1], 'and grow with the dragon');
  // a calling that is all about something held is closed to a dragon, with the reason (rolls.BARRED); in the rest,
  // what it cannot do is what needs something held (character.handsNeed)
  const shut = ['ranger', 'thief', 'samurai', 'gunner', 'alchemist', 'bard'];
  for (const cls of BASE_CLASSES) assert.equal(CH.classAllowed('frost_dragon', cls), !shut.includes(cls), cls);
  if (!OVERHAUL) assert.match(CH.classStatus(d, 'gunner').why || '', /No hands to load and fire a gun/);
  assert.match(CH.classStatus(d, 'bard').why || '', /\S/, 'a bard is closed to it, and says why');
  for (const id of ['volley', 'aimed_shot', 'two_weapon', 'steady_draw']) assert.match(CH.handsNeed(d, id) || '', /no hands/i, id);
  assert.equal(CH.disguiseLevel(d), 0, 'nothing hides a dragon');
});

test('a dragon is drawn as a dragon on four legs, and grows with its levels', () => {
  const c = make('frost_dragon'), m = humanoid({ ...randomLook(c.id, 'frost_dragon'), race: 'frost_dragon' });
  assert.equal(m.userData.rig.kind, 'quad');
  const big = humanoid({ ...randomLook(c.id, 'frost_dragon'), race: 'frost_dragon', scale: 1.5 });
  assert.ok(big.userData.height > m.userData.height * 1.4, 'a grown dragon stands taller');
  assert.ok(RACE_LOOK.frost_dragon.beast);
});

test('a dragon\'s wing serves for a Shield Bash, and its breath freezes a line', async () => {
  const d = make('frost_dragon');
  const u = unitFromChar(d, 'ally'), b = new Battle({ grid: grid(), seed: 1, allies: [u], enemies: [unitFromMonster('goblin', 'enemy', { lvl: 3 })], inv: [] });
  u.sp = u.mp = 999;
  assert.doesNotMatch(String(b.canUse(u, 'shield_bash')), /Needs/);
  const h = unitFromChar(make('human'), 'ally');
  h.shield = false;
  const b2 = new Battle({ grid: grid(), seed: 1, allies: [h], enemies: [unitFromMonster('goblin', 'enemy', { lvl: 3 })], inv: [] });
  h.sp = 999;
  assert.match(String(b2.canUse(h, 'shield_bash')), /Needs a shield/, 'a man without a shield still cannot');
  assert.ok(CLASSES.young_dragon.grants[1].includes('rime_breath'));
});

test('a Death Knight survives one killing blow a battle, and those it kills rise as its squires', () => {
  const k = make('death_knight');
  assert.equal(CH.derived(k).undying, 1);
  const u = unitFromChar(k, 'ally'), g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  u.x = 2; u.z = 3; g.x = 3; g.z = 3;
  const b = new Battle({ grid: grid(), seed: 3, allies: [u], enemies: [g, unitFromMonster('goblin', 'enemy', { lvl: 1 })], inv: [] });
  assert.ok(u.squires);
  g.hp = 1;
  b.damage(g, 50, 'slash', u, {});
  const z = b.units.find((x) => x.mid === 'squire_zombie');
  assert.ok(z && z.side === 'ally' && z.summoner === u.uid, 'a squire zombie rises on the knight\'s side');
  const before = u.hp;
  b.damage(u, u.hp + 500, 'slash', g, {});
  assert.ok(u.alive && u.hp === 1 && before > 1, 'the first killing blow leaves it at 1 HP');
});

test('a ghost is hard to cut, has no feet, is drawn see-through and trailing away below the waist', () => {
  const R = RACES.ghost;
  for (const t of ['slash', 'pierce', 'blunt']) assert.ok(R.resist[t] < 1, t);
  assert.ok(R.resist.holy > 1, 'but holy power hurts it');
  const g = make('ghost', 'thief');
  assert.match(CH.equipProblem(g, 'boots') || '', /no feet/);
  assert.ok(CH.disguiseLevel({ ...g, equip: { ...g.equip, cloak: 'cloak', head: 'hood_mask' } }) < 0.35, 'you can see through a ghost');
  // (in leather, which ends at the hips: under a robe or a gown to the floor the wisp is hidden, ghost_look.test.mjs)
  const d = buildFolk(randomLook('g4', 'ghost', { sex: 'f', armor: 'leather' }), RACE_LOOK.ghost).data;
  for (const n of ['thighL', 'shinR', 'footL']) assert.equal(voxels(d, n), 0, `no ${n}`);
  assert.ok(voxels(d, 'tail') > 0, 'the body trails away from the hips');
  const m = humanoid(randomLook('g4', 'ghost', { sex: 'f' }));
  assert.ok(m.userData.mat.transparent && m.userData.mat.opacity < 1, 'drawn see-through');
});

test('a succubus has wings at her hips and horns, and her charms hold a turn longer', () => {
  const d = buildFolk(randomLook('s4', 'succubus', { sex: 'f' }), RACE_LOOK.succubus).data;
  assert.ok(voxels(d, 'wingL') > 0 && voxels(d, 'wingR') > 0, 'wings');
  const s = make('succubus', 'bard'), u = unitFromChar(s, 'ally'), plain = unitFromChar(make('human', 'bard'), 'ally');
  const e1 = unitFromMonster('goblin', 'enemy', { lvl: 1 }), e2 = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  const b = new Battle({ grid: grid(), seed: 5, allies: [u, plain], enemies: [e1, e2], inv: [] });
  b.rng.chance = () => true;
  b.applyStatus(u, e1, 'charm', 1, 2);
  b.applyStatus(plain, e2, 'charm', 1, 2);
  assert.equal(b.stat(e1, 'charm').turns, b.stat(e2, 'charm').turns + 1);
});

test('people react to seeing each of the four', async () => {
  const { LINES } = await import('../js/data/lines.js').catch(() => ({}));
  const src = (await import('node:fs')).readFileSync(new URL('../js/data/lines.js', import.meta.url), 'utf8');
  for (const race of NEW) assert.ok(src.includes(`c.race === '${race}'`), race);
  void LINES;
});
