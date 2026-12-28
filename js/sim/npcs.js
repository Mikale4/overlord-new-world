// The people of the region: canon characters and ordinary residents, each with a home, a job,
// a daily routine, a faction, and a memory of how the player has treated them.
import { RNG, hashStr, clamp } from '../core/math.js';
import { PLACES } from '../world/geo.js';
import { applyTailors } from '../rpg/tailor.js';
import { applyBarbers } from '../rpg/barber.js';
import { mentorFolk, mentorRoutine } from './mentorfolk.js';

const FIRST_M = ['Hans', 'Otto', 'Jorg', 'Bruno', 'Konrad', 'Ernst', 'Gustav', 'Erich', 'Dietrich', 'Tomas', 'Lukas', 'Matthias', 'Rolf', 'Karl', 'Willem', 'Anton', 'Berthold', 'Falk', 'Gerd', 'Heinz', 'Ivo', 'Jost', 'Kaspar', 'Lorenz', 'Moritz', 'Nils', 'Oskar', 'Pieter', 'Ruprecht', 'Sepp', 'Ulf', 'Veit', 'Walther', 'Aldo', 'Brann', 'Cedric', 'Dorn', 'Egon'];
const FIRST_F = ['Greta', 'Mila', 'Klara', 'Anna', 'Lena', 'Ilse', 'Marta', 'Hilde', 'Rosa', 'Sofie', 'Agnes', 'Berta', 'Frieda', 'Elsa', 'Ida', 'Johanna', 'Liesel', 'Margit', 'Nora', 'Odile', 'Paula', 'Resi', 'Selma', 'Thea', 'Ursel', 'Vera', 'Wilma', 'Adela', 'Britt', 'Cilla', 'Dora', 'Edda', 'Fenna'];
const FAMILY = ['Baum', 'Feld', 'Stein', 'Holz', 'Brunn', 'Weber', 'Kessler', 'Mahler', 'Rudel', 'Vogt', 'Hagen', 'Lind', 'Moor', 'Rast', 'Talmann', 'Wend', 'Asch', 'Brenner', 'Dahl', 'Eck', 'Furt', 'Graf', 'Heck', 'Kranz', 'Lohr', 'Rieder', 'Sattler', 'Unger', 'Zell'];

// Where someone works: 'building:key', or nothing. Hellsing keeps the case he is on in the same field (sim/hellsing.js), and
// that is no place: always read it through this. (The map and the minimap took his case for a building, and broke.)
export const workOf = (n) => (typeof n?.work === 'string' ? n.work : '');

export const ROLE_INFO = {
  farmer: { title: 'Farmer', sched: 'farmer', lvl: [1, 2] },
  villager: { title: 'Villager', sched: 'villager', lvl: [1, 2] },
  mentor: { title: 'Mentor', sched: 'mentor', lvl: [20, 40] }, // who teaches a class (sim/mentorfolk.js)
  child: { title: 'Child', sched: 'child', lvl: [1, 1] },
  chief: { title: 'Village Chief', sched: 'villager', lvl: [2, 3] },
  shopkeeper: { title: 'Shopkeeper', sched: 'shop', lvl: [1, 3] },
  innkeeper: { title: 'Innkeeper', sched: 'inn', lvl: [3, 8] },
  barmaid: { title: 'Server', sched: 'inn', lvl: [1, 2] },
  smith: { title: 'Blacksmith', sched: 'shop', lvl: [3, 6] },
  apothecary: { title: 'Apothecary', sched: 'shop', lvl: [4, 10] },
  guildmaster: { title: 'Guildmaster', sched: 'official', lvl: [20, 28] },
  receptionist: { title: 'Guild Receptionist', sched: 'shop', lvl: [2, 4] },
  guard: { title: 'Guard', sched: 'guard', lvl: [6, 10] },
  captain: { title: 'Guard Captain', sched: 'guard', lvl: [12, 16] },
  priest: { title: 'Priest', sched: 'temple', lvl: [5, 10] },
  mage: { title: 'Magic Caster', sched: 'shop', lvl: [8, 14] },
  mayor: { title: 'Mayor', sched: 'official', lvl: [3, 5] },
  clerk: { title: 'Clerk', sched: 'official', lvl: [1, 3] },
  merchant: { title: 'Merchant', sched: 'stall', lvl: [1, 4] },
  stablemaster: { title: 'Stablemaster', sched: 'shop', lvl: [2, 4] },
  laborer: { title: 'Labourer', sched: 'laborer', lvl: [1, 3] },
  thug: { title: 'Ruffian', sched: 'thug', lvl: [3, 6] },
  beggar: { title: 'Beggar', sched: 'beggar', lvl: [1, 1] },
  adventurer: { title: 'Adventurer', sched: 'adventurer', lvl: [2, 10] },
  mercenary: { title: 'Sellsword', sched: 'tavern', lvl: [2, 7] },
  traveler: { title: 'Traveller', sched: 'tavern', lvl: [1, 4] },
  lizardman: { title: 'Lizardman', sched: 'lizard', lvl: [4, 9] },
  goblin_ally: { title: 'Goblin of Carne', sched: 'carne_goblin', lvl: [6, 10] },
  undead_guard: { title: 'Death Knight', sched: 'guard', lvl: [35, 35] },
  hero: { title: '', sched: 'special', lvl: [1, 1] },
  tenant: { title: 'Tenant', sched: 'tenant', lvl: [1, 3] }, // the people of your land (rpg/tenants.js)
};

