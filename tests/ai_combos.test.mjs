// The battle AI (rpg/battleai.js) plays the combinations: it weighs On Guard by the counters it will draw and avoids
// swinging a many-cut art into a guarding sword master; Taunt is worth more to a fighter who can raise his guard next
// turn; a damage buff is weighed by the big art it will make bigger (Ability Boost now, a boosted Sixfold Slash next
// turn), unless the foe is nearly dead; Flame Blade and a draining weapon count with every blow that lands.
import './old_classes.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import * as CH from '../js/rpg/character.js';
import { STORY_RECRUITS } from '../js/data/story_recruits.js';
import { ABILITIES } from '../js/data/abilities.js';
import { startingKit } from '../js/data/kits.js';

const flatGrid = (w = 13, h = 11) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
// a story recruit as he joins (game.js joinStory), under his own id
function recruit(id, as, extra = []) {
  const R = STORY_RECRUITS[id];
  const c = CH.newCharacter({ fixedKit: true, id: as, name: R.name, race: R.race, sex: R.sex, look: { sex: R.sex } });
  for (const [cls, n] of R.classes) for (let i = 0; i < n; i++) {
    if (!Object.keys(c.classes).length) CH.addClassLevel(c, cls, true); else { c.pendingLevels++; CH.addClassLevel(c, cls); }
  }
  Object.assign(c.equip, R.equip || {});
  for (const a of [...(R.learned || []), ...extra]) if (!c.learned.includes(a)) c.learned.push(a);
  CH.restore(c);
  return c;
}
function hero(id, cls, lvl, learned, equip = {}) {
  const c = CH.newCharacter({ fixedKit: true, id, name: id, race: 'human', cls, equip: { ...startingKit('human', cls).equip, ...equip }, attrs: { str: 16, dex: 14, con: 13, int: 10, wis: 10, cha: 10 } });
  for (let i = 1; i < lvl; i++) { CH.gainXP(c, 1e6); CH.addClassLevel(c, cls); }
  c.pendingLevels = 0; c.learned.push(...learned); CH.restore(c);
  return c;
}
const unit = (c, side) => unitFromChar(c, side, { controlled: false });
function setup(allies, enemies, at) {
  const b = new Battle({ grid: flatGrid(), seed: 5, allies, enemies, inv: [] });
  for (const [u, x, z, fx = 0, fz = 1] of at) { u.x = x; u.z = z; u.fx = fx; u.fz = fz; }
  b.events = [];
  return b;
}
const turnOf = (b, u) => { b.cur = u; u.moved = false; u.acted = false; u.extraMove = 0; };
const acts = (b, u) => b.events.filter((e) => e.type === 'act' && e.uid === u.uid && !e.react);
const arts = (u) => u.abilities.filter((id) => ABILITIES[id]?.power && id !== 'attack');
const ogres = (n) => Array.from({ length: n }, () => { const f = unitFromMonster('ogre', 'enemy', { lvl: 20 }); f.hp = f.maxHp = 900; return f; });

test('Brain, with the ogres he taunted all round him and his arts spent, closes his eyes: Mind\'s Eye for the counters', () => {
  const B = unit(recruit('brain', 'brain', ['minds_eye', 'taunt']), 'ally');
  const fs = ogres(4);
  const b = setup([B], fs, [[B, 6, 5], [fs[0], 6, 6, 0, -1], [fs[1], 5, 5, 1, 0], [fs[2], 7, 5, -1, 0], [fs[3], 6, 4, 0, 1]]);
  for (const f of fs) f.statuses.push({ id: 'taunt', turns: 2, src: B.uid });
  for (const id of arts(B)) B.cds[id] = 2;
  turnOf(b, B);
  assert.equal(b.counterChance(B), 0.35, 'Field: 35% before he raises his guard');
  const C = b.aiContext(B);
  // four ogres swinging at him with an 85% chance to answer each blow that lands: worth far more than a flat 2 HP
  assert.ok(b.guardValue(B, undefined, 1, C) > 20, 'On Guard is worth the counters: ' + b.guardValue(B, undefined, 1, C).toFixed(1));
  b.runAI(B);
  assert.equal(acts(b, B)[0]?.ability, 'minds_eye');
  assert.equal(b.counterChance(B), 0.85, 'Field and On Guard together');
});

