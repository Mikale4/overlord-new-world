// Item windows show every stat an item has, and what equipping it would change on the character sheet.
// (Two daggers can differ in critical chance; a window that only showed damage hid that.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, isEquip } from '../js/data/items.js';
import * as CH from '../js/rpg/character.js';

const equipment = Object.values(ITEMS).filter(isEquip);
const rows = (id) => Object.fromEntries(CH.itemStats(ITEMS[id]).map((r) => [r.label, r.value]));

test('every field on a piece of equipment is either shown or not a stat', () => {
  // what is not a stat: bookkeeping, looks, price (silk: what a tailor charges to dye it), and the weapon template's
  // own copies of the item's numbers
  const NOT_STATS = new Set(['id', 'stack', 'weight', 'value', 'name', 'type', 'slot', 'kind', 'weapon', 'mat', 'vis', 'rarity', 'desc', 'silk', 'canon', 'base', 'grade', 'holder', 'relic', 'legendTier']);
  const SHOWN = new Set(['savior', 'dress', 'only', 'tatk', 'grow', 'dmg', 'lvl', 'matk', 'mp', 'heal', 'def', 'wc', 'eva', 'disguise', 'mdef', 'hpPct', 'attr', 'crit', 'resist', 'acc', 'pres', 'instrument', 'bard', 'extra', 'onHit', 'onHits', 'mods', 'tier', 'temper', 'grants', 'charges', 'worldItem', 'boneArmour', 'avarice', 'cursed', 'reflect', 'noFall']);
  const W_NOT = new Set(['name', 'vis', 'dmg', 'price', 'weight', 'noMetal', 'matk']);
  const W_SHOWN = new Set(['range', 'cls', 'dtype', 'crit', 'critMult', 'finesse', 'sword', 'two', 'acc', 'minRange', 'ranged', 'magic', 'unarmed', 'pierce', 'gun', 'thrown']);
  for (const it of equipment) {
    for (const k of Object.keys(it)) assert.ok(NOT_STATS.has(k) || SHOWN.has(k), `${it.id}.${k} is neither shown nor known to be cosmetic`);
    for (const k of Object.keys(it.weapon || {})) assert.ok(W_NOT.has(k) || W_SHOWN.has(k), `${it.id}.weapon.${k} is neither shown nor known to be cosmetic`);
  }
});

test('weapons show critical chance, critical damage, accuracy, range, hands and training', () => {
  for (const it of equipment.filter((x) => x.weapon)) {
    const r = rows(it.id);
    for (const k of ['Damage', 'Critical chance', 'Critical damage', 'Accuracy', 'Range', 'Hands', 'Training', 'Damage uses']) assert.ok(r[k], `${it.id} shows ${k}`);
    assert.equal(r['Critical chance'], `+${it.weapon.crit || 0}%`, it.id);
  }
  assert.equal(rows('dagger_crude')['Critical chance'], '+10%');
  assert.equal(rows('dagger_crude')['Critical damage'], '×2');
  assert.equal(rows('club')['Critical chance'], '+0%');
  assert.equal(rows('stiletto_clem')['Critical chance'], '+20%');
  assert.equal(rows('greatsword_iron').Accuracy, '−5');
  assert.equal(rows('longbow_iron').Range, '2–8');
  assert.equal(rows('spear_iron').Range, '2 (reach)');
  assert.equal(rows('dagger_iron')['Damage uses'], 'Str or Dex, the better');
  // armour and trinkets show what they carry
  assert.equal(rows('tower_shield').Evasion, '−3');
  assert.equal(rows('charm_luck')['Critical chance'], '+3%');
  assert.match(rows('ring_mental')['Mind magic'], /immune/);
  assert.equal(rows('amulet_health')['Max HP'], '+12%');
});

