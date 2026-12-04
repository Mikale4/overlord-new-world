// The story's fighters fight with what they have in the story: their spells and martial arts (data/monsters.js),
// and the abilities of the gear they carry (data/treasure.js CANON_HOLDERS) for as long as they still carry it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { newCharacter, addClassLevel, gainXP } from '../js/rpg/character.js';
import { startingKit } from '../js/data/kits.js';
import { MONSTERS } from '../js/data/monsters.js';
import { ABILITIES } from '../js/data/abilities.js';
import { ITEMS } from '../js/data/items.js';

function flatGrid(w = 15, h = 13, hgt = 20) {
  return { w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(hgt), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) };
}
const hero = (cls, lvl) => {
  const c = newCharacter({ name: cls, race: 'human', cls, equip: startingKit('human', cls).equip, attrs: { str: 16, dex: 13, con: 14, int: 13, wis: 13, cha: 10 } });
  for (let i = 1; i < lvl; i++) { gainXP(c, 1e7); addClassLevel(c, cls); }
  c.pendingLevels = 0;
  return c;
};

test('every story fighter\'s abilities exist, and Ainz has the spells the story shows him using', () => {
  for (const [id, m] of Object.entries(MONSTERS)) for (const a of m.abilities || []) assert.ok(ABILITIES[a], `${id}: ${a}`);
  for (const a of ['grasp_heart', 'negative_burst', 'hellflame_spell', 'black_hole', 'reality_slash', 'body_of_effulgent_beryl', 'explode_mine', 'perfect_warrior', 'fallen_down', 'ia_shub_niggurath'])
    assert.ok(MONSTERS.ainz.abilities.includes(a), a);
  assert.ok(MONSTERS.brain.abilities.includes('instantaneous_flash'));
});

test('Black Hole swallows a summoned creature whole, and only hurts anything else', () => {
  const c = hero('fighter', 10), me = unitFromChar(c, 'ally', { controlled: true });
  const ainz = unitFromMonster('ainz', 'enemy', { lvl: 100 });
  const angel = unitFromMonster('skeleton', 'ally', { lvl: 5 }); angel.summoner = me.uid;
  const b = new Battle({ grid: flatGrid(), seed: 3, allies: [me, angel], enemies: [ainz], inv: [] });
  me.x = 2; me.z = 2; angel.x = 4; angel.z = 4; ainz.x = 8; ainz.z = 8;
  b.cur = ainz; ainz.acted = false; ainz.mp = ainz.maxMp;
  assert.equal(b.canUse(ainz, 'black_hole'), null);
  b.act(ainz, 'black_hole', angel.x, angel.z);
  assert.ok(!angel.alive, 'gone');
  ainz.acted = false; ainz.cds = {};
  const hp = me.hp;
  b.act(ainz, 'black_hole', me.x, me.z);
  assert.ok(me.hp < hp || !me.alive, 'hurt, not swallowed outright');
});

test('a holder fights with what their gear grants, and a side that carries an item can use the abilities copying it', () => {
  const alb = unitFromMonster('albedo', 'enemy', { lvl: 100 });
  // what game.js startBattle does for the gear still carried
  for (const id of alb.carries) for (const a of ITEMS[id]?.grants || []) if (ABILITIES[a] && ABILITIES[a].kind !== 'passive' && !alb.abilities.includes(a)) alb.abilities.push(a);
  assert.ok(alb.abilities.includes('ginnungagap_rift'), 'Ginnungagap\'s rift');
  const b = new Battle({ grid: flatGrid(), seed: 4, allies: [unitFromChar(hero('fighter', 5), 'ally')], enemies: [alb], inv: [] });
  assert.ok(b.sideHolds(alb, 'ginnungagap'), 'carried counts as held');
  assert.ok(!b.sideHolds(b.units[0], 'ginnungagap'));
});

test('Ainz fights a whole battle with his kit without the AI stalling or erroring', () => {
  for (let k = 0; k < 3; k++) {
    const allies = ['fighter', 'cleric', 'mage', 'ranger'].map((cls) => unitFromChar(hero(cls, 40), 'ally', { controlled: false }));
    const ainz = unitFromMonster('ainz', 'enemy', { lvl: 100 });
    for (const id of ainz.carries) for (const a of ITEMS[id]?.grants || []) if (ABILITIES[a] && ABILITIES[a].kind !== 'passive' && !ainz.abilities.includes(a)) ainz.abilities.push(a);
    const b = new Battle({ grid: flatGrid(), seed: 70 + k, allies, enemies: [ainz], inv: [] });
    const used = new Set();
    let g = 0;
    while (b.state === 'active' && g++ < 400) {
      const u = b.next(); if (!u) break;
      b.runAI(u);
      for (const e of b.events) if (e.type === 'act' && e.uid === ainz.uid && e.ability) used.add(e.ability);
      b.events.length = 0;
    }
    assert.notEqual(b.state, 'active', 'the battle ends');
    assert.ok(used.size >= 2, `he casts more than one thing: ${[...used].join(', ')}`);
  }
});
