// The Great Tomb of Nazarick as a power the player can deal with: serve it, trade with it, or work
// against it. Pure rules on the save state S; the game layer runs the scenes, battles and dialogue.
import { ITEMS, rootOf } from '../data/items.js';
import { TREASURY_GIFTS, GUARDIAN_ARMS, weekly, nazBookList } from '../data/treasure.js';
import { categoryOf } from '../sim/society.js';
import { NAZ_FOLK, FOLK } from '../data/nazarick_folk.js';

const DAY = 86400, HOUR = 3600;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const day = (t) => Math.floor(t / DAY);

export const RANKS = [
  { name: 'Curiosity', favor: 0, perk: 'The Tomb tolerates you. Lupusregina in Carne Village gives you orders.' },
  { name: 'Informant', favor: 30, perk: 'Lupusregina will also trade with you.' },
  { name: 'Agent', favor: 90, perk: 'A shadow demon follows you unseen and joins one battle a day.' },
  { name: 'Trusted Agent', favor: 200, perk: 'Better prices from Nazarick, and a gift of red potions.' },
  { name: 'Honoured Servant', favor: 400, perk: 'An audience with the Sorcerer King, and a ring of his favour.' },
];
export const STANCES = { servant: 'Servant of Nazarick', trader: 'Supplier to Nazarick', enemy: 'Enemy of Nazarick', neutral: 'Noticed by Nazarick', dismissed: 'Discarded by Nazarick' };

export function naz(S) {
  return (S.naz ||= { stance: null, favor: 0, rank: 0, failed: 0, heat: 0, summonAt: 0, traded: 0, hunts: 0, huntDue: false, guardDay: -1, orders: 0, jobs: 0, greeted: -1 });
}
export const stanceName = (S) => STANCES[naz(S).stance] || 'Unknown to Nazarick';
export const rankName = (S) => RANKS[naz(S).rank].name;
export const friendly = (S) => ['servant', 'trader'].includes(naz(S).stance);
// Wearing the Ring of Ainz Ooal Gown (data/canon_gear.js): the Tomb takes its bearer for one of the guild.
export const ringBearer = (S) => ['acc1', 'acc2'].some((s) => rootOf(S.player?.equip?.[s]) === 'ring_aog'); // tempered or combined, still the Ring
// The Tomb's enemy, inside it on the ring's say-so (game/tomb.js alarm): the wards let the ring through, and nobody
// behind them lets its wearer be.
export const intruder = (S) => ['enemy', 'hunted'].includes(naz(S).stance);

// ------------------------------------------------------------------ getting noticed
// Does the master still have to see you himself? Yes if the Tomb has no view of you yet, and yes if all it knows of
// you is what Neuronist Painkill got out of you in its prison: an informer has been judged, but has never stood
// before the throne and said what they want from the Tomb. Anyone who has had their audience (N.met), or who had
// a stance of their own before they turned against the Tomb, has.
export const audienceOwed = (S) => { const N = naz(S); return !N.stance || (N.stance === 'neutral' && !!N.informer && !N.met); };
// The summons comes some time after the Tomb decides you are worth a look.
export function scheduleSummons(S, now, days) {
  const N = naz(S);
  if (!audienceOwed(S) || N.summonAt) return false;
  N.summonAt = now + days * DAY;
  return true;
}
export const summonsDue = (S, now) => { const N = naz(S); return audienceOwed(S) && N.summonAt > 0 && now >= N.summonAt; };

export const AUDIENCE = {
  serve: { stance: 'servant', rep: 10, favor: 10 },
  trade: { stance: 'trader', rep: 5 },
  decline: { stance: 'neutral', rep: -2 },
  defy: { stance: 'enemy', rep: -40, heat: 30 },
};
export function answerAudience(S, choice) {
  const A = AUDIENCE[choice], N = naz(S);
  if (!A) return false;
  N.stance = A.stance; N.summonAt = 0; N.met = S.t || 1;
  N.favor += A.favor || 0; N.heat += A.heat || 0;
  S.factions.nazarick = clamp((S.factions.nazarick || 0) + A.rep, -100, 100);
  rankUp(S);
  return true;
}

