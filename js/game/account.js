// Accounts: a name and a password, kept online, so the same saves are there on every device you sign in from (your
// PC, then your phone).
//
// Where accounts are kept (a "backend"):
// - The game's own GitHub repository, through its save program (server/worker.js, a Cloudflare Worker that holds the
//   repository key so the page never does). Used wherever the program can be reached: GitHub Pages, claude.ai, a copy
//   saved to disk. RELAY_URL below says where it is.
// - The claude.ai page's own store (the `db` capability), when the save program can't be reached from claude.ai.
// - Neither: no accounts, and saves stay on the device, as they always have.
//
// A name can belong to one account only: names are compared without case or extra spaces, and the first to claim one
// keeps it.
//
// How saves follow you: every save is written on this device first (a mirror of the account's slots in this
// browser, so nothing waits on the network and nothing is lost offline) and then uploaded, gzipped. On signing in,
// and whenever another device saves, the newer copy of each slot wins: a newer one online is downloaded (or fetched
// when you load it), a newer one here is uploaded. A slot only points at a save once it is all written, so a save cut
// off halfway never breaks the last one.
//
// Basic protection, as asked: the password itself is never sent or kept, only a slow salted hash of it. Anyone who can
// read where the accounts are kept (the repository is public) can read the saves; don't use a password you use
// anywhere else.
import { encodeCode, decodeCode, CODE_PREFIX } from './saveio.js';
import { unpack } from './localsave.js';
import { PREVIEW } from '../data/overhaul.js';

// Where the save program answers (server/worker.js); empty: not set up.
export const RELAY_URL = 'https://overlord-saves.onw-saves-b5a1ca.workers.dev';

export const SLOTS = ['auto', 'auto2', 'auto3', '1', '2', '3'];
const PART = 200000; // characters in one part in the claude.ai store: a document holds 256 KiB at most
const ITER = 20000;
export const REMEMBER = 'overlord_nw_account';
export const acctPrefix = (key, kind = 'db') => (kind === 'relay' ? `overlord_nw_r_${key}_` : `overlord_nw_a_${key}_`);
export const READ_ONLY = 'You can only view this page, not change it, so your account can\'t be saved to. Ask its owner for edit access.';
const UNREACHABLE = 'Your account can\'t be reached right now. Saves are kept on this device and go up when it can be reached.';

// The name as the store knows it: one account per name, whatever its case or spacing.
export const keyFor = (name) => String(name || '').trim().toLowerCase().replace(/\s+/g, '_');
export function nameProblem(name) {
  const n = String(name || '').trim();
  if (n.length < 3) return 'A name needs at least 3 characters.';
  if (n.length > 20) return 'A name can be 20 characters at most.';
  if (!/^[A-Za-z0-9 _-]+$/.test(n)) return 'Use only letters, numbers, spaces, - and _ in a name.';
  if (!/[A-Za-z0-9]/.test(n)) return 'A name needs a letter or a number.';
  return null;
}
export function passwordProblem(pw) {
  const p = String(pw || '');
  if (p.length < 4) return 'A password needs at least 4 characters.';
  if (p.length > 100) return 'That password is too long.';
  return null;
}

const hex = (u8) => [...u8].map((b) => b.toString(16).padStart(2, '0')).join('');
const rand = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
export const newVer = () => Date.now().toString(36) + rand(3);
export async function hashPassword(pw, salt, iter = ITER) {
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey('raw', enc.encode(String(pw)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: iter }, k, 256);
  return hex(new Uint8Array(bits));
}
// What the save program is sent instead of the password: a slow hash of it, salted with the account's name.
export const relayProof = (key, pw) => hashPassword(pw, 'onw-account:' + key);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const fail = (code, message, status) => Object.assign(new Error(message), { code, status });

