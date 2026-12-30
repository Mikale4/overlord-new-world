// A monster in your service as a battle unit (Hamsuke, a beast you raised, a goblin of your lair): it fights in its own
// body, at its level, with what its training, its classes, its attribute points and its gear add (game.js monsterAlly,
// which this was; here on its own so the Ranked Ladder's unseen bouts can build one off the page's thread too,
// game/pgwork.js).
import { unitFromMonster } from './combat.js';
import * as CH from './character.js';
import { ITEMS } from '../data/items.js';
import { charTraits, HAND_TRAITS } from './traits.js';
import { artsOf } from './arts.js';

export function monsterAllyUnit(c) {
  // someone with you who fights with their own powers and nothing else (rpg/mind.js asIs): as their kind, at their level
  if (c.asIs) {
    const u = unitFromMonster(c.monster, 'ally', { lvl: c.asIs.lvl, name: c.name, uid: c.id, controlled: c.tactic !== 'auto' });
    u.hp = Math.max(1, Math.round(u.maxHp * Math.min(1, c.hp / CH.derived(c).maxHp)));
    if (c.drawn) u.npcRec = c.drawn; else if (c.preset) u.npcRec = { id: c.id, name: c.name, preset: c.preset };
    u.carries = []; // (nothing of theirs is anyone's to take while they are yours)
    u.ref = c; u.madeRef = true;
    return u;
  }
  const u = unitFromMonster(c.monster, 'ally', { lvl: CH.totalLevel(c), name: c.name, uid: c.id, controlled: c.tactic !== 'auto' });
  // the attribute points spent on it (character.js attrGain): on top of what its kind has at its level
  const G = CH.attrGain(c);
  if (G) {
    u.maxHp = Math.max(1, u.maxHp + G.maxHp); u.maxSp = u.sp = Math.max(0, u.maxSp + G.maxSp);
    u.s.dmg = u.s.dmg.map((x) => Math.max(1, x + G.hit));
    if (G.train) u.s.train = { hit: G.train };
    for (const k of ['def', 'mdef', 'acc', 'eva', 'crit', 'fort', 'patk', 'pres', 'speed']) u.s[k] = Math.max(0, u.s[k] + G[k]);
  }
  // what its kind makes of each kind of training it has levels in (character.js kindMods, data/raceclass.js): Hamsuke's
  // own, a beast's, a goblin's or a skeleton's, in its own body; and the passives its classes taught it, switched on as
  // they would be for anyone (character.js classMods)
  const learnt = [CH.kindMods(c), CH.classMods(c)].filter(Boolean), art = artsOf(learnt); // (art: the passives that work while the battle goes on, rpg/arts.js and rpg/knacks.js)
  if (art) u.s.art = art;
  for (const K of learnt) {
    u.maxHp = Math.max(1, Math.round(u.maxHp * (1 + (K.hpPct || 0))));
    if (K.mpPct) u.maxMp = u.mp = Math.round(u.maxMp * (1 + K.mpPct));
    u.s.atkPct = (u.s.atkPct || 0) + (K.atkPct || 0);
    u.s.atkFlat = (u.s.atkFlat || 0) + (K.atkFlat || 0);
    for (const [k, p] of [['matk', 'matkPct'], ['natk', 'natkPct'], ['heal', 'healPct'], ['pres', 'presPct']]) if (K[p]) u.s[k] *= 1 + K[p];
    for (const k of ['acc', 'eva', 'def', 'mdef', 'crit', 'fort', 'regen', 'mpRegen', 'counter', 'drain', 'killHeal', 'speed', 'pres', 'patk']) if (K[k]) u.s[k] = Math.max(0, (u.s[k] || 0) + K[k]);
    if (K.critDmg) u.s.critMult = (u.s.critMult || 1.5) + K.critDmg;
    if (K.ignoreDef) u.s.ignoreDef = Math.min(0.6, (u.s.ignoreDef || 0) + K.ignoreDef);
    if (K.avenge) u.s.avenge = (u.s.avenge || 0) + K.avenge;
    for (const [k, to] of [['dmgType', 'dtypePct'], ['bane', 'bane']]) if (K[k]) { u.s[to] = { ...u.s[to] }; for (const [t, v] of Object.entries(K[k])) u.s[to][t] = (u.s[to][t] || 0) + v; }
    if (K.move) u.s.move = Math.max(2, Math.min(8, u.s.move + K.move));
    if (K.range && u.s.ranged) u.s.range += K.range; else if (K.farther && u.s.range > 1) u.s.range += K.farther;
    if (K.farther) u.s.farther = (u.s.farther || 0) + K.farther; // (data/reach.js)
    if (K.undying) u.undying = (u.undying || 0) + K.undying;
    if (K.traits.length) { u.traits = new Set([...u.traits, ...K.traits]); if (K.traits.includes('block')) u.shield = true; }
    if (Object.keys(K.resist).length) { u.resist = { ...u.resist }; for (const [t, r] of Object.entries(K.resist)) { const a = u.resist[t] ?? 1; u.resist[t] = a > 0 ? a * r : a; } }
    if (K.immune?.length) u.immune = [...new Set([...(u.immune || []), ...K.immune])];
  }
  // what its classes teach, as they teach anyone (character.js knownAbilities): every skill and spell, beside its kind's
  // own attacks. The battle greys out what its body cannot do (character.js handsNeed): a beast has claws and teeth for
  // fists and blades and its bulk for a shield, but no hands for a bow, a gun, a sword, a staff or a flask
  for (const id of CH.actives(c)) if (id !== 'attack' && !u.abilities.includes(id)) u.abilities.push(id);
  u.handsCheck = true;
  if (CH.noHands(c)) { u.noHands = true; u.unarmed = true; u.claws = true; u.wingShield = true; if (c.beast) u.noVoice = true; }
  // and the battle habits its classes teach (rpg/traits.js), but for those done with something held
  for (const t of charTraits(c.classes)) if (!(u.noHands && HAND_TRAITS.has(t))) u.traits.add(t);
  if (u.traits.has('iaido') && !u.statuses.some((x) => x.id === 'sheathed')) u.statuses.push({ id: 'sheathed', turns: 99 });
  // the gear it has on, if it has a person's shape (character.js gearGain): what those pieces add to anyone of its level
  const E = CH.gearGain(c);
  if (E) {
    u.maxHp = Math.max(1, u.maxHp + E.maxHp);
    u.maxMp = u.mp = Math.max(0, u.maxMp + E.maxMp); u.maxSp = u.sp = Math.max(0, u.maxSp + E.maxSp);
    u.s.dmg = u.s.dmg.map((x) => Math.max(1, x + E.hit));
    for (const [k, v] of Object.entries(E.num)) u.s[k] = Math.max(k === 'critMult' ? 1 : 0, (u.s[k] || 0) + v);
    u.s.move = Math.max(2, Math.min(8, u.s.move));
    if (E.weapon) {
      Object.assign(u.s, E.weapon);
      if (E.weapon.ranged && u.ai === 'balanced') u.ai = 'ranged';
    }
    if (E.offhand) u.s.offhand = E.offhand;
    if (E.shield) u.shield = true;
    if (E.worldItem) u.worldItem = true;
    u.resist = { ...u.resist };
    for (const [k, r] of Object.entries(E.resist)) { const a = u.resist[k] ?? 1; u.resist[k] = r.set != null ? r.set : a > 0 ? a * r.mul : a; }
    if (E.immune.length) u.immune = [...new Set([...(u.immune || []), ...E.immune])];
    u.gear = true;
  }
  // what is in its hand, for the skills that need one (combat.js gearNeeds)
  if (!u.noHands) { const w = ITEMS[c.equip?.main]?.weapon; u.weaponKind = w?.vis; u.unarmed = !w || !!w.unarmed; }
  const d = CH.derived(c);
  u.hp = Math.max(1, Math.round(u.maxHp * Math.min(1, c.hp / d.maxHp)));
  u.ref = c; u.madeRef = true;
  return u;
}
