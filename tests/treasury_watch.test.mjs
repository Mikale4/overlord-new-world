// The Treasury of Nazarick against the Tomb's enemy (rpg/treasury.js, game/treasury.js): a watch of four always,
// Pandora's Actor among them; his bargain (a piece a day, chosen with Strength, Dexterity or Charisma at 40); the
// Treasury lost with him; and the Tomb's last answer once its enemy has beaten Albedo: Rubedo and Gargantua, and
// Sebas in his true form in the Tomb and the great cities.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as TR from '../js/rpg/treasury.js';
import * as NZ from '../js/rpg/nazarick.js';
import { MONSTERS, monsterStats } from '../js/data/monsters.js';
import { ABILITIES } from '../js/data/abilities.js';
import { ITEMS } from '../js/data/items.js';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import * as CH from '../js/rpg/character.js';
import { startingKit } from '../js/data/kits.js';
import { DAY, HOUR } from '../js/sim/time.js';

const state = () => { const S = { t: 30 * DAY + 12 * HOUR, player: { equip: {} }, inv: [], arcsDone: {}, flags: {}, factions: {}, npcs: {}, canonGot: {} }; NZ.naz(S); return S; };

test('the watch is always four, Pandora\'s Actor one of them while he lives', () => {
  const S = state();
  for (let d = 0; d < 400; d += 7) {
    const w = TR.treasuryWatch(S, d * DAY + 13 * HOUR);
    assert.equal(w.length, 4, `day ${d}: ${w}`);
    assert.equal(w[0], 'pandora');
    assert.equal(new Set(w).size, 4);
    for (const id of w) assert.ok(TR.WATCH_UNITS[id] && TR.WATCH_LOOKS[id] && TR.WATCH_NAMES[id], id);
  }
  // the dead are replaced, him too
  for (const id of ['pandora', 'shalltear', 'albedo', 'cocytus', 'aura']) NZ.fallen(S, id, S.t);
  const w = TR.treasuryWatch(S, S.t + HOUR);
  assert.equal(w.length, 4);
  assert.ok(!w.includes('pandora') && !w.includes('shalltear') && !w.includes('albedo'));
  // with every Guardian dead, the Pleiades stand it
  for (const id of TR.WATCH_GUARDIANS) NZ.fallen(S, id, S.t);
  assert.deepEqual(TR.treasuryWatch(S, S.t + HOUR).filter((id) => !TR.WATCH_STANDINS.includes(id)), []);
  assert.equal(TR.treasuryWatch(S, S.t + HOUR).length, 4);
});

test('everyone who fights in it has a monster, a model and abilities that exist', () => {
  for (const [mid] of [...Object.values(TR.WATCH_UNITS), ...TR.RELEASE.units, ...TR.SEBAS.units]) {
    const m = MONSTERS[mid];
    assert.ok(m, mid);
    for (const a of m.abilities) assert.ok(ABILITIES[a], `${mid}: ${a}`);
    assert.ok(monsterStats(mid).hp > 0);
  }
  // Rubedo the strongest of them all, as the story says
  const hp = (id) => monsterStats(id).hp * monsterStats(id).atk;
  for (const id of ['ainz', 'albedo', 'shalltear', 'cocytus', 'pandora', 'sebas_dragon', 'gargantua']) assert.ok(hp('rubedo') > hp(id), id);
});

test('the bargain: a piece a day, drawn or chosen, then gold; lost with him for good', () => {
  const S = state();
  assert.ok(!TR.hasPact(S));
  TR.spare(S, S.t);
  assert.ok(TR.hasPact(S) && TR.pactReady(S, S.t));
  const pool = TR.treasurePool(S);
  assert.ok(pool.length > 5 && pool.every((id) => ITEMS[id] && !ITEMS[id].worldItem));
  const r = TR.pactGive(S, S.t, null, () => 0);
  assert.equal(r.id, pool[0]);
  S.inv.push({ id: r.id, n: 1 });
  assert.ok(!TR.pactReady(S, S.t), 'once a day');
  assert.ok(TR.pactReady(S, S.t + DAY));
  const pick = TR.treasurePool(S)[3];
  assert.equal(TR.pactGive(S, S.t + DAY, pick).id, pick, 'chosen');
  assert.ok(!TR.treasurePool(S).includes(r.id), 'not given twice');
  for (const id of TR.treasurePool(S)) S.inv.push({ id, n: 1 });
  assert.deepEqual(TR.pactGive(S, S.t + 2 * DAY), { gold: TR.PACT_GOLD });
  // killed with the Treasury in him
  TR.lose(S, S.t + 3 * DAY);
  assert.ok(TR.treasuryLost(S) && !TR.hasPact(S));
  const N = NZ.naz(S);
  N.stance = 'servant'; N.rank = NZ.RANKS.length - 1; N.favor = 1e6;
  assert.equal(NZ.treasuryGift(S), null, 'no more gifts from a Treasury that is gone');
});

