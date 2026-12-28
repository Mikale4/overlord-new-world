// Gojo's Infinity (the owner's rule, #467): a buff that is on in every round of a battle, until something takes it off him.
// While it is on, no attack, skill or spell does him any harm. Debuffs land all the same, and a short list of the greatest
// attacks there are goes straight through. Dispelled, or burnt out by his own domain, it is off for the rest of that round
// and all of the next. Nobody else can come by it: not by a copy, a theft, a gift, or a double of him. What it does in
// battle: rpg/infinity.js.
export const INF = {
  wheel: 4, // attacks of Mahoraga's that it stops before he has got used to it
};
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
export const INF_STATUS_NAMES = { infinity: 'Infinity', infdown: 'Infinity is off', amplify: 'Domain Amplification', infslow: 'Slower and Slower', infturn: 'Try again', infwide: 'Wide Infinity', infdry: 'Umbrella', infall: 'Infinite Distance' };
// What his class adds to it for a few turns (data/kits/guest_gojo.js gb_infinity): statuses that work while Infinity is
// on. gives: what each does when something happens, in the words of data/knacks.js; say: the line of the card.
export const INF_GIVES = { infslow: 'stopped>!slow:2', infturn: 'stopped>!dmg50:arcane', infwide: 'step>!push2' };
export const INF_SAY = {
  infslow: (T) => `${T}, every foe whose attack Infinity stops is Slowed for 2 turns.`,
  infturn: (T) => `${T}, every foe whose attack Infinity stops takes arcane damage: 50% of your highest power.`,
  infwide: (T) => `${T}, Infinity reaches further: while it is on, a foe that walks up beside you is thrown back 2 cells.`,
  infdry: (T) => `${T}, Poison, Burning and Bleeding do not hurt you either while Infinity is on.`,
  infall: (T) => `${T}, Infinity stops debuffs as well: while it is on, none lands on you unless its attack goes straight through.`,
};
// said on every card of that class, for whoever has not read the passive's own
export const INF_IS = 'Infinity is the passive this class gives you at level 1: a buff that stops the damage of nearly every attack on you.';
export const INF_STATUS_HELP = {
  infinity: 'attacks, skills and spells do no damage to them, and cannot push or pull them. Debuffs still land, and only the greatest attacks go through. It is a buff: whatever removes or steals buffs takes it off them',
  infdown: 'attacks land on them as they would on anybody. Infinity was taken off them, or burnt out when their own domain closed, and is off for the rest of that round and all of the next one',
  amplify: 'their attacks go straight through Infinity while they stand right beside whoever has it',
  infslow: 'whoever\'s attack Infinity stops is Slowed for 2 turns',
  infturn: 'whoever\'s attack Infinity stops takes arcane damage, 50% of their highest power',
  infwide: 'a foe that walks up beside them while Infinity is on is thrown back 2 cells',
  infdry: 'Poison, Burning and Bleeding do not hurt them while Infinity is on',
  infall: 'no debuff lands on them while Infinity is on, unless its attack goes straight through',
};
// The words on the skills that have to do with it (data/treekit.js), a sentence or two to a line of the card
export const INF_TEXT = {
  k_infinity: [
    'Infinity is a buff that is on from the start of every battle, and it stays on every round.',
    'While it is on, attacks, skills and spells do no damage to you. They cannot kill you outright, and they cannot push or pull you.',
    'Debuffs still land on you while it is on, and Poison, Burning and Bleeding still hurt you.',
    'It can be taken off you by anything that removes your buffs. Something that removes or steals only one buff takes Infinity before any other.',
    'Once it has been taken off you, or when your own domain closes, it is off for the rest of that round and all of the next one. Then it comes back.',
    'Nobody can copy it, share it or gain it by stealing it. Doubles of you do not have it, and neither does anyone who takes your shape.',
    `These go straight through it: every super-tier spell (World Cutting Slash and Hollow Purple too), Reality Slash, everything done to you inside a foe's domain, a foe right beside you who is using Domain Amplification, Mahoraga once it has stopped ${INF.wheel} of his attacks, an instant death called after The Goal of All Life Is Death, the powers of World Items, and a few attacks of the true awakenings that say so on their own cards.`,
  ],
  k_domain_amplification: ['For 2 turns your attacks also go straight through Infinity, which stops nearly every other attack while it is on, as long as you are right beside whoever has it.'],
};
