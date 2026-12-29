// Rolled skills (data/rolls.js, character.js rollSlot): every skill and passive a class teaches, job or racial, is a
// roll among three, which three depending on the race (its kind's options and its own before the class's; a racial
// class's from data/roll_racial.js), and a body can bar a class outright (a frost dragon has no hands for a katana). These check that every race has three good options in
// every slot of every class it can take, that the new skills are sound and say what they do, and that rolls are kept.
import './old_classes.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

const { ABILITIES, STATUS_NAMES } = await import('../js/data/abilities.js');
const { CLASSES } = await import('../js/data/classes.js');
const { RACES, RACE_ORDER } = await import('../js/data/races.js');
const { ROLL_SKILLS } = await import('../js/data/roll_skills.js');
const { KIN_SKILLS } = await import('../js/data/roll_kin.js');
const { RACIAL_SKILLS, RACIAL_POOLS } = await import('../js/data/roll_racial.js');
const { FORM_OF } = await import('../js/data/callings.js');
const RL = await import('../js/data/rolls.js');
const CH = await import('../js/rpg/character.js');

const { TRICK_CLASSES } = await import('../js/data/trick.js');
// Trap Trick's own tree (data/trick.js) is hers alone and teaches exactly what it names: nothing in it is rolled
// (data/rolls.js slotOptions falls back to the class's own skill), so it is left out of the pool checks here.
// (Rudeus's own five gave fixed skills, never a roll: data/greyrat.js)
const JOBS = Object.keys(CLASSES).filter((k) => !CLASSES[k].racial && !TRICK_CLASSES[k] && CLASSES[k].only !== 'rudeus');
const slots = (cls) => Object.entries(CLASSES[cls].grants || {}).flatMap(([lv, ids]) => ids.map((id) => [+lv, id]));
const NEW = { ...ROLL_SKILLS, ...KIN_SKILLS, ...RACIAL_SKILLS };
const RACIALS = Object.keys(CLASSES).filter((k) => CLASSES[k].racial && !TRICK_CLASSES[k]);

test('the new skills are their own: none replaces a skill the game already had', () => {
  for (const [id, a] of Object.entries(NEW)) assert.equal(ABILITIES[id], a, `${id} is shadowed by an older ability of that id`);
  for (const id of Object.keys(ROLL_SKILLS)) assert.ok(!KIN_SKILLS[id] && !RACIAL_SKILLS[id], `${id} is in two files`);
  for (const id of Object.keys(KIN_SKILLS)) assert.ok(!RACIAL_SKILLS[id], `${id} is in two files`);
  const names = new Map();
  for (const [id, a] of Object.entries(ABILITIES)) { if (names.has(a.name) && (NEW[id] || NEW[names.get(a.name)])) assert.fail(`${id} and ${names.get(a.name)} are both called ${a.name}`); names.set(a.name, id); }
});

test('every slot of every job class has a pool, and every pool names real skills of the slot\'s kind', () => {
  for (const cls of JOBS) for (const [, id] of slots(cls)) assert.ok(RL.POOLS[`${cls}:${id}`] || RL.POOLS[id], `${cls}: no pool for ${id}`);
  for (const [slot, xs] of Object.entries(RL.POOLS)) {
    const own = slot.split(':').pop();
    assert.equal(xs[0], own, `${slot}: the class's own skill comes first`);
    assert.equal(new Set(xs).size, xs.length, `${slot}: repeats`);
    for (const x of xs) {
      assert.ok(ABILITIES[x], `${slot}: ${x} does not exist`);
      assert.equal(ABILITIES[x].kind === 'passive', ABILITIES[own].kind === 'passive', `${slot}: ${x} is not the same kind (passive or not) as ${own}`);
    }
  }
  for (const L of [RL.KIN_POOLS, RL.RACE_POOLS]) for (const [who, m] of Object.entries(L)) for (const [slot, xs] of Object.entries(m)) {
    const own = slot.split(':').pop();
    assert.ok(ABILITIES[own], `${who}.${slot}: no such slot`);
    for (const x of xs) {
      assert.ok(ABILITIES[x], `${who}.${slot}: ${x} does not exist`);
      assert.equal(ABILITIES[x].kind === 'passive', ABILITIES[own].kind === 'passive', `${who}.${slot}: ${x} is the wrong kind`);
    }
  }
  for (const r of Object.keys(RL.RACE_POOLS)) assert.ok(RACES[r], `RACE_POOLS: no race ${r}`);
  for (const r of RACE_ORDER) assert.ok(RL.KINS[RL.kinOf(r)], `${r} has no kind`);
});

