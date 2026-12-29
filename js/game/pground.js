// The Ranked Ladder in every arena, and the trading post at E-Rantel's Proving Ground (docs/ONLINE.md, The Proving
// Ground expansion), on the save program (server/worker.js, provingGround). (Owner's rule) Every world has a ladder of
// its own, from its first day: the players of that world and that world's own house teams (ladderWorld).
//
// - The Ranked Ladder (the Ranked Ladder tab of all three arenas, js/ui/pgui.js). Put up a defence of four, chosen
//   from you, your party, the guild's people you made and your lair's members. Find opponent: the save program picks
//   a defence near your rating and level, and the seed of the fight. You see their four, then choose your four to
//   attack with (the last four are remembered). You fight it as any fight of yours: your four by hand, or on Auto
//   (Game.spectateBout with o.play), the defence on Auto; or take just the result, both sides on Auto, fought in a
//   background thread (pgwork.js) so the game never stalls. Ratings move as in chess (the Elo reckoning). A win pays the marks of an even bout at the arena you
//   fought from (RANKED_WIN), and every one of a day's ranked fights pays fame there, win or lose (rankedFame).
//   Fifteen bouts a day of the game (server PG_BOUTS); a bout found and never fought counts as a loss. Nothing is stolen in a bout, nothing it does to
//   anyone's gear is kept (the bout fights copies), and what was learned in it is (learned).
// - House teams (pghouse.js) climb the same ladder: forty generated teams and the curated ones (Darkness, Sebas and
//   Solution, the King's blades, the Swords of Darkness, Foresight, the lizardmen, the Pleiades, Frieren and Rimuru,
//   the Tomb's four, Jaldabaoth and his Evil Lords, Shalltear and her Brides, Six Arms, the Eight Fingers' leaders,
//   Blue Rose). The game sends their list (/pg/house); each game builds a house team itself from its id and how many
//   times it has been beaten (each defeat, to anyone, makes it stronger). Each challenges 1 to 3 times an hour, and
//   (owner's rule) every one of those bouts is really fought: a game being played asks for a few at a time (/pg/chores),
//   fights them unseen on a thread of their own and reports who won (work). Nothing is settled by rating, level or
//   dice; with nobody playing the ladder waits. Tiers (Copper to Adamantite) come from rating alone.
// - The trading post. Put up something from your pack at a price; anyone on any world can buy it. What you buy, what
//   you sold and what you took back waits for you at the post, and is handed over the next time you look in (any of
//   your saves), so nothing is lost if the connection drops halfway.
//
// Honest about its limits: the save program decides who fights whom, the seed, the ratings and who gets what at the
// post, and a listing can be bought only once. It doesn't fight the bouts itself (a Worker on Cloudflare's free plan
// gets far less computing per request than a fight takes), so the result is the one a player's game reports; and
// defences and things for sale come from saves kept in players' own browsers. Someone who changes the game's code or
// their save could lie about either.
import { ITEMS } from '../data/items.js';
import { CLASSES } from '../data/classes.js';
import * as CH from '../rpg/character.js';
import * as ARN from '../rpg/arena.js';
import { attendance } from '../rpg/crowd.js';
import { unpackBattle } from '../rpg/battlepack.js';
import { kitUnits } from './coopaway.js';
import { fmtCoins } from '../core/math.js';
import * as LR from '../rpg/lair.js';
import { MONSTERS } from '../data/monsters.js';
import { ABILITIES } from '../data/abilities.js';
import { absorb } from '../sim/rimuru.js';
import { dayOf } from '../sim/time.js';
import { LiveLadder } from './pglive.js';
import { LadderMates, ownerOf } from './pgmates.js';
import { houseKnown, houseStory, HOUSE_VER, houseRows, houseTeam, houseMonUnits, emptyFor, withIds } from './pghouse.js';

export const PG_ARENA = 'erantel';
// What a win on the Ranked Ladder earns at the arena you fought it from: the fame and marks of an even bout there
// (rpg/arena.js DIFF.even), whose day's card the ladder took the place of.
export const RANKED_WIN = { fame: 6, marks: 4 };
// Fame from the ladder (it took the place of the day's card, where a beginner earned fame): each of your first
// RANKED_FAME_BOUTS ranked fights of the day pays fame (as many as there are bouts in a day, server PG_BOUTS: owner,
// "make all 15 fights pay fame"), a win RANKED_WIN.fame and a loss RANKED_LOSS_FAME; after them a
// win pays its marks and no fame, and a loss costs nothing. Counted in the save (S.pgFame), by the game's day.
export const RANKED_FAME_BOUTS = 15, RANKED_LOSS_FAME = 2;
export function rankedFame(S, won) {
  const d = dayOf(S.t), F = (S.pgFame && S.pgFame.d === d) ? S.pgFame : (S.pgFame = { d, n: 0 });
  const paid = F.n < RANKED_FAME_BOUTS;
  F.n++;
  return { fame: paid ? (won ? RANKED_WIN.fame : RANKED_LOSS_FAME) : 0, left: Math.max(0, RANKED_FAME_BOUTS - F.n) };
}
// (a friend's bout pays nothing once the day's are used up: game/pgmates.js fought)
// how many of today's ranked fights are still to pay fame (without counting one)
export const fameLeft = (S) => Math.max(0, RANKED_FAME_BOUTS - (S.pgFame?.d === dayOf(S.t) ? S.pgFame.n : 0));
export const PG_GAME = 'onw-pg-1';
export const PG_MID = { x: 0.5, y: 20, z: 0.5 }; // where a bout fought unseen is fought (one falls out the same anywhere on a level floor)
export const OLD = 'The save program hasn\'t been updated for this yet. Whoever runs it has to deploy the latest server/worker.js once.';
// the house teams' bouts fought while you play (work): how often it looks whether to go on, how many it takes at a
// time, how long it waits when there was nothing to fight, and how often it asks the ladder afresh
const WORK_TICK = 5000, WORK_BATCH = 5, WORK_IDLE = 5 * 60000, WORK_LOOK = 10 * 60000;
const PEND_WAIT = 60000; // a sale or purchase that never got an answer is settled after this long
const SEEN_KEEP = 300;

