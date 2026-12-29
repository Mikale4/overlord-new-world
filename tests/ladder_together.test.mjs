// The Ranked Ladder with a four of two players' characters (game/pgmates.js; owner: "why can't he make a ranked ladder
// team with us in it? for defense and offense? it's a way for us to fight in the arena together"): two players' games
// joined by a link in memory, the save program (server/worker.js) behind them with GitHub stood in for by files in
// memory. A defence with both players' characters in it, a bout on Auto, a bout fought by hand in both games to the
// same end, and what each is paid. And the whole party as each player is shown it (game/coopparty.js mates, size).
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../server/worker.js';
import { RelayBackend } from '../js/game/account.js';
import { ProvingWorlds, PG_TEAM, RANKED_WIN, RANKED_FAME_BOUTS, PG_MID, boutUnits, liveKeys } from '../js/game/pground.js';
import { mateKey, ownerOf, lend } from '../js/game/pgmates.js';
import { CoopParty } from '../js/game/coopparty.js';
import { CoopBattle, battleHash } from '../js/game/coopbattle.js';
import { newCharacter, addClassLevel, gainXP, totalLevel, derived } from '../js/rpg/character.js';
import * as ARN from '../js/rpg/arena.js';
import { DAY } from '../js/sim/time.js';
import { startingKit } from '../js/data/kits.js';

