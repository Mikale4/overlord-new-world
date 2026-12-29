// What a player's character does while they are offline, in a co-op world (docs/ONLINE.md, Offline activities).
//
// Each member chooses in the co-op panel: away (the default: the character is not in the world at all), training,
// working, or taking the guild board's missions. While they are offline and someone hosts the world, the host's game
// runs it, hour by hour, at about half what playing would bring:
//   training: TRAIN_RATE of the experience each of the party needs for their next level, every waking hour;
//   working: workPay(level) copper every waking hour, hauling at E-Rantel's granary;
//   the board: every BOARD_EVERY waking hours, a group from the hunting grounds round E-Rantel that the danger rating
//     calls Fair or easier for the party, fought on Auto (rpg/arena.js boutUnseen: the very fight a player nearby can
//     watch, turn for turn); half the experience and coin a win would bring, no loot. Lost: it is sent back to where
//     it last slept, forfeits KO_SHARE of the coin it carries, and rests KO_HOURS.
// Its waking hours are 6 am to 10 pm; at night it sleeps where its player last slept (the inn, without that). It is
// placed, never walked, like the story's people: at the barracks yard, the granary, the guild's door, the hunting
// ground of its fight while the fight stands, or where it sleeps. The companions in its party are drawn with it.
//
// Shared (S.coopAway, game/coopsync.js; never turned back by a rewind, game/coopvote.js): one entry per member,
// written by one game at a time. Their own while they are online: what they chose, what they fight with (their
// party, rested), the coin they carry, where they last slept. The host's while they are not: what it did (the log),
// what it gained, what was taken from it. Back, their own game adds what it gained, takes away what was taken, and
// shows them what happened (Game.endBattle and the rest never see it: it is applied like a reward).
//
// Other players can walk up to it (Game.lookAhead): see what it is doing, watch its fight, attack it, or pick its
// pocket. Attacked, it fights on Auto with its party and never dies: beaten, it goes back to where it last slept and
// the one who beat it gets KO_SHARE of the coin it carries; a pickpocket gets up to PICK_SHARE. Each player can take
// money from a given offline character once a day: the host's game keeps count and pays out ('a.take' / 'a.took').
// Losing to it is losing to its player (game/cooppvp.js: knocked out in a town, down elsewhere).
// Wages, upkeep and income for the days a player missed are run by their own game on return (Game.ownCatchUp), into
// the same summary. What is not done while a player is away: ageing and raids on what they own.
import * as CH from '../rpg/character.js';
import { MONSTERS, ENCOUNTERS, monsterXP } from '../data/monsters.js';
import { unitFromChar, unitFromMonster } from '../rpg/combat.js';
import { boutUnseen } from '../rpg/arena.js';
import * as TH from '../rpg/threat.js';
import { regionKeyAt, SPAWN_CLEAR } from '../sim/hunting.js';
import { heightAt, settlementAt, PLACES, WORLD } from '../world/geo.js';
import { RNG, hashStr, clamp, fmtCoins } from '../core/math.js';
import { HOUR, dayOf, hourOf, isNight, isDaylight, fmtDay, fmtClock } from '../sim/time.js';
import { charSig } from './coop.js';
import { modelForMonster } from './entities.js';
import { bandOf } from './coopguild.js';
import { animate, disposeModel } from '../render/models.js';

export const ACTS = {
  away: { name: 'Away', doing: 'not in the world', text: 'Your character leaves the world with you: nothing happens to it, and nobody can find it (unless you are on the wanted posters: then it lies low where you were last seen, and can be caught there).' },
  train: { name: 'Training', at: 'er_barracks_n', doing: 'drilling in the yard by the north barracks', text: 'Slow experience for you and the companions with you, every waking hour.' },
  work: { name: 'Working', at: 'er_granary', doing: 'hauling sacks at the granary', text: 'A labourer\'s pay, every waking hour.' },
  hire: { name: 'Available for hire', at: 'er_guild', doing: 'waiting at the guild to be hired', text: 'Other players can commission your character at your terms (set below), paid up front to the Guild. It goes with them and fights on Auto in their fights, and the pay and half what it learns are yours.' },
  board: { name: 'Guild board missions', at: 'er_guild', doing: 'taking the guild board\'s missions', text: 'Every few hours a group from the hunting grounds that the danger rating calls Fair or easier for your party, fought on Auto. Half the experience and coin of a win; no loot. Beaten, it is sent home and loses some coin.' },
  // (game/coopguild.js) only for a player who serves in another player's lair
  guard: { name: 'Guarding the lair', need: 'lair', doing: 'guarding the lair', text: 'It stands in the lair you serve in, in its waking hours, and fights on Auto beside its lord\'s people against the raids that come while the lord is here: half what each raid won teaches. Beaten, it rests 8 hours.' },
};
export const DAY_FROM = 6, DAY_TO = 22; // the hours it is about; the rest it sleeps
export const TRAIN_RATE = 0.03; // of each one's next level, an hour
export const workPay = (lvl) => Math.max(1, Math.round(lvl)) + 2; // copper an hour
export const BOARD_EVERY = 4; // waking hours between its fights
export const HALF = 0.5; // of what a fight would bring you
export const KO_HOURS = 8; // beaten: at home, resting, this long
export const FIGHT_SHOW = HOUR; // its fight stands where it was fought this long (to be watched)
export const KO_SHARE = 0.05, PICK_SHARE = 0.02;
export const LOG_MAX = 40;
export const WRITE_EVERY = 30000; // ms: what you fight with and carry, into your entry, at most this often
const SAFE = new Set(['trivial', 'easy', 'fair']);
const AREA = { plains_day: 'in the open country', plains_night: 'in the open country', forest_edge: 'at the forest\'s edge', forest_deep: 'in the deep forest', forest_night: 'in the forest', hills: 'in the eastern hills', mountains: 'in the mountains', marsh: 'by the lakeshore marsh', katze: 'on the Katze Plains' };
const SLOT = 1.3; // paces between characters standing at the same spot

