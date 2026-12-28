// Making NPCs of your own. Every race and class has its own way, each with its own price:
// necromancers raise the dead, vampires make blood thralls, dwarves and automatons build golems,
// mages grow homunculi, rangers and druids tame beasts, summoners bind demons and clerics bind
// angels, demi-humans call their kin, insectoids lay broods, doppelgangers bud off mimics,
// veterans train apprentices and guild leaders commission members.
// What you make can fight, guard your home, work, trade, scout, spy, carry you and more.
// Everything here works on the save state S and is pure enough to test in node.
import { ITEMS } from '../data/items.js';
import { RACES } from '../data/races.js';
import { CLASSES, BASE_CLASSES } from '../data/classes.js';
import { OVERHAUL } from '../data/overhaul.js';
import { TREE, raceBase } from '../data/tree.js';
import { taughtBy } from './tree.js';
import * as CH from './character.js';
import * as GO from './goals.js';
import { PLACES } from '../world/geo.js';
import * as PER from '../data/personality.js';
import { manor as landManor, storeCap, storeUsed } from './estate.js';
import { jobNow, share, SWITCHES } from './needs.js';
import { holds as holdsLair, lairRaces, lairBudget, beds as lairBeds, bedsUsed as lairBedsUsed, JOBS as LAIR_JOBS } from './lair.js';

// Your home: the house you bought in town or, failing that, the manor house on your land (rpg/estate.js), or failing
// both, your lair (rpg/lair.js). Workers live and work there; with no town house their goods go to the land's store,
// which has only so much room, or into the lair's hoard.
export const hasHome = (S) => !!S.house || landManor(S) || holdsLair(S);
const lairOnly = (S) => !S.house && !landManor(S) && holdsLair(S);
const homeChest = (S) => (lairOnly(S) ? S.lair.hoard : S.house || !landManor(S) ? (S.houseChest ||= []) : S.estate.store.items);
const roomLeft = (S) => (S.house || !landManor(S) ? Infinity : Math.max(0, storeCap(S) - storeUsed(S)));

// ------------------------------------------------------------------ what made NPCs can do
// party: travels and fights with you. base: lives and works at your property. away: works out in the world.
export const NPC_TYPES = {
  fighter: { name: 'Fighter', icon: 'sword', where: 'party', desc: 'Travels with you and fights at your side.' },
  guard: { name: 'Guard', icon: 'shield', where: 'base', desc: 'Watches your property. Thieves break in now and then; guards stop them and claim the bounty.' },
  laborer: { name: 'Labourer', icon: 'anvil', where: 'base', desc: 'Cuts wood, quarries stone and digs ore every day into your storage chest.' },
  farmer: { name: 'Farmer', icon: 'leaf', where: 'base', desc: 'Grows wheat, herbs and mushrooms every day.' },
  hunter: { name: 'Hunter', icon: 'bow', where: 'base', desc: 'Brings back meat, pelts and hides every day.' },
  smith: { name: 'Smith', icon: 'anvil', where: 'base', desc: 'Smelts the ore in your chest into ingots and forges a weapon from spare iron.' },
  alchemist: { name: 'Alchemist', icon: 'flask', where: 'base', desc: 'Brews healing potions and antidotes from the herbs in your chest.' },
  cook: { name: 'Cook & housekeeper', icon: 'home', where: 'base', desc: 'Turns raw food into meals, and makes every other worker at the base 20% more productive.' },
  healer: { name: 'Healer', icon: 'heart', where: 'base', desc: 'Your people resting at home are restored to full health each day.' },
  researcher: { name: 'Researcher', icon: 'book', where: 'base', desc: 'Studies with you: a little experience every day and +1 to a crafting skill every other day.' },
  merchant: { name: 'Merchant', icon: 'coin', where: 'away', desc: 'Trades in town for you and brings home coin every day (more with Charisma); sells junk from your chest.' },
  courier: { name: 'Courier', icon: 'wagon', where: 'away', desc: 'Runs paid errands between towns, and sells the monster parts in your chest at market price.' },
  scout: { name: 'Scout', icon: 'map', where: 'away', desc: 'Roams the land: every few days marks an undiscovered place on your map and warns you of what is coming.' },
  spy: { name: 'Spy', icon: 'eye', where: 'away', desc: 'Infiltrates the powers of the region and brings back secrets and blackmail money. Can be caught.' },
  mount: { name: 'Mount', icon: 'run', where: 'with', desc: 'Carries you: +40% travel speed outdoors while it is with you. Does not fight.' },
  familiar: { name: 'Familiar', icon: 'spark', where: 'with', desc: 'A small bound creature that shares its senses: +10 accuracy in battle and you are never ambushed.' },
};

// ------------------------------------------------------------------ helpers on state
const cls = (S, k) => CH.levelsAs(S.player, k); // (the class tree's in its place too: rpg/tree.js levelsAs)
const L = (S) => CH.totalLevel(S.player);
const has = (S, id, n = 1) => (S.inv.find((x) => x.id === id)?.n || 0) >= n;
const race = (S) => S.player.race;
// caster levels from every class that casts, racial ones too (a Skeleton Mage or Elder Lich is an arcane caster)
const arcane = (S) => CH.casterLevels(S.player).arcane;
const attr = (S, a) => CH.effAttrs(S.player)[a];
const near = (pos, ids, r) => pos && ids.some((id) => PLACES[id] && Math.hypot(pos.x - PLACES[id].x, pos.z - PLACES[id].z) < r);
const scale = (n, f) => Math.max(1, Math.round(n * f));

// ------------------------------------------------------------------ trades, under the class tree (data/overhaul.js)
// Whoever you commission or raise may be begun in any job that you, or anyone in your party, guild or lair, has learned
// (rpg/goals.js knownJobs), or in none: they are then only what their people make them, and their other levels wait for
// you. NO_JOB stands for that in the forms.
export const NO_JOB = 'none';
export const jobChoices = (S) => (OVERHAUL ? [...GO.knownJobs(S), NO_JOB] : BASE_CLASSES);
export const jobName = (id) => (id === NO_JOB ? 'No job yet' : CLASSES[id]?.name || id);

