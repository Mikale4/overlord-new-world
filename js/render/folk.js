// Detailed people: Overlord's looks (race, sex, armour, helm, weapon, shield, cape) built with Trap Trick's
// townsfolk builder (people.js) at 2.4 cm voxels, then given what this world needs on top: races (pointed
// ears, tusks, snouts, horns, wings, halos, bones, chitin, metal), armour (mail, plate, leather, hide, robes),
// closed helms, hoods and masks, capes, shields and weapons. The result is wired to the same rig contract as
// the old blocky models, so models.js animates it unchanged (plus knees and elbows).
import { NEW_ARMS, newArm } from './newarms.js';
import { GUN_ARMS, gunArm } from './guns.js';
import { BODIES, bodyFor } from '../data/bodies.js';
import { evolveFolk } from './evolve.js';
import { wearSets } from './setgear.js';
import { wearOwn } from './worn.js';
import { staffTop } from './stavetops.js';
import * as THREE from '../../vendor/three/three.module.min.js';
import { VX } from './vox.js';
import { PEOPLE } from './people.js';
import { ainzRegalia, guildStaff } from './ainz.js';
import { CANON, CANON_METALS, canonWeapon, umbrellaGrid } from './guardians.js';
import { signatureGrid, SIGNATURE } from './signature.js';
import { TRAPTRICK } from './traptrick.js';
import { GREY_SHIELDS, greyShield } from './greyvox.js';

const S = 0.024, OLD = 0.0625, TAU = Math.PI * 2;
const H = VX.hash3, glow = VX.glow;
const ch = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const rgb = (r, g, b) => { const f = (v) => Math.max(0, Math.min(255, Math.round(v))); return (f(r) << 16) | (f(g) << 8) | f(b); };
const shade = (c, k) => { const [r, g, b] = ch(c); return rgb(r * k, g * k, b * k); };
const tint = (c, k) => { const [r, g, b] = ch(c); return rgb(r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k); };
const mix = (a, b, t) => { const A = ch(a), B = ch(b); return rgb(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); };
// the colour of an Alchemist's brew in its flask, and of its burst (data/items.js BREWS col)
export const BREW_COL = { smoke: 0x8a8a92, flame: 0xe8601a, dark: 0x4a1a62, green: 0x5ac04a, blue: 0x3a7ae0, mana: 0x9a5ae0, stamina: 0xd8b040 };
const noise = (c, x, y, z, k = 0.16) => (H(x, y, z) < k ? shade(c, 0.92) : c);

const WOOD = 0x7a5032, WOOD_D = 0x553620, WOOD_L = 0xa8743e, LEATHER = 0x6a4228, LEATHER_D = 0x4a2e1c, BRASS = 0xc8a24a;
const IRON = 0x585c66, STEEL = 0xa4aab4, STEEL_L = 0xd2d8e0, STEEL_D = 0x70767f;
// a metal's dark, base and light tones; flame and cold edges glow
// a Bard's instruments: [dark or back, main or face, light or edge] (weaponGrid's lute, flute, drum, harp...)
const INSTR_TONE = {
  wood: [0x8a4a22, 0xd8b478, 0x5a2c14], fine: [0x6a3018, 0xe8c890, 0xe8e0d0], moon: [0xc8c0a8, 0xf0ead8, 0x9aa4b8], black: [0x1e1a1e, 0x3a3238, 0xf4f0e8],
  reed: [0x8a6a30, 0xc8a860], silver: [0x8a8e96, 0xd8dce4, 0xf4f6fa], bone: [0xa89e88, 0xe8e0c8, 0xf8f4e8], storm: [0x2a2a3a, 0xb8c0d0, glow(0x60a0ff)],
  star: [0x2a2440, 0x4a3a6a, glow(0xe0e8ff)],
};
const METAL = {
  iron: [IRON, 0x8a8e96, 0xb4b8c0], steel: [STEEL_D, STEEL, STEEL_L], mithril: [0x5a98b0, 0xa8e0f0, 0xe8fbff],
  orichalcum: [0x9a6a28, 0xe0b070, 0xffe4a8], adamantite: [0x24304a, 0x50607a, 0x8a9ab8], dark: [0x141218, 0x2a2030, 0x4a3a58],
  gold: [0x9a7414, 0xd4a82a, 0xf8e070], bone: [0xa89e88, 0xddd6c3, 0xf4efe0], flame: [0xa83a10, 0xff8a2a, glow(0xffd060)],
  cold: [0x3a7aa8, 0x9ad8f8, glow(0xe8ffff)], wood: [WOOD_D, WOOD, WOOD_L],
};
const ARMOR_ALIAS = { heavy: 'plate', medium: 'chain', light: 'leather' };
const ARMOR = {
  cloth: { body: 0x6a5a48, trim: 0x4a3a28 }, robe: { body: 0x3a3a6a, trim: 0xc0a040 }, leather: { body: 0x6a4428, trim: 0x3a2818 },
  hide: { body: 0x7a6040, trim: 0x4a3a20 }, chain: { body: 0x8a8e94, trim: 0x5a5e64 }, plate: { body: 0xb8bcc4, trim: 0x6a6e78 },
  darkplate: { body: 0x24222a, trim: 0x8a1a1a }, gi: { body: 0xe4dccc, trim: 0x2a2a2a }, priest: { body: 0xe0dcd0, trim: 0xc0a040 },
  fine: { body: 0x2a3a7a, trim: 0xc0a040 }, // silk finery: Imperial blue silk with gold
  dress: { body: 0x7a5a6a, trim: 0xc0a040 }, // a dress (data/items.js DRESSES): its own colour, cut by vis.gown
};

// the hair styles offered at character creation. look.hairStyle is an index into the list for one's sex: the first four
// are each sex's usual styles (townsfolk are drawn from those), the rest are the same for everyone.
const MORE_HAIR = ['ponytail', 'topknot', 'pigtails', 'mohawk', 'shaved', 'bald', 'elfbraids', 'crownbraid', 'twinbraids', 'scalplock', 'wisps', 'mane', 'ringlets', 'swept'];
export const HAIR_STYLES = { f: ['long', 'bob', 'bun', 'braid', 'curls', 'short', 'messy', ...MORE_HAIR], m: ['short', 'messy', 'long', 'curls', 'bob', 'braid', 'bun', ...MORE_HAIR] };
export const HAIR_NAME = { long: 'Long', bob: 'Bob', bun: 'Bun', braid: 'Braid', curls: 'Curls', short: 'Short', messy: 'Messy', ponytail: 'Ponytail', topknot: 'Topknot', pigtails: 'Pigtails', mohawk: 'Crest', shaved: 'Shaved', bald: 'Balding',
  elfbraids: 'Elven braids', crownbraid: 'Crown braid', twinbraids: 'Twin braids', scalplock: 'Scalp lock', wisps: 'Wisps', mane: 'Mane', ringlets: 'Ringlets', swept: 'Swept back' };
// a look's height and build, and its facial hair: what the creation screens offer (rows added to the frame, girth)
export const HEIGHTS = [[-4, 'Short'], [-2, 'Shorter'], [0, 'Average'], [2, 'Tall'], [4, 'Very tall']];
export const BUILDS = { slim: 0.86, average: 1, stocky: 1.12, heavy: 1.24 };
export const BEARDS = ['none', 'stubble', 'moustache', 'goatee', 'short', 'long', 'forked', 'braided', 'great'];
// Each people wears its own hair and beards (this game's choices: the books describe few of them). The first four of a
// race's styles are what its townsfolk mostly wear. Races with no beards here (elves, dark elves, goblins, angels, slimes)
// have no facial-hair row; the hairless have no hair rows at all.
const COMMON_HAIR = ['short', 'messy', 'long', 'curls', 'bob', 'braid', 'bun', 'ponytail', 'topknot', 'pigtails', 'mohawk', 'shaved', 'bald'];
export const RACE_HAIR = {
  human: [...COMMON_HAIR, 'crownbraid', 'swept', 'ringlets', 'twinbraids'],
  half_elf: ['short', 'long', 'messy', 'braid', 'bob', 'bun', 'ponytail', 'curls', 'pigtails', 'elfbraids', 'crownbraid', 'swept'],
  elf: ['long', 'elfbraids', 'braid', 'short', 'bun', 'bob', 'ponytail', 'crownbraid', 'swept'],
  dark_elf: ['short', 'bob', 'long', 'elfbraids', 'braid', 'ponytail', 'pigtails', 'crownbraid', 'mohawk'],
  dwarf: ['short', 'twinbraids', 'braid', 'messy', 'long', 'bun', 'topknot', 'crownbraid', 'mohawk', 'shaved', 'bald'],
  goblin: ['wisps', 'mohawk', 'topknot', 'scalplock', 'shaved', 'messy'],
  orc: ['mohawk', 'topknot', 'scalplock', 'shaved', 'twinbraids', 'messy', 'braid', 'long', 'bald'],
  ogre: ['shaved', 'messy', 'scalplock', 'wisps', 'topknot', 'bald', 'mane'],
  vampire: ['long', 'swept', 'ringlets', 'bob', 'bun', 'ponytail', 'short', 'braid', 'crownbraid'],
  dhampir: ['long', 'swept', 'short', 'messy', 'ponytail', 'braid', 'bob', 'crownbraid'],
  zombie: ['wisps', 'messy', 'long', 'short', 'bald', 'braid', 'bob'],
  demon: ['swept', 'long', 'short', 'messy', 'ponytail', 'ringlets', 'mohawk', 'bun'],
  angel: ['long', 'ringlets', 'curls', 'short', 'braid', 'crownbraid', 'bun', 'bob'],
  fallen_angel: ['long', 'short', 'messy', 'braid', 'ponytail', 'bob', 'ringlets', 'bun'],
  werewolf: ['mane', 'messy', 'short', 'long', 'ponytail', 'braid', 'topknot', 'shaved'],
  dragonoid: ['swept', 'short', 'long', 'ponytail', 'topknot', 'braid', 'mane', 'bald'],
  slime: ['long', 'bob', 'ringlets', 'short', 'curls', 'ponytail', 'pigtails', 'bun'],
  dullahan: ['bun', 'short', 'bob', 'long', 'braid', 'crownbraid', 'swept', 'ponytail'],
  troll: ['wisps', 'messy', 'long', 'scalplock', 'mane', 'bald', 'shaved'],
  naga: ['long', 'swept', 'braid', 'topknot', 'ponytail', 'bun', 'shaved', 'ringlets'],
  frost_giant: ['long', 'braid', 'twinbraids', 'messy', 'topknot', 'mane', 'shaved', 'bald'],
  ghost: ['long', 'wisps', 'messy', 'bob', 'braid', 'ringlets', 'short', 'bun'],
  succubus: ['long', 'swept', 'ringlets', 'ponytail', 'bob', 'bun', 'curls', 'braid'],
};
export const RACE_BEARDS = {
  human: ['none', 'stubble', 'moustache', 'goatee', 'short', 'long'],
  half_elf: ['none', 'stubble', 'moustache', 'goatee', 'short'],
  dwarf: ['none', 'stubble', 'moustache', 'short', 'long', 'forked', 'braided', 'great'],
  orc: ['none', 'stubble', 'goatee', 'short'], ogre: ['none', 'stubble', 'short', 'long'],
  vampire: ['none', 'stubble', 'moustache', 'goatee'], dhampir: ['none', 'stubble', 'moustache', 'goatee', 'short'], zombie: ['none', 'stubble', 'short', 'long'],
  demon: ['none', 'goatee', 'moustache', 'short'], werewolf: ['none', 'stubble', 'short', 'long'],
  dragonoid: ['none', 'moustache', 'goatee', 'short', 'long'], dullahan: ['none', 'stubble', 'moustache', 'short'],
  troll: ['none', 'stubble', 'goatee', 'long'], naga: ['none', 'moustache', 'goatee', 'long', 'forked'], frost_giant: ['none', 'short', 'long', 'forked', 'braided', 'great'],
  ghost: ['none', 'stubble', 'moustache', 'short', 'long'], succubus: ['none', 'stubble', 'goatee', 'moustache'],
};
// a race's hair styles as indices into the list for one's sex (what look.hairStyle holds)
// What a woman wears in plain clothes, by people (this game's own choices): 'dress' unless named here. A wrap for the
// peoples of hide and the wild, a gown for the night's and heaven's, a succubus's revealing clothes (her nature is to
// tempt), a naga's top (no legs for a skirt), and nothing more for bare bones or a death knight's dead flesh.
const FEM_WEAR = {
  succubus: 'revealing', naga: 'top',
  vampire: 'gown', angel: 'gown', fallen_angel: 'gown', ghost: 'gown', demon: 'gown', brain_eater: 'gown',
  lizardman: 'wrap', orc: 'wrap', ogre: 'wrap', troll: 'wrap', goblin: 'wrap', beastman: 'wrap', minotaur: 'wrap', bafolk: 'wrap', birdman: 'wrap',
  quagoa: 'wrap', frost_giant: 'wrap', zern: 'wrap', insectoid: 'wrap',
  skeleton: 'none', death_knight: 'none',
};
export const femWear = (race) => FEM_WEAR[race] || 'dress';
// The hairless peoples whose women may still choose hair (a style chosen; none unless one is): an automaton's (Shizu's
// people: CZ2128 Delta has hers), a doppelganger's in the shape it takes, a death knight's that grew before it died.
// The beasts and the peoples with heads of their own (a lizard's, a cat's, a goat's...) keep their own heads.
export const FEM_HAIR = new Set(['automaton', 'doppelganger', 'death_knight']);
export const womansHair = (sp, R) => sp.sex === 'f' && FEM_HAIR.has(sp.race) && sp.hairStyle != null && !R.beast;
export const raceHair = (race, sex) => { const list = HAIR_STYLES[sex === 'f' ? 'f' : 'm']; return (RACE_HAIR[race] || RACE_HAIR.human).map((n) => list.indexOf(n)).filter((i) => i >= 0); };

// ------------------------------------------------------------------------------------------ the description
// hats of cloth and straw (render/people.js draws them), as a look's helm
export const SOFT_HATS = ['cap', 'feather', 'witch', 'straw', 'kerchief'];
// Overlord's look (sp) and race look (R) become a people.js description (L), and notes for the extras.
function describe(sp, R) {
  // the Floor Guardians are built from their own designs (guardians.js)
  if (sp.canon && CANON[sp.canon]) return { L: CANON[sp.canon].look(sp), armor: 'canon', col: 0, trim: 0, scale: sp.scale || 1 };
  const race = sp.race || 'human', fem = sp.sex === 'f';
  const armor = ARMOR_ALIAS[sp.armor] || sp.armor || 'cloth', ar = ARMOR[armor] || ARMOR.cloth, col = sp.armorCol ?? ar.body;
  const L = { fem, skin: sp.skin ?? 0xe8b894, hair: sp.hair ?? 0x3a2a1a };
  const small = (sp.scale || 1) <= 0.72;
  // build: children and small folk use the child's frame; big folk the big one
  let scale = (sp.scale || R.scale || 1);
  if (race === 'goblin' && !sp.grown) { L.kid = true; scale = (sp.scale || 1) * 0.95; }
  else if (race === 'goblin') scale = 0.94; // a hobgoblin or greater: a man's frame, near a man's height
  else if (race === 'dwarf') { L.big = true; scale *= 0.8; }
  else if (R.stout) { L.big = true; scale *= 0.86; } // a quagoa: broad and low
  else if (race === 'orc' || sp.bulky || R.bulky) { L.big = true; if (race === 'orc') scale = (sp.scale || 1) * 1.04; }
  else if (small) { L.kid = true; scale = (sp.scale || 1) / 0.72; if (race === 'human' || race === 'elf') scale = 1; }
  else if (sp.teen) L.teen = true; // a child of yours nearly grown (rpg/family.js)
  if (sp.baby) scale *= 0.62;        // and one still too small to go out
  if (race === 'elf' || race === 'dark_elf') L.h = 2;
  if (R.h) L.h = (L.h || 0) + R.h;
  // a look's own height (rows on the frame) and build (girth); children and small folk keep theirs
  if (sp.height && !L.kid) L.h = (L.h || 0) + Math.max(-4, Math.min(4, sp.height));
  if (BUILDS[sp.build] && BUILDS[sp.build] !== 1) L.girth = BUILDS[sp.build];
  if (L.kid) delete L.fem, (L.dress = undefined);
  // hair
  const hs = sp.hairStyle ?? 0, styles = fem ? HAIR_STYLES.f : HAIR_STYLES.m;
  L.style = typeof hs === 'string' ? (styles.includes(hs) ? hs : styles[0]) : styles[hs % styles.length]; // by name, or by its number
  if ((R.noHair || race === 'skeleton') && !womansHair(sp, R)) L.bald = true;
  // facial hair: a style by name, true for a short beard; dwarf men wear a long one unless they choose otherwise
  const bd = sp.beard === 'none' || sp.beard === false ? null : sp.beard ?? (R.beard && !fem ? 'long' : null);
  if (bd && !R.noHair) L.beard = bd === true ? (race === 'dwarf' ? 'long' : true) : bd === 'short' ? true : bd;
  if (sp.headShape) { L.bald = true; delete L.beard; } // a head of its own (a dog's, a mushroom's): no hair or beard of a person's
  if (fem && !L.kid) { L.lips = typeof hs === 'string' || H(hs, 3, 7) < 0.6; L.blush = true; } // a style chosen by name always shows lips (as it always has: no number to vary it by)
  if (sp.eyes != null || R.eyes) L.eye = sp.eyes ?? R.eyes;
  if (sp.eye2 != null) L.eye2 = sp.eye2;
  if (sp.freckles) L.freckles = true;
  if (race === 'elf' || race === 'dark_elf') L.ears = sp.ears === 'swept' || sp.ears === 'low' ? sp.ears : 'long';
  if (R.ears === 'half') L.ears = 'half';
  if (R.wolf) L.ears = sp.ears === 'fold' ? 'fold' : 'fox'; // a werewolf's ears stand on top of the head, in the hair's colour
  if (race === 'demon' && !sp.noHorns) L.horns = ['ram', 'straight', 'small'].includes(sp.horns) ? sp.horns : true;
  if (race === 'succubus') L.horns = ['straight', 'small'].includes(sp.horns) ? sp.horns : 'ram'; // Albedo's, curling from the temples
  if (bd === 'braided') L.beardRing = METALS_WORN[sp.earring] || BRASS;
  // a dullahan's head off its shoulders (carried, or floating over them): its hair hangs from it, not down the back
  if (R.collar && headOff(sp)) L.loose = true;
  // clothes by armour
  const shirt = sp.shirt ?? 0x7a5a3a, pants = sp.pants ?? 0x4a3a2a, monstrous = !!(R.bones || R.insect || (R.construct && !fem));
  L.shirt = shirt; L.legs = pants;
  const armed = sp.weapon && sp.weapon !== 'none';
  // a woman in plain clothes wears what her people wear (FEM_WEAR): a dress over a linen chemise and hose in her legwear
  // colour; a gown to the floor; a wrap of hide or cloth over the bust and a short skirt, bare-armed and barefoot; a
  // succubus's bustier, short skirt, stockings and long gloves; a naga's top and a cloth round the hips
  const wear = armor === 'cloth' && fem ? femWear(race) : null;
  if (wear === 'revealing') { const st = sp.pants ?? 0x1a1418; L.dress = shirt; L.top = shirt; L.lace = true; L.topBand = [0.3, 0.84]; L.skirtLen = 'mini'; L.stock = { col: st }; L.longGloves = st; L.shoes = shade(st, 0.75); }
  else if (wear === 'wrap') { L.dress = shirt; L.top = shirt; L.strap = true; L.topBand = [0.42, 0.84]; L.skirtLen = 'knee'; L.ragged = true; L.bareLegs = true; L.barefoot = !R.bird; }
  else if (wear === 'top') { L.top = shirt; L.strap = true; L.topBand = [0.4, 0.84]; L.tunic = false; L.hipWrap = sp.pants ?? shade(shirt, 0.8); }
  else if (wear === 'gown' && !armed && !L.kid) { L.dress = shirt; L.long = true; L.shirt = 0xf1ece2; L.legs = sp.pants ?? 0xe8dcc8; }
  else if (wear === 'dress' && !armed && !monstrous && !L.kid) { L.dress = shirt; L.shirt = 0xf1ece2; L.legs = sp.pants ?? 0xe8dcc8; }
  if (armor === 'cloth' && L.kid && fem && !L.dress && wear !== 'none') { L.dress = shirt; L.shirt = 0xf1ece2; }
  if (armor === 'robe' || armor === 'priest') { L.dress = col; L.long = true; L.sleeve = col; L.shirt = col; L.band = sp.trim ?? (armor === 'priest' ? BRASS : (sp.armorCol != null ? tint(col, 0.45) : ar.trim)); L.fem = fem; }
  if (sp.gloves) L.gloves = sp.gloves;
  if (armor === 'leather') { L.vest = col; L.shirt = sp.shirt ?? 0xc8b898; L.sleeve = shade(L.shirt, 0.95); L.legs = sp.pants ?? 0x3a3028; L.boots = LEATHER_D; }
  // hide: a jerkin of hide over a shirt in the wearer's clothes colour, sleeves rolled, trousers in theirs
  if (armor === 'hide') { L.vest = col; L.shirt = sp.shirt ?? col; L.rolled = true; L.legs = sp.pants ?? shade(col, 0.75); L.boots = LEATHER_D; }
  // mail over a padded coat: the coat's sleeves in the wearer's clothes colour
  if (armor === 'chain') { L.mail = true; L.shirt = col; if (sp.shirt != null) { L.sleeve = sp.shirt; L.padded = true; } L.legs = sp.pants ?? 0x4a4a52; L.boots = LEATHER_D; if (sp.cape) L.tabard = sp.cape; }
  if (armor === 'plate' || armor === 'darkplate') { L.mail = true; L.shirt = col; L.legs = col; L.boots = shade(col, 0.8); L.gloves = shade(col, 0.85); }
  if (armor === 'gi') { L.shirt = col; L.legs = sp.pants ?? col; L.belt = 0x1a1a1a; L.shoes = 0x3a2a1e; }
  // silk finery: a gown to the floor over a linen chemise, or a buttoned doublet over a linen shirt; gold at the edges
  if (armor === 'fine') {
    // (a succubus's silk is cut as her own clothes are: FEM_WEAR); a gown of its own colour has sleeves in the wearer's
    // clothes colour, and slippers in her legwear colour show under the hem
    if (fem && !L.kid && femWear(race) === 'revealing') { const st = sp.pants ?? 0x1a1418; L.dress = col !== shirt ? shirt : col; L.top = col; L.topTrim = BRASS; L.lace = true; L.topBand = [0.3, 0.84]; L.skirtLen = 'mini'; L.stock = { col: st }; L.longGloves = st; L.shoes = shade(st, 0.75); L.trim = BRASS; }
    else if (fem && !L.kid) { L.dress = col; L.long = true; L.shirt = col !== shirt ? shirt : 0xf4efe2; L.trim = BRASS; L.legs = 0xe8dcc8; if (sp.pants != null) L.shoes = shade(sp.pants, 0.85); }
    else { L.vest = col; L.shirt = col !== shirt ? shirt : 0xf4efe2; L.sleeve = col; L.legs = sp.pants ?? 0x2a2a2e; L.boots = LEATHER_D; }
    L.band = BRASS;
  }
  // a dress (data/items.js DRESSES): to the knee or the floor over a linen chemise, its bodice, hem trim, girdle and
  // apron its own; mail sleeves under a war dress. (Only a woman can put one on: drawn as a doublet otherwise.)
  if (armor === 'dress') {
    const G = sp.gown || {};
    if (fem && !L.kid) {
      L.dress = col; L.long = !!G.long; L.shirt = G.shirt ?? 0xf4efe2; L.legs = G.legs ?? (G.long ? 0xe8dcc8 : sp.pants ?? 0xe8dcc8);
      if (G.bodice != null) L.bodice = G.bodice;
      if (G.trim != null) L.trim = G.trim;
      if (G.band != null) L.band = G.band;
      if (G.apron != null) L.apron = G.apron;
      if (G.sleeve) { L.sleeve = G.sleeve === true ? col : G.sleeve; L.shirt = L.sleeve; } // a caster's gown: long sleeves of its own colour
      if (G.mail) { L.mail = true; L.sleeve = 0x8a8e94; L.boots = LEATHER_D; }
    } else { L.vest = col; L.shirt = 0xf4efe2; L.sleeve = col; L.legs = sp.pants ?? 0x2a2a2e; L.boots = LEATHER_D; L.band = G.band ?? BRASS; }
  }
  // an apron of a given colour, or leather or linen by trade; gloved hands keep their sleeves down
  if (sp.apron) { L.apron = typeof sp.apron === 'number' ? sp.apron : sp.bulky || armor === 'cloth' && !fem ? LEATHER : 0xf0ece2; L.rolled = !sp.gloves; }
  // the maid's uniform: a black dress, a white apron and a headdress
  if (sp.helm === 'maid') { L.dress = sp.armorCol ?? 0x1a1a22; L.shirt = 0xf4f2ee; L.apron = 0xf4f2ee; L.fem = true; L.long = false; L.sleeve = undefined; L.band = undefined; L.trim = 0xf4f2ee; }
  if (sp.helm === 'helm') L.hat = 'helmet';
  if (SOFT_HATS.includes(sp.helm)) { L.hat = sp.helm; L.hatColor = sp.helmCol ?? 0x6a4a2a; if (sp.plume != null) L.feather = sp.plume; }
  if (R.zombie) L.eye = sp.eyes ?? R.eyes;
  if (sp.scaleUp) scale *= sp.scaleUp; // (an advancement's or awakening's body: data/bodies.js)
  return { L, armor, col, trim: armor === 'darkplate' ? (sp.armorCol != null && sp.armorCol !== 0x24222a ? 0x8a1a1a : ar.trim) : ar.trim, scale };
}