// ---- the game's repository, through its save program ------------------------------------------------------------
export class RelayBackend {
  constructor(url, fetchFn) {
    this.url = String(url).replace(/\/+$/, '');
    this.f = fetchFn;
    this.kind = 'relay';
    this.autoGap = 180000; // the autosave goes up at most every three minutes (each save is a commit)
    this.token = null;
  }
  async req(method, path, body, { raw = false, timeout = 25000 } = {}) {
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    const t = ctl ? setTimeout(() => ctl.abort(), timeout) : null;
    let r;
    try {
      const headers = {};
      if (body) headers['content-type'] = 'application/json';
      if (this.token) headers.authorization = 'Bearer ' + this.token;
      r = await this.f(this.url + path, { method, headers, body: body ? JSON.stringify(body) : undefined, signal: ctl?.signal });
    } catch { throw fail('unavailable', UNREACHABLE); } finally { clearTimeout(t); }
    if (r.ok) return raw ? r.text() : r.json();
    let msg = '';
    try { msg = (await r.json()).error || ''; } catch { /* not JSON */ }
    if (r.status === 401 && this.token && path !== '/signin') throw fail('unauthenticated', msg || 'Please sign in again.', 401);
    if (r.status >= 500 || r.status === 429) throw fail('unavailable', msg || UNREACHABLE, r.status);
    throw fail('refused', msg || `Refused (${r.status}).`, r.status);
  }
  async ping() { try { const j = await this.req('GET', '/', null, { timeout: 8000 }); return !!(j.ok && j.ready); } catch { return false; } }
  canWrite() { return true; }
  setAuth(a) { this.token = a?.token || null; }
  async create(name, pw) {
    const key = keyFor(name), r = await this.req('POST', '/signup', { name: String(name).trim(), proof: await relayProof(key, pw) });
    return { key: r.key, name: r.name, auth: { token: r.token } };
  }
  async signIn(name, pw) {
    const key = keyFor(name), r = await this.req('POST', '/signin', { name: String(name).trim(), proof: await relayProof(key, pw) });
    return { key: r.key, name: r.name, auth: { token: r.token } };
  }
  async verify(kept) {
    this.setAuth(kept);
    try { await this.req('GET', '/slots'); return 'ok'; } catch (e) { return e.code === 'unauthenticated' ? 'gone' : 'unreachable'; }
  }
  // The account's slots, asked for every 45 seconds while the page is in view (and at once when it comes back into
  // view); unchanged answers cost the repository nothing.
  watch(key, next, error) {
    let live = true, etag = null, timer = null, busy = false;
    const doc = typeof document !== 'undefined' ? document : null;
    const tick = async () => {
      clearTimeout(timer); timer = null;
      if (!live || busy) return;
      busy = true;
      try {
        const r = await this.req('GET', '/slots' + (etag ? '?etag=' + encodeURIComponent(etag) : ''));
        if (live && !r.same) { etag = r.etag || null; next(r.slots || {}, false); }
      } catch (e) { if (live) error(e); }
      busy = false;
      if (live) timer = setTimeout(tick, doc?.hidden ? 300000 : 45000);
    };
    const seen = () => { if (live && !doc.hidden) tick(); };
    doc?.addEventListener?.('visibilitychange', seen);
    tick();
    return () => { live = false; clearTimeout(timer); doc?.removeEventListener?.('visibilitychange', seen); };
  }
  put(key, slot, packed, meta) { return this.req('PUT', `/slot/${slot}`, { data: packed, meta }); }
  rotate() { return this.req('POST', '/rotate', {}); }
  del(key, slot, real) { return this.req('DELETE', `/slot/${slot}`, { real }); }
  async get(key, slot) {
    for (let tries = 0; tries < 3; tries++) {
      const s = (await this.req('GET', '/slots')).slots?.[slot];
      if (!s || s.deleted || !s.ver) return null;
      try { return { packed: await this.req('GET', `/data/${s.ver}`, null, { raw: true }), meta: { ...s.meta, ver: s.ver } }; } catch (e) { if (e.status !== 404) throw e; } // saved over while it was read
    }
    throw new Error('That save kept changing while it was being read. Try again.');
  }
}

