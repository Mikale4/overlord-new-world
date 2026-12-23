// Sizing up a fight (rpg/threat.js) and being noticed (sim/senses.js). The danger rating is checked the only way
// that means anything: against real battles, fought out on auto by the combat engine, from a fixed set of
// random matchups. The bands in DANGER were measured on 600 such fights; this re-checks a smaller sample so a
// change to combat that breaks the ratings shows up here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { newCharacter, addClassLevel, gainXP } from '../js/rpg/character.js';
import { startingKit } from '../js/data/kits.js';
import { MONSTERS } from '../js/data/monsters.js';
import { RNG } from '../js/core/math.js';
import * as TH from '../js/rpg/threat.js';
import { senseRate } from '../js/sim/senses.js';

const flat = () => ({ w: 13, h: 11, ox: 0, oz: 0, height: new Int16Array(143).fill(20), blocked: new Uint8Array(143), water: new Uint8Array(143), blockH: new Float32Array(143) });
const KEY = { fighter: 'str', warrior: 'str', ranger: 'dex', thief: 'dex', cleric: 'wis', mage: 'int', monk: 'dex', druid: 'wis' };
let heroes = 0; // (each with rolls of their own, but the same ones every time this is run: rpg/character.js rollSeed)
const hero = (cls, lvl, race = 'human') => {
  const c = newCharacter({ name: cls, race, cls, equip: startingKit(race, cls).equip, attrs: { str: 13, dex: 13, con: 13, int: 13, wis: 13, cha: 10, [KEY[cls]]: 16 }, rollSeed: 7919 * ++heroes });
  for (let i = 1; i < lvl; i++) { gainXP(c, 1e6); addClassLevel(c, cls); }
  c.pendingLevels = 0; c.hp = 9999; c.mp = 9999; c.sp = 9999;
  return c;
};

test('danger ratings match how real fights go', () => {
  const r = new RNG(9001);
  const POOL = Object.entries(MONSTERS).filter(([, m]) => !m.unique && !m.tags.includes('boss') && m.lvl <= 40).map(([id]) => id);
  const groups = { high: [], mid: [], low: [] };
  for (let k = 0; k < 52; k++) {
    const L = r.pick([1, 2, 3, 4, 6, 8, 11, 15]);
    const chars = Array.from({ length: r.int(1, 4) }, () => hero(r.pick(Object.keys(KEY)), L));
    const ml = Math.max(1, Math.round(L * r.float(0.6, 1.8))), mid = r.pick(POOL);
    const foes = Array.from({ length: r.int(1, 5) }, () => (r.chance(0.7) ? mid : r.pick(POOL)));
    const mkA = () => chars.map((c) => { const u = unitFromChar(c, 'ally', { controlled: false }); u.hp = u.maxHp; u.mp = u.maxMp; u.sp = u.maxSp; return u; });
    const mkE = () => foes.map((id) => unitFromMonster(id, 'enemy', { lvl: ml }));
    const inv = [{ id: 'potion_minor', n: 2 }];
    const d = TH.assess(mkA(), mkE(), inv).danger.id;
    let won = 0;
    for (let s = 0; s < 4; s++) {
      const b = new Battle({ grid: flat(), seed: 700 + k * 13 + s, allies: mkA(), enemies: mkE(), inv: inv.map((x) => ({ ...x })) });
      let g = 0;
      while (b.state === 'active' && g++ < 400) { const u = b.next(); if (!u) break; b.runAI(u); b.events.length = 0; }
      if (b.state === 'victory') won++;
    }
    groups[d === 'trivial' || d === 'easy' ? 'high' : d === 'fair' || d === 'hard' ? 'mid' : 'low'].push(won / 4);
  }
  const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  const H = mean(groups.high), M = mean(groups.mid), Lo = mean(groups.low);
  assert.ok(groups.high.length >= 5 && groups.low.length >= 5, `enough of each: ${groups.high.length}/${groups.mid.length}/${groups.low.length}`);
  assert.ok(H >= 0.85, `Trivial and Easy fights are won (${H.toFixed(2)})`);
  assert.ok(Lo <= 0.35, `Deadly and Hopeless fights are lost (${Lo.toFixed(2)})`);
  if (groups.mid.length >= 3) assert.ok(H >= M && M >= Lo, `the middle sits between: ${H.toFixed(2)} ${M.toFixed(2)} ${Lo.toFixed(2)}`);
});

