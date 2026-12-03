// Catching enemies unaware (walking into a group that has not noticed you, or choosing Attack): your side gets
// the first round before any of them moves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';

const grid = (w = 11, h = 9) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const setup = (surprise) => {
  const me = unitFromChar(CH.newCharacter({ name: 'Mihe', race: 'goblin', cls: 'thief' }), 'ally');
  const pal = unitFromChar(CH.newCharacter({ name: 'Pal', race: 'human', cls: 'cleric', attrs: { dex: 6 } }), 'ally');
  // wolves are fast: without surprise they would move before the slow cleric
  const foes = [unitFromMonster('wolf', 'enemy', { lvl: 3 }), unitFromMonster('wolf', 'enemy', { lvl: 3 })];
  return new Battle({ grid: grid(), seed: 3, allies: [me, pal], enemies: foes, inv: [], surprise });
};

const order = (b, n) => { const o = []; for (let i = 0; i < n; i++) { const u = b.next(); o.push(u.name); u.moved = u.acted = true; b.endTurn(u, true); } return o; };

test('caught unaware: every ally acts before any enemy, for one round', () => {
  const b = setup('ally');
  const o = order(b, 6);
  assert.deepEqual(o.slice(0, 2), ['Mihe', 'Pal'], o.join(', '));
  assert.equal(b.events.filter((e) => e.type === 'callout' && e.label === 'Surprise!').length, 2, 'the battle says so');
  // after the free round it is the ordinary race of speed again: the wolves come before the slow cleric's second turn
  assert.ok(o.indexOf('Grey Wolf') < o.lastIndexOf('Pal'), o.join(', '));
});

test('without surprise the fast wolves get in before the slow cleric', () => {
  const o = order(setup(null), 4);
  assert.ok(o.indexOf('Grey Wolf') < o.indexOf('Pal'), o.join(', '));
});
