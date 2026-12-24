// The Dragon Form outside battle (data/wyrm.js): a True Dragon can walk the open country as the dragon for as long as
// they like. It is folded away by itself where a dragon has no room or no welcome (indoors, in settlements, in a
// foreign city, in the Tomb), and comes out again on the open road. c.dragonOut: they want it out. c.dragonTuck: it is
// folded for now (game.js tuckDragons).
import { formOf, elementOf } from '../data/wyrm.js';
import { dragonLook } from '../data/bodies.js';
import { totalLevel } from './character.js';

export const DRAGON_PACE = 1.5; // how much faster a dragon covers open ground
export const canWearDragon = (c) => formOf(c) === 'true_dragon_form';
export const outAsDragon = (c) => !!c?.dragonOut && !c.dragonTuck && canWearDragon(c);
// The dragon someone is, as render/models.js humanoid draws it (in battle, a Wyrmling's too).
export const dragonOf = (c) => dragonLook(elementOf(c), canWearDragon(c), totalLevel(c));
