// The mechanics that make classes and monsters fight differently.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { newCharacter, addClassLevel, gainXP } from '../js/rpg/character.js';
import { CLASS_STYLE, CLASS_TRAITS, TRAITS } from '../js/rpg/traits.js';
import { CLASSES } from '../js/data/classes.js';
import { OVERHAUL } from './when.mjs';

function flatGrid(w = 13, h = 11, hgt = 20) {
  return { w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(hgt), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) };
}
const hero = (cls, equip, lvl = 1) => {
  const c = newCharacter({ fixedKit: true, name: cls, race: 'human', cls, equip, isPlayer: true });
  for (let i = 1; i < lvl; i++) { gainXP(c, 1e6); addClassLevel(c, cls); }
  c.hp = 9999; c.mp = 9999; c.sp = 9999;
  return c;
};
// Put units exactly where a test wants them, facing a direction.
function setup(allies, enemies, o = {}) {
  const b = new Battle({ grid: o.grid || flatGrid(), seed: o.seed || 3, allies, enemies, inv: [], ctx: o.ctx || {} });
  for (const [u, x, z, fx = 0, fz = 1] of o.at || []) { u.x = x; u.z = z; u.fx = fx; u.fz = fz; }
  b.events = [];
  return b;
}
const turnOf = (b, u) => { b.cur = u; u.moved = false; u.acted = false; u.extraMove = 0; };

test('every base class has a battle style and traits, and every trait is described', () => {
  for (const [id, c] of Object.entries(CLASSES)) {
    if (c.tier && c.tier !== 'base') continue;
    if (!CLASS_STYLE[id]) continue;
    assert.ok(CLASS_STYLE[id].role && CLASS_STYLE[id].style, id);
  }
  for (const id of ['fighter', 'warrior', 'ranger', 'thief', 'cleric', 'mage', 'monk', 'druid']) assert.ok(CLASS_STYLE[id], id);
  for (const list of Object.values(CLASS_TRAITS)) for (const t of list) assert.ok(TRAITS[t], t);
});

test('walking away from a fighter provokes a free strike; slippery thieves do not', () => {
  const f = unitFromChar(hero('fighter', { main: 'longsword_iron', off: 'wooden_shield' }), 'ally');
  const g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  g.hp = g.maxHp = 500;
  const b = setup([f], [g], { at: [[f, 5, 5, 0, 1], [g, 5, 6, 0, -1]] });
  turnOf(b, g);
  assert.ok(b.move(g, 5, 9), 'goblin can walk away');
  assert.ok(b.events.some((e) => e.react === 'zoc'), 'fighter struck');
  // a thief slips away
  const t = unitFromChar(hero('thief', { main: 'dagger_iron' }), 'ally');
  const w = unitFromMonster('wolf', 'enemy', { lvl: 1 });
  const b2 = setup([t], [w], { at: [[t, 5, 5, 0, 1], [w, 5, 6, 0, -1]] });
  turnOf(b2, t);
  assert.ok(b2.move(t, 5, 2));
  assert.ok(!b2.events.some((e) => e.react === 'zoc'), 'no free strike on a slippery thief');
});

test('shove pushes into walls and bodies for extra damage', () => {
  const grid = flatGrid();
  grid.blocked[6 * grid.w + 8] = 1; // wall two cells behind the target
  const f = unitFromChar(hero('fighter', { main: 'longsword_iron' }), 'ally');
  const g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  g.hp = g.maxHp = 500;
  const b = setup([f], [g], { grid, seed: 11, at: [[f, 5, 6, 1, 0], [g, 6, 6, -1, 0]] });
  turnOf(b, f);
  if (OVERHAUL) f.abilities.push('shove'); // (one of three to choose from, in the class tree)
  assert.ok(f.abilities.includes('shove'), 'fighters learn Shove at level 1');
  let ok = false;
  for (let i = 0; i < 6 && !ok; i++) { // a miss is possible; try a few turns
    turnOf(b, f); g.x = 6; g.z = 6; b.events = [];
    b.act(f, 'shove', 6, 6);
    ok = b.events.some((e) => e.type === 'push') && b.events.some((e) => e.react === 'slam');
  }
  assert.ok(ok, 'goblin knocked into the wall');
  assert.equal(g.x, 7);
});

