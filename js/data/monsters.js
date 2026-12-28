import { BOSS_GEAR, CANON_HOLDERS } from './treasure.js';
import { RELIC_MONSTERS } from './legends.js';
import { BOSS_MONSTERS } from './bosses.js';
import { CALLED_MONSTERS } from './called.js';
import { PURGATORY_MONSTERS } from './hellsing.js';
import { HUNTER_MONSTERS } from './hunter.js';
import { CANON_SUMMONS } from './canon_magic.js';
import { TOMB_KITS, TOMB_SUMMONS } from './tombkits.js';
// Creatures and enemy archetypes. Stats derive from level; mult scales them for elites and bosses.
// tags: beast | humanoid | human | demihuman | undead | demon | angel | construct | boss | summon
// model: a preset name from render/models.js. loot: [[itemId, chance, min, max]]. coin: [min,max] copper.

export const MONSTERS = {
  jj_general: { name: "Mahoraga", lvl: 65, model: "jj_general", tags: ["spirit"], hp: 2, atk: 1.4, def: 1.2, move: 5, abilities: ["attack","brutal_swing","regen_troll"], art: { adapt: 0.1, adaptMost: 6 }, stays: true, loot: [] },
  jj_agito: { name: "Agito", lvl: 55, model: "jj_agito", tags: ["spirit"], hp: 1.4, atk: 1.1, def: 1, move: 6, abilities: ["attack","thunderball","regen_troll"], loot: [] },
  // --- Beasts ---
  wolf: { name: 'Grey Wolf', lvl: 2, model: 'wolf', tags: ['beast'], hp: 0.8, atk: 0.85, def: 0.6, eva: 8, move: 6, abilities: ['bite', 'howl'], loot: [['wolf_pelt', 0.8, 1, 1], ['raw_meat', 0.7, 1, 2]], coin: [0, 0], dtype: 'pierce' },
  dire_wolf: { name: 'Dire Wolf', lvl: 7, model: 'dire_wolf', tags: ['beast'], hp: 1.1, atk: 1.05, def: 0.8, eva: 6, move: 6, abilities: ['bite', 'howl'], loot: [['wolf_pelt', 1, 1, 2], ['raw_meat', 0.8, 1, 3]], coin: [0, 0], dtype: 'pierce' },
  boar: { name: 'Wild Boar', lvl: 3, model: 'boar', tags: ['beast'], hp: 1.1, atk: 0.9, def: 1, move: 5, abilities: ['bite'], loot: [['boar_hide', 0.85, 1, 1], ['raw_meat', 0.9, 1, 3]], coin: [0, 0], dtype: 'pierce' },
  hamsuke: { name: 'Wise King of the Forest', kind: 'Magical Beast', lvl: 30, model: 'hamster', tags: ['beast', 'boss'], hp: 3.2, atk: 1.4, def: 1.2, eva: 10, move: 5, abilities: ['bite', 'tail_lash', 'fear_aura'], loot: [], coin: [0, 0], dtype: 'slash', unique: true,
    desc: 'A giant silver-furred beast that has ruled the southern Great Forest for two centuries. Its tail is like a steel whip.' },
  soul_eater: { name: 'Soul Eater', lvl: 34, model: 'soul_eater', tags: ['undead', 'beast', 'boss'], hp: 2.6, atk: 1.4, def: 1.1, move: 6, abilities: ['bite', 'fear_aura', 'drain_strike'], loot: [['ectoplasm', 1, 2, 4], ['bone_dust', 1, 2, 5]], coin: [0, 0], resist: { negative: -1, holy: 1.5, poison: 0 }, immune: ['poison', 'sleep', 'fear', 'charm'] },

  // --- Goblins and their kin ---
  goblin: { name: 'Goblin', lvl: 1, model: 'goblin', tags: ['humanoid', 'demihuman'], hp: 0.75, atk: 0.75, def: 0.6, eva: 8, move: 4, abilities: ['attack', 'dirty_trick'], loot: [['goblin_ear', 1, 1, 1], ['rations', 0.15, 1, 1]], coin: [2, 12], dtype: 'blunt', flee: 0.3 },
  goblin_archer: { name: 'Goblin Archer', lvl: 2, model: 'goblin_archer', tags: ['humanoid', 'demihuman'], hp: 0.7, atk: 0.8, def: 0.5, eva: 8, move: 4, ranged: 5, abilities: ['attack'], loot: [['goblin_ear', 1, 1, 1]], coin: [2, 14], dtype: 'pierce', flee: 0.3 },
  goblin_shaman: { name: 'Goblin Shaman', lvl: 4, model: 'goblin_shaman', tags: ['humanoid', 'demihuman'], hp: 0.7, atk: 0.6, def: 0.5, mag: 1.0, move: 4, abilities: ['thorn_lash', 'light_healing', 'attack'], loot: [['goblin_ear', 1, 1, 1], ['mushroom', 0.6, 1, 3], ['enfine_herb', 0.4, 1, 2]], coin: [5, 30], dtype: 'blunt' },
  hobgoblin: { name: 'Hobgoblin', lvl: 5, model: 'hobgoblin', tags: ['humanoid', 'demihuman'], hp: 1.1, atk: 1.0, def: 1.1, move: 4, abilities: ['attack', 'power_strike', 'war_shout'], loot: [['goblin_ear', 1, 1, 1], ['handaxe_iron', 0.15, 1, 1]], coin: [10, 50], dtype: 'slash' },
  // the camp's chieftain (this game's): the biggest hobgoblin in it, who keeps the rest in line; beat him in his camp
  // and a monster may take it for a lair (rpg/lair.js)
  goblin_chief: { name: 'Goblin Chieftain', lvl: 7, model: 'hobgoblin', look: { scale: 1.2, armorCol: 0x5a2a1a, cape: 0x6a1a1a }, tags: ['humanoid', 'demihuman'], hp: 1.4, atk: 1.15, def: 1.1, move: 4, abilities: ['attack', 'power_strike', 'war_shout'], loot: [['goblin_ear', 1, 1, 1], ['handaxe_iron', 0.5, 1, 1], ['gemstone', 0.15, 1, 1]], coin: [40, 160], dtype: 'slash',
    desc: 'The biggest hobgoblin in the Goblin Camp, with a red rag for a cloak. He keeps the rest in line by beating whoever looks at him wrong.' },
  // The goblin army of the second Horn of the Goblin General (sim/director.js carne_third: the Third Battle of Carne
  // Village). The story names the corps (heavy infantry, archers, mages, clerics, the Redcaps); their looks and kits
  // here are this game's.
  goblin_heavy: { name: 'Goblin Heavy Infantryman', lvl: 12, model: 'goblin_heavy', tags: ['humanoid', 'demihuman'], hp: 1.35, atk: 1.05, def: 1.45, move: 3, abilities: ['attack', 'shield_bash', 'power_strike'], loot: [], coin: [0, 0], dtype: 'slash',
    desc: 'A goblin of the Heavy Infantry Corps of the Goblin General\'s army, in plate, behind a tower shield, in a line that does not bend.' },
  goblin_bowman: { name: 'Goblin Corps Archer', lvl: 11, model: 'goblin_archer', tags: ['humanoid', 'demihuman'], hp: 0.85, atk: 1.0, def: 0.7, eva: 8, move: 4, ranged: 6, abilities: ['attack', 'aimed_shot'], loot: [], coin: [0, 0], dtype: 'pierce',
    desc: 'A goblin bowman of the Goblin General\'s army. They shoot in volleys, on a word.' },
  goblin_mage: { name: 'Goblin Mage', lvl: 12, model: 'goblin_mage', tags: ['humanoid', 'demihuman'], hp: 0.8, atk: 0.6, def: 0.6, mag: 1.15, move: 4, ranged: 5, abilities: ['magic_arrow', 'fireball', 'attack'], loot: [], coin: [0, 0], dtype: 'arcane',
    desc: 'A goblin magic caster of the Goblin General\'s army.' },
  goblin_cleric: { name: 'Goblin Cleric', lvl: 12, model: 'goblin_cleric', tags: ['humanoid', 'demihuman'], hp: 0.9, atk: 0.7, def: 0.8, mag: 1.05, move: 4, abilities: ['light_healing', 'middle_cure', 'bless', 'attack'], loot: [], coin: [0, 0], dtype: 'blunt',
    desc: 'A goblin priest of the Goblin General\'s army, who keeps the line on its feet.' },
  redcap: { name: 'Redcap Goblin', lvl: 30, model: 'redcap', tags: ['humanoid', 'demihuman'], hp: 1.4, atk: 1.4, def: 1.1, eva: 6, move: 5, abilities: ['attack', 'power_strike', 'cleave'], loot: [], coin: [0, 0], dtype: 'slash',
    desc: 'A Redcap of the Goblin General\'s army: far stronger than any goblin has a right to be, and merciless with a beaten enemy.' },
  carne_militia: { name: 'Carne Archer', lvl: 4, model: 'carne_militia', tags: ['humanoid', 'human'], hp: 0.8, atk: 0.85, def: 0.7, move: 4, ranged: 6, abilities: ['attack'], loot: [], coin: [0, 0], dtype: 'pierce',
    desc: 'A villager of Carne with a hunting bow. The goblins have been teaching them to shoot.' },
  quagoa: { name: 'Quagoa', lvl: 7, model: 'goblin', look: { skin: 0x4a3a30, armor: 'hide', armorCol: 0x3a3028, weapon: 'none', scale: 0.85 }, tags: ['humanoid', 'demihuman'], hp: 1.1, atk: 1.05, def: 1.25, move: 4, abilities: ['attack', 'brutal_swing'], loot: [['iron_ore', 0.4, 1, 2], ['gemstone', 0.06, 1, 1]], coin: [5, 30], dtype: 'slash', resist: { pierce: 0.8 },
    desc: 'A mole-like demi-human of the deep tunnels with fur hard enough to turn a blade. They eat ore, and dwarves.' },
  quagoa_lord: { name: 'Quagoa Clan Lord', lvl: 12, model: 'hobgoblin', look: { skin: 0x3a2e26, armor: 'hide', armorCol: 0x2e2620, scale: 1.1 }, tags: ['humanoid', 'demihuman'], hp: 1.5, atk: 1.2, def: 1.35, move: 4, abilities: ['attack', 'brutal_swing', 'war_shout'], loot: [['mithril_ore', 0.5, 1, 2], ['gemstone', 0.3, 1, 1]], coin: [30, 120], dtype: 'slash', resist: { pierce: 0.7, slash: 0.85 } },
  ogre: { name: 'Ogre', lvl: 9, model: 'ogre', tags: ['humanoid', 'demihuman'], hp: 1.7, atk: 1.25, def: 0.8, eva: -5, move: 4, abilities: ['attack', 'brutal_swing'], loot: [['ogre_tusk', 0.9, 1, 2]], coin: [15, 90], dtype: 'blunt' },
  // the champion of the Imperial Arena (rpg/arena.js). Go Gin and his race are from the story; his level and build here are this game's guess
  go_gin: { name: 'Go Gin, the Martial Lord', lvl: 33, model: 'troll', tags: ['humanoid', 'demihuman', 'boss'], hp: 2.7, atk: 1.45, def: 1.3, eva: 0, move: 4, abilities: ['attack', 'brutal_swing', 'power_strike', 'fortress', 'ability_boost', 'regen_troll'], loot: [], coin: [0, 0], dtype: 'blunt', unique: true, resist: { fire: 1.5, acid: 1.5 },
    desc: 'Champion of the Imperial Arena: a war troll, a rare kind of troll bred for battle, who has learned the martial arts as only seasoned warriors do. His wounds close unless fire has touched them.' },
  troll: { name: 'Troll', lvl: 18, model: 'troll', tags: ['humanoid', 'demihuman'], hp: 2.0, atk: 1.25, def: 0.9, eva: -5, move: 4, abilities: ['attack', 'brutal_swing', 'regen_troll'], loot: [['troll_hide', 0.9, 1, 1]], coin: [40, 200], dtype: 'blunt', resist: { fire: 1.5, acid: 1.5 } },

  // --- Humans: bandits, mercenaries, soldiers ---
  bandit: { name: 'Bandit', lvl: 3, model: 'bandit', tags: ['humanoid', 'human'], hp: 0.9, atk: 0.9, def: 0.9, move: 4, abilities: ['attack', 'power_strike'], loot: [['shortsword_iron', 0.12, 1, 1], ['leather', 0.2, 1, 1], ['potion_minor', 0.1, 1, 1], ['bread', 0.3, 1, 2]], coin: [10, 60], dtype: 'slash', flee: 0.25, gear: { main: 'shortsword_iron', body: 'leather_armor' } },
  bandit_archer: { name: 'Bandit Archer', lvl: 3, model: 'bandit', look: { weapon: 'bow', metal: 'wood' }, tags: ['humanoid', 'human'], hp: 0.8, atk: 0.9, def: 0.7, move: 4, ranged: 6, abilities: ['attack', 'aimed_shot'], loot: [['shortbow', 0.15, 1, 1]], coin: [10, 50], dtype: 'pierce', flee: 0.25 },
  mercenary: { name: 'Death Contract Mercenary', lvl: 8, model: 'mercenary', tags: ['humanoid', 'human'], hp: 1.0, atk: 1.0, def: 1.1, move: 4, abilities: ['attack', 'power_strike', 'fortress'], loot: [['chainshirt_iron', 0.08, 1, 1], ['potion_minor', 0.25, 1, 1], ['longsword_iron', 0.1, 1, 1]], coin: [40, 160], dtype: 'slash' },
  merc_captain: { name: 'Death Contract Lieutenant', lvl: 14, model: 'merc_captain', tags: ['humanoid', 'human'], hp: 1.4, atk: 1.15, def: 1.1, move: 4, abilities: ['attack', 'power_strike', 'ability_boost', 'war_cry'], loot: [['longsword_steel', 0.3, 1, 1], ['potion_healing', 0.6, 1, 2]], coin: [200, 600], dtype: 'slash' },
  brain: { name: 'Brain Unglaus', lvl: 30, model: 'brain', tags: ['humanoid', 'human', 'boss'], hp: 2.2, atk: 1.35, def: 1.0, eva: 25, move: 5, abilities: ['attack', 'instant_slash', 'instantaneous_flash', 'domain', 'evasion', 'ability_boost'], loot: [['katana_brain', 1, 1, 1], ['manual_instantaneous_flash', 1, 1, 1], ['manual_nail_clipper', 1, 1, 1]], coin: [500, 1500], dtype: 'slash', unique: true,
    desc: 'Once Gazef Stronoff\'s rival. Now the Death Contract\'s champion: a swordsman of terrifying speed.' },
  knight_disguised: { name: 'Knight in Imperial Armour', lvl: 7, model: 'knight_disguised', tags: ['humanoid', 'human'], hp: 1.1, atk: 1.0, def: 1.3, move: 4, abilities: ['attack', 'power_strike', 'shield_bash'], loot: [['longsword_iron', 0.2, 1, 1], ['iron_shield', 0.15, 1, 1], ['banded_iron', 0.05, 1, 1]], coin: [20, 90], dtype: 'slash',
    desc: 'Wears the Baharuth Empire\'s armour. Something about their prayers sounds like the Theocracy.' },
  scripture: { name: 'Sunlight Scripture Caster', lvl: 14, model: 'scripture', tags: ['humanoid', 'human'], hp: 1.0, atk: 0.7, def: 0.9, mag: 1.15, move: 4, ranged: 5, abilities: ['holy_smite', 'summon_angel', 'protection', 'light_healing'], loot: [['holy_water', 0.6, 1, 2], ['potion_healing', 0.3, 1, 1]], coin: [50, 200], dtype: 'holy' },
  nigun: { name: 'Nigun Grid Luin', lvl: 26, model: 'nigun', tags: ['humanoid', 'human', 'boss'], hp: 2.0, atk: 0.9, def: 1.0, mag: 1.4, move: 4, ranged: 6, abilities: ['holy_smite', 'summon_angel', 'protection', 'middle_cure', 'turn_undead'], loot: [['potion_greater', 1, 1, 1]], coin: [300, 900], dtype: 'holy', unique: true,
    desc: 'Leader of the Theocracy\'s Sunlight Scripture. Commands summoned angels.' },
  soldier: { name: 'Kingdom Soldier', lvl: 5, model: 'soldier', tags: ['humanoid', 'human'], hp: 1.0, atk: 0.95, def: 1.0, move: 4, abilities: ['attack', 'shield_bash'], loot: [['spear_iron', 0.15, 1, 1]], coin: [5, 40], dtype: 'pierce' },
  guard: { name: 'City Guard', lvl: 9, model: 'guard', tags: ['humanoid', 'human'], hp: 1.15, atk: 1.0, def: 1.15, move: 4, abilities: ['attack', 'shield_bash', 'fortress', 'taunt'], loot: [['spear_iron', 0.2, 1, 1], ['potion_minor', 0.3, 1, 1]], coin: [10, 60], dtype: 'pierce' },
  // The armies at the Katze Plains (rpg/war.js sets their levels for each battle)
  levy: { name: 'Kingdom Levy', lvl: 2, model: 'levy', tags: ['humanoid', 'human'], hp: 0.8, atk: 0.8, def: 0.7, move: 4, abilities: ['attack'], loot: [['spear_iron', 0.05, 1, 1], ['bread', 0.3, 1, 1]], coin: [0, 8], dtype: 'pierce' },
  kingdom_archer: { name: 'Kingdom Bowman', lvl: 4, model: 'kingdom_archer', tags: ['humanoid', 'human'], hp: 0.85, atk: 0.9, def: 0.8, move: 4, ranged: 6, abilities: ['attack', 'aimed_shot'], loot: [['shortbow', 0.1, 1, 1]], coin: [2, 20], dtype: 'pierce' },
  kingdom_knight: { name: 'Noble\'s Knight', lvl: 9, model: 'knight_kingdom', tags: ['humanoid', 'human'], hp: 1.15, atk: 1.05, def: 1.25, move: 4, abilities: ['attack', 'power_strike', 'shield_bash', 'charge'], loot: [['longsword_iron', 0.15, 1, 1], ['iron_shield', 0.1, 1, 1]], coin: [20, 90], dtype: 'slash' },
  kingdom_standard: { name: 'Royal Standard-bearer', lvl: 6, model: 'kingdom_standard', tags: ['humanoid', 'human'], hp: 1.1, atk: 0.85, def: 1.05, move: 4, abilities: ['attack', 'war_cry'], loot: [], coin: [5, 30], dtype: 'pierce' },
  imperial_archer: { name: 'Imperial Archer', lvl: 10, model: 'imperial_archer', tags: ['humanoid', 'human'], hp: 1.0, atk: 1.0, def: 1.1, move: 4, ranged: 7, abilities: ['attack', 'aimed_shot'], loot: [['longbow_iron', 0.08, 1, 1]], coin: [20, 80], dtype: 'pierce' },
  imperial_mage: { name: 'Imperial Arcane Caster', lvl: 12, model: 'imperial_mage', tags: ['humanoid', 'human'], hp: 0.85, atk: 0.7, def: 0.8, mag: 1.1, move: 4, ranged: 5, abilities: ['magic_arrow', 'fireball'], loot: [['mana_potion', 0.25, 1, 1]], coin: [20, 90], dtype: 'arcane' },
  imperial_standard: { name: 'Imperial Standard-bearer', lvl: 12, model: 'imperial_standard', tags: ['humanoid', 'human'], hp: 1.25, atk: 0.9, def: 1.3, move: 4, abilities: ['attack', 'war_cry', 'fortress'], loot: [], coin: [20, 90], dtype: 'pierce' },
  imperial_captain: { name: 'Imperial Knight Captain', lvl: 16, model: 'imperial_captain', tags: ['humanoid', 'human'], hp: 1.45, atk: 1.15, def: 1.4, move: 4, abilities: ['attack', 'power_strike', 'fortress', 'war_cry', 'shield_bash'], loot: [['longsword_steel', 0.3, 1, 1], ['potion_healing', 0.3, 1, 1]], coin: [80, 260], dtype: 'slash' },
  imperial: { name: 'Imperial Knight', lvl: 14, model: 'imperial', tags: ['humanoid', 'human'], hp: 1.3, atk: 1.1, def: 1.35, move: 4, abilities: ['attack', 'power_strike', 'fortress', 'shield_bash'], loot: [['longsword_steel', 0.15, 1, 1]], coin: [40, 180], dtype: 'slash' },
  cultist: { name: 'Zurrernorn Cultist', lvl: 6, model: 'cultist', tags: ['humanoid', 'human'], hp: 0.9, atk: 0.8, def: 0.8, mag: 1.0, move: 4, abilities: ['touch_of_undeath', 'fear', 'attack'], loot: [['bone_dust', 0.6, 1, 2], ['tome_negative_energy', 0.04, 1, 1], ['dark_salve', 0.25, 1, 1]], coin: [10, 80], dtype: 'negative' },
  khajit: { name: 'Khajit Dale Badantel', lvl: 22, model: 'khajit', tags: ['humanoid', 'human', 'boss'], hp: 1.9, atk: 0.8, def: 0.9, mag: 1.35, move: 4, ranged: 6, abilities: ['touch_of_undeath', 'fear', 'summon_bones', 'negative_burst', 'summon_dragon'], loot: [['staff_deathcult', 1, 1, 1], ['tome_negative_energy', 0.5, 1, 1]], coin: [400, 1200], dtype: 'negative', unique: true,
    desc: 'A high disciple of Zurrernorn who has spent years preparing a Dance of Death. He carries the Orb of Death.' },
  clementine: { name: 'Clementine', lvl: 30, model: 'clementine', tags: ['humanoid', 'human', 'boss'], hp: 2.0, atk: 1.4, def: 1.0, eva: 25, move: 6, abilities: ['stinger', 'evasion', 'flow_accel', 'ability_boost'], loot: [['stiletto_clem', 1, 2, 2], ['potion_greater', 0.8, 1, 1]], coin: [300, 900], dtype: 'pierce', unique: true,
    desc: 'A former member of the Theocracy\'s Black Scripture. Her armour is covered in adventurer plates she has collected.' },
  // --- The Eight Fingers' Six Arms, and who fought them in the capital (the Six Arms night, sim/director.js six_arms).
  // Their names, titles and kinds of fighter are the books'; their levels and builds here are this game's guess.
  zero: { name: 'Zero, the Fighting Demon', lvl: 32, model: 'zero', tags: ['humanoid', 'human', 'boss'], hp: 2.4, atk: 1.45, def: 1.1, eva: 15, move: 5, abilities: ['ki_strike', 'flurry', 'ability_boost', 'fortress'], loot: [], coin: [200, 600], dtype: 'blunt', unique: true,
    desc: 'Leader of Six Arms, the Eight Fingers\' strongest: a bare-handed fighter with beasts tattooed on his body.' },
  succulent: { name: 'Succulent, the Phantom Demon', lvl: 26, model: 'succulent', tags: ['humanoid', 'human', 'boss'], hp: 1.6, atk: 1.15, def: 0.9, eva: 30, mag: 1.1, move: 5, abilities: ['attack', 'mirror_image', 'fear', 'magic_arrow'], loot: [], coin: [100, 400], dtype: 'pierce', unique: true,
    desc: 'Of Six Arms: a fencer and illusionist who fights behind phantoms of himself. Tonight he wears the girl\'s face and a maid\'s dress.' },
  peshurian: { name: 'Peshurian, Spatial Slash', lvl: 27, model: 'peshurian', tags: ['humanoid', 'human', 'boss'], hp: 1.9, atk: 1.3, def: 1.3, move: 4, abilities: ['attack', 'instant_slash', 'power_strike', 'fortress'], loot: [], coin: [100, 400], dtype: 'slash', unique: true,
    desc: 'Of Six Arms: a man in full armour whose thin, whip-like blade strikes from further off than a sword should reach.' },
  malmvist: { name: 'Malmvist, Thousand Kills', lvl: 26, model: 'malmvist', tags: ['humanoid', 'human', 'boss'], hp: 1.6, atk: 1.3, def: 0.9, eva: 25, move: 5, abilities: ['stinger', 'flow_accel', 'evasion'], loot: [], coin: [100, 400], dtype: 'pierce', unique: true,
    desc: 'Of Six Arms: a fencer with a rapier, quick as a snake.' },
  edstrom: { name: 'Edström, the Dancing Scimitar', lvl: 26, model: 'edstrom', tags: ['humanoid', 'human', 'boss'], hp: 1.6, atk: 1.25, def: 0.9, eva: 20, move: 5, abilities: ['attack', 'cleave', 'whirlwind'], loot: [], coin: [100, 400], dtype: 'slash', unique: true,
    desc: 'Of Six Arms: a woman whose scimitars fly and cut on their own around her.' },
  davernoch: { name: 'Davernoch, the Undying King', lvl: 26, model: 'davernoch', tags: ['undead', 'boss'], hp: 1.7, atk: 0.8, def: 1.0, mag: 1.3, move: 4, ranged: 6, abilities: ['magic_arrow', 'fear', 'touch_of_undeath'], loot: [], coin: [100, 400], dtype: 'cold', unique: true,
    desc: 'Of Six Arms: an elder lich who sells his magic to the Eight Fingers.' },
  climb: { name: 'Climb', lvl: 14, model: 'climb', tags: ['humanoid', 'human'], hp: 1.3, atk: 1.1, def: 1.25, move: 4, abilities: ['attack', 'power_strike', 'fortress'], loot: [], coin: [0, 0], dtype: 'slash', unique: true,
    desc: 'Princess Renner\'s young guard, in white armour: no gift for the sword, and he has never stopped training.' },
  lockmeier: { name: 'Lockmeier', lvl: 20, model: 'lockmeier', tags: ['humanoid', 'human'], hp: 1.2, atk: 1.1, def: 0.9, eva: 25, move: 5, abilities: ['backstab', 'evasion', 'aimed_shot'], loot: [], coin: [0, 0], dtype: 'pierce', unique: true,
    desc: 'A former adventurer and thief, who knows how men like Succulent fight.' },
  // The Holy Kingdom's people who fight beside you in its north (sim/director.js holy_wall, holy_camp): Remedios
  // Custodio, Gustav Montagnes and Neia Baraja from the books; their levels and kits, and the soldiers', this game's.
  remedios: { name: 'Remedios Custodio', lvl: 31, model: 'remedios', tags: ['humanoid', 'human', 'boss'], hp: 2.3, atk: 1.45, def: 1.25, eva: 12, move: 5, abilities: ['attack', 'smite_evil', 'power_strike', 'fortress', 'holy_smite'], loot: [], coin: [0, 0], dtype: 'slash', unique: true,
    desc: 'Holy Knight Commander of the Roble Holy Kingdom, with the holy sword Safarlink: the strongest of its paladins.' },
  gustav: { name: 'Gustav Montagnes', lvl: 22, model: 'gustav', tags: ['humanoid', 'human'], hp: 1.6, atk: 1.15, def: 1.2, move: 4, abilities: ['attack', 'smite_evil', 'shield_bash', 'middle_cure'], loot: [], coin: [0, 0], dtype: 'slash', unique: true,
    desc: 'Vice-Commander of the Paladin Order, Remedios Custodio\'s adjutant.' },
  neia: { name: 'Neia Baraja', lvl: 12, model: 'neia', tags: ['humanoid', 'human'], hp: 0.95, atk: 1.1, def: 0.8, eva: 15, move: 5, ranged: 7, abilities: ['attack', 'aimed_shot', 'volley'], loot: [], coin: [0, 0], dtype: 'pierce', unique: true,
    desc: 'A squire of the Paladin Order, and an archer far better than she is a swordswoman.' },
  holy_paladin: { name: 'Paladin', lvl: 15, model: 'holy_paladin', tags: ['humanoid', 'human'], hp: 1.3, atk: 1.1, def: 1.2, move: 4, abilities: ['attack', 'smite_evil', 'shield_bash'], loot: [], coin: [0, 0], dtype: 'slash',
    desc: 'A paladin of the Roble Holy Kingdom.' },
  holy_soldier: { name: 'Holy Kingdom Soldier', lvl: 8, model: 'holy_soldier', tags: ['humanoid', 'human'], hp: 1.0, atk: 0.95, def: 1.0, move: 4, abilities: ['attack'], loot: [], coin: [0, 0], dtype: 'pierce',
    desc: 'A soldier of the Holy Kingdom\'s northern army.' },
  holy_archer: { name: 'Holy Kingdom Archer', lvl: 8, model: 'holy_archer', tags: ['humanoid', 'human'], hp: 0.85, atk: 0.95, def: 0.75, move: 4, ranged: 6, abilities: ['attack', 'aimed_shot'], loot: [], coin: [0, 0], dtype: 'pierce',
    desc: 'An archer of the Holy Kingdom\'s northern army.' },
  holy_priest: { name: 'Holy Kingdom Priest', lvl: 12, model: 'holy_priest', tags: ['humanoid', 'human'], hp: 0.9, atk: 0.7, def: 0.85, mag: 1.05, move: 4, abilities: ['light_healing', 'middle_cure', 'bless', 'attack'], loot: [], coin: [0, 0], dtype: 'blunt',
    desc: 'A priest of the Holy Kingdom, who goes where the fighting is.' },
  wall_soldier: { name: 'Soldier of the Wall', lvl: 10, model: 'wall_soldier', tags: ['humanoid', 'human'], hp: 1.1, atk: 1.0, def: 1.1, move: 4, abilities: ['attack', 'shield_bash'], loot: [], coin: [0, 0], dtype: 'pierce',
    desc: 'One of the garrison of the Great Wall of the Holy Kingdom.' },
  gazef: { name: 'Gazef Stronoff', lvl: 32, model: 'gazef', tags: ['humanoid', 'human', 'boss'], hp: 2.4, atk: 1.4, def: 1.2, eva: 15, move: 5, abilities: ['attack', 'sixfold_slash', 'instant_slash', 'ability_boost', 'fortress'], loot: [], coin: [0, 0], dtype: 'slash', unique: true,
    desc: 'Warrior-Captain of the Re-Estize Kingdom. The strongest human warrior in the surrounding nations.' },

  // --- Undead ---
  skeleton: { name: 'Skeleton', lvl: 3, model: 'skeleton', tags: ['undead'], hp: 0.85, atk: 0.85, def: 0.8, move: 4, abilities: ['attack'], loot: [['bone', 0.8, 1, 3], ['bone_dust', 0.3, 1, 1]], coin: [0, 6], dtype: 'slash', resist: { pierce: 0.5, blunt: 1.5, holy: 1.5, negative: -1, poison: 0 }, immune: ['poison', 'sleep', 'fear', 'charm', 'bleed'] },
  skeleton_archer: { name: 'Skeleton Archer', lvl: 4, model: 'skeleton_archer', tags: ['undead'], hp: 0.75, atk: 0.9, def: 0.6, move: 4, ranged: 6, abilities: ['attack'], loot: [['bone', 0.8, 1, 2]], coin: [0, 6], dtype: 'pierce', resist: { pierce: 0.5, blunt: 1.5, holy: 1.5, negative: -1, poison: 0 }, immune: ['poison', 'sleep', 'fear', 'charm', 'bleed'] },
  skeleton_warrior: { name: 'Skeleton Warrior', lvl: 8, model: 'skeleton', tags: ['undead'], hp: 1.1, atk: 1.0, def: 1.1, move: 4, abilities: ['attack', 'power_strike'], loot: [['bone', 1, 1, 3], ['bone_dust', 0.5, 1, 2]], coin: [0, 20], dtype: 'slash', resist: { pierce: 0.5, blunt: 1.5, holy: 1.5, negative: -1, poison: 0 }, immune: ['poison', 'sleep', 'fear', 'charm', 'bleed'] },
  zombie: { name: 'Zombie', lvl: 3, model: 'zombie', tags: ['undead'], hp: 1.25, atk: 0.85, def: 0.5, eva: -10, move: 3, abilities: ['attack', 'infectious_bite'], loot: [['bone', 0.4, 1, 1]], coin: [0, 4], dtype: 'blunt', resist: { fire: 1.5, holy: 1.5, negative: -1, poison: 0 }, immune: ['poison', 'sleep', 'fear', 'charm'] },
  ghoul: { name: 'Ghoul', lvl: 6, model: 'ghoul', tags: ['undead'], hp: 1.0, atk: 1.0, def: 0.7, move: 5, abilities: ['attack', 'ghoul_claw', 'poison_blade'], loot: [['bone_dust', 0.6, 1, 2]], coin: [0, 10], dtype: 'slash', resist: { holy: 1.5, negative: -1, poison: 0 }, immune: ['poison', 'sleep', 'fear', 'charm'] },
  wraith: { name: 'Wraith', lvl: 12, model: 'elder_lich', look: { armorCol: 0x5a6a7a }, tags: ['undead'], hp: 0.9, atk: 1.0, def: 0.6, eva: 20, mag: 1.0, move: 5, abilities: ['touch_of_undeath', 'drain_strike', 'fear', 'grave_touch'], loot: [['ectoplasm', 0.9, 1, 2]], coin: [0, 30], dtype: 'negative', resist: { holy: 1.5, negative: -1, poison: 0, slash: 0.5, pierce: 0.5, blunt: 0.5 }, immune: ['poison', 'sleep', 'fear', 'charm', 'bleed', 'root'], flying: true },
  elder_lich: { name: 'Elder Lich', lvl: 22, model: 'elder_lich', tags: ['undead', 'boss'], hp: 1.7, atk: 0.8, def: 0.9, mag: 1.35, move: 4, ranged: 7, abilities: ['fireball', 'magic_arrow', 'fear', 'summon_bones', 'touch_of_undeath'], loot: [['lich_dust', 1, 1, 2], ['scroll_fireball', 0.5, 1, 1], ['gemstone', 0.6, 1, 2]], coin: [200, 900], dtype: 'arcane', resist: { holy: 1.5, negative: -1, poison: 0, cold: 0.5 }, immune: ['poison', 'sleep', 'fear', 'charm', 'bleed'] },
  shadow_demon: { name: 'Shadow Demon', lvl: 30, model: 'imp', look: { skin: 0x16121e, armorCol: 0x0e0c14, shirt: 0x0e0c14, pants: 0x0e0c14, scale: 1.0 }, tags: ['demon'], hp: 1.1, atk: 1.15, def: 0.9, eva: 22, mag: 0.9, move: 6, abilities: ['attack', 'shadow_step', 'drain_strike', 'fear'], loot: [], coin: [0, 0], dtype: 'negative', resist: { holy: 1.5, negative: 0.5 }, immune: ['fear', 'sleep'],
    desc: 'A demon of Nazarick that lives in shadows. You only see it when it wants you to.' },
  // The demons Jaldabaoth brought to the royal capital (game/riot.js). The books send a demon army through the city
  // behind a wall of flame; which demons, and what they can do, is this game's.
  imp: { name: 'Imp', lvl: 8, model: 'imp', tags: ['demon'], hp: 0.75, atk: 0.9, def: 0.7, eva: 14, mag: 0.8, move: 6, abilities: ['attack', 'hellflame'], loot: [], coin: [0, 0], dtype: 'slash', resist: { fire: 0.25, holy: 1.5 }, immune: ['fear'], flying: true,
    desc: 'A small red demon with a long tail, a quick claw and a mouthful of fire. Alone it is a nuisance; there are never only one.' },
  hell_hound: { name: 'Hell Hound', lvl: 14, model: 'hell_hound', tags: ['demon', 'beast'], hp: 1.15, atk: 1.1, def: 0.85, eva: 8, mag: 0.7, move: 7, abilities: ['bite', 'howl', 'hellflame'], loot: [], coin: [0, 0], dtype: 'pierce', resist: { fire: 0.25, holy: 1.5 }, immune: ['fear'],
    desc: 'A demon in the shape of a great black dog, embers for eyes. It hunts in packs, and its breath sets thatch alight.' },
  // "Jaldabaoth", the demon emperor: Demiurge, Guardian of the Seventh Floor, masked (the books). Nobody in the New World
  // can fight him and live, and he knows it.
  jaldabaoth: { name: 'Jaldabaoth', lvl: 100, model: 'jaldabaoth', tags: ['demon', 'boss'], hp: 6, atk: 2.6, def: 3.4, eva: 22, mag: 3, move: 6, abilities: ['attack', 'hellflame', 'fireball', 'fear_aura', 'command_mantra', 'hellfire_wall'], loot: [], coin: [0, 0], dtype: 'fire', unique: true, resist: { fire: 0, holy: 1.2, negative: 0.5 }, immune: ['sleep', 'charm', 'fear', 'poison'],
    desc: 'The demon emperor who set the royal capital ablaze: a man in a red suit, a silver tail, and a mask over his face. His voice makes you want to do what it says.' },
  // Entoma Vasilissa Zeta of the Pleiades, the maid in the insect mask who met Gagaran and Tia at one of the Eight
  // Fingers' houses that night (the books; her level is the Tomb's record, data/canon_db.js). Her insects, and what
  // each does here, are this game's.
  entoma: { name: 'Entoma Vasilissa Zeta', lvl: 51, model: 'entoma', tags: ['humanoid', 'boss'], hp: 2.2, atk: 1.25, def: 1.1, eva: 18, mag: 1.2, move: 5, abilities: ['attack', 'call_the_swarm', 'venom_bolt', 'fear'], loot: [], coin: [0, 0], dtype: 'pierce', unique: true, resist: { poison: 0.25, fire: 1.4 }, immune: ['poison', 'fear'],
    desc: 'A small maid in black and gold with an insect for a mask. Her voice is a little girl\'s; it comes from somewhere else. Insects pour out of her sleeves.' },
  // Victim, Guardian of the Eighth Floor (the books: its level is the Tomb's record, data/canon_db.js, and its death
  // is itself a weapon). It barely fights; dying, it binds everyone hostile within 6 cells for 4 turns (rpg/combat.js
  // kill: this game's numbers).
  victim: { name: 'Victim', lvl: 35, model: 'victim', tags: ['angel', 'boss'], hp: 0.9, atk: 0.5, def: 0.7, eva: 5, mag: 1.0, move: 3, abilities: ['attack', 'holy_light'], loot: [], coin: [0, 0], dtype: 'holy', unique: true, flying: true, deathBind: { r: 6, turns: 4 }, resist: { holy: 0.25, negative: 1.5 }, immune: ['fear', 'sleep', 'charm'],
    desc: 'A pink thing like an unborn child, with a halo, two bare branches for wings and a long cord trailing behind it. It speaks Enochian, which nobody else here does. Its death binds every enemy round it where they stand.' },
  // The Avatara of the Treasury's Mausoleum: golems the master made in his old friends' likenesses, holding their
  // weapons (the books). They come down out of their alcoves for a Ring on a guest's hand, or a hand on what lies under
  // the silk. Their level and what they can do are this game's.
  avatara: { name: 'Avatara', lvl: 80, model: 'golem', look: { armorCol: 0x6a5a3a, skin: 0x8a7a5a, metal: 'gold', weapon: 'sword' }, tags: ['construct', 'boss'], hp: 2.6, atk: 1.5, def: 1.8, eva: 0, move: 4, abilities: ['attack', 'power_strike', 'cleave', 'fortress'], loot: [], coin: [0, 0], dtype: 'slash', resist: { poison: 0, negative: 0.5 }, immune: ['poison', 'sleep', 'fear', 'charm', 'bleed'],
    desc: 'A golem in the likeness of one of the Supreme Beings who left, holding that one\'s old weapon. The master made thirty-seven of them. They are weaker than the ones they stand for, and still terrible.' },
  death_knight: { name: 'Death Knight', lvl: 35, model: 'death_knight', tags: ['undead', 'boss'], hp: 2.6, atk: 1.3, def: 1.6, eva: -5, move: 4, abilities: ['attack', 'power_strike', 'taunt', 'undying', 'dread'], loot: [], coin: [0, 0], dtype: 'slash', resist: { holy: 1.5, negative: -1, poison: 0 }, immune: ['poison', 'sleep', 'fear', 'charm', 'bleed'],
    desc: 'A towering undead knight with a flamberge and tower shield. Anyone it kills rises as a squire zombie. A legend of destruction in the New World.' },
  skeletal_dragon: { name: 'Skeletal Dragon', lvl: 38, model: 'skeletal_dragon', tags: ['undead', 'boss'], hp: 2.6, atk: 1.3, def: 1.3, move: 5, abilities: ['bite', 'tail_lash', 'magic_immunity'], loot: [['bone', 1, 5, 10], ['gemstone', 1, 1, 3]], coin: [0, 0], dtype: 'blunt', resist: { holy: 1.5, negative: -1, poison: 0, blunt: 1.25 }, immune: ['poison', 'sleep', 'fear', 'charm', 'bleed'], flying: true,
    desc: 'A dragon of bone, immune to spells of the 6th tier and below. Magic casters despair of it.' },
  // --- The bone-chained coffer of the Katze Plains (sim/savior.js). All of them are this game's own: the dead the
  // fog keeps around World Savior, too strong for anyone who could not swing it. They hold their ground at their
  // chains (sim/quests.js LOCATIONS savior_*) and fight only when challenged. ---
  fog_knight: { name: 'Fog Knight', lvl: 74, model: 'death_knight', look: { armorCol: 0x3a4048, cape: 0x23272c, weapon: 'greatsword', shield: false, scale: 1.4 }, tags: ['undead'], hp: 3.9, atk: 2.7, def: 2.2, move: 4, abilities: ['attack', 'power_strike', 'grave_cleave', 'taunt'], loot: [['bone_dust', 1, 2, 4], ['ectoplasm', 0.5, 1, 2]], coin: [400, 1200], dtype: 'slash', resist: { holy: 1.5, negative: -1, poison: 0 }, immune: ['poison', 'sleep', 'fear', 'charm', 'bleed'],
    desc: 'A knight of the Katze fog in grey plate gone soft with rust, who has stood at a chain of bone longer than the kingdoms around the Plains have had names.' },
  grave_lich: { name: 'Grave Lich', lvl: 78, model: 'elder_lich', look: { armorCol: 0x22302a }, tags: ['undead'], hp: 3.0, atk: 0.9, def: 1.4, mag: 2.3, move: 4, ranged: 7, abilities: ['negative_burst', 'grave_bolt', 'fear', 'touch_of_undeath'], loot: [['lich_dust', 0.8, 1, 2], ['gemstone', 0.6, 1, 2]], coin: [600, 1800], dtype: 'negative', resist: { holy: 1.5, negative: -1, poison: 0, cold: 0.5 }, immune: ['poison', 'sleep', 'fear', 'charm', 'bleed'],
    desc: 'A lich robed in grave-moss, one of the Tallykeeper\'s clerks. It reads out a count under its breath that never seems to reach its end.' },
  chain_wraith: { name: 'Chain Wraith', lvl: 80, model: 'elder_lich', look: { armorCol: 0x4a5058 }, tags: ['undead'], hp: 2.9, atk: 2.5, def: 1.2, eva: 18, mag: 1.5, move: 6, abilities: ['drain_strike', 'chilling_touch', 'wail'], loot: [['ectoplasm', 1, 1, 3]], coin: [0, 600], dtype: 'negative', resist: { holy: 1.5, negative: -1, poison: 0, slash: 0.5, pierce: 0.5, blunt: 0.5 }, immune: ['poison', 'sleep', 'fear', 'charm', 'bleed', 'root'], flying: true,
    desc: 'A wraith wound in the links of a bone chain. Steel passes through it at half weight.' },
  hollow_marshal: { name: 'The Hollow Marshal', lvl: 80, model: 'death_knight', look: { armorCol: 0x2a2c34, cape: 0x4a0a0a, weapon: 'flamberge', shield: 'tower', helm: 'horned', scale: 1.85 }, tags: ['undead', 'boss'], hp: 9.8, atk: 3.4, def: 2.6, eva: -5, move: 4, abilities: ['attack', 'flamberge_sweep', 'grave_cleave', 'war_cry', 'dread', 'undying'], loot: [['lich_dust', 1, 1, 2], ['gemstone', 1, 2, 4]], coin: [3000, 6000], dtype: 'slash', resist: { holy: 1.5, negative: -1, poison: 0 }, immune: ['poison', 'sleep', 'fear', 'charm', 'bleed'],
    desc: 'An empty suit of black plate that drills the dead of the Katze fog as if a war were still coming. It holds the first of the three bone chains on the coffer.' },
  elder_soul_eater: { name: 'Elder Soul Eater', lvl: 84, model: 'soul_eater', look: { scale: 1.7 }, tags: ['undead', 'beast', 'boss'], hp: 10.5, atk: 3.6, def: 2.0, move: 6, abilities: ['bite', 'fear_aura', 'drain_strike', 'soul_siphon', 'tail_lash'], loot: [['ectoplasm', 1, 4, 8], ['bone_dust', 1, 4, 8]], coin: [0, 0], resist: { negative: -1, holy: 1.5, poison: 0 }, immune: ['poison', 'sleep', 'fear', 'charm'],
    desc: 'A Soul Eater grown huge on two hundred years of whatever wanders into the fog. The second bone chain is set into its spine.' },
  tallykeeper: { name: 'The Tallykeeper', lvl: 87, model: 'elder_lich', look: { armorCol: 0x14141c, weapon: 'staff', scale: 1.5 }, tags: ['undead', 'boss'], hp: 7.5, atk: 1.0, def: 1.8, mag: 2.6, move: 4, ranged: 8, abilities: ['blasphemy', 'negative_burst', 'greater_word_of_curse', 'soul_siphon', 'fear', 'summon_bones'], loot: [['lich_dust', 1, 2, 4], ['gemstone', 1, 2, 5]], coin: [4000, 9000], dtype: 'negative', resist: { holy: 1.5, negative: -1, poison: 0, cold: 0.5 }, immune: ['poison', 'sleep', 'fear', 'charm', 'bleed'],
    desc: 'The lich that counted every blow the club\'s last bearer landed, and stopped him one short. It keeps the third chain, and the count.' },
  chain_warden: { name: 'The Chain-Warden', lvl: 90, model: 'death_knight', look: { armor: 'darkplate', armorCol: 0x3a3630, helm: 'greathelm', weapon: 'greataxe', shield: false, cape: 0x1a1a1a, scale: 2.5 }, tags: ['undead', 'boss'], hp: 9.0, atk: 2.8, def: 2.8, eva: -5, move: 4, abilities: ['attack', 'giant_stomp', 'grave_cleave', 'dread', 'fear_aura', 'undying'], loot: [['lich_dust', 1, 2, 4], ['gemstone', 1, 3, 6]], coin: [8000, 15000], dtype: 'slash', resist: { holy: 1.5, negative: -1, poison: 0 }, immune: ['poison', 'sleep', 'fear', 'charm', 'bleed'],
    desc: 'A giant jailer of bone and iron that rises from under the coffer once its three chains are broken. Whatever forged the chains made it to see that nobody takes what they held.' },
  squire_zombie: { name: 'Squire Zombie', lvl: 8, model: 'zombie', look: { armor: 'chain' }, tags: ['undead', 'summon'], hp: 1.0, atk: 0.9, def: 0.9, move: 3, abilities: ['attack'], loot: [], coin: [0, 0], dtype: 'slash', resist: { holy: 1.5, negative: -1, poison: 0 }, immune: ['poison', 'sleep', 'fear', 'charm'] },

  // --- Summons ---
  ancestor_spirit: { name: 'Ancestor Spirit', lvl: 6, model: 'elder_lich', look: { armorCol: 0x8ab8c8 }, tags: ['spirit', 'summon'], hp: 0.7, atk: 0.8, def: 0.5, eva: 18, mag: 0.9, move: 5, abilities: ['attack', 'spirit_bolt'], loot: [], coin: [0, 0], dtype: 'cold', resist: { negative: 0.5, poison: 0 }, immune: ['fear', 'sleep', 'charm', 'poison', 'bleed'], flying: true },
  // a Fallen Angel's own (data/unique.js fallenHost; this game's own): at its side from the start of every battle
  lesser_fallen_angel: { name: 'Lesser Fallen Angel', lvl: 5, model: 'angel', look: { race: 'fallen_angel', armor: 'chain', armorCol: 0x2a2a30, helm: 'none', weapon: 'sword', metal: 'iron' }, tags: ['fallen', 'summon'], hp: 0.8, atk: 0.95, def: 0.85, mag: 0.9, move: 5, abilities: ['attack', 'ruin_bolt'], loot: [], coin: [0, 0], dtype: 'slash', resist: { negative: 0.5, holy: 1.25 }, immune: ['fear', 'charm'], flying: true,
    desc: 'A small angel of the fall, black-winged and dim-haloed, that follows a fallen angel into every fight.' },
  // Trap Trick's black cat (her Cat's Paw class, data/trick.js; rpg/trickery.js catArrives sets its level and strength)
  tt_cat: { name: 'Black Cat', lvl: 5, model: 'tt_cat', tags: ['beast', 'summon'], hp: 0.6, atk: 0.8, def: 0.6, mdef: 0.7, eva: 14, mag: 0.3, move: 6, abilities: ['attack', 'cat_pounce'], loot: [], coin: [0, 0], dtype: 'slash',
    desc: 'Trap Trick\'s black cat, from her own game: a wine collar with a bell, a white bib, four white feet and a white tip to its tail, and eyes that catch the light. It works for herrings.' },
  // Rimuru's friend, under the class tree (data/guests.js PARTNERS; the same code as the cat's sets its level and strength)
  tempest_dragon: { name: 'Tempest Dragon', lvl: 40, model: 'tempest_dragon', tags: ['dragon', 'summon'], hp: 0.95, atk: 0.9, def: 0.85, mdef: 0.85, mag: 0.95, move: 6, abilities: ['attack', 'black_bolt', 'dragon_drop'], loot: [], coin: [0, 0], dtype: 'slash', resist: { lightning: 0.25, fire: 0.6, cold: 0.6 }, immune: ['fear', 'charm', 'sleep'], flying: true,
    desc: 'Rimuru\'s best friend, let out for the occasion: a black dragon with a storm going on inside it. This game\'s own look for it.' },
  archangel_flame: { name: 'Archangel Flame', lvl: 12, model: 'angel', tags: ['angel', 'summon'], hp: 0.8, atk: 1.0, def: 0.9, move: 5, abilities: ['attack', 'holy_light'], loot: [], coin: [0, 0], dtype: 'fire', resist: { holy: 0.5, fire: 0.5, negative: 1.5 }, immune: ['fear', 'sleep', 'charm'], flying: true },
  // called up by the story's equipment (data/canon_gear.js): the Magic Sealing Crystal and the Staff of Ainz Ooal Gown
  dominion_authority: { name: 'Dominion Authority', lvl: 40, model: 'angel', look: { scale: 1.7 }, tags: ['angel', 'summon'], hp: 1.4, atk: 1.15, def: 1.2, mag: 1.3, move: 5, abilities: ['attack', 'holy_light', 'holy_smite'], loot: [], coin: [0, 0], dtype: 'holy', resist: { holy: 0.25, fire: 0.5, negative: 1.5 }, immune: ['fear', 'sleep', 'charm'], flying: true,
    desc: 'A 7th-tier angel: a towering knight of light with a sceptre, the strongest summon the Sunlight Scripture had ever seen.' },
  primal_fire: { name: 'Primal Fire Elemental', lvl: 80, model: 'flame_spirit', look: { scale: 1.9 }, tags: ['summon'], hp: 1.6, atk: 1.3, def: 1.0, mag: 1.2, move: 5, abilities: ['attack', 'hellflame'], loot: [], coin: [0, 0], dtype: 'fire', resist: { fire: 0, cold: 1.5 }, immune: ['poison', 'bleed', 'fear', 'charm'] },
  fire_spirit: { name: 'Fire Spirit', lvl: 8, model: 'flame_spirit', tags: ['summon'], hp: 0.7, atk: 0.9, def: 0.6, move: 5, abilities: ['attack', 'hellflame'], loot: [], coin: [0, 0], dtype: 'fire', resist: { fire: 0, cold: 1.5 }, immune: ['poison', 'bleed'] },

  // --- Lizardmen and beyond ---
  // Zenberu Gugu, chief of the Dragon Tusk (sim/npcs.js), in single combat (game/game.js zenberuDuel). Level 18, a
  // monk who fights bare-handed and hardens his body with ki, as the story has him; the numbers are this game's.
  zenberu: { name: 'Zenberu Gugu', lvl: 18, model: 'zenberu', tags: ['humanoid', 'demihuman', 'boss'], hp: 1.9, atk: 1.35, def: 1.2, eva: 10, move: 4, abilities: ['ki_strike', 'flurry', 'iron_skin', 'tail_sweep'], loot: [], coin: [0, 0], dtype: 'blunt', unique: true, resist: { cold: 1.25 },
    desc: 'Chief of the Dragon Tusk, the "Rampaging Giant Arm": the strongest warrior of the Great Lake, who fights with his bare hands.' },
  // Zaryusu Shasha of the Green Claw (sim/npcs.js), as he fights Zenberu at the Dragon Tusk (game/lakeduel.js), with
  // Frost Pain's cold on every blow (put on the unit there). Level 14 as this game has him; the numbers are this game's,
  // set so that against Zenberu he wins about three fights in five (in the story he wins).
  zaryusu: { name: 'Zaryusu Shasha', lvl: 14, model: 'zaryusu', wields: 'frost_pain', tags: ['humanoid', 'demihuman'], hp: 2.1, atk: 1.75, def: 1.4, eva: 20, move: 4, abilities: ['attack', 'icy_burst', 'power_strike', 'tail_sweep', 'regenerate'], loot: [], coin: [0, 0], dtype: 'slash', unique: true, resist: { cold: 1.25 },
    desc: 'A travelling warrior of the Green Claw, who carries the frost-blade Frost Pain, one of the four treasures of the lake.' },
  // a soldier of Feo Jera's garrison (sim/cityfolk.js), as they hold the bridge fortress (sim/director.js dwarf_visit)
  dwarf_soldier: { name: 'Soldier of the Garrison', lvl: 10, model: 'dwarf_soldier', tags: ['humanoid', 'demihuman'], hp: 1.2, atk: 1.0, def: 1.3, move: 3, abilities: ['attack', 'power_strike', 'fortress'], loot: [], coin: [0, 0], dtype: 'slash', unique: true },
  lizardman: { name: 'Lizardman Warrior', lvl: 8, model: 'lizardman', tags: ['humanoid', 'demihuman'], hp: 1.1, atk: 1.0, def: 1.1, move: 4, abilities: ['attack', 'tail_sweep', 'regenerate'], loot: [['raw_meat', 0.4, 1, 2]], coin: [5, 30], dtype: 'pierce', resist: { cold: 1.25 } },
  // The bafolk of the Abelion Hills, the goat-headed people Jaldabaoth drove over the Holy Kingdom's Great Wall (the
  // books: data/races.js bafolk). These war bands, their kit, levels and numbers are this game's (rpg/travel.js
  // frontFight), fought at the Holy Kingdom's front.
  bafolk_warrior: { name: 'Bafolk Warrior', lvl: 10, model: 'bafolk_warrior', tags: ['humanoid', 'demihuman'], hp: 1.15, atk: 1.05, def: 1.0, move: 5, abilities: ['attack', 'horn_hook', 'ram'], loot: [['bone', 0.4, 1, 2], ['boar_hide', 0.2, 1, 1], ['handaxe_iron', 0.1, 1, 1]], coin: [8, 40], dtype: 'slash',
    desc: 'A goat-headed demi-human of the Abelion Hills, sure-footed and hard to surprise, with an axe and a pair of horns it knows how to use.' },
  bafolk_archer: { name: 'Bafolk Archer', lvl: 9, model: 'bafolk_archer', tags: ['humanoid', 'demihuman'], hp: 0.9, atk: 1.0, def: 0.8, move: 5, ranged: 6, abilities: ['attack', 'aimed_shot'], loot: [['shortbow', 0.12, 1, 1], ['bone', 0.3, 1, 1]], coin: [8, 35], dtype: 'pierce',
    desc: 'A bafolk with a short horn bow, shooting from the rocks.' },
  bafolk_shaman: { name: 'Bafolk Hill Shaman', lvl: 11, model: 'bafolk_shaman', tags: ['humanoid', 'demihuman'], hp: 0.85, atk: 0.7, def: 0.75, mag: 1.05, move: 4, abilities: ['attack', 'peak_thunder', 'barkskin'], loot: [['bone_dust', 0.4, 1, 2], ['enfine_herb', 0.3, 1, 2]], coin: [10, 50], dtype: 'blunt',
    desc: 'A bafolk who speaks for the storms on the high peaks, and calls them down.' },
  bafolk_chief: { name: 'Bafolk War Chief', lvl: 15, model: 'bafolk_chief', tags: ['humanoid', 'demihuman'], hp: 1.6, atk: 1.25, def: 1.15, move: 5, abilities: ['attack', 'horn_hook', 'power_strike', 'war_shout'], loot: [['gemstone', 0.25, 1, 1], ['greataxe_iron', 0.15, 1, 1]], coin: [40, 160], dtype: 'slash',
    desc: 'A bafolk chief with a necklace of skulls, leading a war band over the Wall for Jaldabaoth.' },
  horror: { name: 'Dark Young', lvl: 90, model: 'horror', tags: ['demon', 'boss'], hp: 5, atk: 3, def: 3, move: 5, abilities: ['tail_lash', 'fear_aura'], loot: [], coin: [0, 0], dtype: 'blunt', unique: true },

  // --- Nazarick (not meant to be beaten) ---
  // the watch on the surface: what meets those who come close after being warned off (scenes.js nazarickWatch)
  eight_edge: { name: 'Eight Edge Assassin', lvl: 48, model: 'eight_edge', tags: ['demon'], hp: 1.5, atk: 1.5, def: 1.1, eva: 25, move: 6, abilities: ['attack', 'flurry', 'backstab', 'shadow_step', 'poison_blade'], loot: [], coin: [0, 0], dtype: 'slash', unique: true, immune: ['fear', 'sleep', 'charm'],
    desc: 'An insect-like assassin of Nazarick with a blade at the end of each of its eight legs. It hides in shadows and on ceilings, and you see it only when it is too late.' },
  // Momon of "Darkness" as you can fight him (a fight he picks only when you crowd his party in the forest: live
  // events, game/scenes.js momonFight). He is Ainz Ooal Gown in armour of his own making, fighting as a warrior with
  // none of his magic; his level here is this game's guess at that, not the story's.
  momon: { name: 'Momon', lvl: 45, model: 'momon', worldItem: true, tags: ['humanoid', 'boss'], hp: 3.0, atk: 2.0, def: 2.2, eva: 8, move: 5, abilities: ['attack', 'cleave', 'hurl_greatsword'], loot: [], coin: [0, 0], dtype: 'slash', immune: ['fear', 'charm', 'sleep', 'poison'],
    desc: 'A black warrior in full plate with a red cape and two greatswords, newly registered with the Adventurers\' Guild of E-Rantel. His strength is beyond anything an adventurer should have.' },
  narberal: { name: 'Narberal Gamma', lvl: 63, model: 'narberal', tags: ['boss'], hp: 2.2, atk: 1.2, def: 1.4, eva: 20, mag: 2.2, move: 5, ranged: 8, abilities: ['magic_arrow', 'lightning', 'dragon_lightning', 'chain_dragon_lightning', 'fly'], loot: [], coin: [0, 0], dtype: 'lightning', unique: true, resist: { lightning: 0 }, immune: ['sleep', 'charm', 'fear'],
    desc: 'A battle maid of the Pleiades, a doppelganger who looks like a dark-haired young woman. She casts lightning, and has nothing but contempt for humans: "lower lifeforms", "insects".' },
  // Sebas Tian and Solution Epsilon, as the ladder's house team of the capital (game/pghouse.js) fields them, and only
  // there: Sebas in the butler's shape he wore in the capital (never his dragon's), fighting bare-handed as a monk does;
  // Solution, a slime in a lady's shape, who swallows and dissolves. The story makes Sebas level 100 and Solution 57
  // (data/canon_db.js); the levels here are this game's, set for the ladder (pghouse.js CURATED).
  sebas: { name: 'Sebas Tian', lvl: 100, model: 'sebas', tags: ['humanoid', 'boss'], hp: 2.6, atk: 1.6, def: 1.6, eva: 20, move: 6, abilities: ['attack', 'ki_strike', 'flurry', 'stunning_fist', 'dragon_palm', 'iron_body'], loot: [], coin: [0, 0], dtype: 'blunt', unique: true, immune: ['fear', 'charm', 'sleep'],
    desc: 'A grey-haired butler with a soldier\'s back and a gentleman\'s manners. His fists put a man through a wall. He is kind, and he does not hold back from those who prey on the weak.' },
  solution: { name: 'Solution Epsilon', lvl: 57, model: 'solution', tags: ['humanoid', 'boss'], hp: 2.2, atk: 1.25, def: 1.2, eva: 16, move: 5, abilities: ['attack', 'engulf', 'dissolve', 'acid_splash', 'assassinate'], loot: [], coin: [0, 0], dtype: 'acid', unique: true, resist: { acid: 0, poison: 0.25, blunt: 0.7 }, immune: ['poison', 'sleep', 'charm', 'fear'],
    desc: 'A golden-haired lady in a maid\'s black who looks at people the way a cat looks at birds. She is a slime: what she swallows does not come out.' },
  lupusregina: { name: 'Lupusregina Beta', lvl: 59, model: 'lupusregina', tags: ['boss'], hp: 2.6, atk: 1.6, def: 1.4, eva: 15, mag: 1.4, move: 6, abilities: ['attack', 'power_strike', 'holy_smite', 'middle_cure'], loot: [], coin: [0, 0], dtype: 'blunt', unique: true, immune: ['sleep', 'charm', 'fear'],
    desc: 'A battle maid of the Pleiades: a werewolf who looks like a cheerful red-haired nun, and a cleric who swings her holy symbol like a club. Her smile does not change when she hurts people.' },
  vampire_bride: { name: 'Vampire Bride', lvl: 40, model: 'vampire_bride', tags: ['undead'], hp: 1.5, atk: 1.3, def: 1.1, eva: 15, mag: 1.0, move: 6, abilities: ['attack', 'blood_drain', 'charm_gaze'], loot: [], coin: [0, 0], dtype: 'slash', unique: true, resist: { holy: 1.5, negative: -1, poison: 0 }, immune: ['poison', 'sleep', 'fear', 'charm', 'bleed'],
    desc: 'One of Shalltear Bloodfallen\'s brides: a pale vampire in a white dress, beautiful until she opens her mouth.' },
  // The workers' night at the Tomb (game/raid.js, sim/live_events.js workers_raid). The teams and the Tomb's things are
  // the story's; it gives none of them a level, so every number here is this game's.
  gringham: { name: 'Gringham', lvl: 17, model: 'gringham', tags: ['humanoid', 'human'], hp: 1.5, atk: 1.25, def: 1.3, move: 4, abilities: ['attack', 'power_strike', 'brutal_swing', 'war_cry'], loot: [], coin: [0, 0], dtype: 'blunt', unique: true,
    desc: 'The loud, huge leader of Heavy Masher, a worker team of Arwintar: fourteen strong, and the biggest of the teams the noble hired.' },
  erya: { name: 'Erya Uzruth', lvl: 16, model: 'erya', tags: ['humanoid', 'human'], hp: 1.2, atk: 1.25, def: 1.0, eva: 15, move: 5, abilities: ['attack', 'power_strike', 'instant_slash', 'evasion'], loot: [], coin: [0, 0], dtype: 'slash', unique: true,
    desc: 'The leader of the worker team Tenmu: a swordsman never beaten in the arena of Arwintar, and never lets anyone forget it. His team is himself and three elf slaves.' },
  elf_slave: { name: 'Elf slave', lvl: 9, model: 'elf_slave', tags: ['humanoid', 'elf'], hp: 0.8, atk: 0.7, def: 0.7, mag: 1.0, move: 4, ranged: 5, abilities: ['light_healing', 'magic_arrow'], loot: [], coin: [0, 0], dtype: 'arcane',
    desc: 'One of the three elves Erya Uzruth bought in Arwintar to fight and heal for him.' },
  parpatra: { name: 'Parpatra Ogrion', lvl: 20, model: 'parpatra', tags: ['humanoid', 'human'], hp: 1.4, atk: 1.3, def: 1.3, eva: 10, move: 4, abilities: ['attack', 'power_strike', 'fortress', 'instant_slash'], loot: [], coin: [0, 0], dtype: 'pierce', unique: true,
    desc: '"Green Leaf": an old worker of about eighty, the leader of Dragon Hunt, named for the green dragon they slew. His armour is made of its scales.' },
  worker: { name: 'Worker', lvl: 13, model: 'mercenary', tags: ['humanoid', 'human'], hp: 1.1, atk: 1.05, def: 1.05, move: 4, abilities: ['attack', 'power_strike', 'fortress'], loot: [], coin: [0, 0], dtype: 'slash',
    desc: 'A worker of one of the teams from Arwintar: an adventurer without a guild, who takes the jobs the guild will not.' },
  old_guarder: { name: 'Nazarick Old Guarder', lvl: 18, model: 'old_guarder', tags: ['undead'], hp: 1.3, atk: 1.15, def: 1.25, move: 4, abilities: ['attack', 'power_strike', 'shield_bash'], loot: [], coin: [0, 0], dtype: 'slash', resist: { pierce: 0.5, blunt: 1.5, holy: 1.5, negative: -1, poison: 0 }, immune: ['poison', 'sleep', 'fear', 'charm', 'bleed'],
    desc: 'A skeleton warrior of the Great Tomb of Nazarick, in old mail with a round shield, one of the guards its servants can call up out of the ground.' },
  kyouhukou: { name: 'Kyouhukou', lvl: 32, model: 'roach_king', tags: ['beast', 'boss'], hp: 2.6, atk: 1.2, def: 1.2, eva: 10, mag: 1.0, move: 5, abilities: ['bite', 'fear_aura', 'poison_blade', 'charge'], loot: [], coin: [0, 0], dtype: 'pierce', unique: true, immune: ['fear', 'poison'],
    desc: 'The Area Guardian of the Black Capsule on the Second Floor: a cockroach about a foot tall who stands on his hind legs, with a small gold crown, a red cape edged in gold thread and a little sceptre, lord of a room full of his kin.' },
  roach: { name: 'Black Capsule roach', lvl: 7, model: 'roach', tags: ['beast'], hp: 0.6, atk: 0.8, def: 0.6, eva: 20, move: 6, abilities: ['bite', 'infectious_bite'], loot: [], coin: [0, 0], dtype: 'pierce', immune: ['fear'],
    desc: 'One of Kyouhukou\'s kin: a cockroach as long as your arm. There are always more of them.' },
  neuronist: { name: 'Neuronist Painkill', lvl: 34, model: 'neuronist', tags: ['humanoid', 'boss'], hp: 2.2, atk: 1.15, def: 1.0, mag: 1.3, move: 4, abilities: ['attack', 'exquisite_pain', 'fear_aura', 'light_healing'], loot: [], coin: [0, 0], dtype: 'pierce', unique: true, immune: ['fear', 'charm'],
    desc: 'The Area Guardian of the Frozen Prison on the Fifth Floor, the Tomb\'s Special Intelligence Officer: a huge grey swollen thing like a corpse long in the water, with tentacles and long sharp-nailed fingers, who calls herself everyone\'s big sister and asks her questions in the Room of Truth.' },
  torturer: { name: 'Torturer', lvl: 22, model: 'torturer', tags: ['humanoid'], hp: 1.3, atk: 1.1, def: 1.05, mag: 0.9, move: 4, abilities: ['attack', 'exquisite_pain', 'light_healing'], loot: [], coin: [0, 0], dtype: 'pierce', immune: ['fear'],
    desc: 'One of the four Torturers who serve Neuronist Painkill in the Room of Truth. They sing while they work, and heal what they hurt, so that it lasts.' },
  // Feo Berkana (volume 11; game/berkana.js): the frost dragons in the old royal palace and the lord of the united
  // quagoa clans. Who they are is the books'; their levels, numbers and abilities are this game's.
  olasirdarc: { name: 'Olasird\'arc Haylilyal', lvl: 36, model: 'frost_dragon', look: { variant: 0, scale: 1.6 }, tags: ['beast', 'dragon', 'boss'], hp: 3.4, atk: 1.45, def: 1.3, eva: 6, mag: 1.1, move: 4, abilities: ['bite', 'tail_lash', 'frost_breath', 'fear_aura'], loot: [['gemstone', 1, 2, 4], ['mithril_ore', 1, 1, 3]], coin: [0, 0], dtype: 'slash', unique: true, resist: { cold: 0, fire: 1.25 }, immune: ['fear', 'slow'],
    desc: 'The lord of the frost dragons, who took the dwarves\' royal palace in Feo Berkana for his own two hundred years ago and has sat on their throne since, with his consorts and his children about him.' },
  frost_dragon: { name: 'Frost Dragon', lvl: 28, model: 'frost_dragon', look: { variant: 1, scale: 1.3 }, tags: ['beast', 'dragon'], hp: 2.6, atk: 1.3, def: 1.2, eva: 6, move: 4, abilities: ['bite', 'tail_lash', 'frost_breath'], loot: [['gemstone', 0.6, 1, 2]], coin: [0, 0], dtype: 'slash', resist: { cold: 0, fire: 1.25 }, immune: ['slow'],
    desc: 'A dragon of the mountains\' cold, pale as old ice, whose breath freezes what it touches. Those of Feo Berkana are Olasird\'arc Haylilyal\'s consorts and children.' },
  // Tsaindorcus Vaision, the Platinum Dragon Lord, of the Argland Council State, once one of the Thirteen Heroes (the
  // books, the anime): in the story he does not leave the Council State and fights through his armour; here he can be
  // met only in the arenas' tournaments and calls it up himself (summon_riku). His level and numbers are this game's own.
  tsaindorcus: { name: 'Tsaindorcus Vaision', lvl: 88, model: 'platinum_dragon', tags: ['beast', 'dragon', 'boss'], hp: 3.2, atk: 2.0, def: 2.0, eva: 6, mag: 2.4, move: 5, flying: true, abilities: ['bite', 'tail_lash', 'wild_magic', 'dragon_fear', 'summon_riku'], loot: [], coin: [0, 0], dtype: 'slash', unique: true, immune: ['fear', 'charm', 'sleep', 'slow'],
    desc: 'The Platinum Dragon Lord, the most powerful of the dragon lords who sit on the Council of Argland, who fought beside the Thirteen Heroes two hundred years ago. His scales are white gold.' },
  // Riku Aganeia: the empty suit of shining platinum armour the Platinum Dragon Lord moves from afar (the books; the anime
  // shows it in the royal capital, where it fought the Sorcerer King, who was Pandora's Actor in his shape, and teleported
  // away when Albedo came). Nothing is inside it to frighten, charm or put to sleep. hollow: with no one to move it (its
  // summoner fallen) it falls too (rpg/combat.js).
  riku_aganeia: { name: 'Riku Aganeia', hollow: true, lvl: 75, model: 'riku_aganeia', tags: ['construct', 'summon'], hp: 2.8, atk: 2.2, def: 2.4, eva: 10, move: 5, flying: true, abilities: ['attack', 'cleave', 'power_strike', 'fortress'], loot: [], coin: [0, 0], dtype: 'slash', unique: true, immune: ['fear', 'charm', 'sleep', 'poison', 'bleed', 'stun'],
    desc: 'An empty suit of platinum armour, moved from far away by the Platinum Dragon Lord. It calls itself Riku Aganeia.' },
  hejinmal: { name: 'Hejinmal', lvl: 24, model: 'frost_dragon', look: { variant: 2, scale: 1.2 }, tags: ['beast', 'dragon'], hp: 2.6, atk: 1.0, def: 1.1, move: 3, abilities: ['bite', 'frost_breath'], loot: [], coin: [0, 0], dtype: 'slash', unique: true, resist: { cold: 0, fire: 1.25 },
    desc: 'A young frost dragon, the son of Olasird\'arc Haylilyal: fat, unhurried, and fonder of the dwarves\' old books than of fighting anyone.' },
  pe_riyuro: { name: 'Pe Riyuro', lvl: 18, model: 'hobgoblin', look: { skin: 0x2e2620, armor: 'hide', armorCol: 0x2a221c, scale: 1.2 }, tags: ['humanoid', 'demihuman', 'boss'], hp: 1.8, atk: 1.25, def: 1.4, move: 4, abilities: ['attack', 'brutal_swing', 'war_shout'], loot: [['mithril_ore', 1, 1, 3], ['gemstone', 0.5, 1, 2]], coin: [40, 160], dtype: 'slash', unique: true, resist: { pierce: 0.7, slash: 0.85 },
    desc: 'The lord who made the quagoa clans of the deep tunnels one, and took them into the dwarves\' lost capital.' },
  aura_beast: { name: 'One of Aura\'s beasts', lvl: 30, model: 'dire_wolf', look: { scale: 1.6 }, tags: ['beast', 'boss'], hp: 2.8, atk: 1.4, def: 1.1, eva: 10, move: 7, abilities: ['bite', 'fear_aura', 'charge'], loot: [], coin: [0, 0], dtype: 'slash', unique: true, immune: ['fear'],
    desc: 'A huge wolf from Aura Bella Fiora\'s beasts on the Sixth Floor, sent out to test the workers in Hamsuke\'s place.' },
  shalltear: { name: 'Shalltear Bloodfallen', lvl: 100, model: 'shalltear', tags: ['undead', 'boss'], hp: 6, atk: 4, def: 3, eva: 40, move: 7, abilities: ['attack', 'blood_drain', 'purification_javelin', 'vermilion_nova', 'einherjar', 'charm_gaze', 'fear_aura', 'blood_frenzy', 'bloodlust', 'nullify'], loot: [], coin: [0, 0], dtype: 'pierce', unique: true, resist: { negative: -1, poison: 0 }, immune: ['poison', 'sleep', 'fear', 'charm', 'bleed'] },
  // what her Einherjar calls up (data/abilities.js): her double, with her strength and her lance and nothing else
  einherjar: { name: 'Einherjar', lvl: 100, model: 'shalltear_armor', tags: ['undead', 'summon'], hp: 6, atk: 4, def: 3, eva: 40, move: 7, abilities: ['attack'], loot: [], coin: [0, 0], dtype: 'pierce', resist: { negative: -1, poison: 0 }, immune: ['poison', 'sleep', 'fear', 'charm', 'bleed'],
    desc: 'Shalltear Bloodfallen\'s double, called up by her Einherjar: as strong as she is, with her lance, but none of her skills or spells.' },
  // The rest of the Tomb's people as the Ranked Ladder's house teams field them (game/pghouse.js CURATED: the Pleiades;
  // Ainz with Albedo and the twins; Jaldabaoth and his Evil Lords). Who they are and their levels are the story's
  // (data/canon_db.js), where it gives them; how they fight and their numbers are this game's own. The Evil Lords'
  // levels are this game's own (the story gives none).
  yuri: { name: 'Yuri Alpha', lvl: 51, model: 'yuri', tags: ['humanoid', 'undead', 'boss'], hp: 2.5, atk: 1.6, def: 1.5, eva: 16, move: 5, abilities: ['attack', 'ki_strike', 'flurry', 'stunning_fist', 'palm_strike', 'iron_body'], loot: [], coin: [0, 0], dtype: 'blunt', unique: true, resist: { holy: 1.5, negative: -1, poison: 0 }, immune: ['poison', 'sleep', 'charm', 'fear', 'bleed'],
    desc: 'The eldest of the Pleiades: a dullahan in a maid\'s dress and spectacles, prim and kind, who fights with her fists in spiked gauntlets.' },
  cz: { name: 'CZ2128 Delta', lvl: 46, model: 'shizu', tags: ['humanoid', 'construct', 'boss'], hp: 2.0, atk: 1.5, def: 1.3, eva: 18, move: 5, ranged: 8, abilities: ['attack', 'hip_shot', 'called_shot', 'scattershot', 'suppressing_fire', 'execution_shot'], loot: [], coin: [0, 0], dtype: 'pierce', gun: 'assault_rifle', unique: true, resist: { poison: 0, lightning: 1.3 }, immune: ['poison', 'sleep', 'charm', 'fear', 'bleed'],
    desc: 'Shizu, one of the Pleiades: an automaton in a maid\'s dress who says little and shoots very well.' },
  aura: { name: 'Aura Bella Fiora', lvl: 100, model: 'aura', tags: ['humanoid', 'elf', 'boss'], hp: 5, atk: 3.2, def: 2.6, eva: 35, mag: 1.6, move: 7, ranged: 8, abilities: ['attack', 'aimed_shot', 'volley', 'summon_dire_wolf', 'beast_command', 'call_the_hunt', 'fear_aura'], loot: [], coin: [0, 0], dtype: 'pierce', unique: true, immune: ['fear', 'charm', 'sleep'],
    desc: 'Guardian of the Sixth Floor, a dark elf girl and a beast tamer: a bow in her hands, a whip at her belt and her beasts at her call.' },
  mare: { name: 'Mare Bello Fiore', lvl: 100, model: 'mare', tags: ['humanoid', 'elf', 'boss'], hp: 5.5, atk: 2.6, def: 3, eva: 20, mag: 4.5, move: 5, ranged: 6, abilities: ['attack', 'earthquake', 'entangle', 'call_lightning', 'mass_cure', 'heal', 'regrowth', 'earth_surge'], loot: [], coin: [0, 0], dtype: 'blunt', unique: true, immune: ['fear', 'charm', 'sleep'],
    desc: 'Guardian of the Sixth Floor with his sister, a dark elf boy and a druid: shy, and able to split the earth open with his staff.' },
  evil_lord_wrath: { name: 'Evil Lord Wrath', lvl: 80, model: 'evil_lord_wrath', tags: ['demon', 'boss'], hp: 4.5, atk: 3, def: 2.6, eva: 15, mag: 2, move: 5, abilities: ['attack', 'hellfire_cleave', 'whirlwind', 'pillar_of_hellfire', 'fear_aura'], loot: [], coin: [0, 0], dtype: 'fire', unique: true, resist: { fire: 0, holy: 1.3 }, immune: ['fear', 'charm', 'sleep', 'poison'],
    desc: 'One of the Evil Lords who served Demiurge as Jaldabaoth. Its look and its strength here are this game\'s own: the biggest of the three, all heat and fury.' },
  evil_lord_envy: { name: 'Evil Lord Envy', lvl: 80, model: 'evil_lord_envy', tags: ['demon', 'boss'], hp: 3.2, atk: 2, def: 2.2, eva: 25, mag: 3.4, move: 5, ranged: 6, abilities: ['attack', 'greater_word_of_curse', 'curse_of_weakness', 'charm_species', 'hellfire_bolt'], loot: [], coin: [0, 0], dtype: 'negative', unique: true, resist: { fire: 0.25, holy: 1.3 }, immune: ['fear', 'charm', 'sleep', 'poison'],
    desc: 'One of the Evil Lords who served Demiurge as Jaldabaoth. Its look and its strength here are this game\'s own: it curses what it cannot have.' },
  evil_lord_greed: { name: 'Evil Lord Greed', lvl: 80, model: 'evil_lord_greed', tags: ['demon', 'boss'], hp: 4, atk: 2.6, def: 2.4, eva: 18, mag: 2.6, move: 5, abilities: ['attack', 'drain_strike', 'hellfire_drain', 'wasting_curse', 'fear'], loot: [], coin: [0, 0], dtype: 'slash', unique: true, resist: { fire: 0.25, holy: 1.3 }, immune: ['fear', 'charm', 'sleep', 'poison'],
    desc: 'One of the Evil Lords who served Demiurge as Jaldabaoth. Its look and its strength here are this game\'s own: it takes, and keeps what it takes.' },
  albedo: { name: 'Albedo', lvl: 100, model: 'albedo_armor', tags: ['demon', 'boss'], hp: 8, atk: 3.4, def: 5, eva: 25, move: 6, abilities: ['attack', 'cleave', 'taunt', 'fortress', 'guard', 'fear_aura', 'charm_gaze', 'nullify'], loot: [], coin: [0, 0], dtype: 'slash', unique: true, resist: { holy: 1.2, fire: 0.5, negative: 0.5 }, immune: ['sleep', 'charm', 'fear'],
    desc: 'The Overseer of the Floor Guardians, a succubus with black wings and horns, here in her full plate of black, Hermes Trismegistus, with a bardiche in her hands. Of all the Guardians she is the hardest to hurt.' },
  cocytus: { name: 'Cocytus', lvl: 100, model: 'cocytus', tags: ['boss'], hp: 7, atk: 4, def: 3.5, move: 5, abilities: ['attack', 'cleave', 'sixfold_slash', 'frost_aura', 'power_strike', 'fortress', 'nullify'], loot: [], coin: [0, 0], dtype: 'slash', unique: true, resist: { cold: 0 } },
  // (worldItem: the red orb in his ribs is one of the story's World Items, whatever else he carries)
  ainz: { name: 'Ainz Ooal Gown', lvl: 100, model: 'ainz', worldItem: true, tags: ['undead', 'boss'], hp: 6, atk: 2, def: 3, mag: 5, move: 5, abilities: ['grasp_heart', 'reality_slash', 'negative_burst', 'hellflame_spell', 'black_hole', 'body_of_effulgent_beryl', 'explode_mine', 'perfect_warrior', 'fallen_down', 'ia_shub_niggurath', 'create_death_knight', 'death', 'true_death', 'despair_aura_v', 'time_stop', 'triplet_maximize_magic', 'fly', 'nullify', 'magic_immunity'], loot: [], coin: [0, 0], dtype: 'arcane', unique: true, resist: { negative: -1, poison: 0 }, immune: ['poison', 'sleep', 'fear', 'charm', 'bleed'] },
  // the same, trying his hand as a warrior on the sand of the Amphitheatre the night the workers come (game/raid.js; the
  // story has him practise his sword on them): a sword, a round shield, arts of the body and no magic at all. How good
  // he is at it is this game's.
  ainz_warrior: { name: 'Ainz Ooal Gown', lvl: 100, model: 'ainz_warrior', worldItem: true, tags: ['undead', 'boss'], hp: 4.5, atk: 2.1, def: 2.6, eva: 10, mag: 0.5, move: 5, abilities: ['attack', 'power_strike', 'cleave', 'shield_bash', 'fortress'], loot: [], coin: [0, 0], dtype: 'slash', unique: true, resist: { negative: -1, poison: 0 }, immune: ['poison', 'sleep', 'fear', 'charm', 'bleed'] },
  // The Treasury's watch and the Tomb's last answer (rpg/treasury.js; game/treasury.js). Pandora's Actor fights with what
  // he can copy of the Forty-One (the story: he takes their forms and uses their powers, at a lesser strength); Demiurge
  // with the fire and the commanding voice the story gives him. Their numbers are this game's own.
  pandora: { name: 'Pandora\'s Actor', lvl: 100, model: 'pandora', tags: ['humanoid', 'boss'], hp: 5, atk: 2.8, def: 2.8, eva: 25, mag: 3, move: 6, abilities: ['attack', 'cleave', 'chain_dragon_lightning', 'reality_slash', 'fortress', 'nullify'], loot: [], coin: [0, 0], dtype: 'slash', unique: true, immune: ['fear', 'charm', 'sleep'] },
  demiurge: { name: 'Demiurge', lvl: 100, model: 'demiurge', tags: ['demon', 'boss'], hp: 5, atk: 2.4, def: 3, eva: 22, mag: 3.4, move: 6, abilities: ['attack', 'hellflame', 'fireball', 'fear_aura', 'charm_gaze', 'command_mantra', 'hellfire_wall', 'nullify'], loot: [], coin: [0, 0], dtype: 'fire', unique: true, resist: { fire: 0, holy: 1.2, negative: 0.5 }, immune: ['sleep', 'charm', 'fear', 'poison'] },
  // Rubedo, Albedo's younger sister: the story says only that she is the strongest being in the Tomb, stronger than its
  // master, and kept apart. What she can do it never says; her body and her arts here are this game's own (render/
  // models.js rubedo: armour shut head to foot, nothing of her shown). The strongest unit in the game.
  rubedo: { name: 'Rubedo', lvl: 100, model: 'rubedo', tags: ['boss'], hp: 11, atk: 5.2, def: 5.2, eva: 35, mag: 3, move: 7, abilities: ['attack', 'cleave', 'sixfold_slash', 'power_strike', 'fortress', 'fear_aura', 'nullify'], loot: [], coin: [0, 0], dtype: 'slash', unique: true, resist: { fire: 0.5, cold: 0.5, lightning: 0.5, holy: 0.5, negative: 0.5, acid: 0.5 }, immune: ['fear', 'charm', 'sleep', 'poison', 'stun'] },
  // Gargantua, the Fourth Floor's siege golem, at a size a battle can hold (render/models.js gargantua_b)
  gargantua: { name: 'Gargantua', lvl: 100, model: 'gargantua_b', tags: ['construct', 'boss'], hp: 12, atk: 4.6, def: 6, eva: 0, move: 3, abilities: ['attack', 'power_strike', 'cleave', 'fortress', 'taunt'], loot: [], coin: [0, 0], dtype: 'blunt', unique: true, resist: { poison: 0, negative: 0, holy: 0.5 }, immune: ['poison', 'sleep', 'charm', 'fear', 'bleed'] },
  // Sebas Tian in his true form: the story names it, and never shows it (render/beasts.js SEBAS: this game's own look)
  sebas_dragon: { name: 'Sebas Tian, in his true form', lvl: 100, model: 'sebas_dragon', tags: ['beast', 'dragon', 'boss'], hp: 9, atk: 4.8, def: 4.2, eva: 15, mag: 2, move: 6, flying: true, abilities: ['bite', 'tail_lash', 'dragon_fear', 'dragon_palm', 'ki_strike', 'iron_body'], loot: [], coin: [0, 0], dtype: 'blunt', unique: true, resist: { fire: 0.5, cold: 0.5 }, immune: ['fear', 'charm', 'sleep'] },
};
// Hamsuke in the Tomb, at her training on the Sixth Floor (game/raid.js): the Wise King of the Forest after Momon took
// her, as strong as ever; beaten there she is not killed (the forest's own beast is MONSTERS.hamsuke)
MONSTERS.hamsuke_tomb = { ...MONSTERS.hamsuke, name: 'Hamsuke', unique: false, desc: 'The Wise King of the Forest, now Hamsuke, the beast Momon of E-Rantel rides, training on the Sixth Floor of the Tomb under Aura\'s eye.' };

