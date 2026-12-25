// The mentors (docs/CLASS_PLAN.md "Mentors"): who teaches each class of the tree, where they live and what they look
// like. 109 of them: 16 for the base jobs, 48 for the job advancements, 45 for the racial ones. Each teaches its whole
// line: the advancement, and the awakening beyond it. Two guests (Frieren, Rudeus) teach a line besides. What each looks
// like is in data/mentorlooks.js, the words they say in data/mentors/*.js, the rules in sim/mentors.js; their ground is
// built by world/grounds.js where data/mentorspots.js sets it.
// A row: name, sex, race · map (the walkable map they live on; 'land' is the borderlands) · g the kind of their ground
// (world/grounds.js KINDS) · near where it should be (tools/mentorspots.mjs finds the free spot) · where, in words, for
// your map and your journal · test (sim/trials.js, sim/puzzles.js; last: the awakening's, if it is another) · day their day (sim/mentors.js DAYS) · lvl.
// npc: someone of the story, who lives where the story has them; a ground only if they need one. Everyone else here is
// this game's own.
import { MENTOR_SPOTS, MENTOR_LOTS } from './mentorspots.js';
import { LOOKS } from './mentorlooks.js';

export const MENTORS = {};
const T = (id, name, sex, race, map, g, near, where, test, day, o = {}) => { MENTORS[id] = { id, name, sex, race, map, g, near, where, test, day, look: LOOKS[id], ...o }; };
const S = (id, npc, name, map, where, test, o = {}) => { MENTORS[id] = { id, npc, name, map, where, test, story: true, ...o }; };
// A guest of this world who teaches a class somebody else teaches too (cls): either of the two will do, and what one of
// them has taught, the other goes on from. They walk the roads, so their "where" is a stretch of road, not a place.
const G = (id, cls, npc, name, where, test, o = {}) => { MENTORS[id] = { id, cls, npc, name, map: 'land', where, test, story: true, guest: true, ...o }; };
export const classOf = (id) => MENTORS[id]?.cls || id;
export const mentorsOf = (cls) => Object.keys(MENTORS).filter((id) => classOf(id) === cls);

