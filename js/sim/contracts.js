// Guild contracts: the structured work of the E-Rantel board, beside the simple requests of sim/quests.js.
//
// A contract is posted for a plate (copper to adamantite), or SEALED above Adamantite (Calamity, Cataclysm,
// Legend: shown only to adamantite plates, each tier opened by doing the one below it). It sends you to a real
// spot on the map (sim/hunting.js pickSite) in one or more STAGES: a visit (find the place, read what happened
// there) or a fight (groups that game/entities.js puts on the ground there while the contract is yours, and that
// stay beaten once beaten). The last stage done, it is reported at the guild like any other request.
//
// Its level is FIXED (the same troll for everyone) or it SCALES: the quarry is set to your party's level, inside the
// contract's band, when you take it, and the pay rises and falls with it (the board shows what it would be now).
//
// WANTED posters are contracts on one named target: a felon with a price on their head (dead or alive, or alive
// only), or a beast with a name. A felon beaten is yours to bring in alive (more pay), finish, or let go for a bribe.
import { clamp } from '../core/math.js';
import { MONSTERS } from '../data/monsters.js';
import { ITEMS } from '../data/items.js';
import { RANKS, rankIndex, FACTIONS } from './society.js';
import { pickSite } from './hunting.js';

export const DAY = 86400;

// ------------------------------------------------------------------ tiers
// The sealed tiers above Adamantite. A sealed contract is posted with rank 'adamantite' (so the rest of the game,
// rival teams included, treats it as adamantite work) and its tier here.
export const SEALED = {
  calamity: { name: 'Calamity', i: 9, need: null, about: 'a threat to a city' },
  cataclysm: { name: 'Cataclysm', i: 10, need: ['calamity', 2], about: 'a threat to a nation' },
  legend: { name: 'Legend', i: 11, need: ['cataclysm', 2], about: 'a thing out of the old stories' },
};
export const TIER_ORDER = [...RANKS.slice(1).map((r) => r.id), ...Object.keys(SEALED)];
export const tierOf = (q) => q.tier || q.rank;
export const tierIndex = (id) => SEALED[id]?.i ?? rankIndex(id);
export function tierName(id) { return SEALED[id] ? `Sealed: ${SEALED[id].name}` : RANKS.find((r) => r.id === id)?.name || id; }
// Is a sealed tier open to you? Calamity to any adamantite plate; each tier above it once you have done two of the one below.
export function sealedOpen(S, tier) {
  if (S.rank !== 'adamantite') return false;
  const need = SEALED[tier]?.need;
  return !need || (S.sealedDone?.[need[0]] || 0) >= need[1];
}
// May you take this request off the board? { ok, why }
export function canTake(S, q) {
  if (!S.rank || S.rank === 'none') return { ok: false, why: 'Register with the guild first.' };
  if (q.tier && SEALED[q.tier]) {
    if (S.rank !== 'adamantite') return { ok: false, why: 'Sealed: only adamantite plates may take it.' };
    if (!sealedOpen(S, q.tier)) { const [t, n] = SEALED[q.tier].need; return { ok: false, why: `The guild opens ${SEALED[q.tier].name} requests to those who have done ${n} ${SEALED[t].name} requests (${S.sealedDone?.[t] || 0} so far).` }; }
    return { ok: true };
  }
  return rankIndex(q.rank) <= rankIndex(S.rank) + 1 ? { ok: true } : { ok: false, why: 'More than one rank above yours.' };
}

// ------------------------------------------------------------------ scaling
// The level a scaling contract is set to for a party of this level (its average), and the pay at that level.
export function levelFor(q, plv) { return q.scale ? clamp(Math.round(plv), q.scale.lo, q.scale.hi) : q.lvl; }
export function payAt(q, lvl) {
  const R = q.reward || {};
  if (!q.scale) return { coin: R.coin || 0, pts: R.pts || 0 };
  const f = lvl / q.scale.lo;
  return { coin: Math.round((R.coin || 0) * f ** 1.5 / 5) * 5, pts: Math.max(1, Math.round((R.pts || 0) * f)) };
}
// Taken: the level is fixed for good, and the groups and the pay with it.
export function fixLevel(q, plv) {
  if (!q.scale || q.scaled) return q;
  const lvl = levelFor(q, plv), pay = payAt(q, lvl);
  q.lvl = lvl; q.scaled = true;
  q.reward = { ...q.reward, coin: pay.coin, pts: pay.pts };
  return q;
}
// The members of a stage's group as world pack members: [mid, level, name?].
export function packMembers(q, g) {
  const out = [];
  for (const [mid, n, dl, name] of g) for (let i = 0; i < n; i++) out.push([mid, Math.max(1, (q.lvl ?? q.scale?.lo ?? MONSTERS[mid].lvl) + (dl || 0)), i === 0 ? name : undefined]);
  return out;
}

// ------------------------------------------------------------------ names for the wanted
const GIVEN = ['Oskar', 'Bertolt', 'Gunther', 'Rolf', 'Anselm', 'Dieter', 'Hagen', 'Lothar', 'Ulrich', 'Wendel', 'Konrad', 'Matthis', 'Rainald', 'Siegmar', 'Volker', 'Egon', 'Falk', 'Jost', 'Kaspar', 'Agathe', 'Berta', 'Hilde', 'Ilse', 'Margit', 'Renate', 'Sigrun', 'Trude', 'Wiebke', 'Elke', 'Griet'];
const FAMILY = ['Venn', 'Kessler', 'Drach', 'Morr', 'Hallam', 'Stroh', 'Grauvogel', 'Eisner', 'Faulk', 'Brandt', 'Kroll', 'Dunkel', 'Asch', 'Raben', 'Holt', 'Lenz', 'Maas', 'Sauer'];
const BYNAME = ['the Hound', 'Red Hand', 'the Knife', 'One-Ear', 'the Butcher', 'Ashes', 'the Smiler', 'Crowfoot', 'the Ferryman', 'Nine Fingers', 'Black Wren', 'the Tithe-Taker', 'Lantern', 'the Quiet', 'Saltblood', 'the Widow'];
export function felonName(r) { return `${r.pick(GIVEN)} "${r.pick(BYNAME)}" ${r.pick(FAMILY)}`; }
const BEAST_NAMES = {
  dire_wolf: ['Old Scar', 'Greymuzzle', 'the Widow-Maker', 'Ashpelt'], boar: ['the Tusker', 'Old Bristle', 'Mudking'], ogre: ['One-Eye', 'Gutripper', 'Stonefist'],
  troll: ['Grey Mother', 'Mossback', 'the Gnawer'], shadow_demon: ['the Whisperer', 'Lampblack'], ghoul: ['Bonegnaw', 'the Pale Glutton'], hell_hound: ['Cinder', 'Ember-Eye'],
  quagoa_lord: ['Gravel-King', 'Shardjaw'], elder_lich: ['the Lantern Lich', 'the Ash Scholar'], wraith: ['the Weeping Bride', 'Greyveil'],
  frost_dragon: ['Whitewing', 'the Glacier Queen', 'Hoarfang'], soul_eater: ['the Harvester', 'Soul-Drinker'], death_knight: ['the Black Knight of the Katze', 'the Headsman'],
  skeletal_dragon: ['the Bone Wyrm', 'Ossuary'], grave_lich: ['the Grave-King'], chain_wraith: ['the Unbound'],
};
export function beastName(r, mid) { return r.pick(BEAST_NAMES[mid] || ['the Beast']); }

