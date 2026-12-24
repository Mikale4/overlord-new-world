// Journeys beyond the edges of the map, and what you can do in the cities there.
// Pure rules on the save state S; the game layer passes time, runs road battles and shows the city screen.
import { REGIONS } from '../data/regions.js';
import { ITEMS, rootOf } from '../data/items.js';
import { categoryOf } from '../sim/society.js';
import { regionClosed } from './careers.js';
import { OVERHAUL } from '../data/overhaul.js';
import { NEW_CITY_STOCK } from '../data/newgear.js';
import { citySetStock } from '../data/setplace.js';
import { MONSTERS } from '../data/monsters.js';
import { packSize, ambushK } from './difficulty.js';

const DAY = 86400;
const day = (t) => Math.floor(t / DAY);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Where the roads leave the map, and which lands they lead to.
export const EDGES = {
  edge_w: { dests: ['capital', 'holy'], r: 22 },
  edge_e: { dests: ['arwintar', 'argland'], r: 22 },
  edge_s: { dests: ['theocracy'], r: 22 },
  mountains: { dests: ['dwarves'], r: 45 },
};
export function edgeAt(places, x, z) {
  for (const [id, E] of Object.entries(EDGES)) { const P = places[id]; if (P && Math.hypot(P.x - x, P.z - z) < E.r) return id; }
  return null;
}
export const edgeOf = (dest) => Object.keys(EDGES).find((e) => EDGES[e].dests.includes(dest));

export const MODES = {
  coach: { name: 'Coach and escort', speed: 0.8, risk: 0.45, fare: 7, desc: 'Paid passage on a merchant company\'s coach, driven down the road itself with you on the bench: faster than walking, and its two guards make an ambush less likely and fight beside you if one comes.' },
  walk: { name: 'On foot', speed: 1, risk: 1, fare: 0, desc: 'Free, but slow, and you eat your own rations: one a day for each traveller.' },
};
export const NO_COACH = { dwarves: 'No coach goes up the mountain trails.' };

// What a journey costs and what stands in the way.
export function journeyQuote(S, dest, mode, ctx = {}) {
  const R = REGIONS[dest], M = MODES[mode], problems = [], warnings = [];
  const people = 1 + (ctx.party || 0);
  if (!R || !M) return { problems: ['Unknown destination.'], warnings };
  const why = regionClosed(S, dest, S.t);
  if (why) problems.push(why);
  if (R.humansOnly && ctx.race && ctx.race !== 'human') problems.push('The Theocracy turns back every non-human at its border posts, disguised or not.');
  if (mode === 'coach' && NO_COACH[dest]) problems.push(NO_COACH[dest]);
  if (S.abroad && S.abroad.region !== dest) problems.push('You are abroad already.');
  const days = Math.max(1, Math.round(R.days * M.speed));
  const fare = M.fare * days * people;
  const rations = mode === 'walk' ? days * people : 0;
  const have = (S.inv.find((x) => x.id === 'rations')?.n || 0);
  if (fare > S.coin) problems.push(`The fare is ${fare}c for ${people} ${people > 1 ? 'travellers' : 'traveller'}.`);
  if (rations && have < rations) warnings.push(`You have ${have} of the ${rations} rations you need. You will forage and arrive late, hungry and weak.`);
  const risk = clamp(R.danger * M.risk * ambushK(S) + (ctx.warDanger || 0), 0.02, 0.9); // (more or fewer ambushes by the world's difficulty: rpg/difficulty.js)
  return { dest, mode, days: days + (rations && have < rations ? Math.ceil((rations - have) / people / 2) : 0), fare, rations: Math.min(rations, have), short: Math.max(0, rations - have), risk, people, problems, warnings };
}
export function payJourney(S, q) {
  S.coin -= q.fare;
  if (q.rations) { const e = S.inv.find((x) => x.id === 'rations'); e.n -= q.rations; if (e.n <= 0) S.inv.splice(S.inv.indexOf(e), 1); }
}

