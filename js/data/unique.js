// Unique race passives (this game's own): one for every playable race, something only that kind of body or blood
// could do. Each is an ability with the id `uq_<race>`: a passive (kind 'passive', its work done by the battle engine,
// rpg/racial.js) or a power you use (Parley, Hurl, Dragon Breath...). Every character of the race has it from level 1
// (character.js knownAbilities), and the sheet and the creation screen show it as the Unique race passive.
// Pure data: imported by data/abilities.js (merged into ABILITIES) and rpg/character.js.

import { OVERHAUL } from './overhaul.js';

const P = (name, desc, more = {}) => ({ name, kind: 'passive', school: 'racial', uq: true, desc, ...more });
const A = (name, desc, more) => ({ name, school: 'racial', uq: true, desc, ...more });

export const UNIQUE = {
  // ---- humanoids
  human: P('Born Talent', 'Every so often a human is born with a gift nobody else has. Yours was settled the day you were born: one of eight talents (all eight are listed below; yours is marked, and named on your sheet), such as a born leader\'s presence, Nfirea\'s gift for any magic item, or Fluder\'s eye for the strength of a spell.'),
  elf: P('Centuries of Practice', 'An elf has the time to perfect what it does. Every skill and spell grows stronger the more you use it in battle: +0.5% damage and healing for each use, up to +15% (the sheet shows your most practised).'),
  half_elf: A('Parley', 'Once a battle: talk a humanoid foe within 3 cells who is below 30% HP into yielding. Presence against their Magic Defence; one who yields leaves the field, and you get the experience and spoils as if they had fallen. Not the undead, constructs or a boss.', { kind: 'debuff', target: 'enemy', range: 3, uses: 1, uqAct: 'parley' }),
  dark_elf: A('Call of the Wild', 'Once a battle: a wild beast of the land you fight on answers your call for 8 turns: a wolf in the forest (a dire wolf from level 12), a boar in the open, a giant roach underground or indoors. A dark elf\'s beasts are 20% stronger.', { kind: 'summon', target: 'cell', range: 2, uses: 1, summon: { id: 'wolf', n: 1, turns: 8, wild: true } }),
  dwarf: P('Mountain\'s Root', 'Nothing moves a dwarf: you cannot be knocked back, pulled or thrown. On any turn you did not move, your Defence is 30% higher until you move again.'),
  // ---- demi-humans
  goblin: P('Gang Up', 'Goblins fight in packs: +10% damage against a foe for each other ally standing next to it.'),
  orc: P('Warpath', 'Every kill feeds an orc\'s fury: +5% damage for the rest of the battle, up to five kills (+25%).'),
  lizardman: P('Shed Tail', 'Once a battle, a blow that would take more than a quarter of your maximum HP takes your tail instead: you lose no HP at all. The tail grows back by the next fight.'),
  ogre: A('Body Toss', 'Pick up an adjacent unit no bigger than you and throw it up to 3 cells straight on. A foe thrown takes damage where it lands, and so does anyone it lands beside; an ally thrown lands on its feet, and only the foes it lands beside are hurt. Not a boss.', { kind: 'melee', target: 'any', range: 1, cd: 3, uqAct: 'hurl' }),
  minotaur: P('Gore Charge', 'Run before you strike: a melee blow at the end of a straight run deals +10% damage for every cell run (up to +50%) and knocks the foe back a cell.'),
  troll: A('Bottomless Gut', 'Eat a fallen foe\'s body next to you: heal 30% of your maximum HP, and your regeneration works twice as hard for 2 turns.', { kind: 'heal', target: 'corpse', range: 1, cd: 3, uqAct: 'glutton' }),
  beastman: P('Blood Scent', 'A beastman smells blood: foes below half HP cannot hide from you, you move 1 cell further while any foe is below half HP, and you deal +15% damage to them.'),
  bafolk: P('Sure-Footed', 'Mountain-born: climbing costs you no extra movement, you climb a cell higher and drop twice as far as others, you never take a fall\'s damage, and the high ground\'s bonus is doubled for you.'),
  naga: A('Coil', 'Wrap an adjacent foe in your coils for 3 turns: it cannot move, cannot attack anyone but you, and is crushed every turn. Letting go (or moving away) ends it.', { kind: 'melee', target: 'enemy', range: 1, cd: 4, uqAct: 'coil' }),
  frost_giant: P('Winter\'s Wake', 'Every cell you walk freezes over for 2 turns. A foe stepping onto frozen ground pays an extra cell of movement for it.'),
  quagoa: P('Ore-Fed Fur', 'Quagoa grow harder by eating ore. Eat iron (5), then mithril (5), then orichalcum (3), then adamantite (3) from your pack: each tier eaten in full hardens your fur for good, +2, +4, +7 and finally +10 Defence in all.'),
  zern: P('Hive Mark', 'Every foe you hit is marked for the hive until your next turn: your allies gain +15 accuracy against it.'),
  // ---- heteromorphs
  // Hellsing's own race (data/races.js): one half of it alive, the other half not
  dhampir: P('Between Two Bloods', 'Whatever mends the living mends you, and so does whatever mends the undead, in full. A quarter of the negative damage you take comes back to you as HP at the start of your next turn (not in Eclipse Form, where only blood heals you).'),
  vampire: P('Blood Pool', 'Blood drained past full HP is not wasted: it is stored, up to half your maximum HP, and spent at once to heal you when you fall below 30% HP.'),
  werewolf: A('Moon-Change', 'Once a battle (and on its own when a fight starts at night): become the wolf for 3 turns: +35% damage, +2 movement, but no spells and no items. It costs no action.', { kind: 'buff', target: 'self', uses: 1, quick: true, uqAct: 'moon' }),
  demon: P('Soul Harvest', 'Every death within 3 cells of you feeds you its soul: you recover 8% of your maximum HP and MP.'),
  angel: P('Sheltering Wings', 'Once a round, when a foe aims a blow or spell at one target, an adjacent ally more hurt than you, you take it in their place, your wings taking a quarter of it.'),
  fallen_angel: P('Wings of Ruin', 'Two gifts of the fall. Every battle opens with Lesser Fallen Angels at your side: one, and one more for each of your five Fallen Angel racial classes (Fallen Angel, Fallen Archangel, Lord of the Fall, Knight of Ruin, Apostate) you have taken to its full 5 levels, up to six; and every class taken to the full makes all of them stronger (the sheet shows how many and how strong). And once a round, when a foe hits an ally standing beside you, your black wings lash back: the attacker takes a quarter of that hit as negative damage (the undead drink negative energy, so an undead attacker is spared it).'),
  insectoid: P('Molt', 'Once a battle, when a blow leaves you below 30% HP, you shed your shell: every debuff comes off, you heal 25% of your maximum HP, and your Defence is 40% lower for 2 turns while the new chitin hardens.'),
  doppelganger: A('Copycat', 'Touch an adjacent unit and become it, a little: for 3 turns you have its unique race passive and its strongest skill, at 80% power.', { kind: 'buff', target: 'any', range: 1, cd: 5, uqAct: 'copy' }),
  automaton: P('Overclocked Core', 'Each time you end a turn, a 30% chance your core runs past its limit and you take another turn straight away. Each extra turn costs 10% of your maximum HP, and if you cannot pay it your core burns out and you die. It also leaves you Slowed (1 less move, and your turns come round 40% slower) until the end of your next turn. Up to 3 extra turns a round. A turn you lose (stunned, asleep...) does not set it off.'),
  dragonoid: A('Bloodline Breath', 'Once a battle: breathe a cone 3 cells long at your foes (never your friends). The breath is your scales\' colour: green poison, red fire, blue lightning, gold fire, black acid, white cold. It grows with your level: 8 + 2.2 per level, halved for one who dodges it.', { kind: 'spell', target: 'cell', range: 3, cone: 3, uses: 1, uqAct: 'breath' }),
  slime: A('Swallow Whole', 'Swallow an adjacent foe no bigger than you. Inside you it cannot act and takes acid damage every turn until it breaks out or dissolves (nothing is left of one that dissolves). Not a boss.', { kind: 'melee', target: 'enemy', range: 1, cd: 4, uqAct: 'engulf' }),
  brain_eater: P('Brain Feast', 'Kill a humanoid with a melee blow and eat its mind: heal 20% of your maximum HP, and for the rest of the battle you see what every foe means to do on its next turn (tap or click a foe to see it).'),
  birdman: P('Stooping Dive', 'Strike from the sky: a melee blow after you flew this turn, or from 2 or more cells higher than the foe, deals +40% damage and cannot be countered.'),
  succubus: P('Fatal Allure', 'Humanoid foes within 2 cells of you must resist your allure each turn (Presence against their Magic Defence and will), or they cannot bring themselves to target you that turn.'),
  magical_beast: A('Mount', 'An adjacent ally climbs onto your back: it moves with you wherever you go and strikes from your back as if from higher ground (+10 accuracy, +10% damage). It gets down by moving on its own turn. Foes aiming at you hit the rider half the time.', { kind: 'buff', target: 'ally', range: 1, uqAct: 'mount' }),
  // ---- undead
  skeleton: P('Reassemble', 'Once a battle, when you are destroyed your bones lie where you fell; if no foe stands next to them for 2 of your turns, you pull yourself together and rise with 30% HP.'),
  zombie: P('Rotting Bite', 'Bare hands only. A blow you land at arm\'s length with no weapon in hand (hand wraps and knuckles count, as for a monk) leaves rot in the wound: that foe cannot heal or regenerate for 3 turns. Your bare-handed counterattacks and fist skills count. So does any skill done with the hand itself, a grab, a touch or a pointed finger (Grasping Hands, Grave Grip, Blight Touch, Chill Touch...), whatever you hold and at any range. A weapon\'s blow does not, nor does it work on a construct (no flesh to rot).'),
  dullahan: A('Head Watch', 'Set your head down on a cell within 3: you see from it and aim your ranged blows and spells from it as well as from your body. Nobody gets behind you for a backstab: your head is always watching. It costs no action.', { kind: 'buff', target: 'cell', range: 3, quick: true, uqAct: 'head' }),
  ghost: A('Possession', 'Once a battle: slip into an adjacent foe and take its next turn for yourself (you choose what it does, against its own side), then it throws you out beside it. The will resists it as it would a charm. Not a boss.', { kind: 'debuff', target: 'enemy', range: 1, uses: 1, uqAct: 'possess' }),
  death_knight: P('Undying', 'Once a battle, a killing blow leaves you at 1 HP (on top of any other last stand, such as a Shaman\'s Ancestors\' Watch).'),
  // ---- dragons
  frost_dragon: P('Dragon\'s Hoard', 'A dragon grows with its hoard: your HP, damage, every kind of magic power and Presence rise with the gold your party holds, +5% at 50 gold, +10% at 150, up to +25% at 1,550 gold (Defence and Magic Defence too).'),
};
// The Fallen Host (Wings of Ruin, fallen angel; this game's own): how many Lesser Fallen Angels open each battle at c's
// side and how strong they are. full: its racial classes taken to 5; each adds one more and raises them all: their level
// is half of c's, and 5% more of it for each, and every one of their HP, damage, magic and defences is 10% higher for each.
// Each class taken to the full teaches them more: Wings of Night from two, Grasp of Ruin from four.
export const FALLEN_LINE = ['fallen_angel', 'fallen_archangel', 'lord_of_the_fall', 'knight_of_ruin', 'apostate'];
// (the class tree: the line is a base of 15, an advancement of 10 and an awakening of 5, so it is counted by its levels,
// one for every six of them: five at the end of the line, as before)
const FALLEN_TREE = ['rb_fallen_angel', 'ra_fallen_archangel', 'ra_knight_ruin', 'ra_apostate', 'rw_lord_fall', 'rw_harbinger', 'rw_morningstar'];
export function fallenHost(c) {
  const full = OVERHAUL ? Math.min(5, Math.floor(FALLEN_TREE.reduce((n, k) => n + (c?.classes?.[k] || 0), 0) / 6)) : FALLEN_LINE.filter((k) => (c?.classes?.[k] || 0) >= 5).length;
  const L = Object.values(c?.classes || {}).reduce((s, v) => s + (v || 0), 0) || 1;
  return { full, n: 1 + full, lvl: Math.max(1, Math.round(L * (0.5 + 0.05 * full))), mul: 1 + 0.1 * full,
    abilities: ['attack', 'ruin_bolt', ...(full >= 2 ? ['black_wings'] : []), ...(full >= 4 ? ['grasp_of_ruin'] : [])] };
}
if (OVERHAUL) UNIQUE.fallen_angel.desc = UNIQUE.fallen_angel.desc.replace(/one, and one more for each of your five[^)]*\)[^,]*, up to six; and every class taken to the full makes/, 'one, and one more for every six levels in your Fallen Angel classes, up to six; and each of those steps makes');
export const uqId = (race) => (UNIQUE[race] ? 'uq_' + race : null);
export const UNIQUE_ABILITIES = Object.fromEntries(Object.entries(UNIQUE).map(([r, a]) => ['uq_' + r, { ...a, race: r }]));

