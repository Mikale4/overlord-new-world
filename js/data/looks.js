// Appearance: every choice the creation screens offer (character creation, the people you make, a follower's new
// look), and a random look that uses all of them. Every option is drawn by the renderer (render/folk.js and
// render/people.js); tests/looks.test.mjs builds a figure with and without each one and checks that it changes.
import { RACE_LOOK } from '../render/models.js';
import { HAIR_STYLES, HAIR_NAME, HEIGHTS, BUILDS, RACE_BEARDS, PAINTS, METALS_WORN, plainFace, smallFolk, raceHair, femWear, FEM_HAIR } from '../render/folk.js';
import { PALETTE, PANTS } from '../rpg/tailor.js';
import { RNG } from '../core/math.js';

// Skin beyond the tones a race's townsfolk are drawn from, for anyone you create.
export const EXTRA_SKINS = {
  human: [0xf9ddcd, 0xdaa57e, 0xb27b53, 0x6a4028, 0x4a2c1c],
  elf: [0xfae6d2, 0xd8b898, 0xc8a888],
  dark_elf: [0x9a6a48, 0x4a2c20, 0x7a5a5a],
  dwarf: [0xe8b894, 0xa8714a, 0x8a5a3a],
  goblin: [0x8aa04a, 0x5a6a2a, 0x7a7a3a],
  orc: [0x8a9a5a, 0x5a6a4a, 0x7a6a5a],
  lizardman: [0x2a4a3a, 0x6a7a3a, 0x3a5a6a],
  vampire: [0xf4ece8, 0xe0d4d0, 0xc8b8b8], dhampir: [0xf0e2da, 0xe4d0c4, 0xd0b8ac],
  skeleton: [0xeae4d4, 0xc8bca0, 0x9a9488],
  zombie: [0x6a7a5a, 0x9a8a78, 0x7a7a8a],
  demon: [0xc84a2a, 0x2a2a3a, 0x8a5a7a],
  angel: [0xfaf2e8, 0xe8c8a8, 0xc8a080],
  fallen_angel: [0xf0ece8, 0xb8b4b4, 0x9a9498],
  insectoid: [0x2a4a3a, 0x8a7a3a, 0x4a3a6a],
  doppelganger: [0xd8d0c8, 0xb8b0a8, 0xe0c8c0],
  automaton: [0x6a6e74, 0xd0b070, 0x8a5a3a],
  half_elf: [0xf9ddcd, 0xb27b53, 0x8a5a3a],
  werewolf: [0xdaa57e, 0x8a5a3a, 0xf4e0d0],
  dragonoid: [0xf0d0b8, 0x8a5a3a, 0xc8b8a8],
  slime: [0x3a3a48, 0xd8e8f0, 0x9a5ac8],
  dullahan: [0xd8dce4, 0xb8c0c8, 0xe8d8c0],
  brain_eater: [0x9a8ab8, 0xc8a8a0, 0x7a9a9a],
  ogre: [0x7a8a6a, 0xc8a080, 0x6a5a4a],
  minotaur: [0x6a5a50, 0xa87048, 0x3a2a20],
  troll: [0x4a5a3a, 0x8a7a5a, 0x6a6a6a],
  beastman: [0xf0e0c0, 0x3a2a1a, 0xb87a3a],
  bafolk: [0xc8a878, 0x5a4a3a, 0xf4f0e8],
  birdman: [0x8a2a1a, 0xc8a050, 0x4a5a3a],
  naga: [0xf0dcc0, 0x8a6a4a, 0x9ab08a],
  frost_giant: [0xe8f0f4, 0x8aa0b8, 0xc8d8d0],
  quagoa: [0x2a2420, 0x8a7a6a, 0x6a5a5a],
  zern: [0x1a1a1a, 0x8a7a2a, 0x4a2a4a],
  // a frost dragon's scales (the books' frost dragons are pale; these shades are this game's)
  frost_dragon: [0x8ab0c8, 0xc8ccd4, 0x6a7e9a],
  death_knight: [0x8a8676, 0x4a4a44, 0x6a5a52],
  ghost: [0xb8c8d8, 0xd0e0d8, 0xc8c0d8],
  succubus: [0xc89a84, 0x8a5a4a, 0xf0d8e0],
  // a magical beast's fur (this game's)
  magical_beast: [0x1e1c20, 0xa83a22, 0x5a6a4a],
};
export const HAIR_COLOURS = [0x1a1a1a, 0x2a1a10, 0x5a3a1a, 0x84492a, 0x9a3a1a, 0xc8642a, 0x8a6a3a, 0xc8a050, 0xe8d8a0, 0xf0ece0, 0x9c9ca6, 0xe8e6ea, 0x2a3a6a, 0x5a3a7a];
export const EYE_COLOURS = [0x4568b4, 0x6e4628, 0x3f7c4e, 0x8c6c2c, 0x7a8090, 0xc89a2a, 0xd0102a, 0x7a4ab0, 0x60a0ff, 0x30c0a0];
// Each people has its own colouring: the hair and eyes a race is born with (this game's choices where the books say nothing;
// the canon few: Aura and Mare's gold hair and odd eyes, Shalltear's silver hair and red eyes, Sebas's white hair).
const NATURAL_HAIR = [0x1a1a1a, 0x2a1a10, 0x5a3a1a, 0x84492a, 0x9a3a1a, 0xc8642a, 0x8a6a3a, 0xc8a050, 0xe8d8a0, 0x9c9ca6, 0xe8e6ea];
export const RACE_HAIR_COLOURS = {
  human: NATURAL_HAIR,
  half_elf: [...NATURAL_HAIR, 0xf0ece0, 0xc8ccd4],
  elf: [0xe8d8a0, 0xf0e4b0, 0xc0a060, 0xd8c070, 0xf0ece0, 0xc8ccd4, 0x8a6a3a, 0x6a4a2a, 0x3a2a1a, 0x9ab87a],
  dark_elf: [0xe8e8f0, 0xb0b0c0, 0xc8b8d8, 0xe8c860, 0xf0dc90, 0x1a1a1a, 0x5a3a7a, 0x9a8ab0],
  dwarf: [0x8a3a1a, 0xb8501e, 0x9a3a1a, 0x5a3a1a, 0x84492a, 0x2a1a10, 0xa0a0a0, 0xe8e6ea, 0xc8a050],
  goblin: [0x1a1a10, 0x2a2a22, 0x4a4a3a, 0xd8d8c8, 0x3a2a1a],
  orc: [0x1a1a10, 0x2a2a1a, 0x4a3a2a, 0x7a7a70, 0x7a2a1a],
  ogre: [0x1a1a10, 0x3a2a1a, 0x5a4a3a, 0x8a3a1a, 0x7a7a70],
  vampire: [0xe8d8b0, 0xe8e6ea, 0xc8ccd4, 0x1a1a1a, 0x2a3a6a, 0x8a1a2a, 0x5a0a14, 0xf0ece0], dhampir: [0xe8e6ea, 0xc8ccd4, 0x1a1a1a, 0x5a3a1a, 0xe8d8b0, 0x8a1a2a],
  zombie: [0x3a3020, 0x5a5040, 0x6a6a5a, 0x8a8a70, 0x9a8a60, 0x2a2a22],
  demon: [0x1a1010, 0x8a1a1a, 0xc82a2a, 0xe8e6ea, 0x9c9ca6, 0x5a3a7a, 0x2a3a6a, 0x3a1a3a],
  angel: [0xf0e0a0, 0xffffff, 0xe8d8a0, 0xf4e8c8, 0xc8ccd4, 0xd8b860],
  fallen_angel: [0x1a1a1e, 0x2a2a30, 0xe8e6ea, 0xc8ccd4, 0x9c9ca6, 0xf4f2ee],
  werewolf: [0x6a6a70, 0x3a3030, 0xc8b8a0, 0x8a5a3a, 0xe8e4dc, 0xc8442a, 0x1a1a1a, 0xb89060],
  dragonoid: [0xe8e6ea, 0x9c9ca6, 0x1a1a1a, 0x5a3a1a, 0x8a1a1a, 0x2a4a3a, 0xc8a24a],
  slime: [0xa8e070, 0x80d0e0, 0xf0d870, 0xe098c0, 0xe8d8a0, 0xb890e0, 0xf0f0f8],
  dullahan: [0x1a1a1a, 0x2a1a10, 0xe8e6ea, 0x5a3a1a, 0xc8a050, 0x9c9ca6],
  troll: [0x2a2a1a, 0x4a4a3a, 0x6a5a3a, 0x1a1a10, 0x5a6a3a, 0x8a8a70],
  naga: [0x1a1a1a, 0x3a3a2a, 0xe8e6ea, 0x5a6a4a, 0x2a4a3a, 0x9c9ca6, 0x5a3a1a],
  frost_giant: [0xf0f4f8, 0xc8dcec, 0x9ab0c8, 0xe8e0c0, 0x8a3a1a, 0x5a6a7a],
  ghost: [0xe8ecf0, 0xa8b4c0, 0x3a3a44, 0x8a9aaa, 0xd8d0b0, 0x5a4a3a],
  succubus: [0x141418, 0x2a1a2a, 0xe8e0d0, 0x8a1a2a, 0x3a2a5a, 0xc8a050],
};
const NATURAL_EYES = [0x4568b4, 0x6e4628, 0x3f7c4e, 0x8c6c2c, 0x7a8090, 0xc89a2a];
export const RACE_EYES = {
  human: NATURAL_EYES, half_elf: [...NATURAL_EYES, 0x7a4ab0],
  elf: [0x3f7c4e, 0x4568b4, 0x7a4ab0, 0xc89a2a, 0x9aa8b8, 0x30a090],
  dark_elf: [0x3f7c4e, 0x4568b4, 0x7a4ab0, 0xc89a2a, 0xd0102a, 0xe0a030],
  dwarf: [0x6e4628, 0x4568b4, 0x7a8090, 0x3f7c4e, 0x8c6c2c, 0x2a1a10],
  goblin: [0xe8c020, 0xd0302a, 0xe87a1a, 0x1a1a10, 0x9ac030],
  orc: [0xd0302a, 0xe8a020, 0x6e4628, 0xe8c020, 0x1a1a10],
  ogre: [0xc8a020, 0xe8c020, 0xd0302a, 0x6e4628],
  lizardman: [0xe8c020, 0xe8a020, 0x9ac030, 0xd0302a, 0x60a0ff],
  vampire: [0xd0102a, 0x8a0a1a, 0xe8b020, 0x9a3ad0, 0xff4a6a], dhampir: [0xd0102a, 0xa03040, 0x6a4a2a, 0x6080a0],
  skeleton: [0xff4030, 0x40a0ff, 0xa040ff, 0x40ff80, 0xffd040, 0xf0f0ff],
  zombie: [0xc8c860, 0xd8d8c8, 0x9a9a8a, 0xc8504a, 0x8ab0a0],
  demon: [0xffd040, 0xff4a2a, 0xe8a020, 0xa040ff, 0x50e070, 0xf0f0f0],
  angel: [0x60a0ff, 0xffd040, 0xe8f0ff, 0x90e0b0, 0xc8a0ff],
  fallen_angel: [0xc8203a, 0x8a0a1a, 0x9a3ad0, 0x6a2aa0, 0xe8b020, 0xc8a24a],
  insectoid: [0x30ff90, 0xff4040, 0xffa030, 0x40a0ff, 0xc060ff],
  automaton: [0x40e0ff, 0xff4040, 0xffb030, 0x50ff70, 0xf0f0ff],
  brain_eater: [0xf4f0e8, 0xf0e080, 0xf0a0c0, 0xa0d0f0],
  werewolf: [0xe8a020, 0xe8c040, 0xc87a1a, 0x60a0ff, 0x3f7c4e],
  dragonoid: [0xe8b020, 0xe88a20, 0x3f9c5e, 0xd0302a, 0x4a88d4],
  slime: [0x2a6ab0, 0x1a1a2a, 0xd0102a, 0xe8e8f0, 0x7a4ab0, 0x3f7c4e],
  dullahan: [0x8ab0d0, 0x7a8090, 0x3f7c4e, 0x7a4ab0, 0xd0102a],
  minotaur: [0x3a1a10, 0xd0302a, 0x1a1a10, 0xe8a020],
  troll: [0xe8c020, 0xd0302a, 0xe87a1a, 0x9ac030], beastman: [0xe8c020, 0x9ac030, 0xe8a020, 0x60a0ff], bafolk: [0xd8a020, 0xc87a1a, 0x8a6a2a, 0x9a3a1a],
  birdman: [0xe8c020, 0xe87a1a, 0x1a1a10, 0xd0302a], naga: [0xe8c020, 0x9ac030, 0xd0302a, 0x30c0a0], frost_giant: [0x60a0ff, 0xa8d8f0, 0x4568b4, 0xe8f0ff],
  quagoa: [0x1a1a10, 0xd0302a, 0x8a6a2a, 0x6e4628], zern: [0xe04030, 0xe8c020, 0x30c0a0, 0x9a3ad0],
  frost_dragon: [0xa8ecff, 0xe8c040, 0xd04040, 0x80f0b0], death_knight: [0xff2a1a, 0xff8a1a, 0x9a3aff, 0x40e0ff],
  ghost: [0x9ad8ff, 0xc8f0ff, 0x80ffc0, 0xe8e8f8, 0xc080ff], succubus: [0xe8c020, 0xd0102a, 0x9a3ad0, 0x30c0a0, 0xf0a0c0],
  magical_beast: [0x8af0ff, 0xffd84a, 0x9aff7a, 0xff7a5a, 0xd8a0ff],
};
export const BEARD_NAME = { none: 'None', stubble: 'Stubble', moustache: 'Moustache', goatee: 'Goatee', short: 'Beard', long: 'Long beard', forked: 'Forked beard', braided: 'Braided beard', great: 'Great beard' };
export const BUILD_NAME = { slim: 'Slim', average: 'Average', stocky: 'Stocky', heavy: 'Heavy' };
export const SCAR_NAME = { eye: 'Over an eye', cheek: 'On the cheek' };
export const GLASSES = [0xc8a24a, 0x70767f];
// the marks a face can carry, by race (a face as people.js paints it; skulls, snouts, chitin and masks have none)
const FACE_ROWS = {
  human: ['eye2', 'freckles', 'scar', 'paint', 'glasses', 'earring'], half_elf: ['eye2', 'freckles', 'scar', 'paint', 'glasses', 'earring'],
  elf: ['eye2', 'freckles', 'paint', 'glasses', 'earring'], dark_elf: ['eye2', 'scar', 'paint', 'earring'],
  dwarf: ['freckles', 'scar', 'glasses', 'earring'], goblin: ['scar', 'paint', 'earring'], orc: ['scar', 'paint', 'earring'], ogre: ['scar', 'paint', 'earring'],
  vampire: ['eye2', 'scar', 'earring'], dhampir: ['eye2', 'scar', 'earring', 'glasses'], zombie: ['eye2', 'scar'], demon: ['eye2', 'scar', 'paint', 'glasses', 'earring'], angel: ['eye2', 'paint'], fallen_angel: ['eye2', 'scar', 'paint', 'earring'],
  werewolf: ['eye2', 'freckles', 'scar', 'earring'], dragonoid: ['eye2', 'scar', 'earring'], slime: ['eye2'], dullahan: ['eye2', 'glasses', 'scar', 'earring'],
  troll: ['scar', 'paint', 'earring'], naga: ['eye2', 'scar', 'paint', 'earring'], frost_giant: ['eye2', 'scar', 'paint', 'earring'],
  death_knight: ['eye2', 'scar'], ghost: ['eye2', 'scar', 'glasses', 'earring'], succubus: ['eye2', 'paint', 'glasses', 'earring'],
};
const PAINT_LABEL = { succubus: 'Markings', orc: 'War paint', goblin: 'War paint', ogre: 'War paint', troll: 'War paint', frost_giant: 'Woad', naga: 'Markings', elf: 'Markings', dark_elf: 'Markings', demon: 'Markings', angel: 'Sigils', fallen_angel: 'Broken sigils' };
// a race's own features (render/folk.js reads these off the look)
const DEMON_TAILS = [0x2a2020, 0x8a1a1a, 0xd8d0c0];
const ANGEL_WINGS = [0xf4f4ff, 0xf0e0a0, 0xa8a8b0, 0x2a2a30];
// a fallen angel's (this game's own): black, charcoal, ash-grey; and the tips, crimson or burnt
const FALLEN_WINGS = [0x1e1c22, 0x2a2a30, 0x4a4a50, 0x8a8a90, 0xb0aeb0];
const FALLEN_TIPS = [0x9a1a2a, 0x6a0a14, 0x3a2a1a];
const WOLF_TAILS = [0x6a6a70, 0x3a3030, 0xc8b8a0, 0xe8e4dc, 0x8a5a3a];
// the race's own colour in look.feature: a dragonoid's scales, a dullahan's collar, a minotaur's horns
export const FEATURE = {
  dragonoid: { label: 'Scales', values: [0x3a6a5a, 0x8a2a1a, 0x2a3a6a, 0xc8a24a, 0x1a1a1e, 0xe8e6ea] },
  dullahan: { label: 'Collar', values: [0x1a1a1e, 0xf4f2ee, 0x8a1a2a, 0x2a3a6a, 0xc8a24a] },
  minotaur: { label: 'Horns', values: [0xe8e0c8, 0x3a3a3a, 0x8a7a5a, 0x6a5a4a] },
  beastman: { label: 'Mane and markings', values: [0x6a3a1a, 0x2a1a10, 0xc8902a, 0x1a1a1a, 0xe8e0d0] },
  bafolk: { label: 'Horns', values: [0x8a7a5a, 0x3a3a3a, 0xe8e0c8, 0x6a4a2a] },
  birdman: { label: 'Beak and talons', values: [0xe8b020, 0x3a3a3a, 0xe8e0c8, 0xd86a2a] },
  naga: { label: 'Scales', values: [0x4a6a3a, 0x2a3a2a, 0x8a6a2a, 0x3a4a6a, 0x6a2a2a, 0xc8b070] },
  quagoa: { label: 'Claws', values: [0xe8e0c8, 0x3a3430, 0xc8a050, 0x9aa0a8] },
  zern: { label: 'Wing cases', values: [0x8a6a2a, 0x2a2a30, 0x6a1a1a, 0x2a5a3a, 0xc8a02a] },
  frost_dragon: { label: 'Underside', values: [0xeef4f7, 0xd8dce4, 0xc8b89a, 0x9ab0c0] },
  magical_beast: { label: 'Mana markings', values: [0x5ad8ff, 0xffc84a, 0x7aff8a, 0xff5a8a, 0xb07aff, 0xf4f4ff] },
};
const featureDefault = (race) => { const R = RACE_LOOK[race] || {}; return R.belly ?? R.mark ?? R.scaled ?? R.collar ?? R.horn ?? R.mane ?? R.beak ?? R.coil ?? R.claw ?? R.shell ?? null; };