export const awake = (t) => { const h = hourOf(t); return h >= DAY_FROM && h < DAY_TO; };
// The coin it carries now: what its player had, and what it gained and lost since.
export const carried = (e) => Math.max(0, Math.round((e?.coin || 0) + (e?.got?.coin || 0) - (e?.lost || 0)));
const idOf = (c) => (c.isPlayer ? 'player' : c.id);
export const kitLevel = (kit) => CH.totalLevel(kit?.chars?.find((c) => c.isPlayer) || kit?.chars?.[0] || { classes: {} }) || 1;
export function partyPower(kit) {
  let p = 0;
  for (const c of kit?.chars || []) p += (c.isPlayer ? 1 : 0.8) * CH.totalLevel(c);
  return p;
}
export const when = (t) => `${fmtDay(t)}, ${fmtClock(t)}`;
const names = (foes) => {
  const n = {};
  for (const [mid] of foes) n[mid] = (n[mid] || 0) + 1;
  return Object.entries(n).map(([mid, k]) => (k > 1 ? `${k} ${MONSTERS[mid]?.name || mid}s` : `a ${MONSTERS[mid]?.name || mid}`)).join(', ');
};
export const pushLog = (log, line) => { log.push(line); while (log.length > LOG_MAX) log.shift(); };

// The hunting grounds a character away takes the board's missions in: open, level ground a walk out of E-Rantel,
// where the wild's groups roam (sim/hunting.js) and a fight can be fought on a level floor.
let SPOTS = null;
export function huntSpots() {
  if (SPOTS) return SPOTS;
  SPOTS = [];
  const E = PLACES.erantel, N = PLACES.nazarick;
  for (let z = E.z - 300; z <= E.z + 300; z += 16) for (let x = E.x - 300; x <= E.x + 300; x += 16) {
    const d = Math.hypot(x - E.x, z - E.z);
    if (d < 150 || d > 300 || x < 20 || z < 20 || x > WORLD.X - 20 || z > WORLD.Z - 20) continue;
    if (settlementAt(x, z, SPAWN_CLEAR) || Math.hypot(x - N.x, z - N.z) < 100) continue;
    const h0 = heightAt(x, z);
    if (h0 <= WORLD.SEA + 1 || h0 > 70) continue;
    let lo = Infinity, hi = -Infinity;
    for (let dz = -5; dz <= 5; dz++) for (let dx = -6; dx <= 6; dx++) { const h = Math.floor(heightAt(x + dx, z + dz)); lo = Math.min(lo, h); hi = Math.max(hi, h); }
    if (hi - lo > 1) continue;
    if (regionKeyAt(x, z, false) === 'katze') continue;
    SPOTS.push({ x, z });
  }
  return SPOTS;
}

// Units for a kit (what a player fights with: game/coopbattle.js kit), as their own game would make them; g makes
// monster companions (Game.monsterAlly).
export function kitUnits(g, kit, key, side, ctx) {
  return (kit?.chars || []).map((c) => {
    const u = c.monster ? g.monsterAlly(c) : unitFromChar(c, side, { controlled: false, ctx });
    u.side = side; u.controlled = false;
    if (c.monster && side !== 'ally') u.fz = -1;
    // (c.own: another player's character lent to this side, game/pgmates.js; two players' own characters are both 'player')
    u.uid = `${key}~${c.own ? `@${c.own}~` : ''}${idOf(c)}`; u.owner = c.own && side === 'ally' ? c.own : key;
    if (c.monster) u.ref = c;
    return u;
  });
}
export const foeUnitsOf = (foes) => foes.map(([mid, lvl], i) => unitFromMonster(mid, 'enemy', { lvl, uid: `${mid}_${i}` }));
export const fightCtx = (f) => ({ sun: !!f.sun, forest: false, night: !!f.night });

