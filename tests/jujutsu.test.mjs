// Gojo and Sukuna: skills of their own in every class, saves from before those skills, the summons' own gift, how long a
// domain stands, and the ways they come into a world that was made before them (js/sim/jujutsu.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { DOMAIN_ROUNDS } from '../js/data/domains.js';
import { WONDERLAND } from '../js/data/trick.js';
import { PURGATORY } from '../js/data/hellsing.js';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { buildDialogue } = await import('../js/game/dialogue.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { CLASSES } = await import('../js/data/classes.js');
const { treeOptions } = await import('../js/data/treekit.js');
const { buildSorcerer, sorcerersOnline, outFlag } = await import('../js/sim/jujutsu.js');
const { guestMove, guestTo } = await import('../js/rpg/guests.js');
const { knownAbilities, restore } = await import('../js/rpg/character.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const { sukunaModel } = await import('../js/game/entities.js');
const { presetModel, animate, playAction } = await import('../js/render/models.js');
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const world = new World({});
const WHO = ['gojo', 'sukuna'];

function makeGame(cfg = {}) {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS }; g.world = world; g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), packs: [], clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {}, nearestTalkable: () => null };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} }; g.simAcc = 0; g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mihe', sex: 'f', race: 'human', cls: 'cleric', attrs: { str: 10, dex: 10, con: 12, int: 10, wis: 16, cha: 10 }, look: {}, origin: 'road', ...cfg });
  g.mode = 'explore';
  return g;
}
const flat = (w = 13, h = 11) => ({ w, h, blocked: new Uint8Array(w * h), height: new Int16Array(w * h), water: new Uint8Array(w * h), ox: 0, oz: 0 });

test('every class of theirs teaches skills of its own; only what every sorcerer knows is known to both', () => {
  const all = new Map();
  for (const who of WHO) {
    const seen = new Map();
    for (const [cls, c] of Object.entries(CLASSES)) {
      if (c.only !== who) continue;
      assert.ok(c.desc?.length > 60, `${cls} says what it is`);
      for (let s = 1; s <= 15; s++) for (const id of treeOptions(cls, `s${s}`, 'm', 'human') || []) {
        assert.ok(ABILITIES[id], `${cls} s${s}: ${id}`);
        assert.ok(!seen.has(id), `${id} is taught by ${seen.get(id)} and by ${cls}`);
        seen.set(id, cls); all.set(id, [...(all.get(id) || []), cls]);
      }
    }
  }
  const both = [...all].filter(([, c]) => c.length > 1);
  assert.equal(both.length, 12, both.join(' '));
  for (const [id, [a, b]] of both) assert.match(`${a} ${b}`, /^gb_six_sorcerer gb_curse_sorcerer$|^ga_gojo_(\w+) ga_sukuna_\1$/, id);
});

test('a save that holds the first kits\' skills gets what stands in the same place now', () => {
  const c = buildSorcerer('gojo'), keys = Object.keys(c.rolls).filter((k) => CLASSES[k.split(':')[0]]?.only).slice(0, 3);
  ['discipline', 'trace', 'veil'].forEach((tail, i) => { c.rolls[keys[i]] = `k_old_${tail}`; });
  guestMove(c);
  keys.forEach((k, i) => { const [cls, slot] = k.split(':'); assert.equal(treeOptions(cls, slot, c.sex, c.race).indexOf(c.rolls[k]), i); });
  assert.ok(Object.values(c.rolls).every((id) => ABILITIES[id]));
});

test('Mahoraga takes less from every kind of damage that has hurt it', () => {
  const m = unitFromMonster('jj_general', 'enemy', { lvl: 65, uid: 'm', x: 3, z: 3 }), a = unitFromMonster('ogre', 'ally', { lvl: 65, uid: 'a', x: 4, z: 3 });
  const b = new Battle({ grid: flat(), seed: 5, allies: [a], enemies: [m], inv: [] });
  m.maxHp = m.hp = 1e6;
  const hurt = (type) => { const was = m.hp; b.damage(m, 1000, type, a, {}); return was - m.hp; };
  const first = hurt('fire'); for (let i = 0; i < 8; i++) hurt('fire');
  const last = hurt('fire');
  assert.ok(Math.abs(last / first - 0.4) < 0.02, `${first} at first, ${last} once it has adapted all it can`);
  assert.equal(hurt('cold'), first, 'and another kind is new to it');
  assert.match(ABILITIES.k_mahoraga.desc, /10% less .*up to 60% less/);
  assert.match(ABILITIES.k_wheel_has_turned_once.desc, /10%/); assert.match(ABILITIES.k_wheel_has_turned_once.desc, /health|HP/); assert.doesNotMatch(ABILITIES.k_wheel_has_turned_once.desc, /MP/);
});

