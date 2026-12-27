// Named weapons of the class overhaul's eight new kinds (data/items.js NEW_WEAPONS), between the smith's plain ones and
// the Legends (data/newlegends.js): three of each kind, for levels in the first ten, the twenties and the forties. With
// where they and the plain ones are sold and found, and how to make them at an anvil. Taken in by data/gear.js,
// data/treasure.js, data/items.js, sim/society.js and rpg/travel.js while the switch is on. All of it this game's own.
import { NEW_RATIO } from './newlegends.js';
import { NAMED_GUNS, GUN_RATIO, GUN_STOCK, GUN_CITY_STOCK, GUN_RANK_STOCK, GUN_FINDS, GUN_RECIPES, NEW_GUNS } from './guns.js';

const F = 0.86; // a named weapon against a Legend of its level
// [kind, id, name, level, metal, { fields, w: weapon overrides }, desc]
export const NEW_NAMED = [
  ['scepter', 'pilgrims_scepter', 'Pilgrim\'s Scepter', 7, 'steel', { mods: { healPct: 0.05 } }, 'A short steel rod with a worn brass sun on it. It has been carried to every shrine on the west road and back, twice.'],
  ['scepter', 'sunwheel', 'Sunwheel', 24, 'gold', { extra: ['holy', 7], attr: { wis: 1 } }, 'A gilded rod with a wheel of gold round the stone at its head. The wheel turns to face the sun, even indoors, even at night.'],
  ['scepter', 'last_rites', 'Last Rites', 42, 'mithril', { extra: ['holy', 10], attr: { wis: 2 }, mods: { bane: { undead: 0.2 } } }, 'A scepter with the words for the dead cut round its head. The dead can read them, and do not care for them.'],
  ['rapier', 'dancing_masters_foil', 'Dancing Master\'s Foil', 8, 'steel', { eva: 3 }, 'Light, whippy and a little too long. The man who had it taught the sons of three barons to dance, and one of them to fence.'],
  ['rapier', 'wasp', 'Wasp', 23, 'mithril', { w: { crit: 14 }, onHits: [['poison', 0.3, 3, 7]] }, 'A thin mithril needle behind a yellow guard. It is only small, and that has never been the point of a wasp.'],
  ['rapier', 'seconds_regret', 'The Second\'s Regret', 41, 'adamantite', { w: { crit: 17, critMult: 2 }, attr: { dex: 2 } }, 'One of a pair made for a duel at dawn. The other is at the bottom of a river, along with the man who brought it.'],
  ['scythe', 'haycutter', 'Haycutter', 7, 'iron', { w: { acc: 0 } }, 'A farm scythe with its blade turned round to stand along the shaft. It has been used on hay, on wolves, and on a tax collector.'],
  ['scythe', 'crowfield_scythe', 'Crowfield Scythe', 25, 'dark', { onHits: [['bleed', 0.3, 3, 8]] }, 'It was found standing in a field with nobody near it and crows all along the shaft. They still follow it about.'],
  ['scythe', 'gravetender', 'Gravetender', 42, 'dark', { extra: ['negative', 9], onHits: [['fester', 0.25, 2]], mods: { killHeal: 0.06 } }, 'A sexton\'s scythe, black from end to end. It keeps the grass down between the stones, and whatever else comes up.'],
  ['javelin', 'boar_javelin', 'Boar Javelin', 6, 'steel', { w: { acc: 4 } }, 'A hunting javelin with a head as broad as your hand. Boars do not stop for the narrow kind.'],
  ['javelin', 'kestrel', 'Kestrel', 22, 'mithril', { w: { range: 6, acc: 4, crit: 8 } }, 'A slim mithril dart, feathered in blue-green. It hangs in the air a moment before it goes in.'],
  ['javelin', 'whalers_barb', 'Whaler\'s Barb', 40, 'adamantite', { onHits: [['bleed', 0.3, 3, 10], ['slow', 0.3, 2]] }, 'A barbed iron from the northern sea, still dark with salt. Going in is easy. It is coming out that nobody likes.'],
  ['warhammer', 'quarrymans_maul', 'Quarryman\'s Maul', 8, 'iron', { w: { acc: -3 } }, 'Two hand-widths of iron on an ash haft, chipped white at both faces. It was made for stone, and stone does not move about.'],
  ['warhammer', 'door_knocker', 'Door-Knocker', 24, 'orichalcum', { onHits: [['stun', 0.12, 1]] }, 'A red-gold hammer with a brass stud in it, like the ones on a good front door. It only ever knocks the once.'],
  ['warhammer', 'slow_winter', 'Slow Winter', 42, 'cold', { extra: ['cold', 10], onHits: [['slow', 0.35, 2], ['def_down', 0.2, 2, 0.15]] }, 'A block of blue ice on a plain wooden haft. It has not melted in a hundred years, and it is in no hurry with you, either.'],
  ['orb', 'glassblowers_eye', 'Glassblower\'s Eye', 8, 'steel', { mp: 8 }, 'A ball of blue glass with a pale twist in it. The twist is always on the side you are looking from.'],
  ['orb', 'foxfire_orb', 'Foxfire Orb', 23, 'flame', { extra: ['fire', 6], mp: 14 }, 'An amber globe with a little cold flame walking round and round inside it, looking for the way out.'],
  ['orb', 'bottled_squall', 'Bottled Squall', 41, 'cold', { extra: ['lightning', 10], attr: { int: 1, wis: 1 }, mp: 24 }, 'A sphere of thick glass with an entire storm in it, about a hand across. On a quiet night you can hear the thunder.'],
  ['grimoire', 'students_crib', 'A Student\'s Crib', 7, 'iron', { mp: 10 }, 'Every answer to every examination of a certain year, in tiny writing. A few of the spells are even right.'],
  ['grimoire', 'leechbook', 'The Leech-Book', 24, 'blood', { mods: { drain: 0.05 }, attr: { int: 1 } }, 'A physician\'s handbook, bound in something soft. It was written by the leeches.'],
  ['grimoire', 'winter_psalter', 'The Winter Psalter', 42, 'cold', { extra: ['cold', 10], onHits: [['slow', 0.3, 2]], attr: { int: 2 }, mp: 26 }, 'A white book of songs for the dark half of the year. The pages are cold, and turn themselves when the wind is in the north.'],
  ['fans', 'festival_fans', 'Festival Fans', 7, 'flame', { w: { crit: 11 }, eva: 2 }, 'Red paper on ribs of sharpened steel, sold at the summer fair as a joke by somebody who had made them properly.'],
  ['fans', 'iron_petals', 'Iron Petals', 23, 'rose', { onHits: [['bleed', 0.3, 3, 7]], eva: 3 }, 'Each rib is a long steel petal, edged on both sides. Closed they are a pair of rods. Open, nobody gets close enough to admire them.'],
  ['fans', 'silk_guillotine', 'Silk Guillotine', 41, 'dark', { w: { crit: 15, critMult: 2 }, attr: { dex: 1, cha: 1 }, eva: 4 }, 'Black silk with a violet edge. They were made for a dancer at a court that no longer has a king.'],
  ...NAMED_GUNS, // the newer guns' (data/guns.js)
];

