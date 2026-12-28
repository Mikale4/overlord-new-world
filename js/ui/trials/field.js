// Three of the mentors' tests, played in the open (rules: sim/trials.js; frame: frame.js): Hold the line, Hit the marks
// and Keep time. What comes at you, what is sent up and what you play depend on whose test it is.
import { B } from '../../data/blocks.js';
import { el } from '../dom.js';
import { icon } from '../icons.js';
import { THREE } from '../../render/trialstage.js';
import { prop } from '../../render/trialprops.js';
import { humanoid, presetModel, randomLook, playAction, disposeModel } from '../../render/models.js';
import { Screen } from './screen.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const laneX = (i, n, w = 2) => (i - (n - 1) / 2) * w;
// a strip of light along a lane, brighter or fainter as wanted
function strip(stage, w, z0, z1, col, y = 0.03) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, z1 - z0), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; stage.add(m, 0, y, (z0 + z1) / 2); m.rotation.y = 0; return m;
}
// what a field is paved with where the country round it is [the way itself, what lies between, the line]
const PAVE = (S) => (S.set === 'town' ? [B.PATH, B.STONEBRICK, B.WOOL_WHITE] : S.set === 'cave' ? [B.GRAVEL, B.STONEBRICK, B.GOLD] : S.set === 'graves' ? [B.ASH, B.DIRT, B.MARBLE] : S.biome === 6 ? [B.GRAVEL, B.SNOW, B.WOOL_RED] : S.biome === 1 ? [B.DIRT, B.GRASS, B.WOOL_WHITE] : [B.PATH, B.GRASS, B.WOOL_WHITE]);

// ------------------------------------------------------------------------------------------ Hold the line
// what comes down the lanes: [what runs, what is heavy, what flies], their colour, what they break into, which roll
const COMERS = {
  dummy: { ids: ['dummy', 'ram', 'bolt'], bits: [0xd8b45a, 0x8a5f36, 0xb58a56], snd: 'blunt' },
  bones: { ids: ['skeleton', 'boneball', 'shin'], bits: [0xe6dcc4, 0xc8bca0, 0x54483a], roll: [1], snd: 'blunt' },
  stone: { ids: ['boulder', 'runestone', 'flint'], bits: [0x8c8a86, 0x6e7078, 0xa8a49c], roll: [0, 1], snd: 'blunt' },
  thorn: { ids: ['briar', 'bramble', 'dart'], bits: [0x5c7a34, 0x6a4a2c, 0xe2487a], roll: [0, 1], snd: 'pierce' },
  iron: { ids: ['sentry', 'press', 'rivet'], bits: [0xffb040, 0x8d929c, 0xffe080], snd: 'blunt' },
  light: { ids: ['spark', 'bell', 'lance'], bits: [0xffe890, 0xffffff, 0xffc850], snd: 'holy' },
  slime: { ids: ['slime', 'bigslime', 'glob'], bits: [0x6ad06a, 0xa8f0a0, 0x3a9a4a], snd: 'poison' },
  farm: { ids: ['boar', 'bigboar', 'turnip'], bits: [0x9a7a4a, 0xc8b080, 0x7a9a4a], snd: 'blunt' },
};
const COMES = { jb_knight: ['dummy', 0x2a4a9a], jb_lancer: ['dummy', 0x9a2430], ja_defender: ['dummy', 0x5a5e68], ja_halberdier: ['dummy', 0x6a2a7a], ra_angel_knight: ['light'], ra_grave_brute: ['bones'], ra_predatory: ['slime'], ra_stone: ['stone'], ra_survivor: ['farm'], ra_thorn: ['thorn'], ra_war_automaton: ['iron'] };
const LIVING = {
  skeleton: () => humanoid({ sex: 'm', race: 'skeleton', skin: 0xe6dcc4, armor: 'none', weapon: 'sword', metal: 'rusty' }),
  slime: () => presetModel('slime', { seed: Math.random() }), bigslime: () => presetModel('slime', { seed: Math.random() }),
  boar: () => presetModel('boar', { seed: Math.random() }), bigboar: () => presetModel('boar', { seed: Math.random() }),
};
const FAR = -15, NEAR = -0.9;
class HoldScreen extends Screen {
  set(S) {
    const n = this.R.lanes, w = n, P = PAVE(S), snow = S.biome === 6;
    return { field: { x0: -w - 1, x1: w + 1, z0: -17, z1: 5 }, paint: (p) => {
      for (let z = -17; z <= 5; z++) for (let x = -w - 1; x <= w + 1; x++) {
        const on = Math.abs(Math.round((x - laneX(0, n)) / 2) * 2 + laneX(0, n) - x) < 0.6 && Math.abs(x) <= w;
        p.set(x, 0, z, z === 1 ? P[2] : z > 1 ? (snow ? B.SNOW : P[1]) : on ? P[0] : P[1]); for (let y = 1; y < 5; y++) p.set(x, y, z, 0);
      }
      for (const x of [-w - 1, w + 1]) for (let z = -16; z <= 0; z += 1) p.set(x, 1, z, z % 4 === 0 ? B.STONEBRICK : B.FENCE);
      for (const x of [-w - 1, w + 1]) for (const z of [-16, 0]) p.set(x, 2, z, B.LANTERN);
    } };
  }
  how() {
    return [['shield', 'Stand in the lane something is coming down and it goes no further.', '<kbd>&larr;</kbd> <kbd>&rarr;</kbd> or the lane\'s number to move'],
      ['guard', this.tier ? 'Heavy ones have to be stopped twice. Arrows come fast.' : 'Heavy ones have to be stopped twice.'],
      ['wing', 'Shove: throws back what is close, in your lane and the ones beside it.', '<kbd>Space</kbd> to shove'], ['hourglass', `Hold for ${this.R.time} seconds. ${this.R.allow} may get past.`]];
  }
  dress() {
    const [k, col] = COMES[this.id] || ['dummy']; this.C = COMERS[k]; this.col = col; this.models = new Map(); this.free = {};
    this.me = this.you(null, laneX(this.R.at, this.R.lanes), 0); this.me.state = 'ready';
    this.them = this.mentor(0, FAR - 3.2, 0);
    this.lanes = Array.from({ length: this.R.lanes }, (_, i) => { const s = strip(this.stage, 1.7, FAR - 1, 0.6, 0xffc050); s.position.x = laneX(i, this.R.lanes); return s; });
    this.spot = strip(this.stage, 1.5, -0.7, 0.8, 0x9ad8ff, 0.04); this.spot.material.opacity = 0.35;
    this.lastX = this.me.m.position.x;
  }
  pads(p) {
    p.innerHTML = `<button class="tr-pad arrow" data-l>${icon('back')}</button><button class="tr-pad wide" data-s>${icon('wing')}<b>Shove</b><i></i></button><button class="tr-pad arrow flip" data-r>${icon('back')}</button>`;
    this.f.press(p.querySelector('[data-l]'), () => this.R.move(this.R.want - 1)); this.f.press(p.querySelector('[data-r]'), () => this.R.move(this.R.want + 1));
    this.f.press(this.shoveB = p.querySelector('[data-s]'), () => this.R.shove()); this.cool = this.shoveB.querySelector('i');
  }
  fit() { const w = this.R.lanes; this.stage.view({ dir: this.f.wide ? [0, 0.56, 1] : [0, 0.85, 1], pts: [[-w, 0, 1.6], [w, 0, 1.6], [-w, 0, FAR], [w, 0, FAR], [0, 2.4, FAR - 2]], rect: this.f.free(), fov: 44, pad: 0.03, time: 0.4 }); }
  tap(x, y) { const p = this.stage.floorAt(x, y) || this.stage.wallAt(x, y, FAR); if (p) this.R.move(p.x / 2 + (this.R.lanes - 1) / 2); }
  key(k) { if (k === 'ArrowLeft' || k === 'a') this.R.move(this.R.want - 1); else if (k === 'ArrowRight' || k === 'd') this.R.move(this.R.want + 1); else if (k === ' ' || k === 'ArrowUp' || k === 'w') this.R.shove(); else if (k >= '1' && k <= String(this.R.lanes)) this.R.move(+k - 1); }
  bar() { return { k: 1 - this.R.t / this.R.time }; }

