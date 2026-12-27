// The rules of the six guardians who keep the guns' World weapons (data/gunlegends.js GUN_BOSSES), in the same shape as
// the rest (rpg/bossrules.js, which takes them in and lists what each hook is for). All of it is this game's own.
const cheb = (ax, az, bx, bz) => Math.max(Math.abs(ax - bx), Math.abs(az - bz));
const pct = (u, f) => Math.max(1, Math.round(u.maxHp * f));
// the eight ways, clockwise as seen on the field (+z is down the map)
const WAYS = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
const wayOf = (dx, dz) => ((Math.round(Math.atan2(dx, -dz) / (Math.PI / 4)) % 8) + 8) % 8;
const show = (u, id, value) => { u.statuses = u.statuses.filter((s) => s.id !== id); if (value) u.statuses.push({ id, turns: 99, ...(value === true ? {} : { value }), bq: 1 }); };
const blow = (o) => !o.env && !o.dot;
const N = {};

// ---------------------------------------------------------------- The Man Who Broke Even: a coin, tossed every turn
N.turned_coin = {
  init(B) {
    const M = this.bq.mods;
    B.bqd.heads = 0;
    if (M.called || M.fleeced) { B.bqd.held = 2; N.turned_coin.set.call(this, B, M.fleeced ? 'heads' : 'tails'); }
  },
  set(B, side) { B.bqd.coin = side; show(B, 'coin_heads', side === 'heads'); show(B, 'coin_tails', side === 'tails'); },
  turn(B) {
    const D = B.bqd;
    if (D.held > 0) { D.held--; this.emit({ type: 'text', uid: B.uid, text: `${B.name} leaves the coin where it lies: ${D.coin}.` }); return; }
    const side = D.heads >= 2 ? 'tails' : this.rng.chance(0.55) ? 'heads' : 'tails';
    D.heads = side === 'heads' ? D.heads + 1 : 0;
    N.turned_coin.set.call(this, B, side);
    this.emit({ type: 'callout', uid: B.uid, label: side === 'heads' ? 'Heads' : 'Tails', text: side === 'heads'
      ? `${B.name} tosses his coin: heads. He hits half again as hard, and your blows do him a third less. A critical hit would knock it over.`
      : `${B.name} tosses his coin: tails. Now is the time: your blows do him half again as much, and his do a third less.` });
    this.bqSay(B, this.rng.pick(side === 'heads' ? ['Heads. I am so sorry.', 'Ah. Heads. Do brace yourselves.', 'Heads, I fear.'] : ['Tails. Well, there it is.', 'Tails. Be my guest.', 'Oh dear. Tails.']));
  },
  dmg(B, t, n, dtype, src, o) {
    const side = B.bqd.coin;
    if (!side || o.dot) return n;
    if (src === B && t !== B) return n * (side === 'heads' ? 1.5 : 0.67);
    if (t !== B) return n;
    if (side === 'heads' && o.crit) { // the coin goes over, and this blow has the good of it
      N.turned_coin.set.call(this, B, 'tails'); B.bqd.heads = 0;
      this.emit({ type: 'callout', uid: B.uid, label: 'The coin falls', text: `That one shook the table. The coin falls over: tails.` });
      this.bqSay(B, 'Oh, well struck.');
      return n * 1.5;
    }
    return n * (side === 'heads' ? 0.67 : 1.5);
  },
  aiBlow(B, u, t, ab, e) { if (t !== B || !B.bqd.coin) return e; if (B.bqd.coin === 'tails') return e * 1.5; const c = Math.min(1, ((u.s.crit || 0) + (ab.critBonus || 0)) / 100); return e * (0.67 + c * 0.83) + c * u.maxHp * 0.06; },
};