test('On Guard is worth more when the foes in reach have been taunted to you than when they could go for the cleric beside you', () => {
  const val = (taunted) => {
    const B = unit(recruit('brain', 'brain', ['minds_eye']), 'ally'), cl = unit(hero('cl', 'cleric', 10, []), 'ally');
    const fs = ogres(2);
    const b = setup([B, cl], fs, [[B, 6, 5], [cl, 7, 5], [fs[0], 6, 6, 0, -1], [fs[1], 7, 6, 0, -1]]);
    if (taunted) for (const f of fs) f.statuses.push({ id: 'taunt', turns: 2, src: B.uid });
    turnOf(b, B);
    return b.guardValue(B, 0.5, 1, b.aiContext(B));
  };
  assert.ok(val(true) > val(false) * 1.4, `taunted ${val(true).toFixed(1)} vs free to choose ${val(false).toFixed(1)}`);
});

test('Taunt is worth more to a sword master whose Mind\'s Eye is ready for next turn than to one whose is cooling down', () => {
  const worth = (cd) => {
    const B = unit(recruit('brain', 'brain', ['minds_eye', 'taunt']), 'ally');
    const [f] = ogres(1);
    const b = setup([B], [f], [[B, 6, 5], [f, 6, 7, 0, -1]]);
    B.cds.minds_eye = cd;
    turnOf(b, B);
    return b.statusValue(B, f, 'taunt', 0.85, 2, undefined, b.aiContext(B), ABILITIES.taunt);
  };
  assert.ok(worth(0) > worth(3) + 2, `Mind's Eye ready: ${worth(0).toFixed(1)}, cooling down: ${worth(3).toFixed(1)}`);
});

test('a swordsman whose Sixfold Slash is back next turn boosts himself first, then cuts; against a dying troll he just strikes', () => {
  const run = (hp) => {
    const U = unit(hero('sw', 'fighter', 12, ['sixfold_slash', 'ability_boost'], { main: 'longsword_steel' }), 'ally');
    const f = unitFromMonster('troll', 'enemy', { lvl: 14 }); f.maxHp = 3000; f.hp = hp;
    const b = setup([U], [f], [[U, 6, 5], [f, 6, 6, 0, -1]]);
    for (const id of arts(U)) U.cds[id] = 3;
    U.cds.sixfold_slash = 1;
    turnOf(b, U);
    b.runAI(U);
    return { b, U, first: acts(b, U)[0]?.ability };
  };
  const { b, U, first } = run(3000);
  assert.equal(first, 'ability_boost');
  assert.ok(b.has(U, 'atk_up'));
  b.events = []; b.startTurn(U); turnOf(b, U);
  b.runAI(U);
  assert.equal(acts(b, U)[0]?.ability, 'sixfold_slash', 'the boosted Sixfold Slash');
  assert.equal(run(25).first, 'attack', 'no turn spent on a buff for a foe one blow from death');
});

