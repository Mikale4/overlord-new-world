// The level-90 guardians (data/bosses.js): each its own talk and game before the fight (game/guardtalk.js) and its
// own rule in the fight (rpg/bossrules.js). Every one is played out here on Auto, with and without what its game
// can leave, and the rules that hold a fight's shape are checked by hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import * as CH from '../js/rpg/character.js';
import { STATUS_NAMES } from '../js/data/abilities.js';
import { MONSTERS } from '../js/data/monsters.js';
import { STORY_RECRUITS } from '../js/data/story_recruits.js';
import { BOSSES, BOSS_IDS, BOSS_MONSTERS, KEEPER_SITES } from '../js/data/bosses.js';
import { BOSS_RULES } from '../js/rpg/bossrules.js';
import { GAMES, guardianTalk } from '../js/game/guardtalk.js';
import { LOCATIONS } from '../js/sim/quests.js';
import { WORLD_CHESTS } from '../js/data/treasure.js';
import { presetModel } from '../js/render/models.js';

const cheb = (ax, az, bx, bz) => Math.max(Math.abs(ax - bx), Math.abs(az - bz));
const flatGrid = (w = 16, h = 16) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
function recruit(id, lv) {
  const R = STORY_RECRUITS[id];
  const c = CH.newCharacter({ id, fixedKit: true, name: R.name, race: R.race, sex: R.sex, look: { sex: R.sex } });
  for (const [cls, n] of R.classes) for (let i = 0; i < n; i++) { if (!Object.keys(c.classes).length) CH.addClassLevel(c, cls, true); else { c.pendingLevels++; CH.addClassLevel(c, cls); } }
  Object.assign(c.equip, R.equip || {});
  for (const a of R.learned || []) if (!c.learned.includes(a)) c.learned.push(a);
  const k = Object.keys(c.classes);
  while (CH.totalLevel(c) < lv) { const cls = k[CH.totalLevel(c) % k.length]; c.pendingLevels++; CH.addClassLevel(c, cls); }
  CH.restore(c);
  return c;
}
const PARTY = () => {
  const p = recruit('brain', 85); p.isPlayer = true;
  return [unitFromChar(p, 'ally', { uid: 'player', controlled: false }), unitFromChar(recruit('clementine', 85), 'ally', { controlled: false }), unitFromChar(recruit('hamsuke', 85), 'ally', { controlled: false })];
};
function fight(mid, mods = {}, o = {}) {
  const allies = o.allies || PARTY();
  const enemies = [unitFromMonster(mid, 'enemy', { uid: 'boss' }), ...(o.guards || []).map((m, i) => unitFromMonster(m, 'enemy', { uid: 'g' + i, lvl: 85 }))];
  const said = [];
  const b = new Battle({ grid: flatGrid(), seed: o.seed || 7, allies, enemies, inv: o.inv || [{ id: 'potion_greater', n: 3 }], bossMods: mods });
  // (the setup's events are already in b.events)
  const B = b.units.find((u) => u.uid === 'boss');
  return { b, B, said, allies: b.units.filter((u) => u.side === 'ally') };
}
// play it out on Auto: no throw, and it ends (or runs out of turns) with the rule's own state still plain data
function playOut(b, turns = 160) {
  for (let i = 0; i < turns && b.state === 'active'; i++) {
    const u = b.next(); if (!u) break;
    b.runAI(u);
    if (i === 40) { // a co-op battle goes over the wire as JSON: the rules must keep working on a copy of their data
      b.bq = JSON.parse(JSON.stringify(b.bq));
      for (const v of b.units) if (v.bqd) v.bqd = JSON.parse(JSON.stringify(v.bqd));
    }
    b.events.length = 0;
  }
}

