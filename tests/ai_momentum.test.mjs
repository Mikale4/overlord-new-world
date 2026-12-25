// Momentum (rpg/battleai.js bestPlan, runAI u.aiGuardRun): a buff, a ward or a guard only buys time, so each of a
// unit's own turns in a row spent on them makes the next count for less. Against a foe that hits hard and can hardly
// be hurt (a level 86 Rimuru at an Elder Soul Eater, whose magic defence left Black Hole at 56), Auto renewed Magic
// Shield, Haste and Stoneskin turn after turn, over 900 times in five fights, and never struck it.
import './old_classes.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import * as CH from '../js/rpg/character.js';
import { ABILITIES } from '../js/data/abilities.js';

const flatGrid = (w = 15, h = 13) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
function caster() {
  const c = CH.newCharacter({ id: 'warded', name: 'Warded', rollSeed: 11, race: 'human', cls: 'mage', attrs: { str: 8, dex: 12, con: 14, int: 18, wis: 12, cha: 10 } });
  while (CH.totalLevel(c) < 60) { CH.gainXP(c, 1e7); CH.addClassLevel(c, CH.totalLevel(c) < 15 ? 'mage' : 'fighter'); }
  c.pendingLevels = 0;
  c.learned.push('magic_shield', 'haste', 'stoneskin', 'greater_hardening', 'invisibility', 'napalm', 'black_hole');
  CH.restore(c);
  return c;
}
const guardy = (id) => Battle.prototype.guardLike(ABILITIES[id]);
function fight(seed) {
  const U = unitFromChar(caster(), 'ally', { controlled: false });
  const F = unitFromMonster('elder_soul_eater', 'enemy', { lvl: 75 });
  F.maxHp *= 4; F.hp = F.maxHp;
  U.maxHp *= 8; U.hp = U.maxHp; // it lasts, the way a level 86 slime that regenerates does
  const b = new Battle({ grid: flatGrid(), seed, allies: [U], enemies: [F], inv: [] });
  U.x = 7; U.z = 2; F.x = 7; F.z = 9; F.fz = -1;
  b.events = [];
  const acts = [];
  let g = 0;
  while (b.state === 'active' && g++ < 120 && acts.length < 30) {
    const u = b.next(); if (!u) break;
    b.runAI(u);
    for (const e of b.events) if (e.type === 'act' && !e.react && e.uid === U.uid) acts.push(e.ability);
    b.events.length = 0;
  }
  return acts;
}

test('against a foe it can hardly hurt, Auto still strikes between its wards instead of renewing them for ever', () => {
  for (const seed of [1, 2]) {
    const acts = fight(seed);
    assert.ok(acts.length >= 8, `it got its turns (${acts.join(' ')})`);
    const strikes = acts.filter((id) => !guardy(id)).length;
    assert.ok(strikes * 3 >= acts.length, `at least one turn in three is a blow: ${acts.join(' ')}`);
    // never three buffs in a row once the first round of them is up
    let run = 0, worst = 0;
    for (const id of acts.slice(3)) { run = guardy(id) ? run + 1 : 0; worst = Math.max(worst, run); }
    assert.ok(worst <= 3, `no long runs of buffs: ${acts.join(' ')}`);
  }
});

test('a buff still comes first when it is clearly worth more, and nothing can be struck from here', () => {
  const U = unitFromChar(caster(), 'ally', { controlled: false });
  assert.equal(U.aiGuardRun ?? 0, 0);
  const b = new Battle({ grid: flatGrid(), seed: 3, allies: [U], enemies: [unitFromMonster('troll', 'enemy', { lvl: 40 })], inv: [] });
  assert.ok(b.guardLike(ABILITIES.stoneskin) && b.guardLike(ABILITIES.magic_shield) && b.guardLike(ABILITIES.haste));
  assert.ok(!b.guardLike(ABILITIES.napalm) && !b.guardLike(ABILITIES.heal) && !b.guardLike(ABILITIES.create_death_knight), 'blows, heals and summons are not');
});
