// Battle events carry everyone's vitals as they were at that moment, so the battle view can move the bars when
// a blow lands instead of as soon as the rules have resolved the whole action.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';

const grid = (w = 11, h = 9) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });

test('the action event shows the cost paid and the target untouched; the damage event shows the wound', () => {
  const c = CH.newCharacter({ name: 'Mage', race: 'human', cls: 'mage', attrs: { int: 16 } });
  const u = unitFromChar(c, 'ally'), g = unitFromMonster('ogre', 'enemy', { lvl: 4 });
  const b = new Battle({ grid: grid(), seed: 2, allies: [u], enemies: [g], inv: [] });
  u.x = 3; u.z = 4; g.x = 6; g.z = 4; u.mp = 50; b.cur = u; b.events.length = 0;
  const hp0 = g.hp, mp0 = u.mp;
  let ok = false;
  for (let i = 0; i < 8 && !ok; i++) { b.cur = u; u.acted = u.moved = false; u.cds = {}; b.events.length = 0; ok = b.act(u, 'magic_arrow', g.x, g.z) && b.events.some((e) => e.type === 'damage'); }
  assert.ok(ok, 'the arrow hit');
  const act = b.events.find((e) => e.type === 'act'), dmg = b.events.find((e) => e.type === 'damage');
  assert.ok(act.snap[u.uid].mp < mp0, 'the mana is spent as the spell starts');
  assert.equal(act.snap[g.uid].hp, hp0, 'the ogre is untouched as the spell starts');
  assert.ok(act.snap[g.uid].hp > dmg.snap[g.uid].hp, 'the ogre is not hurt until the damage event');
  assert.equal(b.events.at(-1).snap[g.uid].hp, g.hp, 'the last event shows the final numbers');
});

test('a death shows the unit alive until the death event', () => {
  const u = unitFromChar(CH.newCharacter({ name: 'F', race: 'human', cls: 'fighter', attrs: { str: 18 } }), 'ally'), g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  const b = new Battle({ grid: grid(), seed: 4, allies: [u], enemies: [g], inv: [] });
  u.x = 4; u.z = 4; g.x = 5; g.z = 4; g.hp = 1;
  let dead = false;
  for (let i = 0; i < 8 && !dead; i++) { b.cur = u; u.acted = u.moved = false; b.events.length = 0; b.act(u, 'attack', g.x, g.z); dead = !g.alive; }
  assert.ok(dead);
  const i = b.events.findIndex((e) => e.type === 'death');
  assert.ok(b.events.slice(0, i).filter((e) => e.type !== 'damage').every((e) => e.snap[g.uid].alive), 'alive on screen until it falls');
  assert.equal(b.events[i].snap[g.uid].alive, false);
});

// Each attack roll is one blow: the view plays one swing, shot or missile per blow and shows that blow's results
// (block, damage, death...) as it lands, so the rules tag every event a roll causes with the roll's number.
test('a multi-hit art tags each cut as its own blow, and a block shares its blow with the damage that gets through', () => {
  const u = unitFromChar(CH.newCharacter({ name: 'F', race: 'human', cls: 'fighter', attrs: { str: 18 } }), 'ally'), g = unitFromMonster('ogre', 'enemy', { lvl: 6 });
  const b = new Battle({ grid: grid(), seed: 5, allies: [u], enemies: [g], inv: [] });
  u.x = 4; u.z = 4; g.x = 5; g.z = 4; g.fx = -1; g.fz = 0; g.hp = g.maxHp = 5000; u.sp = 200;
  b.attackCalc = ((f) => (...a) => ({ ...f(...a), chance: 100 }))(b.attackCalc.bind(b));
  b.cur = u; u.acted = u.moved = false; b.events.length = 0;
  assert.ok(b.act(u, 'sixfold_slash', g.x, g.z, { free: true }));
  const dm = b.events.filter((e) => e.type === 'damage' && e.uid === g.uid);
  assert.equal(dm.length, 6);
  assert.equal(new Set(dm.map((e) => e.blow)).size, 6, 'six cuts, six blows');
  assert.ok(dm.every((e) => e.bsrc === u.uid), 'each blow is the fighter\'s');
  assert.equal(b.events.find((e) => e.type === 'act').blow, undefined, 'the action itself belongs to no blow');
  // a shield block: the block and the reduced damage are one blow
  g.shield = true; g.traits.add('block'); b.blocks = () => true;
  b.cur = u; u.acted = u.moved = false; u.cds = {}; b.events.length = 0;
  assert.ok(b.act(u, 'attack', g.x, g.z));
  const blk = b.events.find((e) => e.type === 'block'), d = b.events.find((e) => e.type === 'damage');
  assert.ok(blk && d && blk.blow === d.blow, 'blocked damage rides on the block\'s blow');
});

test('damage that rides on a blow (flame blade) adds no blow, and an area spell gives each target its own', () => {
  const u = unitFromChar(CH.newCharacter({ name: 'F', race: 'human', cls: 'fighter', attrs: { str: 18 } }), 'ally'), g = unitFromMonster('ogre', 'enemy', { lvl: 6 });
  const b = new Battle({ grid: grid(), seed: 6, allies: [u], enemies: [g], inv: [] });
  u.x = 4; u.z = 4; g.x = 5; g.z = 4; g.hp = g.maxHp = 5000;
  b.attackCalc = ((f) => (...a) => ({ ...f(...a), chance: 100 }))(b.attackCalc.bind(b));
  u.statuses.push({ id: 'flameblade', turns: 3 });
  b.cur = u; u.acted = u.moved = false; b.events.length = 0;
  assert.ok(b.act(u, 'attack', g.x, g.z));
  const dm = b.events.filter((e) => e.type === 'damage');
  assert.equal(dm.length, 2, 'the cut and the flames');
  assert.ok(dm[0].blow != null && dm[1].blow == null, 'the flames add no swing of their own');
  // fireball on three goblins: three blows from one cast
  const m = unitFromChar(CH.newCharacter({ name: 'M', race: 'human', cls: 'mage', attrs: { int: 18 } }), 'ally');
  const gs = [0, 1, 2].map(() => unitFromMonster('goblin', 'enemy', { lvl: 1 }));
  const b2 = new Battle({ grid: grid(), seed: 7, allies: [m], enemies: gs, inv: [] });
  m.x = 1; m.z = 4; gs.forEach((v, k) => { v.x = 6; v.z = 3 + k; v.hp = v.maxHp = 999; });
  b2.attackCalc = ((f) => (...a) => ({ ...f(...a), chance: 100 }))(b2.attackCalc.bind(b2));
  m.mp = 200; b2.cur = m; m.acted = m.moved = false; b2.events.length = 0;
  assert.ok(b2.act(m, 'fireball', 6, 4, { free: true }));
  const fd = b2.events.filter((e) => e.type === 'damage');
  assert.equal(fd.length, 3);
  assert.equal(new Set(fd.map((e) => e.blow)).size, 3);
  assert.deepEqual(new Set(fd.map((e) => e.uid)), new Set(gs.map((v) => v.uid)));
});