// Taken in by data/gear.js: wpn is its own shape for a weapon.
export function defineNewGear(wpn, add) {
  for (const [id, o] of Object.entries(STONES)) add(id, { type: 'acc', slot: 'acc', weight: 0.2, ...o });
  for (const [kind, id, name, L, metal, { w, ...o }, desc] of NEW_NAMED) {
    const q = (NEW_RATIO[kind] ?? GUN_RATIO[kind]) * F, r = Math.round;
    const caster = kind === 'orb' || kind === 'grimoire' ? { matk: r((6 + 0.45 * L) * F) } : kind === 'scepter' ? { matk: r((3 + 0.25 * L) * F), heal: r((5 + 0.35 * L) * F) } : kind === 'scythe' ? { matk: r((3 + 0.2 * L) * F) } : {};
    wpn(id, kind, { name, dmg: [Math.max(1, r((4 + 0.3 * L) * q)), Math.max(3, r((9 + 0.5 * L) * q))], ...caster, ...o, w, lvl: L, rarity: L < 12 ? 'fine' : 'rare', value: L < 12 ? 130 * L : L < 30 ? 1050 * L : 2300 * L, vis: { weapon: VIS[kind] || kind, metal }, desc });
  }
}
const VIS = { warhammer: 'hammer' };

// The Great Work (docs/CLASS_PLAN.md: "Philosopher works toward the Philosopher's Stone; the Grand Alchemist makes it and
// can raise a friend once a battle"): a black stone, whitened, and reddened, each worn as a trinket on the way there. The
// raising (data/abilities.js elixir_of_life) is a Grand Alchemist's alone: grantsFor, rpg/character.js itemGrants.
export const STONES = {
  black_stone: { name: 'The Black Stone', matk: 4, mods: { gild: 0.005 }, value: 1500, lvl: 20, rarity: 'rare',
    desc: 'The first stage of the Great Work: a lump like burnt porridge that took a day, a gemstone and twenty gold. It smells dreadful. This is a very good sign.' },
  white_stone: { name: 'The White Stone', matk: 8, mp: 15, mods: { gild: 0.01, mpRegen: 0.02 }, value: 8000, lvl: 30, rarity: 'rare',
    desc: 'The second stage of the Great Work. It is white all the way through and always a little damp, like something that has just finished crying and feels better.' },
  philosophers_stone: { name: 'The Philosopher\'s Stone', matk: 14, hpPct: 0.1, mods: { gild: 0.015, regen: 0.04 }, grants: ['elixir_of_life'], grantsFor: 'jw_grand_alchemist', value: 45000, lvl: 40, rarity: 'legend',
    desc: 'The end of the Great Work: red, heavy, warm as an egg. Shave a little into iron and it is gold by supper. Shave a little into wine, and somebody who was gone sits up and asks what day it is.' },
};
// cls: the maker's class (you, or somebody with you). coin: copper that goes into the pot. keep: needed, not used up.
// pays: copper that comes out. daily: once a day. (game/game.js craft, craftProblem)
const work = (o) => ({ n: 1, station: 'alchemy', skill: 'alchemy', ...o });
export const STONE_RECIPES = [
  work({ id: 'black_stone', out: 'black_stone', in: { gemstone: 1, bone_dust: 4, alchemist_fire: 2 }, coin: 2000, lvl: 45, mins: 480, cls: 'ja_philosopher' }),
  work({ id: 'white_stone', out: 'white_stone', in: { black_stone: 1, storm_glass: 1, holy_water: 4, mana_potion: 2 }, coin: 10000, lvl: 65, mins: 600, cls: 'ja_philosopher' }),
  work({ id: 'philosophers_stone', out: 'philosophers_stone', in: { white_stone: 1, ember_core: 3, snakestone: 1 }, coin: 50000, lvl: 78, mins: 720, cls: 'jw_grand_alchemist' }),
  work({ id: 'philosophers_gold', out: null, name: 'Gold, out of iron', in: { iron_ingot: 10 }, keep: 'philosophers_stone', pays: 2000, daily: true, lvl: 78, mins: 60, cls: 'jw_grand_alchemist' }),
];

