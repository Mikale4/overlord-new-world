// What Mahoraga learns for himself (the owner: "in the mahoraga class, mahoraga itself doesnt get any personal passives,
// like how rimuru's or trap trick's summons do", and "keep whats already established and simply add on to whats already
// there (dont make additional levels, just use the ones already there)"): at each level where his class gives Sukuna a
// choice of three there is a second choice of three, for him (data/jujutsu.js more, data/kits/guest_sukuna.js 'pet').
// Fifteen, and no two alike. They work in battle in rpg/general.js; the words of their cards are here, beside the numbers.
export const GENERAL = {
  id: 'jj_general', step: 0.1, most: 6, // (data/monsters.js art: 10% less each time, six times)
  quick: 0.6, // the most he gets used to a kind of damage with Quick on the Uptake: as much as without it, only sooner (with more, two of them could never hurt each other)
  regen: 0.06, // (Troll Regeneration)
  whets: 5, furies: 10, agains: 3,
  heed: 0.4, // (how much of it the AI heeds when it chooses a blow: rpg/general.js genFresh)
};
const pc = (v) => `${Math.round(v * 1000) / 10}%`;
const TURN = 'The wheel turns every time he is hurt by a kind of damage that he is not fully used to yet';
// kit word -> [the mark it leaves on him (his s.art), its scale, how the card says it]
export const GENERAL_WORDS = {
  'genquick%': ['genQuick', 0.01, (v) => `every time a kind of damage hurts him, that kind does ${pc(v)} less to him from then on, instead of ${pc(GENERAL.step)}: he is as used to it as he can be (${pc(GENERAL.quick)} less) after ${Math.round(GENERAL.quick / v)} times instead of ${GENERAL.most}`],
  'genfirm+': ['genFirm', 1, () => 'nothing can throw him back or drag him anywhere'],
  'genmend%': ['genMend', 0.01, (v) => `he gets back ${pc(v)} of his health at the start of each of his turns, instead of ${pc(GENERAL.regen)}, and Festering does not stop it`],
  'genwhet%': ['genWhet', 0.01, (v) => `each time he hurts a foe, he does ${pc(v)} more damage to that same foe from then on (up to ${pc(v * GENERAL.whets)} more). He does not forget it if he hits somebody else in between`],
  'gensweep%': ['genSweep', 0.01, (v) => `when he hurts a foe, every other foe within 1 cell of that one takes ${pc(v)} of the same damage`],
  'genbanish%': ['genBanish', 0.01, (v) => `he does ${pc(v)} more damage to the undead and to demons, and the first blow he lands in each of his turns also takes one buff off the foe`],
  'genheal%': ['genHeal', 0.01, (v) => `every time his wheel turns, he gets back ${pc(v)} of his health. ${TURN}`],
  'genfury%': ['genFury', 0.01, (v) => `every time his wheel turns, he does ${pc(v)} more damage for the rest of the battle (up to ${pc(v * GENERAL.furies)} more). ${TURN}`],
  'genonce+': ['genOnce', 1, () => 'each debuff can land on him only once in a battle. After that, the same one cannot land on him again'],
  'genshare%': ['genShare', 0.01, (v) => `whatever he is used to hurts Sukuna less too, ${v === 0.5 ? 'by half as much' : `by ${pc(v)} of it`}, as long as Mahoraga is standing. If fire does 60% less to Mahoraga, it does ${pc(0.6 * v)} less to Sukuna`],
  'genpierce%': ['genPierce', 0.01, (v) => `his attacks ignore ${pc(v)} of a foe's defence`],
  'gengap+': ['genGap', 1, (v) => `Gojo's Infinity stops only ${4 - v} of his attacks before he is used to it, instead of 4`],
  'genchase+': ['genChase', 1, () => 'once a round, when a foe who is not beside him hurts him, he is beside that foe at once and hits back'],
  'genlast%': ['genLast', 0.01, (v) => `the first time in a battle that something would kill him, he is left with ${pc(v)} of his health instead, and he is fully used to the kind of damage that did it`],
  'genagain+': ['genAgain', 1, (v) => `every ${['', '', 'second', 'third', 'fourth', 'fifth'][v]} time his wheel turns, he takes another turn at once (up to ${['', 'once', 'twice', 'three times'][GENERAL.agains]} a battle). ${TURN}`],
  'genahead+': ['genAhead', 1, (v) => `he begins every battle as if every kind of damage had hurt him ${['', 'once', 'twice', 'three times'][v]} already, so all of them do less to him from the start`],
};