// ------------------------------------------------------------------ favour and rank
export function rankUp(S) {
  const N = naz(S), out = [];
  while (N.rank < RANKS.length - 1 && N.favor >= RANKS[N.rank + 1].favor) { N.rank++; out.push(N.rank); }
  return out;
}
export function addFavor(S, n) {
  const N = naz(S);
  N.favor = Math.max(0, N.favor + n);
  S.factions.nazarick = clamp((S.factions.nazarick || 0) + n / 6, -100, 100);
  return rankUp(S);
}
// Gifts for reaching a rank (once each).
export function rankGift(S, rank) {
  if (rank === 3) return { items: [['potion_red', 3]], text: 'Lupusregina hands you three blood-red potions. "From the master. Don\'t drink them all at once!"' };
  if (rank === 4) return { items: [['nazarick_ring', 1]], text: 'In the throne room, the Sorcerer King himself sets a ring in your palm. "You have been useful. Continue to be."' };
  return null;
}

// The Tomb's people (data/nazarick_folk.js). You know of those Lupusregina talks about at your rank, once you serve
// or supply the Tomb, and of anyone you have stood before in the Tomb itself (N.folkMet).
export function folkKnown(S) {
  const N = naz(S), met = N.folkMet || [], told = ['servant', 'trader'].includes(N.stance);
  return NAZ_FOLK.filter((f) => met.includes(f.id) || (told && f.rank <= N.rank));
}
export function meetFolk(S, ids) {
  const N = naz(S);
  N.folkMet ||= [];
  const fresh = ids.filter((id) => FOLK[id] && !N.folkMet.includes(id));
  N.folkMet.push(...fresh);
  return fresh;
}
// The favours some of them do the Tomb's servants, once a day each. Returns why not, or null.
export function favourReady(S, id, now) {
  const N = naz(S), f = FOLK[id];
  if (!f?.favour) return `${f?.name || 'They'} has no favour to do you.`;
  if (N.stance !== 'servant') return 'The Tomb does favours only for those who serve it.';
  if (N.rank < f.favourRank) return `Only for a ${RANKS[f.favourRank].name} or higher.`;
  if ((N.favoursUsed?.[id] ?? -1) >= day(now)) return `${f.name} has done you a favour today already.`;
  return null;
}
export function spendFavour(S, id, now) { (naz(S).favoursUsed ||= {})[id] = day(now); }
// Being let into the Tomb as its guest (game/tomb.js 'guest', the Ninth Floor): for an Agent or higher who serves it,
// by day, once a day, and not for a week after pushing past to the master's door (game/ninth.js); or for anyone
// wearing the Ring of Ainz Ooal Gown, whose wards open to it at any hour, as often as its wearer likes (the ban
// still holds). Returns why not, or null. The ring lets the Tomb's enemy in too: see intruder.
export const GUEST_RANK = 2;
export function guestWhy(S, now) {
  const N = naz(S), d = day(now), h = (now % DAY) / HOUR, ring = ringBearer(S);
  if (!ring && (N.stance !== 'servant' || N.rank < GUEST_RANK)) return `The Tomb lets in only those who serve it as ${RANKS[GUEST_RANK].name} or higher.`;
  if ((N.visitBan ?? -1) >= d) return 'Not this week, after what you did at the master\'s door.';
  if (ring) return null;
  if ((N.visited ?? -1) >= d) return 'You have been in once today already.';
  if (h < 8 || h >= 20) return 'The Tomb receives guests by day, between eight in the morning and eight at night.';
  return null;
}
export function guestVisit(S, now) { naz(S).visited = day(now); }

// The Treasury of Nazarick (data/treasure.js TREASURY_GIFTS): past Honoured Servant, every 100 favour more earns one
// of its YGGDRASIL pieces, in order. Returns the next gift due now, and counts it given; null when none is due.
export const TREASURY_STEP = 100;
export function treasuryGift(S) {
  const N = naz(S);
  if (N.stance !== 'servant' || N.rank < RANKS.length - 1 || N.treasuryLost) return null; // (gone with Pandora's Actor: rpg/treasury.js lose)
  const given = N.treasury || 0, id = TREASURY_GIFTS[given];
  if (!id || N.favor < RANKS[RANKS.length - 1].favor + TREASURY_STEP * (given + 1)) return null;
  N.treasury = given + 1;
  return { id, text: `Pandora's Actor brings a piece up from the Treasury, on the Sorcerer King's word: ${ITEMS[id]?.name || id}. "Use it well. It belonged to one of the Supreme Beings' collection."` };
}

