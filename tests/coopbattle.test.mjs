// Battles together (game/coopbattle.js): a fight packed on one game and unpacked on another plays out the same on
// both, turn for turn, so every game in a co-op fight shows the same battle; and what it pays is shared out alike.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { newCharacter, addClassLevel, gainXP } from '../js/rpg/character.js';
import { startingKit } from '../js/data/kits.js';
import { CoopBattle, battleHash, packUnit, unpackUnit } from '../js/game/coopbattle.js';

const flatGrid = (w = 13, h = 11) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const hero = (cls, lvl, name) => {
  const c = newCharacter({ name, race: 'human', cls, equip: startingKit('human', cls).equip, attrs: { str: 14, dex: 14, con: 14, int: 14, wis: 14, cha: 10 } });
  for (let i = 1; i < lvl; i++) { gainXP(c, 1e6); addClassLevel(c, cls); }
  c.pendingLevels = 0;
  return c;
};
// a stand-in for the co-op link: enough for CoopBattle to be made and to pack and unpack
const link = (me) => ({ meKey: me, on: () => {}, listen: () => {}, send: () => {}, party: { others: () => [] }, ticks: [], tags: [], menu: [] });
const game = (me, S = {}) => ({ S: { inv: [], npcs: {}, companions: {}, player: null, ...S }, coop: null, battleView: {}, ui: { toast() {} }, journal() {}, mode: 'explore' });

function fight(seed = 77) {
  const a = unitFromChar(hero('fighter', 4, 'Ava'), 'ally', { controlled: true, uid: 'player' });
  const m = unitFromChar(hero('mage', 4, 'Mir'), 'ally', { controlled: false, uid: 'mir' });
  const b2 = unitFromChar(hero('cleric', 4, 'Bo'), 'ally', { controlled: true, uid: 'B~player' });
  a.owner = 'A'; m.owner = 'A'; b2.owner = 'B';
  const foes = [0, 1, 2, 3].map((i) => unitFromMonster(i % 2 ? 'goblin' : 'wolf', 'enemy', { lvl: 4, uid: 'foe' + i }));
  const b = new Battle({ grid: flatGrid(), seed, allies: [a, m, b2], enemies: foes, inv: [{ id: 'potion_minor', n: 2 }], placement: { anchor: { x: 6, z: 2 }, dir: { x: 0, z: 1 } } });
  b.shared = true; b.invs = { A: b.inv, B: [{ id: 'potion_minor', n: 1 }] };
  b.coop = { bid: 'A:1', owner: 'A', players: ['A', 'B'], n: 0, taken: new Set(), auto: new Set(), watchers: [] };
  b.meta = {};
  return b;
}
// Everyone plays on Auto: one whole turn of the fight
function step(b) {
  const u = b.next();
  if (!u) return false;
  b.runAI(u);
  b.events.length = 0;
  return true;
}

test('a fight sent to another game plays out the same there, turn for turn', () => {
  const own = fight(), cb = new CoopBattle(game('B'), link('B'));
  own.events.length = 0;
  const copy = cb.unpack(new CoopBattle(game('A'), link('A')).pack(own));
  assert.equal(battleHash(copy), battleHash(own), 'the same at the start');
  let turns = 0;
  while (own.state === 'active' && turns < 400) {
    step(own); step(copy); turns++;
    assert.equal(battleHash(copy), battleHash(own), `the same after turn ${turns}`);
  }
  assert.notEqual(own.state, 'active', 'the fight ended');
  assert.equal(copy.state, own.state);
  assert.deepEqual(copy.units.map((u) => [u.uid, u.hp, u.alive]), own.units.map((u) => [u.uid, u.hp, u.alive]));
});

test('taken up part way through (joining, or put right after drifting), it goes on the same', () => {
  const own = fight(91);
  own.events.length = 0;
  for (let i = 0; i < 12 && own.state === 'active'; i++) step(own);
  const copy = new CoopBattle(game('B'), link('B')).unpack(new CoopBattle(game('A'), link('A')).pack(own));
  for (let i = 0; i < 300 && own.state === 'active'; i++) { step(own); step(copy); assert.equal(battleHash(copy), battleHash(own), 'turn ' + i); }
  assert.equal(copy.state, own.state);
});

test('those called up in the fight are named alike on every game', () => {
  const own = fight(5);
  own.events.length = 0;
  const copy = new CoopBattle(game('B'), link('B')).unpack(new CoopBattle(game('A'), link('A')).pack(own));
  const mk = () => unitFromMonster('skeleton', 'ally', { lvl: 3, summoner: 'mir', summonTurns: 3 });
  const s1 = mk(), s2 = mk();
  assert.notEqual(s1.uid, s2.uid, 'made with different random names');
  s1.x = 1; s1.z = 1; s2.x = 1; s2.z = 1;
  own.add(s1); copy.add(s2);
  assert.equal(s1.uid, s2.uid);
  assert.equal(s1.owner, 'A', 'and it is its summoner\'s player\'s');
});

