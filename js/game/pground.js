// The Ranked Ladder in every arena, and the trading post at E-Rantel's Proving Ground (docs/ONLINE.md, The Proving
// Ground expansion), shared by every account on the save program (server/worker.js, provingGround), whatever world
// each plays in.
//
// - The Ranked Ladder (the Ranked Ladder tab of all three arenas, js/ui/pgui.js). Put up a defence of four, chosen
//   from you, your party, the guild's people you made and your lair's members. Find opponent: the save program picks
//   a defence near your rating and level, and the seed of the fight. You see their four, then choose your four to
//   attack with (the last four are remembered). Both sides fight on Auto (rpg/arena.js boutUnseen, or watched from the
//   stands, turn for turn the same fight); an unseen bout is fought in a background thread (pgwork.js) so the game
//   never stalls. Ratings move as in chess (the Elo reckoning). A win pays the marks of an even bout at the arena you
//   fought from (RANKED_WIN), and the first ten ranked fights of a day pay fame there, win or lose (rankedFame). Ten
//   bouts a day; a bout found and never fought counts as a loss. Nothing is stolen in a bout, nothing it does to
//   anyone's gear is kept (the bout fights copies), and what was learned in it is (learned).
// - House teams (pghouse.js) climb the same ladder: forty generated teams and the curated ones (Darkness, Sebas and
//   Solution, the King's blades, the Swords of Darkness, Foresight, the lizardmen, the Pleiades, Frieren and Rimuru,
//   the Tomb's four, Jaldabaoth and his Evil Lords, Shalltear and her Brides, Six Arms, the Eight Fingers' leaders,
//   Blue Rose). The game sends their list (/pg/house); each game builds a house team itself from its id and how many
//   times it has been beaten (each defeat, to anyone, makes it stronger). Each challenges 1 to 3 times an hour: a game
//   that has the ladder open asks for one of those bouts now and then (/pg/chore), fights it unseen and reports it;
//   what is left when the hour ends the save program settles on the odds (pgRounds in server/worker.js). Tiers
//   (Copper to Adamantite) come from rating alone.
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
import { kitUnits } from './coopaway.js';
import { fmtCoins } from '../core/math.js';
import * as LR from '../rpg/lair.js';
import { MONSTERS } from '../data/monsters.js';
import { ABILITIES } from '../data/abilities.js';
import { absorb } from '../sim/rimuru.js';
import { dayOf } from '../sim/time.js';
import { HOUSE_VER, houseRows, houseTeam, houseMonUnits, emptyFor, withIds } from './pghouse.js';

export const PG_ARENA = 'erantel';
// What a win on the Ranked Ladder earns at the arena you fought it from: the fame and marks of an even bout there
// (rpg/arena.js DIFF.even), whose day's card the ladder took the place of.
export const RANKED_WIN = { fame: 6, marks: 4 };
// Fame from the ladder (it took the place of the day's card, where a beginner earned fame): each of your first
// RANKED_FAME_BOUTS ranked fights of the day pays fame, a win RANKED_WIN.fame and a loss RANKED_LOSS_FAME; after them a
// win pays its marks and no fame, and a loss costs nothing. Counted in the save (S.pgFame), by the game's day.
export const RANKED_FAME_BOUTS = 10, RANKED_LOSS_FAME = 2;
export function rankedFame(S, won) {
  const d = dayOf(S.t), F = (S.pgFame && S.pgFame.d === d) ? S.pgFame : (S.pgFame = { d, n: 0 });
  const paid = F.n < RANKED_FAME_BOUTS;
  F.n++;
  return { fame: paid ? (won ? RANKED_WIN.fame : RANKED_LOSS_FAME) : 0, left: Math.max(0, RANKED_FAME_BOUTS - F.n) };
}
// how many of today's ranked fights are still to pay fame (without counting one)
export const fameLeft = (S) => Math.max(0, RANKED_FAME_BOUTS - (S.pgFame?.d === dayOf(S.t) ? S.pgFame.n : 0));
export const PG_GAME = 'onw-pg-1';
export const PG_MID = { x: 0.5, y: 20, z: 0.5 }; // where a bout fought unseen is fought (one falls out the same anywhere on a level floor)
export const OLD = 'The save program hasn\'t been updated for this yet. Whoever runs it has to deploy the latest server/worker.js once.';
const PEND_WAIT = 60000; // a sale or purchase that never got an answer is settled after this long
const SEEN_KEEP = 300;

