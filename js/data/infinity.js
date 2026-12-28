// Gojo's Infinity (the owner's rule, #457/#458): on for a round of the battle, off for the next, on for the one after.
// While it is on, no attack, skill or spell does him any harm. Debuffs land all the same, and a short list of the greatest
// attacks there are goes straight through. What it does in battle: rpg/infinity.js.
export const INF = {
  wheel: 4, // attacks of Mahoraga's that it stops before he has got used to it
};
export const infinityOn = (round) => (round || 1) % 2 === 1; // rounds 1, 3, 5...
// What goes straight through it besides every super-tier spell (World Cutting Slash and Hollow Purple are two): the
// greatest single attacks of the true awakenings, one to a guest, and two that anybody may learn. Each says so on its card.
export const INF_PAST = new Set([
  'k_one_drop_very_high_up',      // Rimuru: Megiddo
  'k_heavy_zoltraak',             // Frieren: Warden of Ages
  'k_less_horizon',               // Rudeus: Horizon Breaker
  'k_counts_you_then_subtracts',  // Hellsing: Eye of Judgment
  'k_the_end_then_the_middle',    // Trap Trick: Paradox Magician
  'k_end_of_your_days',           // Lord of Time
  'k_cut_the_mountain',           // Sword Saint
]);
export const INF_THROUGH = 'It goes straight through Infinity, which stops nearly every attack while it is on.';
export const INF_STATUS_NAMES = { infinity: 'Infinity', infdown: 'Infinity is off', amplify: 'Domain Amplification' };
export const INF_STATUS_HELP = {
  infinity: 'on for this round. Attacks, skills and spells do no damage to them, and cannot push or pull them. Debuffs still land, and only the greatest attacks go through. It is off next round',
  infdown: 'attacks land on them as they would on anybody. Infinity is on every other round, except right after their own domain closes',
  amplify: 'their attacks go straight through Infinity while they stand right beside whoever has it',
};
// The words on the skills that have to do with it (data/treekit.js), a sentence or two to a line of the card
export const INF_TEXT = {
  k_infinity: [
    'Infinity is on in the first round of a battle, off in the second, on in the third, and so on: every other round.',
    'While it is on, attacks, skills and spells do no damage to you. They cannot kill you outright, and they cannot push or pull you.',
    'Debuffs still land on you while it is on, and Poison, Burning and Bleeding still hurt you.',
    'When your own domain closes, Infinity is burnt out for the rest of that round and all of the next one.',
    `These go straight through it: every super-tier spell (World Cutting Slash and Hollow Purple too), Reality Slash, everything done to you inside a foe's domain, a foe right beside you who is using Domain Amplification, Mahoraga once it has stopped ${INF.wheel} of his attacks, an instant death called after The Goal of All Life Is Death, the powers of World Items, and a few attacks of the true awakenings that say so on their own cards.`,
  ],
  k_domain_amplification: ['For 2 turns your attacks also go straight through Infinity, which stops nearly every other attack while it is on, as long as you are right beside whoever has it.'],
};
