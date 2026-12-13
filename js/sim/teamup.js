// Working a job together with another adventurer team (this game's own). The other teams never come because you
// call them. A team that wants another blade either asks you to your face (an ask: for a few days any of them will
// put the job to you if you speak to them) or pins a notice for help on the E-Rantel guild board (a joint request,
// taken like any other). Take either and its members travel with you until the job is reported, fight beside you as
// themselves (their own classes and gear, under their own control), and take their share of the purse when you
// report it. Who asks, and when, is rolled each morning; a team only asks someone near its own rank whom it has met.
//
// Pure rules on the save state S. The game layer (game/game.js teamUp*) draws the members following you and puts
// them into your fights; game/dialogue.js teamUpOptions is how you are asked, and how you talk to them on the road.
import { RNG } from '../core/math.js';
import { rankIndex } from './society.js';
import { BOARD_TEMPLATES, makeQuestFromTemplate, LOCATIONS, DAY } from './quests.js';
import * as CH from '../rpg/character.js';
import { unitFromChar } from '../rpg/combat.js';
import { ITEMS } from '../data/items.js';
import { CANON_POCKETS } from '../data/treasure.js';

// The teams that ever ask. voice: who puts it to you (any member will, if they are the one you speak to).
//   since: the story event that must be behind them first (the Swords of Darkness are on Nfirea's herb trip, and
//   then at the Bareare shop, until it is over; they ask nobody before that).
//   post: they pin notices on the E-Rantel board (Blue Rose live in the royal capital: they only ask).
export const TEAMUP = {
  swords: { voice: 'peter', post: true, since: 'clementine' },
  kralgra: { voice: 'igvarge', post: true },
  rainbow: { voice: 'moknach', post: true },
  heavenwolf: { voice: 'belliba', post: true },
  bluerose: { voice: 'lakyus', post: false },
};
export const SHARE = 0.5; // the team's part of the purse (and of the guild points: SHARE_PTS)
export const SHARE_PTS = 0.6; // of the points, you keep this much: a shared job counts for less on your record
export const ASK_DAYS = 3; // how long an ask stands
export const ASK_CHANCE = 0.08, POST_CHANCE = 0.1; // each morning, for a team that is free and has neither out
export const HURT_DAYS = 2; // a member who falls goes home to mend
export const OWN_JOB_CHANCE = 0.15; // a team of another city (Blue Rose) out of town on a job of its own, each morning

// How each of them fights (class levels and gear). The gear is the story's where it is told (Blue Rose's three
// named pieces: data/canon_gear.js); the classes and levels are this game's.
export const BUILDS = {
  peter: { classes: [['fighter', 9]], equip: { main: 'longsword_steel', off: 'kite_shield', body: 'chainmail_iron' } },
  lukrut: { classes: [['ranger', 8]], equip: { main: 'shortbow', body: 'leather_armor' } },
  ninya: { classes: [['mage', 8]], equip: { main: 'staff_oak', body: 'robe' } },
  dyne: { classes: [['druid', 8]], equip: { main: 'staff_oak', body: 'hide_armor' } },
  igvarge: { classes: [['fighter', 14], ['warrior', 8]], equip: { main: 'longsword_steel', off: 'kite_shield', body: 'fullplate_mithril' } },
  moknach: { classes: [['fighter', 13], ['ranger', 8]], equip: { main: 'longsword_steel', body: 'chainmail_steel' } },
  belliba: { classes: [['ranger', 13], ['thief', 8]], equip: { main: 'longbow_steel', body: 'studded_armor' } },
  lakyus: { classes: [['cleric', 15], ['fighter', 10], ['paladin', 6]], equip: { main: 'kilineiram', body: 'fullplate_mithril' } },
  gagaran: { classes: [['warrior', 15], ['fighter', 10], ['berserker', 5]], equip: { main: 'fel_iron', body: 'gaze_bane' } },
  tia: { classes: [['thief', 15], ['ninja', 10], ['assassin', 4]], equip: { main: 'shortsword_steel', off: 'dagger_steel', body: 'studded_armor' } },
  tina: { classes: [['thief', 15], ['ninja', 10], ['assassin', 4]], equip: { main: 'shortsword_steel', off: 'dagger_steel', body: 'studded_armor' } },
  evileye: { race: 'vampire', classes: [['vampire', 5], ['true_vampire', 5], ['mage', 15], ['archmage', 5], ['summoner', 10], ['necromancer', 5]], equip: { main: 'staff_oak', body: 'robe' } },
};