// ------------------------------------------------------------------------------------------ helpers on a model
const each = (g, fn) => g.each(fn);
const carve = (g, test) => { const gone = []; g.each((x, y, z, v) => { if (test(x, y, z, v)) gone.push([x, y, z]); }); for (const q of gone) g.del(...q); };
const outer = (g, x, y, z) => g.get(x + 1, y, z) < 0 || g.get(x - 1, y, z) < 0 || g.get(x, y, z + 1) < 0 || g.get(x, y, z - 1) < 0 || g.get(x, y + 1, z) < 0;
// repaint a part's surface (only voxels that show), keeping skin where it shows
function skinCoat(g, skinCols, fn) { const up = []; g.each((x, y, z, v) => { if (skinCols.has(v)) return; if (outer(g, x, y, z)) up.push([x, y, z, v]); }); for (const [x, y, z, v] of up) { const c = fn(x, y, z, v); if (c != null) g.set(x, y, z, c); } }

// ------------------------------------------------------------------------------------------ armour
function plateArmour(M, r, base, trim, dark) {
  const P = M.parts, skins = new Set([r.skin, r.skin2]);
  const lo = shade(base, 0.72), hi = tint(base, 0.28), mid = shade(base, 0.88);
  // the cuirass: a ridge down the front, lames below the ribs, a gorget at the neck
  skinCoat(P.torso.grid, skins, (x, y, z) => {
    if (y >= r.topRow) return mid;
    if (z > 0 && Math.abs(x) === 0) return hi;
    if (y < r.Wt + 5 && (y - r.Wt) % 2 === 1) return lo;
    if (dark && (y === r.topRow - 1 || Math.abs(x) >= Math.round(r.b.wC))) return trim;
    return z > 1 && H(x, y, z) < 0.1 ? hi : base;
  });
  const tor = P.torso.grid;
  for (let a = 0; a < 20; a++) { const t = a / 20 * TAU, x = Math.round(Math.sin(t) * 3.2), z = Math.round(Math.cos(t) * 2.8); tor.set(x, r.topRow + 1, z, mid); }
  // tassets over the hips, front and sides
  const hips = P.hips.grid;
  for (let y = Math.round(r.Hp - 5); y <= r.Wt - 1; y++) for (let x = -Math.round(r.b.hipW) - 1; x <= Math.round(r.b.hipW) + 1; x++) {
    const zf = r.frontOf(hips, x, y); if (zf == null) continue;
    if (Math.abs(x) <= 1 && y < r.Wt - 2) continue;
    hips.set(x, y, zf + 1, (r.Wt - 1 - y) % 3 === 2 ? lo : base);
  }
  for (const n of ['L', 'R']) {
    const s = n === 'L' ? 1 : -1, ax = s * r.armX;
    // pauldrons: layered lames over the shoulder
    const ua = P['uArm' + n].grid;
    for (let k = 0; k < 3; k++) ua.ell(ax + s * 0.4, r.Sh - 0.4 - k * 1.6, 0, r.b.upR + 2.1 - k * 0.35, 1.3, r.b.upR + 2.0 - k * 0.3, (x, y, z) => (y < r.Sh - 3.6 - k * 1.6 ? -1 : k === 0 ? (dark && H(x, y, z) < 0.5 ? trim : hi) : k === 1 ? base : lo));
    if (dark) for (const dz of [-1.5, 1.5]) ua.line(ax + s * 2, r.Sh + 1, dz, ax + s * 3.5, r.Sh + 4, dz * 1.4, shade(base, 0.6));
    ua.disc(ax, 0, r.b.upR + 0.4, r.E + 1, r.Sh - 4, (x, y, z) => ((y & 3) === 0 ? lo : base));
    // couter, vambrace, gauntlet
    const fa = P['fArm' + n].grid;
    fa.ell(ax, r.E - 0.5, 0.6, r.b.foR + 1.1, 1.4, r.b.foR + 1.1, hi);
    fa.disc(ax, 0, r.b.foR + 0.5, r.Wr + 0.5, r.E - 2, (x, y, z) => (y === Math.round(r.Wr + 0.5) ? lo : base));
    // greaves, knee cop, sabaton
    const sh = P['shin' + n].grid, cx = s * r.b.legX;
    sh.disc(cx, 0, r.b.caR + 0.6, 3, r.K - 1.5, (x, y, z) => (z > 0 && Math.abs(x - cx) === 0 ? hi : (y === 3 ? lo : base)));
    sh.ell(cx, r.K - 0.5, 0.8, r.b.knR + 1.2, 1.6, r.b.knR + 1, hi);
    const th = P['thigh' + n].grid;
    th.disc(cx, 0, r.b.thR + 0.4, r.K + 1, r.Hp - 3, (x, y, z) => ((y & 3) === 1 ? lo : base));
  }
}
function mailCoat(M, r) {
  const P = M.parts, skins = new Set([r.skin, r.skin2]);
  for (const n of ['torso', 'hips']) skinCoat(P[n].grid, skins, (x, y, z, v) => (v === BRASS || v === 0x3a281c ? null : ((x + y + z) & 1 ? STEEL : STEEL_D)));
}
function leatherArmour(M, r, base) {
  const P = M.parts, lo = shade(base, 0.78), hi = tint(base, 0.15);
  for (const n of ['L', 'R']) {
    const s = n === 'L' ? 1 : -1, ax = s * r.armX;
    P['uArm' + n].grid.ell(ax + s * 0.3, r.Sh - 1, 0, r.b.upR + 1.2, 1.6, r.b.upR + 1.1, (x, y, z) => (y < r.Sh - 2.5 ? -1 : H(x, y, z) < 0.2 ? lo : hi));
    P['fArm' + n].grid.disc(ax, 0, r.b.foR + 0.45, r.Wr + 0.5, r.Wr + 5, (x, y) => (y === Math.round(r.Wr + 0.5) || y === Math.round(r.Wr + 5) ? lo : base));
  }
  // a baldric across the chest and a pouch on the belt
  const tor = P.torso.grid;
  tor.paint((x, y, z) => { const k = (y - r.Wt) / (r.topRow - r.Wt), sx = -4 + k * 8; return y >= r.Wt && y <= r.topRow && Math.abs(x - sx) <= 0.8 && (z >= 2 || z <= -2) && outer(tor, x, y, z); }, LEATHER_D);
  const hz = r.frontOf(P.hips.grid, 3, r.Wt - 2);
  if (hz != null) P.hips.grid.box(2, r.Wt - 4, hz + 1, 4, r.Wt - 1, hz + 1, (x, y) => (y === r.Wt - 1 ? lo : base));
}
function hideArmour(M, r, base) {
  const P = M.parts, fur = tint(base, 0.25), furD = shade(base, 0.8);
  P.torso.grid.ell(0, r.topRow, -0.5, r.chestX + 1.6, 2.0, r.b.dC + 2, (x, y, z) => (y < r.topRow - 1.2 ? -1 : H(x, y, z) < 0.45 ? furD : fur));
  carve(P.torso.grid, (x, y, z) => y >= r.topRow - 1 && Math.abs(x) <= 2 && z >= 1 && y <= r.topRow + 2 && (P.torso.grid.get(x, y, z) === fur || P.torso.grid.get(x, y, z) === furD) && Math.hypot(x, z) < 3);
  for (const n of ['L', 'R']) { const s = n === 'L' ? 1 : -1; P['fArm' + n].grid.disc(s * r.armX, 0, r.b.foR + 0.4, r.Wr + 1, r.Wr + 4, (x, y) => ((y & 1) ? 0xc8b890 : 0xa89870)); }
}

