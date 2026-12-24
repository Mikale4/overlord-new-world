// The last three of the mentors' tests (rules: sim/puzzles.js; frame: frame.js): Make it right, Command, and A day at
// market.
import { B } from '../../data/blocks.js';
import { el, esc } from '../dom.js';
import { icon } from '../icons.js';
import { THREE } from '../../render/trialstage.js';
import { prop, propPic, partProp } from '../../render/trialprops.js';
import { humanoid, playAction } from '../../render/models.js';
import { GOODS } from '../../data/trialwords.js';
import { ARMS } from '../../sim/puzzles.js';
import { PanelScreen } from './mind.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), up = (s) => s[0].toUpperCase() + s.slice(1);

// ------------------------------------------------------------------------------------------ Make it right
// what the last step is done at, for each craft: [the block, its colour, how it goes wrong]
const AT = { potion: ['ALCHEMY', 0x6ae0a0], engine: ['ANVIL', 0xffb050], golem: ['ALTAR', 0xffb050], forge: ['FORGE', 0xff8030], stone: ['ALCHEMY', 0xffe080], runes: ['ANVIL', 0x8ad0ff], hex: ['ALTAR', 0xc060ff], plague: ['ALCHEMY', 0xa8d030], charm: ['ANVIL', 0xffd0f0] };
class MakeScreen extends PanelScreen {
  set(S) {
    const [st] = this.A = AT[this.themeId()] || AT.potion, hot = S.set === 'cave' || st === 'FORGE';
    return { ...(hot ? { set: 'cave', light: 'cave', lava: true } : S.set === 'wild' ? {} : { light: 'dusk' }), field: { x0: -5, x1: 5, z0: -8, z1: 4 }, paint: (p) => {
      for (let z = -7; z <= 3; z++) for (let x = -5; x <= 5; x++) { p.set(x, 0, z, Math.abs(x) <= 4 && z >= -6 && z <= 1 ? (hot ? B.STONEBRICK : B.PLANKS) : hot ? B.STONE : B.PATH); for (let y = 1; y < 4; y++) p.set(x, y, z, 0); }
      p.box(-3, 1, -2, 3, 1, -2, (x) => (Math.abs(x) === 3 ? B.LOG : B.DARK_PLANKS)); p.set(0, 1, -5, B.STONEBRICK); p.set(0, 2, -5, B[st]); for (const x of [-4, 4]) { p.box(x, 1, -6, x, 2, -6, B.LOG); p.set(x, 3, -6, B.LANTERN); } p.set(-3, 1, -6, B.SHELF); p.set(3, 1, -6, B.RACK); p.set(-4, 1, -4, B.BARREL); p.set(4, 1, -4, B.CRATE);
    } };
  }
  themeId() { return this.f.theme; }
  how() { return [['scroll', 'There is one right order. The notes say enough to work it out.'], ['gear', 'Tap the parts in the order you want them, and try it.'], ['x', `${this.R.tries} tries before there is nothing left to try with.`], ['target', `Then the last step: stop the needle in the bright part, twice out of three.`, '<kbd>Space</kbd> stops it']]; }
  dress() {
    const R = this.R, gl = this.g.r.gl; this.pics = R.parts.map((q) => propPic(gl, partProp(q[2], this.themeId()), q[1])); this.on3 = new Map();
    this.them = this.mentor(this.f.wide ? -2.9 : -2, -4.2, 0.7); this.me = this.you({ weapon: 'none', offWeapon: null, shield: false }, 0.9, -0.7, Math.PI);
    this.act = { put: (v) => { if (this.R.put(+v)) this.lay(+v); this.draw(true); }, back: (v) => { if (this.R.back(+v)) { const o = this.on3.get(+v); if (o) this.stage.world.remove(o.g); this.on3.delete(+v); this.sfx('pickup'); this.relay(); this.draw(true); } }, go: () => this.tryIt(), hit: () => this.strike() };
    this.draw();
  }
  slot(k) { const n = this.R.n; return (k - (n - 1) / 2) * (n > 5 ? 0.9 : 1.02); }
  lay(i) { const q = this.R.parts[i], g = this.stage.add(prop(partProp(q[2], this.themeId()), q[1], { scale: 0.92 }), this.slot(this.R.order.indexOf(i)), 2.1, -2); this.on3.set(i, { g, y: 1, v: 0, x: g.position.x }); playAction(this.me.m, 'work', 0.4); }
  relay() { this.R.order.forEach((i, k) => { const o = this.on3.get(i); if (o) o.x = this.slot(k); }); }
  tryIt() {
    const R = this.R, parts = [...this.on3.entries()], r = R.submit(); if (r == null) return; const ok = r === R.n;
    this.fly = parts.map(([, o], k) => ({ g: o.g, t: -k * 0.12, from: o.g.position.clone() })); this.on3.clear(); this.flyOK = ok; this.flown = 0; playAction(this.me.m, 'throw', 0.6); this.draw();
  }
  strike() { if (this.R.strike() != null) { playAction(this.me.m, 'smash', 0.4); } }
  key(k) { if (this.R.heat) { if (k === ' ' || k === 'Enter') this.strike(); } else if (k >= '1' && k <= String(this.R.n)) { const i = +k - 1; if (this.R.order.includes(i)) this.act.back(i); else this.act.put(i); } else if (k === 'Enter' && this.R.order.length === this.R.n) this.tryIt(); }
  tap(x, y) { if (this.R.heat) return this.strike(); let b = null, bd = 46; for (const [i, o] of this.on3) { const p = this.stage.px(o.x, 1.4, -2), d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; b = i; } } if (b != null) this.act.back(b); }
  draw(keep) {
    const R = this.R, T = R.theme, H = R.heat, last = R.past[R.past.length - 1];
    if (H) { this.panel(`<small>${esc(T.title)}</small><h3>${esc(T.pour)}.</h3><div class="tr-needle"><i class="band"></i><u></u></div><div class="tr-pips">${[0, 1].map((i) => `<i class="${i < H.hits ? 'on' : ''}"></i>`).join('')}</div><button class="btn primary big" data-do="hit">Now!</button>`); this.nd = this.f.side.querySelector('.tr-needle u'); this.bd = this.f.side.querySelector('.band'); return; }
    this.panel(`<small>${esc(T.title)}</small><ul class="tr-notes">${R.clues.map((c) => `<li>${esc(R.text(c))}</li>`).join('')}</ul>
      <div class="tr-slots" style="--n:${R.n}">${Array.from({ length: R.n }, (_, k) => { const i = R.order[k]; return `<button class="slot ${i == null ? '' : 'full'}" ${i == null ? 'disabled' : `data-do="back" data-v="${i}"`}><em>${k + 1}</em>${i == null ? '' : `<img src="${this.pics[i]}" alt="">`}</button>`; }).join('')}</div>
      <div class="tr-parts" style="--n:${R.n > 4 ? 3 : 2}">${R.parts.map((q, i) => `<button class="part" data-do="put" data-v="${i}" ${R.order.includes(i) ? 'disabled' : ''}><img src="${this.pics[i]}" alt=""><span>${esc(up(q[0].replace(/^the /, '')))}</span></button>`).join('')}</div>
      ${last ? `<p class="why bad">Last try: ${last.right} of ${R.n} in the right place, and ${last.bad} note${last.bad === 1 ? '' : 's'} not kept to.</p>` : ''}<button class="btn primary" data-do="go" ${R.order.length < R.n ? 'disabled' : ''}>Try it <small>${R.tries} left</small></button>`, keep);
  }
  fit() { this.stage.view({ dir: [0.1, 0.42, 1], pts: [[-2.9, 0, -0.4], [2.9, 0, -0.4], [-2.9, 2.6, -5], [2.9, 2.6, -5]], rect: this.f.free(), fov: 38, pad: 0.03, time: 0.4 }); }
  tick() { const H = this.R.heat; if (H && !this.nd) this.draw(); if (H && this.nd) { this.nd.style.left = H.x * 100 + '%'; this.bd.style.left = H.band[0] * 100 + '%'; this.bd.style.width = H.band[1] * 100 + '%'; this.bd.parentElement.className = 'tr-needle ' + (H.wait > 0 ? (H.last ? 'hit' : 'miss') : ''); [...this.f.side.querySelectorAll('.tr-pips i')].forEach((q, i) => q.classList.toggle('on', i < H.hits)); } }
  after(dt) {
    const c = this.A[1], t = this.stage.t; for (const [, o] of this.on3) { o.v -= dt * 14; const y = o.g.position.y + o.v * dt; if (y < 1) { o.g.position.y = 1; if (o.v < -2) this.sfx('coin'); o.v = 0; } else o.g.position.y = y; o.g.position.x += (o.x - o.g.position.x) * Math.min(1, dt * 10); }
    if (this.fly) { let all = true; for (const q of this.fly) { q.t += dt * 2.4; if (q.t < 1) all = false; const k = Math.max(0, Math.min(1, q.t)); q.g.position.lerpVectors(q.from, V(0, 2.9, -5), k); q.g.position.y += Math.sin(k * Math.PI) * 1.5; q.g.rotation.y = k * 6; q.g.scale.setScalar(1 - k * 0.6); if (q.t >= 1 && q.g.parent) { this.stage.world.remove(q.g); this.fx.burst(V(0, 3, -5), 8, { col: [c, 0xffffff], speed: 2, up: 1.4, g: 3, life: 0.6, size: 0.12 }); } } if (all) { this.fly = null; if (this.flyOK) { this.fx.pillar(V(0, 2.4, -5), 0.6, 4, c, 0.9); this.sfx('forge'); } else { this.fx.burst(V(0, 3, -5), 40, { col: [0x2a2630, 0x5a5460, 0x8a8490], glow: false, speed: 2, up: 1.6, g: -0.6, drag: 1.2, life: 1.8, size: 0.36, size1: 0.05 }); this.sfx('error'); this.f.hurt(); } } }
    if (Math.random() < dt * (this.R.heat ? 16 : 4)) this.fx.p({ x: (Math.random() - 0.5) * 0.5, y: 3, z: -5 + (Math.random() - 0.5) * 0.5, vy: 0.8, vx: Math.sin(t * 2) * 0.2, life: 1, size: 0.13, size1: 0.02, col: c });
    this.f.stat('t', 'tries left', this.R.tries, this.R.tries === 1 ? 'bad' : ''); if (this.R.heat) this.f.stat('h', 'of 2 good', this.R.heat.hits, 'good');
  }
  on = {
    hit: () => { this.sfx('forge'); this.fx.burst(V(0, 3, -5), 30, { col: [this.A[1], 0xffffff, 0xffe080], speed: 4.5, up: 1.6, g: 8, life: 0.8, size: 0.1 }); this.f.pop(0, 3.9, -5, 'There!', 'good'); },
    miss: () => { this.sfx('error'); this.f.pop(0, 3.9, -5, 'Too soon, or too late', 'bad'); this.fx.burst(V(0, 3, -5), 16, { col: [0x5a5460, 0x8a8490], glow: false, speed: 1.4, up: 1, g: -0.4, life: 1.2, size: 0.26 }); },
  };
  ended(ok) { this.panel(`<small>${esc(this.R.theme.title)}</small><h3>${ok ? esc(this.R.theme.done) : 'That was the last of it.'}</h3>`); this.f.wait = ok ? 1.9 : 1.4; if (ok) { playAction(this.me.m, 'cheer', 1.4); playAction(this.them.m, 'cheer', 1.4); } }
}

