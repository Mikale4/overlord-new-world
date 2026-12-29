// Unique race passives in battle (this game's own; the list is data/unique.js). A mixin on Battle (rpg/combat.js):
// the engine calls these hooks at the moments each passive works, and the AI (rpg/battleai.js) values the ones you
// use through uqValue. A unit has a race passive when it is a person of that race (u.kind 'char', not a beast in
// someone's service); a Doppelganger's Copycat lends it another's for a few turns (u.mimic).
import { ABILITIES, STATUS_NAMES, isSpellAb, FESTER_HEAL } from '../data/abilities.js';
import { ITEMS } from '../data/items.js';
import { MONSTERS, monsterXP, rollLoot } from '../data/monsters.js';
import { UNIQUE, practiceBonus, breathOf } from '../data/unique.js';
import { ELEMENTS } from '../data/wyrm.js';
import { clamp } from '../core/math.js';

const cheb = (ax, az, bx, bz) => Math.max(Math.abs(ax - bx), Math.abs(az - bz));
const DIRS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
let AB_ID = null; // ability object -> id (attackCalc is handed the ability, not its id)
const abId = (ab) => (AB_ID ||= new Map(Object.entries(ABILITIES).map(([k, v]) => [v, k]))).get(ab);
const fleshy = (t) => !t.tags?.includes('construct');
// Overclocked Core (automaton; owner's rule): the odds of an extra turn as one ends, the most a round, and its cost
export const OC_ODDS = 0.3, OC_MAX = 3, OC_COST = 0.1;
// Rotting Bite (zombie; owner's rule, bare hands only): the skills the hand itself does, a grab, a touch, a palm, a
// pointed finger. These leave rot whatever is held and at any range (Blight Touch, 4 cells). (tests/race_unique.test.mjs
// checks every id is a real ability.)
export const HAND_SKILLS = new Set([
  // the Zombie's own, and its racial classes' (Grave Brute, Plague Priest) and the undead's
  'grasping_hands', 'grave_grip', 'gut_punch', 'blight_touch', 'death_fist',
  // spells and prayers laid on with the hand (a negative-energy touch withers the living)
  'chill_touch', 'touch_of_undeath', 'shocking_grasp', 'frostbite', 'grave_touch', 'lay_on_hands',
  // other bodies' grabs and touches, should a zombie come by them
  'chilling_touch', 'soul_chill', 'dissolving_touch', 'corroding_touch', 'troll_grip', 'grab_and_squeeze', 'scaled_fist',
  'claw_of_the_wyrm', 'icefall', 'mana_fist',
]);
const DISABLED = ['stun', 'sleep', 'frozen', 'shutdown', 'engulfed']; // a foe in one of these does nothing next turn
const humanoid = (t) => t.tags?.includes('humanoid') && !t.tags.includes('undead') && !t.tags.includes('construct');
// one no bigger than u (Body Toss, Swallow Whole): not a boss, not a giant of a thing, not much stouter than u
const smaller = (u, t) => !t.boss && !t.tags?.includes('giant') && !t.tags?.includes('dragon') && t.maxHp <= u.maxHp * 1.2;
// what a wild beast of the land is (Call of the Wild): ctx.land is set by game.js startBattle
export function wildBeastFor(land, lvl) {
  if (land === 'cave') return 'roach';
  if (land === 'forest') return lvl >= 12 ? 'dire_wolf' : 'wolf';
  return lvl >= 12 ? 'dire_wolf' : 'boar';
}