// ---------------------------------------------------------------- The Doorkeeper of Nowhere: three paces of his own round a door
const PACES = 3;
N.the_threshold = {
  init(B) {
    const c = this.bqCell(B.x - Math.sign(B.fx || 0), B.z - Math.sign(B.fz || 0), 2) || [B.x, B.z];
    const door = this.bqSpawn(B, 'nowhere_door', c, { r: 2, text: 'There is a door in the field, standing by itself.' });
    B.bqd.door = door ? { x: door.x, z: door.z } : { x: B.x, z: B.z };
    if (this.bq.mods.listed) { B.bqd.open = 2; for (const v of this.bqParty()) show(v, 'invited', true); }
    if (this.bq.mods.barred) B.bqd.shut = 2;
  },
  in(B, x, z) { const d = B.bqd.door; return !!d && cheb(x, z, d.x, d.z) <= PACES; },
  guest(B, v) { return B.bqd.open > 0 ? v.side !== B.side : B.bqd.guest === v.uid; },
  turn(B) {
    const D = B.bqd;
    // out they go
    if (!(D.open > 0)) for (const v of this.bqFoes(B)) {
      if (!N.the_threshold.in(B, v.x, v.z) || N.the_threshold.guest(B, v)) continue;
      this.emit({ type: 'callout', uid: v.uid, label: 'Shown out', text: `${B.name} looks at ${v.name}, looks at his list, and shakes his head.` });
      this.bqHit(v, pct(v, 0.17), 'blunt', B, `${B.name} shows ${v.name} out.`);
      if (!v.alive || v.boss) continue;
      const way = WAYS[wayOf(v.x - D.door.x || 0, v.z - D.door.z || 1)];
      const c = this.bqCell(D.door.x + way[0] * (PACES + 3), D.door.z + way[1] * (PACES + 3), 4, (x, z) => !N.the_threshold.in(B, x, z));
      if (c) this.bqMove(v, c[0], c[1], `${v.name} lands some way off, on the grass.`);
    }
    for (const v of this.units) if (this.has(v, 'invited')) show(v, 'invited', false);
    if (D.open > 0) D.open--;
    D.guest = null;
    if (D.open > 0) { for (const v of this.bqParty()) show(v, 'invited', true); this.emit({ type: 'text', uid: B.uid, text: `${B.name} holds up the rope for all of you.` }); }
    else if (D.shut > 0) { D.shut--; this.emit({ type: 'text', uid: B.uid, text: `${B.name} is not calling anybody just now.` }); }
    else {
      const p = this.bqParty(), v = this.rng.pick(p.filter((x) => x.uid !== D.last).length ? p.filter((x) => x.uid !== D.last) : p);
      if (v) {
        D.guest = D.last = v.uid; show(v, 'invited', true);
        this.emit({ type: 'callout', uid: v.uid, label: 'On the list', text: `${B.name} calls ${v.name}. Until his next turn ${v.name} may stand inside his three paces, and strikes him far harder from there.` });
        this.bqSay(B, this.rng.pick([`${v.name}? This way, please.`, `${v.name}. In you come.`, `I've a ${v.name} here.`]));
      }
    }
  },
  // he never leaves the door for long
  end(B, u) {
    if (u !== B || !B.alive || this.disabled(B) || this.has(B, 'root') || !B.bqd.door || cheb(B.x, B.z, B.bqd.door.x, B.bqd.door.z) <= 1) return;
    const c = this.bqCell(B.bqd.door.x, B.bqd.door.z, 1);
    if (c) this.bqMove(B, c[0], c[1], `${B.name} goes back to his door.`);
  },
  dmg(B, t, n, dtype, src, o) {
    if (t.mid === 'nowhere_door' && t.summoner === B.uid) return 0;
    if (t !== B || !src || src.side === B.side || !blow(o)) return n;
    if (!N.the_threshold.in(B, src.x, src.z)) { this.emit({ type: 'deflect', uid: B.uid, text: `${B.name} brushes something off his lapel.` }); return n * 0.67; }
    return N.the_threshold.guest(B, src) ? n * 1.6 : n;
  },
  marks(B) {
    const d = B.bqd.door, out = [];
    if (d) for (let z = -PACES; z <= PACES; z++) for (let x = -PACES; x <= PACES; x++) if (Math.max(Math.abs(x), Math.abs(z)) === PACES) out.push({ x: d.x + x, z: d.z + z, type: B.bqd.open > 0 ? 'wmarks' : 'bmark' });
    return out;
  },
  aiBlow(B, u, t, ab, e) { return t.mid === 'nowhere_door' ? 0 : t !== B ? e : !N.the_threshold.in(B, u.x, u.z) ? e * 0.67 : N.the_threshold.guest(B, u) ? e * 1.6 : e; },
  aiCell(B, u, x, z) { return !N.the_threshold.in(B, x, z) ? 0 : N.the_threshold.guest(B, u) ? -u.maxHp * 0.1 : u.maxHp * 0.17; },
};

