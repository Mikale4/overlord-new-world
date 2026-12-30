// The class tree of the overhaul (docs/CLASS_PLAN.md): 16 jobs and 15 races, each a base class of 15 levels with three
// advancements of 10 and a true awakening of 5 behind each. Written as short rows and built into the same class records
// data/classes.js keeps (hp, mp, sp, bab, growth, grants...), under ids of their own, so an old class and a new one can
// never be mistaken for each other in a save: jb_ a job's base, ja_ its advancement, jw_ its awakening; rb_, ra_ and rw_
// the same for a race.
//
// What each level teaches is a choice of three (data/treekit.js): a class only names its slots here.
// Men and women share a base class; from the advancement on each has a kit and a growth of their own (gm, gf).
import { GUEST_ROWS } from './guests.js';
import { LINE_GIFTS } from './linegifts.js';
import { GUN_KINDS } from './guns.js';

// The levels that teach something, by step of the line: every other one (the owner's rule: "Every single class in the game
// should have something to learn at every other level ... At level two, it's just level up"). The first is slot s1, the
// second s2 and so on: the slots that came last (an advancement's fifth level, an awakening's third) are named last, so
// that whoever chose the others before keeps what they chose.
export const SLOTS_AT = { base: [1, 3, 5, 7, 9, 11, 13, 15], adv: [1, 3, 7, 9, 5], wake: [1, 5, 3] };
export const MAX_AT = { base: 15, adv: 10, wake: 5 };

