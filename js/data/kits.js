// Starting equipment. Every class has its own kit, and each race changes it: dwarves carry axes
// and a pick, lizardmen fight with spears, the undead carry grave salve instead of healing
// potions (positive energy burns them), goblins start poor with crude gear, and so on.
import { ITEMS } from './items.js';
import { CLASSES } from './classes.js';

export const CLASS_KITS = {
  fighter: { equip: { main: 'longsword_crude', off: 'wooden_shield', body: 'leather_armor', head: 'leather_cap' }, items: [['rations', 2]], note: 'Sword, shield and leather: ready to hold a line.' },
  warrior: { equip: { main: 'battleaxe_crude', body: 'hide_armor' }, items: [['stamina_draught', 2], ['roast_meat', 2]], note: 'A heavy axe and hides. Stamina draughts for long fights.' },
  ranger: { equip: { main: 'shortbow', body: 'leather_armor', cloak: 'cloak' }, items: [['rations', 3], ['antidote', 1]], note: 'A bow for Overwatch and high ground, a cloak, trail rations.' },
  thief: { equip: { main: 'dagger_iron', body: 'leather_armor', hands: 'leather_gloves' }, items: [['lockpick', 3], ['smoke_pellet', 1]], note: 'A good dagger, lockpicks and a smoke pellet for a quick exit.' },
  cleric: { equip: { main: 'mace_crude', off: 'wooden_shield', body: 'vestments', acc1: 'holy_symbol' }, items: [['holy_water', 2]], note: 'Mace, shield, holy symbol (+healing) and holy water against the undead.' },
  mage: { equip: { main: 'staff_oak', body: 'robe', head: 'wizard_hat' }, items: [['mana_potion', 1], ['scroll_magic_arrow', 1]], note: 'Oak staff, robe and hat (+MP), a mana potion and a spare scroll.' },
  monk: { equip: { main: 'wraps', body: 'gi', feet: 'boots' }, items: [['stamina_draught', 1], ['herb_stew', 2]], note: 'Wrapped fists, a gi and good boots. Nothing to weigh you down.' },
  druid: { equip: { main: 'staff', body: 'hide_armor' }, items: [['enfine_herb', 3], ['antidote', 1], ['herb_stew', 1]], note: 'A plain staff, hides, herbs and an antidote.' },
};

const MARTIAL = new Set(['fighter', 'warrior', 'ranger']);
const swap = (k, from, to) => { for (const [s, id] of Object.entries(k.equip)) if (id === from) k.equip[s] = to; };
const add = (k, id, n = 1) => { const e = k.items.find((x) => x[0] === id); if (e) e[1] += n; else k.items.push([id, n]); };
const drop = (k, id) => { k.items = k.items.filter((x) => x[0] !== id); };

// Each race edits the class kit. `note` is shown in character creation.
export const RACE_KITS = {
  human: { coin: 150, note: 'Village-raised: a little more coin and an extra day of rations.', apply(k) { add(k, 'rations', 1); } },
  elf: {
    coin: 120, note: 'Elven make: a longbow for rangers, a finer blade for fighters, and enfine herbs.',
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
    coin: 140, note: 'Dwarven steel: an axe and iron shield or a greataxe, an iron helm for fighters, a pick, ale and ingots.',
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
};

// The full kit for a race and class: { equip: {slot: id}, items: [[id, n]], coin, notes }.
export function startingKit(raceId, clsId) {
  const base = CLASS_KITS[clsId] || CLASS_KITS.fighter;
  const k = { equip: { ...base.equip }, items: base.items.map((x) => [...x]) };
  const R = RACE_KITS[raceId] || RACE_KITS.human;
  R.apply?.(k, clsId);
  // the undead and demons pray to darker powers: a death's-head fetish instead of a holy symbol
  const dark = (R.undead || raceId === 'demon') && Object.values(k.equip).includes('holy_symbol');
  if (dark) { swap(k, 'holy_symbol', 'dark_symbol'); for (const it of k.items) if (it[0] === 'holy_water') it[0] = 'unholy_water'; }
  // everyone gets something to heal with and something to eat, suited to what they are
  if (R.undead) add(k, 'dark_salve', 2);
  else add(k, 'potion_minor', 1);
  if (!R.undead && !R.construct && !k.items.some(([id]) => ITEMS[id]?.use?.food)) add(k, 'bread', 3);
  if (R.undead || R.construct) k.items = k.items.filter(([id]) => !ITEMS[id]?.use?.food || id === 'raw_meat');
  for (const s of Object.keys(k.equip)) if (!k.equip[s] || !ITEMS[k.equip[s]]) delete k.equip[s];
  k.items = k.items.filter(([id, n]) => ITEMS[id] && n > 0);
  k.coin = R.coin ?? 120;
  k.notes = [base.note, R.note, dark && 'A death\'s-head fetish in place of the holy symbol and unholy water in place of holy: your prayers go to darker powers.'].filter(Boolean);
  k.cls = CLASSES[clsId]?.name;
  return k;
}