// Can this be sold at the trading post? Not a quest's papers, and not a World Item (each world has its own).
export const tradeable = (id) => { const it = ITEMS[id]; return !!it && it.type !== 'quest' && it.rarity !== 'world' && !it.worldItem; };
const fail = (code, message) => Object.assign(new Error(message), { code });

// A party as it goes onto the ladder: deep copies, everyone at full health and unwounded.
export function partyKit(chars) {
  return { chars: chars.map((c) => CH.freshen(JSON.parse(JSON.stringify(c)))) };
}
export function partySum(chars) {
  return chars.map((c) => ({ n: c.name, c: c.monster ? 'Monster' : Object.keys(c.classes || {}).filter((k) => !CLASSES[k]?.racial).map((k) => CH.className(k, c)).slice(0, 2).join('/') || 'Adventurer', l: CH.totalLevel(c) }));
}
// The Ranked Ladder's teams are four: a defence of four, and four to fight with.
export const PG_TEAM = 4;
// Every character of yours who can go on the ladder for you: you, your party (those waiting somewhere too), and your
// people at the guild, at home or in your lair (rpg/lair.js), wherever they are, alive. Not one away with a caravan.
export function rosterOf(g) {
  const S = g.S, out = [], seen = new Set();
  // (nor one of the Tomb's people, with you only for a piece of work: game/tombmission.js)
  const add = (c) => { if (c && !seen.has(c) && !c.caravan && !c.mission) { seen.add(c); out.push(c); } };
  const alive = (id) => S.npcs?.[id]?.alive !== false;
  add(S.player);
  for (const id of S.party || []) if (alive(id)) add(S.companions[id]);
  for (const [id, m] of Object.entries(S.made || {})) if (!m.gone && !m.pending && alive(id)) add(S.companions[id]);
  if (S.lair && !S.lair.lost) for (const id of LR.members(S)) if (alive(id)) add(S.companions[id]);
  return out;
}
export const keyOf = (g, c) => (c === g.S.player ? 'player' : c.id);
// A defence put up before the ladder was four against four (a whole party, up to eight) is faced as its strongest
// four, in its order (the save program does the same: server/worker.js pgFour).
export function fourOf(chars) {
  if (!Array.isArray(chars) || chars.length <= PG_TEAM) return chars || [];
  const keep = new Set(chars.map((c, i) => [i, CH.totalLevel(c)]).sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, PG_TEAM).map(([i]) => i));
  return chars.filter((_, i) => keep.has(i));
}
// The characters for a list of keys ('player' or a companion's id), those still on your roster, in that order.
export function pickChars(g, keys) {
  const R = rosterOf(g);
  return (keys || []).map((k) => R.find((c) => keyOf(g, c) === k)).filter(Boolean);
}
// The keys that can still be picked: yours on your roster, and those of the players in your party (pgmates.js), in order.
export function liveKeys(g, keys) {
  const own = new Set(rosterOf(g).map((c) => keyOf(g, c))), M = g.pg?.mates;
  return (keys || []).filter((k) => (ownerOf(k) ? !!M?.live(k) : own.has(k)));
}
// Who a list of keys is, yours and your friends' (a friend's as their game last showed them), in that order.
export const charsOf = (g, keys) => (keys || []).map((k) => g.pg?.charOf(k)).filter(Boolean);
// A side of a bout as battle units. A party a player entered: as entered. A house team (game/pghouse.js): built from
// its id, as you face it in your world. Throws if a party holds something this version of the game doesn't know.
// A house team as a bout's side faces it: in the world of side.with (the story's people in the service of the player
// whose defence it challenges, and those dead in that world: a house team's challenge, work) or else in yours, after
// side.g defeats (pghouse.js growth).
export function houseOf(g, side) {
  const ids = Array.isArray(side.with) ? Object.fromEntries(side.with.map((k) => [k, true])) : null;
  const you = ids ? { companions: ids, houseGone: ids, sent: true } : g.S;
  return houseTeam(side.house, you, side.g || 0);
}
export function sideUnits(g, side, key, as) {
  const ctx = { sun: false, forest: false, night: false };
  if (side?.house) {
    const T = houseOf(g, side);
    if (!T) throw new Error(`a team of the house (${side.house}) this version doesn't know`);
    return [...kitUnits(g, { chars: T.chars }, key, as, ctx), ...houseMonUnits(T, key, as)];
  }
  // (fresh, whatever state they were entered in: a defence put up wounded does not stand wounded)
  return kitUnits(g, partyKit(fourOf(side.kit?.chars)), key, as, ctx);
}
// The two sides of a bout as battle units: yours as allies, theirs as foes (on Auto; yours too, unless you fight it).
export function boutUnits(g, mine, theirs) {
  return { a: sideUnits(g, mine, 'pga', 'ally'), b: sideUnits(g, theirs, 'pgb', 'enemy') };
}
// An unseen bout of the ladder: fought on a thread of its own (game/pgwork.js) where the browser gives one, so a long
// one (at high levels a bout can go to the bell, eighty rounds, and take half a minute) never stalls the game; here, a
// few turns at a time between frames, where it doesn't. a, b: the sides as sideUnits takes them. The same fight either
// way: { winner, rounds, decision }. The thread is started when first wanted, and closed when it has sat idle a while.
let W = null, wSeq = 0, wTimer = 0;
const wWait = new Map();
function pgThread() {
  if (W !== null) return W || null;
  if (typeof Worker === 'undefined' || typeof window === 'undefined') { W = false; return null; }
  try { W = new Worker(new URL('./pgwork.js', import.meta.url), { type: 'module' }); } catch { W = false; return null; }
  W.onmessage = (e) => {
    const p = wWait.get(e.data?.id);
    if (p && e.data.mark) { p.mark?.(e.data.mark); return; }
    if (p) { wWait.delete(e.data.id); if (e.data.err) p.no(new Error(e.data.err)); else p.ok(e.data.r); }
    if (!wWait.size) { clearTimeout(wTimer); wTimer = setTimeout(() => { if (!wWait.size && W) { W.terminate(); W = null; } }, 90000); }
  };
  // a browser that can't run it (an old one, without module workers): here from now on
  W.onerror = (e) => { e?.preventDefault?.(); const ps = [...wWait.values()]; wWait.clear(); W?.terminate?.(); W = false; for (const p of ps) p.no(Object.assign(new Error('no thread'), { code: 'thread' })); };
  return W;
}
// o.every, o.mark({ turn, P }): the battle packed every so many turns, as it goes (game/pglive.js).
export async function boutAway(g, a, b, seed, o = {}) {
  const w = pgThread();
  if (w) {
    clearTimeout(wTimer);
    const you = Object.keys(g.S?.companions || {});
    try { return await new Promise((ok, no) => { const id = ++wSeq; wWait.set(id, { ok, no, mark: o.mark }); w.postMessage({ id, a, b, seed, you, every: o.mark ? o.every : 0 }); }); } catch (e) { if (e.code !== 'thread') throw e; }
  }
  const A = sideUnits(g, a, 'pga', 'ally'), B = sideUnits(g, b, 'pgb', 'enemy');
  await new Promise((r) => setTimeout(r, 0));
  return ARN.fightOutSliced(ARN.boutStart(PG_MID, A, B, { seed, noSteal: true }));
}
// A match taken to the turn it stands at (to), from the last time it was packed before that (from) or from its start: as
// a battle ready to be watched, or null if it is over by then. n: how many walked out, where it is known. On a thread of its own (the ladder's own may be busy with
// a long bout), or here, a few turns at a time.
export async function boutSeat(g, a, b, seed, to, from = null, n = undefined) {
  if (typeof Worker !== 'undefined' && typeof window !== 'undefined' && W !== false) {
    let w = null;
    try {
      w = new Worker(new URL('./pgwork.js', import.meta.url), { type: 'module' });
      const r = await new Promise((ok, no) => {
        w.onmessage = (e) => (e.data.err ? no(new Error(e.data.err)) : ok(e.data.r));
        w.onerror = (e) => { e?.preventDefault?.(); no(Object.assign(new Error('no thread'), { code: 'thread' })); };
        w.postMessage({ id: 1, a, b, seed, you: Object.keys(g.S?.companions || {}), seat: to, from, n });
      });
      return r.on ? unpackBattle(JSON.parse(r.P), g) : null;
    } catch (e) { if (e.code !== 'thread') throw e; } finally { w?.terminate(); }
  }
  const bt = from ? unpackBattle(JSON.parse(from), g) : ARN.boutStart(PG_MID, sideUnits(g, a, 'pga', 'ally'), sideUnits(g, b, 'pgb', 'enemy'), { seed, noSteal: true });
  return (await ARN.fightOnSliced(bt, to, n)) ? bt : null;
}
// What a party holds that this game doesn't know (a newer version entered it), or null.
export function unknownIn(kit) {
  for (const c of kit?.chars || []) {
    for (const k of Object.keys(c.classes || {})) if (!CLASSES[k]) return `a class (${k})`;
    for (const id of Object.values(c.equip || {})) if (id && !ITEMS[id]) return `a piece of gear (${id})`;
  }
  return null;
}

