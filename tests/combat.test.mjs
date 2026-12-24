import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { newCharacter, addClassLevel, gainXP } from '../js/rpg/character.js';
import { OLD } from './when.mjs';

function flatGrid(w = 13, h = 11) {
  return { w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) };
}
export function simulate(party, foes, seed) {
  const b = new Battle({ grid: flatGrid(), seed, allies: party.map((c) => unitFromChar(c, 'ally', { controlled: false })), enemies: foes.map(([id, lvl]) => unitFromMonster(id, 'enemy', { lvl })), inv: [] });
  let turns = 0;
  while (b.state === 'active' && turns < 400) { const u = b.next(); if (!u) break; b.runAI(u); turns++; }
  return { state: b.state, turns, b };
}
const hero = (cls, equip, race = 'human', lvl = 1) => {
  const c = newCharacter({ fixedKit: true, name: cls, race, cls, equip, isPlayer: true });
  for (let i = 1; i < lvl; i++) { gainXP(c, 1e6); addClassLevel(c, cls); }
  c.hp = 9999; c.mp = 9999; c.sp = 9999;
  const fresh = newCharacter({ fixedKit: true, name: cls, race, cls }); void fresh;
  return c;
};
function rate(mk, foes, n = 60) {
  let w = 0, t = 0;
  for (let i = 0; i < n; i++) { const r = simulate(mk(), foes, i * 7 + 3); if (r.state === 'victory') w++; t += r.turns; assert.ok(r.turns < 400, 'battle did not end'); }
  return { win: w / n, turns: t / n };
}

test('battles terminate and level-1 balance is sane', () => {
  const fighter = () => { const c = hero('fighter', { main: 'longsword_iron', body: 'leather_armor', off: 'wooden_shield' }); c.hp = 31; c.sp = 14; return [c]; };
  const r1 = rate(fighter, [['goblin', 1], ['goblin', 1]]);
  const r2 = rate(fighter, [['wolf', 2], ['wolf', 2], ['wolf', 2]]);
  const r3 = rate(fighter, [['goblin', 1]]);
  console.log('L1 fighter vs 2 goblins', r1, 'vs 3 wolves', r2, 'vs 1 goblin', r3);
  assert.ok(r3.win > 0.85);
  assert.ok(r1.win > 0.4);
});

test('mage and party balance', () => {
  const mage = () => { const c = hero('mage', { main: 'staff_oak', body: 'robe' }); return [c]; };
  const party = () => [hero('fighter', { main: 'longsword_iron', body: 'chainshirt_iron', off: 'wooden_shield' }, 'human', 5), hero('cleric', { main: 'mace_iron', body: 'leather_armor' }, 'human', 5), hero('mage', { main: 'staff_oak', body: 'robe' }, 'elf', 5)];
  console.log('L1 mage vs goblin', rate(mage, [['goblin', 1]]));
  console.log('L5 party vs hobgoblin pack', rate(party, [['hobgoblin', 5], ['goblin', 2], ['goblin', 2], ['goblin_shaman', 4]]));
  console.log('L5 party vs ogre', rate(party, [['ogre', 9]]));
  console.log('L5 party vs Hamsuke', rate(party, [['hamsuke', 30]], 20));
  const strong = () => [hero('fighter', { main: 'longsword_steel', body: 'chainmail_steel', off: 'iron_shield' }, 'human', 15), hero('cleric', { main: 'mace_steel', body: 'chainshirt_iron' }, 'human', 15), hero('mage', { main: 'staff_magus', body: 'magerobe' }, 'elf', 15), hero('ranger', { main: 'longbow_iron', body: 'studded_armor' }, 'human', 15)];
  console.log('L15 party vs Hamsuke', rate(strong, [['hamsuke', 30]], 20));
  console.log('L15 party vs Death Knight', rate(strong, [['death_knight', 35]], 20));
  console.log('L15 party vs Clementine', rate(strong, [['clementine', 30]], 20));
  const elite = () => [hero('fighter', { main: 'longsword_mithril', body: 'fullplate_steel', off: 'mithril_shield' }, 'human', 28), hero('cleric', { main: 'holy_mace', body: 'chainmail_mithril' }, 'human', 28), hero('mage', { main: 'staff_deathcult', body: 'magerobe' }, 'elf', 28), hero('ranger', { main: 'longbow_mithril', body: 'studded_armor' }, 'human', 28)];
  console.log('L28 party vs Hamsuke', rate(elite, [['hamsuke', 30]], 20));
  console.log('L28 party vs Clementine', rate(elite, [['clementine', 30]], 20));
  console.log('L28 party vs Death Knight', rate(elite, [['death_knight', 35]], 20));
  console.log('L28 party vs Khajit+skeletons', rate(elite, [['khajit', 22], ['skeleton_warrior', 8], ['skeleton_warrior', 8]], 20));
});

