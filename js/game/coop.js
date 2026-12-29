import * as LS from './localsave.js';
import { claimWorld, checkpoint } from './worldsession.js';
import { member, resumeWorld } from './worldresume.js';
import { servants, takeWorld } from './coopoff.js';
import { hellsingOnline } from '../sim/hellsing.js';
import { sorcerersOnline } from '../sim/jujutsu.js';
// Co-op worlds: up to ten players in one world, each with their own character (docs/ONLINE.md).
//
// How it runs: the player who opens the world is its host. Their game runs the world as in solo (the clock, the
// story, the people's days, the markets) and the others' games follow it; every player's game runs their own
// character, party and everything else of theirs. Players connect straight to the host (net/link.js); the host
// passes on what each sends.
//
// What travels:
//   where each player is (10 times a second): their place, the way they face, what they are doing, their party
//     following them, and (when it changes) what they look like and wear. Everyone sees everyone on the same map.
//   the world (once a second): the pieces of the shared world that changed (game/coopsync.js), the host's to
//     everyone, a guest's (what its player did to the world) to the host, who takes them in and passes them on.
//   the clock: the host's, with every message. In a co-op world only unanimous shared sleep skips time:
//     sleeping, travel, crafting and the rest happen at once (Game.advanceTime).
//   chat.
//
// Saves: every player keeps their own copy of each co-op world they play (slot coop_<world id>): their character,
// and the world as they last saw it. Any saved member can host under the same code. The world keeps each member's
// latest character too, so it follows them to another device (game/coopkeep.js).
import * as L from '../net/link.js';
import { CoopNPC } from './coopnpc.js';
import { CoopSleep } from './coopsleep.js';
import { meetRudeus, quagmire } from '../cine/scenes/quagmire.js';
import { roadside, meetHellsing } from '../cine/scenes/hunter.js';
import { TempestIntro, PairIntro } from './cooptempest.js';
import { meetSorcerers } from './rivals.js';
import { CoopFrieren } from './coopfrieren.js';
import * as CS from './coopsync.js';
const { SEP } = CS;
import { THREE } from '../render/renderer.js';
import { modelForChar, lookForChar } from './entities.js';
import { outAsDragon } from '../rpg/wyrmform.js';
import { animate, disposeModel, presetModel } from '../render/models.js';
import { fitGel } from './gelfit.js';
import { SEAT as HR_SEAT, scaleOf as horseScale, VARIANT_KIND, HORSES } from '../rpg/horses.js';
import { horseTrail } from './horsefx.js';
import { keyFor } from './account.js';
import { ownedFlags } from '../rpg/owned.js';
import * as CH from '../rpg/character.js';
import { CoopParty } from './coopparty.js';
import { CoopBattle } from './coopbattle.js';
import { CoopDeath } from './coopdeath.js';
import { CoopPvp } from './cooppvp.js';
import { CoopMonsters } from './coopmon.js';
import { CoopStory } from './coopstory.js';
import { CoopVote } from './coopvote.js';
import { CoopAway } from './coopaway.js';
import { CoopHire } from './coophire.js';
import { canRecall, recall } from './pursuit.js';
import { CoopGuild } from './coopguild.js';
import { CoopTrade } from './cooptrade.js';
import { CoopWanted } from './coopwanted.js';
import { CoopKeep, openKept, whoOf, chooseKept, newerKept, pickKept, keptAll, seenKept, putKept, goneOf, mergeGone, record } from './coopkeep.js';
import { noteWorld } from './worldindex.js';
import { PREVIEW } from '../data/overhaul.js';

export const MAX_MEMBERS = 10;
const AV_EVERY = 0.1, SYNC_EVERY = 1, CHAT_MAX = 60;
// A heartbeat on a timer of its own (it goes on while a tab is in the background, where frames stop): a link that
// has said nothing for SILENT ms is taken for gone (a browser closed, a phone asleep, a dropped connection: WebRTC
// itself can take minutes to notice).
const BEAT_EVERY = 2000, SILENT = 30000;
const ME_KEY = 'overlord_nw_coop_me';
const ALONE = 'This is a preview: it plays alone. Online worlds open from the game itself.';

// (saves are kept packed: game/localsave.js)
const store = {
  get: LS.get,
  set: (k, v) => { try { LS.set(k, v); return true; } catch { return false; } },
  json: LS.json,
};
// What the save service would turn down in a world's checkpoint (server/worker.js SharedWorld), in words: '' if nothing.
export const badCheckpoint = (cp, me) => !/^[A-Z0-9]{5}$/.test(cp?.code || '') ? `its code (${cp?.code || 'none'}) cannot be read`
  : !Array.isArray(cp.members) ? 'it has no list of members'
  : cp.members.length > MAX_MEMBERS ? `it has more than ${MAX_MEMBERS} members`
  : !cp.members.some((m) => m.key === me) ? 'you are not on its list of members'
  : !cp.members.some((m) => m.key === cp.founder) ? 'the one who made it is not on its list of members' : '';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').trim().slice(0, n);
const uid = () => Date.now().toString(36) + Math.floor(Math.random() * 1e9).toString(36);

// What another player's game needs to draw a character: no pack, no skills, no numbers it doesn't show.
export function charSig(c) {
  if (!c) return null;
  const equip = {};
  for (const s of ['main', 'off', 'body', 'head', 'cloak', 'acc1', 'acc2']) if (c.equip?.[s]) equip[s] = c.equip[s];
  const lvl = Object.values(c.classes || {}).reduce((a, b) => a + b, 0);
  return { id: c.id, name: c.name, race: c.race, sex: c.sex, look: c.look || {}, equip, classes: c.classes || {}, preset: c.preset || null, ...(c.guest ? { guest: c.guest } : {}), form: c.form || null, monster: c.monster || null, beast: !!c.beast, lvl: c.asIs?.lvl || lvl, ...(c.drawn ? { drawn: c.drawn } : {}), ...(c.element ? { element: c.element } : {}), ...(outAsDragon(c) ? { dragonOut: 1 } : {}) };
}

export class Coop {
  constructor(g) {
    this.g = g;
    this.role = null; // 'host' or 'guest' while you are in a co-op world online
    this.players = new Map(); // pid -> { pid, key, name, av, char, model, fol: Map, label }
    this.chat = [];
    this.v = new THREE.Vector3();
    this.avT = 0; this.syncT = 0;
    this.handlers = new Map(); // what a message from another player (send) of each kind does: kind -> fn(fromKey, m)
    this.listeners = []; // [kind, fn]: what happens here ('left': a player has gone; 'reset': you are offline now)
    this.npcMotion = new CoopNPC(g,this);
    this.sleep = new CoopSleep(g,this);
    this.frieren = new CoopFrieren(g, this);
    this.rimuru = new CoopFrieren(g,this,'rimuru');
    this.trap_trick = new CoopFrieren(g, this, 'trap_trick');
    this.rudeus = new CoopFrieren(g,this,'rudeus');
    this.hellsing = new CoopFrieren(g, this, 'hellsing');
    this.gojo = new CoopFrieren(g, this, 'gojo'); this.sukuna = new CoopFrieren(g, this, 'sukuna');
    this.tempestIntro=new TempestIntro(g,this);
    this.greyratIntro=new TempestIntro(g,this,'rudeus',quagmire,meetRudeus,'metGreyrat');
    this.hunterIntro = new TempestIntro(g, this, 'hellsing', roadside, meetHellsing, 'metHellsing');
    this.pairIntro = new PairIntro(g, this, meetSorcerers);
    this.party = new CoopParty(g, this); // parties between players (game/coopparty.js)
    this.battle = new CoopBattle(g, this); // battles together (game/coopbattle.js)
    this.death = new CoopDeath(g, this); // falling, being raised, the pouch and the try for your gear (game/coopdeath.js)
    this.pvp = new CoopPvp(g, this); // fighting other players (game/cooppvp.js)
    this.mon = new CoopMonsters(g, this); // the wild's monsters, shared between players (game/coopmon.js)
    this.story = new CoopStory(g, this); // the story's events, for whichever player is there (game/coopstory.js)
    this.vote = new CoopVote(g, this); // the host's asks and the members' votes, the dawns kept (game/coopvote.js)
    this.away = new CoopAway(g, this); // what members' characters do while their players are offline (game/coopaway.js)
    this.hire = new CoopHire(g, this); // commissions between players, and of characters whose players are away (game/coophire.js)
    this.guild = new CoopGuild(g, this); // players in each other's guilds and lairs (game/coopguild.js)
    this.trade = new CoopTrade(g, this);
    this.wanted = new CoopWanted(g, this); // players on the wanted posters, and the hunts for them (game/coopwanted.js)
    this.keep = new CoopKeep(g, this); // each member's character, kept by the world for their other devices (game/coopkeep.js)
    globalThis.window?.addEventListener?.('online', () => { this.offNext = performance.now() + 3000; setTimeout(() => this.sendOffline(), 3000); });
    this.on('say', (from, m) => { const text = clean(m.text, 200); if (text) this.chatLine({ from: `${this.nameOf(from)} (to you)`, text }); });
  }
  get online() { return !!this.role; }
  get host() { return this.role === 'host'; }
  get guest() { return this.role === 'guest'; }
  // a co-op world's save, playing online or not (its rules hold either way: solo rest never skips time)
  get world() { return this.g.S?.coop || null; }

