// The armour sets of the class tree (data/sets.js, rpg/sets.js), read with the overhaul's switch on.
import test from 'node:test';
import assert from 'node:assert/strict';
process.env.OVERHAUL = '1';
const { ITEMS } = await import('../js/data/items.js');
const { SETS, SET_SLOTS, SET_LEVELS, setItemId } = await import('../js/data/sets.js');
const { setBonus, wornSets, masteryOf, suitMods } = await import('../js/rpg/sets.js');
const { SET_LOOKS, setLook } = await import('../js/render/setgear.js');
const { planEquip, autoCfg } = await import('../js/rpg/autogear.js');
const CH = await import('../js/rpg/character.js');
const T = await import('../js/rpg/tree.js');
const { TREE_CLASSES } = await import('../js/data/tree.js');

const make = (jobs, race = 'human') => {
  const c = CH.newCharacter({ name: 'Test', race, sex: 'f', attrs: { str: 14, dex: 14, con: 14, int: 14, wis: 14, cha: 14 }, rollSeed: 5 });
  for (const id of jobs) { T.teach(c, id); for (let i = 0; i < TREE_CLASSES[id].max; i++) { c.pendingLevels++; CH.addClassLevel(c, id, false, (s, from) => from[0]); } }
  return c;
};
const wear = (c, key, g, slots = SET_SLOTS) => { for (const s of slots) c.equip[s] = setItemId(key, g, s); return c; };

test('18 sets of five grades, four pieces each, all with names of their own, bonuses that read, and a look', () => {
  assert.equal(Object.keys(SETS).length, 18);
  const names = new Set();
  for (const key of Object.keys(SETS)) for (let g = 0; g < 5; g++) {
    for (const s of SET_SLOTS) { const it = ITEMS[setItemId(key, g, s)]; assert.ok(it, `${key} ${g} ${s}`); assert.equal(it.lvl, SET_LEVELS[g]); assert.ok(!names.has(it.name), it.name); names.add(it.name); assert.ok(it.desc?.length > 5); }
    for (const w of ['two', 'all']) { const B = setBonus(key, w, g); assert.ok(Object.keys(B.mods).length, `${key} ${w}`); assert.ok(B.text.length > 5); assert.ok(!/NaN|undefined/.test(B.text), B.text); }
    for (const s of SET_SLOTS) assert.equal(typeof SET_LOOKS[key][s], 'function', `${key} ${s}`);
    assert.ok(setLook({ sets: { body: [key, g], head: [key, g] } }).armorCol != null);
  }
  // no two items in the game share a name with a set piece
  const all = {}; for (const it of Object.values(ITEMS)) (all[it.name] ||= []).push(it);
  for (const n of names) assert.equal(all[n].length, 1, n);
});
test('two pieces, then the whole suit; mixed grades give the poorest one they need', () => {
  const c = make(['jb_knight']);
  wear(c, 'knight', 2, ['body']); assert.deepEqual([wornSets(c)[0].two, wornSets(c)[0].all], [null, null]);
  wear(c, 'knight', 1, ['head']); assert.equal(wornSets(c)[0].two, 1);
  wear(c, 'knight', 4, ['hands', 'feet']); assert.equal(wornSets(c)[0].two, 4); assert.equal(wornSets(c)[0].all, 1);
  const g = make(['jb_thief'], 'ghost'); wear(g, 'thief', 0, ['body', 'head', 'hands']); assert.equal(wornSets(g)[0].all, 0, 'a ghost has no feet');
  assert.ok(CH.equipProblem(g, setItemId('thief', 0, 'feet')));
});
test('armour kinds: strong against one sort of blow, weak to another', () => {
  const c = make(['jb_knight']), r = (k) => CH.derived(c).resist?.[k] ?? 1, was = { p: r('pierce'), b: r('blunt') };
  wear(c, 'knight', 0); assert.ok(r('pierce') < was.p); assert.ok(r('blunt') > was.b);
});
test('mastery needs a full suit of your main job\'s own kind', () => {
  const c = make(['jb_arcane']); assert.equal(masteryOf(c).on, false);
  const mp = CH.derived(c).maxMp; wear(c, 'seer', 0); assert.ok(masteryOf(c).on); assert.ok(CH.derived(c).maxMp > mp);
  wear(c, 'warrior', 0, ['head']); assert.equal(masteryOf(c).on, false);
  const m = make(['jb_martial']); wear(m, 'martial', 0); assert.ok(suitMods(m, true, 15).some((x) => x.speed)); assert.ok(!suitMods(m, false, 15).some((x) => x.speed));
});
test('auto-equip sees what a whole suit is worth', () => {
  const c = make(['jb_warrior', 'rb_human']); c.isPlayer = true;
  const S = { player: c, companions: {}, party: [], inv: [] };
  for (const s of SET_SLOTS) CH.invAdd(S.inv, setItemId('warrior', 1, s), 1);
  const plan = planEquip([c], S.inv, autoCfg(S)), row = plan.rows[0];
  const worn = SET_SLOTS.filter((s) => ITEMS[row.to[s]]?.set === 'warrior');
  assert.equal(worn.length, 4, JSON.stringify(row.to));
});

