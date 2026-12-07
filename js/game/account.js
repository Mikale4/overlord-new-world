// Accounts: a name and a password, kept online, so the same saves are there on every device you sign in from (your
// PC, then your phone). The online part is the page's own store on claude.ai (the `db` capability, reached through
// window.claude.use). Where the game runs without it (GitHub Pages, a copy saved to disk), there are no accounts and
// saves stay on the device, as they always have.
//
// A name can belong to one account only: names are compared without case or extra spaces, and the first to claim one
// keeps it (a short lease on the name's record while it is claimed, so two people taking it at once can't both win).
//
// How saves follow you: every save is written on this device first (a mirror of the account's slots in this
// browser, so nothing waits on the network and nothing is lost offline) and then uploaded. On signing in, and whenever
// another device saves, the newer copy of each slot wins: a newer one online is downloaded (or fetched when you load
// it), a newer one here is uploaded. A save is gzipped and split into parts small enough for the store's documents,
// and a slot only points at its parts once they are all written, so a save cut off halfway never breaks the last one.
//
// Basic protection, as asked: the password itself is never kept anywhere, only a salted PBKDF2 hash of it. Anyone
// who can read the page's data could read the hashes and the saves, and anyone who can change it could change them:
// fine for a game shared with a few friends, not for a password used anywhere else.
import { encodeCode, decodeCode, CODE_PREFIX } from './saveio.js';

export const SLOTS = ['auto', 'auto2', 'auto3', '1', '2', '3'];
const PART = 200000; // characters in one part: a document holds 256 KiB at most
const ITER = 20000;
export const REMEMBER = 'overlord_nw_account';
export const acctPrefix = (key) => `overlord_nw_a_${key}_`;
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
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// The account you are signed in to, and the work of keeping its saves the same everywhere.
// local: { get, json, set, del } over this browser's storage (game.js store); devicePrefix: where saves made without
// an account are kept on this device.
export class Cloud {
  constructor(local, { devicePrefix = 'overlord_nw_save_' } = {}) {
    this.local = local;
    this.devicePrefix = devicePrefix;
    this.db = null;
    this.user = null;
    // off: no accounts here · checking: looking for the store · out: signed out · syncing · synced ·
    // offline: signed in but the store can't be reached · readonly: signed in, but this viewer may not write
    this.status = 'off';
    this.problem = '';
    this.account = null; // { key, name }
    this.remote = {}; // slot -> that slot's record online
    this.queue = [];
    this.busy = false;
    this.fails = 0;
    this.listeners = new Set();
    this.unsub = null;
  }
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit() { for (const f of this.listeners) { try { f(this); } catch (e) { console.error(e); } } }
  setStatus(status, problem = '') {
    if (this.status === status && this.problem === problem) return;
    this.status = status; this.problem = problem; this.emit();
  }
  get available() { return !!this.db; }
  prefix() { return this.account ? acctPrefix(this.account.key) : this.devicePrefix; }

  // Find the store (only on claude.ai) and sign back in to the account this device remembers.
  async init(claude = typeof window !== 'undefined' ? window.claude : undefined) {
    if (typeof claude?.use !== 'function') { this.setStatus('off'); return; }
    this.setStatus('checking');
    let db = null;
    try { db = await claude.use('db'); } catch { db = null; }
    try { this.user = await claude.use('user'); } catch { this.user = null; }
    this.db = db;
    const kept = this.local.json(REMEMBER);
    if (!db) {
      // no store on this visit: an account this device remembers still plays from the saves kept here
      if (kept?.key) { this.account = { key: kept.key, name: kept.name }; this.setStatus('offline', UNREACHABLE); } else this.setStatus('off');
      return;
    }
    if (!kept?.key) { this.setStatus('out'); return; }
    this.account = { key: kept.key, name: kept.name };
    this.setStatus('syncing');
    try {
      const snap = await this.call(() => this.accountRef(kept.key).get());
      const a = snap.exists ? snap.data() : null;
      if (!a?.hash || a.hash !== kept.hash) { this.forget(); this.setStatus('out', 'You were signed out: that account\'s password was changed, or the account is gone.'); return; }
    } catch { this.setStatus('offline', UNREACHABLE); }
    this.watch();
  }
  // May this viewer write the page's data at all? false: no; true or null: as far as anyone has said.
  async canWrite() {
    try { const v = await this.user?.can?.('data.write'); return v === false ? false : true; } catch { return true; }
  }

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

