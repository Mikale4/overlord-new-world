// Starting equipment. Every class has its own kit, and each race changes it: dwarves carry axes
// and a pick, lizardmen fight with spears, the undead carry grave salve instead of healing
// potions (positive energy burns them), goblins start poor with crude gear, and so on.
import { ITEMS, bardGear } from './items.js';
import { CLASSES } from './classes.js';
import { TREE_CLASSES, WAS } from './tree.js';
import { OVERHAUL } from './overhaul.js';

export const CLASS_KITS = {
  fighter: { equip: { main: 'longsword_crude', off: 'wooden_shield', body: 'leather_armor', head: 'leather_cap' }, items: [['rations', 2]], note: 'Sword, shield and leather: ready to hold a line.' },
  warrior: { equip: { main: 'battleaxe_crude', body: 'hide_armor' }, items: [['stamina_draught', 2], ['roast_meat', 2]], note: 'A heavy axe and hides. Stamina draughts for long fights.' },
  ranger: { equip: { main: 'shortbow', body: 'leather_armor', cloak: 'cloak' }, items: [['rations', 3], ['antidote', 1]], note: 'A bow for Overwatch and high ground, a cloak, trail rations.' },
  thief: { equip: { main: 'dagger_iron', body: 'leather_armor', hands: 'leather_gloves' }, items: [['lockpick', 3], ['smoke_pellet', 1]], note: 'A good dagger, lockpicks and a smoke pellet for a quick exit.' },
  cleric: { equip: { main: 'mace_crude', off: 'wooden_shield', body: 'vestments', acc1: 'holy_symbol' }, items: [['holy_water', 2]], note: 'Mace, shield, holy symbol (+healing) and holy water against the undead.' },
  mage: { equip: { main: 'staff_oak', body: 'robe', head: 'wizard_hat' }, items: [['mana_potion', 1], ['scroll_magic_arrow', 1]], note: 'Oak staff, robe and hat (+MP), a mana potion and a spare scroll.' },
  monk: { equip: { main: 'wraps', body: 'gi', feet: 'boots' }, items: [['stamina_draught', 1], ['herb_stew', 2]], note: 'Wrapped fists, a gi and good boots. Nothing to weigh you down.' },
  druid: { equip: { main: 'staff', body: 'hide_armor' }, items: [['enfine_herb', 3], ['antidote', 1], ['herb_stew', 1]], note: 'A plain staff, hides, herbs and an antidote.' },
  samurai: { equip: { main: 'katana_iron', body: 'chainshirt_iron', feet: 'boots' }, items: [['rations', 2], ['stamina_draught', 1]], note: 'An iron katana of the southern style, a mail shirt and good boots.' },
  gunner: { equip: { main: 'musket_iron', body: 'leather_armor', cloak: 'cloak' }, items: [['rations', 2], ['antidote', 1]], note: 'An iron musket (a rare thing in this world), leather and a cloak to keep the powder dry.' },
  alchemist: { equip: { main: 'dagger_iron', body: 'robe', hands: 'leather_gloves' }, items: [['alchemist_fire', 2], ['potion_minor', 1], ['antidote', 1], ['enfine_herb', 3]], note: 'A knife for cutting herbs, a robe, gloves against the acids, two flasks of alchemist\'s fire and the makings of more potions.' },
  bard: { equip: { main: 'lute', body: 'minstrel_doublet', cloak: 'motley_cloak' }, items: [['rations', 2], ['potion_minor', 1], ['ale', 1]], note: 'A lute in both hands (Presence +3; a Bard holds only an instrument), a minstrel\'s doublet (Presence +2) and a motley cloak (Presence +1). A Bard wears only a Bard\'s gear.' },
  shaman: { equip: { main: 'staff', body: 'hide_armor', acc1: 'spirit_fetish' }, items: [['enfine_herb', 3], ['herb_stew', 1], ['mana_potion', 1]], note: 'A plain staff, hides, a spirit fetish (+2 power), herbs and a mana potion.' },
};

