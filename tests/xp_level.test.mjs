// Experience after a won battle (game.js battleXP): never split, and each member paid by their OWN level against
// each foe's, as if they had fought alone. A level 65 friend in the party must not make a troll worth less to a
// level 4 (it used to: the factor went by the party's average level). The same for a character away in co-op
// (game/coopaway.js fightGains with who, fightGainsBy).
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const { Game, DEFAULT_SETTINGS, battleXP, xpEach } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const A = await import('../js/game/coopaway.js');
const { MONSTERS, monsterXP } = await import('../js/data/monsters.js');
const CH = await import('../js/rpg/character.js');
const { newCharacter, addClassLevel, gainXP } = CH;

const troll = () => ({ base: monsterXP('troll', 18), lvl: 18, first: false });

test('each is paid by their own level: a level 65 beside you takes nothing from you', () => {
  const kills = [troll()];
  const low = battleXP(kills, 4, { n: 3 }), alone = battleXP(kills, 4, { n: 1 }), high = battleXP(kills, 65, { n: 3 });
  assert.equal(low.xp, alone.xp, 'the same as fighting it alone');
  assert.equal(low.xp, Math.round(kills[0].base * 2.5), 'a foe 14 levels above you: the most there is (×2.5)');
  assert.equal(high.xp, Math.round(kills[0].base * 0.1), 'far below you: the least (×0.1)');
  // what the old average-level factor gave the level 4 in a party of 4, 4 and 65: about a quarter of that
  const avg = (4 + 4 + 65) / 3, old = Math.round(kills[0].base * Math.min(2.5, Math.max(0.1, 1 + (18 - avg) * 0.12)));
  assert.ok(low.xp > old * 3, `${low.xp} now, ${old} before`);
});

test('firsts, a sparring bout and a team out with you, each by their own level', () => {
  const k = { ...troll(), first: true };
  const a = battleXP([k], 10, { n: 2 }), b = battleXP([k], 20, { n: 2 });
  assert.ok(a.first > b.first && a.first > 0, 'the first of its kind pays by your own level too');
  assert.equal(battleXP([k], 10, { n: 2, spar: true }).xp, Math.round(a.xp * 0.3));
  assert.equal(battleXP([k], 10, { n: 2, helpers: 2 }).xp, Math.round(a.xp * 2 / 4), 'a team takes its part');
});

test('the victory line: "each" when all got the same, else each by name', () => {
  assert.equal(xpEach([['you', 120], ['Rimuru', 120]]), '+120 XP each');
  assert.equal(xpEach([['you', 120]]), '+120 XP');
  assert.equal(xpEach([['you', 300], ['Rimuru', 280], ['Frieren', 12]]), 'XP you +300, Rimuru +280, Frieren +12');
});

test('away in co-op: each by their own level as well', () => {
  const hero = (lvl, id, isPlayer) => {
    const c = newCharacter({ fixedKit: true, name: id, race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 12, int: 10, wis: 10, cha: 10 } });
    for (let i = 1; i < lvl; i++) { gainXP(c, 1e6); addClassLevel(c, 'fighter'); }
    c.pendingLevels = 0; c.id = id; c.isPlayer = isPlayer;
    return c;
  };
  const me = hero(4, 'me', true), big = hero(15, 'big', false), foes = [['troll', 18]];
  const by = A.fightGainsBy([me, big], foes);
  assert.equal(by.player, A.fightGains({ chars: [me] }, foes).xp, 'the player: as if alone');
  assert.ok(by.player > by.big, 'the higher level learns less from it');
  assert.equal(A.xpEachOf([me, big], { player: 50, big: 20 }), 'you +50 XP, big +20 XP');
  assert.ok(MONSTERS.troll);
});

// the real end of a battle (game.js endBattle), as tests/milestones.test.mjs runs it
function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: false } };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {} };
  g.scenes = { start: () => false, active: null, clearActors() {}, yielded: (_, f) => f() };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Test', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road' });
  g.autosave = () => {};
  return g;
}
const xpOf = (c) => { let t = c.xp; for (let L = 1; L < CH.totalLevel(c) + c.pendingLevels; L++) t += CH.xpToNext(L); return t; };
function winTroll(g) {
  g.S.slain = { troll: 1 }; // not a first: only the fight itself
  const me = unitFromChar(g.S.player, 'ally', { uid: 'player' }), t = unitFromMonster('troll', 'enemy', {});
  t.alive = false;
  const units = [me, t];
  g.endBattle({ state: 'victory', units, meta: {}, results: () => ({ state: 'victory', coin: 0, items: [], units }) });
  return t;
}

test('a troll beaten with a level 65 friend teaches you as much as beating it alone', () => {
  const solo = makeGame(), s0 = xpOf(solo.S.player);
  winTroll(solo);
  const alone = xpOf(solo.S.player) - s0;
  const duo = makeGame(), big = newCharacter({ fixedKit: true, id: 'big', name: 'Big', race: 'elf', cls: 'mage', attrs: { str: 8, dex: 14, con: 12, int: 18, wis: 14, cha: 10 } });
  for (let i = 1; i < 65; i++) { gainXP(big, 1e9); addClassLevel(big, 'mage', true); }
  big.pendingLevels = 0; big.xp = 0;
  duo.S.companions.big = big; duo.S.party.push('big');
  assert.equal(duo.partyChars().length, 2);
  const d0 = xpOf(duo.S.player), b0 = xpOf(big);
  winTroll(duo);
  assert.ok(alone > 0);
  assert.equal(xpOf(duo.S.player) - d0, alone, 'the same to you, whoever else is in the party');
  assert.ok(xpOf(big) - b0 < alone / 10, 'the level 65 learns little from it');
  assert.ok(duo.toasts.some((t) => /Victory! XP you \+\d+, Big \+\d+/.test(t)), duo.toasts.join(' | '));
});
