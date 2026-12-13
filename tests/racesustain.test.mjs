// Vampires and werewolves both drink and both mend: the vampire drains 10% of its weapon damage and regenerates 1% a
// turn; the werewolf regenerates 2% a turn and drains 5%. Drain is on the race, so it works through any weapon hit,
// a werewolf gunner's shots included, and never on the undead or constructs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { startingKit } from '../js/data/kits.js';

const grid = (w = 11, h = 9) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const hero = (race, cls, lvl = 1) => {
  const c = CH.newCharacter({ fixedKit: true, name: race, race, cls, isPlayer: true, equip: startingKit(race, cls).equip, attrs: { str: 12, dex: 16, con: 12, int: 8, wis: 10, cha: 8 } });
  for (let i = 1; i < lvl; i++) { CH.gainXP(c, CH.xpToNext(CH.totalLevel(c))); CH.addClassLevel(c, cls); }
  c.pendingLevels = 0; CH.restore(c);
  return c;
};

test('both races have both: vampire drain 10% and regeneration 1%, werewolf regeneration 2% and drain 5%', () => {
  // a vampire ranger: a Warrior-family class would add Blood Fury's 5%
  const v = CH.derived(hero('vampire', 'ranger')), w = CH.derived(hero('werewolf', 'gunner'));
  assert.equal(v.drain, 0.1); assert.equal(v.regen, 0.01);
  assert.equal(w.drain, 0.05); assert.equal(w.regen, 0.02);
});

// a gun shot at a foe three squares off; returns [damage dealt, HP the shooter got back]
function shoot(mid) {
  for (let seed = 1; seed < 60; seed++) {
    const u = unitFromChar(hero('werewolf', 'gunner', 12), 'ally'), t = unitFromMonster(mid, 'enemy', { lvl: 20 });
    const b = new Battle({ grid: grid(), seed, allies: [u], enemies: [t], inv: [] });
    u.statuses = []; t.statuses = [];
    u.x = 2; u.z = 4; t.x = 5; t.z = 4; u.fx = 1; u.fz = 0; t.fx = -1; t.fz = 0;
    assert.ok(u.s.ranged, 'the gunner holds a gun');
    u.hp = 1; b.cur = u;
    const before = t.hp;
    b.act(u, 'attack', t.x, t.z);
    if (t.hp < before) return [before - t.hp, u.hp - 1];
  }
  assert.fail('never hit');
}

test('a werewolf gunner\'s shots heal 5% of their damage, but not from the undead', () => {
  const [dealt, got] = shoot('bandit');
  assert.ok(got > 0, `healed ${got} from a ${dealt}-damage shot`);
  assert.ok(Math.abs(got - Math.round(dealt * 0.05)) <= 1, `healed ${got} from ${dealt}`);
  const [, fromBones] = shoot('skeleton_warrior');
  assert.equal(fromBones, 0, 'nothing to drink from bones');
});

test('a vampire regenerates 1% of max HP at the start of its turn', () => {
  const u = unitFromChar(hero('vampire', 'ranger'), 'ally'), g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  const b = new Battle({ grid: grid(), seed: 1, allies: [u], enemies: [g], inv: [] });
  u.statuses = []; u.hp = Math.floor(u.maxHp / 2);
  const before = u.hp;
  b.startTurn(u);
  assert.equal(u.hp - before, Math.max(1, Math.round(u.maxHp * 0.01)));
});