// Plain ones on the shelf, and the named ones by guild rank (data/treasure.js SHOP_RANKS)
export const NEW_STOCK = {
  village: ['javelin_crude'],
  smith: ['rapier_iron', 'rapier_steel', 'scythe_iron', 'scythe_steel', 'javelin_iron', 'javelin_steel', 'warhammer_iron', 'warhammer_steel', 'fans_iron'],
  magic: ['orb_iron', 'orb_steel', 'grimoire_iron', 'grimoire_steel'],
  temple: ['scepter_iron', 'scepter_steel'],
  cloth: ['fans_iron', 'fans_steel'],
};
export const NEW_CITY_STOCK = { // rpg/travel.js CITY_SHOPS
  arwintar: { armoury: ['rapier_steel', 'rapier_mithril', 'javelin_mithril'], academy: ['orb_mithril', 'grimoire_mithril'] },
  capital: { smith: ['rapier_steel', 'warhammer_steel', 'scythe_steel', 'fans_steel'], books: ['grimoire_steel', 'orb_steel'] },
  dwarves: { smith: ['warhammer_mithril', 'scythe_mithril'] },
  theocracy: { relics: ['scepter_mithril'], market: ['fans_mithril'] },
};
export const NEW_RANK_STOCK = [
  ['smith', 'copper', ['boar_javelin', 'haycutter']], ['smith', 'iron', ['quarrymans_maul', 'dancing_masters_foil']], ['smith', 'gold', ['kestrel', 'door_knocker']],
  ['smith', 'platinum', ['wasp', 'crowfield_scythe']], ['smith', 'mithril', ['whalers_barb', 'slow_winter']],
  ['magic', 'copper', ['students_crib']], ['magic', 'iron', ['glassblowers_eye']], ['magic', 'gold', ['foxfire_orb', 'leechbook']], ['magic', 'mithril', ['winter_psalter']],
  ['temple', 'copper', ['pilgrims_scepter']], ['temple', 'gold', ['sunwheel']], ['temple', 'mithril', ['last_rites']],
  ['cloth', 'copper', ['festival_fans']], ['cloth', 'gold', ['iron_petals']],
  ['fence', 'mithril', ['seconds_regret', 'silk_guillotine']],
];
// Somebody's monsters have picked them up: [item, chance] added to what they drop (data/treasure.js BOSS_GEAR)
export const NEW_FINDS = { bandit: ['haycutter', 0.03], ogre: ['quarrymans_maul', 0.05], troll: ['door_knocker', 0.06], wraith: ['crowfield_scythe', 0.05], elder_lich: ['leechbook', 0.12], death_knight: ['gravetender', 0.1], soul_eater: ['gravetender', 0.15], quagoa_lord: ['whalers_barb', 0.1], eight_edge: ['silk_guillotine', 0.1], vampire_bride: ['seconds_regret', 0.08] };

