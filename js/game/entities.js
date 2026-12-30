import {isSwordMember} from '../render/swords.js';
import { FEO } from '../world/dwarfcity.js';
import { whoIs } from '../data/follows.js';
import {greyratLook} from '../data/greyrat.js';
// Things that move in the world: embodied NPCs following their routines, monster packs, companions.
import { brainOnHill } from '../sim/mentorhomes.js';
import { currentHunt } from '../sim/tempestHunt.js';
import { TT_ID, ttHauntNow } from '../sim/traptrick.js';
import { heianForm, totalLevel, noHands } from '../rpg/character.js';
import { CLASSES } from '../data/classes.js';
import { evolvedBody } from '../rpg/bodies.js';
import { outAsDragon, dragonOf } from '../rpg/wyrmform.js';
import { visibleLevel } from '../rpg/presence.js';
import { THREE } from '../render/renderer.js';
import { humanoid, randomLook, presetModel, animate, playAction, disposeModel } from '../render/models.js';
import { SIG_OPTS, sigOf, weaponAffinities, weaponTier } from '../render/signature.js';
import { moveBody, findPath } from './physics.js';
import { fitGel } from './gelfit.js';
import { Trail, heelSpot, besideYou, stepsClear, footing } from './heels.js';
import { horseTrail } from './horsefx.js';
import { openFloor, floorAt, takeSpots, squeeze, wayThrough } from './ways.js';
import { scheduleFor, resolveAnchor, sleepPlaces, seatAt, clerkName, spreadOut, tooBig, NO_DOOR } from '../sim/npcs.js';
import { biz, clerkOnDuty } from '../rpg/careers.js';
import { ITEMS } from '../data/items.js';
import { SET_SLOTS } from '../data/sets.js';
import { RACES } from '../data/races.js';
import { MONSTERS, ENCOUNTERS } from '../data/monsters.js';
import { questGround, questQuarry, regionKeyAt, SPAWN_CLEAR } from '../sim/hunting.js';
import { biomeAt, BIOME, settlementAt, heightAt, katzeMask, forestMask, PLACES } from '../world/geo.js';
import { LOCATIONS, groupGone, questReady, soughtMonsters } from '../sim/quests.js';
import * as CT from '../sim/contracts.js';
import { hunterTarget } from './hunter.js';
import * as DF from '../rpg/difficulty.js';
import { RNG, hashStr, clamp } from '../core/math.js';
import { orderFor } from '../data/named_days.js';
import { hourOf, dayOf, isNight } from '../sim/time.js';
import { REGIONS } from '../data/regions.js';
import { isOpaque, B, BLOCKS } from '../data/blocks.js';
import { bedLie } from '../world/props.js';
import { senseRate, RUN } from '../sim/senses.js';
import { HORSES, stockAt, waitMap, scaleOf } from '../rpg/horses.js';
import * as CO from '../rpg/coach.js';
import { STABLE } from '../world/structures.js';
import { profileOf } from '../render/quality.js';
import { setFar, lodBudget } from '../render/lod.js';
// how long a quiet crime (lifting a purse, opening someone's chest) leaves you in view, in seconds
const CRIME_SECONDS = 8;
export const GUARD_ROLES = new Set(['guard', 'captain', 'undead_guard']);
export const GUARD_RANGE = 14;

// The cobble rim is a valid step in the voxel grid but encloses a water shaft.
export const carneWell = (x,z) => Math.abs(Math.floor(x)-PLACES.carne.x)<=1 && Math.abs(Math.floor(z)-PLACES.carne.z)<=1;
const NPC_RADIUS = 70, NPC_DROP = 90, PACK_DROP = 120;
export const SEP_R = 0.7; // how close two people may stand, middle to middle (Entities.separate)
// After a load: groups met within the first LOAD_WINDOW ms stand off for LOAD_GRACE seconds (no fight from walking
// into them for the first 11 of those: see updatePack, where contact starts a fight once cool is 9 or less)
export const LOAD_WINDOW = 10000, LOAD_GRACE = 20;

// A fight is loud. Other groups that hear one (out to EARSHOT paces from you in the open, half that with a wall
// or a hill in the way) come to it if they are kin of those you fight, and keep clear of it if not. Kin: the
// same family below (ogres run with goblins, mercenaries with bandits); any undead come to any undead, drawn
// to the living; beasts only to their own kind. Bosses hold their ground.
export const EARSHOT = 18;
const FAMILY = {
  wolf: 'wolves', dire_wolf: 'wolves', goblin: 'goblins', goblin_archer: 'goblins', goblin_shaman: 'goblins', hobgoblin: 'goblins', ogre: 'goblins',
  quagoa: 'quagoa', quagoa_lord: 'quagoa', bandit: 'bandits', bandit_archer: 'bandits', mercenary: 'bandits', merc_captain: 'bandits', brain: 'bandits',
  knight_disguised: 'theocracy', scripture: 'theocracy', nigun: 'theocracy', cultist: 'cult', khajit: 'cult', clementine: 'cult', shadow_demon: 'demons', horror: 'demons',
};
export const familyOf = (mid) => (MONSTERS[mid]?.tags.includes('undead') ? 'undead' : FAMILY[mid] || mid);
export const kin = (a, b) => { const fa = new Set(a.map(([m]) => familyOf(m))); return b.some(([m]) => fa.has(familyOf(m))); };

// the pieces of armour sets c has on (data/sets.js), for render/setgear.js: { sets: { body: [set, grade], ... } }
function setsOn(c) {
  let out = null;
  for (const s of SET_SLOTS) { const it = ITEMS[c.equip[s]]; if (it?.set) (out ||= {})[s] = [it.set, it.grade]; }
  return out && { sets: out };
}
export function lookForChar(c) {
  const it = (s) => ITEMS[c.equip[s]];
  const w = it('main'), body = it('body'), head = it('head'), off = it('off'), evo = evolvedBody(c);
  return {
    ...randomLook(c.id, c.race, {}), ...c.look, race: c.race, sex: c.sex,
    // the body a racial advancement or awakening gives (rpg/bodies.js; data/bodies.js)
    ...(evo ? { evo, ...(c.element ? { element: c.element } : {}) } : {}),
    // an Alchemist's brew in the weapon hand (data/items.js BREWS) is drawn as a flask of its colour
    weapon: w?.brew && w.type !== 'weapon' ? 'flask' : w?.vis?.weapon || 'none', metal: w?.brew && w.type !== 'weapon' ? w.brew.col : w?.vis?.metal || 'iron',
    // a robe, gi or silk takes the wearer's dye (a tailor's fitting, rpg/tailor.js), or else the colour of their clothes
    // (the Clothes colour chosen in creation); armour keeps its own colour
    // (a cloth dress takes a dye over its own colour; data/items.js DRESSES)
    armor: body?.vis?.armor || (c.look.armor || 'cloth'), armorCol: body?.vis?.armor === 'dress' && body.wc === 'cloth' && c.look.dye != null ? c.look.dye : body?.vis?.armorCol ?? (body?.wc === 'cloth' ? c.look.dye ?? c.look.shirt ?? c.look.armorCol : c.look.armorCol),
    ...(body?.vis?.gown ? { gown: body.vis.gown } : {}),
    ...(setsOn(c) || {}),
    helm: head?.vis?.helm || 'none', shield: off && off.type !== 'weapon' ? (off.vis?.shield || true) : false,
    // a second weapon in the off hand (Two-Weapon Fighting)
    offWeapon: off?.type === 'weapon' ? off.vis?.weapon || 'dagger' : null, offMetal: off?.type === 'weapon' ? off.vis?.metal || 'iron' : null,
    // a Legend, Divine or World weapon's own model, and the affinities each weapon shows as particles (render/signature.js)
    ...(SIG_OPTS.own && sigOf(w) ? { sig: sigOf(w) } : {}), ...(SIG_OPTS.own && (off?.type === 'weapon' || off?.type === 'shield') && sigOf(off) ? { offSig: sigOf(off) } : {}),
    ...(w ? { fx: weaponAffinities(w), fxTier: weaponTier(w) } : {}), ...(off?.type === 'weapon' || (off?.type === 'shield' && sigOf(off)) ? { offFx: weaponAffinities(off), offFxTier: weaponTier(off) } : {}),
    cape: c.equip.cloak ? (c.look.capeCol || 0x4a3a2a) : null,
    // a dragon or a magical beast you play grows as it gains levels, to half again its starting size by level 25
    // (this game's); a magical beast's armour is drawn as barding over its back
    ...(RACES[c.race]?.beast ? { scale: 1 + Math.min(0.5, 0.02 * Object.values(c.classes || {}).reduce((a, b) => a + b, 0)) } : {}),
    // a dragon you play who has become a Dragon Lord (the Frost Dragon's racial class) takes the greater dragon's body
    // (render/beasts.js grandDragon, with Detailed models on)
    ...(RACES[c.race]?.beast === 'frost_dragon' && (c.classes?.dragon_lord | 0) > 0 ? { grand: 1 } : {}),
    ...(RACES[c.race]?.beast === 'magical_beast' ? { barding: body ? body.vis?.armor || 'leather' : null } : {}),
    ...(c.look.own ? inTheirOwn(c.look, w, off) : {}),
  };
}
// Somebody who comes to a fight in their own clothes, whatever they have on beneath them (look.own: a mentor who tests
// you, game/mentortalk.js): their own dress, hat and cloak; the weapon of their class in the hand, in their own make of
// it if it is the kind they carry; and nothing else in a hand that needs to be free.
function inTheirOwn(L, w, off) {
  const kind = w?.vis?.weapon || 'none', armed = kind !== 'none' && kind !== 'fist', both = off || w?.weapon?.two;
  return { armor: L.armor || 'cloth', armorCol: L.armorCol, gown: L.gown, helm: L.helm || 'none', cape: L.cape ?? null, sets: null,
    ...(armed && kind === L.weapon && L.metal ? { metal: L.metal } : {}),
    ...(L.worn ? { worn: L.worn.filter((p) => (p[0] === 'tray' ? !armed : p[0] !== 'hold' || (p[2] > 0 ? !both : !armed))) } : {}) };
}
// How c walks the world: as themselves, or a True Dragon with the dragon out (rpg/wyrmform.js).
export const fieldLook = (c) => (outAsDragon(c) ? dragonOf(c) : lookForChar(c));
// c as they would stand with a level in this class: the picture on its level-up tile (ui/ui.js classCard).
// A race with only a short line (an orc's, a demon's) keeps one body all the way: its steps are told apart by what they
// wear, and what a job class opens beside them (an Orc Raider) by the arms of that job.
const FINERY = [null, { body: 'fullplate_steel', cloak: 'wolfskin_cloak' }, { body: 'fullplate_adamantite', cloak: 'royal_tabard' }];
const ARMS = { martial: { main: 'greataxe_steel', off: null, body: 'brigandine', head: 'steel_sallet' }, monk: { main: null, off: null, body: 'gi' }, hunter: { main: 'longbow_steel', off: null, body: 'scout_leathers', cloak: 'ranger_cloak' }, shadow: { main: 'dagger_steel', off: null, body: 'scout_leathers', cloak: 'cloak_shadow' },
  nature: { main: 'staff_oak', off: null, body: 'robe', cloak: 'ghillie_cloak' }, divine: { main: 'mace_steel', off: null, body: 'vestments' }, arcane: { main: 'staff_magus', off: null, body: 'magerobe' } };
function dressFor(c, cls) {
  const C = CLASSES[cls]; if (!C?.racial || C.tree || c.classes?.[cls] || noHands(c)) return null;
  const at = (RACES[c.race]?.racial || []).indexOf(cls);
  return at >= 0 ? FINERY[at] : ARMS[(C.req || []).find((r) => r.family)?.family[0]] || null;
}
export const bodyWith = (c, cls) => ({ ...c, equip: { ...c.equip, ...dressFor(c, cls) }, bodyAs: cls, classes: { ...c.classes, [cls]: Math.max(1, c.classes?.[cls] || 0) } });
// What Hellsing's own model (render/hellsing.js) is to put in his hands: whatever he is really holding
function armsOf(c) { const L = lookForChar(c), w = ITEMS[c.equip.main]; return { weapon: L.weapon, metal: L.metal, sig: L.sig, fx: L.fx, fxTier: L.fxTier, offWeapon: L.offWeapon, offMetal: L.offMetal, offSig: L.offSig, ...(w?.vis?.pair ? { pair: true } : {}) }; }
// Sukuna, in whichever clothes; as he was of old once he is strong enough; and once he has Mahoraga, with the wheel behind him
export const sukunaModel = (c, preset) => presetModel(heianForm(c) ? 'sukuna_heian' : preset, { wheel: hasWheel(c) });
const hasWheel = (c) => c?.classes?.ga_mahoraga > 0;
// Party members you made can have their own bodies: golems, beasts, homunculi, imps, the dead.
export function modelForChar(c, field = false) {
  if (field && outAsDragon(c)) return humanoid(dragonOf(c));
  if(whoIs(c)==='rudeus') return presetModel(greyratLook(totalLevel(c))); // (or a player who is him: sim/asguest.js)
  const named = String(c.id || '').replace(/^hc_/, ''); // (a house team's own copy of them on the ladder: game/pghouse.js)
  if (!c.preset && !c.form && (isSwordMember(named) || named === 'nfirea')) return presetModel(named);
  if (c.preset === 'sukuna' || c.preset === 'sukuna_battle') return sukunaModel(c, c.preset);
  if (c.preset === 'hellsing') return presetModel('hellsing', armsOf(c)); // whichever of his weapons he has out
  if (c.preset) return presetModel(c.preset, { seed: c.id, look: { sex: c.sex } }); // someone of the story, in their own likeness
  if (c.drawn) return modelForNPC(c.drawn); // (one of the Tomb's residents, under your control: rpg/mind.js)
  if (c.form || c.monster) return presetModel(c.form || MONSTERS[c.monster]?.model || 'bandit', { seed: c.id, look: c.form === 'golem' || c.form === 'homunculus' || c.form === 'imp' || c.form === 'wisp' ? {} : { sex: c.sex } });
  return humanoid(lookForChar(c));
}
// How someone of the world looks, in full (hair, build and all), for the character they become when they join you with
// no likeness of their own on record (game.js joinStory; game/raid.js foresightUnit).
export const worldLook = (n) => randomLook(n.id, n.race || 'human', { sex: n.sex, ...(n.look || {}) });
// c: their record as one of yours, if they are (their body follows their racial classes).
export function modelForNPC(n, c = null) {
  if (!n.preset && (isSwordMember(n.id)||n.id==='nfirea')) return presetModel(n.id);
  if (n.id === 'sukuna' && n.preset) return sukunaModel(c || n.traveler, n.preset);
  if (n.preset === 'hellsing' && (c || n.traveler)?.equip) return presetModel('hellsing', armsOf(c || n.traveler));
  if (n.preset) return presetModel(n.preset, { seed: n.id, look: n.look });
  const L = n.look || {}, evo = c ? evolvedBody(c) : null;
  return humanoid({ ...randomLook(n.id, n.race || 'human', { sex: n.sex, ...L }), ...(evo ? { evo, ...(c.element ? { element: c.element } : {}) } : {}) });
}
export function modelForMonster(mid) {
  const m = MONSTERS[mid];
  return presetModel(m.model, { seed: mid + Math.random(), look: m.look });
}

