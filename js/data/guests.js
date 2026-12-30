import { personal, roads } from './jujutsu.js';
// The guests' own classes under the class tree (docs/CLASS_PLAN.md "Guests"; the owner's rules, behind
// data/overhaul.js): Frieren, Rudeus, Rimuru and Trap Trick, each with three bases (Hellsing with six) of three branches that are theirs
// alone, and, for two of them, a partner in battle with a line of its own: Trap Trick's black cat and Rimuru's Tempest
// Dragon. The rows are data/tree.js's (which reads them in), with two words more:
//   gives: { level: [skills] }   taught outright, beside the three to choose from: what the class cannot be without
//   was:   the class of before (data/classes.js, trick.js, greyrat.js) that it takes the place of
// The kits are in data/kits/guest_*.js. A side is counted by itself: among a guest's own three bases all may be maxed,
// the advancements come from one and one awakening may be had, whatever they took of the jobs everyone has ('own'); a
// partner's line ('pet') is counted apart from that, and their people's as anyone's.

import { GUN_KINDS } from './guns.js';

// Rimuru's stages of before, by the level each opened at (data/classes.js TEMPEST)
const stage = (...l) => l.map((n) => `tempest_${n}`);
// What his body comes to by itself, by his whole level, whichever classes he takes: what those stages taught him
// (rpg/character.js knownAbilities; his shapes go by the same: a human's at 5, the last at 75).
export const EVOLVES = {
  // Hellsing's signature arts, his whatever he takes (data/hellsing.js)
  hellsing: { 1: ['bloodsense', 'crimson_step'], 10: ['silver_judgment'], 25: ['chains_of_absolution'], 40: ['death_denied'], 55: ['sanguine_dominion'], 70: ['eclipse_form'], 90: ['requiem_of_the_damned'] },
  rimuru: { 1: ['tempest_predator', 'tempest_sage', 'tempest_regen'], 5: ['evasion'], 15: ['dissolve'], 30: ['magic_shield'], 50: ['fly'], 75: ['tempest_raphael', 'tempest_beelzebuth'], 100: ['greater_teleportation'] },
};

