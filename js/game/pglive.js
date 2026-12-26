// The Ranked Ladder's live matches (owner's request, verbatim: "You know in Pokemon Showdown where you can watch live
// matches, like you can spectate matches that are currently going on? You should have that here as well").
//
// The house's teams challenge each other, and players' defences, one to three times an hour (server/worker.js pgHand).
// Each of those matches takes the time a match takes: it starts when the ladder makes it, its teams walk out
// (LIVE_LEAD), and then a turn is fought every LIVE_TURN, until it is won or the bell rings; only then does its result
// reach the ladder. The game that asked for it fights it with the battle engine on a thread of its own (pground.js
// unseen) and keeps it packed every so many turns (rpg/battlepack.js), so that anyone who comes to watch sits down at
// the turn it stands at and sees the rest of the very same fight: same teams, same seed, same dice. Nothing is made up
// for the watcher, and nothing waits for them: a match nobody watches ends all the same.
//
// The save program keeps the list of what is on (GET /pg, live), so in an online world everyone sees every match,
// whoever's game is fighting it, and a match goes on where its clock stands when its game is loaded again. Matches owed
// from hours when nobody was playing are not put on here: they are fought out at once (pground.js work).
import * as ARN from '../rpg/arena.js';
import { attendance } from '../rpg/crowd.js';
import { emptyFor } from './pghouse.js';
import { boutSeat, ladderWorld, partySum, PG_GAME, PG_ARENA } from './pground.js';

export const LIVE_LEAD = 15000;           // the teams walk out: nothing is fought yet
export const LIVE_TURN = 1100;            // a turn of a match: the longest (80 rounds of eight, to the bell) takes 12 minutes
export const LIVE_ON = 10;                // about how many are kept going on a ladder at once
const LIVE_HOLD = 13.5 * 60000;           // reported by now whoever is watching: the ladder gives it up at 15 (server PG_TTL)
const LIVE_LONGEST = LIVE_LEAD + 640 * LIVE_TURN + 60000; // another game's match, not heard of for this long, is over
const ASK_GAP = 20000, ASK_IDLE = 120000, SEND_GAP = 30000, LOOK_OPEN = 45000, LOOK_IDLE = 10 * 60000;
const EVERY = 48;                         // how often (in turns) a match is packed as it goes
const DONE_KEEP = 10;

// which of the ladder's tiers a rating is in (0: Copper, and anyone not rated yet)
const tierAt = (st, r) => (r == null || !st?.tiers ? 0 : Math.max(0, st.tiers.filter((T) => r >= T.lo).length - 1));
export class LiveLadder {
  constructor(P) {
    this.P = P;
    this.on = new Map();   // the matches this game fights, by id
    this.done = [];        // the last ones that ended while you played: { a, b, won, rounds, decision, t }
    this.skew = 0;         // the save program's clock less this one's
    this.w = null;
    this.want = LIVE_ON;   // how many to keep going
    this.open = 0;         // when the ladder was last on your screen (ui/pgui.js)
  }
  now() { return Date.now() + this.skew; }
  saw(st) { if (st?.now) this.skew = st.now - Date.now(); }
  // The turn match m stands at by its clock (0 while the teams walk out), and whether it has run out.
  turnOf(m, now = this.now()) { return Math.max(0, Math.floor((now - m.at - LIVE_LEAD) / LIVE_TURN)); }
  over(m, now = this.now()) {
    if (m.res) return this.turnOf(m, now) >= m.res.turns;
    if (m.theirs && this.P.looked > m.t0 && this.P.st?.live && !this.P.st.live.some((x) => x.id === m.id)) return true; // (the game that fights it has reported it)
    return now - m.at > LIVE_LONGEST;
  }
  roundOf(m, now = this.now()) { return ARN.boutRounds(this.turnOf(m, now), m.n || 8); }
  // Is one of a match's teams not there in your world (pghouse.js emptyFor: disbanded, or not formed yet)?
  notHere() { const no = new Set(emptyFor(this.P.g.S).map((id) => 'h~' + id)); return (m) => no.has(m.A.key) || no.has(m.B.key); }
  // Everything on now, for the ladder's page: this game's matches and the others' of this world. Your own defence first,
  // then the highest rated.
  list() {
    const S = this.P.g.S;
    if (!S || this.w !== ladderWorld(S)) return [];
    const now = this.now(), rows = [...this.on.values()].filter((m) => !m.sent && !m.void);
    for (const x of this.P.st?.live || []) if (!x.mine && !this.on.has(x.id)) rows.push({ id: x.id, at: x.at, A: x.a, B: x.b, w: x.w || [], n: (x.a.sum?.length || 4) + (x.b.sum?.length || 4), theirs: true, t0: Infinity });
    const me = this.P.st?.me?.key, mine = (m) => (me && m.B.key === me ? 1 : 0), none = this.notHere();
    return rows.filter((m) => !this.over(m, now) && !none(m)).sort((x, y) => mine(y) - mine(x) || Math.max(y.A.r || 0, y.B.r || 0) - Math.max(x.A.r || 0, x.B.r || 0));
  }
  // Is this team (its key on the ladder) fighting now? The match, or null.
  of(key) { return this.list().find((m) => m.A.key === key || m.B.key === key) || null; }

