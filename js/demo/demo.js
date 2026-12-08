// DEMO: a runner that plays OVERLORD: THE NEW WORLD by itself, as far as the game goes (game/completion.js says how
// far that is), and stops when there is nothing left it can do.
//
// Started from the title's Demo button. It plays in a save of its own (game.js DEMO_PREFIX), never yours and never
// your account's, and does what a player does: it pushes the stick and turns the camera, presses E at what it wants to
// use, picks lines in conversations, answers what is put to it on screen and works the real windows (the rest window,
// the stable, the coach, the chests, the Proving Ground's desk...). Fights are the game's own Auto.
//
// What it adds is a plan (demo/plan.js): the story's events, each in time and in the right place to take part (and
// abroad when that is where it happens), and, in the days between, everything else 100% asks for, nearest first,
// when it is strong enough for it: places, chests, a horse, the coach, the Proving Ground, a house of its own, the
// story's recruits. It trains at the Proving Ground when it is not strong enough for what it needs next.
//
// While it runs: ` (backtick) cycles the speed (1x to 64x); Q (or Esc) stops it and hands you its save where it
// stands; Start hands it back. Developer runs: ?demo=new&speed=64&blind=1 (blind: nothing is drawn), demo=continue;
// Demo.report() in the console sums up a run.
import { completion, missing } from '../game/completion.js';
import { Planner } from './plan.js';
import { groundPath, thin, route } from './nav.js';
import { fmtClock, fmtDate } from '../sim/time.js';
import { totalLevel } from '../rpg/character.js';
import { assess } from '../rpg/threat.js';
import { DEMO_PREFIX } from '../game/game.js';
import { viewChunks } from '../render/quality.js';

export const DEMO_SPEEDS = [1, 2, 4, 8, 16, 32, 64];
const SPEED_KEY = 'overlord_nw_demo_speed';
export class Stop extends Error {}

export class Demo {
  constructor(game) {
    this.g = game;
    this.on = false; this.paused = false; this.finished = false; this.active = false; this.blind = false;
    this.t = 0; this.timers = []; this.answers = []; this.cool = 0; this.walk = null;
    this.status = 'Starting'; this.sub = ''; this.log = []; this.errors = []; this.stuck = 0; this.deaths = 0;
    this.fights = 0; this.losses = 0; this.startedAt = 0; this.owned = 0;
    this.speed = 8;
    try { const v = +localStorage.getItem(SPEED_KEY); if (DEMO_SPEEDS.includes(v)) this.speed = v; } catch { /* no storage */ }
    window.addEventListener('keydown', (e) => {
      if (!this.on && !this.paused) return;
      if (e.target?.tagName === 'INPUT' || e.target?.tagName === 'TEXTAREA') return;
      if (e.key === '`') { e.preventDefault(); e.stopImmediatePropagation(); this.cycleSpeed(); }
      else if (e.key === 'q' || e.key === 'Q') { e.preventDefault(); e.stopImmediatePropagation(); this.toggle(); }
    }, true);
    window.addEventListener('error', (e) => { if (this.on) this.note(`ERROR ${e.message}`); });
    window.addEventListener('unhandledrejection', (e) => { if (this.on && !(e.reason instanceof Stop)) this.note(`ERROR ${e.reason?.message || e.reason}`); });
  }

