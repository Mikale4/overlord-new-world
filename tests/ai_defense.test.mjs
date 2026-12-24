// Auto weighs a buff, a ward, a guard, a taunt or a hold on a foe by what the foes will really do, not by every foe's
// blow on one friend at once, and not by what a foe would do to a practice dummy (rpg/battleai.js aimOf, harmOn,
// foeOutput, statusValue). Against level-74 Fog Knights and level-78 Grave Liches, whose armour leaves a swordsman's
// blows at a seventh of their weight, the party on Auto braced, hid and sang turn after turn and hardly fought.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import * as CH from '../js/rpg/character.js';
import { ABILITIES } from '../js/data/abilities.js';
import { STORY_RECRUITS } from '../js/data/story_recruits.js';

const flatGrid = (w = 15, h = 13) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
function recruit(id, lv, rollSeed = 1) {
  const R = STORY_RECRUITS[id];
  const c = CH.newCharacter({ id, rollSeed, fixedKit:true, name: R.name, race: R.race, sex: R.sex, look: { sex: R.sex } });
  for (const [cls, n] of R.classes) for (let i = 0; i < n; i++) { if (!Object.keys(c.classes).length) CH.addClassLevel(c, cls, true); else { c.pendingLevels++; CH.addClassLevel(c, cls); } }
  Object.assign(c.equip, R.equip || {});
  for (const a of R.learned || []) if (!c.learned.includes(a)) c.learned.push(a);
  const k = Object.keys(c.classes);
  while (CH.totalLevel(c) < lv) { const cls = k[CH.totalLevel(c) % k.length]; c.pendingLevels++; CH.addClassLevel(c, cls); }
  CH.restore(c);
  return c;
}
// a ghost cleric and knight, as a player's might be: negative energy cannot hurt it
function ghost() {
  const c = CH.newCharacter({ id: 'mihe', rollSeed: 4127, name: 'Mihe', race: 'ghost', cls: 'cleric', isPlayer: true, attrs: { str: 10, dex: 12, con: 14, int: 12, wis: 17, cha: 9 } });
  c.classes = { ghost: 3, cleric: 14, priest: 10, mage: 15, fighter: 5, knight: 3, paladin: 4 };
  Object.assign(c.equip, { main: 'staff_sage', body: 'saint_vestments', head: 'sage_diadem', cloak: 'feather_cloak', acc1: 'champion_belt', acc2: 'dragonheart_ring' });
  CH.restore(c);
  return c;
}
function field(foes, o = {}) {
  const allies = [unitFromChar(recruit('brain', 69, o.seed), 'ally', { controlled: false }), unitFromChar(recruit('clementine', 67), 'ally', { controlled: false }), unitFromChar(ghost(), 'ally', { controlled: false, uid: 'player' })];
  const enemies = foes.map(([id, l]) => unitFromMonster(id, 'enemy', { lvl: l }));
  const b = new Battle({ grid: flatGrid(), seed: 5, allies, enemies, inv: [] });
  const ap = o.ap || [[6, 4], [8, 4], [7, 3]], ep = o.ep || [[5, 8], [9, 8], [7, 7], [6, 9]];
  allies.forEach((u, i) => { u.x = ap[i][0]; u.z = ap[i][1]; });
  enemies.forEach((u, i) => { u.x = ep[i][0]; u.z = ep[i][1]; });
  const [brain, clem, mihe] = allies;
  return { b, brain, clem, mihe, enemies };
}
const WORLD_SAVIOR = [['grave_lich', 78], ['grave_lich', 78], ['fog_knight', 74]];
// the best each of u's choices is worth this turn, from any cell it can reach, at any target
function worths(b, u) {
  b.cur = u;
  const C = b.aiContext(u), reach = [...b.reachable(u).values()], start = reach.find((n) => n.x === u.x && n.z === u.z), out = {};
  for (const id of new Set(['attack', ...u.abilities])) {
    if (b.canUse(u, id)) continue;
    for (const n of reach) for (const [tx, tz] of b.targetCells(u, id, n.x, n.z)) out[id] = Math.max(out[id] ?? -1e9, b.planValue(u, id, ABILITIES[id], n, tx, tz, C, start));
  }
  return { out, C };
}

test('a foe strikes one of the party a turn: its chances over everyone it could reach come to one', () => {
  const { b, brain, clem, mihe, enemies } = field(WORLD_SAVIOR);
  b.cur = brain;
  const C = b.aiContext(brain);
  const fog = enemies.find((f) => f.name === 'Fog Knight'), lich = enemies.find((f) => f.name === 'Grave Lich');
  const share = (f) => [...b.aimOf(f, C).values()].reduce((s, p) => s + p, 0);
  assert.ok(Math.abs(share(fog) - 1) < 0.01, `the Fog Knight's chances add to ${share(fog)}`);
  // a lich's negative energy cannot hurt the ghost, so it never goes for her
  assert.equal(b.aimOf(lich, C).get(mihe) || 0, 0);
  assert.ok((b.aimOf(lich, C).get(brain) || 0) > 0 && (b.aimOf(lich, C).get(clem) || 0) > 0);
  // what Brain can expect is a share of what they could all do to him at once, not all of it
  assert.ok(b.incoming(brain, C) < b.threatTo(brain) * 0.75, `incoming ${b.incoming(brain, C).toFixed(0)} against every blow at once ${b.threatTo(brain).toFixed(0)}`);
});

