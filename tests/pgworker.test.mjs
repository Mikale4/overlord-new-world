// The Proving Ground across worlds, in the save program (server/worker.js): the ladder, bouts and the trading post,
// against a stand-in for GitHub's API that keeps files in memory and refuses a write whose sha is out of date.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { pgTouchReset, pgCronPick, pgWorldDir, PG_NO_WORLD, PG_CRON_LADDERS, pgPick, pgDelta, pgExpect, PG_BOUTS, PG_TTL, PG_START, houseLvl, pgRounds, pgHour, pgAppetite, pgTier, PG_TIERS, PG_HOUR, PG_TEAM, PG_WORLD_GAP, PG_SEASON } from '../server/worker.js';

function fakeGitHub() {
  const files = new Map(); let n = 0;
  const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
  const fetch = async (url, o = {}) => {
    const u = new URL(url), m = u.pathname.match(/\/repos\/[^/]+\/[^/]+(\/.*)$/), path = m[1], method = o.method || 'GET';
    const res = (status, body, raw = false) => new Response(raw ? body : JSON.stringify(body), { status, headers: { etag: '"e' + n + '"' } });
    if (path.startsWith('/git/ref/heads/')) return res(200, { object: { sha: 'x' } });
    const c = path.match(/^\/contents\/(.+)$/);
    if (!c) return res(404, { message: 'no' });
    const p = decodeURIComponent(c[1]), f = files.get(p);
    if (method === 'GET') {
      if (!f) return res(404, { message: 'Not Found' });
      if (/raw/.test(o.headers?.accept || '')) return res(200, f.text, true);
      return res(200, { sha: f.sha, content: b64(f.text) });
    }
    const body = JSON.parse(o.body);
    if (method === 'PUT') {
      await new Promise((r) => setTimeout(r, 1)); // let writes sent together cross
      const cur = files.get(p);
      if (cur ? body.sha !== cur.sha : body.sha) return res(cur ? 409 : 422, { message: 'sha' });
      const sha = 's' + (++n);
      files.set(p, { text: Buffer.from(body.content, 'base64').toString('utf8'), sha });
      return res(cur ? 200 : 201, { content: { sha } });
    }
    if (method === 'DELETE') { files.delete(p); return res(200, {}); }
    return res(405, {});
  };
  return { files, fetch };
}

