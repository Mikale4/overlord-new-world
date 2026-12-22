// World difficulty (rpg/difficulty.js): Easy, Normal, Hard and Insane, chosen when a world is made. Normal is the game
// as it was; the others change foes (health, harm, how many, how they fight, how soon they notice), road ambushes,
// rewards, prices, what mends a wound and what losing means. Insane alone has one life.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), key: (i) => [...store.keys()][i] ?? null, get length() { return store.size; } };

const DF = await import('../js/rpg/difficulty.js');
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const { newCharacter } = await import('../js/rpg/character.js');
const { rollLoot, MONSTERS } = await import('../js/data/monsters.js');
const { ambushParty, journeyQuote } = await import('../js/rpg/travel.js');
const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { RNG } = await import('../js/core/math.js');
const { DAY, HOUR } = await import('../js/sim/time.js');
const CH = await import('../js/rpg/character.js');
const LS = await import('../js/game/localsave.js');

const flatGrid = (w = 13, h = 11) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const at = (d) => ({ difficulty: d });

function makeGame(difficulty) {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Test', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road', difficulty });
  g.player.body.pos.x = 1000; g.player.body.pos.z = 20;
  g.mode = 'explore';
  return g;
}

test('a save without a difficulty is Normal, and Normal changes nothing', () => {
  assert.equal(DF.diffId({}), 'normal');
  assert.equal(DF.diffId({ difficulty: 'nonsense' }), 'normal');
  const S = at('normal'), wolf = unitFromMonster('wolf', 'enemy', { lvl: 3 }), hp = wolf.maxHp;
  DF.toughen([wolf], S);
  assert.equal(wolf.maxHp, hp);
  assert.equal(wolf.foeK || 1, 1);
  const members = [['wolf', 3], ['wolf', 3]];
  assert.deepEqual(DF.packSize(S, members.slice(), new RNG(1), () => true), members);
  for (const k of ['noticeK', 'ambushK', 'xpK', 'coinK', 'rareK', 'buyK', 'sellK']) assert.equal(DF[k](S), 1, k);
  assert.equal(DF.healsDaily(S), true);
});

test('Hard and Insane foes: more health once, more harm; your side untouched; copies leave the originals alone', () => {
  for (const [d, hk, dk] of [['easy', 0.75, 0.75], ['hard', 1.25, 1.15], ['insane', 1.5, 1.35]]) {
    const S = at(d), wolf = unitFromMonster('wolf', 'enemy', { lvl: 3 }), hp = wolf.maxHp;
    const me = unitFromChar(newCharacter({ fixedKit: true, name: 'Me', race: 'human', cls: 'fighter', isPlayer: true }), 'ally', {}), mine = me.maxHp;
    DF.toughen([wolf, me], S);
    DF.toughen([wolf], S); // (a second time changes nothing)
    assert.equal(wolf.maxHp, Math.round(hp * hk), d);
    assert.equal(wolf.foeK, dk, d);
    assert.equal(me.maxHp, mine, 'the player side is not touched');
    assert.equal(me.foeK, undefined);
    assert.equal(Math.round(DF.baseHp(wolf)), hp, 'its own health can be had back (a wounded foe remembered)');
    const fresh = unitFromMonster('wolf', 'enemy', { lvl: 3 }), [copy] = DF.toughened([fresh], S);
    assert.equal(fresh.maxHp, hp, 'the original is untouched');
    assert.equal(copy.maxHp, Math.round(hp * hk));
  }
  assert.equal(unitFromMonster('wolf', 'enemy', { lvl: 3 }).easyAI, undefined);
  const e = unitFromMonster('wolf', 'enemy', { lvl: 3 }); DF.toughen([e], at('easy'));
  assert.equal(e.easyAI, true, 'Easy foes fight plainly');
});

