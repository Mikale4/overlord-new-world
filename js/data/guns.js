// The guns (the owner, #429: "There should be many more new gun types in the game too"). The musket and the pistol came
// first (data/items.js); these six joined them, each with a rule of its own about how it fires. Guns came into the New
// World with the players of YGGDRASIL, who had firearms as magical arms (CZ2128 Delta's is one of theirs, and an
// assault rifle of sorts: data/monsters.js); every kind here, and every number, is this game's own.
//   burst: a plain Attack fires this many shots, each at burstK of its damage, each rolled on its own; what the gun
//     leaves besides (added damage, a chance to burn...) goes with the first of them to land
//   spread: a shot that lands on one foe also strikes every foe beside it, at this share of the damage
//   close: more damage the nearer the foe: all of it beside you, half of it two cells away
//   brace: more damage from whoever has not moved this turn; near: accuracy lost against a foe right beside you
//   again: a critical hit lets it fire once more at once, one time an attack
//   kick: the chance that a shot that lands throws the foe back a cell
export const NEW_GUNS = {
  revolver: { name: 'Revolver', vis: 'revolver', dmg: [4, 8], range: 4, cls: 'gun', dtype: 'pierce', ranged: true, gun: true, pierce: 0.3, crit: 8, critMult: 2, shot: { again: true }, price: 420, weight: 2 },
  shotgun: { name: 'Shotgun', vis: 'shotgun', dmg: [7, 13], range: 3, cls: 'gun', dtype: 'pierce', two: true, ranged: true, gun: true, pierce: 0.15, critMult: 1.75, shot: { spread: 0.4, close: 0.3 }, price: 520, weight: 5 },
  rifle: { name: 'Rifle', vis: 'rifle', dmg: [6, 12], range: 8, cls: 'gun', dtype: 'pierce', two: true, ranged: true, gun: true, pierce: 0.5, critMult: 2.5, shot: { brace: 0.15, near: 20 }, price: 640, weight: 5 },
  repeater: { name: 'Repeater', vis: 'repeater', dmg: [6, 11], range: 5, cls: 'gun', dtype: 'pierce', two: true, ranged: true, gun: true, pierce: 0.25, crit: 3, critMult: 2, shot: { burst: 2, burstK: 0.6 }, price: 600, weight: 4 },
  assault_rifle: { name: 'Assault Rifle', vis: 'assault_rifle', dmg: [6, 11], range: 6, cls: 'gun', dtype: 'pierce', two: true, ranged: true, gun: true, pierce: 0.3, critMult: 2, shot: { burst: 3, burstK: 0.42 }, price: 900, weight: 5 },
  hand_cannon: { name: 'Hand Cannon', vis: 'hand_cannon', dmg: [8, 15], range: 4, cls: 'gun', dtype: 'blunt', two: true, ranged: true, gun: true, pierce: 0.2, acc: -5, critMult: 1.75, shot: { spread: 0.5, kick: 0.35 }, price: 680, weight: 8 },
};
export const GUN_KINDS = ['pistol', 'musket', ...Object.keys(NEW_GUNS)];
// By how each is held (render/models.js): at the shoulder with both hands, or out at arm's length in one.
export const LONG_GUNS = new Set(['gun', 'shotgun', 'rifle', 'repeater', 'assault_rifle', 'hand_cannon']);
export const HAND_GUNS = new Set(['pistol', 'revolver']);
export const isGun = (vis) => LONG_GUNS.has(vis) || HAND_GUNS.has(vis);
// Whether a weapon (by its look, weapon.vis) is one a skill asks for: a skill for 'gun' takes any gun there is.
export const suits = (need, vis) => need.includes(vis) || (need.includes('gun') && isGun(vis));
// ... and what it asks for, in words: every gun is "a gun".
export const asked = (need) => (need.includes('gun') ? need.filter((w) => !isGun(w) || w === 'gun') : need);

