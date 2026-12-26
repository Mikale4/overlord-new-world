// Practice fights with your own people and your party (#424, game/practice.js): who can be asked, who can take part, that
// nothing of it is written back to anyone, and what they say before and after.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { buildDialogue } = await import('../js/game/dialogue.js');
const PRAC = await import('../js/game/practice.js');
const CH = await import('../js/rpg/character.js');
const EST = await import('../js/rpg/estate.js');
const TEN = await import('../js/rpg/tenants.js');
const { Battle } = await import('../js/rpg/combat.js');
const { BY_ID, BY_TRAIT, BY_BOND } = await import('../js/data/practicelines.js');
const { PERSONA } = await import('../js/data/personality.js');

function makeGame(cfg = {}) {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false, openPractice: (id) => { g.asked = id; } }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { auto: false };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'jb_warrior', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road', frieren: true, rudeus: true, ...cfg });
  const S = g.S;
  g.recruit(S.npcs.rudeus); g.recruit(S.npcs.frieren);
  S.estate = EST.newEstate('forest', S.t);
  ['manor', 'cottage', 'cottage', 'cottage', 'cottage', 'farm', 'bakery'].forEach((b, i) => { S.estate.lots[i] = { b, done: 1 }; });
  S.coin = 1e6; TEN.syncFolk(S); TEN.assignWork(S);
  const c = CH.newCharacter({ fixedKit: true, name: 'Fall', sex: 'f', race: 'angel', cls: 'jb_warrior', attrs: { str: 14, dex: 10, con: 12, int: 10, wis: 10, cha: 10 } });
  c.id = 'made_fall'; c.traits = ['loyal']; S.companions.made_fall = c;
  S.npcs.made_fall = { id: 'made_fall', name: 'Fall', alive: true, race: 'angel', sex: 'f', role: 'guild_npc', title: 'Red Wings', look: {}, aff: 80, trust: 80, fear: 0, mem: [], place: 'erantel', guildNPC: true };
  (S.made ||= {}).made_fall = { method: 'guild', job: 'guard', types: ['guard'], made: S.t, upkeep: 0 };
  S.guild = { name: 'Red Wings', base: 'er_forsale_a', founded: S.t, members: ['made_fall'], npcBudgetUsed: 0, rooms: {} };
  return g;
}
const stand = (g, id, dx = 3, o = {}) => { const p = g.player.body.pos; g.entities.npc.set(id, { rec: g.S.npcs[id], body: { pos: { x: p.x + dx, y: p.y, z: p.z } }, model: { visible: true }, ...o }); };
const option = (node) => node.opts.find((o) => o?.practice);
const flat = (n = 14) => ({ w: n, h: n, blocked: new Uint8Array(n * n), height: new Float32Array(n * n), water: new Uint8Array(n * n), ox: 0, oz: 0 });
const run = (a, b, seed = 7) => { const B = new Battle({ grid: flat(), seed, allies: a, enemies: b, inv: [] }); for (let i = 0; i < 6000 && B.state === 'active'; i++) { const u = B.next(); if (!u) break; B.runAI(u); } return B; };

test('practice can be asked of your people and of your party, above the attack, and of nobody else', () => {
  const g = makeGame(), S = g.S;
  const steward = Object.values(S.npcs).find((n) => n.title === 'Steward'), guard = Object.values(S.npcs).find((n) => n.role === 'guard' && n.place === 'erantel');
  for (const n of [steward, S.npcs.made_fall]) {
    const node = buildDialogue(g, 'npc', { npc: n }), o = option(node);
    assert.ok(o, `${n.name} can be asked`);
    assert.ok(node.opts.indexOf(o) < node.opts.findIndex((x) => x?.attack), 'and it is not below the attack');
    o.fn(); assert.equal(g.asked, n.id);
  }
  for (const id of ['rudeus', 'frieren']) assert.ok(option(buildDialogue(g, 'companion', { id })), id);
  assert.equal(option(buildDialogue(g, 'npc', { npc: guard })), undefined, 'not a stranger');
  // children, the frail, and those who fear you are left out of it
  const folk = Object.values(S.npcs).filter((n) => n.role === 'tenant'), kids = folk.filter((n) => n.sched === 'child');
  for (const k of kids) assert.equal(PRAC.mine(g, k), false, `${k.name} is a child`);
  steward.fear = 90; assert.equal(PRAC.mine(g, steward), false); steward.fear = 0;
  // and someone of the party by mind control or on a mission is of the party
  S.companions.rudeus.thrall = 1; assert.equal(PRAC.mine(g, S.npcs.rudeus), true); delete S.companions.rudeus.thrall;
});

test('who can take part: you, your party, and your people who stand near and are awake', () => {
  const g = makeGame(), S = g.S;
  const folk = Object.values(S.npcs).filter((n) => n.role === 'tenant' && PRAC.mine(g, n)), guard = Object.values(S.npcs).find((n) => n.role === 'guard' && n.place === 'erantel');
  assert.ok(folk.length >= 4);
  stand(g, folk[0].id); stand(g, folk[1].id, 40); stand(g, folk[2].id, 200); stand(g, folk[3].id, 5, { lying: true }); stand(g, guard.id); stand(g, 'made_fall', 8);
  const ids = PRAC.around(g, folk[0].id).map((f) => f.id);
  assert.deepEqual([...ids].sort(), ['player', 'rudeus', 'frieren', folk[0].id, folk[1].id, 'made_fall'].sort());
  S.companions.rudeus.waitAt = { x: 0, z: 0 };
  assert.ok(!PRAC.around(g, 'made_fall').some((f) => f.id === 'rudeus'), 'not one who waits somewhere else');
  assert.ok(PRAC.around(g, 'rudeus').some((f) => f.id === 'rudeus'), 'unless you are talking to them');
  for (const f of PRAC.around(g, folk[0].id)) { assert.ok(f.lvl > 0 && f.name, f.id); assert.doesNotMatch(f.what, /undefined|jb_/); }
});

