// The story's other items: World Items beyond the ones worn as gear (data/canon_gear.js), YGGDRASIL tools Ainz
// carries, and the New World's potions. Each is named in Overlord's light novels or the guides drawn from them. What
// each does here is what the story says it does, turned into rules that really run (game.js useItem, combat.js
// useItem and strikeRoll); where the story gives a name and little else, the description says what is this game's.
//
// Extra fields this file uses:
//   use.special: 'seeds' | 'caloric' | 'exchange' | 'mirror'   a use outside battle (game.js specialUse)
//   use.summon: {id, n, turns, lvl, name}                        a battle item that calls allies (combat.js useItem)
//   use.hourglass: true                                          a battle item: the next super-tier spell goes off at once, and those cast can be cast again
//   carryWeight: n                                               carrying it raises how much you can carry (game.js weightLimit)
//   savior: true                                                 World Savior's growth (combat.js strikeRoll)

// What the Caloric Stone gives, by what you ask it for (game.js specialUse).
export const CALORIC_ASKS = [
  { label: 'Metal for arms and armour', give: [['adamantite_ingot', 6], ['orichalcum_ingot', 10], ['mithril_ingot', 16]] },
  { label: 'Gems and rare stones', give: [['gemstone', 40], ['dragon_scale', 4], ['storm_glass', 6]] },
  { label: 'Stuff for magic and golems', give: [['lich_dust', 20], ['ectoplasm', 30], ['ember_core', 6], ['rime_shard', 6]] },
];
// World Savior: each blow it lands for good adds this much to its damage, up to the cap; the last blow multiplies
// by the blows it has landed (combat.js).
export const SAVIOR = { perBlow: 0.04, cap: 250, lastPer: 0.2 };
export const saviorMul = (c) => 1 + Math.min(SAVIOR.cap, c?.saviorBlows || 0) * SAVIOR.perBlow;
export const saviorLastMul = (c) => Math.max(2, 1 + Math.min(SAVIOR.cap, c?.saviorBlows || 0) * SAVIOR.lastPer);
// The Exchange Box takes only what was never alive (YGGDRASIL's rule). Wood, leather, cloth, food, herbs, bone and
// books are organic; metal, stone, glass and gems are not.
const ORGANIC = /wood|leather|pelt|hide|skin|cloth|silk|gambeson|robe|vestment|garb|tabard|costume|swimsuit|wraps|cloak|mantle|scarf|lion|wreath|laurel|herb|mushroom|wheat|meat|bone|_ear|tusk|ectoplasm|dust|bread|stew|ale|wine|spice|fur|feather|scale|fang|foot|fetish|bow|staff|club|lute|acorn|bedroll|bandage/;
export function exchangeable(it, id) {
  if (!it || it.type === 'quest' || it.worldItem) return false;
  if (it.type === 'book' || it.type === 'scroll' || it.use?.food) return false;
  if (['weapon', 'armor', 'shield', 'head', 'hands', 'feet', 'cloak', 'acc', 'tool'].includes(it.type)) return !ORGANIC.test(id) && !it.weapon?.noMetal && it.wc !== 'cloth';
  if (it.type === 'material') return /ore|ingot|stone|sand|gem|glass|shard|core|salt/.test(id) && !ORGANIC.test(id);
  if (it.type === 'consumable') return /potion/.test(id); // the potion is in a glass phial
  return false;
}
export const EXCHANGE_RATE = 0.6; // of an item's value, anywhere, with no shop's mood in it