// Who waits on the road.
const AMBUSH = {
  capital: [['bandit', 0], ['bandit', 0], ['bandit_archer', 0], ['mercenary', 1]],
  arwintar: [['skeleton_warrior', 0], ['skeleton', -1], ['skeleton_archer', 0], ['wraith', 2]],
  argland: [['troll', 2], ['ogre', 0], ['dire_wolf', -1]],
  theocracy: [['bandit', 0], ['dire_wolf', 0], ['dire_wolf', 0], ['bandit_archer', 0]],
  dwarves: [['quagoa', 0], ['quagoa', 0], ['quagoa', 1], ['quagoa_lord', 3]],
  holy: [['bandit', 0], ['bafolk_warrior', 0], ['bafolk_archer', 0], ['bafolk_warrior', 1]],
};
const AMBUSH_TEXT = {
  capital: 'Robbers on the West Road',
  arwintar: 'The dead of the Katze Plains',
  argland: 'Monsters in the eastern hills',
  theocracy: 'Ambush on the South Road',
  dwarves: 'Quagoa on the mountain trail',
  holy: 'Raiders on the road to the Holy Kingdom',
};
// S: the save, for the world's difficulty (one fewer or more of them: rpg/difficulty.js packSize)
export function ambushParty(dest, lvl, rng, S = null) {
  const list = AMBUSH[dest] || AMBUSH.capital, n = clamp(2 + Math.floor(rng() * 3), 2, list.length);
  const members = list.slice(0, n).map(([m, d]) => [m, clamp(Math.round(lvl + d), 2, 40)]);
  return { title: AMBUSH_TEXT[dest] || 'Ambush on the road', members: S ? packSize(S, members, { float: rng }, (m) => !!MONSTERS[m] && !MONSTERS[m].unique && !(MONSTERS[m].tags || []).includes('boss')) : members };
}

