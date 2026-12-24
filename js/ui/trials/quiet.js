// Three more of the mentors' tests in real time (rules: sim/trials.js; frame: frame.js): Keep them alive, Unseen, and
// Win it over.
import { B } from '../../data/blocks.js';
import { el, esc } from '../dom.js';
import { icon } from '../icons.js';
import { THREE } from '../../render/trialstage.js';
import { prop } from '../../render/trialprops.js';
import { humanoid, presetModel, randomLook, playAction, disposeModel, flash } from '../../render/models.js';
import { AILS, TOOLS, SIGNS, SIGHT } from '../../sim/trials.js';
import { Screen } from './screen.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ------------------------------------------------------------------------------------------ Keep them alive
const TOOL_ICON = { bandage: 'cross', antidote: 'flask', water: 'drop', light: 'sun' }, AIL_ICON = { bleed: 'drop', poison: 'venom', burn: 'flame' }, AIL_COL = { bleed: 0xd8281c, poison: 0x7ad04a, burn: 0xff8a30 };
const TOOL_COL = { bandage: 0xf6f0e2, antidote: 0x6ae070, water: 0x6ac8ff, light: 0xffe890 };
const SICK = { ra_grove: ['elf', 'dark_elf', 'elf'], ra_wolf_priest: ['werewolf', 'werewolf', 'human'], ra_guardian_angel: ['human', 'dwarf', 'elf'], ja_apothecary: ['human', 'goblin', 'dwarf'], gu_sage: ['human', 'werewolf', 'dwarf'] };
const KEYS_BED = ['q', 'w', 'e', 'a', 's', 'd'];
class HealScreen extends Screen {
  // how the beds stand: [columns, rows]
  grid() { const n = this.R.sick.length; return n === 3 ? [3, 1] : this.f.wide ? (n === 4 ? [4, 1] : [3, 2]) : n === 4 ? [2, 2] : [2, 3]; }
  set(S) {
    const [c, r] = this.G = this.grid(), W = c * 1.35 + 1.2 | 0, z0 = -Math.ceil((r - 1) * 3.5 + 4), wild = S.set === 'wild' || S.set === 'graves', col = { ra_grove: B.CLOTH_GREEN, ra_wolf_priest: B.WOOL_BLUE, ja_apothecary: B.CLOTH_GREEN }[this.id] || B.WOOL_WHITE;
    return { field: { x0: -W - 1, x1: W + 1, z0: z0 - 1, z1: 5 }, paint: (p) => {
      for (let z = z0 - 1; z <= 5; z++) for (let x = -W - 1; x <= W + 1; x++) { p.set(x, 0, z, Math.abs(x) <= W && z <= 3 && z >= z0 ? (wild ? B.PLANKS : B.DARK_PLANKS) : wild ? B.PATH : B.STONEBRICK); for (let y = 1; y < 7; y++) p.set(x, y, z, 0); }
      // an awning over the heads of the beds, a screen of cloth behind, lamps on the posts
      p.box(-W, 1, z0, W, 3, z0, (x) => ((x + 40) % 3 === 0 ? (col === B.WOOL_WHITE ? B.WOOL_RED : B.WOOL_WHITE) : col)); for (const x of [-W, W]) { p.box(x, 1, z0, x, 3, z0, B.LOG); p.box(x, 1, 3, x, 1, 3, B.LOG); p.set(x, 2, 3, B.LANTERN); p.set(x, 4, z0, B.LANTERN); }
      p.set(-W + 1, 1, z0 + 1, B.SHELF); p.set(W - 1, 1, z0 + 1, B.ALCHEMY); p.set(-W + 2, 1, z0 + 1, B.POTS); p.set(W - 2, 1, z0 + 1, B.BARREL);
    } };
  }
  how() { return [['cross', 'Bandage for the bleeding, antidote for the poisoned, cool water for the burned.', '<kbd>1</kbd> to <kbd>4</kbd> picks what you hold'], ['heart', 'Pick what you need, then tap the one who needs it.', `${KEYS_BED.slice(0, this.R.sick.length).map((k) => `<kbd>${k.toUpperCase()}</kbd>`).join(' ')} the beds`], ['sun', 'The healing light mends anyone, then takes a moment to come back.'], ['hourglass', `Help is ${this.R.time} seconds away. Lose no more than ${this.R.allow}.`]]; }
  at(i) { const [c, r] = this.G, row = Math.floor(i / c), col = i % c; return [(col - (c - 1) / 2) * 2.5, (row - (r - 1)) * 3.5 - 0.5]; }
  dress() {
    this.tool = 'bandage'; const races = SICK[this.id] || ['human', 'elf', 'human', 'dwarf'];
    this.beds = this.R.sick.map((p, i) => {
      const [x, z] = this.at(i), look = randomLook('sick' + this.f.o.seed + this.id + i, races[i % races.length], { sex: i % 2 ? 'f' : 'm' });
      this.put('cot', [0x7a94b8, 0xb88a7a, 0x8aa87a][i % 3], x, 0, z, 0, { scale: 1.12 });
      const a = this.stage.actor(this.sized(humanoid({ ...look, armor: 'cloth', armorCol: 0xe8e0cc, weapon: 'none', helm: 'none' }), 1.75), x, z + 0.92, 0, 'sleep'); a.m.position.y = 0.42;
      const b = el('div', 'tr-bed'); b.innerHTML = `<div class="ails"></div><div class="hp"><i></i></div>${this.g.input.touch ? '' : `<kbd>${KEYS_BED[i].toUpperCase()}</kbd>`}`; this.f.lay.appendChild(b);
      return { x, z, a, b, ails: b.firstChild, hp: b.querySelector('.hp'), bar: b.querySelector('.hp i'), key: '' };
    });
    for (let k = 0; k < 40; k++) for (const q of this.beds) q.a.m.userData.rig && (q.a.m.userData.rig.body.rotation.x = -Math.PI / 2); // (already lying down)
    const [c] = this.G; this.me = this.you(null, 0.9, 1.3); this.spot = [0.9, 1.3]; this.them = this.mentor(this.f.wide ? c * 1.25 + 0.9 : c * 1.25 - 0.3, this.f.wide ? 0.4 : 1.5, -2.2);
  }
  pads(p) {
    p.classList.add('tools'); p.innerHTML = Object.entries(TOOLS).map(([k, n], i) => `<button class="tr-pad t-${k}" data-t="${k}">${icon(TOOL_ICON[k])}<span>${esc(n)}</span>${this.g.input.touch ? '' : `<kbd>${i + 1}</kbd>`}<i></i></button>`).join('');
    this.btn = {}; for (const b of p.children) { this.btn[b.dataset.t] = b; this.f.press(b, () => this.pick(b.dataset.t)); } this.pick('bandage');
  }
  pick(t) { this.tool = t; for (const [k, b] of Object.entries(this.btn)) b.classList.toggle('sel', k === t); }
  fit() { const [c, r] = this.G, w = c * 1.25, z = -(r - 1) * 3.5; this.stage.view({ dir: this.f.wide ? [0, 0.95, 1] : [0, 1.25, 1], pts: [[-w - 0.2, 0, 1], [w + 0.2, 0, 1], [-w, 2.1, z - 2], [w, 2.1, z - 2], [0, 0, 1.4]], rect: this.f.free(), fov: 40, pad: 0.02, time: 0.4 }); }
  key(k) { const i = KEYS_BED.indexOf(k), t = Object.keys(TOOLS)[+k - 1]; if (t) this.pick(t); else if (i >= 0 && i < this.beds.length) this.go(i); }
  tap(x, y) { let best = null, bd = 1e9; this.beds.forEach((b, i) => { const p = this.stage.px(b.x, 0.5, b.z), u = this.stage.px(b.x + 1.2, 0.5, b.z), d = Math.hypot(p.x - x, p.y - y) / Math.max(20, Math.abs(u.x - p.x)); if (d < bd) { bd = d; best = i; } }); if (best != null && bd < 1.35) this.go(best); }
  go(i) { const b = this.beds[i]; if (this.R.sick[i].dead) return; this.spot = [b.x + (b.x > 0.1 ? -0.98 : 0.98), b.z + 0.1]; this.face = b; this.R.use(this.tool, i); }
  bar() { return { k: 1 - this.R.t / this.R.time }; }
  tick(dt) {
    const R = this.R, m = this.me.m, dx = this.spot[0] - m.position.x, dz = this.spot[1] - m.position.z, d = Math.hypot(dx, dz), s = Math.min(d, dt * 9);
    if (d > 0.05) { m.position.x += dx / d * s; m.position.z += dz / d * s; m.rotation.y = Math.atan2(dx, dz); this.me.state = 'run'; } else { this.me.state = 'idle'; if (this.face) m.rotation.y = Math.atan2(this.face.x - m.position.x, this.face.z - m.position.z); }
    this.f.stat('t', 'until help', Math.max(0, Math.ceil(R.time - R.t)) + 's'); f_lost(this);
    this.btn.light.disabled = R.cd > 0; this.btn.light.lastElementChild.style.transform = `scaleX(${R.cd / R.lightCd})`;
  }
  after(dt) {
    this.beds.forEach((b, i) => {
      const p = this.R.sick[i], at = this.stage.px(b.x, 1.15, b.z - 0.9); b.b.style.transform = `translate(-50%, -100%) translate(${at.x}px, ${at.y}px)`;
      const key = p.dead ? 'x' : Object.keys(p.ails).join(); if (b.key !== key) { b.key = key; b.ails.innerHTML = p.dead ? `<em class="gone">${icon('heartX')}</em>` : key ? key.split(',').map((a) => `<em class="a-${a}">${icon(AIL_ICON[a])}</em>`).join('') : ''; b.b.classList.toggle('dead', p.dead); }
      b.bar.style.width = p.hp + '%'; b.hp.className = 'hp ' + (p.hp < 30 ? 'low' : p.hp < 60 ? 'mid' : '');
      if (this.f.phase !== 'play') return;
      for (const a in p.ails) if (Math.random() < dt * 14) { const X = b.x + (Math.random() - 0.5) * 0.5, Z = b.z + (Math.random() - 0.4) * 1.2; this.fx.p(a === 'bleed' ? { x: X, y: 0.75, z: Z, vx: (Math.random() - 0.5) * 0.8, vy: 0.9, vz: (Math.random() - 0.5) * 0.4, g: 5, life: 0.7, size: 0.08, col: 0xc01c14, glow: false } : a === 'poison' ? { x: X, y: 0.7, z: Z, vy: 0.5, life: 1.1, size: 0.12, size1: 0.02, col: Math.random() < 0.4 ? 0xb8f08a : 0x6ac040, glow: false } : { x: X, y: 0.7, z: Z, vy: 1.1, life: 0.6, size: 0.17, size1: 0.02, col: Math.random() < 0.5 ? 0xffb040 : 0xff6a20 }); }
    });
  }
  on = {
    ail: (e) => { const b = this.beds[e.i]; this.f.pop(b.x, 1.5, b.z - 0.6, AILS[e.a].name + '!', 'warn'); flash(b.a.m, AIL_COL[e.a], 0.25); this.tone({ f: 330, f2: 250, type: 'triangle', d: 0.2, g: 0.05 }); },
    light: (e) => { const b = this.beds[e.i], p = V(b.x, 0.4, b.z); playAction(this.me.m, 'raise', 0.5); this.fx.pillar(p, 0.7, 4, 0xffe890, 0.7); this.fx.ring(p, 0.2, 1.5, 0xfff0b0, 0.5); this.sfx('hit', { dtype: 'holy' }); this.f.pop(b.x, 1.5, b.z, '+42', 'gold'); },
    cured: (e) => { const b = this.beds[e.i]; playAction(this.me.m, 'work', 0.45); this.fx.burst(V(b.x, 0.9, b.z), 16, { col: [TOOL_COL[e.tool], 0xffffff], glow: e.tool !== 'bandage', speed: 1.8, up: 1, g: 2, life: 0.7, size: 0.11 }); this.sfx(e.tool === 'water' ? 'splash' : 'heart'); this.f.pop(b.x, 1.5, b.z, 'Better', 'good'); },
    wrong: (e) => { const b = this.beds[e.i]; playAction(this.me.m, 'work', 1); this.f.pop(b.x, 1.5, b.z, 'Not what they need', 'bad'); this.sfx('error'); },
    lost: (e) => { const b = this.beds[e.i]; this.f.hurt(); this.f.pop(b.x, 1.5, b.z, 'Lost', 'bad'); this.tone({ f: 196, f2: 147, type: 'sine', d: 0.9, g: 0.09, verb: 0.4 }); this.fx.p({ x: b.x, y: 0.8, z: b.z, vy: 0.6, life: 1.8, size: 0.4, size1: 0.1, col: 0xcfe0ff }); },
  };
  ended(ok) { this.me.state = 'idle'; playAction(ok ? this.them.m : this.me.m, ok ? 'cheer' : 'stagger', 1.4); }
}
const f_lost = (s) => s.f.stat('l', 'lost', `${s.R.lost}/${s.R.allow}`, s.R.lost >= s.R.allow ? 'bad' : 'good');

