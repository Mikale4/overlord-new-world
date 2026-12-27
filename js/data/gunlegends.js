// The Legends and World weapons of the six kinds of gun that joined the musket and the pistol (data/guns.js): three
// Legends and one World weapon of each, the powers of the World weapons, the level-90 guardians who keep them, where
// those stand, and what they are like. Taken in by data/legends.js, data/abilities.js and data/bosses.js beside the
// overhaul's own (data/newlegends.js); the guardians' rules are rpg/gunrules.js, their games game/guardtalk.js, and the
// weapons' models render/legend_guns.js. All of it is this game's own.
import { GUN_RATIO } from './guns.js';

export const GUN_LEGEND_KINDS = Object.keys(GUN_RATIO);
// [kind, tier, id, name, { metal, w: weapon overrides, extra, onHits, mods, grants }, desc] (data/legends.js SPECS)
export const GUN_SPECS = [
  // ---------------------------------------------------------------- revolver: a critical hit fires again
  ['revolver', 'A', 'small_blind', 'Small Blind', { metal: 'steel', w: { crit: 12 } },
    'A worn blue revolver with green baize glued inside the grip. It was put on the table one night because there was nothing else left to put there.'],
  ['revolver', 'B', 'cold_deck', 'The Cold Deck', { metal: 'cold', w: { crit: 11 }, extra: ['cold', 11], onHits: [['slow', 0.3, 2]] },
    'A pale revolver with frost in its flutes. Every chamber was loaded in the right order before anybody sat down.'],
  ['revolver', 'C', 'table_stakes', 'Table Stakes', { metal: 'gold', w: { crit: 15 }, extra: ['negative', 10], mods: { critDmg: 0.4, killHeal: 0.08 } },
    'A black revolver with a gold cylinder and a suit of cards let into the grip. You may only lose what you brought to the table, which is not as kind as it sounds.'],
  ['revolver', 'W', 'seventh_chamber', 'The Seventh Chamber', { metal: 'star', w: { crit: 22, critMult: 2.4 }, extra: ['arcane', 13], mods: { ignoreDef: 0.25, critDmg: 0.45 }, grants: ['seventh_chamber_fan'] },
    'A revolver with six chambers. Count them. It fires seven times.'],
  // ---------------------------------------------------------------- shotgun: the shot spreads, and hits hardest up close
  ['shotgun', 'A', 'get_off_my_land', 'Get Off My Land', { metal: 'iron', mods: { counter: 0.15 } },
    'A farmer\'s double gun with a mended stock. It has seen off wolves, bandits, two tax collectors and a baron.'],
  ['shotgun', 'B', 'dragons_cough', 'Dragon\'s Cough', { metal: 'flame', extra: ['fire', 12], onHits: [['burn', 0.4, 3, 12]] },
    'Two red barrels cast with scales, and scorched for a hand\'s breadth back from the mouth. It clears its throat before it fires.'],
  ['shotgun', 'C', 'wake_neighbours', 'Wake the Neighbours', { metal: 'mithril', extra: ['sonic', 13], onHits: [['stun', 0.15, 1]], mods: { atkPct: 0.12 } },
    'A white double gun whose barrels open like trumpets. The next village keeps a bell to ring back at it.'],
  ['shotgun', 'W', 'threshold', 'The Threshold', { metal: 'dark', extra: ['negative', 14], mods: { atkPct: 0.16, counter: 0.15, fort: 10 }, grants: ['threshold_stand'] },
    'A door was taken off its hinges to make the stock, and there is still a keyhole in it. As long as somebody stands behind this, nobody comes in.'],
  // ---------------------------------------------------------------- rifle: one long shot
  ['rifle', 'A', 'patience', 'Patience', { metal: 'steel', w: { acc: 10 } },
    'A plain long rifle with a hundred and four small notches cut under the barrel. They are not kills. They are winters.'],
  ['rifle', 'B', 'frostbite_mile', 'Frostbite Mile', { metal: 'cold', extra: ['cold', 13], onHits: [['slow', 0.4, 2], ['wet', 0.3, 2]] },
    'A rifle of white wood and blue steel that is only ever carried in gloves. What it hits is cold before it hears the shot.'],
  ['rifle', 'C', 'antler_and_brass', 'Antler and Brass', { metal: 'gold', w: { crit: 12, range: 9 }, mods: { ignoreDef: 0.2, critDmg: 0.35, bane: { beast: 0.25, human: 0.15 } } },
    'A hunting rifle stocked in antler, with a scene of the chase engraved along the brass. Look closely: the stag has the rifle.'],
  ['rifle', 'W', 'thousand_yard_silence', 'Thousand-Yard Silence', { metal: 'mithril', w: { crit: 16, critMult: 3, range: 10, acc: 10 }, extra: ['arcane', 14], mods: { ignoreDef: 0.3 }, grants: ['thousand_yard_shot'] },
    'A rifle so long that it has two sights, one for the target and one for the weather. When it fires there is no sound at all, and then there is a great deal less of something, a long way off.'],
  // ---------------------------------------------------------------- repeater: two shots an attack
  ['repeater', 'A', 'word_in_edgeways', 'A Word in Edgeways', { metal: 'steel', w: { acc: 8 }, mods: { atkPct: 0.05 } },
    'A lever gun with a very narrow receiver and a very quick action. It belonged to the quietest of nine sisters.'],
  ['repeater', 'B', 'nettlebed', 'Nettlebed', { metal: 'orichalcum', onHits: [['poison', 0.45, 3, 10], ['bleed', 0.25, 2, 8]] },
    'A repeater with green brass fittings cut into leaves, all of them toothed. One shot from it is nothing much. Nobody has ever been shot by it once.'],
  ['repeater', 'C', 'final_offer', 'Final Offer', { metal: 'gold', extra: ['holy', 11], onHits: [['def_down', 0.3, 2, 0.2]], mods: { atkPct: 0.12 } },
    'A gilt lever gun with a gavel for a hammer. Going once. Going twice.'],
  ['repeater', 'W', 'another_thing', 'And Another Thing', { metal: 'star', w: { acc: 8, crit: 10, range: 6 }, extra: ['lightning', 13], mods: { atkPct: 0.16 }, grants: ['another_thing_rant'] },
    'A repeater that has never been emptied. Each shot reminds it of something else that it had been meaning to say.'],
  // ---------------------------------------------------------------- assault rifle: three shots an attack
  ['assault_rifle', 'A', 'at_ease', 'At Ease', { metal: 'steel', mods: { regen: 0.02 } },
    'A grey rifle, very clean, with a strap worn soft. It has stood in the corner of a guardhouse for so long that it has forgotten what it was so worried about.'],
  ['assault_rifle', 'B', 'storm_drill', 'Storm Drill', { metal: 'mithril', extra: ['lightning', 12], onHits: [['stun', 0.08, 1]] },
    'A rifle with a coil of copper wound round the barrel. On wet days it hums, and nobody will stand next to whoever is carrying it.'],
  ['assault_rifle', 'C', 'nobodys_orders', 'Nobody\'s Orders', { metal: 'dark', w: { crit: 9 }, onHits: [['blind', 0.2, 2]], mods: { ignoreDef: 0.2, atkPct: 0.1 } },
    'A black rifle with the maker\'s mark, the regiment\'s number and the owner\'s name all filed off. It does as it likes.'],
  ['assault_rifle', 'W', 'last_order', 'The Last Order', { metal: 'adamantite', w: { acc: 8, range: 7 }, extra: ['fire', 13], mods: { atkPct: 0.18, regen: 0.03 }, grants: ['last_order_fire'] },
    'A rifle issued to the last sentry of a war that is over. Along the barrel, in very small letters, is the whole of her orders: Hold until relieved.'],
  // ---------------------------------------------------------------- hand cannon: the blast catches the ones beside it
  ['hand_cannon', 'A', 'cooks_revenge', 'The Cook\'s Revenge', { metal: 'iron', mods: { atkPct: 0.06 }, onHits: [['burn', 0.25, 2, 8]] },
    'A ship\'s stewpot, bored through and given a handle. The crew had said something about the stew.'],
  ['hand_cannon', 'B', 'icebreaker', 'The Icebreaker', { metal: 'cold', extra: ['cold', 14], onHits: [['slow', 0.4, 2]] },
    'A stubby white cannon with a ram\'s head for a mouth, off the prow of a ship that went north. It is very good at parties, once.'],
  ['hand_cannon', 'C', 'nine_at_once', 'Nine at Once', { metal: 'gold', w: { crit: 6 }, extra: ['sonic', 12], onHits: [['stun', 0.2, 1]], mods: { atkPct: 0.12 } },
    'A brass cannon with a ring of little pins engraved round its mouth, all of them falling. Its balls are perfectly round, and somebody has polished them.'],
  ['hand_cannon', 'W', 'full_stop', 'The Full Stop', { metal: 'star', extra: ['arcane', 16], mods: { atkPct: 0.2, ignoreDef: 0.2, fort: 10 }, grants: ['full_stop_shot'] },
    'A short black cannon that fires a ball blacker than it is. Whatever was being said when it goes off, that was the end of it.'],
];

