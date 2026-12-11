// Votes in a co-op world (docs/ONLINE.md, The host and votes). The host can ask for changes to the world itself, never
// to another player's character or to what they own, and each passes only with a majority of the world's other
// members voting yes (online and in the world to vote):
//   - turning the world back to one of the last dawns (up to 7 days): the date and the story go back, nobody's
//     progress does;
//   - the clock's speed;
//   - handing the host's role to another member;
//   - removing a member from the world (their character leaves with them, kept on their device).
// A majority of *all* the other members, not only of those online (with 4 others, 3 must vote yes), so a host cannot
// wait until only one friend is on. A member being removed has no vote on it; one asked to be the host must vote yes.
//
// The dawns: every player's game keeps the shared world as it was at each dawn of the last 7 days (and when they first
// played it), on their own device: the latest whole, each before it as what changed from it to the next. With each,
// the player's own standing with the factions, which a rewind sets back on each player's game from their own copy.
import * as CS from './coopsync.js';
import { HOUR, dayOf, fmtDay, fmtClock } from '../sim/time.js';

const { SEP } = CS;
export const SNAP_DAYS = 7;
const DAWN = 6 * HOUR;
export const VOTE_MS = 120000;
export const SPEEDS = [10, 20, 30];
const HANDOFF_TRIES = 30, HANDOFF_EVERY = 2000; // a minute to reach the new host
// What a rewind leaves as it is: what players took and own (a chest emptied stays empty: what came out of it is in
// someone's pack), the canon pieces and World Items taken, the seals broken, the pouches where players fell, the
// clock's speed (voted on by itself), and what members' characters did while they were away (game/coopaway.js: what
// was gained and taken is settled on their return, and must not come back to be settled twice), and the commissions
// between players (game/coophire.js: the money paid for them was paid), and who is in which player's guild or lair
// (game/coopguild.js), and who is on the wanted posters and who was brought in (game/coopwanted.js: each player's own
// crimes made them, and the price was paid).
export const KEEP = new Set(['chests', 'canonGot', 'sealedDone', 'coopBuilt', 'coopPouches', 'coopScale', 'coopAway', 'coopJobs', 'coopBands', 'coopWanted', 'coopCaught']);
// Gone after a rewind: whose game each event plays on (the events are still to come).
const DROP = new Set(['coopEvents']);

// ------------------------------------------------------------------ what a rewind keeps of the people
// A person who stays as they are now: anyone in a player's party, a player's guild or lair people, tenants and
// children of players' families, a fiancé(e) or spouse. (A one-of-a-kind recruit stays with whoever has them.)
export function keepPerson(n) {
  if (!n || typeof n !== 'object') return false;
  return !!(n.inParty || n.guildNPC || n.lairNPC || n.lairAt || (n.romance || 0) >= 3
    || n.role === 'guild_npc' || n.role === 'lair_member' || (!n.canon && (n.role === 'tenant' || n.role === 'child')));
}
const top = (p) => { const i = p.indexOf(SEP); return i < 0 ? p : p.slice(0, i); };
const pid = (p) => p.split(SEP)[1];

// The shared world turned back: cur and past are indexes (coopsync.js index) of now and of the dawn. people: S.npcs
// now (to see who stays as they are). What comes back is the index of the world as it will be.
export function rewound(cur, past, people = {}) {
  const kept = new Set();
  for (const p of cur.keys()) {
    if (top(p) !== 'npcs') continue;
    const id = pid(p);
    if (kept.has(id)) continue;
    // (someone who was not there at the dawn, or who is now a player's: as they are)
    if (!past.has('npcs' + SEP + id) || keepPerson(people[id])) kept.add(id);
  }
  const out = new Map();
  for (const [p, v] of past) {
    const k = top(p);
    if (KEEP.has(k) || DROP.has(k)) continue;
    if (k === 'npcs' && kept.has(pid(p))) continue;
    out.set(p, v);
  }
  for (const [p, v] of cur) {
    const k = top(p);
    if (KEEP.has(k) || (k === 'npcs' && kept.has(pid(p)))) out.set(p, v);
  }
  return out;
}
// An index as a whole world to take in (coopsync.js applyWhole).
export function shareOf(idx) {
  const set = {};
  for (const [p, s] of idx) set[p] = s === undefined ? undefined : JSON.parse(s);
  return { set, del: [] };
}

