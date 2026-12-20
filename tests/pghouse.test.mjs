// The house's teams on the Ranked Ladder (game/pghouse.js): the made-up teams (every race and class a player can take,
// mixed, but each team with someone to hold the line and someone to heal, every fighter's classes ones its race can
// take), the teams of the story's people, and who is left out of those when they are in your service.
import test from 'node:test';
import assert from 'node:assert/strict';
import { houseRows, houseTeam, genTeam, genLevel, GEN_COUNT, CURATED, HOUSE_VER, houseFaces, houseMonUnits, emptyFor, withIds, growLevels, growCount, growText } from '../js/game/pghouse.js';
import { houseLvl } from '../server/worker.js';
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
    assert.ok(r.name && r.sum.length >= 2 && r.sum.length <= 4, r.id); // never more than four (Sebas and Solution, Frieren and Rimuru: two)
  }
  assert.ok(HOUSE_VER >= 2);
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
  // Sebas and Solution, the two of them (Climb and Brain are the King's blades)
  assert.deepEqual(names(houseTeam('capital_raid')), [MONSTERS.sebas.name, MONSTERS.solution.name].sort());
  // Brain in your service: the King's blades are Gazef and Climb
  const S = { companions: { brain: {} } };
  const kb = houseTeam('kings_blades', S);
  assert.equal(names(kb).length, 2);
  assert.ok(!names(kb).some((n) => /Brain/.test(n)));
  assert.deepEqual(kb.left, ['Brain Unglaus']);
  assert.equal(houseTeam('kings_blades').chars.length + houseTeam('kings_blades').mons.length, 3);
  // the Swords of Darkness, as they fight beside you; Foresight, as they join you
  assert.deepEqual(houseTeam('swords_of_darkness').chars.map((c) => c.name.split(' ')[0]).sort(), ['Dyne', 'Lukrut', 'Ninya', 'Peter']);
  const F = houseTeam('foresight');
  assert.equal(F.chars.length, 4);
  assert.ok(F.chars.every((c) => CH.totalLevel(c) > 1 && Object.keys(c.classes).length));
  // all four of Foresight with you: there is no one left in it to face, and the ladder doesn't match you with it
  const all = { companions: { hekkeran: {}, imina: {}, roberdyck: {}, arche: {} } };
  assert.equal(houseTeam('foresight', all).chars.length, 0);
  assert.ok(houseTeam('foresight', all).empty);
  assert.deepEqual(emptyFor(all), ['foresight']);
  assert.deepEqual(withIds(all).sort(), ['arche', 'hekkeran', 'imina', 'roberdyck']);
  assert.ok(!houseTeam('foresight').empty);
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