// The jobs of the class tree (data/tree.js): what someone of that job carries, in weapons and armour it teaches. as: the
// class whose changes by race are theirs too (RACE_KITS). An advancement or an awakening dresses as its base does.
const J = (as, equip, items, note) => ({ as, equip, items, note });
export const JOB_KITS = {
  jb_swordsman: J('fighter', { main: 'longsword_crude', body: 'leather_armor', head: 'leather_cap' }, [['rations', 2], ['stamina_draught', 1]], 'A sword, leather and a cap. The rest is footwork.'),
  jb_knight: J('fighter', { main: 'longsword_crude', off: 'wooden_shield', body: 'chainmail_iron', head: 'leather_cap' }, [['rations', 2]], 'Sword, shield and mail: ready to hold a line.'),
  jb_warrior: J('warrior', CLASS_KITS.warrior.equip, CLASS_KITS.warrior.items, CLASS_KITS.warrior.note),
  jb_lancer: J('lancer', { main: 'spear_crude', body: 'chainmail_iron', head: 'leather_cap' }, [['rations', 2], ['stamina_draught', 1]], 'A spear and mail, and room to swing the one in the other.'),
  jb_martial: J('monk', CLASS_KITS.monk.equip, CLASS_KITS.monk.items, CLASS_KITS.monk.note),
  jb_ranger: J('ranger', CLASS_KITS.ranger.equip, CLASS_KITS.ranger.items, CLASS_KITS.ranger.note),
  jb_thief: J('thief', CLASS_KITS.thief.equip, CLASS_KITS.thief.items, CLASS_KITS.thief.note),
  jb_arcane: J('mage', CLASS_KITS.mage.equip, CLASS_KITS.mage.items, CLASS_KITS.mage.note),
  jb_black: J('black', { main: 'scythe_iron', body: 'robe', head: 'wizard_hat' }, [['mana_potion', 1], ['bone_dust', 1]], 'A scythe, a robe and a hat, all three of them black by now.'),
  jb_red: J('red', { main: 'rapier_iron', body: 'leather_armor', cloak: 'cloak' }, [['mana_potion', 1], ['rations', 1]], 'A rapier for one hand and a spell for the other, leather and a cloak.'),
  jb_cleric: J('cleric', { main: 'mace_crude', body: 'vestments', acc1: 'holy_symbol' }, [['holy_water', 2]], 'Mace, holy symbol (+healing) and holy water against the undead.'),
  jb_druid: J('druid', CLASS_KITS.druid.equip, CLASS_KITS.druid.items, CLASS_KITS.druid.note),
  jb_seer: J('seer', { main: 'orb_iron', body: 'robe', cloak: 'cloak' }, [['mana_potion', 1], ['herb_stew', 1]], 'An orb to look into, a robe and a cloak.'),
  jb_bard: J('bard', CLASS_KITS.bard.equip, CLASS_KITS.bard.items, CLASS_KITS.bard.note),
  jb_alchemist: J('alchemist', CLASS_KITS.alchemist.equip, CLASS_KITS.alchemist.items, CLASS_KITS.alchemist.note),
  jb_engineer: J('engineer', { main: 'warhammer_iron', body: 'leather_armor', hands: 'leather_gloves' }, [['iron_ingot', 2], ['alchemist_fire', 1]], 'A hammer that mends and does not only mend, leather and gloves.'),
  // (three advancements whose weapon is not their base's)
  ja_samurai: J('samurai', CLASS_KITS.samurai.equip, CLASS_KITS.samurai.items, CLASS_KITS.samurai.note),
  ja_gunner: J('gunner', CLASS_KITS.gunner.equip, CLASS_KITS.gunner.items, CLASS_KITS.gunner.note),
  ja_shaman: J('shaman', CLASS_KITS.shaman.equip, CLASS_KITS.shaman.items, CLASS_KITS.shaman.note),
};
// Someone with no trade yet (the class tree's creation screen, ui/newcreate.js): one of the four plain weapons every
// people teaches its own, or a hunter's bow or javelins (the owner: "there should be ranged starter weapons as well"),
// chosen there, and a padded coat or a plain robe.
export const PLAIN_KITS = {
  dagger: J('plain', { main: 'dagger_iron', body: 'gambeson' }, [['rations', 2], ['lockpick', 1]], 'A good knife, a padded coat, and a lockpick nobody has missed yet.'),
  shortsword: J('plain', { main: 'shortsword_crude', body: 'gambeson' }, [['rations', 2], ['stamina_draught', 1]], 'A short sword, a padded coat, and a draught for when your arm gives out.'),
  club: J('plain', { main: 'club', body: 'gambeson' }, [['rations', 2], ['herb_stew', 1]], 'A club you cut yourself, a padded coat, and something hot in a pot.'),
  staff: J('plain', { main: 'staff', body: 'robe' }, [['rations', 2], ['mana_potion', 1]], 'A plain staff, a plain robe, and one mana potion, for whoever teaches you what it is for.'),
  shortbow: J('plain', { main: 'shortbow', body: 'gambeson' }, [['rations', 3]], 'A hunter\'s bow, a padded coat, and what the last hunt left over.'),
  javelin: J('plain', { main: 'javelin_crude', body: 'gambeson' }, [['rations', 2], ['stamina_draught', 1]], 'Javelins to throw or to hold them off with, a padded coat, and a draught for your arm.'),
};
// The first weapon of every kind, for someone who begins with a job (ui/newcreate.js): the plainest there is of it.
const FIRST_ARMS = {
  dagger: 'dagger_iron', shortsword: 'shortsword_crude', longsword: 'longsword_crude', greatsword: 'greatsword_crude', katana: 'katana_iron', rapier: 'rapier_iron', handaxe: 'handaxe_crude', battleaxe: 'battleaxe_crude',
  greataxe: 'greataxe_crude', club: 'club', mace: 'mace_crude', warhammer: 'warhammer_iron', spear: 'spear_crude', halberd: 'halberd_crude', javelin: 'javelin_crude', scythe: 'scythe_iron', shortbow: 'shortbow',
  longbow: 'longbow_crude', pistol: 'pistol_iron', musket: 'musket_iron', revolver: 'revolver_iron', shotgun: 'shotgun_iron', rifle: 'rifle_iron', repeater: 'repeater_iron', whip: 'whip', kunai: 'kunai_iron', shuriken: 'shuriken_iron', knuckles: 'knuckles_iron', wraps: 'wraps', staff: 'staff', wand: 'wand',
  grimoire: 'grimoire_iron', orb: 'orb_iron', scepter: 'scepter_iron', instrument: 'lute', fans: 'fans_iron', brew: 'alchemist_fire',
};
export const armKind = (id) => { const I = ITEMS[id]; return !I ? null : I.brew ? 'brew' : I.kind || I.weapon?.kind || null; };
// The kinds of weapon somebody can begin with: what their job teaches, then the six anyone can begin with (not a Bard, who
// holds only a Bard's things; a fallen angel is free of that rule). With no job yet: those six.
// (Whoever begins with a bow or javelins knows how to use them, whatever else they learn: c.firstArm, rpg/tree.js treeWeapons.)
export function startingArms(raceId, clsId) {
  const T = TREE_CLASSES[clsId];
  if (T?.tree.side !== 'job') return Object.keys(PLAIN_KITS);
  return [...new Set([...T.weapons, ...(clsId === 'jb_bard' && raceId !== 'fallen_angel' ? [] : Object.keys(PLAIN_KITS))])].filter((k) => FIRST_ARMS[k]);
}
// ... in the make their people carry: crude and rusted for a skeleton or a goblin, iron for a dwarf or a dragonoid.
export function firstArm(raceId, kind) {
  const id = FIRST_ARMS[kind], m = /^(\w+)_(crude|iron)$/.exec(id), as = m && { skeleton: 'crude', goblin: 'crude', dwarf: 'iron', dragonoid: 'iron' }[raceId];
  return as && ITEMS[`${m[1]}_${as}`] ? `${m[1]}_${as}` : id;
}
const jobOf = (id) => { const T = TREE_CLASSES[OVERHAUL && WAS[id] ? WAS[id].at(-1) : id]?.tree; return T?.side === 'job' ? [T.id, T.up, T.root].find((x) => JOB_KITS[x]) : null; }; // (an old trade's: the job in its place)
const PLAIN = ['dagger', 'shortsword', 'club', 'staff']; // (what every people teaches its own: rpg/tree.js PLAIN_ARMS)