// ---- where they come from (data/setplace.js)
const P = await import('../js/data/setplace.js');
const SM = await import('../js/rpg/smithing.js');
const { setDrop, setsFor, DROP_LEVELS } = await import('../js/rpg/sets.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const { CITY_SHOPS, cityStock } = await import('../js/rpg/travel.js');
const { SHOPS } = await import('../js/sim/society.js');
const { ARENAS, shopOf, buy, rec } = await import('../js/rpg/arena.js');
const { WORLD_CHESTS } = await import('../js/data/treasure.js');
const { RNG } = await import('../js/core/math.js');

test('the shops take the sets in turn, a week at a time, and every set is sold somewhere at grades I and II', () => {
  for (const k of Object.keys(P.SET_SHOPS)) assert.ok(SHOPS[k], k);
  for (const [c, L] of Object.entries(P.SET_CITIES)) for (const k of Object.keys(L)) assert.ok(CITY_SHOPS[c][k], `${c}/${k}`);
  const seen = [new Set(), new Set()];
  for (let d = 0; d < 7 * 12; d++) {
    for (const k of Object.keys(P.SET_SHOPS)) { for (const id of P.setStock(k, d)) seen[ITEMS[id].grade].add(ITEMS[id].set); assert.ok(P.setStock(k, d, () => false).every((id) => ITEMS[id].grade === 0)); }
    for (const [c, L] of Object.entries(P.SET_CITIES)) for (const k of Object.keys(L)) for (const { id } of cityStock(c, k, d)) if (ITEMS[id].set) seen[ITEMS[id].grade].add(ITEMS[id].set);
  }
  for (const s of seen) assert.equal(s.size, 18);
  assert.deepEqual(P.setStock('armor', 7), P.setStock('armor', 13));
  assert.notDeepEqual(P.setStock('armor', 7), P.setStock('armor', 14));
  const V = P.SET_SHOPS.armor, w = P.weeksTo('armor', V, 'warlord', 3);
  assert.ok(P.setsOut('armor', V, 3 + w * 7).includes('warlord'));
  assert.ok(!cityStock('arwintar', 'armoury').some((x) => ITEMS[x.id].set)); // (no day, no weekly stock)
});
test('an arena\'s quartermaster always has your own job\'s set, for marks', () => {
  const S = { t: 5 * 86400, player: make(['jb_seer']), inv: [], arenas: {} };
  for (const [a, g] of [['erantel', 0], ['capital', 1], ['arwintar', 2]]) {
    const L = shopOf(S, a), id = setItemId('seer', g, 'body'), e = L.find(([i]) => i === id);
    assert.ok(e && L.length > ARENAS[a].shop.length + 4, a);
    assert.match(buy(S, a, id), /marks/);
    rec(S, a).marks = e[1];
    assert.equal(buy(S, a, id), null);
    assert.equal(CH.invCount(S.inv, id), 1);
  }
});
test('what is beaten carries a piece of its level\'s grade, most often of your own sets; the story\'s people carry none', () => {
  const rng = new RNG(4), c = make(['jb_bard']), got = {};
  assert.deepEqual(setsFor(c), ['bard']);
  for (const [i, lvl] of DROP_LEVELS.entries()) for (let k = 0; k < 400; k++) { const id = setDrop(rng, MONSTERS.elder_lich, lvl, [c]); if (id) { assert.equal(ITEMS[id].grade, i); got[ITEMS[id].set] = (got[ITEMS[id].set] || 0) + 1; } }
  const n = Object.values(got).reduce((a, b) => a + b, 0);
  assert.ok(n > 450 && n < 750, `${n} of 2000`);
  assert.ok(got.bard / n > 0.55);
  assert.equal(setDrop({ chance: () => true, pick: (l) => l[0] }, MONSTERS.gazef, 40, [c]), null);
  assert.equal(setDrop({ chance: () => true, pick: (l) => l[0] }, MONSTERS.elder_lich, 7, [c]), null);
});
test('a smith raises a piece a grade, its temper and affixes kept, up to the fifth', () => {
  for (const id of Object.keys(SETS)) for (const s of SET_SLOTS) for (let g = 0; g < 5; g++) {
    const p = SM.raisePlan(setItemId(id, g, s));
    if (g === 4) assert.equal(p, null); else { assert.equal(p.to, setItemId(id, g + 1, s)); assert.ok(ITEMS[p.ingot] && p.need > 0 && p.labour > 0 && p.also.every(([k, n]) => ITEMS[k] && n > 0)); }
  }
  assert.equal(SM.raisePlan('set_knight2_body+2').to, 'set_knight3_body+2');
  assert.equal(ITEMS[SM.raisePlan('set_knight2_body~vital2').to].grade, 2);
  assert.equal(SM.raisePlan('longsword_steel'), null);
});
test('the chests with a piece in them are real ones, and the pieces are not handed out at random elsewhere', () => {
  for (const [c, id] of Object.entries(P.CHEST_SETS)) assert.ok(WORLD_CHESTS.find((x) => x.id === c)?.always.includes(id) && ITEMS[id], c);
});
