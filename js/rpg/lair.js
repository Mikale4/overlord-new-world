// Lairs (this game's own). A lair is a place a monster holds by strength, not by deed or charter: the Goblin Camp, the
// Old Iron Mine, the Sunken Crypt, the Wise King's Hollow, the strongholds at the ends of World Savior's chains, and
// the Hillside Cave once Brain Unglaus is beaten in it.
// Nobody builds one. Its master is beaten in it, and whoever beat them may take it: the old master's followers who are
// still standing submit to the new one, and from then on the lair is governed by its lord alone. No city taxes it and
// no watch defends it: the Adventurers' Guild posts requests to clear it, the old master's own kind come to take it
// back, and those who serve in it obey whoever ranks above them, until one of them thinks they can climb by fighting.
//
// Only the peoples the cities hate or shun may hold one (the others found guilds), and nobody holds a lair and leads
// a guild both. A lair can be dug out and walled (ROOMS), never built up with houses; it is paid for in materials and
// the members' labour, not coin; and it has no hired hands: members are the old master's followers, those of the
// story who yield to you, wild monsters you beat who submit, captives, and their kin who come to serve.
//
// Pure rules on the save state S (S.lair). The game layer (game/game.js) makes the members as characters, plays the
// fights, and shows what happens; this file decides what does.
import { MONSTERS } from '../data/monsters.js';
import { RACES } from '../data/races.js';
import { ITEMS } from '../data/items.js';
import * as CH from './character.js';
import { jobNow, canNeed, share } from './needs.js';
import { fmtCoins } from '../core/math.js';

const DAY = 86400;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// gather: what labourers bring in when no digging is ordered (per labourer, before level). raiders: who comes to take
// the lair back for its old master's kind. kin: who comes of their own accord to serve whoever holds it.
export const LAIRS = {
  goblincamp: { name: 'Goblin Camp', boss: 'goblin_chief', beds: 6, size: 4, kin: ['goblin', 'goblin', 'goblin_archer', 'goblin_shaman', 'hobgoblin'], gather: [['wood', 3], ['mushroom', 1]],
    raiders: { name: 'A goblin warband from deeper in the forest, come to take the camp back', units: [['goblin_chief', 1], ['hobgoblin', 2], ['goblin', 3]] } },
  mine: { name: 'Old Iron Mine', boss: 'troll', beds: 6, size: 6, kin: ['goblin', 'hobgoblin', 'ogre'], gather: [['iron_ore', 2], ['stone', 3]],
    raiders: { name: 'A mountain troll and its ogres, come to take the mine back', units: [['troll', 1], ['ogre', 2]] } },
  crypt: { name: 'Sunken Crypt', boss: 'elder_lich', beds: 8, size: 5, undead: true, kin: ['skeleton', 'skeleton', 'zombie', 'skeleton_archer', 'ghoul'], gather: [['bone', 3], ['stone', 2]],
    raiders: { name: 'Another elder lich out of the Katze fog, come for the crypt', units: [['elder_lich', 1], ['skeleton_warrior', 2], ['ghoul', 2]] } },
  wiseking: { name: 'Wise King\'s Hollow', boss: 'hamsuke', beds: 4, size: 3, kin: ['wolf', 'wolf', 'dire_wolf'], gather: [['wood', 3], ['enfine_herb', 1]],
    raiders: { name: 'The War Troll\'s band out of the east of the forest, come for the Wise King\'s ground', units: [['troll', 1], ['ogre', 2]] } },
  // the Death Contract's cave: a company's hideout until you beat Brain Unglaus in it, a monster's den after
  hideout: { name: 'Hillside Cave', boss: 'brain', beds: 8, size: 4, outlaw: true, kin: ['bandit', 'bandit', 'mercenary'], gather: [['stone', 3], ['wood', 2]],
    raiders: { name: 'A free company out of the Kingdom, come for the Death Contract\'s old cave', units: [['merc_captain', 1], ['mercenary', 2], ['bandit', 2]] } },
  savior_west: { name: 'The Drowned Muster', boss: 'hollow_marshal', beds: 6, size: 4, undead: true, late: true, kin: ['fog_knight'], gather: [['bone', 3]],
    raiders: { name: 'Chain wraiths out of the fog, sent to bind the muster again', units: [['chain_wraith', 2], ['fog_knight', 2]] } },
  savior_south: { name: 'The Bone Wallow', boss: 'elder_soul_eater', beds: 6, size: 4, undead: true, late: true, kin: ['soul_eater'], gather: [['bone', 4]],
    raiders: { name: 'Chain wraiths out of the fog, sent to bind the wallow again', units: [['chain_wraith', 2], ['soul_eater', 2]] } },
  savior_east: { name: 'The Tally Stones', boss: 'tallykeeper', beds: 6, size: 4, undead: true, late: true, kin: ['grave_lich'], gather: [['bone', 2], ['stone', 2]],
    raiders: { name: 'Chain wraiths out of the fog, sent to bind the stones again', units: [['chain_wraith', 2], ['grave_lich', 1]] } },
};
export const lairOfBoss = (mid) => Object.keys(LAIRS).find((id) => LAIRS[id].boss === mid) || null;
// "The troll", "The Wise King of the Forest", "The Hollow Marshal": a lair's master, to begin a sentence with.
export function masterName(lid) {
  const m = MONSTERS[LAIRS[lid]?.boss];
  if (!m) return 'Its master';
  return /^The /.test(m.name) ? m.name : 'The ' + (m.unique ? m.name : m.name.toLowerCase());
}

// Where you stand in a lair: you are its lord; under you one second, a few lieutenants who each keep members in
// line, the members, and the thralls (captives who work and do not fight).
export const RANKS = { second: { name: 'Second', n: 3, max: 1 }, lieutenant: { name: 'Lieutenant', n: 2, max: 3 }, member: { name: 'Member', n: 1 }, thrall: { name: 'Thrall', n: 0 } };
export const ORDER = ['second', 'lieutenant', 'member', 'thrall'];
export const rankN = (r) => (r === 'lord' ? 4 : RANKS[r]?.n ?? -1);
// how many members each who commands keeps in line (you, wherever you are, keep two)
export const COMMAND = { lord: 2, second: 4, lieutenant: 4 };

