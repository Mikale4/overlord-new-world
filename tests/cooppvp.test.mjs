// Fighting other players (game/cooppvp.js): who struck first, how the end reads on each side, and a fight between two
// players' parties playing out the same on both games, with either side able to run.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, unitFromChar } from '../js/rpg/combat.js';
import { newCharacter, addClassLevel, gainXP } from '../js/rpg/character.js';
import { startingKit } from '../js/data/kits.js';
import { CoopBattle, battleHash } from '../js/game/coopbattle.js';
import { selfDefence, lossOf, pvpOutcome, STRUCK_MS } from '../js/game/cooppvp.js';

const flatGrid = (w = 13, h = 11) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const hero = (cls, lvl, name) => {
  const c = newCharacter({ name, race: 'human', cls, equip: startingKit('human', cls).equip, attrs: { str: 14, dex: 14, con: 14, int: 14, wis: 14, cha: 10 } });
  for (let i = 1; i < lvl; i++) { gainXP(c, 1e6); addClassLevel(c, cls); }
  c.pendingLevels = 0;
  return c;
};
const link = (me) => ({ meKey: me, on: () => {}, listen: () => {}, send: () => {}, party: { others: () => [] }, ticks: [], tags: [], menu: [] });
const game = () => ({ S: { inv: [], npcs: {}, companions: {}, player: null }, coop: null, battleView: {}, ui: { toast() {} }, journal() {}, mode: 'explore' });

// A attacks B: A's party is the near side ('ally'), B's the far side ('enemy'), each moved by its own player
function duel(seed = 5) {
  const a = unitFromChar(hero('fighter', 5, 'Ava'), 'ally', { controlled: true, uid: 'A~player' });
  const am = unitFromChar(hero('mage', 5, 'Mir'), 'ally', { controlled: false, uid: 'A~mir' });
  const b = unitFromChar(hero('cleric', 5, 'Bo'), 'enemy', { controlled: true, uid: 'B~player' });
  const bm = unitFromChar(hero('fighter', 5, 'Kel'), 'enemy', { controlled: false, uid: 'B~kel' });
  a.owner = am.owner = 'A'; b.owner = bm.owner = 'B';
  const bt = new Battle({ grid: flatGrid(), seed, allies: [a, am], enemies: [b, bm], inv: [], placement: { anchor: { x: 6, z: 2 }, dir: { x: 0, z: 1 } } });
  bt.shared = true; bt.invs = { A: [{ id: 'potion_minor', n: 1 }], B: [{ id: 'potion_minor', n: 2 }] };
  bt.coop = { bid: 'A:9', owner: 'A', players: ['A', 'B'], n: 0, taken: new Set(), auto: new Set(), watchers: [] };
  bt.meta = { coopPvp: true, pvpAtk: 'A', pvpDef: 'B', pvpTown: false, pvpFirst: false };
  return bt;
}
const step = (bt) => { const u = bt.next(); if (!u) return false; bt.runAI(u); bt.events.length = 0; return true; };

test('who struck first: someone who attacked you in the last half hour can be fought back for nothing', () => {
  const now = 1e9;
  assert.equal(selfDefence({ B: now - 60000 }, 'B', now), true);
  assert.equal(selfDefence({ B: now - STRUCK_MS - 1 }, 'B', now), false, 'not after half an hour');
  assert.equal(selfDefence({ C: now }, 'B', now), false, 'only the one who attacked you');
  assert.equal(selfDefence(undefined, 'B', now), false);
  assert.equal(lossOf(true), 'ko');
  assert.equal(lossOf(false), 'death');
});

test('the end of a fight between players reads the right way round on each side', () => {
  const meta = { pvpAtk: 'A', pvpDef: 'B', pvpTown: true };
  assert.deepEqual(pvpOutcome(meta, 'A', 'victory'), { role: 'atk', won: true, lost: false, other: 'B', town: true });
  assert.deepEqual(pvpOutcome(meta, 'B', 'victory'), { role: 'def', won: false, lost: true, other: 'A', town: true }, "the attacker's victory is the defender's defeat");
  assert.deepEqual(pvpOutcome(meta, 'B', 'defeat'), { role: 'def', won: true, lost: false, other: 'A', town: true });
  const fled = pvpOutcome(meta, 'A', 'fled');
  assert.equal(fled.won || fled.lost, false, 'running ends it with nobody beaten');
  assert.equal(pvpOutcome(meta, 'C', 'victory'), null, 'someone else');
});

test('a fight between two players plays out the same on both games, to the end', () => {
  const own = duel();
  own.events.length = 0;
  const copy = new CoopBattle(game(), link('B')).unpack(new CoopBattle(game(), link('A')).pack(own));
  assert.equal(battleHash(copy), battleHash(own));
  assert.deepEqual(copy.units.filter((u) => u.side === 'enemy').map((u) => u.owner), ['B', 'B'], "B's party is the far side, still B's");
  let turns = 0;
  while (own.state === 'active' && turns < 600) {
    step(own); step(copy); turns++;
    assert.equal(battleHash(copy), battleHash(own), `the same after turn ${turns}`);
  }
  assert.ok(['victory', 'defeat'].includes(own.state), 'one side won');
  assert.equal(copy.state, own.state);
});

test('either side can run: the one attacked breaks away and it is over for both', () => {
  const bt = duel();
  const bo = bt.units.find((u) => u.uid === 'B~player');
  assert.equal(bt.alive('enemy').length, 2);
  bt.fleeOne(bo);
  assert.ok(bt.gone.includes('B'));
  assert.ok(bt.units.filter((u) => u.owner === 'B').every((u) => !u.alive && u.left));
  assert.equal(bt.state, 'fled');
  assert.ok(bt.units.filter((u) => u.owner === 'A').every((u) => u.alive), "nothing happened to A's side");
});

test("each player's bag is their own in a fight between players", () => {
  const bt = duel();
  const bo = bt.units.find((u) => u.uid === 'B~player'), a = bt.units.find((u) => u.uid === 'A~player');
  assert.equal(bt.bag(bo).find((s) => s.id === 'potion_minor').n, 2);
  assert.equal(bt.bag(a).find((s) => s.id === 'potion_minor').n, 1);
  assert.ok(bt.sideHolds(bo, 'potion_minor'), 'the far side can use what is in its own bag');
});
