// What a skill's card says of Sleep and Charm in a succubus's hands is what happens (#473): a turn longer than from
// anyone else, and damage does not end it (data/races.js beguile; rpg/combat.js applyStatus; data/kitlang.js beguiled).
// And under the class tree, nothing is kept from a Bard, nor kept for one.
globalThis.localStorage ||= { getItem: () => null, setItem() {}, removeItem() {} };
import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../js/rpg/arena.js';
import * as CH from '../js/rpg/character.js';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { ABILITIES, abilityLines, abilityFacts } from '../js/data/abilities.js';
import { beguiled } from '../js/data/kitlang.js';
import { ITEMS } from '../js/data/items.js';
import { startingArms, startingKit } from '../js/data/kits.js';

const grid = () => ({ w: 12, h: 9, ox: 0, oz: 0, height: new Int16Array(108).fill(20), blocked: new Uint8Array(108), water: new Uint8Array(108), blockH: new Float32Array(108) });
const char = (race, cls = 'jb_bard') => CH.newCharacter({ fixedKit: true, name: 'S', race, sex: 'f', cls, isPlayer: true, rollSeed: 5, attrs: { str: 10, dex: 14, con: 10, int: 10, wis: 10, cha: 18 } });
const ENDS = /until something hurts them|until damaged|wakes them|wakes a sleeper|breaks it|breaks the charm/;
// the turns a card gives its Sleep or its Charm (some of the oldest cards give none)
const told = (txt, s) => +(txt.match(new RegExp(s === 'sleep' ? '(?:Asleep|to Sleep)[^.;(]*? for (\\d+) turn' : '(?:Charmed|Charm )[^.;(]*?for (\\d+) turn')) || [])[1] || null;
const lines = (id, hold) => abilityLines(id, null, true, false, hold).lines.map(([t]) => t).join(' ');

for (const race of ['succubus', 'human']) test(`every card's Sleep and Charm lasts as long as it says, and ends when it says, from a ${race}`, () => {
  const c = char(race), hold = race === 'succubus' ? 1 : 0;
  let n = 0;
  for (const [id, A] of Object.entries(ABILITIES)) {
    if (!A.status || id.includes('__') || (A.raceOf && A.raceOf !== race) || (A.holds && !hold) || id === 'charm_gaze') continue; // (charm_gaze tells both, below)
    for (const [s, , turns, value] of A.status) if ((s === 'sleep' || s === 'charm') && turns < 90) {
      const u = unitFromChar(c, 'ally', { uid: 's' }), g = unitFromMonster('goblin', 'enemy', { lvl: 1, uid: 'g' }), b = new Battle({ grid: grid(), seed: 3, allies: [u], enemies: [g], inv: [] });
      u.x = 5; u.z = 5; g.x = 6; g.z = 5; g.hp = g.maxHp = 1e6;
      for (let i = 0; i < 300 && !b.has(g, s); i++) b.applyStatus(u, g, s, 1, turns, value, A);
      const lands = g.statuses.find((x) => x.id === s).turns;
      b.damage(g, 5, 'weapon', u, {});
      const txt = lines(id, hold), says = told(txt, s);
      assert.equal(b.has(g, s), !!hold, `${id}: whether a blow ends it`);
      if (says) { assert.equal(says, lands, `${id}: ${txt}`); n++; }
      if (hold) assert.ok(!ENDS.test(txt), `${id}: ${txt}`); else assert.ok(!/damage does not (end|wake)/i.test(txt), `${id}: ${txt}`);
    }
  }
  assert.ok(n > 100, `${n} cards read`);
});

test('a succubus\'s own skills say so to whoever is reading, and a passive\'s Charm too', () => {
  for (const id of ['dream_whisper', 'dream_feast']) { assert.match(ABILITIES[id].desc, /Asleep for 3 turns \(damage does not wake them\)/); assert.ok(abilityFacts(id).some((f) => /Asleep, 3 turns/.test(f)), id); }
  assert.match(ABILITIES.charm_gaze.desc, /From a Succubus it lasts 3 turns, and damage does not end it/);
  for (const [id, A] of Object.entries(ABILITIES)) if (A.raceOf === 'succubus') assert.ok(!ENDS.test(A.desc), `${id}: ${A.desc}`);
  assert.match(lines('k_winks_first', 0), /Charm the nearest foe for 1 turn\./);
  assert.match(lines('k_winks_first', 1), /Charm the nearest foe for 2 turns\./);
  const once = beguiled('50% chance to Charm one foe for 2 turns (they attack their own side until something hurts them).');
  assert.equal(once, '50% chance to Charm one foe for 3 turns (they attack their own side, and damage does not end it).');
  assert.equal(beguiled(once), once, 'never counted twice');
  assert.equal(beguiled('Put yourself in the way for 2 turns.'), 'Put yourself in the way for 2 turns.');
});

test('nothing is kept from a Bard, nor kept for one', () => {
  const six = ['dagger', 'shortsword', 'club', 'staff', 'shortbow', 'javelin'];
  assert.deepEqual(startingArms('human', 'jb_bard'), ['instrument', 'fans', ...six], 'a Bard may begin with any plain weapon too');
  assert.equal(startingKit('human', 'jb_bard', 'shortsword').equip.main, 'shortsword_crude');
  assert.equal(startingKit('human', 'jb_bard').equip.main, 'lute');
  const b = char('human'), inv = [];
  for (const id of ['longsword_iron', 'banded_iron', 'greathelm', 'iron_shield']) {
    if ((ITEMS[id].lvl || 1) > 1) continue;
    CH.invAdd(inv, id, 1); assert.equal(CH.equipItem(b, inv, id), null, id);
  }
  b.equip.main = 'longsword_iron';
  assert.equal(CH.weaponOf(b).id, 'longsword_iron');
  assert.ok(CH.derived(b).dmg[1] > CH.derived({ ...b, equip: { ...b.equip, main: 'lute' } }).dmg[1]);
  assert.deepEqual(CH.settleGear(b, inv), [], 'a save that loads keeps it on');
  for (const cls of ['jb_warrior', 'jb_arcane', 'jb_knight']) for (const id of ['lute', 'minstrel_doublet', 'motley_cloak']) assert.equal(CH.equipProblem(char('human', cls), id), null, `${cls}: ${id}`);
});