// The rooms a lair can be dug out with (never new buildings). Each costs materials (from the hoard, and your pack if
// you are there to give the order) and days of labour from the members set to dig, or from hands you hire (work: what
// kind of work it is, for what they ask); size caps the levels a lair takes.
export const ROOMS = {
  dens: { name: 'Sleeping dens', max: 3, mat: [['stone', 12], ['wood', 8]], labour: 6, work: 'dig', desc: 'Room for four more members.' },
  larder: { name: 'Larder', max: 1, mat: [['wood', 10], ['stone', 6]], labour: 4, work: 'dig', desc: 'Hunters bring in half as much again, and members resting at the lair heal fully each day.' },
  armoury: { name: 'Armoury', max: 1, mat: [['iron_ore', 10], ['wood', 6]], labour: 5, work: 'iron', desc: 'The garrison meets raiders armed and ready: +20% defence in a raid.' },
  hoard: { name: 'Hoard chamber', max: 1, mat: [['stone', 16]], labour: 5, work: 'rock', desc: 'The hoard holds three times as much of everything.' },
  traps: { name: 'Traps and pits', max: 2, mat: [['wood', 8], ['iron_ore', 4]], labour: 4, work: 'iron', desc: 'Raiders lose a tenth of their health to the traps (each level) before they reach the garrison.' },
  walls: { name: 'Walls and barricades', max: 2, mat: [['stone', 20], ['wood', 10]], labour: 8, work: 'rock', desc: 'Raids come a third less often (each level).' },
  cells: { name: 'Holding cells', max: 1, mat: [['iron_ore', 8], ['stone', 10]], labour: 5, work: 'iron', desc: 'Adventurers beaten at the lair are dragged off alive and kept as thralls.' },
  tunnel: { name: 'Back tunnel', max: 1, mat: [['stone', 10]], labour: 10, work: 'rock', desc: 'When raiders win, the members at the lair get out by it instead of dying.' },
};
export const ROOM_ORDER = Object.keys(ROOMS);

// The jobs a member can have (the names are the made-NPC jobs, rpg/creation.js NPC_TYPES): fighter goes with you;
// the rest are at the lair.
export const JOBS = {
  fighter: 'Goes with you and fights at your side',
  guard: 'Watches the lair: raiders do not catch the garrison unready, and thralls do not slip away',
  hunter: 'Hunts the country round the lair: meat and hides into the hoard (seen out there, the lair gets talked about)',
  laborer: 'Digs whatever room you ordered; with nothing ordered, gathers what the lair has round it',
};
// Necessary is not one of the kinds of work (so it is never in a member's types): anyone with two or more can take it.
export const NEED_JOB = 'Necessary: whatever the lair needs most that day (guards when raiders come, hunts when food runs short, digs what you ordered, gathers what the rooms want)';

// Challenges to your rule: rare, from those who rank just under you; each time you beat one they go off and train,
// and come back stronger; after a few tries most of them give up and accept their place.
export const CHALLENGE = { first: 8, gap: 12, retry: 10, chance: 0.12, grow: 3 };
// Raids: the first comes a week after you take the lair; then every 12 to 20 days (walls stretch it).
export const RAID = { first: 7, gap: [12, 20], warn: 2, notoriety: 15 };
export const ARRIVE = { chance: 0.12, larder: 0.06 };
export const HOARD_MAX = 60;
const FOOD = ['raw_meat', 'roast_meat', 'bread', 'rations', 'mushroom', 'wheat'];

// How each kind takes to serving: ambition is how much they want to climb (and challenge); none for the mindless dead,
// beasts and the story's loyal; and the mindless and beasts never hold a command.
const AMBITION = { goblin: 0.25, goblin_archer: 0.2, goblin_shaman: 0.35, hobgoblin: 0.45, goblin_chief: 0.7, ogre: 0.4, troll: 0.75, ghoul: 0.15, elder_lich: 0.7,
  grave_lich: 0.6, hollow_marshal: 0.6, tallykeeper: 0.55, elder_soul_eater: 0.5, chain_wraith: 0.4, bandit: 0.3, mercenary: 0.35, merc_captain: 0.6 };
const MINDLESS = new Set(['skeleton', 'skeleton_archer', 'skeleton_warrior', 'zombie', 'fog_knight', 'soul_eater']);
export const STORY_AMBITION = { hamsuke: 0, brain: 0.5, clementine: 0.6, zenberu: 0.55, gondo: 0, arche: 0, hekkeran: 0.2, imina: 0.2, roberdyck: 0 };
const BIG = new Set(['ogre', 'troll', 'hamsuke', 'fog_knight', 'hollow_marshal', 'elder_soul_eater', 'soul_eater']);
const beastKind = (mid) => !!MONSTERS[mid]?.tags.includes('beast');
export const mindless = (mid) => MINDLESS.has(mid) || (beastKind(mid) && !MONSTERS[mid]?.unique);
export const eats = (S, id) => { const c = S.companions[id], R = RACES[c?.race]; return !!c && !R?.undead && !(c.monster && MONSTERS[c.monster]?.tags.includes('undead')); };

// The character a follower of a monster kind becomes: its people, and the class nearest to how it fights.
export function charFor(mid) {
  const m = MONSTERS[mid] || {}, tags = m.tags || [];
  const race = /goblin/.test(mid) ? 'goblin' : mid === 'ogre' ? 'ogre' : mid === 'troll' ? 'troll' : ['zombie', 'ghoul'].includes(mid) ? 'zombie'
    : ['fog_knight', 'hollow_marshal'].includes(mid) ? 'death_knight' : tags.includes('undead') && !tags.includes('beast') ? 'skeleton' : tags.includes('human') ? 'human' : 'human';
  const cls = /archer/.test(mid) ? 'ranger' : /shaman/.test(mid) ? 'cleric' : /lich|wraith|tallykeeper/.test(mid) ? 'mage' : 'warrior';
  return { race, cls, beast: tags.includes('beast'), lvl: m.lvl || 1 };
}
const NAMES = {
  goblin: ['Grub', 'Snikk', 'Rikka', 'Nagz', 'Bort', 'Ziggit', 'Kreeb', 'Muk', 'Taz', 'Vrik', 'Skrag', 'Pell', 'Gnasha', 'Dribb'],
  ogre: ['Gromm', 'Hulda', 'Brakka', 'Durg', 'Mog', 'Ungo', 'Barra'], troll: ['Gu-Rakh', 'Vorg', 'Hessk', 'Throg', 'Ulka'],
  wolf: ['Greyfang', 'Ash', 'Scar', 'Howl', 'Moss', 'Thorn', 'Sleet'], lich: ['Vel Anoth', 'Morcant', 'Ishvar', 'Quill', 'Sabeth'],
  person: ['Garret', 'Holt', 'Wenn', 'Dallis', 'Rook', 'Marten', 'Sev', 'Corin', 'Edda', 'Brannoc', 'Ilse', 'Teague', 'Hask', 'Orla'],
};
// A name for a new member: their own, if they have the wits for one; the mindless dead are counted.
export function nameFor(mid, taken = [], rng = Math.random) {
  const m = MONSTERS[mid], pool = /goblin/.test(mid) ? NAMES.goblin : mid === 'ogre' ? NAMES.ogre : mid === 'troll' ? NAMES.troll : /wolf/.test(mid) ? NAMES.wolf : /lich/.test(mid) ? NAMES.lich
    : m?.tags.includes('human') ? NAMES.person : null;
  const used = new Set(taken);
  if (pool) {
    const free = pool.filter((n) => !used.has(n));
    if (free.length) return free[Math.floor(rng() * free.length)];
  }
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  for (const r of ROMAN) { const n = `${m?.name || mid} ${r}`; if (!used.has(n)) return n; }
  return `${m?.name || mid} ${taken.length + 1}`;
}

