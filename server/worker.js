// The save program for OVERLORD — THE NEW WORLD: a Cloudflare Worker that keeps players' accounts and saves in the
// game's own GitHub repository, on its `saves` branch, so an account made on one device can be played on any other.
//
// The game's page can't hold a key to the repository (anyone could read it, and with it rewrite the game), so this
// program holds it instead (the GITHUB_TOKEN secret, a key that can change only this repository's files) and does only
// what accounts need: make one, sign in, and list, read, write, roll over and delete that account's saves. It never
// writes anywhere but the `saves` branch, which the website isn't built from, so saving never changes the game.
//
// On the branch:
//   accounts/<name>.json      the account: its name, a salted hash, and its save slots (what is in each, not the save)
//   data/<name>/<version>.txt each save, gzipped and base64'd by the game (about 20 KB for a fresh one)
// A slot points at a save file only once it is written, and a save file goes once no slot points at it.
//
// Passwords: the game sends a slow PBKDF2 hash of the password (never the password); this program keeps only a salted
// SHA-256 of that, so the public files give nothing back without guessing through the slow hash. Signing in returns a
// session token (an HMAC with SESSION_SECRET) the game keeps until you sign out.
const OWNER = 'Mikale4', REPO = 'overlord-new-world', BRANCH = 'saves';
const SLOTS = new Set(['auto', 'auto2', 'auto3', '1', '2', '3']);
const MAX_SAVE = 8 * 1024 * 1024; // characters of packed save
const TOKEN_DAYS = 400;
const README = `# Saves for OVERLORD — THE NEW WORLD

This branch is written by the game's save program (server/worker.js on the main branch), not by hand.

- accounts/<name>.json: an account and what is in each of its save slots
- data/<name>/<version>.txt: the saves themselves, gzipped and base64'd

Passwords are not kept here, only salted hashes of slow hashes of them.
`;

const enc = new TextEncoder(), dec = new TextDecoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (s) => { const bin = atob(String(s).replace(/\s/g, '')); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
const sha256 = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
async function hmac(secret, msg) {
  const k = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(msg)));
}
const same = (a, b) => { if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const rand = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));

// The same rules as the game's (js/game/account.js).
export const keyFor = (name) => String(name || '').trim().toLowerCase().replace(/\s+/g, '_');
function nameProblem(name) {
  const n = String(name || '').trim();
  if (n.length < 3) return 'A name needs at least 3 characters.';
  if (n.length > 20) return 'A name can be 20 characters at most.';
  if (!/^[A-Za-z0-9 _-]+$/.test(n)) return 'Use only letters, numbers, spaces, - and _ in a name.';
  if (!/[A-Za-z0-9]/.test(n)) return 'A name needs a letter or a number.';
  return null;
}

class Fail extends Error { constructor(status, message) { super(message); this.status = status; } }
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS', 'access-control-allow-headers': 'authorization, content-type', 'access-control-max-age': '86400' };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...CORS } });