export const skinsFor = (race) => [...new Set([...(RACE_LOOK[race] || RACE_LOOK.human).skins, ...(EXTRA_SKINS[race] || [])])];
export const hairsFor = (race) => [...new Set([...((RACE_LOOK[race] || RACE_LOOK.human).hairs || []), ...(RACE_HAIR_COLOURS[race] || NATURAL_HAIR)])];
export const eyesFor = (race) => { const R = RACE_LOOK[race] || RACE_LOOK.human; return [...new Set([...(R.eyes ? [R.eyes] : []), ...(RACE_EYES[race] || EYE_COLOURS)])]; };
const choice = (key, label, values, group) => ({ key, label, kind: 'choice', values, group });
const swatch = (key, label, values, group, none) => ({ key, label, kind: 'swatch', values, group, none });
// what only one people has: a dullahan's head, an angel's wings, a lizardman's crest... (the first value is how the race is drawn
// unless chosen otherwise; all are this game's own designs except where the race's canon look gives them)
const RACE_ROWS = {
  dullahan: [choice('head', 'Head', [[null, 'On the collar'], ['arm', 'Carried'], ['float', 'Floating']], 'Race')],
  demon: [choice('horns', 'Horn shape', [[null, 'Curled'], ['ram', 'Ram'], ['straight', 'Straight'], ['small', 'Small']], 'Race')],
  angel: [choice('wingPairs', 'Wings', [[null, 'One pair'], [2, 'Two pairs'], [3, 'Three pairs']], 'Race')],
  fallen_angel: [choice('wingPairs', 'Wings', [[null, 'One pair'], [2, 'Two pairs'], [3, 'Three pairs']], 'Race')],
  elf: [choice('ears', 'Ears', [[null, 'Long'], ['swept', 'Swept back'], ['low', 'Drooping']], 'Race')],
  dark_elf: [choice('ears', 'Ears', [[null, 'Long'], ['swept', 'Swept back'], ['low', 'Drooping']], 'Race')],
  goblin: [choice('ears', 'Ears', [[null, 'Long'], ['torn', 'Torn'], ['low', 'Drooping']], 'Race')],
  orc: [choice('tusks', 'Tusks', [[null, 'Short'], ['long', 'Long'], ['broken', 'Broken']], 'Race')],
  ogre: [choice('tusks', 'Tusks', [[null, 'Short'], ['long', 'Long'], ['broken', 'Broken']], 'Race')],
  lizardman: [choice('crest', 'Crest', [[null, 'Ridge'], ['frill', 'Frill'], ['spines', 'Spines'], ['none', 'None']], 'Race')],
  insectoid: [choice('antennae', 'Feelers', [[null, 'Long'], ['short', 'Short'], ['plumed', 'Feathered'], ['none', 'None']], 'Race')],
  dragonoid: [choice('horns', 'Horns', [[null, 'None'], ['swept', 'Swept back'], ['crown', 'Crown']], 'Race')],
  slime: [swatch('core', 'Core', [0xff5a5a, 0x5ad0ff, 0xffd04a, 0xb070ff, 0x60ff90], 'Race', 'None')],
  skeleton: [choice('wear', 'Bones', [[null, 'Clean'], ['cracked', 'Cracked'], ['mossy', 'Mossy'], ['charred', 'Charred']], 'Race')],
  zombie: [choice('stitches', 'Stitches', [[false, 'None'], [true, 'Sewn']], 'Race')],
  vampire: [choice('fangs', 'Fangs', [[null, 'Small'], ['long', 'Long']], 'Race')],
  dhampir: [choice('fangs', 'Fangs', [[null, 'Small'], ['long', 'Long']], 'Race')],
  werewolf: [choice('ears', 'Ears', [[null, 'Upright'], ['fold', 'Folded']], 'Race'), choice('fangs', 'Fangs', [[null, 'Small'], ['long', 'Long']], 'Race')],
  minotaur: [swatch('ring', 'Nose ring', [0xd4a82a, 0xc8ccd4, 0x585c66], 'Race', 'None')],
  brain_eater: [choice('feelers', 'Feelers', [[null, 'Four'], ['six', 'Six'], ['short', 'Short']], 'Race')],
  automaton: [swatch('joints', 'Joints', [0xc8a24a, 0x70767f, 0xb87333, 0x1a1a1e], 'Race', 'Plating')],
  doppelganger: [choice('face', 'Face', [[null, 'Three holes'], ['smooth', 'Smooth']], 'Race')],
  troll: [choice('nose', 'Nose', [[null, 'Long'], ['hooked', 'Hooked'], ['bulbous', 'Bulbous']], 'Race'), choice('warts', 'Warts', [[false, 'None'], [true, 'Warty']], 'Race')],
  beastman: [choice('beast', 'Kind', [[null, 'Lion'], ['tiger', 'Tiger'], ['leopard', 'Leopard']], 'Race')],
  bafolk: [choice('horns', 'Horn shape', [[null, 'Swept back'], ['curled', 'Curled'], ['long', 'Long']], 'Race'), choice('tuft', 'Beard', [[null, 'Goatee'], ['long', 'Long'], ['none', 'None']], 'Race')],
  birdman: [choice('crest', 'Crest', [[null, 'Smooth'], ['plume', 'Plume'], ['tuft', 'Ear tufts']], 'Race'), swatch('wings', 'Wings', [0xf4f0e8, 0x1a1a20, 0xb8862a, 0xc84a2a, 0x4a6a9a], 'Race', 'Same')],
  naga: [choice('pattern', 'Pattern', [[null, 'Banded'], ['plain', 'Plain'], ['diamond', 'Diamonds']], 'Race')],
  frost_giant: [choice('rime', 'Rime', [[null, 'Frosted'], ['icicles', 'Icicles'], ['none', 'None']], 'Race')],
  quagoa: [swatch('ore', 'Ore sheen', [0xc0c6cc, 0xd4a82a, 0xb87333, 0x50607a], 'Race', 'None')],
  zern: [choice('antennae', 'Feelers', [[null, 'Clubbed'], ['long', 'Long'], ['none', 'None']], 'Race')],
  frost_dragon: [choice('horns', 'Horns', [[null, 'Swept back'], ['crown', 'Crowned'], ['straight', 'Upright']], 'Race')],
  magical_beast: [choice('horns', 'Horns', [[null, 'None'], ['antlers', 'Antlers'], ['crystal', 'Mana crystal'], ['ram', 'Ram']], 'Race'), choice('ears', 'Ears', [[null, 'Tall'], ['tufted', 'Tufted'], ['round', 'Round']], 'Race'),
    choice('mane', 'Mane', [[null, 'Ruff'], ['long', 'Long'], ['none', 'Sleek']], 'Race'), choice('tailShape', 'Tail', [[null, 'Plume'], ['twin', 'Twin tails'], ['club', 'Scaled club']], 'Race')],
  death_knight: [swatch('veins', 'Veins of light', [0xff3a1a, 0x8a4aff, 0x3affa0], 'Race', 'None')],
  ghost: [choice('wisp', 'Below the waist (hidden under a long robe or gown)', [[null, 'A trailing wisp'], ['short', 'Fading out'], ['chains', 'Chained']], 'Race')],
  succubus: [choice('horns', 'Horn shape', [[null, 'Curled'], ['straight', 'Straight'], ['small', 'Small']], 'Race'), swatch('wings', 'Wings', [0xf4f0e8, 0x6a1a2a, 0x3a2a5a, 0x8a8a90], 'Race', 'Black')],
};
export const RACE_KEYS = [...new Set(Object.values(RACE_ROWS).flat().map((r) => r.key))];

