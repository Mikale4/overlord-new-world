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

export class CoopPvp {
  constructor(g, C) {
    this.g = g; this.C = C;
    this.asking = null; // { key, at } while your attack waits on their game
    C.on('v.atk', (from, m) => this.gotAttack(from, m));
    C.on('v.kit', (from, m) => this.gotKit(from, m));
    C.on('v.no', (from, m) => { if (this.asking?.key === from) this.asking = null; this.g.ui.toast?.(String(m.why || 'Not now.').slice(0, 140), 4000); });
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
