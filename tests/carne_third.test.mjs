// The Third Battle of Carne Village (sim/director.js carne_third; sim/live_events.js; game/scenes.js s_carne_third;
// rpg/war.js STORY): Prince Barbro's army at the south gate, the field battle you can fight there beside the villagers
// (and Enri's goblins), what answers Enri's horn (the Goblin General's army, the troop she should have had, or
// nothing), and what becomes of Carne each way.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const WAR = await import('../js/rpg/war.js');
const { Battle, unitFromMonster, gridFromWorld, connectGrid } = await import('../js/rpg/combat.js');
const { World } = await import('../js/world/world.js');
const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { Scenes } = await import('../js/game/scenes.js');
const { TIMELINE, EVENT_BY_ID, outcome } = await import('../js/sim/director.js');
const { LIVE, TEASE, INVOLVES } = await import('../js/sim/live_events.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const { BLOCKS } = await import('../js/data/blocks.js');
const { DAY, HOUR } = await import('../js/sim/time.js');
const CH = await import('../js/rpg/character.js');
const levelTo = (c, n) => { while (CH.totalLevel(c) < n) { CH.gainXP(c, CH.xpToNext(CH.totalLevel(c))); CH.addClassLevel(c, Object.keys(c.classes)[0]); } CH.restore(c); };

const world = new World({ 'carne.goblins': 1, 'carne.palisade': 1, 'carne.rebuilt': 1 });
const EV = EVENT_BY_ID.carne_third;

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world;
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 470, y: 27, z: 470 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: true } };
  g.choices = [];
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false, openScene: (s) => { g.shown = s; }, closeScene: () => { g.shown = null; } }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), comp: new Map(), packs: [], clear() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, groundY: () => null, nearestTalkable: () => null, respawnNPC() {},
    makeEnt(kind, model, x, y, z, o = {}) { const e = { kind, model: model || { visible: true }, body: { pos: { x, y, z } }, ...o }; this.list.push(e); return e; },
    remove(e) { const i = this.list.indexOf(e); if (i >= 0) this.list.splice(i, 1); } };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.autosave = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'road' });
  g.scenes = new Scenes(g);
  g.mode = 'explore';
  return g;
}
const pick = (g, re) => {
  const o = g.shown?.opts.find((x) => re.test(x.label));
  assert.ok(o, `an option ${re} in "${g.shown?.title}": ${g.shown?.opts.map((x) => x.label).join(' / ')}`);
  o.fn();
};
// the story up to the day: every earlier event gone as it goes (Enri's goblins among them), and Carne's state as it stands
function upTo(g, o = {}) {
  const S = g.S;
  S.t = EV.t - HOUR;
  for (const ev of TIMELINE) if (ev.t < EV.t) { S.arcsDone[ev.id] = ev.t; (S.outcomes ||= {})[ev.id] = { how: 'story', t: ev.t }; }
  if (o.goblins !== false) { S.flags['carne.goblins'] = 1; for (let i = 0; i < 4; i++) S.npcs['carne_goblin_' + i].away = false; }
  if (o.enri === 'dead') S.npcs.enri.alive = false;
  S.arcsDone.carne_third = S.t; (S.eventPending ||= {}).carne_third = S.t;
}
// fight it out with the AI on both sides (the party too)
function fightOut(g) {
  const b = g.battle;
  assert.ok(b?.war, 'a field battle');
  const seen = [];
  for (let i = 0; i < 6000 && b.state === 'active'; i++) { const u = b.next(); seen.push(...b.events.splice(0)); if (!u || b.state !== 'active') break; if (u.alive && b.cur === u) b.runAI(u); seen.push(...b.events.splice(0)); }
  assert.notEqual(b.state, 'active', 'the battle ends');
  g.endBattle(b);
  return { b, seen };
}

