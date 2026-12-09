// The cinematic and world-event engine (js/cine/, docs/CINEMATICS.md): the scene format's validator, the compiler
// (the same seed, the same timeline; real fights fought by the battle rules; branches on how they come out; buffs
// cast before a fight are on in it), the condition language, the calendar, places, blocks blasted and raised on a
// real voxel world (undone on the stage, kept in the world's saved edits), and world events from word going round
// to their lasting consequences, kept in the save (S.cine) and safe for saves from before the engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import { validateScene, validateEvent, test as cond, occurrences, resolvePlace, STEPS, registerStep } from '../js/cine/format.js';
import { compileScene, hashStr } from '../js/cine/compile.js';
import { SCENES, EVENTS, registerScene, registerEvent, checkAll, checkScene, gameRegistry } from '../js/cine/registry.js';
import { CineWorld, cineState, verdict, condCtx, spotsOf, postsOf, occKey } from '../js/cine/world.js';
import { destroyCells, buildCells, applyCells, undoCells } from '../js/cine/terrain.js';
import { StageGenerator, STAGE, TEMPLATE } from '../js/cine/stage.js';
import { TRIAL_OF_ASH, BRIDGE_SKIRMISH, TRIAL_EVENT } from '../js/cine/scenes/demo.js';
import { World } from '../js/world/world.js';
import { B } from '../js/data/blocks.js';

const DAY = 86400, HOUR = 3600;
const R = gameRegistry();
const stageWorld = () => new World({}, new StageGenerator());

test('every registered scene and world event passes the validator (the demo scenes among them)', () => {
  assert.ok(SCENES.has('trial_of_ash') && SCENES.has('bridge_skirmish') && EVENTS.has('trial_of_ash'));
  for (const r of checkAll()) assert.deepEqual(r.errors, [], `${r.kind} ${r.id}: ${r.errors.join(' | ')}`);
  assert.equal(checkScene(TEMPLATE).ok, true, 'the stage\'s New template is a valid scene');
});

test('the validator names what is wrong, where, and what was meant', () => {
  const bad = {
    id: 'bad', actors: { a: { model: 'death_knigt', at: [0, 0], unit: { base: 'no_such_monster' } }, b: { model: 'skeleton', at: 'nobody' } },
    sequences: [{ id: 'one', steps: [
      { do: 'mvoe', who: 'a', to: [1, 1] },
      { do: 'cast', who: 'c', spell: 'firebal' },
      { do: 'build', at: [0, 0], shape: 'wall', material: 'STONEBRIK' },
      { do: 'say', who: 'a', text: 'Hi', time: -1 },
      { do: 'goto', seq: 'tow' },
      { do: 'camera', shot: 'over', on: 'a' },
      { do: 'move', who: 'a', to: [2, 2], if: { levle: 3 } },
    ] }, { id: 'two', steps: [{ do: 'end' }] }],
  };
  const r = validateScene(bad, R);
  assert.equal(r.ok, false);
  const all = r.errors.join('\n');
  for (const want of [/no model 'death_knigt'.*did you mean 'death_knight'/, /no monster 'no_such_monster'/, /no actor 'nobody'/, /no step type 'mvoe'.*did you mean 'move'/,
    /no actor 'c'/, /no spell or skill 'firebal'.*did you mean 'fireball'/, /no block 'STONEBRIK'.*STONEBRICK/, /time: a number of seconds/, /no sequence 'tow'.*did you mean 'two'/,
    /over-the-shoulder shot needs from/, /unknown condition 'levle'.*did you mean 'level'/]) assert.match(all, want);
  // a world event checked the same way
  const e = validateEvent({ id: 'e', scene: 'x', when: { hour: 30 }, where: { x: 1 }, access: { rules: [{ if: { rank: 'gold' }, verdict: 'maybe' }] }, consequences: [{ shout: 1 }] }, R);
  const ea = e.errors.join('\n');
  for (const want of [/when/, /where/, /verdict/, /consequences\[0\]/]) assert.match(ea, want);
});

