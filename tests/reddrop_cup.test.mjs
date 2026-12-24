// Red Drop and Azuth Aindra's Powered Suit, Tsaindorcus Vaision and Riku Aganeia, Rigrit, and the tournaments drawing
// everyone on the ladder (and the story's fighters on no team), who grow stronger for every match they lose there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { hull, upkeep, canBoard } from '../js/rpg/frames.js';
import { SUITS, frames } from '../js/data/greyrat.js';
import { MONSTERS } from '../js/data/monsters.js';
import { ABILITIES } from '../js/data/abilities.js';
import * as CH from '../js/rpg/character.js';
import * as PG from '../js/game/pghouse.js';
import * as ARN from '../js/rpg/arena.js';
import { OVERHAUL } from './when.mjs';

const flatGrid = (w = 13, h = 11) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const world = (o = {}) => ({ t: 0, flags: {}, npcs: {}, companions: {}, arenas: {}, ...o });
const azuth = () => PG.cupFighter({ key: 'own:azuth', g: 0 }).char;

test('Red Drop is no team (the story shows only two of it): Azuth and Luisenberg fight alone in the tournament', () => {
  assert.equal(PG.HOUSE_VER, 12, 'the ladder is sent the list without it');
  assert.equal(PG.houseTeam('red_drop', world()), null);
  assert.ok(!PG.houseRows().some((r) => r.id === 'red_drop'));
  assert.ok(!PG.CURATED.some((T) => T.members.some((m) => m.own === 'azuth' || m.own === 'luisenberg')), 'on no curated team');
  const pool = PG.cupPool(world()), az = pool.find((p) => p.key === 'own:azuth'), lu = pool.find((p) => p.key === 'own:luisenberg');
  assert.ok(az && lu, 'both in the draw');
  assert.equal(az.lvl, 30); assert.equal(lu.lvl, 32);
  assert.ok(!pool.some((p) => /red.?drop/i.test(p.key)), 'no made-up members of it');
  const a = azuth();
  assert.equal(a.name, 'Azuth Aindra');
  assert.equal(a.suit, 'powered_suit');
  // (the books: Fighter, Sniper)
  if (OVERHAUL) assert.ok(a.classes.jb_ranger && a.classes.ja_gunner, JSON.stringify(a.classes)); else { assert.equal(a.classes.fighter, 15); assert.equal(a.classes.ranger, 15); }
  assert.equal(PG.cupFighter({ key: 'own:luisenberg', g: 0 }).char.name, 'Luisenberg Alberion');
});

test('the Powered Suit: no mana to board or to keep up or to fire, a little weaker than MK I', () => {
  const S = SUITS.powered_suit, mk1 = frames.one;
  assert.ok(S.mult < mk1[1] && S.hits < mk1[3], 'weaker than Rudeus\'s first armour in hull and burst');
  assert.equal(S.drain, 0); assert.ok(S.noMp);
  const u = unitFromChar(azuth(), 'ally'), foe = unitFromMonster('wolf', 'enemy');
  const b = new Battle({ grid: flatGrid(), seed: 3, allies: [u], enemies: [foe], inv: [] });
  const f = hull(b, u);
  assert.ok(f, 'parked beside him at the start of the fight');
  assert.ok(Math.abs(f.maxHp - u.maxHp * S.mult) <= 1, 'its hull from his hit points (no Magic Armor ranks)');
  u.mp = 0;
  assert.ok(canBoard(u, f), 'boards with no mana at all');
  assert.ok(b.move(u, f.x, f.z)); assert.ok(u.insideFrame);
  assert.ok(u.flying, 'it flies');
  upkeep(b, u); assert.equal(u.mp, 0, 'and costs none to keep up');
  assert.equal(b.canUse(u, 'frame_gun'), null, 'the machine gun fires with none');
  b.damage(u, 30, 'blunt', foe);
  assert.equal(u.hp, u.maxHp, 'the suit takes the blow');
  b.damage(u, f.hp + 5, 'blunt', foe);
  assert.ok(!u.insideFrame && !u.flying, 'broken, it throws him clear, on his feet');
});

