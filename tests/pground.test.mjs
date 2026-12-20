// The Proving Ground across worlds, end to end: two players' games (game/pground.js) talking to the save program
// (server/worker.js) through the game's own account client (game/account.js RelayBackend), with GitHub stood in for by
// files in memory. The ladder (entering, a bout fought on Auto, ratings), the trading post (selling, buying, being
// paid, things handed over once), and what happens when the connection drops or the save program is out of date.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { pgHour } from '../server/worker.js';
import { RelayBackend } from '../js/game/account.js';
import { ProvingWorlds, partyKit, unknownIn, tradeable, OLD, rosterOf, pickChars, PG_TEAM, RANKED_WIN, rankedFame, RANKED_FAME_BOUTS, RANKED_LOSS_FAME } from '../js/game/pground.js';
import { HOUSE_VER } from '../js/game/pghouse.js';
import { newCharacter, addClassLevel, gainXP, invCount, invAdd, totalLevel } from '../js/rpg/character.js';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import * as ARN from '../js/rpg/arena.js';
import { DAY } from '../js/sim/time.js';
import { spawnRimuru } from '../js/sim/rimuru.js';
import { startingKit } from '../js/data/kits.js';

function fakeGitHub() {
  const files = new Map(); let n = 0;
  const f = async (url, o = {}) => {
    const u = new URL(url), path = u.pathname.replace(/^\/repos\/[^/]+\/[^/]+/, ''), method = o.method || 'GET';
    const res = (s, b, raw) => new Response(raw ? b : JSON.stringify(b), { status: s });
    if (path.startsWith('/git/')) return res(200, {});
    const p = decodeURIComponent(path.replace('/contents/', ''));
    if (method === 'GET') { const f = files.get(p); if (!f) return res(404, {}); return /raw/.test(o.headers?.accept || '') ? res(200, f.text, true) : res(200, { sha: f.sha, content: Buffer.from(f.text).toString('base64') }); }
    const body = JSON.parse(o.body), cur = files.get(p);
    if (method === 'DELETE') { files.delete(p); return res(200, {}); }
    if (cur ? body.sha !== cur.sha : body.sha) return res(cur ? 409 : 422, {});
    const sha = 's' + (++n); files.set(p, { text: Buffer.from(body.content, 'base64').toString(), sha });
    return res(200, { content: { sha } });
  };
  f.json = (p) => JSON.parse(files.get(p).text);
  return f;
}
const env = { GITHUB_TOKEN: 't', SESSION_SECRET: 'x' };
const toWorker = (url, o) => worker.fetch(new Request(url, o), env);
const KEY = { fighter: 'str', cleric: 'wis', mage: 'int', ranger: 'dex' };
const hero = (name, cls, lvl, isPlayer = false) => {
  const c = newCharacter({ name, race: 'human', cls, equip: startingKit('human', cls).equip, attrs: { str: 13, dex: 13, con: 13, int: 13, wis: 13, cha: 10, [KEY[cls]]: 16 } });
  for (let i = 1; i < lvl; i++) { gainXP(c, 1e6); addClassLevel(c, cls); }
  c.pendingLevels = 0; c.tactic = 'auto'; if (isPlayer) c.isPlayer = true;
  return c;
};
// A player's game, as much of it as the Proving Ground uses: the player, two in the party, and one made at the guild
// (on the roster without being in the party). house: false leaves the house's teams off the ladder (this world never
// sends them), so two players meet each other.
async function player(name, cls, lvl, { down = null, house = false, sent = null } = {}) {
  const b = new RelayBackend('https://w.example', (url, o) => { sent?.push({ path: new URL(url).pathname, body: o?.body ? JSON.parse(o.body) : null }); return down?.on ? Promise.reject(new Error('offline')) : toWorker(url, o); });
  const a = await b.create(name, 'pass');
  b.setAuth(a.auth);
  const me = hero(name, cls, lvl, true), friend = hero(name + "'s friend", 'cleric', lvl), sword = hero(name + "'s sword", 'fighter', lvl), shot = hero(name + "'s guild archer", 'ranger', lvl);
  friend.id = 'f1'; sword.id = 'f2'; shot.id = 'f3';
  const S = { player: me, party: ['f1', 'f2'], companions: { f1: friend, f2: sword, f3: shot }, made: { f3: {} }, npcs: {}, coin: 1000, inv: [], arenas: {} };
  const g = { S, journals: [], saves: 0, cloud: { backend: b, account: { key: a.key, name: a.name, kind: 'relay' } }, partyChars: () => [me, friend, sword], journal(t) { this.journals.push(t); }, autosave() { this.saves++; return true; }, monsterAlly: (c) => unitFromMonster(c.monster, 'ally', { lvl: totalLevel(c), name: c.name, uid: c.id }) };
  g.pg = new ProvingWorlds(g);
  if (!house) g.pg.houseSent = true;
  return g;
}
const FOUR = ['player', 'f1', 'f2', 'f3'];
const realNow = Date.now;
test.afterEach(() => { Date.now = realNow; });

