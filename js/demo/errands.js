// The Demo's errands (demo/plan.js): everything 100% asks for between the story's events, done through the game's
// own controls and windows. next(slack) picks the nearest one it is strong enough for and has the time for.
import { PLACES } from '../world/geo.js';
import { MAP_PLACES, LANDS, RECRUITS, completion, missing, weekProfit } from '../game/completion.js';
import { HOUR, DAY } from '../sim/time.js';
import * as CH from '../rpg/character.js';
import * as TR from '../rpg/travel.js';
import * as HR from '../rpg/horses.js';
import * as ARN from '../rpg/arena.js';
import { chestList } from '../game/completion.js';
import { WORLD_CHESTS, sealState } from '../data/treasure.js';
import { rankIndex, RANKS } from '../sim/society.js';
import * as Q from '../sim/quests.js';
import { questQuarry, nearestGround, regionKeyAt } from '../sim/hunting.js';
import { MONSTERS, ENCOUNTERS } from '../data/monsters.js';
import { hourOf } from '../sim/time.js';
import { groundPath } from './nav.js';
import { CLASSES } from '../data/classes.js';
import * as GB from '../rpg/guildbase.js';
import { PROPERTIES } from '../game/dialogue.js';
import * as PER from '../data/personality.js';
import { unitFromMonster } from '../rpg/combat.js';
import * as CO from '../rpg/coach.js';
import { BLOCKS } from '../data/blocks.js';
import { REGIONS } from '../data/regions.js';
import { CAMP_C as BCAMP } from '../world/berkana.js';
import { SPOT as BSPOT } from '../game/berkana.js';

// A conversation line's words, without the number it is picked by (ui.js: <span>1</span>Words)
const optText = (b) => { const k = b.querySelector('span')?.textContent || ''; return b.textContent.slice(b.textContent.startsWith(k) ? k.length : 0).trim(); };
// How strong to be before going to a place (total level), and how near to it to count as there.
const PLACE_LVL = { katze: 14, crypt: 16, hideout: 14, wiseking: 30, mine: 8, goblincamp: 4, mountains: 12, nazarick: 10, tob: 3 };
const PLACE_REACH = { nazarick: 55, lake: 70, katze: 25, mountains: 25, tob: 25 };
// Open ground with monsters to grow on, of those (not a lair someone lives in, nor the Tomb)
const HUNT_GROUNDS = ['katze', 'mountains', 'crypt', 'mine', 'goblincamp', 'tob'];
// Days on the long road to each land (as rpg/travel.js journeyQuote counts them): by the coach, or on foot where no
// coach goes (the mountains), and then without the rations for it, half as long again
export const LAND_DAYS = Object.fromEntries(Object.entries(REGIONS).map(([k, R]) => [k, TR.NO_COACH[k] ? Math.ceil(R.days * 1.5) : Math.max(1, Math.round(R.days * TR.MODES.coach.speed))]));
const FORESIGHT = ['hekkeran', 'imina', 'roberdyck', 'arche'];

export class Errands {
  constructor(plan) { this.p = plan; this.d = plan.d; this.g = plan.g; }
  get S() { return this.g.S; }
  hpFrac() { const c = this.S.player, D = CH.derived(c); return c.hp / Math.max(1, D.maxHp); }

  // ------------------------------------------------------------------ choosing
  // The next errand that fits in `slack` game seconds before the next event (E), nearest first, or null.
  next(slack, E = null) {
    const S = this.S, g = this.g, p = this.p, lvl = p.lvl();
    const jobs = [];
    // levels earned and not yet chosen (the Character screen): chosen at once
    if (this.needsLevelUp() && !p.failed('levelup', 3)) jobs.push({ key: 'levelup', name: 'Levelling up', w: -10, run: () => this.levelUp() });
    // hurt: sleep it off first (or rest what hours there are), before going anywhere
    if (this.hpFrac() < 0.5 && slack > 2 * HOUR && !g.live.run) jobs.push({ key: 'heal', name: 'Resting to heal', w: -5, run: () => (slack > 9 * HOUR ? this.rest(8, true) : this.rest(Math.min(3, Math.floor(slack / HOUR) - 1))) });
    // abroad: the story's recruits to be had in that land first; then, with nothing more to do there before its event, home
    if (S.abroad && g.city?.region === S.abroad.region && !g.live.run && slack > HOUR) this.abroadJobs(S.abroad.region, jobs);
    // (a way home that keeps failing: the hours let pass first, as anyone would wait for the next coach)
    if ((S.abroad || g.city) && !(E && E.region && E.region === S.abroad?.region)) {
      jobs.push(p.failed('home', 4) ? { key: 'home-wait', name: 'Waiting for a way home', w: 1, run: () => this.rest(3) } : { key: 'home', name: 'Going home', w: 1, run: () => this.home() });
    }
    if (!S.abroad && !g.city) {
      const P = g.player.body.pos;
      for (const id of MAP_PLACES) {
        if (S.visited?.[id] || p.failed('place:' + id)) continue;
        if (lvl < (PLACE_LVL[id] || 1)) continue;
        const Q = PLACES[id], tt = p.travelTime(Q.x, Q.z);
        if (tt * 2.5 > slack) continue;
        jobs.push({ key: 'place:' + id, name: `Exploring: ${Q.name}`, w: Math.hypot(Q.x - P.x, Q.z - P.z), run: () => this.visit(id) });
      }
      // chests, nearest first, where it is strong enough to go
      for (const c of chestList(g.world.plan, S.npcs)) {
        if (S.chests?.[c.key] || p.failed('chest:' + c.key, 2)) continue;
        const [x, , z] = c.key.split(',').map(Number);
        if (!this.chestOpenable(c) || lvl < this.dangerAt(x, z)) continue;
        if (p.travelTime(x, z) * 2.5 > slack) continue;
        jobs.push({ key: 'chest:' + c.key, name: `Opening a chest: ${c.name}`, w: Math.hypot(x - P.x, z - P.z) + 40, run: () => this.chest(c) });
      }
      // the Borderland Post's stops, each stood at once (a first ride on its coach to one of them)
      for (const [id, s] of Object.entries(CO.STOPS)) {
        if (S.coachKnown?.[id] || p.failed('stop:' + id, 2) || lvl < this.dangerAt(s.x, s.z)) continue;
        if (p.travelTime(s.x, s.z) * 2.5 > slack) continue;
        jobs.push({ key: 'stop:' + id, name: `The coach stop: ${s.name}`, w: Math.hypot(s.x - P.x, s.z - P.z) + 30, run: () => this.knowStop(id) });
      }
      // a horse, and a better one, as soon as there is the coin for it (and some over)
      const hk = this.horseWanted();
      if (hk && slack > 3 * HOUR) jobs.push({ key: this.horseKey(hk), name: `Buying a horse: ${HR.HORSES[hk].name}`, w: Math.hypot(765 - P.x, 594 - P.z) * 0.5, run: () => this.buyHorse(hk) });
      // the horse waiting somewhere near: ride it
      const mk = this.mountKey();
      if (mk && !g.city && this.horseNear(80) && slack > HOUR && !p.failed(mk, 2)) jobs.push({ key: mk, name: `Fetching ${S.horse.name}`, w: 5, run: () => this.mount() });
      // the Proving Ground: a fight it can win, once a day each
      const ar = this.arenaJob(slack);
      if (ar) jobs.push(ar);
      // the Adventurers' Guild: a plate, its requests, its ranks
      this.guildJobs(slack, jobs);
      // a house, a guild founded in it, its rooms, and people at its base to take its contracts
      this.houseJobs(slack, jobs);
      // the story's recruits: Zenberu at the Dragon Tusk, and trips abroad for those who wait in other lands
      this.zenberuJob(slack, jobs);
      this.recruitTrips(slack, jobs);
      // weaker than the story asks (or than a guild of its own asks): out hunting what it can beat
      const hj = this.huntJob(slack);
      if (hj) jobs.push(hj);
      // a seal that only breaks when something is slain, and strong enough for it now
      const sj = this.slayJob(slack);
      if (sj) jobs.push(sj);
      // the story's recruits waiting at the base: along with it while there is growing to do (they fight beside it)
      const pj = this.partyJob(slack);
      if (pj) jobs.push(pj);
      // a foreign land, when there is time to go and come back
      for (const k of LANDS) {
        if (S.discovered?.['abroad_' + k] || p.failed('land:' + k)) continue;
        if (slack < (LAND_DAYS[k] * 2 + 2) * DAY) continue;
        jobs.push({ key: 'land:' + k, name: `Travelling abroad: ${k}`, w: 5000 + LAND_DAYS[k] * 100, run: () => this.abroad(k, null, true) });
      }
    }
    jobs.sort((a, b) => a.w - b.w);
    return jobs[0] || null;
  }

  // ------------------------------------------------------------------ levels
  // Levels and attribute points waiting to be chosen, the player's or anyone's in the party (the Character screen, C).
  needsLevelUp() { const S = this.S; return [S.player, ...S.party.map((id) => S.companions[id])].some((c) => c && (c.pendingLevels > 0 || c.attrPoints > 0)); }
  // A class: the highest tier it can take (an advanced one over a base one), then the one it has most levels in (a
  // build kept to its line); a racial class only when there is nothing else.
  pickClass(c, ids) {
    const T = { base: 0, advanced: 1, rare: 2, world: 3 }, tier = (id) => T[CLASSES[id]?.tier] ?? 0, has = (id) => c.classes?.[id] || 0;
    const job = ids.filter((id) => !CLASSES[id]?.racial), pool = job.length ? job : ids;
    return [...pool].sort((a, b) => tier(b) - tier(a) || has(b) - has(a))[0];
  }
  // An attribute: what its main class grows most (a fighter's Strength), with Constitution every third point.
  pickAttr(c) {
    const main = Object.keys(c.classes || {}).sort((a, b) => (c.classes[b] || 0) - (c.classes[a] || 0))[0];
    const gr = CLASSES[main]?.growth || { str: 1 };
    c.demoAttrN = (c.demoAttrN || 0) + 1;
    if (c.demoAttrN % 3 === 0) return 'con';
    return Object.keys(gr).sort((a, b) => gr[b] - gr[a])[0];
  }
  async levelUp() {
    const d = this.d, g = this.g, S = this.S;
    await d.idle();
    const ok = await d.owning(async () => {
      await d.key('c');
      if (!(await d.until(() => g.ui.modal?.classList.contains('menu'), 3))) return false;
      for (const id of ['player', ...S.party]) {
        const c = id === 'player' ? S.player : S.companions[id];
        if (!c || !(c.pendingLevels > 0 || c.attrPoints > 0)) continue;
        const sel = g.ui.modal?.querySelector(`[data-sel="${id}"]`);
        if (sel) await d.click(sel, 0.3);
        for (let i = 0; i < 30 && c.pendingLevels > 0; i++) {
          const btns = [...(g.ui.modal?.querySelectorAll('[data-lvl]') || [])];
          if (!btns.length) break;
          const pick = this.pickClass(c, btns.map((b) => b.dataset.lvl));
          d.note(`level up: ${c.name} takes ${CLASSES[pick]?.name || pick} ${(c.classes?.[pick] || 0) + 1}`);
          await d.click(btns.find((b) => b.dataset.lvl === pick), 0.3);
        }
        for (let i = 0; i < 12 && c.attrPoints > 0; i++) {
          const b = g.ui.modal?.querySelector(`[data-attr="${this.pickAttr(c)}"]`);
          if (!b) break;
          await d.click(b, 0.25);
        }
      }
      await d.closeAll();
      return !this.needsLevelUp();
    });
    if (!ok) this.p.fail('levelup', 'levels left unchosen');
    return ok;
  }