// Stat block for a monster at a given level (defaults to its base level).
// The creatures the story's summoning spells call that the bestiary above does not have (data/canon_magic.js).
for (const [id, m] of Object.entries(CANON_SUMMONS)) if (!MONSTERS[id]) MONSTERS[id] = m;
// The guardians of this game's own World weapons and their reliquaries' escorts (data/legends.js).
Object.assign(MONSTERS, PURGATORY_MONSTERS, HUNTER_MONSTERS); // what crawls out of Hellsing's Purgatory (data/hellsing.js)
Object.assign(MONSTERS, RELIC_MONSTERS, BOSS_MONSTERS, CALLED_MONSTERS); // the World weapons' guardians (data/legends.js); the World Items' four keepers, their mannequins, thornlings and field props (data/bosses.js)
// (owner's rule) The Tomb's own fight all out from the first turn: no super-tier spell or once-a-battle art kept back
// (rpg/battleai.js bestPlan), wherever they are met: in the Tomb, out in the world, in the arena's draws.
export const TOMB_OWN = ['ainz', 'albedo', 'shalltear', 'cocytus', 'aura', 'mare', 'demiurge', 'jaldabaoth', 'pandora', 'sebas', 'sebas_dragon',
  'rubedo', 'gargantua', 'victim', 'yuri', 'cz', 'entoma', 'narberal', 'solution', 'lupusregina', 'neuronist', 'kyouhukou',
  'evil_lord_wrath', 'evil_lord_envy', 'evil_lord_greed', 'eight_edge', 'vampire_bride'];
