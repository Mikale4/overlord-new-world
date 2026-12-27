// The Great Tomb at its full strength (#378): data/tombkits.js (what each of them has, and whose it is) and
// rpg/tombarts.js (Time Reverse, the armour's layers, Counter Arrow and Parry, the Spuit Lance, the Goal of All Life
// Is Death, the cash-shop hourglass).
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, unitFromMonster } from '../js/rpg/combat.js';
import { SUPER_CAP, SUPER_REST, TURN } from '../js/rpg/tombarts.js';
import { ABILITIES, STATUS_NAMES, STATUS_HELP, abilityFacts } from '../js/data/abilities.js';
import { MONSTERS, TOMB_OWN } from '../js/data/monsters.js';
import { TOMB_ABILITIES, TOMB_KITS, TOMB_SUMMONS, TOMB_STATUS_NAMES, CLOCK } from '../js/data/tombkits.js';

const flatGrid = (w = 15, h = 13) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
// one of the Tomb's against n of something big and slow, dist cells off
function fight(mid, foe = 'troll', n = 1, o = {}) {
  const T = unitFromMonster(mid, 'enemy', {}), F = Array.from({ length: n }, (_, i) => unitFromMonster(foe, 'ally', { lvl: o.lvl || 90, uid: 'f' + i }));
  const b = new Battle({ grid: flatGrid(), seed: o.seed || 5, allies: F, enemies: [T], inv: [] });
  T.x = 7; T.z = 6 + (o.dist || 1); F.forEach((u, i) => { u.x = 7 + i; u.z = 6; });
  const said = [], push = b.events.push.bind(b.events);
  b.events.push = (...a) => { said.push(...a); return push(...a); };
  return { b, T, F, f: F[0], said };
}
const always = (b, v) => { b.rng.chance = () => v; };

test('every ability it adds is somebody\'s, has a source, words and facts, and no name twice', () => {
  const held = new Set(Object.values(MONSTERS).flatMap((m) => m.abilities || []));
  for (const [id, a] of Object.entries(TOMB_ABILITIES)) {
    assert.equal(ABILITIES[id], a, `${id} took no other skill's place`);
    assert.ok(['story', 'mftd', 'own'].includes(a.tomb), `${id}: where it is from`);
    assert.ok(held.has(id), `${id} is used by nobody`);
    assert.ok(a.desc.length > 20 && abilityFacts(id).length, id);
    assert.deepEqual(Object.keys(ABILITIES).filter((k) => ABILITIES[k].name === a.name), [id], a.name);
    for (const [s] of [...(a.status || []), ...(a.selfStatus || [])]) assert.ok(STATUS_NAMES[s], `${id}: ${s}`);
    if (a.summon?.id) assert.ok(MONSTERS[a.summon.id], `${id} calls ${a.summon.id}`);
  }
  for (const id of Object.keys(TOMB_KITS)) { assert.ok(MONSTERS[id], id); for (const a of MONSTERS[id].abilities) assert.ok(ABILITIES[a], `${id}: ${a}`); }
  for (const id of Object.keys(TOMB_SUMMONS)) assert.ok(MONSTERS[id].allOut, id);
  for (const s of Object.keys(TOMB_STATUS_NAMES)) assert.ok(STATUS_NAMES[s] && STATUS_HELP[s], s);
});

test('none of them is left with a plain attack: each has strong arts to use, and uses them', () => {
  for (const mid of ['ainz', 'albedo', 'shalltear', 'cocytus', 'aura', 'mare', 'demiurge', 'pandora', 'sebas', 'rubedo']) {
    const { b, T, F } = fight(mid, 'troll', 3, { dist: 3 });
    for (const f of F) { f.maxHp *= 4; f.hp = f.maxHp; }
    let turns = 0, plain = 0; const used = new Set();
    for (let g = 0; g < 200 && turns < 6 && b.state === 'active'; g++) {
      const u = b.next(); if (!u) break;
      b.events.length = 0;
      const mine = []; const p = b.emit; b.emit = (e) => { if (e.type === 'act' && !e.react && e.uid === T.uid) mine.push(e.ability); return p.call(b, e); };
      b.runAI(u); b.emit = p;
      if (u === T) { turns++; for (const id of mine) { used.add(id); if (id === 'attack') plain++; } }
    }
    // (Ainz's Goal of All Life takes even these at a word: his fight may be over by then)
    assert.ok(plain <= 1 && (used.size >= 3 || b.state !== 'active'), `${mid}: ${plain} plain blows, ${[...used]}`);
  }
});

