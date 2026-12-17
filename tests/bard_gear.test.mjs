// A Bard's gear (data/gear.js): instruments of four families, each with its own battle trait, and fine clothes for
// every slot; one instrument played at a time; every piece really found somewhere.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { ABILITIES } from '../js/data/abilities.js';
import { ITEMS } from '../js/data/items.js';
import { SHOPS } from '../js/sim/society.js';
import * as TRE from '../js/data/treasure.js';
import { startingKit } from '../js/data/kits.js';
import { TRAITS, encoreCut, HARMONY } from '../js/rpg/traits.js';
import * as AG from '../js/rpg/autogear.js';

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
const BARD_GEAR = Object.entries(ITEMS).filter(([, it]) => it.instrument || it.pres).map(([id]) => id);

test('a Bard has gear at every stage: instruments of four families and fine clothes in every slot', () => {
  assert.ok(BARD_GEAR.length >= 30, `${BARD_GEAR.length} pieces with Presence`);
  const fam = (t) => BARD_GEAR.filter((id) => ITEMS[id].instrument && ITEMS[id].mods?.traits?.includes(t));
  for (const t of ['encore', 'carry', 'resonance', 'harmony']) {
    assert.ok(TRAITS[t], `${t} is a battle trait`);
    assert.ok(fam(t).length >= 3, `${t}: an instrument early, mid and late`);
  }
  for (const slot of ['body', 'head', 'hands', 'feet', 'cloak', 'main']) assert.ok(BARD_GEAR.some((id) => ITEMS[id].slot === slot && !ITEMS[id].canon), `something for the ${slot}`);
  for (const [lo, hi] of [[1, 3], [4, 9], [10, 19], [20, 31], [32, 99]]) {
    const n = BARD_GEAR.filter((id) => (ITEMS[id].lvl || 1) >= lo && (ITEMS[id].lvl || 1) <= hi).length;
    assert.ok(n >= 4, `levels ${lo}-${hi}: ${n} pieces`);
  }
  for (const id of BARD_GEAR) assert.ok(ITEMS[id].desc && ITEMS[id].value > 0, `${id} has a description and a price`);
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
  const lost = BARD_GEAR.filter((id) => !found.has(id) && !ITEMS[id].canon);
  assert.deepEqual(lost, []);
  // the Golden Pavilion's stock comes out with guild rank, no piece long before a player can wear it
  const RANK_LVL = { copper: 1, iron: 4, silver: 8, gold: 13, platinum: 18, mithril: 24, orichalcum: 30, adamantite: 38 };
  for (const [rk, ids] of TRE.SHOP_RANKS.inn_fine) for (const id of ids) assert.ok((ITEMS[id].lvl || 1) <= RANK_LVL[rk] + 5, `${id} (level ${ITEMS[id].lvl}) at ${rk}`);
});

test('a new Bard starts in a minstrel\'s doublet with a lute', () => {
  const k = startingKit('human', 'bard');
  assert.equal(k.equip.body, 'minstrel_doublet');
  assert.equal(k.equip.acc1, 'lute');
  assert.equal(CH.equipProblem(bard(1), 'minstrel_doublet', 'body'), null, 'wearable at level 1');
});

test('one instrument at a time: a new one takes the old one\'s place, and a second strapped on counts for nothing', () => {
  const c = bard(16);
  const inv = wear(c, 'lute', 'rabbit_foot');
  assert.equal(c.equip.acc1, 'lute');
  CH.invAdd(inv, 'travelling_harp', 1);
  assert.equal(CH.equipItem(c, inv, 'travelling_harp'), null);
  assert.equal(c.equip.acc1, 'travelling_harp', 'the harp goes where the lute was');
  assert.equal(c.equip.acc2, 'rabbit_foot', 'the charm stays');
  assert.match(CH.equipProblem(c, 'lute', 'acc2'), /one instrument at a time/);
  // an older save with two on its back: only the first is played
  const one = CH.derived(c).pres;
  c.equip.acc2 = 'lute';
  assert.equal(CH.derived(c).pres, one);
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

test('auto-equip gives a Bard its best instrument, and never two', () => {
  const c = bard(16);
  const inv = wear(c, 'lute');
  for (const id of ['cittern_wayfarer', 'lute_fine', 'rabbit_foot', 'troupe_coat']) CH.invAdd(inv, id, 1);
  const plan = AG.planEquip([c], inv, AG.autoCfg({}));
  AG.applyEquip(plan, inv);
  const acc = [c.equip.acc1, c.equip.acc2];
  assert.ok(acc.includes('cittern_wayfarer'), `wears ${acc}`);
  assert.equal(acc.filter((id) => ITEMS[id]?.instrument).length, 1, 'one instrument');
  assert.equal(c.equip.body, 'troupe_coat');
});