// ------------------------------------------------------------------ the cities
export const CITIES = {
  capital: {
    inn: 25, innName: 'The Rock Dragon\'s Tail', shop: ['wine', 'salt', 'cloth', 'fine_silk', 'book_history', 'tome_charm_person', 'tome_magic_shield', 'potion_healing', 'cloak', 'longsword_steel', 'chainmail_steel'],
    special: ['court', 'blackmarket'],
    rumours: [
      [0, 'The King is old and ill, and his two sons are already fighting over the throne.'],
      [0, 'The Eight Fingers own half the nobility. Drugs, slaves, gambling: they run it all from the shadows.'],
      [0, 'Princess Renner is called the Golden Princess. They say she is kind to commoners and far too clever for her own good.'],
      [0, 'The Blue Roses, an adamantite team, take on the jobs the nobles do not want spoken of.'],
      [60, 'Demons attacked the capital! A demon emperor called Jaldabaoth raised a wall of fire through the merchant district before Momon of E-Rantel drove him off.'],
      [165, 'Every family in the capital has lost someone at the Katze Plains. Nobody speaks the Sorcerer King\'s name aloud.'],
      [200, 'The demon Jaldabaoth is in the Holy Kingdom now, with an army of demi-humans. Better them than us, people say, and then look ashamed of it.'],
    ],
  },
  arwintar: {
    inn: 30, innName: 'The Singing Apple Pavilion', shop: ['fine_silk', 'glassware', 'steel_ingot', 'wine', 'tome_fireball', 'tome_haste', 'tome_lightning', 'tome_fly', 'scroll_fireball', 'mana_potion', 'potion_healing', 'longsword_mithril', 'chainshirt_mithril'],
    special: ['arena'],
    rumours: [
      [0, 'Emperor Jircniv Rune Farlord El Nix purged the old nobility and gave their lands to people who are actually competent. They call him the Bloody Emperor.'],
      [0, 'Fluder Paradyne, the Empire\'s court wizard, has lived for over two hundred years. He can cast sixth-tier magic. Nobody else alive can.'],
      [0, 'The arena pays well. Its champion is Go Gin, the Martial Lord, a war troll who knows the martial arts. Workers fight there between jobs.'],
      [0, 'Workers are adventurers without a guild: they take the jobs the guild will not, for anyone who pays.'],
      [0, 'Foresight drink at the Singing Apple between jobs: Hekkeran with his two swords, Imina, old Roberdyck the priest, and the girl, Arche, who can cast like an Academy master and sends every coin home.'],
      [88, 'A noble is hiring worker teams for a tomb nobody has explored, out in the Kingdom. Foresight took the job.'],
      [101, 'The worker teams a noble hired to explore a strange new tomb in the Kingdom never came back. Not one of them.'],
      [140, 'The Emperor has allied with a magic caster king called Ainz Ooal Gown. People say the Emperor has not slept well since.'],
      [183, 'The Emperor has asked the Sorcerer King to take the Empire as his vassal. The Empire answers to an undead king now, and nobody in Arwintar says it aloud.'],
      [239, 'The Sorcerer Kingdom has gone to war with the Re-Estize Kingdom. After what happened at Katze, nobody in Arwintar thinks the Kingdom can win it.'],
      [254, 'The Re-Estize Kingdom is gone. The Sorcerer King\'s army took its royal capital and destroyed it. Every year the Empire marched on that Kingdom, and in the end it was not the Empire that finished it.'],
    ],
  },
  theocracy: {
    inn: 20, innName: 'The Pilgrim\'s Rest', shop: ['spices', 'wine', 'holy_water', 'holy_symbol', 'vestments', 'holy_mace', 'scroll_healing', 'scroll_summon_angel', 'potion_healing', 'antidote', 'book_gods', 'tome_summon_angel_2', 'tome_holy_light_spell', 'tome_holy_ray', 'tome_anti_evil_protection', 'scroll_summon_angel_2', 'scroll_holy_light_spell', 'scroll_holy_ray'],
    special: ['temple'],
    rumours: [
      [0, 'The Theocracy holds back the tide of demi-human nations to the south and east. Humanity survives because the Theocracy fights.'],
      [0, 'The six Scriptures are the Theocracy\'s hidden blades. The Black Scripture is said to have heroes stronger than Gazef Stronoff.'],
      [0, 'Every six hundred years, the gods send someone. Or something.'],
      [20, 'The Sunlight Scripture went to the Kingdom to kill Gazef Stronoff. It never came back. Nobody here will say what happened.'],
      [90, 'Priests whisper about a vampire of terrible power in the Kingdom. A Scripture member was badly wounded fighting it.'],
      [255, 'The Re-Estize Kingdom has fallen, its royal capital destroyed by the undead king\'s army. The temples have never been so full.'],
    ],
  },
  dwarves: {
    inn: 15, innName: 'The Hammer and Keg', shop: ['iron_ingot', 'steel_ingot', 'mithril_ingot', 'dwarf_ale', 'mithril_ore', 'battleaxe_mithril', 'greataxe_mithril', 'mace_mithril', 'chainmail_mithril', 'banded_mithril', 'mithril_shield', 'pickaxe'],
    special: ['tunnels'],
    rumours: [
      [0, 'The old royal capital, Feo Berkana, was lost two hundred years ago. A frost dragon nests in the palace now.'],
      [0, 'Feo Raizo, the mining city to the south, stands empty. The quagoa grow bolder every year.'],
      [0, 'The Great Rift keeps Feo Jera safe from the west. Whoever holds the bridge fortress holds the way in.'],
      [0, 'There are no new runesmiths. The old ones die, and the craft dies with them.'],
      [0, 'Gondo Firebeard calls himself a rune developer. His father was a master runesmith; Gondo can\'t cut a rune to save his life, and drinks about it at the Hammer and Keg.'],
      [0, 'Food is short. Anyone who brings wheat and meat up the mountain can name their price.'],
      [256, 'Traders up from the lowlands say the Sorcerer King has destroyed a whole human kingdom, Re-Estize, royal capital and all.'],
    ],
  },
  argland: {
    inn: 30, innName: 'The Council Inn', shop: ['fine_silk', 'spices', 'gemstone', 'potion_greater', 'mana_potion', 'ring_mana', 'amulet_health', 'tome_fear', 'tome_invisibility'],
    special: ['council'],
    rumours: [
      [0, 'The Council State is ruled by a council of many races. Five dragon lords sit on it. The Platinum Dragon Lord is the strongest of them.'],
      [0, 'Every hundred years, beings from beyond this world appear. Some save it. Some nearly destroy it. The dragons watch for them.'],
      [0, 'Long ago, the Eight Greed Kings killed nearly every dragon lord. Their floating city still hangs in the southern desert.'],
      [120, 'A suit of white armour walks the roads, asking travellers about a white tomb in the Kingdom\'s grasslands.'],
      [256, 'The Re-Estize Kingdom has fallen to the Sorcerer King. The council has sat behind closed doors for days.'],
    ],
  },
  // Elmsport (this game's town). What its people say follows the story's war in the north (sim/director.js holy_*).
  holy: {
    inn: 22, innName: 'The Lantern and Anchor', shop: ['holy_water', 'holy_symbol', 'holy_mace', 'salt', 'potion_healing', 'mana_potion', 'antidote', 'kite_shield', 'longbow_steel', 'longbow_mithril', 'fullplate_steel', 'scroll_holy_light_spell', 'rations'],
    special: ['front'],
    rumours: [
      [0, 'The Great Wall runs the length of the eastern hills. Every family in the north has sent someone to stand on it.'],
      [0, 'The demi-human tribes of the Abelion Hills fight each other more than they fight us. Thank the gods for that.'],
      [0, 'The Holy Queen Calca is the first woman to wear the crown. Not every noble in the south likes it.'],
      [0, 'The paladins of the Holy Kingdom answer to Remedios Custodio, the Holy Knight Commander. Nobody in the Holy Kingdom is better with a sword, they say, and nobody worse at listening.'],
      [196, 'The Wall has fallen! A demon called Jaldabaoth led the hill tribes over it, all of them together. The north is burning.'],
      [198, 'Refugees from the north fill the harbour. They say the demi-humans hold the cities, and keep the people in camps.'],
      [205, 'The Holy Knight Commander has gone to the Sorcerer Kingdom to beg for help. To beg an undead king for help!'],
      [209, 'The Sorcerer King himself has come, with a single squire to attend him. A girl of the paladin order, with a hard stare.'],
      [220, 'They say the Sorcerer King fought the demon Jaldabaoth and fell. The paladins say good riddance. The ones he saved do not.'],
      [227, 'Jaldabaoth is dead! The Sorcerer King came back and destroyed him, and the hill tribes broke and ran. The north is free.'],
      [230, 'A squire called Neia Baraja preaches in the streets of the north: that the Sorcerer King is justice. People listen to her.'],
      [241, 'The Sorcerer King has gone to war with the Re-Estize Kingdom. Some here say the Holy Kingdom owes him its help. The paladins say it owes him nothing.'],
      [255, 'Word has come: the Re-Estize Kingdom is no more. The Sorcerer King\'s army destroyed its royal capital.'],
    ],
  },
};
export function rumoursAt(dest, now, rng) {
  const C = CITIES[dest], d = day(now);
  const ok = (C?.rumours || []).filter(([from]) => d >= from).map(([, t]) => t);
  const out = [];
  while (out.length < Math.min(3, ok.length)) { const t = ok[Math.floor(rng() * ok.length)]; if (!out.includes(t)) out.push(t); }
  return out;
}

