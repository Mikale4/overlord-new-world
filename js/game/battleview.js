import { setRevealed } from "../render/entoma.js";
// Presents a Battle in the voxel world. The rules are turn-based; the presentation never stands still:
// units hold a breathing combat stance and keep their eyes on the enemy, moves are one smooth run, blows
// lunge in and land with an impact freeze, sparks and camera shake, spells gather and fly, the camera
// frames whoever is acting, and the controls answer immediately (hover previews, click-to-engage, hotkeys).
import { THREE } from '../render/renderer.js';
import { ELEMENTS } from '../data/wyrm.js';
import { dragonOf } from '../rpg/wyrmform.js';
import { humanoid, animate, playAction, chantKind, attackAnim, flash, setGlow, setFaded, disposeModel, presetModel, BREW_COL } from '../render/models.js';
import { VFX, ELEM } from '../render/vfx.js';
import { warpShape, warpOutFx, warpInFx, warpStreakFx, WARP_OUT, WARP_GAP, WARP_IN } from '../render/warp.js';
import { ABILITIES, STATUS_HELP, abilityFacts, abilityLines } from '../data/abilities.js';
import { abBody } from '../ui/abtext.js';
import { EL } from '../data/spellooks.js';
import { CHARGE } from '../data/spiritualist.js';
import { cardName } from '../data/trick.js';
import { ITEMS, flaskHurts, flaskDamage } from '../data/items.js';
import { CLASSES } from '../data/classes.js';
import { className, heianForm } from '../rpg/character.js';
import { STATUS_NAMES, cheb, sideOf, RAMP } from '../rpg/combat.js';
import { TRAITS, CLASS_STYLE } from '../rpg/traits.js';
import { lookForChar, modelForNPC, modelForMonster, modelForChar, sukunaModel } from './entities.js';
import { riseUp } from './shadowcalls.js';
import { el, esc } from '../ui/dom.js';
import { icon, abilityIcon } from '../ui/icons.js';
import { AB_ROLES, abRole } from '../ui/abroles.js';
import { BELL, boutRounds } from '../rpg/arena.js';
import { SKIP_PULSE_MS } from './cooppvp.js';
import { newCrowd, crowdHear, moodOf } from '../rpg/crowd.js';
import { BattleCine } from './battlecine.js';
import { Spectacle } from './spectacle.js';
import { WonderDomain } from './domain.js';
import { Expansion } from './jujutsuDomain.js';
import { PurgatoryDomain } from './purgatory.js';
import { setEclipse, eclipseBurst, stepEclipse } from '../render/eclipse.js';
import { BattleTalk, isBout } from './battletalk.js';
import { hashStr } from '../core/math.js';
import { isGun, LONG_GUNS, NEW_GUNS } from '../data/guns.js';
import { shotOf, take, mouth, fire } from '../render/shots.js';
import { held, flung } from '../cine/techniques.js';
import { ClashView } from './clashview.js';
import { domainOf, domainName, clashPct, WAY_NAMES, TELL, STAND_ODDS } from '../rpg/clash.js';
import { SIGNS } from '../data/domains.js';
import { easyShare } from '../sim/jujutsu.js';
import { atReach } from '../data/reach.js';

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const CAT_SHORT = { attack: 'Attacks', heal: 'Healing', support: 'Support', control: 'Hexes', summon: 'Summons', utility: 'Utility' };
const CAT_IC = { fav: 'star', all: 'grid', attack: 'sword', heal: 'heart', support: 'shield', control: 'hex', summon: 'skull', utility: 'spark' };
const C = (r, g, b) => new THREE.Color(r, g, b);
const COL = {
  base: null, move: C(0.22, 0.52, 1.0), path: C(1, 0.86, 0.4), dest: C(1, 0.95, 0.6), target: C(0.95, 0.25, 0.18),
  hot: C(1, 0.45, 0.2), area: C(1, 0.62, 0.15), heal: C(0.3, 0.9, 0.45), danger: C(0.85, 0.1, 0.45), cur: C(1, 0.82, 0.35),
  exit: C(0.95, 0.78, 0.2),
};
const GOOD = new Set(['haste', 'regen', 'atk_up', 'def_up', 'mdef_up', 'eva_up', 'acc_up', 'shield', 'hidden', 'guarded', 'fortress', 'rage', 'dragon', 'bless', 'flameblade', 'defend', 'guard', 'overwatch', 'empower', 'sheathed', 'casting', 'praying', 'chanting', 'grace', 'intercede', 'choir', 'mindward', 'eclipse', 'mist', 'wears', 'infinity', 'amplify', 'infghost', 'infdry', 'inflent', 'infhang', 'infwide', 'inflock', 'infall', 'infturn', 'wland', 'wgarden', 'masked', 'decoy', 'brolly', 'herring', 'res_poison', 'res_burn', 'res_bleed', 'wideawake', 'elude']);
const stName = (s) => (STATUS_NAMES[s.id] || s.id) + (s.card ? `: ${s.card}` : ''); // (a card of Trap Trick's, held in her Wonderland: which)
const STATUS_ICON = { stun: 'spark', sleep: 'moonSmall', frozen: 'snow', burn: 'flame', poison: 'venom', bleed: 'drop', fester: 'heartCrack', rot: 'heartX', feudwound: 'heartX', wears: 'eye',
  charm: 'heart', blind: 'eyeOff', silence: 'mute', taunt: 'chat', wslow: 'hourglass', sunweak: 'sun', atk_down: 'down', def_down: 'down', atk_up: 'up', def_up: 'up', mdef_up: 'up', eva_up: 'run', acc_up: 'target', wet: 'drop', root: 'leaf', fear: 'skull', hidden: 'eye', guard: 'guard', defend: 'shield', overwatch: 'eye', shield: 'shield', bless: 'sun', haste: 'fast', slow: 'hourglass', mark: 'target', rage: 'flame', dragon: 'wing', regen: 'heart', fortress: 'castle', empower: 'star', sheathed: 'sword', praying: 'sun', chanting: 'note', grace: 'heart', intercede: 'guard', choir: 'note', eclipse: 'skull', deathclock: 'hourglass', mist: 'drop', mdef_down: 'down', dented: 'shield', dimlock: 'hourglass', infinity: 'infinity', infdown: 'hourglass', amplify: 'shield', infghost: 'run', infaway: 'hourglass', infdry: 'drop', inflent: 'infinity', infhang: 'hourglass', infwide: 'infinity', infpin: 'target', infroad: 'down', inflock: 'infinity', infall: 'infinity', infturn: 'spark', wgarden: 'star', res_poison: 'venom', res_burn: 'flame', res_bleed: 'drop', wideawake: 'eye', elude: 'run' };
// what the card of Trap Trick's someone holds in her Wonderland does (rpg/trickery.js tkAllyCard)
const HELD_SAYS = { S: 'Cuts the foe with each attack of their weapon that lands.', C: 'Strikes the foe with each attack of their weapon that lands, and knocks it back a cell.', H: 'Heals them with each attack of their weapon that lands.', D: 'Puts a barrier round them with each attack of their weapon that lands.', J: 'With each attack of their weapon that lands, heals them if they are below half HP, and cuts the foe if they are not.' };
const REACT = { zoc: 'Free strike from', overwatch: 'Overwatch shot from', ward: 'Stopped at the halberd of' }; // what a walk would meet (combat.js pathThreats)
const rnd = (a, b) => a + Math.random() * (b - a);
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const angLerp = (a, b, k) => { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * k; };
const SPEEDS = [1, 1.5, 2, 3, 4];
// A fight of yours offers to skip to its end (Auto fights the rest out at once) only once it is plainly going nowhere:
// still going after scores of rounds, dragged out or with neither side able to kill the other (the owner: "skip
// should only be used after scores of rounds"). A skip gives up on a stand-off, and the fight is watched again, once
// STANDOFF rounds go by with neither side losing ground (skipProgress), or SKIP_CAP rounds in all.
const SKIP_AFTER = 30, STANDOFF = 60, SKIP_CAP = 600;
// events that start something new, so an area blow's side-by-side reactions stop before them
const VOLLEY_END = new Set(['act', 'move', 'teleport', 'summon', 'arrive', 'end']);
// how far into each melee swing (0..1 of the animation) the weapon meets the target
const SWING_HIT = { attack: 0.55, slash: 0.55, thrust: 0.5, smash: 0.58, punch: 0.25 };

export class BattleView {
  constructor(game) {
    this.g = game;
    this.root = document.getElementById('battle-ui');
    this.labels = document.getElementById('labels');
    this.models = new Map();
    this.floaters = [];
    this.mode = null;
    this.speed = 1;
    this.auto = false;
    this.showLog = window.innerWidth > 900;
    this.cine = new BattleCine(this); // clutch moments, shot up close (game/battlecine.js)
    this.wonder = new WonderDomain(this); this.purge = new PurgatoryDomain(this); this.worlds = {purgatory:this.purge,void:new Expansion(this,"void"),shrine:new Expansion(this,"shrine")}; this.domain = this.wonder; this.lift = 0; // a fight taken to a world of its own (game/domain.js, game/purgatory.js); domain: the one it is in, or was last
  }
  get r() { return this.g.r; }
  // Yours to command: a unit under orders (not on its own judgement) that, in a co-op battle (game/coopbattle.js), is
  // one of your own player's; everyone else's is moved by their player's game.
  mine(u) { return !!u?.controlled && (!this.b?.shared || u.owner === this.g.coop?.meKey); }
  get touch() { return this.g.input.touch; }
  wpos(x, z) { const G = this.b.grid; x = Math.max(0, Math.min(G.w - 1, x | 0)); z = Math.max(0, Math.min(G.h - 1, z | 0)); const i = z * G.w + x; return new THREE.Vector3(G.ox + x + 0.5, (G.floor ? G.floor[i] : G.height[i]) + (this.lift || 0), G.oz + z + 0.5); }
  unit(uid) { return this.b.units.find((v) => v.uid === uid); }
  chest(m) { return m.position.clone().setY(m.position.y + (m.userData.height || 1.8) * 0.58); }
  // play a sound, panned to where the model or point is on screen
  sfx(name, o = {}, at) {
    const s = this.g.sound;
    if (!s?.ctx) return;
    const p = at?.isVector3 ? at : at?.position;
    if (p) { const v = p.clone().project(this.r.camera); o.pan = Math.max(-0.8, Math.min(0.8, v.x * 0.7)); }
    s.play(name, o);
  }

  // ------------------------------------------------------------------ battle clock
  // Battle time runs at the chosen speed, stops during impact freezes and crawls in slow motion; every
  // animation, effect and pause below is measured in it.
  // (A watched bout skipped to its end runs every pause and animation out at once.)
  wait(s) { if (this.skip) return Promise.resolve(); return new Promise((res) => this.waits.push({ at: this.clock + s, res })); }
  tween(dur, fn) { return new Promise((res) => { if (dur <= 0 || this.skip) { fn(1); res(); return; } fn(0); this.tweens.push({ t: 0, dur, fn, res }); }); }
  hitstop(s) { this.freezeT = Math.max(this.freezeT, s); }
  slowmo(k, s) { this.slowK = k; this.slowT = Math.max(this.slowT, s); }
  shake(a) { this.shakeA = Math.max(this.shakeA, a); }