test('Mahoraga comes with his class, never as one of three to choose from', () => {
  for (let s = 1; s <= 10; s++) assert.ok(!(treeOptions('ga_mahoraga', `s${s}`, 'm', 'human') || []).includes('k_mahoraga'), `s${s}`);
  assert.equal(treeOptions('ga_mahoraga', 's1', 'm', 'human').length, 3);
  const c = buildSorcerer('sukuna'); guestTo(c, 100); assert.ok(c.classes.ga_mahoraga >= 1); assert.ok(knownAbilities(c).includes('k_mahoraga'));
  const no = buildSorcerer('sukuna'); delete no.classes.ga_mahoraga; assert.ok(!knownAbilities(no).includes('k_mahoraga'));
});

test('a save in which he was the pick of the three keeps him, and may pick again', () => {
  const c = buildSorcerer('sukuna'); guestTo(c, 100);
  c.rolls['ga_mahoraga:s1'] = 'k_mahoraga'; (c.picked ||= {})['ga_mahoraga:s1'] = 1;
  guestMove(c);
  assert.equal(c.rolls['ga_mahoraga:s1'], treeOptions('ga_mahoraga', 's1', c.sex, c.race)[0]);
  assert.ok(!c.picked['ga_mahoraga:s1']); assert.ok(knownAbilities(c).includes('k_mahoraga'));
});

// The owner's: "Maharaga should automatically start on the field once that class is maxed", and his level "should be 100% of" Sukuna's
const sukunaAt = (general) => { const c = buildSorcerer('sukuna'); guestTo(c, 100); c.classes.ga_mahoraga = general; restore(c); return c; };
const fightOf = (c, o = {}) => { const u = unitFromChar(c, o.side || 'ally', { uid: 'u', controlled: true }), e = unitFromMonster('ogre', o.side === 'enemy' ? 'ally' : 'enemy', { lvl: 60, uid: 'e' }); o.with?.(u); const b = new Battle({ grid: flat(), seed: 3, allies: o.side === 'enemy' ? [e] : [u], enemies: o.side === 'enemy' ? [u] : [e], inv: [], ...o.b }); return { u, e, b, m: b.units.find((q) => q.mid === 'jj_general') }; };

test('with his class full Mahoraga is on the field when the battle begins, and that is his one time', () => {
  assert.ok(!knownAbilities(sukunaAt(9)).includes('k_already_here')); assert.equal(fightOf(sukunaAt(9)).m, undefined, 'one level short: he waits to be called');
  assert.ok(knownAbilities(sukunaAt(10)).includes('k_already_here'));
  const { u, b, m } = fightOf(sukunaAt(10));
  assert.ok(m?.alive && m.stays); assert.equal(m.side, 'ally'); assert.ok(m.controlled, 'yours to order'); assert.equal(m.summoner, 'u');
  assert.ok(Math.max(Math.abs(m.x - u.x), Math.abs(m.z - u.z)) <= 1, 'beside him'); assert.equal(b.units.filter((q) => q.x === m.x && q.z === m.z).length, 1);
  assert.equal(u.mp, u.maxMp, 'no MP'); assert.ok(!u.acted, 'and no turn');
  b.cur = u; assert.equal(b.canUse(u, 'k_mahoraga'), 'Already on the field');
  m.alive = false; assert.equal(b.canUse(u, 'k_mahoraga'), 'Already used');
  assert.match(ABILITIES.k_already_here.desc, /no longer have to call Mahoraga/);
});

test('called or already there, he is as strong, and all of Sukuna\'s level', () => {
  const st = fightOf(sukunaAt(10)), ca = fightOf(sukunaAt(9)); ca.u.x = 6; ca.u.z = 6; ca.b.cur = ca.u; ca.u.acted = false; ca.u.mp = ca.u.maxMp;
  assert.ok(ca.b.act(ca.u, 'k_mahoraga', 6, 5) !== false); const m = ca.b.units.find((q) => q.mid === 'jj_general');
  assert.equal(m.lvl, ca.u.lvl); assert.equal(st.m.lvl, st.u.lvl); assert.equal(st.u.lvl - ca.u.lvl, 1);
  assert.ok(st.m.maxHp >= m.maxHp && st.m.maxHp < m.maxHp * 1.05, `${st.m.maxHp} and ${m.maxHp}`);
  assert.match(ABILITIES.k_mahoraga.desc, /same level as you/);
});