test('every race has three distinct, usable options in every slot of every class it can take', () => {
  let n = 0;
  for (const race of RACE_ORDER) {
    const c = CH.newCharacter({ race });
    for (const cls of JOBS) {
      if (!CH.classAllowed(race, cls)) continue;
      for (const [, id] of slots(cls)) {
        const o = CH.slotOptions(c, cls, id), f = o.map((x) => CH.raceSwap(c, x));
        assert.equal(o.length, 3, `${race} ${cls}:${id} offers ${o.join(', ')}`);
        assert.equal(new Set(f).size, 3, `${race} ${cls}:${id}: two options are the same skill`);
        for (const x of o) assert.equal(CH.unfitFor(c, CH.raceSwap(c, x), CH.raceSwap(c, x) !== x), null, `${race} ${cls}:${id}: ${x} is no use to it`);
        n++;
      }
    }
  }
  assert.ok(n > 3000);
});

test('the dead are offered no life-energy healing and no holy power; beasts nothing that needs hands', () => {
  for (const race of RACE_ORDER) {
    const c = CH.newCharacter({ race }), dead = !!CH.energyOf(race) && (RACES[race].undead || race === 'ghost');
    for (const cls of JOBS) if (CH.classAllowed(race, cls)) for (const [, id] of slots(cls)) for (const x of CH.slotOptions(c, cls, id)) {
      const f = CH.raceSwap(c, x), A = ABILITIES[f];
      if (dead && A.kind === 'heal' && f === x) assert.ok(A.energy || A.revive, `${race} ${cls}: ${f} heals with life energy`);
      if (CH.energyOf(race)) assert.notEqual(A.dtype, 'holy', `${race} ${cls}: ${f} is holy`);
      if (CH.noHands(c)) assert.equal(CH.handsNeed(c, f), null, `${race} ${cls}: ${f} needs hands`);
    }
  }
});

test('the same class is a different class for different peoples', () => {
  const opts = (race, cls, id) => CH.slotOptions(CH.newCharacter({ race }), cls, id);
  assert.ok(opts('orc', 'berserker', 'rage').includes('orc_blood_fury'));
  assert.ok(!opts('human', 'berserker', 'rage').includes('orc_blood_fury'));
  assert.ok(opts('ghost', 'samurai', 'iaijutsu').includes('phantom_draw'));
  assert.ok(opts('vampire', 'cleric', 'light_healing').includes('blood_siphon'));
  assert.ok(opts('skeleton', 'cleric', 'light_healing').includes('siphon_life'));
  assert.ok(!opts('skeleton', 'cleric', 'light_healing').includes('blood_siphon'));
  assert.ok(opts('frost_dragon', 'warrior', 'charge').includes('wing_dive'));
  assert.ok(opts('insectoid', 'samurai', 'two_weapon').includes('four_armed_style'));
  // a human cleric and a ghost cleric share none of their first healing
  const sw = (race, xs) => xs.map((x) => CH.raceSwap({ race }, x));
  const h = sw('human', opts('human', 'cleric', 'light_healing')), g = sw('ghost', opts('ghost', 'cleric', 'light_healing'));
  assert.equal(h.filter((x) => g.includes(x)).length, 0);
  // what only a people can roll shows on the creation screen
  assert.ok(CH.ownOptions({ race: 'orc' }, 'berserker', 'rage').includes('orc_blood_fury'));
  assert.deepEqual(CH.ownOptions({ race: 'human' }, 'berserker', 'rage'), []);
});

test('a body bars some classes: a frost dragon cannot be a samurai or a bard, but keeps a class it already has', () => {
  for (const cls of ['samurai', 'bard', 'gunner', 'alchemist', 'thief', 'ranger']) {
    assert.equal(CH.classAllowed('frost_dragon', cls), false, cls);
    assert.equal(CH.classAllowed('magical_beast', cls), false, cls);
    assert.equal(CH.classAllowed('human', cls), true, cls);
  }
  for (const cls of ['fighter', 'warrior', 'cleric', 'mage', 'monk', 'druid', 'shaman']) assert.equal(CH.classAllowed('frost_dragon', cls), true, cls);
  const d = CH.newCharacter({ race: 'frost_dragon', cls: 'warrior' });
  const st = CH.classStatus(d, 'samurai');
  assert.equal(st.barred, true);
  assert.match(st.reqs[0].text, /katana/);
  assert.ok(!CH.levelChoices(d).some((s) => s.id === 'samurai'));
  d.classes.bard = 2; // a dragon made a bard before the bar (an old save) keeps it and may go on
  assert.equal(CH.classStatus(d, 'bard').barred, undefined);
  // asked for at creation, a barred class falls back to fighter
  const e = CH.newCharacter({ race: 'frost_dragon', cls: 'samurai' });
  assert.deepEqual(Object.keys(e.classes), ['fighter']);
});