// n: name, or [his, hers]. s: [HP, MP, SP, base attack] a level. g: growth a level (gm/gf: his and hers).
// arm: the armour the job is trained in (a base's; an advancement's replaces it while it is the main job).
// w: weapon kinds it teaches. cast: the magic its levels count for, with a share of a level if not whole.
const J = {
  martial: { n: 'Martial Artist', arm: 'cloth', w: ['knuckles', 'wraps', 'staff'], s: [9, 1, 4, 0.6], g: { dex: 0.55, con: 0.25, str: 0.15 }, was: ['monk'],
    d: 'Bare hands, a quick eye and years of the same strike. Cloth is all the armour they need.',
    adv: {
      monk: { n: 'Monk', s: [9, 2, 4, 0.6], gm: { dex: 0.5, wis: 0.3, con: 0.2 }, gf: { dex: 0.6, wis: 0.35 }, was: ['monk'], d: ['Breath and stillness: he takes the blow, and gives it back.', 'Breath and flow: she is never where the blow lands.'],
        wake: { enlightened: { n: 'Enlightened One', s: [11, 4, 5, 0.7], gm: { dex: 0.5, wis: 0.4, con: 0.2 }, gf: { dex: 0.6, wis: 0.5 } } } },
      brawler: { n: 'Brawler', s: [11, 0, 4, 0.65], gm: { dex: 0.45, con: 0.35, str: 0.2 }, gf: { dex: 0.6, con: 0.2, cha: 0.15 }, d: ['Pit fighting: whatever wins.', 'Pit fighting: faster, meaner, and the crowd is hers.'],
        wake: { pit: { n: ['Pit King', 'Pit Queen'], s: [13, 0, 5, 0.75], gm: { dex: 0.5, con: 0.5, str: 0.2 }, gf: { dex: 0.7, con: 0.25, cha: 0.2 } } } },
      grappler: { n: 'Grappler', s: [12, 0, 4, 0.6], gm: { str: 0.55, con: 0.4 }, gf: { str: 0.4, dex: 0.35, con: 0.2 }, d: ['Lifts what should not be lifted, and throws it.', 'Joints, holds and leverage: size is no help against her.'],
        wake: { titan: { n: ['Titan', 'Titaness'], s: [15, 0, 5, 0.7], gm: { str: 0.7, con: 0.5 }, gf: { str: 0.55, dex: 0.4, con: 0.25 } } } },
    } },
  ranger: { n: 'Ranger', arm: 'medium', w: ['shortbow', 'longbow', ...GUN_KINDS, 'whip'], s: [7, 1, 3, 0.55], g: { dex: 0.6, wis: 0.2, con: 0.15 }, was: ['ranger'],
    d: 'Reads the ground, keeps the distance and does not miss twice.',
    adv: {
      gunner: { n: 'Gunner', s: [7, 0, 4, 0.6], gm: { dex: 0.65, con: 0.25 }, gf: { dex: 0.7, wis: 0.2 }, was: ['gunner'], d: ['Heavy shot, steady stance, one hole.', 'Two pistols and never standing still.'],
        wake: { gunslinger: { n: 'Gunslinger', s: [8, 0, 5, 0.75], gm: { dex: 0.8, con: 0.35 }, gf: { dex: 0.95, wis: 0.2 } } } },
      beast_tamer: { n: 'Beast Tamer', s: [8, 2, 3, 0.5], gm: { dex: 0.4, wis: 0.25, con: 0.3 }, gf: { dex: 0.45, cha: 0.3, wis: 0.2 }, was: ['beast_tamer'], cast: ['nature', 0.5], d: ['The whip, the pack, and first bite.', 'The whip, the pack, and a voice they all obey.'],
        wake: { beast_king: { n: ['Beast King', 'Beast Queen'], s: [10, 3, 4, 0.6], gm: { dex: 0.5, wis: 0.3, con: 0.4 }, gf: { dex: 0.55, cha: 0.4, wis: 0.25 }, cast: ['nature', 0.5] } } },
      sharpshooter: { n: 'Sharpshooter', s: [6, 1, 3, 0.65], gm: { dex: 0.7, str: 0.2 }, gf: { dex: 0.75, wis: 0.2 }, d: ['One arrow, drawn to the ear, through anything.', 'One arrow, held until the moment is right.'],
        wake: { skypiercer: { n: 'Skypiercer', s: [7, 1, 4, 0.8], gm: { dex: 0.9, str: 0.3 }, gf: { dex: 1, wis: 0.25 } } } },
    } },
  knight: { n: 'Knight', arm: 'heavy', w: ['longsword', 'greatsword', 'mace', 'spear'], shield: true, s: [11, 0, 3, 0.55], g: { con: 0.45, str: 0.4, cha: 0.1 }, was: ['knight'],
    d: 'Plate, shield and a promise: nobody behind them is hurt.',
    adv: {
      paladin: { n: 'Paladin', s: [10, 3, 2, 0.55], gm: { str: 0.35, con: 0.3, wis: 0.3 }, gf: { str: 0.3, wis: 0.4, cha: 0.25 }, was: ['paladin'], cast: ['divine', 0.5], d: ['The shield of the faith.', 'The blade of the faith.'],
        wake: { crusader: { n: 'Crusader', s: [13, 4, 3, 0.7], gm: { str: 0.45, con: 0.4, wis: 0.35 }, gf: { str: 0.4, wis: 0.5, cha: 0.3 }, cast: ['divine', 0.5] } } },
      dark_knight: { n: 'Dark Knight', s: [11, 1, 3, 0.6], gm: { str: 0.5, con: 0.4 }, gf: { str: 0.5, con: 0.2, cha: 0.25 }, was: ['dark_knight'], d: ['Pays in his own blood, and takes it back.', 'Dread walks in front of her.'],
        wake: { executioner: { n: 'Executioner', s: [13, 1, 4, 0.75], gm: { str: 0.7, con: 0.45 }, gf: { str: 0.7, con: 0.25, cha: 0.3 } } } },
      defender: { n: 'Defender', s: [14, 0, 3, 0.45], gm: { con: 0.65, str: 0.3 }, gf: { con: 0.55, wis: 0.25, str: 0.15 }, d: ['A wall that hits back.', 'A wall that covers everyone.'],
        wake: { aegis: { n: 'Aegis', s: [18, 0, 4, 0.55], gm: { con: 0.85, str: 0.35 }, gf: { con: 0.7, wis: 0.35, str: 0.15 } } } },
    } },
  warrior: { n: 'Warrior', arm: 'medium', w: ['handaxe', 'battleaxe', 'greataxe', 'greatsword', 'club', 'warhammer'], s: [10, 0, 3, 0.6], g: { str: 0.55, con: 0.35 }, was: ['warrior'],
    d: 'Axes, weight and no wasted words.',
    adv: {
      berserker: { n: 'Berserker', s: [12, 0, 3, 0.65], gm: { str: 0.6, con: 0.4 }, gf: { str: 0.55, dex: 0.3, con: 0.15 }, was: ['berserker'], d: ['The worse the wound, the harder the swing.', 'She starts fast and does not stop.'],
        wake: { wrathbringer: { n: 'Wrathbringer', s: [15, 0, 4, 0.8], gm: { str: 0.8, con: 0.45 }, gf: { str: 0.75, dex: 0.35, con: 0.2 } } } },
      warlord: { n: 'Warlord', arm: 'heavy', s: [11, 0, 3, 0.55], gm: { str: 0.45, con: 0.3, cha: 0.25 }, gf: { str: 0.35, cha: 0.45, con: 0.2 }, d: ['Leads from the front rank.', 'Wins it before the first blow, and then leads the blow.'],
        wake: { conqueror: { n: 'Conqueror', arm: 'heavy', s: [14, 0, 4, 0.7], gm: { str: 0.6, con: 0.35, cha: 0.3 }, gf: { str: 0.5, cha: 0.6, con: 0.25 } } } },
      weapon_master: { n: 'Weapon Master', s: [10, 0, 4, 0.7], gm: { str: 0.55, dex: 0.25, con: 0.15 }, gf: { str: 0.4, dex: 0.45, con: 0.1 }, w: ['longsword', 'spear', 'halberd', 'mace', 'shortsword', 'katana'], d: ['Any weapon, and he is better with it than you.', 'Any weapon, and the next one is already in her hand.'],
        wake: { thousand_arms: { n: 'Thousand Arms', s: [12, 0, 5, 0.85], gm: { str: 0.7, dex: 0.35, con: 0.15 }, gf: { str: 0.55, dex: 0.6, con: 0.1 } } } },
    } },
  swordsman: { n: ['Swordsman', 'Swordswoman'], arm: 'medium', w: ['shortsword', 'longsword', 'greatsword', 'katana', 'rapier'], s: [9, 0, 4, 0.65], g: { str: 0.45, dex: 0.35, con: 0.15 }, was: ['fighter', 'swordmaster'],
    d: 'The sword, and everything that can be done with one.',
    adv: {
      samurai: { n: 'Samurai', arm: 'heavy', s: [10, 0, 4, 0.7], gm: { str: 0.45, dex: 0.3, con: 0.25 }, gf: { dex: 0.45, str: 0.35, wis: 0.2 }, was: ['samurai'], d: ['One cut, with all of him behind it.', 'One cut, and it is already over.'],
        wake: { sword_saint: { n: 'Sword Saint', arm: 'heavy', s: [12, 0, 5, 0.85], gm: { str: 0.6, dex: 0.4, con: 0.25 }, gf: { dex: 0.6, str: 0.5, wis: 0.2 }, was: ['sword_saint'] } } },
      duelist: { n: 'Duelist', s: [8, 0, 4, 0.75], gm: { dex: 0.6, str: 0.2, con: 0.15 }, gf: { dex: 0.65, cha: 0.25 }, d: ['One opponent, one opening.', 'One opponent, and she chooses when it ends.'],
        wake: { maestro: { n: 'Maestro', s: [10, 0, 5, 0.9], gm: { dex: 0.85, str: 0.25, con: 0.15 }, gf: { dex: 0.9, cha: 0.35 } } } },
      blade_dancer: { n: 'Blade Dancer', s: [8, 0, 5, 0.65], gm: { dex: 0.45, str: 0.45 }, gf: { dex: 0.6, cha: 0.3 }, d: ['Two swords and a storm of feet.', 'Two swords and not one step out of time.'],
        wake: { tempest: { n: 'Tempest', s: [10, 0, 6, 0.8], gm: { dex: 0.65, str: 0.6 }, gf: { dex: 0.85, cha: 0.4 } } } },
    } },
  lancer: { n: 'Lancer', arm: 'heavy', w: ['spear', 'halberd', 'javelin'], s: [10, 0, 3, 0.6], g: { str: 0.5, con: 0.3, dex: 0.15 }, was: [],
    d: 'Reach first. The other side of the spear is somebody else\'s problem.',
    adv: {
      dragoon: { n: 'Dragoon', s: [10, 0, 4, 0.65], gm: { str: 0.55, con: 0.3, dex: 0.1 }, gf: { str: 0.4, dex: 0.45, con: 0.1 }, d: ['Goes up, and comes down.', 'Goes up, and you never see where she lands.'],
        wake: { dragon_rider: { n: 'Dragon Rider', s: [12, 1, 5, 0.8], gm: { str: 0.75, con: 0.4, dex: 0.1 }, gf: { str: 0.55, dex: 0.6, con: 0.1 } } } },
      halberdier: { n: 'Halberdier', s: [12, 0, 3, 0.6], gm: { str: 0.45, con: 0.45 }, gf: { str: 0.4, con: 0.3, dex: 0.25 }, d: ['Nothing passes the gate.', 'Nothing comes inside the length of the pole.'],
        wake: { sentinel: { n: 'Sentinel', s: [15, 0, 4, 0.7], gm: { str: 0.6, con: 0.6 }, gf: { str: 0.55, con: 0.4, dex: 0.3 } } } },
      javelineer: { n: 'Javelineer', s: [8, 0, 4, 0.65], gm: { str: 0.45, dex: 0.45 }, gf: { dex: 0.6, str: 0.3 }, d: ['Throws it through the shield.', 'Throws three before the first one lands.'],
        wake: { thunderspear: { n: 'Thunderspear', s: [10, 2, 5, 0.8], gm: { str: 0.65, dex: 0.6 }, gf: { dex: 0.8, str: 0.45 } } } },
    } },
  thief: { n: 'Thief', arm: 'light', w: ['dagger', 'shortsword', 'kunai', 'shuriken'], s: [6, 0, 4, 0.55], g: { dex: 0.65, int: 0.15, cha: 0.15 }, was: ['thief'],
    d: 'Quiet feet, quick hands, and never the front door.',
    adv: {
      assassin: { n: 'Assassin', s: [7, 0, 4, 0.65], gm: { dex: 0.65, str: 0.25 }, gf: { dex: 0.7, int: 0.25 }, was: ['assassin'], d: ['One knife, one mark.', 'Poison first. The knife is a courtesy.'],
        wake: { nightblade: { n: 'Nightblade', s: [8, 1, 5, 0.8], gm: { dex: 0.9, str: 0.35 }, gf: { dex: 0.95, int: 0.35 } } } },
      ninja: { n: 'Ninja', s: [7, 2, 4, 0.6], gm: { dex: 0.6, con: 0.2, wis: 0.15 }, gf: { dex: 0.65, wis: 0.3 }, was: ['ninja'], d: ['Steel, smoke and gone.', 'Seals, shadows and too many of her.'],
        wake: { shinobi: { n: ['Shinobi Lord', 'Shinobi Lady'], s: [9, 3, 5, 0.75], gm: { dex: 0.85, con: 0.3, wis: 0.15 }, gf: { dex: 0.85, wis: 0.45 } } } },
      phantom_thief: { n: 'Phantom Thief', s: [7, 1, 4, 0.55], gm: { dex: 0.55, cha: 0.4 }, gf: { dex: 0.5, cha: 0.5 }, d: ['He told you he would steal it. You still did not see him.', 'She will have it, and you will thank her.'],
        wake: { king_thieves: { n: ['King of Thieves', 'Queen of Thieves'], s: [9, 2, 5, 0.7], gm: { dex: 0.75, cha: 0.55 }, gf: { dex: 0.7, cha: 0.7 } } } },
    } },
  arcane: { n: 'Arcane Mage', arm: 'cloth', w: ['staff', 'wand', 'grimoire'], s: [4, 6, 0, 0.25], g: { int: 0.7, wis: 0.2 }, cast: ['arcane'], was: ['mage'],
    d: 'Magic as it is taught: studied, exact and larger every year.',
    adv: {
      elemental: { n: 'Elemental Mage', s: [4, 7, 0, 0.25], gm: { int: 0.8, con: 0.1 }, gf: { int: 0.8, wis: 0.15 }, cast: ['arcane'], d: ['Fire, and what is left after it.', 'Frost and lightning, one after the other.'],
        wake: { archmage: { n: 'Archmage', s: [5, 10, 0, 0.3], gm: { int: 1.1, con: 0.15 }, gf: { int: 1.1, wis: 0.2 }, cast: ['arcane'], minTier: 5, was: ['archmage'] } } },
      chronomancer: { n: 'Chronomancer', s: [4, 6, 0, 0.25], gm: { int: 0.6, dex: 0.3 }, gf: { int: 0.6, wis: 0.35 }, cast: ['arcane'], d: ['Takes the seconds out of your hands.', 'Gives the seconds to her friends.'],
        wake: { time_lord: { n: ['Lord of Time', 'Lady of Time'], s: [5, 9, 0, 0.3], gm: { int: 0.85, dex: 0.4 }, gf: { int: 0.85, wis: 0.45 }, cast: ['arcane'] } } },
      illusionist: { n: 'Illusionist', s: [4, 6, 0, 0.25], gm: { int: 0.6, cha: 0.35 }, gf: { int: 0.55, cha: 0.4 }, cast: ['arcane'], d: ['Many of him, and none of them there.', 'What you see is what she chose.'],
        wake: { dreamweaver: { n: 'Dreamweaver', s: [5, 9, 0, 0.3], gm: { int: 0.85, cha: 0.45 }, gf: { int: 0.8, cha: 0.55 }, cast: ['arcane'] } } },
    } },
  black: { n: 'Black Mage', arm: 'cloth', w: ['scythe', 'staff', 'grimoire'], s: [5, 5, 1, 0.3], g: { int: 0.65, con: 0.2, cha: 0.1 }, cast: ['arcane'], was: ['necromancer'],
    d: 'The magic other mages do not teach.',
    adv: {
      necromancer: { n: 'Necromancer', s: [5, 6, 0, 0.3], gm: { int: 0.65, con: 0.3 }, gf: { int: 0.65, wis: 0.3 }, cast: ['arcane'], was: ['necromancer'], d: ['Raises them to fight.', 'Asks them, and they come.'],
        wake: { deathlord: { n: 'Deathlord', s: [7, 9, 0, 0.35], gm: { int: 0.95, con: 0.4 }, gf: { int: 0.95, wis: 0.4 }, cast: ['arcane'] } } },
      warlock: { n: ['Warlock', 'Witch'], s: [5, 6, 0, 0.3], gm: { int: 0.6, cha: 0.35 }, gf: { int: 0.55, cha: 0.25, wis: 0.15 }, cast: ['arcane'], d: ['A pact, and the fire that came with it.', 'Curses, brewed slowly and kept for years.'],
        wake: { archfiend: { n: 'Archfiend', s: [7, 9, 1, 0.35], gm: { int: 0.85, cha: 0.5 }, gf: { int: 0.85, cha: 0.35, wis: 0.15 }, cast: ['arcane'] } } },
      voidcaller: { n: 'Voidcaller', s: [4, 7, 0, 0.3], gm: { int: 0.75, con: 0.2 }, gf: { int: 0.75, cha: 0.2 }, cast: ['arcane'], d: ['Opens the hole and holds it there.', 'Opens the hole and lets it look at you.'],
        wake: { oblivion: { n: 'Oblivion', s: [6, 10, 0, 0.35], gm: { int: 1.1, con: 0.25 }, gf: { int: 1.1, cha: 0.25 }, cast: ['arcane'] } } },
    } },
  red: { n: 'Red Mage', arm: 'medium', w: ['rapier', 'longsword', 'longbow', 'wand'], s: [7, 4, 2, 0.45], g: { int: 0.55, dex: 0.25, wis: 0.15 }, cast: ['arcane', 0.6], was: ['spellblade'],
    d: 'A blade in one hand and a spell in the other, and the wit to use both.',
    adv: {
      magic_sword: { n: ['Magic Swordsman', 'Magic Swordswoman'], s: [8, 3, 3, 0.6], gm: { int: 0.5, con: 0.25, str: 0.2 }, gf: { int: 0.55, dex: 0.4 }, cast: ['arcane', 0.6], was: ['spellblade'], d: ['The sword carries the spell.', 'The spell carries the sword.'],
        wake: { runeblade: { n: 'Runeblade', s: [10, 5, 4, 0.75], gm: { int: 0.75, con: 0.3, str: 0.2 }, gf: { int: 0.8, dex: 0.45 }, cast: ['arcane', 0.6] } } },
      sage: { n: 'Sage', s: [5, 7, 0, 0.3], gm: { int: 0.5, wis: 0.45 }, gf: { wis: 0.5, int: 0.45 }, cast: ['arcane'], d: ['White and black out of one book.', 'White and black out of one breath.'],
        wake: { archsage: { n: 'Archsage', s: [7, 10, 0, 0.35], gm: { int: 0.75, wis: 0.6 }, gf: { wis: 0.7, int: 0.65 }, cast: ['arcane'] } } },
      arcane_archer: { n: 'Arcane Archer', s: [6, 4, 3, 0.6], gm: { int: 0.55, dex: 0.35 }, gf: { int: 0.55, wis: 0.15, dex: 0.25 }, cast: ['arcane', 0.6], w: ['shortbow'], d: ['The arrow is only the start of it.', 'She draws, and there was never an arrow.'],
        wake: { astral_shot: { n: 'Astral Shot', s: [8, 6, 4, 0.75], gm: { int: 0.8, dex: 0.45 }, gf: { int: 0.85, wis: 0.2, dex: 0.25 }, cast: ['arcane', 0.6] } } },
    } },
  cleric: { n: 'Cleric', arm: 'medium', w: ['scepter', 'mace', 'staff'], s: [7, 5, 1, 0.4], g: { wis: 0.6, con: 0.2, cha: 0.15 }, cast: ['divine'], was: ['cleric'],
    d: 'Prayers that mend, and a mace for when they are not enough.',
    adv: {
      priest: { n: ['Priest', 'Priestess'], s: [6, 6, 0, 0.3], gm: { wis: 0.65, con: 0.25 }, gf: { wis: 0.7, cha: 0.25 }, cast: ['divine'], was: ['priest'], d: ['Keeps them standing.', 'Brings them back.'],
        wake: { saint: { n: 'Saint', s: [8, 9, 0, 0.35], gm: { wis: 0.95, con: 0.35 }, gf: { wis: 1, cha: 0.35 }, cast: ['divine'] } } },
      spiritualist: { n: 'Spiritualist', s: [7, 6, 1, 0.3], gm: { wis: 0.5, cha: 0.3, con: 0.15 }, gf: { wis: 0.45, cha: 0.45 }, cast: ['divine'], was: ['spiritualist'], d: ['Prays until heaven answers.', 'Sings and dances until heaven comes down to watch.'],
        wake: { spirit_sage: { n: 'Spirit Sage', s: [9, 9, 1, 0.35], gm: { wis: 0.75, cha: 0.4, con: 0.2 }, gf: { wis: 0.65, cha: 0.65 }, cast: ['divine'] } } },
      exorcist: { n: 'Exorcist', s: [8, 4, 2, 0.5], gm: { wis: 0.45, str: 0.3, con: 0.2 }, gf: { wis: 0.55, dex: 0.2, cha: 0.2 }, cast: ['divine', 0.6], d: ['The mace, the name, and out it comes.', 'The bell, the name, and out it comes.'],
        wake: { inquisitor: { n: 'Inquisitor', s: [10, 6, 3, 0.65], gm: { wis: 0.65, str: 0.4, con: 0.2 }, gf: { wis: 0.8, dex: 0.25, cha: 0.25 }, cast: ['divine', 0.6] } } },
    } },
  druid: { n: 'Druid', arm: 'light', w: ['staff', 'scepter', 'club'], s: [6, 5, 1, 0.35], g: { wis: 0.65, con: 0.25 }, cast: ['nature'], was: ['druid'],
    d: 'The forest\'s side of the argument.',
    adv: {
      shaman: { n: 'Shaman', s: [7, 5, 1, 0.35], gm: { wis: 0.55, con: 0.4 }, gf: { wis: 0.6, cha: 0.3 }, cast: ['nature'], was: ['shaman'], d: ['The ancestors stand with him.', 'The ancestors speak through her.'],
        wake: { spiritwalker: { n: 'Spiritwalker', s: [10, 8, 1, 0.4], gm: { wis: 0.8, con: 0.5 }, gf: { wis: 0.9, cha: 0.4 }, cast: ['nature'] } } },
      summoner: { n: 'Summoner', s: [5, 7, 0, 0.3], gm: { wis: 0.65, con: 0.25 }, gf: { wis: 0.65, cha: 0.3 }, cast: ['nature'], was: ['summoner'], d: ['Calls something large.', 'Calls something with a name.'],
        wake: { worldcaller: { n: 'Worldcaller', s: [7, 10, 0, 0.35], gm: { wis: 0.95, con: 0.35 }, gf: { wis: 0.95, cha: 0.4 }, cast: ['nature'] } } },
      shapeshifter: { n: 'Shapeshifter', s: [10, 3, 3, 0.55], gm: { wis: 0.4, str: 0.35, con: 0.25 }, gf: { wis: 0.4, dex: 0.45, con: 0.15 }, cast: ['nature', 0.5], d: ['The bear is the truth of him.', 'The cat, the hawk, and then the cat again.'],
        wake: { apex: { n: 'Apex', s: [14, 4, 4, 0.7], gm: { wis: 0.5, str: 0.5, con: 0.4 }, gf: { wis: 0.5, dex: 0.65, con: 0.2 }, cast: ['nature', 0.5] } } },
    } },
  seer: { n: 'Seer', arm: 'cloth', w: ['orb', 'wand', 'grimoire'], s: [5, 6, 0, 0.3], g: { wis: 0.45, int: 0.4, cha: 0.1 }, cast: ['arcane'], was: [],
    d: 'Sees the blow before it is thrown, and says so.',
    adv: {
      prophet: { n: ['Prophet', 'Prophetess'], s: [6, 6, 0, 0.3], gm: { wis: 0.6, int: 0.3 }, gf: { wis: 0.55, cha: 0.35 }, cast: ['arcane'], d: ['Speaks the doom, and it comes.', 'Speaks the hope, and it comes.'],
        wake: { oracle: { n: 'Oracle', s: [8, 9, 0, 0.35], gm: { wis: 0.9, int: 0.4 }, gf: { wis: 0.8, cha: 0.5 }, cast: ['arcane'] } } },
      stargazer: { n: 'Stargazer', s: [4, 7, 0, 0.3], gm: { int: 0.55, wis: 0.4 }, gf: { int: 0.5, wis: 0.45 }, cast: ['arcane'], d: ['Knows which star, and when it falls.', 'Knows every star by name, and they know her.'],
        wake: { star_magician: { n: 'Star Magician', s: [6, 10, 0, 0.35], gm: { int: 0.8, wis: 0.55 }, gf: { int: 0.7, wis: 0.65 }, cast: ['arcane'] } } },
      fortune: { n: 'Fortune Teller', s: [6, 5, 1, 0.35], gm: { wis: 0.35, int: 0.3, cha: 0.3 }, gf: { cha: 0.4, wis: 0.35, int: 0.2 }, cast: ['arcane'], d: ['The dice always owe him one.', 'The cards always like her.'],
        wake: { fateweaver: { n: 'Fateweaver', s: [8, 8, 1, 0.4], gm: { wis: 0.5, int: 0.45, cha: 0.4 }, gf: { cha: 0.55, wis: 0.5, int: 0.3 }, cast: ['arcane'] } } },
    } },
  bard: { n: 'Bard', arm: 'light', w: ['instrument', 'fans'], s: [6, 0, 2, 0.4], g: { cha: 0.6, dex: 0.35 }, was: ['bard'],
    d: 'The right song at the right moment, and a friend moves again.',
    adv: {
      dancer: { n: 'Dancer', s: [7, 0, 4, 0.55], gm: { dex: 0.5, cha: 0.45 }, gf: { cha: 0.55, dex: 0.45 }, d: ['The leap, the turn, the edge of the fan.', 'Every eye in the room, and then the fan.'],
        wake: { prima: { n: ['Principal Dancer', 'Prima Ballerina'], s: [9, 0, 5, 0.7], gm: { dex: 0.7, cha: 0.6 }, gf: { cha: 0.75, dex: 0.6 } } } },
      minstrel: { n: 'Minstrel', s: [6, 0, 2, 0.4], gm: { cha: 0.7, int: 0.25 }, gf: { cha: 0.75, wis: 0.2 }, d: ['Old war songs, played loud.', 'Quiet songs, and nobody dies while she sings.'],
        wake: { virtuoso: { n: 'Virtuoso', s: [8, 0, 3, 0.5], gm: { cha: 1, int: 0.3 }, gf: { cha: 1, wis: 0.3 } } } },
      war_drummer: { n: 'War Drummer', s: [9, 0, 3, 0.5], gm: { cha: 0.45, con: 0.3, str: 0.2 }, gf: { cha: 0.5, dex: 0.25, con: 0.2 }, d: ['The beat an army marches to.', 'The beat an army charges to.'],
        wake: { battle_herald: { n: 'Battle Herald', s: [12, 0, 4, 0.65], gm: { cha: 0.65, con: 0.4, str: 0.25 }, gf: { cha: 0.75, dex: 0.3, con: 0.25 } } } },
    } },
  alchemist: { n: 'Alchemist', arm: 'light', w: ['brew', 'dagger', 'wand'], s: [6, 3, 2, 0.4], g: { int: 0.65, dex: 0.2, con: 0.1 }, was: ['alchemist'],
    d: 'Everything is a mixture. Some of them explode.',
    adv: {
      apothecary: { n: 'Apothecary', s: [7, 4, 2, 0.4], gm: { int: 0.6, con: 0.3 }, gf: { int: 0.55, wis: 0.4 }, d: ['The dose makes the poison.', 'The dose makes the cure.'],
        wake: { brewmaster: { n: 'Brewmaster', s: [10, 6, 3, 0.5], gm: { int: 0.85, con: 0.4 }, gf: { int: 0.8, wis: 0.5 } } } },
      transmuter: { n: 'Transmuter', s: [7, 4, 2, 0.45], gm: { int: 0.6, str: 0.3 }, gf: { int: 0.65, dex: 0.25 }, d: ['The ground is only waiting to be something else.', 'Iron to glass, glass to rain.'],
        wake: { worldshaper: { n: 'Worldshaper', s: [9, 7, 3, 0.55], gm: { int: 0.85, str: 0.4 }, gf: { int: 0.95, dex: 0.3 } } } },
      philosopher: { n: 'Philosopher', s: [6, 5, 1, 0.4], gm: { int: 0.65, cha: 0.3 }, gf: { int: 0.6, cha: 0.35 }, d: ['Gold does the work.', 'Gold does as she says.'],
        wake: { grand_alchemist: { n: 'Grand Alchemist', s: [8, 8, 2, 0.5], gm: { int: 0.95, cha: 0.4 }, gf: { int: 0.9, cha: 0.45 } } } },
    } },
  engineer: { n: 'Engineer', arm: 'medium', w: ['warhammer', ...GUN_KINDS], s: [8, 1, 3, 0.5], g: { int: 0.4, str: 0.25, dex: 0.3 }, was: [],
    d: 'If it stands still, it can be improved. If it does not, it can be stopped.',
    adv: {
      machinist: { n: 'Machinist', s: [8, 1, 3, 0.55], gm: { int: 0.35, dex: 0.35, con: 0.25 }, gf: { int: 0.4, dex: 0.5 }, d: ['Big guns, bolted down.', 'Small guns, everywhere.'],
        wake: { siege_master: { n: 'Siege Master', s: [11, 2, 4, 0.7], gm: { int: 0.5, dex: 0.5, con: 0.35 }, gf: { int: 0.55, dex: 0.7 } } } },
      artificer: { n: 'Artificer', s: [8, 3, 2, 0.5], gm: { int: 0.5, str: 0.4 }, gf: { int: 0.6, wis: 0.3 }, d: ['The hammer, and what the hammer made.', 'The gem, and what the gem does.'],
        wake: { forgemaster: { n: 'Forgemaster', s: [11, 5, 3, 0.65], gm: { int: 0.7, str: 0.55 }, gf: { int: 0.85, wis: 0.4 } } } },
      golemsmith: { n: 'Golemsmith', s: [10, 2, 2, 0.5], gm: { int: 0.45, con: 0.5 }, gf: { int: 0.55, con: 0.25, wis: 0.15 }, d: ['Built it, climbed in.', 'Built it, and it follows her.'],
        wake: { colossus: { n: 'Colossus', s: [15, 3, 3, 0.65], gm: { int: 0.55, con: 0.65 }, gf: { int: 0.75, con: 0.35, wis: 0.2 } } } },
    } },
};

