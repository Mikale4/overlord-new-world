// The owner's rules for what a class teaches: "Every single class in the game should have something to learn at every
// other level", and "skills and passives to genuinely be not overlapping each other all the time ... there has to be
// something alongside with them. Something extra every time".
import test from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES } from '../js/data/classes.js';
import { RACES } from '../js/data/races.js';
import { ABILITIES } from '../js/data/abilities.js';
import { OPTIONS, KIT_ABILITIES, KIT_ERRORS, unwritten } from '../js/data/treekit.js';
import { SLOTS_AT, TREE_CLASSES } from '../js/data/tree.js';
import { OLD_LINES, oldIds } from '../js/data/oldraces.js';
import { poolFor } from '../js/data/rolls.js';
import * as CH from '../js/rpg/character.js';
import { RACE_OWN, SPARE } from '../js/data/treekit.js';
import { covers, does as same } from './atoms.mjs';
import { fillSave } from '../js/rpg/moveover.js';

const levels = (id) => Object.entries(CLASSES[id].grants || {}).filter(([, ids]) => ids.length).map(([l]) => +l).sort((a, b) => a - b);
const odd = (max) => Array.from({ length: Math.ceil(max / 2) }, (_, i) => i * 2 + 1);

test('every class teaches something at every other level, and only there', () => {
  assert.deepEqual(KIT_ERRORS, []); assert.deepEqual(unwritten(), []);
  for (const id of [...Object.keys(TREE_CLASSES), ...Object.keys(OLD_LINES)]) assert.deepEqual(levels(id), id === 'ga_mahoraga' ? [...odd(10), 10] : odd(CLASSES[id].max), CLASSES[id].name); // (the owner's: with that class full, Mahoraga is on the field when the battle begins)
  // and so does whatever anyone of any race can begin with, or grow into from it
  const open = new Set();
  for (const race of Object.keys(RACES)) {
    const c = CH.newCharacter({ id: `x_${race}`, name: race, race, sex: 'f', cls: 'jb_warrior' });
    c.pendingLevels = 5;
    for (const x of CH.levelChoices(c, { S: { created: 5, seed: 5, t: 0, npcs: {}, companions: {} } })) open.add(x.id);
  }
  for (let more = true; more;) { more = false; for (const [id, C] of Object.entries(CLASSES)) if (!open.has(id) && !C.tree && C.racial && (C.req || []).some((q) => q.cls && open.has(q.cls) && CLASSES[q.cls].racial)) { open.add(id); more = true; } }
  assert.ok(open.size > 80, `${open.size} classes looked at`);
  for (const id of open) assert.deepEqual(levels(id), odd(CLASSES[id].max), `${CLASSES[id].name} (${id})`);
});

test('three to choose from at each of them, his and hers', () => {
  for (const [id, C] of Object.entries(TREE_CLASSES)) for (const sex of ['m', 'f']) {
    const own = id === 'ga_mahoraga' ? 5 : 0; // (the owner's: at each of its five levels, a second choice, for Mahoraga himself)
    assert.equal(Object.keys(OPTIONS[id][sex]).length, SLOTS_AT[C.tree.step].length + own, id);
    for (const [s, ids] of Object.entries(OPTIONS[id][sex])) { assert.equal(new Set(ids).size, 3, `${id} ${s}`); for (const x of ids) assert.ok(ABILITIES[x]?.desc, `${id} ${s} ${x}`); }
  }
  for (const [id, rows] of Object.entries(OLD_LINES)) for (const r of rows) assert.deepEqual(poolFor('orc', id, oldIds(r)[0], ABILITIES).slice(0, 3), oldIds(r), id);
});

const teaches = (id) => new Set(['m', 'f'].flatMap((s) => Object.values(OPTIONS[id][s]).flat()));

