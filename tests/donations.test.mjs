// Gifts at a temple's altar (game/dialogue.js altar): from 50c to 250 gold at the one rate, the gift that brings your
// name up to the next mark in one go, and no karma bought past 100 (DONATION_CAP).
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { buildDialogue, DONATIONS, DONATION_RATE } = await import('../js/game/dialogue.js');
const CH = await import('../js/rpg/character.js');

function makeGame(cfg = {}) {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], seesCrime: () => true, syncCompanions() {}, removePack() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'cleric', attrs: { str: 10, dex: 10, con: 12, int: 10, wis: 16, cha: 10 }, look: {}, origin: 'road', ...cfg });
  g.mode = 'explore';
  return g;
}
const opt = (node, re) => node.opts.find((o) => re.test(o.label));

test('gifts from 50c to 250 gold, each at 25c a point of karma, the gain shown before you give', () => {
  const g = makeGame(), S = g.S, P = S.player;
  assert.deepEqual(DONATIONS, [50, 500, 2500, 5000, 10000, 25000]);
  P.karma = -375; S.coin = 30000;
  const node = buildDialogue(g, 'altar', {});
  assert.match(node.text, /Your karma: -375 \(Evil\)/);
  const gifts = node.opts.filter((o) => /^Donate/.test(o.label));
  assert.equal(gifts.length, DONATIONS.length);
  assert.match(gifts.at(-1).label, /2p 50g .*\+475 karma/, 'only as far as 100: -375 up to 100');
  assert.match(opt(node, /Donate 5g/).label, /\+20 karma/);
  // 100 gold: +400 at once, Evil to Neutral, the temple's standing to its height
  const r = opt(node, /Donate 1p /).fn();
  assert.equal(P.karma, -375 + 10000 / DONATION_RATE);
  assert.equal(S.coin, 20000);
  assert.equal(S.factions.temple, 100);
  assert.match(r.text, /Karma 25 \(Neutral\): you are counted Neutral now, no longer Evil/);
  // give again without walking away
  const again = opt(r, /Give more/).fn();
  assert.ok(opt(again, /Donate 50g/));
  // what you cannot pay for is shown but shut
  S.coin = 4000;
  const poor = buildDialogue(g, 'altar', {});
  assert.equal(opt(poor, /Donate 50g/).off, true);
  assert.equal(opt(poor, /Donate 25g/).off, false);
  opt(poor, /Donate 25g/).fn();
  assert.equal(S.coin, 1500);
});

test('one gift that brings your name up to the next mark: Neutral, then karma 100, the most gold can buy', () => {
  const g = makeGame(), S = g.S, P = S.player;
  P.karma = -375; S.coin = 100000;
  let node = buildDialogue(g, 'altar', {});
  let o = opt(node, /Give what it takes to be counted Neutral/);
  assert.ok(o, node.opts.map((x) => x.label).join(' | '));
  assert.match(o.label, /56g 5s .*\+226 karma/, 'the 226 points to -149');
  o.fn();
  assert.equal(P.karma, -149); assert.equal(CH.karmaLabel(P.karma), 'Neutral');
  node = buildDialogue(g, 'altar', {});
  o = opt(node, /Give what it takes to reach karma 100/);
  assert.match(o.label, /\+249 karma/);
  assert.match(o.fn().text, /as far as gold will take your name/);
  assert.equal(P.karma, 100);
});

test('gold buys no karma past 100: a big gift stops at 100, and at 100 or more a gift buys none until you fall below it', () => {
  const g = makeGame(), S = g.S, P = S.player;
  // a fortune from Neutral: it stops at 100, the rest of it only the temple's thanks
  P.karma = 0; S.coin = 100000;
  let node = buildDialogue(g, 'altar', {});
  assert.match(node.text, /up to 100, no further/);
  assert.match(opt(node, /Donate 2p 50g/).label, /\+100 karma/);
  opt(node, /Donate 2p 50g/).fn();
  assert.equal(P.karma, 100);
  // at 100: no mark to reach, every gift says it buys no karma, and giving still pleases the temple
  node = buildDialogue(g, 'altar', {});
  assert.ok(!opt(node, /Give what it takes/));
  for (const o of node.opts.filter((x) => /^Donate/.test(x.label))) assert.match(o.label, /no karma/);
  S.factions.temple = 0;
  const r = opt(node, /Donate 50g/).fn();
  assert.equal(P.karma, 100); assert.equal(S.factions.temple, 100);
  assert.match(r.text, /no gold buys a name past karma 100/);
  // earned past it by deeds: a gift never takes it back down, and buys nothing
  P.karma = 300;
  opt(buildDialogue(g, 'altar', {}), /Donate 1p /).fn();
  assert.equal(P.karma, 300);
  // fallen below 100 again (a crime, say): gifts buy it back up to 100, no further
  P.karma = 60;
  node = buildDialogue(g, 'altar', {});
  assert.match(opt(node, /Donate 50g/).label, /\+40 karma/);
  assert.match(opt(node, /Give what it takes to reach karma 100/).label, /10g .*\+40 karma/);
  opt(node, /Donate 50g/).fn();
  assert.equal(P.karma, 100);
});

test('the undead can still give, though prayer is shut to them', () => {
  const g = makeGame({ race: 'ghost' }), S = g.S, P = S.player;
  P.karma = -200; S.coin = 5000;
  const node = buildDialogue(g, 'altar', {});
  assert.match(opt(node, /Pray/).fn().text, /pushing you away/);
  opt(node, /Donate 50g/).fn();
  assert.equal(P.karma, 0);
});
