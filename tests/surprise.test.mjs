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

test('those caught unaware are off guard until their own first turn: every blow lands like a sneak attack', () => {
  const b = setup('ally');
  const [me] = b.units, wolf = b.units.find((u) => u.side === 'enemy');
  assert.ok(b.has(wolf, 'offguard'), 'the wolves are off guard');
  assert.ok(!b.has(me, 'offguard'), 'your side is not');
  b.unstat(me, 'hidden'); // a goblin thief starts hidden anyway: compare a blow struck face to face
  wolf.x = 5; wolf.z = 5; wolf.fx = 0; wolf.fz = -1;
  const off = b.forecast(me, wolf, 'attack', 5, 4);
  b.unstat(wolf, 'offguard');
  const on = b.forecast(me, wolf, 'attack', 5, 4);
  assert.ok(off.chance > on.chance && off.max > on.max && off.crit > on.crit, `off guard ${JSON.stringify(off)} vs on guard ${JSON.stringify(on)}`);
  assert.ok(off.notes.some((n) => /Off guard/.test(n)));
  // after their own turn starts they have their wits about them
  const b2 = setup('ally');
  for (let i = 0; i < 6; i++) { const u = b2.next(); if (u.side === 'enemy') { assert.ok(!b2.has(u, 'offguard'), 'gone when their turn comes'); break; } u.moved = u.acted = true; b2.endTurn(u, true); }
  // one who was already alert is not caught
  const foes = [unitFromMonster('wolf', 'enemy', { lvl: 3 }), unitFromMonster('wolf', 'enemy', { lvl: 3 })];
  foes[1].alert = true;
  const b3 = new Battle({ grid: grid(), seed: 3, allies: [unitFromChar(CH.newCharacter({ name: 'Mihe', race: 'goblin', cls: 'thief' }), 'ally')], enemies: foes, inv: [], surprise: 'ally' });
  assert.ok(b3.has(foes[0], 'offguard') && !b3.has(foes[1], 'offguard'));
  // and caught yourself, it is your side that is off guard
  const b4 = setup('enemy');
  assert.ok(b4.units.filter((u) => u.side === 'ally').every((u) => b4.has(u, 'offguard')));
});
