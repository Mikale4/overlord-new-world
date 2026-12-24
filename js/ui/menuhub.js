// The menu as pictures (ui.js openMenu): Escape, Tab or the MENU button opens a small hub of five picture tiles, and
// a tile opens its group of pages, with chips along the top to move between them and a way back to the hub.
//   Character         Character · Inventory · Party          a live picture of your party, standing together
//   Guild / Lair      Guild (or Lair) · Followers             your people at home, or the guild's banner
//   Adventure         Map · Quests · Chronicle · Career       the map around where you stand
//   Records           Journal · People · World · Land         the faces of those who think best of you
//   System            System                                  saves and settings
// A page asked for by name (openMenu('inv'), a hotkey, a window going back to the menu) opens its group at it. The
// pages themselves are ui.js's tab_* functions, drawn into the group's .tabbody as before.
//
// Back, everywhere (goBack): Escape or a right-click closes the pop-up on top, then goes from a page to the hub, and
// from the hub (or any other window) out; in a conversation it takes its way out (Back, Goodbye, Leave...).
import { fillPictures } from '../render/thumbs.js';
import { el, esc } from './dom.js';
import { icon } from './icons.js';
import { OVERHAUL } from '../data/overhaul.js';
import { addGroup } from '../render/group.js';
import { addFace } from '../render/faces.js';
import { modelForChar, modelForNPC } from '../game/entities.js';
import { WORLD, ROADS, PLACES } from '../world/geo.js';
import { fmtClock, fmtDay } from '../sim/time.js';
import * as CH from '../rpg/character.js';

export const GROUPS = [
  { id: 'hero', name: 'Character', tabs: ['char', 'inv', 'party'], ic: 'user' },
  { id: 'home', name: 'Guild & Followers', tabs: ['guild', 'followers'], ic: 'banner' },
  { id: 'road', name: 'Adventure', tabs: ['map', 'quests', ...(OVERHAUL ? ['mentors'] : []), 'chronicle', 'career'], ic: 'map' },
  { id: 'books', name: 'Records', tabs: ['journal', 'people', 'world', 'land'], ic: 'book' },
  { id: 'sys', name: 'System', tabs: ['system'], ic: 'gear' },
];
export const TAB_NAME = { char: 'Character', inv: 'Inventory', party: 'Party', guild: 'Guild', followers: 'Followers', map: 'Map', quests: 'Quests', mentors: 'Mentors', chronicle: 'Chronicle', career: 'Career', journal: 'Journal', people: 'People', world: 'World', land: 'Land', system: 'System' };
const TAB_ICON = { char: 'user', inv: 'bag', party: 'users', guild: 'castle', followers: 'people', map: 'map', quests: 'scroll', mentors: 'star', chronicle: 'hourglass', career: 'crown', journal: 'note', people: 'chat', world: 'globe', land: 'home', system: 'gear' };
export const groupOf = (tab) => GROUPS.find((G) => G.tabs.includes(tab)) || GROUPS[0];
const lairOn = (S) => !!(S.lair || S.coopMember?.kind === 'lair');
const tabName = (S, t) => (t === 'guild' && lairOn(S) ? 'Lair' : TAB_NAME[t]);
const groupName = (S, G) => (G.id === 'home' && lairOn(S) ? 'Lair & Followers' : G.name);

// The ways out of a conversation, for Escape and the right button (in the order tried: the last one that matches)
const WAY_OUT = /^(Back|Goodbye|Farewell|Leave|Never mind|Not now|Nothing|Ask about someone else|Close|Done|Cancel|Walk away|Carry on|Let (him|her|them) be)\b/i;

// Your own people at home, for the tile: those you made, the guild's members and the lair's, not with you
function homeFolk(S) {
  const ids = new Set([...Object.keys(S.made || {}), ...(S.guild?.members || []), ...Object.keys(S.lair?.ranks || {})]);
  const ok = [...ids].filter((id) => S.companions[id] && S.npcs[id]?.alive !== false);
  const away = ok.filter((id) => !S.party.includes(id));
  return { all: ok, show: (away.length ? away : ok).slice(0, 5) };
}
// Something to do: a level or an attribute point waiting, on you or anyone of yours
const waiting = (S) => [S.player, ...Object.values(S.companions || {})].some((c) => c && (c.pendingLevels > 0 || c.attrPoints > 0) && (c === S.player || S.party.includes(c.id) || S.made?.[c.id] || S.guild?.members?.includes(c.id)));

