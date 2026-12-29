// A Bard's gear (data/gear.js): instruments of four families, each with its own battle trait, held as two-handed
// weapons and weak to strike with; clothes and trinkets for every slot, worn for Presence, not protection; every piece
// really found somewhere. Nothing is locked (#473): a Bard holds and wears anything, and anyone holds and wears a Bard's
// gear. The levels of an old save's Bard are handed back once (upgradeBard). Frieren's studies are hers alone.
import './old_classes.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { ABILITIES } from '../js/data/abilities.js';
import { ITEMS, forgeableBase } from '../js/data/items.js';
import { CLASSES } from '../js/data/classes.js';
import { SHOPS } from '../js/sim/society.js';
import * as TRE from '../js/data/treasure.js';
import { startingKit } from '../js/data/kits.js';
import { TRAITS, encoreCut, HARMONY } from '../js/rpg/traits.js';
import { legendOf } from '../js/data/legends.js';
import * as AG from '../js/rpg/autogear.js';
import * as FG from '../js/rpg/forge.js';
import { AFFIXES, affixFits, essenceId, forgeId } from '../js/data/affixes.js';

const grid = (w = 11, h = 9) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const bard = (lvl = 1) => {
  const c = CH.newCharacter({ name: 'B', race: 'human', cls: 'bard', isPlayer: true, rollSeed: 77, attrs: { str: 8, dex: 14, con: 12, int: 10, wis: 10, cha: 16 } });
  for (let i = 1; i < lvl; i++) { c.pendingLevels = 1; CH.addClassLevel(c, 'bard'); }
  return c;
};
const wear = (c, ...ids) => { const inv = []; for (const id of ids) { CH.invAdd(inv, id, 1); assert.equal(CH.equipItem(c, inv, id), null, id); } return inv; };
const battle = (c) => {
  const u = unitFromChar(c, 'ally'), g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  const b = new Battle({ grid: grid(), seed: 5, allies: [u], enemies: [g], inv: [] });
  u.x = 3; u.z = 4; u.fx = 1; u.fz = 0; g.x = 6; g.z = 4; g.hp = g.maxHp = 9999;
  u.acted = u.moved = false; b.cur = u;
  return { b, u, g };
};
const BARD_GEAR = Object.entries(ITEMS).filter(([, it]) => it.bard && !it.temper && !it.base).map(([id]) => id);
const INSTRUMENTS = BARD_GEAR.filter((id) => ITEMS[id].instrument);

test('a Bard has gear at every stage: instruments of four families and clothes and trinkets in every slot', () => {
  assert.ok(BARD_GEAR.length >= 35, `${BARD_GEAR.length} pieces`);
  const fam = (t) => INSTRUMENTS.filter((id) => ITEMS[id].mods?.traits?.includes(t));
  for (const t of ['encore', 'carry', 'resonance', 'harmony']) {
    assert.ok(TRAITS[t], `${t} is a battle trait`);
    assert.ok(fam(t).length >= 3, `${t}: an instrument early, mid and late`);
  }
  for (const slot of ['body', 'head', 'hands', 'feet', 'cloak', 'main', 'acc']) assert.ok(BARD_GEAR.some((id) => ITEMS[id].slot === slot), `something for the ${slot}`);
  for (const [lo, hi] of [[1, 3], [4, 9], [10, 19], [20, 31], [32, 99]]) {
    const n = BARD_GEAR.filter((id) => (ITEMS[id].lvl || 1) >= lo && (ITEMS[id].lvl || 1) <= hi).length;
    assert.ok(n >= 4, `levels ${lo}-${hi}: ${n} pieces`);
  }
  for (const id of BARD_GEAR) assert.ok(ITEMS[id].desc && ITEMS[id].value > 0 && ITEMS[id].pres > 0, `${id} has a description, a price and Presence`);
});

