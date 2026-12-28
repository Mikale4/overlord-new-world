// Two-handed weapons (the owner, #446: "How can we make wearing a two-handed weapon worth it?"). One of them takes the
// slot a shield or a second weapon would have, and all the affixes that piece could have carried. Three things make up
// for it, and every number here is this game's own:
//   1. affixes count twice on it (data/affixes.js forgedItem): the same room and the same price at the anvil, each
//      worth two. Not on a musket or a rifle: they outshoot a pair of guns already, and need no help.
//   2. both arms are behind a two-handed melee weapon: what your attribute and your classes add to a blow counts twice
//      (rpg/character.js derived).
//   3. each kind has a perk of its own (heft, below; #447), as each gun has its own way of firing (data/guns.js shot).
//      The rules are in rpg/twohands.js.
const SINGLE = new Set(['musket', 'gun', 'rifle']);
// how many times over an affix on this piece counts (it: an item record)
export const affixTimes = (it) => (it?.type === 'weapon' && it.weapon?.two && !SINGLE.has(it.weapon.vis) ? 2 : 1);
// whether both arms are behind its blows (w: an item's weapon record; instrument: a Bard's). Not a staff's: it is a
// caster's, and has its own perk
export const bothArms = (w, instrument = false) => !!w?.two && !w.ranged && !w.magic && w.vis !== 'staff' && !instrument;

//   sweep: a blow that lands on one foe carries on into another beside you, at this share of the damage
//   fell / under: more damage to a foe under this share of its HP; soon: a kill brings your next turn this much sooner
//   dent / dents: each blow that lands leaves a dent in the foe's armour, up to so many: every weapon that hits it after
//     that, whoever holds it, does this much more for each
//   ward: a foe that walks into its reach is struck, at this share, and stops there if the blow lands (once a round)
//   lunge: more damage at its full reach (two cells); through: whoever stands right behind the foe is struck too
//   reap: this share of the damage comes back as HP; harvest: a foe who falls near you gives back this share of HP and MP
//   flurry: a blow that lands is followed by a second, at this share of the damage
//   far / farMax: more damage for every cell past the third, up to so much
//   quick: a turn spent shooting brings the next one this much sooner (a whole turn is 100)
//   channel: more spell power and healing power
export const HEFT = {
  greatsword: { sweep: 0.6 },
  greataxe: { fell: 0.4, under: 0.5, soon: 25 },
  warhammer: { dent: 0.05, dents: 5 },
  halberd: { ward: 0.7 },
  spear: { lunge: 0.25, through: 0.7 },
  scythe: { reap: 0.12, harvest: 0.12 },
  fans: { flurry: 0.65 },
  longbow: { far: 0.1, farMax: 0.5 },
  shortbow: { quick: 25 },
  staff: { channel: 0.2 },
};
export const HARVEST_REACH = 4;

const pc = (x) => `${Math.round(x * 100)}%`;
const COUNT = ['none', 'one', 'two', 'three', 'four', 'five', 'six'];
// A perk in words, for the weapon's card: [label, what it does].
export function heftRows(o) {
  const out = [];
  if (!o) return out;
  if (o.sweep) out.push(['Wide swing', `a blow that lands carries on into one more foe beside you, for ${pc(o.sweep)} of the damage`]);
  if (o.fell) out.push(['Finisher', `+${pc(o.fell)} damage to a foe below ${pc(o.under)} of its HP, and a foe it kills brings your next turn a quarter sooner`]);
  if (o.dent) out.push(['Breaks armour', `each blow that lands leaves a dent in the foe's armour, up to ${COUNT[o.dents]}. For each dent, every weapon that hits that foe does +${pc(o.dent)} damage, yours and your friends' alike, until the battle ends`]);
  if (o.ward) out.push(['Keeps them off', `once a round, a foe that steps into its reach is struck for ${pc(o.ward)} of the damage, and if the blow lands it can walk no further that turn`]);
  if (o.lunge) out.push(['Full reach', `+${pc(o.lunge)} damage to a foe two cells away`]);
  if (o.through) out.push(['Runs through', `a foe right behind the one you hit takes ${pc(o.through)} of the damage too`]);
  if (o.reap) out.push(['Reaps', `${pc(o.reap)} of its damage comes back to you as HP`]);
  if (o.harvest) out.push(['Harvest', `when a foe falls within ${COUNT[HARVEST_REACH]} cells of you, whoever killed it, you get back ${pc(o.harvest)} of your HP and MP`]);
  if (o.flurry) out.push(['Second fan', `a blow that lands is followed at once by one from the other fan, for ${pc(o.flurry)} of the damage`]);
  if (o.far) out.push(['Full draw', `+${pc(o.far)} damage for every cell past the third, up to +${pc(o.farMax)}`]);
  if (o.quick) out.push(['Quick string', `shoot with it, and your next turn comes ${o.quick}% sooner`]);
  if (o.channel) out.push(['Channels', `+${pc(o.channel)} spell power and healing power`]);
  return out;
}
// About how much more it does over a fight than its damage alone says (rpg/autogear.js), as data/guns.js shotWorth. (A
// staff's channelling is in the spell power it gives already.)
export const heftWorth = (o) => (!o ? 1 : 1 + (o.sweep || 0) * 0.3 + (o.fell || 0) * 0.45 + (o.soon || 0) * 0.001 + (o.dent || 0) * (o.dents || 0) * 0.7 + (o.ward || 0) * 0.15 + (o.lunge || 0) * 0.5 + (o.through || 0) * 0.1 + (o.reap || 0) * 0.6 + (o.harvest || 0) * 0.4 + (o.flurry || 0) * 0.65 + (o.farMax || 0) * 0.5 + (o.quick || 0) * 0.008);
