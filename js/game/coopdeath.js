// Death in a co-op world (docs/ONLINE.md, Death). In solo, dying ends the game and you load a save; a world shared with
// others cannot be loaded back, so here you go down instead:
//   - you lie where you fell (the game's mode is 'down': you can look about, not move) for as long as you choose:
//     there is no timer, and "Wake at the temple" is there from the first moment;
//   - while you lie there another player can raise you, with Raise Dead, Resurrection or any skill of a class that brings
//     the fallen back, used by someone in their party who knows it and has the MP or SP: you and the companions who fell with you get up, with no other loss;
//   - when you choose to wake instead, you come to at the nearest temple, Injured, and the priests take their fee;
//   - half the coin you carried drops where you fell, in a pouch anyone can pick up (the world's shared part,
//     S.coopPouches: the host's game decides who got it when two reach for it at once);
//   - one player gets one try at one piece of what you wear: whoever beat you, or, when it was monsters, the first
//     player to reach you. The chance falls with the piece's rarity (LOOT_CHANCE). After a try, your gear cannot be
//     tried for again for one real hour. Your bag, and the companions who fell with you, cannot be looted. Waking at
//     once does not cheat a player who beat you of their try: it is theirs for OWED_MS more (S.coopOwed), and their
//     game offers it as soon as the fight is over;
//   - dying never costs experience or levels.
// Your game decides everything about you (whether a try is allowed, what it rolls): the others only ask.
import * as CH from '../rpg/character.js';
import { ITEMS } from '../data/items.js';
import { ABILITIES } from '../data/abilities.js';
import { THREE } from '../render/renderer.js';
import { fmtCoins } from '../core/math.js';
import * as DF from '../rpg/difficulty.js';

export const OWED_MS = 2 * 60 * 1000; // a player who beat you keeps their one try at your gear this long after you wake
export const LOOT_COOL_MS = 60 * 60 * 1000; // after a try at your gear, none again for this long (real time)
export const DROP = 0.5; // of the coin you carry, what drops in the pouch
export const FEE_EACH = 40; // the priests' fee, for each of you they take in (as the capital's temple asks: rpg/travel.js)
export const REACH = 4; // metres: near enough to a fallen player to count as having reached them
export const LOOT_CHANCE = { common: 0.6, fine: 0.4, rare: 0.2, legend: 0.08, divine: 0.03, world: 0.01 };
// what can raise a fallen player: Raise Dead, Resurrection, and every skill of a class that brings a fallen friend back
export const raises = (A) => !!A?.revive && !!A.field && !A.unfinished;
const LOOT_SLOTS = ['main', 'off', 'body', 'head', 'hands', 'feet', 'cloak', 'acc1', 'acc2'];