// The owner, of the pairs in different classes: "yes, make those unique too". Neither the order the effects are written in
// makes two of them different, nor what a skill costs, nor the kind of weapon it asks for (tests/atoms.mjs).
test('no two skills in the game do the same thing with other numbers', () => {
  const seen = new Map(), by = new Set(['k_infinity', 'k_already_here', 'k_never_got_out']); // (what these three do is not in their lines: data/infinity.js, kits/guest_sukuna.js STANDS, kits/guest_rudeus.js INSIDE)
  for (const [id, A] of Object.entries(KIT_ABILITIES)) {
    if (A.darkOf || A.element || A.petOf || by.has(id)) continue; // (the dark form, or another element's, of a skill that is counted already)
    const d = same(A);
    assert.ok(!seen.has(d), `${A.name} (${A.by}) is ${seen.get(d)}`);
    seen.set(d, `${A.name} (${A.by})`);
  }
  assert.ok(seen.size > 6000, `${seen.size}`);
  // and the ones that were in the game before the classes' own lines
  const old = new Set(Object.values(OPTIONS).flatMap((o) => ['m', 'f'].flatMap((s) => Object.values(o[s]).flat())).filter((id) => !KIT_ABILITIES[id] && ABILITIES[id].stat !== 'tatk')); // (Trap Trick's own are in rpg/trickery.js)
  const more = ['two_weapon_mastery', 'dragon_lightning', 'middle_cure', 'greater_heal', 'instantaneous_flash', 'sp_wrath', 'napalm', 'deep_veil', 'clear_sight', 'stone_slug']; // (the same spell or art at a higher tier, meant to be)
  for (const id of old) { const d = same(ABILITIES[id]); if (more.includes(id)) continue; assert.ok(!seen.has(d), `${ABILITIES[id].name} is ${seen.get(d)}`); seen.set(d, ABILITIES[id].name); }
});

// The owner, of a Warrior's Shrug It Off and Digs In: "dig in and shurg it off are the exact same thing but dig in is
// clearly better." The second only came up for those who had Fortress already: what stands in for one of the three counts too.
test('no choice has two options that do the same, or one that does all another does and better', () => {
  const bad = new Set(), seen = new Set();
  const two = (a, b, at) => {
    const k = [a, b].sort().join(); if (a === b || seen.has(k)) return; seen.add(k);
    const A = ABILITIES[a], B = ABILITIES[b];
    if (same(A) === same(B) || covers(A, B) || covers(B, A)) bad.add(`${at}: ${A.name} and ${B.name}`);
  };
  for (const [cls, by] of Object.entries(OPTIONS)) for (const sex of ['m', 'f']) for (const [slot, ids] of Object.entries(by[sex])) {
    const at = `${CLASSES[cls].name} ${slot}`, any = SPARE.all[ABILITIES[ids[0]].kind === 'passive' ? 'passive' : 'skill'], in_ = [...(SPARE[cls]?.[slot] || SPARE.any[slot] || []), ...any];
    for (const a of ids) for (const b of [...ids, ...in_]) two(a, b, at);
    for (const a of in_) for (const b of in_) two(a, b, at);
    for (const [race, of] of Object.entries(RACE_OWN)) { const own = of[cls]?.[slot]; if (own) for (const b of [...ids.filter((x, i) => i !== own.at), ...in_]) two(own.id, b, `${at}, ${race}`); }
  }
  for (const [id, rows] of Object.entries(OLD_LINES)) for (const r of rows) for (const a of oldIds(r)) for (const b of oldIds(r)) two(a, b, id);
  assert.deepEqual([...bad], []); assert.ok(seen.size > 4000, `${seen.size}`);
});