test('the teams added later: the lizardmen, the Pleiades, Frieren and Rimuru, Ainz\'s, Jaldabaoth\'s, Shalltear\'s and Blue Rose', () => {
  const names = (T) => [...T.mons.map((m) => m.name), ...T.chars.map((c) => c.name)].sort();
  const Lz = houseTeam('lizardmen');
  assert.deepEqual(names(Lz), ['Crusch Lulu', 'Shasryu Shasha', 'Zaryusu Shasha', 'Zenberu Gugu']);
  assert.ok(Lz.chars.find((c) => c.name === 'Crusch Lulu').classes.druid, 'Crusch fights as a druid');
  assert.ok(Lz.chars.find((c) => c.name === 'Shasryu Shasha').classes.warrior);
  const z = houseMonUnits(Lz, 'pgb', 'enemy').find((u) => u.mid === 'zaryusu');
  assert.deepEqual(z.s.extra, ['cold', 6], 'Zaryusu with Frost Pain');
  assert.deepEqual(names(houseTeam('lizardmen', { companions: { zenberu: {} } })), ['Crusch Lulu', 'Shasryu Shasha', 'Zaryusu Shasha']);
  assert.deepEqual(houseTeam('pleiades').mons.map((m) => m.mid), ['yuri', 'lupusregina', 'cz', 'entoma']);
  assert.equal(houseTeam('pleiades').mons[2].name, 'Shizu');
  assert.deepEqual(houseTeam('nazarick').mons.map((m) => m.mid), ['ainz', 'albedo', 'aura', 'mare']);
  assert.deepEqual(houseTeam('jaldabaoth').mons.map((m) => m.mid), ['jaldabaoth', 'evil_lord_wrath', 'evil_lord_envy', 'evil_lord_greed']);
  for (const id of ['aura', 'mare', 'yuri', 'cz', 'evil_lord_wrath', 'evil_lord_envy', 'evil_lord_greed']) assert.ok(MONSTERS[id] && MONSTERS[id].unique, id);
  // Frieren and Rimuru: a duo, each as the game makes them (Frieren at 73, as she starts; Rimuru at 65); less whichever
  // of them has joined you
  const W = houseTeam('wanderers');
  assert.deepEqual(names(W), ['Frieren', 'Rimuru Tempest']);
  for (const c of W.chars) assert.equal(CH.totalLevel(c), c.name === 'Frieren' ? 73 : 65);
  const R = W.chars.find((c) => c.name === 'Rimuru Tempest');
  assert.ok(Object.keys(R.classes).every((k) => k.startsWith('tempest_')) && R.preset === 'rimuru_human');
  assert.ok(R.learned.length > 0, 'Great Sage has fused spells for him');
  assert.deepEqual(names(houseTeam('wanderers', { companions: { rimuru: {} } })), ['Frieren']);
  assert.ok(houseTeam('wanderers', { companions: { rimuru: {}, frieren: {} } }).empty);
  // Shalltear and three of her Vampire Brides: four fighters on the field, each one their own
  const Sh = houseTeam('shalltear');
  assert.deepEqual(Sh.mons.map((m) => m.mid), ['shalltear', 'vampire_bride', 'vampire_bride', 'vampire_bride']);
  const su = houseMonUnits(Sh, 'pgb', 'enemy');
  assert.equal(new Set(su.map((u) => u.uid)).size, 4, 'three brides, three units');
  assert.equal(su[0].lvl, 100);
  // Blue Rose without Evileye: as they fight beside you, with what the story has them carry
  const BR = houseTeam('blue_rose');
  assert.deepEqual(names(BR), ['Gagaran', 'Lakyus Alvein Dale Aindra', 'Tia', 'Tina']);
  assert.ok(!names(BR).includes('Evileye'));
  const by = (n) => BR.chars.find((c) => c.name === n);
  assert.equal(by('Lakyus Alvein Dale Aindra').equip.main, 'kilineiram');
  assert.equal(by('Gagaran').equip.main, 'fel_iron');
  assert.equal(CH.totalLevel(by('Lakyus Alvein Dale Aindra')), 31);
  assert.equal(CH.totalLevel(by('Tia')), 29);
  assert.equal(by('Tia').preset, 'tia');
  // four of the Six Arms; Succulent as himself
  const SA = houseTeam('six_arms');
  assert.deepEqual(SA.mons.map((m) => m.mid), ['zero', 'peshurian', 'succulent', 'davernoch']);
  const au = houseMonUnits(SA, 'pgb', 'enemy');
  assert.equal(new Set(au.map((u) => u.uid)).size, 4);
  assert.equal(au.find((u) => u.mid === 'succulent').model, 'succulent_own');
  // the Eight Fingers' leaders: Zero, and the two division heads the story names, built here (this game's own)
  const EF = houseTeam('eight_fingers');
  assert.deepEqual(names(EF), ['Cocco Doll', 'Hilma Cygnaeus', MONSTERS.zero.name].sort());
  const hilma = EF.chars.find((c) => c.name === 'Hilma Cygnaeus'), cocco = EF.chars.find((c) => c.name === 'Cocco Doll');
  assert.equal(hilma.classes.alchemist, 22);
  assert.equal(cocco.classes.thief, 20);
  assert.equal(hilma.preset, 'hilma');
  assert.equal(houseRows().find((r) => r.id === 'eight_fingers').sum.length, 3);
  // and no house team is ever more than four
  for (const T of CURATED) assert.ok(T.members.length <= 4, T.id);
});

test('a house team comes back stronger every time it is beaten: levels, gear, drills', () => {
  assert.deepEqual(growCount(0), { level: 0, gear: 0, train: 0 });
  assert.deepEqual(growCount(4), { level: 2, gear: 1, train: 1 });
  for (let g = 0; g < 30; g++) {
    assert.equal(growCount(g).level, growLevels(g));
    assert.equal(houseLvl(40, g), Math.min(100, 40 + growLevels(g)), 'the save program reckons the same levels');
  }
  assert.equal(houseLvl(99, 9), 100);
  assert.equal(growText(0), '');
  assert.match(growText(5), /Beaten 5 times.*3 levels higher, 1 round of better gear, 1 week of drills/);
  // a team of characters: each a level higher every second defeat, and better gear
  const T0 = houseTeam('foresight'), T6 = houseTeam('foresight', null, 6);
  T0.chars.forEach((c, i) => assert.equal(CH.totalLevel(T6.chars[i]), CH.totalLevel(c) + 3));
  assert.ok(T6.chars.some((c, i) => JSON.stringify(c.equip) !== JSON.stringify(T0.chars[i].equip)), 'gear made better');
  // the made-up teams too
  const G0 = houseTeam('g02'), G4 = houseTeam('g02', null, 4);
  G0.chars.forEach((c, i) => assert.equal(CH.totalLevel(G4.chars[i]), CH.totalLevel(c) + 2));
  // monsters: levels, then more damage, defence and hit points
  const P0 = houseMonUnits(houseTeam('pleiades'), 'pgb', 'enemy'), P8 = houseMonUnits(houseTeam('pleiades', null, 8), 'pgb', 'enemy');
  P0.forEach((u, i) => { assert.equal(P8[i].lvl, u.lvl + 4); assert.ok(P8[i].maxHp > u.maxHp); });
  // at level 100 a level step is drills instead
  const N8 = houseMonUnits(houseTeam('nazarick', null, 8), 'pgb', 'enemy'), N0 = houseMonUnits(houseTeam('nazarick'), 'pgb', 'enemy');
  N8.forEach((u, i) => { assert.equal(u.lvl, 100); assert.ok(u.maxHp > N0[i].maxHp * 1.2); });
  // the story's own pieces stay as they are
  const L9 = houseTeam('lizardmen', null, 9);
  assert.equal(houseMonUnits(L9, 'pgb', 'enemy')[0].s.extra[0], 'cold');
});
