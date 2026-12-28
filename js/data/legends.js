// Legends and World weapons of this game's own (the owner's ask: "3 legendary weapons for every type of weapon, and
// 1 world weapon of every type of weapon... all world equipment, period, should be hidden behind bosses... level 90").
// Every weapon type has three Legends and one World weapon here, on top of the story's own (data/canon_gear.js) and
// the Bard's two legend instruments (data/gear.js). All the names, looks, powers, guardians and places are this
// game's own invention; none is from the story.
//   Legends, tier A (levels 32-35): sold in shops once your guild rank is high enough (LEGEND_SHOPS)
//   Legends, tier B (levels 46-49): dropped now and then by the strongest monsters that come back (LEGEND_DROPS)
//   Legends, tier C (levels 58-61): carried by the World weapon's guardian, dropped when it falls (and, rarely, by
//     the monster that drops the same type's tier B)
//   World weapons (level 85): one in each sealed reliquary (RELIC_CHESTS), behind a level-90 guardian and its
//     level-90 escorts (RELIC_SITES, sim/quests.js LOCATIONS relic_*, world/structures.js relicPlan). The seal
//     breaks when the guardian falls. Each grants a power of its own (LEGEND_ABILITIES).
// Stats follow one curve (legendStats): a longsword at level L does [4 + 0.3L, 9 + 0.5L] (which is where the story's
// Divine blades sit), every other kind a fixed share of it; a World weapon has 10% more again.
import { OVERHAUL } from './overhaul.js';
import { GUN_RATIO } from './guns.js';
import { GUN_LEGEND_KINDS, GUN_SPECS, GUN_LEGEND_ABILITIES, gunGuardians, GUN_SITES, GUN_LEGEND_SHOPS, GUN_LEGEND_DROPS } from './gunlegends.js';
import { SHIELD_LEGEND_KINDS, SHIELD_SPECS, SHIELD_LEGEND_ABILITIES, shieldStats, shieldGuardians, SHIELD_SITES, SHIELD_LEGEND_SHOPS, SHIELD_LEGEND_DROPS } from './shieldlegends.js';
import { NEW_KINDS, NEW_RATIO, NEW_SPECS, NEW_LEGEND_ABILITIES, newGuardians, NEW_SITES, NEW_LEGEND_SHOPS, NEW_LEGEND_DROPS } from './newlegends.js';

export const LEGEND_TIERS = { A: 32, B: 46, C: 58, W: 85 };
const RATIO = { dagger: 0.75, shortsword: 0.8, longsword: 1, greatsword: 1.4, handaxe: 0.85, battleaxe: 1.15, greataxe: 1.45, mace: 0.95, club: 0.9, spear: 1.05,
  halberd: 1.3, shortbow: 0.85, longbow: 1, staff: 0.4, wand: 0.3, katana: 1, musket: 1.3, pistol: 0.95, shuriken: 0.8, kunai: 0.85, whip: 0.85 };
export const LEGEND_KINDS = ['dagger', 'shortsword', 'longsword', 'greatsword', 'handaxe', 'battleaxe', 'greataxe', 'mace', 'club', 'spear', 'halberd', 'shortbow',
  'longbow', 'staff', 'wand', 'wraps', 'knuckles', 'katana', 'musket', 'pistol', 'shuriken', 'kunai', 'whip', 'instrument'];
if (OVERHAUL) { Object.assign(RATIO, NEW_RATIO); LEGEND_KINDS.push(...NEW_KINDS); } // the overhaul's eight new kinds (data/newlegends.js)
if (OVERHAUL) { Object.assign(RATIO, GUN_RATIO); LEGEND_KINDS.push(...GUN_LEGEND_KINDS); } // the six new kinds of gun (data/gunlegends.js)
if (OVERHAUL) LEGEND_KINDS.push(...SHIELD_LEGEND_KINDS); // and shields, which are not a weapon at all (data/shieldlegends.js)

// Damage (and Spell power or Presence) for a kind at a level.
export function legendStats(kind, L, world = false) {
  const k = world ? 1.1 : 1, r = (v) => Math.round(v * k);
  if (kind === 'shield') return shieldStats(L, world);
  if (kind === 'knuckles') return { dmg: [r(2 + 0.1 * L), r(4 + 0.17 * L)] }; // added to the bare fist (character.js fistDamage)
  if (kind === 'wraps') return { dmg: [r(1 + 0.06 * L), r(2 + 0.12 * L)] };
  if (kind === 'instrument') return { dmg: [2 + Math.floor(L / 30), 6 + Math.floor(L / 15)], pres: r(0.5 * L + 1) };
  const q = RATIO[kind] * k, o = { dmg: [Math.round((4 + 0.3 * L) * q), Math.round((9 + 0.5 * L) * q)] };
  if (kind === 'staff') o.matk = r(8 + 0.55 * L);
  if (kind === 'wand') o.matk = r(4 + 0.35 * L);
  if (kind === 'orb' || kind === 'grimoire') o.matk = r(6 + 0.45 * L); // one hand, like a wand, but no use at all up close
  if (kind === 'scepter') { o.matk = r(3 + 0.25 * L); o.heal = r(5 + 0.35 * L); }
  if (kind === 'scythe') o.matk = r(3 + 0.2 * L);
  return o;
}