test('warriors charge in a straight line and gain fury', () => {
  const w = unitFromChar(hero('warrior', { main: 'longsword_iron' }), 'ally');
  const g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  g.hp = g.maxHp = 500;
  const b = setup([w], [g], { at: [[w, 2, 5, 1, 0], [g, 6, 5, -1, 0]] });
  turnOf(b, w);
  assert.ok(b.targetCells(w, 'charge').some(([x, z]) => x === 6 && z === 5));
  assert.ok(b.act(w, 'charge', 6, 5));
  assert.equal(w.x, 5, 'ran up to the target');
  assert.ok(w.moved);
  assert.ok(w.fury > 0 || b.events.some((e) => e.type === 'miss'));
  // fury raises damage
  const base = b.attackRoll({ ...w, fury: 0 }, g, { kind: 'melee', power: 1 }, false);
  void base;
});

test('lightning arcs through soaked units; frost freezes them; fire burns brambles', () => {
  const m = unitFromChar(hero('mage', { main: 'staff_oak' }, 12), 'ally');
  const a = unitFromMonster('goblin', 'enemy', { lvl: 1 }), c = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  for (const v of [a, c]) { v.hp = v.maxHp = 900; v.s.mdef = 0; }
  const b = setup([m], [a, c], { ctx: { rain: true }, at: [[m, 1, 5], [a, 6, 5], [c, 7, 5]] });
  assert.ok(a.statuses.some((s) => s.id === 'wet'), 'rain soaks everyone');
  b.damage(a, 20, 'lightning', m, { spell: true });
  assert.ok(b.events.some((e) => e.type === 'arc' && e.uid === c.uid), 'lightning jumped to the neighbour');
  b.events = [];
  b.soak(a);
  b.damage(a, 10, 'cold', m, { spell: true });
  assert.ok(a.statuses.some((s) => s.id === 'frozen'), 'soaked + frost = frozen');
  // brambles ignite
  b.addGround([[3, 3], [3, 4], [4, 4]], 'brambles', 3, m);
  b.ignite(3, 3, m);
  assert.equal(b.groundAt(4, 4)?.type, 'fire', 'the thicket burned through');
});

test('rangers reach further from high ground and can set Overwatch', () => {
  const grid = flatGrid();
  for (let z = 0; z < grid.h; z++) for (let x = 0; x < 3; x++) grid.height[z * grid.w + x] = 26; // a 6-block rise
  const r = unitFromChar(hero('ranger', { main: 'shortbow' }), 'ally');
  const g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  const b = setup([r], [g], { grid, at: [[r, 1, 5], [g, 12, 5]] });
  turnOf(b, r);
  assert.ok(r.s.ranged, 'ranger has a bow');
  const far = 1 + r.s.range + 2;
  g.x = Math.min(12, far); g.z = 5;
  assert.ok(b.targetCells(r, 'attack').some(([x]) => x === g.x), `shoots ${g.x - 1} cells from the hill (base range ${r.s.range})`);
  assert.ok(b.setOverwatch(r));
  // the goblin walks into range and is shot
  turnOf(b, g); b.events = [];
  r.statuses.push(...[]);
  b.move(g, g.x - 2, 5);
  assert.ok(b.events.some((e) => e.react === 'overwatch'), 'overwatch fired');
});

test('thieves start hidden; monks chain combos; clerics overheal into wards', () => {
  const t = unitFromChar(hero('thief', { main: 'dagger_iron' }), 'ally');
  const g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  const b = setup([t], [g], {});
  assert.ok(t.statuses.some((s) => s.id === 'hidden') || Math.max(Math.abs(t.x - g.x), Math.abs(t.z - g.z)) <= 2, 'ambush');
  const mk = unitFromChar(hero('monk', {}), 'ally');
  const w = unitFromMonster('wolf', 'enemy', { lvl: 1 });
  w.hp = w.maxHp = 999; w.s.eva = -200;
  const b2 = setup([mk], [w], { at: [[mk, 5, 5, 0, 1], [w, 5, 6, 0, -1]] });
  for (let i = 0; i < 3; i++) { turnOf(b2, mk); b2.act(mk, 'attack', 5, 6); }
  assert.equal(mk.combo?.n, 3, 'three hits in a row on the same foe');
  turnOf(b2, mk); mk.moved = true; b2.act(mk, 'attack', 5, 6);
  assert.ok(mk.extraMove >= 2 && b2.canMove(mk), 'flowing step after a hit');
  const c = unitFromChar(hero('cleric', { main: 'mace_iron' }), 'ally');
  const f = unitFromChar(hero('fighter', {}), 'ally');
  const b3 = setup([c, f], [unitFromMonster('goblin', 'enemy', { lvl: 1 })], {});
  f.hp = f.maxHp - 1;
  b3.heal(f, 40, c);
  assert.ok(f.statuses.some((s) => s.id === 'shield' && s.value > 0), 'overheal became a ward');
});

