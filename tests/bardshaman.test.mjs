// The Bard and Shaman base classes: songs from Presence, spirit magic from Wisdom, and their battle traits.
import './old_classes.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { ABILITIES, abilityFacts } from '../js/data/abilities.js';
import { CLASSES, BASE_CLASSES } from '../js/data/classes.js';
import { startingKit } from '../js/data/kits.js';
import { ITEMS } from '../js/data/items.js';
import { FAMILY } from '../js/data/raceclass.js';
import { CLASS_TRAITS, CLASS_STYLE, TRAITS, charAI } from '../js/rpg/traits.js';

const grid = (w = 11, h = 9) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const char = (cls, equip = {}, race = 'human', lvl = 1, attrs = {}) => {
  const c = CH.newCharacter({ fixedKit: true, name: cls, race, cls, isPlayer: true, attrs: { str: 10, dex: 12, con: 12, int: 10, wis: 14, cha: 16, ...attrs } });
  Object.assign(c.equip, equip);
  for (let i = 1; i < lvl; i++) { c.pendingLevels = 1; CH.addClassLevel(c, cls); }
  return c;
};
const battle = (us, foes) => {
  const b = new Battle({ grid: grid(), seed: 7, allies: us, enemies: foes, inv: [] });
  us.forEach((u, i) => { u.x = 3; u.z = 3 + i; u.fx = 1; u.fz = 0; u.acted = u.moved = false; u.sp = 999; u.mp = 999; });
  foes.forEach((f, i) => { f.x = 6 + i; f.z = 4; f.fx = -1; f.fz = 0; f.hp = f.maxHp = 9999; });
  b.cur = us[0]; b.events.length = 0;
  return b;
};

test('Bard and Shaman are base classes with a family, traits, a style, a kit and an AI role', () => {
  for (const k of ['bard', 'shaman']) {
    assert.ok(BASE_CLASSES.includes(k), k);
    assert.equal(CLASSES[k].tier, 'base');
    assert.ok(FAMILY[k], `${k} has a class family`);
    assert.ok(CLASS_TRAITS[k].every((t) => TRAITS[t]), `${k}'s traits exist`);
    assert.ok(CLASS_STYLE[k]?.style);
    for (const ids of Object.values(CLASSES[k].grants)) for (const id of ids) assert.ok(ABILITIES[id], `${k} grants ${id}`);
    const kit = startingKit('human', k);
    assert.ok(kit.equip.main && (k === 'bard' || kit.equip.acc1), `${k} starts armed and with its focus`);
    assert.equal(charAI({ [k]: 3 }, false), 'support');
  }
  assert.equal(startingKit('human', 'bard').equip.main, 'lute', 'a Bard\'s lute is held in both hands');
  assert.equal(startingKit('human', 'shaman').equip.acc1, 'spirit_fetish');
});

test('Bard: Presence grows with Charisma, Bard levels, the lute and Bardic Lore, and songs work with it', () => {
  const plain = CH.derived(char('bard', { main: null }, 'human', 1, { cha: 10 }));
  const charming = CH.derived(char('bard', { main: null }, 'human', 1, { cha: 18 }));
  assert.ok(charming.pres > plain.pres, 'Charisma');
  const lute = CH.derived(char('bard', { main: 'lute' }, 'human', 1, { cha: 10 }));
  assert.ok(lute.pres > plain.pres, 'the lute adds Presence');
  const five = CH.derived(char('bard', { main: null }, 'human', 5, { cha: 10 }));
  assert.ok(five.pres - plain.pres > 4 * 0.4, 'Bard levels train the voice beyond plain levels');
  const lore = CH.passiveBreakdown(char('bard', {}, 'human', 1)).find((p) => p.id === 'bardic_lore');
  assert.ok(lore.active && lore.diffs.some((d) => d.k === 'pres'), 'Bardic Lore shows on the Presence line');
  assert.ok(CH.itemStats(ITEMS.lute).some((r) => r.label === 'Presence'));
  // Vicious Mockery: sonic damage that grows with Presence
  const u = unitFromChar(char('bard', { main: 'lute' }), 'ally'), g = unitFromMonster('goblin', 'enemy', { lvl: 2 });
  const b = battle([u], [g]);
  const weak = b.attackCalc(u, g, ABILITIES.vicious_mockery, false);
  u.s.pres += 20;
  const strong = b.attackCalc(u, g, ABILITIES.vicious_mockery, false);
  assert.ok(strong.hi > weak.hi, 'more Presence, more damage');
  assert.ok(abilityFacts('vicious_mockery').some((f) => /of Presence/.test(f)));
  assert.ok(abilityFacts('vicious_mockery').includes('Sonic damage'));
});

test('Bard: songs touch every ally in reach, and the Virtuoso trait makes them last a turn longer', () => {
  const bard = unitFromChar(char('bard'), 'ally'), friend = unitFromChar(char('fighter', { main: 'sword_iron' }), 'ally');
  assert.ok(bard.traits.has('virtuoso') && bard.traits.has('slippery'));
  const g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  const b = battle([bard, friend], [g]);
  assert.ok(b.act(bard, 'ballad_of_valor', bard.x, bard.z));
  for (const t of [bard, friend]) {
    assert.ok(b.has(t, 'atk_up') && b.has(t, 'acc_up'), `${t.name} is inspired`);
    assert.equal(b.stat(t, 'atk_up').turns, 4, '3 turns + 1 for the virtuoso');
  }
  // without the trait: 3 turns
  bard.traits.delete('virtuoso'); friend.statuses = []; bard.cds = {}; bard.acted = false;
  b.act(bard, 'ballad_of_valor', bard.x, bard.z);
  assert.equal(b.stat(friend, 'atk_up').turns, 3);
  // a song never helps a foe next to you
  assert.ok(!b.has(g, 'atk_up'));
});

