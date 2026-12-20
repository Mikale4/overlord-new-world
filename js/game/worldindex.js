import * as LS from './localsave.js';
import { claimWorld, restoreCheckpoint } from './worldsession.js';
import { chooseKept } from './coopkeep.js';
// Your account's shared worlds, so Play works on a device that has never had them (docs/ONLINE.md "Play on another
// device").
//
// A shared world lives in the save program's world store (worldsession.js), found by its id; a device only knew the
// ids of the worlds it had saved. So each account keeps a list of its shared worlds there too: a record of its own in
// the same store (id "ix" and a hash of the account), which only that account can claim, holding
// { id, name, code, founder } for each world. Your game adds a world to it when you come into it or host it, and
// when Online opens, from the shared worlds saved on that device. On another device the list shows in Online, and
// Play resumes the world from its last checkpoint with the character the world kept for you (game/coopkeep.js), or
// joins whoever is hosting it.

export const INDEX_MAX = 40;
const CACHE = 'overlord_nw_worlds_'; // + account key: the list as last seen, shown at once while it is fetched
const ID = /^[a-z0-9]{6,48}$/;

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
export async function indexId(key) {
  return 'ix' + hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('onw-worlds:' + key))).slice(0, 46);
}
// (signed in to the save program: the only place the list can be kept)
const usable = (g) => g.cloud?.backend?.kind === 'relay' && !!g.cloud.account && !!g.coop?.me()?.key?.startsWith('a:');
const call = (g, id, command) => g.cloud.backend.req('POST', '/worlds/' + id, command, { timeout: 12000 });

export const entryOf = (W) => ({ id: W.id, name: String(W.name || 'A co-op world').slice(0, 32), code: W.code || null, founder: W.founder });
const same = (a, b) => !!a && !!b && a.id === b.id && a.name === b.name && a.code === b.code && a.founder === b.founder;
function clean(list) {
  if (!Array.isArray(list)) return [];
  const out = [], seen = new Set();
  for (const e of list) {
    if (!e || typeof e !== 'object' || typeof e.id !== 'string' || !ID.test(e.id) || seen.has(e.id)) continue;
    if (typeof e.founder !== 'string' || !e.founder.startsWith('a:')) continue;
    seen.add(e.id);
    out.push({ id: e.id, name: String(e.name ?? 'A co-op world').slice(0, 32), code: /^[A-Z0-9]{5}$/.test(e.code || '') ? e.code : null, founder: e.founder.slice(0, 60) });
  }
  return out.slice(0, INDEX_MAX);
}
// (the record as the world store takes it: a "world" of one member, you)
const record = (me, worlds) => ({ founder: me.key, members: [{ key: me.key, name: me.name }], code: 'INDEX', time: 0, share: { set: { worlds } } });

export function cached(g) {
  const key = g.coop?.me()?.key;
  return key ? clean(LS.json(CACHE + key)?.worlds) : [];
}
function remember(g, worlds) {
  try { LS.set(CACHE + g.coop.me().key, JSON.stringify({ worlds, at: Date.now() })); } catch { /* the cache only */ }
}
export const entry = (g, id) => cached(g).find((e) => e.id === id) || null;

// Change the list: change(list) gives the new one. Returns the list as the store now has it, or null when it can't
// be had now (another of your devices has it open this moment, or the save program can't be reached).
async function change(g, fn) {
  if (!usable(g)) return null;
  const me = g.coop.me(), id = await indexId(me.key);
  const first = clean(fn([]));
  let r;
  try {
    r = await call(g, id, first.length ? { op: 'claim', snapshot: record(me, first) } : { op: 'claim' });
  } catch (e) {
    if (e.status === 403 && !first.length) { remember(g, []); return []; } // (no list yet)
    return null;
  }
  if (r.active) return null;
  const end = (op, worlds) => call(g, id, { op, lease: r.lease, rev: r.rev, ...(worlds ? { snapshot: record(me, worlds) } : {}) });
  try {
    if (!r.snapshot) { await end('release'); remember(g, first); return first; } // (made now, with these)
    const was = clean(r.snapshot.share?.set?.worlds), now = clean(fn(was));
    if (now.length === was.length && now.every((e, i) => same(e, was[i]))) await end('release');
    else await end('finish', now);
    remember(g, now);
    return now;
  } catch {
    end('release').catch(() => {});
    return null;
  }
}

// Your shared worlds, fetched (and what was saved on this device added to them).
export function syncIndex(g, local = []) {
  const add = local.filter((W) => W?.persistent && W.founder?.startsWith('a:')).map(entryOf);
  return change(g, (list) => {
    const out = [...list];
    for (const e of add) { const i = out.findIndex((x) => x.id === e.id); if (i < 0) out.unshift(e); else out[i] = e; }
    return out;
  });
}
// You came into a shared world or opened it: on your list (nothing sent when the list here has it already).
export function noteWorld(g, W) {
  if (!W?.persistent || !W.founder?.startsWith('a:') || !usable(g)) return Promise.resolve(null);
  const e = entryOf(W);
  if (same(entry(g, e.id), e)) return Promise.resolve(null);
  return change(g, (list) => [e, ...list.filter((x) => x.id !== e.id)]);
}
// Off your list (you are no longer a member of it).
export function forgetWorld(g, id) { return change(g, (list) => list.filter((x) => x.id !== id)); }

// A shared world this device has never had, from its last checkpoint:
//   { active: code }   someone is hosting it now: join them (their game hands your character back);
//   { S, session }     the world with your character in it, the store's session claimed: host it;
//   { none: snapshot } no character of yours is kept in it (nothing claimed): make one.
export async function resumeElsewhere(g, e) {
  const key = g.coop.me()?.key;
  const base = { coop: { id: e.id, name: e.name, founder: e.founder, persistent: true, code: e.code, members: [] } };
  const session = await claimWorld(g, base);
  if (!session) throw new Error('Sign in to the save service to resume this shared world.');
  if (session.active) return { active: session.code };
  try {
    // (several characters of yours kept: you pick, game/coopkeep.js chooseKept)
    const K = chooseKept(null, base.coopKept?.[key], base.coop, 0, (text) => window.confirm(text))?.S;
    if (!K) { await session.release(); return { none: session.snapshot }; }
    K.coop = { ...(K.coop || {}), ...base.coop };
    restoreCheckpoint(K, session.snapshot);
    return { S: K, session };
  } catch (err) {
    session.release().catch(() => {});
    throw err;
  }
}