// ---- Born Talent (human): settled at creation (c.talent); an older save's human is given one from its own roll seed
export const TALENTS = {
  leader: { name: 'Born Leader', text: 'You and allies within 3 cells of you fight better: +5 accuracy and +5% damage.', grown: { text: 'You and allies within 3 cells of you fight better: +8 accuracy and +8% damage.' } },
  iron_will: { name: 'Iron Will', text: 'Charm, fear and sleep land half as often on you.', mods: { resist: { mental: 0.5 } }, grown: { text: 'Charm, fear and sleep land a quarter as often on you.', mods: { resist: { mental: 0.25 } } } },
  quick_study: { name: 'Quick Study', text: '+10% experience from everything.', grown: { text: '+20% experience from everything.' } },
  prodigy: { name: 'Prodigy of Arms', text: '+5% critical-hit chance, and your critical hits deal +0.25× more.', mods: { crit: 5, critDmg: 0.25 }, grown: { text: '+9% critical-hit chance, and your critical hits deal +0.4× more.', mods: { crit: 9, critDmg: 0.4 } } },
  wellspring: { name: 'Deep Wellspring', text: '+15% maximum MP, and +10% Spell, Nature and Healing power.', mods: { mpPct: 0.15, matkPct: 0.1, natkPct: 0.1, healPct: 0.1 }, grown: { text: '+25% maximum MP, and +16% Spell, Nature and Healing power.', mods: { mpPct: 0.25, matkPct: 0.16, natkPct: 0.16, healPct: 0.16 } } },
  lucky: { name: 'Lucky Star', text: 'Once a battle, a blow that would have hit you misses.', grown: { text: 'Twice a battle, a blow that would have hit you misses.' } },
  affinity: { name: 'Item Affinity', text: 'Nfirea\'s gift: no item is beyond you. You wear and wield anything without its level requirement, use any weapon without the untrained penalty, and potions, flasks and scrolls work 50% better in your hands.', grown: { text: 'No item is beyond you: no level requirement, no untrained penalty, and potions, flasks and scrolls work twice as well in your hands.' } },
  mana_sight: { name: 'Mana Sight', text: 'Fluder\'s gift: you see the strength of a caster\'s magic, and spells aimed at you deal 15% less damage (you see them coming). Tap or click a foe in battle to see the highest tier of magic it casts.', grown: { text: 'You see the strength of a caster\'s magic (tap or click a foe in battle), and spells aimed at you deal 25% less damage.' } },
};
const TALENT_IDS = Object.keys(TALENTS);
export const rollTalent = (seed) => TALENT_IDS[(Math.abs(Math.imul((seed | 0) ^ 0x5bd1e995, 0x27d4eb2d)) >>> 3) % TALENT_IDS.length];
// A story character (fixedKit) has the talent its story gave it, or none: Climb, famously, has none at all.
export const CANON_TALENT = { nfirea: 'affinity', arche: 'mana_sight', fluder: 'mana_sight' };
// Talents are rolled in the browser game (main.js turns this on). Headless runs (the tests) leave it off, so a
// human made there has no talent unless given one, and their numbers stay the same from run to run.
let ROLL_TALENTS = false;
export const rollTalents = (on = true) => { ROLL_TALENTS = !!on; };
const seedOf = (c) => c.rollSeed ?? [...String(c.id || c.name || '')].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7);
export function talentOf(c) {
  if (!c || c.race !== 'human' || c.monster) return null;
  if (TALENTS[c.talent]) return c.talent;
  const late = c.classes?.ra_gifted > 0 ? rollTalent(seedOf(c)) : null; // (the Gifted, data/linegifts.js: one born without finds it here)
  if (c.fixedKit || c.story || c.canon) return CANON_TALENT[c.id] || late;
  return !ROLL_TALENTS ? late : rollTalent(seedOf(c));
}
// The Gifted's talent is stronger, and a Demigod has a second (chosen: c.talent2; for people nobody chooses for, by
// who they are). [[id, 1 or 2 (grown)], ...]
export function talentsOf(c) {
  const a = talentOf(c), out = a ? [[a, c.classes?.ra_gifted > 0 ? 2 : 1]] : [];
  if (a && c.classes?.rw_demigod > 0) out.push([TALENTS[c.talent2] && c.talent2 !== a ? c.talent2 : TALENT_IDS[(TALENT_IDS.indexOf(a) + 1 + Math.abs(seedOf(c)) % (TALENT_IDS.length - 1)) % TALENT_IDS.length], 1]);
  return out;
}
export const hasTalent = (c, id) => talentsOf(c).find(([k]) => k === id)?.[1] || 0;
export const talentText = ([id, n]) => (n > 1 && TALENTS[id].grown ? TALENTS[id].grown.text : TALENTS[id].text);