// Canon characters and named regulars. place/home/role/look/extras. `appears`/`leaves` reference story flags.
const NAMED = [
  // Carne Village
  { id: 'enri', name: 'Enri Emmot', sex: 'f', role: 'farmer', place: 'carne', home: 'carne_emmot', bed: 0, look: { hair: 0x8a5a2a, hairStyle: 2, shirt: 0x8a6a4a }, canon: true, lvl: 2,
    bio: 'A hardworking farm girl who looks after her little sister.', traits: ['brave', 'kind'] },
  { id: 'nemu', name: 'Nemu Emmot', sex: 'f', role: 'child', place: 'carne', home: 'carne_emmot', bed: 0, look: { hair: 0x8a5a2a, hairStyle: 1, scale: 0.65 }, canon: true },
  { id: 'emmot_father', name: 'Tomas Emmot', sex: 'm', role: 'farmer', place: 'carne', home: 'carne_h7', bed: 0, canon: true, diesIn: 'carne_raid', bio: 'Enri\'s father.' },
  { id: 'emmot_mother', name: 'Margit Emmot', sex: 'f', role: 'farmer', place: 'carne', home: 'carne_h7', bed: 0, canon: true, diesIn: 'carne_raid', bio: 'Enri\'s mother.' },
  { id: 'carne_chief', name: 'Village Chief', sex: 'm', role: 'chief', place: 'carne', home: 'carne_chief', bed: 0, look: { hair: 0x9a9a9a, beard: true }, canon: true },
  { id: 'carne_chief_wife', name: 'Chief\'s Wife', sex: 'f', role: 'villager', place: 'carne', home: 'carne_chief', bed: 1, look: { hair: 0x8a8a8a }, canon: true },
  { id: 'carne_store', name: 'Moritz Holz', sex: 'm', role: 'shopkeeper', place: 'carne', home: 'carne_store', shop: 'village', lvl: 2 },
  // E-Rantel officials and guilds
  { id: 'ainzach', name: 'Pluton Ainzach', sex: 'm', role: 'guildmaster', place: 'erantel', home: 'er_guild', work: 'er_guild:master', look: { hair: 0x5a4a3a, beard: true, armor: 'cloth', shirt: 0x3a3a5a }, canon: true, lvl: 25,
    bio: 'Guildmaster of the E-Rantel Adventurers\' Guild. A former orichalcum-ranked adventurer.' },
  { id: 'guild_clerk', name: 'Guild Receptionist', sex: 'f', role: 'receptionist', place: 'erantel', home: 'er_house_14', work: 'er_guild:work', look: { hair: 0xc8a050, hairStyle: 2, shirt: 0x3a4a6a } },
  { id: 'panasolei', name: 'Panasolei Gruze Day Lettenmaier', sex: 'm', role: 'mayor', place: 'erantel', home: 'er_hall', work: 'er_hall:work', look: { shirt: 0x7a2a3a, scale: 1.05, bulky: true }, canon: true, lvl: 4,
    bio: 'Mayor of E-Rantel. Snorts like a pig and is far sharper than he lets on.' },
  { id: 'theo', name: 'Theo Rakheshir', sex: 'm', role: 'mage', place: 'erantel', home: 'er_magicguild', work: 'er_magicguild:work', shop: 'magic', look: { armor: 'robe', armorCol: 0x3a2a5a, hair: 0xb0b0b0, beard: true }, canon: true, lvl: 14,
    bio: 'Guildmaster of the E-Rantel Magician Guild. A third-tier caster.' },
  { id: 'lizzie', name: 'Lizzie Bareare', sex: 'f', role: 'apothecary', place: 'erantel', home: 'er_bareare', bed: 0, work: 'er_bareare:work', shop: 'alchemy', look: { hair: 0xd8d8d8, hairStyle: 0, armor: 'robe', armorCol: 0x4a5a4a }, canon: true, lvl: 14,
    bio: 'The finest apothecary in E-Rantel, and a capable magic caster. Fiercely protective of her grandson.' },
  { id: 'nfirea', name: 'Nfirea Bareare', sex: 'm', role: 'apothecary', place: 'erantel', home: 'er_bareare', bed: 0, work: 'er_bareare:work', look: { hair: 0xc8a050, hairStyle: 3, armor: 'robe', armorCol: 0x5a6a5a }, canon: true, lvl: 6,
    bio: 'A gifted young pharmacist whose talent lets him use any magic item. He visits Carne Village for herbs and, it is said, for Enri.' },
  { id: 'brita', name: 'Brita', sex: 'f', role: 'adventurer', place: 'erantel', home: 'er_inn_copper', work: 'er_inn_copper:spot', look: { hair: 0xb83a1a, hairStyle: 1, armor: 'chain' }, canon: true, lvl: 6, plate: 'iron',
    recruit: { cls: 'fighter', lvl: 4, aff: 25, wage: 0, equip: { main: 'longsword_iron', body: 'chainshirt_iron' } }, bio: 'An iron-plate adventurer with red hair and a temper.' },
  { id: 'innkeeper_copper', name: 'The Innkeeper', sex: 'm', role: 'innkeeper', place: 'erantel', home: 'er_inn_copper', bed: 0, work: 'er_inn_copper:work', shop: 'inn_cheap', look: { hair: 0x000000, noHair: true, shirt: 0x6a5a48, apron: true, bulky: true }, lvl: 14,
    bio: 'A scarred former adventurer who runs the cheapest inn in town. He has no patience for fools.' },
  { id: 'innkeeper_gold', name: 'Sebastian Rieder', sex: 'm', role: 'innkeeper', place: 'erantel', home: 'er_inn_silver', bed: 0, work: 'er_inn_silver:work', shop: 'inn_fine', look: { hair: 0x3a2a1a, shirt: 0xe0dcd0 }, lvl: 3,
    bio: 'Proprietor of the Shining Golden Pavilion, the finest inn in E-Rantel.' },
  { id: 'smith_er', name: 'Gerd Brenner', sex: 'm', role: 'smith', place: 'erantel', home: 'er_smithy', bed: 0, work: 'er_smithy:work', shop: 'smith', look: { apron: true, beard: true, bulky: true }, lvl: 6 },
  // `late`: added to the world after the first saves were made; a loaded save gains them (game/game.js load)
  { id: 'stable_er', name: 'Hedda Lutz', sex: 'f', role: 'stablemaster', place: 'erantel', home: 'er_stable', bed: 0, work: 'er_stable:work', look: { hair: 0x7a5a32, hairStyle: 1, shirt: 0x5a6a3a, apron: true }, lvl: 3, late: true,
    bio: 'Keeps the stable outside the north gate, sells horses and runs the Borderland Post coach.' },
  { id: 'general_er', name: 'Odile Kranz', sex: 'f', role: 'shopkeeper', place: 'erantel', home: 'er_general', bed: 0, work: 'er_general:work', shop: 'general' },
  { id: 'armory_er', name: 'Falk Sattler', sex: 'm', role: 'shopkeeper', place: 'erantel', home: 'er_armory', bed: 0, work: 'er_armory:work', shop: 'armor', lvl: 5 },
  { id: 'priest_er', name: 'Father Anselm', sex: 'm', role: 'priest', place: 'erantel', home: 'er_temple', bed: 0, work: 'er_temple:work', shop: 'temple', look: { armor: 'priest' }, lvl: 9 },
  { id: 'guard_captain', name: 'Captain Ruprecht Vogt', sex: 'm', role: 'captain', place: 'erantel', home: 'er_barracks_n', bed: 0, look: { armor: 'plate', helm: 'none', cape: 0x8a2a2a }, lvl: 14 },
  { id: 'den_boss', name: 'Kaspar the Knife', sex: 'm', role: 'thug', place: 'erantel', home: 'er_den', bed: 0, work: 'er_den:work', shop: 'fence', look: { armor: 'leather', helm: 'hood', armorCol: 0x2a2a2a }, lvl: 9,
    bio: 'Runs the den near the east wall. Buys what others won\'t ask about.' },
  // The Swords of Darkness (silver plate)
  { id: 'peter', name: 'Peter Mork', sex: 'm', role: 'adventurer', place: 'erantel', home: 'er_inn_copper', work: 'er_inn_copper:spot', team: 'swords', look: { armor: 'chain', hair: 0x5a3a1a, shield: true }, canon: true, lvl: 9, plate: 'silver', bio: 'Leader of the Swords of Darkness, a silver-plate team.' },
  { id: 'lukrut', name: 'Lukrut Volve', sex: 'm', role: 'adventurer', place: 'erantel', home: 'er_inn_copper', work: 'er_inn_copper:spot', team: 'swords', look: { armor: 'leather', hair: 0xc8a050 }, canon: true, lvl: 8, plate: 'silver', bio: 'Ranger of the Swords of Darkness. Flirts with anyone.' },
  { id: 'ninya', name: 'Ninya', sex: 'm', role: 'adventurer', place: 'erantel', home: 'er_inn_copper', work: 'er_inn_copper:spot', team: 'swords', look: { armor: 'robe', armorCol: 0x3a4a3a, hair: 0x3a2a1a }, canon: true, lvl: 8, plate: 'silver', bio: 'The team\'s arcane caster, called "The Spellcaster". A talented youth with a hidden past.' },
  { id: 'dyne', name: 'Dyne Woodwonder', sex: 'm', role: 'adventurer', place: 'erantel', home: 'er_inn_copper', work: 'er_inn_copper:spot', team: 'swords', look: { armor: 'hide', beard: true, bulky: true }, canon: true, lvl: 8, plate: 'silver', bio: 'The team\'s druid. Speaks formally and loves nature.' },
  // E-Rantel's mithril teams
  { id: 'igvarge', name: 'Igvarge', sex: 'm', role: 'adventurer', place: 'erantel', home: 'er_inn_silver', work: 'er_inn_silver:spot', team: 'kralgra', look: { armor: 'plate', hair: 0x2a2a2a }, canon: true, lvl: 22, plate: 'mithril', bio: 'Leader of the mithril team Kralgra. Proud, and contemptuous of upstarts.' },
  { id: 'moknach', name: 'Moknach', sex: 'm', role: 'adventurer', place: 'erantel', home: 'er_inn_silver', work: 'er_inn_silver:spot', team: 'rainbow', look: { armor: 'chain', hair: 0x8a6a3a }, canon: true, lvl: 21, plate: 'mithril', bio: 'Leader of the mithril team Rainbow.' },
  { id: 'belliba', name: 'Belliba', sex: 'm', role: 'adventurer', place: 'erantel', home: 'er_inn_silver', work: 'er_inn_silver:spot', team: 'heavenwolf', look: { armor: 'leather', hair: 0x4a3a2a }, canon: true, lvl: 21, plate: 'mithril', bio: 'Leader of the mithril team Heavenly Wolf.' },
  // Hirelings
  { id: 'merc_jost', name: 'Jost Unger', sex: 'm', role: 'mercenary', place: 'erantel', home: 'er_inn_copper', work: 'er_inn_copper:spot', look: { armor: 'leather' }, lvl: 3, recruit: { cls: 'warrior', lvl: 3, aff: -100, wage: 40, equip: { main: 'battleaxe_iron', body: 'hide_armor' } } },
  { id: 'merc_selma', name: 'Selma Asch', sex: 'f', role: 'mercenary', place: 'erantel', home: 'er_inn_copper', work: 'er_inn_copper:spot', look: { armor: 'leather', hairStyle: 1 }, lvl: 3, recruit: { cls: 'ranger', lvl: 3, aff: -100, wage: 45, equip: { main: 'shortbow', body: 'leather_armor' } } },
  { id: 'merc_ivo', name: 'Brother Ivo', sex: 'm', role: 'mercenary', place: 'erantel', home: 'er_inn_copper', work: 'er_inn_copper:spot', look: { armor: 'priest' }, lvl: 3, recruit: { cls: 'cleric', lvl: 3, aff: -100, wage: 60, equip: { main: 'mace_iron', body: 'vestments' } } },
  { id: 'merc_cilla', name: 'Cilla Furt', sex: 'f', role: 'adventurer', place: 'erantel', home: 'er_inn_copper', work: 'er_inn_copper:spot', look: { armor: 'robe', armorCol: 0x5a2a5a }, lvl: 2, plate: 'copper', recruit: { cls: 'mage', lvl: 2, aff: 10, wage: 0, equip: { main: 'staff_oak', body: 'robe' } } },
  { id: 'merc_dorn', name: 'Dorn', sex: 'm', race: 'dwarf', role: 'mercenary', place: 'erantel', home: 'er_inn_copper', work: 'er_inn_copper:spot', look: { armor: 'chain' }, lvl: 5, recruit: { cls: 'fighter', lvl: 5, aff: -100, wage: 90, equip: { main: 'mace_steel', body: 'chainshirt_iron', off: 'iron_shield' } } },
  // Waystation
  { id: 'way_keeper', name: 'Hilde Rast', sex: 'f', role: 'innkeeper', place: 'waystation', home: 'way_inn', bed: 0, work: 'way_inn:work', shop: 'inn_road', lvl: 3 },
  // Hollin
  { id: 'hollin_elder', name: 'Old Wend', sex: 'm', role: 'chief', place: 'hollin', home: 'hollin_h1', bed: 0, look: { beard: true, hair: 0xb0b0b0 }, diesIn: 'hollin_raid' },
  { id: 'hollin_trader', name: 'Paula Lind', sex: 'f', role: 'shopkeeper', place: 'hollin', home: 'hollin_h0', bed: 0, work: 'hollin_h0:work', shop: 'village', diesIn: 'hollin_raid' },
  // Story characters who appear and leave as the timeline unfolds (all start away).
  { id: 'ainz', name: 'Ainz Ooal Gown', sex: 'm', race: 'skeleton', role: 'hero', place: 'carne', preset: 'ainz', away: true, canon: true, lvl: 100, unique: true, fearAura: true,
    bio: 'A masked magic caster in a dark robe who saved Carne Village. He says he is a traveller. His gauntleted hands never come out of their sleeves.' },
  { id: 'gazef', name: 'Gazef Stronoff', sex: 'm', role: 'hero', place: 'carne', preset: 'gazef', away: true, canon: true, lvl: 32,
    bio: 'Warrior-Captain of the Re-Estize Kingdom, the strongest warrior in the surrounding nations. A commoner by birth, loyal to the King.' },
  { id: 'gazef_soldier_0', name: 'Royal Soldier', sex: 'm', role: 'hero', place: 'carne', preset: 'soldier', away: true, lvl: 8 },
  { id: 'gazef_soldier_1', name: 'Royal Soldier', sex: 'm', role: 'hero', place: 'carne', preset: 'soldier', away: true, lvl: 8 },
  { id: 'gazef_soldier_2', name: 'Royal Soldier', sex: 'm', role: 'hero', place: 'carne', preset: 'soldier', away: true, lvl: 8 },
  { id: 'gazef_soldier_3', name: 'Royal Soldier', sex: 'm', role: 'hero', place: 'carne', preset: 'soldier', away: true, lvl: 8 },
  { id: 'momon', name: 'Momon', sex: 'm', role: 'adventurer', place: 'erantel', home: 'er_inn_copper', work: 'er_inn_copper:spot', preset: 'momon', away: true, canon: true, lvl: 100, plate: 'copper', unique: true,
    bio: 'A warrior in jet-black full plate who carries two greatswords as if they were sticks. Polite, reserved, and impossibly strong.' },
  { id: 'nabe', name: 'Nabe', sex: 'f', role: 'adventurer', place: 'erantel', home: 'er_inn_copper', work: 'er_inn_copper:spot', preset: 'nabe', away: true, canon: true, lvl: 60, plate: 'copper', unique: true,
    bio: 'Momon\'s companion: a strikingly beautiful magic caster with black hair who treats almost everyone with open contempt.' },
  { id: 'lupusregina', name: 'Lupusregina Beta', sex: 'f', race: 'human', role: 'hero', place: 'carne', preset: 'lupusregina', away: true, canon: true, lvl: 59, unique: true,
    bio: 'A cheerful maid with red braids who visits Carne Village to "keep an eye on things". Her smile never quite reaches her eyes. She is one of the Pleiades of the Great Tomb of Nazarick.' },
  { id: 'carne_goblin_0', name: 'Jugem', sex: 'm', race: 'goblin', role: 'goblin_ally', place: 'carne', home: 'carne_barn', preset: 'hobgoblin', away: true, canon: true, lvl: 10, bio: 'Leader of the goblin troop that serves Enri Emmot.' },
  { id: 'carne_goblin_1', name: 'Kaijali', sex: 'm', race: 'goblin', role: 'goblin_ally', place: 'carne', home: 'carne_barn', preset: 'goblin_shaman', away: true, canon: true, lvl: 8, bio: 'The goblin troop\'s cleric.' },
  { id: 'carne_goblin_2', name: 'Goblin Archer', sex: 'm', race: 'goblin', role: 'goblin_ally', place: 'carne', home: 'carne_barn', preset: 'goblin_archer', away: true, lvl: 8 },
  { id: 'carne_goblin_3', name: 'Goblin Warrior', sex: 'm', race: 'goblin', role: 'goblin_ally', place: 'carne', home: 'carne_barn', preset: 'hobgoblin', away: true, lvl: 8 },
  // the Goblin General's army that stays at Carne after the Third Battle (sim/director.js carne_third): its strategist
  // (the story's) and two of its soldiers, who stand for the rest of it (this game's)
  { id: 'carne_goblin_4', name: 'Goblin Strategist', sex: 'm', race: 'goblin', role: 'goblin_ally', place: 'carne', home: 'carne_barn', preset: 'goblin_mage', away: true, canon: true, lvl: 20,
    bio: 'The strategist of the goblin army that answered the second Horn of the Goblin General at Carne. He calls Enri Emmot "General" and means it.' },
  { id: 'carne_goblin_5', name: 'Redcap Goblin', sex: 'm', race: 'goblin', role: 'goblin_ally', place: 'carne', home: 'carne_barn', preset: 'redcap', away: true, late: true, lvl: 30,
    bio: 'One of the Redcaps of the goblin army at Carne. Polite to the villagers. Nobody asks what they did to the prince\'s men who ran.' },
  { id: 'carne_goblin_6', name: 'Goblin Heavy Infantryman', sex: 'm', race: 'goblin', role: 'goblin_ally', place: 'carne', home: 'carne_barn', preset: 'goblin_heavy', away: true, late: true, lvl: 12 },
  { id: 'dk_patrol_0', name: 'Death Knight', role: 'undead_guard', place: 'erantel', home: 'er_barracks_e', preset: 'death_knight', away: true, lvl: 35, post: 0, shift: 0, sched: 'guard', silent: true },
  { id: 'dk_patrol_1', name: 'Death Knight', role: 'undead_guard', place: 'erantel', home: 'er_barracks_e', preset: 'death_knight', away: true, lvl: 35, post: 3, shift: 1, silent: true },
  { id: 'dk_patrol_2', name: 'Death Knight', role: 'undead_guard', place: 'erantel', home: 'er_barracks_e', preset: 'death_knight', away: true, lvl: 35, post: 4, shift: 0, silent: true },
  { id: 'dk_patrol_3', name: 'Death Knight', role: 'undead_guard', place: 'erantel', home: 'er_barracks_e', preset: 'death_knight', away: true, lvl: 35, post: 6, shift: 1, silent: true },
  // Lizardmen of Green Claw
  { id: 'zaryusu', name: 'Zaryusu Shasha', sex: 'm', race: 'lizardman', role: 'lizardman', place: 'greenclaw', look: { armor: 'hide', weapon: 'sword', metal: 'cold' }, canon: true, lvl: 14, bio: 'A travelling lizardman warrior who carries the frost-blade Frost Pain. He founded fish farming among his people.' },
  { id: 'shasryu', name: 'Shasryu Shasha', sex: 'm', race: 'lizardman', role: 'lizardman', place: 'greenclaw', look: { armor: 'hide', weapon: 'greatsword', scale: 1.15 }, canon: true, lvl: 16, bio: 'Chieftain of the Green Claw tribe, Zaryusu\'s elder brother.' },
  // The chiefs of the other four tribes of the Great Lake (their villages: world/structures.js lizardVillagePlan).
  // Names, tribes and what is said of them are the story's; their levels, looks past Crusch's white scales and
  // how they spend their days are this game's. Zenberu's level (18), his monk's fighting and his great right arm (his
  // epithet, "Rampaging Giant Arm") are the story's.
  { id: 'sukyu', name: 'Sukyu Juju', sex: 'm', race: 'lizardman', role: 'lizardman', title: 'Chief of the Small Fang', place: 'smallfang', hut: 1, look: { armor: 'hide', weapon: 'spear', scale: 1.08 }, canon: true, lvl: 13,
    bio: 'Chieftain of the Small Fang tribe. The Small Fang fought on the winning side, with the Green Claw and the Razor Tail, in the old war over the lake\'s fishing grounds.' },
  { id: 'kyuku', name: 'Kyuku Zuzu', sex: 'm', race: 'lizardman', role: 'lizardman', title: 'Chief of the Razor Tail', place: 'razortail', hut: 2, look: { armor: 'hide', weapon: 'axe', scale: 1.1 }, canon: true, lvl: 13,
    bio: 'Chieftain of the Razor Tail tribe, one of the three tribes that won the old war over the lake\'s fishing grounds.' },
  { id: 'crusch', name: 'Crusch Lulu', sex: 'f', race: 'lizardman', role: 'lizardman', title: 'Acting Chief of the Red Eye', place: 'redeye', hut: 0, look: { armor: 'robe', armorCol: 0x8a2a2a, weapon: 'staff', skin: 0xeee8de, eyes: 0xd02020 }, canon: true, lvl: 12,
    bio: 'An albino lizardman, white-scaled and red-eyed, a druid, and the acting chieftain of the Red Eye tribe. Her white scales set her apart from her own people all her life.' },
  { id: 'zenberu', name: 'Zenberu Gugu', sex: 'm', race: 'lizardman', role: 'lizardman', title: 'Chief of the Dragon Tusk', place: 'dragontusk', hut: 1, preset: 'zenberu', look: { armor: 'hide', weapon: 'none', scale: 1.3, bulky: true, bigArm: 1.4 }, canon: true, lvl: 18,
    bio: 'Chieftain of the Dragon Tusk, the strongest warrior of the lake, who fights with his bare hands; his right arm is far bigger than his left. The Dragon Tusk took in what was left of the tribes that lost the old war over the fishing grounds, and he rules them by strength.' },
];