// A group for a character on the board's missions: from the hunting grounds' tables, trimmed to the party as the
// wild's groups are (game/entities.js rollGroup), and only one the danger rating calls Fair or easier. Or null.
export function planFight(g, kit, key, r, t) {
  const spots = huntSpots();
  if (!spots.length || !kit?.chars?.length) return null;
  const night = isNight(hourOf(t)), budget = partyPower(kit) * 2 + 2.5;
  const ctx = { sun: isDaylight(hourOf(t)), forest: false, night };
  for (let i = 0; i < 6; i++) {
    const spot = r.pick(spots), rk = regionKeyAt(spot.x, spot.z, night), table = ENCOUNTERS[rk];
    if (!table) continue;
    const pick = r.weighted(table, (e) => e[0]);
    const foes = [];
    for (const [mid, a, b] of pick[1]) { const n = r.int(a, b); for (let k = 0; k < n; k++) foes.push([mid, MONSTERS[mid].lvl]); }
    foes.sort((x, y) => y[1] - x[1]);
    let sum = foes.reduce((s, f) => s + f[1], 0);
    while (foes.length > 1 && sum > budget) sum -= foes.pop()[1];
    if (!foes.length) continue;
    const th = TH.assess(kitUnits(g, kit, key, 'ally', ctx), foeUnitsOf(foes), [], {});
    if (th && SAFE.has(th.danger.id)) return { spot, foes, area: AREA[rk] || 'in the wilds', danger: th.danger.name, sun: ctx.sun, night };
  }
  return null;
}
// What a win over foes is worth to a character away: HALF the experience and the coin the group carried. The
// experience is by the level of `who` (each is paid by their own level, as in a fight of your own: game.js battleXP),
// or with no one named, by the group's average (what an older game sent).
export function fightGains(kit, foes, who = null) {
  const chars = kit?.chars || [], avg = who ? CH.totalLevel(who) : chars.reduce((s, c) => s + CH.totalLevel(c), 0) / Math.max(1, chars.length);
  let xp = 0, coin = 0;
  for (const [mid, lvl] of foes) {
    xp += monsterXP(mid, lvl) * clamp(1 + (lvl - avg) * 0.12, 0.1, 2.5);
    const c = MONSTERS[mid]?.coin || [0, 0];
    coin += (c[0] + c[1]) / 2;
  }
  return { xp: Math.round(xp * HALF), coin: Math.round(coin * HALF) };
}
// The same for each of a group ({ id: xp }, 'player' for the player): what a guard or a stand-in is sent (xpBy).
export function fightGainsBy(chars, foes) {
  const out = {};
  for (const c of chars || []) out[idOf(c)] = fightGains({ chars }, foes, c).xp;
  return out;
}
// A peer's per-member experience (xpBy: { id: n }), each kept within 0..cap; null when none came (an older game).
export function xpByOf(v, cap) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const out = {};
  for (const [k, n] of Object.entries(v).slice(0, 12)) out[String(k).slice(0, 60)] = clamp(Math.floor(+n || 0), 0, cap);
  return out;
}
// "+40 XP each", or each by name when it differs (xp: { id: n }).
export function xpEachOf(chars, xp) {
  const rows = (chars || []).map((c) => [c.isPlayer ? 'you' : c.name || c.id, xp[idOf(c)] || 0]);
  if (rows.length < 2 || rows.every(([, x]) => x === rows[0][1])) return `+${rows[0]?.[1] || 0} XP${rows.length > 1 ? ' each' : ''}`;
  return rows.map(([n, x]) => `${n} +${x} XP`).join(', ');
}