// ---- the claude.ai page's store ------------------------------------------------------------------------------------
export class DbBackend {
  constructor(db, user) { this.db = db; this.user = user; this.kind = 'db'; this.autoGap = 0; }
  async canWrite() { try { const v = await this.user?.can?.('data.write'); return v !== false; } catch { return true; } }
  setAuth() {}
  accountRef(key) { return this.db.doc('accounts/' + key); }
  slotRef(key, slot) { return this.db.doc(`accounts/${key}/slots/${slot}`); }
  slotsCol(key) { return this.db.collection(`accounts/${key}/slots`); }
  partRef(key, ver, i) { return this.db.doc(`accounts/${key}/parts/${ver}_${i}`); }
  // a call to the store, tried once more after a moment if the store was briefly unavailable
  async call(fn) {
    try { return await fn(); } catch (e) {
      if (e?.code !== 'unavailable') throw e;
      await wait(400 + Math.random() * 800);
      return fn();
    }
  }
  async create(name, pw) {
    if (await this.canWrite() === false) throw new Error(READ_ONLY);
    const key = keyFor(name), ref = this.accountRef(key);
    const taken = () => new Error(`The name "${String(name).trim()}" is taken. Pick another.`);
    // a short lease on the name while it is claimed: two people taking it at once can't both get it
    const lease = await this.call(() => ref.acquire({ holder: rand(8), ttlMs: 15000 }));
    if (!lease.acquired) throw taken();
    const snap = await this.call(() => ref.get());
    if (snap.exists && snap.data()?.hash) throw taken();
    const salt = rand(16), hash = await hashPassword(pw, salt);
    const body = { name: String(name).trim(), salt, hash, iter: ITER, created: Date.now() };
    await this.call(() => ref.set(body));
    return { key, name: body.name, auth: { hash } };
  }
  async signIn(name, pw) {
    const key = keyFor(name);
    if (!/^[a-z0-9_-]+$/.test(key)) throw new Error('There is no account with that name.');
    const snap = await this.call(() => this.accountRef(key).get());
    const a = snap.exists ? snap.data() : null;
    if (!a?.hash) throw new Error('There is no account with that name.');
    if (await hashPassword(pw, a.salt, a.iter || ITER) !== a.hash) throw new Error('Wrong password.');
    return { key, name: a.name, auth: { hash: a.hash } };
  }
  async verify(kept) {
    try {
      const snap = await this.call(() => this.accountRef(kept.key).get());
      const a = snap.exists ? snap.data() : null;
      return a?.hash && a.hash === kept.hash ? 'ok' : 'gone';
    } catch { return 'unreachable'; }
  }
  watch(key, next, error) {
    return this.slotsCol(key).onSnapshot((snap) => next(Object.fromEntries(snap.docs.map((d) => [d.id, d.data()])), !!snap.metadata?.fromCache), error);
  }
  async put(key, slot, packed, meta) {
    const ref = this.slotRef(key, slot);
    const cur = await this.call(() => ref.get());
    const old = cur.exists ? cur.data() : null;
    if (old?.ver === meta.ver) return;
    const n = Math.max(1, Math.ceil(packed.length / PART));
    for (let i = 0; i < n; i++) { const d = packed.slice(i * PART, (i + 1) * PART); await this.call(() => this.partRef(key, meta.ver, i).set({ d })); }
    await this.call(() => ref.set({ meta, ver: meta.ver, n, real: meta.real || Date.now() }));
    await this.collect(key, old);
  }
  async rotate(key) { await this.copy(key, 'auto2', 'auto3'); await this.copy(key, 'auto', 'auto2'); }
  async copy(key, from, to) {
    const src = await this.call(() => this.slotRef(key, from).get());
    const body = src.exists ? src.data() : null;
    if (!body || body.deleted || !body.ver) return;
    const dst = this.slotRef(key, to);
    const cur = await this.call(() => dst.get());
    const old = cur.exists ? cur.data() : null;
    if (old?.ver === body.ver) return;
    await this.call(() => dst.set(JSON.parse(JSON.stringify(body))));
    await this.collect(key, old);
  }
  async del(key, slot, real) {
    const ref = this.slotRef(key, slot);
    const cur = await this.call(() => ref.get());
    const old = cur.exists ? cur.data() : null;
    if (!old || old.deleted) return;
    await this.call(() => ref.set({ deleted: true, real: real || Date.now() }));
    await this.collect(key, old);
  }
  // A save's parts go once no slot points at them any more (the autosaves share parts as they roll over).
  async collect(key, old) {
    if (!old?.ver || !old.n) return;
    const all = await this.call(() => this.slotsCol(key).get());
    if (all.docs.some((d) => d.data()?.ver === old.ver)) return;
    for (let i = 0; i < old.n; i++) await this.call(() => this.partRef(key, old.ver, i).delete());
  }
  async get(key, slot) {
    for (let tries = 0; tries < 3; tries++) {
      const s = await this.call(() => this.slotRef(key, slot).get());
      const b = s.exists ? s.data() : null;
      if (!b || b.deleted || !b.n) return null;
      const parts = await Promise.all(Array.from({ length: b.n }, (_, i) => this.call(() => this.partRef(key, b.ver, i).get())));
      if (parts.some((x) => !x.exists)) continue; // saved over while it was being read: read it again
      return { packed: parts.map((x) => x.data().d).join(''), meta: { ...b.meta, ver: b.ver } };
    }
    throw new Error('That save kept changing while it was being read. Try again.');
  }
}

