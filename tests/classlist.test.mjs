// The list of what every level of a class teaches (ui.js classLevelsPop, slotHTML; the owner, of Frieren's classes: "They're
// all blank. All blank except for level 1. What's going on?"). A level that teaches something names it, for you, for the
// guests and for the story's own people, whether they have taken it or not.
import test from 'node:test';
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const { UI } = await import('../js/ui/ui.js');
const CH = await import('../js/rpg/character.js');
const { CLASSES } = await import('../js/data/classes.js');
const { ABILITIES } = await import('../js/data/abilities.js');

const S = () => ({ created: 5, seed: 5, t: 0, npcs: {}, companions: {}, player: CH.newCharacter({ id: 'player', name: 'P', race: 'human', cls: 'jb_ranger' }) });
async function guest(file) { const F = await import(`../js/sim/${file}.js`), s = S(); return F[Object.keys(F).find((k) => /^spawn/.test(k))](s).traveler; }
const ui = Object.create(UI.prototype);
const people = [CH.newCharacter({ id: 'p', name: 'P', race: 'elf', sex: 'f', cls: 'jb_arcane' }), CH.newCharacter({ id: 'brain', name: 'Brain Unglaus', race: 'human', sex: 'm', cls: 'jb_swordsman', fixedKit: true })];
for (const f of ['frieren', 'greyrat', 'rimuru', 'traptrick']) people.push(await guest(f));

test('every level that teaches something says what, taken or not, whoever it is', () => {
  const blank = [];
  for (const c of people) for (const [k, cl] of Object.entries(CLASSES)) {
    if (!cl.tree || (cl.only && !c.classes[k] && c.id !== cl.only)) continue;
    for (const [lv, ids] of Object.entries(cl.grants || {})) for (const a of ids) {
      const taken = (c.classes[k] || 0) >= +lv, names = [...ui.slotHTML(c, k, a, taken).matchAll(/data-skill="([^"]+)"/g)].map((m) => m[1]);
      if (!names.length || names.some((x) => !ABILITIES[x])) blank.push(`${c.name}: ${cl.name} ${lv}`);
      if (taken && !ABILITIES[a]) assert.equal(names[0], CH.slotPick(c, k, a), 'and what they hold is what they learned');
      if (!taken && !ABILITIES[a]) assert.ok(names.length > 1, `${cl.name} ${lv}: the three to choose from`);
    }
    for (const lv of Object.keys(cl.grants || {})) assert.match(ui.newWhat(c, k, +lv), /^(skill|passive|skill or passive)$/);
  }
  assert.deepEqual(blank, []);
});

test('Frieren knows what her classes taught her', () => {
  const c = people.find((x) => x.id === 'frieren'), known = new Set(CH.knownAbilities(c)); let n = 0;
  for (const [k, l] of Object.entries(c.classes)) for (const [lv, ids] of Object.entries(CLASSES[k].grants)) if (l >= +lv) for (const a of ids) { n++; assert.ok(known.has(CH.slotPick(c, k, a)), `${CLASSES[k].name} ${lv}`); }
  assert.ok(n > 30);
});
