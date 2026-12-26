// The people you make, hire and raise under the class tree (data/overhaul.js): a guild or lair member begins in any class
// that you or someone of yours has learned and is trained toward an end goal (rpg/goals.js, tests/goals.test.mjs); others
// learn what your mentors have taught you, and their own people's line; who comes with levels can have them chosen again, once.
process.env.OVERHAUL = '1';
import test from 'node:test';
import assert from 'node:assert/strict';
const CH = await import('../js/rpg/character.js');
const CR = await import('../js/rpg/creation.js');
const LR = await import('../js/rpg/lair.js');
const FAM = await import('../js/rpg/family.js');
const { CLASSES } = await import('../js/data/classes.js');
const { TREE, TREE_CLASSES } = await import('../js/data/tree.js');

const line = (r) => [r, ...(TREE.job[r] || TREE.race[r]).adv.flat()];
function world(jobs, lvl = 60) {
  const player = CH.newCharacter({ id: 'player', name: 'Mihe', race: 'human', sex: 'f', cls: 'rb_human', isPlayer: true });
  for (const k of jobs) CH.teach(player, k);
  player.pendingLevels = lvl - 1;
  CH.spreadLevels(player, lvl - 1, ['rb_human', ...jobs]);
  return { player, inv: [], guild: { name: 'Red Wings', members: [] }, npcs: {}, made: {}, companions: {}, coin: 1e9, house: 'manor' };
}
const order = (S, id, o) => { const q = CR.quote(S, id, { type: 'fighter', name: 'Test', sex: 'f', ...o }, {}); return { q, c: CR.makeChar(S, id, { type: 'fighter', name: 'Test', sex: 'f', ...o }, q, 'made_t') }; };

test('a guild member may be begun in the jobs you have learned, or in none, and in nothing else', () => {
  const S = world(['jb_knight', 'ja_paladin', 'jb_seer']);
  assert.deepEqual(CR.status(S, 'guild', {}).opts.classes.slice().sort(), ['jb_knight', 'jb_seer', CR.NO_JOB].sort());
  assert.ok(order(S, 'guild', { race: 'elf', cls: 'jb_thief', lvl: 5 }).q.problems.some((p) => /has learned/.test(p)));
  assert.ok(!order(S, 'guild', { race: 'elf', cls: 'jb_seer', lvl: 5 }).q.problems.some((p) => /has learned/.test(p)));
});

test('they take the road to their end goal and their own people\'s line; the rest of their levels wait', () => {
  const S = world(['jb_knight', 'ja_paladin', 'jb_seer']);
  const { c } = order(S, 'guild', { race: 'elf', cls: 'jb_knight', goal: { job: 'jw_crusader' }, lvl: 60 });
  assert.equal(CH.totalLevel(c) + c.pendingLevels, 60);
  const may = new Set(['jb_knight', 'ja_paladin', 'jw_crusader', ...line('rb_elf')]);
  for (const k of Object.keys(c.classes)) assert.ok(may.has(k), k);
  assert.equal(c.classes.jb_knight, 15);
  assert.equal(c.classes.ja_paladin, 10);
  assert.equal(c.classes.jw_crusader, 5);
  const none = order(S, 'guild', { race: 'dwarf', cls: CR.NO_JOB, lvl: 40 }).c;
  assert.ok(Object.keys(none.classes).every((k) => line('rb_dwarf').includes(k)));
  assert.equal(CH.totalLevel(none), 30);
  assert.equal(none.pendingLevels, 10);
});

test('the level-up screen offers them what you were taught, and tells you where a mentor is wanting', () => {
  const S = world(['jb_knight', 'jb_seer']);
  const { c } = order(S, 'guild', { race: 'elf', cls: 'jb_knight', goal: { own: true }, lvl: 15 });
  CH.spreadLevels(c, 14, ['jb_knight']);
  c.pendingLevels = 5;
  const ctx = CH.mentorsOf(S, c), open = CH.levelChoices(c, ctx).filter((s) => s.ok).map((s) => s.id);
  assert.ok(open.includes('jb_seer') && open.includes('rb_elf'));
  assert.ok(!open.includes('jb_thief') && !open.includes('ja_paladin'));
  const pal = CH.classStatus(c, 'ja_paladin', ctx);
  assert.ok(pal.reqs.some((r) => r.mentor && !r.ok));
  // your own levels, and a story companion's, are not asked this way
  assert.deepEqual(CH.mentorsOf(S, S.player), {});
  assert.deepEqual(CH.mentorsOf(S, { id: 'brain', story: 'brain' }), {});
});