// One hour of a character whose player is offline (the host's game): the entry as it is after it. Pure but for g
// (units for the fights).
export function stepHour(g, e, key, t) {
  if (!e?.kit?.chars?.length || !ACTS[e.act] || e.act === 'away' || e.act === 'guard') return e; // (a guard fights only the raids: game/coopguild.js)
  if (!awake(t) || (e.ko && t < e.ko)) return e;
  const n = { ...e, got: { xp: { ...(e.got?.xp || {}) }, coin: e.got?.coin || 0 }, log: [...(e.log || [])], hrs: { ...(e.hrs || {}) } };
  const add = (id, x) => { if (x > 0) n.got.xp[id] = (n.got.xp[id] || 0) + x; };
  if (e.act === 'train') {
    for (const c of e.kit.chars) add(idOf(c), Math.round(CH.xpToNext(CH.totalLevel(c)) * TRAIN_RATE));
    n.hrs.train = (n.hrs.train || 0) + 1;
  } else if (e.act === 'work') {
    n.got.coin += workPay(kitLevel(e.kit));
    n.hrs.work = (n.hrs.work || 0) + 1;
  } else if (e.act === 'board' && t >= (e.next || 0)) {
    n.next = t + BOARD_EVERY * HOUR;
    const r = new RNG(hashStr(`${key}:${Math.floor(t / HOUR)}`));
    const plan = planFight(g, e.kit, key, r, t);
    if (!plan) return n;
    const seed = r.int(1, 1e9);
    const res = boutUnseen({ x: plan.spot.x, y: Math.floor(heightAt(plan.spot.x, plan.spot.z)), z: plan.spot.z }, kitUnits(g, e.kit, key, 'ally', fightCtx(plan)), foeUnitsOf(plan.foes), { seed, sun: plan.sun });
    const won = res.winner === 'a';
    n.fight = { t, x: plan.spot.x, z: plan.spot.z, foes: plan.foes, seed, sun: plan.sun, night: plan.night, area: plan.area, won, rounds: res.rounds, decision: res.decision };
    n.fights = { won: (e.fights?.won || 0) + (won ? 1 : 0), lost: (e.fights?.lost || 0) + (won ? 0 : 1) };
    if (won) {
      const G = fightGains(e.kit, plan.foes), by = fightGainsBy(e.kit.chars, plan.foes);
      for (const c of e.kit.chars) add(idOf(c), by[idOf(c)]);
      n.got.coin += G.coin;
      pushLog(n.log, `${when(t)}: beat ${names(plan.foes)} ${plan.area}${res.decision ? ' (on points, at the bell)' : ''}: ${xpEachOf(e.kit.chars, by)}${G.coin ? `, ${fmtCoins(G.coin)}` : ''}.`);
    } else {
      const lose = Math.floor(carried(n) * KO_SHARE);
      n.lost = (e.lost || 0) + lose;
      n.ko = t + FIGHT_SHOW + KO_HOURS * HOUR;
      pushLog(n.log, `${when(t)}: beaten by ${names(plan.foes)} ${plan.area}; sent back to where you slept${lose ? `, ${fmtCoins(lose)} lost` : ''}.`);
    }
  }
  return n;
}
// Taking money from a character away (the host's game): who, how ('ko': beat it; 'pick': picked its pocket), at t.
// { entry, coin } or { why }.
export function takeFrom(e, from, fromName, how, t, rnd = Math.random) {
  if (!e?.kit) return { why: 'They are not here.' };
  const day = dayOf(t);
  if (e.taken?.[from] === day) return { why: `You have had money from ${e.name} once today already.` };
  const have = carried(e), coin = how === 'ko' ? Math.floor(have * KO_SHARE) : Math.floor(have * PICK_SHARE * (0.5 + rnd() * 0.5));
  const taken = {};
  for (const [k, d] of Object.entries(e.taken || {})) if (d === day) taken[k] = d;
  taken[from] = day;
  const log = [...(e.log || [])];
  pushLog(log, how === 'ko' ? `${when(t)}: ${fromName} attacked you and won${coin ? `, and took ${fmtCoins(coin)}` : ''}. Sent back to where you slept.` : `${when(t)}: someone picked your pocket${coin ? ` (${fmtCoins(coin)})` : ', and found nothing'}.`);
  const entry = { ...e, taken, log, lost: (e.lost || 0) + coin };
  if (how === 'ko') entry.ko = t + KO_HOURS * HOUR;
  return { entry, coin };
}
// What a player finds on their return: their entry's gains and losses, as lines, and the entry cleared of them.
export function settleReturn(e) {
  const got = e?.got || {}, xp = got.xp || {};
  const lines = [];
  if (e?.hrs?.train) lines.push(`Trained for ${e.hrs.train} hour${e.hrs.train > 1 ? 's' : ''}.`);
  if (e?.hrs?.work) lines.push(`Worked for ${e.hrs.work} hour${e.hrs.work > 1 ? 's' : ''}.`);
  if (e?.fights && (e.fights.won || e.fights.lost)) lines.push(`Board missions: ${e.fights.won} won, ${e.fights.lost} lost.`);
  if (e?.hrs?.hired) lines.push(`Hired by other players: fought ${e.hrs.hired} battle${e.hrs.hired > 1 ? 's' : ''} for them.`);
  if (e?.hrs?.hiredDays) lines.push(`Hired by other players: ${e.hrs.hiredDays} day${e.hrs.hiredDays > 1 ? 's' : ''} with them.`);
  if (e?.hrs?.guard) lines.push(`Guarded the lair against ${e.hrs.guard} raid${e.hrs.guard > 1 ? 's' : ''} (${e.hrs.guardWon || 0} held).`);
  return { xp, coin: got.coin || 0, lost: e?.lost || 0, log: [...(e?.log || [])], lines, entry: { ...e, got: null, lost: 0, log: [], hrs: {}, fights: null } };
}
export const pending = (e) => !!(e && (e.log?.length || e.lost || e.got?.coin || Object.keys(e.got?.xp || {}).length || e.hrs?.train || e.hrs?.work || e.hrs?.hired || e.hrs?.hiredDays || e.hrs?.guard));

export class CoopAway {
  constructor(g, C) {
    this.g = g; this.C = C;
    this.shown = new Map(); // key -> what is drawn of a character away: { key, name, av, char, fol, model, label, foes }
    this.writeAt = 0;
    this.spotCache = new Map();
    C.on('a.take', (from, m) => this.gotTake(from, m));
    C.on('a.took', (from, m) => this.gotTook(from, m));
    (C.ticks ||= []).push(() => this.tick());
    C.listen('reset', () => this.clear());
  }
  get S() { return this.g.S; }
  entry(key) { return this.S?.coopAway?.[key] || null; }
  member(key) { return (this.C.world?.members || []).some((m) => m.key === key); }
  // a member who is not here now (and so whose character may be about the world on its own)
  absent(key) {
    const C = this.C;
    if (!key || key === C.meKey) return false;
    return C.host ? !C.connOf(key) : !C.person(key);
  }

