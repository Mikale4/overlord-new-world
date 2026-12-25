// A shot looks like a shot: whatever is fired or thrown from the hand is played as one (battleview shotAct), never as a
// swing at arm's length; what is struck up close is not (owner: "It looks like she's swinging the pistol").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import { ITEMS } from '../js/data/items.js';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';

const grid = (w = 16, h = 9) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const played = (weapon, dist, abil = 'attack') => {
  const c = CH.newCharacter({ name: 'Mihe', race: 'automaton', sex: 'f', cls: 'jb_ranger' });
  c.equip.main = weapon; c.equip.off = null; CH.restore(c);
  const u = unitFromChar(c, 'ally', { controlled: false }), f = unitFromMonster('ogre', 'enemy', { lvl: 30 });
  const b = new Battle({ grid: grid(), seed: 3, allies: [u], enemies: [f], inv: [] });
  Object.assign(u, { x: 2, z: 4, sp: 99, mp: 99 }); Object.assign(f, { x: 2 + dist, z: 4 }); b.cur = u;
  if (!u.abilities.includes(abil)) u.abilities.push(abil);
  b.events.length = 0;
  assert.ok(b.act(u, abil, f.x, f.z), `${weapon} ${abil} at ${dist}`);
  return b.events.find((e) => e.type === 'act' && e.uid === u.uid).anim;
};
const has = (re) => Object.keys(ITEMS).find((k) => re.test(k) && ITEMS[k].weapon);

test('a plain Attack with a gun or a bow is fired, near or far', () => {
  for (const w of [has(/^pistol_iron/), has(/^musket/), has(/^shortbow|^bow/)].filter(Boolean)) for (const d of [2, 4]) assert.equal(played(w, d), 'shoot', `${w} at ${d}`);
  assert.equal(played('pistol_iron', 1), 'shoot', 'a pistol beside the foe is still fired');
});
test('a blade, a shove and a staff up close are blows', () => {
  assert.equal(played(has(/^longsword_iron|^longsword/), 1), 'attack');
  assert.equal(played('pistol_iron', 1, 'shove'), 'attack');
  assert.equal(played(has(/^staff/), 1), 'attack');
  assert.equal(played(has(/^staff/), 4), 'shoot');
});