  start(battle, opts = {}) {
    this.b = battle; this.opts = opts;
    // a fight between players (game/cooppvp.js), seen by the one attacked: their side is drawn as the near side
    this.flip = !!(battle.meta?.coopPvp && battle.meta.pvpDef && battle.meta.pvpDef === this.g.coop?.meKey);
    // a bout watched from the stands (game.js spectateBout): nobody here is yours to move, unless it is a bout of
    // yours (watch.play, the Ranked Ladder): your four are yours, by hand or on Auto, as in any fight
    this.watch = battle.meta?.spectate || null; this.skip = false; this.skipStuck = false;
    this.watchN = this.watch?.live?.n || this.watch?.n || battle.units.filter((u) => /_[ab]$/.test(u.uid)).length;
    this.inFlight = null; this.shownTurn = null; this.kept = null;
    this.clashV = new ClashView(this); this.clashOpen = false; battle.manual = () => !this.auto && !this.skip; // (domain clashes, rpg/clash.js: who is asked, and who is judged for)
    this.busy = false; this.sel = null; this.pending = null; this.over = false; this.cur = null; this.inspect = null; this.hover = null; this.preview = null; this.disp = null; this.dispSig = null; this.playing = 0;
    this.clock = 0; this.waits = []; this.tweens = []; this.freezeT = 0; this.slowT = 0; this.slowK = 1; this.shakeA = 0; this.punch = 0;
    this.lunged = []; this.actCtx = null; this.shot = null;
    this.vfx = new VFX(this.r.scene);
    this.spec = new Spectacle(this); // what every skill and spell looks like (game/spectacle.js)
    this.speech = []; this.talk = new BattleTalk({ units: () => this.b?.units || [], mode: () => this.g.settings?.battleTalk || 'Everyone', mine: (u) => this.mine(u), bout: isBout(battle.meta), mood: () => easyShare(this.g.S), seed: hashStr(this.b.units.map((u) => u.uid + u.hp).join()) }); // who speaks up (game/battletalk.js)
    const G = battle.grid;
    // the tactical grid: additive tiles, nearly invisible until something lights them
    const geo = new THREE.BoxGeometry(0.9, 0.04, 0.9);
    const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false });
    this.tiles = new THREE.InstancedMesh(geo, mat, G.w * G.h);
    this.tiles.renderOrder = 5;
    this.tiles.frustumCulled = false; // instances start hidden, so the bounding sphere would be empty
    this.tileM = [];
    const m4 = new THREE.Matrix4();
    for (let z = 0; z < G.h; z++) for (let x = 0; x < G.w; x++) {
      const i = z * G.w + x;
      m4.makeTranslation(G.ox + x + 0.5, (G.floor ? G.floor[i] : G.height[i]) + 0.035, G.oz + z + 0.5);
      this.tileM.push(m4.clone());
      this.tiles.setMatrixAt(i, ZERO);
      this.tiles.setColorAt(i, COL.move);
    }
    this.tiles.instanceMatrix.needsUpdate = true;
    this.r.scene.add(this.tiles);
    // a faint grid over the ground you can fight on
    const lp = [];
    for (let z = 0; z < G.h; z++) for (let x = 0; x < G.w; x++) {
      const i = z * G.w + x;
      if (G.blocked[i]) continue;
      const y = (G.floor ? G.floor[i] : G.height[i]) + 0.03, x0 = G.ox + x + 0.04, x1 = G.ox + x + 0.96, z0 = G.oz + z + 0.04, z1 = G.oz + z + 0.96;
      lp.push(x0, y, z0, x1, y, z0, x1, y, z0, x1, y, z1, x1, y, z1, x0, y, z1, x0, y, z1, x0, y, z0);
    }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    this.grid = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.16, depthWrite: false }));
    this.grid.renderOrder = 4;
    this.r.scene.add(this.grid);
    // unit rings with a notch showing which way each unit faces (flanks matter)
    this.ringGeo = new THREE.RingGeometry(0.36, 0.46, 32);
    const tri = new THREE.Shape(); tri.moveTo(-0.13, 0); tri.lineTo(0.13, 0); tri.lineTo(0, 0.17); tri.lineTo(-0.13, 0);
    this.notchGeo = new THREE.ShapeGeometry(tri);
    const rm = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    this.ringMat = { ally: rm(0x2a7aff), enemy: rm(0xe0281a), neutral: rm(0xe8c040), cur: rm(0xffd040) };
    for (const u of battle.units) this.addModel(u);
    this.camYaw = this.g.camera.yaw; this.camYawT = this.camYaw; this.camPitch = 0.92; this.camDist = Math.max(11, G.w * 0.9);
    this.cut = this.g.battleCut;
    if (this.cut && !this.cut.open) { this.camPitch = 1.1; this.camDist = 10; }
    this.center = this.wpos(Math.floor(G.w / 2), Math.floor(G.h / 2));
    // the leaves over the field are cut from a block above its lowest ground (a bush on the ground stays)
    let low = Infinity;
    for (let i = 0; i < G.w * G.h; i++) if (!G.blocked[i]) low = Math.min(low, G.height[i]);
    this.leafY = Math.floor(low === Infinity ? this.center.y : low) + 1;
    this.camCenter = this.center.clone(); this.pan = new THREE.Vector3();
    this.root.innerHTML = '<div class="bt-main"></div><div class="bt-fc hidden"></div><div class="bt-banner"></div><div class="bt-log"></div>';
    this.main = this.root.querySelector('.bt-main'); this.fc = this.root.querySelector('.bt-fc'); this.bannerEl = this.root.querySelector('.bt-banner'); this.logEl = this.root.querySelector('.bt-log');
    this.cine.reset(); this.cine.attach(this.root);
    this.root.style.display = 'block';
    document.body.classList.add('inbattle');
    this.wonder.preload(battle); for (const d of Object.values(this.worlds)) d.preload(battle);
    this.domain = this.worlds[battle.jjDom?.world] || (battle.hsDom ? this.purge : this.wonder);
    // (taken up part way through, with Wonderland or Purgatory standing: straight into it)
    if ((battle.tkDom || battle.hsDom || battle.jjDom) && opts.resume && this.domain.full()) this.domain.load().then(() => { if (this.b === battle && (battle.tkDom || battle.hsDom || battle.jjDom)) this.domain.enter(); });
    this.syncGround();
    // the arena's crowd (rpg/crowd.js): the people in the stands round the sand watch and answer every blow
    this.crowd = battle.meta?.arena ? (battle.meta.crowd ||= newCrowd()) : null;
    this.crowdEnts = this.crowd ? this.g.crowdNear?.(this.center) || [] : [];
    this.crowdMood = null;
    // (co-op, game/coopbattle.js) opts.resume: another player's fight, taken up as it stands; opts.quiet: the same
    // fight put right after it drifted, with no fanfare
    this.resumeTurn = !!opts.resume; this.waitingOrder = false; this.ownerAuto = false;
    this.renderUI();
    if (!opts.quiet) {
      // a fight between players: who attacked whom, as each sees it, and what losing costs there
      const M = battle.meta || {}, me = this.g.coop?.meKey, nm = (k) => this.g.coop?.nameOf(k) || 'someone';
      const pvp = M.coopPvp ? (M.pvpDef === me ? `${nm(M.pvpAtk)} attacks you` : M.pvpAtk === me ? `You attack ${nm(M.pvpDef)}` : `${nm(M.pvpAtk)} attacks ${nm(M.pvpDef)}`) : null;
      const title = pvp || battle.title;
      this.log(`<b>${esc(title)}</b>`);
      const co = pvp ? (M.pvpTown ? 'In town: whoever loses is knocked out' : 'Out here whoever loses falls')
        : battle.coop && battle.coop.owner !== this.g.coop?.meKey ? (battle.coop.watch ? `Watching ${this.g.coop.nameOf(battle.coop.owner)}'s fight` : `${this.g.coop.nameOf(battle.coop.owner)}'s fight`) : null;
      if (this.watch) this.banner(battle.title, this.watch.from || (this.watch.practice ? 'Nobody gets hurt' : this.watch.side ? `Side by side with ${this.watch.side}` : this.watch.play ? (this.auto ? 'Your four, on Auto' : 'Your four: your move') : 'From the stands'), 'title');
      else this.banner(title, co || (battle.war ? (battle.war.escape ? 'Get out' : { hold: 'Hold the line', head: 'Cut down their commander', break: 'Break their line' }[battle.war.objective] || 'Battle') : 'Battle'), 'title');
      this.sfx('start');
    }
    this.busy = true;
    // opening effects (ambushers vanish, rain soaks) play first
    this.wait(0.5).then(async () => { if(this.b!==battle) return; await this.play(battle.events.splice(0)); if(this.b!==battle) return; this.busy = false; this.advance(); });
  }
  // The side a unit is drawn as: its own, except to the one attacked in a fight between players, who sees theirs as
  // the near side (blue) and the attacker's as the foe (red).
  ds(u) { const s = u?.side; return this.flip && (s === 'ally' || s === 'enemy') ? (s === 'ally' ? 'enemy' : 'ally') : s; }
  modelOf(u, plain = false) {
    const other = !plain && this.wearing(u);
    if (other) return this.modelOf(other, true); // a slime in someone else's shape (data/linegifts.js)
    if (this.asDragon(u)) return humanoid(dragonOf(u.ref || { classes: { ra_wyrmling: 1 }, element: u.element })); // Dragon Form (data/wyrm.js)
    const identity = u.npcRec?.preset || u.model || u.ref?.preset || u.mid;
    if (identity === "sukuna" || identity === "sukuna_battle") {
      const t = u.npcRec?.traveler;
      return sukunaModel(!u.ref?.classes || heianForm(t) ? t || u.ref : u.ref, identity);
    }
    if (identity === "nabe" || identity === "narberal" || identity === "brain") return presetModel(identity, {battle:true});
    if (u.kind === 'char') return u.npcRec && !u.ref?.look?.own ? modelForNPC(u.npcRec) : modelForChar(u.ref); // (a team out with you: as themselves, sim/teamup.js; a mentor you challenged: as they come to a fight, their weapon in hand)
    if (u.kind === 'npc') return u.npcRec ? modelForNPC(u.npcRec) : presetModel(u.model || 'bandit', { seed: u.uid, look: u.look });
    return u.npcRec ? modelForNPC(u.npcRec) : u.model ? presetModel(u.model, { seed: u.lookSeed || u.uid, look: u.look }) : modelForMonster(u.mid); // (lookSeed: Snickerglass's copies look just like it)
  }
  // whose shape u wears now, as far as has been shown (a unit), or null
  wearing(u) { return (u.wore && (this.sv?.(u) || u).statuses.some((x) => x.id === 'wears') && this.b?.units.find((v) => v.uid === u.wore && v !== u)) || null; }
  asDragon(u) { return !!u.element && (this.sv?.(u) || u).statuses.some((s) => s.id === 'dragon'); }
  // Into the dragon, or out of it: a burst in its colours, and the other body where this one stood.
  swapForm(u, m) {
    const worn = this.wearing(u), wore = worn || m.userData.worn; // (a slime changes in a pale swirl, not in fire)
    const on = this.asDragon(u), E = wore ? { eye: 0xf2f0ff, wing: 0xb8c8e8, base: 0x8a98c0 } : ELEMENTS[u.element] || ELEMENTS.fire, p = this.chest(m), pos = m.position.clone(), yaw = m.rotation.y, { yawT, home } = m.userData;
    this.vfx.burst(p, on ? 40 : 18, { col: [E.eye, E.wing, E.base], speed: 2.4, up: 1.4, g: -0.3, drag: 1.2, life: 1, size: 0.14, size1: 0.36 });
    this.vfx.glow(p, on ? 2.8 : 1.6, E.eye, 0.5);
    if (on) { this.sfx('summon', {}, m); this.shake(0.3); } else if (wore) this.sfx('vanish', {}, m);
    this.removeModel(u.uid); disposeModel(m);
    const n = this.addModel(u);
    n.position.copy(pos); n.rotation.y = yaw; n.userData.yawT = yawT; if (home) n.userData.home = home;
    return n;
  }
  addModel(u) {
    let model;
    const own = u.mirrorOf && this.b?.units.find((v) => v.uid === u.mirrorOf); // (a double: whoever called it, seen through a little)
    if (own && !own.mirrorOf) { const m = this.modelOf(own); for (const x of m.userData.mats || [m.userData.mat]) if (x) { x.userData.opacity = 0.62; x.transparent = true; x.opacity = 0.62; } model = m; }
    else model = this.modelOf(u);
    if (u.ecl) setEclipse(model, true);
    model.userData.dragon = this.asDragon(u); model.userData.worn = this.wearing(u)?.uid || null;
    if (u.frameId) model.userData.pilotParts = model.children.slice();
    model.position.copy(this.wpos(u.x, u.z));
    model.rotation.y = Math.atan2(u.fx, u.fz);
    model.userData.yawT = model.rotation.y;
    model.userData.t = Math.random() * 10;
    this.r.scene.add(model);
    this.models.set(u.uid, model);
    const lab = el('div', 'ulabel ' + this.ds(u) + (u.boss ? ' boss' : ''));
    lab.innerHTML = `<div class="un">${esc(u.name)}</div><div class="uhp"><b></b><i></i></div><div class="ucast"><span></span><div><i></i></div></div><div class="ust"></div>`;
    this.labels.appendChild(lab);
    model.userData.label = lab;
    const ring = new THREE.Group();
    const rmesh = new THREE.Mesh(this.ringGeo, this.ringMat[this.ds(u)]); rmesh.rotation.x = -Math.PI / 2;
    const notch = new THREE.Mesh(this.notchGeo, this.ringMat[this.ds(u)]); notch.rotation.x = -Math.PI / 2; notch.position.z = 0.47;
    ring.add(rmesh, notch);
    const sc = Math.min(2.2, Math.max(1, (model.userData.height || 1.8) / 1.9));
    ring.scale.setScalar(sc);
    ring.userData = { rmesh, notch, sc };
    this.r.scene.add(ring);
    model.userData.ring = ring;
    return model;
  }
  end() {
    this.clashV?.end(); this.clashOpen = false; if (this.b) this.b.manual = null;
    this.wonder.end(); for(const d of Object.values(this.worlds)) d.end(); this.spec?.dispose();
    this.cine.end(); const cam = this.r.camera; if (this.cine.fov0 && cam.fov !== this.cine.fov0) { cam.fov = this.cine.fov0; cam.updateProjectionMatrix(); }
    this.r.setLeafCut(null);
    for (const [, m] of this.models) { this.r.scene.remove(m); this.r.scene.remove(m.userData.ring); m.userData.label?.remove(); disposeModel(m); }
    this.models.clear();
    this.r.scene.remove(this.tiles); this.tiles.geometry.dispose(); this.tiles.material.dispose();
    this.r.scene.remove(this.grid); this.grid.geometry.dispose(); this.grid.material.dispose();
    this.ringGeo?.dispose(); this.notchGeo?.dispose(); for (const k in this.ringMat || {}) this.ringMat[k].dispose();
    this.vfx?.dispose(); this.vfx = null;
    for (const f of this.floaters) f.el.remove();
    this.floaters = []; this.waits = []; this.tweens = [];
    this.crowd = null; this.crowdEnts = [];
    this.root.style.display = 'none';
    this.root.innerHTML = '';
    document.body.classList.remove('inbattle');
    this.b = null;
  }

  // ------------------------------------------------------------------ flow
  async advance() {
    const b = this.b;
    while (b && b.state === 'active' && this.b === b) {
      if (this.watch && this.watch.bell !== false && b.turn >= BELL * this.watchN) break; // the bell: the judges decide (rpg/arena.js simulate)
      if (b.clash && this.askClash(b)) return; // a domain is being opened, and someone here is asked whether to join in
      if (b.meta?.spare && this.spareAsk(b)) return; // the last one standing offers something for his life (game/treasury.js)
      // skipping: the turns run with no pauses, a slice of time at a go, then the page is let breathe and the field
      // drawn as it stands, so a long fight races to its end on screen instead of freezing the game
      if (this.skip && performance.now() - (this.skipYield || 0) > 30) {
        await new Promise((r) => setTimeout(r, 0));
        if (this.b !== b) return;
        if (this.skip) this.skipTick();
        this.skipYield = performance.now();
        if (b.state !== 'active') break;
      }
      // (a co-op battle taken up part way through a turn: that turn goes on)
      const resumed = this.resumeTurn && b.cur?.alive;
      const u = resumed ? b.cur : b.next();
      this.resumeTurn = false;
      if (b.events.length) await this.play(b.events.splice(0));
      if (!u || this.b !== b) break;
      if (!u.alive || b.cur !== u) continue;
      if (resumed && u.controlled && u.acted && !b.canMove(u)) {
        b.endTurn(u);
        await this.play(b.events.splice(0));
        continue;
      }
      if (this.skip) this.cur = u; else this.focus(u); // (skipping, the camera holds still rather than leap about)
      // charmed: it is not yours to move this turn. It turns on its own side, and every game plays it the same.
      const ctl = u.controlled && !b.charmed(u);
      if (ctl && b.shared) {
        // turns taken together (rpg/combat.js openTogether): yours, if one of those open now is yours, is played here
        const own = this.mine(u) ? u : this.ownOpen();
        if (own) { if (own !== u && !this.skip) this.focus(own); this.playOwn(own); return; }
        // another player's to move (co-op): their game sends what they do, and it is played here as it comes
        this.awaitOrder(u); return;
      }
      if (ctl && !this.auto) { this.beginPlayerTurn(u); return; }
      if (!this.skip) this.renderUI();
      await this.wait(0.2);
      if (this.b !== b) return;
      b.runAI(u);
      await this.play(b.events.splice(0));
    }
    if (this.b === b) this.finish();
  }
  // A domain is being opened, and one of yours has one ready to join in with (rpg/clash.js: the battle waits with b.clash
  // set): you are asked, whatever turn it is. On Auto the answer is judged for you; in a fight between players' games it is
  // an order like any other, sent by whoever's it is to give, and the rest wait for it. True while it waits.
  askClash(b) {
    const L = b.clashAsked(), K = b.clash, o = b.units.find((u) => u.uid === K.uid);
    if (!L.length || !o) { b.clashAnswer(null); return false; }
    this.clashOpen = true; this.busy = true; this.mode = 'clash'; this.sel = null; this.pending = null;
    this.clearTiles(); this.fc.classList.add('hidden');
    if (b.cur) this.cur = b.cur;
    this.waitingOrder = !!b.shared && !this.mine(L[0]);
    if (this.waitingOrder) { if (K.F) this.clashV.hold(this.clashNow(b), `${esc((L[0].owner && this.g.coop?.nameOf?.(L[0].owner)) || L[0].name)} is choosing…`); else this.clashV.end(); this.renderUI(); this.g.coop?.battle?.pump(); return true; }
    const q = this.clashQ = {}, send = (by) => { if (this.b === b && b.clash === K && this.clashQ === q) this.orderClash(b, L[0], by); }; // (q: this question, and not another asked since)
    if (this.auto || this.skip) { send(null); return true; }
    this.renderUI();
    if (K.F) { this.clashV.choose(this.clashNow(b), K.F.stage.kind === 'read' ? this.askWay(b, L) : this.askStand(b, L[0])).then(send); return true; }
    const D = b.domainUp(), of = (u, id) => ({ u, ab: ABILITIES[id], name: domainName(ABILITIES[id]), world: domainOf(ABILITIES[id]) });
    const by = L.filter((u) => b.clashReady(u)).map((u) => of(u, b.clashReady(u)));
    if (!by.length) { send([]); return true; }
    const In = b.clashIn(), on = In.map((u) => (u === o ? of(u, K.id) : u.uid === K.stood ? { u, ab: {}, name: D.name, world: D.world } : of(u, b.clashReady(u)))), mine = by[0].u, mates = K.friends ? [] : b.clashFriends(o).filter((u) => !In.includes(u));
    const odds = (uids) => b.clashOdds(mine, [...In, ...by.filter((x) => uids.includes(x.u.uid)).map((x) => x.u)]), likes = b.clashPicks(L), foes = on.filter((x) => b.hostile(mine, x.u)), names = (a) => a.map((x) => esc((x.u || x).name)).join(' and ');
    const note = (uids) => {
      const p = odds(uids), few = uids.length ? uids.map((id) => b.clashUnit(id)) : [];
      const out = K.friends || In.some((u) => u !== o && !b.hostile(mine, u)) ? 'If you stay out, they fight it out without you.' : `If you stay out, ${esc(on[0].name)} opens.`;
      return { bad: !few.length || p < 0.4, html: few.length ? `Your side's chance to win the field: <b>${clashPct(p)}</b>. ${few.map((u) => `${esc(u.name)}'s clash bar starts at ${Math.round(u.hp)}`).join(', ')}, the same as the HP now. Real HP is only touched if you stake it on a last stand.${mates.length ? ` ${names(mates)} can still join ${esc(o.name)}.` : ''}` : out };
    };
    const title = K.friends ? `${esc(o.name)} clashes with ${names(foes)}` : on.length > 1 ? `${esc(o.name)} opens ${esc(on[0].name)}: a domain clash` : `${esc(o.name)} opens ${esc(on[0].name)}`;
    this.clashV.ask({ title, on, by, note, pick: likes }).then((k) => { if (k && !k.length && In.length < 2) this.clashV.end(); send(k); });
    return true;
  }
  // everyone in the clash as it stands, for the page (clashview.js begin)
  clashNow(b) { const K = b.clash; return b.clashIn().map((u, i) => ({ uid: u.uid, side: u.side, name: K.name[i], world: K.world[i], hp: K.F.hp[i], full: K.F.full[i], max: u.maxHp, u })); }
  // the choice in the middle of it: how to meet the next strike, by what the foes let show (js/data/domains.js SIGNS)
  askWay(b, L) {
    const K = b.clash, S = K.F.stage, all = b.clashIn(), foes = all.filter((v) => b.hostile(L[0], v)), signs = foes.map((v) => {
      const i = all.indexOf(v), w = S.sign[i], say = w && SIGNS[K.world[i]]?.[w];
      return say ? `<p class="clash-sign">${esc(say[(b.turn + i) % say.length].replace(/\{n\}/g, v.name))} <b>Looks like: ${WAY_NAMES[w]}</b></p>` : S.of.includes(i) ? `<p class="clash-sign">${esc(v.name)} chooses too. You will both see it at the same time.</p>` : '';
    }).join('');
    const told = foes.some((v) => S.sign[all.indexOf(v)]) ? ` Looks are right about ${Math.round(TELL * 10)} times in 10.` : '';
    return { title: `How ${L.length > 1 ? 'do your fighters' : `does ${esc(L[0].name)}`} meet the next strike?`, html: `${signs}<p>Read your foe right and you strike three times as hard and take nothing. Read them wrong and it is the other way round.${told}</p>`,
      opts: [['push', 'Push', 'beats Feint'], ['brace', 'Brace', 'beats Push'], ['feint', 'Feint', 'beats Brace']] };
  }
  // and a last stand, for one whose bar is nearly gone
  askStand(b, u) {
    const K = b.clash, i = b.clashIn().indexOf(u), c = b.standCost(u, K.F.cost[i]), o = b.standOdds(u);
    return { cls: 'stand', who: u.uid, title: `A last stand for ${esc(u.name)}?`, html: `<p>Burn real MP or HP on one gamble. ${Math.round(STAND_ODDS * 10)} times in 10 ${esc(K.name[i])} strikes five times as hard. Otherwise it breaks, and ${esc(u.name)} is out.</p><p>Your side's chance to win the field: <b>${clashPct(o.stake)}</b> if you gamble, <b>${clashPct(o.hold)}</b> if you hold on.</p>`,
      opts: [...(c.mp ? [['mp', `Burn ${c.mp} MP`, `of ${Math.floor(u.mp)}`]] : []), ...(c.hp ? [['hp', `Burn ${c.hp} HP`, `of ${Math.round(u.hp)}`]] : []), ['no', 'Hold on', '']], best: o.stake > o.hold ? (c.mp ? 'mp' : 'hp') : 'no' };
  }
  orderClash(b, u, by) {
    const cmd = { op: 'clash', uid: u.uid, by };
    this.clashOpen = false;
    if (!b.shared) { this.applyOrder(cmd, true); return; }
    this.clashOpen = true; this.waitingOrder = true; this.inFlight = u.uid;
    this.g.coop.battle.order(b, cmd);
  }
  // b.meta.spare { uid, title, text, yes, no, end }: once everyone else on his side is down and he still stands, the
  // fight stops and he makes his offer (game/treasury.js: Pandora's Actor). Spare him and the fight is won and over;
  // refuse and it goes on, and he may be killed like anyone else. Asked once. True while it waits for the answer.
  spareAsk(b) {
    const M = b.meta.spare, p = b.units.find((u) => u.uid === M.uid);
    if (M.asked || b.shared || !p?.alive || b.state !== 'active') return false;
    if (b.units.some((u) => u.alive && u.side === 'enemy' && u !== p && !u.prop)) return false;
    M.asked = true;
    if (this.skip) { this.skip = false; this.snapModels(); }
    this.focus(p);
    this.renderUI();
    const el = document.createElement('div');
    el.className = 'bt-parley';
    el.innerHTML = `<div class="bt-parley-in"><h3>${esc(M.title)}</h3><p>${esc(M.text).replace(/\n/g, '<br>')}</p><div class="bt-parley-b"><button class="btn primary" data-k="spare">${esc(M.yes)}</button><button class="btn" data-k="fight">${esc(M.no)}</button></div></div>`;
    this.root.appendChild(el);
    el.addEventListener('click', (ev) => {
      const k = ev.target.closest('button')?.dataset.k;
      if (!k || this.b !== b) return;
      el.remove();
      p.spare = null;
      if (k === 'spare') {
        M.spared = true; b.spared = p.uid; b.state = 'victory';
        b.emit({ type: 'end', text: M.end || `${p.name} is spared.` });
        this.play(b.events.splice(0)).then(() => this.finish());
        return;
      }
      M.declined = true;
      this.log(`<b>${esc(p.name)}</b>: the offer is refused. The fight goes on.`);
      this.advance();
    });
    return true;
  }
  finish() {
    if (this.over || !this.b) return;
    if (this.b.shared && !this.g.coop.battle.confirmEnd(this.b)) return;
    this.over = true;
    this.cine.wrap();
    this.clearTiles();
    this.fc.classList.add('hidden');
    const st = this.flip ? ({ victory: 'defeat', defeat: 'victory' }[this.b.state] || this.b.state) : this.b.state;
    if (this.watch) { this.watchEnd(); return; }
    if (this.skip) this.snapModels();
    this.banner(st === 'victory' ? 'Victory' : st === 'fled' ? 'Escaped' : st === 'defeat' ? 'Defeat' : 'Battle over', this.skip ? `Skipped to the end: over in round ${this.roundNow()}` : '', st);
    this.sfx(st === 'victory' ? 'victory' : st === 'defeat' ? 'defeat' : 'fled');
    { const w = !this.skip && /^(victory|defeat)$/.test(this.b.state) && this.talk.won(this.b.state === 'victory' ? 'ally' : 'enemy'); if (w) this.speech.push(w); this.g.duoTally = this.talk.duo() && !this.talk.pair.foes ? { g: this.talk.tally.gojo, s: this.talk.tally.sukuna, at: performance.now() } : null; }
    if (st === 'victory') for (const u of this.b.units) if (u.alive && this.ds(u) === 'ally') { const m = this.models.get(u.uid); if (m) playAction(m, 'cheer', 1.4); }
    this.renderUI();
    const b = this.b;
    setTimeout(() => { if (this.b === b) this.g.endBattle(b.shared ? this.g.coop.battle.settlement(b) : b); }, 1700);
  }
  // A watched bout is over: who won (on their feet, or on the judges' count of what each side has left at the bell,
  // as rpg/arena.js simulate), into the battle's meta for game.js endSpectate.
  watchEnd() {
    const b = this.b, W = this.watch, st = b.state;
    if (this.skip) this.snapModels();
    const mine = (k) => b.units.filter((u) => u.uid.endsWith('_' + k));
    const hp = (us) => us.reduce((t, u) => t + (u.alive ? u.hp / u.maxHp : 0), 0);
    W.winner = st === 'victory' ? 'a' : st === 'defeat' ? 'b' : hp(mine('a')) >= hp(mine('b')) ? 'a' : 'b';
    W.decision = st === 'active';
    W.rounds = boutRounds(b.turn, this.watchN);
    const name = W.winner === 'a' ? W.nameA : W.nameB, many = / and |^Your /.test(name), lost = W.play && W.winner === 'b';
    this.banner(`${name} ${many ? 'win' : 'wins'}`, W.decision ? (W.practice ? 'Time is called: they had the better of it' : 'At the bell: the judges\' decision') : `In ${W.rounds} round${W.rounds === 1 ? '' : 's'}`, lost ? 'defeat' : 'victory');
    this.log(`<b>${esc(name)}</b> ${W.decision ? (W.practice ? `had the better of it when time was called` : `take${many ? '' : 's'} the judges' decision`) : `win${many ? '' : 's'}`}.`);
    this.sfx(lost ? 'defeat' : 'victory');
    for (const u of b.units) if (u.alive && u.uid.endsWith('_' + W.winner)) { const m = this.models.get(u.uid); if (m) playAction(m, 'cheer', 1.4); }
    this.renderUI();
    setTimeout(() => { if (this.b === b) this.g.endBattle(b.shared ? this.g.coop.battle.settlement(b) : b); }, 2200);
  }
  // After a skip: everyone where the rules left them, the fallen lying where they fell.
  snapModels() {
    const b = this.b;
    for (const u of b.units) {
      let m = this.models.get(u.uid);
      if (!m && (u.alive || u.occupied)) m = this.addModel(u);
      if (!m) continue;
      const ud = m.userData;
      ud.anim = null; ud.act = null; ud.nudge = null;
      ud.stowed = !!u.stowed; ud.on = u.mount || null; // swallowed or inside a foe; on a beast's back (rpg/racial.js)
      if (ud.stowed) ud.wasStowed = true; else if (ud.wasStowed) { m.visible = true; ud.wasStowed = false; }
      if (!u.stowed) m.position.copy(this.wpos(u.x, u.z));
      if (!u.alive && !u.occupied && !ud.dead) { ud.dead = true; ud.label?.classList.add('dead'); }
      else if (u.alive && ud.dead) { ud.dead = false; ud.label?.classList.remove('dead'); } // raised (Raise Dead)
    }
    for (const uid of [...this.models.keys()]) if (!b.units.some((u) => u.uid === uid)) this.removeModel(uid);
    this.lunged = []; this.actCtx = null; this.shot = null; this.disp = b.snap();
  }
  focus(u) { this.cur = u; this.camCenter = this.wpos(u.x, u.z); this.pan.set(0, 0, 0); this.shot = null; }

  beginPlayerTurn(u) {
    // (back to it after another player's order played: turns taken together. What you were choosing is kept.)
    const key = u.uid + ':' + this.b.turn, again = this.shownTurn === key, k = this.kept;
    this.shownTurn = key; this.kept = null;
    this.cur = u; this.mode = 'idle'; this.sel = null; this.pending = null; this.preview = null;
    if (!again) {
      const w = this.withYou(u);
      this.banner(u.name, w ? `Your move, with ${w}` : 'Your move', 'turn');
      this.sfx('turn');
    }
    this.showIdle();
    if (again && k?.uid === u.uid) this.restoreChoice(u, k);
    this.renderUI();
    if (this.b?.shared) this.g.coop?.battle?.pump(); // (Auto may have played it already, if you left your turns to it)
  }
  // ------------------------------------------------------------------ turns taken together (co-op)
  // When players' turns come back to back, they are open at once (rpg/combat.js openTogether): each player chooses
  // for their own, and the orders are played as they come, in the one order the fight's owner gives them.
  ownOpen() { const b = this.b; return b?.open?.length ? b.openUnits().find((w) => this.mine(w) && !b.charmed(w)) || null : null; }
  // who else is choosing now, for the banner and the panel
  withYou(u) {
    const b = this.b;
    if (!b?.shared || !b.open?.length) return '';
    return [...new Set(b.openUnits().filter((w) => w !== u && !this.mine(w)).map((w) => this.g.coop?.nameOf?.(w.owner) || w.name))].join(' and ');
  }
  // a turn of your own to play: by hand, or on Auto (an order every game plays). While an order of yours for it is
  // still on its way (another's was played first), it waits for that.
  playOwn(u) {
    if (this.inFlight === u.uid) { this.awaitOrder(u); return; }
    if (!this.auto) { this.beginPlayerTurn(u); return; }
    this.cur = u;
    this.order({ op: 'ai', uid: u.uid }); // yours on Auto: everyone's game plays it
  }
  // what you were choosing when another player's order was played (a skill and its targets, the bag), if it still can be
  restoreChoice(u, k) {
    if (k.mode === 'items') { this.mode = 'items'; return; }
    if (!k.sel || (k.sel.ab && this.b.canUse(u, k.sel.ab))) return;
    this.sel = k.sel; this.mode = k.mode;
    if (k.mode === 'charge') { this.clearTiles(true); return; }
    if (!this.showTargets().length) { this.sel = null; this.mode = 'idle'; this.showIdle(); }
  }
  async afterAction() {
    const b = this.b, u = this.cur;
    this.busy = true;
    this.fc.classList.add('hidden');
    this.clearTiles();
    await this.play(b.events.splice(0));
    if (!this.b || this.b !== b) return;
    this.busy = false;
    if (b.state !== 'active') { this.finish(); return; }
    if (b.clash && this.askClash(b)) return; // a domain of yours, and somebody is asked whether to join in
    if (b.shared && b.gone?.includes(this.g.coop?.meKey)) { this.leaveShared('fled'); return; }
    if (!u.alive || b.cur !== u) { this.advance(); return; }
    if (u.acted && !b.canMove(u) && !this.keepsKneeling(u)) { b.endTurn(u); await this.play(b.events.splice(0)); if(this.b===b) this.advance(); return; }
    if (b.shared && !this.mine(u)) { const own = this.ownOpen(); if (own) this.playOwn(own); else this.awaitOrder(u); return; }
    // on Auto now (turned on, or a skip, while the blow played): Auto plays the rest of the turn, alone or in co-op
    if (this.auto) { this.order({ op: 'ai', uid: u.uid }); return; }
    this.mode = 'idle'; this.sel = null; this.pending = null; this.preview = null;
    this.showIdle();
    this.renderUI();
    if (b.shared) this.g.coop?.battle?.pump(); // (another player's order may have come while this one played)
  }
  // ------------------------------------------------------------------ orders
  // Everything a player does on their turn goes through here. Alone it happens at once; in a co-op battle it is sent
  // to the battle's owner (game/coopbattle.js), who puts everyone's in one order and sends each back to every game
  // in the fight, which plays it (applyOrder) when it comes: so every game plays the same fight.
  order(cmd) {
    const b = this.b;
    if (!b) return;
    if (!b.shared) { this.applyOrder(cmd, true); return; }
    const u = this.unit(cmd.uid);
    if (this.busy || this.playing || this.over || !this.mine(u) || !b.isOpen(u)) return;
    this.busy = true; this.fc.classList.add('hidden'); this.clearTiles(); this.renderUI();
    this.inFlight = u.uid; // (until it comes back to be played: coopbattle.js pump)
    this.g.coop.battle.order(b, cmd);
  }
  // What a player did, done to the battle (on every game alike), then shown.
  async applyOrder(cmd, mine) {
    const b = this.b, u = cmd.uid && this.unit(cmd.uid);
    if (!b || !u || b.state !== 'active') return;
    if (cmd.op === 'clash') { // (by: whose domains join in, [] for nobody's, null: judged for them)
      this.clashOpen = false; this.waitingOrder = false; this.busy = true; this.mode = 'idle'; this.clashQ = null;
      if (this.clashV.asking) this.clashV.close();
      if (!b.clash?.F && !cmd.by?.length) this.clashV.end();
      b.clashAnswer(cmd.auto ? null : cmd.by ?? null);
      this.renderUI();
      await this.play(b.events.splice(0));
      if (this.b !== b) return;
      this.busy = false;
      const t = b.cur; // the turn it broke into goes on, if somebody is choosing for it
      if (b.state === 'active' && !b.clash && t?.alive && t.controlled && !b.charmed(t)) { this.cur = t; await this.afterAction(); } else this.advance();
      return;
    }
    // (turns taken together) another player's order, played while you were choosing for your own: kept, to go back to
    const own = this.cur;
    if (own && own !== u && this.mine(own) && b.isOpen(own) && ['target', 'charge', 'items'].includes(this.mode)) this.kept = { uid: own.uid, mode: this.mode, sel: this.sel };
    if (b.open?.includes(u.uid)) b.cur = u; // (the turn it is for is the current one while it is played: on every game alike)
    this.cur = u;
    const x = cmd.x | 0, z = cmd.z | 0;
    let ok = true;
    switch (cmd.op) {
      case 'act': ok = b.act(u, cmd.id, x, z, cmd.charge ? { charge: cmd.charge | 0 } : undefined); break;
      case 'break': ok = b.stopWorship(u); break; // a Spiritualist lets a prayer or chant go (rpg/worship.js)
      case 'move': b.move(u, x, z); break;
      case 'engage':
        b.move(u, cmd.mx | 0, cmd.mz | 0);
        if (u.alive && b.state === 'active' && b.targetCells(u, 'attack').some(([tx, tz]) => tx === x && tz === z)) b.act(u, 'attack', x, z);
        break;
      case 'item': ok = b.useItem(u, cmd.id, x, z); break;
      case 'overwatch': b.setOverwatch(u); break;
      case 'flee': b.tryFlee(u); break;
      case 'end': case 'ai': {
        this.clearTiles(); this.fc.classList.add('hidden');
        this.cur = null; this.busy = true;
        if (cmd.op === 'end' || (u.acted && !b.canMove(u))) b.endTurn(u); else b.runAI(u);
        this.renderUI();
        await this.play(b.events.splice(0));
        if (this.b !== b) return;
        this.busy = false;
        this.advance();
        return;
      }
      default: ok = false;
    }
    if (!ok) {
      this.busy = false;
      if (mine) { this.toast('Cannot do that.'); this.sel = null; this.cancel(); }
      else { const o = b.shared && this.ownOpen(); if (o) this.playOwn(o); else this.awaitOrder(u); }
      return;
    }
    this.sel = null; if (this.mode === 'target' || this.mode === 'charge') this.mode = 'idle'; // (the turn may end on its own now, and is drawn again)
    await this.afterAction();
  }
  // Another player's unit has the turn: their orders are played as they come (coopbattle.js pump).
  awaitOrder(u) {
    this.cur = u; this.mode = 'wait'; this.busy = false; this.waitingOrder = true;
    this.clearTiles(); this.fc.classList.add('hidden');
    this.renderUI();
    this.g.coop?.battle?.pump();
  }

  // (co-op) out of a fight that goes on for the others: you broke away from it, or were only watching. It ends here
  // for you alone (game.js endBattle gets a view of the battle with your own ending); the owner is told.
  leaveShared(state) {
    const b = this.b;
    if (!b || this.over) return;
    this.over = true;
    this.g.coop?.battle?.bye(b);
    this.clearTiles(); this.fc.classList.add('hidden');
    const end = Object.create(b);
    end.state = state; end.coopOf = b;
    if (state === 'fled') { this.banner('Escaped', 'The fight goes on without you', 'fled'); this.sfx('fled'); }
    this.renderUI();
    setTimeout(() => { if (this.b === b) this.g.endBattle(end); }, state === 'fled' ? 1700 : 0);
  }

  // Out of your seat at a live match (game/pglive.js) before its end: it goes on without you. Or a practice of yours
  // (game/practice.js), stopped where it stands.
  leaveLive() {
    const b = this.b;
    if (!b || this.over) return;
    this.over = true; this.watch.left = true;
    this.clearTiles(); this.fc.classList.add('hidden');
    setTimeout(() => { if (this.b === b) this.g.endBattle(b); }, 0);
  }

  // ------------------------------------------------------------------ tiles and previews
  clearTiles(keepCur) {
    const G = this.b.grid;
    for (let i = 0; i < G.w * G.h; i++) this.tiles.setMatrixAt(i, ZERO);
    this.tiles.instanceMatrix.needsUpdate = true;
    this.tiles.boundingSphere = null; this.tiles.boundingBox = null; // picking tests these, so they must follow the lit tiles
    this.hl = new Map();
    if (keepCur && this.cur) this.paint([[this.cur.x, this.cur.z]], COL.cur);
  }
  paint(cells, col, kind) {
    const G = this.b.grid;
    for (const [x, z] of cells) {
      if (!this.b.inside(x, z) || G.blocked[z * G.w + x]) continue;
      const i = z * G.w + x;
      this.tiles.setMatrixAt(i, this.tileM[i]);
      this.tiles.setColorAt(i, col);
      if (kind) this.hl.set(x + ',' + z, kind);
    }
    this.tiles.instanceMatrix.needsUpdate = true;
    this.tiles.instanceColor.needsUpdate = true;
    this.tiles.boundingSphere = null; this.tiles.boundingBox = null;
  }
  showIdle() {
    this.clearTiles(true);
    const u = this.cur, b = this.b;
    this.reach = b.reachable(u);
    if (b.canMove(u)) this.paint([...this.reach.values()].filter((n) => n.x !== u.x || n.z !== u.z).map((n) => [n.x, n.z]), COL.move, 'move');
    if (!u.acted) {
      this.paint(b.targetCells(u, 'attack'), COL.target, 'attack');
      // enemies you could reach and strike this turn are marked too
      if (b.canMove(u)) for (const t of b.foesOf(u)) if (!this.hl.has(t.x + ',' + t.z) && this.approach(u, t)) this.paint([[t.x, t.z]], COL.target, 'engage');
    }
    // the rout at Katze: the edge you get out by (end your turn on it and you are clear)
    if (b.war?.escape) this.paint(b.exitCells(), COL.exit);
  }
  pathTo(n) { const p = []; for (let c = n; c; c = c.prev) p.unshift([c.x, c.z]); return p; }
  // Best cell to strike t from this turn: behind or beside it, safe from free strikes, out of the fire. A bow or a gun
  // shoots into its back from where it stands off (sideOf), so for one the cell further off is the better (#360).
  approach(u, t, id = 'attack') {
    const b = this.b;
    if (!b.canMove(u)) return null;
    let best = null, bs = -1e9;
    for (const n of (this.reach || b.reachable(u)).values()) {
      if ((n.x === u.x && n.z === u.z) || b.unitAt(n.x, n.z)) continue;
      if (!b.targetCells(u, id, n.x, n.z).some(([x, z]) => x === t.x && z === t.z)) continue;
      const side = sideOf(t, n.x, n.z), path = this.pathTo(n);
      let s = (side === 2 ? 3 : side === 1 ? 1.5 : 0) - n.cost * 0.3 - b.pathThreats(u, path).length * 4;
      if (u.s.ranged) s += Math.min(3, cheb(n.x, n.z, t.x, t.z) - 1) * 0.8;
      const g = b.groundAt(n.x, n.z); if (g?.type === 'fire') s -= 8; if (g?.type === 'brambles') s -= 2;
      if (s > bs) { bs = s; best = { n, path }; }
    }
    return best;
  }
  // Out of reach: the reachable cell closest to t, avoiding free strikes and fire where possible.
  closeIn(u, t) {
    const b = this.b;
    if (!b.canMove(u)) return null;
    let best = null, bs = 1e9;
    for (const n of (this.reach || b.reachable(u)).values()) {
      if ((n.x === u.x && n.z === u.z) || b.unitAt(n.x, n.z)) continue;
      const path = this.pathTo(n);
      const g = b.groundAt(n.x, n.z);
      const s = Math.max(Math.abs(n.x - t.x), Math.abs(n.z - t.z)) + n.cost * 0.05 + b.pathThreats(u, path).length * 3 + (g?.type === 'fire' ? 6 : 0);
      if (s < bs) { bs = s; best = { n, path, dist: Math.max(Math.abs(n.x - t.x), Math.abs(n.z - t.z)) }; }
    }
    return best && best.dist < Math.max(Math.abs(u.x - t.x), Math.abs(u.z - t.z)) ? best : null;
  }
  itemCells(u, id) {
    const U = ITEMS[id].use;
    if (U.cast) return this.b.targetCells(u, U.cast);
    if (U.flee || U.hourglass) return [[u.x, u.z]];
    if (U.summon) return this.b.summonCells(u);
    const r = U.dmg ? U.range || 4 : 1;
    const out = [];
    for (let z = u.z - r; z <= u.z + r; z++) for (let x = u.x - r; x <= u.x + r; x++) {
      if (!this.b.inside(x, z)) continue;
      const t = this.b.unitAt(x, z);
      if (U.dmg) out.push([x, z]);
      else if (t && !this.b.hostile(u, t)) out.push([x, z]);
    }
    return out;
  }
  showTargets() {
    this.clearTiles(true);
    const u = this.cur, { ab, item } = this.sel;
    const cells = item ? this.itemCells(u, item) : this.b.targetCells(u, ab);
    const A = ABILITIES[ab];
    const friendly = item ? !ITEMS[item].use.dmg : A && (A.kind === 'heal' || A.kind === 'buff');
    this.paint(cells, friendly ? COL.heal : COL.target, 'target');
    return cells;
  }
  areaOf(x, z) {
    const { ab, item } = this.sel;
    if (item) { const r = ITEMS[item].use.aoe || 0; const out = []; for (let zz = z - r; zz <= z + r; zz++) for (let xx = x - r; xx <= x + r; xx++) if (this.b.inside(xx, zz)) out.push([xx, zz]); return out; }
    const A = ABILITIES[ab];
    return A.aoe || A.line || A.cone ? this.b.area(this.cur, ab, x, z) : [[x, z]];
  }

  // Hover: path, area and forecast before you commit.
  onHover(cell) {
    const u = this.cur, b = this.b;
    if (!u || this.busy || this.over || !this.mine(u) || this.auto) return;
    const key = cell ? cell[0] + ',' + cell[1] : null;
    if (key === this.hoverKey) return;
    this.hoverKey = key;
    if (this.mode === 'target') { this.showTargets(); if (cell && this.hl.get(key) === 'target') { this.paint(this.areaOf(cell[0], cell[1]), COL.area); this.forecastFor(cell, this.sel.ab, this.sel.item); } else this.fc.classList.add('hidden'); return; }
    if (this.mode !== 'idle') return;
    this.showIdle();
    if (!cell) { this.fc.classList.add('hidden'); return; }
    const [x, z] = cell;
    const t = b.unitAt(x, z);
    const kind = this.hl.get(key);
    if (t && b.hostile(u, t) && kind === 'attack') { this.paint([[x, z]], COL.hot); this.forecastFor(cell, 'attack'); return; }
    if (t && b.hostile(u, t) && kind === 'engage') {
      const ap = this.approach(u, t);
      if (ap) { this.paintPath(ap.path); this.paint([[x, z]], COL.hot); this.forecastFor(cell, 'attack', null, ap); }
      return;
    }
    if (kind === 'move') {
      const n = this.reach.get(key);
      const path = this.pathTo(n);
      this.paintPath(path);
      const threats = b.pathThreats(u, path);
      const g = b.groundAt(x, z);
      const warn = threats.map((th) => `${REACT[th.kind]} ${esc(this.unit(th.uid)?.name || '?')}`);
      if (g?.type === 'fire') warn.push('Burning ground');
      if (g?.type === 'brambles') warn.push('Thorns: slow and cutting');
      if (g?.type === 'sanctuary' && g.side === u.side) warn.push('Sanctuary: less harm here');
      const mk = (b.worshipMarks?.() || []).find((m) => !m.sanctuary && cheb(m.x, m.z, x, z) <= m.r && m.side !== u.side);
      if (mk) warn.push(`Marked: a foe's prayer lands here (${ABILITIES[mk.id]?.name || 'prayer'})`);
      for (const th of threats) { const v = this.unit(th.uid); if (v) this.paint([[v.x, v.z]], COL.danger); }
      if (warn.length) this.showFc(`<div class="fc-head">${icon('boot')} Move</div>${warn.map((w) => `<div class="fc-warn">${icon('skull')} ${w}</div>`).join('')}`, this.wpos(x, z));
      else this.fc.classList.add('hidden');
      return;
    }
    if (t && b.hostile(u, t) && !u.acted) {
      const c = this.closeIn(u, t);
      if (c) {
        this.paintPath(c.path); this.paint([[x, z]], COL.danger);
        this.inspectUnit(t, `${icon('boot')} Out of reach this turn — ${this.touch ? 'tap' : 'click'} to close in (${c.dist} cell${c.dist === 1 ? '' : 's'} away after moving).`);
        return;
      }
    }
    if (t) this.inspectUnit(t); else this.fc.classList.add('hidden');
  }
  paintPath(path) {
    this.paint(path.slice(1, -1), COL.path);
    this.paint([path[path.length - 1]], COL.dest);
  }
  // (turns taken together: weighed as on the unit's own turn, whichever of those open now the battle has as current)
  forecastFor(cell, id, item, ap) {
    const b = this.b, was = b.cur;
    if (b.open?.length && this.cur && b.isOpen(this.cur)) b.cur = this.cur;
    try { return this.forecastNow(cell, id, item, ap); } finally { b.cur = was; }
  }
  forecastNow(cell, id, item, ap) {
    const u = this.cur, b = this.b;
    if (!item && ABILITIES[id]?.revive) { // Raise Dead: who lies there, and what they get up with
      const A = ABILITIES[id], v = b.fallenAt(u, cell[0], cell[1]);
      const R = Array.isArray(A.revive) ? { revive: A.revive[(this.sel?.charge || 1) - 1] ?? A.revive[0] } : A; // a Spiritualist's: by how long it gathers
      this.showFc(`<div class="fc-head">${icon(abilityIcon(A))} ${esc(A.name)}</div>${v ? `<div class="fc-row friend"><b>${esc(v.name)}</b><span class="fc-heal">back up with ${b.reviveHp(v, R)}/${v.maxHp} HP</span></div>` : '<div class="fc-row"><small>No one fallen here.</small></div>'}`, this.wpos(cell[0], cell[1]));
      return;
    }
    const area = this.sel ? this.areaOf(cell[0], cell[1]) : [cell];
    const A = item ? null : ABILITIES[id];
    const name = item ? ITEMS[item].name : A.name;
    const rows = [];
    // a Spiritualist's prayer: as it would land, gathered as long as was chosen (rpg/worship.js)
    const was = b.wl, n = A?.worship ? this.sel?.charge || A.fixed || 1 : 0;
    if (n) b.wl = b.worshipLanding(u, id, n);
    try {
    for (const [x, z] of area) {
      const t = b.unitAt(x, z);
      if (!t || (t === u && !(A?.kind === 'heal' || A?.kind === 'buff'))) continue;
      if (n && !b.worshipTouches(u, A, t)) continue;
      if (item) { rows.push(this.flaskRow(t, ITEMS[item].use)); continue; }
      const f = b.forecast(u, t, id, ap ? ap.n.x : u.x, ap ? ap.n.z : u.z);
      if (!f) continue;
      if (t.casting && f.min != null && b.hostile(u, t)) { const left = Math.max(1, t.casting.need - t.casting.took); f.notes = [f.min >= left ? 'Breaks the casting' : f.max >= left ? 'May break the casting' : `Casting: ${left} damage to break it`, ...f.notes]; } // (rpg/supercast.js)
      const friend = !b.hostile(u, t);
      if (f.heal != null) { rows.push(`<div class="fc-row"><b>${esc(t.name)}</b><span class="fc-heal">+${f.heal}</span>${f.over ? `<small>+${f.over} over</small>` : ''}</div>${f.notes.map((n) => `<em>${esc(n)}</em>`).join('')}`); continue; }
      if (f.harm != null) { rows.push(`<div class="fc-row"><b>${esc(t.name)}</b><span class="fc-dmg">${f.harm}</span></div>`); continue; }
      if (f.status) { rows.push(`<div class="fc-row"><b>${esc(t.name)}</b></div><div class="fc-tags">${f.status.map((s) => `<em>${esc(s)}</em>`).join('')}</div>`); continue; }
      rows.push(`<div class="fc-row${friend ? ' friend' : ''}"><b>${esc(t.name)}</b><small>${t.hp}/${t.maxHp}</small></div>
        <div class="fc-main"><span class="fc-hit">${f.chance}<small>%</small></span><span class="fc-dmg">${f.min === f.max ? f.min : f.min + '–' + f.max}</span>${f.crit ? `<span class="fc-crit">crit ${f.crit}%</span>` : ''}${f.lethal ? '<span class="fc-kill">Lethal</span>' : f.maybe ? '<span class="fc-kill maybe">May kill</span>' : ''}</div>
        ${f.notes.length ? `<div class="fc-tags">${f.notes.map((n) => `<em class="${/block|deflect|counter|Immune|Resist|dulled|weak to pierce|Infinity stops/i.test(n) ? 'bad' : ''}">${esc(n)}</em>`).join('')}</div>` : ''}${friend ? '<div class="fc-warn">Friendly fire</div>' : ''}`);
    }
    } finally { b.wl = was; }
    if (n) rows.unshift(`<div class="fc-row"><small>Lands ${n === 1 ? 'at the start of your next turn' : `in ${n} turns`}${A.fixed ? '' : ` · ×${+b.worshipLanding(u, id, n).k.toFixed(2)}`}${A.target === 'cell' ? ' · on foes still in the mark' : ''}</small></div>`);
    if (A?.superTier) rows.unshift(`<div class="fc-row"><small>${u.hurry ? 'Goes off at once (the hourglass)' : `Goes off at the start of your next turn · losing ${b.superNeed(u)} HP before then breaks it${A.target === 'cell' && A.power ? ' · follows the foe it is aimed at' : ''}`}</small></div>`);
    const warn = ap ? b.pathThreats(u, ap.path).map((th) => `<div class="fc-warn">${icon('skull')} ${REACT[th.kind]} ${esc(this.unit(th.uid)?.name || '?')}</div>`).join('') : '';
    const t0 = b.unitAt(cell[0], cell[1]);
    this.showFc(`<div class="fc-head">${icon(item ? 'flask' : abilityIcon(A))} ${esc(name)}${ap ? ' <small>move in and strike</small>' : ''}</div>${rows.join('') || '<div class="fc-row"><small>No one in the area.</small></div>'}${warn}`, t0 ? this.models.get(t0.uid)?.position : this.wpos(cell[0], cell[1]));
  }
  // what a thrown flask will do to one unit in its area (allies are never hit; holy water ignores the living)
  flaskRow(t, U) {
    const head = (extra = '', cls = '') => `<div class="fc-row${cls}"><b>${esc(t.name)}</b>${extra}</div>`;
    if (!U.dmg) return head();
    if (!this.b.hostile(this.cur, t)) return head('<small>unharmed</small>', ' friend');
    if (!flaskHurts(U, t)) return head('<small>no effect</small>');
    const r = t.resist?.[U.dtype] ?? 1;
    if (r < 0) return head('<small>heals it</small>');
    const d = flaskDamage(U, t) * r * (this.b.has(t, 'fortress') ? 0.5 : 1) * (this.cur?.traits.has('brew') ? 1.25 : 1), lo = Math.round(d * 0.9), hi = Math.round(d * 1.1);
    if (hi <= 0) return head('<small>no effect</small>');
    return head(`<small>${t.hp}/${t.maxHp}</small>`) + `<div class="fc-main"><span class="fc-dmg">${lo === hi ? lo : lo + '–' + hi}</span>${lo >= t.hp ? '<span class="fc-kill">Lethal</span>' : hi >= t.hp ? '<span class="fc-kill maybe">May kill</span>' : ''}</div>`;
  }
  showFc(html, anchor) {
    this.fc.innerHTML = html;
    this.fc.classList.remove('hidden');
    this.fcAnchor = anchor ? anchor.clone() : null;
  }
  inspectUnit(t, extra) {
    this.inspect = t;
    const traits = [...(t.traits || [])].map((k) => TRAITS[k]).filter(Boolean), inf = t.statuses.find((s) => s.id === 'infinity' || s.id === 'infdown');
    if (inf) traits.unshift({ name: STATUS_NAMES[inf.id], desc: STATUS_HELP[inf.id].replace(/^./, (x) => x.toUpperCase()) + '.' + (inf.id === 'infdown' && t.inf?.burnt ? ` It is back in round ${t.inf.burnt + 1}.` : '') }); // (what matters most about him)
    const used = t.mid === 'jj_general' && this.b.genKnows(t);
    if (used?.length) traits.unshift({ name: 'Used to', desc: `${used.map(([k, v]) => `${k} (${Math.round(v * 100)}% less)`).join(', ')}.` }); // (what his wheel has turned for: rpg/general.js)
    const held = t.statuses.find((s) => s.card);
    if (held) traits.unshift({ name: stName(held), desc: HELD_SAYS[/♥/.test(held.card) ? 'H' : /♦/.test(held.card) ? 'D' : /♣/.test(held.card) ? 'C' : held.card === 'Joker' ? 'J' : 'S'] + ' They get another card at the start of their next turn.' });
    this.showFc(`<div class="fc-head">${icon(unitIcon(t))} ${esc(t.name)} <small>Lv ${t.lvl}</small></div>
      <div class="fc-row"><small>HP ${t.hp}/${t.maxHp}${t.maxMp ? ` · MP ${t.mp}/${t.maxMp}` : ''}${t.tags?.includes('undead') ? ' · undead' : ''}</small></div>
      ${t.casting ? `<div class="fc-cast"><b>Casting ${esc(ABILITIES[t.casting.id]?.name || '')}</b>: goes off at the start of its next turn, unless ${Math.max(1, t.casting.need - t.casting.took)} more damage breaks it first.</div>` : ''}
      ${t.statuses.some((s) => s.id !== 'casting') ? `<div class="fc-tags">${t.statuses.filter((s) => s.id !== 'casting').map((s) => `<em class="${GOOD.has(s.id) ? '' : 'bad'}">${esc(stName(s))}</em>`).join('')}</div>` : ''}
      ${traits.length ? `<div class="fc-traits">${traits.map((tr) => `<div><b>${esc(tr.name)}</b> ${esc(tr.desc)}</div>`).join('')}</div>` : ''}${this.foeSightHTML(t)}${extra ? `<div class="fc-hint">${extra}</div>` : ''}`, this.models.get(t.uid)?.position);
  }
  // what your side can see of a foe through its race passives (rpg/racial.js): Brain Feast's foresight, Mana Sight
  foeSightHTML(t) {
    const me = this.b.units.find((v) => this.mine(v))?.side || 'ally';
    if (!t || t.side === me || t.side === 'neutral' || !t.alive) return '';
    const out = [];
    if (this.b.sees?.(me)) { const i = this.b.intentOf(t); if (i) out.push(`<div><b>Brain Feast:</b> next turn it means to: ${esc(i.text)}</div>`); }
    { const w = !t.casting && this.b.taSuperWait?.(t); if (w) out.push(`<div><b>Super-tier magic:</b> none for ${w} more round${w > 1 ? 's' : ''}</div>`); }
    if (this.b.manaSight?.(me)) { const n = this.b.casterTier(t); out.push(`<div><b>Mana Sight:</b> ${n >= 11 ? 'magic beyond the tiers (super-tier)' : n ? `casts up to tier ${n} magic` : 'no magic in it'}</div>`); }
    return out.length ? `<div class="fc-traits">${out.join('')}</div>` : '';
  }

  // ------------------------------------------------------------------ input
  pickCell(cx, cy) {
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((cx / window.innerWidth) * 2 - 1, -(cy / window.innerHeight) * 2 + 1), this.r.camera);
    for (const [uid, m] of this.models) {
      if (m.userData.dead) continue;
      if (ray.intersectObject(m, true).length) { const u = this.b.units.find((v) => v.uid === uid && v.alive); if (u) return [u.x, u.z]; }
    }
    const hit = ray.intersectObject(this.tiles)[0];
    if (hit && hit.instanceId != null) return [hit.instanceId % this.b.grid.w, Math.floor(hit.instanceId / this.b.grid.w)];
    return null;
  }
  onClick(cx, cy, touch, button) {
    if (!this.b || this.over) return;
    if (button === 2) { this.cancel(); return; }
    const cell = this.pickCell(cx, cy);
    if (!cell) return;
    if (this.busy || !this.mine(this.cur) || this.auto) { const t = this.b.unitAt(cell[0], cell[1]); if (t) this.inspectUnit(t); return; }
    this.onCell(cell[0], cell[1], touch);
  }
  // On touch screens the first tap previews and the second commits; with a mouse, hovering previews.
  confirmTap(x, z, touch) {
    if (!touch) return true;
    const k = x + ',' + z;
    if (this.pending === k) return true;
    this.pending = k;
    this.hoverKey = null;
    this.onHover([x, z]);
    return false;
  }
  onCell(x, z, touch) {
    const u = this.cur, b = this.b;
    const key = x + ',' + z;
    const t = b.unitAt(x, z);
    if (this.mode === 'idle') {
      this.hoverKey = null; this.onHover([x, z]);
      const kind = this.hl.get(key);
      if (kind === 'attack') { if (!this.confirmTap(x, z, touch)) return; this.order({ op: 'act', uid: u.uid, id: 'attack', x, z }); return; }
      if (kind === 'engage') {
        if (!this.confirmTap(x, z, touch)) return;
        const ap = this.approach(u, t);
        if (!ap) return;
        this.order({ op: 'engage', uid: u.uid, mx: ap.n.x, mz: ap.n.z, x, z });
        return;
      }
      if (kind === 'move') { if (!this.confirmTap(x, z, touch)) return; this.order({ op: 'move', uid: u.uid, x, z }); return; }
      if (t && b.hostile(u, t) && !u.acted) {
        const c = this.closeIn(u, t);
        if (c) { if (!this.confirmTap(x, z, touch)) return; this.order({ op: 'move', uid: u.uid, x: c.n.x, z: c.n.z }); return; }
      }
      if (t) this.inspectUnit(t);
      return;
    }
    if (this.mode === 'target') {
      if (this.hl.get(key) !== 'target') { this.cancel(); return; }
      const { ab, item, charge } = this.sel;
      const A = ABILITIES[ab];
      const big = (A && (A.aoe || A.line || A.cone) && A.target !== 'self') || (item && ITEMS[item].use.aoe);
      if (big || touch) { if (!this.confirmTap(x, z, touch)) return; }
      this.order(item ? { op: 'item', uid: u.uid, id: item, x, z } : { op: 'act', uid: u.uid, id: ab, x, z, ...(charge ? { charge } : {}) });
    }
  }
  // charge: how many turns a Spiritualist's prayer or chant gathers (rpg/worship.js); it is asked for first.
  choose(ab, item, charge) {
    const u = this.cur;
    if (!u || this.busy) return;
    if (item) {
      const U = ITEMS[item].use;
      if (U.flee) { this.order({ op: 'item', uid: u.uid, id: item, x: u.x, z: u.z }); return; }
    } else {
      const A = ABILITIES[ab];
      const why = this.b.canUse(u, ab);
      if (why) { this.toast(why); return; }
      if (A.worship) {
        if (A.fixed) charge = A.fixed;
        if (!charge) { this.sel = { ab }; this.mode = 'charge'; this.pending = null; this.fc.classList.add('hidden'); this.clearTiles(true); this.renderUI(); return; }
        if (!this.b.worshipCharges(u, ab).find((c) => c.n === charge)?.ok) { this.toast('Not enough MP'); return; }
      }
      const n = domainOf(A) && this.b.clashNote(u, ab);
      if (n?.bad && this.sureOf !== u.uid + ab + this.b.turn) { this.sureClash(u, ab, n); return; }
      if (A.target === 'self') { this.order({ op: 'act', uid: u.uid, id: ab, x: u.x, z: u.z, ...(charge ? { charge } : {}) }); return; }
    }
    this.sel = { ab, item, charge };
    this.mode = 'target';
    this.pending = null; this.hoverKey = null;
    const cells = this.showTargets();
    if (!cells.length) { this.toast('No valid targets in range. Move closer first.'); this.cancel(); return; }
    if (cells.length === 1 && !this.touch) { this.hoverKey = null; this.onHover(cells[0]); }
    this.renderUI();
  }
  // A domain that would likely lose the clash it starts: said before it is spent
  sureClash(u, ab, n) {
    const b = this.b, turn = b.turn;
    const el = document.createElement('div'); el.className = 'bt-parley';
    el.innerHTML = `<div class="bt-parley-in"><h3>${esc(ABILITIES[ab].name)}</h3><p>${esc(n.text)}</p><div class="bt-parley-b"><button class="btn primary" data-k="no">Not now</button><button class="btn" data-k="go">Open it anyway</button></div></div>`;
    this.root.appendChild(el); this.sfx('alert');
    el.addEventListener('click', (ev) => {
      const k = ev.target.closest('button')?.dataset.k;
      if (!k && ev.target !== el) return;
      el.remove();
      if (k !== 'go' || this.b !== b || b.turn !== turn || this.cur !== u) return;
      this.sureOf = u.uid + ab + turn; this.choose(ab);
    });
  }
  cancel() {
    if (!this.cur || this.busy || this.over) return;
    this.sel = null; this.pending = null; this.hoverKey = null; this.mode = 'idle';
    this.fc.classList.add('hidden');
    this.showIdle(); this.renderUI();
  }
  endTurnCmd() {
    const u = this.cur;
    if (!u || this.busy || !this.mine(u)) return;
    this.order({ op: 'end', uid: u.uid });
  }
  overwatch() {
    const u = this.cur;
    if (!u || this.busy || !this.mine(u) || !this.b.canOverwatch(u)) return;
    this.order({ op: 'overwatch', uid: u.uid });
  }
  // A Spiritualist lets the prayer or chant gathering go (its MP is lost; a turn it took is given back).
  stopWorship() {
    const u = this.cur;
    if (!u || this.busy || !this.mine(u) || !this.b.canStopWorship(u)) return;
    this.order({ op: 'break', uid: u.uid });
  }
  // On a turn a prayer kneels on, the player still gets the turn: to keep praying (end it) or to stop.
  keepsKneeling(u) { return !!u.worship && u.worship.began !== this.b.turn && u.controlled && this.mine(u) && !this.auto && !this.b.charmed(u); }
  autoTurn() {
    const u = this.cur;
    if (!u || this.busy || !this.mine(u)) return;
    this.order({ op: 'ai', uid: u.uid });
  }
  flee() {
    const u = this.cur;
    if (!u || this.busy || !this.mine(u)) return;
    if (!this.b.canFlee) { this.toast('You cannot flee from this battle!'); return; }
    this.order({ op: 'flee', uid: u.uid });
  }
  // the skills the panel offers: not the plain attack, field-only spells or passives, and not what this unit's gear
  // (or body) rules out for the whole fight (the owner: "if i cant use the skill because im wearing wrong equipment
  // then it shouldnt even be visible here"); what is only out of reach now (MP, cooldown, used) still shows, greyed
  skillList(u) { return u.abilities.filter((id) => id !== 'frame_exit' && id !== 'attack' && ABILITIES[id] && !ABILITIES[id].fieldOnly && ABILITIES[id].kind !== 'passive' && !this.b?.outOfReach?.(u, id)); }
  keys() {
    const inp = this.g.input, u = this.cur;
    if (inp.was('q')) this.camYawT += Math.PI / 4;
    if (inp.was('e')) this.camYawT -= Math.PI / 4;
    if (!u || !this.mine(u) || this.auto || this.busy || this.over) return;
    if (inp.was('Escape') || inp.was('Backspace')) { this.cancel(); return; }
    if (this.mode === 'charge') {
      for (const n of [1, 2, 3]) if (inp.was(String(n))) { this.choose(this.sel.ab, null, n); return; }
      if (inp.was(' ')) this.cancel();
      return;
    }
    const list = this.mode === 'idle' && this.shown ? this.shown : this.skillList(u);
    for (let i = 0; i < 9; i++) if (inp.was(String(i + 1)) && list[i]) { this.choose(list[i]); return; }
    if (this.mode === 'idle' && (inp.was('[') || inp.was(']'))) { this.stepCat(u, inp.was(']') ? 1 : -1); return; }
    if (inp.was(' ')) { if (this.mode === 'target') this.cancel(); else this.endTurnCmd(); return; }
    if (inp.was('o')) { this.overwatch(); return; }
    if (inp.was('i')) { this.mode = this.mode === 'items' ? 'idle' : 'items'; this.renderUI(); return; }
    if (inp.was('Tab')) {
      // cycle through targets you can hit right now
      const cells = this.mode === 'target' ? [...this.hl.entries()].filter(([, k]) => k === 'target').map(([k]) => k.split(',').map(Number)) : this.b.targetCells(u, 'attack');
      if (!cells.length) return;
      this.tabI = ((this.tabI ?? -1) + 1) % cells.length;
      const c = cells[this.tabI];
      this.hoverKey = null; this.onHover(c); this.tabCell = c;
      this.camCenter = this.wpos(c[0], c[1]); this.pan.set(0, 0, 0);
      return;
    }
    if (inp.was('Enter') && this.tabCell) { this.onCell(this.tabCell[0], this.tabCell[1], false); this.tabCell = null; }
  }

  // ------------------------------------------------------------------ choreography
  // What a unit looks like on screen: while events are being played (or wait to be), the state as of the last
  // event shown, not the rules' final numbers, so bars and statuses change when the hit lands, not before.
  sv(u) { return ((this.playing > 0 || this.b?.events.length) && this.disp?.[u.uid]) || u; }
  async play(events) {
    this.playing = (this.playing || 0) + 1;
    try { await this.playEvents(events); } finally { this.playing--; }
    if (!this.playing && !this.b?.clash?.F) this.clashV?.leave(); // (a clash that waits for a choice stays on the page)
    if (this.b && !this.playing) this.disp = this.b.snap(); // caught up: shown = actual
    if (this.b && !this.skip) this.renderUI();
  }
  async playEvents(events) {
    for (let i = 0; i < events.length; i++) {
      if (!this.b || this.skip) return;
      const e = events[i];
      // An area blow (a fireball, a whirlwind, a mass heal) lands on everyone in it at once: each target's own
      // events play in order, all targets together, so every number pops as the blast hits.
      if (this.actCtx?.area && !VOLLEY_END.has(e.type)) {
        let j = i;
        while (j < events.length && !VOLLEY_END.has(events[j].type)) j++;
        const chains = new Map();
        for (let k = i; k < j; k++) { const key = events[k].uid || '-'; if (!chains.has(key)) chains.set(key, []); chains.get(key).push(events[k]); }
        await Promise.all([...chains.values()].map(async (list) => { for (const x of list) { if (!this.b) return; await this.showOne(x, events, -1, true); } }));
        if (this.b && events[j - 1].snap) this.showSnap(events[j - 1].snap);
        i = j - 1;
        continue;
      }
      await this.showOne(e, events, i);
    }
    await this.settle();
  }
  // Show a snapshot of everyone (in order), or only one unit's part of it (when targets react side by side).
  showSnap(snap, uid) {
    const d = uid ? (snap[uid] ? { ...(this.disp || snap), [uid]: snap[uid] } : null) : snap;
    if (!d) return;
    const was = this.dispSig; this.disp = d; this.dispSig = this.sigOf(d);
    if (was !== this.dispSig) this.renderUI();
  }
  // One event drawn. Whatever goes wrong with the drawing of it, the fight goes on: what it did is shown as done (its bars
  // and numbers), and the next is drawn. (A fault left to run would leave the view busy for good, and the fight stuck.)
  async showOne(e, events, i, side = false) {
    try { await this.playOne(e, events, i, side); } catch (err) {
      if (!this.b) return; // (the battle was left while it was being drawn)
      console.error(`Battle: "${e.type}${e.ability ? ' ' + e.ability : ''}" could not be drawn.`, err);
      this.cine.cut(); if (e.snap) this.showSnap(e.snap, side ? e.uid || '-' : null);
    }
  }
  async playOne(e, events, i, side = false) {
    // a blow's swing, shot or missile comes first; its bar change and number come when it lands
    if (e.blow != null) await this.followUp(e);
    if (!this.b) return;
    if (e.snap) this.showSnap(e.snap, side ? e.uid || '-' : null);
    if (e.text) this.log(esc(e.text), e);
    const said = this.talk.hear(e);
    if (e.type === 'clash' && !this.skip && this.cine.on()) { this.clashSaid = said; said.duet = said.length === 2 && !!this.talk.duo()?.foes; } // (said on the page of it: clashview.js show)
    else for (const x of said) this.speech.push(x);
    const m = e.uid && this.models.get(e.uid);
    const u = e.uid && this.unit(e.uid);
    switch (e.type) {
      case 'move': await this.settle(); if (m) await this.runPath(m, e.path); break;
      case 'push': if (m) await this.pushAnim(m, e.path); break;
      case 'teleport': await this.settle(); if (m) await this.blink(m, e.x, e.z, e.fx); break;
      case 'act': { const prev = e.react === 'counter' ? this.actCtx : null; await this.settle(); await this.playAct(e, events, i, prev); break; }
      case 'damage': await this.onDamage(e, m, u); break;
      case 'miss': await this.onMiss(e, m); break;
      case 'block': if (m) { this.sfx('block', {}, m); playAction(m, 'block', 0.45); this.vfx.hit(this.chest(m), 'blunt', { blocked: true }); this.callout(m, 'Block', 'react'); this.hitstop(0.05); this.shake(0.1); } break;
      // Trap Trick's umbrella turns it back (rpg/trickery.js tkReflect): it flashes on her, and flies back at its sender
      case 'reflect': if (m) { const sm = this.models.get(e.src); this.sfx('deflect', {}, m); playAction(m, 'block', 0.4); this.vfx.hit(this.chest(m), 'pierce', { blocked: true }); this.vfx.glow(this.chest(m), 1.1, 0xbfe0ff, 0.35); this.callout(m, 'Reflect', 'react'); if (sm && sm !== m) await this.vfx.orb(this.chest(m), this.chest(sm), 0xbfe0ff, { size: 0.5, speed: 1.3 }); } break;
      case 'deflect': if (m) { this.cine.land(e); this.sfx('deflect', {}, m); playAction(m, 'block', 0.35); this.vfx.hit(this.chest(m), 'pierce', { blocked: true }); this.callout(m, 'Deflect', 'react'); } await this.wait(this.missileGap() ?? 0.12); break;
      case 'infinity': if (m) await this.onInfinity(e, m); break;
      case 'wcard': if (m) await this.onHeldCard(e, m); break;
      case 'absorb': if (m) { this.sfx('shield', {}, m); this.vfx.glow(this.chest(m), 1.6, 0x7ab0ff, 0.35); this.float(m, `(${e.amount})`, 'absorb'); } break;
      case 'ward': if (m) { this.sfx('shield', {}, m); this.vfx.buff(m.position, 0xfff0a0); this.float(m, `+${e.amount} ward`, 'absorb'); } await this.wait(0.1); break;
      case 'heal': if (m) { this.sfx('heal', {}, m); this.vfx.heal(m.position); this.float(m, `+${e.amount}`, 'heal'); } await this.wait(0.08); break;
      case 'immune': if (m) this.float(m, 'No effect', 'miss'); await this.wait(0.14); break;
      case 'resist': if (m) this.float(m, 'Resisted', 'miss'); await this.wait(0.08); break;
      case 'status': if (m) this.onStatus(e, m); await this.wait(0.06); break;
      case 'death': await this.onDeath(e, m, u); break;
      case 'revive': await this.settle(); if (m) await this.onRevive(e, m); break;
      case 'morph': if (m && u) await this.onMorph(e, m, u); break;
      case 'eclipse': if (m) await this.onEclipse(e, m); break;
      case 'hellmouth': if (m) await this.onHellmouth(e, m); break;
      case 'wave': this.sfx('alert'); this.banner(e.side === 'enemy' ? 'More of them' : 'Help is here', 'Reinforcements', 'turn'); await this.wait(0.4); break;
      case 'rout': {
        this.sfx(e.side === 'enemy' ? 'start' : 'alert'); this.banner(e.side === 'enemy' ? 'Their line breaks!' : 'Our line breaks!', 'Rout', e.side === 'enemy' ? 'victory' : 'defeat'); this.shake(0.2);
        // the battle is won the moment their line breaks, so nobody takes another turn: show the whole broken line
        // turning and running for its edge of the field (the battle's own data is not touched)
        if (e.side === 'enemy') {
          await this.settle();
          let n = 0;
          for (const r of this.b.units) {
            const rm = r.alive && r.side === 'enemy' && r.statuses.some((s) => s.id === 'rout') && this.models.get(r.uid);
            if (rm) { const run = r; setTimeout(() => rm.parent && this.runOff(rm, run), n++ * 90); }
          }
        }
        await this.wait(0.8); break;
      }
      case 'flee': if (m && e.run) { await this.runOff(m, u); break; } // falls through: vanish
      case 'vanish': if (m) { this.sfx('vanish', {}, m); this.vfx.burst(this.chest(m), 18, { col: [0x8a8a90, 0x5a5a60], glow: false, speed: 1.5, up: 1, g: -0.5, life: 0.8, size: 0.16, size1: 0.3 }); this.removeModel(e.uid); } await this.wait(0.15); break;
      case 'summon': await this.settle(); await this.onSummon(e); break;
      // swallowed whole (Swallow Whole) or slipped inside a foe (Possession): off the field until let out (rpg/racial.js)
      case 'stow': if (m && e.host === e.uid) { await this.settle(); await this.warpOut(m, 'garden'); m.visible = false; m.userData.stowed = m.userData.wasStowed = true; m.userData.gardenOut = true; for (const [, o] of this.models) if (o.userData.on === e.uid) o.userData.on = null; m.userData.on = null; break; }
        if (m) { await this.settle(); this.vfx.burst(this.chest(m), 16, { col: [0x6ad08a, 0x2a6a3a], glow: false, speed: 1.4, up: 0.6, g: -0.4, life: 0.6, size: 0.16, size1: 0.3 }); m.userData.stowed = m.userData.wasStowed = true; for (const [, o] of this.models) if (o.userData.on === e.uid) o.userData.on = null; m.userData.on = null; } await this.wait(0.2); break;
      case 'unstow': if (m && m.userData.gardenOut) { m.userData.gardenOut = false; m.userData.stowed = false; m.userData.wasStowed = false; m.position.copy(this.wpos(e.x, e.z)); await this.warpIn(m, 'garden'); break; }
        if (m) { m.userData.stowed = false; m.visible = true; m.userData.wasStowed = false; m.position.copy(this.wpos(e.x, e.z)); this.vfx.burst(this.chest(m), 16, { col: [0x6ad08a, 0x2a6a3a], glow: false, speed: 1.6, up: 0.8, g: -0.4, life: 0.6, size: 0.16, size1: 0.3 }); } await this.wait(0.25); break;
      // Mount: the rider climbs onto the beast's back and rides there (update: a rider sits on its beast)
      case 'mount': { const bm = this.models.get(e.beast); if (m && bm) { await this.settle(); const a = m.position.clone(), to = bm.position.clone(); to.y += (bm.userData.height || 1.6) * 0.55; await this.tween(0.3, (k) => { m.position.lerpVectors(a, to, k); m.position.y += Math.sin(k * Math.PI) * 0.6; }); m.userData.on = e.beast; } break; }
      case 'dismount': if (m) { const bm = this.models.get(m.userData.on); m.userData.on = null; m.position.copy(bm ? bm.position : this.wpos(u?.x ?? 0, u?.z ?? 0)); } break;
      case 'arrive': await this.settle(); await this.onArrive(e); break;
      case 'skip': if (m) this.float(m, (STATUS_NAMES[u?.statuses.find((s) => ['stun', 'sleep', 'charm', 'frozen', 'shutdown', 'engulfed', 'possessed'].includes(s.id))?.id] || 'Skips') + '', 'status'); await this.wait(0.35); break;
      case 'callout': if (m) this.callout(m, e.label, 'gold'); await this.wait(0.1); break;
      case 'castbreak': if (m) { this.spec.castBroken(m, e.ability); this.sfx('shatter', {}, m); this.callout(m, e.label, 'crit'); this.shake(0.3); this.hitstop(0.08); } await this.wait(0.35); break; // (rpg/supercast.js)
      // Ainz's clock over someone (rpg/tombarts.js): it opens, goes round a step each of their turns, and strikes
      case 'toll': if (m) {
        const p = m.position.clone(), d = this.r.camera.position.clone().sub(p).setY(0).normalize(), at = (n) => 1 - n / e.of, end = !e.left;
        p.y += (m.userData.height || 1.8) + (end ? 2.3 : 1.75); // (over their name, not on it)
        if (end) { await this.settle(); this.spec.dusk(0.7, 1.5); }
        this.spec.F.clock(p, d, end ? 1.25 : 0.7, EL.gold, end ? 1.5 : 1.15, { from: at(end ? 1 : e.tick ? Math.min(e.of, e.left + 1) : e.left), to: at(e.left) });
        this.sfx('bell', {}, m);
        this.callout(m, end ? 'Time is up' : e.left === 1 ? 'Last round' : `${e.left} rounds left`, end ? 'crit' : 'gold');
        await this.wait(end ? 0.95 : e.tick ? 0.4 : 0.22);
      } break;
      // a fight that drags on: everyone hits harder from here (rpg/combat.js RAMP)
      case 'ramp': this.sfx('alert'); this.banner(`All damage +${e.pct}%`, 'The fight drags on', 'ramp'); this.renderUI(); await this.wait(0.5); break;
      // a guardian's own words, and the turns of its fight (rpg/bossrules.js)
      case 'say': if (m) this.speak(m, e.line); await this.wait(0.35); break;
      case 'clash': this.hush = true; try { await this.clashV.show(e, this.clashSaid || []); } finally { this.hush = false; this.clashSaid = null; } break; // domain against domain (game/clashview.js)
      case 'phase': if (e.shown || (e.dom === 'open' && await this.openWorld(e))) break;
        this.sfx('alert'); this.banner(e.title, e.sub || '', 'turn'); this.syncGround(); await this.wait(0.45); break;
      case 'react': await this.onReact(e, m); break;
      case 'arc': { const from = this.models.get(e.from); if (m && from) { this.sfx('hit', { dtype: 'lightning' }, m); this.vfx.bolt(this.chest(from), this.chest(m), ELEM.lightning, 0.3); this.callout(m, 'Shock', 'react'); } await this.wait(0.1); break; }
      case 'ground': if (e.dom === 'close' && !e.shown && this.domain === (this.worlds[e.world] || this.wonder)) await this.domain.close(); this.syncGround(); break;
      case 'end': await this.settle(); break;
      default: break;
    }
    if (this.crowd && !this.skip) this.crowdHears(e);
  }
  sigOf(snap) { return Object.entries(snap).map(([k, v]) => `${k}:${Math.round(v.hp)},${Math.round(v.mp || 0)},${Math.round(v.sp || 0)},${v.fury | 0},${v.combo?.n || 0},${v.casting ? v.casting.took : ''},${v.alive ? 1 : 0},${v.statuses.map((x) => x.id + x.turns).join('.')}`).join('|'); }
  // attackers that lunged in step back to their cell
  async settle() {
    if (!this.lunged.length) { this.actCtx = null; return; }
    const ms = this.lunged.splice(0);
    this.actCtx = null;
    await Promise.all(ms.map((m) => { const from = m.position.clone(), home = m.userData.home; if (!home) return null; return this.tween(0.16, (k) => m.position.lerpVectors(from, home, k * k * (3 - 2 * k))); }));
  }
  async runPath(m, path) {
    if (path.length < 2) return;
    const pts = path.map(([x, z]) => this.wpos(x, z));
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => p.clone().setY(0)), false, 'centripetal', 0.5);
    const n = path.length - 1;
    const u = this.unit([...this.models].find(([, v]) => v === m)?.[0]);
    if (u && u === this.cur) this.camCenter = pts[pts.length - 1].clone();
    m.userData.anim = 'run';
    const last = m.position.clone();
    await this.tween(n / 5.6 + 0.04, (k) => {
      const p = curve.getPointAt(Math.min(1, k));
      const fi = k * n, i = Math.min(n - 1, Math.floor(fi)), f = fi - i;
      const ya = pts[i].y, yb = pts[i + 1].y, step = Math.abs(yb - ya) > 0.5;
      p.y = ya + (yb - ya) * (step ? f * f * (3 - 2 * f) : f) + (step ? Math.sin(f * Math.PI) * 0.55 : Math.abs(Math.sin(f * Math.PI)) * 0.04);
      const dx = p.x - last.x, dz = p.z - last.z;
      if (dx * dx + dz * dz > 1e-5) m.userData.yawT = Math.atan2(dx, dz);
      m.position.copy(p); last.copy(p);
      if (Math.random() < 0.12) this.vfx.dust(p.clone().setY(p.y + 0.05), 1, { speed: 0.6 });
    });
    m.position.copy(pts[pts.length - 1]);
    m.userData.anim = null;
  }
  // Mother Ninepins' balls (rpg/gunrules.js): over and over along the way they go, r their radius
  async rollAnim(m, pts, r) {
    const b = m.userData.rig.body, axis = new THREE.Vector3(), q = new THREE.Quaternion();
    this.sfx?.('mine', {}, m);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], c = pts[i], d = Math.hypot(c.x - a.x, c.z - a.z) || 1; let was = 0;
      axis.set((c.z - a.z) / d, 0, -(c.x - a.x) / d).applyAxisAngle(new THREE.Vector3(0, 1, 0), -m.rotation.y);
      await this.tween(0.13, (k) => { m.position.lerpVectors(a, c, k); q.setFromAxisAngle(axis, ((k - was) * d) / r); was = k; b.quaternion.premultiply(q); });
      this.vfx.dust(m.position.clone().setY(m.position.y + 0.05), 1, {});
    }
    m.position.copy(pts[pts.length - 1]);
  }
  async pushAnim(m, path) {
    const pts = path.map(([x, z]) => this.wpos(x, z)), roll = m.userData.rig?.roll;
    if (roll) return this.rollAnim(m, pts, roll);
    this.callout(m, 'Knockback', 'react');
    playAction(m, 'stagger', 0.5);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b2 = pts[i];
      await this.tween(0.1, (k) => { m.position.lerpVectors(a, b2, k); if (b2.y < a.y) m.position.y = a.y + (b2.y - a.y) * k * k; this.vfx.dust(m.position.clone().setY(m.position.y + 0.05), 1, { speed: 1 }); });
    }
    m.position.copy(pts[pts.length - 1]);
  }
  // A teleport on the field (render/warp.js): drawn up into a thread of light and gone, a streak across, and drawn
  // back out of the light where it lands. style: the magic's look (arcane, cards, garden, grin, shadow, gate).
  async blink(m, x, z, style = 'arcane') {
    const from = this.chest(m);
    await this.warpOut(m, style);
    m.position.copy(this.wpos(x, z));
    warpStreakFx(this.vfx, this.r.scene, from, this.chest(m), style);
    await this.wait(WARP_GAP);
    await this.warpIn(m, style);
  }
  async warpOut(m, style = 'arcane') {
    const ud = m.userData, s0 = ud.warpS0 || (ud.warpS0 = m.scale.clone());
    this.sfx('vanish', {}, m);
    warpOutFx(this.vfx, this.r.scene, m.position.clone(), ud.height || 1.8, style, this.r.camera);
    await this.tween(WARP_OUT, (k) => { const w = warpShape(k, true); m.scale.set(s0.x * w.sx, s0.y * w.sy, s0.z * w.sx); ud.spin = w.spin; });
    m.visible = false; ud.spin = 0; m.scale.copy(s0);
  }
  async warpIn(m, style = 'arcane') {
    const ud = m.userData, s0 = ud.warpS0 || m.scale.clone();
    m.scale.set(s0.x * 0.03, s0.y * 1.35, s0.z * 0.03); m.visible = true;
    this.sfx('summon', {}, m);
    warpInFx(this.vfx, this.r.scene, m.position.clone(), ud.height || 1.8, style);
    await this.tween(WARP_IN, (k) => { const w = warpShape(k, false); m.scale.set(s0.x * w.sx, s0.y * w.sy, s0.z * w.sx); ud.spin = w.spin; });
    m.scale.copy(s0); ud.spin = 0; ud.warpS0 = null;
  }
  frameShot(a, b, hold = 1.4) {
    const c = a.clone().add(b).multiplyScalar(0.5);
    this.shot = { center: c, dist: Math.max(6.5, Math.min(this.camDist, a.distanceTo(b) * 1.3 + 5.5)), until: this.clock + hold };
  }
  // Somebody's world opens over the field (game/domain.js and what is made after it); one gives way to the other. False
  // where the scene is not shown (Settings, or a fight being skipped): the banner says it then.
  async openWorld(e) {
    const D = this.worlds[e.world] || this.wonder;
    if (this.domain !== D && this.domain.on) await this.domain.close();
    this.domain = D; this.sfx('alert');
    this.hush = true; // (nobody talks over it)
    const over = this.clashV.el; // (won from another domain: the picture of that lies over it until the new world stands)
    if (over) { const see = () => { if (this.clashV.el !== over) return; if (D.on) this.clashV.leave(); else requestAnimationFrame(see); }; see(); }
    try { if (!(await D.open(e.uid, e.title))) return false; } finally { this.hush = false; this.clashV.leave(); }
    this.syncGround();
    return true;
  }
  async playAct(e, events, i, prev = null) {
    const u = this.unit(e.uid), m = this.models.get(e.uid);
    if (!m || !u) return;
    const ab = ABILITIES[e.ability] || {};
    const tm = e.tuid ? this.models.get(e.tuid) : null;
    const tp = tm ? tm.position.clone() : this.wpos(e.tx, e.tz);
    const out = [];
    for (let j = i + 1; j < events.length && events[j].type !== 'act'; j++) out.push(events[j]);
    const first = out.find((x) => ['damage', 'miss', 'block', 'deflect', 'reflect', 'immune', 'infinity'].includes(x.type) && x.uid !== e.uid && !x.fall && !x.back && !x.slide && !x.hurl);
    const missed = first && (first.type === 'miss' || first.type === 'deflect');
    // what Infinity stops (rpg/infinity.js) gets as far as the air in front of him, and is drawn as far as that
    if (first?.type === 'infinity' && first.uid === e.tuid && tm !== m) { e.stop = m.position.clone().sub(tp).setY(0); const L = e.stop.length() || 1; e.stop.multiplyScalar(Math.min(1.05, L * 0.55) / L); }
    this.stopBy = e.stop || null;
    this.frameShot(m.position, tp);
    if (e.gather) return this.superBeginAct(e, m, tm, tp, ab); // the circles go up; it goes off later
    // a clutch moment, or a great skill: the camera comes down close for it (game/battlecine.js)
    // (a domain expansion that strikes everyone in it: the world opens first, and the blows fall inside it, with no second
    // scene for the skill's name)
    const dom = ab.domain && out.find((x) => x.type === 'phase' && x.dom === 'open' && !x.shown);
    if (dom && await this.openWorld(dom)) { dom.shown = true; for (const x of out.slice(0, out.indexOf(dom))) if (x.dom === 'close') x.shown = true; } // (what stood there before is gone with it)
    if (!dom && this.clashV.el && domainOf(ab)) return; // (it has just been seen to win: straight on to the world itself)
    const moment = dom?.shown ? null : this.cine.plan(e, out);
    if (moment && this.cine.shot?.kind === 'big') { if (tm !== m && (Math.abs(tp.x - m.position.x) + Math.abs(tp.z - m.position.z) > 0.1)) m.userData.yawT = Math.atan2(tp.x - m.position.x, tp.z - m.position.z); const own = tm === m || ab.target === 'self'; await (this.spec.on() ? this.spec.gather(u, m, e.ability, ab, own) : this.gatherFx(u, m, ab, own)); this.cine.release(); }
    if (e.react) this.callout(m, e.react === 'zoc' ? 'Free strike' : e.react === 'counter' ? 'Counter' : e.react === 'ward' ? 'Kept off' : 'Overwatch', 'react');
    if (tm !== m && (Math.abs(tp.x - m.position.x) + Math.abs(tp.z - m.position.z) > 0.1)) m.userData.yawT = Math.atan2(tp.x - m.position.x, tp.z - m.position.z);
    this.actCtx = { uid: e.uid, n: 0, kind: null, anim: null, m, prev, area: !!(ab.aoe || ab.line || ab.cone || (e.ability === 'item' && e.aoe)) };
    if (e.ability === 'item') return this.itemAct(e, m, tm, tp);
    if (ab.flask) return this.flaskAct(e, m, tm, tp, ab);
    if (e.anim === 'attack') return this.meleeAct(e, u, m, tp, ab);
    if (e.anim === 'shoot') return this.shotAct(e, u, m, tm, tp, missed);
    if (e.worship && !e.land) return this.worshipBeginAct(e, u, m, ab);
    return this.spellAct(e, u, m, tm, tp, ab, out);
  }
  // Super-tier magic begun (rpg/supercast.js): the dome of circles goes up round its caster and stays there (spectacle.js
  // castDomes) till it goes off or comes apart; its name over their head, and the ground it is meant for lit once.
  async superBeginAct(e, m, tm, tp, ab) {
    if (tm !== m && (Math.abs(tp.x - m.position.x) + Math.abs(tp.z - m.position.z) > 0.1)) m.userData.yawT = Math.atan2(tp.x - m.position.x, tp.z - m.position.z);
    this.spec.light1(m, e.ability, ab, 0.9, this.castAct(m, ab, 1.1, { self: true, hold: 0.9 }));
    this.sfx('cast', { dtype: ab.dtype || 'arcane' }, m);
    this.callout(m, `Casting ${ab.name}`, 'gold');
    this.vfx.glow(this.chest(m), 2.2, this.abCol(ab), 0.9, { a: 0.7 });
    if (ab.target !== 'self') this.vfx.ring(tm && tm !== m ? tm.position : this.wpos(e.tx, e.tz), 0.3, (ab.aoe || 0) + 0.9, this.abCol(ab), 0.9);
    await this.wait(0.9);
  }
  // A Spiritualist kneels to pray, or begins to sing and dance (rpg/worship.js): it lands later (spellAct then).
  async worshipBeginAct(e, u, m, ab) {
    const chant = e.worship === 'chant', col = chant ? ELEM.sonic : ELEM.holy;
    this.spec.light1(m, e.ability, ab, 0.55, this.castAct(m, ab, 0.9, { self: true, hold: 0.55 }));
    if (this.spec.on()) this.spec.pray(m, ab, e.ability, chant);
    this.vfx.glow(this.chest(m), 1.3, col, 0.5);
    if (chant) { this.sfx('song', { down: false }, m); this.vfx.notes(m.position, col, 14); }
    else { this.sfx('chant', {}, m); this.vfx.burst(m.position.clone().setY(m.position.y + 0.2), 14, { col: [0xfff0b0, 0xffffff], speed: 0.6, up: 1.2, g: -0.4, life: 1, size: 0.06 }); }
    if (ab.target === 'cell') this.vfx.ring(this.wpos(e.tx, e.tz), 0.3, (ab.aoe || 1) + 0.9, col, 0.6);
    await this.wait(0.45);
  }
  // The colour of a skill's magic: its element, or its school's.
  abCol(ab) { return ELEM[ab.dtype !== 'weapon' && ab.dtype] || { divine: ELEM.holy, nature: ELEM.nature, song: ELEM.sonic, spirit: ELEM.spirit, necro: ELEM.negative, trick: 0xe86ad8, martial: 0xffd27a, ki: 0x9af0ff, racial: 0xffb070, worship: ELEM.holy, alchemy: 0x9aff3a, monster: 0xff7060 }[ab.school] || ELEM.arcane; }
  // A great skill gathers (game/battlecine.js): its name cut in across the screen while the camera circles its user,
  // its colour gathering at their feet and in the air round them.
  async gatherFx(u, m, ab, self) {
    const col = this.abCol(ab), p = m.position.clone(), L = 1.2 * this.cine.sc();
    this.castAct(m, ab, 1.1, { self, hold: L });
    this.sfx('cast', { dtype: ab.dtype || 'arcane' }, m);
    this.vfx.ring(p, 0.2, 2.6, col, L, { inner: 0.9 });
    this.vfx.disc(p, 2.2, col, L, { a: 0.35, fadeIn: true });
    this.vfx.glow(this.chest(m), 2.6, col, L, { a: 0.7 });
    this.vfx.burst(p.clone().setY(p.y + 0.1), 46, { col: [col, 0xffffff], speed: 1.4, up: 2.4, g: -1.2, drag: 1, life: L, size: 0.07 });
    await this.cine.gather();
  }
  trailCol(u, ab) {
    if (ab.dtype && ab.dtype !== 'weapon' && ELEM[ab.dtype]) return ELEM[ab.dtype];
    if (this.b.has(u, 'flameblade')) return ELEM.fire;
    return u.kind === 'monster' && u.tags.includes('undead') ? 0xb0a0ff : 0xf4f4ff;
  }
  async meleeAct(e, u, m, tp, ab) {
    // a blow struck close with a gun or a bow in the hand is struck with the free one: nobody swings a pistol
    const free = (isGun(m.userData.weapon) || /^(bow|shuriken|kunai|flask)$/.test(m.userData.weapon || '')) && m.userData.rig?.kind === 'humanoid';
    const anim = free ? 'punch' : e.ability === 'shove' || /^shield_bash/.test(e.ability) ? 'thrust' : attackAnim(m);
    const dur = anim === 'smash' ? 0.52 : anim === 'punch' ? 0.5 : 0.42;
    const windup = anim === 'smash' ? 0.42 : anim === 'punch' ? 0.2 : 0.36;
    const home = m.position.clone();
    const dir = tp.clone().sub(home).setY(0);
    const dist = dir.length() || 1; dir.divideScalar(dist);
    const reach = Math.max(0, Math.min(e.charge ? 0.75 : 0.5, dist - 0.62) - (e.stop ? 0.42 : 0));
    playAction(m, free ? 'jab' : anim, dur, (e.offhand && !free) || (m.userData.shield && /^shield_bash/.test(e.ability)) ? { left: true } : {}); // the off-hand weapon swings from the left, and a shield is driven in from there
    await this.tween(dur * windup, (k) => m.position.copy(home).addScaledVector(dir, -0.09 * Math.sin(k * Math.PI / 2)));
    this.sfx('swing', { heavy: anim === 'smash' || /^whirlwind/.test(e.ability) }, m);
    await this.tween(0.07, (k) => m.position.copy(home).addScaledVector(dir, -0.09 + (reach + 0.09) * k));
    m.userData.home = home; this.lunged.push(m);
    const tm = e.tuid ? this.models.get(e.tuid) : null;
    // (the battle can be over and the view cleared while a blow was still being drawn)
    if (this.actCtx) Object.assign(this.actCtx, { kind: 'melee', anim, pose: free ? 'jab' : anim, dur, dir, col: this.trailCol(u, ab), reach, ab, id: e.ability, tm, tp, u });
    if (this.spec.on()) await this.spec.melee(m, dir, ab, e.ability, anim, tm, tp, reach, 0, u);
    else this.strikeFx(m, dir, anim, this.trailCol(u, ab), reach, /^whirlwind/.test(e.ability) || ab.aoe);
  }
  strikeFx(m, dir, anim, col, reach, spin) {
    const yaw = Math.atan2(dir.x, dir.z);
    const cp = m.position.clone().addScaledVector(dir, 0.35); cp.y += (m.userData.height || 1.8) * 0.55;
    if (spin) { this.vfx.slash(cp, yaw, col, { arc: 6.2, r: 1.3, life: 0.3, sweep: 1.5 }); return; }
    if (m.userData.rig?.kind === 'quad') { this.vfx.slash(cp.addScaledVector(dir, 0.2), yaw, 0xffffff, { arc: 1.2, r: 0.5, tilt: Math.PI / 2, life: 0.15 }); return; }
    if (anim === 'slash') this.vfx.slash(cp, yaw, col, { tilt: rnd(-0.6, 0.6), r: 0.95 });
    else if (anim === 'smash') this.vfx.slash(cp, yaw, col, { tilt: Math.PI / 2, arc: 1.7, r: 1.0, sweep: -1 });
    else if (anim === 'thrust') this.vfx.beam(cp.clone().addScaledVector(dir, -0.3), cp.clone().addScaledVector(dir, 0.75), col, 0.06, 0.12);
    else if (anim === 'punch') this.vfx.glow(cp.clone().addScaledVector(dir, 0.35), 0.5, 0xffe8c0, 0.12);
  }
  async shotAct(e, u, m, tm, tp, missed) {
    const w = e.ability==='frame_fire' || e.ability==='frame_gun' ? 'gatling' : m.userData.weapon, gun = w === 'gatling' || isGun(w);
    const S = shotOf(m, u, e.ability, ABILITIES[e.ability]), left = !!e.offhand; take(m, gun ? { kind: 'bullet' } : S, 0.36, left); // (render/shots.js: every weapon sends out what it is made for)
    await this.wait(gun ? 0.22 : 0.36);
    const dir = tp.clone().sub(m.position).setY(0).normalize();
    const from = m.position.clone().addScaledVector(dir, gun ? (w === 'rifle' ? 1.4 : LONG_GUNS.has(w) ? 1.15 : 0.75) : 0.3); from.y += (m.userData.height || 1.8) * (gun ? 0.72 : 0.68);
    const end = gun ? null : mouth(m, S, left); if (end) from.copy(end);
    const to = tm ? this.chest(tm) : tp.clone().setY(tp.y + 1); if (e.stop) to.add(e.stop);
    if (missed) to.add(new THREE.Vector3(rnd(-0.8, 0.8), rnd(0.3, 0.9), rnd(-0.8, 0.8))).addScaledVector(dir, 1.2);
    if (this.actCtx) Object.assign(this.actCtx, { kind: 'shot', gatling:w==='gatling', S, left, from, to: tm && !e.stop ? this.chest(tm) : to });
    const ab = ABILITIES[e.ability] || {}, sp = this.spec.on();
    if (sp && await this.spec.shot(m, from, to, tm, tp, ab, e.ability, e)) return;
    if (!this.vfx) return;
    // a repeater or an assault rifle: every shot of the burst (data/guns.js), the last of them waited for
    for (let n = e.ability === 'attack' ? (NEW_GUNS[w]?.shot.burst || 1) - 1 : 0, i = n; i > 0 && this.vfx; i--) { this.loose(m, from, to.clone().add(new THREE.Vector3(rnd(-0.22, 0.22), rnd(-0.2, 0.25), rnd(-0.22, 0.22))), tm); await this.wait(w === 'repeater' ? 0.2 : 0.075); if (w === 'repeater') playAction(m, 'shoot', 0.4); }
    if (!this.vfx) return;
    await this.loose(m, from, to, tm, S, left);
    if (sp && this.vfx) this.spec.shotLands();
  }
  // one missile from a held weapon: a ball from a gun (with its flash, smoke and report), a thrown star, a flask, and from
  // everything else what render/shots.js says of it (S)
  loose(m, from, to, tm, S = shotOf(m, null), left = false) {
    const w = m.userData.weapon;
    if (this.actCtx?.gatling || isGun(w)) { this.sfx('gunshot', { pistol: w === 'pistol', kind: w }, m); this.shake({ shotgun: 0.18, hand_cannon: 0.32, rifle: 0.14, gun: 0.12, repeater: 0.09 }[w] || 0.06); return this.vfx.bullet(from, to, { pistol: w === 'pistol' || w === 'revolver', kind: w }); }
    // a Ninja's shuriken or kunai (data/items.js thrown) leaves the hand
    if (w === 'shuriken' || w === 'kunai') { this.sfx('swing', {}, m); return this.vfx.thrown(from, to, { kind: w }); }
    // an Alchemist's brew (data/items.js BREWS): the flask arcs over and shatters in a burst of its colour
    if (w === 'flask') {
      const col = BREW_COL[m.userData.metal] || BREW_COL.blue;
      this.sfx('swing', {}, m);
      return this.vfx.orb(from, to, col, { size: 0.28, arc: 1.4 }).then(() => { this.sfx('shatter', {}, to); this.vfx.burst(to, 14, { col: [col, 0xffffff], speed: 2.5, g: 6, life: 0.5, size: 0.08, glow: false, floor: to.y - 1.1 }); });
    }
    if (S.kind === 'arrow') { this.sfx('bow', {}, m); this.sfx('arrow', {}, tm || m); return this.vfx.arrow(from, to); }
    if (S.kind === 'bullet') { this.sfx('gunshot', {}, m); return this.vfx.bullet(from, to, {}); } // (a turret)
    if (S.kind === 'notes' || S.kind === 'beat') this.sfx('song', { down: true }, m);
    else if (/^(hurl|cut|gust|stone|star|card|sword|bugs|feathers)$/.test(S.kind)) this.sfx('swing', { heavy: S.kind === 'hurl' }, m);
    else this.sfx('release', { dtype: S.el }, m);
    return fire(this.spec.F, m, from, to, S, left);
  }
  // Somebody calling on a skill or a spell: what they hold takes part in it (render/models.js chantPose), and T seconds in,
  // it is let go. o: self (on themself, or where they stand), hold (only gathered yet, for that long), did (gathered already).
  // Returns which way it is done, or null for a body that has its own way.
  castAct(m, ab, T, o = {}) {
    const type = this.castAnim(ab), to = o.self && ab.school !== 'martial' ? 'self' : 'at';
    if (!chantKind(m)) { playAction(m, type, o.hold ? 1.1 : 0.6 + (o.rk || 0) * 0.08); return null; }
    if (o.hold) playAction(m, type, o.hold + 0.45, { to, rel: Math.min(1, o.hold), hold: true });
    else { const rel = o.did ? 0.7 : T; playAction(m, type, rel + 0.5, { to, rel }); if (o.did) m.userData.act.t = rel - T; } // (gathered already: it is only let go)
    return to;
  }
  castTime(m, rk) { return (chantKind(m) ? [0.36, 0.42, 0.48, 0.62, 0.85] : [0.26, 0.3, 0.34, 0.5, 0.75])[rk]; }
  castAnim(ab) {
    if (ab.school === 'martial') return 'cheer';
    if (ab.school === 'divine') return 'raise';
    if (ab.school === 'nature' || ab.dtype === 'negative') return 'sweep';
    return 'channel';
  }
  async spellAct(e, u, m, tm, tp, ab, out) {
    ab = atReach(ab, u?.s); // (as far as it goes for them: data/reach.js)
    if (this.spec.on()) return this.spec.magic(e, u, m, tm, tp, ab, out);
    const col = ab.worship ? (ab.kind === 'heal' ? 0xfff0b0 : ELEM[ab.dtype] || (ab.worship === 'chant' ? ELEM.sonic : ELEM.holy)) : ab.kind === 'heal' ? (ab.school === 'spirit' ? ELEM.spirit : 0x9affb0) : ab.school === 'song' ? ELEM.sonic : ab.school === 'spirit' && !ab.power ? ELEM.spirit : ELEM[ab.dtype] || (ab.school === 'divine' ? ELEM.holy : ab.school === 'nature' ? ELEM.nature : ELEM.arcane);
    const self = tm === m || ab.target === 'self' || (e.tx === u.x && e.tz === u.z), T = this.castTime(m, 0), K = this.spec.light1(m, e.ability, ab, T, this.castAct(m, ab, T, { self }), true);
    const fwd = new THREE.Vector3(Math.sin(m.userData.yawT ?? m.rotation.y), 0, Math.cos(m.userData.yawT ?? m.rotation.y));
    const hand = this.chest(m).addScaledVector(fwd, 0.4);
    if (ab.school === 'divine') hand.y += 0.6;
    if (!K) this.vfx.charge(hand, col, 280);
    if (ab.school === 'song') { this.sfx('song', { down: !!ab.power || ab.target === 'enemy' }, m); this.vfx.notes(m.position, col); }
    else if (ab.school === 'spirit') this.sfx('chant', {}, m);
    else this.sfx('cast', { dtype: ab.kind === 'heal' ? 'heal' : ab.dtype }, m);
    await this.wait(T);
    if (K) { if (!self) K.tip(0, hand); K.loose(self ? null : fwd, self && ab.school === 'martial'); }
    if (ab.power && ab.kind !== 'heal' && ab.kind !== 'summon') this.sfx('release', { dtype: ab.dtype }, m);
    const area = ab.aoe || ab.line || ab.cone;
    const c = this.wpos(e.tx, e.tz);
    if (ab.kind === 'summon') { this.vfx.summon(c, col); await this.wait(0.3); return; }
    if (ab.kind === 'heal' || ab.kind === 'buff' || ((ab.kind === 'debuff' || !ab.power) && !ab.power)) {
      if (ab.target === 'self' && !ab.aoe) this.vfx.buff(m.position, col);
      else if (area) { this.vfx.ring(ab.target === 'self' ? m.position : c, 0.3, (ab.aoe || 1) + 0.9, col, 0.5); this.vfx.disc(ab.target === 'self' ? m.position : c, (ab.aoe || 1) + 0.6, col, 0.6, { a: 0.25, fadeIn: true }); }
      else if (tm && tm !== m && ab.kind !== 'heal') await this.vfx.orb(hand, this.chest(tm), col, { size: 0.55 });
      else if (tm && ab.kind === 'buff') this.vfx.buff(tm.position, col);
      if (ab.ground?.[0] === 'smoke') this.vfx.burst(m.position.clone().setY(m.position.y + 0.4), 30, { col: [0x9a9aa0, 0x7a7a80], glow: false, speed: 2, up: 1, g: -0.3, drag: 2, life: 1.2, size: 0.25, size1: 0.5 });
      await this.wait(0.15);
      return;
    }
    if (area) {
      const center = ab.target === 'self' ? m.position.clone() : c;
      this.vfx.disc(center, (ab.aoe || 0.5) + 0.6, col, 0.5, { a: 0.3, fadeIn: true });
      if (ab.dtype === 'lightning') { await this.wait(0.12); this.vfx.bolt(center.clone().setY(center.y + 10), center.clone().setY(center.y + 0.2), col, 0.4, { width: 0.14, jag: 1.6 }); this.vfx.glow(center.clone().setY(center.y + 1), 4, col, 0.25); }
      else if (ab.dtype === 'holy') { this.vfx.pillar(center, (ab.aoe || 0) + 0.7, 7, col, 0.6, { drop: true }); await this.wait(0.15); }
      else if (ab.target === 'self' || (e.tx === u.x && e.tz === u.z)) this.vfx.ring(m.position, 0.3, (ab.aoe || 1) + 0.9, col, 0.4);
      else if (ab.line || ab.cone) { const end = this.wpos(e.tx, e.tz).sub(m.position).setY(0).normalize().multiplyScalar(ab.line || ab.cone).add(m.position); end.y = hand.y; this.vfx.beam(hand, end, col, ab.cone ? 0.6 : 0.25, ab.cone ? 0.6 : 0.4); if (ab.cone) { this.vfx.burst(end, 28, { col: [col, 0xffffff], speed: 2.4, up: 0.6, g: -0.3, life: 0.6, size: 0.2, size1: 0.45 }); this.shake(0.2); } }
      else await this.vfx.orb(hand, center.clone().setY(center.y + 0.6), col, { size: 0.95 });
      if (!ab.line && !ab.cone && ab.target !== 'self') { this.sfx('explode', { dtype: ab.dtype, size: ab.aoe || 1 }, center); this.vfx.explode(center, ab.aoe || 1, ab.dtype); this.shake(0.32); this.hitstop(0.05); }
      return;
    }
    const to = tm ? this.chest(tm) : c.clone().setY(c.y + 1); if (e.stop) to.add(e.stop);
    if (ab.dtype === 'lightning') { this.vfx.bolt(hand, to, col, 0.3); this.vfx.glow(to, 1.6, col, 0.2); this.shake(0.12); }
    else if (ab.dtype === 'holy') { this.vfx.pillar(tm ? tm.position : c, 0.55, 5, col, 0.5, { drop: true }); await this.wait(0.12); }
    else if (ab.dtype === 'cold') { this.vfx.beam(hand, to, col, 0.12, 0.35); for (let k = 0; k < 6; k++) this.vfx.p({ ...hand.clone().lerp(to, k / 6), vy: 0.5, life: 0.5, size: 0.1, col: 0xd8f8ff }); }
    else if (ab.hits === 'missiles') {
      // one missile per blow; each blow's number waits for its own missile
      const n = Math.max(1, new Set(out.filter((x) => x.blow != null && x.bsrc === u.uid).map((x) => x.blow)).size);
      const lands = Array.from({ length: n }, (_, k) => this.wait(k * 0.08).then(() => this.vfx.orb(hand, to, col, { size: 0.45, arc: rnd(0.3, 1.3) })));
      if (this.actCtx) Object.assign(this.actCtx, { kind: 'missiles', lands });
      await lands[0];
    } else await this.vfx.orb(hand, to, col, { size: 0.7 });
  }
  async itemAct(e, m, tm, tp) {
    if (e.dtype) {
      playAction(m, 'shoot', 0.5);
      this.sfx('swing', {}, m);
      await this.wait(0.25);
      const from = this.chest(m), to = tp.clone().setY(tp.y + 0.4);
      await this.vfx.orb(from, to, ELEM[e.dtype] || 0xffffff, { size: 0.35, arc: 1.2 });
      if (this.spec.on()) { await this.spec.splash(e, m, e.aoe ? null : tm, to, { kind: 'spell', dtype: e.dtype, power: 1, aoe: e.aoe || 0 }, 'item_' + e.dtype); return; }
      this.sfx('explode', { dtype: e.dtype, size: e.aoe || 0.6 }, to); this.vfx.explode(to, e.aoe || 0.6, e.dtype); this.shake(0.2);
    } else { playAction(m, 'drink', 0.6); this.sfx('drink', {}, m); await this.wait(0.25); }
  }
  // An alchemist's flask or draught: lobbed in an arc, bursting where it lands (in a cloud of its element over an
  // area, a splash on one foe), or caught by the ally it was thrown to.
  async flaskAct(e, m, tm, tp, ab) {
    playAction(m, 'shoot', 0.5);
    this.sfx('swing', {}, m);
    await this.wait(0.25);
    const col = ab.kind === 'heal' ? (ab.energy === 'negative' ? 0x8a5ac0 : 0x4a8aff) : ab.kind === 'buff' ? 0xd8e0f0 : ELEM[ab.dtype] || 0xffffff;
    const from = this.chest(m), to = tm && !ab.aoe ? this.chest(tm) : tp.clone().setY(tp.y + 0.4);
    if (tm === m) { this.sfx('drink', {}, m); return; } // drunk, not thrown
    await this.vfx.orb(from, to, col, { size: 0.3, arc: 1.3 });
    this.sfx('shatter', {}, to);
    if (this.spec.on()) { await this.spec.splash(e, m, tm, to, ab, e.ability); return; }
    if (ab.aoe) { this.sfx('explode', { dtype: ab.dtype, size: ab.aoe }, to); this.vfx.explode(to, ab.aoe, ab.dtype); this.shake(0.15); }
    else if (ab.kind === 'spell') this.vfx.burst(to, 12, { col: [col, 0xffffff], speed: 2.5, g: 6, life: 0.5, size: 0.08, glow: false, floor: to.y - 1.1 });
  }
  // The swing, shot or missile of a second, third... blow of the same action. Called once per blow, before any of
  // that blow's events show (a block and the damage that gets through it are one blow; flame-blade, execute and
  // lightning-arc damage ride on a blow and add no swing of their own). An area blow is one swing for everyone.
  async followUp(e) {
    let c = this.actCtx;
    if (c && e.bsrc !== c.uid && c.prev?.uid === e.bsrc) c = this.actCtx = c.prev; // a counter came between two blows
    if (!c || e.bsrc !== c.uid || e.blow === c.blow) return;
    c.blow = e.blow;
    if (++c.n < 2 || c.area) return;
    if (c.kind === 'melee') {
      playAction(c.m, c.pose || c.anim, 0.3); this.sfx('swing', {}, c.m);
      if (!this.lunged.includes(c.m)) { const home = c.m.position.clone(); c.m.userData.home = home; this.lunged.push(c.m); this.tween(0.07, (k) => c.m.position.copy(home).addScaledVector(c.dir, c.reach * k)); }
      await this.wait(0.3 * (SWING_HIT[c.anim] ?? 0.5));
      if (this.spec.on()) this.spec.melee(c.m, c.dir, c.ab, c.id, c.anim, c.tm, c.tp, c.reach, c.n - 1, c.u); else this.strikeFx(c.m, c.dir, c.anim, c.col, c.reach);
    } else if (c.kind === 'shot') { if (c.S && c.S.kind !== 'arrow' && c.S.kind !== 'bullet') take(c.m, c.S, 0.18, c.left); else playAction(c.m, c.m.userData.weapon === 'bow' ? 'draw' : 'shoot', 0.35); await this.wait(0.18); await this.loose(c.m, c.from, c.to, null, c.S, c.left); }
    else if (c.kind === 'missiles') await c.lands[c.n - 1];
  }
  // between the missiles of one cast there is no extra pause: the next missile's landing sets the pace
  missileGap() { const c = this.actCtx; return c?.kind === 'missiles' && c.n < c.lands.length ? 0 : null; }
  async onDamage(e, m, u) {
    if (!m) return;
    this.cine.land(e);
    const src = e.src && this.models.get(e.src);
    const dir = src && src !== m ? m.position.clone().sub(src.position).setY(0).normalize() : null;
    this.vfx.hit(this.chest(m), e.dtype, { crit: e.crit, dir }); this.spec.struck(e, m);
    this.sfx('hit', { dtype: e.dtype, crit: e.crit, kill: e.kill }, m);
    flash(m);
    if (!e.kill) playAction(m, 'stagger', 0.38);
    if (dir && !e.env) this.nudge(m, dir, e.crit ? 0.34 : 0.18);
    const heavy = u ? e.amount / Math.max(1, u.maxHp) : 0.1;
    if (!e.env) this.hitstop(e.kill ? 0.16 : e.crit ? 0.12 : 0.055);
    this.shake(e.crit || e.kill ? 0.3 : Math.min(0.22, 0.06 + heavy * 0.5));
    if (e.crit) this.punch = 0.12;
    this.float(m, String(e.amount), e.crit ? 'crit' : 'dmg', e.dtype);
    if (e.sneak) this.callout(m, 'Sneak attack', 'gold');
    else if (e.flank === 2) this.callout(m, 'From behind', 'gold');
    else if (e.flank === 1) this.callout(m, 'Flank', 'muted');
    if (e.crit) this.callout(m, 'Critical', 'crit');
    await this.wait(this.missileGap() ?? (e.crit || e.kill ? 0.2 : 0.1));
  }
  async onMiss(e, m) {
    if (!m) return;
    this.cine.land(e);
    const s = Math.random() < 0.5 ? -1 : 1;
    playAction(m, 'dodge', 0.4, { dir: s });
    this.sfx('miss', {}, m);
    const yaw = m.rotation.y;
    this.nudge(m, new THREE.Vector3(Math.cos(yaw) * s, 0, -Math.sin(yaw) * s), 0.3);
    this.float(m, 'Miss', 'miss');
    await this.wait(this.missileGap() ?? 0.1);
  }
  // Gojo's Infinity (rpg/infinity.js): what was coming stops a hand's breadth from him, and the air shows where; it is
  // taken off him as any buff can be, or burns out when his own domain closes, and comes back by itself
  async onInfinity(e, m) {
    const at = this.chest(m), sm = e.src && this.models.get(e.src), P = { forms: this.spec.F, vfx: this.vfx };
    const d = sm && sm !== m ? this.chest(sm).sub(at).setY(0) : new THREE.Vector3(Math.sin(m.rotation.y), 0, Math.cos(m.rotation.y));
    if (d.lengthSq() < 0.01) d.set(0, 0, 1);
    d.normalize();
    d.y = 0.06; d.normalize();
    if (e.fall) {
      this.sfx('shatter', {}, m); this.shake(0.22); this.callout(m, e.torn ? 'Infinity dispelled' : 'Burnt out', 'crit');
      this.vfx.ring(m.position, 1.1, 0.4, 0x5a9cff, 0.5); this.vfx.burst(at, 34, { col: [0xffffff, 0x9cc4ff, 0x3f86ff], speed: 4.6, g: 6, life: 0.7, size: 0.08 });
      return this.wait(0.45);
    }
    if (e.back) { this.sfx('buff', {}, m); this.vfx.ring(m.position, 0.4, 1.1, 0x5a9cff, 0.6); this.callout(m, 'Infinity is back', 'react'); return this.wait(0.25); }
    if (e.sting) { // Infinite Distance dispelled: all of it comes down on whoever did it (what it does to them, and gives him, are the next two events)
      const tm = this.models.get(e.to?.[0]); if (!tm) return;
      const b = this.chest(tm); this.sfx('slam', {}, tm); this.shake(0.3); this.callout(m, 'Infinite Distance', 'react');
      flung(P, at.clone().addScaledVector(b.clone().sub(at).setY(0).normalize(), 0.6), b, { life: 0.42, n: 34, wide: 0.7 });
      await this.wait(0.36);
      this.vfx.ring(tm.position, 1.6, 0.3, 0x5a9cff, 0.4); this.vfx.burst(b, 40, { col: [0xffffff, 0x9cc4ff, 0x3f86ff, 0x1a2a6a], speed: 5, g: 5, life: 0.7, size: 0.09 });
      return this.wait(0.12);
    }
    // slid off him on to somebody else, or let go of again and flying back where it came from (his class: data/infinity.js)
    if (e.slide || e.hurl) {
      const L = (e.to || []).map((id) => this.models.get(id)).filter(Boolean); if (!L.length) return;
      const life = e.hurl ? 0.62 : 0.5; this.sfx(e.hurl ? 'release' : 'cast', {}, m);
      if (e.hurl) this.callout(m, 'Sent back', 'react');
      for (const tm of L) { const b = this.chest(tm), from = e.slide ? d : b.clone().sub(at).setY(0).normalize(); flung(P, at.clone().addScaledVector(from, 0.75), b, { life, n: e.hurl ? 22 : 16, turn: e.slide && tm !== sm ? at : null }); }
      await this.wait(life * 0.86);
      for (const tm of L) this.vfx.burst(this.chest(tm), 14, { col: [0xffffff, 0x9cc4ff, 0x3f86ff], speed: 3.4, g: 4, life: 0.45, size: 0.07 });
      return;
    }
    this.cine.land(e);
    this.sfx('vanish', {}, m);
    held(P, at, d, 1.05, 22, 0.34, sm && sm !== m ? THREE.MathUtils.clamp(Math.hypot(sm.position.x - m.position.x, sm.position.z - m.position.z) - 1, 0.25, 1.3) : 1.3); // (a blow from close by has less far to come)
    this.float(m, e.far ? 'Out of reach' : 'Stopped', 'absorb');
    await this.wait(this.missileGap() ?? 0.14);
  }
  // A card of Trap Trick's, held by one of her friends in her Wonderland (rpg/trickery.js tkDomDeal, tkAllyCard): dealt, it
  // is shown over their head; with a blow of theirs it flies at the foe, or round them if it is a heart or a diamond
  async onHeldCard(e, m) {
    const col = e.suit === 'H' || e.suit === 'D' ? 'red' : e.suit === 'J' ? 'joker' : '';
    this.float(m, e.card, 'tkcard ' + col);
    if (e.deal) { this.sfx('page', {}, m); return this.wait(0.04); }
    const i = Math.max(0, 'HSDC'.indexOf(e.suit)), at = this.chest(m), tm = this.models.get(e.tuid);
    this.sfx('riffle', {}, m);
    if (tm && tm !== m) { await this.spec.card(at, this.chest(tm), i, 220); this.vfx.burst(this.chest(tm), 10, { col: [0xffffff, 0xffe9a0, 0x9ab0ff], speed: 2.6, g: 3, life: 0.4, size: 0.07 }); }
    else { const up = at.clone(); up.y += 1.5; await this.spec.card(up, at, i, 260); this.vfx.glow(at, 1.1, e.suit === 'H' ? 0xff7a9a : 0xbfe0ff, 0.4); }
  }
  onStatus(e, m) {
    const id = e.status;
    this.float(m, STATUS_NAMES[id] || id, GOOD.has(id) ? 'buff' : 'status');
    this.sfx(id === 'frozen' ? 'freeze' : id === 'hidden' ? 'vanish' : GOOD.has(id) ? 'buff' : 'debuff', {}, m);
    const p = this.chest(m);
    if (id === 'frozen') this.vfx.freeze(p);
    else if (id === 'burn') this.vfx.hit(p, 'fire', {});
    else if (id === 'poison') this.vfx.burst(p, 10, { col: [0x7ae05a, 0x4aa03a], speed: 1.2, g: -0.5, life: 0.7, size: 0.08 });
    else if (id === 'stun') this.vfx.ring(p.clone().setY(p.y + (m.userData.height || 1.8) * 0.5), 0.1, 0.5, 0xffe060, 0.6, { a: 1 });
    else if (id === 'hidden') this.vfx.burst(p, 14, { col: [0x6a6a70, 0x4a4a50], glow: false, speed: 1, up: 0.5, g: -0.3, life: 0.8, size: 0.18, size1: 0.35 });
    else if (id === 'guard' || id === 'defend') this.vfx.ring(m.position, 0.5, 0.9, 0x6ab0ff, 0.5);
    else if (id === 'overwatch') this.vfx.glow(p.clone().setY(p.y + 0.6), 0.7, 0xffd060, 0.6);
    else if (id === 'wet') this.vfx.burst(p, 10, { col: [0x5aa0e0, 0x8ac8ff], glow: false, speed: 0.8, g: 6, life: 0.5, size: 0.06, floor: m.position.y });
    else if (id === 'root') this.vfx.burst(m.position.clone().setY(m.position.y + 0.1), 12, { col: [0x4a7a2a, 0x6a5a2a], glow: false, speed: 1.2, up: 2, g: 6, life: 0.5, size: 0.08, floor: m.position.y });
    else if (GOOD.has(id)) this.vfx.buff(m.position, 0x9ad0ff);
    else this.vfx.burst(p, 8, { col: 0xb080ff, speed: 1, g: -0.5, life: 0.6, size: 0.07 });
  }
  async onDeath(e, m, u) {
    if (!m) return;
    m.userData.dead = true;
    m.userData.label?.classList.add('dead');
    this.sfx('death', { undead: u?.tags?.includes('undead') }, m);
    const p = this.chest(m);
    if (u?.tags?.includes('undead')) this.vfx.burst(p, 26, { col: [0x6a3a9a, 0x2a1a3a, 0x9a7ab0], speed: 1.5, up: 1, g: -0.4, drag: 1.5, life: 1, size: 0.16, size1: 0.3 });
    else this.vfx.dust(m.position.clone().setY(m.position.y + 0.1), 14, { speed: 2 });
    const lastFoe = u && u.side === 'enemy' && !this.b.units.some((v) => v.alive && v.side === 'enemy');
    this.cine.land(e);
    if ((lastFoe || u?.boss) && !this.cine.shot) { this.slowmo(0.25, 0.9); this.frameShot(m.position, m.position, 1.4); this.shot.dist = 6.5; }
    await this.wait(lastFoe ? 0.5 : 0.25);
  }
  // Raise Dead, Resurrection: the fallen stand up where they lay (or beside it), in a column of light.
  async onRevive(e, m) {
    const ud = m.userData;
    this.cine.moment('revive', e.uid, 1.7); this.cine.land(e); // coming back: the camera rises with them
    ud.dead = false; ud.anim = null; ud.act = null;
    ud.label?.classList.remove('dead');
    m.position.copy(this.wpos(e.x, e.z));
    this.sfx('heal', {}, m);
    this.vfx.heal(m.position);
    this.vfx.glow(this.chest(m), 2.2, 0xfff0a0, 0.6);
    this.float(m, `+${e.amount}`, 'heal');
    this.callout(m, e.label || 'Raised', 'gold');
    this.frameShot(m.position, m.position, 1.2);
    await this.wait(0.6);
  }
  // A unit changes form mid-fight: a burst of colour, the old body swapped for the new one where it stood.
  async onMorph(e, m, u) {
    await this.settle();
    const col = e.col || 0xd02030, p = this.chest(m);
    this.sfx('summon', {}, m);
    this.vfx.burst(p, 34, { col: [col, 0x3a0010, 0xff6060], speed: 2.2, up: 1.4, g: -0.3, drag: 1.2, life: 1, size: 0.14, size1: 0.34 });
    this.vfx.glow(p, 2.4, col, 0.5);
    this.shake(0.3); this.hitstop(0.12);
    const pos = m.position.clone(), yaw = m.rotation.y, yawT = m.userData.yawT;
    this.removeModel(e.uid); disposeModel(m);
    const n = this.addModel(u);
    n.position.copy(pos); n.rotation.y = yaw; n.userData.yawT = yawT;
    this.callout(n, e.label || 'Transforms', 'crit');
    this.banner(e.label || 'Transformation', u.name, 'turn');
    this.frameShot(n.position, n.position, 1.6);
    await this.wait(0.8);
  }
  async onSummon(e) {
    // (a guardian's bells, kegs or copies are laid when the fight is set up, before the view draws everyone: they
    // already have a model, so only the effect plays, rpg/bossrules.js)
    const had = this.models.get(e.unit.uid), mm = had || this.addModel(e.unit);
    if (had) { this.vfx.summon(mm.position, 0xfff0a0); return; }
    this.sfx('summon', {}, mm);
    if (e.fx === 'hell') return this.crawlOut(mm);
    if (e.unit.mid?.startsWith('jj_') && this.spec.on() && !this.skip) return riseUp(this, mm); // (out of Sukuna's shadow)
    this.vfx.summon(mm.position, e.unit.tags?.includes('undead') ? 0x9a4aff : e.unit.tags?.includes('beast') ? 0x8ad050 : 0xfff0a0);
    mm.scale.setScalar(0.01);
    await this.tween(0.35, (k) => mm.scale.setScalar(Math.max(0.01, k)));
  }
  // Hellsing's own (rpg/revenant.js). Eclipse Form comes on, or lets go of him.
  async onEclipse(e, m) {
    if (e.on) {
      playAction(m, 'raise', 1.1); this.sfx('alert', {}, m);
      for (let i = 0; i < 34; i++) { const a = Math.random() * 6.283, r = 1.6 + Math.random(), p = m.position; this.vfx.p({ x: p.x + Math.sin(a) * r, y: p.y + 0.2 + Math.random() * 1.8, z: p.z + Math.cos(a) * r, vx: -Math.sin(a) * r * 1.8, vy: 0.2, vz: -Math.cos(a) * r * 1.8, g: 0, life: 0.5, size: 0.1, size1: 0.03, col: i % 3 ? 0x8a0a14 : 0xff3a2a, glow: i % 3 === 0 }); }
      await this.wait(0.55);
      setEclipse(m, true); eclipseBurst(this.vfx, m, true); this.shake(0.55); this.sfx('smash', {}, m);
      this.banner('Eclipse Form', 'What he keeps under the coat', 'turn'); this.frameShot?.(m.position, m.position, 1.6);
      await this.wait(0.75);
    } else { setEclipse(m, false); eclipseBurst(this.vfx, m, false); this.sfx('vanish', {}, m); await this.wait(0.35); }
  }
  // The ground opens: he goes down through it, comes up out of it, or holds it open for something else.
  async onHellmouth(e, m) {
    const at = this.wpos(e.x, e.z), F = this.spec?.F, ud = m.userData;
    this.vfx.disc?.(at, 1.05, 0x120406, 1.7, { a: 0.95, fadeIn: true }); this.vfx.ring(at, 0.2, 1.4, 0xff5a1a, 0.8, { a: 0.95 }); F?.cracks(at, 1.7, EL.hellfire, 1.6);
    this.vfx.burst(at.clone().setY(at.y + 0.1), 34, { col: [0xff6a1c, 0xffc25a, 0xc82a10], speed: 1.6, up: 3.4, g: 1.2, drag: 1, life: 0.9, size: 0.12, size1: 0.02 }); this.shake(0.25); this.sfx('smash', {}, m);
    if (e.way === 'gate') { await this.wait(0.45); return; }
    if (e.way === 'in') { await this.tween(0.5, (k) => { m.position.y = at.y - k * k * (ud.height || 1.8) * 1.05; }); m.visible = false; m.position.y = at.y; } else {
      m.position.copy(at); m.visible = true; await this.tween(0.42, (k) => { m.position.y = at.y - (1 - k) * (1 - k) * (ud.height || 1.8); }); m.position.y = at.y;
    }
  }
  // up out of the ground, hand over hand
  async crawlOut(mm) {
    const to = mm.position.y, h = mm.userData.height || 1.8;
    this.vfx.disc?.(mm.position.clone(), 0.9, 0x120406, 1.3, { a: 0.9, fadeIn: true }); this.vfx.burst(mm.position.clone().setY(to + 0.1), 22, { col: [0xff6a1c, 0xc82a10, 0x4a3a3a], speed: 1.2, up: 2.6, g: 3, drag: 1, life: 0.8, size: 0.12, size1: 0.03 });
    await this.tween(0.55, (k) => { mm.position.y = to - (1 - k) * h * 0.95; mm.rotation.z = Math.sin(k * 14) * 0.06 * (1 - k); }); mm.position.y = to; mm.rotation.z = 0;
  }
  // Someone who heard the fight runs in from the edge of the field, from the way they came.
  async onArrive(e) {
    const mm = this.addModel(e.unit), to = mm.position.clone();
    const dx = e.from.x - e.unit.x, dz = e.from.z - e.unit.z, d = Math.hypot(dx, dz) || 1;
    const from = to.clone().add(new THREE.Vector3(dx / d * 3.5, 0, dz / d * 3.5));
    mm.userData.yawT = Math.atan2(-dx, -dz); mm.rotation.y = mm.userData.yawT;
    mm.position.copy(from);
    this.sfx('alert', {}, mm);
    this.callout(mm, 'Joins the fight', 'gold');
    this.camCenter = to.clone();
    mm.userData.anim = 'run';
    await this.tween(0.6, (k) => { mm.position.lerpVectors(from, to, k); if (Math.random() < 0.2) this.vfx.dust(mm.position.clone().setY(to.y + 0.05), 1, { speed: 0.6 }); });
    mm.position.copy(to);
    mm.userData.anim = null;
    mm.userData.yawT = Math.atan2(e.unit.fx, e.unit.fz);
    await this.wait(0.15);
  }
  async onReact(e, m) {
    if (e.react === 'steam' && m) { this.sfx('steam', {}, m); this.vfx.steam(this.chest(m)); this.callout(m, 'Steam', 'muted'); }
    else if (e.react === 'ignite') { const c = this.wpos(e.x, e.z); this.sfx('explode', { dtype: 'fire' }, c); this.vfx.explode(c, 1, 'fire'); this.shake(0.2); }
    else if (e.react === 'slam' && m) { this.sfx('slam', {}, m); this.vfx.dust(m.position.clone().setY(m.position.y + 0.2), 20, { speed: 3 }); this.callout(m, 'Slam', 'crit'); this.hitstop(0.1); this.shake(0.38); }
    await this.wait(0.1);
  }
  nudge(m, dir, d) { m.userData.nudge = { x: dir.x * d, z: dir.z * d, t: 0 }; }
  removeModel(uid) { const m = this.models.get(uid); if (!m) return; this.r.scene.remove(m); this.r.scene.remove(m.userData.ring); m.userData.label?.remove(); this.models.delete(uid); }
  syncGround() {
    if (!this.b || !this.vfx) return;
    const cells = [...this.b.ground.values()].map((g) => { const p = this.wpos(g.x, g.z); return { x: p.x, y: p.y, z: p.z, type: g.type }; });
    // the marks of prayers gathering (rpg/worship.js): everyone sees where they will land
    for (const m of this.b.worshipMarks?.() || []) for (let z = m.z - m.r; z <= m.z + m.r; z++) for (let x = m.x - m.r; x <= m.x + m.r; x++) {
      if (!this.b.inside(x, z) || this.b.grid.blocked[this.b.idx(x, z)]) continue;
      const p = this.wpos(x, z);
      cells.push({ x: p.x, y: p.y, z: p.z, type: m.sanctuary ? 'wmarks' : 'wmark', key: 'mark:' + x + ',' + z });
    }
    // a Dullahan's head, set down where it can see (Head Watch, rpg/racial.js)
    for (const u of this.b.units) if (u.alive && u.head) { const p = this.wpos(u.head.x, u.head.z); cells.push({ x: p.x, y: p.y, z: p.z, type: 'head', key: 'head:' + u.uid }); }
    for (const [x, z] of this.b.arMarks?.() || []) { if (this.b.grid.blocked[this.b.idx(x, z)]) continue; const p = this.wpos(x, z); cells.push({ x: p.x, y: p.y, z: p.z, type: 'wmark', key: 'circle:' + x + ',' + z }); } // circles still to go off (rpg/arts.js)
    // a guardian's marks (rpg/bossrules.js): where a star will fall, the eye of the storm, seeds, the peak
    for (const c of this.b.bqMarks?.() || []) { if (this.b.grid.blocked[this.b.idx(c.x, c.z)]) continue; const p = this.wpos(c.x, c.z); cells.push({ x: p.x, y: p.y, z: p.z, type: c.type, key: 'bq:' + c.type + ':' + c.x + ',' + c.z }); }
    this.vfx.setGround(cells);
    // Trap Trick's domain (Wonderland, rpg/trickery.js): the Wonder Garden over the whole field
    const hell = this.b.hsDomCells?.() || []; this.vfx.setDomain(this.domain.on ? [] : (hell.length ? hell : this.b.tkDomCells?.() || []).map(([x, z]) => this.wpos(x, z)), hell.length ? 'purgatory' : 'garden'); // (or, in full, the garden itself: game/domain.js)
  }
  float(model, text, cls, dtype) {
    const f = el('div', 'floater ' + cls + (dtype && dtype !== 'weapon' ? ' el-' + dtype : ''));
    f.textContent = text;
    f.style.transform = 'translate(-999px, -999px)'; // (until it is put over them, next frame: not in the corner of the screen)
    this.labels.appendChild(f);
    this.floaters.push({ el: f, model, t: 0, dx: rnd(-14, 14), life: cls === 'crit' ? 1.5 : 1.2 });
  }
  callout(model, text, cls = '') {
    const f = el('div', 'callout ' + cls);
    f.textContent = text;
    f.style.transform = 'translate(-999px, -999px)';
    this.labels.appendChild(f);
    const n = this.floaters.filter((x) => x.model === model && x.callout && x.t < 0.4).length;
    this.floaters.push({ el: f, model, t: 0, callout: true, life: 1.1, oy: 0.55 + n * 0.32 });
  }
  // Words over someone's head, there long enough to be read at any battle speed.
  speak(model, line) {
    this.callout(model, `"${line}"`, 'say');
    for (const f of this.floaters) if (f.say && f.model === model) f.life = 0; // one thing at a time from one mouth
    Object.assign(this.floaters[this.floaters.length - 1], { say: true, life: 1.9 + line.length * 0.045, oy: 0.62 });
  }
  // what people say of their own accord (game/battletalk.js), each after its own short pause
  stepTalk(dt) {
    if (this.hush) return; // (the way into Purgatory, game/purgatory.js: what they have to say keeps until they stand there)
    for (const x of [...this.speech]) {
      x.delay -= dt * Math.max(1, this.speed * 0.6);
      if (x.delay > 0) continue;
      this.speech.splice(this.speech.indexOf(x), 1);
      const m = this.models.get(x.uid), u = this.unit(x.uid);
      if (this.skip || !m || !u || m.visible === false) continue;
      this.speak(m, x.line); this.log(`<i>${esc(u.name)}: "${esc(x.line)}"</i>`);
    }
  }
  // The stands answer an event (rpg/crowd.js): a share of the crowd jumps up and cheers or throws up its arms, the
  // noise of it, and now and then one of them shouts something you can read over their head.
  crowdHears(e) {
    const r = crowdHear(this.crowd, e, this.b.units);
    if (!r) return;
    const ents = this.crowdEnts, C = this.crowd;
    const st = this.g.stands, full = st?.shown ? st.shown / Math.max(1, st.people.length) : 0;
    st?.hear(r, C.n);
    if (r.shout && st?.shown && C.n % 3) { const who = st.one(C.n); if (who) this.callout(who, `"${r.shout}"`, 'crowd'); r.said = true; }
    if (ents.length) {
      const share = r.kind === 'roar' ? 0.25 + 0.2 * r.size : r.kind === 'gasp' ? 0.3 : 0.15;
      ents.forEach((x, i) => { if (x.model && ((i * 7 + C.n * 3) % 20) < share * 20) playAction(x.model, r.kind === 'roar' ? 'cheer' : r.kind === 'gasp' ? 'raise' : 'wave', 0.7 + 0.3 * r.size); });
      if (r.shout && !r.said) { const who = ents[(C.n * 5) % ents.length]; if (who.model) this.callout(who.model, `"${r.shout}"`, 'crowd'); }
    }
    this.sfx('crowd', { kind: r.kind, size: r.size, full });
    if (r.shout && r.size >= 2) this.log(`<i>From the stands: "${esc(r.shout)}"</i>`);
    const mood = moodOf(C.ex);
    if (mood !== this.crowdMood && (C.ex >= 60 || this.crowdMood)) { this.crowdMood = mood; if (C.ex >= 60) this.log(`<i>The crowd is ${mood}${C.fav ? `, and behind ${C.fav === 'ally' ? (this.watch ? esc(this.watch.nameA) : 'you') : (this.watch ? esc(this.watch.nameB) : 'your foe')}` : ''}.</i>`); }
  }
  banner(title, sub, cls = '') {
    if (!this.bannerEl) return;
    this.bannerEl.className = 'bt-banner show ' + cls;
    this.bannerEl.innerHTML = `${sub ? `<small>${esc(sub)}</small>` : ''}<b>${esc(title)}</b>`;
    clearTimeout(this.bannerT);
    this.bannerT = setTimeout(() => this.bannerEl?.classList.remove('show'), cls === 'turn' ? 900 : 1500);
  }
  toast(t) { this.g.ui.toast(t); }
  log(html, e) {
    const d = el('div', e?.type === 'damage' && e.crit ? 'crit' : e?.type === 'death' ? 'death' : '');
    d.innerHTML = html;
    this.logEl.appendChild(d);
    while (this.logEl.children.length > 60) this.logEl.firstChild.remove();
    this.logEl.scrollTop = this.logEl.scrollHeight;
  }

  // ------------------------------------------------------------------ per-frame
  update(dt) {
    if (!this.b) return;
    const cam = this.r.camera;
    const inp = this.g.input;
    // battle clock
    // (a phone that draws fewer than 20 frames a second still sees a fight at its proper speed: longer steps, not slower blows)
    let bdt = Math.min(Math.min(Math.max(dt, this.g.frameDt || 0), 0.12) * this.speed, Math.max(0.2, 0.05 * this.speed));
    if (this.freezeT > 0) { this.freezeT -= dt; bdt = 0; } else if (this.slowT > 0) { this.slowT -= dt; bdt *= this.slowK; }
    this.clock += bdt;
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const tw = this.tweens[i];
      tw.t += bdt;
      const k = Math.min(1, tw.t / tw.dur);
      tw.fn(k);
      if (k >= 1) { this.tweens.splice(i, 1); tw.res(); }
    }
    for (let i = this.waits.length - 1; i >= 0; i--) if (this.clock >= this.waits[i].at) { const w = this.waits[i]; this.waits.splice(i, 1); w.res(); }
    if (!this.b) return;
    // the stands move while the fight goes on (the world's own figures stand still in a battle otherwise)
    for (const x of this.crowdEnts || []) if (x.model?.visible) animate(x.model, dt, x.state);
    if (!this.g.ui.modalOpen()) {
      this.camYawT -= inp.look.dx * 0.006;
      this.camPitch = Math.min(1.35, Math.max(this.domain.on ? 0.2 : this.cut && !this.cut.open ? 0.8 : 0.45, this.camPitch + inp.look.dy * 0.004));
      this.camDist = Math.min(26, Math.max(6, this.camDist + inp.zoom * 1.2));
      for (const c of inp.clicks) this.onClick(c.x, c.y, !!c.touch, c.button);
      // pan with WASD / arrows
      const px = (inp.keys.has('d') || inp.keys.has('ArrowRight') ? 1 : 0) - (inp.keys.has('a') || inp.keys.has('ArrowLeft') ? 1 : 0);
      const pz = (inp.keys.has('s') || inp.keys.has('ArrowDown') ? 1 : 0) - (inp.keys.has('w') || inp.keys.has('ArrowUp') ? 1 : 0);
      if (px || pz) { const cy = Math.cos(this.camYaw), sy = Math.sin(this.camYaw); this.pan.x += (px * cy + pz * sy) * dt * 8; this.pan.z += (-px * sy + pz * cy) * dt * 8; this.shot = null; }
      this.keys();
      if (inp.hoverCanvas && (inp.hx !== this.lastHx || inp.hy !== this.lastHy)) { this.lastHx = inp.hx; this.lastHy = inp.hy; if (!this.touch || !inp.touchActive) this.onHover(this.pickCell(inp.hx, inp.hy)); }
    }
    this.vfx.update(bdt, this.clock);
    this.r.setCutaway(this.cut?.box || null, this.cut?.y);
    // out of doors, the leaves over the field and between it and the camera are cut away, so a fight in a wood
    // can be seen (the trunks stay, standing where the trees are)
    if (!this.cut || this.cut.open) {
      const G = this.b.grid, p = cam.position, m = 7, f = Math.floor;
      this.r.setLeafCut({ x0: Math.min(G.ox - m, f(p.x) - 3), z0: Math.min(G.oz - m, f(p.z) - 3), x1: Math.max(G.ox + G.w + m, f(p.x) + 4), z1: Math.max(G.oz + G.h + m, f(p.z) + 4) }, this.leafY, this.center);
    }
    // camera: follow the action, shake on impact
    if (this.shot && this.clock > this.shot.until) this.shot = null;
    const want = (this.shot ? this.shot.center : this.camCenter).clone().add(this.pan);
    this.center.lerp(want, 1 - Math.exp(-dt * (this.shot ? 5 : 3.5)));
    this.camYaw = angLerp(this.camYaw, this.camYawT, 1 - Math.exp(-dt * 10));
    this.distS = this.distS ?? this.camDist;
    this.distS += ((this.shot ? Math.min(this.camDist, this.shot.dist) : this.camDist) - this.distS) * (1 - Math.exp(-dt * 3));
    this.punch = Math.max(0, this.punch - dt * 0.5);
    const dist = this.distS * (1 - this.punch);
    const c = this.center;
    cam.position.set(c.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * dist, c.y + 1 + Math.sin(this.camPitch) * dist, c.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * dist);
    if (this.shakeA > 0) { const s = this.shakeA * 0.35; cam.position.x += rnd(-s, s); cam.position.y += rnd(-s, s); cam.position.z += rnd(-s, s); this.shakeA = Math.max(0, this.shakeA - dt * 1.8); }
    cam.lookAt(c.x, c.y + 0.8, c.z);
    this.cine.apply(cam, dt); // a clutch moment's shot, laid over this (game/battlecine.js)
    this.domain.step(dt); this.spec.step(dt); for (const x of this.models.values()) if (x.userData.eclipse && x.visible) stepEclipse(this.vfx, x, dt, this.eclT = (this.eclT || 0) + dt); this.stepTalk(dt);
    // units
    const W = window.innerWidth, H = window.innerHeight, v = new THREE.Vector3();
    const pulse = 1 + Math.sin(this.clock * 6) * 0.06;
    for (const [uid, m] of this.models) {
      const u = this.unit(uid);
      if (!u) continue;
      const ud = m.userData;
      if (u.pilot) {
        if(u.alive && ud.dead){ud.dead=false;ud.label?.classList.remove('dead');}
        m.visible = u.alive;
        if (!u.alive) {
          if (ud.label) ud.label.style.display = 'none';
          if (ud.ring) ud.ring.visible = false;
          continue;
        }
        m.position.copy(this.wpos(u.x,u.z));
      }
      // Dragon Form comes on or wears off: the body changes as soon as it is not in the middle of a move
      if ((u.element ? !!ud.dragon !== this.asDragon(u) : u.wore && (ud.worn || null) !== (this.wearing(u)?.uid || null)) && !ud.dead && u.alive && !ud.anim && !ud.act && !ud.home) { this.swapForm(u, m); continue; }
      if (ud.pilotParts && !!u.insideFrame !== !!ud.boarded) {
        ud.boarded = !!u.insideFrame;
        if (!ud.suit) m.add(ud.suit = presetModel(this.unit(u.frameId).model));
        ud.suit.visible = ud.boarded;
        for (const part of ud.pilotParts) {
          if (ud.boarded) part.userData.beforeFrame = part.visible;
          part.visible = ud.boarded ? false : part.userData.beforeFrame;
        }
        if (!ud.boarded) m.position.copy(this.wpos(u.x,u.z));
      }
      if (ud.boarded) animate(ud.suit,bdt,'idle');
      if (ud.stowed) { m.visible = false; if (ud.label) ud.label.style.display = 'none'; if (ud.ring) ud.ring.visible = false; continue; }
      if (ud.on) {
        const bm = this.models.get(ud.on);
        if (!bm || ud.dead || bm.userData.dead) { if (bm) m.position.copy(bm.position); ud.on = null; }
        else { m.position.copy(bm.position); m.position.y += (bm.userData.height || 1.6) * 0.55; ud.yawT = bm.userData.yawT ?? bm.rotation.y; }
      }
      const sv = this.sv(u), has = (id) => sv.statuses.some((x) => x.id === id); // what has been shown so far
      this.spec.castDome(uid, m, u.alive && !ud.dead && m.visible ? sv.casting?.id : null); // the circles round one casting super-tier magic
      if (ud.entoma) setRevealed(m, sv.hp * 2 <= u.maxHp);
      if (ud.rig?.heavy) { ud.tucked = has('in_shell'); ud.neckOut = has('neck_out'); } // (Grandfather Underhouse, rpg/shieldrules.js)
      const disabled = sv.statuses.some((s) => s.id === 'sleep' || s.id === 'stun' || s.id === 'frozen');
      if (!ud.anim && !ud.dead && u.alive && !ud.act) ud.yawT = Math.atan2(u.fx || 0, u.fz || 1);
      // (less the turn a teleport gives it, which is added back after: render/warp.js warpShape)
      const yaw0 = m.rotation.y - (ud.spun || 0);
      m.rotation.y = angLerp(yaw0, ud.yawT ?? yaw0, 1 - Math.exp(-bdt * 14)) + (ud.spin || 0); ud.spun = ud.spin || 0;
      const state = ud.dead ? 'dead' : ud.anim || (has('sleep') ? 'sleep' : disabled ? 'hit' : has('praying') ? 'kneel' : 'ready'); // (a Spiritualist kneels to pray)
      animate(m, bdt, state);
      // eyes on the nearest foe
      if (!ud.dead && ud.rig?.head && state === 'ready' && !ud.act) {
        let best = null, bd = 1e9;
        for (const f of this.b.units) if (f.alive && this.b.hostile(u, f)) { const d = cheb(u.x, u.z, f.x, f.z); if (d < bd) { bd = d; best = f; } }
        if (best) { const fm = this.models.get(best.uid); if (fm) { const a = Math.atan2(fm.position.x - m.position.x, fm.position.z - m.position.z); let d = angLerp(0, a - m.rotation.y, 1); ud.rig.head.rotation.y = Math.max(-0.7, Math.min(0.7, d)); } }
      }
      if (ud.nudge && ud.rig?.body) {
        ud.nudge.t += bdt;
        const k = Math.max(0, 1 - ud.nudge.t / 0.3), f = k * k;
        const cy = Math.cos(-m.rotation.y), sy = Math.sin(-m.rotation.y);
        ud.rig.body.position.x = (ud.nudge.x * cy + ud.nudge.z * sy) * f;
        ud.rig.body.position.z = (-ud.nudge.x * sy + ud.nudge.z * cy) * f;
        if (k <= 0) ud.nudge = null;
      }
      // looks for hidden and frozen
      const hidden = sv.alive && has('hidden');
      if (ud.mat && hidden !== !!ud.hiddenVis) { ud.hiddenVis = hidden; setFaded(m, hidden); }
      const frozen = sv.alive && has('frozen');
      if (ud.mat && frozen !== !!ud.frozenVis) { ud.frozenVis = frozen; setGlow(m, frozen ? 0.12 : 0, frozen ? 0.3 : 0, frozen ? 0.5 : 0); }
      if (u.alive && bdt > 0) {
        if (has('burn') && Math.random() < bdt * 14) this.vfx.p({ x: m.position.x + rnd(-0.25, 0.25), y: m.position.y + rnd(0.3, 1.4), z: m.position.z + rnd(-0.25, 0.25), vy: 1.5, g: -0.5, life: 0.5, size: 0.08, size1: 0.01, col: 0xff8a2a });
        if (has('wet') && Math.random() < bdt * 3) this.vfx.p({ x: m.position.x + rnd(-0.2, 0.2), y: m.position.y + rnd(0.6, 1.5), z: m.position.z + rnd(-0.2, 0.2), g: 7, life: 0.5, size: 0.04, col: 0x6aa8e8, glow: false, floor: m.position.y });
      }
      // ring under the unit, notch to the front
      const ring = ud.ring;
      if (ring) {
        ring.visible = u.alive && !ud.dead;
        ring.position.set(m.position.x, m.position.y + 0.06, m.position.z);
        ring.rotation.y = Math.atan2(u.fx || 0, u.fz || 1);
        const isCur = this.cur === u || !!this.b.open?.includes(u.uid); // (turns taken together: all of them)
        const mat = isCur ? this.ringMat.cur : this.ringMat[this.ds(u)];
        if (ring.userData.rmesh.material !== mat) { ring.userData.rmesh.material = mat; ring.userData.notch.material = mat; }
        ring.scale.setScalar(ring.userData.sc * (isCur ? pulse * 1.15 : 1));
      }
      const lab = ud.label;
      if (!lab) continue;
      v.copy(m.position); v.y += (ud.boarded ? ud.suit.userData.height : ud.height || 1.8) + 0.35;
      v.project(cam);
      const on = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      lab.style.display = on && (u.pilot ? u.alive : sv.alive) ? 'block' : 'none';
      lab.style.transform = `translate(${(v.x * 0.5 + 0.5) * W}px, ${(-v.y * 0.5 + 0.5) * H}px) translate(-50%, -100%)`;
      const health = u.insideFrame ? this.unit(u.frameId) : u.pilot ? u : sv;
      const hpw = `${Math.max(0, (health.hp / health.maxHp) * 100)}%`;
      if (lab._hp !== hpw) { lab._hp = hpw; lab.querySelector('i').style.width = hpw; lab.querySelector('b').style.width = hpw; }
      const cs = sv.casting ? sv.casting.id + ':' + sv.casting.took : ''; // a super-tier spell being cast: how much more it bears
      if (lab._cs !== cs) {
        lab._cs = cs; lab.classList.toggle('casting', !!cs);
        if (cs) { const left = Math.max(0, sv.casting.need - sv.casting.took); lab.querySelector('.ucast span').textContent = `${ABILITIES[sv.casting.id]?.name || 'Casting'} · ${left} to break`; lab.querySelector('.ucast i').style.width = `${left / sv.casting.need * 100}%`; }
      }
      const sig = sv.statuses.map((s) => (s.id === 'deathclock' ? s.id + s.turns : s.id + (s.left ?? s.card ?? ''))).join(',') + '|' + (sv.fury | 0) + '|' + (sv.combo?.n || 0);
      if (lab._sig !== sig) {
        lab._sig = sig;
        lab.querySelector('.ust').innerHTML = sv.statuses.filter((s) => STATUS_ICON[s.id]).sort((a, b) => !!b.card - !!a.card || GOOD.has(a.id) - GOOD.has(b.id)).slice(0, 6).map((s) => s.card ? `<span class="tkheld${/[♥♦]/.test(s.card) ? ' red' : s.card === 'Joker' ? ' joker' : ''}" title="${esc(stName(s))}">${s.card === 'Joker' ? '★' : esc(s.card)}</span>` : `<span class="${GOOD.has(s.id) ? 'g' : 'b'} s-${s.id}" title="${esc(STATUS_NAMES[s.id] || s.id)}">${icon(STATUS_ICON[s.id])}${s.id === 'deathclock' ? `<small>${s.turns}</small>` : s.left != null ? `<small>${s.left}</small>` : ''}</span>`).join('');
      }
      lab.classList.toggle('cur', this.cur === u || !!this.b.open?.includes(u.uid));
    }
    // forecast panel follows its unit (desktop); docked on phones
    if (!this.fc.classList.contains('hidden')) {
      if (this.fcAnchor && W > 720) {
        v.copy(this.fcAnchor); v.y += 1.2; v.project(cam);
        const x = Math.min(W - 250, Math.max(10, (v.x * 0.5 + 0.5) * W + 30)), y = Math.min(H - 220, Math.max(60, (-v.y * 0.5 + 0.5) * H - 40));
        this.fc.style.transform = `translate(${x}px, ${y}px)`; this.fc.classList.remove('docked'); this.fc.style.bottom = '';
      } else {
        this.fc.style.transform = ''; this.fc.classList.add('docked');
        this.fc.style.bottom = Math.round(H - this.dockTop(W, H) + 8) + 'px';
      }
    }
    // phones: the log sits just above the command bar instead of over it
    if (this.showLog) this.logEl.style.bottom = W <= 720 ? Math.round(H - (this.main.querySelector('.bt-bar')?.getBoundingClientRect().top ?? H - 200) + 8) + 'px' : '';
    let card = null;
    for (const f of [...this.floaters]) {
      if (this.hush && f.say) { f.el.style.opacity = '0'; continue; }
      f.t += dt;
      v.copy(f.model.position); v.y += (f.model.userData.height || 1.8) + (f.callout ? f.oy : 0.25 + f.t * 0.9);
      v.project(cam);
      const sc = f.callout ? (f.t < 0.12 ? 0.6 + f.t / 0.12 * 0.6 : 1.2 - Math.min(0.2, (f.t - 0.12) * 0.8)) : f.t < 0.1 ? 0.6 + f.t * 6 : 1.2 - Math.min(0.2, f.t * 0.4);
      let fx = (v.x * 0.5 + 0.5) * W + (f.dx || 0), fy = (-v.y * 0.5 + 0.5) * H;
      if (f.say) { // words are kept inside the picture (between the black bars of a clutch moment's shot, too)
        f.w ??= f.el.offsetWidth * 0.55; f.h ??= f.el.offsetHeight * 1.1;
        const bar = this.cine.shot ? H * 0.11 : 44;
        if (v.z > 1) { fx = W / 2; fy = H - bar - 40; } // the speaker is behind the camera
        fx = Math.min(W - f.w - 6, Math.max(f.w + 6, fx)); fy = Math.min(H - bar - 12, Math.max(bar + f.h + 8, fy));
        card ??= (W > 720 && !this.cine.shot && this.main.querySelector('.bt-card')?.getBoundingClientRect()) || { right: 0, bottom: 0 };
        if (fy - f.h < card.bottom && card.right < W * 0.6) fx = Math.max(card.right + f.w + 6, fx); // (nor under the card of whoever's turn it is)
        // what somebody beside them has said since pushes it up, out of the way
        const n = this.floaters.slice(this.floaters.indexOf(f) + 1).find((o) => o.say && o.sy != null && o.t < o.life && Math.abs(o.sx - fx) < o.w + f.w && fy > o.sy - o.h - 8 && fy - f.h < o.sy);
        f.up = (f.up || 0) + ((n ? fy - (n.sy - n.h - 8) : 0) - (f.up || 0)) * Math.min(1, dt * 14);
        fy = Math.max(f.h + 4, fy - f.up); f.sx = fx; f.sy = fy;
      }
      f.el.style.transform = `translate(${fx}px, ${fy}px) translate(-50%, -100%) scale(${sc})`;
      f.el.style.opacity = String(Math.max(0, 1 - Math.max(0, f.t - f.life * 0.6) / (f.life * 0.4)));
      if (f.t > f.life) { f.el.remove(); this.floaters.splice(this.floaters.indexOf(f), 1); }
    }
  }

  // the top of what is docked at the bottom of a phone screen: the command bar, or the log above it when open
  dockTop(W, H) {
    const bar = this.main.querySelector('.bt-bar'), top = bar ? bar.getBoundingClientRect().top : H - 200;
    return this.showLog && W <= 720 && !this.logEl.classList.contains('hidden') ? Math.min(top, this.logEl.getBoundingClientRect().top) : top;
  }

  // ------------------------------------------------------------------ DOM
  renderUI() {
    const b = this.b;
    if (!b) return;
    const u = this.cur;
    const order = b.preview(10).map((x, i) => `<div class="tchip ${this.ds(x)}${x === u || (i < (b.open?.length || 0) && b.open.includes(x.uid)) ? ' now' : ''}${x.boss ? ' boss' : ''}" title="${esc(x.name)}">${icon(unitIcon(x))}<span>${esc(x.name)}</span><i style="width:${Math.max(0, this.sv(x).hp / this.sv(x).maxHp * 100)}%"></i></div>`).join('');
    const show = u && this.sv(u).alive ? u : null, sh = show && this.sv(show);
    let card = '';
    if (show) {
      const role = show.kind === 'char' ? classLine(show) : TRAITS[show.style]?.name || '';
      const traits = [...(show.traits || [])].map((k) => TRAITS[k] ? `<span class="trait" title="${esc(TRAITS[k].desc)}">${esc(TRAITS[k].name)}</span>` : '').join('');
      const pas = (show.passives || []).filter((id) => ABILITIES[id]).map((id) => `<span class="trait pas" data-info="${id}" title="${esc(ABILITIES[id].desc)}">${esc(ABILITIES[id].name)}</span>`).join('');
      const sts = sh.statuses.map((s) => `<span class="st ${GOOD.has(s.id) ? 'g' : 'b'}">${STATUS_ICON[s.id] ? icon(STATUS_ICON[s.id]) : ''}${esc(stName(s))}${s.left != null ? ` <small>${s.left}%</small>` : s.id === 'praying' || s.id === 'chanting' ? ` <small>${s.value}</small>` : s.turns < 50 && !['defend', 'guard', 'overwatch'].includes(s.id) ? ` <small>${s.turns}</small>` : ''}</span>`).join('');
      card = `<div class="bt-card ${this.ds(show)}">
        <div class="bt-who">${icon(unitIcon(show))}<div><b>${esc(show.name)}</b> <small>Lv ${show.lvl}</small><div class="role">${esc(role)}</div></div></div>
        ${bar('hp', sh.hp, sh.maxHp, 'HP')}${sh.maxMp ? bar('mp', sh.mp, sh.maxMp, 'MP') : ''}${bar('sp', sh.sp, sh.maxSp, 'SP')}
        ${sh.casting ? bar('cast', Math.max(0, sh.casting.need - sh.casting.took), sh.casting.need, `Casting ${esc(ABILITIES[sh.casting.id]?.name || '')}: breaks after`) : ''}
        ${show.traits?.has('fury') ? bar('fury', Math.round(sh.fury || 0), 100 * (show.traitN?.fury || 1), `Fury +${Math.round((sh.fury || 0) * 0.4)}%`) : ''}
        ${show.tk ? this.tkHand(show) : ''}
        ${show.traits?.has('combo') ? `<div class="pips">Combo ${[1, 2, 3, 4].map((k) => `<i class="${(sh.combo?.n || 0) >= k ? 'on' : ''}"></i>`).join('')}</div>` : ''}
        ${sts ? `<div class="sts">${sts}</div>` : ''}${traits || pas ? `<div class="traits">${pas}${traits}</div>` : ''}</div>`;
    }
    const actions = u && this.mine(u) && !this.auto && !this.over && b.state === 'active' && !this.busy ? this.panelHTML(u) : '';
    const W = this.watch;
    const asked = this.clashOpen && b.clash ? b.clashAsked()[0] : null; // (a domain, and who may join in with one)
    const theirs = b.shared && u?.controlled && !this.mine(u) && u.owner ? this.g.coop?.nameOf(u.owner) : null;
    // turns taken together (co-op): the others choosing now, at the same time as you (or as each other)
    const together = b.shared && b.open?.length > 1 ? [...new Set(b.openUnits().filter((w) => !this.mine(w)).map((w) => this.g.coop?.nameOf?.(w.owner) || w.name))] : [];
    const withNote = actions && together.length ? `<div class="bt-together" title="Your turns came back to back: you both choose now, and each order is played as it is given">${icon('users')} Choosing at the same time as ${together.map(esc).join(' and ')}</div>` : '';
    const acting = this.skip && !this.over ? `<div class="bt-acting skipping">${icon('next')} Skipping to the end…</div>`
      : asked && !this.over ? `<div class="bt-acting">${esc((b.shared && asked.owner && this.g.coop?.nameOf?.(asked.owner)) || asked.name)} ${b.clash.F ? 'is choosing' : 'may join the clash'}…</div>`
      : !actions && !this.over && b.state === 'active' && u ? `<div class="bt-acting">${together.length > 1 ? `${together.map(esc).join(' and ')} are deciding at the same time…` : theirs ? (u.name === theirs ? `${esc(theirs)} is deciding…` : `${esc(theirs)} is deciding for ${esc(u.name)}…`) : `${esc(u.name)} is acting…`}${W?.note ? ` <small>${esc(W.note)}</small>` : ''}</div>` : '';
    // the round, always in view at the head of the turn order (a bout with a bell counts to it)
    const bell = W && W.bell !== false, rn = bell ? Math.min(BELL, this.roundNow()) : this.roundNow();
    const round = `<div class="bt-round" title="${bell ? `The bell rings after round ${BELL}: then the judges decide` : `A round ends once everyone has had a turn.${this.skipStuck ? '' : this.pvpSkip() ? ' Either of you can ask to skip to the end from round 1: it skips if you both agree.' : ` A fight still going in round ${SKIP_AFTER} can be skipped to its end.`}`} Past round ${RAMP.after}, everyone's damage grows by ${RAMP.step * 100}% every ${RAMP.every} rounds${b.ramp > 1 ? `: +${Math.round((b.ramp - 1) * 100)}% now` : ''}."><small>Round</small><b>${rn}</b>${bell ? `<small>of ${BELL}</small>` : ''}${b.ramp > 1 ? `<small class="grow">+${Math.round((b.ramp - 1) * 100)}% dmg</small>` : ''}</div>`;
    // (a fight between players: the vote's state; a pulse keeps its beat across redraws)
    const sv = this.pvpSkip() ? this.g.coop.pvp.skipLook() : null;
    const skipTitle = sv ? (sv.asking ? `Waiting for ${sv.name} to answer` : sv.theirs ? `${sv.name} pressed Skip: press it too and you both skip to the end` : sv.first ? `Ask ${sv.name} to skip to the end: if you both agree, Auto plays both sides out at once` : `Press Skip again: it pulses on ${sv.name}'s screen, and if they press it too you both skip`)
      : W && !W.play ? 'Skip to the end of the bout' : 'Skip to the end: Auto fights the rest out at once, your side too';
    const canSkip = this.canSkip(), fresh = canSkip && !this.skipShown; // (it slides in once, not on every redraw)
    this.skipShown = canSkip;
    const skipBtn = canSkip ? `<button class="cmd small skipnow${fresh ? ' fresh' : ''}${sv?.asking ? ' asking' : ''}${sv?.pulse ? ' pulse' : ''}" data-cmd="skip" title="${esc(skipTitle)}"${sv?.pulse ? ` style="animation-delay:-${(performance.now() % 900) / 1000}s"` : ''}>${icon('next')}<span>${sv?.asking ? 'Asking…' : 'Skip'}</span></button>` : '';
    this.main.classList.toggle('war', !!b.war);
    this.main.innerHTML = `${b.war ? this.warStrip(b) : ''}<div class="bt-order">${round}${order}</div>${card}${withNote}${actions ? `<div class="bt-bar">${actions}</div>` : acting}
      <div class="bt-side"><button class="cmd small" data-cmd="speed" title="Battle speed">${icon('fast')}<span>×${this.speed}</span></button>${b.coop?.watch || W?.live ? (this.over ? '' : `<button class="cmd small" data-cmd="leave" title="Stop watching this fight">${icon('back')}<span>Stop watching</span></button>`) : W?.practice && !this.over && !this.skip ? `<button class="cmd small" data-cmd="leave" title="End the practice here: nobody has won">${icon('back')}<span>Stop</span></button>` : this.ownerAuto && !this.over ? `<button class="cmd small on" data-cmd="takeover" title="Auto is playing your turns: take them back">${icon('auto')}<span>Take over</span></button>` : ''}${skipBtn}${(W && !W.play) || b.coop?.watch || this.skip ? '' : `<button class="cmd small ${this.auto ? 'on' : ''}" data-cmd="autoall" title="Let the party fight on its own">${icon('auto')}<span>Auto ${this.auto ? 'on' : 'off'}</span></button>`}<button class="cmd small ${this.showLog ? 'on' : ''}" data-cmd="log" title="Battle log">${icon('book')}</button></div>`;
    this.logEl.classList.toggle('hidden', !this.showLog);
    this.main.querySelectorAll('[data-cmd]').forEach((bt) => bt.onclick = () => this.cmd(bt.dataset.cmd));
    this.main.querySelectorAll('[data-ab]').forEach((bt) => bt.onclick = () => this.choose(bt.dataset.ab));
    this.main.querySelectorAll('[data-charge]').forEach((bt) => bt.onclick = () => this.choose(this.sel?.ab, null, +bt.dataset.charge));
    this.main.querySelectorAll('[data-info]').forEach((bt) => bt.onclick = (e) => { e.stopPropagation(); this.g.ui.skillPop(bt.dataset.info, this.cur?.ref); });
    this.main.querySelectorAll('[data-item]').forEach((bt) => bt.onclick = () => this.choose(null, bt.dataset.item));
    this.bindPanel();
  }

  // ------------------------------------------------------------------ the command panel (manual play)
  // A unit's spells and skills in compartments: a rail of kinds (pinned, all, attacks, healing, support, hexes,
  // summons, utility) beside a grid of compact tiles, a search when there are many, and the turn's commands in a
  // column of their own. 1-9 use the first nine tiles shown, [ and ] change the kind, long-press (or right-click) a
  // tile for its full card, and the star pins it to Pinned (kept on the character, so it lasts between fights).
  favs(u) { const r = u.ref && typeof u.ref === 'object' ? u.ref : null; return new Set(r ? r.favSkills || [] : (this.favMem ||= {})[u.name] || []); }
  toggleFav(u, id) {
    const f = this.favs(u);
    f.has(id) ? f.delete(id) : f.add(id);
    const r = u.ref && typeof u.ref === 'object' ? u.ref : null;
    if (r) r.favSkills = [...f]; else (this.favMem ||= {})[u.name] = [...f];
  }
  // the kinds this unit has, each with its skills in the unit's own order
  skillCats(u) {
    const list = this.skillList(u), favs = this.favs(u), by = {};
    for (const id of list) (by[abRole(ABILITIES[id])] ||= []).push(id);
    const cats = [];
    const pinned = list.filter((id) => favs.has(id));
    if (pinned.length) cats.push(['fav', 'Pinned', pinned]);
    cats.push(['all', 'All', list]);
    for (const [r, n] of AB_ROLES) if (by[r]) cats.push([r, CAT_SHORT[r] || n, by[r]]);
    return cats;
  }
  // what the grid shows now: [header or null, ids][] (All is split by kind), and the same ids flat for the hotkeys
  skillView(u) {
    const cats = this.skillCats(u), mem = (this.catMem ||= {});
    let cat = mem[u.uid] || 'all';
    if (!cats.some((c) => c[0] === cat)) cat = mem[u.uid] = 'all';
    const q = (this.skQ || '').trim().toLowerCase();
    const hit = (id) => !q || [ABILITIES[id].name, ABILITIES[id].desc || ''].join(' ').toLowerCase().includes(q);
    let groups;
    if (q) groups = [[null, this.skillList(u).filter(hit)]];
    else if (cat === 'all' && cats.length > 3) groups = cats.filter((c) => c[0] !== 'all' && c[0] !== 'fav').map((c) => [c[1], c[2]]);
    else groups = [[null, cats.find((c) => c[0] === cat)[2]]];
    return { cats, cat, q, groups, flat: groups.flatMap((g) => g[1]) };
  }
  tileHTML(u, id, i, favs) {
    const A = ABILITIES[id], why = this.b.canUse(u, id), cd = u.cds?.[id] > 0 ? u.cds[id] : 0;
    const cost = [A.mp ? `<i class="mp">${A.mp} MP</i>` : '', A.sp ? `<i class="sp">${A.sp} SP</i>` : ''].join('') || '<i class="free">free</i>';
    return `<button class="skill ${A.dtype && A.dtype !== 'weapon' ? 'el-' + A.dtype : ''}${why ? ' off' : ''}${cd ? ' cd' : ''}" data-ab="${id}" ${why ? 'aria-disabled="true"' : ''} title="${esc((A.desc || '') + (why ? ' — ' + why : ''))}">`
      + `<span class="sk-ic">${icon(abilityIcon(A))}</span><span class="sk-tx"><b>${esc(A.name)}</b><small>${why ? `<i class="why">${esc(why)}</i>` : cost}</small></span>`
      + `${A.tier ? `<span class="sk-tier">${ROMAN[A.tier] || A.tier}</span>` : ''}${cd ? `<span class="sk-cd">${cd}</span>` : ''}`
      + `<span class="sk-fav${favs.has(id) ? ' on' : ''}" data-fav="${id}" title="${favs.has(id) ? 'Unpin' : 'Pin to Pinned'}">${icon('star')}</span>${i < 9 ? `<kbd>${i + 1}</kbd>` : ''}</button>`;
  }
  gridHTML(u, V) {
    const favs = this.favs(u);
    let i = 0;
    const html = V.groups.filter((g) => g[1].length).map(([h, ids]) => `${h ? `<div class="sk-h">${esc(h)} <small>${ids.length}</small></div>` : ''}${ids.map((id) => this.tileHTML(u, id, i++, favs)).join('')}`).join('');
    return html || `<p class="sk-none">${V.q ? 'Nothing matches.' : 'No spells or skills.'}</p>`;
  }
  panelHTML(u) {
    const b = this.b, cmd = (c, ic, label, key, extra = '') => `<button class="cmd" data-cmd="${c}" ${extra}>${icon(ic)}<span>${label}</span>${key ? `<kbd>${key}</kbd>` : ''}</button>`;
    const shell = (top, rail, grid, cmds) => `${top}<div class="bt-deck">${rail ? `<nav class="bt-cats">${rail}</nav>` : ''}<div class="bt-grid">${grid}</div><div class="bt-cmds">${cmds}</div></div><div class="bt-peek"></div>`;
    if (this.mode === 'items') {
      const items = b.bag(u).filter((s) => ITEMS[s.id]?.use?.battle && s.n > 0);
      const grid = items.map((s) => `<button class="skill item" data-item="${s.id}"><span class="sk-ic">${icon('flask')}</span><span class="sk-tx"><b>${esc(ITEMS[s.id].name)}</b><small><i class="n">×${s.n}</i> ${esc(ITEMS[s.id].desc || '')}</small></span></button>`).join('') || '<p class="sk-none">No usable items.</p>';
      return shell('<div class="bt-hint">' + icon('flask') + ' <b>Items</b> — use one instead of acting this turn.</div>', '', grid, cmd('back', 'back', 'Back', 'Esc', 'class="cmd main"'));
    }
    if (this.mode === 'charge' && this.sel) {
      const A = ABILITIES[this.sel.ab], pray = A.worship === 'prayer';
      const opts = b.worshipCharges(u, this.sel.ab);
      const grid = opts.map((o) => `<button class="skill ${A.dtype && A.dtype !== 'weapon' ? 'el-' + A.dtype : ''}${o.ok ? '' : ' off'}" data-charge="${o.n}" ${o.ok ? '' : 'disabled'}><span class="sk-ic">${icon(abilityIcon(A))}</span><span class="sk-tx"><b>${o.n} turn${o.n > 1 ? 's' : ''} · ×${CHARGE[o.n].mul}</b><small>${o.ok ? `<i class="mp">${o.mp} MP</i>` : `<i class="why">${o.mp} MP — not enough</i>`} lasts ${CHARGE[o.n].turns}</small></span><kbd>${o.n}</kbd></button>`).join('');
      return shell(`<div class="bt-hint">${icon(abilityIcon(A))} <b>${esc(A.name)}</b> — how many turns will you ${pray ? 'pray' : 'chant'}? It lands at the start of your turn when they are up, and you take that turn as usual. Until then you ${pray ? 'kneel: no moving or acting' : 'dance: you can move but not act'}. Stun, sleep, frost, charm, fear or silence${pray ? ', or being knocked back,' : ''} breaks it and loses the MP.</div>`, '', grid, cmd('back', 'x', 'Cancel', 'Esc', 'class="cmd main"'));
    }
    if (this.mode === 'target' && this.sel) {
      const A = this.sel.item ? null : ABILITIES[this.sel.ab];
      const name = this.sel.item ? ITEMS[this.sel.item].name : A.name;
      const gather = A?.worship && this.sel.charge ? ` <small>gathered ${this.sel.charge} turn${this.sel.charge > 1 ? 's' : ''}${A.target === 'cell' ? ': a mark foes can see and step out of' : A.target === 'enemy' || A.target === 'ally' ? ': it follows them' : ''}</small>` : '';
      return `<div class="bt-aim"><span class="sk-ic ${A?.dtype && A.dtype !== 'weapon' ? 'el-' + A.dtype : ''}">${icon(this.sel.item ? 'flask' : abilityIcon(A))}</span><div class="bt-aim-tx"><div class="bt-hint"><b>${esc(name)}</b>${gather} — ${this.touch ? 'tap a lit tile, then tap again to confirm' : 'hover to preview, click to use'}.</div>
        ${A ? `<div class="bt-skillinfo">${abBody(this.sel.ab, null, u?.s, !!u?.noHands, u?.beguile || 0)}<div class="facts">${abilityFacts(this.sel.ab, u?.s, u?.beguile || 0).filter((f) => !A.kit || !/power|damage|normal hit|chance|Heals|: /.test(f)).map((f) => `<span>${esc(f)}</span>`).join('')}</div></div>` : `<div class="bt-skillinfo"><p>${esc(ITEMS[this.sel.item].desc || '')}</p></div>`}</div>
        <div class="bt-cmds">${cmd('back', 'x', 'Cancel', 'Esc', 'class="cmd main"')}</div></div>`;
    }
    const V = this.skillView(u);
    this.shown = V.flat;
    const idle = !u.acted && !(u.oppActs > 0); // an action Opportunist gave back does not make the turn an idle one
    const W = u.worship, pray = W?.kind === 'prayer';
    const guardLabel = W && u.acted ? (pray ? 'Keep praying' : 'Keep chanting') : idle && u.traits.has('guardstance') ? 'Guard' : idle && !u.moved ? 'Defend' : 'End turn';
    const hint = [b.canMove(u) ? '<em class="mv">blue</em> move' : '', !u.acted ? `<em class="at">red</em> attack (enemies you can reach are lit too — ${this.touch ? 'tap' : 'click'} one to move in and strike)` : ''].filter(Boolean).join(' · ');
    const wAb = W && ABILITIES[W.id];
    const wLine = wAb ? `<div class="bt-hint">${icon(pray ? 'sun' : 'note')} <b>${pray ? 'Praying' : 'Chanting'}: ${esc(wAb.name)}</b> — lands at the start of ${W.left <= 1 ? 'your next turn' : `your turn after ${W.left - 1} more`}${pray ? '' : ' (wherever you dance to)'}.</div>` : '';
    const many = this.skillList(u).length > 10;
    const rail = V.cats.length > 1 || many ? V.cats.map(([k, n, ids]) => `<button class="bt-cat${k === V.cat && !V.q ? ' on' : ''} c-${k}" data-cat="${k}" title="${esc(n)}">${icon(CAT_IC[k] || 'spark')}<span>${esc(n)}</span><small>${ids.length}</small></button>`).join('')
      + (many ? `<label class="bt-q">${icon('search')}<input type="search" data-skq placeholder="Find a skill" value="${esc(this.skQ || '')}"></label>` : '') : '';
    const cmds = [
      u.insideFrame ? cmd('exitframe','back','Exit · '+this.unit(u.frameId).hp+' HP','') : '',
      `<button class="cmd main" data-cmd="wait">${icon(guardLabel === 'End turn' ? 'hourglass' : 'guard')}<span>${guardLabel}</span><kbd>Space</kbd></button>`,
      cmd('items', 'flask', 'Items', 'I', u.acted ? 'disabled' : ''),
      b.canOverwatch(u) ? cmd('overwatch', 'eye', 'Overwatch', 'O') : '',
      W && b.canStopWorship(u) ? `<button class="cmd" data-cmd="stopw" title="Let it go: its MP is lost${W.began !== b.turn ? ', and you get this turn back' : ''}">${icon('x')}<span>${pray ? 'Stop praying' : 'Stop chanting'}</span></button>` : '',
      cmd('auto', 'auto', 'Auto', ''),
      b.canFlee ? cmd('flee', 'run', 'Flee', '', u.acted ? 'disabled' : '') : '',
    ].join('');
    const list = this.skillList(u);
    return shell(`${wLine}<div class="bt-hint">${hint || (W ? 'You kneel this turn.' : 'Turn done.')}</div>`, list.length ? rail : '', list.length ? this.gridHTML(u, V) : '<p class="sk-none">No spells or skills: attack, move, or use an item.</p>', cmds);
  }
  // what a tile does when touched: the grid is drawn again on a search without drawing the panel (the box keeps focus)
  bindPanel() {
    const bar = this.main.querySelector('.bt-bar'), u = this.cur;
    if (!bar || !u) { this.main.style.removeProperty('--barh'); return; }
    this.main.style.setProperty('--barh', bar.offsetHeight + 'px');
    bar.querySelectorAll('[data-cat]').forEach((bt) => bt.onclick = () => { (this.catMem ||= {})[u.uid] = bt.dataset.cat; this.skQ = ''; this.renderUI(); });
    const q = bar.querySelector('[data-skq]');
    if (q) {
      q.oninput = () => {
        this.skQ = q.value;
        const V = this.skillView(u); this.shown = V.flat;
        bar.querySelector('.bt-grid').innerHTML = this.gridHTML(u, V);
        bar.querySelectorAll('.bt-cat').forEach((c) => c.classList.toggle('on', !V.q && c.dataset.cat === V.cat));
        this.bindTiles(bar, u);
      };
      q.onkeydown = (e) => { if (e.key === 'Enter' && this.shown?.[0]) { e.preventDefault(); q.blur(); this.choose(this.shown[0]); } else if (e.key === 'Escape') { this.skQ = ''; q.blur(); this.renderUI(); } };
    }
    this.bindTiles(bar, u);
  }
  bindTiles(bar, u) {
    const peek = bar.querySelector('.bt-peek');
    bar.querySelectorAll('.bt-grid [data-ab]').forEach((bt) => {
      const id = bt.dataset.ab;
      bt.onclick = (e) => {
        if (bt.dataset.held) { delete bt.dataset.held; return; }
        if (e.target.closest('[data-fav]')) { e.stopPropagation(); this.toggleFav(u, id); this.renderUI(); return; }
        this.choose(id);
      };
      bt.oncontextmenu = (e) => { e.preventDefault(); this.g.ui.skillPop(id, u.ref); };
      let t = 0;
      bt.onpointerdown = (e) => { if (e.pointerType !== 'mouse') t = setTimeout(() => { bt.dataset.held = '1'; this.g.ui.skillPop(id, u.ref); }, 480); };
      bt.onpointerup = bt.onpointerleave = bt.onpointercancel = () => clearTimeout(t);
      if (peek && !this.touch) {
        bt.onmouseenter = () => { const A = ABILITIES[id], why = this.b.canUse(u, id); peek.innerHTML = `<b>${esc(A.name)}</b>${why ? ` <i class="why">${esc(why)}</i>` : ''} — ${esc(abilityLines(id, u?.s, true, false, u?.beguile || 0).lines.map(([t]) => t).join(' '))}`; peek.classList.add('on'); };
        bt.onmouseleave = () => peek.classList.remove('on');
      }
    });
  }
  // [ and ]: the kind before or after
  stepCat(u, d) {
    const V = this.skillView(u), i = V.cats.findIndex((c) => c[0] === V.cat);
    (this.catMem ||= {})[u.uid] = V.cats[(i + d + V.cats.length) % V.cats.length][0];
    this.skQ = '';
    this.renderUI();
  }
  // Trap Trick's hand (rpg/trickery.js): her own side sees the cards, the other side only how many she holds
  tkHand(u) {
    const T = u.tk, hats = T.hats?.length ? ` · ${T.hats.length} in the hat` : '';
    const open = u.side === 'ally' || this.mine(u);
    const cards = open ? T.hand.map((c) => `<i class="tkc${c.s === 'H' || c.s === 'D' ? ' red' : c.s === 'J' ? ' joker' : ''}">${esc(cardName(c))}</i>`).join('') : T.hand.map(() => '<i class="tkc back"></i>').join('');
    return `<div class="tkhand" title="Her hand: suits feed her card plays, and Show Hand reads it as a poker hand">${cards}<small>${T.deck.length} in deck${hats}</small></div>`;
  }
  // A battle of the war: what you are there to do, and how much fight each line has left.
  warStrip(b) {
    const W = b.war;
    if (W.escape) {
      const left = b.units.filter((u) => u.alive && u.side === 'ally' && u.line).length;
      return `<div class="bt-war esc"><div class="obj">${icon('run')}<b>Get out to the west</b><span>Reach the gold edge and end your turn there. Men next to you follow you out.</span></div><div class="tally">Out: <b>${W.saved}</b> · still on the field: <b>${left}</b></div></div>`;
    }
    const goal = W.objective === 'hold' ? `Hold: ${b.holdLeft()} round${b.holdLeft() === 1 ? '' : 's'} more` : W.objective === 'head' ? 'Cut down their commander' : 'Break their line';
    const bar = (side, label) => `<div class="morale ${side}${W.broken[side] ? ' broken' : ''}"><span>${label}</span><i style="width:${Math.round(W.morale[side])}%"></i><em>${W.broken[side] ? 'Broken' : Math.round(W.morale[side])}</em></div>`;
    const coming = b.coming.filter((u) => u.side === 'enemy').length;
    return `<div class="bt-war"><div class="obj">${icon('banner')}<b>${esc(goal)}</b>${coming ? `<span>${coming} more on the way</span>` : ''}</div>${bar('ally', 'Our line')}${bar('enemy', 'Their line')}</div>`;
  }
  // A routing soldier runs for his own edge of the field and is gone.
  async runOff(m, u) {
    const W = this.b.war, sgn = (u?.side === 'ally' ? -1 : 1) * W.sign;
    const dx = W.axis === 'x' ? sgn : 0, dz = W.axis === 'z' ? sgn : 0;
    const a = m.position.clone(), to = a.clone().add(new THREE.Vector3(dx * 3.5, 0, dz * 3.5));
    m.userData.yawT = m.rotation.y = Math.atan2(dx, dz);
    m.userData.anim = 'run';
    m.userData.label?.remove();
    this.tween(0.7, (k) => { m.position.lerpVectors(a, to, k); m.userData.ring.visible = false; if (Math.random() < 0.25) this.vfx.dust(m.position.clone().setY(a.y + 0.05), 1, { speed: 0.6 }); }).then(() => this.removeModel(u?.uid || [...this.models].find(([, x]) => x === m)?.[0]));
    await this.wait(0.12);
  }
  // (co-op) Auto has been playing your turns since you left them too long: you play them again
  takeBack() {
    if (!this.ownerAuto) return;
    this.ownerAuto = false;
    this.g.coop?.battle?.takeBack(this.b);
    this.toast('Your turns are yours again.');
    this.renderUI();
  }
  // ------------------------------------------------------------------ rounds and skipping
  // The round on screen: a bout's own count, the one its bell rings at (rpg/arena.js boutRounds), or the battle's
  // (rpg/combat.js countRound).
  roundNow() { const b = this.b; return !b ? 1 : this.watch ? boutRounds(b.turn, this.watchN) : Math.max(1, b.round || 0); }
  // Skip is offered for a bout watched from the stands (someone else's) at once, as it always was, and for a fight of
  // yours (a Ranked bout too) only once it is still going in round SKIP_AFTER. Never in a fight shared with other
  // players (every game there plays the same turns as they come), nor once a skip has given up on a stand-off.
  // A fight between two players (game/cooppvp.js) is the exception: Skip from round 1, by vote of both.
  canSkip() {
    const b = this.b, W = this.watch;
    if (!b || this.over || this.skip || this.skipStuck || b.state !== 'active') return false;
    if (this.pvpSkip()) return true;
    if (b.shared || b.coop?.watch) return false;
    if (W?.live) return W.live.over(); // a live match is still being fought: there is no end to skip to until there is
    if (W && (!W.play || W.practice)) return true; // (nothing rides on a practice)
    return this.roundNow() >= SKIP_AFTER;
  }
  // Are you a player in a fight between players (not watching it)? Skip there goes by vote (cooppvp.js skipPress).
  pvpSkip() {
    const b = this.b, M = b?.meta, me = this.g?.coop?.meKey;
    return !!(b?.shared && M?.coopPvp && !b.coop?.watch && me && (M.pvpAtk === me || M.pvpDef === me));
  }
  // A press after the prompt (yours or the other player's): the button pulses on both screens (cooppvp.js), and the
  // screen is drawn again when the pulse has run out.
  skipPulse() {
    this.renderUI();
    clearTimeout(this.pulseT);
    this.pulseT = setTimeout(() => { if (this.b && !this.over) this.renderUI(); }, SKIP_PULSE_MS + 60);
  }
  // Skip: Auto fights the rest of it out, your side too, with no pauses; the field races on to the end (advance).
  // force: both players of a fight between players agreed (or you are watching theirs, and they did).
  startSkip(force = false) {
    if (force ? (!this.b || this.over || this.skip || this.b.state !== 'active') : !this.canSkip()) return;
    const W = this.watch, yours = this.b.coop?.watch ? false : !W || W.play, wasManual = !this.auto;
    if (yours) this.auto = true;
    this.skip = true; this.skipAt = this.roundNow(); this.skipYield = 0; this.skipLow = {}; this.skipMoved = this.skipAt; this.skipProgress();
    for (const tw of this.tweens.splice(0)) { tw.fn(1); tw.res(); }
    for (const w of this.waits.splice(0)) w.res();
    this.clearTiles(); this.fc.classList.add('hidden');
    if (this.clashV.asking) this.clashV.close();
    this.mode = 'idle'; this.sel = null; this.pending = null; this.preview = null;
    if (yours) this.log(`<i>Skipped in round ${this.skipAt}: Auto fights the rest out.</i>`);
    this.renderUI();
    // it was your move: Auto takes it (on Auto already, the turn is being played by advance)
    const u = this.cur;
    if (wasManual && u && this.mine(u) && !this.busy && !this.b.charmed(u)) this.autoTurn();
  }
  // How long since the fight last went anywhere, in rounds: each side's health left (the fallen count as none, the
  // summoned not at all) as a share of its whole, and a new low on either side by 1% or more is ground lost. A fight
  // that drags still sets new lows every few rounds; one where neither side can be killed (both heal or regrow what
  // they take, or nothing gets through) never does.
  skipProgress() {
    const sides = {}, n = this.roundNow();
    for (const u of this.b.units) {
      if (u.prop || u.summoner) continue;
      const t = (sides[u.side] ||= { hp: 0, max: 0 });
      t.max += u.maxHp || 0; if (u.alive) t.hp += Math.max(0, u.hp || 0);
    }
    for (const [k, t] of Object.entries(sides)) {
      const f = t.max ? t.hp / t.max : 0;
      if (this.skipLow[k] == null || f < this.skipLow[k] - 0.01) { if (this.skipLow[k] != null) this.skipMoved = n; this.skipLow[k] = f; }
    }
    return n - this.skipMoved;
  }
  // While skipping: the field drawn as the rules have it and the round kept up. A stand-off (STANDOFF rounds with no
  // ground lost, or SKIP_CAP rounds in all) is given up on, and the fight goes on before your eyes, still on Auto, to
  // take over or flee.
  skipTick() {
    this.snapModels();
    const n = this.roundNow(), el = this.main.querySelector('.bt-round b');
    if (el) el.textContent = String(this.watch && this.watch.bell !== false ? Math.min(BELL, n) : n);
    if (this.skipProgress() < STANDOFF && n - this.skipAt < SKIP_CAP) return;
    this.skip = false; this.skipStuck = true;
    this.toast('No end in sight: the fight goes on before your eyes.');
    this.log(`<i>Round ${n}: no end in sight, so the skip stops here.</i>`);
    this.renderUI();
  }
  cmd(c) {
    if (c === 'speed') { this.speed = SPEEDS[(SPEEDS.indexOf(this.speed) + 1) % SPEEDS.length]; this.renderUI(); return; }
    if (c === 'skip') { if (this.pvpSkip()) this.g.coop.pvp.skipPress(); else this.startSkip(); return; }
    if (c === 'autoall') { if (this.skip || (this.watch && !this.watch.play)) return; this.auto = !this.auto; this.renderUI(); if (this.auto && this.clashV.asking) this.clashV.close(); else if (this.auto && this.mine(this.cur) && !this.busy) this.autoTurn(); return; }
    if (c === 'log') { this.showLog = !this.showLog; this.renderUI(); this.logEl.scrollTop = this.logEl.scrollHeight; return; }
    if (c === 'leave') { if (this.b?.coop?.watch) this.leaveShared('watch'); else if (this.watch?.live || this.watch?.practice) this.leaveLive(); return; }
    if (c === 'takeover' || (this.ownerAuto && c !== 'autoall')) { this.takeBack(); if (c === 'takeover') return; }
    if ((this.watch && !this.watch.play) || this.b?.coop?.watch) return; // nothing else is yours to command in someone else's bout
    if (this.busy || !this.cur || !this.mine(this.cur)) return;
    if (c === 'items') { this.mode = 'items'; this.renderUI(); }
    else if (c === 'back') this.cancel();
    else if (c === 'exitframe') this.order({op:'act',uid:this.cur.uid,id:'frame_exit',x:this.cur.x,z:this.cur.z});
    else if (c === 'wait') this.endTurnCmd();
    else if (c === 'overwatch') this.overwatch();
    else if (c === 'stopw') this.stopWorship();
    else if (c === 'auto') this.autoTurn();
    else if (c === 'flee') this.flee();
  }
}