test('an instrument strikes with Charisma, swung or played, plain or tempered; Dexterity still aims it', () => {
  const c = bard(10); wear(c, 'lute');
  const up = (id, attr) => { const at = (n) => CH.derived({ ...c, equip: { ...c.equip, main: id }, attrs: { ...c.attrs, [attr]: c.attrs[attr] + n } }); return [at(0), at(10)]; };
  for (const id of ['lute', 'lute+3', 'silver_flute', 'lyre', 'thunderskin_drum', 'choir_of_world']) {
    assert.ok(ITEMS[id], id);
    const [c0, c1] = up(id, 'cha'), [s0, s1] = up(id, 'str'), [d0, d1] = up(id, 'dex');
    assert.equal(c1.atkFlat - c0.atkFlat, 5, `${id}: +10 Charisma, +5 damage`);
    assert.ok(CH.hitDamage(c1)[1] > CH.hitDamage(c0)[1] && c1.patk > c0.patk, id);
    assert.equal(s1.atkFlat, s0.atkFlat, `${id}: Strength adds nothing`);
    assert.equal(d1.atkFlat, d0.atkFlat, `${id}: nor Dexterity`);
    assert.equal(c1.acc, c0.acc, id); assert.ok(d1.acc > d0.acc, id);
    assert.equal(CH.itemStats(ITEMS[id]).find((r) => r.label === 'Damage uses').value, 'Charisma', id);
  }
  // any other weapon is as it was: a Fallen Angel Bard, free of the gear rule, swings a mace with Strength
  const f = { ...c, race: 'fallen_angel', equip: { ...c.equip, main: 'club' } }, g = (a) => CH.derived({ ...f, attrs: { ...f.attrs, [a]: f.attrs[a] + 10 } }).atkFlat - CH.derived(f).atkFlat;
  assert.equal(g('cha'), 0); assert.equal(g('str'), 5);
});

test('instruments are two-handed weapons, weak to strike with; the unwieldy ones strike from range with sound', () => {
  const avg = (d) => (d[0] + d[1]) / 2;
  // a Legendary or World instrument (data/legends.js) is measured against the club of its own tier
  const clubFor = (id) => { const t = ['A', 'B', 'C', 'W'].find((k) => legendOf('instrument', k) === id); return t ? ITEMS[legendOf('club', t)] : ITEMS.club; };
  for (const id of INSTRUMENTS) {
    const it = ITEMS[id], club = clubFor(id);
    assert.equal(it.type, 'weapon', id);
    assert.ok(it.weapon.two, `${id} takes both hands`);
    assert.ok(avg(it.dmg) < avg(club.dmg), `${id} (${it.dmg}) does less than a club of its tier (${club.dmg})`);
    if (club === ITEMS.club) assert.ok(!it.def && !it.eva && !it.acc && !it.crit && !it.hpPct, `${id}: no protection or fighting bonus`);
  }
  const ranged = INSTRUMENTS.filter((id) => ITEMS[id].weapon.ranged && clubFor(id) === ITEMS.club).sort();
  assert.deepEqual(ranged, ['lyre', 'starstrung_harp', 'thunderskin_drum', 'travelling_harp']);
  for (const id of ranged) assert.equal(ITEMS[id].weapon.dtype, 'sonic', `${id} strikes with sound`);
  for (const id of ['lute', 'tavern_fiddle', 'silver_flute', 'shepherd_pipes', 'tambourine', 'tabor', 'swansong_lute']) assert.ok(!ITEMS[id].weapon.ranged && ITEMS[id].weapon.range === 1, `${id} is swung or beaten`);
  // the smith tempers them as any weapon
  assert.deepEqual(ITEMS['lute+2'].dmg, [3, 5]);
});

test('the smith works affixes into every instrument, each counted twice, and it stays the instrument it was (#474)', () => {
  const fits = Object.keys(AFFIXES).filter((k) => affixFits(k, 'weapon', 'weapon'));
  const all = Object.values(ITEMS).filter((it) => it.instrument && !it.plain && !it.temper);
  assert.ok(all.length >= 19);
  for (const it of all) {
    assert.ok(forgeableBase(it), it.id);
    for (const k of fits) {
      const plan = FG.infusePlan(it.id, essenceId(k, 16), k), t = ITEMS[plan.to];
      assert.ok(t, `${it.id} takes ${k}: ${plan.why || ''}`);
      assert.ok(t.instrument && t.weapon.two && t.trait === it.trait && t.bard === it.bard, `${plan.to} is still ${it.name}`);
      assert.ok(!FG.purgePlan(plan.to, k).why, `${plan.to}: it can be drawn out again`);
    }
    assert.equal(ITEMS[forgeId(it.id, { commanding: 16 })].pres, (it.pres || 0) + 20, `${it.id}: Commanding V, twice over`);
  }
  assert.deepEqual(ITEMS['lute~cruel16'].dmg, [11, 13]);
  assert.equal(FG.slotsOf('lute'), 2); assert.equal(FG.slotsOf('choir_of_world'), 5);
  // and auto-equip gives a Bard the better of two
  const c = bard(20), inv = wear(c, 'tabor');
  CH.invAdd(inv, 'tabor~commanding8', 1);
  AG.applyEquip(AG.planEquip([c], inv, AG.autoCfg({})), inv);
  assert.equal(c.equip.main, 'tabor~commanding8');
});