for (const id of TOMB_OWN) if (MONSTERS[id]) MONSTERS[id].allOut = true;
// (owner's rule, #378) and at their full strength: what each of them has in the story and in its own games, over the
// records above (data/tombkits.js); and what they call to a fight, which fights as they do.
for (const [id, m] of Object.entries(TOMB_SUMMONS)) if (!MONSTERS[id]) MONSTERS[id] = { ...m, allOut: true };
for (const [id, { add = [], drop = [], ...stats }] of Object.entries(TOMB_KITS)) {
  const m = MONSTERS[id];
  if (!m) continue;
  Object.assign(m, stats);
  m.abilities = [...new Set([...m.abilities.filter((a) => !drop.includes(a)), ...add])];
}

// What a monster is, in a word, for a sheet: its own (kind: Hamsuke is a magical beast, not one of the peoples), else by its tags.
const KINDS = [['undead', 'Undead'], ['demon', 'Demon'], ['angel', 'Angel'], ['dragon', 'Dragon'], ['construct', 'Construct'], ['spirit', 'Spirit'], ['beast', 'Beast'], ['demihuman', 'Demi-human'], ['human', 'Human']];
export function monsterKind(m) {
  if (!m) return 'Monster';
  return m.kind || KINDS.find(([t]) => (m.tags || []).includes(t))?.[1] || 'Monster';
}
export function monsterStats(id, lvl) {
  const m = MONSTERS[id];
  const L = lvl || m.lvl;
  const hp = Math.round((10 + 6.5 * L) * (m.hp || 1));
  const atk = (2.5 + 1.9 * L) * (m.atk || 1);
  const matk = (3 + 1.7 * L) * (m.mag || 0.6);
  const def = (1 + 1.05 * L) * (m.def || 1);
  const mdef = (1 + 0.8 * L) * (m.mdef || m.def || 1);
  return {
    lvl: L, hp, mp: Math.round(10 + L * 4 * (m.mag || 0.5)), sp: Math.round(10 + L * 2.5), atk, matk, heal: matk, def, mdef,
    acc: 74 + L * 1.4, eva: 4 + L * 0.45 + (m.eva || 0), crit: 5, move: m.move || 4, speed: 8 + L * 0.35 + (m.eva || 0) * 0.1,
  };
}