  // one of what comes, taken from those done with if there is one
  make(kind) {
    const i = { foe: 0, heavy: 1, arrow: 2 }[kind], id = this.C.ids[i], old = (this.free[id] ||= []).pop();
    if (old) { old.o.visible = true; old.o.scale.setScalar(1); old.o.rotation.set(0, 0, 0); return old; }
    if (LIVING[id]) { const m = LIVING[id](), big = id.startsWith('big'), a = this.stage.actor(m, 0, 0, 0, 'run'), g = new THREE.Group(); this.stage.world.remove(m); g.add(m); m.scale.setScalar((big ? 1.7 : 1) * (id.endsWith('slime') ? 1.25 : 1)); this.stage.add(g); return { o: g, a, id, y: 0 }; }
    const o = prop(id, this.col), g = new THREE.Group(), roll = this.C.roll?.includes(i), r = kind === 'heavy' ? 0.78 : 0.56; g.add(o); if (roll) o.position.y = r; this.stage.add(g);
    return { o: g, spin: roll ? o : null, r, id, y: kind === 'arrow' ? 1.15 : 0 };
  }
  tick(dt) {
    const R = this.R, f = this.f, n = R.lanes, seen = new Set(), hot = new Array(n).fill(0);
    const x = laneX(R.at, n), m = this.me.m; m.position.x = x;
    const v = (x - this.lastX) / Math.max(dt, 1e-3); this.lastX = x; this.me.state = Math.abs(v) > 0.4 ? 'run' : 'ready'; m.rotation.y = Math.PI - Math.max(-1, Math.min(1, v / 8)) * 1.1;
    this.spot.position.x = laneX(R.want, n);
    for (const e of R.foes) {
      seen.add(e.id);
      let q = this.models.get(e.id); if (!q) { q = this.make(e.kind); q.kind = e.kind; q.lane = e.lane; this.models.set(e.id, q); if (e.kind === 'arrow') this.sfx('bow'); }
      const X = laneX(e.lane, n), Z = NEAR + e.d * (FAR - NEAR);
      if (e.gone == null) {
        q.o.position.set(X, q.y + (e.hit > 0 ? 0.25 * Math.sin(Math.min(1, e.hit / 0.25) * Math.PI) : 0), Z); q.o.rotation.x = 0; if (q.spin) q.spin.rotation.x += dt * e.v * (NEAR - FAR) / q.r * (e.hit > 0 ? -1 : 1);
        if (e.d < 0.42) hot[e.lane] = Math.max(hot[e.lane], (0.42 - Math.max(0, e.d)) * 1.5); if (e.kind === 'arrow') hot[e.lane] = Math.max(hot[e.lane], 0.5);
        if (q.a) q.a.state = e.hit > 0 ? 'hit' : 'run';
      } else if (e.out === 'through') { q.o.position.set(X, q.y, NEAR + e.gone * 9); q.o.scale.setScalar(Math.max(0.01, 1 - e.gone * 1.4)); } else { const k = e.gone; q.o.position.set(X + Math.sin(e.id * 7) * k * 2.4, q.y + k * 3.4 - k * k * 5.6, NEAR - 0.3 - k * 6); q.o.rotation.x = -k * 7; q.o.scale.setScalar(Math.max(0.01, 1 - k * 1.1)); if (q.a) q.a.state = 'hit'; }
    }
    for (const [id, q] of this.models) if (!seen.has(id)) { q.o.visible = false; this.free[q.id].push(q); this.models.delete(id); }
    this.lanes.forEach((s, i) => { const near = R.foes.some((e) => e.gone == null && e.lane === i && e.kind === 'arrow'); s.material.color.setHex(near ? 0xff4030 : 0xffb040); s.material.opacity += ((hot[i] || 0) - s.material.opacity) * Math.min(1, dt * 12); });
    f.stat('t', 'to go', Math.max(0, Math.ceil(R.time - R.t)) + 's'); f.stat('p', 'got past', `${R.through}/${R.allow}`, R.through >= R.allow ? 'bad' : R.through ? 'warn' : ''); f.stat('s', 'stopped', R.stopped, 'good');
    this.shoveB.disabled = R.cd > 0; this.cool.style.transform = `scaleX(${R.cd / R.shoveT})`;
  }
  dust(x, y, z, n, up = 1) { this.fx.burst(V(x, y, z), n, { col: this.C.bits, glow: false, speed: 4, up, g: 9, life: 0.7, size: 0.13, size1: 0.05, floor: 0.04 }); }
  on = {
    block: (e) => { const x = laneX(e.lane, this.R.lanes); playAction(this.me.m, 'block', 0.3); this.dust(x, 1, NEAR, e.heavy ? 14 : 20); this.fx.glow(V(x, 1.1, NEAR + 0.2), e.heavy ? 1.8 : 1.2, 0xffe0a0, 0.2); this.sfx('hit', { dtype: this.C.snd, crit: e.heavy }); if (e.heavy) { this.stage.shake(0.35, 0.25); this.f.pop(x, 2.3, 0, 'Again!', 'warn'); } },
    through: (e) => { const x = laneX(e.lane, this.R.lanes); this.f.hurt(); this.stage.shake(0.3, 0.3); this.f.pop(x, 1.6, 0.5, 'Past you!', 'bad'); this.sfx('error'); },
    shove: (e) => { const p = V(laneX(e.lane, this.R.lanes), 0.1, -0.4); playAction(this.me.m, 'sweep', 0.45); this.fx.ring(p, 0.6, 4.4, 0x9ad8ff, 0.45); this.fx.slash(V(p.x, 1, -0.6), Math.PI, 0xbfe6ff, { r: 2.4, width: 0.6, arc: 2.6 }); this.stage.shake(0.2, 0.2); this.sfx('swing', { heavy: true }); },
  };
  ended(ok) { this.me.state = 'idle'; for (const q of this.models.values()) if (q.a) q.a.state = 'idle'; playAction(this.me.m, ok ? 'cheer' : 'stagger', 1.4); if (ok) playAction(this.them.m, 'cheer', 1.4); }
  gone() { for (const L of [...Object.values(this.free || {}).flat(), ...(this.models?.values() || [])]) if (L.a) disposeModel(L.a.m); }
}