// Can this be sold at the trading post? Not a quest's papers, and not a World Item (each world has its own).
export const tradeable = (id) => { const it = ITEMS[id]; return !!it && it.type !== 'quest' && it.rarity !== 'world' && !it.worldItem; };
const tag = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const fail = (code, message) => Object.assign(new Error(message), { code });

// A party as it goes onto the ladder: deep copies, everyone at full health.
export function partyKit(chars) {
  return { chars: chars.map((c) => { const x = JSON.parse(JSON.stringify(c)); CH.restore(x); return x; }) };
}
export function partySum(chars) {
  return chars.map((c) => ({ n: c.name, c: c.monster ? 'Monster' : Object.keys(c.classes || {}).filter((k) => !CLASSES[k]?.racial).map((k) => CLASSES[k]?.name || k).slice(0, 2).join('/') || 'Adventurer', l: CH.totalLevel(c) }));
}
// The Ranked Ladder's teams are four: a defence of four, and four to fight with.
export const PG_TEAM = 4;
// Every character of yours who can go on the ladder for you: you, your party (those waiting somewhere too), and your
// people at the guild, at home or in your lair (rpg/lair.js), wherever they are, alive. Not one away with a caravan.
export function rosterOf(g) {
  const S = g.S, out = [], seen = new Set();
  const add = (c) => { if (c && !seen.has(c) && !c.caravan) { seen.add(c); out.push(c); } };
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
// The four you fight with: those you picked last (kept in the save, S.pgAtk), less any no longer yours.
export const attackKeys = (g) => pickChars(g, g.S.pgAtk).map((c) => keyOf(g, c));
// A side of a bout as battle units. A party a player entered: as entered. A house team (game/pghouse.js): built from
// its id, as you face it in your world. Throws if a party holds something this version of the game doesn't know.
// A house team as a bout's side faces it: in the world of side.with (the story's people in the service of the player
// whose defence it challenges: a house team's challenge, chore) or else in yours, after side.g defeats (pghouse.js
// growth).
export function houseOf(g, side) {
  const you = Array.isArray(side.with) ? { companions: Object.fromEntries(side.with.map((k) => [k, true])) } : g.S;
  return houseTeam(side.house, you, side.g || 0);
}
export function sideUnits(g, side, key, as) {
  const ctx = { sun: false, forest: false, night: false };
  if (side?.house) {
    const T = houseOf(g, side);
    if (!T) throw new Error(`a team of the house (${side.house}) this version doesn't know`);
    return [...kitUnits(g, { chars: T.chars }, key, as, ctx), ...houseMonUnits(T, key, as)];
  }
  return kitUnits(g, { ...side.kit, chars: fourOf(side.kit?.chars) }, key, as, ctx);
}
// The two sides of a bout as battle units: yours as allies, theirs as foes, everyone on Auto.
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
    if (p) { wWait.delete(e.data.id); if (e.data.err) p.no(new Error(e.data.err)); else p.ok(e.data.r); }
    if (!wWait.size) { clearTimeout(wTimer); wTimer = setTimeout(() => { if (!wWait.size && W) { W.terminate(); W = null; } }, 90000); }
  };
  // a browser that can't run it (an old one, without module workers): here from now on
  W.onerror = (e) => { e?.preventDefault?.(); const ps = [...wWait.values()]; wWait.clear(); W?.terminate?.(); W = false; for (const p of ps) p.no(Object.assign(new Error('no thread'), { code: 'thread' })); };
  return W;
}
export async function boutAway(g, a, b, seed) {
  const w = pgThread();
  if (w) {
    clearTimeout(wTimer);
    const you = Object.keys(g.S?.companions || {});
    try { return await new Promise((ok, no) => { const id = ++wSeq; wWait.set(id, { ok, no }); w.postMessage({ id, a, b, seed, you }); }); } catch (e) { if (e.code !== 'thread') throw e; }
  }
  const A = sideUnits(g, a, 'pga', 'ally'), B = sideUnits(g, b, 'pgb', 'enemy');
  await new Promise((r) => setTimeout(r, 0));
  return ARN.fightOutSliced(ARN.boutStart(PG_MID, A, B, { seed, noSteal: true }));
}
// What a party holds that this game doesn't know (a newer version entered it), or null.
export function unknownIn(kit) {
  for (const c of kit?.chars || []) {
    for (const k of Object.keys(c.classes || {})) if (!CLASSES[k]) return `a class (${k})`;
    for (const id of Object.values(c.equip || {})) if (id && !ITEMS[id]) return `a piece of gear (${id})`;
  }
  return null;
}

