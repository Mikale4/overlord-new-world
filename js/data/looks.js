// Appearance: every choice the creation screens offer (character creation, the people you make, a follower's new
// look), and a random look that uses all of them. Every option is drawn by the renderer (render/folk.js and
// render/people.js); tests/looks.test.mjs builds a figure with and without each one and checks that it changes.
import { RACE_LOOK } from '../render/models.js';
import { HAIR_STYLES, HAIR_NAME, HEIGHTS, BUILDS, BEARDS, PAINTS, METALS_WORN, plainFace, smallFolk } from '../render/folk.js';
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
  vampire: [0xf4ece8, 0xe0d4d0, 0xc8b8b8],
  skeleton: [0xeae4d4, 0xc8bca0, 0x9a9488],
  zombie: [0x6a7a5a, 0x9a8a78, 0x7a7a8a],
  demon: [0xc84a2a, 0x2a2a3a, 0x8a5a7a],
  angel: [0xfaf2e8, 0xe8c8a8, 0xc8a080],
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
};
export const HAIR_COLOURS = [0x1a1a1a, 0x2a1a10, 0x5a3a1a, 0x84492a, 0x9a3a1a, 0xc8642a, 0x8a6a3a, 0xc8a050, 0xe8d8a0, 0xf0ece0, 0x9c9ca6, 0xe8e6ea, 0x2a3a6a, 0x5a3a7a];
export const EYE_COLOURS = [0x4568b4, 0x6e4628, 0x3f7c4e, 0x8c6c2c, 0x7a8090, 0xc89a2a, 0xd0102a, 0x7a4ab0, 0x60a0ff, 0x30c0a0];
export const BEARD_NAME = { none: 'None', stubble: 'Stubble', moustache: 'Moustache', goatee: 'Goatee', short: 'Beard', long: 'Long beard' };
export const BUILD_NAME = { slim: 'Slim', average: 'Average', stocky: 'Stocky', heavy: 'Heavy' };
export const SCAR_NAME = { eye: 'Over an eye', cheek: 'On the cheek' };
export const GLASSES = [0xc8a24a, 0x70767f];
// a race's own features (render/folk.js reads these off the look)
const DEMON_TAILS = [0x2a2020, 0x8a1a1a, 0xd8d0c0];
const ANGEL_WINGS = [0xf4f4ff, 0xf0e0a0, 0xa8a8b0, 0x2a2a30];
const WOLF_TAILS = [0x6a6a70, 0x3a3030, 0xc8b8a0, 0xe8e4dc, 0x8a5a3a];
// the race's own colour in look.feature: a dragonoid's scales, a dullahan's collar, a minotaur's horns
export const FEATURE = {
  dragonoid: { label: 'Scales', values: [0x3a6a5a, 0x8a2a1a, 0x2a3a6a, 0xc8a24a, 0x1a1a1e, 0xe8e6ea] },
  dullahan: { label: 'Collar', values: [0x1a1a1e, 0xf4f2ee, 0x8a1a2a, 0x2a3a6a, 0xc8a24a] },
  minotaur: { label: 'Horns', values: [0xe8e0c8, 0x3a3a3a, 0x8a7a5a, 0x6a5a4a] },
};
const featureDefault = (race) => { const R = RACE_LOOK[race] || {}; return R.scaled ?? R.collar ?? R.horn ?? null; };

export const skinsFor = (race) => [...new Set([...(RACE_LOOK[race] || RACE_LOOK.human).skins, ...(EXTRA_SKINS[race] || [])])];
export const hairsFor = (race) => [...new Set([...((RACE_LOOK[race] || RACE_LOOK.human).hairs || []), ...HAIR_COLOURS])];
const choice = (key, label, values, group) => ({ key, label, kind: 'choice', values, group });
const swatch = (key, label, values, group, none) => ({ key, label, kind: 'swatch', values, group, none });