// ------------------------------------------------------------------------------------------ heads
// the head above the neck, cleared (a skull, a snout or a helm takes its place)
const clearHead = (M, r) => carve(M.parts.head.grid, (x, y) => y >= r.B);
function skull(M, r, bone, eye) {
  const hd = M.parts.head.grid, { B, W, Z0, FZ } = r, dk = 0x140e0c, bd = shade(bone, 0.82), bl = tint(bone, 0.12), tooth = 0xf6f2e6;
  clearHead(M, r);
  // the cranium, lit from above: paler on the crown, a little shadow toward the jaw
  const cz = (Z0 + FZ) / 2 - 0.5;
  hd.ell(0, B + 8.2, cz, W - 0.3, 5.4, (FZ - Z0) / 2 + 0.6, (x, y) => (y > B + 11 ? bl : y < B + 6 ? bd : bone));
  // hollow temples behind the brow
  for (const s of [1, -1]) for (let y = B + 5; y <= B + 8; y++) for (let z = -1; z <= 2; z++) { const x = sideOf(hd, s, y, z); if (x != null && Math.abs(x) >= W - 1) hd.set(x, y, z, bd); }
  // cheekbones that flare, the upper jaw narrowing to the teeth
  for (const s of [1, -1]) hd.ell(s * (W - 1.2), B + 5.2, FZ - 2.2, 1.4, 1.1, 2, bone);
  hd.box(-(W - 2), B + 3, 0, W - 2, B + 4, FZ - 1, bone);
  // the brow ridge over the sockets
  for (let x = -(W - 1); x <= W - 1; x++) hd.set(x, B + 10, FZ, Math.abs(x) <= 1 ? bone : bl);
  for (const s of [1, -1]) {
    // deep sockets: a dark hollow, and far inside a point of light
    hd.cut(s * 2, B + 7, FZ - 2, s * 4, B + 9, FZ + 1);
    for (let x = 2; x <= 4; x++) for (let y = B + 7; y <= B + 9; y++) hd.set(s * x, y, FZ - 3, dk);
    hd.set(s * 3, B + 8, FZ - 2, glow(eye)); hd.set(s * 3, B + 8, FZ - 3, glow(shade(eye, 0.55)));
  }
  // the nose: an inverted heart cut deep
  for (const [x, y] of [[0, B + 6], [-1, B + 5], [1, B + 5], [0, B + 5]]) { hd.del(x, y, FZ); hd.set(x, y, FZ - 1, dk); }
  // teeth: the upper row in the jaw, the lower in the mandible
  for (let x = -(W - 2); x <= W - 2; x++) { hd.set(x, B + 3, FZ, (x & 1) ? 0x8a847a : tooth); hd.set(x, B + 2, FZ - 1, (x & 1) ? tooth : 0x6a645c); }
  // the mandible: a chin and rami rising to the hinge
  hd.box(-(W - 2), B, -1, W - 2, B + 1, FZ - 1, bd);
  for (const s of [1, -1]) hd.box(s * (W - 2), B, -2, s * (W - 2), B + 4, 0, bd);
}
const sideOf = (g, s, y, z) => { for (let x = 30 * s; x * s >= 0; x -= s) if (g.has(x, y, z)) return x; return null; };
function bones(M, r, bone) {
  // the limbs whittled to bone, a rib cage, a spine and a pelvis
  const P = M.parts, bd = shade(bone, 0.78), knob = tint(bone, 0.1);
  const thin = (g, cx, y0, y1) => { carve(g, () => true); for (let y = Math.round(y0); y <= Math.round(y1); y++) { g.set(cx, y, 0, bone); if ((y & 1) === 0) g.set(cx, y, -1, bd); } };
  for (const n of ['L', 'R']) {
    const s = n === 'L' ? 1 : -1, cx = s * r.b.legX, ax = s * r.armX;
    thin(P['thigh' + n].grid, cx, r.K + 1, r.Hp - 1); P['thigh' + n].grid.ell(cx, r.Hp - 0.5, 0, 1.3, 1.2, 1.3, knob);
    const sh = P['shin' + n].grid; thin(sh, cx, 3, r.K - 1); sh.set(cx + s, r.K - 3, 0, bd); sh.ell(cx, r.K - 0.5, 0.3, 1.4, 1.2, 1.4, knob);
    sh.box(cx - 1, 0, -2, cx + 1, 1, 4, bone); sh.box(cx - 1, 2, -1, cx + 1, 2, 1, bd);
    for (let z = 5; z <= 6; z++) for (const dx of [-1, 1]) sh.set(cx + dx, 0, z, bd);
    thin(P['uArm' + n].grid, ax, r.E + 1, r.Sh - 1); P['uArm' + n].grid.ell(ax, r.Sh - 0.5, 0, 1.4, 1.3, 1.4, knob);
    const fa = P['fArm' + n].grid; carve(fa, () => true);
    for (let y = Math.round(r.Wr + 0.5); y <= r.E - 1; y++) { fa.set(ax, y, -0.5 + 0.5, bone); fa.set(ax, y, 1, bd); }
    fa.ell(ax, r.E - 0.5, 0.3, 1.2, 1.1, 1.2, knob);
    // a bony hand: a palm and four fingers
    fa.box(ax - 1, r.Wr - 1.5, -1, ax + 1, r.Wr - 0.5, 1, bone);
    for (const z of [-1, 0, 1]) fa.box(ax, r.Wr - 4.5, z, ax, r.Wr - 2.5, z, z ? bone : bd);
    fa.set(ax, r.Wr - 1.5, 2, bone); fa.set(ax, r.Wr - 2.5, 2, bd);
  }
  // spine, ribs and sternum on the torso; a pelvis on the hips
  const tor = P.torso.grid; carve(tor, () => true);
  for (let y = r.Wt; y <= r.topRow + 1; y++) tor.set(0, y, -2, (y & 1) ? bone : bd);
  for (let y = r.Wt + 4; y <= r.topRow - 1; y += 2) {
    const k = (y - r.Wt) / (r.topRow - r.Wt), rx = 2.6 + k * 2.2, rz = 2 + k * 0.8;
    for (let a = 0; a < 40; a++) { const t = a / 40 * TAU; if (Math.abs(Math.sin(t)) < 0.18 && Math.cos(t) > 0) continue; tor.set(Math.round(Math.sin(t) * rx), y, Math.round(Math.cos(t) * rz) - 0.5, bone); }
  }
  for (let y = r.Wt + 6; y <= r.topRow - 1; y++) tor.set(0, y, Math.round(2 + 0.6), y === r.topRow - 1 ? bone : bd);
  for (let x = -r.chestX; x <= r.chestX; x++) tor.set(x, r.topRow, x === 0 ? -2 : 0, bone); // collarbones
  const hips = P.hips.grid; carve(hips, () => true);
  hips.ell(0, r.Hp + 1.5, -0.5, r.b.hipW, 1.6, r.b.dW, (x, y, z) => (Math.abs(x) <= 1 && z > 0 ? -1 : bone));
  for (let y = Math.round(r.Hp + 2); y <= r.Wt - 1; y++) hips.set(0, y, -2, bd);
}
function closedHelm(M, r, kind, col, plume, eye) {
  const hd = M.parts.head.grid, { B, W, Z0, FZ, HR } = r;
  clearHead(M, r);
  const hi = tint(col, kind === 'greathelm' ? 0.3 : 0.18), lo = shade(col, 0.7), slit = 0x08080a;
  for (let y = B - 1; y <= B + HR + 1; y++) {
    const top = y - (B + HR - 3), shrink = top > 0 ? top * 0.9 : 0;
    for (let x = -(W + 1); x <= W + 1; x++) for (let z = Z0 - 1; z <= FZ + 1; z++) {
      const ex = Math.abs(x) - (W + 1 - shrink), ez = Math.max(z - (FZ + 1 - shrink * 0.8), (Z0 - 1 + shrink * 0.8) - z);
      if (ex > 0.3 || ez > 0.3) continue;
      if (Math.abs(x) >= W + 1 - shrink - 0.5 && (z <= Z0 - 0.5 + shrink * 0.8 || z >= FZ + 0.5 - shrink * 0.8)) continue;
      let c = z > 1 && Math.abs(x) <= 0 ? hi : (y === B - 1 ? lo : col);
      if (z >= FZ && y >= B + 6 && y <= B + 7 && Math.abs(x) >= 1 && Math.abs(x) <= W - 1) c = slit;
      if (z >= FZ && y >= B + 1 && y <= B + 3 && Math.abs(x) >= 1 && Math.abs(x) <= 3 && ((x + y) & 1)) c = slit;
      if (kind === 'momon' && (y === B - 1 || (z >= FZ && Math.abs(x) === 0 && y > B + 7))) c = 0xc0a040;
      hd.set(x, y, z, c);
    }
  }
  if (eye) for (const s of [1, -1]) { hd.set(s * 3, B + 6, FZ + 1, glow(eye)); hd.set(s * 2, B + 6, FZ + 1, glow(shade(eye, 0.7))); }
  if (kind === 'horned') for (const s of [1, -1]) for (let t = 0; t <= 1; t += 0.04) hd.ell(s * (W + 1 + t * 4), B + HR - 3 + t * 6 + t * t * 3, 0 - t * 3, 1.5 - t * 0.9, 1.5 - t * 0.9, 1.5 - t * 0.9, (t * 10 | 0) & 1 ? 0x2a2228 : 0x3a3038);
  if (kind === 'momon' || plume) {
    const pc = plume || 0x8a1a1a;
    for (let z = Z0 - 1; z <= FZ - 1; z++) { const h = 3 + Math.round(Math.sin((z - Z0) / (FZ - Z0) * Math.PI) * 2); for (let y = 1; y <= h; y++) hd.set(0, B + HR + 1 + y, z, y === h ? tint(pc, 0.15) : pc); }
    for (let k = 0; k < 7; k++) hd.set(0, B + HR + 3 - k, Z0 - 2 - (k > 2 ? 1 : 0), shade(pc, 0.85));
  }
}
function hood(M, r, col, cowl, eye, lights = true) {
  const hd = M.parts.head.grid, { B, W, Z0, FZ, HR, hcz } = r, lo = shade(col, 0.78);
  // hair under a hood stays hidden
  carve(hd, (x, y, z) => y >= B && !r.inSkull(x, y, z));
  const cy = B + HR * 0.55, rx = W + 2.4, ry = HR * 0.62 + 2, rz = (FZ - Z0) / 2 + 2.2, cz = hcz - 0.3;
  for (let x = -Math.ceil(rx) - 1; x <= Math.ceil(rx) + 1; x++) for (let y = B - 2; y <= B + HR + 4; y++) for (let z = Z0 - 5; z <= FZ + 3; z++) {
    const d = (x / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2, din = (x / (rx - 1.3)) ** 2 + ((y - cy) / (ry - 1.3)) ** 2 + ((z - cz) / (rz - 1.3)) ** 2;
    if (d > 1 || din < 1) continue;
    if (z > FZ - 2 && Math.abs(x) <= W - 1 && y <= B + HR - 1 && y >= B - 1) continue; // the opening
    hd.set(x, y, z, Math.cos(Math.atan2(x, z - cz) * 6) < -0.5 ? lo : noise(col, x, y, z, 0.12));
  }
  for (let k = 0; k < 5; k++) hd.set(0, B + HR + 2 - k, Math.round(cz - rz - 0.5 - k * 0.5), col); // the point behind
  if (cowl) {
    // the face lost in shadow, and (unless the look says the face is simply not seen) two lights where the eyes are
    for (let x = -(W - 1); x <= W - 1; x++) for (let y = B; y <= B + HR - 2; y++) if (r.inSkull(x, y, FZ)) { hd.set(x, y, FZ, 0x0a0808); hd.del(x, y, FZ + 1); }
    if (lights) for (const s of [1, -1]) hd.set(s * 3, B + 6, FZ, glow(eye || 0xff5a3a));
  }
  // the hood's cowl lies on the shoulders
  const tor = M.parts.torso.grid;
  tor.ell(0, r.topRow + 0.5, -0.5, r.chestX + 1.2, 1.6, r.b.dC + 1.8, (x, y, z) => (y < r.topRow - 0.6 ? -1 : (Math.hypot(x, z - 1) < 3.2 && z > 0 ? -1 : noise(col, x, y, z, 0.15))));
}
function crown(M, r) {
  const hd = M.parts.head.grid, { B, HR, hcz } = r, y0 = B + HR;
  for (let a = 0; a < 44; a++) { const t = a / 44 * TAU, x = Math.round(Math.sin(t) * 6.2), z = Math.round(hcz + Math.cos(t) * 6); hd.set(x, y0, z, 0xd4a82a); hd.set(x, y0 + 1, z, 0xe8c040); if (a % 6 === 0) { hd.set(x, y0 + 2, z, 0xf0d060); hd.set(x, y0 + 3, z, a % 12 ? glow(0xff3a4a) : 0xf0d060); } }
}
function maidCap(M, r) {
  const hd = M.parts.head.grid, { B, HR, hcz, W } = r, y0 = B + HR;
  for (let x = -W - 1; x <= W + 1; x++) for (let k = 0; k <= 2; k++) { const z = Math.round(hcz + 2.5 - Math.abs(x) * 0.25) + (k === 2 ? -1 : 0); hd.set(x, y0 + k, z, k === 1 && (x & 1) ? 0xe8e4dc : 0xfbfaf6); }
  for (let x = -W; x <= W; x += 2) hd.set(x, y0 + 3, Math.round(hcz + 2), 0xfbfaf6);
}
function mask(M, r) {
  // the Mask of Envy: a pale oval with a scowling, crying face over the skull
  const hd = M.parts.head.grid, { B, W, FZ, HR } = r, m = 0xe8dcc8, mD = 0xd2c4ae, d = 0x2a0a0a, red = 0xa02020;
  const cy = B + 1 + (HR - 4) / 2, ry = (HR - 4) / 2 + 0.6, rx = W - 0.4;
  for (let x = -(W - 1); x <= W - 1; x++) for (let y = B + 1; y <= B + HR - 3; y++) {
    if ((x / rx) ** 2 + ((y - cy) / ry) ** 2 > 1) continue;
    hd.set(x, y, FZ + 1, (x / rx) ** 2 + ((y - cy) / ry) ** 2 > 0.7 ? mD : m);
  }
  for (const s of [1, -1]) {
    hd.box(s * 2, B + 7, FZ + 1, s * 3, B + 7, FZ + 1, d); hd.set(s * 3, B + 8, FZ + 1, glow(0xff4030)); hd.set(s * 2, B + 8, FZ + 1, d);
    hd.set(s * 1, B + 9, FZ + 2, d); hd.set(s * 2, B + 9, FZ + 2, d); hd.set(s * 3, B + 10, FZ + 2, d); hd.set(s * 4, B + 10, FZ + 2, d); // brows knitted down to the middle
    hd.box(s * 2, B + 3, FZ + 1, s * 2, B + 6, FZ + 1, red); hd.set(s * 3, B + 4, FZ + 1, red); // the tear tracks
  }
  hd.box(-1, B + 3, FZ + 1, 1, B + 3, FZ + 1, d); hd.set(-2, B + 2, FZ + 1, d); hd.set(2, B + 2, FZ + 1, d); // a frown
}
// A mask worn over the face with whatever is on the head: 'plain', a white half-mask over the eyes (Jaldabaoth's maids
// in the royal capital); 'evileye', a pale full mask with red-rimmed eyeholes and a crack (Evileye of Blue Rose). The
// books give both of them masks; how they look is this game's.
function faceMask(M, r, kind) {
  const hd = M.parts.head.grid, { B, W, FZ } = r;
  if (kind === 'evileye') {
    const m = 0xe4e0d8, mD = 0xb8b2a6, red = 0x9a1a22, d = 0x0c0a0e, cy = B + 6, ry = 5.4, rx = W - 0.3;
    for (let x = -W; x <= W; x++) for (let y = B + 1; y <= B + 11; y++) { const q = (x / rx) ** 2 + ((y - cy) / ry) ** 2; if (q <= 1) hd.set(x, y, FZ + 1, q > 0.7 ? mD : m); }
    for (const s of [1, -1]) { hd.box(s * 2, B + 6, FZ + 1, s * 3, B + 7, FZ + 1, d); hd.set(s * 1, B + 7, FZ + 1, red); hd.set(s * 4, B + 6, FZ + 1, red); hd.set(s * 2, B + 5, FZ + 1, red); hd.set(s * 3, B + 8, FZ + 1, red); }
    for (const [x, y] of [[1, B + 10], [2, B + 9], [2, B + 8], [3, B + 4]]) hd.set(x, y, FZ + 1, mD); // a crack from the brow
    hd.box(-1, B + 3, FZ + 1, 1, B + 3, FZ + 1, mD);
    return;
  }
  const m = 0xf0ece4, mD = 0xc8c0b0, d = 0x101014;
  for (let x = -(W - 1); x <= W - 1; x++) for (let y = B + 6; y <= B + 9; y++) hd.set(x, y, FZ + 1, Math.abs(x) >= W - 1 || y === B + 6 ? mD : m);
  for (const s of [1, -1]) { hd.set(s * 2, B + 7, FZ + 1, d); hd.set(s * 3, B + 7, FZ + 1, d); }
}
function reptileHead(M, r, skin, eye = 0xe8c020, crest) {
  const hd = M.parts.head.grid, { B, W, Z0, FZ } = r, sk2 = shade(skin, 0.78), belly = tint(skin, 0.35);
  clearHead(M, r);
  for (let y = r.topRow; y <= B + 3; y++) hd.disc(0, -0.5, 2.8, y, y, (x, Y, z) => (z > 1 ? belly : (x + Y + z) % 3 === 0 ? sk2 : skin)); // the neck, up from the shoulders
  hd.ell(0, B + 6, -0.5, W - 1, 4.8, (FZ - Z0) / 2, (x, y, z) => ((x + y + z) % 3 === 0 ? sk2 : skin));
  for (let z = 2; z <= FZ + 7; z++) { const t = (z - 2) / (FZ + 5), w = Math.max(1.5, 4.2 - t * 2.4), y0 = B + 2, y1 = B + 7 - t * 2.4; for (let x = -Math.ceil(w); x <= Math.ceil(w); x++) for (let y = y0; y <= y1; y++) if (Math.abs(x) <= w) hd.set(x, y, z, y <= y0 + 1 ? belly : ((x + z) % 3 === 0 ? sk2 : skin)); }
  for (let z = 4; z <= FZ + 6; z++) hd.set(0, B + 3, z, 0x3a1a1a), hd.set(Math.round(Math.max(1.5, 4.2 - (z - 2) / (FZ + 5) * 2.4)), B + 3, z, 0x3a1a1a), hd.set(-Math.round(Math.max(1.5, 4.2 - (z - 2) / (FZ + 5) * 2.4)), B + 3, z, 0x3a1a1a); // the mouth line
  for (const s of [1, -1]) { hd.set(s * (W - 1), B + 7, 2, eye); hd.set(s * (W - 1), B + 7, 3, eye); hd.set(s * (W - 1), B + 8, 2, 0x1a1a10); hd.set(s * 1, B + 5, FZ + 7, 0x1a1a10); }
  // the crest: a low ridge (the usual), a frill fanned out behind the jaw, a row of tall spines, or none
  if (crest === 'frill') for (const s of [1, -1]) for (let k = 0; k <= 8; k++) { const a = -0.4 + k * 0.2; hd.line(s * (W - 2), B + 5, -2, s * (W + 3 + Math.cos(a) * 1.5), B + 5 + Math.sin(a) * 6, -4 - Math.cos(a) * 2, k & 1 ? 0xc84a2a : tint(skin, 0.2), 0.5); }
  else if (crest === 'spines') for (let k = 0; k < 6; k++) { const z = 1 - k * 1.5, y0 = B + 11 - Math.floor(k * 0.5), h = 4 - Math.abs(k - 2) * 0.7; hd.line(0, y0, z, 0, y0 + h, z - 1, k & 1 ? sk2 : 0xe8dcc0, 0.5); }
  else if (crest !== 'none') for (let k = 0; k < 7; k++) { hd.set(0, B + 11 - Math.floor(k * 0.4), 1 - k * 1.2, sk2); hd.set(0, B + 12 - Math.floor(k * 0.5), 1 - k * 1.2, k & 1 ? 0xc84a2a : sk2); }
}
function insectHead(M, r, skin, eye, ant) {
  const hd = M.parts.head.grid, { B, W, Z0, FZ } = r, hi = tint(skin, 0.25), lo = shade(skin, 0.7);
  clearHead(M, r);
  hd.ell(0, B + 6.5, 0, W - 0.5, 5.6, (FZ - Z0) / 2 + 0.5, (x, y, z) => (y > B + 9 ? hi : skin));
  for (const s of [1, -1]) { hd.ell(s * (W - 1.5), B + 7.5, FZ - 2, 2.2, 2.6, 2.2, (x, y, z) => ((x + y + z) & 1 ? glow(eye) : glow(shade(eye, 0.75)))); hd.line(s * 2, B + 2, FZ, s * 1, B, FZ + 4, lo, 0.6); hd.set(s * 1, B - 1, FZ + 5, 0xe8e0c8);
    // the feelers: long (the usual), short stubs, feathered like a moth's, or none
    if (ant === 'short') hd.line(s * 2, B + 11, 1, s * 3, B + 13, -1, lo, 0.4);
    else if (ant === 'plumed') { hd.line(s * 2, B + 11, 1, s * 6, B + 18, -3, lo, 0.4); for (let k = 1; k <= 6; k++) { const x = s * (2 + k * 0.66), y = B + 11 + k * 1.17, z = 1 - k * 0.66; hd.line(x, y, z, x + s * 1.5, y - 1, z + 0.5, hi, 0.3); hd.line(x, y, z, x - s * 0.5, y + 1, z - 1.5, hi, 0.3); } }
    else if (ant !== 'none') hd.line(s * 2, B + 11, 1, s * 5, B + 17, -4, lo, 0.4);
  }
}
// a brain eater's head: a soft swollen dome swept back over the neck, small pale eyes, and a beard of four
// feelers that hang from where a mouth should be to the middle of the chest
function tentacleHead(M, r, skin, eye, feelers) {
  const hd = M.parts.head.grid, { B, W, Z0, FZ } = r, lo = shade(skin, 0.8), hi = tint(skin, 0.18), vein = shade(skin, 0.66);
  clearHead(M, r);
  hd.ell(0, B + 8, -1.5, W + 0.5, 7.2, (FZ - Z0) / 2 + 2.5, (x, y, z) => (H(x, y, z) < 0.07 ? vein : y > B + 12 ? hi : skin));
  hd.ell(0, B + 4, FZ - 3, W - 1.5, 3.4, 2.6, lo);
  // the eyes sit on the front of the dome, wherever its surface is
  const front = (x, y) => { for (let z = FZ + 8; z > Z0; z--) if (hd.has(x, y, z)) return z; return FZ; };
  for (const s of [1, -1]) { hd.set(s * 2, B + 7, front(s * 2, B + 7), glow(eye)); hd.set(s * 3, B + 7, front(s * 3, B + 7), glow(eye)); hd.set(s * 2, B + 8, front(s * 2, B + 8), lo); }
  const F = feelers === 'six' ? [[-4, 13, -1], [-2, 16, 0.4], [-0.5, 19, 0.9], [0.5, 18, -0.9], [2, 15, -0.4], [4, 12, 1]] : feelers === 'short' ? [[-3, 7, -1], [-1, 9, 0.6], [1, 8, -0.6], [3, 7, 1]] : [[-3, 15, -1], [-1, 18, 0.6], [1, 17, -0.6], [3, 14, 1]];
  for (const [x, len, sw] of F) {
    for (let i = 0; i <= len; i++) { const k = i / len, y = B + 3 - i, z = FZ - 1 + Math.sin(k * 2.4) * 2.2, xx = x + Math.sin(k * 5 + sw) * 1.1; hd.ell(xx, y, z, 1.1 - k * 0.5, 0.6, 1.1 - k * 0.5, (a, b, c) => ((a + b + c) % 3 === 0 ? lo : skin)); }
  }
}
// A face as people.js paints it (not a skull, a snout, chitin, a mask of metal or no face at all) can carry marks:
// war paint under the eyes and down the chin, a scar through an eye or across a cheek, and earrings below the ears.
export const plainFace = (race, R) => !(race === 'skeleton' || race === 'lizardman' || R.insect || R.construct || R.blank || R.tentacles || R.ownHead || R.bull);
// races drawn on the child's frame, whose height is their own
export const smallFolk = (race) => race === 'goblin';
const CLOSED_HELMS = ['greathelm', 'horned', 'momon'];
// a dullahan's head is carried under the arm or floats over the collar unless a closed helm holds it on
export const headOff = (sp) => (sp.head === 'arm' || sp.head === 'float') && !CLOSED_HELMS.includes(sp.helm);
export const PAINTS = [0x9a2a1a, 0xe8e4dc, 0x2a4a8a, 0x1a1a1a, 0xc8a24a];
export const METALS_WORN = { gold: 0xd4a82a, silver: 0xc8ccd4 };
function faceMarks(M, r, sp) {
  const hd = M.parts.head.grid, { B, FZ, W } = r, put = (x, row, c) => { if (hd.has(x, B + row, FZ)) hd.set(x, B + row, FZ, c); };
  if (sp.paint != null) {
    for (const s of [1, -1]) for (const x of [2, 3, 4, 5]) { put(s * x, 4, sp.paint); if (x >= 3) put(s * x, 3, sp.paint); }
    put(0, 0, sp.paint); put(0, 1, sp.paint);
  }
  const scar = mix(r.skin, 0xe4a8a0, 0.5), seam = mix(r.skin, 0x8a4a40, 0.35);
  if (sp.scar === 'eye') for (let row = 3; row <= 10; row++) put(-3, row, row === 6 || row === 7 ? seam : scar);
  if (sp.scar === 'cheek') for (const [x, row] of [[2, 1], [3, 2], [4, 3], [5, 4], [5, 5]]) put(x, row, scar);
  if (sp.earring && METALS_WORN[sp.earring]) for (const s of [1, -1]) { const c = METALS_WORN[sp.earring]; hd.set(s * (W + 1), B + 4, 0, c); hd.set(s * (W + 1), B + 3, 0, shade(c, 0.8)); }
  // a weathered face's lines: creases at the outer corners of the eyes, one across the brow and one down each side of
  // the mouth, painted only on bare skin (never over hair, a beard or the eyes)
  if (sp.lines) {
    const crease = shade(r.skin, 0.74), bare = (x, row) => { const c = hd.get(x, B + row, FZ); return c === r.skin || c === r.skin2; };
    const line = (x, row) => { if (bare(x, row)) hd.set(x, B + row, FZ, crease); };
    for (const s of [1, -1]) { line(s * 5, 7); line(s * 5, 5); line(s * 2, 3); line(s * 2, 2); }
    for (let x = -2; x <= 2; x++) line(x, 11);
  }
}
// round spectacles, rimmed
function spectacles(M, r, col) {
  const hd = M.parts.head.grid, { B, FZ } = r;
  for (const s of [1, -1]) { for (let a = 0; a < 16; a++) { const t = a / 16 * TAU; hd.set(Math.round(s * 2.5 + Math.cos(t) * 1.6), Math.round(B + 6.5 + Math.sin(t) * 1.6), FZ + 1, col); } }
  hd.set(0, B + 7, FZ + 1, col);
}
// a goblin's ears: long and pointed out to the sides, one torn short with a notch bitten out, or drooping
function goblinEars(M, r, skin, kind) {
  const hd = M.parts.head.grid, lo = shade(skin, 0.85);
  for (const s of [1, -1]) {
    if (kind === 'low') { hd.line(s * (r.W + 1), r.B + 6, 0, s * (r.W + 7), r.B + 3, -1, skin, 0.9); hd.line(s * (r.W + 6), r.B + 3, -1, s * (r.W + 8), r.B + 1, -1, lo, 0.5); }
    else if (kind === 'torn' && s < 0) { hd.line(s * (r.W + 1), r.B + 5, 0, s * (r.W + 4), r.B + 6, -1, skin, 0.9); hd.set(s * (r.W + 5), r.B + 6, -1, lo); hd.del(s * (r.W + 3), r.B + 7, -1); hd.set(s * (r.W + 4), r.B + 5, -1, 0x7a2a1a); }
    else { hd.line(s * (r.W + 1), r.B + 5, 0, s * (r.W + 7), r.B + 7, -2, skin, 0.9); hd.line(s * (r.W + 6), r.B + 7, -2, s * (r.W + 9), r.B + 8, -3, lo, 0.5); }
    hd.set(s * (r.W + 2), r.B + 5, 1, shade(skin, 0.7));
  }
}
// tusks from the lower jaw: short, long (up past the lip to the cheek, curving out), or one broken off
function tusks(M, r, kind) {
  const hd = M.parts.head.grid;
  for (const s of [1, -1]) {
    const n = kind === 'long' ? 6 : kind === 'broken' && s < 0 ? 1 : 3;
    for (let k = 0; k < n; k++) hd.set(s * (3 + (kind === 'long' && k >= 3 ? 1 : 0)), r.B + 1 + k, r.FZ + 1 + (kind === 'long' && k >= 4 ? 1 : 0), k >= n - 1 ? 0xe0d8c0 : 0xf0e8d0);
    if (kind === 'broken' && s < 0) hd.set(s * 3, r.B + 2, r.FZ + 1, 0xa89a80);
  }
}
function fangs(M, r, long) { const hd = M.parts.head.grid; for (const x of [-1, 1]) { hd.set(x, r.B + 1, r.FZ, 0xffffff); if (long) { hd.set(x, r.B, r.FZ, 0xffffff); hd.set(x, r.B + 1, r.FZ + 1, 0xf4f0f0); } } }
// a doppelganger's own face: three holes, or (this game's choice) smooth and featureless, a shape not yet taken
// (with hair kept, only the skull is the face's: the locks outside it stay, and so does hair painted on the crown)
const hairOf = (r) => new Set([r.hairC, r.hairD, tint(r.hairC, 0.22), shade(r.hairC, 0.62)]);
function blankFace(M, r, skin, smooth, hair) {
  const hd = M.parts.head.grid, { B, FZ, W } = r, H0 = hair ? hairOf(r) : null;
  carve(hd, (x, y, z, v) => y >= r.B && !r.inSkull(x, y, z) && !(H0 && H0.has(v)));
  hd.paint((x, y, z, v) => y >= B && z === FZ && !(H0 && H0.has(v)), skin);
  if (smooth) { hd.paint((x, y, z) => y >= B + 3 && y <= B + 9 && z === FZ && Math.abs(x) <= 3, tint(skin, 0.12)); return; }
  for (const s of [1, -1]) hd.box(s * 2, B + 6, FZ, s * 3, B + 7, FZ, 0x080808);
  hd.box(-1, B + 2, FZ, 1, B + 2, FZ, 0x080808);
  void W;
}
function constructFace(M, r, skin, eye, hair, fem) {
  const hd = M.parts.head.grid, { B, FZ, W, HR } = r, lo = shade(skin, 0.7), H0 = hair ? hairOf(r) : null;
  if (hair) carve(hd, (x, y, z, v) => y >= r.B && !r.inSkull(x, y, z) && !H0.has(v)); // the nose and ears go; the hair stays
  else carve(hd, (x, y, z) => y >= r.B && !r.inSkull(x, y, z));
  hd.paint((x, y, z, v) => y >= B && !(H0 && H0.has(v)), (x, y, z) => (y === B + 4 || (z === FZ && y === B + HR - 3) ? lo : skin));
  for (let x = -(W - 1); x <= W - 1; x++) if (!H0 || !H0.has(hd.get(x, B + 6, FZ))) hd.set(x, B + 6, FZ, Math.abs(x) >= 2 && Math.abs(x) <= 3 ? glow(eye) : 0x202428);
  if (fem) {
    // a woman's (this game's own): lashes etched over the lenses and a smaller mouth-grille, tinted like a doll's lips
    for (const s of [1, -1]) { hd.set(s * 3, B + 7, FZ, 0x1a1c20); hd.set(s * 4, B + 7, FZ, 0x1a1c20); }
    hd.box(-1, B + 1, FZ, 1, B + 1, FZ, mix(skin, 0xc9506c, 0.45));
  } else hd.box(-2, B + 1, FZ, 2, B + 2, FZ, 0x2a2e34);
}
function seams(M, r, col) { for (const n of ['uArmL', 'uArmR', 'fArmL', 'fArmR', 'thighL', 'thighR', 'shinL', 'shinR']) M.parts[n].grid.paint((x, y) => y % 5 === 0, col); void r; }
function scales(M, r, skin) { const s2 = shade(skin, 0.82); for (const n in M.parts) if (n !== 'head') M.parts[n].grid.paint((x, y, z, v) => v === r.skin || v === r.skin2, (x, y, z) => ((x + y * 2 + z) % 3 === 0 ? s2 : skin)); }
function zombieRot(M, r) {
  const P = M.parts, rot = 0x5a6a48;
  for (const n of ['torso', 'hips', 'uArmL', 'uArmR']) { const g = P[n].grid; const out = []; g.each((x, y, z, v) => { if (v !== r.skin && v !== r.skin2 && outer(g, x, y, z) && H(x, y, z) < 0.08) out.push([x, y, z]); }); for (const q of out) g.set(...q, H(q[0], q[2], q[1]) < 0.5 ? r.skin : rot); }
  P.head.grid.box(-1, r.B + 2, r.FZ, 1, r.B + 2, r.FZ, 0x2a1a1a);
}
// ------------------------------------------------------------------ the races added later
// a werewolf's brush: thick in the middle, hanging down and back from the hips, pale at the tip
function furTail(M, r, col) {
  const zb = (r.backOf(M.parts.hips.grid, 0, r.Wt - 3) ?? -3) - 0.5, t = M.part('tail', 'hips', [0, r.Wt - 3, zb]), lo = shade(col, 0.82), tip = tint(col, 0.55);
  for (let i = 0; i <= 18; i++) {
    const k = i / 18, y = r.Wt - 3 - k * 13, z = zb - 1.5 - Math.sin(k * 2.2) * 3.5, rr = 1.1 + Math.sin(k * Math.PI) * 2.1;
    t.ell(Math.sin(k * 2.5) * 0.8, y, z, rr, rr * 0.9, rr, (x, yy, zz) => (k > 0.8 ? tip : (x + yy + zz) % 3 === 0 ? lo : noise(col, x, yy, zz, 0.2)));
  }
}
// a cow's tail: a thin rope to the back of the knee and a dark tuft
function cowTail(M, r, skin) {
  const zb = (r.backOf(M.parts.hips.grid, 0, r.Wt - 3) ?? -3) - 0.5, t = M.part('tail', 'hips', [0, r.Wt - 3, zb]), tuft = shade(skin, 0.4);
  for (let i = 0; i <= 20; i++) { const k = i / 20; t.ell(Math.sin(k * 3) * 1.2, r.Wt - 3 - k * 16, zb - 1 - Math.sin(k * 1.6) * 3, 0.7, 0.7, 0.7, skin); }
  t.ell(Math.sin(3) * 1.2, r.Wt - 21, zb - 1 - Math.sin(1.6) * 3, 1.5, 2.6, 1.5, (x, y, z) => noise(tuft, x, y, z, 0.3));
}
// a dragonoid's few scales: at the cheekbones and down the side of the face, at the sides of the neck and on the backs of the hands
function dragonScales(M, r, col) {
  const hd = M.parts.head.grid, { B, W, FZ } = r, lo = shade(col, 0.7), sc = (x, y, z) => ((x + y + z) & 1 ? col : lo);
  for (const s of [1, -1]) {
    for (const [x, row] of [[4, 4], [5, 4], [5, 5], [4, 3], [5, 3], [3, 4]]) if (hd.has(s * x, B + row, FZ)) hd.set(s * x, B + row, FZ, sc(x, row, 0));
    for (let y = B + 1; y <= B + 6; y++) for (let z = -1; z <= 3; z++) if (hd.has(s * W, y, z) && (y + z) % 2 === 0) hd.set(s * W, y, z, sc(W, y, z));
  }
  hd.each((x, y, z, v) => { if (y < B && (v === r.skin || v === r.skin2) && (x + y) % 2 === 0) hd.set(x, y, z, sc(x, y, z)); });
  for (const n of ['fArmL', 'fArmR']) { const g = M.parts[n].grid; g.each((x, y, z, v) => { if (y < r.Wr && (v === r.skin || v === r.skin2) && (x + y + z) % 3 === 0) g.set(x, y, z, sc(x, y, z)); }); }
}
// a slime's body: gel with a shine on it and bubbles in it, dripping from the fingers and the chin
function slimeGel(M, r, skin) {
  const gloss = tint(skin, 0.5), deep = shade(skin, 0.72);
  for (const n in M.parts) { const g = M.parts[n].grid; g.each((x, y, z, v) => { if (v !== r.skin && v !== r.skin2) return; const h = H(x * 3 + 1, y, z * 5); if (h < 0.08) g.set(x, y, z, gloss); else if (h < 0.12) g.set(x, y, z, deep); }); }
  for (const n of ['fArmL', 'fArmR']) {
    const g = M.parts[n].grid, ax = (n === 'fArmL' ? 1 : -1) * r.armX; let low = 99;
    g.each((x, y) => { if (y < low && Math.abs(x - ax) <= 1) low = y; });
    for (const [dx, dz, len] of [[0, 0, 3], [1, 1, 2], [-1, -1, 1]]) for (let k = 1; k <= len; k++) g.set(ax + dx, low - k, dz, k === len ? gloss : skin);
  }
  const hd = M.parts.head.grid; for (let k = 1; k <= 2; k++) hd.set(1, r.B - k, r.FZ - 1, skin);
}
// a dullahan's high collar, holding the head on, with a brooch at the throat and the seam showing just above it
function dullahanCollar(M, r, col) {
  const hd = M.parts.head.grid, rows = new Set(); let nw = 0;
  // the neck's rows and width (not hair or a beard hanging below the head)
  hd.each((x, y, z) => { if (y < r.B && Math.abs(x) <= 3 && z >= -3 && z <= 0) { rows.add(y); nw = Math.max(nw, Math.abs(x)); } });
  const ys = [...rows].sort((a, b) => a - b), seam = mix(r.skin, 0x7a1a1a, 0.55), w = nw + 1;
  ys.forEach((y, i) => {
    if (i === ys.length - 1 && ys.length > 1) { hd.each((x, yy, z, v) => { if (yy === y && (v === r.skin || v === r.skin2)) hd.set(x, yy, z, seam); }); return; }
    for (let x = -w; x <= w; x++) for (let z = -w; z <= w + 1; z++) if (Math.abs(x) === w || z === -w || z === w + 1) hd.set(x, y, z, i === 0 ? shade(col, 0.8) : col);
  });
  hd.set(0, ys[0], w + 2, 0xd8b048);
  return w;
}
// A dullahan's head taken off: the neck and its collar stay on the shoulders (a part of their own) and the head is moved,
// after meshing (reseatHead), to float a hand's breadth over the collar or to be carried in the left hand at the hip.
function detachHead(M, r, mode, w) {
  const hd = M.parts.head.grid, neck = M.part('neck', 'torso', [...M.parts.head.pivot]), stay = [];
  hd.each((x, y, z, v) => { if (y < r.B && Math.abs(x) <= w && z >= -w && z <= w + 2) stay.push([x, y, z, v]); });
  for (const [x, y, z, v] of stay) { hd.del(x, y, z); neck.set(x, y, z, v); }
  // floating: a pale light rises from the cut to where the head should sit
  if (mode === 'float') for (let y = r.B; y <= r.B + 3; y++) for (const [x, z] of [[0, 0], [1, -1], [-1, -1], [0, -2]]) if (H(x, y, z) < 0.75 - (y - r.B) * 0.15) neck.set(x, y, z, glow(0x9ad0f0));
}
function reseatHead(out, r, mode, HR) {
  const P = out.pivots, old = P.head[0];
  // float: 5 rows up; carried: in front of the left hip, its middle at the height of the hand, the forearm bent under it
  // (models.js bends it while the arm is free); it rides on the upper arm, so it swings as she walks
  const at = mode === 'float' ? [old[0], old[1] + 5, old[2] + 0.5] : [r.armX - 0.5, r.Wr - 1 - HR * 0.58, 7.2];
  const d = [at[0] - old[0], at[1] - old[1], at[2] - old[2]];
  const shift = (n) => { const p = P[n][0]; P[n] = [[p[0] + d[0], p[1] + d[1], p[2] + d[2]], P[n][1], P[n][2]]; for (const k of Object.keys(P)) if (P[k][1] === n) shift(k); };
  shift('head');
  if (mode === 'arm') { P.head = [P.head[0], 'uArmL', P.head[2]]; out.r.top = (r.B + 1) * S; out.cradle = true; }
  else out.r.top += 5 * S;
}
// an ogre's heavy brow
function ogreBrow(M, r, skin) { const hd = M.parts.head.grid; for (let x = -4; x <= 4; x++) if (x !== 0) hd.set(x, r.B + 8, r.FZ + 1, shade(skin, 0.85)); hd.set(0, r.B + 7, r.FZ + 1, shade(skin, 0.9)); }
// a minotaur's head: a bull's skull and muzzle, ears out to the sides, horns that sweep out and up, a forelock between them
function bullHead(M, r, skin, eye, horn, ring, fem) {
  const hd = M.parts.head.grid, { B, W, Z0, FZ } = r, lo = shade(skin, 0.8), muz = mix(skin, 0x9a8a80, 0.45), hornD = shade(horn, 0.55), lock = shade(skin, 0.6);
  clearHead(M, r);
  // a thick neck out of the shoulders, then the skull, then a long muzzle
  hd.ell(0, B - 1, -1, W - 1.5, 3, W - 2, (x, y, z) => noise(skin, x, y, z, 0.2));
  hd.ell(0, B + 8, -1, W + 0.8, 6.4, (FZ - Z0) / 2 + 1.2, (x, y, z) => noise(skin, x, y, z, 0.2));
  for (let z = FZ - 3; z <= FZ + 6; z++) { const t = (z - FZ + 3) / 9, hw = 4.6 - t * 0.9, top = B + 8 - t * 3; for (let x = -Math.ceil(hw); x <= Math.ceil(hw); x++) for (let y = B - 1; y <= top; y++) if (Math.abs(x) <= hw) hd.set(x, y, z, z >= FZ + 3 ? muz : (x + y + z) % 4 === 0 ? lo : skin); }
  for (const s of [1, -1]) {
    hd.box(s * 2, B + 1, FZ + 7, s * 3, B + 2, FZ + 7, 0x1a1210);                                                         // nostrils
    hd.box(s * (W + 1), B + 7, FZ - 3, s * (W + 1), B + 8, FZ - 2, 0x1a1210); hd.set(s * (W + 1), B + 8, FZ - 2, glow(eye)); hd.set(s * (W + 1), B + 7, FZ - 3, 0xf0ece0);
    hd.line(s * W, B + 10, -1, s * (W + 5), B + 9, -2, skin, 0.8); hd.line(s * (W + 1), B + 9, -1, s * (W + 5), B + 8, -2, lo, 0.6);    // ears
    // (a cow's horns, a woman's: shorter and finer than a bull's, and lashes over the eye; this game's own)
    const hk = fem ? 0.72 : 1, hr = fem ? 1.7 : 2.1;
    for (let t = 0; t <= 1; t += 0.03) hd.ell(s * (W - 1 + t * 9 * hk), B + 13 + t * t * 8 * hk, 0.5 + t * 3 * hk, hr - t * 1.3, hr - t * 1.3, hr - t * 1.3, t > 0.78 ? hornD : horn);
    if (fem) { hd.set(s * (W + 1), B + 9, FZ - 2, 0x1a1210); hd.set(s * (W + 1), B + 9, FZ - 1, 0x1a1210); }
  }
  hd.ell(0, B + 14, 1, 2.6, 1.6, 1.8, (x, y, z) => noise(lock, x, y, z, 0.3));
  // a ring through the nose
  if (ring) for (let a = 0; a < 20; a++) { const t = a / 20 * TAU, y = B + 0.4 + Math.cos(t) * 1.8, x = Math.sin(t) * 1.8; if (y < B + 1.5) hd.set(Math.round(x), Math.round(y), FZ + 8, a & 1 ? ring : shade(ring, 0.8)); }
}
// A dog's head on a person's body (Pestonya, the Tomb's head maid: the story gives her a dog's head; how it looks
// here is this game's own drawing): a rounded skull, a muzzle paler at the end with a black nose, ears that hang
// down at the sides, dark eyes with a glint.
function dogHead(M, r, fur, eye) {
  const hd = M.parts.head.grid, { B, W, Z0, FZ } = r, lo = shade(fur, 0.78), muz = mix(fur, 0xf4ece0, 0.55), cz = (Z0 + FZ) / 2 - 0.5;
  clearHead(M, r);
  hd.ell(0, B, cz, W - 1.6, 2.6, W - 2, (x, y, z) => noise(fur, x, y, z, 0.2));                                          // the neck
  hd.ell(0, B + 7.4, cz, W + 0.2, 5.6, (FZ - Z0) / 2 + 0.4, (x, y, z) => noise(y > B + 10 ? tint(fur, 0.06) : fur, x, y, z, 0.18));
  for (let z = FZ - 2; z <= FZ + 5; z++) {                                                                                 // the muzzle
    const t = (z - FZ + 2) / 7, hw = 3.2 - t * 1.1, top = B + 6.2 - t * 1.4;
    for (let x = -Math.ceil(hw); x <= Math.ceil(hw); x++) for (let y = B + 1; y <= top; y++) if (Math.abs(x) <= hw) hd.set(x, y, z, z >= FZ + 1 ? muz : fur);
  }
  hd.box(-1, B + 4, FZ + 5, 1, B + 5, FZ + 6, 0x141012); hd.set(0, B + 5, FZ + 6, 0x3a3236);                                 // the nose
  hd.box(-2, B + 1, FZ + 3, 2, B + 1, FZ + 4, shade(muz, 0.7));                                                            // the line of the mouth
  for (const s of [1, -1]) {
    hd.box(s * 2, B + 8, FZ, s * 3, B + 9, FZ, eye); hd.set(s * 2, B + 9, FZ + 1, 0xf4f0e8);                               // eyes, with a glint
    hd.box(s * 2, B + 10, FZ, s * 4, B + 10, FZ, lo);                                                                      // brows
    for (let i = 0; i <= 8; i++) hd.ell(s * (W + 0.6 + i * 0.12), B + 11 - i, cz - 0.5 + i * 0.1, 1.5, 1, 2.2, lo);      // ears, hanging
  }
}
// A myconid's head (the Sous Chef: the story makes him a myconid; this is this game's own drawing): a pale stalk of a
// face with small dark eyes, under a broad cap with pale flecks and a darker ring of gills beneath.
function mushroomHead(M, r, cap, stalk, eye) {
  const hd = M.parts.head.grid, { B, W, Z0, FZ } = r, cz = (Z0 + FZ) / 2, gill = shade(cap, 0.62), fleck = 0xf2ead8;
  clearHead(M, r);
  hd.ell(0, B + 4.5, cz, W - 0.8, 5.2, (FZ - Z0) / 2 - 0.4, (x, y, z) => noise(stalk, x, y, z, 0.22));
  for (const s of [1, -1]) { hd.box(s * 2, B + 6, FZ - 1, s * 2, B + 7, FZ - 1, eye); hd.set(s * 2, B + 7, FZ, 0x4a4038); }
  hd.box(-1, B + 3, FZ - 1, 1, B + 3, FZ - 1, shade(stalk, 0.7));
  for (let y = 0; y <= 7; y++) {                                                                                           // the cap
    const rr = (W + 5.5) * Math.sqrt(Math.max(0, 1 - (y / 7.6) ** 2));
    for (let x = -Math.ceil(rr); x <= Math.ceil(rr); x++) for (let z = Math.floor(cz - rr); z <= Math.ceil(cz + rr); z++) {
      const d = Math.hypot(x, z - cz);
      if (d > rr) continue;
      hd.set(x, B + 10 + y, z, y === 0 ? (d > rr - 1.2 ? cap : gill) : H(x * 3, y, z * 3) < 0.09 ? fleck : (x + y + z) % 5 === 0 ? shade(cap, 0.9) : cap);
    }
  }
}
function furCoat(M, r, skin) { const lo = shade(skin, 0.86); for (const n in M.parts) if (n !== 'head') { const g = M.parts[n].grid; g.each((x, y, z, v) => { if ((v === r.skin || v === r.skin2) && H(x, y * 2, z) < 0.3) g.set(x, y, z, lo); }); } }

// ------------------------------------------------------------------ the mountain, hill and forest peoples
// (data/races.js). The books give each a few words; every shape below is this game's own drawing of them.
const frontZ = (g, x, y, from = 16) => { for (let z = from; z > -16; z--) if (g.has(x, y, z)) return z; return null; };
// fill an ellipsoid only where a grid is empty (a mane round a head, a ruff round a neck)
function shell(g, cx, cy, cz, rx, ry, rz, c, keep = () => true) {
  for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) for (let z = Math.floor(cz - rz - 1); z <= Math.ceil(cz + rz + 1); z++) {
    if (((x - cx) / (rx + 0.5)) ** 2 + ((y - cy) / (ry + 0.5)) ** 2 + ((z - cz) / (rz + 0.5)) ** 2 > 1 || g.has(x, y, z) || !keep(x, y, z)) continue;
    g.set(x, y, z, typeof c === 'function' ? c(x, y, z) : c);
  }
}
// bare skin on every part but the head, repainted (a pattern of scales, feathers, stripes)
function bodySkin(M, r, fn) { for (const n in M.parts) if (n !== 'head') { const g = M.parts[n].grid; g.each((x, y, z, v) => { if (v === r.skin || v === r.skin2) { const c = fn(x, y, z, v, n); if (c != null) g.set(x, y, z, c); } }); } }