export class ProvingWorlds {
  constructor(g) {
    this.g = g;
    this.st = null;      // the ladder and your place on it (GET /pg)
    this.trade = null;   // the trading post (GET /pg/trade)
    this.bout = null;    // a bout found: { bout, mine, theirs }
    this.err = '';
    this.busy = '';
    this.old = false;
    this.asked = 0;     // when the ladder was last asked
    this.at = PG_ARENA; // the arena a bout is fought from
    this.auto = typeof window !== 'undefined'; // the house's challenges taken up on their own (not in the tests)
    this.listeners = new Set();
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
  async req(method, path, body) {
    const b = this.relay();
    if (!b) throw fail('off', this.why() || 'Not signed in.');
    try { return await b.req(method, path, body); } catch (e) {
      if (e.status === 404 && path.startsWith('/pg')) { this.old = true; this.emit(); throw fail('old', OLD); }
      throw e;
    }
  }
  // one thing at a time: what is going on shows on the tab, and the tab is drawn again when it is done
  async run(what, fn) {
    if (this.busy) return null;
    this.busy = what; this.err = ''; this.emit();
    try { return await fn(); } catch (e) { this.err = e.message || String(e); return null; } finally { this.busy = ''; this.emit(); }
  }
  refresh() {
    return this.run('Asking the ladder…', async () => {
      const [st, tr] = await Promise.all([this.req('GET', '/pg'), this.req('GET', '/pg/trade')]);
      this.st = st; this.trade = tr; this.asked = Date.now();
      await this.settle();
      await this.house();
    }).then((r) => { if (this.auto) setTimeout(() => this.chore(), 2500); return r; });
  }
  stale() { return !this.busy && !this.why() && Date.now() - (this.asked || 0) > 60000; }
  oops(msg) { this.err = msg; this.emit(); return Promise.resolve(null); }

  // ---------------------------------------------------------------------------------------------------- the ladder
  // Put up your defence: the four you picked (keys, S.pgDef), as they are now, at full health.
  enter(keys = this.g.S.pgDef) {
    const g = this.g, S = g.S, chars = pickChars(g, keys);
    if (chars.length !== PG_TEAM) return this.oops(`Pick ${PG_TEAM} for your defence.`);
    S.pgDef = chars.map((c) => keyOf(g, c));
    return this.run('Putting up your defence…', async () => {
      // its level, for matching: the four's average
      const lvl = Math.max(1, Math.round(chars.reduce((t, c) => t + CH.totalLevel(c), 0) / chars.length));
      // with: the story's people in your service, so a house team that challenges your defence comes without them
      const r = await this.req('POST', '/pg/enter', { name: S.player.name, lvl, kit: partyKit(chars), sum: partySum(chars), with: withIds(S), game: PG_GAME });
      g.journal(`You put up your defence on the Ranked Ladder: ${chars.map((c) => c.name).join(', ')}. Players from every world, and the house's teams, can now be matched against it.`);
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
  // A house team's challenge (the save program hands them out): fought here, unseen, and reported. One at a time, after
  // a bout of yours or when the ladder is looked at, and not more than once a minute.
  async chore() {
    if (this.choring || Date.now() - (this.choreAt || 0) < 60000 || this.st?.house === undefined || this.why()) return;
    this.choring = true; this.choreAt = Date.now();
    try {
      const r = await this.req('POST', '/pg/chore', {});
      const C = r?.chore;
      if (!C) return;
      if (C.b?.kit && unknownIn(C.b.kit)) return; // a party this version can't build: left for a newer game to fight
      if ([C.a, C.b].some((x) => x?.house && !houseTeam(x.house))) return; // nor a house team it doesn't know
      // the house team as the defender's world has it (without the story's people in their service); two house teams
      // whole
      const a = { ...C.a, with: C.b?.house ? [] : C.b?.with || [] }, b = C.b?.house ? { ...C.b, with: [] } : C.b;
      if (houseOf(this.g, a).empty) { await this.req('POST', '/pg/chore/result', { id: C.id, void: true }); return; } // all of them are theirs
      const res = await boutAway(this.g, a, b, C.seed);
      await this.req('POST', '/pg/chore/result', { id: C.id, won: res.winner === 'a', rounds: res.rounds, decision: !!res.decision, game: PG_GAME });
    } catch (e) { console.warn('house challenge', e); } finally { this.choring = false; }
  }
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
  // Fight the opponent found with the four you picked (keys; kept in the save, S.pgAtk, for next time): watched from
  // the stands (Game.spectateBout), or only the result. at: the arena you fight from (its fame and marks are won).
  fight(watch, keys = this.g.S.pgAtk, at = PG_ARENA) {
    const g = this.g, S = g.S, B = this.bout;
    if (!B || this.busy) return;
    const team = pickChars(g, keys);
    if (team.length !== PG_TEAM) { this.err = `Pick ${PG_TEAM} to fight with.`; this.emit(); return; }
    S.pgAtk = team.map((c) => keyOf(g, c));
    this.at = at; this.atkNames = team.map((c) => c.name);
    const mine = { kit: partyKit(team) };
    if (!watch) {
      // only the result: fought where it stalls nothing (boutAway), then reported
      this.run('The bout is being fought…', () => boutAway(g, mine, B.theirs, B.bout.seed).catch((e) => { throw fail('setup', 'That bout could not be set up: ' + (e.message || e)); }))
        .then((res) => { if (res) this.report(res); });
      return;
    }
    let units;
    try { units = boutUnits(g, mine, B.theirs); } catch (e) { this.err = 'That bout could not be set up: ' + (e.message || e); this.emit(); return; }
    const title = `The Ranked Ladder: ${S.player.name} against ${B.theirs.name}`;
    // on the sand of the arena you are at, with the crowd, when you are there; where you stand otherwise (a bout falls
    // out the same wherever it is fought on a level floor)
    const here = g.world?.plan?.meta?.arena?.id === at;
    g.spectateBout(here ? at : null, null, null, { units, flat: true, seed: B.bout.seed, title, nameA: 'Your four', nameB: B.theirs.house ? B.theirs.name : `${B.theirs.name}'s defence`, note: 'a bout on the Ranked Ladder, fought on Auto', noSteal: true, onDone: (r) => this.report({ ...r, watched: true }) });
  }
  report(res) {
    const g = this.g, B = this.bout;
    if (!B) return null;
    const won = res.winner === 'a';
    return this.run('Sending the result…', async () => {
      const r = await this.req('POST', '/pg/result', { id: B.bout.id, won, rounds: res.rounds, decision: !!res.decision, game: PG_GAME });
      this.bout = null;
      const how = res.decision ? ' on the judges\' decision' : '', at = ARN.ARENAS[this.at] ? this.at : PG_ARENA, A = ARN.ARENAS[at];
      const opp = B.theirs.house ? B.theirs.name : `${B.theirs.name}'s defence`, rd = `after ${res.rounds} round${res.rounds === 1 ? '' : 's'}`;
      // the crowd of the arena you fought from saw it: a win is a bout won there (the marks of an even bout: the Ranked
      // Ladder took the place of the day's card), a loss a bout lost; fame from the first of the day's (rankedFame)
      const F = rankedFame(g.S, won), more = F.left ? `${F.left} more of today's ranked fights pay fame` : 'the last of today\'s ranked fights to pay fame';
      if (won) {
        const got = ARN.won(g.S, at, { fame: F.fame, marks: RANKED_WIN.marks, mode: 'ranked' });
        g.journal(`Your four (${(this.atkNames || []).join(', ')}) beat ${opp} on the Ranked Ladder${how}, ${rd}: +${r.d} rating (now ${r.me.r}), and at ${A.short} ${got.marks} marks${got.fame ? ` and +${got.fame} fame (${more})` : ' (today\'s first ten ranked fights have paid their fame)'}.${B.theirs.house ? ` ${B.theirs.name} will come back stronger.` : ''}`, true);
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
      if (res.watched && g.mode === 'explore' && !g.ui?.modal) g.ui?.openArena?.(this.at || PG_ARENA, null, 'ranked');
      if (this.auto) setTimeout(() => this.chore(), 1500);
      return r;
    });
  }

  // What a ranked bout taught your four is theirs to keep, though the bout was fought by copies of them (partyKit: and
  // so anything it did to their gear, their charges or their health is not kept). Rimuru's Predator (his Tempest line)
  // analyses the monsters that fell to your side when he is on his feet at the end of a bout you won, as after any
  // battle of yours (sim/rimuru.js absorb); an elf's Centuries of Practice (the elf's unique race passive) keeps what
  // was practised. Anything added later that teaches a skill or a spell in a fight is to be kept here the same way.
  // T: rpg/arena.js boutTally.
  learned(T, team, won) {
    if (!T) return;
    const g = this.g;
    for (const c of team) {
      const k = keyOf(g, c), P = T.practice?.[k];
      if (P) { c.practice ||= {}; for (const [id, n] of Object.entries(P)) c.practice[id] = Math.max(c.practice[id] || 0, n); }
      if (!won || !c.predation || !T.stood?.includes(k)) continue;
      for (const mid of T.fell || []) {
        const skill = absorb(c, mid);
        if (skill) g.journal(`${c.name} absorbed ${ABILITIES[skill]?.name || skill} from ${MONSTERS[mid]?.name || mid} in the ranked bout.`);
      }
    }
  }

  // ------------------------------------------------------------------------------------------- the trading post
  pend() { const S = this.g.S; S.pgPend ||= { sell: {}, buy: {} }; return S.pgPend; }
  // Put something up for sale: it leaves your pack now, and comes back if the post refuses it.
  sell(entry, n, price) {
    const g = this.g, S = g.S, it = ITEMS[entry?.id];
    if (!it || !tradeable(entry.id)) return this.oops('That can\'t be sold at the trading post.');
    n = Math.max(1, Math.min(it.stack ? CH.invCount(S.inv, entry.id) : 1, Math.floor(n) || 1));
    price = Math.floor(price);
    if (!(price >= 1)) return this.oops('Set a price of at least 1 copper.');
    return this.run('Putting it up for sale…', async () => {
      let item;
      if (it.stack) { if (!CH.invRemove(S.inv, entry.id, n)) throw fail('gone', 'You don\'t have that many.'); item = { id: entry.id, n }; } else {
        const s = CH.invTake(S.inv, entry.id, entry);
        if (!s) throw fail('gone', 'That is not in your pack any more.');
        item = s.col ? { id: s.id, n: 1, col: s.col } : { id: s.id, n: 1 };
      }
      const t = tag(), P = this.pend();
      P.sell[t] = { item, t: Date.now() };
      g.autosave('trading post', true);
      try {
        await this.req('POST', '/pg/trade/sell', { item, price, name: S.player.name, what: it.name, tag: t });
      } catch (e) {
        if (e.code !== 'unavailable') { delete P.sell[t]; CH.invAdd(S.inv, item.id, item.n, item.col || null); }
        throw e;
      }
      delete P.sell[t];
      g.journal(`You put ${item.n > 1 ? item.n + ' × ' : ''}${it.name} up for sale at the Proving Ground's trading post for ${fmtCoins(price)}.`);
      this.trade = await this.req('GET', '/pg/trade');
      await this.settle();
    });
  }
  // Buy something: paid now, handed over at once (or refunded if someone was quicker).
  buy(x) {
    const g = this.g, S = g.S;
    if (!x || !tradeable(x.item?.id)) return this.oops('This version of the game doesn\'t know that, or it can\'t be traded. Reload the page to get the latest version.');
    if (S.coin < x.price) return this.oops('You can\'t pay for that.');
    return this.run('Buying…', async () => {
      const P = this.pend();
      S.coin -= x.price;
      P.buy[x.id] = { price: x.price, t: Date.now(), what: x.what };
      g.autosave('trading post', true);
      try {
        await this.req('POST', '/pg/trade/buy', { id: x.id, price: x.price, name: S.player.name });
      } catch (e) {
        if (e.code !== 'unavailable') { delete P.buy[x.id]; S.coin += x.price; }
        throw e;
      }
      this.trade = await this.req('GET', '/pg/trade');
      await this.settle();
    });
  }
  takeBack(x) {
    return this.run('Taking it back…', async () => {
      await this.req('POST', '/pg/trade/back', { id: x.id });
      this.trade = await this.req('GET', '/pg/trade');
      await this.settle();
    });
  }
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