// Foreign cities you can walk round (world/cities.js). The others are still a city screen.
// Elmsport's map (world/elmsport.js) opens with the class overhaul, whose mentors live there; until then it is a menu.
export const CITY_MAPS = { arwintar: true, capital: true, theocracy: true, argland: true, dwarves: true, ...(OVERHAUL ? { holy: true } : {}) };
// In a city you walk, the market is split between the people who keep it: each venue sells its own goods and
// buys only what it deals in (buys: null takes anything, at the city's prices).
export const CITY_SHOPS = {
  arwintar: {
    market: { name: 'The plaza market', sells: ['fine_silk', 'glassware', 'wine', 'steel_ingot', 'potion_healing'], buys: null },
    academy: { name: 'The Imperial Magic Academy', sells: ['tome_fireball', 'tome_haste', 'tome_lightning', 'tome_fly', 'scroll_fireball', 'mana_potion', 'tome_thunderball', 'tome_iceball', 'tome_electrosphere', 'tome_dimensional_move', 'tome_silence', 'tome_message', 'tome_charm_species', 'tome_summon_undead_4', 'scroll_thunderball', 'scroll_iceball'], buys: ['magic', 'potion'] },
    armoury: { name: 'The Imperial Armoury', sells: ['longsword_steel', 'chainmail_steel', 'longsword_mithril', 'chainshirt_mithril', 'steel_ingot'], buys: ['weapon', 'armor', 'ore'] },
  },
  capital: {
    market: { name: 'The plaza market', sells: ['wine', 'salt', 'cloth', 'fine_silk', 'spices', 'cloak'], buys: null },
    smith: { name: 'The smith on the East Road', sells: ['longsword_steel', 'shortsword_steel', 'spear_steel', 'mace_steel', 'chainmail_steel'], buys: ['weapon', 'armor', 'ore'] },
    books: { name: 'The Magic Guild', sells: ['book_history', 'book_gods', 'tome_charm_person', 'tome_magic_shield', 'tome_sleep', 'scroll_magic_arrow', 'scroll_healing'], buys: ['magic'] },
    apothecary: { name: 'The apothecary on the East Road', sells: ['potion_minor', 'potion_healing', 'antidote', 'mana_potion'], buys: ['potion', 'herb'] },
  },
};
CITY_SHOPS.dwarves = {
  market: { name: 'The market', sells: ['dwarf_ale', 'iron_ingot', 'steel_ingot', 'mithril_ingot', 'mithril_ore', 'pickaxe', 'cloth'], buys: null },
  smith: { name: 'The master smith\'s forge', sells: ['battleaxe_mithril', 'greataxe_mithril', 'mace_mithril', 'chainmail_mithril', 'banded_mithril', 'mithril_shield'], buys: ['weapon', 'armor', 'ore'] },
};
CITY_SHOPS.argland = {
  market: { name: 'The market square', sells: ['fine_silk', 'spices', 'gemstone', 'cloth', 'wine', 'rations'], buys: null },
  arcana: { name: 'The arcanists\' house', sells: ['potion_healing', 'potion_greater', 'mana_potion', 'ring_mana', 'amulet_health', 'tome_fear', 'tome_invisibility'], buys: ['magic', 'potion'] },
};
CITY_SHOPS.holy = {
  market: { name: 'The market square', sells: ['salt', 'cloth', 'rations', 'potion_healing', 'mana_potion', 'antidote', 'longbow_steel'], buys: null },
  order: { name: 'The Paladin Order\'s stores', sells: ['holy_water', 'holy_symbol', 'holy_mace', 'kite_shield', 'longbow_mithril', 'fullplate_steel', 'scroll_holy_light_spell'], buys: ['weapon', 'armor'] },
};
CITY_SHOPS.theocracy = {
  market: { name: 'The market square', sells: ['spices', 'wine', 'cloth', 'potion_healing', 'antidote', 'rations'], buys: null },
  relics: { name: 'The sacristy of the Cathedral', sells: ['holy_water', 'holy_symbol', 'vestments', 'holy_mace', 'scroll_healing', 'scroll_summon_angel', 'scroll_summon_angel_2', 'scroll_holy_light_spell', 'scroll_holy_ray', 'book_gods', 'tome_summon_angel_2', 'tome_holy_light_spell', 'tome_holy_ray', 'tome_anti_evil_protection'], buys: ['magic'] },
};
// The Temple of the Four in the capital heals for an offering, each traveller in the party; it turns away those
// whose deeds it has heard of. In the north of the Holy Kingdom (world/roble.js) the liberation army's field priest
// does the same in her hospital tent (this game's), for less, and turns away only the worst.
export const TEMPLE_HEAL = {
  capital: { each: 40, minKarma: -100 },
  holy: { each: 20, minKarma: -250, title: 'The field hospital', text: 'The liberation army\'s field hospital: cots under canvas, and a priest of the Holy Kingdom who heals anyone who comes in from the fighting, for what they can give,' },
};
// The north of the Holy Kingdom: the stores of the Wall's garrison before the war, and the liberation army's
// quartermaster during it (sim/cityfolk.js buildNorthRoster): arms, armour and what keeps soldiers alive.
CITY_SHOPS.holy = {
  quartermaster: { name: 'The quartermaster\'s stores', sells: ['potion_minor', 'potion_healing', 'antidote', 'rations', 'holy_water', 'spear_steel', 'longsword_steel', 'mace_steel', 'chainmail_steel', 'kite_shield', 'shortbow'], buys: ['weapon', 'armor'] },
};
if (OVERHAUL) for (const [c, S] of Object.entries(NEW_CITY_STOCK)) for (const [k, ids] of Object.entries(S)) CITY_SHOPS[c][k].sells.push(...ids); // the new weapon kinds (data/newgear.js)
// Market abroad: the city's own goods are cheap; what it wants sells high.
export function cityStock(dest, shop = null, day = null) {
  const R = REGIONS[dest], C = CITIES[dest], V = shop && CITY_SHOPS[dest]?.[shop];
  return [...((V ? V.sells : C?.shop) || []), ...(OVERHAUL && day != null ? citySetStock(dest, shop, day) : [])].filter((id) => ITEMS[id]).map((id) => ({ id, price: Math.max(1, Math.round(ITEMS[id].value * (R.sells[id] || 1.05))) }));
}
export function citySellPrice(dest, id, shop = null) {
  const R = REGIONS[dest], it = ITEMS[id], V = shop && CITY_SHOPS[dest]?.[shop];
  if (!R || !it || it.type === 'quest') return 0;
  if (V && V.buys && !V.buys.includes(categoryOf(it))) return 0;
  const w = R.wants[categoryOf(it)] || 1, cheap = R.sells[id] ? 0.6 : 1;
  return Math.max(0, Math.round(it.value * (it.type === 'material' ? 0.8 : 0.4) * w * cheap));
}