test('a foe nothing of yours can hurt is Hopeless, and the reading takes nothing from you', () => {
  const c = hero('fighter', 5);
  const a = [unitFromChar(c, 'ally')], hp = a[0].hp;
  const inv = [{ id: 'potion_minor', n: 3 }];
  const r = TH.assess(a, [unitFromMonster('shalltear', 'enemy')], inv);
  assert.equal(r.danger.id, 'hopeless');
  assert.ok(r.cantHurt, 'nullification: a level 5 sword cannot pierce her');
  assert.equal(a[0].hp, hp, 'sizing up does not hurt you');
  assert.equal(inv[0].n, 3, 'or drink your potions');
  const easy = TH.assess([unitFromChar(hero('fighter', 6), 'ally')], [unitFromMonster('goblin', 'enemy', { lvl: 1 })]);
  assert.ok(['trivial', 'easy'].includes(easy.danger.id), easy.danger.id);
  // hurt, the same fight is more dangerous
  const fresh = unitFromChar(hero('fighter', 3), 'ally'), hurt = unitFromChar(hero('fighter', 3), 'ally');
  hurt.hp = Math.round(hurt.maxHp * 0.2);
  const wolves = () => [0, 1, 2].map(() => unitFromMonster('wolf', 'enemy', { lvl: 3 }));
  assert.ok(TH.assess([hurt], wolves()).edge < TH.assess([fresh], wolves()).edge, 'your wounds count');
});

test('levels: racial and job levels where they exist, and some beings hide theirs', () => {
  const human = unitFromMonster('guard', 'enemy', { lvl: 9 });
  human.npcRec = { id: 'g1', race: 'human' };
  assert.equal(TH.levelText(human, true), 'level 9, all job levels');
  const wolf = unitFromMonster('wolf', 'enemy', { lvl: 4 });
  assert.equal(TH.levelText(wolf), 'Lv 4');
  assert.equal(TH.groupLevelText([wolf, unitFromMonster('dire_wolf', 'enemy', { lvl: 6 })]), 'Lv 4–6');
  const ainz = unitFromMonster('ainz', 'enemy', { lvl: 100 });
  assert.equal(TH.levelText(ainz), 'Lv ??');
  // a character's own split, from their classes
  const c = hero('fighter', 4);
  const u = unitFromChar(c, 'ally');
  const L = TH.levelOf(u);
  assert.equal(L.lvl, 4); assert.equal(L.racial + L.job, 4);
});

test('being noticed: in front and running is fast, behind and walking is slow, a wall or stillness hides you', () => {
  const base = { d: 6, range: 13, sees: true, night: false, darkSight: false, lit: false, rain: false, keenEars: false };
  const front = { ...base, fwd: 1 }, behind = { ...base, fwd: -1 };
  const run = senseRate({ ...front, move: 6 }), walkBehind = senseRate({ ...behind, move: 2.4 });
  assert.ok(run > walkBehind * 6, `running in front (${run.toFixed(2)}) vs walking behind (${walkBehind.toFixed(2)})`);
  assert.ok(senseRate({ ...front, move: 6, d: 2 }) > run, 'nearer is faster');
  assert.equal(senseRate({ ...front, move: 0, sees: false }), 0, 'standing still behind a wall: nothing to notice');
  assert.equal(senseRate({ ...front, move: 6, d: 14 }), 0, 'beyond their senses');
  assert.ok(senseRate({ ...behind, move: 6 }) > walkBehind * 3, 'running is heard whichever way they face');
  const dark = { ...front, move: 2.4, night: true };
  assert.ok(senseRate(dark) < senseRate({ ...front, move: 2.4 }), 'the dark hides you');
  assert.ok(senseRate({ ...dark, lit: true }) > senseRate(dark), 'unless you carry a light');
  assert.equal(senseRate({ ...dark, darkSight: true }), senseRate({ ...front, move: 2.4 }), 'the undead and beasts see in the dark');
  assert.ok(senseRate({ ...behind, move: 6, rain: true }) < senseRate({ ...behind, move: 6 }), 'rain covers footsteps');
  assert.ok(senseRate({ ...behind, move: 2.4, keenEars: true }) > walkBehind, 'beasts hear better');
});
