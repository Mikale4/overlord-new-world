// All screens: title, character creation, HUD, menus, dialogue, shops, crafting, chests, rest, death.
import { swapGuestOutfit } from '../sim/jujutsu.js';
import { PLAYABLE, asGuest } from '../sim/asguest.js';
import { isPlayed, whoIs } from '../data/follows.js';
import { suitHTML, setSources } from './suit.js';
import { el, esc, $ } from './dom.js';
import { openSoundtrack } from './soundtrack.js';
import { Game } from '../game/game.js';
import * as CH from '../rpg/character.js';
import * as DF from '../rpg/difficulty.js';
import { RACES, RACE_ORDER, ORIGINS } from '../data/races.js';
import { NEW_RACES } from '../rpg/moveover.js';
import { CLASSES, BASE_CLASSES, DEED_NAMES } from '../data/classes.js';
import { ABILITIES, abilityFacts, STATUS_NAMES } from '../data/abilities.js';
import { abBody, abMeta, raceTag, kindOf, numbersOf, traitText, holdOf } from './abtext.js';
import { FAMILY_NAME, rcId } from '../data/raceclass.js';
import { FORM_OF, CALLING_NAME, CALLING_WHO, CALLING_ORDER } from '../data/callings.js';
import { ITEMS, RECIPES, RARITY_COLOR, WEAPONS, isEquip, canTemper } from '../data/items.js';
import * as FG from '../rpg/forge.js';
import * as AG from '../rpg/autogear.js';
import * as AF from '../data/affixes.js';
import { affixTimes } from '../data/twohands.js';
import * as INSTALL from './install.js';
import { CALORIC_ASKS, exchangeable, EXCHANGE_RATE, SAVIOR, saviorMul, saviorLastMul } from '../data/canon_items.js';
import { MONSTERS, monsterKind } from '../data/monsters.js';
import * as LK from '../data/looks.js';
import * as SOC from '../sim/society.js';
import * as Q from '../sim/quests.js';
import * as KT from '../sim/contracts.js';
import * as DU from '../sim/dues.js';
import { ROLE_INFO, attitude, trustOf } from '../sim/npcs.js';
import { upcoming, divergences, DECIDE } from '../sim/director.js';
import * as CHR from '../sim/chronicle.js';
import { goingOn } from '../sim/spans.js';
import { PLACES, ROADS, heightAt, biomeAt, BIOME, WORLD } from '../world/geo.js';
import { FIELDS as NORTH_FIELDS } from '../world/roble.js';
const NORTH_FRONT = NORTH_FIELDS.front; // (where the front's fight is, up north)
import { fmtDate, fmtClock, fmtHour, fmtDay, hourOf, dayOf, partOfDay, fmtDuration, isNight, HOUR, DAY } from '../sim/time.js';
import { fmtCoins, clamp, RNG } from '../core/math.js';
// the sun, for the HUD's sunlight chip (a disc and eight rays)
const SUN_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.6" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></g></svg>';
import { startingKit, RACE_KITS } from '../data/kits.js';
import { bodyWith, lookForChar, modelForChar, modelForNPC } from '../game/entities.js';
import { ELEMENTS } from '../data/wyrm.js';
import { dragonLook } from '../data/bodies.js';
import { humanoid, presetModel } from '../render/models.js';
import { classDescFor, classNameFor } from '../rpg/tree.js';
import { raceLight } from '../data/classpics.js';
import { addFace } from '../render/faces.js';
import { fillPictures, watchPictures } from '../render/thumbs.js';
import { gearKey } from '../render/gearpic.js';
import { Portrait } from '../render/portrait.js';
import * as PER from '../data/personality.js';
import { CLASS_STYLE, CLASS_TRAITS, TRAITS, monsterTraits, HAND_TRAITS } from '../rpg/traits.js';
import { icon, abilityIcon } from './icons.js';
import * as CR from '../rpg/creation.js';
import * as RV from '../rpg/rivals.js';
import * as SM from '../rpg/smithing.js';
import * as TL from '../rpg/tailor.js';
import * as BB from '../rpg/barber.js';
import * as HR from '../rpg/horses.js';
import { spotsOn, SPOT_COL } from '../sim/sightings.js';
import * as CO from '../rpg/coach.js';
import * as WAR from '../rpg/war.js';
import { partyMarkers, MiniMap, services, questTargets, howFar, townImage, townAt, CAT_COLOR, spreadMarker } from './minimap.js';
import * as H from '../sim/hunting.js';
import { TT_ID, ttWhere, TT_SEEK } from '../sim/traptrick.js';
import { HS_ID, hsWhere } from '../sim/hellsing.js';
import { OVERHAUL } from '../data/overhaul.js';
import { installCoopUI } from './coopui.js';
import { installMentorPage, mentorMarks, mentorLegend, mentorsToFind, mentorStar, mentorAbout } from './mentorpage.js';
import * as NC from './newcreate.js';
import * as GP from './goalpick.js';
import { openAim, armWords, aWord } from './aimpick.js';
import { openPractice } from './practicepick.js';
import { knownJobs } from '../rpg/goals.js';
import { installMenuHub } from './menuhub.js';
import { installCharSheet } from './charsheet.js';
import { rankedHTML, bindRanked } from './pgui.js';
import { PG_ARENA, rosterOf } from '../game/pground.js';
import { ROMANCE_STAGE, PROPERTIES } from '../game/dialogue.js';
import * as CAR from '../rpg/careers.js';
import * as NZ from '../rpg/nazarick.js';
import { GRADE } from '../data/setplace.js';
import * as TR from '../rpg/travel.js';
import * as CT from '../rpg/court.js';
import * as ARN from '../rpg/arena.js';
import * as GB from '../rpg/guildbase.js';
import * as EST from '../rpg/estate.js';
import * as TEN from '../rpg/tenants.js';
import { lotName } from '../world/estate.js';
import { unitFromMonster } from '../rpg/combat.js';
import * as SIO from '../game/saveio.js';
import { REGIONS } from '../data/regions.js';
import { waysOut } from '../data/previews.js';
import * as TRE from '../data/treasure.js';
import { LAND_CHEST_LIST, LAND_IN } from '../data/landchests.js';
import { completion } from '../game/completion.js';
import { TIER_NAMES, baseOf, temperOf, rootOf } from '../data/items.js';
import * as LR from '../rpg/lair.js';
import * as NEED from '../rpg/needs.js';
import * as QL from '../render/quality.js';


const hex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
const pct = (a, b) => `${clamp(b ? (a / b) * 100 : 0, 0, 100)}%`;
// The list under the borderlands map: each active quest's number and colour, what to do next, and how far.
function questLegend(qt) {
  if (!qt.length) return el('p', 'muted', 'No active quests. The Adventurers\' Guild in E-Rantel posts requests every morning.');
  return el('ol', 'qlegend', qt.map((t) => `<li><span class="qn" style="background:${t.col}">${t.n}</span><b>${esc(t.title)}</b>${t.what ? ` — ${esc(t.what)}` : ''}${t.x != null ? `, ${esc(howFar(t))}` : t.what ? '' : ' — not on this map'}.</li>`).join(''));
}

// Where named gear turns up (data/treasure.js), for the item window: shops by guild rank, the wild chests, the
// hoards, thieving, quest and story rewards, tempering.
const CACHE_PLACE = { goblin_cache: 'the Goblin Camp\'s stash', bandit_cache: 'the mercenaries\' stores in the Hillside Cave', brain_chest: 'Brain Unglaus\'s chest in the Hillside Cave', mine_cache: 'the abandoned miner\'s chest in the Old Iron Mine', crypt_hoard: 'the hoard of the Sunken Crypt' };
const BUILDING_NAME = { smithy: 'smithies', magic: 'magic shops', manor: 'manors', guild: 'guild halls', barracks: 'barracks', den: 'thieves\' dens', temple: 'temples' };
const nearestPlace = (x, z) => Object.values(PLACES).filter((p) => p.kind !== 'edge' && p.kind !== 'region').reduce((b, p) => ((p.x - x) ** 2 + (p.z - z) ** 2 < (b.x - x) ** 2 + (b.z - z) ** 2 ? p : b)).name;
const CANON_PERSON = { zaryusu: 'Zaryusu Shasha (Green Claw village)', momon: 'Momon, the Dark Warrior' };
let questGear = null;
function questRewards() {
  if (questGear) return questGear;
  const stub = { int: (a) => a, range: (a) => a, pick: (l) => l[0], chance: () => false, float: () => 0, weighted: (l) => l[0] };
  const list = [...Q.BOARD_TEMPLATES.map((t) => { try { return t.make(stub); } catch { return null; } }), ...Object.values(Q.EXAMS), ...Object.values(Q.PERSONAL)].filter(Boolean);
  questGear = list.filter((q) => q.reward?.items).map((q) => [q.title, q.reward.items.map(([i]) => i)]);
  return questGear;
}
export function gearSources(id, day = 0) {
  const out = setSources(id, day), base = baseOf(id), n = temperOf(id);
  if (n) { out.push(['Made', `by tempering ${/^[AEIOU]/.test(ITEMS[base]?.name) ? 'an' : 'a'} ${ITEMS[base]?.name} ${n} time${n > 1 ? 's' : ''} at a smith or your own anvil`]); return out; }
  const shops = Object.entries(SOC.SHOPS).filter(([, sh]) => sh.items.includes(id)).map(([, sh]) => sh.name);
  for (const [k, tiers] of Object.entries(TRE.SHOP_RANKS)) for (const [rk, ids] of tiers) if (ids.includes(id)) shops.push(`${SOC.SHOPS[k]?.name || k} (from ${Q.rankName(rk)} rank)`);
  for (const [k, tiers] of Object.entries(TRE.SPELL_STOCK)) for (const [rk, ids] of tiers) if (ids.includes(id)) shops.push(`${SOC.SHOPS[k]?.name || k} (from ${Q.rankName(rk)} rank, some weeks)`);
  const nb = TRE.NAZ_BOOKS.find(([r]) => TRE.nazBookList(r).includes(id) && !TRE.nazBookList(r - 1).includes(id));
  if (nb) shops.push(`the Tomb's buyer, for those Nazarick ranks ${NZ.RANKS[nb[0]].name} or higher (some weeks)`);
  const nz = NZ.STOCK.find((s) => s.id === id);
  if (nz) shops.push(nz.trade ? `the Tomb's buyer, once you have traded ${fmtCoins(nz.trade)} with Nazarick or it ranks you ${NZ.RANKS[3].name}` : 'the Tomb\'s buyer');
  if (shops.length) out.push(['Sold at', [...new Set(shops)].join(', ')]);
  const chests = TRE.WORLD_CHESTS.filter((c) => c.always.includes(id)).map((c) => `${c.label}, out in the wild near ${nearestPlace(c.x, c.z)}${c.lock ? ' (locked)' : ''}${c.seal ? ' (sealed)' : ''}`)
    .concat(LAND_CHEST_LIST.filter((c) => c.always.includes(id)).map((c) => `${c.label}, ${/^(the \w+ Road|the mountain trail)/.test(LAND_IN[c.land]) ? 'by' : 'in'} ${LAND_IN[c.land]}${c.lock ? ' (locked)' : ''}`));
  if (chests.length) out.push(['Found in', chests.join('; ')]);
  if (id === 'world_savior') out.push(['Guarded by', 'three chain-holders at the heart of the Katze Plains and their escorts, then the Chain-Warden that rises at the coffer: every one of them level 90']);
  const hoards = Object.entries(TRE.CACHE_GEAR).filter(([, g]) => g.always.includes(id) || g.pool.includes(id)).map(([k, g]) => `${CACHE_PLACE[k] || k}${g.always.includes(id) ? '' : ' (sometimes)'}`);
  if (hoards.length) out.push(['Hoarded in', hoards.join(', ')]);
  const steal = Object.values(MONSTERS).filter((m) => m.steal === id).map((m) => m.name);
  if (steal.length) out.push(['Stolen in battle from', steal.join(', ')]);
  const burgle = Object.entries(TRE.BUILDING_LOOT).filter(([, L]) => L.pool.includes(id)).map(([k]) => BUILDING_NAME[k] || k);
  if (burgle.length) out.push(['Kept in the locked chests of', burgle.join(', ')]);
  const pockets = Object.entries(TRE.POCKETS).filter(([, l]) => l.includes(id)).map(([r]) => `${(ROLE_INFO[r]?.title || r).toLowerCase()}s`);
  if (pockets.length) out.push(['Pickpocketed from', pockets.join(', ')]);
  const quests = questRewards().filter(([, ids]) => ids.includes(id)).map(([t]) => t);
  if (quests.length) out.push(['Reward for', quests.join(', ')]);
  const kr = KT.gearContractRanks(id);
  const kn = kr.map((r) => Q.rankName(r));
  if (kr.length) out.push(['Paid by', `guild contracts of ${kn.length > 1 ? `${kn.slice(0, -1).join(', ')} or ${kn.at(-1)}` : kn[0]} rank that pay in ${TIER_NAMES[ITEMS[id].tier].toLowerCase()} gear (one piece, picked when the contract is posted)`]);
  const arena = Object.values(ARN.ARENAS).flatMap((A) => [
    ...A.shop.filter(([i]) => i === id).map(([, c]) => `the quartermaster at ${A.name}, ${A.city} (${c} arena marks)`),
    ...(A.cup.items.includes(id) ? [`winning ${A.cup.name} at ${A.name}`] : []),
    ...(A.championPrize.items.includes(id) ? [`the first to beat the champion of ${A.name}`] : []),
  ]);
  if (arena.length) out.push(['In the arena', arena.join('; ')]);
  if (TRE.GAZEF_TREASURES.items.includes(id)) out.push(['Carried by', `Gazef Stronoff from day ${TRE.GAZEF_TREASURES.from} (the muster for the Katze Plains), if you beat him`]);
  // the story's equipment (data/canon_gear.js): who has it on them, and the other ways it comes to you
  // (the guild's World Items go to the Floor Guardians once Shalltear has been turned against the Tomb: rpg/nazarick.js holdsNow)
  const arms = NZ.armsBearer(id), holders = Object.entries(TRE.CANON_HOLDERS).filter(([m, l]) => l.includes(id) && m !== arms).map(([m]) => (MONSTERS[m]?.name || m) + (arms ? `, until it goes to ${MONSTERS[arms].name}` : ''));
  if (holders.length) out.push(['Carried into battle by', `${holders.join(', ')}: beat them for it, or steal it from them mid-fight (once it is yours, they fight without it)`]);
  if (arms) out.push(['Borne by', `${MONSTERS[arms].name}, once Ainz has armed his Floor Guardians with the guild's World Items (after Shalltear is turned against the Tomb): beat ${{ mare: 'him', cocytus: 'him', demiurge: 'him' }[arms] || 'her'} for it, or steal it mid-fight`]);
  const people = Object.entries(TRE.CANON_POCKETS).filter(([, l]) => l.includes(id)).map(([n]) => CANON_PERSON[n] || n);
  if (people.length) out.push(['On the person of', `${people.join(', ')}: pick their pocket, or take it from them in a fight`]);
  const tg = TRE.TREASURY_GIFTS.indexOf(id);
  if (id === 'struck_name') out.push(['Given by', 'Hellsing the Revenant, at the end of the last chapter of The Tally']);
  if (tg >= 0) out.push(['From the Treasury of Nazarick', `a gift once you are the Tomb's Honoured Servant and earn ${100 * (tg + 1)} favour more`]);
  if (Object.values(TRE.UNDER_SILK).includes(id) || Object.values(TRE.UNDER_GLASS).includes(id)) out.push([Object.values(TRE.UNDER_GLASS).includes(id) ? 'Under crystal' : 'Under the black silk', `on a pedestal in the Mausoleum of the Treasury of Nazarick${arms ? `, until it goes to ${MONSTERS[arms].name}` : ''}.` + ' Lay a hand on it and three level-90 Avatara come down for you: beat them and it is yours, and the Tomb is your enemy from then on']);
  if (TRE.BLACKMARKET_CANON.includes(id)) out.push(['Sold by', 'the Eight Fingers\' black market in the Royal Capital, one only']);
  if (ITEMS[id]?.tier && isEquip(ITEMS[id]) && canTemper(id) && !ITEMS[id].weapon?.unarmed && ITEMS[id].type !== 'acc' && ITEMS[id].type !== 'cloak') out.push(['Upgrade', `${TIER_NAMES[ITEMS[id].tier]} gear: a smith can temper it up to +3`]);
  return out;
}

// how the people of your land feel about you, in the Land tab (sim/npcs.js attitude)
const LAND_MOOD = { terrified: 'Afraid of you.', hateful: 'Hates you.', hostile: 'Resents you.', neutral: 'Keeps their own counsel.', friendly: 'Glad of you.', warm: 'Fond of you.', devoted: 'Would follow you anywhere.' };

// The pack's kinds (UI.packList), and the groups each splits into.
// what an empty equipment slot shows, faintly: the plainest thing that goes there
const EMPTY_SLOT = { main: 'shortsword_iron', off: 'wooden_shield', body: 'clothes', head: 'leather_cap', hands: 'leather_gloves', feet: 'boots', cloak: 'cloak', acc1: 'ring_protection', acc2: 'amulet_health' };
const PACK_CATS = [['weapon', 'Weapons'], ['armor', 'Armour'], ['shield', 'Shields'], ['head', 'Headgear'], ['hands', 'Gloves'], ['feet', 'Boots'], ['cloak', 'Cloaks'],
  ['acc', 'Trinkets'], ['consumable', 'Potions and food'], ['scroll', 'Scrolls'], ['book', 'Books'], ['tool', 'Tools'], ['material', 'Materials'], ['quest', 'Quest']];
const WEAPON_GROUP = { dagger: 'Daggers', shortsword: 'Swords', longsword: 'Swords', greatsword: 'Greatswords', katana: 'Katanas', handaxe: 'Axes', battleaxe: 'Axes', greataxe: 'Greataxes',
  mace: 'Maces and clubs', club: 'Maces and clubs', spear: 'Spears and halberds', halberd: 'Spears and halberds', shortbow: 'Bows', longbow: 'Bows', staff: 'Staves', wand: 'Wands',
  wraps: 'Fist weapons', knuckles: 'Fist weapons', musket: 'Firearms', pistol: 'Firearms', revolver: 'Firearms', shotgun: 'Firearms', rifle: 'Firearms', repeater: 'Firearms', assault_rifle: 'Firearms', hand_cannon: 'Firearms', shuriken: 'Throwing weapons', kunai: 'Throwing weapons', whip: 'Whips' };
const ARMOUR_GROUP = { cloth: 'Clothing and robes', light: 'Light armour', medium: 'Medium armour', heavy: 'Heavy armour' };
function packSub(it) {
  if (it.type === 'weapon') return WEAPON_GROUP[it.kind] || 'Other weapons';
  if (it.type === 'armor') return ARMOUR_GROUP[it.wc] || 'Other armour';
  if (it.type === 'book') { if (/^Manual/.test(it.name)) return 'Manuals'; const A = ABILITIES[it.teaches]; return A ? (A.tier ? `Tomes, tier ${A.tier}` : 'Tomes, cantrips') : 'Other books'; }
  if (it.type === 'material') return it.essence ? 'Essence shards' : it.trade ? 'Trade goods' : 'Materials';
  if (it.type === 'consumable') return it.use?.food ? 'Food' : it.use?.battle ? 'Potions' : 'Remedies and others';
  return '';
}
const SUB_ORDER = [...new Set(Object.values(WEAPON_GROUP)), 'Other weapons', ...Object.values(ARMOUR_GROUP), 'Manuals', 'Tomes, cantrips', ...Array.from({ length: 10 }, (_, i) => `Tomes, tier ${i + 1}`), 'Other books', 'Potions', 'Food', 'Remedies and others', 'Essence shards', 'Materials', 'Trade goods'];
const dyed = (col) => (col ? { dye: col.dye ?? col.shirt } : {}); // (the colour a garment's picture is drawn in)
const packSubOrder = (t, k) => { const i = SUB_ORDER.indexOf(k); return i < 0 ? 999 : i; };

// The spells and skills on a character sheet in compartments, as the pack is (UI.abShelf): a tab for what each does,
// split into where it came from (the class that taught it, a tome or manual, the race, the gear) or its school and tier.
const AB_SCHOOL = { arcane: 'Arcane magic', necro: 'Necromancy', divine: 'Divine magic', nature: 'Nature magic', spirit: 'Spirit magic', song: 'Songs', alchemy: 'Alchemy', ki: 'Ki', racial: 'Racial', monster: 'Its kind\'s own' };
function abSchool(A) {
  const s = AB_SCHOOL[A.school];
  if (s) return A.tier && A.kind !== 'passive' ? `${s}, tier ${A.tier}` : s;
  if (/^Martial Art:/.test(A.name)) return 'Martial arts';
  return A.kind === 'passive' ? 'Training' : 'Weapon and body skills';
}
const AB_SHORT = { melee: 'Melee', ranged: 'Ranged', spell: 'Spell', heal: 'Heal', buff: 'Buff', debuff: 'Debuff', summon: 'Summon', utility: 'Utility' };

import { auraOptions } from '../render/auras.js';
import { AB_ROLES, abRole } from './abroles.js';
import { weaponFxOptions } from '../render/weaponfx.js';
import { battleFxOptions } from '../game/battlecine.js';
// What is left to say of a skill once its lines are told (abtext.js): its cost, its reach. A skill of the older books, told in
// one sentence, has all its numbers here.
const factsOf = (id, c) => { const A = ABILITIES[id], f = abilityFacts(id, A?.best ? numbersOf(c) : null, holdOf(c)); return (A?.kit ? f.filter((x) => /( [MS]P\b|^No cost|^Cooldown|^Free|^Range|^Adjacent|^Weapon range|^Area|^Yourself|^Everyone|^Charge|battle)/.test(x)) : f).map((x) => `<span>${esc(x)}</span>`).join(''); };
// whose the three on offer are, when they are not the learner's own but those of somebody they call up (Mahoraga's own, the
// cat's, the dragon's: data/kitlang.js pet)
const forWhom = (ids) => (ids.length && ids.every((x) => ABILITIES[x]?.pet && ABILITIES[x].who === ABILITIES[ids[0]].who) ? `: for ${esc(ABILITIES[ids[0]].who.replace(/^The /, 'the '))}` : '');
export class UI {
  constructor(game) {
    this.g = game;
    this.root = document.getElementById('ui');
    this.hud = el('div', 'hud hidden'); this.root.appendChild(this.hud);
    this.toasts = el('div', 'toasts'); this.root.appendChild(this.toasts);
    this.subs = el('div', 'subtitles'); this.root.appendChild(this.subs);
    this.promptEl = el('div', 'prompt hidden'); this.root.appendChild(this.promptEl);
    this.mini = new MiniMap(this);
    this.installBack(); // the right button is Back (ui/menuhub.js)
    this.modal = null;
    this.menuTab = 'char';
    this.sel = 'player';
    this.scrollMem = new Map(); // where you were in each window, tab and page (keepScroll)
    this.hudT = 0;
    this.buildTouch();
    // a soft click for anything pressed in the interface
    document.addEventListener('click', (e) => {
      const t = e.target.closest?.('button, .btn, .chip, .tab, .opt, select, label.chk, [data-opt], [data-sel]');
      if (t && !t.matches('[data-close], [disabled]')) game.sfx('click');
    }, true);
  }

  // ------------------------------------------------------------------ generic
  modalOpen() { return !!this.modal || !!this.screen; }
  toast(text, ms = 3200) {
    const t = el('div', 'toast', esc(text));
    const host = this.toastHost();
    host.appendChild(t);
    while (host.children.length > 4) host.firstChild.remove();
    this.g.sfx('toast');
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, ms);
  }
  // A line said in an event you are watching as it happens (game/live.js): low on the screen, who and what, for a
  // few seconds (longer lines stay longer). Three at most.
  subtitle(who, line) {
    const t = el('div', 'subtitle', `<b>${esc(who)}</b> ${esc(line)}`);
    this.subs.appendChild(t);
    while (this.subs.children.length > 3) this.subs.firstChild.remove();
    const ms = Math.min(9000, 2600 + line.length * 55);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 500); }, ms);
  }
  // Notices sit inside an open window (under its tabs) instead of on top of it, and clear the battle's turn bar.
  toastHost() {
    const m = this.modal;
    this.toasts.classList.toggle('inbattle', this.g.mode === 'battle');
    // on a narrow screen the toasts go under the HUD panels, which grow as lines are added (a bounty, a quest, companions)
    let top = '';
    if (this.g.mode !== 'battle' && innerWidth <= 700) {
      const hb = [...this.root.querySelectorAll('.hud-l, .hud-r')].map((e) => e.getBoundingClientRect().bottom).filter((b) => b > 0);
      if (hb.length) top = `${Math.round(Math.max(...hb) + 6)}px`;
    }
    this.toasts.style.top = top;
    if (!m || m.classList.contains('dlg')) return this.toasts;
    let h = m.querySelector(':scope > .mtoasts');
    if (!h) { const tabs = m.querySelector(':scope > .tabs'); h = el('div', tabs ? 'mtoasts' : 'mtoasts top'); if (tabs) tabs.after(h); else m.prepend(h); }
    return h;
  }
  liveToasts() { return this.modal ? [...this.modal.querySelectorAll(':scope > .mtoasts > .toast:not(.out)')] : []; }
  error(e) { if (!this.lastErr || performance.now() - this.lastErr > 4000) { this.lastErr = performance.now(); this.g.sfx('error'); this.toast('Error: ' + (e?.message || e), 6000); } }
  open(cls, html, o = {}) {
    if (!this.quiet) this.g.sfx(this.modal ? 'page' : 'open');
    const fresh = !this.modal, live = fresh ? [...this.toasts.querySelectorAll(':scope > .toast:not(.out)')] : this.liveToasts();
    this.close(true);
    const m = el('div', 'modal ' + cls + (fresh ? ' fresh' : ''));
    m.innerHTML = html;
    this.root.appendChild(m);
    this.modal = m; this.onClose = o.onClose;
    this.promptEl.classList.add('hidden');
    if (live.length) { const h = this.toastHost(); for (const t of live) h.appendChild(t); }
    this.g.input.clearMove();
    m.querySelectorAll('[data-close]').forEach((b) => b.onclick = () => this.close());
    // back where you were in it (after whoever opened it has filled it in)
    m.skey = 'scrollKey' in o ? o.scrollKey : this.windowKey(m, cls);
    const was = m.skey && this.scrollMem.get(m.skey);
    if (was) queueMicrotask(() => { if (this.modal === m) this.putScroll(m, was); });
    return m;
  }
  close(silent) {
    if (!this.modal) return;
    this.keepScroll(this.modal);
    for (const t of this.liveToasts()) this.toasts.appendChild(t);
    this.modal.remove(); this.modal = null;
    const f = this.onClose; this.onClose = null;
    if (!silent) this.g.sfx('close');
    if (f && !silent) f();
    if (!silent) this.syncMode();
  }
  // The game's mode must never claim a window is open when none is (that froze the player after saving).
  syncMode() {
    const g = this.g;
    if (this.modal || this.screen) return;
    if (g.mode === 'menu' || g.mode === 'dialogue') { g.endTalk?.(); g.mode = 'explore'; }
  }
  // Where you were. Every window, menu tab and page keeps its place: drawn again after something you did there, or
  // come back to from another window, another tab or the game, it opens where you left it, with the same sections
  // unfolded, not back at the top. A window is known by its kind and its heading (the small print aside: a time, a
  // count); a menu tab by the tab and the page in it (whose sheet, which form; the pack is one for everyone); a creation step by its number.
  windowKey(m, cls) {
    if (/\b(menu|dlg)\b/.test(cls)) return null;
    const h = m.querySelector('h2');
    if (!h) return null;
    const c = h.cloneNode(true);
    c.querySelectorAll('small').forEach((s) => s.remove());
    const t = c.textContent.trim();
    return t ? `${cls}|${t}` : null;
  }
  tabKey() {
    const t = this.menuTab, sub = { char: [this.sel], followers: [this.mk, this.editMade], land: [this.landLot], map: [this.mapView] }[t] || [];
    return ['tab', t, ...sub.map((x) => x ?? '')].join('|');
  }
  snapScroll(el) { return { y: el.scrollTop, open: [...el.querySelectorAll('details')].flatMap((d, i) => (d.open ? [i] : [])) }; }
  putScroll(el, v) {
    if (!v) { el.scrollTop = 0; return; }
    const ds = el.querySelectorAll('details');
    for (const i of v.open) if (ds[i]) ds[i].open = true;
    el.scrollTop = v.y;
  }
  keepScroll(m) {
    if (m.classList.contains('menu')) {
      const b = m.querySelector('.tabbody');
      if (b && this.tabNow && b.childElementCount) this.scrollMem.set(this.tabNow, this.snapScroll(b));
    } else if (m.skey) this.scrollMem.set(m.skey, this.snapScroll(m));
  }
  // Sub-windows opened from the menu go back to it when closed.
  backToMenu() { const g = this.g; if (this.modal || !g.S) return; if (g.mode === 'menu') g.mode = 'explore'; this.openMenu(this.menuTab); }
  bind(root, sel, fn) { root.querySelectorAll(sel).forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); fn(b.dataset, b); })); }
  // Hold something down (a finger or the mouse, half a second, without moving), to ask more of it. (The right button
  // is Back: ui/menuhub.js goBack.)
  // A tap or click is as it was; the click that ends a hold does nothing else (a held Take button takes no level).
  // Asked again of the same element and selector (a screen drawn again), it only takes the new fn.
  hold(root, sel, fn, ms = 450) {
    const H = (root._holds ||= new Map()), had = H.has(sel);
    H.set(sel, fn);
    if (had) return;
    fn = (...a) => H.get(sel)(...a);
    let t = null, x0 = 0, y0 = 0, fired = false;
    const stop = () => { clearTimeout(t); t = null; };
    const at = (e) => { const n = e.target.closest?.(sel); return n && root.contains(n) ? n : null; };
    root.addEventListener('pointerdown', (e) => {
      fired = false; stop();
      const n = at(e);
      if (!n || e.button > 0) return;
      x0 = e.clientX; y0 = e.clientY;
      t = setTimeout(() => { t = null; fired = true; navigator.vibrate?.(15); fn(n.dataset, n); }, ms);
    });
    root.addEventListener('pointermove', (e) => { if (t && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) stop(); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) root.addEventListener(ev, stop);
    root.addEventListener('scroll', stop, true);
    root.addEventListener('click', (e) => { if (fired) { fired = false; e.stopPropagation(); e.preventDefault(); } }, true);
  }
  message(title, text, after) {
    const m = this.open('small', `<h2>${esc(title)}</h2><p class="pre">${esc(text)}</p><div class="row"><button class="btn" data-ok>OK</button></div>`, { scrollKey: null }); // a new message is read from its start
    m.querySelector('[data-ok]').onclick = () => { this.close(); after?.(); };
  }
  choice(text, opts) {
    const m = this.open('small', `<p class="pre">${esc(text)}</p><div class="col">${opts.map((o, i) => `<button class="btn" data-i="${i}">${esc(o.label)}${this.threatChip(o.threat)}</button>`).join('')}</div>`);
    this.bind(m, '[data-i]', (d) => { this.close(true); opts[+d.i].fn(); });
  }

  // ------------------------------------------------------------------ title
  showTitle() {
    this.hideHUD();
    this.g.mode = 'title';
    const saves = this.g.listSaves();
    const any = saves.some((s) => s.meta);
    const auto = saves.find((s) => s.slot === 'auto' && s.meta);
    const sc = el('div', 'screen title');
    sc.dataset.title = '1';
    sc.innerHTML = `
      <div class="title-box">
        <div class="logo"><span>OVERLORD</span><small>THE NEW WORLD</small></div>
        <p class="tag">You are not Ainz Ooal Gown. You are someone else who woke up in this world.</p>
        <div class="col tmenu">
          ${auto ? `<button class="btn big" data-a="continue">Continue <small>${esc(auto.meta.name)} · Lv ${auto.meta.lvl} · Day ${auto.meta.day}</small></button>` : ''}
          <button class="btn big" data-a="new">New Game</button>
          <button class="btn" data-a="load" ${any ? '' : 'disabled'}>Load Game</button>
          <button class="btn" data-a="coop">Online Co-op</button>
          <button class="btn" data-a="settings">Settings</button>
          <button class="btn" data-a="help">How to Play</button>
          ${INSTALL.installed() ? '' : '<button class="btn install" data-a="install">Install the game</button>'}
        </div>
        <div class="acct">${this.accountLine()}</div>
        <p class="fine">An unofficial, noncommercial fan prototype inspired by the light novel series <i>Overlord</i> by Kugane Maruyama. Not affiliated with or endorsed by the rights holders.</p>
      </div>`;
    this.setScreen(sc);
    this.bind(sc, '[data-a]', (d) => {
      if (d.a === 'continue') { this.setScreen(null); this.g.load('auto'); }
      if (d.a === 'new') this.showCreate();
      if (d.a === 'load') this.openSaves('load', true);
      if (d.a === 'coop') this.openCoop();
      if (d.a === 'settings') this.openSettings();
      if (d.a === 'help') this.openHelp();
      if (d.a === 'install') this.installGame(() => this.showTitle());
      if (d.a === 'signin' || d.a === 'create') this.openAccount(d.a);
      if (d.a === 'signout') {
        const name = this.g.cloud.account?.name;
        this.g.cloud.signOut();
        this.showTitle();
        this.toast(`Signed out of ${name}. Its saves stay in the account; this device shows its own saves again.`, 5000);
      }
    });
  }
  // The Install button (ui/install.js): the browser's own install dialog where it has one, else where its menu
  // keeps "Add to Home screen". after: back to the screen it was pressed on.
  installGame(after) {
    INSTALL.install().then((r) => {
      if (r.shown) { if (r.outcome === 'accepted') this.toast('Installing. Open it from your home screen or apps list.', 5000); after?.(); return; }
      const saves = INSTALL.isIOS()
        ? 'On iPhone and iPad the home-screen app keeps its own saves, apart from Safari\'s: sign in to your account there, or export a save here and import it there, to bring a game over.'
        : 'Your saves stay where they are: the app and this page share them.';
      this.message('Install the game', `${r.text}\n\nInstalled, it keeps the files it needs, so once it has loaded you can play without a connection (accounts, co-op and saving to your account still need one). ${saves}`, after);
    });
  }
  // The line under the title menu: who you are signed in as, and whether your saves are up to date online.
  accountLine() {
    const c = this.g.cloud;
    if (!c || c.status === 'off') return '<p class="muted"><small>Accounts aren\'t available here, so saves are kept on this device. (Export a save to take it to another device.)</small></p>';
    if (c.status === 'checking') return '<p class="muted"><small>Looking for accounts…</small></p>';
    if (!c.account) {
      return `<p class="muted"><small>${c.problem ? esc(c.problem) + ' ' : ''}Not signed in: saves are kept on this device only. Sign in to have them on any device.</small></p>
        <div class="row"><button class="btn" data-a="signin">Sign in</button><button class="btn" data-a="create">Create account</button></div>`;
    }
    const note = { syncing: 'Syncing your saves…', synced: 'Your saves are online: sign in on any device to play them.', waiting: 'Saved on this device. Your latest autosave goes up to your account within a few minutes.' }[c.status] || c.problem || '';
    return `<p class="acctname">Signed in as <b>${esc(c.account.name)}</b></p><p class="muted"><small>${esc(note)}</small></p>
      <div class="row"><button class="btn" data-a="signout">Sign out</button></div>`;
  }
  // The account changed (signed in or out, a save arrived from another device, sync finished): show it on the title.
  accountChanged() {
    if (['syncing', 'synced'].includes(this.g.cloud?.status)) this.g.coop?.sendOffline?.(); // (worlds played offline go up)
    if (this.g.mode !== 'title' || !this.screen?.dataset.title || this.modal) return;
    this.showTitle();
  }
  // Sign in to an account, or make one: a name only one account can have, and a password.
  openAccount(mode) {
    const make = mode === 'create';
    const m = this.open('small', `<h2>${make ? 'Create an account' : 'Sign in'}</h2>
      <form class="col acctform" autocomplete="on">
        <label>Name<input id="acn" name="username" autocomplete="username" maxlength="20" autocapitalize="off" spellcheck="false"></label>
        <label>Password<input id="acp" name="password" type="password" autocomplete="${make ? 'new-password' : 'current-password'}" maxlength="100"></label>
        <p class="bad" data-err hidden></p>
        <button class="btn primary" type="submit">${make ? 'Create account' : 'Sign in'}</button>
      </form>
      <p class="muted"><small>${make ? 'Each name belongs to one account only: if yours is taken, pick another. A password needs 4 characters or more. Keep it simple, but don\'t reuse one you use elsewhere. Saves already on this device go into the new account.' : 'Your saves come with you: whatever you saved on another device is here once you sign in.'}</small></p>
      <div class="row"><button class="btn" data-x="${make ? 'signin' : 'create'}">${make ? 'I have an account' : 'Make a new account'}</button><button class="btn" data-close>Back</button></div>`);
    const form = m.querySelector('form'), err = m.querySelector('[data-err]'), go = form.querySelector('[type=submit]');
    setTimeout(() => m.querySelector('#acn')?.focus(), 30);
    this.bind(m, '[data-x]', (d) => this.openAccount(d.x));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = m.querySelector('#acn').value, pw = m.querySelector('#acp').value;
      err.hidden = true; go.disabled = true; go.textContent = make ? 'Creating…' : 'Signing in…';
      try {
        const r = make ? await this.g.cloud.create(name, pw) : await this.g.cloud.signIn(name, pw);
        if (this.modal !== m) return;
        this.close(true);
        this.showTitle();
        const who = this.g.cloud.account?.name || name.trim();
        this.toast(make ? `Account ${who} made.${r?.moved ? ` The ${r.moved === 1 ? 'save' : r.moved + ' saves'} on this device went into it.` : ''}` : `Signed in as ${who}.`, 5000);
      } catch (x) {
        if (this.modal !== m) return;
        err.textContent = x?.message || String(x); err.hidden = false;
        go.disabled = false; go.textContent = make ? 'Create account' : 'Sign in';
      }
    });
  }
  setScreen(sc) {
    if (this.screen) this.screen.remove();
    this.screen = sc;
    if (sc) this.root.appendChild(sc);
  }
  openHelp(back) {
    this.open('wide', `<h2>How to play</h2>
      <div class="cols2"><div>
      <h3>Keyboard &amp; mouse</h3>
      <p><b>WASD / arrows</b> move · <b>Shift</b> (hold) or <b>Z</b> (toggle) walk quietly · <b>Space</b> jump/swim up · <b>drag mouse</b> turn camera · <b>wheel</b> zoom<br>
      <b>E</b> talk / use / gather · <b>Tab</b> or <b>Esc</b> menu · <b>C</b> character · <b>I</b> inventory · <b>J</b> quests · <b>M</b> map · <b>T</b> wait/rest · <b>L</b> lantern<br>
      <b>1–9</b> pick a dialogue option.</p>
      <h3>Touch</h3>
      <p>Left side of the screen: move stick. Right side: drag to turn, pinch to zoom. Buttons on the right: use, jump, wait, menu, and the footprints to walk quietly (tap again to run).</p>
      </div><div>
      <h3>Living in the New World</h3>
      <p>Time passes at 20× real time: an in-game day lasts 72 real minutes. The world's history moves forward on its own calendar whether you watch or not. Rumours reach each town days after events happen.</p>
      <p>People keep routines, remember how you treat them, and react to what you are. Heteromorphs are attacked on sight in human towns unless disguised.</p>
      <p>Combat is turn-based on a grid cut from the terrain around you. Every level you choose a class; advanced classes unlock by meeting their prerequisites, including deeds.</p>
      </div></div>
      <div class="row"><button class="btn" data-close>${back ? 'Back' : 'Close'}</button></div>`, { onClose: back ? () => this.backToMenu() : null });
  }

  // ------------------------------------------------------------------ character creation
  // o.coopNew: a new co-op world, made with this character and opened for others; o.coopJoin and o.go: your first
  // character in a world someone else hosts (ui/coopui.js)
  showCreate(o = {}) {
    this.g.mode = 'create';
    const st = this.cs = { name: '', sex: 'm', race: 'human', cls: OVERHAUL ? NC.firstClass('human') : 'fighter', arm: 'shortsword', first: null, origin: 'carne', attrs: Object.fromEntries(CH.ATTRS.map((a) => [a, CH.ATTR_BASE])), look: {}, step: 0, coop: o };
    this.randomLook();
    const sc = el('div', 'screen create');
    this.setScreen(sc);
    this.renderCreate();
  }
  randomLook() { const st = this.cs; st.look = this.lookFor(st.race, st.sex); }
  // A random look for a race that uses every appearance option (data/looks.js), for you or anyone you make.
  lookFor(race, sex) { return LK.randomLook(race, sex); }
  // The appearance designer (body, hair, face, the race's own features, clothes) for any look; bindLook wires it.
  // Every row comes from data/looks.js lookOptions, and every choice there is drawn on the figure.
  lookRows(race, sex, look, keep = null) {
    const rows = LK.lookOptions(race, sex).filter((r) => !keep || keep(r)), same = (k, v) => JSON.stringify(LK.lookValue(look, k, race, sex)) === JSON.stringify(v);
    const btn = (r, v, inner, cls, style = '') => `<button class="${cls} ${same(r.key, v) ? 'on' : ''}" ${style} data-lk="${r.key}" data-v="${esc(JSON.stringify(v))}">${inner}</button>`;
    const row = (r) => `<div class="lookrow"><span>${esc(r.label)}</span>${r.none ? btn(r, null, esc(r.none), 'sbtn') : ''}${r.kind === 'swatch'
      ? r.values.map((c) => btn(r, c, '', 'sw', `style="background:${hex(c)}" aria-label="${esc(r.label)} ${hex(c)}"`)).join('')
      : r.values.map(([v, n]) => btn(r, v, esc(n), 'sbtn')).join('')}</div>`;
    return LK.LOOK_GROUPS.map((g) => { const rs = rows.filter((r) => r.group === g); return rs.length ? `<div class="lookgroup"><h4>${esc(g === 'Race' ? RACES[race]?.name || g : g)}</h4>${rs.map(row).join('')}</div>` : ''; }).join('');
  }
  bindLook(root, look, re, rand) {
    this.bind(root, '[data-lk]', (d) => { LK.setLook(look, d.lk, JSON.parse(d.v)); re(); });
    if (rand) this.bind(root, '[data-rand]', () => { rand(); re(); });
  }
  // A live, turnable 3D figure of a character (render/portrait.js), kept between redraws of the same screen.
  mountPortrait(host, ch) {
    if (!host) return;
    if (!this.pv?.alive) {
      const cv = document.createElement('canvas'); cv.className = 'portrait';
      try { this.pv = new Portrait(cv); } catch { this.pv = null; host.innerHTML = '<p class="muted">(No 3D view on this device.)</p>'; return; }
    }
    host.appendChild(this.pv.canvas);
    try { this.pv.show(modelForChar(ch)); } catch (e) { console.warn('portrait', e); }
  }
  // The personality of someone you make (data/personality.js): up to two traits, each with real effects, and their
  // setting in your own words. bindPersona wires it.
  personaHTML(st) {
    return `<h4>Personality <small>choose up to ${PER.MAX_TRAITS}</small></h4>
      <div class="ptraits">${PER.PERSONA_ORDER.map((t) => `<button class="ptrait ${st.traits.includes(t) ? 'on' : ''}" data-pt="${t}"><b>${esc(PER.PERSONA[t].name)}</b><small>${esc(PER.PERSONA[t].desc)}</small></button>`).join('')}</div>
      <label class="full pset">Setting <small>their nature in your words, shown on their sheet and when you talk to them</small><textarea id="pset" maxlength="300" placeholder="e.g. Proud and cold to strangers. Would burn a city down for you.">${esc(st.personality || '')}</textarea></label>`;
  }
  bindPersona(root, st, re) {
    this.bind(root, '[data-pt]', (d) => { const i = st.traits.indexOf(d.pt); if (i >= 0) st.traits.splice(i, 1); else { if (st.traits.length >= PER.MAX_TRAITS) st.traits.shift(); st.traits.push(d.pt); } re(); });
    const t = $('#pset', root); if (t) t.addEventListener('input', () => { st.personality = t.value; });
  }
  // The equipment a race + class combination starts with, for the creation screens.
  kitHTML(race, cls, arm, st = null) {
    const k = st?.as ? NC.kitOf(st) : startingKit(race, cls, arm); // (st.as: a guest's own, ui/newcreate.js)
    const SL = { main: 'Weapon', off: 'Off-hand', body: 'Body', head: 'Head', hands: 'Hands', feet: 'Feet', cloak: 'Cloak', acc1: 'Trinket', acc2: 'Trinket' };
    return `<div class="kit"><b>Starting kit</b> <span class="muted">(${st?.as ? esc(PLAYABLE[st.as].name) : `${esc(RACES[race].name)}${OVERHAUL && CLASSES[cls].racial ? '' : ' ' + esc(k.cls || CLASSES[cls].name)}`})</span>
      <div class="kitgrid">${Object.entries(k.equip).map(([s, id]) => `<span class="chip eq"${st && s === 'main' ? ` data-inspect-arm="${esc(st.arm)}"` : ''}><small>${SL[s] || s}</small> ${esc(ITEMS[id].name)}</span>`).join('')}
      ${k.items.map(([id, n]) => `<span class="chip">${esc(ITEMS[id].name)}${n > 1 ? ' ×' + n : ''}</span>`).join('')}<span class="chip coin">${fmtCoins(k.coin)}</span></div>
      <p class="muted">${k.notes.map(esc).join(' ')}</p></div>`;
  }
  // What a class becomes for a race: the racial feature, and for priests and druids of the dead or the pit,
  // which of the class's spells turn into what.
  raceClassHTML(race, cls) {
    const f = CH.raceFeatureFor(race, cls), en = CH.energyOf(race);
    const all = Object.values(CLASSES[cls].grants || {}).flat();
    const swaps = en ? all.filter((a) => en.swap[a]).map((a) => `${ABILITIES[a].name} → <span class="pn" data-skill="${en.swap[a]}">${esc(ABILITIES[en.swap[a]].name)}</span>`) : [];
    // what this people may roll in this class that others never do (data/rolls.js KIN_POOLS and RACE_POOLS)
    const me = { race }, own = [...new Set(all.flatMap((a) => CH.ownOptions(me, cls, a).map((x) => CH.raceSwap(me, x))))].filter((x) => ABILITIES[x]);
    const kin = CH.kinNote(me);
    if (!f && !swaps.length && !own.length) return '';
    return `<div class="style-box"><div class="role">${icon('star')} As ${esc(CH.featureAs({ race }))} ${esc(CLASSES[cls].name)}</div>
      ${f ? `<p><b>${esc(ABILITIES[f].name)}.</b> ${esc(ABILITIES[f].desc)}</p>` : ''}
      ${swaps.length ? `<p><b>${esc(en.name)}.</b> ${esc(en.text)}<br>${swaps.join(' · ')}</p>` : ''}
      ${own.length ? `<p><b>Only your kind can roll</b> <small>(in this class)</small>${kin ? `<br><span class="muted">${esc(kin)}</span>` : ''}<br>${own.map((x) => `<span class="pn" data-skill="${x}">${esc(ABILITIES[x].name)}</span>`).join(' · ')}</p>` : ''}</div>`;
  }
  attrPool() { const r = RACES[this.cs.race]; return CH.ATTR_POINTS + (r.freePoints || 0); }
  attrSpent() { return CH.ATTRS.reduce((s, a) => s + (this.cs.attrs[a] - CH.ATTR_BASE), 0); }
  renderCreate() {
    const st = this.cs, sc = this.screen, race = RACES[st.race], cls = CLASSES[st.cls];
    const left = this.attrPool() - this.attrSpent();
    const acc = { accepted: 'Accepted in human lands', shunned: 'Distrusted in human lands: higher prices, wary guards', hostile: 'Attacked on sight in human lands unless disguised', awe: 'Stared at with awe and fear' }[race.acceptance];
    const steps = OVERHAUL ? NC.STEPS : ['Identity', 'Race', 'Class', 'Attributes', 'Appearance', 'Origin'];
    const path = st.as ? [0, 2, 3, 5] : [0, 1, 2, 3, 4, 5]; // (a guest's race and looks are their own)
    let body = '';
    const who = OVERHAUL && !st.coop?.coopJoin; // (one of the guests, or somebody of your own: only for whoever makes the world, #466)
    if (st.step === 0 && st.as) body = NC.whoHTML(st) + NC.guestHTML(st);
    else if (st.step === 0) body = `${who ? NC.whoHTML(st) : ''}<label>Name<input id="cname" maxlength="24" value="${esc(st.name)}" placeholder="Your name"></label>
      <div class="row">${['m', 'f'].map((s) => `<button class="btn ${st.sex === s ? 'on' : ''}" data-sex="${s}">${s === 'm' ? 'Male' : 'Female'}</button>`).join('')}</div>
      <p class="muted">You arrive in the New World at about the same time as the Great Tomb of Nazarick. You start at level 1, with almost nothing, and nobody knows who you are.</p>`;
    if (st.step === 1) body = `${OVERHAUL ? NC.raceTiles(st.race, st.sex) : `<div class="grid3">${RACE_ORDER.map((id) => `<button class="pick ${st.race === id ? 'on' : ''}" data-race="${id}"><b>${esc(RACES[id].name)}</b><small>${esc(RACES[id].cat)}</small></button>`).join('')}</div>`}
      <div class="info"><h3>${esc(race.name)} <small>${esc(race.cat)}</small></h3><p>${esc(race.desc)}</p>
      <ul>${(race.traits || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>${OVERHAUL ? NC.pathsHTML(st) : ''}
      ${CH.uqId(st.race) ? `<p><b>Unique race passive:</b> <button class="chip skillchip pas" data-skill="${CH.uqId(st.race)}">${esc(ABILITIES[CH.uqId(st.race)].name)}</button> ${esc(ABILITIES[CH.uqId(st.race)].desc)}</p>` : ''}
      <p><b>Attributes:</b> ${Object.entries(race.attr).map(([a, v]) => `${CH.ATTR_NAMES[a]} ${v > 0 ? '+' : ''}${v}`).join(', ') || 'none'}</p>
      ${Object.keys(race.resist || {}).length ? `<p><b>Resistances:</b> ${Object.entries(race.resist).map(([k, v]) => `${k} ${v < 0 ? 'heals' : v === 0 ? 'immune' : v < 1 ? 'resist' : 'weak'}`).join(', ')}</p>` : ''}
      ${(race.immune || []).length ? `<p><b>Immune:</b> ${race.immune.join(', ')}</p>` : ''}
      <p class="warn">${esc(acc)}</p>
      ${CH.energyOf(st.race) ? `<p><b>${esc(CH.energyOf(st.race).name)}:</b> ${esc(CH.energyOf(st.race).text)}</p>` : ''}
      <p><b>Your race in each class</b> <small>(tap one)</small><br>${Object.keys(FAMILY_NAME).map((f) => { const id = rcId(st.race, f); return ABILITIES[id] ? `<button class="chip skillchip pas" data-skill="${id}">${esc(FAMILY_NAME[f])}: ${esc(ABILITIES[id].name)}</button>` : ''; }).join(' ')}</p>
      <p><b>Racial gear:</b> ${esc((OVERHAUL && RACE_KITS[st.race]?.plain) || RACE_KITS[st.race]?.note || '')} <span class="muted">Starting purse: ${fmtCoins(startingKit(st.race, st.cls).coin)}.</span></p></div>`;
    if (st.step === 2 && OVERHAUL) body = NC.firstHTML(st) + this.kitHTML(st.race, st.cls, st.arm, st);
    else if (st.step === 2) body = `<div class="grid4">${BASE_CLASSES.filter((id) => CH.classAllowed(st.race, id)).map((id) => `<button class="pick ${st.cls === id ? 'on' : ''}" data-cls="${id}"><b>${esc(CLASSES[id].name)}</b></button>`).join('')}</div>
      ${(() => { const shut = Object.keys(CLASSES).filter((id) => !CLASSES[id].racial && !CH.classAllowed(st.race, id)); return shut.length ? `<p class="muted"><b>Closed to ${esc(CH.featureAs({ race: st.race }))}:</b> ${shut.map((id) => `${esc(CLASSES[id].name)} (${esc(CH.classBarText(st.race, id))})`).join(' · ')}</p>` : ''; })()}
      <div class="info"><h3>${esc(cls.name)}</h3><p>${esc(cls.desc || '')}</p>
      <p><b>Armour:</b> ${cls.armor} · <b>Weapons:</b> ${cls.weapons}${cls.caster ? ` · <b>Magic:</b> ${cls.caster}` : ''} · <b>HP/level:</b> ${cls.hp}</p>
      ${CLASS_STYLE[st.cls] ? `<div class="style-box"><div class="role">${icon('target')} ${esc(CLASS_STYLE[st.cls].role)}</div><p>${esc(CLASS_STYLE[st.cls].style)}</p>
        <div class="traitlist">${(CLASS_TRAITS[st.cls] || []).map((t) => `<div><b>${esc(TRAITS[t].name)}</b> ${esc(TRAITS[t].desc)}</div>`).join('')}</div></div>` : ''}
      ${this.raceClassHTML(st.race, st.cls)}
      <p class="muted hold-hint">Hold a class above to see what every level of it teaches.</p>
      <p><b>Starting skills</b> <small>(tap one to see what it does)</small><br><span class="muted">Each line is a roll: when you begin, one of the three is yours, a third each. So is every skill and passive a class teaches you later.</span></p>
      ${(cls.grants?.[1] || []).map((a) => { const me = { race: st.race }, o = CH.slotOptions(me, st.cls, a); return `<p class="rollline">${o.map((x) => CH.raceSwap(me, x)).filter((x) => ABILITIES[x]).map((x) => `<button class="chip skillchip ${ABILITIES[x].kind === 'passive' ? 'pas' : ''}" data-skill="${x}">${icon(abilityIcon(ABILITIES[x]))}${esc(ABILITIES[x].name)}${ABILITIES[x].kind === 'passive' ? ' <small>passive</small>' : ''}</button>`).join('<span class="muted"> or </span>')}</p>`; }).join('')}
      ${(() => { const f = CH.raceFeatureFor(st.race, st.cls); return f && ABILITIES[f] ? `<p class="rollline"><button class="chip skillchip pas" data-skill="${f}">${icon(abilityIcon(ABILITIES[f]))}${esc(ABILITIES[f].name)} <small>passive</small></button> <span class="muted">yours as ${esc(CH.featureAs({ race: st.race }))}, not rolled</span></p>` : ''; })()}
      ${this.kitHTML(st.race, st.cls)}
      <p class="muted">Each level you choose a class. Advanced classes (Knight, Paladin, Assassin, Necromancer, Sword Master and others) open when you meet their requirements. You can mix classes freely.</p></div>`;
    if (st.step === 3) body = `<p>Points left: <b>${left}</b> (each attribute 8–${CH.ATTR_MAX_CREATION} before racial modifiers)</p>
      <table class="attrs">${CH.ATTRS.map((a) => { const m = race.attr[a] || 0; const v = st.attrs[a] + m; return `<tr><td>${CH.ATTR_NAMES[a]}</td><td><button class="sbtn" data-dec="${a}">−</button></td><td class="num">${st.attrs[a]}${m ? `<small>${m > 0 ? '+' : ''}${m}</small>` : ''} = <b>${v}</b></td><td><button class="sbtn" data-inc="${a}">+</button></td><td class="muted">mod ${CH.mod(v) >= 0 ? '+' : ''}${CH.mod(v)}</td></tr>`; }).join('')}</table>
      <p class="muted"><b>Strength:</b> melee damage; forcing locks, facing people down. <b>Dexterity:</b> bow and gun damage, accuracy, evasion, critical chance, turn speed (and a monk's Unarmoured Discipline). <b>Constitution:</b> HP, stamina, a little defence, and fortitude (stun, poison, bleeding, rooting, blinding and slowing land on you less often). <b>Intelligence:</b> arcane magic and its MP; the damage of a staff. <b>Wisdom:</b> divine and nature magic and their MP; magic defence (less damage from spells, and fear, charm and sleep land on you less often); spotting traps; insight. <b>Charisma:</b> prices, persuasion; in battle, the force of the fear, charm and taunts you put on foes, a bard's songs, and the damage of a bard's instrument. Defence, fortitude and magic defence count only a positive modifier: 8 gives the same as 10.</p>
      <p class="muted"><b>Later on</b> you earn a point every four levels. Each one you spend on the attribute your attacks or spells use makes them deal ${+(CH.TRAIN.str * 100).toFixed(1)}% more damage (Dexterity ${+(CH.TRAIN.dex * 100).toFixed(1)}%), on top of what the attribute gives.</p>`;
    if (st.step === 4) body = `
      ${this.lookRows(st.race, st.sex, st.look)}
      <div class="row"><button class="btn" data-rand>Randomise</button></div><p class="muted">Drag on the preview to turn it.</p>`;
    if (st.step === 5) body = `<div class="col">${Object.entries(ORIGINS).map(([id, o]) => `<button class="pick wide ${st.origin === id ? 'on' : ''}" data-origin="${id}"><b>${esc(o.name)}</b><small>${esc(o.desc)}</small></button>`).join('')}</div>${this.kitHTML(st.race, st.cls, st.arm, st)}`;
    if (st.step===5 && !st.coop?.coopJoin && st.as!=='rimuru') body += `<label class="chk"><input type="checkbox" data-tempest ${st.rimuru!==false?'checked':''}> Guest · Rimuru Tempest (wandering slime)</label>`;
    if (st.step===5 && !st.coop?.coopJoin && st.as!=='frieren') body += `<label class="chk"><input type="checkbox" data-guest ${st.frieren!==false?'checked':''}> Guest · Frieren (travels alone and can claim wilderness treasure)</label>`;
    if (st.step===5 && !st.coop?.coopJoin && st.as!=='trap_trick') body += `<label class="chk"><input type="checkbox" data-trick ${st.traptrick!==false?'checked':''}> Guest · Trap Trick (a stage magician found only at night, somewhere high; card magic of her own)</label>`;
    if (st.step===5 && !st.coop?.coopJoin && st.as!=='rudeus') body += `<label class="chk"><input type="checkbox" data-greyrat ${st.rudeus!==false?'checked':''}> Guest · Rudeus Greyrat (a travelling mage who studies on the road and builds Magic Armor)</label>`;
    if (st.step === 5 && !st.coop?.coopJoin) for (const [id,name,say] of [['gojo','Satoru Gojo',`the strongest teacher of a school a long way from here; ${st.as==='sukuna'?'he comes looking for you':'he and Sukuna turn up together, in the middle of a fight'}`],['sukuna','Ryomen Sukuna',st.as==='gojo'?'the king of curses, and in a poor temper; he comes looking for you':'the king of curses, and in a poor temper; he follows nobody, not even you']]) if (st.as !== id) body += `<label class="chk"><input type="checkbox" data-sorcerer="${id}" ${st[id]!==false?'checked':''}> Guest · ${name} (Jujutsu Kaisen: ${say})</label>`;
    if (st.step === 5 && !st.coop?.coopJoin && st.as !== 'hellsing') body += `<label class="chk"><input type="checkbox" data-hellsing ${st.hellsing !== false ? 'checked' : ''}> Guest · Hellsing the Revenant (a half-vampire hunter of what preys on people; he works alone, dies often, and comes back)</label>`;
    // the world's difficulty (rpg/difficulty.js): chosen by whoever makes the world; one you join is its host's
    if (st.step === 5 && !st.coop?.coopJoin) body += DF.pickerHTML(st.difficulty || 'normal', !!st.coop?.coopNew, esc);
    if (st.step === 5 && st.coop?.coopJoin) body += `<p class="muted">This world's difficulty is the host's: <b>${esc(DF.diffName({ difficulty: DF.sharedDiff(st.coop.share || this.g.coop?.pending?.share) }))}</b>.</p>`;
    // each step keeps where you were in it (picking a race lower down the list does not throw you back to the top)
    const was = $('.create-body', sc);
    if (was && this.csNow != null) this.scrollMem.set(`create|${this.csNow}`, this.snapScroll(was));
    sc.innerHTML = `<div class="create-panel">
      <div class="steps">${path.map((i, n) => `<button class="step ${i === st.step ? 'on' : ''}" data-step="${i}">${n + 1}. ${steps[i]}</button>`).join('')}</div>
      <div class="create-body">${body}</div>
      <div class="row nav"><button class="btn" data-back>${st.step ? 'Back' : 'Title'}</button>
      <span class="summary">${esc(st.as ? PLAYABLE[st.as].name : st.name || 'Unnamed')} · ${esc(race.name)}${OVERHAUL ? ' · ' + esc(NC.className(st)) : ' ' + esc(cls.name)}</span>
      ${st.step < 5 ? '<button class="btn primary" data-next>Next</button>' : '<button class="btn primary" data-start>Begin</button>'}</div></div>`;
    this.csNow = st.step;
    this.putScroll($('.create-body', sc), this.scrollMem.get(`create|${st.step}`));
    const name = $('#cname', sc); if (name) name.oninput = () => { st.name = name.value; };
    const re = () => { this.renderCreate(); };
    this.bind(sc, '[data-step]', (d) => { st.step = +d.step; re(); });
    this.bind(sc, '[data-sex]', (d) => { st.sex = d.sex; if (d.sex === 'f') st.look.beard = undefined; re(); });
    if (!OVERHAUL) this.bind(sc, '[data-race]', (d) => { st.race = d.race; if (!CH.classAllowed(st.race, st.cls)) st.cls = 'fighter'; for (const a of CH.ATTRS) st.attrs[a] = CH.ATTR_BASE; this.randomLook(); re(); });
    if (OVERHAUL && st.step === 1) NC.raceFaces(this, sc, st)('[data-race]', (d) => { if (d.race === st.race) return; const job = NC.hasJob(st); st.race = d.race; NC.setClass(st, job ? st.cls : NC.firstClass(st.race)); for (const a of CH.ATTRS) st.attrs[a] = CH.ATTR_BASE; this.randomLook(); re(); });
    if (OVERHAUL && st.step === 2) NC.bindFirst(this, sc, st, re);
    if (st.step === 0 && who) NC.bindWho(this, sc, st, re);
    this.bind(sc, '[data-cls]', (d) => { st.cls = d.cls; re(); });
    this.hold(sc, '[data-cls]', (d) => this.classLevelsPop(d.cls, { race: this.cs.race, classes: {}, learned: [], traits: [] }));
    this.bind(sc, '[data-skill]', (d) => this.skillPop(d.skill));
    this.bind(sc, '[data-inc]', (d) => { if (this.attrPool() - this.attrSpent() > 0 && st.attrs[d.inc] < CH.ATTR_MAX_CREATION) { st.attrs[d.inc]++; re(); } });
    this.bind(sc, '[data-dec]', (d) => { if (st.attrs[d.dec] > CH.ATTR_MIN_CREATION) { st.attrs[d.dec]--; re(); } });
    this.bindLook(sc, st.look, re, () => this.randomLook());
    const guest = sc.querySelector('[data-guest]');
    const tempest=document.querySelector('[data-tempest]');
    if(tempest) tempest.onchange=()=>{st.rimuru=tempest.checked;};
    if (guest) guest.onchange = () => { st.frieren=guest.checked; };
    const trick = sc.querySelector('[data-trick]');
    if (trick) trick.onchange = () => { st.traptrick = trick.checked; };
    const grey = sc.querySelector('[data-greyrat]');
    if (grey) grey.onchange = () => { st.rudeus = grey.checked; };
    for (const box of sc.querySelectorAll('[data-sorcerer]')) box.onchange = () => { st[box.dataset.sorcerer]=box.checked; };
    const hs = sc.querySelector('[data-hellsing]');
    if (hs) hs.onchange = () => { st.hellsing = hs.checked; };
    this.bind(sc, '[data-origin]', (d) => { st.origin = d.origin; re(); });
    this.bind(sc, '[data-diff]', (d) => { st.difficulty = d.diff; re(); });
    this.bind(sc, '[data-back]', () => {
      if (st.step) { st.step = path[path.indexOf(st.step) - 1] ?? 0; re(); return; }
      this.g.clearPreview();
      if (st.coop?.coopJoin) { this.g.coop.leave(true); this.showTitle(); this.openCoop(); } else this.showTitle();
    });
    this.bind(sc, '[data-next]', () => { st.step = path[path.indexOf(st.step) + 1] ?? 5; re(); });
    this.bind(sc, '[data-start]', () => {
      if (!st.as && !st.name.trim()) { st.step = 0; re(); this.toast('Choose a name first.'); return; }
      if (OVERHAUL && !NC.ready(st)) { st.step = 2; re(); this.toast('Choose your first skill.'); return; }
      this.rollStartingSkills(st);
    });
    if (st.as) this.g.setPreview(null, NC.guestChar(st.as, st));
    else this.g.setPreview(lookForChar({ id: 'preview', race: st.race, sex: st.sex, look: { ...st.look }, equip: startingKit(st.race, st.cls, st.arm).equip })); // shows the starting kit
  }
  rollStartingSkills(st) {
    const cfg = { difficulty: st.coop?.coopJoin ? 'normal' : st.difficulty || 'normal', rimuru:st.rimuru!==false, frieren: st.frieren!==false, traptrick: st.traptrick!==false, rudeus: st.rudeus!==false, gojo: st.gojo !== false, sukuna: st.sukuna !== false, hellsing: st.hellsing !== false, name: st.name.trim(), sex: st.sex, race: st.race, cls: st.cls, attrs: st.attrs, look: { ...st.look, sex: st.sex }, origin: st.origin, rollSeed: Math.floor(Math.random() * 2 ** 31) };
    if (OVERHAUL) return this.beginGame(st, { ...cfg, arm: st.arm, picks: NC.picksOf(st), ...(st.as && !st.coop?.coopJoin ? { ...asGuest(st.as), look: {}, [PLAYABLE[st.as].key]: false } : {}) }); // (chosen already: ui/newcreate.js; as a guest: sim/asguest.js)
    // Only the accepted preview's seed goes into the game.
    const first = CH.newCharacter({ name: cfg.name, race: cfg.race, cls: cfg.cls, rollSeed: cfg.rollSeed }), rs = CH.rollsTaken(first);
    const keep = () => this.beginGame(st, cfg);
    if (!rs.length) return keep();
    if (rs.every((r) => CH.choosesFree(r.cls))) return this.chooseStartingSkills(st, cfg, first, rs); // a Bard chooses, no dice
    this.rollPop(first, rs, `${CLASSES[first.classes[cfg.cls] ? cfg.cls : 'fighter'].name} 1`, keep, () => this.rollStartingSkills(st));
  }
  // A choosing class's first level (the Bard): what each slot teaches, one slot at a time; Cancel goes back to the
  // creation screen. The picks go into the game with the character (character.js newCharacter o.picks).
  chooseStartingSkills(st, cfg, first, rs, picks = {}) {
    const next = rs.find((r) => !picks[r.id]);
    if (!next) return this.beginGame(st, { ...cfg, picks });
    const done = rs.filter((r) => picks[r.id]);
    this.choicePop({
      title: `${cfg.name} · ${CH.className(next.cls, cfg)} 1`,
      note: `${CH.className(next.cls, cfg)} · You choose what your first level teaches: no dice.`,
      chosen: done.map((r) => ABILITIES[CH.slotForm(first, r.cls, picks[r.id])].name),
      head: `Choose ${done.length + 1} of ${rs.length}`, c: first, cls: next.cls, options: next.options,
      pick: (x) => this.chooseStartingSkills(st, cfg, first, rs, { ...picks, [next.id]: x }),
      back: done.length ? () => this.chooseStartingSkills(st, cfg, first, rs, Object.fromEntries(Object.entries(picks).slice(0, -1))) : null,
    });
  }
  // Skills a choosing class's dice picked before (character.js unchosenSlots): choose each, once. Cancel leaves the rest.
  chooseDiceSlots(c, end = () => this.renderTab()) {
    const [slot] = CH.unchosenSlots(c);
    if (!slot) { end(); return; }
    const [cls, id] = slot, now = CH.slotPick(c, cls, id);
    this.choicePop({
      title: `${c.name} · ${CLASSES[cls].name}`, note: OVERHAUL ? `${classNameFor(CLASSES[cls], c)} · What a level teaches is chosen from three. ${c.goal && !c.goal.own ? `${ABILITIES[now]?.name || now} was picked to suit their end goal: keep it or take another, once` : `Nobody chose this one yet (now: ${ABILITIES[now]?.name || now}): choose it once`}.` : `${CLASSES[cls].name} · A Bard chooses what each level teaches. The dice chose this one (now: ${ABILITIES[now]?.name || now}): choose it once.`,
      chosen: [], head: `${CH.unchosenSlots(c).length} left to choose${forWhom(CH.slotChoices(c, cls, id))}`, c, cls, options: CH.slotChoices(c, cls, id), now,
      pick: (x) => { CH.chooseSlot(c, cls, id, x); this.g.refreshPlayerModel?.(); this.chooseDiceSlots(c, end); },
      done: end,
    });
  }
  // One row of choices as cards: o.pick(x) on a card, o.back() on Back, o.done() on Cancel.
  choicePop(o) {
    this.popEl?.remove();
    const p = el('div', 'skillpop rollpop');
    const card = (x) => {
      const f = CH.slotForm(o.c, o.cls, x), A = ABILITIES[f];
      return `<button type="button" class="roll-card" data-pick="${x}">${raceTag(f)}<b>${icon(abilityIcon(A))} ${esc(A.name)}</b><small>${esc(abMeta(f, o.now === f ? 'yours now' : ''))}</small>${abBody(f, o.c)}</button>`;
    };
    p.innerHTML = `<div class="sp-card roll-wrap"><button class="sp-x" data-x aria-label="Cancel">${icon('x')}</button>
      <h3>${esc(o.title)}</h3><p class="sp-kind">${esc(o.note)}</p>
      ${o.chosen.length ? `<p>Chosen · ${o.chosen.map(esc).join(', ')}</p>` : ''}
      <div class="roll-head">${esc(o.head)}</div><div class="roll-cards">${o.options.map(card).join('')}</div>
      <div class="row">${o.back ? '<button class="btn" data-back>Back</button>' : ''}<button class="btn" data-x>Cancel</button></div></div>`;
    p.onclick = (e) => {
      e.stopPropagation();
      const bt = e.target.closest('button');
      if (!bt || this.popEl !== p) return;
      p.remove(); this.popEl = null;
      if (bt.hasAttribute('data-x')) return o.done?.();
      if (bt.hasAttribute('data-back')) return o.back();
      o.pick(bt.dataset.pick);
    };
    this.root.appendChild(p); this.popEl = p;
  }
  beginGame(st, cfg) {
    this.g.clearPreview();
    this.setScreen(null);
    if (st.coop?.coopNew) {
      this.g.coopNewWorld(cfg, st.coop.coopNew).then(() => this.coopChanged()).catch(e => {
        this.g.save(this.g.coopSlot(), true);
        this.g.toTitle();
        this.openCoop(e.message || String(e));
      });
    }
    else if (st.coop?.coopJoin) st.coop.go(cfg);
    else this.g.newGame(cfg);
  }

  // ------------------------------------------------------------------ HUD
  showHUD() { this.hud.classList.remove('hidden'); this.touchEl.classList.toggle('hidden', !this.g.input.touch); this.renderHUD(); }
  hideHUD() { this.hud.classList.add('hidden'); this.touchEl.classList.add('hidden'); this.promptEl.classList.add('hidden'); }
  region(name) { this.regionName = name; const r = el('div', 'regionbanner', esc(name)); this.root.appendChild(r); setTimeout(() => r.remove(), 3200); }
  updatePrompt(t) {
    const text = typeof t === 'string' ? t : t?.label;
    if (text && !this.modalOpen()) {
      const th = t?.threat, key = `${text}|${th ? th.lvl + th.danger.id + th.why : ''}|${this.g.settings.threatInfo}`;
      // and under it, how the fight would likely go (rpg/threat.js explain)
      const why = th?.why && (this.g.settings.threatInfo || 'both') !== 'level' ? `<span class="why">${esc(th.why)}</span>` : '';
      if (key !== this.promptKey) { this.promptKey = key; this.promptEl.innerHTML = `${this.g.input.touch ? '' : '<kbd>E</kbd> '}${esc(text)}${th ? this.threatChip(th) : ''}${why}`; }
      this.promptEl.classList.remove('hidden');
    } else { this.promptEl.classList.add('hidden'); this.promptKey = null; }
    if (this.useBtn) this.useBtn.classList.toggle('lit', !!text);
  }
  // Their level and the danger to your side (rpg/threat.js), as small chips after a prompt or a choice to fight.
  threatChip(th) {
    if (!th) return '';
    const m = this.g.settings.threatInfo || 'both';
    return `<span class="threat">${m !== 'danger' ? `<span class="tlv">${esc(th.lvl)}</span>` : ''}${m !== 'level' ? `<span class="tdg dg-${th.danger.id}" title="${esc(`In fights like this, ${th.danger.odds}.${th.why ? ' ' + th.why : ''}`)}">${th.danger.name}</span>` : ''}</span>`;
  }
  renderHUD() {
    const g = this.g, S = g.S;
    if (!S) return;
    const c = S.player, d = CH.derived(c);
    const w = g.weather || { label: '' };
    const h = hourOf(S.t);
    const party = S.party.map((id) => S.companions[id]).filter(Boolean);
    const bounty = Object.entries(S.bounty).filter(([, v]) => v > 0);
    const qctx = g.questCtx();
    const topClass = Object.entries(c.classes).filter(([k]) => !CLASSES[k]?.racial).sort((a, b) => b[1] - a[1])[0]?.[0];
    // the quest due soonest is the one shown under the clock
    const due = (q) => Math.min(q.deadline || 1e15, q.race?.until || 1e15); // a rival racing you for it brings the day closer
    const quest = S.quests.filter((q) => q.state === 'active').sort((a, b) => due(a) - due(b))[0];
    const sun = this.sunState(c), sunOf = (p) => this.sunState(p) === 'weak';
    this.hud.innerHTML = `
      <div class="hud-l">
        <div class="pname">${esc(CAR.styledName(S))}<small>Level ${CH.totalLevel(c)}${(c.peak || 0) > CH.totalLevel(c) ? ` of ${CH.totalLevel(c) + c.pendingLevels} (choose again)` : ''} ${esc(RACES[c.race].name)} ${esc(topClass ? CH.className(topClass, c) : '')}</small></div>
        <div class="bar hp"><i style="width:${pct(c.hp, d.maxHp)}"></i><span>${Math.round(c.hp)}/${d.maxHp}</span></div>
        ${d.maxMp ? `<div class="bar mp"><i style="width:${pct(c.mp, d.maxMp)}"></i><span>${Math.round(c.mp)}/${d.maxMp}</span></div>` : ''}
        <div class="bar sp"><i style="width:${pct(c.sp, d.maxSp)}"></i><span>${Math.round(c.sp)}/${d.maxSp}</span></div>
        ${party.map((p) => { const pd = CH.derived(p); return `<div class="mini"><span>${esc(p.name.split(' ')[0])}</span>${sunOf(p) ? `<b class="sunmini" title="${esc(p.name)} is weakened by the sun: −15% damage and defence">${SUN_SVG}</b>` : ''}<div class="bar hp thin"><i style="width:${pct(p.hp, pd.maxHp)}"></i></div></div>`; }).join('')}
        ${this.hudMates()}
        <div class="coin">${fmtCoins(S.coin)}</div>
        ${party.concat([c]).some((p) => p.pendingLevels) ? '<div class="lvlup">Level up available — open Character (C)</div>' : ''}
        ${bounty.length ? `<div class="wanted">Wanted: ${bounty.map(([p, v]) => `${esc(PLACES[p]?.name || REGIONS[p]?.name || p)} ${fmtCoins(v)}`).join(', ')}</div>` : ''}
        ${c.injured ? '<div class="wanted">Injured</div>' : ''}
        ${sun === 'weak' ? `<div class="sunchip" title="You stand in daylight under open sky. Shade, a roof, nightfall or a hood lifts it.">${SUN_SVG}<span>Sunlight: −15% damage and defence</span></div>`
          : sun === 'hooded' ? `<div class="sunchip shade" title="Your hood keeps the sun off you.">${SUN_SVG}<span>Hooded from the sun</span></div>` : ''}
      </div>
      <div class="hud-r">
        <div class="clock">${fmtClock(S.t)} <small>${partOfDay(h)}</small></div>
        <div class="date"><b>${fmtDay(S.t)}</b> · ${fmtDate(S.t)}</div>
        <div class="wx">${esc(w.label)}${S.lantern ? ' · Lantern' : ''}</div>
        <div class="reg">${esc(this.regionName || '')}</div>
        ${quest ? `<div class="hquest"><b>${esc(quest.title)}</b><span>${esc(Q.questProgressText(quest, qctx))}${Q.questReady(quest, qctx) ? ' — ready' : ''}</span>${quest.deadline && !quest.race && !Q.questReady(quest, qctx) && DU.daysLeft(quest, S.t) <= 1 ? `<span class="race">${esc(DU.dueText(quest, S.t))}</span>` : ''}${quest.race ? `<span class="race">${esc(S.teams[quest.race.team]?.short || S.teams[quest.race.team]?.name || 'A rival team')} report back ${fmtClock(quest.race.until)}, ${fmtDate(quest.race.until)}</span>` : ''}</div>` : ''}
      </div>
      ${g.input.touch ? '' : '<button class="hudbtn" data-menu>Menu (Tab)</button>'}`;
    const mb = this.hud.querySelector('[data-menu]'); if (mb) mb.onclick = () => this.openMenu();
  }
  // The other players of your party, and who is with them, under your own (game/coopparty.js mates)
  hudMates() {
    const C = this.g.coop;
    if (!C?.online || !C.party.p) return '';
    return C.party.mates().map((m) => `<div class="hmates">${m.chars.map((x) => `<div class="mini${x.id === 'player' ? ' plr' : ''}" title="${esc(x.id === 'player' ? `${x.name}: ${m.name}'s character` : `${x.name}, with ${m.name}`)}"><span>${esc(x.name.split(' ')[0])}</span><div class="bar hp thin"><i style="width:${pct(x.hp, x.max)}"></i></div></div>`).join('')}</div>`).join('');
  }
  // A vampire under the sun (data/races.js sunWeak; rpg/character.js derived): 'weak' while it cuts their damage and
  // defence, 'hooded' when a hood is all that keeps it off, null otherwise (no weakness, a Daywalker, shade or night).
  sunState(c) {
    const g = this.g;
    if (!RACES[c.race]?.sunWeak || g.mode === 'battle') return null;
    const sun = !!g.battleCtx?.().sun;
    if (!sun) return null;
    if (CH.derived(c, { sun }).sunWeak) return 'weak';
    return (ITEMS[c.equip?.head]?.disguise || 0) > 0 ? 'hooded' : null;
  }
  buildTouch() {
    const t = el('div', 'touch hidden');
    t.innerHTML = `<button data-t="menu">☰</button><button data-t="wait">◷</button><button data-t="jump">⤒</button><button data-t="use" class="use">✋</button><button data-t="walk" class="walk" aria-label="Walk (quieter)"><svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="8" cy="8" rx="3" ry="4.6" fill="currentColor"/><ellipse cx="7.4" cy="15.4" rx="2.2" ry="1.7" fill="currentColor"/><ellipse cx="16" cy="11" rx="3" ry="4.6" fill="currentColor"/><ellipse cx="16.6" cy="18.4" rx="2.2" ry="1.7" fill="currentColor"/></svg></button>`;
    this.root.appendChild(t);
    this.touchEl = t;
    this.useBtn = t.querySelector('.use');
    this.walkBtn = t.querySelector('.walk');
    t.querySelectorAll('button').forEach((b) => {
      const k = b.dataset.t;
      b.addEventListener('touchstart', (e) => {
        e.preventDefault(); e.stopPropagation();
        if (k === 'jump') { this.jumpQueued = true; this.jumpHeld = true; }
        if (k === 'use') this.interactQueued = true;
        if (k === 'menu') this.openMenu();
        if (k === 'wait') this.openRest(false);
        if (k === 'walk') this.g.toggleWalk();
      }, { passive: false });
      b.addEventListener('touchend', (e) => { e.preventDefault(); if (k === 'jump') this.jumpHeld = false; }, { passive: false });
      b.addEventListener('click', () => { if (k === 'menu') this.openMenu(); if (k === 'wait') this.openRest(false); if (k === 'use') this.interactQueued = true; if (k === 'jump') this.jumpQueued = true; });
    });
  }
  consumeJump() { const j = this.jumpQueued; this.jumpQueued = false; return j; }
  consumeInteract() { const j = this.interactQueued; this.interactQueued = false; return j; }

  frame(dt) {
    const g = this.g, inp = g.input;
    if (g.mode === 'create') this.previewDrag(inp);
    if (g.mode === 'trial') this.mini.el.classList.add('hidden'); // (left up when the test began, it stayed over it)
    if (!g.S || g.mode === 'title' || g.mode === 'create' || g.mode === 'trial') return; // (a mentor's test has its own page and its own keys)
    this.syncMode();
    // Outside a battle or the death screen the HUD is always up: on a phone its buttons are the only way to the
    // menu, so a path that forgets to show it again must not strand the player (it once stayed hidden after battles).
    if (g.mode !== 'battle' && g.mode !== 'dead' && g.mode !== 'cutscene' && g.mode !== 'cinema' && g.mode !== 'stage' && this.hud.classList.contains('hidden')) this.showHUD();
    if (g.mode === 'abroad' && !this.modal && !this.screen && g.S.abroad) this.openAbroad();
    if (this.partyMap && performance.now() >= this.partyMap.next) {
      if (!this.partyMap.cv.isConnected) this.partyMap = null;
      else this.partyMap.refresh();
    }
    this.hudT -= dt;
    if (this.hudT <= 0 && !this.hud.classList.contains('hidden')) { this.hudT = 0.3; this.renderHUD(); }
    try { this.mini.frame(); } catch (e) { console.error(e); this.mini.el.classList.add('hidden'); }
    // keys
    if (this.modal && this.modal.classList.contains('dlg')) {
      for (let i = 1; i <= 9; i++) if (inp.was(String(i))) { const b = this.modal.querySelectorAll('[data-o]')[i - 1]; if (b && !b.disabled) b.click(); }
    }
    // Esc, or Backspace (which only closes): Backspace still works if the page around the game takes Esc away
    const back = inp.was('Backspace');
    if (inp.was('Escape') || back) {
      // back: the pop-up on top, a page to the menu's hub, a window shut, a conversation's way out (ui/menuhub.js)
      if (!this.goBack() && !this.modal && g.mode === 'explore' && !back) this.openMenu();
      return;
    }
    if (g.mode === 'explore' && !this.modal) {
      if (inp.was('Tab')) this.openMenu();
      else if (inp.was('c')) this.openMenu('char');
      else if (inp.was('i')) this.openMenu('inv');
      else if (inp.was('j')) this.openMenu('quests');
      else if (inp.was('m')) this.openMenu('map');
      else if (inp.was('n')) this.openChronicle();
      else if (inp.was('t')) this.openRest(false);
      else if (inp.was('y') && g.coop.online) this.openChatInput();
    } else if (this.modal?.classList.contains('menu') && inp.was('Tab')) this.close();
  }
  previewDrag(inp) { if (inp.look.dx) this.g.previewYaw = (this.g.previewYaw || 0) + inp.look.dx * 0.01; }

  // ------------------------------------------------------------------ dialogue & scenes
  openPractice(id) { openPractice(this, id); } // who takes part in a practice fight (ui/practicepick.js)
  openDialogue(node) {
    if (!node) { this.close(true); this.g.endTalk(); if (this.g.mode === 'dialogue') this.g.mode = 'explore'; return; }
    if (this.g.mode === 'explore') this.g.mode = 'dialogue';
    const m = this.open('dlg', `<div class="who">${esc(node.who)}${node.sub ? `<small>${esc(node.sub)}</small>` : ''}</div>
      <div class="say pre">${esc(node.text)}</div>
      <div class="opts">${node.opts.map((o, i) => `<button class="opt ${o.off ? 'off' : ''}" data-o="${i}" ${o.off ? 'disabled' : ''}><span>${i + 1}</span>${esc(o.label)}${o.quest ? '<em class="qchip">Quest</em>' : ''}${this.threatChip(o.threat)}</button>`).join('')}</div>`, {
      onClose: () => { this.g.endTalk(); if (this.g.mode === 'dialogue') this.g.mode = 'explore'; },
    });
    this.bind(m, '[data-o]', (d) => {
      const o = node.opts[+d.o];
      let next;
      try { next = o.fn(); } catch (e) { console.error(e); this.error(e); next = null; }
      if (next) this.openDialogue(next);
      else if (this.modal === m) { this.close(true); this.g.endTalk(); if (this.g.mode === 'dialogue') this.g.mode = 'explore'; }
      else if (this.g.mode === 'dialogue') this.g.mode = 'explore';
    });
  }
  openScene(s) {
    const m = this.open('dlg scene', `<div class="who">${esc(s.title)}</div><div class="say pre">${esc(s.text)}</div>
      <div class="opts">${s.opts.map((o, i) => `<button class="opt" data-o="${i}"><span>${i + 1}</span>${esc(o.label)}${this.threatChip(o.threat)}</button>`).join('')}</div>`);
    this.bind(m, '[data-o]', (d) => { try { s.opts[+d.o].fn(); } catch (e) { console.error(e); this.error(e); this.g.scenes.finish(); } });
  }
  closeScene() { if (this.modal?.classList.contains('scene')) this.close(true); }

  showDeath(by) {
    this.close(true);
    this.hideHUD();
    // (none of a life that has ended on Insane: rpg/difficulty.js lifeBlock)
    const autos = this.g.listSaves().filter((s) => s.slot.startsWith('auto') && s.meta && !this.g.loadBlock(s.slot));
    const heirs = this.g.heirsNow?.() || []; // a grown child of yours can go on (game.js inherit)
    const sc = el('div', 'screen death'), E = this.g.S.ended;
    sc.innerHTML = `<div class="title-box"><h1>${E ? 'Your life is over' : 'You died'}</h1><p>Killed by ${esc(by)} on ${fmtDate(this.g.S.t)} (${fmtDay(this.g.S.t).toLowerCase()} in the New World).</p>${E ? `<p class="muted">Insane has one life. ${esc(E.name)}'s save cannot be loaded again: it stays in Load game as the record of who ${esc(E.name)} was (Lv ${E.lvl} ${esc(E.race)}${E.cls ? `, ${esc(E.cls)}` : ''}).</p>` : '<p class="muted">The New World does not care that you were special somewhere else.</p>'}
      ${heirs.length ? `<p>${heirs.length > 1 ? 'Your grown children are' : 'Your grown child is'} still living. Go on as ${heirs.length > 1 ? 'one of them' : heirs[0].sex === 'f' ? 'her' : 'him'}, with everything you leave behind:</p>` : ''}
      <div class="col tmenu">${heirs.map((k) => `<button class="btn big" data-a="heir" data-id="${esc(k.id)}">Go on as ${esc(k.name)} <small>your ${k.sibling ? (k.sex === 'f' ? 'sister' : 'brother') : k.sex === 'f' ? 'daughter' : 'son'} · Lv ${k.lvl || 1} ${esc(CH.className(k.trade || 'fighter', k))}</small></button>`).join('')}${autos.map((a, i) => `<button class="btn ${i || heirs.length ? '' : 'big'}" data-a="load" data-slot="${a.slot}">${i ? 'An earlier autosave' : 'Load the latest autosave'} <small>${esc(this.saveWhen(a.meta))}</small></button>`).join('')}<button class="btn" data-a="saves">Load another save</button><button class="btn" data-a="title">Title screen</button></div></div>`;
    this.setScreen(sc);
    this.bind(sc, '[data-a]', (d) => {
      if (d.a === 'load') { this.setScreen(null); this.g.load(d.slot); }
      if (d.a === 'heir') { this.setScreen(null); const err = this.g.inherit(d.id); if (err) this.toast(err); }
      if (d.a === 'saves') this.openSaves('load', true);
      if (d.a === 'title') { this.setScreen(null); this.g.toTitle(); }
    });
  }

  // ------------------------------------------------------------------ saves & settings
  openSaves(mode, fromTitle, back) {
    const saves = this.g.listSaves();
    const AUTO = { auto: 'Autosave (latest)', auto2: 'Autosave (earlier)', auto3: 'Autosave (earliest)' };
    // Insane's one life (rpg/difficulty.js): a save of it that cannot be loaded, and why; the lives that have ended
    const lives = this.g.livesKept(), block = {};
    for (const s of saves) block[s.slot] = s.meta ? DF.lifeBlock(s.meta, saves.filter((x) => x.slot !== s.slot).map((x) => x.meta), lives) : null;
    const ended = Object.values(lives).filter((L) => L.ended).sort((a, b) => (b.ended.real || 0) - (a.ended.real || 0));
    const m = this.open('small', `<h2>${mode === 'save' ? 'Save game' : 'Load game'}</h2><div class="col">${saves.filter((s) => (mode === 'load' ? !AUTO[s.slot] || s.slot === 'auto' || s.meta : !AUTO[s.slot])).map((s) => `
      <div class="saverow"><div><b>${AUTO[s.slot] || 'Slot ' + s.slot}</b><br><small>${s.meta ? `${esc(s.meta.name)} · Lv ${s.meta.lvl} ${esc(s.meta.race)}${s.meta.diff && s.meta.diff !== 'normal' ? ` · <b>${esc(DF.DIFFICULTY[s.meta.diff]?.name || s.meta.diff)}</b>` : ''} · ${esc(s.meta.date)} ${esc(s.meta.time)} · ${esc(s.meta.place || '')}${AUTO[s.slot] && s.meta.real ? ` · ${esc(this.ago(s.meta.real))}` : ''}${s.meta.remote ? ' · saved on another device' : ''}${mode === 'load' && block[s.slot] ? `<br><span class="bad">${esc(block[s.slot])}</span>` : ''}` : 'Empty'}</small></div>
      <div>${mode === 'save' ? `<button class="btn" data-save="${s.slot}">Save</button>` : `<button class="btn" data-load="${s.slot}" ${s.meta && !block[s.slot] ? '' : 'disabled'} ${block[s.slot] ? `title="${esc(block[s.slot])}"` : ''}>Load</button>`}${s.meta ? `<button class="btn" data-exp="${s.slot}" title="Export to a file">⤓</button>` : ''}${s.meta && !AUTO[s.slot] ? `<button class="btn danger" data-del="${s.slot}">✕</button>` : ''}</div></div>`).join('')}</div>
      ${mode === 'load' && ended.length ? `<h3 class="sub">Lives ended on Insane</h3><div class="col">${ended.map((L) => `<div class="saverow"><div><b>${esc(L.ended.name || L.name || 'Someone')}</b><br><small>Lv ${L.ended.lvl ?? '?'} ${esc(L.ended.race || '')}${L.ended.cls ? ` · ${esc(L.ended.cls)}` : ''}<br>${esc(L.ended.how || 'Died')} on Day ${L.ended.day ?? '?'} (${esc(L.ended.date || '')})</small></div></div>`).join('')}</div>` : ''}
      ${mode === 'load' ? '<p class="muted">The game autosaves every few minutes, before and after every battle, when you arrive somewhere and after you sleep. The two earlier autosaves are kept at least five minutes apart.</p>' : ''}
      <p class="muted">${this.g.cloud?.account ? `These are the saves of your account <b>${esc(this.g.cloud.account.name)}</b>: sign in on another device and they are there.${this.g.cloud.problem ? ' ' + esc(this.g.cloud.problem) : ''}` : 'These saves are on this device only.'} ⤓ exports a save to a file you can keep; Import brings one back.</p>
      <div class="row"><button class="btn" data-import>Import a save…</button><button class="btn" data-close>${back ? 'Back' : 'Close'}</button></div>`, { onClose: back ? () => this.backToMenu() : null });
    const again = () => this.openSaves(mode, fromTitle, back);
    this.bind(m, '[data-exp]', (d) => this.openExport(d.exp, again));
    this.bind(m, '[data-import]', () => this.openImport(again));
    this.bind(m, '[data-save]', (d) => { if (this.g.save(d.save)) { this.toast('Saved.'); this.openSaves('save', fromTitle, back); } }); // (a save refused says why itself)
    this.bind(m, '[data-load]', (d) => { this.close(true); this.setScreen(null); this.g.load(d.load); });
    this.bind(m, '[data-del]', (d) => { this.g.deleteSave(d.del); this.openSaves(mode, fromTitle, back); });
  }
  // Export a save (a slot, or with slot null the game you are playing) as a file, by sharing, or as text.
  async openExport(slot, after) {
    let x;
    try { x = await this.g.exportSave(slot); } catch (e) { this.toast('Could not fetch that save: ' + (e?.message || e)); return; }
    if (!x) { this.toast(slot == null ? (this.g.tomb ? (this.g.tomb.noSave || 'Nothing can be saved inside the Great Tomb of Nazarick.') : 'You cannot export in the middle of a battle.') : 'That slot is empty.'); return; }
    const name = SIO.saveFileName(x.meta), kb = Math.ceil(x.text.length / 1024);
    const file = typeof File === 'function' ? new File([x.text], name, { type: 'application/json' }) : null;
    const canShare = !!(file && navigator.canShare?.({ files: [file] }));
    const m = this.open('small', `<h2>Export save</h2>
      <p><b>${esc(x.meta.name)}</b> · Lv ${x.meta.lvl} ${esc(x.meta.race)}<br><small>${esc(this.saveWhen({ ...x.meta, real: null }))}</small></p>
      <div class="col narrow"><button class="btn primary" data-x="file">Download as a file</button>${canShare ? '<button class="btn" data-x="share">Share or save to Files…</button>' : ''}<button class="btn" data-x="copy">Copy as text</button></div>
      <p class="muted"><small>${esc(name)} · ${kb} KB</small></p>
      <textarea class="savecode" readonly hidden rows="5"></textarea>
      <p class="muted">Keep it anywhere: a folder, a cloud drive, a message to yourself. To play it on another device (phone or PC), open Load game there and choose Import a save.</p>
      <div class="row"><button class="btn" data-close>Back</button></div>`, { onClose: after || null });
    const ta = m.querySelector('.savecode');
    this.bind(m, '[data-x]', async (d) => {
      try {
        if (d.x === 'file') {
          const url = URL.createObjectURL(new Blob([x.text], { type: 'application/json' }));
          const a = document.createElement('a'); a.href = url; a.download = name; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 60000);
          this.toast('Downloading ' + name);
        }
        if (d.x === 'share') await navigator.share({ files: [file], title: name });
        if (d.x === 'copy') {
          const code = await SIO.encodeCode(x.text);
          ta.hidden = false; ta.value = code; ta.focus(); ta.select();
          let ok = false;
          try { await navigator.clipboard.writeText(code); ok = true; } catch { /* the page may not be allowed the clipboard: the text is shown to copy by hand */ }
          this.toast(ok ? `Copied the save as text (${Math.ceil(code.length / 1024)} KB).` : 'Select all of the text below and copy it.');
        }
      } catch (e) { if (e?.name !== 'AbortError') this.toast('Could not export: ' + (e?.message || e)); }
    });
  }
  // Import a save from a file or pasted text into one of the three slots, then load it if you like.
  openImport(after) {
    const m = this.open('small', `<h2>Import a save</h2>
      <p>From a save you exported, on this device or another.</p>
      <div class="col narrow"><label class="btn primary filebtn">Choose a save file…<input type="file" accept=".json,application/json,text/plain,.txt" hidden></label></div>
      <p class="muted">Or paste the save text (it starts with ${SIO.CODE_PREFIX}):</p>
      <textarea class="savecode" rows="4" placeholder="${SIO.CODE_PREFIX}…"></textarea>
      <div class="row"><button class="btn" data-x="paste">Read the text</button></div>
      <div class="impres"></div>
      <div class="row"><button class="btn" data-close>Back</button></div>`, { onClose: after || null });
    const res = m.querySelector('.impres');
    const show = (r) => {
      const slots = this.g.listSaves().filter((s) => !s.slot.startsWith('auto'));
      res.innerHTML = `<div class="saverow"><div><b>${esc(r.meta.name)}</b> · Lv ${r.meta.lvl} ${esc(r.meta.race)}<br><small>${esc(this.saveWhen({ ...r.meta, real: null }))}</small></div></div>
        <p>Put it in:</p><div class="col">${slots.map((s) => `<button class="btn" data-into="${s.slot}">Slot ${s.slot} <small>${s.meta ? `replaces ${esc(s.meta.name)}, Lv ${s.meta.lvl}, day ${s.meta.day}` : 'empty'}</small></button>`).join('')}</div>`;
      this.bind(res, '[data-into]', (d) => {
        try { this.g.importSave(d.into, r.S, r.meta); } catch (e) { this.toast(e.message); return; }
        this.g.sfx('coin');
        res.innerHTML = `<p>Imported into Slot ${d.into}.</p><div class="row"><button class="btn primary" data-loadnow>Load it now</button></div>`;
        this.bind(res, '[data-loadnow]', () => { this.close(true); this.setScreen(null); this.g.load(d.into); });
      });
    };
    const read = async (text) => {
      res.innerHTML = '<p class="muted">Reading…</p>';
      try { show(await SIO.readSave(text)); } catch (e) { res.innerHTML = `<p class="bad">${esc(e.message)}</p>`; }
    };
    m.querySelector('input[type=file]').addEventListener('change', async (e) => { const f = e.target.files?.[0]; if (f) read(await f.text()); e.target.value = ''; });
    this.bind(m, '[data-x]', () => read(m.querySelector('.savecode').value));
  }
  openSettings(back) {
    const s = this.g.settings;
    const m = this.open('small', `<h2>Settings</h2>
      <label>Graphics <select id="gfx">${[['quality', 'Quality: everything in full'], ['fast', 'Fast: for phones and slow graphics']].map(([v, n]) => `<option ${QL.graphicsOf(s) === v ? 'selected' : ''} value="${v}">${n}</option>`).join('')}</select></label>
      <p class="muted" style="font-size:12px;margin:2px 0 8px">Fast keeps the render scale at 1× and the view at 3 chunks at most, draws people past 30 m as one simple body and past 35 m (horses and the coach too) as a few plain blocks, skips land lost in fog, redraws the mini-map 15 times a second, and leaves out the vignette and the blur behind panels.${QL.isPhone() && QL.graphicsOf(s) !== 'fast' ? ' <b>If the game is slow on this phone, try Fast.</b>' : ''}</p>
      <label>View distance <select id="vd">${[3, 4, 5, 6, 7].map((v) => `<option ${s.viewDistance === v ? 'selected' : ''} value="${v}">${v} chunks (${v * 32} blocks)</option>`).join('')}</select></label>
      <label>Render scale <select id="pr">${[0.75, 1, 1.25, 1.5, 2].map((v) => `<option ${s.pixelRatio === v ? 'selected' : ''} value="${v}">${v}×</option>`).join('')}</select></label>
      <label>Time flow <select id="ts">${[10, 20, 30].map((v) => `<option ${s.timeScale === v ? 'selected' : ''} value="${v}">${v}× (a day lasts ${Math.round(1440 / v)} real minutes)</option>`).join('')}</select></label>
      ${this.g.S?.coop ? `<p class="muted" style="font-size:12px;margin:2px 0 8px">This is for your own worlds. A co-op world's clock runs at its own speed, ${this.g.coop.timeScale()}× now, which its host can change only by a vote of the members (co-op panel).</p>` : ''}
      <label>Camera sensitivity <input id="sens" type="range" min="0.4" max="2" step="0.1" value="${s.sens}"></label>
      <label class="chk"><input id="inv" type="checkbox" ${s.invertY ? 'checked' : ''}> Invert camera Y</label>
      <label class="chk"><input id="film" type="checkbox" ${s.filmLook !== false ? 'checked' : ''}> Film look (tone mapping, sun haze, vignette)</label>
      <label>Colours <select id="cols">${[['vivid', 'Vivid: shaded like Trap Trick, deep creases, brighter light'], ['legacy', 'Legacy colours: the earlier, flatter Overlord look']].map(([v, n]) => `<option ${(s.colours === 'legacy' ? 'legacy' : 'vivid') === v ? 'selected' : ''} value="${v}">${n}</option>`).join('')}</select></label>
      <label>Interface <select id="uiskin">${[['nazarick', 'Nazarick: obsidian and gold, rune buttons, a turning magic circle'], ['classic', 'Classic: the earlier plain panels']].map(([v, n]) => `<option ${(s.uiSkin === 'classic' ? 'classic' : 'nazarick') === v ? 'selected' : ''} value="${v}">${n}</option>`).join('')}</select></label>
      <label class="chk"><input id="detp" type="checkbox" ${s.detailed !== false ? 'checked' : ''}> Detailed models (people and animals in fine 2.4 cm voxels; off is faster on slow phones)</label>
      <label class="chk"><input id="evob" type="checkbox" ${s.evolved !== false ? 'checked' : ''}> Evolved bodies (a racial class above the first changes the body: horns, wings, crowns, scales; off keeps the body you made)</label>
      <label class="chk"><input id="fps" type="checkbox" ${s.showFps ? 'checked' : ''}> Show frame rate (at the top: frames a second, the game's own work a frame, the slowest frame, and the graphics setting)</label>
      ${this.g.S?.npcs && (!this.g.S.coop || this.g.coop?.host) && !this.g.S.npcs.rimuru && !isPlayed(this.g.S, 'rimuru') ? `<label class="chk"><input type="checkbox" data-add-tempest> Add Rimuru permanently to this save at level 1.</label>` : ''}
      ${this.g.S?.npcs && (!this.g.S.coop || this.g.coop?.host) && !this.g.S.npcs.frieren && !isPlayed(this.g.S, 'frieren') ? `<label class="chk"><input type="checkbox" data-add-guest> Add Frieren permanently to this save. She can claim wilderness chests.</label>` : ''}
      ${this.g.S?.npcs && (!this.g.S.coop || this.g.coop?.host) && !this.g.S.npcs.rudeus && !isPlayed(this.g.S, 'rudeus') ? `<label class="chk"><input type="checkbox" data-add-greyrat> Add Rudeus Greyrat permanently to this save, at level 48.</label>` : ''}
      ${this.g.S?.npcs && (!this.g.S.coop || this.g.coop?.host) && !this.g.S.npcs.trap_trick && !isPlayed(this.g.S, 'trap_trick') ? `<label class="chk"><input type="checkbox" data-add-trick> Add Trap Trick permanently to this save. She is about only at night, on roofs and walls and in empty buildings; look up.</label>` : ''}
      ${this.g.S?.npcs && (!this.g.S.coop || this.g.coop?.host) ? ['gojo','sukuna'].filter(id=>!this.g.S.npcs[id] && !isPlayed(this.g.S,id)).map(id=>`<label class="chk"><input type="checkbox" data-add-sorcerer="${id}"> Add ${id==='gojo'?'Satoru Gojo':'Ryomen Sukuna'} permanently at level 70.</label>`).join('') : ''}
      ${this.g.S?.npcs && (!this.g.S.coop || this.g.coop?.host) && !this.g.S.npcs.hellsing && !isPlayed(this.g.S, 'hellsing') ? `<label class="chk"><input type="checkbox" data-add-hellsing> Add Hellsing the Revenant permanently to this save, at level 70.</label>` : ''}
      <h3>Aura graphics</h3>
      <p class="muted">Visible from level 30. Off hides the effects and keeps danger estimates active. Target follows your interaction prompt or battle inspection.</p>
      ${auraOptions.map(([k,label,choices,def]) => `<label>${label} <select data-aura="${k}">${choices.map(x=>`<option ${x===(s[k] ?? def)?'selected':''}>${x}</option>`).join('')}</select></label>`).join('')}
      <h3>Weapon graphics</h3>
      <p class="muted">Models: Own draws every Legend, Divine and World weapon with a model of its own; Plain draws the ordinary one. Effects: a weapon's affinities (fire, cold, lightning, poison...) as small particles around it, and a glow of its own on Legend, Divine and World weapons.</p>
      ${weaponFxOptions.map(([k,label,choices,def]) => `<label>${label} <select data-aura="${k}">${choices.map(x=>`<option ${x===(s[k] ?? def)?'selected':''}>${x}</option>`).join('')}</select></label>`).join('')}
      <h3>Battle graphics</h3>
      <p class="muted">Cinematic camera: in a clutch moment (a killing blow that ends the fight or fells a boss or one of yours, a blow survived on a sliver of life, a blow slipped on your last legs, someone coming back, a great skill) the camera comes down close and the blow lands in slow motion. Every kill does it for every killing blow; Off keeps the camera over the field. Domains: Full takes the fight away to Trap Trick's Wonder Garden while her Wonderland stands; Simple only marks the ground. Skill and spell effects: Spectacular gives every skill and spell a look of its own, and the great ones darken the field; Simple keeps the small ones, for a slow phone. Characters speak in battle: people say something now and then, when they are badly hurt, when a friend falls, when they come back; Not my own character keeps yours quiet.</p>
      ${battleFxOptions.map(([k,label,choices,def]) => `<label>${label} <select data-aura="${k}">${choices.map(x=>`<option ${x===(s[k] ?? def)?'selected':''}>${x}</option>`).join('')}</select></label>`).join('')}
      <h3>Sound</h3>
      ${[['vol', 'Master volume'], ['sfxVol', 'Effects'], ['ambVol', 'Ambience'], ['musVol', 'Music']].map(([k, n]) => `<label>${n} <input data-vol="${k}" type="range" min="0" max="1" step="0.05" value="${s[k] ?? 0.7}"></label>`).join('')}
      <label>Music <select id="mstyle">${[['score', 'the recorded score (orchestral, made for this game)'], ['generative', 'the simple tunes the game makes itself']].map(([v, n]) => `<option ${(s.musicStyle || 'score') === v ? 'selected' : ''} value="${v}">${n}</option>`).join('')}</select></label>
      <div class="row"><button class="btn" data-soundtrack>Manage soundtrack</button></div>
      <label class="chk"><input id="enc" type="checkbox" ${s.encounters ? 'checked' : ''}> Wandering monsters</label>
      <label>Before a fight, show <select id="thr">${[['both', 'their level and the danger to you'], ['level', 'their level only'], ['danger', 'the danger to you only']].map(([v, n]) => `<option ${(s.threatInfo || 'both') === v ? 'selected' : ''} value="${v}">${n}</option>`).join('')}</select></label>
      <label>Mini-map <select id="mm">${[['rotate', 'turns with the camera'], ['north', 'north always up'], ['off', 'hidden']].map(([v, n]) => `<option ${(s.minimap || 'rotate') === v ? 'selected' : ''} value="${v}">${n}</option>`).join('')}</select></label>
      <label class="chk"><input id="spo" type="checkbox" ${s.spoilers ? 'checked' : ''}> Show off-screen canon events in the news, and what is to come in the Chronicle (spoilers)</label>
      ${this.g.S ? `<h3>Developer</h3><p class="small">The cinematic stage: preview, edit and step through the game's scenes (js/cine) on a test map of their own. Your game is left as it was.</p><div class="row"><button class="btn" data-stage>Open the cinematic stage</button></div>` : ''}
      <div class="row"><button class="btn primary" data-apply>Apply</button><button class="btn" data-close>${back ? 'Back' : 'Close'}</button></div>`, { onClose: () => { this.g.sound?.set(this.g.settings); if (back) this.backToMenu(); } });
    m.querySelectorAll('[data-vol]').forEach((r) => r.addEventListener('input', () => { const v = { ...s }; m.querySelectorAll('[data-vol]').forEach((x) => { v[x.dataset.vol] = +x.value; }); this.g.sound?.set(v); this.g.sfx('click'); }));
    m.querySelector('[data-soundtrack]').onclick = () => {
      this.g.sound?.set(s);
      openSoundtrack(this, back);
    };
    const st = m.querySelector('[data-stage]');
    if (st) st.onclick = () => { this.close(true); this.g.mode = 'explore'; const why = this.g.openStage(); if (why) this.toast(why); };
    m.querySelector('[data-apply]').onclick = () => {
      if(m.querySelector('[data-add-tempest]')?.checked) this.g.enableRimuru();
      if (m.querySelector('[data-add-guest]')?.checked) this.g.enableFrieren();
      if (m.querySelector('[data-add-trick]')?.checked) this.g.enableTrapTrick();
      if (m.querySelector('[data-add-greyrat]')?.checked) this.g.enableRudeus();
      for (const box of m.querySelectorAll('[data-add-sorcerer]:checked')) this.g.enableSorcerer(box.dataset.addSorcerer);
      if (m.querySelector('[data-add-hellsing]')?.checked) this.g.enableHellsing();
      for (const [key,,,def] of [...auraOptions, ...weaponFxOptions, ...battleFxOptions]) {
        const value = m.querySelector(`[data-aura="${key}"]`).value;
        s[key] = typeof def === 'number' ? Number(value) : value;
      }
      s.graphics = $('#gfx', m).value; s.viewDistance = +$('#vd', m).value; s.pixelRatio = +$('#pr', m).value; s.timeScale = +$('#ts', m).value; s.sens = +$('#sens', m).value;
      s.invertY = $('#inv', m).checked; s.filmLook = $('#film', m).checked; s.detailed = $('#detp', m).checked; s.evolved = $('#evob', m).checked; s.colours = $('#cols', m).value; s.uiSkin = $('#uiskin', m).value; s.encounters = $('#enc', m).checked; s.spoilers = $('#spo', m).checked; s.threatInfo = $('#thr', m).value; s.minimap = $('#mm', m).value; s.showFps = $('#fps', m).checked; s.musicStyle = $('#mstyle', m).value;
      m.querySelectorAll('[data-vol]').forEach((r) => { s[r.dataset.vol] = +r.value; });
      this.g.saveSettings(); this.g.applySettings();
      this.toast('Settings applied.');
      this.close();
    };
  }

  // ------------------------------------------------------------------ menu
  // openMenu(tab, focus), the hub of pictures and the groups of pages: ui/menuhub.js. focus: the part of the page to
  // scroll to and flash (data-focus), e.g. a shop's card from its counter.
  renderTab() {
    const body = this.modal?.querySelector('.tabbody');
    if (!body) return;
    // the page you leave (or that is drawn again) keeps where you were in it; the page you come to opens where you left it
    const key = this.tabKey();
    if (this.tabNow && body.childElementCount) this.scrollMem.set(this.tabNow, this.snapScroll(body));
    const fn = this['tab_' + this.menuTab];
    body.innerHTML = '';
    try { fn.call(this, body); } catch (e) { console.error(e); body.innerHTML = `<p class="warn">${esc(e.message)}</p>`; }
    fillPictures(body); // the build tiles' pictures (render/thumbs.js), as each is ready
    this.tabNow = key;
    this.putScroll(body, this.scrollMem.get(key));
    const f = this.menuFocus && body.querySelector(`[data-focus="${this.menuFocus}"]`);
    this.menuFocus = null;
    if (f) { body.scrollTop = f.getBoundingClientRect().top - body.getBoundingClientRect().top - 8; f.classList.add('focus'); }
  }
  charSel() { return this.sel === 'player' ? this.g.S.player : this.g.S.companions[this.sel] || this.g.S.player; }
  // selector(body, all): whose page it is, as faces (ui/charsheet.js)
  // tab_char: ui/charsheet.js

  // Ask before the Codex of Unmaking is read to someone, then show their sheet to choose the levels again.
  confirmUnmake(c) {
    const g = this.g, L = CH.totalLevel(c), you = c === g.S.player;
    const back = () => { this.menuTab = 'char'; this.backToMenu(); };
    if (!L) { this.toast(`${c.name} has no levels to unmake.`); return back(); }
    this.choice(`Unmake all ${L} of ${you ? 'your' : c.name + "'s"} class levels (${CH.buildLabel(c)})? ${you ? 'You keep' : 'They keep'} the character level and choose every level again, racial and job alike. Every attribute point ${you ? 'you' : 'they'} spent comes back to be spent again; crafts and spells studied from tomes stay. The Codex crumbles.`, [
      { label: 'Read it', fn: () => { const err = g.unmake(c); if (err) this.toast(err, 4000); else this.sel = you ? 'player' : Object.keys(g.S.companions).find((id) => g.S.companions[id] === c) || 'player'; back(); } },
      { label: 'Not now', fn: back },
    ]);
  }
  // The Page of Unmaking (game/game.js unmakeOne): every class they have a level in, as a picture; choose one, see what its
  // latest level taught, and read the page. on: the class chosen.
  openUnmakeOne(c, on = null) {
    const g = this.g, S = g.S, you = c === S.player, whose = you ? 'your' : `${c.name}'s`, n = CH.invCount(S.inv, 'page_unmaking');
    const back = () => { this.menuTab = 'char'; this.backToMenu(); };
    const ids = Object.keys(c.classes).filter((k) => c.classes[k] > 0 && CLASSES[k]);
    if (!ids.length) { this.toast(`${c.name} has no levels to take back.`); return back(); }
    const bar = Object.fromEntries(ids.map((k) => [k, CH.unmakeBar(c, k)])), cur = (k) => c.classes[k], nm = (k) => CH.className(k, c);
    ids.sort((a, b) => !!bar[a] - !!bar[b]);
    if (!ids.includes(on)) on = null;
    const tile = (k) => {
      const cl = CLASSES[k], T = cl.tree?.step || (cl.racial || cl.tier === 'base' ? 'base' : 'adv'), l = cur(k), label = bar[k] ? `${nm(k)} ${l}: ${bar[k]}` : `Take back ${nm(k)} level ${l}`;
      return `<div class="ctile ${bar[k] ? 'locked' : 'ok'} st-${T} ${cl.racial ? 'racial' : ''} ${on === k ? 'on' : ''}" role="button" tabindex="0" aria-pressed="${on === k}" aria-label="${esc(label)}" title="${esc(label)}" data-un="${k}" data-hold="${k}" ${cl.racial ? `style="--ct:${raceLight(c.race)}"` : ''}>
        ${cl.racial ? `<span class="ct-pic body"><canvas data-cbody="${k}"></canvas></span>` : `<i class="ct-pic" data-pic="class:${k}"></i>`}
        <span class="ct-lv">${bar[k] ? icon('lock') : ''}<small>Lv</small>${l}</span>
        <span class="ct-foot"><b>${esc(nm(k))}</b><small>${bar[k] ? 'another class needs it' : `${l} → ${l - 1}`}</small><i class="ct-bar"><i style="width:${((l - (bar[k] ? 0 : 1)) / cl.max) * 100}%"></i>${bar[k] ? '' : `<u style="left:${((l - 1) / cl.max) * 100}%;width:${100 / cl.max}%"></u>`}</i></span></div>`;
    };
    let info = `<p class="muted">Tap the class to take a level back from. Hold it to see what every level teaches.</p>`;
    if (on && bar[on]) info = `<h3>${esc(nm(on))} ${cur(on)}</h3><p class="warn">${esc(bar[on])}</p>`;
    else if (on) {
      const r = CH.unmakeOne(structuredClone(c), on), P = (x) => ABILITIES[x].kind === 'passive';
      info = `<h3>${esc(nm(on))} ${r.level} → ${r.level - 1}</h3>
        <p>${r.lost.length ? `${you ? 'You lose' : `${esc(c.name)} loses`} ${r.lost.map((x) => `the ${P(x) ? 'passive' : 'skill'} <span class="pn" data-skill="${x}">${esc(ABILITIES[x].name)}</span>`).join(' and ')}.` : 'This level taught no skill or passive, so none is lost.'} The level is given back, to put into any class open to ${you ? 'you' : 'them'}. ${r.level > 1 ? '' : `It is the only level in ${esc(nm(on))}, so the class goes; ${you ? 'you' : 'they'} can take it again whenever you like.`}</p>
        <div class="row"><button class="btn primary" data-read>Take back ${esc(nm(on))} ${r.level}</button><small class="muted">This uses up one page.</small></div>`;
    }
    const m = this.open('wide unmk', `<h2>Page of Unmaking</h2>
      <p>Choose one of ${esc(whose)} classes. Its latest level is unwritten and given back, to be chosen again. <b>${n} page${n > 1 ? 's' : ''}</b> left.</p>
      <div class="ctiles">${ids.map(tile).join('')}</div><div class="unmk-info">${info}</div>
      <div class="row"><button class="btn" data-back>${this._unmade ? 'Done' : 'Not now'}</button></div>`, { onClose: () => { this._unmade = 0; back(); }, scrollKey: 'unmk' });
    const done = () => { this._unmade = 0; this.close(true); back(); };
    this.classTiles(m, c, []);
    this.bind(m, '[data-back]', done);
    const pick = (k) => { this.quiet = true; this.openUnmakeOne(c, k); this.quiet = false; };
    this.bind(m, '[data-un]', (d) => pick(d.un));
    m.querySelectorAll('[data-un]').forEach((x) => x.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); pick(x.dataset.un); } }));
    this.bind(m, '[data-skill]', (d) => this.skillPop(d.skill, c));
    this.bind(m, '[data-read]', () => {
      const err = g.unmakeOne(c, on);
      if (err) { this.toast(err, 4000); return; }
      this._unmade = 1;
      this.toast(`${nm(on)} level ${g.lastUnmade.level} taken back: ${c.pendingLevels} level${c.pendingLevels > 1 ? 's' : ''} to choose.`, 4000);
      this.sel = you ? 'player' : Object.keys(S.companions).find((id) => S.companions[id] === c) || 'player';
      if (CH.invCount(S.inv, 'page_unmaking') && CH.totalLevel(c)) this.openUnmakeOne(c, on); else done();
    });
  }
  // The Codex of Rebirth (game/game.js rebirth): choose the race, then read it.
  confirmRebirth(c) {
    const g = this.g, you = c === g.S.player, L = CH.totalLevel(c);
    const back = () => { this.menuTab = 'char'; this.backToMenu(); };
    const no = g.rebirthErr(c);
    if (no) { this.toast(no, 4000); return back(); }
    const races = (OVERHAUL ? NEW_RACES : RACE_ORDER).filter((r) => RACES[r] && r !== c.race);
    const read = (r) => this.choice(`Read the Codex of Rebirth to ${you ? 'yourself' : c.name}? Once ${RACES[c.race].name.toLowerCase()}, ${you ? 'you are' : `${c.name} is`} born again ${/^[aeiou]/i.test(RACES[r].name) ? 'an' : 'a'} ${RACES[r].name.toLowerCase()}, body and all${L ? `, and all ${L} class levels (${CH.buildLabel(c)}) are unwritten to be chosen again, racial and job alike, as ${RACES[r].name.toLowerCase()} can take them` : ''}. ${you ? 'You keep' : 'They keep'} the character level; every attribute point spent comes back; crafts and spells studied from tomes stay. The Codex crumbles.`, [
      { label: `Become ${RACES[r].name}`, fn: () => { const err = g.rebirth(c, r); if (err) this.toast(err, 4000); else this.sel = you ? 'player' : Object.keys(g.S.companions).find((id) => g.S.companions[id] === c) || 'player'; back(); } },
      { label: 'Another race', fn: pick },
      { label: 'Not now', fn: back },
    ]);
    const pick = () => this.choice(`The Codex of Rebirth: which race will ${you ? 'you' : c.name} be born again as? (Now ${RACES[c.race].name}.)`, [...races.map((r) => ({ label: RACES[r].name, fn: () => read(r) })), { label: 'Not now', fn: back }]);
    pick();
  }
  // Your calling: which kind of job your racial abilities follow, and what it is made of.
  callingHTML(c) {
    const hasRacial = Object.entries(CLASSES).some(([k, cl]) => cl.racial && (c.classes[k] || cl.req?.some((r) => r.race?.includes(c.race))));
    const cal = CH.callingOf(c);
    if (!hasRacial || !cal) return '';
    const lv = CH.callingLevels(c);
    // the racial skills c holds that take a calling's form (a roll that landed on another holds that one, in one form)
    const mine = Object.keys(c.classes).filter((k) => CLASSES[k].racial).flatMap((k) => Object.entries(CLASSES[k].grants || {}).filter(([l]) => c.classes[k] >= +l).flatMap(([, ids]) => ids.map((i) => c.rolls?.[`${k}:${i}`] || i))).filter((id) => FORM_OF[id]);
    return `<p class="calling"><b>Calling: ${esc(CALLING_NAME[cal])}</b> <small>(${esc(CALLING_WHO[cal])}: ${lv[cal].map(([k, l]) => `${esc(CH.className(k, c))} ${l}`).join(', ')})</small><br>
      <small>The kind of job you have the most levels in. Your racial classes' abilities take its form${mine.length ? `: ${[...new Set(mine)].map((id) => `<span class="pn" data-skill="${CH.callingSwap(c, id)}">${esc(ABILITIES[CH.callingSwap(c, id)].name)}</span>`).join(', ')}` : ''}. Put more levels into another kind of job and they change shape.</small></p>`;
  }
  // The forms a racial ability takes, one per calling, for the skill window.
  formsHTML(id, c) {
    const base = ABILITIES[id]?.formOf || (FORM_OF[id] ? id : null);
    if (!base) return '';
    const mine = c ? CH.callingOf(c) : null;
    const row = CALLING_ORDER.map((k) => { const f = FORM_OF[base][k] || base; return `<span class="pn ${k === mine ? 'on' : ''}" data-skill="${f}">${esc(CALLING_NAME[k])}: ${esc(ABILITIES[f].name)}</span>`; });
    return `<p class="sp-forms"><small>A racial ability that takes the shape of your calling (the kind of job you have the most levels in)${mine ? `; yours is ${esc(CALLING_NAME[mine])}` : ''}:</small><br>${row.join(' · ')}</p>`;
  }
  // What sort of skill this is, in words.
  abilityKind(A) {
    if (A.kind === 'passive') return A.mods?.when ? 'Passive — works by itself while its condition holds' : 'Passive — always working, nothing to press';
    const t = A.tier ? `Tier ${A.tier} ${A.school === 'necro' ? 'necromancy' : A.school} spell` : '';
    const k = kindOf(A);
    return [t, t && A.kind === 'spell' ? '' : k].filter(Boolean).join(' · ');
  }
  // A skill's full explanation in a small window over whatever is open (creation, the sheet, battle).
  // Born Talent (a human's unique race passive, data/unique.js TALENTS): all eight, and which one this person has.
  talentsHTML(c) {
    const mine = new Map(c ? CH.talentsOf(c) : []), first = [...mine.keys()][0];
    return `<div class="sp-talents"><p><b>The eight talents</b>${mine.size ? ` <small class="muted">(${esc(c.name)}'s ${mine.size > 1 ? 'two are marked' : 'is marked: it was settled at birth and does not change'})</small>` : ''}</p>
      ${Object.entries(CH.TALENTS).map(([k, t]) => { const n = mine.get(k); return `<p class="${n ? 'pnow' : 'muted'}">${n ? '★ ' : ''}<b>${esc(t.name)}</b>${n > 1 ? ' <small>(grown)</small>' : n && k !== first ? ' <small>(your second)</small>' : ''}: ${esc(n ? CH.talentText([k, n]) : t.text)}</p>`; }).join('')}</div>`;
  }
  skillPop(id, c) {
    const A = ABILITIES[id];
    if (!A) return;
    this.popEl?.remove();
    const b = c && A.kind === 'passive' ? CH.passiveBreakdown(c).find((x) => x.id === id) : null;
    const when = A.mods?.when ? CH.PASSIVE_WHEN[A.mods.when]?.text : null;
    const p = el('div', 'skillpop');
    p.innerHTML = `<div class="sp-card"><button class="sp-x" data-x aria-label="Close">${icon('x')}</button>
      <h3>${icon(abilityIcon(A))} ${esc(A.name)}</h3><div class="sp-kind">${esc(this.abilityKind(A))}</div>
      ${abBody(id, c)}
      ${when ? `<p class="sp-when">Works only with ${esc(when)}.</p>` : ''}
      <div class="facts">${factsOf(id, c)}</div>
      ${c && CH.handsNeed(c, id) ? `<p class="poff">${esc(c.name)} cannot use it: ${esc(CH.handsNeed(c, id).replace(/^N/, 'n'))}.</p>` : b ? (b.active ? `<p class="pnow">For ${esc(c.name)} right now: ${esc(CH.passiveEffectText(b) || 'active')}</p>` : `<p class="poff">Off for ${esc(c.name)} right now: ${esc(b.why)}.</p>`) : ''}
      ${id === 'uq_human' ? this.talentsHTML(c) : ''}
      ${this.formsHTML(id, c)}
      ${A.unfinished ? '<p class="warn">Not usable yet.</p>' : ''}</div>`;
    p.addEventListener('click', (e) => {
      e.stopPropagation();
      const sk = e.target.closest('.sp-forms [data-skill]');
      if (sk && sk.dataset.skill !== id) { this.skillPop(sk.dataset.skill, c); return; }
      if (e.target === p || e.target.closest('[data-x]')) { p.remove(); this.popEl = null; }
    });
    this.root.appendChild(p);
    this.popEl = p;
  }
  // A class held down (rpg sheet, level-up, creation): what each of its levels teaches, marked where this character
  // stands, and what every level of it adds. c may be a character still being made ({ race, classes: {} }).
  classLevelsPop(id, c, st = null) {
    const cl = CLASSES[id];
    if (!cl) return;
    this.popEl?.remove();
    const real = !!c.name, have = c.classes?.[id] || 0, known = new Set(real ? CH.knownAbilities(c) : []);
    const sk = (f) => (ABILITIES[f] ? `<span class="pn${known.has(f) ? ' known' : ''}" data-skill="${f}">${esc(ABILITIES[f].name)}</span>${CH.handsNeed(c, f) ? ' <i class="muted">(no hands for it)</i>' : ''}` : '');
    const rolled = CH.rollsOn(c);
    const feat = CH.raceFeatureFor(real ? CH.featureRace(c) : c.race, id);
    const AB = { str: 'Str', dex: 'Dex', con: 'Con', int: 'Int', wis: 'Wis', cha: 'Cha' };
    const per = [`+${cl.hp || 6} HP`, cl.mp ? `+${cl.mp} MP` : '', `+${cl.sp ?? 1} SP`, `combat +${cl.bab ?? 0.4}`,
      ...Object.entries(CH.growthOf(cl, c)).map(([a, v]) => `${AB[a]} +${v}`), cl.caster ? `${cl.caster} casting +${cl.casterMult || 1}` : ''].filter(Boolean);
    const rows = [];
    for (let lv = 1; lv <= cl.max; lv++) {
      const got = (cl.grants?.[lv] || []).map((a) => this.slotHTML(c, id, a, real && lv <= have, known)).filter(Boolean);
      if (lv === 1 && feat && ABILITIES[feat]) got.push(`${sk(feat)} <i>(as ${esc(real ? CH.featureAs(c) : CH.featureAs({ race: c.race }))})</i>`);
      rows.push(`<li class="${lv <= have ? 'done' : lv === have + 1 ? 'next' : ''}"><b>${lv}</b><span>${got.join(', ') || '<i>no new skill</i>'}</span></li>`);
    }
    const cal = cl.racial && CH.callingOf(c), formed = cal && Object.values(cl.grants || {}).flat().some((a) => FORM_OF[a]);
    const p = el('div', 'skillpop');
    p.innerHTML = `<div class="sp-card"><button class="sp-x" data-x aria-label="Close">${icon('x')}</button>
      <div class="cl-head">${cl.racial ? '' : `<i class="ct-pic" data-pic="class:${id}"></i>`}<div><h3>${esc(classNameFor(cl, c))}</h3><p>${esc(classDescFor(cl, c))}</p></div></div>
      ${st?.reqs?.length ? `<ul class="cl-req">${st.reqs.map((r) => `<li class="${r.ok ? 'ok' : 'no'}">${esc(r.text)}${r.need ? ` (${r.have}/${r.need})` : ''}</li>`).join('')}</ul>` : ''}
      <div class="sp-kind">${cl.racial ? 'racial' : cl.tier} class · ${cl.max} levels${real ? ` · ${esc(c.name)} has ${have}${have >= cl.max ? ' (maxed)' : ''}` : ''}</div>
      <ol class="cl-levels">${rows.join('')}</ol>
      <p class="muted">Every level: ${per.join(', ')}. <small>(Combat: accuracy and ${CH.noHands(c) ? 'claw and bite damage' : 'weapon damage'}. Attributes rise a whole point each time their share adds up to one.)</small></p>
      ${formed ? `<p class="muted">Racial skills shown in their ${esc(CALLING_NAME[cal])} form.</p>` : ''}
      ${cl.tree ? '<p class="muted">Wherever three are named, you choose one of them when you take the level.</p>' : rolled ? `<p class="muted">Every skill and passive here is a roll: when you take the level, one of the three is yours, a third each, and kept.${CH.kinNote(c) ? ` ${esc(CH.kinNote(c))}` : ''}</p>` : ''}
      ${real && known.size ? '<p class="muted"><span class="pn known">Ticked</span>: already known.</p>' : ''}
      <p class="muted">Tap a skill to see what it does.</p></div>`;
    p.addEventListener('click', (e) => {
      e.stopPropagation();
      const s = e.target.closest('[data-skill]');
      if (s) { this.skillPop(s.dataset.skill, real ? c : undefined); return; }
      if (e.target === p || e.target.closest('[data-x]')) { p.remove(); this.popEl = null; }
    });
    this.root.appendChild(p);
    this.popEl = p;
    fillPictures(p);
  }
  abCard(id, c, b) {
    const A = ABILITIES[id];
    const cost = [A.mp ? A.mp + ' MP' : '', A.sp ? A.sp + ' SP' : ''].filter(Boolean).join(' · ');
    const hands = c && CH.handsNeed(c, id); // a body with no hands (character.js handsNeed)
    const state = hands ? `<div class="poff">Cannot use — ${esc(hands)}</div>` : b ? (b.active ? `<div class="pnow">Now: ${esc(CH.passiveEffectText(b) || 'active')}</div>` : `<div class="poff">Off — ${esc(b.why)}</div>`) : '';
    const cast = c && !hands && this.g.fieldCastable(c, id) ? `<button class="btn mini" data-cast="${id}">${icon('spark')} ${A.wyrmForm ? (c.dragonOut ? 'Fold it away' : 'Take the form') : 'Cast'}${cost ? ` (${cost})` : ''}</button>` : '';
    return `<div class="abcard ${hands || (b && !b.active) ? 'off' : ''}" data-skill="${id}"><b>${icon(abilityIcon(A))} ${esc(A.name)}</b><small>${esc(this.abilityKind(A))}</small>${abBody(id, c)}
      <div class="facts">${factsOf(id, c)}</div>${state}${cast}</div>`;
  }
  // The stats a monster in your service fights with (game.js monsterAlly), and what the points spent on it added.
  monsterStats(c, M, mu) {
    const G = CH.attrGain(c) || {};
    const gv = (k, unit = '') => (G[k] ? ` <span class="pbonus" title="From the attribute points you have spent on it, and its personality">(${G[k] > 0 ? '+' : ''}${G[k]}${unit})</span>` : '');
    const tr = mu.s.train?.hit || 0, dm = mu.s.dmg.map((x) => Math.round(x * (1 + tr))), pc = (x) => `${+(x * 100).toFixed(1)}%`;
    // (its MP is its kind's: what its spells and auras cost, and they cost the same whatever its attributes)
    return `<table class="stats pairs">
          <tr><td>HP</td><td>${Math.round(mu.hp)}/${mu.maxHp}${gv('maxHp')}</td><td>SP</td><td>${mu.maxSp}${gv('maxSp')}</td></tr>
          ${mu.maxMp ? `<tr><td>MP</td><td>${mu.maxMp}</td><td colspan="2"></td></tr>` : ''}
          <tr><td>Damage</td><td>${dm[0]}–${dm[1]} ${esc(M.dtype || 'blunt')}${gv('hit')}${tr ? ` <span class="pbonus" title="From the points you have spent on the attribute its blows use">(+${pc(tr)})</span>` : ''}</td><td>Magic def.</td><td>${Math.round(mu.s.mdef)}${gv('mdef')}</td></tr>
          <tr><td>Defence</td><td>${Math.round(mu.s.def)}${gv('def')}</td><td>Critical</td><td>${Math.round(mu.s.crit)}%${gv('crit', '%')}</td></tr>
          <tr><td>Accuracy</td><td>${Math.round(mu.s.acc)}${gv('acc')}</td><td>Evasion</td><td>${Math.round(mu.s.eva)}${gv('eva')}</td></tr>
          <tr><td title="How well its attacks stun, bleed and knock down">Technique</td><td>${Math.round(mu.s.patk)}${gv('patk')}</td><td title="Resistance to being stunned, poisoned, knocked down or bled">Fortitude</td><td>${Math.round(mu.s.fort)}${gv('fort')}</td></tr>
          <tr><td title="Terror and taunts: how hard its fear takes hold">Presence</td><td>${Math.round(mu.s.pres)}${gv('pres')}</td><td>Move / Speed</td><td>${mu.s.move} / ${Math.round(mu.s.speed)}${gv('speed')}</td></tr>
        </table>
        ${c.asIs ? `<div class="pbox"><b>${esc(c.name)} fights exactly as they are</b><div>They gain no experience, have no points to spend and wear none of your gear.</div></div>` : `<div class="pbox"><b>What an attribute point adds</b> <small>(each attribute counts in steps of two: its modifier, beside it on the left)</small>
          <div><b>Strength</b> damage and technique (or Dexterity, if that is the higher), and every point you spend makes its attacks deal ${pc(CH.TRAIN.str)} more damage (Dexterity ${pc(CH.TRAIN.dex)})</div>
          <div><b>Constitution</b> HP (one a point, and ${CH.totalLevel(c)} more each step: one per level), SP, defence, fortitude</div>
          <div><b>Dexterity</b> accuracy, evasion, critical chance, speed and SP</div>
          <div><b>Wisdom</b> magic defence</div>
          <div><b>Charisma</b> presence: the hold of its fear${CH.noHands(c) ? '' : ' (and damage and technique, in place of Strength, with an instrument in hand)'}</div>
          <div><b>Intelligence</b> nothing it uses${CH.noHands(c) ? '' : ' (but damage and technique, in place of Strength, with a staff in hand)'}</div></div>`}`;
  }
  // What the pieces c wears add beyond plain numbers (battle traits, immunities, powers, bonuses), each with the piece
  // it comes from, for the sheet's Battle traits (data/items.js mods).
  gearPerksHTML(c) {
    const out = [];
    for (const slot of CH.SLOTS) {
      const it = ITEMS[c.equip?.[slot]];
      if (!it) continue;
      const from = ` <small class="muted">(from ${esc(it.name)})</small>`;
      for (const r of CH.itemStats(it, this.saviorGrow()).filter((r) => r.wide && /^(Battle trait|Grants|Immune|Deathward|Endless|Ignores|On hit|Takes your will|Cursed|Grows|Feeds on|Added damage)/.test(r.label))) {
        out.push(`<div><b>${esc(r.label.replace(/^Battle trait: /, ''))}</b> ${esc(r.value)}${from}</div>`);
      }
      const M = it.mods || {};
      for (const [k, v, txt] of [['presPct', M.presPct, 'Presence'], ['atkPct', M.atkPct, 'damage'], ['mpPct', M.mpPct, 'Max MP'], ['natkPct', M.natkPct, 'Nature power']]) if (v) out.push(`<div><b>${v > 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)}% ${txt}</b>${from}</div>`);
    }
    return out.join('');
  }
  // What a monster in your service fights with (game.js monsterAlly): its kind's own attacks and battle traits, and what
  // its classes have taught it, as they teach anyone; a body with no hands cannot use what is done with something held.
  monsterKit(c, M) {
    const tr = [...new Set([...monsterTraits(c.monster, M), ...Object.keys(c.classes).flatMap((k) => CLASS_TRAITS[k] || [])])].filter((t) => TRAITS[t] && !(CH.noHands(c) && HAND_TRAITS.has(t)));
    // its kind's own attacks, what its classes taught it and its passives: in compartments (abShelf, drawn by the sheet)
    return `<h3>How it fights <small class="muted">(tap one for all of it)</small></h3>${M.desc ? `<p class="muted">${esc(M.desc)}</p>` : ''}<div data-abshelf></div>
      ${tr.length ? `<h3>Battle traits</h3><div class="traitlist">${tr.map((t) => `<div><b>${esc(TRAITS[t].name)}</b> ${esc(traitText(t, c))}</div>`).join('')}</div>` : ''}
      <h3>Classes <small class="muted">(hold one to see every level)</small></h3><p class="muted">Every level makes its own attacks stronger, and each class teaches it what it teaches anyone${CH.noHands(c) ? ' in a form of its own, for claws, teeth and hide (what needs a bow, a gun or a flask it cannot use, and that is marked)' : ''}. What its kind makes of each kind of training counts too: ${CH.raceFeatures(c).map((f) => esc(ABILITIES[f].name)).join(', ') || 'nothing yet'}.</p>
      <div class="classlist">${Object.entries(c.classes).map(([k, l]) => `<div class="ccard on" data-hold="${k}"><b>${esc(CH.className(k, c))} ${l}/${CLASSES[k].max}</b></div>`).join('')}</div>`;
  }
  // Out-of-battle casting: pick who receives it when it targets one ally.
  castFromSheet(c, id) {
    const A = ABILITIES[id], g = this.g;
    const done = (msg) => { if (msg) this.toast(msg, 4500); this.renderTab(); };
    if (A.teleport && g.tomb) return done(g.wardedWord(A));
    if (A.teleport) return this.teleportPicker(c, id);
    if ((A.target === 'ally' || A.target === 'any') && !A.allies) {
      const who = g.fieldTargets();
      if (who.length === 1) { done(g.castField(c, id, who[0])); return; }
      this.popEl?.remove();
      const p = el('div', 'skillpop');
      p.innerHTML = `<div class="sp-card"><button class="sp-x" data-x aria-label="Close">${icon('x')}</button><h3>${icon(abilityIcon(A))} ${esc(A.name)} — on whom?</h3>
        <div class="col">${who.map((t, i) => { const d = CH.derived(t); return `<button class="btn" data-t="${i}">${esc(t.name)} <small>HP ${Math.round(t.hp)}/${d.maxHp}${t.injured ? ' · injured' : ''}</small></button>`; }).join('')}</div></div>`;
      p.addEventListener('click', (e) => {
        e.stopPropagation();
        const bt = e.target.closest('[data-t]');
        if (bt) { p.remove(); this.popEl = null; done(g.castField(c, id, who[+bt.dataset.t])); return; }
        if (e.target === p || e.target.closest('[data-x]')) { p.remove(); this.popEl = null; }
      });
      this.root.appendChild(p); this.popEl = p;
      return;
    }
    done(g.castField(c, id, c));
  }
  // Teleportation: choose where to go among the places you have stood in (and your own house).
  teleportPicker(c, id) {
    const A = ABILITIES[id], g = this.g, dests = g.teleportDestinations();
    const km = (m) => (m >= 1000 ? (m / 1000).toFixed(1) + ' km' : m + ' m');
    this.popEl?.remove();
    const p = el('div', 'skillpop');
    p.innerHTML = `<div class="sp-card"><button class="sp-x" data-x aria-label="Close">${icon('x')}</button><h3>${icon(abilityIcon(A))} ${esc(A.name)} — where to?</h3>
      <p class="muted">${esc(c.name)} has ${Math.floor(c.mp)} MP; the spell costs ${A.mp} and 5 minutes. Everyone following you comes along; anyone you told to wait stays where they are.</p>
      ${dests.length ? `<div class="col">${dests.map((d, i) => `<button class="btn" data-d="${i}">${esc(d.name)} <small>${km(d.dist)} away</small></button>`).join('')}</div>`
        : '<p>You have not stood anywhere Teleportation can take you yet. A place counts once you have been there yourself; your own house always does.</p>'}</div>`;
    p.addEventListener('click', (e) => {
      e.stopPropagation();
      const bt = e.target.closest('[data-d]');
      if (bt) {
        p.remove(); this.popEl = null;
        const pos = g.player.body.pos, x0 = pos.x, z0 = pos.z;
        const msg = g.castField(c, id, c, { dest: dests[+bt.dataset.d].id });
        if (pos.x !== x0 || pos.z !== z0) { this.close(); this.toast(msg, 6000); } else { this.toast(msg, 4500); this.renderTab(); }
        return;
      }
      if (e.target === p || e.target.closest('[data-x]')) { p.remove(); this.popEl = null; }
    });
    this.root.appendChild(p); this.popEl = p;
  }
  takeLevel(c,cls) {
    const g=this.g, inv=g.S.inv;
    const title=CH.className(cls, c)+' '+((c.classes[cls]||0)+1);
    const before=CH.invCount(inv,'die_renewal') ? structuredClone(c) : null;
    const show=(r,picked=false)=>{
      if (!r) return;
      g.sfx('levelup');
      const wait = r.waiting.map((a) => `${ABILITIES[a].name} waits for tier ${ABILITIES[a].tier}`);
      const cal = r.calling ? ` Your calling is now ${CALLING_NAME[r.calling.to]} (was ${CALLING_NAME[r.calling.from]}): your racial abilities change form.` : '';
      const say = () => this.toast(`${c.name}: ${CH.className(cls, c)} ${r.level}${r.newAbilities.length ? ' — learned ' + r.newAbilities.map((a) => ABILITIES[a].name).join(', ') : ''}${wait.length ? ` (${wait.join(', ')})` : ''}${cal}`, cal ? 7000 : 5000);
      g.refreshPlayerModel();
      this.renderTab();
      if (picked || !r.rolls.length) return say();
      const n=CH.invCount(inv,'die_renewal');
      const again=before && n && CH.canReroll(r) ? ()=>{
        const result=CH.rerollLevel(c,before,cls,r,inv);
        if (result) show(result);
      } : null;
      this.rollPop(c,r.rolls,title,say,again,n);
    };
    // which dragon a new Wyrmling is to be (data/wyrm.js): six of them, each drawn as the dragon you would become
    const element=()=>{
      const p=el('div','skillpop rollpop');
      p.innerHTML=`<div class="sp-card roll-wrap"><button class="sp-x" data-x aria-label="Cancel">${icon('x')}</button>
        <h3>${esc(c.name)} · ${esc(title)}</h3>
        <p class="sp-kind">Which dragon ${c===g.S.player?'are you':`is ${esc(c.name)}`} to be? It decides the breath, the scales, the colours and what grows, and it is kept as a True Dragon.</p>
        <div class="wyrm-cards">${Object.entries(ELEMENTS).map(([id,E])=>`<button type="button" class="wyrm-card" data-el="${id}" style="--el:${hex(E.eye)};--el2:${hex(E.base)}">
          <canvas data-wyrm="${id}"></canvas><b>${esc(E.n)}</b><p>${esc(E.text)}</p><small>${esc(CH.ATTR_NAMES[E.g]||E.g)} grows more</small></button>`).join('')}</div>
        <div class="row"><button class="btn" data-x>Cancel</button></div></div>`;
      p.onclick=e=>{
        e.stopPropagation();
        const bt=e.target.closest('button');
        if (!bt || this.popEl!==p) return;
        p.remove(); this.popEl=null;
        if (bt.dataset.el && CH.pickElement(c,bt.dataset.el)) choose();
      };
      this.popEl?.remove();
      this.root.appendChild(p); this.popEl=p;
      p.querySelectorAll('[data-wyrm]').forEach((cv)=>{ const id=cv.dataset.wyrm; if (!addFace(cv,()=>humanoid(dragonLook(id,false)),`wyrm:${id}`,{big:true,body:true})) cv.remove(); });
    };
    // a Demigod's second Born Talent (data/unique.js): the other seven
    const talent=()=>{
      const p=el('div','skillpop rollpop'), have=CH.talentOf(c);
      p.innerHTML=`<div class="sp-card roll-wrap"><button class="sp-x" data-x aria-label="Cancel">${icon('x')}</button>
        <h3>${esc(c.name)} · ${esc(title)}</h3>
        <p class="sp-kind">A second gift. The first is ${esc(CH.TALENTS[have].name)}. Which is the other to be? It is kept for good.</p>
        <div class="roll-cards talent-cards">${Object.entries(CH.TALENTS).filter(([k])=>k!==have).map(([k,t])=>`<button type="button" class="roll-card" data-talent="${k}"><b>${esc(t.name)}</b><small>Born Talent</small><p>${esc(t.text)}</p></button>`).join('')}</div>
        <div class="row"><button class="btn" data-x>Cancel</button></div></div>`;
      p.onclick=e=>{
        e.stopPropagation();
        const bt=e.target.closest('button');
        if (!bt || this.popEl!==p) return;
        p.remove(); this.popEl=null;
        if (bt.dataset.talent && CH.pickTalent(c,bt.dataset.talent)) choose();
      };
      this.popEl?.remove();
      this.root.appendChild(p); this.popEl=p;
    };
    const choose=(picks={})=>{
      const plan=CH.pickLevel(c,cls,inv,picks);
      if (!plan) return show(CH.addClassLevel(c,cls));
      const {draft,rows,next}=plan, free=CH.choosesFree(cls);
      const p=el('div','skillpop rollpop');
      const card=id=>{
        const f=CH.slotForm(draft,cls,id), a=ABILITIES[f];
        return `<button type="button" class="roll-card" data-pick="${id}">${raceTag(f)}<b>${icon(abilityIcon(a))} ${esc(a.name)}</b><small>${esc(abMeta(f))}</small>${abBody(f,draft)}</button>`;
      };
      const selected=rows.filter(x=>picks[x.id]).map(x=>esc(ABILITIES[CH.slotForm(draft,cls,picks[x.id])].name));
      p.innerHTML=`<div class="sp-card roll-wrap"><button class="sp-x" data-x aria-label="Cancel">${icon('x')}</button>
        <h3>${esc(c.name)} · ${esc(title)}</h3>
        <p class="sp-kind">${free ? `${esc(CH.className(cls, c))} · Choose what this level teaches. Cancel to choose later.` : 'Seal of Choice · One seal covers this level. Cancel to keep it.'}</p>
        ${selected.length?'<p>Chosen · '+selected.join(', ')+'</p>':''}
        ${next?`<div class="roll-head">Choose ${selected.length+1} of ${rows.length}${forWhom(next.options)}</div>
          <div class="roll-cards">${next.options.map(card).join('')}</div>`:`<button class="btn primary" data-confirm>${free ? 'Keep' : 'Keep · Spend 1 seal'}</button>`}
        <div class="row">${selected.length?'<button class="btn" data-back>Back</button>':''}<button class="btn" data-x>Cancel</button></div></div>`;
      p.onclick=e=>{
        e.stopPropagation();
        const bt=e.target.closest('button');
        if (!bt || this.popEl!==p) return;
        p.remove(); this.popEl=null;
        if (bt.hasAttribute('data-x')) return;
        if (bt.hasAttribute('data-back')) return choose(Object.fromEntries(Object.entries(picks).slice(0,-1)));
        if (next) return choose({...picks,[next.id]:bt.dataset.pick});
        show(CH.pickLevel(c,cls,inv,picks,true),true);
      };
      this.popEl?.remove();
      this.root.appendChild(p); this.popEl=p;
    };
    if (CH.needsElement(c,cls)) element(); else if (CH.needsTalent(c,cls)) talent(); else choose();
  }
  // The dice of a level (data/rolls.js): the three each skill might have been, a light running over them that slows and
  // stops on the one rolled. Tap to skip to the end. then() runs when it is closed.
  rollPop(c, rolls, title, then, reroll = null, dice = 0) {
    this.popEl?.remove();
    const p = el('div', 'skillpop rollpop');
    const row = (r, i) => `<div class="roll-row"><div class="roll-head">${esc(CH.className(r.cls, c))}: ${esc(ABILITIES[CH.raceSwap(c, r.id)]?.kind === 'passive' ? 'a passive' : 'a skill')}</div><div class="roll-cards" data-row="${i}">${r.options.map((x) => {
      const f = CH.slotForm(c, r.cls, x), A = ABILITIES[f], gone = r.known.includes(x);
      return `<div class="roll-card${gone ? ' gone' : ''}" data-opt="${x}" data-skill="${f}">${raceTag(f)}<b>${icon(abilityIcon(A))} ${esc(A.name)}</b><small>${esc(abMeta(f))}</small>${abBody(f, c)}${gone ? '<i>already known</i>' : ''}</div>`;
    }).join('')}</div></div>`;
    p.innerHTML = `<div class="sp-card roll-wrap"><button class="sp-x" data-x aria-label="Close">${icon('x')}</button>
      <h3>${icon('star')} ${esc(c.name)}: ${esc(title)}</h3>
      <p class="sp-kind">${reroll && dice ? 'Reroll spends 1 Die of Renewal · '+dice+' left. Keep is free.' : 'Tap to reveal the result immediately.'}</p>${rolls.map(row).join('')}
      <div class="row"><button class="btn primary" data-x data-keep hidden>Keep</button>
        ${reroll ? '<button class="btn" data-reroll hidden>Reroll</button>' : ''}</div></div>`;
    const timers = [];
    const land = (i) => {
      const box = p.querySelector(`[data-row="${i}"]`);
      box.querySelectorAll('.roll-card').forEach((n) => n.classList.toggle('hit', n.dataset.opt === rolls[i].choice));
      box.querySelectorAll('.roll-card').forEach((n) => n.classList.toggle('lost', n.dataset.opt !== rolls[i].choice));
    };
    let done = false;
    const finish = () => { if (done) return; done = true; timers.forEach(clearTimeout); rolls.forEach((_, i) => land(i)); p.querySelectorAll('[data-keep], [data-reroll]').forEach(b => b.hidden = false); };
    // each row spins in turn: the light steps faster, then slower, and stops on the roll
    let t = 150;
    rolls.forEach((r, i) => {
      const cards = [...p.querySelectorAll(`[data-row="${i}"] .roll-card:not(.gone)`)];
      if (!cards.length) { land(i); return; }
      const end = Math.max(0, cards.findIndex((n) => n.dataset.opt === r.choice));
      const steps = cards.length > 1 ? cards.length * 3 + end : 0;
      for (let k = 0; k <= steps; k++) {
        const at = t + 60 * k + 4 * k * k;
        timers.push(setTimeout(() => { cards.forEach((n, j) => n.classList.toggle('lit', j === k % cards.length)); if (k === steps) { cards.forEach((n) => n.classList.remove('lit')); land(i); this.g.sfx?.('click'); } }, at));
      }
      t += 60 * steps + 4 * steps * steps + 350;
    });
    timers.push(setTimeout(finish, t));
    p.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target.closest('[data-x]') && done) { p.remove(); this.popEl = null; then?.(); return; }
      if (!done) { finish(); return; }
      if (reroll && this.popEl===p && e.target.closest('[data-reroll]')) return reroll();
      const s = e.target.closest('[data-skill]');
      if (s) this.skillPop(s.dataset.skill, c);
    });
    this.root.appendChild(p); this.popEl = p;
  }
  // One thing a class level teaches (data/rolls.js): what c rolled, or the three it will roll among. taken: c holds
  // that level. A level taken before rolls existed teaches the class's own skill; a story character learns that always.
  // A racial class's own skill shows in the form of c's calling (character.js slotForm).
  slotHTML(c, k, a, taken, known = null) {
    const cl = CLASSES[k], sk = (f) => (ABILITIES[f] ? `<span class="pn${known?.has(f) ? ' known' : ''}${ABILITIES[f].raceOf ? ' own-race' : ''}" data-skill="${f}">${esc(ABILITIES[f].name)}</span>` : '');
    const form = (x) => CH.slotForm(c, k, x);
    // (the class tree's slots are chosen for everyone, the story's people too: a slot there is no skill by itself, only its
    // three are, so it is never shown by its own name. What a class of the tree teaches outright is.)
    if (cl.tree ? !!ABILITIES[a] : !CH.rollsOn(c) || (taken && !CH.slotRolled(c, k, a))) return sk(form(a));
    const opts = CH.slotOptions(c, k, a); taken &&= CH.slotRolled(c, k, a);
    if (taken) { const pick = CH.slotPick(c, k, a); return `${sk(pick)} <i class="muted">(${!CH.choosesFree(k) ? 'rolled' : cl.tree && !c.picked?.[`${k}:${a}`] ? 'filled in' : 'chosen'}; the others were ${opts.map(form).filter((x) => x !== pick).slice(0, 2).map((x) => esc(ABILITIES[x]?.name || x)).join(' and ')})</i>`; }
    return opts.length > 1 ? `<span class="roll3">one of ${opts.map((x) => sk(form(x))).join(' · ')}</span>` : sk(form(opts[0]));
  }
  // A class as a picture tile (the owner's request): a job shows the weapon it is known by (render/classpic.js), a people's
  // own class shows the character in the body it gives them. The badge is the level a tap would take them to, the line at
  // the foot how far along the class is. s: its standing (character.js classStatus). view: only to look at.
  classCard(c, s, view) {
    const cl = CLASSES[s.id], T = cl.tree?.step, step = T || (cl.racial ? 'base' : cl.minTier || cl.tier !== 'base' ? 'adv' : 'base');
    const can = s.ok && !s.maxed && !view, next = Math.min(cl.max, s.cur + 1), name = classNameFor(cl, c);
    const learns = !s.maxed && (cl.grants?.[s.cur + 1] || []).length > 0;
    const state = s.maxed ? 'max' : can || (view && s.ok) ? 'ok' : 'locked';
    const label = s.maxed ? `${name}: mastered` : can ? `Take ${name} level ${next} of ${cl.max}` : `${name}: ${s.cur ? `level ${s.cur} of ${cl.max}` : 'not open yet'}`;
    return `<div class="ctile ${state} st-${step} ${cl.racial ? 'racial' : ''}" role="button" tabindex="0" aria-label="${esc(label)}" title="${esc(label)}" data-hold="${s.id}" ${can ? `data-lvl="${s.id}"` : `data-cinfo="${s.id}"`} ${cl.racial ? `style="--ct:${raceLight(c.race)}"` : ''}>
      ${cl.racial ? `<span class="ct-pic body"><canvas data-cbody="${s.id}"></canvas></span>` : `<i class="ct-pic" data-pic="class:${s.id}"></i>`}
      <span class="ct-lv">${s.maxed ? icon('crown') : can ? `<small>Lv</small>${next}` : s.cur ? `<small>Lv</small>${s.cur}` : icon('lock')}</span>
      <button class="ct-i" data-cinfo="${s.id}" aria-label="About ${esc(name)}">i</button>
      <span class="ct-foot"><b>${esc(name)}</b>${learns && can ? `<small>${icon('spark')} new ${this.newWhat(c, s.id, s.cur + 1)}</small>` : s.maxed ? '<small>mastered</small>' : ''}<i class="ct-bar"><i style="width:${Math.round((s.cur / cl.max) * 100)}%"></i>${can ? `<u style="left:${(s.cur / cl.max) * 100}%;width:${100 / cl.max}%"></u>` : ''}</i></span></div>`;
  }
  // What kind of thing a level teaches: a skill, a passive, or a choice between them.
  newWhat(c, k, lv) {
    const kinds = new Set(CLASSES[k].grants[lv].flatMap((a) => (ABILITIES[a] ? [a] : CH.slotOptions(c, k, a))).map((x) => (ABILITIES[x]?.kind === 'passive' ? 'passive' : 'skill')));
    return kinds.size > 1 ? 'skill or passive' : [...kinds][0] || 'skill';
  }
  // All of c's choices: its people's classes, then the jobs; what can be taken now before what cannot, and a word for
  // the paths not begun.
  classGroups(c, list, view) {
    const rank = (s) => (s.maxed ? 3 : !s.ok ? 2 : s.cur ? 0 : 1), seen = list.filter((s) => !s.hidden).map((s, i) => [s, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([s]) => s);
    const race = seen.filter((s) => CLASSES[s.id].racial), job = seen.filter((s) => !CLASSES[s.id].racial), n = list.length - seen.length;
    const part = (h, l) => (l.length ? `${race.length && job.length ? `<h4 class="ct-h">${h}</h4>` : ''}<div class="ctiles">${l.map((s) => this.classCard(c, s, view)).join('')}</div>` : '');
    return part(esc(RACES[CH.classRace(c)]?.name || 'Race'), race) + part('Jobs', job) + (n ? `<p class="muted ct-more">${n} more ${n > 1 ? 'classes lie' : 'class lies'} down paths ${esc(c.isPlayer || c === this.g.S?.player ? 'you have' : c.name + ' has')} not begun.</p>` : '');
  }
  // The tiles of root come alive: their pictures, the character's own body on the racial ones, a tap, a hold.
  classTiles(root, c, list) {
    list ||= [];
    fillPictures(root);
    root.querySelectorAll('[data-cbody]').forEach((cv) => {
      const id = cv.dataset.cbody;
      if (!addFace(cv, () => modelForChar(bodyWith(c, id)), `${c.id || 'pc'}:${id}:${c.element || ''}`, { big: true, body: true })) cv.remove();
    });
    const about = (id) => this.classLevelsPop(id, c, list?.find((s) => s.id === id));
    this.hold(root, '[data-hold]', (d) => about(d.hold));
    const act = (e) => {
      const n = e.target.closest('[data-cinfo], [data-lvl]');
      if (!n || !root.contains(n)) return;
      e.preventDefault(); e.stopPropagation();
      if (n.dataset.lvl) this.takeLevel(c, n.dataset.lvl); else about(n.dataset.cinfo);
    };
    root.addEventListener('click', act);
    root.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('button')) act(e); });
  }

  tab_inv(body) {
    this.selector(body);
    const g = this.g, S = g.S, c = this.charSel();
    const eq = el('div', 'equip');
    eq.innerHTML = `<h3>${esc(c.name)}'s equipment</h3>
      ${whoIs(c)==='gojo' ? `<div class="row">Outfit · ${c.preset==='gojo_shinjuku'?'Shinjuku':'Blindfold'} <button class="btn" data-guest-look>Wear ${c.preset==='gojo_shinjuku'?'blindfold uniform':'Shinjuku outfit'}</button></div>` : ''}
      ${whoIs(c)==='sukuna' && !CH.heianForm(c) ? `<div class="row">Outfit · ${c.preset==='sukuna_battle'?'Sleeveless wrap':'Cloaked'} <button class="btn" data-guest-look>${c.preset==='sukuna_battle'?'Put on cloak':'Remove cloak'}</button></div>` : ''}
      <div class="worn">${CH.SLOTS.map((s) => {
      // a picture of what is in each slot (render/gearpic.js), its name under it; an empty one shows faintly what goes there
      const it = ITEMS[c.equip[s]], both = s === 'off' && !it && ITEMS[c.equip.main]?.weapon?.two;
      return `<button class="wslot ${it ? '' : 'empty'}" data-slot="${s}" style="--rc:${it ? RARITY_COLOR[it.rarity || 'common'] : '#6a6280'}"><i class="ws-pic" data-pic="${it ? gearKey(it.id, c.look) : 'item:' + EMPTY_SLOT[s]}"></i><small>${CH.SLOT_NAMES[s]}</small><b>${it ? esc(it.name) : both ? 'Both hands full' : 'Empty'}</b></button>`;
    }).join('')}</div>${suitHTML(c)}
      <p class="muted">Carrying ${CH.invWeight(S.inv).toFixed(1)} / ${g.weightLimit()} (heavier slows you) · ${fmtCoins(S.coin)} · Disguise ${Math.round(CH.disguiseLevel(c) * 100)}%</p>
      <div class="row"><button class="btn" data-autoeq="one" ${g.dressable(c) ? '' : 'disabled'}>Auto-equip ${esc(c.isPlayer ? 'yourself' : c.name)}</button><button class="btn" data-autoeq="all">Auto-equip the party</button><button class="btn" data-autoset>Auto settings…</button></div>
      <div class="row"><button class="btn" data-strip="one" ${g.gearWorn([c]) ? '' : 'disabled'} title="Take off everything ${esc(c.isPlayer ? 'you wear' : c.name + ' wears')} and put it in your pack">Remove</button><button class="btn" data-strip="all" ${g.gearWorn(g.autoMembers('party')) ? '' : 'disabled'} title="Take off everything the whole party wears and put it in your pack">Remove all</button></div>`;
    body.appendChild(eq);
    // Remove: everything this character wears goes into the pack at once; Remove all (the whole party) asks first
    this.bind(eq, '[data-strip]', (d) => {
      if (d.strip === 'one') { this.stripDone(g.stripGear([c])); this.renderTab(); return; }
      this.stripAll(g.autoMembers('party'), 'the party', 'inv');
    });
    this.bind(eq,'[data-guest-look]',()=>{
      swapGuestOutfit(S,c);
      if(c===S.player) g.refreshPlayerModel();
      this.renderTab();
    });
    this.bind(eq, '[data-autoeq]', (d) => this.openAutoEquip(d.autoeq === 'one' ? [c] : g.autoChars()));
    this.bind(eq, '[data-autoset]', () => this.openAutoSettings('equip'));
    // tapping something worn shows its stats first (with Take off), rather than pulling it off at once
    this.bind(eq, '[data-slot]', (d) => { if (c.equip[d.slot]) this.itemDetail(c.equip[d.slot], c, d.slot); });
    this.packList(body, c);
  }
  // The pack in compartments: a tab for each kind of thing (with how many), the kind chosen split into its own groups
  // (swords, axes, bows…; clothing, light, medium and heavy armour; tomes by tier…), each folding shut; a search, a
  // sort, and filters for whoever's gear is shown (what they can put on, what would make them better: rpg/autogear.js
  // gearFor). Identical pieces are one line with how many. What you chose is kept while the game runs.
  packList(body, c) {
    const g = this.g, S = g.S, P = this.pack ||= { cat: 'all', q: '', sort: 'rarity', only: '', open: {} };
    // (with the gear in your own chests, which can be put on from here: rpg/homegear.js)
    const home = g.homeGear();
    const A = g.autoCfg(), gear = g.dressable(c) ? AG.gearFor(c, home.length ? g.gearPool(home) : S.inv, A) : new Map(), upAt = Math.max(0.5, A.equip.minGain);
    const who = c.isPlayer ? 'you' : c.name;
    const wrap = el('div', 'invlist');
    wrap.innerHTML = `<div class="row packbar"><input type="search" data-pq placeholder="Search the pack" value="${esc(P.q)}">
      <select data-psort>${[['rarity', 'Rarest first'], ['value', 'Most valuable first'], ['level', 'Highest level first'], ['name', 'By name'], ['newest', 'Newest first']].map(([k, n]) => `<option value="${k}" ${P.sort === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <select data-ponly>${[['', 'Everything'], ['usable', `What ${who === 'you' ? 'you' : who} can wear`], ['upgrades', `Better for ${who}`], ...(home.length ? [['home', 'In your chests'], ['carried', 'In your pack']] : []), ['locked', 'Locked'], ['unlocked', 'Not locked']].map(([k, n]) => `<option value="${k}" ${P.only === k ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
      <button class="btn mini" data-pfold="1">Fold all</button><button class="btn mini" data-pfold="0">Open all</button></div>
      <div data-pcats class="row packcats"></div><div data-pbody></div>`;
    body.appendChild(wrap);
    const RANK = { common: 0, fine: 1, rare: 2, legend: 3, divine: 4, world: 5 };
    // one line for each kind of piece (a garment in colours of its own is its own line)
    const lines = new Map();
    S.inv.forEach((s, ix) => {
      const it = ITEMS[s.id];
      if (!it) return;
      const k = s.col ? `${s.id}|${JSON.stringify(s.col)}` : s.id, L = lines.get(k);
      if (L) { L.n += s.n; L.last = ix; } else lines.set(k, { id: s.id, it, n: s.n, ix, last: ix, col: s.col, name: TL.isClothing(s.id) ? TL.garmentLabel(s.id, s.col) : it.name });
    });
    home.forEach((x, hx) => {
      const k = `${x.where}|${x.id}|${x.col ? JSON.stringify(x.col) : ''}`, L = lines.get(k);
      if (L) L.n += x.n; else lines.set(k, { id: x.id, it: ITEMS[x.id], n: x.n, home: x, hx, last: -1 - hx, col: x.col, name: TL.isClothing(x.id) ? TL.garmentLabel(x.id, x.col) : ITEMS[x.id].name });
    });
    if (!home.length && (P.only === 'home' || P.only === 'carried')) P.only = '';
    const keep = (L) => {
      if (P.q && !L.name.toLowerCase().includes(P.q.toLowerCase())) return false;
      const gf = gear.get(L.id);
      if (P.only === 'usable') return !!gf?.ok;
      if (P.only === 'upgrades') return !!gf?.ok && gf.gain >= upAt;
      if (P.only === 'home') return !!L.home;
      if (P.only === 'carried') return !L.home;
      if (P.only === 'locked') return g.isLocked(L.id);
      if (P.only === 'unlocked') return !g.isLocked(L.id);
      return true;
    };
    const sorter = {
      rarity: (a, b) => (RANK[b.it.rarity] || 0) - (RANK[a.it.rarity] || 0) || b.it.value - a.it.value,
      value: (a, b) => b.it.value - a.it.value, level: (a, b) => (b.it.lvl || 0) - (a.it.lvl || 0) || b.it.value - a.it.value,
      name: (a, b) => a.name.localeCompare(b.name), newest: (a, b) => b.last - a.last,
    };
    // a piece of equipment says on its card what it gives, how that compares with what is worn there now, and so whether
    // it is better or worse for whoever's gear is shown (the same measure as Auto-equip: rpg/autogear.js gearFor)
    const card = (L, gf) => {
      const worn = ITEMS[c.equip[gf.slot]] || null, { stats, note } = CH.cardStats(L.it, worn, this.saviorGrow(), c), same = worn?.id === L.id;
      const pct = (x) => (x < 9.95 ? x.toFixed(1) : String(Math.round(x))), whom = c.isPlayer ? 'you' : c.name;
      const k = !gf.ok ? 'no' : same || Math.abs(gf.gain) < 0.05 ? 'even' : gf.gain > 0 ? 'up' : 'down';
      const say = { no: `✕ ${gf.why || 'Cannot be put on now'}${gf.would > 0.05 ? `, then ▲ +${pct(gf.would)}%` : gf.would < -0.05 ? `, then ▼ −${pct(-gf.would)}%` : ''}`, even: same ? `= The same as ${c.isPlayer ? 'you wear' : c.name + ' wears'}` : `= About the same for ${whom}`, up: `▲ Better for ${whom} +${pct(gf.gain)}%`, down: `▼ Worse for ${whom} −${pct(-gf.gain)}%` }[k];
      const cl = (x) => (same || !x ? '' : x > 0 ? 'up' : 'down'), ar = (x) => (same || !x ? '' : x > 0 ? '▲' : '▼');
      const bits = stats.slice(0, 7).map((s) => `<i class="${s.lost ? 'down' : cl(s.cmp)}">${s.lost ? `▼ loses ${esc(s.name)}` : `${esc(s.name)} <b>${esc(s.value)}</b>${s.cmp && !same ? ` ${ar(s.cmp)}` : ''}`}</i>`);
      for (const n of same ? note.map((x) => ({ ...x, cmp: 0 })) : note) if (bits.length < 9) bits.push(`<i class="${cl(n.cmp)}">${n.lost ? '▼ loses ' : n.cmp ? '✦ ' : ''}${esc(n.name)}</i>`);
      // what it would cost them that the piece itself does not say (armour they are not trained in, a shield put down)
      const told = new Set(stats.filter((s) => s.cmp < 0).map((s) => s.name)), cost = gf.ok && !same ? CH.equipPreview(c, L.id, gf.slot === 'main' || gf.slot === 'off' && L.it.type === 'weapon' ? gf.slot : undefined).diffs.filter((x) => x.better < 0 && !told.has(x.label)).slice(0, 3) : [];
      const costs = cost.length ? `<span class="pk-cost">On ${esc(whom)}: ${cost.map((x) => `<i>▼ ${esc(x.label)} ${esc(x.from)} → ${esc(x.to)}</i>`).join(', ')}</span>` : '';
      return `<span class="pk-verdict ${k}">${esc(say)}</span><span class="pk-stats">${bits.join('')}</span>${costs}<span class="pk-worn">${worn ? (same ? '' : `Against <b style="color:${RARITY_COLOR[worn.rarity || 'common']}">${esc(worn.name)}</b>`) : `Nothing in that slot now`}</span>`;
    };
    const line = (L) => {
      const gf = gear.get(L.id);
      return `<button class="item ${gf ? 'gearcard' : ''}" data-item="${esc(L.id)}" ${L.home ? `data-hx="${L.hx}"` : `data-ix="${L.ix}"`} style="--rc:${RARITY_COLOR[L.it.rarity] || RARITY_COLOR.common}"><i class="pk-pic" data-pic="${esc(gearKey(L.id, dyed(L.col)))}">${L.n > 1 ? `<em>×${L.n}</em>` : ''}</i><b>${esc(L.name)}</b><small>${L.home ? `<i class="pk-home">${esc(L.home.where)}</i> · ` : ''}${g.isLocked(L.id) ? 'locked · ' : ''}${L.it.lvl > 1 ? `lv ${L.it.lvl} · ` : ''}${fmtCoins(L.it.value)}</small>${gf ? card(L, gf) : ''}</button>`;
    };
    let eye = null; // (the pictures not yet drawn, waiting for their lines to come on the screen)
    const draw = () => {
      const all = [...lines.values()].filter(keep).sort(sorter[P.sort] || sorter.rarity);
      const by = {};
      for (const L of all) (by[L.it.type] ||= []).push(L);
      const cats = PACK_CATS.filter(([t]) => by[t]);
      const pieces = (xs) => xs.reduce((a, L) => a + L.n, 0);
      if (P.cat !== 'all' && !by[P.cat] && !P.q && !P.only) P.cat = 'all';
      $('[data-pcats]', wrap).innerHTML = [`<button class="chip ${P.cat === 'all' ? 'on' : ''}" data-pcat="all">All <small>${pieces(all)}</small></button>`,
        ...cats.map(([t, n]) => `<button class="chip ${P.cat === t ? 'on' : ''}" data-pcat="${t}">${esc(n)} <small>${pieces(by[t])}</small></button>`)].join('');
      const grid = (xs) => `<div class="packgrid">${xs.map(line).join('')}</div>`;
      // a kind split into its groups, each folding shut (open unless you folded it)
      const groups = (t, xs) => {
        const sub = {};
        for (const L of xs) (sub[packSub(L.it)] ||= []).push(L);
        const keys = Object.keys(sub);
        if (keys.length < 2) return grid(xs);
        return keys.sort((a, b) => packSubOrder(t, a) - packSubOrder(t, b) || a.localeCompare(b)).map((k) => {
          const key = `${t}/${k}`, open = P.q || P.only || P.open[key] !== false;
          return `<details class="packsub" data-pkey="${esc(key)}" ${open ? 'open' : ''}><summary>${esc(k)} <small>${pieces(sub[k])}</small></summary>${grid(sub[k])}</details>`;
        }).join('');
      };
      let html;
      if (!all.length) html = `<p class="muted">${lines.size ? 'Nothing here matches.' : 'Your pack is empty.'}</p>`;
      else if (P.cat !== 'all') html = by[P.cat] ? groups(P.cat, by[P.cat]) : '<p class="muted">Nothing of this kind matches.</p>';
      else {
        // everything: each kind folds shut (shut unless you opened it, or you are searching or filtering)
        html = cats.map(([t, n]) => {
          const key = t, open = P.q || P.only || P.open[key] === true;
          const peek = by[t].slice(0, 6).map((L) => `<i class="pk-peek" data-pic="${esc(gearKey(L.id, dyed(L.col)))}" title="${esc(L.name)}"></i>`).join('') + (by[t].length > 6 ? '…' : '');
          return `<details class="packsec" data-pkey="${t}" ${open ? 'open' : ''}><summary><b>${esc(n)}</b> <small>${pieces(by[t])}</small><span class="pk-peeks">${peek}</span></summary>${groups(t, by[t])}</details>`;
        }).join('');
      }
      const pb = $('[data-pbody]', wrap);
      eye?.disconnect(); pb.innerHTML = html; eye = watchPictures(pb);
      pb.querySelectorAll('details[data-pkey]').forEach((d) => d.addEventListener('toggle', () => { P.open[d.dataset.pkey] = d.open; }));
      this.bind(pb, '[data-item]', (d) => (d.hx != null ? this.itemDetail(d.item, c, undefined, null, home[+d.hx]) : this.itemDetail(d.item, c, undefined, S.inv[+d.ix]?.id === d.item ? S.inv[+d.ix] : null)));
      this.bind($('[data-pcats]', wrap), '[data-pcat]', (d) => { P.cat = d.pcat; draw(); });
    };
    $('[data-pq]', wrap).addEventListener('input', (e) => { P.q = e.target.value; draw(); });
    $('[data-psort]', wrap).addEventListener('change', (e) => { P.sort = e.target.value; draw(); });
    $('[data-ponly]', wrap).addEventListener('change', (e) => { P.only = e.target.value; draw(); });
    this.bind(wrap, '[data-pfold]', (d) => { const shut = d.pfold === '1'; wrap.querySelectorAll('[data-pbody] details[data-pkey]').forEach((x) => { P.open[x.dataset.pkey] = !shut; }); draw(); });
    draw();
  }
  // Where each of a character's abilities came from, most levels first: the classes that taught it (racial ones in the
  // form of their calling), a tome or manual studied, the race, the gear worn, the personality.
  // A character's unique race passive on the sheet, and what it is doing now (data/unique.js uniqueState)
  uniqueHTML(c) {
    const id = !c.monster && CH.uqId(c.race), A = id && ABILITIES[id];
    if (!A) return '';
    const st = CH.uniqueState(c, this.g.S.coin || 0, (k) => ABILITIES[k]?.name || k);
    return `<p><b>Unique race passive:</b> <button class="chip skillchip pas" data-skill="${id}">${esc(A.name)}</button>${st ? ` <small>${esc(st)}</small>` : ''}</p>`;
  }
  abSources(c) {
    const m = new Map(), add = (id, k) => { const L = m.get(id) || []; if (!L.includes(k)) L.push(k); m.set(id, L); };
    for (const [k, l] of Object.entries(c.classes || {}).sort((a, b) => b[1] - a[1])) {
      const cl = CLASSES[k];
      for (const [lv, ids] of Object.entries(cl?.grants || {})) if (l >= +lv) for (const i of ids) add(CH.slotPick(c, k, i), CH.className(k, c));
    }
    for (const id of c.learned || []) add(CH.raceSwap(c, id), 'Tomes and manuals');
    for (const id of CH.raceFeatures(c)) add(id, `As ${CH.featureAs(c)}`);
    if (!c.monster && CH.uqId(c.race)) add(CH.uqId(c.race), 'Unique race passive');
    for (const id of CH.itemGrants(c)) add(id, 'From gear');
    for (const t of c.traits || []) add('pt_' + t, 'Personality');
    return m;
  }
  // A character's spells, skills and passives in compartments, as the pack is (packList): a tab for what each does (with
  // how many), the tab chosen split into groups by the class that taught it or by school and tier, each folding shut;
  // a search, a sort, and short lines (tap one for all of it) or the full cards. What you chose is kept while the game
  // runs. entries: [{ id, b: a passive's breakdown, own: its kind's own attack (a monster in your service) }].
  abShelf(host, c, entries, o = {}) {
    const P = this.shelf ||= { cat: 'all', q: '', by: 'class', sort: 'tier', view: 'list', open: {} };
    const src = this.abSources(c), ownName = o.ownName || 'Its own';
    const order = new Map([...Object.entries(c.classes || {}).sort((a, b) => b[1] - a[1]).map(([k], i) => [CH.className(k, c), i])]);
    const E = entries.filter((x) => ABILITIES[x.id]).map((x) => {
      const A = ABILITIES[x.id], from = x.own ? [ownName] : src.get(x.id) || ['Other'];
      return { ...x, A, role: abRole(A), school: abSchool(A), from, hands: !x.own && CH.handsNeed(c, x.id) };
    });
    const wrap = el('div', 'invlist abshelf');
    wrap.innerHTML = `<div class="row packbar"><input type="search" data-aq placeholder="Search spells and skills" value="${esc(P.q)}">
      <select data-aby>${[['class', 'Group by class'], ['school', 'Group by school']].map(([k, n]) => `<option value="${k}" ${P.by === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <select data-asort>${[['tier', 'Highest tier first'], ['name', 'By name'], ['cost', 'Cheapest first']].map(([k, n]) => `<option value="${k}" ${P.sort === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <select data-aview>${[['list', 'Short lines'], ['cards', 'Full cards']].map(([k, n]) => `<option value="${k}" ${P.view === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <button class="btn mini" data-afold="1">Fold all</button><button class="btn mini" data-afold="0">Open all</button></div>
      <div data-acats class="row packcats"></div><div data-abody></div>`;
    host.appendChild(wrap);
    const cost = (A) => (A.mp || 0) + (A.sp || 0);
    const sorter = { tier: (a, b) => (b.A.tier || 0) - (a.A.tier || 0) || a.A.name.localeCompare(b.A.name), name: (a, b) => a.A.name.localeCompare(b.A.name), cost: (a, b) => cost(a.A) - cost(b.A) || a.A.name.localeCompare(b.A.name) };
    const keep = (x) => !P.q || [x.A.name, x.A.desc || '', ...x.from, x.school].join(' ').toLowerCase().includes(P.q.toLowerCase());
    const subOf = (x) => (P.by === 'school' ? x.school : x.from[0]);
    const subRank = (k) => (P.by === 'school' ? 0 : order.has(k) ? order.get(k) : k === ownName ? -1 : 100 + ['Tomes and manuals', 'From gear', 'Personality', 'Other'].indexOf(k));
    const line = (x) => {
      const A = x.A, bits = [];
      if (A.kind === 'passive') bits.push(x.hands ? 'Cannot use' : x.b ? (x.b.active ? 'On' : 'Off') : 'Passive');
      else { bits.push(A.tier ? `Tier ${A.tier}` : AB_SHORT[A.kind] || 'Skill'); if (A.mp) bits.push(`${A.mp} MP`); if (A.sp) bits.push(`${A.sp} SP`); if (A.cd) bits.push(`cooldown ${A.cd}${A.cdRounds ? ' rounds' : ''}`); }
      if (x.hands && A.kind !== 'passive') bits.push('no hands for it');
      const other = P.by === 'school' ? x.from : x.from.slice(1);
      if (other.length) bits.push((P.by === 'school' ? '' : 'also ') + other.join(', '));
      const cast = !x.own && !x.hands && this.g.fieldCastable(c, x.id) ? `<button class="btn mini" data-cast="${x.id}">${icon('spark')} ${ABILITIES[x.id]?.wyrmForm ? (c.dragonOut ? 'Fold it away' : 'Take the form') : 'Cast'}</button>` : '';
      return `<div class="item abline ${x.hands || (x.b && !x.b.active) ? 'off' : ''}" data-skill="${x.id}" title="${esc(x.b && !x.b.active ? 'Off: ' + x.b.why : A.desc || '')}"><b>${icon(abilityIcon(A))} ${esc(A.name)}</b><small>${esc(bits.join(' · '))}</small>${cast}</div>`;
    };
    const grid = (xs) => (P.view === 'cards' ? `<div class="ablist">${xs.map((x) => this.abCard(x.id, x.own ? null : c, x.b)).join('')}</div>` : `<div class="packgrid">${xs.map(line).join('')}</div>`);
    const groups = (r, xs) => {
      const sub = {};
      for (const x of xs) (sub[subOf(x)] ||= []).push(x);
      const keys = Object.keys(sub);
      if (keys.length < 2) return grid(xs);
      return keys.sort((a, b) => subRank(a) - subRank(b) || a.localeCompare(b, undefined, { numeric: true })).map((k) => {
        const key = `${r}/${P.by}/${k}`, open = P.q || P.open[key] !== false;
        return `<details class="packsub" data-akey="${esc(key)}" ${open ? 'open' : ''}><summary>${esc(k)} <small>${sub[k].length}</small></summary>${grid(sub[k])}</details>`;
      }).join('');
    };
    const draw = () => {
      const all = E.filter(keep).sort(sorter[P.sort] || sorter.tier), by = {};
      for (const x of all) (by[x.role] ||= []).push(x);
      const cats = AB_ROLES.filter(([r]) => by[r]);
      if (P.cat !== 'all' && !by[P.cat] && !P.q) P.cat = 'all';
      // a search that finds nothing of the chosen kind shows what it does find, in every kind; clearing it goes back
      const cat = by[P.cat] ? P.cat : 'all';
      $('[data-acats]', wrap).innerHTML = [`<button class="chip ${cat === 'all' ? 'on' : ''}" data-acat="all">All <small>${all.length}</small></button>`,
        ...cats.map(([r, n]) => `<button class="chip ${cat === r ? 'on' : ''}" data-acat="${r}">${esc(n)} <small>${by[r].length}</small></button>`)].join('');
      let html;
      if (!all.length) html = `<p class="muted">${E.length ? 'Nothing here matches.' : 'None yet.'}</p>`;
      else if (cat !== 'all') html = groups(cat, by[cat]);
      else {
        html = cats.map(([r, n]) => {
          const open = P.q || P.open[r] === true;
          const peek = by[r].slice(0, 4).map((x) => x.A.name).join('; ') + (by[r].length > 4 ? '…' : '');
          return `<details class="packsec" data-akey="${r}" ${open ? 'open' : ''}><summary><b>${esc(n)}</b> <small>${by[r].length} · ${esc(peek)}</small></summary>${groups(r, by[r])}</details>`;
        }).join('');
      }
      const pb = $('[data-abody]', wrap);
      pb.innerHTML = html;
      pb.querySelectorAll('details[data-akey]').forEach((d) => d.addEventListener('toggle', () => { P.open[d.dataset.akey] = d.open; }));
      this.bind(pb, '[data-cast]', (dd) => this.castFromSheet(c, dd.cast));
      this.bind(pb, '[data-skill]', (dd) => this.skillPop(dd.skill, c));
      this.bind($('[data-acats]', wrap), '[data-acat]', (dd) => { P.cat = dd.acat; draw(); });
    };
    $('[data-aq]', wrap).addEventListener('input', (e) => { P.q = e.target.value; draw(); });
    $('[data-aby]', wrap).addEventListener('change', (e) => { P.by = e.target.value; draw(); });
    $('[data-asort]', wrap).addEventListener('change', (e) => { P.sort = e.target.value; draw(); });
    $('[data-aview]', wrap).addEventListener('change', (e) => { P.view = e.target.value; draw(); });
    this.bind(wrap, '[data-afold]', (dd) => { const shut = dd.afold === '1'; wrap.querySelectorAll('[data-abody] details[data-akey]').forEach((x) => { P.open[x.dataset.akey] = !shut; }); draw(); });
    draw();
    return wrap;
  }
  // One line for shop lists: every stat the item has (CH.itemStats), then what using it does; for goods with no
  // stats (materials, books, trade goods), what they are.
  itemDesc(it) {
    const p = CH.itemStats(it).map((r) => `${r.label} ${r.value}`);
    const t = this.teachesText(it);
    if (t) p.push(t);
    return p.length ? p.join(' · ') : it.desc || '';
  }
  // Where an item comes from and what it goes into, read off the recipes and the monsters' loot tables, and what a
  // tome's spell does.
  itemSources(it) {
    const id = it.id, out = [], nm = (x) => ITEMS[x]?.name || x;
    const STN = { forge: 'a forge', anvil: 'an anvil', alchemy: 'an alchemy table', kitchen: 'a kitchen', campfire: 'a campfire' };
    if (it.teaches) { const A = ABILITIES[it.teaches]; if (A) out.push(['Teaches', `${A.name}. ${A.desc || ''}`]); }
    for (const r of RECIPES.filter((x) => x.out === id)) out.push(['Made', `at ${STN[r.station] || r.station} from ${Object.entries(r.in).map(([k, n]) => `${n} ${nm(k)}`).join(' and ')}${r.n > 1 ? ` (makes ${r.n})` : ''}${r.coin ? ` and ${fmtCoins(r.coin)}` : ''} · ${CH.SKILLS[r.skill]} ${r.lvl}${r.cls ? ` · by a ${CLASSES[r.cls].name}` : ''}`]);
    const into = [...new Set(RECIPES.filter((x) => x.in[id]).map((x) => (x.out ? nm(x.out) : x.name.toLowerCase())))];
    if (into.length) out.push(['Used to make', into.join(', ')]);
    const by = [...new Set(Object.values(MONSTERS).filter((m) => m.loot?.some((l) => l[0] === id)).map((m) => m.name))];
    if (by.length) out.push(['Dropped by', by.slice(0, 6).join(', ') + (by.length > 6 ? ` and ${by.length - 6} more` : '')]);
    out.push(...gearSources(id, this.g.S ? dayOf(this.g.S.t) : 0));
    return out;
  }
  teachesText(it) { return it.teaches ? `Teaches ${ABILITIES[it.teaches]?.name} (tier ${ABILITIES[it.teaches]?.tier || '?'})` : ''; }
  // What World Savior has grown into (data/canon_items.js): its blows are the club's, kept on the save (game.js saviorLend).
  saviorHTML(c) {
    const blows = this.g.S.saviorBlows ?? c?.saviorBlows ?? 0, n = Math.min(SAVIOR.cap, blows), k = { saviorBlows: blows };
    return `<p class="muted">It has landed <b>${n}</b> of ${SAVIOR.cap} blows, in whoever's hands: every blow now deals <b>×${+saviorMul(k).toFixed(2)}</b>, and its Last Blow would deal <b>×${+saviorLastMul(k).toFixed(2)}</b>.</p>`;
  }
  // The item's full stats as a grid.
  // World Savior's numbers as it has grown (data/canon_items.js saviorMul; the club's count, game.js saviorSync)
  saviorGrow() { return saviorMul({ saviorBlows: this.g.S?.saviorBlows || 0 }); }
  startWeaponPop(st, arm) {
    const kit = NC.kitOf(st, arm), id = kit.equip.main, it = ITEMS[id];
    if (!it) return;
    const c = CH.newCharacter({ id: 'preview', isPlayer: true, name: st.name?.trim() || 'Traveller',
      race: st.race, sex: st.sex, attrs: st.attrs, cls: st.cls, rollSeed: 0,
      ...(st.first ? { picks: NC.picksOf(st) } : {}), ...(st.as ? asGuest(st.as) : {}) });
    const current = NC.kitOf(st).equip, selected = id === current.main;
    Object.assign(c.equip, current);
    if (selected) c.equip.main = null;
    const p = el('div', 'skillpop');
    p.innerHTML = `<div class="sp-card" role="dialog" aria-label="Weapon stats">
      <button class="sp-x" data-x aria-label="Close">${icon('x')}</button>
      <h3>${esc(it.name)}</h3>
      <p class="sp-kind">${selected ? 'Selected weapon · compared with an empty hand' : 'Compared with ' + esc(ITEMS[current.main]?.name || 'an empty hand')}</p>
      ${this.itemStatsHTML(it, { ...c, equip: kit.equip })}
      ${this.equipPreviewHTML(c, id)}</div>`;
    p.onclick = (e) => {
      e.stopPropagation();
      if (e.target === p || e.target.closest('[data-x]')) { p.remove(); this.popEl = null; }
    };
    this.popEl?.remove();
    this.root.appendChild(p);
    this.popEl = p;
  }
  itemStatsHTML(it, c = null) {
    const rows = CH.itemStats(it, this.saviorGrow(), c);
    return rows.length ? `<div class="istats">${rows.map((r) => `<div class="${r.wide ? 'wide' : ''}"><span>${esc(r.label)}</span><b>${esc(r.value)}</b></div>`).join('')}</div>` : '';
  }
  // The item beside the one worn in the slot it would go to: each stat with ▲ (this one is better) or ▼ (worse).
  itemCompareHTML(c, it) {
    const slot = CH.slotFor(it, c), worn = ITEMS[c.equip[slot]];
    if (!worn) return `${this.itemStatsHTML(it, c)}<p class="muted">${esc(c.name)} has nothing in the ${esc((CH.SLOT_NAMES[slot] || slot).toLowerCase())} slot now.</p>`;
    const rows = CH.compareItems(it, worn, this.saviorGrow(), c);
    const mark = (x) => (x === 1 ? ' ▲' : x === -1 ? ' ▼' : '');
    const cls = (x) => (x === 1 ? 'up' : x === -1 ? 'down' : '');
    return `<p class="cmp-cap">Compared with <b style="color:${RARITY_COLOR[worn.rarity || 'common']}">${esc(worn.name)}</b>, which ${esc(c.name)} has on now. <span class="up">▲ better</span> · <span class="down">▼ worse</span></p>
      <table class="icmp"><tr><th></th><th>This</th><th>Worn</th></tr>${rows.map((r) => `<tr><td>${esc(r.label)}</td><td class="${cls(r.cmp)}">${esc(r.value)}${mark(r.cmp)}</td><td>${esc(r.was)}</td></tr>`).join('')}</table>
      ${this.perkDiffHTML(rows)}`;
  }
  // The small perks one piece has and the other lacks (battle traits, immunities, powers it grants, bonuses), spelled
  // out under the comparison so nobody has to find them in the table.
  perkDiffHTML(rows) {
    const perk = (r) => r.wide && (/^(Battle trait|Grants|Immune|Deathward|Endless|Ignores|On hit|Life drain|Regeneration|MP regeneration|Counter|Presence bonus|Damage bonus)/.test(r.label));
    const gain = rows.filter((r) => perk(r) && r.was === '—'), lose = rows.filter((r) => perk(r) && r.value === '—');
    if (!gain.length && !lose.length) return '';
    return `<div class="perkdiff">${gain.map((r) => `<p class="up">▲ <b>${esc(r.label.replace(/^Battle trait: /, ''))}</b>: ${esc(r.value)}</p>`).join('')}${lose.map((r) => `<p class="down">▼ Lose <b>${esc(r.label.replace(/^Battle trait: /, ''))}</b>: ${esc(r.was)}</p>`).join('')}</div>`;
  }
  // Why auto-equip marks this piece better or worse for c (rpg/autogear.js explainGain): the same numbers as the ▲ in the pack.
  autoWhyHTML(c, id) {
    const g = this.g;
    if (!g.dressable(c)) return '';
    const ex = AG.explainGain(c, g.autoCfg(), id);
    if (!ex) return '';
    const who = c === g.S.player ? 'you' : c.name, sgn = (x) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(1)}%`;
    const parts = ex.parts.map((p) => `<li class="${p.pts > 0 ? 'up' : 'down'}">${esc(p.k === 'song' ? p.label[0].toUpperCase() + p.label.slice(1) : p.label)}: <b>${sgn(p.pts)}</b></li>`).join('');
    return `<div class="autowhy"><h4 class="ipv-h">Auto-equip's view: <span class="${ex.gain > 0 ? 'up' : ex.gain < 0 ? 'down' : ''}">${ex.gain > 0 ? '▲' : ex.gain < 0 ? '▼' : ''} ${sgn(ex.gain)}</span> for ${esc(who)} <small>(${esc(ex.profile)} profile, ${esc((CH.SLOT_NAMES[ex.slot] || ex.slot).toLowerCase())})</small></h4>
      ${parts ? `<ul>${parts}</ul>` : '<p class="muted">No difference to what it weighs.</p>'}<p class="muted"><small>What the profile weighs is set in Auto settings. A song trait counts only for someone with Bard levels.</small></p></div>`;
  }
  // What equipping it (or, when worn, taking it off) does to the character's sheet, before → after.
  equipPreviewHTML(c, id, slot) {
    const pv = CH.equipPreview(c, slot ? null : id, slot);
    const rep = pv.replaced.map((x) => ITEMS[x]?.name).filter(Boolean);
    const head = slot ? `${esc(c.name)}'s stats if taken off` : `${esc(c.name)}'s stats if equipped${rep.length ? ` <small>(in place of ${esc(rep.join(' and '))})</small>` : ''}`;
    const rows = pv.diffs.map((x) => `<div><span>${esc(x.label)}</span><b>${esc(x.from)} → <i class="${x.better > 0 ? 'up' : x.better < 0 ? 'down' : ''}">${esc(x.to)}</i></b></div>`).join('');
    const pd = (n) => (pv.passiveDesc?.[n] ? ` <small>${esc(pv.passiveDesc[n])}</small>` : '');
    const pas = [...pv.passivesOn.map((n) => `<p class="up">▲ Switches on: <b>${esc(n)}</b>${pd(n)}</p>`), ...pv.passivesOff.map((n) => `<p class="down">▼ Switches off: <b>${esc(n)}</b>${pd(n)}</p>`),
      ...(pv.traitsOn || []).map((t) => `<p class="up">▲ Gains battle trait <b>${esc(t.name)}</b>: ${esc(t.desc)}</p>`), ...(pv.traitsOff || []).map((t) => `<p class="down">▼ Loses battle trait <b>${esc(t.name)}</b>: ${esc(t.desc)}</p>`),
      ...(pv.immuneOn || []).length ? [`<p class="up">▲ Becomes immune to: ${esc(pv.immuneOn.join(', '))}</p>`] : [], ...(pv.immuneOff || []).length ? [`<p class="down">▼ No longer immune to: ${esc(pv.immuneOff.join(', '))}</p>`] : []].join('');
    const none = !rows && !pas;
    return `<h4 class="ipv-h">${head}</h4>${rows ? `<div class="idiff">${rows}</div>` : ''}${pas}${none ? '<p class="muted">No change to the character sheet.</p>' : ''}`;
  }
  // What holding it in the off hand would do (Two-Weapon Fighting): the follow-up blow, before → after
  offHandPreviewHTML(c, id) {
    const pv = CH.equipPreview(c, id, 'off'), rep = pv.replaced.map((x) => ITEMS[x]?.name).filter(Boolean);
    const rows = pv.diffs.map((x) => `<div><span>${esc(x.label)}</span><b>${esc(x.from)} → <i class="${x.better > 0 ? 'up' : x.better < 0 ? 'down' : ''}">${esc(x.to)}</i></b></div>`).join('');
    return `<h4 class="ipv-h">If held in the off hand${rep.length ? ` <small>(in place of ${esc(rep.join(' and '))})</small>` : ''}</h4>${rows ? `<div class="idiff">${rows}</div>` : '<p class="muted">No change to the character sheet.</p>'}
      <p class="muted">Every plain Attack then strikes again with it, and every hit of a weapon skill carries its added damage and on-hit effects.</p>`;
  }
  // The story's items with a choice in them (data/canon_items.js, game.js specialUse).
  specialItem(id, c) {
    const g = this.g, S = g.S, it = ITEMS[id], kind = it.use.special;
    const done = (err) => {
      if (err) { this.toast(err); this.itemDetail(id, c); return; }
      if (g.lastUseMsg) this.message(it.name, g.lastUseMsg, () => { this.menuTab = 'inv'; this.backToMenu(); });
      else { this.menuTab = 'inv'; this.backToMenu(); }
    };
    const notNow = { label: 'Not now', fn: () => this.itemDetail(id, c) };
    if (kind === 'seeds' || kind === 'rebirth') {
      const races = (OVERHAUL ? NEW_RACES : RACE_ORDER).filter((r) => RACES[r] && r !== c.race);
      return this.choice(`${kind === 'seeds' ? `Plant the Seeds of the World Tree in ${c.name}?` : `Burn the Incense of Rebirth for ${c.name}?`} Choose the race ${c.name} will become. Job levels stay; racial levels the new race cannot hold are unmade, to be chosen again. ${kind === 'seeds' ? 'The seeds are used up.' : 'It burns once.'}`,
        [...races.map((r) => ({ label: RACES[r].name, fn: () => done(g.specialUse(id, c, r)) })), notNow]);
    }
    if (kind === 'othersex') {
      return this.choice(`Give ${c === S.player ? 'yourself' : c.name} the Draught of the Other Self? ${c === S.player ? 'You' : c.name} will be ${c.sex === 'f' ? 'a man' : 'a woman'} from now on, the same in every other way. It cannot be undone except by another draught.`,
        [{ label: 'Drink it', fn: () => done(g.specialUse(id, c)) }, notNow]);
    }
    if (kind === 'caloric') {
      return this.choice('What will you ask the Caloric Stone for? It is used up either way.',
        [...CALORIC_ASKS.map((a, i) => ({ label: `${a.label}: ${a.give.map(([m, n]) => `${n} ${ITEMS[m].name}`).join(', ')}`, fn: () => done(g.specialUse(id, c, i)) })), notNow]);
    }
    if (kind === 'exchange') {
      const list = S.inv.filter((s) => exchangeable(ITEMS[s.id], s.id)).sort((a, b) => ITEMS[b.id].value - ITEMS[a.id].value).slice(0, 16);
      if (!list.length) { this.toast('Nothing you carry will go in: only things that were never alive.'); this.itemDetail(id, c); return; }
      return this.choice(`Which item goes into the box? It comes out as ${Math.round(EXCHANGE_RATE * 100)}% of its value in gold, wherever you are.`,
        [...list.map((s) => ({ label: `${ITEMS[s.id].name}${s.n > 1 ? ` (×${s.n})` : ''}: ${fmtCoins(Math.max(1, Math.floor(ITEMS[s.id].value * EXCHANGE_RATE)))}`, fn: () => done(g.specialUse(id, c, s.id)) })), notNow]);
    }
    return done(g.specialUse(id, c));
  }
  // slot: the item is worn there (tapped in the equipment slots), so the window offers to take it off.
  // entry: the particular one in the pack (a garment in its own colours), to put on or drop that one.
  // home: it is not in the pack but in one of your own chests (rpg/homegear.js): it can be put on from there
  itemDetail(id, c, slot, entry = null, home = null) {
    const g = this.g, S = g.S, it = ITEMS[id], eq = isEquip(it);
    g.saviorSync(c); // the previews below swing World Savior as it has grown
    const gname = TL.isClothing(id) ? TL.garmentLabel(id, slot ? CH.garmentCol(c, slot) : (entry || home)?.col) : it.name;
    const prob = eq && !slot ? CH.equipProblem(c, id) : null;
    const warn = eq && !slot ? CH.equipWarnings(c, id) : [];
    // a weapon for the off hand: offered to anyone trained in Two-Weapon Fighting (undefined: not offered at all)
    const offWhy = !slot && it.type === 'weapon' && CH.canDualWield(c) ? CH.equipProblem(c, id, 'off') || null : undefined;
    // an Alchemist's brew (data/items.js BREWS): held in the weapon hand and thrown as their attack (undefined: not offered)
    const brewWhy = !slot && !home && it.brew && it.type !== 'weapon' && CH.isBrewer(c) ? CH.equipProblem(c, id, 'main') || null : undefined;
    const acts = [];
    if (slot) {
      acts.push(`<button class="btn${it.cursed ? ' danger' : ''}" data-act="unequip">${it.cursed ? 'Take off (it breaks)' : 'Take off'}</button>`);
      // worn powers you use outside battle (data/canon_gear.js)
      if (rootOf(id) === 'ring_aog' && c === S.player) acts.push(`<button class="btn primary" data-act="ringgo">${this.g.tomb ? 'Use the ring (another floor, or out)' : 'Teleport to the Tomb'}</button>`);
      if (it.avarice) acts.push(`<button class="btn primary" data-act="pour" ${c.avarice ? '' : 'disabled'}>Generosity: give ${c.avarice || 0} stored XP</button>`);
    }
    else {
      if (eq) acts.push(`<button class="btn primary" data-act="equip" ${prob ? 'disabled' : ''}>Equip on ${esc(c.name)}</button>`);
      // Two-Weapon Fighting: a one-handed weapon can go in the off hand instead
      if (offWhy !== undefined) acts.push(`<button class="btn" data-act="equipoff" ${offWhy ? `disabled title="${esc(offWhy)}"` : ''}>Off hand</button>`);
      if (brewWhy !== undefined) acts.push(`<button class="btn primary" data-act="equipbrew" ${brewWhy ? `disabled title="${esc(brewWhy)}"` : ''}>Hold in ${c === S.player ? 'your' : esc(c.name) + '\'s'} weapon hand (brew)</button>`);
      if (home) { acts.push(`<button class="btn" data-act="lock">${g.isLocked(id) ? 'Unlock' : 'Lock'}</button>`); }
      else {
      // Ore-Fed Fur (Quagoa's unique race passive): eat ore to harden the fur (rpg/character.js eatOre)
      if (c.race === 'quagoa' && !c.monster && CH.oreTierOf(id) >= 0) acts.push(`<button class="btn" data-act="eat" title="${esc(CH.uniqueState(c))}">Eat (${c === S.player ? 'you' : esc(c.name)})</button>`);
      if (it.use?.field) acts.push(`<button class="btn" data-act="use">${it.use.special && it.use.special !== 'seeds' ? 'Use' : `Use on ${esc(c.name)}`}</button>`);
      if (it.remake) acts.push(`<button class="btn" data-act="remake">Look into it (${c === S.player ? 'you' : esc(c.name)})</button>`);
      if (it.type === 'book') acts.push(`<button class="btn" data-act="read">${it.teaches ? `Study (${esc(c.name)})` : it.respec || it.unlevel || it.rebirth ? `Read to ${c === S.player ? 'yourself' : esc(c.name)}` : 'Read'}</button>`);
      if (it.type !== 'quest') acts.push(`<button class="btn" data-act="lock">${g.isLocked(id) ? 'Unlock' : 'Lock'}</button>`);
      if (it.type !== 'quest') acts.push('<button class="btn danger" data-act="drop">Drop one</button>');
      }
    }
    const src = this.itemSources(it);
    const m = this.open('small', `<i class="id-pic" style="--rc:${RARITY_COLOR[it.rarity] || RARITY_COLOR.common}" data-pic="${esc(gearKey(id, slot ? c.look : dyed((entry || home)?.col)))}"></i><h2 style="color:${RARITY_COLOR[it.rarity] || RARITY_COLOR.common}">${esc(gname)}${slot ? ` <small>worn by ${esc(c.name)}</small>` : ''}</h2>
      ${it.grade ? `<p class="canon-tag">${it.canon ? 'From the story' : 'Invented'} · ${esc(it.grade)}${it.holder ? ` · held by ${esc(it.holder)}` : ''}${it.charges ? ` · ${CH.chargesLeft(c, id)} of ${it.charges} charges left` : ''}</p>` : ''}
      ${home ? `<p class="pk-home">${icon('bag')} It is ${esc(home.where)}. You can put it on from here.</p>` : ''}
      ${it.desc ? `<p class="idesc">${esc(it.desc)}</p>` : ''}
      ${it.savior ? this.saviorHTML(c) : ''}
      ${eq && !slot ? this.itemCompareHTML(c, it) : this.itemStatsHTML(it, c)}
      ${eq && !slot ? this.autoWhyHTML(c, id) : ''}
      ${src.length ? `<div class="isrc">${src.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>` : ''}
      ${it.wc === 'cloth' ? '<p class="muted">Cloth does not count as armour for Unarmoured Discipline.</p>' : ''}
      ${it.weapon ? `<p class="muted">These are the weapon's own numbers; they add to ${esc(c.name)}'s attributes and training. What ${esc(c.name)} would actually have is below.</p>` : ''}
      ${prob ? `<p class="warn">${esc(prob)}</p>` : ''}${warn.map((w) => `<p class="warn">${esc(w)}</p>`).join('')}
      ${eq ? this.equipPreviewHTML(c, id, slot) : ''}
      ${offWhy === null ? this.offHandPreviewHTML(c, id) : offWhy ? `<p class="muted">Off hand: ${esc(offWhy.toLowerCase())}.</p>` : ''}
      ${brewWhy === null ? this.equipPreviewHTML(c, id) : brewWhy ? `<p class="warn">${esc(brewWhy)}</p>` : ''}
      <p class="muted">Value ${fmtCoins(it.value)} · Weight ${it.weight || 0}</p>
      <div class="row">${acts.join('')}<button class="btn" data-back>Back</button></div>`, { onClose: () => this.backToMenu() });
    fillPictures(m);
    const back = () => { this.close(true); this.menuTab = 'inv'; this.backToMenu(); };
    this.bind(m, '[data-back]', back);
    this.bind(m, '[data-act]', (d) => {
      let err = null;
      if (d.act === 'read' && it.respec) { this.close(true); this.confirmUnmake(c); return; }
      if (d.act === 'read' && it.unlevel) { this.close(true); this.openUnmakeOne(c); return; }
      if (d.act === 'read' && it.rebirth) { this.close(true); this.confirmRebirth(c); return; }
      if (d.act === 'remake') { this.close(true); this.openMirror(c); return; }
      if (d.act === 'unequip' && it.cursed && !d.sure) { this.choice(`Take off the ${it.name}? It will break, and it is gone for good.`, [{ label: 'Break it off', fn: () => { CH.unequip(c, S.inv, slot); g.refreshPlayerModel(); g.journal(`The ${it.name} cracks apart as it comes off ${c === S.player ? 'your' : c.name + '\'s'} head.`); back(); } }, { label: 'Leave it on', fn: () => this.itemDetail(id, c, slot) }]); return; }
      if (d.act === 'unequip') { CH.unequip(c, S.inv, slot); g.refreshPlayerModel(); }
      if (d.act === 'ringgo') { err = g.ringCheck(c); if (!err) { this.close(true); g.ringChoose(c); return; } }
      if (d.act === 'pour') { this.choice('Pour the stored experience into whom?', [...g.partyChars().map((p) => ({ label: p.name, fn: () => { const e = g.pourAvarice(c, p); if (e) this.toast(e); back(); } })), { label: 'Nobody yet', fn: () => this.itemDetail(id, c, slot) }]); return; }
      // (out of its chest and straight on; back in it if it cannot be)
      const got = home && (d.act === 'equip' || d.act === 'equipoff') ? g.takeHome(id, home) : null;
      if (d.act === 'equip') { err = CH.equipItem(c, S.inv, id, undefined, got ? got.entry : entry); if (!err) g.redressed?.(c); g.refreshPlayerModel(); }
      if (d.act === 'equipoff') { err = CH.equipItem(c, S.inv, id, 'off', got ? got.entry : null); g.refreshPlayerModel(); }
      if (err && got) got.back();
      if (d.act === 'equipbrew') { err = CH.equipItem(c, S.inv, id, 'main', entry); g.refreshPlayerModel(); }
      if (d.act === 'use' && it.use?.special) { this.close(true); this.specialItem(id, c); return; }
      if (d.act === 'use') err = g.useItem(id, c);
      if (d.act === 'read') err = g.readBook(id, c);
      if (d.act === 'eat') { err = CH.eatOre(c, S.inv, id); if (!err) { this.toast(`${c === S.player ? 'You crunch' : c.name + ' crunches'} the ${it.name.toLowerCase()} down. ${CH.uniqueState(c)}`); if (CH.invCount(S.inv, id)) this.itemDetail(id, c, slot); else back(); return; } }
      if (d.act === 'drop') CH.invTake(S.inv, id, entry);
      if (d.act === 'lock') { this.toast(g.toggleLock(id) ? `${it.name} is locked: auto-sell, combining and folding leave it alone.` : `${it.name} is unlocked.`); this.itemDetail(id, c, slot, entry, home); return; }
      if (err) this.toast(err); else if (d.act !== 'read' || ITEMS[id].teaches) back();
    });
  }

  tab_party(body) {
    const g = this.g, S = g.S;
    const ids = ['player', ...S.party];
    const C = g.coop, group = C?.online && C.party.p;
    // in a party of players it is one list: you and yours, then each of the others and who is with them
    const size = group ? C.party.size() : { n: ids.length, cap: g.maxParty() + 1 }, left = size.cap - size.n;
    body.innerHTML = `<h3>${group ? 'Your party' : C?.online ? 'Your character and companions' : 'Party'} (${group ? `${size.n} of ${size.cap}` : `${size.n}/${size.cap}`})</h3>
      ${group ? `<p class="muted pt-room">${group.members.length} players and those with them. ${left > 0 ? `Room for ${left} more.` : 'The party is full.'}</p>` : ''}${this.autoBtns('party', group ? 'you and your companions' : 'the party')}`;
    const list = el('div', 'partylist');
    // Rimuru and Frieren, once they travel with you for good, can join your guild or lair (Game.guestJoin)
    const homes = [S.guild && 'guild', LR.holds(S) && 'lair'].filter(Boolean);
    const guestJoin = (id) => {
      const n = S.npcs[id];
      if (!(['rimuru', 'frieren', 'trap_trick'].includes(id) || n?.roamer) || !n || n.guildNPC || !homes.length) return '';
      if (id === 'hellsing' && (n.trust || 0) < 60) return ''; // (he has to know you first: game/hunter.js)
      if (S.companions[id]?.thrall) return ''; // (under your control: they join nothing)
      return homes.map((w) => { const err = g.guestJoinErr(id, w); return `<button class="btn" data-gjoin="${id}|${w}" ${err ? `disabled title="${esc(err)}"` : ''}>Join your ${w}</button>`; }).join('')
        + (n.until ? `<small class="muted">Only with you for three days: she can join your ${homes.join(' or ')} once she joins your party for good.</small>` : '');
    };
    // each one a card: their face, their health, what you do most; the rest under More
    const more = (id) => {
      const c = S.companions[id];
      return `<div class="stp-h">${icon('user')} ${esc(c.name)}</div>${c.waitAt ? `<p class="muted">Waiting at ${esc(c.waitAt.place)}${this.nearComp(id) ? '' : ' — go to them to bring them along'}</p>` : ''}
        <div class="pm-more">${c.waitAt ? (this.nearComp(id) ? `<button class="btn" data-follow="${id}">Follow me</button>` : '') : `<button class="btn" data-wait="${id}">Wait here</button>${g.canSendHome() ? `<button class="btn" data-home="${id}">Go home</button>` : ''}`}
        ${guestJoin(id)}<button class="btn danger" data-dis="${id}">${S.companions[id]?.mission ? 'Send home (the work is left undone)' : S.companions[id]?.thrall ? 'Let go (their mind is their own again)' : S.npcs[id]?.guildNPC ? (S.npcs[id].lairNPC ? 'Send to the lair' : 'Send to the guild') : 'Dismiss'}</button></div>`;
    };
    list.innerHTML = ids.map((id) => {
      const c = id === 'player' ? S.player : S.companions[id];
      const d = CH.derived(c);
      const tags = id === 'player' ? (group ? `<em>${icon('users')} you${C.party.leader ? ', leading the party' : ''}</em>` : '') : `${c.waitAt ? `<em>${icon('clock')} waiting at ${esc(c.waitAt.place)}</em>` : ''}${S.hires[id] ? `<em>${icon('coin')} ${fmtCoins(S.hires[id].wage)}/day</em>` : ''}${S.npcs[id]?.romance ? `<em class="rom">${icon('heart')} ${esc(ROMANCE_STAGE[S.npcs[id].romance])}</em>` : ''}`;
      return `<div class="pmem" data-pmem="${id}"><span class="pface"><canvas></canvas><b>${esc((c.name || '?')[0])}</b></span>
        <div class="pm-main"><b>${esc(c.name)}</b> <small>${esc(RACES[c.race].name)} · ${esc(CH.buildLabel(c))} · Lv ${CH.totalLevel(c)}${c.pendingLevels ? ' · <span class="hl">★ level up</span>' : ''}</small>
          <div class="bar hp"><i style="width:${pct(c.hp, d.maxHp)}"></i><span>${Math.round(c.hp)}/${d.maxHp}</span></div>${tags ? `<div class="patt">${tags}</div>` : ''}</div>
        <div class="pm-acts">${id === 'player' ? (g.dressable(c) ? '<button class="btn mini" data-aeone="player">Auto-equip</button>' : '') : `<button class="btn mini" data-view="${id}">${icon('user')} Character</button><button class="btn mini" data-eq="${id}">${icon('bag')} Equipment</button>${g.dressable(c) ? `<button class="btn mini" data-aeone="${id}">Auto-equip</button>` : ''}
          <button class="btn mini tog ${c.tactic === 'manual' ? 'on' : ''}" data-tac="${id}" title="In battle">${icon('sword')} ${c.tactic === 'manual' ? 'You command' : 'Acts alone'}</button><button class="btn mini" data-more="${id}">More…</button>`}</div></div>`;
    }).join('');
    // the other players of your party, and those with them: how they are, as their own games say (they are theirs to look after)
    const mates = group ? C.party.mates() : [];
    list.insertAdjacentHTML('beforeend', mates.map((m) => m.chars.map((x, i) => {
      const c = x.c, plr = x.id === 'player', what = c ? `${c.monster ? 'Monster' : `${esc(RACES[c.race]?.name || '')} · ${esc(CH.buildLabel(c))}`} · ` : '';
      return `<div class="pmem mate${plr ? ' plr' : ''}" data-mate="${esc(m.key)}|${i}"><span class="pface"><canvas></canvas><b>${esc((x.name || '?')[0])}</b></span>
        <div class="pm-main"><b>${esc(x.name)}</b> <small>${what}Lv ${x.lvl}</small>
          <div class="bar hp"><i style="width:${pct(x.hp, x.max)}"></i><span>${x.hp}/${x.max}</span></div>
          <div class="patt"><em>${icon('users')} ${plr ? `${esc(m.name)}${m.leader ? ', leading the party' : ''}${m.mode === 'battle' ? ' · in a fight' : ''}` : `with ${esc(m.chars[0].name)}`}</em></div></div>
        <div class="pm-acts">${plr ? `<button class="btn mini" data-matelook="${esc(m.key)}">${icon('user')} Look at them</button>` : ''}</div></div>`;
    }).join('')).join(''));
    body.appendChild(list);
    if (C?.online) {
      if (!group) body.appendChild(el('p', 'muted', 'You are not in a party with another player. Walk up to one and press E (or tap them) to invite them, or to ask to join theirs.'));
      const row = el('div', 'row', '<button class="btn small" data-online-party>Open co-op panel</button>');
      body.appendChild(row);
      this.bind(row, '[data-online-party]', () => this.openCoopPanel());
      this.bind(list, '[data-matelook]', (d) => this.coopInspect(d.matelook));
    }
    let fk = 0;
    list.querySelectorAll('[data-pmem]').forEach((t) => { const id = t.dataset.pmem, c = id === 'player' ? S.player : S.companions[id], cv = t.querySelector('canvas'); if (fk++ < 8 && addFace(cv, () => modelForChar(c), id + ':' + (c.preset || '') + ':' + !!CH.heianForm(c))) t.classList.add('lit'); else cv.remove(); });
    list.querySelectorAll('[data-mate]').forEach((t) => { const [k, i] = t.dataset.mate.split('|'), c = mates.find((m) => m.key === k)?.chars[+i]?.c, cv = t.querySelector('canvas'); if (c && fk++ < 10 && addFace(cv, () => modelForChar(c), k + ':' + i)) t.classList.add('lit'); else cv.remove(); });
    const acts = (root, done = () => {}) => {
      this.bind(root, '[data-dis]', (d) => { done(); g.dismiss(d.dis); if (S.npcs[d.dis]?.guildNPC && S.made?.[d.dis]?.job === 'fighter') S.made[d.dis].job = null; this.sel = 'player'; this.renderTab(); });
      this.bind(root, '[data-wait]', (d) => { done(); g.companionWait(d.wait, 'here'); this.renderTab(); });
      this.bind(root, '[data-home]', (d) => { done(); g.companionWait(d.home, 'home'); this.renderTab(); });
      this.bind(root, '[data-follow]', (d) => { done(); g.companionFollow(d.follow); this.renderTab(); });
      this.bind(root, '[data-gjoin]', (d) => {
        done();
        const [id, w] = d.gjoin.split('|'), name = S.companions[id]?.name || id, back = () => { this.menuTab = 'party'; this.backToMenu(); };
        const go = (stay) => { const err = g.guestJoin(id, w, stay); if (err) this.toast(err); else this.toast(`${name} is one of your ${w === 'lair' ? 'lair' : 'guild'} now.`); back(); };
        this.choice(`${name} joins your ${w}, and lives there from now on. Keep ${name} with you for now, or send them there?`, [
          { label: 'Keep them with me', fn: () => go(true) },
          { label: `Send them to the ${w} now`, fn: () => go(false) },
          { label: 'Not now', fn: back },
        ]);
      });
    };
    this.bind(list, '[data-view]', (d) => { this.sel = d.view; this.menuTab = 'char'; this.renderTab(); this.markTab(); });
    this.bind(list, '[data-eq]', (d) => { this.sel = d.eq; this.menuTab = 'inv'; this.renderTab(); this.markTab(); });
    this.bind(list, '[data-tac]', (d) => { const c = S.companions[d.tac]; c.tactic = c.tactic === 'manual' ? 'auto' : 'manual'; this.renderTab(); });
    this.bind(list, '[data-more]', (d, n) => { const pop = this.statPop(n, more(d.more), 'fate'); acts(pop, () => pop.remove()); });
    this.bindAuto(body, 'party', 'the party');
    const guildNPCs = (S.guild?.members || []).filter((id) => !S.party.includes(id) && S.npcs[id]?.alive);
    if (guildNPCs.length) body.appendChild(el('p', 'muted', `Guild members waiting at your base: ${guildNPCs.map((id) => esc(S.companions[id].name)).join(', ')}. Talk to them there to bring them along.`));
    body.appendChild(el('p', 'muted', 'Hire sellswords at the inns of E-Rantel, or earn the friendship of adventurers. Companions share experience and fight under your command in battle.'));
  }

  nearComp(id) { const c = this.g.S.companions[id], p = this.g.player.body.pos; return c?.waitAt && Math.hypot(c.waitAt.x - p.x, c.waitAt.z - p.z) < 14; }
  tab_quests(body) {
    const g = this.g, S = g.S, ctx = g.questCtx();
    const where = new Map(questTargets(g).map((t) => [t.q, t]));
    body.innerHTML = `<h3>Adventurer rank: ${esc(Q.rankName(S.rank))}${S.rank !== 'none' ? ` · ${S.rankPts} merit points` : ''}</h3>
      ${S.quests.length ? S.quests.map((q) => `<div class="qcard qfold ${Q.questReady(q, ctx) ? 'ready' : ''} ${this.qOpen?.[q.id] ? 'open' : ''}" data-qid="${esc(q.id)}"><b data-qfold="${esc(q.id)}">${esc(q.title)} <i class="qchev" title="Tap to read the request"></i></b><small>${q.giver === 'guild' ? 'Adventurers\' Guild' : esc(q.giverName || S.npcs[q.giver]?.name || '')}${q.deadline ? ` · <span class="${!Q.questReady(q, ctx) && DU.daysLeft(q, S.t) <= 1 ? 'warn' : ''}">${esc(DU.dueText(q, S.t, Q.questReady(q, ctx)))}</span>` : ''}</small>
        <p class="qdesc">${esc(q.desc)}</p>${q.kind === 'hunt' ? `<p class="muted"><small>${q.hs ? '' : `${esc(KT.tierName(KT.tierOf(q)))}${q.tier ? '' : ' rank'} · `}${esc(KT.levelText(q))}</small></p>` : ''}<p class="hl">${esc(Q.questProgressText(q, ctx))}${Q.questReady(q, ctx) ? ' — ready to report' : ''}</p>${(() => { const t = where.get(q); return t?.what ? `<p class="qwhere"><span class="qn" style="background:${t.col}">${t.n}</span>${esc(t.what)}${t.x != null ? ` — ${howFar(t)}` : ''}.</p>` : ''; })()}
        ${q.race && S.teams[q.race.team] ? `<p class="warn">Racing ${esc(RV.nameIn(S.teams[q.race.team]))}: they mean to report by ${fmtDate(q.race.until)}, ${fmtClock(q.race.until)}. Whoever reports first is paid.</p>` : ''}
        ${DU.failCost(S, q) ? `<p class="muted qcost"><small>If it fails${q.deadline ? ' or is late' : ''}: ${esc(DU.failCost(S, q))}</small></p>` : ''}
        ${q.kind === 'saga' ? '' : `<button class="btn mini danger qab" data-ab="${q.id}">Abandon</button>`}</div>`).join('') : '<p class="muted">No active quests. The Adventurers\' Guild in E-Rantel posts requests every morning; people may ask you for help too.</p>'}
      ${(() => { // co-op: the wanted players you hunt (game/coopwanted.js)
        const hs = questTargets(g).filter((t) => String(t.q.id).startsWith('hunt_'));
        return hs.map((t) => `<div class="qcard wanted"><b>${esc(t.title)}</b><small>A wanted player's poster, from the Guild's board</small><p>Bring them in (beat them in a town) or kill them (beat them anywhere else), and the town pays you.</p><p class="qwhere"><span class="qn" style="background:${t.col}">${t.n}</span> ${esc(t.what)}${t.x != null ? ` (${esc(howFar(t))})` : ''}</p><button class="btn danger" data-hdrop="${esc(t.q.id.slice(5))}">Give up</button></div>`).join('');
      })()}
      <p class="muted">Completed: ${S.questsDone.length}</p>`;
    this.bind(body, '[data-qfold]', (d, n) => { const O = (this.qOpen ||= {}); O[d.qfold] = !O[d.qfold]; n.closest('.qcard').classList.toggle('open', O[d.qfold]); });
    this.bind(body, '[data-ab]', (d) => { const q = S.quests.find((x) => x.id === d.ab); if (q) g.failQuest(q, 'Abandoned.'); this.renderTab(); });
    this.bind(body, '[data-hdrop]', (d) => { g.coop?.wanted?.drop(d.hdrop); this.renderTab(); });
  }
  tab_journal(body) {
    const S = this.g.S;
    // how far this game has come (game/completion.js): a ring, and a bar for each part (a tap: what is done, left
    // and missed)
    const C = completion(S, { plan: this.g.city ? null : this.g.world.plan });
    const top = el('div', 'jcomp');
    top.innerHTML = `<button class="jring" data-jring style="--p:${C.pct}"><b>${C.pct}%</b><small>complete</small></button><div class="jparts">${C.parts.map((p, i) => { const miss = p.items.filter((x) => x.missed).length; return `<button class="jpart fam-${p.have >= p.need ? 'xp' : 'fate'}" data-cpart="${i}"><span><b>${esc(p.name)}</b><small>${p.have}/${p.need}${miss ? ` · ${miss} missed` : ''}</small></span><span class="ltr"><i style="--f:${p.need ? clamp(p.have / p.need, 0, 1) : 0}"></i></span></button>`; }).join('')}</div>`;
    body.appendChild(top);
    this.bind(top, '[data-jring]', (d, n) => this.statPop(n, `<div class="stp-h">${icon('crown')} Completion</div><div class="stp-v">${C.pct}%</div><p class="stp-d">100% is every event of the story you could be at, everyone in it who can join you, every chest not in an ordinary person's home, every place, the best horse and the coach, a guild or lair of your own that turns a profit, and everything the Proving Ground has to win. Missed: gone for good in this game.</p>`, 'fate'));
    this.bind(top, '[data-cpart]', (d, n) => { const p = C.parts[+d.cpart]; this.statPop(n, `<div class="stp-h">${icon('check')} ${esc(p.name)}</div><div class="stp-v">${p.have}<small> of ${p.need}</small></div><ul class="reqs">${p.items.map((i) => `<li class="${i.done ? 'ok' : i.missed ? 'no' : ''}">${esc(i.name)}${i.why ? ` <small class="muted">${esc(i.why)}</small>` : ''}${i.missed ? ' <small>(missed)</small>' : ''}</li>`).join('')}</ul>`, 'fate').classList.add('tall'); });
    // the journal, a day at a time (newest first), or everything that matches a search
    const J = S.journal.slice().reverse(), byDay = new Map();
    for (const j of J) { const d = dayOf(j.t); if (!byDay.has(d)) byDay.set(d, []); byDay.get(d).push(j); }
    const days = [...byDay.keys()];
    if (this.jDay == null || !byDay.has(this.jDay)) this.jDay = days[0];
    const sec = el('div', 'jsec', `<div class="row packbar"><h3 class="ph">Journal <small>${J.length} entries</small></h3><input type="search" data-jq placeholder="Search every day" value="${esc(this.jq || '')}"></div>
      <div class="jdays">${days.map((d) => { const xs = byDay.get(d); return `<button class="jday ${d === this.jDay ? 'on' : ''}" data-jday="${d}"><b>${esc(fmtDay(xs[0].t))}</b><small>${xs.length}${xs.some((j) => j.important) ? ' ★' : ''}</small></button>`; }).join('')}</div><div class="journal jlist"></div>`);
    body.appendChild(sec);
    const list = $('.jlist', sec), strip = $('.jdays', sec);
    const draw = () => {
      const q = (this.jq || '').toLowerCase().trim();
      strip.classList.toggle('dim', !!q);
      if (q) {
        const xs = J.filter((j) => j.text.toLowerCase().includes(q));
        list.innerHTML = `<p class="muted"><small>${xs.length} found</small></p>` + xs.map((j) => `<p class="${j.important ? 'hl' : ''}"><small>${fmtDay(j.t)} · ${fmtDate(j.t)}, ${fmtClock(j.t)}</small> ${esc(j.text)}</p>`).join('');
      } else {
        const xs = byDay.get(this.jDay) || [];
        list.innerHTML = xs.length ? `<h4>${esc(fmtDay(xs[0].t))} · ${esc(fmtDate(xs[0].t))}</h4>` + xs.map((j) => `<p class="${j.important ? 'hl' : ''}"><small>${fmtClock(j.t)}</small> ${esc(j.text)}</p>`).join('') : '<p class="muted">Nothing written yet.</p>';
      }
    };
    $('[data-jq]', sec).addEventListener('input', (e) => { this.jq = e.target.value; draw(); });
    this.bind(strip, '[data-jday]', (d) => { this.jDay = +d.jday; this.jq = ''; $('[data-jq]', sec).value = ''; strip.querySelectorAll('.jday').forEach((x) => x.classList.toggle('on', +x.dataset.jday === this.jDay)); draw(); });
    draw();
  }

  // Refresh only the party overlay. Rebuilding the terrain or the tab here
  // would interrupt scrolling on phones.
  mapParty(body, cv, x0, z0, w, h) {
    if (!this.g.coop?.online) return;
    const frame = el('div','party-map'), pins = el('div','party-pins'), legend = el('div','party-key');
    cv.before(frame);
    frame.append(cv,pins);
    body.appendChild(legend);
    let previous;
    const refresh = () => {
      this.partyMap.next = performance.now()+300;
      const markers = partyMarkers(this.g), key = JSON.stringify(markers);
      if (key === previous) return;
      previous = key;
      const rows = [], icons = [];
      for (const m of markers) {
        const x = (m.x-x0)/w, y = (m.z-z0)/h;
        const label = esc(m.name);
        const visible = m.local && x>=0 && y>=0 && x<=1 && y<=1;
        if (visible) icons.push(`<span style="left:${100*x}%;top:${100*y}%;color:${m.color}"><b>${label}</b></span>`);
        rows.push(`<span style="color:${m.color}">● ${label}${m.leader?' (leader)':''} · ${esc(m.place)}${m.local&&!visible?' · outside view':''}</span>`);
      }
      pins.innerHTML = icons.join('');
      legend.innerHTML = rows.join('');
    };
    this.partyMap = {cv,refresh};
    refresh();
  }
  tab_map(body) {
    const g = this.g, S = g.S;
    if (g.city) return this.cityMap(body);
    // where you stand, above the map; in a town, its own map (with what each place sells and buys) or the borderlands
    const pp = g.player.body.pos, town = townAt(pp.x, pp.z), view = town && this.mapView !== 'world' ? 'town' : 'world';
    const head = el('div', 'maphead', `<span>You are at <b>${Math.floor(pp.x)}, ${Math.floor(pp.z)}</b> · ${esc(g.placeName())}</span>${town ? `<span class="row seg"><button class="btn ${view === 'town' ? 'on' : ''}" data-mv="town">${esc(PLACES[town].name)}</button><button class="btn ${view === 'world' ? 'on' : ''}" data-mv="world">The borderlands</button></span>` : ''}`);
    body.appendChild(head);
    this.bind(head, '[data-mv]', (d) => { this.mapView = d.mv; this.renderTab(); });
    if (view === 'town') return this.townMap(body, town);
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512; cv.className = 'mapcv';
    body.appendChild(cv);
    // drawn in a 512-unit space, at the screen's real pixel size so it stays sharp, with labels a readable size
    // however small the map is shown (a phone shows it about 340 px wide)
    const cw = cv.clientWidth || 512, res = Math.min(1536, Math.max(512, Math.round(cw * (window.devicePixelRatio || 1))));
    cv.width = cv.height = res;
    const ctx = cv.getContext('2d');
    ctx.scale(res / 512, res / 512);
    const u = 512 / cw; // one CSS pixel in map units
    if (!this.mapImg) this.mapImg = this.buildMap();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.mapImg, 0, 0, 512, 512);
    const sc = 512 / WORLD.X;
    ctx.strokeStyle = '#b89a62'; ctx.lineWidth = 1.5;
    for (const r of ROADS) { ctx.beginPath(); r.pts.forEach(([x, z], i) => (i ? ctx.lineTo(x * sc, z * sc) : ctx.moveTo(x * sc, z * sc))); ctx.stroke(); }
    ctx.font = `600 ${Math.round(11.5 * u)}px sans-serif`; ctx.textAlign = 'center';
    const placed = []; // label boxes already drawn: a label that would cover one tries below, then left or right
    // optional: left off when there is no free room (the list below names it). r: how far out from (x, y) the label
    // must start, to clear what it names (a quest marker's circle, which is in `placed` already)
    const label = (name, x, y, optional, r = 4 * u) => {
      const w = ctx.measureText(name).width, h = 12 * u, d = 4 * u;
      // above, below, or beside it; above and below slide sideways to stay on the map, for a marker at its edge
      const cx = clamp(x, w / 2 + 1, 512 - w / 2 - 1);
      const spots = [[cx, y - r], [cx, y + r + h], [x + w / 2 + r + d * 1.5, y + h / 2], [x - w / 2 - r - d * 1.5, y + h / 2]];
      const box = ([bx, by]) => [bx - w / 2, by - h, bx + w / 2, by];
      const hit = (a) => placed.some((b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]);
      const at = spots.find((s) => { const bx = box(s); return !hit(bx) && bx[0] >= 0 && bx[2] <= 512 && bx[1] >= 0 && bx[3] <= 512; }) || (optional ? null : spots[0]);
      if (!at) return;
      placed.push(box(at));
      ctx.strokeText(name, at[0], at[1]); ctx.fillText(name, at[0], at[1]);
    };
    const known = new Set(['erantel', 'proving', 'carne', 'hollin', 'waystation', 'tob', 'katze', 'lake', 'edge_w', 'edge_e', 'edge_s', 'mountains']);
    for (const [id, P] of Object.entries(PLACES)) {
      if (!known.has(id) && !S.discovered[id]) continue;
      if (P.kind === 'edge') continue;
      const x = P.x * sc, y = P.z * sc;
      ctx.fillStyle = '#1a140c'; ctx.fillRect(x - 2.5 * u, y - 2.5 * u, 5 * u, 5 * u);
      ctx.fillStyle = '#f0e6cc'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3 * u; ctx.lineJoin = 'round';
      const name = S.discovered[id] && P.trueName && S.flags['ainz.met'] && id !== 'nazarick' ? P.trueName : P.name;
      label(name, x, y);
    }
    // the ways out to other lands, each with a preview floating over it (data/previews.js): a lit diamond and their names
    for (const w of waysOut(S, (id) => CAR.regionClosed(S, id, S.t))) {
      const x = w.x * sc, y = w.z * sc, r = 4.2 * u;
      ctx.fillStyle = '#' + w.tint.toString(16).padStart(6, '0'); ctx.strokeStyle = '#1a140c'; ctx.lineWidth = 1.4 * u;
      ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 3 * u; ctx.strokeStyle = '#000'; ctx.lineJoin = 'round';
      label(w.name, x, y);
    }
    // active quests: where a hunting or gathering job's quarry is found, shaded in the quest's colour (unless it is
    // found nearly everywhere, like wolves), and a numbered marker on where to go next, with the quest's name
    const qt = questTargets(g);
    for (const t of qt) {
      if (!t.quarry?.forage || t.x == null) continue;
      const cells = H.groundsFor(t.quarry);
      if (cells.length > 1400) continue;
      ctx.fillStyle = t.col; ctx.globalAlpha = 0.2;
      for (const c of cells) ctx.fillRect((c.x - H.CELL / 2) * sc, (c.z - H.CELL / 2) * sc, H.CELL * sc, H.CELL * sc);
      ctx.globalAlpha = 1;
    }
    const dots = []; // two quests pointing at the same spot (goblins and herbs both at the forest edge) sit side by side
    for (const t of qt) {
      if (t.x == null) continue;
      // a marker at the very edge (the road off the map to a land abroad) is drawn whole, just inside it; one on top of
      // another moves to the nearest free spot beside it (spreadMarker: a bounded search, so four quests at Carne
      // cannot keep it bouncing between two taken spots for ever)
      const [x, y] = spreadMarker(dots, t.x * sc, t.z * sc, u);
      if (Math.hypot(x - t.x * sc, y - t.z * sc) > 7 * u) {
        ctx.strokeStyle = ctx.fillStyle = t.col; ctx.lineWidth = u;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(t.x * sc, t.z * sc); ctx.stroke();
        ctx.beginPath(); ctx.arc(t.x * sc, t.z * sc, 2 * u, 0, 7); ctx.fill();
      }
      dots.push([x, y]);
      ctx.fillStyle = t.col; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5 * u;
      ctx.beginPath(); ctx.arc(x, y, 7 * u, 0, 7); ctx.fill(); ctx.stroke();
      ctx.font = `700 ${Math.round(10 * u)}px sans-serif`; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.fillText(String(t.n), x, y + 0.5 * u);
      ctx.textBaseline = 'alphabetic'; ctx.font = `600 ${Math.round(11 * u)}px sans-serif`; ctx.fillStyle = t.col; ctx.strokeStyle = '#000'; ctx.lineWidth = 3 * u;
      placed.push([x - 7 * u, y - 7 * u, x + 7 * u, y + 7 * u]); // the circle itself
      label(t.title.length > 26 ? t.title.slice(0, 25) + '…' : t.title, x, y, true, 8 * u);
    }
    if (OVERHAUL) mentorMarks(g, ctx, sc, u, 'land', (nm, x, y) => { ctx.fillStyle = '#f6ecd0'; ctx.font = `600 ${Math.round(10.5 * u)}px sans-serif`; label(nm, x, y, true, 8 * u); });
    for (const m of spotsOn(S, 'world')) { // where somebody told you a traveller was last seen (sim/sightings.js)
      const x = m.x * sc, y = m.z * sc;
      ctx.strokeStyle = '#000'; ctx.lineWidth = 4 * u; ctx.beginPath(); ctx.arc(x, y, 6 * u, 0, 7); ctx.stroke();
      ctx.strokeStyle = ctx.fillStyle = SPOT_COL; ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.arc(x, y, 6 * u, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 2 * u, 0, 7); ctx.fill();
      placed.push([x - 7 * u, y - 7 * u, x + 7 * u, y + 7 * u]);
      ctx.font = `600 ${Math.round(11 * u)}px sans-serif`; ctx.strokeStyle = '#000'; ctx.lineWidth = 3 * u; label(`${m.name}, last seen`, x, y, true, 8 * u);
    }
    const home = S.house && g.world.plan.buildings[S.house]?.door;
    if (home) { // your property: a house mark at its door, named
      const x = home.x * sc, y = home.z * sc, b = 6 * u;
      ctx.fillStyle = 'rgba(14,10,6,0.9)'; ctx.fillRect(x - b, y - b, 2 * b, 2 * b);
      ctx.strokeStyle = CAT_COLOR.home; ctx.lineWidth = 1.5 * u; ctx.strokeRect(x - b, y - b, 2 * b, 2 * b);
      ctx.textAlign = 'center'; ctx.font = `700 ${Math.round(10 * u)}px sans-serif`; ctx.fillStyle = CAT_COLOR.home; ctx.fillText('⌂', x, y + 3.5 * u);
      placed.push([x - b, y - b, x + b, y + b]);
      ctx.font = `600 ${Math.round(11 * u)}px sans-serif`; ctx.strokeStyle = '#000'; ctx.lineWidth = 3 * u;
      label('Your home', x, y, true, 7 * u);
    }
    if (S.horse?.wait && HR.waitMap(S.horse) === g.mapKey()) { // your horse, where you left it
      const w = S.horse.wait, x = w.x * sc, y = w.z * sc;
      ctx.fillStyle = '#c08a4a'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.2 * u;
      ctx.beginPath(); ctx.moveTo(x, y - 6 * u); ctx.lineTo(x + 5 * u, y); ctx.lineTo(x, y + 6 * u); ctx.lineTo(x - 5 * u, y); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    const p = g.player.body.pos;
    ctx.save(); ctx.translate(p.x * sc, p.z * sc); ctx.rotate(-g.player.yaw + Math.PI);
    ctx.scale(u, u); ctx.fillStyle = '#ff4040'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(6, 6); ctx.lineTo(-6, 6); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
    this.mapParty(body, cv, 0, 0, 512/sc, 512/sc);
    body.appendChild(questLegend(qt));
    if (OVERHAUL) { const ml = mentorLegend(g, 'land'); if (ml) body.appendChild(ml); }
    body.appendChild(el('p', 'muted', 'Numbered circles: your active quests, where to go next. A shaded area is all the ground where a hunting or gathering job\'s quarry is found; the circle is the nearest of it. Blue ⌂: your home. Brown diamond: your horse, where you left it. Pink ring: where someone told you a traveller was last seen, for a day. Unvisited places are not marked. In a town, the button above shows the town itself.'));
    if (home) body.appendChild(el('p', '', `<span style="color:${CAT_COLOR.home}">⌂</span> <b>Your home:</b> ${esc(PROPERTIES[S.house]?.name || 'your property')}, door ${home.x}, ${home.z}.`));
  }
  // ------------------------------------------------------------------ the Chronicle (sim/chronicle.js)
  // Open it (key N), on one of the story's events when one is put to you (game/live.js: due, and you are not near it).
  openChronicle(id = null, how = null) {
    this.chronAsk = id;
    this.chronHow = id ? how : null; // why it concerns you, if it does (sim/live_events.js INVOLVES)
    if (id) this.chronSel = 's:' + id;
    if (this.g.mode === 'explore') this.openMenu('chronicle');
  }
  // The story's events on the borderlands map, where and when, done and to come, with the people whose door is still
  // open, the mentors you know of, your quests and the places you have been; pick one to see it, go to it, or travel there.
  tab_chronicle(body) {
    const g = this.g, S = g.S, spoil = !!g.settings?.spoilers, t = S.t;
    const nodes = CHR.storyNodes(g), home = !g.city && !S.abroad;
    const busy = g.chronicleBusy(), co = !!S.coop;
    const known = (n) => spoil || n.state !== 'later';
    const when = (n) => `${fmtDay(n.start)}, ${fmtClock(n.start)}`;
    // what is put to you now
    const ask = this.chronAsk ? nodes.find((n) => n.id === this.chronAsk && n.state === 'now' && n.open) : null;
    if (!ask) this.chronAsk = this.chronHow = null;
    if (ask) {
      const tease = ask.ev.cine ? (ask.cine?.ev?.nowText || `${ask.cine?.ev?.title || ask.name} is beginning.`) : ask.ev.tease?.(g, ask.why) || 'Something is happening.';
      const c = el('div', 'qcard ready', `<b>The Chronicle: ${esc(ask.name)}</b><p class="pre">${esc(tease)}</p><p class="muted">Happening now, ${esc(ask.where)}.${this.chronHow ? ` You hear of it because ${esc(this.chronHow)}.` : ''} Go, and the Chronicle takes you there at once: no time passes on the way.${co ? ' (In a shared world, the first player to go has it, played out on their game.)' : ''}</p>
        <div class="row"><button class="btn" data-cgo="${esc(ask.id)}">Go there now</button><button class="btn" data-cskip="${esc(ask.id)}">Let it happen without me</button><button class="btn" data-close>Decide later</button></div>
        <p class="muted">${ask.ev.cine ? 'It will not wait for you.' : `Decide later, and it waits for you until about ${esc(fmtClock(t + DECIDE * 60))}.`}</p>`);
      body.appendChild(c);
      c.querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => this.close()));
    }
    // the map, with what you picked beside it on a wide screen
    const top = el('div', 'chron-top');
    body.appendChild(top);
    const cv = document.createElement('canvas');
    cv.className = 'mapcv';
    top.appendChild(cv);
    const cw = cv.clientWidth || 512, res = Math.min(1536, Math.max(512, Math.round(cw * (window.devicePixelRatio || 1))));
    cv.width = cv.height = res;
    const ctx = cv.getContext('2d');
    ctx.scale(res / 512, res / 512);
    const u = 512 / cw, sc = 512 / WORLD.X;
    if (!this.mapImg) this.mapImg = this.buildMap();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.mapImg, 0, 0, 512, 512);
    ctx.fillStyle = 'rgba(20,14,8,0.25)'; ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#b89a62'; ctx.lineWidth = 1.5;
    for (const r of ROADS) { ctx.beginPath(); r.pts.forEach(([x, z], i) => (i ? ctx.lineTo(x * sc, z * sc) : ctx.moveTo(x * sc, z * sc))); ctx.stroke(); }
    const hits = []; // [x, y, r, key]: what a tap picks
    const placed = [];
    ctx.lineJoin = 'round'; ctx.textAlign = 'center';
    const label = (name, x, y, col, r = 6 * u, optional = true) => {
      ctx.font = `600 ${Math.round(10.5 * u)}px sans-serif`;
      const w = ctx.measureText(name).width, h = 11 * u;
      const cx = clamp(x, w / 2 + 1, 512 - w / 2 - 1);
      const spots = [[cx, y - r], [cx, y + r + h], [x + w / 2 + r + 3 * u, y + h / 2], [x - w / 2 - r - 3 * u, y + h / 2]];
      const box = ([bx, by]) => [bx - w / 2, by - h, bx + w / 2, by];
      const hit = (a) => placed.some((b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]);
      const at = spots.find((p) => { const b = box(p); return !hit(b) && b[0] >= 0 && b[2] <= 512 && b[1] >= 0 && b[3] <= 512; }) || (optional ? null : spots[0]);
      if (!at) return;
      placed.push(box(at));
      ctx.strokeStyle = '#000'; ctx.lineWidth = 3 * u; ctx.strokeText(name, at[0], at[1]);
      ctx.fillStyle = col; ctx.fillText(name, at[0], at[1]);
    };
    // places you have been: where you can travel to
    const dests = home ? g.teleportDestinations().filter((d) => !String(d.id).startsWith('b:')) : [];
    for (const d of dests) {
      const x = d.x * sc, y = d.z * sc;
      ctx.fillStyle = '#d8ccb0'; ctx.strokeStyle = '#000'; ctx.lineWidth = u;
      ctx.fillRect(x - 2.5 * u, y - 2.5 * u, 5 * u, 5 * u); ctx.strokeRect(x - 2.5 * u, y - 2.5 * u, 5 * u, 5 * u);
      hits.push([x, y, 7 * u, 'p:' + d.id]);
    }
    // the lands beyond the map you have been to, or where the story goes
    const lands = new Set(Object.keys(REGIONS).filter((r) => S.discovered?.['abroad_' + r]));
    for (const n of nodes) if (n.abroad && known(n)) lands.add(n.abroad);
    const mt = OVERHAUL ? mentorsToFind(g) : { here: [], far: [] }, farIn = (r) => mt.far.filter((m) => m.land === r); // who teaches (ui/mentorpage.js)
    for (const m of mt.far) lands.add(m.land);
    for (const r of lands) {
      const a = CHR.landAt(r), x = a.x * sc, y = a.z * sc;
      ctx.fillStyle = '#9fb7d8'; ctx.strokeStyle = '#000'; ctx.lineWidth = u;
      ctx.beginPath(); ctx.moveTo(x, y - 6 * u); ctx.lineTo(x + 6 * u, y + 5 * u); ctx.lineTo(x - 6 * u, y + 5 * u); ctx.closePath(); ctx.fill(); ctx.stroke();
      hits.push([x, y, 9 * u, 'l:' + r]);
      if (farIn(r).length) { // someone who teaches is there: a star beside it, and who they are on the land's card
        const mx = x + (x > 256 ? -13 : 13) * u;
        mentorStar(ctx, farIn(r)[0], mx, y, u, 0.9);
        placed.push([mx - 6 * u, y - 6 * u, mx + 6 * u, y + 6 * u]); hits.push([mx, y, 8 * u, 'l:' + r]);
      }
    }
    // the story's path: what has happened, what is now, what is next (and, with spoilers, what is to come)
    const shown = nodes.filter((n) => n.at && known(n));
    ctx.setLineDash([4 * u, 4 * u]); ctx.lineWidth = 1.6 * u;
    for (let i = 1; i < shown.length; i++) {
      const a = shown[i - 1], b = shown[i];
      ctx.strokeStyle = b.state === 'done' || b.state === 'now' ? 'rgba(232,194,90,0.8)' : 'rgba(210,210,210,0.45)';
      ctx.beginPath(); ctx.moveTo(a.at.x * sc, a.at.z * sc); ctx.lineTo(b.at.x * sc, b.at.z * sc); ctx.stroke();
    }
    ctx.setLineDash([]);
    const sel = this.chronSel || (ask ? 's:' + ask.id : (() => { const n = nodes.find((x) => x.state === 'now' && x.open) || nodes.find((x) => x.state === 'next'); return n ? 's:' + n.id : null; })());
    const dots = [];
    for (const n of nodes) {
      if (!n.at || (!known(n) && !spoil)) { if (n.at && n.state === 'later') { const x = n.at.x * sc, y = n.at.z * sc; ctx.fillStyle = 'rgba(200,200,200,0.35)'; ctx.beginPath(); ctx.arc(x, y, 2.5 * u, 0, 7); ctx.fill(); } continue; }
      const [x, y] = spreadMarker(dots, n.at.x * sc, n.at.z * sc, u * 0.7);
      dots.push([x, y]);
      const R = (n.state === 'now' ? 8 : n.state === 'next' ? 7 : n.state === 'done' ? 5 : 4.5) * u;
      ctx.fillStyle = n.state === 'now' ? '#ff5a3c' : n.state === 'next' ? '#e8c25a' : n.state === 'done' ? (n.seen ? '#a8925a' : '#6e6450') : '#8a8a8a';
      ctx.strokeStyle = '#000'; ctx.lineWidth = 1.4 * u;
      ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill(); ctx.stroke();
      if (n.state === 'now') { ctx.strokeStyle = '#ffd7c8'; ctx.lineWidth = 1.5 * u; ctx.beginPath(); ctx.arc(x, y, R + 3.5 * u, 0, 7); ctx.stroke(); }
      if (sel === 's:' + n.id) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.arc(x, y, R + 6 * u, 0, 7); ctx.stroke(); }
      placed.push([x - R, y - R, x + R, y + R]);
      hits.push([x, y, Math.max(R, 9 * u), 's:' + n.id]);
    }
    // people whose door is still open
    const side = home ? CHR.sideNodes(g) : [];
    for (const p of side) {
      const x = p.at.x * sc, y = p.at.z * sc;
      ctx.fillStyle = '#6fd38a'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.2 * u;
      ctx.beginPath(); ctx.moveTo(x, y - 7 * u); ctx.lineTo(x + 6 * u, y); ctx.lineTo(x, y + 7 * u); ctx.lineTo(x - 6 * u, y); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (sel === p.id) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.arc(x, y, 11 * u, 0, 7); ctx.stroke(); }
      placed.push([x - 6 * u, y - 7 * u, x + 6 * u, y + 7 * u]);
      hits.push([x, y, 10 * u, p.id]);
    }
    // your quests, where to go next
    const qt = home ? questTargets(g).filter((q) => q.x != null) : [];
    for (const q of qt) {
      const [x, y] = spreadMarker(dots, q.x * sc, q.z * sc, u);
      dots.push([x, y]);
      ctx.fillStyle = q.col; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.2 * u;
      ctx.beginPath(); ctx.arc(x, y, 6 * u, 0, 7); ctx.fill(); ctx.stroke();
      ctx.font = `700 ${Math.round(9 * u)}px sans-serif`; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.fillText(String(q.n), x, y + 0.5 * u); ctx.textBaseline = 'alphabetic';
      if (sel === 'q:' + q.n) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.arc(x, y, 10 * u, 0, 7); ctx.stroke(); }
      placed.push([x - 6 * u, y - 6 * u, x + 6 * u, y + 6 * u]);
      hits.push([x, y, 9 * u, 'q:' + q.n]);
    }
    // the mentors you know of: a star each, moved aside with a line to the spot where there is a crowd
    const stars = {};
    for (const m of mt.here) {
      const mx = m.x * sc, my = m.z * sc, [x, y] = spreadMarker(dots, mx, my, u * 0.9);
      dots.push([x, y]); stars[m.id] = [x, y];
      if (Math.hypot(x - mx, y - my) > 6 * u) { ctx.strokeStyle = 'rgba(246,236,208,0.7)'; ctx.lineWidth = u; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(mx, my); ctx.stroke(); }
      mentorStar(ctx, m, x, y, u);
      if (sel === 'm:' + m.id) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.arc(x, y, 11 * u, 0, 7); ctx.stroke(); }
      placed.push([x - 6 * u, y - 6 * u, x + 6 * u, y + 6 * u]);
      hits.push([x, y, 9 * u, 'm:' + m.id]);
    }
    // you
    const pp = g.player.body.pos, me = home ? { x: pp.x, z: pp.z } : S.abroad ? CHR.landAt(S.abroad.region) : null;
    if (me) {
      ctx.save(); ctx.translate(me.x * sc, me.z * sc); if (home) ctx.rotate(-g.player.yaw + Math.PI);
      ctx.scale(u, u); ctx.fillStyle = '#ff4040'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(6, 6); ctx.lineTo(-6, 6); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
      placed.push([me.x * sc - 7 * u, me.z * sc - 8 * u, me.x * sc + 7 * u, me.z * sc + 7 * u]);
    }
    // names, most important first, where there is room (the mentor you picked always has theirs)
    const starName = (m, always) => label(m.name, ...stars[m.id], '#f6ecd0', (always ? 13 : 8) * u, !always);
    for (const m of mt.here) if (sel === 'm:' + m.id) starName(m, true);
    for (const n of nodes) if (n.at && (n.state === 'now' || n.state === 'next')) label(n.name.length > 28 ? n.name.slice(0, 27) + '…' : n.name, n.at.x * sc, n.at.z * sc, n.state === 'now' ? '#ffb39e' : '#f3d98c', 10 * u, false);
    for (const p of side) label(p.name, p.at.x * sc, p.at.z * sc, '#9fe8b4', 8 * u);
    for (const r of lands) { const a = CHR.landAt(r); label(REGIONS[r].name.replace(/^the /, ''), a.x * sc, a.z * sc, '#c4d6ee', 7 * u); }
    for (const d of dests) label(d.name, d.x * sc, d.z * sc, '#e6dcc4', 5 * u);
    for (const m of mt.here) if (sel !== 'm:' + m.id) starName(m, false);
    // a tap picks what is under it
    cv.onclick = (e) => {
      const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 512, y = (e.clientY - b.top) / b.height * 512;
      let best = null, bd = 1e9;
      for (const [hx, hy, hr, key] of hits) { const d = Math.hypot(hx - x, hy - y); if (d < Math.max(hr, 14 * u) && d < bd) { bd = d; best = key; } }
      if (best) { this.chronSel = best; this.renderTab(); }
    };
    // what you picked
    const card = el('div', 'qcard chron-card');
    top.appendChild(card);
    const can = (fn) => (busy ? `<p class="warn">${esc(busy)}</p>` : fn());
    const travelBtn = (key, dest) => `<button class="btn" data-ctravel="${esc(key)}">Travel there (${esc(co ? 'at once' : CHR.aboutTime(CHR.travelSecs(g, pp, dest)))})</button>`;
    // (a land beyond the map: the way there, or that you are there)
    const landBtn = (r) => (S.abroad?.region === r ? '<p>You are here.</p>'
      : home ? `<button class="btn" data-cland="${esc(r)}">Travel there (${co ? 'at once' : `about ${Math.round(REGIONS[r].days)} days on foot, and the walk to the road`}: your rations, and there may be trouble on the road)</button>`
      : '<p class="muted">You are abroad: go home first.</p>');
    const [kind, id] = sel ? [sel.slice(0, 1), sel.slice(2)] : [null, null];
    const dest = {}; // key -> where a Travel button goes
    if (kind === 's') {
      const n = nodes.find((x) => x.id === id);
      if (n) {
        const name = known(n) ? n.name : 'Something yet to come';
        let html = `<b>${esc(name)}</b><small>${esc(when(n))} · ${esc(known(n) ? n.where : 'somewhere')}</small>`;
        if (n.state === 'done') {
          html += `<p>${n.seen ? 'You were there.' : 'It happened without you.'} ${esc(n.how === 'story' ? 'It went as the story has it.' : n.note || 'It went its own way.')}</p>`;
        } else if (n.state === 'now') {
          html += n.open ? `<p>It is happening now. The Chronicle takes you there at once.</p>` + can(() => `<div class="row"><button class="btn" data-cgo="${esc(n.id)}">Go there now</button>${S.eventSkip?.[n.id] == null && !n.ev.cine ? `<button class="btn" data-cskip="${esc(n.id)}">Let it happen without me</button>` : ''}</div>`)
            : `<p class="muted">${esc(n.barred || 'It is going on, but there is nothing of it you can be at.')}</p>`;
        } else if (n.state === 'next') {
          html += `<p>The next of the story's events: it comes ${esc(CHR.untilWords(t, n.start))}.${n.ev.hinge && spoil ? ` <small>Turns on: ${esc(n.ev.hinge)}.</small>` : ''}</p>`;
          html += can(() => co ? `<p class="muted">In a shared world the clock is everyone's: it comes at its time, and every player is asked then.</p>${!n.abroad && n.at ? travelBtn('s:' + n.id, n.at) : ''}`
            : `<div class="row"><button class="btn" data-cnext>Go to it now (the time until passes)</button>${!n.abroad && n.at ? travelBtn('s:' + n.id, n.at) : ''}</div>`);
          if (n.at) dest['s:' + n.id] = { x: n.at.x, z: n.at.z, name: n.where.replace(/^(at|near) /, '') };
        } else html += `<p class="muted">${n.barred ? esc(n.barred) : 'Later in the story.'}</p>`;
        card.innerHTML = html;
      }
    } else if (kind === 'p' && sel.startsWith('p:') && side.some((x) => x.id === sel)) {
      const p = side.find((x) => x.id === sel);
      card.innerHTML = `<b>${esc(p.name)}</b><p>${esc(p.what)}</p>` + can(() => travelBtn(sel, p.at));
      dest[sel] = { x: p.at.x, z: p.at.z, name: p.name };
    } else if (kind === 'p') {
      const d = dests.find((x) => 'p:' + x.id === sel);
      if (d) { card.innerHTML = `<b>${esc(d.name)}</b><small>about ${d.dist} paces from here</small>` + can(() => travelBtn(sel, d)); dest[sel] = { x: d.x, z: d.z, name: d.name }; }
    } else if (kind === 'q') {
      const q = qt.find((x) => 'q:' + x.n === sel);
      if (q) { card.innerHTML = `<b>${esc(q.title)}</b><p>${esc(q.what || '')}</p>` + can(() => travelBtn(sel, q)); dest[sel] = { x: q.x, z: q.z, name: q.what || q.title }; }
    } else if (kind === 'l') {
      const R = REGIONS[id];
      if (R) card.innerHTML = `<b>${esc(R.full)}</b><p class="muted">${esc(R.desc)}</p>${farIn(id).length ? `<p>Mentors you know of there:</p><div class="row" style="margin-bottom:10px">${farIn(id).map((m) => `<button class="btn mini" data-csel="m:${esc(m.id)}">${esc(m.name)} <small>${esc(m.cls)}</small></button>`).join('')}</div>` : ''}` + can(() => landBtn(id));
    } else if (kind === 'm') {
      const m = mt.here.find((x) => x.id === id), f = !m && mt.far.find((x) => x.id === id);
      if (m) { card.innerHTML = mentorAbout(m) + can(() => (home ? travelBtn(sel, m) : '<p class="muted">You are abroad: go home first.</p>')); dest[sel] = { x: m.x, z: m.z, name: m.name }; }
      else if (f) card.innerHTML = mentorAbout(f) + can(() => landBtn(f.land));
    }
    if (!card.innerHTML) card.innerHTML = `<p class="muted">Tap a mark on the map: one of the story\'s events, someone whose door is still open, ${OVERHAUL ? 'a mentor you know of, ' : ''}one of your quests, or a place you have been.</p>`;
    if (S.abroad && !busy) card.insertAdjacentHTML('beforeend', `<div class="row"><button class="btn" data-chome>Go home to the borderlands (${co ? 'at once' : `about ${REGIONS[S.abroad.region]?.days || '?'} days on foot`})</button></div>`);
    // the story, in order: a strip along its days, the one now (or next) in view
    const stateWord = (n) => ({ done: n.seen ? 'you were there' : 'happened', now: 'now', next: 'next', later: 'to come' }[n.state]);
    const strip = el('div', 'ctl', nodes.map((n) => `<button class="ctn st-${n.state}${n.state === 'done' && n.seen ? ' seen' : ''}${sel === 's:' + n.id ? ' on' : ''}" data-csel="s:${esc(n.id)}" title="${esc(`${when(n)} · ${stateWord(n)}`)}"><i></i><small>${esc(fmtDay(n.start))} · ${esc(stateWord(n))}</small><b>${esc(known(n) ? n.name : 'Something yet to come')}</b><span>${esc(known(n) ? n.where : '')}</span></button>`).join(''));
    body.appendChild(el('h3', 'ph', `The story <small>${nodes.filter((n) => n.state === 'done').length} of ${nodes.length} past</small>`));
    body.appendChild(strip);
    requestAnimationFrame(() => { const f = strip.querySelector('.ctn.on') || strip.querySelector('.st-now, .st-next'); if (f) strip.scrollLeft = f.offsetLeft - strip.clientWidth / 2 + f.offsetWidth / 2; });
    // what the marks mean, as marks (the whole of it on a tap)
    const leg = el('div', 'clegend', `<span><i class="lg-now"></i>Now</span><span><i class="lg-next"></i>Next</span><span><i class="lg-done"></i>Done</span><span><i class="lg-door"></i>Door still open</span>${mt.here.length + mt.far.length ? '<span><i class="lg-star"></i>Mentors</span>' : ''}<span><i class="lg-q">1</i>Your quests</span><span><i class="lg-been"></i>Been there</span><span><i class="lg-land"></i>Lands beyond</span><button class="ibtn" data-chelp aria-label="How the Chronicle works">${icon('eye')}</button>`);
    body.appendChild(leg);
    this.bind(leg, '[data-chelp]', (d, n) => this.statPop(n, `<div class="stp-h">${icon('hourglass')} The Chronicle</div><p class="stp-d">The story's events come at their times. When one is due you are asked, wherever you are: go, and the Chronicle takes you there at once, or let it happen without you. Red: now. Gold: next. Brown: done (brighter where you were there). Green diamonds: people whose door is still open. ${OVERHAUL ? 'Stars: mentors you have heard of or met (blue: base jobs, gold: advancements, violet: racial lines; the larger ones have something for you now), until they have no more to teach you. ' : ''}Numbered circles: your quests. Squares: places you have been. Blue triangles: lands beyond the map. Travelling anywhere but to the story takes the time the walk would take.${spoil ? '' : ' (Turn on spoilers in System to see what is to come.)'}</p>`, 'fate'));
    // what the buttons do
    const done = (err) => { if (err) this.toast(err, 5000); };
    this.bind(body, '[data-csel]', (d) => { this.chronSel = d.csel; this.renderTab(); });
    this.bind(body, '[data-cgo]', (d) => { this.chronAsk = null; done(g.chronicleGo(d.cgo)); });
    this.bind(body, '[data-cskip]', (d) => { (S.eventSkip ||= {})[d.cskip] = S.t; this.chronAsk = null; this.toast('It will happen without you.', 3000); this.close(); });
    this.bind(body, '[data-cnext]', () => done(g.chronicleNext()));
    this.bind(body, '[data-ctravel]', (d) => { const D = dest[d.ctravel]; if (D) done(g.chronicleTravel(D)); });
    this.bind(body, '[data-cland]', (d) => done(g.chronicleAbroad(d.cland)));
    this.bind(body, '[data-chome]', () => done(g.chronicleHome()));
  }
  // The town you are in, from its own blocks, with every place that trades or serves named on it, and under the
  // map what each one buys, who keeps it and when they are there.
  townMap(body, town) {
    const g = this.g, S = g.S;
    const key = `${town}|${g.world.edits.size}|${JSON.stringify(S.flags).length}`;
    if (this.townKey !== key || this.townWorld !== g.world) { this.townImg = townImage(g, town); this.townKey = key; this.townWorld = g.world; }
    const T = this.townImg, w = T.x1 - T.x0 + 1, h = T.z1 - T.z0 + 1;
    const cv = document.createElement('canvas');
    cv.className = 'mapcv'; cv.style.aspectRatio = `${w} / ${h}`;
    body.appendChild(cv);
    const cw = cv.clientWidth || 512, res = Math.min(1536, Math.max(512, Math.round(cw * (window.devicePixelRatio || 1)))), H = 512 * h / w;
    cv.width = res; cv.height = Math.round(res * h / w);
    const ctx = cv.getContext('2d');
    ctx.scale(res / 512, res / 512);
    const u = 512 / cw, sc = 512 / w, X = (x) => (x + 0.5 - T.x0) * sc, Z = (z) => (z + 0.5 - T.z0) * sc;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(T.cv, T.x0 - T.ox, T.z0 - T.oz, w, h, 0, 0, 512, H);
    const svc = services(g).filter((s) => s.x >= T.x0 && s.x <= T.x1 && s.z >= T.z0 && s.z <= T.z1);
    const home = S.house && g.world.plan.buildings[S.house]?.door;
    if (home && home.x >= T.x0 && home.x <= T.x1 && home.z >= T.z0 && home.z <= T.z1) svc.unshift({ x: home.x, z: home.z, name: 'Your home', glyph: '⌂', cat: 'home', note: `${PROPERTIES[S.house]?.name || 'Your property'}. Yours, with the beds and chests inside it.` });
    // the places, each a lettered box with its name beside it where there is room
    const placed = [];
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
    for (const s of svc) {
      const x = X(s.x), y = Z(s.z), b = 7 * u;
      ctx.fillStyle = 'rgba(14,10,6,0.9)'; ctx.fillRect(x - b, y - b, 2 * b, 2 * b);
      ctx.strokeStyle = CAT_COLOR[s.cat]; ctx.lineWidth = 1.5 * u; ctx.strokeRect(x - b, y - b, 2 * b, 2 * b);
      ctx.font = `700 ${Math.round(10 * u)}px sans-serif`; ctx.fillStyle = CAT_COLOR[s.cat]; ctx.fillText(s.glyph, x, y + 3.5 * u);
      placed.push([x - b, y - b, x + b, y + b]);
    }
    const pp2 = g.player.body.pos;
    placed.push([X(pp2.x - 0.5) - 9 * u, Z(pp2.z - 0.5) - 9 * u, X(pp2.x - 0.5) + 9 * u, Z(pp2.z - 0.5) + 9 * u]); // names keep clear of you
    ctx.font = `600 ${Math.round(11 * u)}px sans-serif`;
    for (const s of svc) {
      const x = X(s.x), y = Z(s.z), tw = ctx.measureText(s.name).width, th = 12 * u, d = 9 * u;
      const spots = [[x, y - d], [x, y + d + th], [x + tw / 2 + d * 1.2, y + th / 3], [x - tw / 2 - d * 1.2, y + th / 3]];
      const box = ([cx, by]) => [cx - tw / 2, by - th, cx + tw / 2, by];
      const at = spots.find((p) => { const bx = box(p); return !placed.some((o) => bx[0] < o[2] && bx[2] > o[0] && bx[1] < o[3] && bx[3] > o[1]) && bx[0] >= 0 && bx[2] <= 512 && bx[1] >= 0 && bx[3] <= H; });
      if (!at) continue; // the legend below names it
      placed.push(box(at));
      ctx.strokeStyle = '#000'; ctx.lineWidth = 3 * u; ctx.strokeText(s.name, at[0], at[1]); ctx.fillStyle = '#f0e6cc'; ctx.fillText(s.name, at[0], at[1]);
    }
    const qt = questTargets(g);
    for (const q of qt) {
      if (q.x == null || q.quarry || q.x < T.x0 || q.x > T.x1 || q.z < T.z0 || q.z > T.z1) continue;
      ctx.fillStyle = q.col; ctx.strokeStyle = '#000'; ctx.lineWidth = u; ctx.beginPath(); ctx.arc(X(q.x), Z(q.z), 7 * u, 0, 7); ctx.fill(); ctx.stroke();
      ctx.font = `700 ${Math.round(10 * u)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.fillText(String(q.n), X(q.x), Z(q.z) + 0.5 * u); ctx.textBaseline = 'alphabetic';
    }
    const p = g.player.body.pos;
    ctx.save(); ctx.translate(X(p.x - 0.5), Z(p.z - 0.5)); ctx.rotate(-g.player.yaw + Math.PI);
    ctx.scale(u, u); ctx.fillStyle = '#ff4040'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(6, 6); ctx.lineTo(-6, 6); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
    this.mapParty(body, cv, T.x0, T.z0, w, h);
    const order = ['home', 'trade', 'den', 'inn', 'guild', 'temple', 'hall'];
    svc.sort((a, b) => order.indexOf(a.cat) - order.indexOf(b.cat) || a.name.localeCompare(b.name));
    body.appendChild(el('div', 'legend', svc.map((s) => `<div><span class="glyph" style="color:${CAT_COLOR[s.cat]};border-color:${CAT_COLOR[s.cat]}">${esc(s.glyph)}</span><b>${esc(s.name)}</b> <small>door ${s.x}, ${s.z}</small>${s.keeper ? ` · ${esc(s.keeper)}${s.hours ? `, there ${esc(s.hours)}` : ''}` : ''}${s.note ? `<br><span class="muted">${esc(s.note)}</span>` : s.buys ? `<br><span class="muted">Buys ${esc(s.buys.join(', ').toLowerCase())}.</span>` : s.cat === 'trade' || s.cat === 'inn' ? '<br><span class="muted">Sells, but buys nothing.</span>' : ''}</div>`).join('') + '<p class="muted">Red arrow: you. Yellow: quest targets. Blue ⌂: your home. A shop trades with you whenever its keeper is awake and you can find them, at work or not.</p>'));
  }
  // The map of a foreign city you walk (world/arwintar.js): its roofs and streets, its landmarks, and you.
  // Trap Trick's places (world/thistlewick.js): her own overhead picture (tools/tt_map.mjs), and only the ground it
  // covers (the houses she keeps far off, the farm's kitchen and the Academy's boarding houses, are not on it)
  ttMap(body) {
    const g = this.g, G = g.city.gen, M = g.world.plan.meta[g.city.region] || {}, [x0, z0, x1, z1] = G.view(), W = x1 - x0, H = z1 - z0, N = Math.max(W, H);
    const cv = document.createElement('canvas');
    cv.width = cv.height = 512; cv.className = 'mapcv';
    body.appendChild(cv);
    const cw = cv.clientWidth || 512, res = Math.min(1536, Math.max(512, Math.round(cw * (window.devicePixelRatio || 1))));
    cv.width = cv.height = res;
    const ctx = cv.getContext('2d');
    ctx.scale(res / 512, res / 512);
    const u = 512 / cw, sc = 512 / N, ox = (512 - W * sc) / 2, oz = (512 - H * sc) / 2, at = (x, z) => [ox + (x - x0) * sc, oz + (z - z0) * sc];
    ctx.fillStyle = '#100c14'; ctx.fillRect(0, 0, 512, 512);
    if (G.picture) { ctx.imageSmoothingEnabled = true; ctx.drawImage(G.picture.img, ox, oz, W * sc, H * sc); }
    else {
      const c = document.createElement('canvas'); c.width = G.X; c.height = G.Z;
      const c2 = c.getContext('2d'), img = c2.createImageData(G.X, G.Z); img.data.set(G.mapImage()); c2.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = false; ctx.drawImage(c, x0, z0, W, H, ox, oz, W * sc, H * sc);
    }
    ctx.font = `600 ${Math.round(11 * u)}px sans-serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    for (const l of M.landmarks || []) {
      const [x, y] = at(l.x, l.z), name = l.name.replace(/^the /, '').replace(/^./, (c) => c.toUpperCase());
      ctx.fillStyle = '#1a140c'; ctx.fillRect(x - 2.5 * u, y - 2.5 * u, 5 * u, 5 * u);
      ctx.fillStyle = '#f0e6cc'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3 * u;
      ctx.strokeText(name, x, y - 4 * u); ctx.fillText(name, x, y - 4 * u);
    }
    const p = g.player.body.pos, inside = p.x >= x0 && p.x <= x1 && p.z >= z0 && p.z <= z1;
    if (inside) {
      const [px, pz] = at(p.x, p.z);
      ctx.save(); ctx.translate(px, pz); ctx.rotate(-g.player.yaw + Math.PI);
      ctx.scale(u, u); ctx.fillStyle = '#ff4040'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(6, 6); ctx.lineTo(-6, 6); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
    }
    this.mapParty(body, cv, x0 - ox / sc, z0 - oz / sc, 512 / sc, 512 / sc);
    body.appendChild(el('p', 'muted', `${esc(G.full)}. You are ${inside ? 'in ' : 'indoors: '}${esc(g.placeName().replace(/^[^:]+: /, ''))}. ${esc(M.exitNote || '')}`));
  }
  cityMap(body) {
    if (this.g.city.tt) return this.ttMap(body);
    const g = this.g, plan = g.world.plan, region = g.city.region, M = plan.meta[region], WX = g.world.X, WZ = g.world.Z || WX, N = Math.max(WX, WZ); // a map taller than it is wide (the Tomb) keeps its shape
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512; cv.className = 'mapcv';
    body.appendChild(cv);
    const cw = cv.clientWidth || 512, res = Math.min(1536, Math.max(512, Math.round(cw * (window.devicePixelRatio || 1))));
    cv.width = cv.height = res;
    const ctx = cv.getContext('2d');
    ctx.scale(res / 512, res / 512);
    const u = 512 / cw;
    const key = region + ':' + JSON.stringify(g.city.gen.flagged('capital.fire').length ? [g.S.flags['capital.fire'], g.S.flags['capital.rebuilt']] : []);
    if (this.cityImgFor !== key || g.city.estate) { // repainted when the city changes (the capital's fire, what you build on your land)
      const c = document.createElement('canvas'); c.width = WX; c.height = WZ;
      const c2 = c.getContext('2d'), img = c2.createImageData(WX, WZ);
      img.data.set(g.city.gen.mapImage()); c2.putImageData(img, 0, 0);
      this.cityImg = c; this.cityImgFor = key;
    }
    ctx.imageSmoothingEnabled = false;
    const sc = 512 / N, placed = [];
    if (WX !== WZ) { ctx.fillStyle = '#100c14'; ctx.fillRect(0, 0, 512, 512); }
    ctx.drawImage(this.cityImg, 0, 0, WX * sc, WZ * sc);
    ctx.font = `600 ${Math.round(11 * u)}px sans-serif`; ctx.textAlign = 'center';
    for (const l of M.landmarks || []) {
      const x = l.x * sc, y = l.z * sc, name = l.short || l.name.replace(/^the /, '').replace(/^./, (c) => c.toUpperCase());
      const w = ctx.measureText(name).width, h = 12 * u, d = 4 * u;
      const spots = [[x, y - d], [x, y + d + h], [x + w / 2 + d * 1.5, y + h / 2], [x - w / 2 - d * 1.5, y + h / 2]];
      const box = ([cx, by]) => [cx - w / 2, by - h, cx + w / 2, by];
      const at = spots.find((s) => { const b = box(s); return !placed.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]) && b[0] >= 0 && b[2] <= 512 && b[1] >= 0 && b[3] <= 512; }) || spots[0];
      placed.push(box(at));
      ctx.fillStyle = '#1a140c'; ctx.fillRect(x - 2.5 * u, y - 2.5 * u, 5 * u, 5 * u);
      ctx.fillStyle = '#f0e6cc'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3 * u; ctx.lineJoin = 'round';
      ctx.strokeText(name, at[0], at[1]); ctx.fillText(name, at[0], at[1]);
    }
    if (OVERHAUL) { mentorMarks(g, ctx, sc, u, region); const ml = mentorLegend(g, region); if (ml) body.appendChild(ml); }
    const p = g.player.body.pos;
    ctx.save(); ctx.translate(p.x * sc, p.z * sc); ctx.rotate(-g.player.yaw + Math.PI);
    ctx.scale(u, u); ctx.fillStyle = '#ff4040'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(6, 6); ctx.lineTo(-6, 6); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
    this.mapParty(body, cv, 0, 0, 512/sc, 512/sc);
    body.appendChild(el('p', 'muted', `${esc(g.city.gen.full || REGIONS[region].full)}. You are in ${esc(g.placeName().replace(/^[^:]+: /, ''))}.${g.city.tomb || g.city.estate || g.city.visit ? '' : ' Anyone in the street will tell you the way.'} ${esc(M.exitNote || '')}`));
  }
  buildMap() {
    const N = 256, cv = document.createElement('canvas');
    cv.width = N; cv.height = N;
    const ctx = cv.getContext('2d'), img = ctx.createImageData(N, N);
    const col = { [BIOME.PLAINS]: [112, 150, 70], [BIOME.FOREST]: [52, 92, 44], [BIOME.MOUNTAIN]: [128, 124, 118], [BIOME.KATZE]: [110, 100, 112], [BIOME.MARSH]: [72, 112, 96], [BIOME.HILLS]: [130, 140, 80], [BIOME.SNOW]: [230, 232, 236], [BIOME.TOWN]: [150, 120, 90] };
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const wx = x * 4 + 2, wz = z * 4 + 2;
      const h = heightAt(wx, wz);
      let c = h <= WORLD.SEA ? [52, 90, 150] : col[biomeAt(wx, wz, h)] || [100, 140, 70];
      const shade = h <= WORLD.SEA ? 1 : 0.8 + Math.min(0.4, (h - WORLD.SEA) / 90);
      const i = (z * N + x) * 4;
      img.data[i] = c[0] * shade; img.data[i + 1] = c[1] * shade; img.data[i + 2] = c[2] * shade; img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  }

  tab_world(body) {
    const g = this.g, S = g.S;
    const N = S.nations;
    const chron = S.chronicle.filter((c) => c.seen || c.heard || (g.settings.spoilers && !c.spoiler) || (g.settings.spoilers && c.spoiler && S.t > c.t));
    // the nations as cards of bars (a tap: what each is, and the numbers)
    const nats = Object.entries(N).filter(([, n]) => n.exists);
    const top = el('div', 'nations');
    top.innerHTML = nats.map(([k, n]) => `<button class="ncard" data-nat="${k}"><b>${esc(n.name)}</b><small>${esc(n.ruler)}</small>
      <div class="minibars"><span>Military</span><div class="bar thin"><i style="width:${n.military}%"></i></div><span>Economy</span><div class="bar thin"><i style="width:${n.economy}%"></i></div><span>Stability</span><div class="bar thin"><i style="width:${n.stability}%"></i></div></div></button>`).join('');
    body.appendChild(top);
    this.bind(top, '[data-nat]', (d, n) => { const x = N[d.nat]; this.statPop(n, `<div class="stp-h">${icon('globe')} ${esc(x.name)}</div><p>${esc(x.ruler)}</p><div class="stp-from"><span>Military <b>${Math.round(x.military)}</b></span><span>Economy <b>${Math.round(x.economy)}</b></span><span>Stability <b>${Math.round(x.stability)}</b></span></div><p class="stp-d">${esc(x.desc)}</p>`); });
    const rel = SOC.RELATION_PAIRS.filter(([a, b]) => N[a]?.exists && N[b]?.exists);
    const teams = Object.entries(S.teams).filter(([, t]) => !t.hidden && !t.region);
    const going = goingOn(g, g.settings.spoilers), D = divergences(S).filter((d) => g.settings.spoilers || !d.secret);
    const rum = S.rumors.filter((r) => S.heard[r.id]).reverse();
    const lines = (xs, f, none) => `<div class="journal">${xs.map(f).join('') || `<p class="muted">${none}</p>`}</div>`;
    this.boxShelf(body, 'world', [
      { id: 'news', ic: 'scroll', n: 'News', count: chron.length, html: () => `<p class="muted"><small>${g.settings.spoilers ? 'Including events you have not heard of.' : 'What you have seen or heard.'}</small></p>${lines(chron.slice().reverse(), (c) => `<p class="${c.seen ? 'hl' : ''}"><small>${fmtDate(c.t)}${c.seen ? ' · witnessed' : c.heard ? ' · heard' : ' · unseen'}</small> ${esc(c.text)}</p>`, 'Nothing yet. Talk to people to hear the news.')}` },
      { id: 'going', ic: 'hourglass', n: 'Going on now', count: going.length, hide: !going.length, html: () => lines(going, (o) => `<p><small>since ${fmtDate(o.from)} · ${esc(o.label)}</small> ${esc(o.text)}</p>`, '') },
      { id: 'rel', ic: 'banner', n: 'Relations', count: rel.length, html: () => `<div class="relchips">${rel.map(([a, b]) => { const v = S.relations[a + '|' + b] || 0, L = SOC.relLabel(v); return `<span class="relchip r-${L.toLowerCase().replace(/ /g, '')}">${esc(N[a].name)} <i>${esc(L)}</i> ${esc(N[b].name)}</span>`; }).join('')}</div>` },
      { id: 'stand', ic: 'crown', n: 'Your standing', count: Object.keys(SOC.FACTIONS).length, html: () => `<p class="muted"><small>From −100 to +100. Tap one for the number.</small></p><div class="standing">${Object.entries(SOC.FACTIONS).map(([k, f]) => { const v = clamp(Math.round(S.factions[k] || 0), -100, 100); return `<button class="dbar ${v < 0 ? 'neg' : v > 0 ? 'pos' : ''}" data-fac="${k}" style="--v:${Math.abs(v) / 100}"><span>${esc(f.name)}</span><span class="dtr"><i></i></span></button>`; }).join('')}</div>`,
        bind: (pn) => this.bind(pn, '[data-fac]', (d, n) => this.statPop(n, `<div class="stp-h">${icon('crown')} ${esc(SOC.FACTIONS[d.fac].name)}</div><div class="stp-v">${Math.round(S.factions[d.fac] || 0)}<small> of ±100</small></div>`, (S.factions[d.fac] || 0) < 0 ? 'might' : 'fate')) },
      { id: 'teams', ic: 'users', n: 'Teams', count: teams.length, html: () => `<p class="muted"><small>Adventurer teams of E-Rantel.</small></p><p>${teams.map(([tid, t]) => `${esc(t.name)} (${t.rank}) — ${t.alive ? ({ quest: t.racing ? 'racing you for a contract' : S.teamUp?.team === tid ? 'out on a job with you' : 'out on a job', absent: 'away', hunting: 'out of town', hurt: 'in town, nursing their wounds' }[t.status] || 'in town') : 'disbanded'}${t.rival && t.alive ? ` <span class="muted">· rivals: ${esc(RV.standing(t))}</span>` : ''}`).join('<br>')}</p>` },
      { id: 'left', ic: 'hex', n: 'Off the story', count: D.length, hide: !D.length, html: () => lines(D, (d) => `<p><small>${fmtDate(d.t)} · ${esc(d.label)}</small> ${esc(d.note)}</p>`, '') },
      { id: 'rumours', ic: 'chat', n: 'Rumours', count: rum.length, html: () => lines(rum, (r) => `<p><small>${fmtDate(S.heard[r.id])}</small> ${esc(r.text)}</p>`, 'None yet.') },
      { id: 'coming', ic: 'eye', n: 'Coming (spoilers)', count: 3, hide: !g.settings.spoilers, html: () => `<p class="muted">${upcoming(S.t, 3).map((e) => `${esc(e.label || e.id)} — ${fmtDate(e.t)}${e.hinge ? `<br><small>Turns on: ${esc(e.hinge)}</small>` : ''}`).join('<br>')}</p>` },
    ], 'news');
  }
  // ------------------------------------------------------------------ career: titles and lands, trade, service
  tab_career(body) {
    const g = this.g, S = g.S, B = CAR.biz(S), here = g.placeAt();
    const reqs = (q) => (q.problems.length ? `<ul class="reqs">${q.problems.map((p) => `<li class="no">${esc(p)}</li>`).join('')}</ul>` : '<ul class="reqs"><li class="ok">You meet every requirement.</li></ul>');
    const sel = (attr, val, opts) => `<select ${attr}>${opts.map(([v, n]) => `<option value="${v}" ${String(v) === String(val) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
    let h = `<h3>${icon('crown')} Rank and lands</h3>`;
    const T = S.title;
    if (T) {
      h += `<p><b>${esc(CAR.styledName(S))}</b>, ${esc(CAR.titleName(S))} of ${esc(CAR.REALM_NAME[T.realm])}${T.bought ? ' <span class="muted">(bought patent)</span>' : ''}${T.forValour ? ' <span class="muted">(for valour at Katze)</span>' : ''}${T.realm === 'kingdom' && S.flags['kingdom.fallen'] ? ' <span class="muted">(a kingdom that is no more)</span>' : ''}</p>`;
      if (T.fiefs.length) {
        const mood = T.mood > 70 ? 'content' : T.mood > 45 ? 'grumbling' : T.mood > 20 ? 'angry' : 'on the edge of revolt';
        const est = T.fiefs.reduce((a, f) => a + CAR.FIEFS[f].base, 0) * CAR.TAXES[T.tax].mul * (0.55 + T.mood / 220);
        h += `<p>Your lands: ${T.fiefs.map((f) => esc(CAR.FIEFS[f].name)).join(', ')}. Your people are <b>${mood}</b> (${Math.round(T.mood)}/100).</p>
          <div class="row"><label class="inline">Taxes ${sel('data-tax', T.tax, Object.entries(CAR.TAXES).map(([k, x]) => [k, x.name]))}</label><span class="muted">about ${fmtCoins(Math.round(est))} a day. Heavier taxes pay more and anger your people; light taxes win them over.</span></div>`;
      }
      if (T.levy && !T.levy.choice) h += `<div class="pcard"><b>The levy for the war</b><p>The Crown demands your contribution to the war by ${fmtDate(T.levy.by)}.</p><div class="row">${CAR.levyOptions(S).map((o) => `<button class="btn" data-levy="${o.id}" title="${esc(o.note)}" ${o.cost && S.coin < o.cost ? 'disabled' : ''}>${esc(o.label)}</button>`).join('')}</div><p class="muted">${CAR.levyOptions(S).map((o) => `${esc(o.label)}: ${esc(o.note)}`).join('<br>')}</p></div>`;
      else if (T.levy?.choice) h += `<p class="muted">The levy: you chose to ${{ men: 'send men from your lands', scutage: 'pay scutage', serve: 'serve in person', refuse: 'refuse' }[T.levy.choice]}.${T.levy.choice === 'serve' && !T.levy.reported ? ` Report at the war camp on the Katze Plains by ${fmtDate(T.levy.by)}.` : ''}</p>`;
      if (T.cede && !T.cede.choice) h += `<div class="pcard"><b>A new king</b><p>E-Rantel and the lands around it now belong to the Sorcerer King. Decide by ${fmtDate(T.cede.by)}.</p><div class="row"><button class="btn" data-cede="swear">Swear fealty to the Sorcerer King (keep your lands)</button><button class="btn" data-cede="loyal">Stay loyal to the Crown (lose your lands)</button></div></div>`;
    } else h += CAR.realmNow(S) === 'sorcerer'
      ? '<p class="muted">You are a commoner. E-Rantel is the Sorcerer King\'s now: its mayor puts forward those who would serve him as his nobles.</p>'
      : '<p class="muted">You are a commoner. The mayor of E-Rantel forwards petitions for titles to the Crown, and knows which lords sell patents.</p>';
    if (S.petition) h += `<p>Your petition to be made ${esc(CAR.titleName(S, S.petition.id))} will be answered by ${fmtDate(S.petition.due)}.</p>`;
    const nt = CAR.nextTitle(S);
    if (nt && !S.petition) h += `<details><summary>Next: ${esc(CAR.titleName(S, nt))} (petition to ${CAR.realmNow(S) === 'sorcerer' ? 'the Sorcerer King' : 'the Crown'}, ${fmtCoins(CAR.TITLES[nt].fee)})</summary>${reqs(CAR.titleCheck(S, nt, 'merit', g.careerCtx()))}</details>`;

    // ---- trade
    h += `<h3>${icon('coin')} Trade</h3>`;
    if (!B.licence) h += '<p class="muted">You need a trading licence from the city hall in E-Rantel to keep a shop or run wagons.</p>';
    else {
      const invOpts = S.inv.filter((x) => ITEMS[x.id] && ITEMS[x.id].type !== 'quest').map((x) => [x.id, `${ITEMS[x.id].name} ×${x.n}`]);
      const clerks = [['', 'Nobody (closed while you are away)'], ['hired', `A hired clerk (${CAR.CLERK_WAGE}c a day)`], ...Object.entries(S.made || {}).filter(([id, m]) => m.job === 'merchant' && !m.gone && S.companions[id]).map(([id]) => [id, `${S.companions[id].name} (your merchant)`])];
      const shops = Object.entries(B.shops);
      if (!shops.length) h += '<p class="muted">No shop yet. Rent or buy premises from the mayor of E-Rantel, the chief of Carne or the keeper of the waystation.</p>';
      for (const [pid, sh] of shops) {
        const P = CAR.PREMISES[pid], present = here === P.place;
        h += `<div class="pcard" data-focus="shop:${pid}"><b>${esc(P.name)}</b> <small>till ${fmtCoins(Math.round(sh.till))} · standing ${Math.round(sh.rep)}/100 · ${sh.sold} sold so far${sh.debt ? ` · <span class="warn">rent owed ${fmtCoins(sh.debt)}</span>` : ''}</small>
          ${sh.lastDay ? `<p class="muted">Yesterday: ${esc(sh.lastDay)}</p>` : ''}
          <div class="row"><label class="inline">Prices ${sel(`data-markup="${pid}"`, sh.markup, [[0, 'At market'], [0.1, '+10%'], [0.15, '+15%'], [0.25, '+25%'], [0.4, '+40%'], [0.6, '+60%']])}</label>
          <label class="inline">Behind the counter ${sel(`data-clerk="${pid}"`, sh.clerk || '', clerks)}</label></div>
          <table class="tbl"><tr><th>Goods</th><th>In stock</th><th>Price</th><th></th></tr>${sh.stock.map((st) => `<tr><td>${esc(ITEMS[st.id].name)}</td><td>${st.n}</td><td>${fmtCoins(CAR.shopPrice(S, pid, st.id))}</td><td>${present ? `<button class="btn" data-unstock="${pid}|${st.id}">Take back</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">Empty shelves.</td></tr>'}</table>
          ${present ? `<div class="row">${invOpts.length ? `${sel(`data-stockid="${pid}"`, '', invOpts)}<input type="number" min="1" value="1" data-stockn="${pid}" style="width:64px"><button class="btn" data-stock="${pid}">Put on the shelves</button>` : '<span class="muted">Nothing in your pack to sell.</span>'}${sh.till >= 1 ? `<button class="btn primary" data-till="${pid}">Empty the till (${fmtCoins(Math.round(sh.till))})</button>` : ''}</div>` : `<p class="muted">Go to ${esc(CAR.placeName(P.place))} to restock it or empty the till.</p>`}</div>`;
      }
      // wagons
      h += `<h4>${icon('wagon')} Wagons</h4>`;
      const yard = ['erantel', 'carne', 'waystation'].includes(here);
      if (!B.wagons.length) h += '<p class="muted">No wagons. Buy a wagon and team at the carters\' yard in E-Rantel, Carne or the waystation.</p>';
      this.cplan ||= {};
      for (const w of B.wagons) {
        const Tr = w.trip, present = !Tr && here === w.at;
        const cargo = w.cargo.map((c) => `${esc(ITEMS[c.id].name)} ×${c.n}${present ? ` <button class="btn mini" data-unload="${w.id}|${c.id}">Unload</button>` : ''}`).join(', ') || 'empty';
        const ridePct = Tr?.ride ? Math.round(100 * Tr.ride.s / Math.max(1, Tr.ride.len || 1)) : 0;
        h += `<div class="pcard"><b>${esc(w.name)}</b> <small>${Tr?.ride?.sold ? `pulled in at ${esc(CAR.placeName(Tr.to))}, waiting for your word` : Tr?.ride ? `with you on the road ${Tr.ride.dir === 'out' ? 'to ' + esc(CAR.placeName(Tr.to)) : 'home to ' + esc(CAR.placeName(Tr.from))}, ${ridePct}% of the way` : Tr ? (Tr.stage === 'out' ? `bound for ${esc(CAR.placeName(Tr.to))}, selling there ${fmtDate(Tr.arrive)}` : `coming back from ${esc(CAR.placeName(Tr.to))}, due ${fmtDate(Tr.back)}`) + (CAR.loneWhere(Tr, S.t) ? `; now ${esc(CAR.loneWhere(Tr, S.t))}` : '') : `at ${esc(CAR.placeName(w.at))}`} · ${CAR.cargoCount(w)}/${CAR.WAGON_CAP} goods</small><p>Cargo: ${cargo}</p>`;
        if (present) {
          const pl = (this.cplan[w.id] ||= { dest: '', guards: 2, escorts: [], budget: 0 });
          const rs = CAR.routes(S, w.at, S.t);
          if (!pl.dest || !rs.some((r) => r.id === pl.dest)) pl.dest = rs.find((r) => r.open)?.id || '';
          const plan = CAR.caravanPlan(S, w, pl.dest, pl, S.t);
          const party = S.party.filter((id) => S.companions[id] && !S.companions[id].waitAt && !S.companions[id].caravan);
          h += `${invOpts.length ? `<div class="row">${sel(`data-loadid="${w.id}"`, '', invOpts)}<input type="number" min="1" value="1" data-loadn="${w.id}" style="width:64px"><button class="btn" data-load="${w.id}">Load</button></div>` : ''}
            <div class="row"><label class="inline">To ${sel(`data-cdest="${w.id}"`, pl.dest, rs.map((r) => [r.id, `${r.name} (${r.days} day${r.days === 1 ? '' : 's'}${r.off ? ', beyond the map' : ''})${r.open ? '' : ' — closed'}`]))}</label>
            <label class="inline">Hired guards <input type="number" min="0" max="8" value="${pl.guards}" data-cguards="${w.id}" style="width:52px"></label>
            <label class="inline">Money to buy goods there <input type="number" min="0" step="50" value="${pl.budget}" data-cbudget="${w.id}" style="width:84px"></label></div>
            ${party.length ? `<div class="row">Escorts: ${party.map((id) => `<label class="chk"><input type="checkbox" data-cesc="${w.id}|${id}" ${pl.escorts.includes(id) ? 'checked' : ''}> ${esc(S.companions[id].name)}</label>`).join('')}</div>` : ''}
            <p class="muted">${plan.problems?.length && !plan.days ? '' : `${plan.days} day${plan.days === 1 ? '' : 's'} each way · guards' wages ${fmtCoins(plan.wages || 0)} · the cargo should fetch about ${fmtCoins(plan.value || 0)} there · risk of robbery about ${Math.round((plan.risk || 0) * 100)}% each way`}</p>
            ${plan.problems?.length ? reqs(plan) : ''}
            <div class="row"><button class="btn primary" data-send="${w.id}" ${plan.problems?.length ? 'disabled' : ''}>Send the wagon</button>${CAR.canRide(w.at, pl.dest) ? (() => { const rp = CAR.caravanPlan(S, w, pl.dest, { ...pl, ride: true }, S.t); return `<button class="btn" data-ride="${w.id}" ${rp.problems?.length ? 'disabled' : ''} title="${rp.off ? 'Ride beside it to the edge of the borderlands and on along the long road; sell in person when you arrive, and ride home with it' : 'Walk or ride beside it on the road; sell in person at the far end'}">Ride with it (risk about ${Math.round((rp.total ?? rp.risk ?? 0) * 100)}%${rp.off ? ' each way' : ''})</button>`; })() : ''}</div>`;
        } else if (Tr?.ride) h += `<div class="row"><button class="btn" data-sendon="${w.id}">${Tr.ride.sold ? 'Send it home on its own' : 'Send it on without you'}</button></div>`;
        else if (!Tr) h += `<p class="muted">Go to ${esc(CAR.placeName(w.at))} to load it or send it out.</p>`;
        h += '</div>';
      }
      if (yard && B.wagons.length < 4) h += `<div class="row"><button class="btn" data-wagon ${S.coin < CAR.WAGON_PRICE ? 'disabled' : ''}>Buy a wagon and team here (${fmtCoins(CAR.WAGON_PRICE)})</button></div>`;
      h += '<p class="muted">A wagon sells its cargo where it arrives (imported goods fetch more on this side of the border), spends your buying money on what is cheap there, and comes back. Robbers are the risk: hired guards and your own escorts lower it.</p>';
    }

    // ---- service
    h += `<h3>${icon('banner')} Service</h3>`;
    const s = S.service;
    if (s?.army) {
      const A = CAR.ARMIES[s.army], pq = CAR.promotionCheck(S);
      h += `<p><b>${esc(CAR.rankName(S))}</b> in ${esc(A.name)} · ${s.merit} merit · pay owed ${fmtCoins(Math.round(s.owed))} · last reported ${fmtDate(s.lastReport)}</p>
        ${s.orders?.camp ? `<p class="warn">Orders: report to the war camp on the Katze Plains by ${fmtDate(s.orders.by)}.${s.orders.reported ? ' You have reported. Battle orders for the companies are posted on the board in the command pavilion.' : ''}</p>` : ''}
        <p class="muted">Report in at least once a week (${s.army === 'kingdom' ? 'Captain Vogt, at the barracks in E-Rantel' : 'the Imperial officer at the waystation'}) or you will be listed as a deserter. Orders and promotions come from the same officer.</p>
        ${pq.next ? `<details><summary>Next rank: ${esc(pq.next.name)}</summary>${reqs(pq)}</details>` : ''}`;
    } else h += `<p class="muted">You serve no army. ${S.flags['erantel.sorcerer'] ? 'The Royal Army has left E-Rantel.' : 'The Royal Army recruits at the barracks in E-Rantel (Captain Vogt).'}${S.arcsDone?.ultimatum && dayOf(S.t) <= 163 ? ' An Imperial officer is hiring mercenaries at the waystation.' : ''}${s?.veteran ? ' You are a veteran of the Katze Plains.' : ''}</p>`;
    // ---- the Tomb
    const N = NZ.naz(S);
    if (N.stance || N.summonAt || S.flags['nazarick.seen']) {
      h += `<h3>${icon('skull')} The Great Tomb of Nazarick</h3>`;
      if (!N.stance) h += `<p class="muted">${N.summonAt ? 'You have asked to be seen. The Tomb will come to you when it wishes.' : 'You have seen the white tomb in the grassland. It has not decided what you are yet.'}</p>`;
      else {
        h += `<p><b>${esc(NZ.stanceName(S))}</b>${N.stance === 'servant' ? ` · rank <b>${esc(NZ.rankName(S))}</b> · favour ${Math.round(N.favor)}${N.rank < NZ.RANKS.length - 1 ? `/${NZ.RANKS[N.rank + 1].favor}` : ''} · failed orders ${N.failed}/3` : ''}${N.stance === 'trader' || NZ.canTrade(S) ? ` · traded ${fmtCoins(Math.round(N.traded))}` : ''}</p>`;
        if (N.stance === 'servant') h += `<p class="muted">${esc(NZ.RANKS[N.rank].perk)} Orders come from Lupusregina in Carne Village.</p>`;
        if (N.stance === 'trader') h += `<p class="muted">Lupusregina in Carne Village buys hides, herbs, ore, books and magic goods. This week the Tomb pays double for: ${NZ.requisitions(S.t).map((id) => esc(ITEMS[id].name)).join(', ')}.</p>`;
        if (N.stance === 'enemy' || N.heat > 0) h += `<p class="${N.heat >= 35 ? 'warn' : 'muted'}">The Tomb's attention: ${N.heat >= 60 ? 'it is hunting you' : N.heat >= 35 ? 'it is watching you' : N.heat > 10 ? 'it has noticed you' : 'none that you can feel'} (${Math.round(N.heat)}/100). It cools with time, faster abroad.${N.hunts ? ` You have survived ${N.hunts} of its hunters.` : ''}</p>`;
        if (N.stance === 'enemy') h += '<p class="muted">Father Anselm at the temple in E-Rantel passes on work for the Holy City.</p>';
      }
    }
    body.innerHTML = `<div class="career">${h}</div>`;
    this.segmentize($('.career', body), 'career');

    // ---- wiring
    const re = () => this.renderTab();
    body.querySelector('[data-tax]')?.addEventListener('change', (e) => { S.title.tax = e.target.value; re(); });
    this.bind(body, '[data-levy]', (d) => { const err = CAR.answerLevy(S, d.levy, S.t); if (err) this.toast(err); else g.journal('You answered the levy for the war.'); re(); });
    this.bind(body, '[data-cede]', (d) => { const err = CAR.answerCession(S, d.cede); if (err) this.toast(err); else g.journal(d.cede === 'swear' ? 'You swore fealty to the Sorcerer King.' : 'You stayed loyal to the Crown and gave up your lands.', true); re(); });
    body.querySelectorAll('[data-markup]').forEach((x) => x.addEventListener('change', () => { B.shops[x.dataset.markup].markup = +x.value; re(); }));
    body.querySelectorAll('[data-clerk]').forEach((x) => x.addEventListener('change', () => {
      const sh = B.shops[x.dataset.clerk], v = x.value || null;
      for (const o of Object.values(B.shops)) if (o !== sh && v && v !== 'hired' && o.clerk === v) o.clerk = null;
      for (const [id, m] of Object.entries(S.made || {})) if (m.shop === x.dataset.clerk) delete m.shop;
      sh.clerk = v; if (v && v !== 'hired' && S.made[v]) S.made[v].shop = x.dataset.clerk;
      re();
    }));
    this.bind(body, '[data-stock]', (d) => { const pid = d.stock, id = $(`[data-stockid="${pid}"]`, body).value, n = Math.max(1, +$(`[data-stockn="${pid}"]`, body).value || 1); const err = CAR.stockShop(S, pid, id, n); if (err) this.toast(err); re(); });
    this.bind(body, '[data-unstock]', (d) => { const [pid, id] = d.unstock.split('|'); const st = B.shops[pid].stock.find((x) => x.id === id); CAR.unstockShop(S, pid, id, st?.n || 0); re(); });
    this.bind(body, '[data-till]', (d) => { const sh = B.shops[d.till], c = Math.floor(sh.till); S.coin += c; sh.till -= c; g.sfx('coin'); this.toast(`+${fmtCoins(c)}`); re(); });
    this.bind(body, '[data-wagon]', () => { const err = CAR.buyWagon(S, here, S.t); if (err) this.toast(err); else { g.sfx('coin'); g.journal(`You bought a wagon and a team of horses at ${CAR.placeName(here)}.`); } re(); });
    this.bind(body, '[data-load]', (d) => { const w = B.wagons.find((x) => x.id === d.load), id = $(`[data-loadid="${w.id}"]`, body).value, n = Math.max(1, +$(`[data-loadn="${w.id}"]`, body).value || 1); const err = CAR.loadWagon(S, w, id, n); if (err) this.toast(err); re(); });
    this.bind(body, '[data-unload]', (d) => { const [wid, id] = d.unload.split('|'); const w = B.wagons.find((x) => x.id === wid), c = w.cargo.find((x) => x.id === id); CAR.unloadWagon(S, w, id, c?.n || 0); re(); });
    body.querySelectorAll('[data-cdest]').forEach((x) => x.addEventListener('change', () => { this.cplan[x.dataset.cdest].dest = x.value; re(); }));
    body.querySelectorAll('[data-cguards]').forEach((x) => x.addEventListener('change', () => { this.cplan[x.dataset.cguards].guards = clamp(+x.value || 0, 0, 8); re(); }));
    body.querySelectorAll('[data-cbudget]').forEach((x) => x.addEventListener('change', () => { this.cplan[x.dataset.cbudget].budget = Math.max(0, +x.value || 0); re(); }));
    body.querySelectorAll('[data-cesc]').forEach((x) => x.addEventListener('change', () => { const [wid, id] = x.dataset.cesc.split('|'), pl = this.cplan[wid]; pl.escorts = x.checked ? [...new Set([...pl.escorts, id])] : pl.escorts.filter((e) => e !== id); re(); }));
    this.bind(body, '[data-send]', (d) => {
      const w = B.wagons.find((x) => x.id === d.send), pl = this.cplan[w.id];
      const plan = CAR.caravanPlan(S, w, pl.dest, pl, S.t);
      const err = CAR.sendCaravan(S, w, plan, S.t);
      if (err) { this.toast(err); return; }
      g.entities.syncCompanions?.();
      g.journal(`${w.name} left for ${plan.name} with ${plan.guards} hired guard${plan.guards === 1 ? '' : 's'}${plan.escorts.length ? ` and ${plan.escorts.map((id) => S.companions[id].name).join(', ')}` : ''}.`, true);
      delete this.cplan[w.id];
      re();
    });
    // ride along: the wagon becomes a cart on the road (game/convoy.js); your party is its escort
    this.bind(body, '[data-ride]', (d) => {
      const w = B.wagons.find((x) => x.id === d.ride), pl = this.cplan[w.id];
      if (B.wagons.some((x) => x.trip?.ride)) { this.toast('You can only ride with one wagon at a time.'); return; }
      const plan = CAR.caravanPlan(S, w, pl.dest, { ...pl, ride: true }, S.t);
      const err = CAR.sendCaravan(S, w, plan, S.t);
      if (err) { this.toast(err); return; }
      delete this.cplan[w.id];
      g.startConvoy(w);
      re();
    });
    this.bind(body, '[data-sendon]', (d) => {
      const w = B.wagons.find((x) => x.id === d.sendon);
      if (g.convoy?.w === w) g.convoy.sendOn(); else { const home = w.trip?.ride?.sold; CAR.sendOn(S, w, S.t); g.journal(`${w.name} ${home ? 'sets off home' : 'goes on'} without you.`, true); }
      re();
    });
  }
  // Everyone you have met, as faces: how they feel about you at a glance, all of it on a tap
  tab_people(body) {
    const S = this.g.S;
    const met = Object.values(S.npcs).filter((n) => n.met).sort((a, b) => (b.aff - a.aff));
    const placeName = (k) => PLACES[k]?.name || REGIONS[k]?.name || k;
    // (Trap Trick: by night where she haunts, by day where she will be tonight: sim/traptrick.js ttWhere)
    const where = (n) => (n.id === TT_ID && ttWhere(S, n, placeName)) || (n.id === HS_ID && hsWhere(S, n, placeName)) || placeName(n.place);
    body.innerHTML = `<div class="row packbar"><h3 class="ph">People you have met <small>${met.length}</small></h3>${met.length > 6 ? `<input type="search" data-ppq placeholder="Search by name, title or place" value="${esc(this.ppq || '')}">` : ''}</div><div class="pgrid"></div>${this.g.wteams?.peopleHtml() || ''}`;
    const grid = $('.pgrid', body);
    const dv = (v) => clamp((v || 0) / 100, -1, 1);
    const draw = () => {
      const q = (this.ppq || '').toLowerCase();
      const xs = met.filter((n) => !q || [n.name, n.title || ROLE_INFO[n.role]?.title || '', where(n)].join(' ').toLowerCase().includes(q));
      grid.innerHTML = xs.map((n) => { const at = attitude(n), tr = trustOf(S, n) || 0; return `<button class="ptile ${n.alive ? '' : 'dead'}" data-pp="${esc(n.id)}"><span class="pface"><canvas></canvas><b>${esc((n.name || '?')[0])}</b></span><span class="pinfo"><b>${esc(n.name)}</b><small>${esc(n.title || ROLE_INFO[n.role]?.title || '')} · ${esc(where(n))}</small>
        <span class="patt"><em class="att-${esc(String(at).toLowerCase().replace(/[^a-z]/g, ''))}">${esc(at)}</em>${n.romance ? `<em class="rom">${icon('heart')} ${esc(ROMANCE_STAGE[n.romance])}</em>` : ''}${n.inParty ? `<em class="inp">${icon('users')} in your party</em>` : ''}${n.alive ? '' : '<em class="dead">dead</em>'}</span>
        <span class="pdb"><i title="Affection" class="aff ${n.aff < 0 ? 'neg' : ''}" style="--v:${Math.abs(dv(n.aff))}"></i><i title="Trust" class="tru ${tr < 0 ? 'neg' : ''}" style="--v:${Math.abs(dv(tr))}"></i></span></span></button>`; }).join('') || '<p class="muted">' + (met.length ? 'No one here matches.' : 'You have not spoken to anyone yet.') + '</p>';
      let k = 0;
      grid.querySelectorAll('[data-pp]').forEach((t) => { const cv = t.querySelector('canvas'), n = S.npcs[t.dataset.pp]; if (k++ < 12 && n.alive !== false && addFace(cv, () => modelForNPC(n), n.id)) t.classList.add('lit'); else cv.remove(); });
      this.bind(grid, '[data-pp]', (d, node) => {
        const n = S.npcs[d.pp];
        this.statPop(node, `<div class="stp-h">${icon('user')} ${esc(n.name)}</div><p>${esc(n.title || ROLE_INFO[n.role]?.title || '')} · ${esc(where(n))}${n.alive ? '' : ' · <span class="warn">dead</span>'}${n.inParty ? ' · in your party' : ''}</p>${n.id === TT_ID && ttWhere(S, n) ? `<p class="stp-d">${esc(TT_SEEK)}</p>` : ''}
          <div class="stp-from"><span>${esc(attitude(n))}</span><span>Affection <b>${n.aff}</b></span><span>Trust <b>${trustOf(S, n) || 0}</b></span>${n.fear ? `<span>Fear <b>${n.fear}</b></span>` : ''}${n.romance ? `<span>${icon('heart')} ${esc(ROMANCE_STAGE[n.romance])}</span>` : ''}</div>
          ${n.mem.length ? `<p class="stp-d">${n.mem.slice(-4).map((m) => esc(m.text)).join('<br>')}</p>` : ''}`, n.aff < 0 ? 'might' : 'fate');
      });
    };
    $('[data-ppq]', body)?.addEventListener('input', (e) => { this.ppq = e.target.value; draw(); });
    draw();
  }
  // Your own people: everything you have made, their jobs, and the ways you can make more.
  tab_followers(body) {
    const g = this.g, S = g.S;
    S.made ||= {};
    if (this.mk) { this.makeForm(body); return; }
    if (this.editMade) { this.editForm(body); return; }
    const cap = CR.capacity(S), w = g.creationWhere();
    const mine = Object.entries(S.made).filter(([id, m]) => !m.gone && S.companions[id]);
    const jobName = (j) => (j ? CR.NPC_TYPES[j].name : 'Waiting at home');
    const cards = mine.map(([id, m]) => {
      const c = S.companions[id], need = m.job === 'need', T = m.job && CR.NPC_TYPES[need ? m.now : m.job];
      const body = c.form ? c.form.replace('_', ' ') : c.monster ? `${MONSTERS[c.monster] ? `${monsterKind(MONSTERS[c.monster])}: ${MONSTERS[c.monster].name}` : c.monster} ${CH.totalLevel(c)}` : `${RACES[c.race].name} ${CH.buildLabel(c)}`;
      const state = m.pending ? `<span class="warn">Ready ${fmtDate(m.pending)} ${fmtClock(m.pending)}</span>` : need ? `${NEED.NEED_NAME}${m.method === 'lair' ? ' (for the lair)' : ''} · now ${esc(m.method === 'lair' ? ({ guard: 'standing guard', hunter: 'hunting', laborer: 'labouring' }[m.now] || m.now || 'resting') : CR.needVerb(m.now))}${m.why ? ` <small>— ${esc(m.why)}</small>` : ''}` : T ? `${esc(T.name)}${S.party.includes(id) ? ' · in your party' : T.where === 'with' ? (m.withYou !== false ? ' · with you' : ' · at home') : T.where === 'away' ? ' · out working' : ' · at home'}` : 'Waiting at home';
      return `<div class="pcard mk"><div class="mk-ic">${icon(T?.icon || 'home')}</div><div class="mk-main"><b>${esc(c.name)}</b> <small>${esc(body)} · Lv ${CH.totalLevel(c)} · ${esc(CR.METHODS[m.method]?.name || '')}${m.upkeep ? ` · upkeep ${m.upkeep}c/day` : ''}${m.mpReserve ? ` · binds ${m.mpReserve} MP` : ''}</small>
        <div class="muted">${state}</div>
        ${m.pending ? '' : `<div class="row"><label class="inline">Job <select data-job="${id}"><option value="">Wait at home</option>${NEED.canNeed(m) ? `<option value="need" ${need ? 'selected' : ''}>${NEED.NEED_NAME}: whatever is needed</option>` : ''}${(m.types || []).filter((t) => CR.NPC_TYPES[t]).map((t) => `<option value="${t}" ${m.job === t ? 'selected' : ''}>${esc(CR.NPC_TYPES[t].name)}</option>`).join('')}</select></label>
        ${T?.where === 'with' ? `<button class="btn" data-along="${id}">${m.withYou !== false ? 'Leave at home' : 'Bring along'}</button>` : ''}
        ${g.dressable(c) ? `<button class="btn" data-eqm="${id}">Equipment</button><button class="btn" data-aeone="${id}">Auto-equip</button>` : ''}
        <button class="btn" data-edm="${id}">${c.form || c.monster ? 'Personality' : 'Looks & personality'}</button>
        <button class="btn danger" data-rel="${id}">Release</button></div>`}
        ${c.traits?.length || c.personality ? `<div class="muted">${(c.traits || []).map((t) => `<b>${esc(PER.PERSONA[t]?.name || t)}</b>`).join(' · ')}${c.personality ? `${c.traits?.length ? ' — ' : ''}${esc(c.personality)}` : ''}</div>` : ''}</div></div>`;
    }).join('');
    const methods = Object.entries(CR.METHODS).map(([id, M]) => {
      const st = CR.status(S, id, w);
      return `<button class="mtile ${st.ok ? 'open' : 'locked'}" data-mtile="${id}"><span class="mt-ic">${icon(M.icon)}</span><b>${esc(M.name)}</b><small>${st.ok ? 'Ready: tap to create' : `${st.why.length} requirement${st.why.length > 1 ? 's' : ''} to meet`}</small></button>`;
    }).join('');
    body.innerHTML = `<h3 class="ph">Your people <span class="pips" title="${cap.used} of ${cap.max}">${Array.from({ length: Math.max(cap.max, cap.used) }, (_, i) => `<i class="${i < cap.used ? 'on' : ''}"></i>`).join('')}</span> <small>${cap.used}/${cap.max} creations</small> <button class="ibtn" data-howmany aria-label="How many">${icon('eye')}</button></h3>
      ${g.autoGroup('followers').length ? this.autoBtns('followers', 'your people') : ''}
      ${cards || '<p class="muted">No one yet.</p>'}
      <h3>Ways to create <small class="muted">each race and class has its own, with its own price · tap one</small></h3>
      <div class="mtiles">${methods}</div>
      <details class="types"><summary>What each kind of NPC does</summary>${Object.values(CR.NPC_TYPES).map((T) => `<p>${icon(T.icon)} <b>${esc(T.name)}</b> — ${esc(T.desc)}</p>`).join('')}</details>`;
    this.bind(body, '[data-howmany]', (d, n) => this.statPop(n, `<div class="stp-h">${icon('users')} How many</div><div class="stp-v">${cap.used}<small> of ${cap.max}</small></div><p class="stp-d">You can keep 1 creation, +1 per 5 levels, +2 with a home of your own and +3 as a guild leader. Guild members do not count. Workers live at your home and fill its storage chest each morning; merchants, couriers, scouts and spies work out in the world; mounts and familiars travel with you.</p>`, 'fate'));
    this.bind(body, '[data-mtile]', (d, n) => {
      const M = CR.METHODS[d.mtile], st = CR.status(S, d.mtile, w);
      const p = this.statPop(n, `<div class="stp-h">${icon(M.icon)} ${esc(M.name)}</div><p class="muted"><small>${esc(M.by)}</small></p><p>${esc(M.desc)}</p><p class="stp-d">Makes: ${st.opts.types.map((t) => esc(CR.NPC_TYPES[t]?.name || t)).join(', ')}</p>
        ${st.ok ? `<div class="row"><button class="btn primary" data-mk="${d.mtile}">${icon('spark')} Create…</button></div>` : `<ul class="reqs">${st.why.map((x) => `<li class="no">${esc(x)}</li>`).join('')}</ul>`}`, st.ok ? 'fate' : 'guard');
      this.bind(p, '[data-mk]', (dd) => { p.remove(); this.mk = dd.mk; this.mkst = null; this.renderTab(); });
    });
    body.querySelectorAll('[data-job]').forEach((sel) => sel.addEventListener('change', () => { const err = g.setJob(sel.dataset.job, sel.value || null); if (err) this.toast(err); this.renderTab(); }));
    this.bind(body, '[data-along]', (d) => { const m = S.made[d.along]; m.withYou = m.withYou === false; g.entities.syncCompanions?.(); this.renderTab(); });
    this.bind(body, '[data-eqm]', (d) => { this.sel = d.eqm; this.menuTab = 'inv'; this.renderTab(); this.markTab(); });
    this.bindAuto(body, 'followers', 'your people');
    // (someone of the story takes to the road, and can be found and asked back: sim/roamers.js)
    this.bind(body, '[data-rel]', (d) => { const nm = S.companions[d.rel].name; if (confirm(S.npcs[d.rel]?.story ? `Release ${nm}? They will take to the road, where you can find them and ask them back.` : `Release ${nm} for good?`)) { g.releaseMade(d.rel); this.renderTab(); } });
    this.bind(body, '[data-edm]', (d) => { this.editMade = d.edm; this.ed = null; this.renderTab(); });
  }
  // Rewrite someone you made, as Ainz rewrote Albedo's settings: name, looks, personality and setting.
  // They must be with you, or at home where you are (Game.rewriteMade).
  editForm(body) {
    const g = this.g, S = g.S, id = this.editMade, c = S.companions[id];
    if (!c) { this.editMade = null; return this.renderTab(); }
    const st = this.ed ||= { name: c.name, sex: c.sex, look: { ...c.look }, traits: [...(c.traits || [])], personality: c.personality || '', bio: c.bio || '' };
    const human = !c.form && !c.monster, near = g.canReachFollower(c);
    body.innerHTML = `<div class="row"><button class="btn" data-backed>${icon('back')} Back</button><h3 style="margin:0">${esc(c.name)} <small>${esc(RACES[c.race]?.name || '')} ${esc(CH.buildLabel(c))}</small></h3></div>
      ${near ? '' : `<p class="warn">${esc(c.name)} is not with you. Take them into your party, or go home to them, to change them.</p>`}
      <div class="formgrid"><label>Name <input id="edn" maxlength="30" value="${esc(st.name)}"></label>
        ${human ? `<label>Sex <select id="eds"><option value="f" ${st.sex === 'f' ? 'selected' : ''}>Female</option><option value="m" ${st.sex === 'm' ? 'selected' : ''}>Male</option></select></label>` : ''}</div>
      <h4>Appearance</h4>
      <div class="designer"><div class="pv-wrap" data-pv></div><div class="design-rows">${human ? `${this.lookRows(c.race, st.sex, st.look)}<p class="muted">Drag the figure to turn it.</p>` : '<p class="muted">Its body is its own kind\'s.</p>'}</div></div>
      ${this.personaHTML(st)}
      <label class="full">Backstory <textarea id="edb" maxlength="300">${esc(st.bio)}</textarea></label>
      <div class="row"><button class="btn primary" data-saveed ${near ? '' : 'disabled'}>${icon('check')} Rewrite them</button><button class="btn" data-backed>Cancel</button></div>`;
    const read = () => { st.name = $('#edn', body).value; const sx = $('#eds', body)?.value; if (sx && sx !== st.sex) { st.sex = sx; if (sx === 'f') st.look.beard = undefined; } st.bio = $('#edb', body).value; };
    const re = () => { read(); this.renderTab(); };
    $('#eds', body)?.addEventListener('change', re);
    this.bindLook(body, st.look, re);
    this.bindPersona(body, st, re);
    this.mountPortrait($('[data-pv]', body), { ...c, sex: st.sex, look: { ...st.look, sex: st.sex } });
    this.bind(body, '[data-backed]', () => { this.editMade = null; this.ed = null; this.renderTab(); });
    this.bind(body, '[data-saveed]', () => {
      read();
      const err = g.rewriteMade(id, st);
      if (err) { this.toast(err); return; }
      this.toast(`${st.name.trim()} is as you have written them.`);
      this.editMade = null; this.ed = null; this.renderTab();
    });
  }
  makeForm(body) {
    const g = this.g, S = g.S, id = this.mk, M = CR.METHODS[id];
    const w = g.creationWhere();
    const opts = CR.status(S, id, w).opts;
    const st = this.mkst ||= { name: '', sex: 'f', lvl: 1, type: opts.types[0], race: opts.races?.includes(S.player.race) ? S.player.race : opts.races?.[0], body: opts.bodies?.[0], cls: 'fighter', personality: '', bio: '', traits: [] };
    if (!opts.types.includes(st.type)) st.type = opts.types[0];
    if (OVERHAUL && opts.classes && !opts.classes.includes(st.cls)) st.cls = opts.classes[0];
    st.lvl = Math.max(1, Math.min(st.lvl, opts.maxLevel));
    // what it will be (race, body), and its looks: chosen as you chose your own, on a figure you can turn
    const made = (() => { try { return M.make(S, st) || {}; } catch { return {}; } })();
    const race = made.race || st.race || 'human', human = !made.form && !made.monster;
    if (!st.look || st.lookRace !== race) { st.look = this.lookFor(race, st.sex); st.lookRace = race; }
    const q = CR.quote(S, id, st, w);
    const have = (it) => S.inv.find((x) => x.id === it)?.n || 0;
    const price = [
      q.coin ? `<li class="${S.coin >= q.coin ? 'ok' : 'no'}">${fmtCoins(q.coin)} <small>(you have ${fmtCoins(S.coin)})</small></li>` : '',
      ...q.items.map(([it, n]) => `<li class="${have(it) >= n ? 'ok' : 'no'}">${n} × ${esc(ITEMS[it]?.name || it)} <small>(you have ${have(it)})</small></li>`),
      q.mp ? `<li class="${S.player.mp >= q.mp ? 'ok' : 'no'}">${q.mp} MP</li>` : '',
      q.mpReserve ? `<li>${q.mpReserve} of your maximum MP stays bound while it serves</li>` : '',
      q.hpPct ? `<li>${Math.round(q.hpPct * 100)}% of your HP${q.injured ? ', wounded until you sleep eight hours (or the day ends)' : ''}</li>` : '',
      q.xp ? `<li class="${S.player.xp >= q.xp ? 'ok' : 'no'}">${q.xp} experience <small>(you have ${Math.floor(S.player.xp)} saved)</small></li>` : '',
      q.karma ? `<li>Karma ${q.karma > 0 ? '+' : ''}${q.karma}</li>` : '',
      q.budget ? `<li>${q.budget} guild level budget</li>` : '',
      q.lairBudget ? `<li>${q.lairBudget} lair level budget</li>` : '',
      q.hours ? `<li>${q.hours} hours of work, now</li>` : '',
      q.days ? `<li>Ready in ${q.days} days</li>` : '',
      q.upkeep ? `<li>Upkeep ${q.upkeep} copper a day</li>` : '<li>No upkeep</li>',
      q.chance != null ? `<li>Chance of success ${Math.round(q.chance * 100)}% (the price is paid either way)</li>` : '',
    ].filter(Boolean).join('');
    const chips = (name, list, label, cur) => `<div class="lookrow"><span>${label}</span>${list.map((v) => `<button class="sbtn ${cur === v ? 'on' : ''}" data-${name}="${v}">${esc(label === 'Race' ? RACES[v].name : label === 'Class' ? CR.jobName(v) : label === 'Body' ? v.replace('_', ' ') : CR.NPC_TYPES[v].name)}</button>`).join('')}</div>`;
    const goals = OVERHAUL && M.goals, known = goals ? knownJobs(S) : []; // (an end goal to choose: goalpick.js)
    const taughtNote = goals ? '<p class="muted">Every base class that you, or anyone in your party, guild or lair, has learned. Hold one to see what it teaches.</p>' : '';
    body.innerHTML = `<div class="row"><button class="btn" data-backmk>${icon('back')} Back</button><h3 style="margin:0">${icon(M.icon)} ${esc(M.name)}</h3></div>
      <p class="muted">${esc(M.desc)}</p>
      ${chips('type', opts.types, 'Kind', st.type)}
      <p class="muted">${esc(CR.NPC_TYPES[st.type].desc)}</p>
      ${opts.bodies ? chips('body', opts.bodies, 'Body', st.body) : ''}
      ${opts.races ? chips('race', opts.races, 'Race', st.race) : ''}
      <div data-goalwrap>${opts.classes ? chips('cls', opts.classes, 'Class', st.cls) + taughtNote : ''}
      ${goals ? `<div data-goalbox>${GP.goalHTML({ ...st, race }, known)}</div>` : ''}</div>
      <div class="formgrid">
        <label>Name <input id="mkn" maxlength="30" value="${esc(st.name)}" placeholder="Name them"></label>
        <label>Sex <select id="mks"><option value="f" ${st.sex === 'f' ? 'selected' : ''}>Female</option><option value="m" ${st.sex === 'm' ? 'selected' : ''}>Male</option></select></label>
        <label>Level (1–${opts.maxLevel}) <input id="mkl" type="number" min="1" max="${opts.maxLevel}" value="${st.lvl}"></label>
      </div>
      <h4>Appearance</h4>
      <div class="designer"><div class="pv-wrap" data-pv></div><div class="design-rows">${human ? `${this.lookRows(race, st.sex, st.look)}<div class="row"><button class="btn mini" data-rand>Randomise</button></div><p class="muted">Drag the figure to turn it.</p>` : `<p class="muted">A ${esc((made.form || made.monster || '').replace('_', ' '))} has its own kind's body. You choose what it is like inside.</p>`}</div></div>
      ${this.personaHTML(st)}
      <div class="price"><h4>Price</h4><ul class="reqs">${price}</ul>${q.notes.map((n) => `<p class="muted">${esc(n)}</p>`).join('')}
      <ul class="reqs" data-mkprob>${q.problems.map((p) => `<li class="no">${esc(p)}</li>`).join('')}</ul></div>
      <div class="row"><button class="btn primary" data-domk ${q.problems.length ? 'disabled' : ''}>${icon('check')} Create</button></div>`;
    const read = () => { st.name = $('#mkn', body).value; const sx = $('#mks', body).value; if (sx !== st.sex) { st.sex = sx; if (sx === 'f') st.look.beard = undefined; } st.lvl = Math.round(+$('#mkl', body).value || 1); };
    // typing a name updates what is still missing in place: redrawing the form as the box loses focus would swallow
    // the tap that took the focus away (on a chip, or Create)
    $('#mkn', body).addEventListener('input', () => {
      st.name = $('#mkn', body).value;
      const pr = CR.quote(S, id, st, w).problems;
      $('[data-mkprob]', body).innerHTML = pr.map((p) => `<li class="no">${esc(p)}</li>`).join('');
      $('[data-domk]', body).disabled = !!pr.length;
    });
    for (const sel of ['#mks', '#mkl']) $(sel, body)?.addEventListener('change', () => { read(); this.renderTab(); });
    const re = () => { read(); this.renderTab(); };
    this.bindLook(body, st.look, re, () => { st.look = this.lookFor(race, st.sex); });
    this.bindPersona(body, st, re);
    this.mountPortrait($('[data-pv]', body), { id: 'pv_made', race, sex: st.sex, look: { ...st.look, ...(made.look || {}), sex: st.sex }, equip: {}, form: made.form || null, monster: made.monster || null });
    for (const k of ['type', 'body', 'race', 'cls']) this.bind(body, `[data-${k}]`, (d) => { read(); st[k] = d[k]; this.renderTab(); });
    if (goals) {
      st.goalSet = re;
      GP.bindGoal(this, $('[data-goalbox]', body), st, re);
      this.hold($('[data-goalwrap]', body), '[data-cls]', (d) => { if (CLASSES[d.cls]) this.classLevelsPop(d.cls, { race, sex: st.sex, classes: {}, learned: [], traits: [] }); });
    }
    this.bind(body, '[data-backmk]', () => { this.mk = null; this.renderTab(); });
    this.bind(body, '[data-domk]', () => {
      read();
      const res = g.createNPC(id, { ...st, look: { ...st.look, sex: st.sex } });
      if (res.err) { this.toast(res.err); this.renderTab(); return; }
      if (res.failed) { this.toast(res.msg, 5000); this.renderTab(); return; }
      this.toast(`${st.name} has joined you.`);
      this.mk = null; this.mkst = null; this.renderTab();
    });
  }
  tab_guild(body) {
    const g = this.g, S = g.S;
    if (S.coopMember?.kind === 'lair') {
      const m = S.coopMember, C = g.coop;
      const players = C.guild.members(m.lead).map(p => esc(p.name));
      const residents = Object.values(S.npcs).filter(n => n.lairNPC && n.title === m.name && n.alive).map(n => esc(n.name));
      body.innerHTML = `<h3>${esc(m.name)}</h3><p>Leader · <b>${esc(C.nameOf(m.lead))}</b> · ${C.person(m.lead) ? 'Online' : 'Away'}</p>
        <h4>Player members</h4><p>${players.join(' · ') || esc(S.player.name)}</p>
        <h4>Residents</h4><p>${residents.join(' · ') || 'No known residents'}</p>
        <p class="muted">Rest here or stand guard while away. When someone yields, you can propose a recruit to your online leader. The leader approves recruits and manages the lair.</p>`;
      return;
    }
    if (S.lair) return this.tab_lair(body);
    if (!S.guild) {
      const req = g.guildRequirements();
      const lair = LR.canHold(S).ok ? `<h3>Take a lair</h3><p>Your people can hold a lair instead: a place a monster holds by strength (${Object.values(LR.LAIRS).filter((D) => !D.late).map((D) => esc(D.name)).join(', ')}, and late on the strongholds of the Katze fog). Beat its master in it, and you may take it: its followers submit, and you rule it alone, with no city to tax it or defend it. A lair or a guild, never both.</p>` : '';
      body.innerHTML = `${lair}<h3>Found a guild</h3><p>A guild is a home and a banner. With one, you can create your own guild NPCs — loyal companions designed by you — and lead a larger party.</p>
        <ul class="reqs">${req.map((r) => `<li class="${r.ok ? 'ok' : 'no'}">${esc(r.text)}</li>`).join('')}</ul>
        <label>Guild name <input id="gname" maxlength="40" placeholder="Name your guild"></label>
        <div class="row"><button class="btn primary" data-found ${req.every((r) => r.ok) ? '' : 'disabled'}>Found guild</button></div>`;
      this.bind(body, '[data-found]', () => { const err = g.foundGuild($('#gname', body).value); if (err) this.toast(err); this.renderTab(); });
      return;
    }
    const B = g.guildBudget(), land = S.guild.base === 'estate';
    // a guild seated on your land: its Base tile is the road there (#361), as the Land tab's Travel button
    const landWhy = land ? g.landTripProblem() : 'no land', landGo = land && !landWhy;
    const st = this.gn ||= { name: '', race: 'human', sex: 'f', cls: 'fighter', lvl: 1, karma: 0, personality: '', bio: '', traits: [] };
    st.lvl = Math.min(st.lvl, Math.max(1, Math.min(B.maxLevel, B.total - B.used)));
    if (OVERHAUL && !CR.jobChoices(S).includes(st.cls)) st.cls = CR.jobChoices(S)[0];
    const baseName = land ? 'the manor house on your land' : `${esc(PROPERTIES[S.guild.base]?.name || S.guild.base || '?')}${S.house !== S.guild.base ? ' <span class="warn">(you no longer own it)</span>' : ''}`;
    const baseNote = land ? 'On your land each room is a building of its own, put up on a lot from the Land tab. Your people live in the barracks there (else the manor) and work in the rooms for their jobs.' : S.house === S.guild.base ? `The rooms are dug out under the house: a stair goes down from its floor. Your people work in the rooms for their jobs.${EST.manor(S) ? ' With a manor on your land, you can move the guild\'s seat there from the Land tab, and put the rooms up as buildings of their own.' : ''}` : '';
    const idleHome = GB.idleAtBase(S).map((c) => esc(c.name)).join(', ') || 'none';
    const tile = (k, ic, n, v, f, fam, sub = '') => `<button class="ltile fam-${fam}" data-gst="${k}">${icon(ic)}<span><small>${n}</small><b>${v}</b>${f != null ? `<span class="ltr"><i style="--f:${clamp(f, 0, 1)}"></i></span>` : ''}${sub ? `<em>${sub}</em>` : ''}</span></button>`;
    const members = S.guild.members.map((id) => [id, S.companions[id]]).filter(([, c]) => c);
    body.innerHTML = `<h3 class="ph">${esc(S.guild.name)} <small>founded ${fmtDate(S.guild.founded)}</small></h3>
      ${this.coopBandLine?.() || ''}
      <div class="ltiles">${tile('base', 'castle', 'Base', `<span class="lv-s">${land ? 'Your land' : esc(PROPERTIES[S.guild.base]?.name || S.guild.base || '?')}</span>`, null, 'fate', S.house !== S.guild.base && !land ? '<span class="warn">you no longer own it</span>' : landGo ? `tap to travel there · ${EST.travelHours(S)} hours` : '')}${tile('party', 'users', 'Party size', g.maxParty() + 1, null, 'swift')}${tile('budget', 'star', 'NPC level budget', `${B.used}<small> of ${B.total}</small>`, B.total ? B.used / B.total : 0, 'arcane')}${tile('upkeep', 'coin', 'Upkeep a day', fmtCoins(GB.upkeep(S)), null, 'might', S.guild.unpaid ? '<span class="warn">unpaid: the rooms stand empty</span>' : '')}${GB.built(S, 'vault') || S.guild.treasury ? tile('vault', 'crown', 'Treasury', fmtCoins(S.guild.treasury || 0), null, 'fate') : ''}</div>
      ${GB.built(S, 'vault') || S.guild.treasury ? `<div class="row" data-focus="treasury"><button class="btn mini" data-dep="100">Deposit 100</button> <button class="btn mini" data-dep="1000">Deposit 1000</button> <button class="btn mini" data-wd="${S.guild.treasury || 0}">Withdraw all</button></div>` : ''}
      <h4 data-focus="rooms">Rooms of the base <small class="muted">tap one</small></h4>
      <div class="btiles">${GB.ORDER.map((id) => { const U = GB.UPGRADES[id], has = S.guild.rooms?.[id], pr = GB.buildCheck(S, id); return `<button class="btile ${has ? 'built' : land || !pr.length ? 'ok' : 'no'}" data-groom="${id}"><i class="bpic" data-pic="guild:${id}"></i><b>${esc(U.name)}</b><small>${has ? (S.guild.unpaid ? 'built · not staffed' : 'built') : `${fmtCoins(U.cost)} · level ${U.lvl}`}</small></button>`; }).join('')}</div>
      <h4>Members <small>${members.length}</small></h4>
      ${members.length ? `<div class="row"><button class="btn" data-stripall="guild" ${g.gearWorn(members.map(([, c]) => c)) ? '' : 'disabled'} title="Take off everything the guild's members wear and put it in your pack">Remove all</button></div>` : ''}
      <div class="pgrid gmembers">${members.map(([id, c]) => `<div class="ptile ${S.npcs[id]?.alive === false ? 'dead' : ''}" data-gm="${esc(id)}"><span class="pface"><canvas></canvas><b>${esc((c.name || '?')[0])}</b></span><span class="pinfo"><b>${esc(c.name)}</b><small>${esc(RACES[c.race].name)} ${esc(CH.buildLabel(c))}</small><span class="patt"><em>karma ${c.karma}</em>${S.party.includes(id) ? `<em class="inp">${icon('users')} with you</em>` : ''}${S.npcs[id]?.alive === false ? '<em class="dead">dead</em>' : ''}</span></span></div>`).join('') || '<p class="muted">No guild NPCs yet.</p>'}</div>
      <div class="row"><button class="btn primary" data-gofollow>${icon('people')} Commission a member (any race, class and job)</button></div>
      <div class="gshelf"></div>`;
    let fk = 0;
    this.bind(body, '[data-stripall="guild"]', () => this.stripAll(members.map(([, c]) => c), "the guild's members", 'guild'));
    body.querySelectorAll('[data-gm]').forEach((t) => { const c = S.companions[t.dataset.gm], cv = t.querySelector('canvas'); if (fk++ < 12 && S.npcs[t.dataset.gm]?.alive !== false && addFace(cv, () => modelForChar(c), t.dataset.gm)) t.classList.add('lit'); else cv.remove(); });
    const GST = {
      base: ['castle', 'Base', `<p>${baseName}</p>${land && landWhy && !g.city?.estate ? `<p class="warn">${esc(landWhy)}</p>` : ''}${baseNote ? `<p class="stp-d">${baseNote}</p>` : ''}`, 'fate'],
      party: ['users', 'Party size', `<div class="stp-v">${g.maxParty() + 1}</div><p class="stp-d">How many walk with you, you included.</p>`, 'swift'],
      budget: ['star', 'NPC level budget', `<div class="stp-v">${B.used}<small> of ${B.total}</small></div><p class="stp-d">The levels your guild's NPCs may have between them. It grows with your level.</p>`, 'arcane'],
      upkeep: ['coin', 'Upkeep', `<div class="stp-v">${fmtCoins(GB.upkeep(S))}<small> a day</small></div>${S.guild.unpaid ? '<p class="warn">Unpaid: the rooms stand empty.</p>' : ''}<p class="stp-d">Members at the base without a job: ${idleHome}.</p>`, 'might'],
      vault: ['crown', 'Treasury', `<div class="stp-v">${fmtCoins(S.guild.treasury || 0)}</div>`, 'fate'],
    };
    this.bind(body, '[data-gst]', (d, n) => {
      if (d.gst === 'base' && landGo) { const w = g.goToLand(); if (w) this.toast(w); return; } // on the road to your land
      const [ic, t, html, fam] = GST[d.gst]; this.statPop(n, `<div class="stp-h">${icon(ic)} ${t}</div>${html}`, fam);
    });
    this.bind(body, '[data-groom]', (d, n) => {
      const id = d.groom, U = GB.UPGRADES[id], has = S.guild.rooms?.[id], pr = GB.buildCheck(S, id);
      const pop = this.statPop(n, `<div class="stp-h">${icon('castle')} ${esc(U.name)}</div><p><small>${has ? (S.guild.unpaid ? 'Built · not staffed' : 'Built') : `${fmtCoins(U.cost)} · then ${U.upkeep}c a day · level ${U.lvl}`}</small></p><p class="stp-d">${esc(U.desc)}</p>
        ${has ? '' : land ? `<div class="row"><button class="btn primary" data-landroom="${id}">Build it on your land</button></div>` : pr.length ? `<p class="warn">${esc(pr.join(' '))}</p>` : `<div class="row"><button class="btn primary" data-room="${id}">Build</button></div>`}`, has ? 'xp' : pr.length && !land ? 'guard' : 'fate');
      this.bind(pop, '[data-room]', (dd) => { pop.remove(); if (GB.build(S, dd.room, S.t)) { g.sfx('levelup'); g.journal(`The guild's ${GB.UPGRADES[dd.room].name.toLowerCase()} ${dd.room === 'workshop' ? 'are' : 'is'} built.`, true); } else this.toast(GB.buildCheck(S, dd.room)[0] || 'Cannot build that.'); this.renderTab(); });
      this.bind(pop, '[data-landroom]', () => { pop.remove(); this.menuTab = 'land'; this.landLot = EST.lotsOf(S).findIndex((l) => !l); this.renderTab(); this.markTab(); });
    });
    // the quick commission, a long form, in a box of its own
    const read = () => { st.name = $('#gnn', body).value; st.race = $('#gnr', body).value; st.sex = $('#gns', body).value; st.cls = $('#gnc', body).value; st.lvl = +$('#gnl', body).value || 1; st.karma = +$('#gnk', body).value; st.personality = $('#pset', body).value; st.bio = $('#gnb', body).value; $('#gcost', body).textContent = fmtCoins(g.guildNPCCost(st.lvl)); };
    this.boxShelf(body.querySelector('.gshelf'), 'guild', [
      { id: 'quick', ic: 'spark', n: 'Quick form', count: `${fmtCoins(g.guildNPCCost(st.lvl))} at level ${st.lvl}`, html: () => `
      <div class="formgrid">
        <label>Name <input id="gnn" maxlength="30" value="${esc(st.name)}"></label>
        <label>Race <select id="gnr">${RACE_ORDER.map((r) => `<option value="${r}" ${st.race === r ? 'selected' : ''}>${RACES[r].name}</option>`).join('')}</select></label>
        <label>Sex <select id="gns"><option value="f" ${st.sex === 'f' ? 'selected' : ''}>Female</option><option value="m" ${st.sex === 'm' ? 'selected' : ''}>Male</option></select></label>
        <label>Class <select id="gnc">${CR.jobChoices(S).filter((c) => OVERHAUL || CH.classAllowed(st.race, c)).map((c) => `<option value="${c}" ${st.cls === c ? 'selected' : ''}>${esc(CR.jobName(c))}</option>`).join('')}</select></label>
        ${OVERHAUL ? '<label>End goal: class <select id="gngj"></select></label>\n        <label>End goal: race <select id="gngr"></select></label>' : ''}
        <label>Level <input id="gnl" type="number" min="1" max="${B.maxLevel}" value="${st.lvl}"></label>
        <label>Karma <select id="gnk">${[[-500, 'Extremely evil'], [-200, 'Evil'], [0, 'Neutral'], [200, 'Good'], [500, 'Extremely good']].map(([v, n]) => `<option value="${v}" ${st.karma === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <label class="full">Backstory <textarea id="gnb" maxlength="300">${esc(st.bio)}</textarea></label>
      </div>
      ${this.personaHTML(st)}
      <p class="muted">A quick commission gets a random face. To design their looks, use Commission a member above, or change them later from Followers.</p>
      <p>Cost: <b id="gcost">${fmtCoins(g.guildNPCCost(st.lvl))}</b> · You have ${fmtCoins(S.coin)}</p>
      <div class="row"><button class="btn primary" data-mk>Create NPC</button></div>`,
        bind: (pn) => {
          pn.querySelectorAll('input,select,textarea').forEach((i) => i.addEventListener('change', read));
          // (the true awakenings of the class and race chosen: the first of each unless you say)
          const goals = () => {
            if (!OVERHAUL) return;
            const now = GP.goalNow(st), L = GP.goalLists(st);
            for (const [sel, k] of [['#gngj', 'job'], ['#gngr', 'race']]) { const n = $(sel, pn); n.innerHTML = L[k].map(([id, name]) => `<option value="${id}" ${now[k] === id ? 'selected' : ''}>${esc(name)}</option>`).join('') || '<option value="">None</option>'; n.disabled = !L[k].length; }
            st.goal = { job: now.job, race: now.race };
          };
          for (const sel of ['#gnr', '#gns', '#gnc']) $(sel, pn).addEventListener('change', goals);
          for (const [sel, k] of [['#gngj', 'job'], ['#gngr', 'race']]) $(sel, pn)?.addEventListener('change', (e) => { st.goal = { ...st.goal, [k]: e.target.value }; });
          goals();
          this.bindPersona(pn, st, () => { read(); this.renderTab(); });
          this.bind(pn, '[data-mk]', () => {
            read();
            const res = g.createNPC('guild', { ...st, type: 'fighter', look: { ...LK.randomLook(st.race, st.sex), sex: st.sex } });
            if (res.err) this.toast(res.err); else { const c = S.companions[res.id]; if (c) { c.karma = st.karma; c.personality = st.personality; c.bio = st.bio; c.traits = PER.cleanTraits(st.traits); } this.gn = null; this.renderTab(); }
          });
        } },
    ]);
    this.bind(body, '[data-dep]', (d) => { const n = GB.deposit(S, +d.dep); if (n) g.sfx('coin'); else this.toast('The vault is not built or staffed.'); this.renderTab(); });
    this.bind(body, '[data-wd]', (d) => { if (GB.withdraw(S, +d.wd)) g.sfx('coin'); this.renderTab(); });
    this.bind(body, '[data-gofollow]', () => { this.menuTab = 'followers'; this.mk = 'guild'; this.mkst = null; this.renderTab(); this.markTab(); });
  }
  // Your lair (rpg/lair.js): its people and their ranks, what they do, the rooms dug out of it, and its hoard.
  tab_lair(body) {
    const g = this.g, S = g.S, L = S.lair, D = LR.LAIRS[L.id], at = g.atLair(40);
    const name = (id) => esc(S.companions[id]?.name || id);
    if (L.lost) {
      const by = L.lost.by;
      body.innerHTML = `<h3>${esc(D.name)} <small>held against you</small></h3>
        <p class="warn">${name(by)} has held ${esc(D.name)} since ${fmtDate(L.lost.t)}${L.lost.stepped ? ', since you stepped down' : ', since they beat you for it'}. Everyone in it answers to them now.</p>
        <p>Go there to take it back: ${name(by)} and those who stand with them will fight you for it. Win, and it is yours again, with everything dug out of it and everyone in it. Or take another lair (beat its master in it): ${esc(D.name)} is let go for good, and those you raised yourself and those of the story come to you there.</p>
        <div class="row"><button class="btn" data-lgive>Give up your claim for good</button></div>
        ${this.lairLog(L)}`;
      this.bind(body, '[data-lgive]', () => { if (confirm(`Give up ${D.name} for good? Its people scatter, and it is the wild's again.`)) { g.lairAbandon(); this.renderTab(); this.markTab(); } });
      return;
    }
    const ids = LR.members(S).sort((a, b) => LR.rankN(L.ranks[b]) - LR.rankN(L.ranks[a]) || LR.lvlOf(S, b) - LR.lvlOf(S, a));
    const cmd = LR.command(S), food = ['raw_meat', 'roast_meat', 'bread', 'rations', 'mushroom', 'wheat'].reduce((a, it) => a + LR.hoardN(S, it), 0);
    const mouths = ids.filter((id) => g.lairHere(id) && LR.eats(S, id)).length;
    const raid = L.raid ? (L.raid.kind === 'adventurers' ? `<p class="warn">The Adventurers' Guild has sent ${esc(LR.advParty(L.raid.rank, L.raid.seed).team)} (${L.raid.rank}) to clear it: they arrive about ${fmtDate(L.raid.at)}.</p>` : '') : '';
    const ch = L.challenge ? `<p class="warn">${name(L.challenge.id)} means to challenge you for the lair. They will come for you when you are out of the towns.</p>` : '';
    const used = Object.values(L.rooms).reduce((a, b) => a + b, 0) + (L.dig ? 1 : 0), LB = LR.lairBudget(S);
    const kind = (id) => { const c = S.companions[id]; return S.npcs[id]?.story ? 'of the story' : c?.monster ? MONSTERS[c.monster]?.name || '' : RACES[c?.race]?.name || ''; };
    const temper = (id) => { const m = L.m[id]; if (!m) return ''; if (m.amb <= 0) return 'no will to climb'; if (m.accepted) return m.tries ? `tried you ${m.tries}×, has accepted their place` : 'content with their place'; return m.tries ? `tried you ${m.tries}×, not done yet` : m.amb >= 0.6 ? 'ambitious' : m.amb >= 0.35 ? 'restless' : 'mostly content'; };
    const jobs = (id) => [...(S.made?.[id]?.types || []).filter((j) => j !== 'need'), ...(LR.canNeed(S.made?.[id]) ? ['need'] : [])].map((j) => `<button class="btn mini ${S.made[id].job === j ? 'on' : ''}" data-ljob="${id}:${j}" title="${esc(j === 'need' ? LR.NEED_JOB : LR.JOBS[j] || '')}">${{ fighter: 'With me', guard: 'Guard', hunter: 'Hunt', laborer: 'Dig', need: NEED.NEED_NAME }[j] || j}</button>`).join('');
    const doing = (id) => { const m = S.made?.[id]; return m?.job === 'need' ? `<p class="muted"><small>${NEED.NEED_NAME}: ${g.lairHere(id) ? `now ${esc({ guard: 'standing guard', hunter: 'hunting', laborer: L.dig ? 'digging' : 'gathering' }[m.now] || 'resting')}${m.why ? ` — ${esc(m.why)}` : ''}` : 'chooses their work once they are back at the lair'}</small></p>` : ''; };
    const fed = Math.ceil(mouths / 2), kept = Math.min(cmd.n, cmd.cap), wide = L.notoriety >= LR.RAID.notoriety;
    const tile = (k, ic, n, v, f, fam, sub = '') => `<button class="ltile fam-${fam}" data-lrt="${k}">${icon(ic)}<span><small>${n}</small><b>${v}</b>${f != null ? `<span class="ltr"><i style="--f:${clamp(f, 0, 1)}"></i></span>` : ''}${sub ? `<em>${sub}</em>` : ''}</span></button>`;
    const noSecond = LR.ofRank(S, 'second').length ? '' : ' With no second, orders to dig can only be given at the lair itself.';
    const command = `<p class="stp-d">Those who command keep members in line: you keep ${LR.COMMAND.lord}, your second ${LR.COMMAND.second}, each lieutenant ${LR.COMMAND.lieutenant}.${noSecond}</p>`;
    const LRT = {
      rule: ['crown', 'Your lair', `<p>Governed by you alone: no city taxes it, and no watch defends it.</p>${command}`, 'fate'],
      party: ['users', 'Party size', `<div class="stp-v">${g.maxParty() + 1}</div><p class="stp-d">How many walk with you, you included.</p>`, 'swift'],
      beds: ['home', 'Beds', `<div class="stp-v">${LR.bedsUsed(S)}<small> of ${LR.beds(S)} taken</small></div>`, 'life'],
      food: ['leaf', 'Food in the hoard', `<div class="stp-v">${food}</div><p class="stp-d">${fed} a day for ${mouths} who eat.</p>${L.hungry ? '<p class="warn">Going hungry.</p>' : ''}`, 'stam'],
      order: ['crown', 'Kept in line', `<div class="stp-v">${kept}<small> of ${cmd.n}</small></div>${cmd.unruly ? `<p class="warn">${cmd.unruly} unruly, working at half.</p>` : ''}${command}`, 'might'],
      talk: ['eye', 'Talked about', `<div class="stp-v">${wide ? 'Widely' : L.notoriety > 5 ? 'A little' : 'Hardly'}</div><p class="stp-d">A lair full of monsters gets talked about, and so does its hunting. Once it is talked about widely, the Adventurers' Guild may send a team to clear it.</p>`, 'arcane'],
      budget: ['star', 'Lair level budget', `<div class="stp-v">${LB.used}<small> of ${LB.total}</small></div><p class="stp-d">Twice your level: the levels the members you raise may have between them.</p>`, 'xp'],
    };
    body.innerHTML = `<h3>${esc(D.name)} <small>your lair since ${fmtDate(L.since)}</small> <button class="ibtn" data-lrt="rule" title="How it is ruled">${icon('eye')}</button></h3>
      <div class="ltiles">${tile('party', 'users', 'Party', g.maxParty() + 1, null, 'swift')}${tile('beds', 'home', 'Beds', `${LR.bedsUsed(S)}/${LR.beds(S)}`, LR.beds(S) ? LR.bedsUsed(S) / LR.beds(S) : 0, 'life')}${tile('food', 'leaf', 'Food', food, fed ? food / (fed * 7) : 1, 'stam', L.hungry ? '<span class="warn">going hungry</span>' : `${fed} a day`)}${tile('order', 'crown', 'Kept in line', `${kept}/${cmd.n}`, cmd.n ? kept / cmd.n : 1, 'might', cmd.unruly ? `<span class="warn">${cmd.unruly} unruly</span>` : '')}${tile('talk', 'eye', 'Talked about', wide ? 'widely' : L.notoriety > 5 ? 'a little' : 'hardly', L.notoriety / LR.RAID.notoriety, wide ? 'might' : 'arcane')}${tile('budget', 'star', 'Level budget', `${LB.used}/${LB.total}`, LB.total ? LB.used / LB.total : 0, 'xp')}</div>
      ${raid}${ch}${this.coopBandLine?.() || ''}
      <h4>${icon('people')} The ranks <small>${ids.length}</small></h4>
      <p class="muted">Raise new members yourself at the lair: your own race, or a race already in it (${LR.lairRaces(S).map((r) => esc(RACES[r].name)).join(', ')}). Level budget ${LB.used}/${LB.total}.</p>
      <div class="row"><button class="btn" data-lraise>${icon('people')} Raise a member…</button></div>
      ${g.autoGroup('lair').length ? this.autoBtns('lair', 'the lair') : ''}
      ${ids.length ? `<div class="row"><button class="btn" data-stripall="lair" ${g.gearWorn(ids.map((id) => S.companions[id])) ? '' : 'disabled'} title="Take off everything the lair's members wear and put it in your pack">Remove all</button></div>` : ''}
      ${ids.length ? ids.map((id) => { const c = S.companions[id], r = L.ranks[id], here = g.lairHere(id), wy = S.party.includes(id); return `<div class="qcard"><b>${name(id)}</b> <small>${esc(LR.RANKS[r].name)} · ${esc(kind(id))} · level ${CH.totalLevel(c)} · ${wy ? 'with you' : here ? 'at the lair' : 'away'}${c.injured ? ' · hurt' : ''} · ${esc(temper(id))}</small>
        <div class="row">${jobs(id)} <button class="btn mini" data-lup="${id}" ${r === 'second' || r === 'thrall' ? 'disabled' : ''}>Raise</button> <button class="btn mini" data-ldown="${id}" ${r === 'thrall' ? 'disabled' : ''}>Lower</button> <button class="btn mini" data-lout="${id}">Drive out</button>${g.dressable(c) ? ` <button class="btn mini" data-leq="${id}">Equipment</button> <button class="btn mini" data-aeone="${id}">Auto-equip</button>` : ''}</div>${doing(id)}</div>`; }).join('') : '<p class="muted">Nobody serves in it yet. Its old master\'s kind will come in time, while there are beds; monsters you beat in the wild may submit; and those of the story you beat may ask to follow you.</p>'}
      <h4>${icon('castle')} Rooms <small>${used}/${LR.ROOMS_MAX} dug</small></h4>
      ${L.dig ? `<p>Digging: <b>${esc(LR.ROOMS[L.dig.room].name)}</b>, ${Math.ceil(L.dig.left)} of ${L.dig.need} days' labour left (set members to Dig, or hire a crew to finish it at once).</p>` : ''}
      <p class="muted"><small>Tap a room for what it does, what it takes, and Dig it out or Hire hands.</small></p>
      <div class="btiles">${LR.ROOM_ORDER.map((id) => {
        const R = LR.ROOMS[id], lv = L.rooms[id] || 0, pr = LR.digCheck(S, id, at), hr = LR.hireCheck(S, id, at), digging = L.dig?.room === id;
        const st = digging ? 'dig' : lv >= R.max ? 'built' : !pr.length || !hr.length ? 'ok' : 'no';
        return `<button class="btile ${st}" data-lroom="${id}"><i class="bpic" data-pic="lair:${id}"></i><b>${esc(R.name)}</b><small>${digging ? 'being dug' : `${lv}/${R.max}${lv < R.max ? ` · ${R.labour} days` : ''}`}</small></button>`;
      }).join('')}</div>
      <h4>${icon('bag')} The hoard <small>${L.hoard.reduce((k, x) => k + x.n, 0)}</small></h4>
      <p class="muted"><small>${at ? 'You are here: take what you need, or put things in.' : 'Only to hand when you are at the lair, but for gear: you and yours can put that on from anywhere (the pack page).'}</small></p>
      ${L.hoard.length ? `<p>${L.hoard.map((x) => `${esc(ITEMS[x.id]?.name || x.id)} ×${x.n}${at ? ` <button class="btn mini" data-ltake="${x.id}">Take</button>` : ''}`).join(' · ')}</p>` : '<p class="muted">Empty.</p>'}
      ${at ? `<div class="row"><button class="btn mini" data-lhoard>Open the hoard</button><button class="btn mini" data-lput>Put your food and building stuff in the hoard</button></div>` : ''}
      <h4>${icon('crown')} Your rule</h4>
      <div class="row"><button class="btn" data-lstep>Step down</button><button class="btn" data-labandon>Abandon it</button></div>
      <p class="muted"><small>Tired of ${esc(D.name)}? Beat another lair's master in its own lair, and you can take that one instead: your people and the hoard come with you; what you dug here stays here. Step down and your second rules here; abandon it and everyone in it scatters.</small></p>
      ${this.lairLog(L)}`;
    this.segmentize(body, 'lair', 'H4');
    this.bind(body, '[data-lrt]', (d, n) => { const [ic, t, html, fam] = LRT[d.lrt]; this.statPop(n, `<div class="stp-h">${icon(ic)} ${t}</div>${html}`, fam); });
    this.bind(body, '[data-lroom]', (d, n) => {
      const id = d.lroom, R = LR.ROOMS[id], lv = L.rooms[id] || 0, pr = LR.digCheck(S, id, at), hr = LR.hireCheck(S, id, at), digging = L.dig?.room === id;
      // what stands in the way: for the room being dug, only what stops a crew finishing it; for the rest, what stops ordering it
      const why = digging ? hr : L.dig ? pr : [...new Set([...pr, ...hr])];
      const price = LR.hirePrice(S, id), pay = `A crew digs it out at once: ${LR.WORK[R.work].name}, with ${LR.handsDanger(D).why}`;
      const pop = this.statPop(n, `<div class="stp-h">${icon('castle')} ${esc(R.name)}</div><p><small>${lv}/${R.max} · ${R.mat.map(([it, k]) => `${k} ${esc(ITEMS[it].name.toLowerCase())}`).join(', ')} · ${R.labour} days' labour</small></p><p class="stp-d">${esc(R.desc)}</p>
        ${lv < R.max ? `<div class="row"><button class="btn mini" data-ldig="${id}" ${pr.length ? 'disabled' : ''}>Dig it out</button> <button class="btn mini" data-lhire="${id}" ${hr.length ? 'disabled' : ''} title="${esc(pay)}">Hire hands: done at once (${fmtCoins(price)})</button></div>${digging ? '<p class="muted"><small>Being dug now.</small></p>' : ''}${why.length ? `<p class="muted"><small>${esc(why.join(' '))}</small></p>` : ''}` : '<p class="muted"><small>Dug out as far as it goes.</small></p>'}`, digging ? 'mana' : lv >= R.max ? 'xp' : why.length ? 'guard' : 'life');
      this.bind(pop, '[data-lhire]', (dd) => { pop.remove(); this.lairHire(dd.lhire, at); });
      this.bind(pop, '[data-ldig]', (dd) => { pop.remove(); const err = LR.orderDig(S, dd.ldig, at); if (err) this.toast(err); else { g.journal(`You ordered the ${LR.ROOMS[dd.ldig].name.toLowerCase()} dug out of ${D.name}.`); g.needsNow(); } this.renderTab(); });
    });
    this.bind(body, '[data-ljob]', (d) => { const [id, j] = d.ljob.split(':'); const err = g.setJob(id, S.made[id].job === j ? (j === 'fighter' ? 'guard' : null) : j); if (err) this.toast(err); this.renderTab(); });
    this.bind(body, '[data-leq]', (d) => { this.sel = d.leq; this.menuTab = 'inv'; this.renderTab(); this.markTab(); });
    this.bindAuto(body, 'lair', 'the lair');
    this.bind(body, '[data-stripall="lair"]', () => this.stripAll(ids.map((id) => S.companions[id]).filter(Boolean), "the lair's members", 'guild'));
    this.bind(body, '[data-lraise]', () => { this.menuTab = 'followers'; this.mk = 'lair'; this.mkst = null; this.renderTab(); this.markTab(); });
    this.bind(body, '[data-lup]', (d) => { const err = LR.promote(S, d.lup); if (err) this.toast(err); this.renderTab(); });
    this.bind(body, '[data-ldown]', (d) => { const err = LR.demote(S, d.ldown); if (err) this.toast(err); else if (L.ranks[d.ldown] === 'thrall') { S.made[d.ldown].types = ['laborer']; if (S.party.includes(d.ldown)) g.dismiss(d.ldown, true); g.setJob(d.ldown, 'laborer'); } this.renderTab(); });
    this.bind(body, '[data-lout]', (d) => { if (confirm(`Drive ${S.companions[d.lout].name} out of the lair?${S.npcs[d.lout]?.story ? ' They will take to the road, and think less of you for it.' : ''}`)) { g.lairGone(d.lout, 'Driven out of your lair'); this.renderTab(); } });
    this.bind(body, '[data-ltake]', (d) => { const n = LR.hoardTake(S, d.ltake, LR.hoardN(S, d.ltake)); if (n) CH.invAdd(S.inv, d.ltake, n); this.renderTab(); });
    this.bind(body, '[data-lhoard]', () => this.openChest({ get items() { return L.hoard; }, set items(v) { L.hoard = v; }, coin: 0 }, { mine: true, title: 'The hoard', note: `at ${D.name}`, room: (id) => (ITEMS[id].stack ? Math.max(0, LR.hoardCap(S) - LR.hoardN(S, id)) : Infinity), onClose: () => this.backToMenu() }));
    this.bind(body, '[data-lput]', () => {
      let k = 0;
      for (const it of ['raw_meat', 'roast_meat', 'bread', 'rations', 'mushroom', 'wheat', 'stone', 'wood', 'iron_ore']) { const have = S.inv.find((x) => x.id === it)?.n || 0; const n = have && LR.hoardAdd(S, it, have); if (n) { CH.invRemove(S.inv, it, n); k += n; } }
      this.toast(k ? `${k} put in the hoard.` : 'You carry nothing the hoard takes.'); this.renderTab();
    });
    this.bind(body, '[data-labandon]', () => { if (confirm(`Abandon ${D.name}? Everyone in it scatters into the wild, and it is the wild's again.`)) { g.lairAbandon(); this.renderTab(); this.markTab(); } });
    this.bind(body, '[data-lstep]', () => { const sec = LR.ofRank(S, 'second')[0]; if (confirm(sec ? `Step down? ${S.companions[sec].name} takes the lair, and everyone in it answers to them.` : `Step down? With no second to take it, ${D.name} is abandoned and its people scatter.`)) { const err = g.lairStepDown(); if (err) this.toast(err); this.renderTab(); this.markTab(); } });
  }
  // Hire a crew to dig a room out at once (rpg/lair.js hireHands): what it costs, and what your own would take.
  lairHire(room, at) {
    const g = this.g, S = g.S, L = S.lair, D = LR.LAIRS[L.id], R = LR.ROOMS[room];
    const dug = L.dig?.room === room, left = LR.hireLabour(S, room), price = LR.hirePrice(S, room);
    const pace = LR.digPace(S, (id) => g.lairHere(id));
    const text = `Hire a crew to dig the ${R.name.toLowerCase()} at ${D.name} out at once?${dug ? '' : ` That orders it dug now: ${R.mat.map(([it, n]) => `${n} ${ITEMS[it].name.toLowerCase()}`).join(', ')} from the hoard${at ? '' : ', and what it lacks from your pack'}.`} `
      + `They bring as many hands as it takes and work day and night: ${Math.ceil(left)} days' labour of ${LR.WORK[R.work].name} ${dug ? 'left' : 'in all'}, at a rush price with ${LR.handsDanger(D).why}${Object.keys(L.rooms).length ? ', and dearer for every room the lair has already (deeper, further from the mouth)' : ''}. `
      + `${pace ? `Your own diggers would take about ${Math.ceil(left / pace)} day${Math.ceil(left / pace) > 1 ? 's' : ''} for nothing.` : 'None of your own are set to dig.'} You have ${fmtCoins(S.coin)}.`;
    this.choice(text, [{ label: `Pay ${fmtCoins(price)}: dug out now`, fn: () => {
      const err = LR.hireHands(S, room, at);
      if (err) this.toast(err);
      else { g.sfx('coin'); g.setFlag(`lair_${L.id}.${room}`, L.rooms[room]); g.journal(`You paid a crew ${fmtCoins(price)}, and the ${R.name.toLowerCase()} at ${D.name} ${R.name.endsWith('s') ? 'are' : 'is'} dug out.`, true); }
      this.menuTab = 'lair'; this.backToMenu();
    } }, { label: 'Not now', fn: () => { this.menuTab = 'lair'; this.backToMenu(); } }]);
  }
  lairLog(L) { const log = (L.log || []).slice(-8).reverse(); return log.length ? `<h4>${icon('scroll')} What happened</h4>${log.map((e) => `<p class="muted"><small>${fmtDate(e.t)}</small> ${esc(e.text)}</p>`).join('')}` : ''; }
  // Your land (rpg/estate.js): travel there and back, how it stands, and what to build on each of its 24 lots.
  openLand(lot = null) { this.landLot = lot; if (this.g.mode === 'explore') this.openMenu('land'); else { this.menuTab = 'land'; this.renderTab(); this.markTab(); } }
  landCost(q) {
    const mats = q.mat.map((m) => `${esc(ITEMS[m.id].name.toLowerCase())} ${m.n}${m.short ? ` <span class="muted">(${m.have} in the store, ${m.short} bought in for ${fmtCoins(m.price)})</span>` : ' <span class="muted">(from the store)</span>'}`).join(', ');
    return `<b>${fmtCoins(q.total)}</b> · ${q.days} days to build${mats ? ` · ${mats}` : ''}`;
  }
  // Hire workers to finish a building (a lot) or the palisade on your land at once (rpg/estate.js rush), as the lair's
  // crew: what it costs, and when it would stand for nothing more.
  landRushAsk(at) {
    const g = this.g, S = g.S, E = S.estate, job = typeof at === 'number' ? E?.lots?.[at] : E?.works?.[at];
    const back = () => { this.menuTab = 'land'; if (typeof at === 'number') this.menuFocus = 'lot'; this.backToMenu(); };
    if (!job?.building) { this.toast('Nothing is being built there.'); return; }
    const D = typeof at === 'number' ? EST.BUILDINGS[job.b] : EST.WORKS[at], price = EST.rushPrice(S, at, S.t);
    const what = typeof at === 'number' ? `the ${D.name.toLowerCase()} on lot ${at + 1}` : `the ${D.name.toLowerCase()} round your land`;
    this.choice(`Hire workers to finish ${what} at once? A crew from outside brings as many hands as it takes and works day and night, at a rush price: ${EST.RUSH} times the building's price for what is still to build. Otherwise it stands ${fmtDate(job.done)}, ${fmtClock(job.done)}, for nothing more. You have ${fmtCoins(S.coin)}.`, [
      { label: `Pay ${fmtCoins(price)}: finished now`, fn: () => { const err = g.landRush(at); if (err) this.toast(err, 4000); back(); } },
      { label: 'Not now', fn: back },
    ]);
  }
  tab_land(body) {
    const g = this.g, S = g.S, E = S.estate;
    if (!E) {
      body.innerHTML = `<h3 class="ph">Land of your own</h3>
        <p>Beyond the borderlands there is land to be had for anyone who can pay for a charter: a stretch of country of your own, a map you travel to and back from this tab. You build it up yourself, lot by lot, and what the land makes comes into its store each day.</p>
        <div class="bchips">${['a manor house', 'cottages for tenants', 'farms', 'a lumber camp', 'a quarry and mine', 'a smithy', 'a still-room', 'storehouses', 'a market hall', 'a chapel', 'stables', 'watchtowers', 'a palisade', "the guild's own buildings, once your guild's seat is there"].map((x) => `<span>${esc(x)}</span>`).join('')}</div>
        <div class="board">${EST.SITE_ORDER.map((k) => { const P = EST.SITES[k]; return `<div class="qcard"><b>${esc(P.name)}</b><small>${fmtCoins(P.price)}</small><p>${esc(P.desc)}</p></div>`; }).join('')}</div>
        <p class="muted">Charters are sold by Panasolei at E-Rantel's city hall, and by the city's clerk: ask them whether there is any property for sale. You can hold one charter, and keep your house in town as well.</p>`;
      return;
    }
    const P = EST.SITES[E.site], here = !!g.city?.estate, why = g.landTripProblem(), h = EST.travelHours(S);
    const st = EST.staffing(S), yl = EST.dailyYield(S), working = st.filter((x) => x.ok).reduce((a, x) => a + x.need, 0);
    const idle = st.filter((x) => !x.ok), folk = TEN.folkOf(S).sort((a, b) => (a.land?.lot ?? -1) - (b.land?.lot ?? -1) || a.id.localeCompare(b.id));
    const conv = st.filter((x) => x.ok && EST.BUILDINGS[x.kind].convert).map((x) => { const C = EST.BUILDINGS[x.kind].convert; return `the ${EST.BUILDINGS[x.kind].name.toLowerCase()} turns up to ${Object.entries(C.from).map(([id, n]) => `${n * C.times} ${ITEMS[id].name.toLowerCase()}`).join(' and ')} into ${Object.entries(C.to).map(([id, n]) => `${n * C.times} ${ITEMS[id].name.toLowerCase()}`).join(' and ')}`; });
    const sel = this.landLot != null && this.landLot >= 0 && this.landLot < EST.LOT_COUNT ? this.landLot : null;
    const lotCard = (i) => {
      const l = E.lots[i], D = l && EST.BUILDINGS[l.b], idleHere = l && idle.some((x) => x.lot === i);
      const state = !l ? 'empty' : l.building ? 'busy' : idleHere ? 'idle' : 'up';
      return `<button class="lotc ${state} ${sel === i ? 'on' : ''}" data-lot="${i}">${l ? `<i class="bpic lotpic-s" data-pic="land:${l.b}"></i>` : ''}<b>${i + 1}</b><small>${!l ? 'empty' : esc(D.name)}${l?.building ? ' (building)' : idleHere ? ' (idle)' : ''}</small></button>`;
    };
    const items = E.store.items.slice().sort((a, b) => b.n - a.n);
    const W = EST.WORKS.palisade, wp = E.works?.palisade, wpr = EST.worksCheck(S, 'palisade');
    let guild = '';
    if (S.guild && S.guild.base !== 'estate') guild = `<p>${esc(S.guild.name)} has its seat in your house in town.${EST.manor(S) ? '' : ' Once the manor house here stands, the guild can move its seat to your land.'}</p>${EST.manor(S) ? '<p class="muted">Moving the seat: the rooms dug under your town house stay there, empty, and are the guild\'s again if the seat moves back. Here each room is a building you put up on a lot, and your guild\'s people come to live here.</p><div class="row"><button class="btn" data-seat="estate">Move the guild\'s seat to your land</button></div>' : ''}`;
    else if (S.guild) guild = `<p>${esc(S.guild.name)} has its seat in the manor house here. Its rooms are the guild buildings on your lots: ${Object.keys(EST.landRooms(S)).map((r) => GB.UPGRADES[r].name).join(', ') || 'none yet'}. Its guards make raids less likely.</p>${S.house ? '<div class="row"><button class="btn" data-seat="house">Move the seat back to your house in town</button></div>' : ''}`;
    else guild = `<p class="muted">With the manor house built, you can found a guild with its seat on your land (Guild tab).</p>`;
    // how it stands, as tiles (a tap: the whole of it)
    const hands = EST.hands(S), used = EST.storeUsed(S), cap = EST.storeCap(S), risk = EST.raidChance(S), pct = Math.round(risk * 1000) / 10;
    const storeLine = `${items.slice(0, 12).map((x) => `${esc(ITEMS[x.id]?.name || x.id)} ×${x.n}`).join(', ') || 'nothing'}${items.length > 12 ? ', …' : ''}`;
    const yieldLine = `${Object.entries(yl).map(([id, n]) => `${n} ${esc(ITEMS[id].name.toLowerCase())}`).join(', ') || 'nothing yet'}${conv.length ? '; ' + conv.join('; ') : ''}${EST.hasBuilt(S, 'market') ? '; the market hall sells the surplus' : ''}`;
    const tile = (k, ic, n, v, f, fam, sub = '') => `<button class="ltile fam-${fam}" data-lst="${k}">${icon(ic)}<span><small>${n}</small><b>${v}</b>${f != null ? `<span class="ltr"><i style="--f:${clamp(f, 0, 1)}"></i></span>` : ''}${sub ? `<em>${sub}</em>` : ''}</span></button>`;
    body.innerHTML = `<h3 class="ph">${esc(P.name)} <small>yours since ${fmtDate(E.bought)}</small> <button class="ibtn" data-lsite aria-label="About this land">${icon('eye')}</button></h3>
      <div class="row">${here ? `<button class="btn primary" data-leave>Take the road back to the borderlands (${h} hours)</button>` : `<button class="btn primary" data-go ${why ? 'disabled' : ''}>Travel to your land (${h} hours)</button>`}</div>
      ${!here && why ? `<p class="muted">${esc(why)}</p>` : ''}
      <div class="ltiles">${tile('hands', 'users', 'Hands at work', `${working}<small> of ${hands}</small>`, hands ? working / hands : 0, 'life')}${tile('wages', 'coin', 'Wages a day', fmtCoins(EST.wages(S)), null, 'fate', E.unpaid ? '<span class="warn">unpaid: nobody is working</span>' : '')}${tile('store', 'bag', 'Store', `${used}<small> of ${cap}</small>`, cap ? used / cap : 0, 'mana')}${tile('raid', 'skull', 'Raid risk a night', `${pct}%`, risk / 0.25, 'might', E.raids || E.raidsBeaten ? `raided ${E.raids || 0} · beaten off ${E.raidsBeaten || 0}` : '')}</div>
      ${idle.length ? `<p class="warn">Standing idle for want of hands: ${idle.map((x) => `${EST.BUILDINGS[x.kind].name} (lot ${x.lot + 1}, needs ${x.need})`).join(', ')}. Build tenant cottages.</p>` : ''}
      <div class="lshelf"></div>
      <h4 data-focus="lots">The lots <small>as they lie: the north lane, the main road (both sides), the south lane</small></h4>
      <div class="lots">${Array.from({ length: EST.LOT_COUNT }, (_, i) => lotCard(i)).join('')}</div>
      <div class="lotpane" data-focus="lot"></div>`;
    const LST = {
      hands: ['users', 'Hands', `<div class="stp-v">${working}<small> of ${hands} at work</small></div><p class="stp-d">The manor's household, and everyone in the cottages old enough to work and not too old.</p>`, 'life'],
      wages: ['coin', 'Wages', `<div class="stp-v">${fmtCoins(EST.wages(S))}<small> a day</small></div>${E.unpaid ? '<p class="warn">Unpaid: nobody is working.</p>' : ''}`, 'fate'],
      store: ['bag', 'The store', `<div class="stp-v">${used}<small> of ${cap}</small></div><p>${storeLine}.</p><p class="stp-d">${here ? 'Open it at the chest in the manor or in a storehouse.' : 'You can take from it when you are there.'} Each day: ${yieldLine}.</p>`, 'mana'],
      raid: ['skull', 'Raids', `<div class="stp-v">${pct}%<small> a night</small></div>${E.raids ? `<p>Raided ${E.raids} time${E.raids === 1 ? '' : 's'}${E.raidsBeaten ? ` · beaten off ${E.raidsBeaten} time${E.raidsBeaten === 1 ? '' : 's'}` : ''}.</p>` : E.raidsBeaten ? `<p>Beaten off ${E.raidsBeaten} time${E.raidsBeaten === 1 ? '' : 's'}.</p>` : ''}<p class="stp-d">Raiders come in the night. While you are away they take a share of the store; while you are here they come up the road in, and you can go down and meet them with the guild's guards and whoever of your people will stand with you.</p>`, 'might'],
    };
    this.bind(body, '[data-lst]', (d, n) => { const [ic, t, html, fam] = LST[d.lst]; this.statPop(n, `<div class="stp-h">${icon(ic)} ${t}</div>${html}`, fam); });
    this.bind(body, '[data-lsite]', (d, n) => this.statPop(n, `<div class="stp-h">${icon('home')} ${esc(P.name)}</div><p class="stp-d">${esc(P.desc)}</p>`, 'fate'));
    this.boxShelf(body.querySelector('.lshelf'), 'land', [
      { id: 'folk', ic: 'people', n: 'Your people', count: folk.length, hide: !folk.length, html: () => `<div class="board">${folk.map((n) => `<div class="qcard"><b>${esc(n.name)}</b><small>${esc(TEN.jobTitle(n))}${n.land?.kin ? ` · ${esc(n.land.kin === 'child' ? (n.sex === 'f' ? 'daughter' : 'son') : n.land.kin === 'sibling' ? (n.sex === 'f' ? 'his sister' : 'his brother') : n.land.kin)}` : ''}</small><p>${esc(TEN.jobText(n).replace(/^./, (c) => c.toUpperCase()))}.${n.injuredTill > S.t ? ' Hurt, mending.' : ''} <span class="muted">${esc(LAND_MOOD[attitude(n)] || '')}</span></p></div>`).join('')}</div>` },
      { id: 'day', ic: 'leaf', n: 'Each day', count: Object.keys(yl).length ? `${Object.keys(yl).length} goods` : 'nothing yet', html: () => `<p>Each day: ${yieldLine}.</p>` },
      { id: 'store', ic: 'bag', n: 'In the store', count: `${items.length} kinds`, html: () => `<p>${storeLine}. <span class="muted">${here ? 'Open it at the chest in the manor or in a storehouse.' : 'You can take from it when you are there.'}</span></p>` },
      { id: 'guild', ic: 'castle', n: 'The guild', count: S.guild ? (S.guild.base === 'estate' ? 'seated here' : 'in town') : 'none', html: () => guild, bind: (pn) => this.bind(pn, '[data-seat]', (d) => { const w = g.moveGuildSeat(d.seat); if (w) this.toast(w); this.renderTab(); }) },
      { id: 'works', ic: 'shield', n: 'Works', count: wp ? (wp.building ? 'building' : 'built') : 'none', html: () => `<div class="board"><div class="qcard"><i class="bpic wide" data-pic="land:palisade"></i><b>${esc(W.name)}</b><small>${wp ? (wp.building ? `being built, ready ${fmtDate(wp.done)} ${fmtClock(wp.done)}` : 'built') : this.landCost(EST.quote(S, 'palisade'))}</small><p>${esc(W.desc)}</p>${wp ? (wp.building ? `<button class="btn mini" data-rush="palisade">Hire workers: ${fmtCoins(EST.rushPrice(S, 'palisade', S.t))}, finished now</button>` : '') : `<button class="btn mini" data-works="palisade" ${wpr.length ? `disabled title="${esc(wpr.join(' '))}"` : ''}>Build</button>${wpr.length ? `<small class="warn">${esc(wpr.join(' '))}</small>` : ''}`}</div></div>`,
        bind: (pn) => { this.bind(pn, '[data-rush]', (d) => this.landRushAsk(d.rush)); this.bind(pn, '[data-works]', (d) => { if (EST.buildWorks(S, d.works, S.t)) { g.sfx('coin'); g.journal(`You ordered a ${EST.WORKS[d.works].name.toLowerCase()} built round your land.`); } else this.toast(EST.worksCheck(S, d.works)[0] || 'Cannot build that.'); this.renderTab(); }); } },
    ]);
    const pane = body.querySelector('.lotpane');
    if (sel != null) {
      const l = E.lots[sel];
      if (!l) {
        const groups = [['home', 'Home and people'], ['people', 'For the people'], ['work', 'Work'], ['defence', 'Defence'], ['guild', 'Guild buildings']];
        pane.innerHTML = `<h4>${esc(lotName(sel))}: empty <small class="muted">tap a building</small></h4>` + groups.map(([gk, gname]) => {
          const list = EST.BUILD_ORDER.filter((k) => EST.BUILDINGS[k].group === gk);
          return `<h5>${gname}</h5><div class="btiles">${list.map((k) => { const D = EST.BUILDINGS[k], pr = EST.buildCheck(S, sel, k), q = EST.quote(S, k); return `<button class="btile ${pr.length ? 'no' : 'ok'}" data-btile="${k}"><i class="bpic" data-pic="land:${k}"></i><b>${esc(D.name)}</b><small>${fmtCoins(q.total)} · ${q.days} days${D.hands ? ` · ${D.hands} hand${D.hands > 1 ? 's' : ''}` : ''}</small></button>`; }).join('')}</div>`;
        }).join('') + '<p class="muted">Builders are paid now and take the materials from the land\'s store; whatever the store lacks they buy in at three times its worth.</p>';
        this.bind(pane, '[data-btile]', (d, n) => {
          const k = d.btile, D = EST.BUILDINGS[k], pr = EST.buildCheck(S, sel, k);
          const pop = this.statPop(n, `<div class="stp-h">${icon('home')} ${esc(D.name)}</div><p><small>${this.landCost(EST.quote(S, k))}${D.hands ? ` · needs ${D.hands} hand${D.hands > 1 ? 's' : ''}` : ''}${D.max > 1 ? ` · up to ${D.max}` : ''}</small></p><p class="stp-d">${esc(D.desc)}${D.make ? ` Makes ${Object.entries(D.make).map(([id, m]) => `${m} ${ITEMS[id].name.toLowerCase()}`).join(' and ')} a day (${esc(P.short.toLowerCase())}: ${Object.keys(D.make).map((id) => `×${P.mul[id] || 1}`).join(', ')}).` : ''}</p>
            ${pr.length ? `<p class="warn">${esc(pr.join(' '))}</p>` : `<div class="row"><button class="btn primary" data-build="${k}">Build here</button></div>`}`, pr.length ? 'guard' : 'fate');
          this.bind(pop, '[data-build]', (dd) => {
            pop.remove();
            if (!EST.build(S, sel, dd.build, S.t)) { this.toast(EST.buildCheck(S, sel, dd.build)[0] || 'Cannot build that.'); return; }
            g.sfx('coin'); g.journal(`You ordered a ${EST.BUILDINGS[dd.build].name.toLowerCase()} built on ${lotName(sel).replace(/^Lot/, 'lot')}: ready in ${EST.BUILDINGS[dd.build].days} days.`);
            g.landChanged([sel]); this.menuFocus = 'lot'; this.renderTab();
          });
        });
      } else {
        const D = EST.BUILDINGS[l.b], s2 = st.find((x) => x.lot === sel);
        pane.innerHTML = `<h4>${esc(lotName(sel))}: ${esc(D.name)}</h4><figure class="lotpic"><i class="bpic big" data-pic="land:${l.b}"></i>${l.building ? '<figcaption>When it is finished</figcaption>' : ''}</figure><p>${esc(D.desc)}</p>
          <p>${l.building ? `Being built: ready ${fmtDate(l.done)}, ${fmtClock(l.done)}.` : s2 ? (s2.ok ? (E.unpaid ? '<span class="warn">Idle: the wages are unpaid.</span>' : 'At work.') : `<span class="warn">Idle: it needs ${s2.need} hand${s2.need > 1 ? 's' : ''} and none are free.</span>`) : 'Standing.'}</p>
          ${l.building ? `<div class="row"><button class="btn primary" data-rush="${sel}">Hire workers: ${fmtCoins(EST.rushPrice(S, sel, S.t))}, finished now</button></div>` : '<div class="row"><button class="btn danger" data-demolish>Pull it down (nothing comes back)</button></div>'}`;
      }
    } else pane.innerHTML = '<p class="muted">Choose a lot to see it, or to build on it.</p>';
    this.bind(body, '[data-go]', () => { const w = g.goToLand(); if (w) this.toast(w); });
    this.bind(body, '[data-leave]', () => g.leaveEstate());
    this.bind(body, '[data-lot]', (d) => { this.landLot = +d.lot; this.menuFocus = 'lot'; this.renderTab(); });
    this.bind(pane, '[data-rush]', (d) => this.landRushAsk(+d.rush));
    this.bind(body, '[data-demolish]', () => {
      const back = () => { this.menuTab = 'land'; this.menuFocus = 'lot'; this.backToMenu(); };
      this.choice(`Pull down the ${EST.BUILDINGS[E.lots[sel].b].name.toLowerCase()} on lot ${sel + 1}? Nothing comes back.`, [
        { label: 'Pull it down', fn: () => { const w = EST.demolish(S, sel); if (w) this.toast(w, 4000); else { g.journal(`You had the building on lot ${sel + 1} of your land pulled down.`); g.landChanged([sel]); } back(); } },
        { label: 'Keep it', fn: back },
      ]);
    });
  }
  tab_system(body) {
    const g = this.g, S = g.S;
    body.innerHTML = `${S.coop ? `<h3>Co-op world: ${esc(S.coop.name)}</h3><div class="col narrow"><button class="btn primary" data-a="coop">${g.coop.online ? esc(g.coop.statusText()) : g.coop.offline ? 'Playing offline · go online' : 'Co-op and single-player settings'}</button></div>` : ''}<h3>Game</h3><div class="col narrow">
      <button class="btn" data-a="save">Save game</button><button class="btn" data-a="load" ${S.coop && g.coop.online ? 'disabled' : ''}>Load game</button>
      <button class="btn" data-a="export">Export this game to a file</button>
      <button class="btn" data-a="settings">Settings</button><button class="btn" data-a="help">How to play</button>
      ${INSTALL.installed() ? '' : '<button class="btn" data-a="install">Install the game</button>'}
      <button class="btn danger" data-a="title">Save and quit to title</button></div>
      <p class="muted">${g.lastAutosave ? `Last autosave ${esc(this.ago(g.lastAutosave))}.` : 'Not autosaved yet this session.'}</p>
      <h3>Difficulty: ${esc(DF.diffName(S))}</h3><ul class="difflines">${DF.diffOf(S).lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
      <div class="col narrow">${S.coop ? '<p class="muted">In a shared world the host asks the others to change it (Co-op, The world).</p>' : '<button class="btn" data-a="diff">Change difficulty…</button>'}</div>
      <h3>Stuck?</h3><p class="muted">If you ever end up somewhere you can't walk out of, this takes you back to the last open ground you stood on. It costs an hour.</p>
      <div class="col narrow"><button class="btn" data-a="stuck" ${g.mode === 'explore' || g.mode === 'menu' ? '' : 'disabled'}>Climb out</button></div>
      <h3>Statistics</h3><p>Days in the New World: ${dayOf(S.t) + 1} · Battles ${S.stats.battles} (won ${S.stats.won}, fled ${S.stats.fled}) · Kills ${S.stats.kills} · Quests ${S.stats.quests} · Crimes ${S.stats.crimes}</p>`;
    this.bind(body, '[data-a]', (d) => {
      if (d.a === 'coop') this.openCoopPanel();
      if (d.a === 'save') { if (S.coop) { this.toast(g.save('auto') ? 'Saved.' : 'Could not save here.'); return; } this.openSaves('save', false, true); }
      if (d.a === 'load') this.openSaves('load', false, true);
      if (d.a === 'export') this.openExport(null, () => this.backToMenu());
      if (d.a === 'settings') this.openSettings(true);
      if (d.a === 'help') this.openHelp(true);
      if (d.a === 'install') this.installGame(() => this.backToMenu());
      if (d.a === 'title') { g.autosave('quit', true); this.close(true); g.toTitle(); }
      if (d.a === 'stuck') { this.close(true); g.mode = 'explore'; this.toast(g.climbOut() || 'Back on open ground.', 4000); }
      if (d.a === 'diff') this.openDifficulty();
    });
  }
  // Change a solo world's difficulty (rpg/difficulty.js): to any but Insane, which only a new world can have. Leaving
  // Insane gives up its one life for good: the world goes on as Hard (or easier), and its saves load as any do.
  openDifficulty() {
    const g = this.g, S = g.S, cur = DF.diffId(S), back = () => { this.menuTab = 'system'; this.backToMenu(); };
    const set = (d) => {
      if (S.life) { delete S.life; delete S.saveN; }
      S.difficulty = d;
      g.journal(`You set the world's difficulty to ${DF.DIFFICULTY[d].name}.`);
      this.toast(`Difficulty: ${DF.DIFFICULTY[d].name}.`);
      back();
    };
    this.choice(`The world is at ${DF.diffName(S)}.${cur === 'insane' ? ' Leaving Insane gives up its one life for good: you cannot set it back.' : ' Insane can only be chosen when a world is made.'} Change it to:`, [
      ...DF.LEVELS.filter((d) => d !== cur && d !== 'insane').map((d) => ({ label: `${DF.DIFFICULTY[d].name}: ${DF.DIFFICULTY[d].blurb}`, fn: () => set(d) })),
      { label: 'Keep it', fn: back },
    ]);
  }
  // "2 minutes ago", for autosaves
  ago(t) { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} minute${m === 1 ? '' : 's'} ago` : m < 1440 ? `${Math.round(m / 60)} hour${Math.round(m / 60) === 1 ? '' : 's'} ago` : `${Math.round(m / 1440)} day${Math.round(m / 1440) === 1 ? '' : 's'} ago`; }
  saveWhen(meta) { return `Day ${meta.day}, ${meta.time}${meta.place ? ', ' + meta.place : ''}${meta.real ? ' · ' + this.ago(meta.real) : ''}`; }
  // A small mark in the corner when the game autosaves.
  autosaved() {
    let m = document.getElementById('autosave-mark');
    if (!m) { m = el('div', 'autosave-mark'); m.id = 'autosave-mark'; m.textContent = 'Autosaved'; document.body.appendChild(m); }
    m.classList.remove('on'); void m.offsetWidth; m.classList.add('on');
  }

  // The battle orders posted in a camp's command pavilion on the Katze Plains (rpg/war.js): each order with its
  // brief, when the company marches, who is on each side and the danger, and the record of what you have fought.
  openWarOrders(side) {
    const g = this.g, S = g.S;
    if (g.mode === 'explore') g.mode = 'menu';
    const list = WAR.orders(S, side, S.t), W = WAR.record(S), mine = WAR.warSide(S) === side;
    const goal = { break: 'Break their line', hold: 'Hold until relieved', head: 'Cut down their commander' };
    const when = (t) => { const d = dayOf(t) - dayOf(S.t); return t <= S.t ? 'now' : `at ${fmtClock(t)}${d === 1 ? ' tomorrow' : d > 1 ? ` in ${d} days` : ''}`; };
    const count = (rows) => rows.reduce((n, r) => n + r.n, 0);
    const who = side === 'kingdom'
      ? (S.service?.army === 'kingdom' ? `You serve in the Royal Army (${esc(CAR.rankName(S))}).` : S.title?.levy?.choice === 'serve' ? 'You came with your retinue, as you promised the Crown.' : '')
      : (S.service?.army === 'empire' ? 'You are under contract to the Imperial army.' : '');
    const cards = list.map(({ id, b, why, march }) => {
      const th = mine && !why ? g.warThreat(id) : null;
      const waves = (b.waves || []).length;
      return `<div class="qcard war"><b>${esc(b.title)}</b>
        <small>${esc(goal[b.objective])}${b.night ? ' · at night' : ''} · marches ${march != null ? when(march) : `${fmtHour(b.hours[0])} to ${fmtHour(b.hours[1])}`} · ${count(b.ally)} of ours against ${count(b.enemy)}${waves ? `, more of them coming in ${waves} wave${waves > 1 ? 's' : ''}` : ''}</small>
        <p>${esc(b.brief)}</p>
        <small class="muted">Won: ${b.reward.merit} merit, ${fmtCoins(b.reward.coin)} pay${b.karma ? ' · the men you will kill are farmers' : ''}</small>
        ${why ? `<p class="muted">${esc(why)}</p>` : `<div class="row">${th ? this.threatChip(th) : ''}<button class="btn primary" data-march="${id}">${march > S.t ? 'Wait and march with them' : 'March with them'}</button></div>`}</div>`;
    }).join('');
    const html = `<h2>Battle orders <small>${esc(WAR.CAMPS[side].name)}</small></h2>
      <p class="muted">${side === 'kingdom' ? 'Orders for the companies, posted by the Marshal\'s clerks. The ink runs in the damp.' : 'Orders of the day, in a clerk\'s neat hand, signed and sealed by the legion\'s commander.'} Each company fights alongside you under its banner: kill their banner-bearer and their line wavers; break their line and they run.</p>
      ${who ? `<p>${who} It is ${fmtClock(S.t)}, ${fmtDate(S.t)}.</p>` : ''}
      ${W.won + W.lost ? `<p>Your battles: <b>${W.won}</b> won, <b>${W.lost}</b> lost.</p>` : ''}
      <div class="board">${cards}</div>
      <div class="row"><button class="btn" data-close>Close</button></div>`;
    const m = this.open('wide', html, { onClose: () => { if (g.mode === 'menu') g.mode = 'explore'; } });
    this.bind(m, '[data-march]', (d) => { this.close(true); if (g.mode === 'menu') g.mode = 'explore'; const err = g.marchToWar(d.march); if (err) this.toast(err, 4000); });
  }
  // ------------------------------------------------------------------ board, shop, chest, craft, rest
  openBoard() {
    const g = this.g, S = g.S, plv = g.partyLevel();
    if (S.coop) g.ownBoard?.(); // (a shared world: your own board, put up this morning for your plate)
    // a request's card: its plate (or seal), the pay (at your level now, for one that scales), where it sends you and
    // in how many stages, who posted it, and why you may not take it if you may not
    const card = (q, i) => {
      const can = KT.canTake(S, q), busy = q.team && S.teamUp, ok = can.ok && !busy;
      const pay = q.scale && !q.scaled ? KT.payAt(q, KT.levelFor(q, plv)) : { coin: q.reward.coin || 0, pts: q.reward.pts || 0 };
      const info = [];
      if (q.kind === 'hunt') { info.push(KT.levelText(q, plv)); info.push(`Where: ${q.stages[0].site.where}`); if (q.stages.length > 1) info.push(`${q.stages.length} stages`); }
      if (q.patron && KT.patronName(q.patron)) info.push(`Posted by: ${KT.patronName(q.patron)}`);
      const extra = (q.reward.items || []).map(([id, n]) => `${ITEMS[id]?.name || id}${n > 1 ? ' ×' + n : ''}`);
      return `<div class="qcard${q.poster ? ' wanted' : ''}${q.tier ? ' sealed' : ''}"><b>${esc(q.title)}</b><small>${esc(KT.tierName(KT.tierOf(q)))}${q.tier ? '' : ' rank'} · ${q.scale && !q.scaled ? 'about ' : ''}${fmtCoins(pay.coin)}${q.team ? ` (your half of ${fmtCoins(q.purse || 0)})` : ''} · ${pay.pts} pts · ${esc(DU.forText(q))}</small><p>${esc(q.desc)}</p>${info.length ? `<p class="muted"><small>${info.map(esc).join(' · ')}</small></p>` : ''}${extra.length ? `<p class="muted"><small>Also pays: ${esc(extra.join(', '))}</small></p>` : ''}${busy ? '<p class="muted">You are already out on a job with a team.</p>' : !can.ok && S.rank !== 'none' ? `<p class="muted"><small>${esc(can.why)}</small></p>` : ''}<button class="btn" data-take="${i}" ${ok ? '' : 'disabled'}>${q.team ? 'Join them' : 'Take request'}</button></div>`;
    };
    const order = (list) => list.sort((a, b) => KT.tierIndex(KT.tierOf(a[0])) - KT.tierIndex(KT.tierOf(b[0])));
    const reqs = order(S.board.map((q, i) => [q, i]).filter(([q]) => !q.poster)), wanted = order(S.board.map((q, i) => [q, i]).filter(([q]) => q.poster));
    // The board by plate: a section for each rank (and seal) with work pinned under it, lowest first, each saying
    // whether it is yours to take. Your own rank's is open (or, with nothing at your rank, the ones either side of it);
    // the rest are shut, to open with a tap. What you open or shut stays so.
    const mine = SOC.rankIndex(S.rank);
    const state = (tier) => {
      if (S.rank === 'none') return { d: 9, note: 'register with the guild first', cls: ' above' };
      if (KT.SEALED[tier]) { const ok = S.rank === 'adamantite' && KT.sealedOpen(S, tier); return { d: ok ? 0 : 9, note: ok ? 'open to you' : 'not open to you', cls: ok ? ' can' : ' above' }; }
      const d = KT.tierIndex(tier) - mine;
      return d === 0 ? { d, note: 'your rank', cls: ' mine' } : d === 1 ? { d, note: 'one above you: yours to take, at your own risk', cls: ' can' }
        : d > 1 ? { d, note: 'above you: not yours to take yet', cls: ' above' } : { d, note: d === -1 ? 'one below you: yours to take' : 'below you: yours to take', cls: ' can' };
    };
    const shut = this.boardOpen ||= {};
    const sections = (list, kind) => {
      const by = new Map();
      for (const e of list) { const k = KT.tierOf(e[0]); if (!by.has(k)) by.set(k, []); by.get(k).push(e); }
      const own = by.has(S.rank);
      return [...by].map(([tier, rows]) => {
        const st = state(tier), key = kind + ':' + tier, open = shut[key] ?? (st.d === 0 || (!own && Math.abs(st.d) === 1));
        return `<details class="bsec${st.cls}" data-bkey="${esc(key)}" ${open ? 'open' : ''}><summary><b>${esc(KT.tierName(tier))}</b><small>${rows.length} ${kind === 'w' ? 'poster' : 'request'}${rows.length === 1 ? '' : 's'} · ${esc(st.note)}</small></summary><div class="board">${rows.map(([q, i]) => card(q, i)).join('')}</div></details>`;
      }).join('');
    };
    const yours = S.board.filter((q) => KT.canTake(S, q).ok).length;
    const m = this.open('wide', `<h2>Request board <small>Adventurers' Guild, E-Rantel</small></h2>
      ${S.rank === 'none' ? '<p class="warn">You must register with the guild (speak to the receptionist) before taking requests.</p>' : `<p>Your rank: <b>${esc(Q.rankName(S.rank))}</b>. You may take requests up to one rank above yours, at your own risk.${S.rank === 'adamantite' ? ' Sealed requests, above Adamantite, are yours to take as the guild opens each tier to you.' : ''} Your party's level: ${Math.round(plv)}. <b>${yours}</b> on the board ${yours === 1 ? 'is' : 'are'} yours to take.</p>`}
      ${S.coop ? '<p class="muted"><small>In a shared world this board is yours: the guild puts it up each morning at six for your own plate, and what you take is gone from your board only. The other members have boards of their own.</small></p>' : ''}
      ${reqs.length ? sections(reqs, 'r') : '<p class="muted">The board is bare. New requests are posted each morning.</p>'}
      ${wanted.length ? `<h3>Wanted</h3>${sections(wanted, 'w')}` : ''}
      ${this.wantedBoardHTML?.() || ''}
      ${this.hireBoardHTML?.() || ''}
      ${this.lessonBoardHTML?.() || ''}
      ${S.takenLog.length ? `<p class="muted">Recently taken by other teams: ${S.takenLog.slice(-4).map((t) => `${esc(t.team)} — ${esc(t.title)}`).join('; ')}</p>` : ''}
      <div class="row"><button class="btn" data-close>Close</button></div>`);
    m.querySelectorAll('details[data-bkey]').forEach((d) => d.addEventListener('toggle', () => { shut[d.dataset.bkey] = d.open; }));
    this.bind(m, '[data-take]', (d) => { const q = S.board[+d.take]; if (q) { g.acceptQuest(q); this.toast('Accepted: ' + q.title); this.openBoard(); } });
    this.bind(m, '[data-hire]', (d) => { this.close(true); this.syncMode?.(); this.hireAsk(d.hire); }); // (co-op: game/coophire.js)
    this.bind(m, '[data-lesson]', (d) => { this.close(true); this.syncMode?.(); this.lessonAsk(d.lesson); }); // (co-op: game/mentortalk.js quickLearn)
    this.bind(m, '[data-hunt]', (d) => { const why = g.coop.wanted.take(d.hunt); this.toast(why || 'Poster taken: the trail is on your map.', 4000); this.openBoard(); }); // (co-op: game/coopwanted.js)
  }
  openShop(npc, shopId) {
    const g = this.g, S = g.S, shop = SOC.SHOPS[shopId];
    if (g.mode === 'explore') g.mode = 'dialogue';
    const sellable = S.inv.filter((s) => { const it = ITEMS[s.id]; return it && it.type !== 'quest' && !g.mineAlone(s.id) && (shop.buys.includes(SOC.categoryOf(it)) || shop.fence); });
    const m = this.open('wide shop', `<h2>${esc(shop.name)} <small>${esc(npc.name)}</small></h2><p>Your money: <b>${fmtCoins(S.coin)}</b>${npc.discount ? ' · discount active' : ''}${g.acceptance() === 'shunned' && g.exposed() > 0.3 ? ' · <span class="warn">they charge your kind more</span>' : ''}</p>
      <div class="cols2"><div><h3>Buy</h3>${g.shopItems(shopId).map((id) => { const p = g.buyPrice(id, npc); return `<button class="item" data-buy="${id}" ${S.coin < p ? 'disabled' : ''}><b style="color:${RARITY_COLOR[ITEMS[id].rarity || 'common']}">${esc(ITEMS[id].name)}</b><small>${fmtCoins(p)}</small><em>${esc(this.itemDesc(ITEMS[id]))}</em>${this.shelfHTML(id)}</button>`; }).join('')}</div>
      <div><h3>Sell</h3>${sellable.map((s) => `<button class="item" data-sell="${s.id}"><b>${esc(ITEMS[s.id].name)}${s.n > 1 ? ' ×' + s.n : ''}</b><small>${fmtCoins(g.sellPrice(s.id, npc, null, shop))}</small></button>`).join('') || `<p class="muted">Nothing they want. They buy: ${shop.buys.map((c) => SOC.CATEGORIES[c]).join(', ') || 'nothing'}.</p>`}</div></div>
      <div class="row"><button class="btn" data-autosell>Auto-sell…</button><button class="btn" data-autobuy>Auto-buy…</button><button class="btn" data-autoeq>Auto-equip the party…</button><button class="btn" data-close>Done</button></div>`, { onClose: () => { if (g.mode === 'dialogue') g.mode = 'explore'; g.endTalk(); } });
    const here = () => this.openShop(npc, shopId);
    this.bind(m, '[data-autosell]', () => this.openAutoSell(g.shopMarket(npc, shopId), here));
    this.bind(m, '[data-autobuy]', () => this.openAutoBuy(g.shopMarket(npc, shopId), here));
    this.bind(m, '[data-autoeq]', () => this.openAutoEquip(g.autoChars(), here));
    this.bind(m, '[data-buy]', (d) => this.shopBuy(d.buy, g.buyPrice(d.buy, npc), () => { const err = g.buy(d.buy, 1, npc, shopId); if (!err) this.toast(`Bought ${ITEMS[d.buy].name}.`); return err; }, here));
    this.bind(m, '[data-sell]', (d) => { const err = g.sell(d.sell, 1, npc, shop); if (err) this.toast(err); else this.openShop(npc, shopId); });
  }
  // ------------------------------------------------------------------ equipment on a shop's shelf
  // Every shop's shelf (here, the cities abroad, the Eight Fingers, an arena's quartermaster, the trading post between
  // worlds) shows for each piece of equipment the level it needs and who in the party can put it on, each name green
  // if it would make them stronger than what they wear now, red if weaker (rpg/autogear.js shelfGear). Clicking one
  // compares it with what is worn and asks before buying; once bought, it asks whether to put it on, and on whom.
  shelfGear(id) { const g = this.g; return AG.shelfGear(g.partyChars().filter((c) => g.dressable(c)), g.autoCfg(), id); }
  shelfHTML(id, sg = this.shelfGear(id)) {
    if (!sg) return '';
    const S = this.g.S, can = sg.who.filter((w) => !w.why);
    const pct = (x) => (x < 9.95 ? x.toFixed(1) : String(Math.round(x)));
    const chip = (w) => {
      const k = w.gain == null || Math.abs(w.gain) < 0.05 ? 'even' : w.gain > 0 ? 'up' : 'down';
      const v = k === 'up' ? ` ▲ +${pct(w.gain)}%` : k === 'down' ? ` ▼ −${pct(-w.gain)}%` : w.gain == null ? '' : ' = same';
      return `<i class="sg-who ${k}" title="${esc(k === 'up' ? 'Stronger than what they wear now' : k === 'down' ? 'Weaker than what they wear now' : 'About the same as what they wear now')}">${esc(w.c === S.player ? 'You' : w.c.name)}${v}</i>`;
    };
    const lvOk = CH.totalLevel(S.player) >= sg.lv, aff = !lvOk && CH.hasTalent(S.player, 'affinity'); // Item Affinity (a human's Born Talent): no level limit
    return `<span class="sgear"><i class="sg-lv ${lvOk || aff ? 'ok' : 'no'}">Level ${sg.lv} required${aff ? ' (Item Affinity: not for you)' : ''}</i>${can.length ? can.map(chip).join('') : '<i class="sg-none">Nobody in your party can use it</i>'}</span>`;
  }
  // Buy one thing from a shelf: anything but equipment at once, as ever; equipment by way of shopCompare. buy() pays
  // and hands it over, and returns an error or null; back() reopens the shop. o.price: the price as shown (marks, not
  // coin); o.later: it is handed over later (the trading post), so there is nothing to put on yet.
  shopBuy(id, price, buy, back, o = {}) {
    const sg = this.shelfGear(id);
    if (!sg) { const err = buy(); if (err) this.toast(err); back(); return; }
    this.shopCompare(id, price, buy, back, o, sg, null);
  }
  shopCompare(id, price, buy, back, o, sg, pick) {
    const g = this.g, S = g.S, it = ITEMS[id], chars = sg.who.map((w) => w.c);
    // what you wear, unless you can't wear it and someone else can
    const c = pick || (sg.who.find((w) => w.c === S.player && !w.why) || sg.who.find((w) => !w.why))?.c || S.player;
    const prob = CH.equipProblem(c, id), warn = prob ? [] : CH.equipWarnings(c, id), who = c === S.player ? 'you' : c.name;
    // one tab for each member, and arrows either side to step through them
    const at = Math.max(0, chars.indexOf(c)), n = chars.length;
    const tabs = n > 1 ? `<div class="sg-pick"><button class="btn sg-arrow" data-sgc="${(at + n - 1) % n}" title="Previous party member">◀</button><div class="tabs sg-tabs">${chars.map((x, i) => `<button class="tab ${x === c ? 'on' : ''}" data-sgc="${i}">${esc(x === S.player ? 'You' : x.name)}</button>`).join('')}</div><button class="btn sg-arrow" data-sgc="${(at + 1) % n}" title="Next party member">▶</button></div>` : '';
    const cost = o.price || fmtCoins(price);
    const m = this.open('small sgbuy', `<h2 style="color:${RARITY_COLOR[it.rarity || 'common']}">${esc(it.name)} <small>${esc(cost)}</small></h2>
      ${this.shelfHTML(id, sg)}
      ${it.desc ? `<p class="idesc">${esc(it.desc)}</p>` : ''}
      ${tabs ? `<p class="muted">Compare it with what each of you wears:</p>${tabs}` : ''}
      ${prob ? `<p class="warn">${esc(c === S.player ? 'You' : c.name)}: ${esc(prob)}.</p>${this.itemStatsHTML(it, c)}` : `${this.itemCompareHTML(c, it)}${this.equipPreviewHTML(c, id)}`}
      ${warn.map((x) => `<p class="warn">${esc(x)}</p>`).join('')}
      ${o.later ? `<p class="muted">${esc(o.later)}</p>` : ''}
      <p>Buy it${prob ? '' : `, to put on ${esc(who)} or keep`}?</p>
      <div class="row"><button class="btn primary" data-sgyes>Buy for ${esc(cost)}</button><button class="btn" data-sgno>Back</button></div>`, { onClose: back });
    this.bind(m, '[data-sgc]', (d) => this.shopCompare(id, price, buy, back, o, sg, chars[+d.sgc]));
    this.bind(m, '[data-sgno]', () => { this.close(true); back(); });
    this.bind(m, '[data-sgyes]', () => {
      this.close(true);
      const err = buy();
      if (err) { this.toast(err); back(); return; }
      if (o.later) back(); else this.shopEquipAsk(id, back, c);
    });
  }
  // Just bought: put it on now? Whoever in the party can, the one it was compared on first, each with how much
  // stronger (or weaker) it makes them.
  shopEquipAsk(id, back, first = null) {
    const g = this.g, S = g.S, it = ITEMS[id], sg = this.shelfGear(id);
    const can = (sg?.who || []).filter((w) => !w.why).sort((a, b) => (b.c === first) - (a.c === first));
    if (!can.length || !CH.invCount(S.inv, id)) { back(); return; }
    const nm = (c) => (c === S.player ? 'yourself' : c.name);
    const gain = (w) => (w.gain == null || Math.abs(w.gain) < 0.05 ? '' : w.gain > 0 ? ` <span class="up">▲ +${w.gain.toFixed(1)}%</span>` : ` <span class="down">▼ −${(-w.gain).toFixed(1)}%</span>`);
    const m = this.open('small sgeq', `<h2 style="color:${RARITY_COLOR[it.rarity || 'common']}">${esc(it.name)} <small>bought</small></h2><p>Put it on now?</p>
      <div class="col">${can.map((w, i) => `<button class="btn ${i ? '' : 'primary'}" data-sgeq="${i}">Equip on ${esc(nm(w.c))}${w.slot === 'off' ? ' (off hand)' : ''}${gain(w)}</button>`).join('')}
      <button class="btn" data-sgkeep>Keep it in the bag</button></div>`, { onClose: back });
    this.bind(m, '[data-sgeq]', (d) => {
      const w = can[+d.sgeq], err = CH.equipItem(w.c, S.inv, id, w.slot);
      if (err) this.toast(err);
      else { g.redressed?.(w.c); g.refreshPlayerModel(); this.toast(`${w.c === S.player ? 'You put on' : `${w.c.name} puts on`} the ${it.name}.`); }
      this.close(true); back();
    });
    this.bind(m, '[data-sgkeep]', () => { this.close(true); back(); });
  }
  // ------------------------------------------------------------------ journeys beyond the map
  openTravel(edge) {
    const g = this.g, S = g.S, E = TR.EDGES[edge];
    if (!E || (g.mode !== 'explore' && g.mode !== 'menu')) return;
    g.mode = 'menu';
    const st = this.tv ||= { mode: 'coach' };
    const cards = E.dests.map((id) => {
      const R = REGIONS[id], q = TR.journeyQuote(S, id, st.mode, g.travelCtx());
      const cost = q.fare ? `${fmtCoins(q.fare)} fare` : q.rations || q.short ? `${q.rations + q.short} rations` : 'free';
      const pace = g.ridePace(st.mode), rode = q.days && pace > 1 ? Math.max(1, Math.round(q.days / pace)) : 0;
      return `<div class="qcard"><b>${esc(R.full)}</b><small>${q.days ? (rode ? `about ${rode} day${rode === 1 ? '' : 's'} riding ${esc(S.horse.name)} (${q.days} on foot)` : `${q.days} days`) : ''}${q.risk != null ? ` · ambush risk ${Math.round(q.risk * 100)}%` : ''}${q.fare != null ? ` · ${cost}` : ''}</small><p>${esc(R.desc)}</p>
        ${q.problems.length ? `<ul class="reqs">${q.problems.map((x) => `<li class="no">${esc(x)}</li>`).join('')}</ul>` : ''}${q.warnings.map((w) => `<p class="warn">${esc(w)}</p>`).join('')}
        ${st.mode === 'walk' ? `<div class="row"><button class="btn primary" data-walkroad="${id}" ${q.problems.length ? 'disabled' : ''}>Walk the road</button><button class="btn" data-go="${id}" ${q.problems.length ? 'disabled' : ''}>Let the days pass</button></div>` : `<button class="btn primary" data-go="${id}" ${q.problems.length ? 'disabled' : ''}>Set out</button>`}</div>`;
    });
    const m = this.open('wide', `<h2>${icon('map')} ${esc(PLACES[edge].name)}</h2>
      <p>The road leaves the lands you know here. ${S.party.length ? 'Your party travels with you.' : 'You travel alone.'} ${S.horse ? (g.horseWithYou() ? `${esc(S.horse.name)} comes with you. ` : `${esc(S.horse.name)} is not with you, and stays where it is. `) : ''}Companions told to wait stay where they are. The days pass on the road: your lands, shops, wagons and orders at home go on without you.</p>
      <div class="row">${Object.entries(TR.MODES).map(([k, M]) => `<button class="btn ${st.mode === k ? 'primary' : ''}" data-mode="${k}">${esc(M.name)}</button>`).join('')}</div><p class="muted">${esc(TR.MODES[st.mode].desc)}${st.mode === 'walk' ? ' Walk the road and you cross it yourself, every pace of it so many minutes of the journey, with a camp at the end of each day\'s march; whoever waits on it stands on it. Or let the days pass, and meet them here at the edge.' : ' The coach drives the road at a trot, every pace of it so many minutes of the journey. Ride on the bench or climb down and walk beside it; it waits for you if you fall behind. Whatever waits on the road steps out ahead of it.'}</p>
      <div class="board">${cards.join('')}</div><div class="row"><button class="btn" data-close>Stay</button></div>`);
    this.bind(m, '[data-mode]', (d) => { st.mode = d.mode; this.openTravel(edge); });
    this.bind(m, '[data-go]', (d) => { const err = g.journey(d.go, st.mode, false); if (err) this.toast(err); });
    this.bind(m, '[data-walkroad]', (d) => { const err = g.journey(d.walkroad, 'walk', false, true); if (err) this.toast(err); });
  }
  // The city screen while you are abroad. The world map waits at the edge road until you come back.
  // In a city you walk round (rpg/travel.js CITY_MAPS) there is no city screen: each venue opens on its own, from
  // the person who keeps it (game/dialogue.js) or the road out of the gate.
  openAbroad(venue = null, npc = null) {
    const g = this.g, S = g.S, A = S.abroad;
    if (!A) return;
    const walk = !!g.city;
    if (walk && !venue) return;
    if (venue === 'arena') return this.openArena(A.region, npc);
    const R = REGIONS[A.region], C = TR.CITIES[A.region], N = NZ.naz(S);
    if (!walk) g.mode = 'abroad';
    else if (g.mode === 'explore') g.mode = 'dialogue';
    const tab = walk ? venue : this.abTab && (['market', 'inn', 'news', 'home', ...C.special].includes(this.abTab)) ? this.abTab : 'market';
    const names = { market: walk ? 'The plaza market' : 'Market', inn: 'Inn', news: 'Rumours', court: A.region === 'capital' ? 'The royal court' : 'The Imperial court', blackmarket: 'Eight Fingers', arena: 'Imperial Arena', temple: 'The Cathedral of the Six', tunnels: 'The tunnels', council: 'The Council', home: 'Journey home', academy: 'The Imperial Magic Academy', armoury: 'The Imperial Armoury', chapel: TR.TEMPLE_HEAL[A.region]?.title || 'The Temple of the Four' };
    if (C.special.includes('front')) names.front = TR.FRONT_TEXT[TR.frontPhase(S)].tab;
    const tabs = ['market', 'inn', 'news', ...C.special, 'home'];
    const deliveries = S.quests.filter((q) => q.state === 'active' && q.kind === 'abroad' && q.target.region === A.region && CH.invCount(S.inv, q.target.item) > 0);
    const shop = walk && TR.CITY_SHOPS[A.region]?.[tab] ? tab : null, V = shop && TR.CITY_SHOPS[A.region][shop];
    let body = '';
    if (tab === 'market' || shop) {
      const stock = TR.cityStock(A.region, shop, dayOf(S.t)), sell = S.inv.filter((x) => !g.mineAlone(x.id) && TR.citySellPrice(A.region, x.id, shop) > 0);
      const note = V?.buys ? `They buy only ${V.buys.map((c) => esc(SOC.CATEGORIES[c])).join(' and ').toLowerCase()}, at the city's prices.` : `Cheap here: ${Object.keys(R.sells).filter((id) => ITEMS[id]).map((id) => esc(ITEMS[id].name)).join(', ')}. Sells high here: ${Object.entries(R.wants).map(([c, v]) => `${esc(SOC.CATEGORIES[c])} (×${v})`).join(', ')}.`;
      body = `<p class="muted">${note}</p>
        <div class="cols2"><div><h3>Buy</h3>${stock.map((x) => `<button class="item" data-buy="${x.id}" ${S.coin < x.price ? 'disabled' : ''}><b style="color:${RARITY_COLOR[ITEMS[x.id].rarity || 'common']}">${esc(ITEMS[x.id].name)}</b><small>${fmtCoins(x.price)}</small><em>${esc(this.itemDesc(ITEMS[x.id]))}</em>${this.shelfHTML(x.id)}</button>`).join('')}</div>
        <div><h3>Sell</h3>${sell.map((x) => `<button class="item" data-sell="${x.id}"><b>${esc(ITEMS[x.id].name)}${x.n > 1 ? ' ×' + x.n : ''}</b><small>${fmtCoins(TR.citySellPrice(A.region, x.id, shop))}</small></button>`).join('') || '<p class="muted">Nothing they want.</p>'}</div></div>
        <div class="row"><button class="btn" data-autosell>Auto-sell…</button><button class="btn" data-autobuy>Auto-buy…</button><button class="btn" data-autoeq>Auto-equip the party…</button></div>`;
    } else if (tab === 'inn') {
      body = `<p>${esc(C.innName)}. A room for the night costs ${fmtCoins(C.inn * (1 + S.party.length))} for your party. A good night's sleep restores everyone and helps injuries heal.</p><div class="row"><button class="btn primary" data-inn ${S.coin < C.inn * (1 + S.party.length) ? 'disabled' : ''}>Take rooms until morning</button></div>`;
    } else if (tab === 'news') {
      const r = new RNG(dayOf(S.t) * 17 + A.region.length * 101);
      body = `${TR.rumoursAt(A.region, S.t, () => r.float(0, 1)).map((t) => `<p class="pre">“${esc(t)}”</p>`).join('')}<p class="muted">News from home arrives late here. What you hear changes as the months go by.</p>`;
    } else if (tab === 'chapel') {
      const T = TR.TEMPLE_HEAL[A.region], p = T.each * (1 + S.party.length), ok = S.player.karma >= T.minKarma;
      const hurt = g.partyChars().filter((c) => { const d = CH.derived(c); return c.hp < d.maxHp || c.mp < d.maxMp || c.injured; }).length;
      body = `<p>${esc(T.text || 'The Temple of the Four Great Gods: Fire, Water, Wind and Earth. Its priests heal anyone who brings the offering,')} ${fmtCoins(T.each)} for each of you.</p>${ok ? '' : '<p class="warn">The priest has heard what you have done. The Four do not bless you.</p>'}<p class="muted">${hurt ? `${hurt} of your party ${hurt === 1 ? 'is' : 'are'} hurt or spent.` : 'Nobody in your party is hurt.'}</p><div class="row"><button class="btn primary" data-heal ${!ok || S.coin < p ? 'disabled' : ''}>Healing for everyone (${fmtCoins(p)})</button></div>`;
    } else if (tab === 'court') {
      const Ct = CT.COURTS[A.region], pr = walk ? CT.audienceCheck(S, A.region, g.careerCtx()) : ['The court is in the city: walk to it.'];
      const last = S.audiences?.[A.region];
      body = `<p>${esc(Ct.about)}</p><p class="muted">If ${esc(Ct.style.replace('His', 'his'))} will receive you, the gates are opened and a guard takes you in to ${esc(Ct.hall)}: you walk up to the throne and speak to ${A.region === 'capital' ? 'the King' : 'the Emperor'} yourself.${last != null ? ` You were last received on ${fmtDate(last)}.` : ''}</p>${pr.length ? `<ul class="reqs">${pr.map((x) => `<li class="no">${esc(x)}</li>`).join('')}</ul>` : ''}<div class="row"><button class="btn primary" data-audience ${pr.length ? 'disabled' : ''}>Ask for an audience${Ct.gifts ? ` (${fmtCoins(Ct.gifts)} in gifts)` : ''}</button></div>`;
    } else if (tab === 'blackmarket') {
      body = `<p>Behind a brothel in the warehouse district, the Eight Fingers sell what the law forbids. Prices are steep, and nobody asks your name.</p><div class="col">${TR.BLACKMARKET.filter((id) => !(TRE.BLACKMARKET_CANON.includes(id) && S.canonGot?.[id])).map((id) => { const p = Math.round(ITEMS[id].value * 1.4); return `<button class="item" data-bm="${id}" ${S.coin < p ? 'disabled' : ''}><b>${esc(ITEMS[id].name)}</b><small>${fmtCoins(p)}</small><em>${esc(this.itemDesc(ITEMS[id]))}</em>${this.shelfHTML(id)}</button>`; }).join('')}</div>`;
    } else if (tab === 'arena') {
      const Ar = ARN.ARENAS[A.region];
      body = `<p>${esc(Ar?.about || '')}</p><div class="row"><button class="btn primary" data-arenago>Go to ${esc(Ar?.name || 'the arena')}</button></div>`;
    } else if (tab === 'temple') {
      const p = 50 * (1 + S.party.length), ok = S.player.karma >= -50;
      body = `<p>The great cathedral of the Six. Its priests heal anyone of faith who can pay the offering.</p>${ok ? '' : '<p class="warn">The priests look at you and see what you have done. They will not bless you.</p>'}<div class="row"><button class="btn primary" data-bless ${!ok || S.coin < p ? 'disabled' : ''}>Healing and blessing (${fmtCoins(p)})</button></div>`;
    } else if (tab === 'tunnels') {
      const t = TR.tunnelFight(CH.totalLevel(S.player)), done = A.tunnelDay === dayOf(S.t);
      body = `<p>The dwarves' outer tunnels are under attack by the quagoa every night. Their council pays a bounty of ${fmtCoins(t.bounty)} for every band driven out.</p><p class="warn">This is no arena: the quagoa kill.</p><div class="row"><button class="btn primary" data-tunnel ${done ? 'disabled' : ''}>${done ? 'You fought today' : 'Go down into the tunnels'}${done ? '' : this.threatChip(g.threat(t.members.map(([mid, l]) => unitFromMonster(mid, 'enemy', { lvl: l }))))}</button></div>`;
    } else if (tab === 'front') {
      const t = TR.frontFight(S, CH.totalLevel(S.player)), F = TR.FRONT_TEXT[t.phase], done = A.frontDay === dayOf(S.t), H = S.holyFront || {};
      const rec = H.won || H.lost ? `<p class="muted">Your record at the front: ${H.won || 0} won${H.lost ? `, ${H.lost} lost or fled` : ''}${H.warWon ? `; ${H.warWon} with the liberation army` : ''}.</p>` : '';
      const elm = walk && g.city.region === 'holy'; // Elmsport itself (world/elmsport.js), not the camp up north
      const north = walk && !elm ? '' : `<p class="muted">Or go up yourself: the north of the Holy Kingdom is two days up the coast road${t.phase === 'watch' ? ', under the Great Wall' : t.phase === 'war' ? ', where the liberation army is camped in the hills' : ''}. You can walk it, talk to the people there and fight where the fighting is.</p><div class="row"><button class="btn" data-north>Ride north (two days)</button></div>`;
      body = `<p>${esc(F.about)} The bounty is ${fmtCoins(t.bounty)} a band${S.flags['holy.asked'] ? ', more for you: the envoys asked for you by name' : ''}.</p>${rec}<p class="warn">This is no arena: they kill.</p><div class="row"><button class="btn primary" data-front ${done ? 'disabled' : ''}>${done ? 'You fought today' : esc(F.go)}${done ? '' : this.threatChip(g.threat(t.members.map(([mid, l]) => unitFromMonster(mid, 'enemy', { lvl: l }))))}</button></div>${north}`;
    } else if (tab === 'council') {
      const knows = S.flags['nazarick.seen'] || S.flags['ainz.met'];
      body = `<p>The Council State's envoys ask every traveller from the Kingdom the same questions: about a white tomb, about a masked magic caster, about undead that do not rot.</p>${S.flags['argland.told'] ? '<p class="muted">You have told them what you know.</p>' : knows ? `<div class="row"><button class="btn primary" data-council>Tell them what you know (600c)</button></div>${NZ.friendly(S) ? '<p class="warn">You deal with the Tomb. It will learn of this.</p>' : ''}` : '<p class="muted">You know nothing they want.</p>'}`;
    } else if (tab === 'home') {
      const back = TR.edgeOf(A.region);
      const way = walk ? g.world.plan.meta[A.region]?.exitNote : `The way home is by the ${PLACES[back].name}.`;
      body = `<p>You have been in ${esc(R.name)} since ${fmtDate(A.since)}. ${esc(way || '')}${walk ? ' Companions you told to wait here stay in the city.' : ''}</p><div class="board">${Object.entries(TR.MODES).map(([k, M]) => {
        const days = Math.max(1, Math.round(R.days * M.speed)), fare = M.fare * days * (1 + S.party.length), off = (k === 'coach' && A.region === 'dwarves') || fare > S.coin;
        return `<div class="qcard"><b>${esc(M.name)}</b><small>${g.ridePace(k) > 1 ? `about ${Math.max(1, Math.round(days / g.ridePace(k)))} days riding ${esc(S.horse.name)} (${days} on foot)` : `${days} days`} · ${fare ? fmtCoins(fare) : `${days * (1 + S.party.length)} rations`} · ambush risk ${Math.round(R.danger * M.risk * 100)}%</small><p>${esc(M.desc)}</p>${k === 'walk' ? `<div class="row"><button class="btn primary" data-walkhome ${off ? 'disabled' : ''}>Walk the road home</button><button class="btn" data-home="${k}" ${off ? 'disabled' : ''}>Let the days pass</button></div>` : `<button class="btn primary" data-home="${k}" ${off ? 'disabled' : ''}>Set out for home</button>`}</div>`;
      }).join('')}${(() => {
        const w = CAR.wagonWaiting(S, A.region);
        if (!w) return '';
        const T = w.trip, n = T.guards || 0;
        return `<div class="qcard"><b>With your wagon</b><small>${T.days} days · no fare: it carries its own stores · ambush risk ${Math.round(Math.min(0.9, T.risk * 0.7) * 100)}%</small><p>${esc(w.name)}${w.cargo.length ? `, with ${CAR.cargoCount(w)} goods aboard` : ''}${n ? ` and ${n} hired guard${n === 1 ? '' : 's'}` : ''}, back the way it came to ${esc(CAR.placeName(T.from))}. Whatever waits on the road meets you where it comes back onto the borderlands, with the wagon and its guards beside you.</p><div class="row"><button class="btn primary" data-home="wagon">Ride home with it</button><button class="btn" data-wagonalone>Send it home alone</button></div></div>`;
      })()}</div>`;
    }
    const money = `<p>Your money: <b>${fmtCoins(S.coin)}</b>${N.stance === 'enemy' && N.heat ? ` · the Tomb's attention cools faster here (${Math.round(N.heat)})` : ''}</p>`;
    const hand = deliveries.map((q) => `<div class="pcard"><b>${esc(q.title)}</b><p>${esc(q.desc)}</p><button class="btn primary" data-deliver="${q.id}">Hand over the report</button></div>`).join('');
    const m = walk
      ? this.open('wide venue', `<h2>${icon('castle')} ${esc(V?.name || names[tab])} <small>${npc ? esc(npc.name) + ' · ' : ''}${esc(R.name)} · ${fmtDate(S.t)}, ${fmtClock(S.t)}</small></h2>${money}${hand}
        <div class="abroad-body">${body}</div><div class="row"><button class="btn" data-close>Done</button></div>`, { onClose: () => { if (g.mode === 'dialogue') g.mode = 'explore'; g.endTalk(); } })
      : this.open('wide abroad', `<h2>${icon('castle')} ${esc(R.name)} <small>${esc(R.full)} · ${fmtDate(S.t)}, ${fmtClock(S.t)}</small></h2>
      <p class="muted">${esc(R.desc)}</p>${money}${hand}
      <div class="tabs">${tabs.map((t) => `<button class="tab ${t === tab ? 'on' : ''}" data-abt="${t}">${esc(names[t])}</button>`).join('')}</div>
      <div class="abroad-body">${body}</div>
      <div class="row"><button class="btn" data-save>Save game</button></div>`);
    const re = () => this.openAbroad(venue, npc);
    this.bind(m, '[data-abt]', (d) => { this.abTab = d.abt; re(); });
    this.bind(m, '[data-save]', () => { this.toast(g.autosave('abroad', true) ? 'Saved (autosave slot).' : 'Could not save.'); });
    this.bind(m, '[data-buy]', (d) => {
      const x = TR.cityStock(A.region, shop, dayOf(S.t)).find((y) => y.id === d.buy);
      if (x) this.shopBuy(x.id, x.price, () => { if (S.coin < x.price) return 'You can\'t pay for that.'; S.coin -= x.price; CH.invAdd(S.inv, x.id, 1); g.sfx('coin'); return null; }, re);
    });
    this.bind(m, '[data-sell]', (d) => { const p = TR.citySellPrice(A.region, d.sell, shop); if (p && CH.invRemove(S.inv, d.sell, 1)) { S.coin += p; g.sfx('coin'); } re(); });
    this.bind(m, '[data-autosell]', () => this.openAutoSell(g.abroadMarket(shop), re));
    this.bind(m, '[data-autobuy]', () => this.openAutoBuy(g.abroadMarket(shop), re));
    this.bind(m, '[data-autoeq]', () => this.openAutoEquip(g.autoChars(), re));
    this.bind(m, '[data-bm]', (d) => {
      const p = Math.round(ITEMS[d.bm].value * 1.4);
      this.shopBuy(d.bm, p, () => {
        if (S.coin < p) return 'You can\'t pay for that.';
        if (TRE.BLACKMARKET_CANON.includes(d.bm) && S.canonGot?.[d.bm]) return 'They have no more of those.';
        S.coin -= p; CH.invAdd(S.inv, d.bm, 1); g.gotCanon(d.bm); g.sfx('coin'); return null;
      }, re);
    });
    this.bind(m, '[data-inn]', () => {
      const p = C.inn * (1 + S.party.length); if (S.coin < p) return;
      S.coin -= p; const h = hourOf(S.t), hrs = h < 6 ? 6 - h : 30 - h;
      g.rest(Math.max(6, hrs), true, 'bed'); g.mode = 'abroad';
      this.toast(`You wake at ${fmtClock(S.t)}, ${fmtDate(S.t)}, rested.`); re();
    });
    this.bind(m, '[data-audience]', () => { if (CT.audienceCheck(S, A.region, g.careerCtx()).length) return; this.close(true); if (g.mode === 'dialogue') g.mode = 'explore'; g.endTalk?.(); if (!g.startAudience(A.region)) re(); });
    this.bind(m, '[data-heal]', () => { const T = TR.TEMPLE_HEAL[A.region], p = T.each * (1 + S.party.length); if (S.coin < p || S.player.karma < T.minKarma) return; S.coin -= p; for (const c of g.partyChars()) { CH.restore(c); c.injured = 0; } g.sfx('levelup'); this.toast('The priests of the Four heal every wound.'); re(); });
    this.bind(m, '[data-bless]', () => { const p = 50 * (1 + S.party.length); if (S.coin < p) return; S.coin -= p; for (const c of g.partyChars()) { CH.restore(c); c.injured = 0; } g.factionRep('theocracy', 1); g.sfx('levelup'); this.toast('The priests heal every wound.'); re(); });
    this.bind(m, '[data-council]', () => { S.flags['argland.told'] = S.t; S.coin += 600; g.factionRep('argland', 10); if (NZ.friendly(S)) { const N2 = NZ.naz(S); N2.favor = Math.max(0, N2.favor - 30); g.factionRep('nazarick', -15); g.journal('You sold the Council State what you know about the Tomb. Somewhere, someone made a note of it.', true); } else g.journal('You told the Council State\'s envoys what you know about the white tomb. They paid well, and asked you to keep your eyes open.', true); re(); });
    this.bind(m, '[data-deliver]', (d) => { const q = S.quests.find((x) => x.id === d.deliver); if (q) { CH.invRemove(S.inv, q.target.item, 1); g.completeQuest(q); } re(); });
    this.bind(m, '[data-arenago]', () => this.openArena(A.region));
    this.bind(m, '[data-tunnel]', () => {
      const t = TR.tunnelFight(CH.totalLevel(S.player)); A.tunnelDay = dayOf(S.t);
      const T = g.city && g.world.plan.meta.tunnels; // walking Feo Jera: the fight is at the barricade, the quagoa coming up the tunnel
      g.abroadBattle({ enemies: t.members.map(([mid, l]) => unitFromMonster(mid, 'enemy', { lvl: l })), title: 'The quagoa tunnels', canFlee: true, meta: { lethal: true }, at: T?.fight, atYaw: T?.yaw, from: T?.from }, (res) => { if (res.state === 'victory') { S.coin += t.bounty; g.factionRep('dwarves', 4); g.journal(`You drove a quagoa band out of the dwarves' tunnels. Bounty: ${fmtCoins(t.bounty)}.`, true); } });
    });
    this.bind(m, '[data-front]', () => {
      const t = TR.frontFight(S, CH.totalLevel(S.player)), F = TR.FRONT_TEXT[t.phase]; A.frontDay = dayOf(S.t);
      // up north, the fight is where the war bands are (world/roble.js FIELDS.front): over the Wall, by the prison camp, or in the hills past the breach
      const at = g.city?.region === 'holy_north' ? NORTH_FRONT[t.phase] : g.city?.region === 'holy' ? g.world.plan.meta.holy.field : null; // (Elmsport: out on the coast road)
      g.abroadBattle({ enemies: t.members.map(([mid, l]) => unitFromMonster(mid, 'enemy', { lvl: l })), title: F.title, canFlee: true, meta: { lethal: true }, ...(at ? { at, atYaw: Math.PI / 2 } : {}) }, (res) => {
        const H = (S.holyFront ||= { won: 0, lost: 0, warWon: 0 });
        if (res.state !== 'victory') { H.lost++; return; }
        H.won++; if (t.phase === 'war') H.warWon++;
        S.coin += t.bounty; g.factionRep('holy', t.phase === 'war' ? 6 : 4);
        g.journal(t.phase === 'war' ? `You broke one of Jaldabaoth's war bands with the Holy Kingdom's liberation army. Bounty: ${fmtCoins(t.bounty)}.` : t.phase === 'after' ? `You hunted down one of the last war bands in the hills of the Holy Kingdom. Bounty: ${fmtCoins(t.bounty)}.` : `You drove a war band of the hill tribes back over the Great Wall. Bounty: ${fmtCoins(t.bounty)}.`, true);
      });
    });
    this.bind(m, '[data-north]', () => { const err = g.enterNorth(); if (err) this.toast(err); });
    this.bind(m, '[data-home]', (d) => { const err = g.journey(null, d.home, true); if (err) this.toast(err); });
    this.bind(m, '[data-walkhome]', () => { const err = g.journey(null, 'walk', true, true); if (err) this.toast(err); });
    this.bind(m, '[data-wagonalone]', () => { const w = CAR.wagonWaiting(S, A.region); if (!w) return; CAR.sendHome(S, w, S.t); g.journal(`${w.name} sets off home without you.`, true); g.convoyCheck(); this.openAbroad('home'); });
  }
  // An arena (rpg/arena.js): the Ranked Ladder (ui/pgui.js; today's card in its place for a game not signed in), the
  // gauntlet, the tournament, wagers, the champion, the quartermaster's prizes and your record there. Opened by the master of the ring (game/dialogue.js) and, between the fights of a
  // gauntlet or a tournament, by the game itself.
  // The arena's window drawn again as it is, without a sound: the house's odds came back from its trials
  // (rpg/arena.js setTrialRunner). Only when the arena's own window is the one open, on a tab that shows odds.
  refreshArena() {
    if (!this.modal?.classList.contains('arena') || !this.arId || !['cup', 'wager'].includes(this.arTab) || this.g.mode !== 'dialogue') return;
    this.quiet = true;
    try { this.openArena(this.arId, this.arNpc, this.arTab); } finally { this.quiet = false; }
  }
  // o.only: called up at the ladder that stands on the sand (game.js useBlock): the Ranked Ladder alone, with no other
  // tab; the rest is the master's to offer. It stays so through the fights you call there, until you ask the master.
  openArena(id, npc = null, tab = null, o = {}) {
    const g = this.g, S = g.S, A = ARN.ARENAS[id];
    if (!A || !S) return;
    this.arOnly = o.only ?? (tab === 'ranked' && !npc && !!this.arOnly && this.arId === id);
    if (this.arOnly) tab = 'ranked';
    if (g.mode === 'explore') g.mode = 'dialogue';
    if (tab) this.arTab = tab;
    else if (this.arId !== id) this.arTab = 'ranked';
    if (this.arTab === 'card' || this.arTab === 'worlds') this.arTab = 'ranked'; // (the Other worlds tab is gone: players trade in their own world)
    this.arId = id; this.arNpc = npc || (this.arId === id ? this.arNpc : null);
    tab = this.arTab || 'ranked';
    if (ARN.gauntletLeft(S, id)) { g.arenaGauntletCash(id, true); this.toast('You were gone from the sand too long: the master paid you the gauntlet\'s pot and closed it.'); }
    const r = ARN.rec(S, id), d = dayOf(S.t), side = g.arenaSide(), k = ARN.rankOf(r.fame), next = ARN.RANKS[k + 1];
    // the danger of each fight, worked out once a day for the party you have
    const memo = (this.arThreat ||= new Map());
    if (memo.size > 80) memo.clear();
    const sizeUp = (key, foes, solo) => {
      const kk = `${id}:${d}:${key}:${side.P}:${Math.round(side.L * 10)}`;
      if (!memo.has(kk)) memo.set(kk, g.threat(ARN.foeUnits(foes), [], { solo, sport: true, arena: true }));
      return memo.get(kk);
    };
    // backing yourself: the stake chosen above (this.arStake) and what the house would pay on you for this fight
    // (two stakes: this.arSelf on yourself, this.arStake on others' fights, so neither is placed by mistake)
    const stake = this.arStake || 0, selfStake = S.coin >= (this.arSelf || 0) ? this.arSelf || 0 : 0;
    const chip = (key, foes, solo) => { const t = sizeUp(key, foes, solo); return this.threatChip(t) + (selfStake ? ` <small>· ${fmtCoins(selfStake)} on you pays ${ARN.payAt(ARN.selfOdds(t?.edge))}×</small>` : ''); };
    const stakeRow = (what, self = false) => { const v = self ? selfStake : stake, at = self ? 'data-self' : 'data-stake'; return `<div class="row wrap stakes"><span class="muted">${what}</span><button class="btn mini ${v ? '' : 'on'}" ${at}="0">No bet</button>${ARN.STAKES.map((st) => `<button class="btn mini ${v === st ? 'on' : ''}" ${at}="${st}" ${S.coin < st ? 'disabled' : ''}>${fmtCoins(st)}</button>`).join('')}</div>`; };
    // the bouts you bet on: watched from the stands (game.js spectateBout), or only their results
    const watch = this.arWatch !== false;
    const watchRow = () => `<div class="row wrap stakes"><span class="muted">Bouts you bet on:</span><button class="btn mini ${watch ? 'on' : ''}" data-awatch="1">${icon('eye')} Watch from the stands</button><button class="btn mini ${watch ? '' : 'on'}" data-awatch="0">Just the result</button></div>`;
    const betBtn = (attr, name, pay) => `<button class="btn" ${attr} ${stake && S.coin >= stake ? '' : 'disabled'}>Back ${esc(name)} <small>${pay}×</small></button>`;
    const who = (f) => (f.kind === 'beast' ? `${esc(f.name)} <span class="muted">lv ${f.lvl}</span>` : f.kind === 'house' ? `${esc(f.name)} <span class="muted">${esc(f.what || '')}, lv ${f.lvl}${f.g ? ` · beaten ${f.g}× in tournaments, stronger for it` : ''}</span>` : `${esc(f.name)} <span class="muted">${esc(RACES[f.race]?.name || f.race)} ${esc(CH.className(f.cls, f))}, lv ${f.lvl}</span>`);
    const foeList = (foes) => `<ul class="reqs">${foes.map((f) => `<li>${who(f)}</li>`).join('')}</ul>`;
    const pays = (o) => [o.prize ? fmtCoins(o.prize) : null, o.marks ? `${o.marks} marks` : null, o.fame ? `+${o.fame} fame` : null, ...(o.items || []).map((it) => ITEMS[it]?.name)].filter(Boolean).join(' · ');
    const vitals = () => `<div class="row wrap">${g.partyChars().map((c) => { const dv = CH.derived(c); return `<span class="pill">${esc(c.name)} ${c.hp}/${dv.maxHp} HP · ${c.mp}/${dv.maxMp} MP</span>`; }).join(' ')}</div>`;
    const TABS = { ranked: 'Ranked Ladder', gauntlet: 'Gauntlet', cup: 'Tournament', wager: 'Wagers', champion: 'Champion', prizes: 'Prizes', record: 'Record' };
    let body = '';
    if (tab === 'ranked') {
      body = rankedHTML(this, id);
    }
    // a game that can't reach the ladder (not signed in) has today's card here instead: the house's bouts, as before
    if (tab === 'ranked' && g.pg.why() && !this.arOnly) {
      const offers = ARN.offers(S, id, side.L, side.P, side.Lsolo);
      body += `<h3>Today's card</h3><p class="muted">Until then, the house's own bouts: they count for your fame and marks here, not on the ladder. Bouts are to submission. Everyone starts fresh, and nothing that happens on the sand follows you out. ${S.party.length ? 'Your companions fight beside you, except in single combat.' : ''}</p>${stakeRow('Back yourself:', true)}<div class="board">${offers.map((o) => `<div class="qcard"><b>${esc(o.title)}</b><small>${pays(o)}</small><p class="muted">${esc(ARN.MODES[o.mode].desc)}</p>${foeList(o.foes)}
        <button class="btn primary" data-offer="${o.key}" ${o.done || o.locked ? 'disabled' : ''}>${o.done ? 'Fought today' : o.locked ? esc(o.locked) : 'Fight'}${o.done || o.locked ? '' : chip(o.key, o.foes, o.solo)}</button></div>`).join('')}</div>`;
    } else if (tab === 'gauntlet') {
      const gs = ARN.gauntletState(S, id), lock = !ARN.canEnter(r, 'gauntlet');
      if (!gs && r.done.gauntlet) body = '<p>You have run the gauntlet today. It opens again at dawn.</p>';
      else {
        const w = ARN.gauntletWave(S, id, side.L, side.P, (gs?.wave || 0) + 1);
        body = `<p>${esc(ARN.MODES.gauntlet.desc)} You start every fight fresh, but don't leave the sand for long.</p>
          ${gs ? `<p>Fights won: <b>${gs.wave} of ${ARN.GAUNTLET_WAVES}</b> · the pot: <b>${fmtCoins(gs.pot)}</b>, ${gs.marks} marks, +${gs.fame} fame${gs.wave >= ARN.GAUNTLET_WAVES - 1 ? '' : ''}</p>` : ''}
          ${vitals()}
          ${gs?.bet ? `<p>Your stake: <b>${fmtCoins(gs.bet.stake)}</b> on winning through to fight ${gs.bet.target}, at ${gs.bet.pays}×${gs.bet.settled ? ' (paid)' : ''}.</p>` : ''}
          ${!gs && !lock ? (() => {
            // backing yourself through it (rpg/arena.js gauntletBack): before the first fight, to the third or the fifth
            const tgt = ARN.GAUNTLET_MARKS.includes(this.arGT) ? this.arGT : ARN.GAUNTLET_WAVES, kk = `${id}:${d}:gt:${side.P}:${Math.round(side.L * 10)}`;
            const price = (t) => { if (!memo.has(kk + t)) memo.set(kk + t, g.gauntletPrice(id, t)); return memo.get(kk + t); };
            return `${stakeRow('Back yourself through it:', true)}<div class="row wrap stakes"><span class="muted">To win through to:</span>${ARN.GAUNTLET_MARKS.map((t) => `<button class="btn mini ${t === tgt ? 'on' : ''}" data-gt="${t}">${t === ARN.GAUNTLET_WAVES ? 'the end' : `fight ${t}`} <small>${price(t).pays}×</small></button>`).join('')}</div>
              ${selfStake ? `<p class="muted">${fmtCoins(selfStake)} on reaching ${tgt === ARN.GAUNTLET_WAVES ? 'the end' : `fight ${tgt}`} pays ${fmtCoins(Math.round(selfStake * price(tgt).pays))} the moment you win it; fall or take the pot before it, and the house keeps it. The house sized you up against every fight on the way.</p>` : ''}`;
          })() : ''}
          <div class="qcard"><b>${esc(w.title)}</b><small>adds ${pays(w)} to the pot${w.wave === ARN.GAUNTLET_WAVES ? ', and a bonus of 5 marks and 10 fame for running it all' : ''}</small>${foeList(w.foes)}
          <div class="row"><button class="btn primary" data-gauntlet ${lock ? 'disabled' : ''}>${lock ? `Needs the rank of ${ARN.RANKS[ARN.MODES.gauntlet.need].name}` : gs ? 'Fight on' : 'Start the gauntlet'}${lock ? '' : this.threatChip(sizeUp('g' + w.wave, w.foes))}</button>
          ${gs && gs.wave ? `<button class="btn" data-gcash>Take the pot (${fmtCoins(gs.pot)})</button>` : ''}</div></div>`;
      }
    } else if (tab === 'cup') {
      const C = A.cup, c = ARN.cupState(S, id), party = g.partyChars(), roster = rosterOf(g);
      const nm = (i) => { const s = c.slots[i]; return s.you ? `<b>${esc(S.player.name)} (you)</b>` : s.ours ? `<b>${esc(s.name)}</b> <small class="good">yours</small>` : esc(s.name); };
      body = `<p><b>${esc(C.name.charAt(0).toUpperCase() + C.name.slice(1))}</b>: ${esc(ARN.MODES.cup.desc)} Entry ${fmtCoins(C.fee)} a fighter; open to the rank of ${ARN.RANKS[C.need].name} and up. The winner takes ${pays({ prize: C.prize })}${C.items.length ? `, and ${C.items.map((it) => esc(ITEMS[it]?.name || it)).join(', ')} the first time one of yours wins it` : ''}.</p>`;
      if (c) {
        const mine = ARN.cupMine(S, id), ms = ARN.cupMatches(S, id), rdn = ARN.cupRounds(c);
        // the danger of a match for the one of yours you would play in it
        const cupChip = (m, me) => {
          const opp = me === m.a ? m.b : m.a, kk = `${id}:${d}:cup:${m.key}:${me.char || 'player'}`;
          if (!memo.has(kk)) memo.set(kk, g.threat(ARN.cupOwn(opp) ? [g.cupUnit(opp, 'enemy')] : ARN.foeUnits([opp]), [], { solo: true, sport: true, arena: true, as: me.char && me.char !== 'player' ? me.char : null }));
          const t = memo.get(kk);
          return this.threatChip(t) + (selfStake ? ` <small>· ${fmtCoins(selfStake)} on ${me.you ? 'you' : esc(me.name)} pays ${ARN.payAt(ARN.selfOdds(t?.edge))}×</small>` : '');
        };
        const pairs = []; for (let i = 0; i + 1 < c.alive.length; i += 2) {
          const m = ms.find((x) => x.key === `${c.round}:${i}`);
          const seen = c.decided?.[`${c.round}:${i}`], solo = mine.length && !c.watching; // yours are in it: watch a match before theirs
          pairs.push(`<li>${nm(c.alive[i])} against ${nm(c.alive[i + 1])}${seen ? ` <small class="muted">fought: ${esc(c.slots[c.alive[i + (seen.winner === 'a' ? 0 : 1)]].name)} won${seen.decision ? ' on the judges\' decision' : ''}</small>` : ''}${m ? (m.bet ? ` <small class="good">your ${fmtCoins(m.bet.stake)} on ${esc(m.bet.name)} at ${ARN.payAt(m.bet.p)}×</small>${solo ? ` <button class="btn mini" data-cwatch1="${m.key}">${icon('eye')} Watch it now</button>` : ''}` : `<div class="row wrap">${m.pA == null ? '<small class="muted">The house is still setting its odds on this one.</small>' : `${betBtn(`data-cbet="${m.key}:a"`, m.a.name, m.payA)}${betBtn(`data-cbet="${m.key}:b"`, m.b.name, m.payB)}`}${solo ? `<button class="btn" data-cwatch1="${m.key}">${icon('eye')} Watch it now</button>` : ''}</div>`) : ''}</li>`);
        }
        const w = c.champion != null ? c.slots[c.champion] : null;
        body += `${w ? `<p class="${ARN.cupOwn(w) ? 'good' : ''}">${w.you ? '<b>You won it.</b>' : w.ours ? `<b>${esc(w.name)} won it for you.</b>` : `${esc(w.name)} won it.`}</p>` : pairs.length ? `<h3>${esc((rdn[c.round] || '').replace(/^the (.*)$/, (_, x) => `The ${x}${/final$/.test(x) && x !== 'final' ? 's' : ''}`))}</h3>${mine.length ? stakeRow('Back the one you play:', true) : ''}${ms.length ? stakeRow('Stake on the other matches:') + watchRow() : ''}<ul class="reqs">${pairs.join('')}</ul>` : ''}
          ${mine.map((m) => {
            const yours = [m.a, m.b].filter(ARN.cupOwn), opp = m.mine === 'both' ? null : m.opp;
            const what = opp ? `${opp.kind === 'beast' ? '' : opp.kind === 'house' ? `${esc(opp.what || '')}, ` : `${esc(RACES[opp.race]?.name || '')} ${esc(CH.className(opp.cls, opp) || '')}, `}lv ${opp.lvl}` : 'Two of yours, drawn against each other: play one of them, and the other fights you as they would anyone.';
            return `<div class="qcard"><b>${esc(m.name.charAt(0).toUpperCase() + m.name.slice(1))}: ${m.a.you ? 'you' : esc(m.a.name)} against ${m.b.you ? 'you' : esc(m.b.name)}</b><small>${what}. Both go out fresh. The other matches of the round are fought once all of yours in it are${watch ? ', except those you have bet on: they go first, and you watch them from the stands' : ''}.</small>
              <div class="row wrap">${yours.filter((me) => g.cupWithYou(me)).map((me) => `<button class="btn primary" data-cupas="${m.key}|${me.char || 'player'}">${me.you ? 'Fight' : `Fight as ${esc(me.name)}`}${cupChip(m, me)}</button>`).join('')}
              <button class="btn" data-cuphow="${m.key}|watch">${icon('eye')} Watch ${yours.length > 1 ? 'them' : yours[0].you ? 'yourself' : esc(yours[0].name)} fight it</button><button class="btn" data-cuphow="${m.key}|result">Just the result</button></div></div>`;
          }).join('')}
          ${!mine.length && c.watching && c.champion == null ? `<div class="row"><button class="btn primary" data-cround="1">${icon('eye')} Watch the round</button><button class="btn" data-cround="0">Just the results</button></div>` : c.out && !c.watching && c.champion == null ? '<p class="muted">None of yours is left in it.</p>' : ''}
          ${c.log.length ? `<h3>The day so far</h3>${c.log.map((l) => `<p class="pre">${esc(l)}</p>`).join('')}` : ''}`;
      } else if (!r.done.cup) {
        // who goes in: up to two of yours (CUP_MINE), from your party, your guild and your lair (you and your party, to begin
        // with); and the draw, eight or sixteen
        const keyOf = (ch) => (ch === S.player ? 'player' : ch.id), who = this.arCupWho?.id === id ? this.arCupWho.set : new Set(party.slice(0, ARN.CUP_MINE).map(keyOf));
        this.arCupWho = { id, set: who };
        const size = ARN.CUP_SIZES.includes(this.arCupSize) ? this.arCupSize : 8, ins = roster.filter((ch) => who.has(keyOf(ch)));
        const n = ins.length, L = n ? ins.reduce((t, ch) => t + CH.totalLevel(ch), 0) / n : side.Lsolo;
        const field = ARN.cupField(S, id, L, size - n), fee = C.fee * n;
        const err = ARN.rankOf(r.fame) < C.need ? `Needs the rank of ${ARN.RANKS[C.need].name}` : !n ? 'Put a name down' : S.coin < fee ? 'You can\'t pay the fees' : null;
        body += `<div class="row wrap stakes"><span class="muted">The draw:</span>${ARN.CUP_SIZES.map((z) => `<button class="btn mini ${z === size ? 'on' : ''}" data-csize="${z}">${z} fighters${z > 8 ? ' (a first round, then the quarter-finals)' : ''}</button>`).join('')}</div>
          ${roster.length > 1 ? `<div class="row wrap stakes"><span class="muted">Who goes in (up to ${ARN.CUP_MINE}; those not with you fight on their own, and you watch):</span>${roster.map((ch) => { const on = who.has(keyOf(ch)); return `<button class="btn mini ${on ? 'on' : ''}" data-cwho="${keyOf(ch)}" ${!on && n >= ARN.CUP_MINE ? 'disabled' : ''}>${ch === S.player ? 'You' : esc(ch.name)} <small>lv ${CH.totalLevel(ch)}${party.includes(ch) ? '' : ' · not with you'}</small></button>`; }).join('')}</div>` : ''}
          <p>Today's field besides yours (${size - n}):</p>${foeList(field)}<div class="row"><button class="btn primary" data-cup ${err ? 'disabled' : ''}>${err ? esc(err) : `Put ${n === 1 ? (who.has('player') ? 'your name' : 'the name') : `${n} names`} down (${fmtCoins(fee)})`}</button><button class="btn" data-cwatch>Watch from the stands and bet</button></div>`;
      }
      if (r.done.cup && (!c || c.champion != null || c.out)) body += '<p class="muted">It is held again tomorrow.</p>';
    } else if (tab === 'wager') {
      const card = ARN.wagerCard(S, id, side.L);
      const sideCol = (W, k, nmx, foes, pay, p) => `<div><b>${esc(nmx)}</b> <small class="muted">${W.pA == null ? 'the house is still setting its odds' : `the house gives ${Math.round(p * 100)}%`}</small>${foeList(foes)}${W.done || W.pA == null ? '' : betBtn(`data-bet="${W.key}:${k}"`, nmx.length > 24 ? (k === 'a' ? 'the first' : 'the second') : nmx, pay)}</div>`;
      const res = (W) => { const x = W.result; return x ? `<p class="${x.hit ? 'good' : x.stake ? 'warn' : ''}">Went to <b>${esc(x.winner)}</b>${x.decision ? ' on the judges\' decision' : ''} after ${x.rounds} round${x.rounds === 1 ? '' : 's'}${x.watched ? ', in front of you' : ''}. ${!x.stake ? 'You watched it without a bet.' : x.hit ? `You won ${fmtCoins(x.pay)} on a stake of ${fmtCoins(x.stake)}.` : `You lost your stake of ${fmtCoins(x.stake)}.`}</p>` : ''; };
      body = `<p>${esc(ARN.MODES.wager.desc)} One bet on each bout. The odds come from the house's own trials of the two sides; the bout itself can go either way. It is fought when you bet, and you can watch it from the stands: what you see decides your bet. Each bout is fought once a day, so one you watch without a bet cannot be bet on after. You can also back yourself on the Champion tab and in the tournament, and bet on its other matches.</p>
        ${stakeRow('Stake:')}${watchRow()}
        <div class="board">${card.map((W) => `<div class="qcard"><b>${esc(W.title)}</b>${res(W)}<div class="cols2">${sideCol(W, 'a', W.nameA, W.a, W.payA, W.pA)}${sideCol(W, 'b', W.nameB, W.b, W.payB, 1 - W.pA)}</div>${W.done ? '' : `<div class="row"><button class="btn" data-bwatch="${W.key}">${icon('eye')} Watch without a bet</button></div>`}</div>`).join('')}</div>`;
    } else if (tab === 'champion') {
      const o = ARN.champion(S, id), C = A.champion, f = o.foes[0];
      const about = C.kind === 'beast' ? MONSTERS[C.mid]?.desc : C.about;
      body = `${o.locked || o.done ? '' : stakeRow('Back yourself:', true)}<div class="qcard"><b>${esc(f.name)}</b><small>${C.kind === 'beast' ? `${esc(MONSTERS[C.mid]?.name || '')}, lv ${f.lvl}` : `${esc(RACES[C.race].name)} ${esc(CH.className(C.cls, C))}, lv ${f.lvl}`}${f.lvl > C.lvl ? ` <span class="muted">(lv ${C.lvl} when you first came)</span>` : ''}${C.solo ? ' · single combat' : ' · your whole party may face it'}</small><p>${esc(about || '')}</p>
        <p>${r.champ ? `You have beaten the champion ${r.champ === 1 ? 'once' : r.champ + ' times'}. A rematch pays ${pays(o)}.` : `The first to beat the champion wins ${pays(o)}.`}</p>
        <button class="btn primary" data-champ ${o.locked || o.done ? 'disabled' : ''}>${o.locked ? esc(o.locked) : o.done ? (o.again - d <= 1 ? 'The champion fights again tomorrow' : `The champion fights again in ${o.again - d} days`) : 'Challenge the champion'}${o.locked || o.done ? '' : chip('champ', o.foes, o.solo)}</button></div>
        ${(() => {
          // what the champion fights with today, and what the bouts with you have made of them (rpg/arena.js champKit)
          const K = o.kit, kin = C.kind === 'beast' ? null : Object.entries(K.equip || {}).filter(([, it]) => ITEMS[it]);
          const drills = Object.entries(K.train || {}).map(([k, v]) => `${CH.ATTR_NAMES[k]} +${v}`), boost = Object.entries(K.boost || {}).map(([k, v]) => `${k === 'def' ? 'Defence' : k === 'mdef' ? 'magic defence' : k === 'dmg' ? 'damage' : 'hit points'} +${Math.round(v * 100)}%`);
          return `<h3>The champion as they fight today</h3><p class="muted">${esc(ARN.MODES.champion.desc)}${o.bouts ? ` Bouts with you so far: ${o.bouts}.` : ''}</p>
            <ul class="reqs">${kin ? `<li><b>Gear</b> <small>${kin.map(([, it]) => `<span style="color:${RARITY_COLOR[ITEMS[it].rarity || 'common']}">${esc(ITEMS[it].name)}</span>`).join(', ')}</small></li>` : ''}
            ${K.learned.length ? `<li><b>Taken up</b> <small>${K.learned.map((a) => esc(ABILITIES[a]?.name || a)).join(', ')}</small></li>` : ''}
            ${drills.length ? `<li><b>Drilled</b> <small>${drills.join(', ')}</small></li>` : ''}${boost.length ? `<li><b>The house's work</b> <small>${boost.join(', ')}</small></li>` : ''}</ul>
            ${K.steps.length ? `<h3>After the last bouts</h3>${K.steps.slice(-5).reverse().map((x) => `<p class="pre">${esc(x.text)}</p>`).join('')}` : ''}`;
        })()}`;
    } else if (tab === 'prizes') {
      body = `<p>Every win earns arena marks as well as the purse. The quartermaster gives these for them. You have <b>${r.marks} mark${r.marks === 1 ? '' : 's'}</b> here.</p>
        <div class="col">${ARN.shopOf(S, id).map(([it, cost]) => `<button class="item" data-mbuy="${it}" ${r.marks < cost ? 'disabled' : ''}><b style="color:${RARITY_COLOR[ITEMS[it].rarity || 'common']}">${esc(ITEMS[it].name)}</b><small>${cost} marks</small><em>${esc(this.itemDesc(ITEMS[it]))}</em>${this.shelfHTML(it)}</button>`).join('')}</div>
        <h3>Won, never sold</h3><ul class="reqs">${[...A.cup.items.map((it) => [it, `the prize of ${A.cup.name}`]), ...A.championPrize.items.map((it) => [it, 'for the first to beat the champion'])].map(([it, how]) => `<li><b style="color:${RARITY_COLOR[ITEMS[it].rarity || 'common']}">${esc(ITEMS[it].name)}</b> <small>${esc(how)}: ${esc(this.itemDesc(ITEMS[it]))}</small></li>`).join('')}</ul>`;
    } else if (tab === 'record') {
      body = `<p>${esc(A.about)}</p>${A.canon === true ? '' : `<p class="muted">${A.canon ? 'Partly from the story: the King\'s Tournament is canon, this tilt-yard and its champion are invented for this game.' : 'Invented for this game: there is no arena at E-Rantel in the story.'}</p>`}
        <p>The crowd knows you as: <b>${esc(ARN.RANKS[k].name)}</b> (${r.fame} fame${next ? `; ${next.name} at ${next.fame}` : ''}). Wins ${r.wins}, losses ${r.losses}${r.cups ? `, ${r.cups} tournament${r.cups === 1 ? '' : 's'} won` : ''}${r.champ ? `, the champion beaten ${r.champ === 1 ? 'once' : r.champ + ' times'}` : ''}. ${r.bets ? `${r.bets} bet${r.bets === 1 ? '' : 's'} placed, ${r.won >= 0 ? `${fmtCoins(r.won)} up` : `${fmtCoins(-r.won)} down`}.` : ''}</p>
        <ul class="reqs">${ARN.RANKS.map((R, i) => `<li class="${i <= k ? 'ok' : ''}"><b>${esc(R.name)}</b> <small>${R.fame} fame${Object.values(ARN.MODES).filter((M) => M.need === i).length ? ': ' + Object.values(ARN.MODES).filter((M) => M.need === i).map((M) => M.name.toLowerCase()).join(', ') : ''}</small></li>`).join('')}</ul>
        ${A.grows ? (() => { const G = ARN.growth(S, id); return `<h3>How it has grown</h3><p>Its fighters today: <b>lv ${G.floor} to ${G.top}</b>; the champion is lv ${G.champ}. <small class="muted">It began at lv ${A.band[0]} to ${A.band[1]}, the champion lv ${A.champion.lvl}. It grows by the day, with what happens in the world, and with you.</small></p><ul class="reqs"><li class="${G.days ? 'ok' : ''}">The days: <b>+${G.days}</b> <small>a level every ${ARN.GROW.perDays} days, as the house can pay for better fighters</small></li>${G.why.map((w) => `<li class="ok">${esc(w)}</li>`).join('')}${G.wins ? `<li class="ok">You beat the champion: <b>+${G.wins}</b> <small>she trains harder, and the house raises its stakes</small></li>` : ''}${G.you ? `<li class="ok">You: the house finds fighters up to lv ${G.top} to match you</li>` : ''}</ul>`; })() : ''}
        <h3>Elsewhere</h3><ul class="reqs">${ARN.ARENA_IDS.filter((x) => x !== id).map((x) => { const q = S.arenas?.[x]; return `<li>${esc(ARN.ARENAS[x].short)}, ${esc(ARN.ARENAS[x].city)} <small>${q ? `${esc(ARN.rankName(q))}, ${q.fame} fame, ${q.marks} marks` : 'never fought there'}</small></li>`; }).join('')}</ul>`;
    }
    const only = this.arOnly, nmx = only ? 'The Ranked Ladder' : this.arNpc?.name;
    const m = this.open('wide venue arena', `<h2>${icon('sword')} ${esc(A.short)} <small>${nmx ? esc(nmx) + ' · ' : ''}${esc(A.city)} · ${fmtDate(S.t)}, ${fmtClock(S.t)}</small></h2>
      <p>${esc(ARN.RANKS[k].name)} · ${r.fame} fame · <b>${r.marks}</b> marks · ${fmtCoins(S.coin)}</p>
      ${only ? '' : `<div class="tabs">${Object.entries(TABS).map(([t, n]) => `<button class="tab ${t === tab ? 'on' : ''}" data-art="${t}">${n}${t === 'cup' && !r.done.cup ? ' ★' : ''}</button>`).join('')}</div>`}
      <div class="abroad-body">${body}</div><div class="row"><button class="btn" data-close>Done</button></div>`, { onClose: () => {
      if (S.abroad && !g.city) { this.openAbroad(); return; }
      if (g.mode === 'dialogue') g.mode = 'explore'; g.endTalk();
    } });
    const re = () => this.openArena(id, null, null, { only });
    const go = (err) => { if (err) { this.toast(err); re(); } };
    this.bind(m, '[data-art]', (x) => { this.arTab = x.art; re(); });
    if (tab === 'ranked') bindRanked(this, m.querySelector('.abroad-body') || m);
    this.bind(m, '[data-stake]', (x) => { this.arStake = +x.stake; re(); });
    this.bind(m, '[data-self]', (x) => { this.arSelf = +x.self; re(); });
    const fought = (err) => { if (!err) this.arSelf = 0; go(err); }; // a stake on yourself is for one fight
    this.bind(m, '[data-offer]', (x) => fought(g.arenaOffer(id, x.offer, selfStake)));
    this.bind(m, '[data-gt]', (x) => { this.arGT = +x.gt; re(); });
    this.bind(m, '[data-gauntlet]', () => { const st = ARN.gauntletState(S, id), back = !st && selfStake ? { stake: selfStake, target: ARN.GAUNTLET_MARKS.includes(this.arGT) ? this.arGT : ARN.GAUNTLET_WAVES } : null; fought(g.arenaGauntlet(id, back)); });
    this.bind(m, '[data-gcash]', () => { g.arenaGauntletCash(id); g.sfx('coin'); re(); });
    this.bind(m, '[data-awatch]', (x) => { this.arWatch = x.awatch === '1'; re(); });
    this.bind(m, '[data-cwho]', (x) => { const st = this.arCupWho?.set; if (st) { if (st.has(x.cwho)) st.delete(x.cwho); else if (st.size < ARN.CUP_MINE) st.add(x.cwho); } re(); });
    this.bind(m, '[data-csize]', (x) => { this.arCupSize = +x.csize; re(); });
    this.bind(m, '[data-cup]', () => { const err = g.arenaCup(id, 0, watch, { who: [...(this.arCupWho?.set || ['player'])], size: this.arCupSize || 8 }); if (err) go(err); else re(); });
    this.bind(m, '[data-cupas]', (x) => { const [key, as] = x.cupas.split('|'), err = g.arenaCup(id, selfStake, watch, { key, as }); if (err) go(err); else this.arSelf = 0; });
    this.bind(m, '[data-cuphow]', (x) => { const [key, how] = x.cuphow.split('|'), err = g.arenaCup(id, 0, watch, { key, how }); if (err) go(err); else if (how === 'result') re(); });
    this.bind(m, '[data-cwatch]', () => {
      const err = ARN.cupWatch(S, id, side.Lsolo); if (err) { this.toast(err); return; }
      g.journal(`You took a seat in the stands at ${A.name} to watch ${A.cup.name}.`); re();
    });
    this.bind(m, '[data-cround]', (x) => g.arenaCupRound(id, x.cround === '1'));
    this.bind(m, '[data-cwatch1]', (x) => g.arenaWatchCup(id, [x.cwatch1], () => setTimeout(() => { if (g.mode === 'explore' && !this.modal) this.openArena(id, null, 'cup'); }, 900)));
    this.bind(m, '[data-bwatch]', (x) => go(g.arenaWager(id, x.bwatch, null, 0, true)));
    this.bind(m, '[data-cbet]', (x) => { const [rd, k, sd] = x.cbet.split(':'), err = ARN.cupBet(S, id, `${rd}:${k}`, sd, stake); if (err) this.toast(err); else g.sfx('coin'); re(); });
    this.bind(m, '[data-champ]', () => fought(g.arenaChampion(id, selfStake)));
    this.bind(m, '[data-mbuy]', (x) => {
      const cost = ARN.shopOf(S, id).find(([i]) => i === x.mbuy)?.[1] || 0;
      this.shopBuy(x.mbuy, 0, () => { const err = ARN.buy(S, id, x.mbuy); if (!err) { g.sfx('coin'); this.toast(`The quartermaster hands you ${ITEMS[x.mbuy].name}.`); } return err; }, re, { price: `${cost} marks` });
    });
    this.bind(m, '[data-bet]', (x) => {
      const [key, sd] = x.bet.split(':'), err = g.arenaWager(id, key, sd, stake, watch);
      if (err) { this.toast(err); re(); return; }
      if (!watch) re(); // fought out unseen: the result is on the card
    });
  }
  // Trading with the Great Tomb of Nazarick, through Lupusregina.
  openNazTrade(npc) {
    const g = this.g, S = g.S;
    if (g.mode === 'explore') g.mode = 'dialogue';
    const req = NZ.requisitions(S.t), stock = NZ.nazStock(S);
    const sell = S.inv.filter((x) => NZ.nazSellPrice(S, x.id, S.t) > 0);
    const m = this.open('wide shop', `<h2>The Tomb's buyer <small>${esc(npc.name)}</small></h2><p>Your money: <b>${fmtCoins(S.coin)}</b> · traded so far ${fmtCoins(Math.round(NZ.naz(S).traded))}. This week the Tomb pays full value for: <b>${req.map((id) => esc(ITEMS[id].name)).join(', ')}</b>. Other hides, herbs, ore, books and magic goods: half value.</p>
      <div class="cols2"><div><h3>Buy (from YGGDRASIL)</h3>${stock.map((x) => `<button class="item" data-nb="${x.id}" ${S.coin < x.price ? 'disabled' : ''}><b style="color:${RARITY_COLOR[ITEMS[x.id].rarity || 'common']}">${esc(ITEMS[x.id].name)}</b><small>${fmtCoins(x.price)}</small><em>${esc(this.itemDesc(ITEMS[x.id]))}</em>${this.shelfHTML(x.id)}</button>`).join('')}<p class="muted">More stock is offered as you trade more.</p></div>
      <div><h3>Sell</h3>${sell.map((x) => `<button class="item" data-ns="${x.id}"><b>${esc(ITEMS[x.id].name)}${x.n > 1 ? ' ×' + x.n : ''}${req.includes(x.id) ? ' ★' : ''}</b><small>${fmtCoins(NZ.nazSellPrice(S, x.id, S.t))}</small></button>`).join('') || '<p class="muted">Nothing the Tomb wants.</p>'}</div></div>
      <div class="row"><button class="btn" data-close>Done</button></div>`, { onClose: () => { if (g.mode === 'dialogue') g.mode = 'explore'; g.endTalk(); } });
    this.bind(m, '[data-nb]', (d) => {
      const x = stock.find((y) => y.id === d.nb);
      this.shopBuy(d.nb, x?.price || 0, () => { if (!NZ.nazBuy(S, d.nb)) return 'You can\'t buy that now.'; g.sfx('coin'); return null; }, () => this.openNazTrade(npc));
    });
    this.bind(m, '[data-ns]', (d) => { if (NZ.nazSell(S, d.ns, S.t)) g.sfx('coin'); this.openNazTrade(npc); });
  }
  // A chest: what is in it and what is in your pack (when it is yours to store in), each split into sections by the
  // kind of thing, with "1" and the whole count for a stack. The chest has one "Take all" for everything in it, coin
  // included; your pack has "Store all" for a whole section.
  openChest(chest, o) {
    const g = this.g, S = g.S;
    const sects = (stacks, verb, attr) => SOC.STORE_SECTIONS.map(([k, name]) => {
      const here = stacks.filter((s) => SOC.storeSection(s.id) === k);
      if (!here.length) return '';
      const n = here.reduce((a, s) => a + s.n, 0);
      return `<div class="csec"><div class="csec-h"><b>${name}</b> <small>${n}</small>${attr === 'put' ? `<button class="btn mini" data-putsec="${k}">${verb} all</button>` : ''}</div>${here.map((s) => { const key = s.col ? `${s.id}#${s.at}` : s.id; return `<div class="item"><b>${esc(s.col ? TL.garmentLabel(s.id, s.col) : ITEMS[s.id].name)}${s.n > 1 ? ' ×' + s.n : ''}</b><span class="row">${s.n > 1 ? `<button class="btn mini" data-${attr}1="${key}">${verb} 1</button>` : ''}<button class="btn mini" data-${attr}="${key}">${s.n > 1 ? `${verb} ${s.n}` : verb}</button></span></div>`; }).join('')}</div>`;
    }).join('');
    // the pack's stacks, one line a kind (unstackable things you carry several of are counted together); a garment in
    // colours of its own has a line of its own, and keeps them in the chest (rpg/character.js GARMENT_COLS)
    const lines = (from) => {
      const out = [];
      from.forEach((s, at) => { if (ITEMS[s.id]?.type === 'quest' && from === S.inv) return; if (s.col) { out.push({ id: s.id, n: 1, col: s.col, at }); return; } const e = out.find((x) => x.id === s.id && !x.col); if (e) e.n += s.n; else out.push({ id: s.id, n: s.n }); });
      return out;
    };
    const pack = lines(S.inv), made = o.people ? { get items() { return (S.houseChest ||= []); }, set items(v) { S.houseChest = v; }, coin: 0 } : null;
    chest.items = lines(chest.items).map(({ id, n, col }) => (col ? { id, n, col } : { id, n })); // (stored one at a time, unstackable things used to sit in a line of their own each)
    const box = lines(chest.items);
    const again = () => this.openChest(chest, o);
    const m = this.open('wide', `<h2>${o.store ? `The land's store <small>${EST.storeUsed(S)} of ${EST.storeCap(S)} places taken · what your people make comes here, and building takes its timber, stone and iron from here</small>` : o.title ? `${esc(o.title)} <small>${esc(o.note || '')}</small>` : `Chest${o.owned ? ` <small>belongs to ${esc(o.owner.name)}</small>` : o.mine ? ' <small>yours</small>' : ''}`}</h2>
      ${o.owned ? '<p class="warn">Taking anything from here is theft.</p>' : ''}
      ${chest.lootedBy === 'frieren' ? `<p class="muted">Frieren opened this chest${chest.lootedDay ? ' on Day ' + chest.lootedDay : ''}.</p>` : ''}
      <div class="chest-panes"><div><div class="chest-h"><h3>In the chest</h3>${chest.coin || box.length ? '<button class="btn primary" data-takeall>Take all</button>' : ''}</div>${chest.coin ? `<div class="item"><b>${fmtCoins(chest.coin)}</b><button class="btn mini" data-coin>Take</button></div>` : ''}${sects(box, 'Take', 'take') || (chest.coin ? '' : '<p class="muted">Empty.</p>')}</div>
      ${o.mine ? `<div><h3>Your pack</h3>${sects(pack, 'Store', 'put') || '<p class="muted">Nothing to store.</p>'}</div>` : ''}</div>
      ${o.mine && o.key !== undefined && !o.rented && chest.items.some((x) => isEquip(ITEMS[x.id])) ? '<p class="muted"><small>Gear in here can be put on from your pack page, and auto-equip counts it, wherever you are.</small></p>' : ''}
      <div class="row">${made ? `<button class="btn" data-people>Your people's store <small>${made.items.reduce((a, x) => a + x.n, 0)}</small></button>` : ''}${o.back ? '<button class="btn" data-chback>Back</button>' : ''}<button class="btn" data-close>Close</button></div>`, { onClose: o.onClose });
    this.bind(m, '[data-people]', () => this.openChest(made, { mine: true, title: 'Your people\'s store', note: 'what those working for you at home bring in, and what they work with', back: again }));
    this.bind(m, '[data-chback]', () => o.back());
    const steal = (val) => { if (o.owned) { CH.addKarma(S.player, -3); CH.addDeed(S.player, 'thefts', 1); g.crime('theft', g.placeAt() || o.owner.place, o.owner, 'stole from their chest', Math.max(20, Math.round(val))); } };
    // key: an item id (plain ones of that kind), or 'id#n' for one garment in its own colours at place n
    const pick = (from, key) => { const [id, at] = String(key).split('#'); return { id, entry: at != null && from[+at]?.id === id ? from[+at] : null }; };
    const stow = (to, id, n, col) => { if (col) { to.push({ id, n: 1, col: { ...col } }); return; } const s = to.find((x) => x.id === id && !x.col); if (s) s.n += n; else to.push({ id, n }); };
    const take = (key, n) => {
      const { id, entry } = pick(chest.items, key);
      if (entry) { chest.items.splice(chest.items.indexOf(entry), 1); CH.invAdd(S.inv, id, 1, entry.col); return ITEMS[id].value; }
      const s = chest.items.find((x) => x.id === id && !x.col); if (!s) return 0; n = Math.min(n, s.n); s.n -= n; if (s.n <= 0) chest.items.splice(chest.items.indexOf(s), 1); CH.invAdd(S.inv, id, n); return ITEMS[id].value * n;
    };
    const put = (key, n) => {
      const { id, entry } = pick(S.inv, key);
      if (entry) { CH.invTake(S.inv, id, entry); stow(chest.items, id, 1, entry.col); return; }
      n = Math.min(n, S.inv.reduce((a, x) => a + (x.id === id && !x.col ? x.n : 0), 0), o.room ? o.room(id) : Infinity);
      if (n > 0 && CH.invRemove(S.inv, id, n)) stow(chest.items, id, n);
    };
    this.bind(m, '[data-coin]', () => { S.coin += chest.coin; steal(chest.coin); chest.coin = 0; again(); });
    this.bind(m, '[data-take1]', (d) => { steal(take(d.take1, 1)); again(); });
    this.bind(m, '[data-take]', (d) => { steal(take(d.take, Infinity)); again(); });
    // everything in the chest, coin and all, as one theft if it is someone else's; a chest that isn't yours shuts after
    this.bind(m, '[data-takeall]', () => {
      const got = [...(chest.coin ? [fmtCoins(chest.coin)] : []), ...box.map((s) => `${s.col ? TL.garmentLabel(s.id, s.col) : ITEMS[s.id].name}${s.n > 1 ? ' ×' + s.n : ''}`)];
      let v = chest.coin || 0;
      S.coin += v; chest.coin = 0;
      for (const s of [...chest.items]) if (chest.items.includes(s)) v += s.col ? take(`${s.id}#${chest.items.indexOf(s)}`, 1) : take(s.id, Infinity);
      steal(v); g.sfx('coin');
      this.toast(`You took ${got.length > 5 ? got.slice(0, 5).join(', ') + ` and ${got.length - 5} more` : got.join(', ')}.`, 3500);
      if (o.mine) again(); else this.close();
    });
    this.bind(m, '[data-put1]', (d) => { put(d.put1, 1); again(); });
    this.bind(m, '[data-put]', (d) => { put(d.put, Infinity); again(); });
    this.bind(m, '[data-putsec]', (d) => { for (const s of [...S.inv]) if (ITEMS[s.id]?.type !== 'quest' && SOC.storeSection(s.id) === d.putsec && S.inv.includes(s)) put(s.col ? `${s.id}#${S.inv.indexOf(s)}` : s.id, Infinity); again(); });
  }
  // A locked chest that is not yours: pick the lock or force it (Game.pickLock / forceLock), you or any teammate with
  // you, each on their own hands and strength. A teammate gives up on a chest after three tries (Game.lockTriesLeft).
  openLock(chest, o) {
    const g = this.g, S = g.S, picks = CH.invCount(S.inv, 'lockpick'), smash = g.forceOdds(chest).smash, who = g.partyChars();
    const row = (c, i) => {
      if (g.frierenCanOpen(chest, o, c)) return `<div class="qcard"><b>Frieren</b>
        <small>No lockpick or roll needed.</small><button class="btn primary" data-pick="${i}">Ask Frieren to open it</button></div>`;
      const left = g.lockTriesLeft(chest, c), a = CH.effAttrs(c), hands = g.canPick(c), f = g.forceOdds(chest, c);
      const pick = hands ? `Lockpicking ${Math.floor(c.skills?.lockpicking || 0)} · Dexterity ${a.dex}${g.thiefish(c) ? ' · a thief\'s hands' : ''} · ` : 'No hands for a pick · ';
      const tries = c.isPlayer ? '' : left ? ` · <b>${left}</b> ${left > 1 ? 'tries' : 'try'} left` : ' · <span class="warn">gave up on it</span>';
      return `<div class="qcard"><b>${c.isPlayer ? 'You' : esc(c.name)}</b><small>${pick}Strength ${a.str}${tries}</small>
        <div class="row"><button class="btn${c.isPlayer ? ' primary' : ''}" data-pick="${i}" ${hands && picks && left ? '' : 'disabled'}>${hands ? `Pick: ${Math.round(g.lockChance(chest.lock, c) * 100)}%` : 'Pick: no hands'}</button><button class="btn" data-force="${i}" ${left ? '' : 'disabled'}>Force: ${Math.round(f.open * 100)}%</button></div></div>`;
    };
    const m = this.open('small', `<h2>Chest <small>locked</small></h2>
      <p>${o.owner ? `It belongs to ${esc(o.owner.name)}. ` : ''}It has ${['', 'a simple', 'a fair', 'a good'][chest.lock] || 'a good'} lock.</p>
      <p class="muted">Lockpicks: ${picks}. Picking takes a minute a try, can break a pick when it fails, and teaches a little. Forcing needs no pick, takes two minutes a try, and is loud${o.owner ? ': anyone near enough hears it' : ''}.</p>
      ${o.owner ? '<p class="warn">Picking someone\'s lock is a crime if anyone sees you at it.</p>' : ''}
      <p>Each try at forcing it: <b class="${smash >= 0.25 ? 'warn' : ''}">${Math.round(smash * 100)}%</b> the chest splits, and everything in it is lost but a World Item and the coin.${chest.forceTries ? ` It has been forced ${chest.forceTries} time${chest.forceTries > 1 ? 's' : ''}; the wood is splitting.` : ''} Every try makes the next likelier to split it.</p>
      ${who.some(c => !c.isPlayer && !g.frierenCanOpen(chest, o, c)) ? '<p class="muted">A teammate gives up on a chest after three tries, picking and forcing together.</p>' : ''}
      ${who.map(row).join('')}
      <div class="row"><button class="btn" data-close>Leave it</button></div>`);
    const after = (r) => { this.toast(r.text, r.smashed ? 6000 : 3500); if (r.open) this.openChest(chest, o); else if (r.smashed) this.close(); else if (this.modalOpen()) this.openLock(chest, o); };
    this.bind(m, '[data-pick]', (d) => after(g.pickLock(chest, o, who[+d.pick] || S.player)));
    this.bind(m, '[data-force]', (d) => after(g.forceLock(chest, o, who[+d.force] || S.player)));
  }
  openCraft(station) {
    const g = this.g, S = g.S, c = S.player;
    const list = RECIPES.filter((r) => r.station === station || (station === 'campfire' && r.station === 'kitchen' && r.skill === 'cooking' && r.lvl <= 10));
    const names = { forge: 'Forge', anvil: 'Anvil', alchemy: 'Alchemy table', kitchen: 'Kitchen', campfire: 'Campfire' };
    const m = this.open('wide', `<h2>${names[station]}</h2>${station === 'alchemy' ? this.greatWork() : ''}<div class="board">${list.filter((r) => !r.cls).map((r) => {
      const have = Object.entries(r.in).map(([id, n]) => `<span class="${CH.invCount(S.inv, id) >= n ? 'ok' : 'no'}">${esc(ITEMS[id].name)} ${CH.invCount(S.inv, id)}/${n}</span>`).join(', ');
      const sk = CH.craftSkill(c, r.skill), fromCls = sk - (c.skills[r.skill] || 0);
      const can = Object.entries(r.in).every(([id, n]) => CH.invCount(S.inv, id) >= n) && sk >= r.lvl;
      return `<div class="qcard"><b>${esc(ITEMS[r.out].name)}${r.n > 1 ? ' ×' + r.n : ''}</b><small>${esc(CH.SKILLS[r.skill])} ${r.lvl} (you: ${Math.floor(sk)}${fromCls ? `, ${fromCls} from Alchemist levels` : ''}) · ${r.mins} min</small><p>${have}</p><button class="btn" data-r="${r.id}" ${can ? '' : 'disabled'}>Make</button></div>`;
    }).join('') || '<p class="muted">Nothing can be made here.</p>'}</div><div class="row"><button class="btn" data-close>Close</button></div>`);
    this.bind(m, '[data-r]', (d) => { const err = g.craft(d.r, station === 'campfire' ? 'kitchen' : station); const r = RECIPES.find((x) => x.id === d.r); this.toast(err || (r.out ? `Made ${/^the /i.test(ITEMS[r.out].name) ? ITEMS[r.out].name.replace(/^The/, 'the') : ITEMS[r.out].name}.` : `Ten bars of iron went in, and ${fmtCoins(r.pays)} came out.`)); this.openCraft(station); });
    if (station === 'forge' || station === 'anvil') {
      m.lastElementChild.insertAdjacentHTML('afterbegin', `<button class="btn primary" data-smithy>${station === 'forge' ? 'Melt down gear…' : 'Rework or temper gear…'}</button>${station === 'anvil' ? '<button class="btn primary" data-combine>Combine gear…</button>' : ''}`);
      this.bind(m, '[data-smithy]', () => this.openSmithy({ station }));
      this.bind(m, '[data-combine]', () => this.openForge({}));
    }
  }
  // The Great Work at the alchemy table (data/newgear.js STONE_RECIPES): its three stones in a row, the next one lit, for
  // whoever has an Alchemist of any kind with them.
  greatWork() {
    const g = this.g, S = g.S, work = RECIPES.filter((r) => r.cls), who = g.partyChars();
    if (!work.length || !who.some((c) => CH.isBrewer(c))) return '';
    const has = (id) => CH.invCount(S.inv, id) > 0 || who.some((c) => Object.values(c.equip || {}).some((x) => x && rootOf(x) === id));
    const got = work.map((r) => !!r.out && has(r.out)), at = got.lastIndexOf(true); // (each stone goes into the next)
    const stone = (k) => `<span class="gw-stone gw-${k}"><svg viewBox="0 0 64 56" aria-hidden="true"><path class="gw-b" d="M12 38 L8 24 L20 9 L38 5 L55 17 L58 34 L46 49 L24 51 Z"/><path class="gw-f1" d="M20 9 L38 5 L34 22 L18 26 Z"/><path class="gw-f2" d="M38 5 L55 17 L48 31 L34 22 Z"/><path class="gw-f3" d="M8 24 L20 9 L18 26 L12 38 Z"/><path class="gw-f4" d="M34 22 L48 31 L46 49 L24 51 L18 26 Z"/></svg></span>`;
    const card = (r, i) => {
      const why = g.craftProblem(r), maker = g.craftMaker(r), done = i <= at && !!r.out;
      const need = [...Object.entries(r.in).map(([id, n]) => [`${ITEMS[id].name} ${CH.invCount(S.inv, id)}/${n}`, CH.invCount(S.inv, id) >= n]),
        ...(r.coin ? [[`${fmtCoins(r.coin)} for the pot`, S.coin >= r.coin]] : []), ...(r.keep ? [[`${ITEMS[r.keep].name} (not used up)`, has(r.keep)]] : [])];
      const by = maker ? `${maker === S.player ? 'You' : esc(maker.name)}: ${CH.SKILLS[r.skill]} ${Math.floor(CH.craftSkill(maker, r.skill))} of ${r.lvl}` : `Takes a ${esc(CLASSES[r.cls].name)}`;
      return `<div class="gw-card${done ? ' done' : ''}${i === at + 1 ? ' next' : ''}">${r.out ? stone(['black', 'white', 'red'][i]) : stone('gold')}<b>${esc(r.out ? ITEMS[r.out].name : r.name)}</b>
        <small class="${maker && CH.craftSkill(maker, r.skill) >= r.lvl ? '' : 'no'}">${by} · ${r.mins / 60} h</small><p>${need.map(([t, ok]) => `<span class="${ok ? 'ok' : 'no'}">${esc(t)}</span>`).join(', ')}</p>
        ${r.pays ? `<p class="muted">Pays ${fmtCoins(r.pays)}, once a day.</p>` : ''}<button class="btn" data-r="${r.id}" ${why ? `disabled title="${esc(why)}"` : ''}>${r.out ? 'Make' : 'Turn it'}</button></div>`;
    };
    return `<section class="greatwork"><h3>The Great Work</h3><div class="gw-row">${work.map(card).join('')}</div></section>`;
  }
  // Melting gear down into ingots and reworking it a metal up (rpg/smithing.js). opts.n: a smith who does it for a fee;
  // opts.station: 'forge' (melt) or 'anvil' (rework) when you do it yourself.
  openSmithy(opts) {
    const g = this.g, S = g.S, smith = opts.n || null, station = opts.station || null;
    if (g.mode === 'explore') g.mode = smith ? 'dialogue' : 'menu';
    const skill = g.selfSmithing();
    const frac = smith ? SM.SMITH_YIELD : SM.selfYield(skill);
    const can = (metal) => (smith ? SM.smithCanWork(smith.id, metal) : SM.selfCanWork(skill, metal));
    const elsewhere = (metal) => { const w = smith && SM.whoElseWorks(smith.id, metal); return w ? ` (${w})` : ''; };
    const ingotName = (id, n) => `${n} ${ITEMS[id].name}${n === 1 ? '' : 's'}`;
    const st = this.smithyUi ||= {};
    const showMelt = !station || station === 'forge', showRework = !station || station === 'anvil';
    const tier = smith ? SM.SMITH_TIER[smith.id] || 'steel' : null;
    const works = smith ? SM.METALS.slice(1, SM.METALS.indexOf(tier) + 1).join(', ').replace(/, ([^,]*)$/, ' and $1')
      : SM.METALS.slice(1).filter((m) => SM.selfCanWork(skill, m)).join(', ').replace(/, ([^,]*)$/, ' and $1');
    const intro = smith ? `${esc(smith.name)} works ${works}. A smith gets back about two thirds of the metal in a piece; leather, wood and cloth have none worth the fire.`
      : `Your smithing is ${Math.floor(skill)}: you can work ${works || 'iron'} and get back about ${Math.round(frac * 100)}% of the metal (a smith gets about 67%; you reach 70% at smithing 30).`;
    const held = Object.values(SM.INGOT).filter((v, i, a) => a.indexOf(v) === i).map((id) => [id, CH.invCount(S.inv, id)]).filter(([, n]) => n);
    let html = `<h2>${smith ? `${esc(smith.name)}'s forge` : station === 'forge' ? 'Melt down gear' : 'Rework gear'}</h2><p class="muted">${intro}</p>
      <p>Your money: <b>${fmtCoins(S.coin)}</b>${held.length ? ` · Ingots: ${held.map(([id, n]) => ingotName(id, n)).join(', ')}` : ''}</p>`;
    // melting
    let meltList = [];
    if (showMelt) {
      meltList = SM.meltable(S.inv, frac);
      const fee = (id) => (smith ? Math.max(1, Math.round(SM.meltFee(id) * g.priceMods(smith))) : 0);
      const ok = meltList.filter((e) => e.n > 0 && can(e.metal));
      const tot = ok.reduce((a, e) => { a.items += e.count; a.fee += fee(e.id) * e.count; a.ing[e.ingot] = (a.ing[e.ingot] || 0) + e.n * e.count; return a; }, { items: 0, fee: 0, ing: {} });
      const mins = (smith ? SM.MELT_MINS.smith : SM.MELT_MINS.self);
      html += `<h3>Melt down</h3><p class="muted">Gear in your pack with metal in it. Worn gear isn't listed: take it off first. ${smith ? `About ${mins} minutes a piece.` : `${mins} minutes a piece; each one trains your smithing.`}</p>`;
      if (ok.length > 1 || (ok.length === 1 && ok[0].count > 1)) {
        const armed = st.meltAll === S.t;
        html += `<div class="row"><button class="btn ${armed ? 'danger' : ''}" data-meltall>${armed ? `Sure? Melt all ${tot.items} pieces` : `Melt everything listed: ${tot.items} pieces`} → ${Object.entries(tot.ing).map(([id, n]) => ingotName(id, n)).join(', ')}${tot.fee ? ` for ${fmtCoins(tot.fee)}` : ''}</button></div>`;
      }
      html += `<div class="board">${meltList.map((e) => {
        const why = !can(e.metal) ? (smith ? `${esc(smith.name)} can't work ${e.metal}${elsewhere(e.metal)}` : `needs smithing ${SM.WORK_SKILL[e.metal]}`) : e.n <= 0 ? 'too little good metal to be worth the fire' : '';
        const f = fee(e.id);
        return `<div class="qcard"><b>${esc(ITEMS[e.id].name)}${e.count > 1 ? ' ×' + e.count : ''}</b><small>${why ? `<span class="warn">${why}</span>` : `${ingotName(e.ingot, e.n)} each${f ? ` · ${fmtCoins(f)} each` : ''} · sells for ${fmtCoins(g.sellPrice(e.id, smith))}`}</small>
          ${why ? '' : `<div class="row"><button class="btn" data-m1="${e.id}" ${S.coin < f ? 'disabled' : ''}>Melt one</button>${e.count > 1 ? `<button class="btn" data-ma="${e.id}" ${S.coin < f * e.count ? 'disabled' : ''}>Melt all ${e.count}</button>` : ''}</div>`}</div>`;
      }).join('') || '<p class="muted">Nothing in your pack has metal in it.</p>'}</div>`;
    }
    // reworking
    let rw = [];
    if (showRework) {
      rw = g.reworkables();
      const hrs = (smith ? SM.REWORK_MINS.smith : SM.REWORK_MINS.self) / 60;
      html += `<h3>Rework into a better metal</h3><p class="muted">The piece goes back through the fire with new ingots of the next metal and comes out as that metal: crude, iron, steel, mithril, orichalcum, adamantite. ${smith ? `${esc(smith.name)} uses your ingots first and supplies the rest from ${smith.sex === 'f' ? 'her' : 'his'} own stock.` : 'You need every ingot yourself.'} About ${hrs} hours.</p>`;
      html += `<div class="board">${rw.map((r, i) => {
        const from = ITEMS[r.id], to = ITEMS[r.plan.to], q = g.reworkQuote(r.plan, smith);
        const owner = r.who ? g.partyChars().find((c) => (c.isPlayer ? 'player' : c.id) === r.who) : null;
        const stat = from.type === 'weapon' ? `damage ${from.dmg[0]}–${from.dmg[1]} → ${to.dmg[0]}–${to.dmg[1]}${to.matk ? ` · magic ${from.matk || 0} → ${to.matk}` : ''}` : `defence ${from.def} → ${to.def}`;
        const extra = [];
        if (to.weight !== from.weight) extra.push(`weight ${from.weight} → ${to.weight}`);
        if (to.wc && to.wc !== from.wc) extra.push(`${to.wc} armour`);
        const lvlNeed = (to.lvl || 1) > CH.totalLevel(owner || S.player) ? `<p class="warn">Needs level ${to.lvl} to wield${owner ? ` (${esc(owner.isPlayer ? 'you are' : owner.name + ' is')} level ${CH.totalLevel(owner)})` : ''}.</p>` : '';
        const why = !can(r.plan.metal) ? (smith ? `${esc(smith.name)} can't work ${r.plan.metal}${elsewhere(r.plan.metal)}` : `needs smithing ${SM.WORK_SKILL[r.plan.metal]}`)
          : q.short ? `you need ${ingotName(r.plan.ingot, r.plan.need)}, you have ${q.useOwn}` : S.coin < q.total ? 'not enough money' : '';
        const have = CH.invCount(S.inv, r.plan.ingot);
        const cost = `Takes ${ingotName(r.plan.ingot, r.plan.need)}; you have ${have}.${smith ? `${q.buy ? ` ${esc(smith.name)} supplies ${q.buy} for ${fmtCoins(q.ingotCost)}.` : ''} Labour ${fmtCoins(q.labour)}.` : ''}`;
        return `<div class="qcard"><b>${esc(from.name)} → ${esc(to.name)}</b><small>${owner ? `worn by ${owner.isPlayer ? 'you' : esc(owner.name)} · ` : ''}${stat}${extra.length ? ' · ' + extra.join(' · ') : ''}</small><p>${cost}</p>${lvlNeed}
          ${why ? `<p class="warn">${why}</p>` : ''}<button class="btn primary" data-rw="${i}" ${why ? 'disabled' : ''}>Rework${smith ? ` (${fmtCoins(q.total)})` : ''}</button></div>`;
      }).join('') || '<p class="muted">Nothing you carry or wear can be reworked. Only plain metal gear can: leather, wood, cloth and one-of-a-kind pieces can\'t.</p>'}</div>`;
    }
    // tempering: the same piece, a level harder (+1 to +3)
    let tp = [];
    if (showRework) {
      tp = g.reworkables('temper');
      const hrs = (smith ? SM.TEMPER_MINS.smith : SM.TEMPER_MINS.self) / 60;
      html += `<h3>Temper (+1 to +3)</h3><p class="muted">Any weapon, shield or piece of armour can be hardened up to three times: a weapon gains damage (+1 at the bottom of its range, about 10% at the top, a level), armour +1 Defence a level. Each level takes ingots of the metal its tier is worked in (beginner and early gear iron or steel, mid-game mithril, late orichalcum, end-game adamantite), one more each level. A tempered piece can't be reworked or melted. About ${hrs} hours.</p>`;
      html += `<div class="board">${tp.map((r, i) => {
        const from = ITEMS[r.id], to = ITEMS[r.plan.to], q = g.reworkQuote(r.plan, smith);
        const owner = r.who ? g.partyChars().find((c) => (c.isPlayer ? 'player' : c.id) === r.who) : null;
        const stat = from.type === 'weapon' ? `damage ${from.dmg[0]}–${from.dmg[1]} → ${to.dmg[0]}–${to.dmg[1]}${to.matk ? ` · magic ${from.matk || 0} → ${to.matk}` : ''}` : `defence ${from.def || 0} → ${to.def}`;
        const why = !can(r.plan.metal) ? (smith ? `${esc(smith.name)} can't work ${r.plan.metal}${elsewhere(r.plan.metal)}` : `working ${r.plan.metal} takes smithing ${SM.WORK_SKILL[r.plan.metal]}`)
          : q.short ? `you need ${ingotName(r.plan.ingot, r.plan.need)}, you have ${q.useOwn}` : S.coin < q.total ? 'not enough money' : '';
        const cost = `Takes ${ingotName(r.plan.ingot, r.plan.need)}; you have ${CH.invCount(S.inv, r.plan.ingot)}.${smith ? `${q.buy ? ` ${esc(smith.name)} supplies ${q.buy} for ${fmtCoins(q.ingotCost)}.` : ''} Labour ${fmtCoins(q.labour)}.` : ''}`;
        return `<div class="qcard"><b>${esc(from.name)} → ${esc(to.name)}</b><small>${owner ? `worn by ${owner.isPlayer ? 'you' : esc(owner.name)} · ` : ''}${stat}</small><p>${cost}</p>
          ${why ? `<p class="warn">${why}</p>` : ''}<button class="btn primary" data-tp="${i}" ${why ? 'disabled' : ''}>Temper${smith ? ` (${fmtCoins(q.total)})` : ''}</button></div>`;
      }).join('') || '<p class="muted">Nothing you carry or wear can be tempered further.</p>'}</div>`;
    }
    // raising: a piece of an armour set worked up a grade (rpg/smithing.js raisePlan); nothing is said of it until you have one
    const rs = showRework ? g.reworkables('raise') : [];
    if (rs.length) {
      html += `<h3>Raise a set piece</h3><p class="muted">A piece of an armour set is worked up to the next of its five grades. ${smith ? `${esc(smith.name)} can supply the metal; the rest you bring.` : 'You bring everything it takes.'} It keeps its affixes and its temper.</p><div class="board">${rs.map((r, i) => {
        const from = ITEMS[r.id], to = ITEMS[r.plan.to], q = g.reworkQuote(r.plan, smith);
        const owner = r.who ? g.partyChars().find((c) => (c.isPlayer ? 'player' : c.id) === r.who) : null;
        const lack = r.plan.also.filter(([id, n]) => CH.invCount(S.inv, id) < n);
        const why = !can(r.plan.metal) ? (smith ? `${esc(smith.name)} can't work ${r.plan.metal}${elsewhere(r.plan.metal)}` : `working ${r.plan.metal} takes smithing ${SM.WORK_SKILL[r.plan.metal]}`)
          : q.short ? `you need ${ingotName(r.plan.ingot, r.plan.need)}, you have ${q.useOwn}` : lack.length ? `you still need ${lack.map(([id, n]) => `${n - CH.invCount(S.inv, id)} ${esc(ITEMS[id].name)}`).join(' and ')}` : S.coin < q.total ? 'not enough money' : '';
        const takes = [`${ingotName(r.plan.ingot, r.plan.need)} (you have ${CH.invCount(S.inv, r.plan.ingot)})`, ...r.plan.also.map(([id, n]) => `${n} ${esc(ITEMS[id].name)} (you have ${CH.invCount(S.inv, id)})`)].join(', ');
        const high = (to.lvl || 1) > CH.totalLevel(owner || S.player) ? `<p class="warn">Needs level ${to.lvl} to wear${owner ? ` (${esc(owner.isPlayer ? 'you are' : owner.name + ' is')} level ${CH.totalLevel(owner)}): it would go into your pack` : ''}.</p>` : '';
        return `<div class="qcard"><b>${esc(from.name)} → ${esc(to.name)}</b><small>${owner ? `worn by ${owner.isPlayer ? 'you' : esc(owner.name)} · ` : ''}grade ${GRADE[ITEMS[r.id].grade]} → ${GRADE[to.grade]} · defence ${from.def || 0} → ${to.def || 0}</small><p>Takes ${takes}.${smith ? `${q.buy ? ` ${esc(smith.name)} supplies ${q.buy} for ${fmtCoins(q.ingotCost)}.` : ''} Labour ${fmtCoins(q.labour)}.` : ''}</p>${high}
          ${why ? `<p class="warn">${why}</p>` : ''}<button class="btn primary" data-rs="${i}" ${why ? 'disabled' : ''}>Raise${smith ? ` (${fmtCoins(q.total)})` : ''}</button></div>`;
      }).join('')}</div>`;
    }
    html += `<div class="row">${smith ? '<button class="btn" data-back>Back</button>' : ''}<button class="btn" data-close>Done</button></div>`;
    const m = this.open('wide', html, { onClose: () => { if (g.mode === 'dialogue' || g.mode === 'menu') g.mode = 'explore'; if (smith) g.endTalk(); } });
    this.bind(m, '[data-rs]', (d) => {
      const res = g.rework(rs[+d.rs], smith);
      if (typeof res === 'string') this.toast(res); else this.toast(`Raised: ${ITEMS[res.to].name}.${res.note}`);
      again();
    });
    this.bind(m, '[data-tp]', (d) => {
      const res = g.rework(tp[+d.tp], smith);
      if (typeof res === 'string') this.toast(res); else this.toast(`Tempered: ${ITEMS[res.to].name}.${res.note}`);
      again();
    });
    const again = () => this.openSmithy(opts);
    const doMelt = (id, n) => {
      const r = g.melt(id, n, smith);
      if (typeof r === 'string') this.toast(r);
      else this.toast(r.n ? `${ITEMS[id].name}${n > 1 ? ` ×${n}` : ''} → ${ingotName(r.ingot, r.n)}` : 'Melted.');
      again();
    };
    this.bind(m, '[data-m1]', (d) => doMelt(d.m1, 1));
    this.bind(m, '[data-ma]', (d) => doMelt(d.ma, CH.invCount(S.inv, d.ma)));
    this.bind(m, '[data-meltall]', () => {
      if (st.meltAll !== S.t) { st.meltAll = S.t; again(); return; }
      st.meltAll = null;
      const got = {}; let fee = 0, err = null;
      for (const e of meltList) {
        if (e.n <= 0 || !can(e.metal)) continue;
        const r = g.melt(e.id, e.count, smith);
        if (typeof r === 'string') { err = r; break; }
        got[r.ingot] = (got[r.ingot] || 0) + r.n; fee += r.fee;
      }
      const msg = Object.entries(got).map(([id, n]) => ingotName(id, n)).join(', ');
      this.toast(err ? `${msg ? msg + '. ' : ''}${err}` : `Melted it all: ${msg}${fee ? ` for ${fmtCoins(fee)}` : ''}.`);
      again();
    });
    this.bind(m, '[data-rw]', (d) => {
      const r = rw[+d.rw];
      const res = g.rework(r, smith);
      if (typeof res === 'string') this.toast(res);
      else this.toast(`Reworked into ${/^[AEIOU]/.test(ITEMS[res.to].name) ? 'an' : 'a'} ${ITEMS[res.to].name}.${res.note}`);
      again();
    });
    this.bind(m, '[data-back]', () => this.openDialogue(g.dialogueFor('npc', { npc: smith, ent: g.talkingEnt })));
    if (showRework) {
      m.lastElementChild.insertAdjacentHTML('afterbegin', '<button class="btn primary" data-combine>Combine gear…</button>');
      this.bind(m, '[data-combine]', () => this.openForge({ n: smith }));
    }
  }
  // ------------------------------------------------------------------ combining gear (rpg/forge.js, data/affixes.js)
  // The affixes of a piece as chips: name, grade, points, and what it rings with.
  affixChips(id) {
    const it = ITEMS[id], A = it?.affixes || {};
    const out = Object.entries(A).sort((a, b) => b[1] - a[1]).map(([k, p]) => `<span class="chip affix">${esc(AF.AFFIXES[k].name)} ${AF.ROMAN[AF.gradeOf(p)]}<small>${p} pt</small></span>`);
    for (const r of it?.resonances || []) out.push(`<span class="chip eq">${esc(AF.RESONANCES.find((x) => x.id === r.id)?.name || r.id)}</span>`);
    return out.join('');
  }
  // What a piece would become, stat by stat: only the rows that change.
  forgeCompareHTML(fromId, toId) {
    const rows = CH.compareItems(ITEMS[toId], ITEMS[fromId]).filter((r) => r.value !== r.was && !/^Affix|^Resonance/.test(r.label));
    const mark = (x) => (x === 1 ? ' ▲' : x === -1 ? ' ▼' : ''), cls = (x) => (x === 1 ? 'up' : x === -1 ? 'down' : '');
    return rows.length ? `<table class="icmp"><tr><th></th><th>After</th><th>Now</th></tr>${rows.map((r) => `<tr><td>${esc(r.label)}</td><td class="${cls(r.cmp)}">${esc(r.value)}${mark(r.cmp)}</td><td>${esc(r.was)}</td></tr>`).join('')}</table>` : '<p class="muted">No change to its numbers.</p>';
  }
  // Combining (rpg/forge.js). opts.n: a smith who does the work for a fee; otherwise you, at an anvil.
  openForge(opts = {}) {
    const g = this.g, S = g.S, smith = opts.n || null, who = g.forgeWho(smith);
    if (g.mode === 'explore') g.mode = smith ? 'dialogue' : 'menu';
    const fx = this.fx ||= { tab: 'infuse', cats: {} };
    const again = () => this.openForge(opts);
    const R = AF.ROMAN, Afx = AF.AFFIXES;
    const nm = (id) => `<b style="color:${RARITY_COLOR[ITEMS[id]?.rarity || 'common']}">${esc(ITEMS[id]?.name || id)}</b>`;
    const lock = (id) => (g.isLocked(id) ? ' <span class="chip">locked</span>' : '');
    const key = (r) => `${r.who || ''}|${r.slot || ''}|${r.id}`;
    const hosts = g.forgeHosts();
    const host = hosts.find((r) => key(r) === fx.host) || null;
    const where = (r) => { if (!r.who) return 'in your pack'; const c = g.forgeOwner(r); return `worn by ${c?.isPlayer ? 'you' : esc(c?.name || '?')}`; };
    const cap = (s) => s[0].toUpperCase() + s.slice(1) + '.';
    const maxG = smith ? FG.smithGrade(smith.id) : Math.max(...[1, 2, 3, 4, 5].filter((x) => who.skill >= FG.SELF_GRADE_SKILL[x]));
    const packGear = [...new Set(S.inv.map((s) => s.id))].filter((id) => AF.groupOf(ITEMS[id]) && !ITEMS[id].canon && !ITEMS[id].worldItem);
    const tabs = { infuse: 'Infuse', distil: 'Distil', purge: 'Purge', weld: 'Weld', fold: 'Fold', codex: 'Codex' };
    const hand = smith ? `${esc(smith.name)}` : 'You';
    let body = '';
    if (fx.tab === 'infuse') {
      body += '<p class="muted">Pour the essence of one thing into a piece of equipment, where it stays as an affix. What you pour in is used up, even when the work fails (unless ectoplasm holds it). The same essence poured in again adds its points: grade I at 1 point, II at 2, III at 4, IV at 8, V at 16.</p>';
      if (!host) {
        body += `<h3>The piece to work</h3><div class="board">${hosts.map((r) => `<div class="qcard"><button class="item" data-host="${esc(key(r))}">${nm(r.id)}<small>${where(r)} · affixes ${Object.keys(FG.affixesOf(r.id)).length} of ${FG.slotsOf(r.id)}</small></button>${this.affixChips(r.id)}</div>`).join('') || '<p class="muted">Nothing you carry or wear can take an affix. The story\'s own gear, cursed pieces and World Items are as they are.</p>'}</div>`;
      } else {
        body += `<h3>The piece</h3><div class="qcard">${nm(host.id)}<small>${where(host)} · affixes ${Object.keys(FG.affixesOf(host.id)).length} of ${FG.slotsOf(host.id)} · worked in ${FG.workMetal(host.id)}</small>${this.affixChips(host.id)}<div class="row"><button class="btn" data-unhost>Choose another piece</button></div></div>`;
        if (!fx.feeder) {
          const feeds = FG.feedersFor(host.id, S.inv, !host.who);
          body += `<h3>What to pour in</h3><div class="board">${feeds.map((e) => `<div class="qcard">${nm(e.id)}${e.n > 1 ? ` ×${e.n}` : ''}${lock(e.id)}<small>${ITEMS[e.id].essence ? 'essence shard' : ITEMS[e.id].type === 'material' || ITEMS[e.id].type === 'consumable' ? 'material' : 'equipment'}</small>
            <div class="row">${e.opts.map((o) => `<button class="btn" data-feed="${esc(e.id)}" data-k="${o.k}" ${g.isLocked(e.id) ? 'disabled title="Locked"' : ''}>${esc(Afx[o.k].name)} +${o.p} pt${o.p > 1 ? 's' : ''}${o.from === 'affix' ? ' (its affix)' : ''}</button>`).join('')}</div></div>`).join('') || '<p class="muted">Nothing in your pack has an essence this piece can take. Spare gear, essence shards, and materials such as Ember Cores, Rime Shards, Storm Glass, Troll Hide and Dragon Scales all do.</p>'}</div>`;
        } else {
          const plan = FG.infusePlan(host.id, fx.feeder, fx.k, { drop: fx.drop }), A = Afx[fx.k], grp = AF.groupOf(ITEMS[host.id]), twice = affixTimes(ITEMS[host.id]);
          body += `<h3>Pour in ${nm(fx.feeder)}</h3>`;
          if (plan.why) body += `<p class="warn">${esc(plan.why)}</p>`;
          else if (plan.full) body += `<p>${nm(host.id)} has room for ${plan.slots} affixes and holds ${plan.slots}. Burn one away to make room for ${esc(A.name)} (it is lost; to keep it as a shard, Purge it first):</p><div class="row">${plan.choices.map((k) => `<button class="btn danger" data-drop="${k}">Burn away ${esc(Afx[k].name)} ${R[AF.gradeOf(FG.affixesOf(host.id)[k])]}</button>`).join('')}</div>`;
          else {
            const why = FG.cannotWork(plan.metal, plan.grade, who), ch = FG.forgeChance(plan.grade, who, fx.cats), fl = FG.flawlessChance(who, fx.cats), fee = g.forgeFee(plan, smith);
            const cats = Object.entries(FG.CATALYSTS).map(([id, C]) => { const have = CH.invCount(S.inv, id) - (id === fx.feeder ? 1 : 0); if (have < 1) fx.cats[id] = false; return `<button class="btn ${fx.cats[id] ? 'primary' : ''}" data-cat="${id}" ${have < 1 ? 'disabled' : ''}>${esc(C.name)} (${Math.max(0, have)}): ${esc(C.text)}</button>`; }).join('');
            body += `<p><b>${esc(A.name)} ${A.of}</b>: ${plan.before} → ${plan.after} points, grade ${plan.gradeBefore ? R[plan.gradeBefore] : 'none'} → <b>${R[plan.grade]}</b> (${esc(A.text(plan.grade, grp, twice))}${twice > 1 ? ', counted twice on a two-handed weapon' : ''}).${plan.after >= AF.MAX_POINTS ? ' That is as high as it goes.' : ''}</p>
              ${plan.replaced.length ? `<p class="warn">Burns away: ${plan.replaced.map((k) => esc(Afx[k].name)).join(', ')}${A.x ? ` (${esc(AF.EXCLUSIVE[A.x])}: one at a time)` : ''}.</p>` : ''}
              ${plan.rings.map((Rs) => `<p class="up">Rings with ${esc(Rs.needs.map((k) => Afx[k].name).join(' + '))}: <b>${esc(Rs.name)}</b>.</p>`).join('')}
              <p>Becomes ${nm(plan.to)}</p>${this.forgeCompareHTML(host.id, plan.to)}
              <p>Chance it takes: <b class="${ch < 0.75 ? 'warn' : ''}">${Math.round(ch * 100)}%</b> · flawless (${plan.best} points instead): ${Math.round(fl * 100)}%${fee ? ` · ${hand} charges ${fmtCoins(fee)}` : ''} · about ${FG.FORGE_MINS.infuse[smith ? 'smith' : 'self']} minutes</p>
              <p class="muted">Catalysts (one of each at most, used up either way):</p><div class="row">${cats}</div>
              ${why ? `<p class="warn">${esc(cap(why))}</p>` : ''}${g.isLocked(fx.feeder) ? '<p class="warn">What you would pour in is locked.</p>' : ''}
              <div class="row"><button class="btn primary" data-infuse ${why || S.coin < fee || g.isLocked(fx.feeder) ? 'disabled' : ''}>Combine</button></div>`;
          }
          body += '<div class="row"><button class="btn" data-unfeed>Choose something else to pour in</button></div>';
        }
      }
    } else if (fx.tab === 'distil') {
      const y = FG.distilYield(who);
      body += `<p class="muted">Draw one essence out of a piece of equipment in your pack into an essence shard, to pour into something later or sell. The piece is used up. ${smith ? `${hand} gets about ${Math.round(y * 100)}% of it out` : `You get about ${Math.round(y * 100)}% of it out (a smith gets 90%; you reach that at smithing 60)`}. About ${FG.FORGE_MINS.distil[smith ? 'smith' : 'self']} minutes.</p>`;
      body += `<div class="board">${packGear.map((id) => {
        const es = FG.essencesOf(id), why = FG.cannotWork(FG.workMetal(id), 0, who);
        if (!es.length) return '';
        return `<div class="qcard">${nm(id)}${CH.invCount(S.inv, id) > 1 ? ` ×${CH.invCount(S.inv, id)}` : ''}${lock(id)}<small>sells for ${fmtCoins(Math.floor(ITEMS[id].value * 0.4))}${why ? ` · <span class="warn">${esc(why)}</span>` : ''}</small><div class="row">${es.map((e) => { const p = FG.distilPlan(id, e.k, who); return `<button class="btn" data-dist="${esc(id)}" data-k="${e.k}" ${why || g.isLocked(id) || S.coin < g.forgeFee(p, smith) ? 'disabled' : ''}>${esc(Afx[e.k].name)}: ${e.p} → ${p.p} pt${p.p > 1 ? 's' : ''}${smith ? ` (${fmtCoins(g.forgeFee(p, smith))})` : ''}</button>`; }).join('')}</div></div>`;
      }).join('') || '<p class="muted">No equipment in your pack. Worn gear isn\'t listed: take it off first.</p>'}</div>`;
    } else if (fx.tab === 'purge') {
      const list = hosts.filter((r) => Object.keys(FG.affixesOf(r.id)).length);
      body += `<p class="muted">Draw an affix back out of a piece, to make room for another or to move it. It comes out as an essence shard at half its points (a 1-point affix is lost). About ${FG.FORGE_MINS.purge[smith ? 'smith' : 'self']} minutes.</p><div class="board">${list.map((r) => `<div class="qcard">${nm(r.id)}<small>${where(r)}</small><div class="row">${Object.entries(FG.affixesOf(r.id)).map(([k, p]) => { const pl = FG.purgePlan(r.id, k), fee = g.forgeFee(pl, smith), why = FG.cannotWork(pl.metal, 0, who); return `<button class="btn" data-purge="${esc(key(r))}" data-k="${k}" ${why || S.coin < fee ? 'disabled' : ''}>${esc(Afx[k].name)} ${R[AF.gradeOf(p)]} → ${pl.shard ? `shard of ${pl.p}` : 'lost'}${fee ? ` (${fmtCoins(fee)})` : ''}</button>`; }).join('')}</div></div>`).join('') || '<p class="muted">Nothing you carry or wear has an affix yet.</p>'}</div>`;
    } else if (fx.tab === 'weld') {
      body += `<p class="muted">Weld two lesser pieces into a greater kind. It comes out in the lower of the two metals, with both pieces' affixes (points add up; what no longer fits is lost). Tempering is lost in the fire. Both must be in your pack. About ${FG.FORGE_MINS.weld[smith ? 'smith' : 'self']} minutes.</p>`;
      if (!fx.wa || !CH.invCount(S.inv, fx.wa)) {
        fx.wa = null;
        const firsts = packGear.filter((id) => FG.forgeable(id) && FG.weldPartners(id, S.inv).length);
        body += `<div class="board">${firsts.map((id) => `<div class="qcard"><button class="item" data-wa="${esc(id)}">${nm(id)}${lock(id)}<small>welds with ${FG.weldPartners(id, S.inv).map((p) => esc(ITEMS[p.id].name)).slice(0, 4).join(', ')}</small></button>${this.affixChips(id)}</div>`).join('') || '<p class="muted">Nothing in your pack welds with anything else in it. The recipes are in the Codex.</p>'}</div>`;
      } else {
        body += `<h3>Weld ${nm(fx.wa)} with…</h3><div class="board">${FG.weldPartners(fx.wa, S.inv).map(({ id, plan }) => {
          const why = FG.cannotWork(plan.metal, plan.grade, who), fee = g.forgeFee(plan, smith), lk = g.isLocked(id) || g.isLocked(fx.wa);
          return `<div class="qcard">${nm(id)}${lock(id)}${this.affixChips(id)}<p>→ ${nm(plan.to)}</p>${plan.lost.length ? `<p class="warn">Lost: ${plan.lost.map((k) => esc(Afx[k].name)).join(', ')}</p>` : ''}${plan.tempers ? '<p class="warn">The tempering is lost.</p>' : ''}${why ? `<p class="warn">${esc(cap(why))}</p>` : ''}<button class="btn primary" data-weld="${esc(id)}" ${why || lk || S.coin < fee ? 'disabled' : ''}>Weld${fee ? ` (${fmtCoins(fee)})` : ''}</button></div>`;
        }).join('')}</div><div class="row"><button class="btn" data-unwa>Choose another piece</button></div>`;
      }
    } else if (fx.tab === 'fold') {
      body += `<p class="muted">Fold three of the same piece into one of the next metal: crude, iron, steel, mithril, orichalcum, adamantite. The piece you choose is kept with every affix the three held; the other two are the plainest copies in your pack (locked ones are left alone). About ${FG.FORGE_MINS.fold[smith ? 'smith' : 'self']} minutes.</p>`;
      const cand = packGear.filter((id) => FG.forgeable(id) && !FG.foldPlan(id, S.inv, S.locked || {}).why);
      const byPlain = {};
      for (const id of cand) (byPlain[FG.plainOf(id)] ||= []).push(id);
      body += `<div class="board">${Object.entries(byPlain).map(([plain, ids]) => {
        const n = S.inv.filter((s) => FG.plainOf(s.id) === plain && !g.isLocked(s.id)).reduce((a, s) => a + s.n, 0);
        return `<div class="qcard">${nm(plain)}<small>you have ${n} (unlocked) · three are needed</small>${ids.map((id) => {
          const plan = FG.foldPlan(id, S.inv, S.locked || {}), why = plan.short ? `${plan.short} more needed` : FG.cannotWork(plan.metal, plan.grade, who), fee = g.forgeFee(plan, smith);
          return `<div class="row"><span>${nm(id)} → ${nm(plan.to)}${plan.lost.length ? ` <span class="warn">(loses ${plan.lost.map((k) => esc(Afx[k].name)).join(', ')})</span>` : ''}</span><button class="btn primary" data-fold="${esc(id)}" ${why || S.coin < fee ? `disabled title="${esc(why || 'Not enough money')}"` : ''}>Fold${fee ? ` (${fmtCoins(fee)})` : ''}</button></div>${why ? `<p class="muted">${esc(cap(why))}</p>` : ''}`;
        }).join('')}</div>`;
      }).join('') || '<p class="muted">Nothing in your pack can be folded: it takes plain metal gear (an iron longsword, a steel chain shirt), three of a kind.</p>'}</div>`;
    } else {
      const grpName = (a) => a.on.map((x) => AF.GROUPS[x].toLowerCase()).join(', ') + (a.slots ? ' (boots only)' : '');
      body += `<h3>Affixes</h3><p class="muted">On a two-handed weapon each affix, and each resonance, counts twice (muskets, rifles and instruments included).</p><table class="icmp codex"><tr><th>Affix</th><th>Goes on</th><th>I</th><th>III</th><th>V</th></tr>${Object.values(Afx).map((a) => `<tr><td><b>${esc(a.name)}</b> <small>${esc(a.of)}</small>${a.x === 'element' ? ' <small>(one of a kind)</small>' : ''}</td><td>${esc(grpName(a))}</td><td>${esc(a.text(1, a.on[0]))}</td><td>${esc(a.text(3, a.on[0]))}</td><td>${esc(a.text(5, a.on[0]))}</td></tr>`).join('')}</table>
        <h3>Resonances</h3><p class="muted">A piece that holds all the affixes of a resonance rings with it: something more, as strong as the weakest of them (shown at grade III), and its name.</p><div class="board">${AF.RESONANCES.map((r) => `<div class="qcard"><b>${esc(r.name)}</b><small>${r.needs.map((k) => esc(Afx[k].name)).join(' + ')}</small><p>${esc(r.text(3))}</p></div>`).join('')}</div>
        <h3>Where essence comes from</h3><p class="muted">Every piece of gear holds its own: a dagger keen, a greataxe brutal, a fur hat frostproof. Points by its tier: beginner 1, early 2, mid 4, late 8, end 16 (rare pieces half again, legendary twice), +1 for each temper. Materials:</p>
        <div class="isrc">${Object.entries(FG.MATERIAL_ESSENCE).map(([id, es]) => `<div><span>${esc(ITEMS[id].name)}</span><b>${es.map(([k, p]) => `${esc(Afx[k].name)} ${p} pt${p > 1 ? 's' : ''}`).join(' or ')}</b></div>`).join('')}</div>
        <h3>Catalysts</h3><div class="isrc">${Object.entries(FG.CATALYSTS).map(([id, C]) => `<div><span>${esc(C.name)}</span><b>${esc(C.text)}</b></div>`).join('')}</div>
        <h3>The work</h3><p class="muted">Chance an affix takes, by the grade it reaches: I–II always, III 92%, IV 80%, V 62%; a smith adds 15%, your own smithing up to 30% (at 75), a gemstone 20%. Reaching grade III yourself takes smithing ${FG.SELF_GRADE_SKILL[3]}, IV ${FG.SELF_GRADE_SKILL[4]}, V ${FG.SELF_GRADE_SKILL[5]}, besides the skill to work the piece's metal. A smith's forge reaches the grade its metals allow: a provincial smithy III, the capital's IV, the Imperial Armoury and the dwarves V. Room for affixes: common pieces 2, fine and rare 3, legendary 4.</p>
        <h3>Welds</h3><div class="isrc">${FG.WELDS.map(([a, b, c]) => `<div><span>${esc(this.kindName(a))} + ${esc(this.kindName(b))}</span><b>${esc(this.kindName(c))}</b></div>`).join('')}</div>`;
    }
    const intro = smith ? `${esc(smith.name)} combines gear for a fee, and can bring an affix to grade ${R[maxG]}.` : `Your smithing is ${Math.floor(who.skill)}: you can bring an affix to grade ${R[maxG]} yourself, and each piece of work trains it.`;
    const m = this.open('wide forge', `<h2>${icon('anvil')} Combining <small>${smith ? `at ${esc(smith.name)}'s forge` : 'at your anvil'}</small></h2><p class="muted">${intro} Your money: <b>${fmtCoins(S.coin)}</b></p>
      <div class="tabs">${Object.entries(tabs).map(([k, v]) => `<button class="tab ${fx.tab === k ? 'on' : ''}" data-ftab="${k}">${v}</button>`).join('')}</div>${body}
      <div class="row">${smith ? '<button class="btn" data-back>Back</button>' : ''}<button class="btn" data-close>Done</button></div>`, { onClose: () => { if (g.mode === 'dialogue' || g.mode === 'menu') g.mode = 'explore'; if (smith) g.endTalk(); } });
    const reset = () => { fx.host = null; fx.feeder = null; fx.k = null; fx.drop = null; fx.wa = null; };
    this.bind(m, '[data-ftab]', (d) => { fx.tab = d.ftab; again(); });
    this.bind(m, '[data-host]', (d) => { fx.host = d.host; fx.feeder = null; fx.k = null; fx.drop = null; again(); });
    this.bind(m, '[data-unhost]', () => { reset(); again(); });
    this.bind(m, '[data-feed]', (d) => { fx.feeder = d.feed; fx.k = d.k; fx.drop = null; again(); });
    this.bind(m, '[data-unfeed]', () => { fx.feeder = null; fx.k = null; fx.drop = null; again(); });
    this.bind(m, '[data-drop]', (d) => { fx.drop = d.drop; again(); });
    this.bind(m, '[data-cat]', (d) => { fx.cats[d.cat] = !fx.cats[d.cat]; again(); });
    this.bind(m, '[data-infuse]', () => {
      const res = g.forgeInfuse(host, fx.feeder, fx.k, { drop: fx.drop, cats: fx.cats }, smith);
      if (typeof res === 'string') { this.toast(res); again(); return; }
      if (res.ok) {
        const c = g.forgeOwner(host), still = host.who && c?.equip[host.slot] === res.to;
        fx.host = still ? key({ ...host, id: res.to }) : key({ id: res.to });
        this.toast(`${res.flawless ? 'Flawless! ' : ''}It took: ${ITEMS[res.to].name}.${res.note}`, 4500);
        g.sfx('levelup');
      } else this.toast(res.kept ? 'It would not take. The ectoplasm held the essence: you have it back.' : `It would not take, and ${ITEMS[fx.feeder].name} was spent.`, 4500);
      fx.drop = null;
      if (CH.invCount(S.inv, fx.feeder) < 1) { fx.feeder = null; fx.k = null; }
      again();
    });
    this.bind(m, '[data-dist]', (d) => {
      const plan = FG.distilPlan(d.dist, d.k, who);
      this.choice(`Distil ${ITEMS[d.dist].name}? It is used up, and ${plan.p} point${plan.p > 1 ? 's' : ''} of ${Afx[d.k].name.toLowerCase()} essence come out of it as a shard.`, [
        { label: 'Distil it', fn: () => { const r = g.forgeDistil(d.dist, d.k, smith); this.toast(typeof r === 'string' ? r : `You have ${ITEMS[r.to].name}.`); again(); } },
        { label: 'Not that one', fn: again }]);
    });
    this.bind(m, '[data-purge]', (d) => {
      const r = hosts.find((x) => key(x) === d.purge), pl = r && FG.purgePlan(r.id, d.k);
      if (!r) return again();
      this.choice(`Draw ${Afx[d.k].name} out of ${ITEMS[r.id].name}? ${pl.shard ? `It comes out as ${ITEMS[pl.shard].name}.` : 'At 1 point it is simply lost.'}`, [
        { label: 'Draw it out', fn: () => { const res = g.forgePurge(r, d.k, smith); this.toast(typeof res === 'string' ? res : `It is now ${ITEMS[res.to].name}.${res.note || ''}`); if (fx.host === d.purge && typeof res !== 'string') fx.host = null; again(); } },
        { label: 'Leave it', fn: again }]);
    });
    this.bind(m, '[data-wa]', (d) => { fx.wa = d.wa; again(); });
    this.bind(m, '[data-unwa]', () => { fx.wa = null; again(); });
    this.bind(m, '[data-weld]', (d) => { const r = g.forgeWeld(fx.wa, d.weld, smith); if (typeof r === 'string') this.toast(r); else { this.toast(`Welded: ${ITEMS[r.to].name}.`, 4000); g.sfx('levelup'); fx.wa = null; } again(); });
    this.bind(m, '[data-fold]', (d) => { const r = g.forgeFold(d.fold, smith); if (typeof r === 'string') this.toast(r); else { this.toast(`Folded: ${ITEMS[r.to].name}.`, 4000); g.sfx('levelup'); } again(); });
    this.bind(m, '[data-back]', () => this.openDialogue(g.dialogueFor('npc', { npc: smith, ent: g.talkingEnt })));
  }
  // A kind as the windows name it (a weapon kind or a piece's own name)
  kindName(k) { return WEAPONS[k]?.name || ITEMS[k]?.name || ITEMS[`${k}_iron`]?.name.replace(/^Iron /, '') || k; }

  // ------------------------------------------------------------------ auto gear (rpg/autogear.js)
  // ret: where each auto window goes back to (the pack in the menu unless a shop or market says otherwise).
  autoRet(ret) { return ret || (() => { this.menuTab = 'inv'; this.backToMenu(); }); }
  // The auto-equip buttons on the Party, Followers and Lair tabs: everyone the tab lists (game.js autoGroup), one of
  // them (data-aeone on their card), and the settings, whose Characters tab then lists the same people. Each window
  // comes back to the tab it was opened from.
  // Remove all: take off everything a group wears and put it in your pack, once asked (game.js stripGear). tab: the
  // menu tab to come back to.
  stripAll(chars, who, tab) {
    const g = this.g, n = g.gearWorn(chars), ret = () => { this.menuTab = tab; this.backToMenu(); };
    if (!n) { this.toast('Nothing to take off.'); return; }
    this.choice(`Take off everything ${who} wear${who === 'the party' ? 's' : ''} (${n} piece${n === 1 ? '' : 's'}) and put it in your pack? Your pack will be heavier.`, [
      { label: 'Remove all', fn: () => { this.stripDone(g.stripGear(chars)); ret(); } },
      { label: 'Cancel', fn: ret }]);
  }
  stripDone(res) {
    const k = res.kept, one = k === 1;
    this.toast(`${res.n ? `${res.n} piece${res.n === 1 ? '' : 's'} taken off and put in your pack.` : 'Nothing taken off.'}${k ? ` ${k} cursed piece${one ? '' : 's'} left on: taking ${one ? 'it' : 'them'} off would break ${one ? 'it' : 'them'}.` : ''}`, 5000);
  }
  autoBtns(kind, label) { return `<div class="row"><button class="btn" data-aeall="${kind}">${icon('bag')} Auto-equip ${esc(label)}</button><button class="btn" data-aeopts="${kind}">Auto settings…</button></div>`; }
  bindAuto(body, kind, label) {
    const g = this.g, S = g.S, ret = () => { this.menuTab = kind; this.backToMenu(); };
    this.bind(body, '[data-aeall]', () => this.openAutoEquip(g.autoGroup(kind), ret, label, kind));
    this.bind(body, '[data-aeopts]', () => this.openAutoSettings('equip', ret, g.autoGroup(kind)));
    this.bind(body, '[data-aeone]', (d) => { const c = d.aeone === 'player' ? S.player : S.companions[d.aeone]; if (c) this.openAutoEquip([c], ret, '', kind); });
  }
  profileLabel(A, c) {
    const cc = AG.charCfg(A, c), wf = AG.weightsFor(A, c);
    if (wf.aim) return `for ${aWord(classNameFor(CLASSES[wf.aim], c))} (${AG.PROFILES[wf.id].name})`;
    return cc.profile === 'auto' ? `${AG.PROFILES[wf.id].name} (from ${c.isPlayer ? 'your' : 'their'} classes)` : wf.id === 'custom' ? 'Your own weights' : AG.PROFILES[wf.id].name;
  }
  // Auto-equip: what each character would put on, to tick and apply.
  // kind: whose gear passes between them when shared ('party', or the Followers' or Lair's people: game.js autoGroup).
  // For the party, one or all of you, it asks first which class each is to be dressed for (#421: aimpick.js); your people at
  // the guild and the lair simply get what suits the classes they have. asked: that has been answered.
  openAutoEquip(chars, ret, label = '', kind = 'party', asked = false) {
    const g = this.g, A = g.autoCfgFor(kind), back = this.autoRet(ret);
    chars = g.autoSort(chars); // (the order may have changed in the settings)
    const asks = kind === 'party' && chars.length > 0, again = () => this.openAutoEquip(chars, ret, label, kind, true);
    if (asks && !asked) { openAim(this, chars, again, back); return; }
    const share = chars.length > 1 && g.autoShare(kind);
    const plan = g.autoEquipPlan(chars, kind);
    const nm = (id) => (id ? `<b style="color:${RARITY_COLOR[ITEMS[id]?.rarity || 'common']}">${esc(ITEMS[id]?.name || id)}</b>` : '<span class="muted">nothing</span>');
    const home = g.homeGear().length ? 'the pack and your own chests' : 'the pack';
    const wanted = (l) => { const n = [...l].sort((a, b) => !!b.isPlayer - !!a.isPlayer).map((c) => (c.isPlayer ? 'You' : c.name)); return n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n.at(-1)}` : n[0]; };
    // of the class chosen: whether they have a weapon of its own to put on, and know how to use it
    const armNote = (r) => {
      const id = AG.aimOf(A, r.c), arms = id && !CH.noHands(r.c) && armWords(r.c, id);
      if (!arms) return '';
      const you = r.c.isPlayer, cl = esc(classNameFor(CLASSES[id], r.c));
      if (!AG.aimFits(r.c, id, r.to.main)) return `<p class="muted">${you ? 'You have' : 'There is'} no ${esc(arms)} ${you ? 'you' : 'they'} can put on, so this is the best of the rest for ${esc(aWord(cl))}.</p>`;
      return CH.equipWarnings(r.c, r.to.main).some((x) => x.startsWith('Not proficient')) ? `<p class="muted">${you ? 'You have' : 'They have'} not learned to fight with a weapon like this yet: until ${you ? 'you' : 'they'} do, it misses more.</p>` : '';
    };
    const rows = plan.rows.map((r) => {
      const k = AG.charKey(r.c);
      return `<div class="qcard">${r.changes.length ? `<label class="chk"><input type="checkbox" data-aep="${esc(k)}" checked> <b>${esc(r.c.isPlayer ? `${r.c.name} (you)` : r.c.name)}</b></label>` : `<b>${esc(r.c.isPlayer ? `${r.c.name} (you)` : r.c.name)}</b>`}
        <small>${esc(this.profileLabel(A, r.c))} · rating ${Math.round(r.before)} → <span class="${r.gain > 0 ? 'up' : ''}">${Math.round(r.after)}</span>${r.gain > 0 ? (r.gain > 100 ? ' (more than twice as good)' : ` (+${r.gain.toFixed(1)}%)`) : ''}</small>
        ${armNote(r)}
        ${r.changes.length ? `<table class="icmp autoq"><tr><th>Slot</th><th>Now</th><th>Puts on</th></tr>${r.changes.map((x) => `<tr><td>${esc(CH.SLOT_NAMES[x.slot])}</td><td>${nm(x.from)}</td><td>${nm(x.to)}${x.home ? ` <small class="pk-home">${esc(x.home)}</small>` : ''}${x.over?.length ? ` <small class="muted">${esc(wanted(x.over))} could use it too</small>` : ''}</td></tr>`).join('')}</table>` : `<p class="muted">Already wearing the best of ${chars.length === 1 ? 'what there is' : kind === 'party' ? 'what the party has' : 'what is in your pack and on the others here'}, by these settings.</p>`}</div>`;
    }).join('') || '<p class="muted">Nobody to dress: beasts and made forms fight in their own bodies, and anyone set to be left alone is left as they are.</p>';
    const out = label ? g.autoLeftOut(kind) : [];
    const any = plan.rows.some((r) => r.changes.length);
    const m = this.open('wide autogear', `<h2>${icon('bag')} Auto-equip <small>${label ? `${esc(label)} · ` : ''}${plan.rows.length} ${plan.rows.length === 1 ? 'character' : 'characters'}</small></h2>
      <p class="muted">The best gear ${chars.length > 1 ? 'each can' : 'to'} put on from ${home}, ${asks && chars.some((c) => AG.aimOf(A, c)) ? 'for the class chosen' : 'by what makes them better at what they do (their profile, in the settings)'}. ${chars.length > 1 ? 'A piece several could use goes to whoever\'s classes and skills suit it best. ' : ''}${share ? 'What they all wear is shared out again too.' : chars.length > 1 ? 'Nobody takes what another has on.' : ''}${kind === 'party' ? '' : ' Nothing your party wears is touched.'} Locked slots, cursed pieces and anyone skipped are left as they are. Untick anyone you want left alone.</p>
      ${out.length ? `<p class="muted">Not here: ${out.map((x) => `${esc(x.name)} (${esc(x.why)})`).join(', ')}.</p>` : ''}
      <div class="board">${rows}</div>
      <div class="row"><button class="btn primary" data-aeapply ${any ? '' : 'disabled'}>Put it on</button>${asks ? `<button class="btn" data-aeaim>${chars.length > 1 ? 'Change the classes' : 'Change the class'}</button>` : ''}<button class="btn" data-aeset>Settings…</button><button class="btn" data-aeback>Back</button></div>`, { onClose: back });
    this.bind(m, '[data-aeaim]', () => openAim(this, chars, again, back));
    this.bind(m, '[data-aeback]', () => { this.close(); });
    this.bind(m, '[data-aeset]', () => this.openAutoSettings('equip', again, chars));
    this.bind(m, '[data-aeapply]', () => {
      const on = new Set([...m.querySelectorAll('[data-aep]')].filter((x) => x.checked).map((x) => x.dataset.aep));
      const res = g.autoEquipApply(plan, plan.rows.filter((r) => on.has(AG.charKey(r.c))).map((r) => r.c));
      if (res.errs.length) this.toast(res.errs.join(' '), 6000);
      else this.toast(res.n ? `${res.n} piece${res.n === 1 ? '' : 's'} changed.` : 'Nothing changed.');
      this.close();
    });
  }
  // Auto-sell at a shop (market: game.js shopMarket or abroadMarket).
  openAutoSell(market, ret) {
    const g = this.g, S = g.S, A = g.autoCfg();
    const plan = g.autoSellPlan(market);
    const nm = (id) => `<b style="color:${RARITY_COLOR[ITEMS[id]?.rarity || 'common']}">${esc(ITEMS[id]?.name || id)}</b>`;
    const total = plan.rows.reduce((s, r) => s + r.price * r.n, 0);
    const cats = Object.entries(A.sell.cats).filter(([, v]) => v).map(([k]) => AG.SELL_CATS[k].toLowerCase());
    const m = this.open('wide autogear', `<h2>${icon('coin')} Auto-sell <small>${esc(market.name || '')}</small></h2>
      <p class="muted">Selling: ${esc(cats.join(', ') || 'nothing (choose kinds in the settings)')}, up to ${esc(AG.RARITY_NAMES[A.sell.maxRarity])}. Kept back by the settings: ${[A.sell.keepUpgrades && 'upgrades for the party', A.sell.keepSpares && `${A.sell.keepSpares} spare a slot`, A.sell.keepCombined && 'combined pieces', A.sell.keepTempered && 'tempered pieces', A.sell.keepStory && 'the story\'s own', 'anything locked'].filter(Boolean).join(', ')}.</p>
      <p>Your money: <b>${fmtCoins(S.coin)}</b> · ticked: <b data-astotal>${fmtCoins(total)}</b></p>
      ${plan.rows.length ? `<table class="icmp autoq"><tr><th></th><th>Item</th><th>Each</th><th>Sells</th></tr>${plan.rows.map((r, i) => `<tr><td><input type="checkbox" data-asp="${i}" checked></td><td>${nm(r.id)}${r.why ? ` <small class="muted">${esc(r.why)}</small>` : ''}</td><td>${fmtCoins(r.price)}</td><td>×${r.n} = ${fmtCoins(r.price * r.n)}</td></tr>`).join('')}</table>` : '<p class="muted">Nothing to sell here by these settings.</p>'}
      ${plan.kept.length ? `<details><summary>Kept back (${plan.kept.length})</summary><table class="icmp autoq">${plan.kept.map((r) => `<tr><td>${nm(r.id)}${r.n > 1 ? ` ×${r.n}` : ''}</td><td>${esc(r.why)}</td></tr>`).join('')}</table></details>` : ''}
      <div class="row"><button class="btn primary" data-asgo ${plan.rows.length ? '' : 'disabled'}>Sell what is ticked</button><button class="btn" data-asall>Tick all</button><button class="btn" data-asnone>Untick all</button><button class="btn" data-asset>Settings…</button><button class="btn" data-asback>Back</button></div>`, { onClose: ret });
    const ticked = () => plan.rows.filter((r, i) => m.querySelector(`[data-asp="${i}"]`)?.checked);
    const sum = () => { const t = m.querySelector('[data-astotal]'); if (t) t.textContent = fmtCoins(ticked().reduce((s, r) => s + r.price * r.n, 0)); };
    m.querySelectorAll('[data-asp]').forEach((x) => x.addEventListener('change', sum));
    this.bind(m, '[data-asall]', () => { m.querySelectorAll('[data-asp]').forEach((x) => { x.checked = true; }); sum(); });
    this.bind(m, '[data-asnone]', () => { m.querySelectorAll('[data-asp]').forEach((x) => { x.checked = false; }); sum(); });
    this.bind(m, '[data-asback]', () => this.close());
    this.bind(m, '[data-asset]', () => this.openAutoSettings('sell', () => this.openAutoSell(market, ret)));
    this.bind(m, '[data-asgo]', () => {
      const res = g.autoSellApply(market, ticked());
      this.toast(res.n ? `Sold ${res.n} piece${res.n === 1 ? '' : 's'} for ${fmtCoins(res.got)}.${res.errs.length ? ' ' + res.errs.join(' ') : ''}` : res.errs.join(' ') || 'Nothing sold.', 5000);
      this.close();
    });
  }
  // Auto-buy at a shop: upgrades for the party, and the stores topped up.
  openAutoBuy(market, ret) {
    const g = this.g, S = g.S, A = g.autoCfg();
    const plan = g.autoBuyPlan(market);
    const nm = (id) => `<b style="color:${RARITY_COLOR[ITEMS[id]?.rarity || 'common']}">${esc(ITEMS[id]?.name || id)}</b>`;
    const who = (c) => (c.isPlayer ? 'you' : esc(c.name));
    const m = this.open('wide autogear', `<h2>${icon('coin')} Auto-buy <small>${esc(market.name || '')}</small></h2>
      <p class="muted">Budget: ${A.buy.budgetPct}% of your money, keeping ${fmtCoins(A.buy.reserve)} back${A.buy.maxEach ? `, at most ${fmtCoins(A.buy.maxEach)} a piece` : ''}. Gear only if it beats what ${A.buy.equip ? 'they could put on already' : '—'} by ${A.buy.minGain}% or more, ${A.buy.rank === 'value' ? 'most gain for the money first' : 'biggest gain first'}, at most ${A.buy.maxPerChar} a character.${A.buy.restock ? ' Then the stores are topped up to the counts you set.' : ''}</p>
      <p>Your money: <b>${fmtCoins(S.coin)}</b> · budget <b>${fmtCoins(plan.budget)}</b> · ticked: <b data-abtotal>${fmtCoins(plan.spent)}</b></p>
      ${plan.rows.length ? `<table class="icmp autoq"><tr><th></th><th>Item</th><th>For</th><th>Cost</th></tr>${plan.rows.map((r, i) => `<tr><td><input type="checkbox" data-abp="${i}" checked></td><td>${nm(r.id)}${r.n > 1 ? ` ×${r.n}` : ''}</td><td>${r.kind === 'equip' ? `${who(r.who)}: ${esc(CH.SLOT_NAMES[r.slot])}, <span class="up">+${r.gain.toFixed(1)}%</span>` : `stores: ${r.have} → ${r.have + r.n} of ${r.want}`}</td><td>${fmtCoins(r.price * r.n)}</td></tr>`).join('')}</table>` : `<p class="muted">Nothing worth buying here by these settings${plan.budget <= 0 ? ` (the budget is nothing: you keep ${fmtCoins(A.buy.reserve)} back)` : ''}.</p>`}
      <p class="muted">${A.buy.equipNow ? 'Gear bought goes straight on whoever it is for, and the party\'s gear is settled again after.' : 'Gear bought goes in your pack.'}</p>
      <div class="row"><button class="btn primary" data-abgo ${plan.rows.length ? '' : 'disabled'}>Buy what is ticked</button><button class="btn" data-abset>Settings…</button><button class="btn" data-abback>Back</button></div>`, { onClose: ret });
    const ticked = () => plan.rows.filter((r, i) => m.querySelector(`[data-abp="${i}"]`)?.checked);
    m.querySelectorAll('[data-abp]').forEach((x) => x.addEventListener('change', () => { const t = m.querySelector('[data-abtotal]'); if (t) t.textContent = fmtCoins(ticked().reduce((s, r) => s + r.price * r.n, 0)); }));
    this.bind(m, '[data-abback]', () => this.close());
    this.bind(m, '[data-abset]', () => this.openAutoSettings('buy', () => this.openAutoBuy(market, ret)));
    this.bind(m, '[data-abgo]', () => {
      const res = g.autoBuyApply(market, ticked());
      this.toast(res.n ? `Bought ${res.n} piece${res.n === 1 ? '' : 's'} for ${fmtCoins(res.spent)}${res.worn ? `; ${res.worn} put on at once` : ''}.${res.errs.length ? ' ' + res.errs.join(' ') : ''}` : res.errs.join(' ') || 'Nothing bought.', 5000);
      this.close();
    });
  }
  // The settings for all three, kept in the save.
  // chars: whom the Characters tab lists (those being dressed; the party with you if not given).
  openAutoSettings(tab = 'equip', ret, chars = null) {
    const g = this.g, S = g.S, A = g.autoCfg(), back = this.autoRet(ret);
    const again = (t = tab) => this.openAutoSettings(t, ret, chars);
    const list = chars ? g.autoSort(chars) : g.autoChars();
    const chk = (path, v, label, note = '') => `<label class="chk"><input type="checkbox" data-aset="${path}" ${v ? 'checked' : ''}> ${esc(label)}${note ? ` <small class="muted">${esc(note)}</small>` : ''}</label>`;
    const num = (path, v, label, min, max, step = 1, note = '') => `<label class="inline">${esc(label)} <input type="number" data-aset="${path}" data-num min="${min}" max="${max}" step="${step}" value="${v}" style="width:84px">${note ? ` <small class="muted">${esc(note)}</small>` : ''}</label>`;
    const sel = (path, v, opts, label) => `<label class="inline">${esc(label)} <select data-aset="${path}">${opts.map(([k, n]) => `<option value="${esc(k)}" ${String(k) === String(v) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
    const tabs = { equip: 'Auto-equip', sell: 'Auto-sell', buy: 'Auto-buy', party: 'Characters' };
    let body = '';
    if (tab === 'equip') {
      const E = A.equip;
      body = `<p class="muted">How Auto-equip chooses. Each character is rated by their profile (on the Characters tab): the gear that raises that rating most is what goes on.</p>
        <div class="col">${num('equip.minGain', E.minGain, 'Least gain worth a swap (%)', 0, 50, 0.5, 'smaller changes are left alone')}
        ${chk('equip.share', E.share, 'Pass gear between the party', 'everything the party wears goes in one pool, and each piece goes to whoever\'s classes and skills suit it best')}
        ${chk('equip.shareFollowers', E.shareFollowers, 'Pass gear between your people (the Followers tab\'s Auto-equip)', 'those at home, at the guild and out working; never what your party wears')}
        ${chk('equip.shareLair', E.shareLair, 'Pass gear between the lair\'s members (the Lair tab\'s Auto-equip)', 'those at the lair; never what your party wears')}
        ${chk('equip.untrainedWeapons', E.untrainedWeapons, 'Allow weapons they are not trained in', '−15 accuracy')}
        ${chk('equip.untrainedArmour', E.untrainedArmour, 'Allow armour heavier than they are trained for', 'accuracy, evasion and spells suffer')}
        ${chk('equip.keepDisguise', E.keepDisguise, 'Never swap away a disguise for one that hides less', 'a heteromorph\'s mask or hood')}
        ${chk('equip.noCursed', E.noCursed, 'Never put on cursed pieces')}</div>`;
    } else if (tab === 'sell') {
      const L = A.sell;
      body = `<p class="muted">What Auto-sell offers a shop. Only what that shop buys is ever listed, and you tick what goes before anything is sold. Locked pieces are never sold.</p>
        <h3>Kinds of thing to sell</h3><div class="col">${Object.entries(AG.SELL_CATS).map(([k, n]) => chk(`sell.cats.${k}`, L.cats[k], n)).join('')}</div>
        <h3>Rules</h3><div class="col">${sel('sell.maxRarity', L.maxRarity, Object.entries(AG.RARITY_NAMES).slice(0, 5), 'Sell nothing rarer than')}
        ${chk('sell.keepUpgrades', L.keepUpgrades, 'Keep anything that would be an upgrade for someone in the party')} ${num('sell.upgradeGain', L.upgradeGain, '…by at least (%)', 0, 50, 0.5)}
        ${num('sell.keepSpares', L.keepSpares, 'Spares to keep of each kind of gear', 0, 5, 1, 'the best by value: a spare sword, a spare helmet…')}
        ${chk('sell.keepFold', L.keepFold, 'Keep three of any piece that can be folded', 'three alike fold into a better one')}
        ${num('sell.keepConsumables', L.keepConsumables, 'Potions, food and scrolls to keep of each', 0, 99)}
        ${chk('sell.keepCrafting', L.keepCrafting, 'Keep materials used in crafting, and essence shards')}
        ${chk('sell.keepCombined', L.keepCombined, 'Keep combined pieces (with affixes)')}
        ${chk('sell.keepTempered', L.keepTempered, 'Keep tempered pieces')}
        ${chk('sell.keepStory', L.keepStory, 'Keep the story\'s own gear and World Items')}
        ${num('sell.minValue', L.minValue, 'Skip anything worth less than', 0, 1e7, 1, '0: no limit')}
        ${num('sell.maxValue', L.maxValue, 'Skip anything worth more than', 0, 1e7, 1, '0: no limit')}</div>`;
    } else if (tab === 'buy') {
      const B = A.buy;
      const restockable = Object.keys(ITEMS).filter((id) => ['consumable', 'scroll'].includes(ITEMS[id].type) && ITEMS[id].value <= 2000 && !ITEMS[id].canon && !(id in B.stock)).sort((a, b) => ITEMS[a].name.localeCompare(ITEMS[b].name));
      body = `<p class="muted">What Auto-buy picks from a shop. Nothing is bought until you tick it.</p>
        <h3>Money</h3><div class="col">${num('buy.budgetPct', B.budgetPct, 'Spend at most (% of your money)', 0, 100)}
        ${num('buy.reserve', B.reserve, 'Always keep back', 0, 1e8)}
        ${num('buy.maxEach', B.maxEach, 'Most for any one piece', 0, 1e8, 1, '0: no limit')}</div>
        <h3>Gear for the party</h3><div class="col">${chk('buy.equip', B.equip, 'Buy upgrades for the party')}
        ${num('buy.minGain', B.minGain, 'Only if it raises their rating by (%)', 0, 100, 0.5, 'against the best they could put on from the pack')}
        ${sel('buy.rank', B.rank, [['gain', 'Biggest gain first'], ['value', 'Most gain for the money first']], 'Choose')}
        ${num('buy.maxPerChar', B.maxPerChar, 'Pieces for any one character', 1, 9)}
        ${chk('buy.trainedOnly', B.trainedOnly, 'Only what they are trained to use')}
        ${chk('buy.equipNow', B.equipNow, 'Put it on them as soon as it is bought')}</div>
        <h3>Stores to keep topped up</h3><div class="col">${chk('buy.restock', B.restock, 'Top up the stores')}
        ${Object.entries(B.stock).filter(([id]) => ITEMS[id]).map(([id, n]) => `<div class="row"><label class="inline">${esc(ITEMS[id].name)} <input type="number" min="0" max="99" value="${n}" data-astock="${esc(id)}" style="width:64px"></label><button class="btn" data-asdel="${esc(id)}">Remove</button></div>`).join('')}
        ${restockable.length ? `<div class="row"><select data-asnew>${restockable.map((id) => `<option value="${esc(id)}">${esc(ITEMS[id].name)}</option>`).join('')}</select><button class="btn" data-asadd>Add</button></div>` : ''}</div>`;
    } else {
      const opts = [['auto', 'Auto (from classes)'], ...Object.entries(AG.PROFILES).map(([k, P]) => [k, P.name]), ['custom', 'My own weights']];
      body = `<p class="muted">Each character's profile says what makes them better: a Defender values armour and HP, an Arcane caster spell power and MP. A piece several could use goes to whoever it suits best; the order only settles it when it suits two of them equally.${chars ? '' : ' (These are the party with you: the Followers and Lair tabs have their own Auto settings for the people there.)'}</p>
        ${list.length ? '' : '<p class="muted">Nobody here wears gear.</p>'}
        ${list.map((c, i) => {
          const k = AG.charKey(c), cc = AG.charCfg(A, c), P = AG.PROFILES[AG.weightsFor(A, c).id];
          return `<div class="qcard"><b>${i + 1}. ${esc(c.isPlayer ? `${c.name} (you)` : c.name)}</b><small>${esc(this.profileLabel(A, c))}${P ? ` · ${esc(P.desc)}` : ''}</small>
            <div class="row">${sel(`chars.${k}.profile`, cc.profile, opts, 'Profile')}<label class="chk"><input type="checkbox" data-aset="chars.${k}.skip" ${cc.skip ? 'checked' : ''}> Leave alone</label>
              <button class="btn" data-aup="${esc(k)}" ${i ? '' : 'disabled'}>Earlier</button><button class="btn" data-adown="${esc(k)}" ${i < list.length - 1 ? '' : 'disabled'}>Later</button></div>
            <p class="muted">Locked slots (never changed):</p><div class="row">${CH.SLOTS.map((s) => `<label class="chk"><input type="checkbox" data-aset="chars.${k}.locked.${s}" ${cc.locked[s] ? 'checked' : ''}> ${esc(CH.SLOT_NAMES[s])}${s === 'acc2' ? ' 2' : ''}</label>`).join('')}</div>
            ${cc.profile === 'custom' ? `<p class="muted">Weights (0 ignores it; higher matters more):</p><div class="row">${Object.entries(AG.STATS).map(([sk, sn]) => `<label class="inline">${esc(sn)} <input type="number" min="0" max="10" step="0.1" value="${(cc.w || AG.PROFILES.balanced.w)[sk] ?? 0}" data-aw="${esc(k)}" data-sk="${sk}" style="width:64px"></label>`).join('')}</div>` : ''}</div>`;
        }).join('')}`;
    }
    const m = this.open('wide autogear', `<h2>${icon('gear')} Auto gear settings</h2>
      <div class="tabs">${Object.entries(tabs).map(([k, n]) => `<button class="tab ${k === tab ? 'on' : ''}" data-atab="${k}">${esc(n)}</button>`).join('')}</div>
      <div class="autoset">${body}</div>
      <div class="row"><button class="btn" data-areset>Reset this tab</button><button class="btn primary" data-adone>Done</button></div>`, { onClose: back });
    // a path like 'sell.cats.weapon' or 'chars.player.locked.main' into the settings
    const put = (path, v) => { const ks = path.split('.'); let o = A; for (const x of ks.slice(0, -1)) o = o[x] ||= {}; o[ks.at(-1)] = v; };
    m.querySelectorAll('[data-aset]').forEach((x) => x.addEventListener('change', () => {
      const v = x.type === 'checkbox' ? x.checked : 'num' in x.dataset ? Math.max(+x.min || 0, Math.min(+x.max || 1e9, +x.value || 0)) : x.value;
      put(x.dataset.aset, v);
      if (/^chars\.[^.]+\.profile$/.test(x.dataset.aset)) again();
    }));
    m.querySelectorAll('[data-aw]').forEach((x) => x.addEventListener('change', () => { const cc = A.chars[x.dataset.aw]; cc.w = { ...(cc.w || AG.PROFILES.balanced.w), [x.dataset.sk]: Math.max(0, Math.min(10, +x.value || 0)) }; }));
    m.querySelectorAll('[data-astock]').forEach((x) => x.addEventListener('change', () => { A.buy.stock[x.dataset.astock] = Math.max(0, Math.min(99, Math.round(+x.value || 0))); }));
    this.bind(m, '[data-asdel]', (d) => { delete A.buy.stock[d.asdel]; again(); });
    this.bind(m, '[data-asadd]', () => { const id = m.querySelector('[data-asnew]')?.value; if (id && ITEMS[id]) A.buy.stock[id] = 3; again(); });
    // one order for everyone: those listed swap places in it, and anyone not placed yet is placed after the rest
    const move = (k, by) => {
      const vis = list.map(AG.charKey), i = vis.indexOf(k), j = i + by;
      if (i < 0 || j < 0 || j >= vis.length) return;
      const keys = [...new Set([...(A.order || []), ...vis])], a = keys.indexOf(vis[i]), b = keys.indexOf(vis[j]);
      [keys[a], keys[b]] = [keys[b], keys[a]];
      A.order = keys; again();
    };
    this.bind(m, '[data-aup]', (d) => move(d.aup, -1));
    this.bind(m, '[data-adown]', (d) => move(d.adown, 1));
    this.bind(m, '[data-atab]', (d) => again(d.atab));
    this.bind(m, '[data-areset]', () => {
      if (tab === 'party') { const ks = list.map(AG.charKey); for (const k of ks) delete A.chars[k]; A.order = (A.order || []).filter((k) => !ks.includes(k)); } else delete A[tab];
      g.autoCfg();
      this.toast('Back to the defaults.');
      again();
    });
    this.bind(m, '[data-adone]', () => this.close());
    void S;
  }
  // A tailor (rpg/tailor.js): a fitting for whoever is here (what they wear from your pack, and the colours of their
  // clothes) on a figure you can turn, and garments made to measure from the cloth, leather, pelts and silk you carry.
  openWardrobe(n, quiet = false) {
    const g = this.g, S = g.S;
    if (g.mode === 'explore') g.mode = 'dialogue';
    if (!g.tailorOpen(n)) { if (!quiet) this.toast(`${n.name} is putting the needles away for the day.`); this.wd = null; this.close(); g.mode = 'explore'; g.endTalk?.(); return; }
    const folk = g.tailorFolk(), idOf = (c) => g.idOfChar(c);
    const st = this.wd?.n === n.id ? this.wd : (this.wd = { n: n.id, who: 'player', want: { wear: {} } });
    let c = folk.find((x) => idOf(x) === st.who);
    if (!c) { c = S.player; st.who = 'player'; st.want = { wear: {} }; }
    const you = c === S.player, W = st.want, mods = g.priceMods(n);
    const have = (id) => CH.invCount(S.inv, id);
    // what they would wear and look like with the changes picked so far (Game.fittingPlan: a garment brings its own
    // colours)
    let plan = g.fittingPlan(c, W, mods);
    if (typeof plan === 'string') { this.toast(plan); st.want = { wear: {} }; plan = g.fittingPlan(c, st.want, mods); }
    const { equip, q: fit, swaps } = plan, W2 = st.want;
    const look = { ...plan.look };
    for (const [f, v] of fit.changes) look[f] = v;
    const shown = { ...c, id: c.id || 'pv_you', look, equip };
    const cur = (f, dflt) => (W2[f] ?? (f === 'cape' ? plan.look.capeCol : plan.look[f]) ?? dflt);
    const sw = (name, list, val) => list.map((col) => `<button class="sw ${val === col ? 'on' : ''}" style="background:${hex(col)}" data-${name}="${col}"></button>`).join('');
    // what can be worn in each slot: what they have on, clothing in your pack (each garment in colours of its own on a
    // line of its own, the new ones of a kind on one line), or nothing
    const wearRow = (slot) => {
      const picked = W2.wear[slot], keys = [];
      if (c.equip[slot]) keys.push([c.equip[slot], `${TL.garmentLabel(c.equip[slot], CH.garmentCol(c, slot))} (wearing)`]);
      S.inv.forEach((s, at) => {
        if (!TL.isClothing(s.id) || CH.slotFor(ITEMS[s.id], c) !== slot) return;
        const key = s.col ? `${s.id}#${at}` : s.id;
        if (!keys.some(([k]) => k === key) || s.col) keys.push([key, TL.garmentLabel(s.id, s.col)]);
      });
      const sel = picked === undefined ? c.equip[slot] || '' : picked || '';
      const opts = [`<option value="" ${sel ? '' : 'selected'}>Nothing</option>`, ...keys.map(([key, label]) => {
        const id = key.split('#')[0], why = key !== c.equip[slot] && CH.equipProblem(c, id);
        return `<option value="${esc(key)}" ${sel === key ? 'selected' : ''} ${why ? 'disabled' : ''}>${esc(label)}${!TL.isClothing(id) ? ' (armour)' : ''}${why ? ` (${esc(why.toLowerCase())})` : ''}</option>`;
      })];
      return `<label class="inline">${TL.SLOT_NAME[slot]} <select data-wear="${slot}">${opts.join('')}</select></label>`;
    };
    const plainArmour = equip.body && !TL.isClothing(equip.body), show = TL.colourParts({ sex: c.sex, equip });
    const rows = `${show.shirt ? `<div class="lookrow"><span>${!equip.body && c.sex === 'f' ? 'Dress' : 'Shirt'}</span>${sw('shirt', TL.PALETTE, cur('shirt'))}</div>` : ''}
      ${show.pants ? `<div class="lookrow"><span>Trousers</span>${sw('pants', TL.PANTS, cur('pants'))}</div>` : ''}
      ${show.cape ? `<div class="lookrow"><span>Cloak</span>${sw('cape', TL.PALETTE, cur('cape', 0x4a3a2a))}</div>` : ''}
      ${show.dye ? `<div class="lookrow"><span>${TL.DYE_NAME[ITEMS[equip.body].vis.armor]}</span>${sw('dye', TL.PALETTE, cur('dye'))}</div>` : ''}
      ${show.shirt && show.pants ? '' : `<p class="muted">${esc(ITEMS[equip.body].name)} covers the ${show.shirt ? 'trousers' : show.pants ? 'shirt' : 'shirt and trousers'}: their colours show again in other clothes.</p>`}`;
    const changes = [...swaps.map(([slot, id, entry]) => `${id ? `Put on ${esc(TL.garmentLabel(id, entry?.col))}` : `Take off ${esc(ITEMS[c.equip[slot]].name)}`} <small>free</small>`),
      ...fit.changes.map(([f]) => `${{ shirt: 'A new shirt', pants: 'New trousers', capeCol: 'The cloak dyed', dye: `The ${ITEMS[equip.body]?.silk ? 'silk' : 'cloth'} dyed` }[f]}`)];
    // made to measure
    const whoName = you ? 'you' : esc(c.name);
    const cards = Object.entries(TL.PATTERNS).map(([pid, P]) => {
      const it = ITEMS[pid], q = TL.makeQuote(pid, have, mods);
      const stats = CH.itemStats(it).filter((r) => ['Defence', 'Evasion', 'Charisma', 'Max MP', 'Disguise', 'Armour', 'Requires'].includes(r.label)).map((r) => `${r.label} ${esc(r.value)}`).join(' · ');
      const needs = Object.entries(P.in).map(([m, k]) => {
        const got = have(m) + (m === 'leather' ? Object.entries(TL.TAN).reduce((a, [p, per]) => a + have(p) * per, 0) : 0);
        return `<li class="${got >= k ? 'ok' : 'no'}">${k} × ${esc(ITEMS[m].name)} <small>(you have ${have(m)}${m === 'leather' && Object.keys(TL.TAN).some((p) => have(p)) ? `, and ${Object.keys(TL.TAN).filter((p) => have(p)).map((p) => `${have(p)} ${esc(ITEMS[p].name)}`).join(', ')} to tan` : ''})</small></li>`;
      }).join('');
      const tan = q.tanned ? `<p class="muted">${Object.keys(TL.TAN).filter((p) => q.use[p]).map((p) => `${q.use[p]} ${esc(ITEMS[p].name)}`).join(', ')} tanned into leather${Object.keys(q.spare).length ? ` (${Object.entries(q.spare).map(([m, k]) => `${k} ${esc(ITEMS[m].name)}`).join(', ')} left over, yours)` : ''}.</p>` : '';
      const why = !q.ok ? 'not enough material' : S.coin < q.fee ? 'not enough money' : '';
      const fits = !CH.equipProblem(c, pid);
      return `<div class="qcard"><b>${esc(it.name)}</b><small>${stats}${stats ? ' · ' : ''}shop price ${fmtCoins(g.buyPrice(pid, n))}</small>
        <ul class="reqs">${needs}<li>Labour ${fmtCoins(q.fee)}${q.tanned ? ' with the tanning' : ''} · ${q.hours} hour${q.hours > 1 ? 's' : ''}</li></ul>${tan}
        ${why ? `<p class="warn">${why}</p>` : ''}<div class="row"><button class="btn primary" data-mk="${pid}" ${why || !fits ? 'disabled' : ''}>Make it for ${whoName}</button><button class="btn" data-mkp="${pid}" ${why ? 'disabled' : ''}>Make it for your pack</button></div>
        ${fits ? '' : `<p class="muted">${you ? 'You' : esc(c.name)} can't wear it yet: ${esc(CH.equipProblem(c, pid).toLowerCase())}.</p>`}</div>`;
    }).join('');
    const mats = ['cloth', 'leather', 'wolf_pelt', 'boar_hide', 'silk', 'fine_silk'].filter((m) => have(m)).map((m) => `${have(m)} ${esc(ITEMS[m].name)}`).join(', ');
    const html = `<h2>${esc(n.name)} <small>${esc(n.title || 'Tailor')}</small></h2>
      <p class="muted">A fitting changes what someone wears and the colours of their clothes: new colours cost a little and take an hour; putting on clothes from your pack is free. Colours belong to the garment: dyed, it keeps them when it comes off, and whoever puts it on is seen in them; a new garment is first worn in the wearer's present colours. Garments are made while you wait from the cloth, leather, pelts and silk you bring.</p>
      <p>Your money: <b>${fmtCoins(S.coin)}</b>${mats ? ` · ${mats}` : ''}</p>
      <div class="row selrow">${folk.map((x) => `<button class="btn ${x === c ? 'on' : ''}" data-who="${idOf(x)}">${esc(x === S.player ? 'You' : x.name)}</button>`).join('')}</div>
      ${folk.length < 2 ? '<p class="muted">Your companions and your own people can be fitted too, when they are here with you.</p>' : ''}
      <h3>Fitting${you ? '' : ` for ${esc(c.name)}`}</h3>
      <div class="designer"><div class="pv-wrap" data-pv></div><div class="design-rows">
        <div class="wearrows">${TL.WEAR_SLOTS.map(wearRow).join('')}</div>
        ${plainArmour && show.shirt ? `<p class="muted">${esc(ITEMS[equip.body].name)} is armour: the shirt shows under it at the arms and neck.</p>` : ''}
        ${rows}
        ${changes.length ? `<ul class="reqs">${changes.map((x) => `<li>${x}</li>`).join('')}</ul>` : '<p class="muted">Pick what they wear and the colours; the figure shows it before you pay.</p>'}
        <div class="row"><button class="btn primary" data-fit ${changes.length && S.coin >= fit.fee ? '' : 'disabled'}>${fit.fee ? `Fit ${you ? 'me' : 'them'}: ${fmtCoins(fit.fee)}, an hour` : `Dress ${you ? 'me' : 'them'}`}</button>${changes.length ? '<button class="btn" data-undo>Start again</button>' : ''}</div>
        <p class="muted">Drag the figure to turn it.</p></div></div>
      <h3>Made to measure</h3>
      <p class="muted">Leather work takes leather, or wolf pelts and boar hides, which ${esc(n.name)} has tanned (two leather a pelt, ${TL.TAN_FEE}c each). Spider silk comes from the lizardmen of the marsh; Imperial silk from the plaza markets of Arwintar and the Royal Capital.</p>
      <div class="board">${cards}</div>
      <div class="row"><button class="btn" data-back>Back</button><button class="btn" data-close>Done</button></div>`;
    const m = this.open('wide', html, { onClose: () => { this.wd = null; if (g.mode === 'dialogue' || g.mode === 'menu') g.mode = 'explore'; g.endTalk(); } });
    this.mountPortrait($('[data-pv]', m), shown);
    const again = () => this.openWardrobe(n, true);
    const shut = () => (g.tailorOpen(n) ? '' : ` ${n.name} puts the needles away for the day.`);
    this.bind(m, '[data-who]', (d) => { st.who = d.who; st.want = { wear: {} }; again(); });
    m.querySelectorAll('[data-wear]').forEach((sel) => sel.addEventListener('change', () => { st.want.wear[sel.dataset.wear] = sel.value || null; again(); }));
    for (const f of ['shirt', 'pants', 'cape', 'dye']) this.bind(m, `[data-${f}]`, (d) => { st.want[f] = +d[f]; again(); });
    this.bind(m, '[data-undo]', () => { st.want = { wear: {} }; again(); });
    this.bind(m, '[data-fit]', () => {
      const r = g.tailorRedress(n, st.who, st.want);
      if (typeof r === 'string') { this.toast(r); return; }
      this.toast(`${r.fee ? `Fitted, for ${fmtCoins(r.fee)}.` : 'Dressed.'}${shut()}`, 4000);
      st.want = { wear: {} };
      again();
    });
    const make = (pid, forId) => {
      const r = g.tailorMake(n, pid, forId);
      if (typeof r === 'string') { this.toast(r, 4000); return; }
      this.toast(`${ITEMS[pid].name}: done.${r.note}${shut()}`, 5000);
      st.want = { wear: {} };
      again();
    };
    this.bind(m, '[data-mk]', (d) => make(d.mk, st.who));
    this.bind(m, '[data-mkp]', (d) => make(d.mkp, null));
    this.bind(m, '[data-back]', () => { this.wd = null; this.openDialogue(g.dialogueFor('npc', { npc: n, ent: g.talkingEnt })); });
  }
  // The barber's chair (rpg/barber.js): hair cut and dyed, a beard seen to, ears ringed, for whoever is here, on a
  // figure you can turn before you pay.
  // Photo Studio Tabula on the Ninth Floor of Nazarick (game/ninth.js): choose who sits and the backdrop, turn them
  // to the side you like, and take the picture: it is saved to your device as a PNG.
  openStudio(fee) {
    const g = this.g, S = g.S;
    if (g.mode === 'explore' || g.mode === 'scene') g.mode = 'dialogue';
    const st = this.studio ||= { who: 'player', bg: 0 };
    const folk = g.tailorFolk(), idOf = (c) => g.idOfChar(c);
    const c = folk.find((x) => idOf(x) === st.who) || S.player;
    const BGS = [['Ivory', 0xeee6d6], ['Plum', 0x3e2440], ['Ink', 0x1c1a22], ['Gold', 0xc9a227], ['Snow', 0xdfe8f0]];
    const m = this.open('wide', `<h2>Photo Studio Tabula <small>Ninth Floor</small></h2>
      <p>Your money: <b>${fmtCoins(S.coin)}</b> · a picture is ${fmtCoins(fee)}. Drag the figure to turn it.</p>
      <div class="designer"><div class="pv-wrap" data-pv style="background:#${BGS[st.bg][1].toString(16).padStart(6, '0')}"></div>
      <div><h3>Who sits</h3><div class="row wrap">${folk.map((x) => `<button class="btn ${idOf(x) === idOf(c) ? 'primary' : ''}" data-who="${idOf(x)}">${esc(x === S.player ? 'You' : x.name)}</button>`).join('')}</div>
      <h3>Backdrop</h3><div class="row wrap">${BGS.map(([nm], i) => `<button class="btn ${i === st.bg ? 'primary' : ''}" data-bg="${i}">${nm}</button>`).join('')}</div>
      <div class="row"><button class="btn primary" data-snap ${S.coin < fee ? 'disabled' : ''}>Take the picture (${fmtCoins(fee)})</button></div></div></div>
      <div class="row"><button class="btn" data-close>Done</button></div>`, { onClose: () => { this.studio = null; if (g.mode === 'dialogue') g.mode = 'explore'; } });
    this.mountPortrait($('[data-pv]', m), c);
    this.bind(m, '[data-who]', (d) => { st.who = d.who; this.openStudio(fee); });
    this.bind(m, '[data-bg]', (d) => { st.bg = +d.bg; this.openStudio(fee); });
    this.bind(m, '[data-snap]', () => {
      if (S.coin < fee || !this.pv?.alive) return this.toast(this.pv?.alive ? 'Not enough money.' : 'The camera cannot see anything on this device.');
      let url;
      try { url = this.pv.snapshot(BGS[st.bg][1]); } catch (e) { console.warn('snapshot', e); return this.toast('The picture did not come out.'); }
      S.coin -= fee;
      const a = document.createElement('a');
      a.href = url; a.download = `nazarick-${(c === S.player ? S.player.name : c.name).replace(/[^\w-]+/g, '_').toLowerCase()}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      g.sfx?.('coin');
      const N = g.S.naz || {}; if (!N.photo) { N.photo = true; g.journal(`You had ${c === S.player ? 'your' : `${c.name}'s`} picture taken at Photo Studio Tabula, on the Ninth Floor of Nazarick.`); }
      this.toast('The maid hands you the picture. (Saved to your device.)', 4000);
      this.openStudio(fee);
    });
  }
  openBarber(n, quiet = false) {
    const g = this.g, S = g.S;
    if (g.mode === 'explore') g.mode = 'dialogue';
    if (!g.barberOpen(n)) { if (!quiet) this.toast(`${n.name} is putting the razors away for the day.`); this.bb = null; this.close(); g.mode = 'explore'; g.endTalk?.(); return; }
    const folk = g.tailorFolk(), idOf = (c) => g.idOfChar(c);
    const st = this.bb?.n === n.id ? this.bb : (this.bb = { n: n.id, who: 'player', want: {} });
    let c = folk.find((x) => idOf(x) === st.who);
    if (!c) { c = S.player; st.who = 'player'; st.want = {}; }
    const you = c === S.player, no = BB.changeable(c);
    const q = no ? { changes: [], fee: 0 } : BB.barberQuote(c, st.want, g.priceMods(n));
    const look = BB.applyChanges(c.look, q.changes), shown = { ...c, id: c.id || 'pv_you', look };
    const rows = no ? '' : this.lookRows(c.race, c.sex, look, (r) => BB.BARBER_KEYS.includes(r.key));
    const html = `<h2>${esc(n.name)} <small>${esc(n.title || 'Barber')}</small></h2>
      <p class="muted">Hair cut or dyed, a beard trimmed, grown or shaved, ears pierced and ringed: an hour in the chair. Skin, eyes and the face itself are past any barber's skill.</p>
      <p>Your money: <b>${fmtCoins(S.coin)}</b></p>
      <div class="row selrow">${folk.map((x) => `<button class="btn ${x === c ? 'on' : ''}" data-who="${idOf(x)}">${esc(x === S.player ? 'You' : x.name)}</button>`).join('')}</div>
      <div class="designer"><div class="pv-wrap" data-pv></div><div class="design-rows">
        ${no ? `<p class="warn">${esc(no)}</p>` : rows || '<p class="muted">Nothing here a barber can cut.</p>'}
        ${q.changes.length ? `<ul class="reqs">${q.changes.map(([k, , fee]) => `<li>${esc(BB.CHANGE_NAME[k][0].toUpperCase() + BB.CHANGE_NAME[k].slice(1))} <small>${fmtCoins(Math.max(1, Math.round(fee * g.priceMods(n))))}</small></li>`).join('')}</ul>` : '<p class="muted">Choose; the figure shows it before you pay.</p>'}
        <div class="row"><button class="btn primary" data-cut ${q.changes.length && S.coin >= q.fee ? '' : 'disabled'}>${q.fee ? `In the chair: ${fmtCoins(q.fee)}, an hour` : 'In the chair'}</button>${q.changes.length ? '<button class="btn" data-undo>Start again</button>' : ''}</div>
        <p class="muted">Drag the figure to turn it.</p></div></div>
      <div class="row"><button class="btn" data-back>Back</button><button class="btn" data-close>Done</button></div>`;
    const m = this.open('wide', html, { onClose: () => { this.bb = null; if (g.mode === 'dialogue' || g.mode === 'menu') g.mode = 'explore'; g.endTalk(); } });
    this.mountPortrait($('[data-pv]', m), shown);
    const again = () => this.openBarber(n, true);
    this.bind(m, '[data-who]', (d) => { st.who = d.who; st.want = {}; again(); });
    this.bind(m, '[data-lk]', (d) => { st.want[d.lk] = JSON.parse(d.v); again(); });
    this.bind(m, '[data-undo]', () => { st.want = {}; again(); });
    this.bind(m, '[data-cut]', () => {
      const r = g.barberCut(n, st.who, st.want);
      if (typeof r === 'string') { this.toast(r); return; }
      this.toast(`Done, for ${fmtCoins(r.fee)}.${g.barberOpen(n) ? '' : ` ${n.name} puts the razors away for the day.`}`, 4000);
      st.want = {};
      again();
    });
    this.bind(m, '[data-back]', () => { this.bb = null; if (n.back) { this.close(true); if (g.mode === 'dialogue') g.mode = 'explore'; return n.back(); } this.openDialogue(g.dialogueFor('npc', { npc: n, ent: g.talkingEnt })); });
  }
  // The Mirror of Remaking (rpg/barber.js): the appearance designer for someone with you, without the clothes. Used
  // once, then the glass clouds.
  openMirror(c, want = {}) {
    const g = this.g, S = g.S, you = c === S.player, no = BB.changeable(c) || (!g.canReachFollower(c) ? `${c.name} is not with you.` : null);
    const ch = no ? [] : BB.mirrorChanges(c, want), look = BB.applyChanges(c.look, ch);
    const rows = no ? '' : this.lookRows(c.race, c.sex, look, (r) => r.group !== 'Clothes');
    const html = `<h2>Mirror of Remaking <small>${you ? 'you' : esc(c.name)}</small></h2>
      <p class="muted">Choose how ${you ? 'you look' : `${esc(c.name)} looks`}, as at ${you ? 'your' : 'their'} making: skin, height, build, eyes, the face, hair and the marks of ${you ? 'your' : 'their'} race. Not race, sex or clothes. The mirror can be used once.</p>
      <div class="designer"><div class="pv-wrap" data-pv></div><div class="design-rows">
        ${no ? `<p class="warn">${esc(no)}</p>` : rows}
        <p class="muted">${ch.length ? `${ch.length} change${ch.length > 1 ? 's' : ''} chosen.` : 'Nothing chosen yet.'} Drag the figure to turn it.</p>
        <div class="row"><button class="btn primary" data-remake ${ch.length ? '' : 'disabled'}>Look into the mirror</button>${ch.length ? '<button class="btn" data-undo>Start again</button>' : ''}<button class="btn" data-back>Put it away</button></div>
      </div></div>`;
    const m = this.open('wide', html, { onClose: () => this.backToMenu() });
    this.mountPortrait($('[data-pv]', m), { ...c, id: c.id || 'pv_you', look });
    this.bind(m, '[data-lk]', (d) => this.openMirror(c, { ...want, [d.lk]: JSON.parse(d.v) }));
    this.bind(m, '[data-undo]', () => this.openMirror(c));
    this.bind(m, '[data-back]', () => { this.close(true); this.menuTab = 'inv'; this.backToMenu(); });
    this.bind(m, '[data-remake]', () => {
      const r = g.remakeLook(c, want);
      if (typeof r === 'string') { this.toast(r); return; }
      this.toast(`${you ? 'You are' : `${c.name} is`} remade. The glass clouds over.`, 4500);
      this.close(true); this.menuTab = 'char'; this.sel = g.idOfChar(c) || 'player'; this.backToMenu();
    });
  }
  // A stable (rpg/horses.js STABLES): the one outside E-Rantel's north gate, or the coach yard outside a city abroad
  // (opts.at). Horses to buy, each named by you as you buy it, and your own horse to rename, sell, have treated or fetched.
  openStable(opts) {
    const g = this.g, S = g.S, n = opts.n, h = S.horse, at = opts.at || 'world', home = at === 'world';
    if (g.mode === 'explore') g.mode = 'dialogue';
    const pic = (v) => `<span class="horse-pic"><canvas data-horse="${v}"></canvas></span>`;
    let html = `<h2>${home ? `${esc(n.name)}'s stable` : `Horses at ${esc(HR.STABLES[at].place)}`}</h2>
      <p class="muted">Your horse comes with you to every other land: ride out on it, or leave with it tied up near you.</p>
      <p>Your money: <b>${fmtCoins(S.coin)}</b></p>`;
    if (h) {
      const w = h.wait, here = HR.waitMap(h) === g.mapKey(), spot = here ? g.stableSpot() : null, d = here ? Math.hypot(w.x - spot.x, w.z - spot.z) : w ? Infinity : 0, H0 = HR.HORSES[h.kind];
      const where = !w ? 'You are riding it.' : !here ? `Waiting ${esc(g.horseLand())}.` : d < 12 ? `In the ${home ? 'stable' : 'coach'} yard.` : `Tied up ${howFar({ d: Math.hypot(w.x - g.player.body.pos.x, w.z - g.player.body.pos.z), dir: H.bearing(g.player.body.pos.x, g.player.body.pos.z, w.x, w.z) })} from here.`;
      html += `<h3>Your horse</h3><div class="qcard horse-card">${pic(h.variant)}<div><b>${esc(h.name)}</b> <small>${esc(H0.name)} · ${HR.condition(h, S.t)}${h.lame > S.t ? ` (for about ${Math.ceil((h.lame - S.t) / DAY)} more day${Math.ceil((h.lame - S.t) / DAY) === 1 ? '' : 's'})` : ''}</small><p>${where}</p>${H0.trait ? `<p class="horse-trait">${esc(H0.trait)}</p>` : ''}
        <div class="row"><button class="btn" data-rename>Give it another name</button>${h.lame > S.t ? `<button class="btn" data-vet ${S.coin < HR.VET_FEE ? 'disabled' : ''}>Treat its wound (${fmtCoins(HR.VET_FEE)})</button>` : ''}${w && d >= 12 ? `<button class="btn" data-fetch ${S.coin < g.fetchFee() ? 'disabled' : ''}>Have it fetched back here (${fmtCoins(g.fetchFee())})</button>` : ''}<button class="btn" data-sell>Sell ${esc(h.name)} (${fmtCoins(HR.sellPrice(h, S.t))})</button></div></div></div>`;
    }
    const trade = h ? HR.sellPrice(h, S.t) : 0;
    html += `<h3>For sale</h3><p class="muted">${home ? 'The fastest are first. They are out in the paddock beside the stable. Other lands breed other horses: ask whoever keeps the coach yard outside their cities.' : 'The fastest are first. They are tethered here in the yard. Other lands breed other horses.'}${h ? ` ${esc(h.name)} is taken in part-exchange for ${fmtCoins(trade)}.` : ''}</p><div class="board horse-board">${[...HR.stockAt(at, S.flags)].sort((a, b) => HR.HORSES[b].speed - HR.HORSES[a].speed).map((k) => { // the fastest first
      const D = HR.HORSES[k], pay = D.price - trade, mine = h?.kind === k;
      return `<div class="qcard horse-card">${pic(D.variant)}<div><b>${esc(D.name)}</b> <small>${fmtCoins(D.price)} · ${HR.paceText(k)}${HR.against(k, h) ? ` · <b class="${/faster/.test(HR.against(k, h)) ? 'horse-up' : 'horse-down'}">${esc(HR.against(k, h))}</b>` : ''}</small><p>${esc(D.desc)}</p>${D.trait ? `<p class="horse-trait">${esc(D.trait)}</p>` : ''}
        <button class="btn primary" data-buy="${k}" ${S.coin < pay || mine ? 'disabled' : ''}>${mine ? 'You have one' : h ? (pay < 0 ? `Trade down (you get ${fmtCoins(-pay)})` : `Trade up (pay ${fmtCoins(pay)})`) : `Buy (${fmtCoins(D.price)})`}</button></div></div>`;
    }).join('')}</div>
      <details class="horse-how"><summary>How horses work</summary>
        <p class="muted">A horse is faster than running over open country. In a town's streets most keep to a canter (${Math.round((HR.TOWN_PACE - 1) * 100)}% faster than running), and on the long road between lands the days are fewer in the saddle.</p>
        <p class="muted">You get down when you press E (as you got on) or Z (the footprints button), go indoors or ride into deep water, and it waits for you there. Climb onto a wagon or the coach and it is tied on behind. Only the Tomb of Nazarick and Feo Berkana are no place for a horse.</p>
        <p class="muted">Fodder is ${fmtCoins(HR.FODDER)} a day for most, paid each dawn: a horse you can't feed slows. A horse is a big, loud animal, so monsters notice most riders from further off.</p>
        <p class="muted">The speed on each card is against running on your own feet in open country. A horse with two speeds shows what brings out the higher one.</p></details>
      <div class="row">${home ? '<button class="btn" data-coach>Coach times</button>' : ''}<button class="btn" data-back>Back</button><button class="btn" data-close>Done</button></div>`;
    const m = this.open('wide', html, { onClose: () => { if (g.mode === 'dialogue') g.mode = 'explore'; g.endTalk(); } });
    this.horsePics(m);
    const again = () => this.openStable(opts);
    const act = (fn) => { const err = fn(); if (err) this.toast(err); again(); };
    this.bind(m, '[data-buy]', (d) => this.openHorseName({ ...opts, kind: d.buy }));
    this.bind(m, '[data-rename]', () => this.openHorseName(opts));
    this.bind(m, '[data-vet]', () => act(() => g.vetHorse()));
    this.bind(m, '[data-fetch]', () => act(() => g.fetchHorse()));
    this.bind(m, '[data-sell]', () => {
      if (this.stableSell !== S.t) { this.stableSell = S.t; this.toast(`Sell ${h.name} for ${fmtCoins(HR.sellPrice(h, S.t))}? Press again to sell.`); return; }
      this.stableSell = null; act(() => g.sellHorse());
    });
    this.bind(m, '[data-coach]', () => this.openCoach({ stop: 'erantel', n }));
    this.bind(m, '[data-back]', () => this.openDialogue(g.dialogueFor('npc', { npc: n, ent: g.talkingEnt })));
  }
  horsePics(root) {
    root.querySelectorAll('[data-horse]').forEach((cv) => { const v = +cv.dataset.horse; if (!addFace(cv, () => presetModel('horse', { variant: v }), 'horse' + v, { big: true, whole: true, still: 'horse:' + v })) cv.parentElement.remove(); });
  }
  // The name of a horse: the one you are about to buy (opts.kind), or your own, given another.
  openHorseName(opts) {
    const g = this.g, S = g.S, kind = opts.kind || null, own = S.horse, D = HR.HORSES[kind || own?.kind];
    if (!D) return;
    const trade = kind && own ? HR.sellPrice(own, S.t) : 0, pay = D.price - trade;
    let seed = (S.t | 0) + (kind || own.name).length * 7;
    const first = kind ? HR.horseName(seed) : own.name;
    const m = this.open('small horse-name', `<h2>${kind ? `Your new ${esc(HR.kindName(kind))}` : `Another name for ${esc(own.name)}`}</h2>
      <span class="horse-pic big"><canvas data-horse="${D.variant}"></canvas></span>
      <label>What will you call it? <input id="hname" maxlength="${HR.NAME_MAX}" value="${esc(first)}" autocomplete="off" spellcheck="false"></label>
      <div class="row"><button class="btn" data-another>Think of another name</button></div>
      ${kind ? `<p class="muted">${own ? `${esc(own.name)} goes in part-exchange. ` : ''}You can give it another name later, at any stable.</p>` : ''}
      <div class="row"><button class="btn primary" data-ok>${kind ? (pay < 0 ? `Trade (you get ${fmtCoins(-pay)})` : `${own ? 'Trade' : 'Buy'} (${fmtCoins(pay)})`) : 'That is its name'}</button><button class="btn" data-back>Back</button></div>`,
      { onClose: () => { if (g.mode === 'dialogue') g.mode = 'explore'; g.endTalk(); } });
    this.horsePics(m);
    const box = $('#hname', m), back = () => this.openStable({ n: opts.n, at: opts.at });
    const done = () => {
      const err = !HR.cleanName(box.value) ? 'It needs a name.' : kind ? g.buyHorse(kind, box.value) : g.renameHorse(box.value);
      if (err) { this.toast(err); return; }
      back();
    };
    if (!matchMedia?.('(pointer: coarse)').matches) { box.focus(); box.select(); }
    box.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); done(); } });
    this.bind(m, '[data-another]', () => { const now = box.value; do seed += 7; while (HR.horseName(seed) === now); box.value = HR.horseName(seed); });
    this.bind(m, '[data-ok]', done);
    this.bind(m, '[data-back]', back);
  }
  // The Borderland Post's timetable at a stop (rpg/coach.js), and a seat to any other stop it serves for you: its own line,
  // and the branch lines' ends you have been to (CO.served), changing coaches where the lines meet.
  openCoach(opts) {
    const g = this.g, S = g.S, from = opts.stop, n = opts.n || null;
    if (g.mode === 'explore') g.mode = n ? 'dialogue' : 'menu';
    (S.coachKnown ||= {})[from] ||= S.t; // you have stood at this stop: the coach will bring you back to it
    const heads = 1 + S.party.length;
    const clock = (h) => fmtHour(h, true);
    const when = (t) => { const d = dayOf(t) - dayOf(S.t); return `${fmtClock(t)}${d === 1 ? ' tomorrow' : d > 1 ? ` in ${d} days` : ''}`; };
    const short = (id) => esc(CO.STOPS[id].name.replace(/^the /, ''));
    const dests = Object.keys(CO.STOPS).filter((id) => id !== from && CO.served(S, id));
    const unknown = Object.keys(CO.STOPS).filter((id) => id !== from && !CO.served(S, id)).length;
    let html = `<h2>The Borderland Post</h2>
      <p class="muted">A covered coach with a driver and a hired guard on the bench, running along the road from E-Rantel's north gate to Hollin Hamlet and back, calling at the Roadside Waystation and Carne Village. It leaves each end of the line every two hours from ${clock(CO.DEPARTS[0])} to ${clock(CO.DEPARTS[CO.DEPARTS.length - 1])}. Branch coaches run every three hours out along the trails, from E-Rantel, Carne and Hollin, to places you have been to yourself; where no one coach goes all the way you change where the lines meet. A coach stands waiting at each stop from half an hour before the first call of the day until half an hour after the last; your horse goes tied behind it. Fares are by distance, per head. Robbers sometimes try it, more often on the wilder trails.${n ? ' It stops at the signpost on the road just below the stable.' : ''}</p>
      <p>You are at <b>${esc(CO.STOPS[from].name)}</b>. It is ${fmtClock(S.t)}. Your money: <b>${fmtCoins(S.coin)}</b>${heads > 1 ? ` · ${heads} of you` : ''}${S.horse ? (g.horseComes(from) ? ` · ${esc(S.horse.name)} goes tied behind the coach` : ` · ${esc(S.horse.name)} is tied up too far from the stop to come along`) : ''}</p>
      <div class="board">${dests.map((to) => {
        const c = CO.nextCoach(from, to, S.t, heads);
        const mins = Math.max(1, Math.round((c.arrive - c.depart) / 60));
        return `<div class="qcard"><b>To ${esc(CO.STOPS[to].name)}</b><small>next coach ${when(c.depart)} · ${mins} minutes${c.change.length ? `, changing at ${c.change.map(short).join(' and ')}` : ' on the road'} · arrives ${fmtClock(c.arrive)} · ${c.risk > 0 ? `robbers ${Math.max(1, Math.round(c.risk * 100))}% of the time` : 'no robbers on this road'}</small>
          <button class="btn primary" data-go="${to}" ${S.coin < c.fare ? 'disabled' : ''}>${c.depart - S.t > 60 ? 'Wait for it and ride' : 'Ride'} (${fmtCoins(c.fare)})</button></div>`;
      }).join('')}</div>
      ${unknown ? `<p class="muted">The Post's branch coaches run to ${unknown} more place${unknown === 1 ? '' : 's'} you have not been to. Go there once, on foot or on horseback, and the coach will take you there after.</p>` : ''}
      <h3>Departures from here</h3>${CO.timetable(from).filter((t) => CO.served(S, t.toward)).map((t) => {
        const L = CO.LINES[t.line], via = t.line === 'post' ? (t.toward === 'hollin' ? CO.ORDER : [...CO.ORDER].reverse()) : null;
        const calls = via ? via.slice(via.indexOf(from) + 1) : [t.toward];
        return `<p><b>To ${short(t.toward)}</b> <small class="muted">(${esc(L.name)}${calls.length > 1 ? `, calling at ${calls.slice(0, -1).map(short).join(', ')}` : ''})</small><br><small>${t.times.map(clock).join(' · ')}</small></p>`;
      }).join('')}
      <div class="row">${n ? '<button class="btn" data-back>Back</button>' : ''}<button class="btn" data-close>Done</button></div>`;
    const m = this.open('wide', html, { onClose: () => { if (g.mode === 'dialogue' || g.mode === 'menu') g.mode = 'explore'; if (n) g.endTalk(); } });
    this.bind(m, '[data-go]', (d) => { const err = g.coachRide(from, d.go); if (err) { this.toast(err); this.openCoach(opts); } });
    this.bind(m, '[data-back]', () => this.openStable({ n }));
  }
  openRest(bed, o = {}) {
    const g = this.g, S = g.S;
    if (g.mode !== 'explore') return;
    if (S.coop) return this.openRestCoop(bed, o);
    const h = hourOf(S.t);
    const untilMorning = ((h < 6 ? 6 - h : 30 - h));
    const roll = CH.invCount(S.inv, 'bedroll') > 0;
    const place = g.placeAt();
    const canSleep = bed || roll;
    const m = this.open('small', `<h2>${bed ? 'Bed' : 'Rest'}</h2><p>${fmtDate(S.t)}, ${fmtClock(S.t)}. ${bed ? 'A proper bed: full recovery after 6+ hours of sleep.' : roll ? 'You can sleep in your bedroll. Monsters may find you outside settlements.' : 'Without a bed or bedroll you can only wait and doze; recovery is slow.'}</p>
      ${DF.diffId(S) !== 'normal' && g.partyChars().some((c) => c.injured) ? `<p class="muted">${esc(DF.diffName(S))}: ${esc(DF.healText(S))}</p>` : ''}
      <div class="col">
        <button class="btn" data-w="1">Wait 1 hour</button><button class="btn" data-w="3">Wait 3 hours</button>
        ${canSleep ? `<button class="btn primary" data-s="${untilMorning.toFixed(2)}">Sleep until morning (${Math.round(untilMorning)} h)</button><button class="btn" data-s="8">Sleep 8 hours</button>` : ''}
      </div><div class="row"><button class="btn" data-close>Cancel</button></div>`);
    const go = (hrs, sleep) => {
      this.close(true);
      const ok = g.rest(hrs, sleep, bed ? 'bed' : place ? 'town' : 'outdoors');
      this.toast(`${ok ? '' : 'Interrupted! '}It is now ${fmtClock(S.t)}, ${fmtDate(S.t)}.`, 4000);
    };
    this.bind(m, '[data-w]', (d) => go(+d.w, false));
    this.bind(m, '[data-s]', (d) => go(+d.s, true));
  }
  // Local rest still happens at once. Advancing the shared clock requires everyone online to agree.
  // A full rest requires a bed of yours (your house, your guild's base or that of the guild you are in, your land, a room you
  // paid for), at your lair or the lair you serve in (game/coopguild.js), or in your own bedroll (out in the wild,
  // monsters may find you as you lie down). Anywhere else you lie down and sleep as the clock runs, a little better
  // than awake, and get up when you like.
  openRestCoop(bed, o) {
    const g = this.g, S = g.S;
    if (g.dozing) { g.wake(); return; }
    const roll = CH.invCount(S.inv, 'bedroll') > 0, place = g.placeAt(), lair = g.restAtLair?.();
    const own = (bed && o.own !== false) || !!lair, full = own || roll;
    const where = own ? 'bed' : place ? 'town' : 'outdoors';
    const how = lair && !(bed && o.own !== false) ? `${esc(lair)} is ${LR.holds(S) ? 'your lair' : 'the lair you serve in'}: a full rest, at once.` : own ? 'A bed of yours: a full rest, at once.'
      : roll ? `You can sleep in your bedroll: a full rest, at once.${where === 'outdoors' ? ' Out here, monsters may find you as you lie down.' : ''}`
      : `${bed ? 'This bed is not yours: you' : 'With no bed of yours and no bedroll, you'} can lie down and sleep as the hours go by, getting back a little more than awake, and get up whenever you like. (A full rest needs a room you paid for, a bed of your own, or a bedroll: general stores and inns sell them.)`;
    const m = this.open('small', `<h2>${bed ? 'Bed' : 'Rest'}</h2><p>${fmtDate(S.t)}, ${fmtClock(S.t)}. ${how}</p>
      <p class="muted">${g.coop.online ? 'Everyone online must agree to skip time. You sleep where you are.' : 'Resting alone leaves the shared clock unchanged.'}</p>
      ${DF.diffId(S) !== 'normal' && g.partyChars().some((c) => c.injured) ? `<p class="muted">${esc(DF.diffName(S))}: ${esc(DF.healText(S))}</p>` : ''}
      <div class="col">
        ${g.coop.online ? '<button class="btn primary" data-sleep-all>Sleep together · skip 8 hours</button>' : ''}
        ${full ? '<button class="btn" data-s>Full rest without skipping time</button>' : ''}
        <button class="btn${full ? '' : ' primary'}" data-d>Lie down and sleep here</button>
      </div><div class="row"><button class="btn" data-close>Cancel</button></div>`);
    // (in a bed or not: on Hard and Insane only a night in a real bed mends a wound, rpg/difficulty.js)
    this.bind(m, '[data-sleep-all]', () => { this.close(true); g.sleepBed = !!bed || !!lair; g.coop.sleep.request(full); });
    this.bind(m, '[data-s]', () => {
      this.close(true);
      const ok = g.rest(8, true, where);
      this.toast(ok ? 'You wake rested.' : 'Interrupted! You are up before you have rested.', 4000);
    });
    this.bind(m, '[data-d]', () => { this.close(true); const err = g.doze(!!bed); if (err) this.toast(err); });
  }
}
installCoopUI(UI); // the co-op screens (ui/coopui.js)
if (OVERHAUL) NC.installMoved(UI); // a save changed over to the class tree (ui/newcreate.js)
if (OVERHAUL) installMentorPage(UI); // who teaches (ui/mentorpage.js)
installMenuHub(UI); // the menu as pictures, and Back (ui/menuhub.js)
// A mentor's test (ui/trials/), fetched when the first one begins. o: { id, tier, cls, npc, done(res), left() }
UI.prototype.openMentorTest = async function (o) {
  try { const { TrialFrame } = await import('./trials/frame.js'); this.trial = new TrialFrame(this, o); return this.trial; } catch (e) { console.error(e); if (this.g.mode === 'trial') this.g.mode = 'explore'; this.toast('The test could not be loaded. Check your connection and speak to them again.'); }
};
installCharSheet(UI); // the Character page as bars and boxes (ui/charsheet.js)
void MONSTERS; void fmtDuration; void isNight; void HOUR; void DAY;
