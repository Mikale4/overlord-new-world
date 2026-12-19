// The ground in battle: units walk round fire and thorns when they have the move to (combat.js reachable keeps the way
// that hurts least), the AI weighs what the ground really does to it, here and at its next turn (groundHarm,
// groundLasts; battleai.js posValue), and keeps out of holy ground if undead, defiled ground if living. Fire-proof
// things pay the flames no mind. (Once units walked a line of burning cells to reach a foe: the way there was never
// counted, and ending on fire was a flat 18 whatever it did.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import * as CH from '../js/rpg/character.js';
import { startingKit } from '../js/data/kits.js';

const flatGrid = (w = 13, h = 11) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
function hero(id, cls, lvl) {
  const c = CH.newCharacter({ fixedKit: true, id, name: id, race: 'human', cls, equip: { ...startingKit('human', cls).equip }, attrs: { str: 16, dex: 14, con: 13, int: 10, wis: 10, cha: 10 } });
  for (let i = 1; i < lvl; i++) { CH.gainXP(c, 1e6); CH.addClassLevel(c, cls); }
  c.pendingLevels = 0; CH.restore(c);
  return c;
}
function setup(allies, enemies, at) {
  const b = new Battle({ grid: flatGrid(), seed: 5, allies, enemies, inv: [] });
  for (const [u, x, z] of at) { u.x = x; u.z = z; u.fx = 0; u.fz = 1; }
  b.events = [];
  return b;
}
const turnOf = (b, u) => { b.cur = u; u.moved = false; u.acted = false; u.extraMove = 0; };
const fire = (b, cells, src, turns = 3) => b.addGround(cells, 'fire', turns, src);
const walked = (b, u) => b.events.filter((e) => e.type === 'move' && e.uid === u.uid).flatMap((e) => e.path.slice(1));
const burned = (b, u) => b.events.some((e) => e.uid === u.uid && /flames/.test(e.text || ''));

test('the way to a cell goes round the fire when the move allows it, and straight through only when nothing else reaches', () => {
  const H = unitFromChar(hero('h', 'fighter', 10), 'ally', { controlled: false });
  const W = unitFromMonster('wolf', 'enemy', { lvl: 12 });
  const b = setup([H], [W], [[H, 10, 5], [W, 2, 5]]);
  const caster = unitFromMonster('imp', 'enemy', { lvl: 12 });
  fire(b, [[3, 5], [4, 5], [5, 5], [6, 5]], caster);
  turnOf(b, W);
  W.s.move = 6;
  // (7,4) is 6 steps away either way: some of those ways cross the fire, one along row 4 does not
  const to = b.reachable(W).get('7,4');
  assert.ok(to, 'the wolf can reach (7,4)');
  assert.equal(to.harm, 0, 'by a way with no fire on it');
  const path = []; for (let n = to; n; n = n.prev) path.unshift(n.x + ',' + n.z);
  assert.ok(!path.some((k) => ['3,5', '4,5', '5,5', '6,5'].includes(k)), 'round the burning cells: ' + path.join(' '));
  // (7,5) beyond the line: straight along it is 5 steps, round it 7, more than the wolf has, so through it is (and counted)
  assert.ok(b.reachable(W).get('7,5').harm > 0);
  W.s.move = 7;
  assert.equal(b.reachable(W).get('7,5').harm, 0, 'with a step more to spare, round it');
  // a cell it can reach only through the flames is still reachable, and the harm is counted
  const W2 = unitFromMonster('wolf', 'enemy', { lvl: 12 }), H2 = unitFromChar(hero('h2', 'fighter', 10), 'ally', { controlled: false });
  const b2 = setup([H2], [W2], [[H2, 12, 0], [W2, 2, 5]]);
  const wall = []; for (let z = 0; z < 11; z++) wall.push([4, z]);
  fire(b2, wall, caster);
  turnOf(b2, W2);
  const across = b2.reachable(W2).get('6,5');
  assert.ok(across && across.harm > 0, 'across the wall of fire, with what it costs');
});