export const team = (S, tid) => S.teams?.[tid] || null;
// The members alive (their records exist once you have been where they live: Blue Rose's, in the royal capital).
export function members(S, tid) { return (team(S, tid)?.members || []).filter((id) => S.npcs[id] && S.npcs[id].alive !== false); }
// Free to work a job with you: in town, all of them at home and nobody's but their own.
export function free(S, tid) {
  const T = TEAMUP[tid], tm = team(S, tid);
  if (!T || !tm || !tm.alive || tm.status !== 'town' || S.teamUp?.team === tid) return false;
  if (T.since && S.arcsDone?.[T.since] == null) return false;
  const ms = members(S, tid);
  return ms.length > 0 && ms.every((id) => { const n = S.npcs[id]; return !n.away && !n.inParty && !n.guildNPC && !((n.hurtUntil || 0) > S.t); });
}
// Would they ask you? Only someone they have met, with a plate no more than one rank below their own (Blue Rose
// will also ask whoever stood on their line the night the demons came: rpg/riot.js).
export function wouldAsk(S, tid) {
  const tm = team(S, tid);
  if (!tm || !S.rank || S.rank === 'none' || S.teamUp) return false;
  if (!members(S, tid).some((id) => S.npcs[id].met)) return false;
  const stood = tid === 'bluerose' && (S.riot?.beaten?.length || S.riot?.freed?.length || S.riot?.choice === 'line');
  return rankIndex(S.rank) >= rankIndex(tm.rank) - 1 || !!stood;
}

// Jobs worth their while: a fight (a bounty on beasts or men, or a place to clear), from the board's own kinds, of
// the two highest ranks they could take, and not one you already have.
export function jobsFor(S, tid, t = S.t) {
  const tm = team(S, tid);
  if (!tm) return [];
  const ri = rankIndex(tm.rank);
  const ok = BOARD_TEMPLATES.filter((tpl) => {
    if (tpl.once || tpl.contract || rankIndex(tpl.rank) > ri) return false; // the guild's contracts (sim/contracts.js) are not team work
    const probe = tpl.make(new RNG(1));
    if (!probe || (probe.kind !== 'kill' && probe.kind !== 'clear')) return false;
    if (S.quests?.some((q) => q.tpl === tpl.k && q.state === 'active')) return false;
    if (probe.kind === 'clear') { const L = LOCATIONS[probe.target.loc]; if (L?.flagGone && S.flags?.[L.flagGone]) return false; }
    if (tpl.k === 'goblin_camp' && S.cleared?.goblincamp && S.cleared.goblincamp > t - 10 * DAY) return false;
    return true;
  });
  const tiers = [...new Set(ok.map((x) => rankIndex(x.rank)))].sort((a, b) => b - a).slice(0, 2);
  return ok.filter((x) => tiers.includes(rankIndex(x.rank)));
}
// A job done together: the purse and points shown are yours (the team takes SHARE of the purse when you report it).
export function jointQuest(S, tid, tpl, r, t) {
  const tm = team(S, tid), base = makeQuestFromTemplate(tpl, r, t), R = base.reward || {};
  const purse = R.coin || 0;
  return {
    ...base, team: tid, purse,
    title: `${tm.name}: ${base.title}`,
    desc: `${base.desc} ${tm.name} want another blade for it. They go with you, and when it is reported they take ${Math.round(SHARE * 100)}% of the purse (${purse}c in all).`,
    reward: { ...R, coin: Math.round(purse * (1 - SHARE)), pts: Math.max(1, Math.round((R.pts || 0) * SHARE_PTS)) },
  };
}

// Each morning: asks and notices that have gone stale come down; a team that is free, with nothing out, may ask you
// (if it would) or pin a notice. Returns what happened, for the journal: [{ team, kind: 'ask' | 'post', q? }].
export function daily(S, t, seed) {
  const r = new RNG(seed >>> 0), out = [];
  for (const [tid, tm] of Object.entries(S.teams || {})) if (tm.ask && (tm.ask.until <= t || !free(S, tid))) tm.ask = null;
  S.board = (S.board || []).filter((q) => !q.team || free(S, q.team));
  for (const tid of Object.keys(TEAMUP)) {
    const tm = team(S, tid);
    if (!tm || !free(S, tid) || tm.ask || S.board.some((q) => q.team === tid)) continue;
    // a team that works out of another city (Blue Rose) takes its own jobs there, and is away for them; never in the
    // days the demons came to the capital, when the books have them in its streets
    if (tm.region && !(t >= 55 * DAY && t < 59 * DAY) && r.chance(OWN_JOB_CHANCE)) { tm.status = 'quest'; tm.until = t + r.int(2, 4) * DAY; out.push({ team: tid, kind: 'away' }); continue; }
    const jobs = jobsFor(S, tid, t);
    if (!jobs.length) continue;
    if (wouldAsk(S, tid) && r.chance(ASK_CHANCE)) {
      tm.ask = { tpl: r.pick(jobs).k, seed: r.int(1, 1e9), made: t, until: t + ASK_DAYS * DAY };
      out.push({ team: tid, kind: 'ask' });
    } else if (TEAMUP[tid].post && r.chance(POST_CHANCE)) {
      const q = jointQuest(S, tid, r.pick(jobs), r, t);
      S.board.push(q);
      out.push({ team: tid, kind: 'post', q });
    }
  }
  return out;
}
// The job a team is asking you to do with them, as a quest (not yet taken).
export function askedQuest(S, tid, t = S.t) {
  const tm = team(S, tid), A = tm?.ask;
  if (!A || A.until <= t || !free(S, tid)) return null;
  const tpl = BOARD_TEMPLATES.find((x) => x.k === A.tpl);
  return tpl ? jointQuest(S, tid, tpl, new RNG(A.seed), t) : null;
}

