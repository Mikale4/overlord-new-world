// Dresses (data/items.js DRESSES): a line of them for any woman, from a linen sundress to a starlight gown and
// plated war dresses; never a man's (rpg/character.js ownerProblem), and one comes off when its wearer no longer can
// wear it (settleGear). Sold, made by tailors, found in manors, and drawn as a dress on the detailed body.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, DRESSES } from '../js/data/items.js';
import * as CH from '../js/rpg/character.js';
import * as TL from '../js/rpg/tailor.js';
import { SHOPS } from '../js/sim/society.js';
import { SHOP_RANKS, BUILDING_LOOT } from '../js/data/treasure.js';
import { buildFolk } from '../js/render/folk.js';
import { RACE_LOOK, classicHumanoid } from '../js/render/models.js';
import { lookForChar } from '../js/game/entities.js';

const woman = () => { const c = CH.newCharacter({ name: 'Ilse', race: 'human', sex: 'f', cls: 'fighter' }); c.classes = { fighter: 50 }; return c; };
const man = () => { const c = CH.newCharacter({ name: 'Bram', race: 'human', sex: 'm', cls: 'fighter' }); c.classes = { fighter: 50 }; return c; };

test('many dresses, cloth to medium, common to rare, each a dress with a description', () => {
  const ids = Object.keys(DRESSES);
  assert.ok(ids.length >= 16, `${ids.length} dresses`);
  for (const id of ids) {
    const it = ITEMS[id];
    assert.ok(it && it.type === 'armor' && it.slot === 'body' && it.dress && it.vis.armor === 'dress', id);
    assert.ok(it.desc && it.value > 0, id);
  }
  const wcs = new Set(ids.map((id) => ITEMS[id].wc)), rar = new Set(ids.map((id) => ITEMS[id].rarity));
  for (const w of ['cloth', 'light', 'medium']) assert.ok(wcs.has(w), w);
  for (const r of ['common', 'fine', 'rare']) assert.ok(rar.has(r), r);
  assert.ok(ids.some((id) => ITEMS[id].vis.gown.long) && ids.some((id) => !ITEMS[id].vis.gown.long), 'long and short');
});

test('a woman wears a dress; a man cannot, and one comes off whoever can no longer wear it', () => {
  const w = woman(), m = man(), inv = [];
  for (const id of Object.keys(DRESSES)) {
    assert.equal(CH.equipProblem(m, id), 'Only women wear dresses', id);
    assert.equal(CH.equipProblem(w, id), null, id);
  }
  CH.invAdd(inv, 'ball_gown', 1);
  assert.equal(CH.equipItem(w, inv, 'ball_gown'), null);
  assert.equal(w.equip.body, 'ball_gown');
  assert.ok(CH.derived(w).cha > CH.derived(woman()).cha || CH.effAttrs(w).cha > CH.effAttrs(woman()).cha, 'the gown\'s Charisma counts');
  w.sex = 'm'; // the Draught of the Other Self
  assert.deepEqual(CH.settleGear(w, inv), ['ball_gown']);
  assert.equal(w.equip.body, null);
  assert.equal(CH.invCount(inv, 'ball_gown'), 1);
});

test('sold in shops and by rank, made by tailors, found in manors; a cloth dress takes a dye', () => {
  const sold = new Set([...Object.values(SHOPS).flatMap((s) => s.items), ...Object.values(SHOP_RANKS).flatMap((t) => t.flatMap(([, ids]) => ids))]);
  for (const id of Object.keys(DRESSES)) assert.ok(sold.has(id), `${id} is sold somewhere`);
  for (const id of ['sundress', 'day_dress', 'pinafore', 'travelling_dress', 'dancers_dress', 'temple_dress', 'ball_gown', 'spidersilk_dress']) {
    assert.ok(TL.PATTERNS[id], `${id} is made by a tailor`);
    assert.ok(TL.isClothing(id), id);
  }
  assert.ok(BUILDING_LOOT.manor.pool.includes('ball_gown'));
  const w = woman(); w.equip.body = 'sundress';
  assert.equal(TL.dyeable(w), true);
  assert.equal(TL.colourParts(w).pants, false, 'hose of its own under a dress');
  w.look.dye = 0x2a3a7a;
  assert.equal(lookForChar(w).armorCol, 0x2a3a7a, 'dyed');
  w.equip.body = 'war_dress';
  assert.equal(TL.dyeable(w), false, 'mail is the armourer\'s');
});

test('drawn as a dress: to the knee or the floor, with its bodice, trim and apron', () => {
  const sp = (id) => ({ race: 'human', sex: 'f', hairStyle: 0, weapon: 'none', ...{ armor: ITEMS[id].vis.armor, armorCol: ITEMS[id].vis.armorCol, gown: ITEMS[id].vis.gown } });
  for (const id of ['sundress', 'ball_gown', 'war_dress', 'pinafore']) {
    const F = buildFolk(sp(id), RACE_LOOK.human).data;
    assert.ok(F.parts.skirt, `${id} has a skirt`);
    assert.ok(classicHumanoid(sp(id)), id);
  }
  // a gown's skirt reaches lower than a sundress's
  const low = (id) => { const g = buildFolk(sp(id), RACE_LOOK.human).data.parts.skirt.lit; g.computeBoundingBox(); return g.boundingBox.min.y; };
  assert.ok(low('ball_gown') < low('sundress'));
});