// ---- the account you are signed in to, and keeping its saves the same everywhere ---------------------------------
// local: { get, json, set, del } over this browser's storage (game.js store); devicePrefix: where saves made without
// an account are kept on this device.
export class Cloud {
  constructor(local, { devicePrefix = 'overlord_nw_save_' } = {}) {
    this.local = local;
    this.devicePrefix = devicePrefix;
    this.backend = null;
    // off: no accounts here · checking · out: signed out · syncing · synced · waiting: the autosave goes up shortly ·
    // offline: signed in but the accounts can't be reached · readonly: signed in, but this viewer may not write ·
    // full / error: a save could not go up (problem says why)
    this.status = 'off';
    this.problem = '';
    this.account = null; // { key, name, kind }
    this.remote = {}; // slot -> that slot's record online
    this.queue = [];
    this.busy = false;
    this.fails = 0;
    this.lastAuto = 0;
    this.listeners = new Set();
    this.unsub = null;
  }
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit() { for (const f of this.listeners) { try { f(this); } catch (e) { console.error(e); } } }
  setStatus(status, problem = '') {
    if (this.status === status && this.problem === problem) return;
    this.status = status; this.problem = problem; this.emit();
  }
  get available() { return !!this.backend; }
  prefix() { return this.account ? acctPrefix(this.account.key, this.account.kind) : this.devicePrefix; }

  // Find where accounts are kept, and sign back in to the account this device remembers.
  async init(claude = typeof window !== 'undefined' ? window.claude : undefined, { relay = RELAY_URL, fetch: f = typeof fetch === 'function' ? fetch.bind(globalThis) : null } = {}) {
    if (PREVIEW) { this.setStatus('off'); return; } // (the class tree's preview: this device only)
    this.setStatus('checking');
    let backend = null, reachable = true;
    const rb = relay && f ? new RelayBackend(relay, f) : null;
    if (rb && await rb.ping()) backend = rb;
    else {
      let db = null, user = null;
      if (typeof claude?.use === 'function') {
        try { db = await claude.use('db'); } catch { db = null; }
        try { user = await claude.use('user'); } catch { user = null; }
      }
      if (db) backend = new DbBackend(db, user);
      else if (rb) { backend = rb; reachable = false; } // the save program is down for now: accounts still work here
    }
    this.backend = backend;
    if (!backend) { this.setStatus('off'); return; }
    const kept = this.local.json(REMEMBER);
    if (!kept?.key || (kept.kind || 'db') !== backend.kind) { this.setStatus('out', reachable ? '' : 'Accounts can\'t be reached right now.'); return; }
    this.account = { key: kept.key, name: kept.name, kind: backend.kind };
    backend.setAuth(kept);
    if (reachable) {
      this.setStatus('syncing');
      const v = await backend.verify(kept);
      if (v === 'gone') { this.forget(); this.setStatus('out', 'You were signed out: sign in again (the account\'s password changed, or it is gone).'); return; }
      if (v === 'unreachable') this.setStatus('offline', UNREACHABLE);
    } else this.setStatus('offline', UNREACHABLE);
    this.watch();
  }
  // May this viewer write accounts at all? false: no; true or null: as far as anyone has said.
  async canWrite() { try { return (await this.backend?.canWrite?.()) !== false; } catch { return true; } }