const made = (out, need, lvl, mins) => ({ id: out, out, n: 1, in: need, station: 'anvil', skill: 'smithing', lvl, mins });
export const NEW_RECIPES = [
  made('javelin_iron', { iron_ingot: 1, wood: 1 }, 2, 60), made('scythe_iron', { iron_ingot: 2, wood: 2 }, 4, 120), made('rapier_iron', { iron_ingot: 2, leather: 1 }, 6, 120), made('warhammer_iron', { iron_ingot: 4, wood: 1 }, 6, 150),
  made('scepter_iron', { iron_ingot: 2, gemstone: 1 }, 8, 120), made('fans_iron', { iron_ingot: 2, leather: 2 }, 8, 150),
  made('javelin_steel', { steel_ingot: 1, wood: 1 }, 14, 90), made('scythe_steel', { steel_ingot: 2, wood: 2 }, 18, 150), made('rapier_steel', { steel_ingot: 2, leather: 1 }, 20, 180), made('warhammer_steel', { steel_ingot: 4, wood: 1 }, 22, 210), made('fans_steel', { steel_ingot: 2, leather: 2 }, 24, 210),
  made('rapier_mithril', { mithril_ingot: 2, leather: 1 }, 42, 270), made('warhammer_mithril', { mithril_ingot: 4, wood: 1 }, 45, 300),
  // the named ones with a fire, a frost or a storm in them, put there by whoever makes them
  made('foxfire_orb', { orb_mithril: 1, ember_core: 2 }, 36, 240), made('sunwheel', { scepter_mithril: 1, holy_water: 4, gemstone: 2 }, 38, 240),
  made('winter_psalter', { grimoire_orichalcum: 1, rime_shard: 4 }, 52, 420), made('bottled_squall', { orb_orichalcum: 1, storm_glass: 4 }, 54, 420), made('slow_winter', { warhammer_orichalcum: 1, rime_shard: 4 }, 56, 480),
];

