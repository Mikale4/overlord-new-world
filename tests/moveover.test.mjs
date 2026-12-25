// A save from before the class tree changed over (rpg/moveover.js): the player with every level to choose again and everything
// else kept, whoever serves them at the level they had, once only.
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

test('the player keeps their level, all of it to be chosen again, and the rest', () => {
  const P = old({ id: 'player', name: 'Aisha', race: 'ghost', isPlayer: true }, { ghost: 10, ranger: 15, gunner: 10, fighter: 10 }, { karma: -40, learned: ['appraise'], deeds: { kills: 9 }, attrPoints: 4 });
  P.skills.smithing = 33;
  P.attrs.dex += 9; // (points spent)
  const S = save(P), eq = Object.keys(ITEMS).find((i) => /^cloak$/.test(i));
  P.equip.cloak = eq;
  const r = MOV.moveSave(S), c = S.player;
  assert.equal(r.player, 45);
  assert.deepEqual(c.classes, {});
  assert.deepEqual([c.pendingLevels, c.regain, c.attrPoints, c.xp || 0], [45, 45, 11, 0], 'a point for every fourth level');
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
  assert.equal(CH.totalLevel(S.player), 4); assert.equal(S.player.pendingLevels, 15);
  const N = save(CH.newCharacter({ id: 'player', name: 'New', race: 'elf', cls: raceBase('elf'), isPlayer: true }));
  assert.equal(MOV.moveSave(N), null);
});

test('gear of their level stays on them while the levels wait', () => {
  const high = Object.values(ITEMS).find((i) => i.slot === 'main' && (i.lvl || 0) >= 40 && i.lvl <= 50 && !i.owner && !i.only && i.type === 'weapon');
  const P = old({ id: 'player', isPlayer: true }, { fighter: 15, knight: 10, warrior: 15, sword_master: 10 });
  P.equip.main = high.id;
  const S = save(P);
  MOV.moveSave(S);
  assert.equal(S.player.equip.main, high.id);
  assert.equal(CH.invCount(S.inv, high.id), 0);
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
  assert.equal(c.race, 'dwarf'); assert.deepEqual([c.classes, c.pendingLevels, c.regain], [{}, 25, 25]);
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
    const L = S.before.lvl, c = MOV.chooseRace(S, 'elf');
    assert.deepEqual([c.race, c.classes, c.pendingLevels, c.regain], ['elf', {}, L, L]);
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
  assert.equal(MOV.moveSave(S).again, true, 'not changed over twice: the levels alone'); assert.equal(S.raceAsk, 'lizardman');
  const d = MOV.chooseRace(S, 'dwarf');
  assert.deepEqual([d.race, d.classes, d.pendingLevels, d.regain], ['dwarf', {}, 15, 15]);
  assert.equal(MOV.moveSave(S), null); assert.equal(S.raceAsk, undefined, 'once');
  // grown since: the job class stays, the race's levels are taken again
  const T = left(), P = T.player;
  CH.teach(P, 'jb_cleric'); for (let i = 0; i < 6; i++) CH.addClassLevel(P, 'jb_cleric', true); CH.addClassLevel(P, raceBase('lizardman'), true); CH.addClassLevel(P, raceBase('lizardman'), true);
  P.karma = 12;
  MOV.moveSave(T);
  const c = MOV.chooseRace(T, 'elf');
  assert.deepEqual(c.classes, { jb_cleric: 6 }); assert.ok(c.pendingLevels >= 9 && c.regain === c.pendingLevels); assert.equal(c.karma, 12);
  assert.ok(c.hp <= CH.derived(c).maxHp);
});