// The World weapons' powers (data/legends.js LEGEND_ABILITIES)
export const GUN_LEGEND_ABILITIES = {
  seventh_chamber_fan: { name: 'Count Them', kind: 'ranged', school: 'martial', item: 'seventh_chamber', sp: 20, cd: 4, range: 7, hits: 7, power: 0.38, critBonus: 10, dtype: 'weapon', target: 'enemy',
    desc: 'The Seventh Chamber. Empty six chambers seven times over at a foe within 7 cells: seven shots, each rolled on its own for 38% weapon damage (266% if all land) with +10% critical chance.' },
  threshold_stand: { name: 'Nobody Comes In', kind: 'ranged', school: 'martial', item: 'threshold', sp: 20, cd: 4, target: 'self', range: 0, aoe: 2, power: 1.7, push: 2, dtype: 'negative', status: [['stun', 0.3, 1]], selfStatus: [['def_up', 1, 2, 0.3]],
    desc: 'The Threshold. Both barrels, and then round the other way: every foe within 2 cells takes 170% weapon damage as negative damage, those right beside you are thrown back 2 cells, and each has a 30% chance to be Stunned for 1 turn. Your Defence rises by 30% for 2 turns.' },
  thousand_yard_shot: { name: 'Quiet, Please', kind: 'ranged', school: 'martial', item: 'thousand_yard_silence', sp: 20, cd: 5, range: 14, power: 3.0, critBonus: 20, ignoreDef: 0.6, dtype: 'weapon', target: 'enemy', status: [['silence', 0.6, 2]],
    desc: 'Thousand-Yard Silence. One shot at a foe up to 14 cells away for 300% weapon damage with +20% critical chance, ignoring 60% of their defence, and a 60% chance to Silence them for 2 turns.' },
  another_thing_rant: { name: 'While We Are on the Subject', kind: 'ranged', school: 'martial', item: 'another_thing', sp: 20, cd: 4, range: 8, hits: 6, power: 0.44, dtype: 'lightning', target: 'enemy', status: [['def_down', 0.5, 2, 0.25]],
    desc: 'And Another Thing. Six shots at a foe within 8 cells, each rolled on its own for 44% weapon damage as lightning damage (264% if all land), and a 50% chance to lower their Defence by 25% for 2 turns.' },
  last_order_fire: { name: 'Hold Until Relieved', kind: 'ranged', school: 'martial', item: 'last_order', sp: 22, cd: 4, range: 8, aoe: 2, hits: 3, power: 0.62, dtype: 'fire', target: 'enemy', status: [['atk_down', 0.4, 2, 0.2]],
    desc: 'The Last Order. Keep the trigger down across a foe within 8 cells and every foe within 2 cells of it: each is hit three times, each shot rolled on its own for 62% weapon damage as fire damage (186% if all land), with a 40% chance to deal 20% less damage for 2 turns.' },
  full_stop_shot: { name: 'And That Was That', kind: 'ranged', school: 'martial', item: 'full_stop', sp: 24, cd: 5, range: 5, aoe: 2, power: 2.2, dtype: 'blunt', target: 'enemy', status: [['stun', 0.4, 1]],
    desc: 'The Full Stop. A ball of nothing at all, at a foe within 5 cells: they and every foe within 2 cells of them take 220% weapon damage as blunt damage, with a 40% chance to be Stunned for 1 turn.' },
};
// blows of the guardians' own (data/abilities.js)
export const GUN_GUARD_ABILITIES = {
  marked_card: { name: 'Marked Card', kind: 'ranged', school: 'martial', sp: 6, cd: 2, range: 7, power: 1.35, critBonus: 15, dtype: 'pierce', target: 'enemy', status: [['bleed', 0.4, 2, 12]], desc: 'The Even Man\'s. A shot through the corner of a playing card, and through you: a foe within 7 cells takes 135% weapon damage with +15% critical chance and a 40% chance to Bleed for 2 turns.' },
  shown_out: { name: 'Shown Out', kind: 'melee', school: 'martial', sp: 6, cd: 2, range: 1, power: 1.5, push: 3, dtype: 'blunt', target: 'enemy', desc: 'The Doorkeeper\'s. By the collar and the belt: an adjacent foe takes 150% weapon damage as blunt damage and is thrown back 3 cells.' },
  heart_shot: { name: 'Heart Shot', kind: 'ranged', school: 'martial', sp: 10, cd: 3, range: 10, power: 1.8, ignoreDef: 0.3, dtype: 'pierce', target: 'enemy', desc: 'The Hart Royal\'s. One foe within 10 cells takes 180% weapon damage, ignoring 30% of their defence.' },
  sold: { name: 'Sold!', kind: 'ranged', school: 'martial', sp: 8, cd: 2, range: 6, hits: 3, power: 0.55, dtype: 'pierce', target: 'enemy', status: [['def_down', 0.4, 2, 0.2]], desc: 'The Rapid Auctioneer\'s. Three shots at a foe within 6 cells, each rolled on its own for 55% weapon damage (165% if all land), with a 40% chance to lower their Defence by 20% for 2 turns.' },
  dry_fire: { name: 'Fix Bayonet', kind: 'melee', school: 'martial', sp: 6, cd: 1, range: 1, power: 1.4, dtype: 'pierce', target: 'enemy', status: [['bleed', 0.4, 2, 12]], desc: 'The Turning Sentry\'s. An adjacent foe takes 140% weapon damage as piercing damage with a 40% chance to Bleed for 2 turns.' },
  picks_up_a_pin: { name: 'Pick Up the Pins', kind: 'melee', school: 'martial', sp: 8, cd: 3, target: 'self', aoe: 1, power: 1.4, push: 2, dtype: 'blunt', desc: 'Mother Ninepins\'. Everyone standing next to her takes 140% weapon damage as blunt damage and is swept back 2 cells.' },
};