export const Racial = {
  uqRace(u) { return u?.kind === 'char' && !u.ref?.monster && UNIQUE[u.race] ? u.race : null; },
  // u has this race's passive: its own, or one a Copycat lent it
  uqHas(u, race) { return !!u && (this.uqRace(u) === race || u.mimic?.race === race); },
  // how much of a Born Talent u has: 0 none, 1, or 2 for the Gifted's (data/unique.js)
  talent(u, id) { return u?.talents ? u.talents[id] || 0 : u?.talent === id ? 1 : 0; },
  riderOf(b) { return b?.rider ? this.units.find((v) => v.uid === b.rider && v.alive && v.mount === b.uid) || null : null; },
  mountOf(r) { return r?.mount ? this.units.find((v) => v.uid === r.mount && v.alive) || null : null; },

  // ---------------------------------------------------------------- the opening of the fight
  uqOpening() {
    for (const u of this.units) {
      if (!u.alive) continue;
      if (this.uqHas(u, 'dwarf') && !this.has(u, 'stood')) u.statuses.push({ id: 'stood', turns: 99 });
      // the Fallen Host (Wings of Ruin): a fallen angel's Lesser Fallen Angels descend beside it
      if (this.uqRace(u) === 'fallen_angel' && u.ref) this.fallenHostArrives(u);
      if (this.talent(u, 'lucky')) u.luck = this.talent(u, 'lucky');
      // a werewolf caught by the night changes before anything else happens
      if (this.uqHas(u, 'werewolf') && this.ctx.night) {
        u.statuses.push({ id: 'wolfform', turns: 3 });
        this.emit({ type: 'status', uid: u.uid, status: 'wolfform', text: `The moon is up. ${u.name} changes into the wolf! (Moon-Change)` });
      }
    }
  },

  // ---------------------------------------------------------------- a unit's turn
  // At the start of u's turn, after its burns and regeneration. Returns false if u fell.
  uqStartTurn(u) {
    // the hive's marks last until the one who made them acts again
    for (const v of this.units) if (v.statuses.length) v.statuses = v.statuses.filter((s) => !(s.id === 'hivemark' && s.src === u.uid));
    u.wingUsed = false; u.ruinUsed = false; u.run = null; u.flew = false;
    if (u.mimic && --u.mimic.turns <= 0) this.endMimic(u);
    // a ghost inside another waits there to be thrown out
    if (u.inside) { this.skipTurn = true; return true; }
    // swallowed by a slime: the acid works on it, and it fights to get out
    if (u.engulfedBy) {
      const s = this.units.find((v) => v.uid === u.engulfedBy);
      if (!s?.alive) { this.unstow(u, s || u); return u.alive; }
      this.damage(u, Math.max(1, Math.round(4 + s.lvl * 0.9 + u.maxHp * 0.04)), 'acid', s, { dot: true, text: `${s.name}'s acid eats at ${u.name}.` });
      if (!u.alive) return false;
      u.struggle = (u.struggle || 0) + 1;
      const odds = clamp(0.15 + 0.12 * u.struggle + ((u.s.fort || 0) - (s.s.patk ?? s.s.matk ?? 0)) * 0.01, 0.1, 0.85);
      if (this.rng.chance(odds)) { this.emit({ type: 'callout', uid: u.uid, label: 'Breaks free' }); this.unstow(u, s); }
      else { this.emit({ type: 'skip', uid: u.uid, text: `${u.name} struggles inside ${s.name}, and cannot get out.` }); this.skipTurn = true; }
      return u.alive;
    }
    // a naga's coils crush what they hold, while the naga is still there to hold it
    const co = this.stat(u, 'coiled');
    if (co) {
      const n = this.units.find((v) => v.uid === co.src);
      if (!n?.alive || n.stowed || cheb(n.x, n.z, u.x, u.z) > 1) { this.unstat(u, 'coiled'); this.emit({ type: 'text', text: `The coils round ${u.name} fall away.` }); }
      else this.damage(u, Math.max(1, Math.round(4 + n.lvl * 0.9)), 'blunt', n, { dot: true, text: `${n.name}'s coils crush ${u.name}.` });
      if (!u.alive) return false;
    }
    // a succubus's allure: a humanoid near one must resist, or cannot bring itself to target her this turn
    if (humanoid(u) && !u.immune?.includes('charm')) {
      for (const s of this.units) {
        if (!s.alive || s.stowed || !this.uqHas(s, 'succubus') || !this.hostile(u, s) || cheb(s.x, s.z, u.x, u.z) > 2) continue;
        if (this.rng.chance(this.landOdds(s, u, 0.6, 'charm', { kind: 'debuff', school: 'racial' }))) {
          u.statuses.push({ id: 'allured', turns: 1, src: s.uid });
          this.emit({ type: 'status', uid: u.uid, status: 'allured', text: `${u.name} cannot bring themselves to strike at ${s.name}. (Fatal Allure)` });
        }
      }
    }
    return true;
  },
  // At the end of u's turn (after its statuses counted down and its next turn was set).
  uqEndTurn(u, forced) {
    if (!u.alive) return;
    if (this.uqHas(u, 'dwarf') && !u.moved && !this.has(u, 'stood')) {
      u.statuses.push({ id: 'stood', turns: 99 });
      this.emit({ type: 'status', uid: u.uid, status: 'stood', text: `${u.name} sets their feet. (Mountain's Root: Defence +30%)` });
    }
    // Overclocked Core (owner's rule): after a turn it took (not one lost: forced), OC_ODDS of another straight after
    // (ocNow: combat.js next takes it first), up to OC_MAX a round. Each costs OC_COST of max HP and leaves it Slowed
    // until the end of its next turn (2: the extra turn, then the one after; a fresh one sets it back to 2). One that
    // cannot pay it (owner's rule) burns out: dead, with no extra turn (only Undying holds it back, at 1 HP).
    if (!forced && this.state === 'active' && this.uqHas(u, 'automaton')) {
      const R = this.round || 0;
      if (u.ocRound !== R || u.ocN == null) { u.ocRound = R; u.ocN = 0; }
      if (u.ocN < OC_MAX && this.rng.chance(OC_ODDS)) {
        const mana = u.s.art?.coreMp ? Math.max(1, Math.round(u.maxMp * OC_COST)) : 0; // an Arcane Core pays in MP (data/linegifts.js)
        if (mana && u.mp < mana) return this.uqEndLast(u);
        u.ocN++;
        if (mana) {
          u.mp -= mana; u.ct += 100; u.ocNow = true;
          const sl = this.stat(u, 'slow');
          if (sl) sl.turns = Math.max(sl.turns, 2); else u.statuses.push({ id: 'slow', turns: 2 });
          this.emit({ type: 'callout', uid: u.uid, label: 'Overclocked Core', text: `${u.name}'s core runs past its limit: another turn! (${u.ocN} of ${OC_MAX} this round, ${mana} MP, Slowed)` });
          return this.uqEndLast(u);
        }
        const cost = Math.max(1, Math.round(u.maxHp * OC_COST));
        u.hp -= cost;
        const burnt = u.hp <= 0 && !(u.undying > 0);
        this.emit({ type: 'damage', uid: u.uid, amount: cost, dtype: 'true', src: u.uid, kill: burnt, text: `${u.name} takes ${cost} damage.` });
        if (burnt) {
          this.emit({ type: 'callout', uid: u.uid, label: 'Overclocked Core', text: `${u.name}'s core runs past its limit and burns out: it cannot pay the cost.` });
          this.kill(u, null); // its own doing: no one's kill
        } else {
          if (u.hp <= 0) { u.undying--; u.hp = 1; this.emit({ type: 'text', uid: u.uid, text: `${u.name} refuses to fall! (Undying${u.undying ? `: ${u.undying} more this battle` : ''})` }); }
          u.ct += 100; u.ocNow = true;
          const sl = this.stat(u, 'slow');
          if (sl) sl.turns = Math.max(sl.turns, 2); else u.statuses.push({ id: 'slow', turns: 2 });
          this.emit({ type: 'callout', uid: u.uid, label: 'Overclocked Core', text: `${u.name}'s core runs past its limit: another turn! (${u.ocN} of ${OC_MAX} this round, ${cost} HP, Slowed)` });
        }
      }
    }
    this.uqEndLast(u);
  },
  // a possession lasts the one turn
  uqEndLast(u) { const p = this.stat(u, 'possessed'); if (p) this.endPossession(u, p); },
  // how far u moves, with its race's help
  uqMove(u, m) {
    if (this.has(u, 'wolfform')) m += 2;
    if (this.uqHas(u, 'beastman') && this.foesOf(u).some((f) => f.hp < f.maxHp * 0.5)) m += 1;
    return m;
  },
  // ground that slows u (Winter's Wake): frozen by a foe's side
  frostSlows(u, x, z) { const g = this.groundAt(x, z); return g?.type === 'frost' && g.side && g.side !== u.side && !u.flying; },

  // ---------------------------------------------------------------- walking
  // before u walks path (minotaur's run, a naga letting go, a dwarf off its root, a rider getting down)
  uqWalkStart(u, path) {
    if (path.length < 2) return;
    if (this.has(u, 'stood')) this.unstat(u, 'stood');
    if (u.flying) u.flew = true;
    const d = path.slice(1).map(([x, z], i) => [x - path[i][0], z - path[i][1]]);
    u.run = d.every(([dx, dz]) => dx === d[0][0] && dz === d[0][1]) ? { dx: d[0][0], dz: d[0][1], n: d.length } : null;
    for (const v of this.units) if (v.alive && this.stat(v, 'coiled')?.src === u.uid) { this.unstat(v, 'coiled'); this.emit({ type: 'text', text: `${u.name} lets ${v.name} go.` }); }
    if (u.mount) this.dismount(u);
  },
  // after u walked path: frost where a frost giant walked
  uqWalkEnd(u, path) {
    if (this.uqHas(u, 'frost_giant') && path.length > 1) {
      const n = Math.max(2, this.alive().length);
      for (const [x, z] of path) {
        const old = this.groundAt(x, z);
        if (old && old.type !== 'frost') continue; // fire, brambles, holy ground stay what they are
        if (this.grid.water[this.idx(x, z)]) continue;
        this.ground.set(x + ',' + z, { type: 'frost', x, z, until: this.turn + 2 * n, src: u.uid, side: u.side, lvl: u.lvl });
      }
      this.emit({ type: 'ground' });
    }
  },
  // a rider carried along a step of its beast's walk
  carry(b, x, z) { const r = this.riderOf(b); if (r) { r.x = x; r.z = z; } return r; },

  // ---------------------------------------------------------------- Mount (magical beast)
  mountUp(b, r) {
    if (!r || r === b || r.mount || b.rider || this.riderOf(r)) return false;
    r.mount = b.uid; b.rider = r.uid;
    const from = [r.x, r.z];
    r.x = b.x; r.z = b.z;
    this.emit({ type: 'mount', uid: r.uid, beast: b.uid, from, x: b.x, z: b.z, text: `${r.name} climbs onto ${b.name}'s back. (Mount)` });
    return true;
  },
  dismount(r, quiet = false) {
    const b = this.units.find((v) => v.uid === r.mount);
    if (b && b.rider === r.uid) b.rider = null;
    r.mount = null;
    if (!quiet) this.emit({ type: 'dismount', uid: r.uid, x: r.x, z: r.z, text: `${r.name} gets down from ${b?.name || 'the beast'}.` });
  },

  // ---------------------------------------------------------------- one off the field for a while (swallowed, a ghost inside)
  stow(u, host) {
    if (u.mount) this.dismount(u, true);
    const r = this.riderOf(u); if (r) this.dismount(r, true);
    u.stowed = { x: u.x, z: u.z, host: host.uid };
    u.x = -999; u.z = -999;
    this.emit({ type: 'stow', uid: u.uid, host: host.uid });
  },
  unstow(u, near) {
    if (!u.stowed) return false;
    const at = [[near.x, near.z], ...DIRS8.map(([dx, dz]) => [near.x + dx, near.z + dz])].find(([x, z]) => this.inside(x, z) && this.free(x, z))
      || [u.stowed.x, u.stowed.z];
    u.x = at[0]; u.z = at[1]; u.stowed = null; u.engulfedBy = null; u.inside = null; u.struggle = 0;
    this.unstat(u, 'engulfed');
    this.emit({ type: 'unstow', uid: u.uid, x: u.x, z: u.z });
    return true;
  },

  // ---------------------------------------------------------------- what a unit may aim at
  // u may not aim at t: coiled round by another, or allured by t
  uqBarred(u, t) {
    if (!u.statuses.length || !this.hostile(u, t)) return false;
    for (const s of u.statuses) {
      if (s.id === 'allured' && s.src === t.uid) return true;
      if (s.id === 'coiled' && s.src !== t.uid) return true;
    }
    return false;
  },
  // a beastman smells a wounded foe through any hiding
  scents(u, t) { return this.uqHas(u, 'beastman') && t.hp < t.maxHp * 0.5; },
  // the cells a race power can be aimed at (null: the usual rules)
  uqTargets(u, id, ab, fx, fz) {
    const near = (r, ok) => {
      const out = [];
      for (const v of this.units) if (v.alive && !v.stowed && v !== u && cheb(fx, fz, v.x, v.z) <= r && ok(v) && !out.some(([x, z]) => x === v.x && z === v.z)) out.push([v.x, v.z]);
      return out;
    };
    switch (ab.uqAct) {
      case 'parley': return near(3, (t) => this.hostile(u, t) && humanoid(t) && !t.boss && t.hp < t.maxHp * 0.3 && !this.uqBarred(u, t) && !t.mount);
      case 'hurl': return near(1, (t) => smaller(u, t) && !t.mount && !t.rider && !this.uqHas(t, 'dwarf') && Math.abs(this.h(t.x, t.z) - this.h(fx, fz)) <= 2);
      case 'glutton': {
        const out = [];
        for (const c of this.corpses) if (cheb(fx, fz, c.x, c.z) <= 1 && c.side !== u.side && !this.unitAt(c.x, c.z) && !out.some(([x, z]) => x === c.x && z === c.z)) out.push([c.x, c.z]);
        return out;
      }
      case 'coil': return near(1, (t) => this.hostile(u, t) && !this.has(t, 'coiled') && !this.uqBarred(u, t) && !t.flying);
      case 'engulf': return near(1, (t) => this.hostile(u, t) && smaller(u, t) && !this.uqBarred(u, t));
      case 'possess': return near(1, (t) => this.hostile(u, t) && !t.boss && !t.tags?.includes('construct') && !this.uqBarred(u, t));
      case 'copy': return near(ab.range || 1, (t) => (!t.summoner || t.kind === 'char') && !(ab.copy && u.mimic?.of === t.uid));
      case 'mount': return near(1, (t) => !this.hostile(u, t) && t.side === u.side && !t.mount && !t.rider && !this.uqHas(t, 'magical_beast') && !t.tags?.includes('giant') && t.kind === 'char');
      case 'head': {
        const out = [];
        for (let z = fz - 3; z <= fz + 3; z++) for (let x = fx - 3; x <= fx + 3; x++) if (this.inside(x, z) && !this.grid.blocked[this.idx(x, z)]) out.push([x, z]);
        return out;
      }
      default: return null;
    }
  },
  // the cells of a cone from u toward (tx,tz), r cells long (Bloodline Breath)
  coneCells(u, tx, tz, r) {
    const ax = tx - u.x, az = tz - u.z, al = Math.hypot(ax, az);
    if (!al) return [];
    const out = [];
    for (let z = u.z - r; z <= u.z + r; z++) for (let x = u.x - r; x <= u.x + r; x++) {
      if (!this.inside(x, z) || (x === u.x && z === u.z) || cheb(u.x, u.z, x, z) > r) continue;
      const bx = x - u.x, bz = z - u.z;
      if ((ax * bx + az * bz) / (al * Math.hypot(bx, bz)) >= 0.68) out.push([x, z]);
    }
    return out;
  },

  // ---------------------------------------------------------------- the numbers of a blow
  uqAcc(u, t, dh) {
    let a = 0;
    const hm = this.stat(t, 'hivemark');
    if (hm && hm.src !== u.uid) { const z = this.units.find((v) => v.uid === hm.src); if (z && z.side === u.side) a += 15; }
    a += [0, 5, 8][this.leads(u)];
    if (u.mount) a += 10;
    if (dh >= 2 && this.uqHas(u, 'bafolk')) a += 5;
    return a;
  },
  // a Born Leader within 3 cells of u, on its side (u itself counts)
  leads(u) { let n = 0; for (const v of this.units) { const k = v.alive && v.side === u.side && !v.stowed ? this.talent(v, 'leader') : 0; if (k > n && cheb(v.x, v.z, u.x, u.z) <= 3) n = k; } return n; },
  uqDefMul(t) { return (this.has(t, 'stood') && this.uqHas(t, 'dwarf') ? 1.3 : 1) * (this.has(t, 'molted') ? 0.6 : 1); },
  // what a race passive adds to a blow's damage multiplier, and why (for the forecast)
  uqMult(u, t, ab, physical, dh) {
    let m = 0;
    const notes = [];
    const melee = physical && cheb(u.x, u.z, t.x, t.z) <= 1 && !(ab.kind === 'ranged') && (!u.s.ranged || u.s.both);
    if (this.uqHas(u, 'goblin')) {
      const n = this.units.filter((v) => v.alive && v !== u && !v.stowed && v.side === u.side && !this.hostile(u, v) && cheb(v.x, v.z, t.x, t.z) <= 1).length;
      if (n) { m += 0.1 * n; notes.push(`Gang Up +${n * 10}%`); }
    }
    if (u.trophies) { m += 0.05 * u.trophies; notes.push(`Warpath +${u.trophies * 5}%`); }
    if (this.uqHas(u, 'beastman') && t.hp < t.maxHp * 0.5) { m += 0.15; notes.push('Blood Scent +15%'); }
    if (dh >= 2 && physical && this.uqHas(u, 'bafolk')) { m += 0.1; notes.push('Sure-Footed: high ground ×2'); }
    if (melee && this.uqHas(u, 'birdman') && (u.flew || dh >= 2)) { m += 0.4; notes.push('Dive +40%, no counter'); }
    const g = this.goring(u, t, ab, physical);
    if (g) { m += 0.1 * g; notes.push(`Gore Charge +${g * 10}%, knockback`); }
    if (physical && this.has(u, 'wolfform')) { m += 0.35; notes.push('Wolf form +35%'); }
    { const n = [0, 5, 8][this.leads(u)]; if (n) { m += n / 100; notes.push(`Born Leader +${n}%`); } }
    if (u.mount) { m += 0.1; notes.push('From the beast\'s back +10%'); }
    if (u.ref && this.uqHas(u, 'elf')) { const p = practiceBonus(u.ref, abId(ab)); if (p) { m += p; notes.push(`Practised +${Math.round(p * 1000) / 10}%`); } }
    return { m, notes };
  },
  // Gore Charge: a melee blow at the end of a straight run toward the foe; the cells run (up to 5), or 0
  goring(u, t, ab, physical) {
    if (!physical || !u.run || !this.uqHas(u, 'minotaur') || (u.s.ranged && !u.s.both) || ab.kind === 'ranged' || cheb(u.x, u.z, t.x, t.z) > 1) return 0;
    return Math.sign(t.x - u.x) === u.run.dx && Math.sign(t.z - u.z) === u.run.dz ? Math.min(5, u.run.n) : 0;
  },
  // no counter answers a dive (a melee blow, as uqMult counts it: a shot or a spell from the sky can be answered)
  noCounter(u, t, ab) {
    if (!this.uqHas(u, 'birdman') || !(u.flew || this.h(u.x, u.z) - this.h(t.x, t.z) >= 2)) return false;
    const physical = ab.kind === 'melee' || ab.kind === 'ranged' || !!(ab.power && !ab.stat);
    return physical && cheb(u.x, u.z, t.x, t.z) <= 1 && ab.kind !== 'ranged' && (!u.s.ranged || u.s.both);
  },

  // ---------------------------------------------------------------- blows landing
  // Sheltering Wings: an angel beside t, less hurt than t, takes a single-target hostile action in t's place
  uqWings(u, t, ab) {
    if (!this.hostile(u, t) || ab.aoe || ab.line || ab.cone || ab.kind === 'heal') return t;
    const a = this.units.find((v) => v.alive && v !== t && v !== u && !v.stowed && !v.wingUsed && this.uqHas(v, 'angel') && v.side === t.side && !this.hostile(v, t)
      && cheb(v.x, v.z, t.x, t.z) <= 1 && !this.disabled(v) && v.hp / v.maxHp > t.hp / t.maxHp);
    if (!a) return t;
    a.wingUsed = true;
    this.wingCut = a;
    this.emit({ type: 'callout', uid: a.uid, label: 'Sheltering Wings', text: `${a.name} spreads their wings over ${t.name} and takes it instead!` });
    return a;
  },
  // Wings of Ruin (fallen angel): a foe's hit on an ally beside a fallen angel is paid back, a quarter of it as negative
  // damage, once a round (the fallen angel's own turn starts the round again). An undead attacker is spared it: it would
  // only drink it. Returns the fallen angel who answers, or null.
  uqRuinOf(t, src, amount, o) {
    if (!src || src === t || !src.alive || o.dot || o.env || o.ruin || amount <= 0 || !this.hostile(src, t)) return null;
    if ((src.resist?.negative ?? 1) <= 0) return null;
    return this.units.find((v) => v.alive && v !== t && !v.stowed && !v.ruinUsed && this.uqHas(v, 'fallen_angel') && v.side === t.side && !this.hostile(v, t)
      && cheb(v.x, v.z, t.x, t.z) <= 1 && !this.disabled(v)) || null;
  },
  uqRuin(a, src, amount) {
    if (!a.alive || !src.alive || this.state !== 'active') return;
    a.ruinUsed = true;
    this.emit({ type: 'callout', uid: a.uid, label: 'Wings of Ruin', text: `${a.name}'s black wings lash back at ${src.name}!` });
    this.damage(src, Math.max(1, Math.round(amount * 0.25)), 'negative', a, { ruin: true, dot: true, grown: true }); // (no blow to answer: dot)
  },
  // after u's blow (anyHit) on t: the hive's mark, rot, a minotaur's goring
  uqOnHit(u, t, ab, id, physical, gored) {
    if (!t.alive || !this.hostile(u, t)) return;
    if (this.uqHas(u, 'zern') && !this.has(t, 'hivemark')) {
      t.statuses.push({ id: 'hivemark', turns: 99, src: u.uid });
      this.emit({ type: 'status', uid: t.uid, status: 'hivemark', text: `${t.name} is marked for the hive. (Hive Mark)` });
    }
    this.uqRot(u, t, id, physical);
    if (gored && t.alive && !ab.push) this.push(u, t, 1);
  },
  // Rotting Bite (zombie; owner's rule: bare hands only) on a fleshy foe: no healing or regeneration for 3 turns
  // (combat.js heal), a fresh one back up to 3. What counts: a blow at arm's length with no weapon in hand (bare fists;
  // hand wraps and knuckles count, as for a monk's skills), a plain Attack, a counter-attack (combat.js counterBlow) or a
  // weapon art done with the fists; and any of HAND_SKILLS, whatever is held and at any range (a harmful laid-on hand:
  // combat.js resolveOn). Not a weapon's blow, nor any other spell.
  uqRot(u, t, id, physical) {
    if (!t.alive || !this.hostile(u, t) || !this.uqHas(u, 'zombie') || !fleshy(t)) return;
    if (!HAND_SKILLS.has(id) && !(physical && u.unarmed && cheb(u.x, u.z, t.x, t.z) <= 1)) return;
    if (this.tkTurned(u, t, 'rot', 3)) return; // (Trap Trick, in her Wonderland)
    const ex = this.stat(t, 'rot');
    if (ex) ex.turns = Math.max(ex.turns, 3); else { t.statuses.push({ id: 'rot', turns: 3, src: u.uid, fresh: this.isOpen(t) }); this.emit({ type: 'status', uid: t.uid, status: 'rot', text: `Rot sets into ${t.name}'s wound. (Rotting Bite)` }); }
  },
  // Blood Pool (vampire): drink what a blow drained; past full HP it is kept, up to half max HP
  drink(u, amt) {
    this.hsBlood = true; // (the one thing that heals in Eclipse Form: rpg/revenant.js)
    let got = 0;
    try { got = this.heal(u, amt, u, true); } finally { this.hsBlood = false; }
    if (this.has(u, 'fester')) amt = Math.round(amt * FESTER_HEAL); // the half a festering wound loses is not kept either
    if (this.uqHas(u, 'vampire') && amt > got) {
      const cap = Math.round(u.maxHp * 0.5), s = this.stat(u, 'bloodpool'), have = s?.value || 0;
      const add = Math.min(cap - have, Math.round(amt - got));
      if (add > 0) { if (s) s.value += add; else u.statuses.push({ id: 'bloodpool', turns: 9999, value: add }); }
    }
    return got;
  },
  // Lucky Star (Born Talent): the one blow a battle that would have hit, misses
  lucky(u, t) {
    if (!(t.luck > 0) || !this.hostile(u, t)) return false;
    t.luck--;
    this.emit({ type: 'miss', uid: t.uid, src: u.uid, text: `${u.name}'s blow should have landed, and somehow misses ${t.name}. (Lucky Star)` });
    return true;
  },
  // Shed Tail (lizardman): a blow over a quarter of max HP takes the tail instead
  uqShed(t, amount, o) {
    if (o.dot || o.execute || t.tailShed || amount <= t.maxHp * 0.25 || !this.uqHas(t, 'lizardman')) return false;
    t.tailShed = true;
    this.emit({ type: 'callout', uid: t.uid, label: 'Shed Tail', text: `${t.name}'s tail takes the blow and is left twitching on the ground. (Shed Tail: no damage)` });
    return true;
  },
  // after t was hurt and still stands: Blood Pool and Molt, when it is low
  uqHurt(t) {
    if (t.hp <= 0 || t.hp >= t.maxHp * 0.3) return;
    const bp = this.stat(t, 'bloodpool');
    if (bp?.value > 0 && this.uqHas(t, 'vampire')) {
      const n = Math.min(bp.value, t.maxHp - t.hp);
      bp.value -= n; if (bp.value <= 0) this.unstat(t, 'bloodpool');
      t.hp += n;
      this.emit({ type: 'heal', uid: t.uid, amount: n, text: `${t.name} drinks from the blood they stored: +${n} HP. (Blood Pool)` });
    }
    if (t.hp < t.maxHp * 0.3 && this.uqHas(t, 'insectoid') && !t.molted) {
      t.molted = true;
      t.statuses = t.statuses.filter((s) => !this.isBad(s.id));
      const n = Math.min(Math.round(t.maxHp * 0.25), t.maxHp - t.hp);
      t.hp += n;
      t.statuses.push({ id: 'molted', turns: 2, fresh: this.isOpen(t) });
      this.emit({ type: 'heal', uid: t.uid, amount: n, text: `${t.name} splits its shell and steps out of it, whole and soft. (Molt: +${n} HP, debuffs shed, Defence −40% for 2 turns)` });
    }
  },

  // ---------------------------------------------------------------- deaths
  // before t is gone: those it carried or held, those holding it
  uqDying(t) {
    if (t.engulfedBy) t.dissolved = true; // nothing is left of one that dissolves
    for (const v of this.units) {
      if (v === t) continue;
      if (v.engulfedBy === t.uid) { this.emit({ type: 'text', text: `${t.name} bursts, and ${v.name} spills out.` }); this.unstow(v, t); }
      if (v.inside === t.uid) this.unstow(v, t);
      if (v.mount === t.uid) this.dismount(v);
    }
    if (t.mount) this.dismount(t, true);
    if (t.inside) this.unstow(t, t);
    if (t.stowed) t.x = -999;
  },
  // after t fell to src (its body, if any, is already down)
  uqKill(t, src) {
    if (src && src !== t && this.uqHas(src, 'orc') && (src.trophies || 0) < 5 && t.side !== src.side) {
      src.trophies = (src.trophies || 0) + 1;
      this.emit({ type: 'callout', uid: src.uid, label: `Warpath ×${src.trophies}`, text: `${src.name} is on the warpath: +${src.trophies * 5}% damage. (Warpath)` });
    }
    if (!t.dissolved && t.x > -500) for (const d of this.units) {
      if (!d.alive || d === t || d.stowed || !this.uqHas(d, 'demon') || cheb(d.x, d.z, t.x, t.z) > 3 || t.summoner) continue;
      const hp = Math.round(d.maxHp * 0.08), mp = Math.round(d.maxMp * 0.08);
      d.mp = Math.min(d.maxMp, d.mp + mp);
      this.heal(d, hp, d, true);
      this.emit({ type: 'callout', uid: d.uid, label: 'Soul Harvest', text: `${d.name} drinks in ${t.name}'s soul. (+${hp} HP${mp ? `, +${mp} MP` : ''})` });
    }
    if (src && src.alive && this.uqHas(src, 'brain_eater') && humanoid(t) && cheb(src.x, src.z, t.x, t.z) <= 1 && !t.summoner) {
      this.heal(src, Math.round(src.maxHp * 0.2), src, true);
      this.foresight ||= {};
      const first = !this.foresight[src.side];
      this.foresight[src.side] = true;
      this.emit({ type: 'callout', uid: src.uid, label: 'Brain Feast', text: `${src.name} eats ${t.name}'s mind.${first ? ' Every foe\'s next move is laid bare: tap or click one to see it.' : ''}` });
    }
    // Reassemble (skeleton): the bones lie there, and may rise
    if (this.uqHas(t, 'skeleton') && !t.reassembled && !t.dissolved && !t.left && this.corpses.some((c) => c.uid === t.uid)) {
      t.reassembled = true; t.bones = { ct: 0, calm: 0 };
      this.emit({ type: 'text', text: `${t.name}'s bones scatter, and twitch. (Reassemble: left alone for 2 turns, they rise)` });
    }
  },
  // the clock runs for bone piles too: each of their turns with no foe beside them brings them nearer to rising
  uqBones() {
    for (const t of this.units) {
      if (t.alive || !t.bones) continue;
      const c = this.corpses.findLast((k) => k.uid === t.uid);
      if (!c) { t.bones = null; continue; } // the body is gone (Animate Dead, eaten)
      t.bones.ct += this.speedOf(t);
      if (t.bones.ct < 100) continue;
      t.bones.ct -= 100;
      const near = this.units.some((v) => v.alive && !v.stowed && v.side !== t.side && v.side !== 'neutral' && cheb(v.x, v.z, c.x, c.z) <= 1);
      t.bones.calm = near ? 0 : t.bones.calm + 1;
      if (t.bones.calm < 2) continue;
      const at = this.revivePlace(c.x, c.z);
      if (!at) continue;
      this.corpses.splice(this.corpses.lastIndexOf(c), 1);
      t.bones = null; t.alive = true; t.x = at[0]; t.z = at[1];
      t.hp = Math.max(1, Math.round(t.maxHp * 0.3));
      t.statuses = []; t.combo = null; t.ct = 0; t.acted = false; t.moved = false; t.extraMove = 0;
      this.emit({ type: 'revive', uid: t.uid, src: t.uid, x: t.x, z: t.z, amount: t.hp, text: `${t.name}'s bones pull themselves together. ${t.name} stands again! (Reassemble)` });
    }
  },

  // ---------------------------------------------------------------- Copycat (doppelganger)
  endMimic(u) {
    const m = u.mimic;
    if (!m) return;
    for (const id of m.added || []) u.abilities = u.abilities.filter((x) => x !== id);
    u.mimic = null; u.mimicSkill = null;
    u.statuses = u.statuses.filter((s) => s.id !== 'wears');
    this.emit({ type: 'text', text: `${u.name}'s borrowed shape slips away.` });
  },

  // ---------------------------------------------------------------- Possession (ghost)
  endPossession(t, p) {
    this.unstat(t, 'possessed');
    t.controlled = t.ctl0 ?? t.controlled; delete t.ctl0;
    const g = this.units.find((v) => v.uid === p.src);
    if (g?.inside === t.uid) { this.emit({ type: 'text', text: `${t.name} shudders and throws ${g.name} out.` }); this.unstow(g, t); }
  },

  // ---------------------------------------------------------------- the race powers you use
  uqAct(u, id, ab, tx, tz) {
    const t = this.unitAt(tx, tz);
    switch (ab.uqAct) {
      case 'parley': {
        if (!t) return;
        const odds = clamp(0.35 + ((u.s.pres ?? u.s.matk) - t.s.mdef) * 0.02 + (1 - t.hp / (t.maxHp * 0.3)) * 0.25, 0.1, 0.9);
        if (!this.rng.chance(odds)) { this.emit({ type: 'resist', uid: t.uid, text: `${t.name} will not hear of it.` }); return; }
        this.surrender(t, u);
        return;
      }
      case 'hurl': return t && this.hurl(u, t);
      case 'glutton': {
        const ci = this.corpses.findLastIndex((c) => c.x === tx && c.z === tz && c.side !== u.side);
        if (ci < 0) return;
        const c = this.corpses.splice(ci, 1)[0];
        const dead = this.units.find((v) => v.uid === c.uid); if (dead) dead.bones = null; // no bones left to rise
        this.emit({ type: 'text', text: `${u.name} tears into ${c.name}'s body. (Bottomless Gut)` });
        this.heal(u, Math.round(u.maxHp * 0.3), u);
        const g = this.stat(u, 'glutton'); if (g) g.turns = 2; else u.statuses.push({ id: 'glutton', turns: 2, fresh: true });
        this.emit({ type: 'ground' });
        return;
      }
      case 'coil': if (t) this.applyStatus(u, t, 'coiled', 0.85, 3, 0, ab); return;
      case 'moon': {
        const w = this.stat(u, 'wolfform');
        if (w) w.turns = Math.max(w.turns, 3); else u.statuses.push({ id: 'wolfform', turns: 3, fresh: true });
        this.emit({ type: 'status', uid: u.uid, status: 'wolfform', text: `${u.name} throws back their head and becomes the wolf! (+35% damage, +2 move)` });
        return;
      }
      case 'copy': {
        if (!t) return;
        if (u.mimic) this.endMimic(u);
        if (ab.copy) return this.wearShape(u, t, ab);
        const race = this.uqRace(t), skill = this.bestSkillOf(t, u);
        const added = [];
        const own = race && ABILITIES['uq_' + race];
        if (own && own.uqAct && !u.abilities.includes('uq_' + race)) { u.abilities.push('uq_' + race); added.push('uq_' + race); }
        if (skill && !u.abilities.includes(skill)) { u.abilities.push(skill); added.push(skill); }
        u.mimic = { race: race && race !== 'doppelganger' ? race : null, turns: 3, added, from: t.name };
        u.mimicSkill = skill;
        this.emit({ type: 'callout', uid: u.uid, label: 'Copycat', text: `${u.name} takes on something of ${t.name}${race ? `: ${UNIQUE[race].name}` : ''}${skill ? `${race ? ' and' : ':'} ${ABILITIES[skill].name} at 80%` : ''}, for 3 turns.` });
        return;
      }
      case 'breath': {
        const dtype = ELEMENTS[u.element]?.d || breathOf(u.look);
        const base = 8 + u.lvl * 2.2;
        this.emit({ type: 'callout', uid: u.uid, label: 'Bloodline Breath', text: `${u.name} breathes ${dtype === 'cold' ? 'frost' : dtype}!` });
        for (const [x, z] of this.coneCells(u, tx, tz, ab.cone)) {
          const v = this.unitAt(x, z);
          if (!v || !this.hostile(u, v)) continue;
          const dodge = this.rng.float() * 100 < clamp((v.s.eva || 0) * 0.6, 0, 40) && !this.disabled(v);
          this.damage(v, Math.max(1, Math.round(base * (dodge ? 0.5 : 1) * this.rng.range(0.9, 1.1))), dtype, u, { spell: true, text: dodge ? `${v.name} dives aside from the worst of it.` : null });
        }
        return;
      }
      case 'engulf': {
        if (!t) return;
        if (!this.applyStatus(u, t, 'engulfed', 0.7, 99, 0, ab)) return;
        t.engulfedBy = u.uid; t.struggle = 0;
        if (this.has(t, 'coiled')) this.unstat(t, 'coiled');
        this.emit({ type: 'text', text: `${u.name} flows over ${t.name} and swallows them whole! (Swallow Whole)` });
        this.stow(t, u);
        return;
      }
      case 'possess': {
        if (!t) return;
        if (!this.rng.chance(this.landOdds(u, t, 0.65, 'charm', ab))) { this.emit({ type: 'resist', uid: t.uid, text: `${t.name}'s will throws ${u.name} off.` }); return; }
        t.ctl0 = t.controlled; t.controlled = u.controlled;
        t.statuses.push({ id: 'possessed', turns: 9, src: u.uid });
        u.inside = t.uid;
        this.emit({ type: 'status', uid: t.uid, status: 'possessed', text: `${u.name} slips inside ${t.name}. Its next turn is ${u.name}'s. (Possession)` });
        this.stow(u, t);
        return;
      }
      case 'head': {
        u.head = { x: tx, z: tz };
        this.emit({ type: 'text', text: `${u.name} sets their head down to watch. (Head Watch)` });
        this.emit({ type: 'ground' });
        return;
      }
      case 'mount': if (t) this.mountUp(u, t); return;
      default: return;
    }
  },
  // A slime's own copying (data/linegifts.js): the looks as well (the battle view draws u as t), the race's power, and
  // one skill, or for the Faceless every skill of anyone but a boss, whatever they need in hand.
  wearShape(u, t, ab) {
    const race = this.uqRace(t), best = this.bestSkillOf(t, u), own = race && ABILITIES['uq_' + race];
    const skills = ab.copy.skills > 1 && !t.boss ? this.skillsOf(t) : best ? [best] : [];
    const added = [...(own?.uqAct ? ['uq_' + race] : []), ...skills].filter((id) => !u.abilities.includes(id));
    u.abilities.push(...added);
    u.mimic = { race: race && race !== 'doppelganger' ? race : null, turns: ab.copy.turns, added, any: skills, from: t.name, of: t.uid };
    u.mimicSkill = ab.copy.k < 1 && skills[0] && added.includes(skills[0]) ? skills[0] : null; // (one it knows itself stays as strong as it is)
    u.statuses.push({ id: 'wears', turns: 99 }); u.wore = t.uid; // (whom it is drawn as while that lasts: game/battleview.js)
    const what = [race ? UNIQUE[race].name : '', skills.length > 1 ? `all ${skills.length} of their skills` : skills.length ? `${ABILITIES[skills[0]].name}${ab.copy.k < 1 ? ` at ${Math.round(ab.copy.k * 100)}%` : ''}` : ''].filter(Boolean).join(' and ');
    this.emit({ type: 'status', uid: u.uid, status: 'wears', text: `${u.name} becomes ${t.name}, for ${ab.copy.turns} turns${what ? `: ${what}` : ''}. (${ab.name})` });
  },
  // the skill Copycat takes from t: its strongest that u can use (not its plain attack, not a race power of its own)
  bestSkillOf(t, u) {
    let best = null, bv = 0;
    for (const id of this.skillsOf(t)) {
      const ab = ABILITIES[id];
      const v = (ab.power || 0) * (ab.hits || 1) * (ab.aoe ? 1.5 : 1) + (ab.status ? 0.4 : 0) + (ab.kind === 'heal' ? 1 : 0);
      if (v > bv) { bv = v; best = id; }
    }
    return best;
  },
  // (what of t's can be borrowed at all: never the plain Attack, which everyone has)
  skillsOf(t) { return (t.abilities || []).filter((id) => { const ab = ABILITIES[id]; return ab && id !== 'attack' && !(ab.uq || ab.gift || ab.kind === 'passive' || ab.kind === 'utility' || ab.worship || ab.superTier || ab.saviorLast || ab.fieldOnly || ab.itemCharges || ab.copies || ab.tk); }); },
  // a foe talked into yielding: off the field, and its experience and spoils are the party's as if it fell
  surrender(t, u) {
    t.alive = false; t.left = true; t.yielded = true;
    if (t.side === 'enemy' && !t.fellOnce) {
      t.fellOnce = true; t.ours = true;
      if (!t.summoner && t.mid) {
        this.xpPool += MONSTERS[t.mid] ? monsterXP(t.mid, t.lvl) || 0 : 0;
        if (!t.noLoot) { const l = rollLoot(this.rng, t.mid, this.lootK || 1); this.coinLoot += l.coin; this.itemLoot.push(...l.items); this.setLoot(t); }
      }
      if (!t.summoner && !t.noLoot) for (const id of t.carries || []) this.itemLoot.push([id, 1]);
      if (t.carries) t.carries = [];
    }
    if (this.war && t.side !== 'neutral') this.warLoss(t);
    if (u.kind === 'char') u.deeds.parleys = (u.deeds.parleys || 0) + 1;
    this.uqDying(t);
    this.emit({ type: 'flee', uid: t.uid, run: true, text: `${t.name} throws down their weapon and yields to ${u.name}. (Parley)` });
    for (const v of this.units) if (v.alive && v.summoner === t.uid && v.summonTurns < 90) { v.alive = false; this.emit({ type: 'vanish', uid: v.uid, text: `${v.name} vanishes.` }); }
    this.checkEnd();
  },
  // Hurl (ogre): t thrown up to 3 cells straight on from u
  hurl(u, t) {
    const dx = Math.sign(t.x - u.x), dz = Math.sign(t.z - u.z);
    const path = [[t.x, t.z]];
    let x = t.x, z = t.z, onto = null;
    for (let i = 0; i < 3; i++) {
      const nx = x + dx, nz = z + dz;
      if (!this.inside(nx, nz) || this.grid.blocked[this.idx(nx, nz)] || this.h(nx, nz) - this.h(x, z) > 3) break;
      const occ = this.unitAt(nx, nz);
      if (occ) { onto = occ; break; }
      x = nx; z = nz; path.push([x, z]);
    }
    const foe = this.hostile(u, t);
    if (this.has(t, 'coiled')) this.unstat(t, 'coiled');
    if (this.has(t, 'stood')) this.unstat(t, 'stood');
    if (path.length > 1) { t.x = x; t.z = z; this.emit({ type: 'push', uid: t.uid, path, text: `${u.name} hurls ${t.name}!` }); }
    else this.emit({ type: 'text', text: `${u.name} slams ${t.name} down where they stand!` });
    const dmg = Math.round(6 + u.lvl * 1.3 + (u.s.atkFlat || 0));
    if (foe && t.alive) this.damage(t, dmg, 'blunt', u, { env: true });
    const splash = [];
    for (const v of this.units) if (v.alive && v !== t && v !== u && !v.stowed && this.hostile(u, v) && cheb(v.x, v.z, t.x, t.z) <= 1) splash.push(v);
    for (const v of splash) if (v.alive) this.damage(v, Math.round(dmg * (v === onto ? 0.8 : 0.5)), 'blunt', u, { env: true, text: v === onto ? `${t.name} crashes into ${v.name}!` : null });
    if (t.alive && path.length > 1) {
      if (this.grid.water[this.idx(t.x, t.z)] && !t.flying) this.soak(t);
      const g = this.groundAt(t.x, t.z);
      if (g && (g.type === 'fire' || g.type === 'brambles')) this.hazard(t, g, true);
    }
  },

  // ---------------------------------------------------------------- the AI's measure of the race powers
  uqValue(u, id, ab, from, tx, tz, C) {
    const t = this.unitAt(tx, tz);
    const foes = C.foes || [];
    switch (ab.uqAct) {
      case 'parley': {
        if (!t) return 0;
        const odds = clamp(0.35 + ((u.s.pres ?? u.s.matk) - t.s.mdef) * 0.02 + (1 - t.hp / (t.maxHp * 0.3)) * 0.25, 0.1, 0.9);
        return odds * (t.hp + 12 + this.dps(t) * 1.5);
      }
      case 'hurl': {
        if (!t) return 0;
        const dmg = 6 + u.lvl * 1.3 + (u.s.atkFlat || 0);
        const dx = Math.sign(t.x - from.x), dz = Math.sign(t.z - from.z);
        let x = t.x, z = t.z;
        for (let i = 0; i < 3; i++) { const nx = x + dx, nz = z + dz; if (!this.inside(nx, nz) || this.grid.blocked[this.idx(nx, nz)] || this.unitAt(nx, nz)) break; x = nx; z = nz; }
        const near = foes.filter((f) => f !== t && cheb(f.x, f.z, x, z) <= 1).reduce((s, f) => s + Math.min(f.hp, dmg * 0.5), 0);
        if (this.hostile(u, t)) return Math.min(t.hp, dmg) + (dmg >= t.hp ? 10 : 0) + near;
        return near ? near * 0.8 : 0;
      }
      case 'glutton': {
        const miss = u.maxHp - u.hp;
        if (miss < u.maxHp * 0.2) return 0;
        return Math.min(miss, u.maxHp * 0.3) * 0.9 + (u.s.regen ? u.maxHp * u.s.regen * 2 : 0);
      }
      case 'coil': return t ? this.landChance(u, t, 0.85, 'coiled', ab) * ((4 + u.lvl * 0.9) * 3 + this.dps(t) * 1.2) : 0;
      case 'moon': {
        if (this.has(u, 'wolfform') || !foes.some((f) => cheb(f.x, f.z, u.x, u.z) <= 7)) return 0;
        const caster = (u.abilities || []).some((a) => ABILITIES[a]?.kind === 'spell' && ABILITIES[a].power) && u.s.matk > (u.s.atkFlat || 0) * 1.5;
        return caster ? 0 : this.dps(u) * 0.35 * 2.5 + 4;
      }
      case 'copy': {
        if (!t) return 0;
        const s = this.bestSkillOf(t, u);
        if (ab.copy && u.mimic) return 0; // (one shape at a time is enough for the AI)
        if (ab.copy?.skills > 1 && !t.boss) return this.skillsOf(t).map((id) => (ABILITIES[id].power || 0) * (ABILITIES[id].hits || 1) + 0.5).sort((a, b) => b - a).slice(0, 4).reduce((n, v) => n + v * 3, 4);
        return (s ? 4 + (ABILITIES[s].power || 0) * 4 : 0) + (this.uqRace(t) && this.uqRace(t) !== 'doppelganger' ? 3 : 0);
      }
      case 'breath': {
        const base = 8 + u.lvl * 2.2, dtype = ELEMENTS[u.element]?.d || breathOf(u.look);
        const ox = u.x, oz = u.z; u.x = from.x; u.z = from.z;
        let v = 0;
        try {
          for (const [x, z] of this.coneCells(u, tx, tz, ab.cone)) {
            const f = this.unitAt(x, z);
            if (!f || !this.hostile(u, f)) continue;
            const d = base * Math.max(0, f.resist?.[dtype] ?? 1);
            v += Math.min(f.hp, d) + (d >= f.hp ? 12 : 0);
          }
        } finally { u.x = ox; u.z = oz; }
        return v;
      }
      case 'engulf': return t ? this.landChance(u, t, 0.7, 'engulfed', ab) * ((4 + u.lvl * 0.9 + t.maxHp * 0.04) * 3 + this.dps(t) * 1.5) : 0;
      case 'possess': return t ? this.landOdds(u, t, 0.65, 'charm', ab) * (this.dps(t) * 1.4 + 6) : 0;
      case 'head': {
        if (u.head || !(u.s.ranged || (u.abilities || []).some((a) => ABILITIES[a]?.kind === 'spell'))) return 0;
        const f = foes.reduce((b, x) => (!b || cheb(x.x, x.z, from.x, from.z) < cheb(b.x, b.z, from.x, from.z) ? x : b), null);
        return f ? Math.max(0, 3 - cheb(tx, tz, f.x, f.z) * 0.3) : 0;
      }
      default: return 0; // Mount: the AI leaves it to the player
    }
  },

  // ---- what a side can see of its foes (the battle view's foe card shows these)
  // Brain Feast: a side that has eaten a mind this battle sees what each foe means to do, worked out by the same
  // reckoning the foe's own turn will use, from where everyone stands now (it may change as the others move first).
  sees(side) { return !!this.foresight?.[side]; },
  intentOf(f) {
    if (!f?.alive || f.stowed || f.controlled) return null;
    if (this.has(f, 'fear') && !this.has(f, 'rage')) return { text: 'Cower away from you' };
    const p = this.stat(f, 'possessed'), ghost = p && this.units.find((v) => v.uid === p.src);
    if (ghost) return { text: `Nothing of its own: its next turn is ${ghost.name}'s (Possession)` };
    if (DISABLED.some((s) => this.has(f, s))) return { text: 'Nothing: it cannot act' };
    if (f.casting) return { text: `${ABILITIES[f.casting.id]?.name || 'Its spell'} goes off, unless ${Math.max(1, f.casting.need - f.casting.took)} more damage breaks it`, target: f.casting.tuid };
    if (f.waits > 0 && f.hp > f.maxHp * 0.75) return { text: 'Wait and let you come' };
    if (!this.foesOf(f).length) return { text: 'Nothing' };
    try {
      const taunt = this.stat(f, 'taunt'), taunter = taunt && this.units.find((v) => v.uid === taunt.src && v.alive);
      const plan = this.bestPlan(f, this.aiContext(f, taunter));
      if (!plan) return { text: 'Hold its ground or close in' };
      const t = this.unitAt(plan.tx, plan.tz), what = plan.item ? (ITEMS[plan.item]?.name || 'an item') : ABILITIES[plan.id]?.name || plan.id;
      const on = !t ? ' on the ground there' : t === f ? '' : ` on ${t.name}`;
      return { text: `${plan.item ? 'Use ' : ''}${what}${on}${plan.x !== f.x || plan.z !== f.z ? ' (after moving)' : ''}`, target: t?.uid ?? null };
    } catch (e) { return null; }
  },
  // Mana Sight (Born Talent): a side with one who has it sees each caster's tier (the highest tier of magic it knows)
  manaSight(side) { return this.units.some((v) => v.alive && v.side === side && this.talent(v, 'mana_sight')); },
  casterTier(f) {
    let top = 0;
    for (const id of f?.abilities || []) { const ab = ABILITIES[id]; if (ab && ab.school !== 'song' && isSpellAb(ab)) top = Math.max(top, ab.superTier ? 11 : ab.tier || 1); }
    return top;
  },
};