// (owner's rule) Which world's ladder this save is on: a co-op world's own (every member of it shares it), or a
// single-player world's (the save program keeps it under your account). A single-player world is known by when it
// was made (S.created, on its first day), kept in the save as S.wid the first time it asks the ladder.
export function ladderWorld(S) {
  if (!S) return null;
  if (S.coop?.id) return 'c.' + String(S.coop.id).toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!S.wid) S.wid = (+S.created > 0 ? +S.created : Date.now()).toString(36); // the same on every device that loads it
  return 's.' + S.wid;
}

export class ProvingWorlds {
  constructor(g) {
    this.g = g;
    this.st = null;      // the ladder and your place on it (GET /pg), with the matches being fought now (st.live)
    this.trade = null;   // the trading post (GET /pg/trade)
    this.bout = null;    // a bout found: { bout, mine, theirs }
    this.err = '';
    this.busy = '';
    this.old = false;
    this.asked = 0;     // when the ladder was last asked
    this.at = PG_ARENA; // the arena a bout is fought from
    this.auto = typeof window !== 'undefined'; // the house teams' bouts fought on their own as you play (not in the tests)
    this.listeners = new Set();
    this.live = new LiveLadder(this); // the matches being fought now, to watch (game/pglive.js)
    this.home = PG_ARENA;
    this.mates = new LadderMates(this); // fours with the characters of the players in your party (game/pgmates.js)
    if (this.auto) setInterval(() => this.tick(), WORK_TICK);
  }
  emit() { for (const f of this.listeners) { try { f(); } catch (e) { console.error(e); } } }
  relay() { const c = this.g.cloud; return c?.account && c.backend?.kind === 'relay' ? c.backend : null; }
  // Why the ladder can't be used here, or null.
  why() {
    const c = this.g.cloud;
    if (this.old) return OLD;
    if (!c?.backend) return 'This needs the game\'s accounts, and they can\'t be reached from here.';
    if (c.backend.kind !== 'relay') return 'This needs an account on the game\'s save program; accounts kept on this page can\'t use it.';
    if (!c.account) return 'Sign in to an account to take part (Menu, then Account, or on the title screen). Your party and your sales are kept with your account.';
    return null;
  }
  // Every ladder request names the world it is for (ladderWorld; not the old trading post's). Another world loaded:
  // what was shown of the last one's ladder is forgotten.
  inWorld(path) {
    if (!(path === '/pg' || path.startsWith('/pg/')) || path.startsWith('/pg/trade')) return path;
    const w = ladderWorld(this.g.S);
    if (!w) throw fail('off', 'Load a world first.');
    if (this.w && this.w !== w) { this.st = null; this.bout = null; this.houseSent = false; this.asked = 0; }
    this.w = w;
    return `${path}${path.includes('?') ? '&' : '?'}w=${encodeURIComponent(w)}&d=${dayOf(this.g.S.t || 0)}`; // (d: the day it is here, for the day's bouts)
  }
  async req(method, path, body) {
    const b = this.relay();
    if (!b) throw fail('off', this.why() || 'Not signed in.');
    const at = this.inWorld(path);
    const day = dayOf(this.g.S?.t || 0);
    try {
      const r = await b.req(method, at, body);
      if (path === '/pg' && r) r.day = day; // (the day its count of your bouts is for: stale)
      return r;
    } catch (e) {
      if (e.status === 404 && path.startsWith('/pg')) { this.old = true; this.emit(); throw fail('old', OLD); }
      throw e;
    }
  }
  // The faces of players' fours on the board (server /pg/faces): { key: { at, f: [their four] } }, or null when they
  // can't be had (a save program without the route: the board keeps their initials). Never marks the tab busy.
  async faces(keys) {
    const b = this.relay();
    if (!b || !keys.length) return null;
    try { return (await b.req('GET', this.inWorld(`/pg/faces?k=${keys.join(',')}`)))?.faces || {}; } catch (e) { console.warn('ladder faces', e); return null; }
  }
  // one thing at a time: what is going on shows on the tab, and the tab is drawn again when it is done
  async run(what, fn) {
    if (this.busy) return null;
    this.busy = what; this.err = ''; this.emit();
    try { return await fn(); } catch (e) { this.err = e.message || String(e); return null; } finally { this.busy = ''; this.emit(); }
  }
  refresh() {
    return this.run('Asking the ladder…', async () => {
      this.st = await this.req('GET', '/pg'); this.asked = Date.now();
      // the old trading post between worlds is closed; a save with a sale or purchase still in the air puts it right
      const P = this.g.S?.pgPend;
      if (P && (Object.keys(P.sell || {}).length || Object.keys(P.buy || {}).length)) { this.trade = await this.req('GET', '/pg/trade'); await this.settle(); }
      await this.house();
    });
  }
  // (a new day here since it was asked: at once, for the new day's bouts)
  stale() { const S = this.g.S, day = !!(S && this.st?.day !== undefined && this.st.day !== dayOf(S.t || 0)); return !this.busy && !this.why() && Date.now() - (this.asked || 0) > (day ? 3000 : 60000); }
  oops(msg) { this.err = msg; this.emit(); return Promise.resolve(null); }