  // ------------------------------------------------------------------ your own entry
  act() { return ACTS[this.S?.coopAct] ? this.S.coopAct : 'away'; }
  setAct(act) {
    if (!ACTS[act] || !this.S?.coop) return;
    this.S.coopAct = act;
    if (act === 'hire' && !this.S.coopTerms) this.S.coopTerms = this.C.hire?.terms() || null; // (game/coophire.js: its terms, the default till set)
    this.write(true);
  }
  // What you fight with, rested (an absent character is always rested when it fights).
  kitNow() {
    return { chars: this.g.partyChars().map((c) => { const x = JSON.parse(JSON.stringify(c)); x.isPlayer = c === this.S.player || !!c.isPlayer; CH.restore(x); return x; }) };
  }
  // Your entry, as your game keeps it while you are here: what you chose, what you fight with, the coin you carry and
  // where you last slept (force: now; otherwise only when it changed, and not more often than WRITE_EVERY).
  write(force = false) {
    const S = this.S, C = this.C, me = C.meKey;
    if (!S?.coop || !me || !C.online || (C.guest && !C.ready)) return;
    const now = performance.now();
    if (!force && now - this.writeAt < WRITE_EVERY) return;
    this.writeAt = now;
    const A = (S.coopAway ||= {}), e = A[me] || {};
    const mine = { name: C.meName, act: this.act(), coin: Math.max(0, Math.round(S.coin || 0)), home: S.coopSlept || null, kit: this.kitNow(), terms: S.coopTerms || null, forHire: !!S.coopForHire,
      band: bandOf(S) }; // what you lead, for the others' games (game/coopguild.js)
    if (Object.keys(mine).every((k) => JSON.stringify(e[k]) === JSON.stringify(mine[k]))) return;
    A[me] = { ...e, ...mine };
    if (force) C.syncSoon();
  }
  // (in the journal, marked as important, but not told on screen there: ui.coopAwaySummary shows it, once)
  note(text) {
    this.g.journal(text);
    const j = this.S.journal?.at(-1);
    if (j?.text === text) j.important = true;
  }
  // Back in the world: what your character did while you were away, yours now.
  // own: the day turns run for what you own (Game.ownCatchUp), into the same summary.
  returned(own = null) {
    const S = this.S, C = this.C, me = C.meKey, e = this.entry(me);
    if (!pending(e)) {
      if (!own) return;
      this.note(`While you were away: ${own.lines.join(' ')}`);
      this.g.ui.coopAwaySummary?.({ lines: own.lines, log: own.log });
      return;
    }
    const r = settleReturn(e);
    for (const [id, n] of Object.entries(r.xp)) {
      const c = id === 'player' ? S.player : S.companions?.[id];
      if (!c || !(n > 0)) continue;
      if (CH.wears(c, 'avarice')) { c.avarice = (c.avarice || 0) + n; continue; } // the black gauntlet keeps it (data/canon_gear.js)
      CH.gainXP(c, n);
    }
    S.coin = Math.max(0, Math.round(S.coin + r.coin - r.lost));
    S.coopAway[me] = r.entry;
    C.syncSoon();
    const xpTxt = Object.entries(r.xp).filter(([, n]) => n > 0).map(([id, n]) => `${id === 'player' ? 'you' : S.companions?.[id]?.name || 'a companion'} +${n} XP`);
    const sums = [...r.lines, xpTxt.length ? `Experience: ${xpTxt.join(', ')}.` : '', r.coin ? `Earned ${fmtCoins(r.coin)}.` : '', r.lost ? `Lost ${fmtCoins(r.lost)}.` : '', ...(own?.lines || [])].filter(Boolean);
    this.note(`While you were away: ${sums.join(' ') || 'nothing much.'}`);
    this.g.ui.coopAwaySummary?.({ lines: sums, log: [...r.log, ...(own?.log || [])] });
  }

  // ------------------------------------------------------------------ the host: those who are away
  // (Game.hourly) every member whose player is offline, an hour on.
  hourly() {
    const S = this.S, C = this.C;
    if (!S?.coop || !C.host || !S.coopAway) return;
    for (const [key, e] of Object.entries(S.coopAway)) {
      if (!this.absent(key) || !this.member(key)) continue;
      try { const n = stepHour(this.g, e, key, S.t); if (n !== e) S.coopAway[key] = n; } catch (err) { console.error('coop away', err); }
    }
  }
  // ('a.take') a player beat a character away, or picked its pocket: once a day each, the host pays them from it.
  gotTake(from, m) {
    const S = this.S, C = this.C;
    if (!C.host || !S?.coopAway) return;
    const key = String(m?.key || ''), how = m?.how === 'pick' ? 'pick' : 'ko', e = S.coopAway[key];
    const r = !this.absent(key) || !this.member(key) ? { why: 'They are back.' } : takeFrom(e, from, C.nameOf(from), how, S.t);
    if (r.entry) S.coopAway[key] = r.entry;
    C.send(from, { k: 'a.took', key, how, coin: r.coin || 0, why: r.why || null });
  }
  // ('a.took') what the host paid you from a character away
  gotTook(from, m) {
    const S = this.S, C = this.C;
    if (!S || from !== C.hostKey()) return;
    const coin = clamp(Math.floor(+m.coin || 0), 0, 1e9), name = this.entry(m.key)?.name || 'them';
    if (m.why) { this.g.ui.toast?.(String(m.why).slice(0, 140), 4000); return; }
    S.coin += coin;
    if (coin) this.g.sfx?.('coin');
    this.g.journal(m.how === 'pick' ? `You lift ${fmtCoins(coin)} from ${name}'s purse.` : coin ? `You take ${fmtCoins(coin)} from ${name}'s purse.` : `${name}'s purse is empty.`, true);
  }
  take(key, how) {
    const C = this.C;
    if (C.host) { this.gotTake(C.meKey, { key, how }); return; }
    if (!C.send(C.hostKey(), { k: 'a.take', key, how })) this.g.ui.toast?.('The host cannot be reached.', 3000);
  }