test('Time Reverse: three heavy blows never landed, and mended her; light ones and the fourth do land', () => {
  const { b, T, f, said } = fight('shalltear');
  T.hp = T.maxHp / 2;
  b.damage(T, T.maxHp * 0.05, 'slash', f, {});
  assert.ok(T.hp < T.maxHp / 2, 'a scratch lands');
  for (let i = 0; i < 3; i++) { const h = T.hp; b.damage(T, T.maxHp * 0.12, 'slash', f, {}); assert.ok(T.hp > h, 'mended'); }
  const h = T.hp; b.damage(T, T.maxHp * 0.12, 'slash', f, {});
  assert.ok(T.hp < h, 'the fourth lands');
  assert.equal(said.filter((e) => e.type === 'callout' && e.label === 'Time Reverse').length, 3);
  // a poison ticking is no blow, and an execution is not turned back
  const c = fight('shalltear'); c.b.damage(c.T, 9e9, 'slash', c.f, { dot: true }); assert.ok(!c.T.alive);
});

test('Hermes Trismegistus: three layers, while Albedo wears it', () => {
  const { b, T, f } = fight('albedo');
  assert.ok(T.carries.includes('hermes_trismegistus'));
  for (let i = 0; i < 3; i++) { b.damage(T, 1e6, 'slash', f, {}); assert.equal(T.hp, T.maxHp); }
  b.damage(T, T.maxHp * 0.2, 'slash', f, {}); assert.ok(T.hp < T.maxHp);
  const c = fight('albedo'); c.T.carries = []; c.b.damage(c.T, c.T.maxHp * 0.2, 'slash', c.f, {});
  assert.ok(c.T.hp < c.T.maxHp, 'without the armour, no layers');
});

test('Counter Arrow sends shots back, Parry Missile knocks them aside, Parry turns blows; the forecast says so', () => {
  const s = fight('albedo', 'troll', 1, { dist: 5 }), shot = { ...ABILITIES.attack, kind: 'ranged', range: 8, power: 1, name: 'Shot' };
  assert.deepEqual(s.b.taShotOdds(s.f, s.T, shot, 'x'), TURN);
  always(s.b, true);
  const h = s.f.hp; s.b.resolveOn(s.f, s.T, shot, 'x', false);
  assert.ok(s.f.hp < h && s.T.hp === s.T.maxHp, 'it came back');
  assert.ok(s.said.some((e) => e.type === 'reflect' && /Counter Arrow/.test(e.text)));
  const m = fight('albedo'); always(m.b, true);
  assert.equal(m.b.strike(m.f, m.T, ABILITIES.attack, 'attack', {}), null);
  assert.ok(m.said.some((e) => e.type === 'deflect' && e.label === 'Parry'));
  const F = m.b.forecast(m.f, m.T, 'attack'), notes = JSON.stringify(F);
  assert.match(notes, /Parry/); assert.match(notes, /Hermes Trismegistus/);
  // she cannot turn what she cannot see coming
  m.b.applyStatus(m.f, m.T, 'stun', 1, 2, 0, ABILITIES.attack);
  m.T.statuses = [{ id: 'stun', turns: 2 }]; assert.equal(m.b.taParryOdds(m.f, m.T, ABILITIES.attack, 'attack'), 0);
});

test('the Spuit Lance drinks while she holds it, and stops when it is stolen', () => {
  const { b, T, f } = fight('shalltear');
  assert.ok(T.s.drain >= 0.35);
  assert.ok(unitFromMonster('einherjar', 'enemy', {}).s.drain >= 0.35, 'her double\'s too');
  T.carries = ['spuit_lance']; b.rng.chance = (p) => p !== 0.45; b.steal(f, T);
  assert.ok(!T.carries.length, 'taken'); assert.equal(T.s.drain, 0);
});