test('a level rolls each skill it teaches once, keeps it, and knows only what was rolled', () => {
  const c = CH.newCharacter({ race: 'human', cls: 'fighter', rollSeed: 12345 });
  const rolled = CH.rollsTaken(c);
  assert.equal(rolled.length, CLASSES.fighter.grants[1].length);
  const known = CH.knownAbilities(c);
  for (const r of rolled) {
    assert.ok(r.options.includes(r.choice));
    assert.ok(known.includes(CH.raceSwap(c, r.choice)), `${r.choice} not known`);
    for (const x of r.options) if (x !== r.choice) assert.ok(!known.includes(x) || x === 'attack', `${x} known though not rolled`);
  }
  // the same dice roll the same: a reload cannot reroll
  const again = CH.newCharacter({ race: 'human', cls: 'fighter', rollSeed: 12345 });
  assert.deepEqual(again.rolls, c.rolls);
  // levelling on rolls the new level's slots and says so
  c.pendingLevels = 1;
  const r = CH.addClassLevel(c, 'fighter');
  assert.deepEqual(r.rolls.map((x) => x.id), CLASSES.fighter.grants[2]);
  assert.ok(r.newAbilities.includes(CH.raceSwap(c, r.rolls[0].choice)));
  // what is rolled is kept: rolling the slot again does nothing
  assert.equal(CH.rollSlot(c, 'fighter', 'power_strike'), null);
});

test('each option is a third', () => {
  const n = 3000, count = {};
  for (let i = 0; i < n; i++) {
    const c = CH.newCharacter({ race: 'human', cls: 'thief', rollSeed: i * 7919 + 1 });
    const x = c.rolls['thief:nimble'];
    count[x] = (count[x] || 0) + 1;
  }
  assert.deepEqual(Object.keys(count).sort(), [...RL.POOLS.nimble].sort());
  for (const [x, k] of Object.entries(count)) assert.ok(k > n * 0.28 && k < n * 0.39, `${x}: ${k} of ${n}`);
});

test('a roll is never something already known; an undead cleric\'s roll is in negative energy', () => {
  const c = CH.newCharacter({ race: 'skeleton', cls: 'cleric', rollSeed: 99 });
  for (const r of CH.rollsTaken(c)) {
    const f = CH.raceSwap(c, r.choice), A = ABILITIES[f];
    if (A.kind === 'heal') assert.ok(A.energy === 'negative' || A.energy === 'spirit' || A.energy === 'none' || A.otherEnergy, `${f}`);
  }
  // a skill known from elsewhere is not rolled again
  const d = CH.newCharacter({ race: 'human' });
  d.learned.push('slash', 'sundering_blow');
  d.classes = {};
  CH.addClassLevel(d, 'fighter', true);
  assert.equal(d.rolls['fighter:power_strike'], 'power_strike');
});

test('saves from before rolls keep the class\'s own skills until rolled, once', () => {
  const c = CH.newCharacter({ race: 'human' });
  c.classes = { cleric: 4 }; delete c.rolls; // as a save from before
  assert.ok(CH.knownAbilities(c).includes('light_healing'));
  const slotsHeld = CH.unrolledSlots(c);
  assert.equal(slotsHeld.length, [1, 2, 4].reduce((s, l) => s + CLASSES.cleric.grants[l].length, 0));
  const rs = CH.rollOld(c);
  assert.equal(rs.length, slotsHeld.length);
  assert.equal(CH.unrolledSlots(c).length, 0);
  assert.deepEqual(CH.rollOld(c), []);
});

test('story characters learn what the story gives them; the Codex of Unmaking casts the dice again', () => {
  const s = CH.newCharacter({ race: 'human', cls: 'fighter', fixedKit: true });
  assert.deepEqual(s.rolls, {});
  assert.ok(CH.knownAbilities(s).includes('power_strike'));
  assert.equal(CH.rollsOn(s), false);
  const c = CH.newCharacter({ race: 'human', cls: 'fighter', rollSeed: 5 });
  const seed = c.rollSeed;
  CH.unmakeLevels(c);
  assert.deepEqual(c.rolls, {});
  assert.notEqual(c.rollSeed, seed);
  assert.equal(c.rolledOld, 2);
});