// [kind, tier, id, name, { vis/metal, item fields, w: weapon overrides }, desc]. look: what the plain model shows (the
// weapon's own model is in render/legend_models.js).
const SPECS = [
  // ---------------------------------------------------------------- dagger
  ['dagger', 'A', 'mirrorfang', 'Mirrorfang', { metal: 'mithril', w: { crit: 16 }, eva: 4, onHits: [['blind', 0.25, 2]] },
    'A narrow blade polished until it is more mirror than steel. Point it at a foe in daylight and it throws the sun in their eyes.'],
  ['dagger', 'B', 'widows_kiss', 'Widow\'s Kiss', { metal: 'dark', w: { crit: 14 }, onHits: [['poison', 0.4, 3, 10], ['fester', 0.25, 3]] },
    'A black stiletto with a hollow blade, filled through a pin in its pommel. What it leaves in a wound will not let the wound close.'],
  ['dagger', 'C', 'last_breath', 'Last Breath', { metal: 'dark', w: { crit: 18 }, extra: ['negative', 12], mods: { critDmg: 0.5, killHeal: 0.1 } },
    'A grey knife that grows cold when someone near it is dying. Its owner breathes easier for every life it ends.'],
  ['dagger', 'W', 'last_thread', 'The Last Thread', { metal: 'dark', w: { crit: 25, critMult: 2.5 }, extra: ['negative', 15], onHits: [['bleed', 0.4, 3, 14]], mods: { ignoreDef: 0.3, critDmg: 0.5 }, grants: ['last_thread_cut'] },
    'A needle of a knife with a single silver thread wound round its grip, which never frays. The tale is that it was made to cut the thread every life hangs by.'],
  // ---------------------------------------------------------------- shortsword
  ['shortsword', 'A', 'noon_gladius', 'Gladius of the Noon Sun', { metal: 'gold', extra: ['holy', 8], mods: { bane: { undead: 0.3 } } },
    'A short gilded blade, warm in the hand at any hour. The dead flinch from it as from midday.'],
  ['shortsword', 'B', 'tidecaller', 'Tidecaller', { metal: 'cold', extra: ['cold', 11], onHits: [['wet', 0.5, 2], ['slow', 0.25, 2]] },
    'A sea-green blade that is always beaded with water. Every cut leaves its mark soaked and heavy.'],
  ['shortsword', 'C', 'wyrmtongue', 'Wyrmtongue', { metal: 'flame', eva: 4, extra: ['fire', 14], onHits: [['burn', 0.35, 3, 12]] },
    'A forked red blade hammered, the smith swore, from a dragon\'s tongue. It hisses when it is drawn.'],
  ['shortsword', 'W', 'evernoon', 'Evernoon', { metal: 'gold', extra: ['holy', 16], mods: { bane: { undead: 0.4, demon: 0.3 }, regen: 0.03, immune: ['blind'] }, grants: ['evernoon_flare'] },
    'A short sword that carries the noon with it: its bearer walks in a little circle of midday even at midnight, and nothing that hides from the sun can stand near it.'],
  // ---------------------------------------------------------------- longsword
  ['longsword', 'A', 'vow_of_ash', 'Vow of Ash', { metal: 'flame', extra: ['fire', 8], mods: { counter: 0.12 } },
    'A knight\'s sword whose blade is grey as ash and still warm. It strikes back at anyone who strikes its bearer, as its first owner swore to.'],
  ['longsword', 'B', 'stormsplitter', 'Stormsplitter', { metal: 'mithril', extra: ['lightning', 11], onHits: [['stun', 0.15, 1]] },
    'A pale blade with a jagged line of blue down its fuller, where it was struck by lightning in the forge and kept it.'],
  ['longsword', 'C', 'kingsmourn', 'Kingsmourn', { metal: 'dark', extra: ['negative', 13], mods: { atkPct: 0.15, drain: 0.12 } },
    'A black longsword with a crown worked into its guard, upside down. It killed a king once, and has been hungry since.'],
  ['longsword', 'W', 'skyrender', 'Skyrender', { metal: 'mithril', w: { acc: 10 }, extra: ['lightning', 15], mods: { atkPct: 0.2, ignoreDef: 0.3 }, grants: ['skyrender_cleave'] },
    'A long blade of white metal with the sky moving in it, clouds and all. Swung hard enough, the old story says, it cut the sky over the Plains in two.'],
  // ---------------------------------------------------------------- greatsword
  ['greatsword', 'A', 'gravewarden', 'Gravewarden', { metal: 'steel', mdef: 6, extra: ['holy', 9], mods: { bane: { undead: 0.35 } } },
    'A plain, enormous blade with prayers for the dead etched along both edges. Carried by the knights who kept the old cemeteries.'],
  ['greatsword', 'B', 'titanbone', 'Titanbone', { metal: 'bone', onHits: [['stun', 0.2, 1]], mods: { atkPct: 0.12 } },
    'A greatsword carved from a single bone of something much larger than a man. It weighs what a horse does and hits like one.'],
  ['greatsword', 'C', 'cindercrown', 'Cindercrown', { metal: 'flame', resist: { fire: 0.75 }, extra: ['fire', 15], onHits: [['burn', 0.4, 3, 12]] },
    'A greatsword whose crossguard is a ring of iron flames, always glowing. Its bearer stands in fire a little easier.'],
  ['greatsword', 'W', 'worldsunder', 'Worldsunder', { metal: 'adamantite', hpPct: 0.1, mods: { atkPct: 0.2, fort: 10 }, grants: ['worldsunder_quake'] },
    'A slab of dark stone-grey metal taller than its bearer, with a crack running down its middle that glows when it strikes the ground. The ground remembers it.'],
  // ---------------------------------------------------------------- handaxe
  ['handaxe', 'A', 'hearthguard', 'Hearthguard', { metal: 'steel', def: 4, extra: ['fire', 6], mods: { counter: 0.1 } },
    'A woodsman\'s axe with a brass hearth-mark on its cheek, made to keep a family\'s door. It answers every blow aimed at whoever holds it.'],
  ['handaxe', 'B', 'rimefang_hatchet', 'Rimefang Hatchet', { metal: 'cold', extra: ['cold', 11], onHits: [['slow', 0.3, 2], ['frozen', 0.1, 1]] },
    'A hatchet with an edge of blue ice that does not melt. What it bites goes stiff and slow.'],
  ['handaxe', 'C', 'bloodroot', 'Bloodroot', { metal: 'iron', onHits: [['bleed', 0.45, 3, 12]], mods: { drain: 0.12 } },
    'An axe whose haft is a living root, red under the bark. It drinks from every wound it opens, and the root grows.'],
  ['handaxe', 'W', 'homeward_moon', 'The Homeward Moon', { metal: 'mithril', extra: ['cold', 14], mods: { atkPct: 0.15, move: 1 }, grants: ['homeward_throw'] },
    'A crescent of moon-pale metal on a short haft. Thrown, it goes out and comes home again like the moon does, and it has never once been lost.'],
  // ---------------------------------------------------------------- battleaxe
  ['battleaxe', 'A', 'thornbark', 'Thornbark', { metal: 'wood', onHits: [['bleed', 0.25, 2, 8]], mods: { counter: 0.15 } },
    'An axe head that was grown inside a thorn tree and cut out with the wood still round it. Anyone who strikes its bearer catches on the thorns.'],
  ['battleaxe', 'B', 'warlords_due', 'Warlord\'s Due', { metal: 'orichalcum', mods: { atkPct: 0.12, killHeal: 0.1, immune: ['fear'] } },
    'A gilded war axe that passed from warlord to warlord, each taking it from the last. It gives back strength for every foe it fells.'],
  ['battleaxe', 'C', 'skullfire', 'Skullfire', { metal: 'flame', extra: ['fire', 14], onHits: [['fear', 0.2, 2]] },
    'A black axe with a skull riveted to its head, whose sockets burn. Foes who see it coming tend to stop coming.'],
  ['battleaxe', 'W', 'kingsfall', 'Kingsfall', { metal: 'dark', extra: ['negative', 15], mods: { atkPct: 0.2, ignoreDef: 0.25, crit: 8 }, grants: ['kingsfall_cleave'] },
    'A heavy black axe with seven notches cut in its haft, one for each crown it has brought down. Armour opens under it like a door.'],
  // ---------------------------------------------------------------- greataxe
  ['greataxe', 'A', 'ironwake', 'Ironwake', { metal: 'adamantite', mods: { ignoreDef: 0.35 } },
    'A greataxe of dark adamantite with an edge like a ship\'s prow. Plate splits ahead of it the way water does.'],
  ['greataxe', 'B', 'avalanche', 'Avalanche', { metal: 'cold', extra: ['cold', 12], onHits: [['slow', 0.35, 2], ['stun', 0.12, 1]] },
    'A double-bladed axe of white iron from the high Azerlisia, cold enough to frost the hands that hold it. It comes down like the snow does.'],
  ['greataxe', 'C', 'red_harvest', 'Red Harvest', { metal: 'dark', onHits: [['bleed', 0.4, 3, 14]], mods: { atkPct: 0.12, drain: 0.15 } },
    'A reaping axe the colour of old blood. Every swing is a harvest, and its bearer is fed by it.'],
  ['greataxe', 'W', 'red_tithe', 'The Red Tithe', { metal: 'dark', hpPct: 0.1, extra: ['negative', 15], mods: { atkPct: 0.2, drain: 0.2 }, grants: ['tithe_reap'] },
    'A greataxe with a blade like a red half-moon and a tithe-box built into its head. It takes a tenth of every life near it, and keeps its bearer with it.'],
  // ---------------------------------------------------------------- mace
  ['mace', 'A', 'pilgrims_mercy', 'Pilgrim\'s Mercy', { metal: 'gold', heal: 6, extra: ['holy', 8], mods: { bane: { undead: 0.25 } } },
    'A pilgrim\'s mace with a sunburst head. Its bearer\'s prayers heal a little better for carrying it, and the dead feel it more.'],
  ['mace', 'B', 'thundercall', 'Thundercall', { metal: 'mithril', extra: ['lightning', 11], onHits: [['stun', 0.2, 1]] },
    'A flanged mace that hums before a storm. Every blow lands with a clap of thunder.'],
  ['mace', 'C', 'reliquary_mace', 'Reliquary Mace', { metal: 'gold', heal: 8, mdef: 8, extra: ['holy', 14], mods: { bane: { undead: 0.35, demon: 0.25 } } },
    'A mace whose head is a gold reliquary with a saint\'s finger-bone inside, seen through a crystal window. Demons and the dead cannot bear it near.'],
  ['mace', 'W', 'last_toll', 'The Last Toll', { metal: 'gold', heal: 10, extra: ['sonic', 15], mods: { fort: 10, immune: ['fear', 'charm'] }, grants: ['last_toll_peal'] },
    'A mace whose head is a small bronze bell, cracked. Struck, it rings the toll that is rung for the dead, and everyone near it hears it in their bones.'],
  // ---------------------------------------------------------------- club
  ['club', 'A', 'oakheart_cudgel', 'Oakheart Cudgel', { metal: 'wood', hpPct: 0.06, mods: { regen: 0.03 } },
    'A cudgel cut from the heart of a lightning-struck oak, still green inside. Its bearer heals the way a tree does.'],
  ['club', 'B', 'giants_knucklebone', 'Giant\'s Knucklebone', { metal: 'bone', w: { acc: -4 }, onHits: [['stun', 0.18, 1]], mods: { atkPct: 0.15 } },
    'One knuckle of a giant\'s finger, as long as a man\'s arm, with a grip wound round its narrow end. Crude, heavy and very hard.'],
  ['club', 'C', 'starfall_cudgel', 'Starfall Cudgel', { metal: 'dark', extra: ['arcane', 14], onHits: [['blind', 0.2, 2]] },
    'A knotted club with a fallen star set in its head, a black stone that glitters with points of light. It strikes with a flash.'],
  ['club', 'W', 'mountains_root', 'The Mountain\'s Root', { metal: 'wood', hpPct: 0.15, def: 10, mods: { regen: 0.03 }, grants: ['rootquake'] },
    'A club of stone-hard root torn, they say, from under a mountain, with earth still packed in its knots. Where it strikes the ground, the ground strikes back.'],
  // ---------------------------------------------------------------- spear
  ['spear', 'A', 'herons_bill', 'Heron\'s Bill', { metal: 'steel', w: { acc: 8 }, onHits: [['bleed', 0.2, 2, 8]], mods: { crit: 6 } },
    'A long, needle-thin spearhead on a white ash shaft. Patient and exact, like the bird it is named for.'],
  ['spear', 'B', 'stormlance', 'Stormlance', { metal: 'mithril', extra: ['lightning', 12], onHits: [['stun', 0.15, 1]] },
    'A lance with a blue-white head that crackles in wet weather. Every thrust is a lightning strike.'],
  ['spear', 'C', 'dragonsbane_pike', 'Dragonsbane Pike', { metal: 'adamantite', resist: { fire: 0.75 }, extra: ['cold', 12], mods: { bane: { dragon: 0.5, beast: 0.2 } } },
    'A pike made by a dragon-hunting order long gone, its head hooked to catch between scales. It keeps the fire off its bearer.'],
  ['spear', 'W', 'starpiercer', 'Starpiercer', { metal: 'mithril', extra: ['arcane', 15], mods: { ignoreDef: 0.35, crit: 6 }, grants: ['starpiercer_charge'] },
    'A spear whose head is a sliver of a falling star, still trailing light. Thrown at the sky, the tale says, it came down with a star on its point.'],
  // ---------------------------------------------------------------- halberd
  ['halberd', 'A', 'watchmans_vigil', 'Watchman\'s Vigil', { metal: 'steel', def: 5, mods: { counter: 0.15 } },
    'The halberd of a watch-captain who held a gate alone for a night and a day. It does not let anyone past without paying for it.'],
  ['halberd', 'B', 'crescent_moon', 'Crescent Moon', { metal: 'mithril', extra: ['cold', 12], onHits: [['slow', 0.25, 2]] },
    'A pale halberd whose blade is a thin crescent. Moonlight seems to gather on it.'],
  ['halberd', 'C', 'headsmans_moon', 'Headsman\'s Moon', { metal: 'dark', onHits: [['bleed', 0.35, 3, 14]], mods: { critDmg: 0.4, crit: 8 } },
    'An executioner\'s pole-blade, broad and black, with a moon worked into the socket. It does not need a second stroke.'],
  ['halberd', 'W', 'horizon_reaper', 'Horizon Reaper', { metal: 'flame', extra: ['fire', 15], mods: { atkPct: 0.2, counter: 0.15 }, grants: ['horizon_sweep'] },
    'A halberd with a blade as long as a man\'s arm, the colour of a sunset. Swung, it draws a line of fire round its bearer as far as the horizon, or so it looks.'],
  // ---------------------------------------------------------------- shortbow
  ['shortbow', 'A', 'sparrowhawk', 'Sparrowhawk', { metal: 'wood', w: { crit: 10, acc: 6 }, mods: { move: 1 } },
    'A small recurve bow of horn and sinew, quick to draw and quicker to carry. Hunters on foot swear by it.'],
  ['shortbow', 'B', 'nightjar', 'Nightjar', { metal: 'dark', eva: 4, extra: ['negative', 9], onHits: [['blind', 0.25, 2]] },
    'A black bow strung with something that is not gut. Its arrows fly in silence and darken the eyes they pass.'],
  ['shortbow', 'C', 'galeharp', 'Galeharp', { metal: 'wood', mods: { range: 2, crit: 6 } },
    'A bow whose string sings like a harp when it is drawn. The wind carries its arrows twice as far as they ought to go.'],
  ['shortbow', 'W', 'hundredwind', 'Hundredwind', { metal: 'wood', w: { crit: 12 }, extra: ['lightning', 12], mods: { range: 2, crit: 8, move: 1 }, grants: ['hundredwind_volley'] },
    'A short bow of pale wood with a hundred tiny feathers set in its grip. Loosed, one arrow goes out as many, and the wind brings them all home.'],
  // ---------------------------------------------------------------- longbow
  ['longbow', 'A', 'yewheart', 'Yewheart', { metal: 'wood', mods: { regen: 0.02, range: 1 } },
    'A longbow cut from the heart of a yew a thousand years old. It still grows, a little, and so does its archer\'s strength.'],
  ['longbow', 'B', 'emberfletch', 'Emberfletch', { metal: 'flame', extra: ['fire', 12], onHits: [['burn', 0.35, 3, 10]] },
    'A red longbow whose string glows like a coal when it is drawn. Its arrows catch fire in flight.'],
  ['longbow', 'C', 'moonsilver_longbow', 'Moonsilver Longbow', { metal: 'mithril', extra: ['holy', 13], mods: { range: 1, bane: { undead: 0.3 } } },
    'A longbow of silvered wood that shines faintly at night. Its arrows find the dead in the dark.'],
  ['longbow', 'W', 'farstar', 'Farstar', { metal: 'gold', w: { acc: 10 }, extra: ['holy', 15], mods: { range: 3, crit: 6 }, grants: ['farstar_fall'] },
    'A great bow strung with a thread of starlight. An arrow from it goes up out of sight and comes down, a long way off, as a falling star.'],
  // ---------------------------------------------------------------- staff
  ['staff', 'A', 'ashen_crook', 'Ashen Crook', { metal: 'wood', mp: 40, mods: { mpRegen: 0.03, dmgType: { fire: 0.15 } } },
    'A shepherd\'s crook of burnt wood, ember-red in its cracks. Fire comes easily to whoever leans on it.'],
  ['staff', 'B', 'tidemoon_staff', 'Tidemoon Staff', { metal: 'mithril', mp: 60, mods: { mpPct: 0.1, dmgType: { cold: 0.2 } } },
    'A staff of pale driftwood crowned with a pearl the size of a fist, which waxes and wanes with the moon.'],
  ['staff', 'C', 'starwell_staff', 'Starwell Staff', { metal: 'dark', mp: 80, mods: { matkPct: 0.1, mpRegen: 0.04 } },
    'A black staff whose head is a hollow ring with a well of stars inside it. Mana pours out of it like water.'],
  ['staff', 'W', 'aeonwell', 'Aeonwell', { metal: 'mithril', mp: 150, mods: { matkPct: 0.15, mpRegen: 0.05, dmgType: { lightning: 0.15 } }, grants: ['aeon_tempest'] },
    'A staff of white wood with a sphere of water held above its head, in which a storm turns that never ends. Its bearer can let the storm out.'],
  // ---------------------------------------------------------------- wand
  ['wand', 'A', 'quillwand', 'Quillwand', { metal: 'wood', w: { acc: 6 }, mods: { mpRegen: 0.02 } },
    'A wand made from a scholar\'s quill, its nib still inked. It writes spells on the air.'],
  ['wand', 'B', 'emberwand', 'Emberwand', { metal: 'flame', extra: ['fire', 9], mods: { dmgType: { fire: 0.2 } } },
    'A short rod of red glass with a coal sealed inside. Fire spells cast through it burn hotter.'],
  ['wand', 'C', 'voidthorn', 'Voidthorn', { metal: 'dark', extra: ['negative', 11], mods: { matkPct: 0.08, dmgType: { negative: 0.2 } } },
    'A wand like a black thorn, cold enough to sting. Death magic comes through it sharper.'],
  ['wand', 'W', 'word_of_ending', 'Word of Ending', { metal: 'dark', mp: 80, extra: ['arcane', 14], mods: { matkPct: 0.15, mpRegen: 0.03 }, grants: ['word_of_ending_spell'] },
    'A wand of grey stone carved with a single word nobody can read twice. Spoken through it, the word ends things.'],
  // ---------------------------------------------------------------- wraps
  ['wraps', 'A', 'pilgrims_wraps', 'Pilgrim\'s Wraps', { metal: 'wood', eva: 6, mods: { regen: 0.02 } },
    'Linen wraps written over with a pilgrim\'s prayers. They have walked a long way and taken no harm.'],
  ['wraps', 'B', 'tigerstripe_wraps', 'Tigerstripe Wraps', { metal: 'wood', crit: 8, onHits: [['bleed', 0.25, 2, 10]], mods: { critDmg: 0.3 } },
    'Hand wraps dyed in tiger stripes, with a little iron sewn into the knuckles. They fight like the animal.'],
  ['wraps', 'C', 'windwalker_wraps', 'Windwalker Wraps', { metal: 'wood', eva: 10, mods: { move: 1, crit: 5 } },
    'Grey wraps light as smoke. Whoever wears them moves before they mean to.'],
  ['wraps', 'W', 'hundred_hand_bindings', 'Hundred-Hand Bindings', { metal: 'gold', eva: 10, extra: ['holy', 12], mods: { atkPct: 0.15, crit: 10, move: 1 }, grants: ['hundred_hands'] },
    'Gold-threaded bindings worn by a monk who, they say, struck a hundred times between two heartbeats. Wound on, the hands remember how.'],
  // ---------------------------------------------------------------- knuckles
  ['knuckles', 'A', 'iron_lotus', 'Iron Lotus', { metal: 'steel', def: 4, mods: { counter: 0.15 } },
    'Knuckles shaped like a closed lotus, each petal a guard. They turn a blow and send one back.'],
  ['knuckles', 'B', 'dragonfist', 'Dragonfist', { metal: 'flame', extra: ['fire', 11], onHits: [['burn', 0.3, 3, 10]] },
    'Knuckles cast in the shape of a dragon\'s jaw closing over the fist. Its teeth are hot.'],
  ['knuckles', 'C', 'mountainbreaker', 'Mountainbreaker', { metal: 'adamantite', onHits: [['stun', 0.15, 1]], mods: { ignoreDef: 0.3, atkPct: 0.1 } },
    'A heavy bar of adamantite across the fist. Stone breaks under it, and so does armour.'],
  ['knuckles', 'W', 'heavenshaker', 'Heavenshaker', { metal: 'gold', extra: ['lightning', 15], mods: { atkPct: 0.2, ignoreDef: 0.25 }, grants: ['heavenshaker_blow'] },
    'Gold knuckles crowned with storm-clouds of grey crystal. A blow from them is the thunder that follows the lightning.'],
  // ---------------------------------------------------------------- katana
  ['katana', 'A', 'falling_petal', 'Falling Petal', { metal: 'steel', w: { crit: 15 }, eva: 5, onHits: [['bleed', 0.2, 2, 8]] },
    'A slender blade with a pink hamon like drifting blossom. The wounds it leaves are fine as petals.'],
  ['katana', 'B', 'moonless_night', 'Moonless Night', { metal: 'dark', extra: ['negative', 11], mods: { drain: 0.08 } },
    'A katana with a blade as black as a night without a moon, and a guard of tarnished silver. It drinks the light.'],
  ['katana', 'C', 'stormfall_katana', 'Stormfall', { metal: 'mithril', extra: ['lightning', 14], onHits: [['stun', 0.15, 1]] },
    'A katana that leaves a crack of thunder behind it on the draw. Its hamon is a forked bolt.'],
  ['katana', 'W', 'unreturning_edge', 'The Unreturning Edge', { metal: 'cold', w: { crit: 20, critMult: 2.2 }, extra: ['cold', 15], mods: { critDmg: 0.4 }, grants: ['unreturning_draw'] },
    'A long katana in a white scabbard that is never seen drawn. Its swordsman crosses the ground in one step and the blade is sheathed again; what was in the way does not come back.'],
  // ---------------------------------------------------------------- musket
  ['musket', 'A', 'longshot', 'Longshot', { metal: 'steel', w: { acc: 10 }, mods: { range: 2 } },
    'A musket with a barrel half again as long as any other, rifled by a smith who would not say how. It reaches.'],
  ['musket', 'B', 'dragonmouth', 'Dragonmouth', { metal: 'flame', extra: ['fire', 13], onHits: [['burn', 0.35, 3, 12]] },
    'A musket whose muzzle is cast as a dragon\'s open mouth. The shot comes out burning.'],
  ['musket', 'C', 'silver_widow', 'Silver Widow', { metal: 'mithril', w: { pierce: 0.55 }, extra: ['holy', 13], mods: { bane: { undead: 0.35, demon: 0.25 } } },
    'A silver-chased musket that fires blessed silver. The dead and the damned do not get up from it.'],
  ['musket', 'W', 'doomsayer', 'Doomsayer', { metal: 'dark', w: { pierce: 0.7 }, extra: ['fire', 16], mods: { critDmg: 0.4 }, grants: ['doomsayer_shot'] },
    'A long black musket with words of doom engraved down its barrel. When it speaks, everything in its line hears.'],
  // ---------------------------------------------------------------- pistol
  ['pistol', 'A', 'duelists_pride', 'Duelist\'s Pride', { metal: 'gold', w: { crit: 12 }, mods: { counter: 0.12 } },
    'A gilt pistol with a mother-of-pearl grip, made for duels at dawn. Its owner always gets the second shot.'],
  ['pistol', 'B', 'hellcat', 'Hellcat', { metal: 'flame', extra: ['fire', 10], onHits: [['burn', 0.3, 2, 10]] },
    'A snub pistol with a cat\'s head on its hammer. It spits fire and scratches.'],
  ['pistol', 'C', 'gravecaller', 'Gravecaller', { metal: 'dark', extra: ['negative', 13], onHits: [['fear', 0.15, 2]], mods: { drain: 0.1 } },
    'A pistol of black iron with a coffin-shaped grip. Its report is a church bell\'s, and the shot takes a little life back with it.'],
  ['pistol', 'W', 'sixfold_verdict', 'The Sixfold Verdict', { metal: 'gold', w: { acc: 10 }, extra: ['holy', 15], mods: { crit: 10 }, grants: ['sixfold_verdict_shot'] },
    'A heavy six-barrelled pistol, gold and white, with a judge\'s scales on its grip. It hands down its verdict six times over.'],
  // ---------------------------------------------------------------- shuriken
  ['shuriken', 'A', 'snowpetal_star', 'Snowpetal', { metal: 'cold', extra: ['cold', 6], onHits: [['slow', 0.25, 2]] },
    'Six-pointed stars of frosted steel, each like a snowflake. The cold they leave slows the step.'],
  ['shuriken', 'B', 'crow_feathers', 'Crow Feathers', { metal: 'dark', eva: 5, onHits: [['blind', 0.25, 2]] },
    'Black steel blades shaped like crow feathers. A flight of them darkens the air, and the eyes.'],
  ['shuriken', 'C', 'thunder_lotus', 'Thunder Lotus', { metal: 'mithril', extra: ['lightning', 13], onHits: [['stun', 0.15, 1]] },
    'A throwing star that opens like a lotus in flight, crackling. It strikes with a snap of lightning.'],
  ['shuriken', 'W', 'myriad_star', 'The Myriad Star', { metal: 'gold', extra: ['arcane', 15], mods: { crit: 10, range: 1 }, grants: ['myriad_star_storm'] },
    'A star of gold with too many points to count, that hums when it spins. Thrown high, it comes down as a rain of itself.'],
  // ---------------------------------------------------------------- kunai
  ['kunai', 'A', 'shadowstitch', 'Shadowstitch', { metal: 'dark', onHits: [['root', 0.3, 2]] },
    'A black kunai that pins a shadow where it lands. Its owner cannot move until it is pulled free.'],
  ['kunai', 'B', 'ghost_needle', 'Ghost Needle', { metal: 'mithril', w: { crit: 14 }, mods: { ignoreDef: 0.3 } },
    'A kunai so thin it is barely there, that goes through armour as if the armour were not.'],
  ['kunai', 'C', 'hellfire_kunai', 'Hellfire Kunai', { metal: 'flame', extra: ['fire', 14], onHits: [['burn', 0.35, 3, 12]] },
    'A kunai with a red-hot blade that never cools. It sets what it strikes alight.'],
  ['kunai', 'W', 'moonless_step', 'Moonless Step', { metal: 'dark', eva: 12, extra: ['negative', 15], mods: { move: 1, crit: 8 }, grants: ['moonless_volley'] },
    'A kunai with a hollow ring that holds a scrap of darkness from a night with no moon. Its thrower goes into that darkness and is not seen again until they want to be.'],
  // ---------------------------------------------------------------- whip
  ['whip', 'A', 'briarlash', 'Briarlash', { metal: 'wood', onHits: [['bleed', 0.3, 2, 8], ['root', 0.15, 1]] },
    'A lash of living briar, its thorns still green. It catches and holds as it cuts.'],
  ['whip', 'B', 'stormlash', 'Stormlash', { metal: 'mithril', extra: ['lightning', 11], onHits: [['stun', 0.15, 1]] },
    'A whip of braided wire that carries a spark down its length and cracks like thunder.'],
  ['whip', 'C', 'hellchain', 'Hellchain', { metal: 'steel', extra: ['fire', 14], onHits: [['burn', 0.35, 3, 12]] },
    'A length of chain red-hot from end to end, on a grip that is mercifully cool.'],
  ['whip', 'W', 'dominion_leash', 'Leash of Dominion', { metal: 'gold', w: { range: 3 }, extra: ['arcane', 13], mods: { atkPct: 0.15, crit: 6 }, grants: ['dominion_lash'] },
    'A long lash of golden cord with a collar\'s clasp at its tip. Whatever it closes round obeys the hand that holds it, for a while.'],
  // ---------------------------------------------------------------- instrument (a Bard's)
  ['instrument', 'A', 'nightingale_flute', 'Nightingale Flute', { look: 'flute', metal: 'silver', eva: 4, mods: { traits: ['carry'], presPct: 0.1 } },
    'A silver flute that sings like a nightingale whether or not anyone is playing it. Its song carries a long way.'],
  ['instrument', 'B', 'earthsong_drum', 'Earthsong War Drum', { look: 'wardrum', metal: 'wood', w: { ranged: true, range: 3, dtype: 'sonic' }, hpPct: 0.05, mods: { traits: ['resonance'], presPct: 0.1 } },
    'A great war drum with a skin of something that lived underground. Its beat comes up through the feet.'],
  ['instrument', 'C', 'dawnsong_lyre', 'Dawnsong Lyre', { look: 'lyre', metal: 'gold', w: { ranged: true, range: 3, dtype: 'sonic' }, mods: { traits: ['harmony'], presPct: 0.12, immune: ['silence'] } },
    'A gold lyre that is tuned to the first light. Its songs mend what the night broke.'],
  ['instrument', 'W', 'choir_of_world', 'Choir of the World', { look: 'harp', metal: 'star', w: { ranged: true, range: 5, dtype: 'sonic' }, mods: { traits: ['harmony', 'encore'], presPct: 0.2, immune: ['silence'] }, grants: ['world_choir'] },
    'A great harp of dark wood strung with starlight. Played, every voice that has ever sung seems to sing with it.'],
];
if (OVERHAUL) SPECS.push(...NEW_SPECS);
if (OVERHAUL) SPECS.push(...GUN_SPECS);
if (OVERHAUL) SPECS.push(...SHIELD_SPECS);

