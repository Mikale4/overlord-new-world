// The class overhaul (data/overhaul.js): three Legends and one World weapon for each of the eight new weapon kinds
// (scepter, rapier, scythe, javelin, warhammer, orb, grimoire, war fans), the eight level-90 guardians who keep the
// World weapons, their sites and the games they play first. Data only: data/legends.js and data/bosses.js add all of it
// to their own lists while the overhaul is on, and nothing here is reachable while it is off. The rules the guardians
// fight by are in rpg/bossrules.js, their games in game/guardtalk.js, the weapons' models in render/legend_new.js.
// Every name, look, power, guardian and place is this game's own invention; none is from the story.

export const NEW_KINDS = ['scepter', 'rapier', 'scythe', 'javelin', 'warhammer', 'orb', 'grimoire', 'fans'];
// their share of the longsword's damage (data/legends.js RATIO)
export const NEW_RATIO = { scepter: 0.5, rapier: 0.85, scythe: 1.25, javelin: 0.95, warhammer: 1.4, orb: 0.3, grimoire: 0.3, fans: 0.9 };

export const NEW_SPECS = [
  // ---------------------------------------------------------------- scepter (Wisdom, holy)
  ['scepter', 'A', 'almoners_rod', 'The Almoner\'s Rod', { metal: 'silver', mdef: 4, mods: { healPct: 0.08, regen: 0.02 } },
    'A plain silver rod with a little bowl for a head, worn smooth by hands that put coins in it. It has never once been used to strike a beggar.'],
  ['scepter', 'B', 'morningtide', 'Morningtide', { metal: 'gold', extra: ['holy', 10], mods: { healPct: 0.1, bane: { undead: 0.3 } } },
    'A gold rod with the sun half risen on its head. The dead turn their faces from it, as they would from a window.'],
  ['scepter', 'C', 'mercy_unasked', 'Mercy Unasked', { metal: 'mithril', mp: 60, mods: { healPct: 0.15, mpRegen: 0.03, fort: 8 } },
    'A white scepter with two open hands for a crown. Its bearers heal people who did not ask, and some who told them not to.'],
  ['scepter', 'W', 'first_morning', 'The First Morning', { metal: 'gold', mp: 100, extra: ['holy', 15], mods: { healPct: 0.2, mpRegen: 0.04, bane: { undead: 0.35 } }, grants: ['first_morning_rise'] },
    'A rod of pale gold with a drop of light caught in its crown. The tale is that it is what was left over when the first morning had been made.'],
  // ---------------------------------------------------------------- rapier (Dexterity)
  ['rapier', 'A', 'civil_answer', 'A Civil Answer', { metal: 'steel', mods: { counter: 0.12 } },
    'A courtier\'s rapier with a plain cup guard. Whatever is said to its owner, this is how they reply.'],
  ['rapier', 'B', 'swallowtail', 'Swallowtail', { metal: 'mithril', w: { crit: 16 }, eva: 5, mods: { move: 1 } },
    'A rapier forked for its last inch like a swallow\'s tail. It turns in the air when it should not be able to.'],
  ['rapier', 'C', 'winterthorn', 'Winterthorn', { metal: 'cold', w: { crit: 15 }, extra: ['cold', 13], onHits: [['slow', 0.3, 2]], mods: { critDmg: 0.3 } },
    'A needle of blue ice that has never melted, in a guard of black thorns. The wounds it makes are very small and very cold.'],
  ['rapier', 'W', 'no_return', 'The Point of No Return', { metal: 'star', w: { crit: 22, critMult: 2.25 }, extra: ['arcane', 13], mods: { ignoreDef: 0.35, critDmg: 0.4 }, grants: ['no_return_thrust'] },
    'A rapier whose point is so fine it cannot be seen. You find out where it ends by being further along than that.'],
  // ---------------------------------------------------------------- scythe (Strength and Intelligence)
  ['scythe', 'A', 'gleaners_moon', 'The Gleaner\'s Moon', { metal: 'steel', mods: { killHeal: 0.1 } },
    'A field scythe with a blade like a thin moon. Its first owner went out at night, after the reapers, for what they had left.'],
  ['scythe', 'B', 'fallowmaker', 'Fallowmaker', { metal: 'dark', extra: ['negative', 12], onHits: [['fester', 0.3, 3]] },
    'A scythe of black iron. Nothing has grown on the ground it was forged on, and nothing closes in a wound it has made.'],
  ['scythe', 'C', 'quiet_harvest', 'Quiet Harvest', { metal: 'mithril', mods: { matkPct: 0.08, atkPct: 0.08 }, onHits: [['silence', 0.25, 2]] },
    'A pale scythe that makes no sound at all, not through the air and not through anything else. Nor do those it cuts.'],
  ['scythe', 'W', 'worlds_autumn', 'Autumn of the World', { metal: 'gold', extra: ['negative', 16], mods: { atkPct: 0.12, matkPct: 0.12, drain: 0.12 }, grants: ['worlds_autumn_fall'] },
    'A scythe with a blade the red and gold of the last leaves. Whatever it passes over remembers, all at once, that it was always going to end.'],
  // ---------------------------------------------------------------- javelin (Strength and Dexterity)
  ['javelin', 'A', 'drovers_luck', 'Drover\'s Luck', { metal: 'wood', w: { acc: 8 }, mods: { crit: 5 } },
    'An ash javelin with a red cord, thrown by a cattle drover at a wolf, in the dark, in the rain, from a moving cart.'],
  ['javelin', 'B', 'cloudsplitter', 'Cloudsplitter', { metal: 'mithril', extra: ['lightning', 12], onHits: [['stun', 0.12, 1]] },
    'A javelin with a jagged head like a bolt of lightning. Throw it up and it rains a moment later.'],
  ['javelin', 'C', 'longfall', 'Longfall', { metal: 'dark', mods: { ignoreDef: 0.3, range: 1 } },
    'A black javelin of something much heavier than iron. Thrown, it does not fly so much as fall sideways.'],
  ['javelin', 'W', 'sunchaser', 'Sunchaser', { metal: 'flame', w: { acc: 8 }, extra: ['fire', 16], mods: { atkPct: 0.15, move: 1, range: 1 }, grants: ['sunchaser_cast'] },
    'A javelin of red gold, still warm. Someone threw it after the setting sun once, and it is said that it caught up.'],
  // ---------------------------------------------------------------- warhammer (Strength)
  ['warhammer', 'A', 'gatebreaker', 'Gatebreaker', { metal: 'steel', onHits: [['def_down', 0.25, 2, 0.2]] },
    'A siege hammer with splinters of a city gate still in its face. Doors are nervous of it.'],
  ['warhammer', 'B', 'anvils_grudge', 'The Anvil\'s Grudge', { metal: 'orichalcum', extra: ['fire', 11], mods: { atkPct: 0.1 } },
    'A hammer forged out of the anvil it was meant to be made on. It has been struck ten thousand times and is owed every one of them.'],
  ['warhammer', 'C', 'giants_debt', 'Giant\'s Debt', { metal: 'adamantite', hpPct: 0.06, onHits: [['stun', 0.25, 1]], mods: { fort: 8 } },
    'A giant\'s knuckle bone bound to a haft in black iron. The giant said that it would be back for it.'],
  ['warhammer', 'W', 'worldforge', 'Worldforge', { metal: 'flame', hpPct: 0.08, extra: ['fire', 18], mods: { atkPct: 0.18, ignoreDef: 0.2 }, grants: ['worldforge_strike'] },
    'A smith\'s hammer, glowing white along one edge. There is a mountain range, somewhere, with the marks of its face in it.'],
  // ---------------------------------------------------------------- crystal orb (Intelligence and Wisdom)
  ['orb', 'A', 'rainwatcher', 'Rainwatcher', { metal: 'cold', mp: 40, mods: { mpRegen: 0.03, dmgType: { cold: 0.12 } } },
    'A ball of clear glass with a small rain falling inside it. On the day before a storm it falls upward.'],
  ['orb', 'B', 'unblinking_eye', 'The Unblinking Eye', { metal: 'gold', w: { acc: 8, crit: 8 }, mp: 40, onHits: [['blind', 0.2, 2]], mods: { matkPct: 0.06 } },
    'An amber globe with a dark slit in it that follows you round the room. It has seen how this ends.'],
  ['orb', 'C', 'drowned_moon', 'The Drowned Moon', { metal: 'mithril', mp: 80, extra: ['cold', 10], mods: { matkPct: 0.1, mpRegen: 0.03 } },
    'A moon the size of an apple at the bottom of a globe of black water. Now and then something swims across it.'],
  ['orb', 'W', 'held_moment', 'The Held Moment', { metal: 'star', mp: 140, extra: ['arcane', 13], mods: { matkPct: 0.16, mpRegen: 0.05 }, grants: ['held_moment_stop'] },
    'A globe with one moment stopped inside it: a bird, a falling cup, a hand held out. Look long enough and it is your hand.'],
  // ---------------------------------------------------------------- grimoire (Intelligence)
  ['grimoire', 'A', 'marginalia', 'Marginalia', { metal: 'wood', mp: 50, mods: { mpRegen: 0.03 } },
    'A dull book on drainage that nine archmages have used for scrap paper. Nobody has ever read the middle of a page.'],
  ['grimoire', 'B', 'small_hours', 'The Book of Small Hours', { metal: 'dark', mp: 50, extra: ['negative', 9], onHits: [['sleep', 0.15, 1]], mods: { dmgType: { negative: 0.2 } } },
    'A black book that can only be read between midnight and dawn. Its last chapter is about whoever is reading it.'],
  ['grimoire', 'C', 'ash_testament', 'The Ash Testament', { metal: 'flame', mp: 70, extra: ['fire', 11], onHits: [['burn', 0.3, 3, 12]], mods: { matkPct: 0.1, dmgType: { fire: 0.15 } } },
    'A book burned in three cities, whose pages are ash and still legible. It does not hold it against anyone. It does remember the cities.'],
  ['grimoire', 'W', 'elsewhere_atlas', 'The Atlas of Elsewhere', { metal: 'star', mp: 130, extra: ['arcane', 14], mods: { matkPct: 0.18, mpRegen: 0.04, range: 1 }, grants: ['elsewhere_fold'] },
    'A great book of maps, every one of them exact, of places that are nowhere. Fold a page and two of those places touch.'],
  // ---------------------------------------------------------------- war fans (Dexterity and Charisma)
  ['fans', 'A', 'paper_cranes', 'The Paper Cranes', { metal: 'wood', eva: 6, mods: { counter: 0.1 } },
    'Two white fans folded from paper that will not tear, with a flight of cranes across them. There is one crane more than there was yesterday.'],
  ['fans', 'B', 'red_leaf_pair', 'The Red Leaf Pair', { metal: 'flame', extra: ['fire', 9], onHits: [['bleed', 0.35, 3, 10]] },
    'Two fans of maple red with steel in their ribs. A dancer who used them was asked what the red was for, and said: so that you do not see it.'],
  ['fans', 'C', 'swallow_court', 'The Swallow Court', { metal: 'mithril', w: { crit: 18 }, eva: 6, mods: { critDmg: 0.35, move: 1 } },
    'Two fans of blue-black feathers over blades as thin as grass. Open them and the air is full of wings.'],
  ['fans', 'W', 'curtainfall', 'Curtainfall', { metal: 'gold', w: { crit: 18 }, eva: 10, extra: ['sonic', 13], mods: { atkPct: 0.15, counter: 0.12 }, grants: ['curtainfall_bow'] },
    'Two fans of heavy red velvet and gold, that open the way a curtain does. When they close, whatever was happening is over.'],
];

