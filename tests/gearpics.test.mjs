// The equipment slots' pictures (data/gearpics.js, render/gearpic.js, render/trinkets.js): everything that can be worn
// or held has one, and a thing people are not drawn wearing has a look of its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, isEquip, RARITY_COLOR } from '../js/data/items.js';
import { ABILITIES } from '../js/data/abilities.js';
import { essenceItem } from '../js/data/affixes.js';
import { PACK_PICS, SPELL_SIGN, packPic } from '../js/data/packpics.js';
import { GOODS, SIGN_IDS } from '../js/render/goods.js';
import { WORN_PICS, TRINKET_PICS, SHIELD_PICS } from '../js/data/gearpics.js';
import { TRINKETS } from '../js/render/trinkets.js';
import { gearParts, gearKey, hasGearPic, GEAR_PIC } from '../js/render/gearpic.js';
import { PROPS } from '../js/render/classprops.js';
import { SIGNATURE } from '../js/render/signature.js';
import { heldGeos } from '../js/render/folk.js';
import { VX } from '../js/render/vox.js';

const all = Object.values(ITEMS).filter((I) => isEquip(I));
test('everything that can be equipped has a picture with something in it', () => {
  assert.ok(all.length > 800);
  for (const I of all) {
    assert.ok(hasGearPic(I.id), I.id);
    const pic = gearParts(I);
    if (!pic) { const { M } = GEAR_PIC.figure(I, null); assert.ok(Object.values(M.parts).some((p) => p.grid.size > 40), `${I.id}: nothing on the stand`); continue; }
    for (const p of pic.parts) {
      if (p.draw) { const g = new VX.Grid(); p.draw(g); assert.ok(g.size > 60, `${I.id}: draws nothing`); for (const c of g.m.values()) assert.ok(Number.isFinite(c), `${I.id}: a colour that is none`); }
      else if (p.pair) assert.ok(p.pair()?.lit, I.id);
      else if (p.kind === 'sig') assert.ok(SIGNATURE[p.metal], I.id);
      else if (p.kind !== 'shield' && !PROPS[p.kind]) { const g = heldGeos({ weapon: p.kind, metal: p.metal }).weapon; assert.ok((g?.lit || g?.glow)?.attributes.position.count > 20, `${I.id}: ${p.kind} draws nothing`); }
    }
  }
});
test('what people are not drawn wearing has a look of its own here, and no two are alike', () => {
  for (const I of all) {
    if (I.type === 'acc') assert.ok(TRINKET_PICS[I.id], `${I.id} (${I.name}) has no picture`);
    if (['head', 'hands', 'feet', 'cloak'].includes(I.type) && !I.set && !I.vis?.helm) assert.ok(WORN_PICS[I.id] || TRINKET_PICS[I.id], `${I.id} (${I.name}) has no picture`);
    if (I.type === 'shield' && !I.vis?.shield) assert.ok(SHIELD_PICS[I.id], I.id);
  }
  const seen = new Map();
  for (const [id, p] of [...Object.entries(WORN_PICS), ...Object.entries(TRINKET_PICS), ...Object.entries(SHIELD_PICS)]) {
    assert.ok(ITEMS[id], `${id} is no item`); const k = JSON.stringify(p); assert.ok(!seen.has(k), `${id} looks the same as ${seen.get(k)}`); seen.set(k, id);
  }
  for (const [k] of Object.values(TRINKET_PICS)) assert.ok(TRINKETS[k], k);
});
test('a tempered or combined piece shows the piece it was made from; plain clothes show their wearer\'s colour', () => {
  assert.equal(gearKey('longsword_steel+2', {}), 'item:longsword_steel');
  assert.equal(gearKey('clothes', { shirt: 0x336699 }), 'item:clothes~336699');
  assert.equal(gearKey('clothes', { shirt: 0x336699, dye: 0xaa2211 }), 'item:clothes~aa2211');
  assert.equal(gearKey('fullplate_steel', { shirt: 0x336699 }), 'item:fullplate_steel');
  assert.equal(hasGearPic('nothing_at_all'), false);
});
test('everything else in the pack has a picture too, no two alike, and every sign on a book or a scroll is drawn', () => {
  const rest = Object.values(ITEMS).filter((I) => !isEquip(I)), seen = new Map(); assert.ok(rest.length > 280);
  for (const I of [...rest, essenceItem('keen', 1, 'x1'), essenceItem('flaming', 6, 'x2')]) {
    const [k, o] = packPic(I), j = JSON.stringify(packPic(I)); assert.ok(GOODS[k] || TRINKETS[k], `${I.id}: ${k}`);
    if (o.sign) assert.ok(SIGN_IDS.includes(o.sign), `${I.id}: no sign ${o.sign}`);
    assert.ok(!seen.has(j), `${I.id} looks the same as ${seen.get(j)}`); seen.set(j, I.id);
    const g = new VX.Grid(); (GOODS[k] || TRINKETS[k])(g, o); assert.ok(g.size > 150, `${I.id}: draws next to nothing`); for (const c of g.m.values()) assert.ok(Number.isFinite(c), I.id);
    if (I.type !== 'scroll' && I.type !== 'book' && !I.essence) assert.ok(PACK_PICS[I.id], `${I.id} (${I.name}) has no look of its own`);
  }
  for (const id of Object.keys(PACK_PICS)) assert.ok(ITEMS[id], `${id} is no item`);
  for (const [id, s] of Object.entries(SPELL_SIGN)) { assert.ok(ABILITIES[id], `${id} is no spell`); assert.ok(SIGN_IDS.includes(s), s); }
  for (const I of Object.values(ITEMS)) assert.ok(!I.rarity || RARITY_COLOR[I.rarity], `${I.id}: rarity ${I.rarity}`);
});
