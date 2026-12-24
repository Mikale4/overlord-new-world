// Rival adventurer teams of E-Rantel. Three companies work the same guild board as you, each with its own temper:
// the Gravel Jackals (crooked copper plates who lean on newcomers), the Crimson Spur (an ambitious iron team that
// takes what it wants), and the Lantern Wardens (a gold team that competes hard and fairly). They take jobs off
// the board and rise in rank; they race you for contracts you have taken (whoever reports first is paid); they
// stop you in the street over it, and the worst of them wait for you on the road; and they remember: every race
// you win or lose, every threat you face down or bow to, every fight, purse and life you take or spare moves how
// much they resent you (grudge), think of you (respect) and fear you (fear).
//
// Pure rules on the save state S. The game layer (game/game.js) calls these at the right moments and shows the
// results; the conversations are in game/dialogue.js.
import * as CH from './character.js';
import { RANKS, rankIndex } from '../sim/society.js';
import { ITEMS } from '../data/items.js';

const DAY = 86400, HOUR = 3600;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Each member has a real build (class, level, gear); in a fight they are characters, not monster templates.
const ATTRS = {
  fighter: { str: 15, con: 14, dex: 12 }, warrior: { str: 15, con: 15, dex: 11 }, thief: { dex: 15, int: 12, cha: 12 },
  ranger: { dex: 15, wis: 12, con: 12 }, mage: { int: 15, wis: 12, dex: 12 }, cleric: { wis: 15, con: 12, cha: 12 },
};
export const RIVALS = {
  jackals: {
    name: 'the Gravel Jackals', short: 'Gravel Jackals', temper: 'crooked', rank: 'copper', fame: 10, home: 'er_inn_copper',
    about: 'Copper plates who never made iron and have stopped trying. They take escort work, pad their bounties with ears bought in the market, and lean on newcomers who take "their" jobs.',
    members: [
      { id: 'jackal_brock', name: 'Brock Hessel', sex: 'm', cls: 'warrior', lvl: 3, leader: true, equip: { main: 'handaxe_iron', body: 'hide_armor' }, look: { armor: 'hide', beard: true, bulky: true, hair: 0x5a3a1a } },
      { id: 'jackal_tamsin', name: 'Tamsin Kreel', sex: 'f', cls: 'thief', lvl: 3, equip: { main: 'dagger_iron', body: 'leather_armor' }, look: { armor: 'leather', hairStyle: 1, hair: 0x2a1a10 } },
      { id: 'jackal_oddo', name: 'Oddo Lunt', sex: 'm', cls: 'ranger', lvl: 2, equip: { main: 'shortbow', body: 'leather_armor' }, look: { armor: 'leather', hair: 0x8a6a3a } },
    ],
  },
  spur: {
    name: 'the Crimson Spur', short: 'Crimson Spur', temper: 'ruthless', rank: 'iron', fame: 35, home: 'er_inn_copper',
    about: 'An iron team in a hurry. Gerd Valcke means to make mithril before he is thirty, and treats every contract on the board as already his.',
    members: [
      { id: 'spur_gerd', name: 'Gerd Valcke', sex: 'm', cls: 'fighter', lvl: 7, leader: true, equip: { main: 'longsword_steel', body: 'chainmail_iron', off: 'iron_shield' }, look: { armor: 'chain', armorCol: 0x8a2a2a, hair: 0xb08040, cape: 0x8a1a1a } },
      { id: 'spur_hanne', name: 'Hanne Rusk', sex: 'f', cls: 'thief', lvl: 6, equip: { main: 'dagger_steel', body: 'studded_armor' }, look: { armor: 'leather', hairStyle: 2, hair: 0x1a1a1a, cape: 0x8a1a1a } },
      { id: 'spur_oskar', name: 'Oskar Pell', sex: 'm', cls: 'mage', lvl: 6, equip: { main: 'staff_oak', body: 'robe' }, look: { armor: 'robe', armorCol: 0x6a1a1a, hair: 0x3a2a1a } },
      { id: 'spur_wiebke', name: 'Wiebke Thal', sex: 'f', cls: 'cleric', lvl: 5, equip: { main: 'mace_iron', body: 'chainshirt_iron' }, look: { armor: 'chain', hairStyle: 1, hair: 0xc8a060, cape: 0x8a1a1a } },
    ],
  },
  wardens: {
    name: 'the Lantern Wardens', short: 'Lantern Wardens', temper: 'honourable', rank: 'gold', fame: 160, home: 'er_inn_silver',
    about: 'A gold team that has worked the borderlands for ten years. They compete hard for the best contracts and keep to the guild\'s rules even when nobody is looking.',
    members: [
      { id: 'warden_ilse', name: 'Ilse Morrow', sex: 'f', cls: 'fighter', lvl: 14, leader: true, equip: { main: 'longsword_steel', body: 'banded_iron', off: 'iron_shield' }, look: { armor: 'plate', armorCol: 0xa8a8b0, hairStyle: 1, hair: 0xd8c890, cape: 0x2a4a7a } },
      { id: 'warden_corwin', name: 'Corwin Ashe', sex: 'm', cls: 'ranger', lvl: 13, equip: { main: 'longbow_iron', body: 'studded_armor' }, look: { armor: 'leather', hair: 0x4a3a2a, beard: true, cape: 0x2a4a7a } },
      { id: 'warden_tilda', name: 'Tilda Brenn', sex: 'f', cls: 'cleric', lvl: 12, equip: { main: 'mace_steel', body: 'chainmail_iron' }, look: { armor: 'chain', hairStyle: 2, hair: 0x8a5a2a, cape: 0x2a4a7a } },
      { id: 'warden_benno', name: 'Benno Strahl', sex: 'm', cls: 'mage', lvl: 12, equip: { main: 'staff_magus', body: 'magerobe' }, look: { armor: 'robe', armorCol: 0x2a3a6a, hair: 0x9a9a9a } },
    ],
  },
};
const TEMPER = {
  // how each feels when: you beat them to a job, they beat you, you back down, you face them down, you pay them,
  // you beat them in a fair fight, they beat you, you beat them on the road and spare them
  crooked: { race: 0.30, raceDays: [3, 5], beat: [15, 0], lost: [-5, -2], backed: [-15, -10], faced: [-5, 4, 15], paid: [-35, -5], duelWon: [5, 0, 25], duelLost: [-20, -5], spared: [-15, 5, 35], ambush: true },
  ruthless: { race: 0.35, raceDays: [2, 4], beat: [18, 4], lost: [-5, -3], backed: [-15, -10], faced: [-5, 8, 12], paid: [-35, -5], duelWon: [10, 10, 20], duelLost: [-20, -5], spared: [-10, 10, 30], ambush: true },
  honourable: { race: 0.25, raceDays: [1.5, 3], beat: [6, 10], lost: [-3, 0], backed: [-10, -8], faced: [-5, 10, 0], paid: [-20, -15], duelWon: [-40, 25, 5], duelLost: [-15, 0], spared: [-30, 20, 10], ambush: false },
};
export const temperOf = (tm) => TEMPER[tm.temper] || TEMPER.ruthless;
const RACE_KINDS = new Set(['kill', 'clear', 'bring', 'hunt']);