test('undead resist and nullification', () => {
  const r = simulate([hero('fighter', { main: 'longsword_iron' }, 'human', 3)], [['shalltear', 100]], 1);
  assert.equal(r.state, 'defeat');
  const b = new Battle({ grid: flatGrid(), seed: 5, allies: [unitFromChar(hero('fighter', { main: 'mace_iron' }, 'human', 3), 'ally')], enemies: [unitFromMonster('shalltear', 'enemy'), unitFromMonster('skeleton', 'enemy')] });
  const [me, st, sk] = b.units;
  assert.equal(b.damage(st, 50, 'slash', me), 0);
  assert.ok(b.log.some((l) => /no effect/.test(l)));
  const hp = sk.hp;
  b.damage(sk, 4, 'blunt', me);
  assert.equal(sk.hp, hp - 6, 'skeletons take 150% blunt damage');
  sk.hp = 5; b.damage(sk, 10, 'negative', me);
  assert.ok(sk.hp > 5, 'negative energy heals undead');
});

test('Standoff: a Ranger or Gunner with a ranged weapon starts the battle 4 cells clear of the enemy; not with a blade', OLD, () => {
  const start = (cls, equip, grid = flatGrid(), at = { x: 6, z: 5 }, mates = 0) => {
    const c = hero(cls, equip);
    const u = unitFromChar(c, 'ally', { controlled: false }); u.hint = { ...at };
    const foes = [0, 1].map((i) => { const e = unitFromMonster('bandit', 'enemy', { lvl: 1 }); e.hint = { x: at.x + 1, z: at.z - 1 + i * 2 }; return e; });
    // companions with swords, standing round you
    const side = [[0, -1], [0, 1], [-1, 0]].slice(0, mates).map(([dx, dz]) => { const m = unitFromChar(hero('fighter', { main: 'longsword_iron' }), 'ally', { controlled: false }); m.hint = { x: at.x + dx, z: at.z + dz }; return m; });
    const b = new Battle({ grid, seed: 7, allies: [u, ...side], enemies: foes, inv: [], canFlee: false, ctx: {}, placement: { anchor: at, dir: { x: 1, z: 0 } } });
    return { u, gap: Math.min(...b.units.filter((v) => v.side === 'enemy').map((e) => Math.max(Math.abs(e.x - u.x), Math.abs(e.z - u.z)))), b };
  };
  for (const [cls, equip] of [['ranger', { main: 'longbow_iron', body: 'leather_armor' }], ['gunner', { main: 'pistol_iron', body: 'leather_armor' }], ['gunner', { main: 'musket_iron' }]]) {
    const r = start(cls, equip);
    assert.equal(r.u.s.standoff, 4, cls);
    assert.ok(r.gap >= 4, `${cls} with ${equip.main} starts ${r.gap} cells away`);
    assert.ok(Math.abs(r.u.x - 6) + Math.abs(r.u.z - 5) <= 6, `${cls} only steps back as far as it needs to (${r.u.x},${r.u.z})`);
  }
  // a blade in hand, or a class without it: where you stood
  for (const [cls, equip] of [['ranger', { main: 'longsword_iron' }], ['fighter', { main: 'longbow_iron' }]]) {
    const r = start(cls, equip);
    assert.equal(r.u.s.standoff, 0, `${cls} with ${equip.main}`);
    assert.ok(r.gap <= 2, `${cls} with ${equip.main} starts where it stood (${r.gap} away)`);
  }
  // with others on your side to hold the front you hang further back: 5 cells with one or two, 6 with three or more
  for (const [mates, want] of [[1, 5], [2, 5], [3, 6]]) for (const [cls, equip] of [['ranger', { main: 'longbow_iron' }], ['gunner', { main: 'musket_iron' }]]) {
    const r = start(cls, equip, flatGrid(), { x: 6, z: 5 }, mates);
    assert.equal(r.b.units.length, 3 + mates);
    assert.ok(r.gap >= want, `${cls} with ${mates} companion(s) starts ${r.gap} cells away, wants ${want}`);
    assert.ok(Math.abs(r.u.x - 6) + Math.abs(r.u.z - 5) <= 8, `${cls} with ${mates} companion(s) only steps back as far as it needs to (${r.u.x},${r.u.z})`);
    for (const m of r.b.units.filter((v) => v.side === 'ally' && v !== r.u)) assert.ok(Math.abs(m.x - 6) + Math.abs(m.z - 5) <= 1, 'the companions hold where they stood');
  }
  // a cramped room: as far back as there is, nobody pushed off the field
  const room = flatGrid(5, 3);
  const r = start('gunner', { main: 'pistol_iron' }, room, { x: 2, z: 1 });
  assert.equal(r.b.units.length, 3);
  assert.ok(r.gap >= 2, `in a 5x3 room the gunner still backs off (${r.gap})`);
});