// ---------- racial classes roll too (data/roll_racial.js) ----------
// A racial class's own power has a pool of its race's (RACIAL_POOLS); a job's skill it also teaches (War Cry, Evasion)
// rolls as it does in the job, with the race's and its kind's options first.
test('every slot of every racial class has a pool: its own power with two of its race\'s, of the same kind', () => {
  for (const cls of RACIALS) for (const [, id] of slots(cls)) {
    const xs = RACIAL_POOLS[`${cls}:${id}`] || RACIAL_POOLS[id];
    if (!xs) { assert.ok(RL.POOLS[`${cls}:${id}`] || RL.POOLS[id], `${cls}: no pool for ${id}`); continue; }
    assert.equal(xs[0], id, `${cls}:${id}: the class's own comes first`);
    assert.equal(xs.length, 3, `${cls}:${id}: ${xs}`);
    assert.equal(new Set(xs).size, 3, `${cls}:${id}: repeats`);
    for (const x of xs) {
      assert.ok(ABILITIES[x], `${cls}:${id}: ${x} does not exist`);
      assert.equal(ABILITIES[x].kind === 'passive', ABILITIES[id].kind === 'passive', `${cls}:${id}: ${x} is the wrong kind`);
      if (x !== id) assert.ok(!FORM_OF[x], `${cls}:${id}: ${x} is another's, with forms of its own`);
    }
  }
  for (const k of Object.keys(RACIAL_POOLS)) if (k.includes(':')) { const [cls, id] = k.split(':'); assert.ok(CLASSES[cls]?.racial && slots(cls).some(([, x]) => x === id), `RACIAL_POOLS: no slot ${k}`); }
  for (const id of Object.keys(RACIAL_SKILLS)) assert.ok(Object.values(RACIAL_POOLS).some((xs) => xs.includes(id)), `${id} is in no pool`);
});

test('its own people are offered three in every racial slot, the class\'s own power among them', () => {
  let n = 0;
  for (const cls of RACIALS) {
    const race = CH.racialRoot(cls);
    if (!race) continue;
    const c = CH.newCharacter({ race });
    for (const [, id] of slots(cls)) {
      const o = CH.slotOptions(c, cls, id);
      assert.equal(o.length, 3, `${race} ${cls}:${id} offers ${o.join(', ')}`);
      assert.equal(new Set(o.map((x) => CH.raceSwap(c, x))).size, 3, `${race} ${cls}:${id}: two options are the same skill`);
      if (RACIAL_POOLS[`${cls}:${id}`] || RACIAL_POOLS[id]) assert.equal(o[0], id, `${race} ${cls}:${id}: the class's own is offered`);
      for (const x of o) assert.equal(CH.unfitFor(c, CH.raceSwap(c, x), CH.raceSwap(c, x) !== x), null, `${race} ${cls}:${id}: ${x} is no use to it`);
      n++;
    }
  }
  assert.ok(n >= 240, `${n} racial slots`);
});

test('a racial level is rolled and kept; the class\'s own keeps the form of your calling, the others have one form', () => {
  const mk = (seed) => { const c = CH.newCharacter({ name: 'v', race: 'vampire', cls: 'mage', rollSeed: seed }); c.pendingLevels = 9; return c; };
  const seen = new Set();
  for (let seed = 1; seed < 40; seed++) {
    const c = mk(seed);
    const r = CH.addClassLevel(c, 'vampire');
    assert.equal(r.rolls.length, 1);
    assert.deepEqual(r.rolls[0].options, ['blood_drain', 'crimson_kiss', 'night_claws']);
    const got = c.rolls['vampire:blood_drain'];
    seen.add(got);
    const k = CH.knownAbilities(c);
    if (got === 'blood_drain') {
      assert.equal(CH.slotPick(c, 'vampire', 'blood_drain'), 'blood_bolt', 'a vampire mage drains as a mage does');
      assert.ok(k.includes('blood_bolt') && !k.includes('blood_drain'));
    } else {
      assert.equal(CH.slotPick(c, 'vampire', 'blood_drain'), got);
      assert.ok(k.includes(got) && !k.includes('blood_bolt') && !k.includes('blood_drain'), `${got} only`);
    }
    // kept: another level elsewhere does not roll it again
    CH.addClassLevel(c, 'mage');
    assert.equal(c.rolls['vampire:blood_drain'], got);
  }
  assert.equal(seen.size, 3, 'each of the three comes up');
});

