// The arenas are apart from the world (owner's rule): whatever state you walk in with, everyone fights fresh (full HP,
// MP and SP, no wound), and afterwards, won or lost, everyone is exactly as they were before it (character.js
// whileFresh; Game.startBattle, endBattle, defeat, arenaCup; pground.js partyKit).
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const CH = await import('../js/rpg/character.js');
const ARN = await import('../js/rpg/arena.js');
const PG = await import('../js/game/pground.js');
const { unitFromMonster } = await import('../js/rpg/combat.js');

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: true } };
  g.said = [];
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], packs: [], comp: new Map(), npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.placePlayer = () => {}; // (no sand to set you down on here)
  g.autosave = () => {};
  g.newGame({ name: 'Test', sex: 'f', race: 'human', cls: 'mage', attrs: { str: 10, dex: 12, con: 14, int: 16, wis: 10, cha: 10 }, look: {}, origin: 'road' });
  g.player.body.pos.x = 1000; g.player.body.pos.z = 20;
  g.player.body.pos.y = g.world.topY(1000, 20) + 1;
  g.mode = 'explore';
  const S = g.S;
  for (const id of ['pal', 'pet']) {
    const c = CH.newCharacter({ id, name: id, race: 'human', sex: 'f', cls: 'fighter' });
    if (id === 'pet') c.monster = 'wolf';
    S.companions[id] = c;
    S.npcs[id] = { id, name: id, alive: true, inParty: true, role: 'guild_npc' };
    S.party.push(id);
  }
  return g;
}
// hurt, drained and wounded, each in their own way
const batter = (g) => {
  g.partyChars().forEach((c, i) => { c.injured = i + 1; c.hp = 3 + i; c.mp = i; c.sp = 1 + i; });
  return state(g);
};
const state = (g) => g.partyChars().map((c) => [c.id, c.hp, c.mp, c.sp, c.injured]);
const foe = () => [unitFromMonster('wolf', 'enemy', { lvl: 1 })];
// fight it out at once, everyone of yours spent and one of them down
const finish = (g, how) => {
  const b = g.battle;
  for (const u of b.units) {
    if (u.side === 'ally') { u.hp = 1; u.mp = 0; u.sp = 0; if (how === 'defeat' || u.uid === 'pal') { u.alive = false; u.hp = 0; } }
    else if (how === 'victory') { u.alive = false; u.hp = 0; }
  }
  b.state = how;
  g.endBattle(b);
};

for (const how of ['victory', 'defeat']) test(`a bout in an arena (${how}): everyone starts it fresh, and is after it as they were before`, () => {
  const g = makeGame(), before = batter(g);
  g.arenaFight('erantel', { title: 'a bout', foes: [], enemies: foe(), prize: 0 });
  assert.ok(g.battle, 'the fight is on');
  const mine = g.battle.units.filter((u) => u.side === 'ally');
  assert.equal(mine.length, 3);
  for (const u of mine) {
    assert.equal(u.hp, u.maxHp, `${u.name} HP`); assert.equal(u.mp, u.maxMp, `${u.name} MP`); assert.equal(u.sp, u.maxSp, `${u.name} SP`);
    const c = u.uid === 'player' ? g.S.player : g.S.companions[u.uid];
    if (!c.monster) { const was = c.injured; c.injured = 0; assert.equal(u.maxHp, CH.derived(c).maxHp, 'no wound lowering it'); c.injured = was; }
  }
  assert.deepEqual(state(g), before, 'their own state is untouched while they fight (a save made now keeps it)');
  g.S.player.xp = Math.max(0, (g.S.player.xp || 0));
  const xp = g.S.player.xp;
  finish(g, how);
  assert.deepEqual(state(g), before);
  if (how === 'victory') assert.ok(g.S.player.xp > xp || g.S.player.pendingLevels, 'what it taught is kept');
});