  // Make an account. The name must be free; the saves already on this device come along into it.
  async create(name, pw) {
    if (!this.backend) throw new Error('Accounts are not available here.');
    const bad = nameProblem(name) || passwordProblem(pw);
    if (bad) throw new Error(bad);
    let r;
    try { r = await this.backend.create(name, pw); } catch (e) { throw this.explain(e); }
    const moved = this.adoptDeviceSaves(r.key);
    this.begin(r);
    return { moved };
  }
  async signIn(name, pw) {
    if (!this.backend) throw new Error('Accounts are not available here.');
    if (!String(name || '').trim() || !pw) throw new Error('Enter your account name and password.');
    let r;
    try { r = await this.backend.signIn(name, pw); } catch (e) { throw this.explain(e); }
    this.begin(r);
  }
  signOut(problem = '') {
    this.unsub?.(); this.unsub = null;
    this.forget();
    this.backend?.setAuth(null);
    this.setStatus(this.backend ? 'out' : 'off', problem);
  }
  forget() { clearTimeout(this.retryT); this.account = null; this.remote = {}; this.queue = []; this.local.del(REMEMBER); }
  begin(r) {
    this.account = { key: r.key, name: r.name, kind: this.backend.kind };
    this.backend.setAuth(r.auth);
    try { this.local.set(REMEMBER, JSON.stringify({ key: r.key, name: r.name, kind: this.backend.kind, ...r.auth })); } catch { /* this device just won't remember it */ }
    this.setStatus('syncing');
    this.watch();
  }
  // An error from the accounts, as something to tell the player.
  explain(e) {
    if (e?.code === 'invalid_argument') return new Error(READ_ONLY);
    if (e?.code === 'quota_exceeded') return new Error('The game\'s online storage is full.');
    if (e?.code === 'refused') return new Error(e.message);
    if (e?.code === 'unavailable') return new Error(e.message && e.message !== UNREACHABLE ? e.message : 'Accounts can\'t be reached right now. Try again in a moment.');
    if (e instanceof Error && !e.code) return e;
    return new Error('Accounts can\'t be reached right now. Try again in a moment.');
  }

  // The saves this device kept before there was an account go into a new one, slot for slot.
  adoptDeviceSaves(key) {
    const p = acctPrefix(key, this.backend.kind);
    let n = 0;
    for (const slot of SLOTS) {
      const d = this.local.get(this.devicePrefix + slot), m = this.local.json(this.devicePrefix + slot + '_meta');
      if (!d || !m) continue;
      try { this.local.set(p + slot, d); this.local.set(p + slot + '_meta', JSON.stringify({ ...m, ver: m.ver || newVer() })); n++; } catch { /* no room: that one stays a device save */ }
    }
    return n;
  }

