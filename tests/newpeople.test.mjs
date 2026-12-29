// Who anyone is under the class tree (data/overhaul.js): a new character of each race with each plain weapon, the sets
// of the story's companions, and the healers whose own dead flesh holy light would burn.
process.env.OVERHAUL = '1';
import test from 'node:test';
import assert from 'node:assert/strict';
const CH = await import('../js/rpg/character.js');
const { startingKit, startingArms, armKind, PLAIN_KITS } = await import('../js/data/kits.js');
const { NEW_RACES, TREE_RACES, raceClass } = await import('../js/rpg/moveover.js');
const { TREE, TREE_CLASSES } = await import('../js/data/tree.js');
const { FOLLOWS, ROADS, KIND_SETS } = await import('../js/data/follows.js');
const { CLASSES } = await import('../js/data/classes.js');
const { CLASS_PICS } = await import('../js/data/classpics.js');
const { ITEMS } = await import('../js/data/items.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');

const HANDY = NEW_RACES.filter((race) => !CH.noHands({ race })), first = (race) => raceClass(race) || 'jb_warrior'; // (a Half-Elf has no class of their race's own)
// (owner: "bring all of the races back to charactrer creation. ive changed my mind on ridding them from it")
test('all thirty-seven races begin with any of the six weapons, trained in it, wearing it, and with the skill they chose', () => {
  assert.equal(NEW_RACES.length, 37); assert.equal(TREE_RACES.length, 15); assert.equal(HANDY.length, 35);
  for (const race of HANDY) for (const arm of Object.keys(PLAIN_KITS)) for (const sex of ['m', 'f']) {
    const who = `${race} ${arm} ${sex}`, cls = first(race), slot = CLASSES[cls].grants[1][0], opts = CH.slotOptions({ race, sex, classes: {} }, cls, slot);
    assert.equal(opts.length, 3, who);
    const c = CH.newCharacter({ id: 'player', isPlayer: true, name: 'Test', race, sex, cls, picks: { [slot]: opts[1] } }), inv = [];
    assert.deepEqual(c.classes, { [cls]: 1 }, who); assert.ok(CH.knownAbilities(c).includes(CH.slotForm(c, cls, opts[1])), `${who}: ${opts[1]}`);
    const kit = startingKit(race, cls, arm); c.firstArm = armKind(kit.equip.main);
    for (const [s, id] of Object.entries(kit.equip)) { assert.ok(ITEMS[id], id); CH.invAdd(inv, id, 1); CH.equipItem(c, inv, id, s); assert.equal(c.equip[s], id, `${who} wears ${id}`); }
    for (const [id] of kit.items) assert.ok(ITEMS[id], id);
    assert.ok(CH.derived(c).prof, `${who}: trained with ${c.equip.main}`);
    assert.ok(kit.coin > 0, who);
  }
});

// (owner: "players should be able to pick a base class from the start and add more starting weapon types")
test('every race with hands can begin as any of the sixteen base classes, with any weapon it teaches', () => {
  const kinds = new Set();
  for (const race of HANDY) for (const cls of Object.keys(TREE.job)) {
    const arms = startingArms(race, cls), own = armKind(startingKit(race, cls).equip.main), opts = CH.slotOptions({ race, sex: 'm', classes: {} }, cls, 's1');
    assert.ok(arms.includes(own), `${race} ${cls}: ${own}`); assert.ok(arms.length >= 2, `${race} ${cls}`);
    // (all but the two guns nobody can carry at level 1)
    for (const w of TREE_CLASSES[cls].weapons) assert.equal(arms.includes(w), !['assault_rifle', 'hand_cannon'].includes(w), `${cls}: ${w}`);
    for (const arm of arms) {
      kinds.add(arm);
      const who = `${race} ${cls} ${arm}`, c = CH.newCharacter({ id: 'player', isPlayer: true, name: 'Test', race, sex: 'm', cls, picks: { s1: opts[2] } }), inv = [], kit = startingKit(race, cls, arm); c.firstArm = arm;
      assert.deepEqual(c.classes, { [cls]: 1 }, who); assert.ok(CH.knownAbilities(c).includes(CH.slotForm(c, cls, opts[2])), `${who}: ${opts[2]}`);
      assert.equal(armKind(kit.equip.main), arm, who);
      for (const [s, id] of Object.entries(kit.equip)) { assert.ok(ITEMS[id], id); CH.invAdd(inv, id, 1); CH.equipItem(c, inv, id, s); }
      for (const [s, id] of Object.entries(kit.equip)) assert.equal(c.equip[s], id, `${who} wears ${id}`);
      assert.ok(CH.derived(c).prof, `${who}: trained with ${kit.equip.main}`);
      assert.ok(CLASS_PICS[`arm_${arm}`], `a picture of a ${arm}`);
    }
    assert.ok(arms.some((a) => ITEMS[startingKit(race, cls, a).equip.main].weapon?.ranged && a !== 'staff'), `${race} ${cls}: something that reaches`);
    // the race's own class stays open, and no mentor is needed for either
    const c = CH.newCharacter({ id: 'player', isPlayer: true, name: 'Test', race, sex: 'f', cls }); CH.teach(c, cls); c.pendingLevels = 2;
    const open = CH.levelChoices(c).filter((x) => x.ok).map((x) => x.id).sort();
    assert.deepEqual(open, [cls, raceClass(race)].filter(Boolean).sort(), `${race} ${cls}`);
  }
  assert.ok(kinds.size >= 30, 'kinds to begin with: ' + kinds.size);
});

