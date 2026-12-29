// The four guests growing through their own classes (rpg/guests.js, data/guests.js), read with the overhaul's switch on.
import test from 'node:test';
import assert from 'node:assert/strict';
process.env.OVERHAUL = '1';
const CH = await import('../js/rpg/character.js');
const { GUEST_SETS } = await import('../js/data/guests.js');
const { TREE_CLASSES } = await import('../js/data/tree.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { TRICK_CLASSES } = await import('../js/data/trick.js');
const { OPTIONS } = await import('../js/data/treekit.js');
const { followsOf } = await import('../js/data/follows.js');
const { guestTo, guestMove, guestLevels, oldKnown, oldClasses, infinityRoad } = await import('../js/rpg/guests.js');
const { spawnFrieren, collect, available, FRIEREN_BUILD } = await import('../js/sim/frieren.js');
const { spawnGreyrat, research } = await import('../js/sim/greyrat.js');
const { spawnRimuru, rimuruHour } = await import('../js/sim/rimuru.js');
const { spawnTrapTrick, trickHour, ttStartLevel } = await import('../js/sim/traptrick.js');
const { unitFromChar } = await import('../js/rpg/combat.js');
const { HOUR } = await import('../js/sim/time.js');

const WHO = ['frieren', 'rudeus', 'rimuru', 'trap_trick'];
const world = () => { const S = { npcs: {}, created: 7, t: 7 * HOUR, chests: {} }; spawnFrieren(S); spawnGreyrat(S); spawnRimuru(S); spawnTrapTrick(S); return S; };
const wakes = (c, side) => Object.keys(c.classes).filter((k) => TREE_CLASSES[k].tree.step === 'wake' && TREE_CLASSES[k].tree.side === side);

test('each road is a hundred levels, every step of it open when its turn comes', () => {
  for (const who of [...WHO, 'hellsing', 'gojo', 'sukuna']) {
    const c = CH.newCharacter({ id: who, name: who, race: GUEST_SETS[who].race, sex: who === 'hellsing' ? 'm' : 'f', fixedKit: true, rollSeed: 5 });
    if (who === 'rimuru') c.predation = { samples: 99, wins: 0, seen: {} };
    guestTo(c, 100);
    assert.equal(CH.totalLevel(c), 100, who);
    const want = {}; for (const [k, to, old] of GUEST_SETS[who].road) if (!old) want[k] = Math.max(want[k] || 0, to); // ('old': only for one who was on another road before)
    assert.deepEqual(c.classes, want, `${who}: just what the road says`);
    assert.ok(Object.keys(c.classes).every((k) => TREE_CLASSES[k] && followsOf(c).includes(k)), who);
    const jj = ['gojo','sukuna'].includes(who);
    if (jj) assert.equal(wakes(c,'own').length,2);
    for (const side of ['own', 'pet', 'job', 'race']) if (!jj || side !== 'own') assert.ok(wakes(c, side).length <= 1, `${who}: one ${side} awakening`);
    assert.ok(Object.keys(c.classes).filter((k) => TREE_CLASSES[k].tree.step === 'wake').length >= 2, `${who}: more than one kind of awakening`);
    assert.doesNotThrow(() => unitFromChar(c, 'ally', { controlled: false }));
  }
});

test('they start as they always have: the same level, all they knew', () => {
  const S = world(), T = (id) => S.npcs[id].traveler, know = (id) => CH.knownAbilities(T(id));
  assert.deepEqual(WHO.map((id) => CH.totalLevel(T(id))), [73, 48, 1, ttStartLevel(S)]);
  for (const id of WHO) assert.deepEqual(oldClasses(T(id)), [], id);
  assert.equal(T('frieren').classes.jw_archmage, 5, 'an Archmage already when you meet her');
  assert.ok(!Object.keys(T('rimuru').classes).some((k) => k.startsWith('j')), 'Rimuru has none of everyone\'s jobs');
  const were = { frieren: Object.fromEntries(FRIEREN_BUILD), rudeus: { mage: 15, silent_magic: 15, earth_magic: 10, storm_magic: 5, engineering: 3 } };
  for (const [id, old] of Object.entries(were)) {
    const lost = oldKnown(T(id), old).filter((a) => !/^(rc_|uq_|pt_)/.test(a) && !know(id).includes(a));
    assert.deepEqual(lost, [], id);
  }
  for (const id of WHO) { const c = T(id); assert.equal(new Set(c.learned).size, c.learned.length, `${id}: nothing learned twice`); assert.equal(c.pendingLevels, 0, id); }
});

test('alone, each goes on along the road: her chests, his studies, his hunts, her nights', () => {
  const S = world(), g = { S, coop: null };
  // Frieren: levels earned are taken at once
  const f = S.npcs.frieren; CH.gainXP(f.traveler, 4e6); assert.ok(f.traveler.pendingLevels > 0); guestLevels(f.traveler);
  assert.ok(f.traveler.pendingLevels === 0 && CH.totalLevel(f.traveler) > 73);
  // Rudeus: his Magic Armor's ranks come with his levels as Magic Armor Pilot, up to MK Zero
  const r = S.npcs.rudeus; for (let i = 0; i < 60; i++) research(r);
  assert.equal(r.lvl, 100); assert.ok(CH.knownAbilities(r.traveler).includes('mk_rank_31')); assert.equal(r.traveler.preset, 'rudeus_master');
  // Rimuru: a person from the fifth level, his last shape at 75
  const m = S.npcs.rimuru; for (let h = 0; h < 24 * 40; h++) { S.t = h * HOUR; rimuruHour(g, h % 24); }
  assert.ok(m.lvl > 10, `level ${m.lvl}`); assert.equal(m.traveler.pendingLevels, 0); assert.match(m.preset, /^rimuru/); assert.deepEqual(oldClasses(m.traveler), []);
  // Trap Trick: her nights
  const t = S.npcs.trap_trick, was = t.lvl; for (let d = 41; d < 80; d++) { S.t = (d * 24 + 12) * HOUR; trickHour(g, 12); }
  assert.ok(t.lvl > was, `${was} to ${t.lvl}`); assert.equal(t.traveler.pendingLevels, 0); assert.deepEqual(oldClasses(t.traveler), []);
});

test('a guest from before the tree changes over once: the same level and gear, nothing forgotten, no less of anything that counts', () => {
  const olds = {
    frieren: { warrior: 1, alchemist: 1, mage: 15, magic_scholar: 15, elementalist: 15, mana_specialist: 10, archmage: 5, ancient_magus: 5, arcane_researcher: 10, grand_magus: 5, magical_theorist: 10, spellbreaker: 5 },
    rudeus: { mage: 15, silent_magic: 15, earth_magic: 10, storm_magic: 5, engineering: 9, mk_pilot: 31 },
    rimuru: { tempest_1: 4, tempest_5: 10, tempest_15: 15, tempest_30: 20, tempest_50: 25, tempest_75: 5 },
    trap_trick: { magician: 5, cats_paw: 3, grand_prestidigitator: 10, arcane_harlequin: 5, arcane_jester: 3, hex_dealer: 4 },
  };
  for (const [who, classes] of Object.entries(olds)) {
    const c = CH.newCharacter({ id: who, name: who, race: GUEST_SETS[who].race, sex: 'f', fixedKit: true, rollSeed: 5 });
    if (who === 'rimuru') c.predation = { samples: 99, wins: 0, seen: {} };
    c.classes = { ...classes }; c.gv = CH.GROWTH_V;
    c.learned = ['fly', 'fireball']; c.equip.acc1 = 'ring_health'; c.xp = 123; c.attrPoints = 2;
    const L = CH.totalLevel(c), knew = CH.knownAbilities(c).filter((a) => !/^(attack$|rc_|uq_|pt_|mk_rank_)/.test(a)), equip = { ...c.equip };
    CH.restore(c); c.hp = Math.round(CH.derived(c).maxHp / 2);
    const was = CH.derived(c);
    assert.ok(guestMove(c), who);
    assert.equal(CH.totalLevel(c), L, who); assert.deepEqual(oldClasses(c), [], who);
    const know = CH.knownAbilities(c); assert.deepEqual(knew.filter((a) => !know.includes(a)), [], `${who} forgets nothing`);
    assert.equal(c.equip.acc1, equip.acc1); assert.equal(c.xp, 123); assert.equal(c.attrPoints, 2); assert.equal(c.pendingLevels, 0);
    const now = CH.derived(c); // (what they fight with: a tenth either way is the road's own shape)
    for (const k of ['maxHp', 'maxMp', 'maxSp', who === 'trap_trick' ? 'tatk' : 'matk', 'def', 'mdef', 'eva', 'acc']) assert.ok(now[k] >= was[k] * 0.9 - 1, `${who} ${k}: ${was[k]} to ${now[k]}`);
    const half = c.hp / CH.derived(c).maxHp; assert.ok(half > 0.45 && half < 0.55, `${who}: as hurt as before`);
    assert.ok(!guestMove(c), `${who}: once`);
  }
  assert.ok(!guestMove(CH.newCharacter({ name: 'Somebody', race: 'human', sex: 'f', rollSeed: 5 })), 'nobody else');
});

test('every trick, spell and technique the old classes taught them has a place in the new ones', () => {
  const taught = (who, sex) => new Set(followsOf({ id: who }).flatMap((k) => [...Object.values(OPTIONS[k]?.[sex] || {}).flat(), ...Object.values(TREE_CLASSES[k].grants || {}).flat()]));
  const T = taught('trap_trick', 'f');
  for (const [k, C] of Object.entries(TRICK_CLASSES)) for (const a of Object.values(C.grants || {}).flat()) assert.ok(T.has(a), `${k}: ${ABILITIES[a]?.name || a}`);
});

test('Gojo\'s own road takes Infinity to 15, and one from before whom nobody chose for goes that way too, once', async () => {
  const { buildSorcerer } = await import('../js/sim/jujutsu.js');
  const road = GUEST_SETS.gojo.road, before = [...road.slice(0, 3), ['gb_infinity', 8], ['gb_six_eyes', 7], ...road.slice(4)], sorted = (o) => Object.entries(o).sort();
  const old = (L) => { GUEST_SETS.gojo.road = before; try { return buildSorcerer('gojo', L); } finally { GUEST_SETS.gojo.road = road; } };
  assert.equal(buildSorcerer('gojo', 70).classes.gb_infinity, 15); assert.ok(CH.knownAbilities(buildSorcerer('gojo', 70)).includes('k_infinite_distance'));
  for (const L of [36, 70, 84, 100]) {
    const c = old(L), want = buildSorcerer('gojo', L); assert.ok(c.classes.gb_six_eyes > 0);
    c.anew = 1; c.attrPoints = 3; (c.picked ||= {})['gb_infinity:s2'] = c.rolls['gb_infinity:s2'] = 'k_half_and_half_again'; want.rolls['gb_infinity:s2'] = 'k_half_and_half_again';
    c.hp = Math.round(CH.derived(c).maxHp / 2);
    assert.ok(infinityRoad(c), `level ${L}`);
    assert.deepEqual(c.classes.gb_six_eyes, undefined); assert.deepEqual(sorted(c.classes), sorted(want.classes)); assert.deepEqual(sorted(c.rolls), sorted(want.rolls), 'what was chosen in Infinity stays');
    for (const a of CH.ATTRS) assert.ok(Math.abs((c.grow[a] || 0) - (want.grow[a] || 0)) < 1e-6, a);
    assert.equal(CH.totalLevel(c), L); assert.equal(c.attrPoints, 3); assert.equal(c.pendingLevels, 0); assert.equal(c.anew, 1, 'his classes can still be chosen');
    const half = c.hp / CH.derived(c).maxHp; assert.ok(half > 0.45 && half < 0.55); assert.ok(!infinityRoad(c), 'once');
  }
  // anyone a player chose for keeps what was chosen
  const no = (why, f) => { const c = old(70); f(c); const was = { ...c.classes }; assert.ok(!infinityRoad(c), why); assert.deepEqual(c.classes, was, why); };
  no('his classes were chosen anew', (c) => { c.anew = 0; });
  no('a skill of Six Eyes was chosen', (c) => { (c.picked ||= {})['gb_six_eyes:s1'] = c.rolls['gb_six_eyes:s1']; });
  no('another class was taken', (c) => { c.pendingLevels = 1; CH.addClassLevel(c, 'gb_six_eyes'); });
  no('the player plays as him', (c) => { c.isPlayer = true; });
  assert.ok(!infinityRoad(buildSorcerer('sukuna', 70)));
});
