// The save program (server/worker.js) and the game's accounts through it (js/game/account.js RelayBackend). GitHub's
// API is stood in for by FakeGitHub below: one repository, its branches and files, with the same answers GitHub gives
// (404 for a missing file or branch, 422 for a new file over an existing one, 409 for a stale sha, 304 for an etag
// that still matches).
import test from 'node:test';
import assert from 'node:assert/strict';

const worker = (await import('../server/worker.js')).default;
const A = await import('../js/game/account.js');
const { Cloud, acctPrefix, relayProof } = A;

const GH_TOKEN = 'ghp_test_key';
class FakeGitHub {
  constructor() { this.branches = new Map([['main', new Map([['index.html', { text: '<game>', sha: 'm1' }]])]]); this.n = 0; this.writes = []; this.failNext = 0; this.objects = new Map(); }
  sha() { return 's' + (++this.n); }
  async handle(url, init = {}) {
    const u = new URL(url), method = init.method || 'GET', h = init.headers || {};
    const res = (status, body, headers = {}) => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers });
    if (h.authorization !== 'Bearer ' + GH_TOKEN) return res(401, { message: 'Bad credentials' });
    const m = u.pathname.match(/^\/repos\/Mikale4\/overlord-new-world(\/.*)$/);
    if (!m) return res(404, { message: 'Not Found' });
    const p = m[1], body = init.body ? JSON.parse(init.body) : {};
    if (p === '/git/ref/heads/saves') return this.branches.has('saves') ? res(200, { object: { sha: 'c' } }) : res(404, { message: 'Not Found' });
    if (p === '/git/blobs' && method === 'POST') { const sha = this.sha(); this.objects.set(sha, body.content); return res(201, { sha }); }
    if (p === '/git/trees' && method === 'POST') { const sha = this.sha(); this.objects.set(sha, body.tree); return res(201, { sha }); }
    if (p === '/git/commits' && method === 'POST') { assert.deepEqual(body.parents, [], 'the saves branch starts with nothing of the game on it'); const sha = this.sha(); this.objects.set(sha, body.tree); return res(201, { sha }); }
    if (p === '/git/refs' && method === 'POST') {
      if (body.ref !== 'refs/heads/saves') return res(422, {});
      if (this.branches.has('saves')) return res(422, { message: 'Reference already exists' });
      const files = new Map();
      for (const e of this.objects.get(this.objects.get(body.sha))) files.set(e.path, { text: this.objects.get(e.sha), sha: e.sha });
      this.branches.set('saves', files);
      return res(201, {});
    }
    const c = p.match(/^\/contents\/(.+)$/);
    if (!c) return res(404, { message: 'Not Found' });
    const path = decodeURIComponent(c[1]);
    if (method === 'GET') {
      const br = this.branches.get(u.searchParams.get('ref') || 'main');
      const f = br?.get(path);
      if (!f) return res(404, { message: 'Not Found' });
      const etag = `"${f.sha}"`;
      if (h['if-none-match'] === etag) return new Response(null, { status: 304 });
      if (h.accept === 'application/vnd.github.raw') return res(200, f.text, { etag });
      return res(200, { sha: f.sha, encoding: 'base64', content: Buffer.from(f.text, 'utf8').toString('base64').replace(/(.{60})/g, '$1\n') }, { etag });
    }
    this.writes.push({ method, path, branch: body.branch });
    if (this.failNext > 0 && path.startsWith('accounts/')) { this.failNext--; return res(409, { message: 'conflict' }); }
    const br = this.branches.get(body.branch);
    if (!br) return res(404, { message: 'Branch not found' });
    const f = br.get(path);
    if (method === 'PUT') {
      if (f && !body.sha) return res(422, { message: 'Invalid request. "sha" wasn\'t supplied.' });
      if (f && body.sha !== f.sha) return res(409, { message: 'does not match' });
      if (!f && body.sha) return res(409, { message: 'does not match' });
      const sha = this.sha();
      br.set(path, { text: Buffer.from(body.content, 'base64').toString('utf8'), sha });
      return res(f ? 200 : 201, { content: { sha } });
    }
    if (method === 'DELETE') {
      if (!f) return res(404, {});
      if (body.sha !== f.sha) return res(409, {});
      br.delete(path);
      return res(200, {});
    }
    return res(405, {});
  }
  files(prefix = '') { return [...(this.branches.get('saves')?.keys() || [])].filter((k) => k.startsWith(prefix)).sort(); }
  read(path) { return this.branches.get('saves').get(path).text; }
}