// ---------------------------------------------------------------- The Hart Royal: one shot, and everyone it can reach
const HOP = 4;
N.ricochet = {
  init(B) { B.bqd.still = this.bq.mods.downwind ? 2 : 0; if (this.bq.mods.scented) N.ricochet.aim.call(this, B, this.bqLeader()); },
  aim(B, v) {
    v ||= this.bqParty().sort((a, b) => cheb(b.x, b.z, B.x, B.z) - cheb(a.x, a.z, B.x, B.z) || b.hp - a.hp)[0];
    if (!v) return;
    B.bqd.aim = v.uid;
    show(v, 'sighted', true);
    this.emit({ type: 'callout', uid: v.uid, label: 'Sighted', text: `${B.name} takes aim at ${v.name}. He fires on his next turn${B.bqd.still > 0 ? '' : ', and the shot goes on to whoever is nearest within 4 cells, and heavier each time'}.` });
    this.bqSay(B, this.rng.pick(['Stand still. Everyone does, at the last.', 'You. At the back.', 'There is a wind. I have allowed for it.']));
  },
  // who it goes through, in order: the one he aims at, then the nearest to that within four cells, and so on. It ends with him.
  path(B) {
    let v = B.bqd.aim && this.units.find((u) => u.uid === B.bqd.aim && u.alive && !u.stowed);
    const out = [];
    while (v && out.length < 6) {
      out.push(v);
      if (v === B || B.bqd.still > 0) break;
      const at = v;
      v = this.units.filter((u) => u.alive && !u.prop && !u.stowed && !out.includes(u) && cheb(u.x, u.z, at.x, at.z) <= HOP)
        .sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z) || (a.uid < b.uid ? -1 : 1))[0];
    }
    return out;
  },
  turn(B) {
    if (!B.bqd.aim) { N.ricochet.aim.call(this, B); return; }
    const way = N.ricochet.path.call(this, B), first = way[0];
    B.bqd.aim = null;
    for (const v of this.units) if (this.has(v, 'sighted')) show(v, 'sighted', false);
    if (B.bqd.still > 0) B.bqd.still--;
    if (!first) return;
    this.emit({ type: 'phase', uid: B.uid, title: 'The shot', sub: B.name, text: `${B.name} fires.${way.length > 1 ? ` It goes on from one to the next: ${way.map((v) => v.name).join(', ')}.` : ' It stops where it lands.'}` });
    let k = 0.15, last = null;
    for (const v of way) {
      if (v === B) {
        this.emit({ type: 'callout', uid: B.uid, label: 'His own shot', text: `The shot comes round to ${B.name}, and takes him in the shoulder.` });
        this.bqSay(B, 'Ah. There it is again.');
        this.bqHit(B, pct(B, 0.09), 'true', last || B);
        this.bqForce(B, 'def_down', 2, 0.3, B);
        break;
      }
      this.bqHit(v, pct(v, Math.min(0.4, k)), 'pierce', B, last ? `It goes on from ${last.name} to ${v.name}.` : `It hits ${v.name}.`);
      last = v; k *= 1.33;
    }
    this.skipTurn = true;
  },
  marks(B) {
    if (!B.bqd.aim) return [];
    const way = N.ricochet.path.call(this, B), out = [];
    way.forEach((v, i) => {
      out.push({ x: v.x, z: v.z, type: v === B ? 'wmarks' : 'bmark' });
      const w = way[i + 1]; if (!w) return; // the line between them
      const n = cheb(v.x, v.z, w.x, w.z);
      for (let j = 1; j < n; j++) out.push({ x: Math.round(v.x + (w.x - v.x) * j / n), z: Math.round(v.z + (w.z - v.z) * j / n), type: way.includes(B) ? 'wmarks' : 'bmark' });
    });
    return out;
  },
  // apart from the others, unless it is him it would go to next
  aiCell(B, u, x, z) {
    if (!B.bqd.aim || B.bqd.still > 0) return 0;
    const mine = B.bqd.aim === u.uid, near = this.units.filter((v) => v.alive && v !== u && !v.prop && !v.stowed && cheb(v.x, v.z, x, z) <= HOP).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    if (!near) return 0;
    if (near === B) return mine ? -u.maxHp * 0.15 : 0;
    return near.side === u.side ? u.maxHp * (mine ? 0.05 : near.uid === B.bqd.aim ? 0.2 : 0.06) : 0;
  },
};