test('a frost dragon and a magical beast begin with what they were born with, in every class that can be done with no hands', () => {
  for (const race of ['frost_dragon', 'magical_beast']) {
    const jobs = Object.keys(TREE.job).filter((k) => !CH.handsBar({ race }, k));
    assert.equal(jobs.length, 15); assert.ok(!jobs.includes('jb_alchemist'));
    for (const cls of [raceClass(race), ...jobs]) {
      const slot = CLASSES[cls].grants[1][0], opts = CH.slotOptions({ race, sex: 'f', classes: {} }, cls, slot);
      assert.equal(new Set(opts).size, 3, cls);
      const c = CH.newCharacter({ id: 'player', isPlayer: true, name: 'Test', race, sex: 'f', cls, picks: { [slot]: opts[2] } }), inv = [];
      assert.ok(CH.knownAbilities(c).includes(CH.slotForm(c, cls, opts[2])), `${race} ${cls}`);
      const kit = startingKit(race, cls); assert.ok(!kit.equip.main, 'nothing to hold');
      for (const [s, id] of Object.entries(kit.equip)) { CH.invAdd(inv, id, 1); CH.equipItem(c, inv, id, s); assert.equal(c.equip[s], id, `${race} ${cls} wears ${id}`); }
      if (cls !== raceClass(race)) { CH.teach(c, 'jb_alchemist'); c.pendingLevels = 1; const alch = CH.levelChoices(c).find((x) => x.id === 'jb_alchemist'); assert.ok(!alch?.ok); }
    }
  }
  const d = CH.newCharacter({ name: 'T', race: 'frost_dragon', sex: 'm', cls: 'young_dragon' }); CH.teach(d, 'jb_alchemist');
  assert.match(CH.classStatus(d, 'jb_alchemist').reqs?.[0]?.text || CH.classStatus(d, 'jb_alchemist').why || JSON.stringify(CH.classStatus(d, 'jb_alchemist')), /No hands/);
});

// (owner: "skills/passives should still have 3 options")
test('three to choose from at every level, whatever a race is born knowing or has no hands for', () => {
  for (const race of NEW_RACES.filter((r) => !TREE_RACES.includes(r))) for (const job of Object.keys(TREE.job)) {
    if (CH.handsBar({ race }, job)) continue;
    const c = CH.newCharacter({ id: 'player', isPlayer: true, name: 'Test', race, sex: 'm', cls: job }); c.taught = Object.fromEntries(Object.keys(TREE.job).map((k) => [k, 1]));
    for (let i = 0; i < 55; i++) {
      c.pendingLevels++;
      const open = CH.levelChoices(c).filter((x) => x.ok).map((x) => x.id), k = open.find((x) => CLASSES[x].racial) || open.find((x) => x === job) || open[0], known = CH.knownAbilities(c);
      CH.addClassLevel(c, k, false, (slot, from) => {
        const who = `${race} ${job}: ${k} ${slot} ${from}`;
        assert.equal(new Set(from).size, 3, who);
        for (const x of from) { const f = CH.slotForm(c, k, x); assert.ok(ABILITIES[f], who); assert.ok(!known.includes(f), `${who}: knows ${f}`); assert.equal(CH.handsNeed(c, f), null, `${who}: ${f}`); }
        return from[i % 3];
      });
    }
  }
});

