// Racial branches: racial classes gated by job levels (like Skeleton Warrior and Skeleton Mage), so what your
// body becomes depends on what you trained it for.
import './old_classes.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES } from '../js/data/classes.js';
import { ABILITIES } from '../js/data/abilities.js';
import { FAMILY } from '../js/data/raceclass.js';
import { CALLING_OF_FAMILY } from '../js/data/callings.js';
import * as CH from '../js/rpg/character.js';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { RACIAL_SKILLS, RACIAL_POOLS } from '../js/data/roll_racial.js';

const grid = (w = 11, h = 9) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const branches = Object.entries(CLASSES).filter(([, c]) => c.racial && c.req?.some((r) => r.family || (r.cls && !CLASSES[r.cls].racial)));
// the race a racial class belongs to, following its chain down to the first class
const raceOf = (k) => { const c = CLASSES[k]; const r = c.req.find((x) => x.race); return r ? r.race[0] : raceOf(c.req.find((x) => x.cls && CLASSES[x.cls].racial).cls); };
const baseJob = (fam) => Object.keys(FAMILY).find((k) => FAMILY[k] === fam && CLASSES[k].tier === 'base');
// a character who has just qualified for branch k (fixed: one who learns the class's own skills, not a roll among three)
function qualified(k, fixed = false) {
  const C = CLASSES[k], race = raceOf(k), fam = [].concat(C.req.find((r) => r.family)?.family || [FAMILY[C.req.find((r) => r.cls && !CLASSES[r.cls].racial).cls]])[0];
  const job = C.req.find((r) => r.cls && !CLASSES[r.cls].racial)?.cls || baseJob(fam);
  const c = CH.newCharacter({ name: k, race, cls: job, attrs: { str: 14, dex: 14, con: 12, int: 14, wis: 14, cha: 12 }, fixedKit: fixed });
  for (const r of C.req) {
    if (r.cls) c.classes[r.cls] = Math.max(c.classes[r.cls] || 0, r.lvl);
    if (r.family) c.classes[job] = Math.max(c.classes[job] || 0, r.lvl);
  }
  return c;
}

test('every racial line branches by job, and the branches cover different callings', () => {
  const lines = {};
  for (const [k] of branches) (lines[raceOf(k)] ||= []).push(k);
  for (const race of ['goblin', 'orc', 'lizardman', 'vampire', 'skeleton', 'zombie', 'demon', 'angel', 'insectoid', 'doppelganger', 'automaton', 'werewolf', 'dragonoid', 'slime', 'dullahan', 'brain_eater', 'ogre', 'minotaur', 'troll', 'beastman', 'bafolk', 'birdman', 'naga', 'frost_giant', 'quagoa', 'zern', 'frost_dragon', 'death_knight', 'ghost', 'succubus']) {
    const ks = lines[race] || [];
    assert.ok(ks.length >= 2, `${race} has job-gated branches (${ks})`);
    const callings = new Set(ks.flatMap((k) => CLASSES[k].req.flatMap((r) => r.family ? [].concat(r.family) : r.cls && !CLASSES[r.cls].racial ? [FAMILY[r.cls]] : []).map((f) => CALLING_OF_FAMILY[f])));
    assert.ok(callings.size >= 2, `${race} branches for at least two callings`);
  }
});

test('a branch needs its job levels, and the right kind', () => {
  const c = CH.newCharacter({ name: 'v', race: 'vampire', cls: 'fighter' });
  c.classes.vampire = 3;
  const st = (id) => CH.classStatus(c, id);
  assert.equal(st('blood_knight').ok, false);
  assert.match(st('blood_knight').reqs.find((r) => !r.ok).text, /3 levels in warrior jobs/);
  c.classes.mage = 3;
  assert.equal(st('blood_knight').ok, false, 'mage levels do not make a knight');
  assert.ok(st('blood_magus').ok, 'but they make a blood magus');
  c.classes.fighter = 2; c.classes.knight = 1;
  assert.ok(st('blood_knight').ok, 'any mix of warrior jobs counts');
  // the level-up list shows a vampire's branches, locked ones with what they need
  const ids = CH.levelChoices(c).map((s) => s.id);
  for (const k of ['blood_knight', 'blood_magus', 'night_stalker']) assert.ok(ids.includes(k), k);
  // and nobody else's
  const h = CH.newCharacter({ name: 'h', race: 'human', cls: 'fighter' });
  assert.ok(!CH.levelChoices(h).some((s) => CLASSES[s.id].racial));
});

test('every branch signature skill works in battle for someone who just qualified', () => {
  const bad = [];
  for (const [k, C] of branches) {
    if (['skeleton_warrior', 'skeleton_mage', 'overlord'].includes(k)) continue; // the old skeleton branches have their own tests
    const c = qualified(k, true);
    assert.ok(CH.classStatus(c, k).ok, `${k}: qualified`);
    CH.addClassLevel(c, k, true);
    const id = C.grants[1][0], a = ABILITIES[id];
    assert.ok(CH.knownAbilities(c).includes(id), `${k} teaches ${id}`);
    c.equip.main = a.requires?.weapon?.includes('bow') ? 'shortbow' : a.requires?.edged ? 'dagger_iron' : 'longsword_iron';
    const u = unitFromChar(c, 'ally'), f = unitFromChar(CH.newCharacter({ name: 'f', race: 'human', cls: 'fighter' }), 'ally'), g = unitFromMonster('ogre', 'enemy', { lvl: 6 });
    u.mp = u.sp = 99;
    const b = new Battle({ grid: grid(), seed: 9, allies: [u, f], enemies: [g], inv: [] });
    u.x = 4; u.z = 4; u.fx = 1; u.fz = 0; f.x = 3; f.z = 5; g.x = a.kind === 'ranged' ? 7 : 5; g.z = 4; // bows cannot shoot point-blank g.fx = -1; g.fz = 0; f.hp = Math.round(f.maxHp / 2); u.hp = Math.round(u.maxHp / 2);
    const tgt = a.target === 'self' ? u : a.target === 'ally' ? f : g;
    const snap = () => JSON.stringify([u.hp, f.hp, g.hp, u.statuses.map((s) => s.id), f.statuses.map((s) => s.id), g.statuses.map((s) => s.id), g.x, g.z]);
    const s0 = snap();
    b.cur = u;
    const why = b.canUse(u, id);
    let ok = false;
    for (let i = 0; i < 6 && !ok; i++) { b.cur = u; u.acted = u.moved = false; u.cds = {}; b.act(u, id, tgt.x, tgt.z); ok = snap() !== s0; }
    if (why || !ok) bad.push(`${k}: ${id} ${why || 'did nothing'}`);
  }
  assert.deepEqual(bad, []);
});