// ------------------------------------------------------------------ the dawns kept
// { latest: { day, t, world, edits, factions }, back: [{ day, t, rev, factions }] (oldest first) }. world: the shared
// parts of the save as they were (coopsync.js SHARED); rev: what turns the next dawn's index back into this one's.
const strip = (S) => {
  const w = {};
  for (const k of Object.keys(CS.SHARED)) {
    if (S[k] == null) continue;
    if (k !== 'npcs') { w[k] = S[k]; continue; }
    w.npcs = {};
    for (const [id, n] of Object.entries(S.npcs)) {
      if (!n || typeof n !== 'object') { w.npcs[id] = n; continue; }
      const o = {};
      for (const [f, v] of Object.entries(n)) if (!CS.NPC_OWN.has(f)) o[f] = v;
      w.npcs[id] = o;
    }
  }
  return w;
};
// The dawn a time is in: days count from 6 am to 6 am.
export const dawnOf = (t) => dayOf(t - DAWN);
// Keep the world as it is now as the latest dawn; the one before becomes what changed since it. st: the store
// (or null); returns it.
export function takeSnap(st, S, edits) {
  const day = dawnOf(S.t), now = { day, t: S.t, world: JSON.parse(JSON.stringify(strip(S))), edits: (edits || []).map((e) => e.slice()), factions: JSON.parse(JSON.stringify(S.factions || {})) };
  st ||= { latest: null, back: [] };
  if (st.latest && st.latest.day < day) {
    const L = st.latest, rev = CS.diff(CS.index(now.world, now.edits), CS.index(L.world, L.edits)) || { set: {}, del: [] };
    st.back.push({ day: L.day, t: L.t, rev, factions: L.factions });
    while (st.back.length > SNAP_DAYS) st.back.shift();
  }
  st.latest = now;
  return st;
}
// The dawns that can be gone back to, newest first: [{ day, t }].
export function dawns(st) {
  if (!st?.latest) return [];
  return [{ day: st.latest.day, t: st.latest.t }, ...st.back.slice().reverse().map((b) => ({ day: b.day, t: b.t }))];
}
// The index of the world at one of those dawns, and that dawn's record (its time and your factions then), or null.
export function atDawn(st, day) {
  if (!st?.latest || day > st.latest.day) return null;
  const idx = CS.index(st.latest.world, st.latest.edits);
  if (day === st.latest.day) return { idx, t: st.latest.t, factions: st.latest.factions };
  for (let i = st.back.length - 1; i >= 0; i--) {
    const b = st.back[i];
    CS.patch(idx, b.rev);
    if (b.day === day) return { idx, t: b.t, factions: b.factions };
  }
  return null;
}
// After a rewind to a dawn: the dawns after it are gone (that time is to come again), and the world as it is now is
// that dawn's.
export function cutAfter(st, day, S, edits) {
  if (!st) return st;
  const out = takeSnap({ latest: null, back: st.back.filter((b) => b.day < day) }, S, edits);
  out.latest.day = day;
  return out;
}

// ------------------------------------------------------------------ the votes
export const VOTE_TEXT = {
  rewind: (a) => `turn the world back to dawn on ${fmtDay(a.t)} (${fmtClock(a.t)})`,
  speed: (a) => `set the clock to ${a.speed}× (a day lasts ${Math.round(1440 / a.speed)} real minutes)`,
  handoff: (a) => `hand the host's role to ${a.name}`,
  remove: (a) => `remove ${a.name} from the world`,
};
// How many yes votes pass a vote among n voters: a majority of all of them.
export const needed = (n) => (n > 0 ? Math.floor(n / 2) + 1 : 0);

export class CoopVote {
  constructor(g, C) {
    this.g = g; this.C = C;
    this.v = null; // the vote under way: { id, kind, arg, text, by, need, voters, yes: [], no: [], until }
    this.mine = null; // (a guest) how you voted in it
    C.on('w.ask', (from, m) => this.asked(from, m));
    C.on('w.yes', (from, m) => this.answer(from, m, true));
    C.on('w.no', (from, m) => this.answer(from, m, false));
    C.on('w.tally', (from, m) => { if (from === C.hostKey() && this.v?.id === m.id) { this.v.yes = m.yes || []; this.v.no = m.no || []; this.changed(); } });
    C.on('w.end', (from, m) => this.ended(from, m));
    C.on('w.rewound', (from, m) => { if (from === C.hostKey()) this.rewoundHere(+m.day); });
    C.on('w.handoff', (from, m) => { if (from === C.hostKey()) this.handedOff(m); });
    C.on('w.out', (from, m) => { if (from === C.hostKey()) this.removedHere(m); });
    C.on('members', (from, m) => { if (from === C.hostKey() && Array.isArray(m.members) && C.world) C.world.members = m.members.filter((x) => x?.key).map((x) => ({ key: String(x.key), name: String(x.name || '?').slice(0, 20) })); this.g.ui.partyChanged?.(); });
    C.listen('left', (key) => { if (this.C.host && this.v) this.decide(); void key; });
    C.listen('reset', () => { this.v = null; this.mine = null; this.g.ui.coopVoteBar?.(null); });
    (C.ticks ||= []).push(() => this.tick());
  }
  get S() { return this.g.S; }

