// Trap Trick's places as somewhere to walk in this game (the owner's Trap Trick, ported): Thistlewick's market town,
// Reiner's farm outside it, the Mage Academy on its hill, and her Wonder Garden. Each is a map of its own
// (world/thistlewick.js: a flat floor of unseen ground under her scene). This draws her scene over it (tt/land.js),
// keeps whoever walks there to where her game lets them walk (tt/walk.js, through game/physics.js's `after`), and runs
// her townsfolk, hens, doors, signs and the ways in and out. None of her story or her battles comes with them.
//
//   const loaded = await loadTT('town');
//   game.tt = new TTLand(game, 'town', loaded);   // with game.world already the place's own World
//   game.tt.update(dt);                           // each frame, after the camera
//   game.tt.lookAhead(pos, yaw) / game.tt.use(t)  // what E does here
//   game.tt.dispose();
import { loadPlace, TTStage } from '../tt/land.js';
import { TTPlace, TTFolk, TTHens, ease } from '../tt/walk.js';
import { TTFolkView, hensOf, poseHens } from '../tt/ttfolk.js';
import { TT_PLACES, TT_Y } from '../world/thistlewick.js';
import { hourOf } from '../sim/time.js';

const TAU = Math.PI * 2;
const wrap = (a) => { a = (a + Math.PI) % TAU; return a < 0 ? a + TAU - Math.PI : a - Math.PI; };
const clampf = (v, a, b) => (v < a ? a : v > b ? b : v);

// the farm's kitchen (farm.js: 600, 0, 7.2 by 5.57): where one may walk in it, and its door in the north wall
const KITCHEN = { walk: [[596.5, -2.7, 603.5, 2.7]], door: [601.73, -2.784], h: 2.688 };
// the farm's hen run (stage.gd _hen: a pen round marks.hens)
const henPen = ([hx, hz]) => [hx - 1.7, hz - 1, hx + 1.6, hz + 0.9];

// Who the townsfolk are, by what they do (town.gd's jobs; the three who cry their wares by what they sell)
const HAWKERS = { 3: 'the fruit seller', 4: 'the fishmonger', 6: 'the flower seller' };
const ROLES = { knead: 'the baker', tray: "the baker's boy", hammer: 'the smith', fold: 'the cloth merchant', shop: 'a shopper', patrol: 'the town guard',
  run: 'a child', strum: 'the minstrel', chop: 'the woodcutter', sweep: 'the innkeeper', read: 'a woman reading', sit: 'an old man', carry: 'the water carrier', sack: "the miller's man" };
export const roleOf = (n) => (n.job === 'hawk' ? HAWKERS[n.i] || 'a stallholder' : ROLES[n.job] || 'one of the townsfolk');