  // ------------------------------------------------------------------ resting
  // The rest window (T): wait, or sleep when it can and is hurt.
  async rest(hours, sleepIfCan = false) {
    const d = this.d, g = this.g;
    await d.idle();
    const t0 = this.S.t;
    // its own window: claimed before it opens, so nothing else on the lookout for windows closes it
    return d.owning(async () => {
      await d.key('t');
      if (!(await d.until(() => g.ui.modal?.querySelector('[data-w]'), 3))) {
        d.note(`rest window did not open (mode ${g.mode}, modal ${g.ui.modal?.className || '-'}, screen ${g.ui.screen?.className || '-'}, scene ${!!g.scenes.active}, live ${!!g.live.run}, aboard ${!!g.aboard}, road ${!!this.S.road})`);
        await d.sleep(1); return false;
      }
      const m = g.ui.modal;
      const sleep = sleepIfCan && m.querySelector('[data-s="8"]');
      const w = hours >= 3 ? m.querySelector('[data-w="3"]') : m.querySelector('[data-w="1"]');
      await d.click(sleep || w);
      await d.sleep(0.3);
      return this.S.t > t0;
    });
  }

  // ------------------------------------------------------------------ getting about
  // To (x, z) in the borderlands: on foot (or on its horse, when the horse is with it).
  async travel(x, z, o = {}) {
    const d = this.d;
    // the coach, when waiting for it and riding it gets there sooner than going the whole way yourself
    const c = this.coachPlan(x, z);
    if (c) await this.takeCoach(c.from, c.to);
    const ok = await d.go(x, z, { reach: o.reach ?? 3, label: o.label });
    return ok;
  }

  // ------------------------------------------------------------------ the Borderland Post (rpg/coach.js)
  // The best coach to (x, z) from a stop near here: { from, to }, if it beats going the whole way yourself by a fifth.
  coachPlan(x, z) {
    const g = this.g, S = this.S, p = this.p, P = g.player.body.pos;
    if (g.city || S.abroad || S.road || p.failed('coach', 3)) return null;
    const walk = p.travelTime(x, z);
    if (walk < 1.5 * HOUR) return null;
    const heads = 1 + S.party.length;
    let best = null, bt = walk * 0.8;
    for (const a of Object.keys(CO.STOPS)) {
      const A = CO.STOPS[a];
      if (Math.hypot(A.x - P.x, A.z - P.z) > Math.hypot(x - P.x, z - P.z)) continue; // a stop further off than where it is going
      const toA = p.travelTime(A.x, A.z);
      if (toA >= bt) continue;
      for (const b of Object.keys(CO.STOPS)) {
        if (b === a || !CO.served(S, b)) continue;
        const B = CO.STOPS[b], c = CO.nextCoach(a, b, S.t + toA, heads);
        if (!c || S.coin < c.fare + 100) continue;
        const t = Math.max(toA, c.depart - S.t) + (c.arrive - c.depart) + p.travelBetween(B.x, B.z, x, z);
        if (t < bt) { bt = t; best = { from: a, to: b }; }
      }
    }
    return best;
  }
  // A stop's signpost (its block), once the ground there is loaded.
  signAt(id) {
    const W = this.g.world, [x, z] = CO.STOPS[id].sign;
    for (let y = 90; y > 2; y--) if (BLOCKS[W.getBlock(x, y, z)]?.interact === 'sign') return { x, y, z };
    return null;
  }
  // Up to a stop's signpost and E: its timetable opens (the stop is known from then on); `inside(window)` is done
  // with it open. Returns what that returns, or null.
  async readSign(id, inside = async () => true) {
    const d = this.d, g = this.g, s = CO.STOPS[id], [sx, sz] = s.sign;
    if (Math.hypot(sx - g.player.body.pos.x, sz - g.player.body.pos.z) > 24) await d.go(sx + 0.5, sz + 0.5, { reach: 5, label: s.name });
    const at = this.signAt(id);
    if (!at) return null;
    const on = () => g.lookTarget()?.coach === id;
    for (const spot of this.standBy(at.x, at.y, at.z)) {
      await d.go(spot.x + 0.5, spot.z + 0.5, { reach: 0.45, y: spot.y, label: s.name });
      await d.idle(60);
      this.face(at.x + 0.5, at.z + 0.5);
      await d.sleep(0.15);
      if (on()) break;
    }
    if (!on()) return null;
    return d.owning(async () => {
      g.input.pressed.add('e');
      if (!(await d.until(() => g.ui.modal?.querySelector('.board'), 3))) return null;
      return inside(g.ui.modal);
    });
  }
  // Wait at stop a for the coach to b, and ride it (robbers on the way are the game's to put to it).
  async takeCoach(a, b) {
    const d = this.d, g = this.g, S = this.S, r0 = S.coachRides || 0;
    const ok = await this.readSign(a, async (m) => {
      const go = m.querySelector(`[data-go="${b}"]:not([disabled])`);
      if (!go) { await d.closeAll(); return false; }
      await d.click(go, 1);
      return true;
    });
    if (!ok) { await d.closeAll(); this.p.fail('coach', `no seat from ${CO.STOPS[a].name} to ${CO.STOPS[b].name}`); return false; }
    await d.until(() => (S.coachRides || 0) > r0 || S.dead, 900);
    await d.idle(30);
    if ((S.coachRides || 0) <= r0) { this.p.fail('coach', 'did not get there'); return false; }
    d.note(`rode the coach: ${CO.STOPS[a].name} to ${CO.STOPS[b].name}`);
    return true;
  }
  // A stop not known yet: by the coach from a stop near here when the Post will sell a seat there (a first ride),
  // else on foot to read its timetable.
  async knowStop(id) {
    const d = this.d, g = this.g, S = this.S, P = g.player.body.pos;
    if (CO.served(S, id)) {
      const near = Object.keys(CO.STOPS).filter((a) => a !== id && Math.hypot(CO.STOPS[a].x - P.x, CO.STOPS[a].z - P.z) < 150)
        .sort((a, b) => Math.hypot(CO.STOPS[a].x - P.x, CO.STOPS[a].z - P.z) - Math.hypot(CO.STOPS[b].x - P.x, CO.STOPS[b].z - P.z))[0];
      const c = near && CO.nextCoach(near, id, S.t, 1 + S.party.length);
      if (c && S.coin >= c.fare + 100 && c.depart - S.t < 3 * HOUR && (await this.takeCoach(near, id))) return true;
    }
    const ok = await this.readSign(id, async () => { await d.sleep(0.4); await d.closeAll(); return true; });
    if (!ok || !S.coachKnown?.[id]) { this.p.fail('stop:' + id, 'could not read its signpost'); return false; }
    d.note(`knows the coach stop: ${CO.STOPS[id].name}`);
    return true;
  }
  async visit(id) {
    const Q = PLACES[id], S = this.S;
    await this.travel(Q.x, Q.z, { reach: Math.min(PLACE_REACH[id] ?? 8, (Q.r || 20) * 0.6), label: id });
    await this.d.sleep(1.5); // the place takes note of you (game.js periodic, once a second)
    if (!S.visited?.[id]) { this.p.fail('place:' + id, 'not counted as there'); return false; }
    this.d.note(`visited ${Q.name}`);
    return true;
  }
  // Abroad, by the coach from the edge of the map its road leaves from; then into the city. `at`: a spot in it.
  async abroad(region, at = null, andBack = false) {
    const d = this.d, g = this.g, S = this.S;
    if (S.abroad?.region === region && g.city?.region === region) { if (at) await d.go(at.x, at.z, { reach: 6, label: region }); return true; }
    if (S.abroad || g.city) await this.home();
    const edge = TR.edgeOf(region), E = PLACES[edge];
    d.say(`Travelling abroad: ${region}`, `to the ${E.name}`);
    if (!(await this.travel(E.x, E.z, { reach: 8, label: edge }))) { this.p.fail('land:' + region, 'could not reach the edge'); return false; }
    // the travel sign at the edge: the coach (its fare), or on foot with the days passing where no coach goes
    await d.idle();
    const mode = TR.NO_COACH[region] ? 'walk' : 'coach';
    const ok = await d.owning(async () => {
      g.input.pressed.add('e');
      if (!(await d.until(() => g.ui.modal?.querySelector('[data-mode]'), 3))) { d.note('no travel window at the edge'); return false; }
      if (!g.ui.modal.querySelector(`[data-mode="${mode}"].primary`)) { await d.click(g.ui.modal.querySelector(`[data-mode="${mode}"]`)); }
      const go = g.ui.modal?.querySelector(`[data-go="${region}"]`);
      if (!go || go.disabled) { d.note(`cannot set out for ${region}: ${g.ui.modal?.querySelector('.reqs')?.textContent || '?'}`); await d.closeAll(); return false; }
      await d.click(go, 1);
      return true;
    });
    if (!ok) { this.p.fail('land:' + region, 'could not set out'); return false; }
    // on the road: sit tight on the coach until it sets you down in the land (on foot, the days pass, and whatever
    // waits on the road is met at the edge)
    if (!(await this.ride(() => S.abroad?.region === region && g.city?.region === region))) { this.p.fail('land:' + region, 'never arrived'); return false; }
    d.note(`arrived abroad: ${region}`);
    if (at) await d.go(at.x, at.z, { reach: 6, label: region });
    else { await d.sleep(2); }
    return true;
  }
  // On the long road (coach): stay aboard; set down by a fight, climb back aboard; until `done()`.
  async ride(done) {
    const d = this.d, g = this.g, S = this.S;
    const end = d.t + 3600;
    while (!done() && d.t < end) {
      await d.sleep(1);
      if (!d.isFree() || !S.road) continue;
      const cv = g.convoy;
      if (cv?.ent && !g.aboard) {
        const P = g.player.body.pos, c = cv.ent.body.pos;
        if (Math.hypot(c.x - P.x, c.z - P.z) > 2.5) await d.go(c.x, c.z, { reach: 2.2, direct: true, limit: 30, label: 'the coach' });
        g.input.pressed.add('e');
        await d.sleep(0.5);
      }
    }
    return done();
  }
  // With the Sorcerer King's expedition in Feo Berkana (game/berkana.js): where to go next, by how far along it is.
  // East to the quagoa's camp with Aura and Shalltear (it is put to you as you come near it), then north up the avenue
  // into the palace hall; with the Sorcerer King instead, behind him (and Hejinmal, whom he rides) to the palace; at the
  // end, word with him to go back to Feo Jera (the scenes' choices: errands sceneChoice).
  async berkana() {
    const d = this.d, g = this.g, v = g.tomb;
    if (!v?.berkana) return true;
    const P = g.player.body.pos, st = v.stage;
    const lead = st === 'ride' ? v.find('hejinmal') : st === 'north' || st === 'square' ? v.find('ainz') : null;
    if (st === 'east') await d.go(BCAMP.x - 15.5, BCAMP.z + 0.5, { reach: 2, limit: 200, label: 'the quagoa camp' });
    else if (st === 'toHall' || st === 'hall') await d.go(BSPOT.hallYou.x + 0.5, BSPOT.hallYou.z + 0.5, { reach: 2, limit: 200, label: 'the palace hall' });
    else if (lead) {
      const e = lead.body.pos;
      if (Math.hypot(e.x - P.x, e.z - P.z) > 7) await d.go(e.x, e.z, { reach: 6, limit: 20, label: 'the expedition' });
      else await d.sleep(1);
    } else if (st === 'after') {
      const k = v.find('ainz2') || v.find('ainz');
      if (!k) { await d.sleep(1); return false; }
      await d.go(k.body.pos.x, k.body.pos.z, { reach: 2.2, limit: 60, label: 'the Sorcerer King' });
      await d.owning(async () => {
        this.face(k.body.pos.x, k.body.pos.z);
        await d.sleep(0.15);
        if (g.lookTarget()?.tomb === k) { g.input.pressed.add('e'); await d.until(() => g.mode === 'scene', 3); }
        return true;
      });
      await d.sleep(1);
    } else await d.sleep(1);
    return true;
  }
  // From abroad back to the borderlands: to the city's way out, and the coach home.
  async home() {
    const d = this.d, g = this.g, S = this.S;
    if (!S.abroad && !g.city) return true;
    if (S.road) return this.ride(() => !S.road && !S.abroad && !g.city);
    if (g.city && !g.tomb) {
      const ex = this.exitOf(g.city.gen);
      if (ex) await d.go(ex.x, ex.z, { reach: 1, direct: false, label: 'the way out' });
      await d.idle();
      // what is ahead comes first (someone at the gate): turned about until the way out is what E would use
      const out = () => { const t = g.lookTarget(); return t?.travelHome || t?.roadEnd; };
      for (let i = 0; i < 4 && !out(); i++) { g.player.yaw += Math.PI / 2; await d.sleep(0.1); }
    }
    const ok = await d.owning(async () => {
      if (g.city && !g.tomb) {
        g.input.pressed.add('e');
        if (!(await d.until(() => g.ui.modal?.querySelector('[data-home], [data-go], [data-mode]'), 3))) { d.note(`no way out found (${g.lookTarget()?.label || 'nothing ahead'})`); return false; }
      }
      const q = (sel) => g.ui.modal?.querySelector(sel);
      // the city's journey home (ui.js openAbroad): by the coach, with your own wagon if it waits here, else on foot
      const home = q('[data-home="coach"]:not([disabled])') || q('[data-home="wagon"]:not([disabled])') || q('[data-home]:not([disabled])');
      if (home) { await d.click(home, 1); return true; }
      // the road's end (a travel sign): the coach
      const coach = q('[data-mode="coach"]'); if (coach && !coach.classList.contains('primary')) await d.click(coach);
      const go = q('[data-go="coach"]:not([disabled])') || q('[data-go]:not([disabled])');
      if (!go) {
        const M = g.ui.modal, btns = [...(M?.querySelectorAll('button') || [])].map((b) => `${b.textContent.trim().slice(0, 24)}${b.disabled ? ' (off)' : ''}`).join(', ');
        d.note(`no way home in the window (${S.coin} coin; in ${g.city?.region || g.city?.gen?.id || (g.city ? 'a map' : 'the borderlands')}, abroad ${S.abroad?.region || '-'}, road ${S.road?.region || '-'}; ${M?.className || 'no window'}: ${btns.slice(0, 200)})`);
        await d.closeAll(); return false;
      }
      await d.click(go, 1);
      return true;
    });
    if (!ok) { this.p.fail('home', 'could not set out'); return false; }
    return this.ride(() => !S.road && !S.abroad && !g.city);
  }
  // Where a city map's way out is: the nearest spot it counts as its exit, on ground you can stand on.
  // (well inside it: a spot at its very edge is left again by a step)
  exitOf(gen) {
    if (gen.demoExit) return gen.demoExit;
    // from the map's own plan of where its way out is (the ground there may not be loaded yet, far off)
    const W = this.g.world, P = this.g.player.body.pos;
    let best = null, bd = 1e9;
    for (let x = 1; x < W.X - 1; x += 2) for (let z = 1; z < W.Z - 1; z += 2) {
      if (!gen.exitAt(x, z)) continue;
      const inner = [[3, 0], [-3, 0], [0, 3], [0, -3]].filter(([a, b]) => gen.exitAt(x + a, z + b)).length;
      const dd = Math.hypot(x - P.x, z - P.z) + (4 - inner) * 40;
      if (dd < bd) { bd = dd; best = { x: x + 0.5, z: z + 0.5 }; }
    }
    if (best) gen.demoExit = best;
    return best;
  }

