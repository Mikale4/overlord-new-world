// Passives stack: two last stands save you twice, and a battle trait you get from both your class and your race's
// feature counts twice where it has a number (Block, Deflect, Fury, Zone of Control, Guard Stance, Wild Bond).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { traitN, stackChance, traitCounts } from '../js/rpg/traits.js';
import { ABILITIES } from '../js/data/abilities.js';

const grid = (w = 11, h = 9) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const ATTRS = { str: 14, dex: 14, con: 12, int: 10, wis: 14, cha: 10 };
// a character built level by level through the real rules
function build(race, order, equip = {}) {
  const c = CH.newCharacter({ fixedKit: true, name: race, race, cls: order[0], isPlayer: true, attrs: ATTRS });
  for (const id of order.slice(1)) { CH.gainXP(c, CH.xpToNext(CH.totalLevel(c))); CH.addClassLevel(c, id); }
  for (const k of Object.keys(c.equip)) c.equip[k] = null;
  Object.assign(c.equip, equip);
  CH.restore(c);
  return c;
}
const deathKnightShaman = () => build('death_knight', ['shaman', ...Array(8).fill('shaman')]);

test('a Death Knight with Shaman 9 has two last stands, and both work in one battle', () => {
  const c = deathKnightShaman();
  assert.ok(CH.knownAbilities(c).includes('ancestors_watch'), 'Shaman 9 gives Ancestors\' Watch');
  assert.equal(CH.derived(c).undying, 2, 'Undying (race) + Ancestors\' Watch');
  const u = unitFromChar(c, 'ally'), g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  const b = new Battle({ grid: grid(), seed: 3, allies: [u], enemies: [g], inv: [] });
  assert.equal(u.undying, 2);
  b.damage(u, 99999, 'true', g, {});
  assert.ok(u.alive && u.hp === 1, 'the first killing blow is survived');
  assert.equal(u.undying, 1);
  b.damage(u, 99999, 'true', g, {});
  assert.ok(u.alive && u.hp === 1, 'and so is the second');
  assert.equal(u.undying, 0);
  b.damage(u, 99999, 'true', g, {});
  assert.ok(!u.alive, 'the third one kills');
});

test('one last stand still saves exactly once', () => {
  const c = build('death_knight', ['fighter']);
  assert.equal(CH.derived(c).undying, 1);
  const u = unitFromChar(c, 'ally'), g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  const b = new Battle({ grid: grid(), seed: 3, allies: [u], enemies: [g], inv: [] });
  b.damage(u, 99999, 'true', g, {});
  assert.ok(u.alive && u.hp === 1);
  b.damage(u, 99999, 'true', g, {});
  assert.ok(!u.alive);
});

test('Longinus still erases a unit with last stands left', () => {
  const u = unitFromChar(deathKnightShaman(), 'enemy'), a = unitFromMonster('goblin', 'ally', { lvl: 1 });
  const b = new Battle({ grid: grid(), seed: 3, allies: [a], enemies: [u], inv: [] });
  b.erase(a, u, 'longinus');
  assert.ok(!u.alive);
});

test('trait copies: a class gives a trait once, each passive that grants it again adds a copy', () => {
  assert.deepEqual(traitCounts(new Set(['ambush', 'slippery']), ['ambush']), { ambush: 2, slippery: 1 });
  assert.deepEqual(traitCounts(new Set(), ['fury', 'fury']), { fury: 2 });
  // a Troll thief: Ambush from Thief and from the troll's rogue feature
  const troll = unitFromChar(build('troll', ['thief']), 'ally');
  assert.equal(traitN(troll, 'ambush'), 2);
  // an Orc warrior: Fury from Warrior and from the orc's warrior feature
  const orc = unitFromChar(build('orc', ['warrior']), 'ally');
  assert.equal(traitN(orc, 'fury'), 2);
  // a Dwarf fighter: Guard Stance twice; a human fighter once
  assert.equal(traitN(unitFromChar(build('dwarf', ['fighter']), 'ally'), 'guardstance'), 2);
  assert.equal(traitN(unitFromChar(build('human', ['fighter']), 'ally'), 'guardstance'), 1);
  // monsters carry each trait once
  const m = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  for (const t of m.traits) assert.equal(traitN(m, t), 1);
});