const env = { GITHUB_TOKEN: 't', SESSION_SECRET: 'secret' };
let GH;
// (owner's rule) every world has its own ladder: a ladder request names its world (?w=); these tests are in one co-op
// world unless they say otherwise
const WORLD = 'c.testworld1', LAD = 'pg/w/c~testworld1/ladder.json', PARTY = 'pg/w/c~testworld1/party/';
const inWorld = (path, w = WORLD) => (path === '/pg' || (path.startsWith('/pg/') && !path.startsWith('/pg/trade'))) && !path.includes('?') && w ? `${path}?w=${w}` : path;
const call = async (method, path, body, token, w) => {
  path = inWorld(path, w);
  const r = await worker.fetch(new Request('https://w.example' + path, { method, headers: { ...(token ? { authorization: 'Bearer ' + token } : {}), ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }), env);
  return { status: r.status, j: await r.json() };
};
async function setup(names = ['Alda', 'Ren', 'Mira']) {
  GH = fakeGitHub();
  pgTouchReset();
  globalThis.fetch = GH.fetch;
  const T = {};
  for (const nm of names) T[nm] = (await call('POST', '/signup', { name: nm, proof: 'a'.repeat(64) })).j.token;
  return T;
}
const kit = (name, lvl) => ({ chars: [{ id: 'p', name, isPlayer: true, lvl }, { id: 'c1', name: name + "'s friend" }] });
const enter = (T, nm, lvl = 10) => call('POST', '/pg/enter', { name: nm, lvl, kit: kit(nm, lvl), sum: [{ n: nm, c: 'Fighter', l: lvl }], game: 'v1' }, T[nm]);
const realNow = Date.now;
test.afterEach(() => { Date.now = realNow; });

test('the save program says it has the Proving Ground, and only for those signed in', async () => {
  await setup([]);
  assert.equal((await call('GET', '/')).j.pg, 1);
  assert.equal((await call('GET', '/pg')).status, 401);
});

test('entering parties puts them on the ladder at the starting rating', async () => {
  const T = await setup();
  const e = await enter(T, 'Alda', 12);
  assert.equal(e.status, 200);
  assert.equal(e.j.me.r, PG_START);
  await enter(T, 'Ren', 10);
  const g = (await call('GET', '/pg', null, T.Alda)).j;
  assert.equal(g.count, 2);
  assert.equal(g.me.name, 'Alda');
  assert.equal(g.me.lvl, 12);
  assert.equal(g.top.length, 2);
  assert.ok(GH.files.has(PARTY + 'alda.json'));
  const nobody = (await call('GET', '/pg', null, T.Mira)).j;
  assert.equal(nobody.me, null);
  assert.equal((await call('POST', '/pg/bout', {}, T.Mira)).status, 409, 'no bout before entering');
  assert.equal((await call('POST', '/pg/enter', { name: 'Mira', lvl: 5, kit: { chars: [] } }, T.Mira)).status, 400, 'an empty party is refused');
});

test('a bout: the program picks the other side and the seed, and asks the same bout again until it is reported', async () => {
  const T = await setup();
  await enter(T, 'Alda'); await enter(T, 'Ren');
  const b = await call('POST', '/pg/bout', {}, T.Alda);
  assert.equal(b.status, 200);
  assert.equal(b.j.bout.opp, 'ren');
  assert.ok(b.j.bout.seed > 0);
  assert.equal(b.j.mine.name, 'Alda');
  assert.equal(b.j.theirs.name, 'Ren');
  assert.equal(b.j.theirs.kit.chars.length, 2);
  const again = await call('POST', '/pg/bout', {}, T.Alda);
  assert.equal(again.j.bout.id, b.j.bout.id, 'the same bout');
  assert.equal(again.j.bout.seed, b.j.bout.seed, 'the same seed: no rolling again for a better one');
  assert.equal((await enter(T, 'Alda')).status, 409, 'no new party in the middle of a bout');
  // reported: ratings move both ways, both records show it
  const r = await call('POST', '/pg/result', { id: b.j.bout.id, won: true, rounds: 6, game: 'v1' }, T.Alda);
  assert.equal(r.status, 200);
  assert.equal(r.j.d, 16);
  assert.equal(r.j.me.r, PG_START + 16);
  assert.equal(r.j.me.w, 1);
  const ren = (await call('GET', '/pg', null, T.Ren)).j.me;
  assert.equal(ren.r, PG_START - 16);
  assert.equal(ren.l, 1);
  assert.equal(ren.hist[0].vsName, 'Alda');
  assert.equal(ren.hist[0].att, false);
  assert.equal(ren.hist[0].won, false);
  assert.equal((await call('POST', '/pg/result', { id: b.j.bout.id, won: true }, T.Alda)).status, 409, 'settled once');
  const top = (await call('GET', '/pg', null, T.Alda)).j;
  assert.equal(top.rank, 1);
  assert.equal(top.top[0].name, 'Alda');
});

test('a bout walked away from counts as a loss, and there are only so many a day', async () => {
  const T = await setup();
  await enter(T, 'Alda'); await enter(T, 'Ren');
  const t0 = realNow();
  Date.now = () => t0;
  await call('POST', '/pg/bout', {}, T.Alda);
  Date.now = () => t0 + PG_TTL + 1000;
  const g = (await call('GET', '/pg', null, T.Alda)).j;
  assert.equal(g.me.open, null);
  assert.equal(g.me.l, 1);
  assert.ok(g.me.hist[0].walked);
  assert.ok(g.me.r < PG_START);
  // the day's bouts (the walked one counted)
  let last;
  for (let i = 1; i < PG_BOUTS; i++) {
    const b = await call('POST', '/pg/bout', {}, T.Alda);
    assert.equal(b.status, 200, 'bout ' + (i + 1));
    last = await call('POST', '/pg/result', { id: b.j.bout.id, won: i % 2 === 0 }, T.Alda);
    assert.equal(last.status, 200);
  }
  const over = await call('POST', '/pg/bout', {}, T.Alda);
  assert.equal(over.status, 429);
  assert.match(over.j.error, /bouts today/);
  Date.now = () => t0 + 86400000 * 1.2;
  assert.equal((await call('POST', '/pg/bout', {}, T.Alda)).status, 200, 'a new day');
});

test('withdrawing keeps the rating, and no one is matched with a party that is out', async () => {
  const T = await setup();
  await enter(T, 'Alda'); await enter(T, 'Ren');
  const b = await call('POST', '/pg/bout', {}, T.Alda);
  await call('POST', '/pg/result', { id: b.j.bout.id, won: false }, T.Alda);
  assert.equal((await call('POST', '/pg/leave', {}, T.Ren)).status, 200);
  const g = (await call('GET', '/pg', null, T.Alda)).j;
  assert.equal(g.count, 1);
  assert.equal((await call('POST', '/pg/bout', {}, T.Alda)).status, 409, 'no one left to fight');
  const back = await enter(T, 'Ren');
  assert.equal(back.j.me.r, PG_START + 16, 'the rating was kept');
});

test('matching: nearest by rating and level, and not the same side twice running', () => {
  const rows = { a: { r: 1000, lvl: 10, last: 'b' }, b: { r: 1005, lvl: 10 }, c: { r: 1010, lvl: 11 }, d: { r: 1400, lvl: 60 }, e: { r: 1000, lvl: 10, out: true } };
  const seen = new Set();
  for (let i = 0; i < 40; i++) seen.add(pgPick(rows, 'a', () => i / 40));
  assert.ok(!seen.has('b'), 'not the last one');
  assert.ok(!seen.has('e'), 'not one that is out');
  assert.ok(seen.has('c'));
  assert.equal(pgPick({ a: { r: 1000, lvl: 1, last: 'b' }, b: { r: 1000, lvl: 1 } }, 'a'), 'b', 'the last one if there is no one else');
  assert.equal(pgDelta(1000, 1000, true), 16);
  assert.ok(pgDelta(1400, 1000, true) < 4, 'beating a much weaker side gains little');
  assert.ok(Math.abs(pgExpect(1200, 1000) - 0.76) < 0.01);
});

test('the trading post between worlds is closed: nothing put up or bought; what waits is still handed over', async () => {
  const T = await setup();
  const s = await call('POST', '/pg/trade/sell', { item: { id: 'potion_minor', n: 3 }, price: 150, name: 'Alda', what: 'Minor Healing Potion', tag: 't1' }, T.Alda);
  assert.equal(s.status, 410);
  assert.match(s.j.error, /closed/);
  assert.equal((await call('POST', '/pg/trade/buy', { id: 'x', price: 150 }, T.Ren)).status, 410);
  const tr = (await call('GET', '/pg/trade', null, T.Alda)).j;
  assert.deepEqual(tr, { rows: [], owed: [] });
  assert.equal((await call('POST', '/pg/trade/done', { oids: ['nonsense'] }, T.Alda)).status, 200);
});

test('the house\'s teams: a newer list only, taken off when left out, their challenges reported only by the game given them', async () => {
  const T = await setup(['Alda', 'Ren']);
  assert.equal((await call('GET', '/')).j.pgHouse, 1);
  await enter(T, 'Alda', 10);
  assert.equal((await call('GET', '/pg', null, T.Alda)).j.house, 0, 'no list yet');
  const row = (id, lvl) => ({ id, name: 'The ' + id, lvl, sum: [{ n: 'A', c: 'Human Fighter', l: lvl }] });
  assert.equal((await call('POST', '/pg/house', { ver: 1, rows: [{ id: 'Bad Id!', name: 'x', lvl: 5 }] }, T.Alda)).status, 400);
  assert.equal((await call('POST', '/pg/house', { ver: 1, rows: [row('h1', 9), row('h2', 11)] }, T.Alda)).status, 200);
  let st = (await call('GET', '/pg', null, T.Alda)).j;
  assert.equal(st.house, 1);
  assert.equal(st.top.filter((r) => r.house).length, 2);
  // an older or equal list changes nothing; a newer one without h2 takes it off the ladder (its rating kept)
  assert.equal((await call('POST', '/pg/house', { ver: 1, rows: [row('h9', 9)] }, T.Ren)).j.kept, true);
  await call('POST', '/pg/house', { ver: 2, rows: [row('h1', 9)] }, T.Ren);
  st = (await call('GET', '/pg', null, T.Alda)).j;
  assert.deepEqual(st.top.filter((r) => r.house).map((r) => r.key), ['h~h1']);
  const L = JSON.parse(GH.files.get(LAD).text);
  assert.equal(L.rows['h~h2'].out, true);
  // a bout against a house team: the side comes as an id for the game to build
  const b = (await call('POST', '/pg/bout', {}, T.Alda)).j;
  assert.equal(b.theirs.house, 'h1');
  assert.equal(b.theirs.g, 0);
  assert.equal((await call('POST', '/pg/result', { id: b.bout.id, won: true, rounds: 4 }, T.Alda)).j.grew, 1, 'beaten: it comes back stronger');
  // a challenge: h1 against Alda's defence, handed to the game that asked; only that game may report it
  const c = (await call('POST', '/pg/chore', {}, T.Ren)).j.chore;
  assert.equal(c.a.house, 'h1');
  assert.equal(c.a.g, 1, 'as its defeats have made it');
  assert.equal(c.a.lvl, houseLvl(9, 1));
  assert.equal(c.bName, 'Alda');
  assert.equal(c.b.kit.chars[0].name, 'Alda', 'her defence, to fight');
  assert.equal((await call('POST', '/pg/chore', {}, T.Ren)).j.chore, null, 'h1 is busy with it');
  assert.equal((await call('POST', '/pg/chore/result', { id: c.id, won: true, rounds: 6 }, T.Alda)).status, 409, 'not hers to report');
  const r = (await call('POST', '/pg/chore/result', { id: c.id, won: true, rounds: 6 }, T.Ren)).j;
  assert.ok(r.d > 0 && r.dB < 0);
  st = (await call('GET', '/pg', null, T.Alda)).j;
  assert.equal(st.me.hist[0].vs, 'h~h1');
  assert.equal(st.me.hist[0].att, false, 'she defended');
  assert.equal(st.me.hist[0].won, false);
  assert.equal(st.me.n, 1, 'defending is not one of her bouts of the day');
  assert.equal((await call('POST', '/pg/chore/result', { id: c.id, won: true, rounds: 6 }, T.Ren)).status, 409, 'once');
});

test('house teams grow when beaten; a defence carries who is in its player\'s service; empty teams are skipped; a challenge can be called off', async () => {
  const T = await setup(['Alda', 'Ren']);
  const row = (id, lvl) => ({ id, name: 'The ' + id, lvl, sum: [{ n: 'A', c: 'From the story', l: lvl }] });
  // Alda's defence goes up with the story's people in her service (and nothing else of the kind is kept)
  await call('POST', '/pg/enter', { name: 'Alda', lvl: 10, kit: kit('Alda', 10), sum: [], with: ['brain', 'Bad Id!', 7], game: 'v1' }, T.Alda);
  assert.deepEqual(JSON.parse(GH.files.get(PARTY + Object.keys(JSON.parse(GH.files.get(LAD).text).rows)[0] + '.json').text).with, ['brain']);
  await call('POST', '/pg/house', { ver: 2, rows: [row('foresight', 10), row('darkness', 10)] }, T.Alda);
  // skip: the ladder never matches her with a team everyone in which is hers
  for (let k = 0; k < 4; k++) {
    const b = (await call('POST', '/pg/bout', { skip: ['foresight'] }, T.Alda)).j;
    assert.equal(b.theirs.house, 'darkness');
    // she wins: darkness comes back stronger, a level every second defeat
    const r = (await call('POST', '/pg/result', { id: b.bout.id, won: true, rounds: 3 }, T.Alda)).j;
    assert.equal(r.grew, k + 1);
  }
  let L = JSON.parse(GH.files.get(LAD).text);
  assert.equal(L.rows['h~darkness'].g, 4);
  assert.equal(L.rows['h~darkness'].l0, 10);
  assert.equal(L.rows['h~darkness'].lvl, 12);
  assert.equal(L.rows['h~foresight'].g || 0, 0);
  // a newer list keeps what its defeats made of a team
  await call('POST', '/pg/house', { ver: 3, rows: [row('foresight', 10), row('darkness', 11)] }, T.Ren);
  L = JSON.parse(GH.files.get(LAD).text);
  assert.equal(L.rows['h~darkness'].lvl, houseLvl(11, 4));
  // a challenge comes with the defence's people in service (the game builds the house team without them), and is
  // called off with no change when there is no one left in it
  let c = null;
  for (let k = 0; k < 6 && !(c && c.a.house === 'foresight' && c.bName === 'Alda'); k++) {
    if (c) await call('POST', '/pg/chore/result', { id: c.id, void: true }, T.Ren);
    c = (await call('POST', '/pg/chore', {}, T.Ren)).j.chore;
  }
  if (c && c.bName === 'Alda') {
    assert.deepEqual(c.b.with, ['brain']);
    const before = JSON.parse(GH.files.get(LAD).text).rows;
    assert.equal((await call('POST', '/pg/chore/result', { id: c.id, void: true }, T.Ren)).j.void, true);
    const after = JSON.parse(GH.files.get(LAD).text).rows;
    for (const k of Object.keys(before)) { assert.equal(after[k].r, before[k].r); assert.equal(after[k].g, before[k].g); }
  }
  // a house team that loses its own challenge grows too
  c = (await call('POST', '/pg/chore', {}, T.Ren)).j.chore;
  if (c) {
    const was = JSON.parse(GH.files.get(LAD).text).rows['h~' + c.a.house].g || 0;
    await call('POST', '/pg/chore/result', { id: c.id, won: false, rounds: 5 }, T.Ren);
    assert.equal(JSON.parse(GH.files.get(LAD).text).rows['h~' + c.a.house].g, was + 1);
  }
});

test('matching leaves out the house teams asked to be skipped', () => {
  const rows = { me: { r: 1000, lvl: 10 }, 'h~a': { r: 1000, lvl: 10, house: 1 }, 'h~b': { r: 1000, lvl: 10, house: 1 } };
  for (let k = 0; k < 10; k++) assert.equal(pgPick(rows, 'me', Math.random, ['a']), 'h~b');
  assert.equal(pgPick(rows, 'me', Math.random, ['a', 'b']), null);
});

test('tiers by rating: everyone starts in Copper, and is matched within their tier', () => {
  assert.equal(PG_TIERS[pgTier(PG_START)].name, 'Copper');
  assert.equal(PG_TIERS[pgTier(800)].name, 'Copper');
  assert.equal(PG_TIERS[pgTier(1100)].name, 'Iron');
  assert.equal(PG_TIERS[pgTier(1250)].name, 'Silver');
  assert.equal(PG_TIERS[pgTier(2400)].name, 'Adamantite');
  const rows = { me: { r: 1250, lvl: 40 }, a: { r: 1000, lvl: 40 }, b: { r: 1210, lvl: 90 }, c: { r: 1290, lvl: 10 }, d: { r: 1400, lvl: 40 } };
  for (let i = 0; i < 30; i++) assert.ok(['b', 'c'].includes(pgPick(rows, 'me', Math.random)), 'only Silver');
  // no one else in your tier: anyone
  assert.ok(pgPick({ me: { r: 2000, lvl: 40 }, a: { r: 1000, lvl: 40 } }, 'me'));
});

test('house teams play every hour on their own: 1 to 3 challenges each, settled by the odds when no game fights them; whoever loses grows', async () => {
  const T = await setup(['Alda']);
  await enter(T, 'Alda');
  const rows = Array.from({ length: 12 }, (_, i) => ({ id: 'g' + String(i + 1).padStart(2, '0'), name: 'Team ' + i, lvl: 10 + i * 5, sum: [] }));
  await call('POST', '/pg/house', { ver: 1, rows }, T.Alda);
  const L0 = JSON.parse(GH.files.get(LAD).text);
  const keys = Object.keys(L0.rows).filter((k) => k.startsWith('h~'));
  assert.ok(keys.every((k) => [1, 2, 3].includes(pgAppetite(k))));
  assert.ok(new Set(keys.map(pgAppetite)).size > 1, 'some keener than others');
  const want = keys.reduce((s, k) => s + pgAppetite(k), 0);
  // an hour's round: the hour just ended is settled (a ladder made new counts its hours from then: here, made in the
  // hour before t0)
  const t0 = 1800000000000;
  const L = JSON.parse(GH.files.get(LAD).text);
  assert.equal(L.hour, pgHour() - 1, 'a ladder made new has no hours before it to settle');
  L.hour = pgHour(t0) - 2;
  const settled = pgRounds(L, t0);
  assert.equal(settled, want, 'every house team made its challenges, by the odds');
  assert.equal(L.hour, pgHour(t0) - 1);
  const hr = L.rows['h~g01'];
  assert.ok(hr.hist.some((x) => x.odds && x.att), 'kept in its history as settled by the odds');
  // a player's defence is never challenged by the odds
  assert.equal(L.rows.alda.w + L.rows.alda.l, 0);
  // the losers grew: every defeat counted
  const losses = keys.reduce((s, k) => s + L.rows[k].l, 0), grown = keys.reduce((s, k) => s + (L.rows[k].g || 0), 0);
  assert.equal(grown, losses);
  for (const k of keys) assert.equal(L.rows[k].lvl, houseLvl(L.rows[k].l0, L.rows[k].g || 0));
  // the same hour again: nothing more; the next hour: again; a day away: no more than a day of them
  assert.equal(pgRounds(L, t0 + 1000), 0);
  assert.equal(pgRounds(L, t0 + PG_HOUR), want);
  assert.equal(pgRounds(L, t0 + 40 * PG_HOUR), 24 * want);
  // a stronger team wins more often
  let up = 0;
  for (let i = 0; i < 400; i++) {
    const M = { rows: { 'h~a': { house: 1, r: 1000, lvl: 60, w: 0, l: 0, l0: 60 }, 'h~b': { house: 1, r: 1000, lvl: 30, w: 0, l: 0, l0: 30 } }, hour: pgHour(t0) - 2 };
    pgRounds(M, t0, Math.random);
    up += M.rows['h~a'].w > M.rows['h~a'].l ? 1 : 0;
  }
  assert.ok(up > 300, `the level-60 team won ${up} of 400`);
});

test('the Worker\'s hourly cron settles the hour on the ladder', async () => {
  const T = await setup(['Alda']);
  await enter(T, 'Alda');
  await call('POST', '/pg/house', { ver: 1, rows: [{ id: 'g01', name: 'A', lvl: 10, sum: [] }, { id: 'g02', name: 'B', lvl: 12, sum: [] }] }, T.Alda);
  // an hour later (the ladder was made in this hour)
  const waits = [], at = Date.now() + PG_HOUR;
  await worker.scheduled({ scheduledTime: at }, env, { waitUntil: (p) => waits.push(p) });
  await Promise.all(waits);
  const L = JSON.parse(GH.files.get(LAD).text);
  assert.equal(L.hour, pgHour(at) - 1);
  assert.ok(L.rows['h~g01'].w + L.rows['h~g01'].l >= 1, 'the house teams played');
  const st = (await call('GET', '/pg', null, T.Alda)).j;
  assert.equal(st.tiers.length, PG_TIERS.length);
  assert.equal(st.tiers[st.tier].name, PG_TIERS[pgTier(st.me.r)].name);
  assert.ok(st.round.next > Date.now());
  assert.ok(st.tiers.flatMap((x) => x.top).every((r) => !r.house || [1, 2, 3].includes(r.ph)));
});

test('the ladder is four against four: a fifth is refused, and a defence put up before the rule is faced as its strongest four', async () => {
  const T = await setup(['Alda', 'Ren']);
  const five = (nm) => ({ chars: [{ id: 'p', name: nm, isPlayer: true, classes: { fighter: 80 } }, { id: 'a', name: 'A', classes: { mage: 84 } }, { id: 'b', name: 'B', classes: { fighter: 82 } }, { id: 'c', name: 'C', classes: { monk: 82 } }, { id: 'd', name: 'D', classes: { bard: 30 } }] });
  const sum5 = [{ n: 'Ren', c: 'Fighter', l: 80 }, { n: 'A', c: 'Mage', l: 84 }, { n: 'B', c: 'Fighter', l: 82 }, { n: 'C', c: 'Monk', l: 82 }, { n: 'D', c: 'Bard', l: 30 }];
  const no = await call('POST', '/pg/enter', { name: 'Ren', lvl: 72, kit: five('Ren'), sum: sum5, game: 'v1' }, T.Ren);
  assert.equal(no.status, 400, 'a defence of five is refused');
  assert.match(no.j.error, new RegExp(`is ${PG_TEAM}`));
  // one put up before the rule: on file as five
  await call('POST', '/pg/enter', { name: 'Ren', lvl: 80, kit: { chars: five('Ren').chars.slice(0, 4) }, sum: sum5.slice(0, 4), game: 'v1' }, T.Ren);
  const L = JSON.parse(GH.files.get(LAD).text), key = Object.keys(L.rows).find((k) => L.rows[k].name === 'Ren');
  L.rows[key].sum = sum5; L.rows[key].lvl = 80;
  GH.files.set(LAD, { ...GH.files.get(LAD), text: JSON.stringify(L) });
  const P = JSON.parse(GH.files.get(`${PARTY}${key}.json`).text); P.kit = five('Ren');
  GH.files.set(`${PARTY}${key}.json`, { ...GH.files.get(`${PARTY}${key}.json`), text: JSON.stringify(P) });
  assert.equal((await call('GET', '/pg', null, T.Alda)).j.top.find((r) => r.name === 'Ren').sum.length, 4, 'shown as four');
  await enter(T, 'Alda', 80);
  const b = (await call('POST', '/pg/bout', {}, T.Alda)).j;
  assert.equal(b.theirs.name, 'Ren');
  assert.deepEqual(b.theirs.kit.chars.map((c) => c.name), ['Ren', 'A', 'B', 'C'], 'its strongest four, in its order');
  const row = JSON.parse(GH.files.get(LAD).text).rows[key];
  assert.equal(row.sum.length, 4, 'its row put right');
  assert.equal(row.lvl, 82, 'its level, the four\'s average');
});

test('a house team beaten in the world grows, counted once in a while per account, and the ladder tells the game every house team\'s standing', async () => {
  const T = await setup(['Alda', 'Ren']);
  await enter(T, 'Alda');
  await call('POST', '/pg/house', { ver: 1, rows: [{ id: 'g01', name: 'A', lvl: 10, sum: [] }, { id: 'momon', name: 'Darkness', lvl: 40, sum: [] }] }, T.Alda);
  const st = (await call('GET', '/pg', null, T.Alda)).j;
  assert.equal(st.houses.g01.g, 0);
  assert.equal(st.houses.g01.lvl, 10);
  assert.equal(st.houses.g01.tier, 0);
  assert.equal(st.houses.momon.lvl, 40);
  assert.equal((await call('POST', '/pg/world', { id: 'momon' }, T.Alda)).status, 400, 'only the made-up teams are met in the world');
  const t0 = realNow();
  Date.now = () => t0;
  const w = (await call('POST', '/pg/world', { id: 'g01' }, T.Alda)).j;
  assert.equal(w.ok, true);
  assert.equal(w.g, 1);
  assert.equal(w.lvl, houseLvl(10, 1));
  assert.equal((await call('POST', '/pg/world', { id: 'g01' }, T.Alda)).j.ok, false, 'once in a while, per account');
  assert.equal((await call('POST', '/pg/world', { id: 'g01' }, T.Ren)).j.g, 2, 'another account counts too');
  Date.now = () => t0 + PG_WORLD_GAP + 1000;
  assert.equal((await call('POST', '/pg/world', { id: 'g01' }, T.Alda)).j.g, 3);
  const L = JSON.parse(GH.files.get(LAD).text).rows['h~g01'];
  assert.equal(L.r, PG_START, 'no change to its rating');
  assert.ok(L.hist[0].world);
  assert.equal((await call('POST', '/pg/world', { id: 'g07' }, T.Alda)).j.ok, false, 'not on the ladder');
});

test('a new season: a ladder of an older season starts again once, everyone at the starting rating; defences and growth stay', async () => {
  const T = await setup(['Alda', 'Ren']);
  await enter(T, 'Alda'); await enter(T, 'Ren');
  await call('POST', '/pg/house', { ver: 1, rows: [{ id: 'g01', name: 'A', lvl: 10, sum: [] }] }, T.Alda);
  assert.equal(JSON.parse(GH.files.get(LAD).text).season, PG_SEASON, 'a ladder made new starts in this season');
  // the ladder as an older season left it: ratings, records, history, a bout left open, a challenge handed out, growth
  const L0 = JSON.parse(GH.files.get(LAD).text);
  delete L0.season;
  Object.assign(L0.rows.Alda || L0.rows[Object.keys(L0.rows).find((k) => L0.rows[k].name === 'Alda')], { r: 1260, w: 9, l: 1, hist: [{ t: 1, won: true }], last: 'x', open: { id: 'b1', opp: 'y', at: Date.now() }, n: 3 });
  const ren = Object.keys(L0.rows).find((k) => L0.rows[k].name === 'Ren');
  Object.assign(L0.rows[ren], { r: 880, w: 0, l: 7 });
  Object.assign(L0.rows['h~g01'], { r: 1105, w: 3, l: 4, g: 4, lvl: houseLvl(10, 4) });
  L0.chores = { c1: { id: 'c1', a: 'h~g01', b: ren, by: 'z', at: Date.now() } };
  GH.files.set(LAD, { text: JSON.stringify(L0), sha: 'old' });
  const st = (await call('GET', '/pg', null, T.Alda)).j;
  assert.equal(st.season.n, PG_SEASON);
  assert.ok(st.season.at > 0);
  assert.equal(st.me.r, PG_START);
  assert.equal(st.me.w + st.me.l, 0);
  assert.equal(st.me.hist.length, 0);
  assert.equal(st.me.open, null, 'a bout left open is called off, not counted as a loss');
  assert.equal(st.tier, 0, 'everyone is in Copper');
  assert.equal(st.houses.g01.r, PG_START);
  assert.equal(st.houses.g01.g, 4, 'house teams keep their growth');
  assert.equal(st.houses.g01.lvl, houseLvl(10, 4));
  const L1 = JSON.parse(GH.files.get(LAD).text);
  assert.equal(L1.rows[ren].r, PG_START);
  assert.equal(L1.rows[ren].l, 0);
  assert.equal(Object.keys(L1.chores).length, 0, 'challenges handed out are called off');
  assert.ok(GH.files.has(`${PARTY}${ren}.json`), 'defences stay up');
  // once only: looking at the ladder again writes nothing
  const sha = GH.files.get(LAD).sha;
  await call('GET', '/pg', null, T.Ren);
  assert.equal(JSON.parse(GH.files.get(LAD).text).season, PG_SEASON);
  assert.equal(GH.files.get(LAD).sha, sha, 'started again once, not on every look');
  // the hourly cron starts an old ladder again too
  const L2 = JSON.parse(GH.files.get(LAD).text);
  delete L2.season; L2.rows['h~g01'].r = 1300;
  GH.files.set(LAD, { text: JSON.stringify(L2), sha: 'old2' });
  const waits = [];
  await worker.scheduled({ scheduledTime: Date.now() }, env, { waitUntil: (p) => waits.push(p) });
  await Promise.all(waits);
  const L3 = JSON.parse(GH.files.get(LAD).text);
  assert.equal(L3.season, PG_SEASON);
  assert.ok(Math.abs(L3.rows['h~g01'].r - PG_START) <= 40, 'back at the start (give or take the hour\'s own bouts)');
});

test('every world has its own ladder: co-op worlds shared by their members, single-player worlds their account\'s alone', async () => {
  const T = await setup(['Alda', 'Ren', 'Mira']);
  // no world named: an older game is asked to reload
  const old = await call('GET', '/pg', null, T.Alda, null);
  assert.equal(old.status, 409); assert.equal(old.j.error, PG_NO_WORLD);
  assert.equal((await call('POST', '/pg/bout', {}, T.Alda, 'x.nothing')).status, 409);
  assert.equal((await call('GET', '/pg/trade', null, T.Alda, null)).status, 200, 'the old trading post needs no world');
  // Alda and Ren in one co-op world, Mira in another
  await enter(T, 'Alda'); await enter(T, 'Ren');
  await call('POST', '/pg/enter', { name: 'Mira', lvl: 10, kit: kit('Mira', 10), sum: [], game: 'v1' }, T.Mira, 'c.otherworld9');
  const a = (await call('GET', '/pg', null, T.Alda)).j, m = (await call('GET', '/pg', null, T.Mira, 'c.otherworld9')).j;
  assert.deepEqual(a.top.map((x) => x.name).sort(), ['Alda', 'Ren']);
  assert.deepEqual(m.top.map((x) => x.name), ['Mira'], 'no one from another world');
  assert.equal((await call('POST', '/pg/bout', {}, T.Mira, 'c.otherworld9')).status, 409, 'alone on its ladder: no one to fight');
  const b = await call('POST', '/pg/bout', {}, T.Alda);
  assert.equal(b.j.bout.opp, 'ren', 'matched within the world');
  assert.ok(GH.files.has('pg/w/c~otherworld9/party/mira.json') && GH.files.has(PARTY + 'ren.json'));
  assert.ok(!GH.files.has('pg/ladder.json'), 'the old shared ladder is not used');
  // a single-player world: kept under its account, so the same world id from another account is another ladder
  await call('POST', '/pg/enter', { name: 'Alda', lvl: 10, kit: kit('Alda', 10), sum: [], game: 'v1' }, T.Alda, 's.myworld1');
  const solo = (await call('GET', '/pg', null, T.Ren, 's.myworld1')).j;
  assert.equal(solo.me, null); assert.equal(solo.top.length, 0, 'Ren never reaches Alda\'s own world');
  assert.ok(GH.files.has('pg/w/s~alda~myworld1/ladder.json'));
  assert.equal(pgWorldDir('alda', 's.myworld1'), 's~alda~myworld1');
  assert.equal(pgWorldDir('alda', 'c.myworld1'), 'c~myworld1');
  // each world's house teams are its own: a list sent in one world puts them on that world's ladder only
  await call('POST', '/pg/house', { ver: 1, rows: [{ id: 'g01', name: 'A', lvl: 10, sum: [] }] }, T.Mira, 'c.otherworld9');
  assert.ok((await call('GET', '/pg', null, T.Mira, 'c.otherworld9')).j.houses.g01);
  assert.equal((await call('GET', '/pg', null, T.Alda)).j.houses.g01, undefined);
  // the worlds in use are listed for the hourly round
  const W = JSON.parse(GH.files.get('pg/worlds.json').text).rows;
  assert.deepEqual(Object.keys(W).sort(), ['c~otherworld9', 'c~testworld1', 's~alda~myworld1', 's~ren~myworld1']);
});

test('the hourly round settles every world\'s house teams, a few worlds each hour, every world in turn', async () => {
  const T = await setup(['Alda']);
  for (const w of ['c.worldaaa1', 'c.worldbbb2']) await call('POST', '/pg/house', { ver: 1, rows: [{ id: 'g01', name: 'A', lvl: 10, sum: [] }, { id: 'g02', name: 'B', lvl: 12, sum: [] }] }, T.Alda, w);
  const waits = [], at = Date.now() + PG_HOUR;
  await worker.scheduled({ scheduledTime: at }, env, { waitUntil: (p) => waits.push(p) });
  await Promise.all(waits);
  for (const d of ['c~worldaaa1', 'c~worldbbb2']) {
    const L = JSON.parse(GH.files.get(`pg/w/${d}/ladder.json`).text);
    assert.equal(L.hour, pgHour(at) - 1, d);
    assert.ok(L.rows['h~g01'].w + L.rows['h~g01'].l >= 1, `${d}: its house teams played`);
  }
  // many worlds: PG_CRON_LADDERS of them an hour, and every one within a turn
  const rows = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`c~w${i}`, { at: 0 }]));
  const seen = new Set(), H = 1000;
  for (let h = H; h < H + Math.ceil(30 / PG_CRON_LADDERS); h++) { const p = pgCronPick(rows, h, 1); assert.equal(p.length, PG_CRON_LADDERS); p.forEach((x) => seen.add(x)); }
  assert.equal(seen.size, 30);
  assert.equal(pgCronPick({ old: { at: 0 } }, 999999, 31 * 86400000).length, 0, 'a world not asked for in a month is left until it is opened again');
});