// How a gun fires, in words, for its card: [label, what it does].
export function shotRows(o) {
  const pc = (x) => `${Math.round(x * 100)}%`, out = [];
  if (!o) return out;
  if (o.burst) out.push(['Fires', `${o.burst} shots with every plain Attack, each at ${pc(o.burstK)} of its damage`]);
  if (o.spread) out.push(['Spread', `foes right beside the one you hit take ${pc(o.spread)} of the damage too`]);
  if (o.close) out.push(['Up close', `+${pc(o.close)} damage to a foe right beside you, +${pc(o.close / 2)} at two cells`]);
  if (o.brace) out.push(['Steady', `+${pc(o.brace)} damage if you have not moved this turn`]);
  if (o.near) out.push(['Too long up close', `−${o.near} accuracy against a foe right beside you`]);
  if (o.again) out.push(['Double action', 'a critical hit lets you fire once more straight away, one time an attack']);
  if (o.kick) out.push(['Knockback', `${pc(o.kick)} chance to throw whoever it hits back one cell`]);
  return out;
}
export const GUN_TEXT = {
  revolver: 'A six-chambered handgun that turns its own cylinder. It goes for the vitals, and when it finds them the next chamber is already round. Dexterity drives it.',
  shotgun: 'Two short barrels full of lead. It does not reach far, but it need not be aimed very well: up close it hits like a door, and whoever stands beside your target gets a share of it. Dexterity drives it.',
  rifle: 'A long grooved barrel with a glass on top, made for one good shot at somebody who has not seen you. Stand still, breathe out, and it reaches further than a longbow. Too long to be handy with a foe at your elbow. Dexterity drives it.',
  repeater: 'A lever under the hand throws out the spent shell and brings up the next, so it fires twice where a musket fires once. Dexterity drives it.',
  assault_rifle: 'A gun out of YGGDRASIL, or a dwarf\'s patient copy of one: one pull of the trigger, three shots. Nothing else in this world sounds like it. Dexterity drives it.',
  hand_cannon: 'What it says: a small cannon with a handle. The ball bursts where it lands, catches everyone standing close and may throw a grown ogre off its feet. Your shoulder will hurt tomorrow. Dexterity drives it.',
};
// About how much more a gun does over a fight than its damage alone says, for whoever compares two of them (rpg/autogear.js):
// part of the blows are plain Attacks, some land close by, some with friends of theirs beside them.
export const shotWorth = (o, crit = 0) => (!o ? 1 : 1 + (o.burst ? (o.burst * o.burstK - 1) * 0.5 : 0) + (o.spread || 0) * 0.25 + (o.close || 0) * 0.3 + (o.brace || 0) * 0.5 - (o.near || 0) / 100 * 0.15 + (o.again ? Math.min(100, crit) / 100 * 0.5 : 0) + (o.kick || 0) * 0.05);