// ------------------------------------------------------------------ orders from the Tomb (servants)
// Sounding out a place: going there and talking with its people, a few of them, each one once (game.js
// nazSoundTalk counts a conversation begun there). It took the place of watching a place for three hours.
const SOUND_AT = ['erantel', 'waystation', 'hollin', 'greenclaw'];
const SOUND_NAME = { erantel: 'E-Rantel', waystation: 'the Roadside Waystation', hollin: 'Hollin Hamlet', greenclaw: 'Green Claw Village' };
const SOUND_N = { waystation: 2 }; // (three people, or two at the waystation, where few stay)
export function soundOrder(base, place, d, rank) {
  const name = SOUND_NAME[place], n = SOUND_N[place] || 3;
  return { ...base, id: `naz_sound_${d}`, kind: 'sound', tpl: 'naz_sound', title: `Sound out ${name}`, desc: `Go to ${name} and talk with ${n === 2 ? 'two' : 'three'} of its people, one after another: who is armed, who is afraid, who is in charge, what they say about the new powers in the region. Then report to Lupusregina.`, target: { place, n, met: [] }, reward: { coin: 60 + 10 * rank, favor: 10 } };
}
// (a save from before: an order to watch a place becomes an order to sound it out, the Katze Plains, where nobody
// lives to talk to, E-Rantel)
export function soundOrders(S) {
  for (const q of S.quests || []) if (q.naz === 'servant' && q.kind === 'watch' && q.state === 'active') {
    const o = soundOrder({}, SOUND_NAME[q.target?.place] ? q.target.place : 'erantel', day(q.posted || 0), naz(S).rank || 0);
    Object.assign(q, { kind: 'sound', tpl: o.tpl, title: o.title, desc: o.desc, target: o.target, progress: 0 });
  }
}
const BRING = [
  [['wolf_pelt', 4], ['boar_hide', 4], ['enfine_herb', 6], ['book_history', 1], ['book_gods', 1]],
  [['troll_hide', 1], ['mithril_ore', 2], ['gemstone', 2], ['lich_dust', 1], ['ectoplasm', 4]],
];
const BRING_WHY = { wolf_pelt: 'The Tomb is testing which beast hides take a scroll enchantment.', boar_hide: 'The Tomb is testing which beast hides take a scroll enchantment.', troll_hide: 'Troll hide might hold a third-tier scroll. The master wants to know.', enfine_herb: 'Someone in the Tomb is studying how this world brews its potions.', book_history: 'The master reads everything about this world he can find.', book_gods: 'The master wants to know what this world\'s people pray to.', mithril_ore: 'The Tomb\'s smiths want to see what this world calls mithril.', gemstone: 'Gems hold enchantments. The Tomb is testing local stones.', lich_dust: 'The master is curious about this world\'s undead.', ectoplasm: 'The master is curious about this world\'s undead.' };
const KILLS = [
  { key: 'scouts', title: 'Eyes on the grassland', desc: 'Casters from the Slane Theocracy have been watching the grassland around the Tomb. Find them and make sure they never report.', at: { x: 330, z: 520 }, members: (L) => [['scripture', L], ['scripture', L], ['soldier', Math.max(3, L - 2)]], karma: 0 },
  { key: 'witnesses', title: 'Bandits who saw too much', desc: 'A gang of bandits stumbled on the Tomb\'s walls and got away. They are camped west of E-Rantel, telling the story to anyone who will buy them a drink. Silence them.', at: { x: 420, z: 700 }, members: (L) => [['bandit', L], ['bandit', L], ['bandit_archer', L], ['bandit', L]], karma: -4 },
  { key: 'workers', title: 'Workers in the ruins', desc: 'A team of workers was hired to explore "the new ruins in the grassland". The master does not want guests. They are camped south of the Tomb. None of them goes home.', at: { x: 260, z: 700 }, members: (L) => [['mercenary', L], ['mercenary', L], ['merc_captain', L + 2]], karma: -12 },
];
const LETTERS = [
  { npc: 'lizzie', text: 'Carry a sealed letter to Lizzie Bareare in E-Rantel. The Tomb is interested in her family\'s potion-making.' },
  { npc: 'den_boss', text: 'Carry a sealed letter to Kaspar the Knife at the den in E-Rantel. The Tomb has uses for people who know the underworld.' },
  { npc: 'panasolei', text: 'Carry a sealed letter to Mayor Panasolei. What is in it is not your concern.' },
];
// The next order Lupusregina offers (deterministic per day so asking twice gives the same order).
export function orderFor(S, now, lvl) {
  const N = naz(S), d = day(now), L = clamp(Math.round(lvl + 1), 3, 30);
  const kinds = ['sound', 'bring', 'deliver', 'kill'];
  const kind = kinds[(N.orders + d) % (N.rank >= 1 ? 4 : 3)];
  const base = { naz: 'servant', giver: 'lupusregina', place: 'carne', state: 'active', posted: now, deadline: now + 7 * DAY, progress: 0, tpl: 'naz_' + kind };
  if (kind === 'sound') return soundOrder(base, SOUND_AT[(d + N.orders) % SOUND_AT.length], d, N.rank);
  if (kind === 'bring') {
    const pool = BRING[N.rank >= 2 ? 1 : 0], [item, n] = pool[(d + N.orders) % pool.length];
    return { ...base, id: `naz_bring_${d}`, kind: 'bring', title: `Bring ${n > 1 ? n + ' × ' : ''}${ITEMS[item].name}`, desc: `${BRING_WHY[item] || 'The Tomb wants this.'} Bring Lupusregina ${n > 1 ? n + ' of them' : 'one'}.`, target: { item, n }, reward: { coin: Math.round(ITEMS[item].value * n * 1.3), favor: 12 } };
  }
  if (kind === 'deliver') {
    const Lt = LETTERS[(d + N.orders) % LETTERS.length];
    return { ...base, id: `naz_letter_${d}`, kind: 'deliver', title: 'A sealed letter', desc: Lt.text, target: { npc: Lt.npc, item: 'sealed_order', n: 1 }, give: [['sealed_order', 1]], reward: { coin: 40, favor: 8 } };
  }
  const K = KILLS[(d + N.orders) % KILLS.length], members = K.members(L);
  return { ...base, id: `naz_kill_${K.key}_${d}`, kind: 'kill', title: K.title, desc: K.desc, target: { monster: [...new Set(members.map(([m]) => m))], n: members.length }, spawn: { x: K.at.x, z: K.at.z, members }, reward: { coin: 120 + 15 * L, favor: 18, karma: K.karma } };
}
export const activeOrder = (S, side) => S.quests.find((q) => q.naz === side && q.state === 'active');
// Three failed orders and the Tomb has no further use for you.
export function orderFailed(S) {
  const N = naz(S);
  N.failed++;
  N.favor = Math.max(0, N.favor - 12);
  if (N.failed >= 3 && N.stance === 'servant') { N.stance = 'dismissed'; S.factions.nazarick = clamp((S.factions.nazarick || 0) - 20, -100, 100); return 'dismissed'; }
  return 'failed';
}
// Leaving is possible while you know little. Later, it is betrayal.
export function leaveService(S) {
  const N = naz(S);
  if (N.rank <= 1) { N.stance = 'neutral'; S.factions.nazarick = clamp((S.factions.nazarick || 0) - 10, -100, 100); return 'left'; }
  N.stance = 'enemy'; N.heat = Math.max(N.heat, 50); S.factions.nazarick = -60;
  return 'betrayed';
}
// The shadow demon that guards an agent: one battle a day.
export function shadowGuard(S, now, lvl) {
  const N = naz(S);
  if (N.stance !== 'servant' || N.rank < 2 || N.guardDay === day(now)) return null;
  N.guardDay = day(now);
  return { mid: 'shadow_demon', lvl: clamp(Math.round(lvl + 2), 10, 30) };
}

