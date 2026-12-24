// The armour sets of the class tree (docs/CLASS_PLAN.md "Armour"; behind data/overhaul.js): one for each of the sixteen
// jobs, and a heavy one each for the Samurai and the Warlord. Four pieces (body, head, hands, feet) in five grades, for
// levels 10, 30, 50, 70 and 90: one look that grows richer (render/setgear.js). Pieces of one set count together
// whatever their grade; two give the first bonus and all four the second (rpg/sets.js), each as strong as the grades
// worn allow. Every name, look and line here is this game's own.
//
//   job     whose it is (the base; adv: the one advancement it is made for, where that one is trained in other armour)
//   lean    what the pieces give beside Defence, as the whole suit's total at each grade (shared out by SHARE)
//   two/all the bonuses, in the words of data/kitlang.js; {a,b,c,d,e} is one number to a grade
//   grades  what a piece of each grade is called; nouns: the four pieces; says: a line for each grade
export const SET_LEVELS = [10, 30, 50, 70, 90];
export const SET_SLOTS = ['body', 'head', 'hands', 'feet'];
export const SET_RARITY = ['fine', 'fine', 'rare', 'rare', 'rare'];

export const SETS = {
  knight: { name: 'Oathkeeper', job: 'jb_knight', wc: 'heavy', lean: { con: [1, 2, 4, 6, 8] },
    two: 'def+{2,3,5,7,9}', all: 'cover%{6,8,10,12,15} taken%{4,5,6,8,10}',
    grades: ['Squire\'s', 'Sworn', 'Banneret\'s', 'Lionheart', 'Last Gate'], nouns: ['Breastplate', 'Great Helm', 'Gauntlets', 'Greaves'],
    says: ['Somebody else\'s dents, hammered out for you.', 'A line of the oath is engraved inside, where only the wearer will read it.', 'Bright enough that the people behind you know where to stand.', 'It has been in the front rank of every siege it was ever at.', 'When the gate went, the garrison found this standing in the gap.'] },
  warrior: { name: 'Red Field', job: 'jb_warrior', wc: 'medium', lean: { str: [1, 3, 5, 7, 9] },
    two: 'atk%{4,5,6,8,10}', all: 'momentum%{2,2,3,3,4} hp%{5,6,8,10,12}',
    grades: ['Levy', 'Veteran\'s', 'Linebreaker', 'Warbrand', 'Red Field'], nouns: ['Hauberk', 'War Helm', 'Bracers', 'Marching Boots'],
    says: ['Issued with a blanket and a biscuit.', 'Mended in eleven places by someone in a hurry.', 'Made to go through a shield wall and out of the other side.', 'The bronze has been hot so often that it has stayed that colour.', 'Nobody dyed it. Nobody talks about it, either.'] },
  swordsman: { name: 'Still Water', job: 'jb_swordsman', wc: 'medium', lean: { dex: [1, 2, 3, 4, 5], str: [0, 1, 2, 3, 4] },
    two: 'crit+{3,4,5,6,8}', all: 'counter%{6,8,10,12,15} critdmg+{10,15,20,25,35}',
    grades: ['Practice', 'Measured', 'Drawn', 'Unbroken', 'Still Water'], nouns: ['Fencing Coat', 'Brow-guard', 'Sleeve-guards', 'Fencing Boots'],
    says: ['Chalk on the elbows, from the hall floor.', 'Cut so that nothing pulls when the arm goes out.', 'Mail under the lining, and not a sound out of it.', 'Seventy duels, and the hem has never been touched.', 'It hangs the way a pond lies when there is no wind at all.'] },
  lancer: { name: 'Horizon', job: 'jb_lancer', wc: 'heavy', lean: { acc: [2, 4, 6, 8, 10], str: [0, 1, 2, 3, 4] },
    two: 'acc+{3,4,6,8,10}', all: 'run%{3,4,5,6,7} ign%{5,8,10,12,15}',
    grades: ['Outrider\'s', 'Vanguard', 'Skyline', 'Windbreak', 'Horizon'], nouns: ['Cuirass', 'Winged Helm', 'Vambraces', 'Sabatons'],
    says: ['Light for plate. The horse was asked.', 'The left side is thicker, where the shield is not.', 'Blue enamel, so that you are hard to see coming down a hill.', 'The air goes round it. So do arrows, more often than not.', 'By the time you can make out the wings, you have already been reached.'] },
  ranger: { name: 'Far Trail', job: 'jb_ranger', wc: 'medium', lean: { dex: [1, 3, 5, 7, 9] },
    two: 'acc+{3,4,6,8,10}', all: 'far%{2,3,4,5,6} eva+{3,4,5,6,8}',
    grades: ['Gamekeeper\'s', 'Strider\'s', 'Longwatch', 'Greenshade', 'Far Trail'], nouns: ['Scale Coat', 'Trail Hood', 'Archer\'s Guards', 'Trail Boots'],
    says: ['Smells of wet dog, which the deer do not mind.', 'Waxed against a week of rain.', 'Stitched with the names of the hills it has slept on.', 'Leaves that are not sewn on have started to stay on.', 'Its last three owners are still out there somewhere, walking.'] },
  thief: { name: 'Nobody There', job: 'jb_thief', wc: 'light', lean: { dex: [1, 3, 5, 7, 9], eva: [4, 6, 8, 10, 13] },
    two: 'eva+{3,4,5,7,9}', all: 'opener%{8,12,16,20,25} crit+{3,4,6,8,10}',
    grades: ['Cutpurse\'s', 'Rooftop', 'Midnight', 'Smoke', 'Nobody\'s'], nouns: ['Leathers', 'Cowl', 'Gloves', 'Soft Boots'],
    says: ['Eleven pockets, nine of them hidden, two of them hidden from you.', 'Soft enough for slates, dark enough for chimneys.', 'It was never bought. It was never reported missing.', 'Hold it up to a window and you can see the window.', 'The guard swore the coat stand was empty.'] },
  martial: { name: 'Open Hand', job: 'jb_martial', wc: 'cloth', lean: { dex: [1, 2, 4, 6, 8], eva: [6, 9, 12, 15, 19] },
    two: 'eva+{3,4,5,7,9}', all: 'fresh%{5,7,9,12,15} atk%{4,6,8,10,13}',
    grades: ['Novice\'s', 'Mountain', 'Iron Lotus', 'Hundred-Step', 'Open Hand'], nouns: ['Gi', 'Headband', 'Hand Wraps', 'Sandals'],
    says: ['White, for now.', 'A thousand steps up to the hall, every morning, with water.', 'The lotus was sewn by the abbot, who does not sew well and does not care.', 'It moves a moment before the wearer does.', 'There is nothing in the hand. Look again. There is nothing in the hand.'] },
  bard: { name: 'Encore', job: 'jb_bard', wc: 'light', bard: true, lean: { cha: [1, 3, 5, 7, 9], eva: [3, 5, 7, 9, 11] },
    two: 'pres%{5,7,9,12,15}', all: 'inspire%{4,5,6,8,10} thrift%{4,5,6,8,10}',
    grades: ['Busker\'s', 'Taproom', 'Playhouse', 'Grand Tour', 'Encore'], nouns: ['Stage Coat', 'Plumed Hat', 'Lace Cuffs', 'Dancing Boots'],
    says: ['The hat goes on the ground, the right way up.', 'Someone has written an address inside the collar.', 'Second row, left of the aisle: they still talk about that night.', 'Nine cities, four duels, one marriage, briefly.', 'They would not let it leave the stage until it had been worn once more.'] },
  arcane: { name: 'Star Ledger', job: 'jb_arcane', wc: 'cloth', lean: { matk: [4, 8, 13, 18, 24], mp: [16, 34, 54, 76, 104] },
    two: 'mp%{6,8,10,12,15}', all: 'matk%{5,7,9,12,15} echo%{4,5,6,8,10}',
    grades: ['Candle-reader\'s', 'Lamplit', 'Orrery', 'Comet', 'Star Ledger'], nouns: ['Robe', 'Pointed Hat', 'Gloves', 'Slippers'],
    says: ['Wax on the cuffs. Everyone has wax on the cuffs.', 'Lined with somebody\'s failed thesis, which is warm.', 'The planets on the hem are in the right places. They were not sewn there.', 'It crosses a room a little after you do.', 'Each star that goes out is written down in it, with the time, and a note.'] },
  black: { name: 'Ash Vigil', job: 'jb_black', wc: 'cloth', lean: { matk: [5, 9, 14, 20, 27], mp: [12, 26, 42, 60, 82] },
    two: 'matk%{4,5,6,8,10}', all: 'exploit%{6,8,10,13,16} drain%{2,3,4,5,6}',
    grades: ['Hedge-witch\'s', 'Cinder', 'Crowfeather', 'Gravelight', 'Ash Vigil'], nouns: ['Black Robe', 'Deep Hood', 'Long Gloves', 'Black Boots'],
    says: ['Bought from a widow who seemed pleased to see it go.', 'It has been burnt, and has decided it liked that.', 'The crows are friendly. That is worse.', 'There is a light in the lining. Do not follow it.', 'Sat beside one fire for a hundred years, until the fire was afraid of it.'] },
  red: { name: 'Both Hands', job: 'jb_red', wc: 'medium', lean: { int: [1, 3, 5, 7, 9], mp: [10, 20, 32, 46, 62] },
    two: 'atk%{3,4,5,6,8} matk%{3,4,5,6,8}', all: 'skill%{6,8,10,13,16} critsp+{1,1,2,2,3}',
    grades: ['Scarlet Cadet\'s', 'Crossed', 'Carmine', 'Meridian', 'Both Hands'], nouns: ['Red Coat', 'Feathered Hat', 'Duelling Gloves', 'High Boots'],
    says: ['The academy frowns on it in the refectory.', 'One pocket for the chalk, one for the whetstone.', 'It looks well at a party and better at the end of one.', 'Half the buttons are silver and half of them are not, and it matters which you do up first.', 'The left hand knows exactly what the right hand is doing.'] },
  cleric: { name: 'Evensong', job: 'jb_cleric', wc: 'medium', lean: { heal: [4, 8, 13, 18, 24], mp: [10, 22, 36, 52, 70] },
    two: 'heal%{5,7,9,12,15}', all: 'thrift%{5,7,9,11,14} mdef+{3,4,6,8,10}',
    grades: ['Almsgiver\'s', 'Chapel', 'Pilgrim-road', 'Reliquary', 'Evensong'], nouns: ['Surcoat', 'Coif', 'Mail Gloves', 'Temple Boots'],
    says: ['Patched with whatever the congregation had.', 'It has knelt more than it has walked.', 'Shells and tin saints, one from every shrine on the way.', 'A finger bone in the clasp. The saint said they would not be needing it.', 'Put it on at dusk and somebody, somewhere, begins to sing.'] },
  druid: { name: 'Green Year', job: 'jb_druid', wc: 'light', lean: { wis: [1, 3, 5, 7, 9], matk: [2, 4, 7, 10, 14], mp: [10, 22, 36, 52, 70] },
    two: 'natk%{4,5,7,9,11}', all: 'regen%{2,2,3,3,4} summon%{6,9,12,16,20}',
    grades: ['Seedling', 'Hedgerow', 'Old-growth', 'Antlered', 'Green Year'], nouns: ['Mantle', 'Circlet', 'Vine Wraps', 'Root Boots'],
    says: ['Water it, and it does the rest.', 'A wren lives in the left shoulder and will not be moved.', 'Moss on the north side, whichever way you are facing.', 'The stag was asked first. The stag thought about it.', 'It has buds and berries and one red leaf, all on the same day.'] },
  seer: { name: 'Veiled Eye', job: 'jb_seer', wc: 'cloth', lean: { int: [0, 1, 2, 4, 6], wis: [1, 2, 3, 4, 5], matk: [3, 6, 10, 14, 19], mp: [14, 28, 46, 64, 88] },
    two: 'mdef+{3,4,6,8,10}', all: 'ail%{5,7,9,12,15} ailturns+{1,1,1,1,2}',
    grades: ['Fairground', 'Lantern', 'Moonlit', 'Thirteen-bell', 'Veiled Eye'], nouns: ['Star Robe', 'Veil', 'Bangles', 'Silk Slippers'],
    says: ['Two coppers a palm. Three if it is good news.', 'You were going to buy it anyway.', 'The moon on the back is the one that is up tonight.', 'It rang once in the drawer. Then the letter came.', 'Something is looking out through it. It says it is sorry for your loss, and you have not had one.'] },
  engineer: { name: 'Master Key', job: 'jb_engineer', wc: 'medium', lean: { int: [1, 3, 5, 7, 9], acc: [2, 3, 4, 6, 8] },
    two: 'hp%{4,5,6,8,10}', all: 'summon%{8,12,16,20,25} fresh%{5,6,8,10,12}',
    grades: ['Tinker\'s', 'Journeyman\'s', 'Rivetwright\'s', 'Clockwork', 'Master Key'], nouns: ['Harness', 'Goggles', 'Work Gauntlets', 'Rivet Boots'],
    says: ['One of the pockets still has a mouse in it, and the mouse has a bed.', 'Every scorch mark has a story and most of them are the same story.', 'Forty rivets, forty-one holes.', 'Wind it on Sundays.', 'There is no lock it does not fit. There are a few it has asked not to be shown again.'] },
  alchemist: { name: 'Long Distillation', job: 'jb_alchemist', wc: 'light', lean: { int: [1, 3, 5, 7, 9], eva: [3, 4, 6, 8, 10] },
    two: 'dot%{8,10,13,16,20}', all: 'area%{6,8,10,13,16} thrift%{5,6,8,10,12}',
    grades: ['Herbalist\'s', 'Stillroom', 'Quicksilver', 'Vitriol', 'Long Distillation'], nouns: ['Long Coat', 'Beaked Mask', 'Rubbed Gloves', 'Tall Boots'],
    says: ['Mint, mostly, and something that was mint.', 'Do not lick the sleeve.', 'It beads. It rolls uphill if you are not watching.', 'The moths took one bite each.', 'Seven years over a low flame, and what was left at the end was the coat.'] },
  samurai: { name: 'Red Thread', job: 'jb_swordsman', adv: 'ja_samurai', wc: 'heavy', lean: { str: [1, 2, 4, 5, 7], dex: [0, 1, 1, 2, 3] },
    two: 'crit+{3,4,5,6,8}', all: 'first+1 finisher%{10,14,18,22,28}',
    grades: ['Footman\'s', 'Retainer\'s', 'Crescent', 'Demon-crest', 'Red Thread'], nouns: ['Lamellar', 'Crested Helm', 'Laced Sleeves', 'Shin Guards'],
    says: ['The lacing is new. The plates have met people.', 'Lent by the house. The house will want it back, or you.', 'The crescent on the brow catches the light exactly once.', 'The face on the mask was carved from memory, by somebody who had got away.', 'One thread, eight hundred feet of it, and not a knot anywhere.'] },
  warlord: { name: 'Thousand Banners', job: 'jb_warrior', adv: 'ja_warlord', wc: 'heavy', lean: { str: [1, 2, 3, 4, 6], cha: [0, 1, 2, 3, 4] },
    two: 'hp%{4,5,6,8,10}', all: 'inspire%{5,6,8,10,12} tenacity%{10,15,20,25,30}',
    grades: ['Sergeant\'s', 'Captain\'s', 'Marshal\'s', 'Conqueror\'s', 'Thousand Banners'], nouns: ['War Plate', 'Crowned Helm', 'Iron Fists', 'Iron Tread'],
    says: ['Loud, on purpose.', 'The map case comes with it. So does the map.', 'It has been saluted by accident on a clothes stand.', 'Three cities opened their gates to it. One of them was nowhere near the war.', 'Stand still in it for a moment and you will hear them, all of them, stopping behind you.'] },
};

