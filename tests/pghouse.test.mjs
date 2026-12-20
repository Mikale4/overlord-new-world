// The house's teams on the Ranked Ladder (game/pghouse.js): the made-up teams (every race and class a player can take,
// mixed, but each team with someone to hold the line and someone to heal, every fighter's classes ones its race can
// take), the teams of the story's people, and who is left out of those when they are in your service.
import test from 'node:test';
import assert from 'node:assert/strict';
import { houseRows, houseTeam, genTeam, genLevel, GEN_COUNT, CURATED, HOUSE_VER, houseFaces, houseMonUnits } from '../js/game/pghouse.js';
import { CLASSES } from '../js/data/classes.js';
import { RACES } from '../js/data/races.js';
import { ITEMS } from '../js/data/items.js';
import { MONSTERS } from '../js/data/monsters.js';
import * as CH from '../js/rpg/character.js';

test('the list the ladder keeps: every team once, the same every time, ids the save program takes', () => {
  const rows = houseRows(), again = houseRows();
  assert.deepEqual(rows, again, 'the same list every time');
  assert.equal(rows.length, GEN_COUNT + CURATED.length);
  assert.equal(new Set(rows.map((r) => r.id)).size, rows.length, 'no id twice');
  for (const r of rows) {
    assert.match(r.id, /^[a-z0-9_]{1,40}$/);
    assert.ok(r.lvl >= 1 && r.lvl <= 100, `${r.id} lv ${r.lvl}`);
    assert.ok(r.name && r.sum.length >= 3 && r.sum.length <= 4, r.id);
  }
  assert.ok(HOUSE_VER >= 1);
  // the made-up teams run from level 5 to level 100
  assert.equal(genLevel(0), 5);
  assert.equal(genLevel(GEN_COUNT - 1), 100);
  // and they are a mix: many races, many kinds of work
  const plans = rows.filter((r) => /^g\d+$/.test(r.id)).flatMap((r) => r.sum.map((s) => s.c));
  const races = new Set(plans.map((c) => c.split(' ')[0])), kinds = new Set(plans.map((c) => c.split(' ').slice(1).join(' ')));
  assert.ok(races.size >= 15, `${races.size} races`);
  assert.ok(kinds.size >= 10, `${kinds.size} classes to begin in`);
});

test('a made-up team: four real fighters, built as a player\'s are, one to hold the line and one to heal', () => {
  for (const n of [0, 12, 30]) {
    const T = genTeam(n), U = genTeam(n);
    assert.equal(JSON.stringify(T.chars), JSON.stringify(U.chars), 'the same team every time');
    assert.equal(T.chars.length, 4);
    const lvl = genLevel(n);
    for (const c of T.chars) {
      assert.ok(RACES[c.race], c.race);
      assert.ok(Math.abs(CH.totalLevel(c) - lvl) <= 2, `${c.name} lv ${CH.totalLevel(c)} in a lv ${lvl} team`);
      assert.equal(c.pendingLevels, 0, 'every level chosen');
      for (const k of Object.keys(c.classes)) {
        assert.ok(CLASSES[k], k);
        assert.ok(!CLASSES[k].only && !CLASSES[k].tempest && CLASSES[k].tier !== 'world' && k !== 'spiritualist', `${c.name}: ${k}`);
        if (!CLASSES[k].racial) assert.ok(CH.classAllowed(c.race, k), `${c.race} may not be a ${k}`);
      }
      for (const it of Object.values(c.equip)) if (it) assert.ok(ITEMS[it.split(/[~+]/)[0]] || ITEMS[it], `${c.name}: ${it}`);
      if (c.classes.bard) assert.ok(CH.isBard(c));
      assert.ok(c.hp > 0 && c.hp === CH.derived(c).maxHp, 'fresh');
    }
    const fam = (c, ids) => ids.some((k) => c.classes[k]);
    assert.ok(fam(T.chars[0], ['fighter', 'warrior', 'samurai', 'monk']), 'the first holds the line');
    assert.ok(fam(T.chars[1], ['cleric', 'druid', 'shaman']), 'the second heals');
  }
  // the higher ones grow into the higher classes of their work, as a player does
  const T = genTeam(30);
  assert.ok(T.chars.some((c) => Object.keys(c.classes).some((k) => !CLASSES[k].racial && CLASSES[k].tier && CLASSES[k].tier !== 'base')), 'some advanced class at lv 76');
});

test('the story\'s teams: who is in them, and those in your service left out', () => {
  const D = houseTeam('darkness');
  assert.deepEqual([...D.mons.map((m) => m.name), ...D.chars.map((c) => c.name)].sort(), ['Hamsuke', 'Momon', 'Nabe']);
  assert.equal(D.mons.find((m) => m.mid === 'narberal').preset, 'nabe', 'Narberal as Nabe');
  assert.equal(D.chars[0].monster, 'hamsuke', 'Hamsuke in her own body');
  const names = (T) => [...T.mons.map((m) => m.name), ...T.chars.map((c) => c.name)].sort();
  const raid = houseTeam('capital_raid');
  assert.equal(names(raid).length, 4);
  assert.ok(names(raid).includes(MONSTERS.sebas.name) && names(raid).includes(MONSTERS.solution.name));
  // Brain in your service: Sebas, Solution and Climb, without him; the King's blades are Gazef and Climb
  const S = { companions: { brain: {} } };
  const raid2 = houseTeam('capital_raid', S), kb = houseTeam('kings_blades', S);
  assert.equal(names(raid2).length, 3);
  assert.ok(!names(raid2).some((n) => /Brain/.test(n)));
  assert.deepEqual(raid2.left, ['Brain Unglaus']);
  assert.equal(names(kb).length, 2);
  assert.equal(houseTeam('kings_blades').chars.length + houseTeam('kings_blades').mons.length, 3);
  // the Swords of Darkness, as they fight beside you; Foresight, as they join you
  assert.deepEqual(houseTeam('swords_of_darkness').chars.map((c) => c.name.split(' ')[0]).sort(), ['Dyne', 'Lukrut', 'Ninya', 'Peter']);
  const F = houseTeam('foresight');
  assert.equal(F.chars.length, 4);
  assert.ok(F.chars.every((c) => CH.totalLevel(c) > 1 && Object.keys(c.classes).length));
  // all four of Foresight with you: you face them all the same (a team is never empty)
  const all = { companions: { hekkeran: {}, imina: {}, roberdyck: {}, arche: {} } };
  assert.equal(houseTeam('foresight', all).chars.length, 4);
  // every team builds, and its portraits and monsters come out
  for (const r of houseRows()) {
    if (/^g\d+$/.test(r.id) && +r.id.slice(1) > 3) continue; // the made-up ones are built above
    const T = houseTeam(r.id);
    assert.ok(T, r.id);
    assert.equal(houseFaces(T).length, T.chars.length + T.mons.length);
    for (const u of houseMonUnits(T, 'pgb', 'enemy')) assert.ok(u.maxHp > 0 && u.side === 'enemy' && u.fz === -1);
  }
  assert.equal(houseTeam('g99'), null);
  assert.equal(houseTeam('nobody'), null);
});