  // Make an account. The name must be free; the saves already on this device come along into it.
  async create(name, pw) {
    if (!this.db) throw new Error('Accounts are not available here.');
    const bad = nameProblem(name) || passwordProblem(pw);
    if (bad) throw new Error(bad);
    if (await this.canWrite() === false) throw new Error(READ_ONLY);
    const key = keyFor(name), ref = this.accountRef(key);
    const taken = () => new Error(`The name "${String(name).trim()}" is taken. Pick another.`);
    let lease;
    try { lease = await this.call(() => ref.acquire({ holder: rand(8), ttlMs: 15000 })); } catch (e) { throw this.explain(e); }
    if (!lease.acquired) throw taken(); // someone is claiming it this very moment
    let snap;
    try { snap = await this.call(() => ref.get()); } catch (e) { throw this.explain(e); }
    if (snap.exists && snap.data()?.hash) throw taken();
    const salt = rand(16), hash = await hashPassword(pw, salt);
    const body = { name: String(name).trim(), salt, hash, iter: ITER, created: Date.now() };
    try { await this.call(() => ref.set(body)); } catch (e) { throw this.explain(e); }
    const moved = this.adoptDeviceSaves(key);
    this.begin({ key, name: body.name, hash });
    return { moved };
  }
  async signIn(name, pw) {
    if (!this.db) throw new Error('Accounts are not available here.');
    if (!String(name || '').trim() || !pw) throw new Error('Enter your account name and password.');
    const key = keyFor(name);
    if (!/^[a-z0-9_-]+$/.test(key)) throw new Error('There is no account with that name.');
    let snap;
    try { snap = await this.call(() => this.accountRef(key).get()); } catch (e) { throw this.explain(e); }
    const a = snap.exists ? snap.data() : null;
    if (!a?.hash) throw new Error('There is no account with that name.');
    const h = await hashPassword(pw, a.salt, a.iter || ITER);
    if (h !== a.hash) throw new Error('Wrong password.');
    this.begin({ key, name: a.name, hash: a.hash });
  }
  signOut() {
    this.unsub?.(); this.unsub = null;
    this.account = null; this.remote = {}; this.queue = [];
    this.forget();
    this.setStatus(this.db ? 'out' : 'off');
  }
  forget() { this.account = null; this.remote = {}; this.queue = []; this.local.del(REMEMBER); }
  begin(acct) {
    this.account = { key: acct.key, name: acct.name };
    try { this.local.set(REMEMBER, JSON.stringify(acct)); } catch { /* this device just won't remember it */ }
    this.setStatus('syncing');
    this.watch();
  }
  // A store error, as something to tell the player.
  explain(e) {
    if (e?.code === 'invalid_argument') return new Error(READ_ONLY);
    if (e?.code === 'quota_exceeded') return new Error('The game\'s online storage is full.');
    if (e instanceof Error && !e.code) return e;
    return new Error('Accounts can\'t be reached right now. Try again in a moment.');
  }

  // The saves this device kept before there was an account go into a new one, slot for slot.
  adoptDeviceSaves(key) {
    const p = acctPrefix(key);
    let n = 0;
    for (const slot of SLOTS) {
      const d = this.local.get(this.devicePrefix + slot), m = this.local.json(this.devicePrefix + slot + '_meta');
      if (!d || !m) continue;
      try { this.local.set(p + slot, d); this.local.set(p + slot + '_meta', JSON.stringify({ ...m, ver: m.ver || newVer() })); n++; } catch { /* no room: that one stays a device save */ }
    }
    return n;
  }