// An ordinary monster, that the world's difficulty may add to a group or leave out of one: never someone of the
// story, nor a boss (rpg/difficulty.js packSize).
const plainMonster = (mid) => !!MONSTERS[mid] && !MONSTERS[mid].unique && !(MONSTERS[mid].tags || []).includes('boss');

// Where the i-th of n shown members of a group stands from the group's spot: two abreast, or three abreast and a little
// wider apart for a big group (#365).
export function packSlot(n, i) {
  const c = n > 4 ? 3 : 2, d = n > 4 ? 2 : 1.5;
  return [(i % c) * d - (n > 4 ? d : 0), Math.floor(i / c) * d];
}
export class Entities {
  constructor(game) {
    this.g = game;
    this.list = [];
    this.npc = new Map();
    this.packs = [];
    this.comp = new Map();
    this.syncT = 0; this.spawnT = 2;
    this.pathBudget = 0;
    this.packSeq = 1;
    this.tmpV = new THREE.Vector3();
  }
  get scene() { return this.g.r.scene; }

  makeEnt(kind, model, x, y, z, o = {}) {
    const e = { kind, model, body: { pos: { x, y, z }, vel: { x: 0, y: 0, z: 0 }, onGround: false }, yaw: o.yaw || 0, state: 'idle', speed: o.speed || 2.2, path: null, pi: 0, ...o };
    model.position.set(x, y, z);
    this.scene.add(model);
    this.list.push(e);
    return e;
  }
  // World appearances follow the same orders as the Ninth Floor rota.
  // BattleView builds its own combat model, even during an undercover trip.
  syncSolution(e) {
    const S = this.g.S, day = dayOf(S.t), old = e.model;
    if (old.userData.orderDay === day) return;
    const task = orderFor('solution', day, S.arcsDone)?.task.id;
    const dress = task === 'road' || task === 'capital';
    if (old.userData.solutionDress !== dress) {
      const next = presetModel('solution', { disguise: dress });
      next.position.copy(old.position);
      next.quaternion.copy(old.quaternion);
      next.scale.copy(old.scale);
      next.visible = old.visible;
      this.scene.remove(old);
      disposeModel(old);
      this.scene.add(next);
      e.model = next;
    }
    e.model.userData.orderDay = day;
  }
  clearHunt(e) {
    if(!e?.quarryModel) return;
    this.scene.remove(e.quarryModel);
    disposeModel(e.quarryModel);
    delete e.quarryModel;
    delete e.huntBeat;
  }
  drawHunt(e,dt,show) {
    const f=currentHunt(this.g.S);
    if(!show || !f || this.g.mode==='battle' || e.talking) return this.clearHunt(e);
    if(e.quarryModel && (e.huntSeed!==f.seed ||
        Math.hypot(e.huntOffset.originX-e.body.pos.x,e.huntOffset.originZ-e.body.pos.z)>1)) this.clearHunt(e);
    const p=e.body.pos;
    if(!e.quarryModel) {
      // Choose open ground beside the actual traveler, even if still en route.
      let offset;
      for(const [x,z] of [[2,0],[-2,0],[0,2],[0,-2],[1,1],[-1,-1]]){
        const y=this.g.world.surfaceY(Math.floor(p.x+x),Math.floor(p.z+z),p.y,1,1);
        if(y!=null && Math.abs(y-p.y)<=1){ offset={x,z,y}; break; }
      }
      if(!offset) return;
      e.huntOffset={...offset,originX:p.x,originZ:p.z};
      e.huntSeed=f.seed;
      const m=MONSTERS[f.mid];
      e.quarryModel=presetModel(m.model,{seed:String(f.seed),look:m.look});
      this.scene.add(e.quarryModel);
    }
    const {x,z,y}=e.huntOffset,foe=e.quarryModel;
    const beat=Math.floor((this.g.S.t-f.t)/32);
    const phase=((this.g.S.t-f.t)%32)/32;
    const reach=Math.sin(Math.PI*phase)*.48;
    const lunge=beat%2===0;
    if(e.huntBeat!==beat){
      e.huntBeat=beat;
      playAction(lunge?e.model:foe,'attack',.65);
      playAction(lunge?foe:e.model,'stagger',.45);
    }
    e.model.rotation.y=Math.atan2(x,z);
    foe.rotation.y=e.model.rotation.y+Math.PI;
    if(lunge) e.model.position.set(p.x+x*reach,p.y,p.z+z*reach);
    const gap=lunge?1:1-reach;
    foe.position.set(p.x+x*gap,y,p.z+z*gap);
    animate(foe,dt,'idle');
  }
  remove(e) {
    this.clearHunt(e);
    this.scene.remove(e.model);
    disposeModel(e.model);
    const i = this.list.indexOf(e);
    if (i >= 0) this.list.splice(i, 1);
    if (e.npcId) this.npc.delete(e.npcId);
    if (e.compId) this.comp.delete(e.compId);
    if (e.shopId && this.clerks?.get(e.shopId) === e) this.clerks.delete(e.shopId);
  }
  clear() { this.quarrySeen?.clear(); for (const e of [...this.list]) this.remove(e); this.packs = []; this.spawnQ = null; this.horse = null; this.paddock = null; this.coaches = null; this.camps = null; }