// ---------------------------------------------------------------------------------------------- the rules
export const dropOf = (coin) => Math.max(0, Math.floor((coin || 0) * DROP));
export const lootChance = (id) => LOOT_CHANCE[ITEMS[id]?.rarity] ?? LOOT_CHANCE.common;
export const feeOf = (party) => FEE_EACH * (1 + (party || 0));
// What a fallen character has on that can be tried for: [{ slot, id, chance }].
export function lootable(c) {
  const out = [];
  for (const s of LOOT_SLOTS) { const id = c?.equip?.[s]; if (id && ITEMS[id]) out.push({ slot: s, id, chance: lootChance(id) }); }
  return out;
}
// May player `key` try for the fallen one's gear now? null if so, else why not. down: S.coopDown of the fallen;
// coolUntil: when their gear can next be tried for (S.coopLootCool).
export function rollProblem(down, key, now, coolUntil = 0) {
  if (!down) return 'They are not down.';
  if (down.rolled) return 'Someone has already tried for their gear.';
  if (coolUntil > now) return 'Their gear was tried for less than an hour ago.';
  if (down.by && down.by !== key) return 'Only whoever beat them can try for their gear.';
  if (!down.by && down.first && down.first !== key) return 'Someone else reached them first.';
  return null;
}
// Who in a party can raise a fallen player: [{ c, id }] (the spell's MP in hand).
export function raisers(chars) {
  const out = [];
  for (const c of chars || []) {
    const known = CH.knownAbilities(c);
    for (const id of known) { const A = ABILITIES[id]; if (raises(A) && (c.mp || 0) >= (A.mp || 0) && (c.sp || 0) >= (A.sp || 0)) out.push({ c, id }); }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------- in the game
export class CoopDeath {
  constructor(g, C) {
    this.g = g; this.C = C;
    this.meshes = new Map(); // pouch id -> its model
    C.on('d.raise', (from, m) => this.gotRaise(from, m));
    C.on('d.up', (from, m) => this.gotUp(from, m));
    C.on('d.roll', (from, m) => this.gotRoll(from, m));
    C.on('d.loot', (from, m) => this.gotLoot(from, m));
    C.on('d.take', (from, m) => this.gotTake(from, m));
    C.on('d.got', (from, m) => this.gotPouch(m));
    (C.tags ||= []).push((a) => {
      const D = this.g.S?.coopDown, O = this.owed;
      if (!D) { if (O) a.dowe = O.by; return; }
      a.dn = 1; a.dby = D.by || ''; a.dfirst = D.first || ''; a.drolled = D.rolled ? 1 : 0;
      if ((this.g.S.coopLootCool || 0) > Date.now()) a.dcool = 1;
    });
    (C.menu ||= []).push((key, R) => this.menu(key, R));
    (C.ticks ||= []).push(() => this.tick());
  }
  get S() { return this.g.S; }
  chance(id) { return lootChance(id); }
  get down() { return this.S?.coopDown || null; }
  // the try at your gear a player who beat you still has, after you woke: { by, until } or null
  get owed() { const O = this.S?.coopOwed; return O && O.until > Date.now() ? O : null; }

  // ------------------------------------------------------------------ going down
  // Your side lost a fight in a co-op world (Game.defeat): down where you stand. o.by: the player who beat you.
  fall(battle, o = {}) {
    const g = this.g, S = this.S, p = g.player.body.pos, now = Date.now();
    // (Easy: brought down by monsters, nothing spills; beaten by a player, the purse does as ever: rpg/difficulty.js)
    const lost = o.by || DF.diffOf(S).pouch ? dropOf(S.coin) : 0;
    if (lost) { S.coin -= lost; this.dropPouch(lost, p); }
    S.coopDown = { since: now, x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), map: this.C.mapId(), by: o.by || null, byName: o.byName || null, first: null, rolled: false, lost };
    for (const c of g.partyChars()) { c.hp = 0; }
    const foe = o.byName || battle?.units?.find((u) => u.side === 'enemy')?.name || 'your enemies';
    g.journal(`You fell to ${foe}${lost ? ` and ${fmtCoins(lost)} spilled from your purse` : ''}. Another player can raise you while you lie here, or you can wake at the temple whenever you choose.`, true);
    this.enter();
    setTimeout(() => g.autosave?.('down', true), 0);
  }
  // Lying where you fell (also after loading a save that was down).
  enter() {
    const g = this.g;
    g.ui.close?.(true);
    g.endTalk?.();
    g.riding = false;
    g.mode = 'down';
    g.player.state = 'dead';
    g.ui.showHUD?.();
    this.bar();
  }
  // (Game.updateExplore, every frame) back to lying down after a menu, or a load. No timer: you lie here until someone
  // raises you or you choose to wake at the temple.
  frame() {
    const g = this.g, D = this.down;
    if ((this.pT = (this.pT || 0) + 1) % 30 === 0) this.drawPouches();
    if (!D) { if (g.mode === 'down') { g.mode = 'explore'; g.ui.coopDownBar?.(null); } return; }
    if (g.mode === 'explore') this.enter();
    if (g.mode !== 'down') return;
    this.barT = (this.barT || 0) + 1;
    if (this.barT % 15 === 0) this.bar();
  }
  bar() {
    const D = this.down;
    if (!D) { this.g.ui.coopDownBar?.(null); return; }
    const alone = !this.C.online || !this.C.people().length;
    this.g.ui.coopDownBar?.({ text: alone ? 'You are down. Wake at the temple when you are ready.' : 'You are down. Another player can raise you with a skill that brings back the fallen, like Raise Dead or Resurrection, or wake at the temple when you are ready.', wake: true });
  }
  // You chose to wake: you come to at the nearest temple, Injured, and pay the priests what you can of their fee.
  wake() {
    const g = this.g, S = this.S, D = this.down, now = Date.now();
    if (!D) return;
    S.coopDown = null;
    // a player who beat you and has not had their try at your gear keeps it a little longer
    const owed = D.by && !D.rolled && !((S.coopLootCool || 0) > now);
    S.coopOwed = owed ? { by: D.by, byName: D.byName || null, until: now + OWED_MS } : null;
    if (g.tomb) g.leaveTomb('carne');
    const where = this.temple();
    if (where) g.placePlayer(where.at, where.yaw);
    // the temple's fee by the world's difficulty (rpg/difficulty.js): nothing on Easy, twice over on Hard and Insane
    const chars = g.partyChars(), fee = Math.min(S.coin, Math.round(feeOf(chars.length - 1) * DF.diffOf(S).fee));
    S.coin -= fee;
    for (const c of chars) { c.hp = Math.max(1, Math.round(CH.derived(c).maxHp * 0.2)); c.injured = Math.max(c.injured || 0, 3); }
    g.mode = 'explore';
    g.player.state = 'idle';
    g.ui.coopDownBar?.(null);
    g.refreshPlayerModel?.();
    g.journal(`You wake ${where ? where.text : 'where you fell'}, badly hurt.${fee ? ` The priests took ${fmtCoins(fee)} for their trouble.` : ''}${owed ? ` ${String(D.byName || 'Whoever beat you').slice(0, 30)} may still try for one piece of your gear for ${Math.round(OWED_MS / 60000)} minutes.` : ''}`, true);
    g.ui.toast?.(`You wake ${where ? where.text : 'where you fell'}, Injured.`, 5000);
    setTimeout(() => g.autosave?.('woke', true), 0);
  }
  // The nearest temple on this map: { at, yaw, text }, or a city's gate where it has none, or null.
  temple() {
    const g = this.g, p = g.player.body.pos;
    let best = null, bd = Infinity;
    for (const b of Object.values(g.world?.plan?.buildings || {})) {
      if (b.kind !== 'temple' || !b.door) continue;
      const d = Math.hypot(b.door.x - p.x, b.door.z - p.z);
      if (d < bd) { bd = d; best = b; }
    }
    if (best) {
      const bb = best.bbox, out = bb && g.outsideOf ? g.outsideOf({ x0: bb[0], z0: bb[2], x1: bb[3], z1: bb[5] }, { x: best.door.x, y: best.door.y ?? best.oy ?? p.y, z: best.door.z }) : null;
      return { at: out || best.door, text: 'on the steps of the temple' };
    }
    const arr = g.city && g.world?.plan?.meta?.[g.city.region]?.arrival;
    if (arr) return { at: arr, text: 'by the city gate, where the watch carried you' };
    return null;
  }

  // ------------------------------------------------------------------ raising
  // (another player's game) your party's caster raises the fallen one
  raise(key, casterId, spell) {
    const g = this.g, c = g.partyChars().find((x) => x.id === casterId), A = ABILITIES[spell];
    if (!c || !A || !raisers([c]).some((r) => r.id === spell)) return `${c?.name || 'They'} cannot cast that now.`;
    if (!this.C.send(key, { k: 'd.raise', spell, caster: c.name, cid: c.id })) return 'They are not in the world any more.';
    return null;
  }
  gotRaise(from, m) {
    const g = this.g, D = this.down, A = ABILITIES[m.spell];
    if (!D || !raises(A)) { this.C.send(from, { k: 'd.up', ok: false, cid: m.cid, spell: m.spell }); return; }
    const full = (A.revive || 0) >= 1;
    this.S.coopDown = null;
    for (const c of g.partyChars()) { c.hp = Math.max(1, Math.round(CH.derived(c).maxHp * (full ? 1 : 0.3))); c.injured = 0; }
    g.mode = 'explore';
    g.player.state = 'idle';
    g.ui.coopDownBar?.(null);
    const who = `${String(m.caster || 'Someone').slice(0, 30)} (${this.C.nameOf(from)}'s party)`;
    g.journal(`${who} raised you with ${A.name}. You get up${full ? ' whole' : ''}, and so do those who fell with you.`, true);
    g.ui.toast?.(`${who} raised you with ${A.name}.`, 5000);
    g.sfx?.('levelup');
    this.C.send(from, { k: 'd.up', ok: true, cid: m.cid, spell: m.spell });
    setTimeout(() => g.autosave?.('raised', true), 0);
  }
  gotUp(from, m) {
    const g = this.g, A = ABILITIES[m.spell];
    if (!m.ok) { g.ui.toast?.(`${this.C.nameOf(from)} is not down any more.`); return; }
    const c = g.partyChars().find((x) => x.id === m.cid);
    if (c && A) { c.mp = Math.max(0, (c.mp || 0) - (A.mp || 0)); if (A.sp) c.sp = Math.max(0, (c.sp || 0) - A.sp); }
    g.ui.toast?.(`${c?.name || 'You'} raised ${this.C.nameOf(from)} with ${A?.name || 'the spell'}.`, 4000);
  }

  // ------------------------------------------------------------------ a try for their gear
  // (another player's game) ask the fallen one's game for one roll at one piece
  roll(key, slot) {
    if (!this.C.send(key, { k: 'd.roll', slot })) return 'They are not in the world any more.';
    return null;
  }
  gotRoll(from, m) {
    const S = this.S, O = this.owed, now = Date.now();
    // down, or awake with the try still owed to the one who beat you
    const D = this.down || (O && O.by === from ? { by: O.by, first: null, rolled: false } : null);
    const why = rollProblem(D, from, now, S.coopLootCool || 0);
    const id = S.player.equip?.[m.slot];
    if (why || !id || !LOOT_SLOTS.includes(m.slot)) { this.C.send(from, { k: 'd.loot', ok: false, why: why || 'They are not wearing that now.' }); return; }
    D.rolled = true; D.first ||= from;
    S.coopOwed = null;
    S.coopLootCool = now + LOOT_COOL_MS;
    const chance = lootChance(id), won = Math.random() < chance;
    if (won) {
      S.player.equip[m.slot] = null;
      this.g.refreshPlayerModel?.();
      this.g.journal(`${this.C.nameOf(from)} took your ${ITEMS[id]?.name || id}${this.down ? ' while you lay there' : ''}.`, true);
    } else this.g.journal(`${this.C.nameOf(from)} tried to take your ${ITEMS[id]?.name || id}, and could not.`, true);
    this.C.send(from, { k: 'd.loot', ok: true, won, id, chance });
  }
  gotLoot(from, m) {
    const g = this.g, name = this.C.nameOf(from);
    if (!m.ok) { g.ui.toast?.(String(m.why || 'Not now.').slice(0, 120)); return; }
    const it = ITEMS[m.id];
    if (m.won && it) { CH.invAdd(this.S.inv, m.id, 1); g.journal(`You took ${name}'s ${it.name} (a ${Math.round(m.chance * 100)}% chance).`, true); g.ui.toast?.(`You took ${name}'s ${it.name}.`, 4000); g.sfx?.('chest'); }
    else g.ui.toast?.(`You could not get ${name}'s ${it?.name || 'gear'} off them (a ${Math.round((m.chance || 0) * 100)}% chance).`, 4000);
  }

  // ------------------------------------------------------------------ the pouches
  dropPouch(coin, p) {
    const S = this.S, id = `${this.C.meKey || 'me'}-${Date.now().toString(36)}`;
    // (beside the body, so the one and the other can each be walked up to)
    const yaw = this.g.player.yaw || 0, x = p.x + Math.sin(yaw + Math.PI / 2) * 0.9, z = p.z + Math.cos(yaw + Math.PI / 2) * 0.9;
    (S.coopPouches ||= {})[id] = { x: +x.toFixed(2), y: +p.y.toFixed(2), z: +z.toFixed(2), m: this.C.mapId(), coin, of: this.C.meName || S.player.name, t: Date.now() };
  }
  // The pouch on the ground in front of you, near enough to pick up: [id, pouch] or null.
  pouchAhead(pos) {
    const P = this.S?.coopPouches;
    if (!P) return null;
    const m = this.C.mapId();
    let best = null, bd = 1.8;
    for (const [id, q] of Object.entries(P)) {
      if (!q || q.m !== m) continue;
      const d = Math.hypot(q.x - pos.x, q.z - pos.z);
      if (d < bd && Math.abs(q.y - pos.y) < 2) { bd = d; best = [id, q]; }
    }
    return best;
  }
  // Pick it up: the host's game decides (two players reaching at once get it once).
  take(id) {
    const C = this.C;
    if (!C.online || C.host) { this.gotTake(C.meKey, { id }); return; }
    C.send(C.hostKey(), { k: 'd.take', id });
  }
  gotTake(from, m) {
    const S = this.S, q = S.coopPouches?.[m.id];
    if (this.C.online && !this.C.host) return; // only the host decides
    if (!q) { this.reply(from, { k: 'd.got', id: m.id, coin: 0 }); return; }
    delete S.coopPouches[m.id];
    this.C.syncSoon?.();
    this.reply(from, { k: 'd.got', id: m.id, coin: q.coin, of: q.of });
  }
  reply(to, m) { if (to === this.C.meKey || !this.C.online) this.gotPouch(m); else this.C.send(to, m); }
  gotPouch(m) {
    const g = this.g;
    if (!m.coin) { g.ui.toast?.('Someone got to it first.'); return; }
    if (this.S.coopPouches) delete this.S.coopPouches[m.id];
    this.S.coin += m.coin;
    g.sfx?.('coin');
    g.ui.toast?.(`You pick up ${String(m.of || 'someone').slice(0, 20)}'s pouch: ${fmtCoins(m.coin)}.`, 4000);
  }
  // The pouches lying on this map, drawn (a little leather bag).
  drawPouches() {
    const g = this.g, P = this.S?.coopPouches || {}, m = this.C.mapId(), me = g.player?.body.pos;
    for (const [id, M] of this.meshes) if (!P[id] || P[id].m !== m) { g.r.scene.remove(M); M.traverse?.((o) => { o.geometry?.dispose?.(); }); this.meshes.delete(id); }
    if (!me) return;
    for (const [id, q] of Object.entries(P)) {
      if (!q || q.m !== m || this.meshes.has(id) || Math.hypot(q.x - me.x, q.z - me.z) > 80) continue;
      const M = new THREE.Group();
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.26), new THREE.MeshLambertMaterial({ color: 0x6a4424 }));
      bag.position.y = 0.13;
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.16), new THREE.MeshLambertMaterial({ color: 0xd8b040 }));
      tie.position.y = 0.3;
      M.add(bag, tie);
      M.position.set(q.x, q.y, q.z);
      g.r.scene.add(M);
      this.meshes.set(id, M);
    }
  }

  // ------------------------------------------------------------------ every second or so
  tick() {
    // you beat a player: your one try at their gear, offered as soon as you are back from the fight
    const F = this.offer, g = this.g;
    if (F && (Date.now() > F.until || F.shown)) this.offer = null;
    else if (F && g.mode === 'explore') { F.shown = true; g.ui.coopLoot?.(F.key); }
    const D = this.down;
    if (!D || !this.C.online) return;
    // the first player to reach you, when monsters put you down, gets the one try at your gear
    if (!D.by && !D.first) {
      const m = this.C.mapId();
      for (const R of this.C.people()) {
        const a = R.av;
        if (a && a.m === m && !a.dn && Math.hypot(a.x - D.x, a.z - D.z) < REACH) { D.first = R.key; break; }
      }
    }
  }

  // ------------------------------------------------------------------ the player menu
  // (cooppvp.js) you beat `key`: offer the try at their gear when the fight's screens are closed
  offerTry(key) { this.offer = { key, until: Date.now() + OWED_MS }; }
  menu(key, R) {
    const a = R.av;
    // they woke at the temple, but you beat them and have not had your try
    if (!a?.dn && a?.dowe && a.dowe === this.C.meKey && !this.down) return [{ label: `Try to take something ${R.name} is wearing (one try)`, danger: true, fn: () => this.g.ui.coopLoot?.(key) }];
    if (!a?.dn || this.down) return [];
    const out = [], name = R.name;
    for (const r of raisers(this.g.partyChars())) {
      const A = ABILITIES[r.id];
      out.push({ label: `${r.c.name}: ${A.name} on ${name} (${A.mp ? `${A.mp} MP` : `${A.sp || 0} SP`})`, fn: () => { const why = this.raise(key, r.c.id, r.id); this.g.ui.toast(why || `${r.c.name} begins the rite over ${name}…`, 3000); } });
    }
    if (!out.length) out.push({ label: `Raise ${name} (nobody with you knows a skill that raises the fallen, or has the MP for it)`, disabled: true, fn: () => {} });
    const why = rollProblem({ by: a.dby || null, first: a.dfirst || null, rolled: !!a.drolled }, this.C.meKey, 0, a.dcool ? 1 : 0);
    if (!why) out.push({ label: `Try to take something ${name} is wearing (one try)`, danger: true, fn: () => this.g.ui.coopLoot?.(key) });
    return out;
  }
}