// ------------------------------------------------------------------ the contracts
// Template fields: k, rank (and tier for sealed ones), w (how often it is posted), patron (who pays: a faction id,
// whose standing it raises), title, desc, lvl (fixed) or scale [lo, hi], pay [coin, pts] (at lvl, or at lo),
// rep, gear (a tier of equipment: one piece, picked when posted), items, days, stages:
//   { visit: [areas], note, found }                 find a place (within 12 paces), and what you find there
//   { fight: [groups], at: [areas] | near, note }   beat every group on the ground there
// A group is [[mid, n or [a, b], level offset, name?], ...]. The first stage's spot is picked from its areas; a later
// stage's (near) 60 to 120 paces from the one before. Posters (poster: 'felon' | 'beast') roll a name: '$' in a
// group, the title and the text is replaced by it.
const D = { plains: 'plains_day', edge: 'forest_edge', deep: 'forest_deep', hills: 'hills', mtn: 'mountains', katze: 'katze', marsh: 'marsh' };
const NEAR = 'near';
export const CONTRACTS = [
  // ---------------------------------------------------------------- copper
  { k: 'c_goblin_scouts', rank: 'copper', w: 3, patron: 'carne', scale: [1, 5], pay: [110, 5], days: 6,
    title: 'Goblin scouts near Carne', desc: 'Carne\'s woodcutters keep seeing goblins watching the fields from the trees. Find the scouting party and break it before it brings the rest.',
    stages: [{ fight: [[['goblin', [2, 3], 0]], [['goblin_archer', 2, 0], ['goblin', 1, 0]]], at: [D.edge], note: 'Break the goblin scouting party' }] },
  { k: 'c_wolf_den', rank: 'copper', w: 2, patron: 'hollin', scale: [2, 6], pay: [140, 6], days: 6,
    title: 'The wolf den', desc: 'Hollin\'s shepherds have tracked the wolves that take their lambs to a den in the woods. Clear it.',
    stages: [{ fight: [[['wolf', [2, 3], 0]], [['wolf', 2, 0], ['wolf', 1, 2, 'the pack leader']]], at: [D.edge, D.plains], note: 'Clear the wolf den' }] },
  { k: 'c_mushrooms', rank: 'copper', w: 2, patron: 'erantel', kind: 'bring', item: 'mushroom', n: [6, 10], each: 14, ptsBase: 3, days: 5,
    title: 'Mushrooms for the kitchens', desc: 'The Golden Pavilion\'s cook wants forest mushrooms, fresh, for a merchant\'s feast.' },
  { k: 'c_timber', rank: 'copper', w: 2, patron: 'carne', kind: 'bring', item: 'wood', n: [12, 18], each: 9, ptsBase: 3, days: 6, rep: { carne: 2 },
    title: 'Timber for the palisade', desc: 'Carne Village is raising a palisade. They need wood, and men who can carry it.' },
  { k: 'c_letter_hollin', rank: 'copper', w: 1, kind: 'deliver', npc: 'hollin_elder', item: 'package', pay: [70, 3], rep: { hollin: 3 }, days: 4,
    title: 'Medicines for Hollin', desc: 'Carry a box of salves and bandages to the elder of Hollin Hamlet.' },
  // ---------------------------------------------------------------- iron
  { k: 'c_bandit_camp', rank: 'iron', w: 3, patron: 'erantel', scale: [4, 9], pay: [420, 10], days: 8,
    title: 'Bandit camp in the hills', desc: 'Travellers robbed on the east road say the bandits went up into the hills afterwards. Find their camp and break them.',
    stages: [{ fight: [[['bandit', [2, 3], 0]], [['bandit_archer', 2, 0], ['bandit', 1, 0]], [['bandit', 1, 2, 'the bandit chief'], ['bandit', 2, 0]]], at: [D.hills, D.plains], note: 'Break the bandit camp' }] },
  { k: 'c_risen_farm', rank: 'iron', w: 2, patron: 'temple', scale: [4, 9], pay: [380, 9], rep: { temple: 3 }, days: 8,
    title: 'The dead at Brandt\'s farm', desc: 'A farmstead out on the plains was found empty, and its family have been seen walking the fields at night. Lay them to rest.',
    stages: [{ fight: [[['zombie', [2, 3], 0]], [['skeleton', 2, 0], ['zombie', 1, 0]]], at: [D.plains], note: 'Lay the dead of the farm to rest' }] },
  { k: 'c_boar_brood', rank: 'iron', w: 2, patron: 'carne', scale: [3, 8], pay: [300, 8], days: 6,
    title: 'Boars in the barley', desc: 'A sounder of boars is tearing up Carne\'s fields. The old sow leading them has already gored a man.',
    stages: [{ fight: [[['boar', [2, 3], 0]], [['boar', 2, 0], ['boar', 1, 3, 'the old sow']]], at: [D.edge, D.plains], note: 'Kill the boars and their sow' }] },
  { k: 'c_bone_dust', rank: 'iron', w: 2, patron: 'temple', kind: 'bring', item: 'bone_dust', n: [4, 7], each: 45, ptsBase: 6, days: 8, rep: { temple: 2 },
    title: 'Bone dust for the temple', desc: 'The temple grinds the dust of the restless dead into its wards. Bring what you can take from the skeletons and ghouls of the plains.' },
  { k: 'c_wolf_pelts', rank: 'iron', w: 1, patron: 'erantel', kind: 'bring', item: 'wolf_pelt', n: [5, 8], each: 40, ptsBase: 5, days: 7,
    title: 'Wolf pelts for the furrier', desc: 'A furrier on the market square has an order for winter cloaks. Wolf pelts, clean ones.' },
  { k: 'c_green_claw', rank: 'iron', w: 1, kind: 'deliver', npc: 'shasryu', item: 'package', pay: [260, 6], rep: { lizardmen: 4 }, days: 6,
    title: 'Salt for Green Claw', desc: 'A merchant has sold salt to the lizardmen of Green Claw on the Great Lake. Carry it to their chieftain, Shasryu Shasha, and mind your manners.' },
  // ---------------------------------------------------------------- silver
  { k: 'c_lost_patrol', rank: 'silver', w: 2, patron: 'erantel', scale: [9, 14], pay: [1100, 20], rep: { erantel: 4 }, days: 10,
    title: 'The lost patrol', desc: 'Four of the city watch rode out to the hills five days ago and have not come back. Find out what happened to them.',
    stages: [
      { visit: [D.hills], note: 'Find the patrol\'s last camp', found: 'Torn tents, a dead horse, and a footprint as long as your forearm in the mud. Drag marks lead off into the hills: ogres, and they took the bodies.' },
      { fight: [[['ogre', 1, 0], ['goblin', 2, -4]], [['ogre', 2, 0]]], at: NEAR, note: 'Kill the ogres that took the patrol' },
    ] },
  { k: 'c_dire_pack', rank: 'silver', w: 2, patron: 'carne', scale: [8, 13], pay: [900, 16], days: 8,
    title: 'Dire wolves in the deep forest', desc: 'A pack of dire wolves has come out of the deep forest. They have killed two hunters and a mule. Kill them.',
    stages: [{ fight: [[['dire_wolf', 2, 0]], [['dire_wolf', 1, 1], ['wolf', 2, 0]]], at: [D.deep, D.edge], note: 'Kill the dire wolf pack' }] },
  { k: 'c_ghoul_nest', rank: 'silver', w: 2, patron: 'temple', scale: [8, 14], pay: [950, 17], rep: { temple: 4 }, days: 8,
    title: 'Ghoul nest on the plains', desc: 'Ghouls have dug a nest into an old barrow at the edge of the Katze Plains and feed on whatever passes. Burn them out.',
    stages: [{ fight: [[['ghoul', [2, 3], 0]], [['ghoul', 2, 0], ['skeleton_warrior', 1, -1]]], at: [D.katze], note: 'Clear the ghoul nest' }] },
  { k: 'c_deserters', rank: 'silver', w: 2, patron: 'crown', scale: [9, 14], pay: [1000, 18], rep: { crown: 3 }, days: 8,
    title: 'Deserters turned raiders', desc: 'Men who ran from last year\'s muster on the Katze Plains have taken up robbing farms. The Crown wants them dealt with.',
    stages: [{ fight: [[['soldier', [2, 3], 2]], [['mercenary', 1, 0], ['soldier', 2, 2]]], at: [D.plains, D.hills], note: 'Deal with the deserters' }] },
  { k: 'c_quagoa_raid', rank: 'silver', w: 1, patron: 'dwarves', scale: [8, 13], pay: [950, 17], rep: { dwarves: 4 }, days: 9,
    title: 'Quagoa in the foothills', desc: 'Dwarf traders on the mule track say quagoa have come up out of the deep tunnels and are raiding the foothill paths. Drive them back down.',
    stages: [{ fight: [[['quagoa', [2, 3], 0]], [['quagoa', 2, 1]]], at: [D.mtn], note: 'Drive off the quagoa raiders' }] },
  { k: 'c_ogre_tusks', rank: 'silver', w: 1, patron: 'erantel', kind: 'bring', item: 'ogre_tusk', n: [2, 3], each: 300, ptsBase: 12, days: 9,
    title: 'Ogre tusks for an alchemist', desc: 'An alchemist of the Bareare shop\'s acquaintance pays well for ogre tusk, ground for a strength draught.' },
  // ---------------------------------------------------------------- gold
  { k: 'c_hobgoblin_war', rank: 'gold', w: 2, patron: 'carne', scale: [13, 19], pay: [2200, 30], rep: { carne: 5 }, days: 10,
    title: 'A hobgoblin warband', desc: 'A hobgoblin chief has gathered the scattered goblins of the deep forest into a warband. Break it before it marches on Carne.',
    stages: [{ fight: [[['hobgoblin', [2, 3], 0]], [['hobgoblin', 2, 0], ['goblin_shaman', 2, 2]], [['goblin_chief', 1, 3, 'the warband\'s chief'], ['hobgoblin', 2, 0]]], at: [D.deep], note: 'Break the hobgoblin warband' }] },
  { k: 'c_hell_hounds', rank: 'gold', w: 2, patron: 'temple', lvl: 15, pay: [2400, 32], rep: { temple: 6 }, days: 10,
    title: 'Hell hounds in the hills', desc: 'Some fool in the hills called up demons he could not hold. He is ash, and the hounds he called are loose, setting the grass alight. Send them back where they came from.',
    stages: [{ fight: [[['hell_hound', 2, 0]], [['hell_hound', 2, 0], ['imp', 2, -7]]], at: [D.hills], note: 'Destroy the hell hounds' }] },
  { k: 'c_skeleton_host', rank: 'gold', w: 2, patron: 'temple', scale: [13, 20], pay: [2300, 30], rep: { temple: 5 }, days: 10,
    title: 'A skeleton host on the march', desc: 'Skeleton warriors in old armour are marching in step across the Katze Plains, as if somebody gave them orders. Break the column.',
    stages: [{ fight: [[['skeleton_warrior', 3, 0]], [['skeleton_warrior', 2, 0], ['skeleton_archer', 2, 0]], [['skeleton_warrior', 2, 2], ['wraith', 1, 0]]], at: [D.katze], note: 'Break the skeleton column' }] },
  { k: 'c_merc_company', rank: 'gold', w: 1, patron: 'erantel', scale: [13, 20], pay: [2500, 32], rep: { erantel: 5, underworld: -3 }, days: 10,
    title: 'A company gone bad', desc: 'A mercenary company that went unpaid after the last war has turned to holding up caravans. Their captain is a hard man to fight.',
    stages: [{ fight: [[['mercenary', [2, 3], 0]], [['merc_captain', 1, 0, 'the company\'s captain'], ['mercenary', 2, 0]]], at: [D.hills, D.plains], note: 'Break the mercenary company' }] },
  { k: 'c_graverobbers', rank: 'gold', w: 1, patron: 'temple', scale: [14, 20], pay: [2600, 34], rep: { temple: 6 }, days: 12,
    title: 'Grave-robbers in the dark', desc: 'Someone has been opening the barrows along the edge of the Katze Plains by night, and the bodies are not where they were laid. The temple wants to know who, and wants it stopped.',
    stages: [
      { visit: [D.katze, D.plains], note: 'Find the opened barrow', found: 'The stone has been levered off and the barrow is empty. Black candle wax on the step, and the prints of many bare feet walking away together, too evenly.' },
      { fight: [[['zombie', 3, 0], ['cultist', 1, 0]], [['ghoul', 2, 0], ['cultist', 1, 0]]], at: NEAR, note: 'Stop the cult\'s diggers' },
      { fight: [[['cultist', 1, 4, 'the cult\'s celebrant'], ['skeleton_warrior', 2, 0]]], at: NEAR, note: 'Stop the one who gives the orders' },
    ] },
  { k: 'c_ectoplasm', rank: 'gold', w: 1, patron: 'erantel', kind: 'bring', item: 'ectoplasm', n: [3, 5], each: 220, ptsBase: 18, days: 10,
    title: 'Ectoplasm for Lizzie Bareare', desc: 'The Bareare shop wants the stuff wraiths leave behind, for a potion it will not name.' },
  { k: 'c_troll_hides', rank: 'gold', w: 1, patron: 'erantel', kind: 'bring', item: 'troll_hide', n: [1, 2], each: 900, ptsBase: 18, days: 10,
    title: 'Troll hide for an armourer', desc: 'An armourer has a noble\'s order for troll-hide armour, which closes its own cuts. Bring the hide.' },
  // ---------------------------------------------------------------- platinum
  { k: 'c_quagoa_below', rank: 'platinum', w: 2, patron: 'dwarves', scale: [18, 25], pay: [5200, 55], rep: { dwarves: 8 }, gear: 'mid', days: 12,
    title: 'The quagoa below', desc: 'A dwarf prospecting party went into an old tunnel mouth in the foothills and only one came out. The quagoa have a lord with them.',
    stages: [
      { visit: [D.mtn], note: 'Find the tunnel the dwarves went into', found: 'Picks and a broken lantern in the tunnel mouth, and claw marks scored deep in the stone. The quagoa came up from somewhere nearby, and they came in numbers.' },
      { fight: [[['quagoa', 3, 2]], [['quagoa', 2, 2], ['quagoa_lord', 1, -2]]], at: NEAR, note: 'Fight through the quagoa' },
      { fight: [[['quagoa_lord', 1, 2, 'the quagoa lord'], ['quagoa', 2, 2]]], at: NEAR, note: 'Kill the quagoa lord' },
    ] },
  { k: 'c_cult_rite', rank: 'platinum', w: 2, patron: 'temple', scale: [18, 26], pay: [5600, 58], rep: { temple: 10 }, days: 10,
    title: 'A death-cult rite', desc: 'Cultists of the Zurrernorn kind are holding a rite on the Katze Plains to raise something worse than skeletons. Stop it before the night it is finished.',
    stages: [{ fight: [[['cultist', 3, 0]], [['cultist', 2, 0], ['ghoul', 2, 0]], [['cultist', 1, 4, 'the rite\'s high priest'], ['skeleton_warrior', 2, 0], ['wraith', 1, -2]]], at: [D.katze], note: 'Stop the rite' }] },
  { k: 'c_wraith_host', rank: 'platinum', w: 2, patron: 'temple', scale: [17, 24], pay: [5000, 52], rep: { temple: 8 }, days: 10,
    title: 'A host of wraiths', desc: 'Wraiths drift together out of the Katze fog after a battle, drawn by the dead. A whole host of them is gathering. Destroy it.',
    stages: [{ fight: [[['wraith', 2, 0]], [['wraith', 2, 0], ['ghoul', 2, 2]], [['wraith', 3, 0]]], at: [D.katze], note: 'Destroy the wraith host' }] },
  { k: 'c_troll_pack', rank: 'platinum', w: 2, patron: 'erantel', lvl: 20, pay: [6000, 60], rep: { erantel: 6 }, gear: 'mid', days: 12,
    title: 'Trolls in the foothills', desc: 'Not one troll but three have come down from the mountains with ogres at their heels. The foothill farms are empty already.',
    stages: [{ fight: [[['troll', 1, 0], ['ogre', 2, -9]], [['troll', 2, 0]]], at: [D.mtn, D.hills], note: 'Kill the trolls' }] },
  { k: 'c_false_knights', rank: 'platinum', w: 2, patron: 'crown', scale: [19, 26], pay: [5800, 60], rep: { crown: 8, carne: 4 }, gear: 'mid', days: 12,
    title: 'Knights who burn villages', desc: 'Riders in Imperial armour are burning frontier villages and killing everyone they catch. The Crown wants them stopped, and wants to know whose they really are.',
    stages: [
      { visit: [D.plains], note: 'Find the burned village', found: 'Every house burned, and the people herded into one and burned with it. The riders left a few alive on purpose, to tell it. Hoofprints head off in good order: these are trained men.' },
      { fight: [[['imperial', 2, 0], ['imperial_archer', 1, 0]], [['imperial', 2, 0]]], at: NEAR, note: 'Catch the riders' },
      { fight: [[['imperial_captain', 1, 2, 'the riders\' captain'], ['imperial', 2, 0]]], at: NEAR, note: 'Take their captain' },
    ] },
  { k: 'c_barrow_king', rank: 'platinum', w: 1, patron: 'temple', scale: [18, 24], pay: [5400, 56], rep: { temple: 8 }, days: 12,
    title: 'The barrow-guard', desc: 'An old king\'s barrow at the edge of the Katze has opened, and the guard that was buried with him has walked out of it in its armour.',
    stages: [{ fight: [[['skeleton_warrior', 3, 0]], [['skeleton_warrior', 2, 1], ['skeleton_archer', 2, -2]], [['skeleton_warrior', 1, 4, 'the barrow-king'], ['wraith', 2, -2]]], at: [D.katze], note: 'Lay the barrow-guard back down' }] },
  { k: 'c_mithril_ore', rank: 'platinum', w: 1, patron: 'dwarves', kind: 'bring', item: 'mithril_ore', n: [2, 4], each: 900, ptsBase: 30, days: 12, rep: { dwarves: 4 },
    title: 'Mithril for the smiths', desc: 'E-Rantel\'s best smith will forge for the guild\'s mithril plates if somebody brings the ore. Quagoa lords hoard it.' },
  // ---------------------------------------------------------------- mithril
  { k: 'c_frost_trail', rank: 'mithril', w: 2, patron: 'dwarves', scale: [26, 32], pay: [11000, 110], rep: { dwarves: 10 }, gear: 'late', days: 14,
    title: 'Rimescale', desc: 'A shepherds\' village in the foothills was found frozen solid, people and all, in the middle of summer. The dwarves say it is a frost dragon come down from the peaks. Find it and kill it.',
    stages: [
      { visit: [D.mtn], note: 'Find the frozen village', found: 'Frost lies thick on the roofs and a shepherd stands frozen in mid-stride. Something enormous dragged its belly through the snow, uphill. Wolves have followed its kills.' },
      { fight: [[['dire_wolf', 3, -6]], [['dire_wolf', 2, -4]]], at: NEAR, note: 'Get past the wolves that follow it' },
      { fight: [[['frost_dragon', 1, 0, 'Rimescale']]], at: NEAR, note: 'Kill Rimescale' },
    ] },
  { k: 'c_hell_gate', rank: 'mithril', w: 2, patron: 'temple', scale: [24, 31], pay: [10000, 100], rep: { temple: 12 }, days: 12,
    title: 'A gate left open', desc: 'Whoever drew the circle in the hills drew it badly. Hell hounds and imps are still coming through it, more every night. Kill what came through and the temple will close it.',
    stages: [{ fight: [[['hell_hound', 3, 0]], [['hell_hound', 2, 0], ['imp', 3, -8]], [['hell_hound', 2, 2], ['imp', 2, -8]]], at: [D.hills], note: 'Kill what came through the gate' }] },
  { k: 'c_quagoa_warren', rank: 'mithril', w: 1, patron: 'dwarves', scale: [24, 30], pay: [9800, 95], rep: { dwarves: 10 }, gear: 'late', days: 12,
    title: 'The warren under the foothills', desc: 'The quagoa have dug a warren under the foothills big enough for two lords. The dwarves want it collapsed, and the lords dead first.',
    stages: [{ fight: [[['quagoa_lord', 2, 0]], [['quagoa', 4, -4]], [['quagoa_lord', 1, 2], ['quagoa', 3, -4]]], at: [D.mtn], note: 'Clear the quagoa warren' }] },
  { k: 'c_lich_pair', rank: 'mithril', w: 1, patron: 'temple', lvl: 24, pay: [12000, 115], rep: { temple: 12 }, items: [['scroll_fireball', 2]], days: 12,
    title: 'Two liches and their guard', desc: 'Two elder liches have taken up together in the Katze fog, each with an escort of armoured dead. They cast the third tier, and they work as a pair.',
    stages: [{ fight: [[['elder_lich', 1, 0], ['skeleton_warrior', 2, -8]], [['elder_lich', 1, 0], ['skeleton_warrior', 2, -8]]], at: [D.katze], note: 'Destroy both liches' }] },
  { k: 'c_shadow_stalkers', rank: 'mithril', w: 2, patron: 'erantel', scale: [26, 32], pay: [10500, 105], rep: { erantel: 10 }, gear: 'late', days: 12,
    title: 'Shadows in the deep forest', desc: 'Woodcutters vanish from the deep forest without a cry, and the ones who come back say their own shadows moved. Demons, says the temple: shadow demons, and hell hounds with them.',
    stages: [{ fight: [[['shadow_demon', 1, 0], ['hell_hound', 2, -6]], [['shadow_demon', 2, -2]]], at: [D.deep], note: 'Kill the shadow demons' }] },
  { k: 'c_scripture_team', rank: 'mithril', w: 1, patron: 'crown', lvl: 28, pay: [12500, 120], rep: { crown: 12, theocracy: -6 }, gear: 'late', days: 12,
    title: 'Foreign agents on Kingdom soil', desc: 'A team of the Theocracy\'s Scripture has been seen in the hills with no leave to be there. Whatever they are hunting, the Crown wants them gone, and quietly.',
    stages: [{ fight: [[['scripture', 2, 0], ['imperial_mage', 1, -4]], [['scripture', 1, 4, 'the team\'s captain'], ['scripture', 2, 0]]], at: [D.hills, D.edge], note: 'Drive out the Scripture team' }] },
  // ---------------------------------------------------------------- orichalcum
  { k: 'c_death_knight', rank: 'orichalcum', w: 2, patron: 'temple', lvl: 35, pay: [20000, 170], rep: { temple: 15, erantel: 8 }, gear: 'late', days: 14,
    title: 'A Death Knight on the plains', desc: 'A Death Knight walks the Katze Plains: a legend of the old stories, a knight of the dead whose victims rise to serve it. One killed a whole Imperial patrol yesterday.',
    stages: [{ fight: [[['death_knight', 1, 0], ['skeleton_warrior', 2, -20]], [['skeleton_warrior', 3, -18], ['wraith', 1, -15]]], at: [D.katze], note: 'Destroy the Death Knight' }] },
  { k: 'c_soul_eaters', rank: 'orichalcum', w: 2, patron: 'temple', lvl: 34, pay: [22000, 180], rep: { temple: 15 }, gear: 'late', days: 14,
    title: 'Soul Eaters hunting together', desc: 'Not one Soul Eater but two, hunting together in the fog. A single one once emptied a city. The Theocracy has asked the guild for help, quietly.',
    stages: [{ fight: [[['soul_eater', 1, 0]], [['soul_eater', 1, 0], ['skeleton_warrior', 2, -22]]], at: [D.katze], note: 'Destroy the Soul Eaters' }] },
  { k: 'c_dragon_drake', rank: 'orichalcum', w: 1, patron: 'dwarves', scale: [30, 37], pay: [19000, 165], rep: { dwarves: 12 }, gear: 'late', days: 14,
    title: 'A dragon in the passes', desc: 'A frost dragon has taken the high pass the dwarves trade over and will not let a mule by. It must be killed or the pass is closed for the year.',
    stages: [{ fight: [[['dire_wolf', 3, -10]], [['frost_dragon', 1, 0]]], at: [D.mtn], note: 'Kill the frost dragon in the pass' }] },
  { k: 'c_lich_conclave', rank: 'orichalcum', w: 1, patron: 'temple', scale: [28, 36], pay: [18000, 160], rep: { temple: 14 }, days: 14,
    title: 'A conclave of the dead', desc: 'Three elder liches meeting in the fog. Liches do not meet to talk. Whatever they are making, unmake it.',
    stages: [{ fight: [[['elder_lich', 1, 0], ['wraith', 2, -4]], [['elder_lich', 1, 0], ['skeleton_warrior', 2, -4]], [['elder_lich', 1, 2], ['ghoul', 3, -6]]], at: [D.katze], note: 'Destroy the conclave' }] },
  { k: 'c_bad_circle', rank: 'orichalcum', w: 2, patron: 'temple', scale: [32, 38], pay: [19500, 168], rep: { temple: 14 }, gear: 'late', days: 14,
    title: 'What came out of the circle', desc: 'A noble\'s court mage drew a summoning circle in the hills to impress his master. Nobody has seen either of them since, and the hill grass is burning in a ring.',
    stages: [
      { visit: [D.hills], note: 'Find the circle', found: 'A ring of burned grass forty paces across, the circle chalked inside it still smoking. In the middle, what is left of a court mage. Tracks lead away that are not a man\'s.' },
      { fight: [[['shadow_demon', 2, 0]], [['hell_hound', 3, -2]]], at: NEAR, note: 'Kill what it summoned' },
      { fight: [[['shadow_demon', 1, 4, 'the thing from the circle'], ['hell_hound', 2, -4]]], at: NEAR, note: 'Kill the thing from the circle' },
    ] },
  { k: 'c_renegade_general', rank: 'orichalcum', w: 1, patron: 'crown', scale: [30, 37], pay: [19000, 165], rep: { crown: 12, empire: 4 }, gear: 'late', days: 14,
    title: 'The renegade general', desc: 'An Imperial general refused to come home after the last war and has kept his knights in the field, living off Kingdom farms. Both crowns would be glad to see him gone.',
    stages: [{ fight: [[['imperial', 3, 0]], [['imperial_mage', 2, 0], ['imperial', 1, 0]], [['imperial_captain', 1, 6, 'the renegade general'], ['imperial', 2, 2]]], at: [D.plains, D.hills], note: 'Break the renegade general\'s knights' }] },
  { k: 'c_soul_harvest', rank: 'orichalcum', w: 1, patron: 'temple', scale: [33, 38], pay: [21000, 175], rep: { temple: 15 }, gear: 'late', days: 14,
    title: 'A village without souls', desc: 'A village at the edge of the Katze was found with every one of its people still in bed, unharmed, and dead. The temple knows what does that.',
    stages: [
      { visit: [D.katze], note: 'Find where it went', found: 'A trail of dead grass leads into the fog, and the birds will not cross it. The fog is thicker here, and colder, and there are shapes in it.' },
      { fight: [[['wraith', 3, -10]], [['skeleton_warrior', 3, -18]]], at: NEAR, note: 'Get through the dead that follow it' },
      { fight: [[['soul_eater', 1, 0, 'the soul-harvester'], ['wraith', 2, -10]]], at: NEAR, note: 'Destroy the Soul Eater' },
    ] },
  // ---------------------------------------------------------------- adamantite
  { k: 'c_bone_wyrm', rank: 'adamantite', w: 2, patron: 'erantel', lvl: 40, pay: [36000, 260], rep: { erantel: 15, temple: 10 }, gear: 'end', days: 16,
    title: 'A Skeletal Dragon over the Katze', desc: 'A Skeletal Dragon has been seen circling the Katze fog with a Death Knight walking beneath it. Spells of the sixth tier and lower do nothing to it. The city council has never paid this much.',
    stages: [{ fight: [[['skeletal_dragon', 1, 0], ['death_knight', 1, -4]]], at: [D.katze], note: 'Bring down the Skeletal Dragon' }] },
  { k: 'c_death_host', rank: 'adamantite', w: 2, patron: 'crown', scale: [38, 46], pay: [34000, 250], rep: { crown: 10, temple: 10 }, gear: 'end', days: 16,
    title: 'The Black Procession', desc: 'Things are marching out of the Katze fog in a column: Death Knights, Soul Eaters, liches. Nobody knows what calls them. The Crown has asked the guild for its best.',
    stages: [
      { visit: [D.katze], note: 'Find the column\'s trail', found: 'The ground is trampled flat and frozen in a road twenty paces wide. Nothing grows on it. It runs towards the living.' },
      { fight: [[['death_knight', 2, 0]], [['soul_eater', 2, 0]]], at: NEAR, note: 'Break the column\'s vanguard' },
      { fight: [[['death_knight', 1, 2], ['elder_lich', 2, 0]]], at: NEAR, note: 'Destroy whatever leads it' },
    ] },
  { k: 'c_dragon_pair', rank: 'adamantite', w: 1, patron: 'dwarves', scale: [38, 46], pay: [35000, 255], rep: { dwarves: 15 }, gear: 'end', days: 16,
    title: 'A mated pair of frost dragons', desc: 'Two frost dragons have nested in the peaks above the foothills. A pair defends its nest to the death.',
    stages: [{ fight: [[['frost_dragon', 1, 0]], [['frost_dragon', 1, 2]]], at: [D.mtn], note: 'Kill both frost dragons' }] },
  { k: 'c_shadow_court', rank: 'adamantite', w: 1, patron: 'crown', scale: [40, 47], pay: [36000, 258], rep: { crown: 14 }, gear: 'end', days: 16,
    title: 'The shadow court', desc: 'Shadow demons have been riding in the shadows of the Crown\'s own messengers, listening. Somebody sent them. Find where they gather and end it.',
    stages: [{ fight: [[['shadow_demon', 2, 0]], [['shadow_demon', 2, 0], ['hell_hound', 2, -4]], [['shadow_demon', 1, 6, 'the shadow court\'s master'], ['shadow_demon', 1, 0]]], at: [D.edge, D.deep], note: 'Break the shadow court' }] },
  { k: 'c_knights_master', rank: 'adamantite', w: 1, patron: 'temple', lvl: 44, pay: [40000, 280], rep: { temple: 16, erantel: 8 }, gear: 'end', days: 16,
    title: 'Two Death Knights and their master', desc: 'Two Death Knights walk side by side out of the fog, and behind them, an elder lich old enough to have made them both. A Soul Eater carries it.',
    stages: [{ fight: [[['death_knight', 2, -4]], [['elder_lich', 1, 0, 'their master'], ['soul_eater', 1, -6]]], at: [D.katze], note: 'Destroy the Death Knights\' master' }] },
  // ---------------------------------------------------------------- sealed: Calamity (above Adamantite)
  { k: 's_twin_wyrms', rank: 'adamantite', tier: 'calamity', w: 2, patron: 'crown', scale: [44, 55], pay: [70000, 380], rep: { crown: 15, erantel: 15 }, gear: 'end', days: 20,
    title: 'Two bone wyrms', desc: 'Sealed by the guildmaster. Two Skeletal Dragons fly together over the Katze. If they come to E-Rantel, its walls mean nothing.',
    stages: [{ fight: [[['skeletal_dragon', 1, 0]], [['skeletal_dragon', 1, 0], ['death_knight', 1, -4]]], at: [D.katze], note: 'Destroy both Skeletal Dragons' }] },
  { k: 's_nation_breaker', rank: 'adamantite', tier: 'calamity', w: 2, patron: 'crown', scale: [45, 55], pay: [72000, 400], rep: { crown: 15, temple: 15 }, gear: 'end', days: 20,
    title: 'An army of the dead', desc: 'Sealed by the guildmaster. Not a column: an army. Death Knights by the handful, Soul Eaters, and something on bone wings above them.',
    stages: [{ fight: [[['death_knight', 3, 0]], [['soul_eater', 3, 0]], [['skeletal_dragon', 1, 2], ['elder_lich', 2, 0]]], at: [D.katze], note: 'Break the army of the dead' }] },
  // ---------------------------------------------------------------- sealed: Cataclysm
  { k: 's_ice_throne', rank: 'adamantite', tier: 'cataclysm', w: 2, patron: 'dwarves', scale: [58, 70], pay: [140000, 550], rep: { dwarves: 20 }, gear: 'end', days: 24,
    title: 'The Ice-Throne dragon', desc: 'Sealed. The dwarves speak of a frost dragon so old its name is a curse in their tongue. It has woken, and its brood is with it.',
    stages: [
      { visit: [D.mtn], note: 'Find where it has made its throne', found: 'A whole hillside glazed in ice, and in the ice, the shapes of everything that was standing on it.' },
      { fight: [[['frost_dragon', 2, -6]]], at: NEAR, note: 'Kill its brood' },
      { fight: [[['frost_dragon', 1, 4, 'the Ice-Throne dragon']]], at: NEAR, note: 'Kill the Ice-Throne dragon' },
    ] },
  { k: 's_fallen_order', rank: 'adamantite', tier: 'cataclysm', w: 2, patron: 'theocracy', scale: [56, 68], pay: [130000, 520], rep: { theocracy: 10, temple: 20 }, gear: 'end', days: 24,
    title: 'Death Knights of a fallen order', desc: 'Sealed. A whole order of knights died in the Katze fog two hundred years ago. They have risen, in rank and file, still under their banner.',
    stages: [{ fight: [[['death_knight', 3, 0]], [['death_knight', 2, 2], ['soul_eater', 2, 0]], [['death_knight', 1, 4, 'the order\'s grandmaster'], ['skeletal_dragon', 1, 0]]], at: [D.katze], note: 'Destroy the fallen order' }] },
  // ---------------------------------------------------------------- sealed: Legend
  { k: 's_grave_king', rank: 'adamantite', tier: 'legend', w: 2, patron: 'theocracy', scale: [78, 92], pay: [300000, 800], rep: { theocracy: 15, temple: 25 }, gear: 'end', days: 30,
    title: 'The Grave-King of the deep fog', desc: 'Sealed. Out of the deepest Katze fog, where the oldest dead keep a count, a lich in grave-moss walks with knights of rusted plate. The Theocracy says the last time this happened a nation ended.',
    stages: [{ fight: [[['fog_knight', 2, -4]], [['chain_wraith', 2, -4], ['fog_knight', 1, -4]], [['grave_lich', 1, 2, 'the Grave-King'], ['fog_knight', 2, -4]]], at: [D.katze], note: 'Destroy the Grave-King' }] },
];