function fakeGitHub() {
  const files = new Map(); let n = 0;
  return async (url, o = {}) => {
    const u = new URL(url), path = u.pathname.replace(/^\/repos\/[^/]+\/[^/]+/, ''), method = o.method || 'GET';
    const res = (s, b, raw) => new Response(raw ? b : JSON.stringify(b), { status: s });
    if (path.startsWith('/git/')) return res(200, {});
    const p = decodeURIComponent(path.replace('/contents/', ''));
    if (method === 'GET') { const f = files.get(p); if (!f) return res(404, {}); return /raw/.test(o.headers?.accept || '') ? res(200, f.text, true) : res(200, { sha: f.sha, content: Buffer.from(f.text).toString('base64') }); }
    const body = JSON.parse(o.body), cur = files.get(p);
    if (cur ? body.sha !== cur.sha : body.sha) return res(cur ? 409 : 422, {});
    const sha = 's' + (++n); files.set(p, { text: Buffer.from(body.content, 'base64').toString(), sha });
    return res(200, { content: { sha } });
  };
}
const env = { GITHUB_TOKEN: 't', SESSION_SECRET: 'x' };
const KEY = { fighter: 'str', cleric: 'wis', mage: 'int', ranger: 'dex' };
const hero = (name, cls, lvl, id) => {
  const c = newCharacter({ name, race: 'human', cls, equip: startingKit('human', cls).equip, attrs: { str: 13, dex: 13, con: 13, int: 13, wis: 13, cha: 10, [KEY[cls]]: 16 } });
  for (let i = 1; i < lvl; i++) { gainXP(c, 1e6); addClassLevel(c, cls); }
  c.pendingLevels = 0; c.tactic = 'auto';
  if (id) c.id = id; else c.isPlayer = true;
  return c;
};
// The link between the games: what one sends arrives in the other's a moment later, as plain data.
const net = new Map();
class Link {
  constructor(key) { this.meKey = key; this.meName = key; this.online = true; this.fns = {}; this.tags = []; this.ticks = []; this.menu = []; net.set(key, this); }
  on(k, f) { this.fns[k] = f; }
  listen() {}
  send(to, m) { for (const [k, L] of net) if (k !== this.meKey && (to === '*' || to === k)) { const c = structuredClone(JSON.parse(JSON.stringify(m, (kk, v) => (v?.buffer ? [...v] : v)))); queueMicrotask(() => L.fns[c.k]?.(this.meKey, c)); } return to === '*' || net.has(to); }
  person(k) { return net.has(k) ? { key: k, av: {}, char: net.get(k).sigOf(net.get(k).g.S.player), vit: net.get(k).vit?.(), vc: net.get(k).vc?.() } : null; }
  nameOf(k) { return k; }
  mapId() { return 'world'; }
  me() { return { key: this.meKey }; }
  sigOf(c) { return { id: c.id, name: c.name, race: c.race, sex: c.sex, look: c.look, equip: { main: c.equip?.main }, classes: { ...c.classes }, lvl: totalLevel(c) }; }
}
// answer: what this player says when asked (null: nobody is asked)
async function player(name, cls, lvl, friend, { answer = true } = {}) {
  const b = new RelayBackend('https://w.example', (url, o) => worker.fetch(new Request(url, o), env)), a = await b.create(name, 'pass');
  b.setAuth(a.auth);
  const me = hero(name, cls, lvl), pal = hero(friend, 'fighter', lvl, 'pal');
  const S = { player: me, party: ['pal'], companions: { pal }, npcs: {}, coin: 1000, inv: [], arenas: {}, created: Date.now() - 86400000, coop: { id: 'testcoop02' }, t: 3 * DAY, flags: {}, quests: [], stats: {} };
  const C = new Link(name);
  const g = { S, coop: C, mode: 'explore', asked: [], answer, journals: [], player: { body: { pos: { x: 10, y: 4, z: 10 } }, yaw: 0 }, cloud: { backend: b, account: { key: a.key, name: a.name, kind: 'relay' } },
    partyChars: () => [me, pal], maxParty: () => { const P = C.party, mine = P.myComps(); return mine != null ? mine + P.free() : 3 - P.taken(); }, journal(t) { this.journals.push(t); }, autosave() {}, sfx() {}, entities: { syncCompanions() {} }, battleView: {},
    ui: { toast() {}, close() {}, coopChanged() {}, partyChanged() {}, coopPrompt(text, y, n, cb) { g.asked.push(text); const t = setTimeout(() => cb(g.answer), 1); return () => clearTimeout(t); } },
    seatAtBout(b2, id) { b2.meta.arena = id; }, coopEnterBattle(b2) { g.battle = b2; g.mode = 'battle'; g.battleView.b = b2; }, arenaReturn() {}, clearFloor() {} };
  C.g = g; C.party = new CoopParty(g, C); C.battle = new CoopBattle(g, C);
  g.pg = new ProvingWorlds(g); g.pg.houseSent = true; g.S.house = null;
  return g;
}
const settle = async (P) => { for (let i = 0; i < 4000 && (P.busy || i < 3); i++) await new Promise((r) => setTimeout(r, 2)); };
// Dada and Mihe in one party, each with a companion; Dada leads
async function pair(o) {
  net.clear(); globalThis.fetch = fakeGitHub();
  const D = await player('Dada', 'mage', 5, 'Rimmel'), M = await player('Mihe', 'cleric', 5, 'Frida', o);
  D.coop.party.add('Mihe', 1);
  M.coop.party.asked.set('Dada', Date.now());
  M.coop.party.gotState('Dada', { p: D.coop.party.told() });
  assert.ok(M.coop.party.p);
  D.pg.mates.look(); M.pg.mates.look();
  await new Promise((r) => setTimeout(r, 5));
  return { D, M, four: ['player', 'pal', '@Mihe~player', '@Mihe~pal'] };
}

test('the players of your party and those with them can be picked; whose a key is', async () => {
  const { D, M } = await pair();
  assert.deepEqual(D.pg.mates.groups().map((x) => [x.key, x.chars.map((y) => [y.k, y.c.name, y.c.lvl])]), [['Mihe', [['@Mihe~player', 'Mihe', 5], ['@Mihe~pal', 'Frida', 5]]]]);
  assert.deepEqual(M.pg.mates.groups()[0].chars.map((y) => y.k), ['@Dada~player', '@Dada~pal']);
  assert.equal(ownerOf('@d:ab~adv_0'), 'd:ab'); assert.equal(ownerOf('player'), null); assert.equal(ownerOf('adv_0'), null);
  assert.equal(mateKey('Mihe', { id: 'pal' }), '@Mihe~pal');
  // someone no longer with them, or a player not in your party, can't stay picked
  assert.deepEqual(liveKeys(D, ['player', '@Mihe~player', '@Mihe~gone', '@Zed~player', 'nobody']), ['player', '@Mihe~player']);
});