// A troll (Gu the War Troll's people): a long nose (or a hooked or a bulbous one), ears swept back to a point, a mottled
// hide, and warts if chosen.
function trollFace(M, r, skin, nose, warts) {
  const hd = M.parts.head.grid, { B, W, FZ } = r, lo = shade(skin, 0.84), tip = mix(skin, 0x8a5a4a, 0.25);
  if (nose === 'bulbous') { hd.line(0, B + 7, FZ + 1, 0, B + 5, FZ + 2, skin, 0.7); hd.ell(0, B + 4, FZ + 2.6, 1.7, 1.5, 1.4, (x, y, z) => (z >= FZ + 3 ? tip : skin)); }
  else if (nose === 'hooked') { hd.line(0, B + 7, FZ + 1, 0, B + 7, FZ + 4, skin, 0.7); hd.line(0, B + 7, FZ + 4, 0, B + 3, FZ + 5, lo, 0.7); hd.set(0, B + 3, FZ + 5, tip); }
  else { hd.line(0, B + 7, FZ + 1, 0, B + 3, FZ + 6, skin, 0.7); hd.set(0, B + 3, FZ + 6, tip); hd.set(0, B + 2, FZ + 6, tip); }
  for (const s of [1, -1]) { hd.line(s * W, B + 6, -1, s * (W + 3), B + 9, -4, skin, 0.7); hd.line(s * (W + 2), B + 8, -3, s * (W + 4), B + 10, -5, lo, 0.4); }
  if (warts) for (const [x, y, z] of [[3, 4, 1], [-2, 3, 1], [4, 9, 0], [-4, 7, 0], [1, 2, 1]]) { const zf = frontZ(hd, x, B + y); if (zf != null) hd.set(x, B + y, zf + z, mix(skin, 0x5a4a2a, 0.45)); }
}
function trollHide(M, r) { const sp = mix(r.skin, 0x3a4a2a, 0.3); bodySkin(M, r, (x, y, z) => (H(x * 2, y, z * 2) < 0.16 ? sp : null)); }