// ------------------------------------------------------------------ wanted posters
// One poster template per plate (and two above Adamantite): a felon or a beast with a name, a guard about them, and
// a price. Each posted poster rolls its own name and spot.
const FELONS = [
  // [rank, tier, leader mid, guards, scale, pay [coin, pts], crimes, w]
  ['copper', null, 'bandit', [['bandit', [1, 2], -1]], [3, 6], [160, 6], ['robbing farm carts on the Carne road', 'stealing horses from the Roadside Waystation', 'cutting purses at the market and knifing a watchman who gave chase']],
  ['iron', null, 'bandit', [['bandit_archer', 2, -1], ['bandit', 1, 0]], [5, 10], [420, 11], ['holding up the coach on the south road', 'burning a farm that would not pay them', 'murdering a tax collector of the Crown']],
  ['silver', null, 'mercenary', [['soldier', 2, 1], ['mercenary', 1, -1]], [9, 14], [1100, 20], ['deserting from the Royal Army with the pay chest', 'selling Crown weapons to bandits', 'killing two of the city watch']],
  ['gold', null, 'cultist', [['skeleton_warrior', 2, -2], ['cultist', 1, -2]], [13, 19], [2600, 34], ['raising the dead of a whole village', 'selling children to a death cult', 'poisoning a well at Hollin']],
  ['platinum', null, 'imperial_mage', [['mercenary', 2, -4], ['imperial_mage', 1, -4]], [18, 25], [5800, 60], ['burning down a merchant house with its family inside', 'murdering a magic caster of the Imperial Academy for her grimoire', 'the massacre at a waystation inn']],
  ['mithril', null, 'merc_captain', [['mercenary', 3, -6]], [24, 31], [11000, 110], ['leading a company that wiped out a village', 'twenty-three murders, by their own count', 'the ambush of a Kingdom noble\'s escort']],
  ['orichalcum', null, 'worker', [['worker', 2, -4], ['imperial_mage', 1, -6]], [30, 37], [20000, 175], ['killing an orichalcum team in their sleep', 'the theft of a noble house\'s heirlooms, and every servant who saw it', 'murders for hire in three cities']],
  ['adamantite', null, 'scripture', [['scripture', 2, -4], ['worker', 1, -4]], [38, 46], [36000, 260], ['turning on their own order and slaughtering a temple', 'a massacre of refugees on the south road', 'killing a Theocracy cardinal']],
  ['adamantite', 'calamity', 'cultist', [['death_knight', 2, -6], ['elder_lich', 1, -4]], [45, 55], [75000, 400], ['raising an army of the dead from a battlefield', 'binding Death Knights to their will', 'the Night of Ashes at a border town']],
];
const BEASTS = [
  // [rank, tier, mid, guards, scale or fixed lvl, pay, areas, about]
  ['copper', null, 'dire_wolf', [['wolf', 2, -3]], [4, 7], [180, 7], [D.edge, D.plains], 'a wolf the size of a pony that has taken more sheep than anyone can count, and a shepherd boy'],
  ['iron', null, 'boar', [['boar', 2, -2]], [6, 10], [450, 11], [D.edge, D.deep], 'a boar grown huge and mean in the deep forest, that has killed three hunters'],
  ['silver', null, 'ogre', [['goblin', 3, -6], ['ogre', 1, -2]], [10, 15], [1200, 21], [D.deep, D.hills], 'an ogre that leads a goblin rabble and eats what it catches'],
  ['gold', null, 'troll', [['ogre', 2, -8]], [18, 22], [2800, 36], [D.mtn, D.hills], 'a troll old enough to be grey, which has eaten a whole shepherd family'],
  ['gold', null, 'hell_hound', [['hell_hound', 2, -2]], [14, 19], [2400, 32], [D.hills], 'the leader of a pack of hell hounds that sets the hill grass alight on its hunts'],
  ['platinum', null, 'elder_lich', [['skeleton_warrior', 2, -8], ['wraith', 1, -8]], [22, 27], [6500, 65], [D.katze], 'an elder lich that keeps a lantern of souls and has taken two villages\' dead into its service'],
  ['platinum', null, 'quagoa_lord', [['quagoa', 3, -6]], [18, 24], [5400, 56], [D.mtn], 'a quagoa lord whose clan has killed every dwarf on the foothill trail this season'],
  ['mithril', null, 'frost_dragon', [['dire_wolf', 2, -12]], [28, 33], [12500, 120], [D.mtn], 'a frost dragon that has frozen a mountain village and taken its herds'],
  ['mithril', null, 'soul_eater', [['skeleton_warrior', 2, -20]], 34, [14000, 135], [D.katze], 'a Soul Eater that has eaten the souls of a whole Imperial patrol'],
  ['orichalcum', null, 'death_knight', [['skeleton_warrior', 3, -20]], [35, 40], [21000, 180], [D.katze], 'a Death Knight whose every victim rises to follow it'],
  ['adamantite', null, 'skeletal_dragon', [['death_knight', 1, -4]], [40, 46], [38000, 270], [D.katze], 'a Skeletal Dragon that no spell has scratched'],
  ['adamantite', 'cataclysm', 'skeletal_dragon', [['skeletal_dragon', 1, -6], ['death_knight', 2, -6]], [58, 70], [140000, 560], [D.katze], 'the oldest bone wyrm in the fog, with its kin about it'],
];
// What a town pays for a felon of a level, as on its posters (the pay of the poster whose felons are nearest that
// level): { coin, pts }. Players on the wanted posters are paid for this way too (game/coopwanted.js).
export function felonPayFor(lvl) {
  let best = FELONS[0], bd = Infinity;
  for (const F of FELONS) {
    const [lo, hi] = F[4], d = lvl < lo ? lo - lvl : lvl > hi ? lvl - hi : 0;
    if (d < bd || (d === 0 && bd === 0)) { best = F; bd = d; }
  }
  return { coin: best[5][0], pts: best[5][1] };
}
for (const [rank, tier, mid, guards, sc, pay, crimes] of FELONS) {
  CONTRACTS.push({ k: `w_felon_${tier || rank}`, rank, tier: tier || undefined, w: 2, poster: 'felon', patron: rank === 'copper' || rank === 'iron' ? 'erantel' : 'crown', scale: sc, pay, days: 14,
    crimes, title: 'Wanted: $', desc: '', stages: [{ fight: [[[mid, 1, 2, '$'], ...guards]], at: [D.hills, D.plains, D.edge, D.marsh], note: 'Find $ and bring them to justice' }] });
}
for (const [rank, tier, mid, guards, sc, pay, at, about] of BEASTS) {
  CONTRACTS.push({ k: `w_beast_${mid}_${tier || rank}`, rank, tier: tier || undefined, w: 1.5, poster: 'beast', patron: rank === 'copper' || rank === 'iron' ? 'carne' : 'erantel', ...(Array.isArray(sc) ? { scale: sc } : { lvl: sc }), pay, days: 14,
    about, title: 'Wanted: $', desc: '', stages: [{ fight: [[[mid, 1, 0, '$'], ...guards]], at, note: 'Hunt down $' }] });
}

