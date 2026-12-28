// Shields worth an off hand (#448): three Legends and one World shield, in the same shape as the weapons' (data/legends.js
// takes them in, as it does the guns': data/gunlegends.js), and the level-90 guardian who keeps the World one. All of it
// is this game's own. Every one of them teaches its bearer to block (the battle trait), whatever their classes.
export const SHIELD_LEGEND_KINDS = ['shield'];

// Defence and Magic defence on one curve (the best plain shield, the Aegis of the Dawn, has 8 and 3 at level 26); a
// World shield has 10% more again
export const shieldStats = (L, world = false) => { const k = world ? 1.1 : 1; return { def: Math.round((3 + 0.17 * L) * k), mdef: Math.round((1.5 + 0.09 * L) * k) }; };

// [kind, tier, id, name, item fields, desc] (data/legends.js SPECS); the models: render/legend_shields.js
// The Hearthwall is measured, not guessed (level 95, everything +3 with five affixes): a one-handed World sword and it are
// even with the strongest pair of World weapons and with the two-handed ones. It turns blows, not spells: as a cut in all
// damage it made every mage with a wand beat every mage with a staff.
export const SHIELD_SPECS = [
  ['shield', 'A', 'innkeepers_table', 'The Innkeeper\'s Table', { weight: 8, hpPct: 0.05, mods: { traits: ['block'], cover: 0.1 } },
    'The top of a round oak table, with a strap nailed on where you put your arm. Four sieges and a wedding have been fought from behind it. There is still a fork in it.'],
  ['shield', 'B', 'keep_off_the_roses', 'Keep Off the Roses', { weight: 6, mods: { traits: ['block'], thorns: 0.25, regen: 0.01 } },
    'A white garden gate, off its hinges, with the roses still growing up it. They have never liked being leaned on.'],
  ['shield', 'C', 'piece_of_the_hill', 'A Piece of the Hill', { weight: 9, hpPct: 0.08, mods: { traits: ['block'], hardy: 0.2, tenacity: 0.3 } },
    'One plate off the shell of something that used to be taken for a hill. It came away in the spring, and the moss has not noticed yet.'],
  ['shield', 'W', 'hearthwall', 'Hearthwall', { weight: 10, hpPct: 0.15, resist: { slash: 0.75, pierce: 0.75, blunt: 0.75 }, mods: { traits: ['block'], cover: 0.15, counter: 0.25, atkPct: 0.1 }, grants: ['room_for_everybody'] },
    'The front wall of the first house that anybody ever built: a door, a window, and a lamp behind the glass that has not gone out. Whoever stands behind it is at home.'],
];

// The World shield's power (data/legends.js LEGEND_ABILITIES)
export const SHIELD_LEGEND_ABILITIES = {
  room_for_everybody: { name: 'Room for Everybody', kind: 'buff', school: 'martial', item: 'hearthwall', sp: 20, cd: 6, target: 'self', aoe: 2, allies: true, selfStatus: [['fortress', 1, 1], ['def_up', 1, 3, 0.25], ['regen', 1, 3, 0.05]],
    desc: 'Hearthwall. Set the wall down and call everyone in behind it: you and every ally within 2 cells take half damage from everything until your own next turns, and for 3 turns have 25% more Defence and regenerate 5% HP a turn.' },
};
// blows of the guardian's own (data/abilities.js)
export const SHIELD_GUARD_ABILITIES = {
  sits_down: { name: 'Sits Down', kind: 'melee', school: 'martial', sp: 8, cd: 3, target: 'self', aoe: 2, power: 1.5, push: 1, dtype: 'blunt', status: [['stun', 0.25, 1]],
    desc: 'Grandfather Underhouse\'s. He sits, and so does the ground: everyone within 2 cells takes 150% weapon damage as blunt damage, is thrown back a cell and has a 25% chance to be Stunned for 1 turn.' },
};

// The guardian (data/legends.js RELIC_MONSTERS). G is that file's own shape for one.
export const shieldGuardians = (G) => ({
  grandfather_underhouse: G('Grandfather Underhouse', 'house_tortoise', {}, ['beast'],
    { hp: 4.6, atk: 3.1, def: 1.3, eva: -15, move: 2, abilities: ['attack', 'sits_down', 'room_for_everybody', 'brutal_swing', 'iron_skin'], dtype: 'blunt', resist: { slash: 0.75, pierce: 0.6, cold: 0.75, blunt: 1.15 } },
    'A tortoise so big, and so slow, that the first people who ever wanted a house built it on him. They are long gone. He has kept the lamp lit. He keeps the Hearthwall too, in a box, out of the rain.'),
});

// [kind, World shield, guardian, x, z, name, ring's stone, its crown, escorts, guards, hint] (data/legends.js S)
export const SHIELD_SITES = [
  ['shield', 'hearthwall', 'grandfather_underhouse', 414, 594, 'The Hill with a Chimney', 'MOSS', 'LANTERN', [['treant', 3]], [['treant', 2]], 'There is a garden path up to the casket, with a row of beans on either side. Cut into the lid, in very old letters: PLEASE WIPE YOUR FEET.'],
];

// Tier A in the shops, tier B (and now and then C) from the strongest monsters that come back
export const SHIELD_LEGEND_SHOPS = [['inn_fine', 'orichalcum', ['innkeepers_table']]];
export const SHIELD_LEGEND_DROPS = { vampire_bride: ['shield'] };

// ------------------------------------------------------------------ who the guardian is (data/bosses.js BOSSES)
export const SHIELD_BOSSES = {
  grandfather_underhouse: {
    title: 'Whom They Took for a Hill', voice: 'very deep, very slow, kind; stops in the middle of things',
    greet: 'You took it for a hill. There is grass on it, and a path, and right at the top a small stone house with no front to it, so that you can see in: a table, two stools, a lamp. Smoke is coming out of the chimney. Then the hill opens one eye. "Good," it says. Some time goes by. "Morning. I did not hear you come up. You will want the path. Everybody wants the path."',
    ask: [
      ['"Who lives in the house?"', '"Nobody. Now." His head goes slowly up, as if he could look round at it. "They built it while I was asleep. A man, and a woman, and a goat. It was the first one, you see. Nobody had ever had one before. They were so pleased with it." The eye closes, and opens. "I did not like to get up."'],
      ['"What happens if we knock on your shell?"', '"People do. One, that is a visitor. Two is neighbours. Three I can put up with." He thinks about it. "At four I go in. I am sorry. It is only nerves. But if nobody knocks at all, I come right out, to see what is the matter. That is how she used to get me to move the washing."'],
      ['"Are you asleep?"', '"No. I am breathing in." The chimney gives a puff of smoke. "You can always tell by the chimney. If it puffs, I have not finished. People will not wait for it. They go home, and then I have to remember where I was."'],
      ['"What is in the box?"', '"The front wall. It came off in the great wind. It is the only piece that ever did." He moves a foot, a very little, so that it stands between you and the casket. "I keep it dry. They will want it. When they get back."'],
    ],
    game: 'hear_him_out', rule: 'into_the_shell',
    tell: 'Grandfather Underhouse puts up with three attacks between one of his turns and the next. The fourth sends him into his shell until his next turn: everyone beside him is thrown back, and attacks do him 85% less. An attack that lands several blows counts once. If nobody attacks him at all from one of his turns to the next, he puts his neck out to see what is the matter, and until the turn after, everything does him 60% more.',
    lines: { start: 'Mind the beans.', half: 'Oh dear. The cups will be all over the floor.', low: 'I can hear the goat.', death: 'There you are. I kept it just as you left it.' },
  },
};