// ---------------- The base jobs ----------------
T('jb_warrior', 'Hedda Kroll', 'f', 'human', 'land', 'yard', [642, 748], 'a yard beside the Proving Ground, outside E-Rantel', 'duel', 'early', { title: 'Retired sellsword', lvl: 24 });
T('jb_knight', 'Captain Rufus Adler', 'm', 'human', 'land', 'yard', [718, 590], 'the garrison\'s drill field outside E-Rantel\'s north gate', 'hold', 'drill', { title: 'Garrison captain', lvl: 22 });
T('jb_thief', 'Old Pim', 'm', 'human', 'land', 'workshop', 'er_house_21', 'a lean-to behind the den in E-Rantel\'s poor quarter', 'stealth', 'late', { title: 'A quiet regular', lvl: 21, g2: { roof: 'HAY' } });
T('jb_cleric', 'Elder Josefa Lind', 'f', 'human', 'land', 'shrine', 'er_house_2', 'the garden of remembrance, west of E-Rantel\'s temple', 'heal', 'temple', { title: 'Temple elder', lvl: 23 });
T('jb_arcane', 'Anselm Reck', 'm', 'human', 'land', 'study', 'er_house_18', 'an open-air classroom south of E-Rantel\'s Magic Guild', 'riddle', 'scholar', { title: 'Guild tutor', lvl: 22 });
T('jb_bard', 'Jonne Farrow', 'f', 'human', 'land', 'stage', 'er_house_15', 'a small stage by the market in E-Rantel', 'rhythm', 'evening', { title: 'Resident player at the Golden Pavilion', lvl: 20 });
T('jb_ranger', 'Tobin Hask', 'm', 'human', 'land', 'range', [452, 398], 'a hunter\'s camp at the forest\'s edge, north of Carne Village', 'marks', 'hunter', { title: 'Old hunter', lvl: 21 });
T('jb_druid', 'Mother Yarrow', 'f', 'human', 'land', 'hut', [470, 214], 'a hut deep in the Great Forest of Tob', 'calm', 'hermit', { title: 'Hermit of the forest', lvl: 24 });
T('jb_seer', 'Ottoline Weir', 'f', 'human', 'land', 'tent', [620, 590], 'a striped tent by the Roadside Waystation', 'read', 'late', { title: 'Travelling seer', lvl: 21, g2: { col: 'WOOL_BLUE' } });
T('jb_martial', 'Kessom', 'm', 'human', 'land', 'ledge', [690, 62], 'a ledge above the mule track in the Azerlisia Foothills', 'duel', 'early', { title: 'Mountain hermit', lvl: 26, g2: { col: 'WOOL_RED' } });
T('jb_black', 'Vesna Crane', 'f', 'human', 'land', 'hut', [874, 872], 'a hut within sight of the Sunken Crypt, on the Katze Plains', 'tempt', 'night', { title: 'Outcast', lvl: 25 });
T('jb_swordsman', 'Cuno Hartwig', 'm', 'human', 'land', 'yard', [770, 590], 'a sword school outside E-Rantel\'s north wall', 'duel', 'drill', { title: 'Sword teacher', lvl: 25, g2: { col: 'WOOL_BLUE' } });
S('jb_alchemist', 'lizzie', 'Lizzie Bareare', 'land', 'her shop in E-Rantel, or Carne Village once she has moved there', 'make', { at: 'erantel' });
T('jb_red', 'Adele Ransmayr', 'f', 'human', 'arwintar', 'yard', 'arw_house_14', 'the duelling yard of the Imperial Magic Academy, Arwintar', 'duel', 'drill', { title: 'Academy instructor', lvl: 26, g2: { col: 'WOOL_RED' } });
T('jb_lancer', 'Volkmar Reiss', 'm', 'human', 'arwintar', 'yard', 'arw_house_3', 'the drill ground of the Imperial Armoury, Arwintar', 'hold', 'drill', { title: 'Imperial veteran', lvl: 25 });
T('jb_engineer', 'Pella Cogswright', 'f', 'dwarf', 'dwarves', 'workshop', [179, 107, 0, 40], 'a workshop east of the smiths\' row, Feo Jera', 'make', 'smith', { title: 'Inventor', lvl: 22 });