// A beastman (the beastmen who raid the Dragon Kingdom, lion- and tiger-headed): a cat's head with a short pale muzzle,
// slit pupils, round ears and whiskers; a lion's mane (smaller for a woman), a tiger's stripes or a leopard's spots in
// the marking colour; a long tail.
function catHead(M, r, fur, eye, kind, mark, fem) {
  const hd = M.parts.head.grid, { B, W, Z0, FZ } = r, muz = mix(fur, 0xf4ecdc, 0.6), inner = mix(fur, 0xd89a90, 0.5), cz = (Z0 + FZ) / 2;
  clearHead(M, r);
  hd.ell(0, B, cz, W - 1.6, 2.6, W - 2, (x, y, z) => noise(fur, x, y, z, 0.2));
  hd.ell(0, B + 7, cz, W + 0.3, 5.4, (FZ - Z0) / 2 + 0.3, (x, y, z) => noise(fur, x, y, z, 0.2));
  hd.ell(0, B + 4, FZ - 0.5, 3.4, 2.4, 2.2, (x, y, z) => (z >= FZ ? muz : fur));                                         // the muzzle
  hd.ell(0, B + 2.5, FZ - 1, 2.2, 1.4, 1.6, muz);
  const nz = frontZ(hd, 0, B + 5);
  hd.box(-1, B + 5, nz + 1, 1, B + 5, nz + 1, 0x3a2224); hd.set(0, B + 4, nz + 1, 0x3a2224); hd.set(0, B + 3, nz, shade(muz, 0.6));
  for (const s of [1, -1]) {
    for (let x = 2; x <= 4; x++) for (let y = B + 7; y <= B + 8; y++) { const z = frontZ(hd, s * x, y); hd.set(s * x, y, z, x === 3 ? 0x101010 : glow(eye)); }
    hd.box(s * 2, B + 9, frontZ(hd, s * 2, B + 9), s * 4, B + 9, frontZ(hd, s * 2, B + 9), fem ? 0x1a1010 : shade(fur, 0.7));
    if (fem) hd.set(s * 5, B + 9, frontZ(hd, s * 5, B + 9), 0x1a1010);                                                    // a lash's flick
    for (let k = 0; k < 4; k++) hd.box(s * (3 + Math.floor(k / 2)), B + 11 + k, -1, s * (6 - (k === 3 ? 1 : 0)), B + 11 + k, 0, (x, y, z) => (z === 0 && k < 2 ? inner : fur));
    hd.set(s, B + 2, nz, 0xf8f4ec);                                                                                       // fangs
    hd.line(s * 3, B + 4, FZ, s * 7, B + 5, FZ - 1, 0xf0ece0); hd.line(s * 3, B + 3, FZ, s * 7, B + 3, FZ - 1, 0xf0ece0);  // whiskers
  }
  const fl = new Set([fur, shade(fur, 0.92)]), dark = mark;
  if (kind === 'tiger') hd.paint((x, y, z, v) => fl.has(v) && z < FZ - 1 && ((y + Math.abs(x) * 0.7 + 40) % 4) < 1.1, dark);
  else if (kind === 'leopard') hd.paint((x, y, z, v) => fl.has(v) && z < FZ - 1 && H(x * 5, y * 3, z * 7) < 0.16, dark);
  else shell(hd, 0, B + 6, cz - 1.5, W + (fem ? 1.5 : 3.5), fem ? 6 : 8, (FZ - Z0) / 2 + (fem ? 1 : 2.5), (x, y, z) => noise(H(x, y, z) < 0.3 ? shade(mark, 0.85) : mark, x, y, z, 0.2), (x, y, z) => z <= (y > B + 9 ? -2 : FZ - 2) && y >= B - 3);
}
function catBody(M, r, kind, mark) {
  if (kind === 'tiger') bodySkin(M, r, (x, y) => ((y + Math.abs(x) * 0.5 + 40) % 5 < 1.2 ? mark : null));
  else if (kind === 'leopard') bodySkin(M, r, (x, y, z) => (H(x * 5, y * 3, z * 7) < 0.14 ? mark : null));
  else furCoat(M, r, r.skin);
}
function catTail(M, r, fur, kind, mark) {
  const zb = (r.backOf(M.parts.hips.grid, 0, r.Wt - 3) ?? -3) - 0.5, t = M.part('tail', 'hips', [0, r.Wt - 3, zb]);
  for (let i = 0; i <= 24; i++) {
    const k = i / 24, y = r.Wt - 3 - k * 18 + (k > 0.7 ? (k - 0.7) * 16 : 0), z = zb - 1 - Math.sin(k * 2) * 4.5;
    t.ell(Math.sin(k * 3) * 1.2, y, z, 0.9, 0.9, 0.9, kind === 'tiger' ? (i % 4 < 2 && k > 0.4 ? mark : fur) : kind === 'leopard' ? (k > 0.75 && i % 3 === 0 ? mark : fur) : fur);
  }
  if (!kind || kind === 'lion') t.ell(Math.sin(3) * 1.2, r.Wt - 3 - 18 + 4.8, zb - 1 - Math.sin(2) * 4.5, 1.6, 2.2, 1.6, (x, y, z) => noise(mark, x, y, z, 0.3));
}

// A bafolk (the goat-headed people of the Abelion Hills): a goat's long face, eyes on the sides with a bar for a pupil,
// ears that stick out sideways, horns swept back (or curled like a ram's, or long and twisted), a goatee, a short tail.
function goatHead(M, r, fur, eye, horn, kind, tuft) {
  const hd = M.parts.head.grid, { B, W, Z0, FZ } = r, lo = shade(fur, 0.8), muz = mix(fur, 0x8a7a70, 0.25), hD = shade(horn, 0.7), cz = (Z0 + FZ) / 2 - 0.5;
  clearHead(M, r);
  hd.ell(0, B, cz, W - 1.8, 2.6, W - 2.2, (x, y, z) => noise(fur, x, y, z, 0.2));
  hd.ell(0, B + 8, cz, W - 0.5, 5, (FZ - Z0) / 2, (x, y, z) => noise(fur, x, y, z, 0.2));
  for (let z = FZ - 3; z <= FZ + 5; z++) { const t = (z - FZ + 3) / 8, hw = 2.6 - t * 0.7, top = B + 8 - t * 3.2; for (let x = -Math.ceil(hw); x <= Math.ceil(hw); x++) for (let y = B + 1; y <= top; y++) if (Math.abs(x) <= hw) hd.set(x, y, z, z >= FZ + 4 ? muz : noise(fur, x, y, z, 0.2)); }
  hd.box(-1, B + 3, FZ + 6, 1, B + 4, FZ + 6, 0x2a2224); hd.box(-2, B + 1, FZ + 3, 2, B + 1, FZ + 5, shade(muz, 0.7));
  for (const s of [1, -1]) {
    for (let z = 1; z <= 3; z++) for (let y = B + 7; y <= B + 9; y++) { const x = sideOf(hd, s, y, z); if (x != null) hd.set(x, y, z, y === B + 8 && z !== 3 ? 0x141010 : glow(eye)); }
    hd.line(s * (W - 1), B + 10, -1, s * (W + 4), B + 9, -2, fur, 0.8); hd.line(s * (W), B + 9, -1, s * (W + 3), B + 8.6, -1, lo, 0.5);
    if (kind === 'curled') for (let a = 0; a <= 1; a += 0.02) { const th = a * TAU * 0.85, R2 = 4.4 - a * 2.4; hd.ell(s * (W - 1 + a * 2.5), B + 10 + Math.cos(th) * R2, -2.5 - Math.sin(th) * R2, 1.7 - a * 0.9, 1.7 - a * 0.9, 1.7 - a * 0.9, Math.round(a * 30) % 3 ? horn : hD); }
    // a stag's (the Hart Royal, data/gunlegends.js): a beam that sweeps out and up, six points to each side
    else if (kind === 'antlers') { const P = (t) => [s * (2.5 + Math.sin(t * 2.4) * 8.5), B + 11 + t * 21, -t * 5 + Math.sin(t * 3) * 3]; for (let t = 0; t <= 1; t += 0.02) hd.ell(...P(t), 1.7 - t * 0.9, 1.7 - t * 0.9, 1.7 - t * 0.9, Math.round(t * 50) % 5 ? horn : hD); for (const [t, dx, dy, dz] of [[0.06, 1.5, 3, 7], [0.25, 2.5, 4, 6], [0.45, 5, 5, 2], [0.65, 4.5, 6, 0], [0.82, -3, 6, 1]]) { const [x, y, z] = P(t); hd.line(x, y, z, x + s * dx, y + dy, z + dz, (X, Y) => (Y > y + dy - 2 ? tint(horn, 0.45) : horn), 0.7); } }
    else if (kind === 'long') for (let t = 0; t <= 1; t += 0.025) hd.ell(s * (2 + t * 3 + Math.sin(t * 14) * 0.7), B + 12 + t * 11, 1 - t * 6, 1.5 - t * 1.1, 1.5 - t * 1.1, 1.5 - t * 1.1, Math.round(t * 40) % 4 ? horn : hD);
    else for (let t = 0; t <= 1; t += 0.025) hd.ell(s * (2.5 + t * 2), B + 12 + Math.sin(t * Math.PI * 0.85) * 5, 1 - t * 10, 1.7 - t * 1.2, 1.7 - t * 1.2, 1.7 - t * 1.2, Math.round(t * 40) % 4 ? horn : hD);
  }
  const bd = shade(fur, 0.62);
  if (tuft === 'long') hd.line(0, B + 1, FZ + 2, 0, B - 6, FZ + 3, (x, y, z) => noise(bd, x, y, z, 0.3), 0.9);
  else if (tuft !== 'none') hd.ell(0, B - 0.5, FZ + 2.5, 1, 1.8, 1, (x, y, z) => noise(bd, x, y, z, 0.3));
}
function shortTail(M, r, fur) { const zb = (r.backOf(M.parts.hips.grid, 0, r.Wt - 3) ?? -3) - 0.5, t = M.part('tail', 'hips', [0, r.Wt - 3, zb]); t.ell(0, r.Wt - 2.5, zb - 1.5, 1.2, 1.8, 1.4, (x, y, z) => noise(fur, x, y, z, 0.3)); }

// A birdman (Peroroncino's people): a raptor's head with a hooked beak and a dark brow over forward eyes, a crest if
// chosen (a plume swept back, or an owl's tufts), feathers on the body, wings from the shoulders, and scaled talons.
function birdHead(M, r, fe, eye, beak, crest) {
  const hd = M.parts.head.grid, { B, W, Z0, FZ } = r, lo = shade(fe, 0.78), hi = tint(fe, 0.25), bD = shade(beak, 0.55), cz = (Z0 + FZ) / 2;
  clearHead(M, r);
  hd.ell(0, B, cz, W - 1.8, 2.8, W - 2.2, (x, y, z) => ((x + y + z) % 3 === 0 ? lo : fe));
  hd.ell(0, B + 7.5, cz, W, 5.5, (FZ - Z0) / 2 + 0.2, (x, y, z) => ((x + y * 2 + z) % 4 === 0 ? lo : fe));
  hd.box(-2, B + 6, FZ, 2, B + 8, FZ + 1, tint(beak, 0.3));                                                               // the cere
  for (let z = FZ + 1; z <= FZ + 6; z++) {
    const t = (z - FZ - 1) / 5, hw = Math.max(0.4, 2 - t * 1.7), top = B + 8 - t * 2.4, bot = B + 5 - (t > 0.6 ? (t - 0.6) * 7 : 0);
    for (let x = -Math.ceil(hw); x <= Math.ceil(hw); x++) for (let y = Math.floor(bot); y <= top; y++) if (Math.abs(x) <= hw) hd.set(x, y, z, t > 0.75 && y < B + 5 ? bD : beak);
  }
  hd.box(-1, B + 4, FZ + 1, 1, B + 4, FZ + 3, shade(beak, 0.8));                                                         // the lower bill
  for (const s of [1, -1]) {
    hd.set(s, B + 7, FZ + 2, 0x2a1a10);                                                                                  // nostrils
    for (let x = 3; x <= 4; x++) for (let y = B + 7; y <= B + 8; y++) { const z = frontZ(hd, s * x, y); hd.set(s * x, y, z, x === 3 && y === B + 7 ? 0x101010 : glow(eye)); }
    for (let x = 2; x <= 5; x++) { const z = frontZ(hd, s * x, B + 9); hd.set(s * x, B + 9, z + (x < 5 ? 1 : 0), shade(fe, 0.5)); }
    if (crest === 'tuft') hd.line(s * 4, B + 11, 0, s * 6, B + 16, -1, hi, 0.6);
  }
  if (crest === 'plume') for (const [x, h] of [[0, 1], [1, 0.75], [-1, 0.75]]) hd.line(x, B + 12, 1, x, B + 12 + 5 * h, -5 - 3 * h, (X, Y, Z) => (Z < -4 ? tint(fe, 0.5) : hi), 0.5);
}
function feathers(M, r) { const lo = shade(r.skin, 0.8); bodySkin(M, r, (x, y, z) => ((y + ((x + z) & 1)) % 3 === 0 ? lo : null)); }
function talons(M, r, col) {
  for (const n of ['shinL', 'shinR']) {
    const g = M.parts[n]?.grid; if (!g) continue;
    const cx = (n === 'shinL' ? 1 : -1) * r.b.legX;
    carve(g, (x, y) => y <= 6);
    for (let y = 2; y <= 6; y++) g.disc(cx, 0, 1.1, y, y, (x, yy, z) => ((yy + z) % 2 ? col : shade(col, 0.85)));
    for (const dx of [-1, 0, 1]) { g.line(cx + dx, 2, 0, cx + dx * 2, 0, 4, col); g.set(cx + dx * 2, 0, 5, 0x2a2420); }
    g.line(cx, 2, 0, cx, 0, -3, col); g.set(cx, 0, -4, 0x2a2420);
  }
}

// A naga (Ryraryus's people): a person's body to the waist and a serpent's below it, standing on its own coils with the
// rest of the tail curving away behind; banded (or plain, or diamond-backed) scales, pale underneath.
function serpentBody(M, r, col, pattern) {
  for (const n of ['thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR']) if (M.parts[n]) carve(M.parts[n].grid, () => true);
  const t = M.part('tail', 'hips', [0, r.Hp, 0]), belly = tint(col, 0.45), dark = shade(col, 0.72), R0 = r.b.hipW - 0.4;
  // the back's pattern at a point u along the body and dx across it
  const pat = (u, dx) => {
    if (pattern === 'plain') return (Math.round(dx) + u) % 3 === 0 ? shade(col, 0.9) : col;
    if (pattern === 'diamond') return Math.abs((((u % 6) + 6) % 6) - 3) + Math.abs(dx) * 0.8 <= 2.2 ? dark : col;
    return Math.floor(u / 3) % 2 ? dark : col;
  };
  // standing: the body tapers from the hips to the ground, the belly scales down its front
  for (let y = Math.round(r.Hp + 1); y >= 2; y--) {
    const k = (r.Hp - y) / r.Hp, rad = R0 - k * 0.9, cz = Math.sin(k * 2.4) * 1.2;
    t.disc(0, cz, rad, y, y, (x, yy, z) => (z - cz > rad * 0.35 && Math.abs(x) < rad * 0.8 ? (yy & 1 ? belly : shade(belly, 0.94)) : pat(yy, x)));
  }
  // the rest of it on the ground, curving away behind, belly down
  for (let i = 0; i <= 60; i++) {
    const k = i / 60, rad = (R0 - 0.9) * (1 - k * 0.78), x = Math.sin(k * TAU * 0.85) * 6 * (1 - k * 0.3), z = Math.sin(1.2) * 1.2 - 1 - k * 24, y = rad * 0.75 + 0.5;
    t.ell(x, y, z, rad, rad * 0.75, rad, (X, Y) => (Y <= y - rad * 0.35 ? belly : pat(i, X - x)));
  }
}

// A frost giant (the giants of the Azerlisia peaks): pale blue skin, and frost in the hair, the beard and on the
// shoulders, or icicles hanging from them, or neither.
function frostRime(M, r, kind) {
  if (kind === 'none') return;
  const hd = M.parts.head.grid, ice = 0xeef6ff, ice2 = 0xc8e0f4, k = kind === 'icicles' ? 0.14 : 0.3;
  hd.paint((x, y, z, v) => v !== r.skin && v !== r.skin2 && y >= r.B + r.HR - 4 && H(x, y, z) < k, ice);
  const tor = M.parts.torso.grid, top = []; tor.each((x, y, z) => { if (y >= r.topRow - 2 && !tor.has(x, y + 1, z) && H(x, y, z * 3) < k) top.push([x, y + 1, z]); });
  for (const q of top) tor.set(...q, ice);
  if (kind === 'icicles') {
    for (const x of [-5, -4, -3, 3, 4, 5]) {
      let lowY = 99, lz = 0; hd.each((X, Y, Z) => { if (X === x && Z >= 0 && Y < lowY) { lowY = Y; lz = Z; } });
      if (lowY > 90) continue;
      const n = 2 + (Math.abs(x) % 3);
      for (let j = 1; j <= n; j++) hd.set(x, lowY - j, lz, j === n ? glow(ice) : j & 1 ? ice2 : ice);
    }
  }
}

// A quagoa (the mole-people of Feo Berkana): a mole's pointed snout with a pink tip, beady eyes, two long front teeth,
// big digging claws, and fur that takes the sheen of the ore eaten in childhood (the books' detail; how it looks is ours).
function moleHead(M, r, fur, eye) {
  const hd = M.parts.head.grid, { B, W, Z0, FZ } = r, pink = 0xe09a98, bare = mix(fur, 0xc89a90, 0.55), face = tint(fur, 0.14), cz = (Z0 + FZ) / 2 - 0.5;
  clearHead(M, r);
  hd.ell(0, B, cz, W - 1.2, 2.8, W - 1.6, (x, y, z) => noise(fur, x, y, z, 0.25));
  hd.ell(0, B + 6, cz + 0.5, W + 0.5, 5, (FZ - Z0) / 2 + 1, (x, y, z) => noise(z >= FZ - 1 ? face : fur, x, y, z, 0.25));
  // the snout: furred where it leaves the face, bare and pinkish along its length, a broad pink pad at the end
  for (let z = FZ - 1; z <= FZ + 8; z++) {
    const t = (z - FZ + 1) / 9, rad = 2.5 - t * 1.4, cy = B + 4.6 - t * 1.4;
    for (let x = -3; x <= 3; x++) for (let y = Math.floor(cy - rad); y <= Math.ceil(cy + rad); y++) if (x * x + (y - cy) ** 2 <= (rad + 0.3) ** 2) hd.set(x, y, z, z >= FZ + 7 ? pink : z >= FZ + 2 ? ((y + z) % 3 === 0 ? shade(bare, 0.92) : bare) : noise(face, x, y, z, 0.25));
  }
  hd.box(-1, B + 3, FZ + 9, 1, B + 4, FZ + 9, pink); hd.set(0, B + 3, FZ + 9, 0x5a2a2a);
  hd.box(0, B + 1, FZ + 2, 0, B + 2, FZ + 2, 0xf4ecd0);                                                                    // the front teeth
  for (const s of [1, -1]) { const z = frontZ(hd, s * 3, B + 7); hd.set(s * 3, B + 7, z, glow(eye)); hd.set(s * 3, B + 8, z, shade(fur, 0.6)); hd.set(s * 4, B + 7, frontZ(hd, s * 4, B + 7), shade(fur, 0.6)); }
}
function digClaws(M, r, col) {
  for (const n of ['L', 'R']) {
    const g = M.parts['fArm' + n].grid, ax = (n === 'L' ? 1 : -1) * r.armX; let lowY = 99; g.each((x, y) => { if (y < lowY && Math.abs(x - ax) <= 1) lowY = y; });
    for (const dx of [-1, 0, 1]) { g.line(ax + dx, lowY + 1, 1, ax + dx * 1.3, lowY - 2, 3, col); g.set(Math.round(ax + dx * 1.3), lowY - 3, 3, shade(col, 0.8)); }
  }
}
function oreSheen(M, r, ore, fur) {
  const sheen = (x, y, z) => (H(x * 3, y, z * 3) < 0.34 ? mix(fur, ore, 0.7) : null);
  bodySkin(M, r, sheen);
  const fl = new Set([fur, shade(fur, 0.92), shade(fur, 0.86)]);
  M.parts.head.grid.paint((x, y, z, v) => fl.has(v) && sheen(x, y, z) != null, (x, y, z) => sheen(x, y, z));
}

// A zern (the hive-folk under the Abelion Hills): a chitin head with great faceted eyes, mandibles, a pale ruff at the
// neck and feelers ending in clubs (or long, or none); a shell on the body and wing cases folded down the back.
function zernHead(M, r, sh, eye, ant) {
  const hd = M.parts.head.grid, { B, W, Z0, FZ } = r, lo = shade(sh, 0.7), hi = tint(sh, 0.25), ruff = mix(sh, 0xf0e4c0, 0.65), cz = (Z0 + FZ) / 2;
  clearHead(M, r);
  hd.ell(0, B + 7, cz, W - 0.2, 5.4, (FZ - Z0) / 2, (x, y, z) => ((y - B) % 3 === 0 ? lo : y > B + 10 ? hi : sh));
  shell(hd, 0, B, cz, W - 0.5, 1.8, W - 1, (x, y, z) => noise(ruff, x, y, z, 0.35));
  for (const s of [1, -1]) {
    hd.ell(s * (W - 1.2), B + 7.5, FZ - 2.5, 2.4, 3, 2.4, (x, y, z) => ((x + y + z) & 1 ? glow(eye) : glow(shade(eye, 0.6))));
    hd.line(s * 2, B + 3, FZ - 1, s * 2.5, B + 2, FZ + 2, lo, 0.6); hd.line(s * 2.5, B + 2, FZ + 2, s * 0.5, B + 1, FZ + 4, lo, 0.5); hd.set(s, B + 1, FZ + 4, 0xe8dcc0);
    if (ant === 'long') hd.line(s * 2, B + 11, 1, s * 6, B + 19, -5, lo, 0.4);
    else if (ant !== 'none') { hd.line(s * 2, B + 11, 1, s * 4, B + 16, -1, lo, 0.4); hd.ell(s * 4.3, B + 16.8, -1.3, 1, 1.2, 1, hi); }
  }
}
function wingCases(M, r, col) {
  const tor = M.parts.torso.grid, hi = tint(col, 0.3), lo = shade(col, 0.75);
  for (let y = r.Wt; y <= r.topRow - 2; y++) for (const s of [1, -1]) for (let x = 1; x <= r.chestX + 1; x++) {
    const z = r.backOf(tor, s * x, y); if (z == null) continue;
    tor.set(s * x, y, z - 1, x === 2 ? hi : x === r.chestX + 1 || y === r.Wt ? lo : col);
  }
}