const MARTIAL = new Set(['fighter', 'warrior', 'ranger']);
const swap = (k, from, to) => { for (const [s, id] of Object.entries(k.equip)) if (id === from) k.equip[s] = to; };
const add = (k, id, n = 1) => { const e = k.items.find((x) => x[0] === id); if (e) e[1] += n; else k.items.push([id, n]); };
const drop = (k, id) => { k.items = k.items.filter((x) => x[0] !== id); };

// Each race edits the class kit. `note` is shown in character creation.
export const RACE_KITS = {
  human: { coin: 150, note: 'Village-raised: a little more coin and an extra day of rations.', apply(k) { add(k, 'rations', 1); } },
  elf: {
    coin: 120, plain: 'Elven stores: two sprigs of enfine herb, picked on the way.', note: 'Elven make: a longbow for rangers, a finer blade for fighters, and enfine herbs.',
    apply(k, cls) {
      swap(k, 'shortbow', 'longbow_crude');
      swap(k, 'longsword_crude', 'shortsword_iron');
      if (cls === 'mage') k.equip.main = 'wand';
      add(k, 'enfine_herb', 2);
    },
  },
  dark_elf: {
    coin: 110, note: 'Deep-wood gear: a cloak, bait meat for beasts and an extra antidote.',
    apply(k) { k.equip.cloak ||= 'cloak'; add(k, 'raw_meat', 3); add(k, 'antidote', 1); },
  },
  dwarf: {
    coin: 140, plain: 'Dwarven stores: a pick, three ales and two ingots of iron.', note: 'Dwarven steel: an axe and iron shield or a greataxe, an iron helm for fighters, a pick, ale and ingots.',
    apply(k, cls) {
      swap(k, 'longsword_crude', 'handaxe_iron'); swap(k, 'wooden_shield', 'iron_shield');
      swap(k, 'battleaxe_crude', 'greataxe_crude'); swap(k, 'mace_crude', 'mace_iron');
      if (MARTIAL.has(cls) && cls !== 'ranger') k.equip.head = 'iron_helm';
      add(k, 'pickaxe', 1); add(k, 'ale', 3); add(k, 'iron_ingot', 2);
    },
  },
  goblin: {
    coin: 40, note: 'Goblin scavenger: crude, cheap gear and very little coin, but extra smoke pellets.',
    apply(k) {
      swap(k, 'longsword_crude', 'shortsword_crude'); swap(k, 'battleaxe_crude', 'handaxe_crude');
      swap(k, 'dagger_iron', 'dagger_crude'); swap(k, 'staff_oak', 'staff');
      if (k.equip.head === 'leather_cap' || k.equip.head === 'wizard_hat') delete k.equip.head;
      add(k, 'smoke_pellet', 1); add(k, 'raw_meat', 2);
    },
  },
  orc: {
    coin: 70, note: 'Orcish war-gear: bigger axes, hides and roast meat.',
    apply(k, cls) {
      swap(k, 'battleaxe_crude', 'greataxe_crude'); swap(k, 'longsword_crude', 'battleaxe_crude');
      swap(k, 'mace_crude', 'club');
      if (MARTIAL.has(cls)) k.equip.body = 'hide_armor';
      add(k, 'roast_meat', 3);
    },
  },
  lizardman: {
    coin: 50, note: 'Lake-tribe weapons: a hand axe and shield for fighters, spears for warriors and druids, smoked meat, and hides instead of leather.',
    apply(k, cls) {
      if (cls === 'fighter') { k.equip.main = 'handaxe_crude'; k.equip.off = 'wooden_shield'; }
      if (['warrior', 'druid'].includes(cls)) { k.equip.main = 'spear_crude'; delete k.equip.off; }
      if (k.equip.body === 'leather_armor') k.equip.body = 'hide_armor';
      drop(k, 'rations'); add(k, 'roast_meat', 3);
    },
  },
  vampire: {
    coin: 160, undead: true, note: 'Undead: grave salve instead of healing potions, no food. A cloak against the sun, and old money.',
    apply(k) { k.equip.cloak ||= 'cloak'; },
  },
  skeleton: {
    coin: 30, undead: true, note: 'Undead: grave salve instead of potions, no food. Your gear is whatever was buried with you: crude and rusted.',
    apply(k) {
      for (const [s, id] of Object.entries(k.equip)) { const m = /^(\w+)_(iron|steel)$/.exec(id); if (m && ITEMS[m[1] + '_crude']) k.equip[s] = m[1] + '_crude'; }
      add(k, 'bone_dust', 2);
    },
  },
  zombie: {
    coin: 15, undead: true, note: 'Undead: grave salve, rotting rags instead of armour, raw meat to gnaw. Almost no coin.',
    apply(k) { k.equip.body = 'clothes'; delete k.equip.head; delete k.equip.hands; add(k, 'raw_meat', 3); },
  },
  demon: {
    coin: 100, note: 'Infernal: two flasks of alchemist\'s fire and a lucky charm.',
    apply(k) { k.equip.acc2 = 'charm_luck'; add(k, 'alchemist_fire', 2); },
  },
  angel: {
    coin: 80, note: 'Radiant: a holy symbol (+healing) and holy water.',
    apply(k) { if (k.equip.acc1 === 'holy_symbol') add(k, 'holy_water', 1); else k.equip.acc1 = 'holy_symbol'; add(k, 'holy_water', 2); },
  },
  // a fallen angel's (this game's own): a dark focus where an angel carries a holy symbol, and Unholy Water; Holy Water burns it
  fallen_angel: {
    coin: 90, note: 'Fallen: a dark focus for your prayers and two flasks of Unholy Water.',
    apply(k) { if (k.equip.acc1 === 'holy_symbol') add(k, 'holy_water', 1); else k.equip.acc1 = 'holy_symbol'; add(k, 'holy_water', 2); }, // (made dark below)
  },
  insectoid: {
    coin: 40, note: 'Chitin is your armour: fighters keep sword and shield but wear no mail, warriors take up spears; extra antidote.',
    apply(k, cls) {
      if (cls === 'fighter' || cls === 'warrior') { k.equip.body = 'clothes'; delete k.equip.head; }
      if (cls === 'fighter') k.equip.off = 'wooden_shield';
      if (cls === 'warrior') { k.equip.main = 'spear_crude'; delete k.equip.off; }
      add(k, 'antidote', 1); add(k, 'raw_meat', 2);
    },
  },
  doppelganger: {
    coin: 180, note: 'You took more than a face: a borrowed purse, a spare change of clothes and a smoke pellet.',
    apply(k) { add(k, 'clothes', 1); add(k, 'smoke_pellet', 1); },
  },
  automaton: {
    coin: 60, construct: true, note: 'Construct: no food, but stamina draughts as lubricant and iron ingots for repairs.',
    apply(k) { add(k, 'stamina_draught', 2); add(k, 'iron_ingot', 2); },
  },
  half_elf: {
    coin: 130, note: 'Raised between two peoples: human rations and elven herbs, and an elven longbow for rangers.',
    apply(k) { swap(k, 'shortbow', 'longbow_crude'); add(k, 'rations', 1); add(k, 'enfine_herb', 1); },
  },
  werewolf: {
    coin: 60, note: 'A wolf\'s needs: raw meat, and a cloak to hide the tail in town.',
    apply(k) { k.equip.cloak ||= 'cloak'; add(k, 'raw_meat', 4); },
  },
  dragonoid: {
    coin: 220, plain: 'A little of a dragon\'s hoard: more coin than anyone else starts with.', note: 'A little of a dragon\'s hoard: plenty of coin and iron where others carry crude steel. Dragons have no use for caps.',
    apply(k) {
      swap(k, 'longsword_crude', 'longsword_iron'); swap(k, 'battleaxe_crude', 'battleaxe_iron'); swap(k, 'mace_crude', 'mace_iron');
      if (k.equip.head === 'leather_cap') delete k.equip.head;
    },
  },
  slime: {
    coin: 50, plain: 'Slime: padding and leather only trap a body like yours, so you go in plain clothes, with a flask of alchemist\'s fire brewed inside you.', note: 'Slime: leather and hide only trap a body like yours, so you go in plain clothes and bare hands, with a flask of alchemist\'s fire brewed inside you.',
    apply(k) { if (['leather_armor', 'hide_armor', 'gambeson'].includes(k.equip.body)) k.equip.body = 'clothes'; delete k.equip.hands; add(k, 'alchemist_fire', 1); },
  },
  dullahan: {
    coin: 90, undead: true, note: 'Undead: grave salve instead of potions, no food. An iron helm for fighters, warriors and rangers to keep your head on, and iron knuckles for monks.',
    apply(k, cls) { if (k.equip.main === 'wraps') k.equip.main = 'knuckles_iron'; if (MARTIAL.has(cls)) k.equip.head = 'iron_helm'; },
  },
  brain_eater: {
    coin: 120, note: 'A torturer\'s kit: a fine knife besides your weapon, a mana potion and an antidote.',
    apply(k) { add(k, 'dagger_iron', 1); add(k, 'mana_potion', 1); add(k, 'antidote', 1); },
  },
  ogre: {
    coin: 30, note: 'Ogre: clubs and big axes, hides instead of leather, and a great deal of meat. Hats do not fit.',
    apply(k) {
      swap(k, 'battleaxe_crude', 'greataxe_crude'); swap(k, 'longsword_crude', 'club'); swap(k, 'mace_crude', 'club');
      if (k.equip.body === 'leather_armor') k.equip.body = 'hide_armor';
      delete k.equip.head; add(k, 'roast_meat', 4);
    },
  },
  minotaur: {
    coin: 60, note: 'Minotaur: axes for fighters and warriors, no hat over the horns, and ale and roast meat from the herds.',
    apply(k) {
      swap(k, 'battleaxe_crude', 'greataxe_crude'); swap(k, 'longsword_crude', 'battleaxe_crude');
      if (k.equip.head === 'leather_cap' || k.equip.head === 'wizard_hat') delete k.equip.head;
      add(k, 'roast_meat', 2); add(k, 'ale', 2);
    },
  },
  troll: {
    coin: 20, note: 'Troll: a club or a great axe, hides, no hat, a great deal of raw meat, and nothing that burns.',
    apply(k) {
      swap(k, 'longsword_crude', 'club'); swap(k, 'mace_crude', 'club'); swap(k, 'battleaxe_crude', 'greataxe_crude');
      if (k.equip.body === 'leather_armor') k.equip.body = 'hide_armor';
      delete k.equip.head; k.items = k.items.filter(([id]) => id !== 'alchemist_fire'); add(k, 'raw_meat', 5);
    },
  },
  beastman: {
    coin: 50, note: 'Beastman: a raider\'s kit, light armour that leaves the claws free, and dried meat from the last raid.',
    apply(k) {
      if (k.equip.main === 'wraps') k.equip.main = 'knuckles_iron';
      if (k.equip.body === 'hide_armor') k.equip.body = 'leather_armor';
      delete k.equip.hands; add(k, 'roast_meat', 3);
    },
  },
  bafolk: {
    coin: 40, note: 'Bafolk: a spear for warriors on the hill raids, a cloak against the mountain wind, no hat over the horns.',
    apply(k, cls) {
      if (cls === 'warrior') { k.equip.main = 'spear_crude'; delete k.equip.off; }
      if (k.equip.head === 'leather_cap' || k.equip.head === 'wizard_hat') delete k.equip.head;
      k.equip.cloak = 'cloak'; add(k, 'raw_meat', 2);
    },
  },
  birdman: {
    coin: 110, note: 'Birdman: rangers carry a longbow, as Peroroncino did; no cloak over the wings, and light armour only.',
    apply(k) {
      swap(k, 'shortbow', 'longbow_crude');
      delete k.equip.cloak; if (k.equip.body === 'hide_armor') k.equip.body = 'leather_armor';
      add(k, 'rations', 2);
    },
  },
  naga: {
    coin: 140, note: 'Naga: no boots for a serpent\'s body, a spear or a mage\'s staff, and an antidote you do not need but others will pay for.',
    apply(k, cls) {
      delete k.equip.feet;
      if (cls === 'warrior') { k.equip.main = 'spear_crude'; delete k.equip.off; }
      add(k, 'antidote', 2); add(k, 'raw_meat', 2);
    },
  },
  frost_giant: {
    coin: 40, note: 'Frost Giant: everything bigger. Axes, great axes and clubs, hides, a fur hat, and enough meat for three.',
    apply(k) {
      swap(k, 'battleaxe_crude', 'greataxe_crude'); swap(k, 'longsword_crude', 'battleaxe_crude'); swap(k, 'mace_crude', 'club');
      if (k.equip.body === 'leather_armor') k.equip.body = 'hide_armor';
      k.equip.head = 'fur_hat'; add(k, 'roast_meat', 5);
    },
  },
  quagoa: {
    coin: 70, note: 'Quagoa: a pickaxe for the tunnels, and a lump of ore to eat when the clan is not looking.',
    apply(k) {
      if (k.equip.main === 'wraps') k.equip.main = 'knuckles_iron';
      if (k.equip.head === 'leather_cap') delete k.equip.head;
      add(k, 'pickaxe', 1); add(k, 'iron_ore', 2); add(k, 'raw_meat', 2);
    },
  },
  frost_dragon: {
    coin: 260, note: 'Frost dragon: nothing to wear and nothing to hold (your claws, teeth and breath are your weapons), only a ring or a sacred token if your calling gives one, a little of the brood\'s hoard, and raw meat.',
    apply(k) { for (const s of Object.keys(k.equip)) if (s !== 'acc1' && s !== 'acc2') delete k.equip[s]; add(k, 'raw_meat', 6); },
  },
  magical_beast: {
    coin: 60, note: 'Magical beast: nothing to hold (claws, fangs and tail are your weapons) and nothing for a head or feet like yours. Whatever armour your calling gives is cut and laced into barding for your back; a ring or a sacred token you keep. Raw meat from your last kill.',
    apply(k) { for (const s of Object.keys(k.equip)) if (!['body', 'acc1', 'acc2'].includes(s)) delete k.equip[s]; add(k, 'raw_meat', 4); },
  },
  death_knight: {
    coin: 80, undead: true, note: 'Undead: grave salve instead of potions, no food. An iron helm and an iron shield in place of the cap and the wooden one: a knight\'s kit, even dead.',
    apply(k) { swap(k, 'leather_cap', 'iron_helm'); swap(k, 'wooden_shield', 'iron_shield'); },
  },
  ghost: {
    coin: 30, undead: true, note: 'Undead: grave salve instead of potions, no food. A ghost wears what it was buried in: plain clothes instead of leather or hides, and no boots for feet you do not have.',
    apply(k) { delete k.equip.feet; if (['leather_armor', 'hide_armor', 'gambeson'].includes(k.equip.body)) k.equip.body = 'clothes'; },
  },
  succubus: {
    coin: 200, note: 'Succubus: fine silk instead of leather, and more coin than most start with, because people give you things.',
    apply(k) { swap(k, 'leather_armor', 'silk_finery'); add(k, 'ale', 1); },
  },
  zern: {
    coin: 60, note: 'Zern: the shell is your armour, so you wear no mail or helm; a spear for the hive\'s soldiers.',
    apply(k, cls) {
      if (['chainmail', 'hide_armor', 'leather_armor'].includes(k.equip.body) && (cls === 'fighter' || cls === 'warrior')) k.equip.body = 'clothes';
      delete k.equip.head;
      if (cls === 'warrior') { k.equip.main = 'spear_crude'; delete k.equip.off; }
      add(k, 'herb_stew', 2);
    },
  },
};