// The rows of the appearance designer for a race and sex: [{key, label, kind: 'swatch'|'choice', values, group, none}].
// A choice's values are [value, name]; a swatch's are colours; `none` names the empty choice ('None', 'Same').
export function lookOptions(race, sex) {
  const R = RACE_LOOK[race] || RACE_LOOK.human, fem = sex === 'f', face = plainFace(race, R), styles = HAIR_STYLES[fem ? 'f' : 'm'];
  // a dragon is drawn as a dragon (render/beasts.js): scales, eyes, underside and horns, and nothing to wear; a
  // magical beast likewise: fur, eyes, its mana markings, horns, ears, mane and tail
  if (R.beast) return [swatch('skin', R.skinLabel ?? 'Scales', skinsFor(race), 'Body'), swatch('eyes', 'Eyes', eyesFor(race), 'Face'), swatch('feature', FEATURE[race].label, FEATURE[race].values, 'Race'), ...(RACE_ROWS[race] || [])];
  const rows = [swatch('skin', R.skinLabel ?? (R.bones ? 'Bone' : R.construct ? 'Plating' : R.insect || race === 'lizardman' ? 'Scales' : R.bull ? 'Hide' : R.slime ? 'Gel' : 'Skin'), skinsFor(race), 'Body')];
  if (!smallFolk(race)) rows.push(choice('height', 'Height', HEIGHTS, 'Body'));
  rows.push(choice('build', 'Build', Object.entries(BUILD_NAME), 'Body'));
  // (a woman of the hairless peoples in FEM_HAIR may choose hair: none unless she does)
  const optHair = fem && FEM_HAIR.has(race);
  if ((!R.noHair && race !== 'skeleton') || optHair) {
    rows.push(swatch('hair', 'Colour', hairsFor(race), 'Hair'));
    rows.push(choice('hairStyle', 'Style', [...(optHair ? [[null, 'None']] : []), ...raceHair(race, sex).map((i) => [i, HAIR_NAME[styles[i]]])], 'Hair'));
    if (!fem && RACE_BEARDS[race]) rows.push(choice('beard', 'Facial hair', RACE_BEARDS[race].map((b) => [b, BEARD_NAME[b]]), 'Hair'));
  }
  const eyes = eyesFor(race);
  if (!R.blank) rows.push(swatch('eyes', R.bones ? 'Eye-light' : R.construct ? 'Lenses' : 'Eyes', eyes, 'Face'));
  if (face) {
    const F = new Set(FACE_ROWS[race] || FACE_ROWS.human);
    if (F.has('eye2')) rows.push(swatch('eye2', 'Odd eye', eyes, 'Face', 'Same'));
    if (F.has('freckles')) rows.push(choice('freckles', 'Freckles', [[false, 'No'], [true, 'Yes']], 'Face'));
    if (F.has('scar')) rows.push(choice('scar', 'Scar', [[null, 'None'], ...Object.entries(SCAR_NAME)], 'Face'));
    if (F.has('paint')) rows.push(swatch('paint', PAINT_LABEL[race] || 'Face paint', PAINTS, 'Face', 'None'));
    if (F.has('glasses')) rows.push(swatch('glasses', 'Spectacles', GLASSES, 'Face', 'None'));
    if (F.has('earring')) rows.push(choice('earring', race === 'dwarf' ? 'Rings' : 'Earrings', [[null, 'None'], ...Object.keys(METALS_WORN).map((m) => [m, m[0].toUpperCase() + m.slice(1)])], 'Face'));
  }
  if (race === 'demon') {
    rows.push(choice('noHorns', 'Horns', [[false, 'Horned'], [true, 'None']], 'Race'));
    rows.push(swatch('tailCol', 'Tail', DEMON_TAILS, 'Race', 'Skin'));
  }
  if (race === 'angel') {
    rows.push(swatch('wings', 'Wing colour', ANGEL_WINGS, 'Race'));
    rows.push(choice('noHalo', 'Halo', [[false, 'Shining'], [true, 'Hidden']], 'Race'));
  }
  if (race === 'fallen_angel') {
    rows.push(swatch('wings', 'Wing colour', FALLEN_WINGS, 'Race'));
    rows.push(swatch('wingTips', 'Wing tips', FALLEN_TIPS, 'Race', 'Plain'));
    rows.push(choice('noHalo', 'Halo', [[false, 'Cracked'], [true, 'None']], 'Race'));
  }
  if (R.wolf) rows.push(swatch('tailCol', 'Tail', WOLF_TAILS, 'Race', 'Hair'));
  if (FEATURE[race]) rows.push(swatch('feature', FEATURE[race].label, FEATURE[race].values, 'Race'));
  // a bafolk woman's beard is hers to choose (none unless she does)
  rows.push(...(RACE_ROWS[race] || []).map((row) => (fem && row.key === 'tuft' ? choice('tuft', 'Beard', [[null, 'None'], ['goatee', 'Goatee'], ['long', 'Long']], 'Race') : row)));
  // a skeleton in plain clothes is bare bones; what it wears under leather or mail is its old clothes, unchosen. A woman's
  // plain clothes are her people's (render/folk.js femWear): the rows name them
  if (!R.bones) {
    const w = fem ? femWear(race) : 'man', [top, legs] = CLOTHES_ROWS[w] || CLOTHES_ROWS.man;
    rows.push(swatch('shirt', top, PALETTE, 'Clothes'));
    if (legs) rows.push(swatch('pants', legs, PANTS, 'Clothes'));
  }
  return rows;
}
export const LOOK_GROUPS = ['Body', 'Hair', 'Face', 'Race', 'Clothes'];
// the Clothes rows by what is worn: [the clothes, the legs] (no legs row where none show: under a gown, a wrap's bare legs)
const CLOTHES_ROWS = { man: ['Clothes', 'Trousers'], none: ['Clothes', 'Trousers'], dress: ['Dress', 'Legwear'], gown: ['Gown', null], wrap: ['Wraps', null], revealing: ['Outfit', 'Stockings and gloves'], top: ['Top', 'Hip cloth'] };