export const GUEST_ROWS = {
  ...personal,
  frieren: {
    own: {
      battle_mage: { n: 'Battle Mage', arm: 'cloth', w: ['staff', 'wand', 'grimoire'], s: [4, 6, 2, 0.25], g: { int: 0.5, wis: 0.35 }, cast: ['arcane'], was: ['elementalist'], gives: { 1: ['brawn'] },
        d: 'Frost, lightning and fire, for when there are a great many of them. She has had a thousand years to get quick at it.',
        adv: {
          mana_specialist: { n: 'Mana Specialist', s: [4, 7, 1, 0.25], g: { int: 0.5, wis: 0.4 }, cast: ['arcane'], was: ['mana_specialist'], d: 'She keeps nearly all of her mana where nobody can see it. They think she is an ordinary mage, right up to the end.',
            wake: { ancient_magus: { n: 'Ancient Magus', s: [5, 10, 1, 0.3], g: { int: 0.7, wis: 0.5 }, cast: ['arcane'], minTier: 6, was: ['ancient_magus'], d: 'The veil comes off, once, and by then it is over.' } } },
          demonbane: { n: 'Demonbane', s: [5, 6, 1, 0.3], g: { int: 0.6, wis: 0.3 }, cast: ['arcane'], was: ['demon_slayer'], d: 'One enemy at a time. She looks at them for a while. The longer she looks, the worse it is for them.',
            wake: { slayer: { n: 'The Slayer', s: [6, 9, 1, 0.35], g: { int: 0.8, wis: 0.4 }, cast: ['arcane'], minTier: 6, d: 'It is what the demons call her. She did not choose it, and she has never corrected them.' } } },
          barrage_mage: { n: 'Barrage Mage', s: [4, 7, 1, 0.25], g: { int: 0.55, dex: 0.35 }, cast: ['arcane'], d: 'One plain beam that never misses, and then another, and another. She is only getting started.',
            wake: { zoltraak_master: { n: 'Zoltraak Master', s: [5, 10, 1, 0.3], g: { int: 0.75, dex: 0.45 }, cast: ['arcane'], minTier: 6, d: 'The spell that once killed everyone it touched, taken apart, put together again better, and fired forty at a time.' } } },
        } },
      scholar: { n: 'Scholar of Magic', arm: 'cloth', w: ['staff', 'wand', 'grimoire'], s: [4, 6, 1, 0.25], g: { int: 0.5, wis: 0.35 }, cast: ['arcane'], was: ['magic_scholar'],
        d: 'She will cross a continent for a spell that makes a field of flowers. She has done it twice.',
        adv: {
          researcher: { n: 'Arcane Researcher', s: [4, 7, 1, 0.25], g: { int: 0.6, wis: 0.3 }, cast: ['arcane'], was: ['arcane_researcher'], d: 'Notes, and notes about the notes, and then a very big hole where the mountain was.',
            wake: { grand_magus: { n: 'Grand Magus', s: [5, 10, 1, 0.3], g: { int: 0.85, wis: 0.4 }, cast: ['arcane'], minTier: 7, was: ['grand_magus'], d: 'She builds herself up, turn upon turn, for one spell. It is generally enough.' } } },
          grimoire_collector: { n: 'Grimoire Collector', s: [4, 7, 1, 0.25], g: { int: 0.5, wis: 0.4 }, cast: ['arcane'], d: 'She has a spell for it. Give her a moment. It is in one of these.',
            wake: { living_library: { n: 'Living Library', s: [5, 10, 1, 0.3], g: { int: 0.7, wis: 0.55 }, cast: ['arcane'], minTier: 6, d: 'She no longer needs to look it up.' } } },
          folk_mage: { n: 'Folk Mage', s: [4, 7, 1, 0.25], g: { wis: 0.5, int: 0.4 }, cast: ['arcane'], was: ['flamme_apprentice'], d: 'Spells for getting rust off, for warm tea, for finding a lost button. You would be surprised what wins a battle.',
            wake: { flammes_heir: { n: 'Flamme\'s Heir', s: [6, 10, 1, 0.3], g: { wis: 0.7, int: 0.55 }, cast: ['arcane'], minTier: 5, d: 'Her teacher\'s favourite spell was the one that makes flowers. It took her a thousand years to see why.' } } },
        } },
      theorist: { n: 'Magical Theorist', arm: 'cloth', w: ['staff', 'wand', 'grimoire'], s: [4, 6, 1, 0.25], g: { int: 0.55, wis: 0.3 }, cast: ['arcane'], was: ['magical_theorist'],
        d: 'How it works, why it works, and what happens if you cast it three times at once.',
        adv: {
          dispelling: { n: 'Master of Dispelling', s: [4, 7, 1, 0.25], g: { int: 0.5, wis: 0.4 }, cast: ['arcane'], was: ['spellbreaker'], d: 'Other people\'s spells come apart in her hands. She is quite polite about it.',
            wake: { transcendent: { n: 'Transcendent Mage', s: [6, 10, 1, 0.35], g: { int: 0.9, wis: 0.6 }, cast: ['arcane'], minTier: 10, was: ['transcendent_mage'], d: 'Tenth-tier magic. There is no eleventh. She has checked.' } } },
          barrier_mage: { n: 'Barrier Mage', s: [6, 7, 1, 0.3], g: { wis: 0.45, int: 0.35, con: 0.15 }, cast: ['arcane'], d: 'A wall of light in six-sided panels, worked out by watching what Zoltraak could not get through.',
            wake: { warden_ages: { n: 'Warden of Ages', s: [9, 10, 1, 0.35], g: { wis: 0.6, int: 0.5, con: 0.3 }, cast: ['arcane'], minTier: 6, d: 'Nothing comes in through the wall. A good deal goes out.' } } },
          spell_architect: { n: 'Spell Architect', s: [4, 7, 1, 0.25], g: { int: 0.6, wis: 0.35 }, cast: ['arcane'], d: 'She draws a circle, and walks away from it. It goes off two turns later, under you.',
            wake: { origin_mage: { n: 'Origin Mage', s: [5, 10, 1, 0.3], g: { int: 0.8, wis: 0.5 }, cast: ['arcane'], minTier: 7, d: 'She finished the last circle a hundred years ago. You have been standing on it for a while.' } } },
        } },
    },
  },
  rudeus: {
    own: {
      silent_caster: { n: 'Silent Caster', arm: 'cloth', w: ['staff', 'wand', 'grimoire', 'shortsword'], s: [4, 6, 1, 0.25], g: { int: 0.8, wis: 0.35 }, cast: ['arcane'], was: ['silent_magic'], gives: { 1: ['laplace_reserve', 'foresight_eye'] },
        d: 'No chant, no pause, no warning. He was casting this way before he could reach the table.',
        adv: {
          earth_mage: { n: 'Earth Mage', s: [5, 6, 1, 0.25], g: { int: 0.65, wis: 0.2, con: 0.25 }, cast: ['arcane'], was: ['earth_magic'], d: 'First your boots stop moving. Then you see the stone.',
            wake: { quagmire: { n: 'Quagmire', s: [7, 9, 1, 0.3], g: { int: 0.8, con: 0.4 }, cast: ['arcane'], minTier: 5, d: 'It was a road this morning.' } } },
          storm_mage: { n: 'Storm Mage', s: [4, 7, 1, 0.25], g: { int: 0.65, dex: 0.2 }, cast: ['arcane'], was: ['storm_magic'], d: 'He points up, and after that it is out of his hands.',
            wake: { storm_emperor: { n: 'Storm Emperor', s: [5, 10, 1, 0.3], g: { int: 0.9, dex: 0.3 }, cast: ['arcane'], minTier: 6, d: 'It has not stopped raining since he lost his temper.' } } },
          water_mage: { n: 'Water Mage', s: [4, 7, 1, 0.25], g: { int: 0.55, wis: 0.35 }, cast: ['arcane'], d: 'His teacher\'s element. First you are wet, and then you are cold, and then you are not going anywhere.',
            wake: { lord_winter: { n: 'Lord of Winter', s: [5, 10, 1, 0.3], g: { int: 0.8, wis: 0.45 }, cast: ['arcane'], minTier: 6, d: 'The lake froze with the ducks on it. He thawed the ducks. He is not a monster.' } } },
        } },
      magical_engineer: { n: 'Magical Engineer', arm: 'cloth', w: ['staff', 'wand', 'grimoire', 'shortsword'], s: [5, 6, 1, 0.3], g: { int: 1, wis: 0.3, dex: 0.15 }, cast: ['arcane'], was: ['engineering'],
        d: 'Stone, mana, a great deal of tea, and a sheet of paper that says DO NOT PRESS.',
        adv: {
          armor_pilot: { n: 'Magic Armor Pilot', s: [7, 7, 2, 0.4], g: { int: 0.95, wis: 0.2, con: 0.35 }, cast: ['arcane'], was: ['mk_pilot'], d: 'He is not a strong man. So he built one, and he sits in the chest.',
            gives: { 1: ['mk_rank_1'], 3: ['mk_rank_6'], 5: ['mk_rank_11'], 7: ['mk_rank_16'], 9: ['mk_rank_21'] },
            wake: { zero_pilot: { n: 'MK Zero Pilot', s: [10, 9, 3, 0.5], g: { int: 1, con: 0.55 }, cast: ['arcane'], minTier: 5, gives: { 1: ['mk_rank_31'], 3: ['mk_rank_26'], 5: ['k_never_got_out'] }, d: 'The first one he drew, and the last one he dared to build. It eats mana like a furnace, and it does not lose.' } } },
          stone_gunner: { n: 'Stone Gunner', s: [5, 6, 1, 0.35], g: { int: 0.55, dex: 0.3 }, cast: ['arcane'], d: 'He sets it down, winds it up, and goes and stands behind something.',
            wake: { arsenal: { n: 'One-Man Arsenal', s: [6, 9, 2, 0.4], g: { int: 0.8, dex: 0.4 }, cast: ['arcane'], minTier: 5, d: 'There is only one of him. That has not been the difficulty for some time.' } } },
          figurine_carver: { n: 'Figurine Carver', s: [5, 6, 1, 0.3], g: { int: 0.5, dex: 0.2, cha: 0.2 }, cast: ['arcane'], d: 'He carves them for a hobby. They stand on the shelf by day. By night they stand somewhere else.',
            wake: { stone_legion: { n: 'Stone Legion', s: [7, 9, 1, 0.35], g: { int: 0.75, con: 0.2, cha: 0.3 }, cast: ['arcane'], minTier: 5, d: 'Every one of them has a name, and a little carved scarf.' } } },
        } },
      demon_eyes: { n: 'Demon Eyes', arm: 'cloth', w: ['staff', 'wand', 'grimoire', 'shortsword', 'dagger'], s: [5, 6, 2, 0.35], g: { int: 0.65, dex: 0.35, wis: 0.2 }, cast: ['arcane'],
        d: 'One eye sees a second ahead, and the other sees a very long way off. He gets headaches.',
        adv: {
          foresight_fighter: { n: 'Foresight Fighter', s: [7, 4, 4, 0.55], g: { dex: 0.5, int: 0.35 }, cast: ['arcane'], d: 'He saw the punch. He has already leant out of it. His own is on the way.',
            wake: { untouchable: { n: 'Untouchable', s: [9, 7, 5, 0.65], g: { dex: 0.75, int: 0.5 }, cast: ['arcane'], minTier: 5, d: 'You will hit him. He has seen that one, too, and it was last Tuesday, and you missed.' } } },
          farsight_marksman: { n: 'Farsight Marksman', s: [4, 7, 1, 0.35], g: { int: 0.6, dex: 0.3 }, cast: ['arcane'], d: 'One stone. One shot. The next hill but one.',
            wake: { horizon_breaker: { n: 'Horizon Breaker', s: [5, 10, 1, 0.4], g: { int: 0.95, dex: 0.35 }, cast: ['arcane'], minTier: 6, d: 'There used to be more of the horizon.' } } },
          magic_disruptor: { n: 'Magic Disruptor', s: [5, 7, 1, 0.3], g: { int: 0.6, wis: 0.4 }, cast: ['arcane'], d: 'He sees how your spell is put together, reaches in, and takes out the bit that matters.',
            wake: { spell_eater: { n: 'Spell Eater', s: [6, 11, 1, 0.35], g: { int: 0.7, wis: 0.5 }, cast: ['arcane'], minTier: 6, d: 'Please do go on casting. He has not had lunch.' } } },
        } },
    },
  },
  rimuru: {
    tempest: true,
    own: {
      tempest_slime: { n: 'Tempest Slime', arm: 'light', w: ['shortsword', 'longsword', 'katana'], s: [10, 5, 2, 0.55], g: { con: 0.4, int: 0.4, dex: 0.15 }, cast: ['arcane'], was: stage(1, 5),
        d: 'A slime. He would like you to know that he is not a bad one.',
        adv: {
          demon_slime: { n: 'Demon Slime', s: [13, 6, 2, 0.6], g: { con: 0.55, int: 0.4 }, cast: ['arcane'], was: stage(50), d: 'Harder to kill, and then harder again, and it all grows back.',
            wake: { master_slime: { n: 'Master Slime', s: [18, 9, 3, 0.7], g: { con: 0.8, int: 0.65 }, cast: ['arcane'], minTier: 6, d: 'There is a hole in him the size of a cathedral. He has not noticed. Now there is not.' } } },
          mimic_slime: { n: 'Mimic Slime', s: [12, 4, 4, 0.7], g: { int: 0.5, dex: 0.3, con: 0.25 }, cast: ['arcane'], d: 'He ate a wolf once. He still has it somewhere. Ah, here it is.',
            wake: { thousand_shapes: { n: 'Thousand Shapes', s: [15, 7, 6, 0.8], g: { int: 0.7, dex: 0.45, con: 0.4 }, cast: ['arcane'], minTier: 5, d: 'Wings of one, jaws of another, and the good manners of nobody in particular.' } } },
          split_slime: { n: 'Split Slime', s: [12, 5, 2, 0.6], g: { int: 0.5, con: 0.35 }, cast: ['arcane'], d: 'There is one of him. There are two of him. They have a short meeting about it.',
            wake: { slime_swarm: { n: 'Slime Swarm', s: [15, 8, 3, 0.7], g: { int: 0.75, con: 0.5 }, cast: ['arcane'], minTier: 5, d: 'Please form an orderly queue. No, the slimes. The slimes are to form the queue.' } } },
        } },
      predator: { n: 'Predator', arm: 'light', w: ['shortsword', 'longsword', 'katana'], s: [9, 4, 3, 0.65], g: { int: 0.45, con: 0.3, dex: 0.4 }, cast: ['arcane'], was: stage(15),
        d: 'He is what he eats, and he eats everything.',
        adv: {
          gluttony: { n: 'Gluttony', s: [10, 6, 3, 0.65], g: { int: 0.55, con: 0.35, dex: 0.2 }, cast: ['arcane'], d: 'Whole. In one. Then he knows how it is done.',
            wake: { beelzebuth: { n: 'Beelzebuth', s: [13, 10, 4, 0.65], g: { int: 0.85, con: 0.5 }, cast: ['arcane'], minTier: 7, was: stage(75), d: 'The Lord of the table. There is no second course, because there is nothing left.' } } },
          soul_taker: { n: 'Soul Taker', s: [9, 6, 3, 0.6], g: { int: 0.55, dex: 0.35 }, cast: ['arcane'], d: 'He is a kind person. He only does it when they are nearly finished. It is very quick.',
            wake: { harvest_king: { n: 'Harvest King', s: [12, 9, 4, 0.7], g: { int: 0.9, dex: 0.4 }, cast: ['arcane'], minTier: 6, d: 'With each one, he is a little more awake.' } } },
          thread_weaver: { n: 'Thread Weaver', s: [9, 5, 4, 0.6], g: { int: 0.5, dex: 0.45 }, cast: ['arcane'], d: 'Steel thread, sticky thread, and a rather good line in scarves.',
            wake: { world_weaver: { n: 'World Weaver', s: [11, 8, 6, 0.7], g: { int: 0.75, dex: 0.65 }, cast: ['arcane'], minTier: 5, d: 'You have been walking through his web since the bridge.' } } },
        } },
      great_sage: { n: 'Great Sage', arm: 'cloth', w: ['shortsword', 'longsword', 'katana', 'staff'], s: [7, 6, 1, 0.55], g: { int: 0.65, wis: 0.3, dex: 0.1 }, cast: ['arcane'], was: stage(30),
        d: 'The voice in his head that knows the answer, and says so, and is always, annoyingly, right.',
        adv: {
          skill_fuser: { n: 'Skill Fuser', s: [8, 7, 1, 0.45], g: { int: 0.7, wis: 0.3 }, cast: ['arcane'], d: 'This one, and that one. Stir. Stand well back.',
            wake: { raphael: { n: 'Raphael', s: [10, 11, 2, 0.55], g: { int: 1.0, wis: 0.45 }, cast: ['arcane'], minTier: 8, was: stage(100), d: 'Report: it was already done. It was done before he asked. It is a little smug about it.' } } },
          covenant_keeper: { n: 'Covenant Keeper', s: [10, 7, 1, 0.5], g: { int: 0.45, wis: 0.45, con: 0.2 }, cast: ['arcane'], d: 'A promise, with walls. Friends inside. You, in the other one.',
            wake: { uriel: { n: 'Uriel', s: [14, 10, 2, 0.6], g: { int: 0.65, wis: 0.65, con: 0.4 }, cast: ['arcane'], minTier: 6, d: 'There is a box. You are in the box. The box is not on any map.' } } },
          lens_mage: { n: 'Lens Mage', s: [7, 7, 1, 0.45], g: { int: 0.75, dex: 0.25 }, cast: ['arcane'], d: 'Water, a sunny day, and a fair grasp of angles.',
            wake: { megiddo: { n: 'Megiddo', s: [8, 11, 2, 0.5], g: { int: 1.1, dex: 0.35 }, cast: ['arcane'], minTier: 7, d: 'A thousand drops of water, up where the light is. Noon comes to everybody at once.' } } },
        } },
    },
    pet: {
      tempest_dragon: { n: 'Tempest Dragon', arm: 'light', s: [8, 5, 1, 0.45], g: { int: 0.4, cha: 0.3, con: 0.2 }, gives: { 1: ['the_storm_dragon'], 3: ['dragon_snack'], 5: ['dragon_dive'] },
        d: 'His best friend is three hundred years old, a natural disaster, and very fond of comic books. It fights beside him.',
        adv: {
          thunder_dragon: { n: 'Thunder Dragon', s: [8, 6, 1, 0.45], g: { int: 0.5, cha: 0.35 }, d: 'Black lightning. Then the thunder. The dragon does the thunder itself.',
            wake: { storm_dragon: { n: 'Storm Dragon', s: [11, 9, 2, 0.55], g: { int: 0.75, cha: 0.5 }, d: 'The whole sky, all at once, and somebody laughing in the middle of it.' } } },
          black_flame: { n: 'Black Flame Dragon', s: [8, 6, 1, 0.45], g: { int: 0.5, con: 0.2, cha: 0.2 }, d: 'One foe, and a fire that does not go out. It has been told about the curtains.',
            wake: { hellfire: { n: 'Hellfire Dragon', s: [11, 9, 2, 0.55], g: { int: 0.8, con: 0.3, cha: 0.3 }, d: 'It breathed on a mountain, once. You can still see it from here. It is the red one.' } } },
          armored_dragon: { n: 'Armored Dragon', s: [11, 5, 2, 0.5], g: { con: 0.5, int: 0.35 }, d: 'Scales like shutters. Everybody get behind the dragon.',
            wake: { colossal_dragon: { n: 'Colossal Dragon', s: [16, 7, 3, 0.6], g: { con: 0.8, int: 0.55 }, d: 'It is not in the way. It is the way.' } } },
        } },
    },
  },
  trap_trick: {
    trick: true,
    own: {
      magician: { n: 'Magician', arm: 'light', w: ['cards', 'umbrella'], s: [5, 4, 2, 0.35], g: { int: 0.4, dex: 0.35 }, cast: ['arcane', 0.5], was: ['magician'], gives: { 1: ['magicians_deck', 'spade_edge', 'heart_mend'], 3: ['club_knock', 'diamond_guard'] },
        d: 'A stage magician\'s hands and a deck that does what she tells it: spades cut, hearts mend, clubs knock, diamonds guard, and the higher the card the stronger the play.',
        adv: {
          fate_dealer: { n: 'Fate Dealer', s: [5, 4, 2, 0.35], g: { int: 0.4, dex: 0.3, cha: 0.15 }, cast: ['arcane', 0.5], was: ['fate_dealer'], d: 'She does not cheat. She just knows which card it is going to be, because she put it there.',
            wake: { queen_spades: { n: 'Queen of Spades', s: [7, 6, 3, 0.45], g: { int: 0.6, dex: 0.5, cha: 0.3 }, cast: ['arcane', 0.5], was: ['queen_of_spades'], gives: { 3: ['royal_decree'] }, d: 'The highest card in the deck, by her reckoning. One spade, and somebody goes home without a hat. Or anywhere to put one.' } } },
          hex_dealer: { n: 'Hex Dealer', s: [5, 5, 1, 0.35], g: { int: 0.5, cha: 0.3 }, cast: ['arcane', 0.5], was: ['hex_dealer'], d: 'The low cards she would rather not hold, dealt to you instead, each with its own bad luck.',
            wake: { black_card: { n: 'Black Card Sorceress', s: [7, 7, 2, 0.4], g: { int: 0.75, cha: 0.45 }, cast: ['arcane', 0.5], d: 'Every card in this deck is the wrong one. For you, I mean.' } } },
          grand_prestidigitator: { n: 'Grand Prestidigitator', s: [5, 4, 2, 0.35], g: { dex: 0.45, int: 0.35 }, cast: ['arcane', 0.5], was: ['grand_prestidigitator'], d: 'Nothing up this sleeve. The other sleeve is a different matter. Mind where you step.',
            wake: { paradox_magician: { n: 'Paradox Magician', s: [8, 6, 3, 0.45], g: { int: 0.6, dex: 0.6 }, cast: ['arcane', 0.5], was: ['grand_trickster'], gives: { 1: ['paradox'] }, d: 'The trick went wrong. So she has not done it yet.' } } },
        } },
      arcane_harlequin: { n: 'Arcane Harlequin', arm: 'light', w: ['cards', 'umbrella'], s: [6, 2, 3, 0.4], g: { dex: 0.5, cha: 0.2, int: 0.1 }, cast: ['arcane', 0.5], was: ['arcane_harlequin'],
        d: 'The magician as acrobat. She lands on her feet, on your shoulders, and on the way past she picks your pocket.',
        adv: {
          arcane_jester: { n: 'Arcane Jester', s: [7, 2, 4, 0.45], g: { dex: 0.5, cha: 0.3 }, cast: ['arcane', 0.5], was: ['arcane_jester'], d: 'Everybody swings at the fool. Nobody hits the fool. It is a whole job.',
            wake: { court_fools: { n: 'Court of Fools', s: [10, 5, 5, 0.55], g: { dex: 0.8, cha: 0.5 }, cast: ['arcane', 0.5], d: 'His Majesty is a cabbage. Bow to the cabbage. She will wait.' } } },
          carnival_arcanist: { n: 'Carnival Arcanist', s: [6, 4, 3, 0.4], g: { dex: 0.4, int: 0.4 }, cast: ['arcane', 0.5], d: 'Roll up, roll up! The front three rows will get wet, and also cut.',
            wake: { grand_trickster: { n: 'Grand Trickster', s: [8, 7, 4, 0.5], g: { int: 0.65, dex: 0.65 }, cast: ['arcane', 0.5], was: ['grand_trickster'], gives: { 1: ['the_prestige'] }, d: 'And for her last trick, all of them.' } } },
          trapeze_artist: { n: 'Trapeze Artist', s: [7, 2, 4, 0.45], g: { dex: 0.6, int: 0.2 }, cast: ['arcane', 0.5], d: 'From this one, to that one, to that one, and she has not touched the floor since Tuesday.',
            wake: { big_top: { n: 'Star of the Big Top', s: [9, 5, 6, 0.6], g: { dex: 0.95, int: 0.3 }, cast: ['arcane', 0.5], d: 'Drum roll. No net. The net was for the audience.' } } },
        } },
      phantom_illusionist: { n: 'Phantom Illusionist', arm: 'light', w: ['cards', 'umbrella'], s: [5, 5, 1, 0.35], g: { int: 0.5, cha: 0.3 }, cast: ['arcane', 0.5], was: ['phantom_illusionist'], gives: { 13: ['into_the_garden'] },
        d: 'Doubles that take the blows meant for her, and a door into the Wonder Garden, which is hers, and which was not there a moment ago.',
        adv: {
          masquerade: { n: 'Masquerade Sorceress', s: [6, 6, 1, 0.35], g: { int: 0.45, cha: 0.4 }, cast: ['arcane', 0.5], was: ['masquerade_sorceress'], d: 'Masks for everyone. The masks do the getting hit.',
            wake: { mistress_illusions: { n: 'Mistress of Illusions', s: [8, 9, 2, 0.45], g: { int: 0.7, cha: 0.55 }, cast: ['arcane', 0.5], d: 'You are winning. Look, there is a parade for you.' } } },
          mad_hatter: { n: 'Mad Hatter', s: [6, 5, 2, 0.35], g: { int: 0.4, cha: 0.45 }, cast: ['arcane', 0.5], was: ['mad_hatter'], d: 'Trap Trick puts hats on things at night; this is what the hats do. And there is tea.',
            wake: { wonderland_witch: { n: 'Wonderland Witch', s: [8, 8, 2, 0.45], g: { int: 0.65, cha: 0.6 }, cast: ['arcane', 0.5], was: ['wicked_wonder'], gives: { 1: ['wonderland'] }, d: 'It is always six o\'clock in here, and there is always one cup too few.' } } },
          phantom_puppeteer: { n: 'Phantom Puppeteer', s: [5, 6, 1, 0.35], g: { int: 0.5, dex: 0.3 }, cast: ['arcane', 0.5], was: ['phantom_puppeteer'], d: 'You are doing very well. Lift your arm. Other arm. Lovely. Now hit your friend.',
            wake: { wicked_wonder: { n: 'Wicked Wonder', s: [7, 8, 2, 0.45], g: { int: 0.8, dex: 0.45 }, cast: ['arcane', 0.5], was: ['wicked_wonder'], d: 'She has run out of puppets. Volunteers? You, at the back, trying to leave.' } } },
        } },
    },
    pet: {
      cats_paw: { n: 'Cat\'s Paw', arm: 'light', s: [5, 4, 3, 0.35], g: { dex: 0.4, wis: 0.2, cha: 0.15 }, was: ['cats_paw'], gives: { 1: ['the_black_cat'], 3: ['two_herrings'] },
        d: 'Her black cat: a wine collar, a bell, four white feet and a white tip to its tail. It is at her feet when every fight begins, and it stays to the end. It works for herrings.',
        adv: {
          alley_hunter: { n: 'Alley Hunter', s: [6, 2, 4, 0.45], g: { dex: 0.5, wis: 0.25 }, d: 'It was a small cat this morning. It has been eating well. It would like to go out now.',
            wake: { shadow_panther: { n: 'Shadow Panther', s: [9, 4, 5, 0.6], g: { dex: 0.8, wis: 0.4 }, d: 'That is not a shadow. Do not run. It likes it when you run.' } } },
          lucky_cat: { n: 'Lucky Cat', s: [6, 4, 2, 0.35], g: { cha: 0.4, wis: 0.35 }, d: 'One paw up, for luck. The other paw is for the fish.',
            wake: { nine_lives: { n: 'Keeper of Nine Lives', s: [9, 7, 3, 0.45], g: { cha: 0.65, wis: 0.6 }, d: 'It has nine. It does not mind lending you one. It will want that back.' } } },
          moonlight_stray: { n: 'Moonlight Stray', s: [6, 5, 4, 0.4], g: { dex: 0.5, cha: 0.25 }, d: 'You see the cat. You do not see her. You look for her. Now you do not see the cat.',
            wake: { cheshire: { n: 'Cheshire Trickster', s: [8, 7, 5, 0.55], g: { dex: 0.85, cha: 0.4 }, was: ['cheshire_trickster'], d: 'Gone, and then somewhere else, smiling. This time it is about the cat.' } } },
        } },
    },
  },
  // Hellsing the Revenant (the owner's own guest, and nobody else's story: a Dhampir who hunts what his father was):
  // "unique base classes": six, so that even he cannot have them all. data/hellsing.js has what comes with him.
  hellsing: {
    own: {
      vampire_hunter: { n: 'Vampire Hunter', arm: 'light', w: [...GUN_KINDS, 'whip', 'spear', 'brew'], s: [7, 2, 4, 0.6], g: { dex: 0.55, wis: 0.2, con: 0.15 },
        d: 'Silver, salt, a whip and a very good memory. Whatever it is that will not lie down, he has met its cousin.',
        adv: {
          silver_executioner: { n: 'Silver Executioner', s: [7, 1, 5, 0.65], g: { dex: 0.6, str: 0.3 }, d: 'He reads out what it did, and then he shoots it. What a silver bullet has opened does not grow closed again.',
            wake: { dawnbringer: { n: 'Dawnbringer', s: [9, 3, 5, 0.8], g: { dex: 0.85, wis: 0.45 }, d: 'He has carried the morning about in a gun for two hundred years. He is always there when it goes off.' } } },
          chainbearer: { n: 'Chainbearer', s: [8, 2, 4, 0.6], g: { dex: 0.45, str: 0.35, wis: 0.15 }, d: 'Forty feet of consecrated chain. It fetches them, it holds them, and it does not much mind what they turn into.',
            wake: { warden_penance: { n: 'Warden of Penance', s: [11, 4, 4, 0.75], g: { dex: 0.6, str: 0.5, wis: 0.3 }, d: 'He has the one end, and you have the other. You will be leaving when you are sorry.' } } },
          silver_chemist: { n: 'Nightshade Physician', arm: 'cloth', w: ['wand'], s: [5, 5, 2, 0.4], g: { int: 0.6, dex: 0.3 }, cast: ['arcane', 0.5], d: 'Eleven loops on the belt, and a bottle in each. He can tell them apart in the dark by the corks.',
            wake: { doctor_dead: { n: 'Doctor of the Dead', s: [7, 7, 2, 0.45], g: { int: 0.85, dex: 0.4 }, cast: ['arcane', 0.5], d: 'His patients are dead when they come to him. He sees to it that they are dead when they leave.' } } },
        } },
      revenant: { n: 'Revenant', arm: 'medium', w: ['longsword', 'scythe', 'greatsword'], s: [11, 1, 3, 0.6], g: { con: 0.5, str: 0.35 },
        d: 'He has been killed eleven times, and has the shirt. It does not take.',
        adv: {
          deathless: { n: 'Deathless', s: [13, 1, 3, 0.6], g: { con: 0.6, str: 0.3 }, d: 'Cuts close, bones set, and the hand that you took off is on the end of his arm again before the sword has landed.',
            wake: { who_returns: { n: 'He Who Returns', s: [17, 2, 4, 0.75], g: { con: 0.85, str: 0.45 }, d: 'There is one word on the headstone. He had it put there himself, to save time.' } } },
          vengeful_shade: { n: 'Vengeful Shade', arm: 'light', s: [9, 1, 5, 0.7], g: { str: 0.5, dex: 0.4 }, d: 'He never forgets a face. The lower you bring him, the nearer he is to yours.',
            wake: { wrath_returned: { n: 'Wrath Returned', s: [11, 2, 6, 0.85], g: { str: 0.7, dex: 0.55 }, d: 'It is all in the ledger: a village, a letter, a dog. He has come about the total.' } } },
          iron_corpse: { n: 'Iron Corpse', arm: 'heavy', s: [14, 0, 3, 0.6], g: { con: 0.65, str: 0.3 }, d: 'You can hit him. It is generally your hand that comes off worst.',
            wake: { unkillable: { n: 'The Unkillable', s: [19, 1, 3, 0.75], g: { con: 0.95, str: 0.4 }, d: 'Fire, water, rope, stake and siege engine. He is waiting, quite politely, for the next idea.' } } },
        } },
      purgatory_wanderer: { n: 'Purgatory Wanderer', arm: 'light', w: ['pistol', 'revolver', 'longsword', 'scythe', 'grimoire'], s: [5, 5, 2, 0.4], g: { cha: 0.4, int: 0.45, con: 0.1 }, cast: ['arcane', 0.5], gives: { 1: ['into_purgatory'], 9: ['gate_of_wretches'], 15: ['purgatory'] },
        d: '"I have died so many times that not even Hell itself wants me, and it spits me back into the world of the living." He knows the way by heart, there and back, and what lives along it.',
        adv: {
          gatekeeper: { n: 'Riftcaller', s: [5, 6, 2, 0.4], g: { cha: 0.6, int: 0.3 }, cast: ['arcane', 0.5], d: 'He whistles, the air tears open, and things come out of it. Some of them are on his side. Some of them have not made up their minds.',
            wake: { black_gate: { n: 'Keeper of the Black Gate', s: [7, 9, 2, 0.5], g: { cha: 0.85, int: 0.45 }, cast: ['arcane', 0.5], minTier: 6, d: 'It stands open now. It is simply easier than getting up each time.' } } },
          soul_ferryman: { n: 'Stygian Oarsman', s: [6, 6, 2, 0.4], g: { int: 0.45, cha: 0.45 }, cast: ['arcane', 0.5], d: 'A flat boat, black water, and a green lamp. He takes some across. He brings some back.',
            wake: { ferryman_damned: { n: 'Ferryman of the Damned', s: [8, 9, 2, 0.5], g: { int: 0.7, cha: 0.6 }, cast: ['arcane', 0.5], minTier: 6, d: 'Ten thousand fares, and not a penny of it spent. Tonight, the crossing back is free.' } } },
          sin_eater: { n: 'Grim Confessor', s: [6, 6, 1, 0.4], g: { int: 0.6, con: 0.3 }, cast: ['arcane', 0.5], d: 'What is wrong with you, he will take on himself, and then he will give it to somebody who has earned it.',
            wake: { seven_sins: { n: 'Seven Sins', s: [9, 9, 1, 0.5], g: { int: 0.85, con: 0.4 }, cast: ['arcane', 0.5], minTier: 6, d: 'All seven courses. He has cleaned the plate, and he is looking at yours.' } } },
        } },
      blood_manipulator: { n: 'Blood Manipulator', arm: 'light', w: ['whip', 'longsword', 'rapier', 'dagger'], s: [6, 5, 2, 0.45], g: { int: 0.5, con: 0.3, dex: 0.1 }, cast: ['arcane', 0.5],
        d: 'It runs uphill if he asks it. His own is quicker than a sword to draw, and yours is only a little further off.',
        adv: {
          blood_armorer: { n: 'Blood Armorer', arm: 'medium', s: [8, 5, 2, 0.5], g: { int: 0.5, con: 0.4 }, cast: ['arcane', 0.5], d: 'Swords, nails, a breastplate and a rather nice buckler, all from the one wrist.',
            wake: { crimson_arsenal: { n: 'Crimson Arsenal', s: [10, 8, 2, 0.6], g: { int: 0.75, con: 0.5 }, cast: ['arcane', 0.5], minTier: 5, d: 'A rack of a thousand, hung on nothing, dripping. He can never choose, and so he does not.' } } },
          haemomancer: { n: 'Haemomancer', arm: 'cloth', s: [5, 7, 1, 0.35], g: { int: 0.7, cha: 0.2 }, cast: ['arcane', 0.5], d: 'He tugs a string, and your arm goes up. It is your own blood that is doing it.',
            wake: { sovereign_blood: { n: 'Sovereign of Blood', s: [7, 10, 1, 0.4], g: { int: 1, cha: 0.35 }, cast: ['arcane', 0.5], minTier: 6, d: 'All of the rivers run to him. Yours has started already.' } } },
          blood_drinker: { n: 'Blood Drinker', s: [9, 2, 4, 0.65], g: { str: 0.5, con: 0.4 }, d: 'He has been trying to give it up for four hundred years. Tonight does not count.',
            wake: { red_thirst: { n: 'Red Thirst', s: [12, 3, 5, 0.8], g: { str: 0.75, con: 0.55 }, d: 'It is all very close together, when he is like this: one throat, and the next, and the next.' } } },
        } },
      gravebound: { n: 'Gravebound', arm: 'medium', w: ['scythe', 'longsword', 'spear', 'shotgun'], s: [9, 4, 2, 0.5], g: { con: 0.35, int: 0.4, str: 0.15 }, cast: ['arcane', 0.5],
        d: 'He has been in the ground so often that it has got to know him. It puts up a hand when he calls.',
        adv: {
          gravedigger: { n: 'Gravedigger', s: [9, 5, 2, 0.5], g: { int: 0.45, con: 0.4 }, cast: ['arcane', 0.5], d: 'Six foot one, with the boots on. He measured you by eye, and he has started.',
            wake: { lord_boneyard: { n: 'Lord of the Boneyard', s: [11, 8, 2, 0.6], g: { int: 0.7, con: 0.55 }, cast: ['arcane', 0.5], minTier: 6, d: 'The bones do the digging now. He sits upon the wall, and smokes.' } } },
          coffin_bearer: { n: 'Coffin Bearer', arm: 'heavy', s: [13, 1, 3, 0.6], g: { con: 0.55, str: 0.4 }, d: 'He carries it upon the one shoulder: a shield, a hammer, and a bed for anybody who needs to lie down for a minute.',
            wake: { last_pallbearer: { n: 'The Last Pallbearer', s: [17, 2, 4, 0.75], g: { con: 0.8, str: 0.55 }, d: 'The others fell out along the way, a man at a time. The box still has to get there.' } } },
          bell_toller: { n: 'Bell Toller', arm: 'light', s: [6, 7, 2, 0.4], g: { int: 0.6, wis: 0.3 }, cast: ['arcane', 0.5], d: 'One for the man. There is a good long time between the strokes, and that is the worst of it.',
            wake: { final_toll: { n: 'The Final Toll', s: [8, 10, 2, 0.5], g: { int: 0.9, wis: 0.4 }, cast: ['arcane', 0.5], minTier: 6, d: 'You had been counting too. You had hoped that you were wrong.' } } },
        } },
      hellfire_specialist: { n: 'Hellfire Specialist', arm: 'light', w: GUN_KINDS, s: [6, 1, 5, 0.6], g: { dex: 0.6, str: 0.2, con: 0.1 },
        d: 'Grave salt, black powder, silver, and a coal from somewhere a good deal further down. He loads all of it by feel.',
        adv: {
          gravefire_gunslinger: { n: 'Brimstone Duelist', s: [6, 1, 6, 0.65], g: { dex: 0.8, cha: 0.1 }, d: 'One in each hand, and a small blue flame in every chamber. He has to do both, the shooting and the burying.',
            wake: { abyss_gunslinger: { n: 'Gunslinger of the Abyss', s: [8, 2, 7, 0.8], g: { dex: 1.15, cha: 0.2 }, d: 'It is always noon down there, and always dark. They ring a bell for it.' } } },
          hellmouth_gunner: { n: 'Infernal Bombardier', arm: 'medium', s: [9, 0, 5, 0.65], g: { dex: 0.5, str: 0.3, con: 0.2 }, d: 'He does not knock, and he does not aim. There is not a great deal of call for it, with one of those, at that range.',
            wake: { mouth_hell: { n: 'Mouth of Hell', s: [12, 1, 6, 0.8], g: { dex: 0.75, str: 0.4, con: 0.35 }, d: 'You can see all of the way down it. It is lit.' } } },
          cinder_marksman: { n: 'Cinder Marksman', s: [6, 1, 5, 0.65], g: { dex: 0.7, wis: 0.25 }, d: 'One coal, one long barrel, and a breath that he has been holding since Easter.',
            wake: { eye_judgment: { n: 'Eye of Judgment', s: [8, 2, 6, 0.8], g: { dex: 1, wis: 0.4 }, d: 'The verdict comes from the next valley. You will not hear it.' } } },
        } },
    },
  },
};