  // Someone by key: one of yours, or a friend's as their game last showed them.
  charOf(k) { return ownerOf(k) ? this.mates.find(k) : pickChars(this.g, [k])[0] || null; }
  // The four for a list of keys, as they go into a bout or onto the ladder: copies, the friends' as their own games sent
  // them a moment ago (L: pgmates.js call).
  kitOf(keys, L = null) { return { chars: keys.map((k) => (ownerOf(k) ? L?.chars.get(k) : partyKit([this.charOf(k)]).chars[0])) }; }
  // What a ranked fight pays you today: its fame and marks (rankedFame counts it), or null when it is a friend's and
  // the day's have all been paid.
  payFor(won, friends = false) {
    const S = this.g.S;
    if (friends && !fameLeft(S)) return null;
    return { ...rankedFame(S, won), marks: won ? RANKED_WIN.marks : 0 };
  }
  // The names of the friends whose characters are among keys: "Dada", "Dada and Ren".
  friendsIn(keys) { const n = this.mates.owners(keys).map((k) => this.mates.nameOf(k)); return n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n.at(-1)}` : n[0] || ''; }

  // ---------------------------------------------------------------------------------------------------- the ladder
  // Put up your defence: the four you picked (keys, S.pgDef), as they are now, at full health. Any of a friend's among
  // them: their player is asked first (pgmates.js).
  enter(keys = this.g.S.pgDef) {
    const g = this.g, S = g.S, four = liveKeys(g, keys);
    if (four.length !== PG_TEAM || four.some((k) => !this.charOf(k))) return this.oops(`Pick ${PG_TEAM} for your defence.`);
    const with2 = this.friendsIn(four);
    return this.run(with2 ? `Asking ${with2}…` : 'Putting up your defence…', async () => {
      const L = with2 ? await this.mates.call('def', four) : null;
      const kit = this.kitOf(four, L), chars = kit.chars;
      S.pgDef = four;
      // the players' own characters give it its name: "Mihe and Rimuru Tempest"
      const lead = [S.player.name, ...chars.filter((c) => c.own && c.isPlayer).map((c) => c.name)], name = lead.length > 1 ? `${lead.slice(0, -1).join(', ')} and ${lead.at(-1)}` : lead[0];
      // its level, for matching: the four's average
      const lvl = Math.max(1, Math.round(chars.reduce((t, c) => t + CH.totalLevel(c), 0) / chars.length));
      // with: the story's people in your service, so a house team that challenges your defence comes without them
      const r = await this.req('POST', '/pg/enter', { name: name.length <= 40 ? name : S.player.name, lvl, kit, sum: partySum(chars), with: [...new Set([...withIds(S), ...(L?.with || [])])], game: PG_GAME });
      g.journal(`You put up your defence on this world's Ranked Ladder: ${chars.map((c) => c.name).join(', ')}. ${S.coop ? 'The other players of this world' : 'This world\'s house teams'}${S.coop ? ', and its house teams,' : ''} can now be matched against it.`);
      this.st = await this.req('GET', '/pg');
      await this.house();
      return r;
    });
  }
  // The house's teams (game/pghouse.js): if the ladder has an older list of them than this game knows, this game's.
  async house() {
    if (!this.st || this.st.house === undefined || this.st.house >= HOUSE_VER || this.houseSent) return;
    this.houseSent = true;
    try { await this.req('POST', '/pg/house', { ver: HOUSE_VER, rows: houseRows() }); this.st = await this.req('GET', '/pg'); } catch (e) { console.warn('house teams', e); }
  }
  // The house teams' challenges (owner's rule: every one of them is really fought). While you play, this asks the save
  // program for a few at a time, fights each to its end with the battle engine, unseen, and reports who won. On a thread
  // of its own (boutAway), resting after each bout as long as it took, so it never has more than half of one core; a
  // browser without threads does one a minute instead. Only in a world whose ladder has been opened. n: how many at a
  // time. Returns how many were fought.
  // o.owed: only the challenges owed from hours nobody was playing in, fought out at once so the ladder catches up; the
  // hour's own run on a clock, to be watched (game/pglive.js). A save program that knows nothing of live matches: all of
  // them, as before.
  async work(n = WORK_BATCH, o = {}) {
    const g = this.g;
    if (this.working || Date.now() < (this.workAt || 0) || this.busy || !g.S || this.why()) return 0;
    const w = ladderWorld(g.S), here = () => g.S && ladderWorld(g.S) === w;
    this.working = true;
    let wait = WORK_IDLE, done = 0;
    try {
      // the ladder as it stands (asked quietly, now and then): is there one here, and is anything waiting to be fought
      if (!this.st || this.w !== w || Date.now() - (this.looked || 0) > WORK_LOOK) {
        const st = await this.req('GET', '/pg');
        if (!here() || this.busy) return 0;
        this.st = st; this.looked = Date.now();
      }
      if (!this.st.house || this.st.round?.due === undefined) return 0; // never opened here; or a save program from before this
      await this.house();
      const alone = this.auto && !pgThread();
      const got = (await this.req('POST', '/pg/chores', { n: alone ? 1 : n, ...(o.owed ? { owed: true } : {}), ...this.storyNow() }))?.chores || [], list = [];
      if (got.length) wait = alone ? 60000 : 0;
      const t0 = Date.now();
      for (const C of got) {
        if (!here()) return done; // another world loaded: these are given out again later
        if (Date.now() - t0 > 10 * 60000) break; // (a slow device: the rest are given out again, PG_TTL)
        const Z = this.sidesOf(C);
        if (!Z) continue;
        if (Z.empty) { list.push({ id: C.id, void: true }); continue; }
        const res = await this.unseen(Z.a, Z.b, C.seed);
        list.push({ id: C.id, won: res.winner === 'a', rounds: res.rounds, decision: !!res.decision });
        done++;
      }
      if (list.length && here()) await this.req('POST', '/pg/chores/result', { list, game: PG_GAME });
    } catch (e) { console.warn('house bouts', e); wait = WORK_IDLE; } finally { this.working = false; this.workAt = Date.now() + (this.auto ? wait : 0); }
    return done;
  }
  // The house's bouts are fought one at a time, each followed by a rest as long as it took: never more than half of one
  // core, whichever of the two (work, or a live match) asks.
  async unseen(a, b, seed, o = {}) {
    const before = this.gate;
    let open;
    this.gate = new Promise((r) => { open = r; });
    await before;
    const t = Date.now();
    try { return await boutAway(this.g, a, b, seed, o); } finally { if (this.auto) setTimeout(open, Math.max(1500, Date.now() - t)); else open(); }
  }
  // Every few seconds while you play: the live matches kept going, and what is owed fought off behind them.
  tick() {
    this.live.tick(); // (which asks the ladder first, if it has not been asked yet)
    if (!this.st) return;
    if (!this.st.live) this.work(); else if (this.st.round?.owed > 0) this.work(WORK_BATCH, { owed: true });
  }
  // The ladder as it stands, asked quietly (nothing on the tab goes grey while it is).
  async look() {
    if (this.busy || this.why()) return;
    const w = ladderWorld(this.g.S), st = await this.req('GET', '/pg');
    if (this.busy || !this.g.S || ladderWorld(this.g.S) !== w) return;
    this.st = st; this.asked = this.looked = Date.now(); this.live.saw(st);
    this.emit();
  }
  // A challenge as the save program hands it over (pgHand), as the two sides are sent out: the house's teams without those
  // of the story's people who are not in them where it is fought. Against a player's defence that is the defender's word
  // (with, sent up with it); between two of the house's it is the word of the game that asked for the match (w).
  // Null: this version can't build it (left for a newer game). empty: nobody is left in one of them.
  sidesOf(C) {
    if ((C.b?.kit && unknownIn(C.b.kit)) || [C.a, C.b].some((x) => x?.house && !houseKnown(x.house))) return null;
    const a = { ...C.a, with: C.b?.house ? C.w || [] : C.b?.with || [] }, b = C.b?.house ? { ...C.b, with: C.w || [] } : C.b;
    // (only a story team can be all gone; the sides themselves are built on the thread, never here)
    return { a, b, empty: [a, b].some((x) => x?.house && x.with.length && houseStory(x.house) && houseOf(this.g, x).empty) };
  }
  // What the save program is told when challenges are asked for: how the story stands in your world.
  storyNow() { const S = this.g.S, skip = emptyFor(S), w = withIds(S); return { ...(skip.length ? { skip } : {}), ...(w.length ? { with: w } : {}) }; }
  leave() {
    return this.run('Taking your defence down…', async () => {
      await this.req('POST', '/pg/leave', {});
      this.g.journal('You took your defence down from the Ranked Ladder. Your rating is kept for when you come back.');
      this.st = await this.req('GET', '/pg');
    });
  }
  // A bout: who and the seed come from the save program. A party this game can't build is called off.
  find() {
    return this.run('Finding you an opponent…', async () => {
      // (skip: the house teams everyone in which is in your service: there is no one in them for you to fight)
      const r = await this.req('POST', '/pg/bout', { skip: emptyFor(this.g.S) });
      const H = r.theirs?.house ? houseOf(this.g, r.theirs) : null;
      if (H?.empty) {
        await this.req('POST', '/pg/result', { id: r.bout.id, void: true, why: 'everyone in that team is in their service' });
        this.st = await this.req('GET', '/pg');
        throw fail('empty', `Everyone in ${r.theirs.name} is in your service, so there is no one to fight: the bout was called off (it still counts toward today's). Find another opponent.`);
      }
      const odd = r.theirs?.house ? (H ? null : `a team of the house (${r.theirs.house})`) : unknownIn(r.theirs?.kit);
      if (odd) {
        await this.req('POST', '/pg/result', { id: r.bout.id, void: true, why: `holds ${odd} this version doesn't know` });
        this.st = await this.req('GET', '/pg');
        throw fail('odd', `${r.bout.oppName}'s team holds ${odd} that this version of the game doesn't know. The bout was called off (it still counts toward today's). Reload the page to get the latest version.`);
      }
      this.bout = r;
      if (r.bout.walked != null) this.g.journal(`You never fought your last bout on the Ranked Ladder: it counted as a loss (${r.bout.walked} rating).`);
      return r;
    });
  }
  // Fight the opponent found with the four you picked (keys; kept in the save, S.pgAtk, for next time): fought by you
  // (play: your four by hand or on Auto, as in any fight; Game.spectateBout with o.play), or only the result, both
  // sides on Auto. at: the arena you fight from (its fame and marks are won).
  fight(play, keys = this.g.S.pgAtk, at = PG_ARENA) {
    const g = this.g, S = g.S, B = this.bout;
    if (!B || this.busy) return;
    const four = liveKeys(g, keys), team = charsOf(g, four);
    if (team.length !== PG_TEAM) { this.err = `Pick ${PG_TEAM} to fight with.`; this.emit(); return; }
    const with2 = this.friendsIn(four), foe = B.theirs.house ? B.theirs.name : `${B.theirs.name}'s defence`;
    if (!with2) { this.fightOn(play, four, at); return; }
    // a friend's are among them: their player is asked, and fights beside you
    return this.run(`Asking ${with2}…`, () => this.mates.call('fight', four, { foe, play: !!play, arena: at, place: ARN.ARENAS[at]?.name || '' })).then((L) => {
      if (!L) return;
      // (meanwhile you went into another fight, or loaded another world)
      if (this.bout !== B || g.S !== S || (play && !['explore', 'menu', 'dialogue'].includes(g.mode))) { this.mates.cancel(L.id, L.keys); return; }
      this.fightOn(play, four, at, L);
    });
  }
  // The four as decided, into the bout found. L: the friends who said yes (pgmates.js call).
  fightOn(play, four, at, L = null) {
    const g = this.g, S = g.S, B = this.bout, mine = { kit: this.kitOf(four, L) }, foe = B.theirs.house ? B.theirs.name : `${B.theirs.name}'s defence`;
    S.pgAtk = four;
    this.at = at; this.atkNames = mine.kit.chars.map((c) => c.name); this.atkMates = L ? { id: L.id, keys: L.keys, foe } : null;
    if (!play) {
      // only the result: fought where it stalls nothing (boutAway), then reported
      this.run('The bout is being fought…', () => boutAway(g, mine, B.theirs, B.bout.seed).catch((e) => { throw fail('setup', 'That bout could not be set up: ' + (e.message || e)); }))
        .then((res) => { if (res) this.report(res); });
      return;
    }
    let units;
    try { units = boutUnits(g, mine, B.theirs); } catch (e) { this.err = 'That bout could not be set up: ' + (e.message || e); if (L) this.mates.cancel(L.id, L.keys); this.emit(); return; }
    const title = `The Ranked Ladder: ${[S.player.name, ...(L ? mine.kit.chars.filter((c) => c.own && c.isPlayer).map((c) => c.name) : [])].join(' and ')} against ${B.theirs.name}`;
    // on the sand of the arena you are at, with the crowd, when you are there; where you stand otherwise (a bout falls
    // out the same wherever it is fought on a level floor)
    const here = g.world?.plan?.meta?.arena?.id === at;
    g.spectateBout(here ? at : null, null, null, { attend: attendance('ladder', { tier: this.st?.tier || 0, of: this.st?.tiers?.length }), units, flat: true, seed: B.bout.seed, title, nameA: 'Your four', nameB: B.theirs.house ? B.theirs.name : `${B.theirs.name}'s defence`, note: 'a bout on the Ranked Ladder', play: true, noSteal: true, ...(L ? { mates: { id: L.id, keys: L.keys, foe } } : {}), onDone: (r) => this.report({ ...r, watched: true }) });
  }
  report(res) {
    const g = this.g, B = this.bout;
    if (!B) return null;
    const won = res.winner === 'a', M = this.atkMates;
    // the friends whose characters fought for you, on Auto: how it went, for their games to pay them (a bout they
    // fought in themselves is paid as it ends: pgmates.js enter)
    if (M && !res.watched) for (const k of M.keys) this.mates.C.send(k, { k: 'pg.res', id: M.id, foe: M.foe, arena: this.at, res: { winner: res.winner, rounds: res.rounds, decision: !!res.decision, tally: res.tally } });
    this.atkMates = null;
    return this.run('Sending the result…', async () => {
      const r = await this.req('POST', '/pg/result', { id: B.bout.id, won, rounds: res.rounds, decision: !!res.decision, game: PG_GAME });
      this.bout = null;
      const how = res.decision ? ' on the judges\' decision' : '', at = ARN.ARENAS[this.at] ? this.at : PG_ARENA, A = ARN.ARENAS[at];
      const opp = B.theirs.house ? B.theirs.name : `${B.theirs.name}'s defence`, rd = `after ${res.rounds} round${res.rounds === 1 ? '' : 's'}`;
      // the crowd of the arena you fought from saw it: a win is a bout won there (the marks of an even bout: the Ranked
      // Ladder took the place of the day's card), a loss a bout lost; fame from the first of the day's (rankedFame)
      const F = this.payFor(won), more = F.left ? `${F.left} more of today's ranked fights pay fame` : 'the last of today\'s ranked fights to pay fame';
      if (won) {
        const got = ARN.won(g.S, at, { fame: F.fame, marks: F.marks, mode: 'ranked' });
        g.journal(`Your four (${(this.atkNames || []).join(', ')}) beat ${opp} on the Ranked Ladder${how}, ${rd}: +${r.d} rating (now ${r.me.r}), and at ${A.short} ${got.marks} marks${got.fame ? ` and +${got.fame} fame (${more})` : ' (today\'s ranked fights have paid all their fame)'}.${B.theirs.house ? ` ${B.theirs.name} will come back stronger.` : ''}`, true);
      } else {
        ARN.lost(g.S, at, { mode: 'ranked', lostFame: F.fame });
        g.journal(`${opp} beat your four on the Ranked Ladder${how}, ${rd}: ${r.d} rating (now ${r.me.r})${F.fame ? `, and +${F.fame} fame at ${A.short} for a fight well fought (${more})` : ''}.`, true);
      }
      this.learned(res.tally, pickChars(g, g.S.pgAtk), won);
      g.autosave('ranked ladder', true);
      this.st = await this.req('GET', '/pg');
      return r;
    }).then((r) => {
      // back to the arena's screen after watching it
      if (res.watched && g.mode === 'explore' && !g.ui?.modal) { g.arenaReturn?.(this.at || PG_ARENA); g.ui?.openArena?.(this.at || PG_ARENA, null, 'ranked'); }
      return r;
    });
  }

  // What a ranked bout taught your four is theirs to keep, though the bout was fought by copies of them (partyKit: and
  // so anything it did to their gear, their charges or their health is not kept). Rimuru's Predator (his Tempest line)
  // analyses the monsters that fell to your side when he is on his feet at the end of a bout you won, as after any
  // battle of yours (sim/rimuru.js absorb); an elf's Centuries of Practice (the elf's unique race passive) keeps what
  // was practised. Anything added later that teaches a skill or a spell in a fight is to be kept here the same way.
  // T: rpg/arena.js boutTally. key: how a character of yours is named in it (in a friend's bout, by whose it is).
  learned(T, team, won, key = (c) => keyOf(this.g, c)) {
    if (!T) return;
    const g = this.g;
    for (const c of team) {
      const k = key(c), P = T.practice?.[k];
      if (P) { c.practice ||= {}; for (const [id, n] of Object.entries(P)) c.practice[id] = Math.max(c.practice[id] || 0, n); }
      if (!won || !c.predation || !T.stood?.includes(k)) continue;
      for (const mid of T.fell || []) {
        const skill = absorb(c, mid);
        if (skill) g.journal(`${c.name} absorbed ${ABILITIES[skill]?.name || skill} from ${MONSTERS[mid]?.name || mid} in the ranked bout.`);
      }
    }
  }

  // ------------------------------------------------------------------------------- what is left of the trading post
  // The trading post between worlds (E-Rantel's Other worlds tab) was taken out at the owner's word: players trade in
  // their own world. Nothing was listed or owed when it closed; this only puts right a save that was mid-sale.
  pend() { const S = this.g.S; S.pgPend ||= { sell: {}, buy: {} }; return S.pgPend; }
  // What waits for you at the post goes into this save; the post forgets it only once the save is written. A sale or
  // purchase that never got an answer is put right: a purchase that didn't go through is refunded, and something put
  // up for sale that never arrived comes back to your pack.
  async settle() {
    const g = this.g, S = g.S, T = this.trade;
    if (!S || !T) return;
    const P = this.pend(), seen = (S.pgSeen ||= []), seenSet = new Set(seen), done = [];
    for (const o of T.owed || []) {
      if (seenSet.has(o.oid)) { done.push(o.oid); continue; }
      const nm = ITEMS[o.item?.id]?.name || o.what || 'something', n = o.item?.n > 1 ? `${o.item.n} × ` : '';
      if (o.kind === 'got') {
        CH.invAdd(S.inv, o.item.id, o.item.n, o.item.col || null);
        delete P.buy[o.lid];
        g.journal(`You bought ${n}${nm} from ${o.who} at the Proving Ground's trading post for ${fmtCoins(o.paid)}.`, true);
      } else if (o.kind === 'sold') {
        S.coin += o.coin;
        delete P.sell[o.tag];
        g.journal(`${o.who} bought your ${n}${nm} at the Proving Ground's trading post: ${fmtCoins(o.coin)} is yours.`, true);
      } else if (o.kind === 'back') {
        CH.invAdd(S.inv, o.item.id, o.item.n, o.item.col || null);
        delete P.sell[o.tag];
        g.journal(`You took your ${n}${nm} back from the trading post.`);
      }
      seen.push(o.oid); done.push(o.oid);
    }
    const now = Date.now(), listed = new Set((T.rows || []).filter((x) => x.by === this.g.cloud?.account?.key).map((x) => x.tag));
    for (const [lid, b] of Object.entries(P.buy)) if (now - b.t > PEND_WAIT) { S.coin += b.price; delete P.buy[lid]; g.journal(`Your purchase of ${b.what || 'something'} at the trading post didn't go through: ${fmtCoins(b.price)} back to you.`); }
    for (const [t, s] of Object.entries(P.sell)) {
      if (listed.has(t)) { delete P.sell[t]; continue; }
      if (now - s.t > PEND_WAIT) { CH.invAdd(S.inv, s.item.id, s.item.n, s.item.col || null); delete P.sell[t]; g.journal(`Your ${ITEMS[s.item.id]?.name || 'sale'} never reached the trading post: it is back in your pack.`); }
    }
    if (seen.length > SEEN_KEEP) seen.splice(0, seen.length - SEEN_KEEP);
    if (!done.length) return;
    g.autosave('trading post', true);
    await this.req('POST', '/pg/trade/done', { oids: done });
    T.owed = (T.owed || []).filter((o) => !done.includes(o.oid));
  }
}