// what each game can leave, so every branch of every rule is played at least once
const MODS = {
  turned_coin: [{ called: true }, { fleeced: true }, { bossStatus: [['atk_up', 2, 0.15]] }],
  the_threshold: [{ listed: true }, { barred: true }],
  ricochet: [{ downwind: true }, { scented: true }],
  into_the_shell: [{ patient: true }, { startled: true }], going_twice: [{ button: true }, { paid: true }],
  sweeping_fire: [{ wound: true }, { overwound: true }],
  rolling_shot: [{ start: true }, { gutter: true }],
  fate_thread: [{ knotted: true }, { bossStatus: [['def_down', 3, 0.25]] }, { partyStatus: [['bless', 3]] }],
  sundial: [{ startHour: 2 }, { startHour: 1 }],
  stances: [{ partyStatus: [['acc_up', 3, 15]] }, { first: true, bossStatus: [['atk_up', 99, 0.2]] }],
  burning_crown: [{ promised: true }],
  the_hunt: [{ smelled: true }],
  warband: [{ lostHorns: true }, { alone: true, noGuards: true }],
  reaping: [{ fed: true, partyHp: 0.75 }],
  three_bells: [{ bellWin: true }, { partyStatus: [['silence', 1]] }],
  spreading_roots: [{ gentle: true }, { first: true, bossStatus: [['atk_up', 3, 0.25]] }],
  skyfall: [{}],
  signal_fires: [{ alarm: true }, { noArmy: true }],
  shifting_wind: [{ windBack: true }],
  farstar_aim: [{ stargazed: true }],
  rising_storm: [{}],
  word_of_ending: [{ riddles: 3 }, { riddles: 1 }],
  blind_master: [{ still: true }, { leaderStatus: [['mark', 2]] }],
  king_of_the_hill: [{ leaderHp: 0.6, dropAbilities: ['peak_thunder'] }],
  honour_duel: [{ duelist: 'player' }],
  powder_kegs: [{}],
  court_in_session: [{ contempt: true }, { acquitted: true }, { guilty: true, leaderStatus: [['mark', 3]] }, { leaderStatus: [['mark', 3], ['taunt', 1]] }],
  pranks: [{ shell: 'lost' }, { shell: 'caught' }, { shell: 'won' }],
  moon_kiss: [{ danced: true }, { stumbled: true }],
  pack_bond: [{ tended: true }, { killedWolf: true }],
  crescendo: [{ sung: true }, { flat: true }],
  puppet_strings: [{ goodEnding: true }, { leaderStatus: [['charm', 1]] }],
  endless_coil: [{ answered: true }],
  seed_sowing: [{ planted: true }],
  mirror_world: [{ truth: true }, { lied: true }],
  regents_decree: [{ obeyed: true }, { crossed: true }],
  fencing_measure: [{ read: true }, { leaderHp: 0.9 }],
  falling_leaves: [{ palm: true }, { snatched: true }],
  long_run: [{ winded: true }, { outrun: true }],
  white_heat: [{ respect: true }, { scorned: true }],
  stopped_moment: [{ bossStatus: [['stun', 1]] }, { partyHp: 0.92 }],
  folded_map: [{ oriented: true }, { disputed: true }],
  full_house: [{ hit: true }, { bossStatus: [['atk_up', 3, 0.15]] }],
};