test('a defence of both players\' characters: the friend is asked, and copies of theirs stand on the ladder', async () => {
  const { D, M, four } = await pair();
  await D.pg.enter(four);
  assert.equal(D.pg.err, '');
  assert.equal(M.asked.length, 1);
  assert.match(M.asked[0], /<b>Dada<\/b> asks to put you and Frida up in a defence on the Ranked Ladder with Dada and Rimmel/);
  assert.deepEqual(D.S.pgDef, four);
  assert.equal(D.pg.st.me.name, 'Dada and Mihe');
  assert.deepEqual(D.pg.st.me.sum.map((s) => s.n), ['Dada', 'Rimmel', 'Mihe', 'Frida']);
  // four is the most there can be
  await D.pg.enter([...four, 'pal2']);
  assert.equal(D.S.pgDef.length, PG_TEAM);
  // the friend says no: nothing is put up, and it says so
  M.answer = false; D.S.pgDef = [];
  await D.pg.enter(four);
  assert.match(D.pg.err, /Mihe said not now/);
  assert.deepEqual(D.S.pgDef, []);
  // and someone who left the friend's party meanwhile
  M.answer = true; delete M.S.companions.pal; M.S.party = [];
  await D.pg.enter(four);
  assert.match(D.pg.err, /no longer with Mihe/);
});