// Setting out: the members leave their routine to travel with you (n.inParty: drawn following you, not at home).
export function begin(S, tid, q, t = S.t) {
  if (!free(S, tid)) return null;
  const tm = team(S, tid), ids = members(S, tid);
  S.teamUp = { team: tid, q: q.id, ids, since: t };
  for (const id of ids) S.npcs[id].inParty = true;
  tm.ask = null; tm.status = 'quest'; tm.until = 0; // until 0: home when the job is, not on a clock
  return S.teamUp;
}
// The job over (reported, failed or given up): they go home. Returns the team-up that ended.
export function end(S) {
  const U = S.teamUp;
  if (!U) return null;
  for (const id of U.ids) if (S.npcs[id]) S.npcs[id].inParty = false;
  const tm = team(S, U.team);
  if (tm?.alive) { tm.status = 'town'; tm.until = 0; }
  S.teamUp = null;
  return U;
}
// One of them out of it (fallen in a fight): home to mend. The rest go on; with nobody left it is over.
export function drop(S, id, t = S.t) {
  const U = S.teamUp;
  if (!U || !U.ids.includes(id)) return null;
  U.ids = U.ids.filter((x) => x !== id);
  const n = S.npcs[id];
  if (n) { n.inParty = false; n.hurtUntil = t + HURT_DAYS * DAY; }
  if (!U.ids.length) end(S);
  return n;
}
export const withYou = (S) => (S.teamUp ? S.teamUp.ids.map((id) => S.npcs[id]).filter((n) => n && n.alive !== false) : []);
export const questOf = (S) => (S.teamUp ? S.quests.find((q) => q.id === S.teamUp.q) || null : null);

// The character a member fights as, beside you (rpg/combat.js unitFromChar): their build, their level, their gear.
export function fighterFor(n) {
  // a rival adventurer (rpg/rivals.js) carries its own class and gear on its record
  const B = BUILDS[n.id] || (n.build ? { classes: [[n.build.cls || 'fighter', Math.max(1, n.lvl || 1)]], equip: n.build.equip } : { classes: [['fighter', Math.max(1, n.lvl || 1)]] });
  const c = CH.newCharacter({ id: n.id, name: n.name, race: B.race || n.race || 'human', sex: n.sex, look: { ...(n.look || {}) }, karma: n.karma || 0, fixedKit: !!BUILDS[n.id], rollSeed: CH.seedOf(n.id) });
  // as many of those levels as they have now (raised from the dead, they lost some: the last classes go first)
  let left = Math.max(1, n.lvl || B.classes.reduce((s, [, k]) => s + k, 0));
  for (const [cls, k] of B.classes) for (let i = 0; i < k && left > 0; i++, left--) {
    if (!Object.keys(c.classes).length) CH.addClassLevel(c, cls, true);
    else { c.pendingLevels++; CH.addClassLevel(c, cls); }
  }
  for (const [slot, id] of Object.entries(B.equip || {})) if (ITEMS[id]) c.equip[slot] = id;
  c.tactic = 'balanced';
  CH.restore(c);
  return c;
}
// Them in a fight, as themselves: beside you (side 'ally', fighting on their own judgement) or against you, if you
// set on them (side 'enemy': what the story has them carry is theirs to lose, data/treasure.js CANON_POCKETS). A
// story piece already yours is not also on them; hurt and not yet mended, they fight at half their strength.
export function unitFor(S, n, side = 'ally') {
  const c = fighterFor(n);
  for (const [slot, id] of Object.entries(c.equip)) if (id && ITEMS[id]?.canon && S.canonGot?.[id]) c.equip[slot] = null;
  if ((n.hurtUntil || 0) > S.t) c.hp = Math.max(1, Math.round(c.hp * 0.5));
  const u = unitFromChar(c, side, { uid: n.id, controlled: false });
  u.npcRec = n;
  if (side === 'enemy') { u.npcId = n.id; u.carries = (CANON_POCKETS[n.id] || []).filter((id) => !S.canonGot?.[id]); }
  return u;
}