export const NAMED_NPCS = NAMED; // the story's people with records of their own (game/pghouse.js builds some of them for the ladder)

const SHOP_ROLES = { inn: 'innkeeper', shop: 'shopkeeper', smithy: 'smith', apothecary: 'apothecary', magic: 'mage', temple: 'priest', guild: 'receptionist', hall: 'clerk' };

function nameFor(rng, sex) {
  return `${rng.pick(sex === 'f' ? FIRST_F : FIRST_M)} ${rng.pick(FAMILY)}`;
}
// a hired clerk behind a counter of yours (rpg/careers.js clerkOnDuty): a name of the town's, the same every day
export const clerkName = (seed, sex) => nameFor(new RNG(hashStr('clerk:' + seed)), sex);

// Build the full roster from the structure plan. Deterministic for a seed.
export function buildRoster(plan, seed = 4127) {
  const rng = new RNG(seed ^ 0x5eed);
  const npcs = {};
  const usedHome = {};
  const add = (n) => {
    const info = ROLE_INFO[n.role] || ROLE_INFO.villager;
    const r = new RNG(hashStr(n.id));
    const lvl = n.lvl || r.int(info.lvl[0], info.lvl[1]);
    npcs[n.id] = {
      race: 'human', alive: true, aff: 0, trust: 0, fear: 0, met: false, mem: [], gold: Math.round(20 + lvl * lvl * 6 * r.float(0.5, 1.5)),
      karma: n.role === 'thug' ? -200 : 50, title: info.title, sched: info.sched, traits: [], ...n, lvl, look: { seed: n.id, ...(n.look || {}) },
    };
    if (n.home) usedHome[n.home] = (usedHome[n.home] || 0) + 1;
  };
  for (const n of NAMED) add(n);

  // Fill houses with ordinary residents.
  for (const [id, b] of Object.entries(plan.buildings)) {
    if (!b.place || b.place === 'crypt') continue;
    const already = usedHome[id] || 0;
    if (b.kind === 'home' && !id.startsWith('er_forsale')) {
      const beds = Math.max(1, b.beds.filter((x) => x.bed).length);
      const fam = rng.pick(FAMILY);
      const n = Math.max(0, Math.min(beds + (b.place === 'erantel' ? 0 : 1), 3) - already);
      for (let i = 0; i < n; i++) {
        const sex = i === 0 ? 'm' : i === 1 ? 'f' : rng.chance(0.5) ? 'm' : 'f';
        const child = i >= 2;
        const role = child ? 'child' : b.place === 'erantel' ? rng.pick(['laborer', 'laborer', 'merchant', 'villager', 'clerk']) : 'farmer';
        add({ id: `${id}_${i}`, name: `${rng.pick(sex === 'f' ? FIRST_F : FIRST_M)} ${fam}`, sex, role, place: b.place, home: id, bed: Math.min(i, b.beds.length - 1), look: child ? { scale: 0.68 } : {},
          diesIn: b.place === 'carne' && rng.chance(0.3) ? 'carne_raid' : b.place === 'hollin' ? 'hollin_raid' : undefined });
      }
    } else if (SHOP_ROLES[b.kind] && !already && b.work) {
      const role = SHOP_ROLES[b.kind];
      const sex = rng.chance(0.5) ? 'm' : 'f';
      add({ id: `${id}_keeper`, name: nameFor(rng, sex), sex, role, place: b.place, home: id, bed: 0, work: `${id}:work`, shop: b.kind === 'inn' ? 'inn_cheap' : b.kind === 'shop' ? 'general' : null });
    }
    if (b.kind === 'inn' && b.place === 'erantel') {
      add({ id: `${id}_server`, name: nameFor(rng, 'f'), sex: 'f', role: 'barmaid', place: b.place, home: id, work: `${id}:customer` });
    }
    if (b.kind === 'barracks') {
      for (let i = 0; i < 6; i++) {
        const sex = rng.chance(0.2) ? 'f' : 'm';
        add({ id: `${id}_g${i}`, name: nameFor(rng, sex), sex, role: 'guard', place: b.place, home: id, bed: i % b.beds.length, shift: i % 2, post: i, look: { armor: 'chain', helm: 'helm', weapon: 'spear', cape: 0x8a2a2a } });
      }
    }
    if (b.kind === 'den') {
      for (let i = 0; i < 3; i++) add({ id: `${id}_t${i}`, name: nameFor(rng, 'm'), sex: 'm', role: 'thug', place: b.place, home: id, bed: i % 2, look: { armor: 'leather', armorCol: 0x2a2a2a } });
    }
  }
  // Market stall merchants
  (plan.meta.market?.stalls || []).forEach((s, i) => {
    const sex = rng.chance(0.5) ? 'm' : 'f';
    add({ id: `stall_${i}`, name: nameFor(rng, sex), sex, role: 'merchant', place: 'erantel', home: null, stall: i, shop: ['food', 'general', 'food', 'herbs', 'cloth', 'food'][i % 6] });
  });
  // A few beggars and generic adventurers
  for (let i = 0; i < 2; i++) add({ id: `beggar_${i}`, name: nameFor(rng, 'm'), sex: 'm', role: 'beggar', place: 'erantel', home: null, look: { shirt: 0x5a5040, pants: 0x3a3428 } });
  for (let i = 0; i < 5; i++) {
    const sex = rng.chance(0.4) ? 'f' : 'm';
    add({ id: `adv_${i}`, name: nameFor(rng, sex), sex, role: 'adventurer', place: 'erantel', home: i < 3 ? 'er_inn_copper' : 'er_inn_silver', work: i < 3 ? 'er_inn_copper:spot' : 'er_inn_silver:spot', plate: i < 3 ? 'copper' : 'iron',
      look: { armor: rng.pick(['leather', 'chain', 'robe', 'hide']), weapon: rng.pick(['sword', 'axe', 'spear', 'bow', 'staff']) } });
  }
  // Travellers at the waystation and lizardmen
  for (let i = 0; i < 2; i++) add({ id: `way_trav_${i}`, name: nameFor(rng, i ? 'f' : 'm'), sex: i ? 'f' : 'm', role: 'traveler', place: 'waystation', home: 'way_inn', work: 'way_inn:spot' });
  for (let i = 0; i < 8; i++) add({ id: `lizard_${i}`, name: ['Kesh', 'Ruuss', 'Thalla', 'Zek', 'Ossa', 'Grith', 'Ylsa', 'Morr'][i], sex: i % 3 ? 'm' : 'f', race: 'lizardman', role: 'lizardman', place: 'greenclaw', hut: i, look: { armor: 'hide', weapon: rng.pick(['spear', 'club']) } });
  // the people of the other four tribes (their names are this game's): their own seed, so nobody else changes name;
  // late, so older saves get them too
  const lr = new RNG(seed ^ 0x112a7d);
  const TRIBE_FOLK = {
    smallfang: ['Ssiv', 'Okka', 'Tesh', 'Rhuu'],
    razortail: ['Vazz', 'Kirra', 'Shuk', 'Ezzo', 'Tlaa', 'Grusk'],
    redeye: ['Hessa', 'Yurr', 'Pelk'],
    dragontusk: ['Gorrak', 'Zhuss', 'Brakka', 'Uzzek', 'Throgg', 'Sela'],
  };
  for (const [place, names] of Object.entries(TRIBE_FOLK)) names.forEach((name, i) => add({ id: `${place}_${i}`, name, sex: i % 3 === 1 ? 'f' : 'm', race: 'lizardman', role: 'lizardman', place, hut: i + 1, late: true,
    look: { armor: 'hide', weapon: lr.pick(place === 'dragontusk' ? ['axe', 'club', 'greatsword'] : ['spear', 'club']), ...(place === 'dragontusk' ? { scale: 1.1 } : {}) } }));
  // The Proving Ground outside the West Gate (rpg/arena.js): the Master of the Ring at his booth, and a few who
  // never miss a bout. Their own seed, so nobody else changes name; late, so older saves get them too.
  const ar = plan.meta.arena;
  if (ar?.id === 'erantel') {
    const rr = new RNG(seed ^ 0xa7e4a), houses = Object.keys(plan.buildings).filter((k) => /^er_house_/.test(k) && plan.buildings[k].kind === 'home');
    add({ id: 'ring_er', name: 'Bertram Voss', sex: 'm', role: 'clerk', title: 'Master of the Ring', sched: 'official', place: 'erantel', home: 'er_inn_copper', bed: 0, workAt: ar.gate, arena: 'erantel', late: true,
      look: { shirt: 0x7a2a2a, cape: 0x3a2a1a, beard: true, bulky: true, hair: 0x4a3a2a }, lvl: 11,
      bio: 'An old pit-fighter with a ruined knee who runs the Proving Ground for the city council. He matches fighters, takes the bets and pays the purses, and he can tell from the way you walk in whether you will walk out.' });
    for (let i = 0; i < 6; i++) {
      const sex = rr.chance(0.4) ? 'f' : 'm';
      add({ id: `ring_fan_${i}`, name: nameFor(rr, sex), sex, role: 'villager', title: 'Arena-goer', sched: 'arena', seat: (i * 7) % Math.max(1, ar.seats.length), place: 'erantel', home: houses.length ? houses[(i * 13) % houses.length] : null, bed: 0, late: true });
    }
  }
  // The barber at the east side of the market square (rpg/barber.js). Their own seed; late, so older saves get them.
  const bw = plan.meta.market?.barber;
  if (bw) { const br = new RNG(seed ^ 0xba4be4), sex = br.chance(0.5) ? 'm' : 'f'; add({ id: 'barber_er', name: nameFor(br, sex), sex, role: 'merchant', place: 'erantel', home: null, workAt: bw.work, late: true, look: { apron: true, shirt: 0xe8e0d0 } }); }
  for (const n of mentorFolk('land')) add(n); // the mentors of the borderlands (sim/mentorfolk.js), once the class overhaul is on
  applyTailors(npcs); // the clothier in the market square tailors too (rpg/tailor.js)
  applyBarbers(npcs);
  return npcs;
}

