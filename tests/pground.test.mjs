// The Proving Ground across worlds, end to end: two players' games (game/pground.js) talking to the save program
// (server/worker.js) through the game's own account client (game/account.js RelayBackend), with GitHub stood in for by
// files in memory. The ladder (entering, a bout fought on Auto, ratings), the trading post (selling, buying, being
// paid, things handed over once), and what happens when the connection drops or the save program is out of date.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../server/worker.js';
import { RelayBackend } from '../js/game/account.js';
import { ProvingWorlds, partyKit, unknownIn, tradeable, OLD } from '../js/game/pground.js';
import { newCharacter, addClassLevel, gainXP, invCount, invAdd } from '../js/rpg/character.js';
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
    if (method === 'DELETE') { files.delete(p); return res(200, {}); }
    if (cur ? body.sha !== cur.sha : body.sha) return res(cur ? 409 : 422, {});
    const sha = 's' + (++n); files.set(p, { text: Buffer.from(body.content, 'base64').toString(), sha });
    return res(200, { content: { sha } });
  };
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
// A player's game, as much of it as the Proving Ground uses.
async function player(name, cls, lvl, { down = null } = {}) {
  const b = new RelayBackend('https://w.example', (url, o) => (down?.on ? Promise.reject(new Error('offline')) : toWorker(url, o)));
  const a = await b.create(name, 'pass');
  b.setAuth(a.auth);
  const me = hero(name, cls, lvl, true), friend = hero(name + "'s friend", 'cleric', lvl);
  const S = { player: me, party: [friend], coin: 1000, inv: [], arenas: {} };
  const g = { S, journals: [], saves: 0, cloud: { backend: b, account: { key: a.key, name: a.name, kind: 'relay' } }, partyChars: () => [me, friend], journal(t) { this.journals.push(t); }, autosave() { this.saves++; return true; }, monsterAlly() { throw new Error('no monsters here'); } };
  g.pg = new ProvingWorlds(g);
  return g;
}
const realNow = Date.now;
test.afterEach(() => { Date.now = realNow; });

test('two worlds on the ladder: entered, a bout found, fought on Auto and reported, ratings moved both ways', async () => {
  globalThis.fetch = fakeGitHub();
  const A = await player('Alda', 'fighter', 4), R = await player('Ren', 'mage', 3);
  assert.equal(A.pg.why(), null);
  await A.pg.enter(); await R.pg.enter();
  assert.equal(A.pg.err, '');
  assert.equal(A.pg.st.me.name, 'Alda');
  assert.deepEqual(A.pg.st.me.sum.map((s) => s.n), ['Alda', "Alda's friend"]);
  await A.pg.find();
  assert.ok(A.pg.bout, A.pg.err);
  assert.equal(A.pg.bout.theirs.name, 'Ren');
  // the fight, on Auto, and its result sent
  A.pg.fight(false);
  await new Promise((r) => setTimeout(r, 0));
  while (A.pg.busy) await new Promise((r) => setTimeout(r, 5));
  assert.equal(A.pg.err, '');
  assert.equal(A.pg.bout, null);
  const me = A.pg.st.me;
  assert.equal(me.w + me.l, 1);
  assert.equal(me.n, 1);
  assert.equal(Math.abs(me.r - 1000), 16);
  assert.match(A.journals.at(-1), /on the Proving Ground's ladder/);
  if (me.w) assert.equal(A.S.arenas.erantel.marks, 1, 'a win earns a mark');
  await R.pg.refresh();
  assert.equal(R.pg.st.me.r, 2000 - me.r, 'what one gained the other lost');
  assert.equal(R.pg.st.me.hist[0].vsName, 'Alda');
  // the same seed fights the same fight: what the challenger's game reports is what anyone's would
  assert.ok(A.pg.st.me.hist[0].rounds > 0);
});

test('a party holding something this version does not know: the bout is called off', async () => {
  globalThis.fetch = fakeGitHub();
  const A = await player('Alda', 'fighter', 2), R = await player('Ren', 'mage', 2);
  await A.pg.enter();
  R.partyChars = () => { const c = hero('Ren', 'mage', 2, true); c.classes.future_class = 3; return [c]; };
  await R.pg.enter();
  assert.ok(unknownIn(partyKit(R.partyChars())));
  await A.pg.find();
  assert.equal(A.pg.bout, null);
  assert.match(A.pg.err, /doesn't know/);
  assert.equal(A.pg.st.me.hist[0].void != null, true);
  assert.equal(A.pg.st.me.r, 1000, 'no rating lost');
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