// The guardians (data/legends.js RELIC_MONSTERS). G is that file's own shape for one.
const NOFEEL = ['fear', 'charm', 'sleep', 'poison', 'bleed'];
export const gunGuardians = (G) => ({
  even_man: G('The Man Who Broke Even', 'soldier', { race: 'ghost', sex: 'm', armor: 'fine', armorCol: 0x1c4a38, shirt: 0xf4efe2, pants: 0x1a1a22, hair: 0xd8dce4, hairStyle: 3, helm: 'none', weapon: 'revolver', metal: 'gold', sig: 'table_stakes', shield: false, scale: 1.5, worn: [['lapels', 0x5a1020, 0xf4efe2, 0xf0d070], ['skirts', 0x1c4a38, 0x5a1020, 15, 0.8, 0.1], ['legs', 0x1a1a22], ['hat', 0x16161e, { brim: 3, tall: 9, trim: 0x7a1424 }], ['glove', 0xf4efe2, { h: 4 }], ['monocle', 0xf0d070, 1], ['hang', 'coins', 5], ['boot', 0x141418, { h: 5 }]] }, ['undead'],
    { hp: 8.2, atk: 2.9, def: 1.9, eva: 24, move: 5, ranged: 6, abilities: ['attack', 'marked_card', 'seventh_chamber_fan', 'called_shot', 'evasion'], dtype: 'pierce', resist: { holy: 1.5, negative: 0.5, poison: 0 }, immune: NOFEEL },
    'A gambler\'s ghost with beautiful manners. He played for his life at a table that stood on this spot, and it came out exactly level, so he has been able neither to leave nor to stay. He keeps the Seventh Chamber.'),
  nowhere_doorkeeper: G('The Doorkeeper of Nowhere', 'soldier', { race: 'troll', sex: 'm', armor: 'fine', armorCol: 0x17161e, shirt: 0xf8f6f0, pants: 0x17161e, skin: 0x7a8478, hairStyle: 12, helm: 'none', weapon: 'shotgun', metal: 'mithril', sig: 'wake_neighbours', shield: false, build: 'heavy', scale: 2.0, worn: [['lapels', 0x2e2c3a, 0xf8f6f0, 0xd4a84a], ['skirts', 0x17161e, 0x6a1a2a, 16, 0.75, 0.08], ['legs', 0x17161e, 0xd4a84a], ['epaulettes', 0xd4a84a], ['hat', 0x17161e, { brim: 2.4, tall: 5, trim: 0xd4a84a }], ['glove', 0xf8f6f0, { h: 5 }], ['hang', 'scroll', 5, 0x6a1a2a], ['boot', 0x0e0e12, { h: 6 }]] }, ['humanoid', 'demihuman'],
    { hp: 9.8, atk: 3.0, def: 2.5, eva: -5, move: 3, ranged: 3, abilities: ['attack', 'shown_out', 'threshold_stand', 'giant_stomp', 'iron_skin'], dtype: 'blunt', resist: { negative: 0.5, blunt: 0.75 } },
    'A troll in a very good coat, standing in front of a door. There is no wall on either side of it and nothing behind it. You are not on the list. He keeps the Threshold.'),
  hart_royal: G('The Hart Royal', 'bafolk_chief', { armor: 'hide', armorCol: 0x3a4a24, shirt: 0xd8c8a0, pants: 0x4a3a24, cape: 0x6a2a18, skin: 0x8a5a34, horns: 'antlers', weapon: 'rifle', metal: 'gold', sig: 'antler_and_brass', shield: false, scale: 1.75, worn: [['mantle', 0x5a6a34, 0xd4a84a, 0.9], ['belt', 0x3a2414, 0xd4a84a, [['pouch', -3, 0x6a4a2a]]], ['hang', 'knife', 5], ['boot', 0x3a2414, { h: 11, cuff: 0x8a6a40 }], ['strap', 0x4a3018, [], 'stud']] }, ['humanoid', 'beast'],
    { hp: 8.4, atk: 3.0, def: 2.1, eva: 18, move: 6, ranged: 9, abilities: ['attack', 'heart_shot', 'thousand_yard_shot', 'called_shot', 'war_cry'], dtype: 'pierce', resist: { cold: 0.75, fire: 1.25 } },
    'A stag of twelve points who was hunted for eleven years by the best shots of three nations. In the twelfth he picked up a rifle one of them had dropped. He keeps Thousand-Yard Silence, and a row of hats.'),
  rapid_auctioneer: G('The Rapid Auctioneer', 'soldier', { race: 'human', sex: 'f', armor: 'leather', armorCol: 0x9a1c30, shirt: 0xf4ead0, pants: 0xf0e4c4, hair: 0xd05a1c, hairStyle: 2, helm: 'none', weapon: 'repeater', metal: 'gold', sig: 'final_offer', shield: false, scale: 1.6, worn: [['lapels', 0xf0c850, 0xfaf6ea, 0xf0c850], ['skirts', 0x9a1c30, 0xf0c850, 16, 0.85, 0.16], ['legs', 0xf4ead0, 0x9a1c30], ['hat', 0x9a1c30, { brim: 3.4, tall: 9, trim: 0xf0c850 }], ['glove', 0xfaf6ea, { h: 5, cuff: 0x9a1c30 }], ['hang', 'coins', 5], ['hang', 'scroll', -5, 0x9a1c30], ['boot', 0x2a1418, { h: 13, cuff: 0xf0c850 }]] }, ['humanoid'],
    { hp: 8.6, atk: 3.0, def: 2.1, eva: 16, move: 5, ranged: 6, abilities: ['attack', 'sold', 'another_thing_rant', 'war_shout', 'evasion'], dtype: 'pierce', resist: { lightning: 0.5 } },
    'A woman with a gavel, a lever gun and one lungful of air that she took some years ago and has not finished with. She sells the last of everything. She keeps And Another Thing, which is not for sale, unless.'),
  turning_sentry: G('The Turning Sentry', 'soldier', { race: 'automaton', sex: 'f', armor: 'leather', armorCol: 0x2c4478, shirt: 0x2c4478, pants: 0xe8e4d4, skin: 0xc8a25a, hair: 0x4a2e1c, hairStyle: 1, helm: 'none', weapon: 'assault_rifle', metal: 'dark', sig: 'nobodys_orders', shield: false, scale: 1.9, worn: [['skirts', 0x2c4478, 0xb82434, 10, 0.6, 0.1], ['cord', 0xf0d070], ['epaulettes', 0xb82434, 0xf0d070], ['medals', 3], ['belt', 0xf4efe2, 0xf0d070], ['legs', 0xe8e4d4, 0xb82434], ['hat', 0x16161c, { brim: 1.4, tall: 11, trim: 0xf0d070 }], ['plume', 0xb82434, 12, { side: 0, z: 6, y: 74 }], ['glove', 0xf4efe2, { h: 4 }], ['boot', 0x16161c, { h: 13 }], ['windkey', 0xe0b048]] }, ['construct'],
    { hp: 9.4, atk: 3.0, def: 2.6, eva: -5, move: 2, ranged: 7, abilities: ['attack', 'dry_fire', 'last_order_fire', 'suppressing_fire', 'iron_body'], dtype: 'pierce', resist: { slash: 0.75, pierce: 0.75, lightning: 1.5, poison: 0 }, immune: NOFEEL },
    'A clockwork sentry on a turning post, going round, and round, and round. The war she was set to watch for ended so long ago that nobody living knows who won. She keeps the Last Order.'),
  mother_ninepins: G('Mother Ninepins', 'soldier', { race: 'ogre', sex: 'f', armor: 'dress', armorCol: 0x4a78b8, gown: { long: true, bodice: 0x2e5088, trim: 0xf4efe2, band: 0xc83030, apron: 0xf8f4ea }, skin: 0xc89a78, hair: 0xb8a890, hairStyle: 1, helm: 'none', weapon: 'hand_cannon', metal: 'gold', sig: 'nine_at_once', shield: false, build: 'heavy', scale: 2.3, worn: [['shawl', 0xc83030, 0xf4efe2], ['flowers', [0xf8f4e0, 0xf4d050, 0xe85a7a]], ['hang', 'keys', 6]] }, ['humanoid', 'demihuman'],
    { hp: 10.0, atk: 3.1, def: 2.4, eva: -10, move: 3, ranged: 4, abilities: ['attack', 'picks_up_a_pin', 'full_stop_shot', 'giant_stomp', 'war_shout'], dtype: 'blunt', resist: { blunt: 0.75, cold: 0.75 } },
    'A giantess in an apron with her sleeves rolled up, who has been playing the last frame of a game of ninepins since before the hills settled. She is ahead. She keeps the Full Stop, and would love another player.'),
});