test('nothing of the fight is kept: no wound, no mana, nothing used, whoever wins', () => {
  const g = makeGame(), S = g.S, steward = Object.values(S.npcs).find((n) => n.title === 'Steward');
  S.player.hp = 5; S.companions.rudeus.mp = 1; // (hurt before it: they fight rested, and are as hurt as before after it)
  const was = JSON.stringify([S.player, S.companions, S.npcs[steward.id], S.inv, S.coin]);
  const pairs = [[['player'], ['made_fall']], [['player', 'rudeus', 'frieren'], ['made_fall']], [['rudeus'], ['frieren']], [['made_fall', steward.id], ['player']], [['rudeus'], [steward.id, 'made_fall', 'player']]];
  for (const [a, b] of pairs) {
    const s = PRAC.sidesOf(g, a, b);
    assert.equal(s.a.filter((u) => !u.summonOf).length, a.length); assert.equal(s.b.filter((u) => !u.summonOf).length, b.length);
    for (const u of [...s.a, ...s.b]) { assert.equal(u.hp, u.maxHp, `${u.name} starts rested`); assert.notEqual(u.char, S.player); }
    assert.equal(new Set([...s.a, ...s.b].map((u) => u.uid)).size, s.a.length + s.b.length, 'each of them once');
    assert.ok(['victory', 'defeat'].includes(run(s.a, s.b).state), `${a} against ${b} comes to an end`);
    assert.ok(PRAC.sizeUp(g, a, b)?.name, 'and how it looks can be told beforehand');
    assert.equal(JSON.stringify([S.player, S.companions, S.npcs[steward.id], S.inv, S.coin]), was, `${a} against ${b} changed someone`);
  }
});

test('starting one: a bout played by you with nobody else in it, Auto put back afterwards, and the talk that follows', async () => {
  const g = makeGame(), S = g.S; stand(g, 'made_fall');
  g.hidden = []; g.mode = 'explore'; g.interior = () => null; g.buildingAt = () => null;
  let O = null; g.spectateBout = (id, A, B, o) => { O = o; g.battle = { units: [...o.units.a, ...o.units.b] }; };
  const opened = []; g.ui = new Proxy({ toast: () => {}, openDialogue: (n) => opened.push(n), modal: null }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  assert.match(PRAC.startPractice(g, 'made_fall', [], ['made_fall']), /each side/);
  assert.equal(PRAC.startPractice(g, 'made_fall', ['rudeus', 'frieren'], ['made_fall'], { auto: true }), null);
  assert.ok(O.play && O.practice && O.sun === false && O.noSteal);
  assert.equal(O.title, 'Practice: Rudeus Greyrat and Frieren against Fall');
  assert.equal(g.battleView.auto, true);
  assert.ok(g.entities.npc.get('made_fall').battleHidden, 'nobody stands beside their own fight');
  for (const [res, want] of [[{ winner: 'a', rounds: 1 }, /^Rudeus Greyrat and Frieren beat Fall in 1 round\. Nobody was hurt\./], [{ winner: 'b', rounds: 9 }, /^Fall beat Rudeus Greyrat and Frieren in 9 rounds/], [{ winner: 'a', rounds: 80, decision: true }, /^Time was called after 80 rounds/], [{ winner: 'b', rounds: 3, left: true }, /^You stopped the practice there/]]) {
    O.onDone(res); await new Promise((r) => setTimeout(r, 45));
    const n = opened.pop();
    assert.match(n.text, want); assert.ok(n.opts.some((x) => x.label === 'Again, the same') && n.opts.some((x) => x.label === 'Again, with others'));
    assert.ok(n.text.split('\n\n')[1]?.length > 5, 'they say something about it');
  }
  assert.equal(g.battleView.auto, false, 'Auto is as it was before');
  assert.equal(S.companions.made_fall.injured, 0);
});

test('what they say of it is written for everyone, and filled in', () => {
  const g = makeGame(), S = g.S, folk = Object.values(S.npcs).filter((n) => n.role === 'tenant');
  for (const k of Object.keys(BY_TRAIT)) assert.ok(PERSONA[k], `no trait ${k}`);
  for (const [k, L] of [...Object.entries(BY_ID), ...Object.entries(BY_TRAIT), ...Object.entries(BY_BOND)]) for (const how of ['ask', 'won', 'lost', 'time']) if (BY_BOND[k] || L[how]) {
    assert.ok(L[how]?.length, `${k} ${how}`);
    assert.ok(L[how].some((l) => l[0] !== '@'), `${k} ${how}: one that can be said when you were not in it`);
  }
  const lines = new Set();
  let x = 5; const rng = () => (x = (x * 16807) % 2147483647) / 2147483647;
  for (const id of ['made_fall', 'rudeus', 'frieren', ...folk.slice(0, 4).map((n) => n.id)]) for (const t of [...Object.keys(BY_TRAIT), null]) {
    if (S.companions[id]) S.companions[id].traits = t ? [t] : [];
    for (const how of ['ask', 'won', 'lost', 'time']) for (let i = 0; i < 12; i++) { const l = PRAC.says(g, id, how, { rng, vsYou: i % 2 === 1 }); assert.ok(l && !/[{}@]|undefined/.test(l), `${id} ${how}: ${l}`); lines.add(l); }
  }
  assert.ok(lines.size > 90, `${lines.size} different lines`);
});