test('in a fight, a foe\'s blows land harder on Hard, softer on Easy', () => {
  const hit = (d) => {
    const me = unitFromChar(newCharacter({ fixedKit: true, name: 'Me', race: 'human', cls: 'fighter', isPlayer: true }), 'ally', {});
    me.hp = me.maxHp = 5000;
    const ogre = unitFromMonster('ogre', 'enemy', { lvl: 8 });
    if (d) DF.toughen([ogre], at(d));
    const b = new Battle({ grid: flatGrid(), seed: 5, allies: [me], enemies: [ogre], inv: [] });
    return b.damage(me, 100, 'physical', ogre);
  };
  const base = hit(null), hard = hit('hard'), easy = hit('easy');
  assert.ok(base > 0);
  assert.ok(Math.abs(hard / base - 1.15) < 0.05, `hard ${hard} vs ${base}`);
  assert.ok(Math.abs(easy / base - 0.75) < 0.05, `easy ${easy} vs ${base}`);
});

test('group sizes: one fewer on Easy (never none), more on Hard and Insane; someone of the story or a boss is never copied or dropped', () => {
  const plain = (m) => m !== 'boss';
  const two = () => [['wolf', 3], ['wolf', 2]];
  assert.equal(DF.packSize(at('easy'), two(), new RNG(1), plain).length, 1);
  assert.equal(DF.packSize(at('easy'), [['wolf', 3]], new RNG(1), plain).length, 1, 'never fewer than one');
  assert.equal(DF.packSize(at('hard'), two(), new RNG(1), plain).length, 3);
  assert.equal(DF.packSize(at('hard'), [['wolf', 3]], new RNG(1), plain).length, 1, 'Hard leaves one alone');
  let two2 = 0;
  for (let i = 0; i < 200; i++) { const n = DF.packSize(at('insane'), [['wolf', 3]], new RNG(i + 1), plain).length; assert.ok(n === 2 || n === 3); if (n === 3) two2++; }
  assert.ok(two2 > 30 && two2 < 120, `sometimes two more (${two2}/200)`);
  const boss = DF.packSize(at('easy'), [['boss', 9], ['wolf', 3]], new RNG(1), plain);
  assert.deepEqual(boss.map((m) => m[0]), ['boss'], 'Easy drops the plain one, not the boss');
  const lone = DF.packSize(at('insane'), [['boss', 9]], new RNG(1), plain);
  assert.deepEqual(lone.map((m) => m[0]), ['boss'], 'nothing to copy: the boss stands alone');
  // the road's own ambushes (rpg/travel.js)
  const r = new RNG(3), road = ambushParty('capital', 5, () => r.float(0, 1)), r2 = new RNG(3), hard = ambushParty('capital', 5, () => r2.float(0, 1), at('hard'));
  assert.ok(hard.members.length > road.members.length);
});

test('road ambushes: more on Hard and Insane, fewer on Easy', () => {
  const S = makeGame('normal').S, q = (d) => { S.difficulty = d; return journeyQuote(S, 'capital', 'walk').risk; };
  const n = q('normal');
  assert.ok(q('easy') < n && n < q('hard') && q('hard') < q('insane'));
});

test('rare drops are more likely on Insane; common ones stay as they are', () => {
  const id = Object.keys(MONSTERS).find((m) => (MONSTERS[m].loot || []).some(([, ch]) => ch < 0.2) && (MONSTERS[m].loot || []).some(([, ch]) => ch >= 1 / 3));
  assert.ok(id, 'a monster with a rare and a common drop');
  const rare = MONSTERS[id].loot.find(([, ch]) => ch < 0.2)[0];
  const count = (k) => { let n = 0; const rng = new RNG(9); for (let i = 0; i < 4000; i++) if (rollLoot(rng, id, k).items.some(([it]) => it === rare)) n++; return n; };
  assert.ok(count(1.5) > count(1) * 1.3, 'half again as likely');
});

test('friendly bouts are untouched: the arena, practice, Zenberu, another player', () => {
  for (const m of [{ arena: 'arwintar' }, { spar: true }, { unhurt: true }, { coopPvp: true }, { coopAway: true }, { sport: true }]) assert.equal(DF.friendly(m), true, JSON.stringify(m));
  assert.equal(DF.friendly({}), false);
  assert.equal(DF.friendly({ lethal: true }), false);
});