test('Rubedo and Gargantua come once the Tomb\'s enemy has beaten Albedo, and keep coming', () => {
  const S = state(), N = NZ.naz(S);
  TR.albedoBeaten(S, S.t);
  assert.ok(!N.release, 'not while it is not the Tomb\'s enemy');
  N.stance = 'enemy';
  assert.ok(TR.releaseCheck(S, S.t));
  assert.ok(!TR.releaseDue(S, S.t));
  assert.ok(TR.releaseDue(S, S.t + TR.RELEASE_HOURS * HOUR));
  TR.releaseSurvived(S, S.t + 13 * HOUR);
  assert.ok(!TR.releaseDue(S, S.t + 2 * DAY));
  assert.ok(TR.releaseDue(S, S.t + 13 * HOUR + TR.RELEASE_AGAIN));
  NZ.fallen(S, 'rubedo', S.t + 4 * DAY);
  assert.ok(!TR.releaseDue(S, S.t + 4 * DAY + HOUR), 'not while she is dead');
  N.stance = 'neutral';
  assert.ok(!TR.releaseDue(S, S.t + 10 * DAY), 'not once it is no longer the Tomb\'s enemy');
});

test('Sebas looks for the Tomb\'s enemy only in the Tomb and the great cities', () => {
  const S = state(), N = NZ.naz(S);
  N.stance = 'enemy'; TR.albedoBeaten(S, S.t);
  const t = S.t + TR.RELEASE_HOURS * HOUR;
  assert.ok(!TR.sebasHour(S, t, false, () => 0), 'not out on the road');
  assert.ok(!TR.sebasDue(S, t, true));
  assert.ok(TR.sebasHour(S, t, true, () => 0));
  assert.ok(TR.sebasDue(S, t, true) && !TR.sebasDue(S, t, false));
  TR.sebasDone(S, t, true);
  assert.ok(!TR.sebasHour(S, t + DAY, true, () => 0), 'a while after');
  assert.ok(TR.sebasHour(S, t + TR.SEBAS_AGAIN, true, () => 0));
});

// In a fight: the one to be spared is not killed by what lingers on him, nor struck by Auto on its own side.
const flatGrid = (w = 13, h = 11) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
function hero(id, cls, lvl) {
  const c = CH.newCharacter({ fixedKit: true, rollSeed: 7, id, name: id, race: 'human', cls, equip: startingKit('human', cls).equip, attrs: { str: 30, dex: 14, con: 13, int: 10, wis: 10, cha: 10 } });
  for (let i = 1; i < lvl; i++) { CH.gainXP(c, 1e6); CH.addClassLevel(c, cls); }
  c.pendingLevels = 0; CH.restore(c);
  return c;
}

test('Pandora\'s Actor, to be spared: poison and fire leave him standing; Auto goes for the others', () => {
  const a = unitFromChar(hero('w', 'warrior', 60), 'ally', { controlled: false });
  const p = unitFromMonster('pandora', 'enemy', { uid: 'tw_pandora' }), s = unitFromMonster('yuri', 'enemy', { uid: 'tw_yuri' });
  p.spare = 'ally';
  const b = new Battle({ grid: flatGrid(), seed: 3, allies: [a], enemies: [p, s], inv: [] });
  a.x = 6; a.z = 5; p.x = 6; p.z = 6; s.x = 7; s.z = 5;
  b.events = [];
  p.hp = 30;
  b.damage(p, 500, 'poison', null, { dot: true });
  assert.ok(p.alive && p.hp >= 1, 'a lingering hurt does not kill him');
  b.damage(p, 500, 'slash', a, {});
  assert.ok(!p.alive, 'a blow struck at him does');
  // a fresh one: Auto, with both in reach, strikes the other
  const p2 = unitFromMonster('pandora', 'enemy', { uid: 'tw_p2' }), s2 = unitFromMonster('yuri', 'enemy', { uid: 'tw_y2' });
  p2.spare = 'ally';
  const a2 = unitFromChar(hero('w2', 'warrior', 60), 'ally', { controlled: false });
  const b2 = new Battle({ grid: flatGrid(), seed: 4, allies: [a2], enemies: [p2, s2], inv: [] });
  a2.x = 6; a2.z = 5; p2.x = 6; p2.z = 6; s2.x = 7; s2.z = 5;
  b2.events = [];
  const hp0 = p2.hp;
  for (let k = 0; k < 5; k++) { b2.cur = a2; a2.moved = false; a2.acted = false; a2.extraMove = 0; b2.runAI(a2); }
  const hit = b2.events.filter((e) => e.type === 'damage' && e.uid === p2.uid && e.src === a2.uid);
  assert.equal(hit.length, 0, 'not Pandora\'s Actor');
  assert.equal(p2.hp, hp0);
  assert.ok(b2.events.some((e) => e.type === 'damage' && e.uid === s2.uid), 'the other one');
});