// (owner's ask) the board shows each team's four as faces: a player's four come from the party they put up
test('the faces of players\' fours on the board: what draws them, for players only, and no more', async () => {
  const T = await setup();
  const look = { hair: 3, hairCol: 0x332211 };
  const k = { chars: [{ id: 'p', name: 'Alda', race: 'elf', sex: 'f', look, equip: { main: 'sword', ring1: 'ring', body: 'robe' }, classes: { fighter: 12 }, inv: ['lots'], gold: 999, isPlayer: true }] };
  assert.equal((await call('POST', '/pg/enter', { name: 'Alda', lvl: 12, kit: k, sum: [{ n: 'Alda', c: 'Fighter', l: 12 }], game: 'v1' }, T.Alda)).status, 200);
  await enter(T, 'Ren', 10);
  const r = await call('GET', `/pg/faces?k=alda,ren,mira,h~momon,../alda&w=${WORLD}`, null, T.Mira);
  assert.equal(r.status, 200);
  assert.deepEqual(Object.keys(r.j.faces).sort(), ['alda', 'ren'], 'players with a party up; not a house team, nor a path');
  const f = r.j.faces.alda.f[0];
  assert.deepEqual(f, { id: 'p', name: 'Alda', race: 'elf', sex: 'f', look, equip: { main: 'sword', body: 'robe' }, classes: { fighter: 12 } });
  const row = (await call('GET', '/pg', null, T.Alda)).j.me;
  assert.equal(r.j.faces.alda.at, row.at, 'as of when it was put up');
  assert.equal((await call('GET', `/pg/faces?k=alda&w=${WORLD}`)).status, 401, 'only for those signed in');
});