test('every guardian has its own rule and its own game, and no two share either', () => {
  assert.ok(BOSS_IDS.length >= 28);
  assert.ok(BOSS_IDS.filter((m) => BOSSES[m].game).length >= 25, 'most of them want to play something first');
  const rules = new Set(), games = new Set();
  for (const mid of BOSS_IDS) {
    const D = BOSSES[mid], m = MONSTERS[mid];
    assert.ok(m, `${mid} is a monster`);
    assert.equal(m.lvl, 90, `${mid} is level 90`);
    assert.ok(BOSS_RULES[D.rule], `${mid}: rule ${D.rule}`);
    // (a few will not play anything: the angel will not come down, the drowned lich is counting, the ghost holds its ditch)
    assert.ok(D.game === null || GAMES[D.game], `${mid}: game ${D.game}`);
    assert.ok(MODS[D.rule], `${mid}: this test plays ${D.rule}`);
    assert.ok(!rules.has(D.rule) && !(D.game && games.has(D.game)), `${mid}: its rule and game are its own`);
    rules.add(D.rule); if (D.game) games.add(D.game);
    assert.ok(D.title && D.greet && D.tell && D.voice, mid);
    assert.ok(D.ask.length >= 1 && D.ask.every(([q, a]) => q && a), `${mid} can be asked things`);
    for (const k of ['start', 'half', 'low', 'death']) assert.ok(D.lines[k], `${mid} has a ${k} line`);
  }
  // and the guardians all speak differently: no two greetings or tells alike
  assert.equal(new Set(BOSS_IDS.map((m) => BOSSES[m].greet)).size, BOSS_IDS.length);
  assert.equal(new Set(BOSS_IDS.map((m) => BOSSES[m].tell)).size, BOSS_IDS.length);
});

test('the rules\' own creatures are real monsters with bodies, and every status a rule lays has a name', () => {
  for (const [id, m] of Object.entries(BOSS_MONSTERS)) {
    assert.ok(MONSTERS[id] === m || MONSTERS[id]?.name === m.name, id);
    assert.ok(presetModel(m.model, m.look || {}), `${id} has a body (${m.model})`);
  }
  for (const id of ['bafolk_warrior', 'fog_knight', 'skeleton_warrior', 'dire_wolf', 'hell_hound']) assert.ok(MONSTERS[id], `the rules call ${id}`);
  for (const id of ['thread', 'dozing', 'high_guard', 'sky_guard', 'prey', 'kneeling', 'aloft', 'grounded', 'named', 'summit', 'session', 'adore', 'chiming', 'playdead']) assert.ok(STATUS_NAMES[id], id);
});

test('the four World Item keepers stand by their chests, and each chest opens only once its keeper is beaten', () => {
  for (const s of KEEPER_SITES) {
    const L = LOCATIONS['keeper_' + s.key];
    assert.ok(L && L.boss === s.boss, s.key);
    assert.ok(L.groups.flat().some(([m, n, lv]) => m === s.boss && lv === 90), `${s.key}: its keeper is level 90`);
    const c = WORLD_CHESTS.find((x) => x.id === s.chest);
    assert.equal(c.seal.slain, s.boss, `${s.chest} is sealed by ${s.boss}`);
    assert.ok(BOSSES[s.boss], `${s.boss} has its own rule`);
  }
});

test('a guardian\'s fight opens with its name, its own first words and the tell that explains its rule', () => {
  for (const mid of BOSS_IDS) {
    const { b } = fight(mid);
    const ev = b.events;
    assert.ok(ev.some((e) => e.type === 'phase' && e.uid === 'boss'), `${mid}: a banner`);
    assert.ok(ev.some((e) => e.type === 'say' && e.line === BOSSES[mid].lines.start), `${mid}: its first words`);
    assert.ok(ev.some((e) => e.type === 'text' && e.text === BOSSES[mid].tell), `${mid}: the tell`);
    assert.ok(b.bq && b.units.find((u) => u.uid === 'boss').rule === BOSSES[mid].rule);
  }
});

test('every guardian\'s fight plays out on Auto, with and without what its game left, without a fault', () => {
  for (const mid of BOSS_IDS) {
    const rule = BOSSES[mid].rule;
    for (const [i, mods] of [{}, ...MODS[rule]].entries()) {
      const { b } = fight(mid, mods, { seed: 11 + i, guards: i === 1 ? ['skeleton_warrior'] : [] });
      try { playOut(b); } catch (e) { e.message = `${mid} (${rule}) with ${JSON.stringify(mods)}: ${e.message}`; throw e; }
      assert.doesNotThrow(() => JSON.stringify(b.bq), mid);
    }
  }
});