test('what is made to one trade keeps that trade, taught or not', () => {
  const S = world(['jb_cleric']);
  const { c } = order(S, 'golem', { lvl: 50 });
  assert.equal(CH.totalLevel(c) + c.pendingLevels, 50);
  assert.equal(c.classes.jb_warrior, 15);
  assert.ok(!Object.keys(c.classes).some((k) => TREE_CLASSES[k]?.tree.side === 'job' && !['jb_warrior', 'jb_cleric'].includes(k)), JSON.stringify(c.classes));
});

test('an apprentice learns your own best job, and every job has work an apprentice can do', () => {
  for (const job of Object.keys(TREE.job)) {
    const S = world([job], 30), o = CR.status(S, 'apprentice', {}).opts;
    assert.equal(o.cls, job);
    assert.ok(o.types.length >= 3, job);
    assert.equal(o.maxLevel, 7);
    assert.ok(FAM.masterFor({ id: 'k', trade: job, place: 'erantel' }, { a: { id: 'a', alive: true, place: 'erantel', role: 'guard', work: 1 }, b: { id: 'b', alive: true, place: 'erantel', role: 'farmer' }, c: { id: 'c', alive: true, place: 'erantel', role: 'mage', work: 1 },
      d: { id: 'd', alive: true, place: 'erantel', role: 'priest', work: 1 }, e: { id: 'e', alive: true, place: 'erantel', role: 'merchant', work: 1 }, f: { id: 'f', alive: true, place: 'erantel', role: 'innkeeper', work: 1 }, g: { id: 'g', alive: true, place: 'erantel', role: 'apothecary', work: 1 } }, 3), job);
  }
});

test('a Fog Knight takes warrior and knight classes and the Death Knight\'s own, and can reach 100 in them', () => {
  const cf = LR.charFor('fog_knight'), c = CH.newCharacter({ id: 'lair_f', name: 'F', race: cf.race, sex: 'm', cls: cf.cls });
  c.monster = 'fog_knight';
  assert.equal(CH.levelCap(c), 100);
  assert.equal(CH.spreadLevels(c, 99, CH.classPlan(c, cf.cls)), 0);
  assert.equal(CH.totalLevel(c), 100);
  const roots = new Set(['jb_warrior', 'jb_knight', 'jb_swordsman', 'jb_lancer']);
  for (const [k, n] of Object.entries(c.classes)) { assert.ok(n <= CLASSES[k].max, k); assert.ok(['death_knight', 'dread_knight', 'flamberge_knight'].includes(k) || roots.has(TREE_CLASSES[k].tree.root), k); }
  assert.ok(!CH.classStatus({ ...c, classes: {} }, 'jb_cleric').ok);
  assert.ok(!CH.levelChoices({ ...c, classes: { jb_warrior: 1 } }, {}).some((s) => s.id === 'ja_paladin' && !s.hidden));
});

test('who comes with levels of their own has them chosen again once, all of them, free', () => {
  const S = world(['jb_knight']);
  const { c } = order(S, 'guild', { race: 'human', cls: 'jb_knight', lvl: 20 });
  assert.ok(CH.canChooseAnew(c));
  const L = CH.totalLevel(c);
  CH.unmakeLevels(c, { guess: true }); c.anew = 0;
  assert.equal(c.pendingLevels, L);
  assert.deepEqual(c.rolls, {});
  CH.lateChoice(c);
  assert.ok(!CH.canChooseAnew(c));
  assert.ok(!CH.canChooseAnew(S.player) && !CH.canChooseAnew(CH.lateChoice(order(S, 'guild', { race: 'human', cls: 'jb_knight', lvl: 1 }).c)));
});