  // --------------------------------------------------------- lifecycle
  // fresh: a new demo (its old save, if any, is written over); else it carries on from its save.
  start(o = {}) {
    const g = this.g;
    if (o.speed) this.speed = Math.max(1, Math.min(256, o.speed | 0));
    this.blind = !!o.blind;
    this.active = true;
    this.fresh = o.fresh !== false || !g.slotMeta('auto');
    this.startedAt = Date.now();
    if (this.blind) {
      // nothing is drawn; the land round you is still made (only not built into meshes), since what lives in it is
      // only put on land that has been made: monster groups, the coach at its stop, people at their doors
      g.r.render = () => {};
      g.r.updateChunks = (world, px, pz, budgetMs = 6) => {
        const R = viewChunks(g.settings), pcx = Math.floor(px / 32), pcz = Math.floor(pz / 32), t0 = performance.now();
        const CX = (world.X || 1024) / 32, CZ = (world.Z || 1024) / 32;
        for (let ring = 0; ring <= R; ring++) for (let dz = -ring; dz <= ring; dz++) for (let dx = -ring; dx <= ring; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== ring || dx * dx + dz * dz > (R + 0.5) * (R + 0.5)) continue;
          const cx = pcx + dx, cz = pcz + dz;
          if (cx < 0 || cz < 0 || cx >= CX || cz >= CZ || world.hasChunk(cx, cz)) continue;
          world.getChunk(cx, cz);
          if (performance.now() - t0 > budgetMs) return;
        }
      };
    }
    this.buildHud();
    this.plan = new Planner(this);
    this.resume();
  }
  resume() {
    if (this.on || this.finished) return;
    this.on = true; this.paused = false;
    this.show(true);
    this.run();
  }
  // Stop: the save is yours to play from where it stands.
  pause() {
    if (!this.on) return;
    this.on = false; this.paused = true;
    this.stick(0, 0);
    for (const t of this.timers.splice(0)) t.rej(new Stop());
    this.walk = null;
    this.answers = [];
    this.show(false);
    this.say('Stopped', 'The game is yours. Press Start to hand it back.');
    this.g.autosave('demo', true);
  }
  toggle() { if (this.paused) this.resume(); else this.pause(); }
  exit() { this.g.autosave('demo', true); location.href = location.pathname; }
  cycleSpeed() {
    const i = DEMO_SPEEDS.indexOf(this.speed);
    this.speed = DEMO_SPEEDS[(i < 0 ? 0 : i + 1) % DEMO_SPEEDS.length];
    try { localStorage.setItem(SPEED_KEY, this.speed); } catch { /* no storage */ }
    this.drawHud();
  }
  // game.js start(): how many steps of the game a frame, and whether a frame has taken long enough
  steps() { return this.speed; }
  slow(ms) { return ms > (this.blind ? 120 : 60); }

  // The demo's own save, if it has one (its meta: name, lvl, day...).
  savedMeta() { try { return JSON.parse(localStorage.getItem(DEMO_PREFIX + 'auto_meta') || 'null'); } catch { return null; } }

  // ---------------------------------------------------------------- HUD
  buildHud() {
    if (this.hud) return;
    const css = document.createElement('style');
    css.textContent = `#demoHud{position:fixed;top:max(6px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:60;display:flex;align-items:center;gap:8px;
      background:rgba(14,11,8,.88);border:1px solid #6b5636;border-radius:999px;padding:4px 6px 4px 12px;font:13px var(--ui,sans-serif);color:#e8dcc4;max-width:calc(100vw - 32px);box-shadow:0 2px 10px #0008}
      #demoHud .dtag{font-weight:700;color:#d9b25f;letter-spacing:.08em;font-size:11px}
      #demoHud .dst{display:flex;flex-direction:column;min-width:0;line-height:1.15}#demoHud .dst b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:42vw}
      #demoHud .dst small{color:#b8a888;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:42vw}
      #demoHud .dpct{font-weight:700;color:#f0d68a}#demoHud button{background:#2b2218;color:#e8dcc4;border:1px solid #6b5636;border-radius:999px;padding:3px 10px;font:inherit;cursor:pointer}
      #demoHud button.go{background:#2f4a26}#demoHud button.stop{background:#4a2626}
      body.demo-run .modal button.demo-press,body.demo-run .demo-press{outline:2px solid #f0d68a;outline-offset:1px}`;
    document.head.appendChild(css);
    this.hud = document.createElement('div'); this.hud.id = 'demoHud';
    document.body.appendChild(this.hud);
    this.drawHud();
  }
  drawHud() {
    if (!this.hud) return;
    const pct = this.g.S ? completion(this.g.S, this.compCtx()).pct : 0;
    const btn = (label, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = label; b.onclick = (e) => { e.stopPropagation(); fn(); }; return b; };
    const span = (cls, text) => { const s = document.createElement('span'); s.className = cls; s.textContent = text; return s; };
    this.hud.innerHTML = '';
    const st = document.createElement('div'); st.className = 'dst';
    this.stEl = document.createElement('b'); this.stEl.textContent = this.status;
    this.subEl = document.createElement('small'); this.subEl.textContent = this.sub;
    st.append(this.stEl, this.subEl);
    this.pctEl = span('dpct', `${pct}%`);
    this.hud.append(span('dtag', 'DEMO'), st, this.pctEl, btn(`${this.speed}x`, 'boost', () => this.cycleSpeed()));
    if (!this.finished) this.hud.append(btn(this.paused ? 'Start' : 'Stop', this.paused ? 'go' : 'stop', () => this.toggle()));
    if (this.paused || this.finished) this.hud.append(btn('Exit', '', () => this.exit()));
    document.body.classList.toggle('demo-run', this.on);
  }
  show() { this.drawHud(); }
  say(status, sub = '') {
    if (status != null) this.status = status;
    this.sub = sub;
    if (this.stEl) { this.stEl.textContent = this.status; this.subEl.textContent = this.sub; }
  }
  compCtx() { return { plan: this.g.city ? null : this.g.world.plan }; }
  pct() { return this.g.S ? completion(this.g.S, this.compCtx()).pct : 0; }
  updatePct() { if (this.pctEl) this.pctEl.textContent = `${this.pct()}%`; }
  note(text) {
    const S = this.g.S;
    const line = `[${S ? `D${Math.floor(S.t / 86400) + 1} ${fmtClock(S.t)} L${totalLevel(S.player)}` : '-'}] ${text}`;
    this.log.push(line);
    if (this.log.length > 1500) this.log.shift();
    if (text.startsWith('ERROR')) { this.errors.push(line); if (this.errors.length > 100) this.errors.shift(); }
    if (this.echo) console.log('[demo]', line);
  }
  // What a run did, for the console: Demo.report()
  report() {
    const S = this.g.S, C = S ? completion(S, this.compCtx()) : null;
    return {
      percent: C?.pct ?? 0, day: S ? Math.floor(S.t / 86400) + 1 : 0, date: S ? `${fmtDate(S.t)} ${fmtClock(S.t)}` : '', level: S ? totalLevel(S.player) : 0, coin: S?.coin,
      status: `${this.status} · ${this.sub}`, finished: this.finished, fights: this.fights, losses: this.losses, deaths: this.deaths, stuck: this.stuck,
      gameSeconds: Math.round(this.t), realSeconds: Math.round((Date.now() - this.startedAt) / 1000),
      parts: C ? C.parts.map((p) => `${p.name} ${p.have}/${p.need}`) : [],
      missing: C ? missing(C).map((m) => `${m.part}: ${m.item.name}${m.item.why ? ` (${m.item.why})` : ''}`) : [],
      missed: C ? C.parts.flatMap((p) => p.items.filter((i) => i.missed).map((i) => `${p.id}: ${i.name}${i.why ? ` (${i.why})` : ''}`)) : [],
      skipped: this.plan ? [...this.plan.fails].filter(([, n]) => n >= 3).map(([k]) => k) : [],
      errors: this.errors.slice(-20), log: this.log.slice(-400),
    };
  }

  // ------------------------------------------------------------- timing
  // Everything the runner waits for is counted in game steps' time, so it keeps pace at any speed.
  frame(dt) {
    this.t += dt;
    if (!this.on) return;
    if (this.g.input.pressed.has('Escape') && !this.g.ui.modal && this.g.mode !== 'battle') { this.g.input.pressed.delete('Escape'); this.pause(); return; }
    for (let i = this.timers.length - 1; i >= 0; i--) if (this.timers[i].at <= this.t) this.timers.splice(i, 1)[0].res();
    this.steer(dt);
    this.cool -= dt;
    if (this.cool <= 0) { this.cool = 0.1; try { this.watch(); } catch (e) { this.note('ERROR watch: ' + e.message); } }
  }
  // What the runner was waiting on (a step's time) has come: it carries on before the game takes its next step.
  async settle() { for (let k = 0; k < 16; k++) await null; }
  sleep(sec) {
    if (!this.on) return Promise.reject(new Stop());
    return new Promise((res, rej) => this.timers.push({ at: this.t + sec, res, rej }));
  }
  async until(fn, timeout = 120, step = 0.1) {
    const end = this.t + timeout;
    while (!fn()) { if (this.t > end) return false; await this.sleep(step); }
    return true;
  }
  // free to act: walking about, nothing on screen, no scene, no event playing out round you
  isFree() {
    const g = this.g;
    return g.mode === 'explore' && !g.ui.modalOpen() && !this.sceneHeld() && !g.cine && !g.loading;
  }
  // a scene playing that holds you where you are (not a visit you walk about in: the Tomb, Feo Berkana, whose scene
  // is the whole of it)
  sceneHeld() { const g = this.g; return !!g.scenes.active && !g.tomb; }
  idle(timeout = 1800) { return this.until(() => this.isFree(), timeout); }

  // ------------------------------------------------- answering the screen
  // Whatever is on screen gets an answer here: lines of a scene, a choice put to you, a message, a battle, death.
  // An errand that works a window itself says so (this.owned > 0) and the windows it opens are left to it; the
  // answers it expects to other questions it pushes (answering()).
  info() {
    const ui = this.g.ui, m = ui.modal;
    if (!m) return null;
    const kind = m.classList.contains('scene') ? 'scene' : m.classList.contains('dlg') ? 'dlg' : m.querySelector('[data-ok]') && m.querySelectorAll('button').length <= 2 ? 'message'
      : m.querySelector(':scope > .col [data-i]') ? 'choice' : 'window';
    const text = (m.querySelector('.say, p.pre, p')?.textContent || '').trim();
    const title = (m.querySelector('h2, .who')?.textContent || '').trim();
    const buttons = [...m.querySelectorAll(kind === 'scene' || kind === 'dlg' ? '[data-o]' : kind === 'choice' ? '[data-i]' : 'button')].map((b) => ({ el: b, label: (b.dataset.o != null && b.firstElementChild?.tagName === 'SPAN' ? b.textContent.slice(b.firstElementChild.textContent.length) : b.textContent).trim(), off: b.disabled || b.classList.contains('off') }));
    return { kind, m, text, title, buttons };
  }
  watch() {
    const g = this.g, ui = g.ui;
    // a cutscene: its captions are tapped on
    if (g.cine) { const cap = document.querySelector('.cine.on .cine-cap'); if (cap && this.t - (this.cineAt || 0) > 1.2) { this.cineAt = this.t; cap.click(); } return; }
    // death: back to the last autosave
    const death = ui.screen?.classList?.contains('death') ? ui.screen : null;
    if (death) {
      if (this.deathSeen !== death) { this.deathSeen = death; this.deaths++; this.note(`died (${(death.querySelector('p')?.textContent || '').slice(0, 80)})`); this.plan?.died(); this.cool = 1; return; }
      const load = death.querySelector('[data-a="load"]') || death.querySelector('[data-a="heir"]');
      if (load) { this.press(load); this.cool = 2; }
      return;
    }
    if (g.mode === 'battle') { this.battle(); return; }
    const I = this.info();
    if (!I) { this.seen = null; return; }
    if (this.seen !== I.m) { this.seen = I.m; this.seenAt = this.t; this.cool = Math.min(0.8, 0.25 + I.text.length * 0.002); return; }
    for (let i = this.answers.length - 1; i >= 0; i--) {
      const pick = this.answers[i](I);
      if (pick === false) return; // left to whoever pushed it
      if (pick) { this.press(pick.el || pick); this.cool = 0.25; return; }
    }
    if (this.owned > 0 && (I.kind === 'window' || I.kind === 'dlg')) return;
    const pick = this.defaultAnswer(I);
    if (pick) { this.press(pick.el || pick); this.cool = 0.25; }
  }
  defaultAnswer(I) {
    const on = I.buttons.filter((b) => !b.off), by = (re) => on.find((b) => re.test(b.label));
    if (I.kind === 'message') return I.m.querySelector('[data-ok]');
    if (I.kind === 'choice') {
      // an event of the story about to happen: go and take part
      if (/It will happen|about to happen right here/.test(I.text)) return by(/take part/i);
      return this.plan?.choose?.(I) || by(/^(OK|Continue|Go on|Stay|Leave it|No|Not now)/i) || on[0];
    }
    if (I.kind === 'scene') return this.plan?.sceneChoice?.(I) || on[0];
    if (I.kind === 'dlg') return by(/^(Goodbye|Farewell|Leave|Nothing|Never mind|Bye|\(Leave\)|Walk away|Back away)/i) || on[on.length - 1];
    // a window nobody asked for: closed
    return I.m.querySelector('[data-close]') || by(/^(Close|Done|Cancel|Leave|Back)$/i);
  }
  async answering(fn, body) {
    this.answers.push(fn);
    try { return await body(); } finally { const i = this.answers.indexOf(fn); if (i >= 0) this.answers.splice(i, 1); }
  }
  // An errand that works windows itself.
  async owning(body) { this.owned++; try { return await body(); } finally { this.owned--; } }
  battle() {
    const bv = this.g.battleView;
    if (!bv.b) return;
    if (this.battleSeen !== bv.b) {
      this.battleSeen = bv.b; this.fights++;
      const foes = bv.b.units.filter((u) => u.side !== 'ally').map((u) => u.name);
      this.say('In battle', `Auto · ${[...new Set(foes)].slice(0, 3).join(', ')}${foes.length > 3 ? '…' : ''}`);
      this.note(`battle: ${[...new Set(foes)].join(', ')}`);
      bv.b.demoSeen = true;
    }
    if (bv.over) {
      if (!bv.b.demoEnd) { bv.b.demoEnd = true; if (bv.b.state !== 'victory') { this.losses++; this.note(`battle ${bv.b.state}`); } }
      return;
    }
    // a fight it cannot win, as the game rates those still standing (deadly or worse): it runs, where it may, as a
    // player would (and comes back stronger); read again every few seconds as the fight turns
    const b = bv.b;
    if (b.canFlee && !bv.watch && this.t - (b.demoRated ?? -9) > 3) {
      b.demoRated = this.t;
      try {
        const live = b.units.filter((u) => u.alive), r = assess(live.filter((u) => u.side === 'ally'), live.filter((u) => u.side !== 'ally'), this.g.S.inv);
        if ((r.edge < -0.25 || r.cantHurt) && !b.demoRun) this.note(`running from it (${r.danger.name})`);
        b.demoRun = r.edge < -0.25 || r.cantHurt;
      } catch { b.demoRun = false; }
    }
    if (b.demoRun && !bv.watch) {
      if (bv.auto) { const a = bv.main?.querySelector('[data-cmd="autoall"]'); if (a) { this.press(a); this.cool = 0.3; } return; }
      if (!bv.cur?.controlled || bv.busy) return;
      const f = bv.main?.querySelector('[data-cmd="flee"]:not([disabled])') || bv.main?.querySelector('[data-cmd="auto"]');
      if (f) { this.press(f); this.cool = 0.4; }
      return;
    }
    if (!bv.auto && !bv.watch) { const a = bv.main?.querySelector('[data-cmd="autoall"]'); if (a) { this.press(a); this.cool = 0.4; } }
  }
  press(node) {
    if (!node) return;
    node.classList?.add('demo-press');
    setTimeout(() => node.classList?.remove('demo-press'), 160);
    node.click();
  }
  async click(node, pause = 0.3) {
    if (!node || !node.isConnected) return false;
    this.press(node);
    await this.sleep(pause);
    return true;
  }
  // a button in the open window by its label (a regexp), or by a selector
  find(test) {
    const m = this.g.ui.modal || this.g.ui.screen;
    if (!m) return null;
    if (typeof test === 'string') return m.querySelector(test);
    return [...m.querySelectorAll('button, .opt, [data-o], [data-i]')].find((b) => !b.disabled && test.test(b.textContent.trim())) || null;
  }
  async tap(test, wait = 3) {
    let n = null;
    await this.until(() => (n = this.find(test)), wait);
    if (!n) return false;
    return this.click(n);
  }
  async key(k) { this.g.input.pressed.add(k); await this.sleep(0.15); }
  async closeAll() {
    for (let i = 0; i < 6 && this.g.ui.modal; i++) {
      const m = this.g.ui.modal, b = m.querySelector('[data-close]') || this.find(/^(Close|Done|Leave|Goodbye|Farewell|Back|OK)$/i);
      if (b) await this.click(b); else { this.g.ui.close(); await this.sleep(0.2); }
    }
    if (this.g.mode === 'dialogue' || this.g.mode === 'menu') this.g.mode = 'explore';
  }

  // ------------------------------------------------------------ walking
  // The stick, as a thumb on the left of the screen pushes it: forward is the way the camera looks.
  stick(x, y) { const m = this.g.input.move; m.x = x; m.y = y; }
  // Walk (or ride) to (x, z): along the roads when it is far, over the ground when it is near, with a way found round
  // what is in the way when it gets stuck. Resolves true there (within reach), false if it could not get there.
  go(x, z, o = {}) {
    const g = this.g, P = g.player.body.pos;
    const reach = o.reach ?? 2.5;
    if (this.walk) this.endWalk(false);
    const legs = g.city || o.direct ? [{ x, z }] : route(P.x, P.z, x, z);
    // in a city (its streets, bridges, stairs and walls: the dwarves' city has a chasm across it), the way is found on
    // the ground before setting out, as someone who has the map in their head would walk it
    // (and anywhere, when what it wants is on another floor: up the stairs to the chest above the bed)
    let pts = null;
    const floor = o.y != null && Math.abs(P.y - o.y) > 1.5;
    if (floor || (g.city && !o.direct && Math.hypot(P.x - x, P.z - z) > 24)) {
      const path = groundPath(g.world, P.x, P.y, P.z, x, o.y ?? null, z, 300000);
      if (path && path.length > 2) pts = thin(path, 3);
    }
    return new Promise((res, rej) => {
      this.walk = { legs, li: 0, pts, pi: pts ? 1 : 0, x, z, reach, res, rej, stuck: 0, best: 1e9, last: { x: P.x, z: P.z }, since: this.t, prog: this.t, tries: 0,
        limit: o.limit ?? Math.max(120, Math.hypot(P.x - x, P.z - z) * 1.2), started: this.t, label: o.label || '', y: o.y, follow: o.follow || null };
    });
  }
  endWalk(ok) { const w = this.walk; if (!w) return; this.walk = null; this.stick(0, 0); w.res(ok); }
  steer(dt) {
    const w = this.walk, g = this.g;
    if (!w) return;
    if (g.mode !== 'explore' || g.ui.modalOpen() || this.sceneHeld()) { this.stick(0, 0); return; } // held: a window, a scene, a battle
    const P = g.player.body.pos;
    // after someone who moves (a group it is hunting): where they are now
    if (w.follow && w.legs.length === 1 && !w.pts) { w.x = w.legs[0].x = w.follow.x; w.z = w.legs[0].z = w.follow.z; }
    const dGoal = Math.hypot(w.x - P.x, w.z - P.z);
    if (dGoal <= w.reach) {
      // there, but on the wrong floor (under it, or over it): the way up or down found on the ground, twice at most
      if (w.y == null || Math.abs(P.y - w.y) <= 1.5) { this.endWalk(true); return; }
      if (!w.pts) {
        const path = (w.yTries = (w.yTries || 0) + 1) <= 2 ? groundPath(g.world, P.x, P.y, P.z, w.x, w.y, w.z, 300000) : null;
        const e = path?.[path.length - 1];
        if (!e || path.length < 3 || Math.abs(e.y - w.y) > 1) { this.endWalk(false); return; }
        w.pts = thin(path, 3); w.pi = 1; w.prog = this.t;
      }
    }
    if (this.t - w.started > w.limit) { this.note(`walk gave up${w.label ? ` (${w.label})` : ''}: ${Math.round(dGoal)} from ${Math.round(w.x)},${Math.round(w.z)}`); this.endWalk(false); return; }
    // the next point: on a path found on the ground, else the next waypoint of the route
    let tx, tz;
    if (w.pts) {
      // a point passed only at its own height (the feet a block below its cell at most, over a low top of ground)
      const at = (q) => Math.hypot(q.x - P.x, q.z - P.z) < 0.9 && P.y > q.y - 1.6 && P.y < q.y + 1;
      while (w.pi < w.pts.length - 1 && at(w.pts[w.pi])) w.pi++;
      // slipped off it, down below the ledge it runs along, or up onto a way over the one it goes along (it would only
      // steer at the points from the wrong level): the way found again from where it stands, to where that path went
      const was = w.pts[Math.max(0, w.pi - 1)], next = w.pts[w.pi];
      if (g.player.body.onGround && (P.y < Math.min(was.y, next.y) - 1.6 || P.y > Math.max(was.y, next.y) + 1) && (w.replans || 0) < 6) {
        w.replans = (w.replans || 0) + 1;
        const end = w.pts[w.pts.length - 1];
        const path = groundPath(g.world, P.x, P.y, P.z, end.x, end.y, end.z, 150000);
        if (path && path.length > 2) { w.pts = thin(path, 3); w.pi = 1; w.prog = this.t; }
      }
      const p = w.pts[w.pi]; tx = p.x; tz = p.z;
      if (w.pi >= w.pts.length - 1 && Math.hypot(tx - P.x, tz - P.z) < 0.9) w.pts = null;
    }
    if (!w.pts) {
      const L = w.legs[w.li];
      if (w.li < w.legs.length - 1 && Math.hypot(L.x - P.x, L.z - P.z) < 6) { w.li++; w.best = 1e9; }
      tx = w.legs[w.li].x; tz = w.legs[w.li].z;
    }
    // backing off after being stuck, then a wide look round
    if (w.backUntil > this.t) { g.camera.yaw = w.backYaw; this.stick(0, 1); if (g.player.body.onGround && Math.random() < 0.1) g.input.pressed.add(' '); return; }
    if (w.wide) { const k = w.wide; w.wide = 0; this.detour(w, P, k > 1 ? 400000 : 160000, k > 1 ? 170 : 110); if (w.pts) return; }
    let dx = tx - P.x, dz = tz - P.z;
    const d = Math.hypot(dx, dz);
    // a group it could not beat, near the way: kept wide of (they come for you within their reach)
    const A = this.avoid(P);
    if (A) { dx = dx / (d || 1) + A.x; dz = dz / (d || 1) + A.z; }
    // the camera turned to look the way to go (fx = -sin(yaw), fz = -cos(yaw): game.js updateExplore)
    g.camera.yaw = Math.atan2(-dx, -dz);
    const slowNear = dGoal < 4 ? 0.55 : 1;
    this.stick(0, d < 0.4 ? 0 : slowNear);
    // progress: getting nearer to where it is going
    const moved = Math.hypot(P.x - w.last.x, P.z - w.last.z);
    if (moved > 1.2) { w.last = { x: P.x, z: P.z }; w.prog = this.t; }
    const still = this.t - w.prog;
    if (still > 0.6 && g.player.body.onGround) g.input.pressed.add(' '); // a step too high: jump it
    if (still > 2.5 && !w.pts) this.detour(w, P);
    else if (still > 6 && w.pts) { w.pts = null; w.prog = this.t; w.tries++; }
    if (still > 14 || w.tries > 5) this.unstick(w, P);
  }
  // Away from the monster groups near you that it would not beat (the game's danger rating: worse than fair), as a
  // push to add to the way it is going, or null. Worked out a few times a second.
  avoid(P) {
    const g = this.g;
    if (this.t - (this.avoidAt || 0) < 0.25) return this.avoidV;
    this.avoidAt = this.t; this.avoidV = null;
    let ax = 0, az = 0;
    for (const pk of g.entities.packs || []) {
      const e0 = pk.ents?.[0];
      if (!e0 || pk.friendly || Math.hypot(e0.body.pos.x - P.x, e0.body.pos.z - P.z) > 40) continue;
      const th = g.packThreat(pk);
      if ((th?.edge ?? 1) >= 0.1) continue;
      const reach = (pk.aggro || 10) + 7;
      for (const e of pk.ents) {
        const ex = P.x - e.body.pos.x, ez = P.z - e.body.pos.z, dd = Math.hypot(ex, ez);
        if (dd > reach || dd < 0.01) continue;
        const k = (reach - dd) / reach * 2.2;
        ax += ex / dd * k; az += ez / dd * k;
      }
    }
    if (ax || az) this.avoidV = { x: ax, z: az };
    return this.avoidV;
  }
  // Stuck against something: a way round it, found on the ground toward the next waypoint (or the goal).
  detour(w, P, budget = 40000, ahead = 60) {
    const L = w.legs[w.li], far = Math.hypot(L.x - P.x, L.z - P.z), k = Math.min(1, ahead / (far || 1));
    const tx = P.x + (L.x - P.x) * k, tz = P.z + (L.z - P.z) * k;
    const path = groundPath(this.g.world, P.x, P.y, P.z, tx, w.li === w.legs.length - 1 && w.y != null ? w.y : null, tz, budget);
    w.prog = this.t; w.tries++;
    if (path && path.length > 2) { w.pts = thin(path, 3); w.pi = 1; }
  }
  // Truly stuck (a hole, a corner the paths cannot see out of): it backs off the way it came, jumping, then looks for a
  // way much further round, and further still the next time; stuck a third time in the same place, the walk is given
  // up (the errand that wanted it fails, and is not tried again for a while). Stuck somewhere new, well on from there,
  // it starts again. Counted and logged: a place a player would be stuck too, to fix in the world.
  unstick(w, P) {
    this.stuck++;
    if (w.backed && Math.hypot(P.x - w.backAt.x, P.z - w.backAt.z) > 30) { w.backed = 0; w.longAt = null; }
    // first, a much longer look for a way round, as far as 200 blocks on toward where it is going (a ravine or a ridge
    // the short look cannot see the end of), once in each place it is stuck
    if (!w.longAt || Math.hypot(P.x - w.longAt.x, P.z - w.longAt.z) > 30) {
      w.longAt = { x: P.x, z: P.z };
      const L = w.legs[w.li], far = Math.hypot(L.x - P.x, L.z - P.z), k = Math.min(1, 200 / (far || 1));
      const tx = P.x + (L.x - P.x) * k, tz = P.z + (L.z - P.z) * k;
      const path = groundPath(this.g.world, P.x, P.y, P.z, tx, w.li === w.legs.length - 1 && w.y != null ? w.y : null, tz, 300000);
      const e = path?.[path.length - 1];
      if (e && path.length > 2 && Math.hypot(e.x - tx, e.z - tz) < Math.max(far * k, 1) - 10) {
        this.note(`STUCK at ${Math.round(P.x)},${Math.round(P.y)},${Math.round(P.z)} on the way to ${Math.round(w.x)},${Math.round(w.z)}${w.label ? ` (${w.label})` : ''}: the long way round (${path.length} steps)`);
        w.pts = thin(path, 3); w.pi = 1; w.prog = this.t; w.tries = 0;
        return;
      }
    }
    const give = (w.backed || 0) >= 2;
    this.note(`STUCK at ${Math.round(P.x)},${Math.round(P.y)},${Math.round(P.z)} on the way to ${Math.round(w.x)},${Math.round(w.z)}${w.label ? ` (${w.label})` : ''}${give ? ': given up' : ''}`);
    if (give) { this.endWalk(false); return; }
    const L = w.legs[w.li];
    w.backed = (w.backed || 0) + 1; w.backAt = { x: P.x, z: P.z }; w.backUntil = this.t + 1.5; w.wide = w.backed;
    w.backYaw = Math.atan2(L.x - P.x, L.z - P.z) + (Math.random() < 0.5 ? 0.6 : -0.6); // away from it (the camera looks the other way), a little aside
    w.prog = this.t; w.tries = 0; w.pts = null;
  }

  // ------------------------------------------------------------- the run
  async run() {
    try {
      if (!this.g.S || this.g.mode === 'title' || this.g.mode === 'create') await this.begin();
      await this.plan.run();
      this.finish();
    } catch (e) {
      if (e instanceof Stop) return;
      this.note('ERROR run: ' + (e?.stack || e));
      console.error(e);
      // carry on after a moment: one errand going wrong is not the end of the run
      if (this.on) { await new Promise((r) => setTimeout(r, 500)); if (this.on) this.run(); }
    }
  }
  finish() {
    this.finished = true; this.on = false;
    this.stick(0, 0);
    const C = completion(this.g.S, this.compCtx());
    this.say(`Finished: ${C.pct}%`, 'Nothing left that it can do. The save is yours.');
    this.note(`FINISHED at ${C.pct}%`);
    this.g.autosave('demo', true);
    this.drawHud();
  }
  // A new game, made on the creation screens as a player makes one; or the demo's save, continued.
  async begin() {
    const g = this.g, ui = g.ui;
    if (!this.fresh) {
      this.say('Loading', 'The demo\'s save');
      ui.setScreen(null);
      if (g.load('auto')) { await this.until(() => g.S && g.mode !== 'title', 30); this.note('continued'); return; }
    }
    this.say('A new game', 'Making a character');
    await this.until(() => ui.screen?.dataset?.title, 10);
    await this.tap('[data-a="new"]');
    await this.until(() => g.mode === 'create', 5);
    const scr = () => ui.screen;
    const name = scr().querySelector('#cname');
    if (name) { name.value = 'Demo'; name.dispatchEvent(new Event('input')); }
    await this.sleep(0.3);
    await this.click(scr().querySelector('[data-next]')); // Race: human
    await this.click(scr().querySelector('[data-race="human"]'));
    await this.click(scr().querySelector('[data-next]')); // Class: a fighter
    await this.click(scr().querySelector('[data-cls="fighter"]'));
    await this.click(scr().querySelector('[data-next]')); // Attributes: strength, then constitution, then dexterity
    for (const a of ['str', 'str', 'str', 'str', 'str', 'con', 'con', 'con', 'con', 'dex', 'dex', 'dex', 'wis', 'cha']) {
      const b = scr().querySelector(`[data-inc="${a}"]`);
      if (b && !b.disabled) await this.click(b, 0.08);
    }
    await this.click(scr().querySelector('[data-next]')); // Appearance: as it came
    await this.click(scr().querySelector('[data-next]')); // Origin: by Carne
    await this.click(scr().querySelector('[data-origin="carne"]'));
    await this.click(scr().querySelector('[data-start]'));
    await this.until(() => g.S && g.mode !== 'create', 30);
    this.note('new game: Demo, a human fighter, by Carne');
  }
}
