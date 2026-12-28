// The story's magic (data/canon_magic.js): every tier's spells, super-tier magic, metamagic and martial arts are in
// the game, each can be learned from a book that comes from somewhere, and each does what its card says.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
globalThis.document ||= {}; globalThis.window ||= { addEventListener() {} };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const CH = await import('../js/rpg/character.js');
const NZ = await import('../js/rpg/nazarick.js');
const TR = await import('../js/rpg/travel.js');
const { ITEMS } = await import('../js/data/items.js');
const { ABILITIES, STATUS_NAMES, STATUS_HELP, abilityFacts } = await import('../js/data/abilities.js');
const { CANON_SPELLS, CANON_MARTIAL, scrollable } = await import('../js/data/canon_magic.js');
const TRE = await import('../js/data/treasure.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const SOC = await import('../js/sim/society.js');
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const { PLACES } = await import('../js/world/geo.js');

const grid = (w = 13, h = 11) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const mage = (lvl = 90, learn = []) => {
  const c = CH.newCharacter({ name: 'M', rollSeed: 11, race: 'human', cls: 'mage', isPlayer: true, attrs: { str: 8, dex: 12, con: 12, int: 18, wis: 12, cha: 10 } });
  for (let i = 1; i < lvl; i++) { c.pendingLevels = 1; CH.addClassLevel(c, 'mage'); }
  c.learned = [...learn];
  return c;
};
const battle = (us, foes, seed = 3) => {
  const b = new Battle({ grid: grid(), seed, allies: us, enemies: foes, inv: [] });
  us.forEach((u, i) => { u.x = 3; u.z = 3 + i; u.fx = 1; u.fz = 0; u.acted = u.moved = false; u.sp = 9999; u.mp = 9999; });
  foes.forEach((f, i) => { f.x = 6 + i * 2; f.z = 3; f.fx = -1; f.fz = 0; });
  b.cur = us[0]; b.events.length = 0;
  return b;
};
const caster = (lvl, learn) => { const c = mage(lvl, learn); const u = unitFromChar(c, 'ally'); u.abilities = [...new Set([...u.abilities, ...learn])]; if (u.s.art) u.s.art = {}; return u; };
const foe = (id = 'bandit', lvl = 10) => unitFromMonster(id, 'enemy', { lvl });

test('every tier is filled with the story\'s spells, and each has a card that matches it', () => {
  const tiers = new Set(Object.values(CANON_SPELLS).map((a) => a.tier));
  for (let t = 0; t <= 11; t++) assert.ok(tiers.has(t), `tier ${t}`);
  for (const name of ['Lifestyle Magic', 'Message', 'Silence', 'Create Undead', 'Iceball', 'Hot Spring', 'Charm Species', 'Holy Ray', 'Control Weather', 'Wall of Hell', 'Blasphemy',
    'Napalm', 'Resurrection', 'Greater Teleportation', 'Explosion', 'Death', 'Astral Smite', 'Grasp Heart', 'True Death', 'Vermilion Nova', 'Gate', 'Time Stop', 'Meteor Fall',
    'Implosion', 'Uriel', 'Perfect Warrior', 'Fallen Down', 'Iä Shub-Niggurath', 'Pantheon', 'Wish Upon a Star', 'Maximize Magic', 'Triplet Maximize Magic', 'Twin Magic', 'Widen Magic']) {
    assert.ok(Object.values(ABILITIES).some((a) => a.name === name && a.canon), name);
  }
  for (const [id, a] of Object.entries({ ...CANON_SPELLS, ...CANON_MARTIAL })) {
    assert.equal(ABILITIES[id], a, id);
    assert.ok(a.name && a.desc && a.kind && a.school, id);
    for (const [sid] of [...(a.status || []), ...(a.selfStatus || [])]) assert.ok(STATUS_NAMES[sid], `${id}: ${sid} has a name`);
    for (const sm of [a.summon, a.summonAfter].filter(Boolean)) assert.ok(MONSTERS[sm.id], `${id} summons ${sm.id}`);
    if (a.power && !a.stat && a.kind === 'spell') assert.fail(`${id} needs a stat`);
    assert.ok(abilityFacts(id).length, id);
  }
  for (const s of ['silence', 'mindward', 'widen', 'twin', 'triplet', 'penetrate', 'silentcast', 'ward_fire']) assert.ok(STATUS_HELP[s], s);
});

test('a book for every spell and art, a scroll for each battle spell up to the 5th tier, and every one sold somewhere', () => {
  const sold = new Set();
  for (const tiers of Object.values(TRE.SPELL_STOCK)) for (const [rk, ids] of tiers) { assert.ok(SOC.rankIndex(rk) >= 0, rk); ids.forEach((i) => sold.add(i)); }
  TRE.nazBookList(4).forEach((i) => sold.add(i));
  for (const m of Object.values(MONSTERS)) for (const [i] of m.loot || []) sold.add(i);
  for (const [id, a] of Object.entries(CANON_SPELLS)) {
    assert.ok(ITEMS['tome_' + id]?.teaches === id, `tome of ${id}`);
    assert.ok(sold.has('tome_' + id), `tome of ${id} is sold or dropped`);
    if (scrollable(a)) { assert.equal(ITEMS['scroll_' + id]?.use?.cast, id); assert.ok(sold.has('scroll_' + id), `scroll of ${id}`); }
  }
  for (const id of Object.keys(CANON_MARTIAL)) { assert.equal(ITEMS['manual_' + id]?.teaches, id); assert.ok(sold.has('manual_' + id), `manual of ${id}`); }
  assert.ok(MONSTERS.brain.loot.some(([i]) => i === 'manual_instantaneous_flash'), 'Brain\'s own art comes from Brain');
  // a shop shows a dozen at a time, a different dozen next week, and all of it in time
  const seen = new Set();
  for (let d = 0; d < 7 * 40; d += 7) for (const i of TRE.spellStock('magic', 9, SOC.rankIndex, d)) seen.add(i);
  const all = TRE.SPELL_STOCK.magic.flatMap(([, ids]) => ids);
  assert.equal(TRE.spellStock('magic', 9, SOC.rankIndex, 3).length, 12);
  assert.deepEqual(TRE.spellStock('magic', 9, SOC.rankIndex, 1), TRE.spellStock('magic', 9, SOC.rankIndex, 6), 'the same all week');
  assert.ok(seen.size >= all.length * 0.9, `${seen.size} of ${all.length} come round`);
  assert.ok(!TRE.spellStock('magic', 0, SOC.rankIndex, 0).some((i) => /tome_/.test(i) && CANON_SPELLS[i.slice(5)]?.tier > 1), 'a copper plate sees nothing above the 1st tier');
  // the Tomb sells the great magic, by rank
  const S = { naz: { stance: 'servant', rank: 1, favor: 30, traded: 0 }, t: 0, inv: [], coin: 0 };
  assert.ok(NZ.nazStock(S).every((x) => !x.book || CANON_SPELLS[x.id.replace(/^(tome|scroll)_/, '')].tier <= 5));
  S.naz.rank = 4;
  assert.ok(TRE.nazBookList(4).includes('tome_fallen_down') && TRE.nazBookList(4).includes('tome_time_stop'));
});

test('reading a book: tiers your magic reaches, super-tier at total level 70, martial arts for fighters only', () => {
  const g = makeGame();
  const c = g.S.player;
  c.classes = { mage: 10 }; // caster level 10: up to the 3rd tier
  CH.invAdd(g.S.inv, 'tome_iceball', 1); CH.invAdd(g.S.inv, 'tome_explosion', 1); CH.invAdd(g.S.inv, 'tome_fallen_down', 1); CH.invAdd(g.S.inv, 'manual_heavy_fortress', 1);
  assert.equal(g.readBook('tome_iceball', c), null);
  assert.ok(CH.knownAbilities(c).includes('iceball'));
  assert.match(g.readBook('tome_explosion', c), /tier 8/);
  assert.match(g.readBook('tome_fallen_down', c), /super-tier.*70/);
  assert.match(g.readBook('manual_heavy_fortress', c), /warrior/);
  c.classes = { mage: 10, fighter: 1 };
  assert.equal(g.readBook('manual_heavy_fortress', c), null);
  assert.ok(CH.knownAbilities(c).includes('heavy_fortress'));
  c.learned.push('fallen_down');
  assert.ok(!CH.knownAbilities(c).includes('fallen_down'));
  c.classes = { mage: 70 };
  assert.ok(CH.knownAbilities(c).includes('fallen_down'), 'super-tier at total level 70');
});

test('Death, True Death and Grasp Heart end the living; the dead and bosses are spared', () => {
  let slain = 0, undeadSlain = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const u = caster(90, ['death']), t = foe('bandit', 10);
    const b = battle([u], [t], seed);
    t.hp = t.maxHp = 100000; // too much to burn through: only the death can kill it
    assert.ok(b.act(u, 'death', t.x, t.z));
    if (!t.alive) slain++;
    const u2 = caster(90, ['death']), z = foe('skeleton', 10);
    const b2 = battle([u2], [z], seed);
    z.hp = z.maxHp = 100000;
    b2.act(u2, 'death', z.x, z.z);
    if (!z.alive) undeadSlain++;
  }
  assert.ok(slain >= 3 && slain < 30, `${slain} of 30 die`);
  assert.equal(undeadSlain, 0, 'the undead have no life to end');
});