// ------------------------------------------------------------------ who may hold one
export const holds = (S) => !!(S.lair && !S.lair.lost);
export const lairDef = (S) => (S.lair ? LAIRS[S.lair.id] : null);
export function canHold(S) {
  const R = RACES[S.player.race];
  if (!R || (R.acceptance !== 'hostile' && R.acceptance !== 'shunned')) return { ok: false, why: `${R?.name || 'Your people'} found guilds; lairs are held by the peoples the cities hate or shun.` };
  if (S.guild) return { ok: false, why: 'You lead a guild. Nobody holds a lair and leads a guild both.' };
  return { ok: true, why: '' };
}
// May this lair be taken now (its boss just beaten in it)? { ok, why, swap, lost }. One lair at a time: if you hold
// another (swap), taking this one gives that one up, and your people and your hoard come with you (what you dug there
// stays dug there, for whoever comes next); if another is held against you (lost), taking this one lets it go for good.
export function canClaim(S, lid) {
  if (!LAIRS[lid]) return { ok: false, why: 'Not a lair.' };
  const h = canHold(S);
  if (!h.ok) return h;
  if (S.lair && !S.lair.lost && S.lair.id === lid) return { ok: false, why: 'It is yours already.' };
  if (S.lair && S.lair.id !== lid) return { ok: true, why: '', swap: S.lair.id, lost: !!S.lair.lost };
  return { ok: true, why: '' };
}

// ------------------------------------------------------------------ taking it
export function claim(S, lid, t) {
  const lost = S.lair?.lost && S.lair.id === lid ? S.lair : null; // won back from whoever took it: what was dug stays dug
  // moving from the lair you hold to this one: your people, their ranks and the hoard come with you; the rooms do not,
  // and word of the new place takes a while to get round (half the notoriety)
  const from = S.lair && !S.lair.lost && S.lair.id !== lid ? S.lair : null, keep = lost || from;
  S.lair = {
    id: lid, since: t, ranks: keep?.ranks || {}, m: keep?.m || {}, rooms: lost?.rooms || {}, dig: lost?.dig || null, hoard: keep?.hoard || [],
    notoriety: lost?.notoriety || Math.round((from?.notoriety || 0) / 2), raid: null, nextRaid: t + RAID.first * DAY, challenge: null, calm: t + CHALLENGE.first * DAY,
    lost: null, hungry: 0, log: [...(keep?.log || [])], took: (keep?.took || 0) + 1, npcBudgetUsed: keep?.npcBudgetUsed || 0,
    ...(from ? { left: [...(from.left || []), from.id] } : {}),
  };
  note(S, t, lost ? `You won ${LAIRS[lid].name} back.` : from ? `You gave up ${LAIRS[from.id].name} and took ${LAIRS[lid].name} for your lair; your people came with you.` : `You took ${LAIRS[lid].name} for your lair.`);
  return S.lair;
}
// A new member: o.kind 'follower' (a follower of the old master, a submitted monster, or kin who came to serve),
// 'story' (someone of the story), 'thrall' (a captive), or 'made' (one you raised yourself: o.traits, their
// personality, decide how much they want to climb). o.mid is the monster kind they are (for ambition).
export function addMember(S, id, o, rng = Math.random) {
  const L = S.lair;
  const amb = o.kind === 'thrall' ? 0.1 : o.kind === 'story' ? STORY_AMBITION[o.story] ?? 0.3 : o.kind === 'made' ? madeAmbition(o.traits) : mindless(o.mid) ? 0 : AMBITION[o.mid] ?? 0.3;
  // grit: how many times they will try you before they give up; the proudest few never do
  const grit = amb >= 0.6 && rng() < 0.2 ? 99 : 2 + Math.floor(rng() * 3);
  L.m[id] = { kind: o.kind, mid: o.mid || null, story: o.story || null, amb, grit, tries: 0, accepted: amb === 0, next: 0, joined: S.t };
  L.ranks[id] = o.rank || (o.kind === 'thrall' ? 'thrall' : 'member');
  return L.m[id];
}
export const members = (S) => (S.lair ? Object.keys(S.lair.ranks).filter((id) => S.companions[id] && S.npcs[id]?.alive !== false) : []);

// ------------------------------------------------------------------ raising your own (rpg/creation.js METHODS.lair)
// Who you can raise in a lair: your own people, and the peoples already in it. Anything of the beasts (Hamsuke, the
// wolves) stands for the beastmen. Captives count: they are in the lair too.
export function lairRaces(S) {
  const have = new Set([S.player.race]);
  for (const id of members(S)) {
    const c = S.companions[id];
    have.add(c.beast || MONSTERS[c.monster]?.tags.includes('beast') ? 'beastman' : c.race);
  }
  return Object.keys(RACES).filter((r) => have.has(r));
}
// One you raised yourself wants as much as their nature makes them: none if they love you or are loyal to a fault,
// a good deal if they are hot-headed, cruel, greedy or jealous, a little otherwise.
export function madeAmbition(traits = []) {
  if (traits.includes('devoted') || traits.includes('loyal')) return 0;
  return ['hotheaded', 'cruel', 'greedy', 'jealous'].some((t) => traits.includes(t)) ? 0.45 : 0.15;
}
// the lair's level budget for those you raise: twice your level, as a guild's
export const lairBudget = (S) => ({ total: CH.totalLevel(S.player) * 2, used: S.lair?.npcBudgetUsed || 0 });
export const rankOf = (S, id) => S.lair?.ranks[id] || null;
export const ofRank = (S, r) => members(S).filter((id) => S.lair.ranks[id] === r);
export const lvlOf = (S, id) => CH.totalLevel(S.companions[id]);
const canCommand = (S, id) => { const m = S.lair.m[id]; return m && m.kind !== 'thrall' && !(m.mid && mindless(m.mid)); };
export const beds = (S) => (S.lair ? LAIRS[S.lair.id].beds + 4 * (S.lair.rooms.dens || 0) : 0);
export const bedsUsed = (S) => members(S).filter((id) => S.lair.ranks[id] !== 'thrall').length;
export const cellsFree = (S) => (S.lair?.rooms.cells ? Math.max(0, 4 - ofRank(S, 'thrall').length) : 0);
// On taking a lair: the strongest of those who can command becomes your second, the next strongest your lieutenants.
export function rankByStrength(S, keep = []) {
  const L = S.lair, ids = members(S).filter((id) => L.ranks[id] !== 'thrall' && !keep.includes(id)).sort((a, b) => lvlOf(S, b) - lvlOf(S, a));
  let second = ofRank(S, 'second').filter((id) => keep.includes(id)).length, lts = 0;
  for (const id of ids) {
    if (!canCommand(S, id)) { L.ranks[id] = 'member'; continue; }
    if (!second) { L.ranks[id] = 'second'; second = 1; } else if (lts < RANKS.lieutenant.max) { L.ranks[id] = 'lieutenant'; lts++; } else L.ranks[id] = 'member';
  }
}
// Members kept in line: each who commands keeps some, you keep two; the rest are unruly and work at half.
export function command(S) {
  const ids = members(S).filter((id) => !['second', 'lieutenant'].includes(S.lair.ranks[id]));
  const cap = COMMAND.lord + ofRank(S, 'second').length * COMMAND.second + ofRank(S, 'lieutenant').length * COMMAND.lieutenant;
  return { cap, n: ids.length, unruly: Math.max(0, ids.length - cap) };
}