  // ---------------------------------------------------------------------------------------- the matches of this game
  async tick() {
    const P = this.P, g = P.g;
    if (this.busy || P.busy || !g.S || P.why()) return;
    const w = ladderWorld(g.S), here = () => g.S && ladderWorld(g.S) === w;
    this.busy = true;
    try {
      if (this.w !== w) { this.w = w; this.on.clear(); this.done = []; this.askAt = this.sentAt = 0; }
      const looking = this.seat?.theirs || Date.now() - this.open < 6000;
      if (!P.st || P.w !== w || Date.now() - (P.looked || 0) > (looking ? LOOK_OPEN : LOOK_IDLE)) { await P.look(); if (!here()) return; }
      const st = P.st;
      if (!st?.live || !st.house) return; // a save program from before this, or a ladder never opened in this world
      await P.house();
      // matches this account's game was fighting when it was last closed: they go on where their clocks stand
      for (const x of st.live) if (x.mine && !this.on.has(x.id) && !this.gone?.has(x.id)) { const m = await this.fetch(x.id); if (!here()) return; if (m && m !== 'new') this.put(m); }
      const none = this.notHere(); // (its leader joined you, or died, while it was on: called off, and nobody's rating moves)
      for (const m of this.on.values()) if (!m.watched && !m.sent && none(m)) m.void = true;
      await this.send();
      if (!here() || Date.now() < (this.askAt || 0)) return;
      const free = this.want - this.list().length;
      if (free < Math.min(3, this.want) || !(st.round?.due > (st.round.owed || 0) || this.list().length < 3)) return;
      const r = await P.req('POST', '/pg/chores', { n: Math.min(8, free), ...P.storyNow() }); // (never a team that is not there in your world: a guest's party while the guest is with you)
      if (!here()) return;
      if (r?.now) this.saw(r);
      const got = r?.chores || [];
      this.askAt = Date.now() + (got.length ? ASK_GAP : ASK_IDLE);
      for (const C of got) { const m = this.made(C); if (m) this.put(m); }
      if (got.length) await P.look();
    } catch (e) { console.warn('live matches', e); this.askAt = Date.now() + ASK_IDLE; } finally { this.busy = false; }
  }
  // A match as the save program hands it over (pgHand, or /pg/live), as this game keeps it, or null if this version of
  // the game can't build it.
  made(C) {
    const Z = this.P.sidesOf(C), { a, b } = Z || {};
    return Z && { empty: Z.empty, w: C.w || [], id: C.id, at: C.at || this.now(), at0: C.at || this.now(), seed: C.seed, a, b, A: this.row('h~' + a.house, a), B: this.row(C.bKey, b), n: 8, marks: [] };
  }
  row(key, x) {
    const st = this.P.st, seen = (st?.tiers || []).flatMap((T) => T.top).find((r) => r.key === key), house = x.house && st?.houses?.[x.house];
    return { key, name: x.name, lvl: x.lvl, r: house?.r ?? seen?.r ?? null, w: house?.w ?? seen?.w, l: house?.l ?? seen?.l, g: x.g || 0, at: x.at || 0, sum: x.sum || partySum(x.kit?.chars || []), ...(x.house ? { house: 1 } : {}) };
  }
  async fetch(id) {
    try { const r = await this.P.req('GET', `/pg/live?id=${encodeURIComponent(id)}`); this.saw(r); return r?.match ? this.made(r.match) || 'new' : null; } catch (e) { this.said = e.status ? e.message : ''; (this.gone ||= new Set()).add(id); if (!e.status) throw e; return null; }
  }
  // Onto the list, and fought to its end unseen: its result is known to this game from then on, and told to nobody
  // before the match has run its time.
  put(m) {
    const P = this.P;
    if (this.on.has(m.id)) return;
    this.on.set(m.id, m);
    if (m.empty) { m.void = true; m.at = 0; return; } // nobody is left in that team: called off
    P.unseen(m.a, m.b, m.seed, { every: EVERY, mark: (k) => { if (this.on.has(m.id)) m.marks.push(k); } })
      .then((r) => { m.res = r; m.n = r.n || m.n; P.emit(); })
      .catch((e) => { console.warn('live match', m.id, e); this.on.delete(m.id); });
  }
  // The matches whose time has run out: their results, to the ladder. One being watched waits for its watcher.
  async send() {
    const P = this.P, now = this.now();
    for (const m of this.on.values()) { const k = this.turnOf(m, now); while (m.marks.length > 1 && m.marks[1].turn <= k) m.marks.shift(); if (!m.res && !m.void && now - m.at0 > 15 * 60000) this.on.delete(m.id); }
    for (const m of this.on.values()) if (m.res && !m.watched && this.over(m, now)) this.ended(m);
    const due = [...this.on.values()].filter((m) => m.void || (m.res && (now - m.at0 > LIVE_HOLD || (!m.watched && this.over(m, now))))).slice(0, 8);
    if (!due.length || Date.now() - (this.sentAt || 0) < SEND_GAP) return;
    this.sentAt = Date.now();
    for (const m of due) m.sent = true;
    try {
      await P.req('POST', '/pg/chores/result', { list: due.map((m) => (m.void ? { id: m.id, void: true } : { id: m.id, won: m.res.winner === 'a', rounds: m.res.rounds, decision: !!m.res.decision })), game: PG_GAME });
    } catch (e) {
      if (!e.status) { for (const m of due) m.sent = false; throw e; } // (never got there: again in a while. Refused: it is over already)
    }
    for (const m of due) this.on.delete(m.id);
    await P.look();
  }
  ended(m) {
    if (this.done.some((x) => x.id === m.id)) return;
    this.done.unshift({ id: m.id, A: m.A, B: m.B, won: m.res.winner === 'a', rounds: m.res.rounds, decision: !!m.res.decision, t: Date.now() });
    this.done.length = Math.min(this.done.length, DONE_KEEP);
  }