// The World weapons' powers (data/legends.js LEGEND_ABILITIES)
export const NEW_LEGEND_ABILITIES = {
  first_morning_rise: { name: 'The First Morning', kind: 'heal', school: 'divine', item: 'first_morning', mp: 55, cd: 5, target: 'self', aoe: 5, allies: true, power: 1.8, base: 130, stat: 'heal', energy: 'none', cleanse: ['poison', 'fester', 'burn', 'bleed', 'blind', 'slow', 'fear', 'sleep'], status: [['bless', 1, 3]],
    desc: 'The First Morning. It is morning, and nothing has gone wrong yet: you and every ally within 5 cells (living or dead) heal 130 + 180% of your Healing power, are cured of poison, festering, burning, bleeding, blindness, slowing, fear and sleep, and are Blessed for 3 turns.' },
  no_return_thrust: { name: 'The Point of No Return', kind: 'melee', school: 'martial', item: 'no_return', sp: 18, cd: 4, range: 1, hits: 5, power: 0.55, ignoreDef: 0.6, dtype: 'weapon', target: 'enemy', status: [['bleed', 0.3, 3, 12]],
    desc: 'The Point of No Return. Five thrusts through the same hole at an adjacent foe, each rolled on its own for 55% weapon damage (275% if all land), ignoring 60% of their defence, each with a 30% chance to make them Bleed.' },
  worlds_autumn_fall: { name: 'Autumn of the World', kind: 'melee', school: 'martial', item: 'worlds_autumn', sp: 20, cd: 4, target: 'self', aoe: 2, power: 1.6, lifesteal: 0.2, dtype: 'negative', status: [['atk_down', 0.6, 3, 0.25]],
    desc: 'Autumn of the World. The leaves come down all round you: every foe within 2 cells takes 160% weapon damage as negative damage, you take back 20% of it as life, and each has a 60% chance to deal 25% less damage for 3 turns.' },
  sunchaser_cast: { name: 'Chase the Sun', kind: 'ranged', school: 'martial', item: 'sunchaser', sp: 20, cd: 4, range: 10, aoe: 1, power: 2.0, dtype: 'fire', target: 'enemy', status: [['burn', 0.5, 3, 16]],
    desc: 'Sunchaser. Throw it as far as anything has ever been thrown: a foe up to 10 cells away and every foe next to it take 200% weapon damage as fire damage, with a 50% chance to Burn for 3 turns. It is back in your hand before they have finished.' },
  worldforge_strike: { name: 'Strike While It Is Hot', kind: 'melee', school: 'martial', item: 'worldforge', sp: 22, cd: 4, range: 1, aoe: 1, power: 2.1, dtype: 'fire', target: 'enemy', status: [['def_down', 1, 3, 0.35]], ground: ['fire', 2],
    desc: 'Worldforge. Bring the white edge down on an adjacent foe and every foe next to it: 210% weapon damage as fire damage, their Defence falls by 35% for 3 turns, and the ground there burns for 2 turns.' },
  held_moment_stop: { name: 'Hold the Moment', kind: 'spell', school: 'arcane', item: 'held_moment', mp: 55, cd: 6, range: 9, aoe: 2, power: 1.9, base: 130, stat: 'matk', dtype: 'arcane', target: 'enemy', status: [['stun', 0.4, 1], ['slow', 0.7, 2]],
    desc: 'The Held Moment. Stop the moment round a foe within 9 cells: they and every foe within 2 cells take 130 + 190% of your Spell power as arcane damage, with a 40% chance to be Stunned for 1 turn and a 70% chance to be Slowed for 2.' },
  elsewhere_fold: { name: 'Fold the Map', kind: 'spell', school: 'arcane', item: 'elsewhere_atlas', mp: 55, cd: 5, range: 11, aoe: 2, power: 2.4, base: 150, stat: 'matk', dtype: 'arcane', target: 'enemy', status: [['root', 0.5, 2]],
    desc: 'The Atlas of Elsewhere. Fold the page they are standing on: a foe within 11 cells and every foe within 2 cells of it take 150 + 240% of your Spell power as arcane damage, with a 50% chance to be Rooted for 2 turns.' },
  curtainfall_bow: { name: 'Curtain', kind: 'melee', school: 'martial', item: 'curtainfall', sp: 20, cd: 4, target: 'self', aoe: 2, hits: 3, power: 0.6, dtype: 'weapon', status: [['blind', 0.35, 2]], selfStatus: [['eva_up', 1, 2, 20]],
    desc: 'Curtainfall. Take your bow: every foe within 2 cells is struck three times, each rolled on its own for 60% weapon damage (180% if all land) with a 35% chance to be Blinded, and you are 20 harder to hit for 2 turns.' },
};
// blows of the guardians' own (data/abilities.js)
export const NEW_GUARD_ABILITIES = {
  runners_cast: { name: 'Running Cast', kind: 'ranged', school: 'martial', sp: 8, cd: 2, range: 8, power: 1.7, dtype: 'weapon', target: 'enemy', desc: 'The Long Runner\'s. Throw at a dead run: one foe within 8 cells takes 170% weapon damage.' },
  thrown_rubbish: { name: 'Rubbish!', kind: 'ranged', school: 'martial', sp: 6, cd: 1, range: 8, power: 1.2, dtype: 'slash', target: 'enemy', status: [['bleed', 0.4, 2, 12]], desc: 'The White-Heat Smith\'s. Throw a sword that was not good enough at a foe within 8 cells: 120% weapon damage as slashing damage, with a 40% chance to make them Bleed for 2 turns.' },
  long_lunge: { name: 'Long Lunge', kind: 'ranged', school: 'martial', sp: 8, cd: 2, range: 3, power: 1.6, critBonus: 15, dtype: 'weapon', target: 'enemy', desc: 'The Courteous Blade\'s. A lunge at full stretch: one foe within 3 cells takes 160% weapon damage with +15% critical chance.' },
};

