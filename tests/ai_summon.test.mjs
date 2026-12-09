// Auto does not raise things the foes fell at a blow, and does raise its fallen friends when they will stand
// (rpg/battleai.js summonWorth, actionValue). A summon is weighed by what it does to the foes actually in the fight
// for as long as it lasts against them; Raise Dead by what the one raised does, and much less if one foe's blow would
// fell them again at once; Animate Dead never makes a zombie of a fallen friend.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import * as CH from '../js/rpg/character.js';
import { ABILITIES } from '../js/data/abilities.js';
import { startingKit } from '../js/data/kits.js';

const flatGrid = (w = 15, h = 13) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
// a level-64 ghost necromancer, cleric, priest and druid, as a player's caster might be
function caster() {
  const c = CH.newCharacter({ id: 'mihe', name: 'Mihe', race: 'ghost', cls: 'mage', isPlayer: true, attrs: { str: 8, dex: 14, con: 12, int: 18, wis: 14, cha: 10 } });
  c.classes = { ghost: 5, wraith: 5, mage: 15, necromancer: 15, cleric: 12, druid: 2, priest: 10 };
  c.attrs.int = 34; c.attrs.wis = 22;
  CH.restore(c);
  return c;
}
const fighter = (id) => { const c = CH.newCharacter({ id, name: id, race: 'human', cls: 'fighter', equip: startingKit('human', 'fighter').equip, attrs: { str: 18, dex: 14, con: 14, int: 10, wis: 10, cha: 10 } }); c.classes = { fighter: 15, warrior: 15, monk: 15, samurai: 15 }; CH.restore(c); return c; };
function fight(foes) {
  const b = new Battle({ grid: flatGrid(), seed: 5, allies: [unitFromChar(caster(), 'ally', { controlled: false }), unitFromChar(fighter('brain'), 'ally', { controlled: false }), unitFromChar(fighter('clem'), 'ally', { controlled: false })], enemies: foes.map(([id, lvl]) => unitFromMonster(id, 'enemy', { lvl })), inv: [] });
  const me = b.units.find((u) => u.name === 'Mihe');
  b.cur = me;
  return { b, me };
}
// the best each of her choices is worth this turn, from any cell she can reach, at any target
function worths(b, me) {
  const C = b.aiContext(me), reach = [...b.reachable(me).values()], start = reach.find((n) => n.x === me.x && n.z === me.z), out = {};
  for (const id of new Set(['attack', ...me.abilities])) {
    if (b.canUse(me, id)) continue;
    for (const n of reach) for (const [tx, tz] of b.targetCells(me, id, n.x, n.z)) out[id] = Math.max(out[id] ?? -1e9, b.planValue(me, id, ABILITIES[id], n, tx, tz, C, start));
  }
  return { out, C };
}
const LICHES = [['grave_lich', 78], ['grave_lich', 78], ['fog_knight', 74], ['fog_knight', 74]];

test('a skeleton the level-78 foes fell at a blow is worth less than a spell, and is not what Auto casts', () => {
  const { b, me } = fight(LICHES);
  const z = b.summonPreview(me, ABILITIES.summon_skeleton)[0];
  const hardest = Math.max(...b.units.filter((u) => u.side === 'enemy').map((f) => b.expectedHit(f, z)));
  assert.ok(hardest >= z.maxHp, `a Fog Knight fells it at a blow (${hardest.toFixed(0)} against ${z.maxHp} HP)`);
  const { out, C } = worths(b, me);
  assert.ok(out.summon_skeleton < out.fireball, `Summon Undead (2nd Tier) ${out.summon_skeleton?.toFixed(0)} under Fireball ${out.fireball?.toFixed(0)}`);
  const plan = b.bestPlan(me, C);
  assert.notEqual(plan.id, 'summon_skeleton');
  assert.ok(!ABILITIES[plan.id].summon, 'nor any summon: ' + plan.id);
});

test('against foes it can stand up to, the same skeleton is still worth raising', () => {
  const weak = fight([['goblin', 6], ['goblin', 6], ['goblin_archer', 6]]), strong = fight(LICHES);
  const vs = (F) => F.b.summonWorth(F.me, ABILITIES.summon_skeleton, F.b.aiContext(F.me));
  assert.ok(vs(weak) > vs(strong) * 2, `goblins ${vs(weak).toFixed(0)}, liches ${vs(strong).toFixed(0)}`);
});

test('Animate Dead never makes a zombie of a fallen friend; a foe\'s body it will', () => {
  const { b, me } = fight(LICHES);
  const brain = b.units.find((u) => u.name === 'brain'), lich = b.units.find((u) => u.side === 'enemy');
  brain.x = me.x + 2; brain.z = me.z; b.kill(brain, null);
  lich.x = me.x; lich.z = me.z + 2; b.kill(lich, null);
  const C = b.aiContext(me), here = { x: me.x, z: me.z, cost: 0 };
  assert.equal(b.actionValue(me, 'animate_dead', ABILITIES.animate_dead, here, brain.x, brain.z, C), 0, 'not Brain');
  assert.ok(b.actionValue(me, 'animate_dead', ABILITIES.animate_dead, here, lich.x, lich.z, C) > 0, 'the lich, yes');
});

test('Auto raises a fallen friend who will stand the foes\' hardest blow, not one it would fell at once', () => {
  for (const [hp, raise] of [[3000, true], [500, false]]) {
    const { b, me } = fight(LICHES);
    const v = b.units.find((u) => u.name === 'brain');
    v.maxHp = hp;
    v.x = me.x + 2; v.z = me.z; b.kill(v, null);
    const back = b.reviveHp(v, ABILITIES.raise_dead), hardest = Math.max(...b.units.filter((u) => u.side === 'enemy' && u.alive).map((f) => b.expectedHit(f, v)));
    assert.equal(back > hardest, raise, `${back} HP back against a ${hardest.toFixed(0)} blow`);
    const plan = b.bestPlan(me, b.aiContext(me));
    if (raise) assert.equal(plan.id, 'raise_dead', 'raised: ' + plan.id);
    else assert.notEqual(plan.id, 'raise_dead', 'not raised only to fall again');
  }
});