test('the equip preview matches the sheet after really equipping', () => {
  const make = () => CH.newCharacter({ fixedKit: true, name: 'Mihe', race: 'goblin', cls: 'thief', attrs: { str: 10, dex: 16, con: 12, int: 10, wis: 10, cha: 8 } });
  for (const id of ['club', 'dagger_crude', 'stiletto_clem', 'greatsword_iron', 'longbow_iron', 'chainmail_iron', 'tower_shield', 'ring_mental', 'charm_luck']) {
    const c = make(); c.classes.thief = 20; // high enough for every item's level
    const inv = []; CH.invAdd(inv, 'club'); CH.equipItem(c, inv, 'club');
    const before = CH.derived(c), pv = CH.equipPreview(c, id);
    CH.invAdd(inv, id); assert.equal(CH.equipItem(c, inv, id), null, id);
    const after = CH.derived(c);
    assert.deepEqual(pv.diffs, CH.sheetDiffs(before, after), `${id}: preview = what equipping does`);
  }
  // a dagger in place of a club: the critical chance it adds is in the preview, as an improvement
  const c = make(), inv = []; CH.invAdd(inv, 'club'); CH.equipItem(c, inv, 'club');
  const pv = CH.equipPreview(c, 'dagger_crude');
  assert.deepEqual(pv.replaced, ['club']);
  const crit = pv.diffs.find((x) => x.k === 'crit'), mult = pv.diffs.find((x) => x.k === 'critMult');
  assert.ok(crit && crit.better > 0 && parseFloat(crit.to) - parseFloat(crit.from) === 10, JSON.stringify(crit));
  assert.deepEqual([mult.from, mult.to], ['×1.5', '×2']);
  // a two-handed weapon puts the shield away, and the preview says so
  const s = make(); s.classes.fighter = 3; CH.invAdd(inv, 'wooden_shield'); CH.equipItem(s, inv, 'wooden_shield');
  assert.ok(CH.equipPreview(s, 'greatsword_iron').replaced.includes('wooden_shield'));
  // heavy armour switches off a passive that needs light armour, and the preview names it
  const a = CH.equipPreview(make(), 'chainmail_iron');
  assert.ok(a.passivesOff.length > 0 && a.diffs.some((x) => x.k === 'castFail' && x.better < 0));
  // taking something off is previewed too
  const off = CH.equipPreview(c, null, 'main');
  assert.ok(off.diffs.some((x) => x.k === 'hit'));
});

test('the sheet diff reads a resistance as a change, not a weakness', () => {
  const pv = CH.equipPreview(CH.newCharacter({ fixedKit: true, name: 'h', race: 'human', cls: 'fighter' }), 'ring_mental');
  const r = pv.diffs.find((x) => x.k === 'resist');
  assert.deepEqual([r.label, r.from, r.to], ['Mind-affecting magic', 'normal', 'immune']);
  assert.ok(r.better > 0);
});

test('an item beside the one worn in its slot: which stats are better and which worse', () => {
  const by = (a, b) => Object.fromEntries(CH.compareItems(ITEMS[a], ITEMS[b]).map((r) => [r.label, r]));
  const d = by('dagger_crude', 'club');
  assert.deepEqual([d['Critical chance'].value, d['Critical chance'].was, d['Critical chance'].cmp], ['+10%', '+0%', 1]);
  assert.equal(d['Critical damage'].cmp, 1);
  assert.equal(d.Damage.cmp, -1, 'a crude dagger hits softer than a club');
  assert.equal(d.Hands.cmp, 0);
  assert.equal(d.Type.cmp, null, 'a different weapon type is a trade-off, not better or worse');
  assert.equal(by('chainmail_iron', 'leather_armor').Defence.cmp, 1);
  assert.equal(by('chainmail_iron', 'leather_armor').Armour.cmp, null, 'heavier armour is judged by the character preview');
  // a penalty counts against: the tower shield's evasion is worse than the wooden shield's bonus
  assert.equal(by('tower_shield', 'wooden_shield').Evasion.cmp, -1);
  // a stat only the worn item has is listed, and losing it is worse (or better, for a penalty)
  const r = by('ring_mental', 'charm_luck');
  assert.equal(r['Mind magic'].cmp, 1);
  assert.deepEqual([r['Critical chance'].value, r['Critical chance'].was, r['Critical chance'].cmp], ['—', '+3%', -1]);
  assert.equal(by('wooden_shield', 'tower_shield').Evasion.cmp, 1, 'and the other way round');
  // the same item is the same in every stat
  assert.ok(CH.compareItems(ITEMS.dagger_iron, ITEMS.dagger_iron).every((x) => x.cmp === 0));
});