test('stacked chances roll once per copy and never reach certainty', () => {
  assert.equal(stackChance(0.25, 1), 0.25);
  assert.ok(Math.abs(stackChance(0.25, 2) - 0.4375) < 1e-12);
  assert.ok(Math.abs(stackChance(0.3, 2) - 0.51) < 1e-12);
  assert.equal(stackChance(0.3, 0), 0);
  assert.ok(stackChance(0.4, 10) < 1);
});

test('Fury: an Orc warrior\'s ceiling is +80%, a human warrior\'s +40%', () => {
  const orc = unitFromChar(build('orc', ['warrior']), 'ally'), hum = unitFromChar(build('human', ['warrior']), 'ally');
  const b = new Battle({ grid: grid(), seed: 3, allies: [orc, hum], enemies: [unitFromMonster('goblin', 'enemy', { lvl: 1 })], inv: [] });
  b.addFury(orc, 999); b.addFury(hum, 999);
  assert.equal(orc.fury, 200);
  assert.equal(hum.fury, 100);
});

test('Shield Block: two copies block more often than one', () => {
  // a Skeleton fighter with a shield: Shield Block from Fighter and from the skeleton's warrior feature
  const two = build('skeleton', ['fighter'], { main: 'longsword_iron', off: 'buckler' });
  const one = build('human', ['fighter'], { main: 'longsword_iron', off: 'buckler' });
  const rate = (c) => {
    const t = unitFromChar(c, 'ally'), g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
    const b = new Battle({ grid: grid(), seed: 11, allies: [t], enemies: [g], inv: [] });
    t.x = 4; t.z = 4; t.fx = 1; t.fz = 0; g.x = 5; g.z = 4;
    let n = 0; for (let i = 0; i < 4000; i++) n += b.blocks(g, t) ? 1 : 0;
    return n / 4000;
  };
  assert.equal(traitN(unitFromChar(two, 'ally'), 'block'), 2);
  const r2 = rate(two), r1 = rate(one);
  assert.ok(Math.abs(r1 - 0.25) < 0.03, `one copy ~25%: ${r1}`);
  assert.ok(Math.abs(r2 - 0.4375) < 0.03, `two copies ~44%: ${r2}`);
});

test('Guard Stance: each copy adds +50% to the counter chance while on guard', () => {
  const dwarf = unitFromChar(build('dwarf', ['fighter']), 'ally'), hum = unitFromChar(build('human', ['fighter']), 'ally');
  const b = new Battle({ grid: grid(), seed: 3, allies: [dwarf, hum], enemies: [unitFromMonster('goblin', 'enemy', { lvl: 1 })], inv: [] });
  for (const u of [dwarf, hum]) { b.cur = u; u.acted = false; b.endTurn(u); }
  assert.equal(b.stat(dwarf, 'guard').value, 1);
  assert.equal(b.stat(hum, 'guard').value, 0.5);
});

test('Zone of Control: one free strike a round per copy', () => {
  // a Minotaur fighter: Zone of Control from Fighter and from the minotaur's warrior feature
  const mino = unitFromChar(build('minotaur', ['fighter'], { main: 'longsword_iron' }), 'enemy');
  assert.equal(traitN(mino, 'zoc'), 2);
  const a = unitFromMonster('goblin', 'ally', { lvl: 1 }), c = unitFromMonster('goblin', 'ally', { lvl: 1 }), d = unitFromMonster('goblin', 'ally', { lvl: 1 });
  const b = new Battle({ grid: grid(), seed: 3, allies: [a, c, d], enemies: [mino], inv: [] });
  mino.x = 5; mino.z = 4; mino.s.acc = 999;
  let strikes = 0;
  for (const [u, z] of [[a, 3], [c, 4], [d, 5]]) {
    u.x = 4; u.z = z; u.hp = u.maxHp = 99999;
    b.cur = u; u.acted = u.moved = false; b.events.length = 0;
    b.walk(u, [[4, z], [3, z], [2, z]]);
    strikes += b.events.filter((e) => e.react === 'zoc').length;
  }
  assert.equal(strikes, 2, 'two free strikes this round, not one and not three');
});