test('a Bard\'s clothes are worn for Presence, not protection: below the plain armour of their level', () => {
  const plain = Object.values(ITEMS).filter((it) => !it.bard && !it.canon && !it.temper && !it.base && ['armor', 'head', 'cloak', 'hands', 'feet'].includes(it.type));
  for (const id of BARD_GEAR.filter((x) => !ITEMS[x].instrument)) {
    const it = ITEMS[id];
    assert.ok((it.def || 0) <= 4 && (it.mdef || 0) <= 3 && (it.eva || 0) <= 2 && !it.acc && !it.crit, `${id}: def ${it.def || 0}, mdef ${it.mdef || 0}, eva ${it.eva || 0}`);
    if (it.type === 'armor') {
      const same = plain.filter((x) => x.type === 'armor' && (x.lvl || 1) <= (it.lvl || 1) && (x.wc === 'light' || x.wc === 'cloth'));
      assert.ok(same.some((x) => (x.def || 0) > (it.def || 0)), `${id}: some plain cloth or leather of its level guards better`);
    }
  }
});

test('every piece of a Bard\'s gear can really be found: a shop, a hoard, a drop, a burglary or the starting kit', () => {
  const found = new Set();
  for (const s of Object.values(SHOPS)) s.items.forEach((i) => found.add(i));
  for (const tiers of Object.values(TRE.SHOP_RANKS)) for (const [, ids] of tiers) ids.forEach((i) => found.add(i));
  for (const c of Object.values(TRE.CACHE_GEAR)) [...c.always, ...c.pool].forEach((i) => found.add(i));
  for (const b of Object.values(TRE.BOSS_GEAR)) { (b.loot || []).forEach(([i]) => found.add(i)); if (b.steal) found.add(b.steal); }
  for (const b of Object.values(TRE.BUILDING_LOOT)) b.pool.forEach((i) => found.add(i));
  for (const ch of TRE.WORLD_CHESTS) ch.always.forEach((i) => found.add(i));
  Object.values(startingKit('human', 'bard').equip).forEach((i) => found.add(i));
  assert.deepEqual(BARD_GEAR.filter((id) => !found.has(id)), []);
  for (const tiers of Object.values(TRE.SHOP_RANKS)) for (const [, ids] of tiers) for (const id of ids) assert.ok(ITEMS[id], `${id} exists`);
  const RANK_LVL = { copper: 1, iron: 4, silver: 8, gold: 13, platinum: 18, mithril: 24, orichalcum: 30, adamantite: 38 };
  for (const [rk, ids] of TRE.SHOP_RANKS.inn_fine) for (const id of ids) assert.ok((ITEMS[id].lvl || 1) <= RANK_LVL[rk] + 5, `${id} (level ${ITEMS[id].lvl}) at ${rk}`);
});

test('a new Bard starts with a lute in both hands, a doublet and a motley cloak, and what their race brings besides', () => {
  assert.deepEqual(startingKit('human', 'bard').equip, { main: 'lute', body: 'minstrel_doublet', cloak: 'motley_cloak' });
  for (const race of ['dwarf', 'lizardman', 'goblin', 'skeleton', 'demon', 'elf']) assert.equal(startingKit(race, 'bard').equip.main, 'lute', race);
  assert.equal(startingKit('angel', 'bard').equip.acc1, 'holy_symbol', 'an angel keeps the holy symbol of its race');
  assert.ok(!/only/.test(startingKit('human', 'bard').notes.join(' ')), 'and nothing says a Bard may hold only this');
  const c = bard(1);
  assert.equal(c.equip.main, 'lute');
  assert.equal(CH.weaponOf(c).id, 'lute');
});