test('Bard: Lullaby and Enthrall put foes out of the fight, rolled with Presence against Magic Defence', () => {
  const bard = unitFromChar(char('bard', {}, 'human', 10), 'ally');
  const foes = [0, 1, 2].map(() => unitFromMonster('goblin', 'enemy', { lvl: 1 }));
  const b = battle([bard], foes);
  let slept = 0;
  for (let i = 0; i < 20; i++) { for (const f of foes) f.statuses = []; bard.cds = {}; bard.acted = false; b.act(bard, 'lullaby', foes[1].x, foes[1].z); slept += foes.filter((f) => b.has(f, 'sleep')).length; }
  assert.ok(slept > 10, `lullaby puts goblins to sleep (${slept}/60)`);
  // Presence, not Intelligence, decides the odds
  const [pw] = b.statusOdds(bard, foes[0], 'sleep', ABILITIES.lullaby);
  assert.equal(pw, bard.s.pres);
  let charmed = 0;
  for (let i = 0; i < 20; i++) { foes[0].statuses = []; bard.cds = {}; bard.acted = false; b.act(bard, 'enthrall', foes[0].x, foes[0].z); if (b.has(foes[0], 'charm')) charmed++; }
  assert.ok(charmed > 3, `enthral charms (${charmed}/20)`);
});

test('Shaman: spirit magic works with Nature power, and spirit healing mends the living and the undead alike', () => {
  const c = char('shaman', { acc1: 'spirit_fetish' });
  const sh = unitFromChar(c, 'ally');
  assert.ok(sh.traits.has('spiritbound'));
  const zombie = unitFromChar(char('fighter', {}, 'zombie'), 'ally'), man = unitFromChar(char('fighter'), 'ally');
  const g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  const b = battle([sh, zombie, man], [g]);
  assert.equal(b.spellPower(sh, ABILITIES.spirit_bolt), sh.s.natk);
  for (const t of [zombie, man]) {
    t.hp = 5;
    sh.acted = false; sh.cds = {};
    assert.ok(b.act(sh, 'spirit_mend', t.x, t.z));
    assert.ok(t.hp > 5, `${t.name} is mended`);
  }
  // a cleric's life magic would burn the zombie instead
  assert.equal(b.healEffect(ABILITIES.light_healing, zombie), 'harm');
  assert.equal(b.healEffect(ABILITIES.spirit_mend, zombie), 'heal');
  const golem = unitFromMonster('goblin', 'enemy', { lvl: 1 }); golem.tags = ['construct'];
  assert.equal(b.healEffect(ABILITIES.spirit_mend, golem), 'none');
  assert.ok(abilityFacts('spirit_mend').some((f) => /living and undead/.test(f)));
});

test('Shaman: Hex clings a turn longer for the spirit-bound, and the Spirit Circle cleanses and restores MP', () => {
  const sh = unitFromChar(char('shaman', {}, 'human', 5), 'ally'), friend = unitFromChar(char('mage'), 'ally');
  const g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  const b = battle([sh, friend], [g]);
  let got = null;
  for (let i = 0; i < 20 && !got; i++) { sh.cds = {}; sh.acted = false; b.act(sh, 'hex', g.x, g.z); got = b.stat(g, 'def_down'); }
  assert.ok(got, 'the hex takes');
  assert.equal(got.turns, 4, '3 turns + 1 for the spirit-bound');
  // the circle
  friend.statuses.push({ id: 'poison', turns: 3, value: 4 }, { id: 'fear', turns: 2 }, { id: 'atk_up', turns: 2, value: 0.1 });
  friend.mp = 0;
  sh.cds = {}; sh.acted = false;
  assert.ok(b.act(sh, 'spirit_circle', friend.x, friend.z));
  assert.equal(b.groundAt(friend.x, friend.z)?.type, 'spirit');
  b.startTurn(friend);
  assert.ok(!b.has(friend, 'poison') && !b.has(friend, 'fear'), 'poison and fear drawn out');
  assert.ok(b.has(friend, 'atk_up'), 'good things stay');
  assert.ok(friend.mp > 0, 'MP comes back');
  // enemies standing in it get nothing
  g.statuses.push({ id: 'poison', turns: 3, value: 4 }); g.x = friend.x + 1; g.z = friend.z;
  b.startTurn(g);
  assert.ok(b.has(g, 'poison'));
});

test('Shaman: Call Ancestor brings a spirit that fights, and Ancestors\' Watch keeps the shaman up once', () => {
  const sh = unitFromChar(char('shaman', {}, 'human', 9), 'ally');
  const g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  const b = battle([sh], [g]);
  assert.ok(b.act(sh, 'call_ancestor', sh.x, sh.z + 2));
  const spirit = b.units.find((v) => v.summoner === sh.uid);
  assert.ok(spirit && spirit.name === 'Ancestor Spirit' && spirit.flying);
  assert.ok(spirit.abilities.includes('spirit_bolt'));
  assert.ok(sh.undying, 'Ancestors\' Watch');
  b.damage(sh, sh.hp + 50, 'blunt', g, {});
  assert.ok(sh.alive && sh.hp === 1, 'left at 1 HP once');
});