  // ------------------------------------------------------------------ people
  // Walk up to someone (by their record's id), face them and press E: their conversation opens. Returns the window.
  async talk(id, o = {}) {
    const d = this.d, g = this.g;
    const ent = () => g.entities.npc.get(id);
    for (let tries = 0; tries < 4; tries++) {
      let e = ent();
      if (!e) {
        const n = this.S.npcs[id];
        if (!n) return null;
        // not drawn yet: go where they are said to be (their place), and they will be
        const at = o.at || (n.place && PLACES[n.place]) || null;
        if (!at) return null;
        await d.go(at.x, at.z, { reach: 10, label: n.name });
        await d.sleep(1.5);
        e = ent();
        if (!e) { await d.sleep(2); e = ent(); }
        if (!e) return null;
      }
      const P = g.player.body.pos, ep = e.body.pos;
      if (tries > 0) {
        // someone or something else in the way of them from here: round to another side of them
        const a = Math.atan2(P.x - ep.x, P.z - ep.z) + tries * Math.PI / 2;
        await d.go(ep.x + Math.sin(a) * 1.4, ep.z + Math.cos(a) * 1.4, { reach: 0.5, direct: true, limit: 12, label: e.name || id, y: ep.y });
      } else if (Math.hypot(ep.x - P.x, ep.z - P.z) > 1.9) await d.go(ep.x, ep.z, { reach: 1.7, label: e.name || id, y: ep.y });
      await d.idle(60);
      this.face(e.body.pos.x, e.body.pos.z);
      await d.sleep(0.15);
      const t = g.lookTarget();
      if (t?.ent !== e) {
        if (tries === 3) d.note(`could not face ${e.name || id}: ${t?.ent?.name || t?.label || 'nothing'} ahead, ${Math.hypot(e.body.pos.x - P.x, e.body.pos.z - P.z).toFixed(1)} away`);
        await d.sleep(0.5); continue;
      }
      const m = await d.owning(async () => {
        g.input.pressed.add('e');
        if (!(await d.until(() => g.ui.modal?.classList.contains('dlg'), 3))) return null;
        // come up on them from behind (they have not seen you): speak up, and they turn round
        const unseen = () => /Has not seen you/.test(g.ui.modal?.querySelector('.who')?.textContent || '');
        if (unseen()) { await this.say(/^Speak to them$/, 1); await d.until(() => g.ui.modal?.classList.contains('dlg') && !unseen(), 2); }
        return g.ui.modal?.classList.contains('dlg') && !unseen() ? g.ui.modal : null;
      });
      if (m) return m;
    }
    return null;
  }
  face(x, z) { const P = this.g.player.body.pos; this.g.player.yaw = Math.atan2(x - P.x, z - P.z); }
  // Pick a conversation line by its words (a regexp); false if there is none (or it is greyed out).
  async say(re, wait = 2) {
    const d = this.d;
    let b = null;
    await d.until(() => (b = [...(this.g.ui.modal?.querySelectorAll('[data-o]') || [])].find((x) => !x.disabled && re.test(optText(x)))), wait);
    if (!b) return false;
    await d.click(b, 0.4);
    return true;
  }

