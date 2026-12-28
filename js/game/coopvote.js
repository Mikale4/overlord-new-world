// Votes in a co-op world (docs/ONLINE.md, The host and votes). The host can ask for changes to the world itself, never
// to another player's character or to what they own, and each passes only with a majority of the world's other
// members voting yes (online and in the world to vote):
//   - turning the world back to any dawn since it began, back to its first morning on Day 1: the date and the story
//     go back, nobody's progress does, and whoever has died since lives again;
//   - the clock's speed;
//   - removing a member from the world (their character leaves with them, kept on their device).
// A majority of *all* the other members, not only of those online (with 4 others, 3 must vote yes), so a host cannot
// wait until only one friend is on; a rewind needs only two people, the host and one other player online in the
// world voting yes (the owner asked for it). A member being removed has no vote on it.
//
// The dawns: every player's game keeps the shared world as it was at every dawn since they first played it (and that
// first time), on their own device: the latest whole, each before it as what changed from it to the next. With each,
// the player's own standing with the factions, which a rewind sets back on each player's game from their own copy.
// The world's first morning (Day 1, as a new world begins) can always be gone back to: a device that never kept it
// builds it as a new game does (Game.startingWorld).
import * as CS from './coopsync.js';
import * as LS from './localsave.js';
import { backFromRoad } from '../sim/roamers.js';
import { hellsingOnline } from '../sim/hellsing.js';
import { sorcerersOnline } from '../sim/jujutsu.js';
import { HOUR, START_TIME, dayOf, fmtDay, fmtClock } from '../sim/time.js';
import { DIFFICULTY, diffId } from '../rpg/difficulty.js';

const { SEP } = CS;
// Every dawn is kept: only a device with no room left lets the oldest go (CoopVote.store), and the first morning can
// be built again even then.
export const SNAP_DAYS = Infinity;
const DAWN = 6 * HOUR;
export const VOTE_MS = 120000;
export const SPEEDS = [10, 20, 30];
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
// children of players' families, a fiancé(e) or spouse, someone of the story a player let go (sim/roamers.js). (A
// one-of-a-kind recruit stays with whoever has them.)
export function keepPerson(n) {
  if (!n || typeof n !== 'object') return false;
  return !!(n.inParty || n.guildNPC || n.lairNPC || n.lairAt || n.leftAt != null || (n.romance || 0) >= 3
    || n.role === 'guild_npc' || n.role === 'lair_member' || (!n.canon && (n.role === 'tenant' || n.role === 'child')));
}
const top = (p) => { const i = p.indexOf(SEP); return i < 0 ? p : p.slice(0, i); };
const pid = (p) => p.split(SEP)[1];