test('a scene compiles to the same timeline from the same seed, with every place and length worked out', () => {
  const a = compileScene(TRIAL_OF_ASH, { origin: { x: 100, z: 200 }, seed: 9 }), b = compileScene(TRIAL_OF_ASH, { origin: { x: 100, z: 200 }, seed: 9 });
  assert.deepEqual(a.steps.map((s) => [s.do, s.who, +s.t0.toFixed(4)]), b.steps.map((s) => [s.do, s.who, +s.t0.toFixed(4)]));
  assert.deepEqual(a.problems, []);
  assert.ok(a.length > 60 && a.length < 300, `length ${a.length}`);
  for (const s of a.steps) { assert.ok(Number.isFinite(s.t0) && Number.isFinite(s.dur) && s.dur >= 0, `${s.src} ${s.do}`); assert.ok(s.t0 + s.dur <= a.length + 1e-6, `${s.src} ends after the scene`); }
  // its sequences run one after another, each where the last ended (a fade between two where asked)
  const ids = a.seqs.map((q) => q.id);
  assert.deepEqual(ids.slice(0, 4), ['stones', 'arrival', 'preparation', 'duel']);
  for (let i = 1; i < a.seqs.length; i++) assert.ok(a.seqs[i].t0 >= a.seqs[i - 1].t0);
  // the steps the format asks for are all there: models by id, several actors, moving, melee, casting, chants,
  // projectiles, summoning, words, cameras, blasts and walls, a change of form and of equipment
  const kinds = new Set(a.steps.map((s) => s.do));
  for (const k of ['spawn', 'move', 'melee', 'cast', 'projectile', 'summon', 'say', 'camera', 'destroy', 'build', 'transform', 'equip', 'title', 'fade']) assert.ok(kinds.has(k), `no ${k}`);
  assert.ok(a.steps.some((s) => s.chant), 'the chanted preparation spells');
  assert.ok(a.steps.some((s) => s.fight), 'the steps of the real fight');
  // places are kept from the scene's origin, so the same scene plays wherever it is put
  const c = compileScene(TRIAL_OF_ASH, { origin: { x: 0, z: 0 }, seed: 9 });
  const m0 = a.steps.find((s) => s.do === 'move'), m1 = c.steps.find((s) => s.do === 'move');
  assert.deepEqual(m0.to, m1.to);
  assert.deepEqual([a.origin, c.origin], [{ x: 100, z: 200 }, { x: 0, z: 0 }]);
});

test('a fight is fought by the game\'s battle rules, and the scene branches on how it came out (both ways)', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 16 && seen.size < 2; seed++) {
    const c = compileScene(TRIAL_OF_ASH, { origin: { x: 80, z: 80 }, seed });
    const v = c.vars.trial;
    assert.ok(v && ['a', 'b'].includes(v.winner) && v.decided, `seed ${seed}: ${JSON.stringify(v)}`);
    assert.ok(v.turns > 2);
    const branch = v.winner === 'a' ? 'corvin_wins' : 'ilse_wins', other = v.winner === 'a' ? 'ilse_wins' : 'corvin_wins';
    assert.ok(c.seqs.some((q) => q.id === branch) && !c.seqs.some((q) => q.id === other), `seed ${seed}: the ${branch} branch`);
    // the fallen side fell in the fight's own steps
    const loser = v.winner === 'a' ? 'ilse' : 'corvin';
    assert.ok(c.steps.some((s) => s.fight && s.do === 'die' && s.who === loser), `seed ${seed}: ${loser} falls`);
    seen.add(v.winner);
  }
  assert.equal(seen.size, 2, 'both endings happen across seeds');
  const s = compileScene(BRIDGE_SKIRMISH, { origin: { x: 80, z: 80 }, seed: 3 });
  assert.ok(s.vars.skirmish?.decided, 'the skirmish (three against four) is fought to an end');
});