// ------------------------------------------------------------------ the ways to create
// Each method: who(S) → list of unmet requirements; options(S) → types/races/bodies/max level;
// quote(S, o, where) → the full price; make(S, o) → the character's race, class, look and body.
export const METHODS = {
  apprentice: {
    name: 'Train an apprentice', icon: 'book', by: 'Any class at level 5+',
    desc: 'Take on a young apprentice and teach them your craft. Slow and expensive, but they learn your class and can grow.',
    who(S) { const out = []; if (!bestBase(S, 5)) out.push('Level 5 in a base class'); if (!hasHome(S)) out.push('A home of your own to house them (a town house or the manor on your land)'); return out; },
    options(S) {
      const k = bestBase(S, 5) || 'fighter';
      const own = RACES[race(S)].acceptance === 'accepted' ? [] : [race(S)];
      return { types: APPRENTICE_TYPES[k] || ['fighter'], races: [...new Set(['human', 'half_elf', 'elf', 'dark_elf', 'dwarf', ...own])], cls: k, maxLevel: Math.max(1, Math.floor((CLASSES[k].tree ? CH.lineLevels(S.player, k) : cls(S, k)) / 2)) };
    },
    quote(S, o) {
      const lv = o.lvl, q = { coin: 500 + 150 * lv * lv, days: 8 + lv * 2, upkeep: 4 + lv * 2, notes: [] };
      if (race(S) === 'human') { q.days -= 2; q.notes.push('Human teacher: learn quickly, 2 days faster'); }
      if (race(S) === 'elf' || race(S) === 'dark_elf') { q.days += 3; q.notes.push('Elven teaching is patient: 3 days slower, 20% cheaper'); q.coin = Math.round(q.coin * 0.8); }
      if (o.race !== race(S) && CH.acceptanceOf(S.player) !== 'accepted') { q.coin = Math.round(q.coin * 1.6); q.notes.push(`${RACES[o.race].name} families charge a ${RACES[race(S)].name} far more`); }
      return q;
    },
    make(S, o) { return { race: o.race, cls: this.options(S).cls, form: null }; },
  },
  undead: {
    name: 'Raise the dead', icon: 'skull', by: 'Necromancer, or an undead race at level 3+',
    desc: 'Bind bones and dead flesh with negative energy. Undead never eat, never tire and never question, but the living hate them.',
    who(S, w) {
      const out = [];
      const ok = cls(S, 'necromancer') >= 1 || (RACES[race(S)].undead && L(S) >= 3) || (arcane(S) >= 6 && S.player.karma <= -50);
      if (!ok) out.push('Necromancer class, an undead race at level 3+, or an arcane caster of level 6+ with a dark heart (karma −50 or lower)');
      if (!w?.night) out.push('Only at night');
      return out;
    },
    options(S) { return { types: ['fighter', 'guard', 'laborer', 'farmer', 'courier'], bodies: ['skeleton', 'zombie', 'skeleton_archer'], maxLevel: Math.max(1, Math.floor((cls(S, 'necromancer') * 2 + L(S)) / 2)) }; },
    quote(S, o) {
      const lv = o.lvl, nec = cls(S, 'necromancer') > 0, und = RACES[race(S)].undead;
      const f = nec ? 0.7 : 1;
      const items = o.body === 'zombie' ? [['raw_meat', scale(3 + lv * 2, f)], ['bone_dust', scale(lv, f)]] : [['bone', scale(2 + lv, f)], ['bone_dust', scale(1 + lv, f)]];
      const q = { items, mp: scale(20 + lv * 8, f), karma: und ? -2 * lv : -(10 + lv * 4), hours: 2, upkeep: 0, notes: [] };
      if (nec) q.notes.push('Necromancer: 30% less material and mana');
      if (und) q.notes.push('Undead raising undead: it is your nature, little karma lost');
      if (o.type === 'fighter') q.items.push(['ectoplasm', 1]);
      if (CH.derived(S.player).maxMp < q.mp) { q.mp = 0; q.hpPct = 0.3; q.notes.push('No mana to spend: you pour in your own negative energy instead (30% of your HP)'); }
      return q;
    },
    make(S, o) { return { race: o.body === 'zombie' ? 'zombie' : 'skeleton', cls: o.body === 'skeleton_archer' ? 'ranger' : o.type === 'fighter' ? 'warrior' : 'fighter', form: null, monster: o.type === 'fighter' || o.type === 'guard' ? o.body : null }; },
  },
  thrall: {
    name: 'Make a blood thrall', icon: 'drop', by: 'Vampire at level 4+',
    desc: 'Drain a mortal almost to death and give them your blood. They stay loyal, pale and hungry. It weakens you for days.',
    who(S, w) { const out = []; if (race(S) !== 'vampire' || L(S) < 4) out.push('Vampire race at level 4+'); if (!w?.night) out.push('Only at night'); return out; },
    options(S) { return { types: ['fighter', 'spy', 'cook', 'merchant', 'guard'], races: ['human', 'half_elf', 'elf', 'dwarf'], maxLevel: Math.max(1, L(S) - 2) }; },
    quote(S, o) { return { hpPct: 0.5, injured: 2 + Math.ceil(o.lvl / 2), karma: -(25 + o.lvl * 3), coin: 60 * o.lvl, hours: 3, upkeep: 0, notes: ['You give half your blood: HP halved and wounded until you sleep eight hours', 'Coin: a purse to buy someone\'s silence'] }; },
    make(S, o) { return { race: o.race, cls: o.type === 'fighter' || o.type === 'guard' ? 'fighter' : 'thief', form: null, look: { skin: 0xe8e0e0, eyes: 0xc01010 } }; },
  },
  golem: {
    name: 'Build a golem', icon: 'anvil', by: 'Dwarf at level 4+, Automaton at level 3+, or arcane caster level 6+',
    desc: 'Shape stone and iron around a gemstone core. Golems are strong, tireless and need no pay, but cost a fortune in materials.',
    who(S) {
      const out = [];
      if (!((race(S) === 'dwarf' && L(S) >= 4) || (race(S) === 'automaton' && L(S) >= 3) || arcane(S) >= 6)) out.push('Dwarf at level 4+, Automaton at level 3+, or an arcane caster of level 6+');
      if (!hasHome(S)) out.push('A home with room for a workshop');
      return out;
    },
    options(S) { return { types: ['fighter', 'guard', 'laborer', 'smith', 'mount'], maxLevel: Math.max(1, L(S)) }; },
    quote(S, o) {
      const lv = o.lvl, dw = race(S) === 'dwarf', au = race(S) === 'automaton';
      const f = dw ? 0.75 : 1;
      const q = { items: [['stone', scale(6 + lv * 2, f)], ['iron_ingot', scale(2 + lv, f)], ['gemstone', 1 + Math.floor(lv / 4)]], coin: 200 * lv, days: au ? 1 + Math.ceil(lv / 3) : 2 + Math.ceil(lv / 2), upkeep: 0, notes: [] };
      if (lv >= 6) q.items.push(['steel_ingot', Math.floor(lv / 3)]);
      if (dw) q.notes.push('Dwarven craft: 25% less stone and iron');
      if (au) q.notes.push('Automaton: you know the patterns, built faster');
      if (!dw && !au) { q.mp = 40 + lv * 10; q.notes.push('Built by magic alone: costs mana as well'); }
      return q;
    },
    make(S, o) { return { race: 'automaton', cls: o.type === 'smith' ? 'fighter' : 'warrior', form: 'golem' }; },
  },
  homunculus: {
    name: 'Grow a homunculus', icon: 'flask', by: 'Arcane caster level 4+ with Intelligence 14+',
    desc: 'An artificial person grown in a flask of herbs, fungus and mana. Small, clever and short-tempered.',
    who(S) { const out = []; if (arcane(S) < 4 || attr(S, 'int') < 14) out.push('Arcane caster level 4+ and Intelligence 14+'); if (!hasHome(S)) out.push('A home with an alchemy bench'); return out; },
    options(S) { return { types: ['alchemist', 'researcher', 'cook', 'familiar'], maxLevel: Math.max(1, Math.floor(arcane(S) / 2) + 1) }; },
    quote(S, o) { const lv = o.lvl; return { items: [['enfine_herb', 3 + lv * 2], ['mushroom', 2 + lv], ['mana_potion', 1], ...(lv >= 3 ? [['gemstone', 1]] : [])], coin: 150 * lv, mp: 30 + lv * 5, days: 3, upkeep: 1, notes: ['Needs a few coppers of herbs a day to stay alive'] }; },
    make() { return { race: 'human', cls: 'mage', form: 'homunculus' }; },
  },
  tame: {
    name: 'Tame a beast', icon: 'paw', by: 'Ranger or Druid level 2+, Beast Tamer, or Dark Elf',
    desc: 'Earn the trust of a wild animal with food and patience, out in the wilds. It may simply run off with the meat.',
    who(S, w) {
      const out = [];
      if (!(cls(S, 'ranger') >= 2 || cls(S, 'druid') >= 2 || cls(S, 'beast_tamer') >= 1 || race(S) === 'dark_elf')) out.push('Ranger or Druid level 2+, a Beast Tamer, or a Dark Elf');
      if (w && w.town) out.push('Out in the wilds, away from towns');
      return out;
    },
    options(S) { const big = cls(S, 'beast_tamer') >= 1 || cls(S, 'druid') >= 6; return { types: ['fighter', 'guard', 'hunter', 'mount', 'familiar'], bodies: ['wolf', 'boar', ...(big ? ['dire_wolf'] : []), 'horse'], maxLevel: Math.max(1, cls(S, 'ranger') + cls(S, 'druid') + cls(S, 'beast_tamer') * 2 + (race(S) === 'dark_elf' ? 2 : 0)) }; },
    quote(S, o) {
      const lv = o.lvl, wis = CH.mod(attr(S, 'wis'));
      let chance = 0.35 + wis * 0.06 + cls(S, 'beast_tamer') * 0.06 + (cls(S, 'ranger') + cls(S, 'druid')) * 0.02 - lv * 0.03;
      if (race(S) === 'dark_elf') chance += 0.15;
      chance = Math.max(0.1, Math.min(0.92, chance));
      const meat = o.body === 'horse' ? [['wheat', 4 + lv * 2], ['bread', 2]] : [['raw_meat', 3 + lv * 2]];
      return { items: meat, hours: 4 + lv * 2, chance, upkeep: 1, notes: [`Chance it accepts you: ${Math.round(chance * 100)}% (Wisdom, class levels${race(S) === 'dark_elf' ? ', dark-elf beast affinity' : ''})`, 'On a failure the food is gone'] };
    },
    make(S, o) { return { race: 'human', cls: 'warrior', form: o.body, monster: o.body === 'horse' ? null : o.body, beast: true }; },
  },
  pact: {
    name: 'Bind a summoned being', icon: 'spark', by: 'Summoner, Demon or Angel at level 3+, or Cleric/Priest 5+ with good karma',
    desc: 'Call something from beyond and bind it with a lasting pact. It stays, but part of your mana stays with it.',
    who(S) { const out = []; if (!pactKind(S)) out.push('Summoner class, a Demon or Angel at level 3+, or a Cleric/Priest of level 5+ with karma 100+'); return out; },
    options(S) { const k = pactKind(S) || 'infernal'; return { types: k === 'divine' ? ['fighter', 'guard', 'healer', 'familiar', 'courier'] : ['fighter', 'guard', 'scout', 'spy', 'familiar'], kind: k, maxLevel: Math.max(1, L(S) - 1) }; },
    quote(S, o) {
      const lv = o.lvl, k = pactKind(S) || 'infernal', sm = cls(S, 'summoner') > 0;
      const q = { items: [['gemstone', 1 + Math.floor(lv / 3)], k === 'divine' ? ['holy_water', 2 + lv] : ['ectoplasm', 1 + Math.ceil(lv / 2)]], coin: scale(200 * lv, sm ? 0.75 : 1), mp: 30 + lv * 10, mpReserve: 4 + lv * 2, karma: k === 'divine' ? 5 : -(5 + lv * 2), hours: 6, upkeep: 0, notes: [] };
      if (sm) q.notes.push('Summoner: 25% cheaper');
      q.notes.push(`Keeps ${q.mpReserve} of your maximum MP bound while it serves`);
      if (k === 'divine' && S.player.karma < 100) q.problems = ['Your karma must stay at 100 or more'];
      return q;
    },
    make(S, o) { const k = pactKind(S) || 'infernal'; return { race: k === 'divine' ? 'angel' : 'demon', cls: o.type === 'healer' ? 'cleric' : o.type === 'fighter' || o.type === 'guard' ? 'warrior' : 'thief', form: o.type === 'familiar' ? (k === 'divine' ? 'wisp' : 'imp') : k === 'divine' ? 'angel' : null, monster: k === 'divine' && o.type === 'fighter' ? 'archangel_flame' : null }; },
  },
  kin: {
    name: 'Call your kin', icon: 'people', by: 'A race with a homeland on the map (goblin, orc, ogre, lizardman, troll, naga, frost giant, quagoa) at level 3+, near it',
    desc: 'Go to your people and prove yourself. Those who follow you want food, a share of the spoils and respect.',
    who(S, w) {
      const out = [];
      const r = race(S), home = KIN_HOME[r];
      if (!home || L(S) < 3) out.push('A goblin, orc, ogre, lizardman, troll, naga, frost giant or quagoa at level 3+ (the other races\' homelands are off the map)');
      else if (!near(w?.pos, home, 70)) out.push(`At your people's home: ${home.map((h) => PLACES[h].name).join(' or ')}`);
      if ((S.player.deeds?.battles_won || 0) < 5) out.push('5 battles won, to prove your strength');
      return out;
    },
    options(S) { return { types: ['fighter', 'guard', 'hunter', 'laborer', 'scout', 'farmer'], races: [KIN_HOME[race(S)] ? race(S) : 'goblin'], maxLevel: Math.max(1, L(S) - 1) }; },
    quote(S, o) { const lv = o.lvl; return { items: [['roast_meat', 4 + lv * 2], ['ale', 2 + lv]], coin: 60 * lv * lv, hours: 3, upkeep: 2 + lv, notes: ['They expect a feast, ale and a gift of coin', 'Upkeep: a share of food and coin each day'] }; },
    make(S, o) { return { race: race(S), cls: o.type === 'scout' || o.type === 'hunter' ? 'ranger' : o.type === 'farmer' ? 'druid' : 'warrior', form: null }; },
  },
  brood: {
    name: 'Lay a brood', icon: 'paw', by: 'Insectoid at level 3+',
    desc: 'Feed and lay a clutch; one hatchling survives to serve you. Costs you a great deal of food and strength.',
    who(S) { const out = []; if (race(S) !== 'insectoid' || L(S) < 3) out.push('Insectoid race at level 3+'); if (!hasHome(S)) out.push('A home to keep the brood chamber in'); return out; },
    options(S) { return { types: ['fighter', 'guard', 'laborer', 'farmer', 'scout'], races: ['insectoid'], maxLevel: Math.max(1, L(S) - 1) }; },
    quote(S, o) { const lv = o.lvl; return { items: [['raw_meat', 6 + lv * 3], ['mushroom', 2 + lv]], hpPct: 0.3, injured: 1, days: 3 + lv, upkeep: 1, notes: ['Laying takes a third of your HP and a day of rest'] }; },
    make(S, o) { return { race: 'insectoid', cls: o.type === 'scout' ? 'ranger' : 'warrior', form: null, look: { scale: 0.85 } }; },
  },
  mimic: {
    name: 'Bud a mimic', icon: 'user', by: 'Doppelganger at level 3+',
    desc: 'Split off part of yourself into a new shapeshifter. It costs experience you have earned: part of you goes with it.',
    who(S) { const out = []; if (race(S) !== 'doppelganger' || L(S) < 3) out.push('Doppelganger race at level 3+'); return out; },
    options(S) { return { types: ['spy', 'merchant', 'courier', 'cook', 'fighter'], races: ['doppelganger'], maxLevel: Math.max(1, L(S) - 2) }; },
    quote(S, o) { const lv = o.lvl; return { xp: 250 * lv * lv, days: 2, upkeep: 0, notes: ['Paid from the experience you have saved toward your next level'] }; },
    make(S, o) { return { race: 'doppelganger', cls: o.type === 'fighter' ? 'fighter' : 'thief', form: null }; },
  },
  guild: {
    name: 'Commission a guild member', icon: 'castle', by: 'Leader of a guild', goals: true, // (an end goal is chosen for them: rpg/goals.js)
    desc: 'Your guild finds, equips and swears in a new member of any race and class. Limited by your guild\'s level budget.',
    who(S) { return S.guild ? [] : ['Found a guild first (level 10, a property, and renown)']; },
    options(S) { return { types: Object.keys(NPC_TYPES).filter((t) => t !== 'mount' && t !== 'familiar'), races: Object.keys(RACES), classes: jobChoices(S), maxLevel: Math.max(1, L(S)) }; },
    quote(S, o) {
      const left = L(S) * 2 - (S.guild?.npcBudgetUsed || 0);
      return { coin: 100 * o.lvl * o.lvl, budget: o.lvl, upkeep: 0, notes: [`Guild level budget left: ${left}`], problems: o.lvl > left ? ['Not enough guild level budget'] : [] };
    },
    make(S, o) { return { race: o.race, cls: o.cls || (OVERHAUL ? NO_JOB : 'fighter'), form: null }; },
  },
  // A lair's own (rpg/lair.js): narrower than a guild's. Only your own people, or a people already in the lair (the
  // beasts in it stand for the beastmen), and only its jobs; a rank in it and a bed; paid in food (bone for the dead)
  // and your own hours breaking them in, never coin.
  lair: {
    name: 'Raise a member of your lair', icon: 'paw', by: 'Lord of a lair', goals: true,
    desc: 'Take in one of your own race, or of a race already in your lair, and break them in yourself. They hold a rank in it and obey whoever ranks above them. Limited by the lair\'s level budget and its beds.',
    who(S, w) {
      const out = [];
      if (!holdsLair(S)) return ['Hold a lair (beat its master in it, and take it)'];
      if (!w?.atLair) out.push('Be at your lair');
      if (lairBedsUsed(S) >= lairBeds(S)) out.push('A free bed in the lair (dig out sleeping dens)');
      return out;
    },
    options(S) { return { types: Object.keys(LAIR_JOBS), races: holdsLair(S) ? lairRaces(S) : [race(S)], classes: jobChoices(S), maxLevel: Math.max(1, L(S)) }; },
    quote(S, o) {
      const B = lairBudget(S), left = B.total - B.used, dead = RACES[o.race]?.undead;
      return { items: [[dead ? 'bone' : 'raw_meat', 2 + o.lvl * 2]], hours: Math.min(24, 2 + o.lvl), lairBudget: o.lvl, upkeep: 0,
        notes: [`Lair level budget left: ${left}`, dead ? 'Bone to raise them; the dead eat nothing after' : 'Food to win them over; after that they eat from the hoard like everyone else in the lair'],
        problems: o.lvl > left ? ['Not enough lair level budget'] : [] };
    },
    make(S, o) { return { race: o.race, cls: o.cls || (OVERHAUL ? NO_JOB : 'fighter'), form: null }; },
  },
};