  // ------------------------------------------------------------------ every frame
  tick() {
    const C = this.C;
    if (!this.S?.coop || (C.guest && !C.ready)) return;
    this.returned(this.g.ownCatchUp?.() || null); // (wages, upkeep and income for the days you missed: Game.ownCatchUp)
    this.write();
  }
  // Where a character away is now: { m, x, y, z, r, s, fight } or null (not in the world, or nowhere this game can
  // place it).
  placeOf(key, e, here) {
    const S = this.S, t = S.t;
    if (!e?.kit?.chars?.length) return null;
    if (!ACTS[e.act] || e.act === 'away') return this.C.wanted?.hiding(key) || null; // on the wanted posters: lying low where last seen (game/coopwanted.js)
    // hired (game/coophire.js): a pace behind the one who hired it, wherever they are
    const job = this.C.hire?.busy(key);
    if (job) {
      const P = this.g.player, a = job.by === this.C.meKey ? (P?.body ? { m: this.C.mapId(), x: P.body.pos.x, y: P.body.pos.y, z: P.body.pos.z, r: P.yaw || 0, s: P.state } : null) : this.C.players.get(job.by)?.av;
      if (!a || a.x == null) return null;
      const i = Math.max(0, this.C.hire.on().filter((j) => j.stand && j.by === job.by).map((j) => j.id).sort().indexOf(job.id));
      const back = 2 + (i >> 1) * 1.4, side = (i & 1 ? 1 : -1) * 1.2, r = a.r || 0;
      return { m: a.m, x: a.x - Math.sin(r) * back + Math.cos(r) * side, y: a.y, z: a.z - Math.cos(r) * back - Math.sin(r) * side, r, s: a.s === 'walk' || a.s === 'run' ? a.s : 'idle' };
    }
    const f = e.fight && t >= e.fight.t && t < e.fight.t + FIGHT_SHOW ? e.fight : null;
    if (f) {
      if (here !== 'world') return { m: 'world' };
      const y = this.groundAt(f.x, f.z);
      return { m: 'world', x: f.x - 3 + 0.5, y, z: f.z + 0.5, r: Math.PI / 2, s: 'idle', fight: f };
    }
    if (!awake(t) || (e.ko && t < e.ko)) {
      const h = e.home;
      if (h?.m) return { m: h.m, x: h.x, y: h.y, z: h.z, r: 0, s: 'idle' };
      return this.spot('er_inn_copper', key, here);
    }
    if (e.act === 'guard') return this.lairStand(key, here);
    return this.spot(ACTS[e.act].at, key, here);
  }
  // A guard (game/coopguild.js): in the lair of the lord it serves, side by side with the others guarding it there.
  lairStand(key, here) {
    const lairOf = (k) => { const b = this.S.coopBands?.[k]; return b?.kind === 'lair' ? this.C.guild?.leads(b.lead)?.lid || null : null; };
    const lid = lairOf(key);
    if (!lid) return null;
    if (here !== 'world') return { m: 'world' };
    const a = this.g.lairSpot?.(lid);
    if (!a) return null;
    const all = Object.entries(this.S.coopAway || {}).filter(([k, e]) => e?.act === 'guard' && this.absent(k) && lairOf(k) === lid).map(([k]) => k).sort();
    const i = Math.max(0, all.indexOf(key)), off = (i - (all.length - 1) / 2) * SLOT * 2;
    const y = a.y ?? this.groundAt(a.x, a.z);
    return { m: 'world', x: a.x + off, y, z: a.z, r: 0, s: 'idle' };
  }
  groundAt(x, z) {
    const w = this.g.world, h = Math.floor(heightAt(x, z));
    if (!w?.hasChunk?.(x >> 5, z >> 5)) return h;
    return w.surfaceY(Math.floor(x), Math.floor(z), h, 8, 12) ?? h;
  }
  // Outside the door of one of the borderlands' buildings, side by side with the others who stand there.
  spot(id, key, here) {
    if (here !== 'world') return { m: 'world' };
    let d = this.spotCache.get(id);
    if (!d) {
      const g = this.g, b = g.world?.plan?.buildings?.[id];
      if (!b?.door) return null;
      const bb = b.bbox, out = bb && g.outsideOf ? g.outsideOf({ x0: bb[0], z0: bb[2], x1: bb[3], z1: bb[5] }, { x: b.door.x, y: b.door.y ?? b.oy ?? 0, z: b.door.z }) : null;
      const at = out || b.door, cx = (bb[0] + bb[3]) / 2, cz = (bb[2] + bb[5]) / 2;
      d = { x: at.x, y: at.y ?? this.groundAt(at.x, at.z), z: at.z, r: Math.atan2(at.x - cx, at.z - cz) };
      this.spotCache.set(id, d);
    }
    const all = Object.entries(this.S.coopAway || {}).filter(([k, e]) => this.absent(k) && ACTS[e?.act]?.at === id).map(([k]) => k).sort();
    const i = Math.max(0, all.indexOf(key)), off = (i - (all.length - 1) / 2) * SLOT * 2;
    const sx = Math.cos(d.r), sz = -Math.sin(d.r); // sideways, along the wall
    return { m: 'world', x: d.x + sx * off, y: d.y, z: d.z + sz * off, r: d.r, s: 'idle' };
  }
  // (Coop.update) draw everyone away who is where you are
  draw(dt, here) {
    const S = this.S, C = this.C, A = S?.coopAway, seen = new Set();
    if (A && S.coop) for (const [key, e] of Object.entries(A)) {
      if (!this.absent(key) || !this.member(key)) continue;
      const at = this.placeOf(key, e, here);
      if (!at || at.m !== here || at.x == null) continue;
      seen.add(key);
      let R = this.shown.get(key);
      if (!R) { R = { key, fol: new Map(), foes: [] }; this.shown.set(key, R); }
      R.name = `${e.name || C.nameOf(key)} (away)`; R.e = e; R.at = at;
      R.av = { m: at.m, x: at.x, y: at.y, z: at.z, r: at.r, s: at.s, mode: at.fight ? 'battle' : 'explore' };
      const sigs = R.sigFor === e.kit ? R.sigs : (R.sigFor = e.kit, R.sigs = e.kit.chars.map((c) => charSig(c)));
      R.char = sigs[e.kit.chars.findIndex((c) => c.isPlayer)] || sigs[0];
      const shown = C.drawBody(R, dt, here);
      // its party, a pace behind it
      const others = e.kit.chars.map((c, i) => [c, sigs[i]]).filter(([c]) => !c.isPlayer).slice(0, 4);
      others.forEach(([c, sig], i) => {
        let F = R.fol.get(c.id);
        if (!F) { F = {}; R.fol.set(c.id, F); }
        const back = 1.6 + (i >> 1) * 1.2, side = (i & 1 ? 1 : -1) * 0.9;
        F.char = sig;
        F.av = { m: at.m, x: at.x - Math.sin(at.r) * back + Math.cos(at.r) * side, y: at.y, z: at.z - Math.cos(at.r) * back - Math.sin(at.r) * side, r: at.r, s: 'idle' };
        if (shown) C.drawBody(F, dt, here); else if (F.model) F.model.visible = false;
      });
      for (const [id, F] of R.fol) if (!others.some(([c]) => c.id === id)) { C.dropModel(F); R.fol.delete(id); }
      this.drawFoes(R, at.fight, dt);
      C.drawLabel(R);
    }
    for (const [key, R] of this.shown) if (!seen.has(key)) this.drop(key);
  }
  // the group it is fighting, across the floor from it
  drawFoes(R, f, dt) {
    const sig = f ? `${f.t}:${f.seed}` : null;
    if (R.foeSig !== sig) { for (const M of R.foes) { this.g.r.scene.remove(M); disposeModel(M); } R.foes = []; R.foeSig = sig; }
    if (!f) return;
    if (!R.foes.length) {
      f.foes.slice(0, 4).forEach(([mid], i, all) => {
        try {
          const M = modelForMonster(mid);
          M.position.set(f.x + 3 + 0.5, R.at.y, f.z + 0.5 - (all.length >> 1) + i);
          M.rotation.y = -Math.PI / 2;
          this.g.r.scene.add(M);
          R.foes.push(M);
        } catch (e) { console.warn('coop away foe', e); }
      });
    }
    for (const M of R.foes) animate(M, dt, 'idle');
  }
  drop(key) {
    const R = this.shown.get(key);
    if (!R) return;
    this.C.dropModel(R);
    for (const F of R.fol.values()) this.C.dropModel(F);
    for (const M of R.foes) { this.g.r.scene.remove(M); disposeModel(M); }
    R.label?.remove();
    this.shown.delete(key);
  }
  clear() { for (const key of [...this.shown.keys()]) this.drop(key); this.spotCache.clear(); }
  // A character away in front of you, near enough to walk up to (Game.lookAhead): its drawn entry, or null.
  ahead(pos, yaw) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    let best = null, bd = 2.6;
    for (const R of this.shown.values()) {
      const M = R.model;
      if (!M?.visible) continue;
      const dx = M.position.x - pos.x, dz = M.position.z - pos.z, d = Math.hypot(dx, dz);
      if (d > bd || Math.abs(M.position.y - pos.y) > 2) continue;
      if (d > 0.6 && (dx * fx + dz * fz) / d < 0.35) continue;
      best = R; bd = d;
    }
    return best;
  }

  // ------------------------------------------------------------------ what you can do with one
  doing(e, key) {
    const job = key && this.C.hire?.busy(key);
    if (job) return `hired by ${job.byName}`;
    const t = this.S.t, f = e.fight && t >= e.fight.t && t < e.fight.t + FIGHT_SHOW ? e.fight : null;
    if (f) return `fighting ${names(f.foes)} ${f.area}`;
    if (e.ko && t < e.ko) return 'resting after a beating';
    if (!awake(t)) return 'asleep';
    if (e.act === 'guard') { const b = this.S.coopBands?.[key]; return b?.kind === 'lair' ? `guarding ${b.name}` : 'about'; }
    if (!ACTS[e.act] || e.act === 'away') return 'lying low';
    return ACTS[e.act]?.doing || 'about';
  }
  takenToday(key) { return this.entry(key)?.taken?.[this.C.meKey] === dayOf(this.S.t); }
  pickChance() {
    const c = this.S.player, A = CH.effAttrs(c);
    const p = 0.25 + (A.dex - 10) * 0.04 + (c.skills?.stealth || 0) / 200 + CH.thiefLevels(c) * 0.04 - 0.15; // (as an adventurer's: game/dialogue.js pickChance)
    return clamp(p, 0.05, 0.95);
  }
  // Why you cannot attack it now, or null.
  problem(key) {
    const g = this.g, R = this.shown.get(key), e = this.entry(key);
    if (!R || !e) return 'They are not here.';
    if (this.S.coopDown || g.mode !== 'explore' && g.mode !== 'menu') return 'Not now.';
    if (R.at?.fight) return 'They are in a fight.';
    const job = this.C.hire?.busy(key);
    if (job) return job.by === this.C.meKey ? 'You hired them.' : `They are working for ${job.byName}.`;
    if (e.ko && this.S.t < e.ko) return 'They are still getting over a beating.';
    if (this.C.party.p && this.C.party.inParty(key)) return 'They are in your party.';
    return null;
  }
  // Watching its fight: the very fight its party fought (rpg/arena.js boutUnseen), drawn where it stands.
  watch(key) {
    const g = this.g, R = this.shown.get(key), e = this.entry(key), f = R?.at?.fight;
    if (!f || !e) return 'There is no fight to watch.';
    const y = this.groundAt(f.x, f.z), foeNames = names(f.foes);
    g.spectateBout(null, null, null, {
      units: { a: kitUnits(g, e.kit, key, 'ally', fightCtx(f)), b: foeUnitsOf(f.foes) }, flat: true, mid: { x: f.x, y, z: f.z }, seed: f.seed, sun: f.sun,
      title: `${e.name} against ${foeNames}`, nameA: e.name, nameB: foeNames.charAt(0).toUpperCase() + foeNames.slice(1), note: `${e.name}'s player is away: fought on Auto`, from: 'From the edge of the fight',
      onDone: () => {},
    });
    return null;
  }
  attack(key) {
    const g = this.g, why = this.problem(key);
    if (why) return why;
    const R = this.shown.get(key), e = this.entry(key), town = this.C.pvp.inTown(), hunt = !!this.C.wanted?.hunting(key);
    const foes = kitUnits(g, e.kit, key, 'enemy', g.battleCtx());
    for (const u of foes) { const M = u.uid.endsWith('~player') ? R.model : R.fol.get(u.uid.split('~')[1])?.model || R.model; if (M) u.whint = { x: M.position.x, z: M.position.z }; }
    if (g.mode === 'menu') { g.ui.close?.(true); g.mode = 'explore'; }
    const b = g.startBattle({ enemies: foes, title: e.name, from: { x: R.model.position.x, z: R.model.position.z }, meta: { coopAway: key, awayTown: town, awayName: e.name, awayHunt: hunt } });
    if (!b) return 'The fight could not start here.';
    // the law, in a town: an attack on a player's character is assault, as on the player (not on one whose wanted
    // poster you hold: game/coopwanted.js)
    if (town && !hunt) g.crime('assault', g.city ? g.city.region : g.placeAt() || 'erantel', null, `attacked ${e.name} in the street`, 40);
    return null;
  }
  // (Game.endBattle) a fight with a character away is over: nothing for anyone but what you take from its purse.
  ended(b) {
    const key = b.meta.coopAway, name = b.meta.awayName || this.C.nameOf(key);
    if (b.state === 'victory') {
      this.take(key, 'ko');
      this.g.journal(`You beat ${name}. Their character is carried back to where they last slept.`, true);
      this.C.wanted?.caught(key, 'away'); // wanted, and you hold the poster: the town pays you (game/coopwanted.js)
    } else if (b.state === 'fled') this.g.journal(`You got away from ${name}.`, true);
    return true;
  }
  // (Game.defeat) beaten by a character away: as by its player (game/cooppvp.js)
  lost(b) {
    const key = b.meta.coopAway, name = b.meta.awayName || this.C.nameOf(key);
    if (b.meta.awayTown) { this.C.pvp.knockedOut(name); return; }
    this.C.death.fall(b, { by: key, byName: name });
  }
  pick(key) {
    const g = this.g, S = this.S, e = this.entry(key);
    if (!e) return;
    CH.raiseSkill(S.player, 'stealth', 2);
    if (Math.random() < this.pickChance()) {
      CH.addKarma(S.player, -4); CH.addDeed(S.player, 'thefts', 1);
      this.take(key, 'pick');
      return;
    }
    g.crime('theft', g.city ? g.city.region : g.placeAt() || 'erantel', null, `tried to pick ${e.name}'s pocket`, 40);
    g.ui.toast?.(`${e.name}'s hand closes on your wrist. You pull free and back away.`, 4000);
  }
}