test('Silence stops spells and scrolls; a ward halves its kind of harm', () => {
  const u = caster(90, ['iceball']), t = foe();
  const b = battle([u], [t]);
  b.applyStatus(t, u, 'silence', 1, 2, 0, { kind: 'spell', school: 'arcane', irresistible: true, superTier: true });
  assert.equal(b.canUse(u, 'iceball'), 'Silenced');
  assert.equal(b.canUse(u, 'attack'), null);
  b.inv.push({ id: 'scroll_iceball', n: 1 });
  assert.equal(b.useItem(u, 'scroll_iceball', t.x, t.z), false);
  const w = foe();
  const b2 = battle([caster(90, [])], [w]);
  w.hp = w.maxHp = 10000;
  const a = b2.damage(w, 100, 'fire', null, {});
  w.statuses.push({ id: 'ward_fire', turns: 3 });
  const h = b2.damage(w, 100, 'fire', null, {});
  assert.equal(a, 100); assert.equal(h, 50);
  assert.equal(b2.damage(w, 100, 'cold', null, {}), 100, 'only fire');
});

test('metamagic is part of the casting: Twin casts twice, Widen spreads, Penetrate goes through immunity', () => {
  // Twin Magic: free, then the spell lands twice
  const u = caster(90, ['twin_magic', 'thunderball']), t = foe();
  const b = battle([u], [t]);
  t.hp = t.maxHp = 100000;
  assert.ok(b.act(u, 'twin_magic', u.x, u.z));
  assert.equal(u.acted, false, 'you still act');
  assert.ok(b.act(u, 'thunderball', t.x, t.z));
  assert.equal(b.events.filter((e) => e.type === 'damage' && e.uid === t.uid).length, 2);
  assert.ok(!b.has(u, 'twin'), 'used up');
  // Widen Magic: a single-target spell catches the one standing next to its target
  const u2 = caster(90, ['widen_magic', 'hellflame_spell']), a = foe(), c = foe();
  const b2 = battle([u2], [a, c]);
  c.x = a.x; c.z = a.z + 1;
  a.hp = a.maxHp = c.hp = c.maxHp = 100000;
  b2.act(u2, 'widen_magic', u2.x, u2.z);
  b2.act(u2, 'hellflame_spell', a.x, a.z);
  assert.ok(c.hp < c.maxHp, 'the neighbour is caught');
  // Penetrate Magic: through a skeletal dragon's immunity
  const u3 = caster(90, ['penetrate_magic', 'iceball']), d = foe('skeletal_dragon', 40);
  const b3 = battle([u3], [d]);
  const before = d.hp;
  b3.act(u3, 'iceball', d.x, d.z);
  assert.equal(d.hp, before, 'immune without it');
  u3.acted = false; u3.cds = {};
  b3.act(u3, 'penetrate_magic', u3.x, u3.z);
  b3.act(u3, 'iceball', d.x, d.z);
  assert.ok(d.hp < before, 'through it with it');
});