test('caster branches add half caster levels to their tradition, and teach spells you can cast at that level', () => {
  const c = qualified('blood_magus');
  const before = CH.casterLevels(c).arcane;
  CH.addClassLevel(c, 'blood_magus', true); CH.addClassLevel(c, 'blood_magus', true);
  assert.equal(CH.casterLevels(c).arcane, before + 1);
  const p = qualified('bone_priest', true);
  for (let i = 0; i < 4; i++) CH.addClassLevel(p, 'bone_priest', true);
  assert.ok(CH.knownAbilities(p).includes('desecrate'), 'Skeleton Priest 4 with Cleric 2 reaches the 2nd tier');
  // what Desecrate's slot may roll instead waits for the same tier
  for (const x of RACIAL_POOLS.desecrate) assert.equal(ABILITIES[x].tier, 2, `${x} is of Desecrate's tier`);
  const q = qualified('bone_priest');
  for (let i = 0; i < 4; i++) CH.addClassLevel(q, 'bone_priest', true);
  assert.ok(CH.knownAbilities(q).includes(CH.slotPick(q, 'bone_priest', 'desecrate')), 'the roll is known at the 2nd tier');
});

test('every skill a racial class may roll instead of its own works in battle for its people', () => {
  const bad = [];
  const classOf = (id) => Object.keys(RACIAL_POOLS).find((k) => RACIAL_POOLS[k].includes(id));
  for (const [id, a] of Object.entries(RACIAL_SKILLS)) {
    const slot = classOf(id);
    assert.ok(slot, `${id} is in no racial pool`);
    if (a.kind === 'passive') { assert.ok(Object.keys(a.mods || {}).length, `${id}: a passive that does nothing`); continue; }
    const cls = slot.includes(':') ? slot.split(':')[0] : Object.keys(CLASSES).find((k) => CLASSES[k].racial && Object.values(CLASSES[k].grants || {}).flat().includes(slot));
    const race = CH.racialRoot(cls), job = ['fighter', 'mage', 'cleric', 'thief', 'ranger', 'monk', 'druid'].find((j) => CH.classAllowed(race, j)) || 'fighter';
    const c = CH.newCharacter({ name: id, race, cls: job, attrs: { str: 14, dex: 14, con: 12, int: 14, wis: 14, cha: 12 }, fixedKit: true });
    c.classes.mage = 9; c.classes.cleric = 9; // casting enough for any tier
    c.learned = [id];
    assert.ok(CH.knownAbilities(c).includes(id), `${id}: ${race} knows it`);
    c.equip.main = a.requires?.weapon?.includes('bow') ? 'shortbow' : a.requires?.edged ? 'dagger_iron' : 'longsword_iron';
    const u = unitFromChar(c, 'ally'), f = unitFromChar(CH.newCharacter({ name: 'f', race, cls: job }), 'ally'), g = unitFromMonster('ogre', 'enemy', { lvl: 6 });
    u.mp = u.sp = 99;
    const b = new Battle({ grid: grid(), seed: 9, allies: [u, f], enemies: [g], inv: [] });
    u.x = 4; u.z = 4; u.fx = 1; u.fz = 0; f.x = 3; f.z = 5; g.x = a.kind === 'ranged' ? 7 : a.charge ? 6 : 5; g.z = 4; g.fx = -1; g.fz = 0; // bows and charges need room
    f.hp = Math.round(f.maxHp / 2); u.hp = Math.round(u.maxHp / 2);
    const tgt = a.target === 'self' ? u : a.target === 'ally' ? f : a.summon ? { x: 4, z: 3 } : g; // a summon needs a free cell
    const snap = () => JSON.stringify([u.hp, f.hp, g.hp, u.statuses.map((s) => s.id), f.statuses.map((s) => s.id), g.statuses.map((s) => s.id), g.x, g.z, b.units.length, u.ward || 0, f.ward || 0]);
    const s0 = snap();
    b.cur = u;
    const why = b.canUse(u, id);
    let ok = false;
    for (let i = 0; i < 6 && !ok; i++) { b.cur = u; u.acted = u.moved = false; u.cds = {}; b.act(u, id, tgt.x, tgt.z); ok = snap() !== s0; }
    if (why || !ok) bad.push(`${cls} (${race}): ${id} ${why || 'did nothing'}`);
  }
  assert.deepEqual(bad, []);
});

test('the Arch Devil finally has a power of its own', () => {
  assert.deepEqual(CLASSES.arch_devil.grants[1], ['brimstone_rain']);
  assert.equal(ABILITIES.brimstone_rain.dtype, 'fire');
});
