// What some racial advancements and awakenings are by nature (data/linegifts.js), as the plan's table of races says.
import test from 'node:test';
import assert from 'node:assert/strict';
process.env.OVERHAUL = '1';
const CH = await import('../js/rpg/character.js');
const { CLASSES } = await import('../js/data/classes.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { LINE_GIFTS, GIFT_ABILITIES } = await import('../js/data/linegifts.js');
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const { TALENTS } = await import('../js/data/unique.js');

const grid = (w = 13, h = 11, height = 20) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(height), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const who = (id, race, classes, sex = 'f', more = {}) => {
  const c = CH.newCharacter({ id, name: id, race, sex, attrs: { str: 14, dex: 14, con: 14, int: 14, wis: 14, cha: 14 }, ...more });
  c.classes = { ...classes };
  for (const [k, l] of Object.entries(classes)) for (let i = 1; i <= l; i++) for (const s of CLASSES[k].grants[i] || []) CH.rollSlot(c, k, s, new Set(), (_, from) => from[0]);
  const d = CH.derived(c); c.hp = d.maxHp; c.mp = d.maxMp; c.sp = d.maxSp;
  return c;
};
const fight = (a, b, ctx = {}) => {
  const B = new Battle({ grid: grid(), seed: 5, allies: [a], enemies: b, inv: [], ctx });
  B.start?.();
  return B;
};
const line = (race, adv, wake) => ({ [`rb_${race}`]: 15, [adv]: 10, ...(wake ? { [wake]: 5 } : {}) });

test('each is taught outright with its level, and says what it does', () => {
  for (const [k, at] of Object.entries(LINE_GIFTS)) for (const [l, ids] of Object.entries(at)) {
    assert.ok(CLASSES[k], k);
    for (const id of ids) {
      assert.ok(ABILITIES[id], id);
      assert.ok(CLASSES[k].grants[l].includes(id), `${k} ${l}`);
      const c = who('x', CLASSES[k].tree.root.slice(3), { [CLASSES[k].tree.root]: 15, ...(CLASSES[k].tree.up !== CLASSES[k].tree.root ? { [CLASSES[k].tree.up]: 10 } : {}), [k]: +l });
      assert.ok(CH.knownAbilities(c).includes(id), `${k} knows ${id}`);
    }
  }
  for (const [id, a] of Object.entries(GIFT_ABILITIES)) assert.ok(a.desc.length > 30 && !/undefined|NaN/.test(a.desc), id);
});

test('every true awakening of a vampire walks in the sun; a True Vampire at the last level cannot die twice either', () => {
  for (const [adv, wake] of [['ra_blood_knight', 'rw_true_vampire'], ['ra_blood_mage', 'rw_crimson'], ['ra_night_stalker', 'rw_nosferatu']]) {
    const c = who('v', 'vampire', line('vampire', adv, wake)), before = who('w', 'vampire', line('vampire', adv));
    assert.equal(CH.derived(before, { sun: true }).sunWeak, true, `${adv}: not yet`);
    assert.equal(CH.derived(c, { sun: true }).sunWeak, false, wake);
    assert.equal(CH.derived(c).immortal || 0, wake === 'rw_true_vampire' ? 1 : 0);
  }
  assert.ok(!/one level|Blood Magus/.test(ABILITIES.daywalker.desc + ABILITIES.true_immortality.desc));
});

test('the Gifted: the Born Talent grows; a Demigod chooses a second', () => {
  const plain = who('h', 'human', { rb_human: 15 }, 'm', { talent: 'prodigy' }), gifted = who('h', 'human', line('human', 'ra_gifted'), 'm', { talent: 'prodigy' });
  assert.equal(CH.hasTalent(plain, 'prodigy'), 1); assert.equal(CH.hasTalent(gifted, 'prodigy'), 2);
  assert.match(CH.uniqueState(gifted), /grown.*\+9%/);
  assert.ok(CH.needsTalent(gifted, 'rw_demigod'));
  assert.equal(CH.pickTalent(gifted, 'prodigy'), false, 'not the one they have');
  assert.ok(CH.pickTalent(gifted, 'affinity'));
  gifted.classes.rw_demigod = 1;
  assert.deepEqual(CH.talentsOf(gifted), [['prodigy', 2], ['affinity', 1]]);
  assert.ok(!CH.needsTalent(gifted, 'rw_demigod'));
  // one nobody chooses for still has two that differ, the same each time
  const npc = who('n', 'human', line('human', 'ra_gifted', 'rw_demigod'), 'f', { talent: 'lucky' });
  const T = CH.talentsOf(npc); assert.equal(T.length, 2); assert.notEqual(T[0][0], T[1][0]); assert.deepEqual(CH.talentsOf(npc), T);
  // in battle: Lucky Star twice, and every talent has a grown form
  const B = fight(unitFromChar(npc, 'ally'), [unitFromMonster('wolf', 'enemy')]);
  assert.equal(B.units[0].luck, 2);
  for (const [k, t] of Object.entries(TALENTS)) assert.ok(t.grown?.text && (!t.mods || t.grown.mods), k);
});

test('the Survivor takes less of what has already hurt them', () => {
  const c = who('s', 'human', line('human', 'ra_survivor'));
  const B = fight(unitFromChar(c, 'ally'), [unitFromMonster('wolf', 'enemy')]), [u, w] = B.units;
  const hit = (t) => { u.hp = u.maxHp = 5000; return B.damage(u, 100, t, w, {}); };
  const a = hit('fire'), b = hit('fire'); for (let i = 0; i < 6; i++) hit('fire'); const z = hit('fire');
  assert.ok(b < a && z < b, `${a} ${b} ${z}`);
  assert.ok(Math.abs(z / a - 0.65) < 0.03, 'up to 35%');
  assert.ok(Math.abs(hit('cold') / a - 1) < 0.03, 'another kind is new again');
});

test('the feud: a Moon Hunter\'s blow is worse for a vampire and will not close, and the other way round', () => {
  for (const [race, adv, foeRace] of [['werewolf', 'ra_moon_hunter', 'vampire'], ['vampire', 'ra_night_stalker', 'werewolf']]) {
    const c = who('a', race, line(race, adv)), foe = who('b', foeRace, { [`rb_${foeRace}`]: 15 }), man = who('m', 'human', { rb_human: 15 });
    const B = fight(unitFromChar(c, 'ally'), [unitFromChar(foe, 'enemy'), unitFromChar(man, 'enemy')]), [u, t, m] = B.units;
    assert.ok(Math.abs(B.arMult(u, t, ABILITIES.attack).m - B.arMult(u, m, ABILITIES.attack).m - 0.4) < 0.01);
    t.hp = 200; t.maxHp = 400; m.hp = 200; m.maxHp = 400;
    B.damage(t, 10, 'slash', u, {}); B.damage(m, 10, 'slash', u, {});
    assert.ok(B.has(t, 'feudwound') && !B.has(m, 'feudwound'));
    assert.equal(B.heal(t, 50, t), 0); assert.ok(B.heal(m, 50, m) > 0);
  }
});

test('a Doppelganger borrows one skill and the looks; the Faceless every skill, but of a boss only one', () => {
  const knight = who('k', 'human', { rb_human: 15, jb_knight: 15 });
  const run = (classes, foe, id) => {
    const B = fight(unitFromChar(who('d', 'slime', classes), 'ally'), [foe]), [u, t] = B.units;
    u.x = 5; u.z = 5; t.x = 6; t.z = 5; B.turn = u; u.acted = false; u.sp = u.maxSp; u.mp = u.maxMp;
    const had = u.abilities.length; B.uqAct(u, id, ABILITIES[id], 6, 5);
    return { B, u, t, more: u.abilities.length - had };
  };
  const one = run(line('slime', 'ra_doppelganger'), unitFromChar(knight, 'enemy'), 'borrowed_face');
  assert.ok(one.B.has(one.u, 'wears')); assert.equal(one.u.wore, one.t.uid); assert.equal(one.u.mimic.any.length, 1);
  assert.equal(one.u.mimicSkill, one.u.mimic.any[0], 'at 80%');
  const all = run(line('slime', 'ra_doppelganger', 'rw_faceless'), unitFromChar(knight, 'enemy'), 'perfect_copy');
  assert.ok(all.u.mimic.any.length >= 5, `${all.u.mimic.any.length} skills`); assert.equal(all.u.mimicSkill, null);
  for (const id of all.u.mimic.any) assert.equal(all.B.outOfReach(all.u, id), null, `${id}: its hands hold what the other holds`);
  for (let i = 0; i < 5; i++) all.B.uqStartTurn(all.u);
  assert.ok(!all.u.mimic && !all.B.has(all.u, 'wears') && all.u.abilities.every((id) => CH.knownAbilities(all.u.ref).includes(id)), 'and it is all gone again');
  const boss = unitFromMonster('shalltear', 'enemy'), b = run(line('slime', 'ra_doppelganger', 'rw_faceless'), boss, 'perfect_copy');
  assert.equal(b.u.mimic.any.length, 1);
});

test('an Arcane Core pays for its extra turns in MP, and never burns out', () => {
  const c = who('r', 'automaton', line('automaton', 'ra_mage_frame', 'rw_arcane_core'));
  const B = fight(unitFromChar(c, 'ally'), [unitFromMonster('wolf', 'enemy')]), u = B.units[0];
  u.hp = 1; let turns = 0;
  for (let i = 0; i < 60; i++) { B.round = i; u.ocNow = false; const mp = u.mp; B.uqEndTurn(u, false); if (u.ocNow) { turns++; assert.ok(u.mp < mp); } }
  assert.ok(turns >= 5, `${turns}`); assert.ok(u.alive && u.hp === 1); assert.ok(u.mp >= 0);
});