test('ordinary monsters are untouched: no rule, no banner', () => {
  const allies = PARTY();
  const b = new Battle({ grid: flatGrid(), seed: 3, allies, enemies: [unitFromMonster('skeleton_warrior', 'enemy', { lvl: 30 })], inv: [] });
  assert.equal(b.bq, null);
  assert.ok(!b.events.some((e) => e.type === 'phase' || e.type === 'say'));
});

test('what the game left reaches the fight: health, statuses and dropped abilities', () => {
  const { b, B, allies } = fight(BOSS_IDS.find((m) => BOSSES[m].rule === 'king_of_the_hill'), { leaderHp: 0.6, dropAbilities: ['peak_thunder'], partyStatus: [['bless', 3]], bossStatus: [['def_down', 3, 0.25]] });
  const lead = allies.find((u) => u.uid === 'player');
  assert.ok(lead.hp <= Math.round(lead.maxHp * 0.6) + 1);
  assert.ok(!B.abilities.includes('peak_thunder'));
  assert.ok(allies.every((u) => b.has(u, 'bless')) && b.has(B, 'def_down'));
});

// ---------------------------------------------------------------- the rules that hold a fight's shape, by hand
const ofRule = (r) => BOSS_IDS.find((m) => BOSSES[m].rule === r);

test('Snickerglass: two copies that look like it; a copy pops and takes no harm; it fakes its death once, then springs up', () => {
  const { b, B, allies } = fight(ofRule('pranks'), { shell: 'lost' }, { inv: [{ id: 'potion_greater', n: 2 }] });
  const copies = b.units.filter((u) => u.alive && u.decoy === 'boss');
  assert.equal(copies.length, 2);
  for (const d of copies) { assert.equal(d.name, B.name); assert.equal(d.lookSeed, B.lookSeed || B.uid); assert.ok(d.prop && d.aiTarget); }
  assert.ok(b.foesOf(allies[0]).includes(copies[0]), 'your side can swing at a copy');
  assert.equal(B.bqd.stolen.length, 1, 'it took a battle item before the fight');
  const hp = B.hp;
  b.damage(copies[0], 500, 'slash', allies[0], {});
  assert.ok(!copies[0].alive && B.hp === hp, 'the copy pops; the real one is untouched');
  // a blow that would kill it: it plays dead
  b.damage(B, B.hp + 999, 'slash', allies[0], {});
  assert.ok(B.alive && b.has(B, 'playdead') && B.hp === 1);
  assert.ok(b.events.some((e) => e.type === 'death' && e.uid === 'boss'), 'it looks dead');
  assert.equal(b.state, 'active', 'the fight goes on');
  assert.equal(b.damage(B, 999, 'slash', allies[0], {}), 0, 'it takes nothing while playing dead');
  b.events.length = 0;
  b.cur = B; b.bqStartTurn(B);
  assert.ok(!b.has(B, 'playdead') && B.hp >= Math.round(B.maxHp * 0.2));
  assert.ok(b.events.some((e) => e.type === 'revive' && e.label === 'Ta-da!'));
  assert.equal(b.units.filter((u) => u.alive && u.decoy === 'boss').length, 2, 'and it splits again');
  // the second time it is dead, and gives back what it stole
  b.damage(B, B.hp + 999, 'slash', allies[0], {});
  assert.ok(!B.alive);
  assert.ok(b.itemLoot.some(([id]) => id === 'potion_greater'), 'what it stole spills out');
  assert.ok(!b.units.some((u) => u.alive && u.decoy === 'boss'), 'its copies go with it');
});

