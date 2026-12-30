import {spawnGreyrat,research} from '../sim/greyrat.js';
import * as LS from './localsave.js';
import { member as worldMember } from './worldresume.js';
import { canPursue, huntDue } from './pursuit.js';
// The game: owns the state, the world, the clock and the simulation, and connects them to the
// renderer, entities, battles and UI.
import { startingKit, startingArms, armKind, guestKit } from '../data/kits.js';
import { World } from '../world/world.js';
import { Renderer, THREE } from '../render/renderer.js';
import { humanoid, animate, playAction, disposeModel, setDetailedPeople, detailedPeople, setVividColours } from '../render/models.js';
import { VFX } from '../render/vfx.js';
import { WARP, warpShape, warpOutFx, warpInFx, WARP_OUT, WARP_GAP, WARP_IN } from '../render/warp.js';
import { Input } from './input.js';
import { moveBody, stride, bodyFits } from './physics.js';
import { fitGel } from './gelfit.js';
import { worldLook, Entities, modelForChar, lookForChar, GUARD_ROLES, GUARD_RANGE } from './entities.js';
import { outAsDragon, canWearDragon, DRAGON_PACE } from '../rpg/wyrmform.js';
import { BattleView } from './battleview.js';
import { NoticeView } from './noticeview.js';
import { BrawlView } from './brawlview.js';
import { Battle, unitFromChar, unitFromMonster, makeNeutral, gridFromWorld, connectGrid, xpShare, countNames, fightUnseen } from '../rpg/combat.js';
import { refitCarried } from '../rpg/tombarts.js';
import * as CH from '../rpg/character.js';
import { monsterAllyUnit } from '../rpg/monsterally.js';
import { ITEMS, RECIPES, isEquip, canRune, rootOf } from '../data/items.js';
import * as FG from '../rpg/forge.js';
import * as AG from '../rpg/autogear.js';
import * as AF from '../data/affixes.js';
import { CALORIC_ASKS, exchangeable, EXCHANGE_RATE } from '../data/canon_items.js';
import { FOLK, BAR_TALK, NAZ_FOLK } from '../data/nazarick_folk.js';
import { RACES, ORIGINS } from '../data/races.js';
import { CLASSES } from '../data/classes.js';
import { ABILITIES } from '../data/abilities.js';
import { MONSTERS, rollLoot, monsterXP as monsterXPOf } from '../data/monsters.js';
import { buildRoster, remember, scheduleFor, GOODWILL, ROLE_INFO } from '../sim/npcs.js';
import * as SOC from '../sim/society.js';
import * as Q from '../sim/quests.js';
import * as KT from '../sim/contracts.js';
import * as DU from '../sim/dues.js';
import { runDirector, resolveEvent, outcome, dueSoon, clemInStory, FORESIGHT, GAZEF_HOME, EVENT_BY_ID } from '../sim/director.js';
import { Live } from './live.js';
import { SCAR as TOB_SCAR } from '../sim/tobscar.js';
import { STORY_RECRUITS } from '../data/story_recruits.js';
import { ordersStarting } from '../data/named_days.js';
import { DAY, HOUR, MIN, START_TIME, dayOf, hourOf, weatherAt, isDaylight, isNight, fmtDate, fmtClock, fmtDay } from '../sim/time.js';
import { PLACES, regionName, settlementAt, katzeMask, forestMask, WORLD, heightAt, restY } from '../world/geo.js';
import { BLOCKS, B } from '../data/blocks.js';
import { RNG, clamp, fmtCoins, uid, hashStr } from '../core/math.js';
import { Scenes } from './scenes.js';
import { buildDialogue } from './dialogue.js';
import * as CR from '../rpg/creation.js';
import * as GO from '../rpg/goals.js';
import { upcoming } from '../sim/director.js';
import { Sound } from '../audio/sound.js';
import { areaCue, UNDEAD } from '../audio/score.js';
import * as CAR from '../rpg/careers.js';
import { Convoy, pushOutOf } from './convoy.js';
import { CoachRide, coachTrip } from './coachride.js';
import { LoneWagon, ParkedWagon } from './lonewagon.js';
import { TombVisit, GATE_FLOORS, floorTitle, floorOpen } from './tomb.js';
import { loanDue, FLOOR_DEFS, FLOOR_ORDER, mayVisit } from './floor.js';
import { BerkanaVisit, SPOT as BERK_SPOT } from './berkana.js';
import { CourtAudience } from './court.js';
import { CapitalRiot } from './riot.js';
import * as CT from '../rpg/court.js';
import { SPOTS as TOMB_SPOTS } from '../world/tomb.js';
import * as NZ from '../rpg/nazarick.js';
import * as TRY from '../rpg/treasury.js';
import * as WARD from '../rpg/wards.js';
import * as LAW from '../rpg/law.js';
import * as INV from '../rpg/invasion.js';
import * as TR from '../rpg/travel.js';
import * as GB from '../rpg/guildbase.js';
import * as OWN from '../rpg/owned.js';
import { BASE_HOUSES, buildPlan, erZone } from '../world/structures.js';
import { REGIONS } from '../data/regions.js';
import { cityGenerator } from '../world/cities.js';
import { LongRoadGenerator, roadName, roadSecondsPerPace, roadPoint } from '../world/longroad.js';
import { buildCityRoster, BLUE_ROSE, northSettle } from '../sim/cityfolk.js';
import * as TU from '../sim/teamup.js';
import * as CM from '../sim/commission.js';
import { spawnRimuru, rimuruHour, absorb, synthesize, appearance, bond } from '../sim/rimuru.js';
import { meetRudeus } from '../cine/scenes/quagmire.js';
import { meetRimuru } from '../cine/scenes/predator.js';
import { meetGuest } from '../cine/scenes/flowers.js';
import { spawnFrieren, travelHour, upgradeFrieren, rebuildFrieren, available as guestCacheAvailable } from '../sim/frieren.js';
import { takeToRoad, backOnRoad, roamHour, roams } from '../sim/roamers.js';
import { spawnTrapTrick, trickHour, catTrapTrick, ownTrapTrick } from '../sim/traptrick.js';
import { guestMove, infinityRoad } from '../rpg/guests.js';
import { TTLand, loadTT } from './ttland.js';
import { TTGenerator, TT_TRAIL, TT_PLACES } from '../world/thistlewick.js';
import { Auras, auraOptions } from '../render/auras.js';
import { WeaponFx, weaponFxOptions } from '../render/weaponfx.js';
import { Stands } from '../render/stands.js';
import { ViewStones } from './viewstones.js';
import { SiteProps } from './siteprops.js';
import { battleFxOptions } from './battlecine.js';
import { ttFx } from '../render/ttprops.js';
import { TTNight } from './ttnight.js';
import * as HU from './hunter.js';
import { spawnHellsing, HS_ID, HS_OUT, pendantOn } from '../sim/hellsing.js';
import { spawnSorcerer, outFlag, pairUp, rivalErr } from '../sim/jujutsu.js';
import { PLAYABLE, playsAs, markPlayed, clearPlayed, shapeOf, comesBy, stays } from '../sim/asguest.js';
import { whoIs, isPlayed } from '../data/follows.js';
import { meetSorcerers, rivalTick } from './rivals.js';
import { Banter } from './banter.js';
import { meetHellsing } from '../cine/scenes/hunter.js';
import { SIG_OPTS } from '../render/signature.js';
import { BODY_OPTS } from '../render/evolve.js';
import { estimate } from '../rpg/presence.js';
import * as TH from '../rpg/threat.js';
import * as DF from '../rpg/difficulty.js';
import * as RV from '../rpg/rivals.js';
import * as SM from '../rpg/smithing.js';
import * as TL from '../rpg/tailor.js';
import * as BB from '../rpg/barber.js';
import * as CRW from '../rpg/crowd.js';
import * as FAM from '../rpg/family.js';
import * as LIFE from '../rpg/lifespan.js';
import * as HR from '../rpg/horses.js';
import * as CO from '../rpg/coach.js';
import * as WAR from '../rpg/war.js';
import { wagonModel } from '../render/wagon.js';
import { packSave, metaFor } from './saveio.js';
import { Cloud, SLOTS, newVer } from './account.js';
import * as OW from './owed.js';
import * as PER from '../data/personality.js';
import * as TRE from '../data/treasure.js';
import { LAND_CHEST_LIST, landChestKey } from '../data/landchests.js';
import { OVERHAUL, PREVIEW } from '../data/overhaul.js';
import * as MOV from '../rpg/moveover.js';
import { WAS } from '../data/tree.js';
import * as MT from './mentortalk.js';
import * as MIND from './mindcontrol.js';
import * as MIS from './tombmission.js';
import { BOUT } from '../data/tomb_missions.js';
import { Signs } from './signs.js';
import * as HG from '../rpg/homegear.js';
import { brainJoins } from '../sim/mentorhomes.js';
import { setStock } from '../data/setplace.js';
import * as H from '../sim/hunting.js';
import { Coop } from './coop.js';
import { ProvingWorlds, rosterOf, pickChars } from './pground.js';
import { trialPool } from './trialpool.js';
import { WorldTeams } from './wteams.js';
import * as CS from './coopsync.js';
import { questTargets } from '../ui/minimap.js';
import * as ARN from '../rpg/arena.js';
import * as EST from '../rpg/estate.js';
import * as TEN from '../rpg/tenants.js';
import * as SAV from '../sim/savior.js';
import * as MS from '../rpg/milestones.js';
import * as LR from '../rpg/lair.js';
import * as NEED from '../rpg/needs.js';
import { jobNow } from '../rpg/needs.js';
import * as MV from '../sim/monsterview.js';
import { bondOf } from '../sim/mine.js';
import { EstateGenerator, lotRect, guardPosts } from '../world/estate.js';
import { FpsMeter } from '../ui/fps.js';
// the data-driven cinematic and world-event engine (js/cine; docs/CINEMATICS.md) and the scenes it ships with
import { CineWorld, spotsOf } from '../cine/world.js';
import * as CHR from '../sim/chronicle.js';
import { CinemaPlayer } from '../cine/player.js';
import { Stage, installDevAPI } from '../cine/stage.js';
import '../cine/scenes/demo.js';
import '../cine/scenes/shalltear.js';
import { guardianTalk } from './guardtalk.js';
import { KEEPER_SITES } from '../data/bosses.js';
import { whoOf as keptWho, othersKept as keptOthers, openKept } from './coopkeep.js';

const SAVE_PREFIX = PREVIEW ? 'overlord_nw_preview_' : 'overlord_nw_save_'; // (data/overhaul.js: the preview never touches a real save)
// what Nfirea Bareare pays the Swords of Darkness for his herb trip (this game's figure; the story gives none here)
const SWORDS_FEE = 1500;
// A co-op player back in the world: at most this many of the day turns they missed are run for what they own (ownCatchUp)
export const OWN_CATCHUP_MAX = 30;
// How people in town come to see what you are (Game.exposureCheck): the stare that sets them shouting, and how
// much of it fades each second
const STARE_AT = 2.5, STARE_FADE = 0.1;
// What it takes to keep Foresight off the noble's tomb job (more than he pays them), and to pay for Gondo
// Firebeard's rune research: both this game's numbers
const FORESIGHT_FEE = 15000;
const RUNE_FUND = 5000;
const CHEST_LOOT = {
  home: { pool: ['bread', 'ale', 'clothes', 'cloth', 'potion_minor', 'antidote', 'rations'], n: [0, 2], coin: [0, 30] },
  wild: { pool: ['iron_ore', 'potion_minor', 'gemstone', 'scroll_magic_arrow', 'rations'], n: [1, 3], coin: [10, 120] },
  goblin_cache: { pool: ['goblin_ear', 'potion_minor', 'iron_ore', 'rations', 'wolf_pelt', 'gemstone'], n: [2, 4], coin: [40, 160] },
  bandit_cache: { pool: ['potion_healing', 'rations', 'ale', 'dagger_steel', 'leather_armor', 'gemstone', 'smoke_pellet'], n: [3, 5], coin: [200, 600] },
  brain_chest: { always: ['katana_brain'], pool: ['potion_healing', 'gemstone', 'potion_greater'], n: [1, 3], coin: [800, 2000] },
  mine_cache: { always: ['pickaxe'], pool: ['iron_ore', 'mithril_ore', 'lantern', 'potion_minor', 'iron_ingot'], n: [3, 6], coin: [30, 150] },
  crypt_hoard: { pool: ['gemstone', 'potion_greater', 'lich_dust', 'mana_potion', 'scroll_fireball', 'ring_protection', 'tome_fear', 'codex_unmaking', 'codex_rebirth', 'die_renewal', 'seal_choice', 'mirror_remaking'], n: [3, 6], coin: [1500, 4000] },
};
// The named gear in the dungeon hoards, the chests left in the wild (tc_<id>), and what burglars find in each kind
// of building (data/treasure.js).
for (const [k, g] of Object.entries(TRE.CACHE_GEAR)) { const L = CHEST_LOOT[k]; L.always = [...(L.always || []), ...g.always]; L.pool = [...L.pool, ...g.pool]; }
for (const L of Object.values(CHEST_LOOT)) L.pool = L.pool.filter((id) => !ITEMS[id]?.gone); // (data/items.js GONE)
for (const c of [...TRE.WORLD_CHESTS, ...LAND_CHEST_LIST]) CHEST_LOOT['tc_' + c.id] = { always: c.always, pool: [], n: [0, 0], coin: c.coin };
const WORLD_CHEST = Object.fromEntries([...TRE.WORLD_CHESTS, ...LAND_CHEST_LIST].map((c) => ['tc_' + c.id, c])); // (and the other lands': data/landchests.js)
// where a chest left in the wild stands (world/geo.js restY), the key its state is kept under (S.chests)
const wildChestKey = (c) => (c.land ? landChestKey(c) : `${c.x},${restY(c.x, c.z)},${c.z}`);
// Which chests are locked, and how well (1 simple, 2 fair, 3 good). kind: the building's kind, null for your own or
// one in the wild; loot: a cache's loot table; owned: someone lives there.
const LOCKED_KINDS = new Set(['shop', 'shopfront', 'inn', 'guild', 'hall', 'magic', 'smithy', 'apothecary', 'temple', 'den', 'manor', 'barracks', 'warehouse']);
export function chestLock(kind, loot, owned, rng) {
  if (WORLD_CHEST[loot]) return WORLD_CHEST[loot].lock || 0;
  if (loot === 'bandit_cache') return 2;
  if (loot === 'crypt_hoard') return 3;
  if (!kind || !owned) return 0;
  const shut = LOCKED_KINDS.has(kind) ? 0.85 : 0.6;
  if (rng.next() >= shut) return 0;
  return LOCKED_KINDS.has(kind) ? rng.int(1, 3) : rng.int(1, 2);
}
// One of Foresight met in Arwintar for the first time after the tomb job (their record made only now): where the story
// has left them. Lost in the Tomb, dead (but Arche, in an old save where you asked its master for her); on the job, or on one of yours,
// away until they are back (sim/director.js workers_leave, workers_raid, workers_back).
export function settleForesight(S, id, n) {
  const F = S.flags;
  if (F['foresight.lost'] && !(id === 'arche' && F['arche.spared'])) n.alive = false;
  else if ((F['foresight.gone'] || F['foresight.hired']) && !F['foresight.saved']) n.away = true;
}
// Breaking a lock open with main strength instead: no picks needed, but loud.
// What a won battle teaches one character: kills [{ base, lvl, first }] (base: before the level factor) paid by
// their own level L, ×(1 + 0.12 per level the foe is above them), 0.1 to 2.5. o.spar: a bout in the yard (×0.3);
// o.helpers: a team out with you that took its part, of o.n in your party. { xp, first } (first: the bonus for a
// kind never killed before, rpg/milestones.js FIRST_KILL).
export function battleXP(kills, L, o = {}) {
  let xp = 0, first = 0;
  for (const k of kills) {
    const got = Math.round(k.base * clamp(1 + (k.lvl - L) * 0.12, 0.1, 2.5));
    xp += got;
    if (k.first) first += Math.round(got * MS.FIRST_KILL);
  }
  if (o.spar) xp = Math.round(xp * 0.3); // a bout in the yard teaches something, not what a real fight would
  if (o.helpers) xp = Math.round(xp * (o.n || 1) / ((o.n || 1) + o.helpers));
  return { xp: xpShare(xp, o.n || 1), first };
}
// "+120 XP each", or each by name when it differs ([[name, xp]], the first one 'you').
export function xpEach(rows) {
  if (rows.length < 2 || rows.every(([, x]) => x === rows[0][1])) return `+${rows[0]?.[1] || 0} XP${rows.length > 1 ? ' each' : ''}`;
  return 'XP ' + rows.map(([n, x]) => `${n} +${x}`).join(', ');
}
export function forceChance(grade, str) { return clamp(0.15 + (str - 10) * 0.04 - (grade - 1) * 0.12, 0.05, 0.9); }
// Every try at forcing it strains the chest itself, and it can split, with what is inside it: likelier round a better
// lock (more iron to tear at), and likelier with every try (tries: how many came before; the wood is already split).
export function breakChance(grade, tries) { return clamp(0.08 + (grade - 1) * 0.04 + tries * 0.08, 0, 0.95); }
// One try, one roll: the hasp tears free (open), or the chest splits (smash), or the lock holds (the rest).
export function forceOdds(grade, str, tries) { const smash = breakChance(grade, tries); return { open: Math.min(forceChance(grade, str), 1 - smash), smash }; }
// Teammates take a turn at a lock too, picking or forcing on their own hands and strength: each gets this many tries
// at a chest (chest.tries, by companion) and then gives up on it for good. You never give up on one.
export const CHEST_TRIES = 3;
// The chance one try opens a lock of that grade.
export function lockChance(grade, skill, dex, thief) {
  return clamp(0.25 + skill * 0.006 + (dex - 10) * 0.03 + (thief ? 0.2 : 0) - (grade - 1) * 0.18, 0.05, 0.95);
}
const SETTINGS_KEY = 'overlord_nw_settings';
// The share of maximum MP each character gets back when a battle ends, won, lost or fled: a breath caught.
export const MP_AFTER_BATTLE = 0.15;
// how near where you stood your tied-up horse has to be to count as with you (game.js horseAlong): outside the house
// or shop you went into, not back in another village
const HORSE_WITH_YOU = 40;
// places with no name of their own on the HUD (world/geo.js regionName): stood near enough, you have been there
const CAVES = [...Object.keys(PLACES).filter((k) => PLACES[k].kind === 'cave'), 'nazarick', 'lake'];
const NEAR = { nazarick: 60, lake: 75 }; // the mound, and the Great Lake's shore (its middle is deep water)
// Asleep with no bed of your own in a co-op world (Game.doze): HP and MP back per game hour, against 3% and 5% awake
// (docs/ONLINE.md Time).
export const DOZE_RATE = [0.05, 0.07];
export const DEFAULT_SETTINGS = { ...Object.fromEntries([...auraOptions, ...weaponFxOptions, ...battleFxOptions].map(([key,,,value])=>[key,value])), graphics: 'quality', viewDistance: 4, pixelRatio: 1.25, timeScale: 20, encounters: true, spoilers: false, showLabels: true, filmLook: true, colours: 'vivid', uiSkin: 'nazarick', detailed: true, evolved: true, invertY: false, sens: 1, vol: 0.8, sfxVol: 0.9, ambVol: 0.7, musVol: 0.45, minimap: 'rotate', minimapZoom: 1, showFps: false };

// Storage can be missing or throw (private windows, blocked site data, sandboxed frames): never let that stop the game.
// Saves are kept packed, about a tenth of their size (game/localsave.js); set throws when there is no room.
const store = { get: LS.get, json: LS.json, set: LS.set, del: LS.del };

const AUTOSAVE_EVERY = 3 * 60000, AUTOSAVE_KEEP = 5 * 60000; // real milliseconds

// (the Tomb's own people, wherever they stand, are nobody to sound out for it: Game.nazSoundTalk)
const NZ_FOLK_IDS = new Set([...NAZ_FOLK.map((f) => f.id), 'ainz', 'momon', 'nabe', 'narberal', 'sebas', 'solution', 'entoma', 'yuri', 'shizu', 'lupusregina']);
const NORTH_RIDE = 2 * DAY; // Elmsport to the north of the Holy Kingdom, or back, up the coast road (game.js enterNorth)
const FLAG_AREAS = { carne: [470, 440, 70], hollin: [330, 432, 50], erantel: [745, 700, 140], nazarick: [240, 600, 70], hideout: [872, 318, 50], lizardmen: [235, 200, 50], katze: [790, 878, 50], savior: [858, 978, 72], cemetery: [660, 680, 40], tob: [TOB_SCAR.x, TOB_SCAR.z, TOB_SCAR.r + 8] };

export function bloom(world, pos, radius=3) {
  const yellow=[], red=[];
  for (let dx=-3; dx<=3; dx++) for (let dz=-3; dz<=3; dz++) {
    if (dx*dx+dz*dz > radius*radius+1 || !(dx || dz)) continue;
    const x=Math.floor(pos.x)+dx, z=Math.floor(pos.z)+dz;
    for (let y=Math.floor(pos.y)+1; y>=Math.floor(pos.y)-1; y--) {
      if (world.getBlock(x,y-1,z)!==B.GRASS || world.getBlock(x,y,z)!==B.AIR) continue;
      ((x+z)%3 ? yellow : red).push([x,y,z]);
      break;
    }
  }
  world.setMany(yellow,B.FLOWER_YELLOW);
  world.setMany(red,B.FLOWER_RED);
  return yellow.length+red.length;
}

// The Seventh Floor, lit red from below by its river: the rock, the people, the light from one side, the far dark (render/renderer.js updateEnv under)
const LAVA_LIGHT = { rock: [2.7, 1.35, 0.95], body: [1.05, 0.76, 0.64], sun: [0.8, 0.42, 0.24], far: [0.12, 0.036, 0.016], torch: 1.7 };
export class Game {
  constructor(canvas) {
    CH.setPurse(() => this.S?.coin || 0); // the Frost Dragon's hoard is the party's purse (data/unique.js)
    this.canvas = canvas;
    // saves an earlier version's self-playing demo left on this device: never shown now, so let them go
    try { for (const k of Object.keys(localStorage)) if (k.startsWith('overlord_nw_demo_')) localStorage.removeItem(k); } catch { /* no storage */ }
    // saves written before they were packed: packed now, which gives back most of the browser's room (game/localsave.js)
    LS.packAll();
    this.settings = { ...DEFAULT_SETTINGS, ...(store.json(SETTINGS_KEY) || {}) };
    // Aura style Flame became the default (the owner asked for subtler, more fire-like auras): a Dynamic saved before
    // then is moved to it once; choosing Dynamic again in Settings keeps it
    if (!this.settings.auraFlame) { if (this.settings.auraStyle === 'Dynamic') this.settings.auraStyle = 'Flame'; this.settings.auraFlame = 1; }
    setDetailedPeople(this.settings.detailed !== false);
    setVividColours(this.settings.colours !== 'legacy'); // Settings → Colours: Vivid, or Legacy colours (render/vox.js LOOK)
    this.applySkin();
    SIG_OPTS.own = this.settings.weaponModels !== 'Plain';
    BODY_OPTS.on = this.settings.evolved !== false; // Settings → Evolved bodies (render/evolve.js)
    this.r = new Renderer(canvas, this.settings);
    this.input = new Input(canvas);
    this.mode = 'title';
    this.camera = { yaw: Math.PI, pitch: 0.35, dist: 5.5 };
    this.player = { body: { pos: { x: 470, y: 30, z: 470 }, vel: { x: 0, y: 0, z: 0 }, onGround: false }, yaw: 0, model: null, state: 'idle' };
    this.world = new World({});
    this.city = null; // {region, gen} while you walk a foreign city (enterCity), or the inside of the Tomb (enterTomb: tomb: true)
    this.tomb = null; // what is happening to you inside the Tomb (game/tomb.js TombVisit)
    this.court = null; // an audience at court in the city you walk (game/court.js CourtAudience)
    this.riot = new CapitalRiot(this); // the night Jaldabaoth came to the royal capital, while you are there (game/riot.js)
    this.auras = new Auras();
    this.weaponFx = new WeaponFx();
    this.views = new ViewStones(this); // the see-through previews of other lands (game/viewstones.js)
    this.siteProps = new SiteProps(this); // what some guardians have about them at their sites (game/siteprops.js)
    this.stands = new Stands(this); // the crowds of the arenas (render/stands.js)
    this.entities = new Entities(this);
    this.battleView = new BattleView(this);
    this.noticeView = new NoticeView(this);
    this.brawlView = new BrawlView(this); // fights you watch (game/brawl.js)
    this.scenes = new Scenes(this);
    this.live = new Live(this); // the story's events played out where they happen (game/live.js)
    this.cineWorld = new CineWorld(this); // world events on the calendar (js/cine/world.js)
    this.stageView = new Stage(this); // the cinematic test stage (js/cine/stage.js), while it is open also this.stage
    installDevAPI(this); // window.OverlordCine
    this.S = null;
    this.simAcc = 0;
    this.last = performance.now();
    this.titleT = 0;
    this.notices = [];
    this.sound = new Sound(this.settings);
    this.banter = new Banter(this); // Gojo and Sukuna, to each other, as they walk (game/banter.js)
    this.ttNight = new TTNight(this); // Trap Trick by night (game/ttnight.js)
    if (typeof window !== 'undefined') this.sound.attach(window);
    this.cloud = new Cloud(store, { devicePrefix: SAVE_PREFIX }); // your account, when you sign in to one (game/account.js)
    this.coop = new Coop(this); // a co-op world, online with others (game/coop.js)
    this.pg = new ProvingWorlds(this); // the Proving Ground across worlds: the ladder and the trading post (game/pground.js)
    this.wteams = new WorldTeams(this); // the ladder's made-up teams out in the world (game/wteams.js)
  }
  // Where this device keeps the saves you see: your account's (a copy of what is online), or the device's own.
  savePrefix() { return this.cloud?.prefix() || SAVE_PREFIX; }
  get cloudSync() { return this.cloud; }
  sfx(name, o) { this.sound?.play(name, o); }
  setUI(ui) {
    this.ui = ui;
    // the house's trial bouts (the odds on a tournament's other matches and the wager card, and those matches
    // themselves) fought by workers, so putting a name down never freezes the game (rpg/arena.js setTrialRunner);
    // the arena's window is drawn again, quietly, as they come back
    const run = trialPool(2);
    if (run) { let t = 0; ARN.setTrialRunner(run, () => { clearTimeout(t); t = setTimeout(() => this.ui?.refreshArena?.(), 350); }); }
  }
  saveSettings() { try { store.set(SETTINGS_KEY, JSON.stringify(this.settings)); } catch { this.ui?.toast('Settings apply now but cannot be stored in this browser.'); } this.r.settings = this.settings; if (this.S) this.S.settings = this.settings; }

  // ------------------------------------------------------------------ lifecycle
  start() {
    const loop = (ts) => {
      // (never below 0: a frame's time stamp can come before the moment the game was made, and a step back in time
      // runs the physics backwards, through the floor)
      const dt = Math.max(0, Math.min(0.05, (ts - this.last) / 1000));
      this.frameDt = Math.max(0, (ts - this.last) / 1000); // (as long as it really was: a fight's clock keeps up with it, game/battleview.js)
      this.last = ts;
      const t0 = performance.now();
      try { this.update(dt); } catch (e) { console.error(e); this.ui?.error?.(e); }
      this.input.endFrame();
      try { (this.fps ||= new FpsMeter(() => this.settings)).frame(ts, performance.now() - t0); } catch (e) { console.error(e); }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  update(dt) {
    if (this.S) GOODWILL.mul = PER.warmth(this.partyChars()); // a charming companion warms people to you (sim/npcs.remember)
    this.input.moveEnabled = this.mode !== 'battle' && this.mode !== 'create' && this.mode !== 'trial'; // in battle every tap picks a tile, and in creation every drag turns the figure, so no walking joystick
    if (this.mode === 'title' || this.mode === 'create') this.updateTitle(dt);
    else if (this.mode === 'cutscene') this.updateCutscene(dt);
    else if (this.mode === 'cinema') this.updateCinema(dt);
    else if (this.mode === 'stage') this.stage?.update(dt);
    else if (this.mode === 'trial') this.ui.trial?.update(dt); // a mentor's test (ui/trials/frame.js)
    else if (this.mode === 'battle') {
      this.keepWorldHidden(); if (this.battle?.meta?.spectate?.you === 'sit') animate(this.player.model, dt, 'sit');
      this.battleView.update(dt); this.r.updateChunks(this.world, this.player.body.pos.x, this.player.body.pos.z, 4); this.envUpdate(dt);
      // in a co-op world the clock goes on through your battles (what the hours bring waits until it is over)
      if (this.S?.coop) this.advanceTime(dt * this.coopScale(), { realtime: true, noTick: true });
    }
    else if (this.mode === 'explore' || this.mode === 'dialogue' || this.mode === 'menu' || this.mode === 'scene' || this.mode === 'dead' || this.mode === 'down') {
      this.updateExplore(dt);
      if (this.world?.regrow?.length) this.growTrees(dt); // felled trees growing back (world.js growBack)
    }
    if (this.S && this.mode !== 'title' && this.mode !== 'create') this.riot?.update(dt);
    if (this.coop?.online) this.coop.update(dt);
    else if (this.S?.coop?.off && this.mode !== 'title') this.coop?.tickOffline(); // (a world of yours played offline: online again when it can be)
    // (nor for a scene played around you)
    if (this.S?.coop && (this.mode === 'rally' || this.mode === 'cutscene' || this.mode === 'cinema' || this.mode === 'trial')) this.advanceTime(dt * this.coopScale(), { realtime: true, noTick: true });
    this.views?.update(dt); // the previews of other lands, over their stones
    this.siteProps?.update(dt);
    this.stands.update(dt); // the crowd round an arena's sand (render/stands.js)
    this.auras.update(this, dt);
    this.weaponFx.update(this, dt);
    ttFx.step(dt); // Trap Trick's cards in the air (render/ttprops.js)
    if (this.warping && !['explore', 'menu', 'dialogue', 'scene'].includes(this.mode)) this.warpEnd(); // (a fight or a scene took over)
    if (this.wvfx) { this.wvfxT = (this.wvfxT || 0) + dt; this.wvfx.update(dt, this.wvfxT); }
    if (this.mode === 'trial' && this.ui.trial) this.ui.trial.draw(); // (a place of its own)
    else { this.r.update(dt, performance.now() / 1000, this.r.camera.position); this.r.render(); }
    this.noticeView.update();
    this.banter.update(dt);
    this.brawlView.update(dt);
    this.ui?.frame?.(dt);
    this.sndAcc = (this.sndAcc || 0) + dt;
    if (this.sound?.ctx && this.sndAcc >= 0.25) { this.sound.update(this.sndAcc, this.soundCtx()); this.sndAcc = 0; }
  }
  // what the ambience and music should follow
  soundCtx() {
    const S = this.S;
    if (!S || this.mode === 'title' || this.mode === 'create') return { scene: 'title', hour: 12, rain: 0 };
    const clip = this.mode === 'stage' ? this.stage?.P : this.cinema;
    const cinematic = clip?.c.id, event = clip?.o.eventId;
    const phase = clip?.c.seqs.findLast((q) => q.t0 <= clip.T)?.id;
    const starring = clip ? [].concat(clip.shot?.on || []).map((key) => clip.actors[key]?.name).filter(Boolean) : [];
    if (this.mode === 'stage') return { scene: 'world', mood: clip?.mood, cinematic, phase, characters: starring, outdoors: true, under: false, hour: 12, rain: 0, town: false, alt: 30 };
    const pos = this.player.body.pos, w = this.weather || {};
    const x = Math.floor(pos.x), y = Math.floor(pos.y), z = Math.floor(pos.z);
    const ins = this.interior();
    // a natural ceiling of earth or stone (not leaves or a roof) means a cave or crypt
    let under = false;
    if (!ins) for (let dy = 2; dy < 14 && !under; dy++) { const b = this.world.getBlock(x, y + dy, z); if (b === B.STONE || b === B.DIRT || b === B.GRASS || b === B.DARKSTONE || b === B.MARBLE || b === B.COBBLE) under = true; }
    const dn = this.city ? 1e9 : Math.hypot(pos.x - PLACES.nazarick.x, pos.z - PLACES.nazarick.z);
    const battle = this.mode === 'battle';
    const foeNames = battle ? this.battle?.units.filter((u) => u.side === 'enemy' && u.alive).flatMap((u) => [u.name, u.mid].filter(Boolean)) || [] : [];
    const talking = this.mode === 'dialogue' && this.talkingEnt?.npcId;
    const place = this.placeAt(x, z);
    const characters = [...starring, ...foeNames];
    if (talking) characters.unshift(talking, S.npcs[talking]?.name || talking);
    const locations = [place, this.city?.region, this.placeName()].filter(Boolean);
    return { cinematic, event, phase, characters, locations, battleTitle: battle ? this.battle?.title : null, battleKind: battle ? this.battleKind() : null, foeIds: foeNames,
      areaCue: areaCue({ region: this.city?.region, name: this.placeName(), place }),
      scene: 'world', mood: this.cine?.mood || this.cinema?.mood, outdoors: !ins && !under, under, hour: hourOf(S.t), rain: w.rain || 0, storm: (w.rain || 0) > 0.75, town: !!place, nazarick: dn < 60, alt: pos.y, battle, boss: battle && !!this.battle?.units.some((u) => u.boss && u.alive && u.side === 'enemy') };
  }
  // What kind of fight this is, for the music (audio/score.js pickCue): the arena, the war, the Tomb, a story fight
  // (a named foe, a duel, an event's battle), a fight with the dead, or any other.
  battleKind() {
    const b = this.battle, m = b?.meta || {};
    if (!b) return null;
    if (m.arena) return 'arena';
    if (m.war || b.war) return 'war';
    if (m.nazarick || m.tomb || m.workers || m.deep || this.tomb || this.city?.region === 'nazarick') return 'tomb';
    const foes = b.units.filter((u) => u.side === 'enemy');
    if (m.duel || m.riot || m.berkana || m.felon || this.cine || this.cinema || foes.some((u) => MONSTERS[u.mid]?.unique)) return 'story';
    const dead = foes.filter((u) => u.tags?.includes('undead') || UNDEAD.test(u.mid || '')).length;
    if (foes.length && dead * 2 >= foes.length) return 'undead';
    return 'field';
  }
  updateTitle(dt) {
    if (this.mode === 'create' && this.preview) {
      const cam = this.r.camera, at = this.preview.position;
      this.preview.rotation.y = this.previewYaw || 0;
      animate(this.preview, dt, 'idle');
      // close enough to see faces and gear (the detailed people are worth looking at)
      const h = this.preview.userData.height || 1.8, k = Math.max(1, h / 1.8);
      if (window.innerWidth > 700) { cam.position.set(at.x - 0.8 * k, at.y + h * 0.78, at.z + 2.7 * k); cam.lookAt(at.x - 0.8 * k, at.y + h * 0.55, at.z); }
      else { cam.position.set(at.x, at.y + h * 0.75, at.z + 4.8 * k); cam.lookAt(at.x, at.y - 0.72 * k, at.z); }
      // (a phone on its side: the panel takes two thirds of it, so the picture is moved over until the figure stands in what is left)
      const W = window.innerWidth, H = window.innerHeight, over = W > 700 && W < 1000 ? (532 + W) / 2 - W * (0.5 + 0.8 / 5.4 / (Math.tan(cam.fov * Math.PI / 360) * W / H)) : 0;
      if (over > 0) cam.setViewOffset(W, H, -over, 0, W, H); else if (cam.view?.enabled) cam.clearViewOffset();
      this.r.updateEnv(10.5, { rain: 0, cloud: 0.2, fog: 0 }, {});
      this.r.updateChunks(this.world, at.x, at.z, 6);
      return;
    }
    this.titleT += dt * 0.04;
    const c = { x: 745, z: 700 };
    const a = this.titleT;
    const cam = this.r.camera;
    cam.position.set(c.x + Math.sin(a) * 150, 62, c.z + Math.cos(a) * 150);
    cam.lookAt(c.x, 30, c.z);
    this.r.updateEnv(18.6, { rain: 0, cloud: 0.3, fog: 0.1 }, {});
    this.r.setCutaway(null);
    this.r.updateChunks(this.world, c.x + Math.sin(a) * 60, c.z + Math.cos(a) * 60, 5);
    this.r.setPlayerLight(cam.position, 0);
  }

  // c: somebody drawn in their own likeness (a guest played as: ui/newcreate.js) instead of a look
  setPreview(look, c = null) {
    if (this.preview) { this.r.scene.remove(this.preview); disposeModel(this.preview); }
    if (!this.previewAt) { const x = 468, z = 446; this.world.getChunk(x >> 5, z >> 5); this.previewAt = { x: x + 0.5, y: this.world.surfaceY(x, z), z: z + 0.5 }; }
    this.preview = c ? modelForChar(c) : humanoid(look);
    this.preview.position.set(this.previewAt.x, this.previewAt.y, this.previewAt.z);
    this.r.scene.add(this.preview);
  }
  clearPreview() { if (this.r.camera?.view?.enabled) this.r.camera.clearViewOffset(); if (this.preview) { this.r.scene.remove(this.preview); disposeModel(this.preview); this.preview = null; } }
  // Settings → Interface: the Nazarick look (css/skin.css, the default) or Classic (game.css alone)
  applySkin() {
    if (typeof document === 'undefined') return;
    const l = document.getElementById('skin');
    if (l) l.disabled = this.settings.uiSkin === 'classic';
  }
  applySettings() {
    this.applySkin();
    this.r.settings = this.settings; this.r.setPixelRatio(this.settings.pixelRatio); this.r.applyLook(); this.sound?.set(this.settings);
    const det = this.settings.detailed !== false;
    const own = this.settings.weaponModels !== 'Plain'; // Legend, Divine and World weapons' own models (render/signature.js)
    const recolour = setVividColours(this.settings.colours !== 'legacy'); // Vivid or Legacy colours: every model rebuilt
    const evo = this.settings.evolved !== false;
    if (recolour || det !== detailedPeople() || own !== SIG_OPTS.own || evo !== BODY_OPTS.on) { setDetailedPeople(det); SIG_OPTS.own = own; BODY_OPTS.on = evo; if (this.S && this.player.model) { this.entities.rebuildModels(); this.refreshPlayerModel(); } }
  }
  toTitle() {
    this.coop?.leave(true);
    this.cineWorld?.reset();
    this.entities.clear();
    this.convoy = null; this.aboard = null; // the wagon you ride with comes back with the map (convoyCheck)
    this.scenes.clearActors(); this.scenes.active = null;
    if (this.player.model) { this.r.scene.remove(this.player.model); disposeModel(this.player.model); this.player.model = null; }
    this.endCourt();
    this.riot?.reset();
    this.S = null;
    this.mode = 'title';
    this.city = null; this.tomb = null;
    this.world = new World({});
    this.r.clearChunks();
    this.ui.coopChanged?.(); // (the bar that said you were playing offline)
    this.ui.showTitle();
  }

  // ------------------------------------------------------------------ new game / save / load
  newGame(cfg) {
    const CP = this.coopPending; this.coopPending = null;
    const visitor = CP?.visitor || null; // (joining someone's world, or founding a new one: coopNewWorld)
    if (visitor?.player?.guest) throw new Error(stays(visitor.player)); // (sim/asguest.js: a guest somebody plays as belongs to the world they were made in)
    const as = !visitor && !CP?.share && PLAYABLE[cfg.guest] ? cfg.guest : null; // (one of the guests, for whoever makes the world: #466)
    const race = RACES[visitor ? visitor.player.race : cfg.race];
    const player = visitor?.player || CH.newCharacter({ id: 'player', name: cfg.name, race: cfg.race, sex: cfg.sex, look: cfg.look, attrs: cfg.attrs, cls: cfg.cls, isPlayer: true, karma: as ? cfg.karma : 0, bio: cfg.bio || '', rollSeed: cfg.rollSeed, picks: cfg.picks, ...(as ? { guest: as, preset: cfg.preset, predation: cfg.predation } : {}) });
    if (OVERHAUL && !visitor && !as && CLASSES[cfg.cls]?.tree?.side === 'job') { CH.teach(player, cfg.cls); player.begun = cfg.cls; } // (the class they begin with is theirs: no mentor needed, and none taught it)
    const inv = visitor?.inv || [];
    const kit = visitor ? {coin: visitor.coin || 0} : as ? guestKit(as, cfg.race, cfg.cls, cfg.arm) : startingKit(cfg.race, cfg.cls, cfg.arm);
    if (!visitor) {
      if (OVERHAUL && (as || startingArms(cfg.race, cfg.cls).includes(cfg.arm))) player.firstArm = armKind(kit.equip.main); // (an elf's bow is a longbow)
      for (const [slot, id] of Object.entries(kit.equip)) { CH.invAdd(inv, id, 1); CH.equipItem(player, inv, id, slot); }
      for (const [id, n] of kit.items) CH.invAdd(inv, id, n);
      if (race.acceptance === 'hostile' || race.acceptance === 'shunned') CH.invAdd(inv, 'hood_mask', 1);
      CH.restore(player);
    }
    const plan = this.world.plan;
    const S = {
      v: 1, created: Date.now(), seed: 4127, t: START_TIME, settings: this.settings,
      player, companions: {}, party: [], hires: {}, inv, coin: kit.coin,
      pos: null, origin: cfg.origin, flags: {}, npcs: buildRoster(plan), factions: SOC.initFactions(), bounty: {},
      nations: SOC.initNations(), relations: SOC.initRelations(), markets: SOC.initMarkets(), teams: SOC.initTeams(),
      board: [], quests: [], questsDone: [], takenLog: [], rank: 'none', rankPts: 0, rumors: [], heard: {}, chronicle: [], journal: [],
      arcsDone: {}, cleared: {}, locKilled: {}, room: null, house: null, houseChest: [], guild: null, discovered: {}, visited: {}, lantern: false,
      stats: { battles: 0, won: 0, kills: 0, fled: 0, crimes: 0, quests: 0 }, lastDay: 0, lastHour: 7, crimes: [], learnedRecipes: [],
      shopStock: {}, gave: {}, scenesSeen: {}, dead: false, made: {}, dues: 1,
    };
    this.S = S;
    if (as) markPlayed(S); // (nobody else of that name in this world, for anybody)
    // the world's difficulty (rpg/difficulty.js), chosen at its making; one you join is the host's (CS.applyWhole below)
    S.difficulty = DF.DIFFICULTY[cfg.difficulty] ? cfg.difficulty : 'normal';
    if (S.difficulty === 'insane' && !CP) { S.life = DF.newLife(); S.saveN = 0; } // one life (alone only)
    RV.ensureRivals(S);
    // a co-op world (game/coop.js): a new one you open, or one you come into, whose world is its host's
    if (CP) {
      const W = CP.world;
      S.coop = { id: W.id, name: W.name, founder: W.founder, persistent: !!W.persistent, members: W.members, code: W.code || null };
      if (CP.share) { CS.applyWhole(S, CP.share); S.t = CP.time || S.t; S.lastDay = dayOf(S.t); S.lastHour = Math.floor(hourOf(S.t)); }
    }
    // Visiting characters bring their own gear and bag, never their world's actors or flags.
    if (visitor) {
      S.learnedRecipes = visitor.learnedRecipes || [];
      for (const key of ['sightUntil', 'exposedUntil']) {
        if (S.player[key]) S.player[key] = S.t + Math.max(0, S.player[key] - visitor.t);
      }
      delete S.player.metFlowers; delete S.player.metGreyrat; delete S.player.metHellsing; delete S.player.hs;
      delete S.player.metTempest; delete S.player.rimuruBond; delete S.player.metSorcerers; delete S.player.jj;
      CH.payAttrPoints(S.player);
      if (visitor.before) S.before = visitor.before;
    }
    const moved = visitor ? MOV.moveSave(S) : null; // (someone from before the class tree, brought into a world of today)
    const filled = visitor ? MOV.fillSave(S) : []; // (and what their classes teach now that they did not then)
    if (!CP?.share && cfg.rimuru!==false) spawnRimuru(S);
    // (whoever a player is, sim/asguest.js, none of these puts there a second time)
    // Rudeus, the fourth guest: in unless his box was cleared at creation (noGreyrat keeps him out when the save loads)
    if (!CP?.share && cfg.rudeus !== false) spawnGreyrat(S); else if (!CP?.share) S.noGreyrat = true;
    if (!CP?.share && cfg.frieren) spawnFrieren(S);
    if (!CP?.share && cfg.traptrick) spawnTrapTrick(S);
    if (!CP?.share) for (const id of ['gojo','sukuna']) if (cfg[id]) spawnSorcerer(S,id); else if (cfg[id] === false) (S.noSorcerer ||= []).push(id); // (kept out of an online world too: sim/jujutsu.js)
    // Hellsing, the fifth: in unless his box was cleared at creation (noHellsing keeps him out when the save loads)
    if (!CP?.share && cfg.hellsing !== false) spawnHellsing(S); else if (!CP?.share) S.noHellsing = true;
    const o = ORIGINS[cfg.origin] || ORIGINS.carne;
    if (visitor) this.journal(`You arrive in ${CP.world.name} near ${o.name} with your gear and belongings.`);
    else this.journal(`You wake in an unfamiliar place: ${o.name}. You remember who you are, but not how you came to be here.`);
    if (!visitor && as !== 'rimuru') this.journal(race.acceptance === 'hostile' ? 'You are a heteromorph. Humans will attack what you are on sight. Keep your face hidden in towns.' : race.acceptance === 'shunned' ? 'You are a demi-human. Humans will be wary of you.' : 'Nobody here knows you. You have a little coin and the clothes on your back.');
    if (as) this.journal(`You are ${player.name}, a level 1 ${CH.className(cfg.cls, player)}. Every base class of yours is open to you already, and what lies beyond them needs no mentor: choose where each level goes on your character sheet.${PLAYABLE[as].start ? ' ' + PLAYABLE[as].start : ''}`, true);
    else if (OVERHAUL && !visitor) this.journal(player.begun ? `You are ${/^[AEIOU]/.test(CLASSES[player.begun].name) ? 'an' : 'a'} ${CH.className(player.begun, player)}, at the very beginning of it. Those who teach what lies beyond it, and every other class, are to be found all over, and people know of them. Ask anyone you talk to who could teach you.` : 'You have no job class yet. Those who teach them are to be found all over, and people know of them. Ask anyone you talk to who could teach you.');
    if (!CP?.share) Q.refreshBoard(S, S.t, 77);
    this.enterWorld({ x: o.x, z: o.z });
    this.ui.toast(`${fmtDay(S.t)}: ${fmtDate(S.t)}, ${fmtClock(S.t)}`);
    this.tellMoved(moved); this.tellFilled(filled);
    this.autosave('start', true);
  }
  enterWorld(at) {
    const S = this.S;
    const came = this.horseLeaves(); // (and placePlayer: you did not walk here from where you stood)
    this.endCourt();
    this.ttClose();
    this.city = null; this.tomb = null;
    this.entities.clear();
    this.convoy = null; this.aboard = null; // the wagon you ride with comes back with the map (convoyCheck)
    Object.assign(S.flags, OWN.ownedFlags(S));
    this.world = new World(this.worldFlags());
    this.intKey = null;
    if (S.edits) this.world.loadEdits(S.edits);
    this.r.clearChunks();
    const p = this.player.body.pos;
    if (at) { p.x = at.x + 0.5; p.z = at.z + 0.5; p.y = this.world.surfaceY(at.x, at.z); }
    else { p.x = S.pos.x; p.y = S.pos.y; p.z = S.pos.z; this.player.yaw = S.pos.yaw || 0; }
    this.world.getChunk(Math.floor(p.x) >> 5, Math.floor(p.z) >> 5);
    if (!this.world.standable(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z))) p.y = this.world.surfaceY(Math.floor(p.x), Math.floor(p.z), p.y, 6, 12) ?? this.world.surfaceY(Math.floor(p.x), Math.floor(p.z));
    this.player.body.vel = { x: 0, y: 0, z: 0 };
    this.refreshPlayerModel();
    this.mode = 'explore';
    this.lastRegion = null;
    this.horseLands(came);
    this.r.updateChunks(this.world, p.x, p.z, 400);
    this.ui.showHUD();
  }
  // ------------------------------------------------------------------ co-op worlds (game/coop.js)
  coopSlot() { return 'coop_' + this.S.coop.id; }
  // The world's speed: in a co-op world, the world's own (voted on: game/coopvote.js), online or not.
  coopScale() { return this.S?.coop && this.coop ? this.coop.timeScale() : this.settings.timeScale; }
  // What the borderlands are built from: your flags, and in a co-op world what the other players own and have built
  // there too (their shops' signs, their guild houses: coopsync.js BUILT_FLAG).
  worldFlags() {
    const S = this.S, built = S.coopBuilt;
    if (!S.coop || !built) return S.flags;
    const me = this.coop?.me()?.key;
    return new Proxy(S.flags, {
      get: (f, k) => {
        const v = f[k];
        if (v || typeof k !== 'string' || !CS.BUILT_FLAG.test(k)) return v;
        for (const [who, b] of Object.entries(built)) if (who !== me && b?.[k]) return b[k];
        return v;
      },
    });
  }
  // (a co-op world) The other player who owns a place, by its key in what each player owns (coop.js syncNow):
  // 'shop.<premises>' (bought or rented) or 'house.<building>'. Their name, or null: nobody else does. What they
  // own stays theirs while they are offline too.
  premisesOwner(key) {
    const S = this.S, me = this.coop?.me()?.key;
    if (!S.coop || !S.coopBuilt) return null;
    for (const [who, b] of Object.entries(S.coopBuilt)) if (who !== me && b?.[key]) return this.coop?.nameOf?.(who) || 'Another player';
    return null;
  }
  // Someone else bought or built something: repaint it.
  coopBuiltChanged() {
    const S = this.S, me = this.coop?.me()?.key, now = {};
    for (const [who, b] of Object.entries(S.coopBuilt || {})) if (who !== me) for (const [k, v] of Object.entries(b || {})) if (v) now[k] = v;
    const was = this.builtSeen || {};
    for (const k of new Set([...Object.keys(now), ...Object.keys(was)])) if (now[k] !== was[k]) this.flagChanged(k);
    this.builtSeen = now;
  }
  // Read a detached copy. Neither hosting nor visiting writes to the source slot.
  async soloSnapshot(slot) {
    const meta = this.slotMeta(slot);
    if (!meta) throw new Error('Choose a saved character.');
    const S = meta.remote ? JSON.parse((await this.cloud.fetch(slot)).data) : store.json(this.savePrefix() + slot);
    if (!S?.player || S.coop || S.dead) throw new Error('Choose a living single-player character.');
    // (Insane's one life: an ended life, or an older save of one, goes nowhere: rpg/difficulty.js)
    const why = this.loadBlock(slot) || (S.ended ? 'This life has ended.' : null);
    if (why) throw new Error(why);
    return S;
  }
  // Your characters made in online worlds on this device (Online: "Bring a character", New world "Play as"): this
  // device's own in each world it has, and your others that world keeps (game/coopkeep.js). [{ id, world, who, name,
  // lvl, day }], the newest world first. Dead ones are left out.
  onlineChars() {
    const C = this.coop, key = C.me()?.key, out = [];
    for (const w of C.worlds()) {
      let S = null;
      try { S = C.savedWorld(w.id); } catch (e) { console.warn(e); }
      if (!S?.player || !S.coop) continue;
      const lvl = (P) => Object.values(P?.classes || {}).reduce((a, b) => a + (+b || 0), 0) || P?.lvl || 1;
      if (!S.dead) out.push({ id: w.id, world: S.coop.name || w.name, who: keptWho(S), name: S.player.name, lvl: lvl(S.player), day: Math.floor((S.t || 0) / 86400) + 1, ...(S.player.guest ? { guest: S.player.guest } : {}) });
      for (const c of keptOthers(S, key)) out.push({ id: w.id, world: S.coop.name || w.name, who: c.who, name: c.name, lvl: c.lvl, day: c.day, ...(c.face?.preset ? { guest: c.face.preset } : {}) }); // (only a guest somebody plays as is drawn from a preset: sim/asguest.js)
    }
    return out;
  }
  // A detached copy of one of those characters, to bring into another world or found a new one with (Game.newGame's
  // visitor: the character, its gear and bag). The world it came from keeps it as it is.
  onlineSnapshot(id, who) {
    const C = this.coop, S = C.savedWorld(id);
    if (!S?.player || !S.coop) throw new Error('That world\'s save could not be read on this device.');
    let src = S;
    if (who && who !== keptWho(S)) {
      const c = keptOthers(S, C.me()?.key).find((x) => x.who === who);
      src = c && openKept(c, S.coop);
      if (!src?.player) throw new Error('That character is no longer kept in its world.');
    } else if (S.dead) throw new Error('Choose a living character.');
    if (src.dead) throw new Error('Choose a living character.');
    return JSON.parse(JSON.stringify({ player: src.player, inv: src.inv || [], coin: src.coin || 0, learnedRecipes: src.learnedRecipes || [], t: src.t || 0, before: MOV.owed(src) })); // (before: levels it is still owed, rpg/moveover.js)
  }
  hostSnapshot(S, name) {
    const resume = S.privateWorld;
    // an Insane world alone has one life, and online there is none to lose (rpg/difficulty.js): it stays alone
    if (S.life) throw new Error('This is an Insane world with one life: it cannot be taken online. Make a new world online instead.');
    // Never replace a newer local campaign by picking an old solo autosave.
    if (resume && this.coop.savedWorld(resume.id)?.t > S.t) {
      throw new Error('A newer copy exists. Open it from Your co-op worlds.');
    }
    S.coop = !resume?.persistent && resume?.founder === this.coop.me().key ? resume : this.coop.newWorld(name);
    delete S.privateWorld;
    this.loadState(S);
    return this.save(this.coopSlot(), true);
  }
  returnToSolo(slot) {
    const S = this.S, C = this.coop;
    if (!S?.coop || S.coopDown || S.dead || (C.online && !C.host) || C.me()?.key !== S.coop.founder ||
        !['1','2','3'].includes(slot) || !this.save(this.coopSlot(), true)) return false;
    C.leave();
    S.privateWorld = S.coop;
    delete S.coop;
    if (this.save(slot, false, true)) return true;
    S.coop = S.privateWorld;
    delete S.privateWorld;
    return false;
  }
  // A new co-op world, opened for others as soon as it is made: W from Coop.newWorld.
  // (visitor: a character you brought, from a solo save or another world, who founds it: Online, New world, Play as)
  coopNewWorld(cfg, W, visitor = null) { this.coopPending = { world: W, visitor }; this.newGame(cfg); return this.coop.openHost(); }
  // Your first character in a world someone else hosts (m: the host's welcome).
  coopNewCharacter(cfg, m, visitor = null) {
    this.coopPending = { world: m.world, share: m.share, time: m.time, visitor };
    this.coop.worldId = m.world.id;
    this.newGame(cfg);
    // (not on the very spot where everyone begins: a step to the side, where there is room to stand)
    const p = this.player.body.pos, W = this.world;
    for (const [dx, dz] of [[1.5, 0.5], [-1.5, 0.5], [0.5, 1.5], [0.5, -1.5]]) {
      const x = Math.floor(p.x + dx), y = Math.floor(p.y), z = Math.floor(p.z + dz);
      if (W.isSolid(x, y - 1, z) && !W.isSolid(x, y, z) && !W.isSolid(x, y + 1, z)) { p.x += dx; p.z += dz; break; }
    }
    this.coop.started(m);
  }
  // The shared world was replaced whole (a newer copy came in): the borderlands built again from it, where you stand.
  coopRebuild() {
    const S = this.S;
    this.entities.syncT = 0;
    if (this.city || this.tomb || this.mode === 'battle') return; // (built from it when you come back)
    const p = this.player.body.pos;
    S.pos = { x: p.x, y: p.y, z: p.z, yaw: this.player.yaw };
    this.enterWorld(null);
  }
  coopQuit() { this.toTitle(); }
  // The world as a new one begins (newGame), with nobody in it yet: its people, its story, its markets and board. A
  // co-op world turned back to its first morning is this, when no device kept that morning (game/coopvote.js).
  startingWorld() {
    const W = { t: START_TIME, flags: {}, npcs: buildRoster(this.city ? buildPlan() : this.world.plan), factions: SOC.initFactions(),
      nations: SOC.initNations(), relations: SOC.initRelations(), markets: SOC.initMarkets(), teams: SOC.initTeams(),
      board: [], quests: [], rumors: [], chronicle: [], arcsDone: {}, cleared: {}, locKilled: {}, shopStock: {} };
    RV.ensureRivals(W);
    Q.refreshBoard(W, W.t, 77);
    return W;
  }
  // (a co-op world turned back: game/coopvote.js) Your people who died after that dawn are alive again in the world:
  // back in your lair or guild where they served, whole. ids: the ones the world brought back.
  reviveFallen(ids) {
    const S = this.S, names = [];
    for (const id of ids) {
      const n = S.npcs[id], c = S.companions[id], f = S.fallen?.[id];
      if (!n || n.alive === false) continue;
      if (c) { CH.restore(c); delete c.dead; }
      if (n.lairNPC && LR.holds(S) && !S.lair.m[id]) {
        if (f?.lair) { S.lair.m[id] = f.lair; S.lair.ranks[id] = f.rank || 'member'; }
        else LR.addMember(S, id, n.story ? { kind: 'story', story: n.story } : c?.monster ? { kind: 'follower', mid: c.monster } : { kind: 'made', traits: c?.traits || [] });
      } else if (n.guildNPC && !n.lairNPC && S.guild && !S.guild.members.includes(id)) S.guild.members.push(id);
      names.push(c?.name || n.name || id);
    }
    for (const [id, f] of Object.entries(S.fallen || {})) if (!(f?.t < S.t)) delete S.fallen[id];
    if (names.length) this.journal(`With the world turned back, ${names.join(', ')} ${names.length > 1 ? 'are' : 'is'} alive again, and back where they served you.`, true);
    this.entities?.syncCompanions?.();
    return names;
  }
  serialize() {
    const S = this.S;
    const p = this.player.body.pos, here = { x: p.x, y: p.y, z: p.z, yaw: this.player.yaw };
    // in a foreign city, where you stand there is kept apart from where you left the borderlands
    if (this.city?.tt && S.tt) S.tt.pos = here; // (her places keep nothing you change: there is nothing to change)
    else if (this.city?.estate) { S.estate.pos = here; (S.cityEdits ||= {}).estate = this.world.serializeEdits(); }
    else if (this.city?.road && S.road) { S.road.pos = here; (S.cityEdits ||= {})['road_' + S.road.region] = this.world.serializeEdits(); }
    else if (this.city && S.abroad) { S.abroad.pos = here; (S.cityEdits ||= {})[this.city.region] = this.world.serializeEdits(); }
    else { S.pos = here; S.edits = this.world.serializeEdits(); }
    return JSON.stringify(S);
  }
  // urgent: the page is being hidden or closed, so an account's upload isn't held back (game/account.js)
  save(slot = 'auto', quiet = false, urgent = false) {
    if (!this.S || this.mode === 'battle' || this.mode === 'rally') return false;
    // the cinematic stage stands in for the borderlands while it is open (js/cine/stage.js): leave it first
    if (this.stage) { if (!quiet) this.ui?.toast('Not on the cinematic stage. Leave it first.'); return false; }
    // nothing is saved inside the Tomb (game/tomb.js): leave the game there and you are back to before it
    if (this.tomb) { if (!quiet) this.ui?.toast(this.tomb.noSave || 'Nothing can be saved inside the Great Tomb of Nazarick.'); return false; }
    // nor during an audience at court (game/court.js): its gates are open only while it lasts
    if (this.court) { if (!quiet) this.ui?.toast('Not while you are at court. Save when the audience is over and you are outside the gates.'); return false; }
    // a co-op world keeps one save of its own on each player's device (game/coop.js), apart from the solo slots
    const coop = this.S.coop;
    if (coop) slot = this.coopSlot();
    if (this.S.life) this.S.saveN = (this.S.saveN || 0) + 1; // a life's saves, counted (Insane: only the latest loads)
    try {
      const data = this.serialize(), P = this.savePrefix();
      const meta = { ...DF.lifeMeta(this.S), diff: DF.diffId(this.S), name: this.S.player.name, lvl: CH.totalLevel(this.S.player), race: RACES[this.S.player.race].name, ...(this.S.player.guest ? { guest: this.S.player.guest } : {}), date: fmtDate(this.S.t), time: fmtClock(this.S.t), day: dayOf(this.S.t) + 1, real: Date.now(), place: this.placeName(), ver: newVer(), ...(coop ? { coop: { shared: true, id: coop.id, name: coop.name, founder: coop.founder, code: coop.code, ...(coop.off ? { off: 1 } : {}) }, t: this.S.t } : {}) };
      // (a co-op world: your character goes to the world to keep for your other devices, game/coopkeep.js; this
      // device's storage full or not)
      if (coop) try { this.coop?.keep?.mine(data, !quiet || urgent); } catch (e) { console.error(e); }
      try {
        try { store.set(P + slot, data); } catch (e) {
          // storage full: first what can be had again (makeRoom), then the older autosaves give way before a save you
          // asked for fails (signed in, they are online)
          this.makeRoom();
          try { store.set(P + slot, data); } catch {
            for (const k of ['auto3', 'auto2']) { if (k === slot) continue; store.del(P + k); store.del(P + k + '_meta'); }
            store.set(P + slot, data);
          }
        }
        store.set(P + slot + '_meta', JSON.stringify(meta));
      } catch (e) {
        // no room on this device at all: signed in, the save still goes up to your account
        if (!this.cloudSync?.account || coop) throw e;
        store.del(P + slot); store.del(P + slot + '_meta');
        this.cloudSync.saved(slot, { data, meta, urgent });
        return true;
      }
      if (!coop) this.cloudSync?.saved(slot, { urgent });
      this.noteLife();
      return true;
    } catch (e) { console.error(e); if (!quiet || !this.saveWarned) { this.saveWarned = true; this.ui?.toast('Save failed: ' + e.message); } return false; }
  }
  // No room left in this browser's storage for a save: let go of what can be had again, never a save that is nowhere
  // else. In order: the device's own saves from before an account that the account holds too; the account's slots
  // whose copy online is the same one (a slot like that is fetched again when it is loaded); the dawns kept for
  // rewinding other co-op worlds (game/coopvote.js); then this world's older dawns, all but the last two. Returns
  // how many characters it freed.
  makeRoom() {
    let freed = 0;
    const drop = (k) => { freed += LS.size(k); LS.del(k); };
    const C = this.cloudSync, r = C?.account ? C.remote || {} : null, AP = C?.account ? C.prefix() : null;
    if (r) {
      for (const slot of SLOTS) {
        const dm = store.json(SAVE_PREFIX + slot + '_meta');
        if (dm?.ver && (store.json(AP + slot + '_meta')?.ver === dm.ver || r[slot]?.ver === dm.ver)) { drop(SAVE_PREFIX + slot); drop(SAVE_PREFIX + slot + '_meta'); }
      }
      for (const slot of ['auto3', 'auto2', '3', '2', '1', 'auto']) {
        const am = store.json(AP + slot + '_meta');
        if (am?.ver && r[slot]?.ver === am.ver && !r[slot].deleted && LS.size(AP + slot)) { drop(AP + slot); drop(AP + slot + '_meta'); }
      }
    }
    const here = this.S?.coop?.id;
    if (!PREVIEW) for (const k of LS.keys()) if (k.startsWith(LS.OWN) && /_coopsnap_/.test(k) && !(here && k.endsWith('_coopsnap_' + here))) drop(k);
    if (here) {
      const k = this.savePrefix() + 'coopsnap_' + here, st = store.json(k);
      if (st?.back?.length > 2) {
        const was = LS.size(k);
        st.back = st.back.slice(-2);
        try { store.set(k, JSON.stringify(st)); freed += was - LS.size(k); } catch { /* left as it was */ }
      }
    }
    if (freed) console.info(`Made room for a save: ${freed} characters freed.`);
    return freed;
  }
  // Autosave: three rolling slots. 'auto' is always the newest; when it is more than five real minutes old it is
  // kept as 'auto2' (and that one as 'auto3') before being written over, so a bad moment (a fight you can't win, a
  // hole you can't climb out of) never costs you the only way back. Called every few real minutes of play, before
  // and after every battle, on arriving somewhere, after sleeping, and when the tab is hidden or closed.
  autosave(why = 'timer', force = false) {
    if (!this.S || this.S.dead || this.loading || ['battle', 'rally', 'dead', 'scene', 'title', 'cinema', 'stage', 'trial'].includes(this.mode) || this.scenes?.active) return false;
    const now = Date.now();
    if (!force && now - (this.lastAutosave || 0) < 45000) return false;
    const meta = this.slotMeta('auto'), P = this.savePrefix();
    if (!this.S.coop && meta?.real && now - meta.real > AUTOSAVE_KEEP) {
      try {
        for (const [from, to] of [['auto2', 'auto3'], ['auto', 'auto2']]) {
          const d = store.get(P + from), m = store.get(P + from + '_meta');
          if (d && m) { store.set(P + to, d); store.set(P + to + '_meta', m); }
        }
      } catch { store.del(P + 'auto3'); store.del(P + 'auto3_meta'); } // full: keep fewer
      // and the same online, where the autosaves roll over by pointing at the same saved parts
      this.cloudSync?.rotated();
    }
    const ok = this.save('auto', true, ['hidden', 'closed', 'quit'].includes(why));
    if (ok) { this.lastAutosave = now; this.lastAutosaveWhy = why; this.ui?.autosaved?.(); }
    return ok;
  }
  // Every slot and what is in it (meta null: empty). Signed in, a slot saved more recently on another device shows
  // that save (remote: true until it is brought down to this one).
  listSaves() {
    const C = this.cloudSync;
    return SLOTS.map((slot) => {
      const m = C ? C.slotMeta(slot) : null;
      return { slot, meta: C ? (m ? { ...m.meta, remote: m.remote } : null) : store.json(this.savePrefix() + slot + '_meta') };
    });
  }
  slotMeta(slot) { return this.listSaves().find((s) => s.slot === slot)?.meta || null; }
  // Why a slot can't be loaded (null: it can): on Insane only the latest save of a life, never once it has ended.
  loadBlock(slot) {
    const all = this.listSaves(), me = all.find((x) => x.slot === slot)?.meta;
    return DF.lifeBlock(me, all.filter((x) => x.slot !== slot).map((x) => x.meta), store.json(DF.LIVES_KEY) || {});
  }
  load(slot) {
    const blocked = this.loadBlock(slot);
    if (blocked) { this.ui?.toast(blocked, 6000); return false; }
    if (this.slotMeta(slot)?.remote) {
      // newer online than on this device: fetch it first
      this.ui?.toast('Fetching your save…');
      this.cloud.fetch(slot).then((r) => {
        if (!r) throw new Error('that slot is empty now');
        try { store.set(this.savePrefix() + slot, r.data); store.set(this.savePrefix() + slot + '_meta', JSON.stringify(r.meta)); } catch { /* no room: it stays online */ }
        this.loadState(JSON.parse(r.data));
      }).catch((e) => { this.ui?.toast('Could not fetch that save: ' + (e?.message || e)); if (!this.S || this.mode === 'title' || this.mode === 'dead') this.ui?.showTitle(); });
      return true;
    }
    const S = store.json(this.savePrefix() + slot);
    if (!S) { this.ui?.toast('That save could not be read.'); return false; }
    return this.loadState(S);
  }
  // A fight's autosave stands you beside the enemy: once per load, say there is a moment to get away.
  loadGraceNote() {
    if (this.loadNoted === this.loadedAt) return;
    this.loadNoted = this.loadedAt;
    this.ui.toast('Enemies close by. You have a few seconds to back away before they come for you.');
  }
  loadState(S) {
    // Insane (rpg/difficulty.js): a life that has ended, or an older save of one, whichever way it came (a slot, a file)
    if (S.life && !S.coop) {
      const L = (store.json(DF.LIVES_KEY) || {})[S.life];
      const why = DF.lifeBlock({ life: S.life, lifeN: S.saveN || 0, ended: S.ended || null }, [], L ? { [S.life]: L } : {});
      if (why) { this.ui?.toast(why, 6000); if (!this.S || this.mode === 'title' || this.mode === 'dead') this.ui?.showTitle(); return false; }
    }
    if (S.coop && !worldMember(S.coop, this.coop?.me()?.key) &&
        !(this.coop?.guest && this.coop.worldId === S.coop.id)) {
      this.ui?.toast('Join the active session by invitation.');
      return false;
    }
    this.keepOld(S);
    if (S.quests) S.quests = KT.reconcileHunts(S.quests);
    if (S.quests && S.journal) { const more = DU.begin(S); if (more.length) S.journal.push({ t: S.t, important: true, text: `Quests now fail when they are late. Those in your log have all of their days again, from today: ${more.map((q) => q.title).join(', ')}.` }); }
    LAW.tidy(S); // (no price on your head where nobody would collect it: rpg/law.js)
    NZ.soundOrders(S); // (Lupusregina's old orders to watch a place, now to sound it out: rpg/nazarick.js)
    INV.leftTomb(S); // a game is never saved inside the Tomb: whoever forced their way in is out of it again
    if (this.coop?.online && S.coop?.id !== this.coop.worldId) this.coop.leave(true); // another game: out of the co-op world
    this.cineWorld?.reset(); // nothing of another game's world events stays on screen
    S.settings = this.settings;
    S.made ||= {};
    if (!S.coop || this.coop?.host) clearPlayed(S); // (nobody walks about as somebody a player is: sim/asguest.js)
    if (!S.coop || this.coop?.host) backOnRoad(S); // whoever of the story you let go before is on the road now (sim/roamers.js)
    if ((!S.coop || this.coop?.host) && !S.noGreyrat) spawnGreyrat(S); // (a world made without him: see newGame)
    if ((!S.coop || this.coop?.host) && !S.noHellsing) spawnHellsing(S);
    if (!S.coop || this.coop?.host) for (const id of ['gojo', 'sukuna']) if (!S.noSorcerer?.includes(id)) spawnSorcerer(S, id);
    if (!S.coop || this.coop?.host) pairUp(S); // (they keep one road now: sim/jujutsu.js)
    // attribute points are paid as levels are earned now (character.js payAttrPoints): an older save's waiting levels pay theirs
    // (and Rudeus and Hellsing get those of the levels they came with, once: payOwed there)
    for (const c of [S.player, ...Object.values(S.companions || {})]) { const n = c?.classes && CH.payAttrPoints(c); if (n) (S.journal ||= []).push({ t: S.t, important: true, text: `${c.name} has ${n} more attribute point${n > 1 ? 's' : ''} to spend, for the levels already taken before joining you (Character).` }); }
    // True Vampire is one level now: anyone holding more gets the rest back to choose again
    for (const c of [S.player, ...Object.values(S.companions || {})]) { const n = c?.classes && CH.trimTrueVampire(c); if (n) this.journal(`True Vampire is a single level now: ${c === S.player ? 'your' : c.name + "'s"} other ${n} level${n > 1 ? 's are' : ' is'} free to choose again.`); }
    // Frieren's Constitution went from 12 to 16 (sim/frieren.js upgradeFrieren): every build of hers in this save, once
    for (const c of [...Object.values(S.companions || {}), S.npcs?.frieren?.traveler, S.npcs?.frieren?.fellowBuild]) upgradeFrieren(c);
    // her build at the start is level 73 now (sim/frieren.js FRIEREN_BUILD): one still on her road gets it, once
    rebuildFrieren(S.npcs?.frieren);
    // (the class tree, data/overhaul.js) the four guests' levels from before it are taken again in their own classes: the
    // same level, everything they knew kept (rpg/guests.js). Once; nothing while the tree is off.
    for (const c of [...Object.values(S.companions || {}), ...Object.values(S.npcs || {}).flatMap((n) => [n?.traveler, n?.fellowBuild])]) guestMove(c);
    // Gojo's own road takes Infinity to 15 now and leaves Six Eyes out: one nobody has chosen for goes that way too, once
    for (const c of [S.npcs?.gojo?.traveler, S.npcs?.gojo?.fellowBuild]) if (c && c !== S.companions?.gojo) infinityRoad(c);
    if (infinityRoad(S.companions?.gojo)) (S.journal ||= []).push({ t: S.t, important: true, text: `Gojo's own build is Infinity 15 now: his 7 levels in Six Eyes went into it.${CH.canChooseAnew(S.companions.gojo) ? ' You can still choose all of his classes yourself, once, for free (Character).' : ''}` });
    // everyone else with them: the player has every level back to choose again, whoever serves them keeps theirs (rpg/moveover.js)
    const moved = MOV.moveSave(S);
    // and what their classes teach now that they did not when the levels were taken (the same place)
    const filled = MOV.fillSave(S);
    // Hellsing's pendant was worn in no slot at all (sim/hellsing.js pendantOn): round his neck now, or in the pack if there is no room
    { const n = S.npcs?.hellsing, mine = S.companions?.hellsing, back = [pendantOn(mine), pendantOn(n?.traveler), pendantOn(n?.fellowBuild)].find(Boolean); if (back) CH.invAdd(S.inv, back, 1); }
    // Trap Trick's black cat came with Cat's Paw (data/trick.js): one still out on her own nights has her levels taken again
    // along her road as it is now, once (sim/traptrick.js catTrapTrick); one with you keeps hers, and is told of it
    if (!S.coop || this.coop?.host) catTrapTrick(S.npcs?.trap_trick);
    // she takes only her own classes (#362): a build of hers with levels in the common ones has them chosen again, once
    {
      const n = S.npcs?.trap_trick, mine = S.companions?.trap_trick;
      if (n?.traveler && !n.inParty && !n.guildNPC && (!S.coop || this.coop?.host)) { const st = ownTrapTrick(n.traveler, true); if (st) n.lvl = CH.totalLevel(n.traveler); }
      const st = mine && ownTrapTrick(mine);
      if (st) (S.journal ||= []).push({ t: S.t, important: true, text: `Trap Trick takes only her own classes. Her levels in ${st.map((k) => CLASSES[k]?.name || k).join(', ')} are back to be chosen again, from her own tree (Character); the rest of her build is as it was.` });
    }
    const ttc = S.companions?.trap_trick;
    if (ttc?.classes && !ttc.classes.cats_paw && !S.ttCatTold) { S.ttCatTold = true; (S.journal ||= []).push({ t: S.t, important: true, text: 'Trap Trick has a class she did not have before: Cat\'s Paw, her black cat (its first level brings the cat into every fight). Her next levels can go into it, or a Codex of Unmaking lets her take them again now.' }); }
    // someone of the story who joined before skills were rolled keeps the story's kit (character.js rollsOn)
    for (const [id, c] of Object.entries(S.companions || {})) if (STORY_RECRUITS[id] && c?.classes) c.fixedKit = true;
    // the Ranger's Two-Weapon slots became bow slots (a bow takes both hands): level 1 Steady Draw, level 9 Bow
    // Mastery. What a ranger rolled there is kept.
    for (const c of [S.player, ...Object.values(S.companions || {})]) {
      const r = c?.rolls;
      for (const [was, now] of [['two_weapon', 'steady_draw'], ['two_weapon_mastery', 'bow_mastery']]) {
        if (r && `ranger:${was}` in r) { r[`ranger:${now}`] ??= r[`ranger:${was}`]; delete r[`ranger:${was}`]; }
      }
    }
    // the Bard's MP a level became Dexterity (character.js GROWTH_FIXES): Bard levels from before get that Dexterity,
    // and MP the class no longer gives is let go
    for (const c of [S.player, ...Object.values(S.companions || {})]) {
      if (!c?.classes || (c.gv || 0) >= CH.GROWTH_V) continue;
      CH.upgradeGrowth(c);
      if (c.classes.bard) CH.clampVitals(c);
    }
    // the Bard made anew (character.js upgradeBard), once, for a save from before it: every Bard level goes back to be chosen again, with a Codex of
    // Unmaking for each who had other job levels too; Frieren's studies held by anyone else go back the same way. Gear
    // that no longer fits where it is (an instrument on a strap: instruments are two-handed weapons now; a piece this
    // game no longer has) goes to the pack.
    const bardBack = [];
    // lair members and made NPCs were once given every level in one class, past its cap (a Fog Knight with Warrior 74):
    // the levels past the caps, and in classes their kind cannot follow, are spread again (character.js fixClassCaps)
    for (const c of Object.values(S.companions || {})) CH.fixClassCaps(c);
    for (const c of [S.player, ...Object.values(S.companions || {})]) {
      if (!c?.classes) continue;
      const r = CH.upgradeBard(c);
      if (r) { if (r.codex) CH.invAdd(S.inv, 'codex_unmaking', 1); bardBack.push([c, r]); }
      CH.settleGear(c, S.inv);
    }
    // the Codex of Unmaking gives spent attribute points back now: anyone who read it before that, and is still choosing
    // the levels again, gets theirs back once (character.js refundAttrs; c.born is kept from then on)
    const P = S.player, mid = (c) => c?.classes && !c.born && (c.peak || 0) > CH.totalLevel(c);
    const refund = mid(P) ? CH.refundAttrs(P, true) : 0;
    const refunds = Object.values(S.companions || {}).filter(mid).map((c) => [c.name, CH.refundAttrs(c, true)]).filter(([, n]) => n > 0);
    // saves from before places you stood in were recorded: count the places marked on your map
    S.visited ||= Object.fromEntries(Object.keys(S.discovered || {}).filter((k) => PLACES[k]).map((k) => [k, S.discovered[k]]));
    for (const id of S.guild?.members || []) if (S.companions[id] && !S.made[id]) S.made[id] = { method: 'guild', job: S.party.includes(id) ? 'fighter' : null, types: Object.keys(CR.NPC_TYPES).filter((t) => t !== 'mount' && t !== 'familiar'), upkeep: 0 };
    // characters added to the world after this save was made
    const fresh = buildRoster(this.city ? buildPlan() : this.world.plan);
    for (const [id, n] of Object.entries(fresh)) if ((n.canon || n.late) && !S.npcs[id]) S.npcs[id] = n;
    MT.settle(this);
    // Zenberu's own body (his great right arm) and the story's level for him, in a save from before them
    const zb = S.npcs.zenberu;
    if (zb && !zb.guildNPC && !zb.preset) Object.assign(zb, { preset: 'zenberu', lvl: Math.max(zb.lvl || 0, 18), look: { ...(zb.look || {}), bigArm: 1.4 } });
    // nations, factions and relations added after this save was made (the Holy Kingdom)
    for (const [k, v] of Object.entries(SOC.initNations())) S.nations[k] ||= v;
    for (const [k, v] of Object.entries(SOC.initRelations())) if (S.relations[k] == null) S.relations[k] = v;
    for (const k in SOC.FACTIONS) if (S.factions[k] == null) S.factions[k] = 0;
    RV.ensureRivals(S); // the rival teams, in a save from before they existed
    // Blue Rose, and Gazef living in the capital, in a save from before them (sim/teamup.js, sim/cityfolk.js)
    if (!S.teams.bluerose) S.teams.bluerose = SOC.initTeams().bluerose;
    const gz = S.npcs.gazef;
    if (gz && gz.alive !== false && gz.place === 'carne' && S.arcsDone?.gazef_leaves != null) Object.assign(gz, { place: 'capital', away: S.t < GAZEF_HOME || !!S.flags['katze.camp'] });
    // Backfill the forest clearing for older saves, including saves from before outcomes were recorded.
    if (outcome(S, 'world_item') === 'story' && S.arcsDone?.god_battle == null) S.flags['tob.clearing'] = 1;
    if (outcome(S, 'god_battle') === 'story' && !S.flags['tob.scar']) S.flags['tob.scar'] = 1;
    // Clementine joined before she could hold a stiletto in each hand: her second one, in her off hand
    const clem = S.companions?.clementine;
    if (clem?.preset === 'clementine' && clem.equip?.main === 'stiletto_clem' && !clem.equip.off) clem.equip.off = 'stiletto_clem';
    // a beast in your service was once let put on a person's gear, which it never fought with: back into the pack
    for (const c of Object.values(S.companions || {})) if ((c.monster || c.beast) && !CH.wearsGear(c)) for (const [slot, id] of Object.entries(c.equip || {})) {
      if (!id) continue;
      CH.invAdd(S.inv, id, 1, CH.garmentCol(c, slot)); c.equip[slot] = null;
      S.journal?.push({ t: S.t, text: `${c.name} cannot use ${ITEMS[id]?.name || id}: it is back in your pack.`, important: false });
    }
    TL.applyTailors(S.npcs); // the tailors, in a save from before they tailored
    Q.syncClearQuests(S, S.t); Q.syncExamKills(S); // a save from before a clearing or a kill done first counted
    // a chest in the wild that was sunk a block into the ground now stands on it: what you did to it goes with it
    for (const c of TRE.WORLD_CHESTS) {
      const was = `${c.x},${Math.floor(heightAt(c.x, c.z)) + 1},${c.z}`, now = wildChestKey(c);
      if (was !== now && S.chests?.[was] && !S.chests[now]) { S.chests[now] = S.chests[was]; delete S.chests[was]; }
    }
    BB.applyBarbers(S.npcs);
    // the guild's members were once on the road to the Tomb; now, as in the story, they are only talked about
    delete S.supreme;
    if (S.rumors) S.rumors = S.rumors.filter((r) => !/^supreme_/.test(r.id));
    if (S.flags['nazarick.audience'] != null && !S.naz) NZ.scheduleSummons(S, S.t, 1); // granted before the Tomb could summon anyone
    this.S = S;
    this.riding = false; this.lastRide = null;
    this.loading = true; // loading an older save doesn't write over the newest autosave
    try {
      const tt = S.tt?.here ? { ...S.tt } : null;
      if (tt) { this.enterWorld(null); S.tt = tt; this.enterTT(tt.place, tt.pos, { load: true }); } // (the borderlands under you while her place loads)
      else if (S.estate?.here) this.enterEstate(S.estate.pos);
      else if (S.road) this.enterRoad(S.road.pos);
      else if (S.abroad?.north) this.enterCity('holy_north', S.abroad.pos); // (up north from Elmsport: world/roble.js)
      else if (S.abroad && TR.CITY_MAPS[S.abroad.region]) this.enterCity(S.abroad.region, S.abroad.pos);
      else this.enterWorld(null);
    } finally { this.loading = false; }
    this.lastAutosave = Date.now();
    this.loadedAt = performance.now(); // enemies right beside you stand off for a moment (game/entities.js updatePack)
    this.ui.coopChanged?.(); // (a world played offline says so at the top: ui/coopui.js)
    if (!moved && !filled?.length) this.ui.toast('Loaded.'); // (else a window opens, and it would lie over it)
    for (const [c, r] of bardBack) {
      const who = c === S.player ? 'Your' : `${c.name}'s`, n = r.bard + r.other;
      this.journal(`${who} ${r.bard ? `${r.bard} Bard level${r.bard > 1 ? 's' : ''}` : ''}${r.bard && r.other ? ' and ' : ''}${r.other ? `${r.other} level${r.other > 1 ? 's' : ''} of Frieren's studies` : ''} ${n > 1 ? 'were' : 'was'} handed back, to choose again: the class was made anew after you last played.${r.codex ? ' A Codex of Unmaking is in your pack, free, should you want to start over.' : ''}`, true);
    }
    if (refund) this.journal(`The Codex of Unmaking you read gives back the ${refund} attribute point${refund > 1 ? 's' : ''} you had spent: spend them again on your character sheet.`, true);
    for (const [name, n] of refunds) this.journal(`The Codex of Unmaking ${name} read gives back the ${n} attribute point${n > 1 ? 's' : ''} spent on them: spend them again on their character sheet.`, true);
    if (S.abroad && !this.city) this.ui.openAbroad();
    this.tellMoved(moved); this.tellFilled(filled);
    return true;
  }
  // A save from before the class tree has just been changed over (rpg/moveover.js moveSave), or one that was still waits
  // for its player to choose a people: said once, in the journal and on the screen (ui/newcreate.js).
  tellMoved(moved) {
    const S = this.S;
    if (!OVERHAUL || !S || (!moved && !S.raceAsk)) return;
    if (moved) {
      this.refreshPlayerModel();
      S.journal.push({ t: S.t, important: true, text: moved.again ? `You have the levels you had before the class tree back: level ${moved.player}. Choose a class for each of the ${S.player.pendingLevels} still open on your character sheet. ${S.player.regain} of them need no mentor.` : `The classes have changed, and you are still level ${moved.player}: choose a class for every one of your levels again, on your character sheet. No mentor is needed for them. Your gear, money, guild, land and companions are all still yours.${moved.people.length ? ` ${moved.people.map(([n, l]) => `${n} (level ${l})`).join(', ')} ${moved.people.length > 1 ? 'keep their levels' : 'keeps their level'}, in the new classes, and can have them chosen again once from the character sheet.` : ''}` }); // (the window says it too: no toast over it)
    }
    this.ui.openMoved?.(moved);
  }
  // Every class teaches something at every other level, and some of yours did not when those levels were taken: said once,
  // and the player's own can be chosen there and then (ui/newcreate.js openFilled).
  tellFilled(filled) {
    if (!filled?.length) return;
    this.S.journal.push({ t: this.S.t, important: true, text: `Every class teaches something at every other level now, and there is more to learn in the ones you have: ${filled.map(({ c, n }) => `${c === this.S.player ? 'you' : c.name} ${n}`).join(', ')}. Choose each on that character's sheet (Character, Classes).` });
    if (!this.battle && !this.ui.modal) this.ui.openFilled?.(filled);
  }
  chooseNewRace(race) {
    const S = this.S, from = S.raceAsk, c = from && MOV.chooseRace(S, race);
    if (!c) return false;
    c.look = BB.tidyLook(c.look, from, c.sex, race, c.sex);
    this.redressed(c);
    this.journal(`You are ${/^[aeiou]/i.test(RACES[race].name) ? 'an' : 'a'} ${RACES[race].name.toLowerCase()} now, and always were.`, true);
    this.autosave('race', true);
    return true;
  }
  // The whole save as it was before the class tree, kept once in this browser beside the changed one (a world's, or a
  // game's by when it was begun; the latest of them), in case anything about the change should have to be undone.
  keepOld(S) {
    if (!OVERHAUL || PREVIEW || !S?.player || S.player.tv) return;
    const k = `overlord_nw_before_${S.coop?.id || S.created || 0}`;
    try { if (!((store.json(k)?.t ?? -1) >= S.t)) store.set(k, JSON.stringify(S)); } catch { /* no room for it */ }
  }
  deleteSave(slot) { const P = this.savePrefix(); store.del(P + slot); store.del(P + slot + '_meta'); this.cloudSync?.deleted(slot); }
  // A save as a file (game/saveio.js): a slot's save, or (slot null) the game you are playing right now.
  // Resolves null when there is nothing to export.
  async exportSave(slot = null) {
    if (slot == null) {
      if (!this.S || this.mode === 'battle' || this.tomb) return null;
      const meta = metaFor(this.S, this.placeName());
      return { text: packSave(this.serialize(), meta), meta };
    }
    if (this.slotMeta(slot)?.remote) {
      const r = await this.cloud.fetch(slot);
      return r ? { text: packSave(r.data, r.meta), meta: r.meta } : null;
    }
    const P = this.savePrefix(), data = store.get(P + slot), meta = store.json(P + slot + '_meta');
    if (!data || !meta) return null;
    return { text: packSave(data, meta), meta };
  }
  // A save read from a file goes into a slot; it is loaded from there like any other.
  importSave(slot, S, meta) {
    const data = JSON.stringify(S), P = this.savePrefix(), m = { ...meta, real: Date.now(), imported: true, ver: newVer() };
    try {
      try { store.set(P + slot, data); } catch {
        this.makeRoom();
        try { store.set(P + slot, data); } catch {
          for (const k of ['auto3', 'auto2']) { store.del(P + k); store.del(P + k + '_meta'); }
          store.set(P + slot, data);
        }
      }
      store.set(P + slot + '_meta', JSON.stringify(m));
    } catch {
      if (!this.cloud?.account) throw new Error('There is no room left in this browser\'s storage. Delete a save first.');
      store.del(P + slot); store.del(P + slot + '_meta');
      this.cloud.saved(slot, { data, meta: m });
      return true;
    }
    this.cloud?.saved(slot);
    return true;
  }

  // ------------------------------------------------------------------ player model
  // A player who is one of the guests (sim/asguest.js): Rimuru's shape goes by his level and his wishes, and what each of
  // them comes by on the way is in the pack once they are strong enough for it.
  guestGrows() {
    const S = this.S, c = S?.player;
    if (!playsAs(S)) return;
    if (shapeOf(c) && c.preset === 'rimuru_human' && !c.hadHuman) {
      c.hadHuman = 1;
      this.journal('You can take a human shape now, and nobody in town will look at you twice while you wear it. You can go back to being a slime whenever you like (Character).', true);
    }
    for (const t of comesBy(S)) this.journal(t, true);
  }
  // Between the slime and the human shape, from level 5 (Character sheet)
  switchShape() {
    const c = this.S.player;
    c.preferHuman = c.preset === 'rimuru';
    this.refreshPlayerModel();
  }
  refreshPlayerModel() {
    const P = this.player;
    if (P.model) { this.r.scene.remove(P.model); disposeModel(P.model); }
    this.guestGrows();
    P.model = modelForChar(this.S.player, true);
    this.r.scene.add(P.model);
    this.entities.syncCompanions?.();
  }

  // ------------------------------------------------------------------ explore loop
  updateExplore(dt) {
    const S = this.S, P = this.player, inp = this.input, pos = P.body.pos;
    const free = this.mode === 'explore' && !this.ui.modalOpen();
    // fallen in a co-op world (game/coopdeath.js): lying where you fell until raised, or until you wake at the temple
    if (S.coop && this.coop?.death) this.coop.death.frame();
    // Camera control
    if (free || this.mode === 'explore' || this.mode === 'down') {
      this.camera.yaw -= inp.look.dx * 0.005 * this.settings.sens;
      this.camera.pitch = clamp(this.camera.pitch + inp.look.dy * 0.004 * this.settings.sens * (this.settings.invertY ? -1 : 1), -0.6, 1.35);
      this.camera.dist = clamp(this.camera.dist + inp.zoom * 0.6, 1.5, 14);
    }
    // Movement (none while you ride on your wagon: jump to climb down)
    let wish = { x: 0, z: 0 };
    const aboard = this.aboard;
    this.updateRiding();
    this.tuckDragons();
    const ax = free && !aboard ? inp.axis() : { x: 0, y: 0, mag: 0 };
    const running = !inp.keys.has('Shift') && !this.walkMode; // hold Shift, or toggle walking (Z, or the footprints button)
    if (ax.mag > 0.05) {
      const yaw = this.camera.yaw;
      const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
      const sp = (running ? 6.2 : 2.6) * (ax.mag > 0.9 || !inp.touch ? 1 : 0.5 + ax.mag * 0.5) * this.moveMul();
      wish = { x: (fx * ax.y + rx * ax.x) * sp, z: (fz * ax.y + rz * ax.x) * sp };
      P.yaw = Math.atan2(wish.x, wish.z);
    }
    const jump = free && (inp.was(' ') || this.ui.consumeJump?.());
    // lying asleep on the ground (a co-op world, Game.doze): moving or jumping gets you up
    if (this.dozing && (this.mode !== 'explore' || ax.mag > 0.05 || jump)) this.wake();
    const fly = this.flyTime > 0;
    if (fly) this.flyTime -= dt;
    const previous = { x: pos.x, z: pos.z };
    const wasGround = P.body.onGround;
    if (aboard && jump) aboard.alight();
    const held = inp.keys.has(' ') || this.ui.jumpHeld, mountOf = this.riding ? HR.HORSES[S.horse?.kind] : null;
    this.horseGifts(P.body, mountOf, jump && !fly, free && held);
    if (!aboard) stride(this.world, P.body, wish, dt, { unwedge: true, jump: jump && !fly, swimUp: free && held, fly, flyUp: held ? 1 : inp.keys.has('c') ? -1 : 0 });
    const spd = Math.hypot(P.body.vel.x, P.body.vel.z);
    // how long it has been at a gallop without a check (rpg/horses.js builds)
    this.gallop = mountOf && spd > 4 && spd > Math.hypot(wish.x, wish.z) * 0.6 ? (this.gallop || 0) + dt : Math.max(0, (this.gallop || 0) - dt * 6);
    this.rideRate = spd;
    P.state = this.mode === 'down' ? 'dead' : aboard ? 'sit' : this.riding ? 'ride' : P.body.inWater ? 'swim' : spd > 4 ? 'run' : spd > 0.4 ? 'walk' : this.dozing ? 'sleep' : this.resting ? 'sit' : 'idle';
    this.rideState = spd > 4 ? 'run' : spd > 0.4 ? 'walk' : 'idle'; // the horse's gait under you
    if (this.sound?.ctx) this.footsteps(dt, spd, jump && wasGround && !fly, wasGround, P.body.fallSpeed || 0);
    if (P.body.fallSpeed > 17 && !fly && !mountOf?.leap && !mountOf?.wings && !ITEMS[rootOf(S.player.equip?.off)]?.noFall) { /* (Raincheck held: no harm from a fall) */ const d = Math.round((P.body.fallSpeed - 16) * 4); S.player.hp = Math.max(1, S.player.hp - d); this.ui.toast(`You land hard (-${d} HP).`); }
    P.body.fallSpeed = 0;
    if (pos.y < 2) { pos.y = this.world.surfaceY(Math.floor(pos.x), Math.floor(pos.z)); }
    const edge = this.world.gen.margin || 1; // a foreign city's map stops short of its own edge
    pos.x = clamp(pos.x, edge, this.world.X - 1 - edge); pos.z = clamp(pos.z, edge, this.world.Z - 1 - edge);
    if (this.convoy) this.convoy.update(dt); // your wagon on the road, or waiting outside a foreign city (game/convoy.js)
    this.loneUpdate(dt); // and the wagons you sent alone, where they are on their roads (game/lonewagon.js)
    P.model.position.set(pos.x, pos.y, pos.z);
    // in the saddle: sat on the horse's back, rising and falling with its stride
    if (this.riding) P.model.position.y += HR.seatOf(S.horse) + (this.entities.horse?.model.userData.rig?.body.position.y || 0);
    P.model.rotation.y = P.yaw;
    animate(P.model, dt, P.state); fitGel(this.world, P.model, pos, dt, !!this.riding || !!aboard);

    // Time flows while exploring
    // (in a co-op world the clock never stops: not for menus, conversations or anything else: docs/ONLINE.md)
    if (this.mode === 'explore' && !this.ui.modalOpen() || S.coop && this.mode !== 'dead') this.advanceTime(dt * this.coopScale(), { realtime: true });
    if (this.city?.road) this.roadTick(dt);
    // an event or a pack that caught you can start a battle partway through this frame: the battle owns the
    // camera and the models from then on, so the rest of the explore frame must not run
    if (this.mode === 'battle') return;
    this.entities.update(dt);
    if (this.mode === 'battle') return;
    (this.signs ||= new Signs(this)).update(dt); // what a mentor sent you to find, or to go after
    this.warpFrame(dt); // a teleport in the middle of happening (render/warp.js)
    this.horseSniffs(dt);
    this.ttNight?.frame(dt, free); // Trap Trick on her perch: are you looking at her? (game/ttnight.js)
    this.wteams?.update(dt); // the teams of the road near you (game/wteams.js)
    if (this.mode === 'battle') return;
    const meet = free && !(performance.now() < (this.meetHold || 0)); // (held while one of them has something else to do first: game/rivals.js)
    if (S.npcs.rimuru?.traveler && meet) meetRimuru(this);
    if (S.npcs.rudeus?.traveler && meet) meetRudeus(this);
    if (S.npcs.hellsing?.traveler && meet) meetHellsing(this);
    if ((S.npcs.gojo?.traveler || S.npcs.sukuna?.traveler) && meet) meetSorcerers(this);
    if (S.npcs.frieren && meet) meetGuest(this,bloom);
    if (this.mode === 'cinema') return;
    if (free) rivalTick(this); // Gojo and Sukuna, while they are with you (game/rivals.js)
    if (S.npcs.hellsing && free) HU.hunterTick(this); // the work you share with Hellsing, and what he has to say to you (game/hunter.js)
    if (this.mode === 'battle') return;
    this.live?.update(dt);
    if (this.mode === 'battle') return;
    this.cineWorld?.frame(dt, previous); // world events: their guards, places to watch from, one you watch live (js/cine/world.js)
    if (this.mode === 'battle' || this.mode === 'cinema') return;
    this.updateCamera(dt);
    this.tt?.update(dt); // Trap Trick's places: her scene, her townsfolk, her doors (game/ttland.js)
    this.envUpdate(dt);
    this.r.updateChunks(this.world, pos.x, pos.z, 5);
    if (this.mode === 'explore' && free) {
      if (inp.was('e') || inp.was('Enter') || this.ui.consumeInteract?.()) this.interact();
      if (inp.was('l')) this.toggleLantern();
      if (inp.was('z')) this.toggleWalk();
      for (const c of inp.clicks) if (!inp.touch) { /* clicks on world are used for camera only */ void c; }
    }
    // Periodic checks
    this.checkT = (this.checkT || 0) - dt;
    if (this.checkT <= 0 && this.mode === 'explore') { this.checkT = 1; this.periodic(); }
    // while a scene, a battle or a menu holds you, where you are still shows (no banner): carried down a stair or
    // through a trap in the middle of a scene, the corner of the screen says where you have been put
    else if (this.checkT <= 0 && this.S && this.mode !== 'title') { this.checkT = 1; this.quietRegion(); }
    if (this.tomb && this.mode === 'explore') this.tomb.check(); // inside the Tomb, where you walk matters at once
    if (this.court && this.mode === 'explore') this.court.check(); // at court: up the carpet to the throne
    this.ui.updatePrompt?.(this.mode === 'explore' ? this.promptText() : null);
  }
  // A cutscene (game/cutscene.js) has the camera: you, and the people about you, go on moving as it says, and the
  // world goes on being drawn round where the camera is.
  updateCutscene(dt) {
    const cs = this.cine, P = this.player;
    if (!cs) { this.mode = 'explore'; return; }
    cs.update(dt, this.r.camera);
    P.model.position.set(P.body.pos.x, P.body.pos.y, P.body.pos.z);
    P.model.rotation.y = P.yaw; P.model.visible = true;
    animate(P.model, dt, P.state); fitGel(this.world, P.model, P.body.pos, dt);
    this.entities.update(dt);
    this.envUpdate(dt);
    // the lights go down when it says so (the master of the Tomb rising), and come back up
    this.r.hemi.intensity *= cs.light ?? 1; this.r.sun.intensity *= cs.light ?? 1;
    this.r.setCutaway(null);
    this.r.updateChunks(this.world, cs.eye.x, cs.eye.z, 5);
  }
  // A cinematic (js/cine): c is a compiled scene (compile.js compileScene). o: { live (you keep your feet and your
  // camera, the world goes on), persist (blocks it changes are kept and saved), observer {x, y, z}, seek (seconds
  // in), preview, onEnd({ skipped, vars }), onStep }. Returns the CinemaPlayer.
  playCinema(c, o = {}) {
    if (this.cinema) this.cinema.finish(true);
    const live = !!o.live, fov = this.r.camera.fov;
    const P = new CinemaPlayer(this, c, { world: this.world, live, preview: !!o.preview, persist: !!o.persist, eventId: o.eventId, observer: o.observer, onStep: o.onStep,
      onEnd: (r) => {
        if (this.cinema === P) this.cinema = null;
        if (!live) {
          this.r.camera.fov = fov; this.r.camera.updateProjectionMatrix(); this.r.flash = 0;
          if (this.mode === 'cinema') this.mode = 'explore';
          this.ui?.showHUD?.();
          if (this.camera) this.camera.yaw = Math.atan2(this.r.camera.position.x - this.player.body.pos.x, this.r.camera.position.z - this.player.body.pos.z);
        }
        o.onEnd?.(r);
      } });
    if (o.seek) P.seek(o.seek);
    this.cinema = P;
    if (!live) { this.ui?.close?.(true); this.mode = 'cinema'; this.ui?.hideHUD?.(); this.input.clearMove(); }
    return P;
  }
  // a cinematic has the camera: the world goes on round it (the clock waits: world.js moves it on afterwards)
  updateCinema(dt) {
    const P = this.cinema, me = this.player;
    if (!P) { this.mode = 'explore'; this.ui?.showHUD?.(); return; }
    P.update(dt);
    if (this.mode !== 'cinema') return;
    // the menu that started it may close after it began, and bring the HUD back with it
    if (this.ui?.hud && !this.ui.hud.classList.contains('hidden')) this.ui.hideHUD();
    me.model.position.set(me.body.pos.x, me.body.pos.y, me.body.pos.z);
    me.model.rotation.y = me.yaw; animate(me.model, dt, 'idle');
    this.entities.update(dt);
    this.envUpdate(dt);
    this.r.hemi.intensity *= P.light ?? 1; this.r.sun.intensity *= P.light ?? 1;
    this.r.setCutaway(null);
    this.r.updateChunks(this.world, P.eye.x, P.eye.z, 5);
  }
  openStage(scene) { return (this.stage || this.stageView).enter(scene); }
  footsteps(dt, spd, jumped, wasGround, fall) {
    const b = this.player.body, pos = b.pos;
    if (jumped) this.sfx('jump');
    if (!wasGround && b.onGround && fall > 6) this.sfx('land', { speed: fall });
    if (b.inWater && !this.wasWater && fall > 2) this.sfx('splash');
    this.wasWater = b.inWater;
    const stride = spd > 4 ? 2.1 : 1.25;
    if ((b.onGround || b.inWater) && spd > 0.5) {
      this.stepAcc = (this.stepAcc || 0) + spd * dt;
      if (this.stepAcc >= stride) {
        this.stepAcc = 0;
        const blk = this.world.getBlock(Math.floor(pos.x), Math.floor(pos.y - 0.2), Math.floor(pos.z));
        this.sound.step(blk, { water: b.inWater, run: spd > 4 });
      }
    } else this.stepAcc = stride * 0.8; // the first step after stopping comes quickly
  }
  moveMul() {
    let m = 1;
    const w = CH.invWeight(this.S.inv);
    if (w > this.weightLimit()) m *= 0.7;
    if (this.S.player.injured) m *= 0.9;
    if ((this.S.marchUntil || 0) > this.S.t) m *= 1.25; // Quick March
    const p = this.player?.body.pos;
    if (this.riding && p) m *= HR.rideSpeed(this.S.horse, this.inStreets(p), this.S.t, { rain: this.weather?.rain, gallop: this.gallop || 0 }); // your horse (rpg/horses.js)
    else if (CR.withYou(this.S, 'mount') && !this.interior() && p) { if (!this.placeAt(p.x, p.z)) m *= 1.4; }
    if (outAsDragon(this.S.player)) m *= DRAGON_PACE;
    if (this.player?.body.inWater && RACES[this.S.player.race]?.swim) m *= 1.6; // lizardmen are built for the lake
    return m;
  }
  // how close monsters notice you from: rogues and small sneaky races get closer
  stealthMul() {
    const c = this.S.player, S = this.S;
    if ((S.unknowableUntil || 0) > S.t) return 0.05; // Perfect Unknowable: nothing perceives you
    return (CH.thiefLevels(c) ? 0.7 : 1) * (RACES[c.race]?.stealth || 1) * (outAsDragon(c) ? HR.NOTICED : this.riding ? HR.noticedOf(S.horse) : 1) * ((S.odorlessUntil || 0) > S.t ? 0.5 : 1);
  }
  // How much you carry before it slows you: 60, and 40 more while a Floating Board follows you.
  // what you can carry: 60, more under Floating Board, and more with an Infinite Backpack (data/canon_items.js; one
  // bag counts, however many you have)
  weightLimit() {
    const bag = Math.max(0, ...(this.S?.inv || []).map((s) => ITEMS[s.id]?.carryWeight || 0));
    return 60 + ((this.S?.boardUntil || 0) > (this.S?.t || 0) ? 40 : 0) + bag + (HR.carryOf(this.S?.horse) && this.horseWithYou() ? HR.carryOf(this.S.horse) : 0);
  }
  // Inside a roofed building: returns the cutaway box and height, cached per block the player stands in.
  interior() {
    const pos = this.player.body.pos;
    const x = Math.floor(pos.x), y = Math.floor(pos.y), z = Math.floor(pos.z);
    const key = x + ',' + y + ',' + z;
    if (this.intKey === key) return this.intCache;
    this.intKey = key;
    // a roof anywhere overhead, up to a hall's high-pitched ridge (the guild's is ten blocks over its floor): a
    // shorter look counted the middle of a tall hall as outdoors, and the camera flipped in and out as you crossed it
    let roof = false;
    for (let dy = 2; dy <= 16 && !roof; dy++) if (this.world.isSolid(x, y + dy, z)) roof = true;
    // down in your guild's undercroft (world/structures.js): its vault cuts away like a room's ceiling (it is a
    // block higher than a house's rooms, so the cut is too)
    const base = this.S.flags['guild.base'], uc = roof && base && this.world.plan.buildings[base]?.undercroft;
    if (uc && y < uc.floorY && x >= uc.box[0] && x <= uc.box[2] && z >= uc.box[1] && z <= uc.box[3]) {
      this.intCache = { bid: base, box: { x0: uc.box[0], z0: uc.box[1], x1: uc.box[2] + 1, z1: uc.box[3] + 1 }, y: y + 3.9 };
      return this.intCache;
    }
    const bid = roof ? this.buildingAt(x, z) : null;
    const bb = bid && this.world.plan.buildings[bid].bbox;
    // A building's box is its walls and one block more all round, for the eaves (buildingAt finds the building whose
    // walls you are inside first). Out in the street under the eaves you are not indoors: only past the wall line
    // (on the threshold of a doorway is still outside).
    const within = bb && x > bb[0] && x < bb[3] && z > bb[2] && z < bb[5];
    this.intCache = within ? { bid, box: { x0: bb[0], z0: bb[2], x1: bb[3] + 1, z1: bb[5] + 1 }, y: y + 2.9 } : null;
    return this.intCache;
  }
  camTest(ins) {
    if (!ins) return undefined;
    const B0 = ins.box;
    return (b, x, y, z) => BLOCKS[b].solid && !(y + 0.5 > ins.y && x >= B0.x0 && x < B0.x1 && z >= B0.z0 && z < B0.z1);
  }
  updateCamera(dt) {
    const cam = this.r.camera, pos = this.player.body.pos, C = this.camera;
    const ins = this.interior();
    this.r.setCutaway(ins?.box || null, ins?.y);
    // Indoors the camera rises over the cut-away walls and looks down into the room.
    const basePitch = ins ? Math.max(C.pitch, 0.82) : C.pitch;
    const wantDist = ins ? clamp(C.dist, 4.5, 8) : C.dist + (this.riding ? clamp(((this.rideRate || 0) - 12) * 0.08, 0, 1.8) : 0); // (it falls back a little behind a fast horse)
    const target = new THREE.Vector3(pos.x, pos.y + (this.riding ? 1.55 + HR.seatOf(this.S.horse) : 1.55), pos.z);
    const test = this.camTest(ins);
    const dirFor = (p) => new THREE.Vector3(Math.sin(C.yaw) * Math.cos(p), Math.sin(p), Math.cos(C.yaw) * Math.cos(p));
    const clear = (p, len) => { const v = dirFor(p); return !this.world.raycast(target.x, target.y, target.z, v.x, v.y, v.z, len, test); };
    // Against a wall indoors the camera looks down more steeply rather than pressing into the wall. How steep is
    // worked out from where you stand and which way the camera faces, never from where the camera is now, and it
    // rises at once but only settles lower once the lower view has stayed clear (with room to spare) for a moment:
    // otherwise it would see the wall, rise, find the way clear, sink back into the wall, and bob up and down.
    if (!ins || ins.bid !== this.camRoom) { this.camRoom = ins?.bid || null; this.camLift = basePitch; this.camLiftT = 0; }
    if (ins) {
      const steps = [basePitch, 1.05, 1.25, 1.42].filter((p) => p >= basePitch);
      const need = (len) => steps.find((p) => clear(p, len)) ?? steps[steps.length - 1];
      const up = need(wantDist + 0.3);
      if (up >= this.camLift) { this.camLift = up; this.camLiftT = 0; }
      else {
        const down = need(wantDist + 1.2);
        if (down < this.camLift && (this.camLiftT += dt) > 0.5) { this.camLift = down; this.camLiftT = 0; }
        else if (down >= this.camLift) this.camLiftT = 0;
      }
    }
    const wantPitch = ins ? Math.max(basePitch, this.camLift) : basePitch;
    this.camPitchEff = this.camPitchEff == null ? wantPitch : this.camPitchEff + (wantPitch - this.camPitchEff) * Math.min(1, dt * (wantPitch > this.camPitchEff ? 8 : 3));
    const pitch = this.camPitchEff;
    const dir = dirFor(pitch);
    let d = wantDist;
    const hit = this.world.raycast(target.x, target.y, target.z, dir.x, dir.y, dir.z, d + 0.3, test);
    if (hit) d = Math.max(0.3, hit.dist - 0.25);
    if (this.tt) d = this.tt.camLimit(target, dir, d); // her walls and ceilings are not blocks
    this.camSmooth = this.camSmooth == null ? d : this.camSmooth + (d - this.camSmooth) * Math.min(1, dt * (d < this.camSmooth ? 20 : 4));
    cam.position.copy(target).addScaledVector(dir, this.camSmooth);
    cam.lookAt(target);
    this.player.model.visible = this.camSmooth > 0.9 && this.mode !== 'battle'; // in battle the battle model is you
  }
  envUpdate() {
    const S = this.S;
    if (!S) return;
    const pos = this.player.body.pos;
    const region = !this.city && katzeMask(pos.x, pos.z) > 0.45 ? 'katze' : '';
    // the Tomb has its own skies: the Fifth Floor's is white and still, the Sixth Floor's a made sky that keeps the
    // hours (the sun and the stars still go over it), and the Tenth Floor has none
    let w = this.tomb ? { rain: 0, cloud: 0.5, fog: 0, label: this.city.gen.regionName(pos.x, pos.z).includes('Fifth') ? 'The Glacier\'s white sky' : this.city.gen.regionName(pos.x, pos.z).includes('Sixth') ? 'The Sixth Floor\'s made sky' : this.city.gen.regionName(pos.x, pos.z).includes('Eighth') ? 'The Eighth Floor\'s sky' : this.city.gen.regionName(pos.x, pos.z).includes('Seventh') ? 'The heat of the lava' : 'Deep underground' } : weatherAt(S.t, region);
    if (!this.tomb && (S.clearSkyUntil || 0) > S.t) w = { ...w, rain: 0, fog: 0, cloud: Math.min(w.cloud || 0, 0.15), label: 'Clear (Control Weather)' };
    this.weather = w;
    const tl = this.tomb && this.tombLight(), h = tl ? 12 : hourOf(S.t);
    const race = RACES[S.player.race];
    const under = this.world.topY(Math.floor(pos.x), Math.floor(pos.z)) > pos.y + 3;
    // indoors or underground the rain falls outside, not round you
    const shelter = !!this.interior() || pos.y + 2 < this.groundHeight(pos.x, pos.z);
    // under a mountain (the dwarves' cavern): the far dark is dark, not the sky's colour, and the sun does not reach
    const cave = this.world.gen.underground?.(pos.x, pos.z) ? 1 : 0;
    if (cave) w = this.weather = { ...w, label: 'Under the mountain' };
    this.r.updateEnv(h, { ...w, storm: w.rain > 0.75 }, { mist: region === 'katze' ? 0.8 : 0, nightVision: race.darkvision ? 0.75 : 0, shelter: shelter || !!cave, cave, under: tl?.under });
    const lamp = S.lantern && CH.invCount(S.inv, 'lantern') > 0 ? 9 : (S.lightUntil || 0) > S.t ? 11 : 0;
    // a torch somebody else is holding in the dark (game/raid.js: Heavy Masher's in the Black Capsule)
    const torch = this.tomb?.torch;
    if (torch && !lamp) this.r.setPlayerLight(torch, torch.r);
    else this.r.setPlayerLight(pos, lamp || (under && race.darkvision ? 0 : 0));
  }
  // The light of the Tomb's floors under rock. No hour of the day reaches them: what lights them (lamps, the Glacier's white
  // sky, the lava) burns the same at midnight as at noon. Null on the Sixth and the Eighth, whose skies keep the hours.
  tombLight() {
    const p = this.player.body.pos, n = this.city?.gen.regionName(p.x, p.z) || '';
    if (/Sixth|Eighth/.test(n)) return null;
    return { under: /Seventh/.test(n) ? LAVA_LIGHT : null };
  }
  toggleLantern() {
    if (!CH.invCount(this.S.inv, 'lantern')) { this.ui.toast('You have no lantern.'); return; }
    this.S.lantern = !this.S.lantern;
    this.ui.toast(this.S.lantern ? 'Lantern lit.' : 'Lantern shuttered.');
  }

  // ------------------------------------------------------------------ clock & simulation
  advanceTime(sec, o = {}) {
    const S = this.S;
    if (S.coop && !o.sharedSleep) {
      // Outside unanimous sleep the clock never jumps, for anyone: what took time (sleeping, a watch, a trip, crafting) happens
      // at once, and you are rested as if the hours had gone by (docs/ONLINE.md Time)
      if (!o.realtime) { this.regen(sec, o.sleeping); return true; }
      // a guest's clock follows the host's (game/coop.js guestTime)
      const tg = this.coop?.guest ? this.coop.guestTime() : null;
      if (tg != null) sec = Math.max(0, Math.min(sec * 2, tg - S.t));
      if (o.noTick) { S.t += sec; this.simAcc += sec; this.regen(sec, false); return true; }
    }
    let left = sec;
    // (a guest: the host's messages move the clock on (game/coop.js clock), and the minutes it moved count here)
    if (S.coop && left <= 0 && this.simAcc >= 60) { this.simAcc = 0; this.simTick(); }
    while (left > 0) {
      const step = Math.min(left, 60);
      S.t += step; left -= step;
      this.simAcc += step;
      this.regen(step, o.sleeping);
      if (this.simAcc >= 60) {
        this.simAcc = 0;
        this.simTick();
        if (o.sharedSleep && !this.coop.guest && (this.mode !== 'explore' || this.storyDue())) return false;
        if (o.storyWakes && this.storyDue()) return false;
        if (o.interruptible && this.interrupt) { this.interrupt = false; return false; }
      }
    }
    return true;
  }
  regen(sec, sleeping) {
    if (this.S.coopDown) return; // down in a co-op world (game/coopdeath.js): nobody mends lying there
    const c = this.S.player;
    const all = [c, ...this.S.party.map((id) => this.S.companions[id])];
    // asleep in a bed or bedroll; asleep anywhere else, as the clock runs (a co-op world: Game.doze); awake
    const [hpR, mpR] = sleeping ? [0.14, 0.16] : this.dozing ? DOZE_RATE : [0.03, 0.05];
    const mends = HR.mendsOf(this.S.horse) > 1 && this.horseWithYou() ? HR.mendsOf(this.S.horse) : 1; // (a blessed horse beside you: rpg/horses.js)
    for (const ch of all) {
      if (!ch) continue;
      const d = CH.derived(ch);
      const f = sec / HOUR;
      ch.hp = Math.min(d.maxHp, ch.hp + d.maxHp * f * hpR * mends);
      ch.mp = Math.min(d.maxMp, ch.mp + d.maxMp * f * mpR);
      ch.sp = Math.min(d.maxSp, ch.sp + d.maxSp * f * 0.6);
    }
  }
  // Whether this game runs the world itself: solo, or as a co-op world's host (or alone in one). A guest's world is
  // the host's (game/coop.js): it runs only what is the guest's own.
  runsWorld() { return !this.coop?.guest; }
  simTick() {
    MT.tick(this, 60); // places a mentor sent you to (game/mentortalk.js)
    const S = this.S;
    // (a co-op world: the host's game runs the story but for the events other players have; a guest's runs just
    // those it has, game/coopstory.js)
    const so = S.coop ? this.coop?.story?.directorOpts() : null;
    if (this.runsWorld()) {
      runDirector(this, S.t, so || {});
      this.cineWorld?.tick(); // world events: announced, begun, and played out unseen when nobody watched
    } else if (so?.only?.size) runDirector(this, S.t, so);
    const day = dayOf(S.t), hour = Math.floor(hourOf(S.t));
    if (hour !== S.lastHour) { S.lastHour = hour; this.hourly(hour); }
    if (day !== S.lastDay) { S.lastDay = day; this.daily(day); if (this.city?.region === 'holy_north') northSettle(S); }
  }
  hourly(hour) {
    const S = this.S;
    if (S.coop) this.coop?.vote?.snapshot(); // the world as it is at dawn, kept for a rewind (game/coopvote.js)
    if (S.coop) this.coop?.away?.hourly(); // the members who are offline: what their characters do this hour (game/coopaway.js)
    if (S.coop) this.coop?.hire?.hourly(); // commissions between players: days paid, contracts run out (game/coophire.js)
    if (S.coop) this.ownBoard(); // the guild's board as it stands for you this morning
    if (this.runsWorld()) this.worldHourly(hour);
    else if (S.companions.frieren && S.npcs.frieren?.inParty) travelHour(this,hour);
    if (!this.runsWorld() && S.companions.trap_trick && S.npcs.trap_trick?.inParty) trickHour(this, hour); // (her three days, in a world someone else runs)
    const rc=S.companions.rimuru;
    if(rc && S.npcs.rimuru && !rc.waitAt && S.npcs.rimuru.inParty) {
      appearance(S.npcs.rimuru,rc,rc.preferHuman ?? (hour>=7 && hour<19));
    }
    this.checkDeadlines(); // what was due and is not done (sim/dues.js)
    this.fallCheck();
    this.wteams?.hourly(); // the teams of the road: their doings, prices on the evil ones, a hire run out (game/wteams.js)
    this.careersHourly();
    this.horseHeals();
    this.lairHourly();
    this.nazarickHourly();
    // room rental expiry
    if (S.room && S.t >= S.room.until) { this.ui.toast('Your room rental has ended.'); S.room = null; }
    // buildings on your land go up (rpg/estate.js)
    this.estateHourly();
    // creations that take days finish
    for (const [id, m] of Object.entries(S.made || {})) if (m.pending && S.t >= m.pending) {
      m.pending = 0;
      const c = S.companions[id];
      this.journal(`${c.name} is ready: your ${CR.NPC_TYPES[m.job]?.name.toLowerCase() || 'creation'} awaits your orders${CR.NPC_TYPES[m.job]?.where === 'base' ? ' at home' : ''}.`, true);
      if (m.job === 'fighter') { if (S.party.length < this.maxParty()) { S.party.push(id); this.entities.syncCompanions?.(); } else m.job = null; }
    }
  }
  // In a co-op world the guild's request board is each player's own (not shared: game/coopsync.js): every morning at
  // six it is put up afresh for their own plate, so an Iron plate in a world with a Mithril still finds Iron work, and
  // what one player takes is gone from their board only. The adventurer teams take work off it only in the game that
  // keeps the world's teams (the host's).
  ownBoard() {
    const S = this.S, day = Math.floor((S.t - 6 * HOUR) / DAY);
    if (!S.coop || (S.boardOwn && S.boardDay === day)) return false;
    if (!S.boardOwn || !Array.isArray(S.board)) { S.board = []; S.boardOwn = 1; } // the board shared before, put up for the host's plate, comes down
    delete S.coopRanks; delete S.boardFor;
    Q.refreshBoard(S, S.t, day * 31 + 7 + (hashStr(this.coop?.meKey || S.player?.name || '') % 100003), { teams: this.runsWorld() });
    S.boardDay = day;
    return true;
  }
  // What the hour brings to the world (rival teams, the board, the story's people), run once for everyone in it.
  worldHourly(hour) {
    rimuruHour(this,hour);
    travelHour(this,hour);
    trickHour(this, hour, this.talkingEnt?.npcId === 'trap_trick' || !!this.offStage?.('trap_trick')); // sim/traptrick.js
    HU.hunterHour(this, hour); // sim/hellsing.js
    const S = this.S;
    const scholar=S.npcs.rudeus;
    if(scholar?.traveler && !this.coop?.greyratIntro?.session && hour===18 && scholar.studyDay!==Math.floor(S.t/86400)){scholar.studyDay=Math.floor(S.t/86400);research(scholar);}
    roamHour(S, hour, (id) => id === HS_ID || (id==='rudeus' && (this.coop?.greyratIntro?.session || this.coop?.rudeus?.lock)) || (['gojo', 'sukuna'].includes(id) && (this.coop?.[id]?.lock || this.coop?.pairIntro?.session)) || this.talkingEnt?.npcId === id || !!this.offStage?.(id)); // those of the story you let go (sim/roamers.js)
    // the rival teams (rpg/rivals.js): paid for their own jobs, promoted, broken up; and the races they win
    for (const l of RV.hourly(S, S.t)) { this.journal(l.text); if (l.chronicle) this.chronicle(l.text, 'erantel'); if (l.rumor) this.rumor('rival_' + dayOf(S.t) + '_' + l.text.length, l.text.charAt(0).toLowerCase() + l.text.slice(1), 'erantel'); }
    for (const { q, team } of RV.racesLost(S, S.t)) {
      const up = RV.rivalWins(S, q, S.t), tm = S.teams[team];
      this.failQuest(q, `${tm.name} brought it in first, and the guild paid them.`);
      if (up) { this.journal(up.text); this.chronicle(up.text, 'erantel'); }
    }
    // the other teams come back from their jobs
    for (const tm of Object.values(S.teams)) if (!tm.rival && tm.status === 'quest' && tm.until && S.t >= tm.until) { tm.status = 'town'; tm.until = 0; }
    if (hour === 6) {
      if (!S.coop) Q.refreshBoard(S, S.t, dayOf(S.t) * 31 + 7); // (in a co-op world each player puts up their own: ownBoard)
      // the teams you know: one may ask you along on a job, or pin one to the board for anyone to share (sim/teamup.js)
      for (const a of TU.daily(S, S.t, dayOf(S.t) * 53 + 11)) {
        const tm = S.teams[a.team], who = S.npcs[TU.TEAMUP[a.team].voice];
        if (a.kind === 'ask') this.journal(a.team === 'bluerose' ? `Word from the capital: ${who?.name || tm.name} of ${tm.name} would like another blade on a job. Find them at their inn in the next few days if you want in.` : `${who?.name || tm.name} of ${tm.name} is looking for you: they have a job and want another blade on it. Find them in the next few days if you want in.`, true);
        else if (a.kind === 'post') this.journal(`${tm.name} have pinned a job to the guild's board for anyone who wants to share it: ${a.q.title.replace(/^[^:]*: /, '')}.`);
      }
    }
    this.settleCanon();
  }
  daily(day) {
    const S = this.S;
    if (this.runsWorld()) {
      SOC.tickMarkets(S);
      // what the Floor Guardians' orders start in the world today (data/named_days.js): word of it gets about
      for (const r of ordersStarting(day, S.arcsDone)) this.rumor(r.id, r.text, r.who === 'cocytus' ? 'greenclaw' : r.who === 'albedo' || r.who === 'mare' ? 'erantel' : 'carne', r.offmap ? { offmap: true } : {});
      if (day % 3 === 0) SOC.tickNations(S, new RNG(day * 13 + 5));
    }
    // commissions past their days run out (sim/commission.js)
    const gone = CM.daily(S, S.t);
    for (const id of gone) this.journal(`${S.npcs[id]?.name || 'Your hire'}'s commission has run its ${CM.COMMISSION_DAYS} days. They go home.`, true);
    if (gone.length) { this.entities.syncCompanions?.(); this.entities.syncT = 0; }
    // a battle wound is gone within the day (an eight-hour rest mends it sooner: fullRest): yours, your party's, your
    // people's, and those who walk their own road (Frieren, Rimuru, anyone of the story you let go: sim/roamers.js),
    // who camp every night (their records are the world's: the game that runs it mends them)
    // (on Hard and Insane only a bed mends a wound: rpg/difficulty.js; the world's own travellers keep to the old way)
    if (DF.healsDaily(S)) for (const ch of [S.player, ...Object.values(S.companions)]) if (ch.injured) ch.injured = 0;
    if (this.runsWorld()) for (const n of Object.values(S.npcs)) if (n?.traveler?.injured) n.traveler.injured = 0;
    // wages, upkeep and income: what is yours alone
    this.ownDaily(day);
    this.needsNow(day); // (raiders set on your land tonight: those set to Necessary stand guard)
    if (S.estate) { TEN.folkDaily(S, !S.estate.unpaid); this.landLives(day); this.landFolk(); } // its people, paid or not, to today's work
    this.nazarickDaily(day);
    // rival teams cool off, or go out to wait for you on the road
    const hunt = this.runsWorld() && RV.daily(S, S.t, CH.totalLevel(S.player), Math.random);
    if (hunt) this.rumor('rival_hunt_' + day, `${RV.nameIn(S.teams[hunt])} left town armed to the teeth, asking which road you took.`, 'erantel');
    // a spouse at home keeps the hearth: a meal in the chest and company
    const sp = S.spouse && S.npcs[S.spouse];
    if (sp && sp.alive && this.isHome(sp.home) && !S.party.includes(sp.id)) {
      // in the chest at the house in town, or on your land in its store
      const box = sp.place === 'estate' ? S.estate.store.items : (S.houseChest ||= []);
      const meal = day % 2 ? 'herb_stew' : 'roast_meat', e = box.find((x) => x.id === meal);
      if (!e || e.n < 10) { if (e) e.n++; else box.push({ id: meal, n: 1 }); }
      sp.aff = Math.min(100, sp.aff + (S.lastHomeDay >= day - 3 ? 1 : -2));
      if (sp.aff < 40 && !sp.warned) { sp.warned = true; this.journal(`${sp.name} misses you. Come home more often.`); }
    }
    // a child on the way, and children growing up (rpg/family.js); away too long, they miss you
    this.familyDaily(day);
    for (const k of this.children()) if (S.lastHomeDay != null && S.lastHomeDay < day - 5) k.aff = Math.max(0, k.aff - 1);
    // companions react to your karma, each by their own lights (data/personality.js)
    for (const id of [...S.party]) {
      const c = S.companions[id], why = c && !c.thrall && !c.mission && PER.leavesOver(c, S.player.karma);
      if (why) { this.journal(why); this.dismiss(id, true); if (S.made?.[id]?.job === 'fighter') S.made[id].job = null; }
    }
    // a guild member in love with you stays that way
    for (const id of Object.keys(S.companions)) this.personaFloor(id);
    this.autosave('day');
  }

  // What is yours alone, at the day's turn: the wages of those you hired, your horse's fodder, the people you made
  // (their work, earnings and upkeep), your careers (fiefs, shops, soldiering), the guild's rooms, your lair and your
  // land. away: run for a co-op player who was offline (ownCatchUp): no raids on what they own and no challenges in
  // their lair, nothing that needs them there.
  ownDaily(day, away = false) {
    const S = this.S;
    // wages
    for (const [id, h] of Object.entries(S.hires || {})) {
      if (!S.party.includes(id)) continue;
      if (S.coin >= h.wage) { S.coin -= h.wage; }
      else { this.journal(`${S.companions[id]?.name} leaves your service: you could not pay their wage.`); this.dismiss(id, true); }
    }
    // your horse's fodder (rpg/horses.js)
    const fed = HR.daily(S);
    if (fed) this.journal(fed);
    // the people you made work, earn and cost upkeep
    const healer = CR.hasHome(S) && Object.entries(S.made || {}).some(([id, m]) => jobNow(m) === 'healer' && !m.gone && !m.pending && S.companions[id]);
    this.creationsDaily(day, healer);
    // lands, shops and soldiering
    this.careersDaily(day);
    // the guild's rooms, your lair, your land
    for (const l of GB.guildDaily(S, day)) this.journal(l);
    this.lairDaily(day, away);
    for (const l of EST.estateDaily(S, day, !!this.city?.estate, Math.random, { raids: !away })) this.journal(l);
    S.ownDay = day;
  }
  // A co-op player back in the world (game/coopaway.js tick): the day turns that passed while they were offline (the
  // world's clock went on with the others; their own game ran none of them) are run now for what is theirs alone
  // (ownDaily, away), the last OWN_CATCHUP_MAX at most. Returns { lines, log } for the summary, once; or null.
  ownCatchUp() {
    const S = this.S;
    if (!S?.coop || this.mode === 'battle') return null;
    const now = dayOf(S.t);
    if (S.ownDay == null) { S.ownDay = now; return null; } // (a character from before this was kept: from now on)
    if (S.ownDay >= now) return null; // (none missed; or the world was turned back since: game/coopvote.js)
    const missed = now - S.ownDay, from = Math.max(S.ownDay + 1, now - OWN_CATCHUP_MAX + 1);
    const t0 = S.t, coin0 = S.coin, log = [];
    this.journal = (text) => { log.push(String(text)); };
    try { for (let d = from; d <= now; d++) { S.t = d * DAY; this.ownDaily(d, true); } } finally { delete this.journal; S.t = t0; }
    S.ownDay = now;
    const delta = Math.round(S.coin - coin0), ran = now - from + 1;
    const lines = [`${missed} day${missed > 1 ? 's' : ''} went by for what you own${ran < missed ? ` (the last ${ran} counted)` : ''}: wages, upkeep and income ${delta > 0 ? `left you ${fmtCoins(delta)} better off` : delta < 0 ? `cost you ${fmtCoins(-delta)}` : 'came out even'}.`];
    return { lines, log: [...new Set(log)].slice(-30) };
  }

  // ------------------------------------------------------------------ periodic checks (every real second)
  periodic() {
    const S = this.S, pos = this.player.body.pos;
    if (Date.now() - (this.lastAutosave || 0) > AUTOSAVE_EVERY) this.autosave('timer');
    if (this.tomb) return this.tombPeriodic();
    this.markSafe();
    // a bound felon whose moment has come (felonBreaksFree)
    for (const q of S.quests) if (q.bounty?.escape && S.t >= q.bounty.escape.at && this.felonBreaksFree(q)) break;
    if (this.city) { this.convoyCheck(); return this.cityPeriodic(); }
    this.syncOwned();
    this.syncSavior();
    const rn = regionName(pos.x, pos.z);
    if (rn !== this.lastRegion) {
      this.lastRegion = rn;
      this.ui.region(rn);
      const pid = Object.keys(PLACES).find((k) => PLACES[k].name === rn || PLACES[k].trueName === rn);
      if (pid && !S.discovered[pid]) { S.discovered[pid] = S.t; this.journal(`Discovered: ${rn}.`); }
      if (pid && MS.placeW(PLACES[pid]) && !S.visited?.[pid] && MS.claim(S, 'place', pid)) this.firstXP(MS.placeW(PLACES[pid]), `First time at ${rn}`);
      if (pid) this.autosave('arrive');
      if (pid) (S.visited ||= {})[pid] ||= S.t; // somewhere you have stood yourself: Teleportation can bring you back
    }
    // a cave is no region of its own (world/geo.js regionName): stand near its mouth and you have been there (the coach
    // and Teleportation can take you back: rpg/coach.js served, rpg/travel.js teleportPlaces)
    for (const id of CAVES) if (!S.visited?.[id] && Math.hypot(pos.x - PLACES[id].x, pos.z - PLACES[id].z) < (NEAR[id] || 30)) (S.visited ||= {})[id] = S.t;
    // Nazarick's guardians notice intruders (but not the night the Tomb lets the workers in, while you are with them:
    // sim/live_events.js workers_raid)
    const dn = Math.hypot(pos.x - PLACES.nazarick.x, pos.z - PLACES.nazarick.z);
    if (dn < 48 && !this.scenes.active && this.live?.run?.ev.id !== 'workers_raid') this.scenes.nazarickApproach(dn);
    // heteromorph exposure in settlements
    this.exposureCheck();
    this.careersPeriodic();
    this.convoyCheck();
    this.nazarickPeriodic();
    // guards confront wanted players
    this.guardCheck();
    // rival teams with a grudge: in the street, or on the road
    if (this.mode === 'explore') this.rivalCheck();
    // the story's events: asked before one starts (game/live.js); Clementine, spared, comes back for you
    if (this.runsWorld() || S.coop) this.live?.check(); // (a co-op world: every player is asked, game/coopstory.js)
    this.clementineCheck();
    if (this.runsWorld() || S.coop) OW.check(this); // those who owe you their lives come and ask to join your guild
    this.lairCheck();
    // stray monsters inside towns don't exist; fine.
    if (S.player.hp <= 0) S.player.hp = 1;
  }
  // The last open ground you stood on (sky overhead, not in water), kept in the save: "Stuck? Climb out" in the
  // System menu brings you back to it if you ever end up somewhere you can't walk out of.
  markSafe() {
    const b = this.player.body, p = b.pos;
    if (!b.onGround || b.inWater || this.aboard || this.mode !== 'explore') return;
    const x = Math.floor(p.x), y = Math.floor(p.y + 0.01), z = Math.floor(p.z);
    if (this.world.surfaceY(x, z) !== y) return;
    this.S.safe = { x, y, z, where: this.city ? this.city.region : 'world' };
  }
  climbOut() {
    if (this.tomb?.toGate?.()) return 'You are beside this floor\'s Gate.'; // (in the Tomb: its Gate takes you to the other floors, or out)
    if (this.tomb) return this.tomb.berkana ? 'You are with the expedition: the way out is the way you came, with them.' : 'There is no climbing out of the Tomb.';
    const S = this.S, where = this.city ? this.city.region : 'world', sf = S.safe?.where === where ? S.safe : null;
    let at = sf;
    if (!at) { // nowhere recorded: the city's gate, or the nearest place in the borderlands
      if (this.city) at = this.world.plan.meta[this.city.region].arrival;
      else { const p = this.player.body.pos, k = Object.keys(PLACES).sort((a, b) => Math.hypot(PLACES[a].x - p.x, PLACES[a].z - p.z) - Math.hypot(PLACES[b].x - p.x, PLACES[b].z - p.z))[0]; at = { x: PLACES[k].x, z: PLACES[k].z, y: null }; }
    }
    this.advanceTime(3600);
    this.placePlayer({ x: at.x, y: at.y ?? this.world.surfaceY(at.x, at.z), z: at.z });
    this.journal('You found your way back out, an hour later and covered in dust.');
  }
  // In a foreign city you walk: the district banner, the law and its witnesses; nothing of the borderlands
  // (their places, war camps, the Tomb's watchers) reaches this far.
  cityPeriodic() {
    if (this.landDirty && this.mode === 'explore') this.refreshLand();
    if (this.city.estate) this.landRaidCheck();
    const S = this.S, pos = this.player.body.pos;
    const rn = this.city.gen.regionName(pos.x, pos.z);
    if (rn !== this.lastRegion) { this.lastRegion = rn; this.ui.region(rn); }
    if (this.city.tt) { if (S.player.hp <= 0) S.player.hp = 1; return; } // (her places: no law of this game's, no story of it)
    if (this.city.region === 'capital' && S.abroad?.region === 'capital' && CAR.regionClosed(S, 'capital', S.t) && this.mode === 'explore') return this.warExpel();
    this.exposureCheck();
    this.guardCheck();
    // the story's events in this city's streets (game/live.js; sim/director.js events with abroad and where)
    if (!this.city.estate && !this.city.road) this.live?.check();
    if (S.player.hp <= 0) S.player.hp = 1;
  }
  placeAt(x = this.player.body.pos.x, z = this.player.body.pos.z) {
    if (this.city) return this.city.gen.placeAt(x, z);
    const s = settlementAt(x, z, 4);
    return s || null;
  }
  placeName() { const p = this.player.body.pos; return this.city ? this.city.gen.regionName(p.x, p.z) : regionName(p.x, p.z); }
  quietRegion() {
    const rn = this.placeName();
    if (rn === this.lastRegion) return;
    this.lastRegion = rn;
    this.ui.regionName = rn;
  }
  // A place's name for the player, at home or abroad.
  placeLabel(place) { return PLACES[place]?.name || REGIONS[place]?.name || place; }
  // Which faction a place's law answers to (a foreign city: its nation).
  factionOf(place) { if (place in SOC.FACTIONS) return place; const n = REGIONS[place]?.nation; return n && n in SOC.FACTIONS ? n : 'erantel'; }
  // The lie of the land where nothing has been built or dug: the borderlands' terrain, or a city's.
  groundHeight(x, z) { return this.city ? this.city.gen.heightAt(x, z) : heightAt(x, z); }
  acceptance() {
    const race = RACES[this.S.player.race];
    let a = CH.acceptanceOf(this.S.player);
    if (this.S.flags['erantel.sorcerer'] && this.placeAt() === 'erantel' && a === 'hostile') a = 'shunned';
    // the Council State is a nation of many peoples: only the undead still make its people uneasy (this game's choice)
    if ((this.city?.region === 'argland' || this.placeAt() === 'argland') && a !== 'accepted') a = race.undead ? 'shunned' : 'accepted';
    return a;
  }
  exposed() {
    const a = this.acceptance();
    if (a === 'accepted') return 0;
    const d = CH.disguiseLevel(this.S.player);
    return Math.round((1 - d) * 100) / 100; // (character.js disguiseLevel: to the hundredth)
  }
  // Your standing where you are (sim/monsterview.js): what you are known for, 0 to 100. It is what lets a monster in
  // where monsters are turned away.
  standing(place = this.placeAt()) { return this.standingOf(place).score; }
  standingOf(place = this.placeAt()) {
    const S = this.S;
    return MV.standing(S, { faction: this.factionOf(place || 'erantel'), lvl: CH.totalLevel(S.player), writ: !!this.writRealm(place) });
  }
  // A ruler's writ of protection you hold that holds here (game/court.js grants them): the King's in his Kingdom (not
  // in E-Rantel once it is the Sorcerer King's), the Emperor's in his Empire. 'crown', 'empire' or null.
  writRealm(place = this.placeAt()) {
    const S = this.S;
    if (!place) return null;
    const kingdom = place === 'capital' || (['erantel', 'carne', 'hollin', 'waystation'].includes(place) && !(place === 'erantel' && S.flags['erantel.sorcerer']));
    const realm = place === 'arwintar' || this.factionOf(place) === 'empire' ? 'empire' : kingdom ? 'crown' : null;
    return realm && S.flags['writ.' + realm] ? realm : null;
  }

  // What someone makes of you if they can see you for a monster (sim/monsterview.js): { temper, react, fear, why }.
  // st: your standing, when the caller already has it.
  monsterCtx(n, st, asSeen = false) {
    const S = this.S, P = S.player;
    return { acc: this.acceptance(), ex: asSeen ? 1 : this.exposed(), lvl: CH.totalLevel(P), npcLvl: n?.lvl || 1, karma: P.karma || 0, standing: st ?? this.standing(n?.place || this.placeAt()), undead: !!RACES[P.race]?.undead, race: P.race, kind: !!n?.views?.kind, role: n?.role };
  }
  // asSeen: what they would make of you once they see through your disguise (the stare: exposureCheck)
  monsterReaction(n, st, asSeen = false) {
    if (!n) return { temper: 'afraid', react: 'calm', fear: 0, why: 'unseen' };
    const a = this.acceptance();
    if (a !== 'hostile' && a !== 'shunned') return { temper: MV.temperOf(n), react: 'calm', fear: 0, why: 'unseen' };
    // your own people (your tenants, those you made, your guild and lair: sim/mine.js) have long known what you are
    if (bondOf(this.S, n)) return { temper: MV.temperOf(n), react: 'calm', fear: 0, why: 'unseen' };
    return MV.reaction(this.monsterCtx(n, st, asSeen), MV.temperOf(n));
  }
  exposureCheck() {
    const S = this.S;
    const place = this.placeAt();
    if (!place || place === 'greenclaw') { this.exposeT = 0; this.starers = []; return; }
    const a = this.acceptance();
    if (a === 'accepted') { this.starers = []; return; }
    // The stare (called once a second): people who can see you build it up, by how much of you shows (squared, so
    // a good disguise takes a long look and a bare monster none), how many are looking (up to three) and the light;
    // and it eases off by STARE_FADE a second whether or not anyone is looking, so glimpses are forgotten. With three
    // onlookers by day: undisguised, under a second; the Traveller's Hood alone, about 15 seconds; hood or helm and a
    // cloak, about two minutes; and with heavy armour as well (95%), never. Two onlookers can't see through a hood
    // and cloak at all, nor can anyone at night.
    const ex = this.exposed(), pos = this.player.body.pos;
    const near = ex > 0.05 ? this.entities.witnesses(pos.x, pos.y, pos.z, 9).filter((e) => !S.npcs[e.npcId]?.inParty) : [];
    // Not everyone who sees you is afraid of you (sim/monsterview.js): those who would cry out, or want a fight, build
    // the stare; the wary watch you, half as hard; the kind, the curious and the unbothered pay you no mind. Each is
    // judged by what they would make of you once they saw through the disguise (your level beside theirs, your karma
    // and your standing here).
    const st = near.length ? this.standing(place) : 0;
    const rx = new Map(near.map((e) => [e, S.npcs[e.npcId] ? this.monsterReaction(S.npcs[e.npcId], st, true) : { react: 'panic' }]));
    const weight = (e) => { const r = rx.get(e).react; return r === 'panic' || r === 'fight' ? 1 : r === 'wary' ? 0.5 : 0; };
    const w = near.filter((e) => weight(e) > 0);
    const looking = w.reduce((s, e) => s + weight(e), 0);
    const gain = ex * ex * (isNight(hourOf(S.t)) ? 0.4 : 1) * Math.min(3, looking);
    const was = this.exposeT || 0;
    this.exposeT = Math.max(0, was + gain - STARE_FADE);
    // the three nearest who can see you: the stare meter goes over their heads (game/noticeview.js)
    this.starers = w.map((e) => [e, Math.hypot(e.body.pos.x - pos.x, e.body.pos.z - pos.z)]).sort((p, q) => p[1] - q[1]).slice(0, 3).map(([e]) => e);
    if (this.exposeT < STARE_AT) {
      // halfway: a warning, so you can step out of sight or move on before it comes to shouting
      if (a === 'hostile' && was < STARE_AT / 2 && this.exposeT >= STARE_AT / 2) this.ui.toast('People are giving you second looks. Keep moving, or get out of sight.');
      return;
    }
    this.exposeT = 0;
    if (a === 'hostile') {
      // the frightened run and cry out for the guards; one who wants a fight squares up to you; the wary only watch
      const panicked = w.filter((e) => rx.get(e).react === 'panic'), fighters = w.filter((e) => rx.get(e).react === 'fight');
      for (const e of w) {
        const n = S.npcs[e.npcId], r = rx.get(e).react;
        if (r === 'panic') e.flee = 6;
        if (n) remember(n, dayOf(S.t), 'Saw a monster walking in town', r === 'panic' ? { fear: 30, aff: -15 } : r === 'fight' ? { aff: -15 } : { fear: 8, aff: -4 });
      }
      if (panicked.length) {
        S.flags['exposed.' + place] = S.t;
        this.ui.toast(`"A ${RACES[S.player.race].name.toLowerCase()}! Monster! Guards!"`);
        this.addBounty(place, 0, 'Monster sighting');
        this.alarm = { place, t: S.t };
        this.stareCry = { who: panicked, until: performance.now() + 2500 }; // "!" over the ones who cried out
      } else if (!fighters.length) this.ui.toast('People have seen what you are. They keep their distance and watch you, but nobody runs.');
      const f = fighters.sort((p, q) => (S.npcs[q.npcId]?.lvl || 0) - (S.npcs[p.npcId]?.lvl || 0))[0];
      if (f && this.mode === 'explore' && S.npcs[f.npcId]) {
        f.talking = true; this.talkingEnt = f;
        this.ui.openDialogue(this.dialogueFor('monster_challenge', { npc: S.npcs[f.npcId], ent: f, place, cried: panicked.length > 0 }));
      }
    } else if (a === 'shunned' && !S.flags['shunned.warned.' + place]) {
      S.flags['shunned.warned.' + place] = 1;
      this.ui.toast('People stare at you and pull their children away. Merchants will charge you more here.');
    } else if (a === 'awe' && !S.flags['awe.' + place]) {
      S.flags['awe.' + place] = 1;
      this.ui.toast('People stop and stare at your wings. Some make the sign of the gods; others look afraid.');
    }
  }
  // The stare meter (game/noticeview.js), where people take you for a monster when they see what you are: how full
  // it is (1 = they cry out), who is looking, and for a moment after, the ones who cried out.
  stareView() {
    if (this.acceptance() !== 'hostile') return null;
    if (this.stareCry && performance.now() < this.stareCry.until) return { fill: 1, who: this.stareCry.who, cried: true };
    const fill = (this.exposeT || 0) / STARE_AT;
    return fill > 0.001 ? { fill, who: this.starers || [], cried: false } : null;
  }
  // Whether the guards here are after you: a bounty in this place, or a monster (you, undisguised) seen in town.
  wantedHere() {
    const S = this.S;
    const place = this.placeAt();
    if (!place || !LAW.lawful(place)) return null; // (no guards, no law: rpg/law.js)
    const monster = !!(this.alarm && this.alarm.place === place && S.t - this.alarm.t < 6 * HOUR && this.exposed() > 0.3);
    return S.bounty[place] > 0 || monster ? { place, monster } : null;
  }
  // Once a guard has noticed you (game/entities.js watchGuards; the meter over their heads shows it), they and
  // the guards near them come for you.
  guardCheck() {
    const S = this.S, w = this.wantedHere();
    if (!w) return;
    if (this.guardCool && S.t < this.guardCool) return;
    const pos = this.player.body.pos;
    const guards = this.entities.list.filter((e) => e.kind === 'npc' && GUARD_ROLES.has(S.npcs[e.npcId]?.role) && e.state !== 'sleep' && Math.hypot(e.body.pos.x - pos.x, e.body.pos.z - pos.z) < GUARD_RANGE);
    if (!guards.some((e) => (e.notice || 0) >= 1)) return;
    guards.sort((a, b) => (b.notice || 0) - (a.notice || 0)); // the one who saw you does the talking
    for (const e of guards) e.notice = 0;
    this.guardCool = S.t + 2 * HOUR;
    this.ui.openDialogue(this.dialogueFor('guard_confront', { guards, monster: w.monster, place: w.place }));
  }
  // Rival teams (rpg/rivals.js): a leader with a grudge stops you in E-Rantel's streets when they see you; a team
  // out hunting you waits on open ground well away from every settlement (each hour out there is a chance they
  // find you). Not while you ride with a wagon (the caravan's own dangers are convoy.js's).
  rivalCheck() {
    const S = this.S;
    if (this.scenes.active || this.convoy || this.aboard) return;
    const place = this.placeAt(), pos = this.player.body.pos;
    if (place === 'erantel') {
      for (const [id] of RV.rivalTeams(S)) {
        if (!RV.wouldConfront(S, id, S.t)) continue;
        const lead = RV.leaderOf(S, id), e = lead && this.entities.npc.get(lead.id);
        if (!e || e.state === 'sleep' || e.talking || Math.hypot(e.body.pos.x - pos.x, e.body.pos.z - pos.z) > 14) continue;
        S.teams[id].confronted = S.t;
        this.ui.openDialogue(this.dialogueFor('rival_confront', { team: id, ent: e }));
        return;
      }
      return;
    }
    const hunt = RV.hunter(S);
    if (!hunt || place) return;
    const d = this.distTo('erantel');
    if (d < 40 || d > 320) return;
    const hr = Math.floor(S.t / HOUR);
    if (this.rivalHour === hr) return;
    this.rivalHour = hr;
    if (Math.random() > 0.35) return;
    S.teams[hunt].ambushed = S.t;
    this.ui.openDialogue(this.dialogueFor('rival_ambush', { team: hunt }));
  }

  // ------------------------------------------------------------------ facade used by the director
  flag(k) { return this.S.flags[k]; }
  setFlag(k, v) {
    const S = this.S;
    if (S.flags[k] === v) return;
    S.flags[k] = v;
    // an outcome you changed (rpg/milestones.js TURNS): paid once
    const turn = MS.turnForFlag(k, v);
    if (turn) this.turningPoint(turn);
    this.flagChanged(k);
  }
  // What the world shows of a flag, repainted when it changes (here, or in a co-op world by someone else).
  flagChanged(k) {
    // the borderlands are built afresh, flags and all, when you come back (enterWorld); in a city, only what it
    // paints from this flag (the capital's burned houses) is repainted
    if (this.city) {
      for (const id of this.city.gen.flagged(k)) this.world.regenerateStructure(id);
      this.cityShelter();
      if (this.city.region === 'holy_north' && (k.startsWith('holy.') || k.startsWith('sorcerer.'))) northSettle(this.S); // who is up north follows the war
      return;
    }
    // your shops and the rooms under your guild house repaint on their own (world/structures.js ownedPlan)
    if (k.startsWith('shop.')) { this.world?.regenerateStructure('shop_' + k.slice(5)); return; }
    if (k.startsWith('guild.')) { for (const id of BASE_HOUSES) this.world?.regenerateStructure('under_' + id); return; }
    const area = FLAG_AREAS[k.split('.')[0]];
    if (area) this.regenArea(area[0], area[1], area[2]);
    if (k === 'erantel.sorcerer') this.regenArea(745, 700, 140);
  }
  // Keep what the world shows of your shops and guild rooms in step with the save (rpg/owned.js).
  syncOwned() {
    const S = this.S;
    for (const [k, v] of Object.entries(OWN.ownedFlags(S))) if ((S.flags[k] ?? 0) !== v) this.setFlag(k, v);
    this.assignGuildRooms();
  }
  regenArea(x, z, r) {
    const W = this.world;
    for (const [key, c] of [...W.chunks]) {
      const cx = c.cx * 32 + 16, cz = c.cz * 32 + 16;
      if (Math.abs(cx - x) > r + 24 || Math.abs(cz - z) > r + 24) continue;
      W.chunks.delete(key);
      W.getChunk(c.cx, c.cz);
      W.dirty.add(key);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) W.dirty.add(key + dx + dz * 64);
    }
  }
  chronicle(text, place, o = {}) {
    SOC.addChronicle(this.S, { id: o.id, t: this.S.t, text, place, seen: !!o.seen, spoiler: !!o.spoiler });
    if (o.seen) this.journal(text, true);
  }
  rumor(id, text, origin, o = {}) {
    SOC.addRumor(this.S, { id, text, origin, t: this.S.t + (o.delay || 0) * DAY, offmap: !!o.offmap, slow: o.slow || 1 });
  }
  npc(id) { return this.S.npcs[id]; }
  npcDie(id, cause) {
    const n = this.S.npcs[id];
    if (!n || !n.alive) return;
    if (n.inParty) return; // companions travelling with you are not where the event happens
    n.alive = false; n.deathCause = cause; n.deathT = this.S.t;
    if (id === HS_ID) HU.hunterKilled(this, cause); // (he comes back, and he remembers: sim/hellsing.js)
    const e = this.entities.npc.get(id);
    if (e) this.entities.remove(e);
  }
  npcSet(id, props) {
    const n = this.S.npcs[id];
    if (!n || n.inParty) return;
    Object.assign(n, props);
    if (props.home || props.place) { const e = this.entities.npc.get(id); if (e) this.entities.remove(e); }
  }
  killPlaceNPCs(place, tag, frac, cause) {
    let n = 0;
    const rng = new RNG(this.S.t | 0);
    for (const npc of Object.values(this.S.npcs)) {
      if (npc.place !== place || !npc.alive || npc.inParty) continue;
      if (npc.diesIn === tag && rng.chance(frac)) { this.npcDie(npc.id, cause); n++; }
      else if (tag === 'hollin_raid' && !npc.diesIn && rng.chance(0.4)) { npc.away = true; npc.refugee = true; }
    }
    return n;
  }
  // Within r of (x, z) in the borderlands, or (region given) on that foreign city's own map.
  playerNear(x, z, r, region = null) { if ((this.city?.region ?? null) !== region) return false; const p = this.player.body.pos; return Math.hypot(p.x - x, p.z - z) < r; }
  canWitness() { return this.mode === 'explore' || this.mode === 'menu' || this.mode === 'dialogue'; }
  playerInErantel() { return this.placeAt() === 'erantel'; }
  // An event's scene: played out around you where it happens, when it has a live version (game/live.js); else told.
  scene(id, ev, why = null) { if (ev?.live && this.live?.start(ev, why)) return true; return id ? this.scenes.start(id, ev) : false; }

  // ------------------------------------------------------------------ the Chronicle (sim/chronicle.js, ui.js tab_chronicle)
  // A game that puts the story's events to you (sim/director.js holds one for you, for a while, until it can).
  asks() { return !!this.ui && !!this.live && !!this.S?.player && this.mode !== 'title'; }
  // Something of the story's has just begun, and you are to be asked about it (game/live.js check)
  storyDue() { return !this.chronicleBusy() && !!(dueSoon(this, this.S.t) || this.live?.cineDue?.()); }
  // Why the Chronicle cannot move you now, or null. (While it cannot, the story's events wait to be put to you.)
  chronicleBusy() {
    const S = this.S;
    if (!S || (this.mode !== 'explore' && this.mode !== 'menu')) return 'Not now.';
    if (this.scenes?.active || this.cinema) return 'Not while this is going on.';
    if (this.tomb || this.city?.tomb) return 'Not from inside the Great Tomb of Nazarick.';
    if (this.city?.road || S.road) return 'Not on the long road.';
    if (this.city?.estate) return 'Not from your land: leave it first.';
    if (this.city?.tt) return 'Not from Thistlewick: take the trail back to the borderlands first.';
    if (this.convoy || this.aboard) return 'Not while you ride with a wagon.';
    if (S.coopDown) return 'Not while you are down.';
    return null;
  }
  // Go to one of the story's events (it has begun, or is going on): the Chronicle takes you there at once, no time
  // passes on the way, and it plays from its first moment as you get there (game/live.js timeOf). Returns why not, or null.
  chronicleGo(id) {
    const S = this.S, ev = EVENT_BY_ID[id], busy = this.chronicleBusy();
    if (busy) return busy;
    if (!ev || outcome(S, id) != null) return 'It is over.';
    if (ev.cine) return this.chronicleCine(ev);
    if (this.live.run?.ev.id === id) return 'You are there.';
    const why = ev.needs?.(this) || null, def = ev.live?.(this, why);
    if (!def || !(why ? ev.altScene?.[why] : ev.scene)) return 'There is nothing of it to see.';
    const go = () => {
      if (this.ui.modal) this.ui.close();
      const err = this.chronicleMove(ev.abroad || null, def.at, def);
      if (err) { this.ui.toast(err, 5000); return; }
      (S.eventAsked ||= {})[id] ??= S.t;
      delete S.eventSkip?.[id];
      (S.eventJoin ||= {})[id] = S.t;
      this.journal(`The Chronicle takes you ${def.where || 'there'}.`);
      this.live.start(ev, why);
      this.autosave('chronicle', true);
    };
    // (a co-op world: the first player to go has it, on their game: game/coopstory.js)
    if (S.coop && this.coop?.story) this.coop.story.takePart(ev, go); else go();
    return null;
  }
  // A world event of the story (cine/world.js): to a place you may watch it from, or the edge of its guards' ring.
  chronicleCine(ev) {
    const S = this.S, o = this.cineWorld?.status().find((x) => x.ev.id === ev.cine);
    if (!o || (o.phase !== 'guarded' && o.phase !== 'playing')) return 'It is not happening now.';
    if (o.verdict.v === 'denied') return o.verdict.why || 'It is not for you.';
    const E = o.ev, spot = spotsOf(E).find((x) => x.need.includes(o.verdict.v));
    const stand = spot ? { x: Math.round(spot.x), z: Math.round(spot.z) } : { x: Math.round(E.where.x), z: Math.round(E.where.z + (E.guards?.ring || 24) + 6) };
    if (this.ui.modal) this.ui.close();
    const err = this.chronicleMove(null, E.where, { stand, r: 10 });
    if (err) return err;
    (S.eventAsked ||= {})[ev.id] ??= S.t;
    this.cineWorld.brought = o.key; // it plays from its first moment for you (cine/world.js prompt)
    this.journal(`The Chronicle takes you to ${E.where.label || 'where it happens'}.`);
    return null;
  }
  // Put you down for the Chronicle: on the borderlands, or (region) in that foreign city's streets, leaving the map
  // you are on if need be, facing `focus`. def: an event's live version (stand, view, r), or null.
  chronicleMove(region, focus, def = null) {
    const S = this.S;
    let swapped = false;
    if (region) {
      if (!TR.CITY_MAPS[region]) return `The Chronicle cannot take you into ${REGIONS[region]?.name || region}.`;
      if (this.city?.region !== region) {
        if (this.city) (S.cityEdits ||= {})[this.city.region] = this.world.serializeEdits();
        else { const p = this.player.body.pos; S.pos = { x: p.x, y: p.y, z: p.z, yaw: this.player.yaw }; S.edits = this.world.serializeEdits(); }
        S.abroad = { region, since: S.t, mode: 'chronicle', court: false };
        const fresh = !S.discovered['abroad_' + region];
        S.discovered['abroad_' + region] ||= S.t;
        if (fresh && MS.claim(S, 'place', 'abroad_' + region)) this.firstXP(MS.ABROAD_W, `First time in ${REGIONS[region].full}`);
        this.enterCity(region, null);
        swapped = true;
      }
    } else if (this.city || S.abroad) {
      if (this.city) (S.cityEdits ||= {})[this.city.region] = this.world.serializeEdits();
      S.abroad = null;
      this.enterWorld(null);
      swapped = true;
    }
    const p = this.player.body.pos, from = swapped ? { x: focus.x, z: focus.z + 40 } : { x: p.x, z: p.z };
    const dx = from.x - focus.x, dz = from.z - focus.z, d = Math.hypot(dx, dz) || 1;
    const k = Math.min(def ? def.view ?? def.r * 0.45 : 8, d) / d;
    let at = def?.stand || { x: Math.round(focus.x + dx * k), z: Math.round(focus.z + dz * k) };
    if (!region) at = TR.landingSpot(this.world, at.x, at.z, heightAt, null) || at;
    this.placePlayer(at, Math.atan2(focus.x - at.x, focus.z - at.z), {});
    if (this.camera) this.camera.yaw = this.player.yaw - Math.PI; // (looking the way you face: at what is happening)
    this.intKey = null; this.lastRegion = null; this.flyTime = 0;
    this.r.updateChunks(this.world, this.player.body.pos.x, this.player.body.pos.z, 400);
    this.entities.syncT = 0;
    return null;
  }
  // In a world by yourself: let the time pass until the next of the story's events, and be there as it begins. (In a shared world the clock is everyone's: it comes at its time.) Returns why not, or null.
  chronicleNext() {
    const S = this.S, busy = this.chronicleBusy();
    if (busy) return busy;
    if (S.coop) return 'In a shared world the clock is everyone\'s: it comes at its time. You can travel to where it happens now.';
    const n = CHR.nextNode(this);
    if (!n) return 'There is nothing more of the story to come.';
    if (n.state === 'now') return n.open ? this.chronicleGo(n.id) : 'You cannot go to it.';
    if (n.barred) return n.barred;
    if (this.ui.modal) this.ui.close();
    this.waitUntil(n.start, `Waiting for ${n.abroad ? REGIONS[n.abroad]?.name || 'it' : 'it'}`, (ok) => {
      if (!ok) { this.ui.toast('Something stops you before it comes.', 5000); return; }
      const err = this.chronicleGo(n.id);
      if (err) this.ui.toast(err, 5000);
    });
    return null;
  }
  // Travel to a place on the borderlands map without walking it: the time the way would take passes (a shared world:
  // at once, as all travel is there). dest: { x, z, name, near }. Returns why not, or null.
  chronicleTravel(dest) {
    const S = this.S, busy = this.chronicleBusy();
    if (busy) return busy;
    if (S.abroad || this.city) return 'You are not in the borderlands: go home first.';
    const p = this.player.body.pos, from = { x: p.x, y: p.y, z: p.z }, secs = CHR.travelSecs(this, from, dest);
    const at = TR.landingSpot(this.world, Math.round(dest.x), Math.round(dest.z), heightAt, dest.near ?? null);
    if (!at) return `There is no open ground at ${dest.name} to arrive on.`;
    if (this.ui.modal) this.ui.close();
    const arrive = () => {
      this.placePlayer(at, Math.atan2(at.x - from.x, at.z - from.z));
      this.intKey = null; this.lastRegion = null; this.flyTime = 0;
      this.r.updateChunks(this.world, this.player.body.pos.x, this.player.body.pos.z, 400);
      this.entities.syncT = 0;
      this.journal(S.coop ? `You travel to ${dest.name}.` : `You travel to ${dest.name}: ${CHR.aboutTime(secs)} on the way.`);
      this.autosave('travel', true);
    };
    if (S.coop) { arrive(); return null; }
    this.waitUntil(S.t + secs, `On the way to ${dest.name}`, (ok) => (ok ? arrive() : this.ui.toast('You are stopped on the way.', 5000)));
    return null;
  }
  // To a land beyond the map: to its road's end at the map's edge (the time that takes), and on along the road on foot
  // without walking it (journey: its days pass, you eat your rations, and there may be a fight on the way).
  chronicleAbroad(region) {
    const S = this.S, busy = this.chronicleBusy(), R = REGIONS[region];
    if (busy) return busy;
    if (!R) return 'Nowhere.';
    if (S.abroad || this.city) return S.abroad?.region === region ? 'You are there.' : 'You are abroad already: go home first.';
    const q = TR.journeyQuote(S, region, 'walk', this.travelCtx());
    if (q.problems.length) return q.problems[0];
    const E = PLACES[R.edge], p = this.player.body.pos, secs = CHR.travelSecs(this, p, E);
    const go = () => {
      const at = TR.landingSpot(this.world, E.x, E.z, heightAt, null);
      if (at) this.placePlayer(at, this.player.yaw);
      const err = this.journey(region, 'walk');
      if (err) this.ui.toast(err, 5000);
    };
    if (this.ui.modal) this.ui.close();
    if (S.coop) { go(); return null; }
    this.waitUntil(S.t + secs, `On the way to the ${E.name.replace(/ \(.*\)/, '')}`, (ok) => (ok ? go() : this.ui.toast('You are stopped on the way.', 5000)));
    return null;
  }
  // Home from a land beyond the map, on foot along the road without walking it (journey).
  chronicleHome() {
    const S = this.S, busy = this.chronicleBusy();
    if (busy) return busy;
    if (!S.abroad) return 'You are in the borderlands.';
    if (this.ui.modal) this.ui.close();
    return this.journey(null, 'walk', true) || null;
  }
  // Let the time pass until t, two hours a step so the screen keeps up, with a word on where the clock is. Stopped by
  // anything that would wake you (this.interrupt, a fight, a scene). done(ok) after. (In solo only: a shared world's
  // clock is everyone's.)
  waitUntil(t, label, done) {
    const S = this.S, ui = this.ui;
    this.mode = 'menu'; // (the clock is ours to move, and you stand still)
    const m = ui.open('small', '<p class="pre" data-wait></p>');
    const word = m.querySelector('[data-wait]');
    if (word) word.textContent = `${label}…`;
    this.resting = true;
    const end = (ok) => {
      this.resting = false;
      if (ui.modal === m) ui.close(true);
      if (this.mode === 'menu') this.mode = 'explore';
      this.entities.syncT = 0;
      done(ok);
    };
    const step = () => {
      if (this.S !== S) return;
      const dt = Math.min(Math.max(0, t - S.t), 2 * HOUR);
      const ok = dt <= 0 || this.advanceTime(dt, { interruptible: true });
      if (word) word.textContent = `${label}… ${fmtDay(S.t)}, ${fmtClock(S.t)}`;
      if (!ok || this.mode !== 'menu' || this.scenes.active) return end(false);
      if (S.t >= t) return end(true);
      setTimeout(step, 0);
    };
    setTimeout(step, 0);
  }
  team(id, props) { const t = this.S.teams[id]; if (t) Object.assign(t, props); }
  nation(id, d) { const n = this.S.nations[id]; for (const k in d) n[k] = clamp((n[k] || 0) + d[k], 0, 100); }
  nationSet(id, props) { Object.assign(this.S.nations[id], props); }
  relation(k, d) { this.S.relations[k] = clamp((this.S.relations[k] || 0) + d, -100, 100); }
  factionRep(f, d) { this.S.factions[f] = clamp((this.S.factions[f] || 0) + d, -100, 100); }
  journal(text, important = false) { this.S.journal.push({ t: this.S.t, text, important }); if (this.S.journal.length > 300) this.S.journal.shift(); if (important) this.ui?.toast(text.length > 120 ? text.slice(0, 117) + '…' : text, 6000); }

  // ------------------------------------------------------------------ battles
  // While a battle runs, the battle's models are the only ones of the people in it. Re-hidden every frame, so
  // nothing that rebuilds or re-shows a world model (a setting, a model swap, a battle started mid-frame) can
  // put a second copy of anyone on the field.
  keepWorldHidden() {
    if (this.signs) this.signs.root.visible = false; // what a mentor has you looking for (game/signs.js)
    // watching a bout from the stands, you are in the crowd, not on the field (spectate.you, clearFloor: a bout of
    // yours, the Ranked Ladder's, has your four on the field, and you are not seen apart from them, as in any fight)
    if (this.player.model && !this.battle?.meta?.spectate?.you) this.player.model.visible = false;
    for (const e of this.hidden || []) if (e.model) {
      e.model.visible = false;
      if(e.quarryModel) this.entities.clearHunt(e);
    }
  }
  // The floor is cleared for a bout you watch: nobody of the world stands on it or beside it but the two sides, and the
  // crowd in the stands stays to watch it with you. inBout: the people of the world who are the fighters. team: your own
  // companions and your horse are out of the picture for the length of it, wherever they were put (#417: they stood on
  // the sand among other people's fights). They stay in a scene of the story that has you all look on from a place of
  // your own (o.mid). You are seen only when you are not on the floor yourself: 'sit' in a seat of an arena.
  clearFloor(battle, y, inBout, team, seated) {
    const G = battle.grid, on = (p) => p.y <= y + 1.5 && Math.abs(p.x - (G.ox + G.w / 2)) < G.w / 2 + 3 && Math.abs(p.z - (G.oz + G.h / 2)) < G.h / 2 + 3;
    const sp = battle.meta?.spectate;
    this.hidden = [];
    for (const e of this.entities.list) {
      if (!inBout.has(e) && !(team && (e.kind === 'comp' || (sp && e.kind === 'horse'))) && (e.scenery || !on(e.body.pos))) continue;
      e.model.visible = false; e.battleHidden = true; this.hidden.push(e);
    }
    const you = sp && !sp.play ? (seated ? 'sit' : !on(this.player.body.pos)) : false;
    if (sp) sp.you = you;
    this.player.model.visible = !!you;
  }
  // Walking is slower and quieter than running: monster groups take longer to notice you (game/entities.js).
  toggleWalk() {
    // on horseback the same key gets you down, and you go on at a run: you were not asking to creep along
    if (this.riding) { this.dismount('walk'); return; }
    this.walkMode = !this.walkMode;
    this.ui.walkBtn?.classList?.toggle('on', this.walkMode);
    this.ui.toast(this.walkMode ? 'Walking quietly: monsters take longer to notice you.' : 'Running.', 1800);
  }
  // The land you are on, by name: 'world' the borderlands, 'estate' your own land, a foreign city ('arwintar',
  // 'holy_north'...), the long road to one ('road_arwintar'), a place of Trap Trick's ('tt_town'), 'tomb' (the Tomb, and
  // Feo Berkana).
  mapKey() {
    if (this.tomb) return 'tomb';
    const c = this.city;
    return !c ? 'world' : c.road ? 'road_' + (c.to || this.S?.road?.region || '') : c.region;
  }
  // In a settlement's streets, where a horse keeps to a canter (Trap Trick's places are towns and yards, but for the farm).
  inStreets(p) { return !!this.placeAt(p.x, p.z) || (!!this.city?.tt && this.city.region !== 'tt_farm'); }
  // ------------------------------------------------------------------ your horse (rpg/horses.js)
  // You ride whenever your horse is under you (S.horse.wait null), on every land but the Tomb and Feo Berkana. You get
  // down where you are when you go indoors, wade into deep water, or walk quietly, and it waits there; climb onto a wagon
  // or the coach and it is tied on behind (horseTow). If something carries you off without it (a beating, jail, the Tomb)
  // it waits at the last place you rode it. Teleportation and the guild ring take it along (horseAlong), and so does
  // setting out for another land (horseLeaves, horseLands).
  updateRiding() {
    const S = this.S, h = S?.horse, pos = this.player.body.pos;
    this.mapSwap = false; this.horseCame = null;
    if (h?.wait?.tow) this.horseTow(h);
    if (!h || h.wait) { this.riding = false; this.lastRide = null; return; }
    if (this.tomb) { this.dismount(null); return; }
    const L = this.lastRide;
    if (L && ((L.m || 'world') !== this.mapKey() || Math.hypot(pos.x - L.x, pos.z - L.z) > 6)) { this.dismount(this.city?.tt && L.m === this.mapKey() ? 'indoors' : null); return; } // carried off without it (or in at a door of Trap Trick's, whose rooms stand far off)
    const deep = this.world.getBlock(Math.floor(pos.x), Math.floor(pos.y + HR.deepOf(h)), Math.floor(pos.z)) === B.WATER;
    if (this.walkMode) { this.walkMode = false; this.ui.walkBtn?.classList?.remove('on'); } // you can't creep along on a horse (mount() ends it too)
    const why = RACES[S.player.race]?.beast && !HR.HORSES[h.kind]?.beasts ? 'beast' : outAsDragon(S.player) ? 'dragon' : this.aboard ? 'aboard' : deep ? 'water' : this.interior() ? 'indoors' : null;
    if (why) { this.dismount(why); return; }
    this.riding = true;
    this.lastRide = this.horseSpot(pos);
  }
  // What the horse under you does with the ground and the air (rpg/horses.js leap, water, wings), just before you move.
  // H: its kind, or null on foot. jump: jump pressed this frame; held: held down.
  horseGifts(body, H, jump, held) {
    body.rise = H?.leap?.step; body.spring = H?.leap?.up; body.onWater = !!H?.water;
    if (!H?.wings || body.onGround || body.inWater) { this.beats = 0; return; }
    if (jump && (this.beats || 0) < H.wings) { body.vel.y = 10.5; this.beats = (this.beats || 0) + 1; this.beatAt = performance.now(); this.sfx?.('swing'); }
    else if (held && body.vel.y < -2.2) body.vel.y = -2.2; // gliding
  }
  // A nose for treasure (rpg/horses.js scent): the chests left in the wild on this land that nobody has opened, within
  // reach of a horse that smells them, while you ride it: [{ key, x, z, d }], nearest first.
  scentedChests() {
    const S = this.S, H = this.riding ? HR.HORSES[S.horse?.kind] : null, m = this.mapKey();
    if (!H?.scent) return [];
    const p = this.player.body.pos, out = [];
    for (const c of m === 'world' ? TRE.WORLD_CHESTS : LAND_CHEST_LIST) {
      const d = Math.hypot(c.x + 0.5 - p.x, c.z + 0.5 - p.z);
      if (d > H.scent || (c.land && c.land !== m)) continue;
      const key = wildChestKey(c);
      if (!S.chests?.[key]) out.push({ key, x: c.x, z: c.z, d });
    }
    return out.sort((a, b) => a.d - b.d);
  }
  horseSniffs(dt) {
    this.sniffT = (this.sniffT || 0) + dt;
    if (this.sniffT < 0.5 || !this.riding || !HR.HORSES[this.S.horse?.kind]?.scent) return;
    this.sniffT = 0;
    const p = this.player.body.pos, told = (this.sniffed ||= new Set());
    for (const c of this.scentedChests()) {
      if (told.has(c.key)) continue;
      told.add(c.key);
      this.ui.toast(`${this.S.horse.name} pricks up its ears: a chest, about ${Math.max(1, Math.round(c.d / 5) * 5)} paces ${H.bearing(p.x, p.z, c.x, c.z)}. (A gold square on your minimap.)`, 5000);
      this.sfx?.('chest');
      return;
    }
  }
  // An hour with a unicorn beside you closes your party's injuries (rpg/horses.js heals).
  horseHeals() {
    const S = this.S;
    if (!S.horse || !HR.HORSES[S.horse.kind]?.heals || !this.horseWithYou()) return;
    const hurt = this.partyChars().filter((c) => c.injured > 0);
    for (const c of hurt) c.injured = 0;
    if (hurt.length) this.journal(`${S.horse.name} lowers its horn to ${hurt.map((c) => (c === S.player ? 'your' : `${c.name}'s`)).join(' and ')} wound${hurt.length > 1 ? 's' : ''}, and ${hurt.length > 1 ? 'they close' : 'it closes'}.`, true);
  }
  // A spot for your horse on the land you are on (S.horse.wait and lastRide: rpg/horses.js), the land's name left out on
  // the borderlands.
  horseSpot(p, m = this.mapKey()) { return { x: p.x, y: p.y, z: p.z, ...(m === 'world' ? {} : { m }) }; }
  // Climbing aboard on foot with your horse tied up close by: somebody ties it on behind (game/convoy.js board).
  horseHitch() {
    const h = this.S?.horse, p = this.player.body.pos;
    if (!h?.wait || h.wait.tow || !this.convoy || HR.waitMap(h) !== this.mapKey() || Math.hypot(h.wait.x - p.x, h.wait.z - p.z) > 14) return false;
    h.wait.tow = true;
    this.horseTow(h);
    return true;
  }
  // Tied on behind the wagon or the coach you travel with: it goes where that goes, and is loose again when there is none.
  horseTow(h) {
    const cv = this.convoy, w = h.wait;
    if (HR.waitMap(h) !== this.mapKey()) return;
    if (!cv) { if ((this.towT = (this.towT || 0) + 1) > 120) { delete w.tow; this.towT = 0; } return; } // (sent on, or arrived: it stands where they untied it; just after a load the wagon is not there yet: convoyCheck)
    this.towT = 0;
    if (!cv.spawned()) return;
    const q = cv.local(0, -3.5);
    w.x = q.x; w.z = q.z; w.y = cv.ground(q.x, q.z, cv.ent.body.pos.y); w.yaw = cv.ent.yaw;
  }
  // A True Dragon with the dragon out (rpg/wyrmform.js): folded away under a roof, among houses, in a foreign city, in
  // the Tomb and on a wagon, and out again on open ground.
  tuckDragons() {
    const p = this.player.body.pos;
    let tight = null;
    for (const c of this.partyChars()) {
      if (!c.dragonOut || !canWearDragon(c)) continue;
      tight ??= !!(this.city || this.tomb || this.aboard || this.placeAt(p.x, p.z) || this.interior());
      if (!!c.dragonTuck === tight) continue;
      c.dragonTuck = tight ? 1 : 0;
      if (c === this.S.player) this.refreshPlayerModel();
    }
  }
  dismount(why) {
    const h = this.S.horse, p = this.lastRide || this.player.body.pos;
    if (!h) return;
    const m = p.m || (p === this.lastRide ? 'world' : this.mapKey());
    h.wait = this.horseSpot(why === 'walk' || why === 'down' ? this.besideYou(p) : p, m);
    if (why === 'aboard' && this.convoy) { h.wait.tow = true; this.horseTow(h); }
    this.riding = false; this.lastRide = null;
    const msg = { indoors: `You get down and leave ${h.name} tied up outside.`, walk: `You get down and tie ${h.name} up here. (E beside it to ride again; Z again to walk quietly.)`,
      down: `You get down and tie ${h.name} up here. (E beside it to ride again.)`,
      water: `${h.name} won't go into deep water. It waits on the bank.`, aboard: this.convoy ? `${h.name} is tied on behind ${this.convoy.w?.name || 'the wagon'}, and comes along.` : `${h.name} waits where you climbed aboard.`,
      dragon: `${h.name} is not going to carry a dragon. It waits here until you are yourself again.`,
      beast: `${h.name} will not carry a ${RACES[this.S.player.race].name.toLowerCase()}. It shies away and waits.` }[why];
    if (msg) this.ui.toast(msg, 2800);
  }
  // A step to your side (or behind you) where a horse can stand, so you don't get down inside it. The whole of its
  // body has to fit, not just the spot under its middle: a horse left half inside a signpost or a fence has you stuck
  // in that post the moment you mount. Failing every step round you, it stands where you do.
  besideYou(p) {
    const yaw = this.player.yaw, W = this.world, s = Math.sin(yaw), c = Math.cos(yaw);
    const dirs = [[c, -s], [-c, s], [-s, -c], [c - s, -s - c], [-c - s, s - c], [s, c], [c + s, c - s], [s - c, s + c]];
    for (const d of [1.4, 2.2]) for (const [ux, uz] of dirs) {
      const L = Math.hypot(ux, uz), x = p.x + ux / L * d, z = p.z + uz / L * d, y = W.surfaceY(Math.floor(x), Math.floor(z), p.y, 1, 1);
      if (y == null || Math.abs(y - p.y) > 1 || W.isWater(Math.floor(x), Math.floor(y), Math.floor(z)) || !bodyFits(W, x, y, z)) continue;
      return { x, y, z };
    }
    return { x: p.x, y: p.y, z: p.z };
  }
  // The nearest spot within a few blocks of (x, y, z), on ground you can stand on, with no roof over it and room for a
  // body; null if there is none.
  openGroundNear(x, y, z, reach = 8) {
    const W = this.world, x0 = Math.floor(x), y0 = Math.floor(y), z0 = Math.floor(z);
    const open = (cx, cy, cz) => { for (let dy = 2; dy <= 16; dy++) if (W.isSolid(cx, cy + dy, cz)) return false; return true; };
    let best = null, bd = 1e9;
    for (let dz = -reach; dz <= reach; dz++) for (let dx = -reach; dx <= reach; dx++) {
      const d = Math.hypot(dx, dz);
      if (d > reach || d >= bd) continue;
      for (const dy of [0, -1, 1, -2, 2]) {
        const cx = x0 + dx, cy = y0 + dy, cz = z0 + dz;
        if (!W.standable(cx, cy, cz) || !open(cx, cy, cz) || !bodyFits(W, cx + 0.5, cy, cz + 0.5)) continue;
        best = { x: cx + 0.5, y: cy, z: cz + 0.5 }; bd = d; break;
      }
    }
    return best;
  }
  // Somewhere clear for you and the horse under you, as near (x, y, z) as can be found: the spot itself if it is clear.
  clearSpot(x, y, z) {
    const W = this.world;
    if (bodyFits(W, x, y, z)) return { x, y, z };
    for (let r = 0.25; r <= 2; r += 0.25) for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2, nx = x + Math.cos(a) * r, nz = z + Math.sin(a) * r;
      for (const ny of [y, y + 1]) if (bodyFits(W, nx, ny, nz) && W.isSolid(Math.floor(nx), Math.floor(ny) - 1, Math.floor(nz))) return { x: nx, y: ny, z: nz };
    }
    return { x, y, z };
  }
  mount() {
    const S = this.S, h = S.horse, e = this.entities.horse;
    if (!h || !e || !h.wait) return;
    if (S.player.dragonOut) { S.player.dragonOut = 0; this.refreshPlayerModel(); } // nobody rides as a dragon
    if (this.walkMode) { this.walkMode = false; this.ui.walkBtn?.classList?.remove('on'); }
    const p = this.player.body.pos, at = this.clearSpot(e.body.pos.x, e.body.pos.y, e.body.pos.z); // never up into a post
    p.x = at.x; p.y = at.y; p.z = at.z;
    // a horse left under a roof (ridden at a gallop into a doorway, where you got down): you lead it out into the open
    // before you get up, or you would be down again at once ("you leave it tied up outside")
    this.intKey = null;
    if (this.interior()) { const o = this.openGroundNear(p.x, p.y, p.z); if (o) { p.x = o.x; p.y = o.y; p.z = o.z; } }
    this.player.body.vel = { x: 0, y: 0, z: 0 };
    this.player.yaw = e.yaw;
    h.wait = null;
    this.lastRide = this.horseSpot(p);
    this.intKey = null;
    this.ui.toast(`You swing up onto ${h.name}.${h.lame > S.t ? ' It is lame: walk it gently.' : h.hungry ? ' It is hungry and slow.' : ''}`, 2400);
  }
  // The horses for sale outside a foreign city's gate (rpg/horses.js STABLES): where each of the land's kinds stands
  // tethered in the coach yard, near its master, and where one you buy or have fetched waits. Open ground, clear of the
  // road in at the gate and of each other. null on a land where no horses are sold.
  cityStable() {
    const C = this.city;
    if (!C || !HR.STABLES[C.region]) return null;
    if (C.stable) return C.stable;
    const W = this.world, M = W.plan.meta[C.region], at = W.plan.meta.coach?.work;
    if (!at) return null;
    const kinds = HR.stockAt(C.region, this.S.flags), A = M.arrival, gate = M.landmarks?.find((l) => l.id === 'gate') || A;
    const fx = Math.sin(M.arrivalYaw), fz = Math.cos(M.arrivalYaw), ax = A.x - fx * 12, az = A.z - fz * 12, L2 = Math.hypot(gate.x - ax, gate.z - az) ** 2 || 1;
    const offRoad = (x, z) => { const t = clamp(((x - ax) * (gate.x - ax) + (z - az) * (gate.z - az)) / L2, 0, 1); return Math.hypot(x - ax - (gate.x - ax) * t, z - az - (gate.z - az) * t); };
    const roofed = (x, y, z) => { for (let dy = 2; dy <= 7; dy++) if (W.isSolid(x, y + dy, z)) return true; return false; };
    // a horse standing along x or along z: room for the whole length of it
    const fits = (x, y, z, along) => [-1, 0, 1].every((k) => { const cx = x + (along ? k : 0), cz = z + (along ? 0 : k); return W.standable(cx, y, cz) && bodyFits(W, cx + 0.5, y, cz + 0.5) && !roofed(cx, y, cz) && !W.isWater(cx, y, cz); });
    const cells = [];
    for (let dz = -16; dz <= 16; dz++) for (let dx = -16; dx <= 16; dx++) { const d = Math.hypot(dx, dz); if (d >= 2.5 && d <= 16) cells.push([dx, dz, d]); }
    cells.sort((p, q) => p[2] - q[2] || p[0] - q[0] || p[1] - q[1]);
    const spots = [];
    for (const [dx, dz] of cells) {
      if (spots.length > kinds.length) break;
      const x = at.x + dx, z = at.z + dz, y = W.surfaceY(x, z, at.y, 2, 2);
      if (y == null || Math.abs(y - at.y) > 1 || offRoad(x, z) < 4 || Math.hypot(x - A.x, z - A.z) < 5 || spots.some((s) => Math.hypot(s.x - 0.5 - x, s.z - 0.5 - z) < 3.4)) continue;
      const along = fits(x, y, z, true) ? true : fits(x, y, z, false) ? false : null;
      if (along == null) continue;
      // it stands with its head toward its master
      spots.push({ x: x + 0.5, y, z: z + 0.5, yaw: along ? (dx > 0 ? -Math.PI / 2 : Math.PI / 2) : (dz > 0 ? Math.PI : 0) });
    }
    const yard = spots.pop() || { x: at.x + 0.5, y: at.y, z: at.z + 1.5, yaw: 0 };
    return (C.stable = { stock: spots.map((p, i) => ({ kind: kinds[i], ...p })), yard: { x: yard.x, y: yard.y, z: yard.z } });
  }
  // Where a horse waits at the stable you are dealing with: its yard outside E-Rantel, or the coach yard of the city.
  stableSpot() { const st = this.cityStable(); return st ? this.horseSpot(st.yard) : { ...HR.YARD }; }
  // At a stable (sim/npcs.js stable_er; abroad, whoever keeps the coach yard): buy (your own horse part-exchanged, the new
  // one given the name you choose), rename, sell, have it treated or fetched.
  buyHorse(kind, name = '') {
    const S = this.S, H = HR.HORSES[kind], had = S.horse;
    const err = HR.buy(S, kind, H.price, S.t, (S.t | 0) + kind.length * 7, name);
    if (err) return err;
    S.horse.wait = this.stableSpot();
    if (kind === HR.TOP || kind === 'sleipnir') (S.flags ||= {})['horse.best'] = true; // (100%: game/completion.js)
    this.riding = false; this.lastRide = null;
    const F = HR.fodderOf(S.horse);
    this.journal(`You buy ${S.horse.name}, ${HR.kindName(kind, true)}${had ? `, trading in ${had.name}` : ''}. It is waiting in the ${this.city ? 'coach' : 'stable'} yard. ${F ? `Fodder costs ${F} copper a day.` : 'It needs no fodder bought.'}`, true);
    this.sfx?.('coin');
    return null;
  }
  renameHorse(name) {
    const h = this.S.horse, was = h?.name, err = HR.rename(h, name);
    if (err) return err;
    if (h.name !== was) this.journal(`${was} answers to ${h.name} now.`);
    return null;
  }
  sellHorse() {
    const S = this.S, h = S.horse;
    if (!h) return 'You have no horse.';
    const p = HR.sellPrice(h, S.t);
    S.coin += p; S.horse = null; this.riding = false; this.lastRide = null;
    this.journal(`You sell ${h.name} back to the stable for ${fmtCoins(p)}.`, true);
    return null;
  }
  vetHorse() {
    const S = this.S, h = S.horse;
    if (!h || !(h.lame > S.t)) return 'Your horse is not lame.';
    if (S.coin < HR.VET_FEE) return `It costs ${fmtCoins(HR.VET_FEE)}.`;
    S.coin -= HR.VET_FEE; h.lame = 0;
    this.journal(`${this.city ? 'The coachmaster' : 'The stablemaster'} cleans and binds ${h.name}'s wound with a poultice. It is sound again.`, true);
    return null;
  }
  fetchHorse() {
    const S = this.S, h = S.horse;
    if (!h) return 'You have no horse.';
    if (!h.wait) return 'You are riding it.';
    const fee = this.fetchFee();
    if (S.coin < fee) return `It costs ${fmtCoins(fee)}.`;
    const far = HR.waitMap(h) !== this.mapKey();
    S.coin -= fee; h.wait = this.stableSpot();
    if (this.entities.horse) { const b = this.entities.horse.body.pos; b.x = h.wait.x; b.y = h.wait.y; b.z = h.wait.z; }
    this.journal(`${this.city ? 'A groom' : 'A stable lad'} rides out for ${h.name} and leads it back to the ${this.city ? 'coach' : 'stable'} yard${far ? ', all the way from another land' : ''}.`, true);
    return null;
  }
  // Where your horse waits, in words, when that is not the land you are on: "in Arwintar", "on the borderlands".
  horseLand() {
    const m = HR.waitMap(this.S.horse);
    if (!m || m === 'world') return 'in the borderlands';
    if (m === 'estate') return 'on your own land';
    if (m.startsWith('road_')) return `on the road to ${REGIONS[m.slice(5)]?.name || 'another land'}`;
    if (m.startsWith('tt_')) return 'at Thistlewick';
    if (HR.STABLES[m]) return `at ${HR.STABLES[m].place}`;
    return m === 'holy_north' ? 'in the north of the Holy Kingdom' : `in ${REGIONS[m]?.name || 'another land'}`;
  }
  // What it costs to have your horse fetched here: dearer from another land.
  fetchFee() { return HR.waitMap(this.S.horse) === this.mapKey() ? HR.FETCH_FEE : HR.FETCH_ABROAD; }

  // ------------------------------------------------------------------ the Borderland Post (rpg/coach.js)
  // Wait at the stop for the next coach, pay, ride: time passes on the road. Now and then robbers try it, and you
  // either fight beside the coach's guard or keep your head down and hope the driver gets through.
  coachRide(from, to, robbers = null) { // robbers: true/false decides the roll (the tests use it)
    const S = this.S, heads = 1 + S.party.length;
    if (!CO.served(S, to)) return `Nobody at the stop will sell you a seat to somewhere you have never been.`;
    const c = CO.nextCoach(from, to, S.t, heads);
    if (!c) return 'No coach runs between those stops.';
    if (S.coin < c.fare) return `The fare is ${fmtCoins(c.fare)}${heads > 1 ? ` for the ${heads} of you` : ''}.`;
    S.coin -= c.fare;
    (S.coachKnown ||= {})[from] ||= S.t;
    this.ui.close?.(true);
    this.endTalk?.();
    // your horse goes tied behind the coach: the one you rode to the stop, or one tied up near it
    const h = S.horse, horse = this.horseComes(from);
    if (horse) { const st = CO.standAt(from); h.wait = { x: st.x, y: heightAt(st.x, st.z) + 1, z: st.z }; } // off you and onto the coach's tail
    this.riding = false; this.lastRide = null;
    if (c.depart - S.t > 60) this.advanceTime(c.depart - S.t);
    const T = CO.STOPS[to], r = new RNG((S.t | 0) ^ 0xc0ac4);
    const place = (x, z) => { this.placePlayer({ x: Math.floor(x), z: Math.floor(z), y: Math.floor(heightAt(x, z)) + 1 }, undefined, { leaveHorse: true }); this.lastRide = null; };
    // where you change coaches (rpg/coach.js nextCoach): your horse is led from one coach's tail to the next
    const changes = c.change.length ? ` You change coaches at ${c.change.map((id) => CO.STOPS[id].name.replace(/, north gate$/, '')).join(' and ')}.` : '';
    const finish = (note) => {
      if (S.dead) return;
      if (c.arrive - S.t > 0) this.advanceTime(c.arrive - S.t);
      place(T.x, T.z);
      (S.coachKnown ||= {})[to] ||= S.t;
      S.coachRides = (S.coachRides || 0) + 1; // (game/completion.js)
      // you get down behind the coach (it stands at the stop: rpg/coach.js standAt), and your horse is led round to you
      const st = CO.standAt(to), p = this.player.body.pos;
      this.player.yaw = Math.atan2(st.x - p.x, st.z - p.z);
      const led = horse && S.horse === h;
      if (led) h.wait = this.besideYou(p);
      this.mode = 'explore';
      this.journal(`${note ? note + ' ' : ''}The coach sets you down at ${T.name} at ${fmtClock(S.t)}.${led ? ` The driver's boy unties ${h.name} from the back of the coach and hands you the reins.` : ''}`, true);
    };
    const ride = `${c.legs.length > 1 ? 'The coaches rattle' : `${CO.LINES[c.legs[0].line].name.replace(/^the /, 'The ')} rattles`} along the road for ${Math.max(1, Math.round((c.arrive - c.depart) / 60))} minutes.${changes}`;
    // robbers on the road: somewhere on one of the rides, outside E-Rantel's walls (no robbers inside the city)
    let spot = null, leg = null;
    if (robbers !== false && (robbers === true || r.float(0, 1) < c.risk)) {
      const legs = c.legs.slice().sort((a, b) => b.risk - a.risk); // the riskiest first: that is where they wait
      for (const L of robbers === true ? legs : [legs.find((l) => r.float(0, 1) < l.risk / c.risk) || legs[0]]) {
        for (let k = 0; k < 8 && !spot; k++) { const at = r.float(0.2, 0.8), q = CO.legPoint(L, at); if (erZone(q.x, q.z) < 0) { spot = { ...q, at }; leg = L; } }
        if (spot) break;
      }
    }
    if (!spot) { finish(ride); return null; }
    this.advanceTime(leg.depart + (leg.arrive - leg.depart) * spot.at - S.t);
    const pt = spot, yaw = spot.yaw;
    place(pt.x, pt.z);
    this.player.yaw = yaw;
    // the coach pulled up on the road beside you, the robbers in the road ahead
    const coach = this.coachOnRoad(pt.x + Math.cos(yaw) * 2.4, pt.z - Math.sin(yaw) * 2.4, yaw);
    const unCoach = () => { if (this.entities.list.includes(coach)) this.entities.remove(coach); };
    if (horse) { const cp = coach.body.pos; h.wait = { x: cp.x - Math.sin(yaw) * 3, y: cp.y, z: cp.z - Math.cos(yaw) * 3 }; } // tied at its tail
    const lvl = clamp(Math.round(this.partyChars().reduce((a, x) => a + CH.totalLevel(x), 0) / this.partyChars().length), 3, 10);
    const n = 2 + Math.floor(r.float(0, 1) * 3);
    const members = Array.from({ length: n }, (_, i) => [i % 3 === 1 ? 'bandit_archer' : 'bandit', lvl + (i === 0 ? 1 : 0)]);
    const foes = () => members.map(([m, l]) => unitFromMonster(m, 'enemy', { lvl: l }));
    const guard = () => unitFromMonster(CO.GUARD, 'ally', { lvl: CO.GUARD_LVL, name: 'Coach guard', uid: 'coach_guard' });
    this.mode = 'explore';
    this.journal('Robbers block the road and the coach lurches to a halt!', true);
    const fight = () => {
      this.startBattle({ enemies: foes(), allies: [guard()], title: 'Robbers on the road', from: { x: pt.x + Math.sin(yaw) * 6, z: pt.z + Math.cos(yaw) * 6 }, onEnd: (res) => { setTimeout(unCoach, 0); if (res.state !== 'defeat') setTimeout(() => finish(res.state === 'victory' ? 'The guard wipes his blade and climbs back up beside the driver.' : 'You scramble back aboard as the driver whips the team on.'), 0); } });
      if (horse && S.horse === h) this.horseInFight = true; // tied behind the coach: if they beat you, they lead it off
    };
    this.ui.choice(`Robbers block the road: ${countNames(members.map(([id]) => MONSTERS[id].name))}. The coach's guard is already climbing down with his sword out.`, [
      { label: 'Fight beside the guard', threat: this.threat(foes(), [guard()]), fn: fight },
      { label: 'Keep your head down inside', fn: () => {
        unCoach();
        // the guard fights them without you, out of your sight (rpg/combat.js fightUnseen): the battle engine, not dice
        const fought = fightUnseen([guard()], foes(), (r.float(0, 1) * 1e9 | 0) + 1, { title: 'The coach\'s guard on the road' });
        if (fought.won) { finish(`You keep your head down. Outside there is shouting, the ring of steel, a scream; then quiet, and the guard climbs back up beside the driver, breathing hard${fought.allies[0].hp < fought.allies[0].maxHp / 3 ? ' and bleeding' : ''}. ${fought.enemies.filter((u) => !u.alive).length} of them lie in the road. The coach rolls on.`); return; }
        const took = Math.floor(S.coin * CO.ROB_TAKE);
        S.coin -= took;
        const lost = horse && S.horse === h && !HR.HORSES[h.kind]?.keeps && r.float(0, 1) < 0.5;
        if (lost) S.horse = null;
        finish(`You keep your head down. Outside there is shouting and the ring of steel, and then the guard is down in the road. The robbers drag the passengers out and go through their purses${took ? `. They take ${fmtCoins(took)} from you` : ''}${lost ? `, and lead ${h.name} away` : ''}.`);
      } },
    ]);
    return null;
  }
  // Does your horse come along on the coach from this stop? The one you are riding does, and one tied up within
  // HORSE_REACH of the stop (the stable yard below E-Rantel's stop is): the driver's boy fetches it. One left further
  // off stays where it is.
  horseComes(from) {
    const h = this.S.horse, s = CO.STOPS[from];
    if (!h || !s) return false;
    return !h.wait || Math.hypot(h.wait.x - s.x, h.wait.z - s.z) <= CO.HORSE_REACH;
  }
  // A Borderland Post coach (a scenery entity): stopped on the road by robbers, or standing at a stop to be boarded
  // (stop: its id; game/entities.js syncCoaches). It blocks its cells of a battle grid as cover, as your own wagon
  // does (game/convoy.js), and you can't walk through it or its team.
  coachOnRoad(x, z, yaw, stop = null, name = 'The Borderland Post') {
    const E = this.entities, near = stop ? Math.floor(heightAt(x, z)) + 1 : this.player.body.pos.y;
    const y = E.groundY?.(Math.floor(x), Math.floor(z), near) ?? near;
    const inner = wagonModel(11), outer = new THREE.Group(); outer.add(inner); outer.userData.height = 2.0;
    const U = inner.userData;
    const e = E.makeEnt('scene', outer, x, y, z, { yaw, scenery: true, name, coachStop: stop, talkable: !!stop, reach: 3.4, reachMid: 1.05,
      update: (_, dt) => {
        const P = this.player.body.pos;
        if (Math.hypot(P.x - x, P.z - z) > 40) return;
        for (const hm of U.horses || []) animate(hm, dt, 'idle', 1);
        if (U.driver) animate(U.driver, dt, 'sit');
        if (stop && !this.aboard && this.mode === 'explore') pushOutOf(P, e);
      } });
    const c = Math.cos(yaw), s = Math.sin(yaw);
    e.blockGrid = (grid) => {
      for (let lz = -1.6; lz <= 3.7; lz += 0.4) for (let lx = -0.85; lx <= 0.85; lx += 0.4) {
        const gx = Math.floor(x + lz * s + lx * c) - grid.ox, gz = Math.floor(z + lz * c - lx * s) - grid.oz;
        if (gx < 0 || gz < 0 || gx >= grid.w || gz >= grid.h) continue;
        const i = gz * grid.w + gx;
        grid.blocked[i] = 1; grid.blockH[i] = Math.max(grid.blockH[i], grid.height[i] + 2.5);
      }
    };
    return e;
  }
  levelOf(c) { return c ? CH.totalLevel(c) : 0; }
  // Sunlight on you (vampires burn) and forest round you (elves fight at home among the trees).
  // what the field of a fight is (rpg/racial.js: Moon-Change needs night, Call of the Wild the land's own beast)
  battleLand(indoors = this.interior()) {
    const pos = this.player.body.pos;
    const C = this.battleCtx();
    const cave = !!this.tomb || !!this.world.gen.underground?.(pos.x, pos.z);
    return { night: C.night, forest: C.forest, indoors, land: cave ? 'cave' : C.forest ? 'forest' : 'plains' };
  }
  battleCtx() {
    const pos = this.player.body.pos;
    const sun = isDaylight(hourOf(this.S.t)) && this.world.topY(Math.floor(pos.x), Math.floor(pos.z)) <= pos.y + 2;
    const forest = !this.city && !this.interior() && forestMask(pos.x, pos.z) > 0.55;
    return { sun, forest, night: isNight(hourOf(this.S.t)) };
  }
  // Your side of a fight: you and the companions with you, as you are now.
  // World Savior's growth is the club's own (data/canon_items.js), kept on the save (S.saviorBlows): whoever holds it
  // swings it with every blow it has ever landed, in anyone's hands. Lent to its holder for a fight (the battle counts
  // on the holder, combat.js strikeRoll) and taken back after (saviorReturn). A save from before this keeps the most
  // any one person had landed with it.
  saviorLend() {
    const S = this.S, all = [S.player, ...Object.values(S.companions || {})].filter(Boolean);
    if (S.saviorBlows == null) S.saviorBlows = Math.max(0, ...all.map((c) => c.saviorBlows || 0));
    const held = all.filter((c) => ITEMS[c.equip?.main]?.savior || ITEMS[c.equip?.off]?.savior);
    for (const c of held) c.saviorBlows = Math.max(c.saviorBlows || 0, S.saviorBlows); // never less than a fight still under way has made it
    return held;
  }
  // Outside a fight: everyone gets the club's count, so the sheets and the stats-if-equipped previews show what it
  // would really strike for in their hands (character.js derived saviorK). Extra: anyone else being looked at.
  saviorSync(...extra) {
    const S = this.S;
    this.saviorLend();
    for (const c of [S.player, ...Object.values(S.companions || {}), ...extra].filter(Boolean)) c.saviorBlows = Math.max(c.saviorBlows || 0, S.saviorBlows || 0);
    return S.saviorBlows || 0;
  }
  saviorReturn(held) {
    const S = this.S;
    for (const c of held || []) {
      if (ITEMS[c.equip?.main]?.savior || ITEMS[c.equip?.off]?.savior) S.saviorBlows = Math.max(S.saviorBlows || 0, c.saviorBlows || 0);
    }
  }
  battleAllies(ctx = this.battleCtx(), enemies = null) {
    this.saviorLent = this.saviorLend();
    const own = this.partyChars().map((c) => (c.monster && MONSTERS[c.monster] ? this.monsterAlly(c) : unitFromChar(c, 'ally', { controlled: c.isPlayer || c.tactic !== 'auto', ctx, uid: c.isPlayer ? 'player' : c.id })));
    // a team out on a job with you (sim/teamup.js) fights beside you on its own judgement (not in the Tomb)
    if (!this.tomb) for (const n of TU.withYou(this.S)) own.push(TU.unitFor(this.S, n, 'ally'));
    // and anyone you have commissioned (sim/commission.js), unless they think this one is suicide
    if (!this.tomb) for (const id of CM.hiredIds(this.S)) {
      const n = this.S.npcs[id];
      if (!n || n.alive === false || (enemies && !CM.joins(this.S, id, enemies).ok)) continue;
      const u = TU.unitFor(this.S, n, 'ally');
      u.hired = true;
      own.push(u);
    }
    // and the characters of players away that you have hired (game/coophire.js), on Auto
    if (!this.tomb && this.S.coop && this.coop?.online) own.push(...this.coop.hire.standUnits(ctx));
    // and a team of the road you hired, or one near you that likes you (game/wteams.js)
    if (!this.tomb) own.push(...(this.wteams?.allies(enemies) || []));
    return own;
  }
  // Sizing up a fight before you pick it (rpg/threat.js): their level, and the danger to you and your companions.
  // o.surprise: you would catch them unaware (an ambush)
  threat(enemies, extraAllies = [], o = {}) {
    if (!enemies?.length) return null;
    // as hard as the world's difficulty would make them in the fight (rpg/difficulty.js), unless it is for sport
    if (!o.sport) enemies = DF.toughened(enemies, this.S);
    enemies = enemies.map(u => estimate(u, this.S.player, this.S.t));
    // (o.arena: a fight in an arena, where your side goes in fresh)
    const side = (...a) => (o.arena ? CH.whileFresh(this.partyChars(), () => this.battleAllies(...a)).filter((u) => !u.ref?.mission) : this.battleAllies(...a));
    const as = o.as ? side().filter((u) => u.uid === o.as).slice(0, 1) : [];
    const r = TH.assess([...(as.length ? as : o.solo ? side().slice(0, 1) : side(undefined, enemies)), ...extraAllies], enemies, this.S.inv, o);
    const own = enemies.filter((u) => !u.joins); // the level shown is of those you face, not who would join them
    return { danger: r.danger, edge: r.edge, cantHurt: r.cantHurt, why: r.why, lvl: TH.groupLevelText(own.length ? own : enemies), long: own.length === 1 ? TH.levelText(own[0], true) : null, n: own.length, joiners: enemies.length - own.length };
  }
  // The same, as words: "Lv 9 · Deadly", following the setting for what attack prompts show.
  threatText(th) {
    if (!th) return '';
    const m = this.settings.threatInfo || 'both';
    return [m !== 'danger' && th.lvl, m !== 'level' && th.danger.name].filter(Boolean).join(' · ');
  }
  // A monster group's reading, kept for a second (the prompt asks every frame), counting the ambush if they
  // have not noticed you.
  packThreat(pack) {
    const now = performance.now(), surprise = this.entities.unaware(pack);
    if (!pack.threat || now - pack.threatAt > 1000 || pack.threatSurprise !== surprise) {
      pack.threat = this.threat([...this.packUnits(pack), ...this.joinersFor(pack)], this.wagonAllies(), { surprise });
      pack.threatAt = now; pack.threatSurprise = surprise;
    }
    return pack.threat;
  }
  // Battle units for a group's members, each tied to its model in the world (a group shows at most four; the
  // rest stand with the leader).
  packUnits(pack, o = {}) {
    return pack.members.map(([mid, lvl, name], i) => {
      const u = unitFromMonster(mid, 'enemy', { lvl, name }), e = pack.ents[i];
      if (e) u.ent = e;
      if (e?.hpLeft != null) u.hp = Math.max(1, Math.min(u.hp, Math.round(e.hpLeft))); // wounded already (a fight you watched: game/brawl.js)
      u.wp = (e || pack.ents[0])?.body.pos; Object.assign(u, o);
      return u;
    });
  }
  // When someone who heard the fight reaches the field, in ticks of the battle's charge clock: the cells
  // between where they stand and the field's edge at their pace, plus half a turn to react; 0 if they are on
  // the field already (behind a wall that cuts them off counts as 4 cells out). grid: the battle's, or for
  // the danger rating, before there is one, the 13 by 11 field a fight here would have.
  arrivalTick(u, hx, hz, grid) {
    let out;
    if (hx >= 0 && hz >= 0 && hx < grid.w && hz < grid.h) { if (!grid.blocked?.[hz * grid.w + hx]) return 0; out = 4; }
    else out = Math.max(-hx, hx - grid.w + 1, -hz, hz - grid.h + 1);
    return Math.round((Math.ceil(out / Math.max(2, u.s.move || 4)) + 0.5) * 100 / Math.max(3, u.s.speed || 10));
  }
  // Those who would hear a fight with this group and come to it (entities.whoHears), as units with .at.
  joinersFor(pack) {
    const P = this.player.body.pos, cx = Math.floor(P.x), cz = Math.floor(P.z);
    const grid = { w: 13, h: 11, ox: Math.round(cx - 6.5), oz: Math.round(cz - 5.5) };
    const out = [];
    for (const { pack: q } of this.entities.whoHears(pack).join) for (const u of this.packUnits(q, { joins: true, joinPack: q })) {
      u.at = this.arrivalTick(u, Math.floor(u.wp.x) - grid.ox, Math.floor(u.wp.z) - grid.oz, grid);
      out.push(u);
    }
    return out;
  }
  // A wagon you ride with is on the map whenever you are (not abroad); one that is no longer riding is not. In a
  // foreign city you walk, a wagon that came with you stands outside its gate.
  // The wagons you sent alone, drawn where their timetables put them (game/lonewagon.js): one view for each wagon
  // on the road without you, made as it sets out and dropped when it is home (or a save is loaded).
  loneUpdate(dt) {
    const S = this.S, V = (this.loneViews ||= new Map()), wagons = CAR.biz(S).wagons;
    this.loneSpots = {}; // where wagons stand waiting this frame (lonewagon.js lines them up)
    // on a trip without you: where its timetable puts it; at home with nothing to do: parked at its town's road end
    for (const w of wagons) {
      const want = w.trip ? (w.trip.ride ? null : LoneWagon) : ParkedWagon, v = V.get(w.id);
      if (v && v.constructor !== want) { v.end(); V.delete(w.id); }
      if (want && !V.has(w.id)) V.set(w.id, new want(this, w));
    }
    for (const [id, v] of V) {
      if (!wagons.includes(v.w)) { v.halt = null; v.despawn(); V.delete(id); continue; } // another save was loaded
      v.update(dt);
    }
  }
  // the ones drawn near you, whose robbers you could meet in person (careers.js caravanTick leaves them be)
  loneLive() { return new Set([...(this.loneViews || new Map())].filter(([, v]) => v instanceof LoneWagon && v.spawned()).map(([id]) => id)); }
  // in a fight: the guards of the wagon you ride with, and the guards and escorts of any wagon of yours near it
  wagonAllies() { return [...(this.convoy?.guardUnits() || []), ...[...(this.loneViews?.values() || [])].flatMap((v) => v.allies())]; }
  convoyCheck() {
    const S = this.S, B = CAR.biz(S);
    // the coach to another land, on the long road (game/coachride.js)
    const coach = this.city?.road && S.road?.coach;
    if (coach) {
      if (this.convoy && this.convoy.w !== coach) this.convoy.end();
      if (!this.convoy) this.convoy = new CoachRide(this, coach);
      return;
    }
    const w = this.city?.road ? B.wagons.find((x) => x.trip?.ride?.road && x.id === S.road?.wagon)
      : this.city ? B.wagons.find((x) => x.trip?.ride?.abroad === this.city.region)
      : S.abroad ? null : B.wagons.find((x) => x.trip?.ride && !x.trip.ride.abroad && !x.trip.ride.road);
    if (this.convoy && this.convoy.w !== w) this.convoy.end();
    if (!this.convoy && w) this.convoy = new Convoy(this, w);
  }
  // At the edge of the map with your wagon, riding on: onto the long road itself (world/longroad.js), the wagon
  // driving it beside you at a horse's walk. Whoever waits on it (rolled here, with the land's own danger) stands
  // somewhere along it; the paces you make together are the journey's days; at its far end is the land.
  wagonCross(cv) {
    const S = this.S, w = cv.w, T = w.trip;
    const stop = TR.journeyQuote(S, T.to, 'walk', this.travelCtx()).problems.filter((x) => !/fare|abroad already/.test(x));
    if (stop.length) { this.ui.toast(stop[0]); return; }
    const chars = this.partyChars(), lvl = chars.reduce((a, c) => a + CH.totalLevel(c), 0) / chars.length;
    const r = new RNG((S.t | 0) ^ 0xc4055), met = CAR.crossRoll(S, w, 'out', () => r.float(0, 1));
    CAR.rideRoad(S, w, 'out', met ? r.float(0.25, 0.8) : null, met ? TR.ambushParty(T.to, lvl, () => r.float(0, 1), this.S) : null);
    if (this.aboard) this.aboard = null;
    cv.end();
    const p = this.player.body.pos;
    S.pos = { x: p.x, y: p.y, z: p.z, yaw: this.player.yaw }; S.edits = this.world.serializeEdits();
    S.road = { region: T.to, home: false, days: T.days, since: S.t, amb: null, wagon: w.id };
    this.journal(`You ride on with ${w.name} along ${roadName(T.to)} for ${REGIONS[T.to].name}: ${T.days} day${T.days === 1 ? '' : 's'} on the road.`, true);
    this.enterRoad(null);
  }
  // (old saves) The days on the long road, and the land beyond: you sell in person there, and the wagon waits for you.
  crossOver(cv) {
    const S = this.S, w = cv.w, T = w.trip, region = T.to, R = REGIONS[region];
    if (!T || S.dead) return;
    if (this.aboard) this.aboard = null;
    cv.end();
    this.advanceTime(T.days * DAY);
    const log = [], r = CAR.crossArrive(S, w, log);
    this.journal(`${T.days} day${T.days === 1 ? '' : 's'} on the road with ${w.name}, and you reach ${R.name}.`, true);
    for (const l of log) this.journal(l, true);
    this.sfx('coin');
    this.arriveAbroad(region, 'wagon');
    this.ui.toast(`${r.sale ? `You sell the cargo in person: ${fmtCoins(r.sale)}. ` : ''}${w.name} waits for you ${TR.CITY_MAPS[region] ? 'on the coach road outside the gate' : 'outside the town'}, to ride home with you.`);
  }
  // Home by your own wagon: the long road (whoever waits on it meets you at the edge of the borderlands, as you
  // come back onto the map), then the road on the map from the edge to the town it set out from.
  // Home with your wagon: out of the land's gate onto the long road, the wagon driving it with you (whoever waits
  // on it is rolled now, the way home a little safer), then at the borderlands' end onto the map (wagonOnMap).
  wagonHome() {
    const S = this.S, region = S.abroad?.region, w = region && CAR.wagonWaiting(S, region);
    if (!w) return 'Your wagon is not here.';
    const T = w.trip, chars = this.partyChars(), lvl = chars.reduce((a, c) => a + CH.totalLevel(c), 0) / chars.length;
    const r = new RNG((S.t | 0) ^ 0xb4c4);
    const met = CAR.crossRoll(S, w, 'back', () => r.float(0, 1));
    CAR.rideRoad(S, w, 'back', met ? r.float(0.25, 0.8) : null, met ? TR.ambushParty(region, lvl, () => r.float(0, 1), this.S) : null);
    S.abroad = null;
    this.ui.close?.(true);
    if (this.city) (S.cityEdits ||= {})[this.city.region] = this.world.serializeEdits();
    S.road = { region, home: true, days: T.days, since: S.t, amb: null, wagon: w.id };
    this.journal(`You set out for home with ${w.name} along ${roadName(region)}: ${T.days} day${T.days === 1 ? '' : 's'} on the road.`, true);
    this.enterRoad(null);
    return null;
  }
  // Off the long road with your wagon at the borderlands' end: back onto the map beside it, where the road leaves
  // the borderlands, and on along the roads to the town it set out from (game/convoy.js).
  wagonOnMap(w, region) {
    const S = this.S, T = w.trip, R = REGIONS[region], r = new RNG((S.t | 0) ^ 0xb4c5);
    CAR.rideHomeFromAbroad(S, w, () => r.float(0, 1));
    this.enterWorld(null);
    const route = CAR.roadRoute(region, T.from), [ax, az] = route[0], [bx, bz] = route[1], d = Math.hypot(bx - ax, bz - az) || 1;
    this.placePlayer({ x: Math.floor(ax + (bx - ax) / d * 2 - (bz - az) / d * 2), z: Math.floor(az + (bz - az) / d * 2 + (bx - ax) / d * 2) }, Math.atan2(bx - ax, bz - az));
    this.mode = 'explore';
    this.journal(`After ${T.days} days on the road you and ${w.name} are back in the borderlands, at the ${PLACES[R.edge].name.replace(/ \(.*\)/, '')}.`, true);
    this.convoyCheck();
    this.autosave('road end', true);
  }
  startConvoy(w) {
    this.convoyCheck();
    const n = w.trip.guards || 0;
    this.journal(`${w.name} waits for you on the road out of ${CAR.placeName(w.at)}${n ? `, with ${n} hired guard${n === 1 ? '' : 's'}` : ''}. It sets off when you come near.`, true);
  }
  partyChars() { return [this.S.player, ...this.S.party.map((id) => this.S.companions[id]).filter((c) => c && !c.waitAt && !c.caravan)]; }
  // surprise: the player reached them before they noticed (walked into them, or chose Attack, while they wandered)
  // The fight is heard: kin nearby come to it (on the field already, or arriving at its edge some turns in) and
  // everyone else in earshot keeps clear of it (entities.whoHears).
  engagePack(pack, { surprise = false, bossMods = null } = {}) {
    if (this.mode !== 'explore' || this.ui.modalOpen()) return;
    if (pack.noReach > performance.now()) return; // out of reach a moment ago (startBattle): not tried again at once
    if (pack.mirror) { this.coop?.mon?.claim(pack, { surprise }); return; } // another player's (game/coopmon.js): their game hands it over first
    const L = pack.loc ? Q.LOCATIONS[pack.loc] : null;
    const heard = this.entities.whoHears(pack), packs = [pack, ...heard.join.map((j) => j.pack)];
    const boss = pack.members.some(([m]) => MONSTERS[m].tags.includes('boss'));
    const lead = pack.ents[0]?.body.pos;
    // a guardian who lost its game and fights alone (game/guardtalk.js): the rest of its group stands aside
    const enemies = this.packUnits(pack).filter((u) => !bossMods?.noGuards || u.boss);
    const coming = heard.join.flatMap((j) => this.packUnits(j.pack, { joins: true }));
    const P = this.player.body.pos;
    for (const q of heard.flee) this.entities.scare(q, P);
    const cv = this.convoy, raid = packs.find((p) => p.raid), riot = packs.some((p) => p.riot);
    // raiders on your land: the people who came out stand with you, as they are where they stand
    const friends = raid ? this.raidFriends().map((f) => { const e = this.entities.npc.get(f.id); if (e) f.unit.ent = e; return f.unit; }) : [];
    // a siege (rpg/tenants.js): the second band comes over the fields from the far side some turns in, and your people
    // who cannot fight are in the square too
    const siege = raid?.siege, neutrals = [];
    if (siege) {
      const wave = TEN.siegeWave(this.S, siege.seed).map(([mid, up], i) => { const u = unitFromMonster(mid, 'enemy', { lvl: MONSTERS[mid].lvl + up }); u.wp = { x: siege.from.x, z: siege.from.z + (i - 1) * 2 }; u.at = 30; if (!i) u.waveText = 'More torches come over the fields from the far side: the second band.'; return u; });
      coming.push(...wave);
      for (const n of TEN.bystanders(this.S, new Set(friends.map((u) => u.uid)))) {
        const u = makeNeutral(n.name, { hp: 14 + 2 * (n.lvl || 1), npcId: n.id, uid: n.id, look: n.look });
        u.npcRec = n; const e = this.entities.npc.get(n.id); if (e) u.ent = e;
        neutrals.push(u);
      }
    }
    // Battle snapshots carry scalar metadata. Only credit a helper who has
    // the exact same posting, stage and group, never a similar quest by title.
    const huntGroups = packs.filter(p => p.contract).map(p => p.contract + ':' + p.gi).join('|');
    const fight = this.startBattle({
      onUnreachable: () => { for (const p of packs) p.inFight = false; pack.noReach = performance.now() + 8000; },
      enemies, coming, neutrals, allies: [...this.wagonAllies(), ...friends, ...HU.hunterAllies(this, packs)], from: lead ? { x: lead.x, z: lead.z } : null, meta: raid ? { raid: true, siege: !!siege } : riot ? { riot: true, lethal: false } : huntGroups ? { huntGroups } : undefined,
      title: (siege ? 'The siege of your land' : raid ? 'Raiders on the road in' : L ? L.name : `${pack.members[0][2] || MONSTERS[pack.members[0][0]].name}${pack.members.length > 1 ? ' and others' : ''}`) + (surprise ? ' (caught unaware)' : ''),
      surprise: surprise ? 'ally' : null, bossMods,
      canFlee: !boss || pack.members.some(([m]) => m === 'hamsuke') || !!pack.story,
      onEnd: (res, b) => {
        for (const p of packs) p.inFight = false;
        HU.hunterAfter(this, b);
        if (cv && b) cv.afterFight(packs, res, b);
        if (b) for (const v of this.loneViews?.values() || []) v.afterFight(packs, res, b);
        if (raid) { for (const p of packs) if (this.entities.packs.includes(p)) this.entities.removePack(p); this.raidOver(res, b); return; }
        for (const q of heard.flee) if (this.entities.packs.includes(q)) this.entities.fleeAhead(q);
        for (const p of packs) {
          // Streaming or a co-op refresh can unload the field actor before battle settlement.
          if (res.state === 'victory' && p.contract) this.contractGroupBeaten(p);
          if (res.state === 'victory' && p.questId) MIS.packBeaten(this, p.questId); // (work with the Tomb's people)
          if (!this.entities.packs.includes(p)) continue;
          if (res.state === 'victory') {
            this.entities.removePack(p);
            if (p.riot) this.riot?.packBeaten(p.riot); // the demons in the royal capital's streets (game/riot.js)
            if (p.road && this.S.road?.amb) { this.S.road.amb.done = true; this.journal(`You beat off the ${this.S.road.amb.title.replace(/^./, (c) => c.toLowerCase())} and the road is clear.`, true); }
            if (p.loc) {
              const S = this.S;
              (S.locKilled[p.loc] ||= []).push(...(p.gis || [p.gi])); // (a place held as one: all its groups at once)
              if (!Q.locGroupsLeft(S, p.loc)) this.locationCleared(p.loc); // (a group whose leader is gone for good is not waiting there)
            }
          } else if (res.state === 'fled') { p.cool = 12; p.state = 'return'; }
        }
        if (res.state === 'victory') this.lairAfterFight(packs);
      },
    });
    if (!fight) pack.noReach = performance.now() + 8000; // they cannot be got at from here (startBattle)
    else for (const p of packs) p.inFight = true; // (shown to the other players of a co-op world as fighting: game/coopmon.js)
  }
  locationCleared(lid) {
    const S = this.S;
    S.cleared[lid] = S.t; S.locKilled[lid] = [];
    for (const q of S.quests) if (q.state === 'active' && q.kind === 'clear' && q.target.loc === lid) q.progress = 1;
    this.journal(`${Q.LOCATIONS[lid].name} has been cleared.`, true);
    if (lid === 'hideout') { this.setFlag('hideout.cleared', 1); if (S.lair?.id !== 'hideout') { this.rumor('hideout_cleared', 'the mercenary company Death Contract was broken by an adventurer, and Brain Unglaus with it.', 'erantel'); this.factionRep('erantel', 6); } } // taken for a lair instead: claimLair says so
    if (lid === 'goblincamp') this.factionRep('carne', 5);
    if (lid.startsWith('savior_')) this.saviorCleared(lid);
    // a World weapon's guardian beaten (data/legends.js): its reliquary's seal breaks
    if (lid.startsWith('keeper_')) { const K = KEEPER_SITES.find((s) => 'keeper_' + s.key === lid); this.journal(`${MONSTERS[K.boss].name} is beaten. The chest it kept at ${K.name} will open now.`, true); } // a World Item's keeper (data/bosses.js)
    if (Q.LOCATIONS[lid].relic) { this.setFlag('relic.' + lid.slice(6), 1); this.journal(`The seal on the reliquary at ${Q.LOCATIONS[lid].name} breaks: ${ITEMS[Q.LOCATIONS[lid].relic]?.name || 'the World weapon'} lies there for the taking.`, true); }
    if (lid === 'cemetery') { this.setFlag('zurrernorn.gone', 1); this.rumor('zurrernorn_broken', 'somebody went down into the old mausoleum in the cemetery and killed the cult hiding there. Zurrernorn, the guards say. Dead-raisers.', 'erantel'); this.factionRep('erantel', 8); }
  }
  // ------------------------------------------------------------------ guild contracts (sim/contracts.js)
  // A visit stage's spot reached: what is there, and where the trail goes next.
  contractFound(q, text) {
    if (q.hs) return HU.hunterFound(this, q, text); // Hellsing's work (game/hunter.js)
    const st = KT.curStage(q), next = st ? ` Next: ${st.note.replace(/^./, (c) => c.toLowerCase())}, in ${st.site.where}.` : '';
    this.journal(`${q.title}: ${text}${next}`, true);
    if (this.mode === 'explore' && !this.ui.modalOpen()) this.ui.choice(`${q.title}\n\n${text}${next}`, [{ label: 'Note it in your journal', fn: () => {} }]);
  }
  // One of a contract's groups beaten.
  creditSharedHunt(groups) {
    if (typeof groups !== 'string' || groups.length > 4096) return;
    const won = new Set(groups.split('|'));
    for (const q of this.S.quests) {
      if (q.kind !== 'hunt' || q.state !== 'active' || KT.finished(q)) continue;
      const contract = q.id + ':' + q.stage;
      KT.curStage(q)?.groups?.forEach((_, gi) => {
        if (won.has(contract + ':' + gi)) this.contractGroupBeaten({ contract, gi, qid: q.id });
      });
    }
  }
  contractGroupBeaten(p) {
    const S = this.S, q = S.quests.find((x) => x.id === p.qid && x.state === 'active');
    if (!q || p.contract !== `${q.id}:${q.stage}` || KT.finished(q) || q.killed.includes(p.gi)) return;
    const r = KT.groupBeaten(q, p.gi);
    if (!r) { const n = KT.groupsLeft(q); this.journal(`${q.title}: ${n} group${n === 1 ? '' : 's'} left here.`); return; }
    if (r === 'stage') { const st = KT.curStage(q); this.journal(`${q.title}: done here. Next: ${st.note.replace(/^./, (c) => c.toLowerCase())}, in ${st.site.where}.`, true); return; }
    if (q.bounty && !q.bounty.beast) { setTimeout(() => this.bountyChoice(q), 0); return; }
    if (q.hs) { this.journal(`${q.title}: done.`, true); return; } // (he is standing beside you: game/hunter.js hunterTick)
    this.journal(`${q.title}: done. Report to the Adventurers' Guild in E-Rantel.`, true);
  }
  // A wanted felon beaten and at your feet: bring them in alive (more pay, and what the law is for), finish them (the
  // poster allows it, or halves the pay if it wants them alive), or take what they offer to be let go (the contract is
  // given up, the guild hears of it, and the underworld remembers you kindly).
  // Alive pays best, but a bound felon may slip the rope on the way back and come at you alone (felonBreaksFree);
  // dead is sure; the bribe is coin in hand at once, for the guild's and your own good name.
  bountyChoice(q) {
    const S = this.S, B = q.bounty, br = KT.bribe(q);
    if (!S.quests.includes(q) || B.took) return;
    const pay = (took) => fmtCoins(KT.bountyPay({ ...q, bounty: { ...B, took } }).coin || 0);
    const esc = Math.round(KT.escapeChance(q, CH.totalLevel(S.player)) * 100);
    this.ui.choice(`${B.name} is down, beaten and bleeding, and out of fight. ${B.alive === 'only' ? 'The poster wants them alive.' : 'The poster says dead or alive.'}\n\n"${br > 0 ? `I have ${fmtCoins(br)} buried where nobody will find it. It's yours. Just let me walk away.` : 'Let me go. Please.'}"\n\nBound, they will be watching for their chance all the way back: about ${esc}% they slip the rope and come at you when the others are not looking.`, [
      { label: `Bind them and bring them in alive (${pay('alive')}, ${esc}% they break free)`, fn: () => {
        B.took = 'alive'; B.escape = KT.escapePlan(q, CH.totalLevel(S.player), S.t);
        this.journal(`You bind ${B.name} and march them back towards E-Rantel. Report to the guild for the bounty, and keep an eye on them.`, true);
      } },
      { label: `Finish them (${pay('dead')})`, fn: () => { B.took = 'dead'; this.journal(`${B.name} will not hurt anyone again. Report to the guild with proof.`, true); } },
      { label: `Take the ${fmtCoins(br)} and let them go`, fn: () => {
        S.coin += br; CH.addKarma(S.player, -10); this.factionRep('underworld', 4); this.factionRep('guild', -3);
        q.state = 'failed'; S.quests = S.quests.filter((x) => x !== q);
        this.journal(`You let ${B.name} go for ${fmtCoins(br)}. The guild will not hear it from you, but it hears things.`, true);
      } },
    ]);
  }
  // A felon you bound slips the rope (sim/contracts.js escapePlan) while your companions are looking the other way, and
  // goes for you: you alone, caught off guard, against them still bleeding from the first fight. Beat them again and
  // they are yours to bind tighter (they will not get loose twice) or finish. Go down or run, and they are gone, and
  // the contract with them. Returns whether it happened now (it waits for a moment when a fight can start).
  felonBreaksFree(q) {
    const S = this.S, B = q?.bounty;
    if (!B?.escape || !S.quests.includes(q)) return false;
    if (this.mode !== 'explore' || this.ui.modalOpen() || this.scenes?.active || this.aboard || this.tomb) return false;
    B.escape = null;
    const u = unitFromMonster(B.mid, 'enemy', { lvl: KT.felonLevel(q), name: B.name });
    u.hp = Math.max(1, Math.round(u.maxHp * 0.6)); u.noLoot = true; // what they had on them you took the first time
    const others = this.partyChars().length > 1;
    const gone = (how) => {
      q.state = 'failed'; S.quests = S.quests.filter((x) => x !== q);
      this.factionRep('guild', -2);
      this.journal(`${B.name} ${how}, and is gone. The contract is lost: the guild will put the poster up again for someone who can keep hold of a prisoner.`, true);
    };
    this.journal(`${B.name} has worked the rope loose. ${others ? 'While the others are looking the other way, they' : 'They'} snatch up a blade and go for you.`, true);
    this.startBattle({
      enemies: [u], title: `${B.name} breaks free (caught off guard)`, solo: true, surprise: 'enemy', canFlee: true,
      meta: { duel: true, solo: true, lethal: false, felon: true, yieldText: `${B.name} leaves you in the dirt${others ? ', and is into the trees before the others reach you' : ''}.` },
      onEnd: (res) => {
        if (res.state === 'victory') {
          setTimeout(() => this.ui.choice(`${B.name} is down again, and this time you make sure of the knots.`, [
            { label: `Bind them tighter (${fmtCoins(KT.bountyPay({ ...q, bounty: { ...B, took: 'alive' } }).coin || 0)})`, fn: () => { B.took = 'alive'; this.journal(`You bind ${B.name} hand and foot, and they do not get loose again. Report to the guild for the bounty.`, true); } },
            { label: `Finish them (${fmtCoins(KT.bountyPay({ ...q, bounty: { ...B, took: 'dead' } }).coin || 0)})`, fn: () => { B.took = 'dead'; this.journal(`${B.name} will not try that again. Report to the guild with proof.`, true); } },
          ]), 0);
        } else gone(res.state === 'fled' ? 'gets away while you fall back' : 'beat you down');
      },
    });
    return true;
  }
  // World Savior's bone-chained coffer (sim/savior.js). Touched while its chains hold: the first time, you find them
  // and the quest begins; after that, how far you have got.
  saviorCoffer() {
    const S = this.S, first = !S.flags['savior.found'];
    if (first) { this.setFlag('savior.found', 1); this.journal(`${SAV.TITLE}: three chains of bone hold a coffer shut at the heart of the Katze Plains. Whatever holds their far ends must be beaten first.`, true); }
    this.syncSavior();
    const st = SAV.stage(S);
    const text = first ? SAV.INTRO : st === 'warden' ? 'The chains are gone, and the ground around the coffer is torn open. The thing that came up out of it stands between you and the lid.'
      : `The coffer is still held shut. ${SAV.progressText(S)}.`;
    this.ui.choice(text, [{ label: first ? 'Note it in your journal' : 'Leave it', fn: () => {} }]);
  }
  // One of the coffer's places beaten (locationCleared): its chain breaks, or the warden falls.
  saviorCleared(lid) {
    const r = SAV.onCleared(this.S, lid);
    if (!r) return;
    for (const f of r.flags) this.setFlag(f, 1);
    for (const l of r.lines) this.journal(l, true);
    this.ui.toast(lid === 'savior_warden' ? 'The coffer is free. (Its last page is in your quests.)' : 'A chain breaks. (A page of the last bearer\'s is in your quests.)', 6000);
    this.syncSavior();
  }
  // Keep the coffer's quest card in step with its chains (and put it back if it was lost), and close it once the
  // club is out of the opened coffer.
  syncSavior() {
    const S = this.S, st = SAV.stage(S);
    if (st === 'none' || st === 'taken') return;
    let q = S.quests.find((x) => x.saga === 'savior');
    const key = wildChestKey(SAV.COFFER), ch = S.chests?.[key];
    if (st === 'free' && ch && !ch.lock && !ch.items.some((it) => it.id === 'world_savior')) {
      this.setFlag('savior.taken', 1);
      if (q) this.completeQuest(q);
      this.journal('World Savior, one of the Twenty, is yours: a plain club that hums when it lands. It starts again from nothing in your hands, and grows with every blow you land with it.', true);
      return;
    }
    if (!q) S.quests.push(q = SAV.makeQuest(S));
    q.desc = SAV.questDesc(S); q.note = SAV.progressText(S);
  }
  startBattle(o, accepted = null) {
    if (this.mode === 'rally') return null;
    if (!accepted && this.coop?.battle?.rally?.(o, players => {
      const battle = this.startBattle(o, players);
      if (!battle) o.onUnreachable?.();
      return battle;
    })) return true;
    const S = this.S;
    this.autosave('battle', true); // a fight you lose sends you back to just before it, not to your last save
    if (this.aboard) this.aboard.alight(); // nobody fights from the bench
    const pos = this.player.body.pos;
    const { sun } = this.battleCtx();
    const share = accepted || [];
    // o.solo: you alone (a duel); your companions stand and watch. o.as: one of your companions alone instead (their
    // own match in an arena's tournament, rpg/arena.js), played by you, and the rest of you watch
    // an arena's fight is apart from the world: everyone comes onto the sand fresh (character.js whileFresh), and
    // endBattle leaves them as they were before it
    const apart = !!o.meta?.arena;
    const side = (...a) => (apart ? CH.whileFresh(this.partyChars(), () => this.battleAllies(...a)).filter((u) => !u.ref?.mission) : this.battleAllies(...a)); // (nobody of the Tomb out on work with you fights for a crowd)
    if (apart) for (const J of share) for (const c of J.kit?.chars || []) CH.freshen(c); // (copies, sent by their own game)
    const allies = o.as ? side().filter((u) => u.uid === o.as).slice(0, 1) : o.solo ? side().slice(0, 1) : side(undefined, [...o.enemies, ...(o.coming || [])]);
    if (!allies.length) return null;
    if (o.as) allies[0].controlled = true;
    for (const a of o.allies || []) allies.push(a);
    // one you commissioned who will not stand in this fight says so (it is not counted against the contract)
    if (!o.solo && !this.tomb) for (const id of CM.hiredIds(S)) { const j = CM.joins(S, id, [...o.enemies, ...(o.coming || [])]); if (!j.ok && j.why) this.journal(j.why, true); }
    // an agent of Nazarick is never quite alone (except in a duel, where it keeps to your shadow)
    const guard = !o.meta?.nazarick && !o.solo && NZ.shadowGuard(S, S.t, CH.totalLevel(S.player));
    if (guard) { const u = unitFromMonster(guard.mid, 'ally', { lvl: guard.lvl, name: 'Shadow Demon', uid: 'shadow_guard' }); allies.push(u); this.journal('A shadow demon peels itself out of your shadow to fight beside you.'); }
    // o.center: a battle of the war is fought over its own field (rpg/war.js), not centred on you
    // the story's gear its holders carry (data/treasure.js): a piece that is already yours, they fight without
    for (const u of [...o.enemies, ...(o.coming || [])]) if (u.carries) { u.carries = u.carries.filter((id) => NZ.holdsNow(S, u.mid, id)); refitCarried(u); }
    // someone of the story who is beaten, not killed (storyYields), keeps what they carry: their loot is settled
    // afterwards, by whether you let them go (game/scenes.js yielded)
    for (const u of [...o.enemies, ...(o.coming || [])]) if (u.mid && MONSTERS[u.mid]?.unique && this.storyYields(u.mid)) u.noLoot = true;
    // and they fight with what that gear grants (Ginnungagap's rift, the Orb of Death's dead, the Staff's elemental)
    for (const u of [...o.enemies, ...(o.coming || [])]) for (const id of u.carries || []) for (const a of ITEMS[id]?.grants || []) if (ABILITIES[a] && ABILITIES[a].kind !== 'passive' && !u.abilities.includes(a)) u.abilities.push(a);
    const mid = o.center || pos;
    const grid = gridFromWorld(this.world, Math.floor(mid.x), Math.floor(mid.z), Math.floor(pos.y), o.w || 13, o.h || 11);
    // Only the space the player can actually walk to is part of the fight (walls, rooms, cliffs).
    const anchor = { x: Math.floor(pos.x) - grid.ox, z: Math.floor(pos.z) - grid.oz };
    if (this.convoy) { this.convoy.blockGrid(grid); grid.blocked[anchor.z * grid.w + anchor.x] = 0; } // your wagon stands on the field as cover
    for (const e of this.entities.list) if (e.blockGrid) { e.blockGrid(grid); grid.blocked[anchor.z * grid.w + anchor.x] = 0; } // so does a coach stopped on the road
    connectGrid(grid, anchor.x, anchor.z);
    // Everyone starts where they actually are: NPCs, companions and monsters near their world positions.
    const hintAt = (wx, wz) => ({ x: Math.floor(wx) - grid.ox, z: Math.floor(wz) - grid.oz });
    allies[0].hint = anchor;
    for (const u of allies.slice(1)) { const e = u.ent || this.entities.list.find((x) => x.kind === 'comp' && x.compId === u.uid); if (e) u.hint = hintAt(e.body.pos.x, e.body.pos.z); }
    if (share.length) { const ctx = this.battleCtx(); for (const u of allies) u.owner = this.coop.meKey; for (const J of share) allies.push(...this.coop.battle.unitsFor(J, ctx, hintAt, 'ally', [...o.enemies, ...(o.coming || [])])); }
    // soldiers of the war's two lines stand in their ranks (u.whint: world blocks)
    for (const u of [...allies.slice(1), ...o.enemies]) if (u.whint && !u.hint) u.hint = hintAt(u.whint.x, u.whint.z);
    for (const u of [...o.enemies, ...(o.neutrals || [])]) {
      if (u.hint) continue;
      const e = u.npcId ? this.entities.npc.get(u.npcId) : u.ent;
      if (e) u.hint = hintAt(e.body.pos.x, e.body.pos.z);
    }
    // a mentor's test: they step back from you, and stand where you see them (game/mentortalk.js faceOff)
    if (o.facing) for (const u of o.enemies) u.hint ||= o.facing(grid, anchor);
    // those coming to the noise: on the field already, they fight from the start; otherwise they arrive at its
    // edge when the charge clock reaches .at (combat.js: arrive)
    const coming = [];
    for (const u of o.coming || []) {
      const p = u.wp || u.ent?.body.pos;
      if (!p) continue;
      u.hint = hintAt(p.x, p.z);
      u.at = u.at ?? this.arrivalTick(u, u.hint.x, u.hint.z, grid); // a war's reinforcements come when they are due
      (u.at ? coming : o.enemies).push(u);
    }
    let dir = { x: Math.sin(this.player.yaw), z: Math.cos(this.player.yaw) };
    if (o.from) dir = { x: o.from.x - pos.x, z: o.from.z - pos.z };
    const indoors = this.interior();
    const rain = !indoors && !this.world.isSolid(Math.floor(pos.x), Math.floor(pos.y) + 3, Math.floor(pos.z)) && (this.weather?.rain || 0) > 0.15 && this.world.topY(Math.floor(pos.x), Math.floor(pos.z)) <= pos.y + 2;
    // the world's difficulty (rpg/difficulty.js): its foes as hard as it makes them, those coming to the noise too
    if (!DF.friendly(o.meta)) { DF.toughen(o.enemies, S); DF.toughen(coming, S); }
    // (owner's rule) in the Tomb's own fights everyone on its side opens with their best (rpg/battleai.js bestPlan)
    if (o.meta?.nazarick) for (const u of o.enemies || []) if (u.kind === 'monster') u.allOut = true;
    const battle = new Battle({ grid, allies, enemies: o.enemies, neutrals: o.neutrals || [], seed: (S.t | 0) ^ 0x2b, inv: S.inv, canFlee: o.canFlee !== false, fleeBonus: o.fleeBonus, title: o.title || 'Battle', ctx: { sun, rain, ...this.battleLand(indoors) }, placement: { anchor, dir }, surprise: o.surprise || null, coming, war: o.war, bossMods: o.bossMods });
    // none of them on ground your side can get to (across deep water, beyond a wall or a drop): there is no fight to
    // be had from here (a battle with nobody in it would never end)
    if (!o.war && !battle.units.some((u) => u.side === 'enemy') && !coming.length) { this.ui?.toast?.('You cannot get at them from where you stand.'); return null; }
    battle.meta = o.meta || {};
    if (apart) battle.meta.xpWas = this.partyChars().map((c) => [c, c.xp || 0]); // (endBattle)
    if (!DF.friendly(battle.meta)) battle.lootK = DF.rareK(S); // rare drops on Insane (data/monsters.js rollLoot)
    const sage=battle.units.find(u=>u.side==='ally' && u.ref?.predation);
    if(sage) for(const foe of battle.units.filter(u=>u.side==='enemy')) {
      const weak=Object.entries(foe.resist||{}).filter(([,v])=>v>1).map(([k])=>k);
      const source=sage.passives.includes('tempest_raphael')?'Raphael':'Great Sage';
      battle.emit({type:'text',text:source+' · '+foe.name+' — '+(weak.length?'weak to '+weak.join(', '):'no exposed weakness')});
    }
    // indoors, the walls over head height are cut away so the camera can look down into the room: the room you are
    // in, or one the caller names (o.cut: a room of the Tomb, game/raid.js, which is no building of the world's plan)
    // (o.roof: an open place with a roof over some of it, a mentor's own ground: game/mentortalk.js roofOver)
    this.battleCut = o.cut || indoors || o.roof || null;
    this.horseInFight = !!(S.horse && !S.horse.wait && !this.tomb); // it stands by: robbers can take it, a fight can hurt it
    // met at the charge (rpg/horses.js charge): your whole side starts Hasted. Not in a bout or a practice fight.
    if (this.horseInFight && HR.HORSES[S.horse.kind]?.charge && !apart && !DF.friendly(battle.meta)) {
      for (const u of battle.units) if (u.side === 'ally') battle.applyStatus(u, u, 'haste', 1, 2);
      battle.emit({ type: 'text', text: `${S.horse.name} comes in like thunder: your side is Hasted` });
    }
    // a familiar shares its senses: sharper aim, and nothing gets the drop on you
    if (CR.withYou(S, 'familiar')) {
      const pu = battle.units.find((u) => u.uid === 'player');
      if (pu) pu.s.acc += 10;
      for (const u of battle.units) if (u.side === 'enemy') u.statuses = u.statuses.filter((x) => x.id !== 'hidden');
    }
    if (share.length) this.coop.battle.begin(battle, share);
    battle.onEnd = o.onEnd;
    this.battle = battle;
    this.mode = 'battle';
    this.input.clearMove();
    // Hide the world's models of everyone in the fight (their battle models stand in for them) and anything else
    // inside the battle area. battleHidden keeps them hidden even if the frame that started the battle (a pack
    // that caught you, an ambush) goes on to refresh entity visibility.
    const inFight = new Set();
    for (const u of battle.units) {
      if (u.ent) inFight.add(u.ent);
      if (u.npcId) { const e = this.entities.npc.get(u.npcId); if (e) inFight.add(e); }
    }
    for (const e of this.entities.list) if (e.kind === 'comp' && battle.units.some((u) => u.uid === e.compId)) inFight.add(e);
    for (const u of coming) if (u.ent) inFight.add(u.ent);
    for (const q of this.entities.packs) if (q.state === 'flee') for (const e of q.ents) inFight.add(e);
    this.hidden = [];
    for (const e of this.entities.list) {
      const dx = e.body.pos.x - (grid.ox + grid.w / 2), dz = e.body.pos.z - (grid.oz + grid.h / 2);
      if (e.scenery && !inFight.has(e)) continue; // a wagon is part of the field, not a fighter
      if (o.meta?.arena && !inFight.has(e) && e.body.pos.y > pos.y + 1.5) continue; // the crowd in the stands watches
      if (inFight.has(e) || (Math.abs(dx) < grid.w / 2 + 3 && Math.abs(dz) < grid.h / 2 + 3)) { e.model.visible = false; e.battleHidden = true; this.hidden.push(e); }
    }
    this.player.model.visible = false;
    this.ui.hideHUD();
    S.stats.battles++;
    this.battleView.start(battle);
    return battle;
  }
  // (co-op) the end of a fight you watched: back to where you stood, and nothing else
  coopWatchEnd(battle) {
    this.battleView.end();
    this.battleCut = null;
    this.mode = 'explore';
    for (const e of this.hidden || []) { e.battleHidden = false; e.model.visible = true; }
    this.hidden = [];
    this.player.model.visible = true;
    if (this.battle === battle || (battle.coopOf && this.battle === battle.coopOf)) this.battle = null;
    this.ui.showHUD();
    battle.onEnd?.(null, battle); // (back to the page you watched it from: game/coopbattle.js)
  }
  // (co-op) into another player's fight: their battle as it stands, played here as on their game (game/coopbattle.js)
  // Another player's bout on the Ranked Ladder, seen from your side: its floor is laid where you are, on the sand of the
  // arena whose screen you had open (id) if you are at one, and you take a seat in its stands. (A bout on a level floor
  // is the same bout on any other.)
  seatAtBout(b, id = null) {
    const M = this.world.plan.meta.arena, here = M && id && (M.id || 'arwintar') === id, p = this.player.body.pos;
    const mid = here ? M.fight : { x: p.x, y: p.y, z: p.z };
    ARN.moveFloor(b, mid);
    if (here && M.seats?.length) {
      const side = M.from || { x: mid.x + 6, z: mid.z }, far = { x: mid.x + (side.x - mid.x) * 4, z: mid.z + (side.z - mid.z) * 4 };
      const seat = M.seats.reduce((best, s) => (Math.hypot(s.x - far.x, s.z - far.z) < Math.hypot(best.x - far.x, best.z - far.z) ? s : best), M.seats[0]);
      this.placePlayer(seat, Math.atan2(mid.x - seat.x, mid.z - seat.z));
      b.meta.arena = id;
    } else delete b.meta.arena;
    b.onEnd = () => { if (id && !this.ui.modal) this.ui.openArena(id, null, 'ranked'); };
  }
  coopEnterBattle(b) {
    if (this.ui.modal) this.ui.close(true);
    if (this.mode === 'dialogue') this.endTalk?.();
    if (this.aboard) this.aboard.alight();
    this.autosave('battle', true);
    this.battle = b; this.mode = 'battle';
    this.battleCut = null;
    if (!b.coop?.watch) this.saviorLent = this.saviorLend(); // (game/coopbattle.js settle brings back what it grew)
    this.input.clearMove();
    // (your own are in the fight already, or, when you only watch, not in it at all; you are in your seat at a Ranked
    // bout of theirs)
    this.clearFloor(b, Infinity, new Set(), true, !!b.meta?.arena);
    this.ui.hideHUD();
    if (!b.coop?.watch && !b.meta?.spectate) this.S.stats.battles++; // (a Ranked bout is fought by copies, and counts as none of yours)
    this.battleView.start(b, { resume: true });
  }
  endBattle(battle) {
    const S = this.S;
    if (battle.meta?.spectate) { this.endSpectate(battle); return; }
    // a co-op fight (game/coopbattle.js): yours are the units you brought (u.owner), and the fight's story belongs to
    // the one who started it (lead); one you only watched gives nothing
    const co = battle.shared ? battle.coop : null, me = this.coop?.meKey, lead = !co || !battle.unpacked;
    if (co?.watch) { this.coopWatchEnd(battle); return; }
    if (co) this.coop.battle.settle(battle);
    const theirs = (u) => co && u.owner && u.owner !== me;
    // a fight between players (game/cooppvp.js): what came of it for you. To the one attacked the battle's sides are
    // the other way round (the engine's 'victory' is the attacker's), so from here on its state is read as theirs.
    // It gives no experience and no loot: nobody can farm a friend.
    const pvp = co && battle.meta?.coopPvp ? this.coop.pvp.ended(battle) : null;
    // a fight with another player's character while they are away (game/coopaway.js): no experience, coin or loot,
    // only what is taken from its purse
    const away = battle.meta?.coopAway && this.coop?.away ? (!lead || this.coop.away.ended(battle)) : null;
    if (pvp?.role === 'def' && !battle.flipped) { battle.flipped = true; battle.state = { victory: 'defeat', defeat: 'victory' }[battle.state] || battle.state; }
    // commissions between players (game/coophire.js): the fight counts for those hired who fought it
    if (!pvp && !away && S.coop) this.coop?.hire?.ended(battle);
    this.battleView.end();
    this.battleCut = null;
    this.mode = 'explore';
    for (const e of this.hidden || []) { e.battleHidden = false; e.model.visible = true; }
    this.hidden = [];
    this.player.model.visible = true;
    const res = co ? this.coop.battle.share2(battle, battle.results()) : battle.results();
    if (pvp || away) { res.coin = 0; res.items = []; }
    // the Tomb's Overseer beaten in one of its fights: its master lets out what he keeps apart (rpg/treasury.js)
    if (battle.state === 'victory' && battle.meta?.nazarick && !battle.meta?.arena && battle.units.some((u) => u.side === 'enemy' && u.mid === 'albedo')) TRY.albedoBeaten(S, S.t);
    // in the arena what the beasts carried and the gladiators' purses belong to the house: the prize is what you get
    const sport = !!battle.meta?.arena;
    if (sport) { res.coin = 0; res.items = []; }
    // a practice bout, or a challenge to the first to yield (Zenberu's): whoever goes down gets up again unwounded
    const unhurt = !!(battle.meta?.spar || battle.meta?.unhurt);
    // (owner's rule) an arena's fight is apart from the world: whatever became of anyone on the sand stays there, and
    // they are as they were before it (HP, MP, SP, wounds: none of it was touched; experience paid for a spell is
    // paid back). Only what it taught them is kept.
    if (sport) for (const [c, xp] of battle.meta.xpWas || []) c.xp = Math.max(c.xp || 0, xp);
    this.saviorReturn(this.saviorLent); // what World Savior grew in the fight is the club's
    // copy vitals and deeds back to characters (a duel was yours alone, or the one of yours who fought it: so is what
    // it teaches)
    const chars = battle.meta?.solo ? this.soloChars(battle.meta) : this.partyChars();
    for (const u of battle.units) {
      if (theirs(u)) continue; // another player's: their own game sees to them
      if (u.standIn || u.guard) continue; // a character of a player away, hired or guarding your lair (game/coophire.js, coopguild.js): made afresh for each fight
      if (u.madeRef) { // a beast or undead you made, fighting in its own body
        const c = u.ref, d = CH.derived(c);
        if (!sport) c.hp = u.alive ? Math.max(1, Math.round(d.maxHp * u.hp / u.maxHp)) : 1;
        if (!u.alive && !unhurt && !sport) c.injured = Math.max(c.injured || 0, 2);
        if (battle.state === 'victory') CH.addDeed(c, 'battles_won', 1);
        continue;
      }
      if (u.kind !== 'char' || (u.side !== 'ally' && !(pvp && u.owner === me))) continue; // a rival fighting as a character is rebuilt each fight
      const c = u.ref, down = !u.alive && !u.left; // u.left: got off the field (the rout at Katze)
      // catching your breath once it is over: 15% of max MP back, whatever the outcome (MP_AFTER_BATTLE)
      if (!sport) {
        const maxMp = CH.derived(c).maxMp;
        c.hp = down ? 1 : Math.max(1, u.hp); c.mp = Math.min(maxMp, Math.max(0, u.mp) + Math.round(maxMp * MP_AFTER_BATTLE)); c.sp = Math.max(0, u.sp);
        if (down && !unhurt) c.injured = Math.max(c.injured || 0, 2);
      }
      for (const [k, v] of Object.entries(u.deeds)) if (k !== 'murders') CH.addDeed(c, k, v);
      if (battle.state === 'victory') CH.addDeed(c, 'battles_won', 1);
    }
    if (battle.state === 'victory' && !pvp && !away && !battle.meta?.mentor) MT.won(this, battle); // what a mentor asked of you (sim/mentors.js)
    let summary = [];
    const yields = [];
    if (battle.state === 'victory' && !pvp && !away) {
      S.stats.won++;
      if (!lead) this.creditSharedHunt(battle.meta?.huntGroups);
      // what each kill teaches before the level factor ({ base, lvl, first }); each of you is paid it by their own level below
      const kills = [];
      const firsts = [];
      const slime=chars.find(c=>c.predation && battle.units.some(u=>u.ref===c && u.alive && !u.left && !theirs(u)));
      const wild=S.npcs?.rimuru,near=this.entities?.npc?.get('rimuru')?.body?.pos;
      if(!sport && !battle.meta?.spar && wild?.traveler && wild.alive && near &&
          Math.hypot(near.x-this.player.body.pos.x,near.z-this.player.body.pos.z)<14 &&
          battle.units.some(u=>u.side==='enemy' && u.mid && !u.alive && MONSTERS[u.mid]?.tags?.includes('beast'))){
        const b=bond(S.player,wild.lvl);
        b.trust+=15; bond(S.player,wild.lvl);
        this.journal('Rimuru saw you drive off a beast nearby. Trust +15.');
      }
      // in a battle of the war (combat.js kill: u.ours) the army's kills teach the party a little, and are not
      // theirs to count; those who ran from the field (u.left) were not killed at all
      for (const u of battle.units) if (u.side === 'enemy' && !u.alive && !u.left && u.mid && !u.summoner) {
        const mine = !battle.war || u.ours, k = { base: MONSTERS[u.mid] ? this.monsterXP(u) * (mine ? 1 : 0.35) : 0, lvl: u.lvl, first: false };
        kills.push(k);
        if (u.lairMate) continue; // one of your own lair, beaten for their place in it (rpg/lair.js): not a kill of its kind
        if (!mine || sport || battle.meta?.spar || battle.meta?.challenge) continue; // beasts beaten in the arena are carried off alive (and a sparring partner gets up again); they count for nothing outside it
        if(slime) {
          const skill=absorb(slime,u.mid);
          if(skill) this.journal((slime===S.player?'You':slime.name)+' absorbed '+ABILITIES[skill].name+'.');
        }
        Q.onKillForQuests(S, u.mid);
        S.slain ||= {};
        // the first of its kind you have ever killed (rpg/milestones.js): half as much again, once
        if (!S.slain[u.mid] && MONSTERS[u.mid] && !firsts.includes(u.mid)) { firsts.push(u.mid); k.first = true; }
        S.slain[u.mid] = (S.slain[u.mid] || 0) + 1; // for the sealed chests (data/treasure.js)
        S.stats.kills++;
        if (MONSTERS[u.mid]?.unique && lead) { if (this.storyYields(u.mid)) yields.push(u.mid); else this.uniqueKilled(u.mid); }
      }
      // people who fought you as characters (rival adventurers): as much as a monster of their level and more,
      // for the classes and gear they fought with
      for (const u of battle.units) if (u.side === 'enemy' && !u.alive && u.kind === 'char') kills.push({ base: (8 + 6 * Math.pow(u.lvl, 1.3)) * 1.3, lvl: u.lvl, first: false });
      // a team out with you took its part of the fight: and of what it taught
      const helpers = battle.units.filter((u) => u.side === 'ally' && u.npcRec && !battle.meta?.solo && !theirs(u)).length;
      // Experience is not split, and each of you is paid as if you had fought alone: by your own level, not the
      // party's (a level 65 friend beside you does not make a troll worth less to you), ×0.1 to ×2.5 (battleXP)
      // and more of it on a harder world (rpg/difficulty.js), from a fight that was not for sport
      const xk = sport || DF.friendly(battle.meta) ? 1 : DF.xpK(S);
      const paid = chars.map((c) => { const r = battleXP(kills, CH.totalLevel(c) + (c.pendingLevels || 0), { spar: !!(battle.meta?.spar || battle.meta?.challenge), helpers, n: chars.length }); return { c, ...r, xp: Math.round(r.xp * xk), first: Math.round(r.first * xk) }; });
      for (const { c, xp: share, first } of paid) {
        // Avarice and Generosity (data/canon_gear.js): the black gauntlet takes what its wearer earns, to give later
        if (CH.wears(c, 'avarice')) { c.avarice = (c.avarice || 0) + share + first; summary.push(`Avarice stores ${share + first} XP`); continue; }
        const g = CH.gainXP(c, share + first);
        if(c.id==='rimuru') appearance(S.npcs.rimuru,c,c.preset!=='rimuru');
        for (const a of synthesize(c)) this.journal(`${c===S.player?'You':c.name} synthesized ${ABILITIES[a].name}.`); // sim/rimuru.js FUSE
        if (g.levels) this.ui.toast(`${c.name} can advance to level ${CH.totalLevel(c) + c.pendingLevels}! (Character menu)`, 5000);
      }
      if (paid.some((x) => x.first)) {
        const names = firsts.map((m) => MONSTERS[m].name);
        const one = firsts.some((m) => MONSTERS[m].unique); // (someone, not a kind of thing: beaten, and perhaps not killed)
        summary.push(`first ${names.join(', ')} ${one ? 'beaten' : 'slain'}: ${xpEach(paid.map((x) => [x.c === S.player ? 'you' : x.c.name, x.first]))}`);
        this.journal(`First time you have ${one ? 'beaten' : 'killed'} ${names.length > 1 ? `these: ${names.join(', ')}` : one ? names[0] : `a ${names[0]}`}. You learn how they fight (${xpEach(paid.map((x) => [x.c === S.player ? 'you' : x.c.name, x.first]))}).`);
      }
      // White Dragon Bone feeds on its wearer's mind with every victory
      for (const c of chars) if (CH.feedBone(c)) this.journal(`The White Dragon Bone hardens around ${c.name}. Something is missing from ${c === S.player ? 'your' : 'their'} thoughts (Intelligence ${c.attrs.int}).`);
      res.coin = Math.round(res.coin * PER.coinMul(chars) * (DF.friendly(battle.meta) ? 1 : DF.coinK(S))); // a greedy companion picks every corpse clean (and a harder world pays more: rpg/difficulty.js)
      // Gazef carries the Kingdom's treasures from the muster for the Katze Plains on (data/treasure.js)
      if (lead && !battle.meta?.duel && dayOf(S.t) >= TRE.GAZEF_TREASURES.from && battle.units.some((u) => u.mid === 'gazef' && u.side === 'enemy' && !u.alive)) for (const id of TRE.GAZEF_TREASURES.items) res.items.push([id, 1]);
      // a commissioned adventurer who takes a cut of the purse (sim/commission.js share) takes it here
      const cut = Math.round(res.coin * battle.units.filter((u) => u.side === 'ally' && u.hired && u.npcRec && !theirs(u)).reduce((s, u) => s + (CM.contract(S, u.npcRec.id)?.share || 0), 0));
      if (cut > 0) { res.coin -= cut; summary.push(`${fmtCoins(cut)} to your hire`); }
      S.coin += res.coin;
      for (const [id, n] of res.items) { CH.invAdd(S.inv, id, n); this.gotCanon(id); }
      summary.unshift(xpEach(paid.map((x) => [x.c === S.player ? 'you' : x.c.name, x.xp])));
      if (res.coin) summary.push(fmtCoins(res.coin));
      if (res.items.length) summary.push(res.items.map(([id, n]) => `${ITEMS[id]?.name}${n > 1 ? ' ×' + n : ''}`).join(', '));
      const neutralsAlive = battle.units.filter((u) => u.side === 'neutral' && u.alive).length;
      if (battle.units.some((u) => u.side === 'neutral') && neutralsAlive) for (const c of chars) CH.addDeed(c, 'protected', 1);
      this.ui.toast('Victory! ' + summary.join(' · '), 5000);
    } else if (battle.state === 'fled' && !pvp && !away) { S.stats.fled++; this.ui.toast('You got away.'); }
    // your horse stood by through the fight: beasts and monsters go for it too, now and then
    const h = S.horse;
    if (h && this.horseInFight && !sport && battle.state !== 'defeat' && battle.units.some((u) => u.side === 'enemy' && !u.tags?.includes('human')) && Math.random() < HR.woundChance(h)) {
      h.lame = S.t + HR.lameFor(h) * DAY;
      this.journal(`${h.name} took a wound in the fight and is lame. It will carry you only at a walk for ${HR.lameFor(h) > 1 ? 'a few days' : 'a day'}, unless a stable sees to it.`, true);
    }
    this.horseInFight = false;
    // those of a team out with you who went down go home to mend (sim/teamup.js drop); the rest go on with you (from an
    // arena's sand, all of them do)
    if (S.teamUp && !sport) for (const u of battle.units) if (u.side === 'ally' && u.npcRec && !u.alive && !theirs(u) && S.teamUp?.ids.includes(u.npcRec.id)) {
      const n = TU.drop(S, u.npcRec.id, S.t);
      if (n) this.journal(`${n.name} is hurt too badly to go on, and makes for town to mend.${S.teamUp ? '' : ` ${S.teams[n.team]?.name || 'The team'} are out of the job.`}`, true);
    }
    if (battle.state === 'defeat' && S.teamUp && !battle.meta?.duel && !sport) this.teamUpEnd('beaten');
    // the commissioned (sim/commission.js): the fight counts against their contract, a boss as two for most of them
    const took = battle.units.filter((u) => u.side === 'ally' && u.hired && u.npcRec && !theirs(u)).map((u) => ({ id: u.npcRec.id, alive: sport || u.alive || !!u.left }));
    if (took.length) {
      const boss = battle.units.some((u) => u.side === 'enemy' && (u.boss || MONSTERS[u.mid]?.unique));
      for (const r of CM.afterBattle(S, took, boss, S.t)) {
        const n = S.npcs[r.id];
        if (r.kind === 'fell') this.journal(`${n.name} went down in the fight and goes home to mend. The commission is over${r.refund ? `: ${fmtCoins(r.refund)} back for the battles not fought` : ', and nothing comes back for the battles not fought'}.`, true);
        else if (r.kind === 'done') { remember(n, dayOf(S.t), 'Paid us to fight beside them, and kept to it', { aff: 5, trust: 3 }); this.journal(`That was the last battle you paid ${n.name} for. ${n.name.split(' ')[0]} heads home.`, true); }
      }
      if (took.some((x) => !CM.isHired(S, x.id))) { this.entities.syncCompanions?.(); this.entities.syncT = 0; }
    }
    // someone under your control who went down in a fight that counts is free of it (game/mindcontrol.js)
    if (!sport && !unhurt && !pvp && !away && !DF.friendly(battle.meta)) MIND.afterBattle(this, battle, (u) => !theirs(u) && (u.side === 'ally'));
    if (!S.teamUp) this.entities.syncCompanions?.();
    this.wteams?.afterBattle(battle); // a team of the road you hired: one fight fewer on its contract (game/wteams.js)
    // someone of the story beaten (game/scenes.js yielded: spare them, or not) before whatever comes after the fight
    if (yields.length) this.scenes.yielded(yields, () => battle.onEnd?.(res, battle));
    else if (battle.onEnd) battle.onEnd(res, battle);
    if (!sport && !pvp && !away && !DF.friendly(battle.meta)) MIS.settle(this, battle, (u) => !theirs(u) && u.side === 'ally'); // the work with one of the Tomb's people: done, or not (game/tombmission.js)
    if (battle.state === 'defeat') this.defeat(battle);
    this.refreshPlayerModel();
    if (this.battle === battle || (battle.coopOf && this.battle === battle.coopOf)) this.battle = null;
    // the HUD (and on touch screens the Menu/Use/Jump buttons) was hidden for the battle: bring it back,
    // unless the battle killed you or its ending started another fight
    if (this.mode !== 'dead' && this.mode !== 'battle') this.ui.showHUD();
    if (battle.state !== 'defeat') setTimeout(() => this.autosave('after battle', true), 0); // once the battle has let go of the map
  }
  monsterXP(u) { return monsterXPOf(u.mid, u.lvl); } // (data/monsters.js monsterXP)
  // Experience for a first (rpg/milestones.js): w of a level to each of `who` (the party, unless said), each sized
  // to their own next level; the Avarice gauntlet keeps it like any other. Returns what the first of them got.
  firstXP(w, text, who = this.partyChars()) {
    let first = 0;
    for (const c of who) {
      const n = MS.amount(c, w);
      if (CH.wears(c, 'avarice')) { c.avarice = (c.avarice || 0) + n; if (!first) first = n; continue; }
      const g = CH.gainXP(c, n);
      if (!first) first = g.xp;
      if (g.levels) this.ui.toast(`${c.name} can advance to level ${CH.totalLevel(c) + c.pendingLevels}! (Character menu)`, 5000);
    }
    this.journal(`${text} (+${first} XP${who.length > 1 ? ' each' : ''}).`);
    return first;
  }
  // An outcome you changed (rpg/milestones.js TURNS), paid the first time only.
  turningPoint(key) {
    const T = MS.TURNS[key];
    if (!T || !MS.claim(this.S, 'turn', key)) return 0;
    const n = this.firstXP(T.w, `Turning point: ${T.text}`);
    this.ui?.toast?.(`Turning point: +${n} XP`, 4000);
    return n;
  }
  uniqueKilled(mid) {
    const S = this.S;
    // Momon's Hamsuke, under the Sorcerer King's protection: the Tomb comes for you, and she is raised (wardKilled)
    if (mid === 'hamsuke' && S.flags['hamsuke.gone'] && !S.flags['hamsuke.player']) { this.setFlag('hamsuke.dead', 1); this.wardKilled('hamsuke'); return; }
    const map = { hamsuke: 'hamsuke.dead', brain: 'brain.dead', clementine: 'clementine.dead', khajit: 'khajit.dead', nigun: 'nigun.dead' };
    if (map[mid]) this.setFlag(map[mid], 1);
    const turn = MS.turnForKill(mid);
    if (turn) this.turningPoint(turn);
    if (mid === 'hamsuke') { this.chronicle('The Wise King of the Forest is slain by an unknown adventurer. Its territory in the southern Great Forest is left without a master.', 'wiseking', { seen: true }); this.rumor('hamsuke_slain', 'someone killed the Wise King of the Forest. Without it, the monsters of the forest edge grow bold.', 'carne'); }
    if (mid === 'brain') this.chronicle(`Brain Unglaus dies by ${S.player.name}'s hand.`, 'hideout', { seen: true });
    if (mid === 'clementine') this.chronicle(`Clementine dies by ${S.player.name}'s hand${outcome(S, 'clementine') == null ? ', before she ever reaches the Bareare shop' : ''}.`, 'erantel', { seen: true });
    if (mid === 'khajit') {
      this.chronicle('Khajit Dale Badantel is destroyed and the Orb of Death falls silent.', 'erantel', { seen: true });
      // the boy he took is down there with him
      if (S.flags['nfirea.taken'] && S.npcs.nfirea?.alive) {
        this.setFlag('nfirea.taken', 0); this.setFlag('nfirea.kept', 1); this.npcSet('nfirea', { away: false, taken: false });
        this.chronicle(`${S.player.name} finds Nfirea Bareare alive in the crypt under the cemetery, and brings him home.`, 'erantel', { seen: true });
        const n = S.npcs.nfirea; if (n) remember(n, dayOf(S.t), 'Carried me out of the crypt under the cemetery', { aff: 50, trust: 40 });
        const l = S.npcs.lizzie; if (l) remember(l, dayOf(S.t), 'Brought my grandson home from the crypt', { aff: 50, trust: 40 });
      }
    }
  }
  // ------------------------------------------------------------------ the story's people, beaten (data/story_recruits.js)
  // Beaten, not killed, when you win (game/scenes.js yielded: what you do with them): the Wise King of the Forest
  // until Momon tames it; Brain Unglaus until the Katze Plains (he can only be killed after them); Clementine always
  // (you decide whether she dies); Zenberu Gugu always, since you only ever fight him in single combat.
  storyYields(mid) {
    const S = this.S;
    if (mid === 'hamsuke') return !S.flags['hamsuke.gone'];
    if (mid === 'brain') return OVERHAUL || outcome(S, 'massacre') == null; // (with the class overhaul he teaches, and a mentor is never killed)
    if (mid === 'zenberu') return true; // single combat, to the first to yield (zenberuDuel)
    return mid === 'clementine';
  }
  // You killed them after all: what they carried is yours (their kind's loot, and the story's gear they had on).
  storyLoot(mid) {
    const S = this.S, l = rollLoot(new RNG(((S.t | 0) ^ 0x5157) >>> 0), mid);
    const items = [...l.items, ...(MONSTERS[mid].carries || []).filter((id) => NZ.holdsNow(S, mid, id)).map((id) => [id, 1])];
    S.coin += l.coin;
    for (const [id, n] of items) { CH.invAdd(S.inv, id, n); this.gotCanon(id); }
    return [l.coin ? fmtCoins(l.coin) : '', ...items.map(([id, n]) => `${ITEMS[id]?.name || id}${n > 1 ? ' ×' + n : ''}`)].filter(Boolean).join(', ');
  }
  // One of the story's people as a character of their own (data/story_recruits.js): joining you, or under your control
  // (game/mindcontrol.js). was: their record in the world, if they have one.
  storyChar(id, was, R = STORY_RECRUITS[id]) {
    const c = was?.traveler || CH.newCharacter({ id, name: R.name, race: R.race, sex: R.sex, look: { ...(!R.preset && !R.monster && was ? worldLook(was) : {}), sex: R.sex }, karma: R.karma, bio: R.bio, personality: R.personality, fixedKit: true });
    for (const [slot, x] of Object.entries(R.equip || {})) { const it = R.spare?.[slot] && this.S.canonGot?.[x] ? R.spare[slot] : x; if (ITEMS[it]) { c.equip[slot] = it; this.gotCanon(it); } }
    CH.takeClasses(c, R.classes);
    CH.creditClassDeeds(c); // what their classes asked of them, done before they met you
    CH.lateChoice(c);
    for (const a of R.learned || []) if (ABILITIES[a] && !c.learned.includes(a)) c.learned.push(a);
    for (const [k, v] of Object.entries(R.skills || {})) c.skills[k] = Math.max(c.skills[k] || 0, v);
    c.traits = PER.cleanTraits(R.traits);
    if (R.preset) c.preset = R.preset;
    if (R.monster) c.monster = R.monster;
    c.story = id; c.tactic = 'manual';
    CH.restore(c);
    return c;
  }
  // Someone of the story joins your guild, as themselves: their classes, their gear, their martial arts and their
  // temper (data/story_recruits.js). They live at the guild's house like anyone you made for it, and come with you
  // when asked ("Come with me."). withYou: they fall in beside you now, if the party has room.
  joinStory(id, withYou = false, rank = null) {
    const S = this.S, was = S.npcs[id];
    const R = id==='rimuru' ? {...was,world:true,classes:[],traits:[]} : STORY_RECRUITS[id];
    if(id==='rimuru' && (!was?.traveler || was.inParty)) return null;
    if (was?.roamer) return null; // let go, and on the road with all they learned with you: asked back there (sim/roamers.js)
    // ...or your lair (rpg/lair.js), if you hold one: they live there, in its ranks
    const lair = !S.guild && LR.holds(S);
    // the story's people who already live in the world (R.world: Zaryusu at the lake, Foresight in Arwintar, Gondo in
    // Feo Jera) leave where they lived and keep what they remember of you; the rest come into being as they join
    if (!R || (!S.guild && !lair) || was?.guildNPC || S.companions[id]) return null;
    if (was && (!R.world || !was.alive)) return null;
    const c = this.storyChar(id, was, R);
    S.companions[id] = c;
    // what they carry besides (Clementine's morning star): into the guild's shared pack, as everyone's is
    const kit = (R.items || []).filter(([it]) => ITEMS[it] && !(ITEMS[it].canon && S.canonGot?.[it]));
    for (const [it, n] of kit) { CH.invAdd(S.inv, it, n); this.gotCanon(it); }
    S.made ||= {};
    S.made[id] = { method: lair ? 'lair' : 'guild', job: lair ? 'guard' : null, types: lair ? Object.keys(LR.JOBS) : Object.keys(CR.NPC_TYPES).filter((t) => t !== 'mount' && t !== 'familiar'), pending: 0, upkeep: 0, mpReserve: 0, made: S.t, story: true };
    const why = R.join || (R.world ? (lair ? 'Came to serve in your lair' : 'Joined your guild') : 'Was beaten by you, and asked to follow you');
    S.npcs[id] = { id, name: R.name, race: R.race, sex: R.sex, role: lair ? 'lair_member' : 'guild_npc', title: lair ? LR.LAIRS[S.lair.id].name : S.guild.name, sched: lair ? 'lair' : 'guild', ...(lair ? this.lairPlace() : this.guildHome()), bed: 0, alive: true,
      aff: Math.max(30, was?.aff || 0), trust: Math.max(25, was?.trust || 0), fear: 25, met: true,
      mem: [...(was?.mem || []), { day: dayOf(S.t), text: why }], gold: was?.gold || 0, karma: R.karma, lvl: CH.totalLevel(c), look: { sex: R.sex, seed: id, ...(was?.look || {}) },
      preset: R.preset || MONSTERS[R.monster]?.model, guildNPC: true, ...(lair ? { lairNPC: true } : {}), story: id, bio: R.bio, personality: R.personality, ...(was?.talk ? { talk: was.talk } : {}) };
    if(id==='rimuru' && S.coop) S.npcs[id].fellow=this.coop.meKey;
    if (id === 'brain') { brainJoins(S, S.npcs.brain); this.entities.syncT = 0; } // (what he remembers of you from before: sim/mentorhomes.js)
    if (was) this.entities.respawnNPC?.(id); // gone from where they lived: drawn again at the guild's house
    if (lair) LR.addMember(S, id, { kind: 'story', story: id, rank: rank || 'member' });
    else S.guild.members.push(id);
    this.setFlag(`${id}.joined`, 1);
    if (id === 'hamsuke') this.setFlag('hamsuke.player', 1);
    if (!lair) this.assignGuildRooms();
    this.journal(`${R.name} joins ${lair ? `your lair, ${LR.LAIRS[S.lair.id].name}${rank === 'second' ? ', as your second' : ''}` : `your guild, "${S.guild.name}"`}.${kit.length ? ` (${kit.map(([it]) => ITEMS[it].name).join(', ')}: in your pack.)` : ''}`, true);
    if (withYou && S.party.length < this.maxParty()) this.recruit(S.npcs[id], 0);
    this.entities.syncCompanions?.();
    this.ui.updateHUD?.();
    return c;
  }
  // Rimuru and Frieren (sim/rimuru.js, sim/frieren.js) join your guild or your lair as yours: asked out in the world,
  // or from the party once they travel with you for good. Frieren's three days together are not that: she can't be
  // sent anywhere until she joins your party for good. They live there from then on and stop wandering; their build,
  // gear and all they have learned stay theirs. where: 'guild' or 'lair'.
  guestJoinErr(id, where) {
    const S = this.S, n = S.npcs[id];
    if (!(['rimuru', 'frieren', 'trap_trick'].includes(id) || n?.roamer) || !n?.alive || n.away || n.guildNPC) return 'They can\'t join now.';
    if (where === 'guild' ? !S.guild : !LR.holds(S)) return where === 'guild' ? 'You have no guild.' : 'You hold no lair.';
    if (where === 'lair' && LR.bedsUsed(S) >= LR.beds(S)) return 'Your lair needs another bed first (dig a den).';
    if (S.companions[id]?.thrall) return `${n.name} is under your control, and joins nothing for good.`;
    if (n.inParty ? !S.companions[id] || !S.party.includes(id) : !n.traveler) return `${n.name} is travelling with someone else.`;
    const no = rivalErr(S, id); if (no) return no; // (Gojo and Sukuna: sim/jujutsu.js)
    if (n.inParty && n.until) return `${n.name} is only travelling with you for three days. Once she joins your party for good, she can join your ${where}.`;
    return null;
  }
  // stay: from the party, they stay in it (and go home when you dismiss them); otherwise they go there now
  guestJoin(id, where, stay = false) {
    const err = this.guestJoinErr(id, where);
    if (err) return err;
    const S = this.S, n = S.npcs[id], lair = where === 'lair', inParty = !!n.inParty;
    const c = S.companions[id] || n.traveler;
    S.companions[id] = c;
    CH.payAttrPoints(c);
    delete n.traveler; delete n.fellowBuild; delete n.hunt;
    n.until = 0;
    if (S.coop) n.fellow = this.coop?.meKey || this.coop?.me?.()?.key || n.fellow;
    c.story = id;
    S.made ||= {};
    S.made[id] = { method: lair ? 'lair' : 'guild', job: inParty && stay ? 'fighter' : lair ? 'guard' : null, types: lair ? Object.keys(LR.JOBS) : Object.keys(CR.NPC_TYPES).filter((t) => t !== 'mount' && t !== 'familiar'), pending: 0, upkeep: 0, mpReserve: 0, made: S.t, story: true };
    Object.assign(n, lair ? this.lairPlace() : this.guildHome(), { guildNPC: true, ...(lair ? { lairNPC: true } : {}), story: id, sched: lair ? 'lair' : 'guild', role: lair ? 'lair_member' : 'guild_npc', title: lair ? LR.LAIRS[S.lair.id].name : S.guild.name, bed: 0, met: true, lvl: CH.totalLevel(c) });
    delete n.roamer; // (off the road: sim/roamers.js)
    n.mem = [...(n.mem || []), { day: dayOf(S.t), text: lair ? 'Came to live in your lair' : 'Joined your guild' }];
    if (lair) LR.addMember(S, id, { kind: 'story', story: id, rank: 'member' });
    else { S.guild.members.push(id); this.assignGuildRooms(); }
    this.setFlag(`${id}.joined`, 1);
    if (inParty && !stay) this.dismiss(id, true);
    if (!inParty || !stay) this.entities.respawnNPC?.(id); // drawn again where they live now
    const home = lair ? `your lair, ${LR.LAIRS[S.lair.id].name}` : `your guild, "${S.guild.name}"`;
    this.journal(`${c.name} joins ${home}${inParty ? (stay ? ', and stays in your party' : ', and goes there to live') : ''}.`, true);
    this.entities.syncCompanions?.();
    this.coop?.syncNow?.();
    this.ui.updateHUD?.();
    return null;
  }
  // Hiring the Swords of Darkness away from Nfirea's herb trip (this game's rule): three times his fee, while they are in
  // town and nobody has hired them yet. They live, and stay the team they are: only those you fought beside at the
  // Bareare shop ask to join your guild (game/owed.js).
  swordsHire() {
    const S = this.S, sw = ['peter', 'lukrut', 'ninya', 'dyne'].map((id) => S.npcs[id]);
    if (S.flags['swords.hired'] || S.flags['swords.saved'] || outcome(S, 'clementine') != null) return null;
    if (!sw[0]?.alive || sw[0].away || sw.some((n) => n?.inParty)) return null;
    return { price: 3 * SWORDS_FEE };
  }
  hireSwords() {
    const S = this.S, h = this.swordsHire();
    if (!h) return 'They are not free to hire.';
    if (S.coin < h.price) return `"Three times his fee is ${fmtCoins(h.price)}." Peter looks at your purse. "Come back when you have it."`;
    S.coin -= h.price;
    this.setFlag('swords.hired', S.t);
    for (const id of ['peter', 'lukrut', 'ninya', 'dyne']) this.npcSet(id, { away: true });
    this.team('swords', { status: 'quest' });
    this.journal(`You paid the Swords of Darkness ${fmtCoins(h.price)} to take a job of yours out of town until the seventh day. They will not be at the Bareare shop.`, true);
    return null;
  }
  // Zenberu Gugu fights anyone who asks, one on one and bare-handed, to the first to yield (in the story Zaryusu
  // challenges him so and wins, and the Dragon Tusk joins the alliance; that you can is this game's). A challenge
  // wounds neither of you (meta.unhurt), and win or lose he trusts you more for it (BOUT); after one he takes no other
  // until tomorrow. Not while the story's own fight has left him sore (sim/director.js), and not while he is away with you.
  zenberuDuel() {
    const S = this.S, n = S.npcs.zenberu;
    if (!n?.alive || n.guildNPC || n.inParty || n.away || n.place !== 'dragontusk') return null;
    return { lvl: n.lvl || MONSTERS.zenberu.lvl, sore: (n.hurtUntil || 0) > S.t || n.beatenDay === dayOf(S.t) };
  }
  startZenberuDuel() {
    const S = this.S, d = this.zenberuDuel();
    if (!d || d.sore) return 'He is not fit to fight.';
    this.endTalk?.();
    this.startBattle({
      enemies: [unitFromMonster('zenberu', 'enemy', { lvl: d.lvl })], title: 'Single combat: Zenberu Gugu', solo: true, canFlee: false,
      meta: { duel: true, unhurt: true, solo: true, lethal: false, yieldText: `You go down in the mud and stay down. Zenberu hauls you up by one arm, laughing fit to shake the huts. "Good! Come again tomorrow!" (+${BOUT.loss} trust: he trusts you ${Math.min(100, (S.npcs.zenberu.trust || 0) + BOUT.loss)}.)` },
      onEnd: (res) => {
        const z = S.npcs.zenberu;
        if (!['victory', 'defeat'].includes(res.state)) return;
        z.beatenDay = dayOf(S.t); // no wound: one bout a day is all, whoever won it
        if (res.state === 'victory') {
          this.setFlag('zenberu.beaten', (S.flags['zenberu.beaten'] || 0) + 1);
          remember(z, dayOf(S.t), 'Beat me fist to fist in front of my whole tribe', { aff: 25, trust: BOUT.win });
          this.factionRep('lizardmen', 3);
        } else remember(z, dayOf(S.t), 'Fought me and lost, and got up again', { aff: 8, trust: BOUT.loss });
      },
    });
    return null;
  }
  // ------------------------------------------------------------------ the capital's own (sim/cityfolk.js addCapitalCanon)
  // Someone the world should not also draw at home or at work: they stand in an event being played (game/live.js),
  // on the riot's line that night (game/riot.js) or in the palace's audience hall (game/court.js).
  offStage(id) {
    return !!(this.live?.run?.actors?.[id] || this.riot?.actors?.[id] || this.riot?.hides?.(id) || this.court?.find?.(id));
  }
  // Gazef's record is the one from Carne and the borderlands (sim/npcs.js): in the capital he lives in the house the
  // capital's roster gave him (cityfolk.js), and goes to the palace gate by day. Blue Rose come back from their own
  // jobs (sim/teamup.js daily) and are away while on one; Gagaran and Tia, raised from the dead after the riot, are
  // the weaker for it (once). roster: the capital's (enterCity), or rebuilt.
  settleCanon(roster = null) {
    const S = this.S, gz = S.npcs.gazef;
    if (this.city?.region === 'capital' && gz && gz.place === 'capital' && !gz.settled) {
      const R = (roster || buildCityRoster(this.world.plan, 'capital')).gazef;
      if (R) { for (const k of ['home', 'bed', 'workAt', 'sched', 'city', 'title']) gz[k] = R[k]; gz.work = null; gz.settled = true; }
    }
    const br = S.teams?.bluerose;
    for (const id of BLUE_ROSE) {
      const n = S.npcs[id];
      if (!n || n.inParty) continue;
      if (br) n.away = br.alive !== false && br.status === 'quest';
      if ((id === 'gagaran' || id === 'tia') && S.flags['bluerose.raised'] && !n.raised) { n.raised = true; n.lvl = Math.max(1, (n.lvl || 30) - 5); }
    }
  }
  // A bout with Gazef or Climb in the yard by the palace gate, to the first to yield (this game's; in the story
  // Gazef trains Climb, and the guards there). Once a day each, while they are at their post.
  sparWith(n) {
    const S = this.S;
    if (!n || !['gazef', 'climb'].includes(n.id) || n.alive === false || n.away || n.inParty || n.guildNPC || this.city?.region !== 'capital') return null;
    const h = hourOf(S.t);
    if (h < 8 || h >= 18) return { ready: false, why: 'Not now. Come to the yard by the gate in the day, when I am on duty.' };
    if (n.sparred === dayOf(S.t)) return { ready: false, why: 'Once a day is enough. Come back tomorrow.' };
    if (S.player.hp < CH.derived(S.player).maxHp * 0.5) return { ready: false, why: 'You are hurt. See to that first.' };
    return { ready: true };
  }
  startSpar(n) {
    const S = this.S, ok = this.sparWith(n);
    if (!ok?.ready) return ok?.why || 'Not now.';
    this.endTalk?.();
    const lost = n.id === 'gazef' ? '"Enough." Gazef lowers his sword and offers you his hand. "You have the makings. The rest is years."' : 'Climb stands over you, breathing hard, and helps you up at once. "I am sorry! Are you hurt? Thank you for the lesson."';
    this.startBattle({
      enemies: [unitFromMonster(n.id, 'enemy', { lvl: n.lvl || MONSTERS[n.id].lvl })], title: `Sparring: ${n.name}`, solo: true, canFlee: false,
      meta: { duel: true, spar: true, solo: true, lethal: false, yieldText: lost },
      onEnd: (res) => {
        const m = S.npcs[n.id];
        m.sparred = dayOf(S.t);
        if (res.state === 'victory') {
          this.setFlag(`${n.id}.spar_won`, (S.flags[`${n.id}.spar_won`] || 0) + 1);
          remember(m, dayOf(S.t), 'Beat me in the yard, fairly', { aff: 10, trust: 5 });
          this.journal(n.id === 'gazef' ? 'Gazef Stronoff yields, and laughs for the first time you have heard. "Again tomorrow, if you will."' : 'Climb yields, red to the ears. "Again. Please. I have to be stronger than this."', true);
        } else remember(m, dayOf(S.t), 'Sparred with me in the yard', { aff: 4 });
      },
    });
    return null;
  }
  // ------------------------------------------------------------------ teams that ask you along (sim/teamup.js)
  // A joint quest: one a team asked you to share, or one it pinned to the board for anyone to join.
  takeJointQuest(q) {
    const S = this.S;
    if (!q?.team || !TU.TEAMUP[q.team]) return 'No such job.';
    if (S.teamUp) return 'You are already out with a team.';
    if (!TU.free(S, q.team)) return `${S.teams[q.team]?.name || 'They'} are not here to go with you.`;
    this.acceptQuest(q);
    return null;
  }
  teamUpBegin(q) {
    const S = this.S, tm = S.teams[q.team];
    if (S.teamUp || !TU.free(S, q.team)) { // they went off (or got hurt) before you took it up, or you are out with another team: the job is yours alone, and all its purse
      q.reward.coin = q.purse || q.reward.coin; q.title = q.title.replace(/^[^:]+: /, ''); delete q.team;
      this.journal(`${tm?.name || 'The team'} could not come after all. The job is yours alone, and all of its pay.`);
      return;
    }
    TU.begin(S, q.team, q, S.t);
    for (const id of S.teamUp.ids) { const e = this.entities.npc.get(id); if (e) this.entities.remove(e); }
    this.entities.syncCompanions?.();
    this.journal(`${tm.name} fall in beside you: ${TU.withYou(S).map((n) => n.name.split(' ')[0]).join(', ')}. They split the pay with you, half and half.`, true);
  }
  // why: 'done' | 'failed' | 'sent' (you sent them home) | 'beaten'
  teamUpEnd(why) {
    const S = this.S, T = S.teamUp;
    if (!T) return;
    const tm = S.teams[T.team], folk = TU.withYou(S);
    TU.end(S);
    const day = dayOf(S.t);
    if (why === 'done') for (const n of folk) remember(n, day, `Finished a job with us: we split it fairly`, { aff: 8, trust: 6 });
    if (why === 'failed') for (const n of folk) remember(n, day, 'A job we took with them came to nothing', { aff: -5 });
    if (why === 'sent') for (const n of folk) remember(n, day, 'Sent us home in the middle of a job', { aff: -3 });
    if (why === 'beaten') for (const n of folk) remember(n, day, 'Went down beside us on a job', { trust: 4 });
    const line = { done: `${tm.name} head back to town with their share.`, failed: `${tm.name} go back to town. The job is lost.`, sent: `${tm.name} go back to town without you.`, beaten: `${tm.name} carry their hurt back to town.` }[why];
    if (line) this.journal(line);
    this.entities.syncCompanions?.();
    this.entities.syncT = 0;
  }
  // ------------------------------------------------------------------ commissioning an adventurer (sim/commission.js)
  // What you are now, as they see it: your level, your talk, your name, what you are, and what you are wanted for.
  commissionCtx() {
    const S = this.S, P = S.player, race = RACES[P.race] || {}, bountyAt = { ...(S.bounty || {}) };
    // the best disguise there is (a closed helm, heavy armour and a cloak) on you, for whether any could do
    const best = CH.disguiseLevel({ race: P.race, equip: { head: 'greathelm', body: 'banded_iron', cloak: 'cloak' } });
    return { lvl: CH.totalLevel(P), attrs: CH.effAttrs(P), persuasion: P.skills?.persuasion || 0, karma: P.karma || 0, standing: this.standing(), exposed: this.exposed(), undead: !!race.undead, heteromorph: CH.acceptanceOf(P) !== 'accepted', unhideable: 1 - best > 0.3, bounty: Object.values(bountyAt).reduce((s, v) => s + (v || 0), 0), bountyAt };
  }
  // Commission them for this many battles, paid now. Returns an error, or null.
  commission(id, battles) {
    const S = this.S, n = S.npcs[id];
    if (S.teamUp?.ids.includes(id)) return 'They are already out on a job with you.';
    const C = CM.hire(S, id, battles, this.commissionCtx());
    if (typeof C === 'string') return C;
    const e = this.entities.npc.get(id); if (e) this.entities.remove(e);
    this.entities.syncCompanions?.();
    this.journal(`${n.name} takes your commission: ${battles} battle${battles > 1 ? 's' : ''} at ${fmtCoins(C.per)} each (${fmtCoins(C.paid)} paid), for up to ${CM.COMMISSION_DAYS} days.`, true);
    return null;
  }
  // Letting one go before the battles are fought: what they give back is on their own terms. Returns the coin back.
  releaseHire(id) {
    const S = this.S, n = S.npcs[id];
    if (!CM.isHired(S, id)) return 0;
    const back = CM.end(S, id, 'released');
    remember(n, dayOf(S.t), 'Paid us for a commission, and let us go early', { aff: 2 });
    this.journal(`${n.name} goes home. ${back ? `${fmtCoins(back)} back for the battles not fought.` : 'Nothing comes back for the battles not fought.'}`);
    this.entities.syncCompanions?.();
    this.entities.syncT = 0;
    return back;
  }
  // Hiring Foresight away from the noble's tomb job (sim/director.js workers_offer .. workers_raid; this game's rule: it
  // keeps them alive, but they never ask to join you for it, as they do if you save them: game/owed.js): from the day they take it until the day they set out, while all four are in
  // Arwintar. They are away on your job until the other teams have gone in and not come back.
  foresightHire() {
    const S = this.S, F = FORESIGHT.map((id) => S.npcs[id]);
    if (S.flags['foresight.hired'] || !S.flags['workers.offer'] || outcome(S, 'workers_leave') != null) return null;
    if (F.some((n) => !n?.alive || n.away || n.inParty)) return null;
    return { price: FORESIGHT_FEE };
  }
  hireForesight() {
    const S = this.S, h = this.foresightHire();
    if (!h) return 'They are not free to hire.';
    if (S.coin < h.price) return `"More than the noble pays? That's ${fmtCoins(h.price)}, for the four of us." Hekkeran looks at your purse, not unkindly. "Come back when you have it."`;
    S.coin -= h.price;
    this.setFlag('foresight.hired', S.t);
    for (const id of FORESIGHT) this.npcSet(id, { away: true });
    this.journal(`You paid Foresight ${fmtCoins(h.price)} to take a job of yours instead of the noble's. They will be out of Arwintar until the other teams are back from the tomb in the Kingdom.`, true);
    return null;
  }
  // Riding out of Arwintar with the workers (game/scenes.js s_workers_leave): the days on the road with their horses,
  // into the Kingdom and across the grassland to their camp on the grass south of the Tomb, two hours before they
  // mean to go in (sim/director.js workers_raid; sim/live_events.js puts their camp there).
  rideWithWorkers() {
    const S = this.S, T = PLACES.nazarick, until = EVENT_BY_ID.workers_raid.t - 2 * HOUR;
    this.ui.close?.(true);
    S.abroad = null;
    if (this.city) this.leaveCity();
    this.mode = 'explore';
    if (S.t < until) this.advanceTime(until - S.t);
    this.placePlayer({ x: T.x + 10, z: T.z + 80 }, Math.PI);
    if (this.camera) this.camera.yaw = 0;
    this.entities.syncT = 0;
    this.journal('You rode out of Arwintar with the workers: days on the road into the Kingdom, then across the grassland west of Carne to a camp on the grass south of a white tomb. They mean to go in tonight.', true);
    this.autosave('workers camp', true);
  }
  // Gondo Firebeard's runes (rpg/smithing.js runePlan). Once he is of your guild, pay for his research (old rune
  // books bought from the houses that still keep them, and the metal he will waste) and in RUNE_DAYS he can cut a
  // rune into a piece tempered to +3. This game's own: in the story Ainz Ooal Gown takes him to the Sorcerer Kingdom to
  // bring runecraft back (sim/director.js feo_berkana: he goes, unless he is of your guild or you talked him out of
  // it), and what comes of his runes there is not this game's to say.
  runeState() {
    const S = this.S, n = S.npcs.gondo, R = S.runes || null;
    if (!n?.guildNPC || !n.alive) return null;
    return { funded: !!R, ready: !!R && S.t >= R.ready, readyAt: R?.ready ?? null, cost: RUNE_FUND };
  }
  fundRunes() {
    const S = this.S, st = this.runeState();
    if (!st || st.funded) return 'There is nothing to pay for.';
    if (S.coin < RUNE_FUND) return `"The books alone cost ${fmtCoins(RUNE_FUND)}," Gondo says. "I've asked. Every house that still has them knows what they're worth."`;
    S.coin -= RUNE_FUND;
    S.runes = { paid: S.t, ready: S.t + SM.RUNE_DAYS * DAY };
    this.journal(`You paid Gondo Firebeard ${fmtCoins(RUNE_FUND)} for his rune research. He says it will take ${SM.RUNE_DAYS} days.`, true);
    return null;
  }
  // Every piece you or your companions carry or wear that a rune could go into
  runeable() {
    const S = this.S, out = [];
    for (const s of S.inv) if (canRune(s.id)) out.push({ id: s.id, where: 'pack' });
    for (const c of this.partyChars()) for (const [slot, id] of Object.entries(c.equip || {})) if (id && canRune(id)) out.push({ id, where: slot, who: c });
    return out;
  }
  carveRune(pick) {
    const S = this.S, st = this.runeState();
    if (!st?.ready) return 'Gondo cannot cut runes yet.';
    const plan = SM.runePlan(pick.id);
    if (!plan) return 'No rune will go into that.';
    if (CH.invCount(S.inv, plan.ingot) < plan.need) return `Gondo needs ${plan.need} ${ITEMS[plan.ingot].name} for that piece.`;
    if (S.coin < plan.cost) return `The gold and silver for the inlay come to ${fmtCoins(plan.cost)}.`;
    CH.invRemove(S.inv, plan.ingot, plan.need);
    S.coin -= plan.cost;
    if (pick.who) pick.who.equip[pick.where] = plan.to;
    else { CH.invRemove(S.inv, plan.from, 1); CH.invAdd(S.inv, plan.to, 1); }
    this.advanceTime(SM.RUNE_HOURS * HOUR);
    remember(S.npcs.gondo, dayOf(S.t), `Cut a rune into ${ITEMS[plan.from].name} for you`, { aff: 2 });
    this.journal(`Gondo Firebeard cut a rune into ${ITEMS[plan.from].name}: ${ITEMS[plan.to].name}.`, true);
    this.refreshPlayerModel();
    return null;
  }
  // Ainz Ooal Gown rewards whoever stood with Carne (sim/director.js ainz_reward): two of his red potions, which no
  // alchemist of this world can make. In person, if you are there when he hears of it; otherwise he leaves them with
  // the village chief. (The reward is this game's own; the red potion is the story's, volume 1.)
  ainzReward(present) {
    const S = this.S;
    if (S.flags['carne.reward'] !== 1) return '"Something for you? Not that I know of."';
    const why = S.flags['carne.emmots'] ? 'fought the knights beside us' : 'rode out with the Warrior-Captain against the angels';
    const give = () => { S.flags['carne.reward'] = 2; CH.invAdd(S.inv, 'potion_red', 2); this.journal('Ainz Ooal Gown\'s reward: two red healing potions.', true); };
    if (present && this.scenes.ainzGift(why, give)) return null;
    if (present) return null; // busy: the chief keeps them for you
    give();
    return `The chief brings out a small wrapped bundle and puts it in your hands as if it might break. "Lord Ainz Ooal Gown left these for you. He said you ${why}, and that it should not go unrewarded." Inside are two small bottles of something as red as blood.\n\n"I don't know what they are," he says. "He said they heal."`;
  }
  // Clementine, beaten and let go, comes back for you (game/scenes.js clementineRevenge): once every day, three times in all,
  // a little stronger each time, never in a town. Fend her off every time, and she gives up: she asks to follow you
  // if you lead a guild, and goes away for good if you do not. (All of this is this game's own.)
  clementineCheck() {
    const S = this.S, C = S.clem;
    if (!C || !S.flags['clementine.spared'] || S.flags['clementine.dead'] || S.flags['clementine.joined'] || S.flags['clementine.gone']) return;
    if (!canPursue(S, this.coop?.meKey || this.coop?.me()?.key)) return;
    if (!huntDue(S) || this.mode !== 'explore' || this.scenes.active || this.ui.modalOpen?.() || this.city || S.abroad || this.tomb || this.convoy || this.aboard || this.live?.run) return;
    if (this.placeAt()) return; // she waits for you outside the walls
    this.scenes.clementineRevenge();
  }
  // One of the Tomb's people died by your hand (Shalltear: beating her counts). Its master raises them again in a day
  // or two, and the Tomb plans its revenge (rpg/nazarick.js fallen).
  nazarickFallen(who) {
    const S = this.S, back = NZ.fallen(S, who, S.t);
    const name = FOLK[who]?.name || MONSTERS[who]?.name || who;
    if (who === 'shalltear') this.setFlag('shalltear.killed', 1);
    this.chronicle(`${name} of the Great Tomb of Nazarick dies by ${S.player.name}'s hand.`, 'nazarick', { spoiler: true });
    this.journal(`${name} is dead. The Tomb will know who did it, and its master can raise the dead.`, true);
    void back;
  }
  // (owner's rule) A loyal subject of the Tomb (rpg/wards.js: Enri Emmot, Hamsuke, the lizardmen under Cocytus...),
  // killed by a player out in the world: whoever did it has made an enemy of the Tomb. Its shadows come for them at
  // once, and keep coming (rpg/nazarick.js heat), and in a day or two its master raises the dead one again
  // (nazarickPeriodic). Called when someone dies by your hand (game/dialogue.js; uniqueKilled; game/raid.js for
  // Hamsuke on the Amphitheatre's sand). An arena's bouts and the Ranked Ladder kill nobody, and never come here.
  wardKilled(id) {
    const S = this.S, n = S.npcs[id];
    // (owner's rule) one of the Tomb's own, out in the world (Lupusregina at Carne): raised again, and the Tomb's
    // revenge comes after you, as for any of its people you kill (nazarickFallen)
    if (NZ_FOLK_IDS.has(id) && n?.alive === false) { this.nazarickFallen(id); return true; }
    if (!WARD.loyal(S, id) || (n ? n.alive !== false : !S.flags[id + '.dead'])) { if (n?.alive === false && WARD.carneFolk(n)) this.carneKilled(n); return false; }
    const N = NZ.naz(S), r = new RNG(((S.t | 0) ^ 0xe471) >>> 0);
    if (N.stance === 'servant') this.journal('You served the Tomb. That is over now.', true);
    N.stance = 'enemy'; N.heat = 100; N.huntDue = true; S.factions.nazarick = Math.min(S.factions.nazarick ?? 0, -60);
    (N.wards ||= {})[id] = { t: S.t, back: S.t + (24 + Math.floor(r.float(0, 1) * 25)) * HOUR };
    this.setFlag(id + '.killed', 1);
    this.journal(`${id === 'hamsuke' ? 'Hamsuke' : n.name} was under the Sorcerer King's protection. Nazarick will know who did it, and its master can raise the dead.`, true);
    return true;
  }
  // (owner's rule) One of the people of Carne Village, killed by a player: no watch comes for you there, but the Tomb
  // keeps the village, and thinks less of you for it (rpg/wards.js).
  carneKilled(n) {
    const S = this.S, N = NZ.naz(S), had = Math.round(N.favor || 0);
    N.favor = Math.max(0, (N.favor || 0) - WARD.CARNE_FAVOR);
    S.factions.nazarick = clamp((S.factions.nazarick || 0) - 8, -100, 100);
    this.journal(NZ.friendly(S) ? `Carne Village is under the Tomb's protection. ${n.name}'s death costs you favour with Nazarick (${had} to ${Math.round(N.favor)}).` : `Carne Village has a protector. ${n.name}'s death will not have gone unnoticed.`, true);
  }
  defeat(battle) {
    const S = this.S;
    if (battle.meta?.coopPvp && this.coop?.pvp) { this.coop.pvp.lost(battle); return; } // beaten by another player (game/cooppvp.js)
    if (battle.meta?.coopAway && this.coop?.away) { this.coop.away.lost(battle); return; } // by another player's character while they are away (game/coopaway.js)
    if (battle.meta?.wteam) { this.wteams.lost(battle); return; } // by a team of the road (game/wteams.js): hurt and robbed, or a bout lost
    if (battle.meta.cine) { // a world event's guards (js/cine/world.js): beaten down and thrown out, alive
      for (const c of this.partyChars()) { c.hp = Math.max(1, Math.round(CH.derived(c).maxHp * 0.2)); c.injured = Math.max(c.injured || 0, 2); }
      this.cineWorld.thrownOut(battle.meta.cine);
      return;
    }
    if (battle.meta.duel) { // a duel between adventurers ends when one side yields (a practice bout or a challenge leaves no wound, a mentor's test nothing at all: game/mentortalk.js duel)
      const unhurt = battle.meta.spar || battle.meta.unhurt;
      if (!battle.meta.mentor && !battle.meta.rival) for (const c of battle.meta.solo ? [S.player] : this.partyChars()) { c.hp = Math.max(1, Math.round(CH.derived(c).maxHp * 0.2)); if (!unhurt) c.injured = Math.max(c.injured || 0, 2); }
      this.journal(battle.meta.yieldText || 'You yield. They let you up and walk off laughing.', true);
      return;
    }
    if (battle.meta.arena) { // bouts are fought to submission, and nothing that happens on the sand is carried off it (endBattle)
      const who = battle.meta.solo ? this.soloChars(battle.meta) : this.partyChars();
      const where = ARN.ARENAS[battle.meta.arena]?.name || 'the arena';
      this.journal(who.length === 1 && who[0] !== S.player ? `${who[0].name} is carried out of ${where} on a stretcher, to jeers. The arena's priests have them on their feet again within the hour, just as they were before the bout.` : `You are carried out of ${where} on a stretcher, to jeers. The arena's priests have you on your feet again within the hour, just as you were before the bout.`, true);
      // (carried out to the arena's master and set down in front of them: arenaFight's end, Game.arenaReturn)
      return;
    }
    if (battle.meta.riot) { // the night of the demons in the capital: the adventurers on the line drag you back out of the fire
      for (const c of this.partyChars()) { c.hp = Math.max(1, Math.round(CH.derived(c).maxHp * 0.2)); c.injured = Math.max(c.injured || 0, 2); }
      const L = this.world.plan.meta.riot?.line?.stand;
      if (L) this.placePlayer(L, Math.PI / 2);
      this.journal(battle.meta.riot === 'jal' ? 'Jaldabaoth threw you back out through the fire. He let you live.' : 'You went down inside the wall of flame. The adventurers on the line dragged you back out. You will live.', true);
      return;
    }
    if (battle.meta.raid) { // on your own land your people carry you in
      for (const c of this.partyChars()) { c.hp = Math.max(1, Math.round(CH.derived(c).maxHp * 0.15)); c.injured = Math.max(c.injured || 0, 3); }
      this.journal('You went down on the road. When it was over, your people carried you indoors. You will live.', true);
      return;
    }
    if (battle.meta.tomb != null && !battle.meta.lethal) return; // the Tomb's watch took you alive (scenes.js watchTaken); its enemies it kills
    if (battle.meta.workers || battle.meta.deep) { // the workers' night in the Amphitheatre, or a fight on the Tomb's deep floors: beaten, not killed (game/tomb.js raid and game/floor.js say what comes of it)
      for (const c of this.partyChars()) { c.hp = Math.max(1, Math.round(CH.derived(c).maxHp * 0.15)); c.injured = Math.max(c.injured || 0, 3); }
      return;
    }
    if (battle.meta.berkana) { // Feo Berkana: knocked down where you stand, with Aura's beasts or the Sorcerer King beside you (game/berkana.js says what comes of it)
      for (const c of this.partyChars()) { c.hp = Math.max(1, Math.round(CH.derived(c).maxHp * 0.15)); c.injured = Math.max(c.injured || 0, 3); }
      return;
    }
    if (battle.meta.war) { // the company carries you off the field: the surgeons' tent, not a grave (warDone moved you)
      if (battle.meta.war === 'escape') return; // the rout at Katze: scenes.js tells what happened to you
      for (const c of this.partyChars()) { c.hp = Math.max(1, Math.round(CH.derived(c).maxHp * 0.2)); c.injured = Math.max(c.injured || 0, 3); }
      this.journal('You went down on the field. Your company carried you back to camp, and the surgeons say you will live.', true);
      return;
    }
    const humans = battle.units.filter((u) => u.side === 'enemy' && u.tags?.includes('human') && u.alive);
    const robbed = battle.meta.lethal === false || (humans.length && !battle.meta.lethal);
    // Easy (rpg/difficulty.js): beaten by monsters, you are left for dead, not killed: a quarter of your purse is lost
    const left = !robbed && !S.coop && DF.diffOf(S).lose === 'left';
    if (robbed || left) {
      const lost = Math.floor(S.coin * (robbed ? (battle.meta.take ?? 0.5) : 0.25));
      S.coin -= lost;
      const hurt = left || DF.diffOf(S).robbedHurt; // (Easy: no wound from being robbed)
      for (const c of this.partyChars()) { c.hp = Math.max(1, Math.round(CH.derived(c).maxHp * 0.15)); if (hurt) c.injured = 3; }
      // robbers take the horse you rode in on (all but a warhorse that will not be led: rpg/horses.js keeps)
      const inFight = robbed && this.horseInFight && S.horse, stays = !!inFight && !!HR.HORSES[S.horse.kind]?.keeps, own = S.horse;
      const horse = inFight && !stays ? S.horse.name : null;
      if (horse) { S.horse = null; this.riding = false; this.lastRide = null; }
      // (it is standing over you when you come to)
      const back = () => { if (!stays || S.horse !== own) return ''; own.wait = this.horseSpot(this.besideYou(this.player.body.pos)); this.riding = false; this.lastRide = null; return ` ${own.name} would not be led away, and is standing over you.`; };
      const took = lost ? `They took ${fmtCoins(lost)}${horse ? `, and ${horse}` : ''}. ` : horse ? `They took ${horse}. ` : '';
      if (this.city) { // the watch finds you in the street and drags you to the gate; on the long road nobody does, and you come to where you fell
        this.advanceTime(6 * HOUR);
        const M = this.world.plan.meta[this.city.region], gate = M?.landmarks?.find((l) => l.id === 'gate')?.short;
        if (M?.arrival) this.placePlayer(M.arrival);
        const where = this.city.road ? 'Hours later you come to at the side of the road, badly hurt.' : gate ? `Hours later the watch carries you out to the ${gate}, badly hurt.` : 'Hours later someone finds you and carries you to safety, badly hurt.';
        this.journal((left ? `You went down and were left for dead. ${lost ? `${fmtCoins(lost)} was lost from your purse. ` : ''}${where}`
          : `You were beaten and left ${this.city.road ? 'in the road' : 'in the gutter'}. ${took}${where}`) + back(), true);
        return;
      }
      const place = ['erantel', 'carne', 'waystation'].reduce((a, b) => (this.distTo(b) < this.distTo(a) ? b : a));
      this.advanceTime(6 * HOUR);
      const P = PLACES[place];
      const p = this.player.body.pos; p.x = P.x + 0.5; p.z = P.z + 4.5; p.y = this.world.surfaceY(Math.floor(p.x), Math.floor(p.z));
      if (left) { this.journal(`You went down, and ${battle.units.find((u) => u.side === 'enemy')?.name || 'your enemies'} left you for dead. ${lost ? `${fmtCoins(lost)} was lost from your purse. ` : ''}Hours later someone finds you and carries you to ${P.name}, badly hurt.`, true); return; }
      this.journal(`You were beaten and left for dead. ${took}Hours later you come to near ${P.name}, badly hurt.${back()}`, true);
      return;
    }
    // a co-op world cannot be loaded back: you go down instead, for someone to raise (game/coopdeath.js)
    if (S.coop && this.coop?.death) { this.coop.death.fall(battle, battle.meta?.coopBy ? { by: battle.meta.coopBy, byName: battle.meta.coopByName } : {}); return; }
    S.dead = true;
    this.mode = 'dead';
    const by = battle.units.filter((u) => u.side === 'enemy').map((u) => u.name)[0] || 'your enemies';
    this.endLifeIf(by); // Insane: there is no loading back (rpg/difficulty.js)
    this.ui.showDeath(by);
  }
  // Insane, alone: the life is over. It is written down at once (closing the game now changes nothing): the save that
  // ends it, which cannot be loaded, and this device's list of lives, with the record of who it was.
  // The Insane lives this device and the account know of (rpg/difficulty.js): this device's list, with the saves'
  // own summaries (from another device, signed in) added.
  livesKept() {
    const L = { ...(store.json(DF.LIVES_KEY) || {}) };
    for (const { meta: m } of this.listSaves()) {
      if (!m?.life) continue;
      const was = L[m.life] || {};
      L[m.life] = { ...was, n: Math.max(was.n || 0, m.ended ? was.n || 0 : m.lifeN || 0), name: was.name || m.name, ...(m.ended && !was.ended ? { ended: { ...m.ended, name: m.name, lvl: m.lvl, race: m.race, date: m.date } } : {}) };
    }
    return L;
  }
  endLifeIf(by) { if (DF.oneLife(this.S)) this.endLife(by); }
  endLife(by) {
    const S = this.S, P = S.player;
    S.ended = { day: dayOf(S.t) + 1, how: `Killed by ${String(by).slice(0, 60)}`, date: fmtDate(S.t), name: P.name, lvl: CH.totalLevel(P), race: RACES[P.race]?.name || P.race,
      cls: Object.entries(P.classes || {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, n]) => `${CH.className(id, P)} ${n}`).join(', '), real: Date.now() };
    try { this.save('auto', true, true); } catch (e) { console.error(e); }
    this.noteLife(true);
  }
  // This device's list of the Insane lives (rpg/difficulty.js lifeBlock): how far each has been saved, and how it ended.
  noteLife(force) {
    const S = this.S;
    if (!S?.life) return;
    try {
      const L = store.json(DF.LIVES_KEY) || {};
      const was = L[S.life] || {};
      if (was.ended && !force) return;
      L[S.life] = { n: Math.max(was.n || 0, S.saveN || 0), name: S.player.name, ...(S.ended ? { ended: S.ended } : {}) };
      store.set(DF.LIVES_KEY, JSON.stringify(L));
    } catch (e) { console.error(e); }
  }
  distTo(place) { if (this.city) return 1e9; const P = PLACES[place], p = this.player.body.pos; return Math.hypot(P.x - p.x, P.z - p.z); }

  // ------------------------------------------------------------------ the war on the Katze Plains (rpg/war.js)
  // Both armies' soldiers are sized to your party: the levies stay farmers, the knight captains stay dangerous.
  warForces(id, o = {}) {
    const def = WAR.fieldDef(id, this.S, o);
    const chars = this.partyChars(), P = chars.reduce((s, c) => s + CH.totalLevel(c), 0) / chars.length;
    return { def, F: WAR.forces(def, P, (mid, side, o) => unitFromMonster(mid, side, o)) };
  }
  // the danger of an order, counting the soldiers on your side and those who will come up against you
  warThreat(id, o = {}) {
    const { F } = this.warForces(id, o);
    const later = F.waves.filter((w) => w.side !== 'ally').flatMap((w) => w.units);
    for (const u of later) u.joins = true;
    return this.threat([...F.enemy, ...later], F.ally);
  }
  // Answer an order from the board: wait for the company to form up (at the hour it marches), then fight.
  marchToWar(id) {
    const S = this.S, b = WAR.BATTLES[id];
    const o = b && WAR.orders(S, b.side, S.t).find((x) => x.id === id);
    if (!o || o.why) return o?.why || 'There are no such orders.';
    if (this.convoy?.spawned() || this.aboard) return 'Not while you are on the road with a wagon.';
    if (o.march > S.t) this.advanceTime(o.march - S.t);
    if (this.mode !== 'explore' || this.scenes.active) return 'Something else needs you first.';
    this.startWarBattle(id);
    return null;
  }
  // The battle itself: you, your companions and your company in the front of your line under its banner, theirs
  // across the field, more of them on the way. o.onEnd: who called it carries on afterwards (the rout at Katze, the
  // story's own field battles: rpg/war.js STORY), and o goes to the battle's making (fieldDef).
  startWarBattle(id, o = {}) {
    const S = this.S, { def, F } = this.warForces(id, o), escape = id === 'escape';
    const at = WAR.formation(def, F, this.partyChars().length);
    this.placePlayer({ x: at.you.x, z: at.you.z }, at.facing);
    this.camera.yaw = at.facing + Math.PI;
    const coming = F.waves.flatMap((w) => w.units.map((u, i) => { u.at = w.at; if (!i) u.waveText = w.text; return u; }));
    this.journal(escape ? 'The world has gone silent. The men around you are running.' : def.march || `${def.title}: your company marches out.`);
    this.startBattle({
      enemies: F.enemy, allies: F.ally, coming, center: def.field, w: 25, h: 19, title: def.title,
      surprise: def.surprise ? 'ally' : null, canFlee: !escape,
      from: { x: def.field.x + def.field.dir.x * 10, z: def.field.z + def.field.dir.z * 10 },
      war: { dir: def.field.dir, objective: def.objective, hold: def.hold || 0, escape },
      meta: { war: id, lethal: false },
      onEnd: (res, battle) => { if (o.onEnd) o.onEnd(res, battle); else this.warDone(id, res); },
    });
  }
  // After a battle of the war: what it is worth, the news of it, and the march back to camp.
  warDone(id, res) {
    const S = this.S, b = WAR.BATTLES[id], won = res.state === 'victory';
    const out = WAR.settle(S, id, res, S.t);
    if (out.rep) this.factionRep(b.side === 'kingdom' ? 'crown' : 'empire', out.rep);
    const W = res.war || {};
    const tally = [W.killed ? `${W.killed} of the enemy fell` : '', W.lost ? `your side lost ${W.lost}` : 'your side lost nobody'].filter(Boolean).join('; ');
    const paid = [out.merit > 0 ? `+${out.merit} merit` : out.merit < 0 ? `${out.merit} merit for leaving the line` : '', out.coin ? `${fmtCoins(out.coin)} in pay` : ''].filter(Boolean).join(', ');
    SOC.addChronicle(S, { t: S.t, text: won ? b.won : b.lost, place: 'katze', seen: true }); // the journal line below tells it
    this.journal(`${b.title}: ${won ? (W.held ? 'you held' : 'won') : res.state === 'fled' ? 'you left the field' : 'lost'}. ${tally}.${paid ? ` ${paid[0].toUpperCase() + paid.slice(1)}.` : ''}${out.karma < 0 ? ' Most of the men you cut down were farmers.' : ''}`, true);
    // the company marches back and falls out by the command pavilion
    const C = WAR.CAMPS[b.side];
    this.advanceTime(HOUR);
    this.placePlayer({ x: C.back[0], z: C.back[1] }, Math.PI);
  }

  // ------------------------------------------------------------------ interaction
  promptText() {
    const t = this.lookTarget();
    this.auraTarget = t?.ent;
    if (!t) return null;
    return t.threat ? { label: t.label, threat: t.threat } : t.label;
  }
  // One of the horses for sale, looked at: what it is, what it does, and who to pay.
  lookAtHorse(kind) {
    const S = this.S, H = HR.HORSES[kind], R = this.city?.region;
    const who = R ? Object.values(S.npcs).find((n) => n.city === R && n.venue === 'home' && n.alive !== false) : S.npcs.stable_er;
    this.ui.message(H.name, `${H.desc}${H.trait ? `\n\n${H.trait}` : ''}\n\n${HR.paceText(kind)[0].toUpperCase() + HR.paceText(kind).slice(1)}${HR.against(kind, S.horse) ? `, and ${HR.against(kind, S.horse)}` : ''}. ${fmtCoins(H.price)} from ${who ? `${who.name}, who keeps ${R ? 'the coach yard' : 'the stable'}` : 'whoever keeps the stable'}.`);
  }
  // What E (or the prompt button) does now. On horseback it gets you down, as it got you up, unless what is in front of
  // you is a fight to start, your wagon, the coach or the road off the map: those you can take in the saddle.
  lookTarget() {
    const t = this.lookAhead(), h = this.S?.horse;
    if (!this.riding || !h || h.wait) return t;
    if (t && (t.pack || t.sign || t.ttTrail || t.view || t.tt?.go || t.tt?.south || t.wagon || t.coach || t.travel || t.roadEnd || t.travelHome)) return t;
    return { label: `Get down from ${h.name}`, dismount: true };
  }
  // a chest left about in the land you are in (data/landchests.js), within reach in front of you
  chestAhead(pos, yaw) {
    const c = (this.world.landChests || []).find((q) => { const dx = q.x + 0.5 - pos.x, dz = q.z + 0.5 - pos.z, d = Math.hypot(dx, dz); return d < 1.9 && Math.abs(q.y - pos.y) < 1.5 && (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / (d || 1) > 0.5; });
    return c ? { label: `Open chest: ${c.label}`, block: { x: c.x, y: c.y, z: c.z, type: 'chest', info: this.world.plan.interact.get(`${c.x},${c.y},${c.z}`) || {} } } : null;
  }
  lookAhead() {
    const P = this.player, pos = P.body.pos;
    // your wagon: climb aboard, climb down, or (pulled in at the far end) decide what it does next
    const cv = this.convoy?.spawned() ? this.convoy : null;
    if (cv && this.aboard === cv) return { label: `Climb down from ${cv.w.name}`, wagon: 'down' };
    const dW = cv ? Math.hypot(pos.x - cv.ent.body.pos.x, pos.z - cv.ent.body.pos.z) : 1e9;
    const wagonT = cv && dW < 3.4 ? (cv.halt?.arrived || cv.halt?.edge || cv.halt?.parked ? { label: `Decide what to do with ${cv.w.name}`, wagon: 'decide' } : cv.halt?.pack ? null : { label: `Climb aboard ${cv.w.name}`, wagon: 'up' }) : null;
    if (wagonT && dW < 2.2) return wagonT;
    // another player, in a co-op world (game/coop.js): the menu of what you can do with them
    const pl = this.coop?.online && this.coop.playerAhead(pos, P.yaw);
    // a pouch of coin dropped where a player fell (game/coopdeath.js): the nearer of it and a player you face
    const pouch = this.S?.coopPouches && this.coop?.death?.pouchAhead(pos);
    if (pouch && (!pl || Math.hypot(pouch[1].x - pos.x, pouch[1].z - pos.z) < Math.hypot(pl.model.position.x - pos.x, pl.model.position.z - pos.z))) return { label: `Pick up ${pouch[1].of}'s pouch (${fmtCoins(pouch[1].coin)})`, coopPouch: pouch[0] };
    if (pl) return { label: `${pl.name}${pl.av?.dn ? ' (down)' : pl.av?.mode === 'battle' ? ' (fighting)' : ''}`, coopPlayer: pl.key };
    // a member's character while they are offline (game/coopaway.js)
    const aw = this.coop?.online && this.coop.away.ahead(pos, P.yaw);
    if (aw) return { label: `${aw.name}${aw.at?.fight ? ' (fighting)' : ''}`, coopAway: aw.key };
    // something a mentor sent you to look at (game/signs.js), if nobody stands nearer
    const e = this.entities.nearestTalkable(pos, P.yaw), sg = this.signs?.ahead(pos);
    if (sg && (!e || e.kind === 'comp' || (e.kind !== 'monster' && Math.hypot(sg.sign.m.obj.position.x - pos.x, sg.sign.m.obj.position.z - pos.z) < Math.hypot(e.body.pos.x - pos.x, e.body.pos.z - pos.z)))) return sg;
    // one of your party, turned to: after a door, a chest or the way out in front of you (entities.js nearestTalkable)
    const compT = e?.kind === 'comp' ? { label: `Talk to ${e.name}`, ent: e } : null;
    if ((!e || compT) && wagonT) return wagonT;
    if (e && !compT) {
      if (e.kind === 'monster') { // a monster group in reach: you can start the fight (by surprise, if they have not seen you)
        const pack = this.entities.packs.find((p) => p.id === e.packId);
        if (!pack) return null;
        const more = pack.members.length - 1;
        return { label: `Attack ${e.name}${more ? ` and ${more} other${more > 1 ? 's' : ''}` : ''}${this.entities.unaware(pack) ? ' (unaware)' : ''}`, ent: e, pack, threat: this.packThreat(pack) };
      }
      if (e.tomb) return { label: e.tomb.label, tomb: e };
      if (e.court) return { label: e.court.label, court: e };
      if (e.riot) return { label: e.riot.label, riot: e };
      if (e.coachStop) return { label: 'Board: The Borderland Post', coach: e.coachStop };
      if (e.kind === 'horse') return { label: e.own ? `Ride ${e.name}` : `Look at the ${HR.kindName(e.sale)}`, ent: e };
      if (e.kind === 'clerk') return { label: `${e.name}: mind the shop`, clerk: e }; // whoever minds a shop of yours (entities.js syncClerks)
      if (e.wteam) return { label: this.wteams.label(e), wteamEnt: e }; // one of a team of the road (game/wteams.js)
      const n = this.S.npcs[e.npcId];
      if (!n) return null;
      if (e.state === 'sleep') return { label: `${n.name} (asleep)`, ent: e };
      // behind them, quietly: they don't know you are there
      if (this.entities.unseenBy(e, pos)) return { label: `Sneak up on ${n.name} (unseen)`, ent: e, unseen: true };
      return { label: `Talk to ${n.name}`, ent: e };
    }
    // in Trap Trick's places: what is there is hers (game/ttland.js), and only those with you besides
    // (and the chests left about there: data/landchests.js)
    if (this.tt) return this.tt.lookAhead(pos, P.yaw) || this.chestAhead(pos, P.yaw) || compT;
    // blocks in front of the player
    const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
    const plan = this.world.plan;
    // (and the block at your feet: standing on a low top of ground you are up to three quarters of a block above the
    // block a chest beside you stands in)
    for (const h of [1.2, 0.4, -0.3, 1.8]) for (const d of [0.6, 1, 1.6, 2.2]) {
      const x = Math.floor(pos.x + fx * d), y = Math.floor(pos.y + h), z = Math.floor(pos.z + fz * d);
      const b = this.world.getBlock(x, y, z);
      const def = BLOCKS[b];
      // the black doors of the mausoleum on the grassland (world/structures.js): the way down into the Tomb, for a guest
      if (!this.tomb && !this.city && b && plan.interact.get(`${x},${y},${z}`)?.type === 'sealed') return { label: 'Try: the doors of the mausoleum', block: { x, y, z, type: 'sealed', info: plan.interact.get(`${x},${y},${z}`) } };
      if (!def?.interact || this.tomb) continue; // nothing in the Tomb is yours to use: what you can do there, it offers (game/tomb.js)
      const info = plan.interact.get(`${x},${y},${z}`) || {};
      // the Borderland Post's signposts (rpg/coach.js)
      const stop = def.interact === 'sign' && !this.city && Object.keys(CO.STOPS).find((id) => CO.STOPS[id].sign[0] === x && CO.STOPS[id].sign[1] === z);
      if (stop) return { label: 'Read: Borderland Post coach times', coach: stop };
      // the signpost south of the Roadside Waystation: the trail to Thistlewick (world/thistlewick.js TT_TRAIL)
      if (def.interact === 'sign' && !this.city && x === TT_TRAIL.sign[0] && z === TT_TRAIL.sign[1]) return { label: 'Read: the trail to Thistlewick', ttTrail: true };
      if (def.interact === 'viewstone') { const id = this.views.at(x, z); if (id) return { label: this.views.label(id), view: id }; continue; }
      const labels = { bed: 'Sleep', chest: 'Open chest', board: info.guild || info.war ? 'Read' : 'Read the quest board', sign: 'Read sign', ladder: 'Ranked Ladder', forge: 'Use forge', anvil: 'Use anvil', alchemy: 'Use alchemy table', kitchen: 'Cook', campfire: 'Cook at campfire', altar: 'Pray at altar', counter: 'Mind the shop', treasury: 'Open', ledger: 'Read' };
      const what = def.interact === 'bed' && this.rentedBed(info) ? 'Your rented bed · Room ' + (info.room + 1)
        : def.interact === 'sign' && info.premises ? (CAR.biz(this.S).shops[info.premises] ? 'Yours' : CAR.PREMISES[info.premises]?.buy ? 'For sale' : 'To let') : info.label;
      return { label: what ? `${labels[def.interact] || 'Use'}: ${what}` : labels[def.interact] || 'Use', block: { x, y, z, type: def.interact, info } };
    }
    // where the roads leave the map (in a foreign city: the road home)
    if (this.city?.road) { const e = this.city.gen.exitAt(pos.x, pos.z); if (e) return { label: this.city.gen.exitLabelAt(pos.x, pos.z), roadEnd: e }; }
    else if (this.city) { if (this.city.gen.exitAt(pos.x, pos.z)) return { label: this.city.gen.exitLabel, travelHome: true }; }
    else { const edge = TR.edgeAt(PLACES, pos.x, pos.z); if (edge) return { label: `Travel: ${PLACES[edge].name}`, travel: edge }; }
    // the heart of a lair nobody holds (lairEmpty): yours for the walking in, if you are of those who may hold one
    if (!this.city && !this.tomb) for (const lid of Object.keys(LR.LAIRS)) {
      const a = this.lairSpot(lid);
      if (!a || Math.hypot(a.x - pos.x, a.z - pos.z) > 12 || Math.abs(a.y - pos.y) > 6 || !this.lairEmpty(lid) || !LR.canClaim(this.S, lid).ok || this.premisesOwner(`lair_${lid}.held`)) continue; // (a co-op world: not one another player holds)
      return { label: `Make ${LR.LAIRS[lid].name} your lair`, lairEmpty: lid };
    }
    { const id = this.views?.near(pos); if (id) return { label: this.views.label(id), view: id }; } // a view stone within a few steps
    if (compT) return compT;
    // gatherable plants underfoot / ahead
    for (const d of [0.8, 1.5]) {
      const x = Math.floor(pos.x + fx * d), z = Math.floor(pos.z + fz * d);
      for (const y of [Math.floor(pos.y), Math.floor(pos.y) + 1, Math.floor(pos.y) - 1]) {
        const b = this.world.getBlock(x, y, z);
        if (b === B.HERB || b === B.MUSHROOM || b === B.WHEAT) return { label: `Gather ${BLOCKS[b].name}`, gather: { x, y, z, b } };
      }
      for (const y of [Math.floor(pos.y), Math.floor(pos.y) + 1]) {
        const b = this.world.getBlock(x, y, z);
        if ((b === B.IRON_ORE || b === B.MITHRIL_ORE) && CH.invCount(this.S.inv, 'pickaxe')) return { label: `Mine ${BLOCKS[b].name}`, gather: { x, y, z, b } };
        if (b === B.STONE && CH.invCount(this.S.inv, 'pickaxe') && this.canQuarry(x, z)) return { label: 'Quarry stone', gather: { x, y, z, b } };
        if (b === B.ROCKS && this.canQuarry(x, z)) return { label: 'Pick up loose stones', gather: { x, y, z, b } };
        if ((b === B.LOG || b === B.BIRCH_LOG || b === B.DEAD_WOOD) && CH.invCount(this.S.inv, 'woodaxe') && !this.placeAt(x, z)) return { label: 'Chop wood', gather: { x, y, z, b } };
      }
    }
    return null;
  }
  interact() {
    const t = this.lookTarget();
    if (!t) return;
    if (t.dismount) { this.dismount('down'); return; }
    if (t.coopPlayer) { this.ui.openPlayerMenu?.(t.coopPlayer); return; }
    if (t.coopAway) { this.ui.openAwayMenu?.(t.coopAway); return; }
    if (t.coopPouch) { this.coop.death.take(t.coopPouch); return; }
    if (t.lairEmpty) { this.scenes.lairClaim(t.lairEmpty, this.lairEmpty(t.lairEmpty)); return; }
    if (t.wagon) { const cv = this.convoy; if (t.wagon === 'down') cv.alight(); else if (t.wagon === 'up') cv.board(); else cv.decide(); return; }
    if (t.pack) {
      const unaware = this.entities.unaware(t.pack);
      if (!t.pack.mirror && guardianTalk(this, t.pack, { unaware })) return; // a level-90 guardian talks first, and may want to play (game/guardtalk.js)
      this.engagePack(t.pack, { surprise: unaware });
      return;
    }
    if (t.sign) { this.signs.use(t.sign); return; }
    if (t.coach) { this.ui.openCoach({ stop: t.coach }); return; }
    if (t.tt) { this.tt?.use(t); return; }
    if (t.ttTrail) { this.ttTrailMenu(); return; }
    if (t.view) { this.views.use(t.view); return; }
    if (t.tomb) { this.tomb?.use(t.tomb); return; }
    if (t.court) { this.court?.use(t.court); return; }
    if (t.riot) { this.riot?.use(t.riot); return; }
    if (t.clerk) { if (CAR.biz(this.S).shops[t.clerk.shopId]) this.ui.openMenu('career', 'shop:' + t.clerk.shopId); return; }
    if (t.wteamEnt) { this.wteams.talk(t.wteamEnt); return; }
    if (t.ent) {
      if (t.ent.kind === 'comp' && t.ent.teamUp && this.S.npcs[t.ent.compId]) { this.talkTo(this.S.npcs[t.ent.compId], t.ent); return; } // a team out with you (sim/teamup.js)
      if (t.ent.kind === 'comp') { this.ui.openDialogue(this.dialogueFor('companion', { id: t.ent.compId })); return; }
      if (t.ent.kind === 'horse') { if (t.ent.own) this.mount(); else this.lookAtHorse(t.ent.sale); return; }
      const n = this.S.npcs[t.ent.npcId];
      if (t.ent.state === 'sleep') { this.ui.openDialogue(this.dialogueFor('sleeping', { npc: n, ent: t.ent })); return; }
      if (t.ent.flee && MT.askScared(this, n)) return;
      if (t.ent.flee) { this.ui.toast(`${n.name} backs away from you in terror.`); return; }
      if (t.unseen) { this.talkingEnt = null; this.ui.openDialogue(this.dialogueFor('unseen', { npc: n, ent: t.ent })); return; }
      this.talkTo(n, t.ent);
      return;
    }
    if (t.gather) return this.gather(t.gather);
    if (t.block) return this.useBlock(t.block);
    if (t.travel) return this.ui.openTravel(t.travel);
    if (t.roadEnd) return this.roadEnd(t.roadEnd);
    if (t.travelHome && this.city?.estate) return this.ui.choice(`Take the road back to the borderlands? (${EST.travelHours(this.S)} hours)`, [{ label: 'Set out', fn: () => this.leaveEstate() }, { label: 'Stay', fn: () => {} }]);
    if (t.travelHome && this.city?.region === 'holy_north') return this.ui.choice('Ride back down the coast road to Elmsport? (two days)', [{ label: 'Set out', fn: () => this.leaveNorth() }, { label: 'Stay', fn: () => {} }]);
    if (t.travelHome) return this.ui.openAbroad('home');
  }
  talkTo(n, ent) {
    if (['rimuru','frieren','trap_trick','rudeus','hellsing','gojo','sukuna'].includes(n.id) && this.coop?.online) {
      return this.coop[n.id].talk(ent, () => this.openNpcTalk(this.S.npcs[n.id], ent));
    }
    this.openNpcTalk(n, ent);
  }
  openNpcTalk(n, ent) {
    if (ent) ent.talking = true;
    this.talkingEnt = ent;
    if (!n.met) { n.met = true; }
    this.nazSoundTalk(n);
    this.ui.openDialogue(this.dialogueFor('npc', { npc: n, ent }));
  }
  endTalk() { this.coop?.frieren?.end(); this.coop?.rimuru?.end(); this.coop?.trap_trick?.end(); this.coop?.rudeus?.end(); this.coop?.hellsing?.end(); this.coop?.gojo?.end(); this.coop?.sukuna?.end(); if (this.talkingEnt) { this.talkingEnt.talking = false; this.talkingEnt = null; } }
  // A conversation that turns into something done together (game/convo.js option `scene`, game/scenes.js s_talk_*):
  // the talk window closes and the scene plays where you stand. Returns why it cannot happen now, or null.
  talkScene(id, n) {
    const why = this.scenes?.talkWhy(id, n);
    if (why) return `Not now: ${why}.`;
    this.ui.close(true); this.endTalk();
    if (this.mode === 'dialogue') this.mode = 'explore';
    return this.scenes.startTalk(id, n) ? null : 'Not now.';
  }
  // Bare rock (a cliff face, a cave wall) can be quarried for building stone with a pickaxe, out in the wild: not
  // in a town or a city, not from a building's walls, never inside the Tomb.
  canQuarry(x, z) { return !this.tomb && !this.city && !this.placeAt(x, z) && !this.buildingAt(x, z); }
  gather(g) {
    const S = this.S;
    const b = g.b;
    const isOre = b === B.IRON_ORE || b === B.MITHRIL_ORE, isRock = b === B.STONE || b === B.ROCKS;
    const isWood = b === B.LOG || b === B.BIRCH_LOG || b === B.DEAD_WOOD;
    const place = this.placeAt(g.x, g.z);
    if (b === B.WHEAT && place) {
      // stealing crops
      if (!this.crime('theft', place, null, 'took crops from a field', 5)) { /* not seen */ }
    }
    // a tree comes down whole, crown and all (world.js fellTree): a wood for every six blocks of it, ten minutes each.
    // It grows back an hour after it is down (not an hour after the first stroke).
    const logs = isWood ? this.world.fellTree(g.x, g.y, g.z, S.t) : 0;
    // quarried rock: two stone a block, a quarter of an hour; loose stones on the ground: one, picked up by hand
    const base = isWood ? Math.max(1, Math.min(12, Math.ceil(logs / 6))) : b === B.STONE ? 2 : 1;
    const mins = isOre ? 20 : b === B.STONE ? 15 : isWood ? 10 * base : 2;
    if (logs) this.world.regrow[this.world.regrow.length - 1].t += mins * 60;
    this.advanceTime(mins * 60);
    playAction(this.player.model, 'work', 0.8);
    const drop = BLOCKS[b].drop;
    let n = base;
    const skill = isOre || isRock ? 'mining' : isWood ? 'woodcutting' : 'herbalism';
    const race = RACES[S.player.race];
    const lvl = (S.player.skills[skill] || 0) * (race.craft?.[skill] || 1);
    if (Math.random() < lvl / 120) n++;
    if (b === B.HERB && (CH.levelsAs(S.player, 'ranger') || CH.levelsAs(S.player, 'druid'))) n++;
    CH.invAdd(S.inv, drop, n);
    CH.raiseSkill(S.player, skill, isOre ? 2 : 1);
    if (!isRock) CH.addDeed(S.player, isOre ? 'ore' : 'herbs', n);
    if (!isWood) this.world.setBlock(g.x, g.y, g.z, isOre ? B.STONE : 0);
    this.sfx(isOre || isRock ? 'mine' : isWood ? 'chop' : 'gather');
    this.ui.toast(`+${n} ${ITEMS[drop]?.name}`);
  }
  // Felled trees whose hour is up grow back (world.js growBack), once a second, but not onto anyone: you, your
  // companions, people, monsters, horses.
  growTrees(dt) {
    if ((this.growT = (this.growT ?? 1) - dt) > 0 || !this.S) return;
    this.growT = 1;
    const W = this.world, busy = new Set();
    for (const p of [this.player.body.pos, ...this.entities.list.map((e) => e.body.pos)]) {
      const x = Math.floor(p.x), z = Math.floor(p.z);
      for (let y = Math.floor(p.y); y <= Math.floor(p.y + 1.9); y++) busy.add(x + z * W.X + y * W.X * W.Z);
    }
    W.growBack(this.S.t, (gi) => busy.has(gi));
  }
  useBlock(blk) {
    const S = this.S;
    const t = blk.type, info = blk.info || {};
    if (t === 'sealed') return this.tombDoor();
    if (t === 'board' && info.guild) { this.ui.openMenu('guild', 'rooms'); return; }
    if (t === 'board' && info.war) { this.ui.openWarOrders(info.war); return; }
    if (t === 'board') { this.ui.openBoard(); return; }
    if (t === 'sign' && info.premises) { this.ui.message(CAR.biz(S).shops[info.premises] ? 'Yours' : CAR.PREMISES[info.premises].buy ? 'For sale' : 'To let', this.premisesSign(info.premises)); return; }
    if (t === 'sign' && info.room) { this.ui.message(GB.UPGRADES[info.room].name, this.roomSign(info.room)); return; }
    if (t === 'sign' && info.lot != null) { this.ui.openLand(info.lot); return; }
    if (t === 'sign') { this.ui.message(info.label || 'Signpost', info.text || 'The writing has worn away.'); return; }
    // the ladder on an arena's sand (world plans' meta.arena.ladder): the Ranked Ladder at any hour, and nothing else
    if (t === 'ladder') { this.ui.openArena(info.arena || this.world.plan.meta.arena?.id || 'arwintar', null, 'ranked', { only: true }); return; }
    if (t === 'counter') {
      if (CAR.biz(S).shops[info.shop]) this.ui.openMenu('career', 'shop:' + info.shop);
      else this.ui.toast('This is not yours.');
      return;
    }
    if (t === 'treasury' || t === 'ledger') { this.ui.openMenu('guild', t === 'treasury' ? 'treasury' : 'rooms'); return; }
    if (t === 'bed') return this.useBed(blk, info);
    if (t === 'chest') return this.openChest(blk, info);
    if (t === 'altar') { this.ui.openDialogue(this.dialogueFor('altar', { at: { x: blk.x, y: blk.y, z: blk.z } })); return; }
    if (['forge', 'anvil', 'alchemy', 'kitchen', 'campfire'].includes(t)) { this.ui.openCraft(t); return; }
  }
  // The sign on premises you could rent or buy (world/structures.js ownedPlan), and on the guild's unbuilt rooms.
  premisesSign(pid) {
    const P = CAR.PREMISES[pid], B = CAR.biz(this.S);
    if (B.shops[pid]) return `${P.name}. Yours.`;
    const who = { erantel: 'the mayor at the city hall', carne: 'the village chief', waystation: 'the keeper of the waystation' }[P.place];
    return `${P.buy ? `For sale: ${P.name.toLowerCase()}, ${fmtCoins(P.buy)}` : `To let: ${P.name.toLowerCase()}, ${fmtCoins(P.rent)} a day`}, room for ${P.slots} kinds of goods. Ask ${who}.${B.licence ? '' : ' You will need a trading licence from the city hall first.'}`;
  }
  roomSign(id) {
    const U = GB.UPGRADES[id], S = this.S;
    if (S.guild?.rooms?.[id] && S.guild.unpaid) return `The ${U.name.toLowerCase()} stand${id === 'workshop' ? '' : 's'} dark and empty: the guild could not pay the upkeep. Pay it and the people come back.`;
    return `Bricked up. ${U.desc} Build it from the Guild menu: ${fmtCoins(U.cost)}, then ${U.upkeep}c a day (character level ${U.lvl}).`;
  }
  // The building at a spot. Close-packed houses' boxes overlap by their eaves, so the one whose walls you are
  // inside comes first (a bed by your wall is yours, not the neighbour's whose eaves hang over it); then the
  // eaves and walls themselves.
  buildingAt(x, z) {
    let edge = null;
    for (const [id, b] of Object.entries(this.world.plan.buildings)) {
      const bb = b.bbox;
      if (x < bb[0] || x > bb[3] || z < bb[2] || z > bb[5]) continue;
      if (x > bb[0] && x < bb[3] && z > bb[2] && z < bb[5]) return id;
      edge ||= id;
    }
    return edge;
  }
  rentedBed(info) {
    const r = this.S.room;
    return !!r && this.S.t < r.until && info?.room != null && info.building === r.building && (r.room == null || r.room === info.room);
  }
  nearRentedBed() {
    if (!this.S.room || this.city || this.tomb) return false;
    const { x, y, z } = this.player.body.pos;
    const plan = this.world.plan;
    return plan.buildings[this.S.room.building]?.rooms?.some(({ bed }, room) =>
      this.rentedBed({ building: this.S.room.building, room }) && Math.abs(y - bed.y) < 2 &&
      Math.hypot(x - bed.x - 0.5, z - bed.z - 0.5) <= 2) || false;
  }
  useBed(blk, info) {
    const S = this.S;
    const bid = info.building || this.buildingAt(blk.x, blk.z);
    const b = bid && this.world.plan.buildings[bid];
    let allowed = false, why = '';
    // (a co-op world: a bed of yours, or a room you paid for, is a full rest at once; anyone else's, you sleep in it
    // as the clock runs: ui openRest)
    if (!bid) allowed = true;
    else if (S.house === bid || (S.guild && S.guild.base === bid) || this.city?.estate || this.coopBase() === bid) allowed = true;
    else if (b.kind === 'inn') {
      if (this.rentedBed({ ...info, building: bid })) allowed = true;
      else if (S.room?.building === bid && S.t < S.room.until) {
        const bed = b.rooms[S.room.room]?.bed;
        why = `Your rental is Room ${S.room.room + 1} at the back${bed ? ' (' + bed.x + ', ' + bed.z + ')' : ''}. This is ${info.room == null ? "the innkeeper's bed" : 'Room ' + (info.room + 1)}.`;
      } else if (info.room == null) why = "This is the innkeeper's own bed, not one of the rooms.";
      else why = 'This bed belongs to the inn. Rent a room from the innkeeper first.';
    } else why = 'This is someone else\'s bed.';
    if (!allowed) {
      this.ui.choice(why, [{ label: 'Sleep anyway (trespassing)', fn: () => { this.crime('trespass', this.placeAt() || 'erantel', null, 'slept in someone\'s bed', 10); this.ui.openRest(true, { own: false }); } }, { label: 'Leave it', fn: () => {} }]);
      return;
    }
    this.ui.openRest(true, { own: true });
  }
  openChest(blk, info) {
    const S = this.S;
    if (this.city?.estate) HG.claimLand(S, true);
    const key = `${this.city ? (this.city.estate ? HG.landKey(S) : this.city.region) + ':' : ''}${blk.x},${blk.y},${blk.z}`;
    const bid = info.building || this.buildingAt(blk.x, blk.z);
    const mine = this.city?.estate || (bid && (S.house === bid || S.guild?.base === bid || this.coopBase() === bid || (S.room && S.room.building === bid && info.room === S.room.room)));
    S.chests ||= {};
    if (info.store && S.estate) { this.sfx('chest'); return this.ui.openChest(S.estate.store, { owned: false, owner: null, bid, mine: true, key: EST.STORE_KEY, store: true }); } // the land's store
    // a sealed chest in the wild (data/treasure.js) stays shut until its seal breaks
    const seal = WORLD_CHEST[info.loot]?.seal;
    // World Savior's coffer stays shut while the club is in it, even in a save that opened it under the old rules
    const coffer = WORLD_CHEST[info.loot]?.id === 'katze_coffer' && !!S.chests[key]?.items?.some((it) => it.id === 'world_savior');
    if (seal && (!S.chests[key] || coffer)) {
      const st = TRE.sealState(S, seal, SOC.rankIndex);
      if (!st.open) { if (WORLD_CHEST[info.loot].id === 'katze_coffer') return this.saviorCoffer(); this.ui.toast(`Sealed. ${st.hint || ''}`, 5000); return; }
    }
    if (!S.chests[key]) {
      // fill with a little loot once
      const rng = new RNG(blk.x * 31 + blk.z * 17 + blk.y);
      const kind = bid && this.world.plan.buildings[bid]?.kind;
      const L = CHEST_LOOT[info.loot] || (bid ? (this.chestOwner(bid) && TRE.BUILDING_LOOT[kind]) || CHEST_LOOT.home : CHEST_LOOT.wild);
      const items = [];
      if (!mine) {
        // (never a second of a piece of the story's own gear that someone already has: a chest filled again)
        for (const id of L.always || []) if (ITEMS[id] && !(ITEMS[id].canon && S.canonGot?.[id])) items.push({ id, n: 1 });
        for (let i = 0; i < rng.int(L.n[0], L.n[1]); i++) { const id = rng.pick(L.pool); if (ITEMS[id]) { const ex = items.find((x) => x.id === id && ITEMS[id].stack); if (ex) ex.n++; else items.push({ id, n: 1 }); } }
      }
      S.chests[key] = { items, coin: mine ? 0 : rng.int(L.coin[0], L.coin[1]) };
      // Most people lock what they keep; shops and halls nearly always. Bandit and crypt hoards are locked too.
      // (Chests opened in older saves stay as they were: unlocked.)
      const lock = chestLock(mine ? null : bid && this.world.plan.buildings[bid]?.kind, info.loot, !!this.chestOwner(bid), rng);
      if (lock) S.chests[key].lock = lock;
    }
    const chest = S.chests[key], owner = mine ? null : this.chestOwner(bid);
    // (one that stands in the lair you hold is yours to keep things in, once it has been opened)
    const o = { owned: !!owner, owner, bid, mine: mine || (!this.city && HG.lairChest(S, info.loot)), key, rented: !!(S.room && S.room.building === bid && S.house !== bid && S.guild?.base !== bid) || (!!bid && this.coopBase() === bid && S.house !== bid) };
    if (bid && bid === S.house) o.people = true; // (where your people put what they make: ui.openChest)
    // one you split forcing it, once you have taken what came through (smashChest)
    if (chest.smashed && !chest.items.length && !(chest.coin > 0)) { this.dropChest(key); this.ui.toast('Only splinters are left of it.', 3000); return; }
    this.sfx('chest');
    if (chest.lock && !mine) {
      const cache = WORLD_CHEST[info.loot];
      if (!this.city && !bid && !owner && cache && key === wildChestKey(cache)) o.cache = cache;
      return this.ui.openLock(chest, o);
    }
    this.ui.openChest(chest, o);
  }
  frierenCanOpen(chest, o, c) {
    const S = this.S;
    return !!(o.cache && !o.owned && !o.mine && !S.coop && c?.id === 'frieren' &&
      S.companions.frieren === c && S.party.includes(c.id) && c.hp > 0 && !c.waitAt && !c.caravan &&
      S.chests[o.key] === chest && o.key === wildChestKey(o.cache) && guestCacheAvailable(S, o.cache));
  }
  // Your hands at a lock: the Lockpicking skill, Dexterity, and the thieving classes.
  thiefish(c = this.S.player) { return CH.thiefLevels(c) > 0; }
  lockChance(grade, c = this.S.player) { return lockChance(grade, c.skills?.lockpicking || 0, CH.effAttrs(c).dex, this.thiefish(c)); }
  forceChance(grade, c = this.S.player) { return forceChance(grade, CH.effAttrs(c).str); }
  // Who in the party is at the lock (c): you, or a teammate. A teammate gets CHEST_TRIES tries at a chest, picking and
  // forcing together, and then gives up on it; you never do. A beast, a monster or a made thing has no hands for a
  // pick, but it can still put its weight to the chest.
  lockTriesLeft(chest, c = this.S.player) { return c.isPlayer ? Infinity : Math.max(0, CHEST_TRIES - (chest.tries?.[c.id] || 0)); }
  canPick(c = this.S.player) { return !CH.noHands(c) && (!!c.isPlayer || !(c.form || c.monster || c.beast)); } // a dragon or a magical beast has no hands for one
  // One try spent: a teammate's tries are counted on the chest (so they stay spent in the save); the note when the
  // last one goes.
  spendLockTry(chest, c) {
    if (c.isPlayer) return '';
    chest.tries = { ...(chest.tries || {}), [c.id]: (chest.tries?.[c.id] || 0) + 1 };
    return this.lockTriesLeft(chest, c) ? '' : ` That was ${c.name.split(' ')[0]}'s last try: they give up on it.`;
  }
  // One try at a locked chest with a lockpick: a minute's work. It opens, or the pick slips (and may snap).
  // Picking someone's lock is theft in the act: anyone who notices you at it (the crime senses) raises the cry.
  pickLock(chest, o, c = this.S.player) {
    const S = this.S, you = !!c.isPlayer, who = you ? 'Your' : `${c.name}'s`;
    if (this.frierenCanOpen(chest, o, c)) {
      chest.lock = 0;
      this.sfx('chest');
      return { open: true, text: 'Frieren taps the lock. It clicks open.' };
    }
    if (!this.lockTriesLeft(chest, c)) return { open: false, text: `${c.name} has given up on this lock.` };
    if (!this.canPick(c)) return { open: false, text: `${c.name} has no hands for a pick.` };
    if (!CH.invCount(S.inv, 'lockpick')) return { open: false, text: 'You have no lockpicks.' };
    const ch = this.lockChance(chest.lock, c);
    this.advanceTime(60);
    if (chest.lootedBy === 'frieren') return { open: true, text: 'Frieren reached the chest first.' };
    if (o.owned && !chest.tried) { chest.tried = true; this.crime('theft', this.placeAt() || o.owner.place, o.owner, 'picked the lock on their chest', 10, { quiet: true }); }
    const quit = this.spendLockTry(chest, c);
    // what was learned: after your own line, or in brackets on a teammate's
    const said = (line, up) => (you ? `${line}.${up ? ` Lockpicking ${Math.floor(c.skills.lockpicking)}.` : ''}` : `${line}${up ? ` (Lockpicking ${Math.floor(c.skills.lockpicking)})` : ''}.`);
    if (Math.random() < ch) {
      const grade = chest.lock;
      chest.lock = 0;
      const up = CH.raiseSkill(c, 'lockpicking', 1 + grade);
      this.sfx('chest');
      // the party's first lock of its grade (rpg/milestones.js): the XP to whoever beat it
      const first = grade > 0 && MS.claim(S, 'lock', grade) ? this.firstXP(MS.lockW(grade), `First grade-${grade} lock ${you ? 'you have' : `${c.name} has`} picked`, [c]) : 0;
      return { open: true, text: `${said(you ? 'The lock gives' : `${c.name} gets the lock open`, up)}${first ? ` (+${first} XP${you ? '' : ` to ${c.name}`}: the first lock this hard)` : ''}` };
    }
    const up = CH.raiseSkill(c, 'lockpicking', 1);
    const snap = Math.random() < (this.thiefish(c) ? 0.35 : 0.5);
    if (snap) CH.invRemove(S.inv, 'lockpick', 1);
    return { open: false, text: `${said(`${who} pick ${snap ? 'snaps in the lock' : 'slips'}`, up)}${quit}` };
  }
  // Or break it: two minutes of prying and hammering that anyone near enough hears (a loud crime when it is
  // someone's), and the lock is ruined for good.
  // Each try can split the chest instead, likelier every time (breakChance), whoever's hands it was in.
  forceOdds(chest, c = this.S.player) { return forceOdds(chest.lock, CH.effAttrs(c).str, chest.forceTries || 0); }
  forceLock(chest, o, c = this.S.player) {
    if (!this.lockTriesLeft(chest, c)) return { open: false, text: `${c.name} has given up on this lock.` };
    const odds = this.forceOdds(chest, c);
    this.advanceTime(120);
    if (chest.lootedBy === 'frieren') return { open: true, text: 'Frieren reached the chest first.' };
    this.sfx('hit');
    if (o.owned && !chest.forced) { chest.forced = true; chest.tried = true; this.crime('theft', this.placeAt() || o.owner.place, o.owner, 'broke open their chest', 25, { loud: true }); }
    chest.forceTries = (chest.forceTries || 0) + 1;
    const quit = this.spendLockTry(chest, c);
    const r = Math.random();
    if (r < odds.open) { chest.lock = 0; chest.broken = true; return { open: true, text: c.isPlayer ? 'The hasp tears free.' : `${c.name} tears the hasp free.` }; }
    if (r < odds.open + odds.smash) return this.smashChest(chest, o);
    return { open: false, text: `The lock holds, but the wood round it has started to split.${quit}` };
  }
  // The chest splits under the prying and what is in it goes with it: bottles burst, cloth and paper tear, blades
  // snap. A World Item comes through whole (nothing short of another World Item harms one), and coin spills out
  // among the splinters. A chest left with nothing in it is gone.
  smashChest(chest, o) {
    const lost = chest.items.filter((it) => !ITEMS[it.id]?.worldItem), kept = chest.items.filter((it) => ITEMS[it.id]?.worldItem);
    chest.items = kept; chest.lock = 0; chest.broken = true; chest.smashed = true;
    const names = (l) => l.map((it) => `${ITEMS[it.id]?.name || it.id}${it.n > 1 ? ' ×' + it.n : ''}`);
    const gone = names(lost), left = kept.length > 0 || chest.coin > 0;
    if (!left) this.dropChest(o.key);
    const text = `The chest splits apart${gone.length ? ` and takes what was in it: ${gone.slice(0, 3).join(', ')}${gone.length > 3 ? ` and ${gone.length - 3} more` : ''}` : ''}.`
      + (kept.length ? ` ${names(kept).join(', ')} come${kept.length > 1 ? '' : 's'} through whole.` : '')
      + (chest.coin > 0 ? ' Coin spills out among the splinters.' : '');
    return { open: left, smashed: true, lost, text };
  }
  // A smashed chest's wreck, once there is nothing in it, is gone from the ground for good in the borderlands (they
  // keep your changes to the world); a city's streets are drawn afresh, so there the splinters stay.
  // A world started over from Day 1 (game/coopvote.js, a fresh start): the chests opened since are shut and full
  // again, filled as they were the first time (the same roll, by where they stand). Kept as they are: a chest with
  // anything in it that is not a cache in the wild (it may be someone's own store: a house's, a guild's, a lair's, a
  // room's), and a cache in the wild that held a one-of-a-kind piece (a World Item, a World weapon, a piece of the
  // story's own gear), which is in someone's pack and is not made twice. chests: S.chests; returns the new one.
  freshChests(chests) {
    const out = {}, wild = new Map([...TRE.WORLD_CHESTS, ...LAND_CHEST_LIST].map((c) => [wildChestKey(c), c]));
    const unique = (id) => !!((ITEMS[id]?.canon && !['book', 'scroll'].includes(ITEMS[id].type)) || ITEMS[id]?.rarity === 'world'); // (the story's spells are written down more than once)
    for (const [key, ch] of Object.entries(chests || {})) {
      const c = wild.get(key);
      if (c) { if (c.always.some(unique)) out[key] = ch; continue; }
      const empty = !(ch?.items || []).length && !(ch?.coin > 0);
      if (!empty) out[key] = ch;
    }
    return out;
  }
  dropChest(key) {
    if (this.city || !/^\d+,\d+,\d+$/.test(key || '')) return;
    const [x, y, z] = key.split(',').map(Number);
    if (this.world.getBlock(x, y, z) === B.CHEST) this.world.setBlock(x, y, z, B.AIR);
  }
  chestOwner(bid) {
    if (!bid) return null;
    return Object.values(this.S.npcs).find((n) => n.home === bid && n.alive) || null;
  }

  // ------------------------------------------------------------------ crime & law
  // Returns true if witnessed.
  // o.victimSaw: the victim caught you in the act and raised the cry, so it counts as witnessed even with nobody else about.
  // o.loud: a noisy crime (breaking a lock) is heard like violence.
  // o.quiet: a killing nobody could hear (in someone's sleep). Quiet crimes are seen only by those who notice
  // them happen (entities.seesCrime: who faces you, how near, the dark, your stealth); violence by anyone in sight.
  crime(kind, place, victim, desc, bountyAmt, o = {}) {
    const S = this.S;
    const pos = this.player.body.pos, at = place || this.placeAt() || 'erantel';
    const loud = o.loud || ((kind === 'murder' || kind === 'assault') && !o.quiet), r = loud ? 20 : 11;
    const w = this.entities.witnesses(pos.x, pos.y, pos.z, r, victim?.id || o.except).filter((e) => !S.npcs[e.npcId]?.inParty && this.entities.seesCrime(e, pos, r, loud));
    CH.addKarma(S.player, kind === 'murder' ? -60 : kind === 'assault' ? -15 : -5);
    S.stats.crimes++;
    const caught = !!(o.victimSaw && victim?.alive);
    HU.hunterCrime(this, kind, victim, w.length > 0 || caught); // (what Hellsing makes of it, if he saw it or hears of it)
    if (!w.length && !victim) return false;
    if (!w.length && !caught && victim && victim.alive) { remember(victim, dayOf(S.t), `You ${desc}`, { aff: -40, trust: -40, fear: 20 }); MT.soured(this, [victim]); }
    if (!w.length && !caught) return false;
    for (const e of w) { const n = S.npcs[e.npcId]; if (n) remember(n, dayOf(S.t), `Saw you: ${desc}`, { aff: -20, trust: -25 }); }
    if (victim && victim.alive) remember(victim, dayOf(S.t), `You ${desc}`, { aff: -40, trust: -50, fear: 15 });
    MT.soured(this, [victim, ...w.map((e) => S.npcs[e.npcId])]);
    // no watch, no law (rpg/law.js): it is on your conscience, and in the memory of whoever saw it; nothing more
    if (!LAW.lawful(at)) { this.ui.toast('You were seen. There are no guards here to answer to, but people will remember.', 4000); return true; }
    CH.addDeed(S.player, 'crimes', 1);
    this.addBounty(at, bountyAmt, desc);
    const saw = new Set(w);
    if (caught) { const ve = this.entities.npc.get(victim.id); if (ve) saw.add(ve); }
    this.entities.raiseCry?.(pos, saw);
    S.crimes.push({ t: S.t, kind, place: at, desc, witnesses: w.length + (caught ? 1 : 0) });
    this.ui.toast(`Witnessed! Bounty in ${this.placeLabel(at)}: ${fmtCoins(S.bounty[at])}`, 4000);
    this.factionRep(this.factionOf(at), -Math.ceil(bountyAmt / 20));
    return true;
  }
  addBounty(place, amt, why) { const S = this.S; if (!LAW.lawful(place)) return; S.bounty[place] = (S.bounty[place] || 0) + amt; if (why) this.journal(`Crime: ${why} (${this.placeLabel(place)}).`); }

  // ------------------------------------------------------------------ economy
  priceMods(npc) {
    const S = this.S;
    let m = 1;
    const cha = CH.effAttrs(S.player).cha;
    m -= (cha - 10) * 0.015;
    if (npc) m -= (npc.aff || 0) * 0.002;
    // seen for a monster: the wary charge more, and the few who are kind to monsters charge less (sim/monsterview.js)
    if (npc) m += MV.priceFactor(this.monsterReaction(npc).react, this.acceptance()) - 1;
    else if (this.acceptance() === 'shunned' && this.exposed() > 0.3) m += 0.5;
    if (npc?.discount) m -= npc.discount;
    m -= PER.haggle(this.partyChars()); // a thrifty companion haggles for you
    // a title earns respect (and better prices) in its own realm
    if (S.title && npc && ['erantel', 'carne', 'hollin', 'waystation'].includes(npc.place) && S.title.realm === CAR.realmNow(S)) m -= 0.03 * CAR.TITLES[S.title.id].rank;
    return clamp(m, 0.6, 2);
  }
  buyPrice(id, npc, place) {
    const it = ITEMS[id];
    const f = SOC.priceFactor(this.S, place || npc?.place || 'erantel', SOC.categoryOf(it));
    return Math.max(1, Math.round(it.value * f * this.priceMods(npc) * DF.buyK(this.S))); // (and the world's difficulty: rpg/difficulty.js)
  }
  sellPrice(id, npc, place, shop) {
    const it = ITEMS[id];
    if (this.mineAlone(id)) return 0;
    if (it.gone && shop === SOC.SHOPS.magic) return it.value; // (their whole price back: data/items.js GONE)
    const f = SOC.priceFactor(this.S, place || npc?.place || 'erantel', SOC.categoryOf(it));
    const fence = shop?.fence ? 0.5 : 1;
    return Math.max(0, Math.floor(it.value * 0.4 * f * fence * DF.sellK(this.S) / this.priceMods(npc)));
  }
  // What only you can use, as one of the guests (sim/asguest.js): nobody buys it, and you would not get another.
  mineAlone(id) { return !!ITEMS[id]?.only && ITEMS[id].only === this.S?.player?.guest; }
  // What a shop has out: its everyday stock and the better pieces it brings out for your guild rank (data/treasure.js).
  shopItems(shopId) {
    const base = SOC.SHOPS[shopId]?.items || [], r = SOC.rankIndex(this.S.rank);
    const more = (TRE.SHOP_RANKS[shopId] || []).filter(([rk]) => r >= SOC.rankIndex(rk)).flatMap(([, ids]) => ids);
    const books = TRE.spellStock(shopId, r, SOC.rankIndex, dayOf(this.S.t)); // this week's spellbooks, scrolls, manuals
    const sets = OVERHAUL ? setStock(shopId, dayOf(this.S.t), (rk) => r >= SOC.rankIndex(rk)) : []; // and this week's armour sets (data/setplace.js)
    return [...new Set([...base, ...more, ...books, ...sets])].filter((id) => ITEMS[id]);
  }
  buy(id, n, npc, shopId) {
    const S = this.S;
    const price = this.buyPrice(id, npc) * n;
    if (S.coin < price) return 'Not enough money.';
    S.coin -= price;
    CH.invAdd(S.inv, id, n);
    SOC.tradeImpact(S, npc?.place || 'erantel', ITEMS[id], n, false);
    if (npc) npc.gold = (npc.gold || 0) + price;
    void shopId;
    this.sfx('coin');
    return null;
  }
  sell(id, n, npc, shop) {
    const S = this.S;
    if (ITEMS[id]?.type === 'quest') return 'You cannot sell that.';
    if (this.mineAlone(id)) return 'It is yours alone: nobody else could use it, and you will not find another.';
    const price = this.sellPrice(id, npc, null, shop) * n;
    if (!CH.invRemove(S.inv, id, n)) return 'You don\'t have that.';
    S.coin += price;
    SOC.tradeImpact(S, npc?.place || 'erantel', ITEMS[id], n, true);
    this.sfx('coin');
    return null;
  }

  // ------------------------------------------------------------------ resting
  rest(hours, sleeping, where = 'bed') {
    const S = this.S;
    let interrupted = false;
    const outdoors = where === 'outdoors';
    if (sleeping) this.sfx('rest');
    this.resting = true;
    const steps = Math.ceil(hours * 6);
    for (let i = 0; i < steps; i++) {
      const slept = this.advanceTime(600, { sleeping, interruptible: true, storyWakes: !S.coop });
      if (this.mode === 'scene') { interrupted = true; break; }
      // something of the story's has begun: you are woken as it does, and asked (game/live.js) (a co-op world's clock
      // does not move while you sleep: nothing comes nearer)
      if (!S.coop && this.storyDue()) { interrupted = true; this.ui.toast('You are woken: something of the story is happening.'); break; }
      if (!slept) { interrupted = true; break; }
      if (outdoors && !this.placeAt() && Math.random() < 0.012) { interrupted = true; this.ui.toast('You are woken by something approaching!'); this.entities.spawnT = 0; break; }
    }
    this.resting = false;
    if (sleeping && !interrupted && hours >= 6) this.fullRest(hours, where === 'bed' || where === 'fortress');
    else if (!interrupted && DF.diffOf(S).heal === 'any' && hours >= 1) for (const c of this.partyChars()) c.injured = 0; // (Easy: any rest mends a wound)
    this.entities.syncT = 0;
    if (!interrupted) this.autosave('rest', true);
    return !interrupted;
  }
  // A night's sleep: full HP, MP and SP, and eight hours of it mends a battle wound (the wound first: it lowers max HP).
  // Less than eight still restores; the wound goes at the turn of the day (daily()) all the same.
  // How long, and whether in a real bed, mends a wound or not by the world's difficulty (rpg/difficulty.js restMends).
  fullRest(hours = 8, bed = true) {
    const S=this.S;
    for (const c of this.partyChars()) { if (c.injured && DF.restMends(S, c, hours, true, bed)) c.injured = 0; CH.restore(c); }
    const p = this.player.body.pos;
    this.slept();
    const here = S.house && this.buildingAt(Math.floor(p.x), Math.floor(p.z)) === S.house ? S.house : this.atLandHome() ? this.landManor().id : null;
    if (here) {
      S.lastHomeDay = dayOf(S.t);
      const sp = S.spouse && S.npcs[S.spouse];
      if (sp && sp.alive && sp.home === here) { sp.aff = Math.min(100, sp.aff + 2); this.ui.toast(`You wake beside ${sp.name}. Well rested.`); this.tryForChild(sp); }
      for (const k of this.children()) if (k.home === here) k.aff = Math.min(100, k.aff + 1);
    }
  }
  sleepTo(until, full, complete) {
    this.sfx('rest');
    this.dozing = !full;
    this.resting = true;
    try {
      this.advanceTime(Math.max(0,until-this.S.t), {sharedSleep:true,sleeping:full});
    } finally {
      this.dozing = this.resting = false;
    }
    const rested = complete && this.S.t >= until;
    const bed = this.sleepBed ?? !!(this.restAtLair?.() || this.nearRentedBed?.());
    this.sleepBed = null;
    if (full && rested) this.fullRest(8, bed);
    else this.slept();
    this.entities.syncT = 0;
    this.ui.toast(rested ? 'You wake after eight hours.' : 'A world event woke you early.');
    this.autosave('rest',true);
  }
  // (a co-op world) Lie down and sleep where there is no bed of yours: on the bare ground, or in someone else's bed.
  // The clock runs on as ever; you recover a little faster than awake (DOZE_RATE) until you get up (move or jump).
  doze(bed = false) {
    if (this.mode !== 'explore' || this.riding || this.aboard) return 'Not now.';
    this.dozing = true;
    this.dozeBed = !!bed; // someone else's bed is a bed all the same (rpg/difficulty.js: Hard mends only in one)
    this.dozeAt = this.S.t; // eight hours of it mend a battle wound (wake())
    this.slept();
    this.ui.toast('You lie down and sleep where you are. Move to get up.', 5000);
    return null;
  }
  // (a co-op world) where your character goes back to sleep, and to be beaten back to, while you are away (game/coopaway.js)
  slept() {
    const p = this.S?.coop && this.player?.body?.pos;
    if (!p) return;
    this.S.coopSlept = { m: this.coop?.mapId?.() ?? 'world', x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2) };
  }
  wake() {
    if (!this.dozing) return;
    this.dozing = false;
    const slept = this.S && this.dozeAt != null ? (this.S.t - this.dozeAt) / HOUR : 0;
    const mended = this.S && this.dozeAt != null && this.partyChars().filter((c) => c.injured && DF.restMends(this.S, c, slept, true, this.dozeBed));
    for (const c of mended || []) c.injured = 0;
    this.dozeAt = null;
    if (this.mode === 'explore') this.ui.toast(mended?.length ? 'You get up. The sleep has mended your wounds.' : 'You get up.', mended?.length ? 3000 : 1500);
  }

  enableRimuru() {
    if(this.S?.npcs && (!this.S.coop || this.coop?.host)) spawnRimuru(this.S);
  }
  enableFrieren() {
    if (this.S?.npcs && (!this.S.coop || this.coop?.host)) spawnFrieren(this.S);
  }
  enableTrapTrick() {
    if (this.S?.npcs && (!this.S.coop || this.coop?.host)) spawnTrapTrick(this.S);
  }
  enableRudeus() {
    if (this.S?.npcs && (!this.S.coop || this.coop?.host) && !isPlayed(this.S, 'rudeus')) { delete this.S.noGreyrat; spawnGreyrat(this.S); }
  }
  enableSorcerer(id) {
    if (this.S?.npcs && (!this.S.coop || this.coop?.host) && ['gojo','sukuna'].includes(id) && !isPlayed(this.S, id)) {
      if (this.S.noSorcerer) this.S.noSorcerer = this.S.noSorcerer.filter((x) => x !== id);
      if (this.S.flags) delete this.S.flags[outFlag(id)];
      spawnSorcerer(this.S,id);
    }
  }
  enableHellsing() {
    if (this.S?.npcs && (!this.S.coop || this.coop?.host) && !isPlayed(this.S, HS_ID)) { delete this.S.noHellsing; if (this.S.flags) delete this.S.flags[HS_OUT]; spawnHellsing(this.S); }
  }
  // ------------------------------------------------------------------ party
  recruit(n, wage = 0, o = {}) { // (o.forced: under the Downfall of Castle and Country, whatever they think of it)
    const S = this.S;
    if (n.lairNPC && S.lair?.lost) return `"I answer to ${S.companions[S.lair.lost.by]?.name || 'someone else'} now."`;
    if (S.party.length >= this.maxParty()) return `Your party is full (${this.maxParty() + 1} including you).`;
    const no = !o.forced && rivalErr(S, n.id); if (no) return no; // Gojo or Sukuna, with the other one on your team already (sim/jujutsu.js)
    const R = n.recruit || { cls: { priest: 'cleric', mage: 'mage', apothecary: 'alchemist', thug: 'thief', adventurer: 'fighter', guard: 'fighter', farmer: 'warrior', smith: 'warrior' }[n.role] || 'fighter', lvl: Math.max(1, n.lvl || 1) };
    if ((['rimuru','frieren','trap_trick','rudeus'].includes(n.id) || n.roamer) && S.coop) {
      if (n.inParty || (!n.traveler && !S.companions[n.id])) return n.name+' is traveling with someone else.';
      n.fellow = this.coop.meKey || this.coop.me()?.key;
    }
    if (n.traveler) {
      if(n.id==='rimuru') delete n.hunt;
      S.companions[n.id]=n.traveler;
      delete n.traveler;
    }
    let c = S.companions[n.id];
    if (!c) {
      c = CH.newCharacter({ id: n.id, name: n.name, race: n.race || 'human', sex: n.sex, look: { ...(n.look || {}) }, cls: R.cls, karma: n.karma || 0 });
      for (let i = 1; i < (R.lvl || 1); i++) { CH.gainXP(c, CH.xpToNext(CH.totalLevel(c))); CH.addClassLevel(c, R.cls); }
      for (const [slot, id] of Object.entries(R.equip || {})) if (ITEMS[id]) c.equip[slot] = id;
      CH.suitSkills(c);
      c.tactic = 'manual';
      CH.restore(c);
      S.companions[n.id] = c;
    }
    CH.lateChoice(c);
    CH.payAttrPoints(c); // (Rudeus and Hellsing: the points of the levels they come with, to spend at once)
    S.party.push(n.id);
    n.inParty = true;
    if (wage) S.hires[n.id] = { wage, since: S.t };
    const e = this.entities.npc.get(n.id); if (e) this.entities.remove(e);
    this.journal(`${n.name} joins your party.`);
    return null;
  }
  dismiss(id, quiet) {
    const S = this.S;
    if (S.companions[id]?.mission) { MIS.giveUp(this, id); return; } // (out on work with you, from the Tomb: it ends here)
    if (S.companions[id]?.thrall) { MIND.free(this, id, 'let'); return; } // (let go of, the dress's hold is over: it comes back through here)
    S.party = S.party.filter((x) => x !== id);
    delete S.hires[id];
    const n = S.npcs[id];
    if (n) { n.inParty = false; }
    if ((['rimuru','frieren','trap_trick','rudeus'].includes(id) || n?.roamer) && n && !n.guildNPC && S.companions[id]) { // (back on their road: sim/roamers.js)
      delete n.fellowBuild;
      delete n.fellow;
      n.traveler=S.companions[id];
      n.traveler.waitAt=null;
      n.until=0;
      if (!this.city && !this.tomb && this.player?.body) {
        n.route.x=Math.floor(this.player.body.pos.x);
        n.route.z=Math.floor(this.player.body.pos.z);
      }
      n.lvl=CH.totalLevel(n.traveler);
      n.suppression=n.traveler.suppression;
      delete S.companions[id];
    }
    if (!quiet) this.journal(`${S.companions[id]?.name || n?.name || id} leaves your party.`);
  }
  // a guild, or a lair (rpg/lair.js), leads one more. In a co-op party (game/coopparty.js) the players with you take
  // their places from it; with another player leading, your room is what they gave you.
  maxParty() {
    const base = (this.S.guild || LR.holds(this.S) || this.S.coopMember ? 4 : 3) + GB.partyBonus(this.S), cp = this.coop?.party; // (coopMember: in another player's guild or lair, game/coopguild.js)
    const hired = this.S.coop ? this.coop?.hire?.placesTaken() || 0 : 0; // characters of players away, hired (game/coophire.js)
    if (!cp?.p) return Math.max(0, base - hired);
    const mine = cp.myComps(); // (a member: the room the leader gave them, and the places the leader still has free)
    return Math.max(0, (mine != null ? mine + cp.free() : base - cp.taken()) - hired);
  }
  // ------------------------------------------------------------------ careers: titles, trade and service
  careerCtx() { return { acceptance: this.acceptance(), exposed: this.exposed(), rank: SOC.rankIndex(this.S.rank), now: this.S.t, standing: this.standing(), undead: !!RACES[this.S.player.race]?.undead }; }
  careersHourly() {
    const S = this.S, r = new RNG((S.t / 3600 | 0) * 7 + 11), rf = () => r.float(0, 1);
    const pet = CAR.resolvePetition(S, S.t, this.careerCtx());
    if (pet) { this.journal(pet, true); this.sfx(S.title && !S.petition ? 'levelup' : 'error'); }
    for (const l of CAR.caravanTick(S, S.t, rf, this.loneLive())) this.journal(l, true);
    // escorts back from a caravan wait at the town where the wagon stopped
    if (!this.city) for (const c of Object.values(S.companions)) if (c.waitAt && c.waitAt.x == null && c.waitAt.town) {
      const P = PLACES[c.waitAt.town] || PLACES.erantel, x = P.x + 2.5, z = P.z + 2.5;
      this.world.getChunk?.(x >> 5, z >> 5);
      c.waitAt = { x, y: this.world.surfaceY(Math.floor(x), Math.floor(z)), z, place: c.waitAt.place };
      this.entities.syncCompanions?.();
    }
  }
  careersDaily(day) {
    const S = this.S, r = new RNG(day * 977 + 3), rf = () => r.float(0, 1);
    const f = CAR.fiefDaily(S, rf);
    for (const l of f.log) this.journal(l, true);
    if (S.title?.fiefs.length) for (const fid of S.title.fiefs) { const fac = CAR.FIEFS[fid].faction; if (S.title.mood > 70) this.factionRep(fac, 0.3); else if (S.title.mood < 25) this.factionRep(fac, -0.5); }
    const chaOf = (id) => (S.companions[id] ? CH.mod(CH.effAttrs(S.companions[id]).cha) : 0);
    for (const l of CAR.shopDaily(S, rf, S.t, { chaOf })) this.journal(l, true);
    for (const l of [...CAR.serviceDaily(S, S.t), ...CAR.levyDaily(S, S.t), ...CAR.cessionDaily(S, S.t)]) this.journal(l, true);
    for (const army of ['kingdom', 'empire']) if (S.flags[army + '.deserter'] && !S.flags[army + '.deserter.known']) {
      S.flags[army + '.deserter.known'] = 1;
      if (army === 'kingdom') this.addBounty('erantel', 300, 'Deserted the Royal Army');
    }
  }
  careersPeriodic() {
    const S = this.S, pos = this.player.body.pos;
    // reporting at the war camp on the Katze Plains: your own army's (rpg/war.js CAMPS), the Kingdom's on the west of
    // the plain and the Empire's on the east
    const near = (side) => this.playerNear(WAR.CAMPS[side].x, WAR.CAMPS[side].z, 70);
    const atCamp = near(S.service?.army === 'empire' ? 'empire' : 'kingdom');
    if (atCamp && S.service?.orders?.camp && !S.service.orders.reported) { S.service.orders.reported = S.t; S.service.lastReport = S.t; this.journal(`You report at the war camp on the Katze Plains. ${S.service.army === 'empire' ? 'The Imperial lines are drawn up in perfect order.' : 'Peasant levies sit around cookfires, most of them holding a spear for the first time.'}`, true); }
    if (near('kingdom') && S.title?.levy?.choice === 'serve' && !S.title.levy.reported) { S.title.levy.reported = S.t; this.journal('You present yourself at the war camp with your retinue, as you promised the Crown.', true); }
    if (this.mode === 'explore') MIS.settle(this); // (work with the Tomb's people whose end was not seen to)
    // military missions: the enemy force shows up when you come close to where it was reported
    for (const q of S.quests) {
      if (!q.spawn || q.state !== 'active' || q.progress >= q.target.n) continue;
      if (Math.hypot(pos.x - q.spawn.x, pos.z - q.spawn.z) > 70) continue;
      if (this.entities.packs.some((p) => p.questId === q.id)) continue;
      const x = q.spawn.x | 0, z = q.spawn.z | 0;
      this.world.getChunk?.(x >> 5, z >> 5);
      const members = q.spawn.members.slice(0, q.target.n - q.progress);
      const g = this.world.groundNear(x, z) || { x, y: this.world.surfaceY(x, z), z };
      this.entities.addPack({ members, home: g, r: 4, wander: false, questId: q.id });
      this.journal(`You find them: ${q.title.toLowerCase()}.`);
    }
  }
  // Timeline events that touch the player's career.
  careerEvent(id, present) {
    const S = this.S;
    if (!S) return;
    let log = [];
    if (id === 'muster') log = CAR.onMuster(S, S.t);
    if (id === 'cession') log = CAR.onCession(S, S.t);
    if (id === 'kingdom_falls' && S.title?.realm === 'kingdom') log.push(`The Re-Estize Kingdom is no more. You are still ${CAR.styledName(S)}, ${CAR.titleName(S)}, but of a kingdom that no longer exists.`);
    if (id === 'massacre') {
      S.flags['kingdom.army.broken'] = 1;
      const s = S.service, at = s?.orders?.reported;
      if (s?.army === 'kingdom') {
        if (at && present && !S.flags['katze.player.died']) { s.veteran = 'katze'; CAR.addMerit(S, 30); log.push('You survived the Katze Plains. The Royal Army no longer exists; what is left of it is sent home. Your service ends with honour.'); }
        else log.push('The Royal Army was annihilated at the Katze Plains. Your service ends.');
        CAR.discharge(S, S.t, 'honour');
      }
      if (s?.army === 'empire') {
        const fought = Object.keys(WAR.record(S).fought).length;
        if (at) { S.coin += 500; CAR.addMerit(S, 20); this.factionRep('empire', 10); s.veteran = 'katze'; log.push(`Your contract with the Empire ends after the battle at Katze, with a bonus of 500c. ${fought ? 'On the day itself you never had to draw your sword.' : 'You never had to draw your sword.'}`); }
        CAR.discharge(S, S.t, 'honour');
      }
      if (S.title?.levy?.choice === 'serve' && S.title.levy.reported) { this.factionRep('crown', 10); log.push('The Crown remembers that you came to Katze in person.'); }
    }
    for (const l of log) this.journal(l, true);
  }
  // ------------------------------------------------------------------ the Great Tomb of Nazarick (rpg/nazarick.js)
  nazarickHourly() {
    const S = this.S, N = NZ.naz(S);
    // Lupusregina keeps an eye on Carne Village for the Tomb's servants and suppliers
    const lup = S.npcs.lupusregina;
    if (lup && lup.alive && lup.away === NZ.friendly(S)) this.npcSet('lupusregina', { away: !NZ.friendly(S), place: 'carne' });
    if (S.abroad || !this.player) return;
    if (TRY.hunted(S)) { TRY.releaseCheck(S, S.t); TRY.sebasHour(S, S.t, this.sebasHere()); } // the Tomb's last answer (rpg/treasury.js)
    const pos = this.player.body.pos;
    // the resistance's scouting: night hours near (not too near) the Tomb
    const dn = Math.hypot(pos.x - PLACES.nazarick.x, pos.z - PLACES.nazarick.z);
    const r = NZ.scoutHour(S, dn, isNight(hourOf(S.t)), Math.random);
    if (r) {
      const q = NZ.activeOrder(S, 'enemy');
      if (q && q.progress >= q.target.n) this.journal('You have seen enough of the tomb: its walls, its lights, the things that fly over it at night. Take it back to Father Anselm.', true);
      if (r === 'seen') N.huntDue = true;
    }
    void N;
  }
  // Lupusregina's orders to sound out a place (rpg/nazarick.js soundOrder): a conversation begun there with one of
  // the people you find counts, each person once; not her, nor the Tomb's own, nor whoever travels with you.
  nazSoundTalk(n) {
    const S = this.S, pos = this.player?.body?.pos;
    if (!S || !pos || !n || n.alive === false || n.id === 'lupusregina' || n.inParty || S.companions?.[n.id] || NZ_FOLK_IDS.has(n.id)) return;
    for (const q of S.quests || []) if (q.state === 'active' && q.kind === 'sound' && q.progress < q.target.n && !q.target.met?.includes(n.id)) {
      const A = FLAG_AREAS[q.target.place], P = PLACES[q.target.place];
      const here = A ? Math.hypot(pos.x - A[0], pos.z - A[1]) < A[2] : P && Math.hypot(pos.x - P.x, pos.z - P.z) < 60;
      if (!here) continue;
      (q.target.met ||= []).push(n.id);
      q.progress = q.target.met.length;
      const where = q.title.replace(/^Sound out /, '');
      if (q.progress >= q.target.n) this.journal(`You have sounded out ${where}: ${q.target.met.map((id) => S.npcs[id]?.name || id).join(', ')}. Report to Lupusregina in Carne Village.`, true);
      else this.ui.toast?.(`${n.name} sounded out for the Tomb (${q.progress}/${q.target.n} in ${where}).`, 4000);
    }
  }
  nazarickDaily(day) {
    const S = this.S, r = new RNG(day * 331 + 9);
    if (NZ.heatDaily(S, () => r.float(0, 1), !!S.abroad) === 'hunt') this.journal('For a day now you have had the feeling of being watched, even indoors.');
    loanDue(this); // a piece borrowed from the Treasury's Hall of Arms, not brought back in time (game/floor.js)
  }
  nazarickPeriodic() {
    const S = this.S, N = NZ.naz(S);
    // the fallen raised (rpg/nazarick.js fallen): the Tomb's own business, but you feel it
    for (const id of NZ.raised(S, S.t)) {
      // one of the Tomb's own household killed by an intruder (rpg/invasion.js slain): back at their post, quietly
      if (N.fallen[id]?.minor) continue;
      const name = FOLK[id]?.name || MONSTERS[id]?.name || id;
      const rec = S.npcs[id]; // (one of them out in the world, Lupusregina at Carne: back at her post too)
      if (rec && rec.alive === false) { rec.alive = true; delete rec.deathCause; delete rec.deathT; this.setFlag('dead.' + id, 0); }
      this.chronicle(`Ainz Ooal Gown raises ${name} from the dead, in the Great Tomb of Nazarick.`, 'nazarick', { spoiler: true });
      this.journal(`For a moment the air smells of blood and cold stone, and you are sure, without knowing how, that ${name} is walking again.`, true);
    }
    // the one the Sorcerer King protects, killed by your hand (wardKilled): raised again, and home
    for (const [id, w] of Object.entries(N.wards || {})) {
      if (S.t < w.back) continue;
      delete N.wards[id];
      const n = S.npcs[id];
      if (n && n.alive !== false || !n && !S.flags[id + '.dead']) continue;
      if (n) { n.alive = true; delete n.deathCause; delete n.deathT; }
      this.setFlag('dead.' + id, 0); this.setFlag(id + '.dead', 0);
      if (id === 'hamsuke') {
        this.chronicle('The Sorcerer King raises Hamsuke from the dead. By evening the great beast is at Momon\'s side again in E-Rantel, as if nothing had happened.', 'erantel', { seen: true });
        this.rumor('raised_hamsuke', 'Momon\'s great beast was killed, they say, and now it is back, walking the streets beside him. The Sorcerer King brought it back.', 'erantel');
        this.journal('Hamsuke is alive again. The Sorcerer King has raised her.', true);
        continue;
      }
      const [they, them] = n.sex === 'f' ? ['She is', 'her'] : n.sex === 'm' ? ['He is', 'him'] : ['They are', 'them'];
      this.chronicle(`The Sorcerer King raises ${n.name} from the dead. ${they} back in ${this.placeLabel(n.place)} by evening, whole, and nobody there will say a word about it to strangers.`, n.place, { seen: true });
      this.rumor('raised_' + id, `${n.name} of ${this.placeLabel(n.place)} was dead, and now is not. They say the Sorcerer King himself brought ${them} back.`, n.place);
      this.journal(`${n.name} is alive again. The Sorcerer King has raised ${them}.`, true);
    }
    if (this.mode !== 'explore' || this.scenes.active || this.ui.modalOpen?.() || S.abroad) return;
    if (NZ.summonsDue(S, S.t)) return this.scenes.nazarickSummons();
    if (NZ.revengeDue(S, S.t) && !this.city && !this.tomb && !this.live?.run && !this.convoy && !this.aboard) return this.scenes.nazarickRevenge();
    // once its enemy has beaten Albedo: Rubedo and Gargantua in the open, Sebas in the Tomb and the great cities
    if (TRY.releaseDue(S, S.t) && !this.city && !this.tomb && !this.live?.run && !this.convoy && !this.aboard) return this.scenes.nazarickRelease();
    if (TRY.sebasDue(S, S.t, this.sebasHere()) && !this.live?.run && !this.convoy && !this.aboard) return this.scenes.sebasHunt();
    if (N.huntDue && N.stance === 'enemy' || N.huntDue && NZ.activeOrder(S, 'enemy')?.kind === 'scout') return this.scenes.nazarickHunt();
  }
  // where Sebas looks for the Tomb's enemy (rpg/treasury.js): in the Tomb, and in the great cities (E-Rantel, the
  // Royal Capital, Arwintar, the Holy City, Feo Jera, the Council State, the Holy Kingdom)
  sebasHere() { return !!(this.tomb || this.playerInErantel() || (this.city && REGIONS[this.city.region])); }
  nazarickRank(r) {
    const S = this.S, R = NZ.RANKS[r];
    this.journal(`Nazarick now counts you as: ${R.name}. ${R.perk}`, true);
    this.sfx('levelup');
    const gift = NZ.rankGift(S, r);
    if (gift) { for (const [id, n] of gift.items) CH.invAdd(S.inv, id, n); this.journal(gift.text, true); }
  }
  // A favour from one of the Tomb's people (data/nazarick_folk.js), asked through Lupusregina: once a day each, for
  // the Tomb's servants of high enough rank. Returns { err } or { text }.
  // The nearest of the world's chests not yet opened, from where you stand in the world (from where you went in, when
  // you are in a city or the Tomb), in words: what it is, how far and which way, and what holds it shut (null: none left).
  chestHint() {
    const S = this.S, P = this.tomb || this.city ? S.pos : this.player.body.pos;
    const left = TRE.WORLD_CHESTS.filter((ch) => !S.chests?.[wildChestKey(ch)]);
    if (!left.length || !P) return null;
    const n = left.reduce((a, b) => (Math.hypot(a.x - P.x, a.z - P.z) < Math.hypot(b.x - P.x, b.z - P.z) ? a : b));
    const d = Math.hypot(n.x - P.x, n.z - P.z);
    return `A ${n.label.toLowerCase()}, ${d < 8 ? 'right where you stand' : `about ${Math.max(10, Math.round(d / 10) * 10)} paces ${H.bearing(P.x, P.z, n.x, n.z)} of ${this.tomb || this.city ? 'where you came in' : 'you'}`}. ${n.seal ? `It is sealed. ${n.seal.hint}` : n.lock ? 'It is locked.' : 'Nothing holds it shut.'}`;
  }
  nazFavour(id) {
    const S = this.S, f = FOLK[id];
    const why = NZ.favourReady(S, id, S.t);
    if (why) return { err: why };
    const party = this.partyChars();
    let text;
    if (f.favour === 'mend') {
      for (const c of party) { c.injured = 0; c.hp = CH.derived(c).maxHp; } // the injury first: it lowers max HP
      text = 'A maid with the head of a dog comes out of a Gate, lays her paws on each of you in turn, and is gone again. Everyone is whole: every wound closed, every injury healed.';
    } else if (f.favour === 'feast') {
      for (const c of party) { const d = CH.derived(c); c.sp = d.maxSp; c.mp = d.maxMp; }
      text = 'A basket comes through a Gate: bread still warm, a roast, and a jar of something that glows. Everyone in your party eats, and feels it (full SP and MP).';
    } else if (f.favour === 'gossip') {
      const e = upcoming(S.t, 20).find((x) => BAR_TALK[x.id] || SCOUT_WARN[x.id]);
      text = e ? `Lupusregina leans in. "The Sous Chef says the talk at the bar is that around ${fmtDate(e.t)}, ${BAR_TALK[e.id] || SCOUT_WARN[e.id]}"` : '"The Sous Chef says the bar is quiet," says Lupusregina. "Nothing big coming that anyone knows of."';
    } else if (f.favour === 'scry') {
      const c = this.chestHint();
      text = c ? `The cracked voice comes back: "${c}"` : 'The cracked voice comes back after a long while: "Every chest out there has been opened. There is nothing left to find."';
    }
    NZ.spendFavour(S, id, S.t);
    NZ.meetFolk(S, [id]);
    this.journal(`${f.name} did you a favour: ${text}`, true);
    return { text };
  }
  // The Treasury of Nazarick: past Honoured Servant, every 100 favour more brings one of its YGGDRASIL pieces
  nazarickTreasury() {
    const S = this.S;
    for (let g = NZ.treasuryGift(S); g; g = NZ.treasuryGift(S)) { CH.invAdd(S.inv, g.id, 1); this.gotCanon(g.id); this.journal(g.text, true); this.sfx('levelup'); }
  }
  // A unique piece of the story's equipment is yours now: its holder in the story no longer carries it into a fight
  gotCanon(id) {
    if (!ITEMS[id]?.canon) return;
    (this.S.canonGot ||= {})[id] = true;
  }
  // ------------------------------------------------------------------ teleporting, seen (render/warp.js)
  // Never a cut: where the party stands, each of them is drawn up into a thread of light and gone; the screen
  // flashes the magic's colour; move() does the teleport (everything a teleport changes, at once); and where they
  // land, each is drawn back out of the light. Nobody walks meanwhile. Without a screen (the tests) move() just runs.
  warp(style, move) {
    if (!this.r?.gl || typeof document === 'undefined' || this.warping) { move(); return; }
    this.wvfx ||= new VFX(this.r.scene);
    const W = this.warping = { style, t: 0, phase: 'out', move, moved: false, bodies: this.warpBodies() };
    W.s0 = W.bodies.map((m) => m.scale.clone());
    W.pin = { ...this.player.body.pos };
    for (const m of W.bodies) warpOutFx(this.wvfx, this.r.scene, m.position.clone(), m.userData.height || 1.8, style, this.r.camera);
    this.sfx('vanish');
  }
  // the warp's light alone, at a spot in the world: someone else's teleport (Trap Trick hopping between perches)
  warpLight(out, feet, h, style) {
    if (!this.r?.gl || typeof document === 'undefined') return;
    this.wvfx ||= new VFX(this.r.scene);
    if (out) warpOutFx(this.wvfx, this.r.scene, feet, h, style, this.r.camera); else warpInFx(this.wvfx, this.r.scene, feet, h, style);
  }
  // who goes: you, and the companions and the horse beside you
  warpBodies() {
    const p = this.player.body.pos, near = (e) => e?.model && e.body && Math.hypot(e.body.pos.x - p.x, e.body.pos.z - p.z) < 8;
    return [this.player.model, ...[...(this.entities.comp?.values?.() || [])].filter(near).map((e) => e.model), ...(near(this.entities.horse) && this.entities.horse.model !== this.player.model ? [this.entities.horse.model] : [])].filter(Boolean);
  }
  warpShapeAll(k, out) {
    const W = this.warping, w = warpShape(k, out);
    W.bodies.forEach((m, i) => { const s0 = W.s0[i]; m.scale.set(s0.x * w.sx, s0.y * w.sy, s0.z * w.sx); m.rotation.y += w.spin; });
  }
  warpFlash() {
    let d = this.warpDiv;
    if (!d) { d = this.warpDiv = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:40;opacity:0;transition:opacity .28s ease-out'; document.body.appendChild(d); }
    const c = '#' + (WARP[this.warping?.style]?.main ?? 0x8a7aff).toString(16).padStart(6, '0');
    d.style.transition = 'none'; d.style.background = `radial-gradient(ellipse at 50% 50%, #ffffff 0%, ${c} 35%, transparent 80%)`; d.style.opacity = '0.85';
    requestAnimationFrame(() => { d.style.transition = 'opacity .45s ease-out'; d.style.opacity = '0'; });
  }
  warpFrame(dt) {
    const W = this.warping;
    if (!W) return;
    W.t += dt;
    const P = this.player.body;
    if (W.phase !== 'in') { P.pos.x = W.pin.x; P.pos.z = W.pin.z; P.vel = { x: 0, y: 0, z: 0 }; }
    if (W.phase === 'out') {
      this.warpShapeAll(Math.min(1, W.t / WARP_OUT), true);
      if (W.t < WARP_OUT) return;
      W.bodies.forEach((m, i) => m.scale.copy(W.s0[i]));
      this.warpFlash();
      W.moved = true; W.move();
      W.bodies = this.warpBodies(); W.s0 = W.bodies.map((m) => m.scale.clone());
      W.pin = { ...P.pos };
      W.phase = 'gap'; W.t = 0;
    }
    if (W.phase === 'gap') {
      W.bodies.forEach((m, i) => m.scale.set(W.s0[i].x * 0.001, W.s0[i].y * 0.001, W.s0[i].z * 0.001));
      if (W.t < WARP_GAP + 0.12) return;
      for (const m of W.bodies) warpInFx(this.wvfx, this.r.scene, m.position.clone(), m.userData.height || 1.8, W.style);
      this.sfx('summon');
      W.phase = 'in'; W.t = 0;
    }
    if (W.phase === 'in') {
      this.warpShapeAll(Math.min(1, W.t / WARP_IN), false);
      if (W.t >= WARP_IN) this.warpEnd();
    }
  }
  // done (or cut short: whatever the teleport does still happens)
  warpEnd() {
    const W = this.warping;
    if (!W) return;
    this.warping = null;
    W.bodies.forEach((m, i) => m.scale.copy(W.s0[i]));
    if (!W.moved) W.move();
  }

  // Ring of Ainz Ooal Gown: the Tomb's wards let its bearer through, so it carries you to the Tomb from anywhere
  // in the borderlands (data/canon_gear.js). The party follows, as with Teleportation.
  // The Ring of Ainz Ooal Gown (data/canon_gear.js): the Tomb's wards open to it. Outside, it takes you onto any floor
  // of the Tomb as a guest (game/tomb.js guest, via 'ring'), or to the grass at the mausoleum's doors; inside, to
  // another floor or out again, back where you were. The Tomb's enemy gets in on it too, and is met by its defenders
  // (TombVisit.alarm). ringCheck: why it can't be used now, or null.
  ringCheck(c = this.S.player) {
    const S = this.S, v = this.tomb;
    if (!CH.wears(c, 'ring_aog')) return 'You must wear the ring.';
    if (S.abroad) return 'The ring reaches only the Tomb, and the Tomb is far from here.';
    if (this.mode === 'battle') return 'Not now.';
    if (v) return v.why === 'guest' && !v.raid ? null : 'Not now.';
    if (this.scenes.active || this.court) return 'Not now.';
    if (this.city) return 'Leave the city first: the ring reaches only the Tomb.';
    return null;
  }
  // Where to: a choice (after whatever menu asked has closed)
  ringChoose(c = this.S.player) {
    const err = this.ringCheck(c);
    if (err) return this.ui.toast(err, 4000);
    const S = this.S, v = this.tomb, here = v?.stage;
    const go = (dest) => () => { const e = this.guildRingTeleport(c, dest); if (e) this.ui.toast(e, 4500); };
    const floors = [['ninth', 'The Ninth Floor (the household)'], ...GATE_FLOORS.map((id) => [id, floorTitle(id)])]
      .filter(([id]) => id !== here && (id === 'ninth' || floorOpen(S, id)));
    const shut = !v && NZ.guestWhy(S, S.t);
    const opts = [
      ...(v ? [{ label: 'Out of the Tomb (back where you were)', fn: go('out') }] : []),
      ...(shut ? [] : floors.map(([id, label]) => ({ label, fn: go(id) }))),
      ...(v ? [] : [{ label: 'The grass outside the mausoleum doors', fn: go('outside') }]),
      { label: 'Not now', fn: () => null },
    ];
    const warn = NZ.intruder(S) ? '\n\n(You are the Tomb\'s enemy. The ring will carry you through its wards, but nobody inside will let you be: its defenders come for you wherever you arrive, and again whenever you lay a hand on anything or speak to anyone.)' : '';
    this.ui.choice(v ? `The ring is warm on your finger. Where to?${warn}` : shut ? `The ring is warm on your finger, but the Tomb's wards will not open to you today: ${shut}\n\nIt can still set you down outside its doors.` : `The ring is warm on your finger. Where in the Tomb?${warn}`, opts);
  }
  // dest: 'ninth' or a floor (game/floor.js FLOOR_DEFS), 'outside' (the grass at the doors), or from inside 'out'
  guildRingTeleport(c = this.S.player, dest = 'ninth') {
    const err = this.ringCheck(c);
    if (err) return err;
    const S = this.S, v = this.tomb;
    if (v) {
      if (dest === 'out') { v.outBy = 'ring'; this.journal('The guild ring carries you out of the Tomb, back where you were.'); this.warp('ring', () => this.leaveTomb('back')); return null; }
      if (dest === v.stage) return 'You are there already.';
      if (dest !== 'ninth' && (!GATE_FLOORS.includes(dest) || !floorOpen(S, dest))) return `${GATE_FLOORS.includes(dest) ? floorTitle(dest) : 'That place'} is not open to you.`;
      this.warp('ring', () => v.ringTo(dest));
      return null;
    }
    if (dest === 'outside') {
      const T = PLACES.nazarick, at = TR.landingSpot(this.world, T.x, T.z, heightAt, null);
      if (!at) return 'There is no open ground at the Tomb to arrive on.';
      this.warp('ring', () => {
        const p = this.player.body.pos, from = { x: p.x, y: p.y, z: p.z };
        p.x = at.x + 0.5; p.y = at.y; p.z = at.z + 0.5;
        this.player.body.vel = { x: 0, y: 0, z: 0 };
        this.intKey = null; this.lastRegion = null; this.flyTime = 0;
        this.r.updateChunks(this.world, p.x, p.z, 400);
        this.horseAlong(from); // your horse comes too, as with Teleportation
        this.advanceTime(60);
      });
      S.visited ||= {}; S.visited.nazarick = true;
      this.journal('The guild ring carries you through the Tomb\'s wards to its doors.');
      return null;
    }
    const shut = NZ.guestWhy(S, S.t);
    if (shut) return shut;
    if (dest !== 'ninth' && !(GATE_FLOORS.includes(dest) && floorOpen(S, dest))) return `${GATE_FLOORS.includes(dest) ? floorTitle(dest) : 'That place'} is not open to you.`;
    this.advanceTime(60);
    NZ.guestVisit(S, S.t);
    S.visited ||= {}; S.visited.nazarick = true;
    this.journal(`The guild ring carries you through the Tomb's wards to ${dest === 'ninth' ? 'the Ninth Floor' : floorTitle(dest).replace(/^The/, 'the')}.`);
    this.warp('ring', () => this.enterTomb('guest', '', 'ring', null, dest));
    return null;
  }
  // Generosity: pour the experience Avarice stored into someone in the party
  pourAvarice(from, to) {
    const n = from.avarice || 0;
    if (!n) return 'The gauntlets hold nothing.';
    from.avarice = 0;
    const g = CH.gainXP(to, n);
    this.journal(`Generosity pours ${n} stored experience into ${to.name}.`);
    if (g.levels) this.ui.toast(`${to.name} can advance to level ${CH.totalLevel(to) + to.pendingLevels}! (Character menu)`, 5000);
    return null;
  }

  // ------------------------------------------------------------------ journeys beyond the map (rpg/travel.js)
  travelCtx() { const S = this.S; return { party: S.party.length, race: S.player.race, warDanger: 0 }; }
  // How much quicker than on foot your horse makes the long road, going that way with it by you (rpg/horses.js roadPace).
  ridePace(mode = 'walk') { return mode === 'walk' && this.horseWithYou() ? HR.roadPace(this.S.horse, this.S.t) : 1; }
  // Leave by an edge road. Time passes on the road; there may be a fight on the way.
  journey(dest, mode, home, walk = false) {
    const S = this.S;
    if (home && mode === 'wagon') return this.wagonHome();
    if (walk && mode !== 'walk') return 'Only on foot can you walk the road yourself.';
    const q = home ? { days: Math.max(1, Math.round(REGIONS[S.abroad.region].days * TR.MODES[mode].speed)), fare: TR.MODES[mode].fare * Math.max(1, Math.round(REGIONS[S.abroad.region].days * TR.MODES[mode].speed)) * (1 + S.party.length), rations: 0, risk: REGIONS[S.abroad.region].danger * TR.MODES[mode].risk, problems: [] } : TR.journeyQuote(S, dest, mode, this.travelCtx());
    if (home && mode === 'walk') { const need = q.days * (1 + S.party.length), have = CH.invCount(S.inv, 'rations'); q.rations = Math.min(need, have); if (have < need) q.days += Math.ceil((need - have) / (1 + S.party.length) / 2); }
    if (home && q.fare > S.coin) q.problems.push('You cannot pay the fare home.');
    if (q.problems.length) return q.problems[0];
    TR.payJourney(S, q);
    const region = home ? S.abroad.region : dest, from = home ? S.abroad : null;
    if (home) S.abroad = null;
    this.ui.close?.(true);
    const coach = mode === 'coach', onRoad = walk || coach; // the coach drives the long road itself (game/coachride.js)
    if (home && this.city && !onRoad) this.leaveCity(); // back to the borderlands, at the edge road where you set out
    else if (home && this.city) (S.cityEdits ||= {})[this.city.region] = this.world.serializeEdits(); // straight onto the road home
    else if (onRoad && !this.city) { const p = this.player.body.pos; S.pos = { x: p.x, y: p.y, z: p.z, yaw: this.player.yaw }; S.edits = this.world.serializeEdits(); }
    const lvl = this.partyChars().reduce((a, c) => a + CH.totalLevel(c), 0) / this.partyChars().length;
    const r = new RNG((S.t | 0) ^ 0x7a11), at = r.float(0.25, 0.8);
    if (coach) { // on the coach, down the road itself: whoever waits on it steps out ahead of the coach on the way
      const ambush = r.float(0, 1) < q.risk, A = ambush ? TR.ambushParty(region, lvl, () => r.float(0, 1), this.S) : null;
      S.road = { region, home: !!home, days: q.days, since: S.t, amb: null, coach: coachTrip(home ? 'back' : 'out', A ? at : null, A) };
      this.journal(`You take your seat on the coach ${home ? 'home' : `for ${REGIONS[region].name}`}, along ${roadName(region)}: ${q.days} day${q.days === 1 ? '' : 's'} on the road. (Jump or E to climb down and walk beside it.)`, true);
      this.enterRoad(null);
      return null;
    }
    if (walk) { // on foot along the road itself (world/longroad.js): whoever waits on it stands on it, somewhere in the middle
      const ambush = r.float(0, 1) < q.risk, A = ambush ? TR.ambushParty(region, lvl, () => r.float(0, 1), this.S) : null;
      S.road = { region, home: !!home, days: q.days, since: S.t, amb: A ? { f: at, members: A.members, title: A.title, done: false } : null };
      if (q.short) for (const c of this.partyChars()) c.hp = Math.max(1, Math.round(c.hp * 0.7));
      const h = this.horseWithYou() ? S.horse : null, up = h && !h.wait, way = up ? `on ${h.name}` : 'on foot', n = Math.max(1, Math.round(q.days / HR.roadPace(up ? h : null, S.t)));
      this.journal(`You set out ${home ? 'for home ' : ''}${way} along ${roadName(region)}${home ? '' : ` for ${REGIONS[region].name}`}: ${up ? 'about ' : ''}${n} day${n === 1 ? '' : 's'} on the road.${h && !up ? ` ${h.name} comes with you: ride, and the days are fewer.` : ''}`, true);
      this.enterRoad(null);
      return null;
    }
    // (the days let pass on the way: on foot, or on horseback if your horse is with you)
    const days = q.days / this.ridePace(mode), daysText = `${Math.max(1, Math.round(days))} day${Math.round(days) > 1 ? 's' : ''}`;
    const finish = () => {
      this.advanceTime(days * DAY * (ambush ? 1 - at : 1));
      if (q.short) for (const c of this.partyChars()) c.hp = Math.max(1, Math.round(c.hp * 0.7));
      if (home) {
        const E = TR.edgeOf(region), P = PLACES[E];
        this.journal(`After ${daysText} on the road you are back at the ${P.name.replace(/ \(.*\)/, '')}.`, true);
        void from;
        this.mode = 'explore';
      } else this.arriveAbroad(region, mode);
    };
    const ambush = r.float(0, 1) < q.risk;
    if (!ambush) return finish(), null;
    this.advanceTime(days * DAY * at);
    const A = TR.ambushParty(region, lvl, () => r.float(0, 1), this.S);
    this.mode = 'explore';
    this.journal(`On the road ${home ? 'home' : 'to ' + REGIONS[region].name}: ${A.title}!`, true);
    // You see them before they close in: stand and fight, or try to get away unseen. If they spot you trying,
    // they fall on you first (an ambush the other way: your side starts off guard).
    const foes = () => A.members.map(([m, l]) => unitFromMonster(m, 'enemy', { lvl: l }));
    const fight = (caught) => this.startBattle({ enemies: foes(), title: A.title + (caught ? ' (they caught you)' : ''), surprise: caught ? 'enemy' : null, onEnd: (res) => { if (res.state !== 'defeat') setTimeout(finish, 0); } });
    const p = this.slipChance(mode), th = this.threat(foes()), caught = this.threat(foes(), [], { caught: true });
    const list = countNames(A.members.map(([id]) => MONSTERS[id].name));
    this.ui.choice(`${A.title}! Up ahead: ${list}.\n\nIf you try to slip away and they spot you, they strike first. Danger then: ${caught.danger.name}. ${caught.why}`, [
      { label: 'Stand and fight', threat: th, fn: () => fight(false) },
      { label: `Try to slip away (${Math.round(p * 100)}%)`, fn: () => {
        CH.raiseSkill(S.player, 'stealth', 3);
        if (r.float(0, 1) < p) { this.journal('You leave the road and slip past them unseen. It costs you a few hours.', true); this.advanceTime(6 * HOUR); finish(); return; }
        this.journal('They spot you, and fall on you before you are ready!', true);
        fight(true);
      } },
    ]);
    return null;
  }
  // Getting off the road unseen when an ambush waits ahead: quick hands and feet, practice, a stealthy calling or
  // race, and fewer people to hide; a convoy's wagons can't leave the road at all easily.
  slipChance(mode) {
    const c = this.S.player, A = CH.effAttrs(c);
    let p = 0.3 + (A.dex - 10) * 0.03 + (c.skills.stealth || 0) / 200 + (1 - this.stealthMul()) * 0.8 - this.S.party.length * 0.05;
    if (mode === 'coach') p -= 0.2;
    return clamp(p, 0.05, 0.9);
  }
  arriveAbroad(region, mode) {
    const S = this.S, R = REGIONS[region];
    const shut = CAR.regionClosed(S, region, S.t);
    if (shut) return this.shutOut(region, mode, shut);
    S.abroad = { region, since: S.t, mode, court: false };
    const fresh = !S.discovered['abroad_' + region]; // (a save from before these were paid: been there already)
    S.discovered['abroad_' + region] = S.discovered['abroad_' + region] || S.t;
    this.journal(`You arrive in ${R.full}.`, true);
    if (fresh && MS.claim(S, 'place', 'abroad_' + region)) this.firstXP(MS.ABROAD_W, `First time in ${R.full}`);
    if (TR.CITY_MAPS[region]) { // a city you can walk: the coach sets you down outside its gate
      const p = this.player.body.pos;
      if (!this.city) { S.pos = { x: p.x, y: p.y, z: p.z, yaw: this.player.yaw }; S.edits = this.world.serializeEdits(); }
      this.enterCity(region, null);
      return;
    }
    // a report carried for the resistance is handed over in person
    this.mode = 'abroad';
    this.ui.openAbroad();
  }
  // A land shut since you set out (CAR.regionClosed: the Kingdom at war, its border closed): you are turned back at
  // its gate, and go home the way you came: with your wagon, or on the coach if you can pay its fare, else on foot.
  shutOut(region, mode, why) {
    const S = this.S, R = REGIONS[region];
    S.abroad = { region, since: S.t, mode, court: false };
    this.journal(`You are turned back at the gates of ${R.name}. ${why}`, true);
    setTimeout(() => {
      if (S.abroad?.region !== region || this.S !== S) return;
      const err = mode === 'wagon' || mode === 'coach' ? this.journey(null, mode, true) : 'on foot';
      if (err) this.journey(null, 'walk', true, true);
      if (S.cityEdits) delete S.cityEdits.road; // (turned back off the long road itself: it keeps its edits as road_<region>)
    }, 0);
  }
  // In the royal capital when the Sorcerer Kingdom goes to war with the Kingdom (sim/director.js kingdom_war): the
  // watch is putting everyone from E-Rantel out of the city, and you go before it reaches you, on foot along the road.
  warExpel() {
    this.endCourt();
    this.journal('War: the Sorcerer Kingdom and the Re-Estize Kingdom. The city watch is putting everyone from E-Rantel out of the royal capital, and you leave by the gate before it reaches you.', true);
    this.journey(null, 'walk', true, true);
  }
  // Walk a foreign city (world/cities.js): its own map, edits and people. S.pos and S.edits keep where you left
  // the borderlands; `at` is where you stood in the city when you saved (S.abroad.pos), else its gate.
  enterCity(region, at = null) {
    const S = this.S, came = this.horseLeaves();
    this.endCourt();
    this.entities.clear();
    this.convoy = null; this.aboard = null; // the wagon you ride with comes back with the map (convoyCheck)
    this.ttClose();
    this.world = new World(S.flags, cityGenerator(region, S.flags));
    this.city = { region, gen: this.world.gen };
    this.world.loadEdits(S.cityEdits?.[region]);
    this.intKey = null;
    this.r.clearChunks();
    const roster = buildCityRoster(this.world.plan, region);
    const fresh = new Set(Object.keys(roster).filter((id) => !S.npcs[id]));
    for (const id of fresh) S.npcs[id] = roster[id];
    MT.settle(this, roster); // those of the story who teach, and move about with it (sim/mentorhomes.js)
    this.settleCanon(roster); // Gazef at home in the capital, Blue Rose in from their jobs
    if (region === 'holy_north') northSettle(S); // who is in the north of the Holy Kingdom now (sim/cityfolk.js)
    // Foresight, met for the first time after the tomb job took them or they set out for it (sim/director.js)
    if (region === 'arwintar') for (const id of FORESIGHT) if (fresh.has(id)) settleForesight(S, id, S.npcs[id]);
    TL.applyTailors(S.npcs);
    BB.applyBarbers(S.npcs);
    this.cityShelter();
    const M = this.world.plan.meta[region], p = this.player.body.pos;
    if (at) { p.x = at.x; p.y = at.y; p.z = at.z; this.player.yaw = at.yaw || 0; }
    else { p.x = M.arrival.x + 0.5; p.y = M.arrival.y; p.z = M.arrival.z + 0.5; this.player.yaw = M.arrivalYaw; this.camera.yaw = M.arrivalYaw - Math.PI; }
    this.world.getChunk(Math.floor(p.x) >> 5, Math.floor(p.z) >> 5);
    if (!this.world.standable(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z))) p.y = this.world.surfaceY(Math.floor(p.x), Math.floor(p.z), p.y, 6, 12) ?? this.world.surfaceY(Math.floor(p.x), Math.floor(p.z));
    this.player.body.vel = { x: 0, y: 0, z: 0 };
    this.refreshPlayerModel();
    this.mode = 'explore';
    this.lastRegion = null;
    this.horseLands(came);
    this.r.updateChunks(this.world, p.x, p.z, 400);
    this.ui.close?.(true);
    this.ui.showHUD();
    this.autosave('city', true);
  }
  // Families burned out of their houses by the capital's fire shelter in the Temple of the Four until the
  // street is rebuilt (sim/npcs.js resolveAnchor reads n.shelter for their bed and home).
  cityShelter() {
    const S = this.S, gen = this.city?.gen;
    if (!gen) return;
    const burned = new Set(gen.flagged('capital.fire')), out = S.flags['capital.fire'] && !S.flags['capital.rebuilt'], to = this.world.plan.buildings.cap_temple ? 'cap_temple' : null;
    if (!burned.size) return;
    for (const n of Object.values(S.npcs)) if (n.city === this.city.region && burned.has(n.home)) { if (out && to) n.shelter = to; else delete n.shelter; }
  }
  // ------------------------------------------------------------------ the long road, walked (world/longroad.js)
  // A map of its own between the borderlands and the land you are bound for. S.road is the journey (where to, which
  // way, its days, whatever waits on it); S.pos and S.edits keep where you left the borderlands; S.road.pos where
  // you stood on the road when you saved.
  enterRoad(at = null) {
    const S = this.S, T = S.road;
    if (!T) return;
    const came = this.horseLeaves();
    this.endCourt();
    this.entities.clear();
    this.convoy = null; this.aboard = null;
    if (this.riding) this.riding = false;
    this.ttClose();
    this.world = new World(S.flags, new LongRoadGenerator(T.region, S.flags));
    this.city = { region: 'road', gen: this.world.gen, road: true, to: T.region };
    this.world.loadEdits(S.cityEdits?.['road_' + T.region]);
    this.intKey = null;
    this.r.clearChunks();
    const M = this.world.plan.meta.road, p = this.player.body.pos, A = at || (T.home ? M.far : M.near);
    p.x = A.x + (at ? 0 : 0.5); p.y = A.y; p.z = A.z + (at ? 0 : 0.5); this.player.yaw = A.yaw || 0; this.camera.yaw = this.player.yaw - Math.PI;
    if (!at && (T.wagon || T.coach)) { p.x += Math.cos(this.player.yaw) * 2.6; p.z -= Math.sin(this.player.yaw) * 2.6; } // beside your wagon, not in it
    this.world.getChunk(Math.floor(p.x) >> 5, Math.floor(p.z) >> 5);
    if (!this.world.standable(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z))) p.y = this.world.surfaceY(Math.floor(p.x), Math.floor(p.z), p.y, 6, 12) ?? this.world.surfaceY(Math.floor(p.x), Math.floor(p.z));
    this.player.body.vel = { x: 0, y: 0, z: 0 };
    this.roadU = this.world.gen.uOf(p.x, p.z); this.roadPack = null;
    this.convoyCheck(); // riding with your wagon: it is on the road with you
    if (!at && T.coach && this.convoy instanceof CoachRide && this.convoy.leg.s === 0) { this.convoy.spawn(); this.aboard = this.convoy; this.convoy.seat(); } // on the bench as it sets off
    else if (!at && T.wagon && came?.how === 'tied' && this.convoy && !this.convoy.spawned()) this.convoy.spawn(); // (your horse is tied on behind it)
    this.horseLands(came);
    this.refreshPlayerModel();
    this.mode = 'explore';
    this.lastRegion = null;
    this.r.updateChunks(this.world, p.x, p.z, 400);
    this.ui.close?.(true);
    this.ui.showHUD();
    this.autosave('road', true);
  }
  // Each frame on the road: the paces you make along it are the journey's hours (the whole of it, end to end, is
  // its days), and whoever waits on it stands there until you deal with them.
  roadTick() {
    const S = this.S, T = S.road, gen = this.world.gen;
    if (!T || !gen.uOf) return;
    const p = this.player.body.pos, u = gen.uOf(p.x, p.z), du = Math.abs(u - (this.roadU ?? u));
    this.roadU = u;
    if (this.mode === 'explore' && du > 0 && du < 6) this.advanceTime(du * roadSecondsPerPace(T) / (this.riding ? HR.roadPace(S.horse, S.t) : 1)); // (in the saddle the days are fewer: rpg/horses.js roadPace)
    const A = T.amb;
    if (!A || A.done || this.mode !== 'explore') return;
    const M = this.world.plan.meta.road, C = gen.C, au = Math.round((T.home ? 1 - A.f : A.f) * M.L);
    const at = roadPoint(C, au);
    const d = Math.hypot(at.x - p.x, at.z - p.z);
    if ((!this.roadPack || !this.entities.packs.includes(this.roadPack)) && d < 110 && this.world.hasChunk(at.x >> 5, at.z >> 5)) {
      this.roadPack = this.entities.addPack({ members: A.members, home: { x: at.x, y: this.world.surfaceY(at.x, at.z) ?? at.y, z: at.z }, r: 3, wander: false, aggro: 8, road: true });
    }
    if (!A.seen && d < 48) {
      A.seen = true;
      const ahead = (au - u) * (T.home ? -1 : 1) > 0 ? 'Up ahead' : 'Behind you';
      this.journal(`On ${C.name}: ${A.title}! ${ahead}: ${countNames(A.members.map(([id]) => MONSTERS[id].name))}. Fight them, or leave the road and try to get past unseen.`, true);
      this.ui.toast(`${A.title}! ${ahead} on the road.`, 4000);
    }
  }
  // "4 days": how long you were on the long road, by the clock (a shared world's clock is everyone's: there, the days of
  // the way on foot).
  roadTook(T) { const d = this.S.coop ? T.days : Math.max(1, Math.round((this.S.t - (T.since ?? this.S.t)) / DAY)); return `${d} day${d === 1 ? '' : 's'}`; }
  // The ends of the road: back onto the borderlands, or on into the land beyond.
  roadEnd(which, byWagon = false) {
    const S = this.S, T = S.road;
    if (!T) return;
    const R = REGIONS[T.region];
    // on the coach: it sets you down at the end it is bound for, and does not turn round
    if (T.coach) {
      const C = T.coach, bound = C.trip.ride.dir === 'out' ? 'far' : 'near', cv = this.convoy?.w === C ? this.convoy : null;
      if (which !== bound) { this.ui.toast(`The coach does not turn round on the road: ride on with it to ${bound === 'far' ? R.name : 'the borderlands'}.`, 4000); return; }
      if (!byWagon && cv && cv.leg.s < cv.len - 3) { this.ui.toast('The coach is still on the road behind you.', 3000); return; }
      if (this.aboard) this.aboard = null;
      (S.cityEdits ||= {})['road_' + T.region] = this.world.serializeEdits();
      S.road = null; this.roadPack = null;
      if (cv) cv.end();
      if (bound === 'far') {
        this.journal(`After ${T.days} day${T.days === 1 ? '' : 's'} on the road the coach sets you down in ${R.name}.`, true);
        this.arriveAbroad(T.region, 'coach');
        return;
      }
      this.enterWorld(null); // the edge of the borderlands, where you set out
      this.journal(`After ${T.days} day${T.days === 1 ? '' : 's'} on the road the coach sets you down at the ${PLACES[R.edge].name.replace(/ \(.*\)/, '')}, back in the borderlands.`, true);
      this.autosave('road end', true);
      return;
    }
    // riding with your wagon: the journey ends when the wagon reaches the end it is bound for
    const B = CAR.biz(S), w = T.wagon && B.wagons.find((x) => x.id === T.wagon && x.trip?.ride?.road);
    if (w) {
      const bound = w.trip.ride.dir === 'out' ? 'far' : 'near', cv = this.convoy?.w === w ? this.convoy : null;
      if (which !== bound) { this.ui.toast(`${w.name} cannot turn round on the road: ride on with it to ${bound === 'far' ? R.name : 'the borderlands'}.`, 4000); return; }
      if (!byWagon && cv && cv.leg.s < cv.len - 3) { this.ui.toast(`${w.name} is still on the road behind you.`, 3000); return; }
      if (this.aboard) this.aboard = null;
      (S.cityEdits ||= {})['road_' + T.region] = this.world.serializeEdits();
      S.road = null; this.roadPack = null;
      if (cv) cv.end();
      if (bound === 'near') { this.wagonOnMap(w, T.region); return; }
      if (CAR.regionClosed(S, T.region, S.t)) { CAR.crossShut(S, w); this.arriveAbroad(T.region, 'wagon'); return; } // shut since you set out: turned back unsold
      const log = [], r = CAR.crossArrive(S, w, log);
      this.journal(`After ${T.days} day${T.days === 1 ? '' : 's'} on the road with ${w.name}, you reach ${R.name}.`, true);
      for (const l of log) this.journal(l, true);
      this.sfx('coin');
      this.arriveAbroad(T.region, 'wagon');
      this.ui.toast(`${r.sale ? `You sell the cargo in person: ${fmtCoins(r.sale)}. ` : ''}${w.name} waits for you ${TR.CITY_MAPS[T.region] ? 'on the coach road outside the gate' : 'outside the town'}, to ride home with you.`);
      return;
    }
    const shut = which === 'far' && CAR.regionClosed(S, T.region, S.t);
    if (shut) { this.ui.toast(`The gates of ${R.name} are shut. ${shut}`, 5000); return; } // on foot: walk back the way you came
    (S.cityEdits ||= {})['road_' + T.region] = this.world.serializeEdits();
    S.road = null;
    this.roadPack = null;
    if (which === 'far') {
      this.journal(T.home ? `You turn back and ${this.riding ? 'ride' : 'walk'} into ${R.name} again.` : `After ${this.roadTook(T)} on the road you reach ${R.name}.`, true);
      this.arriveAbroad(T.region, 'walk');
      return;
    }
    this.enterWorld(null); // where you left the borderlands
    this.journal(T.home ? `After ${this.roadTook(T)} on the road you are back in the borderlands.` : `You turn back, and are on the borderlands again.`, true);
    this.autosave('road end', true);
  }
  // The north of the Holy Kingdom (world/roble.js): two days' ride up the coast road from Elmsport, a map of its own
  // like a foreign city's. S.abroad.region stays 'holy' (Elmsport keeps the coach, your wagon and the way home);
  // S.abroad.north says you are up north, S.abroad.pos where you stand there; S.pos and S.edits keep the borderlands.
  enterNorth() {
    const S = this.S, A = S.abroad;
    if (A?.region !== 'holy' || A.north) return 'Only from Elmsport, in the Holy Kingdom.';
    if (this.convoy?.spawned() || this.aboard) return 'Not while you are on the road with a wagon.';
    if (!this.city) { const p = this.player.body.pos; S.pos = { x: p.x, y: p.y, z: p.z, yaw: this.player.yaw }; S.edits = this.world.serializeEdits(); }
    else (S.cityEdits ||= {})[this.city.region] = this.world.serializeEdits(); // (Elmsport, walked: world/elmsport.js)
    this.ui.close?.(true); this.endTalk?.();
    this.advanceTime(NORTH_RIDE); // (what happens up north while you are on the road goes on without you: sim/director.js presentAt)
    if (S.abroad !== A) return null; // (something on the way changed where you are)
    A.north = true;
    const fresh = !S.discovered.holy_north;
    S.discovered.holy_north = S.discovered.holy_north || S.t;
    this.enterCity('holy_north', null);
    this.journal(TR.frontPhase(S) === 'war' ? 'Two days up the coast road, past burned farms and empty villages, you come into the north of the Holy Kingdom. The liberation army is camped in the western hills.' : 'Two days up the coast road you come into the north of the Holy Kingdom, under the Great Wall.', true);
    if (fresh && MS.claim(S, 'place', 'holy_north')) this.firstXP(MS.ABROAD_W, 'First time in the north of the Holy Kingdom');
    return null;
  }
  leaveNorth() {
    const S = this.S;
    if (this.city?.region !== 'holy_north') return;
    this.endCourt();
    (S.cityEdits ||= {}).holy_north = this.world.serializeEdits();
    delete S.abroad.north; delete S.abroad.pos;
    if (!TR.CITY_MAPS.holy) this.enterWorld(null); // (the borderlands under you while you are in Elmsport, as when you load a game there)
    this.advanceTime(NORTH_RIDE);
    this.journal('Two days down the coast road, and you are back in Elmsport.', true);
    if (S.abroad && TR.CITY_MAPS.holy) return this.enterCity('holy', null); // Elmsport walked: at its gate
    if (S.abroad) { this.mode = 'abroad'; this.ui.openAbroad(); }
    this.autosave('left the north', true);
  }
  leaveCity() {
    const S = this.S;
    if (!this.city) return;
    this.endCourt(); // the gates shut before the city's edits are kept
    (S.cityEdits ||= {})[this.city.region] = this.world.serializeEdits();
    this.enterWorld(null);
    this.autosave('left city', true);
  }
  // ------------------------------------------------------------------ your land (rpg/estate.js, world/estate.js)
  // A map of its own, like a foreign city: S.pos and S.edits keep where you left the borderlands, S.estate.pos where
  // you stood on your land when you saved, S.cityEdits.estate what you changed there.
  enterEstate(at = null) {
    const S = this.S;
    this.endCourt();
    if (!S.estate) return;
    const came = this.horseLeaves();
    this.entities.clear();
    this.convoy = null; this.aboard = null;
    this.ttClose();
    this.world = new World(S.flags, new EstateGenerator(S.flags, S.estate));
    this.city = { region: 'estate', gen: this.world.gen, estate: true };
    this.world.loadEdits(S.cityEdits?.estate);
    S.estate.here = true;
    this.intKey = null;
    this.landDirty = null;
    this.r.clearChunks();
    this.assignGuildRooms();
    this.raid = null;
    for (const n of Object.values(S.npcs)) if (n.muster) delete n.muster; // a raid broken off (a reload) is over
    this.landFolk();
    const M = this.world.plan.meta.estate, p = this.player.body.pos;
    if (at) { p.x = at.x; p.y = at.y; p.z = at.z; this.player.yaw = at.yaw || 0; }
    else { p.x = M.arrival.x + 0.5; p.y = M.arrival.y; p.z = M.arrival.z + 0.5; this.player.yaw = M.arrivalYaw; if (this.camera) this.camera.yaw = M.arrivalYaw - Math.PI; }
    this.world.getChunk(Math.floor(p.x) >> 5, Math.floor(p.z) >> 5);
    if (!this.world.standable(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z))) p.y = this.world.surfaceY(Math.floor(p.x), Math.floor(p.z), p.y, 6, 12) ?? this.world.surfaceY(Math.floor(p.x), Math.floor(p.z));
    this.player.body.vel = { x: 0, y: 0, z: 0 };
    this.refreshPlayerModel();
    if (this.mode !== 'menu') this.mode = 'explore';
    this.lastRegion = null;
    this.horseLands(came);
    this.r.updateChunks(this.world, p.x, p.z, 400);
    this.ui.showHUD();
  }
  // Can you set out for your land from here? null if you can, else why not.
  landTripProblem() {
    const S = this.S;
    if (!S.estate) return 'You hold no land. Buy a charter from Panasolei or the clerk at E-Rantel\'s city hall.';
    if (this.city?.estate) return 'You are on your land.';
    if (this.tomb || this.city || S.abroad) return 'You can only set out for your land from the borderlands.';
    if (this.scenes?.active || !['explore', 'menu'].includes(this.mode)) return 'Not now.';
    if (this.aboard) return 'Climb down from the wagon first.';
    return null;
  }
  // The road to your land: hours on it (rpg/estate.js travelHours), with your party; anyone waiting stays.
  goToLand() {
    const why = this.landTripProblem();
    if (why) return why;
    const S = this.S, p = this.player.body.pos, h = EST.travelHours(S);
    S.pos = { x: p.x, y: p.y, z: p.z, yaw: this.player.yaw }; S.edits = this.world.serializeEdits();
    this.ui.close?.(true);
    this.advanceTime(h * HOUR);
    this.enterEstate(null);
    this.journal(`After ${h} hours on the road you reach your land: ${EST.SITES[S.estate.site].name}.`);
    this.autosave('land', true);
    return null;
  }
  leaveEstate() {
    const S = this.S;
    if (!this.city?.estate) return;
    (S.cityEdits ||= {}).estate = this.world.serializeEdits();
    S.estate.here = false; delete S.estate.pos;
    this.raid = null; // raiders on the road as you go: they come on in behind you (estateHourly)
    for (const n of Object.values(S.npcs)) if (n.muster) delete n.muster;
    this.ui.close?.(true);
    this.enterWorld(null); // back where you set out from
    const h = EST.travelHours(S);
    this.advanceTime(h * HOUR);
    this.journal(`${h} hours on the road bring you back to the borderlands.`);
    this.autosave('left land', true);
  }
  // ------------------------------------------------------------------ Thistlewick (game/ttland.js, world/thistlewick.js)
  // Trap Trick's own places, down a trail from the Roadside Waystation: her market town, Reiner's farm, the Mage
  // Academy and (with her in your party) her Wonder Garden. Each is a map of its own, like your land: S.pos and
  // S.edits keep where you left the borderlands, S.tt { here, place, pos } where you are in hers.
  ttTrailHours() { return TT_TRAIL.hours; }
  ttTrailProblem() {
    const S = this.S;
    if (this.city || this.tomb || S.abroad || S.road) return 'The trail to Thistlewick starts in the borderlands.';
    if (this.scenes?.active || !['explore', 'menu'].includes(this.mode)) return 'Not now.';
    if (this.aboard || this.convoy) return 'Not while you ride with a wagon.';
    return null;
  }
  ttTrailMenu() {
    const why = this.ttTrailProblem();
    if (why) return this.ui.toast(why);
    const S = this.S, h = TT_TRAIL.hours, horse = this.horseWithYou() ? ` ${S.horse.name} comes with you.` : '';
    this.ui.choice(`A signpost: THISTLEWICK, down a narrow trail through the hills to the south. (${h} hours on foot)${horse}`, [
      { label: 'Take the trail', fn: () => this.goToTT() },
      { label: 'Not now', fn: () => {} },
    ]);
  }
  async goToTT() {
    const why = this.ttTrailProblem();
    if (why) { this.ui.toast(why); return why; }
    if (this.ttLoading) return 'Not now.';
    const S = this.S;
    const p = this.player.body.pos, at = { x: p.x, y: p.y, z: p.z, yaw: this.player.yaw };
    this.ui.close?.(true);
    let loaded;
    try { this.ttLoading = true; loaded = await loadTT('town'); } catch (e) { this.ui.toast('The trail is lost in the hills today. (Thistlewick could not be loaded.)'); return 'failed'; } finally { this.ttLoading = false; }
    if (this.city || this.mode === 'battle') return 'Not now.'; // (something happened while it loaded)
    S.pos = at; S.edits = this.world.serializeEdits();
    this.advanceTime(TT_TRAIL.hours * HOUR);
    this.enterTT('town', TT_PLACES.town.arrive.trail, { loaded });
    this.journal(`After ${TT_TRAIL.hours} hours down the trail through the hills you come into Thistlewick, a market town of Trap Trick's own world.`);
    this.autosave('thistlewick', true);
    return null;
  }
  /** Into one of her places: at { x, y, z, yaw } in this game's coordinates (a saved spot), or [x, z, yaw (, y)] in
   *  hers (TT_PLACES arrive); o: { loaded, minutes (on foot between her places), load (from a save) }. */
  async enterTT(place, at = null, o = {}) {
    const S = this.S;
    let loaded = o.loaded;
    if (!loaded) {
      try { this.ttLoading = true; loaded = await loadTT(place); } catch (e) { this.ui.toast(`${TT_PLACES[place]?.name || 'That place'} could not be loaded.`); if (o.load) { S.tt = null; } return false; } finally { this.ttLoading = false; }
    }
    if (S !== this.S) return false; // (another game was loaded meanwhile)
    if (o.load && !S.tt?.here) return false;
    this.horseStays = place === 'garden' || this.city?.region === 'tt_garden'; // (no horse goes down the hatch into her garden)
    const came = o.load ? null : this.horseLeaves();
    this.horseStays = false;
    if (o.load) { this.mapSwap = true; this.lastRide = null; } // (from a save: your horse is where the save says)
    this.endCourt();
    this.ttClose();
    this.entities.clear();
    this.convoy = null; this.aboard = null;
    this.world = new World(S.flags, new TTGenerator(place, S.flags));
    this.city = { region: 'tt_' + place, gen: this.world.gen, tt: true };
    this.intKey = null;
    this.r.clearChunks();
    this.tt = new TTLand(this, place, loaded);
    S.tt = { here: true, place, pos: null };
    const p = this.player.body.pos;
    if (at && !Array.isArray(at)) { p.x = at.x; p.y = at.y; p.z = at.z; this.player.yaw = at.yaw || 0; if (this.camera) this.camera.yaw = this.player.yaw + Math.PI; }
    else this.tt.put(at || TT_PLACES[place].arrive[Object.keys(TT_PLACES[place].arrive)[0]]);
    this.world.getChunk(Math.floor(p.x) >> 5, Math.floor(p.z) >> 5);
    this.player.body.vel = { x: 0, y: 0, z: 0 };
    this.refreshPlayerModel();
    if (this.mode !== 'menu') this.mode = 'explore';
    this.lastRegion = null;
    this.horseLands(came);
    this.r.updateChunks(this.world, p.x, p.z, 400);
    this.ui.showHUD();
    if (o.minutes) this.advanceTime(o.minutes * MIN);
    return true;
  }
  /** Her place's scene off the stage (any way you leave it: the trail, a story event, the Teleportation spell). */
  ttClose() {
    if (this.tt) { this.tt.dispose(); this.tt = null; }
    if (this.S?.tt) this.S.tt.here = false;
  }
  leaveTT() {
    const S = this.S;
    if (!this.city?.tt) return;
    this.ui.close?.(true);
    this.enterWorld(null); // back at the signpost where you set out
    S.tt = null;
    this.advanceTime(TT_TRAIL.hours * HOUR);
    this.journal(`${TT_TRAIL.hours} hours back up the trail bring you out by the Roadside Waystation.`);
    this.autosave('left thistlewick', true);
  }
  // Build, pull down or finish something on your land: what changed is drawn again when you are next out walking
  // there (lots: the lots that changed; what you had dug or placed on them is cleared).
  landChanged(lots = []) {
    this.assignGuildRooms();
    this.landFolk();
    if (!this.city?.estate) return;
    (this.landDirty ||= new Set());
    for (const i of lots) this.landDirty.add(i);
    this.landDirty.add(-1);
  }
  refreshLand() {
    const S = this.S, lots = [...(this.landDirty || [])].filter((i) => i >= 0);
    this.landDirty = null;
    if (!this.city?.estate) return;
    const W = this.world, X = W.X, Z = W.Z;
    for (const k of [...W.edits.keys()]) { const x = k % X, z = Math.floor(k / X) % Z; if (lots.some((i) => { const r = lotRect(i); return x >= r.x0 - 1 && x <= r.x1 + 1 && z >= r.z0 - 1 && z <= r.z1 + 1; })) W.edits.delete(k); }
    (S.cityEdits ||= {}).estate = W.serializeEdits();
    const p = this.player.body.pos, at = { x: p.x, y: p.y, z: p.z, yaw: this.player.yaw };
    const inLot = lots.find((i) => { const r = lotRect(i); return p.x >= r.x0 && p.x <= r.x1 + 1 && p.z >= r.z0 && p.z <= r.z1 + 1; });
    if (inLot != null) { const r = lotRect(inLot); at.x = r.cx + 0.5; at.z = (r.face < 0 ? r.z0 - 1 : r.z1 + 1) + 0.5; at.y = 25; } // out onto its road
    this.enterEstate(at);
  }
  estateHourly() {
    const S = this.S;
    if (!S.estate) return;
    // raiders due on a night you meant to be there, and you left before they came
    if (S.estate.raidAt && S.t >= S.estate.raidAt.t && !this.city?.estate) { delete S.estate.raidAt; this.journal(EST.raidLoot(S, 'The raiders came at your land in the night after you left'), true); }
    const done = EST.finishBuilds(S, S.t);
    if (!done.length) return;
    for (const d of done) this.journal(d.works ? `The ${EST.WORKS[d.works].name.toLowerCase()} round your land is finished.` : d.rebuilt ? `On your land: the ${EST.BUILDINGS[d.kind].name.toLowerCase()} on lot ${d.lot + 1} that the raiders burned stands again.` : `On your land: the ${EST.BUILDINGS[d.kind].name.toLowerCase()} on lot ${d.lot + 1} is finished.`, true);
    this.landChanged(done.filter((d) => d.lot != null).map((d) => d.lot));
  }
  // Hire workers to finish a building (a lot) or a work ('palisade') on your land at once (rpg/estate.js rush): paid,
  // it stands now, with the news and the land drawn again as for any build that is done.
  landRush(at) {
    const S = this.S, price = EST.rushPrice(S, at, S.t), err = EST.rush(S, at, S.t);
    if (err) return err;
    const what = typeof at === 'number' ? `the ${EST.BUILDINGS[S.estate.lots[at].b].name.toLowerCase()} on lot ${at + 1}` : `the ${EST.WORKS[at].name.toLowerCase()}`;
    this.sfx('coin');
    this.journal(`You paid a crew ${fmtCoins(price)} to finish ${what} of your land at once.`);
    this.estateHourly();
    return null;
  }
  // ------------------------------------------------------------------ the people of your land (rpg/tenants.js)
  // Who lives there and who works where, after anything on the land changes: people moving in or out are news.
  landFolk(quiet = false) {
    const S = this.S;
    if (!S.estate) return;
    const moved = TEN.syncFolk(S);
    TEN.assignWork(S);
    if (!quiet) for (const l of TEN.folkNews(moved)) this.journal(l);
    this.entities.syncT = 0;
  }
  // The land's families live their lives (rpg/tenants.js folkLife): weddings, births, old age and death, and a new
  // family for a cottage left empty.
  landLives(day) {
    const S = this.S, r = TEN.folkLife(S, day, Math.random);
    for (const n of r.died) { const e = this.entities.npc.get(n.id); if (e) this.entities.remove(e); }
    for (const n of r.changed) if (n.alive) this.entities.respawnNPC?.(n.id);
    for (const l of r.lines) this.journal(l);
    if (r.died.length || r.changed.length) this.entities.syncT = 0;
  }
  // Those who would stand with you against raiders: the guild's guards living on your land, and up to three of your
  // people (five when it is a siege: they are defending their own doors). [{ id, n (their record), unit }]
  raidFriends() {
    const S = this.S, out = [], ctx = this.battleCtx();
    if (S.guild?.base === 'estate') for (const id of S.guild.members || []) {
      const c = S.companions[id], m = S.made?.[id];
      if (!c || !S.npcs[id] || S.party.includes(id) || jobNow(m) !== 'guard' || m.gone || m.pending || c.injured > 0) continue;
      const u = unitFromChar(c, 'ally', { controlled: false, ctx, uid: id });
      u.npcId = id;
      out.push({ id, n: S.npcs[id], unit: u });
    }
    for (const n of TEN.militia(S, S.estate?.raidAt?.kind === 'siege' ? 5 : 3)) {
      const u = unitFromMonster('levy', 'ally', { lvl: (n.lvl || 1) + 1, name: n.name, uid: n.id });
      u.npcRec = n; u.npcId = n.id; u.militia = true; // drawn as themselves (game/battleview.js), with what came to hand
      out.push({ id: n.id, n, unit: u });
    }
    return out;
  }
  // A raid on a night you are on your land (rpg/estate.js estateDaily sets E.raidAt): the band comes up the road in.
  // You go down to meet it, with the guild's guards and the people who will stand with you, or bar the doors.
  landRaidCheck() {
    const S = this.S, R = S.estate?.raidAt;
    if (this.raid) {
      // the band never reached you (you kept clear of them, or shut yourself in): they got into your land instead
      if (this.mode === 'explore' && (!this.entities.packs.includes(this.raid) || performance.now() - this.raid.t0 > 120000)) {
        if (this.entities.packs.includes(this.raid)) this.entities.removePack(this.raid);
        this.raidOver({ state: 'fled' }, null);
      }
      return;
    }
    if (!R || S.t < R.t || this.mode !== 'explore' || this.ui.modalOpen() || this.scenes?.active) return;
    const band = TEN.raidBand(S, R.seed), foes = band.map(([mid, up]) => unitFromMonster(mid, 'enemy', { lvl: MONSTERS[mid].lvl + up }));
    const siege = R.kind === 'siege', more = siege ? TEN.siegeWave(S, R.seed).map(([mid, up]) => unitFromMonster(mid, 'enemy', { lvl: MONSTERS[mid].lvl + up })) : [];
    const friends = this.raidFriends(), th = this.threat([...foes, ...more], friends.map((f) => f.unit));
    const who = friends.length ? ` ${TEN.andList(friends.map((f) => f.n.name))} ${friends.length > 1 ? 'come' : 'comes'} running to stand with you.` : '';
    const wake = S.t - R.t > HOUR ? 'Shouting in the dark wakes you. ' : 'Shouting from the road in. ';
    if (siege) return this.ui.choice(`${wake}This is no band after the store: raiders ${TEN.SITE_FROM[S.estate.site] || 'off the road'}, ${countNames(foes)}, are coming up the road, and torches are moving over the fields on the far side too: ${countNames(more)}. They have come to burn.${who}`, [
      { label: 'Hold the square with your people', threat: th, fn: () => this.raidMeet(true) },
      { label: 'Bar the doors and let them do what they will', fn: () => this.raidBarred() },
    ]);
    this.ui.choice(`${wake}Raiders ${TEN.SITE_FROM[S.estate.site] || 'off the road'}: ${countNames(foes)}, with torches, coming for your land and its store.${who}`, [
      { label: 'Go down to the road and meet them', threat: th, fn: () => this.raidMeet() },
      { label: 'Bar the doors and let them take what they want', fn: () => this.raidBarred() },
    ]);
  }
  // siege: you hold the square among the cottages instead, and the band comes all the way in to you there
  raidMeet(siege = false) {
    const S = this.S, M = this.world.plan.meta.estate, y = M.arrival.y, z = siege ? M.center.z : M.arrival.z, at = { x: siege ? M.center.x : 40, y, z };
    this.placePlayer(at, -Math.PI / 2); // on the road, inside the gate (or in the square), facing west down it
    if (this.camera) this.camera.yaw = -Math.PI / 2 - Math.PI;
    // your people come running and stand either side of you
    const OFF = [[0, -2], [0, 2], [1, -3], [1, 3], [1, -1], [1, 1], [2, 0]];
    this.raidFriends().forEach((f, i) => {
      const [dx, dz] = OFF[i % OFF.length];
      f.n.muster = { x: at.x + dx, y, z: z + dz };
      const e = this.entities.npc.get(f.id);
      if (e) this.entities.remove(e); // drawn again where they stand now
    });
    this.entities.syncT = 0;
    // and the band, up the road from the west
    const band = TEN.raidBand(S, S.estate.raidAt.seed);
    this.raid = this.entities.addPack({ members: band.map(([mid, up]) => [mid, MONSTERS[mid].lvl + up]), home: siege ? { x: at.x - 22, y, z: M.arrival.z } : { x: 6, y, z }, r: 2, wander: false, aggro: 400, raid: true, state: 'chase', t0: performance.now(),
      ...(siege ? { siege: { seed: S.estate.raidAt.seed, from: { x: at.x + 30, z: at.z } } } : {}) });
    this.sfx?.('alert');
  }
  raidBarred() {
    const S = this.S, R0 = S.estate.raidAt || {};
    delete S.estate.raidAt;
    this.journal(EST.raidLoot(S, 'You barred the doors, and the raiders ran through your land with torches'), true);
    if (R0.kind === 'siege') { const lot = TEN.burnTarget(S, R0.seed ?? (S.t | 0)); if (lot != null) { this.journal(TEN.burn(S, lot, S.t), true); this.landChanged([lot]); } }
    for (const n of TEN.folkOf(S)) n.aff = Math.max(-100, n.aff - 4); // nobody came out for them
  }
  // How a raid you met ended (engagePack's onEnd): beaten off, nothing is taken; otherwise they get into the store.
  raidOver(res, b) {
    const S = this.S, E = S.estate, R0 = E.raidAt || {};
    this.raid = null;
    delete E.raidAt;
    for (const n of Object.values(S.npcs)) if (n.muster) delete n.muster;
    const mil = (b?.units || []).filter((u) => u.militia), stood = new Set(mil.map((u) => u.uid));
    const hurt = mil.filter((u) => !u.alive).map((u) => S.npcs[u.uid]).filter(Boolean);
    for (const n of hurt) n.injuredTill = S.t + DAY; // mended within the day, like any battle wound
    const day = dayOf(S.t), siege = !!b?.meta?.siege || R0.kind === 'siege';
    // in a siege the raiders cut down whoever was in the square: they are dead
    const killed = (b?.units || []).filter((u) => u.side === 'neutral' && !u.alive && S.npcs[u.npcId]).map((u) => S.npcs[u.npcId]);
    for (const n of killed) { this.npcDie(n.id, 'raid'); const sp = S.npcs[n.land?.wed]; if (sp?.land) sp.land.wed = null; }
    if (killed.length) this.journal(`${TEN.andList(killed.map((n) => n.name))} ${killed.length > 1 ? 'were' : 'was'} cut down in the square, and buried behind the ${EST.hasBuilt(S, 'chapel') ? 'chapel' : 'cottages'} the next morning.`, true);
    if (res.state === 'victory') {
      E.raidsBeaten = (E.raidsBeaten || 0) + 1;
      for (const n of TEN.folkOf(S)) remember(n, day, stood.has(n.id) ? 'Stood beside me on the road against the raiders' : 'Drove the raiders off our land', { aff: stood.has(n.id) ? 12 : 6, trust: 6 });
      this.journal(`You beat the raiders off on the road in. Nothing was taken${hurt.length ? `, but ${TEN.andList(hurt.map((n) => n.name))} ${hurt.length > 1 ? 'were' : 'was'} hurt, and will be some days mending` : ''}.`, true);
    } else {
      this.journal(EST.raidLoot(S, siege ? (res.state === 'fled' ? 'You fell back from the square, and the raiders had the run of your land' : 'The raiders beat you down in the square and had the run of your land') : res.state === 'fled' ? 'You fell back from the raiders on the road, and they came on into your land' : 'The raiders beat you down on the road in. They came on into your land'), true);
      for (const n of hurt) remember(n, day, 'Was cut down on the road when the raiders came', { aff: 0 });
      if (siege) { const lot = TEN.burnTarget(S, R0.seed ?? (S.t | 0)); if (lot != null) { this.journal(TEN.burn(S, lot, S.t), true); this.landChanged([lot]); } }
    }
    this.entities.syncT = 0;
  }
  // the manor house on your land, as the map you are on has it (null: not built, or not on your land)
  landManor() {
    const i = EST.lotsOf(this.S).findIndex((l) => l && l.b === 'manor' && EST.isDone(l));
    return i >= 0 && this.city?.estate ? this.world.plan.buildings['est_lot_' + i] || null : null;
  }
  atLandHome() {
    const m = this.landManor(), p = this.player.body.pos;
    return !!m && this.buildingAt(Math.floor(p.x), Math.floor(p.z)) === m.id;
  }
  // What bars you from a land charter (rpg/estate.js charterBars): a feared or shunned monster needs a good name first.
  charterBars() {
    const S = this.S;
    return EST.charterBars({ acceptance: CH.acceptanceOf(S.player) || 'accepted', karma: S.player.karma || 0, standing: this.standing('erantel'), rank: SOC.rankIndex(S.rank || 'none'), bounty: S.bounty?.erantel || 0 });
  }
  buyLand(site, price = EST.SITES[site]?.price) {
    const S = this.S, P = EST.SITES[site];
    if (!P) return 'No such land.';
    if (S.estate) return 'You already hold land.';
    const bars = this.charterBars();
    if (bars.length) return `The land office does not seal land to your kind without ${bars.join(', ')}.`;
    if (S.coin < price) return 'You do not have the money.';
    S.coin -= price;
    S.estate = EST.newEstate(site, S.t);
    this.journal(`You bought a charter for land: ${P.name}. It is yours to build on. Open the Land tab to travel there and to build.`, true);
    return null;
  }
  // Where the guild's people live: under the house in town, or on your land (in the barracks there once built,
  // else the manor).
  // The guild's people to their rooms (rpg/owned.js); on your land a guard with no vault to mind stands watch at a
  // watchtower, or by the road in.
  assignGuildRooms() {
    const S = this.S;
    OWN.assignRooms(S);
    const land = S.guild?.base === 'estate' && S.estate, posts = land ? guardPosts(S.estate) : [];
    let k = 0;
    for (const id of S.guild?.members || []) {
      const n = S.npcs[id];
      if (!n) continue;
      const post = land && jobNow(S.made?.[id]) === 'guard' && !n.work ? posts[k++ % posts.length] : null;
      if (post) n.workAt = { ...post }; else if (n.workAt) delete n.workAt;
    }
  }
  guildHome() {
    const S = this.S;
    if (S.guild?.base !== 'estate') return { place: PROPERTIES_PLACE[S.guild?.base] || 'erantel', home: S.guild?.base };
    return { place: 'estate', home: OWN.landHome(S) };
  }
  // Move the guild's seat between your town house and your land. Rooms dug under the house stay there, empty, and
  // are the guild's again if the seat comes back; on your land the rooms are the buildings you put up there.
  moveGuildSeat(to) {
    const S = this.S, G = S.guild;
    if (!G) return 'You have no guild.';
    if (to === 'estate') {
      if (G.base === 'estate') return 'The guild already sits on your land.';
      if (!EST.manor(S)) return 'Build the manor house on your land first.';
      (G.stored ||= {})[G.base] = G.rooms || {};
      G.base = 'estate'; G.rooms = EST.landRooms(S);
    } else {
      if (!S.house) return 'You own no house in town.';
      if (G.base === S.house) return 'The guild already sits in your house.';
      G.base = S.house; G.rooms = G.stored?.[S.house] || {};
    }
    G.unpaid = false;
    const H = this.guildHome();
    for (const id of G.members || []) { const n = S.npcs[id]; if (n) { n.place = H.place; n.home = H.home; n.work = null; n.bunk = null; } }
    this.assignGuildRooms();
    this.entities.syncT = 0;
    this.journal(to === 'estate' ? `${G.name} moves its seat to the manor on your land.` : `${G.name} moves its seat back to your house in town.`, true);
    return null;
  }
  // ------------------------------------------------------------------ inside the Great Tomb of Nazarick
  // Brought into the Tomb (world/tomb.js, game/tomb.js): why is 'prison', 'captive', 'summons' or 'guest'; first is what you
  // last saw outside. S.pos and S.edits keep where you were in the borderlands, to come back to; nothing inside is
  // ever saved, and while you are there nothing else can start a scene (scenes.active).
  // An audience at court (game/court.js, rpg/court.js): granted at the Royal Chamberlain's list in Re-Estize or the
  // Palace Secretary's in Arwintar, once the requirements are met.
  startAudience(region) {
    const S = this.S;
    if (this.court || this.tomb || this.city?.region !== region || !this.world.plan.meta.court) return false;
    if (CT.audienceCheck(S, region, this.careerCtx()).length) return false;
    CT.grant(S, region);
    this.court = new CourtAudience(this, region);
    this.court.start();
    return true;
  }
  endCourt() { if (this.court) this.court.end(true); this.court = null; }
  // The black doors of the mausoleum at the heart of the Tomb's grounds. To a guest of the Tomb (rpg/nazarick.js
  // guestWhy: an Agent or higher who serves it, by day, once a day; the Ring's bearer at any hour) they open on the stair
  // down to the First Floor; to anyone else they are a wall of black stone. The Tomb's enemy wearing the Ring gets in,
  // and is met by its defenders (game/tomb.js alarm). Whoever has just beaten the Tomb's watch can force them for a
  // while (rpg/invasion.js breach), and goes down as its enemy.
  tombDoor() {
    const S = this.S, why = NZ.guestWhy(S, S.t);
    const done = () => { this.ui.closeScene(); if (this.mode === 'scene') this.mode = 'explore'; };
    if (why && INV.breachOpen(S, S.t)) {
      const left = Math.max(1, Math.round(INV.breachLeft(S, S.t) / 60));
      this.mode = 'scene';
      return this.ui.openScene({ title: 'The doors of the mausoleum', text: `Two leaves of black stone as tall as three men, without a handle or a keyhole, and cold to the touch. They are shut.\n\nBut the watch that keeps them is broken, for now, and when you put your shoulder to the stone it gives a little, grinding. You could force them.\n\n(Going down this way makes you the Tomb's enemy, and everyone inside will be hostile to you. The way stays open for about ${left >= 60 ? `${Math.round(left / 60)} hour${Math.round(left / 60) === 1 ? '' : 's'}` : `${left} minute${left === 1 ? '' : 's'}`} more, until the watch is back.)`, opts: [
        { label: 'Force your way in (you become the Tomb\'s enemy)', fn: () => { done(); INV.forceIn(S, S.t); this.journal('You forced the doors of the mausoleum and went down into the Great Tomb of Nazarick, as its enemy.', true); this.enterTomb('guest', '', 'force'); } },
        { label: 'Not now', fn: done },
      ] });
    }
    if (why) return this.ui.message('The doors of the mausoleum', `Two leaves of black stone as tall as three men, without a handle or a keyhole, and cold to the touch. They do not move.\n\n${why}`);
    this.mode = 'scene';
    this.ui.openScene({ title: 'The doors of the mausoleum', text: `Two leaves of black stone as tall as three men, without a handle or a keyhole. As your hand comes near them, they swing inward without a sound, onto the dark inside of the mausoleum and a broad stair going down.${NZ.ringBearer(S) ? '\n\nThe Ring of Ainz Ooal Gown is warm on your finger.' : ''}`, opts: [
      { label: 'Go down the stair', fn: () => { done(); NZ.guestVisit(S, S.t); this.enterTomb('guest', '', 'surface'); } },
      { label: 'Not now', fn: done },
    ] });
  }
  // ev: the story's event this visit is part of (the workers' night, game/raid.js): it waits, unresolved, until you
  // are out again (leaveTomb), and nothing else of the story happens while you are inside.
  // dest: where a guest the ring brought arrives ('ninth', or a floor of game/floor.js)
  enterTomb(why, first = '', via = null, ev = null, dest = null) {
    const S = this.S, p = this.player.body.pos;
    this.endCourt();
    if (this.riding) this.dismount(null); // your horse stays where they took you
    if (!this.city) { S.pos = { x: p.x, y: p.y, z: p.z, yaw: this.player.yaw }; S.edits = this.world.serializeEdits(); }
    this.ui.closeScene?.();
    this.scenes.clearActors();
    this.entities.clear();
    this.convoy = null; this.aboard = null;
    this.ttClose();
    this.world = new World(S.flags, cityGenerator('nazarick', S.flags));
    this.city = { region: 'nazarick', gen: this.world.gen, tomb: true };
    this.intKey = null;
    this.r.clearChunks();
    this.scenes.active = { id: 'tomb', ev };
    const v = this.tomb = new TombVisit(this, why);
    v.firstWords = first; v.via = via; v.ev = ev; v.dest = dest;
    const at = why === 'summons' ? TOMB_SPOTS.summoned : why === 'guest' || why === 'raid' || why === 'raidwatch' ? TOMB_SPOTS.ninthIn : TOMB_SPOTS.cell;
    p.x = at.x + 0.5; p.y = at.y; p.z = at.z + 0.5; this.player.yaw = at.yaw;
    if (this.camera) this.camera.yaw = at.yaw - Math.PI;
    this.world.getChunk(Math.floor(p.x) >> 5, Math.floor(p.z) >> 5);
    this.player.body.vel = { x: 0, y: 0, z: 0 };
    this.refreshPlayerModel();
    this.mode = 'explore';
    this.lastRegion = null;
    this.r.updateChunks(this.world, p.x, p.z, 400);
    this.ui.showHUD();
    v.start();
  }
  // Let out of the Tomb: how is 'carne' (woken outside Carne Village, the visit taken out of your head), 'push'
  // (set down on the grassland outside the Tomb's reach) or 'back' (where you were when it sent for you).
  leaveTomb(how) {
    const v = this.tomb;
    if (!v) return;
    v.clear();
    this.scenes.active = null;
    INV.leftTomb(this.S);
    // whoever you left waiting on some floor of it comes out when you do: nobody is left behind down there
    for (const c of Object.values(this.S.companions)) if (c?.waitAt?.city === 'nazarick') { c.waitAt = null; this.journal(`${c.name}, whom you left waiting inside the Tomb, is out again with you.`, true); }
    this.enterWorld(null);
    if (how === 'carne') { const C = PLACES.carne; this.placePlayer({ x: C.x + 3, z: C.z + 26 }, Math.PI); }
    else if (how === 'surface') { const G = this.world.plan.meta.nazarick?.gate; if (G) this.placePlayer({ x: G.x, y: G.y, z: G.z + 2 }, 0); }
    else if (how === 'push') this.scenes.pushOut();
    this.lastAutosave = 0;
    // the story's event the visit was part of is settled now, as you left it; carried out to Carne, you wake there
    // in the morning
    if (v.ev) resolveEvent(this, v.ev.id, true);
    if (v.raid && how === 'carne') this.advanceTime(Math.max(HOUR, (Math.ceil((this.S.t - 7 * HOUR) / DAY) * DAY + 7 * HOUR) - this.S.t));
    v.afterword();
  }
  // With the Sorcerer King's expedition to Feo Berkana (game/berkana.js), from the outer tunnels of Feo Jera: a map of
  // its own you are brought into as you are into the Tomb (this.tomb holds the visit; nothing is saved there, your
  // companions wait in Feo Jera, and the story's event waits until you are out: leaveBerkana settles it). The better
  // part of a day down the quagoa's tunnels each way.
  enterBerkana(ev = null) {
    const S = this.S, p = this.player.body.pos;
    this.endCourt();
    if (this.riding) this.dismount(null);
    if (this.city && S.abroad) { S.abroad.pos = { x: p.x, y: p.y, z: p.z, yaw: this.player.yaw }; (S.cityEdits ||= {})[this.city.region] = this.world.serializeEdits(); }
    this.ui.closeScene?.();
    this.scenes.clearActors();
    this.entities.clear();
    this.convoy = null; this.aboard = null;
    this.ttClose();
    this.world = new World(S.flags, cityGenerator('berkana', S.flags));
    this.city = { region: 'berkana', gen: this.world.gen, visit: true };
    this.intKey = null;
    this.r.clearChunks();
    this.scenes.active = { id: 'berkana', ev };
    const v = this.tomb = new BerkanaVisit(this, ev);
    this.advanceTime(20 * HOUR); // the story waits (sim/director.js runDirector: its event is the one in hand)
    const at = BERK_SPOT.you;
    p.x = at.x + 0.5; p.z = at.z + 0.5;
    this.world.getChunk(Math.floor(p.x) >> 5, Math.floor(p.z) >> 5);
    p.y = this.world.surfaceY(Math.floor(p.x), Math.floor(p.z), 41, 4, 8) ?? 41;
    this.player.yaw = at.yaw;
    if (this.camera) this.camera.yaw = at.yaw - Math.PI;
    this.player.body.vel = { x: 0, y: 0, z: 0 };
    this.refreshPlayerModel();
    this.mode = 'explore';
    this.lastRegion = null;
    this.r.updateChunks(this.world, p.x, p.z, 400);
    this.ui.showHUD();
    v.start();
  }
  // Back up the tunnels with the expedition, out at Feo Jera's barricade (world/dwarfcity.js meta.tunnels): the
  // event is settled as you left it.
  leaveBerkana() {
    const v = this.tomb;
    if (!v?.berkana) return;
    v.clear();
    this.scenes.active = null;
    this.tomb = null;
    this.city = null;
    this.enterCity('dwarves', { x: 165.5, y: 41, z: 20.5, yaw: Math.PI });
    if (v.ev) resolveEvent(this, v.ev.id, true);
    this.advanceTime(20 * HOUR);
    this.autosave('city', true);
    v.afterword();
  }
  tombPeriodic() {
    const pos = this.player.body.pos, rn = this.city.gen.regionName(pos.x, pos.z);
    if (rn !== this.lastRegion) { this.lastRegion = rn; this.ui.region(rn); }
    this.tomb.check();
  }
  // Put the player down at a point (and the party round them), as after being carried somewhere.
  placePlayer(at, yaw, o = {}) {
    const p = this.player.body.pos, from = { x: p.x, y: p.y, z: p.z };
    p.x = at.x + 0.5; p.z = at.z + 0.5;
    p.y = this.world.surfaceY(Math.floor(p.x), Math.floor(p.z), at.y ?? p.y, 4, 8) ?? this.world.surfaceY(Math.floor(p.x), Math.floor(p.z));
    if (yaw != null) this.player.yaw = yaw;
    this.player.body.vel = { x: 0, y: 0, z: 0 };
    // (the figures are moved with the bodies: a fight that starts at once stops the world being drawn afresh, and
    // would leave them where they stood before: #417)
    const moved = (m, a, b) => { if (m?.position) { m.position.x += b.x - a.x; m.position.y += b.y - a.y; m.position.z += b.z - a.z; } };
    moved(this.player.model, from, p);
    if (yaw != null && this.player.model?.rotation) this.player.model.rotation.y = yaw;
    for (const [i, e] of [...this.entities.comp.values()].entries()) {
      if (this.S.companions[e.compId]?.waitAt) continue;
      if (this.tomb) { // (walls all round: a free spot they can reach you from, game/heels.js)
        const q = this.entities.besideMe(e.slot ?? i, e), was = { ...e.body.pos };
        Object.assign(e.body.pos, q); e.body.vel = { x: 0, y: 0, z: 0 }; e.heel = null; e.lost = 0;
        moved(e.model, was, e.body.pos);
        continue;
      }
      const a = i * 1.3 + 2, x = p.x + Math.sin(a) * 1.6, z = p.z + Math.cos(a) * 1.6, was = { x: e.body.pos.x, y: e.body.pos.y, z: e.body.pos.z };
      e.body.pos.x = x; e.body.pos.z = z; e.body.pos.y = this.world.surfaceY(Math.floor(x), Math.floor(z), p.y, 3, 6) ?? p.y; e.body.vel = { x: 0, y: 0, z: 0 };
      moved(e.model, was, e.body.pos);
    }
    this.horseAlong(from, o);
  }
  // Your horse goes where you go: to an event you hurry off to, a fight you are put into, wherever a scene moves you
  // on. Ridden, you stay in the saddle; tied up near where you stood, it is led along and tied up beside you; and if
  // where you are put is indoors, it waits just outside. Teleportation and the guild ring take it along the same way.
  // It is left behind only when you are carried off without it: jailed, or beaten and dragged away (those move you
  // without placePlayer, or say o.leaveHorse), or put down on another map it did not come to (mapSwap, with no horseCame).
  // Is your horse with you at this spot: under you, or tied up near where you stand (horseAlong takes it along)?
  horseWithYou(from = this.player.body.pos) {
    const h = this.S?.horse;
    if (!h || this.tomb || (this.mapSwap && !this.horseCame)) return false;
    return !h.wait || (HR.waitMap(h) === this.mapKey() && Math.hypot(h.wait.x - from.x, h.wait.z - from.z) <= HORSE_WITH_YOU);
  }
  horseAlong(from, o = {}) {
    const S = this.S, h = S?.horse, p = this.player.body.pos;
    if (!h || o.leaveHorse || this.tomb || (this.mapSwap && !this.horseCame)) return;
    if (Math.hypot(p.x - from.x, p.z - from.z) < 6) return; // a step: it is where it was
    if (!this.horseWithYou(from)) return; // left elsewhere: it waits there
    this.horsePut(!h.wait, this.lastRide || from);
  }
  // Your horse, set down where you are now: you in the saddle if you rode, else tied up beside you; put down indoors, it
  // waits just outside (or, with no room out there, at `else_`, where you last rode it).
  horsePut(ridden, else_ = null) {
    const h = this.S.horse, p = this.player.body.pos;
    this.intKey = null;
    const inside = this.interior();
    if (ridden && !inside) { h.wait = null; this.lastRide = this.horseSpot(p); return; }
    const out = inside ? this.outsideOf(inside.box, p) : this.besideYou(p);
    if (!out) { if (ridden) { h.wait = else_?.m ? { ...else_ } : this.horseSpot(else_ || p, 'world'); this.riding = false; this.lastRide = null; } return; } // nowhere for it here
    h.wait = this.horseSpot(out); this.riding = false; this.lastRide = null;
  }
  // Setting out for another land (a foreign nation, the long road, your own land, the north of the Holy Kingdom, Trap
  // Trick's places) and coming home: every one of them is a map of its own, and your horse comes with you if you are on
  // its back or it is tied up near you. Each way onto a map calls horseLeaves first, while you still stand on the old
  // one, and horseLands with what it said once you stand on the new. Not into or out of the Tomb or Feo Berkana, not when
  // a save is loaded (it is where the save says), and not when you are carried off (this.horseStays).
  horseLeaves() {
    const h = this.S?.horse;
    this.mapSwap = true; this.horseCame = null;
    if (!h || this.loading) return null;
    const from = this.mapKey(), p = this.player.body.pos, L = this.lastRide;
    if (!h.wait && (this.tomb || this.horseStays || (L && ((L.m || 'world') !== from || Math.hypot(p.x - L.x, p.z - L.z) > 6)))) this.dismount(null);
    if (this.tomb || this.horseStays) return null;
    if (!h.wait) return { how: 'ridden', from };
    return HR.waitMap(h) === from && Math.hypot(h.wait.x - p.x, h.wait.z - p.z) <= HORSE_WITH_YOU ? { how: 'tied', from } : null;
  }
  horseLands(came) {
    const h = this.S?.horse;
    if (!h || !came || came.from === this.mapKey()) return; // (the same land drawn again: it stands where it stood)
    this.horseCame = came.how;
    if (this.convoy?.spawned() && (this.aboard || came.how === 'tied')) { h.wait = { ...this.horseSpot(this.player.body.pos), tow: true }; this.riding = false; this.lastRide = null; this.horseTow(h); return; } // behind the coach or your wagon
    this.horsePut(came.how === 'ridden');
  }
  // Somewhere just outside a building's walls, nearest the spot given, where a horse can stand.
  outsideOf(box, p) {
    const W = this.world, c = [[box.x0 - 1.5, p.z], [box.x1 + 0.5, p.z], [p.x, box.z0 - 1.5], [p.x, box.z1 + 0.5]];
    c.sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.z) - Math.hypot(b[0] - p.x, b[1] - p.z));
    for (const [x, z] of c) for (let k = 0; k < 4; k++) {
      const sx = x + (k % 2 ? 1 : 0) * Math.sign(x - p.x || 1), sz = z + (k > 1 ? 1 : 0) * Math.sign(z - p.z || 1);
      const y = W.surfaceY(Math.floor(sx), Math.floor(sz), p.y, 3, 4);
      if (y == null || W.isWater(Math.floor(sx), Math.floor(y), Math.floor(sz)) || !bodyFits(W, sx, y, sz)) continue;
      let roof = false;
      for (let dy = 2; dy <= 16 && !roof; dy++) if (W.isSolid(Math.floor(sx), Math.floor(y) + dy, Math.floor(sz))) roof = true;
      if (!roof) return { x: sx, y, z: sz };
    }
    return null;
  }
  // A fight in a foreign city (the arena, the tunnels): fought, then back to the city.
  abroadBattle(o, after) {
    this.ui.close?.(true);
    this.endTalk();
    this.mode = 'explore';
    // in a city you walk, an arena bout is fought on the arena's sand, in front of whoever is in the stands
    const arena = this.city && o.meta?.arena && this.world.plan.meta.arena;
    if (arena) this.placePlayer(arena.fight, Math.PI / 2);
    else if (this.city && o.at) this.placePlayer(o.at, o.atYaw ?? 0); // a fight with its own ground in the city (the dwarves' outer tunnels)
    this.startBattle({ ...o, from: arena ? { x: arena.fight.x + 6, z: arena.fight.z } : o.from, onEnd: (res, b) => { if (after) after(res, b); setTimeout(() => { if (this.S.abroad && !this.S.dead && !this.city) { this.mode = 'abroad'; this.ui.openAbroad(); } }, 0); } });
  }

  // ------------------------------------------------------------------ the arenas (rpg/arena.js)
  // Who fought a fight alone (meta.solo): you, or the companion it was (meta.as: their own tournament match).
  soloChars(meta) {
    const c = meta?.as ? this.S.companions?.[meta.as] : null;
    return [c || this.S.player];
  }
  // Who fights, and at what level: your party (or you alone for single combat and the tournament).
  arenaSide(solo = false) {
    const chars = solo ? [this.S.player] : this.partyChars().filter((c) => !c.mission);
    return { L: chars.reduce((a, c) => a + CH.totalLevel(c), 0) / chars.length, P: chars.length, Lsolo: CH.totalLevel(this.S.player) };
  }
  // A fight on the arena's own floor: you walk out onto the sand and your foes come in from the far side. after(res)
  // runs once it is over (the battle's own end has already taught you what it taught).
  // Who is in the stands round a fight on the sand (the arena's crowd, sched 'arena': sim/cityfolk.js): the battle
  // view makes them answer it (rpg/crowd.js).
  crowdNear(at, r = 45) {
    const S = this.S;
    return this.entities.list.filter((e) => e.kind === 'npc' && S.npcs[e.npcId]?.sched === 'arena' && S.npcs[e.npcId]?.alive !== false && !e.battleHidden && Math.hypot(e.body.pos.x - at.x, e.body.pos.z - at.z) < r);
  }
  // After one of your fights on the sand, won or lost: back in front of the arena's master (who keeps the card at the
  // gate), turned to face them. Returns whether you were moved: not when that arena is not the one here (a city you
  // do not walk), or you are dead or already in another fight.
  // (the ladder that stands on the sand, world plans' meta.arena.ladder: two steps in front of it, if it was there that
  // you called for the fight: ui.js openArena o.only)
  arenaSpot(id) {
    const S = this.S, M = this.world.plan.meta.arena;
    if (!M?.gate || (M.id || 'arwintar') !== id) return null;
    if (this.ui?.arOnly === true && M.ladder) {
      const L = M.ladder, dx = Math.sign(M.floor.x - L.x), dz = Math.sign(M.floor.z - L.z), alongX = Math.abs(M.floor.x - L.x) >= Math.abs(M.floor.z - L.z);
      const spot = { x: L.x + (alongX ? dx * 2 : 0), y: L.y, z: L.z + (alongX ? 0 : dz * 2) };
      return { ...spot, yaw: Math.atan2(L.x - spot.x, L.z - spot.z) };
    }
    const master = this.entities?.list?.find((e) => { const n = e.kind === 'npc' && S.npcs[e.npcId]; return n && n.alive !== false && (n.arena === id || n.venue === 'arena') && Math.hypot(e.body.pos.x - M.gate.x, e.body.pos.z - M.gate.z) < 10; });
    const at = master ? master.body.pos : { x: M.gate.x + 0.5, z: M.gate.z + 0.5 };
    // two steps from them, on the side the way out is (M.out), on open ground
    const ux = M.out ? M.out.x - M.gate.x : 1, uz = M.out ? M.out.z - M.gate.z : 0, d = Math.hypot(ux, uz) || 1;
    for (const k of [2, 1.5, 3, 1]) {
      const spot = { x: Math.floor(at.x + (ux / d) * k), y: M.gate.y, z: Math.floor(at.z + (uz / d) * k) };
      const y = this.world.surfaceY(spot.x, spot.z, M.gate.y, 3, 3);
      if (y == null || Math.abs(y - M.gate.y) > 1.5) continue;
      return { ...spot, y, yaw: Math.atan2(at.x - (spot.x + 0.5), at.z - (spot.z + 0.5)) };
    }
    return { x: M.gate.x, y: M.gate.y, z: M.gate.z, yaw: null };
  }
  arenaReturn(id) {
    if (this.S.dead || this.mode !== 'explore') return false;
    const spot = this.arenaSpot(id);
    if (!spot) return false;
    this.placePlayer(spot, spot.yaw);
    if (this.camera && spot.yaw != null) this.camera.yaw = spot.yaw + Math.PI; // (the camera behind you, the master ahead)
    return true;
  }
  // How full the stands are for a fight there (rpg/crowd.js attendance): a tournament's by its round, the gauntlet's by
  // the fight, the champion's always full, the day's card by how well the crowd knows you. And (arenaNext) for the fight
  // that is still to come, while a gauntlet or a tournament of yours is going on.
  arenaDraw(id, o = {}) {
    const S = this.S, c = o.cup ? ARN.cupState(S, id) : null;
    if (c) return CRW.attendance('cup', { round: c.round, rounds: ARN.cupRounds(c).length });
    if (o.mode === 'gauntlet') return CRW.attendance('gauntlet', { fight: o.wave });
    if (o.mode === 'champion') return CRW.attendance('champion');
    return CRW.attendance('card', { rank: ARN.rankOf(ARN.rec(S, id).fame) });
  }
  arenaNext(id) {
    const S = this.S, h = hourOf(S.t), r = S.arenas?.[id];
    if (!r || h < 7 || h >= 23) return 0;
    const c = ARN.cupState(S, id), g = ARN.gauntletState(S, id);
    return Math.max(c && c.champion == null && (!c.out || c.watching) ? this.arenaDraw(id, { cup: true }) : 0, g && g.wave > 0 && g.wave < ARN.GAUNTLET_WAVES ? CRW.attendance('gauntlet', { fight: g.wave + 1 }) : 0);
  }
  arenaFight(id, o, after) {
    const A = ARN.ARENAS[id], M = this.world.plan.meta.arena;
    this.ui.close?.(true);
    this.endTalk();
    this.mode = 'explore';
    const here = M && (M.id || 'arwintar') === id;
    if (here) this.placePlayer(M.fight, Math.PI / 2);
    const from = here ? (M.from || { x: M.fight.x + 6, z: M.fight.z }) : undefined;
    // (o.as: one of your companions fights it alone, as in their own match of a tournament; o.enemies: the foes as
    // battle units already, one of your own among them)
    const meta = { arena: id, solo: !!o.solo, as: o.as || null, cup: !!o.cup, lethal: false, crowd: CRW.newCrowd(), attend: this.arenaDraw(id, o) };
    const started = this.startBattle({ enemies: o.enemies || ARN.foeUnits(o.foes), title: `${A.short}: ${o.title}`, solo: !!o.solo, as: o.as || null, canFlee: false, from, meta, onEnd: (res) => {
      // off the sand and back in front of the master, won or lost (a loss is carried there: Game.defeat)
      if (here) this.arenaReturn(id);
      after?.(res);
      // what the stands made of it (rpg/crowd.js): coins thrown onto the sand, and fame, for a show
      const got = CRW.crowdPurse(meta.crowd, o.prize, res.state === 'victory');
      if (got.text) {
        this.S.coin += got.coin;
        if (got.fame) ARN.rec(this.S, id).fame += got.fame;
        if (got.coin) this.sfx('coin');
        this.journal(`${got.text} at ${A.name}${got.coin || got.fame ? `: ${[got.coin ? fmtCoins(got.coin) : null, got.fame ? `${got.fame} fame` : null].filter(Boolean).join(', ')}` : ''}.`, true);
      }
      // abroad without a city to walk (an old save), the arena screen is where you stand: back to it
      setTimeout(() => { if (this.S.abroad && !this.S.dead && !this.city && this.mode === 'explore' && !this.ui.modal) this.ui.openArena(id); }, 950);
    } });
    return started;
  }
  // Watching a bout from the stands (the wagers' card and the tournament's other matches, rpg/arena.js): two sides
  // that are not you fight it out on the arena floor in the battle view, every unit played by the same AI as in a
  // fight of yours, while you sit in the crowd. What you see is the bout: o.onDone({ winner: 'a' | 'b', rounds,
  // decision }) settles whatever rides on it. o: { title, nameA, nameB, note, seed, onDone }.
  // Not only the arenas': o.units { a, b } are the two sides as battle units already (the Tomb's Amphitheatre, the
  // workers' night: game/tomb.js), fought on the floor round o.mid, watched from o.seat, and with o.bell false to
  // the end, with no bell and no judges. o.battle: a bout already on, taken up where it stands (a live match of the
  // Ranked Ladder, game/pglive.js; o.live { over(), n }: you may leave it, and it is not skipped before it is over).
  // o.practice: a practice fight among your own (game/practice.js), which you may stop when you like.
  spectateBout(id, A, B, o = {}) {
    const S = this.S, M = this.world.plan.meta.arena;
    this.ui.close?.(true);
    this.endTalk();
    if (this.aboard) this.aboard.alight();
    this.mode = 'explore';
    const here = !o.mid && M && (M.id || 'arwintar') === id;
    const mid = o.mid || (here ? M.fight : { x: this.player.body.pos.x, y: this.player.body.pos.y, z: this.player.body.pos.z });
    // a seat on your side of the floor, looking down at it
    let seat = o.seat || null;
    if (seat) this.placePlayer(seat, Math.atan2(mid.x - seat.x, mid.z - seat.z));
    else if (here && M.seats?.length) {
      const side = M.from || { x: M.fight.x + 6, z: M.fight.z }, far = { x: mid.x + (side.x - mid.x) * 4, z: mid.z + (side.z - mid.z) * 4 };
      seat = M.seats.reduce((best, s) => (Math.hypot(s.x - far.x, s.z - far.z) < Math.hypot(best.x - far.x, best.z - far.z) ? s : best), M.seats[0]);
      this.placePlayer(seat, Math.atan2(mid.x - seat.x, mid.z - seat.z));
    }
    // (o.flat: a level floor, nothing in the way, the ground at mid.y: the fight is the very one rpg/arena.js
    // boutUnseen fights unseen, turn for turn: game/coopaway.js)
    const grid = o.flat ? ARN.flatFloor(Math.floor(mid.x), Math.floor(mid.z), Math.floor(mid.y)) : gridFromWorld(this.world, Math.floor(mid.x), Math.floor(mid.z), Math.floor(mid.y), 13, 11);
    const c = ARN.boutCentre(grid, mid);
    connectGrid(grid, c.x, c.z);
    // the two sides come out at either end of the floor, as in rpg/arena.js simulate
    const a = o.battle ? o.battle.units : o.units ? o.units.a : ARN.foeUnits(A, 'ally', { controlled: false }), b = o.battle ? [] : o.units ? o.units.b : ARN.foeUnits(B, 'enemy');
    // (those who are standing in the world already, u.ent, start where they stand, as in a fight of yours)
    const hintAt = (u) => (u.ent ? { x: Math.floor(u.ent.body.pos.x) - grid.ox, z: Math.floor(u.ent.body.pos.z) - grid.oz } : null);
    const battle = o.battle ? ARN.moveFloor(o.battle, mid) : ARN.boutBattle(grid, c, a, b, { hintAt, seed: o.seed ?? ((S.t | 0) ^ 0x5b), title: o.title, sun: o.sun ?? this.battleCtx().sun, noSteal: !!o.noSteal });
    battle.meta = { ...(id ? { arena: id, attend: o.attend ?? CRW.attendance('wager') } : {}), spectate: { nameA: o.nameA || ARN.foeNames(A), nameB: o.nameB || ARN.foeNames(B), note: o.note || '', bell: o.bell !== false, from: o.from || null, play: !!o.play, live: o.live || null, practice: !!o.practice } };
    if (o.flat) battle.meta.flat = 1; // (it can be drawn on any level floor: game/coopbattle.js, a player watching)
    if (o.title) battle.title = o.title;
    // (o.play: a bout of yours, not one you watch: side a is yours to move, by hand or on Auto, as in any fight of
    // yours; the Ranked Ladder, game/pground.js fight)
    if (o.play) for (const u of a) u.controlled = true;
    battle.onEnd = o.onDone;
    this.battleCut = o.cut || null; // a room's walls cut away over head height, as in startBattle
    this.battle = battle;
    this.mode = 'battle';
    this.input.clearMove();
    this.clearFloor(battle, mid.y, new Set([...a, ...b].map((u) => u.ent).filter(Boolean)), !o.mid || !!o.practice, here && !!seat);
    this.ui.hideHUD();
    if (o.mates) this.coop.battle.beginBout(battle, o.mates); // (friends' characters among your four: they fight it with you, game/pgmates.js)
    this.battleView.start(battle, o.battle ? { resume: true } : {});
    // the camera starts from your side of the floor
    if (seat) this.battleView.camYaw = this.battleView.camYawT = Math.atan2(seat.x - mid.x, seat.z - mid.z);
  }
  endSpectate(battle) {
    this.battleView.end();
    this.mode = 'explore';
    for (const e of this.hidden || []) { e.battleHidden = false; e.model.visible = true; }
    this.hidden = [];
    this.player.model.visible = true;
    if (this.battle === battle || this.battle === battle.coopOf) this.battle = null;
    const sp = battle.meta.spectate;
    // (another player was watching your bout, and it ended at the bell: that is the judges' to call, not the battle's)
    if (battle.coop && battle.coop.owner === this.coop?.meKey && battle.state === 'active') this.coop.battle.bye(battle);
    battle.onEnd?.({ left: !!sp.left, turn: battle.turn, winner: sp.winner, rounds: sp.rounds, decision: !!sp.decision, watched: true, tally: ARN.boutTally(battle) });
    if (this.mode !== 'dead' && this.mode !== 'battle') this.ui.showHUD();
  }
  // What a win paid: coin, marks, fame and any prize, into your purse and the journal.
  arenaPay(id, got, what) {
    const S = this.S, A = ARN.ARENAS[id];
    if (!got) return '';
    if (got.coin) S.coin += got.coin;
    for (const it of got.items || []) CH.invAdd(S.inv, it, 1);
    const bits = [got.coin ? fmtCoins(got.coin) : null, got.marks ? `${got.marks} arena marks` : null, got.fame ? `${got.fame} fame` : null, ...(got.items || []).map((it) => ITEMS[it]?.name)].filter(Boolean);
    const text = `${what} at ${A.name}${bits.length ? `: ${bits.join(', ')}` : ''}.`;
    this.journal(text, true);
    return text;
  }
  // Backing yourself (rpg/arena.js backSelf): a stake on your own fight, at the odds the house gives you from sizing
  // you up (the danger rating's reckoning). Returns { bet } or { err }.
  // (o.enemies: the foes as battle units already; o.as: the companion of yours who fights it, in a tournament)
  arenaBack(id, foes, solo, stake, o = {}) {
    if (!stake) return { bet: null };
    const t = this.threat(o.enemies || ARN.foeUnits(foes), [], { solo, as: o.as, sport: true, arena: true }), bet = ARN.backSelf(this.S, id, stake, t?.edge);
    if (typeof bet === 'string') return { err: bet };
    const who = o.as ? this.S.companions?.[o.as]?.name : null;
    this.journal(`You put ${fmtCoins(stake)} on ${who || 'yourself'} at ${ARN.ARENAS[id].name}; the house pays ${bet.pays}× if ${who ? 'they win' : 'you win'}.`);
    return { bet };
  }
  arenaBackSettle(id, bet, won) {
    const r = ARN.backSelfSettle(this.S, id, bet, won);
    if (!r) return;
    if (r.hit) { this.sfx('coin'); this.journal(`The house paid you ${fmtCoins(r.pay)} on your stake of ${fmtCoins(r.stake)} on yourself.`); }
    else this.journal(`Your stake of ${fmtCoins(r.stake)} on yourself is the house's.`);
  }
  // The fights themselves, from the arena screen (ui.js openArena). stake: what you put on yourself, if anything.
  arenaOffer(id, key, stake = 0) {
    const S = this.S, side = this.arenaSide(), o = ARN.offers(S, id, side.L, side.P, side.Lsolo).find((x) => x.key === key);
    if (!o) return 'That bout is not on the card.';
    if (o.done) return 'You have fought that one today.';
    if (o.locked) return o.locked + '.';
    const { bet, err } = this.arenaBack(id, o.foes, o.solo, stake);
    if (err) return err;
    this.arenaFight(id, o, (res) => {
      if (res.state === 'victory') this.arenaPay(id, ARN.won(S, id, o), `You won your ${ARN.MODES[o.mode].name.toLowerCase()} (${o.title.replace(/^[^:]*: /, '')})`);
      else ARN.lost(S, id, o);
      this.arenaBackSettle(id, bet, res.state === 'victory');
    });
    return null;
  }
  // The house's price for backing yourself through the gauntlet to fight `target` (rpg/arena.js gauntletOdds): you
  // and your side sized up against each of the fights to come. Returns { p, pays }.
  gauntletPrice(id, target) {
    const S = this.S, side = this.arenaSide(), edges = [];
    for (let k = 1; k <= target; k++) { const w = ARN.gauntletWave(S, id, side.L, side.P, k); edges.push(this.threat(ARN.foeUnits(w.foes), [], { sport: true, arena: true })?.edge || 0); }
    const p = ARN.gauntletOdds(edges);
    return { p, pays: ARN.gauntletPays(p), edges };
  }
  // back: { stake, target } to back yourself through it, before the first fight (rpg/arena.js gauntletBack).
  arenaGauntlet(id, back = null) {
    const S = this.S, st = ARN.gauntletState(S, id), A = ARN.ARENAS[id];
    if (ARN.gauntletLeft(S, id)) { this.arenaGauntletCash(id, true); return 'You left the sand too long: the master paid you the pot and closed your gauntlet.'; }
    if (back?.stake && st?.wave) return 'Bets on the gauntlet are taken before the first fight.';
    if (back?.stake && S.coin < back.stake) return 'You don\'t have that much.';
    if (!st) { const err = ARN.gauntletStart(S, id); if (err) return err; }
    if (back?.stake) {
      const b = ARN.gauntletBack(S, id, back.target, back.stake, this.gauntletPrice(id, back.target).edges);
      if (typeof b === 'string') return b;
      this.journal(`You put ${fmtCoins(b.stake)} on yourself to win through to fight ${b.target} of the gauntlet at ${A.name}; the house pays ${b.pays}×.`);
    }
    const g = ARN.gauntletState(S, id), side = this.arenaSide(), wave = ARN.gauntletWave(S, id, side.L, side.P, g.wave + 1);
    this.arenaFight(id, wave, (res) => {
      const r = ARN.gauntletResult(S, id, wave, res.state === 'victory');
      if (!r) return;
      const bet = r.bet || r.lostBet;
      if (bet) { if (bet.hit) { this.sfx('coin'); this.journal(`You won through to fight ${bet.target} of the gauntlet: the house paid you ${fmtCoins(bet.pay)} on your stake of ${fmtCoins(bet.stake)}.`, true); } else this.journal(`Your stake of ${fmtCoins(bet.stake)} on reaching fight ${bet.target} of the gauntlet is the house's.`); }
      if (r.lost != null) { this.journal(`You fell in the gauntlet at ${A.name}, fight ${wave.wave} of ${ARN.GAUNTLET_WAVES}, and lost the pot of ${fmtCoins(r.lost)}.`, true); return; }
      if (r.done) { this.arenaPay(id, r, `You ran the whole gauntlet`); return; }
      setTimeout(() => { if (this.mode === 'explore') this.ui.openArena(id, null, 'gauntlet'); }, 900); // the next fight, or the pot
    });
    return null;
  }
  arenaGauntletCash(id, left = false) {
    const got = ARN.gauntletCash(this.S, id);
    if (!got) return;
    this.arenaPay(id, got, `${left ? 'You walked off the sand and were paid' : 'You took'} the gauntlet's pot after ${got.waves} fight${got.waves === 1 ? '' : 's'}`);
    if (got.lostBet) this.journal(`Your stake of ${fmtCoins(got.lostBet.stake)} on reaching fight ${got.lostBet.target} of the gauntlet is the house's.`);
  }
  // The tournament (rpg/arena.js): first the names you put down (o.who: 'player' and the ids of up to two of your
  // people, from your party, guild or lair; o.size: the draw, 8 or 16), then your matches one at a time (o.key, or the next). Each of yours is a fighter of their own: in their match you
  // play them alone (o.as: 'player' or a companion's id), or watch them fight it on their own (o.how 'watch'), or have
  // it fought out unseen ('result'). In a match between two of yours you pick which you play, and the other fights you
  // as they would anyone. stake: what you put on the one you play.
  arenaCup(id, stake = 0, watch = false, o = {}) {
    const S = this.S, A = ARN.ARENAS[id];
    if (!ARN.cupState(S, id)) return this.arenaCupEnter(id, o.who, o.size);
    const nx = o.key ? ARN.cupMine(S, id).find((m) => m.key === o.key) : ARN.cupNext(S, id);
    if (!nx) return ARN.cupNext(S, id) ? 'That match has been fought.' : 'None of yours is left in the tournament.';
    // one of yours who is no longer yours to send (dead, gone, away with a caravan) does not come out: the match goes
    // to the other
    const gone = [nx.a, nx.b].filter((x) => ARN.cupOwn(x) && !this.cupHere(x));
    if (gone.length) {
      const loser = gone[0] === nx.a ? 'a' : 'b';
      this.journal(`${gone[0].name} is not here to fight ${nx.name} of ${A.cup.name}: the match goes to ${(loser === 'a' ? nx.b : nx.a).name}.`, true);
      this.arenaCupDone(id, nx.key, loser === 'a' ? 'b' : 'a', {});
      return null;
    }
    // the matches of this round you have money on are fought before yours, and you watch them from the stands
    const open = watch ? ARN.cupBetsOpen(S, id) : [];
    if (open.length) {
      if (stake > 0 && S.coin < stake) return 'You don\'t have that much.';
      this.arenaWatchCup(id, open, () => setTimeout(() => { if (this.mode === 'explore') { const err = this.arenaCup(id, stake, false, { ...o, key: nx.key }); if (err) this.ui.toast(err); } }, 300));
      return null;
    }
    const c = ARN.cupState(S, id), rd = nx.name, Rd = rd.charAt(0).toUpperCase() + rd.slice(1);
    const how = o.how || 'fight';
    if (how === 'watch' || how === 'result') {
      const a = [this.cupUnit(nx.a, 'ally')], b = [this.cupUnit(nx.b, 'enemy')], seed = ARN.cupSeed(c, id, nx.k);
      if (how === 'result') {
        const p = this.player.body.pos, res = ARN.boutUnseen({ x: p.x, y: p.y, z: p.z }, a, b, { seed });
        this.arenaCupDone(id, nx.key, res.winner, res);
        return null;
      }
      this.spectateBout(id, null, null, { attend: this.arenaDraw(id, { cup: true }), units: { a, b }, title: `${A.short}: ${Rd}`, nameA: nx.a.name, nameB: nx.b.name, note: `${ARN.cupOwn(nx.a) && ARN.cupOwn(nx.b) ? 'both yours' : 'yours'}, fighting it on their own`, seed, onDone: (r) => this.arenaCupDone(id, nx.key, r.winner, { ...r, watched: true }) });
      return null;
    }
    // you play one of yours: the one asked for, or yours in it (the first, when both are)
    const side = o.as ? (nx.a.char === o.as ? 'a' : nx.b.char === o.as ? 'b' : null) : nx.mine === 'b' ? 'b' : 'a';
    if (!side) return 'They are not in that match.';
    const me = side === 'a' ? nx.a : nx.b, opp = side === 'a' ? nx.b : nx.a, as = me.char && me.char !== 'player' ? me.char : null;
    if (!ARN.cupOwn(me)) return 'That one is not yours to play.';
    if (!this.cupWithYou(me)) return `${me.name} is not in your party here: you can watch them fight it, or have it fought, but not play them.`;
    const ownOpp = ARN.cupOwn(opp), enemies = ownOpp ? [this.cupUnit(opp, 'enemy')] : ARN.foeUnits([opp]);
    const { bet, err } = this.arenaBack(id, ownOpp ? [] : [opp], true, stake, { enemies: ownOpp ? [this.cupUnit(opp, 'enemy')] : null, as });
    if (err) return err;
    const started = this.arenaFight(id, { title: `${A.cup.name}, ${rd}: ${opp.name}${as ? ` (${me.name} fights)` : ''}`, foes: ownOpp ? [] : [opp], enemies, solo: true, as, cup: true }, (res) => {
      this.arenaBackSettle(id, bet, res.state === 'victory');
      this.arenaCupDone(id, nx.key, res.state === 'victory' ? side : side === 'a' ? 'b' : 'a', {});
    });
    if (started === null) { if (bet) S.coin += bet.stake; return 'That match cannot be fought from here.'; }
    return null;
  }
  // Put the names down (rpg/arena.js cupEnter): up to two of yours (you, your party, your guild, your lair), a fee
  // each, in a draw of 8 or 16.
  arenaCupEnter(id, who = ['player'], size = 8) {
    const S = this.S, A = ARN.ARENAS[id];
    const picked = pickChars(this, who || ['player']);
    if (!picked.length) return 'Put at least one name down.';
    const L = picked.reduce((t, ch) => t + CH.totalLevel(ch), 0) / picked.length;
    const err = ARN.cupEnter(S, id, L, picked.includes(S.player) ? S.player.name : null, picked.filter((ch) => ch !== S.player).map((ch) => ({ char: ch.id, name: ch.name })), size);
    if (err) return err;
    const fee = ARN.cupState(S, id).fee, names = picked.map((ch) => (ch === S.player ? 'your own name' : `${ch.name}'s`));
    const said = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
    this.journal(`You paid ${fmtCoins(fee)}${picked.length > 1 ? ' in fees' : ''} and put down ${said} for ${A.cup.name}.`);
    return null;
  }
  // One of your tournament fighters (a slot of the draw): their character, and whether they are with you to fight.
  cupChar(slot) {
    if (!ARN.cupOwn(slot)) return null;
    const S = this.S;
    return slot.char === 'player' || (slot.you && !slot.char) ? S.player : S.companions?.[slot.char] || Object.values(S.companions || {}).find((c) => c?.id === slot.char) || null;
  }
  // still yours to send (on your roster: game/pground.js rosterOf), and with you to play
  cupHere(slot) { const ch = this.cupChar(slot); return !!ch && rosterOf(this).includes(ch); }
  cupWithYou(slot) { const ch = this.cupChar(slot); return !!ch && this.partyChars().includes(ch); }
  // A fighter of the draw as a battle unit on a side: a gladiator as the house builds them, or one of yours as they
  // are, fresh from the priests (a copy: whatever happens to it in a fight they do not play is the match's alone).
  cupUnit(slot, side = 'ally') {
    if (!ARN.cupOwn(slot)) return ARN.foeUnits([slot], side, side === 'ally' ? { controlled: false } : {})[0];
    const c = JSON.parse(JSON.stringify(this.cupChar(slot)));
    CH.freshen(c);
    const uid = `cup_${slot.char || 'player'}`;
    const u = c.monster && MONSTERS[c.monster] ? this.monsterAlly(c) : unitFromChar(c, side, { controlled: false, ctx: this.battleCtx(), uid });
    u.side = side; u.controlled = false; u.uid = uid;
    return u;
  }
  // One of your matches decided (by you, watched, or unseen): the round goes on, and what one of yours won is paid.
  arenaCupDone(id, key, winSide, res = {}) {
    const S = this.S, A = ARN.ARENAS[id];
    const r = ARN.cupFought(S, id, key, winSide, res);
    if (!r) return;
    for (const l of r.lines) this.journal(l, / paid /.test(l));
    if (r.won) {
      const by = r.won.by && r.won.by !== 'player' ? r.won.name : null;
      this.arenaPay(id, r.won, by ? `${by} won ${A.cup.name} for you` : `You won ${A.cup.name}`);
      this.rumor(`cup_${id}_${dayOf(S.t)}`, by ? `${by}, who fights with ${S.player.name}, won ${A.cup.name} at ${A.name}.` : `${S.player.name} won ${A.cup.name} at ${A.name}.`, id === 'erantel' ? 'erantel' : 'waystation', { offmap: id !== 'erantel' });
    }
    setTimeout(() => { if (this.mode === 'explore' && !this.ui.modal) this.ui.openArena(id, null, 'cup'); }, 900);
  }
  // A bet on a bout of today's card (or none: side null, stake 0), watched from the stands: the bout you see decides
  // it. With watch off it is fought out unseen at once (rpg/arena.js wager).
  arenaWager(id, key, side, stake, watch = true) {
    const S = this.S, A = ARN.ARENAS[id], L = this.arenaSide().L;
    if (!watch) {
      const res = ARN.wager(S, id, L, key, side, stake);
      if (typeof res === 'string') return res;
      this.wagerJournal(id, res);
      return null;
    }
    const o = ARN.wagerOpen(S, id, L, key, side, stake);
    if (typeof o === 'string') return o;
    const { W, bet } = o, backed = bet && (bet.side === 'a' ? W.nameA : W.nameB);
    this.spectateBout(id, W.a, W.b, { title: `${A.short}: ${W.title}`, nameA: W.nameA, nameB: W.nameB, note: bet ? `your ${fmtCoins(bet.stake)} on ${backed} pays ${ARN.payAt(bet.p)}×` : 'no bet on it', seed: ARN.boutSeed(S, id, key), onDone: (r) => {
      this.wagerJournal(id, ARN.wagerSettle(S, id, W, bet, r.winner, r));
      setTimeout(() => { if (this.mode === 'explore' && !this.ui.modal) this.ui.openArena(id, null, 'wager'); }, 900);
    } });
    return null;
  }
  wagerJournal(id, res) {
    const A = ARN.ARENAS[id], how = `${res.winner} beat ${res.loser}${res.decision ? ' on the judges\' decision' : ''}`;
    if (!res.stake) { this.journal(`You watched the ${res.title.toLowerCase()} at ${A.name}: ${how}.`); return; }
    this.sfx(res.hit ? 'coin' : 'error');
    this.journal(`You bet ${fmtCoins(res.stake)} on the ${res.title.toLowerCase()} at ${A.name}. ${how}: ${res.hit ? `you won ${fmtCoins(res.pay)}` : 'you lost your stake'}.`, true);
  }
  // Matches of the tournament watched from the stands one after another (keys of this round), each one's result
  // standing for the round (rpg/arena.js cupDecide); then done(). Left part-way (a menu opened), the rest wait.
  arenaWatchCup(id, keys, done) {
    const S = this.S, A = ARN.ARENAS[id], c = ARN.cupState(S, id);
    const key = keys.find((k) => ARN.cupPair(S, id, k));
    if (!c || !key) { done?.(); return; }
    const [fa, fb] = ARN.cupPair(S, id, key), bet = c.bets?.[key], rest = keys.filter((x) => x !== key && ARN.cupPair(S, id, x));
    const rd = ARN.cupRoundName(c), note = [bet ? `your ${fmtCoins(bet.stake)} on ${bet.name} pays ${ARN.payAt(bet.p)}×` : '', rest.length ? `${rest.length} more match${rest.length === 1 ? '' : 'es'} after this` : ''].filter(Boolean).join(' · ');
    this.spectateBout(id, [fa], [fb], { attend: this.arenaDraw(id, { cup: true }), title: `${A.short}: ${rd.charAt(0).toUpperCase() + rd.slice(1)}`, nameA: fa.name, nameB: fb.name, note, seed: ARN.cupSeed(c, id, +key.split(':')[1]), onDone: (r) => {
      ARN.cupDecide(S, id, key, r);
      this.journal(`You watched ${fa.name} against ${fb.name} in ${rd} of ${A.cup.name}: ${r.winner === 'a' ? fa.name : fb.name} won${r.decision ? ' on the judges\' decision' : ''}.`);
      setTimeout(() => { if (this.mode === 'explore' && !this.ui.modal) this.arenaWatchCup(id, rest, done); }, 900);
    } });
  }
  // From the stands, a whole round of the tournament: watched match by match, or (watch off) fought out unseen.
  arenaCupRound(id, watch = true) {
    const S = this.S;
    const settleRound = () => {
      const r2 = ARN.cupWatchRound(S, id);
      if (r2) { for (const l of r2.lines) this.journal(l, / paid /.test(l)); this.sfx(r2.lines.some((l) => / paid /.test(l)) ? 'coin' : 'click'); }
      setTimeout(() => { if (this.mode === 'explore' && !this.ui.modal) this.ui.openArena(id, null, 'cup'); }, watch ? 900 : 0);
    };
    if (!watch) { settleRound(); return; }
    this.arenaWatchCup(id, ARN.cupMatches(S, id).map((m) => m.key), settleRound);
  }
  arenaChampion(id, stake = 0) {
    const S = this.S, A = ARN.ARENAS[id], o = ARN.champion(S, id);
    if (o.locked) return o.locked + '.';
    if (o.done) return o.again - dayOf(S.t) <= 1 ? 'The champion fights again tomorrow.' : `The champion fights again in ${o.again - dayOf(S.t)} days.`;
    const first = !ARN.rec(S, id).champ;
    const { bet, err } = this.arenaBack(id, o.foes, o.solo, stake);
    if (err) return err;
    this.arenaFight(id, o, (res) => {
      this.arenaBackSettle(id, bet, res.state === 'victory');
      const got = ARN.championTried(S, id, res.state === 'victory');
      // win or lose, the champion comes back stronger from it (rpg/arena.js champKit)
      const grew = ARN.champGrew(S, id);
      if (grew) this.journal(`After the bout: ${grew}`, true);
      if (!got) return;
      this.arenaPay(id, got, first ? `You beat ${o.foes[0].name}, the champion, and the crowd tore the place apart` : `You beat ${o.foes[0].name} again`);
      if (!first) return;
      if (id === 'arwintar') { this.factionRep('empire', 10); this.rumor('martial_king', `${S.player.name} beat Go Gin the Martial Lord in the Imperial Arena at Arwintar.`, 'waystation', { offmap: true }); }
      else if (id === 'capital') { this.factionRep('crown', 5); this.rumor('lists_champion', `${S.player.name} unhorsed the King's Lance at the Royal Lists. The capital talks of nothing else.`, 'waystation', { offmap: true }); }
      else { this.factionRep('erantel', 4); this.rumor('proving_champion', `${S.player.name} beat Hilde the Anvil at the Proving Ground, the first to do it in six years.`, 'erantel'); }
    });
    return null;
  }

  // Companion orders: wait somewhere (out of battles and travel) or follow again.
  // Is there a home of yours on this map to send someone to: your house, or the manor on your land? (Asked from another
  // land, or inside the Tomb, "go home" only left them standing where they were.)
  canSendHome() { const S = this.S; return !!((this.city?.estate && this.landManor()) || (S.house && !this.city && this.world?.plan?.buildings[S.house])); }
  companionWait(id, where) {
    const S = this.S, c = S.companions[id];
    if (!c) return;
    let x, y, z, place;
    const landHome = this.city?.estate && this.landManor();
    if (where === 'home' && (landHome || (S.house && !this.city && this.world.plan.buildings[S.house]))) {
      const b = landHome || this.world.plan.buildings[S.house];
      x = b.door.x + 0.5; z = b.door.z + 0.5; y = this.world.surfaceY(Math.floor(x), Math.floor(z)); place = 'your home';
    } else {
      const e = this.entities.comp?.get(id), p = e ? e.body.pos : this.player.body.pos;
      x = p.x; y = p.y; z = p.z; place = this.placeName();
    }
    c.waitAt = { x, y, z, place, city: this.city?.region };
    this.journal(`${c.name} is waiting for you at ${place}.`);
  }
  companionFollow(id) {
    const c = this.S.companions[id];
    if (c) { c.waitAt = null; this.journal(`${c.name} follows you again.`); }
  }
  // Your homes, where a spouse and your children can live: the house in town, and the manor on your land once it
  // stands. [{ id (the building), place, name (as your spouse hears it), land }]
  homes() {
    const S = this.S, out = [];
    if (S.house) out.push({ id: S.house, place: PROPERTIES_PLACE[S.house] || 'erantel', name: 'our home', land: false });
    const mi = EST.lotsOf(S).findIndex((l) => l && l.b === 'manor' && EST.isDone(l));
    if (mi >= 0) out.push({ id: 'est_lot_' + mi, place: 'estate', name: 'the manor on my land', land: true });
    return out;
  }
  isHome(id) { return !!id && this.homes().some((h) => h.id === id); }
  // Your spouse moves into one of your homes (to: its building id; the house in town if you have one, else the
  // manor), and your children with them.
  spouseMoveIn(n, to = this.homes()[0]?.id) {
    const h = this.homes().find((x) => x.id === to);
    if (!h) return;
    n.home = h.id; n.place = h.place; n.bed = 0; n.sched = n.sched === 'guild' ? 'guild' : 'home'; n.work = null; delete n.workAt;
    this.journal(h.land ? `${n.name} has moved into the manor house on your land.` : `${n.name} has moved into your home.`, true);
    for (const k of this.children()) { k.home = h.id; k.place = h.place; }
    this.entities.syncT = 0;
  }

  // ------------------------------------------------------------------ children (rpg/family.js)
  children() { return (this.S.family?.children || []).map((id) => this.S.npcs[id]).filter((k) => k && k.alive); }
  // the children of your married sons and daughters (rpg/family.js): they grow up at their parents' house
  grandkids() { return (this.S.family?.grand || []).map((id) => this.S.npcs[id]).filter((k) => k && k.alive); }
  // and the brothers and sisters you have if you went on as an heir (inherit): they grow up the same way
  kin() { return [...this.children(), ...(this.S.family?.siblings || []).map((id) => this.S.npcs[id]).filter((k) => k && k.alive)]; }
  // Whether you and your spouse can try for a child now: { ok } or { why }.
  familyCan() {
    const S = this.S, sp = S.spouse && S.npcs[S.spouse];
    if (!sp || !sp.alive) return { why: 'You are not married.' };
    const c = FAM.conceivable({ ...S.player, name: S.player.name }, sp);
    if (c.why) return c;
    if (!this.isHome(sp.home)) return { why: `Not until the two of you share a home of your own${this.homes().length ? `: ask ${sp.name} to move in` : ''}.` };
    if (this.children().length + (S.family?.expecting ? 1 : 0) >= FAM.MAX_CHILDREN) return { why: 'Your house is full of children already.' };
    return { ok: true, ...c };
  }
  // A night together at home while you are trying: a chance the child is on the way.
  tryForChild(sp) {
    const S = this.S, F = S.family;
    if (!F?.trying || F.expecting) return false;
    const c = this.familyCan();
    if (!c.ok || Math.random() >= FAM.CONCEIVE) return false;
    const day = dayOf(S.t);
    F.expecting = { since: day, due: day + FAM.GESTATION, carrier: c.carrier === 'a' ? 'player' : sp.id, race: c.race, other: sp.id };
    F.trying = false;
    this.journal(c.carrier === 'a' ? `You are with child. ${sp.name} cannot stop smiling. (Due in ${FAM.GESTATION} days.)` : `${sp.name} is with child. (Due in ${FAM.GESTATION} days.)`, true);
    this.rumor('expecting_' + day, `${S.player.name} and ${sp.name} are expecting a child.`, sp.place);
    return true;
  }
  familyDaily(day) {
    const S = this.S, F = S.family;
    if (!F) return;
    const E = F.expecting;
    if (E) {
      const other = S.npcs[E.other];
      if (E.carrier !== 'player' && (!S.npcs[E.carrier]?.alive)) { F.expecting = null; this.journal('The child you were expecting will never be born.', true); }
      else if (day >= E.due) this.childBorn(E);
      else if (day === E.due - 10) this.journal(E.carrier === 'player' ? 'The child kicks. Ten days to go, more or less.' : `${other?.name || 'Your spouse'} is heavy with the child now: ten days to go, more or less.`);
    }
    // growing up, and (rpg/lifespan.js) growing old
    for (const k of [...this.kin(), ...this.grandkids()]) {
      const st = FAM.stageOf(k, day);
      if (st !== k.stage) {
        const was = k.stage;
        k.stage = st;
        if ((st === 'youth' || st === 'adult') && !k.trade) k.trade = k.grand ? (S.npcs[k.parents?.[0]]?.trade || 'fighter') : (OVERHAUL ? CH.mainJob(S.player) : Object.keys(S.player.classes).find((c) => CLASSES[c]?.tier === 'base')) || 'fighter';
        if (st === 'adult') { k.role = 'villager'; k.grown = day; }
        Object.assign(k, FAM.stageFields(k, st, S.player.name));
        this.entities.respawnNPC(k.id);
        if (was) this.journal(st === 'child' ? `${k.name} is walking and talking now, and out in the street with the other children by day.` : st === 'youth' ? `${k.name} is nearly grown${k.grand ? '' : ': old enough to come with you on the road, if you will have them'}.` : `${k.name} has come of age: grown, with a trade (${CLASSES[k.trade]?.name || 'fighter'}) and a mind of ${k.sex === 'f' ? 'her' : 'his'} own.`, true);
      }
      if (st === 'adult') { this.grownDaily(k, day); if (k.alive) this.ageDaily(k, day); }
    }
  }
  // Old age (rpg/lifespan.js): grey hair and their trade given up, then, in time, death. Not while they are on the
  // road with you.
  ageDaily(k, day) {
    const S = this.S;
    if (k.inParty) return;
    if (!k.old && LIFE.isOld(k, day)) {
      k.old = true; k.oldSince = day;
      k.look = LIFE.greyed(k.look);
      if (k.craft) k.craft.retired = true;
      Object.assign(k, FAM.stageFields(k, 'adult', S.player.name));
      this.entities.respawnNPC?.(k.id);
      this.journal(`${k.name} is ${LIFE.ageLabel(k, day)} now, and grey${k.craft ? `, and has given up ${k.sex === 'f' ? 'her' : 'his'} work` : ''}.`);
    }
    if (k.old && Math.random() < LIFE.deathChance(k, day)) this.kinDiesOld(k, day);
  }
  kinDiesOld(k, day) {
    const S = this.S, m = k.wed && S.npcs[k.wed];
    this.npcDie(k.id, 'age');
    if (k.alive) return;
    if (m) { m.wed = null; remember(m, day, `${k.name.split(' ')[0]} died, old, in our bed`, { aff: 0 }); }
    if (S.spouse && S.npcs[S.spouse]?.alive) remember(S.npcs[S.spouse], day, `${k.name.split(' ')[0]} died of old age`, { aff: 0 });
    this.journal(`${k.name} has died of old age, ${LIFE.ageLabel(k, day)} years old, at home in ${this.placeLabel(k.place)}.`, true);
    this.rumor('kindied_' + k.id, `${k.name}, of ${S.player.name}'s family, has died of old age.`, k.place);
  }
  // A trade (rpg/family.js masterFor): taken on by someone of it in the town where they live.
  childTrade(k, day) {
    const S = this.S, m = FAM.masterFor(k, S.npcs, day);
    if (!m) return false;
    const R = ROLE_INFO[m.role] || {};
    k.craft = { role: m.role, master: m.id, since: day, title: `Apprentice ${(R.title || m.role).toLowerCase()}`, trade: R.title || m.role, sched: m.sched || R.sched || 'villager', work: m.work || null, workAt: m.workAt ? { ...m.workAt } : null, place: k.place,
      post: m.post, shift: m.shift }; // a guard keeps the post and the watch of the one who took them on
    this.craftSet(k);
    remember(m, day, `Took ${k.name.split(' ')[0]}, of ${S.player.name}'s family, as an apprentice`, { aff: 3 });
    this.journal(`${m.name}, ${(m.title || R.title || m.role).toLowerCase()} of ${this.placeLabel(m.place)}, has taken ${k.name} on as an apprentice.`, true);
    return true;
  }
  // where their trade has them work by day (and the title that goes with it)
  craftSet(k) {
    const C = k.craft;
    if (C && !C.retired) { k.work = C.work; if (C.workAt) k.workAt = { ...C.workAt }; else delete k.workAt; k.job = C.role; if (C.post != null) k.post = C.post; if (C.shift != null) k.shift = C.shift; }
    else if (k.out !== 'guild') { k.work = null; delete k.workAt; k.job = null; delete k.post; delete k.shift; }
    Object.assign(k, FAM.stageFields(k, 'adult', this.S.player.name));
    this.entities.respawnNPC?.(k.id);
  }
  // they move to another town: the trade stays behind
  craftLapse(k) {
    if (!k.craft || k.craft.place === k.place) return;
    this.journal(`${k.name} has left ${k.sex === 'f' ? 'her' : 'his'} work as ${k.craft.title.toLowerCase()} behind in ${this.placeLabel(k.craft.place)}.`);
    k.craft = null;
    this.craftSet(k);
  }
  // A married son or daughter of yours, and their spouse: a child of their own now and then (rpg/family.js).
  grandDaily(k, day) {
    const S = this.S, m = S.npcs[k.wed];
    if (!m?.alive || k.old) return;
    if (k.expecting) { if (day >= k.expecting.due) this.grandBorn(k, m, day); return; }
    const theirs = this.grandkids().filter((g) => g.parents?.includes(k.id)).length;
    if (theirs >= FAM.MAX_GRAND || day - (k.wedDay ?? k.grown ?? day) < FAM.GRAND_AFTER || m.old) return;
    const c = FAM.conceivable(k, m);
    if (c.why || Math.random() >= FAM.GRAND_CHANCE) return;
    k.expecting = { since: day, due: day + FAM.GESTATION, race: c.race, carrier: c.carrier === 'a' ? k.id : m.id };
    this.journal(`${k.name} and ${m.name} are expecting a child. (In about ${FAM.GESTATION} days.)`);
  }
  grandBorn(k, m, day) {
    const S = this.S, F = S.family, E = k.expecting;
    k.expecting = null;
    if (!S.npcs[E.carrier]?.alive) return null;
    const sex = Math.random() < 0.5 ? 'f' : 'm', seed = (Math.random() * 1e9) | 0;
    const father = k.sex === 'm' ? k : m, sur = father.name.split(' ').slice(1).join(' ');
    const name = FAM.nameChoices(sex, seed, 1, this.grandkids().map((g) => g.name.split(' ')[0]))[0];
    const id = `kin_${(F.seq = (F.seq || 0) + 1)}`;
    const g = {
      id, name: name + (sur ? ' ' + sur : ''), sex, race: E.race, role: 'child', alive: true, aff: 40, trust: 30, fear: 0, met: false, mem: [],
      gold: 0, karma: 0, traits: [], lvl: 1, look: { seed: id, ...FAM.childLook(E.race, sex, k.look, m.look, seed) }, family: true, grand: true, born: day, parents: [k.id, m.id],
      home: k.home, place: k.place, bed: 2,
    };
    g.stage = FAM.stageOf(g, day);
    Object.assign(g, FAM.stageFields(g, g.stage, S.player.name));
    S.npcs[id] = g; (F.grand ||= []).push(id);
    this.entities.syncT = 0;
    remember(k, day, `Our ${sex === 'f' ? 'daughter' : 'son'} ${name} was born`, { aff: 5 });
    const first = F.grand.length === 1;
    this.journal(`${k.name} has a ${sex === 'f' ? 'daughter' : 'son'}: ${g.name}, ${first ? 'your first grandchild' : 'another grandchild'}, born at home in ${this.placeLabel(k.place)}.`, true);
    this.rumor('grandborn_' + id, `${S.player.name} is a grandparent${first ? '' : ' again'}: ${k.name} has a new ${sex === 'f' ? 'daughter' : 'son'}.`, k.place);
    return g;
  }
  // A grown son or daughter (rpg/family.js): someone catches their eye and they ask your blessing; they wait for an
  // answer, and marry without it in the end; unmarried, in time they go their own way.
  grownDaily(k, day) {
    const S = this.S, since = day - (k.grown ?? day);
    if (k.inParty) return;
    // an apprentice becomes one of the trade
    if (k.craft && !k.craft.done && !k.craft.retired && day - k.craft.since >= FAM.APPRENTICE_DAYS) {
      k.craft.done = true; k.craft.title = k.craft.trade;
      Object.assign(k, FAM.stageFields(k, 'adult', S.player.name));
      this.journal(`${k.name} is a ${k.craft.trade.toLowerCase()} now, ${k.sex === 'f' ? 'her' : 'his'} apprenticeship done.`);
    }
    const trade = () => { if (!k.craft && !k.old && k.out !== 'guild' && since >= FAM.TRADE_AFTER && Math.random() < FAM.TRADE_CHANCE) this.childTrade(k, day); };
    if (k.wed) { this.grandDaily(k, day); trade(); return; }
    if (k.grand) { trade(); return; } // grandchildren stay at their parents' grown; they do not marry
    const m = k.suitor && S.npcs[k.suitor];
    if (k.suitor && (!m || !FAM.suitable(m, k))) { k.suitor = null; k.asked = null; } // they died, or someone else got there first
    else if (k.suitor) { if (day - k.asked >= FAM.ANSWER_DAYS) this.wedChild(k, false); return; }
    if (!k.out && since >= FAM.MATCH_AFTER && day >= (k.lookAgain || 0) && Math.random() < FAM.MATCH_CHANCE) {
      const c = this.matchFor(k, day);
      if (c) {
        k.suitor = c.id; k.asked = day;
        this.journal(`${k.name} has been walking out with ${c.name}, ${(c.title || ROLE_INFO[c.role]?.title || 'of the town').toLowerCase()} of ${this.placeLabel(c.place)}, and wants your blessing to marry. (Talk to ${k.sex === 'f' ? 'her' : 'him'}: ${FAM.ANSWER_DAYS} days to answer.)`, true);
        return;
      }
    }
    if (!k.out && !k.craft && since >= FAM.LEAVE_AFTER && Math.random() < FAM.LEAVE_CHANCE) { this.childLeaves(k, 'own'); return; }
    trade();
  }
  // Someone of the borderlands for them: of their own town first, the same day's choice however often it is asked
  matchFor(k, day) {
    const S = this.S, all = Object.values(S.npcs).filter((m) => m.id !== k.id && FAM.suitable(m, k) && !this.kin().some((x) => x.suitor === m.id));
    if (!all.length) return null;
    const near = all.filter((m) => m.place === k.place), pool = near.length ? near : all;
    return pool[hashStr(`${k.id}:${day}`) % pool.length];
  }
  // Their wedding: blessed, or (blessed=false) without your word when you never gave an answer. They move into their
  // spouse's house.
  wedChild(k, blessed) {
    const S = this.S, m = S.npcs[k.suitor], day = dayOf(S.t);
    if (!m) return null;
    k.wed = m.id; m.wed = k.id; k.suitor = null; k.asked = null; k.wedDay = day;
    k.home = m.home; k.place = m.place; k.bed = m.bed ?? 0; k.out = 'wed';
    Object.assign(k, FAM.stageFields(k, 'adult', S.player.name));
    this.craftLapse(k);
    if (blessed) { remember(k, day, 'You gave us your blessing', { aff: 15, trust: 10 }); remember(m, day, `${S.player.name} blessed our marriage`, { aff: 20, trust: 10 }); }
    else remember(k, day, 'Married without your blessing: you never answered', { aff: -10 });
    this.journal(blessed ? `${k.name} married ${m.name}, with your blessing, and has gone to live in ${m.sex === 'f' ? 'her' : 'his'} house in ${this.placeLabel(m.place)}.` : `${k.name} married ${m.name} without your blessing: you never gave an answer. They live in ${this.placeLabel(m.place)} now.`, true);
    this.rumor('kinwed_' + k.id, `${k.name}, ${S.player.name}'s ${k.sex === 'f' ? 'daughter' : 'son'}, married ${m.name}.`, m.place);
    this.entities.respawnNPC?.(k.id);
    return m;
  }
  refuseMatch(k) {
    const S = this.S, m = S.npcs[k.suitor], day = dayOf(S.t);
    if (m) remember(m, day, `${S.player.name} would not have me in the family`, { aff: -15 });
    remember(k, day, `You forbade me to marry ${m?.name || 'the one I chose'}`, { aff: -20, trust: -10 });
    this.journal(`You told ${k.name} no. ${k.sex === 'f' ? 'She' : 'He'} did not take it well.`, true);
    k.suitor = null; k.asked = null; k.lookAgain = day + FAM.MATCH_WAIT;
  }
  // A grown child moves out: their own way (to the copper inn in E-Rantel, and the Adventurers' Guild), or comes home.
  childLeaves(k, why) {
    const S = this.S;
    if (k.wed) return;
    if (k.craft) { k.craft = null; delete k.workAt; k.job = null; }
    k.out = 'guild'; k.home = 'er_inn_copper'; k.place = 'erantel'; k.work = 'er_inn_copper:spot'; k.bed = undefined; k.role = 'adventurer'; k.plate ||= 'copper';
    Object.assign(k, FAM.stageFields(k, 'adult', S.player.name));
    this.journal(why === 'sent' ? `${k.name} has packed a bag and gone to make a living: a room at the copper inn in E-Rantel, and the Adventurers' Guild.` : `${k.name} has gone to make ${k.sex === 'f' ? 'her' : 'his'} own way: a room at the copper inn in E-Rantel, and work from the Adventurers' Guild.`, true);
    this.entities.respawnNPC?.(k.id);
  }
  childHome(k) {
    const S = this.S, H = this.homes(), sp = S.spouse && S.npcs[S.spouse], home = H.find((h) => h.id === sp?.home) || H[0];
    if (!home || k.wed) return 'There is no home to come back to.';
    k.out = null; k.home = home.id; k.place = home.place; k.bed = 1; k.work = null; k.role = 'villager'; delete k.plate;
    Object.assign(k, FAM.stageFields(k, 'adult', S.player.name));
    if (k.craft) { this.craftLapse(k); if (k.craft) this.craftSet(k); }
    this.journal(`${k.name} has come home.`);
    this.entities.respawnNPC?.(k.id);
    return null;
  }

  // ------------------------------------------------------------------ going on as your heir
  // Killed outright, with a grown child living: you can go on as them. They take everything you leave (the purse, the
  // pack and what you wore, your houses and land, your guild, your horse) but none of what was only yours: your plate
  // and its rank, your contracts, your bounties, your standing with the Tomb. Your spouse is their mother or father now;
  // your other children are their brothers and sisters; companions who fell with you were carried home.
  heirsNow() { return FAM.heirs(this.children(), dayOf(this.S.t)); }
  inherit(id) {
    const S = this.S, k = S.npcs[id], P = S.player, day = dayOf(S.t);
    if (!k || !this.heirsNow().some((h) => h.id === id)) return 'There is no heir.';
    const F = S.family, word = P.sex === 'f' ? 'mother' : 'father';
    (S.lineage ||= []).push({ name: P.name, race: P.race, sex: P.sex, lvl: CH.totalLevel(P), died: S.t, heir: k.name });
    // what the dead carried and wore goes into the pack
    for (const it of Object.values(P.equip || {})) if (it && ITEMS[it]) CH.invAdd(S.inv, it, 1);
    let cls = k.trade && CLASSES[k.trade]?.tier === 'base' ? k.trade : 'fighter';
    // (under the class tree: what they learned growing up is theirs already; they begin as their people do, and every other level is yours to choose)
    const job = OVERHAUL ? (CLASSES[k.trade]?.tree ? k.trade : WAS[cls].at(-1)) : null;
    if (OVERHAUL) cls = MOV.raceClass(k.race) || job;
    const heir = CH.newCharacter({ id: 'player', name: k.name, race: k.race, sex: k.sex, look: Object.fromEntries(Object.entries(k.look || {}).filter(([x]) => !['baby', 'teen', 'scale'].includes(x))),
      attrs: FAM.heirAttrs(P.attrs, RACES[k.race]?.attr), cls, isPlayer: true, karma: k.karma || 0, bio: `${k.adopted ? 'Taken home from the temple by' : 'The child of'} ${P.name}, who died on ${fmtDate(S.t)}.` });
    if (OVERHAUL) { CH.teach(heir, job); heir.pendingLevels += Math.max(0, (k.lvl || 1) - 1); }
    else for (let i = 1; i < (k.lvl || 1); i++) { heir.pendingLevels++; CH.addClassLevel(heir, cls); }
    const kit = startingKit(k.race, job || cls);
    for (const [slot, it] of Object.entries(kit.equip)) { CH.invAdd(S.inv, it, 1); CH.equipItem(heir, S.inv, it, slot); }
    CH.restore(heir);
    S.player = heir;
    // the family, one generation on
    F.children = F.children.filter((x) => x !== id);
    F.siblings = [...(F.siblings || []), ...F.children];
    F.children = [];
    for (const sib of F.siblings.map((x) => S.npcs[x]).filter(Boolean)) { sib.sibling = true; Object.assign(sib, FAM.stageFields(sib, FAM.stageOf(sib, day), heir.name)); }
    F.trying = false;
    if (F.expecting) { if (F.expecting.carrier === 'player') F.expecting = null; else F.expecting.posthumous = true; }
    const widow = S.spouse && S.npcs[S.spouse];
    if (widow) { widow.romance = 0; widow.parentOf = true; widow.aff = Math.max(widow.aff || 0, 60); widow.warned = false; widow.title = `Your ${widow.sex === 'f' ? 'mother' : 'father'}`; remember(widow, day, `${P.name} died`, { aff: 10 }); }
    S.spouse = null;
    const mate = k.wed && S.npcs[k.wed];
    delete S.npcs[id];
    if (mate) { mate.wed = null; mate.romance = 4; mate.aff = Math.max(mate.aff || 0, 60); mate.warned = false; S.spouse = mate.id; remember(mate, day, 'We were married before I came into all this', { aff: 10 }); }
    // what was only theirs
    S.rank = 'none'; S.rankPts = 0;
    const dropped = S.quests.filter((q) => q.state === 'active');
    S.quests = S.quests.filter((q) => q.state !== 'active');
    S.bounty = {};
    S.naz = undefined;
    if (S.teamUp) S.teamUp = null;
    for (const cid of [...S.party]) { this.dismiss(cid, true); if (S.companions[cid] && S.house) S.companions[cid].waitAt = null; }
    S.room = null;
    S.dead = false;
    if (S.ended) { S.ended = null; S.life = DF.newLife(); S.saveN = 0; } // (Insane: the one who fell is a record now; the heir is a life of their own: rpg/difficulty.js)
    this.journal(`${P.name} is dead. ${k.name} buried ${P.sex === 'f' ? 'her' : 'him'}, and goes on.`, true);
    this.journal(`Everything your ${word} left is yours: ${fmtCoins(S.coin)}${S.house ? ', the house' : ''}${S.estate ? ', the land' : ''}${S.guild ? `, and the guild, "${S.guild.name}"` : ''}. What was only ${P.sex === 'f' ? 'hers' : 'his'} died with ${P.sex === 'f' ? 'her' : 'him'}: the plate and its rank${dropped.length ? `, ${dropped.length} contract${dropped.length > 1 ? 's' : ''}` : ''}, and whatever ${P.sex === 'f' ? 'she' : 'he'} was to the Tomb.`, true);
    if (mate) this.spouseMoveIn?.(mate, this.homes()[0]?.id);
    // home, a day later
    S.lastHomeDay = day + 1;
    this.advanceTime(DAY);
    const H = this.homes()[0], b = H && !H.land && this.world.plan.buildings[H.id];
    const at = b?.door ? { x: Math.floor(b.door.x), z: Math.floor(b.door.z) + 2 } : { x: PLACES.erantel.x, z: PLACES.erantel.z + 4 };
    this.mode = 'explore';
    this.enterWorld(at);
    this.refreshPlayerModel?.();
    this.ui.showHUD?.();
    this.autosave?.('heir', true);
    return null;
  }
  // A child of yours: born at home (or adopted from a temple: o.adopted), living in your house with your spouse.
  addChild(o) {
    const S = this.S, F = (S.family ||= { children: [] }), day = dayOf(S.t);
    const id = `kin_${(F.seq = (F.seq || 0) + 1)}`;
    const sp = S.spouse && S.npcs[S.spouse];
    const sur = S.player.name.split(' ').slice(1).join(' ');
    const H = this.homes(), home = H.find((h) => h.id === sp?.home) || H[0] || { id: S.house, place: 'erantel' }; // where your spouse lives
    const k = {
      id, name: o.name + (sur ? ' ' + sur : ''), sex: o.sex, race: o.race, role: 'child', alive: true, aff: o.adopted ? 40 : 70, trust: o.adopted ? 30 : 70, fear: 0, met: true, mem: [],
      gold: 0, karma: 0, traits: [], lvl: 1, look: { seed: id, ...o.look }, family: true, born: o.born ?? day, parents: ['player', ...(sp ? [sp.id] : [])], adopted: !!o.adopted,
      home: home.id, place: home.place, bed: 1,
    };
    k.stage = FAM.stageOf(k, day);
    if (k.stage === 'youth') k.trade = 'fighter';
    Object.assign(k, FAM.stageFields(k, k.stage, S.player.name));
    S.npcs[id] = k; F.children.push(id);
    this.entities.syncT = 0;
    return k;
  }
  childBorn(E) {
    const S = this.S, F = S.family, sp = S.npcs[E.other];
    const sex = Math.random() < 0.5 ? 'f' : 'm', seed = (Math.random() * 1e9) | 0;
    const name = FAM.nameChoices(sex, seed, 1, this.children().map((k) => k.name.split(' ')[0]))[0];
    const look = FAM.childLook(E.race, sex, S.player.look, sp?.look, seed);
    F.expecting = null;
    const k = this.addChild({ name, sex, race: E.race, look });
    if (E.posthumous) { // the child of the parent you went on from (inherit): a brother or sister of yours
      F.children = F.children.filter((x) => x !== k.id); (F.siblings ||= []).push(k.id);
      k.sibling = true; Object.assign(k, FAM.stageFields(k, k.stage, S.player.name));
      this.journal(`${sp?.name || 'Your mother'} gives birth to a ${sex === 'f' ? 'daughter' : 'son'}: ${k.name}, your ${sex === 'f' ? 'sister' : 'brother'}, who will never know ${S.lineage?.at(-1)?.name || 'them'}.`, true);
      return k;
    }
    if (sp) remember(sp, dayOf(S.t), `Our child ${k.name.split(' ')[0]} was born`, { aff: 15, trust: 10 });
    this.journal(`${E.carrier === 'player' ? 'You give birth' : `${sp?.name || 'Your spouse'} gives birth`} to a ${sex === 'f' ? 'daughter' : 'son'}: ${k.name}. Talk to ${sex === 'f' ? 'her' : 'him'} at home to choose another name.`, true);
    this.rumor('born_' + k.id, `${S.player.name} and ${sp?.name || 'their spouse'} have a new ${sex === 'f' ? 'daughter' : 'son'}.`, k.place);
    this.sfx?.('heart');
    return k;
  }
  // Take an orphan home from a temple (rpg/family.js orphans): a donation, and a home to take them to.
  adoptChild(o) {
    const S = this.S;
    if (!this.homes().length) return 'You need a home to take a child to.';
    if (this.children().length + (S.family?.expecting ? 1 : 0) >= FAM.MAX_CHILDREN) return 'Your house is full of children already.';
    if (S.coin < FAM.ADOPT_FEE) return 'You do not have the donation.';
    S.coin -= FAM.ADOPT_FEE;
    const day = dayOf(S.t);
    const k = this.addChild({ name: o.name, sex: o.sex, race: o.race, look: FAM.childLook(o.race, o.sex, null, null, o.seed), born: day - o.age, adopted: true });
    (S.family.adopted ||= []).push(o.id);
    CH.addKarma(S.player, 10);
    this.journal(`You took ${k.name} home from the temple. The priests wrote ${o.sex === 'f' ? 'her' : 'his'} name in their book under yours.`, true);
    return k;
  }

  // ------------------------------------------------------------------ NPCs you create (rpg/creation.js)
  monsterAlly(c) { return monsterAllyUnit(c); }
  creationWhere() { const p = this.player.body.pos; return { pos: { x: p.x, z: p.z }, town: !!this.placeAt(p.x, p.z), night: isNight(hourOf(this.S.t)), abroad: !!this.city, atLair: this.atLair(40) }; }
  createNPC(method, o) {
    const S = this.S;
    S.made ||= {};
    const q = CR.quote(S, method, o, this.creationWhere());
    if (q.problems.length) return { err: q.problems[0] };
    const ok = CR.pay(S, q);
    if (q.hours) this.advanceTime(q.hours * HOUR);
    const M = CR.METHODS[method];
    if (!ok) {
      this.journal(`You spent ${q.hours} hours trying to tame a ${o.body.replace('_', ' ')}. It took the food and ran.`);
      return { err: null, failed: true, msg: 'It took the food and fled into the wild. Try again.' };
    }
    const id = 'made_' + Math.random().toString(36).slice(2, 8);
    const c = CR.makeChar(S, method, o, q, id);
    S.companions[id] = c;
    S.made[id] = { method, job: o.type, types: CR.status(S, method, this.creationWhere()).opts.types, pending: q.days ? S.t + q.days * DAY : 0, upkeep: q.upkeep || 0, mpReserve: q.mpReserve || 0, made: S.t };
    if (method === 'guild') {
      S.guild.members.push(id);
      S.made[id].types = Object.keys(CR.NPC_TYPES).filter((t) => t !== 'mount' && t !== 'familiar');
      S.npcs[id] = { id, name: c.name, race: c.race, sex: c.sex, role: 'guild_npc', title: S.guild.name, sched: 'guild', ...this.guildHome(), bed: 0, alive: true, aff: 80, trust: 80, fear: 0, met: true, mem: [{ day: dayOf(S.t), text: 'Was created by you' }], gold: 0, karma: c.karma, lvl: o.lvl, look: { ...(o.look || {}), seed: id }, guildNPC: true, bio: o.bio || '', personality: o.personality || '' };
    }
    if (method === 'lair') return this.lairRaised(id, c, o);
    this.personaFloor(id);
    const T = CR.NPC_TYPES[o.type];
    this.journal(`${M.name}: ${c.name} (${CR.NPC_TYPES[o.type].name}, level ${o.lvl})${q.days ? ` will be ready in ${q.days} days` : ' is ready'}.`, true);
    if (!q.days && o.type === 'fighter') { if (S.party.length < this.maxParty()) S.party.push(id); else S.made[id].job = null; }
    if (!q.days && T.where === 'with') S.made[id].withYou = true;
    this.entities.syncCompanions?.();
    this.ui.updateHUD?.();
    return { err: null, id };
  }
  // Give a made NPC a job (or none: it waits at home). 'fighter' puts it in your party.
  setJob(id, job) {
    const S = this.S, m = S.made[id];
    if (!m || m.gone) return 'Gone.';
    if (m.pending) return 'Not ready yet.';
    if (job === 'need' ? !NEED.canNeed(m) : job && !(m.types || []).includes(job)) return job === 'need' ? 'They know only the one kind of work.' : 'They cannot do that work.';
    if (job && CR.NPC_TYPES[job]?.where === 'base' && !CR.hasHome(S)) return 'You need a home for them to work at.';
    if (m.method === 'lair' && S.lair?.lost) return `They answer to ${S.companions[S.lair.lost.by]?.name || 'someone else'} now.`;
    if (m.method === 'lair' && job === 'fighter' && S.lair?.ranks[id] === 'thrall') return 'A thrall works; a thrall does not fight beside you.';
    const n = S.npcs[id];
    if (job === 'fighter' && !S.party.includes(id)) {
      if (S.party.length >= this.maxParty()) return `Your party is full (${this.maxParty() + 1} including you).`;
      S.party.push(id);
      if (n) { n.inParty = true; const e = this.entities.npc.get(id); if (e) this.entities.remove(e); } // with you now, not at home as well
    }
    if (job !== 'fighter' && S.party.includes(id)) { S.party = S.party.filter((x) => x !== id); if (n) n.inParty = false; }
    m.job = job || null;
    if (job && CR.NPC_TYPES[job]?.where === 'with') m.withYou = true;
    if (job === 'need') this.needsNow(null, false); else { delete m.now; delete m.why; }
    this.entities.syncCompanions?.();
    return null;
  }
  // Necessary (rpg/needs.js): those set to it choose their work again now (each morning, when raiders are set on your
  // land, and when someone is set to it), the lair's for the lair and the rest for your home and guild.
  needsCtx(day = dayOf(this.S.t)) {
    const S = this.S;
    return { day, vault: GB.chestSafe(S), upkeep: GB.upkeep(S), idleUseful: GB.built(S, 'yard') || GB.built(S, 'office'), undiscovered: Object.keys(PLACES).filter((k) => !S.discovered[k] && PLACES[k].kind !== 'edge') };
  }
  needsNow(day = null, log = true) {
    const S = this.S, L = S.lair;
    const lines = [...(L && !L.lost ? LR.assignNeeds(S, { here: (id) => this.lairHere(id) }).map((l) => `${LR.LAIRS[L.id].name}: ${l}`) : []), ...CR.assignNeeds(S, this.needsCtx(day ?? dayOf(S.t)))];
    if (log) for (const l of lines) this.journal(l);
    return lines;
  }
  releaseMade(id) {
    const S = this.S, m = S.made[id], c = S.companions[id];
    if (!m) return;
    // someone of the story takes to the road, and can be met there and asked back (sim/roamers.js)
    if (roams(S, id)) {
      const name = c?.name || S.npcs[id]?.name || 'They';
      if (this.toRoad(id, { why: m.method === 'lair' ? 'Sent away from your lair' : 'Released from your service', sore: 5 })) { this.journal(`You released ${name} from your service. ${name} takes to the road; you may meet again.`); return; }
    }
    if (m.method === 'lair') { this.lairGone(id, 'Sent away from your lair'); this.journal(`You sent ${c?.name || 'them'} away from your lair.`); return; }
    S.party = S.party.filter((x) => x !== id);
    if (m.mpReserve) S.player.mpReserve = Math.max(0, (S.player.mpReserve || 0) - m.mpReserve);
    m.gone = 'released';
    if (S.npcs[id]) S.npcs[id].alive = false;
    this.journal(`You released ${c?.name || 'your creation'} from your service.`);
    this.entities.syncCompanions?.();
  }
  // Someone of the story let go takes to the road (sim/roamers.js), from where they stand (on the borderlands' map).
  toRoad(id, o = {}) {
    const S = this.S, e = this.entities?.npc?.get(id), here = !this.city && !this.tomb;
    const p = here ? (e?.body?.pos || (S.party.includes(id) ? this.player?.body?.pos : null)) : null;
    if (!takeToRoad(S, id, { ...o, at: p ? { x: p.x, z: p.z } : null })) return false;
    this.entities?.respawnNPC?.(id);
    this.entities?.syncCompanions?.();
    if (S.guild) this.assignGuildRooms();
    return true;
  }
  creationsDaily(day, healer) {
    const S = this.S;
    if (!S.made || !Object.keys(S.made).length) return;
    const warn = () => { const e = upcoming(S.t, 3).find((x) => x.t - S.t < 12 * DAY && SCOUT_WARN[x.id]); return e ? SCOUT_WARN[e.id] : null; };
    const log = CR.dailyWork(S, { ...this.needsCtx(day), rng: Math.random, warn, workMul: GB.workMul(S), sell: (id) => Math.round((ITEMS[id]?.value || 1) * (S.markets?.erantel?.mult || 1)) });
    if (healer) for (const [id, m] of Object.entries(S.made)) if (!m.gone && !S.party.includes(id) && S.companions[id]) CH.restore(S.companions[id]);
    for (const [id, m] of Object.entries(S.made)) if (m.gone === 'caught' && !m.noted) { m.noted = true; S.party = S.party.filter((x) => x !== id); if (m.mpReserve) S.player.mpReserve = Math.max(0, (S.player.mpReserve || 0) - m.mpReserve); }
    for (const l of log) this.journal(l);
  }

  // ------------------------------------------------------------------ quests
  questCtx() {
    const S = this.S;
    return { S, count: (id) => CH.invCount(S.inv, id), npcName: (id) => S.npcs[id]?.name || id, groupsLeft: (lid) => Q.locGroupsLeft(S, lid) };
  }
  // The party's level, for a contract that scales to it (sim/contracts.js): the average of everyone with you.
  partyLevel() { const cs = this.partyChars(); return cs.reduce((s, c) => s + CH.totalLevel(c), 0) / Math.max(1, cs.length); }
  acceptQuest(q) {
    const S = this.S;
    // The shared board may be re-sent while a guest has the old board open.
    // Never replace a personal contract or create two stages with the same ID.
    if (q.kind === 'hunt' && S.quests.some(a => a.id === q.id && a.state === 'active')) {
      S.board = S.board.filter(a => a.id !== q.id);
      return;
    }
    if (q.scale && !q.scaled) { KT.fixLevel(q, this.partyLevel()); this.journal(`"${q.title}" is set to your party: level ${q.lvl}, for ${fmtCoins(q.reward.coin || 0)} and ${q.reward.pts || 0} guild points.`); }
    DU.start(q, S.t); // (a request's days are counted from now)
    q.state = 'active'; q.accepted = S.t;
    S.board = S.board.filter((x) => x !== q);
    if (!S.quests.includes(q)) S.quests.push(q);
    for (const [id, n] of q.give || []) CH.invAdd(S.inv, id, n);
    this.journal(`Quest accepted: ${q.title}.`);
    // done before you took it on: a place you had already cleared, the beast an exam names already killed (sim/quests.js)
    Q.syncClearQuests(S, S.t); Q.syncExamKills(S);
    if (Q.questReady(q, this.questCtx()) && (q.kind === 'clear' || q.pid)) this.journal(`${q.kind === 'clear' ? `You had already cleared the ${Q.LOCATIONS[q.target.loc]?.name}` : 'You have already done what it asks'}: "${q.title}" can be reported to the guild now.`, true);
    if (q.team) { this.teamUpBegin(q); if (q.team) return; } // shared with a team (sim/teamup.js): nobody races a team out on it
    // a rival team may go after the same contract: whoever reports first is paid
    const rival = RV.contest(S, q, S.t, Math.random);
    if (rival) this.journal(`${S.teams[rival].name} took the same contract! Whoever reports first is paid.`, true); // when they mean to be back: the quest log and under the clock
  }
  completeQuest(q) {
    const S = this.S;
    this.sfx('quest');
    // a wanted felon: brought in alive, or dead (sim/contracts.js bountyPay); a choice never made (the game was left
    // while it was asked) counts as alive, since they were beaten and bound
    if (q.bounty && !q.bounty.beast) { q.bounty.took ||= 'alive'; q.reward = KT.bountyPay(q); CH.addKarma(S.player, q.bounty.took === 'alive' ? 3 : -2); }
    KT.noteSealedDone(S, q);
    const R = q.reward || {};
    if (q.kind === 'bring') CH.invRemove(S.inv, q.target.item, q.target.n);
    if (q.kind === 'deliver') CH.invRemove(S.inv, q.target.item, q.target.n || 1);
    if (q.kind === 'clear') { // that clearing is paid for: no second contract for it until the place fills again
      const lid = q.target.loc;
      (S.clearPaid ||= {})[lid] = S.cleared[lid];
      S.board = S.board.filter((x) => !(x.kind === 'clear' && x.target.loc === lid));
    }
    S.coin += R.coin || 0;
    if (R.pts) S.rankPts += R.pts;
    for (const [f, v] of Object.entries(R.rep || {})) this.factionRep(f, v);
    for (const [id, n] of R.items || []) CH.invAdd(S.inv, id, n);
    if (R.items?.some(([id]) => isEquip(ITEMS[id]))) this.journal(`Reward for "${q.title}": ${R.items.map(([id, n]) => `${ITEMS[id]?.name}${n > 1 ? ' ×' + n : ''}`).join(', ')}.`, true);
    if (R.aff && q.giver !== 'guild' && S.npcs[q.giver]) remember(S.npcs[q.giver], dayOf(S.t), `You completed "${q.title}" for them`, { aff: R.aff, trust: 15 });
    if (R.discount && S.npcs[q.giver]) S.npcs[q.giver].discount = R.discount;
    if (R.promote) this.promote(true);
    if (R.favor) { const up = NZ.addFavor(S, R.favor); this.journal(`The Tomb is pleased with you (+${R.favor} favour).`); for (const r of up) this.nazarickRank(r); this.nazarickTreasury(); }
    if (R.heat) NZ.addHeat(S, R.heat);
    if (R.karma) CH.addKarma(S.player, R.karma);
    if (q.naz === 'enemy') NZ.naz(S).jobs++;
    if (q.naz === 'servant') { NZ.naz(S).orders++; if (S.npcs.lupusregina?.alive) remember(S.npcs.lupusregina, dayOf(S.t), `Carried out an order for the Tomb: "${q.title}"`, { aff: 2, trust: MIS.ORDER_TRUST }); }
    if (R.merit) { CAR.addMerit(S, R.merit); this.journal(`+${R.merit} merit with ${CAR.ARMIES[q.military]?.name || 'the army'}.`); }
    q.state = 'done';
    S.quests = S.quests.filter((x) => x !== q);
    S.questsDone.push(q.tpl || q.pid || q.id);
    S.stats.quests++;
    CH.addDeed(S.player, 'quests', 1);
    for (const c of this.partyChars()) CH.gainXP(c, Math.round((R.coin || 50) * 0.25 + (R.pts || 0) * 6));
    if (q.giver === 'guild') this.factionRep('guild', 2);
    if (q.race && RV.youWin(S, q, S.t)) { S.rankPts += 2; this.journal(`You beat ${RV.nameIn(S.teams[q.race.team])} to it (+2 guild points). They won't forget it.`); }
    CH.addKarma(S.player, 3);
    if (q.team && S.teams[q.team]) {
      S.teams[q.team].fame = (S.teams[q.team].fame || 0) + 10;
      this.journal(`${S.teams[q.team].name} take their share: ${fmtCoins((q.purse || 0) - (R.coin || 0))}.`);
      if (S.teamUp?.q === q.id) this.teamUpEnd('done');
    }
    this.journal(`Quest complete: ${q.title}. Reward: ${[R.coin || !(R.pts || R.favor) ? fmtCoins(R.coin || 0) : null, R.pts ? `${R.pts} guild points` : null, R.favor ? `+${R.favor} favour with the Tomb` : null].filter(Boolean).join(', ')}.`, true);
  }
  // A quest lost: too late, given up, or taken from you. What it costs is told in the same breath (sim/dues.js failCost).
  failQuest(q, why, loud = false) {
    const S = this.S, cost = DU.failCost(S, q);
    q.state = 'failed';
    S.quests = S.quests.filter((x) => x !== q);
    let back = 0; // what you were handed for it goes back
    for (const [id, n] of q.give || []) { const k = Math.min(n, CH.invCount(S.inv, id)); if (k > 0 && CH.invRemove(S.inv, id, k)) back += k; }
    this.journal(`Quest failed: ${q.title}. ${why || ''}${cost ? ` (${cost}.)` : ''}${back ? ' What you were given for it goes back.' : ''}`, loud);
    if (q.hs) { HU.hunterFailed(this, q); return; }
    if (q.kind === 'mission') { MIS.failed(this, q); return; }
    if (q.team && S.teamUp?.q === q.id) this.teamUpEnd('failed');
    if (q.kind === 'errand') { // as much as it would have earned you
      const N = NZ.naz(S);
      N.favor = Math.max(0, N.favor - (q.reward?.favor || 2));
      this.journal(`${(q.giverName || 'The Tomb').replace(/^the /, 'The ')} will hear of it.`);
    } else if (q.naz === 'servant') { if (NZ.orderFailed(S) === 'dismissed') this.scenes.nazarickDismissed?.(); }
    else if (q.naz === 'enemy') { /* the resistance shrugs: there is always more work */ }
    else if (q.military) { if (S.service?.army === q.military) S.service.merit = Math.max(0, S.service.merit - DU.MERIT_COST); }
    else if (q.giver === 'guild') this.factionRep('guild', -DU.GUILD_COST);
  }
  // Every hour: what was due and is not done has failed (sim/dues.js); what is due soon is said once the day before,
  // and once on the day.
  checkDeadlines() {
    const S = this.S, more = DU.begin(S), gap = DU.giveBack(S), ctx = this.questCtx();
    if (more.length) this.journal(`Quests now fail when they are late. Those in your log have all of their days again, from today: ${more.map((q) => q.title).join(', ')}.`, true);
    if (gap && S.quests.some((q) => q.deadline)) this.journal('The time you were away is not counted against your quests.');
    for (const q of [...S.quests]) {
      if (q.state !== 'active' || !q.deadline || (Q.questReady(q, ctx) && !DU.toTheMinute(q))) continue; // (done in time: it waits for you to report it)
      if (DU.late(q, S.t)) { this.failQuest(q, 'It was not done in time.', true); continue; }
      const w = DU.warning(S, q);
      if (w) this.journal(w, true);
    }
  }
  promote(force) {
    const S = this.S;
    const i = SOC.rankIndex(S.rank);
    const next = SOC.RANKS[i + 1];
    if (!next) return false;
    if (!force && (S.rankPts < next.pts || CH.totalLevel(S.player) < next.lvl)) return false;
    S.rank = next.id;
    this.journal(`You have been promoted to ${next.name} rank. The guild gives you a new ${next.name.toLowerCase()} plate.`, true);
    this.rumor('rank_' + next.id, `a new ${next.name.toLowerCase()}-plate adventurer called ${S.player.name} is making a name in E-Rantel.`, 'erantel');
    return true;
  }

  // ------------------------------------------------------------------ crafting
  // Who makes a thing: you, or, for a work that takes a class (the Great Work, data/newgear.js), the best of those with
  // you who have it.
  craftMaker(r) {
    if (!r.cls) return this.S.player;
    return this.partyChars().filter((c) => c.classes?.[r.cls] > 0).sort((a, b) => CH.craftSkill(b, r.skill) - CH.craftSkill(a, r.skill))[0] || null;
  }
  // Why it cannot be made now, or null
  craftProblem(r) {
    const S = this.S, who = this.craftMaker(r);
    if (!who) return `Only a ${CLASSES[r.cls].name} can make this.`;
    if (CH.craftSkill(who, r.skill) < r.lvl) return `Requires ${r.skill} ${r.lvl}.`;
    if (r.keep && !CH.invCount(S.inv, r.keep) && !this.partyChars().some((c) => Object.values(c.equip || {}).some((id) => id && rootOf(id) === r.keep))) return `Needs ${ITEMS[r.keep].name}.`;
    for (const [id, n] of Object.entries(r.in)) if (CH.invCount(S.inv, id) < n) return `Missing ${ITEMS[id].name}.`;
    if (r.coin && S.coin < r.coin) return `${fmtCoins(r.coin)} goes into the pot, and you have ${fmtCoins(S.coin)}.`;
    if (r.daily && S.madeOn?.[r.id] === dayOf(S.t)) return 'Once a day.';
    return null;
  }
  craft(rid, station) {
    const S = this.S;
    const r = RECIPES.find((x) => x.id === rid);
    if (!r || r.station !== station) return 'Wrong station.';
    const why = this.craftProblem(r);
    if (why) return why;
    const who = this.craftMaker(r);
    for (const [id, n] of Object.entries(r.in)) CH.invRemove(S.inv, id, n);
    if (r.coin) S.coin -= r.coin;
    if (r.daily) (S.madeOn ||= {})[r.id] = dayOf(S.t);
    this.advanceTime(r.mins * 60);
    if (r.out) CH.invAdd(S.inv, r.out, r.n);
    if (r.pays) S.coin += r.pays;
    const race = RACES[who.race];
    CH.raiseSkill(who, r.skill, 2 * (race.craft?.[r.skill] || 1));
    CH.addDeed(S.player, 'crafted', 1);
    if (r.out && MS.claim(S, 'craft', r.id)) this.firstXP(MS.craftW(r), `First time you have made ${ITEMS[r.out]?.name || r.out}`, [S.player]);
    return null;
  }

  // ------------------------------------------------------------------ smithing: melting gear down and reworking it (rpg/smithing.js)
  // Is this smith at their forge right now (awake and at work)?
  // Up and about in a building of theirs (at work, or at home there), so they will serve you.
  servingAt(n, bid) {
    const S = this.S, s = scheduleFor({ ...n, away: false }, hourOf(S.t), dayOf(S.t), S.flags);
    return s.act !== 'sleep' && (s.anchor === 'work' || (s.anchor === 'home' && n.home === bid));
  }
  smithAtForge(n) {
    const S = this.S;
    const s = scheduleFor({ ...n, away: false }, hourOf(S.t), dayOf(S.t), S.flags);
    return s.act !== 'sleep' && s.anchor === 'work';
  }
  // The smithing skill and race bonus of whoever works the metal yourself.
  selfSmithing() { return this.S.player.skills.smithing || 0; }
  // Melt `count` of an item from your pack: at a smith's forge (smith = the NPC, who charges a fee) or at a forge of
  // your own (smith = null). Returns an error string, or { ingot, n, fee }.
  melt(id, count, smith) {
    const S = this.S;
    const skill = this.selfSmithing();
    const frac = smith ? SM.SMITH_YIELD : SM.selfYield(skill);
    const y = SM.meltYield(id, frac);
    if (!y) return 'There is no metal in that worth melting.';
    if (smith && !SM.smithCanWork(smith.id, y.metal)) return `${smith.name} can't work ${y.metal}.`;
    if (!smith && !SM.selfCanWork(skill, y.metal)) return `Melting ${y.metal} takes smithing ${SM.WORK_SKILL[y.metal]}.`;
    if (y.n <= 0) return 'Too little good metal in it to be worth the fire.';
    count = Math.min(count, CH.invCount(S.inv, id));
    if (count <= 0) return 'Not in your pack.';
    const fee = smith ? Math.max(1, Math.round(SM.meltFee(id) * this.priceMods(smith))) * count : 0;
    if (S.coin < fee) return 'Not enough money.';
    CH.invRemove(S.inv, id, count);
    CH.invAdd(S.inv, y.ingot, y.n * count);
    S.coin -= fee;
    this.advanceTime(count * (smith ? SM.MELT_MINS.smith : SM.MELT_MINS.self) * 60);
    if (!smith) CH.raiseSkill(S.player, 'smithing', 0.6 * count * (RACES[S.player.race].craft?.smithing || 1));
    const what = `${count > 1 ? count + '× ' : ''}${ITEMS[id].name}`;
    this.journal(smith ? `${smith.name} melted down ${what} for you: ${y.n * count} ${ITEMS[y.ingot].name}${y.n * count > 1 ? 's' : ''}${fee ? ` (${fmtCoins(fee)})` : ''}.`
      : `Melted down ${what} at the forge: ${y.n * count} ${ITEMS[y.ingot].name}${y.n * count > 1 ? 's' : ''}.`);
    return { ingot: y.ingot, n: y.n * count, fee };
  }
  // The gear you could rework: what is in your pack and what your party has on. [{ id, who, slot, plan }]
  // how: 'temper' for the gear you could temper a level harder instead (rpg/smithing.js temperPlan), 'raise' for the
  // pieces of a set you could raise a grade (raisePlan).
  reworkables(how = null) {
    const S = this.S, out = [], seen = new Set(), planOf = SM.PLANS[how || 'rework'];
    for (const s of S.inv) {
      if (seen.has(s.id)) continue;
      const plan = planOf(s.id);
      if (plan) { seen.add(s.id); out.push({ id: s.id, who: null, slot: null, plan, how }); }
    }
    for (const c of this.partyChars()) for (const [slot, id] of Object.entries(c.equip || {})) {
      const plan = id && planOf(id);
      if (plan) out.push({ id, who: c.isPlayer ? 'player' : c.id, slot, plan, how });
    }
    return out;
  }
  // What a rework would cost at this smith (or yourself at an anvil when smith is null).
  reworkQuote(plan, smith) {
    const S = this.S;
    const have = CH.invCount(S.inv, plan.ingot);
    if (!smith) return { useOwn: Math.min(have, plan.need), buy: 0, ingotCost: 0, labour: 0, total: 0, short: Math.max(0, plan.need - have) };
    return { ...SM.reworkCost(plan, have, this.buyPrice(plan.ingot, smith), this.priceMods(smith)), short: 0 };
  }
  // Rework one item a metal up. ref = { id, who, slot } from reworkables(). Returns an error string, or { to, note }.
  rework(ref, smith) {
    const S = this.S;
    const plan = SM.PLANS[ref.how || 'rework'](ref.id);
    if (!plan) return ref.how === 'temper' ? 'That can\'t be tempered any further.' : ref.how === 'raise' ? 'That can\'t be raised any further.' : 'That can\'t be reworked.';
    const c = ref.who ? this.partyChars().find((x) => (x.isPlayer ? 'player' : x.id) === ref.who) : null;
    if (ref.who && (!c || c.equip[ref.slot] !== ref.id)) return 'That is no longer equipped.';
    if (!ref.who && CH.invCount(S.inv, ref.id) < 1) return 'Not in your pack.';
    const skill = this.selfSmithing();
    if (smith && !SM.smithCanWork(smith.id, plan.metal)) return `${smith.name} can't work ${plan.metal}.`;
    if (!smith && !SM.selfCanWork(skill, plan.metal)) return `Working ${plan.metal} takes smithing ${SM.WORK_SKILL[plan.metal]}.`;
    const q = this.reworkQuote(plan, smith);
    if (q.short) return `You need ${plan.need} ${ITEMS[plan.ingot].name}s (you have ${q.useOwn}).`;
    for (const [id, n] of plan.also || []) if (CH.invCount(S.inv, id) < n) return `You need ${n} ${ITEMS[id].name} (you have ${CH.invCount(S.inv, id)}).`;
    if (S.coin < q.total) return 'Not enough money.';
    S.coin -= q.total;
    if (q.useOwn) CH.invRemove(S.inv, plan.ingot, q.useOwn);
    for (const [id, n] of plan.also || []) CH.invRemove(S.inv, id, n);
    let note = '';
    const toIt = ITEMS[plan.to];
    if (c) {
      if ((toIt.lvl || 1) > CH.totalLevel(c)) { c.equip[ref.slot] = null; CH.invAdd(S.inv, plan.to, 1); note = ` It needs level ${toIt.lvl} to wield, so it went into your pack.`; }
      else c.equip[ref.slot] = plan.to;
      CH.clampVitals(c);
    } else { CH.invRemove(S.inv, ref.id, 1); CH.invAdd(S.inv, plan.to, 1); }
    this.advanceTime(((ref.how === 'temper' ? SM.TEMPER_MINS : SM.REWORK_MINS)[smith ? 'smith' : 'self']) * 60);
    if (!smith) { CH.raiseSkill(S.player, 'smithing', 3 * (RACES[S.player.race].craft?.smithing || 1)); CH.addDeed(S.player, 'crafted', 1); }
    const paid = smith ? ` (${q.useOwn ? `${q.useOwn} of your own ingots, ` : ''}${fmtCoins(q.total)})` : '';
    if (ref.how === 'raise') { this.journal(`${smith ? `${smith.name} raised` : 'Raised'} ${c && c !== S.player ? c.name + '\'s ' : 'your '}${ITEMS[ref.id].name} a grade: it is now the ${toIt.name}${paid}.${note}`); return { to: plan.to, note }; }
    if (ref.how === 'temper') { this.journal(`${smith ? `${smith.name} tempered` : 'Tempered'} ${c && c !== S.player ? c.name + '\'s ' : 'your '}${ITEMS[ref.id].name}: it is now ${toIt.name}${paid}.${note}`); return { to: plan.to, note }; }
    this.journal(`${smith ? `${smith.name} reworked` : 'Reworked'} ${c && c !== S.player ? c.name + '\'s ' : 'your '}${ITEMS[ref.id].name} into ${/^[AEIOU]/.test(toIt.name) ? 'an' : 'a'} ${toIt.name}${paid}.${note}`);
    return { to: plan.to, note };
  }

  // ------------------------------------------------------------------ combining gear (rpg/forge.js, data/affixes.js)
  // A thing in the pack you have locked is kept from auto-sell, combining and folding until you unlock it.
  isLocked(id) { return !!this.S.locked?.[id]; }
  toggleLock(id) { const S = this.S; S.locked ||= {}; if (S.locked[id]) delete S.locked[id]; else S.locked[id] = true; return !!S.locked[id]; }
  forgeWho(smith) { return { smith: smith || null, skill: this.selfSmithing() }; }
  // Every piece that affixes can be worked into, in your pack or on your party: [{ id, who, slot }]
  forgeHosts() {
    const S = this.S, out = [], seen = new Set();
    for (const s of S.inv) if (!seen.has(s.id) && FG.forgeable(s.id)) { seen.add(s.id); out.push({ id: s.id, who: null, slot: null }); }
    for (const c of this.partyChars()) for (const [slot, id] of Object.entries(c.equip || {})) if (id && FG.forgeable(id)) out.push({ id, who: c.isPlayer ? 'player' : c.id, slot });
    return out;
  }
  forgeOwner(ref) { return ref?.who ? this.partyChars().find((x) => (x.isPlayer ? 'player' : x.id) === ref.who) || null : null; }
  // Is the piece still where ref says? Returns an error or { c } (c: who wears it, or null for the pack).
  forgeCheckRef(ref) {
    const c = this.forgeOwner(ref);
    if (ref.who && (!c || c.equip[ref.slot] !== ref.id)) return 'That is no longer equipped.';
    if (!ref.who && CH.invCount(this.S.inv, ref.id) < 1) return 'Not in your pack.';
    return { c };
  }
  // Put what a piece became where it was: on its wearer, or in the pack (also when the wearer is below its level).
  forgeSetRef(ref, c, to) {
    const S = this.S;
    if (!c) { CH.invRemove(S.inv, ref.id, 1); CH.invAdd(S.inv, to, 1); return ''; }
    let note = '';
    if ((ITEMS[to].lvl || 1) > CH.totalLevel(c)) { c.equip[ref.slot] = null; CH.invAdd(S.inv, to, 1); note = ` It needs level ${ITEMS[to].lvl}, so it went into your pack.`; }
    else c.equip[ref.slot] = to;
    CH.clampVitals(c);
    if (c === S.player) this.refreshPlayerModel();
    return note;
  }
  forgeFee(plan, smith) { return smith ? Math.max(1, Math.round(FG.labourOf(plan) * this.priceMods(smith))) : 0; }
  forgeAfter(op, smith, skill) {
    const S = this.S;
    this.advanceTime(FG.FORGE_MINS[op][smith ? 'smith' : 'self'] * 60);
    if (!smith) { CH.raiseSkill(S.player, 'smithing', skill * (RACES[S.player.race].craft?.smithing || 1)); CH.addDeed(S.player, 'crafted', 1); }
  }
  whose(c) { return c && c !== this.S.player ? `${c.name}'s` : 'your'; }
  // Pour essence k from feederId into the piece at ref. o: { drop, cats: { gemstone, ectoplasm, lich_dust } }.
  // Returns an error string, or { ok, flawless, to, fee, chance, kept, note }.
  forgeInfuse(ref, feederId, k, o = {}, smith = null, roll = Math.random) {
    const S = this.S, cats = Object.fromEntries(Object.entries(o.cats || {}).filter(([x, v]) => v && FG.CATALYSTS[x]));
    const chk = this.forgeCheckRef(ref);
    if (typeof chk === 'string') return chk;
    const plan = FG.infusePlan(ref.id, feederId, k, { drop: o.drop });
    if (plan.why) return plan.why;
    if (plan.full) return 'It has no room for another affix: choose one to burn away.';
    if (CH.invCount(S.inv, feederId) - (!ref.who && feederId === ref.id ? 1 : 0) < 1) return 'What you would pour in is not in your pack.';
    if (this.isLocked(feederId)) return `${ITEMS[feederId].name} is locked. Unlock it in your pack first.`;
    const who = this.forgeWho(smith), why = FG.cannotWork(plan.metal, plan.grade, who);
    if (why) return why[0].toUpperCase() + why.slice(1) + '.';
    for (const x of Object.keys(cats)) if (CH.invCount(S.inv, x) < 1 + (x === feederId ? 1 : 0)) return `You have no ${ITEMS[x].name} to spare.`;
    const fee = this.forgeFee(plan, smith);
    if (S.coin < fee) return 'Not enough money.';
    S.coin -= fee;
    for (const x of Object.keys(cats)) CH.invRemove(S.inv, x, 1);
    const chance = FG.forgeChance(plan.grade, who, cats), ok = roll() < chance, flawless = ok && roll() < FG.flawlessChance(who, cats);
    const kept = !ok && !!cats.ectoplasm;
    if (!kept) CH.invRemove(S.inv, feederId, 1);
    const was = ITEMS[ref.id].name, from = ITEMS[feederId].name;
    let to = null, note = '';
    if (ok) { to = flawless ? plan.flawless : plan.to; note = this.forgeSetRef(ref, chk.c, to); }
    this.forgeAfter('infuse', smith, ok ? 2 : 1);
    const hand = smith ? `${smith.name} poured` : 'You poured';
    this.journal(ok ? `${hand} the essence of ${from} into ${this.whose(chk.c)} ${was}${flawless ? ', flawlessly' : ''}: it is now ${ITEMS[to].name}${fee ? ` (${fmtCoins(fee)})` : ''}.${note}`
      : `${hand} the essence of ${from} into ${this.whose(chk.c)} ${was}, but it would not take${kept ? '; the ectoplasm held it, and you have it back' : ` and ${from} was spent`}${fee ? ` (${fmtCoins(fee)})` : ''}.`);
    return { ok, flawless, to, fee, chance, kept, note };
  }
  // Draw essence k out of a piece in the pack into a shard. Returns an error, or { to, p, fee }.
  forgeDistil(id, k, smith = null) {
    const S = this.S;
    if (CH.invCount(S.inv, id) < 1) return 'Not in your pack.';
    if (this.isLocked(id)) return `${ITEMS[id].name} is locked. Unlock it first.`;
    const who = this.forgeWho(smith), plan = FG.distilPlan(id, k, who);
    if (plan.why) return plan.why;
    const why = FG.cannotWork(plan.metal, 0, who);
    if (why) return why[0].toUpperCase() + why.slice(1) + '.';
    const fee = this.forgeFee(plan, smith);
    if (S.coin < fee) return 'Not enough money.';
    S.coin -= fee;
    const name = ITEMS[id].name;
    CH.invRemove(S.inv, id, 1);
    CH.invAdd(S.inv, plan.to, 1);
    this.forgeAfter('distil', smith, 0.8);
    this.journal(`${smith ? `${smith.name} drew` : 'You drew'} the ${AF.AFFIXES[k].name.toLowerCase()} essence out of ${name}: ${ITEMS[plan.to].name}${fee ? ` (${fmtCoins(fee)})` : ''}.`);
    return { to: plan.to, p: plan.p, fee };
  }
  // Draw affix k back out of the piece at ref, as a shard at half its points. Returns an error, or { to, shard, fee }.
  forgePurge(ref, k, smith = null) {
    const S = this.S, chk = this.forgeCheckRef(ref);
    if (typeof chk === 'string') return chk;
    const plan = FG.purgePlan(ref.id, k), who = this.forgeWho(smith);
    if (plan.why) return plan.why;
    const why = FG.cannotWork(plan.metal, 0, who);
    if (why) return why[0].toUpperCase() + why.slice(1) + '.';
    const fee = this.forgeFee(plan, smith);
    if (S.coin < fee) return 'Not enough money.';
    S.coin -= fee;
    const was = ITEMS[ref.id].name, note = this.forgeSetRef(ref, chk.c, plan.to);
    if (plan.shard) CH.invAdd(S.inv, plan.shard, 1);
    this.forgeAfter('purge', smith, 1);
    this.journal(`${smith ? `${smith.name} drew` : 'You drew'} ${AF.AFFIXES[k].name} back out of ${this.whose(chk.c)} ${was}${plan.shard ? `, into ${ITEMS[plan.shard].name}` : ''}${fee ? ` (${fmtCoins(fee)})` : ''}.${note}`);
    return { to: plan.to, shard: plan.shard, fee, note };
  }
  // Weld two pieces from the pack into a greater kind. Returns an error, or { to, fee, lost }.
  forgeWeld(aId, bId, smith = null) {
    const S = this.S;
    if (CH.invCount(S.inv, aId) < 1 || CH.invCount(S.inv, bId) < (aId === bId ? 2 : 1)) return 'Both pieces must be in your pack (take them off first).';
    for (const x of [aId, bId]) if (this.isLocked(x)) return `${ITEMS[x].name} is locked. Unlock it first.`;
    const plan = FG.weldPlan(aId, bId), who = this.forgeWho(smith);
    if (plan.why) return plan.why;
    const why = FG.cannotWork(plan.metal, plan.grade, who);
    if (why) return why[0].toUpperCase() + why.slice(1) + '.';
    const fee = this.forgeFee(plan, smith);
    if (S.coin < fee) return 'Not enough money.';
    S.coin -= fee;
    const an = ITEMS[aId].name, bn = ITEMS[bId].name;
    CH.invRemove(S.inv, aId, 1); CH.invRemove(S.inv, bId, 1);
    CH.invAdd(S.inv, plan.to, 1);
    this.forgeAfter('weld', smith, 3);
    this.journal(`${smith ? `${smith.name} welded` : 'You welded'} ${an} and ${bn} into ${/^[AEIOU]/.test(ITEMS[plan.to].name) ? 'an' : 'a'} ${ITEMS[plan.to].name}${fee ? ` (${fmtCoins(fee)})` : ''}.`);
    return { to: plan.to, fee, lost: plan.lost };
  }
  // Fold three of one piece (the host and the two plainest copies in the pack) into one of the next metal.
  forgeFold(hostId, smith = null) {
    const S = this.S;
    const plan = FG.foldPlan(hostId, S.inv, S.locked || {}), who = this.forgeWho(smith);
    if (plan.why) return plan.why;
    if (plan.short) return `You need ${plan.short} more ${ITEMS[FG.plainOf(hostId)].name}${plan.short > 1 ? 's' : ''} (unlocked, in your pack).`;
    const why = FG.cannotWork(plan.metal, plan.grade, who);
    if (why) return why[0].toUpperCase() + why.slice(1) + '.';
    const fee = this.forgeFee(plan, smith);
    if (S.coin < fee) return 'Not enough money.';
    S.coin -= fee;
    for (const x of [hostId, ...plan.with]) CH.invRemove(S.inv, x, 1);
    CH.invAdd(S.inv, plan.to, 1);
    this.forgeAfter('fold', smith, 3);
    this.journal(`${smith ? `${smith.name} folded` : 'You folded'} three ${ITEMS[FG.plainOf(hostId)].name}s into ${/^[AEIOU]/.test(ITEMS[plan.to].name) ? 'an' : 'a'} ${ITEMS[plan.to].name}${fee ? ` (${fmtCoins(fee)})` : ''}.`);
    return { to: plan.to, fee, lost: plan.lost };
  }

  // ------------------------------------------------------------------ auto gear (rpg/autogear.js)
  autoCfg() { return AG.autoCfg(this.S); }
  // ... as it counts for a group: only the party is dressed for a class you choose (#421)
  autoCfgFor(kind) { const A = this.autoCfg(); return kind === 'party' ? A : AG.withoutAims(A); }
  // Who can wear gear at all: not a beast, a monster in its own body, or a made form (a golem, an imp, a wisp).
  // who auto-equip and the gear buttons are for: anyone who can wear a person's gear (character.js wearsGear: goblins,
  // hobgoblins and the like too), but not a golem or other made body
  dressable(c) { return !!c && !c.form && CH.wearsGear(c); }
  // In the order set in the settings (it settles who gets a piece that suits two equally); anyone not placed yet comes after, as listed.
  autoSort(list) {
    const order = this.autoCfg().order || [];
    const ix = (c) => { const i = order.indexOf(AG.charKey(c)); return i < 0 ? order.length + list.indexOf(c) : i; };
    return [...list].sort((a, b) => ix(a) - ix(b));
  }
  // Who auto-equip dresses from the pack: the party with you.
  autoChars() { return this.autoSort(this.partyChars().filter((c) => this.dressable(c))); }
  // Whom the Party, Followers or Lair tab dresses (those who can wear gear): the whole party (those waiting somewhere
  // too); your people at home, at the guild or out working (not those in your party, and not the lair's, which have
  // their own); or the lair's members at the lair. The party's gear never goes to the other two: they dress from what
  // is in your pack and, passed between them, what they wear themselves.
  autoGroup(kind) { return this.autoSort(this.autoMembers(kind).filter((c) => this.dressable(c))); }
  // Everyone in a group, gear or not.
  autoMembers(kind) {
    const S = this.S, comp = (id) => S.companions[id], alive = (id) => S.npcs[id]?.alive !== false;
    let list;
    if (kind === 'party') list = [S.player, ...S.party.map(comp)];
    else if (kind === 'followers') list = Object.entries(S.made || {}).filter(([id, m]) => !m.gone && !m.pending && m.method !== 'lair' && !S.party.includes(id) && alive(id)).map(([id]) => comp(id));
    else if (kind === 'lair') list = S.lair && !S.lair.lost ? LR.members(S).filter((id) => this.lairHere(id)).map(comp) : [];
    else list = this.partyChars();
    return list.filter(Boolean);
  }
  // Those of a group auto-equip leaves out because they wear no gear, and why.
  autoLeftOut(kind) {
    return this.autoMembers(kind).filter((c) => !this.dressable(c)).map((c) => ({ name: c.name, why: c.form ? 'a made body, it wears nothing' : 'a beast, it fights with tooth and claw' }));
  }
  // Whether gear passes between those dressed together: the party's setting, or the Followers' or the Lair's own.
  autoShare(kind) { const E = this.autoCfg().equip; return kind === 'followers' ? E.shareFollowers : kind === 'lair' ? E.shareLair : E.share; }
  // A shop at home as auto-sell and auto-buy see it.
  shopMarket(npc, shopId) {
    const shop = SOC.SHOPS[shopId];
    return {
      name: shop.name,
      stock: this.shopItems(shopId).map((id) => ({ id, price: this.buyPrice(id, npc) })),
      sellPrice: (id) => { const it = ITEMS[id]; return it && it.type !== 'quest' && (shop.buys.includes(SOC.categoryOf(it)) || shop.fence) ? this.sellPrice(id, npc, null, shop) : 0; },
      buy: (id, n) => this.buy(id, n, npc, shopId),
      sell: (id, n) => this.sell(id, n, npc, shop),
    };
  }
  // A market abroad (the city market, or one of a walkable city's shops).
  abroadMarket(shop = null) {
    const S = this.S, R = S.abroad?.region;
    return {
      name: shop ? TR.CITY_SHOPS[R]?.[shop]?.name || 'the market' : 'the market',
      stock: TR.cityStock(R, shop, dayOf(S.t)),
      sellPrice: (id) => (this.mineAlone(id) ? 0 : TR.citySellPrice(R, id, shop)),
      buy: (id, n) => { const x = TR.cityStock(R, shop, dayOf(S.t)).find((y) => y.id === id); if (!x) return 'Not for sale here.'; if (S.coin < x.price * n) return 'Not enough money.'; S.coin -= x.price * n; CH.invAdd(S.inv, id, n); this.sfx('coin'); return null; },
      sell: (id, n) => { const p = TR.citySellPrice(R, id, shop); if (!p) return 'They don\'t buy that.'; if (!CH.invRemove(S.inv, id, n)) return 'You don\'t have that.'; S.coin += p * n; this.sfx('coin'); return null; },
    };
  }
  autoEquipPlan(chars = this.autoChars(), kind = 'party') {
    this.saviorSync(...chars);
    const home = this.homeGear(), plan = AG.planEquip(chars, home.length ? this.gearPool(home) : this.S.inv, this.autoCfgFor(kind), this.autoShare(kind));
    // which of the pieces come from a chest: those the pack, and what comes off, have not got
    if (home.length) {
      const have = new Map(), left = new Map(home.map((x) => [x, x.n])), add = (id, n) => have.set(id, (have.get(id) || 0) + n);
      for (const x of this.S.inv) add(x.id, x.n);
      for (const r of plan.rows) for (const ch of r.changes) if (ch.from) add(ch.from, 1);
      for (const r of plan.rows) for (const ch of r.changes) {
        if (!ch.to) continue;
        if (have.get(ch.to) > 0) { add(ch.to, -1); continue; }
        const x = home.find((y) => y.id === ch.to && left.get(y) > 0);
        if (x) { left.set(x, left.get(x) - 1); ch.home = x.where; }
      }
    }
    return plan;
  }
  // Gear in your own chests (rpg/homegear.js): every piece and where it lies; the pack with it, as auto-equip sees it; and
  // one piece brought from there into the pack to be put on ({ entry, back }).
  borderPlan() { return this.city ? (this._borderPlan ||= buildPlan()) : this.world?.plan; }
  homeGear() { return HG.gear(this.S, this.borderPlan()); }
  gearPool(home = this.homeGear()) { return [...this.S.inv, ...home.map(({ id, n }) => ({ id, n }))]; }
  takeHome(id, one = null) { return HG.take(this.S, this.borderPlan(), id, one); }
  // Carry out the plan for the rows chosen (all of them unless a list of characters is given).
  autoEquipApply(plan, only = null) {
    const rows = only ? plan.rows.filter((r) => only.includes(r.c)) : plan.rows;
    const errs = AG.applyEquip({ rows }, this.S.inv, (id) => this.takeHome(id));
    const n = rows.reduce((s, r) => s + r.changes.length, 0);
    if (n) { for (const r of rows) if (r.changes.length) this.redressed?.(r.c); this.refreshPlayerModel(); }
    return { n, errs };
  }
  // Take everything off these characters and put it in your pack (the Inventory tab's Remove and Remove all, the
  // Guild and Lair tabs' Remove all). A cursed piece stays on: taken off, it breaks, and a sweep never breaks anything.
  // Returns { n: pieces taken off, kept: cursed pieces left on }.
  stripGear(chars) {
    const S = this.S;
    let n = 0, kept = 0;
    for (const c of new Set(chars)) {
      if (!c?.equip) continue;
      const worn = () => CH.SLOTS.filter((s) => c.equip[s]).length, had = worn();
      for (const s of CH.SLOTS) { const id = c.equip[s]; if (id && !ITEMS[id]?.cursed) CH.unequip(c, S.inv, s); }
      const left = worn();
      n += had - left; kept += left;
      if (had > left) this.redressed(c, true);
    }
    if (n) { this.refreshPlayerModel(); this.entities?.rebuildModels?.(); }
    return { n, kept };
  }
  // How many pieces these characters wear between them (what Remove all would take off, cursed ones aside)
  gearWorn(chars) { return [...new Set(chars)].reduce((t, c) => t + (c?.equip ? CH.SLOTS.filter((s) => c.equip[s] && !ITEMS[c.equip[s]]?.cursed).length : 0), 0); }
  autoSellPlan(market) { return AG.planSell(this.autoChars(), this.S.inv, this.autoCfg(), market, this.S.locked || {}); }
  // Sell the rows chosen: { n: pieces sold, got: coin, errs }
  autoSellApply(market, rows) {
    const S = this.S, errs = [];
    let n = 0, got = 0;
    for (const r of rows) {
      if (this.isLocked(r.id)) { errs.push(`${ITEMS[r.id].name} is locked.`); continue; }
      const had = S.coin, err = market.sell(r.id, r.n);
      if (err) errs.push(`${ITEMS[r.id].name}: ${err}`);
      else { n += r.n; got += S.coin - had; }
    }
    if (n) this.journal(`You sold ${n} piece${n === 1 ? '' : 's'} at ${market.name || 'the shop'} for ${fmtCoins(got)}.`);
    return { n, got, errs };
  }
  autoBuyPlan(market) { return AG.planBuy(this.autoChars(), this.gearPool(), this.autoCfg(), market, this.S.coin); }
  // Buy the rows chosen; gear bought for someone goes straight on them if the settings say so (and the rest of the
  // party's gear is then settled again, so what they took off can go to someone else).
  autoBuyApply(market, rows) {
    const S = this.S, A = this.autoCfg(), errs = [];
    let n = 0, spent = 0, worn = 0;
    for (const r of rows) {
      const had = S.coin, err = market.buy(r.id, r.n);
      if (err) { errs.push(`${ITEMS[r.id].name}: ${err}`); continue; }
      n += r.n; spent += had - S.coin;
      if (r.kind === 'equip' && A.buy.equipNow && r.who) {
        const e = CH.equipItem(r.who, S.inv, r.id, r.slot);
        if (e) errs.push(`${r.who.name}: ${e}`); else { worn++; this.redressed?.(r.who); }
      }
    }
    if (worn) { this.autoEquipApply(this.autoEquipPlan()); this.refreshPlayerModel(); }
    if (n) this.journal(`You bought ${n} piece${n === 1 ? '' : 's'} at ${market.name || 'the shop'} for ${fmtCoins(spent)}.`);
    return { n, spent, worn, errs };
  }

  // ------------------------------------------------------------------ dialogue
  dialogueFor(kind, ctx) { return buildDialogue(this, kind, ctx); }

  // ------------------------------------------------------------------ law: the cells
  jail(days, place) {
    const S = this.S;
    this.mode = 'explore';
    this.journal(`You spend ${days} day(s) in the cells of ${this.placeLabel(place)}. Your bounty there is cleared.`, true);
    this.advanceTime(days * DAY);
    S.bounty[place] = 0;
    this.alarm = null;
    for (const c of this.partyChars()) { c.hp = Math.max(c.hp, Math.round(CH.derived(c).maxHp * 0.5)); }
    if (this.city && place === this.city.region) { this.placePlayer(this.world.plan.meta[place].jail, undefined, { leaveHorse: true }); return; }
    const P = PLACES[place] || PLACES.erantel;
    const b = this.world.plan.buildings.er_barracks_n;
    const p = this.player.body.pos;
    const at = place === 'erantel' && b ? b.door : { x: P.x, z: P.z + 3 };
    p.x = at.x + 0.5; p.z = at.z + 2.5; p.y = this.world.surfaceY(Math.floor(p.x), Math.floor(p.z));
    this.player.body.vel = { x: 0, y: 0, z: 0 };
  }

  // ------------------------------------------------------------------ spells and skills outside battle
  // Which of a character's abilities can be used from the character sheet right now.
  fieldCastable(c, id) {
    const A = ABILITIES[id];
    if (!A || !A.field || A.unfinished || this.mode === 'battle' || this.S?.coopDown) return false;
    if (A.flySpell && c !== this.S.player) return false;
    if (this.tomb && !A.lightSpell && !A.teleport) return false; // the Tomb's own magic swallows anything that would carry you off (a teleport is offered, and says so: castField)
    return CH.knownAbilities(c).includes(id);
  }
  fieldTargets() { return this.partyChars(); }
  // Where Teleportation can take the party from here (rpg/travel.js decides which places count).
  teleportDestinations() { return TR.teleportPlaces(this.S, PLACES, this.player.body.pos, this.world.plan.buildings); }
  // Why no teleport works inside the Tomb, and what does.
  wardedWord(A) { return `Nazarick's wards stop ${A.name}: only the Ring of Ainz Ooal Gown can teleport in here.${this.tomb?.gate && this.tomb.why === 'guest' ? ' The Gate on this floor (the violet ring on your map) takes you to the other floors, or out.' : ''}`; }
  // Cast a field ability. Returns a message for the player (what happened, or why it could not).
  castField(c, id, t = c, opt = {}) {
    const S = this.S, A = ABILITIES[id];
    if (!this.fieldCastable(c, id)) return `${A?.name || id} cannot be used here.`;
    if ((A.mp || 0) > c.mp) return `${c.name} needs ${A.mp} MP for ${A.name} (has ${Math.floor(c.mp)}).`;
    if ((A.sp || 0) > c.sp) return `${c.name} needs ${A.sp} SP for ${A.name}.`;
    const d = CH.derived(c);
    let msg = '';
    if (A.wyrmForm) { // the True Dragon's own shape, for as long as they like (rpg/wyrmform.js)
      c.dragonOut = c.dragonOut ? 0 : 1; c.dragonTuck = 0;
      this.tuckDragons();
      if (c === S.player) this.refreshPlayerModel();
      const you = c === S.player;
      msg = !c.dragonOut ? `${you ? 'You fold' : `${c.name} folds`} the dragon away.`
        : c.dragonTuck ? `There is no room for a dragon here. ${you ? 'You' : c.name} will take the shape on open ground.` : `${you ? 'You are' : `${c.name} is`} the dragon.`;
    } else if (A.veil) {
      c.suppression = c.suppression === A.veil ? 0 : A.veil;
      msg = c.suppression ? `${c.name} conceals ${A.veil*100}% of their presence.` : 'Presence released.';
    } else if (A.sight) {
      S.player.sight = A.sight;
      S.player.sightUntil = S.t + HOUR;
      msg = 'You can see through concealed presence for an hour.';
    } else if (A.bloom) {
      if (this.city || S.abroad || S.coop) return 'Find open grass in the solo borderlands.';
      const n = bloom(this.world, this.player.body.pos);
      if (!n) return 'No open grass nearby.';
      msg = `${n} flowers bloom.`;
    } else if (A.lightSpell) {
      S.lightUntil = S.t + 6 * HOUR;
      msg = `${c.name} conjures a floating light. It will last about six hours.`;
    } else if (A.flySpell) {
      this.flyTime = 25;
      msg = 'You rise into the air. Hold jump to climb, C to sink. The spell fades in about 25 seconds.';
    } else if (A.teleport) {
      if (this.tomb) return this.wardedWord(A);
      if (S.abroad) return 'Teleportation reaches only within the borderlands; every place you know is too far from here.';
      if (this.scenes.active || (this.mode !== 'explore' && this.mode !== 'menu')) return 'Not now.';
      const D = this.teleportDestinations().find((d) => d.id === opt.dest);
      if (!D) return opt.dest ? 'You are already there.' : 'Choose a place you have been to.';
      const at = TR.landingSpot(this.world, D.x, D.z, heightAt, D.near ?? null);
      if (!at) return `There is no open ground at ${D.name} to arrive on.`;
      const p = this.player.body.pos, from = { x: p.x, y: p.y, z: p.z };
      // the spell carries the party, and the horse with it: ridden, you arrive in the saddle; tied up beside you, it
      // arrives beside you (or just outside, if you land indoors). A horse left elsewhere stays where it was.
      const hadHorse = this.horseWithYou(from);
      // seen to happen (warp): the party drawn up into the light here, and out of it there
      this.warp(A.gate ? 'gate' : 'arcane', () => {
        const p = this.player.body.pos, from = { x: p.x, y: p.y, z: p.z };
        p.x = at.x + 0.5; p.y = at.y; p.z = at.z + 0.5;
        this.player.body.vel = { x: 0, y: 0, z: 0 };
        this.intKey = null; this.lastRegion = null; this.flyTime = 0;
        this.r.updateChunks(this.world, p.x, p.z, 400);
        this.horseAlong(from);
        if (!A.instant) this.advanceTime(TR.TELEPORT.minutes * 60); // Greater Teleportation and Gate take no time to cast
      });
      // Gate: the portal reaches the companions you left waiting in the borderlands too, and they step through
      const pulled = A.gate ? S.party.filter((pid) => { const x = S.companions[pid]; if (!x?.waitAt || x.waitAt.city || x.caravan) return false; x.waitAt = null; return true; }).map((pid) => S.companions[pid].name) : [];
      const left = S.party.filter((pid) => S.companions[pid]?.waitAt).map((pid) => S.companions[pid].name);
      msg = A.gate ? `${c === S.player ? 'You open' : c.name + ' opens'} a Gate: a disc of darkness, and the party walks out of it at ${D.name}.${pulled.length ? ` ${pulled.join(' and ')} step${pulled.length > 1 ? '' : 's'} through from where you left them.` : ''}`
        : `${c === S.player ? 'You speak' : c.name + ' speaks'} the words of ${A.name}; the world folds, and the party stands at ${D.name}.`;
      if (hadHorse) msg += ` ${S.horse.name} comes through with you.`;
      if (left.length) msg += ` ${left.join(' and ')} ${left.length > 1 ? 'are' : 'is'} still waiting where you left them.`;
      this.journal(`Teleported to ${D.name}.`);
    } else if (A.revive) {
      if (!(t.injured > 0)) return `${t.name} carries no wound from a fall in battle; ${A.name} would do nothing.`;
      t.injured = 0;
      t.hp = Math.max(t.hp, Math.round(CH.derived(t).maxHp * (A.revive >= 1 ? 1 : 0.3)));
      msg = `${c.name} calls ${t.name} back from the brink. Their battle wounds are gone${A.revive >= 1 ? ', and they stand whole' : ''}.`;
    } else if (A.kind === 'heal') {
      const amt = Math.round((A.base || 0) + (A.power || 0) * CH.healPower(d, A));
      const who = A.allies || (A.aoe && A.target === 'self') ? this.partyChars() : [t];
      const parts = [];
      for (const x of who) {
        const undead = !!RACES[x.race]?.undead;
        // spirits mend the living and the dead alike, as in battle (rpg/combat.js healEffect)
        if (A.energy !== 'spirit' && A.energy !== 'none' && !A.tends && (A.energy === 'negative' ? !undead : undead)) { parts.push(A.energy === 'negative' ? `${x.name} is alive and ${A.harmLiving ? 'would be withered' : 'cannot be mended by it'}` : `${x.name} is undead and would be burned`); continue; }
        const max = CH.derived(x).maxHp, before = x.hp;
        x.hp = Math.min(max, x.hp + amt);
        const got = Math.round(x.hp - before);
        if (got > 0) { parts.push(`${x.name} +${got} HP`); CH.addDeed(c, 'healed', got); }
      }
      if (!parts.some((p) => p.includes('+'))) return parts.length ? parts.join('; ') + '.' : `Nobody needs healing.`;
      msg = `${A.name}: ${parts.join(', ')}.`;
    } else if (A.fieldFx) {
      const r = this.fieldEffect(c, A);
      if (!r.ok) return r.msg;
      msg = r.msg;
      if (r.paid) { if (A.tier) CH.addDeed(c, 'spells'); this.sfx('cast'); return msg; }
    } else return `${A.name} has no use outside battle.`;
    c.mp -= A.mp || 0; c.sp -= A.sp || 0;
    if (A.tier) CH.addDeed(c, 'spells');
    this.sfx(A.kind === 'heal' ? 'heal' : 'cast');
    return msg;
  }

  // What the story's everyday and great magic does outside battle (data/canon_magic.js fieldFx). Returns {ok, msg}.
  fieldEffect(c, A) {
    const S = this.S, P = this.player.body.pos, party = this.partyChars();
    const no = (msg) => ({ ok: false, msg }), ok = (msg) => ({ ok: true, msg });
    const way = (x, z) => { const d = Math.hypot(x - P.x, z - P.z); return d < 8 ? 'right here' : `about ${Math.max(10, Math.round(d / 10) * 10)} paces ${H.bearing(P.x, P.z, x, z)}`; };
    const sp = (n) => { for (const x of party) x.sp = Math.min(CH.derived(x).maxSp, x.sp + n); };
    const wild = !this.city && !this.tomb;
    // the crystal throne in the Throne Room is a World Item, the Throne of Kings, and it shuts the whole Tomb off from
    // divination: nothing that finds or watches works inside (data/canon_items.js; the README says so)
    if (this.tomb && ['locate', 'scry', 'scry_near', 'scry_far'].includes(A.fieldFx)) return no('Nothing shows. The Throne of Kings, the World Item that is the Tomb\'s crystal throne, shuts all of Nazarick off from divination.');
    switch (A.fieldFx) {
      case 'warm': sp(10); return ok(`${c.name} warms the party's food through. Everyone eats hot (+10 SP each).`);
      case 'water': sp(6); return ok(`Clean water fills every cup and flask (+6 SP each).`);
      case 'compass': {
        if (!wild) return no('The needle spins: you are already in a settlement.');
        const towns = Object.values(PLACES).filter((q) => q.kind === 'village' || q.kind === 'city' || q.kind === 'town');
        const near = towns.reduce((a, b) => (Math.hypot(a.x - P.x, a.z - P.z) < Math.hypot(b.x - P.x, b.z - P.z) ? a : b));
        return ok(`A small needle of light points the way: ${near.name}, ${way(near.x, near.z)}.`);
      }
      case 'compass_all': {
        const qt = questTargets(this).filter((t) => t.x != null);
        if (!qt.length) return no('Nothing you are after has a place the needles can find.');
        return ok(qt.map((t) => `${t.title}: ${t.what}, ${way(t.x, t.z)}`).join('\n'));
      }
      case 'board': S.boardUntil = S.t + 2 * HOUR; return ok('A floating board of force falls in behind you. For two hours you can carry 40 more before you are slowed.');
      case 'odorless': S.odorlessUntil = S.t + 2 * HOUR; return ok('Your scent is gone. For two hours, anything hunting you notices you half as fast.');
      case 'march': S.marchUntil = S.t + HOUR; return ok('Your stride lengthens. For an hour you move a quarter faster.');
      case 'unknowable': S.unknowableUntil = S.t + 10 * 60; return ok('You vanish from every sense. For ten minutes nothing notices you.');
      case 'message': {
        const lines = Object.entries(S.companions).filter(([, x]) => x?.classes).map(([id, x]) => {
          const d = CH.derived(x), where = x.caravan ? 'on the road with a caravan' : x.waitAt ? `waiting at ${x.waitAt.place}` : S.party.includes(id) ? 'with you' : 'away';
          return `${x.name} (${where}): HP ${Math.round(x.hp)}/${d.maxHp}${x.injured ? ', wounded' : ''}${x.pendingLevels ? ', ready to advance' : ''}.`;
        });
        return lines.length ? ok(`${c.name} reaches out mind to mind.\n${lines.join('\n')}`) : no('There is nobody of yours to send a Message to.');
      }
      case 'spring': {
        if (this.tomb) return no('The Tomb\'s floors will not open for a spring.');
        for (const x of party) { const d = CH.derived(x); x.hp = Math.min(d.maxHp, x.hp + d.maxHp * 0.4); x.sp = d.maxSp; }
        this.advanceTime(HOUR);
        return ok('Steaming water wells up out of the ground. The party soaks for an hour: 40% of everyone\'s HP comes back, and all their SP.');
      }
      case 'locate': {
        const here = wild ? TRE.WORLD_CHESTS : this.tomb ? [] : this.world.landChests || []; // (in another land, the chests left about there)
        if (!here.length) return no('Locate Object finds nothing from here.');
        const left = here.filter((ch) => !S.chests?.[wildChestKey(ch)]);
        if (!left.length) return no(wild ? 'Every chest left in the wild has been opened.' : 'Every chest left about here has been opened.');
        const n = left.reduce((a, b) => (Math.hypot(a.x - P.x, a.z - P.z) < Math.hypot(b.x - P.x, b.z - P.z) ? a : b));
        return ok(`The spell tugs at you: a ${n.label.toLowerCase()} lies ${way(n.x, n.z)}.`);
      }
      case 'scry': case 'scry_near': case 'scry_far': {
        if (!wild) return no('There is nothing out here to watch.');
        const R = A.fieldFx === 'scry_far' ? 300 : A.fieldFx === 'scry' ? 200 : 100;
        const packs = this.entities.packs.filter((pk) => pk.ents.length && Math.hypot(pk.home.x - P.x, pk.home.z - P.z) < R);
        if (!packs.length) return ok(`${A.name}: no monsters within ${R} paces.`);
        return ok(`${A.name}:\n` + packs.map((pk) => { const e = pk.ents[0].body.pos; return `${countNames(pk.members.map(([mid]) => MONSTERS[mid]?.name || mid))}, ${way(e.x, e.z)}`; }).join('\n'));
      }
      case 'weather': {
        if (this.tomb || this.city) return no('There is no sky here to command.');
        S.clearSkyUntil = S.t + 6 * HOUR;
        return ok('The clouds tear apart at your word. No rain, storm or fog for the next six hours.');
      }
      case 'fortress': {
        if (!wild) return no('There is no room for a tower here.');
        c.mp -= A.mp || 0; // paid now: the night that follows is the spell
        this.rest(8, true, 'fortress');
        return { ok: true, msg: 'A tower of black stone rises around the party. You sleep behind its walls and wake restored.', paid: true };
      }
    }
    return no(`${A.name} has no use outside battle.`);
  }

  // ------------------------------------------------------------------ items outside battle
  useItem(id, who = this.S.player) {
    const S = this.S, it = ITEMS[id];
    if (!it) return 'Unknown item.';
    if (it.type === 'book') return this.readBook(id, who);
    const u = it.use;
    if (!u || !u.field) return 'You can only use that in battle.';
    if (u.special) return 'Choose what to do with it first.'; // specialUse, through the item window
    if (u.keep ? !S.inv.some((x) => x.id === id) : !CH.invRemove(S.inv, id, 1)) return 'You have none.'; // the Great Wine Pot never empties
    const d = CH.derived(who);
    const undead = RACES[who.race].undead;
    if (u.heal) {
      const amt = u.negative ? (undead ? u.heal : -Math.round(u.heal / 2)) : (undead && !u.food ? -Math.round(u.heal / 2) : Math.round(u.heal * (u.food ? PER.foodMul(who) : 1)));
      who.hp = clamp(who.hp + amt, 1, d.maxHp);
    }
    if (u.healPct) who.hp = clamp(who.hp + d.maxHp * u.healPct * (undead ? -0.5 : 1), 1, d.maxHp);
    if (u.mp) who.mp = Math.min(d.maxMp, who.mp + u.mp);
    if (u.sp) who.sp = Math.min(d.maxSp, who.sp + u.sp);
    if (u.cast === 'light_healing') who.hp = clamp(who.hp + (undead ? -15 : 30), 1, d.maxHp); // the scroll's light burns the undead, as in battle
    if (u.food) this.advanceTime(5 * 60);
    this.sfx(/potion|elixir|ale|wine|water|mead|tea|milk/.test(id) ? 'drink' : u.food ? 'eat' : 'pickup');
    return null;
  }
  // The story's items with a choice in them (data/canon_items.js). pick: the race (Seeds of the World Tree), the
  // CALORIC_ASKS index (Caloric Stone) or the item to turn into coin (Exchange Box); the Mirror needs none.
  // Returns an error, or null; a message to show is left in this.lastUseMsg.
  specialUse(id, who = this.S.player, pick) {
    const S = this.S, it = ITEMS[id], kind = it?.use?.special;
    this.lastUseMsg = null;
    if (!kind) return 'Nothing to do with it.';
    if (!CH.invCount(S.inv, id)) return 'You have none.';
    if (kind === 'seeds' || kind === 'rebirth') {
      if (!RACES[pick]) return 'Choose a race.';
      if (pick === who.race) return `${who.name} is already ${RACES[pick].name.toLowerCase()}.`;
      if (!this.canReachFollower(who)) return `${who.name} is not with you.`;
      if (who.preset || who.canon) return `${who.name} stays as the story made them.`;
      if (who.form || who.monster || who.beast) return `${who.name} is not of a playable race.`;
      const was = RACES[who.race].name, fromRace = who.race;
      CH.invRemove(S.inv, id, 1);
      const n = CH.changeRace(who, pick);
      who.look = BB.tidyLook(who.look, fromRace, who.sex, pick, who.sex);
      const nid = this.idOfChar(who);
      if (nid && S.npcs[nid]) S.npcs[nid].race = pick;
      this.redressed(who);
      this.journal(`${who.name} ${kind === 'seeds' ? 'took the Seeds of the World Tree' : 'breathed the smoke of the Incense of Rebirth'}: once ${was.toLowerCase()}, now ${RACES[pick].name.toLowerCase()}.${n ? ` ${n} racial level${n > 1 ? 's' : ''} the new body cannot hold wait to be chosen again.` : ''}`, true);
      return null;
    }
    // the Draught of the Other Self (this game's own): remade as the other sex, all else kept
    if (kind === 'othersex') {
      if (!this.canReachFollower(who)) return `${who.name} is not with you.`;
      const no = BB.changeable(who);
      if (no) return no;
      const sex = who.sex === 'f' ? 'm' : 'f';
      CH.invRemove(S.inv, id, 1);
      who.look = BB.tidyLook(who.look, who.race, who.sex, who.race, sex);
      const was = who.sex === 'f' ? 'f' : 'm';
      who.sex = sex;
      CH.swapKits(who, was); // his skills become hers in the same places, or hers his (the class tree's: rpg/tree.js)
      CH.settleGear(who, S.inv); // (a dress comes off: rpg/character.js ownerProblem)
      this.redressed(who);
      this.lastUseMsg = `${who === S.player ? 'You drink' : `${who.name} drinks`} the Draught of the Other Self. A shiver, a giddy moment, and ${who === S.player ? 'you are' : `${who.name} is`} a ${sex === 'f' ? 'woman' : 'man'}, and still ${who === S.player ? 'yourself' : 'the same person'} in every other way.`;
      this.journal(this.lastUseMsg, true);
      return null;
    }
    if (kind === 'caloric') {
      const ask = CALORIC_ASKS[pick];
      if (!ask) return 'Choose what to ask for.';
      CH.invRemove(S.inv, id, 1);
      for (const [mid, n] of ask.give) CH.invAdd(S.inv, mid, n);
      this.lastUseMsg = `The Caloric Stone burns away, and in its place: ${ask.give.map(([mid, n]) => `${n} × ${ITEMS[mid].name}`).join(', ')}.`;
      this.journal(this.lastUseMsg, true);
      return null;
    }
    if (kind === 'exchange') {
      const x = ITEMS[pick];
      if (!x || !CH.invCount(S.inv, pick)) return 'Choose something you carry.';
      if (!exchangeable(x, pick)) return `The box will not take the ${x.name}: only things that were never alive.`;
      const coin = Math.max(1, Math.floor(x.value * EXCHANGE_RATE));
      CH.invRemove(S.inv, pick, 1);
      S.coin += coin;
      this.sfx('coin');
      this.lastUseMsg = `The ${x.name} goes into the box and comes out as ${coin} copper's worth of gold.`;
      return null;
    }
    if (kind === 'mirror') {
      const r = this.fieldEffect(who, { fieldFx: 'scry_far', name: it.name });
      if (!r.ok) return r.msg;
      this.lastUseMsg = r.msg;
      return null;
    }
    return 'Nothing to do with it.';
  }
  readBook(id, who = this.S.player, pick = null) {
    const it = ITEMS[id];
    if (it.lore) { this.ui.message(it.name, it.lore); return null; }
    if (it.respec) return this.unmake(who, id);
    if (it.unlevel) return this.unmakeOne(who, pick, id);
    if (it.rebirth) return this.rebirth(who, pick, id);
    if (!it.teaches) return 'Nothing to learn.';
    const ab = ABILITIES[it.teaches];
    if ((who.learned || []).includes(it.teaches)) return `${who.name} already knows ${ab.name}.`;
    const school = ab.school || 'arcane';
    const casterType = school === 'necro' ? 'arcane' : school;
    if (school === 'martial') { // a martial-arts manual: for those who fight with a weapon or fists by trade
      if (!CH.fightsByTrade(who)) return `${who.name} has no warrior's training to make anything of it.`;
    } else if (ab.superTier) {
      if (!CH.tierOk(who, it.teaches)) return `${ab.name} is super-tier magic. Only someone of total level ${CH.SUPER_TIER_LEVEL} or more can use it.`;
    } else {
      if (!CH.casterLevels(who)[casterType]) return `${who.name} has no ${casterType} caster levels and can make nothing of it.`;
      if (!CH.tierOk(who, it.teaches)) return `${ab.name} is a tier ${ab.tier} spell. ${who.name} cannot cast that tier yet.`;
    }
    CH.invRemove(this.S.inv, id, 1);
    (who.learned ||= []).push(it.teaches);
    this.advanceTime(2 * HOUR);
    this.journal(`${who.name} studied ${it.name} and learned ${ab.name}.`, true);
    return null;
  }

  // The Codex of Unmaking read to someone: every class level they have goes back to be chosen again (CH.unmakeLevels).
  // Your party anywhere; your other followers and guild members only where they are (at your home or guild base).
  unmake(who, id = 'codex_unmaking') {
    if (who.predation && !OVERHAUL) return 'Rimuru’s racial evolution cannot be reset.';
    const S = this.S;
    if (!CH.invCount(S.inv, id)) return 'You have no Codex of Unmaking.';
    const L = CH.totalLevel(who);
    if (!L || who.asIs) return `${who.name} has no levels to unmake.`;
    if (!this.canReachFollower(who)) return `${who.name} is not with you. Take them into your party, or go to where they are.`;
    CH.invRemove(S.inv, id, 1);
    const was = CH.buildLabel(who);
    const pts = who.attrPoints || 0;
    CH.unmakeLevels(who, { guess: true }); // anyone from an older save, with nothing recorded: worked out (CH.guessBorn)
    this.advanceTime(HOUR);
    this.sfx('cast');
    const back = (who.attrPoints || 0) - pts;
    this.journal(`${who === S.player ? 'You' : who.name} read the Codex of Unmaking: ${was} unwritten, ${L} level${L > 1 ? 's' : ''} to choose again${back > 0 ? `, and ${back} attribute point${back > 1 ? 's' : ''} to spend again` : ''}.`, true);
    if (who === S.player) this.refreshPlayerModel();
    return null;
  }
  // The Page of Unmaking read to someone: the latest level of one class of theirs goes back to be chosen again
  // (CH.unmakeOne). The same reach as the Codex. Sets lastUnmade: what went.
  unmakeOne(who, cls, id = 'page_unmaking') {
    const S = this.S;
    if (!CH.invCount(S.inv, id)) return 'You have no Page of Unmaking.';
    if (!this.canReachFollower(who)) return `${who.name} is not with you. Take them into your party, or go to where they are.`;
    if (!CLASSES[cls]) return 'Choose a class.';
    const no = CH.unmakeBar(who, cls);
    if (no) return no;
    const r = this.lastUnmade = CH.unmakeOne(who, cls);
    CH.invRemove(S.inv, id, 1);
    this.advanceTime(HOUR / 6);
    this.sfx('cast');
    this.journal(`${who === S.player ? 'You' : who.name} read a Page of Unmaking: ${CH.className(cls, who)} level ${r.level} is unwritten, and that level is yours to choose again${r.lost.length ? `. Gone with it: ${r.lost.map((a) => ABILITIES[a].name).join(', ')}` : ''}.`, true);
    if (who === S.player) this.refreshPlayerModel(); else this.redressed(who);
    return null;
  }
  // Once for anyone who came to you with levels of their own (CH.lateChoice): all of them given back to be chosen, free.
  chooseAnew(who) {
    if (!CH.canChooseAnew(who)) return 'Nothing to choose again.';
    if (!this.canReachFollower(who)) return `${who.name} is not with you. Take them into your party, or go to where they are.`;
    const L = CH.totalLevel(who);
    CH.unmakeLevels(who, { guess: true });
    who.anew = 0;
    this.journal(`${who.name}'s ${L} level${L > 1 ? 's are' : ' is'} yours to choose again, class by class.`);
    return null;
  }
  // Someone you commissioned or raised (rpg/creation.js METHODS.goals), set on the way to an end goal (rpg/goals.js): while
  // their classes can still be chosen again (lateChoice: once, free), all of their levels; after that, those that wait.
  canHaveGoal(who) { return OVERHAUL && !!CR.METHODS[who?.made?.method]?.goals && !who.monster && !who.form; }
  goalErr(who) {
    if (!this.canHaveGoal(who)) return 'Only someone you commissioned or raised yourself.';
    if (!CH.canChooseAnew(who) && !(who.pendingLevels > 0)) return `${who.name} has no level left to choose.`;
    if (!this.canReachFollower(who)) return `${who.name} is not with you. Take them into your party, or go to where they are.`;
    return null;
  }
  setGoal(who, goal) {
    const err = this.goalErr(who);
    if (err) return err;
    const L = CH.totalLevel(who) + (who.pendingLevels || 0);
    if (CH.canChooseAnew(who)) { CH.unmakeLevels(who, { guess: true }); who.anew = 0; }
    const root = goal.cls || null, to = GO.settle(who, goal, root), n = GO.follow(who, to, GO.knownJobs(this.S));
    const names = [to.job, to.race].filter(Boolean).map((k) => CH.className(k, who)).join(' and ');
    this.sfx('levelup');
    this.journal(`${who.name}${names ? ` is on the way to ${names}` : '\'s road is set'}: ${n} level${n === 1 ? '' : 's'} chosen, ${CH.buildLabel(who)} (level ${L}).`);
    this.redressed?.(who);
    return null;
  }
  // The Codex of Rebirth read to someone (this game's own): born again as another race, and every class level they
  // have goes back to be chosen again (CH.changeRace, then CH.unmakeLevels). The same reach as the Codex of Unmaking.
  // Why it cannot be read to them as that race now, or null (race null: to them at all).
  rebirthErr(who, race = null) {
    if (!who) return 'Nobody to read it to.';
    if (who.predation) return 'Rimuru’s racial evolution cannot be reset.';
    if (who.preset || who.canon) return `${who.name} stays as the story made them.`;
    if (who.form || who.monster || who.beast) return `${who.name} is not of a playable race.`;
    if (!this.canReachFollower(who)) return `${who.name} is not with you. Take them into your party, or go to where they are.`;
    if (race == null) return null;
    if (!RACES[race]) return 'Choose a race.';
    if (race === who.race) return `${who.name} is already ${RACES[race].name.toLowerCase()}. (The Codex of Unmaking unwrites the levels alone.)`;
    return null;
  }
  rebirth(who, race, id = 'codex_rebirth') {
    const S = this.S;
    if (!CH.invCount(S.inv, id)) return 'You have no Codex of Rebirth.';
    const err = this.rebirthErr(who, race);
    if (err) return err;
    CH.invRemove(S.inv, id, 1);
    const was = CH.buildLabel(who), L = CH.totalLevel(who), from = who.race, pts = who.attrPoints || 0;
    CH.changeRace(who, race);
    CH.unmakeLevels(who, { guess: true }); // every level left, racial and job alike, to be chosen again
    who.look = BB.tidyLook(who.look, from, who.sex, race, who.sex);
    const nid = this.idOfChar(who);
    if (nid && S.npcs[nid]) S.npcs[nid].race = race;
    this.redressed(who);
    this.advanceTime(HOUR);
    this.sfx('cast');
    const back = (who.attrPoints || 0) - pts, you = who === S.player;
    this.journal(`${you ? 'You' : who.name} read the Codex of Rebirth: once ${RACES[from].name.toLowerCase()}, ${you ? 'you are' : who.name + ' is'} born again ${/^[aeiou]/i.test(RACES[race].name) ? 'an' : 'a'} ${RACES[race].name.toLowerCase()}.${L ? ` ${was} unwritten, ${L} level${L > 1 ? 's' : ''} to choose again` : ''}${back > 0 ? `, and ${back} attribute point${back > 1 ? 's' : ''} to spend again` : ''}${L || back > 0 ? '.' : ''}`, true);
    return null;
  }
  // The Fall (rpg/character.js fall; this game's own): when an angel's karma sinks to −150 it is asked, once each
  // time it sinks there, whether it falls. It never falls unasked; the character sheet offers it again while it can.
  fallCheck() {
    const S = this.S, P = S?.player;
    if (!P) return;
    if (!CH.canFall(P)) { if (S.fallAsked && (P.karma || 0) > CH.FALL_KARMA) S.fallAsked = false; return; }
    if (S.fallAsked || this.mode !== 'explore' || this.ui.modalOpen()) return;
    S.fallAsked = true;
    this.offerFall();
  }
  offerFall(fromSheet = false) {
    const P = this.S.player, back = () => { if (fromSheet) { this.ui.menuTab = 'char'; this.ui.backToMenu(); } };
    if (!CH.canFall(P)) return back();
    const line = Object.entries(CH.fallOf()).filter(([k]) => P.classes[k]).map(([k, v]) => `${CLASSES[k].name} ${P.classes[k]} → ${CLASSES[v].name} ${P.classes[k]}`);
    this.ui.choice(`Your karma has sunk to ${P.karma}, and heaven's light has gone thin in you. You can let go of it and fall.\n\nYou would become a Fallen Angel: black wings, a cracked halo, Holy Water burning you and holy power answering you no more, but the Fallen Host at your side in every battle.${line.length ? ` Your angel classes become the fallen ones at the same levels: ${line.join(', ')}. Their skills are rolled again.` : ''} Your job levels stay as they are.\n\nThere is no rising again but by a Codex of Rebirth.`, [
      { label: 'Fall', fn: () => { this.doFall(P); back(); } },
      { label: 'Hold on to heaven', fn: () => { if (!fromSheet) this.journal('Heaven\'s light is thin in you, but you held on. (You can still fall from your character sheet while your karma stays at −150 or lower.)'); back(); } },
    ]);
  }
  doFall(c) {
    const S = this.S, from = c.race, was = CH.buildLabel(c);
    const err = CH.fall(c);
    if (err) { this.ui.toast(err, 4000); return err; }
    c.look = BB.tidyLook(c.look, from, c.sex, c.race, c.sex);
    const nid = this.idOfChar(c);
    if (nid && S.npcs[nid]) S.npcs[nid].race = c.race;
    this.redressed(c);
    this.sfx('cast');
    this.journal(`You fell. Your wings went black and your halo cracked, and heaven stopped answering. You are a Fallen Angel now${was ? ` (${CH.buildLabel(c)})` : ''}.`, true);
    return null;
  }
  // A guild member written to love you: affection and trust held at 90 and 80 or more (data/personality.js).
  personaFloor(id) {
    const S = this.S, c = S.companions[id], n = S.npcs[id];
    if (n && PER.hasTrait(c, 'devoted')) { n.aff = Math.max(n.aff, 90); n.trust = Math.max(n.trust, 80); }
  }
  // Rewrite someone you made: name, looks (people only), personality traits, setting and backstory. They must be
  // here (canReachFollower). Their figure in the world changes with them.
  rewriteMade(id, o) {
    const S = this.S, c = S.companions[id];
    if (!c || !(S.made?.[id] || S.guild?.members?.includes(id))) return 'You did not make them.';
    if (!this.canReachFollower(c)) return `${c.name} is not with you.`;
    const name = (o.name || '').trim().slice(0, 30);
    if (!name) return 'They need a name.';
    const was = c.name;
    c.name = name;
    if (!c.form && !c.monster) { c.sex = o.sex === 'm' ? 'm' : 'f'; c.look = { ...c.look, ...(o.look || {}), sex: c.sex }; if (c.sex === 'f') delete c.look.beard; }
    c.traits = PER.cleanTraits(o.traits);
    c.personality = (o.personality || '').slice(0, 300);
    c.bio = (o.bio || '').slice(0, 300);
    const n = S.npcs[id];
    if (n) { n.name = c.name; n.sex = c.sex; n.look = { ...c.look, seed: id }; n.personality = c.personality; n.bio = c.bio; }
    this.personaFloor(id);
    this.entities.rebuildModels?.();
    this.journal(`You rewrote ${was}${was !== c.name ? `, now ${c.name}` : ''}: ${(c.traits.map((t) => PER.PERSONA[t].name).join(' and ') || 'no particular nature').toLowerCase()}.`);
    return null;
  }
  // Is this follower here to be spoken to? You, your party, or someone who lives where you are standing.
  canReachFollower(who) {
    const S = this.S;
    if (who === S.player || S.party.some((id) => S.companions[id] === who)) return true;
    if (this.city?.estate) return true; // your land: everyone who lives there is somewhere about
    if (this.city) return false;
    const here = this.buildingAt(this.player.body.pos.x, this.player.body.pos.z);
    return !!here && (here === S.house || here === S.guild?.base);
  }

  // ------------------------------------------------------------------ tailors (rpg/tailor.js)
  // Is this tailor at work? A shop's keeper while up and about there; a stall's keeper in market hours.
  tailorOpen(n) {
    if (n.stall != null) { const h = hourOf(this.S.t); return h >= 7 && h <= 18.5; }
    return this.servingAt(n, n.home);
  }
  // Who can be fitted here: you, your party, and your own people (followers you made, guild members) standing with
  // you. Only people: a golem or a wolf has nothing to wear.
  tailorFolk() {
    const S = this.S, P = this.player.body.pos, out = [S.player];
    const person = (c) => c && !c.form && !c.monster && !c.beast;
    for (const id of S.party) { const c = S.companions[id]; if (person(c) && !c.waitAt && !c.caravan) out.push(c); }
    for (const [id, e] of this.entities.npc) {
      const c = S.companions[id];
      if (!person(c) || out.includes(c) || !(S.made?.[id] || S.guild?.members?.includes(id))) continue;
      if (Math.hypot(e.body.pos.x - P.x, e.body.pos.z - P.z) < 8) out.push(c);
    }
    return out;
  }
  idOfChar(c) { return c === this.S.player ? 'player' : Object.keys(this.S.companions).find((k) => this.S.companions[k] === c) || null; }
  // Someone's clothes changed: their figure follows, and so does the figure of one of your people at home.
  // later: the caller rebuilds the models once when it has redressed everyone (stripGear)
  redressed(c, later = false) {
    const S = this.S;
    if (c === S.player) { if (!later) this.refreshPlayerModel(); return; }
    const id = this.idOfChar(c), n = id && S.npcs[id];
    if (n) {
      const L = lookForChar(c);
      n.look = { ...c.look, seed: id, armor: L.armor, armorCol: L.armorCol, helm: L.helm !== 'none' ? L.helm : undefined, cape: L.cape || undefined };
    }
    if (!later) this.entities.rebuildModels?.();
  }
  // Have a tailor make a garment from what you carry. pid: one of TL.PATTERNS; forId: who it is for ('player', a
  // companion's id), who must be here to be measured, or null for your pack. It is put on them if they can wear it.
  // Returns an error string, or { note }.
  tailorMake(n, pid, forId = null) {
    const S = this.S;
    if (!TL.isTailor(n?.id)) return 'They do not tailor.';
    if (!this.tailorOpen(n)) return `${n.name} is not at work now.`;
    const q = TL.makeQuote(pid, (id) => CH.invCount(S.inv, id), this.priceMods(n));
    if (!q) return 'They do not make that.';
    if (!q.ok) return `You need ${Object.entries(q.short).map(([m, k]) => `${k} more ${ITEMS[m].name}`).join(' and ')}.`;
    if (S.coin < q.fee) return 'Not enough money.';
    const who = forId === 'player' ? S.player : forId ? S.companions[forId] : null;
    if (forId && (!who || !this.tailorFolk().includes(who))) return 'They need to be here to be measured.';
    for (const [m, k] of Object.entries(q.use)) CH.invRemove(S.inv, m, k);
    for (const [m, k] of Object.entries(q.spare)) CH.invAdd(S.inv, m, k);
    S.coin -= q.fee;
    this.advanceTime(q.hours * HOUR);
    CH.invAdd(S.inv, pid, 1);
    const you = who === S.player;
    let note = '';
    if (who) {
      const err = CH.equipItem(who, S.inv, pid);
      note = err ? ` ${you ? 'You' : who.name} can't wear it yet (${err.toLowerCase()}), so it went into your pack.` : ` ${you ? 'You put' : `${who.name} puts`} it on.`;
      if (!err) this.redressed(who);
    }
    const used = Object.entries(q.use).map(([m, k]) => `${k} ${ITEMS[m].name}`).join(', ');
    this.journal(`${n.name} made ${ITEMS[pid].name}${who ? ` for ${you ? 'you' : who.name}` : ''} from ${used} (${fmtCoins(q.fee)}, ${q.hours} hour${q.hours > 1 ? 's' : ''}).${note}`);
    return { note, q };
  }
  // What a fitting would do, checked before anything changes (the colours on offer depend on what they will wear).
  // want.wear: { slot: key }, a key being an item id (a plain one from the pack, or what they have on), 'id#n' for
  // the pack's nth entry (a garment in colours of its own: rpg/character.js GARMENT_COLS), or '' / null for nothing.
  // Returns an error string, or { equip, look, swaps: [[slot, id, entry]], q } with look as they would be seen.
  fittingPlan(who, want = {}, mods = 1) {
    const S = this.S, equip = { ...who.equip }, swaps = [], look = { ...who.look };
    for (const [slot, key] of Object.entries(want.wear || {})) {
      if (!TL.WEAR_SLOTS.includes(slot)) continue;
      const [kid, ix] = String(key || '').split('#'), id = kid || null;
      const entry = id && ix != null && S.inv[+ix]?.id === id ? S.inv[+ix] : null;
      if ((equip[slot] || null) === id && !entry) continue;
      if (id) {
        if (!TL.isClothing(id) || CH.slotFor(ITEMS[id], who) !== slot) return `${ITEMS[id]?.name || id} is not worn there.`;
        if (CH.invCount(S.inv, id) < 1) return `There is no ${ITEMS[id].name} in your pack.`;
        const err = CH.equipProblem(who, id);
        if (err) return `${ITEMS[id].name}: ${err}.`;
        for (const f of CH.GARMENT_COLS[slot] || []) if (entry?.col?.[f] != null) look[f] = entry.col[f];
      }
      equip[slot] = id;
      swaps.push([slot, id, entry]);
    }
    return { equip, look, swaps, q: TL.fittingQuote({ look, equip, sex: who.sex, race: who.race }, want, mods) };
  }
  // A fitting: change what someone here wears (clothing from your pack) and the colours of their clothes.
  // want = { shirt, pants, cape, dye, wear: { slot: itemId | null } }. Putting clothes on and taking them off is free;
  // new colours cost the fitting's fee and an hour. Returns an error string, or { fee, changed }.
  tailorRedress(n, whoId, want = {}) {
    const S = this.S, who = whoId === 'player' ? S.player : S.companions[whoId];
    if (!TL.isTailor(n?.id)) return 'They do not tailor.';
    if (!this.tailorOpen(n)) return `${n.name} is not at work now.`;
    if (!who || !this.tailorFolk().includes(who)) return 'They need to be here for a fitting.';
    const plan = this.fittingPlan(who, want, this.priceMods(n));
    if (typeof plan === 'string') return plan;
    const { swaps, q } = plan;
    if (S.coin < q.fee) return 'Not enough money.';
    for (const [slot, id, entry] of swaps) { if (id) CH.equipItem(who, S.inv, id, slot, entry); else CH.unequip(who, S.inv, slot); }
    who.look = { ...who.look };
    for (const [field, v] of q.changes) who.look[field] = v;
    S.coin -= q.fee;
    if (q.hours) this.advanceTime(q.hours * HOUR);
    if (swaps.length || q.changes.length) {
      this.redressed(who);
      const you = who === S.player;
      this.journal(`${n.name} ${q.changes.length ? 'fitted' : 'helped dress'} ${you ? 'you' : who.name}${q.changes.length ? ` in new colours (${fmtCoins(q.fee)})` : ''}.`);
    }
    return { fee: q.fee, changed: swaps.length + q.changes.length };
  }
  // ------------------------------------------------------------------ the barber and the Mirror (rpg/barber.js)
  // Is the barber at the chair? In market hours, like the stalls round them.
  barberOpen(n) { const h = hourOf(this.S.t); return !!n?.alive && h >= 7 && h <= 18.5; }
  // A haircut, a dye, a beard trimmed or shaved, ears ringed: for whoever is here (tailorFolk) and can be changed.
  // want = { hairStyle, hair, beard, earring }. Returns an error string, or { fee, changed }.
  barberCut(n, whoId, want = {}) {
    const S = this.S, who = whoId === 'player' ? S.player : S.companions[whoId];
    if (!BB.isBarber(n?.id)) return 'They do not cut hair.';
    if (!this.barberOpen(n)) return `${n.name} is not at the chair now.`;
    if (!who || !this.tailorFolk().includes(who)) return 'They need to be here, in the chair.';
    const no = BB.changeable(who);
    if (no) return no;
    const q = BB.barberQuote(who, want, this.priceMods(n));
    if (!q.changes.length) return 'Nothing to change.';
    if (S.coin < q.fee) return 'Not enough money.';
    S.coin -= q.fee;
    who.look = BB.applyChanges(who.look, q.changes);
    this.advanceTime(q.hours * HOUR);
    this.redressed(who);
    const you = who === S.player;
    this.journal(`${n.name} saw to ${you ? 'you' : who.name} in the barber's chair: ${q.changes.map(([k]) => BB.CHANGE_NAME[k]).join(', ')} (${fmtCoins(q.fee)}).`);
    return { fee: q.fee, changed: q.changes.length };
  }
  // Look into the Mirror of Remaking: someone with you is remade as chosen (everything but race, sex and clothes).
  // The mirror clouds and is gone. Returns an error string, or { changed }.
  remakeLook(who, want = {}, id = 'mirror_remaking') {
    const S = this.S;
    if (!CH.invCount(S.inv, id)) return 'You have no Mirror of Remaking.';
    if (!who || !this.canReachFollower(who)) return `${who?.name || 'They'} ${who ? 'is' : 'are'} not with you.`;
    const no = BB.changeable(who);
    if (no) return no;
    const ch = BB.mirrorChanges(who, want);
    if (!ch.length) return 'Nothing to change.';
    CH.invRemove(S.inv, id, 1);
    who.look = BB.applyChanges(who.look, ch);
    this.sfx('cast');
    this.redressed(who);
    this.journal(`${who === S.player ? 'You looked' : `${who.name} looked`} into the Mirror of Remaking and ${who === S.player ? 'were' : 'was'} remade. The glass clouded over.`, true);
    return { changed: ch.length };
  }
  // A garment given to someone: one of your people puts it on; anyone else who would wear it is seen in it from
  // then on (rpg/tailor.js lookWithGift). Guards keep their uniform, and the famous keep their own look.
  // Returns 'worn' or null (kept, not worn). The item has already left your pack, or (for your people) is taken now.
  // entry: the particular garment in your pack (it keeps its own colours on them).
  giftClothes(n, id, entry = null) {
    const S = this.S, c = S.companions[n.id];
    if (c && !c.form && !c.monster && !c.beast && TL.isClothing(id) && !CH.equipProblem(c, id) && (S.made?.[n.id] || S.guild?.members?.includes(n.id) || S.party.includes(n.id))) {
      if (CH.equipItem(c, S.inv, id, null, entry)) return null;
      this.redressed(c);
      return 'worn';
    }
    const got = CH.invTake(S.inv, id, entry);
    if (n.canon || n.preset || GUARD_ROLES.has(n.role) || n.role === 'knight') return null;
    const look = TL.lookWithGift(n.look || {}, id, got?.col);
    if (!look) return null;
    n.look = look;
    this.entities.rebuildModels?.();
    return 'worn';
  }

  // ------------------------------------------------------------------ the player's own guild
  // ------------------------------------------------------------------ your lair (rpg/lair.js)
  // Where a lair stands in the world: its location's anchor, and what its members' records say of where they live.
  lairSpot(lid = this.S.lair?.id) {
    const L = Q.LOCATIONS[lid];
    if (!L || this.city || this.tomb) return null;
    const [a, b] = L.anchor.split('.');
    return this.world.plan.meta[a]?.[b] || null;
  }
  // A lair nobody holds: its master gone from it (dead, fled, or serving you) and none of its followers left standing in
  // it. Nobody has to be beaten for it: walk in to its heart and it is yours for the taking (lookAhead, scenes.lairClaim).
  // Returns why its master is gone ('yours', 'dead', 'fled', 'gone'), or null.
  lairEmpty(lid) {
    const S = this.S, D = LR.LAIRS[lid], L = Q.LOCATIONS[lid];
    if (!D || !L || S.lair?.id === lid || (L.flagNeed && !S.flags[L.flagNeed])) return null;
    const boss = D.boss, gi = L.groups.findIndex((g) => g.some(([m]) => m === boss));
    // cleared and not filled up again (quests.js locEmpty), or emptied by the story: nobody is there at all
    const cleared = Q.locEmpty(S, lid, S.t) || !!(L.flagGone && S.flags[L.flagGone]);
    const f = (k) => S.flags[`${boss}.${k}`];
    const why = MONSTERS[boss]?.unique ? (S.companions[boss] || f('joined') || f('player') ? 'yours' : f('dead') ? 'dead' : f('fled') || f('gone') ? 'fled' : null)
      : (S.locKilled[lid] || []).includes(gi) ? 'dead' : null;
    if (cleared) return why || (MONSTERS[boss]?.unique ? 'gone' : 'dead');
    return why && !this.lairSurvivors(lid).length ? why : null;
  }
  // (a co-op world: game/coopguild.js) the house that is the base of the guild you are in as a member, or null
  coopBase() { return this.S.coop && this.S.coopMember ? this.coop?.guild?.base() || null : null; }
  // (a co-op world) at the lair you hold, or the one you serve in as another player's: a full rest there (ui.openRestCoop)
  restAtLair() {
    const S = this.S, lid = LR.holds(S) ? S.lair.id : S.coop ? this.coop?.guild?.lair() : null;
    if (!lid || this.city || this.tomb || S.abroad || !this.player?.body) return null;
    const a = this.lairSpot(lid), p = this.player.body.pos;
    return a && Math.hypot(a.x - p.x, a.z - p.z) < 40 ? LR.LAIRS[lid].name : null;
  }
  // The characters of your lair's players, away and guarding it (game/coopguild.js), for a raid on it: { units, keys }
  lairGuards() { return this.S.coop && this.coop?.online ? this.coop.guild.guards({ sun: false, forest: false, night: false }) : { units: [], keys: [] }; }
  lairPlace(lid = this.S.lair.id) { const L = Q.LOCATIONS[lid]; return { place: PLACES[lid] ? lid : 'katze', lairAt: L.anchor, lairFrom: L.entry || null }; }
  atLair(r = 40) {
    const S = this.S;
    if (!S.lair || this.city || this.tomb || S.abroad) return false;
    const a = this.lairSpot(), p = this.player.body.pos;
    return !!a && Math.hypot(a.x - p.x, a.z - p.z) < r;
  }
  // a member is at the lair: not with you, not away on something of the story's, not gone
  lairHere(id) { const S = this.S, n = S.npcs[id], m = S.made?.[id]; return !!n && n.alive !== false && !n.away && !n.inParty && !S.party.includes(id) && !(m?.gone && m.gone !== 'lair'); }
  // A follower of a monster kind, made a member: a character of its people who fights as its kind (monsterAlly), with
  // a record in the world so it stands about the lair and can be talked to (unless it has no words: the mindless dead
  // and beasts).
  makeLairMember(mid, o = {}) {
    const S = this.S, L = S.lair, cf = LR.charFor(mid);
    S.made ||= {};
    const id = 'lair_' + Math.random().toString(36).slice(2, 8);
    const name = o.name || LR.nameFor(mid, LR.members(S).map((x) => S.companions[x].name));
    const sex = o.sex || (Math.random() < 0.5 ? 'm' : 'f'), lvl = Math.max(1, o.lvl || cf.lvl);
    const c = CH.newCharacter({ id, name, race: cf.race, sex, look: { sex }, cls: o.cls || cf.cls, karma: RACES[cf.race]?.undead ? -100 : -20 });
    if (!o.person) { c.monster = mid; CH.kindKarma(c); }
    if (cf.beast && !o.person) c.beast = true;
    // its levels spread over the classes it can follow, each only to its cap (character.js classPlan)
    c.pendingLevels += CH.spreadLevels(c, Math.min(lvl, CH.levelCap(c)) - 1, CH.classPlan(c, o.cls || cf.cls));
    CH.lateChoice(c);
    CH.restore(c);
    c.tactic = 'manual';
    S.companions[id] = c;
    const thrall = o.kind === 'thrall';
    S.made[id] = { method: 'lair', job: thrall ? 'laborer' : 'guard', types: thrall ? ['laborer'] : cf.beast ? ['fighter', 'guard', 'hunter'] : Object.keys(LR.JOBS), pending: 0, upkeep: 0, mpReserve: 0, made: S.t };
    const mute = !o.person && LR.mindless(mid);
    S.npcs[id] = { id, name, race: c.race, sex, role: 'lair_member', title: LR.LAIRS[L.id].name, sched: 'lair', ...this.lairPlace(), bed: 0, alive: true, aff: 20, trust: 10, fear: thrall ? 70 : 45, met: true,
      mem: [{ day: dayOf(S.t), text: o.why || 'Serves you in your lair' }], gold: 0, karma: c.karma, lvl, look: { sex, seed: id, ...(o.look || {}) },
      ...(o.person ? {} : { preset: MONSTERS[mid]?.model, look: { ...(MONSTERS[mid]?.look || {}), sex, seed: id } }), guildNPC: true, lairNPC: true, ...(mute ? { silent: true } : {}) };
    LR.addMember(S, id, { kind: o.kind || 'follower', mid: o.person ? null : mid, rank: o.rank });
    this.entities.syncT = 0;
    return id;
  }
  // One you raised yourself at the lair (rpg/creation.js METHODS.lair): a member of it like any other, with a rank,
  // a bed and a job there, who obeys whoever ranks above them. How much they want to climb is in their personality.
  lairRaised(id, c, o) {
    const S = this.S, D = LR.LAIRS[S.lair.id];
    Object.assign(S.made[id], { types: Object.keys(LR.JOBS), job: 'guard' });
    S.npcs[id] = { id, name: c.name, race: c.race, sex: c.sex, role: 'lair_member', title: D.name, sched: 'lair', ...this.lairPlace(), bed: 0, alive: true, aff: 70, trust: 70, fear: 20, met: true,
      mem: [{ day: dayOf(S.t), text: 'Was raised in your lair by you' }], gold: 0, karma: c.karma, lvl: o.lvl, look: { ...(o.look || {}), seed: id }, guildNPC: true, lairNPC: true, bio: o.bio || '', personality: o.personality || '' };
    if (o.bio) c.bio = o.bio;
    LR.addMember(S, id, { kind: 'made', traits: c.traits || [] });
    LR.note(S, S.t, `${c.name} was raised to serve in the lair.`);
    this.personaFloor(id);
    this.journal(`${D.name}: you raised ${c.name} (${RACES[c.race]?.name || c.race}, level ${o.lvl}) to serve in your lair.`, true);
    if (o.type && o.type !== 'guard') { const err = this.setJob(id, o.type); if (err) this.ui.toast?.(err); }
    this.entities.syncT = 0;
    this.entities.syncCompanions?.();
    this.ui.updateHUD?.();
    return { err: null, id };
  }
  // The old master's followers still standing in the lair when you beat it: they submit.
  lairSurvivors(lid) {
    const S = this.S, L = Q.LOCATIONS[lid], killed = S.locKilled[lid] || [], out = [];
    L.groups.forEach((g, gi) => {
      if (killed.includes(gi)) return;
      if (g.some(([mid]) => MONSTERS[mid].unique)) return; // someone of the story stands or falls on their own
      for (const [mid, n, lv] of g) for (let i = 0; i < n; i++) out.push([mid, lv || MONSTERS[mid].lvl]);
    });
    return out;
  }
  // Take it: the old master's followers become yours (the strongest your second and lieutenants), the place counts as
  // cleared for whoever wanted it cleared, and the world hears that something holds it now. o.story: someone of the
  // story who yielded to you in it, taken in as your second.
  claimLair(lid, o = {}) {
    const S = this.S, D = LR.LAIRS[lid], back = S.lair?.lost && S.lair.id === lid, can = LR.canClaim(S, lid);
    if (!can.ok && !back) return null;
    // one lair at a time: the one you hold is given up (your people come with you), or one held against you let go
    const from = can.swap ? LR.LAIRS[can.swap] : null;
    if (can.swap) this.lairLeave();
    const brought = from ? LR.members(S).length : 0;
    // as many as there are beds for stay (the strongest); the rest scatter
    const all = back ? [] : this.lairSurvivors(lid), room = Math.max(0, D.beds - brought - (o.story ? 1 : 0));
    const left = [...all].sort((a, b) => b[1] - a[1]).slice(0, room), scattered = all.length - left.length;
    LR.claim(S, lid, S.t);
    if (from) for (const id of LR.members(S)) { const n = S.npcs[id]; if (n && (n.role === 'lair_member' || n.lairAt)) Object.assign(n, this.lairPlace(lid), { title: D.name }); }
    if (!S.cleared[lid] || S.cleared[lid] < S.t) this.locationCleared(lid);
    for (const [mid, lvl] of left) this.makeLairMember(mid, { lvl, why: `Served ${LR.masterName(lid).replace(/^The /, 'the ')} in ${D.name}, and submitted to you when you beat it` });
    if (o.story) this.joinStory(o.story, false, 'second');
    if (!back) LR.rankByStrength(S, o.story ? [o.story] : []);
    this.entities.dropLoc(lid);
    this.setFlag(`lair_${lid}.held`, 1);
    if (!back) {
      this.chronicle(o.empty ? `${S.player.name} moves into ${D.name}, which stood empty, and takes it for a lair.` : `${S.player.name} takes ${D.name} for a lair. What served its old master serves them now.`, PLACES[lid] ? lid : 'katze');
      const heard = o.empty ? `something has moved into ${lid === 'hideout' ? 'the Death Contract\'s old cave' : D.name}, empty since its old master was gone, and holds it for a lair.`
        : lid === 'hideout' ? 'Brain Unglaus was beaten in the Death Contract\'s own cave, and something holds the cave now: the company answers to it.' : `something has taken ${D.name} for its lair. The monsters there answer to it now.`;
      if (!D.late) this.rumor('lair_' + lid + '_' + dayOf(S.t), heard, lid === 'mine' ? 'carne' : lid === 'crypt' || lid === 'hideout' ? 'erantel' : 'carne');
    }
    if (from) this.journal(`You leave ${from.name} for ${D.name}.${brought ? ` ${brought} of your people come with you, carrying the hoard.` : ''} What you dug out of ${from.name} stays there.`, true);
    this.journal(back ? `${D.name} is yours again.` : `You take ${D.name} for your lair.${left.length ? ` ${left.length} of its old master's followers submit to you.` : ' Nobody is left in it to serve you yet.'}${scattered ? ` ${scattered} more scatter: there is no room in it for them.` : ''}`, true);
    this.ui.updateHUD?.();
    return S.lair;
  }
  // What you say about the lair just taken: who your second is, and what to do next.
  lairClaimText(lid) {
    const S = this.S, D = LR.LAIRS[lid], sec = LR.ofRank(S, 'second')[0], n = LR.members(S).length;
    return `${D.name} is your lair.${n ? ` ${n} serve${n === 1 ? 's' : ''} in it${sec ? `; the strongest, ${S.companions[sec].name}, is your second, and passes your orders down when you are away` : ''}.` : ' It is empty: its old master\'s kind will come to serve whoever holds it, in time, and beasts and monsters you beat may submit.'}\n\nFrom the Lair tab you rank your people, set them to guard, hunt or dig, and order rooms dug out. They will need feeding.`;
  }
  // a member dies (in a raid; the story's are hurt instead), or deserts, or is driven out
  lairGone(id, why, dead = false) {
    const S = this.S, n = S.npcs[id], m = S.made?.[id];
    // someone of the story who leaves your lair alive takes to the road (sim/roamers.js), sorer the harder they went
    if (!dead && roams(S, id) && this.toRoad(id, { why, sore: /Driven|driven|hungry|Challenged/.test(why) ? 15 : 5 })) return;
    // (a co-op world turned back to before this can bring them back where they stood: game/coopvote.js)
    if (S.lair?.m?.[id]) (S.fallen ||= {})[id] = { t: S.t, lair: { ...S.lair.m[id] }, rank: S.lair.ranks?.[id] || 'member' };
    LR.drop(S, id);
    if (S.party.includes(id)) this.dismiss(id, true);
    if (m) m.gone = dead ? 'dead' : 'left';
    if (n) { n.alive = false; n.deathCause = why; n.deathT = S.t; const e = this.entities.npc.get(id); if (e) this.entities.remove(e); }
    if (dead && n?.story) this.setFlag(`${n.story}.dead`, 1);
    this.entities.syncCompanions?.();
  }
  lairDaily(day, away = false) {
    const S = this.S, L = S.lair;
    if (!L || L.lost) return;
    const ev = LR.daily(S, { rng: Math.random, t: S.t, lord: CH.totalLevel(S.player), here: (id) => this.lairHere(id), away });
    const D = LR.LAIRS[L.id];
    for (const l of ev.log) this.journal(`${D.name}: ${l}`);
    if (ev.built) this.setFlag(`lair_${L.id}.${ev.built}`, L.rooms[ev.built]);
    for (const mid of ev.arrive) { const id = this.makeLairMember(mid, { why: `Came to ${D.name} to serve whoever holds it` }); this.journal(`${D.name}: ${S.companions[id].name}, a ${MONSTERS[mid].name.toLowerCase()}, has come to serve in your lair.`, true); }
    for (const id of ev.desert) { const name = S.companions[id]?.name; this.lairGone(id, 'Went hungry in your lair, and left'); this.journal(`${D.name}: ${name} went hungry once too often and has left the lair.`, true); }
    for (const id of ev.escaped) { const name = S.companions[id]?.name; this.lairGone(id, 'Slipped out of your holding cells'); this.journal(`${D.name}: ${name}, a thrall, slipped away in the night.`, true); }
    if (ev.challenge) this.journal(`${D.name}: ${S.companions[ev.challenge].name} has been looking at you the way a ${S.companions[ev.challenge].monster ? MONSTERS[S.companions[ev.challenge].monster]?.name.toLowerCase() || 'monster' : 'rival'} looks at a lord it means to replace. Expect a challenge.`, true);
    if (ev.raid?.kind === 'adventurers') {
      const P = LR.advParty(ev.raid.rank, ev.raid.seed);
      this.journal(`Word reaches ${D.name}: the Adventurers' Guild has posted a request to clear it, and ${P.team}, a ${P.rank} team, have taken it. They will be there in about ${LR.RAID.warn} days.`, true);
      this.rumor('lair_req_' + day, `the Adventurers' Guild has posted a request to clear ${D.name}: something has made it a lair. ${P.team.replace(/^the /, 'The ')} took it.`, 'erantel');
    }
    // the larder: those resting at the lair are whole again each day
    if (L.rooms.larder) for (const id of LR.members(S)) if (this.lairHere(id)) { const c = S.companions[id]; CH.restore(c); c.injured = 0; }
  }
  lairHourly() {
    const S = this.S, L = S.lair;
    // a raid that comes while you are away is fought without you
    if (L && !L.lost && L.raid && S.t >= L.raid.at && !this.atLair(60)) this.lairRaidUnseen();
  }
  // Something at the lair wants you now: raiders at the gate while you are there, a challenger come to find you
  // (never in a town), or the people of a lair held against you, as you come near it.
  lairCheck() {
    const S = this.S, L = S.lair;
    if (!L || this.mode !== 'explore' || this.scenes.active || this.ui.modalOpen?.() || this.city || S.abroad || this.tomb || this.convoy || this.aboard || this.live?.run || this.battle) return;
    if (!L.lost && L.raid && S.t >= L.raid.at && this.atLair(60)) return this.scenes.lairRaid();
    if (!L.lost && L.challenge && S.t >= L.challenge.since + 4 * HOUR && !this.placeAt()) {
      const id = L.challenge.id;
      if (!S.companions[id] || !LR.rankOf(S, id)) { L.challenge = null; return; }
      return this.scenes.lairChallenge(id);
    }
    if (L.lost && this.atLair(30) && S.t >= (L.retakeNext || 0)) return this.scenes.lairRetake();
  }
  // How a member fights: as its kind (monsterAlly) or as the character it is.
  lairUnit(id, side, o = {}) {
    const c = this.S.companions[id];
    const u = c.monster && MONSTERS[c.monster] ? this.monsterAlly(c) : unitFromChar(c, side, { uid: id, controlled: false });
    u.side = side; u.controlled = side === 'ally' && !!o.controlled; u.fz = side === 'enemy' ? -1 : 1;
    if (o.uid) u.uid = o.uid;
    return u;
  }
  // The raiders as fighters: the team the guild sent (characters of their classes, levels and the gear of their rank),
  // or the old master's kind.
  lairRaiders(raid) {
    const S = this.S;
    if (raid.kind === 'adventurers') {
      const P = LR.advParty(raid.rank, raid.seed), tier = Math.min(2, Math.floor(['copper', 'iron', 'silver', 'gold', 'platinum', 'mithril', 'orichalcum', 'adamantite'].indexOf(raid.rank) / 3));
      const GEAR = { fighter: [['longsword_iron', 'chainshirt_iron', 'iron_shield'], ['longsword_steel', 'chainmail_iron', 'iron_shield'], ['longsword_steel', 'chainmail_steel', 'iron_shield']],
        cleric: [['mace_iron', 'chainshirt_iron'], ['mace_steel', 'chainmail_iron'], ['holy_mace', 'chainmail_steel']], mage: [['staff_oak', 'robe'], ['staff_magus', 'magerobe'], ['staff_magus', 'magerobe']], ranger: [['shortbow', 'leather_armor'], ['shortbow', 'studded_armor'], ['shortbow', 'studded_armor']] };
      const chars = P.members.map((m, i) => {
        const c = CH.newCharacter({ id: `raider_${i}`, name: m.name, race: 'human', sex: m.sex, look: { sex: m.sex }, cls: m.cls, rollSeed: CH.seedOf(m.name) });
        for (let k = 1; k < m.lvl; k++) { CH.gainXP(c, CH.xpToNext(CH.totalLevel(c))); CH.addClassLevel(c, m.cls); }
        const [w, b, off] = GEAR[m.cls][tier];
        if (ITEMS[w]) c.equip.main = w; if (ITEMS[b]) c.equip.body = b; if (off && ITEMS[off]) c.equip.off = off;
        CH.suitSkills(c); c.tactic = 'balanced'; CH.restore(c);
        return c;
      });
      return { name: `${P.team.replace(/^the /, 'The ')}, a ${P.rank} team`, chars, units: chars.map((c) => unitFromChar(c, 'enemy', { uid: c.id })) };
    }
    const K = LR.kinParty(S, CH.totalLevel(S.player));
    return { name: K.name, chars: [], units: K.units.map(([mid, lvl]) => unitFromMonster(mid, 'enemy', { lvl })) };
  }
  // the garrison: everyone at the lair who fights (not thralls)
  lairGarrison() { const S = this.S; return LR.members(S).filter((id) => this.lairHere(id) && S.lair.ranks[id] !== 'thrall'); }
  // traps before the garrison; an armoury; nobody on guard and the raiders catch them unready
  lairRaidMods(enemies, allies) {
    const S = this.S, M = LR.raidMods(S), guards = this.lairGarrison().some((id) => jobNow(S.made?.[id]) === 'guard');
    for (const u of enemies) if (M.traps) u.hp = Math.max(1, Math.round(u.hp * (1 - M.traps)));
    for (const u of allies) { if (M.armoury) u.s.def = Math.round(u.s.def * (1 + M.armoury)); if (!guards) u.hp = Math.max(1, Math.round(u.hp * 0.8)); }
  }
  // fought without you: the battle engine, not dice (rpg/combat.js fightUnseen)
  lairRaidUnseen() {
    const S = this.S, L = S.lair, raid = L.raid, D = LR.LAIRS[L.id];
    const R = this.lairRaiders(raid), ids = this.lairGarrison(), G = this.lairGuards();
    const allies = [...ids.map((id) => this.lairUnit(id, 'ally')), ...G.units];
    this.lairRaidMods(R.units, allies);
    const r = allies.length ? fightUnseen(allies, R.units, (raid.seed % 1e9) + 1, { title: `Raid on ${D.name}` }) : { won: false, allies: [], enemies: R.units };
    for (const u of r.allies) { const c = S.companions[u.uid]; if (c) c.hp = Math.max(1, Math.round(CH.derived(c).maxHp * Math.max(0.1, u.hp / u.maxHp))); }
    const fallen = r.allies.filter((u) => !u.alive && !u.guard).map((u) => u.uid);
    if (G.keys.length) this.coop.guild.guarded(G.keys, r.won, (r.enemies || []).filter((u) => !u.alive && u.mid).map((u) => [u.mid, u.lvl]), R.name);
    this.lairRaidAfter(raid, R, r.won, fallen, false);
  }
  // How a raid ended, seen or not: the dead, the fled, the plunder, captives for the cells.
  lairRaidAfter(raid, R, won, fallen, seen) {
    const S = this.S, L = S.lair, D = LR.LAIRS[L.id];
    const out = LR.raidOver(S, raid, won, fallen, S.t);
    const lines = [`${D.name}: ${R.name} came for the lair. ${out.text}`];
    for (const id of out.dead) {
      const c = S.companions[id], n = S.npcs[id];
      if (n?.story) { c.hp = 1; c.injured = Math.max(c.injured || 0, 5); lines.push(`${c.name} was cut down and left for dead, but lives.`); continue; }
      lines.push(`${c.name} was killed.`);
      this.lairGone(id, `Killed defending your lair against ${R.name.toLowerCase()}`, true);
    }
    for (const id of out.fled) { const c = S.companions[id]; if (c) { c.hp = Math.max(1, Math.round(CH.derived(c).maxHp * 0.2)); c.injured = Math.max(c.injured || 0, 3); } }
    if (out.plunder.length) lines.push(`They carried off ${out.plunder.map(([it, n]) => `${n} ${ITEMS[it].name.toLowerCase()}`).join(', ')}.`);
    // the cells: some of the beaten team dragged off alive
    for (let i = 0; i < out.taken && i < R.chars.length; i++) {
      const rc = R.chars[i], cls = Object.keys(rc.classes)[0] || 'fighter';
      const id = this.makeLairMember('bandit', { person: true, kind: 'thrall', name: rc.name, sex: rc.sex, lvl: CH.totalLevel(rc), cls, why: `Came to clear your lair with ${R.name}, and was taken alive` });
      S.companions[id].race = 'human'; S.npcs[id].race = 'human';
      lines.push(`${rc.name} was dragged off alive to the cells: a thrall of the lair now.`);
    }
    this.journal(lines.join(' '), true);
    if (!seen && raid.kind === 'adventurers') this.rumor('lair_raid_' + dayOf(S.t), won ? `${R.name.toLowerCase()} went to clear ${D.name} and never came back.` : `${R.name.toLowerCase()} broke into ${D.name} and came back with loot, though not with the head of whatever holds it.`, 'erantel');
    this.entities.syncT = 0;
  }
  // after a fight in the wild or at a location: a lair's master beaten in it (take the lair?), or a beaten monster
  // that crawls to your feet
  lairAfterFight(packs) {
    const S = this.S;
    for (const p of packs) {
      const D = p.loc && LR.LAIRS[p.loc];
      // someone of the story yields instead (Hamsuke, Brain): their own scene offers the lair; it is asked here only
      // once they are dead or fled, never with them still in it
      const story = D && MONSTERS[D.boss]?.unique && !S.flags[`${D.boss}.dead`] && !S.flags[`${D.boss}.fled`];
      if (D && !story && p.members.some(([m]) => m === D.boss) && LR.canClaim(S, p.loc).ok && !this.premisesOwner(`lair_${p.loc}.held`)) { this.scenes.lairClaim(p.loc); return; }
    }
    if (packs.some((p) => p.loc || p.raid || p.riot || p.story || p.road)) return;
    const mem = packs.flatMap((p) => p.members), mid = LR.submits(S, mem.map(([m]) => m));
    if (S.coopMember?.kind === 'lair') {
      const candidate = LR.submissionCandidate(S, mem.map(([m]) => m));
      if (candidate) this.ui.coopPrompt(`A ${MONSTERS[candidate].name} yields. Ask your leader to recruit it?`, 'Propose', 'Release',
        yes => { if (yes) this.ui.toast(this.coop.guild.propose(candidate, true)); });
      return;
    }
    if (mid) this.scenes.lairSubmit(mid, mem.find(([m]) => m === mid)?.[1] || MONSTERS[mid].lvl);
  }
  // You beat a challenger. They train between tries: a few real levels each time.
  lairChallengeWon(id, choice) {
    const S = this.S, c = S.companions[id], r = LR.challengeBeaten(S, id, S.t, choice);
    if (r.grow && c) { const cls = Object.keys(c.classes)[0] || 'warrior'; if (OVERHAUL) c.pendingLevels += CH.spreadLevels(c, r.grow, CH.classPlan(c, cls)); else for (let i = 0; i < r.grow; i++) { c.pendingLevels++; CH.addClassLevel(c, cls); } if (S.npcs[id]) S.npcs[id].lvl = CH.totalLevel(c); }
    if (choice === 'kill') this.lairGone(id, 'Challenged you for your lair, and you killed them for it', true);
    else if (choice === 'exile') this.lairGone(id, 'Challenged you for your lair, lost, and was driven out');
    if (c) { c.hp = Math.max(1, Math.round(CH.derived(c).maxHp * 0.3)); c.injured = Math.max(c.injured || 0, 2); }
    return r;
  }
  // You lost it (beaten by a challenger, or stepped down): everyone in it answers to the new master now; those of
  // it with you go back to it. Your own creations are yours, not the lair's, and stay with you.
  lairLose(by, stepped = false) {
    const S = this.S, L = S.lair;
    if (!by || !S.companions[by]) { this.lairAbandon(); return; }
    LR.usurped(S, by, S.t, stepped);
    for (const id of LR.members(S)) { if (S.party.includes(id)) this.dismiss(id, true); if (S.made?.[id]) S.made[id].gone = 'lair'; }
    L.retakeNext = S.t + 6 * HOUR;
    this.entities.syncCompanions?.(); this.entities.syncT = 0;
    this.journal(stepped ? `You step down from ${LR.LAIRS[L.id].name}. ${S.companions[by].name} rules it now.` : `${S.companions[by].name} beat you, and ${LR.LAIRS[L.id].name} is theirs now. Everyone in it answers to them. You can come back and take it from them, if you can.`, true);
    this.ui.updateHUD?.();
  }
  // Nobody left to hold it, or you let it go for good: it is the wild's again (its old kind come back in time).
  lairAbandon() {
    const S = this.S, L = S.lair;
    if (!L) return;
    for (const id of LR.members(S)) { if (S.party.includes(id)) this.dismiss(id, true); this.lairGone(id, `Scattered when ${LR.LAIRS[L.id].name} was abandoned`); }
    this.setFlag(`lair_${L.id}.held`, 0);
    const kept = HG.emptyHoard(S);
    this.journal(`You give up ${LR.LAIRS[L.id].name}. Whatever served you there scatters into the wild.${kept ? ' The gear from the hoard is in your pack.' : ''}`, true);
    S.lair = null;
    this.entities.syncCompanions?.(); this.entities.syncT = 0;
    this.ui.updateHUD?.();
  }
  // Giving up the lair you hold, or one held against you, to take another (claimLair). Held: your people come with you
  // (claim carries them over). Held against you: whoever beat you keeps it and those who answer to them; those you
  // raised yourself and those of the story leave it to follow you still.
  lairLeave() {
    const S = this.S, L = S.lair;
    if (!L) return;
    const D = LR.LAIRS[L.id];
    if (L.lost) {
      const by = L.lost.by, who = S.companions[by]?.name || 'its new master';
      for (const id of Object.keys(L.ranks)) {
        const k = L.m[id]?.kind;
        if (id !== by && (k === 'made' || k === 'story') && S.companions[id] && S.npcs[id]?.alive !== false) {
          if (S.made?.[id]?.gone === 'lair') delete S.made[id].gone;
          L.ranks[id] = 'member';
          if (L.m[id]) L.m[id].accepted = true;
          continue;
        }
        this.lairGone(id, `Stayed in ${D.name} under ${who} when you let it go for good`);
      }
      HG.emptyHoard(S); // (your gear goes with you)
      L.lost = null; L.hoard = [];
      this.journal(`You let ${D.name} go for good: it is ${who}'s now.`, true);
    }
    L.dig = null;
    this.setFlag(`lair_${L.id}.held`, 0);
  }
  // Step down: your second takes it, or, with nobody to take it, it is abandoned.
  lairStepDown() {
    const S = this.S;
    if (!LR.holds(S)) return 'You hold no lair.';
    const sec = LR.ofRank(S, 'second')[0];
    if (sec) this.lairLose(sec, true); else this.lairAbandon();
    return null;
  }
  // You won it back from whoever held it: they are beaten, everyone in it answers to you again.
  lairRetaken() {
    const S = this.S, L = S.lair, by = L.lost?.by;
    for (const id of Object.keys(L.ranks)) if (S.made?.[id]?.gone === 'lair') delete S.made[id].gone;
    this.claimLair(L.id);
    this.entities.syncCompanions?.();
    return by;
  }
  // The night Shalltear comes to the Death Contract's cave (sim/director.js hideout_massacre) and it is a lair: she
  // came for the men of the company, and the men of the company die, whoever holds the cave now. The rest of the
  // lair is nothing to her. Brain, if he is there, finds his sword cannot scratch her, and runs.
  lairMassacre(present) {
    const S = this.S, L = S.lair, D = LR.LAIRS.hideout, COMPANY = ['mercenary', 'merc_captain', 'bandit'];
    const dead = LR.members(S).filter((id) => COMPANY.includes(S.companions[id]?.monster) && this.lairHere(id));
    for (const id of dead) this.lairGone(id, 'Killed by a vampire in a ball gown, the night she came for the Death Contract', true);
    const brain = this.lairHere('brain') && L.ranks.brain;
    this.setFlag('hideout.massacre', 1);
    if (brain) {
      this.setFlag('brain.fled', 1); this.setFlag('brain.shaken', 1); this.setFlag('brain.away', 'cave'); this.setFlag('brain.away_lair', 1);
      this.npcSet('brain', { away: true });
    }
    const who = dead.length ? `${dead.length === 1 ? 'the one man' : `all ${dead.length} of the men`} of the company still serving there` : 'nobody: none of the company was left in it';
    const text = `The vampire Shalltear Bloodfallen walks into ${D.name}, ${L.lost ? 'the lair held against you' : 'your lair'}, looking for the Death Contract, and kills ${who}. The rest of the lair she passes by as if it were furniture.${brain ? ' Brain Unglaus draws on her, finds his sword cannot scratch her, and flees into the hills.' : ''}`;
    LR.note(S, S.t, `A vampire came for the men of the Death Contract and killed ${dead.length || 'none'} of them.${brain ? ' Brain fled into the hills.' : ''}`);
    this.chronicle(text, 'hideout', { seen: present, spoiler: !present });
    this.rumor('death_contract', 'the men of the Death Contract were killed in their old cave, though whatever holds the cave now is still there. They say a girl in a ball gown did it.', 'erantel');
    if (!present && dead.length) this.journal(`${D.name}: ${dead.length} of your people who were once the Death Contract's men were killed in the night. Nobody else was touched.${brain ? ' Brain Unglaus is gone into the hills.' : ''}`, true);
    this.entities.syncT = 0;
    return `Shalltear came to the Death Contract's cave and found it a lair: she killed the company's men in it${brain ? ', and Brain fled' : ''}, and left the rest.`;
  }
  guildRequirements() {
    const S = this.S;
    return [
      { text: 'Character level 10', ok: CH.totalLevel(S.player) >= 10 },
      { text: 'Own property to serve as a base (a house, or a manor on your land)', ok: !!S.house || EST.manor(S) },
      { text: 'Iron rank or higher with the Adventurers\' Guild, or 5 deeds of renown (quests)', ok: SOC.rankIndex(S.rank) >= 2 || (S.player.deeds.quests || 0) >= 5 },
      { text: 'Registration fee: 2 gold (200 copper)', ok: S.coin >= 200 },
      ...(S.coop && S.coopMember ? [{ text: `Not in another player's guild or lair (you are in ${S.coopMember.name}: leave it first, from the co-op panel)`, ok: false }] : []),
      ...(S.lair ? [{ text: `No lair of your own (you hold ${LR.LAIRS[S.lair.id].name}: step down from it first)`, ok: false }] : []),
    ];
  }
  foundGuild(name) {
    const S = this.S;
    if (S.guild) return 'You already lead a guild.';
    if (!this.guildRequirements().every((r) => r.ok)) return 'Requirements not met.';
    name = (name || '').trim().slice(0, 40);
    if (!name) return 'Your guild needs a name.';
    S.coin -= 200;
    S.guild = { name, base: S.house || 'estate', founded: S.t, members: [], npcBudgetUsed: 0 };
    if (S.guild.base === 'estate') S.guild.rooms = EST.landRooms(S);
    this.journal(`You founded the guild "${name}". Its base is ${S.house ? 'your property' : 'the manor on your land'}.`, true);
    this.rumor('guild_' + name, `a new guild called "${name}" has been founded by ${S.player.name}.`, 'erantel');
    return null;
  }
  guildBudget() { const L = CH.totalLevel(this.S.player); return { total: L * 2, used: this.S.guild?.npcBudgetUsed || 0, maxLevel: L }; }
  guildNPCCost(lvl) { return 100 * lvl * lvl; }

}
// What a scout or spy picks up shortly before a timeline event (vague, never the outcome).
const SCOUT_WARN = {
  hollin_raid: 'armoured riders are gathering near the border villages to the south-west.',
  carne_raid: 'knights in Imperial colours are riding toward Carne Village.',
  sunlight: 'robed casters with summoned angels are moving through the grassland near Carne.',
  clementine: 'cloaked cultists are gathering in E-Rantel\'s cemetery at night.',
  dance_of_death: 'the dead are stirring under E-Rantel\'s cemetery.',
  goblins: 'goblin tribes are on the move at the forest\'s edge near Carne.',
  hideout_massacre: 'mercenaries are holed up in a hillside cave in the east, and something hunts near there.',
  vampire_hunt: 'adventurers whisper of a silver-haired girl seen near the eastern caves.',
  lizard_first: 'an army of undead is gathering by the Great Lake.',
  lizard_second: 'the undead by the Great Lake are massing again, with something huge among them.',
  capital_riot: 'there is unrest brewing in the Royal Capital.',
  ultimatum: 'the Empire is sending envoys and soldiers west; war is coming.',
  muster: 'the Kingdom is mustering its levies toward the Katze Plains.',
  massacre: 'both armies are marching on the Katze Plains.',
};
const PROPERTIES_PLACE = { er_forsale_a: 'erantel', er_forsale_b: 'erantel', carne_h7: 'carne' };
export { SAVE_PREFIX };
void uid; void ABILITIES; void CLASSES; void resolveEvent; void makeNeutral;