test('Tsaindorcus Vaision calls up Riku Aganeia once: it stays the battle, and falls when he does', () => {
  const T = MONSTERS.tsaindorcus, R = MONSTERS.riku_aganeia, ab = ABILITIES.summon_riku;
  assert.ok(T.flying && T.unique && T.abilities.includes('summon_riku') && T.abilities.includes('wild_magic'));
  assert.equal(ab.uses, 1); assert.ok(ab.summon.turns >= 80 && ab.summon.turns < 90, 'a whole battle (the bell is at 80), but bound to him');
  assert.ok(R.tags.includes('construct') && R.immune.includes('fear') && R.immune.includes('charm'));
  const d = unitFromMonster('tsaindorcus', 'enemy'), foe = unitFromChar(azuth(), 'ally');
  const b = new Battle({ grid: flatGrid(), seed: 5, allies: [foe], enemies: [d], inv: [] });
  const plain = d.lvl;
  for (let k = 0; k < 6 && !b.units.some((u) => u.mid === 'riku_aganeia'); k++) { const u = b.next(); if (u === d) b.runAI(u); else if (u) b.endTurn?.(u) ?? b.runAI(u); }
  const riku = b.units.find((u) => u.mid === 'riku_aganeia');
  assert.ok(riku, 'he calls it up');
  assert.equal(riku.lvl, Math.round(plain * ab.summon.of), 'at a share of his own level');
  d.acted = false;
  assert.equal(b.canUse(d, 'summon_riku'), 'Already used', 'once a battle');
  b.damage(d, d.hp + 9999, 'true', foe);
  assert.ok(!d.alive, 'the dragon falls');
  assert.ok(!riku.alive, 'and with no one to move it, so does the armour');
  assert.ok(b.log.some((t) => t.includes('Riku Aganeia falls still')));
});

test('Rigrit and Evileye fight alone in the tournaments; Tsaindorcus too', () => {
  const pool = PG.cupPool(world()), keys = new Set(pool.map((p) => p.key));
  for (const k of ['npc:evileye', 'own:rigrit', 'mon:tsaindorcus']) assert.ok(keys.has(k), k);
  const r = PG.cupFighter({ key: 'own:rigrit', g: 0 }).char;
  assert.ok(OVERHAUL ? r.classes.ja_necromancer : r.classes.necromancer === 15 && r.classes.archmage === 5, 'the Dead Spirit Sorcerer');
  assert.ok(!PG.CURATED.some((T) => T.members.some((m) => m.npc === 'evileye' || m.own === 'rigrit' || m.mon === 'tsaindorcus')), 'on no team');
});

test('the tournament pool: every curated member, every made-up team\'s fighter, and the solos, as your world has them', () => {
  const S = world(), keys = new Set(PG.cupPool(S).map((p) => p.key));
  // every curated member (one each: Zero is on two teams, Shalltear's three Brides are one in the draw)
  for (const T of PG.CURATED) for (const m of T.members) {
    if (T.since) continue; // (Enri's goblins: not before the horn)
    const k = m.own ? 'own:' + m.own : m.gen ? null : m.mon ? 'mon:' + m.mon : m.guest ? 'guest:' + m.guest : m.recruit ? 'rec:' + m.recruit : 'npc:' + m.npc;
    if (k) assert.ok(keys.has(k), `${T.id}: ${k}`);
  }
  assert.equal([...keys].filter((k) => /^gen:g\d+:/.test(k)).length, PG.GEN_COUNT * PG.TEAM_SIZE, 'the made-up teams, all of them');
  assert.ok(![...keys].some((k) => k.startsWith('npc:carne_goblin')), 'no goblin troop before the horn');
  // with you, dead, joined: not in it
  const S2 = world({ companions: { brain: {} }, flags: { 'clementine.joined': 1, 'gazef.dead': 1, 'carne.goblins': 1 } });
  const k2 = new Set(PG.cupPool(S2).map((p) => p.key));
  assert.ok(!k2.has('rec:brain') && !k2.has('mon:clementine') && !k2.has('mon:gazef'));
  assert.ok(![...k2].some((k) => k.startsWith('gen:kings_blades')), 'Gazef dead: his made-up knights are no more');
  assert.ok(k2.has('npc:carne_goblin_0'), 'the troop once the horn is blown');
  // the workers who never come out of the Tomb
  assert.ok(!new Set(PG.cupPool(world({ arcsDone: { workers_raid: 99 } })).map((p) => p.key)).has('mon:gringham'));
});