// add(id, o) from items.js; W: the weapon kinds (items.js WEAPONS).
export function defineLegends(add, W) {
  const INSTRUMENT = { name: 'Instrument', dmg: [1, 3], range: 1, cls: 'simple', dtype: 'blunt', two: true, weight: 2, price: 0 };
  SPECS.forEach(([kind, tier, id, name, o, desc]) => {
    const { metal, look, w, crit: c0, ...rest } = o;
    if (kind === 'shield') { // worn on the off hand, and drawn by its own id (render/legend_shields.js)
      const L = tier === 'W' ? LEGEND_TIERS.W : LEGEND_TIERS[tier] + (LEGEND_KINDS.indexOf(kind) % 4), world = tier === 'W';
      add(id, { name, type: 'shield', slot: 'off', kind, ...legendStats(kind, L, world), ...rest, lvl: L, value: world ? 5000000 : Math.round((L * L * 120) / 100) * 100,
        rarity: world ? 'world' : 'legend', relic: true, legendTier: tier, ...(world ? { worldItem: true, grade: 'World Item (this game\'s own)' } : { grade: 'Legend (this game\'s own)' }), vis: { shield: id }, desc });
      return;
    }
    // critical chance is the weapon's own (shown on its Critical chance line), wherever the spec put it
    const crit = (w?.crit ?? (kind === 'instrument' ? 0 : W[kind].crit) ?? 0) + (c0 || 0) + (rest.mods?.crit || 0);
    if (rest.mods?.crit) { const { crit: _, ...m } = rest.mods; rest.mods = m; }
    const L = tier === 'W' ? LEGEND_TIERS.W : LEGEND_TIERS[tier] + (LEGEND_KINDS.indexOf(kind) % 4);
    const world = tier === 'W', instr = kind === 'instrument';
    const base = instr ? INSTRUMENT : W[kind];
    const s = legendStats(kind, L, world);
    const vis = instr ? look : base.vis;
    add(id, {
      name, type: 'weapon', slot: 'main', kind, weapon: { ...base, ...(instr ? { vis } : {}), ...(w || {}), ...(crit ? { crit } : {}) }, weight: base.weight,
      ...s, ...(s.pres ? { pres: s.pres + (rest.pres || 0) } : {}), ...rest,
      ...(instr ? { instrument: true, bard: true } : {}),
      lvl: L, value: world ? 5000000 : Math.round((L * L * 120) / 100) * 100,
      rarity: world ? 'world' : 'legend', relic: true, legendTier: tier,
      ...(world ? { worldItem: true, grade: 'World Item (this game\'s own)' } : { grade: 'Legend (this game\'s own)' }),
      vis: { weapon: vis, metal }, desc,
    });
  });
}
export const LEGEND_IDS = SPECS.map((s) => s[2]);
export const legendOf = (kind, tier) => SPECS.find((s) => s[0] === kind && s[1] === tier)?.[2];