// ---------------- The job advancements ----------------
S('ja_monk', 'zenberu', 'Zenberu Gugu', 'land', 'Dragon Tusk Village, on the Great Lake', 'duel');
T('ja_brawler', 'Dagna Stroud', 'f', 'human', 'land', 'pit', 'er_house_13', 'a back-alley fighting pit in the south of E-Rantel', 'duel', 'late', { title: 'Mistress of the pit', lvl: 33 });
T('ja_grappler', 'Ansel Poole', 'm', 'human', 'holy', 'quay', [58, 84, 3, 26], 'the wrestlers\' corner of the Elmsport docks', 'duel', 'dock', { title: 'Dock worker, called the Anchor', lvl: 32 });
T('ja_gunner', 'Hulda Flintlock', 'f', 'dwarf', 'dwarves', 'range', [127, 50, 1, 40], 'a firing range in Feo Jera', 'marks', 'smith', { title: 'Gunsmith', lvl: 33 });
T('ja_beast_tamer', 'Wido Marsh', 'm', 'human', 'land', 'pens', [548, 336], 'a camp full of beasts at the edge of the Great Forest', 'calm', 'early', { title: 'Keeper of beasts', lvl: 32 });
S('ja_sharpshooter', 'neia', 'Neia Baraja', 'holy', 'the Paladin Order\'s house in Elmsport', 'marks', { g: 'range', near: [136, 66, 0, 26], look: null });
S('ja_paladin', 'remedios', 'Remedios Custodio', 'holy', 'the Paladin Order\'s house in Elmsport', 'tempt', { g: 'yard', near: [118, 66, 0, 26] });
T('ja_dark_knight', 'Aldous Grehm', 'm', 'human', 'land', 'watchtower', [792, 866], 'a ruined watchtower by the Katze Plains', 'tempt', 'night', { title: 'Knight without a banner', lvl: 35 });
T('ja_defender', 'Gunda Steinhauer', 'f', 'human', 'land', 'yard', [880, 712], 'the yard outside E-Rantel\'s east gate', 'hold', 'drill', { title: 'Keeper of the gate', lvl: 33 });
S('ja_berserker', 'gagaran', 'Gagaran', 'capital', 'the inn where Blue Rose stays, Re-Estize', 'duel');
S('ja_warlord', 'gazef', 'Gazef Stronoff', 'capital', 'the Royal Palace of Re-Estize', 'command');
T('ja_weapon_master', 'Kassia Vell', 'f', 'human', 'arwintar', 'pit', 'arw_house_27', 'a gladiators\' ring by the Imperial Arena, Arwintar', 'duel', 'early', { title: 'Champion gladiator', lvl: 35 });
S('ja_samurai', 'brain', 'Brain Unglaus', 'land', 'the hill above the Hillside Cave, in the eastern hills', 'duel', { g: 'reach', near: [884, 280] });
T('ja_duelist', 'Lucien Aumont', 'm', 'human', 'capital', 'yard', [157, 72, 0, 24], 'a fencing school among the manors of Re-Estize', 'duel', 'drill', { title: 'Fencing master', lvl: 34, g2: { col: 'WOOL_WHITE' } });
T('ja_blade_dancer', 'Ilyra Swift', 'f', 'elf', 'argland', 'stage', [82, 147], 'a dancers\' stage in Council City', 'rhythm', 'evening', { title: 'Travelling sword dancer', lvl: 33, g2: { col: 'WOOL_BLUE' } });
T('ja_dragoon', 'Isolde Kerr', 'f', 'human', 'land', 'ledge', [734, 66], 'a high ledge in the Azerlisia Foothills', 'marks', 'early', { title: 'Dragoon', lvl: 35 });
T('ja_halberdier', 'Gerolt Faber', 'm', 'human', 'arwintar', 'yard', 'arw_house_18', 'the palace guards\' yard, Arwintar', 'hold', 'drill', { title: 'Palace guard', lvl: 34 });
T('ja_javelineer', 'Shassa Reedthrower', 'f', 'lizardman', 'land', 'range', [60, 226], 'the west shore of the Great Lake, by Razor Tail Village', 'marks', 'hunter', { title: 'Spear-fisher of the Razor Tail', lvl: 32 });
S('ja_ninja', 'tina', 'Tia and Tina', 'capital', 'the inn where Blue Rose stays, Re-Estize', 'stealth', { pair: 'tia' });
T('ja_assassin', 'Emmeline Grau', 'f', 'human', 'capital', 'cottage', [195, 78, 0, 24], 'a button shop in the quiet north-east of Re-Estize', 'stealth', 'shop', { title: 'Seller of buttons', lvl: 36 });
T('ja_phantom_thief', 'Baron Florian von Estel', 'm', 'human', 'arwintar', 'cottage', 'arw_house_20', 'a fine town house near the palace, Arwintar', 'stealth', 'late', { title: 'A nobleman, he says', lvl: 34, g2: { wall: 'MARBLE', roof: 'ROOF_COPPER' } });
S('ja_elemental', 'fluder', 'Fluder Paradyne', 'arwintar', 'his study by the Imperial Palace, Arwintar', 'riddle', { g: 'study', near: 'arw_house_16', mine: true });
T('ja_chronomancer', 'Ignace Tolliver', 'm', 'human', 'land', 'clocktower', [120, 620], 'a tower where time runs wrong, on the western grassland', 'riddle', 'odd', { title: 'Keeper of the crooked tower', lvl: 36 });
T('ja_illusionist', 'Mirelle Haze', 'f', 'human', 'land', 'cottage', [660, 543], 'a house you cannot always find, off the E-Rantel road', 'riddle', 'odd', { title: 'The lady of the house', lvl: 34, g2: { wall: 'PLASTER', roof: 'ROOF_SLATE' } });
S('ja_necromancer', 'rigrit', 'Rigrit Bers Caurau', 'land', 'a camp among old graves, at the edge of the Katze Plains', 'command', { g: 'graves', near: [760, 884], mine: true });
T('ja_warlock', 'Griet Morrow', 'f', 'human', 'land', 'hut', [398, 186], 'a hut in the deepest part of the Great Forest', 'tempt', 'night', { title: 'The bargainer', lvl: 35 });
T('ja_voidcaller', 'The Hollow Man', 'm', 'human', 'land', 'crater', [944, 958], 'a black crater on the Katze Plains', 'tempt', 'odd', { title: 'Once Elias Thorne', lvl: 37 });
T('ja_magic_sword', 'Tamsin Rook', 'f', 'human', 'argland', 'yard', [108, 134], 'the arcanists\' yard, Council City', 'duel', 'drill', { title: 'Magic swordswoman', lvl: 34, g2: { col: 'WOOL_BLUE' } });
T('ja_sage', 'Osric Blum', 'm', 'human', 'arwintar', 'study', 'arw_house_13', 'the reading garden of the Magic Academy\'s library, Arwintar', 'riddle', 'scholar', { title: 'Librarian', lvl: 34 });
T('ja_arcane_archer', 'Faelan Osk', 'm', 'elf', 'land', 'treetop', [530, 252], 'a lookout in the treetops of the Great Forest', 'marks', 'hunter', { title: 'Watcher in the leaves', lvl: 34 });
T('ja_priest', 'High Priestess Walburga Senn', 'f', 'human', 'capital', 'shrine', [40, 150, 1, 24], 'the healers\' garden of the Temple of the Four, Re-Estize', 'heal', 'temple', { title: 'High Priestess', lvl: 35 });
T('ja_spiritualist', 'Gerda Lohr', 'f', 'human', 'land', 'shrine', [320, 456], 'a shrine to the dead of the raid, Hollin Hamlet', 'calm', 'night', { title: 'Keeper of the shrine', lvl: 31 });
T('ja_exorcist', 'Father Matteo Rusk', 'm', 'human', 'holy', 'chapel', [92, 60, 0, 26], 'the harbour chapel, Elmsport', 'read', 'temple', { title: 'Exorcist', lvl: 34 });
S('ja_shaman', 'crusch', 'Crusch Lulu', 'land', 'Red Eye Village, on the Great Lake', 'calm');
T('ja_summoner', 'Wil Ferncastle', 'm', 'human', 'land', 'spring', [430, 226], 'a hidden spring in the Great Forest', 'calm', 'hermit', { title: 'Friend of small spirits', lvl: 32 });
T('ja_shapeshifter', 'Bryn Threeshapes', 'f', 'human', 'land', 'den', [566, 288], 'a den in the eastern Great Forest', 'stealth', 'hunter', { title: 'Not always a person', lvl: 33 });
T('ja_prophet', 'Brother Caspian Dole', 'm', 'human', 'holy', 'den', [160, 28], 'a hermit\'s cave above Elmsport', 'read', 'hermit', { title: 'Hermit', lvl: 34 });
T('ja_stargazer', 'Odile Sternberg', 'f', 'human', 'land', 'observatory', [658, 52], 'an observatory on a peak in the Azerlisia Foothills', 'riddle', 'night', { title: 'Astronomer', lvl: 34 });
T('ja_fortune', 'Marchetta Bell', 'f', 'human', 'arwintar', 'tent', 'arw_house_12', 'a tent by the market, Arwintar', 'read', 'evening', { title: 'Fortune teller', lvl: 32, g2: { col: 'WOOL_RED' } });
T('ja_dancer', 'Coralie Duval', 'f', 'human', 'arwintar', 'stage', 'arw_house_11', 'a small theatre in Arwintar', 'rhythm', 'evening', { title: 'First dancer of the little theatre', lvl: 33 });
T('ja_minstrel', 'Silvan Reed', 'm', 'human', 'capital', 'stage', [127, 75, 0, 24], 'a garden stage among the manors of Re-Estize', 'rhythm', 'evening', { title: 'Minstrel', lvl: 32, g2: { col: 'CLOTH_GREEN' } });
T('ja_war_drummer', 'Gruhl Deepdrum', 'm', 'lizardman', 'land', 'pit', [196, 270], 'the drumming ground of the Small Fang, by the Great Lake', 'rhythm', 'early', { title: 'War drummer of the Small Fang', lvl: 33 });
S('ja_apothecary', 'nfirea', 'Nfirea Bareare', 'land', 'the Bareares\' shop in E-Rantel, or Carne Village once they have moved there', 'heal');
T('ja_transmuter', 'Nix Coppertongue', 'm', 'goblin', 'argland', 'workshop', [95, 160], 'a workshop in Council City', 'make', 'smith', { title: 'Transmuter', lvl: 33 });
T('ja_philosopher', 'Ambrosius Goldt', 'm', 'human', 'land', 'cottage', 'er_house_7', 'a rich scholar\'s house in E-Rantel', 'trade', 'scholar', { title: 'Philosopher, and very well off', lvl: 33, g2: { wall: 'BRICK', roof: 'ROOF_SLATE' } });
T('ja_machinist', 'Captain Renate Kessel', 'f', 'human', 'arwintar', 'golemhall', 'arw_house_8', 'the siege yard by the south-west wall, Arwintar', 'make', 'smith', { title: 'Captain of engines', lvl: 34 });
T('ja_artificer', 'Wendel Fennimore', 'm', 'human', 'argland', 'workshop', [147, 160], 'a workshop full of ticking things, Council City', 'make', 'smith', { title: 'Artificer', lvl: 33 });
T('ja_golemsmith', 'Orrik Claymaker', 'm', 'dwarf', 'dwarves', 'golemhall', [201, 60, 3, 40], 'a hall of half-built golems, Feo Jera', 'make', 'smith', { title: 'Golemsmith', lvl: 34 });

