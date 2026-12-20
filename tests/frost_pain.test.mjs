// Frost Pain (data/canon_gear.js), Zaryusu Shasha's ice sword: every blow it lands adds cold and can slow, and whoever
// holds it can use Icy Burst (three times a battle), a burst of cold around them that freezes foes for a turn (and can
// slow them), and spares friends.
// Zaryusu himself, fought as a monster (a house team on the Ranked Ladder, the lake duel), has it in his hand too
// (data/monsters.js wields).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { ITEMS } from '../js/data/items.js';
import { zaryusuUnit } from '../js/game/lakeduel.js';

const grid = (w = 11, h = 9) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
function holder() {
  const c = CH.newCharacter({ fixedKit: true, name: 'Z', race: 'human', cls: 'warrior', isPlayer: true });
  for (let i = 1; i < 14; i++) { c.pendingLevels = 1; CH.addClassLevel(c, 'warrior'); }
  for (const k of Object.keys(c.equip)) c.equip[k] = null;
  c.equip.main = 'frost_pain';
  return c;
}
function field(u) {
  const g1 = unitFromMonster('goblin', 'enemy', { lvl: 1, uid: 'g1' }), g2 = unitFromMonster('goblin', 'enemy', { lvl: 1, uid: 'g2' });
  const m = unitFromChar(CH.newCharacter({ fixedKit: true, name: 'Ally', race: 'human', cls: 'warrior' }), 'ally');
  const b = new Battle({ grid: grid(), seed: 3, allies: [u, m], enemies: [g1, g2], inv: [] });
  u.x = 4; u.z = 4; g1.x = 5; g1.z = 4; g2.x = 4; g2.z = 5; m.x = 3; m.z = 4;
  for (const v of [u, g1, g2, m]) { v.hp = v.maxHp = 99999; v.s.counter = 0; v.s.acc = 999; v.s.eva = -999; }
  b.landOdds = () => 1; // every rider lands, so the test sees each one
  const go = (a, id, t) => { b.cur = a; a.acted = a.moved = false; b.events.length = 0; b.act(a, id, t.x, t.z, {}); return b.events.slice(); };
  return { b, g1, g2, m, go };
}

test('Frost Pain in the hand: cold on every blow, a chance to slow, and Icy Burst', () => {
  const u = unitFromChar(holder(), 'ally');
  assert.deepEqual(u.s.extra, ITEMS.frost_pain.extra);
  assert.ok(u.s.onHit && u.s.onHit[0] === 'slow');
  assert.ok(u.abilities.includes('icy_burst'));
  const { g1, go } = field(u);
  const ev = go(u, 'attack', g1).filter((e) => e.type === 'damage' && e.uid === 'g1');
  assert.ok(ev.some((e) => e.dtype === 'cold'), 'a plain blow adds cold');
  assert.ok(g1.statuses.some((s) => s.id === 'slow'), 'and slows');
});

test('Icy Burst hits the foes around the holder with cold and freezes them, spares friends, three times a battle', () => {
  const u = unitFromChar(holder(), 'ally');
  const { b, g1, g2, m, go } = field(u);
  const hp0 = { g1: g1.hp, g2: g2.hp, m: m.hp, u: u.hp };
  go(u, 'icy_burst', u);
  assert.ok(g1.hp < hp0.g1 && g2.hp < hp0.g2, 'both foes beside the holder are hit');
  assert.equal(m.hp, hp0.m, 'the friend beside them is not');
  assert.equal(u.hp, hp0.u, 'nor the holder');
  assert.ok(g2.statuses.some((s) => s.id === 'slow'));
  assert.ok([g1, g2].every((g) => g.statuses.some((s) => s.id === 'frozen' && s.turns === 1)), 'each foe it hits is frozen for a turn');
  assert.ok(!m.statuses.some((s) => s.id === 'frozen'), 'not the friend');
  for (let i = 0; i < 2; i++) { u.sp = 99; u.acted = false; assert.equal(b.canUse(u, 'icy_burst'), null); go(u, 'icy_burst', u); }
  u.sp = 99; u.acted = false;
  assert.match(String(b.canUse(u, 'icy_burst')), /used/i, 'a fourth time is refused');
});

test('Zaryusu as a monster (the house team, the lake duel) has Frost Pain\'s cold and slow on his own blows', () => {
  for (const z of [unitFromMonster('zaryusu', 'enemy'), zaryusuUnit('ally')]) {
    assert.deepEqual(z.s.extra, ITEMS.frost_pain.extra);
    assert.deepEqual(z.s.onHit, ITEMS.frost_pain.onHit);
    assert.ok(z.abilities.includes('icy_burst'));
  }
  const z = unitFromMonster('zaryusu', 'ally', { uid: 'z' });
  const { g1, go } = field(z);
  const ev = go(z, 'attack', g1).filter((e) => e.type === 'damage' && e.uid === 'g1');
  assert.ok(ev.some((e) => e.dtype === 'cold'));
  assert.ok(g1.statuses.some((s) => s.id === 'slow'));
});