// The rows of the appearance designer for a race and sex: [{key, label, kind: 'swatch'|'choice', values, group, none}].
// A choice's values are [value, name]; a swatch's are colours; `none` names the empty choice ('None', 'Same').
export function lookOptions(race, sex) {
  const R = RACE_LOOK[race] || RACE_LOOK.human, fem = sex === 'f', face = plainFace(race, R), styles = HAIR_STYLES[fem ? 'f' : 'm'];
  const rows = [swatch('skin', R.bones ? 'Bone' : R.construct ? 'Plating' : R.insect || race === 'lizardman' ? 'Scales' : R.bull ? 'Hide' : R.slime ? 'Gel' : 'Skin', skinsFor(race), 'Body')];
  if (!smallFolk(race)) rows.push(choice('height', 'Height', HEIGHTS, 'Body'));
  rows.push(choice('build', 'Build', Object.entries(BUILD_NAME), 'Body'));
  if (!R.noHair && race !== 'skeleton') {
    rows.push(swatch('hair', 'Colour', hairsFor(race), 'Hair'));
    rows.push(choice('hairStyle', 'Style', styles.map((s, i) => [i, HAIR_NAME[s]]), 'Hair'));
    if (!fem) rows.push(choice('beard', 'Facial hair', BEARDS.map((b) => [b, BEARD_NAME[b]]), 'Hair'));
  }
  if (!R.blank) rows.push(swatch('eyes', R.bones ? 'Eye-light' : R.construct ? 'Lenses' : 'Eyes', [...new Set([...(R.eyes ? [R.eyes] : []), ...EYE_COLOURS])], 'Face'));
  if (face) {
    rows.push(swatch('eye2', 'Odd eye', EYE_COLOURS, 'Face', 'Same'));
    rows.push(choice('freckles', 'Freckles', [[false, 'No'], [true, 'Yes']], 'Face'));
    rows.push(choice('scar', 'Scar', [[null, 'None'], ...Object.entries(SCAR_NAME)], 'Face'));
    rows.push(swatch('paint', 'Face paint', PAINTS, 'Face', 'None'));
    rows.push(swatch('glasses', 'Spectacles', GLASSES, 'Face', 'None'));
    rows.push(choice('earring', 'Earrings', [[null, 'None'], ...Object.keys(METALS_WORN).map((m) => [m, m[0].toUpperCase() + m.slice(1)])], 'Face'));
  }
  if (race === 'demon') {
    rows.push(choice('noHorns', 'Horns', [[false, 'Horned'], [true, 'None']], 'Race'));
    rows.push(swatch('tailCol', 'Tail', DEMON_TAILS, 'Race', 'Skin'));
  }
  if (race === 'angel') {
    rows.push(swatch('wings', 'Wings', ANGEL_WINGS, 'Race'));
    rows.push(choice('noHalo', 'Halo', [[false, 'Shining'], [true, 'Hidden']], 'Race'));
  }
  if (R.wolf) rows.push(swatch('tailCol', 'Tail', WOLF_TAILS, 'Race', 'Hair'));
  if (FEATURE[race]) rows.push(swatch('feature', FEATURE[race].label, FEATURE[race].values, 'Race'));
  // a skeleton in plain clothes is bare bones; what it wears under leather or mail is its old clothes, unchosen
  if (!R.bones) {
    rows.push(swatch('shirt', fem ? 'Dress' : 'Clothes', PALETTE, 'Clothes'));
    rows.push(swatch('pants', fem ? 'Legwear' : 'Trousers', PANTS, 'Clothes'));
  }
  return rows;
}
export const LOOK_GROUPS = ['Body', 'Hair', 'Face', 'Race', 'Clothes'];

// What a row shows as chosen: the look's own value, or what the figure is drawn with when it has none.
export function lookValue(look, key, race, sex) {
  if (look[key] != null) return look[key];
  const R = RACE_LOOK[race] || RACE_LOOK.human;
  const D = { height: 0, build: 'average', hairStyle: 0, freckles: false, scar: null, earring: null, noHorns: false, noHalo: false, eye2: null, paint: null, glasses: null, tailCol: null, eyes: R.eyes ?? null, wings: R.wings ?? null, feature: featureDefault(race),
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
  const r = new RNG(seed), R = RACE_LOOK[race] || RACE_LOOK.human, fem = sex === 'f', face = plainFace(race, R);
  const L = {
    skin: r.chance(0.75) ? r.pick(R.skins) : r.pick(skinsFor(race)),
    hair: R.hairs && r.chance(0.7) ? r.pick(R.hairs) : r.pick(HAIR_COLOURS.slice(0, 12)),
    hairStyle: r.chance(0.7) ? r.int(0, 3) : r.int(0, HAIR_STYLES[fem ? 'f' : 'm'].length - 1),
    shirt: r.pick(PALETTE), pants: r.pick(PANTS),
  };
  if (!smallFolk(race)) { const h = r.int(0, 9); if (h < 2) L.height = -2; else if (h > 7) L.height = 2; else if (h === 7 && r.chance(0.3)) L.height = 4; }
  const b = r.int(0, 19); if (b < 3) L.build = 'slim'; else if (b > 16) L.build = 'heavy'; else if (b > 12) L.build = 'stocky';
  if (!fem && !R.noHair) L.beard = race === 'dwarf' && r.chance(0.7) ? 'long' : r.pick(['none', 'none', 'none', 'stubble', 'moustache', 'goatee', 'short', 'short', 'long']);
  if (!R.blank && (!R.eyes || r.chance(0.3))) L.eyes = r.pick(EYE_COLOURS.slice(0, 6));
  if (face) {
    if (r.chance(0.03)) L.eye2 = r.pick(EYE_COLOURS);
    if (r.chance(0.12)) L.freckles = true;
    if (r.chance(['orc', 'goblin'].includes(race) ? 0.2 : 0.05)) L.scar = r.pick(Object.keys(SCAR_NAME));
    if (r.chance(['orc', 'goblin'].includes(race) ? 0.25 : 0.03)) L.paint = r.pick(PAINTS);
    if (r.chance(0.05)) L.glasses = r.pick(GLASSES);
    if (r.chance(0.12)) L.earring = r.pick(Object.keys(METALS_WORN));
  }
  if (race === 'angel' && r.chance(0.2)) L.wings = r.pick(ANGEL_WINGS);
  if (race === 'demon' && r.chance(0.3)) L.tailCol = r.pick(DEMON_TAILS);
  if (R.wolf && r.chance(0.25)) L.tailCol = r.pick(WOLF_TAILS);
  if (FEATURE[race] && r.chance(0.35)) L.feature = r.pick(FEATURE[race].values);
  // only what this race and sex can choose (no hair on the hairless, no shirt on bare bones)
  const keys = new Set(lookOptions(race, sex).map((x) => x.key));
  for (const k of Object.keys(L)) if (!keys.has(k)) delete L[k];
  return L;
}