test('the event: between the muster and Katze, at Carne, waiting for Enri, with its live version', () => {
  assert.ok(EV, 'carne_third is in the timeline');
  assert.ok(EV.t > EVENT_BY_ID.muster.t && EV.t < EVENT_BY_ID.massacre.t, 'while the Kingdom gathers its army, before Katze');
  assert.deepEqual(EV.who, ['enri']);
  assert.ok(Math.hypot(EV.where.x - 470, EV.where.z - 440) < 1, 'at Carne');
  assert.equal(typeof LIVE.carne_third, 'function'); assert.equal(typeof TEASE.carne_third, 'function'); assert.equal(typeof INVOLVES.carne_third, 'function');
  const g = makeGame();
  upTo(g);
  assert.equal(EV.needs(g), null, 'Enri at home with her goblins: the story');
  g.S.npcs.enri.inParty = true; assert.equal(EV.needs(g), 'with_you'); g.S.npcs.enri.inParty = false;
  delete g.S.flags['carne.goblins']; assert.equal(EV.needs(g), 'no_troop', 'she never blew the first horn');
  g.S.npcs.enri.alive = false; assert.equal(EV.needs(g), 'no_enri');
  // the live version: the prince's men on the road, the herald, the flanking men, the turning point
  const g2 = makeGame(); upTo(g2);
  const def = LIVE.carne_third(g2, null);
  assert.ok(def.beats.some((b) => b.scene), 'a turning point');
  const keys = new Set(def.beats.flatMap((b) => (b.put || []).map((p) => p[0])));
  assert.ok(keys.has('enri') && keys.has('jugem') && keys.has('herald'));
  for (const b of def.beats) for (const [k, m] of b.put || []) assert.ok(m[0] === '@' || m in MONSTERS || ['soldier', 'levy', 'kingdom_standard', 'knight_kingdom'].includes(m), `${k}: ${m}`);
  const dropped = new Set(def.beats.flatMap((b) => b.drop || []));
  for (const k of keys) assert.ok(dropped.has(k), `${k} goes when it is over`);
});

test('the field: open ground south of the village, our line toward the gate, help from behind, flankers from the sides', () => {
  const S = { flags: { 'carne.goblins': 1 }, npcs: { carne_goblin_0: { alive: true } } };
  const make = (mid, side, o) => unitFromMonster(mid, side, o);
  for (const horn of ['army', 'troop', null]) {
    const def = WAR.fieldDef('carne_third', S, { horn }), F = WAR.forces(def, 12, make), at = WAR.formation(def, F, 2), d = def.field.dir;
    const along = (p) => (p.x - def.field.x) * d.x + (p.z - def.field.z) * d.z, across = (p) => (p.x - def.field.x) * -d.z + (p.z - def.field.z) * d.x;
    assert.ok(F.ally.every((u) => along(u.whint) < 0) && F.enemy.every((u) => along(u.whint) > 0), `${horn}: each on its own side`);
    assert.ok(along(at.you) < 0 && Math.abs(across(at.you)) < 1, `${horn}: you in the middle of our side`);
    assert.ok(F.ally.some((u) => u.name === 'Jugem'), `${horn}: Enri's troop stands with you`);
    const help = F.waves.filter((w) => w.side === 'ally');
    assert.equal(help.length, horn ? 1 : 0, `${horn}: what answers the horn`);
    for (const w of help) assert.ok(w.units.every((u) => u.side === 'ally' && along(u.wp) < -12), `${horn}: help comes up from behind our line`);
    const flank = F.waves.find((w) => w.flank);
    assert.ok(flank.units.every((u) => u.side === 'enemy' && Math.abs(across(u.wp)) > 12), `${horn}: flankers come in from the sides`);
    if (horn === 'army') {
      const mids = new Set(help[0].units.map((u) => u.mid));
      for (const m of ['goblin_heavy', 'redcap', 'goblin_bowman', 'goblin_mage', 'goblin_cleric']) assert.ok(mids.has(m), `the army brings ${m}`);
      // stronger than any of the prince's men, at any level of yours
      const F1 = WAR.forces(def, 1, make), F99 = WAR.forces(def, 99, make);
      for (const FF of [F1, F99]) {
        const theirs = Math.max(...FF.enemy.map((u) => u.lvl)), redcap = FF.waves.find((w) => w.side === 'ally').units.find((u) => u.mid === 'redcap');
        assert.ok(redcap.lvl > theirs, `a Redcap (${redcap.lvl}) outclasses the prince's best (${theirs})`);
      }
    }
  }
  // no troop without the first horn
  assert.ok(!WAR.forces(WAR.fieldDef('carne_third', { flags: {} }, { horn: 'army' }), 12, make).ally.some((u) => u.name === 'Jugem'));
  // the ground: open, dry and not in the fields, the houses or the palisade
  const def = WAR.fieldDef('carne_third', S, { horn: 'army' });
  const grid = gridFromWorld(world, def.field.x, def.field.z, 27, 25, 19);
  let blocked = 0, water = 0; for (let i = 0; i < grid.w * grid.h; i++) { blocked += grid.blocked[i] ? 1 : 0; water += grid.water[i] ? 1 : 0; }
  assert.ok(blocked <= 4 && water === 0, `open ground (${blocked} blocked, ${water} water)`);
});