const R = {
  human: { n: 'Human', s: [8, 2, 2, 0.5], g: { str: 0.2, dex: 0.2, con: 0.15, int: 0.15, wis: 0.15, cha: 0.15 }, was: [],
    d: 'No claws, no long life, no magic in the blood: only the will to try again.',
    adv: {
      champion: { n: 'Champion', w: ['longsword', 'greatsword', 'spear'], s: [10, 0, 3, 0.6], gm: { str: 0.45, con: 0.35, cha: 0.15 }, gf: { str: 0.35, dex: 0.3, cha: 0.3 }, d: ['The worse it goes, the more of him there is.', 'The worse it goes, the brighter she burns.'],
        wake: { hero: { n: ['Hero', 'Heroine'], s: [13, 1, 4, 0.75], gm: { str: 0.6, con: 0.45, cha: 0.25 }, gf: { str: 0.5, dex: 0.4, cha: 0.45 } } } },
      gifted: { n: 'Gifted', w: ['rapier', 'wand'], s: [7, 4, 2, 0.45], gm: { int: 0.45, wis: 0.3, dex: 0.2 }, gf: { wis: 0.45, int: 0.3, cha: 0.2 }, d: ['Born with something, and he has learned to use it.', 'Born with something, and it has learned to listen to her.'],
        wake: { demigod: { n: ['Demigod', 'Demigoddess'], s: [10, 7, 3, 0.6], gm: { int: 0.65, wis: 0.4, dex: 0.25 }, gf: { wis: 0.65, int: 0.4, cha: 0.3 } } } },
      survivor: { n: 'Survivor', w: ['handaxe', 'club'], s: [12, 0, 3, 0.5], gm: { con: 0.6, str: 0.3 }, gf: { con: 0.5, dex: 0.3, wis: 0.15 }, d: ['It hurt him once. Only once.', 'She has seen that one before.'],
        wake: { immortal: { n: 'Immortal', s: [17, 0, 4, 0.6], gm: { con: 0.85, str: 0.4 }, gf: { con: 0.75, dex: 0.4, wis: 0.2 } } } },
    } },
  elf: { n: 'Elf', s: [6, 3, 2, 0.5], g: { dex: 0.45, int: 0.25, wis: 0.25 }, was: [],
    d: 'Long years, light feet and an eye that misses nothing.',
    adv: {
      wood: { n: 'Wood Elf', w: ['longbow', 'shortbow'], s: [7, 1, 3, 0.65], gm: { dex: 0.7, con: 0.2 }, gf: { dex: 0.7, wis: 0.25 }, d: ['The forest\'s archer.', 'The forest\'s arrow.'],
        wake: { forest_king: { n: ['Forest King', 'Forest Queen'], s: [9, 3, 4, 0.8], gm: { dex: 0.85, con: 0.3, cha: 0.15 }, gf: { dex: 0.85, wis: 0.25, cha: 0.2 } } } },
      high: { n: 'High Elf', w: ['staff', 'grimoire'], cast: ['arcane'], s: [5, 6, 0, 0.3], gm: { int: 0.75, wis: 0.2 }, gf: { int: 0.7, cha: 0.25 }, d: ['Old magic, kept in order.', 'Old magic, and she never needed the book.'],
        wake: { ancient_elf: { n: 'Ancient Elf', cast: ['arcane'], s: [7, 10, 0, 0.35], gm: { int: 1, wis: 0.3 }, gf: { int: 0.95, cha: 0.35 } } } },
      grove: { n: 'Grove Keeper', w: ['staff', 'scepter'], cast: ['nature'], s: [7, 5, 1, 0.35], gm: { wis: 0.6, con: 0.35 }, gf: { wis: 0.7, cha: 0.2 }, d: ['Roots hold. So does he.', 'Leaves turn to the sun. So does everyone near her.'],
        wake: { world_tree: { n: 'World Tree Guardian', cast: ['nature'], s: [11, 9, 1, 0.4], gm: { wis: 0.8, con: 0.55 }, gf: { wis: 1, cha: 0.25 } } } },
    } },
  dark_elf: { n: 'Dark Elf', s: [7, 2, 3, 0.55], g: { dex: 0.45, wis: 0.3, con: 0.15 }, was: [],
    d: 'Children of the deep forest, where the light does not go.',
    adv: {
      shadow: { n: 'Shadow Elf', w: ['dagger', 'shortbow'], s: [7, 1, 4, 0.65], gm: { dex: 0.65, str: 0.25 }, gf: { dex: 0.7, cha: 0.2 }, d: ['You heard nothing. That was him.', 'You saw something. That was not her.'],
        wake: { night_lord: { n: ['Night Lord', 'Night Lady'], s: [9, 2, 5, 0.8], gm: { dex: 0.85, str: 0.35 }, gf: { dex: 0.9, cha: 0.35 } } } },
      wildheart: { n: 'Wildheart', w: ['whip', 'spear'], cast: ['nature', 0.5], s: [9, 2, 3, 0.55], gm: { dex: 0.35, con: 0.35, wis: 0.2 }, gf: { dex: 0.45, wis: 0.3, cha: 0.2 }, d: ['Runs with them.', 'They run to her.'],
        wake: { primal: { n: ['Primal Lord', 'Primal Lady'], cast: ['nature', 0.5], s: [12, 3, 4, 0.7], gm: { dex: 0.5, con: 0.5, wis: 0.25 }, gf: { dex: 0.6, wis: 0.4, cha: 0.3 } } } },
      thorn: { n: 'Thorn Mage', w: ['staff', 'whip'], cast: ['nature'], s: [6, 6, 1, 0.35], gm: { wis: 0.65, con: 0.3 }, gf: { wis: 0.75, dex: 0.15 }, d: ['The roots do not let go.', 'The thorns were always there. She only asked them to move.'],
        wake: { wrath: { n: 'Wrath of the Forest', cast: ['nature'], s: [9, 9, 1, 0.4], gm: { wis: 0.95, con: 0.4 }, gf: { wis: 1.05, dex: 0.2 } } } },
    } },
  dwarf: { n: 'Dwarf', s: [10, 1, 3, 0.55], g: { con: 0.45, str: 0.35, wis: 0.1 }, was: [],
    d: 'Stone, iron and stubbornness, in that order.',
    adv: {
      stone: { n: 'Stone Guard', w: ['mace'], shield: true, s: [14, 0, 3, 0.5], gm: { con: 0.65, str: 0.3 }, gf: { con: 0.55, str: 0.2, wis: 0.2 }, d: ['The bridge is shut.', 'The bridge is hers.'],
        wake: { mountain_king: { n: ['Mountain King', 'Mountain Queen'], s: [18, 0, 4, 0.6], gm: { con: 0.85, str: 0.4 }, gf: { con: 0.75, str: 0.25, cha: 0.25 } } } },
      runesmith: { n: 'Runesmith', w: ['battleaxe', 'warhammer'], s: [9, 4, 2, 0.5], gm: { int: 0.4, str: 0.35, con: 0.2 }, gf: { int: 0.5, wis: 0.3, con: 0.15 }, d: ['Cuts the rune in, and the steel remembers.', 'Draws the rune, and the air remembers.'],
        wake: { runelord: { n: ['Runelord', 'Runelady'], s: [12, 6, 3, 0.65], gm: { int: 0.6, str: 0.45, con: 0.25 }, gf: { int: 0.7, wis: 0.4, con: 0.2 } } } },
      forge: { n: 'Forge Warrior', w: ['warhammer'], s: [12, 1, 3, 0.6], gm: { str: 0.55, con: 0.4 }, gf: { str: 0.45, con: 0.25, int: 0.25 }, d: ['The hammer is still hot.', 'The forge came with her.'],
        wake: { volcano: { n: 'Living Volcano', s: [16, 2, 4, 0.75], gm: { str: 0.75, con: 0.55 }, gf: { str: 0.65, con: 0.35, int: 0.35 } } } },
    } },
  goblin: { n: 'Goblin', s: [7, 1, 3, 0.55], g: { dex: 0.5, str: 0.2, con: 0.2 }, was: ['goblin_kin'],
    d: 'Small, quick and very hard to be rid of.',
    adv: {
      hobgoblin: { n: 'Hobgoblin', w: ['longsword', 'club'], shield: true, s: [11, 0, 3, 0.6], gm: { str: 0.45, con: 0.45 }, gf: { str: 0.4, con: 0.3, dex: 0.25 }, was: ['hobgoblin'], d: ['Bigger, and he knows it.', 'Bigger, and she drills like it.'],
        wake: { goblin_king: { n: ['Goblin King', 'Goblin Queen'], s: [14, 0, 4, 0.7], gm: { str: 0.55, con: 0.55, cha: 0.2 }, gf: { str: 0.45, con: 0.4, cha: 0.45 } } } },
      cutthroat: { n: 'Goblin Cutthroat', w: ['dagger', 'shortbow'], s: [7, 0, 4, 0.65], gm: { dex: 0.65, str: 0.25 }, gf: { dex: 0.75, int: 0.15 }, was: ['goblin_cutthroat'], d: ['Knife first.', 'Arrow first. Then the knife.'],
        wake: { redcap: { n: 'Redcap', s: [10, 0, 5, 0.8], gm: { dex: 0.8, str: 0.4 }, gf: { dex: 0.95, int: 0.25 } } } },
      hexer: { n: 'Goblin Hexer', w: ['staff', 'wand'], cast: ['arcane'], s: [6, 5, 1, 0.35], gm: { int: 0.5, con: 0.25, wis: 0.2 }, gf: { int: 0.55, cha: 0.35 }, was: ['goblin_hexer'], d: ['Bones, spit and bad words.', 'Bones, spit and very old words.'],
        wake: { witch_doctor: { n: 'Witch Doctor', cast: ['arcane'], s: [9, 8, 1, 0.4], gm: { int: 0.7, con: 0.35, wis: 0.3 }, gf: { int: 0.8, cha: 0.5 } } } },
    } },
  werewolf: { n: 'Werewolf', s: [9, 0, 4, 0.6], g: { str: 0.4, dex: 0.35, con: 0.2 }, was: ['werewolf'],
    d: 'The moon only makes it easier.',
    adv: {
      alpha: { n: 'Alpha', w: ['knuckles'], s: [11, 0, 4, 0.65], gm: { str: 0.5, con: 0.35, dex: 0.1 }, gf: { str: 0.35, dex: 0.35, cha: 0.25 }, was: ['alpha_werewolf'], d: ['The pack is behind him.', 'The pack is around you. She is in front.'],
        wake: { wolf_king: { n: ['Wolf King', 'Wolf Queen'], s: [14, 0, 5, 0.8], gm: { str: 0.7, con: 0.45, dex: 0.15 }, gf: { str: 0.5, dex: 0.45, cha: 0.35 } } } },
      moon_hunter: { n: 'Moon Hunter', w: ['knuckles', 'handaxe'], s: [8, 0, 4, 0.7], gm: { dex: 0.5, str: 0.4 }, gf: { dex: 0.65, wis: 0.25 }, was: ['moon_hunter'], d: ['He has your scent.', 'She had your scent yesterday.'],
        wake: { nightfang: { n: 'Nightfang', s: [11, 0, 5, 0.85], gm: { dex: 0.7, str: 0.55 }, gf: { dex: 0.9, wis: 0.3 } } } },
      wolf_priest: { n: ['Wolf Priest', 'Wolf Priestess'], w: ['staff', 'mace'], cast: ['nature'], s: [8, 5, 1, 0.4], gm: { wis: 0.55, con: 0.35 }, gf: { wis: 0.65, cha: 0.25 }, was: ['moon_priest'], d: ['Howls for the wounded.', 'Sings to the moon, and it answers.'],
        wake: { lunar_avatar: { n: 'Lunar Avatar', cast: ['nature'], s: [12, 8, 2, 0.5], gm: { wis: 0.75, con: 0.5 }, gf: { wis: 0.95, cha: 0.35 } } } },
    } },
  dragonoid: { n: 'Dragonkin', s: [10, 2, 3, 0.55], g: { str: 0.4, con: 0.3, wis: 0.2 }, was: ['dragonoid'],
    d: 'A little dragon goes a long way, and there is more than a little.',
    adv: {
      wyrmling: { n: 'Wyrmling', w: ['spear', 'halberd'], s: [12, 2, 3, 0.6], gm: { str: 0.5, con: 0.4 }, gf: { str: 0.4, wis: 0.3, con: 0.25 }, was: ['elder_dragonoid'], d: ['For a little while, he is the dragon.', 'For a little while, the dragon is her.'],
        wake: { true_dragon: { n: 'True Dragon', s: [17, 5, 4, 0.75], gm: { str: 0.7, con: 0.6 }, gf: { str: 0.55, wis: 0.45, con: 0.4 } } } },
      dragon_fist: { n: 'Dragon Fist', w: ['knuckles', 'wraps'], s: [11, 1, 4, 0.7], gm: { str: 0.45, dex: 0.35, con: 0.2 }, gf: { dex: 0.55, str: 0.25, wis: 0.15 }, was: ['dragon_fist'], d: ['The dragon is in the fist.', 'The dragon is in the step before it.'],
        wake: { dragon_emperor: { n: ['Dragon Emperor', 'Dragon Empress'], s: [14, 2, 5, 0.85], gm: { str: 0.6, dex: 0.45, con: 0.3 }, gf: { dex: 0.75, str: 0.35, cha: 0.25 } } } },
      dragon_sage: { n: 'Dragon Sage', w: ['staff', 'grimoire'], cast: ['arcane'], s: [7, 6, 1, 0.35], gm: { int: 0.55, wis: 0.3, con: 0.15 }, gf: { int: 0.5, wis: 0.4 }, was: ['dragon_sage'], d: ['Reads the old dragons\' books.', 'Remembers what the old dragons said.'],
        wake: { elder_wyrm: { n: 'Elder Wyrm', cast: ['arcane'], s: [11, 10, 1, 0.45], gm: { int: 0.8, wis: 0.4, con: 0.25 }, gf: { int: 0.75, wis: 0.6 } } } },
    } },
  slime: { n: 'Slime', s: [11, 1, 3, 0.5], g: { con: 0.55, dex: 0.25, int: 0.15 }, was: ['slime'],
    d: 'No bones to break.',
    adv: {
      predatory: { n: 'Predatory Slime', w: ['club'], shield: true, s: [15, 0, 3, 0.5], gm: { con: 0.7, str: 0.25 }, gf: { con: 0.65, wis: 0.25 }, was: ['predatory_slime'], d: ['Everything fits, if you wait.', 'Everything fits, and she does not wait.'],
        wake: { devourer: { n: 'Devourer', s: [20, 0, 4, 0.6], gm: { con: 0.95, str: 0.35 }, gf: { con: 0.9, wis: 0.35 } } } },
      doppelganger: { n: 'Doppelganger', w: ['dagger'], s: [8, 3, 3, 0.55], gm: { dex: 0.45, int: 0.35, con: 0.15 }, gf: { dex: 0.45, cha: 0.4, con: 0.1 }, was: ['slime_assassin'], d: ['You, but with a knife.', 'You, but better at it.'],
        wake: { faceless: { n: 'Faceless', s: [11, 5, 4, 0.7], gm: { dex: 0.6, int: 0.5, con: 0.2 }, gf: { dex: 0.6, cha: 0.6, con: 0.15 } } } },
      acid_ooze: { n: 'Acid Ooze', w: ['wand'], s: [10, 4, 2, 0.45], gm: { int: 0.5, con: 0.45 }, gf: { int: 0.6, con: 0.3 }, was: ['alchemic_ooze'], d: ['It eats the armour first.', 'It eats whatever she points at.'],
        wake: { living_flood: { n: 'Living Flood', s: [15, 7, 3, 0.55], gm: { int: 0.7, con: 0.6 }, gf: { int: 0.85, con: 0.4 } } } },
    } },
  vampire: { n: 'Vampire', s: [8, 3, 3, 0.55], g: { str: 0.35, dex: 0.3, cha: 0.3 }, was: ['vampire'],
    d: 'Old blood, older manners.',
    adv: {
      blood_knight: { n: 'Blood Knight', w: ['longsword', 'greatsword'], s: [11, 1, 3, 0.65], gm: { str: 0.55, con: 0.35 }, gf: { str: 0.45, dex: 0.35, cha: 0.15 }, was: ['blood_knight'], d: ['Bleeds you, and stands taller.', 'Bleeds you, and does not spill a drop.'],
        wake: { true_vampire: { n: 'True Vampire', s: [15, 3, 4, 0.8], gm: { str: 0.75, con: 0.45, cha: 0.15 }, gf: { str: 0.65, dex: 0.45, cha: 0.25 }, was: ['true_vampire'] } } },
      blood_mage: { n: 'Blood Mage', w: ['wand', 'grimoire'], cast: ['arcane'], s: [7, 5, 0, 0.35], gm: { int: 0.6, cha: 0.35 }, gf: { int: 0.55, cha: 0.4 }, was: ['blood_magus'], d: ['Writes the spell in red.', 'Writes the spell in yours.'],
        wake: { crimson: { n: ['Crimson Lord', 'Crimson Lady'], cast: ['arcane'], s: [10, 9, 1, 0.45], gm: { int: 0.85, cha: 0.5 }, gf: { int: 0.8, cha: 0.6 } } } },
      night_stalker: { n: 'Night Stalker', w: ['dagger', 'rapier'], s: [7, 1, 4, 0.7], gm: { dex: 0.65, str: 0.25 }, gf: { dex: 0.65, cha: 0.3 }, was: ['night_stalker'], d: ['He is on the ceiling.', 'She was never at the door.'],
        wake: { nosferatu: { n: 'Nosferatu', s: [10, 3, 5, 0.85], gm: { dex: 0.85, str: 0.4 }, gf: { dex: 0.85, cha: 0.45 } } } },
    } },
  skeleton: { n: 'Skeleton', s: [8, 2, 3, 0.55], g: { dex: 0.3, con: 0.3, str: 0.2, int: 0.15 }, was: ['skeleton'],
    d: 'Dead once already. It did not take.',
    adv: {
      skeleton_warrior: { n: 'Skeleton Warrior', w: ['longsword', 'greatsword'], shield: true, s: [12, 0, 3, 0.6], gm: { str: 0.5, con: 0.4 }, gf: { str: 0.45, dex: 0.3, con: 0.2 }, was: ['skeleton_warrior'], d: ['Still at his post.', 'Still at her drill.'],
        wake: { death_knight: { n: 'Death Knight', s: [17, 0, 4, 0.75], gm: { str: 0.7, con: 0.6 }, gf: { str: 0.65, con: 0.4, dex: 0.25 } } } },
      skeleton_archer: { n: 'Skeleton Archer', w: ['longbow', 'shortbow'], s: [7, 0, 4, 0.7], gm: { dex: 0.7, con: 0.2 }, gf: { dex: 0.75, wis: 0.2 }, was: ['bone_archer'], d: ['Does not blink. Cannot.', 'Does not breathe. Need not.'],
        wake: { soul_hunter: { n: 'Soul Hunter', s: [9, 2, 5, 0.85], gm: { dex: 0.95, con: 0.3 }, gf: { dex: 1, wis: 0.3 } } } },
      elder_lich: { n: 'Elder Lich', w: ['staff', 'grimoire'], cast: ['arcane'], s: [5, 7, 0, 0.3], gm: { int: 0.8, con: 0.15 }, gf: { int: 0.75, wis: 0.2 }, was: ['skeleton_mage', 'bone_priest', 'elder_lich'], d: ['He had time to study.', 'She had time to study, and no patience left.'],
        wake: { overlord: { n: 'Overlord', cast: ['arcane'], s: [8, 11, 0, 0.35], gm: { int: 1.1, con: 0.25 }, gf: { int: 1.1, cha: 0.25 }, was: ['overlord'] } } },
    } },
  zombie: { n: 'Zombie', s: [12, 0, 3, 0.55], g: { con: 0.55, str: 0.4 }, was: ['zombie'],
    d: 'Slow, hungry and not at all finished.',
    adv: {
      ghoul: { n: 'Ghoul', w: ['knuckles'], s: [10, 0, 4, 0.65], gm: { dex: 0.4, str: 0.35, con: 0.2 }, gf: { dex: 0.65, con: 0.3 }, was: ['ghoul', 'ghast'], d: ['Smell him first. Then it is too late.', 'She is faster than anything dead should be.'],
        wake: { brain_eater: { n: 'Brain Eater', s: [13, 2, 5, 0.8], gm: { dex: 0.5, str: 0.45, int: 0.3 }, gf: { dex: 0.75, int: 0.45 } } } },
      grave_brute: { n: 'Grave Brute', w: ['club', 'greataxe'], s: [16, 0, 3, 0.55], gm: { con: 0.55, str: 0.45 }, gf: { con: 0.45, str: 0.55 }, was: ['grave_brute'], d: ['More of him than one grave held.', 'She brought the gravestone.'],
        wake: { abomination: { n: 'Abomination', s: [22, 0, 4, 0.7], gm: { con: 0.85, str: 0.55 }, gf: { con: 0.7, str: 0.7 } } } },
      plague_priest: { n: ['Plague Priest', 'Plague Priestess'], w: ['staff', 'scythe'], cast: ['arcane'], s: [9, 5, 1, 0.35], gm: { int: 0.5, con: 0.45 }, gf: { int: 0.6, wis: 0.3 }, was: ['plague_priest'], d: ['The cough spreads.', 'The bells ring, and everyone coughs.'],
        wake: { pestilence: { n: 'Pestilence', cast: ['arcane'], s: [13, 9, 1, 0.45], gm: { int: 0.75, con: 0.55 }, gf: { int: 0.9, wis: 0.4 } } } },
    } },
  ghost: { n: 'Ghost', s: [6, 4, 2, 0.45], g: { dex: 0.35, wis: 0.3, cha: 0.3 }, was: ['ghost'],
    d: 'Something was left undone.',
    adv: {
      wraith: { n: 'Wraith', w: ['scythe'], s: [8, 2, 3, 0.6], gm: { str: 0.35, int: 0.35, dex: 0.2 }, gf: { int: 0.4, dex: 0.35, str: 0.2 }, was: ['wraith'], d: ['The cold comes before him.', 'The quiet comes before her.'],
        wake: { grim_reaper: { n: 'Grim Reaper', s: [11, 4, 4, 0.8], gm: { str: 0.55, int: 0.5, dex: 0.25 }, gf: { int: 0.6, dex: 0.5, str: 0.25 } } } },
      poltergeist: { n: 'Poltergeist', w: ['kunai', 'shuriken'], s: [6, 3, 4, 0.6], gm: { dex: 0.65, cha: 0.25 }, gf: { dex: 0.6, wis: 0.35 }, was: ['poltergeist'], d: ['Throws the whole kitchen.', 'Moves one chair, and waits.'],
        wake: { nightmare: { n: 'Nightmare', s: [9, 5, 5, 0.75], gm: { dex: 0.85, cha: 0.45 }, gf: { dex: 0.8, wis: 0.5 } } } },
      phantom_mage: { n: 'Phantom Mage', w: ['wand', 'grimoire'], cast: ['arcane'], s: [4, 7, 0, 0.3], gm: { int: 0.75, wis: 0.2 }, gf: { int: 0.7, cha: 0.25 }, was: ['phantom_caster'], d: ['Finished the thesis anyway.', 'Forgot the words. The spell did not.'],
        wake: { specter: { n: 'Specter', cast: ['arcane'], s: [6, 11, 0, 0.35], gm: { int: 1.05, wis: 0.3 }, gf: { int: 1, cha: 0.35 } } } },
    } },
  angel: { n: 'Angel', s: [7, 4, 2, 0.45], g: { wis: 0.5, cha: 0.3, con: 0.15 }, was: ['angel'],
    d: 'Light, wings and a very clear idea of right and wrong.',
    adv: {
      angel_knight: { n: ['Angel Knight', 'Valkyrie'], w: ['longsword', 'spear'], shield: true, cast: ['divine', 0.5], s: [11, 2, 3, 0.6], gm: { str: 0.4, con: 0.35, wis: 0.2 }, gf: { str: 0.4, dex: 0.3, cha: 0.25 }, was: ['dominion'], d: ['Heaven\'s shield.', 'Heaven\'s spear, coming down.'],
        wake: { heavens_blade: { n: 'Heaven\'s Blade', cast: ['divine', 0.5], s: [14, 4, 4, 0.75], gm: { str: 0.55, con: 0.45, wis: 0.3 }, gf: { str: 0.6, dex: 0.4, cha: 0.35 } } } },
      archangel: { n: 'Archangel', w: ['scepter', 'longbow'], cast: ['divine'], s: [6, 6, 1, 0.4], gm: { wis: 0.65, cha: 0.3 }, gf: { wis: 0.7, dex: 0.2 }, was: ['archangel'], d: ['Judges from above.', 'Shines from above.'],
        wake: { seraph: { n: 'Seraph', cast: ['divine'], s: [9, 10, 1, 0.5], gm: { wis: 0.95, cha: 0.4 }, gf: { wis: 1, dex: 0.3 } } } },
      guardian_angel: { n: 'Guardian Angel', w: ['scepter', 'staff'], cast: ['divine'], s: [8, 6, 0, 0.3], gm: { wis: 0.55, con: 0.4 }, gf: { wis: 0.65, cha: 0.3 }, was: ['virtue', 'principality'], d: ['Between you and it, always.', 'A hand on the shoulder, and the pain stops.'],
        wake: { heavens_grace: { n: 'Heaven\'s Grace', cast: ['divine'], s: [12, 10, 0, 0.35], gm: { wis: 0.8, con: 0.55 }, gf: { wis: 0.95, cha: 0.4 } } } },
    } },
  fallen_angel: { n: 'Fallen Angel', s: [7, 4, 2, 0.5], g: { cha: 0.4, wis: 0.25, str: 0.3 }, was: ['fallen_angel'],
    d: 'Heaven was very clear. So was the answer.',
    adv: {
      fallen_archangel: { n: 'Fallen Archangel', w: ['greatsword', 'scepter'], cast: ['divine'], s: [8, 5, 2, 0.45], gm: { cha: 0.55, wis: 0.25, con: 0.15 }, gf: { cha: 0.6, wis: 0.35 }, was: ['fallen_archangel'], d: ['The host still answers to him.', 'The host fell because she did.'],
        wake: { lord_fall: { n: ['Lord of the Fall', 'Lady of the Fall'], cast: ['divine'], s: [12, 8, 3, 0.6], gm: { cha: 0.75, wis: 0.35, con: 0.25 }, gf: { cha: 0.85, wis: 0.5 }, was: ['lord_of_the_fall'] } } },
      knight_ruin: { n: 'Knight of Ruin', w: ['greatsword', 'scythe'], s: [12, 1, 3, 0.65], gm: { str: 0.55, con: 0.4 }, gf: { str: 0.55, cha: 0.35 }, was: ['knight_of_ruin'], d: ['Spends himself like coin.', 'Spends herself, and makes you pay.'],
        wake: { harbinger: { n: 'Harbinger', s: [16, 2, 4, 0.8], gm: { str: 0.75, con: 0.55 }, gf: { str: 0.75, cha: 0.45, con: 0.1 } } } },
      apostate: { n: 'Apostate', w: ['mace', 'scepter'], cast: ['divine'], s: [8, 6, 0, 0.35], gm: { wis: 0.5, cha: 0.35, con: 0.1 }, gf: { wis: 0.5, cha: 0.45 }, was: ['apostate'], d: ['Takes from them to give to you.', 'Takes from them, and it looks like mercy.'],
        wake: { morningstar: { n: 'Morningstar', cast: ['divine'], s: [11, 10, 0, 0.45], gm: { wis: 0.7, cha: 0.5, con: 0.2 }, gf: { wis: 0.7, cha: 0.65 } } } },
    } },
  automaton: { n: 'Automaton', s: [10, 2, 3, 0.55], g: { con: 0.4, str: 0.2, dex: 0.15, int: 0.2 }, was: ['automaton'],
    d: 'Made on purpose. What the purpose was is another question.',
    adv: {
      war_automaton: { n: 'War Automaton', w: ['greataxe', 'warhammer'], s: [14, 0, 3, 0.6], gm: { con: 0.5, str: 0.45 }, gf: { con: 0.35, str: 0.35, dex: 0.25 }, was: ['war_automaton'], d: ['Plate over plate.', 'Plate over speed.'],
        wake: { juggernaut: { n: 'Juggernaut', s: [19, 0, 4, 0.75], gm: { con: 0.7, str: 0.6 }, gf: { con: 0.5, str: 0.55, dex: 0.3 } } } },
      gunner_frame: { n: 'Gunner Frame', w: GUN_KINDS, s: [8, 0, 4, 0.7], gm: { dex: 0.6, con: 0.3 }, gf: { dex: 0.7, int: 0.2 }, was: ['gunner_frame'], d: ['One very large barrel.', 'More barrels than arms.'],
        wake: { walking_arsenal: { n: 'Walking Arsenal', s: [11, 0, 5, 0.85], gm: { dex: 0.85, con: 0.45 }, gf: { dex: 0.95, int: 0.35 } } } },
      mage_frame: { n: 'Mage Frame', w: ['staff', 'wand'], cast: ['arcane'], s: [7, 6, 0, 0.35], gm: { int: 0.65, con: 0.3 }, gf: { int: 0.7, dex: 0.2 }, was: ['spellforge_frame'], d: ['The spell is a machine too.', 'The machine is a spell too.'],
        wake: { arcane_core: { n: 'Arcane Core', cast: ['arcane'], s: [10, 10, 0, 0.45], gm: { int: 0.9, con: 0.4 }, gf: { int: 0.95, dex: 0.35 } } } },
    } },
};