// Which of everyone's jobs each of them may take besides (the owner's choice; every advancement and awakening of
// theirs with them, nobody need teach them), their people, and the order they grow in by themselves: [class, level to
// take it to]. Written so that nobody is behind where they stood on their old road.
export const GUEST_SETS = {
  ...roads,
  frieren: { jobs: ['jb_arcane', 'jb_alchemist', 'jb_seer'], race: 'rb_elf',
    // an Archmage when the player meets her (the owner's rule), at level 73
    road: [['gb_battle_mage', 1], ['jb_arcane', 15], ['ja_elemental', 10], ['gb_scholar', 15], ['gb_battle_mage', 15], ['jw_archmage', 5], ['ga_mana_specialist', 10], ['gw_ancient_magus', 5], ['rb_elf', 15], ['ra_high', 10]] },
  rudeus: { jobs: ['jb_arcane', 'jb_red', 'jb_cleric'], race: 'rb_human',
    // his suits as early as ever: MK I at 55, MK II at 60, MK III at 70, MK Zero at 85
    road: [['gb_silent_caster', 15], ['jb_arcane', 15], ['gb_magical_engineer', 15], ['rb_human', 9], ['ga_armor_pilot', 3], ['rb_human', 11], ['ga_armor_pilot', 6], ['rb_human', 15], ['ra_gifted', 3],
      ['ga_armor_pilot', 10], ['ra_gifted', 10], ['rw_demigod', 4], ['gw_zero_pilot', 5], ['rw_demigod', 5], ['ja_elemental', 10]] },
  rimuru: { jobs: [], race: 'rb_slime',
    road: [['gb_tempest_slime', 5], ['gb_predator', 5], ['gb_great_sage', 3], ['gb_predator', 15], ['gb_great_sage', 15], ['gb_tempest_slime', 15], ['cb_tempest_dragon', 5], ['ga_gluttony', 10], ['cb_tempest_dragon', 15], ['gw_beelzebuth', 5],
      ['ca_thunder_dragon', 10], ['cw_storm_dragon', 5], ['rb_slime', 10]] },
  trap_trick: { jobs: ['jb_thief', 'jb_seer', 'jb_bard'], race: 'rb_human',
    // through the Mad Hatter to the Wonderland Witch: Wonderland is hers, and she has it when the player meets her (#468). The
    // two marked 'old' are only for one who had started down the Paradox Magician's road before that: she goes on with it.
    road: [['gb_magician', 1], ['cb_cats_paw', 1], ['gb_magician', 8], ['cb_cats_paw', 3], ['gb_arcane_harlequin', 5], ['cb_cats_paw', 5], ['gb_magician', 15], ['gb_phantom_illusionist', 9], ['cb_cats_paw', 9],
      ['gb_phantom_illusionist', 15], ['ga_mad_hatter', 10], ['gw_wonderland_witch', 5], ['cb_cats_paw', 15], ['ca_moonlight_stray', 10], ['ga_grand_prestidigitator', 10, 'old'], ['gw_paradox_magician', 5, 'old'], ['cw_cheshire', 5],
      ['gb_arcane_harlequin', 15], ['rb_human', 10]] },
  // the owner's six jobs and his own blood; level 70, with Betsy's own line learnt, when the player meets him
  hellsing: { jobs: ['jb_ranger', 'jb_thief', 'jb_druid', 'jb_lancer', 'jb_alchemist', 'jb_black'], race: 'rb_dhampir',
    road: [['gb_vampire_hunter', 10], ['rb_dhampir', 7], ['gb_vampire_hunter', 15], ['gb_hellfire_specialist', 9], ['rb_dhampir', 15], ['gb_hellfire_specialist', 15], ['gb_purgatory_wanderer', 15], ['ga_hellmouth_gunner', 10],
      ['gw_mouth_hell', 5], ['ra_night_huntsman', 10], ['rw_immortal_huntsman', 5], ['gb_revenant', 10]] },
};
export const GUESTS = Object.keys(GUEST_SETS);