// where each people lives on the map (the Great Forest of Tob held Gu the War Troll and Ryraryus the naga in the books; the
// frost giants and the quagoa live in the Azerlisia Mountains, whose foothills are on the map)
const KIN_HOME = { goblin: ['goblincamp', 'tob'], orc: ['goblincamp', 'mountains', 'hideout'], ogre: ['mountains', 'tob'], lizardman: ['greenclaw', 'lake'],
  troll: ['tob', 'mountains'], naga: ['tob'], frost_giant: ['mountains'], quagoa: ['mountains'] };
const APPRENTICE_TYPES = {
  fighter: ['fighter', 'guard', 'laborer', 'smith'],
  warrior: ['fighter', 'guard', 'laborer', 'hunter'],
  ranger: ['fighter', 'hunter', 'scout', 'courier'],
  thief: ['fighter', 'spy', 'scout', 'courier', 'merchant'],
  cleric: ['fighter', 'healer', 'cook', 'merchant'],
  mage: ['fighter', 'researcher', 'alchemist'],
  monk: ['fighter', 'guard', 'courier', 'healer'],
  druid: ['fighter', 'farmer', 'hunter', 'alchemist', 'healer'],
  samurai: ['fighter', 'guard', 'courier'],
  gunner: ['fighter', 'hunter', 'scout', 'guard'],
  alchemist: ['fighter', 'alchemist', 'healer', 'researcher', 'merchant'],
  bard: ['spy', 'merchant', 'cook', 'courier', 'scout'],
  shaman: ['healer', 'hunter', 'researcher', 'fighter', 'farmer'],
};
// (the class tree's sixteen jobs: those of the old class nearest to each)
for (const [k, as, more = []] of [['jb_swordsman', 'fighter'], ['jb_warrior', 'warrior'], ['jb_knight', 'fighter'], ['jb_lancer', 'warrior'], ['jb_martial', 'monk'], ['jb_ranger', 'ranger'], ['jb_thief', 'thief'],
  ['jb_arcane', 'mage'], ['jb_black', 'mage'], ['jb_red', 'mage', ['guard']], ['jb_cleric', 'cleric'], ['jb_druid', 'druid'], ['jb_seer', 'mage', ['spy', 'scout']], ['jb_bard', 'bard', ['fighter']], ['jb_alchemist', 'alchemist'],
  ['jb_engineer', 'fighter', ['researcher']]]) APPRENTICE_TYPES[k] = [...new Set([...APPRENTICE_TYPES[as], ...more])];
