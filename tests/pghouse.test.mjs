// The house's teams on the Ranked Ladder (game/pghouse.js): the made-up teams (every race and class a player can take,
// mixed, but each team with someone to hold the line and someone to heal, every fighter's classes ones its race can
// take), the teams of the story's people, and who is left out of those when they are in your service.
import test from 'node:test';
import assert from 'node:assert/strict';
import { houseRows, houseTeam, genTeam, genLevel, GEN_COUNT, CURATED, HOUSE_VER, houseFaces, houseMonUnits, emptyFor, withIds, growLevels, growCount, growText } from '../js/game/pghouse.js';
import { houseLvl } from '../server/worker.js';
import { houseOf } from '../js/game/pground.js';
import { CLASSES } from '../js/data/classes.js';
import { RACES } from '../js/data/races.js';
import { ITEMS } from '../js/data/items.js';
import { MONSTERS } from '../js/data/monsters.js';
import { FAMILY } from '../js/data/raceclass.js';
import * as CH from '../js/rpg/character.js';
import { OVERHAUL } from '../js/data/overhaul.js';
import { TREE_CLASSES } from '../js/data/tree.js';

// levels of a trade, by its old name (the class tree's in its place too, with the overhaul on: OVERHAUL=1)
const as = (c, k) => CH.levelsAs(c, k);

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
        if (!CLASSES[k].racial && !CLASSES[k].tree) assert.ok(CH.classAllowed(c.race, k), `${c.race} may not be a ${k}`);
      }
      for (const it of Object.values(c.equip)) if (it) assert.ok(ITEMS[it.split(/[~+]/)[0]] || ITEMS[it], `${c.name}: ${it}`);
      if (c.classes.bard) assert.ok(CH.isBard(c));
      assert.ok(c.hp > 0 && c.hp === CH.derived(c).maxHp, 'fresh');
    }
    const fam = (c, ids) => ids.some((k) => c.classes[k]);
    assert.ok(fam(T.chars[0], OVERHAUL ? ['jb_swordsman', 'jb_warrior', 'jb_knight', 'jb_lancer', 'jb_martial'] : ['fighter', 'warrior', 'samurai', 'monk']), 'the first holds the line');
    assert.ok(fam(T.chars[1], OVERHAUL ? ['jb_cleric', 'jb_druid'] : ['cleric', 'druid', 'shaman']), 'the second heals');
  }
  // the higher ones grow into the higher classes of their work, as a player does
  const T = genTeam(30);
  assert.ok(T.chars.some((c) => Object.keys(c.classes).some((k) => !CLASSES[k].racial && (TREE_CLASSES[k] ? TREE_CLASSES[k].tree.step !== 'base' : CLASSES[k].tier && CLASSES[k].tier !== 'base'))), 'some advanced class at lv 76');
});