  // ------------------------------------------------------------------ NPCs
  // Who sleeps where (sim/npcs.js sleepPlaces), worked out again when a day turns, someone dies or joins you, or
  // your room rental changes.
  sleepOf(n) {
    const S = this.g.S, R = S.room && S.t <= S.room.until ? S.room : null, plan = this.g.world.plan;
    let gone = 0; for (const m of Object.values(S.npcs)) if (m.alive === false || m.inParty || m.away) gone++;
    const key = `${dayOf(S.t)}|${R ? R.building + ':' + R.room : ''}|${gone}|${Object.keys(S.npcs).length}`;
    if (this.sleepKey !== key || this.sleepPlan !== plan) {
      const w = this.g.world, free = (x, y, z) => !w.isSolid(x, y, z) && !w.isSolid(x, y + 1, z) && w.isSolid(x, y - 1, z);
      this.sleepMap = sleepPlaces(plan, S.npcs, R, free); this.sleepKey = key; this.sleepPlan = plan;
    }
    return this.sleepMap[n.id] || null;
  }
  npcTarget(n, hour, day) {
    // Trap Trick: by night on a perch somewhere high or empty, or on the ground beside you (game/ttnight.js)
    if (n.id === TT_ID) return this.g.ttNight?.target(n) || null;
    const his = hunterTarget(this.g, n); if (his) return his; // Hellsing, at the work you are sharing (game/hunter.js)
    if (n.traveler && n.route) {
      const {x,z,queue}=n.route;
      // (in the dwarves' cavern: on its floor, not on the mountain over it)
      const under=this.g.city && !this.g.tomb && this.g.world.gen.underground?.(x,z);
      return {x,...(under?{y:this.g.world.surfaceY(x,z,FEO.base+1,10,10)??undefined}:{}),z:!this.g.city && !this.g.tomb && carneWell(x,z) ? PLACES.carne.z+3 : z,loose:true,act:queue?.length?'idle':'wander'};
    }
    const sc = scheduleFor(n, hour, day, this.g.S.flags);
    if (!sc.anchor) return null;
    let p = resolveAnchor(this.g.world.plan, n, sc.anchor, day, sc.anchor === 'bed' ? this.sleepOf(n) : null);
    if (!p) return null;
    if (sc.anchor === 'lair') p = this.lairFloor(n, p);
    if (!this.g.city && !this.g.tomb && carneWell(p.x,p.z)) {
      return { ...sc, x: p.x, y: PLACES.carne.base+1, z: PLACES.carne.z+3, loose:true };
    }
    return { ...sc, x: p.x, y: p.y, z: p.z, loose: p.loose };
  }
  groundY(x, z, near) {
    const w = this.g.world;
    const y = near != null ? w.surfaceY(x, z, near, 3, 6) : null;
    return y ?? w.surfaceY(x, z);
  }
  syncNPCs() {
    const S = this.g.S, P = this.g.player.body.pos;
    const hour = hourOf(S.t), day = dayOf(S.t), want = [], plans = [], city = this.g.city?.region || null;
    for (const [id, e] of [...this.npc]) if (!S.npcs[id]) this.remove(e); // (nobody of that name any more: Brain Unglaus joined someone, sim/mentorhomes.js brainJoins)
    for (const n of Object.values(S.npcs)) {
      if (n.inParty) continue;
      let e = this.npc.get(n.id);
      if(n.id==='rudeus') n.preset=greyratLook(n.traveler?totalLevel(n.traveler):n.lvl);
      if((n.id==='rimuru'||n.id==='rudeus') && e && !e.talking && e.form!==n.preset) { this.remove(e); e=null; }
      // the people of a foreign city (sim/cityfolk.js) live only on its map, and the borderlands' only on theirs
      // (and your guild's on your land, only there; and Trap Trick wherever she haunts tonight, Thistlewick's places too)
      const pl = n.id === TT_ID ? ttHauntNow(S, n) : n.place;
      const away = (REGIONS[pl] || pl === 'estate' || pl === 'holy_north' || (pl && pl.startsWith('tt_')) ? pl : null) !== city;
      // (nor someone standing in a scene being played, on the riot's line, or at court: game.js offStage)
      if (!n.alive || n.away || n.hiddenFromWorld || away || this.g.offStage?.(n.id)) { if (e) this.remove(e); continue; }
      const tg = this.npcTarget(n, hour, day);
      // nobody stays home inside the wall of flame on the night of the demons in the capital (game/riot.js)
      if (!tg || tg.pending || (city === 'capital' && this.g.riot?.keepsOut(tg.x, tg.z))) { if (e) this.remove(e); continue; }
      plans.push([n, e, tg]);
    }
    // two sent to one spot stand side by side, not inside each other (sim/npcs.js spreadOut); a clerk's place behind a
    // counter of yours is theirs
    const w = this.g.world, solid = (x, y, z) => !w.hasChunk(x >> 5, z >> 5) || w.isSolid(x, y, z);
    const taken = [...(this.clerks?.values() || [])].map((c) => Math.floor(c.body.pos.x) + ',' + Math.floor(c.body.pos.z));
    const room = (x, y, z) => { const b = w.getBlock(x, y, z); return !b || b === B.CHAIR || !!BLOCKS[b]?.cross; };
    const near = plans.filter(([, , tg]) => !tg.ttOwn && Math.hypot(tg.x - P.x, tg.z - P.z) <= NPC_DROP + 4);
    // worked out again only when someone is sent somewhere new (or a clerk comes or goes)
    const sig = near.map(([n, , tg]) => `${n.id}:${tg.x},${tg.z},${tg.act}`).join('|') + '#' + taken.join('|');
    if (sig !== this.spreadSig || w.plan !== this.spreadPlan) {
      this.spreadSig = sig; this.spreadPlan = w.plan;
      this.spread = spreadOut(near.map(([n, e, tg]) => [n, tg, !!(e?.arrived && e.tgt?.x === tg.x && e.tgt?.z === tg.z)]), solid, taken, room);
    }
    const moved = this.spread;
    for (const [n, e, t0] of plans) {
      const tg = moved.get(n.id) || t0;
      const d = Math.hypot(tg.x - P.x, tg.z - P.z);
      if (!e) {
        if (d > NPC_RADIUS) continue;
        if (!this.g.world.hasChunk(tg.x >> 5, tg.z >> 5)) continue;
        want.push([d, n, tg]);
      } else {
        const ed = Math.hypot(e.body.pos.x - P.x, e.body.pos.z - P.z);
        if (ed > NPC_DROP && d > NPC_DROP) { this.remove(e); continue; }
        if (!e.tgt || e.tgt.x !== tg.x || e.tgt.z !== tg.z || e.tgt.act !== tg.act) {
          e.tgt = tg; e.arrived = false; e.path = null; e.lying = false; e.doze = false;
          e.needPath = true;
        }
      }
    }
    // the nearest first, a few a frame (spawnQueued): a detailed person takes some milliseconds to build, so a city
    // fills in over a second or two instead of stalling one frame
    want.sort((a, b) => a[0] - b[0]);
    this.spawnQ = want;
  }
  spawnQueued() {
    const Q = this.spawnQ;
    if (!Q || !Q.length) return;
    let budget = Q[0][0] < 16 ? 3 : 1;
    while (budget > 0 && Q.length) {
      const [, n, tg] = Q.shift();
      if (this.npc.has(n.id) || !n.alive || n.away || n.inParty || n.hiddenFromWorld) continue;
      const y = tg.y != null && !tg.loose ? tg.y : this.groundY(tg.x, tg.z, tg.y ?? this.g.groundHeight(tg.x, tg.z) + 1);
      if (y == null) continue;
      const model = modelForNPC(n, this.g.S.companions?.[n.id]);
      const ent = this.makeEnt('npc', model, tg.x + 0.5, y, tg.z + 0.5, { npcId: n.id, speed: n.role === 'child' ? 2.6 : 1.9 + (hashStr(n.id) % 5) * 0.1, talkable: !n.silent, name: n.name });
      ent.form=n.preset; ent.tgt = tg; ent.arrived = true;
      if (n.out) { const P = this.g.player.body.pos; ent.yaw = Math.atan2(P.x - tg.x - 0.5, P.z - tg.z - 0.5); ent.talking = true; } // come for you (game/hunter.js stepOut)
      this.npc.set(n.id, ent);
      // those who come out of a door in the air are not to be seen about before they have (cine/scenes/hunter.js, game/rivals.js:
      // they keep it up to date from the first frame on; this is for one who turns up while another's scene is running)
      const me = this.g.S.player;
      if (n.traveler && ((n.id === 'hellsing' && !me.metHellsing) || ((n.id === 'gojo' || n.id === 'sukuna') && !me.metSorcerers && n.leftAt == null))) ent.unseen = true;
      this.settle(ent, tg);
      budget--;
    }
  }
  // Someone whose body changed (a child grown a size): rebuilt where they stand at the next sync.
  respawnNPC(id) { const e = this.npc.get(id); if (e) this.remove(e); this.syncT = 0; }
  // Swap every model for a freshly built one (after the "detailed people" setting changes).
  rebuildModels() {
    const S = this.g.S;
    for (const e of this.list) {
      let m = null;
      if (e.kind === 'npc' && S?.npcs[e.npcId]) m = modelForNPC(S.npcs[e.npcId], S.companions?.[e.npcId]);
      else if (e.kind === 'comp' && e.teamUp && S?.npcs[e.compId]) m = modelForNPC(S.npcs[e.compId]);
      else if (e.kind === 'comp' && S?.companions[e.compId]) m = modelForChar(S.companions[e.compId]);
      else if (e.kind === 'clerk') m = this.clerkModel(e.who);
      else if (e.kind === 'monster' && e.mid) m = modelForMonster(e.mid);
      if (!m) continue;
      m.position.copy(e.model.position); m.rotation.copy(e.model.rotation);
      this.scene.remove(e.model); disposeModel(e.model);
      e.model = m; this.scene.add(m);
    }
  }
  // Snap into the pose for an activity at its destination.
  settle(e, tg) {
    e.arrived = true; e.lying = false; e.doze = false; e.state = 'idle'; e.bedKey = null;
    if (tg.act === 'sleep') {
      const n = this.g.S.npcs[e.npcId];
      const sl = n && tg.anchor === 'bed' && !n.bunk ? this.sleepOf(n) : null;
      const home = n?.bunk && n.home && this.g.world.plan.buildings[n.home];
      const own = tg.anchor === 'g_bed' && this.g.world.getBlock(tg.x, tg.y, tg.z) === B.BED ? { x: tg.x, y: tg.y, z: tg.z } : null; // a mentor's, on their own ground
      const bed = own || (sl ? sl.bed : home?.beds?.[Math.min(n.bed || 0, home.beds.length - 1)]?.bed);
      if (sl?.seat) {
        // no bed for them tonight: asleep sitting up, chin on chest, not stretched out on the floorboards
        const at = seatAt(sl);
        e.body.pos.x = at.x + 0.5; e.body.pos.z = at.z + 0.5;
        if (sl.seat.yaw != null) e.yaw = sl.seat.yaw;
        e.doze = true;
      }
      if (bed) {
        // along the bed, head on the pillow: a sleeper lies on their back, feet at the model's origin and head
        // toward its -z (render/models.js), so the feet go just inside the foot end and the yaw points the head
        // at the headboard
        const w = this.g.world, lie = bedLie(bed.x, bed.y, bed.z, (x, y, z) => w.getBlock(x, y, z), isOpaque);
        e.body.pos.x = bed.x + 0.5; e.body.pos.z = bed.z + 0.5; e.body.pos.y = bed.y + 0.6; e.lying = true;
        if (lie) {
          const hx = lie.head[0] - lie.foot[0], hz = lie.head[1] - lie.foot[1];
          e.body.pos.x = lie.foot[0] + 0.5 - hx * 0.38; e.body.pos.z = lie.foot[1] + 0.5 - hz * 0.38;
          e.yaw = Math.atan2(-hx, -hz);
          // two to a bed (a couple with one bed): side by side, not one inside the other
          e.bedKey = bed.x + ',' + bed.y + ',' + bed.z;
          const other = this.list.find((o) => o !== e && o.lying && o.bedKey === e.bedKey);
          if (other) {
            const sx = hz * 0.22, sz = -hx * 0.22;
            e.body.pos.x += sx; e.body.pos.z += sz;
            other.body.pos.x = e.body.pos.x - 2 * sx; other.body.pos.z = e.body.pos.z - 2 * sz;
          }
        }
      }
      e.state = 'sleep';
      e.doze = !e.lying; // without a bed (an alley, a shelter, a bunk not yet built) they sleep sitting up
    } else if (tg.act === 'tavern' || tg.act === 'social') e.state = Math.random() < 0.5 ? 'sit' : 'idle';
    else if (tg.act === 'pray') e.state = 'idle';
  }
  updateNPC(e, dt, P) {
    const tg = e.tgt;
    if (!tg) return;
    const avoid = this.g.city || this.g.tomb ? null : carneWell;
    if (e.talking) { if (!e.lying) { e.state = 'idle'; this.face(e, P.x, P.z, dt); } return; } // a sleeper stays lying in bed
    if(e.npcId==='rimuru' && currentHunt(this.g.S)){ e.state='idle'; return; }
    if (e.flee) { this.fleeFrom(e, dt, P); return; }
    if (!e.arrived) {
      if (e.needPath && this.pathBudget > 0) {
        this.pathBudget--;
        e.needPath = false;
        const d = Math.hypot(tg.x + 0.5 - e.body.pos.x, tg.z + 0.5 - e.body.pos.z);
        if (d > 60) { e.body.pos.x = tg.x + 0.5; e.body.pos.z = tg.z + 0.5; e.body.pos.y = this.groundY(tg.x, tg.z, tg.y ?? e.body.pos.y) ?? e.body.pos.y; this.settle(e, tg); return; }
        const ty = tg.y ?? this.groundY(tg.x, tg.z, e.body.pos.y) ?? e.body.pos.y;
        e.path = findPath(this.g.world, e.body.pos.x, e.body.pos.y, e.body.pos.z, tg.x, ty, tg.z, 2500, avoid);
        e.pi = 1;
        if (!e.path || e.path.length < 2) { e.path = null; this.settle(e, tg); }
      }
      if (e.path) {
        if (this.followPath(e, dt)) { e.path = null; this.settle(e, tg); }
      }
      return;
    }
    // At destination: idle behaviours
    e.idleT = (e.idleT || 0) - dt;
    if (tg.act === 'work' && e.idleT <= 0) { playAction(e.model, 'work', 1.6); e.idleT = 3 + Math.random() * 4; }
    if ((tg.act === 'wander' || tg.act === 'play' || tg.act === 'patrol') && e.idleT <= 0 && !e.path) {
      const r = tg.act === 'patrol' ? 7 : 5;
      const x = Math.floor(tg.x + (Math.random() * 2 - 1) * r), z = Math.floor(tg.z + (Math.random() * 2 - 1) * r);
      const y = this.g.world.surfaceY(x, z, e.body.pos.y, 2, 3);
      if (y != null && !avoid?.(x,z) && this.pathBudget > 0) {
        this.pathBudget--;
        e.path = findPath(this.g.world, e.body.pos.x, e.body.pos.y, e.body.pos.z, x, y, z, 600, avoid); e.pi = 1;
        if (e.path && e.path.length < 2) e.path = null;
      }
      e.idleT = 4 + Math.random() * 8;
    }
    if (e.path && this.followPath(e, dt, tg.act === 'play' ? 1.4 : 0.8)) e.path = null;
  }
  // Nobody stands inside anybody else, anywhere: two people closer than a body's width (townsfolk sent to one place,
  // a companion stopping at your heels where someone already stands, a passer-by who stopped in a doorway) step
  // apart. A companion gives way to anyone else, townsfolk share it. Someone walking a path, lying in bed, asleep in
  // a chair, talking to you, minding your shop, or placed by the host of an online world (game/coopnpc.js) stays put.
  separate(dt, P) {
    const R = SEP_R, w = this.g.world, near = [];
    for (const e of this.list) {
      const post = !!this.g.tomb && e.kind === 'scene' && e.state !== 'mark'; // (in the Tomb your party makes room for its people, and its Gates)
      if (e.kind !== 'npc' && e.kind !== 'comp' && e.kind !== 'clerk' && !post) continue;
      if (e.battleHidden || e.sceneHidden || e.unseen) continue;
      const p = e.body.pos;
      if (Math.abs(p.x - P.x) < 40 && Math.abs(p.z - P.z) < 40) near.push(e);
    }
    const fixed = (e) => e.kind === 'clerk' || e.kind === 'scene' || e.lying || e.talking || e.remotePose || e.state === 'sleep' || e.ttScene || e.tgt?.perch || (e.kind === 'npc' && (!e.arrived || e.path));
    const give = (e) => (fixed(e) ? 0 : e.kind === 'comp' ? 2 : 1);
    for (let i = 0; i < near.length; i++) for (let j = i + 1; j < near.length; j++) {
      const a = near[i], b = near[j], pa = a.body.pos, pb = b.body.pos;
      let dx = pb.x - pa.x, dz = pb.z - pa.z;
      if (Math.abs(dx) >= R || Math.abs(dz) >= R || Math.abs(pa.y - pb.y) > 1.2) continue;
      let d = Math.hypot(dx, dz);
      if (d >= R) continue;
      const ga = give(a), gb = give(b);
      if (!ga && !gb) continue;
      if (d < 1e-3) { const t = (hashStr((a.npcId || a.compId || '') + '|' + (b.npcId || b.compId || '')) % 628) / 100; dx = Math.cos(t); dz = Math.sin(t); d = 1; }
      const push = (R - d) * Math.min(1, dt * 6), ux = dx / d, uz = dz / d;
      const step = (e, sgn, share) => {
        if (!share) return;
        const p = e.body.pos, nx = p.x + sgn * ux * push * share, nz = p.z + sgn * uz * push * share, fy = Math.floor(p.y + 0.1);
        if (w.isSolid(Math.floor(nx), fy, Math.floor(nz)) || w.isSolid(Math.floor(nx), fy + 1, Math.floor(nz))) return;
        p.x = nx; p.z = nz; e.sepT = 0.6;
      };
      const tot = ga + gb;
      step(a, -1, ga / tot); step(b, 1, gb / tot);
    }
  }
  followPath(e, dt, speedMul = 1) {
    const pt = e.path[e.pi];
    if (!pt) return true;
    const p = e.body.pos;
    const dx = pt.x - p.x, dz = pt.z - p.z, d = Math.hypot(dx, dz);
    if (d < 0.25) { e.pi++; if (e.pi >= e.path.length) return true; return false; }
    const sp = e.speed * speedMul;
    const wish = { x: (dx / d) * sp, z: (dz / d) * sp };
    const jump = pt.y > p.y + 0.5 && e.body.onGround && Math.abs(e.body.vel.x) + Math.abs(e.body.vel.z) < 0.4;
    moveBody(this.g.world, e.body, wish, dt, { jump });
    e.stuck = (e.stuck || 0) + (Math.hypot(e.body.vel.x, e.body.vel.z) < 0.15 ? dt : -e.stuck);
    if (e.stuck > 2.5) { p.x = pt.x; p.z = pt.z; p.y = pt.y; e.stuck = 0; }
    e.yaw = this.lerpYaw(e.yaw, Math.atan2(dx, dz), dt * 8);
    e.state = sp > 3.5 ? 'run' : 'walk';
    return false;
  }
  fleeFrom(e, dt, P) {
    const dx = e.body.pos.x - P.x, dz = e.body.pos.z - P.z, d = Math.hypot(dx, dz) || 1;
    moveBody(this.g.world, e.body, { x: (dx / d) * 4.2, z: (dz / d) * 4.2 }, dt, { jump: e.body.onGround && Math.random() < dt * 2 });
    e.yaw = Math.atan2(dx, dz); e.state = 'run';
    e.flee -= dt; if (e.flee <= 0) { e.flee = 0; e.arrived = false; e.needPath = true; }
  }
  face(e, x, z, dt) { e.yaw = this.lerpYaw(e.yaw, Math.atan2(x - e.body.pos.x, z - e.body.pos.z), dt * 6); }
  lerpYaw(a, b, t) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * Math.min(1, t); }

  // ------------------------------------------------------------------ Companions
  syncCompanions() {
    const S = this.g.S, P = this.g.player.body.pos;
    // In the Tomb (#483): your party goes down with you, whatever brought you there (a guest, sent for, taken, or by
    // force); whoever only fights beside you up here (a hired hand, a team out on a job with you) does not, and has no
    // part in its fights either (game.js battleAllies). With the expedition to Feo Berkana they wait in Feo Jera.
    const T = this.g.tomb;
    if (T && !T.party) { for (const [, e] of this.comp) this.remove(e); return; }
    const along = Object.entries(S.made || {}).filter(([id, m]) => !m.gone && !m.pending && m.withYou !== false && (m.job === 'mount' || m.job === 'familiar') && S.companions[id]).map(([id]) => id);
    // and a team out on a job with you (sim/teamup.js), and anyone you commissioned (sim/commission.js), drawn as themselves
    const team = T ? [] : [...(S.teamUp ? S.teamUp.ids : []), ...Object.keys(S.hired || {})].filter((id, i, a) => a.indexOf(id) === i && S.npcs[id] && S.npcs[id].alive !== false);
    const ids = T ? [...S.party] : [...S.party, ...along, ...team];
    const want = new Set(ids);
    for (const [id, e] of this.comp) if (!want.has(id)) this.remove(e);
    const city = this.g.city?.region || null;
    ids.forEach((id, i) => {
      const n = team.includes(id) ? S.npcs[id] : null;
      if (n) {
        let e = this.comp.get(id);
        const ne = this.npc.get(id); if (ne) this.remove(ne); // not also at home
        if (!e) {
          const a = this.g.player.yaw + Math.PI + (i - 1) * 0.6, x = P.x + Math.sin(a) * 2, z = P.z + Math.cos(a) * 2;
          e = this.makeEnt('comp', modelForNPC(n), x, this.groundY(Math.floor(x), Math.floor(z), P.y) ?? P.y, z, { compId: id, speed: 4.4, talkable: true, name: n.name, slot: i });
          e.teamUp = true;
          this.comp.set(id, e);
        }
        e.slot = i;
        return;
      }
      const c = S.companions[id];
      if (!c) return;
      let e = this.comp.get(id);
      if (c.caravan) { if (e) this.remove(e); return; } // away with one of your wagons
      if (c.waitAt && (c.waitAt.city || null) !== city) { if (e) this.remove(e); return; } // waiting on another map
      if (T?.standsFor?.(id, c)) { if (e) this.remove(e); return; } // one of the Tomb's own, already standing there in the scene
      const look = JSON.stringify(fieldLook(c)) + (heianForm(c) || '') + (hasWheel(c) || '') + (c.preset || c.drawn?.id || c.form || c.monster || "");
      if (e && e.lookKey !== look) { this.remove(e); e = null; }
      if (!e) {
        const a = this.g.player.yaw + Math.PI + (i - 1) * 0.6;
        const W = c.waitAt;
        const q = T && !W ? this.besideMe(i) : null;
        const x = W ? W.x : q ? q.x : P.x + Math.sin(a) * 2, z = W ? W.z : q ? q.z : P.z + Math.cos(a) * 2;
        const y = W ? W.y : q ? q.y : this.groundY(Math.floor(x), Math.floor(z), P.y) ?? P.y;
        e = this.makeEnt('comp', modelForChar(c, true), x, y, z, { compId: id, speed: 4.4, talkable: !c.beast && !c.form, name: c.name, slot: i });
        e.lookKey = look;
        this.comp.set(id, e);
      }
      e.slot = i;
    });
  }
  // A free spot beside you that they can walk to you from, clear of the others of your party and whoever else stands
  // there (heels.js besideYou). but: the one being put down.
  besideMe(slot, but = null) {
    const g = this.g, taken = [];
    for (const e of this.list) if (e !== but && (e.kind === 'comp' || (e.kind === 'scene' && e.state !== 'mark'))) taken.push(e.body.pos);
    return besideYou(g.world, g.player.body.pos, g.player.yaw, slot, taken);
  }
  // At your heels in the Tomb: straight to their place when nothing is in the way, along the way you came when
  // something is, and put down beside you if they have lost you altogether.
  followUnder(e, dt, P) {
    const w = this.g.world, pl = this.g.player, p = e.body.pos;
    const beside = () => { const q = this.besideMe(e.slot, e); p.x = q.x; p.y = q.y; p.z = q.z; e.body.vel.x = e.body.vel.y = e.body.vel.z = 0; e.lost = 0; e.heelT = 0; };
    // (out on the lava yourself: they stop at the edge of it, and come to you when you are off it)
    const firm = () => pl.body.inWater || footing(w, P.x, P.z, P.y) != null;
    if (Math.hypot(P.x - p.x, P.z - p.z) > 22 || Math.abs(p.y - P.y) > 8) { if (firm()) { beside(); return; } e.way = null; e.heelT = 0.5; }
    e.heelT = (e.heelT || 0) - dt;
    if (e.heelT <= 0 || !e.heel) {
      e.heelT = 0.15;
      const wet = pl.body.inWater || e.body.inWater; // (in the lake with you: they swim straight after you)
      e.heel = heelSpot(w, this.trail, P, pl.yaw, e.slot);
      e.way = wet || stepsClear(w, p, e.heel) ? e.heel : this.trail.pickUp(w, p);
    }
    const far = Math.hypot(e.heel.x - p.x, e.heel.z - p.z), way = e.way || p, d = Math.hypot(way.x - p.x, way.z - p.z); // (no way they can see: they wait a moment)
    e.sepT = Math.max(0, (e.sepT || 0) - dt);
    if (far > (e.sepT > 0 ? 1.6 : 0.7)) {
      const sp = d < 0.05 ? 0 : Math.min(Math.max(far > 8 ? 8.5 : 6.2, (this.pSpeed || 0) * 1.15), far * 1.6 + 0.5 + (this.pSpeed || 0) * 0.85), // (at your own pace, so that they stay in sight of the camera behind you)
        wish = sp ? { x: ((way.x - p.x) / d) * sp, z: ((way.z - p.z) / d) * sp } : { x: 0, z: 0 };
      const was = { x: p.x, z: p.z };
      moveBody(w, e.body, wish, dt, { jump: !!sp && e.lost > 0.25 && e.body.onGround, swimUp: e.body.inWater, unwedge: true });
      // (no way to you that they can see, or walking and getting nowhere)
      e.lost = far > 2.5 && (!e.way || Math.hypot(p.x - was.x, p.z - was.z) < 0.5 * dt) ? (e.lost || 0) + dt : Math.max(0, (e.lost || 0) - dt);
      if (e.lost > 1.5) { if (firm()) { beside(); return; } e.lost = 0; }
      if (sp) e.yaw = this.lerpYaw(e.yaw, Math.atan2(wish.x, wish.z), dt * 8);
      e.state = sp > 3.5 ? 'run' : sp ? 'walk' : 'idle';
    } else {
      moveBody(w, e.body, { x: 0, z: 0 }, dt, {});
      e.state = 'idle'; e.lost = 0;
      this.face(e, P.x + Math.sin(pl.yaw) * 5, P.z + Math.cos(pl.yaw) * 5, dt * 0.5);
    }
  }
  underLens(e) {
    const C = this.g.r?.camera?.position, p = e.body.pos;
    return !!C && C.y > p.y - 0.5 && C.y < p.y + 2.7 && Math.hypot(C.x - p.x, C.z - p.z) < (this.g.camSmooth < 4 ? 1.5 : 1);
  }
  updateCompanion(e, dt, P) {
    if (e.ttScene) { e.state = 'idle'; return; } // (Trap Trick doing a trick: game/tttricks.js has her)
    const pl = this.g.player;
    const wc = this.g.S.companions[e.compId];
    if (wc?.waitAt) { // told to wait: stays put, idle, until you come back for them
      const w = wc.waitAt, p = e.body.pos;
      if (Math.hypot(w.x - p.x, w.z - p.z) > 1.5) { p.x = w.x; p.y = w.y; p.z = w.z; e.body.vel.x = e.body.vel.z = e.body.vel.y = 0; }
      if (Math.hypot(P.x - p.x, P.z - p.z) < 60) moveBody(this.g.world, e.body, { x: 0, z: 0 }, dt, {});
      e.state = 'idle';
      return;
    }
    if (this.g.tomb) { this.followUnder(e, dt, P); return; }
    // too big for a door (Hamsuke: sim/npcs.js tooBig): when you go in, she waits outside, three paces out from where
    // you went in and four to one side, clear of the doorway, until you come out (#364)
    const big = tooBig(this.g.S.npcs[e.compId]) || NO_DOOR.has(MONSTERS[wc?.monster]?.model);
    if (big && this.g.interior()) {
      if (!e.outside) {
        const o = this.outP || P, dx = o.x - P.x, dz = o.z - P.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, s = e.slot % 2 ? 1 : -1;
        e.outside = { x: o.x + ux * 3 + uz * s * 4, z: o.z + uz * 3 - ux * s * 4 }; // (she is two cells across: four to the side clears the path to the door)
      }
      const p = e.body.pos, d = Math.hypot(e.outside.x - p.x, e.outside.z - p.z);
      if (d > 0.7 && d < 30) {
        const sp = Math.min(4, d * 1.6 + 0.5), wish = { x: ((e.outside.x - p.x) / d) * sp, z: ((e.outside.z - p.z) / d) * sp };
        moveBody(this.g.world, e.body, wish, dt, {});
        e.yaw = this.lerpYaw(e.yaw, Math.atan2(wish.x, wish.z), dt * 8);
        e.state = 'walk';
      } else { moveBody(this.g.world, e.body, { x: 0, z: 0 }, dt, {}); e.state = 'idle'; }
      return;
    }
    e.outside = null;
    const a = pl.yaw + Math.PI + (e.slot - (this.comp.size - 1) / 2) * 0.7;
    const tx = P.x + Math.sin(a) * (1.8 + e.slot * 0.3), tz = P.z + Math.cos(a) * (1.8 + e.slot * 0.3);
    const p = e.body.pos;
    const d = Math.hypot(tx - p.x, tz - p.z);
    if (d > 22 || Math.abs(p.y - P.y) > 8) { p.x = tx; p.z = tz; p.y = this.groundY(Math.floor(tx), Math.floor(tz), P.y) ?? P.y; e.body.vel.y = 0; return; }
    e.sepT = Math.max(0, (e.sepT || 0) - dt);
    if (d > (e.sepT > 0 ? 1.6 : 0.7)) { // (stepped aside for someone just now: near enough)
      const sp = Math.min(6.2, d * 1.6 + 0.5);
      const wish = { x: ((tx - p.x) / d) * sp, z: ((tz - p.z) / d) * sp };
      const blocked = Math.hypot(e.body.vel.x, e.body.vel.z) < 0.3 && d > 2;
      moveBody(this.g.world, e.body, wish, dt, { jump: blocked && e.body.onGround, swimUp: e.body.inWater });
      e.yaw = this.lerpYaw(e.yaw, Math.atan2(wish.x, wish.z), dt * 8);
      e.state = sp > 3.5 ? 'run' : 'walk';
    } else {
      moveBody(this.g.world, e.body, { x: 0, z: 0 }, dt, {});
      e.state = 'idle';
      this.face(e, P.x + Math.sin(pl.yaw) * 5, P.z + Math.cos(pl.yaw) * 5, dt * 0.5);
    }
  }

  // ------------------------------------------------------------------ your shops' clerks
  // Whoever minds a shop of yours stands behind its counter in shop hours (rpg/careers.js clerkOnDuty): a hired
  // clerk, a townsman or -woman with a name and a face of their own, or your own merchant as they look. The spot
  // behind each counter is the plan's meta.clerks (world/structures.js ownedPlan); talking to them opens the shop.
  clerkModel(who) {
    const c = who.id && this.g.S.companions[who.id];
    return c ? modelForChar(c) : humanoid(randomLook('clerk:' + who.seed, 'human', { sex: who.sex }));
  }
  syncClerks() {
    const S = this.g.S, P = this.g.player.body.pos;
    const at = !this.g.city && !this.g.tomb ? this.g.world.plan?.meta?.clerks : null;
    this.clerks ||= new Map();
    const want = new Map(), hour = hourOf(S.t);
    if (at && S.biz) for (const pid of Object.keys(biz(S).shops)) {
      const spot = at[pid], who = spot && clerkOnDuty(S, pid, hour);
      if (!who || Math.hypot(spot.x - P.x, spot.z - P.z) > NPC_RADIUS) continue;
      const c = who.id && S.companions[who.id];
      who.key = c ? `${who.id}|${JSON.stringify(lookForChar(c))}` : 'hired|' + who.seed;
      want.set(pid, { spot, who, name: c ? c.name : clerkName(who.seed, who.sex) });
    }
    for (const [pid, e] of [...this.clerks]) if (want.get(pid)?.who.key !== e.who.key) this.remove(e);
    for (const [pid, { spot, who, name }] of want) {
      if (this.clerks.has(pid)) continue;
      const e = this.makeEnt('clerk', this.clerkModel(who), spot.x + 0.5, spot.y, spot.z + 0.5, { yaw: spot.yaw, talkable: true, name, shopId: pid, who });
      this.clerks.set(pid, e);
    }
  }

  // ------------------------------------------------------------------ horses
  // Your own horse (rpg/horses.js S.horse): under you while you ride, or standing where you left it, on the land you
  // left it on. And the horses for sale: loose in the paddock beside E-Rantel's stable (world/structures.js STABLE), or
  // standing in the coach yard outside a foreign city's gate (game.js cityStable).
  syncHorses() {
    const g = this.g, h = g.S.horse, P = g.player.body.pos;
    const want = !!h && !g.tomb && (!h.wait || waitMap(h) === g.mapKey());
    if (this.horse && (!want || this.horse.variant !== h.variant || !this.list.includes(this.horse))) { if (this.list.includes(this.horse)) this.remove(this.horse); this.horse = null; }
    if (want && !this.horse) {
      const W = h.wait || P;
      this.horse = this.makeEnt('horse', presetModel('horse', { variant: h.variant, scale: scaleOf(h.variant) }), W.x, W.y, W.z, { own: true, talkable: !!h.wait, name: h.name, variant: h.variant, yaw: g.player.yaw });
    }
    if (this.horse) this.horse.name = h.name;
    const [x0, z0, x1, z1] = STABLE.paddock, near = !g.city && Math.hypot(P.x - (x0 + x1) / 2, P.z - (z0 + z1) / 2) < 80;
    if (!near && this.paddock) { for (const e of this.paddock) if (this.list.includes(e)) this.remove(e); this.paddock = null; }
    const kinds = near ? stockAt('world', g.S.flags) : null;
    if (this.paddock && this.paddock.length !== kinds.length) { for (const e of this.paddock) if (this.list.includes(e)) this.remove(e); this.paddock = null; } // (another kind for sale now)
    if (near && !this.paddock && g.world.hasChunk(x0 >> 5, z0 >> 5) && g.world.hasChunk(x1 >> 5, z1 >> 5)) {
      this.paddock = kinds.map((kind, i) => {
        const x = Math.round(x0 + 1 + (i % 5) * 2.8), z = z0 + 2 + Math.floor(i / 5) * 4 + (i % 2), y = this.groundY(x, z, 27) ?? 27;
        return this.makeEnt('horse', this.horseModel(kind), x + 0.5, y, z + 0.5, { sale: kind, talkable: true, name: HORSES[kind].name, yaw: i * 2.1, speed: 1.1 });
      });
    }
    const st = g.city && !g.tomb ? g.cityStable() : null, by = st && st.stock[0] && Math.hypot(P.x - st.yard.x, P.z - st.yard.z) < 70;
    if (this.tethered && (!by || this.tethered.at !== st)) { for (const e of this.tethered) if (this.list.includes(e)) this.remove(e); this.tethered = null; }
    if (by && !this.tethered) {
      this.tethered = st.stock.map((q) => this.makeEnt('horse', this.horseModel(q.kind), q.x, q.y, q.z, { sale: q.kind, talkable: true, tether: true, name: HORSES[q.kind].name, yaw: q.yaw }));
      this.tethered.at = st;
    }
  }
  horseModel(kind) { return presetModel('horse', { variant: HORSES[kind].variant, scale: HORSES[kind].scale || 1 }); }
  // The Borderland Post's coaches standing at their stops through the day (rpg/coach.js standing, standAt): there to
  // be boarded at whichever stop you are at, the one you got off at included. Put up for the night after the last call.
  syncCoaches() {
    const g = this.g, P = g.player.body.pos;
    this.coaches ||= {};
    for (const id of Object.keys(CO.STOPS)) {
      const at = CO.standAt(id), e = this.coaches[id];
      const want = !g.city && CO.standing(id, g.S.t) && Math.hypot(P.x - at.x, P.z - at.z) < 90 && g.world.hasChunk(Math.floor(at.x) >> 5, Math.floor(at.z) >> 5);
      if (e && (!want || !this.list.includes(e))) { if (this.list.includes(e)) this.remove(e); this.coaches[id] = null; }
      if (want && !this.coaches[id]) this.coaches[id] = g.coachOnRoad(at.x, at.z, at.yaw, id);
    }
  }
  // A drover's horse (rpg/horses.js follows) left standing: it comes after you when you walk off, keeping four paces back,
  // and waits where it is while you are indoors, in deep water, or further off than it can see. True while it walks.
  horseFollows(e, w, dt, P) {
    const g = this.g, p = e.body.pos, d = Math.hypot(P.x - p.x, P.z - p.z);
    if (d < (e.coming ? 3.6 : 5.5) || d > 70 || g.mode !== 'explore' || g.aboard || g.interior() || g.player.body.inWater) { e.coming = false; return false; }
    e.coming = true;
    if (d > 26) { const q = g.besideYou(P); p.x = q.x; p.y = q.y; p.z = q.z; e.body.vel.x = e.body.vel.y = e.body.vel.z = 0; }
    else {
      const sp = Math.min(8, d * 1.3), stuck = Math.hypot(e.body.vel.x, e.body.vel.z) < 0.3 && e.body.onGround;
      moveBody(g.world, e.body, { x: (P.x - p.x) / d * sp, z: (P.z - p.z) / d * sp }, dt, { jump: stuck && Math.random() < dt * 5, swimUp: e.body.inWater });
      e.yaw = this.lerpYaw(e.yaw, Math.atan2(P.x - p.x, P.z - p.z), dt * 8);
      e.state = sp > 4 ? 'run' : 'walk';
    }
    w.x = p.x; w.y = p.y; w.z = p.z;
    return true;
  }
  updateHorse(e, dt, P) {
    const g = this.g;
    if (e.own) {
      const h = g.S.horse;
      if (!h) return;
      e.talkable = !!h.wait;
      if (!h.wait) { // ridden: it carries you
        e.body.pos.x = P.x; e.body.pos.y = P.y; e.body.pos.z = P.z;
        e.yaw = g.player.yaw; e.state = g.riding ? g.rideState || 'idle' : 'idle';
        const u = e.model.userData, spd = g.riding ? g.rideRate || 0 : 0;
        u.gallop = spd > 10; e.pace = spd > 10 ? Math.min(1.9, 0.75 + spd / 26) : 1; u.air = g.riding && !g.player.body.onGround && !g.player.body.inWater; u.beatAt = g.beatAt;
        horseTrail(g, HORSES[h.kind]?.trail, P, e.yaw, spd, dt);
        return;
      }
      const w = h.wait, p = e.body.pos;
      if (w.tow) { // tied on behind the wagon you travel with (game.js horseTow): at its pace, facing the way it goes
        const far = Math.hypot(w.x - p.x, w.z - p.z), on = far > 0.004 && far < 3;
        p.x = w.x; p.y = w.y; p.z = w.z; e.body.vel.x = e.body.vel.y = e.body.vel.z = 0;
        if (w.yaw != null) e.yaw = w.yaw;
        e.towT = on ? 0.4 : Math.max(0, (e.towT || 0) - dt);
        e.state = e.towT > 0 ? 'walk' : 'idle';
        return;
      }
      const kind = HORSES[h.kind] || {}, u = e.model.userData;
      u.gallop = u.air = false; e.pace = 1; e.body.onWater = !!kind.water;
      if (Math.hypot(w.x - p.x, w.z - p.z) > 1.5) { p.x = w.x; p.y = w.y; p.z = w.z; e.body.vel.x = e.body.vel.z = e.body.vel.y = 0; }
      if (kind.follows && this.horseFollows(e, w, dt, P)) return;
      if (Math.hypot(P.x - p.x, P.z - p.z) < 60) { moveBody(g.world, e.body, { x: 0, z: 0 }, dt, {}); if (kind.follows) { w.x = p.x; w.y = p.y; w.z = p.z; } horseTrail(g, kind.trail, p, e.yaw, 0, dt); }
      e.state = 'idle';
      return;
    }
    if (e.tether) { e.state = 'idle'; return; } // for sale in a coach yard abroad: tied up, they stand
    // for sale: they amble about the paddock, and stand a while
    const [x0, z0, x1, z1] = STABLE.paddock, p = e.body.pos;
    e.wt = (e.wt ?? Math.random() * 4) - dt;
    if (e.wt <= 0) { e.goal = Math.random() < 0.6 ? { x: x0 + 2 + Math.random() * (x1 - x0 - 3), z: z0 + 2 + Math.random() * (z1 - z0 - 3) } : null; e.wt = 5 + Math.random() * 9; }
    const d = e.goal ? Math.hypot(e.goal.x - p.x, e.goal.z - p.z) : 0;
    if (e.goal && d > 0.6) {
      const wish = { x: ((e.goal.x - p.x) / d) * e.speed, z: ((e.goal.z - p.z) / d) * e.speed };
      moveBody(g.world, e.body, wish, dt, {});
      e.yaw = this.lerpYaw(e.yaw, Math.atan2(wish.x, wish.z), dt * 3);
      e.state = 'walk';
      if (Math.hypot(e.body.vel.x, e.body.vel.z) < 0.1) e.goal = null; // nosed into the fence
    } else { e.goal = null; moveBody(g.world, e.body, { x: 0, z: 0 }, dt, {}); e.state = 'idle'; }
  }

  // ------------------------------------------------------------------ Monster packs
  regionKey(x, z) { return regionKeyAt(x, z, isNight(hourOf(this.g.S.t))); } // sim/hunting.js: the map reads the same rule
  partyPower() {
    const S = this.g.S;
    let p = this.g.levelOf(S.player);
    for (const id of S.party) p += this.g.levelOf(S.companions[id]) * 0.8;
    return p;
  }
  // Pick a group from an encounter table, trimmed to what the party can survive.
  rollGroup(key, rng) {
    const table = ENCOUNTERS[key] || ENCOUNTERS.plains_day;
    // a guild request for something seen hereabouts (sim/quests.js sighted): its group turns up at least a quarter of
    // the time where it roams, so a Soul Eater is a hunt and not a month of luck
    const sought = soughtMonsters(this.g.S), total = table.reduce((s, e) => s + e[0], 0);
    const pick = rng.weighted(table, (e) => (sought.size && e[1].some(([m]) => sought.has(m)) ? Math.max(e[0], total / 3) : e[0]));
    const power = this.partyPower();
    const budget = power * 2.0 + 2.5;
    const members = [];
    for (const [mid, a, b] of pick[1]) { const n = rng.int(a, b); for (let i = 0; i < n; i++) members.push([mid, MONSTERS[mid].lvl]); }
    // trim weakest-first while over budget, keep at least one
    members.sort((x, y) => y[1] - x[1]);
    let sum = members.reduce((s, m) => s + m[1], 0);
    while (members.length > 1 && sum > budget) { sum -= members.pop()[1]; }
    return DF.packSize(this.g.S, members, rng, plainMonster); // one fewer, or more, by the world's difficulty
  }
  spawnWild() {
    const S = this.g.S, P = this.g.player.body.pos;
    if (settlementAt(P.x, P.z, 30)) return;
    const near = this.packs.filter((p) => !p.loc && Math.hypot(p.home.x - P.x, p.home.z - P.z) < 100).length; // (another player's groups count too: game/coopmon.js)
    const key0 = this.regionKey(P.x, P.z);
    // the Wise King of the Forest kept its territory, the forest's southern edge by Carne; with it gone with Momon,
    // the forest's things come further out (one more pack about). Beaten by you before Momon came for it (dead, sworn
    // to you, or fled: this game's rule), there is nobody to keep them down at all: two more packs, each bigger and
    // a few levels stronger.
    const W = PLACES.wiseking, nearW = Math.hypot(P.x - W.x, P.z - W.z) < 140;
    const beaten = nearW && (S.flags['hamsuke.dead'] || S.flags['hamsuke.player'] || S.flags['hamsuke.fled']);
    const masterless = nearW && S.flags['hamsuke.gone'];
    const max = (key0 === 'katze' ? 4 : key0.startsWith('forest') ? 3 : 2) + (beaten ? 2 : masterless ? 1 : 0);
    if (near >= max) return;
    const rng = new RNG((Math.random() * 1e9) | 0);
    for (let tries = 0; tries < 6; tries++) {
      const a = rng.float(0, Math.PI * 2), d = rng.float(42, 68);
      let x = Math.floor(P.x + Math.sin(a) * d), z = Math.floor(P.z + Math.cos(a) * d);
      if (x < 4 || z < 4 || x > 1019 || z > 1019) continue;
      if (settlementAt(x, z, SPAWN_CLEAR)) continue;
      if (Math.hypot(x - PLACES.nazarick.x, z - PLACES.nazarick.z) < 80) continue; // sim/hunting.js skips the same ground
      if (!this.g.world.hasChunk(x >> 5, z >> 5)) continue;
      // on the ground (in a wood, under the trees, never up on their crowns)
      const at = this.g.world.groundNear(x, z), y = at?.y;
      if (!at || this.g.world.isWater(at.x, y - 1, at.z) || y > 70) continue;
      x = at.x; z = at.z;
      const key = this.regionKey(x, z);
      let members = this.rollGroup(key, rng);
      if (beaten) { members = members.map(([m, l]) => [m, l + 3]); if (members.length < 4) members.push([...members[members.length - 1]]); }
      this.addPack({ members, home: { x, y, z }, r: 14, wander: true, region: key, wild: true }); // (wild: shared with the other players of a co-op world, game/coopmon.js)
      return;
    }
  }
  addPack(o) {
    const pack = { id: 'p' + this.packSeq++, ents: [], state: 'wander', cool: 0, ...o };
    const shown = pack.members.slice(0, pack.show || 4); // a group shows four of its members, unless it says otherwise
    const models = shown.map(([mid]) => modelForMonster(mid)), w = this.g.world;
    // each on open floor joined to the group's own spot, with room for its body: never in a wall, a trunk or a bank
    // of earth (game/ways.js)
    const here = floorAt(w, pack.home), body = (m) => { const tall = m.userData.height || 1.8; return { tall, wide: Math.max(0.7, tall * 0.5) }; };
    if (here) pack.home = { ...pack.home, ...here };
    const cells = here ? openFloor(w, here, shown.length > 4 ? 9 : 7) : [];
    pack.tight = !!here && cells.filter((c) => c.d <= 6).length < 60; // (walls round about: a tunnel, a room, a crypt)
    const taken = this.packs.flatMap((p) => p.ents).filter((e) => e.stand && Math.abs(e.stand.x - pack.home.x) < 14 && Math.abs(e.stand.z - pack.home.z) < 14).map((e) => ({ x: e.stand.x, z: e.stand.z, wide: e.wide }));
    const spots = here ? takeSpots(w, cells, shown.map((_, i) => { const [ox, oz] = packSlot(shown.length, i); return { x: here.x + 0.5 + ox, z: here.z + 0.5 + oz, ...body(models[i]) }; }), taken) : [];
    shown.forEach(([mid, , named], i) => {
      const at = spots[i] || { x: pack.home.x + 0.5, y: pack.home.y, z: pack.home.z + 0.5 }, m = MONSTERS[mid];
      const ent = this.makeEnt('monster', models[i], at.x, at.y, at.z, { packId: pack.id, mid, speed: (m.move || 4) * 0.75 + (m.tags.includes('beast') ? 1.2 : 0), name: named || m.name, leader: i === 0, idx: i, stand: { ...at }, ...body(models[i]) });
      pack.ents.push(ent);
    });
    // where they amble to among walls: the open cells near home that they fit in
    if (pack.tight) pack.floor = cells.filter((c) => c.d <= Math.max(3, Math.min(pack.r || 3, 7)));
    this.packs.push(pack);
    return pack;
  }
  removePack(pack) { for (const e of pack.ents) this.remove(e); this.packs.splice(this.packs.indexOf(pack), 1); }
  // Persistent location guards (dungeons, lairs)
  syncLocations() {
    const S = this.g.S, P = this.g.player.body.pos, plan = this.g.world.plan;
    for (const [lid, L] of Object.entries(LOCATIONS)) {
      if (L.flagGone && S.flags[L.flagGone]) { this.dropLoc(lid); continue; }
      if (L.flagNeed && !S.flags[L.flagNeed]) { this.dropLoc(lid); continue; } // not there yet (the coffer's chains: sim/savior.js)
      if (lid === 'wiseking' && (S.flags['hamsuke.gone'] || S.flags['hamsuke.dead'] || S.flags['hamsuke.player'] || S.flags['hamsuke.fled'])) { this.dropLoc(lid); continue; }
      if (this.g.live?.run?.hideLoc === lid) { this.dropLoc(lid); continue; } // the event playing there has its own (game/live.js)
      if (S.lair?.id === lid) { this.dropLoc(lid); continue; } // your lair, or held against you: its own people are there (rpg/lair.js)
      const cl = S.cleared[lid];
      if (cl && (!L.respawn || S.t < cl + L.respawn * 86400)) { this.dropLoc(lid); continue; }
      const [mk, ak] = L.anchor.split('.');
      const a = plan.meta[mk]?.[ak];
      if (!a) continue;
      const d = Math.hypot(a.x - P.x, a.z - P.z);
      const have = this.packs.filter((p) => p.loc === lid);
      if (d > 110) { for (const p of have) this.removePack(p); continue; }
      const killed = S.locKilled[lid] || [], above = lid === 'hideout' && brainOnHill(S) ? L.groups.findIndex((x) => x.some(([m]) => m === 'brain')) : -1; // Brain is up on his hill just now (sim/mentorhomes.js)
      if (above >= 0) for (const p of have) if (p.gi === above && !p.inFight) this.removePack(p);
      // (a co-op world: a group another player beat here is gone from your game too)
      for (const p of have) if ((p.gis || [p.gi]).some((gi) => killed.includes(gi)) && !p.inFight) this.removePack(p);
      if (have.length) continue;
      const parts = [];
      L.groups.forEach((g, gi) => {
        if (killed.includes(gi) || gi === above) return;
        // someone of the story who died somewhere else, or joined your guild, is not at home any more
        if (groupGone(S, g)) return;
        let members = [];
        for (const [mid, n, lv] of g) for (let i = 0; i < n; i++) members.push([mid, lv || MONSTERS[mid].lvl]);
        // the world's difficulty (rpg/difficulty.js): the same each time this group stands here, and in every player's game
        members = DF.packSize(S, members, new RNG(hashStr(`${lid}:${gi}`)), plainMonster);
        parts.push([gi, members]);
      });
      // A place held as one (#365, the level-90 sites: sim/quests.js together): everyone still standing there is one
      // group at the guardian's ground, the guardian first, shown in full, and beaten in one fight. (Its groups are
      // still counted one by one in S.locKilled, so a save from before, with one of them beaten, keeps that.)
      const one = L.together && parts.length > 1;
      const list = one ? [[parts[0][0], [...parts].reverse().flatMap(([, m]) => m), parts.map(([gi]) => gi)]] : parts.map(([gi, m]) => [gi, m, null]);
      for (const [gi, members, gis] of list) {
        const t = one ? 1 : L.groups.length > 1 ? gi / (L.groups.length - 1) : 1;
        this.addPack({ members, home: this.locHome(L, a, t, gi), r: 4, wander: false, loc: lid, gi, ...(gis ? { gis, show: members.length } : {}), aggro: mk === 'wiseking' ? 14 : 9, ...(L.hostile === false ? { hostile: false } : {}) });
      }
    }
  }
  // Where a group of a place stands: spread along the way on foot from its mouth (L.entry) to its heart (a), t from 0
  // to 1. A place with no mouth of its own (the Goblin Camp) has its lesser groups round the heart instead.
  locHome(L, a, t, gi) {
    const w = this.g.world, heart = { x: a.x, y: a.y ?? w.groundNear(a.x, a.z)?.y ?? w.surfaceY(a.x, a.z), z: a.z };
    if (t >= 1) return heart;
    if (!L.entry) {
      const turn = (gi / (L.groups.length - 1)) * Math.PI * 2 + 0.6;
      return floorAt(w, { x: heart.x + Math.round(Math.sin(turn) * 6), y: heart.y, z: heart.z + Math.round(Math.cos(turn) * 6) }) || heart;
    }
    const way = this.locWay(L.entry, L.anchor);
    return way ? { ...way[Math.round((way.length - 1) * (0.35 + 0.65 * t))] } : heart;
  }
  // A member of a lair keeps to its open floor: the nearest cell of it to where they would be (p).
  lairFloor(n, p) {
    if (!n.lairAt) return p;
    const w = this.g.world, k = 'lair ' + n.lairAt;
    if (this.waysOf !== w) { this.waysOf = w; this.ways = new Map(); }
    if (!this.ways.has(k)) {
      const [m, a] = n.lairAt.split('.'), A = w.plan.meta[m]?.[a], at = A && floorAt(w, { x: A.x, y: A.y ?? w.surfaceY(A.x, A.z), z: A.z });
      this.ways.set(k, at ? openFloor(w, at, 34, 900) : []);
    }
    let best = null, bd = Infinity;
    for (const c of this.ways.get(k)) { const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < bd) { bd = d; best = c; } }
    return best ? { x: best.x, y: best.y, z: best.z, loose: p.loose } : p;
  }
  // The way on foot through a place, worked out once in a world.
  locWay(entry, anchor) {
    const w = this.g.world, at = (k) => { const [m, n] = k.split('.'), p = w.plan.meta[m]?.[n]; return p && { x: p.x, y: p.y ?? w.groundNear(p.x, p.z)?.y ?? w.surfaceY(p.x, p.z), z: p.z }; };
    if (this.waysOf !== w) { this.waysOf = w; this.ways = new Map(); }
    const k = entry + '>' + anchor;
    if (!this.ways.has(k)) { const e = at(entry), a = at(anchor); this.ways.set(k, (e && a && wayThrough(w, e, a)) || null); }
    return this.ways.get(k);
  }
  dropLoc(lid) { for (const p of this.packs.filter((q) => q.loc === lid)) this.removePack(p); }
  // The guild contracts you hold (sim/contracts.js): the groups of the stage you are on stand at its spot while you
  // are near (each a little apart from the next, out of earshot of each other's fight), and stay beaten once beaten; a
  // visit stage is done when you reach its spot. A contract given up, done or failed takes its groups with it.
  syncQuarry() {
    const g = this.g, w = g.world, P = g.player.body.pos, live = new Set();
    const seen = this.quarrySeen ||= new Set();
    if (g.city || g.tomb || g.S.abroad) return;
    for (const q of g.S.quests) {
      if (q.state !== 'active') continue;
      const quarry = questQuarry(q);
      if (!quarry?.mons || questReady(q, g.questCtx())) continue;
      const site = questGround(q, quarry, P.x, P.z, g.S.quests);
      if (!site?.mid || (site.night && !isNight(hourOf(g.S.t)))) continue;
      const d = Math.hypot(P.x - site.x, P.z - site.z);
      const key = [site.mid, site.x, site.z].join(':');
      if (d > 100) continue;
      live.add(key);
      const existing = this.packs.filter(p => p.quarry === key);
      if (existing.length) {
        seen.add(key);
        // Simultaneous arrivals converge on one owner as soon as the first avatars arrive.
        const local = existing.find(p => p.huntOwner && !p.inFight);
        if (local && existing.some(p => p.mirror && p.mirror < g.coop?.meKey)) this.removePack(local);
        continue;
      }
      if (!w.hasChunk(site.x >> 5, site.z >> 5)) continue;
      // No repeated contact after a kill or ownership handoff. A remaining objective
      // gets another group only once the player has stepped clear.
      if (d < 18 && seen.has(key)) continue;
      let at;
      for (let r = 0; r <= 6 && !at; r++) {
        for (let dx = -r; dx <= r && !at; dx++) for (let dz = -r; dz <= r; dz++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const a = w.groundNear(site.x + dx, site.z + dz, 0);
          if (a && !w.isWater(a.x, a.y - 1, a.z)) { at = a; break; }
        }
      }
      if (!at) continue;
      const n = q.kind === 'kill' ? Math.min(Math.max(site.count, 2), q.target.n - (q.progress || 0)) : site.count;
      const members = Array.from({ length: n }, () => [site.mid, MONSTERS[site.mid].lvl]);
      this.addPack({ members, home: at, r: 1, wander: true, wild: true, quarry: key, huntOwner: true, cool: d < 18 ? 15 : 0 });
      seen.add(key);
    }
    for (const key of seen) if (!live.has(key)) seen.delete(key);
    for (const p of [...this.packs]) if (p.huntOwner && !p.inFight && !live.has(p.quarry)) this.removePack(p);
  }

  syncContracts() {
    const S = this.g.S, P = this.g.player.body.pos, w = this.g.world, live = new Set();
    for (const q of S.quests) {
      if (q.state !== 'active' || q.kind !== 'hunt' || CT.finished(q)) continue;
      const st = CT.curStage(q);
      if (!st) continue;
      if (q.ask || q.tell) continue; // (something to settle first: game/hunter.js)
      if (st.visit) { const found = CT.visitAt(q, P.x, P.z); if (found) this.g.contractFound?.(q, found); continue; }
      const key = `${q.id}:${q.stage}`;
      if (Math.hypot(st.site.x - P.x, st.site.z - P.z) > 110) continue;
      st.groups.forEach((_, gi) => { if (!q.killed.includes(gi)) live.add(key + ':' + gi); });
      if (!w.hasChunk(st.site.x >> 5, st.site.z >> 5)) continue;
      st.groups.forEach((g, gi) => {
        if (q.killed.includes(gi) || this.packs.some((p) => p.contract === key && p.gi === gi)) return;
        for (let k = 0; k < 6; k++) {
          const spot = CT.groupSite(st, gi, k);
          const at = w.groundNear(spot.x, spot.z);
          if (!at || w.isWater(at.x, at.y - 1, at.z)) continue;
          const hx = at.x, hz = at.z, y = at.y;
          this.addPack({ members: CT.packMembers(q, g), home: { x: hx, y, z: hz }, r: 5, wander: false, contract: key, qid: q.id, gi, aggro: 9 });
          break;
        }
      });
    }
    for (const p of [...this.packs]) if (p.contract && !p.inFight && !live.has(p.contract + ':' + p.gi)) this.removePack(p);
  }
  // Clementine, out in the world before the night she goes to the Bareare shop (days 0 to 5): each day at one of the
  // dead places, the edge of the Katze Plains, the Sunken Crypt, or E-Rantel's cemetery (where she is each day is this
  // game's). She minds her own business: she fights only if you start it.
  syncStory() {
    const S = this.g.S, P = this.g.player.body.pos, f = S.flags, day = dayOf(S.t);
    const out = day <= 5 && !f['clementine.dead'] && !f['clementine.spared'] && !f['clementine.joined'] && !f['clementine.gone'];
    const want = out ? this.clemSpot(day) : null;
    const have = this.packs.find((p) => p.story === 'clementine');
    if (have && (!want || Math.hypot(have.home.x - want.x, have.home.z - want.z) > 6)) this.removePack(have);
    if (!want || this.packs.some((p) => p.story === 'clementine')) return;
    if (Math.hypot(want.x - P.x, want.z - P.z) > 100 || !this.g.world.hasChunk(want.x >> 5, want.z >> 5)) return;
    const y = this.g.world.groundNear(want.x, want.z)?.y ?? this.g.world.surfaceY(want.x, want.z);
    if (y == null) return;
    this.addPack({ members: [['clementine', MONSTERS.clementine.lvl]], home: { x: want.x, y, z: want.z }, r: 8, wander: true, story: 'clementine', hostile: false });
  }
  clemSpot(day) {
    const c = this.g.world.plan.meta.cemetery?.center;
    const spots = [{ x: 806, z: 884 }, { x: 897, z: 892 }, c ? { x: c.x, z: c.z } : { x: 660, z: 684 }];
    return spots[(day * 7 + 3) % 3];
  }
  // Who hears a fight with this group, if it started where you stand now: join (kin, nearest first, with how
  // far each is) and flee (everyone else in earshot who isn't already coming for you). A group with a boss in
  // it does neither.
  whoHears(pack) {
    const P = this.g.player.body.pos, join = [], flee = [];
    for (const q of this.packs) {
      if (q === pack || !q.ents.length || q.mirror) continue; // (another player's group is theirs: game/coopmon.js)
      const qp = q.ents[0].body.pos, d = Math.hypot(qp.x - P.x, qp.z - P.z);
      if (d > EARSHOT || Math.abs(qp.y - P.y) > 8) continue;
      if (d > EARSHOT / 2 && !this.clearSight(qp, P)) continue; // muffled
      if (q.members.some(([m]) => MONSTERS[m].tags.includes('boss'))) continue;
      if (q.hostile !== false && kin(pack.members, q.members)) join.push({ pack: q, d });
      else if (q.state !== 'chase') flee.push(q);
    }
    join.sort((a, b) => a.d - b.d);
    return { join, flee };
  }
  // A group keeping clear of a fight runs from the spot for t seconds, then goes home. It does not notice you
  // until it has settled.
  scare(pack, from, t = 8) { pack.state = 'flee'; pack.fleeFrom = { x: from.x, z: from.z }; pack.fleeT = t; pack.cool = Math.max(pack.cool, t + 4); pack.notice = 0; }
  // How far it got while the fight went on (the world stands still during a battle): up to m paces further off,
  // onto open ground.
  fleeAhead(pack, m = 12) {
    const w = this.g.world;
    for (const e of pack.ents) {
      const p = e.body.pos, fx = p.x - pack.fleeFrom.x, fz = p.z - pack.fleeFrom.z, fl = Math.hypot(fx, fz) || 1;
      for (let k = m; k >= 2; k -= 2) {
        const x = p.x + fx / fl * k, z = p.z + fz / fl * k, y = this.groundY(Math.floor(x), Math.floor(z), p.y);
        if (y == null || Math.abs(y - p.y) > 6 || w.isWater(Math.floor(x), y - 1, Math.floor(z))) continue;
        p.x = x; p.z = z; p.y = y; e.yaw = Math.atan2(fx, fz); break;
      }
    }
  }

  // A group that has not noticed you and has not just fought you: walking into it, or choosing Attack, is a surprise.
  // One that has half-noticed you and turned to look is not caught unaware.
  unaware(pack) { return pack.state === 'wander' && pack.cool <= 0 && (pack.notice || 0) < 0.5; }
  // Whether someone who is not looking for you has not seen you either: you are behind them (more than a quarter
  // turn from where they face), not running, and they are not a guard who has half-noticed you. Coming up on
  // someone like this (game.interact) lets you pick their pocket or strike before they know you are there.
  unseenBy(e, P) {
    if (!e || e.kind !== 'npc' || e.state === 'sleep' || e.talking || e.flee || (e.notice || 0) >= 0.5) return false;
    if ((this.pSpeed || 0) > RUN) return false;
    const p = e.body.pos, dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz);
    return d > 0.05 && (dx * Math.sin(e.yaw) + dz * Math.cos(e.yaw)) / d < -0.2;
  }
  // Whether e sees a crime you commit at P. Quiet crimes (theft, trespass, a killing in someone's sleep) take a
  // few seconds, and are noticed the way you are (sim/senses.js): someone facing you close by almost surely sees,
  // someone with their back to you, or in the dark, or watching a stealthy thief, may well not. Violence is loud:
  // anyone who could see it does.
  seesCrime(e, P, range, loud) { return Math.random() < this.crimeSeenChance(e, P, range, loud); }
  crimeSeenChance(e, P, range, loud) {
    if (loud) return 1;
    const p = e.body.pos, dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz);
    const fwd = d > 0.01 ? (dx * Math.sin(e.yaw) + dz * Math.cos(e.yaw)) / d : 1;
    const rate = senseRate({ d, range, fwd, sees: true, ...this.senseCtx(), move: 1 }) * (this.g.stealthMul?.() || 1);
    return 1 - Math.exp(-rate * CRIME_SECONDS);
  }
  // How far a group's senses reach: shorter at night, and shorter still for a stealthy character.
  aggroOf(pack, stl = this.g.stealthMul?.() || 1) {
    const S=this.g.S, player=S.player;
    // Only unscripted local packs rely on this player's presence to detect them.
    if (pack.wild && !S.coop && player?.suppression) {
      const level=totalLevel(player);
      const apparent=visibleLevel(level,player,null,S.t);
      stl*=1-.35*(1-apparent/Math.max(1,level));
    }
    return (pack.aggro || (isNight(hourOf(S.t)) ? 10 : 13)) * stl;
  }
  // What you are like to notice right now: how fast you move, the dark, your light, the rain (sim/senses.js).
  senseCtx() {
    const g = this.g, S = g.S;
    return {
      move: this.pSpeed || 0, night: isNight(hourOf(S.t)), rain: (g.weather?.rain || 0) > 0.15 && !g.interior?.(),
      lit: (S.lantern && S.inv.some((x) => x.id === 'lantern')) || (S.lightUntil || 0) > S.t, // a light gives you away in the dark
    };
  }
  // How one creature or person e is noticing you, per second (sim/senses.js), with its sight line rechecked
  // four times a second.
  senseOf(e, P, range, dt, ctx, kind = {}) {
    const p = e.body.pos, dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz);
    if (d > range || Math.abs(P.y - p.y) > 6) return 0;
    e.sightT = (e.sightT || 0) - dt;
    if (e.sightT <= 0) { e.sightT = 0.25; e.sees = d < 2 || this.clearSight(p, P); }
    const fwd = d > 0.01 ? (dx * Math.sin(e.yaw) + dz * Math.cos(e.yaw)) / d : 1;
    return senseRate({ d, range, fwd, sees: e.sees, ...ctx, ...kind });
  }
  // How fast a group is noticing you: the best of its members'. The undead, demons and beasts see in the dark;
  // beasts hear and smell better.
  noticeRate(pack, P, aggro, dt, ctx = this.senseCtx()) {
    let best = 0;
    const k = DF.noticeK(this.g.S); // the world's difficulty: monsters quicker or slower to notice you
    for (const e of pack.ents) {
      const tags = MONSTERS[e.mid]?.tags || [];
      best = Math.max(best, this.senseOf(e, P, aggro, dt, ctx, { darkSight: tags.includes('undead') || tags.includes('demon') || tags.includes('beast'), keenEars: tags.includes('beast') }));
    }
    return best * k;
  }
  // Guards looking for you while you are wanted where you are (a bounty, or a monster seen in town): each one
  // notices you the way a monster group does, out to 14 paces, and game.guardCheck sends them for you once one
  // has. Asleep, busy talking, or for a while after you got away from them, they are not looking.
  watchGuards(dt, P) {
    const g = this.g, S = g.S;
    if (g.mode === 'dialogue' || g.ui.modalOpen?.()) return; // time stands still while you talk
    const w = g.mode === 'explore' ? g.wantedHere?.() : null;
    const off = !w || (g.guardCool && S.t < g.guardCool);
    const ctx = off ? null : this.senseCtx();
    for (const e of this.list) {
      if (e.kind !== 'npc' || !GUARD_ROLES.has(S.npcs[e.npcId]?.role)) continue;
      const rate = off || e.state === 'sleep' || e.talking ? 0 : this.senseOf(e, P, GUARD_RANGE, dt, ctx) * (g.stealthMul?.() || 1);
      const was = e.notice || 0;
      e.notice = rate > 0 ? Math.min(1, was + dt * rate) : Math.max(0, was - dt * 0.3);
      e.noticeRate = rate;
      if (was < 1 && e.notice >= 1) { g.sfx?.('alert'); g.guardCheck?.(); }
    }
  }
  // A crime seen, and the cry raised ("Thief!", "Murder!"): guards who saw it (or were the victim) know you at
  // once; any other guard within earshot turns to look and is half way to noticing you. game.crime calls it.
  raiseCry(P, saw) {
    const S = this.g.S;
    for (const e of this.list) {
      if (e.kind !== 'npc' || !GUARD_ROLES.has(S.npcs[e.npcId]?.role) || e.state === 'sleep') continue;
      const p = e.body.pos, d = Math.hypot(p.x - P.x, p.z - P.z);
      if (saw.has(e)) e.notice = 1;
      else if (d < 24 && Math.abs(p.y - P.y) < 8) { e.notice = Math.max(e.notice || 0, 0.6); e.yaw = Math.atan2(P.x - p.x, P.z - p.z); e.sightT = 0; }
    }
  }
  // Nothing solid between a monster's eyes and you.
  clearSight(a, P) {
    const w = this.g.world, ax = a.x, ay = a.y + 1.5, az = a.z, bx = P.x, by = P.y + 1.3, bz = P.z;
    const d = Math.hypot(bx - ax, by - ay, bz - az), n = Math.ceil(d / 0.4);
    for (let i = 1; i < n; i++) {
      const t = i / n, b = w.getBlock(Math.floor(ax + (bx - ax) * t), Math.floor(ay + (by - ay) * t), Math.floor(az + (bz - az) * t));
      if (b && isOpaque(b)) return false;
    }
    return true;
  }
  updatePack(pack, dt, P) {
    if (pack.mirror) { this.g.coop?.mon?.drive(pack, dt, P); return; } // another player's group (game/coopmon.js): their game moves it
    const lead = pack.ents[0];
    if (!lead) return;
    const lp = lead.body.pos;
    const dMe = Math.hypot(lp.x - P.x, lp.z - P.z);
    // (a co-op world: a wild group goes for whichever player is nearest and free, game/coopmon.js; T is null when
    // that is you, and all of what follows is as in solo)
    const T = this.g.coop?.mon?.target(pack, P, dMe) || null, me = P;
    if (T) P = T.pos;
    const d = Math.hypot(lp.x - P.x, lp.z - P.z);
    pack.cool = Math.max(0, pack.cool - dt);
    const hostile = pack.hostile !== false;
    // on a bone horse the undead take you for one of their own until you are almost on top of them (rpg/horses.js unseen)
    // (and on a sun steed they do not come at you at all: shuns)
    const ridden = !T && this.g.riding ? HORSES[this.g.S.horse?.kind] : null, kin = ridden?.unseen || ridden?.shuns, dead = kin && pack.members.every(([m]) => MONSTERS[m]?.tags?.includes(kin));
    const aggro = (T ? this.aggroOf(pack, T.stl) : this.aggroOf(pack)) * (dead ? (ridden.shuns ? 0 : 0.3) : 1);
    if (!pack.loc && !pack.raid && !pack.riot && !pack.lone && dMe > PACK_DROP) { if (!this.g.coop?.mon?.handOff(pack)) this.removePack(pack); return; } // raiders on your land do not give up (game.js landRaidCheck); robbers who stopped a wagon are its to clear (game/lonewagon.js); (co-op: handed to another player near it)
    // Just after a save is loaded, a group that is upon you (a fight's own autosave stands you right beside them)
    // gives you what getting away from them would: they go back to their places, walking into them starts nothing
    // for a while, and they only start looking for you again once you have had time to get clear.
    const L = this.g.loadedAt;
    if (L && pack.loadSeen !== L) {
      pack.loadSeen = L;
      if (hostile && performance.now() - L < LOAD_WINDOW && d < aggro + 6) {
        pack.cool = Math.max(pack.cool, LOAD_GRACE); pack.state = 'return'; pack.notice = 0;
        this.g.loadGraceNote?.();
      }
    }
    // Noticing you takes a moment (the notice meter over them shows it: game/noticeview.js). How fast depends on
    // what they can see and hear of you (noticeRate): up close, in front of them and running, about half a
    // second; at the edge of their senses, a few seconds; walking up behind them, or keeping a wall between you,
    // far longer. Stealth (thieves, goblins...) shrinks how far their senses reach and slows them too. Once
    // they half-notice you they stop and turn to look, and then they see you much sooner.
    const near = hostile && pack.cool <= 0 && aggro > 0 && d < aggro + 3 && Math.abs(lp.y - P.y) < 6 && (T ? T.ok : this.g.mode === 'explore' && !this.g.safeTime);
    if (pack.state !== 'chase') {
      const rate = near ? (T ? this.noticeRate(pack, P, aggro, dt, T.ctx) * T.stl : this.noticeRate(pack, P, aggro, dt) * (this.g.stealthMul?.() || 1)) : 0;
      const was = pack.notice || 0;
      pack.notice = rate > 0 ? was + dt * rate : Math.max(0, was - dt * 0.3);
      pack.noticeRate = rate;
      if (was < 0.5 && pack.notice >= 0.5 && pack.state === 'wander' && !T) this.g.sfx?.('suspect');
      if (pack.notice >= 1) { pack.state = 'chase'; pack.notice = 0; pack.spotted = performance.now(); if (!T) this.g.sfx?.('alert'); }
    }
    if (pack.state === 'chase' && (d > aggro * 2.2 || pack.cool > 0)) pack.state = 'return';
    if (pack.state === 'flee' && (pack.fleeT -= dt) <= 0) pack.state = 'return';
    // Walking into them starts the fight too. If they had not noticed you, you caught them unaware and your side
    // moves first. (Not in the first 3 seconds after you fled them, or fleeing could never work.)
    if (hostile && pack.cool <= 9 && pack.state !== 'chase' && this.g.mode === 'explore' &&
      pack.ents.some((e) => Math.hypot(me.x - e.body.pos.x, me.z - e.body.pos.z) < 1.2 && Math.abs(me.y - e.body.pos.y) < 2.5)) {
      this.g.engagePack(pack, { surprise: this.unaware(pack) });
      return;
    }
    // held where they stand (robbers in front of a wagon, game/lonewagon.js): someone else moves them, unless they
    // come for you
    if (pack.held && pack.state !== 'chase') return;
    pack.ents.forEach((e, i) => {
      const p = e.body.pos;
      let tx, tz, sp;
      if (pack.state === 'chase') { tx = P.x + (i ? Math.sin(i * 2.1) * 1.2 : 0); tz = P.z + (i ? Math.cos(i * 2.1) * 1.2 : 0); sp = e.speed; }
      else if (pack.state === 'flee') { const fx = p.x - pack.fleeFrom.x, fz = p.z - pack.fleeFrom.z, fl = Math.hypot(fx, fz) || 1; tx = p.x + fx / fl * 4; tz = p.z + fz / fl * 4; sp = e.speed; }
      else if (pack.state === 'return') {
        const [ox, oz] = packSlot(pack.ents.length, i), to = e.stand;
        tx = to?.x ?? pack.home.x + 0.5 + ox; tz = to?.z ?? pack.home.z + 0.5 + oz; sp = e.speed * 0.7;
        if (Math.hypot(tx - p.x, tz - p.z) < 1) pack.state = 'wander';
      } else if (pack.notice >= 0.5) { // something is out there: stop and look toward it
        moveBody(this.g.world, e.body, { x: 0, z: 0 }, dt, {});
        e.yaw = this.lerpYaw(e.yaw, Math.atan2(P.x - p.x, P.z - p.z), dt * 3);
        e.state = 'idle'; e.wtgt = null;
        return;
      } else {
        // amble to a spot near home, then stand there a few seconds looking the way it walked
        e.wt = (e.wt || 0) - dt;
        if (e.wt <= 0) {
          e.wt = 3 + Math.random() * 6;
          const r = pack.wander ? pack.r : 2;
          const c = pack.floor?.length && pack.floor[(Math.random() * pack.floor.length) | 0];
          e.wtgt = Math.random() < 0.4 ? null : c ? (squeeze(this.g.world, c, e.tall, e.wide) ? null : { x: c.x + 0.5, z: c.z + 0.5 }) : { x: pack.home.x + (Math.random() * 2 - 1) * r, z: pack.home.z + (Math.random() * 2 - 1) * r };
        }
        if (!e.wtgt) { moveBody(this.g.world, e.body, { x: 0, z: 0 }, dt, {}); e.state = 'idle'; return; }
        tx = e.wtgt.x; tz = e.wtgt.z; sp = e.speed * 0.35;
      }
      // among walls they come round the corners after you, and home again, instead of walking into the rock
      if (pack.tight && (pack.state === 'chase' || pack.state === 'return')) { const by = this.roundWalls(e, tx, pack.state === 'chase' ? P.y : e.stand?.y ?? p.y, tz, dt); if (by) { tx = by.x; tz = by.z; } }
      const dx = tx - p.x, dz = tz - p.z, dd = Math.hypot(dx, dz);
      if (dd < 0.5) { moveBody(this.g.world, e.body, { x: 0, z: 0 }, dt, {}); e.state = 'idle'; if (pack.state === 'wander') e.wtgt = null; return; }
      const blocked = Math.hypot(e.body.vel.x, e.body.vel.z) < 0.2 && e.body.onGround;
      moveBody(this.g.world, e.body, { x: (dx / dd) * sp, z: (dz / dd) * sp }, dt, { jump: blocked && Math.random() < dt * 6, swimUp: e.body.inWater });
      e.yaw = this.lerpYaw(e.yaw, Math.atan2(dx, dz), dt * 8);
      e.state = sp > 3 ? 'run' : 'walk';
      if (pack.state === 'chase' && Math.hypot(P.x - p.x, P.z - p.z) < 1.5 && Math.abs(P.y - p.y) < 2.5) { if (T) this.g.coop.mon.reach(pack, T.key); else this.g.engagePack(pack); }
    });
  }

  // The next point on the way on foot to (x, y, z) for something among walls, or null when it can go straight there.
  // Worked out again every second or so.
  roundWalls(e, x, y, z, dt) {
    const p = e.body.pos;
    e.wayT = (e.wayT || 0) - dt;
    if (e.wayT <= 0 && this.pathBudget > 0) {
      e.wayT = 0.8 + (e.idx || 0) * 0.1;
      e.way = null; e.wi = 1;
      if (!this.clearSight(p, { x, y, z })) { this.pathBudget--; const w = findPath(this.g.world, p.x, p.y, p.z, x, y, z, 900); if (w?.length > 1) e.way = w; }
    }
    while (e.way && e.wi < e.way.length && Math.hypot(e.way[e.wi].x - p.x, e.way[e.wi].z - p.z) < 0.45) e.wi++;
    return e.way?.[e.wi] || null;
  }

  // ------------------------------------------------------------------ frame update
  update(dt) {
    const P = this.g.player.body.pos;
    this.syncT -= dt;
    this.pathBudget = 2;
    if (this.syncT <= 0) {
      this.syncT = 0.6;
      this.syncNPCs(); this.syncCompanions(); this.syncHorses(); this.syncCoaches(); this.syncClerks();
      if (!this.g.city) { // a foreign city has no lairs, and its roads are patrolled
        this.syncLocations();
        this.syncContracts();
        this.syncQuarry();
        this.syncStory();
        this.spawnT -= 0.6;
        if (this.spawnT <= 0) { this.spawnT = 4; if (this.g.S.settings.encounters !== false) this.spawnWild(); }
      }
    }
    this.spawnQueued();
    if (this.g.tomb) (this.trail ||= new Trail()).add(P); else this.trail = null; // (followUnder)
    if (this.comp.size && !this.g.interior()) this.outP = { x: P.x, z: P.z }; // where you last stood outdoors (updateCompanion: who waits outside)
    for (const e of this.list) {
      const dist = Math.hypot(e.body.pos.x - P.x, e.body.pos.z - P.z);
      if (e.kind === 'npc') {
        if (this.g.coop?.npcMotion?.follow(e,dt)) continue;
        if (e.npcId === TT_ID && this.g.ttNight?.own(e, dt)) continue; // on her perch, or in her scene (game/ttnight.js)
        const p=e.body.pos, x=p.x, z=p.z;
        if (dist < 64 || !e.arrived) this.updateNPC(e, dt, P);
        if (!e.lying && e.arrived && !e.path && !e.talking && dist < 40) moveBody(this.g.world, e.body, { x: 0, z: 0 }, dt, {});
        // Fleeing and residual velocity can bypass the pathfinder.
        if (!this.g.city && !this.g.tomb && carneWell(p.x,p.z)) {
          p.x=x;
          p.z=carneWell(x,z) ? PLACES.carne.z+3.5 : z;
          p.y=PLACES.carne.base+1;
          e.body.vel.x=e.body.vel.y=e.body.vel.z=0;
          e.path=null;
          e.needPath=true;
        }
      }
      else if (e.kind === 'comp') this.updateCompanion(e, dt, P);
      else if (e.kind === 'horse') { if (e.own || dist < 60) this.updateHorse(e, dt, P); }
      else if (e.kind === 'scene' && e.update) e.update(e, dt);
    }
    this.separate(dt, P);
    // how fast the player is really moving (walking is quieter than running), smoothed over a few frames; a jump
    // of more than 2 paces in one frame is a teleport or a journey, not footsteps
    const step = this.prevP ? Math.hypot(P.x - this.prevP.x, P.z - this.prevP.z) : 0;
    const ps = step > 2 ? 0 : step / Math.max(dt, 1e-3);
    this.prevP = { x: P.x, z: P.z };
    this.pSpeed = (this.pSpeed || 0) * 0.8 + Math.min(ps, 20) * 0.2;
    for (const pack of [...this.packs]) this.updatePack(pack, dt, P);
    this.watchGuards(dt, P);
    if (this.g.mode === 'battle') return; // a pack caught the player just now: startBattle has hidden who fights
    // what is drawn, and how (render/quality.js): on the Fast setting the far are drawn as one merged body each
    // (render/lod.js) and stop moving their limbs sooner; nothing out of sight has its matrices worked out at all
    const Q = profileOf(this.g.settings);
    lodBudget(2);
    const V = this.g.cine?.eye || P; // in a cutscene, near and far are from where the camera is
    for (const e of this.list) {
      if (e.model.userData.solutionDress !== undefined) this.syncSolution(e);
      const dist = Math.hypot(e.body.pos.x - V.x, e.body.pos.z - V.z), m = e.model;
      // of your party in the Tomb: before the throne you stand alone (thronescene.js), and whoever the camera has been
      // pressed up against is not drawn, for the walls bring it close
      const apart = e.kind === 'comp' && this.g.tomb && (this.g.mode === 'cutscene' || (this.g.mode !== 'battle' && this.underLens(e)));
      const show = dist < Q.drawPeople && !e.battleHidden && !e.sceneHidden && !e.unseen && !apart;
      m.visible = show; m.matrixWorldAutoUpdate = show;
      if (!show) { this.clearHunt(e); continue; }
      m.position.set(e.body.pos.x, e.body.pos.y, e.body.pos.z);
      m.rotation.y = e.yaw;
      if(e.npcId==='rimuru') this.drawHunt(e,dt,dist<Q.animPeople);
      if (m.userData.shadow) m.userData.shadow.visible = dist < Q.shadows;
      const far = setFar(m, dist > Q.lod && e.kind !== 'comp' && (dist > Q.lod2 ? 2 : true));
      if (!far && dist < Q.animPeople) { animate(m, dt, e.doze && e.state === 'sleep' ? 'doze' : e.state, e.pace || 1); fitGel(this.g.world, m, e.body.pos, dt); }
    }
  }

  // Closest thing to interact with.
  nearestTalkable(P, yaw) {
    let best = null, bs = 1e9;
    for (const e of this.list) {
      if ((!e.talkable && e.kind !== 'monster') || e.unseen) continue; // (unseen: somebody you are still to meet, cine/scenes/hunter.js)
      // something long (a coach and its team) is reached from anywhere along it: measured from its middle (e.reachMid ahead of its origin; not e.mid, which is a monster's id)
      const m = e.reachMid || 0;
      const dx = e.body.pos.x + (m && Math.sin(e.yaw) * m) - P.x, dz = e.body.pos.z + (m && Math.cos(e.yaw) * m) - P.z, d = Math.hypot(dx, dz);
      if (d > (e.reach || 3) || Math.abs(e.body.pos.y - P.y) > 2.2) continue;
      const facing = (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / (d || 1);
      // one of your own party, at your heels wherever you go: only when you turn to them, and after anyone (or
      // anything) else in front of you, so they never stand between you and a door, a chest or a fight
      const comp = e.kind === 'comp';
      if (comp ? facing < 0.7 || d > 2.4 : !(facing > 0.2 || d < 1.6)) continue;
      const s = d - facing * 1.2 + (comp ? 1.5 : 0);
      if (s < bs) { bs = s; best = e; }
    }
    return best;
  }
  witnesses(x, y, z, r = 12, exclude) {
    const out = [];
    for (const e of this.list) {
      if (e.kind !== 'npc' || e.state === 'sleep' || e.npcId === exclude || e.unseen) continue;
      const d = Math.hypot(e.body.pos.x - x, e.body.pos.z - z);
      if (d > r || Math.abs(e.body.pos.y - y) > 4) continue;
      const hit = this.g.world.raycast(e.body.pos.x, e.body.pos.y + 1.5, e.body.pos.z, (x - e.body.pos.x) / d, (y + 1 - e.body.pos.y - 1.5) / d, (z - e.body.pos.z) / d, d - 0.5);
      if (!hit) out.push(e);
    }
    return out;
  }
}
void clamp;