// The guardians (data/legends.js RELIC_MONSTERS). G is that file's own shape for one.
const NOFEEL = ['fear', 'charm', 'sleep', 'poison', 'bleed'];
export const newGuardians = (G) => ({
  dawn_regent: G('The Dawn Regent', 'skeleton', { armor: 'robe', armorCol: 0xf4ead0, cape: 0xb02a2a, helm: 'crown', weapon: 'scepter', metal: 'gold', sig: 'mercy_unasked', shield: false, scale: 1.6 }, ['undead'],
    { hp: 8.4, atk: 1.6, def: 2.2, mag: 2.6, eva: 8, move: 4, ranged: 6, abilities: ['attack', 'holy_smite', 'holy_light', 'first_morning_rise', 'protection', 'war_shout'], dtype: 'holy', resist: { holy: 0, negative: 0, poison: 0 }, immune: NOFEEL },
    'A steward\'s bones in a borrowed crown, who was told to mind the throne until morning. That was a great many mornings ago, and nobody has relieved him. He keeps the First Morning, and he issues decrees.'),
  courteous_blade: G('The Courteous Blade', 'soldier', { race: 'ghost', sex: 'm', armor: 'cloth', sets: { body: ['swordsman', 4], hands: ['swordsman', 4] }, helm: 'none', weapon: 'rapier', metal: 'cold', sig: 'winterthorn', shield: false, scale: 1.5 }, ['undead'],
    { hp: 8.0, atk: 3.1, def: 1.9, eva: 30, move: 6, ranged: 3, abilities: ['attack', 'long_lunge', 'no_return_thrust', 'instantaneous_flash', 'evasion'], dtype: 'pierce', resist: { holy: 1.5, negative: 0.5, poison: 0 }, immune: NOFEEL },
    'A fencing master\'s ghost with a very good tailor. He taught at a school that stood on this field, and has never let the lesson end. He keeps the Point of No Return.'),
  leaf_gatherer: G('The Leaf-Gatherer', 'autumn_oak', { scale: 1.5 }, ['beast'],
    { hp: 9.2, atk: 3.1, def: 2.3, mag: 1.8, eva: 2, move: 4, abilities: ['attack', 'worlds_autumn_fall', 'grave_cleave', 'entangle', 'barkskin'], dtype: 'slash', resist: { fire: 1.5, blunt: 0.75, negative: 0.5 } },
    'An old tree that got up one autumn to tidy after itself. It goes through the forest with a scythe, gathering what has fallen, and has never seen why that should stop at leaves. It keeps the Autumn of the World.'),
  long_runner: G('The Long Runner', 'soldier', { race: 'werewolf', sex: 'f', armor: 'leather', armorCol: 0xa84a1a, cape: 0xe8c04a, helm: 'none', weapon: 'javelin', metal: 'dark', sig: 'longfall', shield: false, scale: 1.55 }, ['humanoid'],
    { hp: 7.8, atk: 2.9, def: 1.9, eva: 24, move: 8, ranged: 6, abilities: ['attack', 'runners_cast', 'sunchaser_cast', 'called_shot', 'evasion'], dtype: 'pierce', resist: { fire: 0.5, cold: 1.25 } },
    'A courier who was given a javelin and told to take it to the sun, and set off after it at a run. She has been round a good many times. She keeps Sunchaser, for now, and cannot stop to talk.'),
  white_smith: G('The White-Heat Smith', 'soldier', { race: 'dwarf', sex: 'm', armor: 'leather', armorCol: 0x4a2a1a, sets: { body: ['warrior', 4], hands: ['warrior', 4], feet: ['warrior', 4] }, helm: 'none', beard: true, weapon: 'hammer', metal: 'adamantite', sig: 'giants_debt', shield: false, scale: 2.2 }, ['humanoid'],
    { hp: 9.6, atk: 3.3, def: 2.7, eva: -8, move: 3, abilities: ['attack', 'power_strike', 'worldforge_strike', 'thrown_rubbish', 'giant_stomp', 'iron_skin'], dtype: 'blunt', resist: { fire: 0.25, cold: 1.25, slash: 0.75 } },
    'A dwarf who worked so long at one fire that he grew to fit the job. He has never finished a piece he was happy with, and has never stopped. He keeps Worldforge, and he will want to see your weapon.'),
  clockless_one: G('The Clockless One', 'elder_lich', { armor: 'robe', armorCol: 0x20304a, cape: 0xc8b070, helm: 'cowl', skin: 0x8ab0c8, weapon: 'orb', metal: 'mithril', sig: 'drowned_moon', scale: 1.5 }, ['humanoid'],
    { hp: 8.2, atk: 1.3, def: 2.0, mag: 2.7, eva: 12, move: 4, ranged: 7, abilities: ['magic_arrow', 'ruin_bolt', 'held_moment_stop', 'lightning', 'protection'], dtype: 'arcane', resist: { arcane: 0.5, poison: 0.5 } },
    'A robed figure who has come loose from what o\'clock it is, and answers questions a little before they are asked. It keeps the Held Moment, or will, or did.'),
  lost_cartographer: G('The Lost Cartographer', 'goblin_mage', { armor: 'leather', armorCol: 0x6a5030, sets: { body: ['ranger', 4], hands: ['ranger', 4], feet: ['ranger', 4] }, helm: 'hood', weapon: 'grimoire', metal: 'flame', sig: 'ash_testament', scale: 2.0 }, ['humanoid'],
    { hp: 8.4, atk: 1.4, def: 2.2, mag: 2.7, eva: 6, move: 4, ranged: 7, abilities: ['magic_arrow', 'ruin_bolt', 'elsewhere_fold', 'fireball', 'earthquake'], dtype: 'arcane', resist: { arcane: 0.5 } },
    'A very large goblin in walking boots with a very large book of maps. He came out to survey this corner of the land, and is sure that he is somewhere else. He keeps the Atlas of Elsewhere.'),
  every_part: G('The Player of Every Part', 'cultist', { race: 'dark_elf', sex: 'm', armor: 'robe', armorCol: 0x8a1626, sets: { body: ['bard', 4], hands: ['bard', 4], feet: ['bard', 4] }, helm: 'none', faceMask: 'plain', weapon: 'fans', metal: 'mithril', sig: 'swallow_court', scale: 1.5 }, ['humanoid'],
    { hp: 8.0, atk: 2.9, def: 1.9, mag: 1.8, eva: 26, move: 6, abilities: ['attack', 'curtainfall_bow', 'evernoon_flare', 'instant_slash', 'taunt', 'evasion'], dtype: 'slash', resist: { sonic: 0.5, negative: 0.75 } },
    'An actor whose company left him on this field after a bad review. He has gone on with the play, in every part, to an audience that nobody else can see and everybody can hear. He keeps Curtainfall.'),
});