test('the story\'s teams: who is in them, and those in your service left out', () => {
  const D = houseTeam('darkness');
  assert.deepEqual([...D.mons.map((m) => m.name), ...D.chars.map((c) => c.name)].sort(), ['Hamsuke', 'Momon', 'Nabe', 'Nfirea Bareare']);
  assert.equal(D.mons.find((m) => m.mid === 'narberal').preset, 'nabe', 'Narberal as Nabe');
  assert.equal(D.chars[0].monster, 'hamsuke', 'Hamsuke in her own body');
  // (owner's choice) Nfirea Bareare, the apothecary they guarded: an alchemist at his level in the world
  const nf = D.chars.find((c) => c.name === 'Nfirea Bareare');
  assert.ok(as(nf, 'alchemist') && CH.totalLevel(nf) === 6 && nf.sex === 'm', JSON.stringify(nf.classes));
  // (owner's rule) dead in your world: Enri Emmot, the girl he loves, takes his place, always: she is under the Sorcerer
  // King's protection, and if a player kills her he raises her again, so her own death does not keep her out
  const noNf = houseTeam('darkness', { flags: {}, companions: {}, npcs: { nfirea: { alive: false } } });
  assert.deepEqual([noNf.mons.length + noNf.chars.length, noNf.fell, noNf.stood], [4, ['Nfirea Bareare'], ['Enri Emmot']]);
  const enri = noNf.chars.find((c) => c.name === 'Enri Emmot');
  assert.ok(enri && enri.sex === 'f' && (OVERHAUL ? enri.classes.jb_lancer : enri.classes.fighter) > 0 && enri.equip.main === 'spear_iron', JSON.stringify(enri?.classes));
  assert.ok(!noNf.empty && withIds({ flags: {}, companions: {}, npcs: { nfirea: { alive: false } } }).includes('nfirea'));
  for (const S of [{ flags: { 'enri.dead': 1 }, companions: {}, npcs: { nfirea: { alive: false }, enri: { alive: false } } }, { flags: {}, companions: { nfirea: {} }, npcs: {} }]) {
    const D2 = houseTeam('darkness', S);
    assert.deepEqual([D2.mons.length + D2.chars.length, D2.stood], [4, ['Enri Emmot']], JSON.stringify(S));
    assert.ok(!withIds(S).includes('enri'), 'Enri is never counted gone');
  }
  assert.deepEqual(houseTeam('darkness', { flags: {}, companions: { nfirea: {} }, npcs: {} }).left, ['Nfirea Bareare']);
  // (owner's rule) once Momon has taken his job he is the Sorcerer King's: killed by a player, he is raised, and stays
  const after = { flags: {}, companions: {}, npcs: { nfirea: { alive: false } }, arcsDone: { herb_trip: 1 } };
  assert.deepEqual([houseTeam('darkness', after).fell, houseTeam('darkness', after).stood, withIds(after).includes('nfirea')], [[], [], false]);
  // and anyone the Tomb is about to raise (rpg/wards.js raising) is not counted dead either
  const raisingL = { flags: { 'hamsuke.dead': 1 }, companions: {}, npcs: {}, t: 10, naz: { wards: { hamsuke: { t: 0, back: 99 } } } };
  assert.ok(houseTeam('darkness', raisingL).mons.length + houseTeam('darkness', raisingL).chars.length === 4);
  // (owner's rule) Hamsuke: Momon tamed her, so she is the Sorcerer King's, and killed by a player she is raised again:
  // still on Darkness. Got to first by you (killed, fled, or taken into your guild): Lupusregina Beta in her place, and
  // then on no other team in your world (not the Pleiades', not a stand-in on Sebas's); dead herself, still there.
  const mem = (T) => [...T.mons.map((m) => m.mid), ...T.chars.map((c) => c.monster || c.name)];
  const W = (flags, comp = {}, npcs = {}) => ({ flags, companions: comp, npcs });
  for (const S of [W({}), W({ 'hamsuke.gone': 1 }), W({ 'hamsuke.gone': 1, 'hamsuke.dead': 1 })]) {
    assert.ok(mem(houseTeam('darkness', S)).includes('hamsuke') && !mem(houseTeam('darkness', S)).includes('lupusregina'), JSON.stringify(S.flags));
    assert.ok(mem(houseTeam('pleiades', S)).includes('lupusregina'));
  }
  const lup = MONSTERS.lupusregina.name;
  const firsts = [[W({ 'hamsuke.dead': 1 }), 'fell'], [W({ 'hamsuke.fled': 1 }), 'never'], [W({ 'hamsuke.player': 1 }), 'never'], [W({ 'hamsuke.player': 1 }, { hamsuke: {} }), 'left'],
    [W({ 'hamsuke.dead': 1 }, {}, { lupusregina: { alive: false } }), 'fell']];
  for (const [S, why] of firsts) {
    const D3 = houseTeam('darkness', S), P = houseTeam('pleiades', S);
    assert.deepEqual([mem(D3).length, mem(D3).includes('lupusregina'), mem(D3).includes('hamsuke'), D3.stood, D3[why]], [4, true, false, [lup], ['Hamsuke']], JSON.stringify(S));
    // (owner's rule) the Pleiades stay four: Solution in Lupusregina's place
    assert.deepEqual([mem(P).length, mem(P).includes('lupusregina'), mem(P).includes('solution'), P.lent, P.stood, P.empty], [4, false, true, [lup], [MONSTERS.solution.name], false]);
    for (let g = 0; g < 16; g++) assert.ok(!mem(houseTeam('capital_raid', { ...S, companions: { ...S.companions, brain: {} } }, g)).includes('lupusregina'), 'never a stand-in on Sebas\'s too');
    assert.ok(withIds(S).includes('hamsuke') && !withIds(S).includes('lupusregina'));
  }
  // a defence from such a world: the challenge comes as that world has it
  const farD = houseOf({ S: null }, { house: 'darkness', with: ['hamsuke'], g: 0 }), farP = houseOf({ S: null }, { house: 'pleiades', with: ['hamsuke'], g: 0 });
  assert.ok(farD.mons.some((m) => m.mid === 'lupusregina') && !farP.mons.some((m) => m.mid === 'lupusregina') && farP.mons.length === 4);
  // Solution not there either (dead in your world): Narberal; neither: three
  const noSol = W({ 'hamsuke.dead': 1 }, {}, { solution: { alive: false } });
  assert.deepEqual(mem(houseTeam('pleiades', noSol)).sort(), ['cz', 'entoma', 'narberal', 'yuri']);
  assert.equal(mem(houseTeam('pleiades', W({ 'hamsuke.dead': 1 }, {}, { solution: { alive: false }, narberal: { alive: false } }))).length, 3);
  assert.equal(houseTeam('darkness', { flags: {}, companions: {}, npcs: { nfirea: { alive: true } } }).chars.length, 2);
  const names = (T) => [...T.mons.map((m) => m.name), ...T.chars.map((c) => c.name)].sort();
  // (owner's choice) Sebas's team: Sebas and Solution, with Brain and Climb, who fought beside him in the capital
  assert.deepEqual(names(houseTeam('capital_raid')), [MONSTERS.sebas.name, MONSTERS.solution.name, 'Brain Unglaus', MONSTERS.climb.name].sort());
  // Brain in your service: not on it; one of the battle maids not already in the team takes his place, picked anew as
  // the team is beaten (the same pick for everyone, from its defeats)
  const S = { companions: { brain: {} } };
  const maids = ['yuri', 'lupusregina', 'narberal', 'cz', 'entoma'], seen = new Set();
  for (let g = 0; g < 24; g++) {
    const kb = houseTeam('capital_raid', S, g);
    assert.equal(kb.chars.length + kb.mons.length, 4);
    assert.ok(!names(kb).some((n) => /Brain/.test(n)));
    assert.deepEqual(kb.left, ['Brain Unglaus']);
    const sub = kb.mons.filter((m) => !['sebas', 'solution', 'climb'].includes(m.mid));
    assert.equal(sub.length, 1);
    assert.ok(maids.includes(sub[0].mid), sub[0].mid);
    assert.deepEqual(kb.stood, [sub[0].name]);
    assert.equal(houseTeam('capital_raid', S, g).mons.find((m) => m.mid === sub[0].mid)?.mid, sub[0].mid, 'the same pick every time');
    seen.add(sub[0].mid);
  }
  assert.ok(seen.size >= 3, 'and not always the same maid');
  assert.ok(!houseTeam('capital_raid', S).empty && !emptyFor(S).includes('capital_raid'));
  // (owner's rule) when the royal capital has fallen in your world, Brain (unless you ever recruited him: Cocytus kills
  // him there in the story) and Climb (killed by Ainz) are gone: two different maids, neither of them Solution
  const late = (flags, comp = {}) => ({ flags: { 'kingdom.fallen': 1, ...flags }, companions: comp, npcs: {} });
  const two = new Set();
  for (let g = 0; g < 16; g++) {
    const T = houseTeam('capital_raid', late({}), g), sub = T.mons.filter((m) => !['sebas', 'solution'].includes(m.mid));
    assert.equal(T.mons.length + T.chars.length, 4);
    assert.ok(!names(T).some((n) => /Brain|Climb/.test(n)));
    assert.deepEqual(T.fell, ['Brain Unglaus', MONSTERS.climb.name]);
    assert.deepEqual(T.left, []);
    assert.equal(sub.length, 2);
    assert.ok(sub.every((m) => maids.includes(m.mid)) && sub[0].mid !== sub[1].mid, sub.map((m) => m.mid).join());
    two.add(sub.map((m) => m.mid).sort().join());
  }
  assert.ok(two.size >= 3, 'not always the same two');
  // ever recruited (released since): Brain lived, only Climb is gone; in your service: with you, and Climb dead
  const rel = houseTeam('capital_raid', late({ 'brain.joined': 1 }));
  assert.ok(names(rel).includes('Brain Unglaus') && !names(rel).includes(MONSTERS.climb.name));
  assert.deepEqual([rel.left, rel.fell, rel.stood.length], [[], [MONSTERS.climb.name], 1]);
  const kept = houseTeam('capital_raid', late({ 'brain.joined': 1 }, { brain: {} }));
  assert.deepEqual([kept.left, kept.fell, kept.stood.length, kept.mons.length + kept.chars.length], [['Brain Unglaus'], [MONSTERS.climb.name], 2, 4]);
  // before the fall nobody is gone; killed in your world, Brain is gone then too
  assert.deepEqual(names(houseTeam('capital_raid', { flags: {}, companions: {}, npcs: {} })), names(houseTeam('capital_raid')));
  assert.deepEqual(houseTeam('capital_raid', { flags: { 'brain.dead': 1 }, companions: {}, npcs: {} }).fell, ['Brain Unglaus']);
  // a defence put up from a world past the fall carries both, so a challenge from this team comes as that world has it
  assert.deepEqual(withIds(late({})).sort(), ['brain', 'climb']);
  const far = houseOf({ S: null }, { house: 'capital_raid', with: withIds(late({})), g: 3 });
  assert.deepEqual(far.mons.map((m) => m.mid).sort(), houseTeam('capital_raid', late({}), 3).mons.map((m) => m.mid).sort());
  // (owner's choice) Gazef and three knights of the Kingdom: human men in heavy plate, with the Knight class
  const kb = houseTeam('kings_blades');
  assert.deepEqual(kb.mons.map((m) => m.mid), ['gazef']);
  assert.equal(kb.chars.length, 3);
  for (const c of kb.chars) {
    assert.ok(c.race === 'human' && c.sex === 'm' && as(c, 'knight') > 0, c.name);
    assert.equal(ITEMS[c.equip.body].wc, 'heavy');
    assert.ok(Math.abs(CH.totalLevel(c) - 32) <= 2);
  }
  assert.ok(houseRows().find((r) => r.id === 'kings_blades').sum.slice(1).every((x) => x.c === 'Knight of the Kingdom'));
  // (owner's rule) Gazef dead in your world (the duel at the Katze Plains: sim/director.js katze): "there is no real
  // leadership" without him, and the team is disbanded
  for (const S of [{ flags: {}, companions: {}, npcs: { gazef: { alive: false } } }, { flags: { 'gazef.dead': 1 }, companions: {}, npcs: {} }]) {
    assert.ok(houseTeam('kings_blades', S).empty && emptyFor(S).includes('kings_blades'), JSON.stringify(S));
  }
  assert.ok(!houseTeam('kings_blades', { flags: {}, companions: {}, npcs: { gazef: { alive: true } } }).empty);
  // (owner's choice) Fluder with a Fog Knight and two soldiers of the Empire; the Four Imperial Knights
  const Fl = houseTeam('fluder');
  assert.deepEqual(Fl.mons.map((m) => m.mid), ['fog_knight']);
  assert.ok(Fl.mons[0].lvl >= 74);
  const fl = Fl.chars.find((c) => c.name === 'Fluder Paradyne');
  assert.ok(as(fl, 'archmage') === 5 && (OVERHAUL || fl.classes.necromancer) && fl.preset === 'fluder');
  assert.equal(Fl.chars.filter((c) => c !== fl && c.race === 'human' && ITEMS[c.equip.body].wc === 'heavy').length, 2);
  assert.ok(houseTeam('fluder', null, 40).mons[0].lvl > 74, 'the Fog Knight only gets higher');
  assert.ok(!Object.keys(houseTeam('fluder', null, 30).chars.find((c) => c.name === 'Fluder Paradyne').classes).some((k) => FAMILY[k] === 'martial'), 'Fluder grows as a caster (while a caster\'s class is left to him)');
  assert.deepEqual(names(houseTeam('four_knights')), ['Baziwood Peshmel', 'Leinas Rockbruise', 'Nazami Enec', 'Nimble Arc Dale Anoch']);
  for (const c of houseTeam('four_knights').chars) assert.ok(c.preset && ITEMS[c.equip.body].wc === 'heavy' && CH.totalLevel(c) >= 27 && c.attrPoints === 0, c.name);
  assert.equal(houseTeam('four_knights').chars.find((c) => c.name === 'Leinas Rockbruise').sex, 'f');
  // Nazami Enec, "the Unassailable": a great shield in each hand and no blade (he strikes with them: Shield Bash, a
  // Fighter's skill); killed by Mare at the Imperial Palace (sim/director.js palace_visit), and the Four are three
  const nz = houseTeam('four_knights').chars.find((c) => c.name === 'Nazami Enec');
  assert.ok(!nz.equip.main && nz.equip.off.startsWith('tower_shield') && nz.preset === 'nazami' && (OVERHAUL ? as(nz, 'knight') : nz.classes.fighter) >= 4, JSON.stringify(nz.equip));
  const FK = houseTeam('four_knights', { flags: { 'nazami.dead': 1 }, companions: {}, npcs: {} });
  assert.deepEqual([FK.chars.length, FK.fell, FK.stood, FK.empty], [3, ['Nazami Enec'], [], false]);
  // the Swords of Darkness, as they fight beside you; Foresight, as they join you
  assert.deepEqual(houseTeam('swords_of_darkness').chars.map((c) => c.name.split(' ')[0]).sort(), ['Dyne', 'Lukrut', 'Ninya', 'Peter']);
  const F = houseTeam('foresight');
  assert.equal(F.chars.length, 4);
  assert.ok(F.chars.every((c) => CH.totalLevel(c) > 1 && Object.keys(c.classes).length));
  // all four of Foresight with you: there is no one left in it to face, and the ladder doesn't match you with it
  const all = { flags: { 'carne.goblins': 1 }, companions: { hekkeran: {}, imina: {}, roberdyck: {}, arche: {} } };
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

test('the teams added later: the lizardmen, the Pleiades, the guests\' parties, Ainz\'s, Jaldabaoth\'s, Shalltear\'s and Blue Rose', () => {
  const names = (T) => [...T.mons.map((m) => m.name), ...T.chars.map((c) => c.name)].sort();
  const Lz = houseTeam('lizardmen');
  assert.deepEqual(names(Lz), ['Crusch Lulu', 'Shasryu Shasha', 'Zaryusu Shasha', 'Zenberu Gugu']);
  assert.ok(Lz.chars.find((c) => c.name === 'Crusch Lulu') && as(Lz.chars.find((c) => c.name === 'Crusch Lulu'), 'druid'), 'Crusch fights as a druid');
  assert.ok(as(Lz.chars.find((c) => c.name === 'Shasryu Shasha'), 'warrior'));
  const z = houseMonUnits(Lz, 'pgb', 'enemy').find((u) => u.mid === 'zaryusu');
  assert.deepEqual(z.s.extra, ['cold', 6], 'Zaryusu with Frost Pain');
  assert.deepEqual(names(houseTeam('lizardmen', { companions: { zenberu: {} } })), ['Crusch Lulu', 'Shasryu Shasha', 'Zaryusu Shasha']);
  assert.deepEqual(houseTeam('pleiades').mons.map((m) => m.mid), ['yuri', 'lupusregina', 'cz', 'entoma']);
  assert.equal(houseTeam('pleiades').mons[2].name, 'Shizu');
  assert.deepEqual(houseTeam('nazarick').mons.map((m) => m.mid), ['ainz', 'albedo', 'aura', 'mare']);
  assert.deepEqual(houseTeam('jaldabaoth').mons.map((m) => m.mid), ['jaldabaoth', 'evil_lord_wrath', 'evil_lord_envy', 'evil_lord_greed']);
  for (const id of ['aura', 'mare', 'yuri', 'cz', 'evil_lord_wrath', 'evil_lord_envy', 'evil_lord_greed']) assert.ok(MONSTERS[id] && MONSTERS[id].unique, id);
  // (owner's rule) every guest leads a party of their own: the guest, as the game makes them, and three adventurers of
  // the house's own at about the guest's level (one to hold the line, one to heal, one more); with the guest in your
  // service the whole party is disbanded (owner's rule: no three adventurers without them), and the ladder skips it
  const LV = { frieren: 73, rimuru: 65, rudeus: 48, trap_trick: 20 }, GN = { frieren: 'Frieren', rimuru: 'Rimuru Tempest', rudeus: 'Rudeus Greyrat', trap_trick: 'Trap Trick' };
  for (const [gid, L] of Object.entries(LV)) {
    const P = houseTeam(`${gid}_party`), g = P.chars.find((c) => c.name === GN[gid]);
    assert.equal(P.chars.length, 4, gid);
    assert.equal(CH.totalLevel(g), L, gid);
    for (const c of P.chars.filter((x) => x !== g)) assert.ok(Math.abs(CH.totalLevel(c) - L) <= 2 && c.id.startsWith('hg_'), `${gid}: ${c.name}`);
    const away = houseTeam(`${gid}_party`, { companions: { [gid]: {} } });
    assert.ok(away.empty && !away.chars.length && !away.mons.length, `${gid}: disbanded`);
    assert.deepEqual(emptyFor({ flags: { 'carne.goblins': 1 }, companions: { [gid]: {} } }), [`${gid}_party`], `${gid}: skipped, and only that party`);
  }
  // a stand-in or a plain member with you never disbands a team: only a leader does
  assert.ok(!emptyFor({ flags: { 'carne.goblins': 1 }, companions: { brain: {}, arche: {} } }).length);
  assert.ok(!CURATED.some((T) => T.id === 'wanderers'), 'Frieren and Rimuru no longer a duo');
  const R = houseTeam('rimuru_party').chars.find((c) => c.name === 'Rimuru Tempest');
  assert.ok(Object.keys(R.classes).every((k) => (OVERHAUL ? CLASSES[k].only === 'rimuru' : k.startsWith('tempest_'))) && R.preset === 'rimuru_human');
  assert.ok(R.learned.length > 0, 'Great Sage has fused spells for him');
  // the guests grow along their own roads when beaten: Rudeus to his Magic Armor (it answers only to him), Trap Trick
  // along hers, with her deck, umbrella and dress; Frieren in her studies
  const Ru = houseTeam('rudeus_party', null, 30).chars.find((c) => c.name === 'Rudeus Greyrat');
  assert.equal(Ru.id, 'rudeus');
  assert.ok(OVERHAUL ? Ru.classes.ga_armor_pilot > 0 : Ru.classes.engineering === 9 && Ru.classes.mk_pilot > 0);
  const TT = houseTeam('trap_trick_party', null, 20).chars.find((c) => c.name === 'Trap Trick');
  assert.ok(CH.totalLevel(TT) > 20 && Object.keys(TT.classes).every((k) => CLASSES[k].only === 'trap_trick'));
  assert.ok(['tt_deck', 'tt_umbrella', 'tt_dress'].every((it) => Object.values(TT.equip).some((x) => String(x).startsWith(it))));
  const Fr = houseTeam('frieren_party', null, 30).chars.find((c) => c.name === 'Frieren');
  assert.ok(Object.keys(Fr.classes).filter((k) => !Object.keys(houseTeam('frieren_party').chars.find((c) => c.name === 'Frieren').classes).includes(k)).every((k) => CLASSES[k].only === 'frieren' || (OVERHAUL && ['ra_high', 'rb_elf'].includes(k))), 'her new classes are her studies (and, under the class tree, her people\'s)');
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
  // after the Six Arms night (sim/director.js six_arms: Sebas kills four of them and Zero, Succulent is taken) there
  // are no Six Arms left to face, and the Eight Fingers fight on without Zero
  const broken = { flags: { 'sixarms.broken': 1 }, companions: {}, npcs: {} };
  assert.ok(houseTeam('six_arms', broken).empty && emptyFor(broken).includes('six_arms'));
  const EF3 = houseTeam('eight_fingers', broken);
  assert.deepEqual([EF3.mons.length, EF3.chars.length, EF3.fell, EF3.empty], [0, 3, [MONSTERS.zero.name], false]);
  // the Eight Fingers' leaders: Zero, and the two division heads the story names, built here (this game's own)
  const EF = houseTeam('eight_fingers');
  const hilma = EF.chars.find((c) => c.name === 'Hilma Cygnaeus'), cocco = EF.chars.find((c) => c.name === 'Cocco Doll');
  assert.equal(as(hilma, 'alchemist'), 22);
  assert.equal(as(cocco, 'thief'), 20);
  assert.equal(hilma.preset, 'hilma');
  // (owner's choice) and one of their underlings, made up here: a human thief about Cocco Doll's level
  const ul = EF.chars.filter((c) => c !== hilma && c !== cocco);
  assert.equal(ul.length, 1);
  assert.ok(ul[0].id.startsWith('hg_') && ul[0].race === 'human' && as(ul[0], 'thief') > 0 && Math.abs(CH.totalLevel(ul[0]) - 20) <= 2, JSON.stringify(ul[0].classes));
  assert.equal(EF.mons.length + EF.chars.length, 4);
  const efRow = houseRows().find((r) => r.id === 'eight_fingers');
  assert.equal(efRow.sum.length, 4);
  assert.equal(efRow.sum[3].c, 'Of the Eight Fingers');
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

// (owner's choice) Enri's goblin troop: there from the day Enri blows the horn, and Enri's (so the Sorcerer King's):
// killed by a player, a goblin is raised again and stays on the team.
test('Enri\'s goblin troop: only once the horn is blown, four goblins, and a goblin you kill stays on', () => {
  const T = CURATED.find((x) => x.id === 'goblin_troop');
  assert.ok(T && T.members.length === 4);
  const G = houseTeam('goblin_troop');
  assert.deepEqual(G.chars.map((c) => c.name), ['Jugem', 'Kaijali', 'Goblin Archer', 'Goblin Warrior']);
  for (const c of G.chars) { assert.equal(c.race, 'goblin', c.name); assert.ok(CH.totalLevel(c) >= 8 && c.equip.main && c.equip.body, c.name); }
  assert.ok(as(G.chars[1], 'cleric') && as(G.chars[2], 'ranger'), 'Kaijali the cleric, an archer');
  // before the horn (or in a world where it is never blown): no troop
  const before = { flags: {}, companions: {}, npcs: {}, arcsDone: {} };
  assert.ok(houseTeam('goblin_troop', before).empty);
  assert.ok(emptyFor(before).includes('goblin_troop'));
  const after = { flags: { 'carne.goblins': 1 }, companions: {}, npcs: {}, arcsDone: { goblins: 200 }, t: 300 };
  assert.equal(houseTeam('goblin_troop', after).chars.length, 4);
  assert.ok(!emptyFor(after).includes('goblin_troop'));
  // Jugem killed by you: the Tomb will raise him (rpg/wards.js), so he is still the troop's
  const raised = { ...after, npcs: { carne_goblin_0: { alive: false } }, naz: { wards: { carne_goblin_0: { t: 300, back: 330 } } } };
  assert.equal(houseTeam('goblin_troop', raised).chars.length, 4);
  // dead some other way, and not to be raised: he fell
  const dead = { ...after, npcs: { carne_goblin_0: { alive: false } } };
  const D = houseTeam('goblin_troop', dead);
  assert.equal(D.chars.length, 3);
  assert.deepEqual(D.fell, ['Jugem']);
});