// ------------------------------------------------------------------ trade (suppliers, and servants from Informant up)
export const canTrade = (S) => { const N = naz(S); return N.stance === 'trader' || (N.stance === 'servant' && N.rank >= 1); };
const WANT_POOL = ['troll_hide', 'wolf_pelt', 'boar_hide', 'ogre_tusk', 'enfine_herb', 'mithril_ore', 'mithril_ingot', 'gemstone', 'book_history', 'book_gods', 'lich_dust', 'ectoplasm', 'fine_silk', 'spices', 'dwarf_ale', 'potion_healing', 'glassware', 'steel_ingot'];
const WANT_CATS = ['hide', 'herb', 'magic', 'ore', 'potion'];
// This week's requisitions: three things the Tomb pays well over the odds for.
export function requisitions(now) {
  const w = Math.floor(day(now) / 7), out = [];
  for (let i = 0; out.length < 3 && i < 40; i++) { const id = WANT_POOL[(w * 7 + i * 5 + (w % 3)) % WANT_POOL.length]; if (ITEMS[id] && !out.includes(id)) out.push(id); }
  return out;
}
const trustMul = (S) => 1 + Math.min(0.15, naz(S).traded / 40000) + (naz(S).rank >= 3 ? 0.05 : 0);
export function nazSellPrice(S, id, now) {
  const it = ITEMS[id];
  if (!it || it.type === 'quest') return 0;
  if (requisitions(now).includes(id)) return Math.round(it.value * 1.0 * trustMul(S));
  if (WANT_CATS.includes(categoryOf(it)) && it.type !== 'weapon' && it.type !== 'armor') return Math.round(it.value * 0.5 * trustMul(S));
  return 0;
}
export const STOCK = [
  { id: 'potion_red', mul: 1.3, trade: 0 },
  { id: 'mana_potion', mul: 1.1, trade: 0 },
  { id: 'scroll_fireball', mul: 1.2, trade: 1500 },
  { id: 'ring_mental', mul: 1.25, trade: 3000 },
  { id: 'potion_greater', mul: 1.1, trade: 3000 },
  // the story's YGGDRASIL tools (data/canon_items.js), for those the Tomb has come to trust
  { id: 'horn_goblin', mul: 1.2, trade: 2000 },
  { id: 'infinite_backpack', mul: 1.3, trade: 6000 },
  { id: 'exchange_box', mul: 1.3, trade: 10000 },
  { id: 'hourglass_cash', mul: 1.5, trade: 20000 },
  // this game's own appearance and rebirth goods (data/items.js)
  { id: 'draught_other_self', mul: 1.2, trade: 4000 },
  { id: 'incense_rebirth', mul: 1.3, trade: 15000 },
];
export function nazStock(S) {
  const N = naz(S);
  const base = STOCK.filter((s) => ITEMS[s.id] && (N.traded >= s.trade || N.rank >= 3)).map((s) => ({ id: s.id, price: Math.round(ITEMS[s.id].value * s.mul / trustMul(S)) }));
  // the Tomb's library (data/treasure.js NAZ_BOOKS): eight of the great spellbooks and scrolls a week, by your rank
  const books = weekly(nazBookList(N.rank), 8, day(S.t || 0), 7).filter((id) => ITEMS[id]).map((id) => ({ id, price: Math.round(ITEMS[id].value * 1.25 / trustMul(S)), book: true }));
  return [...base, ...books];
}
export function nazSell(S, id, now) {
  const p = nazSellPrice(S, id, now);
  const e = S.inv.find((x) => x.id === id);
  if (!p || !e) return 0;
  if (--e.n <= 0) S.inv.splice(S.inv.indexOf(e), 1);
  S.coin += p; naz(S).traded += p;
  return p;
}
export function nazBuy(S, id) {
  const s = nazStock(S).find((x) => x.id === id);
  if (!s || S.coin < s.price) return 0;
  S.coin -= s.price;
  const e = S.inv.find((x) => x.id === id && ITEMS[id].stack);
  if (e) e.n++; else S.inv.push({ id, n: 1 });
  naz(S).traded += Math.round(s.price / 2);
  return s.price;
}

