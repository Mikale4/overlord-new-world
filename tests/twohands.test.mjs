// Two-handed weapons (data/twohands.js, rpg/twohands.js; the owner's #446 and #447): what makes up for the slot they
// take. Affixes count twice on them, both arms are behind a blow, and each kind has a perk of its own.
import test from 'node:test';
import assert from 'node:assert/strict';
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const CH = await import('../js/rpg/character.js');
const AF = await import('../js/data/affixes.js');
const { ITEMS, WEAPONS } = await import('../js/data/items.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { HEFT, heftRows, heftWorth, affixTimes, bothArms } = await import('../js/data/twohands.js');
const { packBattle, unpackBattle } = await import('../js/rpg/battlepack.js');

const W = 16, flat = () => ({ w: W, h: W, ox: 0, oz: 0, height: new Int16Array(W * W).fill(20), blocked: new Uint8Array(W * W), water: new Uint8Array(W * W), blockH: new Float32Array(W * W) });
function hero(main, cls = 'jb_warrior', attrs = {}) {
  const c = CH.newCharacter({ fixedKit: true, name: 'Hero', sex: 'm', race: 'human', cls, isPlayer: true, attrs: { str: 16, dex: 12, con: 12, int: 10, wis: 10, cha: 10, ...attrs } });
  for (let i = 0; i < 9; i++) { c.pendingLevels = 1; CH.addClassLevel(c, cls); }
  c.equip = { main }; CH.restore(c);
  return c;
}
// a fight with everybody where the test puts them; every blow lands, nothing is a critical hit, the dice all the same
function fight(main, foes, { cls, foe = 'ogre', seed = 3, attrs } = {}) {
  const me = unitFromChar(hero(main, cls, attrs), 'ally', { uid: 'me' });
  const es = foes.map((_, i) => unitFromMonster(foe, 'enemy', { uid: 'e' + i, lvl: 60 }));
  const b = new Battle({ grid: flat(), seed, allies: [me], enemies: es, inv: [] });
  const u = b.units.find((q) => q.uid === 'me'); u.x = 4; u.z = 8; u.fx = 1; u.fz = 0; u.s.acc = 500; u.s.crit = 0; u.s.art = null; u.traits.clear(); u.s.dmg = [20, 20];
  foes.forEach(([x, z], i) => { const e = b.units.find((q) => q.uid === 'e' + i); e.x = x; e.z = z; e.fx = -1; e.fz = 0; e.s.eva = 0; e.s.counter = 0; e.s.crit = 0; e.hp = e.maxHp = 5000; });
  b.cur = u; u.acted = false; b.events.length = 0;
  return { b, u, E: (i) => b.units.find((q) => q.uid === 'e' + i), lost: (i) => 5000 - b.units.find((q) => q.uid === 'e' + i).hp };
}
const hit = (F, x, z) => { F.u.acted = false; F.b.cur = F.u; return F.b.act(F.u, 'attack', x, z); };
const mean = (kind, at, n = 12, prep = null, o = {}) => { let s = 0; for (let i = 1; i <= n; i++) { const F = fight(`${kind}_steel`, [at], { ...o, seed: i * 11 }); prep?.(F); hit(F, ...at); s += F.lost(0); } return s / n; };

test('affixes count twice on every two-handed weapon, guns included, and it says so', () => {
  const aff = { keen: 16, brutal: 16, cruel: 16, sundering: 16, vampiric: 16 };
  const id = AF.forgeId('worldsunder', aff), p = ITEMS.worldsunder, t = ITEMS[id];
  assert.equal(t.dmg[0], p.dmg[0] + 10);
  assert.equal(t.weapon.crit, (p.weapon.crit || 0) + 2 * (10 + 5)); // Keen V, and the Executioner's resonance
  assert.ok(Math.abs(t.mods.drain - (p.mods?.drain || 0) - 0.3) < 1e-9);
  const one = ITEMS[AF.forgeId('kingsfall', aff)];
  assert.equal(one.dmg[0], ITEMS.kingsfall.dmg[0] + 5, 'one hand: once');
  assert.ok(Object.keys(t.affixes).length === 5 && AF.FORGE_SLOTS.world === 5, 'the same room as ever');
  const row = (it, k) => CH.itemStats(it).find((r) => r.label === k)?.value;
  assert.match(row(t, 'Affix: Cruel V'), /^\+10 damage/);
  assert.match(row(one, 'Affix: Cruel V'), /^\+5 damage/);
  assert.match(row(t, 'Resonance: Executioner\'s'), /\+10% critical chance/);
  assert.equal(row(p, 'Affixes'), 'each one worked into it counts twice');
  for (const k of ['pistol_steel', 'revolver_steel', 'longsword_steel', 'iron_shield']) assert.equal(affixTimes(ITEMS[k]), 1, k);
  for (const it of Object.values(ITEMS)) if (it.type === 'weapon' && it.weapon) assert.equal(affixTimes(it), it.weapon.two ? 2 : 1, it.id);
  for (const k of ['musket_steel', 'rifle_steel', 'repeater_steel', 'assault_rifle_steel', 'shotgun_steel', 'hand_cannon_steel', 'longbow_steel', 'staff_oak']) assert.equal(affixTimes(ITEMS[k]), 2, k);
  for (const k of ['doomsayer', 'thousand_yard_silence']) { // the World musket and the World rifle (#453)
    const g = ITEMS[AF.forgeId(k, aff)];
    assert.equal(g.dmg[0], ITEMS[k].dmg[0] + 10, k);
    assert.match(row(g, 'Affix: Cruel V'), /^\+10 damage/);
    assert.equal(row(ITEMS[k], 'Affixes'), 'each one worked into it counts twice');
  }
  // a chance is a chance: never past the most it can be
  assert.ok(ITEMS[AF.forgeId('worldsunder', { venomous: 16 })].onHits?.every((h) => h[1] <= 0.6) ?? ITEMS[AF.forgeId('worldsunder', { venomous: 16 })].onHit[1] <= 0.6);
});

test('both arms: the attribute and the classes add twice to a two-handed melee weapon\'s blow', () => {
  const d1 = CH.derived(hero('longsword_steel')), d2 = CH.derived(hero('greatsword_steel'));
  const adds = Math.floor((d2.A.str - 10) / 2) + d2.bab * 0.5; // (what passives add to a blow is as it was)
const own = (d) => d.passives.filter((p) => p.active).reduce((n, p) => n + (p.mods?.atkFlat || 0), 0);
  assert.ok(adds > 3 && Math.abs((d2.atkFlat - own(d2)) - (d1.atkFlat - own(d1)) - adds) < 1e-9, `${d1.atkFlat} → ${d2.atkFlat}, ${adds}`);
  for (const k of ['greatsword', 'greataxe', 'warhammer', 'halberd', 'spear', 'scythe', 'fans']) assert.ok(bothArms(WEAPONS[k]), k);
  for (const k of ['longsword', 'staff', 'longbow', 'rifle', 'dagger', 'wand']) assert.ok(!bothArms(WEAPONS[k]), k);
});

test('each kind has a perk of its own, in words, and no two are the same', () => {
  const said = new Set();
  for (const [k, h] of Object.entries(HEFT)) {
    assert.equal(WEAPONS[k].heft, h, k); assert.ok(WEAPONS[k].two, k);
    const rows = heftRows(h); assert.ok(rows.length && rows.every(([a, t]) => a && t && !/undefined|NaN/.test(t)), k);
    for (const [a] of rows) { assert.ok(!said.has(a), a); said.add(a); }
    if (k !== 'staff') assert.ok(heftWorth(h) > 1, k);
    assert.ok(CH.itemStats(Object.values(ITEMS).find((it) => it?.kind === k && it.weapon?.heft)).some((r) => r.label === rows[0][0]), k);
  }
});

test('greatsword: the swing carries on into one more foe beside you', () => {
  const F = fight('greatsword_steel', [[5, 8], [4, 9], [4, 7]]);
  hit(F, 5, 8);
  assert.ok(F.lost(0) > 0);
  assert.equal([F.lost(1), F.lost(2)].filter((x) => x > 0).length, 1, 'one more, not both');
  const A = fight('greatsword_steel', [[5, 8], [9, 8]]); hit(A, 5, 8); assert.equal(A.lost(1), 0, 'nobody out of reach');
  const L = fight('longsword_steel', [[5, 8], [4, 9]]); hit(L, 5, 8); assert.equal(L.lost(1), 0);
});

test('greataxe: more to a foe under half its HP, and a kill brings the next turn sooner', () => {
  const full = mean('greataxe', [5, 8]), low = mean('greataxe', [5, 8], 12, (F) => { F.E(0).maxHp = 12000; });
  assert.ok(low > full * 1.2, `${full} → ${low}`);
  const F = fight('greataxe_steel', [[5, 8], [12, 2]]); F.E(0).hp = 1; const ct = F.u.ct; hit(F, 5, 8);
  assert.ok(!F.E(0).alive && F.u.ct === ct + 25);
});

test('warhammer: dents add up to five, for whoever strikes next, and go with a packed battle', () => {
  const F = fight('warhammer_steel', [[5, 8]]);
  for (let i = 0; i < 7; i++) hit(F, 5, 8);
  const d = F.b.stat(F.E(0), 'dented');
  assert.ok(Math.abs(d.value - 0.25) < 1e-9);
  const friend = unitFromChar(hero('longsword_steel'), 'ally', { uid: 'pal' }); friend.x = 5; friend.z = 9; F.b.units.push(friend);
  const c = F.b.attackCalc(friend, F.E(0), ABILITIES.attack), was = c.mult; d.value = 0;
  assert.ok(Math.abs(was - F.b.attackCalc(friend, F.E(0), ABILITIES.attack).mult - 0.25) < 1e-9);
  d.value = 0.25;
  const P = unpackBattle(JSON.parse(JSON.stringify(packBattle(F.b))));
  assert.ok(Math.abs(P.stat(P.units.find((q) => q.uid === 'e0'), 'dented').value - 0.25) < 1e-9);
});

test('halberd: whoever steps into its reach is struck and stopped, once a round', () => {
  const F = fight('halberd_steel', [[10, 8]]), e = F.E(0);
  F.b.cur = e; e.moved = false; F.b.walk(e, [[10, 8], [9, 8], [8, 8], [7, 8], [6, 8], [5, 8]]);
  assert.deepEqual([e.x, e.z], [6, 8], 'at the point of it, no further');
  assert.ok(F.lost(0) > 0);
  const hp = e.hp; e.x = 8; F.b.walk(e, [[8, 8], [7, 8], [6, 8], [5, 8]]);
  assert.ok(e.x === 5 && e.hp === hp, 'once a round');
  F.b.startTurn(F.u); assert.ok(!F.u.warded);
  assert.equal(F.b.pathThreats(e, [[8, 8], [7, 8], [6, 8]]).filter((x) => x.kind === 'ward').length, 1, 'the move preview says so');
});

test('spear: harder at two cells, and through to the one behind', () => {
  assert.ok(mean('spear', [6, 8]) > mean('spear', [5, 8]) * 1.12);
  const F = fight('spear_steel', [[5, 8], [6, 8], [5, 9]]); hit(F, 5, 8);
  assert.ok(F.lost(0) > 0 && F.lost(1) > 0 && !F.lost(2));
});

test('scythe: some of the harm comes back, and it has a share of every foe that falls near', () => {
  const F = fight('scythe_steel', [[5, 8], [6, 8]]); F.u.hp = 20; hit(F, 5, 8);
  assert.ok(F.u.hp > 20);
  const hp = F.u.hp; F.b.kill(F.E(1), null); assert.ok(F.u.hp >= Math.min(F.u.maxHp, hp + Math.round(F.u.maxHp * 0.12)));
  const far = fight('scythe_steel', [[5, 8], [14, 14]]); far.u.hp = 20; far.b.kill(far.E(1), null); assert.equal(far.u.hp, 20);
});

test('war fans: a blow that lands is followed by one from the other fan', () => {
  const F = fight('fans_steel', [[5, 8]], { cls: 'jb_martial', attrs: { dex: 16, cha: 14 } }); F.b.events.length = 0; hit(F, 5, 8);
  assert.equal(F.b.events.filter((e) => e.type === 'act' && e.follow).length, 1);
});

test('bows: a long draw for a long shot, and a short bow is ready again sooner; a staff channels', () => {
  assert.ok(mean('longbow', [12, 8], 12, null, { cls: 'jb_ranger' }) > mean('longbow', [7, 8], 12, null, { cls: 'jb_ranger' }) * 1.3);
  const F = fight('shortbow', [[8, 8]], { cls: 'jb_ranger' }), ct = F.u.ct; assert.ok(hit(F, 8, 8) !== false); assert.equal(F.u.ct, ct + HEFT.shortbow.quick);
  hit(F, 8, 8); assert.equal(F.u.ct, ct + HEFT.shortbow.quick, 'once a turn');
  const H = HEFT.staff.channel, c = hero('staff_oak', 'jb_arcane', { int: 16 }), d = CH.derived(c); HEFT.staff.channel = 0; const d0 = CH.derived(c); HEFT.staff.channel = H;
  assert.ok(Math.abs(d.matk / d0.matk - 1 - H) < 1e-9 && Math.abs(d.heal / d0.heal - 1 - H) < 1e-9);
});

test('the aim panel says what a perk will do', () => {
  const F = fight('greatsword_steel', [[5, 8], [4, 9]]);
  assert.ok(F.b.forecast(F.u, F.E(0), 'attack').notes.some((n) => /takes 60% too/.test(n)));
  const H = fight('warhammer_steel', [[5, 8]]); assert.ok(H.b.forecast(H.u, H.E(0), 'attack').notes.includes('Dents its armour'));
  const X = fight('greataxe_steel', [[5, 8]]); X.E(0).hp = 1000; assert.ok(X.b.forecast(X.u, X.E(0), 'attack').notes.some((n) => /^Finisher \+40%/.test(n)));
});