// The balls she bowls (rpg/gunrules.js rolling_shot), and the door he keeps (the_threshold)
export const gunCreatures = (P) => ({
  iron_bowl: P('Iron Bowl', 'prop_bowl', { hp: 50 }, 'A ball of black iron as high as your chest, polished till you can see yourself coming. It rolls on until something stops it. Strike it and it rolls away from you.'),
  nowhere_door: P('The Door', 'prop_door', { hp: 50 }, 'A green door with a brass knocker, standing by itself in a field. It is shut.'),
});

// [kind, World weapon, guardian, x, z, name, ring's stone, its crown, escorts, guards, hint] (data/legends.js S)
export const GUN_SITES = [
  ['revolver', 'seventh_chamber', 'even_man', 690, 348, 'The Long Odds', 'DARKSTONE', 'GOLD', [['wraith', 3]], [['wraith', 2]], 'Seven cards are laid out on the lid, face down, and a coin is standing on its edge. Somebody has not finished the hand.'],
  ['shotgun', 'threshold', 'nowhere_doorkeeper', 96, 420, 'The Door in the Field', 'STONEBRICK', 'LANTERN', [['troll', 3]], [['ogre', 2]], 'There is a doormat in front of the casket. Someone very large has just wiped his feet on it, looking at you.'],
  ['rifle', 'thousand_yard_silence', 'hart_royal', 156, 810, 'The Row of Hats', 'MOSS', 'BONE', [['dire_wolf', 3]], [['dire_wolf', 2]], 'Eleven hunting hats hang in a row on pegs above the casket. There is a twelfth peg.'],
  ['repeater', 'another_thing', 'rapid_auctioneer', 870, 486, 'The Last Lot', 'COBBLE', 'BARREL', [['old_guarder', 3]], [['old_guarder', 2]], 'A ticket is tied to the lid: LOT THE LAST. You can hear somebody warming up her voice.'],
  ['assault_rifle', 'last_order', 'turning_sentry', 432, 798, 'The Unrelieved Post', 'STONE', 'LANTERN', [['relic_golem', 3]], [['relic_golem', 2]], 'The grass has been cut in a perfect circle round the casket, at the height of a rifle. Something is ticking.'],
  ['hand_cannon', 'full_stop', 'mother_ninepins', 990, 144, 'The Ninepin Green', 'MARBLE', 'STONE', [['ogre', 3]], [['ogre', 2]], 'The turf round the casket is rolled as flat as a table. Now and then there is thunder, and somebody laughs.'],
];