test('each player uses their own bag in a fight together', () => {
  const b = fight();
  const a = b.units.find((u) => u.uid === 'player'), bo = b.units.find((u) => u.uid === 'B~player');
  assert.equal(b.bag(a), b.invs.A);
  assert.equal(b.bag(bo), b.invs.B);
});

test('a unit as plain data and back: its sets, and what points into the world left out', () => {
  const u = unitFromMonster('goblin', 'enemy', { lvl: 3, uid: 'g1' });
  u.ent = { body: {} }; u.npcRec = { id: 'n1', name: 'X' };
  const p = packUnit(u);
  assert.ok(!('ent' in p) && p.$npc === 'n1');
  const back = unpackUnit(p, {}, { S: { npcs: { n1: { id: 'n1', name: 'Real' } } } });
  assert.ok(back.traits instanceof Set);
  assert.deepEqual([...back.traits], [...u.traits]);
  assert.equal(back.npcRec.name, 'Real');
});

test('the purse is split evenly, the finds dealt out in turn, and one who broke away gets none', () => {
  const b = fight();
  const res = { coin: 101, items: [['a', 1], ['b', 1], ['c', 2]], state: 'victory' };
  const A = new CoopBattle(game('A'), link('A')).share2(b, res), B = new CoopBattle(game('B'), link('B')).share2(b, res);
  assert.equal(A.coin + B.coin, 101);
  assert.equal(A.coin, 51); assert.equal(B.coin, 50);
  assert.deepEqual(A.items.map((x) => x[0]), ['a', 'c']);
  assert.deepEqual(B.items.map((x) => x[0]), ['b']);
  b.gone = ['B'];
  assert.equal(new CoopBattle(game('A'), link('A')).share2(b, res).coin, 101, 'B broke away: A takes it all');
});

test('breaking away from a fight together takes only your own people out of it', () => {
  const b = fight();
  const bo = b.units.find((u) => u.uid === 'B~player');
  b.fleeOne(bo);
  assert.ok(b.gone.includes('B'));
  assert.ok(!bo.alive && bo.left);
  assert.equal(b.state, 'active', 'the fight goes on for A');
  assert.ok(b.units.filter((u) => u.owner === 'A').every((u) => u.alive));
});

test('afterwards your real character takes what the fight did to the copy it played with', () => {
  const real = hero('cleric', 4, 'Bo');
  real.id = 'player';
  const inv = [{ id: 'potion_minor', n: 3 }, { id: 'rope', n: 1 }];
  const g = game('B', { player: real, inv });
  const own = fight();
  own.invs.B = [{ id: 'potion_minor', n: 3 }];
  const b = new CoopBattle(g, link('B')).unpack(new CoopBattle(game('A'), link('A')).pack(own));
  const u = b.units.find((x) => x.uid === 'B~player');
  b.invs.B[0].n = 1; // two potions drunk
  new CoopBattle(g, link('B')).settle(b);
  assert.equal(inv.find((s) => s.id === 'potion_minor').n, 1);
  assert.equal(inv.find((s) => s.id === 'rope').n, 1, 'what the fight could not use is untouched');
  assert.equal(u.ref, real, 'the unit now points at the real character');
});

test('a party member brings their commissioned adventurers into a fight together, unless the foe is too much for them', () => {
  const cb = new CoopBattle(game('A', { npcs: { hireling: { id: 'hireling', name: 'Hal' } } }), link('A'));
  const me = hero('fighter', 3, 'Bo'); me.isPlayer = true;
  const sword = unitFromChar(hero('warrior', 6, 'Hal'), 'ally', { controlled: false }).ref;
  const J = { key: 'B', av: { x: 3, z: 4, f: [{ id: 'hireling', x: 5, z: 6 }] }, kit: { chars: [me], bag: [], helpers: [{ id: 'hireling', ref: sword, hired: 1, caution: 4, lvl: 6 }] } };
  const at = (x, z) => ({ x, z });
  const weak = cb.unitsFor(J, {}, at, 'ally', [{ lvl: 3 }]);
  assert.deepEqual(weak.map((u) => u.uid), ['B~player', 'B~hireling']);
  const h = weak[1];
  assert.equal(h.owner, 'B'); assert.equal(h.hired, true); assert.equal(h.controlled, false, 'they fight on their own judgement');
  assert.equal(h.npcRec.id, 'hireling'); assert.deepEqual(h.hint, { x: 5, z: 6 }, 'from where they stood');
  assert.deepEqual(cb.unitsFor(J, {}, at, 'ally', [{ lvl: 12 }]).map((u) => u.uid), ['B~player'], 'too much for them: they stand aside');
  assert.deepEqual(cb.unitsFor(J, {}, at, 'enemy').map((u) => u.uid), ['B~player'], 'never in a fight between players');
});
