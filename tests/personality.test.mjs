// The personalities of the people you make (data/personality.js): traits chosen when you make them and rewritten
// later, each with real effects; their looks designed like your own (Game.createNPC / rewriteMade).
import test from 'node:test';
import assert from 'node:assert/strict';
import { teachJobs, job } from './when.mjs';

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
  const c = CH.newCharacter({ fixedKit: true, name: 'A', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 12, int: 10, wis: 10, cha: 10 } });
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
  const plain = CH.newCharacter({ fixedKit: true, name: 'B', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 12, int: 10, wis: 10, cha: 10 } });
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
  const S = g.S; teachJobs(S.player);
  const look = { skin: 0xf2d6ba, hair: 0x6a4a2a, hairStyle: 3, shirt: 0x5a6a7a, sex: 'f' };
  const r = g.createNPC('guild', { name: 'Albeda', sex: 'f', lvl: 1, type: 'fighter', race: 'elf', cls: job('fighter'), look, traits: ['righteous', 'studious', 'cruel'], personality: 'Overseer of the guild.' });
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
  const S = g.S; teachJobs(S.player);
  const r = g.createNPC('guild', { name: 'Albeda', sex: 'f', lvl: 1, type: 'guard', race: 'human', cls: job('fighter'), look: { skin: 0xe8b894 }, traits: [], personality: '' });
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
  const S = g.S; teachJobs(S.player);
  const mk = (traits) => { const r = g.createNPC('guild', { name: 'T' + traits.length, sex: 'm', lvl: 1, type: 'guard', race: 'human', cls: job('fighter'), look: {}, traits }); S.made[r.id].job = null; S.companions[r.id].talent = 'iron_will'; return S.companions[r.id]; }; // idle at the base; the same Born Talent, so only the trait differs
  const lazy = mk([]), keen = mk(['diligent']);
  S.guild.rooms = { yard: true };
  const x0 = [lazy.xp, keen.xp];
  GB.guildDaily(S, 3);
  const gained = [lazy.xp - x0[0], keen.xp - x0[1]];
  assert.ok(gained[0] > 0);
  assert.equal(gained[1], Math.round(gained[0] * 1.25));
});

// ---- the newer traits ----
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const NPCS = await import('../js/sim/npcs.js');
const { jealousy } = await import('../js/game/dialogue.js');
const grid = (w = 11, h = 9) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const fighter = (traits = [], name = 'A') => Object.assign(CH.newCharacter({ fixedKit: true, name, race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 12, int: 10, wis: 10, cha: 10 } }), { traits });
const fight = (us, foes) => {
  const b = new Battle({ grid: grid(), seed: 3, allies: us, enemies: foes, inv: [] });
  us.forEach((u, i) => { u.x = 3; u.z = 3 + i; }); foes.forEach((f, i) => { f.x = 7 + i; f.z = 4; });
  b.cur = us[0]; b.events.length = 0;
  return b;
};

test('twenty traits, every one described, and the new battle ones are real passives', () => {
  assert.equal(PER.PERSONA_ORDER.length, 20);
  for (const t of ['hotheaded', 'vengeful', 'protective', 'glutton', 'nightowl', 'stoic', 'lazy', 'jealous', 'cowardly']) assert.equal(ABILITIES['pt_' + t]?.kind, 'passive', t);
  for (const t of ['greedy', 'thrifty', 'charming']) assert.ok(!ABILITIES['pt_' + t], `${t} works through the party, not the sheet`);
});

test('the new traits change the sheet and the battle unit', () => {
  const base = CH.derived(fighter());
  const hot = unitFromChar(fighter(['hotheaded']), 'ally');
  assert.ok(hot.traits.has('fury')); assert.equal(CH.derived(fighter(['hotheaded'])).def, Math.max(0, base.def - 2));
  const pro = unitFromChar(fighter(['protective']), 'ally');
  assert.ok(pro.traits.has('zoc')); assert.equal(CH.derived(fighter(['protective'])).def, base.def + 1);
  const stoic = CH.derived(fighter(['stoic']));
  assert.ok(stoic.immune.includes('charm') && stoic.immune.includes('sleep')); assert.equal(stoic.mdef, base.mdef + 2);
  assert.ok(CH.derived(fighter(['glutton'])).maxHp > base.maxHp);
  assert.equal(CH.derived(fighter(['lazy'])).regen, 0.03);
  assert.ok(CH.derived(fighter(['jealous'])).atkPct > base.atkPct);
  const cow = CH.derived(fighter(['cowardly']));
  assert.ok(cow.eva === base.eva + 6 && cow.move === base.move + 1 && cow.atkPct < base.atkPct);
  assert.equal(unitFromChar(fighter(['cowardly']), 'ally').style, 'coward', 'under the AI they run when hurt');
  // the night owl: only known in battle, where the hour is
  const owl = fighter(['nightowl']);
  assert.equal(CH.derived(owl).acc, base.acc, 'the sheet, with no hour, shows no change');
  assert.equal(CH.derived(owl, { night: true }).acc, base.acc + 10);
  assert.equal(CH.derived(owl, { night: true }).eva, base.eva + 10);
  assert.equal(CH.derived(owl, { night: false }).acc, base.acc - 5);
  assert.equal(unitFromChar(owl, 'ally', { ctx: { night: true } }).s.eva, base.eva + 10);
});