function tail(M, r, skin, tip) {
  const zb = (r.backOf(M.parts.hips.grid, 0, r.Wt - 3) ?? -3) - 0.5, t = M.part('tail', 'hips', [0, r.Wt - 3, zb]);
  for (let i = 0; i <= 22; i++) { const k = i / 22, y = r.Wt - 3 - k * 10 - k * k * 6, z = zb - i * 0.9, rr = 2.2 - k * 1.5; t.ell(Math.sin(k * 3) * 1.5, y, z, rr, rr, rr, (x, yy, zz) => ((x + yy + zz) % 3 === 0 ? shade(skin, 0.85) : skin)); }
  if (tip) { const y = r.Wt - 19, z = zb - 21; t.ell(Math.sin(3) * 1.5, y - 1, z - 1, 2.2, 1.4, 1.2, tip); }
}
// wings from the shoulder blades; a higher angel may have two or three pairs (this game's choice): the second pair below
// and smaller, the third above, swept up. Each extra pair hangs from the first, so they beat together.
function wings(M, r, col, dark, pairs = 1, hip = false, tip = null) {
  // at the hips instead of the shoulders, and smaller (a succubus's, as Albedo's are)
  const y0 = hip ? r.Wt + 1 : r.topRow - 4;
  const zb = (r.backOf(M.parts.torso.grid, 0, y0) ?? -3) - 1, hi = tint(col, 0.2), lo = shade(col, 0.82), out = [];
  const draw = (w, s, y0, z, span, lenK, lift) => {
    // the arm of the wing rises out and up, the feathers hang from it in rows, longest at the tip
    for (let i = 0; i <= span; i++) {
      const k = i / span, x = s * (2 + i), y = y0 + Math.sin(k * Math.PI * 0.8) * lift, len = (6 + k * 16) * lenK;
      w.set(x, Math.round(y), z, hi); w.set(x, Math.round(y) + 1, z, hi);
      for (let j = 1; j <= len; j++) { const c = j > len - 3 ? (tip ?? (dark ? shade(col, 0.6) : lo)) : (i % 3 === 0 ? lo : col); w.set(x, Math.round(y - j), z - (j > len * 0.6 ? 1 : 0), c); }
    }
  };
  for (const n of ['L', 'R']) {
    const s = n === 'L' ? 1 : -1, w = M.part('wing' + n, 'torso', [s * 2, y0, zb]);
    if (hip) { draw(w, s, y0, zb, 17, 0.62, 7); out.push('wing' + n); continue; }
    draw(w, s, r.topRow - 4, zb, 26, 1, 9);
    out.push('wing' + n);
    if (pairs >= 2) { const w2 = M.part('wing2' + n, 'wing' + n, [s * 2, r.topRow - 10, zb - 1]); draw(w2, s, r.topRow - 10, zb - 1, 18, 0.62, 4); out.push('wing2' + n); }
    if (pairs >= 3) { const w3 = M.part('wing3' + n, 'wing' + n, [s * 2, r.topRow - 1, zb - 2]); draw(w3, s, r.topRow + 1, zb - 2, 15, 0.5, 13); out.push('wing3' + n); }
  }
  return out;
}
// A ghost's lower body (this game's design): the legs gone, and a wisp that tapers from the hips and trails behind,
// or fades out short, or trails with the chains it was buried in. Under a skirt, a robe or a tunic (people.js cover)
// the wisp hangs straight down inside it and only trails behind below the hem; under a robe to the floor none of it
// shows. The part inside is drawn on the hips, so it moves with the skirt; only what is below the hem swings.
// Returns whether any of it trails below (a 'tail' part).
function ghostWisp(M, r, col, kind) {
  for (const n of ['thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR']) if (M.parts[n]) carve(M.parts[n].grid, () => true);
  const R0 = r.b.hipW - 0.4, pale = tint(col, 0.35), len = kind === 'short' ? 0.45 : 1, top = r.Hp + 1, bot = 3;
  const n = Math.round(30 * len), cov = r.cover, k0 = cov ? Math.max(0, Math.min(1, (top - cov.hem + 1) / (top - bot))) : 0;
  const hips = M.parts.hips.grid, under = k0 < len;
  const t = under ? M.part('tail', 'hips', [0, r.Hp, 0]) : null;
  for (let i = 0; i <= n; i++) {
    const k = i / 30, y = top - k * (top - bot), tone = (X, Y, Z) => (H(X, Y, Z) < 0.3 + k * 0.4 ? pale : col);
    let rad = R0 * (1 - k * 0.85);
    if (!t || k < k0) {                                      // inside the skirt: straight down, and narrower than it
      const [ix, iz] = cov.at(Math.max(cov.hem, Math.round(y)));
      hips.ell(0, y, 0, Math.max(0.5, Math.min(rad, ix - 1.2)), 1.2, Math.max(0.5, Math.min(rad, iz - 1.2)), (X, Y, Z) => (hips.has(X, Y, Z) ? -1 : tone(X, Y, Z)));
      continue;
    }
    const u = k0 ? (k - k0) / (1 - k0) : k, z = -Math.pow(u, 1.6) * 12 * (1 - k0), x = Math.sin(u * 5) * 1.5 * u;
    t.ell(x, y, z, rad, 1.2, rad, tone);
  }
  // the chains hang from the hips along the wisp; under a skirt, only the links below the hem show
  if (kind === 'chains' && t) for (let i = 0; i < 7; i++) {
    const y = r.Hp - 1 - i * 2.2, k = (top - y) / (top - bot);
    if (cov && k < k0) continue;
    const z = cov ? -Math.pow((k - k0) / (1 - k0), 1.6) * 12 * (1 - k0) - 1 : -i * 1.6 - 1;
    for (const s of [-1, 1]) { const x = s * (R0 * (1 - i / 10) + 0.5); t.set(Math.round(x), Math.round(y), Math.round(z), i % 2 ? 0x5a5e66 : 0x8a8e96); t.set(Math.round(x), Math.round(y) - 1, Math.round(z), 0x5a5e66); }
  }
  return !!t;
}
// A Death Knight's veins of light (this game's): glowing lines running through the dead flesh of the arms, the chest
// and the face.
function deathVeins(M, r, col) {
  const lit = glow(col);
  for (const n of ['torso', 'uArmL', 'uArmR', 'fArmL', 'fArmR', 'head']) {
    const g = M.parts[n]?.grid; if (!g) continue;
    const out = [];
    g.each((x, y, z, v) => { if (outer(g, x, y, z) && H(Math.floor(x / 2) + Math.floor(y / 3), y, z) < 0.09) out.push([x, y, z]); });
    for (const q of out) g.set(...q, lit);
  }
}
// a dragonoid's horns (this game's choice, not Sebas's): swept back along the head, or a crown of short spikes
function dragonHorns(M, r, kind, scale) {
  const hd = M.parts.head.grid, { B, HR } = r, hc = shade(mix(scale, 0xd8ccb0, 0.2), 0.7), tip = tint(hc, 0.55);
  if (kind === 'swept') for (const s of [1, -1]) for (let t = 0; t <= 1; t += 0.03) hd.ell(s * (4.5 + t * 2), B + HR - 1 + t * 4 - t * t * 2, 2 - t * 10, 1.9 - t * 1.5, 1.9 - t * 1.5, 1.9 - t * 1.5, t > 0.72 ? tip : hc);
  if (kind === 'crown') for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * Math.PI * 1.2, x = Math.sin(a) * 5, z = r.hcz + Math.cos(a) * 3.5 - 1.5, h = 5 - Math.abs(i - 3) * 0.6; hd.ell(x, B + HR + 0.5, z, 1.1, 1, 1.1, hc); hd.line(x, B + HR, z, x * 1.15, B + HR + h, z - 1.5, hc, 0.6); hd.set(Math.round(x * 1.15), Math.round(B + HR + h), Math.round(z - 1.5), tip); }
}
// a slime's core: a glowing heart showing through the gel and the clothes over it
function slimeCore(M, r, col) {
  const tor = M.parts.torso.grid, y0 = Math.round(r.Wt + (r.topRow - r.Wt) * 0.6), x0 = 2;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const d = Math.hypot(dx, dy); if (d > 2.2) continue; const z = r.frontOf(tor, x0 + dx, y0 + dy); if (z != null) tor.set(x0 + dx, y0 + dy, z, glow(d < 1 ? tint(col, 0.45) : col)); }
}
// a skeleton's bones: clean, cracked, green with moss, or charred black with embers in the cracks
function boneWear(M, r, kind, bone) {
  const near = (v) => { const a = ch(v), b = ch(bone); return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 150; };
  for (const n in M.parts) {
    const g = M.parts[n].grid, ch2 = [];
    g.each((x, y, z, v) => { if (v >= 0 && near(v) && outer(g, x, y, z)) ch2.push([x, y, z, v]); });
    for (const [x, y, z, v] of ch2) {
      const h = H(x * 3, y, z * 7);
      if (kind === 'cracked' && (h < 0.07 || (H(x, y + 1, z) < 0.07 && h < 0.3))) g.set(x, y, z, shade(v, 0.5));
      if (kind === 'mossy' && h < 0.22 && H(x, y * 2, z) < 0.6) g.set(x, y, z, h < 0.1 ? 0x4a6a2a : 0x6a8a3a);
      if (kind === 'charred') g.set(x, y, z, h < 0.04 ? glow(0xff7a2a) : mix(v, 0x241e1a, h < 0.5 ? 0.72 : 0.6));
    }
  }
}
// a zombie sewn together: a seam across the brow and down the cheek, and round each upper arm
function zombieStitches(M, r) {
  const hd = M.parts.head.grid, { B, FZ } = r, th = 0x2a1a1a;
  const seam = (g, pts) => { for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let k = 0; k <= n; k++) { const x = Math.round(x0 + (x1 - x0) * k / n), y = Math.round(y0 + (y1 - y0) * k / n); g.set(x, y, FZ, th); if (k % 2 === 0) { g.set(x, y + 1, FZ, th); g.set(x, y - 1, FZ, th); } } } };
  seam(hd, [[-5, B + 12], [-1, B + 11], [3, B + 12]]);
  seam(hd, [[4, B + 5], [5, B + 2]]);
  for (const n of ['uArmL', 'uArmR']) { const g = M.parts[n].grid, y = Math.round(r.E + 3), pts = []; g.each((x, yy, z) => { if (yy === y && outer(g, x, yy, z)) pts.push([x, z]); }); for (const [x, z] of pts) { g.set(x, y, z, th); if ((x + z) & 1) { g.set(x, y + 1, z, th); g.set(x, y - 1, z, th); } } }
}
// a halo; a fallen angel's (this game's) is cracked and dim: dull gold, broken through in two places, one piece sagging
function halo(M, r, cracked = false) {
  const hd = M.parts.head.grid;
  for (let a = 0; a < 40; a++) {
    if (cracked && (a % 20 === 6 || a % 20 === 7)) continue;
    const t = a / 40 * TAU, sag = cracked && a >= 26 && a <= 33 ? -1 : 0;
    hd.set(Math.round(Math.sin(t) * 5.5), r.B + r.HR + 4 + sag, Math.round(r.hcz + Math.cos(t) * 5.2), cracked ? (a % 5 === 0 ? glow(0x8a7448) : 0x6e6046) : glow(0xffe890));
  }
}
function longCape(M, r, col, collar) {
  const zb0 = (r.backOf(M.parts.torso.grid, 0, r.topRow - 3) ?? -3) - 1, cp = M.part('cape', 'torso', [0, r.topRow, zb0]), bot = Math.round(r.K - 4), trim = shade(col, 0.62);
  for (let y = bot; y <= r.topRow; y++) {
    const t = (r.topRow - y) / (r.topRow - bot), hw = Math.round(r.chestX + 0.5 + t * 3.6);
    for (let x = -hw; x <= hw; x++) {
      const fold = Math.cos(x * 0.95 + t * 0.6), z = Math.round(zb0 - 0.3 - t * 1.6 - fold * 0.5 * t);
      cp.set(x, y, z, y === bot || y === bot + 1 ? trim : fold < -0.45 ? shade(col, 0.8) : fold > 0.85 ? tint(col, 0.1) : noise(col, x, y, z, 0.1));
      if (t < 0.1) cp.set(x, y, z + 1, col);
    }
  }
  for (const s of [1, -1]) { const z = r.frontOf(M.parts.torso.grid, s * 3, r.topRow - 1); if (z != null) M.parts.torso.grid.set(s * 3, r.topRow - 1, z + 1, 0xd8b048); }
  if (collar) {
    // a tall flared collar standing behind the head, gold along its edge
    const tor = M.parts.torso.grid, gold = 0xd4a82a, top = r.topRow + 10;
    for (let y = r.topRow; y <= top; y++) {
      const t = (y - r.topRow) / (top - r.topRow), rx = r.chestX + 0.5 + t * 4.5, rz = 3.2 + t * 3.2, edge = y >= top - 1;
      for (let a = 0; a <= 60; a++) {
        const th = Math.PI * 0.5 + (a / 60) * Math.PI, x = Math.round(Math.sin(th) * rx * -1), z = Math.round(Math.cos(th) * rz) - 1;
        if (Math.cos(th) > 0.05) continue;
        const spike = edge && (a % 12 > 5);
        if (edge && !spike && y === top) continue;
        tor.set(x, y, z, edge || a <= 2 || a >= 58 ? gold : (H(x, y, z) < 0.12 ? shade(col, 0.85) : col));
      }
    }
  }
  tuckHair(M, r, cp, collar ? { top: r.topRow + 10, cols: new Set([0xd4a82a, col, shade(col, 0.85)]) } : null);
}
// Long hair that falls down the back goes under a cape, and inside a robe's standing collar, instead of out through them:
// any lock of hair at or behind the cape (or the collar) where it hangs is left out.
function tuckHair(M, r, cape, collar) {
  const hairC = r.hairC, hairs = new Set([hairC, r.hairD, tint(hairC, 0.22), shade(hairC, 0.62)]), key = (x, y) => x * 4096 + y;
  const back = new Map(), tor = M.parts.torso.grid, hd = M.parts.head.grid, top = collar ? collar.top : r.topRow;
  const mark = (x, y, z) => { const k = key(x, y); if (!back.has(k) || z > back.get(k)) back.set(k, z); }; // the cloth nearest the body
  cape.each(mark);
  if (collar) tor.each((x, y, z, v) => { if (y > r.topRow && y <= top && z < 0 && collar.cols.has(v)) mark(x, y, z); });
  for (const g of [tor, hd]) {
    const out = [];
    g.each((x, y, z, v) => { if (hairs.has(v) && y <= top && z < 0 && back.has(key(x, y)) && z <= back.get(key(x, y))) out.push([x, y, z]); });
    for (const [x, y, z] of out) g.del(x, y, z);
  }
}