  // ------------------------------------------------------------------ the dawns kept on this device
  key() { return this.g.savePrefix() + 'coopsnap_' + this.S.coop.id; }
  load() { try { return JSON.parse(localStorage.getItem(this.key())); } catch { return null; } }
  store(st) {
    this.seen = { id: this.S.coop.id, day: st.latest?.day ?? -1 }; // (so the hourly look need not read it all back)
    // (no room on the device: the oldest dawns go first, then the attempt is given up)
    for (;;) {
      try { localStorage.setItem(this.key(), JSON.stringify(st)); return true; } catch { /* full */ }
      if (!st.back.length) return false;
      st.back.shift();
    }
  }
  // (Game.hourly) the world as it is at dawn, and when you first play it
  snapshot(force = false) {
    const S = this.S;
    if (!S?.coop || this.g.mode === 'battle') return;
    if (!force && this.seen?.id === S.coop.id && this.seen.day >= dawnOf(S.t)) return;
    const st = this.load();
    if (!force && st?.latest && st.latest.day >= dawnOf(S.t)) { this.seen = { id: S.coop.id, day: st.latest.day }; return; }
    this.store(takeSnap(st, S, this.C.edits()));
  }
  dawns() { return dawns(this.load()).filter((d) => d.t < this.S.t - 60); }