// ------------------------------------------------------------------ making one
// A piece of equipment of a tier (beginner .. end), not one of the story's own or a World Item.
const GEAR = {};
for (const [id, it] of Object.entries(ITEMS)) {
  if (!it.tier || it.set || it.canon || it.worldItem || it.savior || it.cursed || it.lore || it.relic || it.gift || it.rarity === 'divine') continue; // relic: this game's own Legends, found where data/legends.js puts them; gift: one person's to give
  if (!['weapon', 'armor', 'shield', 'helm', 'cloak', 'acc'].includes(it.type) && !it.slot) continue;
  (GEAR[it.tier] ||= []).push(id);
}
export function gearOf(tier, r) { const L = GEAR[tier]; return L?.length ? r.pick(L) : null; }
// The ranks of the contracts that can pay with this piece (for where an item comes from: ui.js gearSources).
export function gearContractRanks(id) {
  const tier = Object.keys(GEAR).find((t) => GEAR[t].includes(id));
  return tier ? [...new Set(CONTRACTS.filter((t) => t.gear === tier).map((t) => t.rank))] : [];
}

// Whoever posted it thinks better of you for it: their standing rises more the higher the work, on top of any the
// template names.
function patronRep(tpl) {
  const rep = { ...(tpl.rep || {}) };
  if (tpl.patron && FACTIONS[tpl.patron] && rep[tpl.patron] == null) rep[tpl.patron] = 1 + Math.ceil(tierIndex(tpl.tier || tpl.rank) / 2);
  return rep;
}
export const patronName = (id) => FACTIONS[id]?.name || null;
// The quest a template makes (the board's: state 'board'), with its spots picked and its names rolled.
export function makeContract(tpl, r) {
  if (tpl.kind === 'bring') {
    const n = r.int(tpl.n[0], tpl.n[1]);
    return { kind: 'bring', title: `${tpl.title} (${n})`, desc: tpl.desc, patron: tpl.patron, target: { item: tpl.item, n }, reward: { coin: tpl.each * n, pts: tpl.ptsBase + Math.floor(n / 2), rep: patronRep(tpl) }, days: tpl.days };
  }
  if (tpl.kind === 'deliver') {
    return { kind: 'deliver', title: tpl.title, desc: tpl.desc, patron: tpl.patron, target: { npc: tpl.npc, item: tpl.item }, give: [[tpl.item, 1]], reward: { coin: tpl.pay[0], pts: tpl.pay[1], rep: patronRep(tpl) }, days: tpl.days };
  }
  const name = tpl.poster === 'felon' ? felonName(r) : tpl.poster === 'beast' ? beastName(r, tpl.stages[0].fight[0][0][0]) : null;
  const put = (s) => (name ? s.replaceAll('$', name) : s);
  let prev = null;
  const stages = [];
  for (const st of tpl.stages) {
    const site = st.at === NEAR && prev ? pickSite(r, [prev.key, 'plains_day', 'hills', 'forest_edge', 'forest_deep', 'mountains', 'katze', 'marsh'], prev, [60, 120]) : pickSite(r, st.visit || st.at || [D.plains]);
    if (!site) return null;
    prev = site;
    const groups = st.fight ? st.fight.map((g) => g.map(([mid, n, dl, nm]) => [mid, Array.isArray(n) ? r.int(n[0], n[1]) : n, dl || 0, nm ? put(nm) : undefined])) : null;
    stages.push({ visit: !!st.visit, note: put(st.note), found: st.found || null, site, groups });
  }
  const mons = [...new Set(stages.flatMap((s) => (s.groups || []).flat().map(([m]) => m)))];
  const R = { coin: tpl.pay[0], pts: tpl.pay[1], rep: patronRep(tpl), items: [...(tpl.items || [])] };
  const gear = tpl.gear ? gearOf(tpl.gear, r) : null;
  if (gear) R.items.push([gear, 1]);
  let desc = tpl.desc;
  const lead = stages[0].groups?.[0]?.[0];
  if (tpl.poster === 'felon') {
    const crime = r.pick(tpl.crimes);
    const alive = r.chance(0.3) ? 'only' : 'any';
    desc = `${alive === 'only' ? 'WANTED ALIVE' : 'WANTED, DEAD OR ALIVE'}: ${name}, for ${crime}. Last seen in ${stages[0].site.where}, with a few of their own about them. ${alive === 'only' ? 'The Crown wants them alive for trial: brought in dead, the bounty is halved.' : 'Brought in alive, the bounty is half as much again.'}`;
    return { kind: 'hunt', poster: 'felon', bounty: { name, alive, mid: lead[0] }, title: put(tpl.title), desc, patron: tpl.patron, target: { monster: mons, name }, stages, stage: 0, killed: [], lvl: tpl.lvl ?? null, scale: tpl.scale ? { lo: tpl.scale[0], hi: tpl.scale[1] } : null, reward: R, days: tpl.days };
  }
  if (tpl.poster === 'beast') desc = `WANTED: ${name}, ${tpl.about}. Last seen in ${stages[0].site.where}. Bring proof of the kill.`;
  return { kind: 'hunt', poster: tpl.poster || undefined, bounty: name ? { name, beast: true, mid: lead[0] } : undefined, title: put(tpl.title), desc: put(desc), patron: tpl.patron, target: { monster: mons, name: name || undefined }, stages, stage: 0, killed: [], lvl: tpl.lvl ?? null, scale: tpl.scale ? { lo: tpl.scale[0], hi: tpl.scale[1] } : null, reward: R, days: tpl.days };
}
// The board's templates (sim/quests.js BOARD_TEMPLATES): each makes its quest with make(r).
export const CONTRACT_TEMPLATES = CONTRACTS.map((tpl) => ({ k: tpl.k, rank: tpl.rank, tier: tpl.tier, w: tpl.w, poster: tpl.poster, npc: tpl.npc, contract: true, make: (r) => makeContract(tpl, r) }));

