// The mini-map in the corner of the screen, and the town view on the Map tab. Both are drawn from the blocks of
// the world itself (the top block of every column, shaded by height), so streets, roofs, walls, water and fields
// show as they are, edits included. The mini-map marks you, your companions, people, monsters, your wagons, your
// house, quest targets (an arrow at the rim when they are further off) and the places that trade or serve:
// smithy, armoury, the fence, inns, the guild and so on. The town view names them, with what each buys and when
// someone is there to serve you.
import { BLOCKS, B } from '../data/blocks.js';
import { idx, computeTop } from '../world/gen.js';
import { PLACES, settlementAt } from '../world/geo.js';
import { SHOPS, CATEGORIES } from '../sim/society.js';
import { scheduleFor, clerkName, workOf } from '../sim/npcs.js';
import { PREMISES, CLERK_HOURS, hiredClerk } from '../rpg/careers.js';
import { MONSTERS } from '../data/monsters.js';
import * as Q from '../sim/quests.js';
import * as H from '../sim/hunting.js';
import * as KT from '../sim/contracts.js';
import * as SAV from '../sim/savior.js';
import { ITEMS } from '../data/items.js';
import { plural } from '../rpg/combat.js';
import * as WAR from '../rpg/war.js';
import * as TR from '../rpg/travel.js';
import { REGIONS } from '../data/regions.js';
import { profileOf } from '../render/quality.js';
import { fmtHour } from '../sim/time.js';
import { cineTargets } from '../cine/world.js';
import { placeAt as mentorPlaceAt, markOf } from '../sim/mentors.js';
import { groundAt } from '../data/mentors.js';
import { waitMap } from '../rpg/horses.js';
import { spotsOn, SPOT_COL } from '../sim/sightings.js';