test('no lock: a Bard holds any weapon and wears any armour, and all of it counts', () => {
  const c = bard(16);
  for (const id of ['longsword_iron', 'leather_armor', 'iron_helm', 'ring_protection', 'travelling_harp', 'troupe_coat', 'plumed_hat', 'songbird_brooch']) assert.equal(CH.equipProblem(c, id), null, id);
  const bare = CH.derived(c), inv = wear(c, 'longsword_iron', 'leather_armor', 'iron_helm', 'buckler', 'ring_protection');
  assert.deepEqual([c.equip.main, c.equip.body, c.equip.head, c.equip.off], ['longsword_iron', 'leather_armor', 'iron_helm', 'buckler']);
  assert.equal(CH.weaponOf(c).id, 'longsword_iron', 'the sword is what they fight with');
  assert.ok(CH.derived(c).def > bare.def + ITEMS.leather_armor.def, 'the leather, the helm and the buckler all guard');
  const { u } = battle(c);
  assert.ok(u.s.dmg[1] > ITEMS.longsword_iron.dmg[0] && u.s.dmg[1] > CH.derived(bard(16)).dmg[1] * 2, 'in a battle too it cuts as a sword does');
  // loading a save, or taking another level, takes nothing off
  assert.deepEqual(CH.settleGear(c, inv), []);
  c.pendingLevels = 1; CH.addClassLevel(c, 'bard');
  assert.equal(c.equip.main, 'longsword_iron'); assert.equal(c.equip.body, 'leather_armor');
});

test('no lock the other way: anyone holds an instrument and wears a Bard\'s gear, at the level it asks for', () => {
  const f = CH.newCharacter({ name: 'F', race: 'human', cls: 'fighter', isPlayer: true });
  for (let i = 1; i < 6; i++) { f.pendingLevels = 1; CH.addClassLevel(f, 'fighter'); }
  for (const id of BARD_GEAR) { const no = CH.equipProblem({ ...f, classes: { fighter: 100 } }, id); assert.equal(no, null, `${id}: ${no}`); }
  const was = CH.derived(f).pres;
  wear(f, 'minstrel_doublet', 'motley_cloak', 'lute');
  assert.equal(CH.weaponOf(f).id, 'lute');
  assert.ok(CH.derived(f).pres >= was + ITEMS.minstrel_doublet.pres + ITEMS.motley_cloak.pres + ITEMS.lute.pres, 'and it raises their Presence as it would a Bard\'s');
  // taking a first Bard level takes nothing off
  const g = CH.newCharacter({ name: 'G', race: 'human', cls: 'fighter', isPlayer: true });
  for (let i = 1; i < 6; i++) { g.pendingLevels = 1; CH.addClassLevel(g, 'fighter'); }
  wear(g, 'longsword_iron', 'leather_armor');
  g.pendingLevels = 1; CH.addClassLevel(g, 'bard');
  assert.ok(CH.isBard(g));
  assert.equal(CH.weaponOf(g).id, 'longsword_iron'); assert.equal(g.equip.body, 'leather_armor');
});

test('an instrument takes both hands, whoever plays it', () => {
  const c = bard(16), inv = wear(c, 'travelling_harp');
  assert.equal(c.equip.main, 'travelling_harp');
  assert.ok(CH.equipProblem(c, 'tabor', 'off'), 'nothing in the off hand: an instrument takes both');
  CH.invAdd(inv, 'tabor', 1);
  assert.equal(CH.equipItem(c, inv, 'tabor'), null);
  assert.equal(CH.invCount(inv, 'travelling_harp'), 1, 'the harp goes back to the pack');
});