// ------------------------------------------------------------------ named guns (data/newgear.js), three of each kind
// their share of the longsword's damage (data/legends.js RATIO)
export const GUN_RATIO = { revolver: 0.78, shotgun: 1.25, rifle: 1.15, repeater: 1.08, assault_rifle: 1.08, hand_cannon: 1.45 };
export const NAMED_GUNS = [
  ['revolver', 'second_opinion', 'The Second Opinion', 8, 'steel', { w: { acc: 4 } }, 'A country doctor\'s revolver, with his initials scratched in the butt. He only ever took it out when a patient\'s family disagreed with him.'],
  ['revolver', 'six_of_clubs', 'Six of Clubs', 24, 'dark', { w: { crit: 12 }, attr: { dex: 1 } }, 'A black revolver with a club inlaid on each chamber. It was lost at cards by somebody who had fired it the once, and won back the same way.'],
  ['revolver', 'last_word', 'The Last Word', 41, 'orichalcum', { w: { crit: 14, critMult: 2.25 }, attr: { dex: 1, cha: 1 } }, 'A copper-bright revolver, carried by an advocate of the Re-Estize courts. Nobody has ever had anything to say after it.'],
  ['shotgun', 'barn_door', 'Barn-Door', 7, 'iron', { w: { acc: 5 } }, 'A farmer\'s double-barrelled gun, kept over the byre for wolves. The joke is that you could not miss one with it.'],
  ['shotgun', 'gravel_rain', 'Gravel Rain', 23, 'steel', { onHits: [['bleed', 0.3, 3, 7]] }, 'Whoever owned it could not get shot, and loaded it with the road. It has liked gravel best ever since.'],
  ['shotgun', 'both_barrels', 'Both Barrels', 42, 'adamantite', { onHits: [['def_down', 0.25, 2, 0.15]], hpPct: 0.03 }, 'A night-black shotgun with one trigger, not two. The gunsmith was asked how you fire only the left. He did not understand the question.'],
  ['rifle', 'deerstalker', 'Deerstalker', 8, 'steel', { w: { acc: 6 } }, 'A gamekeeper\'s rifle, very clean. There is a row of small notches along the stock, and a much shorter row, on the other side, for poachers.'],
  ['rifle', 'far_side', 'The Far Side', 24, 'cold', { extra: ['cold', 6], w: { range: 9 } }, 'A pale blue rifle for shooting across lakes. The ball leaves a thin line of frost in the air, that points straight back at you.'],
  ['rifle', 'held_breath', 'Held Breath', 41, 'mithril', { w: { crit: 12, critMult: 2.75 }, attr: { dex: 2 } }, 'A white rifle that does not kick, or click, or creak. When you put your eye to the glass, everything goes quiet, and waits for you.'],
  ['repeater', 'coach_guards_repeater', 'Coach Guard\'s Repeater', 8, 'steel', { w: { acc: 3 } }, 'It has ridden up beside the driver on the Arwintar road for eleven years. The lever is worn to the shape of one particular hand.'],
  ['repeater', 'rattlebone', 'Rattlebone', 23, 'bone', { onHits: [['fear', 0.15, 1]] }, 'A repeater stocked in old yellow bone. When it is worked quickly it chatters like teeth, and the ones it is pointed at begin to as well.'],
  ['repeater', 'eleven_reasons', 'Eleven Reasons', 42, 'gold', { w: { crit: 7 }, attr: { dex: 1, con: 1 } }, 'A gilt repeater that holds eleven shells. There is a reason engraved on each of them, and the eleventh is only, "Because".'],
  ['assault_rifle', 'patched_relic', 'Patched-Up Relic', 11, 'iron', { w: { acc: 2 } }, 'Somebody dug this out of a ruin in nine pieces, and put it together again as eight. It works. The ninth piece is tied on with string.'],
  ['assault_rifle', 'hornets_nest', 'The Hornets\' Nest', 27, 'gold', { onHits: [['poison', 0.2, 3, 7]] }, 'A black and yellow gun that hums a little when it is put down. Pick it up slowly.'],
  ['assault_rifle', 'nightwatch', 'Nightwatch', 44, 'adamantite', { w: { acc: 5 }, attr: { dex: 2 } }, 'A dark gun with one red light on it, that has not gone out since the players of YGGDRASIL left it here. It seems to be waiting for its relief.'],
  ['hand_cannon', 'pocket_mortar', 'Pocket Mortar', 9, 'iron', { w: { acc: -2 } }, 'The dwarf who made it had very big pockets.'],
  ['hand_cannon', 'thunder_jug', 'Thunder-Jug', 25, 'orichalcum', { onHits: [['stun', 0.12, 1]] }, 'A round-bellied bronze gun, cast by a bell-founder, in the shape of what the bell-founder drank out of. It still rings.'],
  ['hand_cannon', 'bad_manners', 'Bad Manners', 43, 'flame', { extra: ['fire', 10], onHits: [['burn', 0.25, 2, 10]] }, 'It interrupts. It is loud, it is hot, it smokes at the table, and it has never once said that it was sorry.'],
];
// The shelves, the ranks, what is found on whom and what is made at an anvil (data/newgear.js). Guns are a rare thing in
// the New World: a plain smith keeps two, the Den a few more, and the dwarves of Feo Jera the ones nobody else can make.
export const GUN_STOCK = { smith: ['revolver_iron', 'shotgun_iron'], fence: ['revolver_steel', 'shotgun_steel', 'rifle_iron', 'repeater_iron', 'assault_rifle_iron'] };
export const GUN_CITY_STOCK = {
  arwintar: { armoury: ['rifle_steel', 'revolver_mithril', 'repeater_steel'] },
  capital: { smith: ['shotgun_steel', 'rifle_steel'] },
  dwarves: { smith: ['hand_cannon_steel', 'hand_cannon_mithril', 'shotgun_mithril', 'repeater_mithril', 'rifle_mithril', 'assault_rifle_steel', 'assault_rifle_mithril'] },
};
export const GUN_RANK_STOCK = [
  ['smith', 'copper', ['barn_door']], ['smith', 'iron', ['second_opinion', 'deerstalker', 'coach_guards_repeater']], ['smith', 'silver', ['pocket_mortar']],
  ['smith', 'gold', ['gravel_rain', 'far_side']], ['smith', 'platinum', ['thunder_jug']], ['smith', 'mithril', ['both_barrels', 'eleven_reasons']],
  ['fence', 'iron', ['patched_relic']], ['fence', 'platinum', ['six_of_clubs', 'rattlebone', 'hornets_nest']], ['fence', 'mithril', ['last_word', 'held_breath']],
];
export const GUN_FINDS = { old_guarder: ['rattlebone', 0.04], merc_captain: ['six_of_clubs', 0.05], quagoa_lord: ['bad_manners', 0.1], frost_dragon: ['far_side', 0.1], eight_edge: ['held_breath', 0.08], death_knight: ['both_barrels', 0.08], elder_lich: ['nightwatch', 0.08] };
export const GUN_RECIPES = [
  ['revolver_iron', { iron_ingot: 2, wood: 1 }, 8, 150], ['shotgun_iron', { iron_ingot: 3, wood: 2 }, 10, 180], ['rifle_iron', { iron_ingot: 3, wood: 2 }, 12, 210], ['repeater_iron', { iron_ingot: 3, wood: 2 }, 14, 210], ['hand_cannon_iron', { iron_ingot: 5, wood: 1 }, 14, 210],
  ['revolver_steel', { steel_ingot: 2, wood: 1 }, 20, 210], ['shotgun_steel', { steel_ingot: 3, wood: 2 }, 22, 240], ['rifle_steel', { steel_ingot: 3, wood: 2 }, 24, 270], ['repeater_steel', { steel_ingot: 3, wood: 2 }, 26, 270], ['hand_cannon_steel', { steel_ingot: 5, wood: 1 }, 26, 270], ['assault_rifle_steel', { steel_ingot: 4, gemstone: 1 }, 32, 360],
  ['revolver_mithril', { mithril_ingot: 2, wood: 1 }, 42, 300], ['shotgun_mithril', { mithril_ingot: 3, wood: 2 }, 44, 330], ['rifle_mithril', { mithril_ingot: 3, wood: 2 }, 46, 360], ['assault_rifle_mithril', { mithril_ingot: 4, gemstone: 2 }, 54, 480],
];