// ---- the on/off traits stack too: Ambush, Slippery, Opportunist
// a Troll thief: Ambush from Thief and from the troll's shadow feature (Under the Bridge)
// a Werewolf thief: Slippery from Thief and from the werewolf's shadow feature (Night Prowler)
// a Werewolf ranger 2 / thief 1: Opportunist from Thief and from the werewolf's hunter feature (Scent Tracker)
const besideGoblin = (c) => {
  const u = unitFromChar(c, 'ally'), g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  u.hint = { x: 5, z: 4 }; g.hint = { x: 6, z: 4 };
  const b = new Battle({ grid: grid(), seed: 5, allies: [u], enemies: [g], inv: [] });
  return { u, g, b };
};

test('Ambush twice: hidden even with a foe beside you; once: not', () => {
  const two = besideGoblin(build('troll', ['thief']));
  assert.equal(traitN(two.u, 'ambush'), 2);
  assert.ok(Math.max(Math.abs(two.u.x - two.g.x), Math.abs(two.u.z - two.g.z)) <= 2, 'they start close');
  assert.ok(two.b.has(two.u, 'hidden'), 'the troll starts hidden all the same');
  const one = besideGoblin(build('human', ['thief']));
  assert.ok(Math.max(Math.abs(one.u.x - one.g.x), Math.abs(one.u.z - one.g.z)) <= 2);
  assert.ok(!one.b.has(one.u, 'hidden'), 'one copy: a foe that close sees you');
});

test('Ambush: each copy past the first adds +25% to a sneak attack, and nothing to an open blow', () => {
  const { u, g, b } = besideGoblin(build('troll', ['thief']));
  const sneak2 = b.attackCalc(u, g, ABILITIES.attack, true), open2 = b.attackCalc(u, g, ABILITIES.attack, false);
  u.traitN = { ...u.traitN, ambush: 1 };
  const sneak1 = b.attackCalc(u, g, ABILITIES.attack, true);
  u.traitN = { ...u.traitN, ambush: 3 };
  const sneak3 = b.attackCalc(u, g, ABILITIES.attack, true);
  assert.equal(sneak2.ambushPct, 0.25);
  assert.equal(open2.ambushPct, 0);
  assert.ok(Math.abs(sneak2.mult - sneak1.mult - 0.25) < 1e-9);
  assert.ok(Math.abs(sneak3.mult - sneak1.mult - 0.5) < 1e-9, 'three copies: +50%');
});

test('Slippery twice: +1 movement, and a path through an enemy\'s square', () => {
  const wolf = build('werewolf', ['thief']), man = build('human', ['thief']);
  assert.equal(CH.derived(wolf).traitN.slippery, 2);
  assert.equal(CH.derived(wolf).slipMove, 1);
  assert.equal(CH.derived(man).slipMove, 0);
  // a corridor one square wide (row 4), an enemy in it
  const corridor = () => { const g = grid(); for (let x = 0; x < g.w; x++) { g.blocked[3 * g.w + x] = 1; g.blocked[5 * g.w + x] = 1; } return g; };
  for (const [c, through] of [[wolf, true], [man, false]]) {
    const u = unitFromChar(c, 'ally'), g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
    u.hint = { x: 2, z: 4 }; g.hint = { x: 4, z: 4 };
    const b = new Battle({ grid: corridor(), seed: 3, allies: [u], enemies: [g], inv: [] });
    assert.deepEqual([u.x, u.z, g.x, g.z], [2, 4, 4, 4]);
    b.cur = u; u.moved = false; u.acted = false;
    const reach = b.reachable(u);
    assert.equal(reach.has('5,4'), through, through ? 'past the goblin' : 'the goblin blocks the corridor');
    assert.ok(!reach.has('4,4'), 'never onto its square');
    if (through) {
      assert.ok(b.move(u, 6, 4));
      assert.deepEqual([u.x, u.z], [6, 4]);
      assert.ok(g.alive && g.x === 4);
    }
  }
});