let gh;
const realFetch = globalThis.fetch;
globalThis.fetch = (url, init) => (String(url).startsWith('https://api.github.com/') ? gh.handle(url, init) : realFetch(url, init));
const ENV = { GITHUB_TOKEN: GH_TOKEN, SESSION_SECRET: 'test-secret' };
const call = async (method, path, body, token, env = ENV) => {
  const r = await worker.fetch(new Request('https://saves.test' + path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined }), env);
  const t = await r.text();
  let j; try { j = JSON.parse(t); } catch { j = t; }
  return { status: r.status, body: j, cors: r.headers.get('access-control-allow-origin') };
};
// the game's side, talking to the program in-process
const relayFetch = (env = ENV) => (url, init) => worker.fetch(new Request(url, init), env);
function device(env) {
  const m = new Map();
  const local = { get: (k) => m.get(k) ?? null, json: (k) => { try { return JSON.parse(m.get(k) ?? 'null'); } catch { return null; } }, set: (k, v) => m.set(k, String(v)), del: (k) => m.delete(k) };
  const cloud = new Cloud(local);
  return { m, local, cloud, init: () => cloud.init(undefined, { relay: 'https://saves.test', fetch: relayFetch(env) }) };
}
const settle = async (c) => { for (let i = 0; i < 60; i++) { await new Promise((r) => setTimeout(r, 5)); await c.flush(); if (!c.queue.length && !c.busy) return; } };
function saveOn(d, slot, data, real = Date.now()) {
  const p = d.cloud.prefix();
  d.local.set(p + slot, data);
  d.local.set(p + slot + '_meta', JSON.stringify({ name: 'Hero', lvl: 3, race: 'Human', date: 'd', time: 't', day: 1, real, place: '', ver: A.newVer() }));
  d.cloud.saved(slot, { urgent: true });
}

test('before the key is set, the program says it isn\'t ready, and refuses accounts', async () => {
  gh = new FakeGitHub();
  const r = await call('GET', '/', null, null, {});
  assert.equal(r.status, 200);
  assert.equal(r.body.ready, false);
  assert.equal(r.cors, '*', 'any page may call it');
  assert.equal((await call('POST', '/signup', { name: 'Mira', proof: 'a'.repeat(64) }, null, {})).status, 503);
  // and the game, finding it not ready, has no accounts there
  const d = device({});
  await d.init();
  assert.ok(['out', 'off'].includes(d.cloud.status));
});

test('accounts: a name once, a password checked, and only hashes kept in the repository', async () => {
  gh = new FakeGitHub();
  const proof = await relayProof('mira', 'cat5');
  const r = await call('POST', '/signup', { name: 'Mira', proof });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.key, 'mira');
  assert.ok(gh.files().includes('README.md'), 'the saves branch was made');
  const acct = JSON.parse(gh.read('accounts/mira.json'));
  assert.equal(acct.name, 'Mira');
  assert.ok(acct.hash && acct.salt);
  assert.ok(!gh.read('accounts/mira.json').includes(proof), 'not even the slow hash is kept');
  assert.equal((await call('POST', '/signup', { name: ' MIRA ', proof })).status, 409, 'the name is taken whatever its case');
  assert.match((await call('POST', '/signup', { name: 'mira', proof })).body.error, /taken/);
  assert.equal((await call('POST', '/signin', { name: 'Mira', proof: await relayProof('mira', 'dog6') })).status, 401);
  assert.equal((await call('POST', '/signin', { name: 'Nobody', proof })).status, 404);
  const s = await call('POST', '/signin', { name: 'mira', proof });
  assert.equal(s.status, 200);
  assert.equal(s.body.name, 'Mira');
  assert.equal((await call('GET', '/slots', null, s.body.token)).status, 200);
  assert.equal((await call('GET', '/slots', null, s.body.token.replace(/.$/, (c) => (c === '0' ? '1' : '0')))).status, 401, 'a forged token is refused');
  assert.equal((await call('GET', '/slots')).status, 401, 'no token, no saves');
  assert.equal((await call('POST', '/signup', { name: 'a/b', proof })).status, 400);
  // nothing was written anywhere but the saves branch
  assert.ok(gh.writes.every((w) => w.branch === 'saves'));
  assert.equal(gh.branches.get('main').size, 1, 'the game itself is untouched');
});

test('saves: written, listed, read back, rolled over and deleted; old save files are cleared', async () => {
  gh = new FakeGitHub();
  const { body: { token } } = await call('POST', '/signup', { name: 'Mira', proof: await relayProof('mira', 'cat5') });
  const put = (slot, data, ver, real) => call('PUT', '/slot/' + slot, { data, meta: { name: 'Ren', lvl: 2, real, ver } }, token);
  assert.equal((await put('auto', 'ONW1.first', 'v0000001', 1000)).status, 200);
  let L = await call('GET', '/slots', null, token);
  assert.equal(L.body.slots.auto.ver, 'v0000001');
  assert.equal(L.body.slots.auto.meta.name, 'Ren');
  assert.equal((await call('GET', '/data/v0000001', null, token)).body, 'ONW1.first');
  // an unchanged account costs nothing to ask about again
  assert.equal((await call('GET', '/slots?etag=' + encodeURIComponent(L.body.etag), null, token)).body.same, true);
  // roll over and save again: the first save is now the earlier autosave
  assert.equal((await call('POST', '/rotate', {}, token)).status, 200);
  await put('auto', 'ONW1.second', 'v0000002', 2000);
  L = await call('GET', '/slots', null, token);
  assert.equal(L.body.slots.auto2.ver, 'v0000001');
  assert.equal(L.body.slots.auto.ver, 'v0000002');
  await call('POST', '/rotate', {}, token); await put('auto', 'ONW1.third', 'v0000003', 3000);
  await call('POST', '/rotate', {}, token); await put('auto', 'ONW1.fourth', 'v0000004', 4000);
  assert.deepEqual(gh.files('data/'), ['data/mira/v0000002.txt', 'data/mira/v0000003.txt', 'data/mira/v0000004.txt'], 'the first save fell off the end and was cleared');
  // a slot of your own, then deleted
  await put('1', 'ONW1.slot1', 'v0000010', 5000);
  assert.equal((await call('DELETE', '/slot/1', { real: 6000 }, token)).status, 200);
  L = await call('GET', '/slots', null, token);
  assert.equal(L.body.slots['1'].deleted, true);
  assert.ok(!gh.files('data/').includes('data/mira/v0000010.txt'));
  // another account can't read these
  const { body: { token: t2 } } = await call('POST', '/signup', { name: 'Nox', proof: await relayProof('nox', 'pass1') });
  assert.equal((await call('GET', '/data/v0000004', null, t2)).status, 404);
  assert.deepEqual((await call('GET', '/slots', null, t2)).body.slots, {});
  assert.equal((await call('PUT', '/slot/9', { data: 'x', meta: {} }, token)).status, 400, 'only the game\'s six slots');
  assert.ok(gh.writes.every((w) => w.branch === 'saves'));
});