// The full kit for a race and class: { equip: {slot: id}, items: [[id, n]], coin, notes }.
// arm: the kind of weapon they chose (startingArms): of somebody with no job (clsId: their race's own class) one of the
// six plain ones, of somebody with one any their job teaches; none: the one the kit comes with.
export function startingKit(raceId, clsId, arm = null) {
  const plain = TREE_CLASSES[clsId]?.tree.side === 'race';
  const at = plain ? null : jobOf(clsId), job = JOB_KITS[at], base = plain ? PLAIN_KITS[arm] || PLAIN_KITS.dagger : job || CLASS_KITS[clsId] || CLASS_KITS.fighter;
  const named = plain ? null : CLASSES[at || clsId]?.name;
  if (plain) clsId = 'plain';
  if (job) clsId = job.as;
  const k = { equip: { ...base.equip }, items: base.items.map((x) => [...x]) };
  let own = false; // (a weapon of their own choosing: the kit's words tell of the one it comes with)
  const R = RACE_KITS[raceId] || RACE_KITS.human;
  R.apply?.(k, clsId);
  // (a people's own weapon only where the job is trained with it: a dwarf Knight keeps the longsword)
  if (job && k.equip.main && k.equip.main !== base.equip.main) { const W = ITEMS[k.equip.main].weapon, w = W.kind || W.vis; if (!PLAIN.includes(w) && !TREE_CLASSES[at].weapons.includes(w)) k.equip.main = base.equip.main; }
  // the weapon they chose instead of the one it comes with; a shield goes with a one-handed one only
  if (job && arm && k.equip.main && armKind(k.equip.main) !== arm && startingArms(raceId, at).includes(arm)) {
    k.equip.main = firstArm(raceId, arm); own = true;
    if (ITEMS[k.equip.main].weapon?.two) delete k.equip.off;
  }
  // the undead and demons pray to darker powers: a death's-head fetish instead of a holy symbol
  const dark = (R.undead || raceId === 'demon' || raceId === 'fallen_angel') && Object.values(k.equip).includes('holy_symbol');
  if (dark) { swap(k, 'holy_symbol', 'dark_symbol'); for (const it of k.items) if (it[0] === 'holy_water') it[0] = 'unholy_water'; }
  // everyone gets something to heal with and something to eat, suited to what they are
  if (R.undead) {
    // a class kit's healing potions (an alchemist's) become grave salve too
    const potions = k.items.filter(([id]) => /^potion_/.test(id)).reduce((n, x) => n + x[1], 0);
    k.items = k.items.filter(([id]) => !/^potion_/.test(id));
    add(k, 'dark_salve', 2 + potions);
  }
  else add(k, 'potion_minor', 1);
  if (!R.undead && !R.construct && !k.items.some(([id]) => ITEMS[id]?.use?.food)) add(k, 'bread', 3);
  if (R.undead || R.construct) k.items = k.items.filter(([id]) => !ITEMS[id]?.use?.food || id === 'raw_meat');
  // a Bard wears only a Bard's gear (data/gear.js bard: true): whatever a people's kit put on that is not, it does without
  if (clsId === 'bard' && raceId !== 'fallen_angel') { // (a fallen angel is free of the rule: rpg/character.js bardFree)
    // (a body with no hands, a dragon or a magical beast, whose kit has nothing held, sings with no instrument)
    const hands = !!k.equip.main;
    for (const s of Object.keys(k.equip)) if (k.equip[s] && !bardGear(ITEMS[k.equip[s]])) delete k.equip[s];
    if (hands) k.equip.main ||= 'lute';
  }
  for (const s of Object.keys(k.equip)) if (!k.equip[s] || !ITEMS[k.equip[s]]) delete k.equip[s];
  k.items = k.items.filter(([id, n]) => ITEMS[id] && n > 0);
  k.coin = R.coin ?? 120;
  k.notes = [own ? `${ITEMS[k.equip.main].name}, your own choice, and what else your class carries.` : base.note, (plain && R.plain) || R.note, dark && 'A death\'s-head fetish in place of the holy symbol and unholy water in place of holy: your prayers go to darker powers.'].filter(Boolean);
  k.cls = named;
  return k;
}