// ------------------------------------------------------------------ your orders
// Promote or demote one step. Someone stronger and ambitious passed over for a weaker one resents it; someone put
// down resents it more.
export function promote(S, id) {
  const L = S.lair, r = L.ranks[id];
  if (!r) return 'Not of your lair.';
  const up = { thrall: 'member', member: 'lieutenant', lieutenant: 'second' }[r];
  if (!up) return 'Nobody ranks higher, under you.';
  if (r === 'thrall') return 'A thrall is a captive. They work; they do not rise.';
  if (!canCommand(S, id)) return 'They have no will to command anyone.';
  if (up === 'second' && ofRank(S, 'second').length) return `You already have a second (${S.companions[ofRank(S, 'second')[0]].name}). Put them down first.`;
  if (up === 'lieutenant' && ofRank(S, 'lieutenant').length >= RANKS.lieutenant.max) return `You have ${RANKS.lieutenant.max} lieutenants already.`;
  L.ranks[id] = up;
  const lv = lvlOf(S, id);
  for (const o of members(S)) if (o !== id && rankN(L.ranks[o]) < rankN(up) && lvlOf(S, o) > lv && L.m[o].amb > 0 && !L.m[o].accepted) L.m[o].amb = Math.min(1, L.m[o].amb + 0.15);
  note(S, S.t, `${S.companions[id].name} made ${RANKS[up].name.toLowerCase()}.`);
  return null;
}
export function demote(S, id) {
  const L = S.lair, r = L.ranks[id];
  if (!r) return 'Not of your lair.';
  const down = { second: 'lieutenant', lieutenant: 'member', member: 'thrall' }[r];
  if (!down) return 'They cannot be put any lower.';
  if (down === 'lieutenant' && ofRank(S, 'lieutenant').length >= RANKS.lieutenant.max) L.ranks[id] = 'member'; else L.ranks[id] = down;
  if (down === 'thrall') { L.m[id].kind = 'thrall'; L.m[id].accepted = true; }
  else if (L.m[id].amb > 0) { L.m[id].amb = Math.min(1, L.m[id].amb + 0.25); L.m[id].accepted = false; L.m[id].grit = Math.max(L.m[id].grit, L.m[id].tries + 1); }
  note(S, S.t, `${S.companions[id].name} put down to ${RANKS[L.ranks[id]].name.toLowerCase()}.`);
  return null;
}
// Gone from the lair (driven out, dead, or taken from you by the game): out of the ranks.
export function drop(S, id) { if (!S.lair) return; delete S.lair.ranks[id]; delete S.lair.m[id]; if (S.lair.challenge?.id === id) S.lair.challenge = null; }

// ------------------------------------------------------------------ digging out rooms
// Can you order this room dug now? The materials come from the hoard and then your pack: at the lair you hand them
// over; away, the order passes down the chain through your second (atLair false), and what it needs of your pack is
// sent along with it.
export function digCheck(S, room, atLair) {
  const L = S.lair, R = ROOMS[room], D = lairDef(S), out = [];
  if (!holds(S)) return ['You hold no lair.'];
  if (!R) return ['No such room.'];
  if ((L.rooms[room] || 0) >= R.max) out.push(`${R.name}: as much as the lair can take.`);
  const used = Object.values(L.rooms).reduce((a, b) => a + b, 0) + (L.dig ? 1 : 0);
  if (used >= D.size) out.push(`${D.name} has no more room to dig (${D.size} in all).`);
  if (L.dig) out.push(`The ${ROOMS[L.dig.room].name.toLowerCase()} is still being dug.`);
  if (!atLair && !ofRank(S, 'second').length) out.push('Nobody is there to pass the order on: be at the lair, or name a second.');
  for (const [it, n] of R.mat) { const h = hoardN(S, it), p = invN(S, it); if (h + p < n) out.push(`Need ${n} ${ITEMS[it].name.toLowerCase()} (${h} in the hoard, ${p} in your pack).`); }
  return out;
}
export function orderDig(S, room, atLair) {
  const why = digCheck(S, room, atLair);
  if (why.length) return why[0];
  for (const [it, n] of ROOMS[room].mat) { const h = Math.min(hoardN(S, it), n); hoardTake(S, it, h); if (n - h > 0) CH.invRemove(S.inv, it, n - h); } // the hoard first, then your pack
  S.lair.dig = { room, left: ROOMS[room].labour, need: ROOMS[room].labour, since: S.t };
  note(S, S.t, `You ordered the ${ROOMS[room].name.toLowerCase()} dug${atLair ? '' : ', and sent what it needed from your pack'}.`);
  return null;
}

// Hired hands (the Lair tab's Hire hands): labourers from outside who come for a while to speed a dig. Each asks a fee
// to come out, then a wage for every day's labour they do (a part of a day for a part), paid from your purse at the
// end of each day; what your own diggers do first costs nothing. They go home when the room is dug, when you send them
// home, when you cannot pay them, or when the lair is no longer yours. The wage is the work's (timbering, cutting rock,
// or iron work, a smith's) times the danger money working there is worth: a bandits' cave, monsters, or the dead.
export const WORK = { dig: { name: 'digging and timbering', wage: 30 }, rock: { name: 'cutting rock', wage: 40 }, iron: { name: 'iron work', wage: 60 } };
export const HANDS = { max: 8, crews: [2, 4, 8] };
export const handsDanger = (D) => (D?.undead ? { x: 3, why: 'danger money for working among the dead' }
  : D?.outlaw ? { x: 1.5, why: 'a little more for keeping quiet about a bandits\' cave' } : { x: 2, why: 'danger money for working among monsters' });