function bestBase(S, min) {
  let best = null, bl = min - 1;
  if (OVERHAUL) { for (const k of Object.keys(TREE.job)) if (CH.lineLevels(S.player, k) > bl) { bl = CH.lineLevels(S.player, k); best = k; } return best; }
  for (const k of BASE_CLASSES) if (cls(S, k) > bl) { bl = cls(S, k); best = k; }
  return best;
}
function pactKind(S) {
  if (race(S) === 'angel' && L(S) >= 3) return 'divine';
  if ((cls(S, 'cleric') >= 5 || cls(S, 'priest') >= 1) && S.player.karma >= 100) return 'divine';
  if (cls(S, 'summoner') >= 1) return S.player.karma >= 100 ? 'divine' : 'infernal';
  if (race(S) === 'demon' && L(S) >= 3) return 'infernal';
  return null;
}

// ------------------------------------------------------------------ limits
export function capacity(S) {
  const max = 1 + Math.floor(L(S) / 5) + (S.house ? 2 : 0) + (landManor(S) ? 2 : 0) + (S.guild ? 3 : 0) + (holdsLair(S) ? 2 : 0); // a manor on your land (rpg/estate.js) houses two more, and so does a lair
  const used = Object.values(S.made || {}).filter((m) => !m.gone && m.method !== 'guild' && m.method !== 'lair').length;
  return { max, used };
}

