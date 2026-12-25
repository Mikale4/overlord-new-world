// A battle packed as plain data and taken up again (js/rpg/battlepack.js) goes on turn for turn as it would have: for
// the fights players share online (js/game/coopbattle.js) and the Ranked Ladder's live matches (js/game/pglive.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { sideUnits, PG_MID } from '../js/game/pground.js';
import { boutStart, boutTurn } from '../js/rpg/arena.js';
import { packBattle, unpackBattle } from '../js/rpg/battlepack.js';
import { battleHash } from '../js/game/coopbattle.js';
import { monsterAllyUnit } from '../js/rpg/monsterally.js';

const g = { S: { companions: {} }, monsterAlly: monsterAllyUnit };
const bout = (a, b, seed) => boutStart(PG_MID, sideUnits(g, { house: a, with: [], g: 0 }, 'pga', 'ally'), sideUnits(g, { house: b, with: [], g: 0 }, 'pgb', 'enemy'), { seed, noSteal: true });

test('a fight packed part way and unpacked is the same fight to its end, whatever its fighters carry', () => {
  let sets = 0;
  for (const [a, b, seed, at] of [['g05', 'g06', 7, 20], ['g10', 'g11', 8, 45], ['g19', 'g20', 9, 30]]) {
    const own = bout(a, b, seed);
    while (own.state === 'active' && own.turn < at) boutTurn(own);
    assert.equal(own.state, 'active', `${a} against ${b} is still on at turn ${at}`);
    if (own.kn instanceof Set) sets++;
    const copy = unpackBattle(JSON.parse(JSON.stringify(packBattle(own))));
    assert.equal(battleHash(copy), battleHash(own), 'the same where it was packed');
    if (own.kn) assert.deepEqual([...copy.kn], [...own.kn], 'what sets off the class passives came with it');
    for (let i = 0; i < 90 && own.state === 'active'; i++) { boutTurn(own); boutTurn(copy); assert.equal(battleHash(copy), battleHash(own), `${a} against ${b}, turn ${own.turn}`); }
    assert.equal(copy.state, own.state);
  }
  assert.ok(sets, 'at least one of them has fighters whose class passives answer to what happens');
});

test('sets, maps and endless numbers survive at any depth', () => {
  const own = bout('g05', 'g06', 7);
  own.extra = { deep: [new Set(['a', 'b']), new Map([['k', new Set([1])]])], never: Infinity };
  own.units[0].odd = { s: new Set([3]) };
  const c = unpackBattle(JSON.parse(JSON.stringify(packBattle(own))));
  assert.deepEqual([...c.extra.deep[0]], ['a', 'b']);
  assert.deepEqual([...c.extra.deep[1].get('k')], [1]);
  assert.equal(c.extra.never, Infinity);
  assert.deepEqual([...c.units[0].odd.s], [3]);
});