  // ------------------------------------------------------------------ chests
  // Sealed ones stay shut until their seal breaks (data/treasure.js): only those it can open now.
  chestOpenable(c) {
    if (c.kind !== 'wild') return true;
    const W = WORLD_CHESTS.find((w) => 'tc_' + w.id === c.loot);
    return !W?.seal || sealState(this.S, W.seal, rankIndex).open;
  }
  // How strong to be to go near (x, z): the level asked of the nearest dangerous place, if it is near.
  dangerAt(x, z) {
    let lv = 1;
    for (const [id, L] of Object.entries(PLACE_LVL)) { const Q = PLACES[id]; if (Q && Math.hypot(Q.x - x, Q.z - z) < (id === 'katze' || id === 'tob' || id === 'mountains' ? 110 : 60)) lv = Math.max(lv, L); }
    return lv;
  }
  // Spots beside the chest at (x, y, z) to stand on, nearest to where you are first: next to it, or a step further
  // off (a chest in a cellar corner, or behind a bed).
  standBy(x, y, z) {
    const W = this.g.world, P = this.g.player.body.pos, out = [];
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
      if (!dx && !dz) continue;
      const ring = Math.max(Math.abs(dx), Math.abs(dz));
      for (const dy of [0, -1, 1, -2]) {
        const sx = x + dx, sy = y + dy, sz = z + dz;
        if (!W.standable(sx, sy, sz)) continue;
        out.push({ x: sx, y: sy, z: sz, d: ring * 100 + (dx && dz ? 30 : 0) + Math.hypot(sx - P.x, sz - P.z) * 0.5 + Math.abs(dy) * 5 });
        break;
      }
    }
    return out.sort((a, b) => a.d - b.d).slice(0, 4);
  }
  async chest(c) {
    const d = this.d, g = this.g, S = this.S, p = this.p;
    const [x, y, z] = c.key.split(',').map(Number);
    // the ground there not loaded yet (far off): near it first, as anyone would be before looking for a way to it
    if (!g.world.hasChunk(Math.floor(x / 32), Math.floor(z / 32)) || Math.hypot(x - g.player.body.pos.x, z - g.player.body.pos.z) > 40) await d.go(x + 0.5, z + 0.5, { reach: 8, label: c.name });
    const spots = this.standBy(x, y, z);
    if (!spots.length) { p.fail('chest:' + c.key, 'nowhere to stand by it'); return false; }
    // from the nearest spot beside it, else the next (a bed or a person in the way of the first)
    let why = '';
    for (const spot of spots) {
      const there = () => { const Q = g.player.body.pos; return Math.hypot(spot.x + 0.5 - Q.x, spot.z + 0.5 - Q.z) <= 1.2 && Math.abs(Q.y - spot.y) <= 1.5; };
      // a fight on the way (the crypt's dead come at you) cuts the walk short: on again after it, a few times
      for (let k = 0; k < 4; k++) {
        const f0 = d.fights;
        await d.go(spot.x + 0.5, spot.z + 0.5, { reach: 0.45, y: spot.y, label: c.name });
        await d.idle(60);
        if (there() || d.fights === f0) break;
      }
      const P = g.player.body.pos;
      if (Math.hypot(spot.x + 0.5 - P.x, spot.z + 0.5 - P.z) > 1.2 || Math.abs(P.y - spot.y) > 1.5) {
        why = Math.abs(P.y - spot.y) > 1.5 && Math.hypot(x - P.x, z - P.z) < 3 ? `could not get ${P.y < spot.y ? 'up' : 'down'} to it` : `could not get to it (${Math.round(Math.hypot(x - P.x, z - P.z))} away)`;
        if (Math.hypot(x - P.x, z - P.z) > 5) break; // not even near: the other spots beside it are no nearer
        continue;
      }
      this.face(x + 0.5, z + 0.5);
      await d.sleep(0.15);
      let t = g.lookTarget();
      // someone standing in front of it: a moment for them to move on
      for (let k = 0; k < 4 && t?.ent && t.ent.kind !== 'pack'; k++) { await d.sleep(2); this.face(x + 0.5, z + 0.5); await d.sleep(0.1); t = g.lookTarget(); }
      if (t?.block?.type === 'chest' && t.block.x === x && t.block.z === z) { why = ''; break; }
      why = `not in front of it (${t?.label || 'nothing'})`;
    }
    if (why) { p.fail('chest:' + c.key, why); return false; }
    return d.owning(async () => {
      g.input.pressed.add('e');
      await d.until(() => g.ui.modal || S.chests?.[c.key], 3);
      await d.sleep(0.4);
      const m = g.ui.modal;
      if (!S.chests?.[c.key]) { await d.closeAll(); p.fail('chest:' + c.key, 'it did not open'); return false; }
      const owned = !!g.chestOwner(g.world.plan.interact.get(c.key)?.building);
      // locked: force it (it is nobody's, or nobody living's), a few tries
      for (let i = 0; i < 5 && m && g.ui.modal?.querySelector('[data-force]') && !owned; i++) {
        const f = g.ui.modal.querySelector('[data-force]:not([disabled])');
        if (!f) break;
        await d.click(f, 0.6);
      }
      // open: take what is in it, unless it is someone's
      if (!owned) for (let i = 0; i < 12; i++) {
        const b = g.ui.modal?.querySelector('[data-coin]') || g.ui.modal?.querySelector('[data-takesec]');
        if (!b) break;
        await d.click(b, 0.25);
      }
      await d.closeAll();
      d.note(`opened chest: ${c.name}`);
      return true;
    });
  }

  // ------------------------------------------------------------------ the horse
  // The next horse to buy: a better one than it has, when the coin is there (with some to spare).
  horseWanted() {
    const S = this.S, own = S.horse?.kind, ladder = ['cob', 'palfrey', 'courser'];
    const have = own ? ladder.indexOf(own) : -1;
    for (let i = ladder.length - 1; i > have; i--) { const H = HR.HORSES[ladder[i]]; if (S.coin >= H.price + 150 && !this.p.failed(this.horseKey(ladder[i]))) return ladder[i]; }
    return null;
  }
  // (tried again another day: the stablemaster is not always at the stable)
  horseKey(kind) { return `horse:${kind}:${Math.floor(this.S.t / DAY)}`; }
  // the horse where it waits now (a try to get up that failed there is not tried again there)
  mountKey() { const w = this.S.horse?.wait; return w ? `mount:${Math.round(w.x)},${Math.round(w.z)}` : null; }
  horseNear(r) { const w = this.S.horse?.wait, P = this.g.player.body.pos; return !!w && Math.hypot(w.x - P.x, w.z - P.z) < r; }
  async buyHorse(kind) {
    const d = this.d, g = this.g, S = this.S;
    const h = hourOf(S.t);
    if (h < 7 || h > 19) { await this.rest(Math.min(3, ((31 - h) % 24) || 1)); return true; } // the stable opens at seven
    if (!(await this.talk('stable_er', { at: { x: 765, z: 600 } }))) { this.p.fail(this.horseKey(kind), 'could not find the stablemaster'); return false; }
    const ok = await d.owning(async () => {
      if (!(await this.say(/buy a horse|About horses/))) { await d.closeAll(); return false; }
      const b = await d.until(() => g.ui.modal?.querySelector(`[data-buy="${kind}"]:not([disabled])`), 3);
      if (!b) { d.note('no buy button for ' + kind); await d.closeAll(); return false; }
      await d.click(g.ui.modal.querySelector(`[data-buy="${kind}"]`), 0.6);
      await d.closeAll();
      return S.horse?.kind === kind;
    });
    if (!ok) { this.p.fail(this.horseKey(kind), 'did not buy it'); return false; }
    d.note(`bought a horse: ${HR.HORSES[kind].name}`);
    await this.mount();
    return true;
  }
  // Up into the saddle: walk to where it waits and use it.
  async mount() {
    const d = this.d, g = this.g, S = this.S;
    for (let i = 0; i < 4 && S.horse?.wait; i++) {
      const e = g.entities.horse, w = S.horse.wait;
      const at = e?.body.pos || w;
      await d.go(at.x, at.z, { reach: 1.6, label: S.horse.name });
      await d.idle(30);
      const e2 = g.entities.horse;
      if (!e2) { await d.sleep(1); continue; }
      this.face(e2.body.pos.x, e2.body.pos.z);
      await d.sleep(0.15);
      if (g.lookTarget()?.ent !== e2) { await d.sleep(0.5); continue; }
      g.input.pressed.add('e');
      await d.sleep(0.5);
    }
    if (S.horse?.wait) { this.p.fail(this.mountKey(), 'could not get up'); return false; }
    return true;
  }

  // ------------------------------------------------------------------ the Proving Ground
  // A fight on the card it can win (the game's own danger rating: well into fair, or better), when the ring is open.
  arenaOffers() {
    const g = this.g, S = this.S, side = g.arenaSide();
    return ARN.offers(S, 'erantel', side.L, side.P, side.Lsolo).filter((o) => !o.done && !o.locked).map((o) => ({ o, t: g.threat(ARN.foeUnits(o.foes), [], { solo: o.solo }) }));
  }
  arenaJob(slack) {
    const S = this.S, g = this.g, h = hourOf(S.t);
    if (S.abroad || g.city || slack < 4 * HOUR) return null;
    if (h < 8 || h > 17) return null;
    const x = this.arenaExtra();
    if (x) return x;
    const key = 'arena:' + Math.floor(S.t / DAY);
    if (this.p.failed(key, 2)) return null;
    // a kind of fight not yet won first (each counts), then the one the crowd pays most fame for
    const r = ARN.rec(S, 'erantel'), won = (o) => ((r.kinds?.[o.mode] || 0) > 0 ? 1 : 0);
    const ok = this.arenaOffers().filter((x) => (x.t?.edge ?? -1) >= 0.3).sort((a, b) => won(a.o) - won(b.o) || (b.o.fame || 0) - (a.o.fame || 0));
    if (!ok.length) return null;
    const P = g.player.body.pos, A = PLACES.proving;
    // weaker than what is coming (low in level for the story's fights): the ring first, it is where it grows
    const w = Math.hypot(A.x - P.x, A.z - P.z) * (this.p.lvl() < 12 ? 0.25 : 0.6);
    return { key, name: 'The Proving Ground', sub: ok[0].o.title, w, run: () => this.arena(ok[0].o, key) };
  }
  // The ring's other trials, once each is in reach: a wager won on a bout (backing the house's favourite), the
  // champion beaten, the gauntlet run to its end (each when the game's own rating says it can win them).
  arenaExtra() {
    const S = this.S, g = this.g, p = this.p, r = ARN.rec(S, 'erantel'), day = Math.floor(S.t / DAY), side = g.arenaSide();
    const P = g.player.body.pos, A = PLACES.proving, w = Math.hypot(A.x - P.x, A.z - P.z) * 0.3;
    if (!r.hits && S.coin >= ARN.STAKES[0] + 150 && !p.failed('wager:' + day, 1)) {
      const W = ARN.wagerCard(S, 'erantel', side.L).filter((x) => !x.done).sort((a, b) => Math.max(b.pA, 1 - b.pA) - Math.max(a.pA, 1 - a.pA))[0];
      if (W) return { key: 'wager:' + day, name: 'The Proving Ground: a wager', sub: W.title, w, run: () => this.wager(W) };
    }
    const C = ARN.champion(S, 'erantel');
    if (!r.champ && !C.locked && !C.done && !p.failed('champion', 3) && (g.threat(ARN.foeUnits(C.foes), [], { solo: C.solo })?.edge ?? -1) >= 0.15)
      return { key: 'champion', name: 'The Proving Ground: the champion', sub: C.foes[0].name, w, run: () => this.arenaTab('champion', '[data-champ]') };
    if (!r.runs && ARN.canEnter(r, 'gauntlet') && !r.done.gauntlet && !p.failed('gauntlet', 3) && Math.min(...g.gauntletPrice('erantel', ARN.GAUNTLET_WAVES).edges) >= 0.25)
      return { key: 'gauntlet', name: 'The Proving Ground: the gauntlet', w, run: () => this.gauntlet() };
    // the Garrison Cup, on its day: when the field's best three are ones it would beat alone
    const AR = ARN.ARENAS.erantel, cupKey = 'cup:' + day;
    if (!r.cups && ARN.cupDay(AR, day) && !r.done.cup && !ARN.cupState(S, 'erantel') && ARN.rankOf(r.fame || 0) >= AR.cup.need && S.coin >= AR.cup.fee + 150 && !p.failed(cupKey, 1)) {
      const field = ARN.cupField(S, 'erantel', side.Lsolo).map((f) => g.threat(ARN.foeUnits([f]), [], { solo: true })?.edge ?? -1).sort((a, b) => a - b);
      if ((field[2] ?? field[0] ?? -1) >= 0.15) return { key: cupKey, name: `The Proving Ground: ${AR.cup.name}`, w: w * 0.5, run: () => this.cup(cupKey) };
    }
    return null;
  }
  // The cup: the name put down, then each round's match fought (the priests heal you between them), to the end of it.
  async cup(key) {
    const d = this.d, g = this.g, S = this.S, cups0 = ARN.rec(S, 'erantel').cups || 0;
    for (let i = 0; i < 8; i++) {
      const c = ARN.cupState(S, 'erantel');
      if (c && (c.champion != null || c.out)) break;
      const res = await this.arenaWindow('cup', async () => {
        for (let k = 0; k < 3; k++) {
          const q = (sel) => g.ui.modal?.querySelector(sel);
          const b = q('[data-cup]:not([disabled])');
          if (b) {
            const entering = !ARN.cupState(S, 'erantel');
            d.note(entering ? `arena: into ${ARN.ARENAS.erantel.cup.name}` : `arena: the cup, ${ARN.ROUNDS[ARN.cupState(S, 'erantel').round] || 'a round'}`);
            await d.click(b, 1);
            if (entering) continue; // the window shows the first match now
            if (!(await d.until(() => g.mode === 'battle', 10))) break;
            await d.until(() => g.mode !== 'battle', 1800);
            await d.sleep(1.5); await d.closeAll();
            return 'fought';
          }
          const rr = q('[data-cround="0"]');
          if (rr) { await d.click(rr, 1); continue; }
          break;
        }
        await d.closeAll();
        return null;
      });
      if (!res) break;
    }
    if ((ARN.rec(S, 'erantel').cups || 0) > cups0) { d.note('arena: won the cup'); return true; }
    this.p.fail(key, ARN.cupState(S, 'erantel')?.out ? 'knocked out' : 'not won');
    return false;
  }
  // The Master of the Ring's window, on one of its tabs; `body(m)` done in it.
  async arenaWindow(tab, body) {
    const d = this.d, g = this.g;
    if (!(await this.talk('ring_er', { at: PLACES.proving }))) return null;
    return d.owning(async () => {
      if (!(await this.say(/card today/))) { await d.closeAll(); return null; }
      if (!(await d.until(() => g.ui.modal?.classList.contains('arena'), 3))) { await d.closeAll(); return null; }
      const t = g.ui.modal?.querySelector(`[data-art="${tab}"]`);
      if (t && !t.classList.contains('on')) await d.click(t, 0.3);
      return body(g.ui.modal);
    });
  }
  async wager(W) {
    const d = this.d, g = this.g, S = this.S, day = Math.floor(S.t / DAY), r = ARN.rec(S, 'erantel'), h0 = r.hits || 0, k = W.pA >= 0.5 ? 'a' : 'b';
    const ok = await this.arenaWindow('wager', async () => {
      const q = (sel) => g.ui.modal?.querySelector(sel);
      await d.click(q(`[data-stake="${ARN.STAKES[0]}"]`), 0.3);
      await d.click(q('[data-awatch="0"]'), 0.3); // the result only: the bout is fought as the bet is placed
      const b = q(`[data-bet="${W.key}:${k}"]:not([disabled])`);
      if (!b) { await d.closeAll(); return false; }
      d.note(`arena: ${ARN.STAKES[0]}c on ${k === 'a' ? W.nameA : W.nameB} (${Math.round(Math.max(W.pA, 1 - W.pA) * 100)}%)`);
      await d.click(b, 1);
      await d.until(() => ARN.rec(S, 'erantel').done[`wager_${W.key}`], 5);
      await d.closeAll();
      return true;
    });
    if ((r.hits || 0) > h0) d.note('arena: won a wager');
    else this.p.fail('wager:' + day, ok ? 'lost it' : 'no bet placed');
    return !!ok;
  }
  // A fight from one of the ring's tabs (the champion): the button, and the fight played out.
  async arenaTab(tab, sel) {
    const d = this.d, g = this.g;
    const ok = await this.arenaWindow(tab, async (m) => {
      const b = m?.querySelector(`${sel}:not([disabled])`);
      if (!b) { await d.closeAll(); return false; }
      d.note(`arena: ${tab}`);
      await d.click(b, 1);
      if (!(await d.until(() => g.mode === 'battle', 10))) { await d.closeAll(); return false; }
      await d.until(() => g.mode !== 'battle', 1800);
      await d.sleep(1); await d.closeAll();
      return true;
    });
    if (!ok) this.p.fail(tab, 'no fight');
    return !!ok;
  }
  // The gauntlet: five fights back to back, back to the master between them for the next.
  async gauntlet() {
    const d = this.d, g = this.g, S = this.S, r = ARN.rec(S, 'erantel'), runs = r.runs || 0;
    for (let i = 0; i < ARN.GAUNTLET_WAVES && (r.runs || 0) === runs; i++) {
      const before = ARN.gauntletState(S, 'erantel')?.wave || 0;
      const ok = await this.arenaWindow('gauntlet', async (m) => {
        const b = m?.querySelector('[data-gauntlet]:not([disabled])');
        if (!b) { await d.closeAll(); return false; }
        d.note(`arena: gauntlet fight ${before + 1}`);
        await d.click(b, 1);
        if (!(await d.until(() => g.mode === 'battle', 10))) { await d.closeAll(); return false; }
        await d.until(() => g.mode !== 'battle', 1800);
        await d.sleep(1); await d.closeAll();
        return true;
      });
      if (!ok || !ARN.gauntletState(S, 'erantel')) break; // fell (the pot lost), or could not go on
    }
    if ((r.runs || 0) > runs) { d.note('arena: ran the gauntlet to the end'); return true; }
    this.p.fail('gauntlet', 'not run to the end');
    return false;
  }
  // A fight from today's card (o: rpg/arena.js offers); `key` is the day's, failed when it could not be fought.
  async arena(o, key) {
    const d = this.d, g = this.g;
    // (the window opens on the tab it was last left on: today's card asked for)
    const res = await this.arenaWindow('card', async (m) => {
      if (!m?.classList.contains('arena')) { const t = m?.textContent?.slice(0, 80); await d.closeAll(); return `no arena window${t ? `: ${t}` : ''}`; }
      const b = g.ui.modal?.querySelector(`[data-offer="${o.key}"]`);
      if (!b || b.disabled) { const why = b ? b.textContent.trim() : 'not on the card'; await d.closeAll(); return `${o.title}: ${why}`; }
      d.note(`arena: ${o.title}`);
      await d.click(b, 1);
      if (!(await d.until(() => g.mode === 'battle', 10))) { const why = document.querySelector('.toast')?.textContent || 'no fight'; await d.closeAll(); return why; }
      await d.until(() => g.mode !== 'battle', 1200);
      await d.sleep(1);
      await d.closeAll();
      return true;
    });
    if (res !== true) { this.p.fail(key, res || 'could not find the Master of the Ring, or he had no card to show'); return false; }
    return true;
  }

  // ------------------------------------------------------------------ the Adventurers' Guild
  // Its desk is open in the day; its requests are the board's (sim/quests.js), taken a couple at a time, those it can do.
  guildJobs(slack, jobs) {
    const S = this.S, g = this.g, p = this.p, lvl = p.lvl(), h = hourOf(S.t);
    const P = g.player.body.pos, E = PLACES.erantel, dE = Math.hypot(E.x - P.x, E.z - P.z);
    const open = h >= 8 && h <= 17 && slack > 2 * HOUR;
    if (S.rank === 'none') { if (open && !p.failed('register', 2)) jobs.push({ key: 'register', name: 'Registering with the Adventurers\' Guild', w: dE * 0.3, run: () => this.register() }); return; }
    const mine = S.quests.filter((q) => q.state === 'active' && q.giver === 'guild');
    const ready = mine.filter((q) => Q.questReady(q, g.questCtx()));
    if (open && ready.length && !p.failed('report', 3)) jobs.push({ key: 'report', name: 'Reporting to the guild', sub: ready.map((q) => q.title).join(', '), w: dE * 0.3, run: () => this.report() });
    const next = RANKS[rankIndex(S.rank) + 1];
    if (open && next && !next.exam && S.rankPts >= next.pts && lvl >= next.lvl && !p.failed('promote:' + next.id, 2)) jobs.push({ key: 'promote:' + next.id, name: `Asking for promotion: ${next.name}`, w: dE * 0.3, run: () => this.promote(next) });
    // a rank with an examination (sim/quests.js EXAMS): asked for, then done like any other request in hand
    if (open && next?.exam && S.rankPts >= next.pts && lvl >= next.lvl && !S.quests.some((q) => q.pid === next.exam && q.state === 'active') && !p.failed('exam:' + next.id, 2))
      jobs.push({ key: 'exam:' + next.id, name: `Asking for the ${next.name} examination`, w: dE * 0.3, run: () => this.exam(next) });
    if (open && mine.length < 2 && this.boardPicks().length && !p.failed('board:' + Math.floor(S.t / DAY), 1)) jobs.push({ key: 'board:' + Math.floor(S.t / DAY), name: 'Taking requests from the board', w: dE * 0.4 + 20, run: () => this.takeRequests() });
    for (const q of mine) { if (ready.includes(q)) continue; const j = this.questJob(q, slack); if (j) jobs.push(j); }
  }
  // What on the board it can do: a delivery, or a hunt for what it can beat; a camp to clear when strong enough.
  boardPicks() {
    const S = this.S, ri = rankIndex(S.rank), lvl = this.p.lvl();
    return (S.board || []).filter((q) => {
      if (q.team || rankIndex(q.rank) > ri + 1 || this.p.failed('quest:' + (q.tpl || q.id), 2)) return false;
      if (q.kind === 'deliver') return true;
      if (q.kind === 'clear') return q.target.loc === 'goblincamp' && lvl >= 8;
      const qq = questQuarry(q);
      return !!qq?.mons && Math.max(...qq.mons.map((m) => MONSTERS[m]?.lvl || 99)) <= lvl + 2;
    });
  }
  async register() {
    const d = this.d;
    if (!(await this.talk('guild_clerk', { at: PLACES.erantel }))) { this.p.fail('register', 'could not find the receptionist'); return false; }
    const ok = await d.owning(async () => { const r = await this.say(/register as an adventurer/i); await d.sleep(0.5); await d.closeAll(); return r; });
    if (ok && this.S.rank !== 'none') d.note('registered: copper plate'); else this.p.fail('register', 'not registered');
    return ok;
  }
  async takeRequests() {
    const d = this.d, g = this.g, S = this.S;
    if (!(await this.talk('guild_clerk', { at: PLACES.erantel }))) { this.p.fail('board:' + Math.floor(S.t / DAY), 'could not find the receptionist'); return false; }
    return d.owning(async () => {
      if (!(await this.say(/request board/i))) { await d.closeAll(); return false; }
      await d.until(() => g.ui.modal?.querySelector('.board'), 3);
      let took = 0;
      for (let i = 0; i < 2 && S.quests.filter((q) => q.state === 'active' && q.giver === 'guild').length < 2; i++) {
        const q = this.boardPicks()[0];
        const b = q && g.ui.modal?.querySelector(`[data-take="${S.board.indexOf(q)}"]:not([disabled])`);
        if (!b) break;
        d.note(`took a request: ${q.title}`);
        await d.click(b, 0.4); took++;
      }
      await d.closeAll();
      if (!took) this.p.fail('board:' + Math.floor(S.t / DAY), 'nothing it could take');
      return took > 0;
    });
  }
  async report() {
    const d = this.d, S = this.S, n0 = S.questsDone?.length || 0, c0 = S.coin;
    if (!(await this.talk('guild_clerk', { at: PLACES.erantel }))) { this.p.fail('report', 'could not find the receptionist'); return false; }
    return d.owning(async () => {
      for (let i = 0; i < 4; i++) { if (!(await this.say(/^Report:/, 1))) break; await d.sleep(0.3); const back = [...(this.g.ui.modal?.querySelectorAll('[data-o]') || [])].find((b) => /^Back$/.test(optText(b))); if (back) await d.click(back, 0.3); }
      await d.closeAll();
      d.note(`reported to the guild: +${S.coin - c0}c, ${S.rankPts} merit`);
      return (S.questsDone?.length || 0) > n0 || S.coin > c0;
    });
  }
  async promote(next) {
    const d = this.d;
    if (!(await this.talk('guild_clerk', { at: PLACES.erantel }))) { this.p.fail('promote:' + next.id, 'could not find the receptionist'); return false; }
    const ok = await d.owning(async () => { await this.say(/Ask about promotion/); await d.sleep(0.4); await d.closeAll(); return this.S.rank === next.id; });
    if (ok) d.note(`promoted: ${next.name}`); else this.p.fail('promote:' + next.id, 'not promoted');
    return ok;
  }
  async exam(next) {
    const d = this.d, S = this.S;
    if (!(await this.talk('guild_clerk', { at: PLACES.erantel }))) { this.p.fail('exam:' + next.id, 'could not find the receptionist'); return false; }
    const ok = await d.owning(async () => { await this.say(/Ask about promotion/); await this.say(/^Accept the exam/); await d.sleep(0.4); await d.closeAll(); return S.quests.some((q) => q.pid === next.exam && q.state === 'active'); });
    if (ok) d.note(`took the ${next.name} examination`); else this.p.fail('exam:' + next.id, 'not given it');
    return ok;
  }
  // A request in hand: what doing it takes.
  questJob(q, slack) {
    const g = this.g, P = g.player.body.pos, key = 'quest:' + (q.tpl || q.id);
    if (this.p.failed(key, 3) || slack < 3 * HOUR) return null;
    if (q.kind === 'deliver') {
      const n = this.S.npcs[q.target.npc], at = n && (PLACES[n.place] || null);
      if (!at) return null;
      return { key, name: `Request: ${q.title}`, w: Math.hypot(at.x - P.x, at.z - P.z) * 0.5, run: () => this.deliver(q) };
    }
    if (q.kind === 'clear') { const L = PLACES[q.target.loc]; return L ? { key, name: `Request: ${q.title}`, w: Math.hypot(L.x - P.x, L.z - P.z) * 0.6, run: () => this.clear(q) } : null; }
    const qq = questQuarry(q);
    if (!qq?.mons) return null;
    // where they are found: open country (by the encounter tables), else the place they keep (a troll in the mine)
    const G = nearestGround(qq, P.x, P.z) || this.lairOf(qq.mons);
    if (!G) return null;
    if (this.p.lvl() < Math.max(...qq.mons.map((m) => MONSTERS[m]?.lvl || 1)) - 2) return null; // not yet: the hunting sees to it
    return { key, name: `Request: ${q.title}`, sub: G.area, w: G.d * 0.5 + 10, run: () => this.huntFor(qq.mons, G, key) };
  }
  // The place (sim/quests.js LOCATIONS) a kind of monster keeps, as a hunting ground, or null.
  lairOf(mons) {
    const P = this.g.player.body.pos;
    for (const [id, L] of Object.entries(Q.LOCATIONS)) {
      const Pl = PLACES[id];
      if (!Pl || L.flagNeed || (L.flagGone && this.S.flags[L.flagGone])) continue;
      if (L.groups.some((gr) => gr.some(([m]) => mons.includes(m)))) return { x: Pl.x, z: Pl.z, d: Math.hypot(Pl.x - P.x, Pl.z - P.z), area: L.name };
    }
    return null;
  }
  async deliver(q) {
    const d = this.d, n = this.S.npcs[q.target.npc], key = 'quest:' + (q.tpl || q.id);
    if (!(await this.talk(q.target.npc, { at: PLACES[n.place] }))) { this.p.fail(key, `could not find ${n.name}`); return false; }
    const ok = await d.owning(async () => { const r = await this.say(/^Deliver:/); await d.sleep(0.3); await d.closeAll(); return r; });
    if (ok) d.note(`delivered: ${q.title}`); else this.p.fail(key, 'could not hand it over');
    return ok;
  }
  // A camp to clear: there, and every group in it fought.
  async clear(q) {
    const L = PLACES[q.target.loc], key = 'quest:' + (q.tpl || q.id), d = this.d;
    await this.travel(L.x, L.z, { reach: 12, label: q.target.loc });
    for (let i = 0; i < 8 && !Q.questReady(q, this.g.questCtx()); i++) if (!(await this.hunt(null, 45, 0))) { await d.sleep(2); if (i > 2) break; }
    if (!Q.questReady(q, this.g.questCtx())) { this.p.fail(key, 'not cleared'); return false; }
    return true;
  }
  // Out to where the quarry is found, and a group of it fought.
  async huntFor(mons, G, key) {
    const P = this.g.player.body.pos;
    if (Math.hypot(G.x - P.x, G.z - P.z) > 25) await this.travel(G.x, G.z, { reach: 10, label: G.area });
    for (let i = 0; i < 8; i++) {
      if (await this.hunt(mons, 70, 0.1)) return true;
      // none in sight: the groups about here that are not them, seen off when it can beat them (the ground only holds
      // so many: there is room for others then), and on over the same ground, to the far side of it from here
      if (i % 2 === 0) await this.hunt(null, 40, 0.25);
      const b = Math.atan2(P.x - G.x, P.z - G.z) + Math.PI + (Math.random() - 0.5) * 2, r = 35 + Math.random() * 25;
      await this.d.go(G.x + Math.sin(b) * r, G.z + Math.cos(b) * r, { reach: 4, direct: true, limit: 50, label: 'looking for them' });
    }
    this.p.fail(key, 'found none it could fight');
    return false;
  }

  // ------------------------------------------------------------------ a house of its own: a guild
  // The cheapest house for sale, a guild founded in it (level 10), three rooms built (the Contract Office among them,
  // level 14), and members left at the base to take the town's contracts: a guild that pays its way (rpg/guildbase.js).
  houseJobs(slack, jobs) {
    const S = this.S, g = this.g, p = this.p, lvl = p.lvl(), h = hourOf(S.t), P = g.player.body.pos;
    if (S.lair || slack < 3 * HOUR || h < 8 || h > 17) return;
    const E = PLACES.erantel, near = Math.hypot(E.x - P.x, E.z - P.z) * 0.3;
    if (!S.house && !S.guild) {
      const pick = lvl >= 9 && this.houseToBuy();
      if (pick && S.coin >= pick.price + 400 && !p.failed('buyhouse', 2)) jobs.push({ key: 'buyhouse', name: `Buying a house: ${pick.name}`, w: near, run: () => this.buyHouse(pick) });
      return;
    }
    if (!S.guild) {
      if (g.guildRequirements().every((r) => r.ok) && !p.failed('found', 2)) jobs.push({ key: 'found', name: 'Founding a guild', w: 0, run: () => this.foundGuild() });
      return;
    }
    if (S.guild.base === 'estate') return; // its rooms are buildings on its land (not a road the demo takes)
    // rooms: the three that make it a guild that pays (cots, bunks, and the Contract Office: the only room that earns,
    // rpg/guildbase.js guildDaily), in that order, each when it is strong enough for it; then the rest, one at a time,
    // only while the guild's week shows a profit and what its members bring in covers the room's upkeep too
    const week = (S.guild.books || []).length >= 7 ? weekProfit(S.guild.books) : null;
    for (const id of ['infirmary', 'barracks', 'office', 'vault', 'workshop', 'yard']) {
      if (S.guild.rooms?.[id]) continue;
      const U = GB.UPGRADES[id], core = id === 'infirmary' || id === 'barracks' || id === 'office';
      if (!core && !(week > 0 && this.baseIncome() >= GB.upkeep(S) + U.upkeep + 4)) break;
      if (lvl < U.lvl || S.coin < U.cost + (core ? 400 : 3000) || p.failed('room:' + id, 2)) break; // (the ring and the hunting see to the level)
      jobs.push({ key: 'room:' + id, name: `The guild: building the ${U.name}`, w: 2, run: () => this.buildRoom(id) });
      break;
    }
    // the office pays for each member at the base: enough of them to more than cover the upkeep
    if (GB.built(S, 'office') && this.baseIncome() < GB.upkeep(S) + 4 && !p.failed('member', 3)) {
      const L = this.earnerLevel();
      if (L && S.coin >= g.guildNPCCost(L) + 300) jobs.push({ key: 'member', name: 'The guild: taking on a member', sub: `level ${L}, to work its contracts`, w: 3, run: () => this.commission(L) });
    }
  }
  // The story's recruits who wait at the guild's base (game/dialogue.js: "Come with me."), the strongest first, while
  // there is a place in the party and growing still to do: they fight beside it, and grow with it.
  partyJob(slack) {
    const S = this.S, g = this.g, p = this.p;
    if (!S.guild || S.abroad || g.city || slack < 4 * HOUR || S.party.length >= g.maxParty() || p.lvl() >= this.wantLevel()) return null;
    const lv = (id) => (S.companions[id] ? CH.totalLevel(S.companions[id]) : 0);
    const id = RECRUITS.filter((k) => { const n = S.npcs[k]; return n?.alive && n.guildNPC && !n.inParty && !S.party.includes(k) && PLACES[n.place] && !p.failed('party:' + k, 2); }).sort((a, b) => lv(b) - lv(a))[0];
    if (!id) return null;
    const Q = PLACES[S.npcs[id].place], P = g.player.body.pos;
    return { key: 'party:' + id, name: `Bringing ${S.npcs[id].name} along`, w: Math.hypot(Q.x - P.x, Q.z - P.z) * 0.4 + 10, run: () => this.bringAlong(id) };
  }
  async bringAlong(id) {
    const d = this.d, S = this.S, n = S.npcs[id];
    if (!(await this.talk(id, { at: PLACES[n.place] }))) { this.p.fail('party:' + id, `could not find ${n.name}`); return false; }
    const ok = await d.owning(async () => { await this.say(/^Come with me/); await d.sleep(0.4); await d.closeAll(); return S.party.includes(id); });
    if (ok) d.note(`${n.name} comes along`); else this.p.fail('party:' + id, 'did not come');
    return ok;
  }
  houseToBuy() {
    const S = this.S;
    return Object.entries(PROPERTIES).filter(([, q]) => !q.when || q.when(S)).map(([id, q]) => ({ id, ...q })).sort((a, b) => a.price - b.price)[0] || null;
  }
  // What the base's members bring in a day from the office's contracts (rpg/guildbase.js guildDaily).
  baseIncome() { return GB.idleAtBase(this.S).reduce((a, c) => a + Math.round(3 * CH.totalLevel(c) * PER.workMul(c)), 0); }
  // The level of a member that covers what the office is short of (within the guild's level budget).
  earnerLevel() {
    const S = this.S, B = this.g.guildBudget(), short = GB.upkeep(S) + 4 - this.baseIncome();
    return Math.max(0, Math.min(B.maxLevel, B.total - B.used, 6, Math.max(1, Math.ceil(short / 3))));
  }
  async buyHouse(pick) {
    const d = this.d, S = this.S, who = pick.place === 'carne' ? 'carne_chief' : 'panasolei';
    if (!(await this.talk(who, { at: PLACES[pick.place] }))) { this.p.fail('buyhouse', `could not find ${S.npcs[who]?.name || who}`); return false; }
    const ok = await d.owning(async () => {
      if (!(await this.say(/property for sale/))) { await d.closeAll(); return false; }
      const name = pick.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      await this.say(new RegExp('^Buy: ' + name));
      await d.sleep(0.3); await d.closeAll();
      return S.house === pick.id;
    });
    if (ok) d.note(`bought a house: ${pick.name}`); else this.p.fail('buyhouse', 'did not buy it');
    return ok;
  }
  // The guild tab of the menu (C, then Guild), and `body` done in it.
  async guildTab(body) {
    const d = this.d, g = this.g;
    await d.idle();
    return d.owning(async () => {
      await d.key('c');
      if (!(await d.until(() => g.ui.modal?.classList.contains('menu'), 3))) return false;
      await d.click(g.ui.modal.querySelector('[data-tab="guild"]'), 0.3);
      const r = await body(g.ui.modal);
      await d.closeAll();
      return r;
    });
  }
  async foundGuild() {
    const d = this.d, S = this.S, name = `The ${S.player.name.split(' ').pop()} Company`;
    const ok = await this.guildTab(async (m) => {
      const inp = m.querySelector('#gname'), b = m.querySelector('[data-found]:not([disabled])');
      if (!inp || !b) return false;
      inp.value = name; inp.dispatchEvent(new Event('input'));
      await d.click(b, 0.4);
      return !!S.guild;
    });
    if (ok) d.note(`founded a guild: ${name}`); else this.p.fail('found', 'not founded');
    return ok;
  }
  async buildRoom(id) {
    const d = this.d, S = this.S;
    const ok = await this.guildTab(async (m) => {
      const b = m.querySelector(`[data-room="${id}"]:not([disabled])`);
      if (!b) return false;
      await d.click(b, 0.4);
      return !!S.guild.rooms?.[id];
    });
    if (ok) d.note(`the guild built its ${GB.UPGRADES[id].name}`); else this.p.fail('room:' + id, 'not built');
    return ok;
  }
  // A member commissioned (the guild tab's quick commission) to work the office's contracts at the base: if it joins
  // the party (a place free in it), it is sent home (Followers: Wait at home).
  async commission(L) {
    const d = this.d, g = this.g, S = this.S, before = new Set(Object.keys(S.made || {}));
    const names = ['Aldo', 'Brina', 'Cael', 'Dora', 'Emric', 'Fenna', 'Garet', 'Hilde', 'Ivo', 'Jessa', 'Kerl', 'Lise'];
    const name = names[Object.keys(S.made || {}).length % names.length];
    const ok = await this.guildTab(async (m) => {
      const set = (sel, v) => { const e = m.querySelector(sel); if (!e) return false; e.value = v; e.dispatchEvent(new Event('change')); return true; };
      if (!set('#gnn', name) || !set('#gnl', String(L))) return false;
      const b = g.ui.modal?.querySelector('[data-mk]');
      if (!b) return false;
      await d.click(b, 0.5);
      const id = Object.keys(S.made || {}).find((k) => !before.has(k));
      if (!id) return false;
      d.note(`the guild took on ${name}, level ${L} (${g.guildNPCCost(L)}c)`);
      if (S.party.includes(id)) {
        // with the party now: sent home, to work at the base
        const t = g.ui.modal?.querySelector('[data-tab="followers"]');
        if (t) await d.click(t, 0.3);
        const sel = g.ui.modal?.querySelector(`select[data-job="${id}"]`);
        if (sel) { sel.value = ''; sel.dispatchEvent(new Event('change')); await d.sleep(0.3); }
      }
      return !S.party.includes(id);
    });
    if (!ok) this.p.fail('member', 'not taken on, or not at the base');
    return ok;
  }

  // ------------------------------------------------------------------ the story's recruits
  // Those to be had in a foreign land now (it stands in it): { id, key, name, lines (what to say to them, in turn), done }.
  recruitsIn(region) {
    const S = this.S, g = this.g, out = [];
    if (region === 'arwintar') {
      // Foresight, hired away from the noble's tomb job (game.js hireForesight) while there is the coin for it
      const h = g.foresightHire();
      if (h && S.coin >= h.price + 300) out.push({ id: 'hekkeran', key: 'hire:foresight', name: 'Hiring Foresight away from the tomb job', lines: [/^Hire Foresight away/, /^Pay /], done: () => !!S.flags['foresight.hired'] });
      // back from it alive: each into the guild (game.js foresightJoins)
      for (const id of FORESIGHT) if (g.foresightJoins(id)) out.push({ id, key: 'join:' + id, name: `Recruiting ${S.npcs[id].name}`, lines: [/^"Join my guild\."/, /^Go to the guild's house$/], done: () => !!S.flags[id + '.joined'] });
    }
    // Gondo Firebeard, backed by a guild, before the Sorcerer King's people take Feo Jera's runesmiths away
    if (region === 'dwarves' && this.gondoWanted()) out.push({ id: 'gondo', key: 'join:gondo', name: 'Recruiting Gondo Firebeard', lines: [/^"My guild would back you/, /^Go to the guild's house$/], done: () => !!S.flags['gondo.joined'] });
    return out;
  }
  gondoWanted() { const S = this.S, n = S.npcs.gondo; return !!(S.guild && !S.flags['gondo.joined'] && !S.flags['gondo.sorcerer'] && n?.alive !== false && !n?.guildNPC); }
  abroadJobs(region, jobs) {
    for (const r of this.recruitsIn(region)) if (!this.p.failed(r.key, 3)) jobs.push({ key: r.key, name: r.name, w: -1, run: () => this.recruitTalk(r) });
  }
  // From home: a trip to the land where a recruit waits, when there is time to go and come back before the next event.
  recruitTrips(slack, jobs) {
    const S = this.S, g = this.g, p = this.p, want = [];
    if (this.gondoWanted() && S.t / DAY + LAND_DAYS.dwarves + 1 < 179) want.push(['dwarves', 'Gondo Firebeard']);
    if (FORESIGHT.some((id) => g.foresightJoins(id))) want.push(['arwintar', 'Foresight']);
    for (const [k, why] of want) {
      if (p.failed('trip:' + k, 2) || slack < (LAND_DAYS[k] * 2 + 2) * DAY) continue;
      jobs.push({ key: 'trip:' + k, name: `Travelling abroad: ${k}`, sub: `for ${why}`, w: 600, run: () => this.abroad(k) });
    }
  }
  // Find them where they are at this hour (their work by day, home by night: the building's door), and say the lines.
  async recruitTalk(r) {
    const d = this.d, g = this.g, S = this.S, n = S.npcs[r.id];
    const B = g.world.plan.buildings || {}, hr = hourOf(S.t);
    // they are asleep at night: the hours pass until morning
    if (hr < 8 || hr >= 21) return this.rest(3);
    const bid = (hr >= 21 || hr < 7 ? n?.home : String(n?.work || '').split(':')[0]) || n?.home;
    const b = B[bid] || B[n?.home];
    const m = await this.talk(r.id, b?.door ? { at: { x: b.door.x, z: b.door.z } } : {});
    if (!m) { this.p.fail(r.key, `could not find ${n?.name || r.id}`); return false; }
    const ok = await d.owning(async () => {
      for (const re of r.lines) if (!(await this.say(re))) return false;
      await d.sleep(0.5);
      return r.done();
    });
    await d.closeAll();
    if (!ok) { this.p.fail(r.key, 'they would not, or the words were not there'); return false; }
    d.note(`${r.name}: done`);
    return true;
  }
  // Zenberu Gugu: single combat at the Dragon Tusk when the game rates it a fight it can win, alone (dialogue.js
  // zenberuOptions); beaten, into the guild while the tribes are still their own.
  zenberuJob(slack, jobs) {
    const S = this.S, g = this.g, p = this.p, n = S.npcs.zenberu, Q = PLACES.dragontusk;
    if (!Q || !n?.alive || n.guildNPC || S.flags['zenberu.joined'] || S.flags['lizardmen.subjugated'] || slack < 6 * HOUR) return;
    const P = g.player.body.pos, w = Math.hypot(Q.x - P.x, Q.z - P.z) * 0.5;
    if (S.flags['zenberu.beaten']) {
      if (!S.guild || p.failed('join:zenberu', 3)) return;
      const r = { id: 'zenberu', key: 'join:zenberu', name: 'Recruiting Zenberu Gugu', lines: [/^"You said you wanted to see the world/, /^Go to the guild's house$/], done: () => !!S.flags['zenberu.joined'] };
      jobs.push({ key: r.key, name: r.name, w, run: () => this.recruitTalk(r) });
      return;
    }
    const D = g.zenberuDuel();
    if (!D || D.sore || p.failed('duel:zenberu', 2)) return;
    const th = g.threat([unitFromMonster('zenberu', 'enemy', { lvl: D.lvl })], [], { solo: true });
    if ((th?.edge ?? -1) < 0.15) return;
    jobs.push({ key: 'duel:zenberu', name: 'Single combat with Zenberu Gugu', sub: th.danger.name, w, run: () => this.zenberuDuel() });
  }
  async zenberuDuel() {
    const d = this.d, g = this.g, S = this.S;
    const m = await this.talk('zenberu');
    if (!m) { this.p.fail('duel:zenberu', 'could not find him'); return false; }
    const ok = await d.owning(async () => (await this.say(/^"I challenge you, chief\."/)) && (await this.say(/^Fight$/)));
    if (!ok) { await d.closeAll(); this.p.fail('duel:zenberu', 'no challenge to make'); return false; }
    await d.until(() => g.mode === 'battle', 5);
    await d.until(() => g.mode !== 'battle', 1800);
    await d.idle(30);
    if (!S.flags['zenberu.beaten']) { this.p.fail('duel:zenberu', 'lost'); return false; }
    d.note('beat Zenberu Gugu in single combat');
    return true;
  }

  // ------------------------------------------------------------------ hunting
  // How strong it wants to be: what the next place on its list asks, and a guild of its own (level 10) with the room
  // that earns (the Contract Office, level 14). No more than that: levels are not part of 100%.
  // As strong as what is left asks (levels are not 100% themselves): the guild's Contract Office, the places not yet
  // seen, the chests near dangerous ground, and what breaks the seals still shut: a rank (its level), a monster slain
  // (a few levels over it), the World Savior's chains (the club's guardians, level 80 and more).
  wantLevel() {
    const S = this.S;
    let want = !S.guild ? 10 : GB.built(S, 'office') ? 0 : GB.UPGRADES.office.lvl;
    for (const id of MAP_PLACES) if (!S.visited?.[id] && PLACE_LVL[id]) want = Math.max(want, PLACE_LVL[id]);
    for (const c of chestList(this.g.world.plan, S.npcs)) {
      if (S.chests?.[c.key]) continue;
      const [x, , z] = c.key.split(',').map(Number);
      want = Math.max(want, this.dangerAt(x, z));
      const W = c.kind === 'wild' && WORLD_CHESTS.find((w) => 'tc_' + w.id === c.loot);
      if (W?.seal && !sealState(S, W.seal, rankIndex).open) want = Math.max(want, this.sealLevel(W.seal));
    }
    return Math.min(100, want);
  }
  sealLevel(s) {
    if (s.rank) return RANKS[rankIndex(s.rank)]?.lvl || 0;
    if (s.slain) return (MONSTERS[s.slain]?.lvl || 0) + 3;
    if (s.flag === 'savior.free') return 84;
    return 0;
  }
  // A seal that breaks when something is slain, and it strong enough for that something now: out where it is found
  // (open country, or the place it keeps), and fought there.
  slayJob(slack) {
    const S = this.S, p = this.p, lvl = p.lvl(), P = this.g.player.body.pos;
    if (slack < 6 * HOUR || S.abroad || this.g.city) return null;
    for (const W of WORLD_CHESTS) {
      const m = W.seal?.slain;
      if (!m || S.slain?.[m] || p.failed('slay:' + m, 3) || lvl < (MONSTERS[m]?.lvl || 999) + 2) continue;
      const G = nearestGround({ mons: [m] }, P.x, P.z) || this.lairOf([m]);
      if (!G) continue;
      return { key: 'slay:' + m, name: `Hunting: ${MONSTERS[m].name}`, sub: `for the ${W.label}`, w: G.d * 0.5 + 20, run: () => this.huntFor([m], G, 'slay:' + m) };
    }
    return null;
  }
  huntJob(slack) {
    const g = this.g, p = this.p, lvl = p.lvl();
    const key = 'hunt:' + Math.floor(this.S.t / DAY);
    if (this.S.abroad || g.city || lvl >= this.wantLevel() || slack < 3 * HOUR || p.failed(key, 6) || this.hpFrac() < 0.6) return null;
    const P = g.player.body.pos;
    // groups worth the time: none far below it (wolves are next to nothing to a gold plate)
    const minL = Math.max(0, lvl - 8);
    const pk = this.huntTarget(null, 90, 0.25, minL);
    if (pk) { const e = pk.ents[0].body.pos; return { key, name: 'Hunting', sub: pk.ents.map((x) => x.name).join(', '), w: Math.hypot(e.x - P.x, e.z - P.z) * 0.4, run: () => this.hunt(null, 90, 0.25, minL) }; }
    // none in sight: to the hardest ground it is strong enough for (the Katze Plains, the mountains...), if it is not
    // there already, else out into open country from here (groups form away from the towns and villages)
    const G = Object.entries(PLACE_LVL).filter(([id, L]) => HUNT_GROUNDS.includes(id) && L <= lvl && L >= lvl - 12 && PLACES[id] && this.safeAt(PLACES[id].x, PLACES[id].z)).sort((a, b) => b[1] - a[1])[0];
    if (G) {
      const Q = PLACES[G[0]], R = PLACE_REACH[G[0]] || 30;
      if (Math.hypot(Q.x - P.x, Q.z - P.z) > R * 1.6) return { key, name: 'Hunting', sub: `to ${Q.name}`, w: 300, run: () => this.travel(Q.x, Q.z, { reach: R, label: 'hunting ground' }) };
    }
    const W = g.world, towns = Object.values(PLACES).filter((Q) => ['city', 'town', 'village', 'inn'].includes(Q.kind));
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2, r = 60 + Math.random() * 60;
      // (well in from the map's edges: the roads out of the borderlands leave from them)
      const x = Math.max(70, Math.min(W.X - 70, P.x + Math.sin(a) * r)), z = Math.max(70, Math.min(W.Z - 70, P.z + Math.cos(a) * r));
      if (lvl < this.dangerAt(x, z) || towns.some((Q) => Math.hypot(Q.x - x, Q.z - z) < 70) || !this.safeAt(x, z)) continue;
      return { key, name: 'Hunting', sub: 'out looking', w: 400, run: () => this.d.go(x, z, { reach: 8, label: 'hunting ground', limit: 100 }) };
    }
    return null;
  }
  // Whether every kind of group that roams the ground here, by day and by night, at its biggest, is one the party
  // would beat (the game's own rating, even or better; well better for the great ones, which are worse than they
  // read): no hunting the Katze Plains while a Soul Eater could find you there. Worked out again as the party grows.
  safeAt(x, z) {
    const g = this.g, keys = [regionKeyAt(x, z, false), regionKeyAt(x, z, true)];
    const tag = `${this.p.lvl()}:${g.partyChars().map((c) => CH.totalLevel(c)).join(',')}`;
    if (this.safeTag !== tag) { this.safeTag = tag; this.safeKeys = new Map(); }
    return keys.every((k) => {
      if (!this.safeKeys.has(k)) this.safeKeys.set(k, (ENCOUNTERS[k] || []).every(([, grp]) => {
        const units = grp.flatMap(([mid, , hi]) => Array.from({ length: Math.max(1, hi) }, () => unitFromMonster(mid, 'enemy', { lvl: MONSTERS[mid].lvl })));
        return (g.threat(units)?.edge ?? -1) >= (grp.some(([mid]) => MONSTERS[mid]?.tags?.includes('boss')) ? 0.5 : 0);
      }));
      return this.safeKeys.get(k);
    });
  }
  // A hostile group within r that it would not beat (the game's rating below even), nearest first; else null.
  danger(r) {
    const g = this.g, P = g.player.body.pos;
    let best = null, bd = r;
    for (const pk of g.entities.packs || []) {
      const e0 = pk.ents?.[0];
      if (!e0 || pk.friendly || pk.hostile === false) continue;
      const dd = Math.hypot(e0.body.pos.x - P.x, e0.body.pos.z - P.z);
      if (dd >= bd || (g.packThreat(pk)?.edge ?? 0) >= 0) continue;
      best = pk; bd = dd;
    }
    return best;
  }
  // Groups it could not get at, by where they keep (a group is made afresh when its ground is loaded again).
  packKey(pk) { const h = pk.home || pk.ents?.[0]?.body.pos; return pk.live ? pk.id : `${Math.round((h?.x || 0) / 12)},${Math.round((h?.z || 0) / 12)}`; }
  missed(pk) { return this.misses?.get(this.packKey(pk)) || 0; }
  miss(pk) { (this.misses ||= new Map()).set(this.packKey(pk), this.missed(pk) + 1); }
  // The nearest group it would beat (the game's own rating, `edge` or better), of the quarry if it names one.
  huntTarget(mons, r, edge, minL = 0) {
    const g = this.g, P = g.player.body.pos;
    let best = null, bd = 1e9;
    for (const pk of g.entities.packs || []) {
      const e0 = pk.ents?.[0];
      if (!e0 || pk.friendly || pk.hostile === false || pk.noReach > performance.now() || this.missed(pk) >= 2) continue;
      if (pk.state === 'flee') continue; // running from a fight near it: no catching it for a while
      if (mons && !pk.members.some(([m]) => mons.includes(m))) continue;
      if (minL && Math.max(...pk.members.map(([m, l]) => l || MONSTERS[m]?.lvl || 0)) < minL) continue;
      const dd = Math.hypot(e0.body.pos.x - P.x, e0.body.pos.z - P.z);
      if (dd > r || dd >= bd) continue;
      // the great ones (an elder lich, a soul eater) are worse than they read: only with plenty in hand
      const boss = pk.members.some(([m]) => MONSTERS[m]?.tags?.includes('boss'));
      if ((g.packThreat(pk)?.edge ?? -1) < (boss ? Math.max(edge, 0.5) : edge)) continue;
      best = pk; bd = dd;
    }
    return best;
  }
  // Up to a group and at it (E: by surprise when it has not seen you), and the fight played out on Auto.
  async hunt(mons, r = 70, edge = 0.25, minL = 0) {
    const d = this.d, g = this.g;
    const pk = this.huntTarget(mons, r, edge, minL);
    if (!pk) return false;
    const f0 = d.fights, P = g.player.body.pos;
    let lastD = 1e9;
    for (let i = 0; i < 10 && d.fights === f0 && g.mode !== 'battle'; i++) {
      if (!g.entities.packs.includes(pk) || !pk.ents[0]) break;
      const ep = pk.ents[0].body.pos, far = Math.hypot(ep.x - P.x, ep.z - P.z);
      // near: after them as they move (they amble about their ground); far: to where they are, then again
      await d.go(ep.x, ep.z, { reach: 1.8, limit: far < 30 ? 20 : 15, direct: far < 60, follow: far < 30 ? ep : null, label: 'hunting' });
      if (g.mode === 'battle') break;
      const e = pk.ents[0];
      if (!e) break;
      // no nearer than the last try: there is no way to them from this side (a camp up on its rocks)
      const dd = Math.hypot(e.body.pos.x - P.x, e.body.pos.z - P.z);
      if (dd > 4 && dd > lastD - 1) break;
      lastD = dd;
      this.face(e.body.pos.x, e.body.pos.z);
      await d.sleep(0.1);
      if (g.lookTarget()?.pack === pk) { g.input.pressed.add('e'); await d.sleep(0.6); }
    }
    if (!(await d.until(() => g.mode === 'battle', 2))) { // could not get at them
      const e = pk.ents[0]?.body.pos;
      if (e) d.note(`could not get at ${pk.ents[0].name} (${pk.state}${pk.cool > 0 ? ', wary' : ''}): ${Math.round(Math.hypot(e.x - P.x, e.z - P.z) * 10) / 10} away, ${Math.round((e.y - P.y) * 10) / 10} up, ahead: ${g.lookTarget()?.label || 'nothing'}`);
      this.miss(pk); return false;
    }
    await d.until(() => g.mode !== 'battle', 1800);
    await d.idle(30);
    return d.fights > f0;
  }

  // ------------------------------------------------------------------ scenes
  // A choice with fights in it (a scene's, or one put on screen): the fight when the game rates it fair or better (the
  // danger chip on the button), else the way that stays and watches, else any way that is not running off.
  // The scenes it has an answer of its own to: the workers leaving Arwintar for the Tomb (game/scenes.js
  // s_workers_leave): Foresight paid off if it can, else warned; told no, it rides out with them (and is at the raid).
  rule(I) {
    const on = I.buttons.filter((b) => !b.off), by = (re) => on.find((b) => re.test(b.label));
    const warn = by(/^Warn them: the tomb is a death trap/), pay = by(/^Pay them more than the noble does/);
    if (warn || pay) { const h = this.g.foresightHire(); return (pay && h && this.S.coin >= h.price ? pay : null) || warn || null; }
    if (/^Outside the Pavilion|^Hekkeran/.test(I.title)) return by(/^Ride out with them/) || null;
    return null;
  }
  sceneChoice(I) {
    const on = I.buttons.filter((b) => !b.off);
    const rule = this.rule(I);
    if (rule) return rule;
    const dg = (b) => b.el.querySelector('.tdg')?.className.match(/dg-(\w+)/)?.[1] || null;
    const fights = on.filter((b) => dg(b));
    if (!fights.length) return null;
    const good = fights.find((b) => ['trivial', 'easy', 'fair'].includes(dg(b)));
    if (good) return good;
    const calm = on.filter((b) => !dg(b));
    const away = /get away|run for|run away|flee|leave|slip away/i;
    return calm.find((b) => /watch|hide|approach|stay|wait|look|listen|keep|stand back/i.test(b.label) && !away.test(b.label))
      || calm.find((b) => /slip away/i.test(b.label)) || calm.find((b) => !away.test(b.label)) || calm[0] || on[on.length - 1];
  }
  left() { return missing(completion(this.S, this.d.compCtx())); }
}