// ---------------- The two who fight beside them (rpg/trickery.js catArrives and the rest)
// call: the skill that brings it; root: the line its strength goes by; more: what each of its forms adds to its size
export const PARTNERS = {
  cat: { call: 'the_black_cat', mon: 'tt_cat', root: 'cb_cats_paw', a: 'the black cat', A: 'The black cat', at: 'at her feet, and the bell on its collar rings once', size: { ca_alley_hunter: 1.35, cw_shadow_panther: 2.1 } },
  dragon: { call: 'the_storm_dragon', mon: 'tempest_dragon', root: 'cb_tempest_dragon', a: 'the dragon', A: 'The dragon', at: 'beside him, a black storm with teeth, and it is laughing already', size: { cb_tempest_dragon: 0.8, ca_thunder_dragon: 1, ca_black_flame: 1, ca_armored_dragon: 1.15, cw_storm_dragon: 1.25, cw_hellfire: 1.25, cw_colossal_dragon: 1.7 } },
};
// How strong a partner is for the levels its line has: 64% of one of its kind at that level for the first, 100% at the
// tenth (as the cat always was), and 1% for each after, to 120% with the whole line.
export const petMul = (lv) => 0.6 + 0.04 * Math.min(10, lv) + 0.01 * Math.max(0, lv - 10);