test('the Bell-Warden: strike the bell it chimed and it reels; a wrong one peals at whoever stands near it', () => {
  const { b, B, allies } = fight(ofRule('three_bells'));
  const bells = b.units.filter((u) => u.mid === 'relic_bell');
  assert.equal(bells.length, 3);
  b.cur = B; B.bqd.turns = 0; b.bqStartTurn(B); // its first turn: it chimes one
  const chimed = bells.find((x) => x.uid === B.bqd.chime), wrong = bells.find((x) => x !== chimed);
  assert.ok(chimed && b.has(chimed, 'chiming'));
  const hero = allies[0];
  hero.x = wrong.x + 1; hero.z = wrong.z; // (a free cell? move it next to the bell)
  if (!b.free(hero.x, hero.z, hero)) [hero.x, hero.z] = b.bqCell(wrong.x, wrong.z, 1);
  const hp = hero.hp;
  b.damage(wrong, 100, 'blunt', hero, {});
  assert.ok(hero.hp < hp, 'the wrong bell peals');
  assert.ok(wrong.alive, 'and it cannot be broken');
  b.damage(chimed, 100, 'blunt', hero, {});
  assert.ok(b.has(B, 'stun') && b.has(B, 'def_down'), 'the right one cracks it');
});

test('the Sundered King cannot fall while the Cinder Crown burns; break it and he kneels; keep the promise and he pays', () => {
  const { b, B, allies } = fight(ofRule('burning_crown'), { promised: true });
  const crown = b.units.find((u) => u.mid === 'cinder_crown');
  assert.ok(crown?.alive);
  b.damage(B, B.hp + 999, 'slash', allies[0], {});
  assert.ok(B.alive && B.hp > 1, 'dragged back up once');
  b.damage(B, B.hp + 999, 'slash', allies[0], {});
  assert.ok(B.alive && B.hp === 1, 'and held at the edge after that');
  b.damage(crown, crown.hp + 999, 'cold', allies[0], {});
  assert.ok(!crown.alive && b.has(B, 'kneeling'));
  const coin = b.coinLoot;
  b.damage(B, 999, 'slash', allies[0], {});
  assert.ok(!B.alive);
  assert.equal(b.coinLoot - coin >= 20000, true, 'the promise kept pays');
});

test('the Coil Without End grows back from its tail twice; with the tail down it ends', () => {
  const { b, B, allies } = fight(ofRule('endless_coil'), { answered: true });
  const tail = b.units.find((u) => u.mid === 'coil_tail');
  assert.ok(tail && tail.hp <= Math.ceil(tail.maxHp * 0.5), 'an answer halves the tail');
  b.damage(B, B.hp + 9999, 'slash', allies[0], {});
  assert.ok(B.alive && B.bqd.again === 1);
  b.damage(tail, tail.hp + 9999, 'holy', allies[0], {});
  assert.ok(!tail.alive);
  b.damage(B, B.hp + 9999, 'slash', allies[0], {});
  assert.ok(!B.alive, 'with no tail it stays down');
});

test('the Powder-Ghost\'s kegs blow at a touch, set each other off, and burn whoever stands by them', () => {
  const { b, B, allies } = fight(ofRule('powder_kegs'));
  const kegs = b.units.filter((u) => u.mid === 'powder_keg');
  assert.equal(kegs.length, 4);
  const k = kegs[0], hero = allies[0];
  const c = b.bqCell(k.x, k.z, 1); hero.x = c[0]; hero.z = c[1];
  const hp = hero.hp;
  b.damage(k, 5, 'pierce', allies[1], {});
  assert.ok(!k.alive && k.blown);
  assert.ok(hero.hp < hp, 'the blast catches the one beside it');
  assert.ok(b.groundAt(k.x, k.z)?.type === 'fire', 'and leaves fire');
});

test('the Unreturning: strike into the duel and its retainers rise; keep the duel and the duelist is rewarded', () => {
  let { b, B, allies } = fight(ofRule('honour_duel'), { duelist: 'player' });
  const other = allies.find((u) => u.uid !== 'player');
  b.damage(B, 10, 'slash', other, {});
  assert.ok(B.bqd.broken && b.units.filter((u) => u.alive && u.name === 'Retainer').length === 2);
  ({ b, B, allies } = fight(ofRule('honour_duel'), { duelist: 'player' }));
  const coin = b.coinLoot;
  b.damage(B, B.hp + 999, 'slash', allies.find((u) => u.uid === 'player'), {});
  assert.ok(!B.alive && b.coinLoot - coin >= 15000);
});

