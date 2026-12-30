// Named gear from the first steps out of Carne to the end of the road, beside the plain metal gear that items.js
// makes for every weapon and armour kind. Each piece has a level to wear it (its tier: beginner 1-3, early 4-9,
// mid 10-19, late 20-31, end 32+) and something of its own that really works:
//   extra: [damage type, amount]: added damage of that kind with every weapon blow (combat.resolveOn)
//   onHit: [status, chance, turns, value]: a chance to inflict it with every weapon blow, rolled like any technique
//   mods: the same effects a passive gives (regen, drain, counter, move, immune, traits, bane, dmgType, undying,
//         endless: SP refills every turn), read by character.derived as if the item were a passive
// Where each piece comes from (shops, the forge, chests in the wild, bosses, quests, the arena) is in
// data/treasure.js. Everything here is this game's invention unless it is marked canon: the Gauntlets of Endurance
// and the Guardian Armour (two of the Re-Estize Kingdom's treasures, which Gazef Stronoff wore at the Katze Plains)
// and Crocdabal (one of the Black Knight's four Swords of Darkness; where it lies is invented). The rest of the
// story's equipment is in data/canon_gear.js.

import { OVERHAUL } from './overhaul.js';
import { defineNewGear } from './newgear.js';

// Materials for enchanting at the anvil and the alchemy table (data/items.js RECIPES).
export const GEAR_MATS = {
  ember_core: ['Ember Core', 180, 'A coal that never goes out, made at an alchemy table from alchemist\'s fire and a gemstone. Smiths quench a blade in it to make it burn.'],
  rime_shard: ['Rime Shard', 160, 'A splinter of ice that does not melt, left where a wraith passes. Worked into an edge, it bites with cold.'],
  storm_glass: ['Storm Glass', 320, 'A gemstone soaked in mana until lightning moves inside it. Set into a weapon, it throws sparks with every blow; worked into armour or a trinket, it draws lightning off whoever wears it.'],
  dragon_scale: ['Dragon Scale', 2400, 'A scale the size of a shield, harder than steel and cool to the touch even in a fire. Dragons are rare in these lands, and their scales rarer.'],
};