// The shared world turned back: cur and past are indexes (coopsync.js index) of now and of the dawn. people: S.npcs
// now (to see who stays as they are); t: the dawn's time. What comes back is the index of the world as it will be.
// Whoever died or was lost after that dawn is back: the story's people as they were then, and the players' own people
// (who stay as they are now) alive again where they are. Someone already dead at that dawn stays dead.
export function rewound(cur, past, people = {}, t = null) {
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
  for (const id of kept) {
    const n = people[id], pre = 'npcs' + SEP + id + SEP;
    // a recruit who stays with a player stays recruited: the story does not send them back out to be met again
    const joined = n?.story && (n.guildNPC || n.lairNPC) ? 'flags' + SEP + n.story + '.joined' : null;
    if (joined && cur.has(joined)) out.set(joined, cur.get(joined));
    // (the Wise King of the Forest, sworn to a player: it is not in its hollow for Momon to find: sim/director.js)
    const sworn = 'flags' + SEP + 'hamsuke.player';
    if (id === 'hamsuke' && cur.has(sworn)) out.set(sworn, cur.get(sworn));
    if (t == null || out.get(pre + 'alive') !== 'false') continue;
    const when = out.has(pre + 'deathT') ? JSON.parse(out.get(pre + 'deathT')) : null;
    if (typeof when !== 'number' || when < t) continue; // (dead before that dawn, or let go rather than killed)
    out.set(pre + 'alive', 'true');
    out.delete(pre + 'deathCause'); out.delete(pre + 'deathT');
    if (n?.story) { out.delete('flags' + SEP + n.story + '.dead'); }
  }
  return out;
}
// (each player's game, after a rewind) The people of yours who died or were lost (left your lair, were driven out,
// scattered) and are back in the world: your record of them as gone is let go. Returns their ids (Game.reviveFallen
// puts them back where they served).
export function reviveOwn(S) {
  const back = [];
  for (const [id, m] of Object.entries(S.made || {})) {
    if (!m?.gone || S.npcs?.[id]?.alive === false || !S.npcs?.[id]) continue;
    delete m.gone;
    back.push(id);
  }
  back.push(...backFromRoad(S, S.t)); // (and those of the story you let go since, on the road: sim/roamers.js)
  return back;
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
  rewind: (a) => (a.fresh ? `start the world over from Day 1, with the chests opened since full again` : `turn the world back to dawn on ${fmtDay(a.t)} (${fmtClock(a.t)})`),
  speed: (a) => `set the clock to ${a.speed}× (a day lasts ${Math.round(1440 / a.speed)} real minutes)`,
  remove: (a) => `remove ${a.name} from the world`,
  difficulty: (a) => `set the world's difficulty to ${DIFFICULTY[a.diff]?.name || 'Normal'}`,
};
// How many yes votes pass a vote among n voters: a majority of all of them.
export const needed = (n) => (n > 0 ? Math.floor(n / 2) + 1 : 0);
// A rewind needs two people: the host who asks, and one other player in the world voting yes (owner's ask).
export const REWIND_YES = 1;
export const neededFor = (kind, n) => (kind === 'rewind' ? Math.min(REWIND_YES, n) : needed(n));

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
    C.on('w.out', (from, m) => { if (from === C.hostKey()) this.removedHere(m); });
    C.on('members', (from, m) => { if (from === C.hostKey() && Array.isArray(m.members) && C.world) C.world.members = m.members.filter((x) => x?.key).map((x) => ({ key: String(x.key), name: String(x.name || '?').slice(0, 20) })); this.g.ui.partyChanged?.(); });
    C.listen('left', (key) => { if (this.C.host && this.v) this.decide(); void key; });
    C.listen('reset', () => { this.v = null; this.mine = null; this.g.ui.coopVoteBar?.(null); });
    (C.ticks ||= []).push(() => this.tick());
  }
  get S() { return this.g.S; }

  // ------------------------------------------------------------------ the dawns kept on this device
  key() { return this.g.savePrefix() + 'coopsnap_' + this.S.coop.id; }
  load() { return LS.json(this.key()); }
  store(st) {
    this.seen = { id: this.S.coop.id, day: st.latest?.day ?? -1 }; // (so the hourly look need not read it all back)
    // (no room on the device: the oldest dawns go first, then the attempt is given up)
    for (;;) {
      try { LS.set(this.key(), JSON.stringify(st)); return true; } catch { /* full */ }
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
  // newest first; the world's first morning too, when this device never kept it and the game can build it
  dawns() {
    const out = dawns(this.load()), first = dawnOf(START_TIME);
    if (this.g.startingWorld && !out.some((d) => d.day === first)) out.push({ day: first, t: START_TIME, first: true });
    return out.filter((d) => d.t < this.S.t - 60);
  }
  // The world at a dawn: kept on this device, or the first morning built as a new world begins (Game.startingWorld:
  // its people, story and markets as new; the land as it is now, for what players have dug and built is theirs).
  pastAt(st, day) {
    const kept = atDawn(st, day);
    if (kept || day !== dawnOf(START_TIME) || !this.g.startingWorld) return kept;
    const W = this.g.startingWorld();
    return { idx: CS.index(W, this.C.edits()), t: START_TIME, factions: W.factions, first: true };
  }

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
    if (kind === 'handoff') return 'Close the session first. Any member can then host it.';
    if (kind === 'remove' && !C.world.members.some((m) => m.key === arg.key)) return 'They are not a member.';
    if (kind === 'difficulty' && (!DIFFICULTY[arg.diff] || arg.diff === 'insane')) return 'Insane can only be chosen when a world is made.';
    if (kind === 'difficulty' && arg.diff === diffId(this.S)) return 'The world is at that difficulty already.';
    const voters = this.voters(kind, arg);
    const v = { id: Date.now().toString(36), kind, arg, by: C.meName, text: VOTE_TEXT[kind](arg), need: neededFor(kind, voters.length), voters, yes: [], no: [], until: Date.now() + VOTE_MS };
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
    const pass = v.yes.length >= v.need;
    if (pass) return this.end(true);
    const open = v.voters.filter((k) => !v.yes.includes(k) && !v.no.includes(k) && C.connOf(k));
    if (v.yes.length + open.length < v.need) return this.end(false);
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
    if (v.kind === 'rewind') { this.rewindTo = v.arg.day; this.fresh = !!v.arg.fresh && v.arg.day === dawnOf(START_TIME); this.tryRewind(); return; }
    if (v.kind === 'remove') { this.remove(v.arg.key, v.arg.name); return; }
    // (rpg/difficulty.js: shared, so it goes to everyone with the rest of the world)
    if (v.kind === 'difficulty' && DIFFICULTY[v.arg.diff] && v.arg.diff !== 'insane') { S.difficulty = v.arg.diff; C.syncSoon(); C.say({ sys: `The world's difficulty is now ${DIFFICULTY[v.arg.diff].name}.` }); return; }
  }

  // Turning the world back. Not while anyone is in a fight, a scene or down: it waits until nobody is.
  busy() {
    const g = this.g;
    if (['battle', 'scene', 'cutscene', 'cinema', 'trial', 'dead'].includes(g.mode) || g.S.coopDown) return g.S.player.name;
    for (const R of this.C.players.values()) if (['battle', 'scene', 'cutscene', 'cinema', 'trial', 'dead'].includes(R.av?.mode) || R.av?.dn) return R.name;
    return null;
  }
  tryRewind() {
    const C = this.C, g = this.g, S = this.S, day = this.rewindTo;
    const who = this.busy();
    if (who) {
      if (!this.waitSaid) { this.waitSaid = true; C.say({ sys: `The world is turned back as soon as nobody is in a fight, a scene or down (${who} is).` }); }
      return;
    }
    const fresh = !!this.fresh;
    this.rewindTo = null; this.waitSaid = false; this.fresh = false;
    const st = this.load(), past = this.pastAt(st, day);
    if (!past) { C.say({ sys: 'That dawn is not kept on the host\'s device any more: the world stays as it is.' }); return; }
    const res = rewound(CS.index(S, C.edits()), past.idx, S.npcs, past.t);
    const epoch = (S.coopRewind || 0) + 1;
    CS.applyWhole(S, shareOf(res));
    hellsingOnline(S, S.coop?.founder === C.meKey); // (a dawn before he was in the game: sim/hellsing.js)
    sorcerersOnline(S, S.coop?.founder === C.meKey);
    // (a fresh start from Day 1: the chests opened since are full again, as they were: Game.freshChests)
    if (fresh && g.freshChests) S.chests = g.freshChests(S.chests);
    S.coopRewind = epoch;
    delete S.coopEvents;
    S.t = past.t;
    this.settle(past);
    // (the world as it is now is that dawn's: kept, even on a device that had kept none, the first morning built)
    this.store(cutAfter(st || { latest: null, back: [] }, day, S, C.edits()));
    g.coopRebuild();
    C.base = CS.index(S, C.edits());
    C.toAll({ t: 'reworld', time: S.t, share: CS.whole(S, C.edits()) });
    C.send('*', { k: 'w.rewound', day });
    C.say({ sys: `The world is turned back to dawn on ${fmtDay(S.t)}${fresh ? ', and the chests opened since are full again' : ''}. What everyone has stays theirs; what the world remembers is as it was then.` });
    g.ui.toast?.(`The world is turned back to dawn on ${fmtDay(S.t)}.`, 6000);
  }
  // (every game) the clock's day and hour as the world's now, and your standing with the factions as at that dawn
  settle(past) {
    const g = this.g, S = this.S;
    S.lastDay = dayOf(S.t); S.lastHour = Math.floor((S.t % 86400) / 3600);
    g.simAcc = 0;
    if (past?.factions) S.factions = JSON.parse(JSON.stringify(past.factions));
    // your own people who died since then are alive again in the world: back where they served
    const back = reviveOwn(S);
    if (back.length) g.reviveFallen?.(back);
    // (the events after that dawn are still to come: you are asked about them again)
    for (const had of [S.eventAsked, S.eventSkip]) for (const [id, t] of Object.entries(had || {})) if (!(t < S.t)) delete had[id];
    for (const id of Object.keys(S.eventJoin || {})) delete S.eventJoin[id];
  }
  // (a guest) the host turned the world back: the world came with 'reworld' (coop.js); your own part of it here
  rewoundHere(day) {
    const S = this.S;
    if (!S?.coop) return;
    const st = this.load(), mine = this.pastAt(st, day);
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
}