// ... and the newer guns' (data/guns.js)
for (const [k, l] of Object.entries(GUN_STOCK)) (NEW_STOCK[k] ||= []).push(...l);
for (const [c, o] of Object.entries(GUN_CITY_STOCK)) for (const [k, l] of Object.entries(o)) ((NEW_CITY_STOCK[c] ||= {})[k] ||= []).push(...l);
NEW_RANK_STOCK.push(...GUN_RANK_STOCK); NEW_RECIPES.push(...GUN_RECIPES.map((r) => made(...r)));

// The words on a plain weapon's card: the eight new kinds, and the old ones the overhaul has changed
export const NEW_KIND_TEXT = {
  scepter: 'A short gilded rod with a crystal at its head. It throws a bolt of holy light, or lands a blow that burns like one, and it strengthens healing. Wisdom drives it.',
  rapier: 'A long, narrow thrusting sword behind a basket of a guard. Nothing with an edge finds a critical cut more often. Dexterity drives it.',
  scythe: 'A reaper\'s blade on a man-high shaft. It reaches two cells, over a friend\'s shoulder or a foe\'s shield. Strength and Intelligence share the work.',
  javelin: 'A light spear made for throwing, five cells and no further. Up close it is still a spear. Strength and Dexterity share the work.',
  warhammer: 'A block of metal on a long haft, for two hands. It is slow to aim and hard to forget. Strength drives it.',
  orb: 'A ball of crystal on a claw of gold, held in the open palm. It spits arcane bolts and carries a great deal of spell power, but it is no use with a foe in your face. Intelligence and Wisdom share the work.',
  grimoire: 'A heavy spellbook, read aloud with one hand on the page. Its bolts are arcane and its spell power is great, but it is no use with a foe in your face. Intelligence drives it.',
  fans: 'A pair of steel-ribbed fans, sharp along the top. They count as a Bard\'s gear, and dance as well as they cut. Dexterity and Charisma share the work.',
  handaxe: 'A one-handed axe with a bearded head, balanced to be thrown three cells or swung up close. Strength and Dexterity share the work.',
  dagger: 'A narrow double-edged blade as long as a hand. Quick, and good at finding the gap in a foe\'s guard. Dexterity drives it.',
  kunai: 'A short leaf-bladed throwing knife with a ring at the pommel. Heavier than a shuriken and shorter in reach, it goes in deeper, and it will do for close work too. Dexterity drives it.',
  whip: 'A braided leather lash. It cracks two cells away, over a friend\'s shoulder. Dexterity drives it.',
  staff: 'A long staff shod at both ends. It throws an arcane bolt six cells, or lands a blow up close, and it steadies every spell. Intelligence and Wisdom share the work.',
  wand: 'A short rod of carved wood that spits a bolt of raw magic, near or far. Intelligence and Wisdom share the work.',
  musket: 'A long black-powder gun. Guns came into this world with the players of YGGDRASIL; a few southern and dwarven smiths copy them. The ball goes through 40% of armour and is too fast to knock aside. Dexterity drives it.',
  pistol: 'A short black-powder gun for one hand. Less reach than a musket, but it leaves the other hand free. The ball goes through 30% of armour and cannot be deflected. Dexterity drives it.',
  shuriken: 'A flat throwing star of sharpened steel. It leaves the hand faster than the eye can follow, and lands a critical cut more often than most. Dexterity drives it.',
};
