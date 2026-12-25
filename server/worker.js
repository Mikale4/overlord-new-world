// The save program for OVERLORD — THE NEW WORLD: a Cloudflare Worker that keeps players' accounts and saves in the
// game's own GitHub repository, on its `saves` branch, so an account made on one device can be played on any other.
//
// The game's page can't hold a key to the repository (anyone could read it, and with it rewrite the game), so this
// program holds it instead (the GITHUB_TOKEN secret, a key that can change only this repository's files) and does only
// what accounts need: make one, sign in, and list, read, write, roll over and delete that account's saves (and the
// Proving Ground, below: each world's Ranked Ladder and the trading post, kept under pg/ on the same branch). It never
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
- pg/: the Proving Ground (each world's Ranked Ladder under pg/w/, the parties entered on it, the trading post)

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

// ------------------------------------------------------------------------------------------------ the Proving Ground
// (docs/ONLINE.md, step 4) Every world has a Ranked Ladder of its own: each account can enter one party on the ladder
// of the world it plays, fight the parties entered there, and buy and sell things at a trading post. On the branch:
//   pg/w/<world>/ladder.json        that world's ladder: { rows: { <name>: row } } (row: PG_ROW below)
//   pg/w/<world>/party/<name>.json  the party each account entered on it, as its game sent it
//   pg/trade.json                   the trading post: { rows: { <id>: listing }, owed: { <name>: [what waits for them] } }
// Each change is one write of one file, tried again if someone else wrote it first, so a listing can be bought once
// and a bout settled once.
//
// What this program decides: who you fight (someone near your rating and level), the fight's seed, how many bouts a
// day (PG_BOUTS), the ratings, and who gets what at the trading post. What it can't: it does not fight the bouts
// itself (a fight takes far more computing than a Worker's free plan gives a request), so the result is the one the
// challenger's game reports; and a party, or a thing put up for sale, comes from a save kept in the player's own
// browser. Someone who changes the game's code or their save can lie about both. Every result says which game
// reported it.
export const PG_BOUTS = 15;              // bouts a day for each account on each world's ladder (the game's day: pgRowDay)
export const PG_TTL = 15 * 60 * 1000;    // a bout not reported in this long was walked away from: a loss
export const PG_START = 1000, PG_K = 32;  // a new entry's rating; how far one bout moves it
const PG_MAX_ROWS = 2000, PG_MAX_KIT = 300000, PG_HIST = 12;
// The house's teams (the game's own: teams it makes up, and teams of the story's people, js/game/pghouse.js): rows
// keyed 'h~<id>', with no party file. Any game that knows a newer list of them than the ladder has sends it
// (/pg/house); each game builds a house team itself from its id. They are matched like anyone, and (owner's request)
// they play the ladder on their own: each challenges someone of its tier one to three times an hour, as keen as it is
// (pgAppetite: the same for a team always). (owner's rule) Every one of those challenges is really fought, with the
// game's own battle engine, and none is ever settled by rating, level or dice. This program cannot fight a battle (a
// free Worker has 10 ms of computing for a request, and a bout takes seconds), so the games that are being played do:
// each asks for a few challenges at a time (/pg/chores), fights them unseen on a thread of its own (js/game/pground.js
// work) and reports who won (/pg/chores/result). Challenges nobody was playing to fight are owed (R.owe, up to
// PG_OWE_H hours' worth for each team: pgRounds), and are fought when somebody is; until then the ladder stands still.
// A player's defence is challenged by the house's teams at most PG_DEF_H times an hour, and never by an owed challenge.
export const PG_WORLD_GAP = 6 * 3600000; // a house team beaten in the world counts once in this long, per account (/pg/world)
export const PG_HOUR = 3600000, PG_OWE_H = 3, PG_CHORES = 8, PG_DEF_H = 3;
export const pgHour = (t = Date.now()) => Math.floor(t / PG_HOUR);
export const pgAppetite = (k) => { let h = 7; for (const ch of String(k)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return 1 + (h % 3); };
// How many challenges house team R has made in hour h.
const madeIn = (R, h) => (R.hh === h ? R.hc || 0 : 0);
// (owner's request) The ladder is in tiers by rating, named for the adventurers' plates. Everyone starts at the
// starting rating, in Copper, and earns the tiers above by winning: a team is in the tier of its rating, whatever its
// level, and is matched only with teams of its tier (anyone, if no one else is in it). The lines are this game's own.
export const PG_TIERS = [
  { id: 'copper', name: 'Copper', lo: 0 }, { id: 'iron', name: 'Iron', lo: 1100 }, { id: 'silver', name: 'Silver', lo: 1200 },
  { id: 'gold', name: 'Gold', lo: 1300 }, { id: 'platinum', name: 'Platinum', lo: 1400 }, { id: 'mithril', name: 'Mithril', lo: 1500 },
  { id: 'orichalcum', name: 'Orichalcum', lo: 1600 }, { id: 'adamantite', name: 'Adamantite', lo: 1700 },
];
export const pgTier = (r) => { let t = 0; for (let i = 1; i < PG_TIERS.length; i++) if ((+r || 0) >= PG_TIERS[i].lo) t = i; return t; };
const PG_MAX_HOUSE = 150, HOUSE_ID = /^[a-z0-9_]{1,40}$/;
export const isHouse = (k) => typeof k === 'string' && k.startsWith('h~');
// (this game's own; owner's rule) A house team comes back stronger every time it loses a bout, to anyone
// (js/game/pghouse.js growth): its row keeps how often (g) and the level its list gave it (l0); every second defeat is
// a level (the game builds the rest: gear, drills). houseLvl is its level now (pghouse.js growLevels reckons the same).
export const houseLvl = (l0, g) => Math.min(100, l0 + ((Math.max(0, g | 0) + 1) >> 1));
function houseBeaten(R) { if (!R?.house) return; R.g = (R.g || 0) + 1; R.lvl = houseLvl(R.l0 ?? R.lvl, R.g); }
const PG_OWED_MAX = 60;
const TRADE = 'pg/trade.json';
// (owner's rule) Every world has a Ranked Ladder of its own, from its first day: the players of that world and that
// world's own house teams, and no one from any other world. The game names its world in every ladder request (?w=):
// 'c.<id>' for a co-op world (every member of it shares that ladder), 's.<id>' for a single-player world (kept under the
// account, so no other account ever reaches it). On the branch, each world's under pg/w/<world>/: ladder.json and
// party/<name>.json. (The one ladder all worlds shared before, pg/ladder.json and pg/party/, is no longer used; its
// standings stay in the branch's history.)
export const PG_NO_WORLD = 'Every world has its own Ranked Ladder now. Reload the page to get the latest version of the game.';
export function pgWorldDir(key, w) {
  const m = /^([cs])\.([a-z0-9]{6,48})$/.exec(String(w || ''));
  if (!m || !/^[a-z0-9_-]{1,40}$/.test(String(key || ''))) throw new Fail(409, PG_NO_WORLD);
  return m[1] === 'c' ? `c~${m[2]}` : `s~${key}~${m[2]}`;
}
const ladderPath = (dir) => `pg/w/${dir}/ladder.json`, partyIn = (dir) => (key) => `pg/w/${dir}/party/${key}.json`;
const isLadder = (path) => /^pg\/w\/[^/]+\/ladder\.json$/.test(path);
// (owner's request) Seasons: the ladder starts again when PG_SEASON goes up. The first time the save program touches a
// ladder of an older season (any change, the hourly cron, or GET /pg), it sets everyone back to the starting rating
// (so everyone is in Copper), clears every record and history, and calls off bouts left open and house challenges
// handed out. Defences stay up, the day's bout count stands, and house teams keep their growth (the owner's rule:
// growth is strength, not standing). Season 2: the first restart, after defences of five were faced as four, "so
// everyone's on even ground". Season 3 (from 2) starts only the house's teams again: until then most of their bouts
// had been settled by dice on their ratings and levels, not fought, so their ratings and records meant nothing. The
// players' stand. A ladder made new starts in the season it is made in.
export const PG_SEASON = 3;
export function pgSeason(L, now = Date.now()) {
  const was = L.season || 1;
  if (was >= PG_SEASON) return false;
  for (const R of Object.values(L.rows || {})) if (was < 2 || R.house) { R.r = PG_START; R.w = 0; R.l = 0; R.hist = []; R.open = null; delete R.last; delete R.owe; }
  L.chores = {};
  L.season = PG_SEASON;
  if (was < 2) L.seasonAt = now; else L.houseAt = now;
  return true;
}
export const pgDay = (t = Date.now()) => Math.floor(t / 86400000);
// How likely a side rated a is to beat one rated b, and how far a bout moves a's rating.
export const pgExpect = (a, b) => 1 / (1 + 10 ** ((b - a) / 400));
export const pgDelta = (a, b, won) => Math.round(PG_K * ((won ? 1 : 0) - pgExpect(a, b)));
// Who you are matched with: someone of your tier (PG_TIERS; anyone, if no one else is in it), the six nearest you by
// rating and level (fifteen points of rating to a level), not the one you fought last if anyone else is there; one of
// those at random.
// skip: house teams (by id) not to be matched with you (everyone in them is in your service in your world).
export function pgPick(rows, me, rnd = Math.random, skip = []) {
  const R = rows[me];
  if (!R) return null;
  const no = new Set((Array.isArray(skip) ? skip : []).slice(0, 60).map((id) => 'h~' + id));
  const live = Object.entries(rows).filter(([k, r]) => k !== me && !r.out && r.lvl && !no.has(k)), t = pgTier(R.r);
  const mine = live.filter(([, r]) => pgTier(r.r) === t);
  const near = (mine.length ? mine : live).map(([k, r]) => [k, Math.abs(r.r - R.r) + 15 * Math.abs(r.lvl - R.lvl)]).sort((a, b) => a[1] - b[1]).slice(0, 6).map(([k]) => k);
  const pool = near.length > 1 ? near.filter((k) => k !== R.last) : near;
  return pool.length ? pool[Math.floor(rnd() * pool.length)] : null;
}
// (owner's rule) The ladder is four against four (js/game/pground.js PG_TEAM): a defence of four. One put up before
// that rule (a whole party, up to eight) is faced as its strongest four, in its order (pgFour): its party file as it is
// read (pgFourParty), and its row's list and level (pgFourRows, as the hour is settled and as bouts are found).
export const PG_TEAM = 4;
const charLvl = (c) => Object.values(c?.classes || {}).reduce((t, v) => t + (+v || 0), 0);
export function pgFour(list, lvlOf) {
  if (!Array.isArray(list) || list.length <= PG_TEAM) return list;
  const keep = new Set(list.map((x, i) => [i, +lvlOf(x) || 0]).sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, PG_TEAM).map(([i]) => i));
  return list.filter((_, i) => keep.has(i));
}
export function pgFourParty(P) { if (Array.isArray(P?.kit?.chars) && P.kit.chars.length > PG_TEAM) P.kit.chars = pgFour(P.kit.chars, charLvl); return P; }
export function pgFourRows(L) {
  let n = 0;
  for (const R of Object.values(L.rows || {})) {
    if (R.house || !Array.isArray(R.sum) || R.sum.length <= PG_TEAM) continue;
    R.sum = pgFour(R.sum, (s) => s.l);
    R.lvl = Math.max(1, Math.round(R.sum.reduce((t, s) => t + (+s.l || 0), 0) / R.sum.length));
    n++;
  }
  return n;
}
// A character's face for the ladder's board: what js/game/entities.js modelForChar draws them from, and no more.
const PLAYER_KEY = /^[a-z0-9_-]{3,20}$/, PG_FACES = 12, FACE_EQ = ['main', 'off', 'body', 'head', 'cloak'];
const short = (v, n = 60) => (typeof v === 'string' ? v.slice(0, n) : undefined);
export function pgFace(c) {
  c = c && typeof c === 'object' ? c : {};
  const equip = {}, classes = {};
  for (const s of FACE_EQ) if (typeof c.equip?.[s] === 'string') equip[s] = c.equip[s].slice(0, 80);
  for (const [k, v] of Object.entries(c.classes && typeof c.classes === 'object' ? c.classes : {}).slice(0, 30)) if (Number.isFinite(+v)) classes[k.slice(0, 40)] = +v;
  let look = c.look && typeof c.look === 'object' && !Array.isArray(c.look) ? c.look : {};
  if (JSON.stringify(look).length > 4000) look = {};
  const f = { id: short(c.id) || '', name: short(c.name, 40) || '', race: short(c.race, 40), sex: short(c.sex, 10), look, equip, classes };
  for (const k of ['preset', 'form', 'monster']) if (short(c[k])) f[k] = short(c[k]);
  return f;
}
// A row as others see it.
const pgPublic = (k, r) => ({ key: k, name: r.name, lvl: r.lvl, r: r.r, w: r.w, l: r.l, at: r.at, sum: (r.house ? r.sum : pgFour(r.sum, (s) => s.l)) || [], ...(r.house ? { house: 1, g: r.g || 0, ph: pgAppetite(k) } : {}) });
// A side of a bout as the game gets it: an account's party as entered, or a house team (built by the game from its id).
// g: how often it had been beaten when the bout was made, where that is not what it is now.
const houseSide = (k, r, g = r.g) => ({ house: k.slice(2), name: r.name, lvl: r.lvl, sum: r.sum || [], g: g || 0 });
// Chores (house teams' challenges) given out and never reported are dropped, with no change to anyone.
function choresClean(L, now) { for (const [id, c] of Object.entries(L.chores || {})) if (now - c.at >= PG_TTL) delete L.chores[id]; }
// A house team's challenge settled (a is the house team that challenged, b who it challenged): ratings, records and
// what each one's history keeps of it (note). Whichever lost comes back stronger, if it is one of the house's (a
// player's defence is the player's own people).
function pgSettle(L, a, b, won, note) {
  const A = L.rows[a], B = L.rows[b];
  const d = pgDelta(A.r, B.r, won), dB = pgDelta(B.r, A.r, !won);
  A.r += d; if (won) { A.w++; B.l++; } else { A.l++; B.w++; }
  B.r += dB; A.last = b;
  A.hist = [{ ...note, vs: b, vsName: B.name, won, d, att: true }, ...(A.hist || [])].slice(0, PG_HIST);
  B.hist = [{ ...note, vs: a, vsName: A.name, won: !won, d: dB, att: false }, ...(B.hist || [])].slice(0, PG_HIST);
  houseBeaten(won ? B : A);
  return { d, dB };
}
// The hours that have ended since the ladder last looked: the challenges each house team did not get to make in them are
// owed to it (R.owe), up to PG_OWE_H hours' worth. Nothing is decided here: an owed challenge is fought like any other,
// by the next game to ask for the work. Returns how many are owed on the whole ladder.
export function pgRounds(L, now = Date.now()) {
  const H = pgHour(now);
  if (L.hour == null) L.hour = H - 2;
  pgFourRows(L);
  let n = 0;
  for (const [k, R] of Object.entries(L.rows)) {
    if (!R.house || R.out || !R.lvl) continue;
    const want = pgAppetite(k);
    for (let h = Math.max(L.hour + 1, H - PG_OWE_H); h < H; h++) R.owe = (R.owe || 0) + Math.max(0, want - madeIn(R, h));
    if (R.owe) { R.owe = Math.min(R.owe, want * PG_OWE_H); n += R.owe; }
  }
  L.hour = Math.max(L.hour, H - 1);
  return n;
}
// How many challenges are waiting to be fought on a ladder, without changing it; and how many of them are owed, from
// hours nobody was playing to fight them in.
const pgAhead = (L, now) => { const M = { hour: L.hour, rows: Object.fromEntries(Object.entries(L.rows || {}).filter(([, r]) => r.house).map(([k, r]) => [k, { ...r }])) }; return [pgRounds(M, now), M]; };
export const pgOwed = (L, now = Date.now()) => pgAhead(L, now)[0];
export function pgDue(L, now = Date.now()) {
  const [owed, M] = pgAhead(L, now), H = pgHour(now);
  return owed + Object.entries(M.rows).reduce((n, [k, r]) => n + (r.out || !r.lvl ? 0 : Math.max(0, pgAppetite(k) - madeIn(r, H))), 0);
}
// Up to n challenges for the asking game (by) to fight, one house team each: of those with challenges owed or left this
// hour and none being fought, the ones with the most waiting first (a tie at random), each against whoever the ladder
// matches it with in its tier. owed: only teams with challenges owed (the game fights these out at once; the others run
// on a clock, to be watched: pgLive. So no team is in two of those at once, and the matches handed out together walk out
// one after another, PG_STEP apart).
// world: how the story stands in the asking game: skip, the house teams that are not there (disbanded, all of them in a
// player's service, or not made yet), left out; w, those of the story's people who are not in their teams, kept with a
// match of two house teams so that every game that shows it sends out the same people.
export const PG_STEP = 7000;
export function pgHand(L, by, n, now = Date.now(), rnd = Math.random, owed = false, world = {}) {
  const H = pgHour(now), out = [], no = new Set((world.skip || []).map((id) => 'h~' + id));
  L.chores ||= {};
  const busy = new Set(Object.values(L.chores).map((c) => c.a)), on = new Set(owed ? [] : Object.values(L.chores).filter((c) => !c.quick).flatMap((c) => [c.a, c.b]));
  const due = Object.entries(L.rows).filter(([k, r]) => r.house && !r.out && r.lvl && !busy.has(k) && !no.has(k) && (!owed || r.owe > 0))
    .map(([k, r]) => [k, (r.owe || 0) + Math.max(0, pgAppetite(k) - madeIn(r, H)), rnd()]).filter(([, w]) => w > 0).sort((x, y) => y[1] - x[1] || x[2] - y[2]);
  for (const [a] of due) {
    if (out.length >= n) break;
    if (on.has(a)) continue;
    // a player's defence: not by an owed challenge, nor more than PG_DEF_H times in an hour
    const full = (r) => !r.house && (L.rows[a].owe > 0 || (r.dh === H && r.dc >= PG_DEF_H));
    const b = pgPick(Object.fromEntries(Object.entries(L.rows).filter(([k, r]) => k === a || !(on.has(k) || no.has(k) || full(r)))), a, rnd);
    if (!b) continue;
    const B = L.rows[b];
    if (!B.house) { if (B.dh !== H) { B.dh = H; B.dc = 0; } B.dc++; }
    const c = { id: now.toString(36) + rand(4), a, b, seed: (crypto.getRandomValues(new Uint32Array(1))[0] >>> 1) || 1, at: now + (owed ? 0 : out.length * PG_STEP), by };
    // both as they stand now, so that every game that looks at this match later sees the same two teams (pgLive)
    c.ag = L.rows[a].g || 0; if (B.house) c.bg = B.g || 0; else c.bt = B.at || 0;
    if (owed) c.quick = 1;
    if (B.house && world.w?.length) c.w = world.w;
    L.chores[c.id] = c;
    if (!owed) on.add(a).add(b);
    out.push(c);
  }
  return out;
}
// (owner's request) The matches being fought on a ladder now, for anyone of its world to watch (js/game/pglive.js): both
// teams as the board shows them, and when it started (at). mine: the asking player's game is the one that fights it and
// will report it. Not the owed ones fought out at once, nor one whose game went away (PG_TTL).
export function pgLive(L, key, now = Date.now()) {
  const out = [];
  for (const c of Object.values(L.chores || {})) {
    const A = L.rows[c.a], B = L.rows[c.b];
    if (c.quick || c.ag === undefined || !A || !B || now - c.at >= PG_TTL) continue;
    out.push({ id: c.id, at: c.at, ...(c.by === key ? { mine: 1 } : {}), ...(c.w ? { w: c.w } : {}), a: { ...pgPublic(c.a, A), g: c.ag }, b: { ...pgPublic(c.b, B), ...(B.house ? { g: c.bg || 0 } : {}) } });
  }
  return out.sort((x, y) => y.at - x.at);
}
// A challenge as the game that fought it reports it: x = { id, won (whether the house team won), rounds, decision }, or
// { id, void: true } (no one was left in the house team: everyone in it is in the defender's service).
function pgReport(L, key, x, game, now) {
  const c = L.chores?.[x?.id];
  if (!c || c.by !== key) return null;
  delete L.chores[x.id];
  const A = L.rows[c.a], B = L.rows[c.b];
  if (!A || !B) return { id: x.id, gone: true };
  // one of its challenges: an owed one first, else one of that hour's
  const h = pgHour(c.at);
  if (A.owe > 0) A.owe--; else if (A.hh === h) A.hc = (A.hc || 0) + 1; else if ((A.hh ?? -1) < h) { A.hh = h; A.hc = 1; }
  if (x.void) return { id: x.id, ok: true, void: true };
  return { id: x.id, ok: true, ...pgSettle(L, c.a, c.b, x.won, { t: now, rounds: Math.max(0, Math.min(999, Math.floor(+x.rounds) || 0)), decision: !!x.decision, game }) };
}
// Change one of the Proving Ground's files, trying again if it was written at the same moment. fn(doc) changes doc and
// returns the answer, or returns new Keep(answer) to write nothing. init(): the file when there is none yet.
class Keep { constructor(v) { this.v = v; } }
async function pgChange(gh, path, init, fn, message) {
  await gh.ensureBranch();
  for (let tries = 0; tries < 7; tries++) {
    const f = await gh.readJSON(path);
    const doc = f ? f.json : init();
    const fresh = isLadder(path) && pgSeason(doc); // a ladder of an older season starts again first (pgSeason)
    const out = fn(doc);
    if (out instanceof Keep && !fresh) return out.v;
    const r = await gh.write(path, JSON.stringify(doc), f ? f.sha : null, fresh ? `${message} (and the ladder starts again: season ${PG_SEASON})` : message);
    if (r !== 'conflict') return out instanceof Keep ? out.v : out;
    await new Promise((res) => setTimeout(res, 120 + Math.random() * 350 * (tries + 1)));
  }
  throw new Fail(503, 'The Proving Ground was busy. Try again in a moment.');
}
// a world's ladder made new: in this season, and its house teams' hours counted from now (none before it was made)
const ladderInit = () => ({ rows: {}, season: PG_SEASON, hour: pgHour(Date.now()) - 1 });
const tradeInit = () => ({ rows: {}, owed: {} });
// A bout open too long is a loss for whoever walked away from it (not a change to the other side).
function pgStale(rows, key, now) {
  const R = rows[key], o = R?.open;
  if (!o || now - o.at < PG_TTL) return null;
  const d = pgDelta(R.r, o.oppR ?? R.r, false);
  R.r += d; R.l++; R.open = null;
  R.hist = [{ t: now, vs: o.opp, vsName: o.oppName, won: false, d, att: true, walked: true }, ...(R.hist || [])].slice(0, PG_HIST);
  return d;
}
// The day's count starts again with a new day of the game (gd: the day in the world the asking game is playing, ?d=). A world
// gone back to an earlier day (an older save, a world begun again) has its count back with the next real day, and is
// counted by its own days from there. A game that doesn't say its day (an older version): by real days, in UTC.
export function pgRowDay(R, now, gd = null) {
  const d = pgDay(now);
  if (gd == null ? R.day === d : R.gd !== undefined && gd <= R.gd && (gd === R.gd || R.day === d)) return;
  R.day = d; R.n = 0;
  if (gd != null) R.gd = gd;
}
function str(v, max, what) { if (typeof v !== 'string' || !v.trim() || v.length > max) throw new Fail(400, `${what} is missing or too long.`); return v.trim(); }
function owe(T, key, entry) {
  const list = (T.owed[key] ||= []);
  list.push({ oid: Date.now().toString(36) + rand(4), t: Date.now(), ...entry });
  if (list.length > PG_OWED_MAX) throw new Fail(409, 'Too much is waiting for that player at the trading post. Try again later.');
}

export async function provingGround(gh, key, path, M, req, url) {
  const now = Date.now();
  // the ladder of the world the game is playing (pgWorldDir), for everything but the old trading post
  const trade = path === '/pg/trade' || path.startsWith('/pg/trade/');
  const dir = trade ? null : pgWorldDir(key, url.searchParams.get('w'));
  const LADDER = dir && ladderPath(dir), partyPath = dir && partyIn(dir);
  const gday = /^\d{1,6}$/.test(url.searchParams.get('d') || '') ? +url.searchParams.get('d') : null; // the day it is in that world
  // the ladder, your place on it, your bout, your record
  if (path === '/pg' && M === 'GET') {
    let f = await gh.readJSON(LADDER);
    // a ladder of an older season starts again (pgSeason, in pgChange)
    if (f && (f.json.season || 1) < PG_SEASON) f = { json: await pgChange(gh, LADDER, ladderInit, (L) => { pgRounds(L, now); return L; }, 'Proving Ground: a new season') };
    let rows = f?.json.rows || {};
    if (rows[key]?.open && now - rows[key].open.at >= PG_TTL) rows = await pgChange(gh, LADDER, ladderInit, (L) => (pgStale(L.rows, key, now) == null ? new Keep(L.rows) : L.rows), `Proving Ground: ${key} walked away from a bout`);
    const all = Object.entries(rows).filter(([, r]) => !r.out).sort((a, b) => b[1].r - a[1].r);
    const R = rows[key] || null, t = R ? pgTier(R.r) : 0, mine = all.filter(([, r]) => pgTier(r.r) === t);
    const rank = R && !R.out ? mine.findIndex(([k]) => k === key) + 1 : 0;
    if (R) pgRowDay(R, now, gday);
    // every tier's top thirty; top, rank and count are your own tier's
    const tiers = PG_TIERS.map((T, i) => { const list = all.filter(([, r]) => pgTier(r.r) === i); return { id: T.id, name: T.name, lo: T.lo, hi: PG_TIERS[i + 1] ? PG_TIERS[i + 1].lo - 1 : null, count: list.length, top: list.slice(0, 30).map(([k, r]) => pgPublic(k, r)) }; });
    // the house teams' challenges: how many are waiting to be fought, now (pgRounds counts the hours gone by)
    const round = { every: PG_HOUR, due: f ? pgDue(f.json, now) : 0, owed: f ? pgOwed(f.json, now) : 0 };
    // every house team's standing, for the teams met in the world (game/wteams.js): rating, record, growth and tier
    const houses = Object.fromEntries(all.filter(([k, r]) => r.house).map(([k, r]) => [k.slice(2), { r: r.r, w: r.w, l: r.l, g: r.g || 0, lvl: r.lvl, tier: pgTier(r.r) }]));
    return { ver: 1, now, live: f ? pgLive(f.json, key, now) : [], bouts: PG_BOUTS, ttl: PG_TTL, season: { n: f?.json.season || PG_SEASON, at: f?.json.seasonAt || null, houseAt: f?.json.houseAt || null }, house: f?.json.house?.ver || 0, houses, me: R ? { ...pgPublic(key, R), out: !!R.out, n: R.n || 0, hist: R.hist || [], open: R.open ? { id: R.open.id, opp: R.open.opp, oppName: R.open.oppName, at: R.open.at } : null } : null, rank, count: mine.length, top: mine.slice(0, 30).map(([k, r]) => pgPublic(k, r)), tier: t, tiers, round };
  }
  // one of the matches being fought now (pgLive), with all a game needs to see the very same fight: both sides as they
  // were when it was made, and its seed
  if (path === '/pg/live' && M === 'GET') {
    const L = (await gh.readJSON(LADDER))?.json, c = L?.chores?.[String(url.searchParams.get('id') || '')];
    if (!c || c.quick || c.ag === undefined || now - c.at >= PG_TTL || !L.rows[c.a] || !L.rows[c.b]) throw new Fail(410, 'That match is over.');
    const b = isHouse(c.b) ? houseSide(c.b, L.rows[c.b], c.bg) : await gh.readText(partyPath(c.b)).then((t) => (t ? pgFourParty(JSON.parse(t)) : null));
    if (!b || (!isHouse(c.b) && c.bt && b.at !== c.bt)) throw new Fail(409, 'The defence in that match has been changed since it began, so it can\'t be shown.');
    return { now, match: { id: c.id, seed: c.seed, at: c.at, ...(c.by === key ? { mine: 1 } : {}), ...(c.w ? { w: c.w } : {}), a: houseSide(c.a, L.rows[c.a], c.ag), b, bKey: c.b, bName: L.rows[c.b].name } };
  }
  // (owner's ask) the faces of players' fours on the ladder's board (js/ui/pgui.js): for each player asked about (up
  // to 12 at a time; a house team the game draws itself), enough of each of the four they put up to draw them
  if (path === '/pg/faces' && M === 'GET') {
    const keys = [...new Set(String(url.searchParams.get('k') || '').split(','))].filter((k) => PLAYER_KEY.test(k)).slice(0, PG_FACES);
    const faces = {};
    await Promise.all(keys.map(async (k) => {
      try {
        const t = await gh.readText(partyPath(k));
        if (t) { const P = pgFourParty(JSON.parse(t)); faces[k] = { at: +P.at || 0, f: (P.kit?.chars || []).map(pgFace) }; }
      } catch (e) { console.warn('ladder faces', k, e); } // (drawn with their initials)
    }));
    return { faces };
  }
  // enter your party (again): as it is in your game now
  if (path === '/pg/enter' && M === 'POST') {
    const b = await body(req, PG_MAX_KIT + 8192);
    const name = str(b.name, 40, 'A name');
    const lvl = Math.floor(+b.lvl);
    if (!(lvl >= 1 && lvl <= 300)) throw new Fail(400, 'That level could not be read.');
    if (!b.kit || !Array.isArray(b.kit.chars) || !b.kit.chars.length || b.kit.chars.length > 8 || b.kit.chars.some((c) => !c || typeof c !== 'object')) throw new Fail(400, 'That party could not be read.');
    if (b.kit.chars.length > PG_TEAM) throw new Fail(400, `A defence on the Ranked Ladder is ${PG_TEAM}. Reload the game for its latest version, then pick ${PG_TEAM}.`);
    const sum = Array.isArray(b.sum) ? b.sum.slice(0, PG_TEAM).map((s) => ({ n: String(s?.n || '').slice(0, 40), c: String(s?.c || '').slice(0, 40), l: Math.floor(+s?.l) || 0 })) : [];
    // with: the story's people in this player's service (a house team that challenges this defence comes without them)
    const withIds = Array.isArray(b.with) ? b.with.filter((x) => typeof x === 'string' && HOUSE_ID.test(x)).slice(0, 40) : [];
    const kit = JSON.stringify({ name, lvl, kit: { chars: b.kit.chars }, with: withIds, game: String(b.game || '').slice(0, 40), at: now });
    if (kit.length > PG_MAX_KIT) throw new Fail(413, 'That party is too big to enter.');
    await gh.ensureBranch();
    // the party first, then the row that points at it
    const cur = await gh.sha(partyPath(key));
    const w = await gh.write(partyPath(key), kit, cur, `Proving Ground: ${key} enters a party`);
    if (w === 'conflict') throw new Fail(503, 'Your party was being entered from somewhere else. Try again.');
    const out = await pgChange(gh, LADDER, ladderInit, (L) => {
      const had = L.rows[key];
      if (!had && Object.keys(L.rows).length >= PG_MAX_ROWS) throw new Fail(409, 'The ladder is full.');
      const R = (L.rows[key] ||= { r: PG_START, w: 0, l: 0, hist: [] });
      pgStale(L.rows, key, now);
      if (R.open) throw new Fail(409, 'Finish your bout first.');
      Object.assign(R, { name, lvl, sum, at: now, out: false });
      return pgPublic(key, R);
    }, `Proving Ground: ${key} enters`);
    return { ok: true, me: out };
  }
  // withdraw from the ladder: no one is matched with your party. Your rating is kept for when you come back.
  if (path === '/pg/leave' && M === 'POST') {
    await pgChange(gh, LADDER, ladderInit, (L) => {
      const R = L.rows[key];
      if (!R || R.out) return new Keep(null);
      pgStale(L.rows, key, now);
      if (R.open) throw new Fail(409, 'Finish your bout first.');
      R.out = true;
      return null;
    }, `Proving Ground: ${key} withdraws`);
    return { ok: true };
  }
  // a bout: the save program picks the other side and the seed; the same bout again until it is reported
  if (path === '/pg/bout' && M === 'POST') {
    const ask = await body(req);
    const bout = await pgChange(gh, LADDER, ladderInit, (L) => {
      const R = L.rows[key];
      if (!R || R.out) throw new Fail(409, 'Enter your party first.');
      pgFourRows(L);
      pgRowDay(R, now, gday);
      const walked = pgStale(L.rows, key, now);
      if (R.open) return new Keep({ ...R.open, oppLvl: L.rows[R.open.opp]?.lvl, oppSum: L.rows[R.open.opp]?.sum || [], oppG: L.rows[R.open.opp]?.g || 0 });
      if ((R.n || 0) >= PG_BOUTS) throw new Fail(429, `You have fought your ${PG_BOUTS} bouts today. ${gday == null ? 'The ladder opens again at midnight (UTC).' : `You have ${PG_BOUTS} more from midnight.`}`);
      const opp = pgPick(L.rows, key, Math.random, ask?.skip);
      if (!opp) throw new Fail(409, 'There is no one else on the ladder yet.');
      const O = L.rows[opp];
      R.open = { id: now.toString(36) + rand(3), opp, oppName: O.name, oppR: O.r, seed: (crypto.getRandomValues(new Uint32Array(1))[0] >>> 1) || 1, at: now };
      R.n = (R.n || 0) + 1;
      return { ...R.open, walked, oppLvl: O.lvl, oppSum: O.sum || [], oppG: O.g || 0 };
    }, `Proving Ground: a bout for ${key}`);
    const [mine, theirs] = await Promise.all([gh.readText(partyPath(key)), isHouse(bout.opp) ? null : gh.readText(partyPath(bout.opp))]);
    if (!mine || (!theirs && !isHouse(bout.opp))) throw new Fail(409, 'A party for that bout is gone. Try again.');
    return { bout: { id: bout.id, seed: bout.seed, at: bout.at, opp: bout.opp, oppName: bout.oppName, walked: bout.walked ?? null }, mine: pgFourParty(JSON.parse(mine)), theirs: theirs ? pgFourParty(JSON.parse(theirs)) : houseSide(bout.opp, { name: bout.oppName, lvl: bout.oppLvl, sum: bout.oppSum, g: bout.oppG }) };
  }
  // a bout's result, as the challenger's game fought it
  if (path === '/pg/result' && M === 'POST') {
    const b = await body(req);
    if (typeof b.won !== 'boolean' && !b.void) throw new Fail(400, 'That result could not be read.');
    const rounds = Math.max(0, Math.min(999, Math.floor(+b.rounds) || 0)), game = String(b.game || '').slice(0, 40);
    return pgChange(gh, LADDER, ladderInit, (L) => {
      const R = L.rows[key], o = R?.open;
      if (!o || o.id !== b.id) throw new Fail(409, 'That bout is over already.');
      R.open = null;
      if (b.void) { R.hist = [{ t: now, vs: o.opp, vsName: o.oppName, void: String(b.why || '').slice(0, 120), att: true }, ...(R.hist || [])].slice(0, PG_HIST); return { void: true, me: pgPublic(key, R) }; }
      const O = L.rows[o.opp], oR = O ? O.r : o.oppR, d = pgDelta(R.r, oR, b.won), dO = O ? pgDelta(oR, R.r, !b.won) : 0;
      R.r += d; if (b.won) R.w++; else R.l++;
      R.last = o.opp;
      const note = { t: now, rounds, decision: !!b.decision, game };
      R.hist = [{ ...note, vs: o.opp, vsName: o.oppName, won: b.won, d, att: true }, ...(R.hist || [])].slice(0, PG_HIST);
      if (O) {
        O.r += dO; if (b.won) O.l++; else O.w++;
        O.hist = [{ ...note, vs: key, vsName: R.name, won: !b.won, d: dO, att: false }, ...(O.hist || [])].slice(0, PG_HIST);
        if (b.won) houseBeaten(O);
      }
      return { d, me: pgPublic(key, R), ...(b.won && O?.house ? { grew: O.g } : {}) };
    }, `Proving Ground: ${key}'s bout`);
  }
  // the house's teams, as this game knows them: put on the ladder (new ones at the starting rating), changed, or taken
  // off (out, their ratings kept) when a newer list leaves them out. Only a list newer than the ladder's is taken.
  if (path === '/pg/house' && M === 'POST') {
    const b = await body(req, 200000);
    const ver = Math.floor(+b.ver);
    if (!(ver >= 1) || !Array.isArray(b.rows) || b.rows.length > PG_MAX_HOUSE) throw new Fail(400, 'That list of house teams could not be read.');
    const rows = b.rows.map((x) => {
      if (!x || !HOUSE_ID.test(x.id || '')) throw new Fail(400, 'That list of house teams could not be read.');
      const lvl = Math.floor(+x.lvl);
      if (!(lvl >= 1 && lvl <= 300)) throw new Fail(400, 'That list of house teams could not be read.');
      const sum = Array.isArray(x.sum) ? x.sum.slice(0, 8).map((s) => ({ n: String(s?.n || '').slice(0, 40), c: String(s?.c || '').slice(0, 40), l: Math.floor(+s?.l) || 0 })) : [];
      return { key: 'h~' + x.id, name: str(x.name, 60, 'A name'), lvl, sum };
    });
    return pgChange(gh, LADDER, ladderInit, (L) => {
      if ((L.house?.ver || 0) >= ver) return new Keep({ ok: true, ver: L.house.ver, kept: true });
      const keep = new Set(rows.map((x) => x.key));
      for (const x of rows) {
        const R = (L.rows[x.key] ||= { r: PG_START, w: 0, l: 0, hist: [] });
        Object.assign(R, { name: x.name, l0: x.lvl, lvl: houseLvl(x.lvl, R.g || 0), sum: x.sum, at: R.at || now, out: false, house: 1 });
      }
      for (const [k, R] of Object.entries(L.rows)) if (isHouse(k) && !keep.has(k)) R.out = true;
      L.house = { ver, at: now };
      return { ok: true, ver };
    }, `Proving Ground: the house's teams (list ${ver})`);
  }
  // the house teams' challenges, for the asking game to fight unseen and report: up to { n } of them (PG_CHORES at most),
  // each by another house team (pgHand), or with { owed: true } only of those owed, which are fought out at once.
  // With { skip, with } the asking game says how the story stands in its world (pgHand). /pg/chore is the same for one, as
  // older games ask it. None when none is due.
  if ((path === '/pg/chore' || path === '/pg/chores') && M === 'POST') {
    const one = path === '/pg/chore', b = one ? {} : await body(req, 8192), n = one ? 1 : Math.max(1, Math.min(PG_CHORES, Math.floor(+b.n) || 1));
    const ids = (x) => (Array.isArray(x) ? x.filter((k) => typeof k === 'string' && HOUSE_ID.test(k)).slice(0, 60) : []);
    const got = await pgChange(gh, LADDER, ladderInit, (L) => {
      L.chores ||= {};
      choresClean(L, now);
      const was = L.hour;
      pgRounds(L, now);
      const list = pgHand(L, key, n, now, Math.random, b.owed === true, { skip: ids(b.skip), w: ids(b.with) }).map((c) => ({ ...c, A: houseSide(c.a, L.rows[c.a]), B: L.rows[c.b] }));
      return list.length || L.hour !== was ? list : new Keep([]);
    }, 'Proving Ground: challenges from the house');
    const out = [];
    for (const c of got) {
      const theirs = isHouse(c.b) ? houseSide(c.b, c.B) : await gh.readText(partyPath(c.b)).then((t) => (t ? pgFourParty(JSON.parse(t)) : null));
      if (theirs) out.push({ id: c.id, seed: c.seed, at: c.at, ...(c.w ? { w: c.w } : {}), a: c.A, b: theirs, bKey: c.b, bName: c.B.name });
    }
    return one ? { chore: out[0] || null } : { now, chores: out };
  }
  // a house team beaten in the world, outside the arenas (game/wteams.js): it comes back stronger, as from a defeat on
  // the ladder (houseBeaten), with no change to anyone's rating. Only the made-up teams are met in the world. Each
  // account counts a team once in PG_WORLD_GAP (a team beaten is laid up for a day in the world anyway).
  if (path === '/pg/world' && M === 'POST') {
    const b = await body(req, 2048);
    const id = String(b.id || '');
    if (!/^g\d{2}$/.test(id)) throw new Fail(400, 'That team is not one met in the world.');
    return pgChange(gh, LADDER, ladderInit, (L) => {
      const R = L.rows['h~' + id];
      if (!R?.house || R.out) return new Keep({ ok: false, why: 'No such team on the ladder.' });
      const was = R.wb?.[key] || 0;
      if (now - was < PG_WORLD_GAP) return new Keep({ ok: false, g: R.g || 0, why: 'Counted already.' });
      R.wb = Object.fromEntries(Object.entries(R.wb || {}).filter(([, t]) => now - t < PG_WORLD_GAP));
      R.wb[key] = now;
      houseBeaten(R);
      R.hist = [{ t: now, world: true, vs: key, won: false, d: 0, att: false }, ...(R.hist || [])].slice(0, PG_HIST);
      return { ok: true, g: R.g, lvl: R.lvl };
    }, `Proving Ground: ${id} beaten in the world`);
  }
  // the house teams' challenges, as the asking game fought them: { list: [{ id, won, rounds, decision }] } (pgReport), or
  // one of them alone (/pg/chore/result, as older games report it)
  if ((path === '/pg/chore/result' || path === '/pg/chores/result') && M === 'POST') {
    const one = path === '/pg/chore/result', b = await body(req), list = one ? [b] : Array.isArray(b.list) ? b.list.slice(0, PG_CHORES) : [];
    if (!list.length || list.some((x) => typeof x?.won !== 'boolean' && !x?.void)) throw new Fail(400, 'That result could not be read.');
    const game = String(b.game || '').slice(0, 40);
    return pgChange(gh, LADDER, ladderInit, (L) => {
      const out = list.map((x) => pgReport(L, key, x, game, now)).filter(Boolean);
      if (!out.length) throw new Fail(409, 'That challenge is over already.');
      return one ? out[0] : { ok: true, list: out };
    }, `Proving Ground: ${list.length === 1 ? 'a challenge' : `${list.length} challenges`} of the house's settled`);
  }
  // the trading post: everything for sale, and what waits for you (coin from sales, things bought or taken back)
  if (path === '/pg/trade' && M === 'GET') {
    const f = await gh.readJSON(TRADE);
    const T = f?.json || tradeInit();
    return { rows: Object.values(T.rows).sort((a, b) => b.t - a.t), owed: T.owed[key] || [] };
  }
  // (owner's word) The trading post between worlds is closed: players trade with each other in their own world. Nothing
  // was listed or owed when it closed; taking back and handing over stay, for anything left.
  if ((path === '/pg/trade/sell' || path === '/pg/trade/buy') && M === 'POST') throw new Fail(410, 'The trading post between worlds is closed. Trade with the players in your own world.');
  if (path === '/pg/trade/back' && M === 'POST') {
    const b = await body(req);
    return pgChange(gh, TRADE, tradeInit, (T) => {
      const x = T.rows[b.id];
      if (!x || x.by !== key) throw new Fail(410, 'That is not up for sale any more.');
      delete T.rows[x.id];
      owe(T, key, { kind: 'back', lid: x.id, tag: x.tag, item: x.item, what: x.what });
      return { ok: true };
    }, `Trading post: ${key} takes ${b.id} back`);
  }
  // what waits for you is handed over: the game sends back what it has put in your save, and only that is cleared
  if (path === '/pg/trade/done' && M === 'POST') {
    const b = await body(req), ids = new Set(Array.isArray(b.oids) ? b.oids.map(String) : []);
    if (!ids.size) return { ok: true };
    return pgChange(gh, TRADE, tradeInit, (T) => {
      const list = T.owed[key] || [], left = list.filter((o) => !ids.has(o.oid));
      if (left.length === list.length) return new Keep({ ok: true });
      if (left.length) T.owed[key] = left; else delete T.owed[key];
      return { ok: true };
    }, `Trading post: ${key} collects`);
  }
  throw new Fail(404, 'Nothing here.');
}

// One SQLite-backed Durable Object per co-op world. No idle timer advances the
// simulation. Only the elected browser can publish, even after a network split.
export class SharedWorld {
  constructor(ctx) {
    this.storage = ctx.storage;
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS parts (id INTEGER PRIMARY KEY, value TEXT)');
  }
  async fetch(req) {
    const { actor, command } = await req.json();
    return this.storage.transactionSync(() => this.change(actor, command, Date.now()));
  }
  change(actor, cmd, now) {
    const row = this.sql.exec('SELECT value FROM parts WHERE id=0').toArray()[0];
    const info = row ? JSON.parse(row.value) : null;
    const { op, snapshot } = cmd;
    const deny = (error, status = 409) => json({ error }, status);
    const valid = s => s && Number.isFinite(s.time) && s.time >= 0 && s.share?.set &&
      /^[A-Z0-9]{5}$/.test(s.code) && Array.isArray(s.members) && s.members.length <= 10 &&
      s.members.some(m => m.key === actor) && s.members.some(m => m.key === s.founder);
    if (info && !info.keys.includes(actor)) return deny('Join by invitation first.', 403);
    const active = info && info.until > now;
    if (op === 'claim') {
      if (active) return json({ active: true, code: info.code });
      if (!info && (!valid(snapshot) || snapshot.founder !== actor))
        return deny('The creator must publish this older world once before members can resume it.', 403);
    } else {
      if (!active || info.actor !== actor || info.lease !== cmd.lease || info.rev !== cmd.rev)
        return deny('This session has expired. Rejoin the current world.');
      if (!['save','finish','release'].includes(op)) return deny('Unknown operation.', 400);
    }
    const write = !info || op === 'save' || op === 'finish';
    if (write && (!valid(snapshot) || (info && snapshot.founder !== info.founder)))
      return deny('Invalid world checkpoint.', 400);
    const state = info || { founder: snapshot.founder, rev: 0 };
    if (op === 'claim') {
      state.actor = actor;
      state.lease = crypto.randomUUID();
    }
    state.until = op === 'finish' || op === 'release' ? 0 : now + 45000;
    if (write) {
      const data = JSON.stringify(snapshot);
      state.rev++;
      state.keys = snapshot.members.map(m => m.key);
      state.code = snapshot.code;
      this.sql.exec('DELETE FROM parts WHERE id>0');
      // Keep each SQLite row below the per-row byte limit, including Unicode.
      const bytes = enc.encode(data);
      for (let i = 0; i < bytes.length; i += 500000)
        this.sql.exec('INSERT INTO parts VALUES (?,?)', 1 + i / 500000, bytes.slice(i, i + 500000).buffer);
    }
    this.sql.exec('INSERT OR REPLACE INTO parts VALUES (0,?)', JSON.stringify(state));
    const result = { rev: state.rev };
    if (op === 'claim') {
      result.lease = state.lease;
      if (info) {
        const decoder = new TextDecoder();
        const text = this.sql.exec('SELECT value FROM parts WHERE id>0 ORDER BY id').toArray()
          .map(r => decoder.decode(r.value, {stream:true})).join('') + decoder.decode();
        result.snapshot = JSON.parse(text);
      }
    }
    return json(result);
  }
}

export default {
  // (the hourly trigger in wrangler.jsonc once settled the house teams' bouts by the odds; they are fought now, by the
  // games being played, so there is nothing for it to do)
  async scheduled() {},
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    try {
      const url = new URL(req.url), path = url.pathname.replace(/\/+$/, '') || '/', M = req.method;
      if (path === '/' && M === 'GET') return json({ ok: true, service: 'overlord-saves', ready: !!env.GITHUB_TOKEN, pg: 1, pgHouse: 1, pgWorlds: 1, worlds: !!env.WORLDS });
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
      const world = path.match(/^\/worlds\/([a-z0-9]{6,48})$/);
      if (world && M === 'POST' && env.WORLDS) {
        const command = await body(req, MAX_SAVE);
        const stub = env.WORLDS.get(env.WORLDS.idFromName(world[1]));
        return stub.fetch('https://world.internal/', { method: 'POST', body: JSON.stringify({ actor: 'a:' + key, command }) });
      }
      if (path === '/pg' || path.startsWith('/pg/')) return json(await provingGround(gh, key, path, M, req, url));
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
