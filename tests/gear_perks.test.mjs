// Every bonus a piece of gear has is shown on its card, in comparisons and in the stat preview (character.js
// itemStats): checked across every piece in the game, so none hides in the description alone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, isEquip } from '../js/data/items.js';
import * as CH from '../js/rpg/character.js';
import { TRAITS } from '../js/rpg/traits.js';

const TOP = { def: /^Defence/, mdef: /^Magic defence/, eva: /^Evasion/, acc: /^Accuracy/, crit: /^Critical chance/, matk: /^Spell power/, heal: /^Healing power/, pres: /^Presence$/, mp: /^Max MP$/, hpPct: /^Max HP/, disguise: /^Disguise/, extra: /^Added damage/, onHit: /^On hit/, grants: /^Grants: /, cursed: /^Cursed/, boneArmour: /^Feeds on the mind/, worldItem: /^World Item/, charges: /^Charges/, avarice: /^Avarice/, savior: /^Grows/, instrument: /^Instrument/, wc: /^Armour/ };
const MODS = { range: /^Range \(bows/, immune: /^Immune to/, move: /^Move/, dmgType: / damage dealt$/, bane: /^Damage vs /, counter: /^Counter chance/, regen: /^Regeneration/, mpRegen: /^MP regeneration/, mpPct: /^Max MP bonus/, drain: /^Life drain/, undying: /^Deathward/, endless: /^Endless stamina/, atkPct: /^Damage bonus/, atkFlat: /^Damage per hit/, traits: /^Battle trait: /, presPct: /^Presence bonus/, ignoreDef: /^Ignores armour/, thrall: /^Takes your will/, natkPct: /^Nature power/ };

test('every bonus on every piece of gear has a row of its own', () => {
  const miss = [];
  for (const [id, it] of Object.entries(ITEMS)) {
    if (!it || !isEquip(it)) continue;
    const labels = CH.itemStats(it).map((r) => r.label);
    const need = (k, re) => { if (!labels.some((l) => re.test(l))) miss.push(`${id}.${k}`); };
    for (const k of Object.keys(it)) if (TOP[k] && it[k]) need(k, TOP[k]);
    for (const [k, v] of Object.entries(it.mods || {})) if (v) need(k, MODS[k] || /./);
    for (const a of Object.keys(it.attr || {})) if (!labels.includes(CH.ATTR_NAMES[a])) miss.push(`${id}.attr.${a}`);
    for (const t of it.mods?.traits || []) if (!TRAITS[t]?.desc) miss.push(`${id}: trait ${t} has no text`);
  }
  assert.deepEqual(miss, []);
});

test('an enchantment with no row of its own still shows', () => {
  const rows = CH.itemStats({ name: 'Test Ring', type: 'acc', slot: 'acc', mods: { matkPct: 0.1, fort: 3 } });
  assert.ok(rows.some((r) => r.label === 'Spell power bonus' && r.value === '+10%'));
  assert.ok(rows.some((r) => r.label === 'Fortitude' && r.value === '+3'));
});