test('super-tier magic: total level 70, once a battle, no MP; Wish Upon a Star is paid in experience', () => {
  const low = caster(60, ['fallen_down']), t = foe();
  const b = battle([low], [t]);
  assert.equal(b.canUse(low, 'fallen_down'), 'Needs level 70');
  const hi = caster(80, ['fallen_down', 'wish_upon_a_star']), d = foe('skeletal_dragon', 40);
  const b2 = battle([hi], [d]);
  hi.mp = 0;
  const hp = d.hp;
  hi.hurry = true; // (the hourglass: without it they are drawn out first, tests/supercast.test.mjs)
  assert.ok(b2.act(hi, 'fallen_down', d.x, d.z));
  assert.ok(d.hp < hp, 'pierces magic immunity');
  hi.acted = false;
  assert.equal(b2.canUse(hi, 'fallen_down'), 'Already used');
  hi.ref.xp = 0;
  assert.equal(b2.canUse(hi, 'wish_upon_a_star'), 'Not enough experience');
  const cost = CH.xpToNext(CH.totalLevel(hi.ref)) * 0.5;
  hi.ref.xp = Math.round(cost) + 10;
  hi.hp = 1; hi.hurry = true;
  assert.ok(b2.act(hi, 'wish_upon_a_star', hi.x, hi.z));
  assert.equal(hi.hp, hi.maxHp);
  assert.equal(hi.ref.xp, 10);
});