// ------------------------------------------------------------------------------------------ Unseen
// whose house it is: [walls, their tops, the floor, what there is to hide in, who watches, the light]
const LAIR = {
  town: [B.PLASTER, B.DARK_PLANKS, B.PLANKS, 'drape', { armor: 'chain', armorCol: 0x6a7080, helm: 'kettle', weapon: 'spear' }, 'hall'],
  crypt: [B.STONEBRICK, B.DARKSTONE, B.STONE, 'reeds', { race: 'skeleton', armor: 'chain', armorCol: 0x4a4650, helm: 'none', weapon: 'spear', metal: 'rusty' }, 'cave'],
  wild: [B.STONEBRICK, B.MOSS, B.GRASS, 'bush', { armor: 'leather', armorCol: 0x5a4630, helm: 'hood', weapon: 'spear' }, 'dusk'],
  rich: [B.MARBLE, B.GOLD, B.WOOL_BLUE, 'drape', { armor: 'plate', armorCol: 0x8a94a4, helm: 'great', weapon: 'halberd' }, 'hall'],
};
const LAIR_OF = { ja_phantom_thief: 'rich', ja_shapeshifter: 'rich', ra_ghoul: 'crypt', ra_wraith: 'crypt', ra_shadow: 'crypt', ra_moon_hunter: 'wild', ra_night_stalker: 'wild', ja_ninja: 'wild' };
class StealthScreen extends Screen {
  sq(x, z) { return [x - (this.R.w - 1) / 2, z - this.R.h + 1]; }
  set(S) {
    const R = this.R, [wall, top, floor, , , light] = this.L = LAIR[LAIR_OF[this.id] || 'town'], hw = (R.w - 1) / 2, odd = Number.isInteger(hw) ? 0 : 0.5;
    this.odd = odd;
    return { ...(S.set === 'cave' ? {} : { light }), home: null, field: { x0: -Math.ceil(hw) - 2, x1: Math.ceil(hw) + 2, z0: -R.h - 1, z1: 3 }, paint: (p) => {
      for (let z = 0; z < R.h; z++) for (let x = 0; x < R.w; x++) {
        const [X, Z] = this.sq(x, z), c = R.at(x, z), rim = x === 0 || z === 0 || x === R.w - 1; for (let y = 1; y < 7; y++) p.set(X, y, Z, 0);
        p.set(X, 0, Z, c === 'S' ? B.WOOL_WHITE : c === '#' ? wall : floor); if (c === '#') { p.set(X, 1, Z, wall); p.set(X, rim ? 2 : 2, Z, rim ? top : 0); if (!rim && z < R.h - 1) p.set(X, 1, Z, wall); }
      }
      const lamps = [[0, 0], [R.w - 1, 0], [0, R.h - 1], [R.w - 1, R.h - 1], [0, R.h >> 1], [R.w - 1, R.h >> 1], [R.w >> 1, 0]]; for (const [x, z] of lamps) { const [X, Z] = this.sq(x, z); p.set(X, 3, Z, B.LANTERN); }
      let n = 0; for (let z = 2; z < R.h - 2; z++) for (let x = 2; x < R.w - 2; x++) if (R.at(x, z) === '#' && (x * 7 + z * 5) % 9 === 0 && n++ < 5) { const [X, Z] = this.sq(x, z); p.set(X, 2, Z, B.LANTERN); }
      const [dx, dz] = this.sq(R.door[0], R.h - 1); p.set(dx, 1, dz, 0); p.set(dx, 0, dz, B.WOOL_WHITE); for (let z = 1; z <= 3; z++) p.set(dx, 0, z, B.PATH);
    } };
  }
  how() { return [['eyeOff', 'Take what is on the plinth and bring it back to the door, unseen.'], ['boot', 'Tap a place to walk there.', '<kbd>Arrows</kbd> or a click to walk'], ['guard', 'The light shows where each guard is looking. Walls stop it.'], ['leaf', 'Where there is something to hide in, they do not see you unless they are on top of you.'], ['hourglass', `${this.R.lives === 1 ? 'One chance' : this.R.lives + ' chances'}, ${this.R.time} seconds.`]]; }
  dress() {
    const R = this.R, W = this.stage.world;
    for (let z = 0; z < R.h; z++) for (let x = 0; x < R.w; x++) if (R.at(x, z) === 'g') { const [X, Z] = this.sq(x, z); this.put(this.L[3], undefined, X, 0, Z, (x * 3 + z) % 4 * Math.PI / 2 * (this.L[3] === 'drape' ? 0 : 1)); }
    const [px, pz] = this.sq(...R.prize); this.put('plinth', undefined, px, 0, pz); this.prize = this.put('chalice', undefined, px, 1, pz); this.beam = null;
    this.me = this.you({ weapon: 'none', offWeapon: null, shield: false }, ...this.sq(R.x, R.z)); this.me.m.scale.multiplyScalar(0.86);
    this.G = R.guards.map((g, i) => {
      const a = this.stage.actor(this.sized(humanoid({ ...randomLook('watch' + i + this.id, this.L[4].race || 'human', { sex: i % 2 ? 'f' : 'm' }), ...this.L[4] }), 1.8), 0, 0); a.m.scale.multiplyScalar(0.9);
      const N = 26, geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * 9), 3)); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array((N + 1) * 9), 3));
      const cone = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); cone.frustumCulled = false; W.add(cone);
      return { a, cone, N, last: [0, 0] };
    });
    this.mark = this.stage.add(new THREE.Mesh(new THREE.RingGeometry(0.26, 0.4, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false })), 0, 0.06, 0); this.mark.rotation.set(-Math.PI / 2, 0, 0); this.mark.visible = false;
    this.exit = this.stage.add(new THREE.Mesh(new THREE.RingGeometry(0.3, 0.46, 28), new THREE.MeshBasicMaterial({ color: 0x9ae86a, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })), ...((s) => [s[0], 0.06, s[1]])(this.sq(...R.door))); this.exit.rotation.set(-Math.PI / 2, 0, 0);
    this.eye = el('div', 'tr-eye'); this.eye.innerHTML = `${icon('eye')}<i></i>`; this.f.lay.appendChild(this.eye); this.placeAll(0);
  }
  pads() { this.f.root.classList.add('nopads'); }
  fit() { const hw = this.R.w / 2, h = this.R.h; this.stage.view({ dir: [0, this.f.wide ? 1.7 : 1.9, 1], pts: [[-hw, 0, 0.6], [hw, 0, 0.6], [-hw, 1, -h + 0.5], [hw, 1, -h + 0.5]], rect: this.f.free(), fov: 34, pad: 0.012, time: 0.4 }); }
  tap(x, y) { const p = this.stage.floorAt(x, y, 0.1); if (!p) return; const X = Math.round(p.x + (this.R.w - 1) / 2), Z = Math.round(p.z + this.R.h - 1); let to = [X, Z]; if (!this.R.open(X, Z)) { let bd = 1.45; to = null; for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const d = Math.hypot(p.x + (this.R.w - 1) / 2 - X - a, p.z + this.R.h - 1 - Z - b); if (this.R.open(X + a, Z + b) && d < bd) { bd = d; to = [X + a, Z + b]; } } } if (to && this.R.go(...to)) { const [a, b] = this.sq(...to); this.mark.position.set(a, 0.06, b); this.mark.visible = true; } }
  bar() { return { k: 1 - this.R.t / this.R.time }; }
  tick() {
    const R = this.R, K = this.g.input.keys, d = K.has('ArrowLeft') || K.has('a') ? [-1, 0] : K.has('ArrowRight') || K.has('d') ? [1, 0] : K.has('ArrowUp') || K.has('w') ? [0, -1] : K.has('ArrowDown') || K.has('s') ? [0, 1] : null;
    if (d && R.path.length < 1) { const x = Math.round(R.x) + d[0], z = Math.round(R.z) + d[1]; if (R.open(x, z)) { R.go(x, z); this.mark.visible = false; } }
    this.f.stat('l', R.lives === 1 ? 'chance' : 'chances', R.lives, R.lives === 1 ? 'bad' : ''); this.f.stat('p', R.has ? 'to the door' : 'the prize', R.has ? 'Got it' : 'Not yet', R.has ? 'gold' : ''); this.f.stat('t', 'left', Math.ceil(R.time - R.t) + 's', R.time - R.t < 15 ? 'warn' : '');
  }
  idle() {}
  after(dt) { this.placeAll(dt); }
  placeAll(dt) {
    const R = this.R, m = this.me.m, [x, z] = this.sq(R.x, R.z), dx = x - m.position.x, dz = z - m.position.z, hid = R.at(Math.round(R.x), Math.round(R.z)) === 'g';
    if (Math.hypot(dx, dz) > 0.002) { if (Math.hypot(dx, dz) < 1) m.rotation.y = Math.atan2(dx, dz); } m.position.set(x, 0, z); this.me.state = R.moving ? 'walk' : hid ? 'kneel' : 'idle'; if (!R.path.length) this.mark.visible = false;
    if (R.has) { this.prize.position.set(x, 1.65 + Math.sin(this.stage.t * 3) * 0.05, z); this.prize.rotation.y += dt * 2; } else { const [a, b] = this.sq(...R.prize); this.prize.position.set(a, 0.98, b); this.prize.rotation.y += dt; }
    this.exit.material.opacity = R.has ? 0.55 + Math.sin(this.stage.t * 6) * 0.35 : 0;
    const p = this.stage.px(x, 2, z); this.eye.style.transform = `translate(-50%, -100%) translate(${p.x}px, ${p.y}px)`; this.eye.style.opacity = R.sus > 0.02 ? 1 : 0; this.eye.lastChild.style.width = R.sus * 100 + '%'; this.eye.classList.toggle('hot', R.sus > 0.55);
    this.G.forEach((g, i) => {
      const q = R.guards[i], [gx, gz] = this.sq(q.x, q.z), mv = Math.hypot(gx - g.last[0], gz - g.last[1]) > 0.004; g.last = [gx, gz]; g.a.m.position.set(gx, 0, gz); g.a.m.rotation.y = Math.atan2(q.dx, q.dz); g.a.state = mv ? 'walk' : 'idle';
      const seen = this.f.phase === 'play' && R.sees(q, R.x, R.z) > 0, P = g.cone.geometry.attributes.position, C = g.cone.geometry.attributes.color, ya = Math.atan2(q.dx, q.dz), c = seen ? [1, 0.22, 0.1] : [1, 0.78, 0.3];
      let prev = null;
      for (let k = 0; k <= g.N; k++) {
        const a = ya - 0.6 + 1.2 * k / g.N, sx = Math.sin(a), sz = Math.cos(a); let d = 0.3; while (d < SIGHT && R.open(Math.round(q.x + sx * d), Math.round(q.z + sz * d))) d += 0.07;
        const e = [gx + sx * d, gz + sz * d, d / SIGHT]; if (prev) { const o = (k - 1) * 3; P.setXYZ(o, gx, 0.07 + i * 0.004, gz); P.setXYZ(o + 1, prev[0], 0.07 + i * 0.004, prev[1]); P.setXYZ(o + 2, e[0], 0.07 + i * 0.004, e[1]); const f0 = 0.95, f1 = 0.8 - prev[2] * 0.55, f2 = 0.8 - e[2] * 0.55; C.setXYZ(o, c[0] * f0, c[1] * f0, c[2] * f0); C.setXYZ(o + 1, c[0] * f1, c[1] * f1, c[2] * f1); C.setXYZ(o + 2, c[0] * f2, c[1] * f2, c[2] * f2); } prev = e;
      }
      P.needsUpdate = C.needsUpdate = true;
    });
  }
  on = {
    got: () => { this.sfx('coin'); this.f.say('You have it. Now back to the door.'); const p = this.me.m.position; this.fx.burst(V(p.x, 1.2, p.z), 24, { col: [0xffe080, 0xffffff], speed: 2.4, up: 1.4, g: 4, life: 0.8, size: 0.1 }); },
    doubt: () => { this.sfx('suspect'); },
    caught: () => { this.sfx('alert'); this.f.hurt(); this.stage.shake(0.25, 0.3); if (!this.R.over) this.f.say('Seen! They throw you out of the door. Try again.', 2.2); this.mark.visible = false; },
  };
  ended(ok) { playAction(this.me.m, ok ? 'cheer' : 'stagger', 1.4); this.eye.style.opacity = 0; }
}