// ---- Centuries of Practice (elf): +0.5% per use of a skill, up to +15%
export const PRACTICE = { per: 0.005, cap: 0.15 };
export const practiceBonus = (c, id) => (c?.practice?.[id] ? Math.min(PRACTICE.cap, c.practice[id] * PRACTICE.per) : 0);

// ---- Dragon's Hoard (frost dragon): by the party's gold (S.coin is copper: 100 to the gold)
export function hoardPct(coin) {
  const gold = Math.max(0, (coin || 0) / 100);
  return Math.min(0.25, Math.round(0.05 * Math.log2(1 + gold / 50) * 1000) / 1000);
}

// ---- Ore-Fed Fur (quagoa): each tier eaten in full, in order
export const ORE_FUR = [
  { id: 'iron', name: 'iron', need: 5, def: 2, items: ['iron_ore', 'iron_ingot', 'steel_ingot'] },
  { id: 'mithril', name: 'mithril', need: 5, def: 4, items: ['mithril_ore', 'mithril_ingot'] },
  { id: 'orichalcum', name: 'orichalcum', need: 3, def: 7, items: ['orichalcum_ingot'] },
  { id: 'adamantite', name: 'adamantite', need: 3, def: 10, items: ['adamantite_ingot'] },
];
export const oreTierOf = (itemId) => ORE_FUR.findIndex((t) => t.items.includes(itemId));
// how far a quagoa has come: the tiers done, the one being eaten and how many of it, and the Defence its fur gives
export function furState(c) {
  const fed = c?.oreFed || {};
  let done = 0;
  while (done < ORE_FUR.length && (fed[ORE_FUR[done].id] || 0) >= ORE_FUR[done].need) done++;
  const next = ORE_FUR[done] || null;
  return { done, next, have: next ? fed[next.id] || 0 : 0, def: done ? ORE_FUR[done - 1].def : 0 };
}