// ------------------------------------------------------------------------------------------ what they hold
// Drawn in the hand's own frame: the grip at the origin, the blade along +z, its edges up and down (y).
function weaponGrid(type, metal) {
  if (metal === 'guild') return guildStaff();
  if (CANON_METALS.has(metal)) return canonWeapon(metal);
  const g = new VX.Grid(); g.jit = 0.03;
  const [md, m, ml] = METAL[metal] || METAL.iron, grip = LEATHER_D, gripL = 0x6a4a2e;
  const wrap = (z0, z1) => { for (let z = z0; z <= z1; z++) for (const [x, y] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) g.set(x, y, z, (z & 1) ? grip : gripL); };
  const blade = (z0, z1, w, tipLen, fuller = true) => {
    for (let z = z0; z <= z1; z++) {
      const t = (z1 - z) / tipLen, ww = t < 1 ? Math.max(0, Math.round(w * t)) : w;
      for (let y = -ww; y <= ww; y++) g.set(0, y, z, Math.abs(y) === ww && ww > 0 ? ml : fuller && y === 0 && z < z1 - tipLen ? md : m);
    }
  };
  switch (type) {
    case 'sword': wrap(-5, 0); g.ell(0, 0, -6.5, 1.2, 1.2, 1.2, BRASS); g.box(-1, -4, 1, 1, 4, 2, BRASS); blade(3, 36, 1, 5); break;
    case 'greatsword': case 'twin': wrap(-12, 0); g.ell(0, 0, -13.5, 1.4, 1.4, 1.4, md); g.box(-1, -6, 1, 1, 6, 2, md); g.box(0, -7, 1, 0, 7, 2, m); blade(3, 54, 2, 8); break;
    case 'flamberge': wrap(-12, 0); g.ell(0, 0, -13.5, 1.6, 1.6, 1.6, 0x5a0a0a); g.box(-1, -7, 1, 1, 7, 2, md); for (let z = 3; z <= 58; z++) { const off = Math.round(Math.sin(z * 0.45) * 1.2), w = z > 52 ? Math.max(0, 58 - z) >> 1 : 2; for (let y = -w; y <= w; y++) g.set(0, y + off, z, y === 0 ? glow(0xc8202a) : Math.abs(y) === w ? ml : m); } break;
    case 'dagger': wrap(-4, 0); g.box(-1, -2, 1, 1, 2, 1, BRASS); blade(2, 15, 1, 4); break;
    // a Ninja's throwing steel (data/items.js): a four-pointed star held at the fingertips; a leaf-bladed kunai with a ring
    case 'shuriken': for (let y = -6; y <= 6; y++) for (let z = -6; z <= 6; z++) {
      const a = Math.abs(y), b = Math.abs(z), hi = Math.max(a, b), lo = Math.min(a, b);
      if (hi <= 6 && lo <= Math.max(0, 2 - (hi >> 1))) g.set(0, y, z + 7, a + b === 0 ? 0x101014 : hi >= 5 ? ml : lo === 0 && hi > 1 ? md : m);
    } break;
    // an Alchemist's brew (data/items.js BREWS): a round glass flask of it with a neck and a cork, held at the base
    case 'flask': {
      // the brew shows through the glass: darker at the bottom, a bright line where it meets the air, a glint on one side
      const c = BREW_COL[metal] || BREW_COL.blue, glass = 0xdce8f0;
      for (let y = -3; y <= 3; y++) for (let z = 0; z <= 6; z++) for (let x = -3; x <= 3; x++) {
        const r = Math.hypot(x, y, (z - 3) * 1.1);
        if (r > 3.3) continue;
        g.set(x, y, z, z >= 5 ? glass : z === 4 ? shade(c, 1.45) : r > 2.6 && x - y > 2 ? shade(c, 1.7) : z <= 1 ? shade(c, 0.75) : c);
      }
      g.box(0, 0, 7, 0, 0, 8, glass).set(0, 0, 9, 0x8a6a40).set(1, 0, 9, 0x8a6a40).set(0, 1, 9, 0x8a6a40); break;
    }
    case 'kunai': for (let a = 0; a < 12; a++) { const t = (a / 12) * Math.PI * 2; g.set(0, Math.round(Math.sin(t) * 2), -7 + Math.round(Math.cos(t) * 2), md); }
      wrap(-4, 0); blade(1, 14, 2, 7); break;
    // a Beast Tamer's whip: a short grip and the lash hanging from it in a slack curve (metal: steel a chain, flame a
    // dragon's sinew, blood a leather lash set with iron barbs, anything else plain plaited leather)
    case 'whip': {
      wrap(-6, 2); g.ell(0, 0, -7.5, 1.2, 1.2, 1.2, md);
      const chain = metal === 'steel', col = metal === 'flame' ? [0x8a2a14, 0xc0401a] : metal === 'dark' ? [0x16141a, 0x2a2430] : [LEATHER_D, LEATHER];
      for (let i = 0; i <= 44; i++) {
        const t = i / 44, z = 3 + Math.round(t * 20), y = -Math.round(t * t * 16 - Math.sin(t * 5) * 1.5);
        g.set(0, y, z, chain ? (i & 2 ? m : md) : metal === 'flame' && i > 38 ? ml : col[(i >> 1) & 1]);
        if (i < 14 && !chain) g.set(1, y, z, col[0]);
        if (metal === 'blood' && i % 7 === 3) g.set(0, y + 1, z, 0xb0b4bc);
      }
      break;
    }
    case 'axe': g.box(0, 0, -8, 0, 0, 26, (x, y, z) => ((z & 7) === 0 ? WOOD_D : WOOD_L)); for (let z = 20; z <= 27; z++) for (let y = 1; y <= 7 - Math.abs(z - 23.5) * 0.5; y++) g.set(0, -y, z, y > 5 ? ml : m); g.box(-1, -1, 22, 1, 1, 25, md); break; // (the edge down, -y: toward the foe, as a katana's)
    case 'greataxe': g.box(0, 0, -16, 0, 0, 34, (x, y, z) => ((z & 7) === 0 ? WOOD_D : WOOD)); for (const s of [1, -1]) for (let z = 24; z <= 35; z++) for (let y = 1; y <= 10 - Math.abs(z - 29.5) * 0.6; y++) g.set(0, s * y, z, y > 8 ? ml : m); g.box(-1, -1, 26, 1, 1, 33, md); g.set(0, 0, 36, ml); break;
    case 'mace': case 'holy': {
      const head = type === 'holy' ? 0xf0e8d0 : m;
      g.box(0, 0, -6, 0, 0, 16, type === 'holy' ? BRASS : WOOD_D); wrap(-6, -1);
      g.ell(0, 0, 19, 2.4, 2.4, 2.6, head);
      for (const [x, y] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) g.box(x, y, 17, x, y, 21, type === 'holy' ? BRASS : ml);
      if (type === 'holy') g.set(0, 0, 23, glow(0xfff0a0));
      break;
    }
    case 'club': for (let z = -4; z <= 22; z++) { const rr = 0.8 + Math.max(0, z) * 0.09; g.disc(0, 0, 0, 0, 0, 0); for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) if (x * x + y * y <= rr * rr + 0.3) g.set(x, y, z, H(x, y, z) < 0.15 ? WOOD_D : WOOD); } for (const [x, y, z] of [[2, 1, 14], [-2, 0, 18], [0, 2, 20]]) g.set(x, y, z, md); break;
    case 'spear': g.box(0, 0, -26, 0, 0, 44, (x, y, z) => (z % 23 === 0 ? WOOD_D : WOOD_L)); wrap(-3, 3); { const BL = [1, 2, 2, 2, 2, 1, 1, 1, 0, 0]; for (let k = 0; k < BL.length; k++) for (let y = -BL[k]; y <= BL[k]; y++) g.set(0, y, 45 + k, y === 0 ? m : ml); g.box(-1, -1, 43, 1, 1, 44, md); } break;
    case 'banner': {
      // a war standard: a long ash pole with a brass cross-bar near the top, a cloth in the army's colours hanging
      // from it (metal names the army: the Kingdom's red with a white cross, the Empire's blue with a gold eagle), a spike
      const emp = metal === 'empire', field = emp ? 0x26306e : 0xa8282a, fieldD = emp ? 0x1a2250 : 0x7a1a1c, mark = emp ? 0xd4a82a : 0xe8e0d0, hem = emp ? 0xb08418 : 0xd8c8a0;
      g.box(0, 0, -26, 0, 0, 62, (x, y, z) => (z % 23 === 0 ? WOOD_D : WOOD_L)); wrap(-3, 3);
      g.box(0, -1, 58, 0, 21, 59, BRASS); g.ell(0, 22, 58.5, 1, 1, 1, BRASS);
      for (let z = 63; z <= 67; z++) g.set(0, 0, z, z > 65 ? ml : m);
      for (let y = 1; y <= 21; y++) {
        const drop = 25 + Math.round(Math.sin(y * 0.5) * 1.5) + (y > 17 ? (y - 17) * 2 : 0); // the cloth's ragged lower edge
        for (let z = 58 - drop; z <= 57; z++) {
          const x = Math.round(Math.sin(y * 0.42 + z * 0.05) * 1.2); // folds
          const ey = y - 11, ez = z - 44;
          const sign = emp ? (Math.abs(ey) <= 1 && Math.abs(ez) <= 6) || (Math.abs(ez - 3) <= 1 && Math.abs(ey) <= 6) || (Math.abs(ez - 3) <= 3 && Math.abs(Math.abs(ey) - 4) <= 1 && ez > 0) : Math.abs(ey) <= 1 || Math.abs(ez) <= 1;
          g.set(x, y, z, z === 58 - drop || y === 21 ? hem : sign ? mark : (y + z) % 7 === 0 ? fieldD : field);
        }
      }
      break;
    }
    case 'halberd': {
      // a pole-axe: the ash shaft along +z, an axe blade on one side near the top, a hook behind it, a spike on top
      g.box(0, 0, -26, 0, 0, 40, (x, y, z) => (z % 23 === 0 ? WOOD_D : WOOD_L)); wrap(-3, 3);
      g.box(-1, -1, 37, 1, 1, 41, md);
      for (let z = 33; z <= 44; z++) { const w = z < 36 ? 3 + (z - 33) : z > 42 ? 6 - (z - 42) * 2 : 6; for (let y = 1; y <= w; y++) g.set(0, -y, z, y >= w - 1 ? ml : y === 1 ? md : m); }
      for (let k = 0; k < 4; k++) g.set(0, 1 + k, 38 + (k >> 1), md);
      for (let z = 42; z <= 52; z++) { const w = z > 49 ? 0 : 1; for (let y = -w; y <= w; y++) g.set(0, y, z, y === 0 ? m : ml); }
      break;
    }
    case 'staff': {
      // upright in the fist: the shaft along y, a head at the top (or somebody's own: render/stavetops.js)
      if (String(metal).startsWith('top:')) { staffTop(g, metal); break; }
      const gold = metal === 'gold';
      g.box(0, -30, 0, 0, 42, 0, (x, y) => (gold ? (y % 9 === 0 ? 0xf8e070 : 0xd4a82a) : y % 13 === 0 ? WOOD_D : WOOD));
      if (gold) {
        // seven golden serpents twist up out of the head, each holding a gem in its jaws
        g.ell(0, 37, 0, 1.4, 2, 1.4, 0xb88a1c); g.ell(0, 40, 0, 1.8, 1.2, 1.8, 0xf2d060);
        const gems = [0xff3a3a, 0x3a8aff, 0x40ff80, 0xffe040, 0xc060ff, 0xf4f4ff, 0xff8a20];
        for (let a = 0; a < 7; a++) {
          const t0 = (a / 7) * TAU; let prev = [0, 40, 0];
          for (let i = 1; i <= 14; i++) {
            const k = i / 14, th = t0 + Math.sin(k * Math.PI * 1.5) * 0.9, rr = 0.8 + Math.sin(k * Math.PI * 0.62) * 5.2, p = [Math.sin(th) * rr, 40 + k * 13, Math.cos(th) * rr];
            g.line(...prev, ...p, (i + a) & 1 ? 0xd4a82a : 0xb08418); prev = p;
          }
          const hx = Math.sin(t0 + Math.sin(Math.PI * 1.5) * 0.9) * 4.3, hz = Math.cos(t0 + Math.sin(Math.PI * 1.5) * 0.9) * 4.3;
          g.ell(hx, 53.5, hz, 0.9, 0.7, 0.9, 0xf2d060);
          g.ell(hx * 0.82, 55, hz * 0.82, 0.8, 0.8, 0.8, glow(gems[a]));
        }
      } else {
        g.line(0, 42, 0, 2, 46, 0, metal === 'dark' ? 0x2a1a30 : WOOD_D); g.line(0, 42, 0, -2, 46, 0, metal === 'dark' ? 0x2a1a30 : WOOD_D);
        g.ell(0, 46, 0, 1.6, 1.6, 1.6, glow(metal === 'dark' ? 0x9a4ae0 : 0x5ab0e0));
      }
      break;
    }
    case 'wand': g.box(0, 0, -5, 0, 0, 12, 0x2a2420); g.set(0, 0, -6, BRASS); wrap(-4, -1); g.set(0, 0, 13, BRASS); g.set(0, 0, 14, glow(0xf0d060)); break;
    case 'katana': {
      // the tsuka: a long hilt bound in black silk over white rayskin, a diamond of white showing between the turns,
      // capped by an iron kashira; a round iron tsuba; a brass habaki; then the curved single-edged blade, its edge
      // down (-y) and its spine curving up toward the point, a pale hamon line along the edge, an angled kissaki
      const silk = 0x16161c, ray = 0xe8e4d8;
      for (let z = -9; z <= 0; z++) for (const [x, y] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) g.set(x, y, z, ((z + (x + y) * 2) & 3) === 0 && x + y !== 0 ? ray : silk);
      g.ell(0, 0, -10.2, 1.1, 1.1, 0.8, md);
      for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) if (x * x + y * y <= 10) g.set(x, y, 1, x * x + y * y >= 7 ? BRASS : 0x2a2a2e);
      g.box(0, -1, 2, 0, 1, 2, BRASS);
      // (built straight, and curved once it is a mesh: curveKatana. Curved voxel by voxel it was a flight of steps.)
      for (let z = 3; z <= KATANA_END; z++) {
        const tip = KATANA_END - z, hi = 1, lo = tip < 3 ? hi - tip : -1; // the kissaki: the edge sweeps up to meet the spine at the point
        for (let y = lo; y <= hi; y++) g.set(0, y, z, y === lo ? ml : y === hi && tip > 0 ? md : m);
      }
      break;
    }
    case 'gun': {
      // a musket: the wrist of the walnut stock in the fist, the butt dropping back behind it with a brass plate, the
      // full-length forestock under an iron barrel held by brass bands, a lock and hammer over the trigger, a trigger
      // guard below, a ramrod under the barrel and a sight at the muzzle
      for (let z = -15; z <= 0; z++) { const drop = Math.round((-z) * 0.18), h = 1 + Math.round((-z) * 0.12); for (let y = -drop - h; y <= 1 - drop; y++) g.set(0, y, z, z <= -14 ? BRASS : (y + z) % 5 === 0 ? WOOD_D : WOOD); if (z > -12) g.set(1, -drop, z, WOOD_D); }
      for (let z = 1; z <= 34; z++) { g.set(0, 1, z, (z % 9 === 0) ? WOOD_D : WOOD); g.set(0, 0, z, z > 30 ? WOOD_D : WOOD_D); }
      for (let z = -1; z <= 44; z++) { g.set(0, 2, z, z >= 43 ? ml : md); g.set(1, 2, z, m); }
      for (const z of [12, 24, 34]) { g.set(0, 3, z, BRASS); g.set(1, 3, z, BRASS); g.set(-1, 2, z, BRASS); g.set(0, 1, z, BRASS); }
      g.box(0, -1, 4, 0, -1, 36, 0x2a2a2a);
      g.box(1, 2, 0, 1, 3, 3, md); g.set(0, 4, 0, md); g.set(0, 4, -1, md); g.set(0, 5, 0, m); // lock plate, hammer
      g.box(0, -2, 1, 0, -2, 4, BRASS); g.set(0, -1, 1, BRASS); g.set(0, -1, 4, BRASS); g.set(0, 0, 2, md); // trigger guard, trigger
      g.set(0, 3, 43, m);
      break;
    }
    case 'pistol': {
      // a flintlock pistol: a curved walnut grip in the fist with a brass butt cap, the barrel above the fist pointing
      // forward, lock and hammer behind it, a small trigger guard
      for (let y = -4; y <= 1; y++) for (let z = -1 + Math.round((-y) * -0.3) - 1; z <= 0 + Math.round((-y) * -0.3); z++) g.set(0, y, z, (y & 1) ? WOOD : WOOD_D);
      g.ell(0, -5, -2.4, 1, 1, 1, BRASS);
      for (let z = -1; z <= 15; z++) { g.set(0, 2, z, z >= 14 ? ml : md); g.set(0, 1, z, z < 10 ? WOOD : md); }
      g.set(0, 3, 14, m); g.set(1, 2, 1, md); g.set(0, 3, 0, md); g.set(0, 4, -1, m); // sight, lock, hammer
      g.box(0, -1, 1, 0, -1, 3, BRASS); g.set(0, 0, 3, BRASS); g.set(0, 0, 2, md);
      break;
    }
    // a Bard's instruments (data/gear.js), held as a weapon: in the fist, the rest along +z, the face or strings to +x.
    // metal names the wood, metal or bone (INSTR_TONE)
    case 'lute': case 'fiddle': {
      const [back, face, edge] = INSTR_TONE[metal] || INSTR_TONE.wood, fid = type === 'fiddle', neck = 0x3a2414;
      g.box(0, 0, -6, 0, 1, -3, 0x1e140c); g.set(1, 0, -5, 0xd8c8a0); g.set(1, 1, -4, 0xd8c8a0); // the pegbox below the fist
      const n1 = fid ? 11 : 13;
      for (let z = -2; z <= n1; z++) { g.set(0, 0, z, neck); g.set(0, 1, z, neck); if (z % 3 === 0) g.set(1, 0, z, 0xc8c0b0); }
      const z0 = n1 + 1, len = fid ? 15 : 21;
      for (let k = 0; k <= len; k++) {
        const t = k / len, z = z0 + k;
        const w = fid ? Math.round(4 + 1.6 * Math.cos(t * Math.PI * 2)) : Math.max(2, Math.round(Math.sin(Math.min(1, t * 0.95 + 0.12) * Math.PI) * 7));
        for (let y = -w; y <= w; y++) {
          const yy = y + 0.5, d = fid ? 1 : Math.round(Math.cos((y / (w + 0.5)) * Math.PI / 2) * 3);
          for (let x = -d; x <= 0; x++) g.set(x, Math.round(yy), z, x === -d ? edge : back);
          g.set(1, Math.round(yy), z, Math.abs(y) === w || k === len ? edge : face);
        }
      }
      const rz = z0 + Math.round(len * (fid ? 0.5 : 0.42));
      if (fid) { g.set(1, -2, rz, 0x1e140c); g.set(1, 3, rz, 0x1e140c); } else for (let y = -1; y <= 2; y++) for (let z = rz - 1; z <= rz + 2; z++) if ((y - 0.5) ** 2 + (z - rz - 0.5) ** 2 <= 2.6) g.set(1, y, z, 0x2a1a0c);
      for (let z = -2; z <= z0 + len - 3; z++) g.set(2, 0, z, 0xe0d8c0); // the strings, over the face to the bridge
      g.box(2, -2, z0 + len - 2, 2, 3, z0 + len - 2, 0x1e140c);
      break;
    }
    case 'flute': {
      const [, c, l] = INSTR_TONE[metal] || INSTR_TONE.silver;
      for (let z = -8; z <= 28; z++) { g.set(0, 0, z, c); g.set(0, 1, z, (z & 3) === 0 ? l : c); }
      for (const z of [6, 9, 12, 15, 18, 21]) g.set(1, 0, z, 0x1a1a1e);
      g.set(1, 0, 25, 0x1a1a1e); g.box(-1, 0, 27, 1, 1, 28, l);
      break;
    }
    case 'pipes': {
      const [d, c] = INSTR_TONE[metal] || INSTR_TONE.reed;
      for (let i = 0; i < 7; i++) { const y = i - 3, top = 18 - Math.round(i * 1.7); for (let z = -2; z <= top; z++) g.set(0, y, z, z === top ? d : c); g.set(1, y, top, 0x1a140c); }
      g.box(1, -4, 2, 1, 4, 3, LEATHER); g.box(-1, -4, 2, -1, 4, 3, LEATHER);
      break;
    }
    case 'tambourine': case 'drum': case 'wardrum': {
      // a hoop or a drum's shell around (y, z), the grip at the rim; a drum is deep, its heads at either side
      const [shell, head, rim] = INSTR_TONE[metal] || INSTR_TONE.wood, war = type === 'wardrum', drum = type !== 'tambourine', R = war ? 9 : drum ? 6.5 : 6, cz = R + 1, depth = war ? 5 : drum ? 3 : 1;
      for (let y = -10; y <= 10; y++) for (let z = 0; z <= cz + 10; z++) {
        const r = Math.hypot(y, z - cz);
        if (r > R + 0.5) continue;
        const ring = r > R - 0.9;
        for (let x = -depth; x <= depth; x++) {
          if (ring) g.set(x, y, z, drum && ((y + z + x) & 3) === 0 ? 0xd8c8a0 : shell);
          else if (Math.abs(x) === depth || !drum && x === 0) g.set(x, y, z, H(x, y, z) < 0.2 ? rim : head);
        }
      }
      if (!drum) for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + 0.5; g.set(0, Math.round(Math.sin(a) * R), Math.round(cz + Math.cos(a) * R), BRASS); g.set(2, Math.round(Math.sin(a) * R), Math.round(cz + Math.cos(a) * R), BRASS); }
      if (drum) g.box(0, 0, -3, 0, 0, 0, LEATHER_D); // the strap it hangs from
      break;
    }
    case 'lyre': {
      const [frame, box, str] = INSTR_TONE[metal] || INSTR_TONE.wood;
      g.box(-1, -4, -1, 1, 4, 4, box);
      for (const s of [-1, 1]) for (let z = 4; z <= 20; z++) { const t = (z - 4) / 16, y = s * (4 + Math.round(Math.sin(t * Math.PI) * 2.5)); g.set(0, y, z, frame); g.set(-1, y, z, frame); }
      g.box(0, -5, 19, 0, 5, 20, frame); g.set(0, -6, 21, frame); g.set(0, 6, 21, frame);
      for (let y = -3; y <= 3; y += 2) for (let z = 5; z <= 18; z++) g.set(1, y, z, str);
      break;
    }
    case 'harp': {
      const [frame, box, str] = INSTR_TONE[metal] || INSTR_TONE.wood;
      for (let z = -2; z <= 30; z++) { g.set(0, 0, z, frame); g.set(-1, 0, z, frame); }       // the pillar, in the fist
      const neck = (y) => 30 - Math.round(y * 0.45 + Math.sin((y / 15) * Math.PI) * 2);   // the neck, curving down from the pillar's head
      for (let y = 0; y <= 15; y++) { g.set(0, y, neck(y), frame); g.set(0, y, neck(y) + 1, frame); }
      for (let k = 0; k <= 26; k++) { const y = 2 + Math.round(k * 13 / 26), z = 1 + k; for (let x = -2; x <= 1; x++) g.set(x, y, z, x === -2 ? frame : box); } // the soundbox
      for (let y = 4; y <= 14; y += 2) { const zb = 1 + Math.round((y - 2) * 26 / 13) + 1, zt = neck(y) - 1; for (let z = zb; z <= zt; z++) g.set(0, y, z, str); }
      break;
    }
    case 'bow': for (let y = -22; y <= 22; y++) { const z = Math.round(Math.pow(Math.abs(y) / 22, 2) * -5) + 3; g.set(0, y, z, Math.abs(y) < 3 ? grip : WOOD); if (Math.abs(y) > 18) g.set(0, y, z - 1, WOOD_D); } g.box(0, -21, -2, 0, 21, -2, 0xe8e0c8); break;
    default: if (NEW_ARMS.has(type)) newArm(g, type, metal, [md, m, ml], [WOOD_D, WOOD], [grip, gripL]); else if (GUN_ARMS.has(type)) gunArm(g, type, metal, [md, m, ml]); break;
  }
  return g;
}
// Knuckle-dusters: a metal ring round the fingers where the fist strikes (the fist's end, -y from the grip),
// its bar standing out across the front.
function knuckleGrid(metal) {
  const g = new VX.Grid(); g.jit = 0.03;
  const [md, m, ml] = METAL[metal] || METAL.iron;
  for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (Math.abs(x) === 2 || Math.abs(z) === 2) g.set(x, -3, z, Math.abs(z) === 2 && z > 0 ? ml : md);
  for (let x = -2; x <= 2; x++) g.set(x, -4, 2, x & 1 ? ml : m);
  return g;
}
const KATANA_END = 40;
// The sweep of a katana's blade, one smooth line from the guard to the point.
function curveKatana(G) {
  const P = G.lit.attributes.position;
  for (let i = 0; i < P.count; i++) { const k = Math.max(0, P.getZ(i) / S - 3) / (KATANA_END - 3); P.setY(i, P.getY(i) + k * k * 3.4 * S); }
  P.needsUpdate = true; G.lit.computeBoundingBox(); G.lit.computeBoundingSphere();
  return G;
}
const plainWeapon = (kind, metal) => cachedGeo('w:' + kind + ':' + metal, () => { const G = VX.meshGrid(weaponGrid(kind, metal || 'iron'), S, {}); return kind === 'katana' ? curveKatana(G) : G; });
function shieldGrid(kind, col) {
  const g = new VX.Grid(); g.jit = 0.04;
  if (kind === 'tower') {
    for (let y = -18; y <= 20; y++) for (let z = -8; z <= 8; z++) { const edge = Math.abs(z) === 8 || y === -18 || y === 20; g.set(3, y, z, edge ? 0x5a5a62 : 0x2a2630); if (!edge && Math.abs(z) <= 1 && y > -10 && y < 14) g.set(4, y, z, 0x8a1a1a); if (!edge && Math.abs(y - 6) <= 1 && Math.abs(z) < 6) g.set(4, y, z, 0x8a1a1a); }
  } else if (kind === 'heater') {
    for (let y = -14; y <= 9; y++) { const w = y > 0 ? 8 : Math.round(8 * Math.sqrt(Math.max(0, 1 - ((y) / 15) ** 2))); for (let z = -w; z <= w; z++) { const edge = Math.abs(z) === w || y === 9; g.set(3, y, z, edge ? 0xc0c4cc : (Math.abs(z) <= 1 || Math.abs(y + 2) <= 1 ? 0xe8e0c8 : col)); } }
  } else {
    // a round shield of planks with an iron rim and boss
    for (let y = -9; y <= 9; y++) for (let z = -9; z <= 9; z++) { const d = Math.hypot(y, z); if (d > 9.4) continue; g.set(3, y, z, d > 8.4 ? IRON : ((z + 20) % 4 === 0 ? WOOD_D : (H(3, y, z) < 0.12 ? WOOD : WOOD_L))); }
    g.ell(4, 0, 0, 1, 2, 2, STEEL);
  }
  g.box(1, -2, 0, 2, 2, 0, LEATHER_D);
  return g;
}

// ------------------------------------------------------------------------------------------ meshes
let glowMatShared = null;
const meshOf = (G, mat) => { const grp = new THREE.Group(); if (G.lit) grp.add(new THREE.Mesh(G.lit, mat)); if (G.glow) grp.add(new THREE.Mesh(G.glow, glowMatShared || (glowMatShared = new THREE.MeshBasicMaterial({ vertexColors: true })))); return grp; };
const CACHE = new Map(), MAX = 90;
// merge: join same-coloured faces into larger quads (about half the triangles; the per-voxel shade jitter goes)
export const FOLK_OPTS = { merge: true };
const meshOpts = () => (FOLK_OPTS.merge ? { merge: true, jitter: 0 } : {});
function cachedGeo(key, fn) {
  let v = CACHE.get(key);
  if (v) { CACHE.delete(key); CACHE.set(key, v); return v; }
  v = fn(); CACHE.set(key, v);
  while (CACHE.size > MAX) { const [k, old] = CACHE.entries().next().value; CACHE.delete(k); for (const p of [...Object.values(old.parts || {}), ...Object.values(old.worn || {})]) { p.lit?.dispose(); p.glow?.dispose(); } }
  return v;
}

// Settings → Colours switched (vox.js LOOK): forget every cached mesh so the next build uses the new shading. Models that
// are showing keep theirs until rebuilt (Game.applySettings rebuilds them).
export function clearFolkCache() { CACHE.clear(); }

// the lowest row of the left fist (where the grip goes), and the finished, meshed model
function handLow(M, r) { let lowY = 99; M.parts.fArmL.grid.each((x, y) => { if (y < lowY && Math.abs(x - r.armX) <= 1) lowY = y; }); return lowY; }
function finish(M, r, lowY, extras, own) {
  let topY = 0; for (const n of ['head', 'hat']) if (M.parts[n]) M.parts[n].grid.each((x, y) => { if (y > topY) topY = y; });
  return { ...meshModel(M, own), r: { Hp: r.Hp, E: r.E, Wr: r.Wr, B: r.B, HR: r.HR, W: r.W, armX: r.armX, dC: r.b.dC, big: r.kind === 'big' || r.kind === 'bigwoman', skirt: r.skirtK || null, top: (topY + 1) * S }, hand: lowY + 2.2, extras };
}

const sigGeo = (id) => cachedGeo('w:sig:' + id, () => VX.meshGrid(signatureGrid(id), S / (SIGNATURE[id].fine || 1), {}));
// a signature weapon's mesh for the classic blocky people (models.js), at this builder's voxel size
export function signatureMesh(id, mat) { const m = meshOf(sigGeo(id), mat); m.userData.wfx = 'main'; return m; }

// any weapon for one of the articulated figures (render/hellsing.js), at the size the folk hold it
export function heldMesh(kind, metal, sig, mat) { const m = meshOf(SIGNATURE[sig] ? sigGeo(sig) : plainWeapon(kind, metal), mat); m.userData.wfx = 'main'; return m; }