// ------------------------------------------------------------------ the resistance (enemies of the Tomb)
// Father Anselm passes on work from people in the Holy City who want to know what the Tomb is.
export function canResist(S) {
  const N = naz(S);
  if (N.informer) return false; // you gave them up in the Ice Prison: someone talked, and they know who
  if (N.stance === 'enemy') return true;
  return !!(S.flags['nazarick.seen'] || S.flags['ainz.met'] || S.flags['erantel.sorcerer']);
}
export function joinResistance(S) {
  const N = naz(S), was = N.stance;
  N.stance = 'enemy';
  if (was) N.met ||= S.t || 1; // it had a view of you already: you have stood before it, one way or another
  if (was === 'servant') { N.heat = Math.max(N.heat, 40 + 10 * N.rank); S.factions.nazarick = -60; return 'betrayed'; }
  if (was === 'trader') { N.heat = Math.max(N.heat, 15); S.factions.nazarick = clamp((S.factions.nazarick || 0) - 30, -100, 100); return 'turned'; }
  S.factions.nazarick = clamp((S.factions.nazarick || 0) - 15, -100, 100);
  return 'joined';
}
export function jobFor(S, now, lvl, humanAccepted) {
  const N = naz(S), d = day(now), L = clamp(Math.round(lvl), 3, 30);
  const base = { naz: 'enemy', giver: 'priest_er', place: 'erantel', state: 'active', posted: now, progress: 0 };
  if (N.jobs === 0) return { ...base, id: `res_scout_${d}`, kind: 'scout', tpl: 'res_scout', title: 'Eyes on the tomb', deadline: now + 10 * DAY, desc: 'Watch the white tomb in the grassland west of Carne from a distance, at night, for two hours. Do not go close: those who go close do not come back. Then come back to Father Anselm.', target: { n: 2 }, reward: { coin: 250, rep: { theocracy: 5 }, heat: 10 } };
  if (N.jobs === 1) {
    const where = humanAccepted ? 'theocracy' : 'argland';
    return { ...base, id: `res_word_${d}`, kind: 'abroad', tpl: 'res_word', title: humanAccepted ? 'Carry word to the Holy City' : 'Carry word to the Council State', deadline: now + 40 * DAY, desc: humanAccepted ? 'Take the sealed report south, by the South Road, to the Holy City of the Slane Theocracy, and hand it to the temple there.' : 'The Theocracy will not let your kind through its gates. Take the sealed report east to the Argland Council State instead: its council fears the Tomb as much as the priests do.', target: { region: where, item: 'sealed_report' }, give: [['sealed_report', 1]], reward: { coin: 900, rep: { [where]: 10 }, heat: 5 } };
  }
  const sk = !!S.flags['erantel.sorcerer'];
  const members = [['skeleton_warrior', L], ['skeleton_warrior', L], ['skeleton_archer', L], ['wraith', L + 2]];
  return { ...base, id: `res_patrol_${d}`, kind: 'kill', tpl: 'res_patrol', title: 'Break an undead patrol', deadline: now + 7 * DAY, desc: sk ? 'The Sorcerer King\'s undead patrol the road west of E-Rantel. Destroy one patrol. People need to see that they can be beaten.' : 'Undead have been seen moving between the tomb and the forest at night. Destroy the patrol before it reaches Carne.', target: { monster: [...new Set(members.map(([m]) => m))], n: members.length }, spawn: { x: sk ? 640 : 330, z: sk ? 690 : 560, members }, reward: { coin: 200 + 12 * L, rep: { theocracy: 3 }, heat: 12 } };
}
// A night spent watching the Tomb: are you in the right place, and were you seen?
export function scoutHour(S, dist, night, rng) {
  const q = activeOrder(S, 'enemy');
  if (!q || q.kind !== 'scout' || !night || dist < 32 || dist > 64) return null;
  q.progress++;
  if (rng() < 0.15) return 'seen';
  return 'ok';
}