// What a race passive adds to the derived stats (character.js derived): Born Talent's mods, Ore-Fed Fur's Defence,
// Dragon's Hoard's share of the purse. purse: the party's coin (copper).
export function uniqueMods(c, purse = 0) {
  if (!c || c.monster) return [];
  const out = [];
  if (c.race === 'human') for (const [id, n] of talentsOf(c)) { const t = TALENTS[id], m = n > 1 ? t.grown?.mods : t.mods; if (m) out.push(m); }
  if (c.race === 'quagoa') { const f = furState(c); if (f.def) out.push({ def: f.def }); }
  if (c.race === 'frost_dragon') {
    const p = hoardPct(purse);
    if (p) out.push({ hpPct: p, atkPct: p, matkPct: p, natkPct: p, healPct: p, presPct: p, def: Math.round(p * 24), mdef: Math.round(p * 24) });
  }
  return out;
}
// A line for the sheet: what the race passive is doing for this character now.
export function uniqueState(c, purse = 0, nameOf = (id) => id) {
  if (!c || c.monster || !UNIQUE[c.race]) return '';
  if (c.race === 'human') { const T = talentsOf(c); return T.length ? T.map((x) => `${TALENTS[x[0]].name}${x[1] > 1 ? ' (grown)' : ''}: ${talentText(x)}`).join(' ') : 'No born talent: the gifts this one has are the ones their own story gave them.'; }
  if (c.race === 'elf') {
    const top = Object.entries(c.practice || {}).sort((a, b) => b[1] - a[1]).slice(0, 3);
    return top.length ? `Most practised: ${top.map(([id, n]) => `${nameOf(id)} +${Math.round(Math.min(PRACTICE.cap, n * PRACTICE.per) * 1000) / 10}%`).join(', ')}` : 'Nothing practised yet.';
  }
  if (c.race === 'quagoa') { const f = furState(c); return `${f.done ? `${ORE_FUR[f.done - 1].name[0].toUpperCase() + ORE_FUR[f.done - 1].name.slice(1)}-fed fur: +${f.def} Defence.` : 'Unfed fur.'}${f.next ? ` Eating ${f.next.name}: ${f.have}/${f.next.need}.` : ' The hardest fur there is.'}`; }
  if (c.race === 'frost_dragon') { const p = hoardPct(purse); return `The hoard: ${Math.floor((purse || 0) / 100)} gold, +${Math.round(p * 100)}%.`; }
  return '';
}