test('Opportunist twice: two action refunds per turn', () => {
  const c = build('werewolf', ['ranger', 'ranger', 'thief']);
  const u = unitFromChar(c, 'ally');
  assert.equal(traitN(u, 'opportunist'), 2);
  const gs = [0, 1, 2, 3].map(() => unitFromMonster('goblin', 'enemy', { lvl: 1 }));
  const b = new Battle({ grid: grid(), seed: 3, allies: [u], enemies: gs, inv: [] });
  b.cur = u; u.moved = true; u.acted = true; u.oppActs = 0;
  b.damage(gs[0], 9999, 'true', u, {});
  assert.ok(!gs[0].alive);
  assert.equal(u.acted, false, 'the first kill gives the action back');
  assert.ok(u.extraMove > 0 && b.canMove(u), 'and the move');
  u.acted = true;
  b.damage(gs[1], 9999, 'true', u, {});
  assert.equal(u.acted, false, 'second copy restores the second action');
  u.acted = true;
  b.damage(gs[2], 9999, 'true', u, {});
  assert.equal(u.acted, true, 'two copies stop after two refunds');
  assert.ok(b.canMove(u), 'the move again, as with one copy');
  // the action given back and left unused still counts as acting: no guard, no early next turn
  const ct = u.ct; b.endTurn(u);
  assert.ok(!b.has(u, 'defend') && u.ct === ct, 'the turn counts as acted');
  // a new turn: once more
  b.startTurn(u); b.cur = u; u.moved = true; u.acted = true;
  b.damage(gs[3], 9999, 'true', u, {});
  assert.equal(u.acted, false);
});

for (const followUp of ['attack', 'power_strike']) test('Opportunist once: a killing attack allows movement and ' + followUp, () => {
  const u = unitFromChar(build('human', ['thief']), 'ally');
  const gs = [0, 1, 2].map(() => unitFromMonster('goblin', 'enemy', { lvl: 1 }));
  u.hint = { x: 5, z: 4 }; gs[0].hint = { x: 6, z: 4 }; gs[1].hint = { x: 5, z: 5 };
  u.s.acc = 999; u.s.dmg = [999, 999];
  for (const g of gs) g.s.eva = -999;
  const b = new Battle({ grid: grid(), seed: 3, allies: [u], enemies: gs, inv: [] });
  b.cur = u; u.moved = true; u.acted = false;
  assert.ok(b.act(u, 'attack', gs[0].x, gs[0].z));
  assert.equal(gs[0].alive, false);
  assert.ok(b.canMove(u));
  assert.equal(u.acted, false);
  const sp = u.sp;
  assert.ok(b.act(u, followUp, gs[1].x, gs[1].z));
  assert.equal(u.sp, sp - (ABILITIES[followUp].sp || 0));
  assert.equal(gs[1].alive, false);
  assert.equal(u.acted, true);
  assert.ok(b.canMove(u));
});

test('the battle AI uses an action Opportunist gives back', () => {
  const kills = (c, seed) => {
    const u = unitFromChar(c, 'ally', { controlled: false });
    u.s.acc = 999; u.s.dmg = [999, 999]; u.s.ranged = false; u.s.range = 1; u.abilities = []; // a plain blow does it
    const gs = [0, 1, 2].map(() => unitFromMonster('goblin', 'enemy', { lvl: 1 }));
    u.hint = { x: 5, z: 4 }; gs[0].hint = { x: 6, z: 4 }; gs[1].hint = { x: 5, z: 5 }; gs[2].hint = { x: 1, z: 8 };
    const b = new Battle({ grid: grid(), seed, allies: [u], enemies: gs, inv: [] });
    for (const g of gs) g.s.eva = -999;
    b.cur = u; u.moved = false; u.acted = false; u.oppActs = 0; u.statuses = [];
    b.runAI(u);
    return gs.filter((g) => !g.alive).length;
  };
  const wolf = build('werewolf', ['ranger', 'ranger', 'thief']), man = build('human', ['thief']);
  for (const seed of [1, 2, 3]) {
    assert.ok(kills(wolf, seed) >= 2, 'two copies: kill, then strike again');
    assert.equal(kills(man, seed), 2, 'one copy: kill and strike again');
  }
});