// Is a method usable now, and with which choices?  w = { pos, town } from the game.
export function status(S, id, w) {
  const M = METHODS[id];
  const why = M.who(S, w);
  return { ok: why.length === 0, why, opts: M.options(S) };
}

// The complete price, with every problem that would stop you paying it.
export function quote(S, id, o, w) {
  const M = METHODS[id];
  const st = status(S, id, w);
  const q = { coin: 0, items: [], mp: 0, hpPct: 0, xp: 0, karma: 0, hours: 0, days: 0, upkeep: 0, notes: [], problems: [], ...M.quote(S, o) };
  const own = q.problems || [];
  q.problems = [...st.why];
  const opts = st.opts;
  if (!o.lvl || o.lvl < 1 || o.lvl > opts.maxLevel) q.problems.push(`Level must be 1–${opts.maxLevel}`);
  if (!opts.types.includes(o.type)) q.problems.push(`This method cannot make a ${NPC_TYPES[o.type]?.name || o.type}`);
  if (opts.races && !opts.races.includes(o.race)) q.problems.push('Choose a race this method allows');
  if (OVERHAUL && opts.classes && !opts.classes.includes(o.cls || NO_JOB)) q.problems.push('Choose a class that you or someone of yours has learned');
  if (opts.bodies && !opts.bodies.includes(o.body)) q.problems.push('Choose a body');
  if (o.body === 'horse' && o.type !== 'mount') q.problems.push('Horses only serve as mounts');
  if (id === 'tame' && o.type === 'mount' && o.body !== 'horse' && o.body !== 'dire_wolf') q.problems.push('Only horses and dire wolves can carry you');
  if (NPC_TYPES[o.type]?.where === 'base' && !hasHome(S)) q.problems.push('Workers need a home of yours to live and work in (a town house or the manor on your land)');
  if (S.coin < q.coin) q.problems.push(`Need ${q.coin} copper (you have ${S.coin})`);
  for (const [it, n] of q.items) if (!has(S, it, n)) q.problems.push(`Need ${n} × ${ITEMS[it]?.name || it} (you have ${S.inv.find((x) => x.id === it)?.n || 0})`);
  if (q.mp && S.player.mp < q.mp) q.problems.push(`Need ${q.mp} MP (you have ${Math.floor(S.player.mp)})`);
  if (q.xp && S.player.xp < q.xp) q.problems.push(`Need ${q.xp} experience saved toward your next level (you have ${Math.floor(S.player.xp)})`);
  const cap = capacity(S);
  if (id !== 'guild' && id !== 'lair' && cap.used >= cap.max) q.problems.push(`You can keep only ${cap.max} creation${cap.max === 1 ? '' : 's'} at your level and holdings (more with levels, a home and a guild)`);
  if (!o.name || !o.name.trim()) q.problems.push('Give them a name');
  q.problems.push(...own);
  return q;
}