test('buffs cast before a fight are on when it starts (and carry: false leaves one for show)', () => {
  const scene = (pre) => ({
    id: 'buff_t', actors: {
      k: { model: 'knight_kingdom', at: [-3, 0], face: 'm', unit: { base: 'imperial_captain', lvl: 20, abilities: ['power_strike'] } },
      m: { model: 'skeleton', at: [3, 0], face: 'k', unit: { base: 'skeleton_warrior', lvl: 22 } },
    },
    steps: [...pre, { do: 'fight', a: ['k'], b: ['m'], result: 'f', rounds: 30, seed: 11 }],
  });
  const run = (pre) => JSON.stringify(compileScene(scene(pre), { seed: 4 }).vars.f);
  const none = run([]);
  const buffed = run([{ do: 'chant', who: 'k', spells: ['fortress', 'war_cry'] }]);
  const shown = run([{ do: 'cast', who: 'k', spell: 'fortress', carry: false }, { do: 'cast', who: 'k', spell: 'war_cry', carry: false }]);
  assert.notEqual(buffed, none, 'the chanted buffs change the fight');
  assert.equal(shown, none, 'buffs only for show change nothing');
});

test('conditions: level, standing, rank, karma, flags, variables, bounty, the calendar, the save, and/or/not', () => {
  const X = { level: 30, factions: { guild: 60, erantel: -5 }, rank: 'gold', karma: -20, flags: { a: 1, b: 2 }, vars: { duel: { winner: 'a' } }, bounty: 0, day: 12, hour: 21, stance: 'servant', S: { player: { race: 'elf' } } };
  const yes = [{ level: 30 }, { level: { gte: 10, lt: 31 } }, { faction: 'guild', gte: 50 }, { faction: 'guild' }, { rank: 'silver' }, { rank: { lte: 'gold' } }, { karma: { lt: 0 } }, { flag: 'a' }, { flag: 'b', eq: 2 },
    { var: 'duel.winner', eq: 'a' }, { bounty: { eq: 0 } }, { day: { gte: 10 } }, { hour: [20, 21] }, { stance: ['servant', 'trader'] }, { path: 'player.race', in: ['elf'] },
    { any: [{ level: 99 }, { flag: 'a' }] }, { not: { flag: 'zzz' } }, [{ level: 1 }, { flag: 'a' }], null, true];
  const no = [{ level: 31 }, { faction: 'erantel' }, { faction: 'guild', lt: 50 }, { rank: 'mithril' }, { karma: { gte: 0 } }, { flag: 'zzz' }, { var: 'duel.winner', eq: 'b' }, { bounty: { gt: 0 } },
    { stance: 'enemy' }, { all: [{ level: 1 }, { flag: 'zzz' }] }, false];
  for (const c of yes) assert.equal(cond(c, X), true, JSON.stringify(c));
  for (const c of no) assert.equal(cond(c, X), false, JSON.stringify(c));
});

test('the calendar: once, every n days, days of the month, once a year, an exact moment', () => {
  const days = (when, d0, d1) => occurrences(when, d0 * DAY, d1 * DAY).map((t) => [Math.floor(t / DAY) + 1, (t % DAY) / HOUR]);
  assert.deepEqual(days({ day: 5, hour: 21 }, 0, 40), [[5, 21]]);
  assert.deepEqual(days({ every: 10, from: 3, hour: 6 }, 0, 40), [[3, 6], [13, 6], [23, 6], [33, 6]]);
  assert.deepEqual(days({ dom: [1, 11, 21], hour: 20 }, 0, 40), [[1, 20], [11, 20], [21, 20], [31, 20]]);
  // month 4 begins on day 31 (the game starts in month 3); once a year
  assert.deepEqual(days({ month: 4, dom: 2, hour: 9 }, 0, 400), [[32, 9], [392, 9]]);
  assert.deepEqual(occurrences({ at: 5000 }, 0, 9000), [5000]);
  assert.deepEqual(occurrences({ dom: 1 }, 0, 10), []);
});

test('places: actors, offsets from how they face, near, between, moved, and the world\'s own points', () => {
  const pos = { a: { x: 0, z: 0, dy: 0 }, b: { x: 10, z: 0, dy: 2 } }, yaw = { a: Math.PI / 2 };
  const near = (p, x, z) => { assert.ok(Math.abs(p.x - x) < 1e-9 && Math.abs(p.z - z) < 1e-9, `${JSON.stringify(p)} not ${x},${z}`); };
  near(resolvePlace([3, 4], pos), 3, 4);
  assert.equal(resolvePlace([3, 2, 4], pos).dy, 2);
  near(resolvePlace('b', pos), 10, 0);
  near(resolvePlace({ actor: 'a', off: [2, 0] }, pos, yaw), 2, 0); // facing +x: two ahead
  near(resolvePlace({ near: 'b', from: 'a', d: 1.5 }, pos), 8.5, 0);
  near(resolvePlace({ between: ['a', 'b'], k: 0.25 }, pos), 2.5, 0);
  near(resolvePlace({ at: 'b', off: [0, 3] }, pos), 10, 3);
  near(resolvePlace({ abs: [105, 210] }, pos, {}, { x: 100, z: 200 }), 5, 10);
  assert.equal(resolvePlace('nobody', pos), null);
});