  // ------------------------------------------------------------------ who votes
  voters(kind, arg) {
    const W = this.C.world;
    return (W?.members || []).map((m) => m.key).filter((k) => k !== this.C.meKey && !(kind === 'remove' && k === arg.key));
  }
  // (the host) ask for a vote
  propose(kind, arg) {
    const C = this.C;
    if (!C.host) return 'Only the host can ask for a vote.';
    if (this.v) return 'A vote is under way already.';
    if (kind === 'rewind' && !this.dawns().some((d) => d.day === arg.day)) return 'That dawn is not kept any more.';
    if (kind === 'speed' && !SPEEDS.includes(arg.speed)) return 'Not a speed the clock runs at.';
    if (kind === 'handoff' && !C.connOf(arg.key)) return `${arg.name} is not in the world now: the new host must be.`;
    if (kind === 'remove' && !C.world.members.some((m) => m.key === arg.key)) return 'They are not a member.';
    const voters = this.voters(kind, arg);
    const v = { id: Date.now().toString(36), kind, arg, by: C.meName, text: VOTE_TEXT[kind](arg), need: needed(voters.length), voters, yes: [], no: [], until: Date.now() + VOTE_MS };
    this.v = v;
    C.say({ sys: `${C.meName} asks to ${v.text}. ${v.need ? `It needs ${v.need} yes vote${v.need > 1 ? 's' : ''} of the world's ${voters.length} other member${voters.length > 1 ? 's' : ''}.` : 'Nobody else is a member: it passes.'}` });
    if (v.need) C.send('*', { k: 'w.ask', ...this.wire(v) });
    this.decide();
    this.changed();
    return null;
  }
  wire(v) { return { id: v.id, kind: v.kind, arg: v.arg, by: v.by, text: v.text, need: v.need, voters: v.voters, left: Math.max(0, v.until - Date.now()) }; }
  // (a guest) the host asks
  asked(from, m) {
    const C = this.C;
    if (from !== C.hostKey() || !m.id || !VOTE_TEXT[m.kind]) return;
    this.v = { id: String(m.id), kind: m.kind, arg: m.arg || {}, by: String(m.by || 'The host').slice(0, 20), text: VOTE_TEXT[m.kind](m.arg || {}), need: +m.need || 0, voters: Array.isArray(m.voters) ? m.voters : [], yes: [], no: [], until: Date.now() + Math.min(VOTE_MS, +m.left || VOTE_MS) };
    this.mine = null;
    this.changed();
    if (!this.v.voters.includes(C.meKey)) return; // (a vote on removing you: you have none)
    this.g.ui.coopVoteAsk?.(this.v, (yes) => this.vote(yes));
  }
  vote(yes) {
    const v = this.v, C = this.C;
    if (!v || this.mine != null || !v.voters.includes(C.meKey)) return;
    this.mine = yes;
    C.send(C.hostKey(), { k: yes ? 'w.yes' : 'w.no', id: v.id });
    this.changed();
  }
  // (the host) a vote comes in
  answer(from, m, yes) {
    const v = this.v;
    if (!this.C.host || !v || m.id !== v.id || !v.voters.includes(from) || v.yes.includes(from) || v.no.includes(from)) return;
    (yes ? v.yes : v.no).push(from);
    this.C.say({ sys: `${this.C.nameOf(from)} votes ${yes ? 'yes' : 'no'} (${v.yes.length} of ${v.need} needed).` });
    this.C.send('*', { k: 'w.tally', id: v.id, yes: v.yes, no: v.no });
    this.decide();
    this.changed();
  }
  // (the host) passed, failed, or still open: the voters still to vote who are in the world can still carry it
  decide() {
    const v = this.v, C = this.C;
    if (!C.host || !v) return;
    const target = v.kind === 'handoff' ? v.arg.key : null;
    const pass = v.yes.length >= v.need && (!target || v.yes.includes(target));
    if (pass) return this.end(true);
    const open = v.voters.filter((k) => !v.yes.includes(k) && !v.no.includes(k) && C.connOf(k));
    if (v.yes.length + open.length < v.need || (target && (v.no.includes(target) || !C.connOf(target)))) return this.end(false);
    if (Date.now() > v.until) return this.end(false, 'Time is up.');
  }
  end(passed, why = '') {
    const v = this.v, C = this.C;
    this.v = null;
    C.say({ sys: passed ? `The vote passes: ${v.text}.` : `The vote fails${why ? ` (${why.replace(/\.$/, '')})` : ''}: the world stays as it is.` });
    C.send('*', { k: 'w.end', id: v.id, passed });
    this.changed();
    if (passed) this.carryOut(v);
  }
  ended(from, m) {
    if (from !== this.C.hostKey() || this.v?.id !== m.id) return;
    this.v = null; this.mine = null;
    this.changed();
  }
  tick() {
    const now = Date.now();
    if ((this.tickT || 0) > now) return;
    this.tickT = now + 1000;
    if (this.C.host && this.v) this.decide();
    if (this.C.guest && this.v && now > this.v.until + 10000) { this.v = null; this.changed(); } // (the host never said)
    if (this.C.host && this.rewindTo != null) this.tryRewind();
  }
  changed() { this.g.ui.coopVoteBar?.(this.v, this.mine); this.g.ui.partyChanged?.(); }

  // ------------------------------------------------------------------ what passes
  carryOut(v) {
    const C = this.C, S = this.S;
    if (v.kind === 'speed') { S.coopScale = v.arg.speed; C.syncSoon(); return; }
    if (v.kind === 'rewind') { this.rewindTo = v.arg.day; this.tryRewind(); return; }
    if (v.kind === 'remove') { this.remove(v.arg.key, v.arg.name); return; }
    if (v.kind === 'handoff') this.handOff(v.arg.key, v.arg.name);
  }

  // Turning the world back. Not while anyone is in a fight, a scene or down: it waits until nobody is.
  busy() {
    const g = this.g;
    if (['battle', 'scene', 'cutscene', 'cinema', 'dead'].includes(g.mode) || g.S.coopDown) return g.S.player.name;
    for (const R of this.C.players.values()) if (['battle', 'scene', 'cutscene', 'cinema', 'dead'].includes(R.av?.mode) || R.av?.dn) return R.name;
    return null;
  }
  tryRewind() {
    const C = this.C, g = this.g, S = this.S, day = this.rewindTo;
    const who = this.busy();
    if (who) {
      if (!this.waitSaid) { this.waitSaid = true; C.say({ sys: `The world is turned back as soon as nobody is in a fight, a scene or down (${who} is).` }); }
      return;
    }
    this.rewindTo = null; this.waitSaid = false;
    const st = this.load(), past = atDawn(st, day);
    if (!past) { C.say({ sys: 'That dawn is not kept on the host\'s device any more: the world stays as it is.' }); return; }
    const res = rewound(CS.index(S, C.edits()), past.idx, S.npcs);
    CS.applyWhole(S, shareOf(res));
    delete S.coopEvents;
    S.t = past.t;
    this.settle(past);
    this.store(cutAfter(st, day, S, C.edits()));
    g.coopRebuild();
    C.base = CS.index(S, C.edits());
    C.toAll({ t: 'reworld', time: S.t, share: CS.whole(S, C.edits()) });
    C.send('*', { k: 'w.rewound', day });
    C.say({ sys: `The world is turned back to dawn on ${fmtDay(S.t)}. What everyone has stays theirs; what the world remembers is as it was then.` });
    g.ui.toast?.(`The world is turned back to dawn on ${fmtDay(S.t)}.`, 6000);
  }
  // (every game) the clock's day and hour as the world's now, and your standing with the factions as at that dawn
  settle(past) {
    const g = this.g, S = this.S;
    S.lastDay = dayOf(S.t); S.lastHour = Math.floor((S.t % 86400) / 3600);
    g.simAcc = 0;
    if (past?.factions) S.factions = JSON.parse(JSON.stringify(past.factions));
    // (the events after that dawn are still to come: you are asked about them again)
    for (const [id, t] of Object.entries(S.eventAsked || {})) if (!(t < S.t)) delete S.eventAsked[id];
    for (const id of Object.keys(S.eventJoin || {})) delete S.eventJoin[id];
  }
  // (a guest) the host turned the world back: the world came with 'reworld' (coop.js); your own part of it here
  rewoundHere(day) {
    const S = this.S;
    if (!S?.coop) return;
    const st = this.load(), mine = atDawn(st, day);
    this.settle(mine ? { factions: mine.factions } : null);
    if (st) this.store(cutAfter(st, day, S, this.C.edits()));
    this.g.ui.toast?.(`The world is turned back to dawn on ${fmtDay(S.t)}.`, 6000);
  }

  // Removing a member: gone from the members, what they owned no longer held in the world, and sent away if here.
  remove(key, name) {
    const C = this.C, S = this.S, W = C.world;
    W.members = W.members.filter((m) => m.key !== key);
    if (S.coopBuilt) delete S.coopBuilt[key];
    const P = C.connOf(key);
    if (P) {
      C.send(key, { k: 'w.out', why: `The members of ${W.name} voted to remove you from it. Your character is saved on this device; you can only come back in if the host lets you.` });
      setTimeout(() => { if (C.conns?.has(P.conn.peer)) { P.conn.onClose = P.conn.onData = null; P.conn.close(); C.gone(P); } }, 600);
    }
    C.send('*', { k: 'members', members: W.members });
    C.syncSoon();
    void name;
  }
  removedHere(m) {
    const g = this.g, C = this.C;
    C.leave(true);
    g.ui.message?.('Removed from the world', String(m.why || 'You were removed from this world by a vote.').slice(0, 300), () => g.coopQuit());
  }

  // Handing over the host's role: the world closes here and opens on the new host's game under the same code; the
  // others (the old host too) come back in as soon as it is open.
  handOff(key, name) {
    const C = this.C;
    C.send('*', { k: 'w.handoff', to: key, name, code: C.code });
    C.say({ sys: `${name} will host the world. Everyone comes back in on their game in a moment.` });
    setTimeout(() => { if (!C.host) return; const code = C.code; C.leave(true); this.rejoin(code, name); }, 1500);
  }
  handedOff(m) {
    const C = this.C, code = String(m.code || C.code);
    const me = m.to === C.meKey;
    C.leave(true);
    if (me) this.rehost(code); else this.rejoin(code, String(m.name || 'the new host').slice(0, 20));
  }
  // (the new host) open the world under its code, as soon as the old host has let it go
  rehost(code, n = 0) {
    const g = this.g, C = this.C;
    if (n === 0) g.ui.toast?.('You are the host now: opening the world…', 5000);
    if (g.S?.coop) g.S.coop.code = code;
    C.openHost().then((c) => { if (c) { g.ui.coopChanged?.(); C.say({ sys: 'You host the world now.' }); } }).catch((e) => {
      if (n + 1 < HANDOFF_TRIES) { setTimeout(() => this.rehost(code, n + 1), HANDOFF_EVERY); return; }
      g.ui.message?.('Couldn\'t open the world', `${e.message || e}\n\nYou can go on playing it alone, and open it again from the co-op panel.`);
    });
  }
  // (everyone else) back in, to the new host
  rejoin(code, name, n = 0) {
    const g = this.g, C = this.C;
    if (n === 0) g.ui.toast?.(`${name} is the host now: coming back in…`, 5000);
    const again = (why) => {
      if (C.role) return;
      if (n + 1 < HANDOFF_TRIES) { setTimeout(() => this.rejoin(code, name, n + 1), HANDOFF_EVERY); return; }
      g.ui.message?.('Couldn\'t come back in', `${why || `${name}'s world did not open.`} Your character is saved on this device: open the world again from Online.`, () => g.coopQuit());
    };
    C.join(code, {
      waiting: () => {},
      denied: (why) => { C.leave(true); g.ui.message?.('Couldn\'t come back in', `${why} Your character is saved on this device.`, () => g.coopQuit()); },
      create: () => { C.leave(true); again('Your character in this world could not be found on this device.'); },
    }).catch((e) => again(e.message));
  }
}