  // Follow the account's slots online, live: a save made on another device shows up here as it is made.
  watch() {
    const key = this.account?.key;
    if (!key || !this.db) return;
    this.unsub?.();
    let first = true;
    const timer = setTimeout(() => { if (first && this.account?.key === key) this.setStatus('offline', UNREACHABLE); }, 10000);
    this.unsub = this.slotsCol(key).onSnapshot((snap) => {
      if (this.account?.key !== key) return;
      this.remote = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
      if (snap.metadata?.fromCache) { this.emit(); return; }
      const wasFirst = first;
      first = false; clearTimeout(timer);
      this.reconcile(wasFirst);
      if (!this.queue.length && !this.busy && this.status !== 'readonly') this.setStatus('synced');
      this.emit();
    }, () => { clearTimeout(timer); if (this.account?.key === key) this.setStatus('offline', UNREACHABLE); });
  }
  // Each slot: the newer copy wins. Downloads whenever the store shows a newer one; uploads of what this device has
  // that the store lacks only on the first look (after that, every save here uploads itself).
  reconcile(first) {
    const key = this.account.key, p = acctPrefix(key);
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

  // What game.js tells the account after it changed a slot on this device.
  saved(slot, data, meta) { if (this.account) this.enqueue({ op: 'push', slot, key: this.account.key, data, meta }); }
  copied(from, to) { if (this.account) this.enqueue({ op: 'copy', slot: from, to, key: this.account.key }); }
  deleted(slot) { if (this.account) this.enqueue({ op: 'del', slot, key: this.account.key, real: Date.now() }); }
  // Settle every change waiting to go up (for tests, and before signing out on purpose).
  async flush() { while (this.queue.length && this.status !== 'offline' && this.status !== 'readonly') { await this.pump(); if (this.busy) await wait(50); } }

  enqueue(o) {
    if (this.status === 'readonly' && o.op !== 'down') return;
    const last = this.queue[this.queue.length - 1];
    const same = (q) => q.op === o.op && q.slot === o.slot && q.to === o.to && q.key === o.key;
    if (o.op === 'down' && this.queue.some(same)) return;
    if (last && same(last) && o.op !== 'del') { if (o.data) Object.assign(last, { data: o.data, meta: o.meta }); }
    else this.queue.push(o);
    this.pump();
  }
  async pump() {
    if (this.busy || !this.db) return;
    this.busy = true;
    clearTimeout(this.retryT);
    try {
      while (this.queue.length) {
        const o = this.queue[0];
        if (o.key !== this.account?.key) { this.queue.shift(); continue; }
        if (this.status !== 'readonly') this.setStatus('syncing', '');
        try {
          await this.run(o);
          this.queue.shift();
          this.fails = 0;
        } catch (e) {
          if (e?.code === 'invalid_argument' && o.op !== 'down') {
            // this viewer may read the page's data but not write it: saves stay on the device
            this.queue = this.queue.filter((q) => q.op === 'down');
            this.setStatus('readonly', READ_ONLY);
            continue;
          }
          if (e?.code === 'quota_exceeded') { this.queue.shift(); this.setStatus('full', 'The game\'s online storage is full. Your saves are kept on this device.'); continue; }
          if (o.op === 'down' && !e?.code) { this.queue.shift(); continue; } // a save that can't be read here: it is fetched when you load it
          this.fails++;
          this.setStatus('offline', UNREACHABLE);
          this.retryT = setTimeout(() => this.pump(), Math.min(300000, 15000 * 2 ** Math.min(this.fails - 1, 5)));
          return;
        }
      }
      if (this.status === 'syncing') this.setStatus('synced');
    } finally { this.busy = false; }
  }
  async run(o) {
    if (o.op === 'push') return this.upload(o);
    if (o.op === 'copy') return this.copyRemote(o.key, o.slot, o.to);
    if (o.op === 'del') return this.tombstone(o.key, o.slot, o.real);
    if (o.op === 'down') return this.download(o.key, o.slot);
  }
  async upload(o) {
    const p = acctPrefix(o.key);
    let data = this.local.get(p + o.slot), meta = this.local.json(p + o.slot + '_meta');
    if (o.meta && (!meta || meta.ver !== o.meta.ver)) { data = o.data; meta = o.meta; } // saved while this device's storage was full
    if (!data || !meta) return;
    if (!meta.ver) {
      meta = { ...meta, ver: newVer() };
      try { this.local.set(p + o.slot + '_meta', JSON.stringify(meta)); } catch { /* it goes up all the same */ }
    }
    const ref = this.slotRef(o.key, o.slot);
    const cur = await this.call(() => ref.get());
    const old = cur.exists ? cur.data() : null;
    if (old?.ver === meta.ver) return;
    const packed = await encodeCode(data);
    const n = Math.max(1, Math.ceil(packed.length / PART));
    for (let i = 0; i < n; i++) { const d = packed.slice(i * PART, (i + 1) * PART); await this.call(() => this.partRef(o.key, meta.ver, i).set({ d })); }
    await this.call(() => ref.set({ meta, ver: meta.ver, n, real: meta.real || Date.now(), size: data.length }));
    await this.collect(o.key, old);
  }
  async copyRemote(key, from, to) {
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
  async tombstone(key, slot, real) {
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
  // A slot's save from the store: { data, meta }, or null if the slot is empty.
  async fetch(slot, key = this.account?.key) {
    if (!key || !this.db) throw new Error('You are not signed in.');
    for (let tries = 0; tries < 3; tries++) {
      const s = await this.call(() => this.slotRef(key, slot).get());
      const b = s.exists ? s.data() : null;
      if (!b || b.deleted || !b.n) return null;
      const parts = await Promise.all(Array.from({ length: b.n }, (_, i) => this.call(() => this.partRef(key, b.ver, i).get())));
      if (parts.some((x) => !x.exists)) continue; // saved over while it was being read: read it again
      const packed = parts.map((x) => x.data().d).join('');
      const data = packed.startsWith(CODE_PREFIX) ? await decodeCode(packed) : packed;
      return { data, meta: { ...b.meta, ver: b.ver } };
    }
    throw new Error('That save kept changing while it was being read. Try again.');
  }
  // Bring a newer save down onto this device (best effort: when there is no room it stays online and is fetched when
  // it is loaded).
  async download(key, slot) {
    const r = await this.fetch(slot, key);
    if (!r || this.account?.key !== key) return r;
    const p = acctPrefix(key), lm = this.local.json(p + slot + '_meta');
    if (lm && (lm.real || 0) > (r.meta.real || 0)) return r; // this device saved there since
    try { this.local.set(p + slot, r.data); this.local.set(p + slot + '_meta', JSON.stringify(r.meta)); } catch { /* no room here */ }
    this.emit();
    return r;
  }
}