test('a save from before racial rolls may roll its racial levels, once, even if it rolled its job levels', () => {
  const c = CH.newCharacter({ name: 'v', race: 'vampire', cls: 'fighter', rollSeed: 3 });
  c.classes.vampire = 3;
  c.rolledOld = true; // it rolled its job levels when only those rolled
  const held = CH.unrolledSlots(c);
  assert.deepEqual(held.map(([k, id]) => `${k}:${id}`).sort(), ['vampire:blood_drain', 'vampire:charm_gaze']);
  assert.ok(CH.knownAbilities(c).includes(CH.callingSwap(c, 'blood_drain')), 'until then, the class\'s own');
  const rs = CH.rollOld(c);
  assert.equal(rs.length, 2);
  assert.equal(c.rolledOld, 2);
  assert.deepEqual(CH.unrolledSlots(c), []);
  assert.deepEqual(CH.rollOld(c), []);
});

test('the story\'s people keep their racial kit: nothing is rolled for them', () => {
  const s = CH.newCharacter({ name: 's', race: 'vampire', cls: 'cleric', fixedKit: true });
  s.pendingLevels = 9;
  for (let i = 0; i < 5; i++) assert.deepEqual(CH.addClassLevel(s, 'vampire').rolls, []);
  assert.deepEqual(s.rolls, {});
  const k = CH.knownAbilities(s);
  assert.ok(k.includes(CH.callingSwap(s, 'blood_drain')) && k.includes(CH.callingSwap(s, 'mist_form')));
  assert.deepEqual(CH.unrolledSlots(s), []);
});

// ---------- the new skills themselves ----------
const STATUSES = new Set(Object.keys(STATUS_NAMES));
const DTYPES = new Set(['weapon', 'fire', 'cold', 'lightning', 'acid', 'holy', 'negative', 'arcane', 'poison', 'pierce', 'blunt', 'slash', 'sonic']);
const KINDS = new Set(['melee', 'ranged', 'spell', 'heal', 'buff', 'debuff', 'summon', 'passive', 'utility']);
test('the new skills use only what the engine knows', () => {
  for (const [id, a] of Object.entries(NEW)) {
    assert.ok(a.name && a.desc, `${id}: name and text`);
    assert.ok(KINDS.has(a.kind), `${id}: kind ${a.kind}`);
    if (a.dtype) assert.ok(DTYPES.has(a.dtype), `${id}: dtype ${a.dtype}`);
    for (const s of [...(a.status || []), ...(a.selfStatus || [])]) assert.ok(STATUSES.has(s[0]) || s[0].startsWith('ward_'), `${id}: status ${s[0]}`);
    // (a Bard's songs cost nothing but time: each has a cooldown)
    if (a.kind !== 'passive') assert.ok(a.mp || a.sp || a.flask || (a.school === 'song' && a.cd), `${id}: costs nothing`);
    if (a.kind === 'passive') assert.ok(a.mods && Object.keys(a.mods).length, `${id}: a passive that does nothing`);
    // (a racial class's power needs no caster level, as its own skills need none)
    if (['arcane', 'divine', 'nature'].includes(a.school) && ['spell', 'heal', 'summon'].includes(a.kind) && !a.sp && !RACIAL_SKILLS[id]) assert.ok(a.tier, `${id}: a spell with no tier`);
    assert.ok(!('crit' in a), `${id}: an active skill's critical bonus is critBonus`);
    if (a.summon) assert.ok(a.summon.id && a.summon.turns, `${id}: summon`);
  }
});

test('the text of each new skill gives the numbers in its data', () => {
  const pct = (v) => `${Math.round(v * 100)}%`;
  const bad = [];
  for (const [id, a] of Object.entries(NEW)) {
    const d = a.desc;
    if (a.power && a.kind !== 'heal' && !a.hits) if (!d.includes(pct(a.power))) bad.push(`${id}: power ${pct(a.power)}`);
    if (a.base && !d.includes(String(a.base))) bad.push(`${id}: base ${a.base}`);
    for (const s of [...(a.status || []), ...(a.selfStatus || [])]) {
      if (s[1] < 1 && !d.includes(pct(s[1]))) bad.push(`${id}: ${s[0]} chance ${pct(s[1])}`);
      const held = a.holds && ['sleep', 'charm'].includes(s[0]) ? s[2] + a.holds : s[2]; // (a succubus's own: what lands, a turn longer)
      if (s[2] && !d.includes(String(held)) && !(s[2] === 1 && /next turn|1 turn|a turn/.test(d))) bad.push(`${id}: ${s[0]} ${s[2]} turns`);
    }
    if (a.range && typeof a.range === 'number' && a.range > 1 && !d.includes(String(a.range))) bad.push(`${id}: range ${a.range}`);
  }
  assert.deepEqual(bad, []);
});