// ---------------- The racial advancements ----------------
T('ra_champion', 'Maro Strahl', 'm', 'human', 'arwintar', 'pit', 'arw_house_28', 'a champions\' ring near the Imperial Arena, Arwintar', 'duel', 'early', { title: 'Champion of the arena', lvl: 36 });
T('ra_gifted', 'Sister Philippa Ehren', 'f', 'human', 'theocracy', 'study', 'holy_house_24', 'a quiet school in the Holy City of the Slane Theocracy', 'riddle', 'temple', { title: 'Finder of the gifted', lvl: 35 });
T('ra_survivor', 'Jette Brun', 'f', 'human', 'land', 'cottage', [346, 408], 'the last house of Hollin Hamlet', 'hold', 'hunter', { title: 'The one who lived', lvl: 30 });
T('ra_wood', 'Orlin Greenhand', 'm', 'elf', 'land', 'range', [456, 262], 'a glade in the Great Forest of Tob', 'marks', 'hunter', { title: 'Wood elf', lvl: 35 });
T('ra_high', 'Magister Ilvanna Sol', 'f', 'elf', 'argland', 'study', [107, 81], 'the garden of the arcanists\' house, Council City', 'riddle', 'scholar', { title: 'High elf', lvl: 36 });
T('ra_grove', 'Eirlys', 'f', 'elf', 'land', 'oldtree', [262, 258], 'an ancient tree by the Great Lake', 'heal', 'hermit', { title: 'Grove keeper', lvl: 36 });
T('ra_shadow', 'Vaska Duskwell', 'f', 'dark_elf', 'land', 'den', [372, 262], 'a dark hollow in the Great Forest', 'stealth', 'night', { title: 'Shadow elf', lvl: 35 });
T('ra_wildheart', 'Rhun Tawnymane', 'm', 'dark_elf', 'land', 'pens', [404, 346], 'a camp near the Wise King\'s Hollow', 'calm', 'early', { title: 'Wildheart', lvl: 34 });
T('ra_thorn', 'Ivenna Briar', 'f', 'dark_elf', 'land', 'bramble', [342, 226], 'a hollow in the brambles of the Great Forest', 'hold', 'hermit', { title: 'Thorn mage', lvl: 35 });
T('ra_stone', 'Dorna Bridgewarden', 'f', 'dwarf', 'dwarves', 'yard', [131, 93, 2, 40], 'the bridge garrison\'s yard, Feo Jera', 'hold', 'drill', { title: 'Warden of the bridge', lvl: 35 });
S('ra_runesmith', 'gondo', 'Gondo Firebeard', 'dwarves', 'Feo Jera, until he goes with the Sorcerer King', 'make');
T('ra_forge', 'Hargrim Cinderfist', 'm', 'dwarf', 'dwarves', 'lavaforge', [195, 119, 2, 40], 'a forge over the lava, Feo Jera', 'make', 'smith', { title: 'Forge warrior', lvl: 36 });
T('ra_hobgoblin', 'Big Skorr', 'm', 'goblin', 'land', 'pit', [642, 200], 'a fighting ring outside the Goblin Camp', 'duel', 'early', { title: 'Hobgoblin', lvl: 32 });
T('ra_cutthroat', 'Snicket', 'f', 'goblin', 'land', 'den', [534, 292], 'a hideout off the forest trail', 'stealth', 'night', { title: 'Cutthroat', lvl: 31 });
T('ra_hexer', 'Granny Mub', 'f', 'goblin', 'land', 'hut', [600, 204], 'a hut below the Goblin Camp', 'make', 'hermit', { title: 'Hexer', lvl: 33 });
T('ra_alpha', 'Ulfhild Graymane', 'f', 'werewolf', 'land', 'den', [604, 252], 'the den of a pack in the Great Forest', 'command', 'night', { title: 'Alpha of the pack', lvl: 36 });
T('ra_moon_hunter', 'Varg Palewatch', 'm', 'werewolf', 'land', 'oldfield', [842, 846], 'a hunter\'s stand at the edge of the Katze Plains', 'stealth', 'night', { title: 'Moon hunter', lvl: 34 });
T('ra_wolf_priest', 'Ranulf Softhowl', 'm', 'werewolf', 'land', 'stones', [444, 170], 'standing stones in the Great Forest', 'heal', 'night', { title: 'Wolf priest', lvl: 35 });
T('ra_wyrmling', 'Kharazel', 'f', 'dragonoid', 'land', 'ledge', [776, 48], 'a peak in the Azerlisia Foothills', 'duel', 'early', { title: 'Daughter of dragons', lvl: 38, g2: { col: 'WOOL_RED' } });
S('ra_dragon_fist', 'sebas', 'Sebas Tian', 'capital', 'a rented house in the noble quarter of Re-Estize', 'tempt');
S('ra_dragon_sage', 'platinum', 'Tsaindorcus Vaision', 'argland', 'the Platinum Dragon Lord\'s house, Council City', 'riddle', { g: 'study', near: [173, 82], mine: true });
T('ra_predatory', 'Gulp', 'm', 'slime', 'land', 'spring', [238, 290], 'the marsh by the Great Lake', 'hold', 'odd', { title: 'Always hungry', lvl: 33 });
T('ra_doppelganger', 'Everard Plain', 'm', 'slime', 'capital', 'cottage', [199, 91, 0, 24], 'an ordinary house in Re-Estize', 'read', 'shop', { title: 'An ordinary townsman', lvl: 34, poses: 'human' });
T('ra_acid_ooze', 'Drip', 'f', 'slime', 'land', 'crater', [566, 112], 'a pit beside the Old Iron Mine', 'marks', 'odd', { title: 'Do not touch', lvl: 33 });
T('ra_blood_knight', 'Sir Corvane Valdis', 'm', 'vampire', 'land', 'chapel', [856, 958], 'a ruined chapel on the Katze Plains', 'duel', 'night', { title: 'Blood knight', lvl: 38 });
S('ra_blood_mage', 'evileye', 'Evileye', 'capital', 'the inn where Blue Rose stays, Re-Estize', 'riddle');
T('ra_night_stalker', 'Lenore Wick', 'f', 'vampire', 'land', 'watchtower', 'er_house_6', 'a walled-off tower in E-Rantel, and only at night', 'stealth', 'nightonly', { title: 'Night stalker', lvl: 36 });
T('ra_skeleton_warrior', 'Marshal Ostwin', 'm', 'skeleton', 'land', 'oldfield', [924, 938], 'an old battle line on the Katze Plains', 'duel', 'odd', { title: 'Still at his post', lvl: 35 });
T('ra_skeleton_archer', 'Bryde Hollow-Eye', 'f', 'skeleton', 'land', 'range', [964, 902], 'a lane of bones and targets on the Katze Plains', 'marks', 'odd', { title: 'Skeleton archer', lvl: 34 });
T('ra_elder_lich', 'Magister Theodric Vane', 'm', 'skeleton', 'land', 'study', [928, 884], 'a study beside the Sunken Crypt', 'riddle', 'odd', { title: 'Elder lich', lvl: 38, g2: { wall: 'DARKSTONE', floor: 'STONEBRICK' } });
T('ra_ghoul', 'Marrow Jack', 'm', 'zombie', 'land', 'graves', [616, 680], 'old graves outside E-Rantel\'s west wall, behind the cemetery', 'stealth', 'nightonly', { title: 'Ghoul', lvl: 33 });
T('ra_grave_brute', 'Lump', 'm', 'zombie', 'land', 'graves', [838, 918], 'a row of open graves on the Katze Plains', 'hold', 'odd', { title: 'Grave brute', lvl: 34 });
T('ra_plague_priest', 'Sister Blight', 'f', 'zombie', 'land', 'chapel', [884, 926], 'a fallen chapel near the Sunken Crypt', 'make', 'odd', { title: 'Plague priestess', lvl: 35 });
T('ra_wraith', 'Gray Annika', 'f', 'ghost', 'land', 'graves', [806, 942], 'a lonely grave on the Katze Plains', 'stealth', 'night', { title: 'Wraith', lvl: 35 });
T('ra_poltergeist', 'Crispin Knock', 'm', 'ghost', 'land', 'cottage', 'er_house_1', 'a haunted house in E-Rantel', 'marks', 'night', { last: 'stairs', title: 'Late butler of this house', lvl: 32, g2: { wall: 'DARK_PLANKS', roof: 'ROOF_SLATE' } });
T('ra_phantom_mage', 'Magister Wilhelmine Aster', 'f', 'ghost', 'arwintar', 'study', 'arw_house_25', 'a closed-off study of the Magic Academy, Arwintar, at night', 'riddle', 'nightonly', { title: 'Late professor of the Academy', lvl: 35 });
T('ra_angel_knight', 'Auriane', 'f', 'angel', 'holy', 'shrine', [80, 26], 'a shrine on the cliff above Elmsport', 'hold', 'drill', { title: 'Angel knight', lvl: 37 });
T('ra_archangel', 'Cassiath', 'm', 'angel', 'land', 'ledge', [622, 56], 'a peak in the Azerlisia Foothills', 'marks', 'early', { title: 'Archangel', lvl: 38, g2: { col: 'WOOL_WHITE' } });
T('ra_guardian_angel', 'Meriel', 'f', 'angel', 'land', 'shrine', [512, 452], 'a shrine beside Carne Village', 'heal', 'temple', { title: 'Guardian angel', lvl: 36 });
T('ra_fallen_archangel', 'Azmarel', 'm', 'fallen_angel', 'land', 'chapel', [700, 516], 'a ruined chapel on the plain north of E-Rantel', 'command', 'night', { title: 'Fallen archangel', lvl: 38 });
T('ra_knight_ruin', 'Dame Ysmene', 'f', 'fallen_angel', 'land', 'oldfield', [872, 998], 'an old battlefield on the Katze Plains', 'duel', 'odd', { title: 'Knight of ruin', lvl: 37 });
T('ra_apostate', 'Brother Lucan', 'm', 'fallen_angel', 'land', 'cottage', 'er_house_10', 'the pilgrims\' house in the south of E-Rantel', 'tempt', 'temple', { title: 'A pilgrim', lvl: 35 });
T('ra_war_automaton', 'Rampart Nine', 'm', 'automaton', 'dwarves', 'yard', [178, 33, 0, 40], 'a proving yard in Feo Jera', 'hold', 'odd', { title: 'War automaton', lvl: 37 });
T('ra_gunner_frame', 'Peregrine', 'f', 'automaton', 'land', 'range', [514, 88], 'a firing lane above the Old Iron Mine', 'marks', 'odd', { title: 'Gunner frame', lvl: 36 });
T('ra_mage_frame', 'Trill', 'f', 'automaton', 'arwintar', 'study', 'arw_house_24', 'a workroom of the Magic Academy, Arwintar', 'riddle', 'scholar', { title: 'Mage frame, third of three', lvl: 36 });

