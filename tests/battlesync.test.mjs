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