// [kind, World weapon, guardian, x, z, name, ring's stone, its crown, escorts, guards, hint] (data/legends.js S)
export const NEW_SITES = [
  ['scepter', 'first_morning', 'dawn_regent', 76, 808, 'The Regent\'s Morning', 'MARBLE', 'GOLD', [['sun_herald', 2], ['old_guarder', 1]], [['old_guarder', 2]], 'The lid is stamped with a rising sun and a great many seals, one on top of the other. Someone in a crown is still adding to them.'],
  ['rapier', 'no_return', 'courteous_blade', 292, 856, 'The Fencing Floor', 'STONEBRICK', 'LANTERN', [['skeleton_warrior', 3]], [['wraith', 2]], 'A thin white line is scratched across the lid, and there is a ghost standing exactly behind it with his heels together.'],
  ['scythe', 'worlds_autumn', 'leaf_gatherer', 478, 148, 'The Raked Glade', 'MOSS', 'LOG', [['ogre', 2], ['dire_wolf', 1]], [['ogre', 2]], 'Leaves lie on the lid in every season, raked into a neat pile. The one who raked them has a scythe.'],
  ['javelin', 'sunchaser', 'long_runner', 412, 892, 'The Turning Post', 'STONE', 'LANTERN', [['dire_wolf', 3]], [['hell_hound', 2]], 'A path has been worn right round the casket, a foot deep, by someone running. You can hear them coming round again.'],
  ['warhammer', 'worldforge', 'white_smith', 802, 298, 'The Unfinished Forge', 'DARKSTONE', 'BLOODSTONE', [['relic_golem', 3]], [['relic_golem', 2]], 'The casket is too hot to touch, and rings, now and then, as if it had been struck. Its smith has not put his hammer down.'],
  ['orb', 'held_moment', 'clockless_one', 862, 844, 'The Stopped Hour', 'MARBLE', 'CRYSTAL', [['wraith', 2], ['grave_lich', 1]], [['chain_wraith', 2]], 'The dust over the casket hangs in the air and does not fall. Someone is about to tell you why, and already has.'],
  ['grimoire', 'elsewhere_atlas', 'lost_cartographer', 40, 124, 'The Wrong Corner', 'COBBLE', 'BOOKSHELF', [['ogre', 2], ['troll', 1]], [['ogre', 2]], 'The lid is covered in chalk arrows, all of them labelled NORTH, no two the same way. Someone is arguing with a map.'],
  ['fans', 'curtainfall', 'every_part', 652, 448, 'The Empty House', 'STONEBRICK', 'LANTERN', [['imp', 3]], [['shadow_demon', 2]], 'Red velvet is nailed over the lid, and when you come near it there is applause.'],
];