test('the Goal of All Life Is Death: the next instant death takes what has no life, once', () => {
  const { b, T, f } = fight('ainz', 'death_knight', 1, { lvl: 70 });
  const g = ABILITIES.grasp_heart;
  assert.equal(b.slayOdds(T, f, g), 0, 'the undead are safe from it');
  b.act(T, 'goal_of_all_life', T.x, T.z);
  assert.ok(!T.acted && b.has(T, 'eclipse'), 'free, and lit');
  assert.ok(b.slayOdds(T, f, g) > 0.5);
  b.act(T, 'grasp_heart', f.x, f.z);
  assert.ok(!b.has(T, 'eclipse'), 'spent'); assert.ok(b.canUse(T, 'goal_of_all_life'), 'once a battle');
});

// (the owner's rule) whoever the instant death it is spent on does not kill has a clock, and dies when it runs out
const lives = (b) => { b.rng.chance = (p) => p >= 1; }; // nothing by chance: every instant death is lived through
const turn = (b, u) => { b.cur = u; b.startTurn(u); if (b.cur === u) b.endTurn(u, true); };
test('the clock: who lives through that death dies its rounds later, on time, whatever their level', () => {
  for (const [id, n] of Object.entries(CLOCK)) {
    const { b, T, f, said } = fight('ainz', 'troll', 1, { dist: 2, lvl: 100 });
    f.maxHp = f.hp = 1e7; f.lvl = 100; lives(b); b.cur = T; T.mp = T.maxMp;
    b.act(T, 'goal_of_all_life', T.x, T.z); T.acted = false;
    b.taClockOn(T, f, id);
    assert.equal(b.stat(f, 'deathclock').turns, n, id);
    f.statuses.push({ id: 'shield', turns: 99, value: 9e9 }, { id: 'fortress', turns: 99 });
    for (let i = 1; i < n; i++) { turn(b, f); assert.ok(f.alive, `${id}: alive after ${i}`); }
    turn(b, f); assert.ok(!f.alive, `${id}: dead after ${n}`);
    assert.deepEqual(said.filter((e) => e.type === 'toll').map((e) => e.left), [n, ...Array.from({ length: n }, (_, i) => n - i), 0], id);
  }
  // the numbers a player reads are the ones it goes by
  const facts = abilityFacts('goal_of_all_life').join(' ');
  for (const [id, n] of Object.entries(CLOCK)) { assert.ok(ABILITIES[id].slay, id); assert.ok(facts.includes(`${ABILITIES[id].name} ${n}`), id); }
  assert.deepEqual(MONSTERS.ainz.abilities.filter((id) => ABILITIES[id].slay).sort(), Object.keys(CLOCK).sort(), 'every instant death he has');
});

// (the owner's rule) "Instant death skills and spells will not cancel those passives": they are set off, and spent
test('what beats dying beats instant death, at once and by the clock: Undying, Intercession, Paradox, Nine Lives, True Immortality', () => {
  for (const how of ['at once', 'by the clock', 'a finishing blow']) {
    const one = (set) => {
      const { b, T, F } = fight('ainz', 'troll', 2, { dist: 2, lvl: 60 }), f = F[0]; set(f, b, F);
      if (how === 'at once') { b.rng.chance = () => true; assert.ok(b.trySlay(T, f, { slay: [1] }, 'death')); }
      else if (how === 'a finishing blow') b.damage(f, f.hp + 999, 'true', T, { execute: true });
      else { b.taClockOn(T, f, 'true_death'); for (let i = 0; i < CLOCK.true_death; i++) turn(b, f); }
      return { b, T, f };
    };
    const again = ({ b, T, f }) => { b.endLife(f, T); return f.alive; };
    assert.ok(!one(() => {}).f.alive, `${how}: an ordinary foe dies`);
    let r = one((f) => { f.undying = 1; f.s.regen = 0; }); // a Death Knight, a Shaman
    assert.ok(r.f.alive && r.f.hp === 1 && r.f.undying === 0 && !b0(r), `${how}: Undying leaves 1 HP, once`); assert.ok(!again(r));
    r = one((f) => { f.statuses.push({ id: 'intercede', turns: 9 }); f.s.regen = 0; }); assert.ok(r.f.alive && r.f.hp === 1, `${how}: Intercession`);
    r = one((f) => { f.passives = [...(f.passives || []), 'paradox']; }); assert.ok(r.f.alive && r.f.paradoxUsed && r.f.garden, `${how}: Paradox`);
    r = one((f, b, F) => { F[1].cat = true; f.catOf = F[1].uid; F[1].passives = ['nine_lives']; }); assert.ok(r.f.alive && r.f.livesUsed && r.f.hp > 1, `${how}: Nine Lives`); assert.ok(!again(r));
    r = one((f) => { f.immortal = 1; f.hp = 5; }); assert.ok(r.f.alive && r.f.risen && r.f.hp === r.f.maxHp, `${how}: True Immortality`); assert.ok(!again(r));
  }
  // no shield, halving or level of harm takes anything off death itself
  const { b, T, f } = fight('ainz', 'troll', 1, { dist: 2, lvl: 60 });
  f.statuses.push({ id: 'shield', turns: 9, value: 9e9 }, { id: 'fortress', turns: 9 }); b.rng.chance = () => true;
  b.trySlay(T, f, { slay: [1] }, 'death'); assert.ok(!f.alive);
});
const b0 = ({ b, f }) => b.has(f, 'deathclock');