// ------------------------------------------------------------------ the World weapons' powers
// Usable while the weapon is held (character.js: an item's grants), whatever your classes. Foe-only areas are aimed at
// a foe (target 'enemy'); the two lines go through everyone in them, like a Gunner's Piercing Round.
export const LEGEND_ABILITIES = {
  last_thread_cut: { name: 'Cut the Last Thread', kind: 'melee', school: 'martial', item: 'last_thread', sp: 16, cd: 4, range: 1, power: 2.6, critBonus: 30, execute: 0.35, dtype: 'weapon', target: 'enemy',
    desc: 'The Last Thread. Cut an adjacent foe for 260% weapon damage with +30% critical chance. If that leaves anything but a boss below 35% HP, its thread is cut and it dies.' },
  evernoon_flare: { name: 'Evernoon', kind: 'melee', school: 'martial', item: 'evernoon', sp: 18, cd: 4, target: 'self', aoe: 2, power: 1.4, dtype: 'holy', status: [['blind', 0.5, 2]],
    desc: 'Evernoon. Noon breaks out round you: every foe within 2 cells takes 140% weapon damage as holy damage, with a 50% chance to be Blinded for 2 turns.' },
  skyrender_cleave: { name: 'Rend the Sky', kind: 'melee', school: 'martial', item: 'skyrender', sp: 20, cd: 4, range: 1, line: 8, power: 1.8, ignoreDef: 0.5, dtype: 'weapon', target: 'cell',
    desc: 'Skyrender. Cut the air itself: everyone in a straight line of 8 cells from you, allies included, takes 180% weapon damage, ignoring half their defence.' },
  worldsunder_quake: { name: 'Sunder the World', kind: 'melee', school: 'martial', item: 'worldsunder', sp: 22, cd: 4, target: 'self', aoe: 2, power: 1.7, push: 1, dtype: 'weapon', status: [['stun', 0.3, 1]],
    desc: 'Worldsunder. Drive the blade into the ground: every foe within 2 cells takes 170% weapon damage, is thrown back a cell and has a 30% chance to be Stunned for 1 turn.' },
  homeward_throw: { name: 'Homeward Moon', kind: 'ranged', school: 'martial', item: 'homeward_moon', sp: 12, cd: 3, range: 6, minRange: 2, power: 1.6, hits: 2, dtype: 'weapon', target: 'enemy',
    desc: 'The Homeward Moon. Throw it at a foe 2–6 cells away: it strikes going out and again coming home, each for 160% weapon damage, and is back in your hand.' },
  kingsfall_cleave: { name: 'Kingsfall', kind: 'melee', school: 'martial', item: 'kingsfall', sp: 18, cd: 4, range: 1, aoe: 1, power: 2.0, dtype: 'weapon', target: 'enemy', status: [['def_down', 1, 3, 0.3]],
    desc: 'Kingsfall. A cleave that brings down crowns: an adjacent foe and every foe next to it take 200% weapon damage, and their Defence falls by 30% for 3 turns.' },
  tithe_reap: { name: 'The Red Tithe', kind: 'melee', school: 'martial', item: 'red_tithe', sp: 20, cd: 4, target: 'self', aoe: 1, power: 1.8, lifesteal: 0.35, dtype: 'weapon',
    desc: 'The Red Tithe. Reap all round you: every adjacent foe takes 180% weapon damage, and you take back 35% of it as life.' },
  last_toll_peal: { name: 'The Last Toll', kind: 'melee', school: 'martial', item: 'last_toll', sp: 20, cd: 5, target: 'self', aoe: 2, power: 1.3, dtype: 'sonic', status: [['stun', 0.45, 1]],
    desc: 'The Last Toll. Ring the bell for the dead: every foe within 2 cells takes 130% weapon damage as sonic damage, with a 45% chance to be Stunned for 1 turn.' },
  rootquake: { name: 'Root and Stone', kind: 'melee', school: 'martial', item: 'mountains_root', sp: 20, cd: 4, range: 5, aoe: 2, power: 1.5, dtype: 'blunt', target: 'enemy', status: [['root', 0.5, 2]],
    desc: 'The Mountain\'s Root. Strike the ground and it heaves up under a foe within 5 cells: they and every foe within 2 cells of them take 150% weapon damage as blunt damage, with a 50% chance to be Rooted for 2 turns.' },
  starpiercer_charge: { name: 'Starpiercer', kind: 'melee', school: 'martial', item: 'starpiercer', sp: 18, cd: 4, range: 6, charge: true, power: 2.4, ignoreDef: 0.5, dtype: 'weapon', target: 'enemy',
    desc: 'Starpiercer. Run in a straight line at a foe 2–6 cells away and drive the star through them: 240% weapon damage, ignoring half their defence. The run is your move, so charge before moving.' },
  horizon_sweep: { name: 'Horizon Sweep', kind: 'melee', school: 'martial', item: 'horizon_reaper', sp: 20, cd: 4, target: 'self', aoe: 2, power: 1.6, dtype: 'weapon', status: [['burn', 0.4, 2, 14]],
    desc: 'Horizon Reaper. A sweep that draws the horizon round you: every foe within 2 cells takes 160% weapon damage, with a 40% chance to Burn for 2 turns.' },
  hundredwind_volley: { name: 'Hundredwind', kind: 'ranged', school: 'martial', item: 'hundredwind', sp: 18, cd: 4, range: 'weapon', aoe: 1, hits: 3, power: 0.8, dtype: 'weapon', target: 'enemy',
    desc: 'Hundredwind. One arrow goes out as many: a foe in range and every foe next to it are struck three times, each for 80% weapon damage (240% if all land).' },
  farstar_fall: { name: 'Farstar', kind: 'ranged', school: 'martial', item: 'farstar', sp: 20, cd: 5, range: 12, aoe: 2, power: 1.5, dtype: 'holy', target: 'enemy', ground: ['holy', 2],
    desc: 'Farstar. Loose an arrow into the sky; it falls as a star on a foe up to 12 cells away. They and every foe within 2 cells take 150% weapon damage as holy damage, and the ground burns with holy light for 2 turns.' },
  aeon_tempest: { name: 'Aeon Tempest', kind: 'spell', school: 'arcane', item: 'aeonwell', mp: 60, cd: 6, range: 9, aoe: 3, power: 2.2, base: 140, stat: 'matk', dtype: 'lightning', target: 'enemy', status: [['stun', 0.25, 1]],
    desc: 'Aeonwell. Let out the storm in the sphere over a foe within 9 cells: they and every foe within 3 cells take 140 + 220% of your Spell power as lightning damage, with a 25% chance to be Stunned.' },
  word_of_ending_spell: { name: 'Word of Ending', kind: 'spell', school: 'arcane', item: 'word_of_ending', mp: 50, cd: 5, range: 10, power: 3.0, base: 160, stat: 'matk', dtype: 'arcane', target: 'enemy', sure: true,
    desc: 'Word of Ending. Speak the word at one foe within 10 cells: 160 + 300% of your Spell power as arcane damage. It does not miss.' },
  hundred_hands: { name: 'A Hundred Hands', kind: 'melee', school: 'martial', item: 'hundred_hand_bindings', sp: 20, cd: 4, range: 1, hits: 8, power: 0.45, dtype: 'weapon', target: 'enemy',
    desc: 'Hundred-Hand Bindings. Eight blows between two heartbeats at an adjacent foe, each rolled on its own for 45% weapon damage (360% if all land).' },
  heavenshaker_blow: { name: 'Heavenshaker', kind: 'melee', school: 'martial', item: 'heavenshaker', sp: 18, cd: 4, range: 1, power: 2.6, push: 3, dtype: 'weapon', target: 'enemy', status: [['stun', 0.6, 1]],
    desc: 'Heavenshaker. One blow like thunder at an adjacent foe: 260% weapon damage, 3 cells of knockback and a 60% chance to Stun them for 1 turn.' },
  unreturning_draw: { name: 'The Unreturning Draw', kind: 'melee', school: 'martial', item: 'unreturning_edge', sp: 18, cd: 4, range: 6, charge: true, power: 2.8, critBonus: 40, dtype: 'weapon', target: 'enemy',
    desc: 'The Unreturning Edge. Cross the ground to a foe 2–6 cells away in one step, draw and sheathe: 280% weapon damage with +40% critical chance. The step is your move, so draw before moving.' },
  doomsayer_shot: { name: 'Doomsaying', kind: 'ranged', school: 'martial', item: 'doomsayer', sp: 18, cd: 4, range: 'weapon', line: 10, power: 2.2, ignoreDef: 0.8, dtype: 'weapon', target: 'cell',
    desc: 'Doomsayer. A shot that does not stop: everyone in a straight line of 10 cells, allies included, takes 220% weapon damage, ignoring 80% of their defence.' },
  sixfold_verdict_shot: { name: 'The Sixfold Verdict', kind: 'ranged', school: 'martial', item: 'sixfold_verdict', sp: 20, cd: 4, range: 'weapon', hits: 6, power: 0.6, dtype: 'weapon', target: 'enemy',
    desc: 'The Sixfold Verdict. All six barrels at one foe in range, each shot rolled on its own for 60% weapon damage (360% if all six land).' },
  myriad_star_storm: { name: 'Myriad Star', kind: 'ranged', school: 'martial', item: 'myriad_star', sp: 20, cd: 4, range: 6, aoe: 2, power: 1.2, dtype: 'weapon', target: 'enemy', status: [['bleed', 0.4, 3, 12]],
    desc: 'The Myriad Star. Throw it high over a foe within 6 cells and it comes down as a rain of stars: they and every foe within 2 cells take 120% weapon damage, with a 40% chance to Bleed.' },
  moonless_volley: { name: 'Moonless Step', kind: 'ranged', school: 'martial', item: 'moonless_step', sp: 18, cd: 4, range: 'weapon', hits: 3, power: 0.8, dtype: 'weapon', target: 'enemy', selfStatus: [['hidden', 1, 2]],
    desc: 'Moonless Step. Three kunai at one foe in range, each for 80% weapon damage, and you step into the dark: Hidden for 2 turns.' },
  dominion_lash: { name: 'Dominion', kind: 'melee', school: 'martial', item: 'dominion_leash', sp: 22, cd: 6, range: 3, power: 1.2, dtype: 'weapon', target: 'enemy', status: [['charm', 0.5, 2]],
    desc: 'Leash of Dominion. Close the leash round a foe within 3 cells: 120% weapon damage, and a 50% chance they are Charmed and fight for you for 2 turns.' },
  world_choir: { name: 'Choir of the World', kind: 'heal', school: 'song', item: 'choir_of_world', cd: 5, target: 'self', aoe: 5, allies: true, power: 1.6, base: 120, stat: 'pres', status: [['atk_up', 1, 3, 0.2], ['regen', 1, 3, 0.05]],
    desc: 'Choir of the World. Every voice that ever sang sings with you: you and every ally within 5 cells heal 120 + 160% of your Presence, deal 20% more damage for 3 turns and regenerate 5% HP a turn for 3 turns.' },
};
if (OVERHAUL) Object.assign(LEGEND_ABILITIES, NEW_LEGEND_ABILITIES);
if (OVERHAUL) Object.assign(LEGEND_ABILITIES, GUN_LEGEND_ABILITIES);
if (OVERHAUL) Object.assign(LEGEND_ABILITIES, SHIELD_LEGEND_ABILITIES);