// ---------------------------------------------------------------------------------------------
// People who never go to bed: Momon (there is no one under the armour who needs sleep) and Nabe (who keeps watch
// over him). At night they are in their room at the inn, awake, where others would be asleep.
export const SLEEPLESS = new Set(['momon', 'nabe']);
export const sleepsNot = (n) => !!n.sleepless || SLEEPLESS.has(n.id);
// Daily routines. Returns {act, anchor} where anchor is resolved to world coordinates by resolveAnchor.
// act: sleep | home | work | field | social | tavern | patrol | guard | pray | wander | play | away
export function scheduleFor(n, hour, day, story = {}) {
  const s = routine(n, hour, day, story);
  return s.act === 'sleep' && sleepsNot(n) ? { act: 'home', anchor: s.anchor === 'bed' ? 'bed' : 'home' } : s;
}
function routine(n, hour, day, story) {
  const h = hour;
  if (n.away) return { act: 'away', anchor: null };
  if (n.muster) return { act: 'guard', anchor: 'muster' }; // called out to stand with you against raiders (game.js raidMeet)
  switch (n.sched) {
    case 'farmer':
      if (h < 5.5 || h >= 21.5) return { act: 'sleep', anchor: 'bed' };
      if (h < 6.5) return { act: 'home', anchor: 'home' };
      if (h < 12) return { act: 'work', anchor: 'field' };
      if (h < 13) return { act: 'home', anchor: 'home' };
      if (h < 18) return { act: 'work', anchor: 'field' };
      if (h < 20.5) return { act: 'social', anchor: 'center' };
      return { act: 'home', anchor: 'home' };
    case 'villager':
      if (h < 6 || h >= 22) return { act: 'sleep', anchor: 'bed' };
      if (h < 9) return { act: 'home', anchor: 'home' };
      if (h < 12) return { act: 'wander', anchor: 'center' };
      if (h < 14) return { act: 'home', anchor: 'home' };
      if (h < 19) return { act: 'work', anchor: n.place === 'erantel' ? 'market' : 'field' };
      return { act: 'social', anchor: n.place === 'erantel' ? 'tavern' : 'center' };
    case 'child':
      if (h < 7 || h >= 20) return { act: 'sleep', anchor: 'bed' };
      if (h < 8) return { act: 'home', anchor: 'home' };
      if (h < 18) return { act: 'play', anchor: 'center' };
      return { act: 'home', anchor: 'home' };
    case 'baby': // a child of yours too small to go out (rpg/family.js): at home, asleep half the day
      if (h < 8 || h >= 19 || (h >= 13 && h < 15)) return { act: 'sleep', anchor: 'bed' };
      return { act: 'home', anchor: 'home' };
    case 'youth': // and grown into a young person: about the town by day, home for supper
      if (h < 6.5 || h >= 22) return { act: 'sleep', anchor: 'bed' };
      if (h < 8 || h >= 18.5) return { act: 'home', anchor: 'home' };
      return { act: 'wander', anchor: day % 2 ? 'market' : 'center' };
    case 'shop':
      if (h < 6 || h >= 22.5) return { act: 'sleep', anchor: 'bed' };
      if (h < 7.5) return { act: 'home', anchor: 'home' };
      if (h < 19) return { act: 'work', anchor: 'work' };
      if (h < 21) return { act: 'tavern', anchor: 'tavern' };
      return { act: 'home', anchor: 'home' };
    case 'inn':
      if (h >= 1.5 && h < 7) return { act: 'sleep', anchor: 'bed' };
      return { act: 'work', anchor: 'work' };
    case 'official':
      if (h < 6.5 || h >= 22) return { act: 'sleep', anchor: 'bed' };
      if (h < 8) return { act: 'home', anchor: 'home' };
      if (h < 18) return { act: 'work', anchor: 'work' };
      return { act: 'home', anchor: 'home' };
    case 'temple':
      if (h < 5 || h >= 21.5) return { act: 'sleep', anchor: 'bed' };
      return { act: 'pray', anchor: 'work' };
    case 'stall':
      if (h < 6 || h >= 22) return { act: 'away', anchor: null };
      if (h < 7 || h >= 18.5) return { act: 'tavern', anchor: 'tavern' };
      return { act: 'work', anchor: 'stall' };
    case 'laborer':
      if (h < 5.5 || h >= 22) return { act: 'sleep', anchor: 'bed' };
      if (h < 6.5) return { act: 'home', anchor: 'home' };
      if (h < 17.5) return { act: 'work', anchor: 'labor' };
      if (h < 21) return { act: 'tavern', anchor: 'tavern' };
      return { act: 'home', anchor: 'home' };
    case 'guard': {
      if (n.role === 'undead_guard') return { act: 'patrol', anchor: 'post' };
      const nightShift = n.shift === 1;
      const onDuty = nightShift ? (h >= 18 || h < 6) : (h >= 6 && h < 18);
      if (onDuty) return { act: 'patrol', anchor: 'post' };
      if (nightShift ? (h >= 8 && h < 16) : (h >= 21 || h < 5)) return { act: 'sleep', anchor: 'bed' };
      return { act: 'home', anchor: 'home' };
    }
    case 'thug':
      if (h >= 4 && h < 12) return { act: 'sleep', anchor: 'bed' };
      if (h < 4 || h >= 22) return { act: 'wander', anchor: 'alley' };
      return { act: 'work', anchor: 'home' };
    case 'beggar':
      if (h < 6 || h >= 21) return { act: 'sleep', anchor: 'alley' };
      return { act: 'wander', anchor: 'market' };
    case 'adventurer':
      if (h < 6.5 || h >= 23.5) return { act: 'sleep', anchor: 'bed' };
      if (h < 9) return { act: 'work', anchor: 'guild' };
      if (h < 17) return { act: 'wander', anchor: day % 3 === 0 ? 'market' : 'guild' };
      return { act: 'tavern', anchor: 'work' };
    case 'tavern':
      if (h < 6 || h >= 23.5) return { act: 'sleep', anchor: 'bed' };
      if (h < 10) return { act: 'home', anchor: 'work' };
      if (h < 16) return { act: 'wander', anchor: 'market' };
      return { act: 'tavern', anchor: 'work' };
    case 'lizard':
      if (h < 5 || h >= 21) return { act: 'sleep', anchor: 'hut' };
      if (h < 12) return { act: 'work', anchor: 'shore' };
      return { act: 'social', anchor: 'center' };
    case 'carne_goblin':
      return h >= 22 || h < 6 ? { act: 'patrol', anchor: 'center' } : { act: 'work', anchor: 'field' };
    case 'special':
      return { act: 'wander', anchor: 'center' };
    case 'camp': // a camp in the field, or a prisoner's pen (sim/cityfolk.js buildNorthRoster): asleep where they bed down, at their work by day
      if (h < 5.5 || h >= 22) return { act: 'sleep', anchor: 'camp' };
      if (h < 7 || h >= 19) return { act: 'social', anchor: 'camp' };
      return { act: 'work', anchor: 'work' };
    case 'arena': // Arwintar's arena-goers (sim/cityfolk.js): in the stands by day, at the inn after
      if (h < 6.5 || h >= 22.5) return { act: 'sleep', anchor: 'bed' };
      if (h < 9.5) return { act: 'home', anchor: 'home' };
      if (h < 17.5) return { act: 'social', anchor: 'seat' };
      if (h < 21.5) return { act: 'tavern', anchor: 'tavern' };
      return { act: 'home', anchor: 'home' };
    case 'home': // keeping your home, as your spouse (game.js spouseMoveIn): out for the day's errands, home by dark
      if (h < 6.5 || h >= 22.5) return { act: 'sleep', anchor: 'bed' };
      if (h >= 10 && h < 12.5) return { act: 'wander', anchor: n.place === 'estate' ? 'center' : 'market' };
      if (h >= 16 && h < 17.5) return { act: 'social', anchor: 'center' };
      return { act: 'home', anchor: 'home' };
    case 'tenant': // the people of your land (rpg/tenants.js): at the building that wants their hands, else round the cottage
      if (h < 5.5 || h >= 21.5) return { act: 'sleep', anchor: 'bed' };
      if (h < 6.5 || (h >= 12 && h < 13)) return { act: 'home', anchor: 'home' };
      if (h < 18) return n.work || n.workAt ? { act: 'work', anchor: 'work' } : Math.floor(h) % 3 ? { act: 'home', anchor: 'home' } : { act: 'wander', anchor: 'center' };
      if (h < 20.5) return { act: 'social', anchor: 'center' };
      return { act: 'home', anchor: 'home' };
    case 'mentor': return mentorRoutine(n, h, day); // on their own ground, or about their business (sim/mentorfolk.js)
    case 'lair': // the members of your lair (rpg/lair.js): about the place, sleeping where they drop at night
      if (h < 5 || h >= 23) return { act: 'home', anchor: 'lair' };
      return { act: h % 4 < 2 ? 'wander' : 'home', anchor: 'lair' };
    case 'guild': // with a room for their job under the base (rpg/owned.js), members work there by day
      if (h < 6 || h >= 22.5) return { act: 'sleep', anchor: 'bed' };
      if ((n.work || n.workAt) && h >= 8 && h < 18) return { act: 'work', anchor: 'work' }; // workAt: a guard's post on your land
      return { act: 'home', anchor: 'home' };
    default:
      return { act: 'wander', anchor: 'center' };
  }
}