// The model, ready for models.js: { root, rig, height, extras }.
export function buildFolk(sp, R) {
  const key = JSON.stringify(sp) + (FOLK_OPTS.merge ? ':m' : '');
  const D = describe(sp, R);
  const data = cachedGeo('f:' + key, () => {
    const A = dressFolk(sp, R, D);
    // a ghost is seen through, but what it wears and carries is not: the voxels of its own body (those that take the colour
    // of its skin or hair) are marked so they mesh apart from its clothes, armour, crown and chains
    const out = finish(A.M, A.r, A.lowY, A.extras, R.ghost && !A.canon ? ghostVoxels(sp, R, A) : null);
    if (A.off) reseatHead(out, A.r, A.off, A.r.HR);
    return out;
  });
  return { data, ...heldGeos(sp), scale: D.scale };
}

// A plain figure dressed as sp, for a picture of one thing it wears (render/gearpic.js): the parts still in voxels, so
// the picture can keep only what it wants, and then their meshes (M: the model, r: its measures).
export function dressedFigure(sp, R) { const A = dressFolk(sp, R, describe(sp, R)); return { M: A.M, r: A.r }; }

// What a person carries, meshed (cached): the weapon, a second one in the off hand, a shield (or Trap Trick's umbrella),
// knuckles. Shared by the townsfolk builder and Trap Trick's own model (rigTrapTrick).
export function heldGeos(sp) {
  // a Legend, Divine or World weapon has a model of its own (render/signature.js), held the way its base type is
  const weapon = sp.weapon && sp.weapon !== 'none' && sp.weapon !== 'fist' ? (SIGNATURE[sp.sig] ? sigGeo(sp.sig) : plainWeapon(sp.weapon === 'twin' ? 'greatsword' : sp.weapon === 'twin_dagger' ? 'dagger' : sp.weapon, sp.metal)) : null;
  const shieldKind = sp.shield === 'tower' || sp.shield === 'umbrella' ? sp.shield : sp.shield ? ((ARMOR_ALIAS[sp.armor] || sp.armor) === 'plate' ? 'heater' : 'round') : null;
  // (Trap Trick's umbrella, furled, is carried in the off hand like a cane: render/guardians.js umbrellaGrid)
  // (the Magic Armor's own shields: render/greyvox.js)
  // (a Legend or World shield has a model of its own: render/legend_shields.js)
  const shield = SIGNATURE[sp.shield]?.shield ? sigGeo(sp.shield) : GREY_SHIELDS.has(sp.shield) ? cachedGeo('s:' + sp.shield, () => VX.meshGrid(greyShield(sp.shield), S, {})) : shieldKind ? cachedGeo('s:' + shieldKind + ':' + (sp.cape ?? 0x2a4a8a), () => VX.meshGrid(shieldKind === 'umbrella' ? umbrellaGrid() : shieldGrid(shieldKind, sp.cape ?? 0x2a4a8a), S, {})) : null;
  // knuckles (or wraps) on both fists; a Legend or World pair has a model of its own
  const fistSig = (sp.weapon === 'fist' || sp.weapon === 'none') && SIGNATURE[sp.sig];
  const knuckles = fistSig ? sigGeo(sp.sig) : sp.weapon === 'fist' ? cachedGeo('k:' + (sp.metal || 'iron'), () => VX.meshGrid(knuckleGrid(sp.metal || 'iron'), S, {})) : null;
  // a second weapon of its own in the off hand (Two-Weapon Fighting); a pair (Momon's swords) is the same one twice
  const offGeo = sp.offWeapon ? (SIGNATURE[sp.offSig] ? sigGeo(sp.offSig) : plainWeapon(sp.offWeapon, sp.offMetal || 'iron')) : null;
  // a shield on each arm (Nazami Enec, render/models.js nazami): the right one the same as the left
  return { weapon, offGeo, shield, sigShield: !!SIGNATURE[sp.shield]?.shield, shieldR: sp.shieldR && shield ? shield : null, knuckles, twin: sp.weapon === 'twin' || sp.weapon === 'fans' || sp.weapon === 'twin_dagger' || !!offGeo, bow: sp.weapon === 'bow' };
}

// A ghost's own voxels, part by part (Sets of grid keys): built a second time with its skin and hair in other colours,
// whatever changed is body (skin, hair, the wisp, a blush, a shadow of skin); whatever stayed is worn or carried.
const probeCol = (c) => { const v = ((c ?? 0x808080) + 0x2b4b3b) & 0xffffff; return v > 0xff && v !== c ? v : 0x6a4b8b; };
function ghostVoxels(sp, R, A) {
  const sp2 = { ...sp, skin: probeCol(A.r.skin), hair: probeCol(A.r.hairC ?? sp.hair) };
  const B = dressFolk(sp2, R, describe(sp2, R)), own = {};
  for (const [n, P] of Object.entries(A.M.parts)) {
    const other = B.M.parts[n]?.grid.m, set = new Set();
    for (const [k, v] of P.grid.m) if (!other || other.get(k) !== v) set.add(k);
    if (set.size) own[n] = set;
  }
  return own;
}

// Everything a person is drawn with, before meshing: the parts, the frame, what hangs off it.
function dressFolk(sp, R, D) {
  const M = PEOPLE.build(D.L), r = M.raw, race = sp.race || 'human', skin = r.skin;
  if (D.armor === 'canon') { const lowY = handLow(M, r), extras = CANON[sp.canon].dress(M, r, sp) || []; return { M, r, lowY, extras, canon: true }; }
  // armour
  const plate = D.armor === 'plate' || D.armor === 'darkplate';
  if (D.armor === 'chain') mailCoat(M, r);
  if (plate) plateArmour(M, r, D.col, D.trim, D.armor === 'darkplate');
  if (D.armor === 'leather') leatherArmour(M, r, D.col);
  if (D.armor === 'hide') hideArmour(M, r, D.col);
  if (D.armor === 'priest') { const tor = M.parts.torso.grid, y = Math.round((r.Wt + r.topRow) / 2), z = r.frontOf(tor, 0, y); if (z != null) { for (let k = -3; k <= 3; k++) tor.set(0, y + k, z + 1, BRASS); for (let k = -2; k <= 2; k++) tor.set(k, y + 1, z + 1, BRASS); } }
  if (D.armor === 'gi') for (const n of ['L', 'R']) M.parts['fArm' + n].grid.disc((n === 'L' ? 1 : -1) * r.armX, 0, r.b.foR + 0.3, r.Wr + 0.5, r.Wr + 3, 0xe8e0d0);
  // race
  if (race === 'skeleton') { if (!D.L.dress && !plate && D.armor !== 'chain' && D.armor !== 'leather') bones(M, r, skin); else for (const n of ['L', 'R']) { const fa = M.parts['fArm' + n].grid, ax = (n === 'L' ? 1 : -1) * r.armX; carve(fa, (x, y) => y < r.Wr && Math.abs(x - ax) <= 1 && ((y + 9) & 1) && H(x, y, 0) < 0.6); } }
  const eyes = sp.eyes ?? R.eyes;
  if (race === 'skeleton' && !['greathelm', 'horned', 'momon', 'hood', 'cowl'].includes(sp.helm)) skull(M, r, skin, eyes || 0xff4030);
  if (race === 'skeleton' && ['cracked', 'mossy', 'charred'].includes(sp.wear)) boneWear(M, r, sp.wear, skin);
  if (race === 'lizardman') { reptileHead(M, r, skin, eyes, sp.crest); scales(M, r, skin); }
  if (R.insect) { insectHead(M, r, skin, eyes || 0x30ff90, sp.antennae); scales(M, r, skin); }
  if (R.blank) blankFace(M, r, skin, sp.face === 'smooth', womansHair(sp, R));
  if (R.tentacles) tentacleHead(M, r, skin, eyes || 0xf4f0e8, sp.feelers);
  if (R.bull) { bullHead(M, r, skin, eyes || 0x3a1a10, sp.feature ?? R.horn, sp.ring, sp.sex === 'f'); furCoat(M, r, skin); }
  if (R.troll) { trollFace(M, r, skin, sp.nose, !!sp.warts); trollHide(M, r); }
  if (R.cat) { catHead(M, r, skin, eyes || 0xe8c020, sp.beast, sp.feature ?? R.mane, sp.sex === 'f'); catBody(M, r, sp.beast, sp.feature ?? R.mane); }
  if (R.goat) { goatHead(M, r, skin, eyes || 0xd8a020, sp.feature ?? R.horn, sp.horns, sp.sex === 'f' ? (sp.tuft === 'goatee' ? null : sp.tuft === 'long' ? 'long' : 'none') : sp.tuft === 'goatee' ? null : sp.tuft); furCoat(M, r, skin); }
  if (R.bird) { birdHead(M, r, skin, eyes || 0xe8c020, sp.feature ?? R.beak, sp.crest); feathers(M, r); talons(M, r, sp.feature ?? R.beak); }
  if (R.serpent) serpentBody(M, r, sp.feature ?? R.coil, sp.pattern);
  if (R.giant) frostRime(M, r, sp.rime);
  if (R.mole) { moleHead(M, r, skin, eyes || 0x1a1a10); furCoat(M, r, skin); digClaws(M, r, sp.feature ?? R.claw); if (sp.ore != null) oreSheen(M, r, sp.ore, skin); }
  if (R.zern) { zernHead(M, r, skin, eyes || 0xe04030, sp.antennae); scales(M, r, skin); wingCases(M, r, sp.feature ?? R.shell); }
  if (R.slime) { slimeGel(M, r, skin); if (sp.core) slimeCore(M, r, sp.core); }
  if (sp.headShape === 'dog') dogHead(M, r, skin, eyes || 0x2a1a12);
  if (sp.headShape === 'mushroom') mushroomHead(M, r, sp.feature ?? 0x8a3a2c, skin, eyes || 0x1a1410);
  if (plainFace(race, R) && !sp.headShape) faceMarks(M, r, sp);
  if (sp.glasses) spectacles(M, r, sp.glasses);
  if (R.construct) { constructFace(M, r, skin, eyes || 0x40e0ff, womansHair(sp, R), sp.sex === 'f'); seams(M, r, sp.joints ?? shade(skin, 0.7)); }
  if (race === 'goblin') goblinEars(M, r, skin, sp.ears);
  if (R.tusks) tusks(M, r, sp.tusks);
  if (race === 'vampire' || race === 'dhampir' || R.wolf) fangs(M, r, sp.fangs === 'long');
  if (R.scaled) { dragonScales(M, r, sp.feature ?? R.scaled); if (sp.horns === 'swept' || sp.horns === 'crown') dragonHorns(M, r, sp.horns, sp.feature ?? R.scaled); }
  const collarW = R.collar && !CLOSED_HELMS.includes(sp.helm) ? dullahanCollar(M, r, sp.feature ?? R.collar) : 0;
  if (R.brow) ogreBrow(M, r, skin);
  if (R.zombie) { zombieRot(M, r); if (sp.stitches) zombieStitches(M, r); }
  if (sp.veins != null) deathVeins(M, r, sp.veins);
  const wisp = R.ghost && ghostWisp(M, r, sp.skin ?? skin, sp.wisp);
  const extras = [];
  if (R.tail) { tail(M, r, sp.tailCol ?? skin, race === 'demon' && sp.tailCol == null ? 0x2a2020 : null); extras.push('tail'); }
  if (!R.bird && (R.wings || sp.wings)) extras.push(...wings(M, r, sp.wings || R.wings, race === 'demon', R.halo ? Math.max(1, Math.min(3, sp.wingPairs || 1)) : 1, false, sp.wingTips ?? null));
  if (R.wolf) { furTail(M, r, sp.tailCol ?? D.L.hair); extras.push('tail'); }
  if (R.bull) { cowTail(M, r, skin); extras.push('tail'); }
  if (R.cat) { catTail(M, r, skin, sp.beast, sp.feature ?? R.mane); extras.push('tail'); }
  if (R.goat) { shortTail(M, r, skin); extras.push('tail'); }
  if (R.bird) extras.push(...wings(M, r, sp.wings ?? skin, false, 1));
  if (R.hipWings) extras.push(...wings(M, r, sp.wings ?? R.hipWings, false, 1, true));
  if (wisp) extras.push('tail');
  if (R.serpent) extras.push('tail');
  // headgear
  if (sp.helm === 'greathelm' || sp.helm === 'horned' || sp.helm === 'momon') closedHelm(M, r, sp.helm, sp.helmCol != null ? sp.helmCol : sp.helm === 'greathelm' ? (plate ? tint(D.col, 0.05) : 0xa8aeb6) : sp.helm === 'horned' ? 0x1e1c24 : 0x1a1820, sp.helm === 'greathelm' && sp.cape && !sp.sets?.head ? sp.cape : null, race === 'skeleton' || R.zombie ? (R.eyes || 0xff4030) : null);
  if (sp.helm === 'hood' || sp.helm === 'cowl') hood(M, r, sp.helmCol ?? sp.armorCol ?? 0x3a3428, sp.helm === 'cowl', R.eyes, !sp.shadowFace);
  if (sp.helm === 'crown') crown(M, r);
  if (sp.helm === 'maid') maidCap(M, r);
  if (sp.helm === 'mask') mask(M, r);
  if (sp.faceMask) faceMask(M, r, sp.faceMask);
  if (R.halo && !sp.noHalo) halo(M, r, R.halo === 'cracked');
  if (sp.regalia) { ainzRegalia(M, r, D.col, sp.helm === 'mask'); extras.push('cape'); }
  else if (sp.cape && !D.L.tabard) { longCape(M, r, sp.cape, D.armor === 'robe' || D.armor === 'priest'); extras.push('cape'); }
  if (sp.sets) wearSets(M, r, sp, extras); // the armour sets (data/sets.js)
  if (sp.worn) wearOwn(M, r, sp, extras); // what is theirs alone: a hat, a shawl, a lantern (render/worn.js)
  const off = collarW && headOff(sp) ? sp.head : null;
  if (off) detachHead(M, r, off, collarW);
  const lowY = handLow(M, r);
  if (sp.evo && BODIES[sp.evo]) evolveFolk(M, r, sp, bodyFor(sp.evo, sp.element), extras);
  return { M, r, lowY, extras, off };
}

// Groups nested like a model's parts, each joint at its pivot, from meshed parts (data: { parts, order, pivots }).
export function assemble(data, mat, wornMat = mat) {
  const frames = {}, joints = {}, root = new THREE.Group();
  for (const name of data.order) {
    const frame = new THREE.Group(), joint = new THREE.Group();
    frame.add(joint);
    const G = data.parts[name], W = data.worn?.[name];
    if (W) joint.add(meshOf(W, wornMat)); // (a ghost's clothes: solid, drawn before the body seen through)
    if (G) joint.add(meshOf(G, mat));
    frames[name] = frame; joints[name] = joint;
  }
  for (const name of data.order) {
    const [pv, parent, yaw] = data.pivots[name], Q = parent ? data.pivots[parent] : null, pp = Q ? Q[0] : [0, 0, 0], py = Q ? Q[2] : 0;
    const dx = pv[0] - pp[0], dy = pv[1] - pp[1], dz = pv[2] - pp[2], c = Math.cos(-py), sn = Math.sin(-py);
    frames[name].position.set((dx * c + dz * sn) * S, dy * S, (-dx * sn + dz * c) * S);
    frames[name].rotation.y = yaw - py;
    (parent ? joints[parent] : root).add(frames[name]);
  }
  return { root, frames, joints };
}
// Mesh every part of a VX.Model (in its own frame, re-based on its pivot).
// With `own` (a ghost's, from ghostVoxels), each part is meshed twice: its own voxels in `parts`, and what it wears in
// `worn` (drawn with a solid material). Shading looks at both halves, so it falls just as on one mesh; where body meets
// cloth only the cloth's face is drawn.
export function meshModel(M, own) {
  const parts = {}, worn = own ? {} : null;
  for (const name of M.order) {
    const P = M.parts[name], o = { offset: P.pivot, yaw: P.yaw, ...meshOpts() };
    if (!P.grid.size) continue;
    const mine = own?.[name];
    if (!own || !mine) { (own ? worn : parts)[name] = VX.meshGrid(P.grid, S, o); continue; }
    const body = new VX.Grid(), cloth = new VX.Grid();
    for (const g of [body, cloth]) for (const k of ['jit', 'tex', 'merge', 'flat']) if (P.grid[k] !== undefined) g[k] = P.grid[k];
    for (const [k, v] of P.grid.m) (mine.has(k) ? body : cloth).m.set(k, v);
    const solid = (x, y, z) => P.grid.has(x, y, z);
    body.inside = (x, y, z) => cloth.has(x, y, z);
    if (body.size) parts[name] = VX.meshGrid(body, S, { ...o, solid });
    if (cloth.size) worn[name] = VX.meshGrid(cloth, S, { ...o, solid });
  }
  return { parts, ...(worn ? { worn } : {}), order: M.order.slice(), pivots: Object.fromEntries(M.order.map((n) => [n, [M.parts[n].pivot, M.parts[n].parent, M.parts[n].yaw]])) };
}
// beasts.js shares the cache and the merge setting
export { cachedGeo, FOLK_OPTS as BEAST_OPTS };

// The rig, from cached geometry: groups nested like the parts, each joint at its pivot.
// `worn`: the material for what is worn and carried (a ghost's is solid while its body is seen through).
export function rigFolk(built, mat, worn = mat) {
  const { data } = built;
  const { root, frames, joints } = assemble(data, mat, worn);
  // the hands: where the fist closes, at the bottom of each forearm
  const hand = (n) => { const g = new THREE.Group(); g.position.set(0, (data.hand - data.r.E) * S, 0.4 * S); joints['fArm' + n].add(g); return g; };
  const handR = hand('R'), handL = hand('L');
  let weapon = null;
  if (built.weapon) {
    weapon = meshOf(built.weapon, worn); weapon.userData.wfx = 'main'; // (render/weaponfx.js finds the blade by this)
    (built.bow ? handL : handR).add(weapon);
    if (built.twin) { const o = meshOf(built.offGeo || built.weapon, worn); o.userData.wfx = 'off'; handL.add(o); }
  }
  if (built.shield) { const o = meshOf(built.shield, worn); if (built.sigShield) o.userData.wfx = 'off'; handL.add(o); }
  if (built.shieldR) { const r = meshOf(built.shieldR, worn); r.rotation.y = Math.PI; handR.add(r); }
  if (built.knuckles) { // (tagged for render/weaponfx.js: the fist is the working end)
    const r = meshOf(built.knuckles, worn), l = meshOf(built.knuckles, worn);
    r.userData.wfx = 'main'; l.userData.wfx = 'off'; r.userData.fist = l.userData.fist = true;
    handR.add(r); handL.add(l);
  }
  return { root, frames, joints, handR, handL, weapon: built.bow ? null : weapon };
}

// ------------------------------------------------------------------------------------------ Trap Trick's own model
// Her model from her own game (render/traptrick.js, the same 2.4 cm voxels as everyone here): every part, and every face and
// hand shape, meshed once and cached like the rest.
function trapTrickGeo() {
  return cachedGeo('tt:own' + (FOLK_OPTS.merge ? ':m' : ''), () => {
    const { model: M, meta } = TRAPTRICK.build();
    const out = meshModel(M), variants = {}, defaults = {};
    for (const name of M.order) {
      const P = M.parts[name];
      for (const v in P.variants) (variants[name] || (variants[name] = {}))[v] = VX.meshGrid(P.variants[v], S, { offset: P.pivot, yaw: P.yaw, ...meshOpts() });
      if (P.o.defaultVariant) defaults[name] = P.o.defaultVariant;
    }
    return { ...out, variants, defaults, meta };
  });
}
// Her rig: her own joints (hips, spine, chest, neck, head, hat, arms, hands, legs, twelve skirt panels, ringlets, the back
// bow's tails, the cards that dangle), her faces and hand shapes to swap, and fists that hold what she carries.
export function rigTrapTrick(sp, mat) {
  const data = trapTrickGeo(), held = heldGeos(sp);
  const { root, frames, joints } = assemble(data, mat);
  const variants = {}, active = {};
  for (const name in data.variants) for (const v in data.variants[name]) {
    const m = meshOf(data.variants[name][v], mat); m.visible = false; joints[name].add(m);
    (variants[name] || (variants[name] = {}))[v] = m;
  }
  const setVariant = (name, v) => { const V = variants[name]; if (!V?.[v] || active[name] === v) return; for (const k in V) V[k].visible = k === v; active[name] = v; };
  for (const name in data.defaults) setVariant(name, data.defaults[name]);
  if (joints.crown) joints.crown.visible = false; // the top of her hair: it shows only with her hat off
  // the fists close on a point two voxels below the wrist (her game's grip socket)
  const at = (n) => { const g = new THREE.Group(), q = data.meta.sockets['grip' + n].at; g.position.set(q[0] * S, q[1] * S, q[2] * S); joints['hand' + n].add(g); return g; };
  const handR = at('R'), handL = at('L');
  let weapon = null;
  if (held.weapon) {
    weapon = meshOf(held.weapon, mat); weapon.userData.wfx = 'main';
    (held.bow ? handL : handR).add(weapon);
    if (held.twin) { const o = meshOf(held.offGeo || held.weapon, mat); o.userData.wfx = 'off'; handL.add(o); }
  }
  if (held.shield) { const o = meshOf(held.shield, mat); if (held.sigShield) o.userData.wfx = 'off'; handL.add(o); }
  if (held.shieldR) { const r = meshOf(held.shieldR, mat); r.rotation.y = Math.PI; handR.add(r); }
  if (held.knuckles) { const r = meshOf(held.knuckles, mat), l = meshOf(held.knuckles, mat); r.userData.wfx = 'main'; l.userData.wfx = 'off'; r.userData.fist = l.userData.fist = true; handR.add(r); handL.add(l); }
  return { root, frames, joints, handR, handL, weapon: held.bow ? null : weapon, setVariant, active, meta: data.meta, held };
}

export const FOLK_S = S;
export const FOLK_OLD = OLD;