test('Flame Blade burns with every blow: worth far more to a sword master with Sixfold Slash, and counted on each of its six cuts', () => {
  const look = (six) => {
    const U = unit(recruit('brain', 'brain', ['enchant_weapon']), 'ally');
    if (!six) U.abilities = U.abilities.filter((id) => id !== 'sixfold_slash');
    U.mp = U.maxMp = 60;
    const f = unitFromMonster('ogre', 'enemy', { lvl: 20 }); f.hp = f.maxHp = 3000;
    const b = setup([U], [f], [[U, 6, 5], [f, 6, 6, 0, -1]]);
    turnOf(b, U);
    return { b, U, f, v: b.lookahead(U, b.aiContext(U))('enchant_weapon') };
  };
  const a = look(true), n = look(false);
  assert.ok(a.v > n.v * 1.3, `with Sixfold ${a.v.toFixed(1)}, without ${n.v.toFixed(1)}`);
  const { b, U, f } = a, six = ABILITIES.sixfold_slash;
  const before = b.expectedDamage(U, f, six, 'sixfold_slash', false);
  U.statuses.push({ id: 'flameblade', turns: 3 });
  const added = b.expectedDamage(U, f, six, 'sixfold_slash', false) - before;
  const land = 6 * b.attackCalc(U, f, six, false).chance / 100, burn = (4 + U.lvl * 0.6) * (f.resist?.fire ?? 1);
  assert.ok(Math.abs(added - land * burn) < 0.5, `six burns' worth: ${added.toFixed(1)} vs ${(land * burn).toFixed(1)}`);
});

test('a foe with Sixfold Slash goes for the fighter who cannot answer, not the sword master On Guard, though he is the more hurt', () => {
  const E = unit(recruit('brain', 'foe'), 'enemy');
  const g = unit(recruit('brain', 'guarding'), 'ally'), p = unit(recruit('brain', 'plain'), 'ally');
  p.s.counter = 0; p.hp = Math.round(p.maxHp * 0.9);
  g.hp = Math.round(g.maxHp * 0.8);
  g.statuses.push({ id: 'guard', turns: 1, value: 0.5 });
  const b = setup([g, p], [E], [[E, 6, 5], [g, 5, 6, 0, -1], [p, 7, 6, 0, -1]]);
  turnOf(b, E);
  // an attack draws one chance at a counter, however many cuts it strikes; the fighter who cannot answer draws none
  const risk = (id, t = g) => { const out = {}; b.expectedDamage(E, t, ABILITIES[id], id, false, out); return out.risk; };
  assert.ok(risk('attack') > 0 && Math.abs(risk('sixfold_slash') - risk('attack')) < 1e-9, `Sixfold ${risk('sixfold_slash').toFixed(1)} vs one blow ${risk('attack').toFixed(1)}`);
  assert.equal(risk('sixfold_slash', p), 0);
  b.runAI(E);
  const hit = acts(b, E)[0];
  assert.ok(hit, 'it struck');
  assert.equal(hit.tuid, 'plain', `${hit.ability} went at ${hit.tuid}`);
});

test('a draining blade is worth its drink to a hurt fighter, and nothing against the undead', () => {
  const U = unit(recruit('brain', 'brain'), 'ally');
  const tr = unitFromMonster('troll', 'enemy', { lvl: 25 }), sk = unitFromMonster('skeleton_warrior', 'enemy', { lvl: 25 });
  tr.hp = tr.maxHp = sk.hp = sk.maxHp = 3000;
  const b = setup([U], [tr, sk], [[U, 6, 5], [tr, 6, 6, 0, -1], [sk, 5, 6, 1, -1]]);
  U.hp = Math.round(U.maxHp * 0.4);
  turnOf(b, U);
  const C = b.aiContext(U);
  const v = (t) => b.actionValue(U, 'attack', ABILITIES.attack, { x: U.x, z: U.z }, t.x, t.z, C);
  const tr0 = v(tr), sk0 = v(sk);
  U.s.drain = 0.15;
  const out = {}; b.expectedDamage(U, tr, ABILITIES.attack, 'attack', false, out);
  // the life it drinks back, weighed as the blow is, by how much the troll matters
  const tf = Math.max(0.5, Math.min(2, 1 + b.threat(U, tr) / 80));
  assert.ok(Math.abs(v(tr) - tr0 - out.strike * 0.15 * 0.8 * tf) < 0.01, `${(v(tr) - tr0).toFixed(2)} vs ${(out.strike * 0.15 * 0.8 * tf).toFixed(2)}`);
  assert.ok(v(tr) > tr0 + 2);
  assert.equal(v(sk), sk0, 'bone has no blood to drink');
});