// Take the price from the player. Returns false if the tame roll fails (the price is still paid).
export function pay(S, q, roll = Math.random()) {
  S.coin -= q.coin;
  for (const [it, n] of q.items) CH.invRemove(S.inv, it, n);
  if (q.mp) S.player.mp -= q.mp;
  if (q.hpPct) S.player.hp = Math.max(1, S.player.hp - CH.derived(S.player).maxHp * q.hpPct);
  if (q.injured) S.player.injured = Math.max(S.player.injured || 0, q.injured);
  if (q.xp) S.player.xp -= q.xp;
  if (q.karma) S.player.karma += q.karma;
  if (q.mpReserve) S.player.mpReserve = (S.player.mpReserve || 0) + q.mpReserve;
  if (q.budget && S.guild) S.guild.npcBudgetUsed = (S.guild.npcBudgetUsed || 0) + q.budget;
  if (q.lairBudget && S.lair) S.lair.npcBudgetUsed = (S.lair.npcBudgetUsed || 0) + q.lairBudget;
  return q.chance == null || roll < q.chance;
}

// Build the character for a made NPC (not yet added to the save).
export function makeChar(S, id, o, q, uid) {
  const M = METHODS[id];
  const m = M.make(S, o);
  // (under the class tree: the trade its maker gave it is its own, taught or not; one without a trade begins as its people's)
  if (OVERHAUL && M.goals) return finish(towardGoal(S, o, m, uid), S, id, o, q, m);
  const known = OVERHAUL ? taughtBy(S.player) : null, none = OVERHAUL && (m.cls === NO_JOB || !m.cls);
  if (none) m.cls = raceBase(m.race) || RACES[m.race]?.racial?.[0] || 'jb_warrior';
  const c = CH.newCharacter({ id: uid, name: o.name.trim().slice(0, 30), race: m.race, sex: o.sex || 'f', look: { ...(o.look || {}), ...(m.look || {}) }, cls: m.cls, karma: karmaOf(m.race) });
  if (m.monster) { c.monster = m.monster; CH.kindKarma(c); }
  if (m.beast) c.beast = true;
  // levels past the first spread over the classes they can follow, each only to its cap (character.js classPlan)
  const plan = CH.classPlan(c, m.cls, known);
  c.pendingLevels += CH.spreadLevels(c, Math.min(o.lvl, CH.levelCap(c)) - 1, none ? plan.filter((k) => CLASSES[k].racial) : plan);
  return finish(c, S, id, o, q, m);
}
const karmaOf = (race) => (race === 'angel' ? 100 : RACES[race]?.undead || race === 'demon' || race === 'fallen_angel' ? -100 : 0);
// Someone made toward an end goal (o.goal: { job, race } true awakenings, or { own: true } for every level left to you;
// none chosen: the first of each): every level goes where the goal wants it, and none of it is dice (rpg/goals.js).
function towardGoal(S, o, m, uid) {
  const who = { id: uid, name: o.name.trim().slice(0, 30), race: m.race, sex: o.sex || 'f', look: { ...(o.look || {}), ...(m.look || {}) }, karma: karmaOf(m.race) };
  return GO.raise(who, GO.settle(GO.bodyOf(who), o.goal, m.cls === NO_JOB ? null : m.cls || null), o.lvl, GO.knownJobs(S));
}
function finish(c, S, id, o, q, m) {
  if (OVERHAUL) CH.lateChoice(c);
  CH.restore(c);
  c.tactic = 'manual';
  if (m.form) c.form = m.form;
  c.made = { method: id, type: o.type, upkeep: q.upkeep || 0, mpReserve: q.mpReserve || 0 };
  c.traits = PER.cleanTraits(o.traits);
  c.personality = (o.personality || '').slice(0, 300);
  if (o.bio) c.bio = o.bio.slice(0, 300);
  return c;
}

// ------------------------------------------------------------------ daily work
const CHEST_MAX = 60;
function chestAdd(S, id, n) {
  if (!ITEMS[id] || n <= 0) return 0;
  const C = homeChest(S), cur = C.find((x) => x.id === id);
  const have = cur?.n || 0;
  const take = Math.max(0, Math.min(n, CHEST_MAX - have, roomLeft(S)));
  if (!take) return 0;
  if (cur) cur.n += take; else C.push({ id, n: take });
  return take;
}
function chestTake(S, id, n) {
  const C = homeChest(S), cur = C.find((x) => x.id === id);
  if (!cur || cur.n < n) return false;
  cur.n -= n;
  if (cur.n <= 0) C.splice(C.indexOf(cur), 1);
  return true;
}
const chestN = (S, id) => homeChest(S).find((x) => x.id === id)?.n || 0;
const JUNK = ['goblin_ear', 'ogre_tusk', 'troll_hide', 'bone', 'wolf_pelt', 'boar_hide', 'lich_dust', 'ectoplasm'];