export const handWage = (S, room) => Math.round(WORK[ROOMS[room].work].wage * handsDanger(lairDef(S)).x);
export const handFee = (S, room) => Math.round(handWage(S, room) / 2);
// Can n more hands be hired for this room now? For the room being dug, they join that dig; with nothing being dug, the
// room is ordered dug and they are hired for it in one go (so it needs what ordering it needs).
export function hireCheck(S, room, atLair, n = 1) {
  const L = S.lair, R = ROOMS[room], out = [];
  if (!holds(S)) return ['You hold no lair.'];
  if (!R) return ['No such room.'];
  if (L.dig && L.dig.room !== room) return [`The ${ROOMS[L.dig.room].name.toLowerCase()} is being dug: hands can only be hired for that.`];
  if (!L.dig) out.push(...digCheck(S, room, atLair));
  else if (!atLair && !ofRank(S, 'second').length) out.push('Nobody is there to take them on: be at the lair, or name a second.');
  const have = L.dig?.hands?.n || 0;
  if (have + n > HANDS.max) out.push(have >= HANDS.max ? `${HANDS.max} hired hands are as many as can work there at once.` : `Only ${HANDS.max - have} more can work there at once.`);
  const fee = handFee(S, room) * n;
  if ((S.coin || 0) < fee) out.push(`${n} hand${n > 1 ? 's ask' : ' asks'} ${fmtCoins(fee)} to come out; you have ${fmtCoins(S.coin || 0)}.`);
  return out;
}
// The crews worth offering: more than the labour left would only stand about (they cost their fee all the same).
export function hireCrews(S, room) {
  const L = S.lair, left = L?.dig?.room === room ? L.dig.left : ROOMS[room]?.labour || 0, space = HANDS.max - (L?.dig?.hands?.n || 0);
  return [...new Set(HANDS.crews.map((n) => Math.min(n, space, Math.max(1, Math.ceil(left)))))].filter((n) => n > 0);
}
export function hireHands(S, room, n, atLair) {
  const why = hireCheck(S, room, atLair, n);
  if (why.length) return why[0];
  const L = S.lair;
  if (!L.dig) { const err = orderDig(S, room, atLair); if (err) return err; }
  const wage = handWage(S, room), fee = handFee(S, room) * n;
  S.coin -= fee;
  const H = (L.dig.hands ||= { n: 0, wage, paid: 0, done: 0 });
  H.n += n; H.wage = wage; H.paid += fee;
  note(S, S.t, `You hired ${n} hand${n > 1 ? 's' : ''} to dig the ${ROOMS[room].name.toLowerCase()} (${fmtCoins(fee)} to come out, then ${fmtCoins(wage)} for each day's labour).`);
  return null;
}
export function sendHandsHome(S) {
  const H = S.lair?.dig?.hands;
  if (!H) return 'No hired hands are at work.';
  note(S, S.t, `You sent the ${H.n} hired hand${H.n > 1 ? 's' : ''} home (${fmtCoins(H.paid)} paid them in all).`);
  S.lair.dig.hands = null;
  return null;
}
// Days of labour the members set to dig put in each day on a dig, as things stand (not counting hired hands): for the
// Lair tab's guess at how long one takes.
export function digPace(S, here) {
  const L = S.lair;
  if (!L) return 0;
  const lazy = lazyOnes(S, members(S));
  return members(S).filter((id) => here(id) && jobNow(S.made?.[id]) === 'laborer').reduce((a, id) => a + labourOf(L, id, lazy), 0);
}
// who works at half: the last to join beyond what those in command can keep in line
function lazyOnes(S, ids) {
  const L = S.lair, { cap } = command(S);
  const plain = ids.filter((id) => !['second', 'lieutenant'].includes(L.ranks[id])).sort((a, b) => (L.m[a].joined || 0) - (L.m[b].joined || 0));
  return new Set(plain.slice(Math.max(0, cap)));
}
const labourOf = (L, id, lazy) => (L.ranks[id] === 'thrall' ? 1.5 : 1) * (L.m[id].mid && BIG.has(L.m[id].mid) ? 2 : 1) * (lazy.has(id) ? 0.5 : 1);

// ------------------------------------------------------------------ the hoard
export const hoardN = (S, id) => S.lair?.hoard.find((x) => x.id === id)?.n || 0;
const invN = (S, id) => S.inv.find((x) => x.id === id)?.n || 0;
export const hoardCap = (S) => HOARD_MAX * (S.lair?.rooms.hoard ? 3 : 1);
export function hoardAdd(S, id, n) {
  if (!ITEMS[id] || n <= 0 || !S.lair) return 0;
  const H = S.lair.hoard, cur = H.find((x) => x.id === id), take = Math.max(0, Math.min(n, hoardCap(S) - (cur?.n || 0)));
  if (!take) return 0;
  if (cur) cur.n += take; else H.push({ id, n: take });
  return take;
}
export function hoardTake(S, id, n) {
  const H = S.lair.hoard, cur = H.find((x) => x.id === id);
  if (!cur || n <= 0) return 0;
  const k = Math.min(n, cur.n);
  cur.n -= k;
  if (cur.n <= 0) H.splice(H.indexOf(cur), 1);
  return k;
}