// The Academy's library (campus.gd BOOKS): a book off the shelves at random
export const BOOKS = [
  ['The Seven Crafts', 'Kindling for light and flame. Tides for water. Breath for wind. Stone for earth. Mending for what is hurt, and Wards for what must not be. The seventh is Calling, and the chapter on it has been neatly cut out.'],
  ['On Ranks', 'A mage is first a Spark, if they can make one. Then Candle, if it stays. Lantern, Hearth and Beacon follow. There have been nine Stars. One may be a Hearth in Mending and no more than a Spark in Stone; most are.'],
  ['Of Chanting', 'A beginner speaks the whole incantation. A Lantern may speak half. A Beacon moves their lips. There are said to be some who need neither word nor gesture, but it is bad manners to stare and worse to ask.'],
  ['A Short Account of the Frost', 'For a hundred years the north of the Vale lay under ice. The first mages walked the passes hanging lanterns so that others could follow. That road is the Lantern Road. Not all of them are out.'],
  ['Peoples of the Vale and Beyond', 'The horned folk of the Skarn, who count wealth in firewood. The Brackwood folk, sharp of ear. The lake people of Ilvane, who live long and are late for everything. The traders of Sarrow. And farmers, who feed all of them and are seldom in books.'],
  ["The Roadwardens' League", "Any town of size has a League house, with a board of work. Wardens are ranked by the roads they may walk alone: Lane, Highway, Pass and Wild. Mages are paid double, and buried at the League's expense."],
  ['Coinage', "Ten coppers to the silver, twenty silvers to the crown. A term at the Academy is two crowns. A good cow is three. (Someone has written in the margin: 'the cow also gives milk'.)"],
  ['Stage Magic and Other Frauds', "The conjuror has no mana at all. A card, a coin, a scarf, a smile; he makes you look at one hand while the other does the work. It is a low art. (In the margin, in violet ink: 'Says who?')"],
  ['House Rules, Owl House', 'Boots on the mat. No flames above the first stair. The owl over the door answers one question a term. Do not waste it, as I did. Signed, a former pupil.'],
  ['Orlind the Slow', 'The founder had no gift. He was refused by four masters. He came back to each of them, in order, and asked again.'],
];
export const TIMETABLE = '7:00 AM    Rising bell. Breakfast\n8:30 AM    Incantation, Lecture Hall 1A  (ground floor, west)\n10:00 AM    Break\n10:45 AM    History, Room 2A  (first floor, west)\n12:00 PM    Dinner, the Refectory  (ground floor, east)\n1:00 PM    Herblore, the Glasshouse  (east lawn)\n2:15 PM    Break\n3:00 PM    Practice, the Yard  (west lawn)\n4:15 PM    Free time\n6:30 PM    Supper\n9:00 PM    Lights out\n\nBoys board at Owl House, girls at Hare House. Anyone found in the pond after dark will be asked why.';

/** Her place's baked files (tools/bake_tt.mjs), loaded once. */
export const loadTT = (name, base = 'assets/tt/') => loadPlace(name, base);
// its overhead map (tools/tt_map.mjs), for the map screen and the mini-map
function mapPicture(name, base = 'assets/tt/') {
  if (typeof Image === 'undefined') return null;
  return new Promise((ok) => { const img = new Image(); img.onload = () => ok(img); img.onerror = () => ok(null); img.src = base + name + '_map.jpg'; });
}