// ------------------------------------------------------------------------------------------ Hit the marks
// what is sent up, and what you send after it: [mark, its colour, shot, its colour, what you hold]
const SHOOT = {
  jb_ranger: ['clay', 0xe07a34, 'arrow', 0x8a6a42, { weapon: 'bow' }], ja_arcane_archer: ['leaf', 0x4a9ad8, 'lance', 0x6ac0ff, { weapon: 'bow', metal: 'elven' }], ja_dragoon: ['kite', 0xc8344a, 'javelin', null, { weapon: 'spear' }],
  ja_gunner: ['clay', 0x4a8a5a, 'ball', null, { weapon: 'gun' }], ja_javelineer: ['gourd', 0xd8a03a, 'javelin', null, { weapon: 'spear' }], ja_sharpshooter: ['plate', 0x3a6ab0, 'arrow', 0xe8e0d0, { weapon: 'bow' }],
  ra_acid_ooze: ['bubble', 0xa8e83a, 'glob', 0x8ae04a, null], ra_archangel: ['halo', 0xffe070, 'feather', null, null], ra_gunner_frame: ['gear', 0xc89a3a, 'rivet', null, { weapon: 'gun' }],
  ra_poltergeist: ['plate', 0xc8382c, 'turnip', null, null], ra_skeleton_archer: ['skull', null, 'shin', null, { weapon: 'bow' }], ra_wood: ['leaf', 0xd87a2a, 'arrow', 0x6a8a3a, { weapon: 'bow' }],
  gu_elemental: ['bubble', 0x9ad0ff, 'lance', 0xf4f0ff, { weapon: 'staff' }],
};
// what is not to be hit, where it is no white dove: [thing, its colour, what to call them]
const SPARE = { ra_poltergeist: ['plate', 0x2f6ae0, 'Plates with a blue rim'] };
const MZ = -13, MK = 6.2, MY = 1.1; // the plane the marks fly in, metres to the rules' unit, its foot
class MarksScreen extends Screen {
  set(S) { this.z = this.f.wide ? -4.5 : 1.6; const q = this.f.wide ? -6 : 0; return { field: { x0: -8, x1: 8, z0: -15, z1: 5 }, home: this.m.g ? undefined : null, paint: (p) => { const P = PAVE(S); for (let z = 1; z <= 5; z++) for (let x = -3; x <= 3; x++) p.set(x, 0, z + q, P[0]); for (let x = -3; x <= 3; x++) p.set(x, 1, q - 1, Math.abs(x) === 3 ? B.STONEBRICK : B.FENCE); for (const x of [-3, 3]) p.set(x, 2, q - 1, B.LANTERN); } }; }
  how() {
    const [mk] = this.kit(); const NAME = { clay: 'clay discs', plate: 'plates', leaf: 'great leaves', kite: 'kites', gourd: 'gourds', bubble: 'bubbles', halo: 'rings of light', gear: 'gears', skull: 'skulls' };
    return [['target', `They send up ${NAME[mk]}. Tap one and it is hit, the moment you tap.`, '<kbd>Arrows</kbd> move the aim, <kbd>Space</kbd> shoots'], ...(this.tier ? [['star', 'Gold ones count twice.'], ['wing', `${SPARE[this.id]?.[2] || 'White doves'} are not marks. Hitting one costs you.`]] : []), ['drop', `${this.R.ammo} shots for ${this.R.total} marks. Hit ${this.R.need}.`]];
  }
  kit() { return SHOOT[this.id] || SHOOT.jb_ranger; }
  dress() {
    const K = this.kit(); this.me = this.you(K[4], 0, this.z); this.me.state = 'ready'; this.them = this.mentor(this.f.wide ? 4.4 : 2.3, this.z - 1, Math.PI * 0.86); this.items = new Map(); this.trails = []; this.aim = { x: 0, y: 0.5 }; this.left = this.R.ammo;
    this.ret = el('div', 'tr-aim'); this.f.lay.appendChild(this.ret); this.ret.style.display = 'none';
  }
  pads() { this.f.root.classList.add('nopads'); }
  fit() {
    const t = MY + 1.3 * MK;
    // on a wide page you stand nearer the marks and the camera looks up past your shoulder; on a tall one there is room below
    if (this.f.wide) { this.stage.place({ eye: [0, 2.5, 6.5], look: [0, 3.98, MZ], rect: this.f.free(), fov: 32.5, time: 0.4 }); return; }
    this.stage.view({ dir: [0, 0.16, 1], pts: [[-MK * 1.04, 0.2, MZ], [MK * 1.04, 0.2, MZ], [-MK, t, MZ], [MK, t, MZ], [0, 0.1, 1.6]], rect: this.f.free(), fov: 60, pad: 0.012, time: 0.4 });
  }
  at(u, v) { return V(u * MK, MY + v * MK, MZ); }
  tap(x, y) { const p = this.stage.wallAt(x, y, MZ); if (p) this.fire(p.x / MK, (p.y - MY) / MK); }
  drag(x, y) { if (this.g.input.touch) return; const p = this.stage.wallAt(x, y, MZ); if (p) { this.aim = { x: p.x / MK, y: (p.y - MY) / MK }; this.showAim(); } }
  key(k) { const s = 0.09; if (k === 'ArrowLeft') this.aim.x -= s; else if (k === 'ArrowRight') this.aim.x += s; else if (k === 'ArrowUp') this.aim.y += s; else if (k === 'ArrowDown') this.aim.y -= s; else if (k === ' ' || k === 'Enter') return this.fire(this.aim.x, this.aim.y); else return; this.showAim(); }
  showAim() { const p = this.stage.px(this.aim.x * MK, MY + this.aim.y * MK, MZ); this.ret.style.display = ''; this.ret.style.transform = `translate(${p.x}px, ${p.y}px)`; }
  bar() { return { k: 1 - this.R.sent / this.R.total }; }
  // The shot lands as it is fired (sim/trials.js Marks): a flash where you stand, a streak all the way to what you
  // tapped, gone in a blink, and for a bow what you shot stands for that blink where it struck.
  fire(u, v) {
    if (!this.R.shoot(u, v, this.g.input.touch ? 0.075 : 0.035)) return;
    const K = this.kit(), to = this.at(u, v), m = this.me.m, h = Math.min(2.2, m.userData.height || 1.7) * 0.74, gun = K[2] === 'ball' || K[2] === 'rivet', bow = K[2] === 'arrow' || K[2] === 'shin' || K[2] === 'lance';
    m.rotation.y = Math.PI + Math.atan2(-to.x, this.z - MZ);
    const from = V(0.18, h, this.z - 0.5), way = to.clone().sub(from).normalize(); if (gun) from.addScaledVector(way, 0.7);
    playAction(m, gun || bow ? 'shoot' : 'thrust', 0.35);
    if (gun) { this.sfx('gunshot'); this.fx.glow(from, 1.1, 0xffd080, 0.1); this.fx.burst(from, 8, { col: [0xe8e8e8, 0xc8c8c8], glow: false, speed: 1.3, g: -0.3, drag: 2.4, life: 0.8, size: 0.16, size1: 0.03, dir: way }); } else { this.sfx(bow ? 'bow' : 'swing'); this.fx.glow(from, 0.6, K[3] ?? 0xfff0d0, 0.12); }
    this.trail(from, to, gun ? 0xffe2a0 : K[2] === 'arrow' ? 0xfff4e0 : K[3] ?? 0xf4ecdc, gun ? 0.05 : 0.07);
    if (!gun && K[2] !== 'lance') { const o = K[2] === 'arrow' ? arrow(K[3]) : prop(K[2], K[3] ?? undefined, { scale: K[2] === 'turnip' ? 1 : 0.9 }); this.stage.add(o, to.x, to.y, to.z + 0.05); o.quaternion.setFromUnitVectors(V(0, 0, 1), way); this.trails.push({ o, t: 0, life: 0.16 }); }
  }
  fade(dt) {
    for (const d of this.trails) {
      d.t += dt; if (d.fade) for (const q of d.o.children) { q.material.opacity = q.userData.o * Math.max(0, 1 - d.t / d.life); q.scale.x = q.scale.y = 1 - 0.6 * Math.min(1, d.t / d.life); }
      if (d.t >= d.life) { this.stage.world.remove(d.o); if (d.fade) for (const q of d.o.children) { q.geometry.dispose(); q.material.dispose(); } d.dead = 1; }
    }
    this.trails = this.trails.filter((d) => !d.dead);
  }
  trail(from, to, col, w) {
    const len = from.distanceTo(to), g = new THREE.Group();
    for (const [r, o, c] of [[w, 1, 0xffffff], [w * 2.6, 0.45, col]]) { const q = new THREE.Mesh(new THREE.BoxGeometry(r, r, len), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); q.userData.o = o; g.add(q); }
    this.stage.add(g, (from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2); g.quaternion.setFromUnitVectors(V(0, 0, 1), to.clone().sub(from).normalize()); this.trails.push({ o: g, t: 0, life: 0.13, fade: true });
  }
  tick(dt) {
    const R = this.R, K = this.kit(), seen = new Set();
    for (const m of R.list) {
      seen.add(m.id); let q = this.items.get(m.id);
      if (!q) { q = this.send(m, K); this.items.set(m.id, q); }
      const p = R.posAt(m, R.t), w = this.at(p.x, p.y); q.age = R.t - m.t0;
      if (!m.dead) { q.o.position.copy(w); if (q.calm) q.o.rotation.z = Math.sin(q.age * 2.6) * 0.25; else if (q.wings) { const a = Math.sin(R.t * 16 + m.id) * 0.8; q.wings[0].rotation.z = a; q.wings[1].rotation.z = -a; } else if (K[0] === 'leaf' && m.kind !== 'gold') { q.o.rotation.z = Math.sin(q.age * 3 + m.id) * 0.9; q.o.rotation.y = q.age * 1.6; } else if (K[0] === 'kite' && m.kind !== 'gold') q.o.rotation.z = Math.sin(q.age * 4) * 0.3; else { q.o.rotation.z = q.age * 1.6; q.o.rotation.y = Math.sin(q.age * 2.4) * 0.5; } } else q.o.visible = false;
      if (m.kind === 'gold' && !m.dead) this.fx.p({ x: w.x + (Math.random() - 0.5) * 0.6, y: w.y + (Math.random() - 0.5) * 0.6, z: w.z, vy: -0.6, life: 0.5, size: 0.12, col: 0xffe080 });
    }
    for (const [id, q] of this.items) if (!seen.has(id)) { this.stage.world.remove(q.o); this.items.delete(id); }
    this.fade(dt);
    this.f.stat('h', `of ${R.need} needed`, R.hits, R.hits >= R.need ? 'good' : ''); this.f.stat('a', 'shots left', R.ammo, R.ammo < 4 ? 'warn' : ''); this.f.stat('n', 'marks to come', R.total - R.sent);
    if (this.f.mouse && !this.g.input.touch && this.ret.style.display === 'none') this.drag(...this.f.mouse);
  }
  send(m, K) {
    this.noise({ filter: 'bandpass', f: 500, f2: 1600, a: 0.03, d: 0.2, g: 0.05 });
    const no = m.kind === 'bird' && SPARE[this.id];
    if (no) { const g = new THREE.Group(); g.add(prop(no[0], no[1])); g.scale.setScalar(this.R.r * MK * 1.9); this.stage.add(g); return { o: g, calm: 1 }; }
    if (m.kind === 'bird') { const g = new THREE.Group(), L = new THREE.Group(), R = new THREE.Group(), a = prop('dovewing'), b = prop('dovewing'); a.position.set(0.12, 0.05, 0); L.add(a); b.scale.x = -1; b.position.set(-0.12, 0.05, 0); b.traverse((c) => { if (c.material) { c.material = c.material.clone(); c.material.side = THREE.DoubleSide; } }); R.add(b); g.add(prop('dove'), L, R); g.scale.setScalar(1.25); g.rotation.y = m.vx > 0 ? Math.PI / 2 : -Math.PI / 2; this.stage.add(g); return { o: g, wings: [L, R] }; }
    const o = m.kind === 'gold' ? prop('goldmark') : prop(K[0], K[1] ?? undefined); const g = new THREE.Group(); g.add(o); g.scale.setScalar(this.R.r * MK * 1.72); this.stage.add(g);
    playAction(this.them.m, 'raise', 0.5); return { o: g };
  }
  on = {
    hit: (e) => { const K = this.kit(), p = this.at(e.x, e.y); this.fx.burst(p, e.gold ? 40 : 26, { col: e.gold ? [0xffe080, 0xffffff, 0xffc040] : [K[1] || 0xe6dcc4, 0xf6efe0, K[1] || 0xb8ae98], glow: !!e.gold, speed: 5, g: 8, life: 0.8, size: 0.17, size1: 0.04 }); this.fx.glow(p, 2, e.gold ? 0xffe080 : 0xfff0d0, 0.25); this.sfx(K[0] === 'clay' || K[0] === 'plate' || K[0] === 'skull' ? 'shatter' : 'hit', { dtype: K[0] === 'bubble' ? 'poison' : 'pierce' }); this.f.pop(p.x, p.y + 0.6, p.z, e.gold ? '+2' : '+1', e.gold ? 'gold' : 'good'); },
    bird: (e) => { const p = this.at(e.x, e.y); this.fx.burst(p, 30, { col: SPARE[this.id] ? [0xffffff, SPARE[this.id][1]] : [0xffffff, 0xdfe5f0], glow: false, speed: 2.6, g: 1, drag: 2, life: 1.4, size: 0.14 }); this.f.pop(p.x, p.y + 0.6, p.z, 'Not that one! -1', 'bad'); this.f.hurt(); this.sfx('error'); },
    miss: (e) => { const p = this.at(e.x, e.y); this.fx.burst(p, 6, { col: [0xffffff, 0xd8d8e0], glow: false, speed: 1.4, g: 1, drag: 3, life: 0.35, size: 0.1, size1: 0.02 }); },
  };
  ended(ok) { this.ret.style.display = 'none'; this.fade(1); playAction(this.me.m, ok ? 'cheer' : 'stagger', 1.4); if (ok) playAction(this.them.m, 'cheer', 1.4); }
}
const AR = new Map();
function arrow(col = 0x8a6a42) {
  let G = AR.get(col); if (!G) { G = [new THREE.MeshLambertMaterial({ color: col }), new THREE.MeshLambertMaterial({ color: 0xd8dce4 }), new THREE.MeshLambertMaterial({ color: 0xe8e0d0 })]; AR.set(col, G); }
  const g = new THREE.Group(), box = (a, b, c, m, z, y = 0) => { const q = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), m); q.position.set(0, y, z); g.add(q); };
  box(0.05, 0.05, 0.9, G[0], 0); box(0.11, 0.11, 0.15, G[1], 0.5); box(0.2, 0.02, 0.2, G[2], -0.4); box(0.02, 0.2, 0.2, G[2], -0.4); return g;
}