// ---------------------------------------------------------------- The Rapid Auctioneer: a lot a turn, and you bid in blows
const RESERVE = 0.06;
const LOTS = {
  tonic: ['A bottle of the good tonic', 'heals everyone on your side for 12% of their health', 'One-bottle, one-careful-owner, puts-hair-on-an-egg!'],
  powder: ['A keg of best dry powder', 'makes your side\'s blows a quarter stronger for 2 turns', 'Best-dry-powder, never-been-near-a-naked-flame-twice!'],
  coat: ['The coat off her own back', 'lays her guard open by 30% for 2 turns', 'And-the-coat-off-my-back, it\'s-warm, I\'m-IN-it!'],
};
N.going_twice = {
  init(B) { B.bqd.bids = {}; B.bqd.sum = 0; B.bqd.free = this.bq.mods.button ? 2 : this.bq.mods.paid ? 1 : 0; B.bqd.order = []; },
  reserve(B) { return pct(B, RESERVE); },
  turn(B) {
    const D = B.bqd;
    if (D.lot) N.going_twice.knock.call(this, B);
    if (!B.alive || this.state !== 'active') return;
    if (!D.order.length) D.order = this.rng.shuffle(Object.keys(LOTS));
    D.lot = D.order.shift(); D.bids = {}; D.sum = 0;
    const [what, does, cry] = LOTS[D.lot], free = D.free > 0;
    show(B, 'selling', true);
    this.emit({ type: 'phase', uid: B.uid, title: what, sub: free ? 'Already yours' : 'What am I bid?', text: `Up for sale: ${what.toLowerCase()}. It ${does}. ${free ? 'She has put it by for you.' : `Do her ${N.going_twice.reserve(B)} damage between you before her next turn, and it is yours. If not, she keeps it.`}` });
    this.bqSay(B, cry);
  },
  knock(B) {
    const D = B.bqd, lot = D.lot, free = D.free > 0, won = free || D.sum >= N.going_twice.reserve(B);
    const top = Object.entries(D.bids).sort((a, b) => b[1] - a[1])[0], who = top && this.units.find((u) => u.uid === top[0]);
    D.lot = null; show(B, 'selling', false);
    if (free) D.free--;
    const what = LOTS[lot][0];
    if (won) {
      this.emit({ type: 'callout', uid: who?.uid || B.uid, label: 'Sold!', text: `${what}: sold, to ${who ? who.name : 'the party in the coats'}.` });
      this.bqSay(B, this.rng.pick(['SOLD! And worth every bruise!', 'Knocked down! Ha! To the one with the arm!', 'SOLD, and I hope it chokes you, my love!']));
      if (lot === 'tonic') for (const v of this.bqParty()) this.heal(v, pct(v, 0.12), null);
      else if (lot === 'powder') for (const v of this.bqParty()) this.bqForce(v, 'atk_up', 2, 0.25, v);
      else this.bqForce(B, 'def_down', 2, 0.3, B);
      return;
    }
    this.emit({ type: 'callout', uid: B.uid, label: 'Reserve not met', text: `${what}: the reserve was not met (${Math.round(D.sum)} of ${N.going_twice.reserve(B)}). ${B.name} keeps it for herself.` });
    this.bqSay(B, 'Oh, what a SHAME, I shall have to have it.');
    if (lot === 'tonic') this.heal(B, pct(B, 0.04), null);
    else if (lot === 'powder') this.bqForce(B, 'atk_up', 2, 0.25, B);
    else this.bqForce(B, 'def_up', 2, 0.3, B);
  },
  dmg(B, t, n, dtype, src) {
    if (t !== B || !src || src.side === B.side || !B.bqd.lot) return n;
    const D = B.bqd, need = N.going_twice.reserve(B), was = D.sum;
    D.sum += n; D.bids[src.uid] = (D.bids[src.uid] || 0) + n;
    if (was < need && D.sum >= need && !(D.free > 0)) this.emit({ type: 'callout', uid: src.uid, label: 'Reserve met', text: `${src.name} has met the reserve. It is yours when the hammer falls.` });
    return n;
  },
  aiBlow(B, u, t, ab, e) { return t === B && B.bqd.lot && B.bqd.sum < N.going_twice.reserve(B) ? e * 1.15 : e; },
};