// ------------------------------------------------------------------------------------------ Command
const ARM_NAME = ['Spears', 'Horse', 'Bows'], ARM_ICON = ['guard', 'paw', 'target'], OURS = 0x2a5ab0, THEIRS = { ja_necromancer: 0x8a3a2a, ja_warlord: 0xa02828, ra_alpha: 0x8a5a20, ra_fallen_archangel: 0xb89a3a }, OWN = { ja_necromancer: 0x4a2a7a, ra_alpha: 0x3a5a4a, ra_fallen_archangel: 0x2a2434 };
const RX = [-4.2, 0, 4.2], FZ = -11.5, OZ = -1;
class CommandScreen extends PanelScreen {
  set(S) { const road = S.set === 'graves' ? B.ASH : B.PATH, g = S.set === 'graves' ? B.DIRT : S.set === 'town' ? B.COBBLE : B.GRASS; return { ...(S.set === 'town' ? { set: 'wild', light: 'dusk' } : {}), home: this.m.g ? { kind: this.m.g, x: -15, z: -14, rot: 0 } : null, field: { x0: -7, x1: 7, z0: -15, z1: 4 }, paint: (p) => {
    for (let z = -15; z <= 4; z++) for (let x = -7; x <= 7; x++) { const on = RX.some((r) => Math.abs(x - r) < 1.4); p.set(x, 0, z, z >= 1 && z <= 2 ? B.STONEBRICK : on ? road : S.set === 'town' ? B.GRASS : g); for (let y = 1; y < 5; y++) p.set(x, y, z, 0); }
    for (let x = -7; x <= 7; x++) { p.set(x, 1, 2, x % 2 ? B.STONEBRICK : 0); } for (const x of [-7, -2, 2, 7]) p.set(x, 2, 2, B.LANTERN); for (const x of [-2, 2]) for (const z of [-12, -6]) p.set(x, 1, z, B.ROCKS);
  } }; }
  how() { return [['guard', 'Spears stop horses. Horses ride down bows. Bows shoot down spears.'], ['flag', 'Pick a company, then tap a road to send it there. Two to a road at most.', '<kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> pick, <kbd>Q</kbd> <kbd>W</kbd> <kbd>E</kbd> send'], ['skull', 'What you lose is lost for the rest of the test.'], ['check', `Hold ${this.R.need} of 9 roads, over three rounds.`]].map((h) => (h[0] === 'flag' ? ['banner', h[1], h[2]] : h)); }
  dress() {
    this.arm = 0; this.foes = [[], [], []]; this.own = [[], [], []]; this.them = this.mentor(5.6, 3, Math.PI * 1.06); this.me = this.you(null, -5.6, 3, Math.PI); this.theirs = THEIRS[this.id] || 0xa02828; this.ours = OWN[this.id] || OURS;
    this.tags = RX.map((x, i) => { const t = el('div', 'tr-tag'); this.f.lay.appendChild(t); return t; }); this.spots = RX.map((x, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.6), new THREE.MeshBasicMaterial({ color: 0x8ac0ff, transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; this.stage.add(m, x, 0.04, OZ); m.rotation.y = 0; return m; });
    this.fightT = -1; this.muster();
  }
  // a company of one arm: five of them, two before and three behind
  company(kind, col, x, z, dir, two) { const g = new THREE.Group(); for (const [a, b] of [[-0.42, 0.35], [0.42, 0.35], [-0.72, -0.4], [0, -0.4], [0.72, -0.4]]) { const s = prop(ARMS[kind], col, { scale: 0.72 }); s.position.set(a * 0.86, 0, b); g.add(s); } this.stage.add(g, x + (two ? (two === 1 ? -0.62 : 0.62) : 0), 0, z + (two === 2 ? -dir * 1.1 : 0), dir > 0 ? 0 : Math.PI); return { g, kind, x: g.position.x, z: g.position.z, dead: 0 }; }
  clear(L) { for (const q of L.flat()) this.stage.world.remove(q.g); L.forEach((q) => { q.length = 0; }); }
  muster() { this.clear(this.foes); const w = this.R.waves[this.R.round]; if (!w) return; w.forEach((f, i) => { this.tags[i].innerHTML = f.hidden ? '<b>?</b><span>in the mist</span>' : `${icon(ARM_ICON[f.kind])}<span>${ARM_NAME[f.kind]}${f.n > 1 ? ' &times;2' : ''}</span>`; if (!f.hidden) for (let k = 0; k < f.n; k++) this.foes[i].push(this.company(f.kind, this.theirs, RX[i], FZ, 1, f.n > 1 ? k + 1 : 0)); }); this.hide = w.map((f) => f.hidden); this.standing(); }
  standing() { this.clear(this.own); this.R.lanes.forEach((L, i) => L.forEach((a, k) => this.own[i].push(this.company(a, this.ours, RX[i], OZ, -1, L.length > 1 ? k + 1 : 0)))); this.show(); }
  pads(p) { p.classList.add('arms'); p.innerHTML = ARMS.map((a, i) => `<button class="tr-pad" data-a="${i}">${icon(ARM_ICON[i])}<span>${ARM_NAME[i]} <b></b></span><small>beat ${ARM_NAME[(i + 1) % 3].toLowerCase()}</small></button>`).join('') + '<button class="tr-pad go" data-go><b>Fight</b></button>'; this.btn = [...p.querySelectorAll('[data-a]')]; this.btn.forEach((b, i) => this.f.press(b, () => { this.arm = i; this.show(); })); this.f.press(this.goB = p.querySelector('[data-go]'), () => this.fight()); }
  show() { this.btn.forEach((b, i) => { const n = this.R.free(i); b.querySelector('b').textContent = '×' + n; b.classList.toggle('sel', i === this.arm); b.classList.toggle('none', !n); }); this.goB.classList.toggle('sel', this.R.lanes.some((l) => l.length)); }
  send(i) { if (this.fightT >= 0) return; if (this.R.lanes[i].length >= 2 || !this.R.free(this.arm)) { this.sfx('error'); this.f.say(this.R.lanes[i].length >= 2 ? 'Two to a road. Tap one to call it back.' : `No ${ARM_NAME[this.arm].toLowerCase()} left.`, 1.6); return; } this.R.place(i, this.arm); this.standing(); this.sfx('step', { surface: 'stone' }); }
  tap(x, y) {
    if (this.fightT >= 0) return; const p = this.stage.floorAt(x, y); if (!p) return; let i = 0, bd = 1e9; RX.forEach((r, k) => { const d = Math.abs(r - p.x); if (d < bd) { bd = d; i = k; } });
    // on a company of your own: it comes back
    for (let k = 0; k < this.own[i].length; k++) { const q = this.own[i][k], a = this.stage.px(q.x, 0.7, q.z), u = this.stage.px(q.x + 0.7, 0.7, q.z); if (Math.hypot(a.x - x, a.y - y) < Math.max(24, Math.abs(u.x - a.x))) { if (this.R.lanes[i].length < 2 && this.R.free(this.arm) && this.R.lanes[i][k] !== this.arm) break; this.R.take(i, k); this.standing(); this.sfx('pickup'); return; } }
    this.send(i);
  }
  key(k) { const q = ['q', 'w', 'e'].indexOf(k); if (k >= '1' && k <= '3') { this.arm = +k - 1; this.show(); } else if (q >= 0) this.send(q); else if (k === 'Enter' || k === ' ') this.fight(); }
  fight() { if (this.fightT >= 0 || this.R.over) return; const w = this.R.waves[this.R.round]; w.forEach((f, i) => { if (f.hidden) for (let k = 0; k < f.n; k++) this.foes[i].push(this.company(f.kind, this.theirs, RX[i], FZ, 1, f.n > 1 ? k + 1 : 0)); }); this.hide = [false, false, false]; this.tags.forEach((t) => { t.innerHTML = ''; }); this.res = this.R.fight(); this.fightT = 0; this.met = false; this.sfx('alert'); this.goB.disabled = true; }
  fit() { this.stage.view({ dir: this.f.wide ? [0, 0.72, 1] : [0, 1.05, 1], pts: [[-6, 0, 1.6], [6, 0, 1.6], [-6, 2.9, FZ - 1], [6, 2.9, FZ - 1]], rect: this.f.free(), fov: 38, pad: 0.015, time: 0.4 }); }
  bar() { return { k: this.R.held / 9, mark: this.R.need / 9, cls: this.R.held >= this.R.need ? 'ok' : '' }; }
  after(dt) {
    const R = this.R, t = this.stage.t; this.f.stat('r', 'round', `${Math.min(3, R.round + (this.fightT >= 0 ? 0 : 1))}/3`); this.f.stat('h', `of ${R.need} needed`, R.held, R.held >= R.need ? 'good' : '');
    this.spots.forEach((s) => { s.material.opacity = this.fightT >= 0 ? 0 : 0.2 + Math.sin(t * 3) * 0.06; });
    RX.forEach((x, i) => { const p = this.stage.px(x, 2.3, FZ), e = this.tags[i]; e.style.transform = `translate(-50%, -100%) translate(${p.x}px, ${p.y}px)`; e.style.display = e.innerHTML ? '' : 'none'; if (this.hide?.[i] && Math.random() < dt * 30) this.fx.p({ x: x + (Math.random() - 0.5) * 2.6, y: 0.4 + Math.random(), z: FZ + (Math.random() - 0.5) * 2, vx: 0.2, vy: 0.1, life: 1.8, size: 0.9, size1: 0.5, col: 0xd8dce8, glow: false }); });
    if (this.fightT < 0) return;
    this.fightT += dt; const T = this.fightT, k = Math.min(1, T / 1.1), e = k * k;
    this.res.forEach((r, i) => {
      const meet = r.own.length ? -6.2 : 0; this.own[i].forEach((q) => { if (!q.dead) q.g.position.z = q.z + (meet + 0.9 - q.z) * e; q.g.position.y = k < 1 ? Math.abs(Math.sin(T * 13 + q.x)) * 0.12 : 0; }); this.foes[i].forEach((q) => { if (!q.dead) q.g.position.z = q.z + (meet - 0.9 - q.z) * e; q.g.position.y = k < 1 ? Math.abs(Math.sin(T * 13 + q.x + 2)) * 0.12 : 0; });
      if (T > 1.1 && !this.met) { const p = V(RX[i], 0.8, r.own.length ? meet : 0.4); this.fx.burst(p, 26, { col: [0xffe0a0, 0xffffff, 0xb09a70], speed: 4, up: 1.2, g: 7, life: 0.7, size: 0.13 }); this.f.pop(RX[i], 2.4, p.z, r.held ? (r.clean ? 'Held, no losses' : 'Held') : 'Broken', r.held ? 'good' : 'bad'); const fall = [...r.fall]; this.own[i].forEach((q) => { const j = fall.indexOf(q.kind); if (j >= 0) { fall.splice(j, 1); q.dead = 0.01; } }); if (r.held) this.foes[i].forEach((q) => { q.dead = 0.01; }); }
      for (const q of [...this.own[i], ...this.foes[i]]) if (q.dead) { q.dead = Math.min(1, q.dead + dt * 1.6); q.g.children.forEach((c, j) => { c.rotation.x = -Math.min(1, q.dead * 1.5 + j * 0.05) * 1.45; }); q.g.position.y = -Math.max(0, q.dead - 0.6) * 1.4; }
      if (T > 1.6 && !r.held) this.foes[i].forEach((q) => { q.g.position.z = Math.min(5, q.g.position.z + dt * 5.5); });
    });
    if (T > 1.1 && !this.met) { this.met = true; this.stage.shake(0.3, 0.35); this.sfx('hit', { dtype: 'blunt', crit: true }); this.sfx('swing', { heavy: true }); }
    if (T > 2.9 && !R.over) { this.fightT = -1; this.goB.disabled = false; this.muster(); }
  }
  on = { fight: () => {}, place: () => {} };
  ended(ok) { this.f.wait = 3; playAction(this.me.m, ok ? 'cheer' : 'stagger', 1.6); playAction(this.them.m, ok ? 'cheer' : 'wave', 1.6); }
}

// ------------------------------------------------------------------------------------------ A day at market
const WARE = [['heap', 0xe8e8f0], ['bolt_cloth', 0xb03a5a], ['sacks', null], ['glass', 0xa8e0f0]];
class TradeScreen extends PanelScreen {
  set() { return { field: { x0: -6, x1: 6, z0: -7, z1: 4 }, home: null, paint: (p) => {
    for (let z = -7; z <= 4; z++) for (let x = -6; x <= 6; x++) for (let y = 1; y < 6; y++) p.set(x, y, z, 0);
    p.box(-4, 1, -4, 4, 1, -4, (x) => (Math.abs(x) === 4 ? B.LOG : B.PLANKS)); for (const x of [-4, 4]) { p.box(x, 1, -6, x, 4, -6, B.LOG); p.box(x, 2, -4, x, 3, -4, B.LOG); } p.box(-4, 4, -6, 4, 4, -4, (x) => (x & 1 ? B.WOOL_WHITE : B.WOOL_RED)); p.box(-4, 1, -7, 4, 3, -7, B.DARK_PLANKS); p.set(-3, 1, -6, B.SACKS); p.set(3, 1, -6, B.CRATE); p.set(-6, 1, -3, B.BARREL); p.set(6, 1, -4, B.CRATE); p.set(6, 1, -3, B.APPLES); p.set(-5, 1, -2, B.LANTERN); p.set(5, 1, -2, B.LANTERN);
  } }; }
  how() { return [['coin', `You start with ${this.R.start}. Make it ${this.R.goal} before the day is out.`], ['chat', 'Listen: what people say about a price comes true within the hour.'], ['eyeOff', 'What the one who sells it says is another matter.'], ['hourglass', `${this.R.hours} hours. Nothing moves until you let one pass.`]]; }
  dress() {
    this.pics = WARE.map(([id, c]) => propPic(this.g.r.gl, id, c ?? undefined)); this.piles = WARE.map(() => []); this.them = this.mentor(-2.2, -5, 0.2); this.me = this.you({ weapon: 'none', offWeapon: null, shield: false }, this.f.wide ? 2.6 : 1.6, -1.4, Math.PI * 0.9); this.folk = [];
    this.act = { buy: (v) => this.deal('buy', v), sell: (v) => this.deal('sell', v), wait: () => { this.R.wait(); if (!this.R.over) { this.hear(); this.draw(); } } }; this.hear(); this.draw(); this.stockUp();
  }
  deal(k, v) { const [i, n] = v.split(':').map(Number); if (!this.R[k](i, n)) this.sfx('error'); this.stockUp(); this.draw(); }
  // whoever is talking this hour stands about the stall
  hear() { for (const a of this.folk) this.stage.drop(a); const L = this.R.talk, n = L.length; this.folk = L.map((h, i) => { const s = (i - (n - 1) / 2), look = (this.R.hour * 7 + i * 3), a = this.stage.actor(this.sized(humanoid({ race: 'human', sex: /maid|woman|wife|lady/i.test(h.who) ? 'f' : 'm', skin: [0xe8bc94, 0xd8a078, 0xf0ccaa, 0xa87850][look % 4], hair: [0x3a2418, 0x8a5a2a, 0xc8a05a, 0x1a1418, 0x9a3a1a, 0x9a9aa0][look % 6], hairStyle: look % 5, armor: 'cloth', armorCol: h.seller ? 0xa82838 : [0x4a5a7a, 0x5a7a3a, 0x8a6a3a, 0x6a3a7a, 0x3a7a7a][look % 5], weapon: 'none' })), s * 1.7 - 0.9, h.seller ? -2.6 : -2 + Math.abs(s) * 0.5, h.seller ? 0 : -s * 0.6 + 0.4); playAction(a.m, 'wave', 1.1); return a; }); }
  stockUp() { this.R.stock.forEach((n, i) => { const want = Math.min(6, Math.ceil(n / 2)), P = this.piles[i]; while (P.length > want) this.stage.world.remove(P.pop()); while (P.length < want) { const k = P.length, [id, c] = WARE[i]; P.push(this.put(id, c ?? undefined, (i - 1.5) * 1.75 + (k % 2 - 0.5) * 0.62, 1 + Math.floor(k / 4) * 0.4, -4.18 + (Math.floor(k / 2) % 2) * 0.5 - 0.1, k, { scale: 0.62 })); } }); }
  draw() {
    const R = this.R, last = R.hour === R.hours - 1;
    this.panel(`<div class="tr-gossip">${R.talk.map((h) => `<div class="${h.seller ? 'seller' : ''}"><b>${esc(h.who)}</b><q>${esc(h.text)}</q></div>`).join('')}</div>
      <div class="tr-goods">${GOODS.map(([n], i) => { const p = R.price[i], w = R.was[i], d = p - w, can = Math.floor(R.purse / p), have = R.stock[i]; return `<div class="ware"><img src="${this.pics[i]}" alt=""><div class="nm"><b>${esc(n)}</b><small>${have ? `${have} held, paid ${Math.round(R.paid[i])}` : 'none held'}</small></div><div class="pr"><b>${p}</b>${d ? `<em class="${d > 0 ? 'up' : 'dn'}">${icon(d > 0 ? 'up' : 'down')}${Math.abs(d)}</em>` : ''}</div>
        <div class="bt"><button class="btn mini" data-do="buy" data-v="${i}:1" ${can ? '' : 'disabled'}>Buy</button><button class="btn mini" data-do="buy" data-v="${i}:999" ${can > 1 ? '' : 'disabled'}>Buy ${can > 1 ? can : 'all'}</button><button class="btn mini" data-do="sell" data-v="${i}:999" ${have ? '' : 'disabled'}>Sell${have > 1 ? ' ' + have : ''}</button></div></div>`; }).join('')}</div>
      <button class="btn primary" data-do="wait">${last ? 'Let the last hour pass' : 'Let an hour pass'} <small>${R.hours - R.hour} left</small></button>`);
  }
  key(k) { if (k === 'Enter' || k === ' ') this.act.wait(); }
  fit() { this.stage.view({ dir: [0.06, 0.34, 1], pts: [[-3.9, 0, -1.2], [3.9, 0, -1.2], [-3.9, 3.6, -4.4], [3.9, 3.6, -4.4]], rect: this.f.free(), fov: 36, pad: 0.02, time: 0.4 }); }
  bar() { return { k: this.R.worth / (this.R.goal * 1.15), mark: 1 / 1.15, cls: this.R.worth >= this.R.goal ? 'ok' : '' }; }
  after() { const R = this.R; this.f.stat('p', 'purse', R.purse, 'gold'); this.f.stat('w', `of ${R.goal} in all`, R.worth, R.worth >= R.goal ? 'good' : R.worth < R.start ? 'warn' : ''); this.f.stat('h', 'hours left', R.hours - R.hour, R.hours - R.hour < 3 ? 'warn' : ''); }
  on = { buy: () => { this.sfx('coin'); }, sell: (e) => { this.sfx('coin'); if (e.gain) this.f.pop(0, 2.6, -3, (e.gain > 0 ? '+' : '') + Math.round(e.gain), e.gain > 0 ? 'gold' : 'bad'); }, hour: () => { this.sfx('page'); this.tone({ f: 523, type: 'sine', d: 0.9, g: 0.06, fm: [2.8, 0.4], verb: 0.4 }); } };
  ended(ok) { for (const a of this.folk) playAction(a.m, ok ? 'cheer' : 'wave', 1.4); playAction(this.them.m, ok ? 'cheer' : 'wave', 1.4); }
}
export const TABLE = { make: MakeScreen, command: CommandScreen, trade: TradeScreen };