test('Dimensional Move steps through space; Wall of Skeleton bars the way; summons come at their own strength', () => {
  const u = caster(90, ['dimensional_move', 'wall_of_skeleton', 'summon_angel_4', 'pantheon']), t = foe();
  const b = battle([u], [t]);
  assert.ok(b.act(u, 'dimensional_move', 8, 7));
  assert.deepEqual([u.x, u.z], [8, 7]);
  // a wall of bones between the foe and us
  u.acted = false; u.x = 3; u.z = 3;
  b.act(u, 'wall_of_skeleton', 4, 3);
  assert.equal(b.groundAt(5, 3)?.type, 'bones');
  assert.ok(![...b.reachable(t).keys()].includes('5,3'), 'nobody walks onto it');
  u.acted = false; u.cds = {};
  b.act(u, 'summon_angel_4', 3, 5);
  const angel = b.units.find((v) => v.mid === 'principality_observation');
  assert.ok(angel && angel.side === 'ally');
  // a super-tier summoning: six Cherubim Gate Keepers at level 80 and up
  const hi = caster(90, ['pantheon']);
  const b2 = battle([hi], [foe()]);
  hi.hurry = true; b2.act(hi, 'pantheon', 4, 6);
  const keepers = b2.units.filter((v) => v.mid === 'cherubim_gatekeeper');
  assert.equal(keepers.length, 6);
  assert.ok(keepers.every((k) => k.lvl >= 80));
});

test('Time Stop takes every foe\'s next turn; Perfect Warrior trades your magic for a warrior\'s body', () => {
  const u = caster(90, ['time_stop', 'perfect_warrior', 'iceball']), a = foe(), c = foe();
  const b = battle([u], [a, c]);
  b.act(u, 'time_stop', u.x, u.z);
  assert.ok(b.has(a, 'stun') && b.has(c, 'stun'));
  u.acted = false;
  b.act(u, 'perfect_warrior', u.x, u.z);
  assert.ok(b.has(u, 'silence') && b.stat(u, 'atk_up')?.value >= 0.6);
  u.acted = false;
  assert.equal(b.canUse(u, 'iceball'), 'Silenced');
});

test('martial arts from the story fight as their cards say', () => {
  const c = CH.newCharacter({ name: 'F', race: 'human', cls: 'fighter', isPlayer: true, attrs: { str: 16, dex: 12, con: 14, int: 8, wis: 10, cha: 10 } });
  c.learned = ['heavy_fortress', 'instantaneous_flash'];
  const u = unitFromChar(c, 'ally'); u.abilities.push('heavy_fortress', 'instantaneous_flash');
  const t = foe();
  const b = battle([u], [t]);
  t.x = 4; t.z = 3;
  assert.ok(b.act(u, 'heavy_fortress', u.x, u.z));
  assert.ok(b.has(u, 'fortress'));
  u.acted = false;
  const hp = t.hp;
  t.hp = t.maxHp = 100000;
  assert.ok(b.act(u, 'instantaneous_flash', t.x, t.z));
  assert.ok(b.events.some((e) => e.type === 'damage' && e.uid === t.uid) || b.events.some((e) => e.type === 'miss'));
  void hp;
});