// ------------------------------------------------------------------ the day at the lair
// ctx: { rng, t, lord: your level, here: (id) => at the lair (not with you, not away) }
// Returns what happened: { log: [text], arrive: [mid], built, challenge: id, raid, desert: [id], escaped: [id], rivalry }
export function daily(S, ctx) {
  const L = S.lair, out = { log: [], arrive: [], desert: [], escaped: [], built: null, challenge: null, raid: null, rivalry: null };
  if (!L || L.lost) return out;
  const rng = ctx.rng || Math.random, t = ctx.t ?? S.t, D = LAIRS[L.id];
  const ids = members(S), here = ids.filter((id) => ctx.here(id));
  const job = (id) => jobNow(S.made?.[id]);
  // those set to Necessary choose their work for the day first
  out.log.push(...assignNeeds(S, ctx));
  const lazy = lazyOnes(S, ids);
  const got = {};
  const put = (it, n) => { const k = hoardAdd(S, it, n); if (k) got[it] = (got[it] || 0) + k; };
  let labour = 0;
  for (const id of here) {
    const c = S.companions[id], lv = CH.totalLevel(c), f = (lazy.has(id) ? 0.5 : 1) * (1 + lv * 0.04), w = job(id);
    if (w === 'hunter') { put('raw_meat', Math.max(1, Math.round(2 * f * (L.rooms.larder ? 1.5 : 1)))); if (rng() < 0.35) put(rng() < 0.5 ? 'wolf_pelt' : 'boar_hide', 1); L.notoriety += 1; }
    else if (w === 'laborer') {
      if (L.dig) labour += labourOf(L, id, lazy);
      else for (const [it, n] of D.gather) put(it, Math.max(1, Math.round(n * f)));
    }
  }
  // the hired hands do what the members leave, as far as you can pay them (hireHands)
  const H = L.dig?.hands;
  if (H?.n > 0) {
    const want = Math.max(0, Math.min(H.n, L.dig.left - labour)), cost = Math.round(want * H.wage), pay = Math.min(cost, Math.max(0, S.coin || 0));
    const done = cost ? want * pay / cost : 0, days = Math.round(done * 10) / 10;
    S.coin -= pay; H.paid += pay; H.done += done; labour += done;
    if (days > 0) out.log.push(`${H.n} hired hand${H.n > 1 ? 's' : ''} put in ${days} day${days === 1 ? '' : 's'}' labour on the ${ROOMS[L.dig.room].name.toLowerCase()}, for ${fmtCoins(pay)}.`);
    if (pay < cost) { out.log.push('You could not pay the hired hands in full, and they went home.'); note(S, t, 'The hired hands went home unpaid.'); L.dig.hands = null; out.unpaid = true; }
  }
  if (L.dig && labour > 0) {
    L.dig.left = Math.max(0, L.dig.left - labour);
    if (L.dig.left <= 0) { const r = L.dig.room; if (L.dig.hands) out.log.push(`The hired hands were paid off (${fmtCoins(L.dig.hands.paid)} in all) and went home.`); L.rooms[r] = (L.rooms[r] || 0) + 1; out.built = r; L.dig = null; out.log.push(`The ${ROOMS[r].name.toLowerCase()} ${ROOMS[r].name.endsWith('s') ? 'are' : 'is'} dug out.`); note(S, t, `The ${ROOMS[r].name.toLowerCase()} finished.`); }
  }
  const goods = Object.entries(got).map(([it, n]) => `${n} ${ITEMS[it].name.toLowerCase()}`);
  if (goods.length) out.log.push(`Into the hoard: ${goods.join(', ')}.`);
  // they eat: one share of food for every two mouths among the living at the lair
  const mouths = here.filter((id) => eats(S, id)).length, need = Math.ceil(mouths / 2);
  let fed = 0, eaten = 0;
  for (const it of FOOD) { if (fed >= need) break; const k = hoardTake(S, it, need - fed); fed += k; eaten += k * (ITEMS[it]?.value || 1); }
  // the lair's books: the worth of what went into the hoard against what was eaten, a line a day (game/completion.js)
  const gain = Object.entries(got).reduce((a, [it, n]) => a + n * (ITEMS[it]?.value || 1), 0);
  (L.books ||= []).push({ day: Math.floor(t / 86400), gain, cost: eaten });
  if (L.books.length > 14) L.books.splice(0, L.books.length - 14);
  if (fed < need) {
    L.hungry = (L.hungry || 0) + 1;
    for (const id of ofRank(S, 'lieutenant').concat(ofRank(S, 'second'))) if (L.m[id].amb > 0 && !L.m[id].accepted) L.m[id].amb = Math.min(1, L.m[id].amb + 0.03);
    out.log.push(`There was not enough food in the hoard (${fed} of ${need}). The lair goes hungry.`);
    if (L.hungry >= 3) {
      const weak = here.filter((id) => eats(S, id) && L.m[id].kind !== 'story' && L.ranks[id] !== 'second').sort((a, b) => lvlOf(S, a) - lvlOf(S, b))[0];
      if (weak) { out.desert.push(weak); L.hungry = 1; }
    }
  } else L.hungry = 0;
  // thralls slip away now and then, unless someone is set to guard them
  const guards = here.filter((id) => job(id) === 'guard').length;
  for (const id of ofRank(S, 'thrall')) if (ctx.here(id) && rng() < (guards ? 0.005 : 0.04)) out.escaped.push(id);
  // kin come to serve whoever holds the place, while there are beds
  if (bedsUsed(S) < beds(S) && rng() < ARRIVE.chance + (L.rooms.larder ? ARRIVE.larder : 0)) out.arrive.push(D.kin[Math.floor(rng() * D.kin.length)]);
  // the members' own pecking order: now and then one climbs past whoever is just over them (not past you)
  out.rivalry = rivalry(S, rng, t);
  if (out.rivalry) out.log.push(out.rivalry.text);
  // a challenge to you: rare; only from your second and lieutenants who have not accepted their place
  if (!L.challenge && t >= (L.calm || 0)) {
    for (const id of [...ofRank(S, 'second'), ...ofRank(S, 'lieutenant')]) {
      const m = L.m[id];
      if (!m || m.accepted || m.amb <= 0 || t < (m.next || 0) || S.npcs[id]?.away) continue;
      const conf = clamp(1 + (lvlOf(S, id) - ctx.lord) * 0.08, 0.15, 1.5);
      if (rng() < CHALLENGE.chance * m.amb * conf) { L.challenge = { id, since: t, n: m.tries }; out.challenge = id; break; }
    }
  }
  // notoriety: a lair full of monsters gets talked about
  L.notoriety += Math.floor(ids.length / 4);
  // raids
  if (!L.raid && t >= L.nextRaid) {
    const adv = L.notoriety >= RAID.notoriety && (rng() < 0.6 || !D.raiders) && !D.late;
    L.raid = adv ? { kind: 'adventurers', at: t + RAID.warn * DAY, posted: t, seed: Math.floor(rng() * 1e9), rank: advRank(ctx.lord, L.failed || 0) }
      : { kind: 'kin', at: t + Math.round(rng() * 0.5 * DAY), seed: Math.floor(rng() * 1e9) };
    out.raid = L.raid;
    // raiders on the way: those set to Necessary stand to arms now, not tomorrow
    out.log.push(...assignNeeds(S, ctx));
  }
  return out;
}