test('Vengeful: when someone on their side falls, they deal 25% more damage for 3 turns', () => {
  const avenger = unitFromChar(fighter(['vengeful']), 'ally'), friend = unitFromChar(fighter([], 'Bo'), 'ally'), plain = unitFromChar(fighter([], 'Cy'), 'ally');
  const g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  const b = fight([avenger, friend, plain], [g]);
  b.damage(friend, friend.hp + 99, 'blunt', g, {});
  assert.ok(!friend.alive);
  const st = b.stat(avenger, 'atk_up');
  assert.ok(st && st.turns === 3 && st.value === 0.25);
  assert.ok(!b.has(plain, 'atk_up'), 'only the vengeful');
  assert.ok(b.events.some((e) => e.label === 'Vengeance'));
  // a foe falling does not count
  avenger.statuses = [];
  b.damage(g, g.hp + 99, 'blunt', avenger, {});
  assert.ok(!b.has(avenger, 'atk_up'));
});

test('Cowardly: badly hurt, they sometimes panic; fearless ones never do', () => {
  const c = unitFromChar(fighter(['cowardly']), 'ally'), g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  const b = fight([c], [g]);
  let panics = 0;
  for (let i = 0; i < 60; i++) { c.statuses = []; c.hp = Math.floor(c.maxHp * 0.2); b.cur = c; b.startTurn(c); if (b.has(c, 'fear')) panics++; }
  assert.ok(panics > 8 && panics < 35, `about one in three (${panics}/60)`);
  c.statuses = []; c.hp = c.maxHp; b.startTurn(c); assert.ok(!b.has(c, 'fear'), 'not when healthy');
  const brave = unitFromChar(fighter(['cowardly', 'fearless']), 'ally');
  const b2 = fight([brave], [unitFromMonster('goblin', 'enemy', { lvl: 1 })]);
  for (let i = 0; i < 30; i++) { brave.hp = 2; b2.startTurn(brave); }
  assert.ok(!b2.has(brave, 'fear'));
});

test('Glutton: food heals half again as much, in the field and in battle', () => {
  const g = makeGame(), S = g.S;
  const glut = fighter(['glutton']), plain = fighter();
  for (const c of [glut, plain]) { c.hp = 1; CH.invAdd(S.inv, 'roast_meat', 1); g.useItem('roast_meat', c); }
  assert.equal(plain.hp, 21); assert.equal(glut.hp, 31);
  const u = unitFromChar(fighter(['glutton']), 'ally'), v = unitFromChar(fighter([], 'B'), 'ally');
  assert.equal(u.s.foodPct, 0.5); assert.equal(v.s.foodPct, 0);
});

test('Greedy, Thrifty and Charming work through the party', () => {
  const g = makeGame(), S = g.S;
  const n = Object.values(S.npcs).find((m) => m.role === 'merchant' || m.shop) || Object.values(S.npcs)[0];
  const before = g.priceMods(n);
  const pal = fighter(['thrifty'], 'Pal'); pal.id = 'pal'; S.companions.pal = pal; S.party.push('pal');
  assert.ok(Math.abs(g.priceMods(n) - (before - 0.05)) < 1e-9, 'a thrifty friend haggles 5% off');
  assert.equal(PER.coinMul(g.partyChars()), 1);
  pal.traits = ['greedy'];
  assert.equal(PER.coinMul(g.partyChars()), 1.15);
  pal.traits = ['charming'];
  NPCS.GOODWILL.mul = PER.warmth(g.partyChars());
  const m = { mem: [], aff: 0, trust: 0, fear: 0 };
  for (let i = 0; i < 4; i++) NPCS.remember(m, 1, 'chat', { aff: 4 });
  assert.equal(m.aff, 20, '16 affection becomes 20');
  NPCS.remember(m, 1, 'insult', { aff: -10 });
  assert.equal(m.aff, 10, 'losses are not softened');
  NPCS.GOODWILL.mul = 1;
});

test('Jealous: courting or marrying someone else costs 15 affection', () => {
  const g = makeGame(), S = g.S;
  const ids = Object.keys(S.npcs);
  const [jid, oid, target] = ids;
  S.companions[jid] = fighter(['jealous'], 'J'); S.companions[oid] = fighter([], 'O');
  const a0 = S.npcs[jid].aff, o0 = S.npcs[oid].aff;
  jealousy(g, S.npcs[target], 2, 'courting');
  assert.equal(S.npcs[jid].aff, Math.max(-100, a0 - 15));
  assert.equal(S.npcs[oid].aff, o0, 'others do not mind');
  jealousy(g, S.npcs[jid], 3, 'married');
  assert.equal(S.npcs[jid].aff, Math.max(-100, a0 - 15), 'marrying them is no cause for jealousy');
});

test('Lazy works a quarter less; diligent and lazy cancel to a little under par', () => {
  assert.equal(PER.workMul({ traits: ['lazy'] }), 0.75);
  assert.equal(PER.workMul({ traits: ['diligent', 'lazy'] }), 1.25 * 0.75);
});