const cost = (l) => l.reduce((n, k) => n + { base: 15, adv: 10, wake: 5 }[TREE_CLASSES[k].tree.step], 0);
test('the story\'s companions: the first nine come to a hundred, every step after what it needs, one awakening of each kind', () => {
  for (const [who, l] of Object.entries(FOLLOWS)) {
    for (const k of l) assert.ok(TREE_CLASSES[k], `${who}: ${k}`);
    assert.equal(cost(l.slice(0, 9)), 100, who);
    assert.equal(cost(l), { clementine: 115, hamsuke: 145 }[who] || 100, who);
    l.forEach((k, i) => { const T = TREE_CLASSES[k].tree; if (T.up) assert.ok(l.slice(0, i).includes(T.up), `${who}: ${k} before ${T.up}`); });
    for (const side of ['job', 'race']) {
      const mine = l.map((k) => TREE_CLASSES[k].tree).filter((T) => (T.side === 'kin' ? 'race' : T.side) === side);
      const two = who === 'hamsuke' && side === 'job' ? 2 : 1; // (Hamsuke may go the Warrior's road or the whole of the Martial Artist's: one of them, as anyone)
      assert.equal(mine.filter((T) => T.step === 'wake').length, two === 2 ? 4 : 1, `${who}: ${side}`);
      assert.equal(new Set(mine.filter((T) => T.step !== 'base').map((T) => T.root)).size, two, `${who}: advancements of one base (${side})`);
    }
  }
  // Martial Artist is hers as it is anyone's: the base opens all three of its advancements, and each its own awakening
  const T = TREE.job.jb_martial, h = CH.newCharacter({ id: 'hamsuke', name: 'Hamsuke', race: 'human', sex: 'f' });
  Object.assign(h, { monster: 'hamsuke', story: 'hamsuke', fixedKit: true });
  const up = (k, n) => { for (let i = 0; i < n; i++) { h.pendingLevels = 1; assert.ok(CH.addClassLevel(h, k), `${k} ${i + 1}`); } }, open = () => { h.pendingLevels = 1; return CH.levelChoices(h).filter((x) => x.ok).map((x) => x.id); };
  up('jb_martial', 15);
  for (const [a] of T.adv) assert.ok(open().includes(a), a);
  for (const [a, w] of T.adv) { up(a, 10); assert.ok(open().includes(w), w); }
  up('jw_titan', 5);
  assert.ok(!open().some((k) => /^j[aw]_/.test(k)), 'one awakening, and no other base\'s advancements');
  for (const [who, l] of [...Object.entries(ROADS), ...Object.entries(KIND_SETS)]) for (const k of l) assert.ok(CLASSES[k], `${who}: ${k}`);
});

const grid = (w = 11, h = 9) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const grown = (race, job, lvl = 15) => { const c = CH.newCharacter({ name: `${race} ${job}`, race, sex: 'm', cls: 'rb_' + race, rollSeed: 7 }); // (fixed skills: one healer in hundreds blesses the whole line instead)
  for (let i = 0; i < lvl; i++) CH.addClassLevel(c, job, true); CH.restore(c); return c; };
test('an undead Cleric mends the living and the dead with the dark form of the same skills, and does it alone', () => {
  let tried = 0;
  for (const race of ['skeleton', 'zombie', 'vampire', 'ghost']) {
    const healer = unitFromChar(grown(race, 'jb_cleric'), 'ally', { controlled: false }), dead = unitFromChar(grown('skeleton', 'jb_warrior'), 'ally', { controlled: false }), alive = unitFromChar(grown('human', 'jb_warrior'), 'ally', { controlled: false });
    const heals = healer.abilities.filter((a) => ABILITIES[a]?.kind === 'heal' && ABILITIES[a].power);
    assert.ok(heals.length, `${race} has a heal`);
    for (const who of [dead, alive]) {
      const b = new Battle({ grid: grid(), seed: 3, allies: [healer, who], enemies: [unitFromMonster('ogre', 'enemy', { lvl: 24 })], inv: [] });
      const foe = b.units.find((u) => u.side === 'enemy');
      Object.assign(healer, { x: 1, z: 4 }); Object.assign(who, { x: 2, z: 4 }); Object.assign(foe, { x: 10, z: 8 });
      for (const id of heals) assert.ok(b.healEffect(ABILITIES[id], who) === 'heal', `${race} ${ABILITIES[id].name} on ${who.name}`);
      healer.hp = healer.maxHp; who.hp = Math.round(who.maxHp * 0.2); healer.mp = healer.maxMp; healer.cds = {}; healer.moved = healer.acted = false; b.cur = healer;
      const was = who.hp; b.runAI(healer); tried++;
      assert.ok(who.hp > was, `${race} mends ${who.name}: ${was} to ${who.hp}`);
    }
  }
  assert.equal(tried, 8);
});

test('another race by the Seeds of the World Tree: the old race\'s own levels come back to choose, the job stays', () => {
  const c = CH.newCharacter({ name: 'Snik', race: 'goblin', sex: 'm', cls: 'rb_goblin' });
  for (let i = 0; i < 6; i++) { c.pendingLevels++; assert.ok(CH.addClassLevel(c, 'rb_goblin')); }
  for (let i = 0; i < 4; i++) CH.addClassLevel(c, 'jb_warrior', true);
  const L = CH.totalLevel(c), was = c.classes.rb_goblin;
  CH.changeRace(c, 'human');
  assert.equal(c.race, 'human');
  assert.deepEqual(c.classes, { jb_warrior: 4 }, 'no goblin levels in a human');
  assert.equal(c.pendingLevels, was, 'to choose again');
  assert.equal(CH.totalLevel(c) + c.pendingLevels, L);
  const open = CH.levelChoices(c).filter((x) => x.ok).map((x) => x.id);
  assert.ok(open.includes('rb_human') && open.includes('jb_warrior') && !open.includes('rb_goblin'), open.join(' '));
  assert.ok(!Object.keys(c.rolls || {}).some((k) => k.startsWith('rb_goblin')), 'and none of its skills');
});
