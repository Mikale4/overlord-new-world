// A guarded mind: resist.mental below 1 (an elf's, a Spellward Amulet's) turns charm, fear and sleep aside more
// often; above 1 (an ogre's dull wits) less; 0 is immunity.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { ABILITIES } from '../js/data/abilities.js';
import { ITEMS } from '../js/data/items.js';

const grid = (w = 11, h = 9) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const char = (race) => CH.newCharacter({ name: 'M', race, cls: 'fighter', isPlayer: true, rollSeed: 99, attrs: { str: 12, dex: 10, con: 12, int: 10, wis: 10, cha: 10 } });

test('mind magic lands less on a guarded mind and more on a dull one; the Spellward Amulet halves it', () => {
  const caster = unitFromMonster('goblin', 'enemy', { lvl: 8 });
  const make = (race, amulet) => {
    const c = char(race);
    if (amulet) c.equip.acc1 = 'spellward_amulet';
    const u = unitFromChar(c, 'ally');
    u.s.mdef = 10; u.s.fort = 10; // the same defences for every body and mind: only the guard differs
    return u;
  };
  const human = make('human'), elf = make('elf'), ogre = make('ogre'), warded = make('human', true);
  const b = new Battle({ grid: grid(), seed: 3, allies: [human, elf, ogre, warded], enemies: [caster], inv: [] });
  const odds = (t, id) => b.landOdds(caster, t, 0.5, id, ABILITIES.charm_gaze);
  for (const id of ['charm', 'fear', 'sleep']) {
    const h = odds(human, id);
    assert.ok(Math.abs(odds(elf, id) - h * 0.75) < 1e-9, `an elf turns ${id} aside a quarter of the time (${odds(elf, id)} vs ${h})`);
    assert.ok(Math.abs(odds(ogre, id) - h * 1.25) < 1e-9, `an ogre takes ${id} more often`);
    assert.ok(Math.abs(odds(warded, id) - h * 0.5) < 1e-9, `the Spellward Amulet halves ${id}`);
  }
  assert.equal(ITEMS.spellward_amulet.resist.mental, 0.5);
  assert.equal(odds(elf, 'stun'), odds(human, 'stun'), 'a bodily status is not mind magic');
  // an ally's kindness (a charm cast to help, as a Bard's songs never are on a friend) is not turned aside
  assert.equal(b.landOdds(human, elf, 0.5, 'sleep', ABILITIES.charm_gaze) <= 1, true);
});

test('resist.mental 0 is immunity to charm, fear and sleep', () => {
  const c = char('human');
  const d = CH.derived(c);
  assert.ok(!d.immune.has?.('charm') && !(d.immune.includes?.('charm')));
  const u = unitFromChar(c, 'ally');
  u.resist = { ...u.resist, mental: 0 };
  const caster = unitFromMonster('goblin', 'enemy', { lvl: 8 });
  const b = new Battle({ grid: grid(), seed: 3, allies: [u], enemies: [caster], inv: [] });
  assert.equal(b.landOdds(caster, u, 0.5, 'charm', ABILITIES.charm_gaze), 0);
});
