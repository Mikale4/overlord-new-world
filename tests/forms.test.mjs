// The Guardians' other forms (render/guardians.js), and where everyone sleeps (sim/npcs.js sleepPlaces).
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, unitFromMonster, unitFromChar } from '../js/rpg/combat.js';
import { newCharacter } from '../js/rpg/character.js';
import { World } from '../js/world/world.js';
import { buildRoster, sleepPlaces, resolveAnchor } from '../js/sim/npcs.js';
import { B } from '../js/data/blocks.js';

const flatGrid = (w = 13, h = 11) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const FRENZY = { at: 0.6, model: 'shalltear_true', label: 'Blood Frenzy', boost: { dmg: 1.35, move: 1, drain: 0.25 } };

test('Blood Frenzy: hurt Shalltear past the mark and she becomes the True Vampire, once', () => {
  const me = unitFromChar(newCharacter({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 } }), 'ally');
  const st = unitFromMonster('shalltear', 'enemy', { morph: FRENZY });
  const b = new Battle({ grid: flatGrid(), seed: 3, allies: [me], enemies: [st] });
  assert.equal(st.model, 'shalltear', 'the ball gown');
  const dmg = st.s.dmg.slice(), move = st.s.move;
  b.damage(st, Math.round(st.maxHp * 0.2), 'true', me);
  assert.ok(!st.morphed, 'not yet');
  b.damage(st, Math.round(st.maxHp * 0.25), 'true', me);
  assert.ok(st.morphed && st.alive);
  assert.equal(st.model, 'shalltear_true');
  assert.ok(st.s.dmg[0] > dmg[0] && st.s.move === move + 1 && st.s.drain >= 0.25, 'harder, faster, and every blow feeds her');
  const ev = b.events.filter((e) => e.type === 'morph');
  assert.equal(ev.length, 1);
  assert.equal(ev[0].label, 'Blood Frenzy');
  b.damage(st, 5, 'true', me);
  assert.equal(b.events.filter((e) => e.type === 'morph').length, 1, 'only once');
  // the watch's Shalltear wears her armour, and has no frenzy to fall into
  const w = unitFromMonster('shalltear', 'enemy', { lvl: 100, model: 'shalltear_armor' });
  assert.equal(w.model, 'shalltear_armor');
  assert.equal(w.morph, null);
});

const world = new World({});
const R = buildRoster(world.plan);
const at = (p) => `${p.x},${p.y},${p.z}`;

const free = (x, y, z) => !world.isSolid(x, y, z) && !world.isSolid(x, y + 1, z) && world.isSolid(x, y - 1, z);
test('nobody sleeps on the floor: a bed each (two at most), or a seat of their own to doze in', () => {
  const sp = sleepPlaces(world.plan, R, null, free), count = {}, seats = {};
  for (const [id, s] of Object.entries(sp)) {
    if (s.bed) {
      assert.equal(world.getBlock(s.bed.x, s.bed.y, s.bed.z), B.BED, `${id}'s bed is a bed`);
      count[at(s.bed)] = (count[at(s.bed)] || 0) + 1;
    } else {
      assert.ok(s.seat, `${id} sleeps somewhere`);
      assert.ok(free(s.seat.x, s.seat.y, s.seat.z), `${id} dozes somewhere a person fits`);
      assert.equal(s.k, 0, `${id} has a seat of their own`);
      assert.ok(!seats[at(s.seat)], `${id} and ${seats[at(s.seat)]} in one seat`); seats[at(s.seat)] = id;
    }
  }
  for (const [k, n] of Object.entries(count)) assert.ok(n <= 2, `three to the bed at ${k}`);
  // the people the bed-less buildings used to leave on the floor
  for (const id of ['way_keeper', 'way_trav_0', 'way_trav_1', 'innkeeper_copper', 'smith_er', 'priest_er', 'ainzach', 'panasolei']) assert.ok(sp[id]?.bed, `${id} has a bed`);
  assert.notEqual(at(sp.way_trav_0.bed), at(sp.way_trav_1.bed), 'two strangers at the Waystation take a room each');
  assert.notEqual(at(sp.way_trav_0.bed), at(sp.way_keeper.bed), 'not the innkeeper\'s own bed');
  // and they walk to it: the 'bed' anchor is the place to climb in from
  const n = R.way_trav_0, p = resolveAnchor(world.plan, n, 'bed', 0, sp.way_trav_0);
  assert.deepEqual(p, sp.way_trav_0.stand);
});

test('a room you rent is yours: the guests sleep elsewhere', () => {
  const free = sleepPlaces(world.plan, R), rooms = world.plan.buildings.way_inn.rooms;
  const i = rooms.findIndex((r) => at(r.bed) === at(free.way_trav_0.bed));
  assert.ok(i >= 0, 'a guest is in one of the rooms');
  const rent = sleepPlaces(world.plan, R, { building: 'way_inn', room: i });
  for (const id of ['way_trav_0', 'way_trav_1']) assert.ok(!rent[id].bed || at(rent[id].bed) !== at(rooms[i].bed), `${id} is out of your room`);
});