// Two races with one road each instead of three, which grows all the same: the lizardmen (Zenberu Gugu's) and the
// magical beasts (Hamsuke's), under the names they always had (the owner's rule). One road each, and no mentor: it is
// in the blood. They are kept apart from the fifteen (TREE.kin, not TREE.race).
const CLOSED = {
  lizardman: { n: 'Lizardman Warrior', s: [9, 1, 3, 0.55], g: { con: 0.45, str: 0.4, wis: 0.1 }, was: ['lizard_warrior'],
    d: 'The strength of the tribes.',
    adv: {
      lizard_champion: { n: 'Lizardman Champion', s: [12, 0, 4, 0.6], gm: { str: 0.5, con: 0.4 }, was: ['lizard_champion', 'marsh_stalker'], d: 'A tribe\'s chosen warrior, the one who answers challenges for everyone else.',
        wake: { lizard_elder: { n: 'Lizardman Elder', s: [15, 2, 4, 0.75], gm: { str: 0.65, con: 0.5, wis: 0.2 }, was: ['lizard_elder'] , d: 'Old, scarred and still standing. The marsh listens.' } } },
    } },
  magical_beast: { n: 'Magical Beast', s: [11, 2, 3, 0.55], g: { con: 0.45, str: 0.35, wis: 0.15 }, was: ['magical_beast'],
    d: 'More of the mana that made it: a bigger body, a harder hide, and a tail to sweep the ground with.',
    adv: {
      warbeast: { n: 'Warbeast', s: [13, 0, 4, 0.65], gm: { str: 0.55, con: 0.4 }, was: ['warbeast'], d: 'A magical beast trained to war: claws, fangs and tail turned on whatever stands in front of it.',
        wake: { elder_beast: { n: 'Elder Beast', s: [17, 4, 4, 0.75], gm: { str: 0.6, con: 0.5, wis: 0.35 }, was: ['elder_beast'], d: 'A beast of centuries: the lesser creatures of its wood give way when it roars.' } } },
    } },
  // Hellsing the Revenant's own blood (data/guests.js): three ways to go, for the two halves of him and for the work
  dhampir: { n: 'Dhampir', s: [9, 3, 3, 0.55], g: { dex: 0.35, str: 0.3, con: 0.15, cha: 0.1 }, was: [],
    d: 'Half of it wants the throat, and half of it holds the first half back. Both are very quick.',
    adv: {
      daywalker: { n: 'Daywalker', s: [10, 4, 3, 0.55], g: { con: 0.4, wis: 0.35, str: 0.15 }, was: [], d: 'He goes out at noon, on purpose, and stands in it. It hurts less every year.',
        wake: { child_dawn: { n: 'Child of the Dawn', s: [14, 6, 3, 0.7], g: { con: 0.6, wis: 0.6, str: 0.2 }, was: [], d: 'It came up over the hill, and for once it did not mind him. He is stupidly proud of his shadow.' } } },
      half_blood: { n: 'Half-Blood Noble', s: [9, 5, 2, 0.55], g: { cha: 0.4, int: 0.3, str: 0.2 }, was: [], d: 'The ring, the voice, the way that he stands in a doorway: all of it was his father\'s, and all of it still works.',
        wake: { scarlet_heir: { n: 'Scarlet Heir', s: [12, 8, 2, 0.7], g: { cha: 0.6, int: 0.5, str: 0.3 }, was: [], d: 'There is a crown, and it is his. It is in a hatbox, at the bottom of a lake.' } } },
      night_huntsman: { n: 'Night Huntsman', s: [10, 1, 5, 0.65], g: { dex: 0.5, str: 0.3, con: 0.1 }, was: [], d: 'Nose to the wind and low to the ground. You had thought that it was a dog.',
        wake: { immortal_huntsman: { n: 'Reaper of Endless Dusk', s: [14, 2, 6, 0.8], g: { dex: 0.75, str: 0.5, con: 0.2 }, was: [], d: 'He has outlived the deer, and the forest, and the man who owned them both. The sun has been going down on you for some time now.' } } },
    } },
};