  // Follow the account's slots: a save made on another device shows up here soon after it is made.
  watch() {
    const key = this.account?.key;
    if (!key || !this.backend) return;
    this.unsub?.();
    let first = true;
    const timer = setTimeout(() => { if (first && this.account?.key === key) this.setStatus('offline', UNREACHABLE); }, 10000);
    this.unsub = this.backend.watch(key, (slots, fromCache) => {
      if (this.account?.key !== key) return;
      this.remote = slots;
      if (fromCache) { this.emit(); return; }
      const wasFirst = first;
      first = false; clearTimeout(timer);
      this.reconcile(wasFirst);
      if (!this.queue.length && !this.busy && ['syncing', 'offline'].includes(this.status)) this.setStatus('synced');
      this.pump();
      this.emit();
    }, (e) => {
      if (this.account?.key !== key) return;
      if (e?.code === 'unauthenticated') { clearTimeout(timer); this.signOut('Please sign in again.'); return; }
      if (this.backend.kind === 'db') clearTimeout(timer); // that listener is finished; the save program's is still asking
      this.setStatus('offline', UNREACHABLE);
    });
  }
  // Each slot: the newer copy wins. Downloads whenever the slots online show a newer one; uploads of what this device
  // has that is newer only on the first look (after that, every save here uploads itself).
  reconcile(first) {
    const key = this.account.key, p = this.prefix();
    for (const slot of SLOTS) {
      const lm = this.local.json(p + slot + '_meta'), r = this.remote[slot];
      if (r?.deleted) {
        if (lm && (lm.real || 0) <= (r.real || 0)) { this.local.del(p + slot); this.local.del(p + slot + '_meta'); }
        else if (lm && first) this.enqueue({ op: 'push', slot, key });
        continue;
      }
      if (r && lm?.ver && lm.ver === r.ver) continue;
      if (r && (!lm || (r.real || 0) >= (lm.real || 0))) this.enqueue({ op: 'down', slot, key });
      else if (lm && first) this.enqueue({ op: 'push', slot, key });
    }
  }
  // The newest record of a slot: { meta, remote } with remote true when the newer copy is only online so far
  // (null: the slot is empty).
  slotMeta(slot) {
    const lm = this.local.json(this.prefix() + slot + '_meta');
    const r = this.account ? this.remote[slot] : null;
    if (!r || (lm?.ver && r.ver === lm.ver)) return lm ? { meta: lm, remote: false } : null;
    if ((r.real || 0) < (lm?.real || 0)) return { meta: lm, remote: false };
    if (r.deleted || !r.meta) return null;
    return { meta: { ...r.meta, ver: r.ver }, remote: true };
  }

  // What game.js tells the account after it changed a slot on this device. A save given with data was too big for this
  // device's storage and goes up from memory; urgent: the page is being hidden or closed, so don't hold it back.
  saved(slot, { data, meta, urgent } = {}) { if (this.account) this.enqueue({ op: 'push', slot, key: this.account.key, data, meta, urgent }); }
  rotated() { if (this.account) this.enqueue({ op: 'rotate', slot: 'auto', key: this.account.key }); }
  deleted(slot) { if (this.account) this.enqueue({ op: 'del', slot, key: this.account.key, real: Date.now() }); }
  // Settle every change waiting to go up (for tests).
  async flush() {
    for (let i = 0; i < 200 && this.queue.length && !['offline', 'readonly'].includes(this.status); i++) { await this.pump(); if (this.busy || this.status === 'waiting') await wait(20); }
  }