test('blocks blasted away and raised on a real voxel world: undone on the stage, kept in the world\'s edits', () => {
  const W = stageWorld(), c = STAGE.centre;
  const top = W.surfaceY(c.x, c.z);
  const before = W.getBlock(c.x, top - 1, c.z);
  assert.ok(before, 'ground at the centre');
  const crater = destroyCells(W, { shape: 'crater', r: 3, depth: 2, leave: 'ash' }, { x: c.x, z: c.z, dy: 0 });
  assert.ok(crater.length > 10);
  const J = [];
  applyCells(W, crater, J);
  assert.ok(W.surfaceY(c.x, c.z) < top, 'the ground at the centre is lower');
  assert.equal(W.edits.size, 0, 'nothing kept without persist');
  undoCells(W, J);
  assert.equal(W.surfaceY(c.x, c.z), top);
  assert.equal(W.getBlock(c.x, top - 1, c.z), before);
  const wall = buildCells(W, { shape: 'pillar', material: 'STONEBRICK', height: 4, r: 1 }, { x: c.x + 20, z: c.z + 20, dy: 0 });
  applyCells(W, wall, null, true);
  assert.ok(W.edits.size > 0, 'kept in the world\'s edits (saved with the game)');
  assert.ok([...W.edits.values()].every((b) => b === B.STONEBRICK));
  // the edits come back on a fresh world, as from a save
  const W2 = stageWorld();
  W2.loadEdits(W.serializeEdits());
  const [gi] = [...W.edits.keys()], x = gi % W.X, z = Math.floor(gi / W.X) % W.Z, y = Math.floor(gi / (W.X * W.Z));
  assert.equal(W2.getBlock(x, y, z), B.STONEBRICK);
});

// ------------------------------------------------------------------------------------------------- world events
// A game, as much of one as the scheduler touches.
function fakeGame(S, world) {
  const log = { journal: [], toast: [], choice: [], rumor: [], battles: [] };
  const g = {
    S, world, log, settings: { timeScale: 20 }, city: null, stage: null, mode: 'explore', interrupt: false,
    player: { body: { pos: { x: 0, y: 30, z: 0 } } },
    journal: (t, imp) => log.journal.push([t, !!imp]),
    setFlag: (k, v) => { S.flags[k] = v; },
    factionRep: (f, n) => { S.factions[f] = (S.factions[f] || 0) + n; },
    rumor: (id, text) => log.rumor.push(text),
    ui: { toast: (t) => log.toast.push(t), choice: (t, opts) => log.choice.push([t, opts.map((o) => o.label)]), modalOpen: () => false },
    startBattle: (o) => { log.battles.push(o); return true; },
    placePlayer: (p) => { g.player.body.pos.x = p.x; g.player.body.pos.z = p.z; },
  };
  return g;
}
const newSave = (t = 7 * HOUR) => ({ t, player: { classes: { fighter: 20 }, karma: 0 }, factions: { guild: 0 }, flags: {}, bounty: {}, rank: 'gold', inv: [], coin: 100 });
const EVT_SCENE = {
  id: 'evt_scene', title: 'A Test of the Ground', actors: { w: { model: 'cultist', at: [0, -4], face: [0, 0] } },
  steps: [
    { do: 'say', who: 'w', text: 'Let the ground open.' },
    { do: 'destroy', at: [0, 0], shape: 'crater', r: 3, depth: 2, leave: 'ash' },
    { do: 'build', at: [8, 0], shape: 'pillar', material: 'STONEBRICK', height: 4 },
    { do: 'build', at: [-8, 0], shape: 'pillar', material: 'COBBLE', height: 3, persist: false },
    { do: 'set', var: 'outcome', value: 'burnt' },
  ],
};
const TEST_EVENT = {
  id: 'evt_test', title: 'The Opening of the Ground', scene: EVT_SCENE, when: { day: 3, hour: 9 }, where: { x: STAGE.centre.x, z: STAGE.centre.z, label: 'the plaza' },
  announce: 24, near: 60,
  access: { minLevel: 5, rules: [{ if: { bounty: { gt: 0 } }, verdict: 'hostile' }, { if: { rank: 'gold' }, verdict: 'watch' }], default: 'blocked' },
  guards: { ring: 20, actors: { g1: { model: 'knight_kingdom', name: 'A Warden', unit: { base: 'kingdom_knight', lvl: 10 } }, g2: { model: 'knight_kingdom', unit: { base: 'kingdom_knight', lvl: 10 } } }, cost: { faction: { guild: -3 }, journal: 'You drew steel on the wardens.' } },
  observe: [{ at: [0, -30], label: 'the far wall', need: ['watch', 'blocked'] }],
  consequences: [
    { flag: 'evt_test.done' },
    { if: { var: 'outcome', eq: 'burnt' }, journal: 'The plaza burned. ({how})', rumor: 'They say the plaza burned.' },
    { if: { var: 'seen' }, faction: { guild: 5 } },
    { if: { not: { var: 'seen' } }, var: { 'evt_test.heard': 1 } },
  ],
};