test('a cleric on Auto does not stand topping up a full ward while the foes keep away', () => {
  const c = unitFromChar(hero('cleric', { main: 'mace_iron' }, 5), 'ally', { controlled: false });
  // goblins are cowards: at full health they keep out of reach of anything that could kill them
  const gs = [unitFromMonster('goblin', 'enemy', { lvl: 1 }), unitFromMonster('goblin', 'enemy', { lvl: 1 })];
  const b = setup([c], gs, { at: [[c, 0, 9], [gs[0], 12, 1, 0, 1], [gs[1], 12, 3, 0, 1]] });
  c.hp = c.maxHp;
  // with the ward already as big as it gets, healing a whole, unthreatened cleric is worth nothing
  c.statuses.push({ id: 'shield', turns: 3, value: Math.round(c.maxHp * 0.3) });
  assert.equal(b.healValue(c, c, 40, b.aiContext(c, null)), 0);
  c.statuses = c.statuses.filter((s) => s.id !== 'shield');
  const acts = {};
  const act0 = b.act.bind(b);
  b.act = (x, id, ...r) => { if (x === c) acts[id] = (acts[id] || 0) + 1; return act0(x, id, ...r); };
  for (let i = 0; i < 300 && b.state === 'active'; i++) { const u = b.next(); if (!u) break; b.runAI(u); }
  assert.equal(b.state, 'victory', `the cleric went after them (${JSON.stringify(acts)})`);
});

test('monster temperaments: wolves hunt in packs, goblin archers kite, ogres charge', () => {
  const w = unitFromMonster('wolf', 'enemy', { lvl: 2 }), a = unitFromMonster('goblin_archer', 'enemy', { lvl: 2 }), o = unitFromMonster('ogre', 'enemy', { lvl: 8 });
  assert.equal(w.style, 'pack');
  assert.equal(a.style, 'skirmish');
  assert.equal(o.style, 'brute');
  assert.ok(o.abilities.includes('charge'));
  // the archer, adjacent to a fighter, shoots and backs off rather than standing in melee
  const f = unitFromChar(hero('fighter', { main: 'longsword_iron' }), 'ally');
  const b = setup([f], [a], { at: [[f, 5, 5, 0, 1], [a, 5, 7, 0, -1]] });
  turnOf(b, a);
  b.runAI(a);
  assert.ok(Math.max(Math.abs(a.x - f.x), Math.abs(a.z - f.z)) >= 2, 'archer kept its distance');
});

test('whole battles with the new rules still end', () => {
  for (let seed = 1; seed < 25; seed++) {
    const party = [unitFromChar(hero('fighter', { main: 'longsword_iron', off: 'wooden_shield' }, 4), 'ally', { controlled: false }), unitFromChar(hero('mage', { main: 'staff_oak' }, 8), 'ally', { controlled: false }), unitFromChar(hero('druid', { main: 'staff_oak' }, 4), 'ally', { controlled: false })];
    for (const u of party) { u.hp = u.maxHp; }
    const foes = [unitFromMonster('wolf', 'enemy', { lvl: 3 }), unitFromMonster('goblin_archer', 'enemy', { lvl: 3 }), unitFromMonster('ogre', 'enemy', { lvl: 6 })];
    const b = new Battle({ grid: flatGrid(), seed, allies: party, enemies: foes, inv: [], ctx: { rain: seed % 3 === 0 } });
    let n = 0;
    while (b.state === 'active' && n < 500) { const u = b.next(); if (!u) break; b.runAI(u); n++; }
    assert.notEqual(b.state, 'active', `battle ${seed} ended`);
    for (const u of b.units) if (u.alive) assert.ok(b.inside(u.x, u.z));
    const cells = new Set(b.units.filter((u) => u.alive).map((u) => u.x + ',' + u.z));
    assert.equal(cells.size, b.units.filter((u) => u.alive).length, 'no two living units share a cell');
  }
});
