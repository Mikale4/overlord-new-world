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
};
export const PERSONA_ORDER = Object.keys(PERSONA);
export const MAX_TRAITS = 2;

export const hasTrait = (c, t) => !!c?.traits?.includes(t);
// Keep only real traits, at most two.
export function cleanTraits(list) { return [...new Set((list || []).filter((t) => PERSONA[t]))].slice(0, MAX_TRAITS); }
export const workMul = (c) => (hasTrait(c, 'diligent') ? 1.25 : 1);
export const xpMul = (c) => (hasTrait(c, 'studious') ? 1.2 : 1);

// Whether a party member walks out over your karma, and why (null: they stay). The old rule for everyone else
// still holds: a good-hearted companion (karma above 150) leaves someone whose karma falls below −300.
export function leavesOver(c, karma) {
  if (hasTrait(c, 'devoted') || hasTrait(c, 'loyal')) return null;
  if (hasTrait(c, 'righteous') && karma < -100) return `${c.name} will not stand beside someone who does what you do, and leaves.`;
  if (hasTrait(c, 'cruel') && karma > 300) return `${c.name} has no patience for your soft heart any longer, and leaves.`;
  if ((c.karma || 0) > 150 && karma < -300) return `${c.name} refuses to travel with someone like you any longer, and leaves.`;
  return null;
}