test('a wolf on the hunt walks round a line of fire to its prey instead of through it', () => {
  const H = unitFromChar(hero('h', 'fighter', 10), 'ally', { controlled: false });
  const W = unitFromMonster('wolf', 'enemy', { lvl: 12 });
  const b = setup([H], [W], [[H, 8, 5], [W, 2, 5]]);
  fire(b, [[3, 5], [4, 5], [5, 5], [6, 5], [7, 5]], unitFromMonster('imp', 'enemy', { lvl: 12 }));
  turnOf(b, W);
  const hp = W.hp;
  b.runAI(W);
  assert.ok(walked(b, W).length > 0, 'it moved');
  assert.ok(!burned(b, W) && W.hp === hp, 'and took no fire on the way');
  assert.ok(Math.max(Math.abs(W.x - H.x), Math.abs(W.z - H.z)) <= 1, `it reached him: at ${W.x},${W.z}`);
});

test('a unit standing in fire that will still burn at its next turn steps out of it', () => {
  const H = unitFromChar(hero('h', 'fighter', 10), 'ally', { controlled: false });
  const O = unitFromMonster('ogre', 'enemy', { lvl: 12 });
  const b = setup([H], [O], [[H, 11, 9], [O, 5, 5]]);
  const cells = []; for (let x = 4; x <= 6; x++) for (let z = 4; z <= 6; z++) cells.push([x, z]);
  fire(b, cells, unitFromMonster('imp', 'enemy', { lvl: 12 }), 4);
  turnOf(b, O);
  b.runAI(O);
  assert.ok(!b.groundAt(O.x, O.z), `off the burning ground: at ${O.x},${O.z}`);
});

test('what the ground does to each: the fire-proof pay it no mind, the soaked and warded less, holy ground hurts the undead and mends the living of its side', () => {
  const H = unitFromChar(hero('h', 'cleric', 10), 'ally', { controlled: false });
  const imp = unitFromMonster('imp', 'enemy', { lvl: 12 }), sk = unitFromMonster('skeleton', 'enemy', { lvl: 12 }), og = unitFromMonster('ogre', 'enemy', { lvl: 12 });
  const b = setup([H], [imp, sk, og], [[H, 1, 1], [imp, 5, 5], [sk, 7, 7], [og, 9, 9]]);
  fire(b, [[3, 3]], og);
  const g = b.groundAt(3, 3);
  const ogre = b.groundHarm(og, g, true);
  assert.ok(ogre > 8, 'fire hurts an ogre: ' + ogre.toFixed(1));
  if ((imp.resist?.fire ?? 1) <= 0) assert.ok(b.groundHarm(imp, g, true) <= 0, 'an imp drinks fire or shrugs it off');
  og.statuses.push({ id: 'wet', turns: 3 });
  assert.ok(b.groundHarm(og, g, true) < ogre, 'soaked, it burns less');
  b.addGround([[2, 2]], 'holy', 3, H);
  const holy = b.groundAt(2, 2);
  assert.ok(b.groundHarm(sk, holy, false) > 0, 'holy ground burns the skeleton');
  assert.equal(b.groundHarm(sk, holy, true), 0, 'only when its turn begins there, not on stepping in');
  assert.ok(b.groundHarm(H, holy, false) < 0, 'and mends the cleric whose side made it');
  b.addGround([[8, 8]], 'unholy', 3, sk);
  assert.ok(b.groundHarm(H, b.groundAt(8, 8), false) > 0, 'defiled ground withers the living foe');
  assert.ok(b.groundHarm(sk, b.groundAt(8, 8), false) < 0, 'and mends the dead of its side');
});