// ------------------------------------------------------------------------------------------ Win it over
const BEAST = { jb_druid: ['spirit_stag', 'the stag'], ja_beast_tamer: ['dire_wolf', 'the great wolf'], ja_shaman: ['forest_bear', 'the bear'], ja_spiritualist: ['spirit_stag', 'the pale stag'], ja_summoner: ['star_beast', 'the star beast'], ra_wildheart: ['boar', 'the boar'] };
const SIGN_ICON = { hand: 'heart', low: 'down', hum: 'note', back: 'back' };
class CalmScreen extends Screen {
  set() { return { field: { x0: -4, x1: 4, z0: -16, z1: 6 }, home: this.m.g ? { kind: this.m.g, x: -13, z: -16, rot: 0 } : null }; }
  how() { return [['paw', `Hold to walk up to ${this.B[1]}. Let go the moment it lifts its head and looks at you.`, 'hold <kbd>Space</kbd> or <kbd>&uarr;</kbd>'], ['eye', 'It gives a small sign before it looks up.'], ['chat', 'Sometimes it wants to know what you are. Watch what it does and answer it.', '<kbd>1</kbd> to <kbd>4</kbd> to answer'], ['heart', 'Frighten it too much and it is gone.']]; }
  get B() { return BEAST[this.id] || BEAST.jb_druid; }
  dress() {
    const kind = this.B[0]; this.z = 3; this.beast = this.stage.actor(this.sized(presetModel(kind, { seed: 'calm' + this.id }), 2.3), 0, -12.5, Math.PI / 2); this.beast.m.scale.multiplyScalar(kind === 'boar' ? 1.35 : 1.12);
    this.yaw = Math.PI / 2; this.wantYaw = this.yaw; this.me = this.you({ weapon: 'none', offWeapon: null, shield: false }, 0, 3); this.them = this.mentor(3.6, 2.4, Math.PI * 0.9);
    this.tag = el('div', 'tr-mood'); this.f.lay.appendChild(this.tag); this.dist = 0; this.nod = 0;
  }
  pads(p) {
    this.P = p; p.innerHTML = `<button class="tr-pad wide hold" data-h>${icon('boot')}<b>Hold to walk nearer</b></button><div class="tr-ask">${Object.values(SIGNS).map((s, i) => `<button class="tr-pad" data-a="${s.a}">${icon(SIGN_ICON[s.a])}<span>${esc(s.do)}</span>${this.g.input.touch ? '' : `<kbd>${i + 1}</kbd>`}</button>`).join('')}</div>`;
    this.f.press(p.querySelector('[data-h]'), () => { this.held = true; }, () => { this.held = false; }); for (const b of p.querySelectorAll('[data-a]')) this.f.press(b, () => this.R.answer(b.dataset.a));
  }
  fit() { this.look(true); }
  look(now) {
    const z = this.me ? this.me.m.position.z : 3, w = this.f.wide, near = 1 - this.R.d; if (!this.beast) return;
    this.stage.view({ dir: [w ? 0.3 : 0.16, w ? 0.36 : 0.36, 1], pts: [[-1.1, 0, z + 0.6], [1.1, 1.9, z], [-1.5, 0, -12.8], [1.5, 3 + near * 0.3, -12.8]], rect: this.f.free(), fov: 40, pad: w ? 0.04 : 0.02, time: now ? 0 : 0 });
  }
  key(k) { const s = Object.values(SIGNS)[+k - 1]; if (s && this.R.ask) this.R.answer(s.a); }
  bar() { return { k: this.R.fear / 100, cls: 'bad' }; }
  tick(dt) {
    const R = this.R, K = this.g.input.keys; R.hold = !R.ask && (this.held || K.has(' ') || K.has('ArrowUp') || K.has('w'));
    this.f.root.classList.toggle('asking', !!R.ask); this.f.stat('d', 'to go', Math.max(0, Math.round((R.d) * 14)) + ' m', R.d < 0.25 ? 'good' : ''); this.f.stat('f', 'fear', Math.round(R.fear) + '%', R.fear > 65 ? 'bad' : R.fear > 35 ? 'warn' : ''); this.f.stat('t', 'of light', Math.ceil(R.time - R.t) + 's');
    this.wantYaw = R.mood === 'graze' ? Math.PI / 2 : R.mood === 'stir' ? Math.PI * 0.32 : 0;
    const to = -11 + R.d * 14, m = this.me.m, mv = m.position.z - to; m.position.z = to; this.me.state = R.moving || mv > 0.001 ? 'walk' : 'idle'; m.rotation.y = Math.PI;
  }
  after(dt) {
    const R = this.R, b = this.beast.m, k = 1 - Math.exp(-dt * (R.mood === 'watch' ? 16 : 7)); this.yaw += (this.wantYaw - this.yaw) * k; b.rotation.y = this.yaw + (R.ask?.sign === 'paw' ? Math.sin(this.stage.t * 9) * 0.04 : 0);
    const head = b.userData.rig?.head, down = R.mood === 'graze' && !R.over ? 0.85 : 0; this.nod += (down - this.nod) * k; if (head) { head.rotation.x += this.nod; if (R.ask?.sign === 'tilt') head.rotation.z = Math.sin(this.stage.t * 2.2) * 0.4; else head.rotation.z *= 0.9; if (R.ask?.sign === 'sniff') head.rotation.x += Math.sin(this.stage.t * 11) * 0.09 - 0.12; if (R.ask?.sign === 'growl') head.rotation.x += 0.3 + Math.sin(this.stage.t * 30) * 0.03; }
    this.beast.state = R.over && !R.over.pass ? 'run' : R.ask?.sign === 'growl' ? 'ready' : 'idle';
    if (R.over && !R.over.pass) { b.rotation.y = this.yaw = Math.PI * 0.8; b.position.z -= dt * 9; b.position.x += dt * 6; }
    if (this.f.phase === 'play') { this.look(); if (R.ask?.sign === 'paw' && Math.random() < dt * 9) this.fx.burst(V(0.3, 0.1, b.position.z + 0.9), 5, { col: [0x7a5a3a, 0x9a7a52], glow: false, speed: 1.6, up: 1, g: 6, life: 0.6, size: 0.1 }); }
    const p = this.stage.px(b.position.x, (b.userData.height || 1.6) * b.scale.y + 0.35, b.position.z), t = this.tag, mood = R.over ? '' : R.ask ? 'ask' : R.mood; t.style.transform = `translate(-50%, -100%) translate(${p.x}px, ${p.y}px)`; if (t.dataset.m !== mood) { t.dataset.m = mood; t.className = 'tr-mood m-' + mood; t.innerHTML = { stir: '?', watch: icon('eye'), ask: '&hellip;' }[mood] || ''; }
  }
  on = {
    mood: (e) => { if (e.m === 'stir') this.noise({ filter: 'bandpass', f: 1400, d: 0.12, g: 0.05 }); if (e.m === 'watch') this.tone({ f: 420, f2: 560, type: 'triangle', d: 0.16, g: 0.07 }); },
    ask: (e) => { this.f.say(SIGNS[e.sign].it, 6); this.sfx('suspect'); if (e.sign === 'growl') this.tone({ f: 80, f2: 62, type: 'sawtooth', d: 0.9, g: 0.09, filter: 'lowpass', ff: 420 }); },
    yes: () => { this.f.say('It settles.', 1.4); this.sfx('heart'); const p = this.beast.m.position; this.fx.burst(V(p.x, 1.8, p.z), 14, { col: [0xffb0c8, 0xffffff, 0xa8f0b0], speed: 1.2, up: 1.4, g: -0.4, life: 1.2, size: 0.13 }); },
    no: () => { this.f.say('That was not it. It shies.', 1.8); this.f.hurt(); this.sfx('error'); playAction(this.beast.m, 'stagger', 0.5); },
    waits: () => { this.f.say('It is still waiting. Answer it.', 2); this.f.hurt(); },
  };
  ended(ok) { this.f.root.classList.remove('asking'); if (ok) { playAction(this.me.m, 'work', 1.4); const p = this.beast.m.position; this.fx.burst(V(p.x, 1.6, p.z), 40, { col: [0xffd0e0, 0xffffff, 0xb0f0c0], speed: 2, up: 1.6, g: -0.3, life: 1.6, size: 0.14 }); } }
}
void prop; void disposeModel;
export const QUIET = { heal: HealScreen, stealth: StealthScreen, calm: CalmScreen };
