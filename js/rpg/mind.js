// Mind Control: what the Downfall of Castle and Country does out of battle (the owner's rule). In the story the dress
// took Shalltear Bloodfallen's mind; here, whoever of your party wears it can take the mind of someone you are speaking
// to, once ever, and they join your party. Pure rules; game/mindcontrol.js runs them.
//
//  - Whom: anyone who is not another player's, nor already yours. Never Ainz, Momon or Albedo, nor anyone with a
//    World Item equipped. It works on the rest of the Great Tomb of Nazarick, and
//    trying it on one of them makes you the Tomb's enemy there and then (the owner's rule).
//  - The roll (this game's own numbers): 60%, one more for every level the wearer has over them (or one less for every
//    level under), one more for every point of the wearer's Charisma over 10; never under 10% nor over 95%.
//  - Once: the power is spent by trying, whether it takes or not, and the dress never does this again (its Downfall in
//    battle, once a battle, is a thing apart).
//  - Under control they take one of your party's places like anyone, need no guild and no lair, and can be talked to; but
//    nothing you do wins their trust, so they can never be asked to join for good.
//  - It lasts until they fall, or your whole side does, in a fight that counts (not an arena's, nor practice).
import * as CH from './character.js';
import { MONSTERS } from '../data/monsters.js';
import { RACES } from '../data/races.js';
import { rootOf } from '../data/items.js';

export const DRESS = 'downfall_castle';
export const SPENT = 'downfall.mind'; // S.flags: shared by everyone in an online world, as the dress itself is
export const NEVER = new Set(['ainz', 'momon', 'albedo']);
export const BASE = 0.6, LEAST = 0.1, MOST = 0.95;

export const wearerOf = (chars) => (chars || []).find((c) => c && rootOf(c.equip?.body) === DRESS) || null;
export const spent = (S) => !!S.flags?.[SPENT] || !!S.player?.mindSpent;
export const flagOf = (tomb) => 'mind.' + tomb;
// One of the Tomb's people under someone's control, by their id in the Tomb.
export const minded = (S, tomb) => !!S.flags?.[flagOf(tomb)];

// The chance against someone of this level, and what it is made of.
export function oddsOf(wearer, lvl) {
  const lv = CH.totalLevel(wearer) - lvl, cha = Math.floor(CH.effAttrs(wearer).cha) - 10;
  return { base: BASE, lv, cha, p: Math.max(LEAST, Math.min(MOST, BASE + lv / 100 + cha / 100)) };
}

// ---- a body that fights exactly as it is
// Someone who joins you with their own powers and nothing else: no classes to choose, no experience, no gear of yours.
// c.asIs holds their level; c.monster the entry of data/monsters.js they fight as (rpg/monsterally.js).
// o: { id, name, mid, lvl, race, sex, look, preset, drawn, karma }. drawn: how one of this game's own residents of the
// Tomb looks (a record for entities.js modelForNPC).
const KIND = {
  albedo: 'demon', shalltear: 'vampire', cocytus: 'insectoid', aura: 'dark_elf', mare: 'dark_elf', demiurge: 'demon', victim: 'angel', sebas: 'dragonoid', pandora: 'doppelganger',
  yuri: 'dullahan', lupusregina: 'werewolf', narberal: 'doppelganger', cz: 'automaton', solution: 'slime', entoma: 'insectoid', death_knight: 'death_knight',
};
const FIGURE = { vampire: 'vampire', skeleton: 'skeleton', demon: 'demon', wraith: 'ghost', ghoul: 'zombie', zombie: 'zombie', dark_elf: 'dark_elf', elf: 'elf', angel: 'angel' };
export function asIs(o) {
  const race = [o.race, KIND[o.mid], KIND[o.id], FIGURE[o.figure]].find((r) => r && RACES[r]) || 'human';
  const c = CH.newCharacter({ id: o.id, name: o.name, race, sex: o.sex || 'm', look: { ...(o.look || {}) }, karma: o.karma || 0, fixedKit: true, rollSeed: CH.seedOf(o.id) });
  delete c.talent;
  c.classes = {}; c.attrPoints = 0; c.pendingLevels = 0;
  c.monster = o.mid; c.asIs = { lvl: o.lvl || MONSTERS[o.mid].lvl };
  if (o.preset) c.preset = o.preset;
  if (o.drawn) c.drawn = o.drawn;
  c.tactic = 'manual';
  CH.restore(c);
  return c;
}

// Why the party's wearer can't try it on this one now, if anything: null (they can), true (never offered), or words.
// W: { id, name, n (their record in the world, if they have one), tomb (their id in the Tomb, if they are its) }
export function barred(S, W, { room = true, me = null, hired = false, shielded = () => false } = {}) {
  const n = W.n, id = W.tomb || W.id;
  if (NEVER.has(id) || NEVER.has(W.id)) return `it has no hold on ${W.name}`;
  if (minded(S, id) || S.companions?.[W.id] && (S.party || []).includes(W.id)) return true;
  if (n) {
    if (n.role === 'child' || n.family || n.id === 'nemu') return true; // never a child
    if (n.guildNPC || n.lairNPC || n.lairAt || (n.romance || 0) >= 3 || n.role === 'tenant') return true; // yours already, or another player's
    if (n.inParty || hired || S.teamUp?.ids?.includes(n.id) || (n.fellow && n.fellow !== me)) return true; // travelling with someone
  }
  if (shielded()) return `the World Item ${W.name} has on turns it aside`;
  return room ? null : 'your party has no room';
}