test('the clock with the Cry of the Banshee: everyone it reaches, once a battle; without the Goal, nobody', () => {
  const { b, T, F } = fight('ainz', 'troll', 3, { dist: 2, lvl: 100 });
  lives(b); b.cur = T; T.mp = T.maxMp;
  b.act(T, 'cry_of_the_banshee', T.x, T.z);
  assert.ok(F.every((f) => f.alive && !b.has(f, 'deathclock')), 'only a cry');
  T.acted = false; T.cds = {}; T.mp = T.maxMp;
  F[2].worldItem = true;
  b.act(T, 'goal_of_all_life', T.x, T.z); b.act(T, 'cry_of_the_banshee', T.x, T.z);
  assert.deepEqual(F.map((f) => b.has(f, 'deathclock')), [true, true, false], 'not a World Item\'s bearer');
  assert.ok(!b.has(T, 'eclipse')); assert.ok(b.canUse(T, 'goal_of_all_life'), 'once a battle');
  for (let i = 0; i < CLOCK.cry_of_the_banshee; i++) turn(b, F[0]);
  assert.ok(!F[0].alive && F[1].alive, 'each by their own turns');
  // nothing takes it off them but dying: a friend can raise them, and it is gone
  b.wish(F[1]); assert.ok(b.has(F[1], 'deathclock'));
  b.revive(F[1], { revive: 0.5 }, F[0].x, F[0].z);
  assert.ok(F[0].alive && !b.has(F[0], 'deathclock'), 'raised, and free of it');
});

test('Ainz pairs them himself: a party at his feet hears the clock, and does not outlive it', () => {
  let toll = 0, gone = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const { b, T, F, said } = fight('ainz', 'troll', 4, { dist: 3, lvl: 95, seed });
    for (const f of F) f.maxHp = f.hp = 60000;
    for (let g = 0; g < 140 && b.state === 'active' && T.turnsTaken !== 12; g++) { const u = b.next(); if (!u) break; b.events.length = 0; if (u === T) b.runAI(u); else b.endTurn(u, true); }
    if (said.some((e) => e.type === 'toll' && !e.tick && e.left)) toll++;
    if (F.filter((f) => !f.alive).length >= 2) gone++;
  }
  assert.ok(toll >= 5, `the clock in ${toll} of 6`); assert.ok(gone >= 5, `half of them dead in ${gone} of 6`);
});