test('just the result: both players are paid, and only the one who found the bout is rated for it', async () => {
  const { D, M, four } = await pair();
  const foe = await player('Zed', 'fighter', 2, 'Zara'); net.delete('Zed');
  foe.S.companions.p2 = hero('Zo', 'ranger', 2, 'p2'); foe.S.companions.p3 = hero('Zu', 'ranger', 2, 'p3'); foe.S.party.push('p2', 'p3');
  await foe.pg.enter(['player', 'pal', 'p2', 'p3']);
  assert.equal(foe.pg.err, '');
  await D.pg.enter(four); await D.pg.find();
  assert.equal(D.pg.bout?.theirs.name, 'Zed', D.pg.err);
  D.pg.fight(false, four, 'capital');
  await settle(D.pg);
  assert.equal(D.pg.err, ''); assert.equal(D.pg.bout, null);
  assert.match(M.asked.at(-1), /fought out on Auto with Dada and Rimmel, against <b>Zed&#39;s defence<\/b>/);
  const w = D.pg.st.me.w;
  assert.equal(D.pg.st.me.w + D.pg.st.me.l, 1);
  assert.match(M.journals.at(-1), /on the Ranked Ladder/);
  assert.equal(M.S.pgFame.n, 1); assert.equal(D.S.pgFame.n, 1);
  if (w) { assert.equal(M.S.arenas.capital.marks, RANKED_WIN.marks); assert.equal(D.S.arenas.capital.marks, RANKED_WIN.marks); assert.equal(M.S.arenas.capital.fame, RANKED_WIN.fame); }
  // the friend's day is used up: a friend's bout pays nothing more, and says so. The same bout is never paid twice
  M.S.pgFame.n = RANKED_FAME_BOUTS;
  const before = JSON.stringify(M.S.arenas), res = { winner: 'a', rounds: 3, tally: null };
  M.pg.mates.fought('Dada', { id: 'x1', foe: 'Zed', arena: 'capital' }, res);
  assert.equal(JSON.stringify(M.S.arenas), before); assert.match(M.journals.at(-1), /paid nothing/);
  const n = M.journals.length;
  M.pg.mates.fought('Dada', { id: 'x1', foe: 'Zed', arena: 'capital' }, res);
  assert.equal(M.journals.length, n);
});

test('fought by hand: each game plays the same bout, each player\'s own are theirs to move, and it ends alike, at the bell too', async () => {
  const { D, M } = await pair();
  const mine = { kit: { chars: [D.S.player, D.S.companions.pal, ...lend([M.S.player, M.S.companions.pal], 'Mihe')] } }, theirs = { kit: { chars: ['Za', 'Ze', 'Zi', 'Zo'].map((n, i) => hero(n, i ? 'fighter' : 'cleric', 5, n)) } };
  const { a, b } = boutUnits(D, mine, theirs);
  assert.equal(new Set(a.map((u) => u.uid)).size, 4, 'two players\' own characters are two different units');
  assert.deepEqual(a.map((u) => u.owner), ['pga', 'pga', 'Mihe', 'Mihe']);
  const B = ARN.boutStart(PG_MID, a, b, { seed: 4242, noSteal: true });
  B.meta = { spectate: { nameA: 'Your four', nameB: 'Zed', play: true, bell: true }, arena: 'erantel' };
  for (const u of B.units) if (u.side === 'ally') u.controlled = true;
  M.mode = 'rally'; M.coop.battle.trip = { from: 'Dada', id: 'call1', at: null, remote: true, bout: true };
  let paid = null; M.pg.mates.fought = (from, m, res) => { paid = { from, m, res }; };
  D.battle = B; D.mode = 'battle'; D.battleView.b = B;
  D.coop.battle.beginBout(B, { id: 'call1', keys: ['Mihe'], foe: 'Zed' });
  await new Promise((r) => setTimeout(r, 5));
  const N = M.battle;
  assert.ok(N, 'it arrived in the friend\'s game');
  assert.equal(battleHash(N), battleHash(B));
  assert.deepEqual(N.units.filter((u) => u.side === 'ally').map((u) => u.owner), ['Dada', 'Dada', 'Mihe', 'Mihe']);
  assert.equal(N.meta.spectate.side, 'Dada'); assert.equal(B.meta.spectate.side, 'Mihe'); assert.ok(N.meta.spectate.bell);
  for (let i = 0; i < 60 && B.state === 'active'; i++) { for (const x of [B, N]) { const u = x.next(); if (u) x.runAI(u); x.events.length = 0; } assert.equal(battleHash(N), battleHash(B), 'turn ' + i); }
  // the end is the finder's game's to say; it reaches the friend's even when nobody has fallen (the bell)
  B.state = 'active';
  D.coop.battle.confirmEnd(B);
  await new Promise((r) => setTimeout(r, 5));
  const F = M.coop.battle.settlement(N);
  assert.equal(typeof F.onEnd, 'function', 'what the end does is not lost on the way');
  F.onEnd({ winner: 'a', rounds: 9, tally: null });
  assert.equal(paid.from, 'Dada'); assert.equal(paid.m.id, 'call1'); assert.equal(paid.m.foe, 'Zed'); assert.equal(paid.m.arena, 'erantel');
});

test('the whole party as each player is shown it: everyone in it, whose they are, and how many it can hold', async () => {
  const { D, M } = await pair();
  for (const g of [D, M]) { const L = g.coop; L.vit = () => [g.S.player, g.S.companions.pal].map((c, i) => [i ? c.id : 'player', totalLevel(c), c.hp, derived(c).maxHp]); L.vc = () => ({ pal: L.sigOf(g.S.companions.pal) }); }
  assert.deepEqual(D.coop.party.size(), { n: 4, cap: 4 });
  assert.deepEqual(M.coop.party.size(), { n: 4, cap: 4 }, 'the member counts the same');
  assert.equal(M.coop.party.p.members.find((m) => m.key === 'Dada').comps, 1, 'the leader\'s companions are told too');
  const [d] = M.coop.party.mates();
  assert.ok(d.leader); assert.deepEqual(d.chars.map((c) => [c.id, c.name, c.lvl]), [['player', 'Dada', 5], ['pal', 'Rimmel', 5]]);
  assert.ok(d.chars.every((c) => c.hp > 0 && c.max >= c.hp));
});