// ---------------------------------------------------------------- The Turning Sentry: a lane of fire that goes round like a clock hand
const LANE = 14;
N.sweeping_fire = {
  init(B) {
    const v = this.bqLeader();
    B.bqd.way = v ? wayOf(v.x - B.x, v.z - B.z) : 4;
    B.bqd.up = this.bq.mods.wound ? 2 : 0;
    if (this.bq.mods.overwound) B.bqd.fast = 1;
    show(B, 'turning', true);
  },
  // is (x, z) in the lane that points along way w? right beside her is under the barrel
  in(B, w, x, z) {
    const dx = x - B.x, dz = z - B.z, [ux, uz] = WAYS[w], L = Math.hypot(ux, uz), along = (dx * ux + dz * uz) / L, off = Math.abs(dx * uz - dz * ux) / L;
    return cheb(x, z, B.x, B.z) >= 2 && along > 0 && along <= LANE && off <= 1.1;
  },
  lanes(B) { return B.bqd.up > 0 ? [] : B.bqd.fast ? [B.bqd.way, (B.bqd.way + 1) % 8] : [B.bqd.way]; },
  behind(B, x, z) { const dx = x - B.x, dz = z - B.z; if (!dx && !dz) return false; const d = Math.abs(wayOf(dx, dz) - B.bqd.way); return d === 4; },
  turn(B) {
    const D = B.bqd;
    if (D.turns === 1 && !D.up) { this.emit({ type: 'text', uid: B.uid, text: `${B.name} brings the rifle up, and marks her lane.` }); return; }
    if (D.up > 0) { D.up--; this.emit({ type: 'text', uid: B.uid, text: `${B.name}'s rifle is pointing at the sky.${D.up ? '' : ' It begins to come down.'}` }); return; }
    const lanes = N.sweeping_fire.lanes(B), caught = this.bqFoes(B).filter((v) => lanes.some((w) => N.sweeping_fire.in(B, w, v.x, v.z)));
    this.emit({ type: 'phase', uid: B.uid, title: 'Along the line', sub: B.name, text: `${B.name} fires along her lane.${caught.length ? '' : ' There is nobody in it.'}` });
    for (const v of caught) this.bqHit(v, pct(v, 0.23), 'pierce', B, `The burst catches ${v.name}.`);
    D.way = (D.way + lanes.length) % 8;
    this.emit({ type: 'callout', uid: B.uid, label: 'Click', text: `${B.name} turns to the right. Her next lane is marked.` });
    if (caught.length === 0 && D.turns % 2 === 0) this.bqSay(B, this.rng.pick(['Nothing. To report.', 'All. Clear.', 'I turn. I fire.']));
  },
  dmg(B, t, n, dtype, src, o) {
    if (t !== B || !src || src.side === B.side || !blow(o) || !N.sweeping_fire.behind(B, src.x, src.z)) return n;
    this.emit({ type: 'text', uid: B.uid, text: `The back plate is only tin.` });
    return n * 1.35;
  },
  marks(B) {
    const out = [], lanes = N.sweeping_fire.lanes(B);
    for (let z = B.z - LANE; z <= B.z + LANE; z++) for (let x = B.x - LANE; x <= B.x + LANE; x++) if (this.inside(x, z) && lanes.some((w) => N.sweeping_fire.in(B, w, x, z))) out.push({ x, z, type: 'bmark' });
    return out;
  },
  aiBlow(B, u, t, ab, e) { return t === B && N.sweeping_fire.behind(B, u.x, u.z) ? e * 1.35 : e; },
  aiCell(B, u, x, z) { return N.sweeping_fire.lanes(B).some((w) => N.sweeping_fire.in(B, w, x, z)) ? u.maxHp * 0.23 : N.sweeping_fire.behind(B, x, z) ? -u.maxHp * 0.04 : 0; },
};