test('the field: those near the fight\'s level and in the arena\'s band, the same all day, gladiators in the gaps', () => {
  const S = world({ t: 3 * 24 * 3600 * 1000 });
  for (const id of Object.keys(ARN.ARENAS)) {
    const f = ARN.cupField(S, id, 30, 15), [lo, hi] = ARN.bandOf(S, ARN.ARENAS[id]), lvl = ARN.levelIn(ARN.ARENAS[id], 30, S);
    assert.equal(f.length, 15);
    assert.deepEqual(f, ARN.cupField(S, id, 30, 15), 'drawn the same way all day');
    for (const x of f.filter((y) => y.kind === 'house')) assert.ok(x.lvl >= Math.max(1, lo - 2) && x.lvl <= hi + 2 && Math.abs(x.lvl - lvl) <= ARN.CUP_NEAR, `${id} ${x.name} ${x.lvl}`);
    assert.ok(f.some((x) => x.kind === 'house'), `${id}: some of the ladder's people`);
    assert.equal(new Set(f.map((x) => x.id)).size, 15, 'nobody twice');
  }
  // at level 1 there are few of them: the arena's own gladiators fill the draw
  const low = ARN.cupField(world(), 'erantel', 1, 15);
  assert.ok(low.some((x) => x.kind === 'char') && low.filter((x) => x.kind === 'house').every((x) => x.lvl <= 1 + ARN.CUP_NEAR));
});

test('beaten in a tournament, they come back stronger, by the ladder\'s steps', () => {
  const S = world({ t: 3 * 24 * 3600 * 1000 });
  const before = PG.cupPool(S).find((p) => p.key === 'own:azuth');
  for (let k = 0; k < 3; k++) ARN.cupBeat(S, PG.cupSlot(before));
  assert.equal(S.cupBeaten['own:azuth'], 3);
  const after = PG.cupPool(S).find((p) => p.key === 'own:azuth');
  assert.equal(after.lvl, before.lvl + PG.growLevels(3));
  const c0 = PG.cupFighter({ key: 'own:azuth', g: 0 }).char, c3 = PG.cupFighter(PG.cupSlot(after)).char;
  assert.equal(CH.totalLevel(c3), CH.totalLevel(c0) + 2, 'two levels in three defeats');
  assert.notDeepEqual(c3.equip, c0.equip, 'and better gear');
  // a round fought out from the stands counts every loser of the ladder's
  ARN.cupWatch(S, 'capital', 30);
  const c = ARN.cupState(S, 'capital'), houses = c.slots.filter((x) => x.kind === 'house').length;
  const was = Object.values(S.cupBeaten).reduce((a, b) => a + b, 0);
  ARN.cupWatchRound(S, 'capital');
  const lost = c.slots.filter((x, i) => x.kind === 'house' && !c.alive.includes(i)).length;
  assert.ok(houses > 0);
  assert.equal(Object.values(S.cupBeaten).reduce((a, b) => a + b, 0) - was, lost);
});

test('the gauntlet stays the arena\'s own: its beasts and gladiators, none of the ladder\'s people', () => {
  const S = world();
  for (const id of Object.keys(ARN.ARENAS)) for (let w = 1; w <= ARN.GAUNTLET_WAVES; w++) {
    const W = ARN.gauntletWave(S, id, 40, 1, w);
    for (const f of W.foes) {
      assert.notEqual(f.kind, 'house', `${id} wave ${w}`);
      if (f.kind === 'beast') assert.ok(ARN.ARENAS[id].beasts.some(([mid]) => mid === f.mid), `${id}: ${f.mid} is its own`);
      else assert.ok(f.id.startsWith(`glad_${id}_`), `${id}: ${f.id} is its own gladiator`);
    }
  }
});
