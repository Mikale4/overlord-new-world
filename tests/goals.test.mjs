// End goals (#414; rpg/goals.js, data/goals.js, ui/goalpick.js): a guild or lair member begins in any base class that you
// or anyone of yours has learned, you pick the true awakenings of their class and race, and every level goes there.
process.env.OVERHAUL = '1';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
import test from 'node:test';
import assert from 'node:assert/strict';
const { Game } = await import('../js/game/game.js');
const CH = await import('../js/rpg/character.js');
const CR = await import('../js/rpg/creation.js');
const GO = await import('../js/rpg/goals.js');
const GP = await import('../js/ui/goalpick.js');
const { goalPlan } = await import('../js/data/goals.js');
const { CLASSES } = await import('../js/data/classes.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { TREE, TREE_CLASSES, raceBase } = await import('../js/data/tree.js');

const JOBS = Object.keys(TREE.job);
function world(jobs, companions = {}) {
  const player = CH.newCharacter({ id: 'player', name: 'Aisha', race: 'human', sex: 'f', cls: 'rb_human', isPlayer: true });
  for (const k of jobs) CH.teach(player, k);
  return { player, inv: [], guild: { name: 'Red Wings', members: [] }, npcs: {}, made: {}, companions, coin: 1e12, house: 'manor', lair: null };
}
const make = (S, o) => { const x = { type: 'fighter', name: 'Fall', sex: 'f', lvl: 100, ...o }; return CR.makeChar(S, 'guild', x, CR.quote(S, 'guild', x, {}), 'made_t'); };
const shown = (c) => JSON.stringify([c.classes, c.attrs, c.rolls, c.equip, c.learned]);

test('the class list is what you or anyone of yours has learned, and nothing else', () => {
  const lancer = CH.newCharacter({ id: 'x', name: 'X', race: 'elf', sex: 'm', cls: 'jb_lancer' }), told = CH.newCharacter({ id: 'y', name: 'Y', race: 'elf', sex: 'm', cls: 'rb_elf' });
  CH.teach(told, 'jb_seer');
  const S = world(['jb_ranger', 'ja_gunner'], { x: lancer, y: told });
  assert.deepEqual(CR.status(S, 'guild', {}).opts.classes.slice().sort(), ['jb_ranger', 'jb_lancer', 'jb_seer', CR.NO_JOB].sort());
  assert.ok(CR.quote(S, 'guild', { type: 'fighter', name: 'T', race: 'elf', sex: 'f', cls: 'jb_thief', lvl: 5 }, {}).problems.some((p) => /has learned/.test(p)));
  assert.ok(!CR.quote(S, 'guild', { type: 'fighter', name: 'T', race: 'elf', sex: 'f', cls: 'jb_lancer', lvl: 5 }, {}).problems.some((p) => /has learned/.test(p)));
});

test('every true awakening has a game plan, for men and women both', () => {
  for (const [id, cl] of Object.entries(TREE_CLASSES)) if (/^[jr]w_/.test(id)) for (const sex of ['m', 'f']) assert.ok(goalPlan(id, sex).length > 40, `${id} ${sex}: ${cl.names}`);
});

test('every class goal is reached, at every level nothing is over its cap, and none of it is dice', () => {
  const S = world(JOBS);
  for (const root of JOBS) for (const [adv, job] of TREE.job[root].adv) for (const sex of ['m', 'f']) {
    const goal = { job, race: 'rw_harbinger' }, at = (lvl) => make(S, { race: 'fallen_angel', cls: root, goal, sex, lvl });
    const c = at(100), low = at(30);
    assert.equal(CH.totalLevel(c), 100, job);
    assert.equal(c.pendingLevels, 0, job);
    assert.deepEqual([c.classes[root], c.classes[adv], c.classes[job], c.classes.rw_harbinger], [15, 10, 5, 5], job);
    for (const [k, n] of Object.entries(c.classes)) assert.ok(n <= CLASSES[k].max, k);
    assert.equal(Object.keys(c.classes).filter((k) => /^jw_/.test(k)).length, 1);
    assert.deepEqual(low.classes, { [root]: 15, [adv]: 10, [job]: 5 });
    assert.equal(c.attrPoints || 0, 0);
    assert.ok(c.equip.main, job);
    if (sex === 'f') assert.equal(shown(at(100)), shown(c), `${job}: made twice, the same twice`);
  }
});

test('every race goes to the awakening chosen for it; one that has none takes its own short line', () => {
  const S = world(['jb_druid', 'jb_warrior', 'jb_cleric', 'jb_swordsman', 'jb_lancer']), races = new Set(CR.status(S, 'guild', {}).opts.races);
  assert.ok(races.size > 10);
  for (const race of races) {
    const body = GO.bodyOf({ race, sex: 'f' }), ways = GO.raceGoals(body);
    if (!ways.length) {
      const c = make(S, { race, cls: 'jb_warrior', lvl: 80 });
      for (const k of CH.shortLine(body, ['jb_warrior'])) assert.ok(c.classes[k] > 0, `${race} ${k}`);
      continue;
    }
    for (const [adv, wake] of ways) {
      const c = make(S, { race, cls: 'jb_warrior', goal: { race: wake }, lvl: 60 });
      assert.deepEqual([c.classes[raceBase(race)], c.classes[adv], c.classes[wake]], [15, 10, 5], `${race} ${wake}`);
      assert.equal(CH.totalLevel(c), 60);
    }
  }
});

test('levels left to you wait, and nobody without a job is given one', () => {
  const S = world(['jb_druid', 'jb_cleric']);
  const own = make(S, { race: 'elf', cls: 'jb_druid', goal: { own: true }, lvl: 40 });
  assert.deepEqual([own.classes, own.pendingLevels], [{ jb_druid: 1 }, 39]);
  const none = make(S, { race: 'elf', cls: CR.NO_JOB, lvl: 40 });
  assert.ok(Object.keys(none.classes).every((k) => TREE_CLASSES[k].tree.side === 'race'), JSON.stringify(none.classes));
  assert.deepEqual([CH.totalLevel(none), none.pendingLevels], [30, 10]);
});

test('what they are given suits the goal: a weapon they can use, and no skill that asks for another when one of the three does not', () => {
  const S = world(JOBS);
  for (const cls of JOBS) for (const [, job] of TREE.job[cls].adv) for (const sex of ['m', 'f']) {
    const c = make(S, { race: 'human', cls, goal: { job }, sex, lvl: 30 }), bad = [];
    for (const slot of ['main', 'off']) if (c.equip[slot]) assert.ok(!CH.equipProblem(c, c.equip[slot], slot), `${job}: ${c.equip[slot]} ${CH.equipProblem(c, c.equip[slot], slot)}`);
    for (const k of [cls, TREE_CLASSES[job].tree.up, job]) for (const s of Object.values(CLASSES[k].grants).flat()) {
      const took = CH.slotForm(c, k, CH.slotPick(c, k, s));
      if (!CH.fitsHand(c, took) && CH.slotOptions(c, k, s).some((x) => CH.fitsHand(c, CH.slotForm(c, k, x)))) bad.push(`${k} ${ABILITIES[took].name}`);
    }
    assert.deepEqual(bad, [], `${job} ${sex} with ${c.equip.main}`);
  }
});

test('the form shows what is made: the same classes, levels and names', () => {
  const S = world(['jb_druid', 'jb_cleric', 'jb_ranger']), st = { race: 'fallen_angel', sex: 'f', cls: 'jb_druid', lvl: 100, goal: { race: 'rw_harbinger' } };
  const goal = GP.goalNow(st), c = make(S, { ...st }), { plan, left } = GO.planText(GO.bodyOf(st), goal, 100, GO.knownJobs(S));
  assert.deepEqual(Object.fromEntries(plan.map(([k, , n]) => [k, n])), c.classes);
  assert.equal(left, c.pendingLevels);
  const html = GP.goalHTML(st, GO.knownJobs(S));
  assert.equal((html.match(/data-goal="/g) || []).length, 6);
  assert.ok(html.includes(goalPlan(goal.job, 'f').slice(0, 20)) && !/undefined|NaN/.test(html), html.slice(0, 300));
  for (const race of ['orc', 'half_elf', 'lizardman']) assert.ok(!/undefined|NaN/.test(GP.goalHTML({ ...st, race, goal: null }, GO.knownJobs(S))), race);
  assert.ok(!/undefined|NaN/.test(GP.goalHTML({ ...st, cls: CR.NO_JOB }, GO.knownJobs(S))));
});

test('someone made before is set on the way to a goal: all their levels once, free; after that, the ones that wait', () => {
  const S = world(['jb_druid', 'jb_cleric', 'jb_ranger', 'jb_swordsman']);
  const c = make(S, { race: 'fallen_angel', cls: 'jb_swordsman' });
  S.companions.made_t = c; S.party = ['made_t'];
  const g = Object.assign(Object.create(Game.prototype), { S, sfx() {}, journal() {}, redressed() {}, canReachFollower: () => true });
  assert.ok(CH.canChooseAnew(c) && g.canHaveGoal(c) && !g.goalErr(c));
  const arm = c.equip.main, [adv, job] = TREE.job.jb_druid.adv[1];
  assert.equal(g.setGoal(c, { cls: 'jb_druid', job, race: 'rw_harbinger' }), null);
  assert.deepEqual([c.classes.jb_druid, c.classes[adv], c.classes[job], c.classes.rw_harbinger], [15, 10, 5, 5]);
  assert.equal(CH.totalLevel(c) + c.pendingLevels, 100);
  assert.equal(c.equip.main, arm);
  assert.ok(!CH.canChooseAnew(c) && g.goalErr(c));
  // later levels: a goal they half have
  const d = make(S, { race: 'elf', cls: 'jb_druid', goal: { job }, lvl: 20 });
  d.anew = 0; d.pendingLevels = 12;
  assert.equal(g.setGoal(d, { ...d.goal }), null);
  assert.deepEqual([d.classes.jb_druid, d.classes[adv], d.classes[job]], [15, 10, 5]);
  // what they have taken closes the others: with an advancement of one job there is no goal of another
  assert.equal(GO.advancedIn(d), 'jb_druid');
  // and nobody but those you made
  assert.ok(g.goalErr({ name: 'Brain', classes: { jb_swordsman: 5 } }));
});