// ------------------------------------------------------------------ Necessary (rpg/needs.js)
// What a member brings in a day at a job (the same sums as daily, without who is unruly): meat for a hunter.
const meatOf = (S, id) => Math.max(1, Math.round(2 * (1 + lvlOf(S, id) * 0.04) * (S.lair.rooms.larder ? 1.5 : 1)));
// What the lair needs, most pressing first, for those at the lair set to Necessary: everyone to arms when raiders are
// coming; hunters when the food will not last two days (enough to fill the hoard again), then enough to feed
// everyone while it will not last five; a guard on the cells while thralls are kept and nobody watches them; diggers
// for the room you ordered; gatherers for what the rooms not yet dug still want (that the country round gives); a
// hunter laying in food while it will not last a week; and with nothing pressing, a watch on the lair (hunting gets
// it talked about). Those already set to a job count towards what it wants. Sets each one's now and why, and
// returns lines for the ones whose work changed.
export function assignNeeds(S, ctx = {}) {
  const L = S.lair, out = [];
  if (!L || L.lost) return out;
  const here = ctx.here || (() => true), ids = members(S).filter((id) => here(id) && !S.party.includes(id));
  const flex = ids.filter((id) => S.made?.[id]?.job === 'need');
  if (!flex.length) return out;
  const D = LAIRS[L.id], fixed = ids.filter((id) => S.made?.[id]?.job !== 'need'), on = (j) => fixed.filter((id) => S.made?.[id]?.job === j);
  const can = (id, j) => (S.made[id].types || []).includes(j);
  const strong = (xs) => xs.sort((a, b) => lvlOf(S, b) - lvlOf(S, a));
  const mouths = ids.filter((id) => eats(S, id)).length, need = Math.ceil(mouths / 2);
  const food = FOOD.reduce((a, it) => a + hoardN(S, it), 0), days = need ? food / need : Infinity;
  const meat = on('hunter').reduce((a, id) => a + meatOf(S, id), 0), each = (id) => meatOf(S, id);
  const needs = [];
  if (L.raid) needs.push({ job: 'guard', want: Infinity, why: L.raid.kind === 'adventurers' ? 'adventurers are coming to clear the lair' : 'raiders are coming for the lair', pick: strong });
  if (need && days < 2) needs.push({ job: 'hunter', want: need * 1.5 - meat, each, why: `the hoard is nearly out of food (${food} left, ${need} eaten a day)` });
  else if (need && days < 5) needs.push({ job: 'hunter', want: need - meat, each, why: `the food will not last the week (${food} left, ${need} eaten a day)` });
  if (ofRank(S, 'thrall').some((id) => here(id)) && !on('guard').length) needs.push({ job: 'guard', want: 1, why: 'thralls in the cells want watching', pick: strong });
  if (L.dig) needs.push({ job: 'laborer', want: Infinity, why: `the ${ROOMS[L.dig.room].name.toLowerCase()} is being dug out (${Math.ceil(L.dig.left)} days' labour left)` });
  else {
    // what the rooms still to dig want, that labourers can gather here
    // (only while there is room left in it to dig: its size caps the rooms it takes)
    const gives = new Set(D.gather.map(([it]) => it)), short = {}, full = Object.values(L.rooms).reduce((a, b) => a + b, 0) >= D.size;
    if (!full) for (const r of ROOM_ORDER) if ((L.rooms[r] || 0) < ROOMS[r].max) for (const [it, n] of ROOMS[r].mat) if (gives.has(it) && hoardN(S, it) < n && hoardN(S, it) < hoardCap(S)) short[it] = Math.max(short[it] || 0, n - hoardN(S, it));
    const list = Object.entries(short).sort((a, b) => b[1] - a[1]);
    if (list.length) needs.push({ job: 'laborer', want: Math.max(1, Math.min(3, list.length + 1)) - on('laborer').length, why: `the rooms still to dig want ${list.slice(0, 2).map(([it, n]) => `${n} more ${ITEMS[it].name.toLowerCase()}`).join(' and ')}` });
  }
  if (need && days >= 5 && days < 7) needs.push({ job: 'hunter', want: 1 - on('hunter').length, why: 'laying in food' });
  const got = share(needs, strong(flex), can, (id) => (can(id, 'guard') ? { now: 'guard', why: 'nothing pressing: keeping watch' } : { now: (S.made[id].types || []).find((t) => t !== 'fighter') || null, why: 'nothing pressing' }));
  const verb = { guard: 'standing guard', hunter: 'hunting', laborer: L.dig ? 'digging' : 'gathering' };
  for (const [id, g] of Object.entries(got)) {
    const m = S.made[id];
    if (m.now !== g.now) out.push(`${S.companions[id].name} turned to ${verb[g.now] || g.now || 'rest'}: ${g.why}.`);
    m.now = g.now; m.why = g.why;
  }
  return out;
}
export { canNeed };
// The next raid after one: 12 to 20 days on, a third longer for each level of walls.
export function scheduleRaid(S, t, rng = Math.random) {
  const L = S.lair, [a, b] = RAID.gap;
  L.nextRaid = t + Math.round((a + rng() * (b - a)) * (1 + 0.35 * (L.rooms.walls || 0)) * DAY);
  L.raid = null;
}
// Below you the strong climb: a member past the weakest lieutenant, or a lieutenant past the second, if they are
// stronger and want it (and have not accepted their place). Settled among themselves, by strength and some luck.
export function rivalry(S, rng = Math.random, t = S.t) {
  const L = S.lair;
  if (rng() > 0.12) return null;
  const lts = ofRank(S, 'lieutenant'), sec = ofRank(S, 'second')[0];
  const tries = [];
  const weakestLt = lts.slice().sort((a, b) => lvlOf(S, a) - lvlOf(S, b))[0];
  if (weakestLt) for (const id of ofRank(S, 'member')) if (canCommand(S, id) && L.m[id].amb > 0 && !L.m[id].accepted && lvlOf(S, id) >= lvlOf(S, weakestLt) - 1) tries.push([id, weakestLt]);
  if (!weakestLt && lts.length < RANKS.lieutenant.max) { const up = ofRank(S, 'member').filter((id) => canCommand(S, id) && L.m[id].amb > 0).sort((a, b) => lvlOf(S, b) - lvlOf(S, a))[0]; if (up) { L.ranks[up] = 'lieutenant'; return { winner: up, loser: null, text: `${S.companions[up].name} has made themselves a lieutenant of the lair; nobody stood in the way.` }; } }
  if (sec) for (const id of lts) if (L.m[id].amb > 0 && !L.m[id].accepted && lvlOf(S, id) >= lvlOf(S, sec) - 1) tries.push([id, sec]);
  if (!tries.length) return null;
  const [a, b] = tries[Math.floor(rng() * tries.length)];
  const pa = clamp(0.5 + (lvlOf(S, a) - lvlOf(S, b)) * 0.06, 0.1, 0.9), aw = rng() < pa;
  const [w, l] = aw ? [a, b] : [b, a];
  const name = (id) => S.companions[id].name;
  if (aw) { const r = L.ranks[b]; L.ranks[b] = L.ranks[a]; L.ranks[a] = r; L.m[b].amb = Math.min(1, L.m[b].amb + 0.1); }
  else L.m[a].amb = Math.max(0, L.m[a].amb - 0.1);
  const text = aw ? `${name(w)} fought ${name(l)} for their place in the lair and won: ${name(w)} is ${RANKS[L.ranks[w]].name.toLowerCase()} now, ${name(l)} ${RANKS[L.ranks[l]].name.toLowerCase()}.`
    : `${name(a)} tried ${name(b)} for their place in the lair, and was beaten back down.`;
  note(S, t, text);
  return { winner: w, loser: l, text };
}

