// Making NPCs: who can, what it costs, and what they do once made.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as CR from '../js/rpg/creation.js';
import { newCharacter, addClassLevel, gainXP, invAdd, derived, totalLevel } from '../js/rpg/character.js';

function state(race, cls, lvl = 1, o = {}) {
  const p = newCharacter({ id: 'player', name: 'P', race, cls, isPlayer: true, attrs: o.attrs });
  for (let i = 1; i < lvl; i++) { gainXP(p, 1e6); addClassLevel(p, o.cls2 && i >= lvl / 2 ? o.cls2 : cls); }
  p.pendingLevels = 0; p.xp = o.xp || 0;
  p.hp = derived(p).maxHp; p.mp = derived(p).maxMp; p.karma = o.karma || 0;
  return { player: p, inv: [], coin: o.coin ?? 100000, house: o.house === false ? null : 'carne_h7', houseChest: [], companions: {}, party: [], made: {}, guild: o.guild || null, discovered: {}, t: 0 };
}
const give = (S, list) => { for (const [id, n] of list) invAdd(S.inv, id, n); };
const base = { name: 'Test', sex: 'f', lvl: 1 };

test('each method is open only to the right races and classes', () => {
  const fighter = state('human', 'fighter', 6);
  const open = Object.keys(CR.METHODS).filter((m) => CR.status(fighter, m, { night: true }).ok);
  assert.deepEqual(open, ['apprentice'], 'a plain fighter can only train apprentices');
  assert.ok(CR.status(state('skeleton', 'fighter', 3), 'undead', { night: true }).ok, 'skeletons raise the dead');
  assert.ok(!CR.status(state('skeleton', 'fighter', 3), 'undead', { night: false }).ok, '...but only at night');
  assert.ok(CR.status(state('vampire', 'thief', 4), 'thrall', { night: true }).ok);
  assert.ok(CR.status(state('dwarf', 'fighter', 4), 'golem', {}).ok);
  assert.ok(!CR.status(state('dwarf', 'fighter', 4, { house: false }), 'golem', {}).ok, 'golems need a workshop at home');
  assert.ok(CR.status(state('human', 'ranger', 2), 'tame', { town: false }).ok);
  assert.ok(!CR.status(state('human', 'ranger', 2), 'tame', { town: true }).ok, 'not in town');
  assert.ok(CR.status(state('dark_elf', 'mage', 1), 'tame', {}).ok, 'dark elves tame beasts whatever their class');
  assert.ok(CR.status(state('demon', 'mage', 3), 'pact', {}).ok);
  assert.equal(CR.status(state('angel', 'cleric', 3), 'pact', {}).opts.kind, 'divine');
  assert.ok(CR.status(state('insectoid', 'warrior', 3), 'brood', {}).ok);
  assert.ok(CR.status(state('doppelganger', 'thief', 3), 'mimic', {}).ok);
  assert.ok(!CR.status(state('goblin', 'warrior', 3), 'kin', { pos: { x: 0, z: 0 } }).ok, 'kin must be called at home');
  const mage = state('human', 'mage', 4, { attrs: { str: 8, dex: 12, con: 10, int: 16, wis: 12, cha: 10 } });
  assert.ok(CR.status(mage, 'homunculus', {}).ok);
});

test('prices depend on race and class, and every shortfall is listed', () => {
  const nec = state('human', 'mage', 4, { cls2: 'necromancer', karma: -100 }); nec.player.classes.necromancer = 2;
  const sk = state('skeleton', 'fighter', 4);
  const qn = CR.quote(nec, 'undead', { ...base, type: 'laborer', body: 'skeleton', lvl: 2 }, { night: true });
  const qs = CR.quote(sk, 'undead', { ...base, type: 'laborer', body: 'skeleton', lvl: 2 }, { night: true });
  assert.ok(qn.items[0][1] < qs.items[0][1], 'necromancers need fewer bones');
  assert.ok(qs.karma > qn.karma, 'the undead lose less karma raising their own');
  assert.ok(qn.problems.some((p) => /Bone/.test(p)), 'missing bones are listed');
  const dw = CR.quote(state('dwarf', 'fighter', 6), 'golem', { ...base, type: 'guard', lvl: 3 }, {});
  const mg = CR.quote(state('human', 'mage', 8), 'golem', { ...base, type: 'guard', lvl: 3 }, {});
  assert.ok(dw.items[0][1] < mg.items[0][1] && !dw.mp && mg.mp > 0, 'dwarves build cheaper; mages pay mana too');
  const q = CR.quote(state('human', 'fighter', 6, { coin: 0 }), 'apprentice', { ...base, type: 'guard', race: 'human' }, {});
  assert.ok(q.problems.some((p) => /copper/.test(p)) && q.coin > 500 && q.days > 0 && q.upkeep > 0);
  const bad = CR.quote(state('human', 'fighter', 6), 'apprentice', { ...base, type: 'spy', race: 'human' }, {});
  assert.ok(bad.problems.some((p) => /cannot make/.test(p)), 'fighters cannot train spies');
});

