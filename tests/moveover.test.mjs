// A save from before the class tree changed over (rpg/moveover.js): the player back at level 1 with everything else
// kept, whoever serves them at the level they had, once only.
process.env.OVERHAUL = '1';
import test from 'node:test';
import assert from 'node:assert/strict';
const CH = await import('../js/rpg/character.js');
const MOV = await import('../js/rpg/moveover.js');
const { CLASSES } = await import('../js/data/classes.js');
const { TREE_CLASSES, WAS, raceBase } = await import('../js/data/tree.js');
const { ITEMS } = await import('../js/data/items.js');

// someone as an old save holds them: the old classes put on by hand (the old rules are not here to take them by)
function old(o, classes, more = {}) {
  const c = CH.newCharacter({ name: 'Old', race: 'human', sex: 'f', ...o, cls: null });
  delete c.tv; delete c.anew;
  c.classes = { ...classes };
  c.grow = Object.fromEntries(CH.ATTRS.map((a) => [a, 0]));
  for (const [k, n] of Object.entries(classes)) for (const [a, g] of Object.entries(CH.growthOf(CLASSES[k], c))) c.grow[a] += g * n;
  Object.assign(c, more);
  CH.restore(c);
  return c;
}
const save = (player, companions = {}) => ({ t: 5e5, player, companions, npcs: {}, inv: [['potion_minor', 2]].map(([id, n]) => ({ id, n })), coin: 777, party: Object.keys(companions) });
const sum = (c) => Object.values(c.classes).reduce((a, b) => a + b, 0);
const treeOnly = (c) => Object.keys(c.classes).every((k) => CLASSES[k].tree);

test('the player begins again at level 1 and keeps the rest', () => {
  const P = old({ id: 'player', name: 'Aisha', race: 'ghost', isPlayer: true }, { ghost: 10, ranger: 15, gunner: 10, fighter: 10 }, { karma: -40, learned: ['appraise'], deeds: { kills: 9 }, attrPoints: 4 });
  P.skills.smithing = 33;
  P.attrs.dex += 9; // (points spent)
  const S = save(P), eq = Object.keys(ITEMS).find((i) => /^cloak$/.test(i));
  P.equip.cloak = eq;
  const r = MOV.moveSave(S), c = S.player;
  assert.equal(r.player, 45);
  assert.equal(CH.totalLevel(c), 1);
  assert.deepEqual(c.classes, { [raceBase('ghost')]: 1 });
  assert.equal(c.pendingLevels + c.attrPoints + (c.xp || 0), 0);
  assert.deepEqual([c.name, c.race, c.sex, c.karma, c.skills.smithing, c.deeds.kills, c.equip.cloak, S.coin], ['Aisha', 'ghost', 'f', -40, 33, 9, 'cloak', 777]);
  assert.ok(c.learned.includes('appraise'));
  assert.deepEqual(c.attrs, P.born, 'the points spent are earned again with the levels');
  assert.equal(c.hp, CH.derived(c).maxHp);
  assert.equal(S.before.lvl, 45); assert.equal(S.before.player.classes.gunner, 10);
  assert.equal(S.raceAsk, undefined);
});

test('it is done once, and never to someone made in the tree', () => {
  const S = save(old({ id: 'player', isPlayer: true }, { fighter: 10, knight: 5 }));
  assert.ok(MOV.moveSave(S));
  S.player.classes[raceBase('human')] = 4;
  assert.equal(MOV.moveSave(S), null);
  assert.equal(CH.totalLevel(S.player), 4);
  const N = save(CH.newCharacter({ id: 'player', name: 'New', race: 'elf', cls: raceBase('elf'), isPlayer: true }));
  assert.equal(MOV.moveSave(N), null);
});

test('gear beyond a beginner goes to the pack, none of it lost', () => {
  const high = Object.values(ITEMS).find((i) => i.slot === 'main' && (i.lvl || 0) >= 40 && !i.owner && i.type === 'weapon');
  const P = old({ id: 'player', isPlayer: true }, { fighter: 15, knight: 10, warrior: 15, sword_master: 10 });
  P.equip.main = high.id;
  const S = save(P);
  MOV.moveSave(S);
  assert.notEqual(S.player.equip.main, high.id);
  assert.equal(CH.invCount(S.inv, high.id), 1);
});