test('experience paid for a spell on the sand is paid back; the same fight outside keeps its wounds', () => {
  const g = makeGame();
  g.S.player.xp = 40;
  g.arenaFight('erantel', { title: 'a bout', foes: [], enemies: foe(), prize: 0 });
  g.S.player.xp = 5;
  finish(g, 'defeat');
  assert.equal(g.S.player.xp, 40);
  // outside: as they are, and it sticks
  batter(g);
  g.startBattle({ enemies: foe(), title: 'wolves', canFlee: false });
  const me = g.battle.units.find((u) => u.uid === 'player');
  assert.equal(me.hp, 3, 'a fight in the world starts as you are');
  g.S.companions.pal.injured = 0;
  finish(g, 'victory');
  assert.equal(g.S.player.hp, 1);
  assert.ok(g.S.companions.pal.injured > 0, 'and a fall is a wound');
});

test('a companion\'s own tournament match, and the odds on a bout: both reckoned fresh, nobody changed', () => {
  const g = makeGame(), before = batter(g);
  g.arenaFight('erantel', { title: 'a match', foes: [], enemies: foe(), solo: true, as: 'pal', cup: true, prize: 0 });
  const mine = g.battle.units.filter((u) => u.side === 'ally');
  assert.deepEqual(mine.map((u) => u.uid), ['pal']);
  assert.equal(mine[0].hp, mine[0].maxHp);
  finish(g, 'defeat');
  assert.deepEqual(state(g), before);
  const u = g.cupUnit({ char: 'pal', name: 'pal' });
  assert.equal(u.hp, u.maxHp);
  assert.ok(g.threat(foe(), [], { sport: true, arena: true }).edge > g.threat(foe(), [], { sport: true }).edge, 'a wounded party is not priced as one');
  assert.deepEqual(state(g), before);
});

test('the Ranked Ladder: a wounded party is entered and fights whole, and is none the better for it', () => {
  const g = makeGame(), before = batter(g);
  const kit = PG.partyKit(g.partyChars());
  for (const c of kit.chars) { assert.equal(c.injured, 0); assert.equal(c.hp, CH.derived(c).maxHp); }
  // one entered wounded before this rule stands whole too
  const old = { chars: g.partyChars().map((c) => JSON.parse(JSON.stringify(c))) };
  for (const u of PG.sideUnits(g, { kit: old }, 'B', 'enemy')) assert.equal(u.hp, u.maxHp);
  assert.deepEqual(state(g), before);
});

test('one who goes down on the sand beside you does not go home hurt', () => {
  const g = makeGame();
  let ended = null; g.teamUpEnd = (w) => { ended = w; };
  g.arenaFight('erantel', { title: 'a bout', foes: [], enemies: foe(), prize: 0 });
  g.S.teamUp = { ids: ['peter'], team: 'swords' };
  finish(g, 'defeat');
  assert.equal(ended, null);
  assert.deepEqual(g.S.teamUp.ids, ['peter']);
  assert.ok(!/unhurt|no rest/.test(ARN.MODES.gauntlet.desc));
});

test('the tournament, a match fought unseen and one played: they walk out as they walked in, even with it won', () => {
  const g = makeGame(), S = g.S;
  S.coin = 1e6;
  ARN.rec(S, 'erantel').fame = 1e5;
  const before = batter(g);
  assert.equal(g.arenaCup('erantel', 0, false, { who: ['player', 'pal'], size: 8 }), null);
  const mine = ARN.cupMine(S, 'erantel');
  assert.ok(mine.length);
  assert.equal(g.arenaCup('erantel', 0, false, { key: mine[0].key, how: 'result' }), null);
  assert.deepEqual(state(g), before, 'fought unseen');
  for (let n = 0; n < 8 && ARN.cupState(S, 'erantel') && ARN.cupNext(S, 'erantel'); n++) {
    const nx = ARN.cupNext(S, 'erantel');
    if (g.arenaCup('erantel', 0, false, { key: nx.key }) !== null) break;
    const u = g.battle.units.find((x) => x.side === 'ally');
    assert.equal(u.hp, u.maxHp, nx.name);
    finish(g, 'victory');
    assert.deepEqual(state(g), before, nx.name);
  }
});
