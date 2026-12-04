// The personalities of the people you make: your followers and guild members. You choose up to two traits when
// you make someone, and you can rewrite them later wherever they are with you (as Ainz rewrote Albedo's settings).
// Every trait does something real: the battle ones are passives on their sheet (ABILITIES 'pt_*', via
// character.knownAbilities), the rest act where named below. Their "setting" is your own words about them, shown
// on their sheet and when you talk to them; it changes nothing by itself.
export const PERSONA = {
  devoted: { name: 'In love with you', desc: 'Never leaves you, whatever you do. A guild member\'s affection and trust never fall below 90 and 80, and they can be courted and married like anyone else, nearly always willingly. +5% maximum HP: they would die for you.' },
  loyal: { name: 'Loyal to a fault', desc: 'Never leaves your party over your deeds. +2 Defence.' },
  righteous: { name: 'Righteous', desc: 'Walks out of your party if your karma falls below −100. +15% weapon damage against undead and demons.' },
  cruel: { name: 'Cruel', desc: 'Walks out of your party if your karma rises above 300. Recovers 8% of their HP with each kill, and +1 damage per hit.' },
  fearless: { name: 'Fearless', desc: 'Cannot be frightened. +5% damage.' },
  cautious: { name: 'Cautious', desc: '+3 Defence and +4 Evasion, but 5% less damage.' },
  diligent: { name: 'Diligent', desc: '25% more from any job they do for you, from a day in the training yard, and from guild contracts.' },
  studious: { name: 'Studious', desc: 'Gains 20% more experience from everything.' },
  hotheaded: { name: 'Hot-headed', desc: 'Fights with the Fury battle trait (every blow given or taken builds up to +40% damage), but −2 Defence.' },
  vengeful: { name: 'Vengeful', desc: 'When anyone on their side falls in battle, they deal 25% more damage for 3 turns.' },
  protective: { name: 'Protective', desc: 'Guards the people beside them: the Zone of Control battle trait (a free strike at any foe that walks away from them) and +1 Defence.' },
  greedy: { name: 'Greedy', desc: 'Picks every corpse clean: while they are in your party, battles you win pay 15% more coin.' },
  glutton: { name: 'Glutton', desc: 'Food heals them 50% more, in battle or out of it. +5% maximum HP.' },
  nightowl: { name: 'Night owl', desc: 'Wide awake after dark: +10 Accuracy and +10 Evasion in battles fought at night, but −5 Accuracy by day.' },
  stoic: { name: 'Stoic', desc: 'Nothing moves them: cannot be charmed or put to sleep. +2 Magic Defence.' },
  thrifty: { name: 'Thrifty', desc: 'Haggles for you: while they are in your party, shops sell to you 5% cheaper and buy from you 5% dearer.' },
  charming: { name: 'Charming', desc: 'Puts people at ease: while they are in your party, everyone you meet warms to you 25% faster (any rise in affection is a quarter larger).' },
  lazy: { name: 'Lazy', desc: '25% less from any job they do for you, a day in the training yard and guild contracts. Well rested, though: they regain 3% of their HP each turn in battle.' },
  jealous: { name: 'Jealous', desc: 'Loses 15 affection for you whenever you start courting or marry someone else. Burns hot in a fight: +8% damage.' },
  cowardly: { name: 'Cowardly', desc: '+6 Evasion and +1 Move, but 10% less damage. Below 30% HP they may panic at the start of their turn (1 in 3: Afraid for a turn), and when the AI fights for them they run when hurt.' },
};
export const PERSONA_ORDER = Object.keys(PERSONA);
export const MAX_TRAITS = 2;

export const hasTrait = (c, t) => !!c?.traits?.includes(t);
// Keep only real traits, at most two.
export function cleanTraits(list) { return [...new Set((list || []).filter((t) => PERSONA[t]))].slice(0, MAX_TRAITS); }
export const workMul = (c) => (hasTrait(c, 'diligent') ? 1.25 : 1) * (hasTrait(c, 'lazy') ? 0.75 : 1);
export const xpMul = (c) => (hasTrait(c, 'studious') ? 1.2 : 1);
// Traits that work through the party as a whole: whether anyone with you has it.
export const partyHas = (chars, t) => (chars || []).some((c) => hasTrait(c, t));
export const coinMul = (chars) => (partyHas(chars, 'greedy') ? 1.15 : 1);
export const haggle = (chars) => (partyHas(chars, 'thrifty') ? 0.05 : 0);
export const warmth = (chars) => (partyHas(chars, 'charming') ? 1.25 : 1);
// Food heals a glutton half again as much.
export const foodMul = (c) => (hasTrait(c, 'glutton') ? 1.5 : 1);

// Whether a party member walks out over your karma, and why (null: they stay). The old rule for everyone else
// still holds: a good-hearted companion (karma above 150) leaves someone whose karma falls below −300.
export function leavesOver(c, karma) {
  if (hasTrait(c, 'devoted') || hasTrait(c, 'loyal')) return null;
  if (hasTrait(c, 'righteous') && karma < -100) return `${c.name} will not stand beside someone who does what you do, and leaves.`;
  if (hasTrait(c, 'cruel') && karma > 300) return `${c.name} has no patience for your soft heart any longer, and leaves.`;
  if ((c.karma || 0) > 150 && karma < -300) return `${c.name} refuses to travel with someone like you any longer, and leaves.`;
  return null;
}