// Defence by kind and piece, a number to a grade
const DEF = {
  heavy: { body: [11, 19, 27, 35, 43], head: [3, 5, 7, 9, 11], hands: [2, 4, 5, 6, 7], feet: [2, 4, 5, 6, 7] },
  medium: { body: [8, 14, 20, 26, 32], head: [2, 4, 5, 7, 8], hands: [2, 3, 3, 4, 5], feet: [2, 3, 3, 4, 5] },
  light: { body: [6, 10, 15, 20, 25], head: [2, 3, 4, 5, 6], hands: [1, 2, 2, 3, 4], feet: [1, 2, 2, 3, 4] },
  cloth: { body: [3, 5, 7, 9, 12], head: [1, 1, 2, 2, 3], hands: [0, 1, 1, 2, 2], feet: [0, 1, 1, 2, 2] },
};
// Magic defence, the whole suit's
const MDEF = { heavy: [2, 4, 6, 9, 12], medium: [2, 4, 7, 10, 13], light: [2, 5, 8, 11, 15], cloth: [5, 9, 14, 20, 26] };
const SHARE = { body: 0.4, head: 0.3, hands: 0.15, feet: 0.15 };
const PRICE = { body: [1100, 12000, 60000, 190000, 560000], head: [500, 5200, 26000, 84000, 250000], hands: [380, 4000, 20000, 64000, 190000], feet: [380, 4000, 20000, 64000, 190000] };
const WEIGHT = { heavy: [7, 3, 2, 3], medium: [5, 2, 1, 2], light: [2, 1, 0, 1], cloth: [1, 0, 0, 0] };
const ATTR = new Set(['str', 'dex', 'con', 'int', 'wis', 'cha']);
// A whole suit's total shared out so that the pieces add up to it: what rounding leaves goes to the body.
const shareOut = (n) => { const out = {}; let left = n; for (const s of ['head', 'hands', 'feet']) { out[s] = Math.floor(n * SHARE[s] + (s === 'head' ? 0.5 : 0)); left -= out[s]; } out.body = left; return out; };

export const setItemId = (key, grade, slot) => `set_${key}${grade + 1}_${slot}`;
// add(id, o) from items.js
export function defineSets(add) {
  for (const [key, S] of Object.entries(SETS)) for (let g = 0; g < 5; g++) {
    const lean = Object.fromEntries(Object.entries({ ...S.lean, mdef: MDEF[S.wc] }).map(([k, v]) => [k, shareOut(v[g])]));
    SET_SLOTS.forEach((slot, i) => {
      const o = { type: slot === 'body' ? 'armor' : slot, slot, name: `${S.grades[g]} ${S.nouns[i]}`, wc: S.wc, def: DEF[S.wc][slot][g], lvl: SET_LEVELS[g], value: PRICE[slot][g], weight: WEIGHT[S.wc][i], rarity: SET_RARITY[g],
        set: key, grade: g, desc: S.says[g] };
      for (const [k, by] of Object.entries(lean)) if (by[slot]) { if (ATTR.has(k)) (o.attr ||= {})[k] = by[slot]; else o[k] = by[slot]; }
      if (S.bard) o.bard = true;
      if (slot === 'body') o.vis = {}; // what it looks like: render/setgear.js, by its set and grade
      add(setItemId(key, g, slot), o);
    });
  }
}
