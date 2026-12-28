import * as CH from '../rpg/character.js';
import { isPlayed, whoIs } from '../data/follows.js';
import { ITEMS } from '../data/items.js';
import { HS_NAME } from '../data/hunter.js';

// Playing as one of the story's guests (#466, the owner's rules). Whoever makes a world may be one of them there instead
// of somebody of their own: that guest's name, race, looks and classes, from level 1. Someone who comes into a world that
// another made is not asked. The guest is then nowhere else in that world: nobody of that name wanders it, for anybody
// (data/follows.js isPlayed), and the character belongs to that world and is never taken to another (ui/coopui.js).
// Their classes follow a guest's own rules (data/guests.js): every base class of theirs is open from the start, no mentor
// is ever needed, not for the advancements and true awakenings either, and what they can never take together stays so.
//   c.guest  on the player: which of them they are. Their id stays 'player'; whoIs(c) (data/follows.js) names the guest.
// attrs: where the points of the creation screen go to begin with (over 10 in each); the player may move them.
export const PLAYABLE = {
  rimuru: { name: 'Rimuru Tempest', race: 'slime', sex: 'm', karma: 120, rollSeed: 171, attrs: { int: 4, con: 2 }, key: 'rimuru',
    title: 'Wandering Slime', say: 'A slime who was somebody else once. He eats what he beats and learns from it, and at level 5 he can take a human shape.',
    note: 'He begins as a slime, and towns treat him as a monster. From level 5 he can walk as a human, and is welcome everywhere while he does.',
    start: 'You are a slime for now, and towns will take you for a monster: keep the hood on. At level 5 you can take a human shape, and they will not know the difference.' },
  trap_trick: { name: 'Trap Trick', race: 'human', sex: 'f', karma: 40, rollSeed: 52276, attrs: { dex: 6, int: 2 }, key: 'traptrick',
    title: 'Stage Magician', say: 'A stage magician whose deck of cards cuts, heals and lies. Her black cat works with her, when it feels like it.' },
  frieren: { name: 'Frieren', race: 'elf', sex: 'f', karma: 150, rollSeed: 1729, attrs: { int: 4, con: 2 }, key: 'frieren',
    title: 'Elf Mage', say: 'An elf mage with a very long memory, who collects spells nobody else would bother with, and a few that everybody should be afraid of.' },
  rudeus: { name: 'Rudeus Greyrat', race: 'human', sex: 'm', karma: 180, rollSeed: 329, attrs: { int: 6, con: 2 }, key: 'rudeus',
    title: 'Quagmire', say: 'A mage who casts without a word, sees a moment ahead, and builds a suit of Magic Armor to climb into.' },
  hellsing: { name: HS_NAME, race: 'dhampir', sex: 'm', karma: 120, rollSeed: 1897, attrs: { dex: 4, con: 2 }, key: 'hellsing',
    title: 'The Immortal Huntsman', say: 'A half-vampire who hunts what preys on people, with guns, blood and the odd door into Purgatory.' },
  gojo: { name: 'Satoru Gojo', race: 'human', sex: 'm', karma: 140, rollSeed: 1989, attrs: { int: 6, con: 2 }, key: 'gojo',
    title: 'The Strongest Teacher', say: 'The strongest teacher of a school a long way from here. What is thrown at him tends to stop short.',
    note: 'If Sukuna is in this world, he will come looking for you.', start: 'You are not the only one from your world who has woken up in this one. He will come looking for you.' },
  // (his own karma is -500, the lowest there is: nobody good would ever travel with him. As a player's it begins at -100, the last at which they still will)
  sukuna: { name: 'Ryomen Sukuna', race: 'human', sex: 'm', karma: -100, rollSeed: 794, attrs: { int: 6, con: 2 }, key: 'sukuna',
    title: 'King of Curses', say: 'The king of curses. He cuts what is in front of him, and lately he has been wondering what this world tastes like.',
    note: 'He begins with a bad name (karma -100). If Gojo is in this world, he will come looking for you.', start: 'You are not the only one from your world who has woken up in this one. He will come looking for you.' },
};
// Why such a character goes nowhere else (the owner's rule), wherever somebody tries
export const stays = (c) => `${c?.name || 'This character'} is one of the guests, and belongs to the world they were made in. They cannot be brought into another.`;
export const playsAs = (S) => (PLAYABLE[S?.player?.guest] ? S.player.guest : null);
// What the creation screen's choice makes of the character (game.js newGame, rpg/character.js newCharacter).
export const asGuest = (id) => {
  const G = PLAYABLE[id];
  return G ? { guest: id, preset: id, name: G.name, race: G.race, sex: G.sex, karma: G.karma, rollSeed: G.rollSeed, ...(id === 'rimuru' ? { predation: { samples: 0, wins: 0, seen: {} } } : {}) } : null;
};
export const startAttrs = (id) => Object.fromEntries(CH.ATTRS.map((a) => [a, CH.ATTR_BASE + (PLAYABLE[id]?.attrs[a] || 0)]));
// The world knows from its first moment that this one is not to be met in it (a flag of the world: every player's, and
// whoever hosts it).
export function markPlayed(S) {
  const id = playsAs(S);
  if (!id) return;
  (S.flags ||= {})[`guest.${id}.played`] = true;
  delete S.npcs?.[id];
}
// Someone of that name who is about all the same (a save put together by hand, an old copy of a shared world).
export function clearPlayed(S) {
  for (const id of Object.keys(PLAYABLE)) if (S?.npcs?.[id] && isPlayed(S, id) && !S.companions?.[id] && !S.npcs[id].inParty && !S.npcs[id].guildNPC) delete S.npcs[id];
}

// Rimuru's two shapes, as he has them when he travels with you (sim/rimuru.js appearance): the slime until level 5, and
// from there whichever he wants (c.preferHuman, the human one until he says otherwise). Returns whether it changed.
export function shapeOf(c) {
  if (whoIs(c) !== 'rimuru' || !c.isPlayer) return false;
  const was = c.preset, l = CH.totalLevel(c), human = c.preferHuman !== false;
  c.preset = l < 5 || !human ? 'rimuru' : l >= 75 ? 'rimuru_lord' : 'rimuru_human';
  return c.preset !== was;
}

// What each of them comes by on the way, from the level they carry it at when you meet them: into the pack, once each.
const COMES = {
  frieren: [[25, 'frieren_coat'], [45, 'frieren_staff']],
  rudeus: [[35, 'aqua_heartia']],
  rimuru: [[5, 'katana_steel']],
};
const FOUND = {
  frieren_coat: 'Your old white coat has turned up at the bottom of a chest you do not remember packing',
  frieren_staff: 'You have finally remembered which spell you put your own staff away with',
  aqua_heartia: 'You have your staff back: a crate with no sender, and your name on the lid',
  katana_steel: 'With hands come things to hold in them: a katana, kept in your stomach since somebody left it there',
};
export function comesBy(S) {
  const c = S?.player, list = COMES[c?.guest], out = [];
  if (!list) return out;
  const L = CH.totalLevel(c), has = (id) => Object.values(c.equip || {}).includes(id);
  for (const [lvl, id] of list) {
    if (L < lvl || c.cameBy?.[id] || !ITEMS[id]) continue;
    (c.cameBy ||= {})[id] = 1;
    if (id === 'katana_steel' && has(id)) continue; // (his hand was empty: rpg/character.js addClassLevel put it there)
    CH.invAdd(S.inv, id, 1);
    out.push(`${FOUND[id]}. ${ITEMS[id].name} is in your pack.`);
  }
  return out;
}