test('most of what a class teaches is taught by no other class, and nothing is in every class', () => {
  const by = {}, all = Object.keys(OPTIONS);
  for (const id of all) for (const x of teaches(id)) (by[same(ABILITIES[x])] ||= new Set()).add(id);
  for (const id of all) { const L = [...teaches(id)], own = L.filter((x) => by[same(ABILITIES[x])].size === 1).length; assert.ok(own >= 6 && own / L.length >= 0.6, `${id}: ${own} of ${L.length} are its own`); }
  const count = (is) => all.filter((id) => [...teaches(id)].some((x) => is(ABILITIES[x]))).length, of = all.length;
  const gives = (s) => (A) => (A.selfStatus || []).some(([x]) => x === s);
  assert.ok(count(gives('eva_up')) < of * 0.2, 'evasion skills'); assert.ok(count((A) => A.mods?.eva > 0) < of * 0.2, 'evasion passives'); assert.ok(count((A) => A.mods?.crit > 0) < of * 0.2, 'critical-hit passives');
  const bare = all.filter((id) => [...teaches(id)].some((x) => { const A = ABILITIES[x]; return (A.selfStatus?.length === 1 && A.selfStatus[0][0] === 'eva_up' && !A.power && !A.kn && !A.status && !A.cleanse && !A.blink && !A.critBonus) || (A.kind === 'passive' && Object.keys(A.mods).join() === 'eva'); }));
  assert.ok(bare.length <= 8, `evasion and nothing else: ${bare}`);
});

const made = (o) => CH.newCharacter({ id: o.name, race: 'human', sex: 'f', cls: 'jb_warrior', ...o });
test('levels taken before a class taught there are filled, once, and wait to be chosen', () => {
  const c = made({ name: 'Old Hand' });
  c.pendingLevels = 60; c.taught = { ja_berserker: 1, jw_wrathbringer: 1 };
  for (let i = 0; i < 14; i++) CH.addClassLevel(c, 'jb_warrior');
  for (let i = 0; i < 10; i++) assert.ok(CH.addClassLevel(c, 'ja_berserker', false, (id, from) => from[1]), `level ${i + 1}`);
  assert.deepEqual(Object.keys(c.rolls).filter((k) => k.startsWith('ja_')).length, 5);
  const kept = { ...c.rolls };
  delete c.rolls['ja_berserker:s5']; delete c.picked['ja_berserker:s5']; // (as it was: nothing at level 5)
  delete kept['ja_berserker:s5'];
  assert.ok(!CH.knownAbilities(c).includes('s5'));
  assert.deepEqual(CH.fillSlots(c), [['ja_berserker', 's5']]);
  assert.ok(OPTIONS.ja_berserker.f.s5.includes(c.rolls['ja_berserker:s5']));
  for (const [k, v] of Object.entries(kept)) assert.equal(c.rolls[k], v, 'what was chosen stays');
  assert.deepEqual(CH.fillSlots(c), [], 'once');
  assert.ok(CH.unchosenSlots(c).some(([k, s]) => k === 'ja_berserker' && s === 's5'));
  const to = OPTIONS.ja_berserker.f.s5.find((x) => x !== c.rolls['ja_berserker:s5']);
  assert.ok(CH.chooseSlot(c, 'ja_berserker', 's5', to)); assert.ok(CH.knownAbilities(c).includes(to));
  assert.equal(CH.chooseSlot(c, 'ja_berserker', 's5', OPTIONS.ja_berserker.f.s5[0]), false, 'chosen once');
});

test('a save is told who has more to learn, and an ogre\'s own line is filled like any', () => {
  const P = made({ name: 'Me' }), o = made({ name: 'Grub', race: 'ogre' });
  P.tv = 1; o.pendingLevels = 9;
  for (let i = 0; i < 5; i++) assert.ok(CH.addClassLevel(o, 'ogre_brute'));
  const s5 = CLASSES.ogre_brute.grants[5][0];
  assert.ok(o.rolls[`ogre_brute:${s5}`]); delete o.rolls[`ogre_brute:${s5}`];
  const S = { player: P, companions: { o }, npcs: {} };
  assert.deepEqual(fillSave(S).map((r) => [r.c.name, r.n]), [['Grub', 1]]);
  assert.deepEqual(fillSave(S), []);
});
