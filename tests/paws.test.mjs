// Somebody with no hands (Hamsuke, a magical beast, a dragon) learns every class in a form of its own (data/paws.js):
// claws, teeth and tail strike the blows, the hide is the armour, the bulk is the shield, and nothing on the card speaks
// of a weapon.
import test from 'node:test';
import assert from 'node:assert/strict';
import { OVERHAUL } from './when.mjs';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const CH = await import('../js/rpg/character.js');
const { ABILITIES, abilityLines, abilityFacts } = await import('../js/data/abilities.js');
const { OPTIONS } = await import('../js/data/treekit.js');
const { PAWS, PAW_TEXTS } = await import('../js/data/paws.js');
const { FOLLOWS } = await import('../js/data/follows.js');
const { lookOf, SIGN } = await import('../js/data/spellooks.js');
const { monsterAllyUnit } = await import('../js/rpg/monsterally.js');
const { Battle } = await import('../js/rpg/combat.js');
const { abBody, numbersOf, traitText } = await import('../js/ui/abtext.js');

const skip = !OVERHAUL;
function hamsuke(classes = {}) {
  const c = CH.newCharacter({ id: 'hamsuke', name: 'Hamsuke', race: 'human', sex: 'f' });
  Object.assign(c, { monster: 'hamsuke', story: 'hamsuke', fixedKit: true, classes: {}, rolls: {}, picked: {} });
  for (const [k, n] of Object.entries(classes)) for (let i = 0; i < n; i++) { c.pendingLevels++; CH.addClassLevel(c, k); }
  CH.restore(c);
  return c;
}
const optionsOf = (cls) => [...new Set(['m', 'f'].flatMap((x) => Object.values(OPTIONS[cls][x]).flat()))];
const told = (id, bare) => { const { lines, look } = abilityLines(id, null, true, bare); return [ABILITIES[id].name, ...lines.flat(), look, ...abilityFacts(id)].filter(Boolean).join(' '); };

test('nothing Hamsuke may learn speaks of a weapon, or asks for one, or for armour or a shield', { skip }, () => {
  const c = hamsuke(), bad = [];
  for (const cls of FOLLOWS.hamsuke) for (const id of optionsOf(cls)) {
    const f = CH.raceSwap(c, id), A = ABILITIES[f], t = told(f, true);
    if (/weapons?\b|\bbare fists|\bin hand\b|are holding|\bNeeds (?:a|bare)|With a (?:sword|shield)|medium or heavy|\bmy sword|\bhatchets?\b|\bknuckles?\b/i.test(t)) bad.push(`${cls} ${t}`);
    if (A.requires || A.mods?.when && !['unarmoured', 'light'].includes(A.mods.when)) bad.push(`${cls} ${f} asks for ${JSON.stringify(A.requires || A.mods.when)}`);
    if (CH.handsNeed(c, f) || !CH.fitsHand(c, f)) bad.push(`${cls} ${f} cannot be used`);
  }
  assert.deepEqual(bad, []);
});

test('a form is the same skill: the numbers, the look in battle and the energy are its own', { skip }, () => {
  assert.ok(Object.keys(PAWS).length > 500);
  for (const [id, p] of Object.entries(PAWS)) {
    const A = ABILITIES[id], F = ABILITIES[p];
    for (const k of ['kind', 'power', 'hits', 'range', 'aoe', 'sp', 'mp', 'cd', 'status', 'selfStatus', 'kn', 'dtype', 'charge', 'push']) assert.deepEqual(F[k], A[k], `${p} ${k}`);
    if (SIGN[id]) assert.equal(lookOf(p).form, lookOf(id).form, p);
    assert.ok(F.name && F.desc, p);
  }
  for (const id of Object.keys(PAW_TEXTS)) assert.ok(PAWS[id], `${id}: a text for a form there is not`);
});

test('someone with hands keeps the skill as it was', { skip }, () => {
  const c = CH.newCharacter({ id: 'p', name: 'P', race: 'human', sex: 'f' });
  for (const id of Object.keys(PAWS)) assert.equal(CH.raceSwap(c, id), id);
  assert.match(told('shield_bash'), /Needs a shield/);
});

test('a Knight\'s hide counts as armour and her bulk as a shield, in battle and out', { skip }, () => {
  const c = hamsuke({ jb_knight: 15 }), slots = Object.keys(OPTIONS.jb_knight.f);
  const want = ['heavy_armor_training', 'k_shield_arm', 'k_plate_and_purpose', 'k_covering_shield', 'shield_bash', 'k_oath_cut'];
  for (const s of slots) { const x = OPTIONS.jb_knight.f[s].find((o) => want.includes(o)); if (x) c.rolls[`jb_knight:${s}`] = x; }
  const got = new Set(CH.knownAbilities(c));
  const has = want.filter((x) => got.has(PAWS[x]));
  assert.ok(has.length >= 3, has.join());
  for (const b of CH.passiveBreakdown(c)) if (ABILITIES[b.id].by === 'jb_knight' || b.id.startsWith('heavy_armor')) assert.ok(b.active, `${b.id}: ${b.why}`);
  const u = monsterAllyUnit(c);
  assert.ok(u.shield && u.traits.has('block') || !has.includes('k_shield_arm'), 'she blocks');
  const at = slots.find((s) => OPTIONS.jb_knight.f[s].includes('heavy_armor_training')), defWith = (x) => { c.rolls[`jb_knight:${at}`] = x; return monsterAllyUnit(c).s.def; };
  assert.equal(defWith('heavy_armor_training') - defWith('unyielding'), 2, 'her hide');
  for (const id of u.abilities) if (PAWS[ABILITIES[id].pawOf]) assert.equal(Battle.prototype.gearNeeds(u, ABILITIES[id].requires), null, id);
});

test('a card counts with the body she fights in, not with a person\'s', { skip }, () => {
  const c = hamsuke({ rb_magical_beast: 15, jb_martial: 5 }), u = monsterAllyUnit(c), s = numbersOf(c);
  assert.deepEqual(s.dmg, u.s.dmg);
  const h = abBody('k_clout', c), lo = Math.round((u.s.dmg[0] + (u.s.atkFlat || 0)) * (1 + (u.s.atkPct || 0)) * ABILITIES.k_clout.power);
  assert.match(h, new RegExp(`About ${lo} to `, 'i'));
  assert.match(h, /a normal hit of your claws/);
  assert.match(abBody(CH.raceSwap(c, 'k_woke_up_hungry'), c), /Claw and bite damage \+5%/);
  assert.match(traitText('block', c), /^25% chance/);
  assert.match(traitText('block', null), /^With a shield/);
});
