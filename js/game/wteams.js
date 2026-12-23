// Teams of the road in the world (the rules: sim/wteams.js). The made-up teams of the Ranked Ladder stand, walk, camp
// and fight monsters where their day puts them: in the borderlands' towns and wilds, at the Proving Ground, and in the
// foreign cities you can walk. Only those near you are drawn (a few teams at a time); the rest are where their day
// says, unseen. A team moves within its spot (as Frieren and Rimuru do round theirs) and is simply somewhere else when
// its next block of the day comes.
//
// Talk to them (who they are, what they are doing, what they are after, the ladder, gossip, a chat, a gift, their
// goods, hiring them; asking them to join you gets a no, always). They come up to you on their own now and then, once
// an hour at most while you are near: the evil to rob or kill you (a prompt: fight, run, or pay), the fond with a gift,
// the proud with a challenge, the traders with goods, and any decent team that likes you, when you are hurt, to patch
// you up. A team that trusts you comes to a fight beside you if it is near. Beat a team outside the arena and it is
// laid up for a day, and still comes back harder (the ladder's growth: POST /pg/world); lose and you are hurt and
// robbed by their temper. Beat an evil team with a price on its heads and the price is yours.
import * as W from '../sim/wteams.js';
import { genShell, houseTeam } from './pghouse.js';
import { kitUnits } from './coopaway.js';
import { modelForChar, modelForMonster } from './entities.js';
import { moveBody } from './physics.js';
import { playAction } from '../render/models.js';
import * as CH from '../rpg/character.js';
import * as CO from '../rpg/coach.js';
import { ITEMS } from '../data/items.js';
import { RACES } from '../data/races.js';
import { CLASSES } from '../data/classes.js';
import { RNG, hashStr, fmtCoins } from '../core/math.js';
import { dayOf, HOUR, DAY } from '../sim/time.js';

const SHOW = 110;   // teams drawn within this many paces of you
const MAX = 3;      // and at most this many at once
const NEAR = 22;    // near enough to come up to you
const HELP = 26;    // near enough to come to a fight of yours
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// the borderlands' wild places with no coach stop of their own: open ground on the forest's edge
const WILD = { forest: { x: 456, z: 380 }, forest2: { x: 537, z: 357 } };

export class WorldTeams {
  constructor(g) { this.g = g; this.shown = new Map(); this.spots = new Map(); this.tick = 0; this.mapKey = null; }
  get S() { return this.g.S; }
  // The region of the map you are on, if teams can be met in it: the borderlands, or a walkable city of theirs.
  region() {
    const g = this.g;
    if (!g.S || g.tomb) return null;
    if (!g.city) return g.S.abroad ? null : 'borderlands';
    return W.WT_REGIONS.includes(g.city.region) && !g.city.road && !g.city.estate ? g.city.region : null;
  }
  // How many ladder defeats a team has had (its growth), as the ladder last said.
  growth(id) { return this.g.pg?.st?.houses?.[id]?.g || 0; }
  lvl(id) { return Math.min(100, W.persona(id).lvl + ((this.growth(id) + 1) >> 1)); }
  hired() { const h = this.S?.wtHire; return h && h.left > 0 && this.S.t < h.until ? h : null; }

