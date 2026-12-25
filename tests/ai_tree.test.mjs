// Auto in the class tree: each of the sixteen jobs, at level 40 against three trolls of its own level, fights. Wards,
// guards and buffs come between its blows and heals, never most of the fight, and never turn after turn of them.
import test from 'node:test';
import assert from 'node:assert/strict';
const CH = await import('../js/rpg/character.js');
const T = await import('../js/rpg/tree.js');
const { TREE_CLASSES } = await import('../js/data/tree.js');
const { startingKit } = await import('../js/data/kits.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
import { OVERHAUL } from './when.mjs';

const grid = (w = 15, h = 13) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const ids = Object.keys(TREE_CLASSES), at = (k) => TREE_CLASSES[k].tree;
function built(root, lvl, seed) {
  const c = CH.newCharacter({ name: root, race: 'human', sex: seed % 2 ? 'm' : 'f', cls: 'rb_human', rollSeed: seed });
  const advs = ids.filter((k) => at(k).up === root), a = advs[seed % advs.length];
  const line = [root, a, ids.find((k) => at(k).up === a), 'rb_human', ...ids.filter((k) => at(k).side === 'race' && at(k).up === 'rb_human').slice(0, 1), ...advs.filter((x) => x !== a)];
  for (const k of line) T.teach(c, k);
  for (const k of line) for (let i = 0; i < 15 && CH.totalLevel(c) < lvl; i++) CH.addClassLevel(c, k, true);
  Object.assign(c.equip, startingKit('human', root).equip);
  CH.restore(c);
  return c;
}
test('each of the sixteen jobs fights on Auto: wards and guards are the smaller part of it', { skip: !OVERHAUL }, () => {
  const jobs = ids.filter((k) => at(k).side === 'job' && at(k).step === 'base');
  assert.equal(jobs.length, 16);
  for (const root of jobs) {
    let n = 0, wards = 0, worst = 0;
    for (const seed of [1, 2]) {
      const U = unitFromChar(built(root, 40, seed), 'ally', { controlled: false }), M = unitFromChar(built('jb_warrior', 40, seed + 9), 'ally', { controlled: false });
      const b = new Battle({ grid: grid(), seed, allies: [U, M], enemies: [0, 1, 2].map(() => unitFromMonster('troll', 'enemy', { lvl: 40 })), inv: [] });
      U.maxHp *= 3; U.hp = U.maxHp;
      let run = 0;
      for (let g = 0, turns = 0; b.state === 'active' && g < 200 && turns < 12; g++) {
        const u = b.next(); if (!u) break;
        b.events.length = 0; b.runAI(u);
        if (u !== U) continue;
        turns++;
        for (const e of b.events) if (e.type === 'act' && !e.react && e.uid === U.uid) { n++; if (e.ability !== 'attack' && b.guardLike(ABILITIES[e.ability])) { wards++; worst = Math.max(worst, ++run); } else run = 0; }
      }
    }
    assert.ok(n >= 8, `${root} acted ${n} times`);
    assert.ok(wards / n < 0.5, `${root}: ${wards} of ${n} were wards`);
    assert.ok(worst <= 3, `${root}: ${worst} wards in a row`);
  }
});
// A fighter cut down to a sliver gets clear and mends; then comes back into it, not off at the edge steeling themselves
// while their friend dies (an assassin stood ten cells away for a dozen turns more, back at full health).
test('Auto: one who fled badly hurt comes back into the fight once mended', { skip: !OVERHAUL }, () => {
  let fled = 0;
  for (const seed of [1, 5, 31, 37]) { // (in the last three he gets away and mends; in most fights he falls or never has to)
    const U = unitFromChar(built('jb_thief', 70, seed), 'ally', { controlled: false }), M = unitFromChar(built('jb_warrior', 70, seed + 9), 'ally', { controlled: false });
    const b = new Battle({ grid: grid(), seed, allies: [U, M], enemies: [0, 1, 2].map(() => unitFromMonster('troll', 'enemy', { lvl: 70 })), inv: [] });
    let low = false, out = 0, worst = 0;
    for (let g = 0; b.state === 'active' && g < 160; g++) {
      const u = b.next(); if (!u) break;
      const f = U.hp / U.maxHp;
      b.events.length = 0; b.runAI(u);
      if (u !== U) continue;
      if (f < 0.3) low = true;
      const blow = b.events.some((e) => e.type === 'act' && !e.react && e.uid === U.uid && !b.guardLike(ABILITIES[e.ability]) && ABILITIES[e.ability]?.kind !== 'heal');
      if (low && f >= 0.5) { fled++; out = blow ? 0 : out + 1; worst = Math.max(worst, out); }
    }
    assert.ok(worst <= 4, `seed ${seed}: ${worst} turns in a row out of it at half health or more`);
  }
  assert.ok(fled > 0, 'one of them fled and mended');
});
