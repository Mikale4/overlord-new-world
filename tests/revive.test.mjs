// Raise Dead and Resurrection do both jobs: in battle they raise an ally who has fallen in this fight and lies next to
// the caster (30% HP, or all of it from Resurrection), and outside battle they mend the wound a fall leaves (game.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import * as CH from '../js/rpg/character.js';
import { ABILITIES, abilityFacts } from '../js/data/abilities.js';
import { startingKit } from '../js/data/kits.js';

const flatGrid = (w = 13, h = 11) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
function hero(id, cls, lvl, learned = []) {
  const c = CH.newCharacter({ id, name: id, race: 'human', cls, equip: { ...startingKit('human', cls).equip }, attrs: { str: 14, dex: 12, con: 13, int: 10, wis: 16, cha: 10 } });
  for (let i = 1; i < lvl; i++) { CH.gainXP(c, 1e6); CH.addClassLevel(c, cls); }
  c.pendingLevels = 0; c.learned.push(...learned); CH.restore(c);
  return c;
}
// a cleric who knows the spell, with the MP for it
function priest(id, spell, side = 'ally') {
  const u = unitFromChar(hero(id, 'cleric', 20, [spell]), side, { controlled: false });
  if (!u.abilities.includes(spell)) u.abilities.push(spell);
  u.mp = u.maxMp = 200; u.s.castFail = 0;
  return u;
}
function setup(allies, enemies, at) {
  const b = new Battle({ grid: flatGrid(), seed: 5, allies, enemies, inv: [] });
  for (const [u, x, z, fx = 0, fz = 1] of at) { u.x = x; u.z = z; u.fx = fx; u.fz = fz; }
  b.events = [];
  return b;
}
const turnOf = (b, u) => { b.cur = u; u.moved = false; u.acted = false; u.extraMove = 0; };

test('Raise Dead in battle: a fallen friend next to the cleric is back up with 30% of their HP, nothing else on them', () => {
  const cl = priest('cl', 'raise_dead');
  const f = unitFromChar(hero('fi', 'fighter', 10), 'ally', { controlled: false });
  const o = unitFromMonster('ogre', 'enemy', { lvl: 12 });
  const b = setup([cl, f], [o], [[cl, 6, 5], [f, 6, 6], [o, 6, 9, 0, -1]]);
  turnOf(b, cl);
  assert.equal(b.canUse(cl, 'raise_dead'), 'No one has fallen');
  f.statuses.push({ id: 'poison', turns: 3, value: 5 });
  b.kill(f, o);
  assert.ok(!f.alive && b.corpses.some((c) => c.uid === 'fi'));
  assert.equal(b.canUse(cl, 'raise_dead'), null);
  assert.deepEqual(b.targetCells(cl, 'raise_dead', cl.x, cl.z), [[6, 6]]);
  assert.ok(b.act(cl, 'raise_dead', 6, 6));
  assert.ok(f.alive, 'standing again');
  assert.equal(f.hp, Math.round(f.maxHp * 0.3));
  assert.deepEqual([f.x, f.z], [6, 6]);
  assert.equal(f.statuses.length, 0, 'the poison went with the fall');
  assert.equal(f.ct, 0, 'at the back of the turn order');
  assert.ok(!b.corpses.some((c) => c.uid === 'fi'), 'the body is no longer lying there');
  assert.ok(b.events.some((e) => e.type === 'revive' && e.uid === 'fi' && e.amount === f.hp && /weak but standing/.test(e.text)));
  assert.equal(cl.mp, 200 - ABILITIES.raise_dead.mp);
  assert.ok(cl.cds.raise_dead > 0);
  // the fallen one is alive when the fight ends, so game.js endBattle leaves no wound (down = !u.alive)
});

test('Raise Dead reaches only the one lying next to the caster; one standing on the body has them rise beside it', () => {
  const cl = priest('cl', 'raise_dead');
  const f = unitFromChar(hero('fi', 'fighter', 10), 'ally', { controlled: false });
  const o = unitFromMonster('ogre', 'enemy', { lvl: 12 });
  const b = setup([cl, f], [o], [[cl, 2, 2], [f, 6, 6], [o, 6, 9, 0, -1]]);
  b.kill(f, o);
  turnOf(b, cl);
  assert.equal(b.canUse(cl, 'raise_dead'), null, 'someone has fallen');
  assert.deepEqual(b.targetCells(cl, 'raise_dead', cl.x, cl.z), [], 'but not within reach');
  assert.deepEqual(b.targetCells(cl, 'raise_dead', 5, 5), [[6, 6]], 'from beside the body');
  cl.x = 5; cl.z = 5;
  o.x = 6; o.z = 6; // the ogre stands over the body
  assert.ok(b.act(cl, 'raise_dead', 6, 6));
  assert.ok(f.alive && !(f.x === 6 && f.z === 6), 'up, beside the ogre');
  assert.equal(Math.max(Math.abs(f.x - 6), Math.abs(f.z - 6)), 1);
});