// Guard posts around E-Rantel (gates and the market). A city with its own plan (world/arwintar.js) lists its own.
export function guardPosts(plan) {
  if (plan.meta.posts) return plan.meta.posts;
  const P = PLACES.erantel;
  return [
    { x: P.x, z: P.z + P.rz - 4 }, { x: P.x, z: P.z - P.rz + 4 }, { x: P.x - P.rx + 4, z: P.z }, { x: P.x + P.rx - 4, z: P.z },
    plan.meta.market ? { x: plan.meta.market.center.x, z: plan.meta.market.center.z } : { x: P.x, z: P.z },
    { x: P.x - 30, z: P.z - 20 }, { x: P.x + 25, z: P.z + 30 }, { x: P.x + 40, z: P.z - 40 },
  ];
}

// Resolve an anchor name to a point. Uses jitter derived from the NPC id so crowds spread out.
// Where everyone sleeps tonight: { bed, stand } to lie down in a real bed, or { seat, k } to doze sitting up.
// A bed of one's own where the home has one (a couple, or a child with a parent, two to a bed); at an inn only the
// innkeeper owns a bed, and everyone else who lives there takes the guest rooms, two to a bed, except a room you have
// rented. Anyone left over (a copper-plate inn is crowded, goblins have a barn) dozes sitting up at a table or against
// the wall: nobody lies down on the bare floor.
const bedKey = (p) => `${p.x},${p.y},${p.z}`;
// a dozer's place: the seat itself, or a step to its side when the seat is already taken (k: how many are there before)
const SEAT_OFF = [[0, 0], [0.42, 0], [-0.42, 0], [0, 0.42], [0, -0.42]];
// Places to doze in a building, one sleeper each: at its tables first (facing the table), then along its walls and
// furniture (back to the wall), clear of the door, the counter, the beds and the guest rooms. free(x, y, z): a cell
// a person can stand in (sim code has no world of its own: the caller passes it; without it, only the tables).
function seatsIn(b, free) {
  const seen = new Set(), out = [];
  const add = (p, yaw) => { const key = bedKey(p); if (!seen.has(key)) { seen.add(key); out.push({ x: p.x, y: p.y, z: p.z, yaw }); } };
  const against = (x, y, z) => { if (free) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!free(x + dx, y, z + dz)) return [dx, dz]; return null; };
  for (const p of b.spots || []) { const a = against(p.x, p.y, p.z); add(p, a ? Math.atan2(a[0], a[1]) : undefined); }
  if (free && b.bbox && b.inside) {
    const [x0, , z0, x1, , z1] = b.bbox, y = b.inside.y;
    const clear = [b.door, b.inside, b.work, b.customer, ...(b.beds || []).map((x) => x.stand)].filter(Boolean);
    const rooms = (b.rooms || []).map((r) => r.stand);
    for (let x = x0 + 1; x < x1; x++) for (let z = z0 + 1; z < z1; z++) {
      if (!free(x, y, z) || clear.some((c) => Math.abs(c.x - x) + Math.abs(c.z - z) <= 1) || rooms.some((c) => Math.max(Math.abs(c.x - x), Math.abs(c.z - z)) <= 2)) continue;
      const a = against(x, y, z);
      if (a) add({ x, y, z }, Math.atan2(-a[0], -a[1]));
    }
  }
  if (!out.length) add(b.inside);
  return out;
}
export function seatAt(sl) { const [ox, oz] = SEAT_OFF[sl.k % SEAT_OFF.length]; return { x: sl.seat.x + ox, y: sl.seat.y, z: sl.seat.z + oz }; }
// Too big for a door (#364): Hamsuke and her like (render/models.js quadruped sizes: wider than a doorway or taller than
// its lintel), or anyone drawn half again a person's size. They are never sent indoors (resolveAnchor: they sleep, rest
// and work out in the open, clear of doors and lanes), take no bed (sleepPlaces), and wait outside when you go in with
// them (game/entities.js updateCompanion).
export const NO_DOOR = new Set(['hamster', 'horse', 'soul_eater', 'frost_dragon', 'skeletal_dragon', 'platinum_dragon', 'sebas_dragon']);
export const tooBig = (n) => !!n && (NO_DOOR.has(n.preset) || (n.look?.scale || 1) >= 1.6);
const INDOORS = new Set(['bed', 'home', 'work', 'tavern', 'guild', 'labor']);
// Where one too big for a door waits by a building: on your land, the open grass inside the palisade north or south of
// the lots, whichever side the building stands (world/estate.js meta.estate.yard), spread along it so two never share
// a spot; anywhere else, three paces out from its door and four to one side (she is two cells across).
function outdoorsBy(plan, n, b, r) {
  const Y = n.place === 'estate' && plan.meta.estate?.yard;
  const at = b?.center || b?.door;
  if (Y) {
    const x0 = at ? at.x : (Y.x0 + Y.x1) / 2, z0 = at ? at.z : Y.north;
    const x = clamp(Math.round(x0 + ((hashStr(n.id) % 5) - 2) * 4), Y.x0, Y.x1);
    return { x, y: Y.y, z: z0 < Y.lane ? Y.north : Y.south, loose: true };
  }
  if (b?.door && b.inside) {
    const ox = Math.sign(b.door.x - b.inside.x), oz = Math.sign(b.door.z - b.inside.z), side = hashStr(n.id) % 2 ? 1 : -1;
    return { x: b.door.x + ox * 3 + oz * side * 4, y: b.door.y, z: b.door.z + oz * 3 - ox * side * 4, loose: true };
  }
  return null;
}
export function sleepPlaces(plan, npcs, rented = null, free = null) {
  const B = plan.buildings, out = {}, homes = {};
  for (const n of Object.values(npcs)) if (n.alive !== false && !n.inParty && !n.away && !n.bunk && !n.shelter && n.home && B[n.home] && !tooBig(n)) (homes[n.home] ||= []).push(n);
  for (const [hid, list] of Object.entries(homes)) {
    const b = B[hid], all = b.beds || [], load = new Map(), rest = [];
    const take = (n, bd) => { out[n.id] = { bed: bd.bed, stand: bd.stand }; load.set(bedKey(bd.bed), (load.get(bedKey(bd.bed)) || 0) + 1); };
    for (const n of list) {
      const own = n.bed != null && (b.kind !== 'inn' || n.role === 'innkeeper') ? all[Math.min(n.bed, all.length - 1)] : null;
      if (own?.bed && (load.get(bedKey(own.bed)) || 0) < 2) take(n, own); else rest.push(n); // never three to a bed
    }
    const rooms = (b.rooms || []).filter((r, i) => !(rented && rented.building === hid && (rented.room == null || rented.room === i)));
    const spare = [...rooms, ...(b.kind === 'inn' ? [] : all.filter((x) => x.bed))];
    let seats = null, k = 0;
    for (const n of rest) {
      const bd = spare.find((x) => x.bed && !load.get(bedKey(x.bed))) || spare.find((x) => x.bed && load.get(bedKey(x.bed)) < 2); // an empty bed before a shared one
      if (bd) { take(n, bd); continue; }
      seats ||= seatsIn(b, free);
      out[n.id] = { seat: seats[k % seats.length], k: Math.floor(k / seats.length) };
      k++;
    }
  }
  return out;
}
// Two people never stand in the same place. Many are sent to one spot (seven to one table of an inn in the evening,
// a yard's labourers to its work spot, a couple to their counter, two to the same cell of a street), so: whoever
// already stands there keeps it, then the first by id, and each of the others takes the nearest free cell beside
// it: indoors within four paces and on the same side of any wall, out in the open within two (game/entities.js
// syncNPCs). Someone asleep keeps their
// bed or seat. targets: [[n, tg, keep]] (tg as npcTarget gives it; keep: already standing there); solid(x, y, z) for
// the world's blocks; taken: cells already held ('x,z'; a clerk behind a counter); room(x, y, z): nothing set down
// there to stand in (pots, sacks; a chair is fine, they sit). Returns id -> moved target.
const NEAR = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [2, 0], [-2, 0], [0, 2], [0, -2], [2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [-1, 2], [1, -2], [-1, -2], [2, 2], [2, -2], [-2, 2], [-2, -2]];
const BOX = 4, SIDE = BOX * 2 + 1; // indoors: the cells within four paces, nearest first
const INDOOR = []; for (let dx = -BOX; dx <= BOX; dx++) for (let dz = -BOX; dz <= BOX; dz++) if (dx || dz) INDOOR.push([dx, dz]);
INDOOR.sort((a, b) => a[0] * a[0] + a[1] * a[1] - b[0] * b[0] - b[1] * b[1] || a[0] - b[0] || a[1] - b[1]);
const reach = new Uint8Array(SIDE * SIDE), queue = new Int16Array(SIDE * SIDE);
export function spreadOut(targets, solid, taken = [], room = () => true) {
  const key = (x, z) => x * 8192 + z, held = new Set(), out = new Map();
  for (const t of taken) { const [x, z] = String(t).split(',').map(Number); held.add(key(x, z)); }
  const list = [...targets].sort((a, b) => (b[2] ? 1 : 0) - (a[2] ? 1 : 0) || (a[0].id < b[0].id ? -1 : a[0].id > b[0].id ? 1 : 0));
  for (const [, tg] of list) if (tg.act === 'sleep') held.add(key(tg.x, tg.z));
  const free = (x, y, z) => !solid(x, y, z) && !solid(x, y + 1, z) && solid(x, y - 1, z) && room(x, y, z);
  for (const [n, tg] of list) {
    if (tg.act === 'sleep') continue;
    if (!held.has(key(tg.x, tg.z))) { held.add(key(tg.x, tg.z)); continue; }
    const inside = !tg.loose && tg.y != null;
    if (inside) {
      // the cells beside it a person could walk to without passing a wall (nothing at head height in the way)
      reach.fill(0);
      let qh = 0, qt = 0;
      const c0 = BOX * SIDE + BOX; reach[c0] = 1; queue[qt++] = c0;
      while (qh < qt) {
        const c = queue[qh++], cx = (c / SIDE) | 0, cz = c % SIDE;
        for (let k = 0; k < 4; k++) {
          const nx = cx + (k === 0 ? 1 : k === 1 ? -1 : 0), nz = cz + (k === 2 ? 1 : k === 3 ? -1 : 0);
          if (nx < 0 || nz < 0 || nx >= SIDE || nz >= SIDE) continue;
          const nc = nx * SIDE + nz;
          if (reach[nc] || solid(tg.x + nx - BOX, tg.y + 1, tg.z + nz - BOX)) continue;
          reach[nc] = 1; queue[qt++] = nc;
        }
      }
    }
    for (const [dx, dz] of inside ? INDOOR : NEAR) {
      const x = tg.x + dx, z = tg.z + dz;
      if (held.has(key(x, z))) continue;
      if (inside && (!reach[(dx + BOX) * SIDE + dz + BOX] || !free(x, tg.y, z))) continue;
      if (!inside && tg.y != null && (solid(x, tg.y + 1, z) || solid(x, tg.y + 2, z))) continue; // out in the open: not into a wall
      held.add(key(x, z)); out.set(n.id, { ...tg, x, z });
      break;
    }
  }
  return out;
}
export function resolveAnchor(plan, n, anchor, day = 0, sleep = null) {
  const r = new RNG(hashStr(n.id + ':' + anchor + ':' + (anchor === 'field' || anchor === 'center' || anchor === 'market' ? day : 0)));
  const B = plan.buildings;
  const home = n.home && B[n.home];
  const jit = (p, d = 3) => p && { x: p.x + r.int(-d, d), y: p.y, z: p.z + r.int(-d, d), loose: true };
  const placeCenter = () => {
    const m = plan.meta[n.place];
    if (m?.center) return m.center;
    const P = PLACES[n.place];
    return P ? { x: P.x, y: null, z: P.z } : null;
  };
  const inn = () => {
    const ids = Object.keys(B).filter((k) => B[k].kind === 'inn' && B[k].place === n.place);
    if (!ids.length) return null;
    const b = B[r.pick(ids)];
    return b.spots.length ? r.pick(b.spots) : b.inside;
  };
  // burned out of their house (the capital's fire), they sleep and keep what they saved where they shelter
  if (n.shelter && B[n.shelter] && (anchor === 'bed' || anchor === 'home')) { const s = B[n.shelter]; return s.spots.length ? s.spots[r.int(0, s.spots.length - 1)] : s.inside; }
  // too big for a door: by the building, never in it (a guard's post on your land is out in the open already)
  if (INDOORS.has(anchor) && tooBig(n) && !(anchor === 'work' && n.workAt)) {
    const wb = anchor === 'work' && workOf(n) ? B[workOf(n).split(':')[0]] : anchor === 'bed' || anchor === 'home' || anchor === 'work' ? home : null;
    return outdoorsBy(plan, n, wb || home, r) || jit(placeCenter(), 6);
  }
  if (anchor.startsWith('g_')) { const at = plan.meta.grounds?.[n.ground || n.mentor]?.[anchor.slice(2)]; return at ? { ...at } : jit(placeCenter()); } // a mentor's own ground (world/grounds.js)
  switch (anchor) {
    case 'bed': if (n.bunk && home?.[n.bunk]) return home[n.bunk]; if (sleep) return sleep.stand || seatAt(sleep); if (home) { const bd = home.beds[Math.min(n.bed || 0, home.beds.length - 1)] || home.beds[0]; return bd?.stand || home.inside; } return jit(placeCenter(), 6);
    case 'home': if (home) return home.spots.length ? home.spots[r.int(0, home.spots.length - 1)] : home.inside; return jit(placeCenter(), 6);
    case 'work': {
      if (n.workAt) return n.workAt;
      if (workOf(n)) { const [bid, key] = workOf(n).split(':'); const b = B[bid]; if (b) { if (key === 'spot') return b.spots.length ? r.pick(b.spots) : b.inside; return b[key] || b.work || b.inside; } }
      return home?.work || home?.inside || jit(placeCenter());
    }
    case 'field': { const m = plan.meta[n.place]; if (m?.streets) return jit(r.pick(m.streets), 2); const f = m?.fields; return f ? jit(r.pick(f), 6) : jit(placeCenter(), 8); }
    case 'center': { const st = plan.meta[n.place]?.streets; if (st) return jit(r.pick(st), 2); return jit(placeCenter(), n.place === 'erantel' ? 8 : 5); } // a city's people spread along its streets
    case 'market': return plan.meta.market ? jit(plan.meta.market.center, 7) : jit(placeCenter(), 6);
    case 'stall': { if (n.workAt) return n.workAt; const s = plan.meta.market?.stalls?.[n.stall]; return s ? s.work : jit(placeCenter()); } // a barber keeps a chair, not a stall
    case 'tavern': return inn() || jit(placeCenter());
    case 'guild': { const g = B.er_guild; return g ? (g.spots.length ? r.pick(g.spots) : g.inside) : jit(placeCenter()); }
    case 'labor': { const ids = Object.keys(B).filter((k) => B[k].kind === 'warehouse' && B[k].place === n.place); return ids.length ? (B[r.pick(ids)].work || B[r.pick(ids)].inside) : jit(placeCenter()); }
    case 'post': { const posts = guardPosts(plan); const p = posts[(n.post || 0) % posts.length]; return { x: p.x + r.int(-2, 2), y: p.y ?? null, z: p.z + r.int(-2, 2), loose: true }; }
    case 'muster': return n.muster;
    case 'camp': return n.campAt ? jit(n.campAt, 1) : jit(placeCenter(), 6);
    case 'lair': { // between the lair's mouth and its heart (rpg/lair.js; the location's anchors, sim/quests.js)
      const at = (k) => { const [a, b] = (k || '').split('.'); return plan.meta[a]?.[b] || null; };
      const A = at(n.lairAt), E = at(n.lairFrom) || A;
      if (!A) return jit(placeCenter(), 6);
      const t = r.float(0, 1);
      return { x: Math.round(E.x + (A.x - E.x) * (0.4 + 0.6 * t)) + r.int(-3, 3), y: A.y ?? null, z: Math.round(E.z + (A.z - E.z) * (0.4 + 0.6 * t)) + r.int(-3, 3), loose: true };
    }
    case 'seat': { const seats = plan.meta.arena?.seats; return seats?.length ? seats[(n.seat || 0) % seats.length] : jit(placeCenter()); }
    case 'alley': { const a = plan.meta.alleys; if (a?.length) return jit(r.pick(a), 2); return { x: 832 + r.int(-4, 4), y: null, z: 745 + r.int(-3, 3), loose: true }; } // a city's back lanes, or E-Rantel's
    case 'hut': { const m = plan.meta[n.place]?.huts ? plan.meta[n.place] : plan.meta.greenclaw, h = m?.huts?.[(n.hut || 0) % (m?.huts?.length || 1)]; return h || jit(placeCenter()); }
    case 'shore': return jit((plan.meta[n.place]?.shore ? plan.meta[n.place] : plan.meta.greenclaw)?.shore || placeCenter(), 4);
    default: return jit(placeCenter());
  }
}