// The Imperial Arena itself, and the other arenas, are rpg/arena.js.

// The dwarves pay a bounty for every quagoa band driven out of the tunnels.
export function tunnelFight(lvl) {
  const L = clamp(Math.round(lvl), 4, 30);
  return { members: [['quagoa', L], ['quagoa', L], ['quagoa', L + 1], ['quagoa_lord', L + 3]], bounty: 120 + 20 * L };
}
// The Holy Kingdom's front (this game's): which fight it is follows the story. Before Jaldabaoth, volunteers ride
// north to the Great Wall against the war bands that come over it; while his army holds the north, the liberation
// army fights its camps, harder and better paid; after, the last bands are hunted in the hills.
export function frontPhase(S) { return S.flags?.['holy.freed'] ? 'after' : S.flags?.['holy.war'] ? 'war' : 'watch'; }
export function frontFight(S, lvl) {
  const phase = frontPhase(S), L = clamp(Math.round(lvl), 6, 40);
  const members = phase === 'war' ? [['bafolk_warrior', L], ['bafolk_warrior', L], ['bafolk_archer', L], ['bafolk_shaman', L + 1], ['bafolk_chief', L + 3]]
    : phase === 'after' ? [['bafolk_warrior', L - 1], ['bafolk_archer', L - 1], ['bafolk_warrior', L]]
      : [['bafolk_warrior', L], ['bafolk_archer', L], ['bafolk_warrior', L], ['bafolk_chief', L + 2]];
  const base = phase === 'war' ? 220 + 30 * L : phase === 'after' ? 90 + 15 * L : 140 + 18 * L;
  return { phase, members, bounty: Math.round(base * (S.flags?.['holy.asked'] ? 1.25 : 1)) };
}
export const FRONT_TEXT = {
  watch: { tab: 'The Great Wall', go: 'Ride north to the Wall', title: 'A sortie from the Great Wall',
    about: 'Volunteers ride north from Elmsport to the Great Wall, where the garrisons pay for every war band of the hill tribes driven back over it.' },
  war: { tab: 'The liberation army', go: 'March with the liberation army', title: 'The liberation army',
    about: 'Jaldabaoth\'s army of the hill tribes holds the north. What is left of the paladins and the priests gathers anyone who can fight to break its camps and free the people kept in them.' },
  after: { tab: 'The hills', go: 'Hunt in the hills', title: 'The last war bands',
    about: 'With Jaldabaoth gone, his army broke apart. Its last bands hide in the hills of the north, and the towns pay to be rid of them.' },
};
// The royal court, and the Emperor's: audiences in their throne rooms are rpg/court.js and game/court.js.
export const BLACKMARKET = ['cloak_shadow', 'dark_salve', 'unholy_water', 'dark_symbol', 'smoke_pellet', 'lockpick', 'tome_negative_energy', 'tome_touch_of_undeath', 'stiletto_clem', 'sealing_crystal'].filter((id) => ITEMS[id] && id !== 'stiletto_clem');

