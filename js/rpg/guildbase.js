// Building up your guild's base: rooms you pay to build and pay to keep running.
// Pure rules on the save state S. The upgrades feed into the jobs your people already do (rpg/creation.js).
import * as CH from './character.js';
import * as PER from '../data/personality.js';
import { jobNow } from './needs.js';

export const UPGRADES = {
  barracks: { name: 'Barracks', cost: 1500, upkeep: 5, lvl: 10, desc: 'Bunks and a mess for the guild: one more companion can travel with you.' },
  workshop: { name: 'Workshops', cost: 2000, upkeep: 6, lvl: 10, desc: 'A proper smithy, still-room, kitchen and stores: everyone working at the base produces 25% more.' },
  infirmary: { name: 'Infirmary', cost: 1200, upkeep: 4, lvl: 10, desc: 'Cots and clean linen: injuries heal a day faster, and your people resting at the base recover fully each day.' },
  yard: { name: 'Training Yard', cost: 1800, upkeep: 6, lvl: 12, desc: 'Members at the base without a job train all day and gain experience.' },
  office: { name: 'Contract Office', cost: 2500, upkeep: 5, lvl: 14, desc: 'The guild takes paid contracts from the town: members without a job earn coin, and the guild\'s name grows.' },
  vault: { name: 'Vault', cost: 3000, upkeep: 3, lvl: 16, desc: 'A strongroom under the base: your storage chest cannot be robbed, and coin left with the guild treasurer earns 1% a week.' },
};
export const ORDER = ['barracks', 'infirmary', 'workshop', 'yard', 'office', 'vault'];

export const built = (S, id) => !!(S.guild?.rooms?.[id] && !S.guild.unpaid);
export function buildCheck(S, id) {
  const U = UPGRADES[id], problems = [];
  if (!S.guild) problems.push('You need a guild first.');
  else if (S.guild.rooms?.[id]) problems.push('Already built.');
  if (U && CH.totalLevel(S.player) < U.lvl) problems.push(`Character level ${U.lvl}.`);
  if (U && S.coin < U.cost) problems.push(`${U.cost}c.`);
  if (S.guild && S.guild.base === 'estate') problems.push('The guild sits on your land: its rooms are buildings you put up on your lots (the Land tab).');
  else if (S.guild && S.house !== S.guild.base) problems.push('Your guild has no base: you no longer own the property.');
  return problems;
}
export function build(S, id, now) {
  if (buildCheck(S, id).length) return false;
  S.coin -= UPGRADES[id].cost;
  (S.guild.rooms ||= {})[id] = now;
  return true;
}
export const upkeep = (S) => Object.keys(S.guild?.rooms || {}).reduce((a, id) => a + (UPGRADES[id]?.upkeep || 0), 0);

// Guild members and creations at the base with no job: they train or take contracts.
export function idleAtBase(S) {
  const g = S.guild;
  if (!g) return [];
  const ids = new Set([...(g.members || []), ...Object.keys(S.made || {})]);
  return [...ids].filter((id) => {
    const c = S.companions[id], m = S.made?.[id];
    return c && !S.party.includes(id) && !c.caravan && !(m && (jobNow(m) || m.gone || m.pending));
  }).map((id) => S.companions[id]);
}

// The guild's books: what it brought in and what it cost, a line a day, the last BOOK_DAYS kept (game/completion.js
// reads its last week).
export const BOOK_DAYS = 14;
const book = (g, day, gain, cost) => { (g.books ||= []).push({ day, gain, cost }); if (g.books.length > BOOK_DAYS) g.books.splice(0, g.books.length - BOOK_DAYS); };
// Once a day: upkeep, then what the rooms do.
export function guildDaily(S, day) {
  const g = S.guild, log = [];
  if (!g?.rooms || !Object.keys(g.rooms).length) return log;
  const cost = upkeep(S);
  if (S.coin < cost) {
    if (!g.unpaid) log.push(`You could not pay the ${cost}c upkeep on the guild's rooms. They stand empty until you can.`);
    g.unpaid = true;
    book(g, day, 0, 0);
    return log;
  }
  S.coin -= cost;
  let gain = 0;
  if (g.unpaid) log.push('The guild\'s rooms are staffed again.');
  g.unpaid = false;
  const idle = idleAtBase(S);
  if (built(S, 'yard')) for (const c of idle) { const r = CH.gainXP(c, (15 + 6 * CH.totalLevel(c)) * PER.workMul(c)); if (r.levels) log.push(`${c.name} has trained hard enough to reach a new level.`); }
  if (built(S, 'office') && idle.length) {
    const earned = idle.reduce((a, c) => a + Math.round(3 * CH.totalLevel(c) * PER.workMul(c)), 0);
    S.coin += earned; g.contracts = (g.contracts || 0) + earned; gain += earned;
    S.factions.guild = Math.min(100, (S.factions.guild || 0) + 0.1 * idle.length);
    if (day % 7 === 0) log.push(`The guild's contracts brought in ${g.contracts}c this week.`), (g.contracts = 0);
  }
  if (built(S, 'vault') && day % 7 === 0 && g.treasury > 0) { const i = Math.floor(g.treasury * 0.01); g.treasury += i; gain += i; if (i) log.push(`The guild treasury earned ${i}c in interest.`); }
  if (built(S, 'infirmary')) for (const c of idle) { const d = CH.derived(c); c.hp = d.maxHp; c.mp = d.maxMp; }
  book(g, day, gain, cost);
  return log;
}
export function deposit(S, n) { n = Math.min(n, S.coin); if (n <= 0 || !built(S, 'vault')) return 0; S.coin -= n; S.guild.treasury = (S.guild.treasury || 0) + n; return n; }
export function withdraw(S, n) { n = Math.min(n, S.guild?.treasury || 0); if (n <= 0) return 0; S.guild.treasury -= n; S.coin += n; return n; }
// Hooks the rest of the game reads.
export const partyBonus = (S) => (built(S, 'barracks') ? 1 : 0);
export const workMul = (S) => (built(S, 'workshop') ? 1.25 : 1);
export const healBonus = (S) => (built(S, 'infirmary') ? 1 : 0);
export const chestSafe = (S) => built(S, 'vault');