test('access to a world event follows who you are: level, rules in order, the default, a fought-past line', () => {
  const X = (o) => ({ ...condCtx(newSave()), ...o });
  assert.equal(verdict(TEST_EVENT, X({ level: 3 })).v, 'denied');
  assert.equal(verdict(TEST_EVENT, X({ bounty: 50 })).v, 'hostile', 'a price on your head comes first');
  assert.equal(verdict(TEST_EVENT, X({})).v, 'watch');
  assert.equal(verdict(TEST_EVENT, X({ rank: 'iron' })).v, 'blocked');
  const S = newSave(); S.rank = 'iron'; cineState(S).beaten['evt_test@1'] = 1;
  assert.equal(verdict(TEST_EVENT, condCtx(S), 'evt_test@1').v, 'watch');
  // the demo's event: guild standing or rank lets you in
  assert.equal(verdict(TRIAL_EVENT, X({ rank: 'none', factions: { guild: 45 } })).v, 'watch');
  assert.equal(verdict(TRIAL_EVENT, X({ rank: 'none', factions: { guild: 10 } })).v, 'blocked');
  // where you may watch from and where the guards stand
  const sp = spotsOf(TEST_EVENT);
  assert.deepEqual([sp[0].x, sp[0].z], [STAGE.centre.x, STAGE.centre.z - 30]);
  const posts = postsOf(TEST_EVENT);
  assert.equal(posts.length, 2);
  for (const p of posts) assert.ok(Math.abs(Math.hypot(p.x - STAGE.centre.x, p.z - STAGE.centre.z) - 20) < 1e-6);
});