// ------------------------------------------------------------------------------------------ Keep time
const NOTE = [0x3f8cff, 0xffb02e, 0xe0484e, 0x58c060], KEYS = [['d', 'f', 'j'], ['d', 'f', 'j'], ['d', 'f', 'j', 'k']], NZ = 7.4, LW = 1.55;
// what they play or do, and the sound of it: pluck, bow, drum, step
const PLAY = { jb_bard: [{ weapon: 'lute' }, 'pluck'], ja_minstrel: [{ weapon: 'fiddle' }, 'bow'], ja_dancer: [{ weapon: 'fans' }, 'bell'], ja_blade_dancer: [{ weapon: 'twin' }, 'steel'], ja_war_drummer: [{ weapon: 'wardrum' }, 'drum'] };
class RhythmScreen extends Screen {
  set(S) {
    const w = Math.ceil(this.R.lanes * LW / 2), town = S.set === 'town';
    return { light: S.set === 'cave' ? 'cave' : 'dusk', home: null, field: { x0: -6, x1: 6, z0: -16, z1: 5 }, paint: (p) => {
      // a stage of boards at the far end, its curtain and lamps; the way the notes come runs from it to you
      for (let z = -16; z <= 5; z++) for (let x = -6; x <= 6; x++) { p.set(x, 0, z, Math.abs(x) <= w ? (Math.abs(x) === w ? B.GOLD : B.DARK_PLANKS) : town ? B.STONEBRICK : B.PATH); for (let y = 1; y < 7; y++) p.set(x, y, z, 0); }
      p.box(-6, 1, -19, 6, 1, -14, B.PLANKS); p.box(-6, 1, -14, 6, 1, -14, B.DARK_PLANKS); const C = { jb_bard: B.WOOL_RED, ja_minstrel: B.CLOTH_GREEN, ja_blade_dancer: B.WOOL_BLUE, ja_war_drummer: B.HAY }[this.id] || B.WOOL_RED;
      p.box(-7, 1, -20, 7, 7, -20, (x, y) => ((x + 40) % 4 === 0 ? B.WOOL_WHITE : C)); for (const x of [-7, 7]) p.box(x, 1, -19, x, 7, -14, B.LOG); p.box(-7, 7, -19, 7, 7, -14, C); p.box(-7, 6, -14, 7, 6, -14, (x) => (x & 1 ? C : B.WOOL_WHITE));
      for (const x of [-6, -2, 2, 6]) p.set(x, 5, -14, B.LANTERN); for (const x of [-6, 6]) p.set(x, 2, -14, B.LANTERN);
      for (const x of [-6, 6]) for (const z of [-11, -7, -3]) p.set(x, 1, z, B.BENCH);
    } };
  }
  how() { const k = KEYS[this.tier].map((x) => `<kbd>${x.toUpperCase()}</kbd>`).join(' '); return [['note', 'Notes run down to the gold line. Press the lane as one reaches it.', `${k} or the arrows`], ['star', 'The closer to the beat, the more it counts.'], ['x', 'Pressing when nothing is there costs a little.'], ['check', `Keep in time for ${Math.round(this.R.need * 100)}% of it.`]]; }
  dress() {
    const n = this.R.lanes, K = PLAY[this.id] || PLAY.jb_bard; this.K = K;
    this.them = this.stage.actor(this.sized(this.f.npc.preset ? presetModel(this.f.npc.preset, { seed: this.f.npc.id }) : humanoid({ ...npcLook(this.f.npc), ...K[0] }), 2.6), -1.6, -16.2, 0); this.them.m.position.y = 1;
    this.me = this.you(K[0], 1.6, -16.2, 0); this.me.m.position.y = 1;
    // a few who stopped to listen
    this.crowd = Array.from({ length: this.f.wide ? 6 : 4 }, (_, i) => { const s = i % 2 ? 1 : -1, a = this.stage.actor(humanoid({ ...crowdLook(i), sex: i % 3 ? 'f' : 'm' }), s * (Math.ceil(n * LW / 2) + 1.1), -11.6 + (i >> 1) * 3.4, -s * Math.PI / 2 + s * 0.5); return a; });
    this.notes = this.R.notes.map((q) => { const o = prop('note', NOTE[q.lane]); o.visible = false; o.scale.setScalar(1.35); this.stage.add(o, laneX(q.lane, n, LW), 0.05, -30); return o; });
    this.glow = Array.from({ length: n }, (_, i) => { const s = strip(this.stage, LW * 0.92, -14, 0.5, NOTE[i], 0.035); s.position.x = laneX(i, n, LW); s.material.opacity = 0.05; return s; });
    this.line = strip(this.stage, n * LW + 0.4, -0.12, 0.12, 0xffe08a, 0.05); this.line.material.opacity = 0.9;
    this.rings = Array.from({ length: n }, (_, i) => { const s = strip(this.stage, LW * 0.95, -0.42, 0.42, NOTE[i], 0.04); s.position.x = laneX(i, n, LW); s.material.opacity = 0.35; return s; });
    this.beatK = 0; this.lit = new Array(n).fill(0); this.lastPart = '';
  }
  pads(p) { p.classList.add('notes'); p.innerHTML = Array.from({ length: this.R.lanes }, (_, i) => `<button class="tr-pad key" style="--c:#${NOTE[i].toString(16).padStart(6, '0')}">${this.g.input.touch ? '' : `<kbd>${KEYS[this.tier][i].toUpperCase()}</kbd>`}</button>`).join(''); [...p.children].forEach((b, i) => this.f.press(b, () => this.hit(i))); this.btn = [...p.children]; }
  fit() { const w = this.R.lanes * LW / 2 + 0.2; this.stage.view({ dir: this.f.wide ? [0, 0.62, 1] : [0, 0.8, 1], pts: [[-w, 0, 0.8], [w, 0, 0.8], [-w, 0, -13], [w, 0, -13], [0, 4, -17]], rect: this.f.free(), fov: 46, pad: 0.015, time: 0.4 }); }
  tap(x, y) { const p = this.stage.floorAt(x, y); if (p) { const i = Math.round(p.x / LW + (this.R.lanes - 1) / 2); if (i >= 0 && i < this.R.lanes) this.hit(i); } }
  key(k) { const i = KEYS[this.tier].indexOf(k), a = this.R.lanes === 4 ? ['ArrowLeft', 'ArrowDown', 'ArrowUp', 'ArrowRight'].indexOf(k) : ['ArrowLeft', 'ArrowDown', 'ArrowRight'].indexOf(k); if (i >= 0) this.hit(i); else if (a >= 0) this.hit(a); }
  hit(i) { this.lit[i] = 1; const b = this.btn[i]; b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 110); this.R.press(i); }
  bar() { return { k: this.R.part, mark: this.R.need, cls: this.R.part >= this.R.need ? 'ok' : '' }; }
  tick(dt) {
    const R = this.R, n = R.lanes;
    // the beat under it: a soft drum, a stick between
    const b = Math.floor((R.t - R.lead) / R.beat * 2) ; if (b !== this.beatN && R.t > R.lead - R.beat * 3) { this.beatN = b; if (b % 2 === 0) { this.beatK = 1; this.tone({ f: (b / 2) % 4 === 0 ? 105 : 82, f2: 44, d: 0.16, g: 0.13 }); if ((b / 2) % 2 === 0) for (const a of [this.them, this.me]) if (!a.m.userData.act) playAction(a.m, this.K[1] === 'steel' ? 'sweep' : this.K[1] === 'bell' ? 'wave' : 'cast', R.beat * 1.8); } else this.noise({ filter: 'highpass', f: 6500, d: 0.03, g: 0.018 }); }
    this.beatK = Math.max(0, this.beatK - dt * 4);
    R.notes.forEach((q, i) => {
      const o = this.notes[i], z = (R.t - q.t) * NZ;
      if (q.hit > 0) { o.visible = false; return; }
      if (z < -14 || q.hit === 0 && z > 2.4) { o.visible = false; return; }
      o.visible = true; o.position.z = z; const s = 1.35 * Math.min(1, (z + 14) * 0.7); o.scale.set(s, q.hit === 0 ? s * 0.3 : s, s);
    });
    for (let i = 0; i < n; i++) { this.lit[i] = Math.max(0, this.lit[i] - dt * 5); this.glow[i].material.opacity = 0.05 + this.lit[i] * 0.35; this.rings[i].material.opacity = 0.3 + this.beatK * 0.25 + this.lit[i] * 0.45; }
    this.crowd.forEach((a, i) => { a.m.position.y = Math.max(0, Math.sin(this.beatK * Math.PI)) * 0.08 * (R.combo > 6 ? 2 : 1); });
    this.f.stat('p', `of ${Math.round(R.need * 100)}% needed`, Math.round(R.part * 100) + '%', R.part >= R.need ? 'good' : ''); this.f.stat('c', 'in a row', R.combo, R.combo > 9 ? 'gold' : '');
  }
  voice(note, good) {
    const f = 261.6 * Math.pow(2, note / 12), g = good === 1 ? 0.13 : 0.08;
    switch (this.K[1]) {
      case 'bow': this.tone({ f, type: 'sawtooth', a: 0.03, hold: 0.1, d: 0.25, g: g * 0.5, filter: 'lowpass', ff: 2200, vib: [6, 5], verb: 0.3 }); break;
      case 'bell': this.tone({ f: f * 2, type: 'sine', d: 0.7, g: g * 0.6, fm: [2.76, 0.3], verb: 0.4 }); break;
      case 'steel': this.tone({ f: f * 2, type: 'triangle', d: 0.35, g: g * 0.6, fm: [2.4, 0.7], verb: 0.3 }); break;
      case 'drum': this.tone({ f: f * 0.5, f2: f * 0.3, d: 0.22, g: g * 1.9 }); this.noise({ filter: 'lowpass', f: 900, d: 0.06, g: g * 0.6 }); break;
      default: this.tone({ f, type: 'triangle', a: 0.004, d: 0.6, g, verb: 0.25 }); this.tone({ f: f * 2, type: 'sine', a: 0.002, d: 0.3, g: g * 0.35 });
    }
  }
  on = {
    note: (e) => { const x = laneX(e.lane, this.R.lanes, LW); this.voice(e.note, e.good); this.fx.burst(V(x, 0.3, 0), e.good === 1 ? 16 : 8, { col: [NOTE[e.lane], 0xffffff], speed: 3.4, up: 2.2, g: 7, life: 0.5, size: 0.12 }); if (e.good === 1) this.fx.glow(V(x, 0.4, 0), 1.7, NOTE[e.lane], 0.22); const c = this.R.combo; this.f.pop(x, 0.7, -0.3, c && c % 10 === 0 ? `${c} in a row!` : e.good === 1 ? 'Perfect' : 'Good', c % 10 === 0 ? 'gold' : e.good === 1 ? 'good' : ''); },
    off: (e) => { this.noise({ filter: 'lowpass', f: 420, d: 0.08, g: 0.07 }); },
    missed: (e) => { this.f.pop(laneX(e.lane, this.R.lanes, LW), 0.5, 1, 'Missed', 'bad'); },
  };
  ended(ok) { for (const a of [...this.crowd, this.them]) playAction(a.m, ok ? 'cheer' : 'wave', 1.8); playAction(this.me.m, 'bow', 1.6); }
}
const CLOTH = [0x8a3a3a, 0x3a5a8a, 0x5a7a3a, 0x8a6a3a, 0x6a3a7a, 0x3a7a7a], HAIR = [0x3a2418, 0x8a5a2a, 0xc8a05a, 0x1a1418, 0x9a3a1a, 0x6a6a70];
const crowdLook = (i) => ({ race: 'human', skin: [0xe8bc94, 0xd8a078, 0xf0ccaa][i % 3], hair: HAIR[i % 6], hairStyle: i % 5, armor: 'cloth', armorCol: CLOTH[(i * 5 + 1) % 6], weapon: 'none' });
export const npcLook = (n) => randomLook(n.id, n.race || 'human', { sex: n.sex, ...(n.look || {}) });

export const FIELD = { hold: HoldScreen, marks: MarksScreen, rhythm: RhythmScreen };
