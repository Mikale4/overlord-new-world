// Fighting other players in a co-op world (docs/ONLINE.md, Fighting players). Always on, everywhere: walk up to a
// player, press Use, Attack them. Their game answers with what they fight with (their character, the companions with
// them, their bag), yours builds the fight with them as the other side, and from then on it is a fight between
// players like any fight together (game/coopbattle.js): the same battle on both games, each player moving their own,
// the attacker's game putting the orders in sequence. The one attacked sees their side as the near side.
//
// How it ends:
//   - in a town (a settlement of the borderlands, or a city you walk), the loser is knocked out and comes to at the
//     nearest inn, hurt, with nothing else lost;
//   - anywhere else the loser dies (game/coopdeath.js): down where they fell until they choose to wake at a temple, half their coin in a pouch, and the winner
//     gets the one try at a piece of their gear;
//   - running from it ends it for both.
// The law: an attack on a player in a town is assault (game.js crime: the guards' senses, a bounty, karma), unless
// they attacked you first. Killing a player who did not attack you first, outside a town, is murder (karma, and a
// bounty if anyone saw). Defending yourself costs nothing. Attacking someone whose wanted poster you hold is no crime,
// and beating them brings them in (game/coopwanted.js).
import * as CH from '../rpg/character.js';
import { esc } from '../ui/dom.js';

export const ASK_MS = 8000; // how long to wait for the other game to answer an attack
export const STRUCK_MS = 30 * 60 * 1000; // how long someone who attacked you counts as having struck first (real time)

// Is attacking `key` at time `now` self-defence? struck: S.coopStruck (who attacked you, when).
export const selfDefence = (struck, key, now) => !!struck && now - (struck[key] || -Infinity) < STRUCK_MS;
// What losing costs (the loser's game): 'ko' in a town, 'death' elsewhere.
export const lossOf = (town) => (town ? 'ko' : 'death');
// The fight as the loser's/winner's game reads it: which side its player was on, and whether they won.
export function pvpOutcome(meta, me, state) {
  const def = meta?.pvpDef === me, atk = meta?.pvpAtk === me;
  if (!def && !atk) return null;
  const mineWon = def ? state === 'defeat' : state === 'victory';
  const mineLost = def ? state === 'victory' : state === 'defeat';
  return { role: def ? 'def' : 'atk', won: mineWon, lost: mineLost, other: def ? meta.pvpAtk : meta.pvpDef, town: !!meta.pvpTown };
}

// Skip in a fight between players (the owner: "pressing the skip button should prompt both players with a choice. if
// both players agree to skip then it happens. both players can skip as early as round 1. ... to prevent prompt
// spamming, the prompt only appears the first time. if players deny to skip, but then hit the skip button again,
// instead of a prompt, the skip button will now pulsate, alerting both players visually that it has been pressed
// again"). The first press asks the other player; after that a press makes the button pulse on both screens for
// SKIP_PULSE_MS, and pressing it while the other player's press still pulses is the second yes: the fight skips.
export const SKIP_ASK_MS = 20000; // how long the other player has to answer the one prompt (unanswered is a no)
export const SKIP_PULSE_MS = 15000; // how long a press after the prompt pulses, and stands as a yes
export const newVote = (bid) => ({ bid, asked: false, waiting: 0, mine: 0, theirs: 0, done: false });
// You press Skip: 'ask' (the prompt goes to the other player), 'wait' (still waiting on their answer), 'go' (they
// pressed it too, just now: you both agree) or 'ping' (a press after the prompt: the button pulses on both screens).
export function skipPress(v, now) {
  if (v.done) return 'done';
  if (v.waiting && now - v.waiting < SKIP_ASK_MS + 4000) return 'wait';
  v.waiting = 0;
  if (v.theirs && now - v.theirs < SKIP_PULSE_MS) return 'go';
  if (!v.asked) { v.asked = true; v.waiting = now; return 'ask'; }
  v.mine = now;
  return 'ping';
}
// The other player pressed it: their first press ('ask': 'prompt' you, or 'go' if you had asked too at the same
// time), or a later one ('ping': 'pulse', or 'go' if your own press still stands).
export function skipHeard(v, a, now) {
  if (v.done) return 'done';
  if (a === 'ask') {
    if (v.waiting && now - v.waiting < SKIP_ASK_MS + 4000) return 'go';
    v.asked = true;
    return 'prompt';
  }
  v.theirs = now;
  return v.mine && now - v.mine < SKIP_PULSE_MS ? 'go' : 'pulse';
}
// Is the Skip button pulsing (a press after the prompt, either player's, still standing)?
export const skipPulsing = (v, now) => !!v && !v.done && [v.mine, v.theirs].some((t) => t && now - t < SKIP_PULSE_MS);