test('a world event: word goes round, it happens unseen, what it did to the ground and its consequences stay', () => {
  TRIAL_EVENT.disabled = true; // only the test's own event on this calendar
  try {
    registerEvent(TEST_EVENT, { replace: true });
    assert.ok(SCENES.has('evt_scene'), 'its inline scene is registered with it');
    const W = stageWorld(), S = newSave(7 * HOUR), g = fakeGame(S, W), cw = new CineWorld(g);
    cw.tick();
    assert.ok(S.cine && S.cine.since === S.t, 'S.cine made when first needed');
    const start = 2 * DAY + 9 * HOUR, key = occKey(TEST_EVENT, start);
    // a day ahead: the journal hears of it, and the map marks it
    S.t = start - 23 * HOUR; cw.tick();
    assert.equal(g.log.journal.length, 1); assert.match(g.log.journal[0][0], /The Opening of the Ground.*the plaza/);
    assert.equal(cw.status().find((o) => o.key === key)?.phase, 'ahead');
    S.t = start - 30 * 60; assert.equal(cw.status().find((o) => o.key === key)?.phase, 'guarded');
    S.t = start + 10; cw.tick();
    assert.equal(cw.status().find((o) => o.key === key)?.phase, 'playing');
    assert.equal(g.interrupt, false, 'far away: nobody wakes you');
    // it ends with nobody there: it happens all the same
    const len = cw.runSec(TEST_EVENT, start);
    assert.ok(len >= 60);
    S.t = start + len + 60; cw.tick();
    const done = S.cine.done[key];
    assert.ok(done && done.how === 'missed');
    assert.equal(S.flags['evt_test.done'], true);
    assert.ok(g.log.journal.some(([t]) => t === 'The plaza burned. (missed)'));
    assert.deepEqual(g.log.rumor, ['They say the plaza burned.']);
    assert.equal(S.factions.guild, 0, 'not seen: no standing for seeing it');
    assert.equal(S.cine.vars['evt_test.heard'], 1);
    assert.equal(S.cine.vars.evt_test.outcome, 'burnt'); assert.equal(S.cine.vars.evt_test.seen, false);
    // the crater and the stone pillar are in the world's edits, the pillar marked persist: false is not
    const c = STAGE.centre;
    assert.ok(W.edits.size > 0);
    const kinds = new Set(W.edits.values());
    assert.ok(kinds.has(B.STONEBRICK) && kinds.has(B.ASH) && !kinds.has(B.COBBLE), [...kinds].join(','));
    assert.ok(W.getBlock(c.x + 8, W.surfaceY(c.x + 8, c.z) - 1, c.z) === B.STONEBRICK);
    // only once: ticking on changes nothing
    const n = g.log.journal.length; cw.tick(); S.t += DAY; cw.tick();
    assert.equal(g.log.journal.length, n);
    // and it is all in the save, as plain data
    const back = JSON.parse(JSON.stringify(S));
    assert.deepEqual(back.cine.done[key], done);
  } finally { TRIAL_EVENT.disabled = false; EVENTS.delete('evt_test'); }
});

test('watched: near it you are asked how to watch; seeing it counts; guards bar the line or fight', () => {
  TRIAL_EVENT.disabled = true;
  try {
    registerEvent(TEST_EVENT, { replace: true });
    const W = stageWorld(), S = newSave(7 * HOUR), g = fakeGame(S, W), cw = new CineWorld(g);
    cw.raisePosts = () => {}; cw.animatePosts = () => {}; // no renderer here
    cw.tick();
    const start = 2 * DAY + 9 * HOUR, key = occKey(TEST_EVENT, start);
    S.t = start + 5;
    g.player.body.pos.x = STAGE.centre.x + 3; g.player.body.pos.z = STAGE.centre.z + 3;
    cw.tick();
    assert.equal(g.interrupt, true, 'near it as it begins: woken');
    assert.ok(g.log.toast.some((t) => /beginning nearby/.test(t)));
    cw.frame(0.1);
    assert.equal(g.log.choice.length, 1);
    assert.deepEqual(g.log.choice[0][1], ['Watch it (cinematic)', 'Watch from where you stand', 'Not now']);
    // asked once at a place, not every frame
    cw.frame(0.3); assert.equal(g.log.choice.length, 1);
    // watched (as the player's onEnd would say): seeing it counts
    cw.finish(TEST_EVENT, start, { ...cw.compiled(TEST_EVENT, start).vars }, 'cinematic');
    assert.equal(S.factions.guild, 5);
    assert.equal(S.cine.vars.evt_test.seen, true);
    assert.equal(S.cine.vars['evt_test.heard'], undefined);
    // the next year's... a new save with a lower rank meets the guards' line
    const S2 = newSave(7 * HOUR); S2.rank = 'iron';
    const g2 = fakeGame(S2, stageWorld()), cw2 = new CineWorld(g2);
    cw2.raisePosts = () => {}; cw2.animatePosts = () => {};
    cw2.tick(); S2.t = start + 5;
    g2.player.body.pos.x = STAGE.centre.x + 2; g2.player.body.pos.z = STAGE.centre.z + 2;
    cw2.frame(0.1);
    assert.equal(g2.log.choice.length, 1);
    assert.match(g2.log.choice[0][0], /bar the way[\s\S]*the far wall/);
    assert.deepEqual(g2.log.choice[0][1], ['Turn back', 'Force your way past (2 to fight, and it will be remembered)']);
    assert.ok(Math.hypot(g2.player.body.pos.x - STAGE.centre.x, g2.player.body.pos.z - STAGE.centre.z) > TEST_EVENT.guards.ring - 1, 'pushed back over the line');
    // fighting them: a real battle with the guards' units, and the cost paid
    cw2.fightGuards({ ev: TEST_EVENT, key });
    assert.equal(g2.log.battles.length, 1);
    const bt = g2.log.battles[0];
    assert.equal(bt.enemies.length, 2); assert.equal(bt.meta.cine, key);
    assert.equal(S2.factions.guild, -3);
    bt.onEnd({ state: 'victory' });
    assert.equal(S2.cine.beaten[key], 1);
    assert.equal(verdict(TEST_EVENT, condCtx(S2), key).v, 'watch');
    // from the far wall, a blocked player may still watch
    const S3 = newSave(7 * HOUR); S3.rank = 'iron';
    const g3 = fakeGame(S3, stageWorld()), cw3 = new CineWorld(g3);
    cw3.raisePosts = () => {}; cw3.animatePosts = () => {};
    cw3.tick(); S3.t = start + 5;
    g3.player.body.pos.x = STAGE.centre.x; g3.player.body.pos.z = STAGE.centre.z - 30;
    cw3.frame(0.1);
    assert.equal(g3.log.choice.length, 1);
    assert.match(g3.log.choice[0][0], /You are at the far wall/);
  } finally { TRIAL_EVENT.disabled = false; EVENTS.delete('evt_test'); }
});

