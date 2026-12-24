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