// Every item says what it is: a description of its own, not just numbers. Gear of a kind and a metal gets both
// halves; a tome is a spellbook; every recipe and loot table names items that exist.
test('every item has a description, and every recipe and drop names a real item', async () => {
  const { RECIPES } = await import('../js/data/items.js');
  const { MONSTERS } = await import('../js/data/monsters.js');
  const missing = Object.values(ITEMS).filter((it) => !it.desc || it.desc.length < 12).map((it) => it.id);
  assert.deepEqual(missing, [], 'items without a description');
  assert.match(ITEMS.chainmail_mithril.desc, /hauberk/); assert.match(ITEMS.chainmail_mithril.desc, /Mithril/); assert.match(ITEMS.chainmail_mithril.desc, /one class lighter/);
  assert.match(ITEMS.longsword_crude.desc, /Crude work/);
  assert.match(ITEMS.tome_fly.desc, /spellbook/i);
  for (const r of RECIPES) { assert.ok(ITEMS[r.out], r.id); for (const k of Object.keys(r.in)) assert.ok(ITEMS[k], `${r.id}: ${k}`); }
  for (const [id, m] of Object.entries(MONSTERS)) for (const [k] of m.loot || []) assert.ok(ITEMS[k], `${id} drops ${k}`);
});

// An item used outside battle for its own odd power says what that power is on its card, not just where it can be used.
test('the Draught of the Other Self and the other special items say what they do on their cards', () => {
  const card = (id) => CH.itemStats(ITEMS[id]);
  const effect = (id) => card(id).find((r) => r.label === 'Effect')?.value || '';
  assert.match(effect('draught_other_self'), /other sex/);
  assert.match(effect('draught_other_self'), /levels, name, skills and memories stay/);
  assert.match(card('draught_other_self').find((r) => r.label === 'Who can drink it').value, /another draught turns it back/);
  assert.match(effect('incense_rebirth'), /race of your choosing/);
  assert.match(effect('seeds_world_tree'), /race of your choosing/);
  assert.match(effect('caloric_stone'), /metal for arms and armour/);
  assert.match(effect('exchange_box'), /60% of its value in coin/);
  assert.match(effect('mirror_remote_viewing'), /300 paces/);
  assert.match(effect('horn_goblin'), /6 × Goblin of the Troop/);
  assert.match(effect('hourglass_cash'), /super-tier/);
  // every item with a use says more than where it is used
  const bare = Object.values(ITEMS).filter((it) => it.use && CH.itemStats(it).every((r) => /^(Usable|Requires|Tier|Never runs out|World Item)$/.test(r.label))).map((it) => it.id);
  assert.deepEqual(bare, []);
});

// A piece's small perks are spelled out where they are compared, previewed and worn, and auto-equip says why it
// rates a piece as it does (the Tambourine over the Lute for a Bard: Resonance)
test('perks are shown: battle traits named with what they do, gained or lost, and auto-equip\'s reasons', async () => {
  const AG = await import('../js/rpg/autogear.js');
  const rows = CH.compareItems(ITEMS.tambourine, ITEMS.lute);
  const r = rows.find((x) => x.label === 'Battle trait: Resonance');
  assert.ok(r && r.cmp === 1 && /1 turn longer/.test(r.value) && r.was === '—', 'Resonance: gained, and what it does');
  assert.equal(CH.compareItems(ITEMS.lute, ITEMS.tambourine).find((x) => x.label === 'Battle trait: Resonance').cmp, -1, 'and lost the other way');
  assert.ok(CH.itemStats(ITEMS.lute_moonwood).some((x) => x.label === 'Presence bonus' && x.value === '+5% Presence'), 'a Presence bonus is a row of its own');
  const c = CH.newCharacter({ name: 'B', race: 'human', cls: 'bard', isPlayer: true, rollSeed: 77, attrs: { str: 8, dex: 12, con: 10, int: 10, wis: 10, cha: 16 } });
  c.classes = { bard: 7 }; c.level = 7; c.equip.main = 'lute';
  const pv = CH.equipPreview(c, 'tambourine');
  assert.deepEqual(pv.traitsOn.map((t) => t.name), ['Resonance'], 'the stat preview: gains Resonance');
  const S = { inv: [{ id: 'tambourine', n: 1 }] }, A = AG.autoCfg(S);
  const ex = AG.explainGain(c, A, 'tambourine');
  assert.ok(Math.abs(ex.gain - AG.gearFor(c, S.inv, A).get('tambourine').gain) < 1e-6, 'the same gain as the ▲ in the pack');
  assert.ok(ex.parts.some((p) => p.k === 'song' && /Resonance/.test(p.label) && p.pts > 0) && ex.parts.some((p) => p.k === 'pres' && p.pts < 0), 'Resonance for, a point of Presence against');
});