// Tier A in the shops, tier B (and now and then C) from the strongest monsters that come back
export const NEW_LEGEND_SHOPS = [
  ['temple', 'orichalcum', ['almoners_rod']],
  ['smith', 'orichalcum', ['gatebreaker', 'drovers_luck']],
  ['smith', 'adamantite', ['civil_answer', 'gleaners_moon']],
  ['magic', 'orichalcum', ['marginalia']],
  ['magic', 'adamantite', ['rainwatcher']],
  ['armor', 'adamantite', ['paper_cranes']],
];
export const NEW_LEGEND_DROPS = {
  vampire_bride: ['fans'], frost_dragon: ['javelin'], death_knight: ['scythe'], troll: ['warhammer'], elder_lich: ['scepter', 'grimoire'], eight_edge: ['rapier'], soul_eater: ['orb'],
};

// ------------------------------------------------------------------ who the guardians are (data/bosses.js BOSSES)
export const NEW_BOSSES = {
  dawn_regent: {
    title: 'Steward Until Morning', voice: 'fussy, official, desperately tired',
    greet: 'The skeleton in the crown holds up one finger without looking at you, and finishes writing. He stamps it. He stamps the stamp. "Audiences," he says, "are held at dawn." He looks at the sky, which is no help. "It is always about to be dawn. Very well. State your names, your business, and by whose leave you are standing."',
    ask: [['"Who are you minding the throne for?"', '"His Majesty. He stepped out." The Regent straightens a pile of very old paper. "\'Until morning,\' he said. \'Let nobody do anything until morning.\' I have been as good as his word. I have stopped a great many people from doing a great many things."']],
    game: 'regent_says', rule: 'regents_decree',
    tell: 'Every turn the Dawn Regent issues a new decree against whatever your side has just been doing most: that nobody shall walk, that nobody shall work magic, or that nobody shall strike at arm\'s length. Whoever breaks it pays for it when their turn ends, and he heals. Keep a decree and he lets his guard down; keep two running and he has nothing left to say, and loses his turn.',
    lines: { start: 'By order!', half: 'I shall have to write this DOWN.', low: 'Is it... is that the sun?', death: 'Relieved... of duty...' },
  },
  courteous_blade: {
    title: 'Master of the Fencing Floor', voice: 'impeccably polite; corrects your posture',
    greet: 'The ghost behind the line brings his heels together and salutes you, wrist, elbow, shoulder, as if someone were marking him on it. "Good day. You are late, but you have come, and that is most of it. Feet a little further apart, if you would." He waits until you have done it. "Thank you. Now I can kill you properly."',
    ask: [['"What do you teach?"', '"Distance." He holds out his arm, and the point of the blade stops exactly at your collar. "This is my measure. Stand in it and you are mine. Come inside it, right up to me, which nobody likes to do, and I am an old man with a long pin." He coughs. "And watch the eyes, never the shoulder. Shoulders lie. Mine lie beautifully."']],
    game: 'feint', rule: 'fencing_measure',
    tell: 'The Courteous Blade fights at his measure. Anyone two or three cells from him he hits half as hard again. From four cells or more, he turns aside half of everything you throw at him. Stand right next to him and you are inside his guard: he hits far softer and takes a quarter more. Each turn he steps back to his measure.',
    lines: { start: 'En garde, if you please.', half: 'Oh, very good. Again.', low: 'You came inside. Nobody ever comes inside.', death: 'Class... dismissed.' },
  },
  leaf_gatherer: {
    title: 'Who Tidies the Forest', voice: 'slow, gentle, houseproud',
    greet: 'You took it for a tree until it leaned on its scythe. "Mind," it says, in a voice like a branch bending, and points at your feet. You are standing on a pile of leaves. It waits for you to step off, and then puts back, one at a time, the four that moved. "There," it says. "I have only just done this part."',
    ask: [['"What do you do with the leaves?"', '"Gather them." It thinks for a while. A bird lands on it, and leaves. "Things fall. Somebody has to go round after." It looks at you, not unkindly. "You are all going to fall as well. You need not worry about that. I will come round."']],
    game: 'catch_leaf', rule: 'falling_leaves',
    tell: 'It is always autumn round the Leaf-Gatherer. A leaf settles on each of you every time your turn comes round, and on its every fourth turn it gathers them: each leaf on you takes a piece of your health with it. End your turn beside a friend and you brush two leaves off each other.',
    lines: { start: 'Hold still. This is the tidying.', half: 'Oh, now look. Bark everywhere.', low: 'Is it my turn to fall, then?', death: 'Somebody... go round... after...' },
  },
  long_runner: {
    title: 'Who Is Going to Catch the Sun', voice: 'breathless, cheerful, never finishes a sentence',
    greet: 'Something goes past you, very fast, and a voice goes with it: "Can\'t stop!" You wait. A little while later it comes round again from the other side. "Can\'t stop! Is it setting? It\'s setting, isn\'t it! I nearly had it at the—" and she is gone. The third time round, she runs on the spot. "All right! Quickly! What!"',
    ask: [['"Why are you running?"', '"Delivery!" She holds up a javelin of red gold without slowing her feet. "For the sun! It dropped it! I\'ve been that close!" She shows you, with two fingers, and trips over a root, and is up again. "Mustn\'t stop. If I\'m stopped I\'m hopeless. I fall straight over. Don\'t tell anyone that!"']],
    game: 'footrace', rule: 'long_run',
    tell: 'The Long Runner never stands still. After each of her turns she is off again across the field, and each run makes her next blows heavier. But stop her and she goes straight over: if she starts her turn slowed or rooted, or with two of you beside her, she falls flat, loses her turn and all her speed, and takes half as much again until her next one.',
    lines: { start: 'Keep up!', half: 'Ow! Can\'t stop! Ow!', low: 'Is it... going down? I can\'t see it...', death: 'Tell it... I was... that close...' },
  },
  white_smith: {
    title: 'Who Has Never Finished', voice: 'gruff craftsman, looks at everything as work',
    greet: 'The dwarf is three times the size that a dwarf should be, and does not look up from his anvil. CLANG. "Shut the door." There is no door. CLANG. He holds what he is making up to the light, a sword that a king would weep over, looks along it, and drops it on a heap of others. "Rubbish," he says. "What\'ve you got? Show me what you\'ve got."',
    ask: [['"What are you making?"', '"Dunno yet. Something right." He puts the hammer back in the fire. It comes out white. "It gets so hot, see, there\'s only the one good blow in it. Then it wants quenching, and I\'m stood here like a lemon." He looks at the hammer. "A bucket of water, that\'s the real enemy. Cold. Anything cold. Can\'t work with cold."']],
    game: 'appraise', rule: 'white_heat',
    tell: 'The Smith\'s hammer heats up with each of his turns, and his blows with it. White hot, on its fourth, it comes down on everyone within 2 cells of him and leaves the ground burning; then it must be quenched, and until his next turn he takes more than half as much again. Cold and ice cool the hammer. Fire only heats it.',
    lines: { start: 'Right. Let\'s see what you\'re made of.', half: 'There\'s a crack in me. Good. Means I\'m not cast.', low: 'Nearly... nearly had it right...', death: 'That\'ll... do.' },
  },
  clockless_one: {
    title: 'Who Has Already Met You', voice: 'answers before the question; mild, out of order',
    greet: '"No, I am not," the robed figure says, "and yes, you may, and I am sorry about your friend." It turns round. "Hello. You were about to ask whether I was dangerous, and whether you might sit down, and then something that you have not thought of yet." It looks into the globe in its hand. "Ah. We do fight. I had hoped I was remembering somebody else."',
    ask: [['"What is in the globe?"', '"A moment. I go back to it." It puts the globe down on the grass and steps away from it, and then, without having moved, is standing where the globe is. "So. If ever you see me leave a moment lying about, do not stand looking at me. Stand on it. It is very awkward to go back to a place with someone in it."']],
    game: 'backwards', rule: 'stopped_moment',
    tell: 'Every other turn the Clockless One leaves a moment of itself some way off, marked in gold. On its next turn it goes back to that moment, and takes back more than half of the health it has lost since. If one of you is standing on the mark, there is nowhere to go back to: it is hurt badly and stunned.',
    lines: { start: 'This is where it starts. I think.', half: 'I remember this hurting more.', low: 'Oh. This is the one I could not find.', death: 'Hello. You must be...' },
  },
  lost_cartographer: {
    title: 'Who Is Certainly Not Lost', voice: 'irritable, certain, wrong',
    greet: 'An enormous goblin in walking boots is turning an enormous map round and round. "Don\'t tell me," he says. "Don\'t tell me. That," he points at a hill, "is the sea." He looks at the hill. He looks at the map. He turns it over. "You\'re standing in the sea," he tells you, with some satisfaction. "Everyone wants to know the way, and nobody wants to be told."',
    ask: [['"May I see the map?"', '"You may not. You\'d crease it." He clutches it. "It\'s the creases that do it. Fold a page and two places touch, see, and whoever\'s standing in the crease..." He claps his great hands shut, and winces. "Did it to myself once. Stood on my own fold like an apprentice. Three days before I could feel my nose."']],
    game: 'bearings', rule: 'folded_map',
    tell: 'Every other turn the Lost Cartographer draws a crease across the field, three cells wide. On his next turn he folds the map: everyone standing in the crease is crushed and thrown to the other side of him. Get out of it. He forgets that he is standing on his own map: if he is in the crease himself when it folds, he is caught in it, hurt badly and stunned.',
    lines: { start: 'You are not on my map!', half: 'That was load-bearing, that rib.', low: 'I know EXACTLY where I am!', death: 'You are... here.' },
  },
  every_part: {
    title: 'Every Night, to a Full House', voice: 'grand old ham; narrates himself',
    greet: 'A masked figure in red velvet stands alone in the field with his arms out. Nobody is there. Everybody claps. He holds it, and holds it, and then lets them stop. "You," he tells you, in a voice made to reach the back of something, "are the ones who were late. Never mind! You shall be IN it." There is a thrilled murmur from the empty grass.',
    ask: [['"Who is clapping?"', '"My public." He bows to the grass, and it sighs. "They adore me. They would adore anyone, the darlings, so long as it is something NEW. Do a thing once and they weep. Do it twice running," he lowers his voice, "and they throw things. I have been hit with a cabbage in four kingdoms. Vary the business, dear heart. Always vary the business."']],
    game: 'audition', rule: 'full_house',
    tell: 'A crowd that nobody can see is watching, and it wants something new. Do something different from what you did on your last turn and it cheers. Do the same thing twice running and it boos, and whatever it throws at you hurts. Eight cheers and the house is yours: your side is healed and hits a quarter harder for 2 turns. If the house is bored when his turn comes, he takes it back, and hits harder himself.',
    lines: { start: 'Places, please!', half: 'A flesh wound! They LOVE it!', low: 'The death scene... I do a wonderful death scene...', death: 'And... curtain.' },
  },
};