function bar(cls, v, max, label) {
  return `<div class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, v / Math.max(1, max) * 100))}%"></i><span>${label} ${cls === 'fury' ? '' : `${v}/${max}`}</span></div>`;
}
function classLine(u) {
  const cl = Object.entries(u.ref?.classes || {}).filter(([k]) => CLASSES[k]).sort((a, b) => b[1] - a[1]);
  const top = cl[0]?.[0];
  return [cl.slice(0, 3).map(([k, n]) => `${className(k, u.ref)} ${n}`).join(' · '), CLASS_STYLE[top]?.role].filter(Boolean).join(' — ');
}
export function unitIcon(u) {
  if (u.boss) return 'crown';
  if (u.kind === 'npc') return 'user';
  if (u.kind === 'monster') return u.tags?.includes('undead') ? 'skull' : u.tags?.includes('beast') ? 'paw' : u.s?.ranged ? 'bow' : 'sword';
  const w = u.weaponKind;
  if (u.s?.ranged || w === 'bow') return 'bow';
  if (w === 'staff' || w === 'wand') return 'staff';
  if (!w || w === 'fist') return 'fist';
  if (w === 'dagger') return 'dagger';
  if (w === 'spear') return 'spear';
  if (w === 'axe' || w === 'greataxe') return 'axe';
  return 'sword';
}
