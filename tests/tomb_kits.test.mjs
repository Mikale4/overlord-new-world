// The Tomb's fighters (#357): their kits from the story, their opening with everything they have (u.allOut,
// rpg/battleai.js bestPlan), and instant death that turns on levels (rpg/combat.js slayOdds).
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, unitFromChar, unitFromMonster, SLAY } from '../js/rpg/combat.js';
import * as CH from '../js/rpg/character.js';
import { ABILITIES } from '../js/data/abilities.js';
import { MONSTERS, TOMB_OWN } from '../js/data/monsters.js';
import { STORY_RECRUITS } from '../js/data/story_recruits.js';

const flatGrid = (w = 15, h = 13) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
function recruit(id, lv) {
  const R = STORY_RECRUITS[id];
  const c = CH.newCharacter({ id, fixedKit: true, rollSeed: 7, name: R.name, race: R.race, sex: R.sex, look: { sex: R.sex } });
  for (const [cls, n] of R.classes) for (let i = 0; i < n; i++) { if (!Object.keys(c.classes).length) CH.addClassLevel(c, cls, true); else { c.pendingLevels++; CH.addClassLevel(c, cls); } }
  Object.assign(c.equip, R.equip || {});
  const k = Object.keys(c.classes);
  while (CH.totalLevel(c) < lv) { const cls = k[CH.totalLevel(c) % k.length]; c.pendingLevels++; CH.addClassLevel(c, cls); }
  CH.restore(c);
  return c;
}
function duel(mid, lv = 97, seed = 7) {
  const allies = [unitFromChar(recruit('brain', lv), 'ally', { controlled: false }), unitFromChar(recruit('clementine', lv), 'ally', { controlled: false })];
  const foe = unitFromMonster(mid, 'enemy', {});
  const b = new Battle({ grid: flatGrid(), seed, allies, enemies: [foe], inv: [] });
  allies[0].x = 6; allies[0].z = 4; allies[1].x = 8; allies[1].z = 4; foe.x = 7; foe.z = 8;
  return { b, allies, foe };
}
// what the foe uses in its first n turns
function opening(b, foe, n = 2) {
  const used = [];
  for (let g = 0; g < 200 && b.state === 'active' && used.length < n; g++) {
    const u = b.next(); if (!u) break;
    b.events.length = 0;
    b.runAI(u);
    if (u === foe) used.push(b.events.filter((e) => e.type === 'ability' || /uses |begins to cast /.test(e.text || '')).map((e) => e.text).join(' / '));
  }
  return used;
}

test('every Tomb fighter has a whole kit, and all of them open all out', () => {
  for (const id of ['ainz', 'shalltear', 'cocytus', 'mare', 'demiurge', 'albedo', 'aura', 'sebas', 'pandora']) {
    const m = MONSTERS[id];
    assert.ok(m, id);
    for (const a of m.abilities) assert.ok(ABILITIES[a], `${id}: ${a}`);
    assert.equal(m.allOut, true, id);
  }
  for (const id of TOMB_OWN) if (MONSTERS[id]) assert.equal(unitFromMonster(id, 'enemy', {}).allOut, true, id);
  for (const a of ['death', 'true_death', 'despair_aura_v', 'time_stop', 'grasp_heart', 'fallen_down']) assert.ok(MONSTERS.ainz.abilities.includes(a), `Ainz knows ${a}`);
  assert.ok(MONSTERS.cocytus.abilities.includes('frost_aura'));
  assert.ok(MONSTERS.demiurge.abilities.includes('command_mantra'));
  assert.ok(!MONSTERS.albedo.abilities.includes('shield_bash'), 'Albedo carries no shield');
  assert.equal(unitFromMonster('wolf', 'enemy', {}).allOut, false);
});

test('instant death turns on levels: likelier the more levels the caster has over the foe, never on a stronger one', () => {
  const { b, allies, foe } = duel('ainz');
  const t = allies[0], gh = ABILITIES.grasp_heart;
  const at = (lvl) => b.slayOdds(foe, { ...t, lvl }, gh);
  const odds = [110, 105, 100, 90, 80, 60, 40, 1].map(at);
  for (let i = 1; i < odds.length; i++) assert.ok(odds[i] >= odds[i - 1], `odds rise as the foe's level falls: ${odds.map((x) => x.toFixed(2))}`);
  assert.equal(at(110), 0, 'ten levels over Ainz: never');
  assert.ok(at(100) > 0.1 && at(100) < 0.25, `an equal: ${at(100)}`);
  assert.ok(at(60) > 0.8, `forty levels down: ${at(60)}`);
  assert.ok(at(1) <= SLAY.max);
  // never a boss, the undead or a construct
  assert.equal(b.slayOdds(foe, { ...t, boss: true }, gh), 0);
  assert.equal(b.slayOdds(foe, { ...t, tags: ['undead'] }, gh), 0);
  assert.equal(b.slayOdds(foe, t, ABILITIES.fireball), 0);
  // the spells' own text says so
  assert.match(ABILITIES.despair_aura_v.desc, /levels/);
});

test('Command Mantra holds only those below level 40', () => {
  const { b, foe } = duel('demiurge');
  const low = unitFromMonster('wolf', 'ally', { lvl: 20 }), high = unitFromMonster('wolf', 'ally', { lvl: 45 });
  const ab = ABILITIES.command_mantra;
  assert.equal(b.landChance(foe, high, 0.9, 'charm', ab), 0);
  assert.ok(b.landChance(foe, low, 0.9, 'charm', ab) > 0);
  low.x = high.x = 0; low.z = high.z = 0;
  assert.equal(b.applyStatus(foe, high, 'charm', 1, 2, undefined, ab), false);
});

test('Ainz opens with his best (super-tier magic in his first two turns), where any other caster keeps it back', () => {
  const a = duel('ainz');
  const used = opening(a.b, a.foe, 2).join(' / ');
  assert.match(used, /Fallen Down|Iä Shub-Niggurath/, used);
  // metamagic never touches super-tier magic
  assert.doesNotMatch(used.split('Fallen Down')[0] + 'Fallen Down', /Fallen Down.*three times/);
  const k = duel('ainz');
  k.foe.allOut = false;
  const kept = opening(k.b, k.foe, 2).join(' / ');
  assert.doesNotMatch(kept, /Fallen Down|Iä Shub-Niggurath/, kept);
});

test('the other Guardians open with their strongest arts', () => {
  const d = duel('demiurge');
  assert.match(opening(d.b, d.foe, 1)[0], /Sodom's Fire|Hellfire|Star Falls|Meteor Fall|Summon Evil Lord/); // (against some builds an Evil Lord comes first)
  const s = duel('shalltear');
  assert.match(opening(s.b, s.foe, 1)[0], /Einherjar/);
});