test('one of a people no longer offered chooses one of the fifteen', () => {
  const P = old({ id: 'player', race: 'orc', isPlayer: true }, { warrior: 15, berserker: 10 });
  const S = save(P);
  MOV.moveSave(S);
  assert.equal(S.raceAsk, 'orc');
  assert.equal(MOV.chooseRace(S, 'orc'), null, 'not a people there is a line for');
  S.player.equip.cloak = 'cloak';
  const c = MOV.chooseRace(S, 'dwarf');
  assert.equal(c, S.player);
  assert.equal(c.race, 'dwarf'); assert.deepEqual(c.classes, { rb_dwarf: 1 });
  assert.equal(c.equip.cloak, 'cloak', 'what they wear now');
  assert.equal(S.raceAsk, undefined); assert.equal(S.before.lvl, 25);
  assert.equal(MOV.chooseRace(S, 'elf'), null, 'once');
  assert.equal(MOV.NEW_RACES.length, 15);
});

test('a lizardman and a magical beast are asked too: their lines are for those of the world', () => {
  for (const [race, cls] of [['lizardman', { ranger: 15, thief: 12 }], ['magical_beast', { warrior: 15 }]]) {
    const S = save(old({ id: 'player', race, isPlayer: true }, cls));
    MOV.moveSave(S);
    assert.equal(S.raceAsk, race);
    assert.equal(MOV.chooseRace(S, race), null, 'not what they were');
    assert.deepEqual(MOV.chooseRace(S, 'elf').classes, { rb_elf: 1 });
    assert.equal(S.raceAsk, undefined);
  }
});

test('one who was changed over without being asked is asked now, and keeps what they have done since', () => {
  // (as such a save was left: level 1 of the old race, the level before it kept)
  const left = () => {
    const S = save(old({ id: 'player', race: 'lizardman', isPlayer: true }, { fighter: 15 }));
    S.before = { player: structuredClone(S.player), t: S.t, lvl: 15 };
    S.player = CH.newCharacter({ id: 'player', name: 'Old', race: 'lizardman', sex: 'f', cls: raceBase('lizardman'), isPlayer: true, rollSeed: 5 });
    assert.ok(S.player.tv);
    return S;
  };
  const S = left();
  assert.equal(MOV.moveSave(S), null, 'not changed over twice'); assert.equal(S.raceAsk, 'lizardman');
  assert.deepEqual(MOV.chooseRace(S, 'dwarf').classes, { rb_dwarf: 1 });
  assert.equal(S.player.pendingLevels, 0);
  MOV.moveSave(S); assert.equal(S.raceAsk, undefined, 'once');
  // grown since: the job class stays, the race's levels are taken again
  const T = left(), P = T.player;
  CH.teach(P, 'jb_cleric'); for (let i = 0; i < 6; i++) CH.addClassLevel(P, 'jb_cleric', true); CH.addClassLevel(P, raceBase('lizardman'), true); CH.addClassLevel(P, raceBase('lizardman'), true);
  P.karma = 12;
  MOV.moveSave(T);
  const c = MOV.chooseRace(T, 'elf');
  assert.deepEqual(c.classes, { jb_cleric: 6, rb_elf: 1 }); assert.equal(c.pendingLevels, 2); assert.equal(c.karma, 12);
  assert.ok(c.hp <= CH.derived(c).maxHp);
});

test('every piece of gear is still worn or in the pack after the change, the cursed crown whole', () => {
  for (const it of Object.values(ITEMS)) {
    const slot = it.slot === 'acc' ? 'acc1' : it.slot, P = old({ id: 'player', isPlayer: true }, { fighter: 15, knight: 10, warrior: 15 });
    if (!slot) continue;
    P.equip[slot] = it.id;
    const S = save(P);
    MOV.moveSave(S);
    assert.equal(Object.values(S.player.equip).filter((x) => x === it.id).length + CH.invCount(S.inv, it.id), 1, it.id);
  }
});