// A black veil over the screen, for the moment between two of her places (her game fades through black too).
function veil(on, ms = 350) {
  if (typeof document === 'undefined') return Promise.resolve();
  let v = document.getElementById('ttVeil');
  if (!v) { v = document.createElement('div'); v.id = 'ttVeil'; v.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:60;transition:opacity .35s linear'; document.body.appendChild(v); }
  v.style.transitionDuration = ms + 'ms';
  requestAnimationFrame(() => { v.style.opacity = on ? '1' : '0'; });
  return new Promise((ok) => setTimeout(ok, ms + 30));
}

export class TTLand {
  /** game: the Game; name: 'town', 'farm', 'academy' or 'garden'; loaded: what loadTT gave */
  constructor(game, name, loaded) {
    this.g = game; this.name = name; this.def = TT_PLACES[name]; this.data = loaded.data || {};
    [this.ox, this.oz] = this.def.O;
    this.place = new TTPlace(name, this.data, name === 'farm' ? KITCHEN.walk : []);
    this.stage = new TTStage(loaded, game.r.scene, { offset: [this.ox, TT_Y, this.oz] });
    this.t = 0;
    // the doors' leaves, as she placed them (stage.gd _doors: door_<id>_<k>), and the town's hatch and cat
    this.leafs = {};
    for (const id in this.place.doors) {
      const L = [];
      for (let k = 0; k < (this.place.doors[id].leafs || 0); k++) { const g = this.stage.named[`door_${id}_${k}`]; if (g) L.push({ g, ry: g.rotation.y }); }
      this.leafs[id] = L;
    }
    const N = this.stage.named;
    this.hatch = N.door_leaf ? { g: N.door_leaf, ry: N.door_leaf.rotation.y, open: 0, want: 0 } : null;
    this.cat = N.cat_head ? { g: N.cat_head, ry: N.cat_head.rotation.y, look: 0 } : null;
    this.rings = [N.summon_outer, N.summon_inner].filter(Boolean);
    this.floats = [];
    for (let i = 0, s = 3; N['float_' + i]; i++) { s = (s * 1664525 + 1013904223) >>> 0; const f = N['float_' + i]; this.floats.push({ g: f, y0: f.position.y, ph: (s / 4294967296) * TAU, spin: (0.08 + ((s >>> 8) % 1000) / 10000) * (i % 2 ? 1 : -1) }); }
    // Thistlewick's townsfolk, and the hens (the town's by the fountain street; the farm's in their run)
    if (name === 'town' && this.data.npcs?.length) { this.folk = new TTFolk(this.place, this.data.npcs, 7); this.folkView = new TTFolkView(this.folk, this.stage.root); }
    const hens = hensOf(this.stage);
    if (hens.length) {
      this.hens = name === 'farm' ? new TTHens(this.place, hens, henPen(this.data.marks?.hens || [-10.6, 12.6]), { seed: 11, flee: 1.1, pen: true })
        : new TTHens(this.place, hens, [-2.4, 16.5, 2.4, 26], { seed: 5, flee: 1.6 });
    }
    // the Wonder Garden's circle: you must step out of it before it will take you back
    this.outOfCircle = false;
    // where her ground is drawn: the world's own floor stays unseen under it (data/blocks.js TT_GROUND)
    game.world.after = (body, prev, wasGround) => this.after(body, prev, wasGround);
    mapPicture(name)?.then((img) => { if (img && game.tt === this) game.world.gen.setPicture?.(img); });
  }
  // ---------------------------------------------------------------- coordinates
  local(p) { return { x: p.x - this.ox, y: p.y - TT_Y, z: p.z - this.oz }; }
  world(x, y, z) { return { x: x + this.ox, y: y + TT_Y, z: z + this.oz }; }
  // ---------------------------------------------------------------- moving (physics.js moveBody, at its end)
  after(body, prev, wasGround) {
    const p = body.pos, q = this.local(p), pv = this.local(prev);
    const r = this.place.step(q, pv, wasGround, body.vel?.y || 0, 0.3);
    p.x = r.x + this.ox; p.z = r.z + this.oz;
    if (!Number.isNaN(r.y) && r.ground) {
      p.y = r.y + TT_Y;
      if (body.vel && body.vel.y < 0) body.vel.y = 0;
      body.onGround = true; body.fallSpeed = 0;
    }
  }
  // ---------------------------------------------------------------- the camera (field.gd: walls bring it in closer)
  /** How far back the camera may sit along dir from target (scene coordinates), at most d. */
  camLimit(target, dir, d) {
    const P = this.place, t = this.local(target);
    // her camera sat close enough for 14 looks along the way; this one sits further back, so it looks every 0.2 m
    // (or it steps over a wall as thin as hers, out through a shut door)
    const n = Math.max(14, Math.ceil(d / 0.2));
    for (let i = 1; i <= n; i++) {
      const k = (i / n) * d, x = t.x + dir.x * k, y = t.y + dir.y * k, z = t.z + dir.z * k;
      // (the town: her camera stays over the streets below the eaves, as in main.gd _update_camera)
      if (P.solid(x, y, z) || (P.kind === 'town' && y < 10.5 && !P.inside(x, z, 0.25)) || this.walled(t, x, y, z)) return Math.max(((i - 1) / n) * d, Math.min(d, 0.6));
    }
    return d;
  }
  // the farm's kitchen has no walls the camera knows of (farm.js draws them; you are kept in by where you may walk):
  // inside it, the camera stays inside it too, under its ceiling
  walled(t, x, y, z) {
    if (this.name !== 'farm' || t.x < 500) return false;
    const [x0, z0, x1, z1] = KITCHEN.walk[0];
    return y > KITCHEN.h - 0.25 || x < x0 - 0.05 || x > x1 + 0.05 || z < z0 - 0.05 || z > z1 + 0.05;
  }
  night() { const h = hourOf(this.g.S.t); return h < 6 || h >= 21; }
  hasHer() { return (this.g.S.party || []).includes('trap_trick') || this.g.S.player?.guest === 'trap_trick'; } // (or you are her: sim/asguest.js)
  // ---------------------------------------------------------------- each frame
  update(dt) {
    const g = this.g, pos = g.player.body.pos, her = this.local(pos), cam = this.local(g.r.camera.position);
    this.t += dt;
    const P = this.place;
    // doors open for whoever comes up to them (you, and those with you), and shut again behind
    P.nudgeDoors(her.x, her.y, her.z);
    for (const e of g.entities?.list || []) if (e.kind === 'comp' && e.body) { const c = this.local(e.body.pos); P.nudgeDoors(c.x, c.y, c.z); }
    const shut = {};
    for (const id in P.doors) shut[id] = P.doors[id].open;
    P.updateDoors(dt);
    for (const id in P.doors) {
      const d = P.doors[id], L = this.leafs[id];
      if (shut[id] === 0 && d.open > 0) g.sfx?.('door');
      const a = ease(d.open) * 1.8;
      L.forEach((l, k) => { l.g.rotation.y = l.ry + a * (k === 0 ? 1 : -1); });
    }
    // the townsfolk go about their day (abed at night, all but the watch)
    if (this.folk) {
      this.folk.update(dt, her, this.night());
      if (!this.folkBuilt) this.folkBuilt = this.folkView.build(4);
      this.folkView.update(dt, cam);
    }
    if (this.hens) { this.hens.update(dt, her, this.t); poseHens(this.stage, this.hens); }
    // the alley's hatch (town.gd: it swings up as she goes down through it) and the cat on the wall, who watches you
    if (this.hatch) {
      const h = this.hatch;
      h.open += clampf(h.want - h.open, -dt / 0.6, dt / 0.6);
      h.g.rotation.set(-ease(h.open) * 1.85, h.ry, 0, 'YXZ');
    }
    if (this.cat) {
      const c = this.cat, cp = c.g.position, door = this.data.door;
      const near = door ? Math.hypot(her.x - door.x, her.z - door.z) : 99;
      const want = near < 7 ? clampf(wrap(Math.atan2(her.x - cp.x, her.z - cp.z) - c.ry), -1.3, 1.3) : 0;
      c.look += (want + Math.sin(this.t * 0.7) * 0.08 - c.look) * (1 - Math.exp(-4 * dt));
      c.g.rotation.y = c.ry + c.look;
    }
    // the garden: its circle's rings turn opposite ways; the giant cards float over it
    if (this.rings.length === 2) { this.rings[0].rotation.y += dt * 0.18; this.rings[1].rotation.y -= dt * 0.3; }
    for (const f of this.floats) { f.g.position.y = f.y0 + Math.sin(this.t * 0.6 + f.ph) * 0.45; f.g.rotation.y += dt * f.spin; }
    if (this.name === 'garden' && Math.hypot(her.x, her.z) > 2.6) this.outOfCircle = true;
    this.stage.update(g.r.camera.position, dt);
  }
  // ---------------------------------------------------------------- what E does here
  /** The thing before you here, as Game.lookAhead's targets: { label, tt: {...} }, or null. */
  lookAhead(pos, yaw) {
    const q = this.local(pos), P = this.place, D = this.data;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    // townsfolk you face, near enough to talk to
    if (this.folk) {
      const n = this.folk.near(q.x + fx * 0.5, q.z + fz * 0.5, 1.9);
      if (n) return { label: `Talk to ${roleOf(n)}`, tt: { talk: n } };
    }
    if (this.name === 'town') {
      if (D.door && Math.hypot(q.x - D.door.x, q.z - D.door.z) < 1.3) return { label: this.hasHer() ? 'Go down through the door in the ground' : 'Look at the hatch in the ground', tt: { hatch: true } };
      if (q.z > 28.6 && Math.abs(q.x) < 3.2) return { label: 'Leave Thistlewick by the south road', tt: { south: true } };
      if (q.x > 59.5 && Math.abs(q.z) < 2) return { label: 'Walk up to the Mage Academy', tt: { go: 'academy', from: 'town' } };
    }
    if (this.name === 'farm') {
      if (Math.hypot(q.x - D.door[0], q.z - D.door[1]) < 1.6) return { label: 'Go into the farmhouse kitchen', tt: { to: TT_PLACES.farm.arrive.kitchenIn } };
      if (Math.hypot(q.x - KITCHEN.door[0], q.z - KITCHEN.door[1]) < 1.2) return { label: 'Go out into the yard', tt: { to: TT_PLACES.farm.arrive.kitchenOut } };
      const hearth = D.marks?.hearth;
      if (hearth && Math.hypot(q.x - hearth[0], q.z - hearth[1]) < 1.7) return { label: 'Sit by the hearth a while (1 hour)', tt: { hearth: true } };
      const hp = D.marks?.hens;
      if (hp && this.hens && Math.hypot(q.x - hp[0], q.z - hp[1]) < 3.2) return { label: 'Scatter grain for the hens', tt: { feed: true } };
      if (q.z > 19.6 && q.x > -1.5 && q.x < 2.5) return { label: 'Walk down the road to Thistlewick', tt: { go: 'town', from: 'farm' } };
    }
    if (this.name === 'academy') {
      if (q.z > 43.8 && Math.abs(q.x) < 2.4) return { label: 'Walk down the hill to Thistlewick', tt: { go: 'town', from: 'academy' } };
      // her signs (campus.gd sign_use): what one reads or opens there
      let best = null, bd = 1e9;
      for (const s of D.signs || []) {
        if (Math.abs(s.y - q.y) > 1.3) continue;
        const d = Math.hypot(q.x - s.x, q.z - s.z);
        if (d < s.r && d < bd && !(s.id === 'board')) { bd = d; best = s; }
      }
      if (best) return { label: best.label, tt: { sign: best } };
      // a locked door: it tells you why
      const d = P.nearDoor(q.x, q.y, q.z, 1.4);
      if (d && d.locked) return { label: `Try the door${d.label ? ': ' + d.label : ''}`, tt: { locked: d } };
    }
    if (this.name === 'garden' && this.outOfCircle && Math.hypot(q.x, q.z) < 2.2) return { label: 'Step into the circle: back to Thistlewick', tt: { circle: true } };
    return null;
  }
  use(t) {
    const g = this.g, T = t.tt, ui = g.ui;
    if (T.talk) { this.folk.talk(T.talk); if (typeof document === 'undefined' || !this.folkView) ui.toast(`${roleOf(T.talk)}: "${T.talk.said}"`, 4000); return; }
    if (T.go) return this.walkTo(T.go, T.from);
    if (T.to) return this.through(T.to);
    if (T.south) {
      return ui.choice('The south road out of Thistlewick.', [
        { label: "Walk on to Reiner's farm", fn: () => this.walkTo('farm', 'town') },
        { label: `Take the trail back to the borderlands (${g.ttTrailHours()} hours)`, fn: () => g.leaveTT() },
        { label: 'Stay in town', fn: () => {} },
      ]);
    }
    if (T.hatch) {
      if (!this.hasHer()) return ui.message('A hatch in the ground', 'A little wooden hatch set into the cobbles at the end of the alley, with a warm light coming up through the cracks. It will not move for you. Whoever it opens for, it is not you.');
      return this.toGarden();
    }
    if (T.circle) return this.fromGarden();
    if (T.feed) {
      const p = g.player.body.pos, q = this.local(p), yaw = g.player.yaw;
      this.hens.feed(q.x + Math.sin(yaw) * 1.1, q.z + Math.cos(yaw) * 1.1);
      g.sfx?.('gather');
      return ui.toast('You scatter a handful of grain. The hens come running.');
    }
    if (T.hearth) { ui.toast('You sit by the hearth and warm your hands.'); g.rest?.(1, false, 'hearth'); return; }
    if (T.locked) return ui.toast(T.locked.locked, 4500);
    if (T.sign) return this.sign(T.sign);
  }
  // campus.gd sign_use
  sign(s) {
    const g = this.g, ui = g.ui;
    switch (s.id) {
      case 'timetable': return ui.message('First Year Timetable', TIMETABLE);
      case 'books': { const b = BOOKS[Math.floor(Math.random() * BOOKS.length)]; return ui.message(b[0], b[1]); }
      case 'owl': return this.through(this.node('owl_door', Math.PI));
      case 'hare': return this.through(this.node('hare_door', Math.PI));
      case 'owl_out': return this.through(this.node('dW', Math.PI / 2));
      case 'hare_out': return this.through(this.node('dE', -Math.PI / 2));
      case 'sleep': {
        const h = hourOf(g.S.t);
        if (h >= 7 && h < 18) return ui.toast(h < 9 ? 'The rising bell has rung. Up you get.' : "It's the middle of the day.");
        const till = (7 - h + 24) % 24 || 24;
        return ui.choice(`Sleep here until morning? (${Math.round(till)} hours)`, [{ label: 'Sleep', fn: () => g.rest?.(till, true, 'bed') }, { label: 'Not yet', fn: () => {} }]);
      }
      default:
        if (!s.text) return;
        if (s.text.length > 60) return ui.message(s.label.replace(/^(Look at|Read) (the )?/, '').replace(/^./, (c) => c.toUpperCase()), s.text);
        return ui.toast(s.text, 4500);
    }
  }
  node(id, yaw) { const D = this.data, n = D.nodes?.[D.nodeId?.[id]]; return n ? [n[0], n[2], yaw, n[1]] : null; }
  // ---------------------------------------------------------------- going about her places
  /** Through a door in this place: [x, z, yaw (, y)] in her metres, through black. */
  async through(to) {
    if (!to || this.busy) return;
    const g = this.g;
    this.busy = true;
    g.sfx?.('door');
    await veil(true, 350);
    if (g.tt === this) this.put(to);
    await veil(false, 400);
    this.busy = false;
  }
  put([x, z, yaw, y = 0]) {
    const g = this.g, p = g.player.body.pos, w = this.world(x, y, z);
    p.x = w.x; p.y = w.y + 0.02; p.z = w.z;
    g.player.body.vel = { x: 0, y: 0, z: 0 };
    g.player.yaw = yaw;
    if (g.camera) g.camera.yaw = yaw + Math.PI;
    g.camSmooth = null;
    for (const e of g.entities?.list || []) if (e.kind === 'comp' && e.body) { e.body.pos.x = p.x - Math.sin(yaw) * 1.2; e.body.pos.y = p.y; e.body.pos.z = p.z - Math.cos(yaw) * 1.2; }
  }
  /** To another of her places (on foot: the town, the farm and the Academy are a few minutes apart). */
  async walkTo(place, from) {
    if (this.busy) return;
    this.busy = true;
    await veil(true, 400);
    const ok = await this.g.enterTT(place, TT_PLACES[place].arrive[from], { minutes: 10 });
    await veil(false, 450);
    if (!ok) this.busy = false;
  }
  // main.gd _travel: down through the hatch into her garden (it swings up, she goes in a puff of cards, a fade; then
  // the circle brings her in), and back out of the circle to the alley, where the hatch falls shut behind her
  async toGarden() {
    if (this.busy) return;
    const g = this.g;
    this.busy = true;
    if (this.hatch) this.hatch.want = 1;
    await new Promise((ok) => setTimeout(ok, 500));
    g.sfx?.('vanish');
    await veil(true, 350);
    const ok = await g.enterTT('garden', TT_PLACES.garden.arrive.town, { minutes: 0 });
    g.sfx?.('summon');
    await veil(false, 450);
    if (!ok) { this.busy = false; if (this.hatch) this.hatch.want = 0; }
  }
  async fromGarden() {
    if (this.busy) return;
    const g = this.g;
    this.busy = true;
    g.sfx?.('vanish');
    await veil(true, 350);
    const d = TT_PLACES.town.arrive.garden;
    const ok = await g.enterTT('town', d, { minutes: 0 });
    if (ok && g.tt?.hatch) { g.tt.hatch.open = 1; g.tt.hatch.want = 0; }
    await veil(false, 450);
    if (!ok) this.busy = false;
  }
  dispose() {
    if (this.g.world?.after) this.g.world.after = null;
    this.folkView?.dispose();
    this.stage.dispose();
  }
}