test('saves from before the engine load as they were, and nothing from before is played back', () => {
  TRIAL_EVENT.disabled = true;
  try {
    registerEvent(TEST_EVENT, { replace: true });
    // a save already past the event's day, made before the engine existed (no S.cine)
    const S = newSave(5 * DAY + 10 * HOUR), g = fakeGame(S, stageWorld()), cw = new CineWorld(g);
    assert.equal(S.cine, undefined);
    cw.tick();
    assert.ok(S.cine);
    assert.deepEqual(S.cine.done, {}, 'day 3\'s happened before this save knew of it: not played back');
    assert.equal(S.flags['evt_test.done'], undefined);
    assert.equal(g.log.journal.length, 0);
    // a save whose S.cine is missing parts (an older shape) is filled in
    const S2 = newSave(); S2.cine = { done: { 'x@1': { t: 1, how: 'missed' } } };
    const C = cineState(S2);
    assert.deepEqual(C.done, { 'x@1': { t: 1, how: 'missed' } });
    for (const k of ['ann', 'vars', 'beaten']) assert.deepEqual(C[k], {});
    assert.equal(C.since, S2.t);
  } finally { TRIAL_EVENT.disabled = false; EVENTS.delete('evt_test'); }
});

test('the engine is open: new scenes, events and step types are registered, not written into it', () => {
  assert.throws(() => registerScene({ id: 'trial_of_ash', steps: [] }), /already/);
  registerStep('test_wave', { doc: 'A test step.', params: { who: 'actor', times: 'number?' }, dur: (s) => (s.times || 1) * 0.5 });
  assert.ok(STEPS.test_wave);
  const def = { id: 'x_open', actors: { a: { model: 'cultist', at: [0, 0] } }, steps: [{ do: 'test_wave', who: 'a', times: 3 }, { do: 'say', who: 'a', text: 'Done.' }] };
  assert.equal(validateScene(def, R).ok, true);
  const c = compileScene(def);
  assert.equal(c.steps[0].dur, 1.5);
  assert.equal(c.steps[1].t0, 1.5);
  delete STEPS.test_wave;
  assert.equal(hashStr('a'), hashStr('a'));
});

test('the documentation\'s quick-start scene is valid and plays (docs/CINEMATICS.md)', async () => {
  const { readFileSync } = await import('node:fs');
  const md = readFileSync(new URL('../docs/CINEMATICS.md', import.meta.url), 'utf8');
  const block = md.split('## 1. Quick start')[1].match(/```js\n([\s\S]*?)```/)[1];
  const def = JSON.parse(block);
  const r = validateScene(def, R);
  assert.deepEqual(r.errors, []);
  const c = compileScene(def, { seed: 2 });
  assert.ok(c.vars.duel?.decided && c.length > 5);
});