// The repository, through GitHub's API.
function repo(env) {
  const base = `https://api.github.com/repos/${env.OWNER || OWNER}/${env.REPO || REPO}`;
  async function call(path, o = {}) {
    const headers = { authorization: `Bearer ${env.GITHUB_TOKEN}`, 'user-agent': 'overlord-saves', accept: o.accept || 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' };
    if (o.body) headers['content-type'] = 'application/json';
    if (o.etag) headers['if-none-match'] = o.etag;
    const r = await fetch(base + path, { method: o.method || 'GET', headers, body: o.body ? JSON.stringify(o.body) : undefined });
    if (r.status === 401) throw new Fail(502, 'The save storage\'s key to the repository is missing, wrong or expired.');
    if (r.status === 403 || r.status === 429) {
      const t = await r.text();
      if (/rate limit|abuse|secondary/i.test(t) || r.headers.get('x-ratelimit-remaining') === '0') throw new Fail(503, 'The save storage is busy. Try again in a minute.');
      throw new Fail(502, 'The save storage\'s key isn\'t allowed to change the repository.');
    }
    return r;
  }
  const bad = async (r) => new Fail(502, `The repository answered ${r.status}: ${(await r.text()).slice(0, 200)}`);
  async function post(path, body) { const r = await call(path, { method: 'POST', body }); if (!r.ok) throw await bad(r); return r.json(); }
  let branchMade = false;
  return {
    // The saves branch, made (with nothing on it but a README) the first time anything is saved.
    async ensureBranch() {
      if (branchMade) return;
      const r = await call(`/git/ref/heads/${BRANCH}`);
      if (r.ok) { branchMade = true; return; }
      if (r.status !== 404) throw await bad(r);
      const blob = await post('/git/blobs', { content: README, encoding: 'utf-8' });
      const tree = await post('/git/trees', { tree: [{ path: 'README.md', mode: '100644', type: 'blob', sha: blob.sha }] });
      const commit = await post('/git/commits', { message: 'Start the saves branch', tree: tree.sha, parents: [] });
      const ref = await call('/git/refs', { method: 'POST', body: { ref: `refs/heads/${BRANCH}`, sha: commit.sha } });
      if (!ref.ok && ref.status !== 422) throw await bad(ref); // 422: made a moment ago by another request
      branchMade = true;
    },
    // A JSON file on the branch: { json, sha, etag }, null if there is none, or { same: true } if it hasn't changed
    // since etag.
    async readJSON(path, etag) {
      const r = await call(`/contents/${path}?ref=${BRANCH}`, { etag });
      if (r.status === 304) return { same: true, etag };
      if (r.status === 404) return null;
      if (!r.ok) throw await bad(r);
      const f = await r.json();
      return { json: JSON.parse(dec.decode(unb64(f.content))), sha: f.sha, etag: r.headers.get('etag') };
    },
    async readText(path) {
      const r = await call(`/contents/${path}?ref=${BRANCH}`, { accept: 'application/vnd.github.raw' });
      if (r.status === 404) return null;
      if (!r.ok) throw await bad(r);
      return r.text();
    },
    // Write a file: its new sha, or 'conflict' when sha (null: a new file) no longer matches what is there.
    async write(path, text, sha, message) {
      const r = await call(`/contents/${path}`, { method: 'PUT', body: { message, content: b64(enc.encode(text)), branch: BRANCH, ...(sha ? { sha } : {}) } });
      if (r.status === 409 || r.status === 422) return 'conflict';
      if (!r.ok) throw await bad(r);
      return (await r.json()).content.sha;
    },
    async sha(path) {
      const r = await call(`/contents/${path}?ref=${BRANCH}`);
      if (r.status === 404) return null;
      if (!r.ok) throw await bad(r);
      return (await r.json()).sha;
    },
    async remove(path, sha, message) {
      sha ||= await this.sha(path);
      if (!sha) return;
      const r = await call(`/contents/${path}`, { method: 'DELETE', body: { message, sha, branch: BRANCH } });
      if (!r.ok && r.status !== 404 && r.status !== 409 && r.status !== 422) throw await bad(r);
    },
  };
}

const acctPath = (key) => `accounts/${key}.json`;
const dataPath = (key, ver) => `data/${key}/${ver}.txt`;
const VER = /^[a-z0-9]{6,40}$/;

// Change an account's file, trying again if another device changed it at the same moment. fn returns false to change
// nothing. Resolves { before, after } (the slots as they were and as they are).
async function change(gh, key, fn, message) {
  for (let tries = 0; tries < 6; tries++) {
    const f = await gh.readJSON(acctPath(key));
    if (!f) throw new Fail(401, 'That account is gone. Sign in again.');
    const before = JSON.parse(JSON.stringify(f.json.slots || {}));
    f.json.slots ||= {};
    if (fn(f.json) === false) return { before, after: f.json.slots };
    const r = await gh.write(acctPath(key), JSON.stringify(f.json, null, 1), f.sha, message);
    if (r !== 'conflict') return { before, after: f.json.slots };
    await new Promise((res) => setTimeout(res, 150 + Math.random() * 400 * (tries + 1)));
  }
  throw new Fail(503, 'Your account was busy. Try again in a moment.');
}
// Saves no slot points at any more are deleted.
async function collect(gh, key, before, after) {
  const kept = new Set(Object.values(after).map((s) => s?.ver).filter(Boolean));
  const gone = new Map();
  for (const s of Object.values(before)) if (s?.ver && !kept.has(s.ver)) gone.set(s.ver, s.dsha);
  for (const [ver, sha] of gone) await gh.remove(dataPath(key, ver), sha, `Clear an old save of ${key}`);
}

async function session(env, key) {
  const exp = Math.floor(Date.now() / 1000) + TOKEN_DAYS * 86400;
  return `${key}.${exp}.${await hmac(env.SESSION_SECRET || env.GITHUB_TOKEN, `${key}.${exp}`)}`;
}
async function signedIn(req, env) {
  const t = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const [key, exp, sig] = t.split('.');
  if (!key || !exp || !sig || !/^[a-z0-9_-]+$/.test(key) || +exp < Date.now() / 1000) throw new Fail(401, 'Please sign in again.');
  if (!same(sig, await hmac(env.SESSION_SECRET || env.GITHUB_TOKEN, `${key}.${exp}`))) throw new Fail(401, 'Please sign in again.');
  return key;
}
async function body(req, max = 1 << 20) {
  const t = await req.text();
  if (t.length > max) throw new Fail(413, 'That is too big to save.');
  try { return JSON.parse(t || '{}'); } catch { throw new Fail(400, 'That request could not be read.'); }
}
const PROOF = /^[0-9a-f]{64}$/;

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    try {
      const url = new URL(req.url), path = url.pathname.replace(/\/+$/, '') || '/', M = req.method;
      if (path === '/' && M === 'GET') return json({ ok: true, service: 'overlord-saves', ready: !!env.GITHUB_TOKEN });
      if (!env.GITHUB_TOKEN) throw new Fail(503, 'The save storage isn\'t set up yet: it has no key to the repository.');
      const gh = repo(env);

      if (path === '/signup' && M === 'POST') {
        const { name, proof } = await body(req);
        const bad = nameProblem(name);
        if (bad) throw new Fail(400, bad);
        if (!PROOF.test(proof || '')) throw new Fail(400, 'That password could not be read.');
        const key = keyFor(name), salt = rand(16);
        await gh.ensureBranch();
        const acct = { name: String(name).trim(), salt, hash: await sha256(`${salt}:${proof}`), created: Date.now(), slots: {} };
        // a new file can't be written over one that is there: the first to claim a name keeps it
        const r = await gh.write(acctPath(key), JSON.stringify(acct, null, 1), null, `New account: ${key}`);
        if (r === 'conflict') throw new Fail(409, `The name "${acct.name}" is taken. Pick another.`);
        return json({ key, name: acct.name, token: await session(env, key) });
      }
      if (path === '/signin' && M === 'POST') {
        const { name, proof } = await body(req);
        const key = keyFor(name);
        if (!/^[a-z0-9_-]{1,40}$/.test(key)) throw new Fail(404, 'There is no account with that name.');
        const f = await gh.readJSON(acctPath(key));
        if (!f) throw new Fail(404, 'There is no account with that name.');
        if (!PROOF.test(proof || '') || !same(await sha256(`${f.json.salt}:${proof}`), f.json.hash)) throw new Fail(401, 'Wrong password.');
        return json({ key, name: f.json.name, token: await session(env, key) });
      }

      const key = await signedIn(req, env);
      if (path === '/slots' && M === 'GET') {
        const f = await gh.readJSON(acctPath(key), url.searchParams.get('etag') || undefined);
        if (!f) throw new Fail(401, 'That account is gone. Sign in again.');
        if (f.same) return json({ same: true, etag: f.etag });
        const slots = Object.fromEntries(Object.entries(f.json.slots || {}).map(([k, s]) => [k, s.deleted ? { deleted: true, real: s.real } : { meta: s.meta, ver: s.ver, real: s.real }]));
        return json({ slots, etag: f.etag });
      }
      let m = path.match(/^\/data\/([a-z0-9]+)$/);
      if (m && M === 'GET') {
        if (!VER.test(m[1])) throw new Fail(400, 'No such save.');
        const t = await gh.readText(dataPath(key, m[1]));
        if (t == null) throw new Fail(404, 'That save is not there any more.');
        return new Response(t, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', ...CORS } });
      }
      m = path.match(/^\/slot\/([a-z0-9]+)$/);
      if (m && M === 'PUT') {
        const slot = m[1];
        if (!SLOTS.has(slot)) throw new Fail(400, 'No such slot.');
        const b = await body(req, MAX_SAVE + 8192);
        if (typeof b.data !== 'string' || !b.data || b.data.length > MAX_SAVE) throw new Fail(400, 'That save is empty or too big.');
        const meta = b.meta && typeof b.meta === 'object' ? b.meta : {};
        if (JSON.stringify(meta).length > 4096) throw new Fail(400, 'That save\'s summary is too long.');
        const ver = VER.test(meta.ver || '') ? meta.ver : Date.now().toString(36) + rand(3);
        await gh.ensureBranch();
        let dsha = await gh.write(dataPath(key, ver), b.data, null, `Save for ${key}, slot ${slot}`);
        if (dsha === 'conflict') dsha = await gh.sha(dataPath(key, ver)); // sent twice: it is there already
        const real = Number.isFinite(meta.real) ? meta.real : Date.now();
        const { before, after } = await change(gh, key, (a) => {
          if (a.slots[slot]?.ver === ver) return false;
          a.slots[slot] = { meta: { ...meta, ver }, ver, real, dsha };
        }, `Save for ${key}, slot ${slot}`);
        await collect(gh, key, before, after);
        return json({ ok: true, ver });
      }
      if (m && M === 'DELETE') {
        const slot = m[1];
        if (!SLOTS.has(slot)) throw new Fail(400, 'No such slot.');
        const b = await body(req);
        const { before, after } = await change(gh, key, (a) => {
          const s = a.slots[slot];
          if (!s || s.deleted) return false;
          a.slots[slot] = { deleted: true, real: Number.isFinite(b.real) ? b.real : Date.now() };
        }, `Delete ${key}'s slot ${slot}`);
        await collect(gh, key, before, after);
        return json({ ok: true });
      }
      // The autosaves roll over: the latest is kept as the earlier one, and that as the earliest (pointing at the same
      // save files, so nothing is copied).
      if (path === '/rotate' && M === 'POST') {
        const { before, after } = await change(gh, key, (a) => {
          const S = a.slots, live = (s) => s && !s.deleted && s.ver;
          if (!live(S.auto) && !live(S.auto2)) return false;
          if (live(S.auto2)) S.auto3 = { ...S.auto2 };
          if (live(S.auto)) S.auto2 = { ...S.auto };
        }, `Roll over ${key}'s autosaves`);
        await collect(gh, key, before, after);
        return json({ ok: true });
      }
      throw new Fail(404, 'Nothing here.');
    } catch (e) {
      if (e instanceof Fail) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: 'The save storage had a problem. Try again.' }, 500);
    }
  },
};