const grants = (step) => Object.fromEntries(SLOTS_AT[step].map((l, i) => [l, [`s${i + 1}`]]));
const both = (n) => (Array.isArray(n) ? n : [n, n]);

// The class records, as data/classes.js keeps them, with what the tree needs besides:
//   tree: { side: 'job' | 'race', step: 'base' | 'adv' | 'wake', root, up }   names: [his, hers]   growths: { m, f }
export const TREE_CLASSES = {};
export const TREE = { job: {}, race: {}, kin: {}, own: {}, pet: {} }; // root id -> { id, adv: [[advancement, awakening], ...] } (kin: CLOSED's; own, pet: the guests', data/guests.js, with who: whose)
export const WAS = {}; // an old class id -> the new ones that took it over, the first as its own place in the tree

function add(id, row, side, step, root, up, arm) {
  const [hp, mp, sp, bab] = row.s, names = both(row.n), d = both(row.d || '');
  const c = {
    name: names[0], names, tier: { base: 'base', adv: 'advanced', wake: 'rare' }[step], max: MAX_AT[step], hp, mp, sp, bab,
    growth: row.g || row.gm, growths: { m: row.gm || row.g, f: row.gf || row.g }, weapons: row.w || null, grants: grants(step), desc: d[0], descs: d,
    tree: { id, side, step, root, up }, choose: true,
  };
  if (side === 'race') c.racial = true;
  if (row.arm || arm) c.armor = row.arm || arm;
  if (row.shield) c.shield = true;
  if (row.cast) { c.caster = row.cast[0]; if (row.cast[1]) c.casterMult = row.cast[1]; }
  if (row.minTier) c.minTier = row.minTier;
  (row.more || []).forEach((l, i) => c.grants[l].push(`s${SLOTS_AT[step].length + i + 1}`)); // a second choice at a level that has one already (Mahoraga's own: data/general.js)
  c.tree.slots = SLOTS_AT[step].length + (row.more || []).length;
  for (const [l, ids] of [...Object.entries(row.gives || {}), ...Object.entries(LINE_GIFTS[id] || {})]) (c.grants[l] ||= []).push(...ids); // taught outright, beside the three to choose from
  TREE_CLASSES[id] = c;
  for (const w of row.was || []) (WAS[w] ||= []).push(id);
}
for (const [side, rows, p, at = side] of [['job', J, 'j'], ['race', R, 'r'], ['race', CLOSED, 'r', 'kin']]) for (const [k, b] of Object.entries(rows)) {
  const root = `${p}b_${k}`;
  add(root, b, side, 'base', root, null);
  TREE[at][root] = { id: root, race: side === 'race' ? k : null, adv: [] };
  if (at === 'kin') TREE_CLASSES[root].tree.free = true;
  for (const [ak, a] of Object.entries(b.adv)) {
    const aid = `${p}a_${ak}`, [wk, w] = Object.entries(a.wake)[0], wid = `${p}w_${wk}`;
    add(aid, { ...a, s: a.s }, side, 'adv', root, root, side === 'job' ? b.arm : null);
    add(wid, { d: a.d, ...w }, side, 'wake', root, aid, side === 'job' ? a.arm || b.arm : null);
    TREE[at][root].adv.push([aid, wid]);
    if (at === 'kin') TREE_CLASSES[aid].tree.free = TREE_CLASSES[wid].tree.free = true;
  }
}
// The guests' own classes, and the lines of those who fight beside them: gb_ ga_ gw_ (side 'own'), cb_ ca_ cw_ ('pet').
for (const [who, G] of Object.entries(GUEST_ROWS)) for (const [side, p] of [['own', 'g'], ['pet', 'c']]) for (const [k, b] of Object.entries(G[side] || {})) {
  const root = `${p}b_${k}`, mine = (id) => { const c = TREE_CLASSES[id]; c.only = who; c.tree.free = true; if (G.trick) c.trick = true; if (G.tempest) c.tempest = true; };
  add(root, b, side, 'base', root, null); mine(root);
  TREE[side][root] = { id: root, who, adv: [] };
  for (const [ak, a] of Object.entries(b.adv)) {
    const aid = `${p}a_${ak}`, [wk, w] = Object.entries(a.wake)[0], wid = `${p}w_${wk}`;
    add(aid, a, side, 'adv', root, root, b.arm); mine(aid);
    add(wid, { d: a.d, ...w }, side, 'wake', root, aid, a.arm || b.arm); mine(wid);
    TREE[side][root].adv.push([aid, wid]);
  }
}
// List mastery classes separately so a technique never implies a fictitious
// advancement/awakening pair. The first prerequisite anchors the display.
for (const [who,G] of Object.entries(GUEST_ROWS)) {
  for (const [id,row] of Object.entries(G.mastery || {})) {
    const root = row.requires[0];
    add(id,row,'own',id.startsWith('ga_')?'adv':'wake',root,root);
    TREE_CLASSES[id].only=who;
    Object.assign(TREE_CLASSES[id].tree,{free:true,mastery:row.requires});
    (TREE.own[root].masteries ||= []).push(id);
  }
}
// The base an old class was goes first in WAS: a Fighter is a Swordsman, a Monk a Martial Artist before a Monk.
for (const l of Object.values(WAS)) l.sort((a, b) => 'bawj'.indexOf(a[1]) - 'bawj'.indexOf(b[1]));

export const isTree = (id) => !!TREE_CLASSES[id];
export const baseOf = (id) => TREE_CLASSES[id]?.tree.root || null;
// One people's line, of the fifteen's or not.
export const raceTree = (root) => TREE.race[root] || TREE.kin[root] || null;
export const raceBase = (race) => (TREE_CLASSES[`rb_${race}`] ? `rb_${race}` : null);
// A class's name for him or for her.
export const treeName = (id, sex) => TREE_CLASSES[id]?.names[sex === 'f' ? 1 : 0] || null;