// Tier A in the shops, tier B (and now and then C) from the strongest monsters that come back
export const GUN_LEGEND_SHOPS = [
  ['smith', 'orichalcum', ['get_off_my_land', 'patience']],
  ['smith', 'adamantite', ['word_in_edgeways', 'at_ease']],
  ['fence', 'orichalcum', ['small_blind']],
  ['fence', 'adamantite', ['cooks_revenge']],
];
export const GUN_LEGEND_DROPS = {
  vampire_bride: ['revolver'], hell_hound: ['shotgun'], frost_dragon: ['rifle', 'hand_cannon'], shadow_demon: ['repeater'], death_knight: ['assault_rifle'],
};

// ------------------------------------------------------------------ who the guardians are (data/bosses.js BOSSES)
export const GUN_BOSSES = {
  even_man: {
    title: 'Who Is Owed Nothing', voice: 'soft, courteous, dry as paper',
    greet: 'A pale gentleman is sitting at a table that is not there. He finishes dealing a hand to three people who are not there either, sets down the cards, and rises, because there is company. "Forgive me," he says. "I would offer you a chair." He considers the matter. "I would offer you anything at all. That is rather the trouble. I came out of my last game with precisely what I took into it, and it seems that there is nowhere they send you for that."',
    ask: [
      ['"Did you never lose?"', '"I never won, either. It is a great deal rarer." A coin has appeared on the back of his hand, and walks along his knuckles. "People believe that a coin is fair because it has two sides. My dear friend. Has anyone ever shown you BOTH of them?"'],
      ['"What is the coin for?"', '"For deciding. I got so tired of deciding." He flips it, and looks. "When it says heads I am a dreadful fellow, and rather hard to touch. When it says tails, it is the other way about. I do hope that nobody ever knocks it over. A really telling blow will do that."'],
    ],
    game: 'the_toss', rule: 'turned_coin',
    tell: 'The Man Who Broke Even tosses his coin at the start of each of his turns. Heads: he hits half again as hard, and your blows do him a third less. Tails: he hits a third less hard, and your blows do him half again as much. It never comes down heads three times running, and a critical hit on him while it shows heads knocks it over to tails.',
    lines: { start: 'Shall we see?', half: 'I seem to be down a little.', low: 'Do you know, I think that I am losing.', death: 'Oh, thank heaven.' },
  },
  nowhere_doorkeeper: {
    title: 'You Are Not on the List', voice: 'enormous, patient, perfectly polite',
    greet: 'A troll in a black coat with gold buttons is standing in front of a green door. It is an ordinary door, with a knocker. You could walk round it. He watches you think so. "Evening," he says. "Name?" He has a list the size of a tablecloth. "It\'s a private do. Very private. I\'ve been on this door a hundred and six years and I couldn\'t tell you what\'s behind it. Not my place to look. Not yours neither."',
    ask: [
      ['"What happens if we just walk in?"', '"Then I show you out." He says it with real regret, and cracks his knuckles, which takes some time. "Three paces. That\'s my bit, see, from the door. Anyone in my three paces what I haven\'t called, out they go. If I CALL you," he brightens, "that\'s different. Come right up. I\'d never lay a finger on a guest till I\'ve crossed them off."'],
    ],
    game: 'guest_list', rule: 'the_threshold',
    tell: 'The Doorkeeper stands by his door, and the 3 cells round it are his. At the start of each of his turns, anyone inside them who has not been called is hurt and thrown out; then he calls one of you by name. Whoever is called may walk in until his next turn, and strikes him much harder from inside. Blows from outside the 3 cells do him a third less.',
    lines: { start: 'Not tonight, I\'m afraid.', half: 'Now then. There\'s no call for that.', low: 'I shall have to tell them. I shall have to KNOCK.', death: '...Oh. It was open.' },
  },
  hart_royal: {
    title: 'Who Shot Back', voice: 'courtly, unhurried; a wound under it',
    greet: 'He is sitting on a stump with his hooves crossed, filling a pipe. There are twelve points on his antlers and a rifle over his knees. Behind him eleven hats hang on eleven pegs: a duke\'s, a poacher\'s, a small one with a feather. "They came every autumn," the Hart Royal says. "With dogs. With a picnic. I used to lie in the bracken and listen to them being kind to one another." He lights the pipe. "I found it very hard to understand."',
    ask: [
      ['"What is the last peg for?"', '"I had thought it was for me." He looks along the row. "The one with the feather was fourteen. I let him go, and he left the hat. It is the only one I look at." He puts the pipe back in his mouth. "Do you mean to come up here? Mind how you do it. It is all a question of where the smoke goes. Eleven years, and not one of them learned to look where the smoke goes."'],
      ['"How do you hit so many with one shot?"', '"They would stand together. For the company." He sights along the rifle at nothing. "A ball will go from one to the next, if they are close, and it is angrier each time. I have only once been in the row myself." He rubs his shoulder. "I do not recommend it."'],
    ],
    game: 'downwind', rule: 'ricochet',
    tell: 'Every other turn the Hart Royal takes aim at whoever is farthest from him, and on his next turn he fires. The shot goes on from the one it hits to whoever is nearest within 4 cells, friend of his or yours, and is a third heavier each time; its path is marked. Stand apart, and it stops. Lead it to him, and it hurts him badly and opens his guard.',
    lines: { start: 'Run, if you like. I always did.', half: 'Ah. That is how it felt.', low: 'I can hear the dogs.', death: 'Hang it... on the twelfth.' },
  },
  rapid_auctioneer: {
    title: 'Who Sells the Last of Everything', voice: 'at a gallop, without a breath, delighted',
    greet: '"—and-SOLD-to-the-gentleman-in-the-hedge, and who\'s THIS, who have we HERE, four-fine-figures-one-careful-owner-apiece, what am I bid, what am I bid, don\'t be shy," says a woman standing on a crate in an empty field. She has a gavel in one hand and a rifle in the other. She stops, and looks at you, and beams. "I sold the last wolf in Tarrow Vale," she says, quite slowly, for her. "I sold the last WORDS of a king. He hadn\'t said them yet."',
    ask: [
      ['"What is the best price you ever had?"', '"Oh!" She puts a hand on her heart and for a moment she is almost still. "I\'ve had crowns, I\'ve had counties. No. A button. Off a coat. Off a CHILD\'S coat, it was all she had and she wanted that kite more than any duke ever wanted anything. I took it like a SHOT. I\'d take another tomorrow."'],
      ['"How do your sales go?"', '"One lot a turn, I cry it, you bid. And you bid with what you\'ve GOT, my loves." She taps the rifle. "Hurt me enough between one hammer and the next and it\'s knocked down to you, and fair\'s fair, I hand it over. Don\'t meet the reserve and I keep it, and I ALWAYS want whatever I\'m selling."'],
    ],
    game: 'closed_box', rule: 'going_twice',
    tell: 'Each turn the Rapid Auctioneer puts something up for sale: a tonic, a keg of good powder, or the coat off her own back. Your side bids with the damage it does her before her next turn. Meet the reserve (6% of her health) and it is yours: healing for all of you, a quarter more damage for 2 turns, or her guard laid open for 2. Miss it and she keeps it for herself.',
    lines: { start: 'What-am-I-bid, what-am-I-bid!', half: 'New bidder at the back!', low: 'Going ONCE—', death: 'Going twice. ...Sold.' },
  },
  turning_sentry: {
    title: 'Not Yet Relieved', voice: 'clipped, exact; running down',
    greet: 'She turns. Her rifle turns with her, level, an eighth of a circle at a time, with a click. When it comes to you, it stops. "Halt," says the clockwork sentry. "Password." There is a long wait. "The password," she says, "was changed. They did not. Tell me. What to." The rifle clicks on past you. "You will have. Until I come round. To leave."',
    ask: [
      ['"Who winds you up?"', '"Corporal Tamm. Wound me. Each noon. Eleven turns. He counted. Aloud." Click. "Every night. I stopped. An hour before. The relief came. He was told. Of it." Click. "He never did. Learn. To count." Something in her that might have been a laugh gets stuck, and she shakes her head until it comes loose.'],
      ['"Is the war not over?"', '"I was not. Informed." Click. "I turn. I fire. Along the line. I turn again. To the right. Always. To the right. They told us not. To stand behind her." She thinks about it. "The back plate. Is only tin."'],
    ],
    game: 'wind_the_key', rule: 'sweeping_fire',
    tell: 'The Turning Sentry fires along a lane three cells wide, and then turns an eighth of a circle to the right and marks the next. Whoever stands in the marked lane on her next turn is badly hurt. Right beside her is under the barrel, and safe. Blows struck from straight behind her gun find a back plate of tin, and do a third more.',
    lines: { start: 'Halt. Who goes. There.', half: 'Damage. Noted.', low: 'I am. Running. Down.', death: 'Relieved?' },
  },
  mother_ninepins: {
    title: 'And It Is Her Throw', voice: 'broad, warm, enormous; sporting',
    greet: 'The thunder is her laughing. "Oh, PLAYERS!" She puts down a ball the size of a cow so as to clap, and nine standing stones fall over at the noise. She sets them up again with one finger each. "I\'ve been on this frame since your hills were mud, my ducks. I\'m winning! There\'s only me. But I\'m winning!" She wipes her hands down her apron. "Will you take a turn? Do say you will. And then we\'ll have a proper game, with everybody IN it."',
    ask: [
      ['"What are the pins, in the proper game?"', '"YOU are, my duck!" She is charmed that you should have to ask. "I roll, and you dodge, and if you\'re very clever, you give it a good smack as it goes by and it comes back at ME. My sister did that. Broke two of my toes!" She sighs happily. "Rolls the way you hit it, see. Away from you. Stand on the far side."'],
      ['"How do you win at this?"', '"Look at the grass, not the pins. Everybody looks at the pins! Pins don\'t go anywhere." She lies down flat, which shakes the ground, and squints along the turf. "It\'s never level. It only tells you it is. Whichever way it falls, you give it a bit the OTHER way."'],
    ],
    game: 'ninepins', rule: 'rolling_shot',
    tell: 'Mother Ninepins bowls great iron balls that keep rolling, 5 cells on each of her turns, along the marked path, and run down whoever is in the way. Strike a ball and it rolls off at once in the direction away from you. A ball that rolls into her hurts her badly and knocks her guard open.',
    lines: { start: 'My throw!', half: 'Oh, well PLAYED!', low: 'Ooh. That\'s... that\'s the last pin wobbling, that is.', death: 'What a lovely game.' },
  },
};
