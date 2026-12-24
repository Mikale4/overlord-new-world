// The class overhaul's eight new weapon kinds (data/newlegends.js), with the switch on: their Legends and World weapons
// pass everything the older ones do (tests/legends.test.mjs and tests/spellooks.test.mjs are run again here), and the
// rules of their eight guardians (rpg/newrules.js) are checked by hand. Their talk, games and whole fights on Auto are
// in tests/bosses.test.mjs, which covers them when it is run with OVERHAUL=1.
import test from 'node:test';
import assert from 'node:assert/strict';
process.env.OVERHAUL = '1';
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const CH = await import('../js/rpg/character.js');
const { ITEMS } = await import('../js/data/items.js');
const { STATUS_NAMES } = await import('../js/data/abilities.js');
const { BOSSES, BOSS_IDS } = await import('../js/data/bosses.js');
const { STORY_RECRUITS } = await import('../js/data/story_recruits.js');
const { RELIC_SITES, LEGEND_KINDS } = await import('../js/data/legends.js');
const { NEW_KINDS, NEW_SPECS } = await import('../js/data/newlegends.js');
await import('./legends.test.mjs');
await import('./spellooks.test.mjs');

const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z));
const flatGrid = (w = 16, h = 16) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
function recruit(id, lv) {
  const R = STORY_RECRUITS[id], c = CH.newCharacter({ id, fixedKit: true, name: R.name, race: R.race, sex: R.sex, look: { sex: R.sex } });
  for (const [cls, n] of R.classes) for (let i = 0; i < n; i++) { if (!Object.keys(c.classes).length) CH.addClassLevel(c, cls, true); else { c.pendingLevels++; CH.addClassLevel(c, cls); } }
  Object.assign(c.equip, R.equip || {});
  const k = Object.keys(c.classes);
  while (CH.totalLevel(c) < lv) { c.pendingLevels++; CH.addClassLevel(c, k[CH.totalLevel(c) % k.length]); }
  CH.restore(c);
  return c;
}
const ofRule = (r) => BOSS_IDS.find((id) => BOSSES[id].rule === r);
// a fight with a rule's guardian, everyone well apart: him in the middle, you along the near edge
function fight(rule, mods = {}) {
  const p = recruit('brain', 85); p.isPlayer = true;
  const allies = [unitFromChar(p, 'ally', { uid: 'player', controlled: false }), unitFromChar(recruit('clementine', 85), 'ally', { controlled: false }), unitFromChar(recruit('hamsuke', 85), 'ally', { controlled: false })];
  const b = new Battle({ grid: flatGrid(), seed: 7, allies, enemies: [unitFromMonster(ofRule(rule), 'enemy', { uid: 'boss' })], inv: [], bossMods: mods });
  const B = b.units.find((u) => u.uid === 'boss'), us = b.units.filter((u) => u.side === 'ally');
  B.x = 8; B.z = 8; us.forEach((u, i) => { u.x = 2 + i * 5; u.z = 1; });
  b.events.length = 0;
  const said = (label) => b.events.some((e) => e.label === label || e.title === label);
  const turn = (u) => { b.events.length = 0; b.skipTurn = false; b.cur = u; b.bqStartTurn(u); return b.skipTurn; };
  const over = (u) => b.bqEndTurn(u);
  return { b, B, us, hero: us[0], said, turn, over };
}

test('the eight new kinds are in the list, each with its site, its guardian and a rule nobody else has', () => {
  assert.equal(NEW_KINDS.length, 8);
  for (const k of NEW_KINDS) assert.ok(LEGEND_KINDS.includes(k), k);
  assert.equal(RELIC_SITES.length, LEGEND_KINDS.length);
  const rules = BOSS_IDS.map((id) => BOSSES[id].rule);
  assert.equal(new Set(rules).size, rules.length);
  assert.equal(NEW_SPECS.length, 32);
  // a caster's kinds give what a caster wants
  for (const [id, stat] of [['held_moment', 'matk'], ['elsewhere_atlas', 'matk'], ['first_morning', 'heal']]) assert.ok(ITEMS[id][stat] > 30, id);
  for (const s of ['decree', 'leaves', 'running', 'tripped', 'heated', 'quenched', 'house']) assert.ok(STATUS_NAMES[s], s);
});