// ---------------------------------------------------------------------------------------------
// Relationships and memory
// How readily people warm to you just now: a charming companion in your party makes every rise in affection a
// quarter larger (game.update sets it from the party; data/personality.warmth). Fractions carry over (n.warm).
export const GOODWILL = { mul: 1 };
export function remember(n, day, text, delta = {}) {
  // under the dress's control (rpg/mind.js) nothing you do warms them to you: what they feel is not theirs
  if (n.thrall) delta = { aff: Math.min(0, delta.aff || 0), trust: Math.min(0, delta.trust || 0), fear: delta.fear };
  n.mem.push({ day, text });
  if (n.mem.length > 12) n.mem.shift();
  if (delta.aff > 0 && GOODWILL.mul !== 1) {
    const v = delta.aff * GOODWILL.mul + (n.warm || 0), whole = Math.floor(v);
    n.warm = v - whole;
    n.aff = clamp(n.aff + whole, -100, 100);
  } else if (delta.aff) n.aff = clamp(n.aff + delta.aff, -100, 100);
  if (delta.trust) n.trust = clamp(n.trust + delta.trust, -100, 100);
  if (delta.fear) n.fear = clamp(n.fear + delta.fear, 0, 100);
}
// How much someone trusts you, wherever it is kept: Rudeus's in the player's greyratTrust (game/dialogue.js
// greyratTalk), Rimuru's in their bond with him (sim/rimuru.js bond: trust plus the bonus for meeting him young),
// everyone else's on themselves. null for someone who keeps no trust.
export function trustOf(S, n) {
  if (!n) return null;
  const p = S?.player;
  if (n.id === 'rudeus') return p?.greyratTrust || 0;
  if (n.id === 'rimuru') return (p?.rimuruBond?.trust || 0) + (p?.rimuruBond?.bonus || 0);
  return typeof n.trust === 'number' ? n.trust : null;
}
// The line under a name when you talk to them, with " · Trust 30" on the end (as Rudeus's has always shown it)
export function withTrust(S, n, line = '') { if (n?.thrall) return line ? `${line} · Under your control` : 'Under your control'; const v = trustOf(S, n); return v == null ? line : line ? `${line} · Trust ${v}` : `Trust ${v}`; }
export function attitude(n) {
  if (n.fear > 60) return 'terrified';
  if (n.aff <= -60) return 'hateful';
  if (n.aff <= -20) return 'hostile';
  if (n.aff < 15) return 'neutral';
  if (n.aff < 45) return 'friendly';
  if (n.aff < 75) return 'warm';
  return 'devoted';
}
