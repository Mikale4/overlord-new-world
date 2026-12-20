import * as LS from './localsave.js';
import { claimWorld, restoreCheckpoint } from './worldsession.js';
import { chooseKept, pickKept, keptAll, whoOf, mergeGone, keptOf, goneOf, isGone, faceOf, keptFace, cleanFace } from './coopkeep.js';
// Your account's shared worlds, so Play works on a device that has never had them (docs/ONLINE.md "Play on another
// device").
//
// A shared world lives in the save program's world store (worldsession.js), found by its id; a device only knew the
// ids of the worlds it had saved. So each account keeps a list of its shared worlds there too: a record of its own in
// the same store (id "ix" and a hash of the account), which only that account can claim, holding
// { id, name, code, founder } for each world. Your game adds a world to it when you come into it or host it, and
// when Online opens, from the shared worlds saved on that device. On another device the list shows in Online, and
// Play resumes the world from its last checkpoint with the character the world kept for you (game/coopkeep.js), or
// joins whoever is hosting it. Each world's entry also names your characters it keeps (chars: { who, name, lvl,
// real }, up to CHARS_LISTED), as each device last saw them, merged: so every device's Online card lists them (Play
// as), not only the device that last played there.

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

export const CHARS_LISTED = 4;
// (one list of your characters in a world from two: each character its newest, the newest first)
export function mergeChars(a, b) {
  const by = new Map();
  for (const c of [...(a || []), ...(b || [])]) {
    const w = by.get(c.who);
    if (!w || c.real > w.real) by.set(c.who, c.face || !w?.face ? c : { ...c, face: w.face }); // (a newer one without a face keeps the older one's)
    else if (!w.face && c.face) by.set(c.who, { ...w, face: c.face });
  }
  return [...by.values()].sort((x, y) => y.real - x.real).slice(0, CHARS_LISTED);
}
function cleanChars(list) {
  if (!Array.isArray(list)) return [];
  return mergeChars([], list.filter((c) => c && typeof c.who === 'string' && c.who.length <= 120 && Number.isFinite(c.real))
    .map((c) => { const face = cleanFace(c.face); return { who: c.who, name: String(c.name ?? '?').slice(0, 30), lvl: Math.max(1, Math.floor(+c.lvl || 1)), real: c.real, ...(face ? { face } : {}) }; }));
}
const levelOf = (S) => Object.values(S.player?.classes || {}).reduce((a, b) => a + (+b || 0), 0) || S.player?.lvl || 1;
// Your characters a save of a world knows the world keeps, and the one it plays.
export function charsOf(S, key) {
  if (!S?.player || !key) return [];
  const me = whoOf(S), list = keptAll(S.coopKept?.[key]).filter((c) => !isGone(S.coopGone, key, c)).map((c) => ({ who: c.who, name: c.name, lvl: c.lvl, real: c.real, face: c.who === me ? null : keptFace(c) }));
  const own = list.find((c) => c.who === me);
  if (own) { own.name = String(S.player.name || own.name).slice(0, 30); own.lvl = levelOf(S); own.face = faceOf(S.player); } else list.push({ who: me, name: String(S.player.name || '?').slice(0, 30), lvl: levelOf(S), real: 1, face: faceOf(S.player) });
  return cleanChars(list);
}
export const entryOf = (W, chars = null) => {
  const e = { id: W.id, name: String(W.name || 'A co-op world').slice(0, 32), code: W.code || null, founder: W.founder };
  if (chars?.length) e.chars = cleanChars(chars);
  return e;
};
// (characters of yours deleted from a world: { who: when }, so a device that still lists one does not put it back)
function cleanGoneList(g) {
  if (!g || typeof g !== 'object') return {};
  return Object.fromEntries(Object.entries(g).filter(([who, at]) => typeof who === 'string' && who.length <= 120 && Number.isFinite(at))
    .sort((a, b) => b[1] - a[1]).slice(0, 20));
}
const charsKey = (e) => JSON.stringify([(e.chars || []).map((c) => [c.who, c.name, c.lvl, c.real, c.face || 0]), Object.entries(e.gone || {}).sort()]);
const same = (a, b) => !!a && !!b && a.id === b.id && a.name === b.name && a.code === b.code && a.founder === b.founder && charsKey(a) === charsKey(b);
// (a world's entry with what another entry of it knows of your characters added, deleted ones left out)
function withChars(e, was) {
  const all = {};
  for (const list of [was?.gone, e.gone]) for (const [who, at] of Object.entries(list || {})) all[who] = Math.max(at, all[who] ?? -Infinity);
  const gone = cleanGoneList(all);
  const chars = mergeChars(was?.chars, e.chars).filter((c) => !(c.real <= (gone[c.who] ?? -Infinity)));
  const { chars: _c, gone: _g, ...out } = e;
  return { ...out, ...(chars.length ? { chars } : {}), ...(Object.keys(gone).length ? { gone } : {}) };
}
function clean(list) {
  if (!Array.isArray(list)) return [];
  const out = [], seen = new Set();
  for (const e of list) {
    if (!e || typeof e !== 'object' || typeof e.id !== 'string' || !ID.test(e.id) || seen.has(e.id)) continue;
    if (typeof e.founder !== 'string' || !e.founder.startsWith('a:')) continue;
    seen.add(e.id);
    const chars = cleanChars(e.chars), gone = cleanGoneList(e.gone);
    out.push({ id: e.id, name: String(e.name ?? 'A co-op world').slice(0, 32), code: /^[A-Z0-9]{5}$/.test(e.code || '') ? e.code : null, founder: e.founder.slice(0, 60), ...(chars.length ? { chars } : {}), ...(Object.keys(gone).length ? { gone } : {}) });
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

// Your shared worlds, fetched (and what was saved on this device added to them). local: this device's saves of
// shared worlds (or the worlds alone).
export function syncIndex(g, local = []) {
  const key = g.coop?.me()?.key;
  const add = local.map((x) => (x?.coop ? [x.coop, x] : [x, null])).filter(([W]) => W?.persistent && W.founder?.startsWith('a:'))
    .map(([W, S]) => entryOf(W, charsOf(S, key)));
  return change(g, (list) => {
    const out = [...list];
    for (const e of add) { const i = out.findIndex((x) => x.id === e.id); if (i < 0) out.unshift(e); else out[i] = withChars(e, out[i]); }
    return out;
  });
}
// You came into a shared world or opened it: on your list, with your characters in it (S: your save of it). Nothing
// sent when the list here has it already.
export function noteWorld(g, W, S = null) {
  if (!W?.persistent || !W.founder?.startsWith('a:') || !usable(g)) return Promise.resolve(null);
  const e = withChars(entryOf(W, charsOf(S, g.coop.me().key)), entry(g, W.id));
  if (same(entry(g, e.id), e)) return Promise.resolve(null);
  return change(g, (list) => [withChars(e, list.find((x) => x.id === e.id)), ...list.filter((x) => x.id !== e.id)]);
}
// Off your list (you are no longer a member of it, or you deleted your characters in it).
export function forgetWorld(g, id) { return change(g, (list) => list.filter((x) => x.id !== id)); }

// Delete characters of yours from a shared world (Online, Delete): whos, or all of yours when null. They go from the
// world's checkpoint, with a note of the deletion (game/coopkeep.js coopGone) so no device's copy brings them back,
// and from your list of worlds; the world itself, and everyone else's characters in it, stay. Returns { left, gone }
// (left: how many of yours it still keeps; with none, and no save of it here, take it off the list: forgetWorld;
// gone: { who: when }, to lay over this device's save of it: Coop.goneFromSave). Throws when it
// can't be done now: someone is playing the world (its host's game keeps the characters then), or the save program
// can't be reached.
export async function deleteChars(g, e, whos = null) {
  const key = g.coop.me()?.key, at = Date.now();
  const base = { coop: { id: e.id, name: e.name, founder: e.founder, persistent: true, code: e.code, members: [] } };
  const session = await claimWorld(g, base);
  if (!session) throw new Error('Sign in to the save service to change this shared world.');
  if (session.active) throw new Error(`Someone is playing ${e.name} right now. Delete once it is closed.`);
  let left = 0, gone;
  try {
    const snap = session.snapshot;
    if (!snap) throw new Error('That world could not be read.');
    const mine = keptAll(snap.chars?.[key]);
    gone = Object.fromEntries((whos || mine.map((c) => c.who)).map((who) => [who, at]));
    // (the checkpoint as a world's save, to lay the deletion over it: base has its members from restoreCheckpoint)
    mergeGone(base, { [key]: gone });
    const chars = keptOf(base), all = goneOf(base);
    if (chars) snap.chars = chars; else delete snap.chars;
    if (all) snap.gone = all; else delete snap.gone;
    left = keptAll(snap.chars?.[key]).length;
    await session.finish(snap);
  } catch (err) {
    session.release().catch(() => {});
    throw err;
  }
  // your list of worlds: the deleted ones out of it (and noted, for devices that still list them)
  await change(g, (list) => list.map((x) => (x.id === e.id ? withChars({ ...x, chars: [], gone }, x) : x)));
  return { left, gone };
}

// A shared world this device has never had, from its last checkpoint:
//   { active: code }   someone is hosting it now: join them (their game hands your character back);
//   { S, session }     the world with your character in it, the store's session claimed: host it;
//   { none: snapshot } no character of yours is kept in it (nothing claimed): make one.
export async function resumeElsewhere(g, e, want = null) {
  const key = g.coop.me()?.key;
  const base = { coop: { id: e.id, name: e.name, founder: e.founder, persistent: true, code: e.code, members: [] } };
  const session = await claimWorld(g, base);
  if (!session) throw new Error('Sign in to the save service to resume this shared world.');
  if (session.active) return { active: session.code };
  try {
    // (several characters of yours kept: you pick, game/coopkeep.js chooseKept)
    const K = (want && pickKept(null, base.coopKept?.[key], base.coop, want)?.S) || chooseKept(null, base.coopKept?.[key], base.coop, 0, (text) => window.confirm(text))?.S;
    if (!K) { await session.release(); return { none: session.snapshot }; }
    K.coop = { ...(K.coop || {}), ...base.coop };
    restoreCheckpoint(K, session.snapshot);
    return { S: K, session };
  } catch (err) {
    session.release().catch(() => {});
    throw err;
  }
}