export function installMenuHub(UI) {
  const P = UI.prototype, baseRender = P.renderTab;

  P.openMenu = function (tab, focus) {
    const g = this.g;
    if (g.mode !== 'explore') return;
    g.mode = 'menu';
    if (tab) this.showGroup(tab, focus); else this.showHub();
  };
  const closed = (ui) => () => { if (ui.g.mode === 'menu') ui.g.mode = 'explore'; };

  // ---------------------------------------------------------------- the hub
  P.showHub = function () {
    const g = this.g, S = g.S, p = S.player;
    const folk = homeFolk(S), quests = S.quests.length, met = Object.values(S.npcs).filter((n) => n.met).length;
    const sub = (G) => G.tabs.map((t) => tabName(S, t)).join(' · ');
    const tile = (G, cls, pic, line, badge = '') => `<button class="htile ${cls}" data-grp="${G.id}" style="--d:${GROUPS.indexOf(G) * 60}ms">
      <span class="hback"></span>${pic}<span class="hshade"></span>
      <span class="hcap"><b>${icon(G.ic)} ${esc(groupName(S, G))}</b><small>${esc(line)}</small><em>${esc(sub(G))}</em></span>${badge}</button>`;
    const party = S.party.length;
    const m = this.open('menu hubm', `<div class="tabs mhead hubhead"><div class="hub-who"><b>${esc(p.name)}</b><small>${esc(fmtDay(S.t))} · ${esc(fmtClock(S.t))} · ${esc(g.placeName?.() || '')}</small></div><button class="tab x" data-close aria-label="Close">${icon('x')}</button></div>
      <div class="hub">
        ${tile(GROUPS[0], 't-hero', '<canvas class="hpic"></canvas>', `Level ${CH.totalLevel(p)}${party ? ` · ${party} with you` : ''}`, waiting(S) ? `<span class="hbadge" title="A level or attribute points to spend">${icon('star')}</span>` : '')}
        ${tile(GROUPS[1], 't-home', folk.show.length ? '<canvas class="hpic"></canvas>' : `<span class="hemblem">${icon(lairOn(S) ? 'skull' : 'banner')}</span>`, folk.all.length ? `${folk.all.length} of your own` : S.guild ? esc(S.guild.name || 'Your guild') : 'No one of your own yet')}
        ${tile(GROUPS[2], 't-road', '<canvas class="hmap"></canvas><span class="hpin"></span>', g.placeName?.() || 'The borderlands', quests ? `<span class="hbadge n" title="Active quests">${quests}</span>` : '')}
        ${tile(GROUPS[3], 't-books', `<span class="hfaces"></span><span class="hemblem soft">${icon('book')}</span>`, `${met} met`)}
        ${tile(GROUPS[4], 't-sys', `<span class="hemblem gear">${icon('gear')}</span>`, 'Save, load, settings')}
      </div>`, { onClose: closed(this) });
    this.bind(m, '[data-grp]', (d) => { const G = GROUPS.find((x) => x.id === d.grp); this.showGroup((this.grpTab || {})[G.id] || G.tabs[0]); });
    // the pictures
    const hero = m.querySelector('.t-hero .hpic');
    const t = m.querySelector('.t-hero'), aspect = t.clientWidth && t.clientHeight ? t.clientWidth / t.clientHeight : 1;
    const mk = (c) => () => modelForChar(c);
    if (!addGroup(hero, [p, ...S.party.map((id) => S.companions[id]).filter(Boolean)].map(mk), aspect)) hero.remove();
    const home = m.querySelector('.t-home .hpic');
    if (home) { const h = m.querySelector('.t-home'); if (!addGroup(home, folk.show.map((id) => mk(S.companions[id])), h.clientWidth / Math.max(1, h.clientHeight))) home.remove(); }
    this.hubMap(m.querySelector('.t-road'));
    const faces = m.querySelector('.hfaces');
    const best = Object.values(S.npcs).filter((n) => n.met && n.alive !== false).sort((a, b) => b.aff - a.aff).slice(0, 3);
    for (const n of best) {
      const cv = document.createElement('canvas'), fr = el('span', 'hface');
      fr.appendChild(cv); faces.appendChild(fr);
      if (!addFace(cv, () => modelForNPC(n), n.id)) { fr.remove(); break; }
    }
    if (faces.childElementCount) m.querySelector('.t-books').classList.add('has-faces');
  };
  // The borderlands around you, from the map's own picture, its roads and towns, you in the middle
  P.hubMap = function (tile) {
    const cv = tile.querySelector('.hmap');
    if (!this.mapImg) this.mapImg = this.buildMap();
    const g = this.g, pos = g.player?.body?.pos, src = this.mapImg, N = src.width, sc = N / WORLD.X;
    const w = cv.width = 400, h = cv.height = 260, ctx = cv.getContext('2d');
    const inside = pos && !g.city && pos.x >= 0 && pos.z >= 0 && pos.x < WORLD.X && pos.z < WORLD.X;
    // a window of the world (in metres) around you, or the whole borderlands when you are off the map
    const vw = inside ? 520 : WORLD.X, vh = vw * h / w;
    const x0 = inside ? pos.x - vw / 2 : 0, z0 = inside ? pos.z - vh / 2 : (WORLD.X - vh) / 2, k = w / vw;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(src, x0 * sc, z0 * sc, vw * sc, vh * sc, 0, 0, w, h);
    ctx.lineCap = 'round';
    for (const [col, lw] of [['rgba(40,24,8,0.55)', 4], ['#d9b878', 2]]) {
      ctx.strokeStyle = col; ctx.lineWidth = lw;
      for (const r of ROADS) { ctx.beginPath(); r.pts.forEach(([x, z], i) => (i ? ctx.lineTo((x - x0) * k, (z - z0) * k) : ctx.moveTo((x - x0) * k, (z - z0) * k))); ctx.stroke(); }
    }
    for (const pl of Object.values(PLACES)) {
      if (pl.x == null || !['village', 'city', 'town', 'inn', 'fort'].includes(pl.kind)) continue; // (no secrets)
      const x = (pl.x - x0) * k, y = (pl.z - z0) * k;
      if (x < -8 || y < -8 || x > w + 8 || y > h + 8) continue;
      const big = pl.kind !== 'inn';
      ctx.fillStyle = 'rgba(20,10,0,0.7)'; ctx.fillRect(x - (big ? 5 : 3.5), y - (big ? 5 : 3.5), big ? 10 : 7, big ? 10 : 7);
      ctx.fillStyle = big ? '#ffe3a3' : '#e8cfa0'; ctx.fillRect(x - (big ? 3.5 : 2), y - (big ? 3.5 : 2), big ? 7 : 4, big ? 7 : 4);
    }
    if (!inside) tile.classList.add('far');
  };

  // ---------------------------------------------------------------- a group of pages
  P.showGroup = function (tab, focus) {
    this.menuTab = tab;
    this.menuFocus = focus || null;
    const m = this.open('menu grp', '<div class="tabs mhead"></div><div class="tabbody"></div>', { onClose: closed(this) });
    this.drawHead(m);
    this.renderTab();
  };
  P.drawHead = function (m) {
    const S = this.g.S, G = groupOf(this.menuTab), head = m.querySelector(':scope > .mhead');
    head.dataset.grp = G.id;
    head.innerHTML = `<button class="mback" data-hub title="Back to the menu (Esc, or right-click)">${icon('back')}<span>Menu</span></button>
      ${G.tabs.length > 1 ? '' : `<b class="mtitle">${icon(G.ic)}<span>${esc(groupName(S, G))}</span></b>`}
      <div class="mchips">${G.tabs.length > 1 ? G.tabs.map((t) => `<button class="tab chip ${t === this.menuTab ? 'on' : ''}" data-tab="${t}">${icon(TAB_ICON[t])}<span>${esc(tabName(S, t))}</span></button>`).join('') : ''}</div>
      <button class="tab x" data-close aria-label="Close">${icon('x')}</button>`;
    head.querySelector('[data-close]').onclick = () => this.close();
    this.bind(head, '[data-hub]', () => this.showHub());
    this.bind(head, '[data-tab]', (d) => { this.menuTab = d.tab; this.renderTab(); });
    (this.grpTab ||= {})[G.id] = this.menuTab;
  };
  // the page on show, marked (and its group's header drawn again, when a link went to a page of another group)
  P.markTab = function () {
    const m = this.modal, head = m?.classList.contains('menu') && m.querySelector(':scope > .mhead[data-grp]');
    if (!head) return;
    if (head.dataset.grp !== groupOf(this.menuTab).id) { this.drawHead(m); return; }
    head.querySelectorAll('.tab[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === this.menuTab));
    (this.grpTab ||= {})[head.dataset.grp] = this.menuTab;
  };
  P.renderTab = function () { this.markTab(); return baseRender.call(this); };

  // ---------------------------------------------------------------- boxes
  // A page's long parts as boxes in a row, one open at a time below them (key: which page; remembered while you
  // play). boxes: [{ id, ic, n, count, html() or html, bind(panel), hide }]; def: the one open at first, if any.
  P.boxShelf = function (body, key, boxes, def = null) {
    const B = (this.boxOpen ||= {}), xs = boxes.filter((b) => !b.hide);
    if (!(key in B)) B[key] = def;
    if (B[key] && !xs.some((b) => b.id === B[key])) B[key] = null;
    const shelf = el('div', 'cboxes');
    shelf.innerHTML = `<div class="cbox-row">${xs.map((b) => `<button class="cbox ${B[key] === b.id ? 'on' : ''}" data-cbox="${b.id}">${icon(b.ic)}<span><b>${esc(b.n)}</b><small>${esc(String(b.count ?? ''))}</small></span></button>`).join('')}</div><div class="cpanel"></div>`;
    body.appendChild(shelf);
    const panel = shelf.querySelector('.cpanel');
    const draw = () => {
      const b = xs.find((x) => x.id === B[key]);
      panel.className = 'cpanel' + (b ? ' open' : '');
      panel.innerHTML = b ? (typeof b.html === 'function' ? b.html() : b.html) : '';
      if (b) b.bind?.(panel);
      if (b) fillPictures(panel);
    };
    this.bind(shelf, '[data-cbox]', (d) => { B[key] = B[key] === d.cbox ? null : d.cbox; shelf.querySelectorAll('.cbox').forEach((n) => n.classList.toggle('on', n.dataset.cbox === B[key])); draw(); });
    draw();
    return shelf;
  };

  // A long page in sections, one shown at a time: each top-level <h3> (or `tag`) in `box` starts a section and becomes a button
  // along the top. The sections are all drawn (their bindings stay), only hidden; a page asked to focus on something
  // (menuFocus) opens the section that holds it. The choice is kept in ui.segOpen[key].
  P.segmentize = function (box, key, tag = 'H3') {
    const O = (this.segOpen ||= {}), secs = [];
    for (const k of [...box.children]) { if (k.tagName === tag) secs.push({ h: k, nodes: [] }); else if (secs.length) secs[secs.length - 1].nodes.push(k); }
    if (secs.length < 2) return;
    const wraps = secs.map((x, i) => { const w = el('section', 'seg'); x.h.before(w); x.h.classList.add('seg-h'); w.append(x.h, ...x.nodes); w.dataset.seg = i; return w; });
    const f = this.menuFocus && box.querySelector(`[data-focus="${this.menuFocus}"]`);
    if (f?.closest('.seg')) O[key] = +f.closest('.seg').dataset.seg;
    if (!(O[key] >= 0 && O[key] < secs.length)) O[key] = 0;
    const bar = el('div', 'segbar', secs.map((x, i) => `<button class="segb" data-segb="${i}">${x.h.innerHTML}</button>`).join(''));
    wraps[0].before(bar); // what comes before the first heading stays on top, above the buttons
    const show = () => { wraps.forEach((w, i) => { w.hidden = i !== O[key]; }); bar.querySelectorAll('.segb').forEach((b, i) => b.classList.toggle('on', i === O[key])); };
    this.bind(bar, '[data-segb]', (d) => { O[key] = +d.segb; show(); });
    show();
  };

  // ---------------------------------------------------------------- back
  // What Escape and the right button do. True when it did something.
  P.goBack = function () {
    const g = this.g;
    if (this.popEl) { this.popEl.remove(); this.popEl = null; return true; }
    const bub = this.root.querySelector('.statpop');
    if (bub) { bub.remove(); return true; }
    const m = this.modal;
    if (!m) return false;
    if (m.classList.contains('scene') || m.classList.contains('abroad')) return false;
    if (m.classList.contains('dlg')) {
      const out = [...m.querySelectorAll('[data-o]')].filter((b) => !b.disabled && WAY_OUT.test(b.textContent.trim().replace(/^\d+\s*[.)]?\s*/, '')));
      if (out.length) { out[out.length - 1].click(); return true; }
      return false;
    }
    if (m.classList.contains('grp') && g.S) { this.showHub(); return true; }
    this.close();
    return true;
  };
  P.installBack = function () {
    // the right button: back, while a window, a conversation or a pop-up is open (wherever it is pressed: over the
    // window or the world behind it). Not over something with its own (a battle's skill tile shows its card).
    // A finger held down also asks for the page's own menu on some phones: that is a hold (ui.js hold), not Back.
    let finger = false;
    addEventListener('pointerdown', (e) => { finger = e.pointerType !== 'mouse'; }, true);
    addEventListener('contextmenu', (e) => {
      if (!this.modal && !this.popEl && !this.root.querySelector('.statpop')) { if (this.root.contains(e.target)) e.preventDefault(); return; }
      for (let n = e.target; n && n !== document; n = n.parentNode) if (n.oncontextmenu) return;
      if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
      e.preventDefault();
      if (!finger) this.goBack();
    });
  };
}
