// Gojo's Infinity (the owner's rule, #457): nothing that comes at him arrives. It is up from the start of every battle
// and costs him nothing, but there is only so much it can hold: a share of his own full HP, so it is worth the same at
// every level, and no MP, passive or piece of gear gives any of it back. What it does in battle: rpg/infinity.js.
export const INF = {
  base: 0.3,   // what it holds before it overloads, as a share of his full HP...
  per: 0.02,   // ...and this much more for every level of the class
  always: 0.1, // Always On
  least: 0.05, // the least one attack takes of it, however weak
  down: 3,     // his turns without it, once it has overloaded
  rest: 2,     // the same with Leaves It Running Overnight
  burnt: 2,    // his turns without it when his own domain closes
  wheel: 4,    // attacks of Mahoraga's that it stops before he has got used to it
};
export const infHolds = (lvl, always) => INF.base + INF.per * Math.max(1, lvl || 1) + (always ? INF.always : 0);
const pc = (v) => Math.round(v * 100);
export const INF_STATUS_NAMES = { infinity: 'Infinity', infdown: 'Infinity is down', amplify: 'Domain Amplification' };
export const INF_STATUS_HELP = {
  infinity: 'every attack stops before it arrives: no damage, no debuffs, no knockback. Each one it stops wears it down, until it overloads',
  infdown: 'Infinity has overloaded, or was burnt out when their own domain closed: attacks land as they would on anybody. It comes back by itself',
  amplify: 'their attacks go straight through Infinity while they stand right beside whoever has it',
};
// The words on the skills that have to do with it (data/treekit.js), a sentence or two to a line of the card
export const INF_TEXT = {
  k_infinity: [
    'Infinity is up when a battle starts. While it is up, every attack made on you stops before it reaches you: no damage, no debuffs and no knockback.',
    `It can only hold back so much: damage worth ${pc(INF.base)}% of your full HP in all, and ${pc(INF.per)}% more for each level you have in this class. Each attack uses up what it would have done to you, and at least ${pc(INF.least)}% of your full HP.`,
    `The attack that uses up the last of it is still stopped. Then Infinity overloads: you are without it for ${INF.down} of your turns, and after that it comes back whole. Nothing else refills it or brings it back sooner.`,
    `It also goes down for ${INF.burnt} of your turns when your own domain closes.`,
    `These go straight through it: everything done to you inside a foe's domain, World Cutting Slash and Sever Space, a foe right beside you who is using Domain Amplification, Mahoraga once it has stopped ${INF.wheel} of his attacks, and the powers of World Items.`,
  ],
  k_always_on: [`Infinity, which stops every attack on you until it overloads, holds back ${pc(INF.always)}% of your full HP more before it does.`],
  k_leaves_it_running_overnight: [`When Infinity, which stops every attack on you, overloads, you are without it for ${INF.rest} of your turns instead of ${INF.down}.`],
  k_domain_amplification: ['For 2 turns your attacks also go straight through Infinity, which stops every other attack, as long as you are right beside whoever has it.'],
};