test('a foe\'s Mahoraga is there too, as hard as the world makes his master; one who comes in late brings him along', () => {
  const plain = fightOf(sukunaAt(10), { side: 'enemy' }), hard = fightOf(sukunaAt(10), { side: 'enemy', with: (u) => { u.foeTough = true; u.foeHpK = 1.5; u.foeK = 1.2; } });
  assert.equal(plain.m.side, 'enemy'); assert.ok(!plain.m.controlled || plain.u.controlled); assert.equal(hard.m.maxHp, Math.round(plain.m.maxHp * 1.5)); assert.equal(hard.m.foeK, 1.2);
  const u = unitFromChar(sukunaAt(10), 'ally', { uid: 'u' }), a = unitFromMonster('ogre', 'ally', { lvl: 60, uid: 'a' }), e = unitFromMonster('ogre', 'enemy', { lvl: 60, uid: 'e' }); u.at = 5; u.hint = { x: 0, z: 0 };
  const b = new Battle({ grid: flat(), seed: 3, allies: [a], enemies: [e], coming: [u], inv: [] });
  assert.ok(!b.units.some((q) => q.mid === 'jj_general')); b.arrive(true); assert.ok(b.units.includes(u)); assert.equal(b.units.filter((q) => q.mid === 'jj_general').length, 1);
});

test('hemmed in, with nowhere for him to stand, Sukuna still has the call', () => {
  const g = flat(); g.blocked = new Uint8Array(g.w * g.h).fill(1); g.blocked[0] = 0; g.blocked[g.w * g.h - 1] = 0;
  const u = unitFromChar(sukunaAt(10), 'ally', { uid: 'u' }), e = unitFromMonster('ogre', 'enemy', { lvl: 60, uid: 'e' }), b = new Battle({ grid: g, seed: 3, allies: [u], enemies: [e], inv: [] });
  assert.ok(!b.units.some((q) => q.mid === 'jj_general')); b.cur = u; assert.equal(b.canUse(u, 'k_mahoraga'), null);
});

test('he stands until he is killed: past any number of rounds, past Sukuna, and no spell sends him away', () => {
  const c = sukunaAt(9);
  const u = unitFromChar(c, 'ally', { uid: 'u' }), e = unitFromMonster('ogre', 'enemy', { lvl: 60, uid: 'e' });
  const b = new Battle({ grid: flat(), seed: 3, allies: [u], enemies: [e], inv: [] });
  e.maxHp = e.hp = 1e7; e.s.atk = 0; b.cur = u; u.acted = false; u.mp = u.maxMp;
  assert.ok(b.act(u, 'k_mahoraga', u.x + 1, u.z) !== false);
  const m = b.units.find((q) => q.mid === 'jj_general'); assert.ok(m?.stays, 'he is out');
  for (let i = 0; i < 60; i++) { b.cur = m; b.startTurn(m); b.endTurn(m); }
  assert.ok(m.alive, 'sixty turns later he is still there');
  b.damage(u, 1e9, 'pierce', e, {}); if (u.alive) { u.hp = 0; u.alive = false; } b.checkEnd();
  assert.ok(m.alive, 'Sukuna is down and he is not'); assert.equal(b.state, 'active', 'and the fight is not lost');
  for (let i = 0; i < 6 && b.state === 'active'; i++) { const q = b.next(); if (!q) break; b.runAI(q); }
  assert.ok(e.hp < 1e7, 'he goes on fighting by himself');
  m.hp = 1; m.s.art = {}; for (let i = 0; i < 9 && m.alive; i++) b.damage(m, 1e6, 'pierce', e, {}); b.checkEnd();
  assert.ok(!m.alive); assert.equal(b.state, 'defeat', 'with him gone it is over');
});

test('two dogs, one white and one black, and two toads with wings: as strong as the wolf and the hawk were', () => {
  const c = buildSorcerer('sukuna'), u = unitFromChar(c, 'ally', { uid: 'u' }), e = unitFromMonster('ogre', 'enemy', { lvl: 60, uid: 'e' });
  const b = new Battle({ grid: flat(), seed: 3, allies: [u], enemies: [e], inv: [] });
  b.doSummon(u, ABILITIES.k_divine_dogs, 5, 5); b.doSummon(u, ABILITIES.k_bottomless_well, 8, 8);
  assert.deepEqual(b.units.filter((q) => q.summoner === 'u').map((q) => q.mid), ['jj_dog', 'jj_dog_black', 'jj_toad', 'jj_toad']);
  for (const [ours, was] of [['jj_dog', 'wolf'], ['jj_dog_black', 'wolf'], ['jj_toad', 'hunting_hawk']]) for (const k of ['lvl', 'hp', 'atk', 'def', 'eva', 'move', 'dtype', 'flying']) assert.equal(MONSTERS[ours][k], MONSTERS[was][k], `${ours} ${k}`);
  assert.match(ABILITIES.k_divine_dogs.desc, /one white and one black/); assert.match(ABILITIES.k_bottomless_well.desc, /two winged toads/);
});