test('creating takes the price and builds a working character', () => {
  const S = state('skeleton', 'fighter', 4);
  give(S, [['bone', 10], ['bone_dust', 10], ['ectoplasm', 2]]);
  const o = { ...base, type: 'fighter', body: 'skeleton', lvl: 2 };
  const q = CR.quote(S, 'undead', o, { night: true });
  assert.deepEqual(q.problems, []);
  const hp = S.player.hp, karma = S.player.karma;
  assert.ok(q.notes.some((n) => /negative energy/.test(n)), 'a skeleton fighter has no mana, so it pays in HP');
  assert.ok(CR.pay(S, q));
  assert.ok(S.player.hp < hp && S.player.karma < karma);
  assert.ok(S.inv.find((x) => x.id === 'bone').n < 10);
  const c = CR.makeChar(S, 'undead', o, q, 'm1');
  assert.equal(totalLevel(c), 2);
  assert.equal(c.monster, 'skeleton', 'fights in its own skeleton body');
  assert.equal(c.race, 'skeleton');
  // a pact binds part of your mana
  const D = state('demon', 'mage', 9);
  give(D, [['gemstone', 5], ['ectoplasm', 5]]);
  const before = derived(D.player).maxMp;
  const pq = CR.quote(D, 'pact', { ...base, type: 'familiar', lvl: 2 }, {});
  assert.deepEqual(pq.problems, []);
  CR.pay(D, pq);
  assert.ok(derived(D.player).maxMp < before, 'max MP is reduced while the pact holds');
  // a doppelganger pays in experience
  const M = state('doppelganger', 'thief', 3, { xp: 100 });
  assert.ok(CR.quote(M, 'mimic', { ...base, type: 'spy', race: 'doppelganger', lvl: 1 }, {}).problems.some((p) => /experience/.test(p)));
  M.player.xp = 400;
  assert.deepEqual(CR.quote(M, 'mimic', { ...base, type: 'spy', race: 'doppelganger', lvl: 1 }, {}).problems, []);
});

test('workers produce, earn and cost upkeep; guards stop thieves', () => {
  const S = state('human', 'fighter', 8);
  const add = (id, job, upkeep = 0, cha = 10) => { S.companions[id] = newCharacter({ id, name: id, race: 'human', cls: 'fighter', attrs: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha } }); S.made[id] = { method: 'apprentice', job, upkeep }; };
  add('a', 'laborer', 5); add('b', 'farmer'); add('c', 'merchant', 0, 16); add('d', 'smith'); add('e', 'cook');
  const coin = S.coin;
  let rolls = 0;
  const log = CR.dailyWork(S, { rng: () => ((rolls++ * 0.37) % 1), day: 4 });
  const n = (id) => S.houseChest.find((x) => x.id === id)?.n || 0;
  assert.ok(n('wood') > 0 && n('stone') > 0 && n('wheat') > 0, 'goods stored');
  assert.ok(S.coin > coin, 'the merchant earned more than the upkeep');
  assert.ok(log.length > 0);
  // the smith turns ore into ingots
  const ore = S.houseChest.find((x) => x.id === 'iron_ore'); if (ore) ore.n += 6; else S.houseChest.push({ id: 'iron_ore', n: 6 });
  CR.dailyWork(S, { rng: () => 0.99, day: 5 });
  assert.ok(n('iron_ingot') > 0);
  // a thief comes: with no guard something is stolen, with a strong guard they are caught
  const T = state('human', 'fighter', 8);
  T.houseChest.push({ id: 'gemstone', n: 4 });
  CR.dailyWork(T, { rng: () => 0.05, day: 1 });
  assert.ok((T.houseChest.find((x) => x.id === 'gemstone')?.n || 0) < 4, 'robbed');
  const G = state('human', 'fighter', 8);
  G.houseChest.push({ id: 'gemstone', n: 4 });
  G.companions.g = newCharacter({ id: 'g', name: 'Guard', race: 'human', cls: 'fighter' }); for (let i = 0; i < 5; i++) { gainXP(G.companions.g, 1e6); addClassLevel(G.companions.g, 'fighter'); }
  G.made.g = { method: 'apprentice', job: 'guard', upkeep: 0 };
  const c0 = G.coin;
  const gl = CR.dailyWork(G, { rng: () => 0.05, day: 1 });
  assert.equal(G.houseChest.find((x) => x.id === 'gemstone').n, 4, 'nothing stolen');
  assert.ok(G.coin > c0 && gl.some((l) => /caught/.test(l)));
});

test('capacity grows with level and holdings', () => {
  const a = CR.capacity(state('human', 'fighter', 1, { house: false }));
  const b = CR.capacity(state('human', 'fighter', 10));
  assert.equal(a.max, 1);
  assert.ok(b.max > a.max + 2);
});