// ------------------------------------------------------------------- a player who begins as one of the guests (#466)
// What each of them holds and wears that is theirs alone, from the first day (data/items.js only: nobody else can use it):
// the weapon of their own that they did not choose for their hand is in the pack.
const GUEST_OWN = {
  trap_trick: { arms: { cards: 'tt_deck' }, equip: { off: 'tt_umbrella', body: 'tt_dress' }, note: 'Your own deck, your umbrella and your dress. Nobody else can use any of them, and they grow as you do.' },
  hellsing: { arms: { shotgun: 'betsy', pistol: 'mercy_and_judgment', longsword: 'absolution', whip: 'chains_of_penance' }, equip: { body: 'mourning_coat', head: 'hunters_hat', acc1: 'last_dawn' }, note: 'Your coat, your hat, your pendant and all four of your own weapons, Betsy among them. Nobody else can use any of them, and they grow as you do.' },
};
// The kinds of weapon that suit them, for a class of theirs that trains none (their race, a partner); the first is the one they begin with
const GUEST_ARMS = {
  rimuru: ['shortsword', 'longsword', 'katana'], trap_trick: ['cards', 'dagger', 'staff'], frieren: ['staff', 'wand', 'grimoire'], rudeus: ['staff', 'wand', 'grimoire', 'shortsword'],
  hellsing: ['shotgun', 'pistol', 'longsword', 'whip'], gojo: ['wraps', 'knuckles', 'staff'], sukuna: ['wraps', 'knuckles', 'staff'],
};
const guestArm = (who, race, kind) => GUEST_OWN[who]?.arms[kind] || (FIRST_ARMS[kind] ? firstArm(race, kind) : null);
// The kinds a guest can begin with in one of their classes: their own weapons first, then whatever else the class teaches.
export function guestArms(who, raceId, clsId) {
  const T = TREE_CLASSES[clsId], own = Object.keys(GUEST_OWN[who]?.arms || {}), like = GUEST_ARMS[who] || [];
  const teaches = T?.tree.side === 'job' ? startingArms(raceId, clsId) : (T?.weapons || like).filter((k) => k !== 'brew'); // (only an Alchemist holds a brew)
  return [...new Set([...own, ...like.filter((k) => teaches.includes(k)), ...teaches])].filter((k) => guestArm(who, raceId, k));
}
export function guestKit(who, raceId, clsId, arm = null) {
  const T = TREE_CLASSES[clsId], own = GUEST_OWN[who], arms = guestArms(who, raceId, clsId), job = T?.tree.side === 'job';
  if (!arms.includes(arm)) arm = arms[0];
  const k = job ? startingKit(raceId, clsId, arm) : { equip: { body: raceId === 'slime' ? 'clothes' : 'robe' }, items: [['rations', 2], ['potion_minor', 1], ...(raceId === 'slime' ? [['alchemist_fire', 1]] : [['mana_potion', 1]])], coin: RACE_KITS[raceId]?.coin ?? 120, notes: [], cls: null };
  if (own) { for (const [s, id] of Object.entries(own.equip)) k.equip[s] = id; delete k.equip.cloak; }
  if (who === 'frieren') k.equip.acc1 = 'frieren_drops';
  k.equip.main = guestArm(who, raceId, arm);
  if (ITEMS[k.equip.main].weapon?.two && k.equip.off) { if (own?.equip.off === k.equip.off) k.items.push([k.equip.off, 1]); delete k.equip.off; }
  for (const id of Object.values(own?.arms || {})) if (id !== k.equip.main) k.items.push([id, 1]);
  k.notes = [own ? own.note : who === 'frieren' ? 'Plain things to travel in, and the red earrings. Your coat and your own staff find their way back to you later.' : who === 'rudeus' ? 'Plain things to travel in. Your own staff finds its way back to you later.' : who === 'rimuru' ? 'Plain clothes that a slime can lie down in, a blade held by nobody in particular, and a flask of alchemist\'s fire brewed inside you.' : 'Plain clothes and wrapped hands. What you fight with, nobody can take from you.'];
  return k;
}
