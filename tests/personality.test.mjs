// The personalities of the people you make (data/personality.js): traits chosen when you make them and rewritten
// later, each with real effects; their looks designed like your own (Game.createNPC / rewriteMade).
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const CH = await import('../js/rpg/character.js');
const PER = await import('../js/data/personality.js');
const GB = await import('../js/rpg/guildbase.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { canRomance } = await import('../js/game/dialogue.js');

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, rebuildModels() { g.rebuilt = (g.rebuilt || 0) + 1; } };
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
// A guild with a base and a level-17 master, so members can be commissioned.
function withGuild(g) {
  const S = g.S;
  for (let i = 0; i < 16; i++) { CH.gainXP(S.player, CH.xpToNext(CH.totalLevel(S.player) + S.player.pendingLevels)); CH.addClassLevel(S.player, 'fighter'); }
  S.coin = 1e7;
  S.house = Object.keys(g.world.plan.buildings).find((id) => g.world.plan.buildings[id].kind === 'home');
  S.guild = { name: 'Sky Sleeper', base: S.house, founded: S.t, members: [], npcBudgetUsed: 0 };
}

test('every trait is described, and the battle ones are real passives', () => {
  for (const t of PER.PERSONA_ORDER) assert.ok(PER.PERSONA[t].name && PER.PERSONA[t].desc.length > 20, t);
  for (const t of ['devoted', 'loyal', 'righteous', 'cruel', 'fearless', 'cautious']) assert.equal(ABILITIES['pt_' + t]?.kind, 'passive', t);
  assert.deepEqual(PER.cleanTraits(['loyal', 'nonsense', 'loyal', 'cruel', 'studious']), ['loyal', 'cruel'], 'two at most, real ones only');
});

test('traits change the sheet: Defence, damage, fear, experience', () => {
  const c = CH.newCharacter({ name: 'A', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 12, int: 10, wis: 10, cha: 10 } });
  const base = CH.derived(c);
  c.traits = ['loyal'];
  assert.equal(CH.derived(c).def, base.def + 2);
  assert.ok(CH.passives(c).includes('pt_loyal'));
  c.traits = ['fearless'];
  assert.ok(CH.derived(c).immune.includes('fear'));
  assert.ok(CH.derived(c).atkPct > base.atkPct);
  c.traits = ['cautious'];
  assert.ok(CH.derived(c).eva > base.eva && CH.derived(c).atkPct < base.atkPct);
  c.traits = ['righteous'];
  assert.ok(CH.derived(c).bane.undead > 0);
  c.traits = ['studious'];
  const plain = CH.newCharacter({ name: 'B', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 12, int: 10, wis: 10, cha: 10 } });
  const x0 = c.xp, p0 = plain.xp; CH.gainXP(c, 50); CH.gainXP(plain, 50);
  assert.equal(c.xp - x0, Math.round((plain.xp - p0) * 1.2), 'a studious mind learns a fifth faster');
});

test('who walks out over your karma', () => {
  const c = { name: 'A', karma: 0, traits: [] };
  assert.equal(PER.leavesOver(c, -400), null, 'an ordinary companion does not mind');
  assert.ok(PER.leavesOver({ ...c, karma: 200 }, -400), 'a good-hearted one leaves a monster');
  assert.equal(PER.leavesOver({ ...c, karma: 200, traits: ['loyal'] }, -900), null, 'unless loyal');
  assert.equal(PER.leavesOver({ ...c, karma: 200, traits: ['devoted'] }, -900), null, 'or in love');
  assert.ok(PER.leavesOver({ ...c, traits: ['righteous'] }, -150), 'the righteous leave sooner');
  assert.ok(PER.leavesOver({ ...c, traits: ['cruel'] }, 350), 'the cruel leave a saint');
  assert.equal(PER.leavesOver({ ...c, traits: ['cruel'] }, -900), null);
});

test('a commissioned guild member keeps the looks, traits and setting you gave them; the righteous leave at day\'s end', () => {
  const g = makeGame(); withGuild(g);
  const S = g.S;
  const look = { skin: 0xf2d6ba, hair: 0x6a4a2a, hairStyle: 3, shirt: 0x5a6a7a, sex: 'f' };
  const r = g.createNPC('guild', { name: 'Albeda', sex: 'f', lvl: 1, type: 'fighter', race: 'elf', cls: 'fighter', look, traits: ['righteous', 'studious', 'cruel'], personality: 'Overseer of the guild.' });
  assert.equal(r.err, null);
  const c = S.companions[r.id];
  assert.deepEqual(c.traits, ['righteous', 'studious']);
  assert.equal(c.personality, 'Overseer of the guild.');
  for (const k of ['skin', 'hair', 'hairStyle', 'shirt']) { assert.equal(c.look[k], look[k], k); assert.equal(S.npcs[r.id].look[k], look[k], 'her figure in the world: ' + k); }
  assert.ok(S.party.includes(r.id));
  S.player.karma = -150;
  g.daily(1);
  assert.ok(!S.party.includes(r.id), 'she will not stand beside you');
});

test('rewriting someone: only where they are; looks, traits and setting change, and a guild member written to love you can be courted', () => {
  const g = makeGame(); withGuild(g);
  const S = g.S;
  const r = g.createNPC('guild', { name: 'Albeda', sex: 'f', lvl: 1, type: 'guard', race: 'human', cls: 'fighter', look: { skin: 0xe8b894 }, traits: [], personality: '' });
  const c = S.companions[r.id], n = S.npcs[r.id];
  assert.ok(!S.party.includes(r.id), 'a guard stays at home');
  assert.equal(canRomance(g, n), false, 'guild members are not courted');
  g.buildingAt = () => null;
  assert.match(g.rewriteMade(r.id, { name: 'Albedo', sex: 'f', look: {}, traits: ['devoted'] }), /not with you/);
  assert.equal(c.name, 'Albeda');
  g.buildingAt = () => S.guild.base; // at home with her
  assert.equal(g.rewriteMade(r.id, { name: 'Albedo', sex: 'f', look: { hair: 0x1a1a1a, hairStyle: 0 }, traits: ['devoted'], personality: 'In love with the guild master.' }), null);
  assert.equal(c.name, 'Albedo'); assert.equal(n.name, 'Albedo');
  assert.equal(c.look.hair, 0x1a1a1a); assert.equal(n.look.hair, 0x1a1a1a);
  assert.deepEqual(c.traits, ['devoted']);
  assert.equal(c.personality, 'In love with the guild master.');
  assert.ok(g.rebuilt > 0, 'her figure in the world is rebuilt');
  assert.ok(n.aff >= 90 && n.trust >= 80);
  assert.equal(canRomance(g, n), true, 'now she can be courted');
  n.aff = 10; g.personaFloor(r.id); assert.equal(n.aff, 90, 'and her love does not fade');
});

test('a diligent member trains harder in the yard', () => {
  const g = makeGame(); withGuild(g);
  const S = g.S;
  const mk = (traits) => { const r = g.createNPC('guild', { name: 'T' + traits.length, sex: 'm', lvl: 1, type: 'guard', race: 'human', cls: 'fighter', look: {}, traits }); S.made[r.id].job = null; return S.companions[r.id]; }; // idle at the base
  const lazy = mk([]), keen = mk(['diligent']);
  S.guild.rooms = { yard: true };
  const x0 = [lazy.xp, keen.xp];
  GB.guildDaily(S, 3);
  const gained = [lazy.xp - x0[0], keen.xp - x0[1]];
  assert.ok(gained[0] > 0);
  assert.equal(gained[1], Math.round(gained[0] * 1.25));
});
