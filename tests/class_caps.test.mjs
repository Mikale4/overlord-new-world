// Class caps for lair members and made NPCs (owner's report: a Fog Knight with Warrior 74 of 15), and the classes a
// Fog Knight may follow.
import './old_classes.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import { CLASSES } from '../js/data/classes.js';
import * as LR from '../js/rpg/lair.js';

const overCap = (c) => Object.entries(c.classes).filter(([id, lv]) => lv > CLASSES[id].max);

// a member made the way makeLairMember makes one
function member(mid, lvl) {
  const cf = LR.charFor(mid);
  const c = CH.newCharacter({ id: 'lair_t' + mid, name: 'T', race: cf.race, sex: 'm', look: { sex: 'm' }, cls: cf.cls, karma: -100 });
  c.monster = mid;
  if (cf.beast) c.beast = true;
  c.pendingLevels += CH.spreadLevels(c, Math.min(lvl ?? cf.lvl, CH.levelCap(c)) - 1, CH.classPlan(c, cf.cls));
  CH.restore(c);
  return c;
}

test('a new Fog Knight keeps its level, under every cap, in its own classes only', () => {
  const c = member('fog_knight');
  assert.equal(CH.totalLevel(c), 74);
  assert.equal(c.pendingLevels, 0);
  assert.deepEqual(overCap(c), []);
  for (const id of Object.keys(c.classes)) assert.ok(CH.KIND_CLASSES.fog_knight.includes(id), id);
  assert.equal(c.classes.warrior, 15);
  assert.equal(c.classes.death_knight, 5);
});

test('every lair kind is made under the caps, at its own level', () => {
  for (const mid of ['troll', 'elder_lich', 'hollow_marshal', 'grave_lich', 'tallykeeper', 'soul_eater', 'elder_soul_eater', 'hamsuke']) {
    const c = member(mid), want = Math.min(LR.charFor(mid).lvl, CH.levelCap(c));
    assert.equal(CH.totalLevel(c) + c.pendingLevels, want, mid);
    assert.deepEqual(overCap(c), [], mid);
  }
});

test('a Fog Knight is barred from the classes a dead knight would not follow, and has room to reach 100', () => {
  const c = member('fog_knight');
  for (const id of ['mage', 'cleric', 'bard', 'thief', 'ranger', 'gunner', 'grave_chaplain', 'paladin'])
    assert.ok(CH.classBar(c, id), id);
  for (const id of CH.KIND_CLASSES.fog_knight) assert.equal(CH.classBar(c, id), null, id);
  assert.equal(CH.levelCap(c), 100);
  assert.ok(CH.KIND_CLASSES.fog_knight.reduce((n, id) => n + CLASSES[id].max, 0) >= 100);
  assert.equal(CH.classBar(c, 'samurai'), null);
  const ids = CH.levelChoices(c, {}).map((s) => s.id);
  assert.ok(!ids.includes('mage') && !ids.includes('cleric'));
  c.xp = 1e12;
  CH.gainXP(c, 0);
  assert.equal(CH.totalLevel(c) + c.pendingLevels, 100);
  // a death knight you play is not bound by it
  const p = CH.newCharacter({ id: 'p', name: 'P', race: 'death_knight', sex: 'm', look: { sex: 'm' }, cls: 'warrior' });
  assert.equal(CH.classBar(p, 'cleric'), null);
  assert.equal(CH.levelCap(p), 100);
});

test('a saved Fog Knight with Warrior 74 is mended on load: same level, under the caps, pending levels kept', () => {
  const c = CH.newCharacter({ id: 'lair_old', name: 'Fog Knight I', race: 'death_knight', sex: 'm', look: { sex: 'm' }, cls: 'warrior', karma: -100 });
  for (let i = 1; i < 74; i++) { c.pendingLevels++; CH.addClassLevel(c, 'warrior'); }
  c.monster = 'fog_knight';
  c.pendingLevels = 3; // earned, not yet chosen (their points paid when earned)
  CH.payAttrPoints(c);
  CH.restore(c);
  const str0 = c.grow.str, pts = c.attrPoints;
  assert.equal(c.classes.warrior, 74);
  const moved = CH.fixClassCaps(c);
  assert.equal(moved, 59);
  assert.equal(CH.totalLevel(c), 74);
  assert.equal(c.pendingLevels, 3);
  assert.equal(c.attrPoints, pts, 'no attribute points paid twice');
  assert.deepEqual(overCap(c), []);
  assert.equal(c.classes.warrior, 15);
  for (const id of Object.keys(c.classes)) assert.ok(CH.KIND_CLASSES.fog_knight.includes(id), id);
  assert.ok(c.grow.str > 0 && c.grow.str < str0 + 1e-9, 'growth recounted for the classes it has now');
  assert.equal(CH.fixClassCaps(c), 0, 'once');
  // a member that was fine is left alone
  const ok = member('fog_knight'), was = JSON.stringify(ok.classes);
  assert.equal(CH.fixClassCaps(ok), 0);
  assert.equal(JSON.stringify(ok.classes), was);
});

test('a Fog Knight can really level to 100 through the level-up screen, class by class, requirements and all', async () => {
  const { ITEMS } = await import('../js/data/items.js');
  const c = member('fog_knight', 1);
  CH.kindKarma(c);
  assert.ok(c.karma <= -150, 'dark enough for the Dark Knight');
  // a veteran: the deeds the advanced classes ask for, heavy armour on, Strength and Dexterity 14
  Object.assign(c.deeds, { battles_won: 99, kills_human: 99, low_hp_kills: 99, crits_sword: 99, boss_kills: 99 });
  c.equip.body = Object.values(ITEMS).find((it) => it.slot === 'body' && it.wc === 'heavy').id;
  c.attrs.str = Math.max(c.attrs.str, 14); c.attrs.dex = Math.max(c.attrs.dex, 14);
  c.xp = 1e12;
  CH.gainXP(c, 0);
  for (let guard = 0; c.pendingLevels > 0 && guard < 200; guard++) {
    const st = CH.levelChoices(c, {}).find((s) => s.ok && !s.maxed && !s.hidden);
    assert.ok(st, `stuck at ${CH.totalLevel(c)}`);
    CH.addClassLevel(c, st.id);
  }
  assert.equal(CH.totalLevel(c), 100);
  for (const id of Object.keys(c.classes)) assert.ok(CH.KIND_CLASSES.fog_knight.includes(id), id);
  assert.deepEqual(overCap(c), []);
});