// ---------------------------------------------------------------- Teleportation (5th tier)
// The spell takes the caster and everyone following them to a place the player has stood in themselves,
// or to their own house or guild base. It does not reach beyond the borderlands, and some places refuse it.
export const TELEPORT = {
  mp: 30, minutes: 5,
  barred: { tomb: 'The Tomb\'s wards turn the spell aside.', edge: 'A road out of the land, not a place.', lake: 'Open water: nowhere to stand.' },
};
// Named places the party can teleport to now: [{ id, name, x, z, near? }], nearest first; places closer
// than `minDist` (where you already are) are left out.
export function teleportPlaces(S, places, pos, buildings = {}, minDist = 24) {
  const out = [];
  for (const [id, P] of Object.entries(places)) {
    // the Tomb's wards let the guild ring's bearer through (data/canon_gear.js ring_aog)
    const ring = P.kind === 'tomb' && ['acc1', 'acc2'].some((k) => rootOf(S.player?.equip?.[k]) === 'ring_aog');
    if (!S.visited?.[id] || (TELEPORT.barred[P.kind] && !ring)) continue;
    out.push({ id, name: P.trueName && S.flags?.['ainz.met'] ? P.trueName : P.name, x: P.x, z: P.z });
  }
  const own = [[S.house, 'Your house']];
  if (S.guild?.base && S.guild.base !== S.house) own.push([S.guild.base, `${S.guild.name || 'Your guild'}'s base`]);
  else if (S.guild?.base) own[0][1] = 'Your house (guild base)';
  for (const [bid, name] of own) {
    const b = bid && buildings[bid];
    if (b?.door) out.push({ id: 'b:' + bid, name, x: b.door.x, z: b.door.z, near: b.door.y });
  }
  for (const d of out) d.dist = Math.round(Math.hypot(d.x - pos.x, d.z - pos.z));
  return out.filter((d) => d.dist >= minDist).sort((a, b) => a.dist - b.dist);
}
// Open ground to arrive on near (cx, cz): standable, dry, and with open sky above (not inside a building
// or under a roof). With `near` (a door's height) the cell nearest that height is taken, roof or not, as a
// doorstep is outside already. Searches outward in rings; null when there is nowhere to stand.
export function landingSpot(world, cx, cz, ground, near = null, R = 24) {
  cx = Math.floor(cx); cz = Math.floor(cz);
  const ok = (x, z) => {
    const y = world.surfaceY(x, z, near ?? Math.round(ground(x, z)) + 1, 3, 4);
    if (y == null || world.isWater(x, y, z) || world.isWater(x, y - 1, z)) return null;
    if (near == null) for (let k = 2; k < 14; k++) if (world.isSolid(x, y + k, z)) return null;
    return y;
  };
  for (let r = 0; r <= R; r++) for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
    const y = ok(cx + dx, cz + dz);
    if (y != null) return { x: cx + dx, y, z: cz + dz };
  }
  return null;
}
