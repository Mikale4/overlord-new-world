// What each race learns in the sixteen base classes that no other race does (data/racekits.js; #389, #392).
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
import { test } from 'node:test';
import assert from 'node:assert/strict';
const { ABILITIES } = await import('../js/data/abilities.js');
const { OPTIONS, RACE_OWN, KIT_ERRORS, treeOptions, KIT_ABILITIES } = await import('../js/data/treekit.js');
const { KIT_RACES, RACE_LINES, NO_KIT, raceSlots, kitRace } = await import('../js/data/racekits.js');
const { TREE_CLASSES } = await import('../js/data/tree.js');
const { RACE_ORDER } = await import('../js/data/races.js');
const CH = await import('../js/rpg/character.js');
// a body with no hands cannot take up the Alchemist's work, so it has none of its own there
const cannot = (race, cls) => !!CH.handsBar({ race, sex: 'm', classes: {} }, cls);
const JOBS = Object.keys(TREE_CLASSES).filter((k) => k.startsWith('jb_'));
const mk = (race, cls, sex = 'm') => CH.newCharacter({ fixedKit: true, name: 'T', sex, race, cls, isPlayer: true, attrs: { str: 14, dex: 14, con: 12, int: 14, wis: 12, cha: 10 } });

test('every race, sixteen classes, four choices each that no other race is offered', () => {
  assert.deepEqual(KIT_ERRORS, []);
  assert.equal(KIT_RACES.length, 36); assert.equal(JOBS.length, 16);
  assert.deepEqual(Object.keys(RACE_LINES).sort(), [...KIT_RACES].sort());
  const seen = new Set();
  for (const race of RACE_ORDER) assert.ok(kitRace(race), `${race} has nothing of its own`);
  for (const race of KIT_RACES) for (const cls of JOBS) {
    assert.equal(cannot(race, cls), !!NO_KIT[cls]?.includes(race), `${race} ${cls}`);
    if (cannot(race, cls)) { assert.equal(RACE_LINES[race][cls], undefined, `${race} ${cls}`); continue; }
    assert.equal(RACE_LINES[race][cls]?.length, 4, `${race} ${cls}`);
    for (const slot of raceSlots(cls)) {
      const { id } = RACE_OWN[race][cls][slot], three = treeOptions(cls, slot, 'f', race), all = OPTIONS[cls].f[slot];
      assert.ok(ABILITIES[id]?.desc && ABILITIES[id].raceOf === race, id);
      assert.ok(!seen.has(id), `${id} twice`); seen.add(id);
      assert.equal(new Set(three).size, 3, `${race} ${cls} ${slot}`);
      assert.deepEqual(three.filter((x) => !all.includes(x)), [id]);
      // a passive stands among passives, a skill among skills
      const kinds = three.map((x) => ABILITIES[x].kind === 'passive');
      assert.ok(kinds.every((k) => k === kinds[0]), `${race} ${cls} ${slot}`);
    }
    for (const slot of Object.keys(OPTIONS[cls].m)) if (!raceSlots(cls).includes(slot)) assert.deepEqual(treeOptions(cls, slot, 'm', race), OPTIONS[cls].m[slot]);
  }
  assert.equal(seen.size, (36 * 16 - 2) * 4);
});
test('no race loses the second blade, Raise Dead, or a healing art at level 1', () => {
  for (const race of KIT_RACES) {
    assert.ok(treeOptions('jb_thief', 's5', 'm', race).includes('two_weapon'), race);
    assert.ok(treeOptions('jb_swordsman', 's7', 'm', race).includes('two_weapon'), race);
    assert.ok(treeOptions('jb_cleric', 's8', 'm', race).includes('raise_dead'), race);
    const first = treeOptions('jb_cleric', 's1', 'm', race);
    assert.ok(first.some((x) => ABILITIES[x].kind === 'heal') && first.some((x) => ABILITIES[x].kind !== 'heal'), race);
  }
});
test('none of a race’s own is another’s with a new name, and no two of the 2,296 do the same', () => {
  const strip = (A) => JSON.stringify(A, (k, v) => (['name', 'look', 'desc', 'by', 'petOf', 'mp', 'sp', 'cd', 'fx', 'made', 'school', 'who', 'kit', 'res', 'raceOf'].includes(k) ? undefined : typeof v === 'number' ? 1 : v));
  const sig = {};
  for (const [id, A] of Object.entries(KIT_ABILITIES)) { if (A.darkOf || A.element || A.petOf) continue; const s = strip(A); if (sig[s] && (A.raceOf || KIT_ABILITIES[sig[s]].raceOf)) assert.fail(`${id} does what ${sig[s]} does`); sig[s] = id; }
});
test('a half-elf learns an elf\u2019s, a hobgoblin a goblin\u2019s, and Hamsuke the magical beast\u2019s', () => {
  assert.equal(kitRace('half_elf'), 'elf'); assert.equal(kitRace('hobgoblin'), 'goblin'); assert.equal(kitRace('magical_beast'), 'magical_beast');
  assert.deepEqual(treeOptions('jb_knight', 's1', 'm', 'half_elf'), treeOptions('jb_knight', 's1', 'm', 'elf'));
});
test('a race can use what is its own: no holy light for the dead and the damned, no weapon for a paw', () => {
  for (const race of KIT_RACES) {
    const c = mk(race, null);
    for (const [cls, of] of Object.entries(RACE_OWN[race])) for (const [slot, { id }] of Object.entries(of)) {
      const f = CH.slotForm(c, cls, id);
      assert.ok(!CH.unfitFor(c, f), `${race} ${cls} ${slot}: ${ABILITIES[f].name} is no use to it`);
      assert.ok(!CH.handsNeed(c, f), `${race} ${cls} ${slot}: ${ABILITIES[f].name} needs hands`);
      assert.ok(CH.slotOptions(c, cls, slot).some((x) => x === id || x === f), `${race} ${cls} ${slot}: ${ABILITIES[f].name} is not offered`);
    }
  }
});
test('a level offers it, taking it teaches it, and another race’s cannot be taken', () => {
  for (const race of KIT_RACES) {
    const c = mk(race, 'jb_ranger'), own = RACE_OWN[race].jb_ranger;
    c.pendingLevels = 2;
    CH.addClassLevel(c, 'jb_ranger', false, (id, o) => o[0]);
    let offered = null;
    CH.addClassLevel(c, 'jb_ranger', false, (id, o) => { offered = o; return own.s2.id; });
    assert.ok(offered.includes(own.s2.id), race);
    assert.ok(CH.knownAbilities(c).some((x) => x === own.s2.id || ABILITIES[x].darkOf === own.s2.id), race);
    assert.ok(CH.derived(c).maxHp > 0);
  }
  const elf = mk('elf', 'jb_ranger'), orcish = RACE_OWN.dwarf.jb_ranger.s1.id;
  elf.rolls['jb_ranger:s1'] = OPTIONS.jb_ranger.m.s1[0]; delete elf.picked;
  assert.equal(CH.chooseSlot(elf, 'jb_ranger', 's1', orcish), false);
});
test('a change of race changes what was the old race’s own, and nothing else', () => {
  const c = mk('elf', 'jb_warrior');
  c.pendingLevels = 14; while (c.pendingLevels) CH.addClassLevel(c, 'jb_warrior', false, (id, o) => o.find((x) => ABILITIES[x].raceOf) || o[0]);
  c.rolls['jb_warrior:s1'] = RACE_OWN.elf.jb_warrior.s1.id; // (level 1's came with the character)
  const was = { ...c.rolls }, own = raceSlots('jb_warrior');
  for (const s of own) assert.equal(was[`jb_warrior:${s}`], RACE_OWN.elf.jb_warrior[s].id);
  CH.changeRace(c, 'dwarf');
  for (const s of own) assert.equal(c.rolls[`jb_warrior:${s}`], RACE_OWN.dwarf.jb_warrior[s].id, s);
  for (const [k, id] of Object.entries(was)) if (!own.includes(k.split(':')[1])) assert.equal(c.rolls[k], id);
  CH.changeRace(c, 'orc');
  for (const s of own) assert.equal(c.rolls[`jb_warrior:${s}`], RACE_OWN.orc.jb_warrior[s].id, s);
});
test('a skill chosen before races had their own is kept', () => {
  const c = mk('elf', 'jb_knight'), gone = OPTIONS.jb_knight.m.s1.find((x) => !treeOptions('jb_knight', 's1', 'm', 'elf').includes(x));
  c.rolls['jb_knight:s1'] = gone; (c.picked ||= {})['jb_knight:s1'] = 1;
  CH.fillSlots(c);
  assert.equal(c.rolls['jb_knight:s1'], gone);
  assert.ok(CH.knownAbilities(c).includes(gone));
});
test('a bard’s songs of a race count as songs', () => {
  const songs = KIT_RACES.flatMap((r) => Object.values(RACE_OWN[r].jb_bard)).map((o) => o.id).filter((id) => ABILITIES[id].school === 'song');
  assert.ok(songs.length > 20);
  for (const id of songs) assert.ok(ABILITIES[id].bardic, id);
});