test('two worlds on the ladder: entered, a bout found, fought on Auto and reported, ratings moved both ways', async () => {
  globalThis.fetch = fakeGitHub();
  const A = await player('Alda', 'fighter', 4), R = await player('Ren', 'mage', 3);
  assert.equal(A.pg.why(), null);
  // the roster: you, your party, and the one made at the guild; a defence is exactly four
  assert.deepEqual(rosterOf(A).map((c) => c.name), ['Alda', "Alda's friend", "Alda's sword", "Alda's guild archer"]);
  await A.pg.enter(['player', 'f1']);
  assert.match(A.pg.err, new RegExp(`Pick ${PG_TEAM}`));
  assert.equal(A.pg.st, null, 'nothing sent');
  await A.pg.enter(FOUR); await R.pg.enter(FOUR);
  assert.equal(A.pg.err, '');
  assert.deepEqual(A.S.pgDef, FOUR, 'the defence is remembered');
  assert.equal(A.pg.st.me.name, 'Alda');
  assert.deepEqual(A.pg.st.me.sum.map((s) => s.n), ['Alda', "Alda's friend", "Alda's sword", "Alda's guild archer"]);
  await A.pg.find();
  assert.ok(A.pg.bout, A.pg.err);
  assert.equal(A.pg.bout.theirs.name, 'Ren');
  assert.equal(A.pg.bout.theirs.kit.chars.length, 4, 'their defence of four, to see before you pick');
  // four to fight with, picked (not the defence): fought on Auto, and its result sent
  A.pg.fight(false, ['player', 'f1']);
  assert.match(A.pg.err, /Pick 4/);
  assert.ok(A.pg.bout, 'still there to fight');
  A.pg.err = '';
  A.pg.fight(false, ['f3', 'f2', 'f1', 'player'], 'capital');
  assert.deepEqual(A.S.pgAtk, ['f3', 'f2', 'f1', 'player'], 'the four are remembered for next time');
  await new Promise((r) => setTimeout(r, 0));
  while (A.pg.busy) await new Promise((r) => setTimeout(r, 5));
  assert.equal(A.pg.err, '');
  assert.equal(A.pg.bout, null);
  const me = A.pg.st.me;
  assert.equal(me.w + me.l, 1);
  assert.equal(me.n, 1);
  assert.equal(Math.abs(me.r - 1000), 16);
  assert.match(A.journals.at(-1), /on the Ranked Ladder/);
  // the arena it was fought from: a win there earns its fame and marks, a loss costs a little fame
  if (me.w) { assert.equal(A.S.arenas.capital.marks, RANKED_WIN.marks); assert.equal(A.S.arenas.capital.fame, RANKED_WIN.fame); } else assert.equal(A.S.arenas.capital.losses, 1);
  assert.equal(A.S.arenas.erantel, undefined, 'not at E-Rantel');
  await R.pg.refresh();
  assert.equal(R.pg.st.me.r, 2000 - me.r, 'what one gained the other lost');
  assert.equal(R.pg.st.me.hist[0].vsName, 'Alda');
  // the same seed fights the same fight: what the challenger's game reports is what anyone's would
  assert.ok(A.pg.st.me.hist[0].rounds > 0);
});