  // --------------------------------------------------------------------------------------------------- watching one
  // Sit down at a match, at the turn it stands at, on the sand of the arena you are at (arena) if you are there. What
  // you see is the match itself. You may leave at any time; one that this game fights waits for you to see it out.
  async watch(id, arena = PG_ARENA) {
    const P = this.P, g = P.g;
    if (this.sitting) return;
    this.sitting = id; P.err = ''; P.emit();
    let m = this.on.get(id), bt = null;
    try {
      const theirs = !m;
      if (!m) m = await this.fetch(id);
      if (m === 'new') throw new Error('That match is between teams this version of the game doesn\'t know. Reload the page to get the latest version.');
      if (!m || this.over(m)) throw new Error((!m && this.said) || 'That match has just ended.');
      m.watched = true; m.theirs = theirs; m.t0 = Date.now();
      const k = this.turnOf(m), from = [...m.marks].reverse().find((x) => x.turn <= k);
      bt = await boutSeat(g, m.a, m.b, m.seed, k, from?.P || null, m.res ? m.n : undefined);
      if (!bt) throw new Error('That match has just ended.');
      if (!['explore', 'dialogue'].includes(g.mode) || (g.ui && !g.ui.modal?.classList?.contains('arena'))) throw new Error('You left before you were in your seat.');
    } catch (e) { if (m?.id) m.watched = false; P.err = e.message || String(e); this.sitting = null; P.emit(); return; }
    this.sitting = null; this.seat = m;
    const nm = (r) => (r.house ? r.name : `${r.name}'s defence`), started = Date.now(), at = g.world?.plan?.meta?.arena;
    g.spectateBout(at && (at.id || 'arwintar') === arena ? arena : null, null, null, {
      attend: attendance('ladder', { tier: Math.max(tierAt(P.st, m.A?.r), tierAt(P.st, m.B?.r)), of: P.st?.tiers?.length }), // by the better of the two
      battle: bt, flat: true, title: `The Ranked Ladder: ${nm(m.A)} against ${nm(m.B)}`, nameA: nm(m.A), nameB: nm(m.B), note: 'a live match of the Ranked Ladder', from: bt.turn ? `Live, from round ${ARN.boutRounds(bt.turn, m.n)}` : 'Live, from the first turn',
      live: { over: () => this.over(m), n: m.n },
      onDone: (r) => {
        m.watched = false; this.seat = null;
        // seen to its end: it is over now. Left before: it goes on from the turn you left it at
        const at = r.left ? r.turn : m.res?.turns ?? r.turn;
        m.at = this.now() - LIVE_LEAD - at * LIVE_TURN;
        if (m.res && !r.left && r.winner !== m.res.winner) console.error('a live match ended otherwise than it was fought unseen', m.id, m.res, r);
        this.lastWatch = { id: m.id, ms: Date.now() - started, ...r };
        if (g.mode === 'explore' && !g.ui?.modal) g.ui?.openArena?.(arena, null, 'ranked');
        this.sentAt = 0; this.tick();
      },
    });
  }
}