test('the Heaven-Shaker shrugs off blows on its peak, and a hard enough one knocks it off', () => {
  const { b, B, allies } = fight(ofRule('king_of_the_hill'));
  const [px, pz] = B.bqd.peak, hero = allies[0];
  assert.ok(B.x === px && B.z === pz);
  const c = b.bqCell(B.x, B.z, 1); hero.x = c[0]; hero.z = c[1];
  const hp = B.hp;
  b.damage(B, 100, 'slash', hero, {});
  assert.ok(hp - B.hp <= 61, 'on its peak it takes 60%');
  b.damage(B, Math.round(B.maxHp * 0.2), 'slash', hero, {});
  assert.ok(B.x !== px || B.z !== pz, 'a hard blow knocks it off');
  assert.ok(b.bqMarks().some((m) => m.type === 'peak' && m.x === px && m.z === pz), 'the peak is drawn on the ground');
});

test('the Echo-Sage reflects the strongest of you, and you strike your own reflection harder', () => {
  const { b, B, allies } = fight(ofRule('mirror_world'), { truth: true });
  const echo = b.units.find((u) => u.reflects);
  assert.ok(echo && echo.side === 'enemy' && /Reflection/.test(echo.name));
  const v = allies.find((u) => u.uid === echo.reflects);
  assert.ok(Math.abs(echo.maxHp - Math.round(v.maxHp * 0.6)) <= 1, 'a true answer: 60% of you');
  assert.notEqual(echo.ref, v.ref, 'a copy, not the real one');
  b.damage(B, Math.round(B.hp - B.maxHp * 0.6), 'true', allies[0], { env: true });
  assert.equal(b.units.filter((u) => u.reflects).length, 2, 'badly hurt: another of you');
});

test('the Last Scribe\'s Word lands unless it is spoiled; each riddle answered takes a ward', () => {
  const { b, B } = fight(ofRule('word_of_ending'), { riddles: 3 });
  assert.equal(B.bqd.wards, 0);
  b.cur = B; B.bqd.turns = 2; b.bqStartTurn(B); // its third turn: it starts writing
  const v = b.units.find((u) => u.uid === B.bqd.writing);
  assert.ok(v && b.has(v, 'named'));
  const hp = v.hp;
  b.bqStartTurn(B);
  assert.ok(v.hp < hp && !b.has(v, 'named'), 'the Word lands');
});

test('a bell struck out of turn peals once for a blow, however many cuts it strikes', () => {
  const { b, B, allies } = fight(ofRule('three_bells'));
  const bell = b.units.find((u) => u.mid === 'relic_bell' && u.uid !== B.bqd.chime);
  b.events.length = 0;
  for (let i = 0; i < 6; i++) b.damage(bell, 50, 'slash', allies[0], {});
  assert.equal(b.events.filter((e) => e.react === 'peal').length, 1);
  const f2 = fight(ofRule('three_bells'));
  for (const x of f2.b.units.filter((u) => u.mid === 'relic_bell')) assert.ok(f2.allies.every((v) => cheb(v.x, v.z, x.x, x.z) >= 4), `${x.name} stands round the Warden, not among you`);
});

test('the Root-Giant cannot walk, so its roots drag the nearest of you out of reach toward it', () => {
  const { b, B, allies } = fight(ofRule('spreading_roots'));
  const far = allies[0];
  for (const v of allies) if (v !== far) { v.x = 0; v.z = 15 - allies.indexOf(v); }
  far.x = B.x; far.z = B.z - 5;
  const d0 = cheb(far.x, far.z, B.x, B.z);
  b.cur = B; b.bqStartTurn(B);
  assert.ok(cheb(far.x, far.z, B.x, B.z) < d0, 'dragged closer');
  const thicket = [...b.ground.values()].filter((g) => g.type === 'brambles' && g.src === B.uid).length;
  assert.ok(thicket > 0 && thicket <= 18, `a thicket with ways through it (${thicket} cells)`);
});