test('the Dawn Regent: whoever breaks the decree pays when their turn ends; two kept running and he has nothing to say', () => {
  const { b, B, us, hero, said, turn, over } = fight('regents_decree');
  assert.equal(turn(B), false);
  assert.ok(B.bqd.decree && b.has(B, 'decree'));
  B.bqd.decree = 'still'; over(B); B.hp = Math.round(B.maxHp * 0.5);
  turn(hero); hero.z += 2; hero.moved = true;
  const hp = hero.hp, bh = B.hp;
  over(hero);
  assert.equal(hp - hero.hp, Math.round(hero.maxHp * 0.14));
  assert.ok(B.hp > bh && said('Decree broken'));
  turn(us[1]); const h1 = us[1].hp; over(us[1]); assert.equal(us[1].hp, h1, 'standing still is free');
  // no magic: a spell breaks it, a sword does not
  turn(B); B.bqd.decree = 'hush'; over(B);
  turn(hero); b.bqUse(hero, 'attack', { kind: 'melee', power: 1 }); const h2 = hero.hp; over(hero); assert.equal(hero.hp, h2);
  turn(us[1]); b.bqUse(us[1], 'x', { kind: 'spell', mp: 10 }); const h3 = us[1].hp; over(us[1]); assert.ok(us[1].hp < h3);
  // kept, and kept again
  assert.equal(turn(B), false); over(B); turn(hero); over(hero);
  assert.equal(turn(B), false); assert.ok(b.has(B, 'def_down'), 'one kept: his guard is down'); over(B); turn(hero); over(hero);
  assert.equal(turn(B), true); assert.ok(said('Nothing to say'));
});

test('the Dawn Regent forbids what you have been doing most', () => {
  const { b, B, hero, turn, over } = fight('regents_decree');
  turn(B); B.bqd.decree = 'peace'; B.bqd.did = {}; over(B);
  for (let i = 0; i < 3; i++) b.bqUse(hero, 'x', { kind: 'spell', mp: 10 });
  turn(B);
  assert.equal(B.bqd.decree, 'hush');
});

test('the Courteous Blade: twice the trouble at arm\'s length for him, and half of what comes from afar turned aside', () => {
  const { b, B, us, hero, turn } = fight('fencing_measure');
  const took = (d) => { hero.x = 8; hero.z = 8 - d; const h = B.hp; b.damage(B, 1000, 'true', hero, {}); return h - B.hp; };
  const near = took(1), mid = took(3), far = took(6);
  assert.ok(near > mid && mid > far, `${near} ${mid} ${far}`);
  assert.ok(Math.abs(far / mid - 0.5) < 0.02 && Math.abs(near / mid - 1.25) < 0.02);
  hero.x = 8; hero.z = 7;
  turn(B);
  assert.ok(cheb(B, hero) >= 2, 'he steps back to his measure');
  for (const u of us) assert.ok(cheb(B, u) >= 2);
});

test('the Leaf-Gatherer: leaves fall on you every turn, a friend brushes them off, and every fourth turn they are gathered', () => {
  const { b, B, us, hero, said, turn, over } = fight('falling_leaves');
  for (let i = 1; i <= 3; i++) { turn(B); over(B); for (const u of us) { turn(u); over(u); } }
  assert.equal(B.bqd.leaves.player, 3);
  // side by side they brush two off each other
  us[1].x = hero.x + 1; us[1].z = hero.z;
  turn(hero); over(hero);
  assert.equal(B.bqd.leaves.player, 2);
  const hp = hero.hp;
  turn(B);
  assert.ok(said('The gathering'));
  assert.equal(hp - hero.hp, Math.round(hero.maxHp * 0.055) * 2);
  assert.equal(B.bqd.leaves.player, 0);
});

test('the Long Runner: faster every turn, and flat on her face when she is held or boxed in', () => {
  const { b, B, us, said, turn, over } = fight('long_run');
  turn(B); const at = { x: B.x, z: B.z }; over(B);
  assert.ok(cheb(B, at) >= 3 && B.bqd.speed === 1, 'she is off again');
  turn(B); over(B); assert.equal(B.bqd.speed, 2);
  B.x = 8; B.z = 8; us[0].x = 7; us[0].z = 8; us[1].x = 9; us[1].z = 8;
  assert.equal(turn(B), true);
  assert.ok(said('Flat on her face') && b.has(B, 'tripped') && B.bqd.speed === 0);
  over(B); assert.ok(B.x === 8 && B.z === 8, 'she does not run while she is down');
  const h = B.hp; b.damage(B, 1000, 'true', us[0], {}); assert.equal(h - B.hp, 1500);
  assert.equal(turn(B), false, 'and then she is up');
  assert.ok(!b.has(B, 'tripped'));
});