test('the battle with the army: the horn is answered mid-fight and the prince\'s men are broken', () => {
  const S = { flags: { 'carne.goblins': 1 }, npcs: { carne_goblin_0: { alive: true } } };
  let won = 0, helped = 0;
  for (const seed of [1, 2, 3]) {
    const def = WAR.fieldDef('carne_third', S, { horn: 'army' });
    const F = WAR.forces(def, 10, (mid, side, x) => unitFromMonster(mid, side, x));
    const at = WAR.formation(def, F, 1);
    const grid = gridFromWorld(world, def.field.x, def.field.z, 27, 25, 19);
    const hint = (p) => ({ x: Math.floor(p.x) - grid.ox, z: Math.floor(p.z) - grid.oz });
    const you = unitFromMonster('kingdom_knight', 'ally', { lvl: 12, name: 'You', uid: 'player' });
    you.controlled = true; you.isPlayer = true; you.hint = hint(at.you);
    connectGrid(grid, you.hint.x, you.hint.z);
    for (const u of [...F.ally, ...F.enemy]) u.hint = hint(u.whint);
    const coming = F.waves.flatMap((w) => w.units.map((u, i) => { u.at = w.at; u.hint = hint(u.wp); if (!i) u.waveText = w.text; return u; }));
    const b = new Battle({ grid, allies: [you, ...F.ally], enemies: F.enemy, coming, seed, title: def.title, placement: { anchor: you.hint, dir: def.field.dir },
      war: { dir: def.field.dir, objective: def.objective, hold: 0 } });
    for (let i = 0; i < 6000 && b.state === 'active'; i++) {
      const u = b.next();
      for (const e of b.events.splice(0)) if (e.type === 'wave' && e.side === 'ally') helped++;
      if (!u || b.state !== 'active') break;
      if (u.alive && b.cur === u) b.runAI(u);
      for (const e of b.events.splice(0)) if (e.type === 'wave' && e.side === 'ally') helped++;
    }
    assert.notEqual(b.state, 'active');
    if (b.state === 'victory') won++;
  }
  assert.ok(helped >= 1, 'the Goblin General\'s army arrived');
  assert.ok(won >= 2, `the army wins the day (${won} of 3)`);
});

test('in the game: go out of the gate, fight, the army comes, the prince is Lupusregina\'s; the story holds', () => {
  const g = makeGame(), S = g.S;
  upTo(g);
  assert.ok(g.scenes.start('carne_third', EV));
  assert.equal(g.shown.title, 'The Third Battle of Carne Village');
  assert.match(g.shown.text, /second of the two/);
  const o = g.shown.opts.find((x) => /south gate/.test(x.label));
  assert.ok(o.threat, 'the danger of it is shown');
  o.fn();
  assert.equal(g.mode, 'battle');
  assert.equal(g.battle.title, 'The Third Battle of Carne Village');
  assert.ok(g.battle.coming.some((u) => u.side === 'ally' && u.mid === 'redcap'), 'the army is on its way');
  const { b } = fightOut(g);
  assert.equal(g.mode, 'scene');
  assert.equal(g.shown.title, 'The Goblin General\'s army');
  assert.match(g.shown.text, /Redcaps/);
  pick(g, /Look for the prince/);
  assert.equal(g.shown.title, 'Prince Barbro');
  assert.match(g.shown.text, /Lupusregina Beta/);
  pick(g, /Leave him/);
  assert.equal(g.mode, 'explore');
  assert.equal(outcome(S, 'carne_third'), 'story');
  assert.ok(S.flags['carne.goblin_army'] && S.flags['barbro.dead'] && S.flags['carne.third']);
  assert.ok(!S.flags['carne.sacked']);
  for (let i = 4; i < 7; i++) assert.equal(S.npcs['carne_goblin_' + i].away, false, `${S.npcs['carne_goblin_' + i].name} stays at Carne`);
  if (b.state === 'victory') assert.ok(S.chronicle.some((c) => /south gate/.test(c.text)), 'you are in the chronicle');
  // the army's tents outside the palisade, standing on the ground
  const w2 = new World({ ...S.flags }), w0 = new World({ ...S.flags, 'carne.goblin_army': 0 });
  const cloth = (w) => [...Array(8).keys()].some((dy) => BLOCKS[w.getBlock(531, 27 + dy, 406)]?.name === 'Awning');
  assert.ok(cloth(w2) && !cloth(w0), 'the army\'s tents east of the village');
});