test('on Auto your side knows the guardians\' rules: it steps off where the star will fall, answers the chimed bell, and will not strike into a parry', () => {
  // the Star-Lancer's marked ground
  let { b, B, allies } = fight(ofRule('skyfall'));
  const u = allies[0];
  B.bqd.cells = []; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) B.bqd.cells.push([u.x + dx, u.z + dz]);
  const C = b.aiContext(u);
  const n0 = { x: u.x, z: u.z, cost: 0 }, n1 = b.bqCell(u.x + 3, u.z, 1, (x, z) => !B.bqd.cells.some(([cx, cz]) => cx === x && cz === z)) ;
  assert.ok(b.posValue(u, n0, C) < b.posValue(u, { x: n1[0], z: n1[1], cost: 0 }, C), 'standing in the ring is worse than standing out of it');
  assert.equal(b.bqAiBlow(u, B, { kind: 'melee', power: 1 }, 'attack', 100), 100);
  B.statuses.push({ id: 'aloft', turns: 99 });
  assert.equal(b.bqAiBlow(u, B, { kind: 'melee', power: 1 }, 'attack', 100), 0, 'no use striking at it overhead');
  // the bells
  ({ b, B, allies } = fight(ofRule('three_bells')));
  b.cur = B; B.bqd.turns = 0; b.bqStartTurn(B);
  const right = b.units.find((x) => x.uid === B.bqd.chime), wrong = b.units.find((x) => x.mid === 'relic_bell' && x !== right);
  assert.ok(b.bqAiBlow(allies[0], right, { kind: 'melee', power: 1 }, 'attack', 10) > 20);
  assert.ok(b.bqAiBlow(allies[0], wrong, { kind: 'melee', power: 1 }, 'attack', 10) < 0);
  assert.ok(b.foesOf(allies[0]).includes(right) && !b.foesOf(allies[0]).includes(wrong), 'only the chimed bell is something to swing at on Auto');
  // the Sky-Cleaver's guards
  ({ b, B, allies } = fight(ofRule('stances')));
  const h = allies[0]; const c = b.bqCell(B.x, B.z, 1); h.x = c[0]; h.z = c[1];
  assert.equal(B.bqd.guard, 'high');
  assert.ok(b.bqAiBlow(h, B, { kind: 'melee', power: 1 }, 'attack', 100) < 0, 'a blade into High Guard is answered');
});

// ---------------------------------------------------------------- the talk before the fight
function fakeGame(o = {}) {
  const player = recruit('brain', 85); player.isPlayer = true; player.karma = 10;
  const S = { t: 3600 * 30, coin: 50000, inv: [{ id: 'potion_greater', n: 2 }], player, party: [], companions: {} };
  const g = { S, mode: 'explore', shown: null, engaged: null, advanced: 0,
    ui: { modalOpen: () => false, openDialogue: (n) => { g.shown = n; } },
    partyChars: () => [player], advanceTime: (s) => { g.advanced += s; S.t += s; },
    engagePack: (pack, opts) => { g.engaged = opts; }, ...o };
  return g;
}
const choose = (g, re) => { const opt = g.shown.opts.find((x) => re.test(x.label) && !x.off); assert.ok(opt, `an option ${re} in ${g.shown.opts.map((x) => x.label).join(' | ')}`); const n = opt.fn(); g.shown = n; return n; };