// ------------------------------------------------------------------ challenges to you
// You beat a challenger. They go off and train (the game adds `grow` levels: they come back stronger), and after
// enough tries most of them accept their place for good. choice: 'keep' their rank, 'demote', 'exile' (the game
// lets them go) or 'kill' (the game kills them).
export function challengeBeaten(S, id, t, choice = 'keep') {
  const L = S.lair, m = L.m[id];
  L.challenge = null;
  L.calm = t + CHALLENGE.gap * DAY;
  if (!m) return { gaveUp: false, grow: 0 };
  m.tries++;
  m.next = t + (CHALLENGE.retry + 3 * m.tries) * DAY;
  const gaveUp = m.tries >= m.grit;
  if (gaveUp) m.accepted = true;
  if (choice === 'demote') demote(S, id);
  if (choice === 'exile' || choice === 'kill') drop(S, id);
  note(S, t, `${S.companions[id]?.name || 'A challenger'} challenged you for the lair and lost${choice === 'kill' ? ', and died for it' : choice === 'exile' ? ', and was driven out' : gaveUp ? ', and has accepted their place' : ''}.`);
  return { gaveUp, grow: gaveUp || choice === 'kill' || choice === 'exile' ? 0 : CHALLENGE.grow };
}
// You lost a challenge (or stepped down): whoever beat you rules the lair, and everyone in it obeys them now.
export function usurped(S, id, t, stepped = false) {
  const L = S.lair;
  L.challenge = null;
  L.lost = { by: id, t, stepped };
  L.raid = null;
  if (L.dig) L.dig.hands = null; // hired hands do not stay to work for whoever has it now
  if (id && L.m[id]) L.m[id].accepted = false;
  note(S, t, stepped ? `You stepped down. ${S.companions[id]?.name || 'Your second'} rules ${LAIRS[L.id].name} now.` : `${S.companions[id]?.name || 'A challenger'} beat you and took ${LAIRS[L.id].name}.`);
}
// Who holds the lair against you, and who stands with them when you come to take it back.
export function holders(S) {
  const L = S.lair;
  if (!L?.lost) return [];
  const by = L.lost.by, rest = members(S).filter((id) => id !== by && L.ranks[id] !== 'thrall' && !S.npcs[id]?.away).sort((a, b) => rankN(L.ranks[b]) - rankN(L.ranks[a]) || lvlOf(S, b) - lvlOf(S, a));
  return [by, ...rest.slice(0, 3)].filter((id) => id && S.companions[id]);
}

// ------------------------------------------------------------------ raids
// The rank of team the Adventurers' Guild sends: fit for a lair whose lord is of your level, a rank higher for every
// request that failed before.
const ADV_RANKS = ['copper', 'iron', 'silver', 'gold', 'platinum', 'mithril', 'orichalcum', 'adamantite'];
const ADV_LVL = [2, 5, 9, 14, 19, 25, 31, 38];
export function advRank(lord, failed = 0) {
  let i = 0;
  while (i < ADV_LVL.length - 1 && ADV_LVL[i + 1] <= lord) i++;
  return ADV_RANKS[Math.min(ADV_RANKS.length - 1, i + failed)];
}
const ADV_NAMES = ['Harl', 'Ysolde', 'Benet', 'Corrin', 'Maud', 'Tobin', 'Ilse', 'Rurik', 'Agna', 'Fenwick', 'Odile', 'Garrick'];
const ADV_TEAMS = ['the Ashen Lance', 'the Grey Pennant', 'the Iron Thistle', 'the Moonward', 'the Rivergate Company', 'the Hollow Oak'];
// The team sent: four adventurers of the rank's level, each a real class and build (the game makes the characters).
export function advParty(rank, seed) {
  const i = ADV_RANKS.indexOf(rank), lvl = ADV_LVL[Math.max(0, i)] + 1;
  let s = seed >>> 0;
  const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const team = ADV_TEAMS[Math.floor(r() * ADV_TEAMS.length)];
  const used = new Set();
  const name = () => { let n; do n = ADV_NAMES[Math.floor(r() * ADV_NAMES.length)]; while (used.has(n) && used.size < ADV_NAMES.length); used.add(n); return n; };
  return { team, rank, members: ['fighter', 'cleric', 'mage', 'ranger'].map((cls, k) => ({ name: name(), cls, lvl: Math.max(1, lvl + (k === 0 ? 1 : 0) - (k === 3 ? 1 : 0)), sex: r() < 0.5 ? 'm' : 'f' })) };
}
// The kin who come to take the lair back: its old master's kind, at least as strong as the lair's lord makes them.
export function kinParty(S, lord) {
  const D = lairDef(S);
  return { name: D.raiders.name, units: D.raiders.units.flatMap(([mid, n]) => Array.from({ length: n }, () => [mid, Math.max(MONSTERS[mid].lvl, Math.round(lord * (MONSTERS[mid].tags.includes('boss') || mid === 'troll' || mid === 'goblin_chief' ? 0.95 : 0.75)))])) };
}
// How it went. won: the garrison held. fallen: members of the garrison who went down. taken: how many raiders the
// cells can hold (the game makes them thralls). Raiders who win take half of every stack in the hoard and kill those
// who fell (or, with a back tunnel, those get away); they do not take the lair.
export function raidOver(S, raid, won, fallen, t, rng = Math.random) {
  const L = S.lair, out = { plunder: [], dead: [], fled: [], taken: 0, text: '' };
  if (won) {
    if (raid.kind === 'adventurers') { L.failed = (L.failed || 0) + 1; L.notoriety += 10; out.taken = Math.min(cellsFree(S), 1 + (rng() < 0.5 ? 1 : 0)); }
    out.text = raid.kind === 'adventurers' ? 'The garrison beat off the adventurers.' : 'The garrison beat off the raiders.';
  } else {
    for (const x of L.hoard.slice()) { const n = Math.floor(x.n / 2); if (n) { hoardTake(S, x.id, n); out.plunder.push([x.id, n]); } }
    for (const id of fallen) (L.rooms.tunnel ? out.fled : out.dead).push(id);
    if (raid.kind === 'adventurers') { L.failed = 0; L.notoriety = Math.floor(L.notoriety / 2); }
    out.text = `The raiders broke the garrison${out.plunder.length ? ' and carried off half the hoard' : ''}.${out.fled.length ? ' Those who fell got out by the back tunnel.' : ''}`;
  }
  if (raid.kind === 'adventurers') L.notoriety = Math.max(0, L.notoriety - RAID.notoriety);
  note(S, t, out.text);
  scheduleRaid(S, t, rng);
  return out;
}
// Raiders get to the garrison after the traps; a garrison with an armoury meets them ready; with nobody on guard
// they are caught unready.
export function raidMods(S) { const R = S.lair?.rooms || {}; return { traps: 0.1 * (R.traps || 0), armoury: R.armoury ? 0.2 : 0 }; }

// ------------------------------------------------------------------ wild monsters who submit
// After you beat a wild band, one of them may crawl to your feet instead of dying, if the lair has a bed for it: the
// strongest of a kind with the wits to submit (demihumans and beasts; the mindless dead only to an undead lord).
export function submits(S, mids, rng = Math.random) {
  if (!holds(S) || bedsUsed(S) >= beds(S)) return null;
  const undeadLord = !!RACES[S.player.race]?.undead;
  const ok = mids.filter((mid) => { const m = MONSTERS[mid]; if (!m || m.unique || m.tags.includes('boss')) return false; if (m.tags.includes('undead')) return undeadLord; return m.tags.includes('demihuman') || m.tags.includes('beast'); });
  if (!ok.length || rng() > 0.2) return null;
  return ok.sort((a, b) => MONSTERS[b].lvl - MONSTERS[a].lvl)[0];
}

// ------------------------------------------------------------------ the lair's own record
export function note(S, t, text) {
  if (!S.lair) return;
  (S.lair.log ||= []).push({ t, text });
  if (S.lair.log.length > 30) S.lair.log.shift();
}