// ------------------------------------------------------------------ Necessary (rpg/needs.js)
const FOODS = ['roast_meat', 'bread', 'rations', 'raw_meat', 'herb_stew'];
const VERB = { guard: 'standing guard', laborer: 'labouring', farmer: 'farming', hunter: 'hunting', smith: 'smithing', alchemist: 'brewing', cook: 'cooking', healer: 'tending the hurt', researcher: 'studying', merchant: 'trading', courier: 'running errands', scout: 'scouting', spy: 'spying' };
export const needVerb = (j) => VERB[j] || (j ? NPC_TYPES[j]?.name.toLowerCase() : 'resting');
// What your home and guild need, most pressing first, for your people set to Necessary (the lair's members have the
// lair's needs: rpg/lair.js). Every guild guard on your land when raiders come at it tonight; guards enough that no
// thief gets past them while the storage chest holds anything and no vault keeps it; a guild guard on your land while
// the guild sits on it (each makes raids rarer); a healer while anyone you lead is hurt; a smith, alchemist or cook
// while ore, herbs or raw food wait in the chest; a labourer while the stores are short of wood and stone (or ore for a
// smith), a farmer of herbs for an alchemist, a hunter (or farmer) while food runs short; a merchant (or courier) while
// your money will not cover a week of upkeep; a scout while places are unmapped. With nothing pressing: training or
// contracts at the guild if it has a yard or an office, otherwise trade, then labour. Work at home only with a home.
// ctx: { day, vault: the chest cannot be robbed, upkeep: the guild's rooms a day, idleUseful, undiscovered: [placeId] }
// Sets each one's now and why; returns lines for the ones whose work changed.
export function assignNeeds(S, ctx = {}) {
  const out = [], made = Object.entries(S.made || {}), mine = ([id, m]) => m.method !== 'lair' && !m.gone && !m.pending && S.companions[id] && !S.party.includes(id) && S.npcs?.[id]?.alive !== false;
  const flex = made.filter(([id, m]) => m.job === 'need' && mine([id, m])).map(([id]) => id);
  if (!flex.length) return out;
  const home = hasHome(S), day = ctx.day ?? Math.floor((S.t || 0) / 86400), n = (it) => chestN(S, it);
  const on = (j) => made.filter(([id, m]) => m.job === j && mine([id, m])).map(([id]) => id);
  const can = (id, j) => (S.made[id].types || []).includes(j) && SWITCHES(j) && (NPC_TYPES[j]?.where !== 'base' || home);
  const lvl = (id) => CH.totalLevel(S.companions[id]);
  const strong = (xs) => xs.sort((a, b) => lvl(b) - lvl(a));
  const guild = (id) => (S.guild?.members || []).includes(id), guildStrong = (xs) => strong(xs.filter(guild));
  const onLand = S.guild?.base === 'estate' && !!S.estate, room = roomLeft(S) > 0;
  const needs = [];
  if (onLand && S.estate.raidAt) needs.push({ job: 'guard', want: Infinity, why: 'raiders are coming at your land tonight', pick: guildStrong });
  if (S.house && (S.houseChest || []).length && !ctx.vault) {
    const def = on('guard').reduce((a, id) => a + 4 + lvl(id) * 2, 0), threat = 8 + Math.floor(day / 30);
    if (def < threat) needs.push({ job: 'guard', want: threat - def, each: (id) => 4 + lvl(id) * 2, why: 'thieves have their eye on the storage chest', pick: strong });
  }
  if (onLand && !on('guard').some(guild)) needs.push({ job: 'guard', want: 1, why: 'raiders come at your land, and a guard there makes them rarer', pick: guildStrong });
  const hurt = [S.player, ...Object.values(S.companions || {})].filter((c) => c?.injured > 0);
  if (hurt.length && !on('healer').length) needs.push({ job: 'healer', want: 1, why: `${hurt[0].name}${hurt.length > 1 ? ` and ${hurt.length - 1} more are` : ' is'} hurt` });
  if (n('iron_ore') >= 2 && !on('smith').length) needs.push({ job: 'smith', want: 1, why: `${n('iron_ore')} iron ore wait to be smelted` });
  if (n('enfine_herb') >= 2 && !on('alchemist').length) needs.push({ job: 'alchemist', want: 1, why: `${n('enfine_herb')} herbs wait to be brewed` });
  if ((n('raw_meat') >= 2 || n('wheat') >= 3) && !on('cook').length) needs.push({ job: 'cook', want: 1, why: 'raw food waits to be cooked' });
  if (room) {
    const short = ['wood', 'stone'].filter((it) => n(it) < 10);
    if (short.length) needs.push({ job: 'laborer', want: 1 - on('laborer').length, why: `the stores are short of ${short.join(' and ')}` });
    else if (n('iron_ore') < 4 && on('smith').length) needs.push({ job: 'laborer', want: 1 - on('laborer').length, why: 'the smith wants ore' });
    if (n('enfine_herb') < 4 && on('alchemist').length) needs.push({ job: 'farmer', want: 1 - on('farmer').length, why: 'the alchemist wants herbs' });
    const food = FOODS.reduce((a, it) => a + n(it), 0) + Math.floor(n('wheat') / 3);
    if (food < 6) { const j = flex.some((id) => can(id, 'hunter')) ? 'hunter' : 'farmer'; needs.push({ job: j, want: 1 - on(j).length, why: `the stores are short of food (${food})` }); }
  }
  const upkeep = made.reduce((a, [id, m]) => a + (mine([id, m]) ? m.upkeep || 0 : 0), 0) + (ctx.upkeep || 0);
  if (S.coin < Math.max(100, upkeep * 7)) { const j = flex.some((id) => can(id, 'merchant')) ? 'merchant' : 'courier'; needs.push({ job: j, want: 1 - on(j).length, why: upkeep ? `your money will not cover a week of upkeep (${upkeep * 7}c)` : 'your purse is nearly empty' }); }
  if (ctx.undiscovered?.length && !on('scout').length) needs.push({ job: 'scout', want: 1, why: `${ctx.undiscovered.length} places are still not on your map` });
  const rest = (id) => {
    if (ctx.idleUseful && S.guild && home) return { now: null, why: 'nothing pressing: training and taking contracts at the guild' };
    const j = ['merchant', 'courier', 'laborer', 'farmer', 'hunter', 'guard'].find((t) => can(id, t)) || (S.made[id].types || []).find((t) => can(id, t));
    return { now: j || null, why: 'nothing pressing' };
  };
  const got = share(needs, strong(flex), can, rest);
  for (const [id, g] of Object.entries(got)) {
    const m = S.made[id];
    if (m.now !== g.now) out.push(`${S.companions[id].name} turned to ${needVerb(g.now)}: ${g.why}.`);
    m.now = g.now; m.why = g.why;
  }
  return out;
}