test('an item\'s window never says a piece is for Bards alone, nor that a Bard may not have another', () => {
  for (const [id, it] of Object.entries(ITEMS)) for (const r of CH.itemStats(it)) assert.ok(!/Bard's gear|a Bard (wears|can wear|holds)/i.test(`${r.label} ${r.value}`), `${id}: ${r.label} ${r.value}`);
});

test('an old save\'s Bard, once: every Bard level is handed back, with a free Codex for a mixed build', () => {
  const c = CH.newCharacter({ name: 'M', race: 'human', cls: 'fighter', isPlayer: true, rollSeed: 3 });
  for (let i = 1; i < 5; i++) { c.pendingLevels = 1; CH.addClassLevel(c, 'fighter'); }
  for (let i = 0; i < 3; i++) { c.pendingLevels = 1; CH.addClassLevel(c, 'bard'); }
  const cha = c.grow.cha, lvl = CH.totalLevel(c);
  assert.ok(Object.keys(c.rolls).some((k) => k.startsWith('bard:')));
  delete c.bv; // a save from before the Bard was made anew
  const r = CH.upgradeBard(c);
  assert.deepEqual(r, { bard: 3, other: 0, codex: true });
  assert.equal(c.classes.bard, undefined);
  assert.equal(c.pendingLevels, 3, 'the levels wait to be chosen again');
  assert.equal(CH.totalLevel(c) + c.pendingLevels, lvl);
  assert.ok(Math.abs(c.grow.cha - (cha - 3 * 0.55)) < 1e-9, 'and the Charisma they grew goes with them');
  assert.ok(!Object.keys(c.rolls).some((k) => k.startsWith('bard:')), 'its skills are chosen afresh');
  assert.equal(CH.upgradeBard(c), null, 'once');
  const pure = bard(4); delete pure.bv;
  assert.deepEqual(CH.upgradeBard(pure), { bard: 4, other: 0, codex: false }, 'a pure Bard gets no Codex');
  assert.equal(CH.upgradeBard(bard(4)), null, 'a Bard made since keeps its levels');
});

test('a Spiritualist may take back the Bard levels handed back, though every other level goes to the Spiritualist', () => {
  const c = CH.newCharacter({ name: 'S', race: 'human', cls: 'cleric', isPlayer: true });
  c.classes = { cleric: 15, bard: 15, priest: 10, spiritualist: 2 };
  delete c.bv;
  CH.upgradeBard(c);
  assert.equal(c.bardOwed, 15);
  assert.ok(CH.classStatus(c, 'bard').ok);
  assert.ok(CH.classStatus(c, 'fighter').locked);
  c.pendingLevels = 1; CH.addClassLevel(c, 'bard');
  assert.equal(c.bardOwed, 14);
});

test('an instrument on an accessory strap (an older save) goes to the pack', () => {
  const c = bard(4), inv = [];
  c.equip.acc1 = 'lute'; c.equip.acc2 = 'troubadour_ring'; c.equip.head = 'no_such_thing';
  assert.deepEqual(CH.settleGear(c, inv), ['lute']);
  assert.equal(c.equip.acc1, null); assert.equal(c.equip.acc2, 'troubadour_ring'); assert.equal(c.equip.head, null);
  assert.equal(CH.invCount(inv, 'lute'), 1);
});

test('Frieren\'s studies are hers alone, and handed back by anyone else who took them', () => {
  const ids = Object.keys(CLASSES).filter((k) => CLASSES[k].only === 'frieren').sort();
  assert.deepEqual(ids, ['ancient_magus', 'arcane_researcher', 'elementalist', 'grand_magus', 'magic_scholar', 'magical_theorist', 'mana_specialist', 'spellbreaker', 'transcendent_mage']);
  const m = CH.newCharacter({ name: 'W', race: 'human', cls: 'mage', isPlayer: true });
  m.classes.mage = 15;
  assert.ok(CH.classStatus(m, 'magic_scholar').barred);
  assert.ok(!CH.levelChoices(m).some((s) => s.id === 'magic_scholar'));
  assert.ok(CH.classStatus(m, 'archmage').reqs.length, 'the Archmage is open to all who earn it');
  const fr = { ...m, id: 'frieren' };
  assert.ok(!CH.classStatus(fr, 'magic_scholar').barred);
  m.classes.magic_scholar = 4; delete m.bv;
  assert.deepEqual(CH.upgradeBard(m), { bard: 0, other: 4, codex: false });
  assert.equal(m.classes.magic_scholar, undefined);
});

test('strings (Encore): a song back a turn sooner, never one that sleeps, charms, stuns or frightens', () => {
  const c = bard(14);
  wear(c, 'cittern_wayfarer');
  const { b, u, g } = battle(c);
  assert.ok(u.traits.has('encore'));
  u.abilities.push('ballad_of_valor', 'lullaby', 'word_of_command');
  assert.ok(b.act(u, 'ballad_of_valor', u.x, u.z));
  assert.equal(u.cds.ballad_of_valor, ABILITIES.ballad_of_valor.cd, 'cooldown 3 counts as 2');
  u.acted = u.moved = false;
  assert.ok(b.act(u, 'lullaby', g.x, g.z));
  assert.equal(u.cds.lullaby, ABILITIES.lullaby.cd + 1, 'Lullaby is not hastened');
  assert.equal(encoreCut(u, ABILITIES.word_of_command), 0, 'nor a stun');
  assert.equal(encoreCut(u, ABILITIES.vicious_mockery), 0, 'a verse ready every other turn stays so');
  assert.equal(encoreCut({ traits: new Set() }, ABILITIES.ballad_of_valor), 0, 'no instrument, no Encore');
});

test('pipes and flutes (Carrying Note): an aimed song reaches a cell further', () => {
  const c = bard(10);
  const { b, u } = battle(c);
  assert.deepEqual(b.abilityRange(u, ABILITIES.lullaby), [0, 5]);
  wear(c, 'silver_flute');
  const w = battle(c);
  assert.deepEqual(w.b.abilityRange(w.u, ABILITIES.lullaby), [0, 6]);
  assert.deepEqual(w.b.abilityRange(w.u, ABILITIES.ballad_of_valor), b.abilityRange(u, ABILITIES.ballad_of_valor), 'a song sung around you is as it was');
});

test('drums (Resonance): a song\'s ills on a foe last a turn longer, never sleep, charm, stun or fear', () => {
  const turnsOf = (withDrum, id, turns) => {
    const c = bard(12);
    if (withDrum) wear(c, 'tabor');
    const { b, u, g } = battle(c);
    for (let i = 0; i < 60 && !g.statuses.some((s) => s.id === id); i++) b.applyStatus(u, g, id, 1, turns, 0.15, ABILITIES.cutting_verse);
    return g.statuses.find((s) => s.id === id)?.turns;
  };
  assert.equal(turnsOf(true, 'def_down', 2), turnsOf(false, 'def_down', 2) + 1);
  assert.equal(turnsOf(true, 'fear', 1), turnsOf(false, 'fear', 1), 'fear is not lengthened');
  assert.equal(turnsOf(true, 'sleep', 2), turnsOf(false, 'sleep', 2), 'nor sleep');
});

test('harps (Harmony): healing songs heal 30% more and song regeneration is 30% stronger', () => {
  const c = bard(16), plain = battle(c);
  wear(c, 'travelling_harp');
  const h = battle(c);
  const heal = ABILITIES.song_of_healing;
  const ratio = h.b.spellPower(h.u, heal) / plain.b.spellPower(plain.u, heal) / (h.u.s.pres / plain.u.s.pres);
  assert.ok(Math.abs(ratio - HARMONY) < 1e-9, `healing ×${ratio}`);
  assert.equal(h.b.spellPower(h.u, ABILITIES.vicious_mockery), h.u.s.pres, 'a verse is sung with Presence as ever');
  const regen = (x) => { x.b.applyStatus(x.u, x.u, 'regen', 1, 3, 0.05, ABILITIES.song_of_rest); return x.u.statuses.find((s) => s.id === 'regen')?.value; };
  assert.ok(Math.abs(regen(h) / regen(plain) - HARMONY) < 1e-9);
});

test('auto-equip gives a Bard the instrument that helps its songs, and the clothes with Presence', () => {
  const c = bard(16);
  const inv = wear(c, 'lute');
  for (const id of ['cittern_wayfarer', 'lute_fine', 'longsword_steel', 'leather_armor', 'troupe_coat', 'songbird_brooch']) CH.invAdd(inv, id, 1);
  const plan = AG.planEquip([c], inv, AG.autoCfg({}));
  AG.applyEquip(plan, inv);
  assert.equal(c.equip.main, 'cittern_wayfarer');
  assert.equal(c.equip.body, 'troupe_coat');
  assert.ok([c.equip.acc1, c.equip.acc2].includes('songbird_brooch'));
});