// ------------------------------------------------------------------ while it is yours
export const VISIT_R = 12; // paces: close enough to find what is there
export const curStage = (q) => q.stages?.[q.stage] || null;
// Repair duplicate copies of the same posting without merging unrelated jobs.
export function reconcileHunts(quests) {
  const byId = new Map();
  return quests.filter(q => {
    if (q.kind !== 'hunt' || q.state !== 'active' || !q.id) return true;
    const first = byId.get(q.id);
    if (!first) { byId.set(q.id, q); return true; }
    if (q.stage > first.stage || finished(q)) Object.assign(first, q);
    else if (q.stage === first.stage && !finished(first)) {
      for (const gi of q.killed) groupBeaten(first, gi);
    }
    return false;
  });
}

// Final groups remain recorded across saves. A replayed victory cannot advance a second time.
export function finished(q) {
  const st = curStage(q);
  return q.progress > 0 || (q.stage === q.stages?.length - 1 && !!st?.groups?.length && groupsLeft(q) === 0);
}
export function groupSite(st, gi, attempt = 0) {
  const a = gi / st.groups.length * Math.PI * 2 + 0.6 + attempt * 0.35;
  const r = st.groups.length > 1 ? Math.max(0, 13 - (attempt >> 1) * 3) : 0;
  return { x: Math.round(st.site.x + Math.sin(a) * r), z: Math.round(st.site.z + Math.cos(a) * r) };
}
export function groupsLeft(q) { const st = curStage(q); return st?.groups ? st.groups.filter((g, gi) => !q.killed.includes(gi)).length : 0; }
// You came to a visit stage's spot: on to the next stage. Returns the text of what you found, or null.
export function visitAt(q, x, z) {
  const st = curStage(q);
  if (!st?.visit || q.progress) return null;
  if (Math.hypot(st.site.x - x, st.site.z - z) > VISIT_R) return null;
  advance(q);
  return st.found;
}
// A group of the current fight stage beaten. Returns 'stage' (on to the next), 'done' (all of it) or null.
export function groupBeaten(q, gi) {
  const st = curStage(q);
  if (!st?.groups?.[gi] || finished(q) || q.killed.includes(gi)) return null;
  q.killed.push(gi);
  if (groupsLeft(q)) return null;
  return advance(q);
}
function advance(q) {
  if (q.stage + 1 < q.stages.length) { q.killed = []; q.stage++; return 'stage'; }
  q.progress = 1; // reported at the guild: questReady
  return 'done';
}
// A wanted felon beaten: what you did with them (alive, dead, or let go) sets the pay. Returns the reward as paid.
export function bountyPay(q) {
  const R = q.reward || {}, B = q.bounty;
  if (!B || B.beast) return R;
  const k = B.took === 'alive' ? (B.alive === 'only' ? 1 : 1.5) : B.alive === 'only' ? 0.5 : 1;
  return { ...R, coin: Math.round((R.coin || 0) * k), pts: Math.max(1, Math.round((R.pts || 0) * (B.took === 'alive' ? 1.2 : 1))) };
}
// The bribe a beaten felon offers to be let go.
export const bribe = (q) => Math.round((q.reward?.coin || 0) * 0.6);
// The felon's own level (their group's lead, as packMembers makes it).
export function felonLevel(q) {
  const B = q.bounty;
  for (const st of q.stages || []) for (const g of st.groups || []) for (const m of g) if (m[3] === B?.name) return packMembers(q, [m])[0][1];
  return q.lvl ?? q.scale?.lo ?? 1;
}
// Brought in alive, a felon is still dangerous. Bound and marched back, they wait for their chance, slip the rope and
// go for you while the others are not looking: you alone, caught off guard (game.js felonBreaksFree). How likely:
// about one in three for a felon near your own strength, less the more you outmatch them (never under one in eight),
// more for quick hands: a cutpurse's, a hired knife's, a deserter's.
const QUICK_HANDS = { bandit: 0.08, worker: 0.1, mercenary: 0.04, merc_captain: 0.04 };
export function escapeChance(q, plvl) {
  const B = q.bounty;
  if (!B || B.beast) return 0;
  const p = 0.33 - (plvl - felonLevel(q)) * 0.006;
  return Math.round(Math.min(0.6, Math.max(0.12, p) + (QUICK_HANDS[B.mid] || 0)) * 100) / 100;
}
// When they try it, if they will: some way back towards E-Rantel, 15 to 45 minutes after they were bound (or at the
// guild's door, if you are quicker). rnd: a number in [0, 1) for the chance, and one for the time.
export function escapePlan(q, plvl, t, rnd = Math.random) {
  if (rnd() >= escapeChance(q, plvl)) return null;
  return { at: t + Math.round((15 + rnd() * 30) * 60) };
}
export function progressText(q) {
  const st = curStage(q);
  if (finished(q) && q.hs) return 'Done'; // (Hellsing's: he is there, game/hunter.js)
  if (finished(q)) return q.bounty && !q.bounty.beast ? `${q.bounty.name} ${q.bounty.took === 'dead' ? 'is dead' : 'taken alive'}. Report to the guild` : 'Done. Report to the guild';
  if (!st) return '';
  const n = q.stages.length > 1 ? `Stage ${q.stage + 1} of ${q.stages.length}: ` : '';
  if (st.visit) return `${n}${st.note}, in ${st.site.where}`;
  const all = st.groups.length, left = groupsLeft(q);
  return `${n}${st.note}${all > 1 ? ` (${left} of ${all} groups left)` : ''}, in ${st.site.where}`;
}
// The level shown for it: fixed, or the band it scales in (and, given your party's level, what it would be now).
export function levelText(q, plv) {
  if (!q.scale) return q.lvl != null ? `Level ${q.lvl}, fixed` : '';
  if (q.scaled) return `Level ${q.lvl} (set to your party when taken)`;
  const now = plv != null ? levelFor(q, plv) : null;
  return `Scales to your party: level ${q.scale.lo} to ${q.scale.hi}${now != null ? ` (${now} for you now)` : ''}`;
}
// Sealed tiers done, for the next tier's seal.
export function noteSealedDone(S, q) { if (q.tier && SEALED[q.tier]) (S.sealedDone ||= {})[q.tier] = (S.sealedDone[q.tier] || 0) + 1; }