test('two devices saving at the same moment: the account file is re-read and both saves land', async () => {
  gh = new FakeGitHub();
  const { body: { token } } = await call('POST', '/signup', { name: 'Mira', proof: await relayProof('mira', 'cat5') });
  gh.failNext = 2; // the account file changes under the first two tries
  const r = await call('PUT', '/slot/2', { data: 'ONW1.x', meta: { real: 1, ver: 'v0000020' } }, token);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(JSON.parse(gh.read('accounts/mira.json')).slots['2'].ver, 'v0000020');
});

test('the game: an account made on the PC is played on the phone, through the repository', async () => {
  gh = new FakeGitHub();
  const pc = device(ENV), phone = device(ENV);
  await pc.init(); await phone.init();
  assert.equal(pc.cloud.backend.kind, 'relay');
  assert.equal(pc.cloud.status, 'out');
  await pc.cloud.create('Mira', 'cat5');
  await settle(pc.cloud);
  saveOn(pc, '1', JSON.stringify({ coin: 4321 }));
  await settle(pc.cloud);
  assert.equal(pc.cloud.status, 'synced');
  assert.ok(gh.files('data/mira/').length === 1, 'the save is in the repository');
  await assert.rejects(phone.cloud.create('mira', 'zzzz'), /taken/);
  await assert.rejects(phone.cloud.signIn('Mira', 'nope'), /Wrong password/);
  await phone.cloud.signIn('Mira', 'cat5');
  await settle(phone.cloud);
  for (let i = 0; i < 50 && !phone.local.get(acctPrefix('mira', 'relay') + '1'); i++) await new Promise((r) => setTimeout(r, 10));
  assert.equal(phone.local.get(acctPrefix('mira', 'relay') + '1'), JSON.stringify({ coin: 4321 }), 'brought down to the phone');
  const f = await phone.cloud.fetch('1');
  assert.deepEqual(JSON.parse(f.data), { coin: 4321 });
  // the phone remembers the account on its next visit
  const again = new Cloud(phone.local);
  await again.init(undefined, { relay: 'https://saves.test', fetch: relayFetch(ENV) });
  assert.equal(again.account?.name, 'Mira');
  again.signOut();
  // the autosave is held back a few minutes between uploads (each is a commit), unless the page is closing
  const c = pc.cloud;
  saveOn(pc, 'auto', '{"a":1}', Date.now()); await settle(c);
  const before = gh.files('data/mira/').length;
  const p = c.prefix();
  pc.local.set(p + 'auto', '{"a":2}'); pc.local.set(p + 'auto_meta', JSON.stringify({ real: Date.now(), ver: A.newVer() }));
  c.saved('auto');
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(c.status, 'waiting');
  assert.equal(gh.files('data/mira/').length, before, 'not uploaded yet');
  saveOn(pc, '2', '{"b":1}'); await new Promise((r) => setTimeout(r, 100));
  assert.ok(gh.files('data/mira/').length > before, 'a save to another slot goes ahead of the waiting autosave');
  c.saved('auto', { urgent: true });
  await settle(c);
  assert.equal(JSON.parse(gh.read('accounts/mira.json')).slots.auto.ver, JSON.parse(pc.local.get(p + 'auto_meta')).ver, 'closing the page sends it at once');
  // a token the program no longer accepts (its secret changed): signed out, saves kept on the device
  const other = { ...ENV, SESSION_SECRET: 'changed' };
  const d2 = device(other);
  d2.local.set('overlord_nw_account', pc.local.get('overlord_nw_account'));
  await d2.init();
  assert.equal(d2.cloud.account, null);
  assert.match(d2.cloud.problem, /sign in again/);
  pc.cloud.signOut(); phone.cloud.signOut(); d2.cloud.signOut();
});