// XP for defeating a monster at level L, scaled by its toughness.
export function monsterXP(id, lvl) {
  const m = MONSTERS[id];
  const L = lvl || m.lvl;
  const tough = ((m.hp || 1) + (m.atk || 1) + (m.def || 1) + (m.mag || 0) * 0.5) / 3;
  return Math.round((8 + 6 * Math.pow(L, 1.3)) * tough);
}

// Encounter groups by region and time. Each entry: [weight, [[id, min, max], ...], minLevel, maxLevel]
export const ENCOUNTERS = {
  plains_day: [[5, [['wolf', 2, 3]]], [3, [['boar', 1, 2]]], [3, [['bandit', 2, 3], ['bandit_archer', 0, 1]]], [1, [['goblin', 2, 4]]]],
  plains_night: [[4, [['wolf', 2, 4]]], [3, [['bandit', 2, 4], ['bandit_archer', 1, 1]]], [2, [['zombie', 2, 3], ['skeleton', 0, 2]]]],
  forest_edge: [[5, [['goblin', 2, 4], ['goblin_archer', 0, 1]]], [4, [['wolf', 2, 3]]], [2, [['boar', 1, 2]]], [1, [['goblin', 2, 3], ['goblin_shaman', 1, 1]]]],
  forest_deep: [[4, [['goblin', 2, 4], ['goblin_archer', 1, 2], ['goblin_shaman', 0, 1], ['hobgoblin', 0, 1]]], [3, [['dire_wolf', 1, 2], ['wolf', 1, 2]]], [3, [['ogre', 1, 1], ['goblin', 2, 3]]], [1, [['ogre', 2, 2]]]],
  forest_night: [[3, [['dire_wolf', 1, 3]]], [3, [['goblin', 3, 5], ['goblin_shaman', 1, 1], ['hobgoblin', 0, 1]]], [2, [['ogre', 1, 2]]]],
  hills: [[4, [['bandit', 2, 4], ['bandit_archer', 1, 1]]], [3, [['wolf', 3, 4]]], [2, [['ogre', 1, 2]]], [1, [['mercenary', 2, 3]]]],
  mountains: [[4, [['ogre', 1, 2]]], [3, [['troll', 1, 1]]], [3, [['dire_wolf', 2, 3]]]],
  katze: [[5, [['skeleton', 2, 4], ['skeleton_archer', 0, 2]]], [4, [['zombie', 2, 3], ['ghoul', 1, 2]]], [3, [['skeleton_warrior', 1, 2], ['skeleton', 2, 3]]], [2, [['wraith', 1, 2], ['ghoul', 1, 2]]], [1, [['elder_lich', 1, 1], ['skeleton_warrior', 2, 2]]], [0.25, [['soul_eater', 1, 1]]]],
  marsh: [[4, [['wolf', 2, 3]]], [3, [['zombie', 2, 3]]], [2, [['boar', 1, 2]]]],
};

// Loot rolled after a battle.
// The named gear bosses and captains carry (data/treasure.js): added to their drops, and what a thief can lift.
for (const [id, g] of Object.entries(BOSS_GEAR)) {
  const m = MONSTERS[id];
  if (!m) continue;
  m.loot = [...(m.loot || []), ...(g.loot || [])];
  if (g.steal) m.steal = g.steal;
}
// The story's equipment its people carry (data/treasure.js CANON_HOLDERS): combat.js unitFromMonster gives it to
// the unit, which can use its powers, be robbed of it, and drops it when it falls.
for (const [id, items] of Object.entries(CANON_HOLDERS)) if (MONSTERS[id]) MONSTERS[id].carries = items;
// k: how much likelier its rare drops are (a chance under a third), as the world's difficulty has it (rpg/difficulty.js)
export function rollLoot(rng, id, k = 1) {
  const m = MONSTERS[id];
  const out = [];
  for (const [item, ch, a, b] of m.loot || []) if (rng.chance(ch < 1 / 3 ? Math.min(1 / 3, ch * k) : ch)) out.push([item, rng.int(a, b)]);
  const coin = m.coin ? rng.int(m.coin[0], m.coin[1]) : 0;
  return { items: out, coin };
}