test('the wheel stands behind Sukuna once he has the class, and only then', () => {
  const c = buildSorcerer('sukuna'); guestTo(c, 100);
  assert.ok(sukunaModel(c, 'sukuna').userData.rig.wheel); const no = structuredClone(c); delete no.classes.ga_mahoraga; no.classes.gb_ten_shadows = 15;
  assert.ok(!sukunaModel(no, 'sukuna').userData.rig.wheel);
  for (const id of ['sukuna_battle', 'sukuna_heian']) assert.ok(presetModel(id, { wheel: true }).userData.rig.wheel, id);
  assert.ok(!presetModel('gojo', { wheel: true }).userData.rig.wheel);
});

test('everything that comes up out of his shadow has a body, and a skill that calls it', async () => {
  const { SHADOWS } = await import('../js/game/shadowcalls.js');
  for (const id of Object.keys(SHADOWS)) assert.ok(ABILITIES[id], id);
  for (const id of ['divine_dog', 'shadow_elephant', 'shadow_deer', 'shadow_ox', 'shadow_tiger', 'shadow_rabbit', 'well_toad', 'shadow_toad', 'shadow_owl', 'shadow_serpent', 'jj_general', 'jj_agito']) {
    const m = presetModel(id); assert.ok(m.userData.height > 0.3, id);
    for (const st of ['idle', 'walk', 'run', 'dead']) animate(m, 0.05, st); playAction(m, 'slash', 0.4); animate(m, 0.1, 'idle');
  }
});

test('every domain stands for five rounds to the caster\'s own turn, falls with them, and says its name', () => {
  const c = buildSorcerer('sukuna'), u = unitFromChar(c, 'ally', { uid: 'u' }), e = unitFromMonster('ogre', 'enemy', { lvl: 60, uid: 'e' });
  const b = new Battle({ grid: flat(), seed: 3, allies: [u], enemies: [e], inv: [] });
  e.maxHp = e.hp = 1e6;
  const open = () => { b.jjOpen(u, ABILITIES.k_malevolent_shrine); return b.round; };
  let from = open();
  assert.equal(b.jjDom.name, 'Malevolent Shrine');
  const hp = e.hp; b.jjTurn(e); assert.ok(e.hp < hp, 'cut at the start of its turn');
  assert.deepEqual([DOMAIN_ROUNDS, WONDERLAND.rounds, PURGATORY.rounds], [5, 5, 5]); // the owner: "as all domains should last"
  b.round = from + 4; b.jjTurn(u); assert.ok(b.jjDom, 'still up on his fifth turn');
  b.round = from + 5; b.jjTurn(e); assert.ok(b.jjDom, 'a foe who moves before him has its fifth turn in it too');
  b.jjTurn(u); assert.equal(b.jjDom, null);
  assert.ok(b.events.some((x) => x.type === 'text' && /Malevolent Shrine ends/.test(x.text)));
  open(); u.alive = false; b.jjTurn(e); assert.equal(b.jjDom, null, 'nobody holds it up');
});

test('a save made before them has them on loading, unless that world said no', () => {
  const g = makeGame({ gojo: true, sukuna: false });
  for (const id of WHO) delete g.S.npcs[id];
  g.loadState(g.S);
  assert.ok(g.S.npcs.gojo); assert.equal(g.S.npcs.sukuna, undefined);
  g.enableSorcerer('sukuna'); delete g.S.npcs.sukuna; g.loadState(g.S);
  assert.ok(g.S.npcs.sukuna, 'added from Settings: no longer left out');
});

test('an online world made before them gets them from its founder, once', () => {
  const S = makeGame({ gojo: true, sukuna: true }).S;
  for (const id of WHO) delete S.npcs[id];
  assert.equal(sorcerersOnline(S, false), 0, 'another player opening it brings nobody');
  assert.equal(sorcerersOnline(S, true), 2);
  assert.equal(sorcerersOnline(S, true), 0);
  delete S.npcs.sukuna; S.noSorcerer = ['sukuna'];
  assert.equal(sorcerersOnline(S, true), 0);
  assert.ok(S.flags[outFlag('sukuna')], 'and every player of that world knows it');
});

test('each has a first greeting of his own, things to talk about and a way to join', () => {
  const g = makeGame({ gojo: true, sukuna: true }), hello = new Set();
  for (const id of WHO) {
    const npc = g.S.npcs[id], one = buildDialogue(g, 'npc', { npc, ent: null }), two = buildDialogue(g, 'npc', { npc, ent: null });
    assert.notEqual(one.text, two.text, `${id} greets a stranger only once`);
    hello.add(one.text); hello.add(two.text);
    const join = two.opts.find((o) => /travel with me/i.test(o.label));
    assert.ok(join, two.opts.map((o) => o.label).join(' | '));
  }
  assert.equal(hello.size, 4);
});