test('Resurrection raises them whole', () => {
  const cl = priest('cl', 'resurrection');
  const f = unitFromChar(hero('fi', 'fighter', 10), 'ally', { controlled: false });
  const o = unitFromMonster('ogre', 'enemy', { lvl: 12 });
  const b = setup([cl, f], [o], [[cl, 6, 5], [f, 7, 6], [o, 6, 9, 0, -1]]);
  b.kill(f, o);
  turnOf(b, cl);
  assert.ok(b.act(cl, 'resurrection', 7, 6));
  assert.equal(f.hp, f.maxHp);
  assert.ok(b.events.some((e) => e.type === 'revive' && /whole/.test(e.text)));
});

test('no raising a foe, a summoned thing, or a body Animate Dead has taken', () => {
  const cl = priest('cl', 'raise_dead');
  const o = unitFromMonster('ogre', 'enemy', { lvl: 12 });
  const sk = unitFromMonster('skeleton_warrior', 'ally', { lvl: 5, summoner: 'cl', summonTurns: 5 });
  const f = unitFromChar(hero('fi', 'fighter', 10), 'ally', { controlled: false });
  const b = setup([cl, sk, f], [o], [[cl, 6, 5], [o, 6, 6, 0, -1], [sk, 5, 5], [f, 7, 5]]);
  b.kill(o, cl); b.kill(sk, o);
  turnOf(b, cl);
  assert.equal(b.canUse(cl, 'raise_dead'), 'No one has fallen', 'the ogre is not ours; the skeleton leaves no body');
  b.kill(f, o);
  assert.equal(b.canUse(cl, 'raise_dead'), null);
  b.corpses = b.corpses.filter((c) => c.uid !== 'fi'); // Animate Dead took him for its own
  assert.equal(b.canUse(cl, 'raise_dead'), 'No one has fallen');
});

test('a foe raised and cut down again is not worth its experience or its loot twice', () => {
  const ec = priest('ec', 'raise_dead', 'enemy');
  const o = unitFromMonster('ogre', 'enemy', { lvl: 12 });
  const f = unitFromChar(hero('fi', 'fighter', 10), 'ally');
  const b = setup([f], [ec, o], [[f, 6, 4], [ec, 6, 6, 0, -1], [o, 6, 5, 0, -1]]);
  b.kill(o, f);
  const xp = b.xpPool, coin = b.coinLoot, items = b.itemLoot.length;
  assert.ok(xp > 0);
  turnOf(b, ec);
  assert.ok(b.act(ec, 'raise_dead', 6, 5));
  assert.ok(o.alive);
  b.kill(o, f);
  assert.equal(b.xpPool, xp);
  assert.equal(b.coinLoot, coin);
  assert.equal(b.itemLoot.length, items);
});

test('a cleric on Auto raises the friend who fell beside them while the fight goes on, and not once it is won', () => {
  const run = (foeHp) => {
    const cl = priest('cl', 'raise_dead');
    const f = unitFromChar(hero('fi', 'fighter', 12), 'ally', { controlled: false });
    const o = unitFromMonster('ogre', 'enemy', { lvl: 12 });
    o.maxHp = 2000; o.hp = foeHp;
    const b = setup([cl, f], [o], [[cl, 6, 4], [f, 6, 5], [o, 6, 8, 0, -1]]);
    b.kill(f, o);
    turnOf(b, cl);
    b.runAI(cl);
    return { f, ability: b.events.find((e) => e.type === 'act' && e.uid === 'cl')?.ability };
  };
  const hard = run(2000);
  assert.equal(hard.ability, 'raise_dead');
  assert.ok(hard.f.alive);
  const won = run(1);
  assert.notEqual(won.ability, 'raise_dead', 'the ogre is one blow from death: ' + won.ability);
});

test('the spell cards say both', () => {
  for (const [id, hp] of [['raise_dead', '30%'], ['resurrection', 'full']]) {
    const f = abilityFacts(id);
    assert.ok(f.includes(`Raises a fallen ally with ${hp} HP`), id + ': ' + f.join(' | '));
    assert.ok(f.some((x) => /outside battle/.test(x)));
    assert.match(ABILITIES[id].desc, /In battle/);
    assert.match(ABILITIES[id].desc, /Outside battle/);
    assert.ok(!ABILITIES[id].fieldOnly && ABILITIES[id].field);
  }
});