// Every made NPC (and guild member) with a job works once a day. Returns lines for the journal.
// ctx: { rng, day, undiscovered: [placeId], warn: () => text|null, sell: (itemId) => copper, vault, upkeep, idleUseful }
export function dailyWork(S, ctx) {
  const rng = ctx.rng || Math.random, day = ctx.day || 0;
  S.houseChest ||= [];
  // those set to Necessary choose their work for the day first
  const log = assignNeeds(S, ctx);
  // (the members of a lair work for the lair, not here: rpg/lair.js daily)
  const workers = Object.entries(S.made || {}).filter(([, m]) => !m.gone && !m.pending && jobNow(m) && m.method !== 'lair').map(([id, m]) => ({ id, m, job: jobNow(m), c: S.companions[id] })).filter((w) => w.c);
  const atBase = workers.filter((w) => NPC_TYPES[w.job]?.where === 'base');
  const cook = atBase.some((w) => w.job === 'cook');
  let coin = 0;
  const got = {};
  const put = (id, n) => { const k = chestAdd(S, id, n); if (k) got[id] = (got[id] || 0) + k; };
  for (const w of workers) {
    const lv = CH.totalLevel(w.c), job = w.job;
    const out = (n) => Math.max(1, Math.round(n * (1 + lv * 0.08) * (cook && job !== 'cook' && NPC_TYPES[job].where === 'base' ? 1.2 : 1) * (NPC_TYPES[job].where === 'base' ? ctx.workMul || 1 : 1) * PER.workMul(w.c)));
    if (NPC_TYPES[job]?.where === 'base' && !hasHome(S)) continue; // homeless workers do nothing
    if (job === 'merchant' && w.m.shop) continue; // minding one of your shops instead (see careers.js)
    switch (job) {
      case 'laborer': put('wood', out(2)); put('stone', out(2)); if (rng() < 0.5) put('iron_ore', out(1)); break;
      case 'farmer': put('wheat', out(3)); put('enfine_herb', out(1)); if (rng() < 0.5) put('mushroom', 1); break;
      case 'hunter': put('raw_meat', out(2)); if (rng() < 0.4) put(rng() < 0.5 ? 'wolf_pelt' : 'boar_hide', 1); break;
      case 'smith': {
        let n = 0; while (n < out(1) && chestTake(S, 'iron_ore', 2)) { put('iron_ingot', 1); n++; }
        if (chestN(S, 'iron_ingot') >= 6 && rng() < 0.3 && chestTake(S, 'iron_ingot', 2)) put(rng() < 0.5 ? 'spear_iron' : 'mace_iron', 1);
        break;
      }
      case 'alchemist': {
        let n = 0; while (n < out(1) && chestTake(S, 'enfine_herb', 2)) { put('potion_minor', 1); n++; }
        if (chestN(S, 'mushroom') >= 2 && chestN(S, 'enfine_herb') >= 1 && chestTake(S, 'mushroom', 2) && chestTake(S, 'enfine_herb', 1)) put('antidote', 2);
        break;
      }
      case 'cook': {
        let n = 0; while (n < out(2) && chestTake(S, 'raw_meat', 1)) { put('roast_meat', 1); n++; }
        if (chestTake(S, 'wheat', 3)) put('bread', 2);
        break;
      }
      case 'researcher': {
        const gx = CH.gainXP(S.player, 8 + lv * 4); if (gx.levels) log.push('Your studies have earned you a new level.');
        if ((day + lv) % 2 === 0) { const sk = ['smithing', 'alchemy', 'cooking'].sort((a, b) => (S.player.skills[a] || 0) - (S.player.skills[b] || 0))[0]; S.player.skills[sk] = (S.player.skills[sk] || 0) + 1; log.push(`${w.c.name} worked through a problem with you: ${sk} +1.`); }
        break;
      }
      case 'merchant': {
        const cha = CH.mod(CH.effAttrs(w.c).cha);
        const earn = Math.max(5, Math.round(20 + lv * 6 + cha * 8 + rng() * 15));
        coin += earn;
        for (const j of JUNK) if (chestN(S, j) && rng() < 0.5) { const n = Math.min(chestN(S, j), 3); chestTake(S, j, n); coin += Math.round((ctx.sell?.(j) || ITEMS[j].value) * n * 0.8); }
        break;
      }
      case 'courier': {
        coin += 12 + lv * 4;
        for (const j of JUNK) if (chestN(S, j)) { const n = chestN(S, j); chestTake(S, j, n); coin += Math.round((ctx.sell?.(j) || ITEMS[j].value) * n); break; }
        break;
      }
      case 'scout': {
        if ((day + lv) % 3 === 0) {
          const u = ctx.undiscovered || [];
          if (u.length) { const p = u[Math.floor(rng() * u.length)]; S.discovered[p] = S.t; log.push(`${w.c.name} scouted ${PLACES[p].name} and marked it on your map.`); }
          const warn = ctx.warn?.(); if (warn) log.push(`${w.c.name} reports: ${warn}`);
        }
        break;
      }
      case 'spy': {
        const caught = rng() < Math.max(0.01, 0.06 - lv * 0.004);
        if (caught) { w.m.gone = 'caught'; log.push(`${w.c.name} was caught spying and has vanished. You may never know what they told.`); break; }
        coin += 15 + lv * 8; S.player.karma -= 1;
        if ((day + lv) % 2 === 0) { const warn = ctx.warn?.(); if (warn) log.push(`${w.c.name} whispers: ${warn}`); }
        break;
      }
      default: break;
    }
  }
  // upkeep: wages, food, herbs
  let upkeep = 0;
  for (const w of workers) upkeep += w.m.upkeep || 0;
  for (const [id, m] of Object.entries(S.made || {})) if (!m.gone && !jobNow(m) && !m.pending && S.companions[id]) upkeep += m.upkeep || 0;
  coin -= upkeep;
  S.coin = Math.max(0, S.coin + coin);
  const goods = Object.entries(got).map(([id, n]) => `${n} ${ITEMS[id].name}`);
  if (goods.length) log.push(`Your workers stored ${goods.join(', ')}.`);
  if (coin > 0) log.push(`Your people earned you ${coin} copper today${upkeep ? ` after ${upkeep} in upkeep` : ''}.`);
  else if (upkeep) log.push(`Upkeep for your people: ${upkeep} copper.`);
  // break-ins
  if (S.house && S.houseChest.length && rng() < 0.1) {
    const guards = atBase.filter((w) => w.job === 'guard');
    const def = guards.reduce((s, w) => s + 4 + CH.totalLevel(w.c) * 2, 0);
    const threat = 3 + Math.floor(rng() * 6) + Math.floor(day / 30);
    if (def >= threat && guards.length) { const b = 20 + threat * 5; S.coin += b; log.push(`A thief broke into your home in the night. ${guards[0].c.name} caught them; the watch paid a ${b} copper bounty.`); }
    else if (ctx.vault) log.push('Thieves tried to break into the guild\'s vault in the night, and gave up.');
    else {
      const stack = S.houseChest[Math.floor(rng() * S.houseChest.length)];
      const n = Math.max(1, Math.ceil(stack.n / 2));
      chestTake(S, stack.id, n);
      log.push(`Thieves broke into your home and stole ${n} ${ITEMS[stack.id].name}.${guards.length ? ' Your guards were not enough.' : ' A guard would have stopped them.'}`);
    }
  }
  return log;
}

// Mounts and familiars that are with you.
export function withYou(S, type) {
  return Object.entries(S.made || {}).some(([id, m]) => !m.gone && !m.pending && m.job === type && m.withYou !== false && S.companions[id]);
}