// (as the change left a save for its first day: level 1 of their race, their gear in the pack, the character before it kept)
function reset(o, classes, more) {
  const S = save(old({ id: 'player', isPlayer: true, ...o }, classes, more)), B = S.player;
  S.before = { player: structuredClone(B), t: S.t, lvl: CH.totalLevel(B) };
  S.player = CH.newCharacter({ id: 'player', name: B.name, race: B.race, sex: 'f', cls: raceBase(B.race), isPlayer: true, rollSeed: 5 });
  return S;
}
test('one who was put back to level 1 has every level back, once, and keeps what they have done since', () => {
  const high = Object.values(ITEMS).find((i) => i.slot === 'main' && (i.lvl || 0) >= 30 && i.lvl <= 40 && !i.owner && !i.only && i.type === 'weapon' && !i.cursed);
  const S = reset({ race: 'ghost' }, { ghost: 10, ranger: 15, gunner: 10, fighter: 10 }, { xp: 100, pendingLevels: 2 });
  S.before.player.equip.main = high.id; CH.invAdd(S.inv, high.id, 1);
  const r = MOV.moveSave(S), c = S.player;
  assert.deepEqual([r.player, r.again, r.was], [47, true, 1]);
  assert.deepEqual([c.classes, c.pendingLevels, c.regain, c.attrPoints, c.xp], [{}, 47, 47, 11, 100]);
  assert.equal(c.equip.main, high.id, 'what was put away for want of the levels'); assert.equal(CH.invCount(S.inv, high.id), 0);
  assert.equal(MOV.moveSave(S), null, 'once');
  // six levels taken since, some way into the seventh
  const T = reset({ race: 'elf' }, { ranger: 15, fighter: 15 }), P = T.player;
  CH.teach(P, 'jb_bard'); for (let i = 0; i < 5; i++) { P.pendingLevels++; CH.addClassLevel(P, 'jb_bard'); } P.xp = 50;
  const cls = { ...P.classes }, pts = P.attrPoints;
  MOV.moveSave(T);
  assert.deepEqual(P.classes, cls); assert.equal(CH.totalLevel(P) + P.pendingLevels, 30); assert.equal(P.regain, 24);
  assert.equal(P.xp, 50 + [1, 2, 3, 4, 5].reduce((a, l) => a + CH.xpToNext(l), 0), 'nothing earned since is lost');
  assert.equal(P.attrPoints - pts, 6);
  // an heir who went on in their place is somebody else
  const H = reset({ race: 'human' }, { fighter: 15 }); H.lineage = [{ name: 'Old', died: H.t + 5 }];
  assert.equal(MOV.moveSave(H), null); assert.equal(H.player.pendingLevels, 0);
  // brought into another world before they were given back: owed there
  const V = reset({ race: 'human' }, { fighter: 15 }); assert.equal(MOV.owed(V).lvl, 15); MOV.moveSave(V); assert.equal(MOV.owed(V), null);
});

test('the levels given back go into any class with no mentor, the ones after them do not', () => {
  const S = save(old({ id: 'player', isPlayer: true }, { fighter: 15, knight: 10, paladin: 10 }));
  MOV.moveSave(S);
  const c = S.player, ok = (k) => CH.classStatus(c, k, CH.mentorsOf(S, c)).ok, take = (k, n) => { for (let i = 0; i < n; i++) { assert.ok(ok(k), k); assert.ok(CH.addClassLevel(c, k)); } };
  const bases = Object.keys(TREE_CLASSES).filter((k) => TREE_CLASSES[k].tree.side === 'job' && TREE_CLASSES[k].tree.step === 'base');
  assert.equal(bases.length, 16); for (const k of bases) assert.ok(ok(k), k);
  const [adv, wake] = Object.values(TREE_CLASSES).filter((C) => C.tree.root === 'jb_knight' && C.tree.step === 'adv').map((C) => [C.tree.id, Object.values(TREE_CLASSES).find((W) => W.tree.up === C.tree.id)?.tree.id])[0];
  assert.ok(!ok(adv), 'the base mastered first, as for anyone');
  take('jb_knight', 15); take(adv, 10); take(wake, 5);
  assert.equal(c.regain, 5); assert.ok(c.kept.jb_knight && c.kept[adv]);
  take('jb_cleric', 5);
  assert.equal(c.regain, undefined); assert.equal(c.pendingLevels, 0); assert.equal(CH.totalLevel(c), 35);
  c.pendingLevels = 2;
  assert.ok(ok('jb_cleric'), 'what they have goes on'); assert.ok(!ok('jb_bard'), 'a new class needs its mentor');
  // the Codex of Unmaking: theirs still
  CH.unmakeLevels(c); assert.ok(ok('jb_knight') && ok('jb_cleric') && !ok('jb_bard'));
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