// ------------------------------------------------------------------ guardians and their escorts (data/monsters.js)
// Every one is level 90 where it stands (sim/quests.js LOCATIONS relic_*), holds its ground until challenged, and
// never comes back once beaten. sig: the Legend it carries (and drops), drawn in its hand.
const G = (name, model, look, tags, o, desc) => ({ name, lvl: 90, model, look, tags: [...tags, 'boss'], coin: [6000, 12000], immune: ['fear', 'charm', 'sleep'], ...o, desc });
export const RELIC_MONSTERS = {
  // escorts of this game's own
  relic_golem: { name: 'Reliquary Golem', lvl: 70, model: 'golem', look: { armorCol: 0x6a6a72, skin: 0x7a7a80, scale: 1.6 }, tags: ['construct'], hp: 3.6, atk: 2.4, def: 3.0, eva: -5, move: 3,
    abilities: ['attack', 'power_strike', 'giant_stomp', 'iron_skin'], loot: [['gemstone', 0.4, 1, 1]], coin: [0, 0], dtype: 'blunt', resist: { slash: 0.75, pierce: 0.5, blunt: 1.25, poison: 0 },
    immune: ['poison', 'sleep', 'fear', 'charm', 'bleed'], desc: 'A stone guardian cut to keep a reliquary, with a socket in its chest where something of the relic\'s glows.' },
  sun_herald: { name: 'Sun Herald', lvl: 70, model: 'angel', look: { armorCol: 0xf8f0d0, metal: 'gold', scale: 1.3 }, tags: ['angel'], hp: 2.8, atk: 2.2, def: 1.8, mag: 1.8, move: 5, flying: true,
    abilities: ['attack', 'holy_smite', 'light_healing', 'protection'], loot: [], coin: [0, 0], dtype: 'holy', resist: { holy: 0, negative: 1.5 }, immune: ['fear', 'charm'],
    desc: 'A winged herald in gold-white plate that answers to a relic of the sun, not to any god.' },
  // the guardians, one to a World weapon
  thread_cutter: G('The Thread-Cutter', 'eight_edge', { armorCol: 0x1a1a22, weapon: 'dagger', metal: 'dark', sig: 'last_breath', scale: 1.8 }, ['demon'],
    { hp: 8.0, atk: 3.2, def: 1.8, eva: 28, move: 6, abilities: ['backstab', 'assassinate', 'poison_blade', 'shadow_step', 'last_thread_cut', 'evasion'], dtype: 'pierce', resist: { negative: 0.5 } },
    'A many-armed thing in grey wrappings that keeps the Last Thread. It has cut more lives short than anyone has counted.'),
  noon_sentinel: G('The Noon Sentinel', 'angel', { armorCol: 0xf4e6b0, helm: 'greathelm', weapon: 'sword', metal: 'gold', sig: 'wyrmtongue', scale: 1.9 }, ['angel'],
    { hp: 8.5, atk: 2.8, def: 2.4, mag: 2.2, move: 5, flying: true, abilities: ['attack', 'holy_smite', 'evernoon_flare', 'holy_light', 'protection', 'noon_javelin'], dtype: 'holy', resist: { holy: 0, negative: 1.5 } },
    'A great winged knight that stands its watch at noon, every hour of the day. It keeps Evernoon.'),
  sky_cleaver: G('The Sky-Cleaver', 'death_knight', { armorCol: 0x8aa0c8, cape: 0x1a2a5a, helm: 'greathelm', weapon: 'sword', metal: 'mithril', sig: 'kingsmourn', shield: false, scale: 1.9 }, ['construct'],
    { hp: 9.0, atk: 3.1, def: 2.6, move: 4, abilities: ['attack', 'skyrender_cleave', 'instant_slash', 'power_strike', 'war_cry', 'iron_body'], dtype: 'slash', resist: { lightning: 0.5, poison: 0 }, immune: ['fear', 'charm', 'sleep', 'poison', 'bleed'] },
    'An empty suit of sky-blue plate that moves like a swordmaster. Whoever filled it last is long gone; the sword it guards is not.'),
  sundered_king: G('The Sundered King', 'death_knight', { armorCol: 0x3a2a1a, cape: 0x5a1010, helm: 'horned', weapon: 'greatsword', sig: 'cindercrown', shield: false, scale: 2.3 }, ['undead'],
    { hp: 10.0, atk: 3.3, def: 2.5, eva: -5, move: 4, abilities: ['attack', 'worldsunder_quake', 'grave_cleave', 'dread', 'war_cry', 'undying'], dtype: 'slash', resist: { holy: 1.5, negative: -1, poison: 0 }, immune: ['fear', 'charm', 'sleep', 'poison', 'bleed'] },
    'A dead king in a split crown, who broke his own land in two with the blade he now keeps and has stood on the crack ever since.'),
  moon_hunter: G('The Moon-Hunter', 'troll', { armor: 'hide', weapon: 'axe', metal: 'cold', sig: 'bloodroot', skin: 0x6a7a8a, scale: 2.0 }, ['humanoid', 'demihuman'],
    { hp: 9.5, atk: 3.1, def: 2.2, move: 5, abilities: ['attack', 'homeward_throw', 'brutal_swing', 'regen_troll', 'war_shout'], dtype: 'slash', resist: { cold: 0.5 } },
    'A grey troll who has hunted under the moon for longer than the hills have had their names. Its axe always comes back to it.'),
  horned_exarch: G('The Horned Exarch', 'bafolk_chief', { armorCol: 0x2a1010, cape: 0x7a1a12, weapon: 'axe', metal: 'dark', sig: 'skullfire', scale: 1.9 }, ['humanoid', 'demihuman'],
    { hp: 9.0, atk: 3.2, def: 2.4, move: 4, abilities: ['attack', 'kingsfall_cleave', 'horn_hook', 'cleave', 'war_cry', 'fortress'], dtype: 'slash', resist: { fire: 0.75 } },
    'A huge goat-headed warlord in black iron who made himself king of the hill-tribes with Kingsfall, and keeps it now for the day he wakes.'),
  red_harvester: G('The Red Harvester', 'ogre', { armor: 'hide', armorCol: 0x5a1010, weapon: 'greataxe', metal: 'dark', sig: 'red_harvest', scale: 2.4 }, ['humanoid', 'demihuman'],
    { hp: 10.0, atk: 3.3, def: 2.2, eva: -5, move: 4, abilities: ['attack', 'tithe_reap', 'brutal_swing', 'whirlwind', 'war_shout'], dtype: 'slash' },
    'An ogre as tall as a barn, skin stained to the elbow, who takes the Red Tithe from anything that walks into its field.'),
  bell_warden: G('The Bell-Warden', 'golem', { armorCol: 0x8a7a50, skin: 0x9a8a60, helm: 'greathelm', weapon: 'mace', metal: 'gold', sig: 'reliquary_mace', scale: 2.1 }, ['construct'],
    { hp: 9.5, atk: 3.0, def: 2.9, eva: -5, move: 3, abilities: ['attack', 'last_toll_peal', 'giant_stomp', 'iron_skin', 'fortress', 'taunt'], dtype: 'blunt', resist: { slash: 0.75, pierce: 0.5, sonic: 0, poison: 0 }, immune: ['fear', 'charm', 'sleep', 'poison', 'bleed'] },
    'A bronze bell-ringer twice a man\'s height, its body a bell-tower, that has rung the Last Toll in the high foothills every dusk for an age.'),
  root_giant: G('The Root-Giant', 'ogre', { armor: 'hide', armorCol: 0x3a5a2a, skin: 0x5a4a2a, weapon: 'club', metal: 'wood', sig: 'starfall_cudgel', scale: 2.6 }, ['humanoid'],
    { hp: 10.0, atk: 3.0, def: 2.6, eva: -5, move: 3, abilities: ['attack', 'rootquake', 'earthquake', 'entangle', 'barkskin', 'regen_troll'], dtype: 'blunt', resist: { blunt: 0.75, fire: 1.5 } },
    'A giant grown half into the forest floor, moss on its shoulders and roots for hair, that keeps the Mountain\'s Root in the deep of the Great Forest.'),
  star_lancer: G('The Star-Lancer', 'angel', { armorCol: 0x2a2a5a, cape: 0x101040, helm: 'greathelm', weapon: 'spear', metal: 'mithril', sig: 'dragonsbane_pike', scale: 1.9 }, ['angel'],
    { hp: 8.5, atk: 3.2, def: 2.3, move: 6, flying: true, abilities: ['attack', 'starpiercer_charge', 'charge', 'holy_smite', 'protection'], dtype: 'pierce', resist: { holy: 0, negative: 1.5 } },
    'A night-blue winged lancer that fell with the star in its spear, and has kept the spear since, far out on the western plain.'),
  horizon_watch: G('The Horizon Watch', 'death_knight', { armorCol: 0x5a3a20, cape: 0x8a4010, helm: 'greathelm', weapon: 'halberd', metal: 'flame', sig: 'headsmans_moon', shield: false, scale: 2.0 }, ['undead'],
    { hp: 9.5, atk: 3.1, def: 2.6, move: 4, abilities: ['attack', 'horizon_sweep', 'whirlwind', 'taunt', 'dread', 'undying'], dtype: 'slash', resist: { holy: 1.5, negative: -1, poison: 0, fire: 0.5 }, immune: ['fear', 'charm', 'sleep', 'poison', 'bleed'] },
    'A dead sentry in sunset-coloured plate at the eastern edge of the Katze Plains, still watching for an army that never came.'),
  hundred_winds: G('The Hundred Winds', 'skeleton_archer', { armorCol: 0x3a5a3a, weapon: 'bow', metal: 'wood', sig: 'galeharp', scale: 1.7 }, ['undead'],
    { hp: 8.0, atk: 3.0, def: 1.9, eva: 22, move: 5, ranged: 7, abilities: ['attack', 'hundredwind_volley', 'volley', 'aimed_shot', 'scattershot', 'evasion'], dtype: 'pierce', resist: { holy: 1.5, negative: -1, poison: 0, pierce: 0.5 }, immune: ['fear', 'charm', 'sleep', 'poison', 'bleed'] },
    'The bones of a forest archer in a green cloak, who loosed so many arrows in life that the wind still carries them for him.'),
  star_watcher: G('The Last Star-Watcher', 'skeleton_archer', { armorCol: 0x2a2440, cape: 0x1a1430, helm: 'cowl', weapon: 'bow', metal: 'gold', sig: 'moonsilver_longbow', scale: 1.7 }, ['undead'],
    { hp: 8.0, atk: 3.1, def: 1.9, eva: 15, move: 4, ranged: 8, abilities: ['attack', 'farstar_fall', 'aimed_shot', 'called_shot', 'volley'], dtype: 'pierce', resist: { holy: 1.5, negative: -1, poison: 0 }, immune: ['fear', 'charm', 'sleep', 'poison', 'bleed'] },
    'The last of an order that watched the southern sky for falling stars. It shoots them down now.'),
  aeon_keeper: G('The Aeon-Keeper', 'elder_lich', { armorCol: 0x1a3a5a, helm: 'cowl', weapon: 'staff', metal: 'dark', sig: 'starwell_staff', scale: 1.7 }, ['undead'],
    { hp: 7.5, atk: 1.0, def: 1.8, mag: 2.7, move: 4, ranged: 8, abilities: ['aeon_tempest', 'lightning', 'chain_dragon_lightning', 'call_lightning', 'summon_bones'], dtype: 'lightning', resist: { holy: 1.5, negative: -1, poison: 0, lightning: 0.25, cold: 0.5 }, immune: ['fear', 'charm', 'sleep', 'poison', 'bleed'] },
    'A drowned lich by the western shore of the lake, who has kept the storm in the Aeonwell turning since before the lizardmen came.'),
  last_scribe: G('The Last Scribe', 'elder_lich', { armorCol: 0x3a1a3a, helm: 'cowl', weapon: 'wand', metal: 'dark', sig: 'voidthorn', scale: 1.5 }, ['undead'],
    { hp: 7.0, atk: 0.9, def: 1.7, mag: 2.8, move: 4, ranged: 8, abilities: ['word_of_ending_spell', 'ruin_bolt', 'magic_arrow', 'fear', 'greater_word_of_curse'], dtype: 'arcane', resist: { holy: 1.5, negative: -1, poison: 0, arcane: 0.5 }, immune: ['fear', 'charm', 'sleep', 'poison', 'bleed'] },
    'A lich in a scriptorium with no walls left, who wrote the Word of Ending and has been trying to unwrite it ever since.'),
  hundred_handed: G('The Hundred-Handed', 'skeleton', { armor: 'cloth', armorCol: 0xd8c8a0, weapon: 'none', shield: false, scale: 1.6 }, ['undead'],
    { hp: 8.5, atk: 3.1, def: 2.0, eva: 25, move: 6, abilities: ['attack', 'hundred_hands', 'flurry', 'palm_strike', 'ki_strike', 'stunning_fist'], dtype: 'blunt', resist: { holy: 1.5, negative: -1, poison: 0 }, immune: ['fear', 'charm', 'sleep', 'poison', 'bleed'] },
    'The bones of a forest hermit-monk still sitting where it died, that stands to fight anyone who comes for the bindings it once wore.'),
  heaven_shaker: G('The Heaven-Shaker', 'ogre', { armor: 'gi', armorCol: 0xd8d0c0, skin: 0x8a8a9a, weapon: 'fist', metal: 'gold', scale: 2.4 }, ['humanoid'],
    { hp: 9.5, atk: 3.3, def: 2.3, move: 4, abilities: ['attack', 'heavenshaker_blow', 'dragon_palm', 'stunning_fist', 'iron_body', 'peak_thunder'], dtype: 'blunt', resist: { lightning: 0.25, cold: 0.5 } },
    'A grey-skinned mountain giant who trains on the peaks by punching the storm, and keeps the Heavenshaker among the clouds.'),
  unreturning: G('The Unreturning', 'skeleton', { armor: 'plate', armorCol: 0x2a2a30, cape: 0x501010, weapon: 'katana', metal: 'steel', sig: 'stormfall_katana', scale: 1.7 }, ['undead'],
    { hp: 8.5, atk: 3.4, def: 2.2, eva: 20, move: 5, abilities: ['attack', 'unreturning_draw', 'instant_slash', 'instantaneous_flash', 'evasion'], dtype: 'slash', resist: { holy: 1.5, negative: -1, poison: 0 }, immune: ['fear', 'charm', 'sleep', 'poison', 'bleed'] },
    'A swordsman\'s bones in black lacquered plate, sitting by its own grave on the southern plain with the white scabbard across its knees.'),
  powder_ghost: G('The Powder-Ghost', 'skeleton', { armor: 'leather', armorCol: 0x3a2a1a, cape: 0x2a2a2a, weapon: 'gun', metal: 'iron', sig: 'silver_widow', scale: 1.6 }, ['undead'],
    { hp: 8.0, atk: 3.1, def: 2.0, eva: 10, move: 4, ranged: 7, abilities: ['attack', 'doomsayer_shot', 'execution_shot', 'called_shot', 'hip_shot', 'suppressing_fire'], dtype: 'pierce', resist: { holy: 1.5, negative: -1, poison: 0, fire: 0.5 }, immune: ['fear', 'charm', 'sleep', 'poison', 'bleed'] },
    'A dead musketeer in a powder-burnt coat who has held the same ditch in the Katze fog for a hundred years, and never once run out of shot.'),
  last_magistrate: G('The Last Magistrate', 'skeleton', { armor: 'robe', armorCol: 0x1a1a1a, cape: 0xe8e4d8, weapon: 'pistol', metal: 'gold', sig: 'gravecaller', scale: 1.6 }, ['undead'],
    { hp: 8.0, atk: 3.0, def: 2.1, eva: 12, move: 4, ranged: 5, abilities: ['attack', 'sixfold_verdict_shot', 'hip_shot', 'called_shot', 'fear', 'dread'], dtype: 'pierce', resist: { holy: 1.5, negative: -1, poison: 0 }, immune: ['fear', 'charm', 'sleep', 'poison', 'bleed'] },
    'A judge\'s bones in black robes and a white collar, still holding court in a ring of standing stones, still finding everyone guilty.'),
  myriad_shade: G('Snickerglass', 'imp', { skin: 0x2a2a3a, scale: 1.7 }, ['demon'],
    { hp: 7.5, atk: 3.1, def: 1.8, eva: 30, move: 6, abilities: ['attack', 'myriad_star_storm', 'backstab', 'shadow_step', 'evasion', 'fear'], dtype: 'slash', resist: { negative: 0.5, holy: 1.5 } },
    'Snickerglass, the Myriad Shade: a lanky shadow-demon with too many glittering eyes that keeps the Myriad Star by the lake, loves visitors, loves games, and cheats at all of them.'),
  the_moonless: G('The Moonless', 'vampire_bride', { armorCol: 0x101014, weapon: 'kunai', metal: 'dark', sig: 'hellfire_kunai', scale: 1.35 }, ['undead'],
    { hp: 7.5, atk: 3.1, def: 1.8, eva: 30, move: 6, abilities: ['attack', 'moonless_volley', 'blood_drain', 'charm_gaze', 'shadow_step', 'evasion'], dtype: 'pierce', resist: { holy: 1.5, negative: -1, poison: 0 }, immune: ['fear', 'charm', 'sleep', 'poison', 'bleed'] },
    'A pale woman in black who is only ever seen on nights without a moon, in the north of the Great Forest. She keeps Moonless Step.'),
  beastwarden: G('The Beastwarden', 'lizardman', { armor: 'hide', armorCol: 0x4a2a1a, weapon: 'whip', metal: 'steel', sig: 'hellchain', scale: 1.9 }, ['humanoid', 'demihuman'],
    { hp: 8.5, atk: 3.0, def: 2.2, eva: 12, move: 5, abilities: ['attack', 'dominion_lash', 'beast_command', 'call_the_hunt', 'summon_dire_wolf'], dtype: 'slash' },
    'A great scarred lizardman who left the lake long ago to master the beasts of the forest with the Leash of Dominion. They still come when it cracks.'),
  last_cantor: G('The Last Cantor', 'elder_lich', { armor: 'robe', armorCol: 0xe8e4f0, helm: 'cowl', weapon: 'harp', metal: 'star', sig: 'dawnsong_lyre', scale: 1.6 }, ['undead'],
    { hp: 7.5, atk: 1.0, def: 1.8, mag: 2.6, move: 4, ranged: 6, abilities: ['world_choir', 'wail', 'fear', 'negative_burst', 'protection'], dtype: 'sonic', resist: { holy: 1.5, negative: -1, poison: 0, sonic: 0.25 }, immune: ['fear', 'charm', 'sleep', 'poison', 'bleed', 'silence'] },
    'A choirmaster\'s ghost in white robes who leads a choir of the dead in a ring of stones on the western plain. They sing to the Choir of the World.'),
};
if (OVERHAUL) Object.assign(RELIC_MONSTERS, newGuardians(G));
if (OVERHAUL) Object.assign(RELIC_MONSTERS, gunGuardians(G));
if (OVERHAUL) Object.assign(RELIC_MONSTERS, shieldGuardians(G));