test('whoever serves the player keeps their level, in the classes in place of the old', () => {
  const cases = [
    [{ race: 'human' }, { fighter: 10, knight: 10, paladin: 10 }, 'jb_knight'],
    [{ race: 'elf' }, { ranger: 15, gunner: 5 }, 'jb_ranger'],
    [{ race: 'dwarf' }, { cleric: 15, priest: 10 }, 'jb_cleric'],
    [{ race: 'orc' }, { warrior: 15, berserker: 8 }, 'jb_warrior'],
    [{ race: 'human' }, { mage: 15, necromancer: 10, archmage: 5 }, 'jb_arcane'],
  ];
  const comp = Object.fromEntries(cases.map(([o, cls], i) => [`h${i}`, old({ id: `h${i}`, ...o }, cls, { learned: ['appraise'] })]));
  comp.h0.hp = Math.round(CH.derived(comp.h0).maxHp / 2);
  const S = save(old({ id: 'player', isPlayer: true }, { fighter: 10 }), comp);
  const was = Object.fromEntries(Object.entries(comp).map(([k, c]) => [k, CH.totalLevel(c)]));
  const r = MOV.moveSave(S);
  assert.equal(r.people.length, cases.length);
  cases.forEach(([o, cls, job], i) => {
    const c = comp[`h${i}`];
    assert.equal(CH.totalLevel(c) + c.pendingLevels, was[`h${i}`], `${o.race} ${Object.keys(cls)}`);
    assert.ok(sum(c) >= was[`h${i}`] * 0.8, `${o.race}: ${sum(c)} of ${was[`h${i}`]} taken`);
    assert.ok(c.classes[job] > 0, `${o.race} ${Object.keys(cls)}: ${JSON.stringify(c.classes)}`);
    assert.ok(!Object.keys(c.classes).some((k) => WAS[k]), 'nothing of the old left');
    assert.ok(c.learned.includes('appraise'));
    assert.ok(CH.canChooseAnew(c));
    const d = CH.derived(c);
    assert.ok(c.hp > 0 && c.hp <= d.maxHp);
  });
  assert.ok(Math.abs(comp.h0.hp / CH.derived(comp.h0).maxHp - 0.5) < 0.06, 'half their health still');
});

test('levels given back can be taken again in what was held', () => {
  const c = old({ id: 'h', race: 'human' }, { fighter: 15, knight: 10, paladin: 5 });
  const S = save(old({ id: 'player', isPlayer: true }, { fighter: 10 }), { h: c });
  MOV.moveSave(S);
  const had = Object.keys(c.classes).filter((k) => TREE_CLASSES[k].tree.side === 'job');
  CH.unmakeLevels(c);
  const ctx = CH.mentorsOf(S, c);
  assert.deepEqual(S.player.taught || {}, {}, 'the player has been taught nothing yet');
  for (const k of had.filter((x) => TREE_CLASSES[x].tree.step === 'base')) assert.ok(CH.classStatus(c, k, ctx).ok, k);
});

test('a Fog Knight stays a warrior and a knight; a troll stays as it was', () => {
  const f = old({ id: 'f', race: 'human' }, { fighter: 10, knight: 10, warrior: 15 }, { monster: 'fog_knight' });
  const S = save(old({ id: 'player', isPlayer: true }, { fighter: 10 }), { f });
  MOV.moveSave(S);
  assert.equal(CH.totalLevel(f) + f.pendingLevels, 35);
  // (its own line, the Death Knight's, is not a class of the tree: it stays)
  for (const k of Object.keys(f.classes)) assert.ok(k === 'death_knight' || ['jb_knight', 'jb_warrior', 'jb_swordsman'].includes(TREE_CLASSES[k]?.tree.root || k), k);
  const t = old({ id: 't', race: 'troll' }, { troll_kin: 5 }, {}), T = save(old({ id: 'player', isPlayer: true }, { fighter: 10 }), { t }), was = JSON.stringify(t.classes);
  MOV.moveSave(T);
  assert.equal(JSON.stringify(t.classes), was);
});

test('the four guests go their own ways, at the same level', () => {
  const c = old({ id: 'frieren', name: 'Frieren', race: 'elf' }, { mage: 15, archmage: 10 }, { preset: 'frieren' });
  const S = save(old({ id: 'player', isPlayer: true }, { fighter: 10 }), { frieren: c });
  const L = CH.totalLevel(c);
  MOV.moveSave(S);
  assert.equal(CH.totalLevel(c) + c.pendingLevels, L);
  assert.ok(treeOnly(c), JSON.stringify(c.classes));
});

test('nothing is left to the dice: the Die and the Seal are gone from the shops and bought back whole', async () => {
  const { SHOPS, categoryOf } = await import('../js/sim/society.js');
  for (const id of ['die_renewal', 'seal_choice']) {
    assert.ok(!Object.values(SHOPS).some((s) => (s.items || []).includes(id)), id);
    assert.equal(categoryOf(ITEMS[id]), 'magic', 'the guild takes it back');
  }
  const S = save(old({ id: 'player', isPlayer: true }, { fighter: 10 }));
  S.inv.push({ id: 'die_renewal', n: 3 }, { id: 'seal_choice', n: 2 });
  const r = MOV.moveSave(S);
  assert.equal(r.coin, 6000);
  assert.equal(S.coin, 6777);
  assert.equal(CH.invCount(S.inv, 'die_renewal') + CH.invCount(S.inv, 'seal_choice'), 0);
  for (const k of Object.keys(CLASSES)) assert.ok(CH.choosesFree(k), k);
});