  enqueue(o) {
    if (this.status === 'readonly' && o.op !== 'down') return;
    const last = this.queue[this.queue.length - 1];
    const same = (q) => q.op === o.op && q.slot === o.slot && q.key === o.key;
    if (o.op === 'down' && this.queue.some(same)) return;
    if (last && same(last) && o.op === 'push' && !this.busy) { if (o.data) Object.assign(last, { data: o.data, meta: o.meta }); last.urgent ||= o.urgent; }
    else this.queue.push(o);
    this.pump();
  }
  // The next change that may go now: the autosave waits out its gap (each save to the repository is a commit), and
  // whatever doesn't touch the autosaves may go ahead of it meanwhile.
  next() {
    const gap = this.backend?.autoGap || 0;
    const held = (q) => gap && q.op === 'push' && q.slot === 'auto' && !q.urgent && Date.now() - this.lastAuto < gap;
    if (!held(this.queue[0])) return { o: this.queue[0] };
    const i = this.queue.findIndex((q) => !String(q.slot).startsWith('auto') && q.op !== 'rotate');
    if (i >= 0) return { o: this.queue[i] };
    return { wait: this.lastAuto + gap - Date.now() };
  }
  async pump() {
    if (this.busy || !this.backend || !this.account) return;
    this.busy = true;
    clearTimeout(this.retryT);
    try {
      while (this.queue.length) {
        const { o, wait: w } = this.next();
        if (!o) { this.setStatus('waiting', ''); this.retryT = setTimeout(() => this.pump(), w + 50); return; }
        if (o.key !== this.account?.key) { this.queue.splice(this.queue.indexOf(o), 1); continue; }
        if (this.status !== 'readonly') this.setStatus('syncing', '');
        try {
          await this.run(o);
          this.queue.splice(this.queue.indexOf(o), 1);
          this.fails = 0;
        } catch (e) {
          if (e?.code === 'unauthenticated') { this.signOut('Please sign in again. Your saves are kept on this device until you do.'); return; }
          if (e?.code === 'invalid_argument' && o.op !== 'down') {
            // this viewer may read the page's data but not write it: saves stay on the device
            this.queue = this.queue.filter((q) => q.op === 'down');
            this.setStatus('readonly', READ_ONLY);
            continue;
          }
          if (e?.code === 'quota_exceeded') { this.queue.splice(this.queue.indexOf(o), 1); this.setStatus('full', 'The game\'s online storage is full. Your saves are kept on this device.'); continue; }
          if (e?.code === 'refused') { this.queue.splice(this.queue.indexOf(o), 1); this.setStatus('error', `A save could not go up: ${e.message} It is kept on this device.`); continue; }
          if (o.op === 'down' && !e?.code) { this.queue.splice(this.queue.indexOf(o), 1); continue; } // a save that can't be read here: it is fetched when you load it
          this.fails++;
          this.setStatus('offline', UNREACHABLE);
          this.retryT = setTimeout(() => this.pump(), Math.min(300000, 15000 * 2 ** Math.min(this.fails - 1, 5)));
          return;
        }
      }
      if (['syncing', 'waiting'].includes(this.status)) this.setStatus('synced');
    } finally { this.busy = false; }
  }
  async run(o) {
    if (o.op === 'push') return this.upload(o);
    if (o.op === 'rotate') return this.backend.rotate(o.key);
    if (o.op === 'del') return this.backend.del(o.key, o.slot, o.real);
    if (o.op === 'down') return this.download(o.key, o.slot);
  }
  async upload(o) {
    const p = this.prefix();
    let data = this.local.get(p + o.slot), meta = this.local.json(p + o.slot + '_meta');
    if (o.meta && (!meta || meta.ver !== o.meta.ver)) { data = o.data; meta = o.meta; } // saved while this device's storage was full
    if (!data || !meta) return;
    data = unpack(data); // (it goes up as JSON, gzipped, whatever this browser keeps)
    if (!meta.ver) {
      meta = { ...meta, ver: newVer() };
      try { this.local.set(p + o.slot + '_meta', JSON.stringify(meta)); } catch { /* it goes up all the same */ }
    }
    if (this.remote[o.slot]?.ver === meta.ver) return;
    if (o.slot === 'auto') this.lastAuto = Date.now();
    await this.backend.put(o.key, o.slot, await encodeCode(data), meta);
    this.remote = { ...this.remote, [o.slot]: { meta, ver: meta.ver, real: meta.real } };
  }
  // A slot's save from the account: { data, meta }, or null if the slot is empty.
  async fetch(slot, key = this.account?.key) {
    if (!key || !this.backend) throw new Error('You are not signed in.');
    const r = await this.backend.get(key, slot);
    if (!r) return null;
    // (a save packed for this browser's storage, game/localsave.js, if one ever went up that way)
    return { data: unpack(r.packed.startsWith(CODE_PREFIX) ? await decodeCode(r.packed) : r.packed), meta: r.meta };
  }
  // Bring a newer save down onto this device (best effort: when there is no room it stays online and is fetched when
  // it is loaded).
  async download(key, slot) {
    const r = await this.fetch(slot, key);
    if (!r || this.account?.key !== key) return r;
    const p = this.prefix(), lm = this.local.json(p + slot + '_meta');
    if (lm && (lm.real || 0) > (r.meta.real || 0)) return r; // this device saved there since
    try { this.local.set(p + slot, r.data); this.local.set(p + slot + '_meta', JSON.stringify(r.meta)); } catch { /* no room here */ }
    this.emit();
    return r;
  }
}