// ------------------------------------------------------------------ the sites
// x, z: the sealed reliquary on the borderlands map (flat ground, away from towns, roads, chests and the story's
// places); the guardian stands 5 paces in front of it on the side you come from (the map's middle), its first
// escorts with it in one group (#365: sim/quests.js together). stone: what its ring of standing stones is made of (world/structures.js relicPlan).
const S = (kind, weapon, boss, x, z, name, stone, cap, escorts, guards, hint) => ({ kind, weapon, boss, x, z, name, stone, cap, escorts, guards, hint });
export const RELIC_SITES = [
  S('dagger', 'last_thread', 'thread_cutter', 984, 984, 'The Spindle Shrine', 'DARKSTONE', 'BONE', [['shadow_demon', 3]], [['shadow_demon', 2]], 'A grey thread is wound round the casket, and pulled tight. Whatever wound it is still here.'),
  S('shortsword', 'evernoon', 'noon_sentinel', 102, 936, 'The Noon Shrine', 'MARBLE', 'GOLD', [['sun_herald', 3]], [['sun_herald', 2]], 'The casket is warm as a stone in the noon sun, and the light on it will not let your hand near. Its sentinel stands its watch nearby.'),
  S('longsword', 'skyrender', 'sky_cleaver', 426, 720, 'The Sky Shrine', 'STONEBRICK', 'CRYSTAL', [['relic_golem', 3]], [['relic_golem', 2]], 'A line of blue lightning runs round the lid. An empty suit of sky-blue plate guards it.'),
  S('greatsword', 'worldsunder', 'sundered_king', 768, 918, 'The Sundered Throne', 'DARKSTONE', 'BLOODSTONE', [['fog_knight', 3]], [['death_knight', 2]], 'The ground under the casket is split in two, and a dead king sits on the crack.'),
  S('handaxe', 'homeward_moon', 'moon_hunter', 882, 408, 'The Moon-Hunter\'s Cairn', 'COBBLE', 'ICE', [['dire_wolf', 4]], [['dire_wolf', 2]], 'Frost lies on the lid even in summer. Something big and grey hunts round the cairn by night.'),
  S('battleaxe', 'kingsfall', 'horned_exarch', 984, 330, 'The Exarch\'s Ring', 'STONE', 'BONE', [['bafolk_warrior', 2], ['bafolk_shaman', 1]], [['bafolk_warrior', 2]], 'Seven broken crowns are nailed to the lid. A horned warlord holds this ring.'),
  S('greataxe', 'red_tithe', 'red_harvester', 870, 228, 'The Red Field', 'STONE', 'BLOODSTONE', [['troll', 3]], [['troll', 2]], 'The grass round the casket is red, and the lid is sealed with dried blood. Its harvester has not finished.'),
  S('mace', 'last_toll', 'bell_warden', 768, 36, 'The Bell Shrine', 'STONEBRICK', 'GOLD', [['relic_golem', 3]], [['relic_golem', 2]], 'A cracked bronze bell hangs over the casket and will not stop ringing while its warden stands.'),
  S('club', 'mountains_root', 'root_giant', 408, 252, 'The Root Shrine', 'MOSS', 'LOG', [['ogre', 3]], [['ogre', 2]], 'Roots as thick as a man have grown over the casket and hold it shut. They belong to something that is awake.'),
  S('spear', 'starpiercer', 'star_lancer', 36, 600, 'The Star Shrine', 'MARBLE', 'CRYSTAL', [['relic_golem', 2], ['sun_herald', 1]], [['sun_herald', 2]], 'A star-shaped seal of white light is pressed into the lid. A winged lancer watches it from the sky.'),
  S('halberd', 'horizon_reaper', 'horizon_watch', 984, 792, 'The Horizon Watchpost', 'DARKSTONE', 'LANTERN', [['fog_knight', 2], ['grave_lich', 1]], [['fog_knight', 2]], 'A ring of fire the colour of sunset burns round the casket without burning anything. A dead sentry keeps the watch.'),
  S('shortbow', 'hundredwind', 'hundred_winds', 720, 234, 'The Hundred-Wind Stones', 'MOSS', 'STONE', [['skeleton_archer', 3]], [['wraith', 2]], 'Arrows stand in the ground all round the casket, a hundred of them, and the wind moans through their fletching.'),
  S('longbow', 'farstar', 'star_watcher', 372, 984, 'The Star-Watcher\'s Ring', 'MARBLE', 'GOLD', [['skeleton_archer', 2], ['grave_lich', 1]], [['chain_wraith', 2]], 'A star of gold is set in the lid, and its watcher shoots at anyone who comes for it.'),
  S('staff', 'aeonwell', 'aeon_keeper', 54, 252, 'The Aeon Well', 'COBBLE', 'CRYSTAL', [['grave_lich', 2], ['wraith', 1]], [['grave_lich', 2]], 'Water stands over the casket in a sphere, with a storm turning in it. A drowned lich keeps it.'),
  S('wand', 'word_of_ending', 'last_scribe', 210, 750, 'The Last Scriptorium', 'STONEBRICK', 'BOOKSHELF', [['wraith', 3]], [['grave_lich', 2]], 'A word is written on the lid that slides out of your eyes as you read it. Its scribe is near.'),
  S('wraps', 'hundred_hand_bindings', 'hundred_handed', 564, 222, 'The Hundred-Hand Shrine', 'MOSS', 'LANTERN', [['skeleton_warrior', 3]], [['skeleton_warrior', 2]], 'Prayer-cloth is wound round the casket, and a monk\'s bones sit before it.'),
  S('knuckles', 'heavenshaker', 'heaven_shaker', 294, 30, 'The Thunder Ring', 'STONE', 'CRYSTAL', [['frost_dragon', 2]], [['troll', 2]], 'Lightning strikes the casket over and over without marking it. A grey giant trains beside it.'),
  S('katana', 'unreturning_edge', 'unreturning', 558, 888, 'The Unreturning Grave', 'DARKSTONE', 'STONE', [['skeleton_warrior', 3]], [['fog_knight', 2]], 'A swordsman\'s bones sit by the casket with a white scabbard across their knees. They will stand.'),
  S('musket', 'doomsayer', 'powder_ghost', 978, 888, 'The Powder Shrine', 'COBBLE', 'BARREL', [['skeleton_archer', 3]], [['ghoul', 2]], 'Powder-smoke hangs over the casket and never clears. Shots come out of it.'),
  S('pistol', 'sixfold_verdict', 'last_magistrate', 978, 588, 'The Verdict Stones', 'MARBLE', 'DARKSTONE', [['old_guarder', 3]], [['old_guarder', 2]], 'Scales are carved in the lid, tipped all the way down. The magistrate holds court here still.'),
  S('shuriken', 'myriad_star', 'myriad_shade', 246, 276, 'The Myriad Shrine', 'DARKSTONE', 'CRYSTAL', [['imp', 4]], [['shadow_demon', 2]], 'Points of light are scattered over the lid like stars, and something with too many eyes watches from the reeds.'),
  S('kunai', 'moonless_step', 'the_moonless', 318, 150, 'The Moonless Shrine', 'OBSIDIAN', 'BONE', [['wraith', 3]], [['ghoul', 2]], 'The casket sits in a shadow that has nothing to cast it. A pale woman waits in it.'),
  S('whip', 'dominion_leash', 'beastwarden', 606, 372, 'The Beastwarden\'s Ring', 'MOSS', 'BONE', [['hell_hound', 3]], [['dire_wolf', 2]], 'A golden collar lies open on the lid. The beasts round here answer to someone.'),
  S('instrument', 'choir_of_world', 'last_cantor', 180, 462, 'The Choir Stones', 'MARBLE', 'LANTERN', [['chain_wraith', 3]], [['chain_wraith', 2]], 'You can hear singing from inside the casket, many voices. A choir of the dead stands round it.'),
];
if (OVERHAUL) RELIC_SITES.push(...NEW_SITES.map((s) => S(...s)));
if (OVERHAUL) RELIC_SITES.push(...GUN_SITES.map((s) => S(...s)));
if (OVERHAUL) RELIC_SITES.push(...SHIELD_SITES.map((s) => S(...s)));
// The guardian's ground: 5 paces from the reliquary toward the map's middle, and the gate 16 paces out.
export function relicSpots(s) {
  const dx = 512 - s.x, dz = 512 - s.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
  return { anchor: { x: Math.round(s.x + ux * 5), z: Math.round(s.z + uz * 5) }, gate: { x: Math.round(s.x + ux * 16), z: Math.round(s.z + uz * 16) } };
}
// sim/quests.js LOCATIONS: the escorts, then the guardian with two more, all standing as one group (together, #365).
// All level 90 (the owner's rule).
export const RELIC_LOCATIONS = Object.fromEntries(RELIC_SITES.map((s) => ['relic_' + s.kind, {
  name: s.name, anchor: 'relic.' + s.kind, entry: 'relic.' + s.kind + 'Gate',
  groups: [s.escorts.map(([m, n]) => [m, n, 90]), [[s.boss, 1, 90], ...s.guards.map(([m, n]) => [m, n, 90])]],
  boss: s.boss, respawn: 0, hostile: false, relic: s.weapon,
}]));
// data/treasure.js WORLD_CHESTS: the reliquaries. A World Item is never lost to a forced lock (game.js).
export const RELIC_CHESTS = RELIC_SITES.map((s) => ({ id: 'relic_' + s.kind, x: s.x, z: s.z, label: 'Sealed reliquary', always: [s.weapon], coin: [0, 0], lock: 3, seal: { slain: s.boss, hint: s.hint } }));