// ------------------------------------------------------------------ heat and the hunters
// Heat cools by itself (faster when you are far away). Enough of it and the Tomb sends something after you.
export function heatDaily(S, rng, abroad) {
  const N = naz(S);
  if (N.stance !== 'enemy') { N.heat = Math.max(0, N.heat - 5); return null; }
  N.heat = Math.max(0, N.heat - (abroad ? 5 : 2));
  if (N.heat >= 35 && !N.huntDue && !abroad && rng() < (N.heat - 25) / 100) { N.huntDue = true; return 'hunt'; }
  return null;
}
export function hunters(S, lvl) {
  const N = naz(S), L = clamp(Math.round(lvl + 3), 14, 40);
  const n = 1 + (N.heat >= 60 ? 1 : 0) + (N.heat >= 85 ? 1 : 0);
  return Array.from({ length: n }, () => ({ mid: 'shadow_demon', lvl: L }));
}
export function huntSurvived(S) { const N = naz(S); N.huntDue = false; N.hunts++; N.heat = Math.max(0, N.heat - 25); }
export function addHeat(S, n) { naz(S).heat = clamp(naz(S).heat + n, 0, 100); }

// ------------------------------------------------------------------ the watch on the Tomb
// Whoever comes close again after being warned off (or after being told, in the throne room, not to come uninvited),
// and every enemy of the Tomb who comes close at all, is met by its watch. Each time you beat it, the next watch is
// worse: first the shadow demons and an Eight Edge Assassin; then one of the Pleiades leading them; then a Floor
// Guardian with her brides; last, and every time after that, Albedo herself, the Overseer of the Floor Guardians.
export const WATCH = [
  { title: 'The watch on the Tomb', units: [['eight_edge', 48], ['shadow_demon', 30], ['shadow_demon', 30]] },
  { title: 'Narberal Gamma', units: [['narberal', 63], ['eight_edge', 48], ['shadow_demon', 32], ['shadow_demon', 32]] },
  { title: 'Shalltear Bloodfallen', units: [['shalltear', 100, 'shalltear_armor'], ['vampire_bride', 40], ['vampire_bride', 40]] },
  { title: 'Albedo', units: [['albedo', 100, 'albedo_armor'], ['death_knight', 35], ['death_knight', 35]] },
];
export const watchTier = (S) => Math.min(WATCH.length - 1, naz(S).watchBeaten || 0);
// Is the watch coming for you here, now? (dist: blocks from the Tomb; warned: when Lupusregina warned you off)
export function watchComes(S, now, dist, warned, audience) {
  const N = naz(S);
  if (dist > 32 || friendly(S)) return false;
  if (ringBearer(S)) return false; // the guild ring: the Tomb's watch knows its own
  if (N.watchAt && now - N.watchAt < 2 * HOUR) return false; // it has just dealt with you
  if (N.stance === 'enemy' || N.stance === 'neutral' || N.stance === 'dismissed') return true;
  return !!warned && now - warned > HOUR && audience == null; // warned off, came back, and nobody sent for you
}
// You beat the watch: the Tomb notices. Its standing with you falls and its attention rises, and (once, unless you
// are its enemy) its master wants to see who did it.
export function watchBeaten(S, now) {
  const N = naz(S);
  N.watchBeaten = (N.watchBeaten || 0) + 1; N.watchAt = now;
  addHeat(S, 20);
  S.factions.nazarick = clamp((S.factions.nazarick || 0) - 10, -100, 100);
  return { summoned: N.stance !== 'enemy' && scheduleSummons(S, now, 2) };
}
// You got away from it.
export function watchEscaped(S, now) { naz(S).watchAt = now; }
// It took you. Anyone who is not its enemy is brought before the master: the first time for an audience; after that,
// having seen him once and refused him, they wake up somewhere far away with the visit gone from their memory. Its
// enemies go down to the Ice Prison on the Fifth Floor, to be asked who sent them. Once: the second time, it kills them.
// Anyone the master has not yet heard out (audienceOwed, informers included) is taken up to the Throne Room.
export function caught(S, now) {
  const N = naz(S);
  N.caught = (N.caught || 0) + 1; N.watchAt = now;
  if (N.stance === 'enemy') { if (N.jailed) return 'death'; N.jailed = now; return 'prison'; }
  if (audienceOwed(S)) { N.summonAt = 0; return 'audience'; } // up to the throne, to answer him yourself
  return 'amnesia';
}
// Would the Tomb take you alive if its watch caught you now?
export const takenAlive = (S) => naz(S).stance !== 'enemy' || !naz(S).jailed;
// Questioned in the Ice Prison by Neuronist Painkill. Talk, and the people who sent you are the Tomb's to deal with:
// it has wrung you dry, and you are nobody's enemy any more (and the resistance never trusts you again). Keep silent,
// and you stay its enemy, let go to see where you run: watched. Days pass either way.
export const PRISON_DAYS = { talked: 2, silent: 6 };
export function questioned(S, now, talked) {
  const N = naz(S);
  if (talked) {
    N.stance = 'neutral'; N.heat = Math.min(N.heat, 10); N.huntDue = false; N.informer = now;
    S.factions.nazarick = clamp((S.factions.nazarick || 0) + 25, -100, 100);
    return 'talked';
  }
  N.heat = Math.max(N.heat, 45); N.huntDue = false; // let go to see where you run: its hunters come later, if at all
  return 'silent';
}
// ------------------------------------------------------------------ the fallen, and the Tomb's revenge
// Whoever of the Tomb's people dies, its master raises again a day or two later (this game's rule: in the story Ainz
// raises Shalltear with gold from the Treasury, volume 3). Whoever killed them is the Tomb's enemy from then on,
// and once the fallen is back and the Tomb has planned it, the fallen comes for them; each time after that it sends
// someone worse. Beating Shalltear counts as killing her.
export const REVENGE = [
  { who: 'shalltear', title: 'Shalltear Bloodfallen', units: [['shalltear', 100, 'shalltear_armor'], ['vampire_bride', 40], ['vampire_bride', 40]] },
  { who: 'albedo', title: 'Albedo', units: [['albedo', 100, 'albedo_armor'], ['death_knight', 35], ['death_knight', 35]] },
  { who: 'cocytus', title: 'Cocytus', units: [['cocytus', 100], ['death_knight', 35], ['death_knight', 35]] },
];
export const PLAN_HOURS = 12; // how long the Tomb plans after the fallen is back, before it comes for you
// who fell (an id of data/nazarick_folk.js), when, by whom: returns when they will be raised
export function fallen(S, id, now, rng = Math.random) {
  const N = naz(S), back = now + (24 + Math.floor(rng() * 25)) * HOUR;
  (N.fallen ||= {})[id] = { t: now, back };
  if (N.stance !== 'enemy') N.stance = 'enemy';
  N.heat = 100;
  const R = N.revenge;
  N.revenge = { n: R?.n || 0, at: Math.max(R?.at || 0, back + PLAN_HOURS * HOUR), first: R?.first || id };
  return back;
}
// (or under someone's control, rpg/mind.js: as gone from their floor as if they were)
export const isMinded = (S, id) => !!S.flags?.['mind.' + id];
// (or out on a piece of work with you: game/tombmission.js)
export const onMission = (S, id, now) => now < (S.flags?.['mission.' + id] || 0);
export const isFallen = (S, id, now) => { if (isMinded(S, id) || onMission(S, id, now)) return true; const f = naz(S).fallen?.[id]; return !!f && now < f.back; };
// Has Ainz armed his Floor Guardians with the guild's World Items yet (data/treasure.js GUARDIAN_ARMS)? He does when
// Shalltear's mind has been taken by one: after he has beaten and raised her (sim/director.js god_battle), or at once if
// it was you who took it (game/mindcontrol.js).
export const armed = (S) => !!S.flags?.['guardians.armed'] || (S.arcsDone?.god_battle != null && S.eventPending?.god_battle == null && (S.outcomes?.god_battle?.how ?? 'story') === 'story');
// Is this piece of the story's gear on them today? Not once it is yours, and the guild's World Items not before they are
// handed out. (Until then Mare's gauntlets are on Ainz.)
export const holdsNow = (S, mid, id) => !S.canonGot?.[rootOf(id)] && (GUARDIAN_ARMS[mid] === id ? armed(S) : mid === 'ainz' && id === GUARDIAN_ARMS.mare ? !armed(S) : true);
// who has it in the end, and whether they have it now
export const armsBearer = (id) => Object.keys(GUARDIAN_ARMS).find((k) => GUARDIAN_ARMS[k] === id) || null;
// those raised since last asked (each told once)
export function raised(S, now) {
  const out = [];
  for (const [id, f] of Object.entries(naz(S).fallen || {})) if (now >= f.back && !f.told) { f.told = true; out.push(id); }
  return out;
}
export const revengeDue = (S, now) => { const R = naz(S).revenge; return !!R && now >= R.at; };
// who comes this time: the one you killed first, then worse
export function revengeParty(S) {
  const R = naz(S).revenge, first = REVENGE.findIndex((x) => x.who === R.first);
  const at = Math.min(REVENGE.length - 1, Math.max(0, first) + R.n);
  return REVENGE.slice(at).find((x) => !isMinded(S, x.who)) || REVENGE.find((x) => !isMinded(S, x.who)) || REVENGE[at]; // (nobody under your control comes for you)
}
// you lived through it: the next comes in a few days
export function revengeSurvived(S, now) { const R = naz(S).revenge; R.n++; R.at = now + 3 * DAY; }
export { HOUR };