test('no Enri: nobody blows the horn; hold the gate and Carne stands, stay out of it and Carne is sacked', () => {
  // watching from the palisade: sacked
  const g = makeGame(), S = g.S;
  upTo(g, { enri: 'dead' });
  assert.ok(g.scenes.start('carne_third', EV));
  assert.match(g.shown.text, /nobody at Carne to blow a horn/);
  pick(g, /Watch/);
  assert.equal(g.shown.title, 'Carne falls');
  pick(g, /Continue/);
  assert.equal(outcome(S, 'carne_third'), 'no_enri');
  assert.ok(S.flags['carne.sacked'] && !S.flags['carne.goblin_army'] && !S.flags['barbro.dead']);
  assert.match(S.outcomes.carne_third.note, /sacked/);
  // fighting: no help comes; hold out, and it holds (a strong fighter: the prince's men are levies and soldiers)
  let held = false;
  for (let k = 0; k < 4 && !held; k++) {
    const g2 = makeGame(), S2 = g2.S;
    upTo(g2, { enri: 'dead' });
    levelTo(S2.player, 60);
    g2.scenes.start('carne_third', EV);
    pick(g2, /south gate/);
    assert.ok(!g2.battle.coming.some((u) => u.side === 'ally'), 'nobody is coming to help');
    assert.equal(g2.battle.war.objective, 'hold', 'hold the gate');
    const { b } = fightOut(g2);
    if (b.state !== 'victory') { assert.equal(g2.shown.title, 'Carne falls'); continue; }
    assert.equal(g2.shown.title, 'Carne holds');
    pick(g2, /Continue/);
    assert.equal(outcome(S2, 'carne_third'), 'no_enri');
    assert.ok(S2.flags['carne.held'] && !S2.flags['carne.sacked']);
    assert.match(S2.outcomes.carne_third.note, /held the gate/);
    held = true;
  }
  assert.ok(held, 'a strong party can hold the gate');
});

test('an Enri who never blew the first horn: it calls her troop at last, and that is all', () => {
  const g = makeGame(), S = g.S;
  upTo(g, { goblins: false });
  assert.equal(EV.needs(g), 'no_troop');
  g.scenes.start('carne_third', EV);
  assert.match(g.shown.text, /never blown it/);
  pick(g, /south gate/);
  const help = g.battle.coming.filter((u) => u.side === 'ally');
  assert.ok(help.length && help.every((u) => !['redcap', 'goblin_heavy'].includes(u.mid)), 'a troop, not an army');
  assert.ok(!g.battle.units.some((u) => u.name === 'Jugem'), 'no troop at the gate before it');
  fightOut(g);
  pick(g, /Continue/);
  assert.equal(outcome(S, 'carne_third'), 'no_troop');
  assert.ok(S.flags['carne.goblins'], 'Carne has its goblins from now on');
  assert.equal(S.npcs.carne_goblin_0.away, false);
  assert.ok(!S.flags['carne.goblin_army']);
});

test('away from Carne: it goes as the story has it, unseen', () => {
  const g = makeGame(), S = g.S;
  upTo(g);
  delete S.eventPending.carne_third; delete S.arcsDone.carne_third;
  g.placePlayer({ x: 745, z: 700 }, 0); // in E-Rantel
  (S.eventSkip ||= {}).carne_third = S.t;
  g.advanceTime(4 * HOUR);
  assert.equal(outcome(S, 'carne_third'), 'story');
  assert.ok(S.flags['carne.goblin_army'] && S.flags['barbro.dead']);
});