// ---------------------------------------------------------------- Mother Ninepins: balls that keep rolling, and can be sent back
const ROLL = 5, BOWLS = 3;
N.rolling_shot = {
  init(B) { if (this.bq.mods.start) B.bqd.wait = 2; if (this.bq.mods.gutter) N.rolling_shot.bowl.call(this, B); },
  bowls(B) { return this.bqProps(B, 'iron_bowl'); },
  bowl(B) {
    if (N.rolling_shot.bowls.call(this, B).length >= BOWLS) return;
    const p = this.bqParty(), v = p.length && this.rng.pick(p);
    if (!v) return;
    const way = wayOf(v.x - B.x, v.z - B.z), [ux, uz] = WAYS[way];
    const b = this.bqSpawn(B, 'iron_bowl', [B.x + ux * 2, B.z + uz * 2], { r: 1, aiTarget: true, text: `${B.name} bowls. A ball of black iron thunders out along the marked path.` });
    if (b) b.way = wayOf(v.x - b.x, v.z - b.z);
  },
  // the cells ahead of a ball, as far as it goes: it stops before a wall, and leaves the green at the edge of the field
  ahead(b) {
    const [ux, uz] = WAYS[b.way], out = [];
    for (let i = 1; i <= ROLL; i++) { const x = b.x + ux * i, z = b.z + uz * i; if (!this.inside(x, z) || this.grid.blocked[this.idx(x, z)]) break; out.push([x, z]); }
    return out;
  },
  gone(b, text) { b.alive = false; this.emit({ type: 'death', uid: b.uid, text }); },
  roll(B, b, by) {
    const [ux, uz] = WAYS[b.way], from = [b.x, b.z], path = [from];
    const done = () => { if (path.length > 1) this.emit({ type: 'push', uid: b.uid, path: path.slice() }); };
    for (let i = 0; i < ROLL && b.alive; i++) {
      const x = b.x + ux, z = b.z + uz;
      if (!this.inside(x, z) || this.grid.blocked[this.idx(x, z)]) { done(); N.rolling_shot.gone.call(this, b, 'The ball rolls off the green.'); return; }
      const v = this.unitAt(x, z);
      if (v === B) {
        done();
        N.rolling_shot.gone.call(this, b, `The ball comes back to ${B.name}.`);
        this.emit({ type: 'callout', uid: B.uid, label: 'Strike!', text: `The ball rolls straight into ${B.name}'s shins.` });
        this.bqSay(B, this.rng.pick(['OW! Oh, well bowled!', 'My TOES!', 'Ha! Just like my sister!']));
        this.bqHit(B, pct(B, 0.07), 'true', by || B);
        if (B.alive) this.bqForce(B, 'def_down', 2, 0.3, B);
        return;
      }
      if (v?.prop) { done(); N.rolling_shot.gone.call(this, b, 'The ball cracks against another, and comes apart.'); return; }
      if (v) {
        done(); path.length = 0; path.push([b.x, b.z]);
        this.bqHit(v, pct(v, 0.17), 'blunt', B, `The ball runs ${v.name} down.`);
        // over they go, to one side of it
        if (v.alive) { const s = this.rng.chance(0.5) ? 1 : -1; if (!this.bqStep(v, -uz * s, ux * s) && !this.bqStep(v, uz * s, -ux * s)) { N.rolling_shot.gone.call(this, b, `The ball stops against ${v.name}.`); return; } }
      }
      b.x = x; b.z = z; path.push([x, z]);
    }
    done();
  },
  turn(B) {
    for (const b of N.rolling_shot.bowls.call(this, B)) if (b.alive) N.rolling_shot.roll.call(this, B, b);
    if (!B.alive || this.state !== 'active') return;
    if (B.bqd.wait > 0) { B.bqd.wait--; this.emit({ type: 'text', uid: B.uid, text: `${B.name} is still telling everybody about your throw.` }); return; }
    if (B.bqd.turns % 2 === 1 || !N.rolling_shot.bowls.call(this, B).length) { N.rolling_shot.bowl.call(this, B); this.bqSay(B, this.rng.pick(['Mind your backs!', 'Here she comes, my ducks!', 'Down the MIDDLE!'])); }
  },
  dmg(B, t, n, dtype, src, o) {
    if (t.mid !== 'iron_bowl' || t.summoner !== B.uid) return n;
    if (!src || o.dot || t.bqRung === this.turnKey) return 0; // one roll for a blow, however many times it lands
    t.bqRung = this.turnKey;
    if (src.x === t.x && src.z === t.z) return 0;
    t.way = wayOf(t.x - src.x, t.z - src.z);
    this.emit({ type: 'react', react: 'peal', uid: t.uid, text: `${src.name} sends the ball rolling.` });
    this.bqPending = [...(this.bqPending || []), () => { if (t.alive) N.rolling_shot.roll.call(this, B, t, src); }];
    return 0;
  },
  marks(B) {
    const out = [];
    for (const b of N.rolling_shot.bowls.call(this, B)) for (const [x, z] of N.rolling_shot.ahead.call(this, b)) out.push({ x, z, type: 'bmark' });
    return out;
  },
  aiBlow(B, u, t, ab, e) {
    if (t.mid !== 'iron_bowl' || t.summoner !== B.uid) return e;
    if (t.bqRung === this.turnKey) return -5;
    const [ux, uz] = WAYS[wayOf(t.x - u.x, t.z - u.z)];
    for (let i = 1; i <= ROLL; i++) {
      const v = this.unitAt(t.x + ux * i, t.z + uz * i);
      if (!v) continue;
      return v === B ? B.maxHp * 0.07 + this.dps(B) * 0.5 : v.prop ? 0 : v.side === u.side ? -v.maxHp * 0.17 : -5;
    }
    return -5;
  },
  aiCell(B, u, x, z) { return N.rolling_shot.bowls.call(this, B).some((b) => N.rolling_shot.ahead.call(this, b).some(([a, c]) => a === x && c === z)) ? u.maxHp * 0.17 : 0; },
};

export const GUN_RULES = N;