test('the undead keep off holy ground that will still be there, and the living off defiled ground', () => {
  const H = unitFromChar(hero('h', 'cleric', 10), 'ally', { controlled: false });
  const sk = unitFromMonster('skeleton', 'enemy', { lvl: 12 });
  const b = setup([H], [sk], [[H, 6, 8], [sk, 6, 3]]);
  // holy ground round the cleric, all but one cell beside her
  const cells = []; for (let x = 5; x <= 7; x++) for (let z = 7; z <= 9; z++) if (!(x === 6 && z === 8) && !(x === 7 && z === 9)) cells.push([x, z]);
  b.addGround(cells, 'holy', 4, H);
  turnOf(b, sk);
  const C = b.aiContext(sk);
  const onHoly = b.posValue(sk, { x: 6, z: 7, cost: 4, harm: 0 }, C), clear = b.posValue(sk, { x: 7, z: 9, cost: 6, harm: 0 }, C);
  assert.ok(clear > onHoly + 5, `beside her off the holy ground (${clear.toFixed(1)}) beats on it (${onHoly.toFixed(1)})`);
  // a sanctified cell that burns out before the skeleton's next turn is no worse than any other
  b.ground.get('6,7').until = b.turn + 1;
  assert.ok(Math.abs(b.posValue(sk, { x: 6, z: 7, cost: 4, harm: 0 }, C) - b.posValue(sk, { x: 5, z: 6, cost: 3, harm: 0 }, C)) < 6, 'fading ground counts for little');
});

test('fire that would kill is never walked into, whatever lies beyond it', () => {
  const H = unitFromChar(hero('h', 'mage', 10), 'ally', { controlled: false });
  const O = unitFromMonster('ogre', 'enemy', { lvl: 12 });
  const b = setup([H], [O], [[H, 7, 5], [O, 3, 5]]);
  const wall = []; for (let z = 0; z < 11; z++) wall.push([5, z]);
  fire(b, wall, unitFromMonster('imp', 'enemy', { lvl: 30 }), 4);
  O.hp = 8;
  turnOf(b, O);
  b.runAI(O);
  assert.ok(O.alive && !burned(b, O), `the ogre at 8 HP stays its side of the flames (at ${O.x},${O.z})`);
});

test('the player\'s own move takes the safe way round too, and the path stays quick to work out', () => {
  const H = unitFromChar(hero('h', 'fighter', 10), 'ally', { controlled: true });
  const W = unitFromMonster('wolf', 'enemy', { lvl: 12 });
  const b = setup([H], [W], [[H, 2, 5], [W, 12, 10]]);
  fire(b, [[3, 5], [4, 5]], W);
  turnOf(b, H);
  H.s.move = 5;
  assert.ok(b.move(H, 5, 5)); // 3 steps through the fire, 5 round it
  assert.ok(!burned(b, H) && !walked(b, H).some(([x, z]) => z === 5 && x >= 3 && x <= 4), 'it went round: ' + walked(b, H).join(' '));
  // a wide field strewn with fire and thorns, a long move
  const big = (w = 40, h = 40) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
  const F = unitFromMonster('wolf', 'enemy', { lvl: 12 }), T = unitFromChar(hero('t', 'fighter', 10), 'ally', { controlled: false });
  const bb = new Battle({ grid: big(), seed: 3, allies: [T], enemies: [F], inv: [] });
  F.x = 20; F.z = 20; T.x = 0; T.z = 0; F.s.move = 10;
  const cells = []; for (let i = 0; i < 260; i++) cells.push([(i * 7) % 40, (i * 13) % 40]);
  bb.addGround(cells.slice(0, 160), 'fire', 3, F); bb.addGround(cells.slice(160), 'brambles', 3, F);
  turnOf(bb, F);
  const t0 = performance.now();
  for (let i = 0; i < 20; i++) bb.reachable(F);
  const ms = (performance.now() - t0) / 20;
  assert.ok(ms < 40, `reachable over a 40×40 field with a move of 10: ${ms.toFixed(1)} ms`);
});