// add(id, o) from items.js; W: the weapon kinds (items.js WEAPONS).
export function defineGear(add, W) {
  const wpn = (id, kind, { w, ...o }) => add(id, { type: 'weapon', slot: 'main', kind, weapon: { ...W[kind], ...(w || {}) }, weight: W[kind].weight, ...o });

  // ---------------------------------------------------------------- beginner (levels 1-3)
  wpn('rusty_blade', 'shortsword', { name: 'Rusty Shortsword', dmg: [2, 6], value: 12, lvl: 1, vis: { weapon: 'sword', metal: 'iron' },
    desc: 'Pitted and notched, dropped in the grass by someone who did not need it any more. Better than a stick.' });
  wpn('hunting_knife', 'dagger', { name: 'Hunter\'s Knife', dmg: [2, 5], w: { crit: 12 }, value: 30, lvl: 1, vis: { weapon: 'dagger', metal: 'iron' },
    desc: 'A broad skinning knife with a horn grip. Made for finding the gap between ribs: +12% critical chance.' });
  wpn('ash_quarterstaff', 'staff', { name: 'Ash Quarterstaff', dmg: [3, 6], matk: 1, eva: 2, value: 25, lvl: 1, vis: { weapon: 'staff', metal: 'wood' },
    desc: 'Six feet of seasoned ash. A traveller\'s walking stick that turns blows aside: +2 Evasion.' });
  add('buckler', { name: 'Buckler', type: 'shield', slot: 'off', def: 1, eva: 4, value: 25, weight: 1, lvl: 1, vis: { shield: true },
    desc: 'A fist-sized round shield, quick to bring up. It stops little, but it makes you hard to hit.' });
  add('gambeson', { name: 'Quilted Gambeson', type: 'armor', slot: 'body', def: 3, wc: 'light', eva: 1, value: 45, weight: 2, lvl: 1, vis: { armor: 'cloth', armorCol: 0xc8b48a },
    desc: 'Layers of linen stitched thick. What a levy wears when there is no mail to be had.' });
  add('fur_hat', { name: 'Fur Hat', type: 'head', slot: 'head', def: 1, resist: { cold: 0.8 }, value: 30, weight: 0, lvl: 1,
    desc: 'Wolf fur with the ears left on. Keeps the frost off: 20% less cold damage.' });
  add('wolfskin_cloak', { name: 'Wolfskin Cloak', type: 'cloak', slot: 'cloak', def: 1, resist: { cold: 0.75 }, value: 60, weight: 1, lvl: 2,
    desc: 'Two pelts sewn together, fur inward. 25% less cold damage.' });
  add('rabbit_foot', { name: 'Rabbit\'s-foot Charm', type: 'acc', slot: 'acc', eva: 2, crit: 1, value: 60, weight: 0, lvl: 1,
    desc: 'Every farm child in Carne has one. Whether it is luck or confidence, it works: +2 Evasion, +1% critical chance.' });

  // ---------------------------------------------------------------- early (levels 4-9)
  wpn('ember_blade', 'longsword', { name: 'Ember Blade', dmg: [5, 11], extra: ['fire', 3], value: 1100, lvl: 6, rarity: 'fine', vis: { weapon: 'sword', metal: 'flame' },
    desc: 'A steel longsword quenched in an ember core. The edge glows dull red and every blow burns: +3 fire damage per hit.' });
  wpn('rimebite_axe', 'battleaxe', { name: 'Rimebite Axe', dmg: [6, 13], extra: ['cold', 3], onHit: ['slow', 0.2, 2], value: 1300, lvl: 8, rarity: 'fine', vis: { weapon: 'axe', metal: 'frost' },
    desc: 'Rime shards hammered into the steel. Frost creeps from every cut: +3 cold damage per hit, and a 20% chance to Slow for 2 turns.' });
  wpn('viper_fang', 'dagger', { name: 'Viper\'s Fang', dmg: [3, 7], w: { crit: 12 }, onHit: ['poison', 0.35, 3, 4], value: 900, lvl: 5, rarity: 'fine', vis: { weapon: 'dagger', metal: 'steel' },
    desc: 'A grooved stiletto that sweats venom from a hollow in the grip. A thieves\' weapon: 35% chance to poison with every blow.' });
  wpn('hunter_recurve', 'longbow', { name: 'Hunter\'s Recurve', dmg: [6, 12], w: { crit: 8, acc: 5 }, value: 700, lvl: 5, rarity: 'fine', vis: { weapon: 'bow', metal: 'wood' },
    desc: 'Horn and sinew glued over yew. Quicker and truer than a plain longbow: +5 accuracy, +8% critical chance.' });
  wpn('spiked_knuckles', 'knuckles', { name: 'Spiked Knuckles', dmg: [3, 5], onHit: ['bleed', 0.25, 3, 3], value: 800, lvl: 6, rarity: 'fine', vis: { weapon: 'fist', metal: 'steel' },
    desc: 'Iron knuckles with filed spikes. A monk\'s fists that tear: 25% chance to make the foe bleed.' });
  add('brigandine', { name: 'Brigandine', type: 'armor', slot: 'body', def: 7, wc: 'medium', value: 900, weight: 5, lvl: 6, vis: { armor: 'chain', armorCol: 0x6a3a2a },
    desc: 'Steel plates riveted inside a red cloth coat. A mercenary captain\'s armour.' });
  add('steel_sallet', { name: 'Steel Sallet', type: 'head', slot: 'head', def: 3, wc: 'medium', value: 300, weight: 2, lvl: 5, vis: { helm: 'helm' },
    desc: 'A swept-back steel helm with a visor slit.' });
  add('kite_shield', { name: 'Steel Kite Shield', type: 'shield', slot: 'off', def: 4, eva: 1, value: 400, weight: 5, lvl: 6, vis: { shield: true },
    desc: 'Long enough to cover a rider\'s leg, painted with whatever device you like.' });
  add('archer_bracers', { name: 'Archer\'s Bracers', type: 'hands', slot: 'hands', def: 1, acc: 6, value: 500, weight: 0, lvl: 5, rarity: 'fine',
    desc: 'Stiff leather bracers and a shooting glove. +6 accuracy.' });
  add('ranger_cloak', { name: 'Ranger\'s Cloak', type: 'cloak', slot: 'cloak', def: 1, eva: 4, mods: { range: 1 }, value: 1200, weight: 0, lvl: 8, rarity: 'fine',
    desc: 'Mottled green and brown, with a hood to keep rain off the bowstring. +4 Evasion, and bows, crossbows and guns reach 1 cell farther.' });
  add('snakestone', { name: 'Snake-stone Amulet', type: 'acc', slot: 'acc', mods: { immune: ['poison'] }, value: 700, weight: 0, lvl: 4, rarity: 'fine',
    desc: 'A black stone said to come from a serpent\'s head, bound in silver wire. It draws venom out: immune to poison.' });
  add('boots_striding', { name: 'Boots of Striding', type: 'feet', slot: 'feet', def: 1, mods: { move: 1 }, value: 2400, weight: 1, lvl: 9, rarity: 'fine',
    desc: 'Soft boots with a rune stitched in each heel. Every step goes a little further: +1 Move.' });

  // ---------------------------------------------------------------- mid (levels 10-19)
  wpn('thunderhead_spear', 'spear', { name: 'Thunderhead Spear', dmg: [7, 15], extra: ['lightning', 5], onHit: ['stun', 0.08, 1], value: 5200, lvl: 12, rarity: 'fine', vis: { weapon: 'spear', metal: 'storm' },
    desc: 'A mithril spear with storm glass set below the blade. Sparks jump from it: +5 lightning damage per hit, and an 8% chance to stun.' });
  wpn('flamberge', 'greatsword', { name: 'Flamberge', dmg: [11, 22], extra: ['fire', 6], onHit: ['burn', 0.2, 2, 5], value: 7800, lvl: 15, rarity: 'rare', vis: { weapon: 'greatsword', metal: 'flame' },
    desc: 'A wavy-bladed greatsword like the one a Death Knight carries, burning along its whole length. +6 fire damage per hit and a 20% chance to set the foe alight.' });
  wpn('staff_winter', 'staff', { name: 'Staff of Winter\'s Breath', dmg: [4, 8], matk: 11, mp: 14, mods: { dmgType: { cold: 0.2 } }, value: 6000, lvl: 12, rarity: 'fine', vis: { weapon: 'staff', metal: 'frost' },
    desc: 'White wood rimed with frost that never thaws. Spell power +11, and every cold spell you cast hits 20% harder.' });
  wpn('wand_sparks', 'wand', { name: 'Wand of Sparks', dmg: [4, 8], matk: 5, w: { dtype: 'lightning', range: 5 }, value: 3000, lvl: 10, rarity: 'fine', vis: { weapon: 'wand', metal: 'storm' },
    desc: 'A copper-bound wand that spits lightning instead of force. Its bolts reach 5 cells.' });
  wpn('elven_longbow', 'longbow', { name: 'Elven Longbow', dmg: [8, 16], w: { range: 9, acc: 8 }, value: 6500, lvl: 14, rarity: 'fine', vis: { weapon: 'bow', metal: 'wood' },
    desc: 'Pale wood from the Great Forest, strung with something finer than gut. Reaches 9 cells; +8 accuracy.' });
  wpn('moonshadow_katana', 'katana', { name: 'Moonshadow Katana', dmg: [7, 15], w: { crit: 15, critMult: 1.9 }, value: 9000, lvl: 16, rarity: 'rare', vis: { weapon: 'katana', metal: 'mithril' },
    desc: 'A southern blade of folded mithril. Its crits cut deep: +15% critical chance, ×1.9 critical damage.' });
  wpn('tiger_claws', 'knuckles', { name: 'Tiger Claws', dmg: [4, 7], w: { crit: 8 }, onHit: ['bleed', 0.3, 3, 5], value: 5000, lvl: 13, rarity: 'fine', vis: { weapon: 'fist', metal: 'mithril' },
    desc: 'Mithril claws strapped over the knuckles. 30% chance to make the foe bleed, +8% critical chance.' });
  wpn('bonebreaker', 'mace', { name: 'Bonebreaker', dmg: [8, 14], mods: { bane: { undead: 0.25 } }, value: 4000, lvl: 11, rarity: 'fine', vis: { weapon: 'mace', metal: 'bone' },
    desc: 'A flanged mace blessed by the Temple of the Four for the Katze patrols. +25% weapon damage against the undead.' });
  add('spiked_shield', { name: 'Spiked Shield', type: 'shield', slot: 'off', def: 4, eva: 1, mods: { counter: 0.1 }, value: 2200, weight: 5, lvl: 10, rarity: 'fine', vis: { shield: true },
    desc: 'A steel shield with a boss like a spearhead. Anyone who strikes it may be struck back: +10% counter-attack chance.' });
  add('lion_helm', { name: 'Lion-crest Helm', type: 'head', slot: 'head', def: 4, wc: 'heavy', mods: { immune: ['fear'] }, value: 5000, weight: 3, lvl: 15, rarity: 'fine', vis: { helm: 'helm' },
    desc: 'A knight\'s helm with a roaring lion for its crest. Whoever wears it cannot be frightened.' });
  add('ogre_gauntlets', { name: 'Ogre-grip Gauntlets', type: 'hands', slot: 'hands', def: 2, wc: 'heavy', attr: { str: 2 }, value: 6000, weight: 2, lvl: 14, rarity: 'fine',
    desc: 'Gauntlets lined with ogre hide and charged with its strength: +2 Strength.' });
  add('trollblood_ring', { name: 'Troll-blood Ring', type: 'acc', slot: 'acc', mods: { regen: 0.03 }, value: 9000, weight: 0, lvl: 16, rarity: 'rare',
    desc: 'A garnet with troll blood sealed inside, still alive. Wounds close by themselves: regain 3% of your maximum HP each turn.' });
  add('wellspring_ring', { name: 'Wellspring Ring', type: 'acc', slot: 'acc', mods: { mpRegen: 0.03 }, value: 3200, weight: 0, lvl: 6, rarity: 'fine',
    desc: 'A band of pale silver with a bead of water in its setting that never dries. Magic seeps back into you: regain 3% of your maximum MP each turn in battle.' });
  add('moonwell_amulet', { name: 'Moonwell Amulet', type: 'acc', slot: 'acc', mdef: 2, mods: { mpRegen: 0.03, mpPct: 0.1 }, value: 11000, weight: 0, lvl: 18, rarity: 'rare',
    desc: 'A disc of moonstone that fills with light as you spend your magic, and gives it back. +10% maximum MP, Magic Defence +2, and regain 3% of your maximum MP each turn in battle.' });
  add('spellward_amulet', { name: 'Spellward Amulet', type: 'acc', slot: 'acc', mdef: 5, resist: { mental: 0.5 }, value: 4500, weight: 0, lvl: 12, rarity: 'fine',
    desc: 'A disc of silver graven with warding circles. Magic Defence +5, and mind magic does half as much.' });
  add('feather_cloak', { name: 'Featherweave Cloak', type: 'cloak', slot: 'cloak', eva: 5, mods: { immune: ['root', 'slow'] }, value: 5000, weight: 0, lvl: 12, rarity: 'fine',
    desc: 'Woven from the down of some great bird of the Azerlisia peaks. Nothing holds you back: +5 Evasion, immune to being rooted or slowed.' });
  add('scout_leathers', { name: 'Shadow Scout\'s Leathers', type: 'armor', slot: 'body', def: 6, wc: 'light', eva: 3, value: 3800, weight: 2, lvl: 11, rarity: 'fine', vis: { armor: 'leather', armorCol: 0x2a2a32 },
    desc: 'Dark, oiled leather that makes no sound. +3 Evasion.' });
  add('sage_robe', { name: 'Sage\'s Robe', type: 'armor', slot: 'body', def: 3, wc: 'cloth', mp: 14, matk: 5, mdef: 2, value: 5000, weight: 1, lvl: 12, rarity: 'fine', vis: { armor: 'robe', armorCol: 0x3a4a7a },
    desc: 'A deep blue robe embroidered with the third-tier circles. Max MP +14, Spell power +5.' });
  add('pilgrim_vestments', { name: 'Pilgrim\'s Vestments', type: 'armor', slot: 'body', def: 3, wc: 'cloth', heal: 5, mp: 8, value: 4000, weight: 1, lvl: 11, rarity: 'fine', vis: { armor: 'priest' },
    desc: 'Grey vestments worn on the road to the Holy City. Healing power +5.' });

  // Festering blades (the owner's anti-heal ailment; this game's own): wounds that will not close
  wpn('gravethorn_dirk', 'dagger', { name: 'Gravethorn Dirk', dmg: [5, 10], w: { crit: 10 }, onHit: ['fester', 0.3, 3], value: 6000, lvl: 16, rarity: 'fine', vis: { weapon: 'dagger', metal: 'dark' },
    desc: 'A black thorn of a blade, cut from something that grew over a grave. 30% chance with every blow to make the wound fester for 3 turns: no regeneration, and every heal restores half.' });
  // ---------------------------------------------------------------- late (levels 20-31)
  wpn('carrion_hook', 'handaxe', { name: 'Carrion Hook', dmg: [10, 18], onHits: [['fester', 0.25, 3], ['bleed', 0.2, 3, 6]], value: 24000, lvl: 26, rarity: 'rare', vis: { weapon: 'axe', metal: 'blood' },
    desc: 'A barbed hand-axe that drags the wound open as it comes out. 25% chance with every blow to make it fester for 3 turns (no regeneration, heals restore half), and 20% to make it bleed.' });
  wpn('bloodthirst', 'longsword', { name: 'Bloodthirst', dmg: [9, 19], mods: { drain: 0.15 }, value: 22000, lvl: 22, rarity: 'rare', vis: { weapon: 'sword', metal: 'blood' },
    desc: 'An orichalcum sword with a red groove that is never quite clean. It drinks: 15% of the damage you deal with weapons comes back to you as HP.' });
  wpn('dragontooth_halberd', 'halberd', { name: 'Dragon-tooth Halberd', dmg: [14, 26], extra: ['fire', 8], value: 30000, lvl: 25, rarity: 'rare', vis: { weapon: 'halberd', metal: 'orichalcum' },
    desc: 'A halberd whose blade is a single dragon\'s tooth. It still remembers fire: +8 fire damage per hit.' });
  wpn('windcaller', 'longbow', { name: 'Windcaller Bow', dmg: [11, 21], w: { range: 10, acc: 10, crit: 10 }, value: 28000, lvl: 24, rarity: 'rare', vis: { weapon: 'bow', metal: 'orichalcum' },
    desc: 'An orichalcum-bound bow that the wind carries. Reaches 10 cells; +10 accuracy and +10% critical chance.' });
  wpn('archmage_staff', 'staff', { name: 'Archmage\'s Staff', dmg: [5, 10], matk: 20, mp: 30, value: 32000, lvl: 26, rarity: 'rare', vis: { weapon: 'staff', metal: 'gold' },
    desc: 'A staff of black wood and gold set with a sixth-tier focus crystal. Spell power +20, Max MP +30.' });
  add('archmage_robe', { name: 'Robe of the Archmage', type: 'armor', slot: 'body', def: 5, wc: 'cloth', mp: 22, matk: 7, mdef: 5, value: 26000, weight: 1, lvl: 24, rarity: 'rare', vis: { armor: 'robe', armorCol: 0x2a1a3a },
    desc: 'The kind of robe the Imperial Magic Academy\'s masters wear. Max MP +22, Spell power +7, Magic Defence +5.' });
  add('saint_vestments', { name: 'Vestments of the Saint', type: 'armor', slot: 'body', def: 5, wc: 'cloth', heal: 9, mp: 14, mdef: 4, value: 24000, weight: 1, lvl: 24, rarity: 'rare', vis: { armor: 'priest', armorCol: 0xf0ead8 },
    desc: 'White and gold, worn by the Theocracy\'s highest priests. Healing power +9, Magic Defence +4.' });
  add('dragonscale_mail', { name: 'Dragon-scale Mail', type: 'armor', slot: 'body', def: 18, wc: 'medium', resist: { fire: 0.5 }, value: 45000, weight: 5, lvl: 28, rarity: 'rare', vis: { armor: 'chain', armorCol: 0x2a5a3a },
    desc: 'Dragon scales laced over mithril mail. Harder than plate, lighter than plate, and fire slides off it: half damage from fire.' });
  add('nightveil', { name: 'Nightveil Garb', type: 'armor', slot: 'body', def: 8, wc: 'light', eva: 6, crit: 5, value: 21000, weight: 1, lvl: 23, rarity: 'rare', vis: { armor: 'leather', armorCol: 0x141418 },
    desc: 'Black silk over shadow-leather, the garb of the Eight Fingers\' best. +6 Evasion, +5% critical chance.' });
  add('aegis_dawn', { name: 'Aegis of the Dawn', type: 'shield', slot: 'off', def: 8, eva: 2, mdef: 3, resist: { negative: 0.5 }, value: 25000, weight: 5, lvl: 26, rarity: 'rare', vis: { shield: true },
    desc: 'A sun-faced shield of orichalcum that the dead hate to look at. Half damage from negative energy, Magic Defence +3.' });
  add('quicksilver_ring', { name: 'Quicksilver Ring', type: 'acc', slot: 'acc', eva: 6, mods: { move: 1 }, value: 20000, weight: 0, lvl: 22, rarity: 'rare',
    desc: 'A ring of liquid metal that never stops moving. Neither will you: +6 Evasion, +1 Move.' });

  // ---------------------------------------------------------------- end (levels 32+)
  wpn('blightbarb_spear', 'spear', { name: 'Blightbarb Spear', dmg: [16, 28], w: { acc: 4 }, onHit: ['fester', 0.35, 3], value: 70000, lvl: 40, rarity: 'rare', vis: { weapon: 'spear', metal: 'dark' },
    desc: 'Its head is set with barbs that break off in the wound. 35% chance with every blow to make it fester for 3 turns: no regeneration, and every heal restores half. +4 accuracy.' });
  add('guardian_armor', { name: 'Guardian Armour', type: 'armor', slot: 'body', def: 30, wc: 'heavy', mods: { undying: 1 }, value: 200000, weight: 8, lvl: 32, rarity: 'legend', canon: true, grade: 'Kingdom treasure', holder: 'Gazef Stronoff', vis: { armor: 'plate', armorCol: 0x50607a },
    desc: 'From the story: one of the treasures of the Re-Estize Kingdom, all of adamantite, said to turn aside a killing blow. Gazef Stronoff wore it at the Katze Plains. Once each battle, a blow that would kill you leaves you at 1 HP.' });
  add('gauntlets_endurance', { name: 'Gauntlets of Endurance', type: 'hands', slot: 'hands', def: 4, wc: 'heavy', mods: { endless: 1 }, value: 120000, weight: 2, lvl: 30, rarity: 'legend', canon: true, grade: 'Kingdom treasure', holder: 'Gazef Stronoff',
    desc: 'From the story: one of the treasures of the Re-Estize Kingdom, worn by Gazef Stronoff at the Katze Plains. They take away fatigue: your SP refills at the start of every turn.' });
  wpn('sword_darkness', 'longsword', { name: 'Crocdabal', dmg: [14, 30], extra: ['negative', 8], mods: { atkPct: 0.1, drain: 0.1 }, value: 160000, lvl: 34, rarity: 'legend', canon: true, grade: 'Sword of Darkness', holder: 'lost since the Thirteen Heroes', vis: { weapon: 'sword', metal: 'dark' },
    desc: 'One of the four Swords of Darkness the Black Knight of the Thirteen Heroes carried (Lakyus of Blue Rose bears another, Kilineiram). The story names it and no more: its powers, and that it lay sealed in the Katze Plains, are this game\'s. +8 negative-energy damage per hit, +10% damage, 10% life drain.' });
  wpn('staff_sage', 'staff', { name: 'Staff of the Wandering Sage', dmg: [6, 12], matk: 28, mp: 40, mods: { mpPct: 0.1 }, value: 140000, lvl: 34, rarity: 'legend', vis: { weapon: 'staff', metal: 'gold' },
    desc: 'A plain-looking staff said to have walked with one of the Thirteen Heroes. Spell power +28, Max MP +40 and +10% more.' });
  add('sage_diadem', { name: 'Sage\'s Diadem', type: 'head', slot: 'head', mp: 15, matk: 4, mdef: 6, value: 90000, weight: 0, lvl: 33, rarity: 'legend',
    desc: 'A circlet of white gold with a stone that thinks. Max MP +15, Spell power +4, Magic Defence +6.' });
  add('dragonheart_ring', { name: 'Dragon-heart Ring', type: 'acc', slot: 'acc', hpPct: 0.2, resist: { fire: 0.5 }, value: 110000, weight: 0, lvl: 35, rarity: 'legend',
    desc: 'A ruby that beats. Max HP +20%, and half damage from fire.' });
  add('winged_boots', { name: 'Winged Boots', type: 'feet', slot: 'feet', def: 3, eva: 4, mods: { move: 2 }, value: 100000, weight: 0, lvl: 33, rarity: 'legend',
    desc: 'Boots with small white wings at the ankle that beat when you run. +2 Move, +4 Evasion.' });
  add('champion_belt', { name: 'Champion\'s Belt', type: 'acc', slot: 'acc', def: 3, attr: { str: 2, con: 2 }, hpPct: 0.1, value: 80000, weight: 1, lvl: 32, rarity: 'legend',
    desc: 'The gold belt of a grand champion of the arena. Strength +2, Constitution +2, Max HP +10%, Defence +3.' });

  // ---------------------------------------------------------------- knives, throwing steel and whips: all invented
  // An Assassin's daggers (Knife Work, data/abilities.js), a Ninja's shuriken and kunai (Shuriken Arts), a Beast
  // Tamer's whips (Whip Crack), beginner to end. Shops by guild rank and loot: data/treasure.js.
  wpn('cutpurse_knife', 'dagger', { name: 'Cutpurse\'s Knife', dmg: [3, 6], w: { crit: 12 }, eva: 1, value: 150, lvl: 3, vis: { weapon: 'dagger', metal: 'iron' },
    desc: 'A thin, short blade, sharp enough to part a purse string in a crowd. +12% critical chance, +1 Evasion.' });
  wpn('parrying_dagger', 'dagger', { name: 'Parrying Dagger', dmg: [4, 8], w: { crit: 10 }, def: 1, eva: 3, value: 1600, lvl: 9, rarity: 'fine', vis: { weapon: 'dagger', metal: 'steel' },
    desc: 'A broad-guarded dagger made to catch a blade and turn it. Good in either hand: +1 Defence, +3 Evasion, +10% critical chance.' });
  wpn('moonsilver_kris', 'dagger', { name: 'Moonsilver Kris', dmg: [9, 17], w: { crit: 14 }, attr: { dex: 2 }, onHit: ['bleed', 0.3, 3, 5], value: 26000, lvl: 24, rarity: 'rare', vis: { weapon: 'dagger', metal: 'mithril' },
    desc: 'A wavy mithril blade that leaves a ragged wound. Dexterity +2, +14% critical chance, and a 30% chance with every blow to make the foe bleed.' });
  wpn('nightshade_stiletto', 'dagger', { name: 'Nightshade Stiletto', dmg: [12, 22], w: { crit: 15, acc: 6 }, onHits: [['poison', 0.4, 3, 10], ['blind', 0.15, 2]], value: 90000, lvl: 34, rarity: 'rare', vis: { weapon: 'dagger', metal: 'dark' },
    desc: 'A black needle of a blade with a hollow groove of nightshade. +6 accuracy, +15% critical chance; 40% chance with every blow to poison, and 15% to blind for 2 turns.' });
  wpn('kingsbane_dirk', 'dagger', { name: 'Kingsbane Dirk', dmg: [16, 30], w: { crit: 18, critMult: 2.25 }, attr: { dex: 3 }, value: 180000, lvl: 48, rarity: 'rare', vis: { weapon: 'dagger', metal: 'adamantite' },
    desc: 'An adamantite dirk with no maker\'s mark, said to have been made for one throat. Dexterity +3, +18% critical chance, and its critical cuts deal ×2.25.' });
  wpn('shadowpetal_star', 'shuriken', { name: 'Shadowpetal Stars', dmg: [5, 10], w: { crit: 14 }, onHit: ['blind', 0.15, 1], value: 5200, lvl: 14, rarity: 'fine', vis: { weapon: 'shuriken', metal: 'dark' },
    desc: 'Blackened eight-pointed stars that vanish against the night. +14% critical chance, and a 15% chance with every throw to blind for a turn.' });
  wpn('windmill_shuriken', 'shuriken', { name: 'Windmill Shuriken', dmg: [10, 19], w: { range: 6, crit: 14 }, onHit: ['bleed', 0.25, 3, 6], value: 40000, lvl: 30, rarity: 'rare', vis: { weapon: 'shuriken', metal: 'mithril' },
    desc: 'Large four-bladed mithril stars that sail far on the wind. Reach 6 cells; +14% critical chance and a 25% chance with every throw to make the foe bleed.' });
  wpn('eclipse_star', 'shuriken', { name: 'Eclipse Stars', dmg: [16, 30], w: { range: 6, crit: 16 }, attr: { dex: 2 }, onHits: [['blind', 0.2, 2], ['bleed', 0.25, 3, 10]], value: 200000, lvl: 50, rarity: 'rare', vis: { weapon: 'shuriken', metal: 'orichalcum' },
    desc: 'Orichalcum stars with a dark ring at the heart. Dexterity +2, reach 6 cells, +16% critical chance; every throw has a 20% chance to blind for 2 turns and 25% to make the foe bleed.' });
  wpn('scout_kunai', 'kunai', { name: 'Scout\'s Kunai', dmg: [4, 8], w: { acc: 4 }, value: 700, lvl: 6, rarity: 'fine', vis: { weapon: 'kunai', metal: 'steel' },
    desc: 'A plain, well-balanced throwing knife with a cord through the ring. +4 accuracy.' });
  wpn('serpent_kunai', 'kunai', { name: 'Serpent-tongue Kunai', dmg: [8, 16], onHit: ['poison', 0.35, 3, 7], value: 21000, lvl: 22, rarity: 'rare', vis: { weapon: 'kunai', metal: 'mithril' },
    desc: 'A forked kunai, its grooves stained green. 35% chance with every throw to poison the foe.' });
  wpn('black_lotus_kunai', 'kunai', { name: 'Black Lotus Kunai', dmg: [14, 26], w: { crit: 14 }, attr: { dex: 2 }, onHits: [['bleed', 0.3, 3, 9], ['fester', 0.2, 2]], value: 95000, lvl: 42, rarity: 'rare', vis: { weapon: 'kunai', metal: 'dark' },
    desc: 'A kunai of black steel with a lotus cut through the ring. Dexterity +2, +14% critical chance; every throw has a 30% chance to make the foe bleed and 20% to make the wound fester (no regeneration, heals restore half).' });
  wpn('braided_bullwhip', 'whip', { name: 'Braided Bullwhip', dmg: [3, 7], w: { crit: 8 }, value: 800, lvl: 5, rarity: 'fine', vis: { weapon: 'whip', metal: 'wood' },
    desc: 'Twelve plaits of oxhide, tapering to a cracker that breaks the sound. Reach 2 cells; +8% critical chance.' });
  wpn('barbed_lash', 'whip', { name: 'Barbed Lash', dmg: [6, 12], onHit: ['bleed', 0.3, 3, 4], value: 6200, lvl: 16, rarity: 'fine', vis: { weapon: 'whip', metal: 'blood' },
    desc: 'A lash woven with hooked iron barbs. Reach 2 cells; a 30% chance with every blow to make the foe bleed.' });
  wpn('thornvine_whip', 'whip', { name: 'Thornvine Whip', dmg: [9, 18], onHits: [['root', 0.2, 1], ['poison', 0.25, 3, 6]], value: 25000, lvl: 26, rarity: 'rare', vis: { weapon: 'whip', metal: 'wood' },
    desc: 'A living vine from the Great Forest that a druid taught to hold a shape. Reach 2 cells; every blow has a 20% chance to root the foe for a turn and 25% to poison it.' });
  wpn('chain_whip', 'whip', { name: 'Chain Whip', dmg: [13, 24], w: { acc: 5 }, onHit: ['stun', 0.1, 1], value: 65000, lvl: 38, rarity: 'rare', vis: { weapon: 'whip', metal: 'steel' },
    desc: 'Linked steel bars on a short grip: it lands like a mace. Reach 2 cells, +5 accuracy, and a 10% chance with every blow to stun.' });
  wpn('dragonsinew_whip', 'whip', { name: 'Dragon-sinew Whip', dmg: [18, 34], w: { range: 3, crit: 10 }, extra: ['fire', 12], onHit: ['burn', 0.25, 2, 10], value: 230000, lvl: 55, rarity: 'rare', vis: { weapon: 'whip', metal: 'flame' },
    desc: 'A dragon\'s sinew, still warm. It cracks three cells away: +10% critical chance, +12 fire damage per hit, and a 25% chance with every blow to set the foe burning.' });

  // ---------------------------------------------------------------- the arenas' prizes (rpg/arena.js): all invented
  // E-Rantel's Proving Ground (beginner to early)
  add('pit_wraps', { name: 'Pit-fighter\'s Wraps', type: 'hands', slot: 'hands', def: 1, crit: 2, mods: { atkFlat: 1 }, value: 140, weight: 0, lvl: 2, rarity: 'fine',
    desc: 'Linen hand-wraps stiffened with glue and grit, the way the Proving Ground\'s regulars bind their fists. +1 attack, +2% critical chance.' });
  wpn('proving_gladius', 'shortsword', { name: 'Proving-ground Gladius', dmg: [4, 9], w: { acc: 4 }, value: 700, lvl: 5, rarity: 'fine', vis: { weapon: 'sword', metal: 'steel' },
    desc: 'A short, heavy stabbing sword from the garrison\'s old armoury, given to fighters the ring has come to know. +4 accuracy.' });
  add('victors_wreath', { name: 'Victor\'s Wreath', type: 'head', slot: 'head', def: 1, mdef: 2, attr: { cha: 1 }, value: 400, weight: 0, lvl: 3, rarity: 'fine',
    desc: 'The oak wreath of a Garrison Cup winner, bound with the city\'s colours. Charisma +1. People in E-Rantel know the face under it.' });
  add('champions_torc', { name: 'Champion\'s Torc', type: 'acc', slot: 'acc', attr: { str: 1, con: 1 }, hpPct: 0.05, value: 3000, weight: 0, lvl: 8, rarity: 'fine',
    desc: 'The bronze torc of whoever holds the Proving Ground. Strength +1, Constitution +1, Max HP +5%.' });
  // the Royal Lists (mid)
  add('tourney_shield', { name: 'Tourney Shield', type: 'shield', slot: 'off', def: 4, eva: 2, mods: { counter: 0.08 }, value: 4200, weight: 3, lvl: 12, rarity: 'fine', vis: { shield: true },
    desc: 'A heater shield painted with the arms of the lists, its face scored by a hundred lances. +2 Evasion, and an 8% chance to strike back at anyone who attacks you within reach of your weapon, hit or dodged.' });
  add('jousting_helm', { name: 'Frog-mouth Helm', type: 'head', slot: 'head', def: 4, acc: 3, wc: 'heavy', mods: { immune: ['blind'] }, value: 4800, weight: 3, lvl: 13, rarity: 'fine', vis: { helm: 'greathelm' },
    desc: 'A jousting helm with a narrow sight that keeps out splinters, dust and worse. +3 accuracy; cannot be blinded.' });
  add('royal_tabard', { name: 'Royal Tabard', type: 'cloak', slot: 'cloak', def: 1, mdef: 3, attr: { cha: 2 }, mods: { immune: ['fear'] }, value: 6500, weight: 0, lvl: 16, rarity: 'fine',
    desc: 'A tabard in the Kingdom\'s red, given to fighters the lists have honoured. Charisma +2; nobody who wears it in front of a crowd can be frightened.' });
  wpn('kings_champion_sword', 'longsword', { name: 'Sword of the King\'s Champion', dmg: [9, 16], w: { crit: 9 }, mods: { atkPct: 0.06 }, value: 15000, lvl: 18, rarity: 'fine', vis: { weapon: 'sword', metal: 'mithril' },
    desc: 'The prize of the King\'s Tournament: a mithril longsword with the royal crown on its pommel. +6% attack, and +9% critical chance where a common longsword has +5%.' });
  add('champion_spurs', { name: 'Champion\'s Spurs', type: 'feet', slot: 'feet', def: 2, eva: 4, mods: { move: 1 }, value: 12000, weight: 1, lvl: 18, rarity: 'fine',
    desc: 'Gilded spurs on riding boots, the sign of the champion of the Royal Lists. +1 Move, +4 Evasion.' });
  // the Imperial Arena (late)
  wpn('imperial_gladius', 'shortsword', { name: 'Imperial Gladius', dmg: [11, 19], w: { crit: 11 }, mods: { atkPct: 0.08 }, value: 26000, lvl: 22, rarity: 'fine', vis: { weapon: 'sword', metal: 'orichalcum' },
    desc: 'An orichalcum short sword of the kind the Emperor gives his arena\'s favourites. +8% attack, and +11% critical chance where a common short sword has +5%.' });
  wpn('retiarius_trident', 'spear', { name: 'Net-fighter\'s Trident', dmg: [12, 22], onHit: ['root', 0.2, 1], value: 28000, lvl: 24, rarity: 'fine', vis: { weapon: 'spear', metal: 'orichalcum' },
    desc: 'A trident with a weighted net folded at its butt, which a quick fighter throws over a foe\'s legs: a 20% chance with every blow to root them for a turn.' });
  add('laurel_crown', { name: 'Emperor\'s Laurel', type: 'head', slot: 'head', def: 2, mdef: 5, attr: { str: 1, dex: 1, cha: 2 }, value: 40000, weight: 0, lvl: 26, rarity: 'legend',
    desc: 'A crown of gold laurel leaves from the Emperor\'s own hand, the prize of the Emperor\'s Games. Strength +1, Dexterity +1, Charisma +2.' });

  // ---------------------------------------------------------------- a Bard's gear, beginner to end: all invented
  // A Bard is a support: everything here (bard: true) is worn for Presence (pres: what every song is sung with and
  // what a Bard's odds rest on, rpg/combat.js landOdds) and for what it does for the songs, never for a fight.
  // Anyone can wear it, and a Bard can wear anything else (the owner's, #473). Defence, Magic Defence and Evasion
  // stay low: a little below the plain clothes of the same level.
  // Instruments are a Bard's weapons, always two-handed, struck with Charisma (character.js derived), and weak to strike with: a little better each tier, and even
  // the best of them, untempered, does less than a plain wooden club (3-6). Tempering at a smith adds its little, as to
  // any weapon, and so do affixes, which count twice on them as on every two-handed weapon (#474). Each family has its own battle trait (rpg/traits.js): strings Encore (a song back a turn
  // sooner), pipes and flutes Carrying Note (an aimed song reaches a cell further), drums Resonance (a song's ills on
  // a foe last a turn longer), harps Harmony (healing songs and song regeneration 30% stronger); none of them touches
  // sleep, charm, stun or fear. Where each is found: data/treasure.js (the Golden Pavilion in E-Rantel keeps a
  // musicians' gallery; the clothier, the general store and some hoards).
  const bard = (id, o) => add(id, { bard: true, ...o });
  const INSTRUMENT = { name: 'Instrument', dmg: [1, 3], range: 1, cls: 'simple', dtype: 'blunt', two: true, weight: 2, price: 0 };
  // look: what the hand holds (render: lute, fiddle, pipes, flute, tambourine, drum, lyre, harp); tone: its wood or metal
  // Most are swung or beaten in melee (a lute by its neck like a club, a flute like a stick, a drum with its stick).
  // Those too unwieldy to swing, the lyre, the harps and the great war drum, are played where you stand, and their
  // note strikes from a few cells away (SONG: ranged, sonic). Just as weak either way.
  const SONG = { ranged: true, range: 3, dtype: 'sonic' };
  if (OVERHAUL) Object.assign(INSTRUMENT, SONG, { both: true }); // every one of them up close or at range, and sound either way
  const instr = (id, look, tone, dmg, { w, ...o }) => bard(id, { type: 'weapon', slot: 'main', kind: 'instrument', instrument: true, weapon: { ...INSTRUMENT, vis: look, ...(w || {}) }, dmg, weight: 2, vis: { weapon: look, metal: tone }, ...o });

  // strings: Encore (the fiddle is a plain one)
  instr('lute', 'lute', 'wood', [1, 3], { name: 'Lute', pres: 3, value: 90, lvl: 1,
    desc: 'A pear-bodied lute of spruce and maple. A bard sings better with one: Presence +3. Two hands to play, and swung by the neck it makes a poor club.' });
  instr('tavern_fiddle', 'fiddle', 'wood', [1, 3], { name: 'Tavern Fiddle', pres: 4, value: 260, lvl: 5,
    desc: 'A scuffed fiddle and a bow with half its hair, the voice of every taproom dance. Presence +4. (Strings, but a plain one: no Encore.)' });
  instr('lute_fine', 'lute', 'fine', [1, 4], { name: 'Imperial Concert Lute', pres: 6, value: 900, lvl: 8, rarity: 'fine',
    desc: 'A lute from an Arwintar luthier, inlaid with mother-of-pearl, whose voice carries over a battlefield. Presence +6.' });
  instr('cittern_wayfarer', 'lute', 'wood', [2, 4], { name: 'Wayfarer\'s Cittern', pres: 9, mods: { traits: ['encore'] }, value: 7200, lvl: 14, rarity: 'fine',
    desc: 'A small, bright-voiced cittern of the road, quick to tune and hard to break. Presence +9, and Encore: a song that does not put a foe to sleep, charm, stun or frighten it comes back a turn sooner.' });
  instr('lute_moonwood', 'lute', 'moon', [2, 5], { name: 'Moonwood Lute', pres: 13, mods: { traits: ['encore'], presPct: 0.05 }, value: 30000, lvl: 24, rarity: 'rare',
    desc: 'A lute of pale wood from trees that grow only where moonlight falls on water. Its notes hang in the air after the string is still. Presence +13 and 5% more, and Encore.' });
  instr('swansong_lute', 'lute', 'black', [2, 6], { name: 'Swansong Lute', pres: 18, mods: { traits: ['encore'], presPct: 0.1, immune: ['silence'] }, value: 125000, lvl: 34, rarity: 'legend',
    desc: 'A black lute with a single white string among the gut ones, which nobody has ever heard break. Presence +18 and 10% more, Encore, and nothing can Silence you while you play it.' });
  // pipes and flutes: Carrying Note
  instr('shepherd_pipes', 'pipes', 'reed', [1, 2], { name: 'Shepherd\'s Pipes', pres: 2, mods: { traits: ['carry'] }, value: 45, lvl: 1,
    desc: 'Seven reeds of different lengths bound with twine. A thin, bright sound that carries across a valley: Presence +2, and Carrying Note (a song you aim reaches 1 cell further).' });
  instr('silver_flute', 'flute', 'silver', [1, 4], { name: 'Silver Flute', pres: 6, mods: { traits: ['carry'] }, value: 2600, lvl: 10, rarity: 'fine',
    desc: 'A transverse flute of silver with keys of brass, made in the Empire. Presence +6, and Carrying Note.' });
  instr('windsinger_flute', 'flute', 'bone', [2, 5], { name: 'Windsinger Flute', pres: 12, mods: { traits: ['carry'], presPct: 0.05 }, value: 29000, lvl: 26, rarity: 'rare',
    desc: 'A long flute of pale bone with holes no human hand bored. Played on a hill, the wind takes up the tune and carries it on. Presence +12 and 5% more, and Carrying Note.' });
  // drums: Resonance
  instr('tambourine', 'tambourine', 'wood', [1, 3], { name: 'Tambourine', pres: 2, mods: { traits: ['resonance'] }, value: 70, lvl: 3,
    desc: 'A hoop of goatskin with brass jingles, shaken and struck on the hip. Presence +2, and Resonance (the debuffs your songs put on a foe last 1 turn longer).' });
  instr('tabor', 'drum', 'wood', [2, 4], { name: 'Tabor and Stick', pres: 7, mods: { traits: ['resonance'] }, value: 4200, lvl: 12, rarity: 'fine',
    desc: 'A small drum hung from the shoulder and beaten with a stick, which does for a foe\'s head as well. Soldiers fall into step with it: Presence +7, and Resonance.' });
  instr('thunderskin_drum', 'wardrum', 'storm', [3, 5], { w: SONG, name: 'Thunderskin Drum', pres: 12, mods: { traits: ['resonance'], presPct: 0.05 }, value: 34000, lvl: 28, rarity: 'rare',
    desc: 'A war drum headed with the hide of something that lived in storms, too big to swing: you beat it where you stand, and every beat lands in a foe\'s chest 3 cells away. Presence +12 and 5% more, and Resonance.' });
  // harps: Harmony
  instr('lyre', 'lyre', 'wood', [1, 3], { w: SONG, name: 'Lyre', pres: 4, mods: { traits: ['harmony'] }, value: 420, lvl: 6,
    desc: 'A small lyre of horn and boxwood, the oldest of the healing instruments: strings that would snap on a skull, so its note does the striking, 3 cells away. Presence +4, and Harmony (healing songs heal 30% more; song regeneration 30% stronger).' });
  instr('travelling_harp', 'harp', 'wood', [2, 4], { w: { ...SONG, range: 4 }, name: 'Travelling Harp', pres: 9, mods: { traits: ['harmony'] }, value: 9800, lvl: 16, rarity: 'fine',
    desc: 'A knee harp of maple strung with silver wire. Nobody swings a harp: you play it where you stand, and its note strikes 4 cells away. Presence +9, and Harmony.' });
  instr('starstrung_harp', 'harp', 'star', [2, 6], { w: { ...SONG, range: 4 }, name: 'Star-strung Harp', pres: 17, mods: { traits: ['harmony'], presPct: 0.1 }, value: 120000, lvl: 32, rarity: 'legend',
    desc: 'A harp whose strings glow faintly in the dark, like the stars they are said to be drawn from. Wounds close while it plays, and its note strikes 4 cells away. Presence +17 and 10% more, and Harmony.' });

  // clothes for the stage, every slot: Presence first, a little protection at most
  bard('minstrel_doublet', { name: 'Minstrel\'s Doublet', type: 'armor', slot: 'body', def: 1, wc: 'cloth', pres: 2, value: 140, weight: 1, lvl: 1, vis: { armor: 'fine', armorCol: 0x7a2a3a },
    desc: 'Quilted wine-red wool with slashed sleeves, cut to leave the arms free for the strings. Presence +2.' });
  bard('slashed_silks', { name: 'Slashed Silks', type: 'armor', slot: 'body', def: 1, wc: 'cloth', pres: 3, attr: { cha: 1 }, value: 900, weight: 1, lvl: 6, rarity: 'fine', silk: true, vis: { armor: 'fine', armorCol: 0x8a1a4a },
    desc: 'A silk shirt and puffed breeches slashed to show a second colour underneath, the height of fashion in the capital. Charisma +1, Presence +3.' });
  bard('troupe_coat', { name: 'Troupe-master\'s Coat', type: 'armor', slot: 'body', def: 2, wc: 'cloth', mdef: 1, pres: 5, value: 4600, weight: 1, lvl: 12, rarity: 'fine', vis: { armor: 'fine', armorCol: 0x2a3a6a },
    desc: 'A long blue coat with brass buttons: the coat of someone who leads a company of players from town to town. Presence +5, Magic Defence +1.' });
  bard('court_livery', { name: 'Court Minstrel\'s Livery', type: 'armor', slot: 'body', def: 3, wc: 'cloth', mdef: 1, pres: 7, attr: { cha: 1 }, value: 21000, weight: 1, lvl: 20, rarity: 'rare', silk: true, vis: { armor: 'fine', armorCol: 0x1a3a7a },
    desc: 'Damask in a great house\'s colours with gold braid at the cuffs, given to the musician a lord keeps. Charisma +1, Presence +7.' });
  bard('maestro_regalia', { name: 'Maestro\'s Regalia', type: 'armor', slot: 'body', def: 4, wc: 'cloth', mdef: 2, pres: 10, attr: { cha: 2 }, value: 110000, weight: 1, lvl: 32, rarity: 'legend', vis: { armor: 'fine', armorCol: 0x3a1a4a },
    desc: 'Purple and black brocade: what a singer wears who has played before kings and been paid in land. Charisma +2, Presence +10.' });
  bard('feathered_cap', { name: 'Feathered Cap', type: 'head', slot: 'head', pres: 2, attr: { cha: 1 }, value: 520, weight: 0, lvl: 4, rarity: 'fine',
    desc: 'A soft cap with a long pheasant feather, worn at an angle. People look twice: Charisma +1, Presence +2.' });
  bard('plumed_hat', { name: 'Plumed Velvet Hat', type: 'head', slot: 'head', mdef: 1, pres: 4, attr: { cha: 1 }, value: 3200, weight: 0, lvl: 14, rarity: 'fine',
    desc: 'A wide hat of plum velvet with an ostrich plume that sweeps the floor when you bow. Charisma +1, Presence +4.' });
  bard('velvet_masque', { name: 'Velvet Masque', type: 'head', slot: 'head', mdef: 1, pres: 5, mods: { immune: ['charm'] }, value: 24000, weight: 0, lvl: 22, rarity: 'rare',
    desc: 'A half-mask of black velvet stitched with silver thread, from the masked balls of the great houses. Behind it nobody can work on you: you cannot be Charmed. Presence +5.' });
  bard('golden_voice_circlet', { name: 'Circlet of the Golden Voice', type: 'head', slot: 'head', mdef: 2, pres: 8, attr: { cha: 2 }, mods: { presPct: 0.05 }, value: 115000, weight: 0, lvl: 34, rarity: 'legend',
    desc: 'A thin circlet of gold that hums when you sing, as if it were singing too. Charisma +2, Presence +8 and 5% more.' });
  bard('motley_cloak', { name: 'Patchwork Motley Cloak', type: 'cloak', slot: 'cloak', def: 1, pres: 1, value: 90, weight: 1, lvl: 1,
    desc: 'A cloak of a hundred bright patches, each, its owner will tell you, from a town where they played. Presence +1.' });
  bard('performers_cape', { name: 'Performer\'s Half-cape', type: 'cloak', slot: 'cloak', pres: 4, mods: { immune: ['silence'] }, value: 9500, weight: 0, lvl: 16, rarity: 'fine',
    desc: 'A short cape lined in gold silk, thrown back from one shoulder. Something in the weave keeps the voice clear: you cannot be Silenced. Presence +4.' });
  bard('peacock_mantle', { name: 'Peacock Mantle', type: 'cloak', slot: 'cloak', mdef: 1, eva: 1, pres: 6, attr: { cha: 1 }, value: 33000, weight: 0, lvl: 28, rarity: 'rare',
    desc: 'A mantle of green and blue silk sewn all over with peacock eyes, which seem to look back at whoever looks at you. Charisma +1, Presence +6.' });
  bard('kid_gloves', { name: 'Kid-leather Gloves', type: 'hands', slot: 'hands', pres: 2, value: 380, weight: 0, lvl: 6,
    desc: 'Gloves so thin you can feel a string through them, dyed saffron. Presence +2.' });
  bard('virtuoso_gloves', { name: 'Virtuoso\'s Silk Gloves', type: 'hands', slot: 'hands', pres: 4, attr: { cha: 1 }, value: 22000, weight: 0, lvl: 24, rarity: 'rare',
    desc: 'Fingerless gloves of black silk with pearl buttons at the wrist. Hands that never miss a note: Charisma +1, Presence +4.' });
  bard('dancing_shoes', { name: 'Buckled Dancing Shoes', type: 'feet', slot: 'feet', eva: 1, pres: 1, value: 650, weight: 0, lvl: 8, rarity: 'fine',
    desc: 'Red-heeled shoes with silver buckles, made for a reel on a tavern table. Presence +1, +1 Evasion.' });
  bard('stage_boots', { name: 'Velvet Stage Boots', type: 'feet', slot: 'feet', eva: 2, pres: 3, mods: { move: 1 }, value: 26000, weight: 0, lvl: 26, rarity: 'rare',
    desc: 'Soft boots of midnight velvet, turned down at the knee, that never squeak on a stage. +1 Move, so you can reach whoever needs your song. Presence +3.' });

  // trinkets for the two accessory slots
  bard('troubadour_ring', { name: 'Troubadour\'s Ring', type: 'acc', slot: 'acc', pres: 2, value: 120, weight: 0, lvl: 2,
    desc: 'A brass ring engraved with a line of music, given by a teacher to a pupil who can finally play it. Presence +2.' });
  bard('songbird_brooch', { name: 'Songbird Brooch', type: 'acc', slot: 'acc', pres: 3, value: 1400, weight: 0, lvl: 8, rarity: 'fine',
    desc: 'A silver lark pinned at the collar, its beak open in mid-song. Presence +3.' });
  bard('chorus_locket', { name: 'Chorister\'s Locket', type: 'acc', slot: 'acc', pres: 5, value: 8800, weight: 0, lvl: 15, rarity: 'fine',
    desc: 'A locket holding a page of a choir book so old the notes have no names. Presence +5.' });
  bard('muse_pendant', { name: 'Pendant of the Muse', type: 'acc', slot: 'acc', pres: 7, attr: { cha: 1 }, value: 23000, weight: 0, lvl: 22, rarity: 'rare',
    desc: 'A pendant of blue glass with a face in it that seems to listen. Charisma +1, Presence +7.' });
  bard('tuning_charm', { name: 'Tuning-fork Charm', type: 'acc', slot: 'acc', pres: 6, mods: { immune: ['sleep'] }, value: 27000, weight: 0, lvl: 26, rarity: 'rare',
    desc: 'A little silver tuning fork on a chain that rings on its own when you start to nod: you cannot be put to Sleep. Presence +6.' });
  bard('virtuoso_signet', { name: 'Signet of the Virtuoso', type: 'acc', slot: 'acc', pres: 9, attr: { cha: 2 }, mods: { presPct: 0.05 }, value: 105000, weight: 0, lvl: 33, rarity: 'legend',
    desc: 'A gold signet cut with a lyre, sealed on the letters of the greatest players of the age. Charisma +2, Presence +9 and 5% more.' });
  if (OVERHAUL) defineNewGear(wpn, add); // the class overhaul's eight new kinds, and the stones of the Great Work (data/newgear.js)
}