// What a row shows as chosen: the look's own value, or what the figure is drawn with when it has none.
export function lookValue(look, key, race, sex) {
  if (look[key] != null) return look[key];
  const R = RACE_LOOK[race] || RACE_LOOK.human;
  const D = { height: 0, build: 'average', hairStyle: sex === 'f' && FEM_HAIR.has(race) ? null : raceHair(race, sex)[0] ?? 0, stitches: false, freckles: false, scar: null, earring: null, noHorns: false, noHalo: false, wingTips: null, eye2: null, paint: null, glasses: null, tailCol: null, eyes: R.eyes ?? null, wings: R.wings ?? null, feature: featureDefault(race),
    beard: R.beard && sex !== 'f' ? 'long' : 'none' };
  return key in D ? D[key] : null;
}
// Set one field from the designer; null (the empty choice) removes it.
export function setLook(look, key, v) {
  if (v == null || v === false) delete look[key];
  else look[key] = v;
  return look;
}

// A random look for a race and sex that uses every option, the usual ones most often.
export function randomLook(race, sex, seed = (Math.random() * 1e9) | 0) {
  const r = new RNG(seed), R = RACE_LOOK[race] || RACE_LOOK.human, fem = sex === 'f', face = plainFace(race, R), hs = raceHair(race, sex);
  const L = {
    skin: r.chance(0.75) ? r.pick(R.skins) : r.pick(skinsFor(race)),
    hair: R.hairs && r.chance(0.7) ? r.pick(R.hairs) : r.pick(hairsFor(race)),
    hairStyle: r.chance(0.7) ? hs[r.int(0, Math.min(3, hs.length - 1))] : r.pick(hs),
    shirt: r.pick(PALETTE), pants: r.pick(PANTS),
  };
  if (!smallFolk(race)) { const h = r.int(0, 9); if (h < 2) L.height = -2; else if (h > 7) L.height = 2; else if (h === 7 && r.chance(0.3)) L.height = 4; }
  const b = r.int(0, 19); if (b < 3) L.build = 'slim'; else if (b > 16) L.build = 'heavy'; else if (b > 12) L.build = 'stocky';
  const beards = RACE_BEARDS[race];
  if (!fem && !R.noHair && beards) L.beard = race === 'dwarf' && r.chance(0.7) ? r.pick(['long', 'long', 'forked', 'braided', 'great']) : r.pick(['none', 'none', 'none', ...beards]);
  const eyes = eyesFor(race);
  if (!R.blank && (!R.eyes || r.chance(0.3))) L.eyes = r.pick(eyes);
  if (face) {
    if (r.chance(race === 'dark_elf' ? 0.25 : 0.03)) L.eye2 = r.pick(eyes);
    if (r.chance(0.12)) L.freckles = true;
    if (r.chance(['orc', 'goblin', 'ogre'].includes(race) ? 0.2 : 0.05)) L.scar = r.pick(Object.keys(SCAR_NAME));
    if (r.chance(['orc', 'goblin', 'ogre', 'dark_elf'].includes(race) ? 0.25 : 0.03)) L.paint = r.pick(PAINTS);
    if (r.chance(0.05)) L.glasses = r.pick(GLASSES);
    if (r.chance(0.12)) L.earring = r.pick(Object.keys(METALS_WORN));
  }
  if (race === 'angel' && r.chance(0.2)) L.wings = r.pick(ANGEL_WINGS);
  if (race === 'fallen_angel') { if (r.chance(0.4)) L.wings = r.pick(FALLEN_WINGS); if (r.chance(0.35)) L.wingTips = r.pick(FALLEN_TIPS); if (r.chance(0.3)) L.noHalo = true; }
  if (race === 'demon' && r.chance(0.3)) L.tailCol = r.pick(DEMON_TAILS);
  if (R.wolf && r.chance(0.25)) L.tailCol = r.pick(WOLF_TAILS);
  if (FEATURE[race] && r.chance(0.35)) L.feature = r.pick(FEATURE[race].values);
  // the race's own features, now and then other than the usual
  for (const row of RACE_ROWS[race] || []) if (r.chance(0.35)) { const v = row.kind === 'swatch' ? r.pick(row.values) : r.pick(row.values.slice(1))[0]; if (v != null && v !== false) L[row.key] = v; }
  // only what this race and sex can choose (no hair on the hairless, no shirt on bare bones)
  const keys = new Set(lookOptions(race, sex).map((x) => x.key));
  for (const k of Object.keys(L)) if (!keys.has(k)) delete L[k];
  // a woman's clothes in her people's colours, most often: hide and earth for a wrap; black, wine and violet for a succubus
  if (fem && L.shirt != null && r.chance(0.75)) {
    const w = femWear(race);
    if (w === 'wrap') L.shirt = r.pick([0x7a5a3a, 0x9a8a6a, 0x8a3a2a, 0xb08a3a, 0x4a6a3a]);
    else if (w === 'revealing') { L.shirt = r.pick([0x1a1a1e, 0x8a1a2a, 0x4a2a5a, 0x2a2a2a]); if (L.pants != null) L.pants = r.pick([0x1a1a1e, 0x2a2a2a, 0x5a2a2a]); }
  }
  // a woman of a hairless people with hair of her own, now and then (an automaton or a doppelganger often, a death knight seldom)
  if (fem && FEM_HAIR.has(race) && !r.chance(race === 'death_knight' ? 0.25 : 0.6)) delete L.hairStyle;
  return L;
}
