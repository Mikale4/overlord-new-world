// Gojo's Infinity (the owner's rule, #467): a buff that is on in every round of a battle, until something takes it off him.
// While it is on, no attack, skill or spell does him any harm. Debuffs land all the same, and a short list of the greatest
// attacks there are goes straight through. Dispelled, or burnt out by his own domain, it is off for the rest of that round
// and all of the next. Nobody else can come by it: not by a copy, a theft, a gift, or a double of him. What it does in
// battle: rpg/infinity.js.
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
export const INF_STATUS_NAMES = { infinity: 'Infinity', infdown: 'Infinity is off', amplify: 'Domain Amplification',
  infghost: 'Walks through', infaway: 'Out of reach', infdry: 'Umbrella', inflent: 'Behind Infinity', infhang: 'Attacks in the air', infwide: 'Interval', infpin: 'Pinned to the air', infroad: 'Half the reach', inflock: 'Cannot be taken off', infall: 'Infinite Distance', infturn: 'Slides off' };
// What his class can do with it for a few turns (#469; data/kits/guest_gojo.js gb_infinity, rpg/infinity.js), and the line of
// the card. T: 'For 2 turns', 'Until the end of your next turn'; whom: 'a foe up to 6 cells away', 'them', 'that friend'.
// On himself: infghost, infdry, infhang, infwide, inflock, infall, infturn. On a foe: infaway, infpin, infroad. On a friend: inflent.
export const INF = {
  wheel: 4, // attacks of Mahoraga's that it stops before he has got used to it
  near: 3, // Interval: no foe walks closer than this
  hurl: 0.6, // Holds It at Arm's Length: the share of its damage that each attack flies back with
  slide: 4, // Asks You to Try Again: how far off the foe may be that an attack slides on to
  behind: 25, // Strolls Right Up: how much later the turn of a foe walked through comes
  sting: 250, // Infinite Distance: what whoever takes it off him takes, in % of his highest power; he is healed by as much
  throw: 2, // Personal Space: how far whoever stood too near is thrown
};
export const INF_SAY = {
  infghost: (T) => `${T}, while Infinity is on, you walk straight through foes, and nobody can strike you as you pass. The next turn of each foe you walk through comes ${INF.behind}% later.`,
  infaway: (T, whom) => `${T}, ${whom === 'them' ? 'they are' : `${whom} is`} out of everybody's reach. Nothing ${whom === 'them' ? 'they do' : 'it does'} gets to your side, and nothing your side does gets to ${whom === 'them' ? 'them' : 'it'}. Only what goes straight through Infinity still does. Poison, Burning and Bleeding go on as before.`,
  infdry: (T) => `${T}, while Infinity is on, no debuff lands on you. It lands on whoever tried to put it on you instead. Poison, Burning and Bleeding you already have do not hurt you.`,
  inflent: (T, whom) => `${T}, while Infinity is on, an attack aimed only at ${whom} comes to you instead, wherever you stand, and stops in front of you.`,
  infhang: () => `Until your next turn, every attack that Infinity stops hangs in the air. When your next turn starts they all fly back: each foe takes ${Math.round(INF.hurl * 100)}% of the damage its own attacks would have done to you.`,
  infwide: (T) => `${T}, while Infinity is on, no foe can walk closer to you than ${INF.near} cells.`,
  infpin: (T, whom) => `${T}, the first attack that would go straight through Infinity and hurt you hurts ${whom} instead.`,
  infroad: (T, whom) => `${T}, ${whom === 'them' ? 'they' : whom} can aim attacks, skills and spells only half as far.`,
  inflock: (T) => `${T}, nothing can take Infinity off you.`,
  infall: (T) => `${T}, while Infinity is on, nothing at all gets past it: no damage, not even from the attacks that go straight through it, and no debuffs. Poison, Burning and Bleeding do not hurt you. If a foe dispels Infinity meanwhile, this ends too, but that foe takes damage equal to ${INF.sting}% of your highest power, and you are healed by all the damage done to it.`,
  infturn: (T) => `${T}, every attack that Infinity stops slides off and hits another foe near you, with all the damage it would have done to you. With no other foe near, it hits whoever made it.`,
};
export const INF_STATUS_HELP = {
  infinity: 'attacks, skills and spells do no damage to them, and cannot push or pull them. Debuffs still land, and only the greatest attacks go through. It is a buff: whatever removes or steals buffs takes it off them',
  infdown: 'attacks land on them as they would on anybody. Infinity was taken off them, or burnt out when their own domain closed, and is off for the rest of that round and all of the next one',
  amplify: 'their attacks go straight through Infinity while they stand right beside whoever has it',
  infghost: `while Infinity is on they walk straight through foes, and the next turn of each foe they walk through comes ${INF.behind}% later`,
  infaway: 'nothing they do gets to a foe of theirs, and nothing their foes do gets to them, except what goes straight through Infinity',
  infdry: 'while Infinity is on, a debuff thrown at them lands on whoever threw it, and Poison, Burning and Bleeding do not hurt them',
  inflent: 'an attack aimed only at them goes to whoever lent them this instead, and Infinity stops it',
  infhang: `each attack that Infinity stops hangs in the air, and flies back when their next turn starts, with ${Math.round(INF.hurl * 100)}% of its damage`,
  infwide: `while Infinity is on, no foe can walk closer to them than ${INF.near} cells`,
  infpin: 'the first attack that would go straight through Infinity hurts them instead of whoever pinned them',
  infroad: 'they can aim attacks, skills and spells only half as far',
  inflock: 'nothing can take Infinity off them',
  infall: 'nothing at all gets past Infinity: no damage and no debuffs. A dispel still takes Infinity off them, and ends this, but whoever does it takes heavy damage, and heals them by as much',
  infturn: 'every attack that Infinity stops slides off and hits another foe near them, or whoever made it',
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