  // ------------------------------------------------------------------ who you are
  // Signed in, your account's name; otherwise a name you give, kept on this device.
  me() {
    const a = this.g.cloud?.account;
    if (a?.name) return { key: 'a:' + keyFor(a.name), name: a.name };
    const m = store.json(ME_KEY);
    return m?.key && m.name ? m : null;
  }
  setName(name) {
    const n = clean(name, 20);
    if (n.length < 2) throw new Error('A name needs at least 2 characters.');
    const was = store.json(ME_KEY);
    const m = { key: was?.key || 'd:' + uid(), name: n };
    store.set(ME_KEY, JSON.stringify(m));
    return m;
  }

  // ------------------------------------------------------------------ the worlds you have
  // Your co-op worlds on this device: { id, name, meta } from their saves (Game.coopSlot).
  worlds() {
    const P = this.g.savePrefix(), out = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k.startsWith(P + 'coop_') || !k.endsWith('_meta')) continue;
        const meta = store.json(k);
        if (meta?.coop) out.push({ id: meta.coop.id, name: meta.coop.name, meta });
      }
    } catch { /* no storage */ }
    return out.sort((a, b) => (b.meta.real || 0) - (a.meta.real || 0));
  }
  // (Online, Delete) This device's save of a world, gone; or the deletions laid over it (game/coopkeep.js mergeGone).
  forgetSave(id) { const P = this.g.savePrefix(); LS.del(P + 'coop_' + id); LS.del(P + 'coop_' + id + '_meta'); }
  goneFromSave(id, gone) {
    const P = this.g.savePrefix(), S = store.json(P + 'coop_' + id);
    if (S && mergeGone(S, gone)) store.set(P + 'coop_' + id, JSON.stringify(S));
  }
  savedWorld(id) {
    const P = this.g.savePrefix();
    const S = store.json(P + 'coop_' + id);
    return S && resumeWorld(S, this.me()?.key, localStorage, store.json);
  }
  // ------------------------------------------------------------------ one of your own worlds, with no connection
  // (docs/ONLINE.md "Play offline") A world you made can be played from this device's copy while nothing can be reached.
  // The copy is marked, in its own save (S.coop.off = { at, t, solo, mine }: since when, and at what time of the world, it
  // holds progress the server has not, and who served you then: coopoff.js); the mark goes once that progress is up there. A session that loses the server
  // while hosting is marked the same way (saveFailed), without `solo`.
  mine(S) { const k = this.me()?.key; return !!k && S?.coop?.founder === k && member(S.coop, k); }
  // The world you are playing offline now, or null.
  get offline() { return !this.role && this.world?.off ? this.world : null; }
  markOff(S = this.g.S, solo = false) {
    const W = S?.coop;
    if (!W) return;
    W.off ||= { at: Date.now(), t: S.t, mine: servants(S) };
    if (solo) W.off.solo = 1;
  }
  // (a copy on this device that is not being played: its mark set or taken off)
  markSaved(id, on) {
    const P = this.g.savePrefix() + 'coop_' + id, S = store.json(P), meta = store.json(P + '_meta');
    if (!S?.coop) return;
    if (on) this.markOff(S); else delete S.coop.off;
    if (!store.set(P, JSON.stringify(S))) return;
    if (meta?.coop) { if (on) meta.coop.off = 1; else delete meta.coop.off; store.set(P + '_meta', JSON.stringify(meta)); }
  }
  // Open the copy: as it was saved, hosted by nobody. False if it can't be.
  playOffline(id) {
    const g = this.g, S = this.savedWorld(id);
    if (PREVIEW || !this.mine(S)) return false;
    this.markOff(S, true);
    if (g.loadState(S) === false) return false;
    g.save(g.coopSlot(), true);
    this.offNext = performance.now() + 20000; this.offTold = this.offHeld = null;
    return true;
  }
  // From playing offline to hosting, where you stand: the server's hold on the world taken, and your copy sent up in
  // place of what it kept, unless someone else has saved the world since (worldsession.js standing). Resolves with
  // null once it is open; { active } when someone is playing it; { ask, … } when you must choose which to keep
  // (choice: your answer). Throws when nothing can be reached, and you play on as you were.
  async goOnline(choice = null) {
    const g = this.g, S = g.S;
    if (!this.offline || this.going) return null;
    this.going = true;
    let session = null;
    try {
      await this.finishing;
      session = await claimWorld(g, S, this.edits(), { live: true, choice });
      if (session?.active || session?.ask) return session;
      if (g.S !== S || this.role) { await session?.release(); return null; }
      await this.openHost(session);
      return null;
    } catch (e) {
      session?.release?.().catch(() => {});
      throw e;
    } finally { this.going = false; }
  }
  // While you play offline: every so often, and as soon as the browser says the connection is back, whether the world
  // can go online again (only while you are walking about, with nothing open). Someone else's version, or someone
  // playing it now, is said once: what to do about it is yours to choose (the bar at the top: ui/coopui.js).
  tickOffline() {
    const g = this.g, now = performance.now();
    if (!(now > (this.offNext ??= now + 20000)) || this.going) return;
    this.offNext = now + 5000;
    if (globalThis.navigator?.onLine === false || !g.cloud?.account || !this.world.founder.startsWith('a:')) return;
    if (g.mode !== 'explore' || g.tomb || g.court || g.stage || g.scenes?.active || g.ui?.modal) return;
    if (this.offTold === 'ask') return;
    this.offNext = now + (this.offTold ? 120000 : 45000);
    this.goOnline().then((r) => {
      // (the server may still hold the world for this device's own last session, for up to 45 seconds: not said yet)
      const held = r?.active && !(now - (this.offHeld ??= now) > 50000);
      if (!r?.active) this.offHeld = null;
      const say = r?.ask ? 'ask' : r?.active && !held ? 'active' : null;
      if (!say || this.offTold === say || !this.offline) return;
      this.offTold = say;
      g.ui.toast?.(say === 'ask' ? `You are back online, but someone else played ${this.world.name} while you were offline. Press "Playing offline" to choose which version to keep.`
        : `You are back online, and someone else is playing ${this.world.name} right now. Press "Playing offline" to join them.`, 12000);
    }).catch((e) => console.info('Still offline:', e?.message || e));
  }
  // At the title screen, back online: the progress of worlds you played offline goes up without your opening them.
  // One that someone is playing, or has saved since, is left for you (Play asks).
  sendOffline() {
    const g = this.g, key = this.me()?.key;
    if (PREVIEW || this.sending || this.role || g.S || !g.cloud?.account || !key || globalThis.navigator?.onLine === false) return null;
    const todo = this.worlds().filter((w) => w.meta.coop.off && w.meta.coop.founder === key);
    if (!todo.length) return null;
    this.sending = true;
    const was = this.finishing;
    return (this.finishing = (async () => {
      await was;
      for (const w of todo) {
        if (g.S || this.role) break;
        const S = this.savedWorld(w.id);
        if (!S?.coop.off || !S.coop.persistent) continue;
        const s = await claimWorld(g, S, undefined, { real: this.savedReal(w.id) });
        if (!s || s.active || s.ask) continue;
        if (!s.ours) { await s.release(); continue; }
        await s.finish(checkpoint(S));
        if (g.S?.coop?.id === w.id) continue; // (opened meanwhile: that game sends its own)
        this.markSaved(w.id, false);
        g.ui?.toast?.(`Back online: what you did offline in ${w.name} is saved online now.`, 7000);
      }
    })().catch((e) => console.info('Offline progress waits:', e?.message || e)).finally(() => { this.sending = false; }));
  }

  // A new co-op world: made as a new game is (Game.newGame), then opened for others.
  newWorld(name) {
    const me = this.me();
    return { id: uid(), name: clean(name, 32) || 'A co-op world', made: Date.now(), founder: me.key, members: [{ key: me.key, name: me.name }] };
  }

  // ------------------------------------------------------------------ hosting
  // Open the world you are playing (a co-op world's save) for the other members.
  canRecallClem() { return this.host && canRecall(this.g.S, this.meKey); }
  recallClem() {
    if (!this.host || !recall(this.g.S, this.meKey)) return false;
    this.syncNow();
    this.g.save(this.g.coopSlot(), true);
    return true;
  }
  async openHost(session = null) {
    if (PREVIEW) throw new Error(ALONE);
    const g = this.g, W = this.world, me = this.me();
    if (!W || !me) throw new Error('Not a co-op world.');
    if (!member(W, me.key)) throw new Error('Join this world by invitation first.');
    this.reset();
    this.role = 'host'; this.meKey = me.key; this.meName = me.name; this.worldId = W.id;
    this.frieren.snapshot(g.S); this.rimuru?.snapshot(g.S); this.trap_trick?.snapshot(g.S); this.rudeus?.snapshot(g.S); this.hellsing?.snapshot(g.S); this.gojo?.snapshot(g.S); this.sukuna?.snapshot(g.S);
    this.conns = new Map();
    const own = W.code && L.validCode(W.code), code = own ? W.code : L.makeCode();
    let h;
    try { h = await L.host(code, (c) => this.hostConn(c), { keep: own }); } catch (e) {
      this.role = null;
      // (a world runs in one place at a time: its code taken means someone has it open)
      if (e.inUse) throw new Error(`This world is open already: someone is hosting it under its code ${code}. Join it with that code instead. (If you just closed it yourself, wait a minute and try again.)`);
      throw e;
    }
    if (this.role !== 'host') { h.close(); return null; }
    this.link = h; this.code = h.code; W.code = h.code;
    try {
      if (!session && !W.persistent) session = await claimWorld(g, g.S, this.edits());
      if (session?.active || (W.persistent && !session)) throw new Error('Use Play to resume the shared world.');
      if (this.link !== h) { await session?.release(); return null; }
    } catch (e) {
      h.close(); this.reset(); throw e;
    }
    this.session = session;
    if (!session) { delete W.off; g.ui.toast?.("Local world. Progress only syncs while connected.", 6000); }
    else this.noteWorld(); // (on your account's list of shared worlds, for your other devices: game/worldindex.js)
    hellsingOnline(g.S, W.founder === me.key); // (a world made before him: sim/hellsing.js)
    sorcerersOnline(g.S, W.founder === me.key); // (and before Gojo and Sukuna: sim/jujutsu.js)
    this.ready = true;
    if (session) {
      this.stopPublishing();
      this.savedAt = Date.now();
      this.publishTimer = setInterval(() => this.publishWorld(), 10000);
      // (going into the background, and coming back: a save at once, or the hold taken again that ran out meanwhile)
      this.onHidden = () => this.publishWorld();
      document.addEventListener('visibilitychange', this.onHidden);
    }
    for (const p of this.conns.values()) if (p.hello) this.hostGot(p, p.hello);
    this.beatT = setInterval(() => this.beat(), BEAT_EVERY);
    L.Dir.host(h.code, () => (this.role === 'host' ? { name: W.name, host: me.name, n: 1 + this.conns.size, day: Math.floor(g.S.t / 86400) + 1, open: true } : null));
    this.guild.tick();
    this.base = CS.index(g.S, this.edits());
    g.save?.(g.coopSlot(), true);
    if (W.off) this.publishWorld(); // (played offline: what you did goes up at once)
    this.sys(`Your world is open. Its code is ${h.code}: give it to the friends you want in.`);
    g.ui.coopChanged?.();
    return h.code;
  }
  hostConn(c) {
    if (!this.host || !this.conns) { c.close(); return; }
    const P = { conn: c, ok: false, key: null, name: '?' };
    this.conns.set(c.peer, P);
    P.heard = performance.now();
    c.onData = (m) => { P.heard = performance.now(); try { this.hostGot(P, m); } catch (e) { console.error(e); } };
    c.onClose = () => this.gone(P);
  }
  hostGot(P, m) {
    const g = this.g, S = g.S, W = this.world;
    if (m.t === 'bye') { P.conn.close(); return; } // (they leave, and all they sent before it is here: link.js finish)
    if (!S || !W) return;
    if (m.t === 'hello') {
      if (!this.ready) { P.hello = m; return; }
      delete P.hello;
      if (m.v !== L.VERSION) return this.deny(P, 'That world is on a different version of the game. Reload the page (Ctrl+F5) and try again.');
      const key = clean(m.who?.key, 60), name = clean(m.who?.name, 20) || 'Someone';
      if (!key) return this.deny(P, 'Your name could not be read.');
      if (key === this.meKey || [...this.conns.values()].some((o) => o !== P && o.key === key && o.ok)) return this.deny(P, `${name} is already in this world.`);
      Object.assign(P, { key, name });
      const member = W.members.some((x) => x.key === key);
      if (!member && W.members.length >= MAX_MEMBERS) return this.deny(P, `This world has its ${MAX_MEMBERS} members already.`);
      if (member) return this.welcome(P);
      P.waiting = true;
      c_send(P, { t: 'wait', text: `Waiting for ${this.meName} to let you in…` });
      g.ui.coopAsk?.(name, (yes) => {
        if (!this.conns?.has(P.conn.peer) || !P.waiting) return;
        P.waiting = false;
        if (!yes) return this.deny(P, `${this.meName} didn't let you in.`);
        if (!W.members.some((x) => x.key === key)) W.members.push({ key, name });
        this.welcome(P);
      });
      return;
    }
    if (!P.ok) return;
    if (m.t === 'keep') { this.keep.got(P, m.r); return; }
    if (m.t === 'av') { P.av = m.a; if (m.a?.c) P.char = m.a.c; return; }
    if (m.t === 'ws' && m.d) { this.take(m.d, P); return; }
    if (m.t === 'to' && m.m && typeof m.m === 'object') { this.relay(P, m.to, m.m); return; }
  }
  deny(P, why) { c_send(P, { t: 'deny', why }); setTimeout(() => P.conn.close(), 400); this.conns.delete(P.conn.peer); }
  // The world goes up to the save service every 10 seconds while you host it (game/worldsession.js). A save that does
  // not go through does not end the world: it is tried again on the next tick, and a hold on the world that ran out
  // (a tab in the background, a phone asleep, an answer that never came back) is taken again, when nobody else has
  // saved the world since. Only a world someone else saved meanwhile, or one you can no longer save (not a member,
  // signed out), closes, and says why.
  async publishWorld() {
    const session = this.session;
    if (!session || !this.ready || this.publishing) return;
    this.publishing = true;
    try {
      if (this.lapsed && !(await this.renewWorld(session))) return;
      if (session !== this.session) return;
      const cp = checkpoint(this.g.S, this.edits());
      try { await session.save(cp); } catch (e) { this.saveFailed(session, cp, e); return; }
      if (session !== this.session) return;
      const was = this.saveTrouble;
      this.saveTrouble = null; this.landed = null; this.savedAt = Date.now();
      const W = this.world, off = W?.off;
      if (off) { delete W.off; this.g.save?.(this.g.coopSlot(), true); }
      if (off?.solo) this.g.ui.toast?.(`You are online again: what you did offline in ${W.name} is saved online, and friends can join.`, 8000);
      else if (was?.warned) this.g.ui.toast?.('The world is saving to the server again.', 5000);
    } catch (e) { console.error(e); } finally { this.publishing = false; }
  }
  saveFailed(session, cp, e) {
    if (session !== this.session) return;
    const st = e?.status;
    if (st === 401 || st === 403) { this.dropWorld(session, e.message); return; }
    this.markOff(); // (until one goes through, this device's copy is ahead of the server's)
    if (st === 409) this.lapsed = true; // (turned down: the hold ran out, or a save before this one landed unanswered)
    else if (!st || st >= 500 || st === 429) (this.landed ||= new Set()).add(cp.time); // (no answer: it may have landed)
    const bad = st === 400 ? badCheckpoint(cp, this.meKey) : '';
    this.troubled(st === 409 ? 'the server\'s hold on it ran out (a tab in the background or a phone asleep does that); taking it back.'
      : bad ? `the server turns its save down: ${bad}.` : (e?.message || 'the save service did not answer.'));
  }
  async renewWorld(session) {
    let r;
    try { r = await session.renew(this.landed); } catch (e) {
      if (e?.status === 401 || e?.status === 403) this.dropWorld(session, e.message);
      else this.troubled(e?.message || 'the save service did not answer.');
      return false;
    }
    if (session !== this.session) return false;
    if (r === 'ok') { this.lapsed = false; this.landed = null; return true; }
    if (r === 'taken') { this.dropWorld(session, 'Someone else saved this world while this one could not reach the server. ' + (this.mine(this.g.S) ? 'Press Play to choose which version to keep.' : 'Rejoin to play on from the newest save.')); return false; }
    if (r === 'busy') {
      this.troubled('the server still holds the world for this session from before; it lets go within a minute.');
      if (Date.now() - this.saveTrouble.since > 180000) this.dropWorld(session, 'The server has held this world for someone else for minutes now. Rejoin to play with them.');
    }
    return false;
  }
  // (saves failing: said once they have failed for a while, then every two minutes, never by sending you out)
  troubled(why) {
    const now = Date.now(), T = (this.saveTrouble ||= { since: now, warned: 0 });
    if (now - T.since < 25000 || now - T.warned < 120000) return;
    T.warned = now;
    const min = Math.floor((now - T.since) / 60000);
    this.g.ui.toast?.(`The world has not saved to the server for ${min ? `${min} min` : 'half a minute'}: ${why} It keeps trying while you play.`, 9000);
  }
  dropWorld(session, why) {
    if (session !== this.session) return;
    this.session = null;
    this.stopPublishing();
    this.g.coopQuit();
    this.g.ui.openCoop('World save interrupted. Rejoin before continuing. ' + why);
  }
  stopPublishing() {
    clearInterval(this.publishTimer); this.publishTimer = null;
    if (this.onHidden) document.removeEventListener('visibilitychange', this.onHidden);
    this.onHidden = null; this.lapsed = false; this.landed = null; this.saveTrouble = null;
  }
  welcome(P) {
    this.publishWorld();
    P.ok = true;
    this.g.save(this.g.coopSlot(), true);
    const g = this.g, S = g.S, W = this.world;
    c_send(P, { t: 'welcome', world: { id: W.id, name: W.name, founder: W.founder, persistent: !!W.persistent, members: W.members, code: this.code }, time: S.t, scale: this.timeScale(), share: CS.whole(S, this.edits()), hostName: this.meName, kept: this.keep.forWelcome(P.key), gone: goneOf(S) });
    this.say({ sys: `${P.name} has come into the world.` });
    this.send('*', { k: 'members', members: W.members }); // (a new member: everyone's list of the members has them)
    g.ui.coopChanged?.();
  }
  gone(P) {
    if (!this.conns?.has(P.conn.peer)) return;
    this.conns.delete(P.conn.peer);
    this.dropPlayer(P.conn.peer);
    if (P.ok) { this.say({ sys: `${P.name} has left the world.` }); this.toAll({ t: 'left', key: P.key }); this.emit('left', P.key); }
    this.g.ui.coopChanged?.();
  }

  // ------------------------------------------------------------------ joining
  // Come into a world by its code. ask(kind, data) is the interface's: 'wait' (the host is asked to let you in),
  // 'create' (no character of yours in this world yet: make one, then call back with the new game's settings).
  async join(code, ui) {
    if (PREVIEW) throw new Error(ALONE);
    const g = this.g, me = this.me();
    if (!me) throw new Error('Choose a name first.');
    this.reset();
    const c = await L.join(code, { who: me.name });
    if (ui?.cancelled?.()) { c.close(); return null; }
    this.pending = null;
    this.role = 'guest'; this.conn = c; this.code = code; this.meKey = me.key; this.meName = me.name; this.ui = ui; this.setAside = null;
    this.heard = performance.now();
    c.onData = (m) => { this.heard = performance.now(); try { this.guestGot(m); } catch (e) { console.error(e); } };
    this.beatT = setInterval(() => this.beat(), BEAT_EVERY);
    c.onClose = () => this.lost();
    c.send({ t: 'hello', v: L.VERSION, who: me });
    return c;
  }
  guestGot(m) {
    const g = this.g;
    if (m.t === 'deny') { this.ui?.denied?.(m.why); this.leave(true); return; }
    if (m.t === 'wait') { this.ui?.waiting?.(m.text); return; }
    if (m.t === 'welcome') { this.welcomed(m); return; }
    if (m.t === 'closed') { this.lost(m.why || 'The host closed the world.'); return; }
    // A first-time visitor may spend minutes in character creation. Keep the
    // welcome snapshot current until the character actually enters the world.
    if (!this.ready && this.pending) {
      const w = this.pending;
      if (Number.isFinite(m.time)) w.time = m.time;
      if (m.t === 'reworld') w.share = m.share;
      if (m.t === 'ws' && m.d) {
        Object.assign(w.share.set, m.d.set);
        for (const path of m.d.del || []) delete w.share.set[path];
      }
      if (m.t === 'from' && m.m?.k === 'members') w.world.members = m.m.members;
      return;
    }
    if (!g.S || !this.ready) return;
    if (m.t === 'avs') { this.clock(m.time); this.gotAvatars(m.list); return; }
    if (m.t === 'tk') { this.clock(m.time); return; }
    if (m.t === 'ws' && m.d) { this.take(m.d); return; }
    if (m.t === 'reworld') { this.clock(m.time, true); CS.applyWhole(g.S, m.share); this.frieren.reconcile(g.S); this.rimuru?.reconcile(g.S); this.trap_trick?.reconcile(g.S); this.rudeus?.reconcile(g.S); this.hellsing?.reconcile(g.S); this.gojo?.reconcile(g.S); this.sukuna?.reconcile(g.S); g.coopRebuild(); this.base = CS.index(g.S, this.edits()); return; }
    if (m.t === 'chat') { this.chatLine(m.c); return; }
    if (m.t === 'from' && m.m) { this.got(m.from, m.m); return; }
    if (m.t === 'left') { this.emit('left', m.key); return; }
  }
  // The host let you in: your character in this world (saved on this device, or kept for you by the world), or a new
  // one made now.
  welcomed(m) {
    const g = this.g, W = m.world;
    const local = this.savedWorld(W.id);
    if ((this.ui?.expectedId && this.ui.expectedId !== W.id) || !W.founder || !member(W, this.meKey) || (local && local.coop?.founder !== W.founder)) {
      this.lost('This connection does not match the saved world creator.');
      return;
    }
    this.hostName = m.hostName; this.code = W.code || this.code;
    this.pending = m;
    // You chose a character to bring (Online, Join a world), or chose "Make a new one", but you already have one in
    // this world: which to play, asked once (not first which of your kept ones). The one set aside is kept by the
    // world with your other characters there (Online, Play as: game/coopkeep.js), and any save a brought character
    // came from stays as it is.
    const bring = this.ui?.visitor, fresh = !bring && !!this.ui?.fresh;
    // (the one you have is its newest save, this device's or the world's: an old copy here must not be played, or set
    // aside, as if it were the newest, which wrote over what was played since on another device)
    const pick = bring || fresh ? (local ? newerKept(local, m.kept, W, this.savedReal(W.id)) : chooseKept(null, m.kept, W, 0, () => true)) : this.mineOf(local, m), kept = pick?.S || null;
    const was = kept && keptAll(m.kept).find((c) => c.who === whoOf(kept));
    let mine = kept || local;
    if (mine && (bring || fresh)) {
      const old = mine.player?.name || 'your character', lvl = Object.values(mine.player?.classes || {}).reduce((a, b) => a + (+b || 0), 0) || 1;
      const had = `You already have ${old} (level ${lvl}, Day ${Math.floor((mine.t || 0) / 86400) + 1}) in ${W.name}.`;
      const keeps = `The world keeps ${old}: you can play ${old} again later (Online, Play as).`;
      const ok = window.confirm(bring
        ? `${had} You chose to bring ${bring.name} (level ${bring.lvl}).\n\nOK: bring ${bring.name}. ${keeps} Your ${bring.name} save stays as it is.\nCancel: play ${old}.`
        : `${had} You chose to make a new character.\n\nOK: make a new one. ${keeps}\nCancel: play ${old}.`);
      if (ok) {
        // (the characters set aside, to the world's keeping: this device's own, and one the world had handed back)
        // and to your own copy of the world too (started), so no save of the new one ever writes over the old one
        const aside = [];
        try { if (mine === local) aside.push(record(JSON.stringify(local))); } catch (e) { console.warn(e); }
        if (pick?.left) aside.push(pick.left);
        for (const r of aside) this.conn?.send({ t: 'keep', r });
        this.setAside = aside;
        mine = null;
      }
    }
    // (you played this world of yours offline, and someone else has it open: theirs is the one that goes on)
    if (local?.coop.off && W.founder === this.meKey && W.persistent) {
      const day = (t) => Math.floor(t / 86400) + 1;
      if (!window.confirm(`You played ${W.name} offline on this device, up to Day ${day(local.t)}. The session you are joining is on Day ${day(m.time)}.\n\nOK: join it. The world is as they have it, and what you changed in the world offline is dropped. ${local.player?.name || 'Your character'} keeps the levels, gear and money earned offline.\nCancel: keep your offline version. Press Play once they have closed the world, and choose which version to keep.`)) {
        this.lost('Your offline version is kept on this device. Press Play once the other player has closed the world to choose which version to keep.');
        return;
      }
    }
    if (mine?.coop.persistent && !W.persistent) return this.lost("This session lacks the shared save. Reload the game.");
    if (!W.persistent && mine && mine.t > m.time + 600) {
      const day = t => Math.floor(t / 86400) + 1;
      if (!window.confirm(`Your device has Day ${day(mine.t)}. This session is on Day ${day(m.time)}. Joining replaces your saved world progress with this session. Cancel to keep your copy and host it once the other session closes.`)) {
        this.lost('Kept your local progress. Ask the other player to close their session before hosting yours.');
        return;
      }
    }
    if (mine) {
      // (your characters the world keeps, into your save of it: asked about once, listed on the Online card)
      try { mergeGone(mine, m.gone); if (m.kept) putKept(mine, this.meKey, m.kept); } catch (e) { console.warn(e); }
      this.enter(mine, m);
      // (the character this device had, when you chose another: the world keeps it too)
      if (kept && mine === kept && pick.left) this.conn?.send({ t: 'keep', r: pick.left });
      if (kept && mine === kept) g.ui.toast?.(`${kept.player?.name || 'Your character'} is back: the world kept your character from your last time here${was ? ` (Day ${was.day})` : ''}.`, 8000);
    } else this.ui?.create?.(W, (cfg, visitor) => {
      if (this.guest && this.pending === m) g.coopNewCharacter(cfg, m, visitor);
    });
  }
  // The character the world kept for you (m.kept, game/coopkeep.js) when it is the one to play: this device has none
  // here, or an older save of the same character. This device's own is another character: you choose. null: play
  // this device's (or make one).
  // Returns { S, left } (game/coopkeep.js chooseKept) or null. With a character picked on the Online card (want: its
  // mark), that one.
  // m.seen: what this device's save knew of them before the world's checkpoint was laid over it (resuming).
  mineOf(local, m, want = this.ui?.want) {
    const real = this.savedReal(m.world.id);
    if (this.ui?.want) this.ui.want = null;
    const picked = want && pickKept(local, m.kept, m.world, want, real);
    return picked || chooseKept(local, m.kept, m.world, real, (text) => window.confirm(text), m.seen || seenKept(local, this.me()?.key));
  }
  // When this device last saved a world (0: never).
  savedReal(id) { return store.json(this.g.savePrefix() + 'coop_' + id + '_meta')?.real || 0; }
  // A shared world you are in goes on your account's list, so Play finds it on your other devices (game/worldindex.js).
  noteWorld() { noteWorld(this.g, this.world, this.g.S).catch((e) => console.warn('World list:', e)); }
  // Into the world: your own save of it, with the host's world laid over it.
  enter(S, m) {
    const g = this.g, W = m.world;
    S.coop = { ...(S.coop || {}), id: W.id, name: W.name, founder: W.founder, persistent: !!W.persistent, members: W.members, code: W.code };
    const lost = takeWorld(S, () => { CS.applyWhole(S, m.share); S.t = m.time; });
    delete S.coop.off; // (the world is this session's from here on)
    this.frieren.reconcile(S); this.rimuru?.reconcile(S); this.trap_trick?.reconcile(S); this.rudeus?.reconcile(S); this.hellsing?.reconcile(S); this.gojo?.reconcile(S); this.sukuna?.reconcile(S);
    S.t = m.time; this.clock(m.time, true);
    S.lastHour = Math.floor((S.t % 86400) / 3600); // (the hours you were away are not each made up)
    S.lastDay = Math.floor(S.t / 86400);
    this.scale = m.scale || 20;
    this.worldId = W.id;
    g.ui.setScreen?.(null); g.ui.close?.(true);
    g.loadState(S);
    this.started(m);
    this.tellLost(lost);
  }
  // (after offline play: people of yours another player took on meanwhile, coopoff.js takeWorld)
  tellLost(names) {
    if (!names?.length) return;
    const s = names.length > 1, t = `While you were offline, ${names.join(', ')} joined another player, and ${s ? 'are' : 'is'} with them now.`;
    this.g.journal?.(t, true); this.g.ui.toast?.(t, 9000);
  }
  // In the world, your character made or loaded: from now on what you do to it goes to the host.
  started(m) {
    const g = this.g;
    this.scale = m.scale || 20;
    this.clock(m.time);
    this.ready = true;
    this.base = CS.index(g.S, this.edits());
    this.pending = null;
    this.guild.tick();
    this.keep.at = 0; // (your character goes to the world to keep as you come in)
    // (the character you set aside for this new one: kept in this save as well as by the world: welcomed)
    // (and the others of yours it keeps, so Play as lists them all)
    try { if (m.kept) putKept(g.S, this.meKey, m.kept); if (m.gone) mergeGone(g.S, m.gone); } catch (e) { console.warn(e); }
    if (this.setAside) { for (const r of this.setAside) try { putKept(g.S, this.meKey, r); } catch (e) { console.warn(e); } this.setAside = null; }
    g.save(g.coopSlot(), true);
    this.noteWorld();
    this.sys(`You are in ${m.world.name}, hosted by ${m.hostName}.`);
    g.ui.coopChanged?.();
  }
  lost(why) {
    if (!this.role) return;
    const was = this.role, ready = this.ready, ui = this.ui;
    const resume = this.world?.persistent && this.meKey?.startsWith('a:') && this.world.id;
    const g = this.g;
    this.leave(true);
    // (still waiting to be let in, or making your character: back to Online, with what happened)
    if (was === 'guest' && !ready) { ui?.denied?.(why || 'The connection to the world was lost.'); return; }
    if (was === 'guest' && g.S?.coop) {
      g.ui.close?.(true);
      g.coopQuit();
      if (resume) return g.ui.resumeSharedWorld(resume, true);
      g.ui.openCoop?.(why || 'Disconnected. Rejoin or open your saved world.');
    }
  }

  // ------------------------------------------------------------------ leaving
  leave(quiet) {
    const g = this.g, was = this.role;
    if (!was) return;
    if (g.S?.coop && this.ready) { this.keep.at = 0; g.save?.(g.coopSlot(), true); }
    if (this.session) {
      const session = this.session, landed = this.landed;
      // (the hold on the world may have run out since the last save that went through: taken again first)
      const stale = this.lapsed || Date.now() - (this.savedAt || 0) > 40000;
      this.session = null;
      this.stopPublishing();
      const cp = checkpoint(g.S, this.edits()), id = this.worldId, mine = this.mine(g.S);
      this.finishing = (async () => {
        if (stale && await session.renew(landed) === 'taken') throw new Error('Someone else saved the world since.');
        await session.finish(cp);
      })().catch(e => {
        this.markSaved(id, true);
        g.ui.toast(`The world's last save did not reach the server (${e.message}) It is kept on this device, and goes up when you next play it here${mine ? '. If someone else has played it by then, you choose which version to keep.' : ', unless someone else has played it by then.'}`, 10000);
      });
    }
    // (what is let go of is taken first, and told not to call back: closing a link fires its own "lost")
    const conns = [...(this.conns?.values() || [])], conn = this.conn, link = this.link, why = `${this.meName} closed the world.`;
    this.reset();
    if (was === 'host') {
      link?.stop?.();
      for (const P of conns) { P.conn.onClose = P.conn.onData = null; c_send(P, { t: 'closed', why }); setTimeout(() => P.conn.close(), 300); }
      L.Dir.stopHost();
      setTimeout(() => link?.close(), 400);
    } else if (conn) { conn.onClose = conn.onData = null; conn.finish(); } // (your character is on its way to the world's keeping)
    g.ui.coopChanged?.(); // (quiet or not, the bar that said you were online goes)
    void quiet;
  }
  reset() {
    if (this.role) this.emit('reset');
    clearInterval(this.beatT); this.beatT = null;
    for (const pid of [...this.players.keys()]) this.dropPlayer(pid);
    this.role = null; this.conns = null; this.conn = null; this.link = null; this.ready = false; this.base = null;
    this.avT = 0; this.syncT = 0;
  }

  // ------------------------------------------------------------------ the clock
  // The host's time, as it last reached you. A guest's clock runs on from it at the world's speed (Game.advanceTime
  // asks guestTime), never more than a moment ahead of it and never backwards: ahead of the host, it waits for it.
  clock(t, hard = false) {
    if (!(t > 0)) return;
    this.hostT = t; this.hostAt = performance.now();
    const S = this.g.S;
    if (!S || !(hard || t > S.t)) return;
    // (the time it moves you on counts toward your game's next minute of the world: Game.advanceTime, simTick)
    if (t > S.t) this.g.simAcc = (this.g.simAcc || 0) + (t - S.t);
    S.t = t;
  }
  guestTime() {
    if (!(this.hostT > 0)) return null;
    return this.hostT + Math.min(2, (performance.now() - this.hostAt) / 1000) * (this.scale || 20);
  }
  // The world's speed: the world's own (S.coopScale, shared), changed only by a vote (game/coopvote.js); a game day
  // is 72 real minutes unless the members voted otherwise.
  timeScale() { return +this.g.S?.coopScale || (this.guest && this.scale) || 20; }

  // ------------------------------------------------------------------ the world, piece by piece
  // The changed blocks of the borderlands, wherever they are kept now.
  edits() {
    const g = this.g;
    return !g.city && g.world?.serializeEdits ? g.world.serializeEdits() : g.S?.edits || [];
  }
  // Changes to the world from someone else: into this game's world.
  take(d, from = null) {
    const g = this.g, S = g.S, onMap = !g.city;
    const E = onMap ? null : new Map((S.edits || []).filter((e) => e[0] !== 'regrow'));
    let regrow = null;
    if (this.host && from) {
      // Membership changes use the host's invite/leave protocol, never a guest snapshot.
      const allowed = p => {
        const root = p.split(SEP)[0];
        if (root === 'coopBands') return false;
        if (root === 'clem' || p === 'flags' + SEP + 'clementine.gone') {
          return S.clem ? from.key === (S.clem.owner || S.coop.founder) : d.set?.clem?.owner === from.key;
        }
        return true;
      };
      d = { set: Object.fromEntries(Object.entries(d.set || {}).filter(([p]) => allowed(p))), del: (d.del || []).filter(allowed) };
    }
    const got = CS.apply(S, d, {
      edit: (gi, b) => {
        if (!onMap) { if (b == null) E.delete(gi); else E.set(gi, b); return; }
        const W = g.world, x = gi % W.X, z = Math.floor(gi / W.X) % W.Z, y = Math.floor(gi / (W.X * W.Z));
        if (b == null) {
          W.edits.delete(gi);
          const k = (x >> 5) + (z >> 5) * 64;
          if (W.chunks.has(k)) { W.chunks.delete(k); W.getChunk(x >> 5, z >> 5); W.dirty.add(k); }
        } else if (W.peek(x, y, z) !== b || W.edits.get(gi) !== b) W.setBlock(x, y, z, b);
      },
      regrow: (list) => { regrow = list; },
    });
    if (!onMap) S.edits = [...E, ...(regrow?.length ? [['regrow', regrow]] : [])];
    else if (regrow) { const W = g.world; W.regrow = regrow.map((r) => ({ t: r.t, cells: r.cells.slice() })); W.growing = new Set(); for (const r of W.regrow) for (let i = 0; i < r.cells.length; i += 2) W.growing.add(r.cells[i]); }
    // (a guest keeps its picture of the world as the host's, so what it took in is not sent back; the host sends it
    // on to everyone with its own next changes)
    if (!this.host && this.base) CS.patch(this.base, d);
    if (got.npcs.size) {
      for (const id of got.npcs) { const n = S.npcs[id], e = g.entities.npc.get(id); if (e && (!n || !n.alive || n.inParty || n.away)) g.entities.remove(e); }
      g.entities.syncT = 0;
    }
    if (got.flags) for (const p of Object.keys(d.set || {}).concat(d.del || [])) if (p.startsWith('flags' + SEP)) g.flagChanged?.(p.slice(6));
    if (got.keys.has('coopBuilt')) g.coopBuiltChanged?.();
    void from;
  }
  // What changed here since the last look: the host sends it to everyone, a guest to the host.
  syncNow() {
    const g = this.g, S = g.S;
    if (!S || !this.base) return;
    // what you own and have built, for the others' worlds to show (rpg/owned.js)
    const mine = {};
    for (const [k, v] of Object.entries({ ...S.flags, ...ownedFlags(S) })) if (v && CS.BUILT_FLAG.test(k)) mine[k] = v;
    if (S.house) mine['house.' + S.house] = 1; // the house you bought: nobody else can buy it (Game.premisesOwner)
    (S.coopBuilt ||= {})[this.meKey] = mine;
    this.frieren.snapshot(S); this.rimuru?.snapshot(S); this.trap_trick?.snapshot(S); this.rudeus?.snapshot(S); this.hellsing?.snapshot(S); this.gojo?.snapshot(S); this.sukuna?.snapshot(S);
    const cur = CS.index(S, this.edits()), d = CS.diff(this.base, cur);
    this.base = cur;
    if (!d) return;
    if (this.host) this.toAll({ t: 'ws', d });
    else this.conn?.send({ t: 'ws', d });
  }

  // ------------------------------------------------------------------ everyone's places
  mapId() {
    const g = this.g;
    if (g.tomb) return 'tomb';
    if (g.city?.estate) return 'estate:' + this.meKey;
    if (g.city?.road) return 'road:' + (g.S.road?.region || '');
    if (g.city) return 'city:' + g.city.region;
    return 'world';
  }
  sigOf(c) { return charSig(c); }
  // How you and the companions with you are, for the players of your party to see (the HUD and the Party page): worked
  // out once a second at most, sent when it changed. [[id ('player' for you), level, HP, most HP], ...]
  vitals(now = performance.now()) {
    if (this.vit && now - this.vit.t < 1000) return this.vit;
    const S = this.g.S, all = [S.player, ...this.party.activeComps().map((id) => S.companions[id])];
    return (this.vit = { t: now, v: all.map((c) => [c === S.player ? 'player' : c.id, CH.totalLevel(c), Math.max(0, Math.round(c.hp)), CH.derived(c).maxHp]), chars: all });
  }
  myAvatar(withChar) {
    const g = this.g, P = g.player, p = P.body.pos, S = g.S;
    const a = { k: this.meKey, n: this.meName, m: this.mapId(), x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), r: +P.yaw.toFixed(2), s: P.state, mode: g.mode };
    // your horse: under you while you ride (its coat and its gait), or standing where you left it (m: on which land,
    // none for the borderlands: game.js mapKey)
    const h = S.horse;
    if (h && g.riding && !h.wait) { a.ride = h.variant ?? 0; a.rg = g.rideState || 'idle'; if (HORSES[h.kind]?.wings && !P.body.onGround) a.air = 1; }
    else if (h?.wait && !g.tomb) { const e = g.entities.horse, w = h.wait; a.hw = { v: h.variant ?? 0, x: +(+w.x).toFixed(2), y: +(+w.y).toFixed(2), z: +(+w.z).toFixed(2), r: +((w.tow ? w.yaw : e?.yaw) || 0).toFixed(2), ...(w.m ? { m: w.m } : {}) }; }
    const sig = JSON.stringify(charSig(S.player));
    if (withChar || sig !== this.lastSig) { a.c = JSON.parse(sig); this.lastSig = sig; }
    // your party, following you
    a.f = [];
    const sigs = (this.folSig ||= {}); // (made before the first full send: `withChar ||` skips anything after it)
    for (const [id, e] of g.entities.comp) {
      const c = S.companions[id] || S.npcs[id];
      if (!c || !e.model?.visible) continue;
      const f = { id, x: +e.body.pos.x.toFixed(2), y: +e.body.pos.y.toFixed(2), z: +e.body.pos.z.toFixed(2), r: +(e.yaw || 0).toFixed(2), s: e.state };
      const key = this.meKey + ':' + id, fs = JSON.stringify(S.companions[id] ? charSig(c) : { npc: { id: c.id, race: c.race, sex: c.sex, look: c.look, preset: c.preset }, name: c.name });
      if (withChar || sigs[key] !== fs) { f.c = JSON.parse(fs); sigs[key] = fs; }
      a.f.push(f);
    }
    // and, in a party of players, how all of you are; how each companion looks goes with it when that changed
    if (this.party.p) {
      const V = this.vitals(), vs = JSON.stringify(V.v);
      if (withChar || vs !== this.lastVit) { a.v = V.v; this.lastVit = vs; }
      for (const c of V.chars.slice(1)) {
        const key = 'v:' + c.id, fs = JSON.stringify(charSig(c));
        if (withChar || sigs[key] !== fs) { (a.vc ||= {})[c.id] = JSON.parse(fs); sigs[key] = fs; }
      }
    } else this.lastVit = null;
    this.party.tag(a);
    for (const fn of this.tags || []) fn(a);
    return a;
  }
  gotAvatars(list) {
    const seen = new Set();
    for (const it of list || []) {
      if (!it?.a || it.a.k === this.meKey) continue;
      seen.add(it.id);
      this.avatar(it.id, it.a);
    }
    for (const pid of [...this.players.keys()]) if (!seen.has(pid)) this.dropPlayer(pid);
  }
  avatar(pid, a) {
    let R = this.players.get(pid);
    if (!R) { R = { pid, fol: new Map() }; this.players.set(pid, R); queueMicrotask(() => this.g.ui?.coopChanged?.()); } // (the count on the bar)
    R.key = a.k; R.name = clean(a.n, 20); R.av = a;
    if (a.c) R.char = a.c;
    if (Array.isArray(a.v)) R.vit = a.v;
    if (a.vc) Object.assign(R.vc ||= {}, a.vc);
    for (const f of a.f || []) {
      let F = R.fol.get(f.id);
      if (!F) { F = {}; R.fol.set(f.id, F); }
      F.av = f; if (f.c) F.char = f.c;
    }
    for (const [id, F] of R.fol) if (!(a.f || []).some((f) => f.id === id)) { this.dropModel(F); R.fol.delete(id); }
  }
  dropPlayer(pid) {
    const R = this.players.get(pid);
    if (!R) return;
    this.dropModel(R);
    for (const F of R.fol.values()) this.dropModel(F);
    R.label?.remove();
    this.players.delete(pid);
    this.g.ui?.coopChanged?.();
  }
  dropModel(R) {
    if (R.model) { this.g.r.scene.remove(R.model); disposeModel(R.model); R.model = null; R.modelKey = null; }
    if (R.horse) { this.g.r.scene.remove(R.horse); disposeModel(R.horse); R.horse = null; R.horseKey = null; }
  }
  // Another player's horse: under them while they ride (drawBody sits them in the saddle), or tied up where they
  // left it, on whichever land that is (your own land is nobody else's map).
  drawHorse(R, dt, here) {
    const a = R.av, g = this.g, riding = a?.ride != null && R.model?.visible;
    const w = !riding && a?.hw && !g.tomb && !g.city?.estate && (a.hw.m || 'world') === g.mapKey() ? a.hw : null;
    if (!riding && !w) { if (R.horse) R.horse.visible = false; return 0; }
    const v = riding ? a.ride : w.v;
    if (!R.horse || R.horseKey !== String(v)) {
      if (R.horse) { g.r.scene.remove(R.horse); disposeModel(R.horse); }
      try { R.horse = presetModel('horse', { variant: v, scale: horseScale(v) }); } catch (e) { console.warn('coop horse', e); R.horse = null; return 0; }
      R.horseKey = String(v);
      g.r.scene.add(R.horse);
    }
    const H = R.horse;
    H.visible = true;
    if (riding) {
      const kind = HORSES[VARIANT_KIND[v]], run = a.rg === 'run', fast = run && (kind?.speed || 0) > 1.7, u = H.userData;
      const spd = R.rode && dt > 0 ? Math.min(40, Math.hypot(R.at.x - R.rode.x, R.at.z - R.rode.z) / dt) : 0;
      R.rode = { x: R.at.x, z: R.at.z };
      H.position.set(R.at.x, R.at.y, R.at.z); H.rotation.y = R.model.rotation.y;
      u.gallop = fast; u.air = !!a.air;
      animate(H, dt, a.rg || 'idle', fast ? Math.min(1.9, 0.75 + spd / 26) : 1);
      horseTrail(g, kind?.trail, R.at, H.rotation.y, run ? spd : 0, dt);
    }
    else { H.position.set(w.x, w.y, w.z); H.rotation.y = w.r || 0; animate(H, dt, 'idle'); }
    return riding ? HR_SEAT * horseScale(v) + (H.userData.rig?.body.position.y || 0) : 0;
  }
  // Draw one body (a player, or one of their party) where it was last said to be, moving smoothly to it.
  drawBody(R, dt, here) {
    const a = R.av, g = this.g;
    if (!a || !R.char || a.m !== here) { if (R.model) R.model.visible = false; if (R.horse) R.horse.visible = false; return false; }
    const key = JSON.stringify(R.char);
    if (!R.model || R.modelKey !== key) {
      this.dropModel(R);
      try {
        const c = R.char.npc ? null : { ...R.char, equip: R.char.equip || {}, look: R.char.look || {} };
        R.model = c ? modelForChar(c, true) : modelForChar({ id: R.char.npc.id, race: R.char.npc.race || 'human', sex: R.char.npc.sex, look: R.char.npc.look || {}, equip: {}, preset: R.char.npc.preset });
      } catch (e) { console.warn('coop model', e); return false; }
      R.modelKey = key;
      R.model.position.set(a.x, a.y, a.z);
      g.r.scene.add(R.model);
      if (!R.at) R.at = { x: a.x, y: a.y, z: a.z };
    }
    // (R.at: where their feet are, eased toward where they were last said to be; the body is drawn from it, raised
    // into the saddle while they ride)
    const M = R.model, k = Math.min(1, dt * 12), at = R.at ||= { x: a.x, y: a.y, z: a.z };
    if (Math.hypot(at.x - a.x, at.z - a.z) > (a.ride != null ? 40 : 12)) { // (a fast horse is well ahead of the last word of it)
      at.x = a.x; at.y = a.y; at.z = a.z; }
    else { at.x += (a.x - at.x) * k; at.y += (a.y - at.y) * k; at.z += (a.z - at.z) * k; }
    let dr = a.r - M.rotation.y; while (dr > Math.PI) dr -= Math.PI * 2; while (dr < -Math.PI) dr += Math.PI * 2;
    M.rotation.y += dr * k;
    M.visible = true;
    const seat = this.drawHorse(R, dt, here);
    M.position.set(at.x, at.y + seat, at.z);
    animate(M, dt, a.s || 'idle'); fitGel(this.g.world, M, at, dt, !!seat);
    return true;
  }
  // The names over other players' heads.
  drawLabel(R) {
    const g = this.g, M = R.model;
    if (!M?.visible || g.mode !== 'explore' || g.ui.modalOpen?.()) { if (R.label) R.label.style.display = 'none'; return; }
    const host = document.getElementById('labels');
    if (!host) return;
    if (!R.label) { R.label = document.createElement('div'); R.label.className = 'coopname'; host.appendChild(R.label); }
    const lvl = R.char?.lvl ? ` · Lv ${R.char.lvl}` : '', busy = R.av.dn ? ' (down)' : R.av.mode === 'battle' ? ' ⚔' : R.av.mode === 'menu' || R.av.mode === 'dialogue' ? ' …' : '';
    const t = `${R.name}${lvl}${busy}`;
    if (R.label.textContent !== t) R.label.textContent = t;
    const cam = g.r.camera;
    this.v.set(M.position.x, M.position.y + 2.3, M.position.z).project(cam);
    const P = g.player.body.pos, d = Math.hypot(M.position.x - P.x, M.position.z - P.z);
    if (this.v.z > 1 || d > 60) { R.label.style.display = 'none'; return; }
    R.label.style.display = '';
    R.label.style.transform = `translate(${((this.v.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - this.v.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%, -100%)`;
  }

  // The other player in front of you, near enough to speak to (Game.lookAhead): their entry in players, or null.
  playerAhead(pos, yaw) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    let best = null, bd = 2.6;
    for (const R of this.players.values()) {
      const M = R.model;
      if (!M?.visible || !R.key) continue;
      const dx = M.position.x - pos.x, dz = M.position.z - pos.z, d = Math.hypot(dx, dz);
      if (d > bd || Math.abs(M.position.y - pos.y) > 2) continue;
      if (d > 0.6 && (dx * fx + dz * fz) / d < 0.35) continue;
      best = R; bd = d;
    }
    return best;
  }

  // ------------------------------------------------------------------ every frame
  update(dt) {
    const g = this.g;
    if (!this.role || !g.S || !this.ready) return;
    // (by the real clock: a frame's dt is cut short on a slow device, and what is sent must not slow down with it)
    const now = performance.now() / 1000, real = this.lastNow ? Math.min(1, Math.max(0, now - this.lastNow)) : dt;
    this.lastNow = now;
    this.avT += real; this.syncT += real;
    if (this.avT >= AV_EVERY) {
      const full = (this.fullT = (this.fullT || 0) + this.avT) > 3; // what everyone looks like, again now and then
      if (full) this.fullT = 0;
      this.avT = 0;
      const mine = this.myAvatar(full);
      if (this.host) {
        const list = [{ id: 'host', a: mine }];
        for (const [pid, P] of this.conns) if (P.ok && P.av) list.push({ id: pid, a: P.av });
        for (const P of this.conns.values()) if (P.ok) c_send(P, { t: 'avs', time: g.S.t, list: list.filter((x) => x.id !== P.conn.peer) });
        this.gotAvatars(list.filter((x) => x.id !== 'host'));
      } else this.conn?.send({ t: 'av', a: mine });
    }
    if (this.syncT >= SYNC_EVERY) { this.syncT = 0; try { this.syncNow(); } catch (e) { console.error(e); } }
    try { this.party.update(); for (const fn of this.ticks || []) fn(dt); } catch (e) { console.error(e); }
    // (in a fight, the field is drawn by the battle: the others' bodies in the world are not)
    const here = g.mode === 'battle' ? '-' : this.mapId();
    for (const R of this.players.values()) {
      const shown = this.drawBody(R, dt, here);
      if (!shown && R.model) this.drawHorse(R, dt, here); // (they are elsewhere: their horse may still be tied up here)
      for (const F of R.fol.values()) { if (!shown) { if (F.model) F.model.visible = false; } else { F.av && (F.av.m = R.av.m); this.drawBody(F, dt, here); } }
      this.drawLabel(R);
    }
    this.away.draw(dt, here); // the characters of members who are offline, about the world on their own
  }

  // ------------------------------------------------------------------ the heartbeat
  beat() {
    const now = performance.now();
    if (this.host) {
      for (const P of [...(this.conns?.values() || [])]) {
        if (now - P.heard > SILENT) { P.conn.onClose = P.conn.onData = null; P.conn.close(); this.gone(P); continue; }
        c_send(P, P.ok && this.g.S ? { t: 'tk', time: this.g.S.t } : { t: 'hb' });
      }
    } else if (this.guest && this.conn) {
      if (now - this.heard > SILENT) { this.lost('The host stopped answering: their connection dropped, or they closed the game.'); return; }
      this.conn.send({ t: 'hb' });
    }
  }

  // ------------------------------------------------------------------ from one player to another
  // Every player's game speaks to the others' through the host: send(key, m) gets m to the player with that key
  // ('*': everyone else), whose game hands it to what deals with its kind (on(m.k, fn): fn(fromKey, m)). The parties
  // between players, their fights together, votes and the rest are built on it (coopparty.js, coopbattle.js…).
  on(kind, fn) { this.handlers.set(kind, fn); }
  listen(kind, fn) { this.listeners.push([kind, fn]); }
  emit(kind, ...a) { for (const [k, fn] of this.listeners) if (k === kind) try { fn(...a); } catch (e) { console.error(e); } }
  send(to, m) {
    if (!this.role || (this.guest && !this.ready) || !m?.k) return false;
    if (this.guest) { this.conn?.send({ t: 'to', to, m }); return true; }
    if (to === '*') { this.toAll({ t: 'from', from: this.meKey, m }); return true; }
    if (to === this.meKey) { this.got(this.meKey, m); return true; }
    const P = this.connOf(to);
    if (!P) return false;
    c_send(P, { t: 'from', from: this.meKey, m });
    return true;
  }
  // (the host) a guest's message on its way: to the host itself, to one other, or to everyone but the sender
  relay(P, to, m) {
    if (!P.key) return;
    if (to === '*') { for (const o of this.conns.values()) if (o.ok && o !== P) c_send(o, { t: 'from', from: P.key, m }); this.got(P.key, m); return; }
    if (to === this.meKey) { this.got(P.key, m); return; }
    const o = this.connOf(to);
    if (o) c_send(o, { t: 'from', from: P.key, m });
  }
  got(from, m) {
    const fn = this.handlers.get(m?.k);
    if (!fn || !from) return;
    try { fn(from, m); } catch (e) { console.error(e); }
  }
  // The host's key (yours if you are the host).
  hostKey() { return this.host ? this.meKey : this.players.get('host')?.key || null; }
  // Send what changed in the shared world at the next frame, not in up to a second.
  syncSoon() { this.syncT = SYNC_EVERY; }
  connOf(key) { for (const P of this.conns?.values() || []) if (P.ok && P.key === key) return P; return null; }
  // Another player in the world now: { key, name, av (where they are and what they are doing), char } or null.
  person(key) { for (const R of this.players.values()) if (R.key === key) return R; return null; }
  people() { return [...this.players.values()].filter((R) => R.key); }
  // A word to one player only.
  whisper(key, text) {
    const t = clean(text, 200);
    if (!t || !this.send(key, { k: 'say', text: t })) return false;
    this.chatLine({ from: `You (to ${this.nameOf(key)})`, text: t });
    return true;
  }
  nameOf(key) { return key === this.meKey ? this.meName : this.person(key)?.name || this.world?.members?.find((m) => m.key === key)?.name || 'Someone'; }

  // ------------------------------------------------------------------ chat
  sendChat(text) {
    const t = clean(text, 200);
    if (!t || !this.role) return;
    if (this.host) this.say({ from: this.meName, text: t });
    else this.conn?.send({ t: 'chat', text: t });
  }
  say(c) { if (!this.host) return; this.toAll({ t: 'chat', c }); this.chatLine(c); }
  sys(text) { this.chatLine({ sys: text }); }
  chatLine(c) {
    if (!c) return;
    const line = { from: c.from ? clean(c.from, 40) : null, text: clean(c.text ?? c.sys, 200), sys: !!c.sys, t: Date.now() };
    if (!line.text) return;
    this.chat.push(line);
    if (this.chat.length > CHAT_MAX) this.chat.shift();
    this.g.ui.coopChat?.(line);
  }
  toAll(msg) { for (const P of this.conns?.values() || []) if (P.ok) c_send(P, msg); }

  // ------------------------------------------------------------------ for the interface
  roster() {
    const out = [{ name: this.meName, you: true, host: this.host }];
    if (this.host) for (const P of this.conns.values()) { if (P.ok) out.push({ name: P.name }); }
    else for (const R of this.players.values()) out.push({ name: R.name, host: R.pid === 'host' });
    return out;
  }
  statusText() {
    if (!this.role) return '';
    const n = this.host ? 1 + [...this.conns.values()].filter((P) => P.ok).length : 1 + this.players.size;
    return `${this.host ? 'Hosting' : 'Online'} · ${this.code} · ${n} player${n > 1 ? 's' : ''}`;
  }
}
function c_send(P, msg) { try { P.conn.send(msg); } catch { /* closed */ } }
export { esc as coopEsc };