test('Raincheck shows what it does: turns shots and spells back, and no harm from a fall', () => {
  const r = rows('tt_umbrella');
  assert.match(r['Turns it back'] || '', /^20% chance/);
  assert.match(r.Falls || '', /no harm from a fall/);
});

for (const [kind, attr, label, some] of [['staff', 'int', 'Intelligence', ['staff', 'aeonwell', 'ash_quarterstaff', 'staff_oak+3']], ['mace', 'wis', 'Wisdom', ['mace_crude', 'holy_mace', 'last_toll', 'mace_iron+3']]]) test(`a ${kind} strikes with ${label}, whoever holds it, plain or tempered; Dexterity still aims it`, () => {
  const all = new Set([...equipment.filter((i) => i.kind === kind && !i.instrument).map((i) => i.id), ...some]);
  assert.ok(all.size >= 13);
  for (const cls of ['wizard', 'cleric', 'fighter', 'monk']) {
    const c = CH.newCharacter({ name: 'S', race: 'human', cls, isPlayer: true, rollSeed: 5, attrs: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } });
    for (const id of all) {
      assert.ok(ITEMS[id], id);
      const at = (a, n) => CH.derived({ ...c, equip: { main: id }, attrs: { ...c.attrs, [a]: c.attrs[a] + n } });
      const base = at(attr, 0), up = at(attr, 10);
      assert.equal(up.atkFlat - base.atkFlat, 5, `${cls} ${id}: +10 ${label}, +5 damage`);
      assert.ok(CH.hitDamage(up)[1] > CH.hitDamage(base)[1] && up.patk > base.patk, id);
      for (const a of ['str', 'dex', 'int', 'wis'].filter((x) => x !== attr)) assert.equal(at(a, 10).atkFlat, base.atkFlat, `${cls} ${id}: ${a} adds nothing`);
      assert.ok(at('dex', 10).acc > base.acc && up.acc === base.acc, id);
      assert.equal(CH.itemStats(ITEMS[id]).find((r) => r.label === 'Damage uses').value, label, id);
    }
  }
});

test('a mace in the off hand strikes with Wisdom too; a club is still Strength', () => {
  const c = CH.newCharacter({ name: 'S', race: 'human', cls: 'fighter', isPlayer: true, rollSeed: 5, attrs: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } });
  c.classes = { fighter: 20 }; c.level = 20;
  for (const k of ['passives', 'learned']) c[k] = [...(c[k] || []), 'two_weapon', 'two_weapon_mastery'];
  const off = (id, a, n) => CH.derived({ ...c, equip: { main: 'longsword_iron', off: id }, attrs: { ...c.attrs, [a]: c.attrs[a] + n } }).offhand;
  assert.ok(CH.canDualWield(c) && off('mace_iron', 'wis', 0), 'held in the off hand');
  assert.ok(off('mace_iron', 'wis', 10).atkFlat > off('mace_iron', 'wis', 0).atkFlat);
  assert.equal(off('mace_iron', 'str', 10).atkFlat, off('mace_iron', 'str', 0).atkFlat);
  const club = (a) => CH.derived({ ...c, equip: { main: 'club' }, attrs: { ...c.attrs, [a]: 20 } }).atkFlat;
  assert.equal(club('str') - club('wis'), 5);
});