// Dragon Breath's element, by the colour of a dragonoid's scales (data/looks.js FEATURE.dragonoid)
export const BREATH = { 0x3a6a5a: 'poison', 0x8a2a1a: 'fire', 0x2a3a6a: 'lightning', 0xc8a24a: 'fire', 0x1a1a1e: 'acid', 0xe8e6ea: 'cold' };
export const breathOf = (look) => BREATH[look?.feature] || 'fire';

// New statuses the race passives use (merged into STATUS_NAMES / STATUS_HELP)
export const UQ_STATUS_NAMES = {
  rot: 'Rotting', hivemark: 'Hive-marked', coiled: 'Coiled', allured: 'Allured', wolfform: 'Wolf form', molted: 'Molted', shutdown: 'Shut down',
  glutton: 'Gorged', bloodpool: 'Blood pool', possessed: 'Possessed', engulfed: 'Engulfed', mounted: 'Riding', stood: 'Rooted stance',
};
export const UQ_STATUS_HELP = {
  rot: 'cannot heal or regenerate', hivemark: 'the hive\'s allies have +15 accuracy against it', coiled: 'cannot move; can attack only the one coiled round it; crushed each turn',
  allured: 'cannot bring themselves to target the one who allures them', wolfform: '+35% damage, +2 move, no spells or items', molted: 'Defence 40% lower while the new shell hardens',
  shutdown: 'loses this turn', glutton: 'regeneration doubled', bloodpool: 'stored blood, spent to heal when below 30% HP', possessed: 'its next turn is someone else\'s',
  engulfed: 'swallowed: cannot act, takes acid damage each turn', mounted: 'riding a beast: moves with it, strikes from its back', stood: 'did not move: Defence +30%',
};