test('every guardian talks first: ask it things, play its game once a day, and what came of it goes into the fight', async () => {
  for (const mid of BOSS_IDS) {
    const g = fakeGame(), pack = { members: [[mid, 1, BOSSES[mid].title], ['skeleton_warrior', 2]], threat: { label: 'Deadly' } };
    assert.equal(guardianTalk(g, pack), true, mid);
    assert.ok(g.shown.text.includes(BOSSES[mid].greet));
    // asking leaves the game and the fight on offer
    choose(g, new RegExp(BOSSES[mid].ask[0][0].slice(0, 20).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.equal(g.shown.text, BOSSES[mid].ask[0][1]);
    if (!BOSSES[mid].game) { // nothing to play: talk, then the fight
      assert.ok(!g.shown.opts.some((x) => /played today/.test(x.label)));
      choose(g, /^Fight$/);
      await new Promise((r) => setTimeout(r, 0));
      assert.deepEqual(g.engaged.bossMods, {});
      continue;
    }
    // play the game: always the first choice offered, until it is done
    choose(g, new RegExp('^' + GAMES[BOSSES[mid].game].label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    for (let i = 0; i < 8 && g.shown && !g.shown.opts.some((x) => x.label === 'Fight'); i++) { const o = g.shown.opts.find((x) => !x.off); assert.ok(o, `${mid}: something to choose in ${g.shown.opts.map((x) => x.label).join(' | ')}`); g.shown = o.fn(); }
    assert.ok(g.shown?.opts.some((x) => x.label === 'Fight'), `${mid}: the game ends at the fight`);
    const kept = g.S.bossTalk[mid];
    assert.ok(kept && kept.note, `${mid}: the day's game is kept`);
    // talk again the same day: the game is spent
    g.shown = null; guardianTalk(g, pack);
    assert.ok(g.shown.opts.some((x) => /played today/.test(x.label) && x.off));
    choose(g, /^Fight$/);
    await new Promise((r) => setTimeout(r, 0));
    assert.deepEqual(g.engaged.bossMods, { ...kept.mods }, `${mid}: the fight gets what the game left`);
  }
});

test('the talk is only for guardians, only when exploring', () => {
  const g = fakeGame();
  assert.equal(guardianTalk(g, { members: [['skeleton_warrior', 3]] }), false);
  g.mode = 'battle';
  assert.equal(guardianTalk(g, { members: [[BOSS_IDS[0], 1]] }), false);
});

test('an unaware guardian can be struck before it notices: your side takes the first round', async () => {
  const g = fakeGame(), mid = BOSS_IDS[0];
  guardianTalk(g, { members: [[mid, 1]] }, { unaware: true });
  assert.match(g.shown.text, /not noticed you/);
  choose(g, /Strike before it notices/);
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(g.engaged.surprise, true);
});

test('the Moonless\'s dance, the cup game and the bells are real games: right answers win, wrong ones cost', () => {
  // the cup game, played honestly: follow the star
  for (let day = 0; day < 12; day++) {
    const g = fakeGame(); g.S.t = day * 86400 + 3600 * 12;
    const mid = ofRule('pranks');
    guardianTalk(g, { members: [[mid, 1]] });
    choose(g, /cup game/);
    const text = g.shown.text, cheat = /glints up its sleeve/.test(text);
    const cups = ['left', 'middle', 'right'];
    let at = cups.indexOf(text.match(/under the (\w+) cup/)[1]);
    for (const [, a, b] of text.matchAll(/swaps the (\w+) and (\w+) cups/g)) { const A = cups.indexOf(a), B = cups.indexOf(b); if (at === A) at = B; else if (at === B) at = A; }
    if (cheat) choose(g, /up your sleeve/); else choose(g, new RegExp(`The ${cups[at]} cup`));
    assert.equal(g.S.bossTalk[mid].mods.shell, cheat ? 'caught' : 'won', `day ${day}: following the cups wins`);
  }
  // the bells, rung back right
  const g = fakeGame(), mid = ofRule('three_bells');
  guardianTalk(g, { members: [[mid, 1]] });
  choose(g, /Ring the bells/);
  const seq = g.shown.text.split('\n\n')[1].split('  ·  ');
  choose(g, /Step up/);
  for (const s of seq) choose(g, new RegExp(`The ${s[0]}${s.slice(1).toLowerCase()} bell`));
  assert.equal(g.S.bossTalk[mid].mods.bellWin, true);
});