export function defineCanonItems(add, W) {
  const item = (id, o) => add(id, { canon: true, weight: 0, ...o });

  // ---------------------------------------------------------------- World Items
  add('world_savior', { name: 'World Savior', type: 'weapon', slot: 'main', kind: 'club', weapon: { ...W.club }, dmg: [3, 6], weight: W.club.weight, canon: true,
    savior: true, grants: ['savior_last_blow'], worldItem: true, value: 1, lvl: 1, rarity: 'world', grade: 'World Item (one of the Twenty)', holder: 'unknown',
    vis: { weapon: 'club', metal: 'gold' },
    desc: 'One of the Twenty. A feeble club that grows stronger every time it is swung in earnest, without limit. Every blow it lands, in any battle and from either hand (in the off hand it swings on a plain Attack), makes it 4% stronger for good (up to 250 blows). Once a battle, Last Blow strikes for 20% more per blow it has landed. It never breaks, and it keeps what it has grown into.' });
  item('ouroboros', { name: 'Ouroboros', type: 'acc', slot: 'acc', mdef: 2, grants: ['ouroboros_downfall', 'ouroboros_rift', 'ouroboros_erase'], charges: 1, worldItem: true, value: 1, lvl: 1, rarity: 'world', grade: 'World Item (one of the Twenty)', holder: 'unknown',
    desc: 'One of the Twenty, a ring of a serpent eating its own tail. In YGGDRASIL its user could ask the game\'s makers to change the game itself; one thing the story says it can do is copy another World Item\'s power. Here, once ever: copy the power of a World Item your side holds (Downfall of Castle and Country, Ginnungagap or Longinus), with its cost, and the ring is spent.' });
  item('seeds_world_tree', { name: 'Seeds of the World Tree', type: 'consumable', use: { special: 'seeds', field: true }, worldItem: true, value: 1, rarity: 'world', grade: 'World Item', holder: 'unknown',
    desc: 'A World Item: plant them in yourself and become any race you like, whatever the usual way into it. Use it (outside battle) on yourself or someone in your party to choose a new race. Job levels stay; racial levels the new race cannot hold are unmade and wait to be chosen again. One use.' });
  item('two_worlds_mandala', { name: 'Two-Worlds Mandala', type: 'acc', slot: 'acc', mdef: 4, worldItem: true, value: 1, lvl: 1, rarity: 'world', grade: 'World Item', holder: 'unknown',
    desc: 'A World Item whose powers the story keeps to itself. What it does say: it shields its bearer from other World Items. That is all it does here (plus Magic Defence +4, this game\'s): Downfall, Longinus and the rest cannot touch you while you wear it.' });
  item('caloric_stone', { name: 'Caloric Stone', type: 'consumable', use: { special: 'caloric', field: true }, worldItem: true, value: 1, rarity: 'world', grade: 'World Item', holder: 'unknown',
    desc: 'A World Item, though not one of the Twenty: a stone you spend to call up the rarest materials for forging arms, armour and golems. Use it (outside battle) and choose what to ask for: a hoard of adamantite and other metals, gems, or the stuff of magic. One use.' });

  // ---------------------------------------------------------------- the Treasury's World Items, under the silk
  // The guild held eleven World Items, more than any other. The story's reference pages list Hygieia's Chalice and
  // Billion Blades among them, and keep several in the Treasury with no name given. Which pedestal of the Mausoleum
  // holds which (game/floor.js UNDER_SILK), everything each does here, and the four unnamed ones' names, looks and
  // powers, are this game's (the owner asked for real names: old gods and legends, as the guild's others have).
  const silk = { canon: true, weight: 0, worldItem: true, value: 1, lvl: 1, rarity: 'world', grade: 'World Item', holder: 'the Great Tomb of Nazarick (its Treasury)' };
  add('hygieia_chalice', { ...silk, name: 'Hygieia\'s Chalice', type: 'acc', slot: 'acc', mdef: 4, grants: ['hygieia_draught'],
    desc: 'One of the guild\'s World Items: a cup of pale gold that is never quite empty. The story names it and says little more. Here (this game\'s): once a battle, its bearer pours a draught that heals everyone on their side within 6 cells for 300 + 300% of their Healing power. Like every World Item, it shields its bearer from other World Items\' powers.' });
  add('billion_blades', { ...silk, name: 'Billion Blades', type: 'weapon', slot: 'main', kind: 'longsword', weapon: { ...W.longsword }, dmg: [30, 50], weight: W.longsword.weight, grants: ['billion_blades_storm'], vis: { weapon: 'sword', metal: 'gold' },
    desc: 'One of the guild\'s World Items, named and not described. Here (this game\'s) a sword that is never only one sword: a longsword (30 to 50) whose Billion Blades fills the air for 3 cells round you with its copies, striking every enemy there for 160% weapon damage, every fourth turn. It shields its bearer from other World Items\' powers.' });
  const unnamed = (id, name, look, why, extra, does) => add(id, { ...silk, name, type: 'acc', slot: 'acc', ...extra,
    desc: `One of the guild's World Items: ${look}. ${why} While you wear it: ${does} The story keeps World Items like this in the Treasury and never gives their names, so its name, its look and its power are this game's. Like every World Item, it shields its bearer from other World Items' powers.` });
  unnamed('silk_mirror', 'Tezcatlipoca\'s Mirror', 'a hand mirror of black glass that shows nothing', 'Tezcatlipoca was the god of night whose name means Smoking Mirror: he saw everyone in it, and nobody saw him.', { mdef: 8, eva: 6 }, 'Magic Defence +8, Evasion +6.');
  unnamed('silk_hourglass', 'Kairos\' Hourglass', 'an hourglass with no sand in it, running anyway', 'Kairos was the god of the right moment, with wings on his feet, gone before anyone could catch him.', { mods: { move: 1 }, eva: 4 }, 'one more move in battle, Evasion +4.');
  unnamed('silk_crown', 'Sisyphus\' Crown', 'a plain crown of black iron, too heavy for its size', 'Sisyphus was the king who cheated death twice, and was given a weight to bear for ever.', { def: 8, hpPct: 0.1 }, 'Defence +8, and 10% more health.');
  unnamed('silk_map', 'Daedalus\' Map', 'a folded map that is never of the same place twice', 'Daedalus built the Labyrinth, and nobody found the way out of it without his help.', { acc: 10, mods: { atkPct: 0.1 } }, 'Accuracy +10, and 10% more damage.');

  // The first pedestal's, and Aura's once Ainz has armed his Guardians (data/treasure.js GUARDIAN_ARMS). What it does is
  // the story's: it shuts a place and everyone in it inside a painted world, one of a hundred, that its user picks and
  // spares their own side from. The numbers, the three worlds and how long it holds are this game's.
  add('depiction_nature_society', { ...silk, name: 'Depiction of Nature and Society', type: 'acc', slot: 'acc', mdef: 6, grants: ['painted_world'], holder: 'the Great Tomb of Nazarick (its Treasury, then Aura Bella Fiora)',
    desc: 'A World Item: a hanging scroll that takes the place around it, and everyone there, into a painted world. The guild won it from another that used it on them and could not keep them in. Once a battle: A World in the Painting. The whole field becomes whichever painted world your enemies can bear least (burning rock, a land of ice or a sky of endless lightning). Every enemy is hurt, wherever they stand, and nobody gets out of it for 5 rounds; your own side is spared. No resistance turns it aside but another World Item. It shields its bearer from other World Items\' powers.' });
  // The one Ainz gave Shalltear. The story says it was Aureole Omega's, of the Eighth Floor, and keeps its name, its look
  // and its power to itself: Harpocrates' Bell is this game's name for it (the old god of silence, for a bell that makes
  // no sound), as the owner asked for one.
  add('eighth_floor_item', { ...silk, name: 'Harpocrates\' Bell', type: 'acc', slot: 'acc', mdef: 6, eva: 4, hpPct: 0.05, holder: 'the Great Tomb of Nazarick (its Eighth Floor, then Shalltear Bloodfallen)',
    desc: 'A small silver bell that makes no sound: the World Item Ainz Ooal Gown gave Shalltear Bloodfallen, so that nobody could ever reach into her mind again. It had been Aureole Omega\'s, on the Eighth Floor. The story never gives its name, its look or its power, so the bell and its name (Harpocrates was a god of silence) are this game\'s, and so are Magic Defence +6, Evasion +4 and 5% more health. Like every World Item, it shields its bearer from other World Items\' powers: that is what she has it for.' });

  // ---------------------------------------------------------------- YGGDRASIL tools and cash-shop items
  item('infinite_backpack', { name: 'Infinite Backpack', type: 'tool', carryWeight: 80, value: 40000, rarity: 'rare', grade: 'YGGDRASIL', holder: 'Ainz Ooal Gown and the Pleiades',
    desc: 'A YGGDRASIL bag that holds far more than it should (the story says 500 kilograms) and weighs nothing however full. While you carry one, you can carry 80 more. A second does nothing more.' });
  item('exchange_box', { name: 'Exchange Box', type: 'tool', use: { special: 'exchange', field: true, keep: true }, value: 60000, rarity: 'rare', grade: 'YGGDRASIL', holder: 'Ainz Ooal Gown',
    desc: 'A YGGDRASIL box that turns anything never alive (metal, stone, gems, glass) into gold at what it is worth. Ainz uses it to learn what New World things are worth to him. Use it anywhere to turn one item into coin at 60% of its value; it will not take wood, leather, cloth, food, bone, paper or any World Item.' });
  item('mirror_remote_viewing', { name: 'Mirror of Remote Viewing', type: 'tool', use: { special: 'mirror', field: true, keep: true }, value: 30000, weight: 2, rarity: 'rare', grade: 'YGGDRASIL', holder: 'Ainz Ooal Gown',
    desc: 'A standing mirror that shows faraway places. Ainz watched Carne Village burn in it on his first day in the New World. Use it in the wild to see every monster band within 300 paces and where it is.' });
  item('hourglass_cash', { name: 'Cash-shop Hourglass', type: 'consumable', stack: true, use: { hourglass: true, battle: true }, value: 50000, rarity: 'rare', grade: 'YGGDRASIL cash item', holder: 'Ainz Ooal Gown',
    desc: 'A real-money YGGDRASIL item that skips the long casting of a super-tier spell. Ainz turned one over before his fight with Shalltear. In battle, it does not use your turn: your next super-tier spell goes off at once instead of at the start of your next turn, so no damage can break it, and the ones you have already cast this battle can be cast again. One use.' });

  // ---------------------------------------------------------------- the New World
  item('potion_purple', { name: 'Purple Healing Potion', type: 'consumable', stack: true, use: { healPct: 0.4, battle: true, field: true }, value: 1100, rarity: 'fine', grade: 'New World', holder: 'Nfirea and Lizzie Bareare',
    desc: 'What Nfirea and Lizzie Bareare brewed while trying to remake the red potion with ingredients from YGGDRASIL: no longer blue, not yet red. Heals 40% of max HP (this game\'s number).' });
}
