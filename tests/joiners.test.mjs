// A fight is loud: kin within earshot come to it, arriving at the edge of the field some turns in; the danger
// rating counts them; everyone else keeps clear.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import { Battle, unitFromChar, unitFromMonster, countNames } from '../js/rpg/combat.js';
import { paperFight } from '../js/rpg/threat.js';
import { familyOf, kin } from '../js/game/entities.js';

const grid = (w = 13, h = 11) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const hero = () => unitFromChar(CH.newCharacter({ name: 'Mihe', race: 'human', cls: 'fighter' }), 'ally');
const late = (mid, lvl, at, hint) => Object.assign(unitFromMonster(mid, 'enemy', { lvl }), { at, hint });
const pass = (b, u) => { u.moved = u.acted = true; b.endTurn(u, true); };

test('those on their way step onto the field at the edge nearest where they come from, when the clock reaches them', () => {
  const b = new Battle({ grid: grid(), seed: 2, allies: [hero()], enemies: [unitFromMonster('wolf', 'enemy', { lvl: 2 })], coming: [late('dire_wolf', 3, 30, { x: 20, z: 5 })] });
  assert.ok(!b.units.some((u) => u.mid === 'dire_wolf'), 'not on the field at the start');
  assert.ok(b.events.some((e) => e.type === 'text' && /More are on their way: a Dire Wolf/.test(e.text)), 'the log warns of them');
  let arrived = null;
  for (let i = 0; i < 40 && !arrived; i++) { const u = b.next(); arrived = b.units.find((v) => v.mid === 'dire_wolf'); pass(b, u); }
  assert.ok(arrived, 'it arrives');
  assert.ok(b.clock >= 30, `not before its time (clock ${b.clock})`);
  assert.equal(arrived.x, 12, 'on the east edge, the side it came from');
  assert.ok(b.events.some((e) => e.type === 'arrive' && e.uid === arrived.uid), 'the view is told');
  assert.ok(!b.has(arrived, 'offguard'), 'not caught off guard');
});

test('clearing the field before they arrive does not win the fight: they come at once', () => {
  const b = new Battle({ grid: grid(), seed: 2, allies: [hero()], enemies: [unitFromMonster('wolf', 'enemy', { lvl: 1 })], coming: [late('wolf', 1, 500, { x: -5, z: 5 })] });
  const w = b.units.find((u) => u.side === 'enemy');
  w.hp = 0; w.alive = false;
  b.checkEnd();
  assert.equal(b.state, 'active');
  const w2 = b.units.find((u) => u.side === 'enemy' && u.alive);
  assert.ok(w2 && w2.x === 0, 'the second wolf is on the west edge');
  w2.hp = 0; w2.alive = false;
  b.checkEnd();
  assert.equal(b.state, 'victory');
});

test('the danger rating counts those who would join: late ones weigh less than ones already there', () => {
  const me = () => [hero()];
  const base = paperFight(me(), [unitFromMonster('wolf', 'enemy', { lvl: 2 }), unitFromMonster('wolf', 'enemy', { lvl: 2 })]);
  const withLate = paperFight(me(), [unitFromMonster('wolf', 'enemy', { lvl: 2 }), unitFromMonster('wolf', 'enemy', { lvl: 2 }), late('dire_wolf', 3, 25)]);
  const allThere = paperFight(me(), [unitFromMonster('wolf', 'enemy', { lvl: 2 }), unitFromMonster('wolf', 'enemy', { lvl: 2 }), unitFromMonster('dire_wolf', 'enemy', { lvl: 3 })]);
  assert.ok(withLate.edge < base.edge, `a joiner makes it worse (${withLate.edge.toFixed(2)} < ${base.edge.toFixed(2)})`);
  assert.ok(withLate.edge >= allThere.edge, `but less than if it were there from the start (${withLate.edge.toFixed(2)} >= ${allThere.edge.toFixed(2)})`);
  // the fight goes on against one who arrives after the rest have fallen
  const lone = paperFight(me(), [unitFromMonster('wolf', 'enemy', { lvl: 1 }), late('ogre', 6, 40)]);
  const solo = paperFight(me(), [unitFromMonster('wolf', 'enemy', { lvl: 1 })]);
  assert.ok(lone.edge < solo.edge - 0.5 && lone.mainName === 'the Ogre', `the late ogre is still fought (${lone.edge.toFixed(2)} vs ${solo.edge.toFixed(2)})`);
});

test('kin: wolves with dire wolves, goblins with their ogres, any undead with any undead; not wolves with goblins', () => {
  assert.ok(kin([['wolf', 2]], [['dire_wolf', 3]]));
  assert.ok(kin([['goblin', 2], ['goblin_archer', 2]], [['ogre', 6]]));
  assert.ok(kin([['skeleton', 2]], [['ghoul', 4], ['wraith', 6]]));
  assert.ok(kin([['bandit', 2]], [['mercenary', 4]]));
  assert.ok(!kin([['wolf', 2]], [['goblin', 2]]));
  assert.ok(!kin([['boar', 2]], [['wolf', 2]]), 'beasts only with their own kind');
  assert.equal(familyOf('troll'), 'troll');
});

test('names counted for the log', () => {
  assert.equal(countNames(['Grey Wolf', 'Grey Wolf', 'Ogre', 'Lizardman', 'Lizardman', 'Mercenary']), '2 Grey Wolves, an Ogre, 2 Lizardmen and a Mercenary');
});