// ------------------------------------------------------------------ where the Legends come from (data/treasure.js)
// Tier A: shops, once your guild rank is high enough ([shop, rank, ids]).
export const LEGEND_SHOPS = [
  ['smith', 'orichalcum', ['hearthguard', 'thornbark', 'vow_of_ash', 'herons_bill', 'iron_lotus']],
  ['smith', 'adamantite', ['ironwake', 'gravewarden', 'watchmans_vigil', 'oakheart_cudgel', 'falling_petal', 'longshot', 'duelists_pride']],
  ['temple', 'orichalcum', ['pilgrims_mercy', 'noon_gladius']],
  ['armor', 'orichalcum', ['sparrowhawk', 'pilgrims_wraps', 'briarlash']],
  ['armor', 'adamantite', ['yewheart']],
  ['magic', 'orichalcum', ['quillwand']],
  ['magic', 'adamantite', ['ashen_crook']],
  ['fence', 'orichalcum', ['mirrorfang', 'shadowstitch']],
  ['fence', 'adamantite', ['snowpetal_star']],
  ['inn_fine', 'adamantite', ['nightingale_flute']],
];
if (OVERHAUL) LEGEND_SHOPS.push(...NEW_LEGEND_SHOPS);
if (OVERHAUL) LEGEND_SHOPS.push(...GUN_LEGEND_SHOPS);
if (OVERHAUL) LEGEND_SHOPS.push(...SHIELD_LEGEND_SHOPS);
// Tier B: dropped by the strongest monsters that come back (and by the level-90 escorts of the same kinds at the
// relic sites); the same monster now and then drops the same type's tier C. [monster, kinds]
export const LEGEND_DROPS = {
  vampire_bride: ['dagger', 'halberd', 'whip'], frost_dragon: ['shortsword', 'handaxe', 'spear'], death_knight: ['longsword', 'battleaxe'],
  troll: ['greatsword', 'greataxe'], elder_lich: ['mace', 'staff'], ogre: ['club', 'instrument'], shadow_demon: ['shortbow', 'pistol'],
  hell_hound: ['longbow', 'wand', 'musket'], eight_edge: ['wraps', 'katana', 'shuriken'], soul_eater: ['knuckles'], wraith: ['kunai'],
};
if (OVERHAUL) for (const [mid, kinds] of Object.entries(SHIELD_LEGEND_DROPS)) LEGEND_DROPS[mid] = [...(LEGEND_DROPS[mid] || []), ...kinds];
if (OVERHAUL) for (const [mid, kinds] of Object.entries(GUN_LEGEND_DROPS)) LEGEND_DROPS[mid] = [...(LEGEND_DROPS[mid] || []), ...kinds];
if (OVERHAUL) for (const [mid, kinds] of Object.entries(NEW_LEGEND_DROPS)) LEGEND_DROPS[mid] = [...(LEGEND_DROPS[mid] || []), ...kinds];
export const LEGEND_DROP_B = 0.06, LEGEND_DROP_C = 0.02;
// Each guardian drops the tier-C Legend it carries (and a few gemstones from its reliquary's setting).
for (const s of RELIC_SITES) RELIC_MONSTERS[s.boss].loot = [['gemstone', 1, 2, 4], [legendOf(s.kind, 'C'), 1, 1, 1]];