// Add the rival teams and their people to a game: a new one, or a save from before they existed.
export function ensureRivals(S) {
  for (const [id, R] of Object.entries(RIVALS)) {
    if (!S.teams[id]) S.teams[id] = { name: cap(R.name), short: R.short, rank: R.rank, members: R.members.map((m) => m.id), status: 'town', until: 0, fame: R.fame, alive: true, rival: true, temper: R.temper, pts: RANKS[rankIndex(R.rank)].pts, jobs: 0, grudge: 0, respect: 0, fear: 0, mem: [], confronted: 0, ambushed: 0, hunt: 0 };
    for (const m of R.members) {
      if (S.npcs[m.id]) continue;
      S.npcs[m.id] = {
        id: m.id, name: m.name, sex: m.sex, race: 'human', role: 'adventurer', place: 'erantel', home: R.home, work: `${R.home}:spot`, team: id, rival: id,
        alive: true, aff: 0, trust: 0, fear: 0, met: false, mem: [], gold: Math.round(40 + m.lvl * m.lvl * 10), karma: R.temper === 'honourable' ? 150 : R.temper === 'crooked' ? -120 : -40,
        title: 'Adventurer', sched: 'adventurer', traits: [], lvl: m.lvl, plate: R.rank, leader: !!m.leader, build: { cls: m.cls, equip: m.equip },
        look: { seed: m.id, ...m.look }, bio: `${m.leader ? 'Leader' : 'A member'} of ${R.name}, ${RANKS[rankIndex(R.rank)].name.toLowerCase()}-plate adventurers of E-Rantel. ${R.about}`,
      };
    }
  }
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// A team's name in the middle of a sentence: "you let the Gravel Jackals go".
export const nameIn = (tm) => tm.name.replace(/^The /, 'the ');
export const rivalTeams = (S) => Object.entries(S.teams || {}).filter(([, t]) => t.rival);
export const membersOf = (S, id) => (S.teams[id]?.members || []).map((m) => S.npcs[m]).filter((n) => n && n.alive);
export const leaderOf = (S, id) => membersOf(S, id).find((n) => n.leader) || membersOf(S, id)[0] || null;
export const avgLevel = (S, id) => { const ms = membersOf(S, id); return ms.length ? ms.reduce((a, n) => a + n.lvl, 0) / ms.length : 0; };

// The character a member fights as: their class and level, their gear, hurt if they have not healed from the last
// fight.
export function fighterOf(n, t = 0) {
  const b = n.build || { cls: 'fighter' };
  const c = CH.newCharacter({ id: n.id, name: n.name, race: n.race || 'human', sex: n.sex, look: { ...n.look }, cls: b.cls, attrs: ATTRS[b.cls], karma: n.karma, rollSeed: CH.seedOf(n.id) }); // rebuilt for every fight: the same dice each time
  for (let i = 1; i < n.lvl; i++) { CH.gainXP(c, CH.xpToNext(CH.totalLevel(c))); CH.addClassLevel(c, b.cls); }
  for (const [slot, id] of Object.entries(b.equip || {})) if (ITEMS[id]) c.equip[slot] = id;
  CH.suitSkills(c);
  c.tactic = 'balanced';
  CH.restore(c);
  if ((n.hurtUntil || 0) > t) c.hp = Math.max(1, Math.round(c.hp * 0.5));
  return c;
}

// What happened between you and a team, from their side: moves their feelings, the members' own feelings about
// you, and goes into what they remember. dg, dr, df: grudge, respect, fear.
export function note(S, id, text, [dg = 0, dr = 0, df = 0] = [], t = S.t) {
  const tm = S.teams[id];
  if (!tm) return;
  tm.grudge = clamp((tm.grudge || 0) + dg, 0, 100);
  tm.respect = clamp((tm.respect || 0) + dr, 0, 100);
  tm.fear = clamp((tm.fear || 0) + df, 0, 100);
  if (text) { (tm.mem ||= []).push({ day: Math.floor(t / DAY), text }); if (tm.mem.length > 10) tm.mem.shift(); }
  for (const n of membersOf(S, id)) {
    n.aff = clamp((n.aff || 0) - dg * 0.6 + dr * 0.4, -100, 100);
    n.fear = clamp((n.fear || 0) + df * 0.5, 0, 100);
    if (text) { n.mem.push({ day: Math.floor(t / DAY), text }); if (n.mem.length > 12) n.mem.shift(); }
  }
}
// How a team stands toward you, in a few words.
export function standing(tm) {
  if (!tm.alive) return 'disbanded';
  if (tm.truce) return 'a truce with you';
  if ((tm.fear || 0) >= 50) return 'afraid of you';
  if (tm.grudge >= 70) return 'they hate you';
  if (tm.grudge >= 35) return 'they resent you';
  if ((tm.respect || 0) >= 40 && tm.grudge < 20) return 'they respect you';
  if (tm.grudge >= 10) return 'they have their eye on you';
  return 'no quarrel with you';
}

// You took a contract from the board: a rival may take the same one. Whoever reports first is paid. Returns the
// team's id, or null. Teams that fear you, or have a truce with you, or are busy, leave it.
export function contest(S, q, t, rng) {
  if (q.giver !== 'guild' || !q.tpl || !RACE_KINDS.has(q.kind) || q.race) return null;
  const left = (q.deadline || t + 6 * DAY) - t;
  const cands = rivalTeams(S).filter(([id, tm]) => tm.alive && tm.status === 'town' && !tm.truce && (tm.fear || 0) < 50 && rankIndex(tm.rank) >= rankIndex(q.rank) && membersOf(S, id).length >= 2 && !lent(S, id));
  if (!cands.length) return null;
  // the team that most wants it tries first
  cands.sort((a, b) => b[1].grudge - a[1].grudge);
  for (const [id, tm] of cands) {
    const T = temperOf(tm);
    const p = T.race + tm.grudge / 200 + (S.guild ? 0.1 : 0) - (tm.respect >= 50 && tm.temper === 'honourable' ? 0.2 : 0);
    if (rng() >= p) continue;
    const days = T.raceDays[0] + rng() * (T.raceDays[1] - T.raceDays[0]);
    const until = Math.min(t + days * DAY, t + left - 6 * HOUR);
    if (until - t < 12 * HOUR) continue; // not enough time left for anyone to race
    q.race = { team: id, until: Math.round(until) };
    tm.status = 'quest'; tm.until = q.race.until; tm.racing = q.id;
    return id;
  }
  return null;
}
// Races the rival has won by now: they reported first. Returns [{q, team}].
export function racesLost(S, t) {
  return S.quests.filter((q) => q.state === 'active' && q.race && t >= q.race.until && S.teams[q.race.team]?.alive).map((q) => ({ q, team: q.race.team }));
}
// They got there first: their fame and points, your loss.
export function rivalWins(S, q, t) {
  const id = q.race.team, tm = S.teams[id];
  const T = temperOf(tm);
  tm.fame += 8; tm.pts += q.reward?.pts || 2; tm.jobs = (tm.jobs || 0) + 1;
  tm.status = 'town'; tm.until = 0; tm.racing = null;
  note(S, id, `Beat you to "${q.title}"`, T.lost, t);
  return promoteCheck(S, id);
}
// You reported first: they came back empty-handed.
export function youWin(S, q, t) {
  const id = q.race.team, tm = S.teams[id];
  if (!tm) return null;
  tm.status = 'town'; tm.until = 0; tm.racing = null;
  note(S, id, `You beat us to "${q.title}"`, temperOf(tm).beat, t);
  return id;
}

// One of them is working for you on a commission (sim/commission.js): the team takes no job and lays no ambush until it is over.
const lent = (S, id) => membersOf(S, id).some((n) => n.inParty);
// Each hour: teams back from their jobs are paid and grow; a team down to one member breaks up; a hunt that found
// nobody gives up. Members are away from town while their team is out. Returns lines for the journal.
export function hourly(S, t) {
  const log = [];
  for (const [id, tm] of rivalTeams(S)) {
    if (!tm.alive) continue;
    if (membersOf(S, id).length < 2) {
      tm.alive = false; tm.status = 'disbanded'; tm.truce = false;
      log.push({ text: `${tm.name} have broken up: too few of them are left.`, chronicle: true });
      for (const n of membersOf(S, id)) n.away = false;
      continue;
    }
    // a race you dropped out of (the job failed or was given up): it is just their job now
    if (tm.racing && !S.quests.some((q) => q.id === tm.racing && q.state === 'active')) tm.racing = null;
    if (tm.status === 'quest' && tm.until && t >= tm.until && !tm.racing) { // a board job of their own, done
      tm.status = 'town'; tm.until = 0; tm.jobs = (tm.jobs || 0) + 1; tm.pts += 2 + rankIndex(tm.rank); tm.fame += 4;
      const up = promoteCheck(S, id);
      if (up) log.push(up);
    }
    if (tm.status === 'hunting' && t >= tm.hunt) { tm.status = 'town'; tm.hunt = 0; }
    if (tm.status === 'hurt' && t >= tm.until) { tm.status = 'town'; tm.until = 0; }
    const away = tm.status === 'quest' || tm.status === 'hunting';
    for (const n of membersOf(S, id)) if (!n.inParty) n.away = away; // one of them commissioned by you (sim/commission.js) is with you
  }
  return log;
}
// Every third job they finish, each of them is a level better; enough points and levels, and the guild gives them
// the next plate.
function promoteCheck(S, id) {
  const tm = S.teams[id];
  if (tm.jobs && tm.jobs % 3 === 0 && tm.levelledAt !== tm.jobs) { tm.levelledAt = tm.jobs; for (const n of membersOf(S, id)) n.lvl = Math.min(32, n.lvl + 1); }
  const i = rankIndex(tm.rank), next = RANKS[i + 1];
  if (!next || i >= rankIndex('orichalcum') || tm.pts < next.pts || avgLevel(S, id) < next.lvl - 2) return null;
  tm.rank = next.id;
  for (const n of membersOf(S, id)) n.plate = next.id;
  return { text: `${tm.name} have been made ${next.name.toLowerCase()}-plate adventurers.`, chronicle: true, rumor: true };
}

// Each day: grudges cool and fear fades a little; a team that hates you enough, and is the kind to do it, goes out
// to wait for you on the road (they are away from town meanwhile). Returns the id of a team that set out, or null.
export function daily(S, t, playerLvl, rng) {
  let out = null;
  for (const [id, tm] of rivalTeams(S)) {
    if (!tm.alive) continue;
    tm.grudge = Math.max(0, tm.grudge - 1);
    if (Math.floor(t / DAY) % 2 === 0) tm.fear = Math.max(0, (tm.fear || 0) - 1);
    if (out || !temperOf(tm).ambush || tm.truce || tm.status !== 'town' || tm.grudge < 70 || (tm.fear || 0) >= 40) continue;
    if (t - (tm.ambushed || -1e12) < 7 * DAY || membersOf(S, id).length < 2 || lent(S, id)) continue;
    // they pick fights they think they can win
    if (avgLevel(S, id) + membersOf(S, id).length < playerLvl) continue;
    if (rng() < 0.5) { tm.status = 'hunting'; tm.hunt = t + 2 * DAY; out = id; for (const n of membersOf(S, id)) n.away = true; }
  }
  return out;
}
// A team out hunting you that would spring its ambush now. Only on open ground away from every settlement.
export const hunter = (S) => rivalTeams(S).find(([, tm]) => tm.alive && tm.status === 'hunting')?.[0] || null;

// Whether a team's leader would stop you in the street about it today.
export function wouldConfront(S, id, t) {
  const tm = S.teams[id];
  if (!tm?.alive || tm.truce || tm.status !== 'town' || (tm.fear || 0) >= 50) return false;
  if (t - (tm.confronted || -1e12) < 2 * DAY) return false;
  return tm.grudge >= (tm.temper === 'honourable' ? 60 : 35);
}
// What it costs to make a grudge go away.
export const payOff = (S, id) => { const tm = S.teams[id]; return Math.round(60 * (rankIndex(tm.rank) + 1) ** 2 * (1 + tm.grudge / 50)); };
// The last thing they remember you beating them to, for what they say.
export const lastBeat = (tm) => [...(tm.mem || [])].reverse().find((m) => m.text.startsWith('You beat us to'))?.text.replace('You beat us to ', '').replace(/^"|"$/g, '') || null;