test('the hourglass gives super-tier magic back, but not before its wait is over; four of those a battle, and no more', () => {
  const { b, T, f } = fight('ainz', 'troll', 1, { dist: 4 });
  f.maxHp = f.hp = 1e7;
  b.cur = T;
  const cast = () => { T.acted = false; T.mp = T.maxMp; T.cds = {}; return b.act(T, 'fallen_down', f.x, f.z); };
  assert.ok(!b.canUse(T, 'fallen_down')); cast();
  assert.equal(b.canUse(T, 'fallen_down'), 'Casting'); b.superStop(T); T.acted = false; assert.ok(b.canUse(T, 'fallen_down'), 'spent');
  T.acted = false; b.act(T, 'cash_hourglass', T.x, T.z);
  T.cds = {}; const r0 = b.round;
  // (#425) never one straight after another, whichever it is: the hourglass does not shorten the wait
  for (const id of ['fallen_down', 'pantheon', 'ia_shub_niggurath', 'creation']) assert.match(String(b.canUse(T, id)), /for 5 more rounds/, id);
  assert.ok(!b.canUse(T, 'reality_slash'), 'the rest of his magic is not held up by it');
  b.round = r0 + SUPER_REST - 1; assert.match(String(b.canUse(T, 'fallen_down')), /for 1 more round$/);
  b.round = r0 + SUPER_REST; assert.ok(!b.canUse(T, 'fallen_down'), 'ready again');
  cast(); assert.equal(T.superCast, 2); assert.ok(!T.casting && !T.hurry, 'the hourglass: at once');
  b.round += SUPER_REST;
  T.superCast = SUPER_CAP; T.uses = {}; T.acted = false;
  assert.match(String(b.canUse(T, 'fallen_down')), /super-tier magic today/);
});

test('left to himself, Ainz never casts super-tier magic twice within the wait, and keeps his hourglass for when it helps (#425)', () => {
  for (let s = 1; s <= 3; s++) {
    const { b, T, f } = fight('ainz', 'troll', 1, { dist: 4, seed: s });
    f.maxHp = f.hp = 1e7; f.immune = [...(f.immune || []), 'death']; // (nor an instant death)
    T.abilities = T.abilities.filter((id) => id !== 'goal_of_all_life' && !(ABILITIES[id]?.slay && !ABILITIES[id].superTier)); // (or a clock would end it before the wait does)
    const at = [], glass = [];
    for (let g = 0; g < 300 && b.state === 'active' && b.round <= 14; g++) {
      const u = b.next(); if (!u) break;
      if (u === T) b.runAI(u); else b.endTurn(u, true);
      for (const e of b.events) if (e.type === 'act' && e.uid === T.uid) { if (ABILITIES[e.ability]?.superTier && !e.gather) at.push(b.round); if (e.ability === 'cash_hourglass') glass.push(b.round); }
      b.events.length = 0;
    }
    assert.ok(at.length >= 2, `he still casts them: rounds ${at}`);
    at.forEach((r, i) => i && assert.ok(r - at[i - 1] >= SUPER_REST, `rounds ${at}`));
    if (glass.length) assert.ok(at.includes(glass[0]), `the hourglass in round ${glass}, the magic in ${at}`);
  }
});

test('mist, worn-down guard against magic, and locked space', () => {
  const hit = (st, o) => { const { b, T, f } = fight('shalltear'); T.uses.time_reverse = 3; if (st) T.statuses.push(st); const h = T.hp; b.damage(T, 400, 'slash', f, o || {}); return h - T.hp; };
  const plain = hit(), mist = { id: 'mist', turns: 2 };
  assert.ok(Math.abs(hit(mist) / plain - 0.25) < 0.02); assert.ok(Math.abs(hit(mist, { spell: true }) / plain - 0.6) < 0.02);
  const { b, T, f } = fight('ainz', 'troll', 1, { dist: 4 }), sp = ABILITIES.true_dark, a = b.attackCalc(T, f, sp, false);
  f.statuses.push({ id: 'mdef_down', turns: 2, value: 0.4 });
  const c = b.attackCalc(T, f, sp, false);
  assert.ok(c.lo * c.mult > a.lo * a.mult);
  T.abilities.push('dimensional_move'); T.cds = {};
  assert.ok(!b.canUse(T, 'dimensional_move')); T.statuses.push({ id: 'dimlock', turns: 2 });
  assert.match(String(b.canUse(T, 'dimensional_move')), /Space/);
});

test('the Tomb\'s own are the strongest there are, and only they were changed', () => {
  for (const id of TOMB_OWN) if (!['victim', 'neuronist'].includes(id)) assert.ok(TOMB_KITS[id], id);
  assert.ok(!MONSTERS.noon_sentinel.abilities.includes('purification_javelin'), 'the javelin is Shalltear\'s');
  assert.equal(ABILITIES.purification_javelin.uses, 3);
});