test('+30 evasion is weighed by how much it turns, which is little against blows that land 98 times in 100', () => {
  const { b, brain } = field(WORLD_SAVIOR);
  b.cur = brain;
  const C = b.aiContext(brain), fog = b.units.find((f) => f.name === 'Fog Knight');
  assert.ok(fog.s.acc - brain.s.eva - 30 > 85, 'the knight still lands nearly every blow through it');
  const eva = b.statusValue(brain, brain, 'eva_up', 1, 1, 30, C, ABILITIES.evasion);
  assert.ok(eva < b.incoming(brain, C) * 0.15, `Evasion worth ${eva.toFixed(1)} of ${b.incoming(brain, C).toFixed(0)} coming`);
  // against foes it outdodges, the same art is worth a great deal more of what is coming
  const low = field([['bandit', 20], ['bandit', 20], ['bandit', 20]]);
  low.b.cur = low.brain;
  const C2 = low.b.aiContext(low.brain);
  const eva2 = low.b.statusValue(low.brain, low.brain, 'eva_up', 1, 1, 30, C2, ABILITIES.evasion);
  assert.ok(eva2 / Math.max(1e-9, low.b.incoming(low.brain, C2)) > (eva / b.incoming(brain, C)) * 2);
});

// (Fortress, halving every blow until his next turn, can still be worth a turn when the liches have nobody else to cast
// at: that is what it is for.)
test('Brain does not dodge, guard or taunt the Fog Knight and liches: Evasion, Mind\'s Eye, Guard and Taunt are worth less than his best blow', () => {
  const { b, brain } = field(WORLD_SAVIOR);
  const { out } = worths(b, brain);
  const blow = Math.max(...Object.entries(out).filter(([id]) => id === 'attack' || ABILITIES[id]?.power).map(([, v]) => v));
  for (const id of ['evasion', 'greater_evasion', 'guard', 'taunt', 'minds_eye']) if (out[id] != null) assert.ok(out[id] < blow, `${id} ${out[id].toFixed(0)} against his best blow ${blow.toFixed(0)}`);
});

test('a ghost standing over a living friend draws the liches\' negative energy off for nothing; a swordswoman doing it saves nothing', () => {
  const { b, brain, clem, mihe } = field(WORLD_SAVIOR);
  b.cur = mihe;
  const C = b.aiContext(mihe);
  const byGhost = b.statusValue(mihe, brain, 'guarded', 1, 1, undefined, C, ABILITIES.guard);
  assert.ok(byGhost > 10, `the ghost's Guard on Brain is worth ${byGhost.toFixed(1)}`);
  b.cur = clem;
  const C2 = b.aiContext(clem);
  const byClem = b.statusValue(clem, brain, 'guarded', 1, 1, undefined, C2, ABILITIES.guard);
  assert.ok(byClem < byGhost * 0.5, `Clementine's Guard on Brain is worth ${byClem.toFixed(1)}`);
});

test('a hold on a foe (stun, root, a taunt) is weighed by what it does to this party, not to a practice dummy', () => {
  const { b, brain, enemies } = field(WORLD_SAVIOR);
  b.cur = brain;
  const C = b.aiContext(brain), lich = enemies.find((f) => f.name === 'Grave Lich');
  assert.ok(b.foeOutput(lich, C) < b.dps(lich) * 0.6, `the lich does ${b.foeOutput(lich, C).toFixed(0)} to the party, ${b.dps(lich).toFixed(0)} to a dummy`);
  // taunting a lich that hits him as hard as it hits Clementine gains Brain little
  const taunt = b.statusValue(brain, lich, 'taunt', 1, 2, undefined, C, ABILITIES.taunt);
  assert.ok(taunt < b.foeOutput(lich, C) * 0.5, `Taunt on the lich worth ${taunt.toFixed(1)}`);
});

test('on Auto against the Fog Knight and the liches, Brain spends most of his turns striking', () => {
  // (in the class tree what he knows is chosen, so six of him; blinding or cowing a foe is fighting it too, a ward or a guard is not)
  let all = 0, struck = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const { b, brain } = field(WORLD_SAVIOR, { seed });
    const act = b.act.bind(b);
    let turns = 0, blows = 0;
    b.act = (u, id, tx, tz, o) => { if (u === brain) { turns++; if (id === 'attack' || !b.guardLike(ABILITIES[id])) blows++; } return act(u, id, tx, tz, o); };
    for (let g = 0; g < 200 && b.state === 'active' && turns < 12; g++) { const u = b.next(); if (!u) break; b.runAI(u); b.events.length = 0; }
    assert.ok(turns >= 3, `he acted ${turns} times`);
    all += turns; struck += blows;
  }
  assert.ok(struck / all >= 0.5, `${struck} of his ${all} actions were blows`);
});
