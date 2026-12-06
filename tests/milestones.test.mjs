// Experience for firsts (rpg/milestones.js): turning points of the story, the first time you stand somewhere named,
// the first kill of each kind of monster, the first of each recipe made and of each grade of lock picked. Each once a
// game: none of it can be farmed.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { PLACES } = await import('../js/world/geo.js');
const { RECIPES } = await import('../js/data/items.js');
const { unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const MS = await import('../js/rpg/milestones.js');
const CH = await import('../js/rpg/character.js');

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
// all the experience a character has had (c.xp is only what is towards the next level)
const xpOf = (c) => { let t = c.xp; for (let L = 1; L < CH.totalLevel(c) + c.pendingLevels; L++) t += CH.xpToNext(L); return t; };
// a won fight against these monsters (all dead), you alone on your side
function win(g, mids, meta = {}) {
  const me = unitFromChar(g.S.player, 'ally', { uid: 'player' });
  const foes = mids.map((m) => { const u = unitFromMonster(m, 'enemy', {}); u.alive = false; return u; });
  const units = [me, ...foes];
  g.endBattle({ state: 'victory', units, meta, results: () => ({ state: 'victory', coin: 0, items: [], units }) });
}

test('a first is claimed once, and sized against the level you are working towards', () => {
  const S = { t: 5 };
  assert.equal(MS.claim(S, 'place', 'carne'), true);
  assert.equal(MS.claim(S, 'place', 'carne'), false);
  assert.equal(MS.had(S, 'place', 'carne'), true);
  assert.equal(MS.had(S, 'place', 'hollin'), false);
  const c = CH.newCharacter({ name: 'x', race: 'human' });
  CH.addClassLevel(c, 'fighter', true);
  const lo = MS.amount(c, 0.25);
  assert.equal(lo, Math.round(CH.xpToNext(1) * 0.25));
  for (let i = 0; i < 9; i++) { c.pendingLevels++; CH.addClassLevel(c, 'fighter'); }
  assert.ok(MS.amount(c, 0.25) > lo * 3, 'worth as much of a level at 10 as at 1');
  assert.ok(MS.amount(c, 0.25) < CH.xpToNext(10), 'never a whole level by itself');
  assert.equal(MS.amount(c, 0.0001), 5, 'never less than 5');
});

test('turning points come from the flags the story sets when you change it, with the value that means you did', () => {
  assert.equal(MS.turnForFlag('hollin.saved', 1), 'hollin');
  assert.equal(MS.turnForFlag('hollin.saved', 0), null, 'unset is not a turning point');
  assert.equal(MS.turnForFlag('sixarms.zero', 'you'), 'zero');
  assert.equal(MS.turnForFlag('sixarms.zero', 'sebas'), null, 'Sebas beating him is not yours');
  assert.equal(MS.turnForFlag('carne.emmots', 1), 'emmots');
  assert.equal(MS.turnForFlag('clementine.dead', 1), null, 'her death by someone else\'s hand is not yours');
  assert.equal(MS.turnForKill('clementine'), 'clementine');
  assert.equal(MS.turnForFlag('clementine.spared', 1), 'clementine', 'beaten and spared counts the same');
  for (const [k, T] of Object.entries(MS.TURNS)) {
    assert.ok(T.w > 0 && T.w <= 0.5, k);
    assert.ok(T.text && (T.flags?.length || T.kill), k);
  }
});

test('in the game: a turning point pays the party once, and journals it', () => {
  const g = makeGame(), S = g.S, p = S.player;
  const x0 = xpOf(p);
  g.setFlag('hollin.saved', 1);
  const got = xpOf(p) - x0;
  assert.ok(got >= MS.amount(p, MS.TURNS.hollin.w), 'a quarter-and-more of a level (your own XP bonuses apply)');
  assert.ok(S.journal.some((j) => /Turning point: You stood in the knights' way/.test(j.text) && j.text.includes(`+${got} XP`)));
  g.setFlag('hollin.saved', 0); g.setFlag('hollin.saved', 1);
  assert.equal(xpOf(p) - x0, got, 'not again');
  // Clementine: spared then killed later is still one turning point
  const x1 = xpOf(p);
  g.setFlag('clementine.spared', 1);
  const c1 = xpOf(p) - x1;
  assert.ok(c1 > 0);
  g.uniqueKilled('clementine');
  assert.equal(xpOf(p) - x1, c1, 'one turning point, however it happens');
  // the director setting a flag you had no part in pays nothing
  const x2 = xpOf(p);
  g.setFlag('khajit.dead', 1);
  assert.equal(xpOf(p), x2);
  g.uniqueKilled('khajit');
  assert.ok(xpOf(p) > x2, 'destroying him yourself does');
});

test('first kill of a kind: half as much again, once; never in the arena or a spar', () => {
  const g = makeGame(), S = g.S, p = S.player;
  // the arena's beasts are carried off alive: no first
  let x = xpOf(p);
  win(g, ['goblin'], { arena: 'arwintar' });
  assert.equal(S.slain?.goblin || 0, 0);
  // the real first
  x = xpOf(p);
  win(g, ['goblin']);
  const first = xpOf(p) - x;
  assert.equal(S.slain.goblin, 1);
  x = xpOf(p);
  win(g, ['goblin']);
  const second = xpOf(p) - x;
  assert.ok(second > 0);
  assert.equal(first, second + Math.round(second * MS.FIRST_KILL), 'the first paid half as much again');
  assert.ok(S.journal.some((j) => /First time you have killed a Goblin/.test(j.text)));
  // two new kinds in one fight: both count, each once
  x = xpOf(p);
  win(g, ['wolf', 'wolf', 'goblin']);
  assert.equal(S.slain.wolf, 2);
  assert.ok(S.journal.some((j) => /First time you have killed a Grey Wolf/.test(j.text)), 'the wolf is new; the goblin is not');
  assert.ok(!S.journal.some((j) => /these:/.test(j.text)));
});

test('places: dungeons and lairs pay most, the roads off the map nothing; abroad as much as a dungeon', () => {
  const kinds = new Set(Object.values(PLACES).map((P) => P.kind));
  for (const k of kinds) if (k !== 'edge') assert.ok(MS.placeW({ kind: k }) >= 0, k);
  assert.equal(MS.placeW({ kind: 'edge' }), 0);
  assert.ok(MS.placeW({ kind: 'dungeon' }) > MS.placeW({ kind: 'village' }));
  assert.ok(MS.placeW(PLACES.carne) > 0, 'Carne is somewhere to find');
  assert.equal(MS.ABROAD_W, MS.PLACE_W.dungeon);
  // standing somewhere new in the game pays once (game.js periodic), and not where you already were
  const g = makeGame(), S = g.S, p = S.player;
  const pid = 'carne';
  const x = xpOf(p);
  assert.ok(MS.claim(S, 'place', pid));
  g.firstXP(MS.placeW(PLACES[pid]), `First time at ${PLACES[pid].name}`);
  assert.ok(xpOf(p) > x);
  assert.equal(MS.claim(S, 'place', pid), false);
});

test('the first of each recipe you make pays a little, once; the harder recipes more', () => {
  const g = makeGame(), S = g.S, p = S.player;
  const r = RECIPES.find((x) => (x.lvl || 0) === 0);
  assert.ok(r, 'a recipe anyone can make');
  const give = () => { for (const [id, n] of Object.entries(r.in)) CH.invAdd(S.inv, id, n); };
  give();
  let x = xpOf(p);
  assert.equal(g.craft(r.id, r.station), null);
  const first = xpOf(p) - x;
  assert.ok(first >= 5);
  give(); x = xpOf(p);
  assert.equal(g.craft(r.id, r.station), null);
  assert.equal(xpOf(p) - x, 0, 'the second makes nothing but the thing');
  assert.ok(MS.craftW({ lvl: 40 }) > MS.craftW({ lvl: 0 }));
  assert.ok(MS.lockW(3) > MS.lockW(1));
});