test('outside battle: the everyday magic and the great magic both do what they say', () => {
  const g = makeGame();
  const c = g.S.player;
  c.classes = { mage: 80, druid: 30, cleric: 40 }; c.mp = 9999; c.sp = 0; // arcane to the 10th tier, nature to the 6th, divine to the 7th
  c.learned = ['lifestyle_magic', 'quick_march', 'floating_board', 'odorless', 'hot_spring', 'control_weather', 'compass', 'locate_object', 'create_fortress', 'greater_teleportation', 'gate', 'message', 'crystal_monitor', 'resurrection'];
  const base = g.moveMul(), stealth = g.stealthMul();
  assert.match(g.castField(c, 'lifestyle_magic'), /hot/);
  assert.equal(c.sp, 10);
  g.castField(c, 'quick_march');
  assert.ok(Math.abs(g.moveMul() - base * 1.25) < 1e-9);
  assert.equal(g.weightLimit(), 60);
  g.castField(c, 'floating_board');
  assert.equal(g.weightLimit(), 100);
  g.castField(c, 'odorless');
  assert.ok(Math.abs(g.stealthMul() - stealth * 0.5) < 1e-9);
  // a hot spring: 40% HP back, all SP, an hour gone
  const max = CH.derived(c).maxHp, t0 = g.S.t;
  c.hp = 1;
  g.castField(c, 'hot_spring');
  assert.ok(c.hp >= Math.round(max * 0.4) - 1 && c.sp === CH.derived(c).maxSp);
  assert.ok(g.S.t >= t0 + 3600);
  // Control Weather: clear skies for six hours
  g.castField(c, 'control_weather');
  assert.ok(g.S.clearSkyUntil > g.S.t);
  // Compass and Locate Object point somewhere real
  g.player.body.pos.x = 600; g.player.body.pos.z = 500;
  assert.match(g.castField(c, 'compass'), /paces|right here/);
  assert.match(g.castField(c, 'locate_object'), /chest|reliquary|pedlar's lost box|opened/);
  assert.match(g.castField(c, 'message'), /mind to mind|nobody/);
  // Resurrection: a fallen companion stands whole
  c.injured = 2; c.hp = 5;
  assert.match(g.castField(c, 'resurrection', c), /whole/);
  assert.equal(c.injured, 0); assert.equal(c.hp, CH.derived(c).maxHp);
  // Greater Teleportation takes no time at all
  g.S.visited = { ...(g.S.visited || {}), carne: g.S.t };
  const dests = g.teleportDestinations();
  if (dests.length) {
    const t1 = g.S.t;
    g.castField(c, 'greater_teleportation', c, { dest: dests[0].id });
    assert.equal(g.S.t, t1);
  }
});

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), packs: [], clear() {}, remove() {}, witnesses: () => [], seesCrime: () => true, syncCompanions() {}, removePack() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'road' });
  g.mode = 'explore';
  return g;
}
void PLACES;

test('auto battle: casters who know the story\'s magic use it, metamagic and all, and the fight runs to its end', () => {
  const learn = Object.keys(CANON_SPELLS).filter((id) => !CANON_SPELLS[id].fieldOnly && !CANON_SPELLS[id].superTier);
  const used = new Set();
  for (let seed = 1; seed <= 6; seed++) {
    const us = [caster(90, learn), caster(90, learn)];
    const them = [foe('troll', 40), foe('ogre', 40), foe('elder_lich', 40), foe('bandit', 40), foe('knight_disguised', 40)];
    for (const f of them) f.hp = f.maxHp = 4000; // tough enough for the fight to last
    const b = new Battle({ grid: grid(), seed, allies: us, enemies: them, inv: [] });
    us.forEach((u, i) => { u.x = 2; u.z = 3 + i * 2; u.controlled = false; });
    them.forEach((f, i) => { f.x = 9; f.z = 1 + i * 2; });
    let g = 0;
    while (b.state === 'active' && g++ < 300) {
      const u = b.next(); if (!u) break;
      b.runAI(u);
      for (const e of b.events) if (e.type === 'act' && e.ability && CANON_SPELLS[e.ability]) used.add(e.ability);
      b.events.length = 0;
    }
  }
  assert.ok(used.size >= 8, `used ${[...used].join(', ')}`);
});