for (const m of Object.values(MENTORS)) { m.kind = m.id.startsWith('jb_') ? 'base' : m.id.startsWith('ja_') ? 'job' : 'race'; m.who = m.npc || 'm_' + m.id; const s = MENTOR_SPOTS[m.id]; if (s) m.spot = s; }
export const MENTOR_IDS = Object.keys(MENTORS);
// where someone's own ground is on their map, [x, z]: some are set down on the lot of a house, and named for it
export const groundAt = (id) => { const s = MENTOR_SPOTS[id]; return !s ? null : typeof s[0] === 'string' ? MENTOR_LOTS[id] || null : [s[0], s[1]]; };
// who teaches: the mentor's record for the npc id, or null
export const MENTOR_OF = Object.fromEntries(MENTOR_IDS.flatMap((k) => [[MENTORS[k].who, k], ...(MENTORS[k].pair ? [[MENTORS[k].pair, k]] : [])]));
// the grounds on one map, ready for world/grounds.js addGrounds: { id, kind, x, z, rot, town, house, ... }
export function groundsOn(map, B) {
  return MENTOR_IDS.map((k) => MENTORS[k]).filter((m) => m.map === map && m.g && m.spot).map((m) => {
    const [a, b, c] = m.spot, o = typeof a === 'string' ? { house: a, rot: b } : { x: a, z: b, rot: c };
    return { id: m.id, kind: m.g, ...o, ...(m.spot[3] ? { y: m.spot[3], town: 1 } : {}), ...Object.fromEntries(Object.entries(m.g2 || {}).map(([k, v]) => [k, B[v]])) };
  });
}

// ---------------- The guests who teach ----------------
// Frieren took this road herself (docs/CLASS_PLAN.md "Guests"): she is an Archmage when you meet her. Rudeus fights and
// heals with the same two hands, and has taught children, nobles and a sister or two.
G('gu_elemental', 'ja_elemental', 'frieren', 'Frieren', 'on the roads between Hollin, Carne and E-Rantel; she is never anywhere for long', 'marks');
G('gu_sage', 'ja_sage', 'rudeus', 'Rudeus Greyrat', 'on the road, from town to town, wherever there is a smith', 'heal');