export class CoopPvp {
  constructor(g, C) {
    this.g = g; this.C = C;
    this.asking = null; // { key, at } while your attack waits on their game
    C.on('v.atk', (from, m) => this.gotAttack(from, m));
    C.on('v.kit', (from, m) => this.gotKit(from, m));
    C.on('v.no', (from, m) => { if (this.asking?.key === from) this.asking = null; this.g.ui.toast?.(String(m.why || 'Not now.').slice(0, 140), 4000); });
    C.on('v.sk', (from, m) => this.gotSkip(from, m));
    (C.menu ||= []).push((key, R) => this.menu(key, R));
  }
  get S() { return this.g.S; }
  // Are you in a town now (for what losing a fight with a player costs)?
  inTown() {
    const g = this.g;
    if (g.city) return !g.city.estate && !g.city.road;
    return !!g.placeAt?.();
  }
  // Why you cannot attack `key` now, or null.
  problem(key, R) {
    const g = this.g, a = R?.av;
    if (!a) return 'They are not here.';
    if (this.S.coopDown || g.mode !== 'explore' && g.mode !== 'menu') return 'Not now.';
    if (a.dn) return 'They are down already.';
    if (a.mode === 'battle') return 'They are in a fight.';
    if (a.m !== this.C.mapId()) return 'They are not here.';
    if (this.C.party.inParty(key)) return 'They are in your party. Leave it, or let them go, first.';
    if (this.asking && performance.now() - this.asking.at < ASK_MS) return 'You are already going for someone.';
    return null;
  }
  menu(key, R) {
    if (this.problem(key, R)) return [];
    const name = R.name;
    return [{ label: `Attack ${name}`, danger: true, fn: () => this.confirm(key) }];
  }
  confirm(key) {
    const g = this.g, R = this.C.person(key), name = R?.name || 'them';
    const town = this.inTown(), first = selfDefence(this.S.coopStruck, key, Date.now()), hunt = this.C.wanted?.hunting(key);
    const law = first ? `${name} attacked you first: whatever happens, it is self-defence.`
      : hunt ? `You hold ${name}'s wanted poster. ${town ? 'In a town whoever loses is knocked out, not killed' : 'Out here whoever loses dies (down where they fell; half their coin spills; the winner gets one try at their gear)'}; beat ${name} and you bring them in, the town pays you, and it is no crime.`
      : town ? `This is a town: whoever loses is knocked out, not killed, and attacking ${name} here is assault, a crime the guards punish if they see it.`
        : `Out here whoever loses dies (down where they fell; half their coin spills; the winner gets one try at their gear). Killing ${name} when they did not attack you first is murder.`;
    g.ui.choice?.(`Attack ${name}? ${law}`, [
      { label: `Attack ${name}`, fn: () => { const why = this.attack(key); g.ui.toast(why || `You go for ${name}…`, 3000); } },
      { label: 'Leave them be', fn: () => {} },
    ]);
  }
  attack(key) {
    const R = this.C.person(key), why = this.problem(key, R);
    if (why) return why;
    this.asking = { key, at: performance.now() };
    if (!this.C.send(key, { k: 'v.atk', town: this.inTown() })) { this.asking = null; return 'They are not in the world any more.'; }
    return null;
  }
  // (the one attacked) you cannot say no; your game sends what you fight with, and you are in it when it starts
  gotAttack(from, m) {
    const g = this.g, S = this.S;
    const free = S && !S.coopDown && !S.dead && ['explore', 'menu', 'dialogue'].includes(g.mode) && !g.scenes?.active;
    if (!free) { this.C.send(from, { k: 'v.no', why: `${this.C.nameOf(this.C.meKey)} cannot be reached just now.` }); return; }
    (S.coopStruck ||= {})[from] = Date.now();
    g.ui.close?.(true);
    g.endTalk?.();
    if (g.mode === 'menu' || g.mode === 'dialogue') g.mode = 'explore';
    g.journal(`${this.C.nameOf(from)} attacked you!`, true);
    this.C.send(from, { k: 'v.kit', kit: this.C.battle.kit() });
  }
  // ------------------------------------------------------------------ Skip, by vote
  // The fight between players this game is in, as a player of it (not watching): { b, cb, other }, or null.
  skipFight() {
    const g = this.g, b = g.battle, cb = b?.coop, me = this.C.meKey, M = b?.meta;
    if (!b?.shared || !M?.coopPvp || !cb || cb.watch || g.battleView?.b !== b || g.battleView.over || b.state !== 'active') return null;
    if (M.pvpAtk !== me && M.pvpDef !== me) return null;
    return { b, cb, other: M.pvpAtk === me ? M.pvpDef : M.pvpAtk };
  }
  voteFor(cb) { if (this.vote?.bid !== cb.bid) { this.closeAsk(); this.vote = newVote(cb.bid); } return this.vote; }
  closeAsk() { this.askClose?.(); this.askClose = null; }
  // How the Skip button looks (BattleView.renderUI): asking (waiting on the other's answer) or pulsing.
  skipLook() {
    const F = this.skipFight(), v = F && this.vote?.bid === F.cb.bid ? this.vote : null, now = performance.now();
    if (!F) return null;
    const name = this.C.nameOf(F.other);
    return {
      asking: !!v?.waiting && now - v.waiting < SKIP_ASK_MS + 4000,
      pulse: skipPulsing(v, now), theirs: !!v?.theirs && now - v.theirs < SKIP_PULSE_MS,
      first: !v?.asked, name,
    };
  }
  // (BattleView.cmd 'skip') this player pressed Skip
  skipPress() {
    const F = this.skipFight(), g = this.g, v0 = g.battleView;
    if (!F) return;
    const { cb, other } = F, v = this.voteFor(cb), name = this.C.nameOf(other);
    // the other player is not in the world any more (Auto plays their side): nobody to ask
    if (!this.C.person(other)) { this.skipGo(F); return; }
    const r = skipPress(v, performance.now());
    if (r === 'wait') { g.ui.toast?.(`Waiting for ${name} to answer…`, 2500); return; }
    if (r === 'done') return;
    if (r === 'go') { this.C.send(other, { k: 'v.sk', bid: cb.bid, a: 'go' }); this.skipGo(F); return; }
    this.C.send(other, { k: 'v.sk', bid: cb.bid, a: r });
    if (r === 'ask') { g.ui.toast?.(`Asking ${name} to skip to the end…`, 3000); v0.log(`<i>You asked ${esc(name)} to skip to the end.</i>`); }
    else v0.log(`<i>You pressed Skip again.</i>`);
    v0.skipPulse();
  }
  gotSkip(from, m) {
    const g = this.g, b = g.battle, cb = b?.coop;
    if (!cb || cb.bid !== m.bid || !b.meta?.coopPvp) return;
    // (watching it) the players agreed: the view races on with them
    if (cb.watch) { if (m.a === 'go' && from === cb.owner) g.battleView?.startSkip?.(true); return; }
    const F = this.skipFight();
    if (!F || F.other !== from) return;
    const v = this.voteFor(cb), name = this.C.nameOf(from), view = g.battleView;
    if (m.a === 'yes' || m.a === 'go') { if (m.a === 'yes' && !v.waiting) return; v.waiting = 0; g.ui.toast?.(`${name} agreed: skipping to the end.`, 3000); this.skipGo(F); return; }
    if (m.a === 'no') { if (!v.waiting) return; v.waiting = 0; g.ui.toast?.(`${name} wants to fight on.`, 3500); view.log(`<i>${esc(name)} wants to fight on.</i>`); view.renderUI(); return; }
    const r = skipHeard(v, m.a === 'ask' ? 'ask' : 'ping', performance.now());
    if (r === 'done') return;
    if (r === 'go') { this.C.send(from, { k: 'v.sk', bid: cb.bid, a: 'go' }); this.skipGo(F); return; }
    if (r === 'pulse') { view.log(`<i>${esc(name)} pressed Skip again.</i>`); view.skipPulse(); return; }
    // the one prompt
    this.closeAsk();
    this.askClose = g.ui.coopPrompt(`${esc(name)} wants to skip to the end of this fight: Auto plays both sides out at once.`, 'Skip', 'Fight on', (yes) => {
      this.askClose = null;
      const F2 = this.skipFight();
      if (!F2 || F2.cb.bid !== cb.bid || v.done) return;
      this.C.send(from, { k: 'v.sk', bid: cb.bid, a: yes ? 'yes' : 'no' });
      if (yes) this.skipGo(F2);
      else { view.log(`<i>You chose to fight on.</i>`); view.renderUI(); }
    }, SKIP_ASK_MS);
  }
  // Both agreed (or there is nobody left to ask): this game skips, and the owner's tells anyone watching
  skipGo(F) {
    const v = this.voteFor(F.cb);
    v.done = true; v.waiting = 0;
    this.closeAsk();
    if (F.cb.owner === this.C.meKey) for (const k of F.cb.watchers || []) this.C.send(k, { k: 'v.sk', bid: F.cb.bid, a: 'go' });
    this.g.battleView.startSkip(true);
  }
  // (the attacker) their game answered: the fight starts
  gotKit(from, m) {
    const g = this.g, C = this.C, R = C.person(from);
    const A = this.asking;
    this.asking = null;
    if (!A || A.key !== from || !m.kit?.chars?.length || !R) return;
    if (g.mode === 'menu') { g.ui.close?.(true); g.mode = 'explore'; }
    if (g.mode !== 'explore' || this.S.coopDown) return;
    const town = this.inTown(), first = selfDefence(this.S.coopStruck, from, Date.now()), hunt = !!C.wanted?.hunting(from);
    const J = { key: from, name: R.name, kit: m.kit, av: R.av };
    const foes = C.battle.unitsFor(J, g.battleCtx(), null, 'enemy');
    for (const u of foes) { const f = u.uid.endsWith('~player') ? R.av : (R.av.f || []).find((x) => u.uid.endsWith('~' + x.id)) || R.av; u.whint = { x: f.x, z: f.z }; }
    const b = g.startBattle({ enemies: foes, title: `${R.name}`, from: { x: R.av.x, z: R.av.z }, meta: { coopPvp: true, pvpAtk: C.meKey, pvpDef: from, pvpTown: town, pvpFirst: first, pvpHunt: hunt } });
    if (!b) return;
    C.battle.beginPvp(b, J);
    // the law, in a town: an attack on a player is assault (unless they attacked you first, or you hold their poster)
    if (town && !first && !hunt) g.crime('assault', g.city ? g.city.region : g.placeAt() || 'erantel', null, `attacked ${R.name} in the street`, 40);
  }
  // (Game.endBattle, before anything else: the battle's state as the engine left it) how a fight between players
  // ended, for this game's player
  ended(b) {
    this.closeAsk();
    const g = this.g, o = pvpOutcome(b.meta, this.C.meKey, b.state);
    if (!o) return null;
    const name = this.C.nameOf(o.other);
    if (b.state === 'fled') {
      const me = b.gone?.includes(this.C.meKey);
      g.journal(me ? `You got away from ${name}.` : `${name} got away from you.`, true);
      g.ui.toast?.(me ? `You got away from ${name}.` : `${name} got away.`, 4000);
    } else if (o.won) {
      g.journal(o.town ? `You beat ${name}. They are carried off to the inn.` : `You beat ${name}. They lie where they fell.`, true);
      g.ui.toast?.(o.town ? `You beat ${name}.` : `You beat ${name}. They lie where they fell: one try at their gear is yours.`, 5000);
      if (!o.town) this.C.death?.offerTry?.(o.other);
      // wanted, and you hold their poster: you bring them in (game/coopwanted.js), and it is no crime
      const hunt = this.C.wanted?.caught(o.other, o.town ? 'in' : 'dead');
      // killing someone who did not attack you first, outside a town: murder (game.js crime: karma; a bounty if seen)
      if (o.role === 'atk' && !o.town && !b.meta.pvpFirst && !b.meta.pvpHunt && !hunt) g.crime('murder', g.city ? g.city.region : g.placeAt() || 'erantel', null, `killed ${name}`, 200);
    }
    return o;
  }
  // (Game.defeat) you lost to a player: knocked out to the inn in a town, down where you fell elsewhere
  lost(b) {
    const me = this.C.meKey, other = b.meta.pvpDef === me ? b.meta.pvpAtk : b.meta.pvpDef, name = this.C.nameOf(other);
    if (b.meta.pvpTown) { this.knockedOut(name); return; }
    this.C.death.fall(b, { by: other, byName: name });
  }
  knockedOut(name) {
    const g = this.g;
    for (const c of g.partyChars()) { c.hp = Math.max(1, Math.round(CH.derived(c).maxHp * 0.2)); c.injured = Math.max(c.injured || 0, 2); }
    const inn = this.inn();
    if (inn) g.placePlayer(inn.at);
    g.journal(`${name} knocked you out. You come to ${inn ? 'at the inn' : 'where you fell'}, aching, with nothing taken.`, true);
    g.ui.toast?.(`Knocked out by ${name}. You come to ${inn ? 'at the inn' : 'where you fell'}.`, 5000);
    setTimeout(() => g.autosave?.('knocked out', true), 0);
  }
  // The nearest inn on this map: { at } (outside its door), or null.
  inn() {
    const g = this.g, p = g.player.body.pos;
    let best = null, bd = Infinity;
    for (const b of Object.values(g.world?.plan?.buildings || {})) {
      if (b.kind !== 'inn' || !b.door) continue;
      const d = Math.hypot(b.door.x - p.x, b.door.z - p.z);
      if (d < bd) { bd = d; best = b; }
    }
    if (!best) return null;
    const bb = best.bbox, out = bb && g.outsideOf ? g.outsideOf({ x0: bb[0], z0: bb[2], x1: bb[3], z1: bb[5] }, { x: best.door.x, y: best.door.y ?? best.oy ?? p.y, z: best.door.z }) : null;
    return { at: out || best.door };
  }
}