const CS = 32;
const rgb = (hex) => { const v = parseInt(String(hex || '#000').slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
const TOP = BLOCKS.map((b) => (b ? rgb(b.top) : [0, 0, 0]));
const WATER = [52, 96, 156];

// One chunk's columns as pixels: the top block's colour, lit from the north-west by the step to the next column
// and a little brighter the higher it stands; water over whatever lies under it, darker the deeper.
function paintChunk(c, data, stride, ox, oz) {
  const d = c.data, top = c.top;
  for (let lz = 0; lz < CS; lz++) for (let lx = 0; lx < CS; lx++) {
    const y = top[lz * CS + lx];
    let col = TOP[d[idx(lx, y, lz)]] || TOP[B.STONE];
    let w = 0;
    for (let yy = y + 1; yy < y + 12 && d[idx(lx, yy, lz)] === B.WATER; yy++) w++;
    const yn = lx && lz ? top[(lz - 1) * CS + lx - 1] : lx ? top[lz * CS + lx - 1] : lz ? top[(lz - 1) * CS + lx] : y;
    let f = 0.86 + Math.min(0.24, Math.max(-0.1, (y - 26) * 0.012));
    f *= 1 + Math.max(-0.28, Math.min(0.28, (y - yn) * 0.14));
    const i = ((oz + lz) * stride + ox + lx) * 4;
    if (w) { const k = Math.max(0.45, 1 - w * 0.09); col = [WATER[0] * k + col[0] * 0.12, WATER[1] * k + col[1] * 0.12, WATER[2] * k + col[2] * 0.12]; f = 1; }
    data[i] = col[0] * f; data[i + 1] = col[1] * f; data[i + 2] = col[2] * f; data[i + 3] = 255;
  }
}

// What a building is for, by its kind or by the shop of whoever works there. glyph: the letter on the map.
const KIND = {
  guild: ['Adventurers\' Guild', 'G', 'guild'], inn: ['Inn', 'I', 'inn'], temple: ['Temple', 'T', 'temple'], hall: ['City Hall', 'H', 'hall'],
  barracks: ['Barracks', 'B', 'hall'], den: ['The Den (fence)', 'D', 'den'], smithy: ['Smithy', 'S', 'trade'], apothecary: ['Apothecary', 'P', 'trade'],
  magic: ['Magician Guild', 'M', 'trade'], stable: ['Stable & coach', 'R', 'trade'],
};
const SHOP_GLYPH = { smith: 'S', armor: 'A', general: '$', village: '$', alchemy: 'P', magic: 'M', fence: 'D', cloth: 'C', herbs: 'P', food: 'F', inn_cheap: 'I', inn_fine: 'I', inn_road: 'I', temple: 'T' };
export const CAT_COLOR = { trade: '#e8c060', inn: '#f09a50', guild: '#7ab8ff', temple: '#f4f0e0', hall: '#b8b0a0', den: '#c08af0', city: '#e8c060', home: '#7ad0ff' };
// When someone is there to serve you: the half-hours of the day they are awake in this building (at work, or at
// home when they live over the shop), as "07:30–19:00, 21:00–22:30".
export function hoursAt(n, b, flags = {}) {
  if (!n) return '';
  const at = [];
  for (let k = 0; k < 48; k++) {
    const s = scheduleFor({ ...n, away: false }, k / 2 + 0.01, 1, flags);
    at.push(s.act !== 'sleep' && (s.anchor === 'work' || (s.anchor === 'home' && n.home === b)));
  }
  if (at.every(Boolean)) return 'day and night';
  const f = (k) => fmtHour((k % 48) / 2);
  const out = [];
  for (let k = 0; k < 48; k++) {
    if (!at[k] || at[(k + 47) % 48]) continue; // the start of a stretch
    let e = k; while (at[(e + 1) % 48] && e - k < 47) e++;
    out.push(`${f(k)}–${f(e + 1)}`);
  }
  return out.join(', ');
}
// The places that trade or serve in this world (the borderlands, or a foreign city's landmarks): where their door
// is, what they are called, what they buy, who keeps them and when.
export function services(g) {
  const plan = g.world.plan, S = g.S, out = [];
  if (g.city) {
    for (const l of plan.meta[g.city.region]?.landmarks || []) out.push({ x: l.x, z: l.z, name: l.short || l.name, glyph: '•', cat: 'city' });
    return out;
  }
  const staff = {};
  for (const n of Object.values(S.npcs)) {
    if (!n.alive || n.city) continue;
    const b = workOf(n) ? workOf(n).split(':')[0] : n.shop ? n.home : null; // a village shopkeeper serves from home
    if (!b) continue;
    if (n.shop || n.role === 'innkeeper' || n.role === 'receptionist' || n.role === 'priest' || n.role === 'stablemaster') (staff[b] ||= []).push(n);
  }
  for (const [id, b] of Object.entries(plan.buildings)) {
    if (!b.door) continue;
    const keeper = (staff[id] || []).find((n) => n.shop) || (staff[id] || [])[0];
    const shop = keeper?.shop && SHOPS[keeper.shop];
    let k = KIND[b.kind];
    if (b.kind === 'shop' || b.kind === 'shopfront') k = null;
    if (shop && (!k || k[2] === 'trade')) k = [shop.name, SHOP_GLYPH[keeper.shop] || '$', 'trade'];
    if (!k) continue;
    const name = b.kind === 'inn' && shop && shop.name !== 'Innkeeper' ? shop.name : k[0];
    out.push({ id, x: b.door.x, z: b.door.z, name, glyph: (shop && SHOP_GLYPH[keeper.shop]) || k[1], cat: k[2], place: b.place,
      buys: shop?.buys?.length ? shop.buys.map((c) => CATEGORIES[c] || c) : null, keeper: keeper?.name, hours: keeper ? hoursAt(keeper, id, S.flags) : '' });
  }
  // your own shops (rpg/careers.js), at the counter, and who stands behind it in shop hours (game/entities.js syncClerks)
  for (const [pid, sh] of Object.entries(S.biz?.shops || {})) {
    const at = plan.meta.clerks?.[pid];
    if (!at || !PREMISES[pid]) continue;
    const h = sh.clerk === 'hired' ? hiredClerk(pid, sh) : null, keeper = h ? `${clerkName(h.seed, h.sex)} (hired)` : sh.clerk ? S.companions[sh.clerk]?.name : null;
    out.push({ id: 'own_' + pid, x: at.x, z: at.z, name: pid === 'carne_corner' ? 'Your corner of the store' : PREMISES[pid].buy ? 'Your shop' : 'Your stall', glyph: '$', cat: 'trade', place: PREMISES[pid].place,
      keeper, hours: keeper ? `${fmtHour(CLERK_HOURS[0])} to ${fmtHour(CLERK_HOURS[1])}` : '', note: keeper ? 'Yours. Customers buy from it each day while someone minds it (Menu, Career).' : 'Yours. Nobody minds it, so nothing sells: hire a clerk or put a merchant of yours there (Menu, Career).' });
  }
  return out;
}
// Where your quests point: who to deliver to or collect from, the place to clear, the guild when a board job is
// ready to report, the person who asked when theirs is. Monsters you are hunting are marked where they stand.
// Where each active quest sends you, numbered as the map numbers them: [{ q, n, col, x, z, title, what, quarry,
// night, d, dir }]. Hunting and gathering jobs point at the nearest ground where the quarry is really found
// (sim/hunting.js, from the spawn rules), and carry the quarry so the map can shade all of its ground. A quest with
// nowhere on this map to point (while you walk a foreign city) has x = null; one to a land abroad points at the road
// off the map that leads there.
export const QUEST_COLS = ['#ffd24a', '#ff9a4a', '#b8f070', '#f08ad8', '#8ae0e8'];
// Where a quest marker goes on the Map tab (a 512-unit square; u is one screen pixel in it) so it does not cover one
// already there (dots: [x, y] of each): its own spot if that is free, else the nearest free one, side by side first
// (toward the middle of the map), then the rows above and below, up to five markers out. Never an endless search.
const SPREAD = (() => {
  const out = [];
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) out.push([i, j]);
  return out.sort((a, b) => Math.max(Math.abs(a[0]), Math.abs(a[1])) - Math.max(Math.abs(b[0]), Math.abs(b[1])) || Math.abs(a[1]) - Math.abs(b[1]) || Math.abs(a[0]) - Math.abs(b[0]) || a[0] - b[0] || a[1] - b[1]);
})();
export function spreadMarker(dots, x, y, u = 1) {
  const lo = 9 * u, hi = 512 - 9 * u, step = 15 * u, inward = x > 256 ? -1 : 1;
  const cl = (v) => Math.min(hi, Math.max(lo, v));
  for (const [i, j] of SPREAD) {
    const px = cl(x + i * inward * step), py = cl(y + j * step);
    if (!dots.some(([dx, dy]) => Math.hypot(dx - px, dy - py) < 13 * u)) return [px, py];
  }
  return [cl(x), cl(y)]; // a crowd of over a hundred: drawn on top of the others
}
export function questTargets(g) {
  const S = g.S, out = [], ctx = g.questCtx(), P = g.player.body.pos;
  const at = (npc) => { if (!npc) return null; const e = g.entities.npc.get(npc.id), own = !e && npc.mentor && !npc.city && groundAt(npc.mentor); if (own) return { x: own[0], z: own[1] }; return e ? { x: e.body.pos.x, z: e.body.pos.z } : PLACES[npc.place] || null; };
  const nm = (id) => S.npcs[id]?.name || 'them';
  const who = (q) => (q.giver === 'guild' ? 'the Adventurers\' Guild' : nm(q.giver));
  let n = 0;
  for (const q of S.quests) {
    if (q.state !== 'active') continue;
    const T = q.target || {}, ready = Q.questReady(q, ctx);
    let p = null, what = '', quarry = null, night = false, inTown = false;
    if (ready) { p = q.giver === 'guild' ? g.world.plan.buildings.er_guild?.door : at(S.npcs[q.giver]); what = `Report to ${who(q)}`; }
    else if (q.kind === 'clear') { p = g.entities.packs?.find(a => a.loc === T.loc)?.home || PLACES[T.loc] || null; what = `Clear ${PLACES[T.loc]?.name || 'the place'}`; }
    else if (q.kind === 'deliver') { p = at(S.npcs[T.npc]); what = `Deliver to ${nm(T.npc)}`; }
    else if (q.kind === 'collect') { p = at(S.npcs[T.npc]); what = `Collect from ${nm(T.npc)}`; }
    else if (q.kind === 'mentor') { // what a mentor asks (sim/mentors.js): the place, or the person
      const M = T.at && mentorPlaceAt(S, T.at), n2 = T.npc && S.npcs[T.npc];
      if (M && M.map === (g.city?.region || 'land')) { p = g.signs?.target(q) || (g.city && M.mark ? markOf(M, g.world.plan.meta[M.map]?.landmarks) : null); if (p) { p = { x: p.x, z: p.z }; inTown = !!g.city; } }
      if (p) { /* (where it lies, or goes) */ } else if (M && M.map === 'land' && M.x != null) p = { x: M.x, z: M.z }; else if (M && M.map !== 'land') { const e = REGIONS[M.map]?.edge || TR.edgeOf(M.map); if (e) p = PLACES[e]; } else if (n2 && !n2.city) p = at(n2);
      what = Q.questProgressText(q, ctx);
    }
    else if (q.kind === 'errand') what = `Take it to ${T.name}, on ${T.floorName} of the Great Tomb of Nazarick`;
    else if (q.kind === 'sound') { p = PLACES[T.place] || null; what = `Talk with ${T.n} people in ${PLACES[T.place]?.name || 'the place'}`; }
    else if (q.kind === 'scout') { p = PLACES.nazarick; what = 'Watch the tomb at night, from a distance'; }
    else if (q.kind === 'hunt' && KT.curStage(q)) { const st = KT.curStage(q); const gi = st.groups?.findIndex((_, i) => !q.killed.includes(i)) ?? -1;
      const pack = g.entities.packs?.find(p => p.contract === q.id + ':' + q.stage && p.gi === gi);
      p = pack?.home || (gi >= 0 ? KT.groupSite(st, gi) : st.site); what = `${st.note}, in ${st.site.where}`; } // a guild contract's spot (sim/contracts.js)
    else if (q.kind === 'saga' && q.saga === 'savior') { const t = SAV.targets(S, P.x, P.z)[0]; if (t) { p = t; what = t.what; } } // the coffer's next chain, its warden, or its lid
    else if (q.kind === 'abroad') { // a land beyond the map: point at the road off the map that leads there (rpg/travel.js EDGES)
      const edge = REGIONS[T.region]?.edge || TR.edgeOf(T.region), land = REGIONS[T.region]?.full || T.region;
      if (edge) { p = PLACES[edge]; what = `Take the ${PLACES[edge].name.replace(/ \(.*\)$/, '')} off the map to ${land}, and deliver ${ITEMS[T.item]?.name || 'it'} there`; }
    }
    else if (q.spawn) { p = q.spawn; what = q.title; }
    else if ((quarry = H.questQuarry(q))) {
      const ng = H.questGround(q, quarry, P.x, P.z, S.quests);
      if (ng) {
        const key = [ng.mid, ng.x, ng.z].join(':');
        const pack = ng.mid && g.entities.packs?.find(p => p.quarry === key);
        p = pack?.home || ng; night = ng.night;
        const names = quarry.forage ? ITEMS[quarry.item]?.name : [...new Set(quarry.mons.map((m) => plural(MONSTERS[m]?.name.replace(/ (Archer|Shaman|Warrior)$/, '') || '')))].slice(0, 3).join(', ');
        what = quarry.forage ? `${names} grows in ${ng.area}` : `${names} roam ${ng.area}${night ? ' by night' : ''}`;
        if (ng.mid) what += !pack && g.entities.quarrySeen?.has(key) ? ' · step 18 paces clear for another group' : ' · at the marker';
      }
    }
    if (p && g.city && !inTown) p = null;
    const col = QUEST_COLS[n % QUEST_COLS.length];
    const d = p ? Math.hypot(p.x - P.x, p.z - P.z) : null;
    out.push({ q, n: ++n, col, x: p ? p.x : null, z: p ? p.z : null, title: q.title, what, quarry, night, d, dir: p ? H.bearing(P.x, P.z, p.x, p.z) : null });
  }
  // the war on the Katze Plains (rpg/war.js): your army's camp until you have reported there, then the board in its
  // command pavilion while it has orders you can still march on
  const report = S.service?.orders?.camp && !S.service.orders.reported ? (S.service.army === 'empire' ? 'empire' : 'kingdom')
    : S.title?.levy?.choice === 'serve' && !S.title.levy.reported && !S.title.levy.done ? 'kingdom' : null;
  const side = WAR.warSide(S), open = side && WAR.warOn(S, S.t) && WAR.orders(S, side, S.t).some((o) => !o.why);
  if ((report || open) && !g.city) {
    const C = WAR.CAMPS[report || side], p = report ? { x: C.x, z: C.z } : { x: C.board[0], z: C.board[1] };
    out.push({ q: { id: 'war' }, n: ++n, col: QUEST_COLS[(n - 1) % QUEST_COLS.length], x: p.x, z: p.z, title: report ? 'Report at the war camp' : 'Battle orders',
      what: report ? `Report at ${C.name} on the Katze Plains` : `Orders posted in ${C.name}'s command pavilion`, quarry: null, night: false, d: Math.hypot(p.x - P.x, p.z - P.z), dir: H.bearing(P.x, P.z, p.x, p.z) });
  }
  // world events you have heard of and may still see (js/cine/world.js)
  for (const t of cineTargets(g)) out.push({ q: { id: 'cine_' + t.ev.id }, n: ++n, col: QUEST_COLS[(n - 1) % QUEST_COLS.length], x: t.x, z: t.z, title: t.title, what: t.what, quarry: null, night: false, d: t.d, dir: H.bearing(P.x, P.z, t.x, t.z) });
  // co-op: the players whose wanted posters you hold, where their trail is now (game/coopwanted.js)
  for (const t of g.coop?.wanted?.targets?.() || []) {
    const on = t.x != null;
    out.push({ q: { id: 'hunt_' + t.key }, n: ++n, col: QUEST_COLS[(n - 1) % QUEST_COLS.length], x: t.x, z: t.z, title: t.title, what: t.what, quarry: null, night: false, d: on ? Math.hypot(t.x - P.x, t.z - P.z) : null, dir: on ? H.bearing(P.x, P.z, t.x, t.z) : null });
  }
  return out;
}
// "about 140 paces south" (or "here").
export function howFar(t) {
  if (t.d == null) return '';
  if (t.d < (t.quarry?.forage ? H.CELL : 6)) return t.quarry?.forage ? 'you are in it' : 'here';
  return `about ${Math.max(10, Math.round(t.d / 10) * 10)} paces ${t.dir}`;
}

export class MiniMap {
  constructor(ui) {
    this.ui = ui; this.g = ui.g;
    this.el = document.createElement('div');
    this.el.className = 'minimap hidden';
    this.el.innerHTML = '<canvas></canvas><div class="mm-foot"><span class="mm-xz"></span><button class="mm-z" data-z="-1" aria-label="Zoom out">−</button><button class="mm-z" data-z="1" aria-label="Zoom in">+</button></div>';
    this.cv = this.el.querySelector('canvas');
    this.xz = this.el.querySelector('.mm-xz');
    this.tiles = new Map();
    this.cv.addEventListener('click', () => this.ui.openMenu('map'));
    this.el.querySelectorAll('[data-z]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const s = this.g.settings;
      s.minimapZoom = Math.max(0, Math.min(ZOOMS.length - 1, (s.minimapZoom ?? 1) + +b.dataset.z));
      this.g.saveSettings?.();
    }));
    ui.root.appendChild(this.el);
  }
  // One chunk's picture, kept until the chunk changes (an edit, a flag that rebuilds it).
  tile(c) {
    const k = c.cx + c.cz * 64, t = this.tiles.get(k);
    // Trap Trick's places (world/thistlewick.js): her own overhead picture, once it has loaded, for every chunk
    const tt = this.g.city?.tt ? this.g.city.gen.mapImage() : null;
    if (t && t.c === c && t.v === c.version && t.p === tt) return t.cv;
    const cv = t?.cv || document.createElement('canvas');
    cv.width = cv.height = CS;
    const x = cv.getContext('2d'), img = x.createImageData(CS, CS);
    // inside the Tomb the tops of the columns are the rock over its halls: its own plan of the floors instead
    // and the same under a mountain (Feo Jera's cavern), where the columns' tops are the snow over it
    const gen = this.g.city?.gen, under = gen?.underground ? (x, z) => gen.underground(x, z) : null;
    const plan = tt || (this.g.city?.tomb || under ? (this.planImg ||= gen.mapImage()) : null);
    if (plan && !under) { const N = this.g.world.X; for (let lz = 0; lz < CS; lz++) for (let lx = 0; lx < CS; lx++) { const s = ((c.cz * CS + lz) * N + c.cx * CS + lx) * 4, d = (lz * CS + lx) * 4; for (let k = 0; k < 4; k++) img.data[d + k] = plan[s + k]; } }
    else paintChunk(c, img.data, CS, 0, 0);
    if (plan && under) { const N = this.g.world.X; for (let lz = 0; lz < CS; lz++) for (let lx = 0; lx < CS; lx++) { const X = c.cx * CS + lx, Z = c.cz * CS + lz; if (!under(X, Z)) continue; const s = (Z * N + X) * 4, d = (lz * CS + lx) * 4; for (let k = 0; k < 4; k++) img.data[d + k] = plan[s + k]; } }
    x.putImageData(img, 0, 0);
    this.tiles.set(k, { c, v: c.version, cv, p: tt });
    return cv;
  }
  shown() {
    const g = this.g, ui = this.ui;
    return g.S && (g.settings.minimap || 'rotate') !== 'off' && !ui.hud.classList.contains('hidden') && !ui.modal && !ui.screen && ['explore', 'dialogue', 'menu'].includes(g.mode);
  }
  frame() {
    const on = this.shown();
    this.el.classList.toggle('hidden', !on);
    this.ui.root.classList.toggle('has-mm', on); // notices make room for it on a narrow screen
    if (!on) return;
    const g = this.g, W = g.world;
    if (this.world !== W) { this.world = W; this.tiles.clear(); this.svc = null; this.planImg = null; }
    if (!this.svc || performance.now() - this.svcAt > 5000) { this.svc = services(g); this.svcAt = performance.now(); }
    // Fast (render/quality.js): drawn a set number of times a second, not every frame; a phone spends a few
    // milliseconds a frame on it, and the marks on it move slowly
    const hz = profileOf(g.settings).mapHz, now = performance.now();
    if (hz && now - (this.drawnAt || 0) < 1000 / hz) return;
    this.drawnAt = now;
    // sit under the clock panel, however tall the quest lines make it
    const hr = this.ui.hud.querySelector('.hud-r');
    if (hr) { const b = hr.getBoundingClientRect().bottom; if (b > 0 && Math.abs(b - (this.top || 0)) > 1) { this.top = b; this.el.style.top = `${Math.round(b + 8)}px`; } }
    const size = this.cv.clientWidth || 160, dpr = Math.min(2, window.devicePixelRatio || 1), px = Math.round(size * dpr);
    if (this.cv.width !== px) { this.cv.width = this.cv.height = px; }
    const ctx = this.cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const r = size / 2, k = ZOOMS[g.settings.minimapZoom ?? 1] * (size / 160), P = g.player.body.pos;
    const rot = (g.settings.minimap || 'rotate') === 'rotate' ? g.camera.yaw : 0, cs = Math.cos(rot), sn = Math.sin(rot);
    const scr = (x, z) => { const dx = x - P.x, dz = z - P.z; return [r + (dx * cs - dz * sn) * k, r + (dx * sn + dz * cs) * k]; };
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.beginPath(); ctx.arc(r, r, r - 1, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#16120c'; ctx.fillRect(0, 0, size, size);
    // the ground: every loaded chunk in reach
    ctx.save();
    ctx.translate(r, r); ctx.rotate(rot); ctx.scale(k, k); ctx.translate(-P.x, -P.z);
    ctx.imageSmoothingEnabled = false;
    const reach = (r / k) * 1.45, cx0 = Math.floor((P.x - reach) / CS), cx1 = Math.floor((P.x + reach) / CS), cz0 = Math.floor((P.z - reach) / CS), cz1 = Math.floor((P.z + reach) / CS);
    for (let cz = cz0; cz <= cz1; cz++) for (let cx = cx0; cx <= cx1; cx++) {
      const c = W.chunks.get(cx + cz * 64);
      if (c) ctx.drawImage(this.tile(c), cx * CS, cz * CS);
    }
    ctx.restore();
    // night dims the ground a little, so the marks stand out
    ctx.fillStyle = 'rgba(10,8,20,0.12)'; ctx.fillRect(0, 0, size, size);
    const dot = (x, z, rad, fill, stroke) => { const [sx, sz] = scr(x, z); if (Math.hypot(sx - r, sz - r) > r - 2) return; ctx.beginPath(); ctx.arc(sx, sz, rad, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.lineWidth = 1; ctx.strokeStyle = stroke; ctx.stroke(); } };
    // places that serve you
    ctx.font = '700 9px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const labels = (g.settings.minimapZoom ?? 1) >= ZOOMS.length - 1;
    for (const s of this.svc) {
      const [sx, sz] = scr(s.x + 0.5, s.z + 0.5);
      if (Math.hypot(sx - r, sz - r) > r - 6) continue;
      ctx.fillStyle = 'rgba(14,10,6,0.85)'; ctx.fillRect(sx - 6, sz - 6, 12, 12);
      ctx.strokeStyle = CAT_COLOR[s.cat] || '#e8c060'; ctx.lineWidth = 1.2; ctx.strokeRect(sx - 6, sz - 6, 12, 12);
      ctx.fillStyle = CAT_COLOR[s.cat] || '#e8c060'; ctx.fillText(s.glyph, sx, sz + 0.5);
      if (labels) { ctx.font = '600 9px sans-serif'; ctx.lineWidth = 2.5; ctx.strokeStyle = '#000'; ctx.strokeText(s.name, sx, sz - 11); ctx.fillStyle = '#f0e6cc'; ctx.fillText(s.name, sx, sz - 11); ctx.font = '700 9px sans-serif'; }
    }
    // your house
    const S = g.S;
    if (S.house && !g.city) { const b = W.plan.buildings[S.house]; if (b?.door) { const [sx, sz] = scr(b.door.x + 0.5, b.door.z + 0.5); if (Math.hypot(sx - r, sz - r) < r - 4) { ctx.fillStyle = '#7ad0ff'; ctx.fillRect(sx - 4, sz - 4, 8, 8); ctx.strokeStyle = '#000'; ctx.strokeRect(sx - 4, sz - 4, 8, 8); } } }
    // who is about: people, monsters (gold-ringed if a quest wants them dead), your companions, your wagon
    const hunted = new Set(S.quests.filter((q) => q.kind === 'kill' && q.state === 'active').flatMap((q) => q.target.monster || []));
    for (const e of g.entities.list) {
      if (e.battleHidden || e.sceneHidden || e.unseen) continue;
      const p = e.body.pos;
      if (e.kind === 'npc') { const n = S.npcs[e.npcId]; dot(p.x, p.z, 2, n?.rival ? '#ff9a7a' : 'rgba(240,232,210,0.85)'); }
      else if (e.kind === 'monster') dot(p.x, p.z, MONSTERS[e.mid]?.tags?.includes('boss') ? 4 : 3, '#e04040', hunted.has(e.mid) ? '#ffd24a' : '#000');
      else if (e.kind === 'comp') dot(p.x, p.z, 3, '#5aa0ff', '#000');
      else if (e.kind === 'clerk') dot(p.x, p.z, 2, 'rgba(240,232,210,0.85)'); // minding a shop of yours
      else if (e.kind === 'scene' && e.live) dot(p.x, p.z, 3, '#ffd24a', '#000'); // the people of an event you came to see (game/live.js)
      else if (e.kind === 'horse' && !e.own) dot(p.x, p.z, 2.5, '#b08050', '#000');
    }
    // whoever that event follows, out of the mini-map's reach: a gold arrow at the rim
    const LR = g.live?.run, led = LR?.def.focus && LR.actors[LR.def.focus];
    if (led) {
      const [sx, sz] = scr(led.body.pos.x, led.body.pos.z), a = Math.atan2(sz - r, sx - r);
      if (Math.hypot(sx - r, sz - r) > r - 6) { ctx.save(); ctx.translate(r + Math.cos(a) * (r - 9), r + Math.sin(a) * (r - 9)); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-5, -6); ctx.lineTo(-2.5, 0); ctx.lineTo(-5, 6); ctx.closePath(); ctx.fillStyle = '#ffd24a'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#000'; ctx.stroke(); ctx.restore(); }
    }
    // in the Tomb, the Gate of the floor you are on (game/tomb.js): a violet ring, or an arrow at the rim
    const gt = g.tomb?.gate?.body.pos;
    if (gt) {
      const [sx, sz] = scr(gt.x, gt.z), d = Math.hypot(sx - r, sz - r);
      ctx.fillStyle = '#050308';
      if (d < r - 8) { ctx.beginPath(); ctx.ellipse(sx, sz, 4, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 3.4; ctx.strokeStyle = '#000'; ctx.stroke(); ctx.lineWidth = 1.8; ctx.strokeStyle = '#c08aff'; ctx.stroke(); }
      else { const a = Math.atan2(sz - r, sx - r), ex = r + Math.cos(a) * (r - 7), ez = r + Math.sin(a) * (r - 7); ctx.fillStyle = '#c08aff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ex + Math.cos(a) * 5, ez + Math.sin(a) * 5); ctx.lineTo(ex - Math.sin(a) * 4, ez + Math.cos(a) * 4); ctx.lineTo(ex + Math.sin(a) * 4, ez - Math.cos(a) * 4); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    }
    // your horse, where you left it (rpg/horses.js): a brown diamond, or an arrow at the rim
    const hw = S.horse?.wait && waitMap(S.horse) === g.mapKey() ? S.horse.wait : null;
    if (hw) {
      const [sx, sz] = scr(hw.x, hw.z), d = Math.hypot(sx - r, sz - r);
      ctx.fillStyle = '#c08a4a'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.2;
      if (d < r - 8) { ctx.beginPath(); ctx.moveTo(sx, sz - 5.5); ctx.lineTo(sx + 4.5, sz); ctx.lineTo(sx, sz + 5.5); ctx.lineTo(sx - 4.5, sz); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      else { const a = Math.atan2(sz - r, sx - r), ex = r + Math.cos(a) * (r - 7), ez = r + Math.sin(a) * (r - 7); ctx.beginPath(); ctx.moveTo(ex + Math.cos(a) * 5, ez + Math.sin(a) * 5); ctx.lineTo(ex - Math.sin(a) * 4, ez + Math.cos(a) * 4); ctx.lineTo(ex + Math.sin(a) * 4, ez - Math.cos(a) * 4); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    }
    // the chests a pit pony smells (rpg/horses.js scent): gold squares
    for (const c of g.scentedChests?.() || []) {
      const [sx, sz] = scr(c.x + 0.5, c.z + 0.5);
      if (Math.hypot(sx - r, sz - r) > r - 6) continue;
      ctx.fillStyle = '#ffd040'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.2; ctx.fillRect(sx - 4, sz - 3, 8, 6); ctx.strokeRect(sx - 4, sz - 3, 8, 6);
    }
    // where somebody told you a traveller was last seen (sim/sightings.js): a pink ring, or an arrow at the rim
    for (const m of spotsOn(S, g.mapKey())) {
      const [sx, sz] = scr(m.x + 0.5, m.z + 0.5), d = Math.hypot(sx - r, sz - r);
      ctx.fillStyle = ctx.strokeStyle = SPOT_COL; ctx.lineWidth = 2;
      if (d < r - 8) { ctx.beginPath(); ctx.arc(sx, sz, 5, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(sx, sz, 1.6, 0, Math.PI * 2); ctx.fill(); }
      else { const a = Math.atan2(sz - r, sx - r), ex = r + Math.cos(a) * (r - 7), ez = r + Math.sin(a) * (r - 7); ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ex + Math.cos(a) * 5, ez + Math.sin(a) * 5); ctx.lineTo(ex - Math.sin(a) * 4, ez + Math.cos(a) * 4); ctx.lineTo(ex + Math.sin(a) * 4, ez - Math.cos(a) * 4); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    }
    for (const v of [g.convoy, ...(g.loneViews?.values() || [])]) if (v?.ent) { const [sx, sz] = scr(v.ent.body.pos.x, v.ent.body.pos.z); if (Math.hypot(sx - r, sz - r) < r - 4) { ctx.fillStyle = '#a07040'; ctx.fillRect(sx - 4, sz - 3, 8, 6); } }
    // quest targets: on the map if near, an arrow at the rim if not
    for (const t of questTargets(g)) {
      if (t.x == null || (t.quarry?.forage && t.d < H.CELL)) continue; // nowhere here, or you are on the hunting ground
      const [sx, sz] = scr(t.x + 0.5, t.z + 0.5), d = Math.hypot(sx - r, sz - r);
      ctx.fillStyle = t.col; ctx.strokeStyle = '#000'; ctx.lineWidth = 1;
      if (d < r - 8) { ctx.beginPath(); ctx.arc(sx, sz, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.font = '700 8px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.fillText(String(t.n), sx, sz + 0.5); continue; }
      const a = Math.atan2(sz - r, sx - r), ex = r + Math.cos(a) * (r - 8), ez = r + Math.sin(a) * (r - 8);
      ctx.save(); ctx.translate(ex, ez); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-4, -5); ctx.lineTo(-4, 5); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    for (const m of partyMarkers(g)) {
      if (!m.local) continue;
      const [x,y] = scr(m.x,m.z), a = Math.atan2(y-r,x-r);
      const d = Math.hypot(x-r,y-r), edge = d > r-10;
      ctx.save();
      ctx.translate(r+Math.cos(a)*Math.min(d,r-10),r+Math.sin(a)*Math.min(d,r-10));
      ctx.fillStyle=m.color; ctx.strokeStyle='#071421'; ctx.lineWidth=2;
      ctx.beginPath();
      if (edge) {
        ctx.rotate(a);
        ctx.moveTo(7,0); ctx.lineTo(-5,-5); ctx.lineTo(-3,0); ctx.lineTo(-5,5); ctx.closePath();
      } else ctx.arc(0,0,5,0,Math.PI*2);
      ctx.fill(); ctx.stroke(); ctx.restore();
    }
    // you
    const yw = g.player.yaw, fx = Math.sin(yw), fz = Math.cos(yw), a = Math.atan2(fx * sn + fz * cs, fx * cs - fz * sn);
    ctx.save(); ctx.translate(r, r); ctx.rotate(a + Math.PI / 2);
    ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(5, 5); ctx.lineTo(0, 2.5); ctx.lineTo(-5, 5); ctx.closePath();
    ctx.fillStyle = '#ff4a3a'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#000'; ctx.stroke(); ctx.restore();
    ctx.restore();
    // the rim, and north on it
    ctx.beginPath(); ctx.arc(r, r, r - 1, 0, Math.PI * 2); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(216,180,106,0.75)'; ctx.stroke();
    const nx = r + (0 * cs - -1 * sn) * (r - 9), nz = r + (0 * sn + -1 * cs) * (r - 9);
    ctx.font = '700 10px sans-serif'; ctx.fillStyle = '#f0d890'; ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.strokeText('N', nx, nz); ctx.fillText('N', nx, nz);
    const t = `${Math.floor(P.x)}, ${Math.floor(P.z)}`;
    if (this.xz.textContent !== t) this.xz.textContent = t;
  }
}
// Pixels per block at each zoom (for a mini-map 160 px across): about 90, 55 and 30 blocks from rim to rim.
const ZOOMS = [1.1, 1.8, 3.2];

// The town you are in, drawn from its blocks at one pixel a block: built once per visit (chunks not yet loaded are
// generated for the picture and thrown away, so nothing is kept in memory for it).
export function townImage(g, place) {
  const P = PLACES[place], W = g.world;
  const rx = (P.rx || P.r || 40) + 22, rz = (P.rz || P.r || 40) + 22; // with the stable just outside E-Rantel's north gate
  const x0 = Math.max(0, Math.floor(P.x - rx)), z0 = Math.max(0, Math.floor(P.z - rz)), x1 = Math.min(W.X - 1, Math.ceil(P.x + rx)), z1 = Math.min(W.Z - 1, Math.ceil(P.z + rz));
  const cx0 = x0 >> 5, cx1 = x1 >> 5, cz0 = z0 >> 5, cz1 = z1 >> 5, w = (cx1 - cx0 + 1) * CS, h = (cz1 - cz0 + 1) * CS;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d'), img = ctx.createImageData(w, h);
  for (let cz = cz0; cz <= cz1; cz++) for (let cx = cx0; cx <= cx1; cx++) {
    let c = W.chunks.get(cx + cz * 64);
    if (!c) { c = W.gen.generate(cx, cz); W.applyEdits(c); if (!c.top) computeTop(c); }
    paintChunk(c, img.data, w, (cx - cx0) * CS, (cz - cz0) * CS);
  }
  ctx.putImageData(img, 0, 0);
  return { cv, ox: cx0 * CS, oz: cz0 * CS, x0, z0, x1, z1 };
}
// The settlement around a point, for the town view: E-Rantel, Carne, the waystation and so on.
export const townAt = (x, z) => { const s = settlementAt(x, z, 4); return s && PLACES[s] && PLACES[s].kind !== 'edge' ? s : null; };


// Only the current party, regardless of model visibility or render distance.
// Positions in a different map's coordinate system belong in the legend only.
export function partyMarkers(g) {
  const C = g.coop;
  if (!C?.online || !C.party?.p) return [];
  const here = C.mapId();
  return C.party.others().map(m => {
    const person = C.person(m.key), a = person?.av;
    const leader = m.key === C.party.p.leader;
    const local = a?.m === here && Number.isFinite(a.x) && Number.isFinite(a.z);
    const name = person?.char?.name || m.name;
    const place = !a ? 'Locating…' : local ? Math.floor(a.x) + ', ' + Math.floor(a.z)
      : a.m === 'world' ? 'Borderlands' : a.m === 'tomb' ? 'Tomb'
      : a.m?.startsWith('estate:') ? 'Estate' : a.m?.replace(':', ' · ') || 'Elsewhere';
    return {name, leader, local, x:a?.x, z:a?.z, place, color:leader ? '#ffca57' : '#49f5de'};
  });
}