test('shops: dearer on Hard and Insane, kinder on Easy; Insane pays less for what you sell', () => {
  const g = makeGame('normal'), id = 'potion_healing';
  const buy = (d) => { g.S.difficulty = d; return g.buyPrice(id); }, sell = (d) => { g.S.difficulty = d; return g.sellPrice(id); };
  const b = buy('normal'), s = sell('normal');
  assert.ok(buy('easy') < b && b < buy('hard') && buy('hard') < buy('insane'));
  assert.ok(sell('easy') >= s && sell('insane') < s);
});

test('wounds: on Hard only a night in a real bed mends one, on Insane two; on Easy any rest does', () => {
  const S = at('hard'), c = {};
  assert.equal(DF.restMends(S, c, 8, true, false), false, 'not on the ground');
  assert.equal(DF.restMends(S, c, 8, false, true), false, 'not awake');
  assert.equal(DF.restMends(S, c, 8, true, true), true);
  const I = at('insane'), d = {};
  assert.equal(DF.restMends(I, d, 8, true, true), false, 'one night is not enough');
  assert.equal(DF.restMends(I, d, 8, true, true), true, 'the second is');
  assert.equal(DF.restMends(at('easy'), {}, 1, false, false), true);
  assert.equal(DF.healsDaily(S), false);
  // and in the game: Hard, wounded, a day goes by and it is still there; a bed mends it
  const g = makeGame('hard'), P = g.S.player;
  g.advanceTime(20 * DAY + 8 * HOUR);
  P.injured = 2;
  g.advanceTime(DAY);
  assert.ok(P.injured, 'the turn of the day does not mend it on Hard');
  g.rest(8, true, 'outdoors');
  assert.ok(P.injured, 'nor a night on the ground');
  g.rest(8, true, 'bed');
  assert.equal(P.injured, 0, 'a night in a bed does');
});

test('Easy: beaten by monsters, you are left for dead in town, not killed', () => {
  const g = makeGame('easy'), S = g.S;
  S.coin = 400;
  g.defeat({ meta: {}, units: [{ side: 'enemy', name: 'Dire Wolf', tags: ['beast'], alive: true }] });
  assert.equal(S.dead, false);
  assert.notEqual(g.mode, 'dead');
  assert.equal(S.coin, 300, 'a quarter of the purse');
  assert.ok(S.player.injured, 'and wounded');
});

test('Insane: one life. Its end is saved at once and no save of it loads again, even one brought back from a file', () => {
  store.clear();
  const g = makeGame('insane'), S = g.S;
  assert.ok(S.life, 'an Insane world alone has a life');
  assert.equal(g.save('1', true), true);
  assert.equal(g.save('2', true), true);
  assert.match(g.loadBlock('1') || '', /only the latest/, 'an older save of the life cannot be loaded');
  assert.equal(g.loadBlock('2'), null, 'the latest can');
  g.defeat({ meta: {}, units: [{ side: 'enemy', name: 'Elder Lich', tags: ['undead'], alive: true }] });
  assert.equal(S.dead, true);
  assert.ok(S.ended, 'the record of who it was');
  for (const slot of ['1', '2', 'auto']) assert.match(g.loadBlock(slot) || '', /ended/, slot);
  assert.equal(g.load('2'), false);
  const rec = g.livesKept()[S.life];
  assert.ok(rec?.ended && rec.ended.name === 'Test', 'kept as a record');
  // a save brought back from a file: this device knows the life has ended
  const old = LS.json(g.savePrefix() + '1');
  assert.equal(g.loadState(old), false);
  // Normal and Hard: no life at all
  assert.equal(makeGame('hard').S.life, undefined);
});

test('changing the difficulty later: never up to Insane, online by a vote', async () => {
  const { VOTE_TEXT } = await import('../js/game/coopvote.js');
  assert.match(VOTE_TEXT.difficulty({ diff: 'hard' }), /Hard/);
  const CS = await import('../js/game/coopsync.js');
  const g = makeGame('hard');
  const idx = CS.index(g.S);
  assert.equal(idx.get('difficulty'), '"hard"', 'the difficulty is part of the shared world');
  assert.equal(DF.sharedDiff(CS.whole(g.S)), 'hard', 'a joiner reads it from the host\'s world');
  assert.equal(DF.sharedDiff(null), 'normal');
});
