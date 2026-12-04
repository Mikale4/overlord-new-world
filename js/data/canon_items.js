// The story's other items: World Items beyond the ones worn as gear (data/canon_gear.js), YGGDRASIL tools Ainz
// carries, and the New World's potions. Each is named in Overlord's light novels or the guides drawn from them. What
// each does here is what the story says it does, turned into rules that really run (game.js useItem, combat.js
// useItem and strikeRoll); where the story gives a name and little else, the description says what is this game's.
//
// Extra fields this file uses:
//   use.special: 'seeds' | 'caloric' | 'exchange' | 'mirror'   a use outside battle (game.js specialUse)
//   use.summon: {id, n, turns, lvl, name}                        a battle item that calls allies (combat.js useItem)
//   use.hourglass: true                                          a battle item: super-tier magic can be cast again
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
    savior: true, grants: ['savior_last_blow'], charges: 1, worldItem: true, value: 1, lvl: 1, rarity: 'world', grade: 'World Item (one of the Twenty)', holder: 'unknown',
    vis: { weapon: 'club', metal: 'gold' },
    desc: 'One of the Twenty. A feeble club that grows stronger every time it is swung in earnest, without limit, and is gone once its power is spent. Every blow it lands, in any battle, makes it 4% stronger for good (up to 250 blows). Once ever, Last Blow strikes for 20% more per blow it has landed, and the club vanishes.' });
  item('ouroboros', { name: 'Ouroboros', type: 'acc', slot: 'acc', mdef: 2, grants: ['ouroboros_downfall', 'ouroboros_rift', 'ouroboros_erase'], charges: 1, worldItem: true, value: 1, lvl: 1, rarity: 'world', grade: 'World Item (one of the Twenty)', holder: 'unknown',
    desc: 'One of the Twenty, a ring of a serpent eating its own tail. In YGGDRASIL its user could ask the game\'s makers to change the game itself; one thing the story says it can do is copy another World Item\'s power. Here, once ever: copy the power of a World Item your side holds (Downfall of Castle and Country, Ginnungagap or Longinus), with its cost, and the ring is spent.' });
  item('seeds_world_tree', { name: 'Seeds of the World Tree', type: 'consumable', use: { special: 'seeds', field: true }, worldItem: true, value: 1, rarity: 'world', grade: 'World Item', holder: 'unknown',
    desc: 'A World Item: plant them in yourself and become any race you like, whatever the usual way into it. Use it (outside battle) on yourself or someone in your party to choose a new race. Job levels stay; racial levels the new race cannot hold are unmade and wait to be chosen again. One use.' });
  item('two_worlds_mandala', { name: 'Two-Worlds Mandala', type: 'acc', slot: 'acc', mdef: 4, worldItem: true, value: 1, lvl: 1, rarity: 'world', grade: 'World Item', holder: 'unknown',
    desc: 'A World Item whose powers the story keeps to itself. What it does say: it shields its bearer from other World Items. That is all it does here (plus Magic Defence +4, this game\'s): Downfall, Longinus and the rest cannot touch you while you wear it.' });
  item('caloric_stone', { name: 'Caloric Stone', type: 'consumable', use: { special: 'caloric', field: true }, worldItem: true, value: 1, rarity: 'world', grade: 'World Item', holder: 'unknown',
    desc: 'A World Item, though not one of the Twenty: a stone you spend to call up the rarest materials for forging arms, armour and golems. Use it (outside battle) and choose what to ask for: a hoard of adamantite and other metals, gems, or the stuff of magic. One use.' });

  // ---------------------------------------------------------------- YGGDRASIL tools and cash-shop items
  item('infinite_backpack', { name: 'Infinite Backpack', type: 'tool', carryWeight: 80, value: 40000, rarity: 'rare', grade: 'YGGDRASIL', holder: 'Ainz Ooal Gown and the Pleiades',
    desc: 'A YGGDRASIL bag that holds far more than it should (the story says 500 kilograms) and weighs nothing however full. While you carry one, you can carry 80 more. A second does nothing more.' });
  item('exchange_box', { name: 'Exchange Box', type: 'tool', use: { special: 'exchange', field: true, keep: true }, value: 60000, rarity: 'rare', grade: 'YGGDRASIL', holder: 'Ainz Ooal Gown',
    desc: 'A YGGDRASIL box that turns anything never alive (metal, stone, gems, glass) into gold at what it is worth. Ainz uses it to learn what New World things are worth to him. Use it anywhere to turn one item into coin at 60% of its value; it will not take wood, leather, cloth, food, bone, paper or any World Item.' });
  item('mirror_remote_viewing', { name: 'Mirror of Remote Viewing', type: 'tool', use: { special: 'mirror', field: true, keep: true }, value: 30000, weight: 2, rarity: 'rare', grade: 'YGGDRASIL', holder: 'Ainz Ooal Gown',
    desc: 'A standing mirror that shows faraway places. Ainz watched Carne Village burn in it on his first day in the New World. Use it in the wild to see every monster band within 300 paces and where it is.' });
  item('hourglass_cash', { name: 'Cash-shop Hourglass', type: 'consumable', stack: true, use: { hourglass: true, battle: true }, value: 50000, rarity: 'rare', grade: 'YGGDRASIL cash item', holder: 'Ainz Ooal Gown',
    desc: 'A real-money YGGDRASIL item that skips the long casting of a super-tier spell. Ainz turned one over before his fight with Shalltear. In battle, it does not use your turn: a super-tier spell you have already cast this battle can be cast again. One use.' });

  // ---------------------------------------------------------------- the New World
  item('potion_purple', { name: 'Purple Healing Potion', type: 'consumable', stack: true, use: { healPct: 0.4, battle: true, field: true }, value: 1100, rarity: 'fine', grade: 'New World', holder: 'Nfirea and Lizzie Bareare',
    desc: 'What Nfirea and Lizzie Bareare brewed while trying to remake the red potion with ingredients from YGGDRASIL: no longer blue, not yet red. Heals 40% of max HP (this game\'s number).' });
}