test('a party holding something this version does not know: the bout is called off', async () => {
  globalThis.fetch = fakeGitHub();
  const A = await player('Alda', 'fighter', 2), R = await player('Ren', 'mage', 2);
  await A.pg.enter(FOUR);
  R.S.player.classes.future_class = 3;
  await R.pg.enter(FOUR);
  assert.ok(unknownIn(partyKit(pickChars(R, FOUR))));
  await A.pg.find();
  assert.equal(A.pg.bout, null);
  assert.match(A.pg.err, /doesn't know/);
  assert.equal(A.pg.st.me.hist[0].void != null, true);
  assert.equal(A.pg.st.me.r, 1000, 'no rating lost');
});

test('the house\'s teams: put on the ladder once, fought like anyone, and challenging defences themselves', async () => {
  const gh = fakeGitHub();
  globalThis.fetch = gh;
  const A = await player('Alda', 'fighter', 4, { house: true });
  await A.pg.enter(FOUR);
  assert.equal(A.pg.err, '');
  assert.equal(A.pg.st.house, HOUSE_VER, 'the list was sent');
  let L = gh.json('pg/ladder.json');
  const house = Object.keys(L.rows).filter((k) => k.startsWith('h~'));
  assert.ok(house.length >= 40, `${house.length} house teams`);
  assert.ok(house.includes('h~darkness') && house.includes('h~foresight') && house.includes('h~swords_of_darkness'));
  // another game finds the list there, and doesn't send it again
  const B = await player('Bera', 'mage', 4, { house: true });
  await B.pg.enter(FOUR);
  assert.equal(gh.json('pg/ladder.json').house.at, L.house.at, 'not sent twice');
  // matched with someone near: a house team, here, of all those on the ladder
  for (let i = 0; i < 6 && !A.pg.bout?.theirs.house; i++) {
    if (A.pg.bout) { A.pg.fight(false, FOUR); while (A.pg.busy) await new Promise((r) => setTimeout(r, 5)); }
    await A.pg.find();
  }
  assert.ok(A.pg.bout?.theirs.house, 'a house team came up');
  const opp = 'h~' + A.pg.bout.theirs.house;
  A.pg.fight(false, FOUR);
  await new Promise((r) => setTimeout(r, 0));
  while (A.pg.busy) await new Promise((r) => setTimeout(r, 5));
  assert.equal(A.pg.err, '');
  L = gh.json('pg/ladder.json');
  assert.equal(L.rows[opp].w + L.rows[opp].l, 1, 'the house team\'s record moved');
  assert.equal(L.rows[opp].hist[0].att, false, 'it defended');
  // a challenge from the house: handed to a game that asks, fought there on Auto, and reported (the save program's
  // dice held at their lowest: the first house team, against the nearest, a quick bout at these levels)
  const rnd = Math.random;
  Math.random = () => 0;
  try { await A.pg.chore(); } finally { Math.random = rnd; }
  L = gh.json('pg/ladder.json');
  assert.deepEqual(L.chores, {}, 'settled');
  // (the hour before was settled first, by the odds: every house team made its challenges for it)
  assert.equal(L.hour, pgHour() - 1);
  assert.ok(Object.values(L.rows).filter((r) => r.house && !r.out).every((r) => r.hh >= pgHour() - 1));
  const att = Object.entries(L.rows).filter(([k, r]) => k.startsWith('h~') && r.hh === pgHour() && r.hc === 1);
  assert.equal(att.length, 1, 'one house team challenged this hour');
  const [hk, H] = att[0], def = L.rows[H.hist[0].vs];
  assert.equal(H.hist[0].att, true);
  assert.equal(def.hist[0].vs, hk);
  assert.equal(def.hist[0].att, false);
  assert.equal(H.hist[0].d + def.hist[0].d, 0, 'what one gained the other lost');
  // not again within the minute
  await A.pg.chore();
  assert.equal(Object.values(gh.json('pg/ladder.json').rows).filter((r) => r.hh === pgHour()).length, 1);
});

test('fame from the ranked ladder: the first ten fights of the game\'s day pay it, a win more than a loss', () => {
  const S = { t: 5 * DAY + 100, arenas: {} };
  const got = [];
  for (let i = 0; i < RANKED_FAME_BOUTS; i++) got.push(rankedFame(S, i % 2 === 0));
  assert.deepEqual(got.slice(0, 2).map((F) => F.fame), [RANKED_WIN.fame, RANKED_LOSS_FAME]);
  assert.ok(got.every((F) => F.fame > 0), 'all ten pay');
  assert.deepEqual(got.map((F) => F.left), [9, 8, 7, 6, 5, 4, 3, 2, 1, 0]);
  assert.equal(rankedFame(S, true).fame, 0, 'the eleventh pays none');
  assert.equal(rankedFame(S, false).fame, 0);
  S.t += DAY;
  const F = rankedFame(S, true);
  assert.equal(F.fame, RANKED_WIN.fame, 'a new day pays again');
  assert.equal(F.left, RANKED_FAME_BOUTS - 1);
  // a ranked loss adds its fame at the arena; one past the ten neither adds nor costs; any other loss costs a point
  ARN.lost(S, 'capital', { mode: 'ranked', lostFame: RANKED_LOSS_FAME });
  assert.equal(S.arenas.capital.fame, RANKED_LOSS_FAME);
  ARN.lost(S, 'capital', { mode: 'ranked', lostFame: 0 });
  assert.equal(S.arenas.capital.fame, RANKED_LOSS_FAME);
  ARN.lost(S, 'capital', {});
  assert.equal(S.arenas.capital.fame, RANKED_LOSS_FAME - 1);
});

test('a ranked bout: nothing can be stolen in it', () => {
  const grid = { w: 9, h: 9, ox: 0, oz: 0, height: new Int16Array(81).fill(20), blocked: new Uint8Array(81), water: new Uint8Array(81), blockH: new Float32Array(81) };
  const thief = unitFromChar(hero('Tia', 'fighter', 6), 'ally'), mark = unitFromMonster('goblin', 'enemy', { lvl: 1, uid: 'g1' });
  thief.abilities.push('steal');
  const fight = (noSteal) => {
    const b = new Battle({ grid, seed: 2, allies: [thief], enemies: [mark], inv: [] });
    thief.x = 4; thief.z = 4; mark.x = 5; mark.z = 4; thief.sp = 99; thief.acted = thief.moved = false;
    if (noSteal) b.noSteal = true;
    return b;
  };
  assert.equal(fight(false).canUse(thief, 'steal'), null, 'anywhere else it can be tried');
  const b = fight(true);
  assert.match(String(b.canUse(thief, 'steal')), /stolen/);
  b.cur = thief; b.events.length = 0;
  b.steal(thief, mark);
  assert.ok(b.events.some((e) => e.type === 'text' && /Ranked Ladder/.test(e.text)));
  // and the ladder's bouts are started that way
  const bt = ARN.boutStart({ x: 40, y: 20, z: 40 }, [unitFromChar(hero('A', 'fighter', 2), 'ally')], [unitFromMonster('goblin', 'enemy', { lvl: 1, uid: 'g2' })], { seed: 3, noSteal: true });
  assert.equal(bt.noSteal, true);
});

test('what a ranked bout taught your four is kept, though copies fought it: practice, and Rimuru\'s Predator', async () => {
  globalThis.fetch = fakeGitHub();
  const A = await player('Alda', 'fighter', 4);
  const rim = spawnRimuru({ npcs: {} }).traveler, f1 = A.S.companions.f1;
  A.S.companions.rimuru = rim;
  f1.practice = { heal: 2, bless: 9 };
  // what rpg/arena.js boutTally makes of a bout's end: the monsters of theirs that fell, who of yours stood, practice
  const T = ARN.boutTally({ units: [
    { uid: 'pga~rimuru_a', alive: true, ref: {} }, { uid: 'pga~f1_a', alive: false, ref: { practice: { heal: 5, bless: 3 } } },
    { uid: 'pgb~h~x~1_b', alive: false, kind: 'monster', mid: 'goblin' }, { uid: 'pgb~h~x~2_b', alive: true, kind: 'monster', mid: 'wolf' },
  ] });
  assert.deepEqual(T, { fell: ['goblin'], stood: ['rimuru'], practice: { f1: { heal: 5, bless: 3 } } });
  const rnd = Math.random;
  Math.random = () => 0;
  try {
    A.pg.learned(T, [rim, f1], false);
    assert.deepEqual(f1.practice, { heal: 5, bless: 9 }, 'practice kept, win or lose (the most of each)');
    assert.equal(rim.predation.samples, 0, 'a bout lost: nothing analysed');
    A.pg.learned({ ...T, stood: [] }, [rim, f1], true);
    assert.equal(rim.predation.samples, 0, 'won, but not on his feet at the end');
    A.pg.learned(T, [rim, f1], true);
    assert.equal(rim.predation.samples, 1, 'won, standing: the goblin that fell is analysed');
    assert.equal(rim.predation.seen.goblin, 1);
    assert.equal(rim.predation.seen.wolf, undefined, 'not the wolf that stood');
  } finally { Math.random = rnd; }
});

test('the ladder hears who of the story is in your service: the house teams of them alone are skipped', async () => {
  globalThis.fetch = fakeGitHub();
  const sent = [];
  const A = await player('Alda', 'fighter', 4, { sent });
  for (const id of ['arche', 'hekkeran', 'imina', 'roberdyck']) A.S.companions[id] = { ...hero(id, 'fighter', 4), id };
  await A.pg.enter(FOUR);
  assert.equal(A.pg.err, '');
  const enter = sent.find((x) => x.path.endsWith('/pg/enter'));
  assert.deepEqual([...enter.body.with].sort(), ['arche', 'hekkeran', 'imina', 'roberdyck']);
  await A.pg.find();
  const bout = sent.find((x) => x.path.endsWith('/pg/bout'));
  assert.deepEqual(bout.body.skip, ['foresight'], 'Foresight, all four of them yours');
});

test('the trading post between worlds: sold, bought, paid, each thing handed over once', async () => {
  globalThis.fetch = fakeGitHub();
  const A = await player('Alda', 'fighter', 2), R = await player('Ren', 'mage', 2);
  invAdd(A.S.inv, 'potion_minor', 5);
  assert.ok(tradeable('potion_minor'));
  await A.pg.refresh();
  await A.pg.sell(A.S.inv.find((s) => s.id === 'potion_minor'), 3, 120);
  assert.equal(A.pg.err, '');
  assert.equal(invCount(A.S.inv, 'potion_minor'), 2, 'out of the pack while it is for sale');
  assert.equal(A.pg.trade.rows.length, 1);
  assert.deepEqual(A.S.pgPend.sell, {});
  await R.pg.refresh();
  const x = R.pg.trade.rows[0];
  assert.equal(x.byName, 'Alda');
  await R.pg.buy(x);
  assert.equal(R.pg.err, '');
  assert.equal(R.S.coin, 880);
  assert.equal(invCount(R.S.inv, 'potion_minor'), 3);
  assert.deepEqual(R.S.pgPend.buy, {});
  assert.equal(R.pg.trade.owed.length, 0, 'handed over and cleared');
  await R.pg.refresh();
  assert.equal(invCount(R.S.inv, 'potion_minor'), 3, 'not handed over twice');
  // the seller is paid when they next look in
  await A.pg.refresh();
  assert.equal(A.S.coin, 1120);
  assert.ok(A.journals.some((t) => /Ren bought your 3 × /.test(t)));
  await A.pg.refresh();
  assert.equal(A.S.coin, 1120, 'paid once');
  // taken back
  invAdd(A.S.inv, 'shortsword_iron', 1);
  await A.pg.sell(A.S.inv.find((s) => s.id === 'shortsword_iron'), 1, 500);
  assert.equal(invCount(A.S.inv, 'shortsword_iron'), 0);
  await A.pg.takeBack(A.pg.trade.rows.find((r) => r.item.id === 'shortsword_iron'));
  assert.equal(invCount(A.S.inv, 'shortsword_iron'), 1);
  // not World Items, not quest papers
  assert.equal(tradeable('letter_carne'), false);
});

test('buying something someone else got first: the coin comes straight back', async () => {
  globalThis.fetch = fakeGitHub();
  const A = await player('Alda', 'fighter', 2), R = await player('Ren', 'mage', 2), M = await player('Mira', 'cleric', 2);
  invAdd(A.S.inv, 'potion_minor', 1);
  await A.pg.sell(A.S.inv[0], 1, 50);
  await R.pg.refresh(); await M.pg.refresh();
  await M.pg.buy(M.pg.trade.rows[0]);
  await R.pg.buy(R.pg.trade.rows[0]);
  assert.match(R.pg.err, /Someone else bought that/);
  assert.equal(R.S.coin, 1000);
  assert.deepEqual(R.S.pgPend.buy, {});
  assert.equal(M.S.coin, 950);
});

test('the connection drops halfway: a purchase that never arrived is refunded, a sale that never arrived comes back', async () => {
  globalThis.fetch = fakeGitHub();
  const down = { on: false };
  const A = await player('Alda', 'fighter', 2), R = await player('Ren', 'mage', 2, { down });
  invAdd(A.S.inv, 'potion_minor', 2);
  await A.pg.sell(A.S.inv[0], 2, 80);
  await R.pg.refresh();
  const x = R.pg.trade.rows[0];
  down.on = true;
  await R.pg.buy(x);
  assert.ok(R.pg.err);
  assert.equal(R.S.coin, 920, 'paid, waiting to hear');
  assert.ok(R.S.pgPend.buy[x.id]);
  down.on = false;
  const t0 = realNow();
  Date.now = () => t0 + 61000;
  await R.pg.refresh();
  assert.equal(R.S.coin, 1000, 'refunded');
  assert.deepEqual(R.S.pgPend.buy, {});
  // a sale whose answer was lost
  invAdd(R.S.inv, 'shortsword_iron', 1);
  Date.now = realNow;
  down.on = true;
  await R.pg.sell(R.S.inv.find((s) => s.id === 'shortsword_iron'), 1, 300);
  assert.equal(invCount(R.S.inv, 'shortsword_iron'), 0);
  assert.equal(Object.keys(R.S.pgPend.sell).length, 1);
  down.on = false;
  Date.now = () => realNow() + 61000;
  await R.pg.refresh();
  assert.equal(invCount(R.S.inv, 'shortsword_iron'), 1, 'back in the pack');
  assert.deepEqual(R.S.pgPend.sell, {});
});

test('without an account, or with a save program not yet updated, the tab says why', async () => {
  globalThis.fetch = fakeGitHub();
  const A = await player('Alda', 'fighter', 2);
  A.cloud.account = null;
  assert.match(A.pg.why(), /Sign in/);
  const B = await player('Bera', 'fighter', 2);
  B.cloud.backend.f = async (url, o) => (new URL(url).pathname.startsWith('/pg') ? new Response(JSON.stringify({ error: 'Nothing here.' }), { status: 404 }) : toWorker(url, o));
  await B.pg.refresh();
  assert.equal(B.pg.why(), OLD);
  assert.match(B.pg.err, /hasn't been updated/);
});