// Skills of theirs that the kits' short hand cannot write (tk, cat: rpg/trickery.js)
export const GUEST_SKILLS = {
  the_storm_dragon: { name: 'The Storm Dragon', kind: 'passive', school: 'arcane', mods: {}, desc: 'When every fight begins his best friend is beside him, a dragon the size of a cart, and it stays for the whole fight (if he falls, it stays by him). It fights on his side and is led as he is: by you, or on Auto. It is as strong as one of its kind can be at his level, at 64% with the first Tempest Dragon level, 4% more for each up to the tenth, and 1% more for each level of its line after that.' },
  dragon_snack: { name: 'A Comic and a Biscuit', kind: 'utility', school: 'arcane', tk: 'herring', cat: true, quick: true, sp: 3, cd: 3, target: 'self', aim: 'The dragon, wherever it is', facts: ['Dragon heals 25% HP', 'Its next blow that lands in 3 turns: +50%'], desc: '"You have not read this one yet." The dragon, wherever it is on the field, settles for a moment: it heals 25% of its HP, and its next blow that lands in its next 3 turns strikes 50% harder.' },
  dragon_dive: { name: 'Would You Mind?', kind: 'utility', school: 'arcane', tk: 'catgo', cat: true, quick: true, sp: 4, cd: 3, range: 6, target: 'enemy', aim: 'A foe within 6 cells of the dragon', facts: ['Dragon dives: 130% weapon damage', 'Throws it back 1 cell'], desc: 'He asks politely; the dragon goes. It drops on a foe within 6 cells of itself (anyone it can reach a cell beside): 130% damage, and the foe is thrown back a cell. It does not use up his action or the dragon\'s.' },
  changing_places: { name: 'Changing Places', kind: 'utility', school: 'trick', stat: 'tatk', tk: 'catswap', cat: true, quick: true, mp: 6, cd: 3, target: 'self', aim: 'Your cat, wherever it is', facts: ['She and the cat change places', 'Both Hidden, 1 turn'], desc: 'She is where the cat was. The cat is where she was. Neither of them will say how. They change places, wherever on the field they are, and both are Hidden for 1 turn. It does not use up her action.' },
  // the dragon's own
  dragon_drop: { name: 'Dive', kind: 'melee', school: 'monster', sp: 5, cd: 3, range: 3, charge: true, power: 1.3, dtype: 'blunt', target: 'enemy', push: 1, desc: 'The dragon\'s: it drops on a foe 2 or 3 cells away, all of it at once: 130% damage, and the foe is thrown back a cell.' },
  black_bolt: { name: 'Black Bolt', kind: 'spell', school: 'monster', mp: 7, cd: 2, range: 6, line: 6, base: 6, power: 0.95, stat: 'matk', dtype: 'lightning', target: 'cell', status: [['slow', 0.3, 1]], desc: 'The dragon\'s: a spit of black lightning down a line of 6 cells.' },
};