  // ---------------------------------------------------------------------------------------- where they stand
  anchor(region, area) {
    const M = this.g.world?.plan?.meta || {}, w = this.g.world;
    let p = null;
    if (region === 'borderlands') {
      if (area === 'erantel') p = M.market?.center;
      else if (area === 'proving') p = M.arena?.out;
      else if (CO.STOPS[area]) p = { x: CO.STOPS[area].x, z: CO.STOPS[area].z };
      else if (WILD[area]) p = WILD[area];
    } else if (area === 'market') p = M.market?.center;
    else if (area === 'arena') p = M.arena?.out || M.market?.center;
    else if (area === 'gate') p = M[region]?.arrival || M.market?.center;
    if (!p) return null;
    const y = p.y ?? w.surfaceY(p.x, p.z);
    return { x: p.x + 0.5, y, z: p.z + 0.5 };
  }
  // open, level ground round (x, z): 3 by 3 cells all standable and within a step of each other, not in water
  clear(x, z, y0) {
    const w = this.g.world, y = w.surfaceY(x, z, y0, 3, 6);
    if (y == null || Math.abs(y - y0) > 3) return null;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const yy = w.surfaceY(x + dx, z + dz, y, 1, 1);
      if (yy == null || Math.abs(yy - y) > 1 || w.isWater?.(Math.floor(x + dx), yy - 1, Math.floor(z + dz)) || w.isWater?.(Math.floor(x + dx), yy, Math.floor(z + dz))) return null;
    }
    return y;
  }
  // Where a team stands in an area: a few paces off its middle, in a direction of the team's own (so two teams in the
  // same place stand apart), on the first open ground that way.
  spot(id, region, area) {
    const key = `${region}:${area}:${id}`;
    if (this.spots.has(key)) return this.spots.get(key);
    const A = this.anchor(region, area);
    let out = null;
    if (A) {
      const h = hashStr(id + ':' + area) >>> 0, a0 = (h % 360) * Math.PI / 180, r0 = 6 + ((h >>> 9) % 5);
      for (let k = 0; k < 30 && !out; k++) {
        const a = a0 + k * 0.9, r = r0 + Math.floor(k / 8) * 3, x = A.x + Math.sin(a) * r, z = A.z + Math.cos(a) * r;
        const y = this.clear(x, z, A.y);
        if (y != null) out = { x: Math.floor(x) + 0.5, y, z: Math.floor(z) + 0.5, face: Math.atan2(A.x - x, A.z - z) };
      }
    }
    this.spots.set(key, out);
    return out;
  }

  // ---------------------------------------------------------------------------------------- each frame
  update(dt) {
    const g = this.g, S = g.S;
    if (!S || g.mode === 'title') return;
    const region = this.region(), key = region ? `${region}:${g.world?.plan ? g.world.X : 0}` : null;
    // (a load, a journey or a new map clears the world's models: game/entities.js clear)
    for (const [id, v] of this.shown) if (!g.entities.list.includes(v.ents[0])) { if (v.foe && g.entities.list.includes(v.foe)) g.entities.remove(v.foe); this.shown.delete(id); }
    if (key !== this.mapKey) { this.clearAll(); this.spots.clear(); this.mapKey = key; }
    if (!region || g.mode === 'battle') return;
    this.tick -= dt;
    if (this.tick > 0) return;
    this.tick = 1;
    const P = g.player.body.pos, hire = this.hired();
    const want = [];
    for (const id of W.WT_IDS) {
      if (hire?.id === id) continue; // out with you
      const Pe = W.persona(id), st = S.wt?.[id] || null, w = W.where(Pe, S.t, st);
      if (!w.seen || w.region !== region) continue;
      const sp = this.spot(id, region, w.area);
      if (!sp) continue;
      const d = Math.hypot(sp.x - P.x, sp.z - P.z);
      if (d < SHOW) want.push({ id, w, sp, d });
    }
    want.sort((a, b) => a.d - b.d);
    const keep = new Set(want.slice(0, MAX).map((x) => x.id));
    for (const [id, v] of [...this.shown]) {
      const now = want.find((x) => x.id === id);
      if (!keep.has(id) || !now || now.w.area !== v.w.area || now.w.act !== v.w.act) { if (!v.busy) this.despawn(id); }
    }
    for (const x of want.slice(0, MAX)) if (!this.shown.has(x.id)) this.spawn(x.id, x.w, x.sp);
    // one of them comes up to you (at most one roll an hour for each team near you)
    if (g.mode === 'explore' && !g.ui.modalOpen?.()) for (const x of want) if (x.d < NEAR && this.shown.has(x.id)) { if (this.approach(x.id, x.w)) break; }
  }
  clearAll() { for (const id of [...this.shown.keys()]) this.despawn(id); }
  spawn(id, w, sp) {
    const g = this.g, E = g.entities, Pe = W.persona(id), ents = [];
    const n = Pe.n, camp = w.act === 'camp' || w.act === 'mend';
    for (let i = 0; i < Pe.members.length; i++) {
      const m = Pe.members[i], c = genShell(n, i);
      const a = sp.face + Math.PI + (i - 1.5) * 0.9, r = camp ? 1.4 : 1.1;
      const x = sp.x + Math.sin(a) * r, z = sp.z + Math.cos(a) * r, y = g.world.surfaceY(x, z, sp.y, 2, 3) ?? sp.y;
      const e = E.makeEnt('scene', modelForChar(c), x, y, z, { yaw: Math.atan2(sp.x - x, sp.z - z), name: m.name, talkable: true, wteam: id, wi: i, home: { x, z }, speed: 1.3, update: (e, dt) => this.step(e, dt) });
      e.state = camp ? (w.act === 'mend' && i % 2 ? 'doze' : 'sit') : 'idle';
      e.wait = 2 + (hashStr(id + i) % 8);
      ents.push(e);
    }
    const v = { id, w, sp, ents, foe: null, foeT: 3, hits: 0, swing: 1 };
    this.shown.set(id, v);
  }
  despawn(id) {
    const v = this.shown.get(id);
    if (!v) return;
    for (const e of v.ents) this.g.entities.remove(e);
    if (v.foe) this.g.entities.remove(v.foe);
    this.shown.delete(id);
  }
  // One member: sitting at camp, milling about in town, or fighting the monster of the job they are on.
  step(e, dt) {
    const v = this.shown.get(e.wteam);
    if (!v || e.talking) { if (e.state === 'walk') e.state = 'idle'; return; }
    const act = v.w.act;
    if (act === 'camp' || act === 'mend') return;
    if (act === 'quest') { if (e.wi === 0) this.skirmish(v, dt); this.faceFoe(e, v); return; }
    // in town or at the arena: wander a few paces from where they stand, and back
    const b = e.body;
    if (e.goal) {
      const dx = e.goal.x - b.pos.x, dz = e.goal.z - b.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.4 || (e.goalT -= dt) < 0) { e.goal = null; e.state = 'idle'; e.wait = 4 + Math.random() * 9; e.yaw = Math.atan2(v.sp.x - b.pos.x, v.sp.z - b.pos.z); b.vel.x = b.vel.z = 0; }
      else { moveBody(this.g.world, b, { x: (dx / d) * e.speed, z: (dz / d) * e.speed }, dt, {}); e.yaw = Math.atan2(dx, dz); e.state = 'walk'; }
      return;
    }
    if ((e.wait -= dt) > 0) return;
    const a = Math.random() * Math.PI * 2, r = 1 + Math.random() * 3.2, x = v.sp.x + Math.sin(a) * r, z = v.sp.z + Math.cos(a) * r;
    if (this.g.world.surfaceY(x, z, b.pos.y, 1, 1) != null) { e.goal = { x, z }; e.goalT = 8; }
    else e.wait = 2;
  }
  faceFoe(e, v) {
    const f = v.foe;
    if (f && f.state !== 'dead') e.yaw = Math.atan2(f.body.pos.x - e.body.pos.x, f.body.pos.z - e.body.pos.z);
    if (e.state === 'walk') e.state = 'idle';
  }
  // The job in the wilds: a monster of the place (sim/wteams.js wildFoes) in front of them, worn down blow by blow;
  // when it falls another comes out of the trees a little later.
  skirmish(v, dt) {
    const g = this.g;
    if (!v.foe) {
      if ((v.foeT -= dt) > 0) return;
      const r = new RNG(hashStr(`${v.id}:${g.S.t | 0}`)), mid = W.wildFoes(v.w.area, W.persona(v.id).lvl, r)[0];
      const a = v.sp.face, x = v.sp.x + Math.sin(a) * 2.6, z = v.sp.z + Math.cos(a) * 2.6, y = g.world.surfaceY(x, z, v.sp.y, 2, 3) ?? v.sp.y;
      try { v.foe = g.entities.makeEnt('scene', modelForMonster(mid), x, y, z, { yaw: a + Math.PI, name: mid, scenery: true, update: () => {} }); } catch (err) { console.warn('wteams foe', mid, err); v.foeT = 30; return; }
      v.hits = 6 + r.int(0, 5); v.swing = 1;
      return;
    }
    const f = v.foe;
    if (f.state === 'dead') { if ((v.foeT -= dt) < 0) { g.entities.remove(f); v.foe = null; v.foeT = 6 + Math.random() * 6; } return; }
    if ((v.swing -= dt) > 0) return;
    v.swing = 0.9 + Math.random() * 1.4;
    if (Math.random() < 0.25) { playAction(f.model, 'attack', 0.7); const t = v.ents[Math.floor(Math.random() * v.ents.length)]; if (t) playAction(t.model, 'stagger', 0.45); return; }
    const who = v.ents[Math.floor(Math.random() * v.ents.length)];
    if (who) playAction(who.model, 'attack', 0.6);
    playAction(f.model, 'stagger', 0.4);
    if (--v.hits <= 0) { f.state = 'dead'; v.foeT = 6; }
  }
  label(e) { const Pe = W.persona(e.wteam); return `Talk to ${e.name} (${Pe.name})`; }
  // the team near you (its middle), or null
  near(id) {
    const v = this.shown.get(id);
    if (!v) return null;
    const P = this.g.player.body.pos;
    return Math.hypot(v.sp.x - P.x, v.sp.z - P.z);
  }
  you() {
    const S = this.S, p = S.player;
    return { lvl: CH.totalLevel(p), t: S.t, karma: p.karma || 0, coin: S.coin, dex: CH.derived(p).attrs?.dex ?? p.attrs?.dex ?? 10, riding: !!this.g.riding, name: p.name.split(' ')[0] };
  }

  // ---------------------------------------------------------------------------------------- they come to you
  approach(id, w) {
    const S = this.S, st = W.stateOf(S, id), Pe = W.persona(id);
    if ((st.nextRoll || 0) > S.t) return false;
    st.nextRoll = S.t + HOUR;
    const y = this.you(), quest = this.partyChars().some((c) => c.hp < CH.derived(c).maxHp * 0.6);
    const what = W.approach(Pe, st, { lvl: y.lvl, coin: S.coin, town: w.act !== 'quest', quest, t: S.t });
    if (!what) return false;
    st.lastApproach = S.t;
    const L = W.first(W.leader(Pe).name), g = this.g;
    if (what === 'attack') { this.attackPrompt(id); return true; }
    if (what === 'greet') { st.met = true; g.ui.toast(W.greeting(Pe, st, S.t, y.name), 5000); return true; }
    if (what === 'gift') {
      const gift = W.giftFor(Pe, S.t);
      if (!gift.id) return false;
      CH.invAdd(S.inv, gift.id, gift.n); st.met = true;
      g.journal(`${L} of ${Pe.name} presses ${gift.n > 1 ? gift.n + ' ' : 'a '}${ITEMS[gift.id].name}${gift.n > 1 ? 's' : ''} into your hands. "For the road. Don't argue."`, true);
      return true;
    }
    if (what === 'help') {
      let healed = 0;
      for (const c of this.partyChars()) { const mx = CH.derived(c).maxHp; if (c.hp < mx) { const add = Math.round((mx - c.hp) * 0.5); c.hp += add; healed += add; } }
      if (!healed) return false;
      W.addTrust(st, 1); st.met = true;
      const heal = Pe.members.find((m) => m.role === 'heal') || W.leader(Pe);
      g.journal(`${Pe.name} see the state of you. ${W.first(heal.name)} patches up your party where you stand (${healed} HP between you), and won't take a coin for it.`, true);
      return true;
    }
    if (what === 'challenge') {
      g.ui.choice(`${L} of ${Pe.name} (level ${this.lvl(id)}) blocks your way, grinning. "You look like you can hold a blade. A friendly bout? First to yield, no hard feelings."`, [
        { label: 'Accept the bout (no one is hurt)', fn: () => this.fight(id, 'spar'), threat: this.threatOf(id) },
        { label: 'Decline', fn: () => { g.ui.toast(`${L} shrugs. "Another time, then."`); } },
      ]);
      return true;
    }
    if (what === 'trade') { g.ui.toast(`${L} of ${Pe.name} waves you over: they have goods to sell. Talk to them to trade.`, 5000); return true; }
    return false;
  }
  attackPrompt(id) {
    const g = this.g, S = this.S, Pe = W.persona(id), st = W.stateOf(S, id), L = W.first(W.leader(Pe).name), y = this.you();
    const odds = Math.round(W.runOdds({ ...Pe, lvl: this.lvl(id) }, y) * 100);
    const line = Pe.temper === 'cutthroat' ? `"Your purse, or your life. We're not fussy which."` : Pe.temper === 'bloodthirsty' ? '"Hold still. This won\'t take long."' : `"You. We've a score to settle."`;
    const opts = [
      { label: 'Fight', fn: () => this.fight(id, 'they'), threat: this.threatOf(id) },
      { label: `Try to run away (${odds}%)`, fn: () => {
        if (Math.random() * 100 < odds) { st.nextRoll = S.t + 6 * HOUR; g.journal(`You break away from ${Pe.name} and lose them${g.riding ? ' at a gallop' : ''}.`, true); }
        else { g.journal(`${Pe.name} cut you off before you get clear.`, true); this.fight(id, 'they', true); }
      } },
    ];
    if (Pe.temper === 'cutthroat' && S.coin > 0) {
      const pay = Math.max(1, Math.floor(S.coin * 0.25));
      opts.push({ label: `Pay them off (${fmtCoins(pay)})`, fn: () => { S.coin -= pay; st.nextRoll = S.t + 12 * HOUR; g.journal(`You hand ${fmtCoins(pay)} to ${Pe.name}. ${L} weighs it and waves you on.`, true); } });
    }
    st.met = true;
    g.ui.choice(`${Pe.name} (level ${this.lvl(id)}, ${W.TEMPERS[Pe.temper].name.toLowerCase()}) spread out across your path. ${L}: ${line}`, opts);
  }
  threatOf(id) { try { return this.g.threat(this.units(id, 'enemy')); } catch { return null; } }

  // ---------------------------------------------------------------------------------------- talking to them
  talk(e) {
    const g = this.g, S = this.S, id = e.wteam, Pe = W.persona(id), st = W.stateOf(S, id);
    for (const x of this.shown.get(id)?.ents || []) x.talking = true;
    g.talkingEnt = { set talking(v) { for (const x of this.ents) x.talking = v; }, ents: this.shown.get(id)?.ents || [] };
    const first = !st.met;
    st.met = true;
    g.ui.openDialogue(this.node(id, first ? `${W.greeting(Pe, st, S.t, this.you().name)}\n\nYou have not met ${Pe.name} before: a team of ${Pe.members.length}, level ${this.lvl(id)}.` : W.greeting(Pe, st, S.t, this.you().name)));
  }
  node(id, text) {
    const g = this.g, S = this.S, Pe = W.persona(id), st = W.stateOf(S, id), L = W.first(W.leader(Pe).name), d = dayOf(S.t);
    const back = (t) => () => this.node(id, t);
    const w = W.where(Pe, S.t, st), laid = st.laid != null && d < st.laid, hire = this.hired();
    const opts = [
      { label: '"Who are you lot?"', fn: back(W.aboutText(Pe)) },
      { label: '"What are you up to?"', fn: back(`${L}: "${cap(W.doingText(Pe, w))}. ${w.act === 'quest' ? 'Good coin in it, if we live.' : w.act === 'arena' ? 'Got to keep sharp.' : w.act === 'camp' ? 'Even we sleep.' : 'A team needs supplies.'}" ${W.quirkLine(Pe, S.t)}`) },
      { label: '"What are you after, in the end?"', fn: back(this.ambitionText(id)) },
      { label: '"How goes the ladder?"', fn: back(this.ladderText(id)) },
      { label: '"Heard anything?"', fn: () => this.node(id, W.gossip(Pe, S.t, this.g.pg?.st?.houses || null)) },
    ];
    if (st.chatDay !== d) opts.push({ label: 'Sit and talk a while', fn: () => { st.chatDay = d; if (!W.isEvil(Pe)) W.addTrust(st, 2); return this.node(id, `You trade stories for a while. ${W.quirkLine(Pe, S.t + 7 * HOUR)}${W.isEvil(Pe) ? '' : `\n\n(${Pe.name} warm to you a little: ${W.trustTier(st.trust)}.)`}`); } });
    opts.push({ label: 'Give them something…', fn: () => this.giveNode(id) });
    if (!laid) opts.push({ label: 'See what they have to sell', fn: () => this.tradeNode(id) });
    if (hire?.id !== id) opts.push({ label: 'Ask to hire them', fn: () => this.hireNode(id) });
    opts.push({ label: 'Ask them to join you', fn: back(W.joinRefusal(Pe)) });
    if (!laid && !W.isEvil(Pe)) opts.push({ label: 'Challenge them to a friendly bout', threat: this.threatOf(id), fn: () => { this.endTalk(); this.fight(id, 'spar'); return null; } });
    if (!laid) opts.push({ label: 'Draw on them', threat: this.threatOf(id), fn: () => this.drawNode(id) });
    opts.push({ label: 'Leave', fn: () => { this.endTalk(); return null; } });
    return { who: `${Pe.name}`, sub: `Level ${this.lvl(id)} · ${W.TEMPERS[Pe.temper].name} · ${W.MOODS[W.mood(Pe, st, S.t)]} · ${W.trustTier(st.trust || 0)} (${st.trust || 0})`, text, opts };
  }
  endTalk() { const t = this.g.talkingEnt; if (t?.ents) { t.talking = false; this.g.talkingEnt = null; } }
  ambitionText(id) {
    const Pe = W.persona(id), d = dayOf(this.S.t), h = W.holdingDetail(Pe, d);
    let s = W.ambitionText(Pe, d);
    if (h) s += `\n\nSo far: ${h.built.join(', ')}.`;
    return s;
  }
  ladderText(id) {
    const Pe = W.persona(id), H = this.g.pg?.st?.houses?.[id], L = W.first(W.leader(Pe).name);
    if (!H) return `${L}: "The ladder? We're on it, same as everyone. Ask at any arena's Ranked Ladder how we stand."`;
    return `${L}: "${H.w} won and ${H.l} lost${H.g ? `. Every beating we took made us harder (${H.g} so far)` : ''}. Rating ${Math.round(H.r)}." (They are level ${this.lvl(id)} now.)`;
  }
  giveNode(id) {
    const S = this.S, Pe = W.persona(id), st = W.stateOf(S, id), d = dayOf(S.t), L = W.first(W.leader(Pe).name);
    const have = S.inv.filter((x) => ITEMS[x.id] && ITEMS[x.id].type !== 'quest' && !ITEMS[x.id].unique).slice(0, 14);
    const opts = have.map((x) => ({
      label: `${ITEMS[x.id].name}${x.n > 1 ? ` (you have ${x.n})` : ''}${Pe.likes.includes(W.likeOf(x.id)) ? ' · they like these' : ''}`,
      fn: () => {
        if (st.giftDay === d) return this.node(id, `${L}: "You've given us plenty today. Keep the rest."`);
        CH.invRemove(S.inv, x.id, 1); st.giftDay = d;
        const n = W.isEvil(Pe) ? 1 : W.giftTrust(Pe, x.id);
        W.addTrust(st, n);
        if (n >= 6) W.feel(st, 'grateful', S.t, 24);
        return this.node(id, `${L} takes the ${ITEMS[x.id].name}. ${n >= 6 ? '"Now that is a gift. We won\'t forget it."' : n >= 3 ? '"Kind of you."' : '"Thanks, I suppose."'} (${W.trustTier(st.trust)}: ${st.trust})`);
      },
    }));
    opts.push({ label: 'Back', fn: () => this.node(id, `${L} waits.`) });
    return { who: Pe.name, sub: `They like ${Pe.likes.map((k) => W.LIKES[k]).join(' and ')}. A gift a day moves them.`, text: 'What will you give them?', opts };
  }
  tradeNode(id) {
    const S = this.S, Pe = W.persona(id), st = W.stateOf(S, id), L = W.first(W.leader(Pe).name);
    st.bought ||= {};
    const day = dayOf(S.t), stock = W.stockOf(Pe, S.t).filter((x) => (st.bought[`${day}:${x.id}`] || 0) < x.n);
    const opts = stock.map((x) => ({
      label: `${ITEMS[x.id].name} · ${fmtCoins(x.price)} (${x.n - (st.bought[`${day}:${x.id}`] || 0)} left)`,
      off: S.coin < x.price,
      fn: () => {
        if (S.coin < x.price) return this.tradeNode(id);
        S.coin -= x.price; CH.invAdd(S.inv, x.id, 1);
        for (const k of Object.keys(st.bought)) if (!k.startsWith(day + ':')) delete st.bought[k];
        st.bought[`${day}:${x.id}`] = (st.bought[`${day}:${x.id}`] || 0) + 1;
        this.g.sfx?.('coin');
        return this.tradeNode(id);
      },
    }));
    opts.push({ label: 'Back', fn: () => this.node(id, `${L} puts the goods away.`) });
    return { who: Pe.name, sub: `Your purse: ${fmtCoins(S.coin)}`, text: stock.length ? `${L}: "${Pe.temper === 'cutthroat' ? 'Don\'t ask where it came from.' : Pe.temper === 'mercenary' ? 'Prices are prices.' : 'Fair prices, for a friend.'}"` : `${L}: "Sold out. Come back tomorrow."`, opts };
  }
  hireNode(id) {
    const S = this.S, Pe = W.persona(id), st = W.stateOf(S, id), L = W.first(W.leader(Pe).name), y = this.you();
    const T = W.hireTerms(Pe, st, y), cur = this.hired();
    if (!T.ok) return this.node(id, T.why);
    if (cur) return this.node(id, `${L}: "You've already got ${W.persona(cur.id).name} on your coin. One team at a time, friend."`);
    const two = this.pair(id).map((m) => W.first(m.name)).join(' and ');
    const take = (n, cost) => () => {
      if (S.coin < cost) return this.hireNode(id);
      S.coin -= cost;
      S.wtHire = { id, n, left: T.battles, until: S.t + W.HIRE_DAYS * DAY };
      W.addTrust(st, 2);
      this.despawn(id);
      this.g.journal(`You hired ${n === 4 ? Pe.name : `${two} of ${Pe.name}`} for ${T.battles} battles (or ${W.HIRE_DAYS} days), for ${fmtCoins(cost)}. They travel with you (they are not drawn on the road) and come to every fight of yours (not in the Tomb).`, true);
      this.endTalk();
      return null;
    };
    return { who: Pe.name, sub: `Your purse: ${fmtCoins(S.coin)}`, text: `${L}: "${T.battles} fights, or ${W.HIRE_DAYS} days, whichever's first. ${fmtCoins(T.per)} a fight for two of us, near enough twice that for all four."`, opts: [
      { label: `Hire ${two} (${fmtCoins(T.two)})`, off: S.coin < T.two, fn: take(2, T.two) },
      { label: `Hire all four (${fmtCoins(T.four)})`, off: S.coin < T.four, fn: take(4, T.four) },
      { label: 'Not now', fn: () => this.node(id, `${L}: "Offer stands."`) },
    ] };
  }
  // the two of a team that go with you when you hire two: its front and its healer (or its first two)
  pair(id) {
    const Pe = W.persona(id), front = Pe.members.findIndex((m) => m.role === 'front'), heal = Pe.members.findIndex((m) => m.role === 'heal');
    const ix = [front >= 0 ? front : 0, heal >= 0 && heal !== front ? heal : front === 0 ? 1 : 0];
    return ix.map((i) => Pe.members[i]);
  }
  drawNode(id) {
    const Pe = W.persona(id), L = W.first(W.leader(Pe).name);
    return { who: Pe.name, sub: W.isEvil(Pe) ? 'Beating them is good work: the roads are safer for it.' : 'Attacking a decent team costs you karma, and their trust.', text: `${L}'s eyes narrow as your hand goes to your weapon. "Think hard about this."`, opts: [
      { label: 'Attack them', threat: this.threatOf(id), fn: () => { this.endTalk(); this.fight(id, 'you'); return null; } },
      { label: 'Let it go', fn: () => this.node(id, `${L} relaxes, a little.`) },
    ] };
  }

  // ---------------------------------------------------------------------------------------- fights
  // The team as battle units: its full build at its growth on the ladder (game/pghouse.js houseTeam), tied to where
  // its members stand. side 'ally' for a team that fights beside you; n: how many (the two you hired).
  units(id, side, n = 4) {
    const T = houseTeam(id, this.S, this.growth(id));
    let chars = T.chars;
    if (n === 2) { const want = new Set(this.pair(id).map((m) => m.id)); chars = chars.filter((c) => want.has(c.id)); if (chars.length < 2) chars = T.chars.slice(0, 2); }
    const us = kitUnits(this.g, { chars }, 'wt~' + id, side, this.g.battleCtx());
    const v = this.shown.get(id);
    us.forEach((u, i) => { u.noLoot = true; u.wteam = id; const e = v?.ents[i]; if (e && side === 'enemy') { u.ent = e; u.wp = e.body.pos; } });
    return us;
  }
  // how: 'they' (they set on you), 'you' (you set on them), 'spar' (a friendly bout). caught: you tried to run.
  fight(id, how, caught = false) {
    const g = this.g, Pe = W.persona(id), spar = how === 'spar';
    const v = this.shown.get(id);
    if (v) v.busy = true;
    const b = g.startBattle({
      enemies: this.units(id, 'enemy'), title: spar ? `A friendly bout with ${Pe.name}` : Pe.name, canFlee: !spar,
      surprise: caught ? 'enemy' : null, from: v ? { x: v.sp.x, z: v.sp.z } : null,
      meta: { wteam: id, how, lethal: false, take: W.takeFor(Pe, how), ...(spar ? { spar: true, unhurt: true } : {}) },
      onEnd: (res) => this.ended(id, how, res),
    });
    if (!b && v) v.busy = false;
  }
  ended(id, how, res) {
    const g = this.g, S = this.S, Pe = W.persona(id), st = W.stateOf(S, id), L = W.first(W.leader(Pe).name);
    const v = this.shown.get(id);
    if (v) v.busy = false;
    const won = res.state === 'victory';
    if (res.state === 'fled') { st.nextRoll = S.t + 3 * HOUR; return; }
    W.afterFight(Pe, st, won, how, S.t);
    if (!won) return; // (lost: Game.defeat says what they took and how badly you are hurt: lost below)
    const k = W.karmaFor(Pe, how, won);
    if (k) CH.addKarma(S.player, k);
    if (how === 'spar') { g.journal(`${Pe.name} yield. ${L} laughs and clasps your arm. "Fairly won!"`, true); return; }
    // laid up a day in town; and their defeat counts on the ladder: they come back harder (server/worker.js /pg/world)
    this.despawn(id);
    let pay = 0;
    if (W.isEvil(Pe)) {
      const b = W.bounty(Pe, st, dayOf(S.t));
      if (b) { pay += b; st.claimed = dayOf(S.t); g.journal(`The price on ${Pe.name}'s heads is yours: ${fmtCoins(b)}, paid by the guild on your word and their battered faces.`, true); }
      const purse = this.purse(id);
      pay += purse;
      if (purse) g.journal(`They had ${fmtCoins(purse)} on them that was never theirs.`, true);
    }
    if (pay) S.coin += pay;
    g.journal(how === 'you' && !W.isEvil(Pe) ? `${Pe.name} are beaten. They limp off to mend, and they won't forget who did it.` : `${Pe.name} are beaten. They limp off to mend for a day.`, true);
    this.worldWin(id);
  }
  purse(id) { const Pe = W.persona(id); return Math.round((Pe.lvl * Pe.lvl * 6 + 200) * (Pe.temper === 'cutthroat' ? 1.5 : 1)); }
  // tell the ladder they were beaten in the world (once in six hours a player can count for a team: the server's rule);
  // when it can't be reached now, it is told later (hourly)
  async worldWin(id) {
    const S = this.S, pg = this.g.pg;
    if (!pg || pg.why()) { (S.wtOwe ||= {})[id] = (S.wtOwe[id] || 0) + 1; return; }
    try { const r = await pg.req('POST', '/pg/world', { id }); if (r?.ok && pg.st?.houses?.[id]) Object.assign(pg.st.houses[id], { g: r.g, lvl: r.lvl }); }
    catch { (S.wtOwe ||= {})[id] = (S.wtOwe[id] || 0) + 1; }
  }
  // Beaten by a team in the world (Game.defeat): hurt, and robbed as their temper has it; a bout leaves no wound.
  lost(battle) {
    const g = this.g, S = this.S, id = battle.meta.wteam, Pe = W.persona(id), L = W.first(W.leader(Pe).name), how = battle.meta.how;
    if (how === 'spar') {
      for (const c of g.partyChars()) c.hp = Math.max(1, Math.round(CH.derived(c).maxHp * 0.25));
      g.journal(`You yield. ${L} helps you up. "Good bout. Buy us a drink sometime."`, true);
      return;
    }
    const took = Math.floor(S.coin * (battle.meta.take || 0));
    S.coin -= took;
    for (const c of g.partyChars()) { c.hp = Math.max(1, Math.round(CH.derived(c).maxHp * 0.15)); c.injured = Math.max(c.injured || 0, 2); }
    g.advanceTime?.(2 * HOUR);
    const says = Pe.temper === 'bloodthirsty' ? 'They leave you for dead, laughing.' : Pe.temper === 'cutthroat' ? 'They go through your pockets and leave you in the dirt.' : `${L}: "That settles it." They leave you where you fell.`;
    g.journal(`${Pe.name} beat you. ${says}${took ? ` They took ${fmtCoins(took)}.` : ''} You come to a couple of hours later, hurt.`, true);
  }
  // A fight that ended: the hired team's battles count down (whatever the fight; a fight they did not live through
  // ends the contract, and the rest of the fee is theirs).
  afterBattle(battle) {
    const S = this.S, h = this.hired();
    if (!h) return;
    const ours = battle.units.filter((u) => u.side === 'ally' && u.wteam === h.id && u.hiredTeam);
    if (!ours.length) return;
    h.left--;
    const Pe = W.persona(h.id);
    if (!battle.meta?.arena && ours.every((u) => !u.alive)) { h.left = 0; this.g.journal(`${Pe.name} went down in the fight. They drag themselves off to mend, and the contract is over.`, true); W.stateOf(S, h.id).laid = dayOf(S.t) + 1; }
    else if (h.left <= 0) { this.g.journal(`That was the last fight you paid ${Pe.name} for. They wish you luck and go their own way.`, true); W.addTrust(W.stateOf(S, h.id), 3); }
    if (h.left <= 0) S.wtHire = null;
  }
  // Those who fight beside you (Game.battleAllies): the team you hired, and a team near you that likes you (in a
  // fight with monsters or robbers, not with another of these teams, and not in the Tomb).
  allies(enemies) {
    const S = this.S, out = [], h = this.hired();
    if (!S || this.g.tomb) return out;
    if (h) for (const u of this.units(h.id, 'ally', h.n)) { u.hiredTeam = true; u.hired = true; out.push(u); }
    if (enemies && !enemies.some((u) => u.wteam) && this.region()) {
      for (const [id] of this.shown) {
        if (h?.id === id) continue;
        const Pe = W.persona(id), st = S.wt?.[id], d = this.near(id);
        if (!st || W.isEvil(Pe) || (st.trust || 0) < 10 || d == null || d > HELP || (st.laid != null && dayOf(S.t) < st.laid)) continue;
        for (const u of this.units(id, 'ally')) { u.helpTeam = true; out.push(u); }
        break;
      }
    }
    return out;
  }

  // ---------------------------------------------------------------------------------------- each hour
  hourly() {
    const S = this.S, g = this.g;
    if (!S) return;
    const h = S.wtHire;
    if (h && (h.left <= 0 || S.t >= h.until)) { if (h.left > 0) g.journal(`${W.persona(h.id).name}'s ${W.HIRE_DAYS} days are up. They go back to their own road.`, true); S.wtHire = null; }
    // the evil teams' doings, told as rumours (once a day each: the day before's), and a price put on them
    const d = dayOf(S.t);
    if (S.wtNews !== d) {
      S.wtNews = d;
      for (const id of W.WT_IDS) {
        const Pe = W.persona(id);
        if (!W.isEvil(Pe)) { if (Pe.doneDay === d) g.rumor?.(`wt_hold_${id}`, `${Pe.name} have got what they were after: ${W.AMBITIONS[Pe.ambition].holding(Pe)}.`, 'erantel'); continue; }
        const c = W.crimeOn(Pe, d - 1);
        if (c) g.rumor?.(`wt_${id}_${d - 1}`, W.crimeRumor(Pe, d - 1, c), 'erantel');
        const st = S.wt?.[id] || null, b = W.bounty(Pe, st, d);
        if (b && (st?.posted || 0) < b) { W.stateOf(S, id).posted = b; g.journal(`The guild has put a price on ${Pe.name}: ${fmtCoins(b)} to whoever beats them.`); }
      }
    }
    // the ladder told what it missed
    if (S.wtOwe && g.pg && !g.pg.why()) for (const id of Object.keys(S.wtOwe)) {
      S.wtOwe[id]--; if (S.wtOwe[id] <= 0) delete S.wtOwe[id];
      g.pg.req('POST', '/pg/world', { id }).catch(() => {});
      break;
    }
  }
  partyChars() { return this.g.partyChars(); }

  // ---------------------------------------------------------------------------------------- the People tab
  peopleHtml() {
    const S = this.S, d = dayOf(S.t), met = W.WT_IDS.filter((id) => S.wt?.[id]?.met), h = this.hired();
    const rows = met.map((id) => {
      const Pe = W.persona(id), st = S.wt[id], w = W.where(Pe, S.t, st), hold = W.holdingDetail(Pe, d), b = W.isEvil(Pe) ? W.bounty(Pe, st, d) : 0;
      return `<div class="pcard"><b>${esc(Pe.name)}</b> <small>level ${this.lvl(id)} · ${esc(W.TEMPERS[Pe.temper].name)} · ${esc(W.trustTier(st.trust || 0))} (${st.trust || 0})${h?.id === id ? ' · <b>hired</b>' : ''}</small>
        <p>${Pe.members.map((m) => `${esc(m.name)} <small>(${esc(RACES[m.race]?.name || m.race)} ${esc(CLASSES[m.cls]?.name || m.cls)})</small>`).join(', ')}</p>
        <p class="muted">${h?.id === id ? 'With you' : cap(esc(W.doingText(Pe, w)))}. After ${esc(W.AMBITIONS[Pe.ambition].name)}${hold ? `: they have ${esc(hold.what)} (${esc(hold.built.join(', '))})` : ''}.${st.beaten || st.lost ? ` You have beaten them ${st.beaten || 0}, they you ${st.lost || 0}.` : ''}${b ? ` <span class="warn">Wanted: ${esc(fmtCoins(b))}, paid to whoever beats them.</span>` : ''}</p></div>`;
    }).join('');
    return `<h3>Teams of the road (${met.length} of ${W.WT_IDS.length} met)</h3>${rows || '<p class="muted">You have not met any of the teams on the roads yet. They are about in the borderlands\' towns and wilds, at the Proving Ground, and in the cities.</p>'}`;
  }
}