test('the White-Heat Smith: three turns to white heat, then the blow, then the quenching; cold cools it and fire hurries it', () => {
  const { b, B, us, hero, said, turn, over } = fight('white_heat');
  turn(B); over(B); assert.equal(B.bqd.heat, 1);
  b.damage(B, 100, 'cold', hero, {}); assert.equal(B.bqd.heat, 0);
  b.damage(B, 100, 'cold', hero, {}); b.damage(B, 100, 'fire', us[1], {}); assert.equal(B.bqd.heat, 1, 'one touch each a turn');
  turn(B); over(B); turn(B); assert.ok(said('White hot')); over(B);
  assert.equal(b.bqMarks().filter((m) => m.type === 'bmark').length, 24);
  hero.x = 8; hero.z = 6; us[1].x = 1; us[1].z = 1;
  const h0 = hero.hp, h1 = us[1].hp;
  assert.equal(turn(B), true);
  assert.ok(said('Strike') && hero.hp < h0 && us[1].hp === h1, 'whoever stayed near is caught');
  const h = B.hp; b.damage(B, 1000, 'true', hero, {}); assert.equal(h - B.hp, 1600, 'quenching, he takes far more');
});

test('the Clockless One goes back to the moment it left, wounds and all, unless one of you is standing in it', () => {
  const { b, B, hero, said, turn, over } = fight('stopped_moment');
  turn(B); const M = B.bqd.held; over(B);
  assert.ok(M && b.bqMarks().some((m) => m.type === 'peak' && m.x === M.x && m.z === M.z));
  const full = B.hp; b.damage(B, 2000, 'true', hero, {});
  const hurt = full - B.hp;
  assert.equal(turn(B), false);
  assert.ok(B.x === M.x && B.z === M.z);
  assert.ok(Math.abs((full - B.hp) - hurt * 0.4) <= 2, 'it takes back six tenths of the harm');
  over(B); turn(B); const M2 = B.bqd.held; over(B);
  hero.x = M2.x; hero.z = M2.z;
  const h = B.hp;
  assert.equal(turn(B), true);
  assert.ok(said('Nowhere to go back to') && B.hp < h);
});

test('the Lost Cartographer: get out of the crease before he folds it, and leave him standing in it', () => {
  const { b, B, us, said, turn, over } = fight('folded_map');
  turn(B); over(B);
  const ax = B.bqd.axis, at = B.bqd.crease;
  assert.ok(us.some((u) => u[ax] === at), 'it runs through one of you');
  assert.ok(Math.abs(B[ax] - at) > 1, 'and not through him, if it can be helped');
  const inIt = us.filter((u) => Math.abs(u[ax] - at) <= 1), out = us.find((u) => !inIt.includes(u)), hp = us.map((u) => u.hp);
  turn(B);
  assert.ok(said('The fold'));
  us.forEach((u, i) => assert.equal(u.hp < hp[i], inIt.includes(u), u.name));
  assert.ok(out && B.bqd.crease == null);
  over(B); turn(B); over(B);
  B[B.bqd.axis] = B.bqd.crease;
  const h = B.hp;
  assert.equal(turn(B), true);
  assert.ok(said('In his own crease') && B.hp < h);
});

test('the Player of Every Part: something new every time wins the house; the same thing twice gets a cabbage', () => {
  const { b, B, hero, said, turn, over } = fight('full_house');
  turn(hero);
  for (const id of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) b.bqUse(hero, id, {});
  assert.equal(B.bqd.cheers, 7);
  b.bqUse(hero, 'g', {});
  assert.ok(said('Boo!') && B.bqd.cheers === 6);
  const hp = hero.hp; over(hero); assert.equal(hp - hero.hp, Math.round(hero.maxHp * 0.07));
  turn(hero); b.bqUse(hero, 'h', {}); b.bqUse(hero, 'i', {}); over(hero);
  assert.ok(said('The house is yours') && b.has(hero, 'atk_up') && B.bqd.cheers === 0);
  turn(B); turn(B);
  assert.ok(said('Steals the scene') && b.has(B, 'atk_up'));
});
