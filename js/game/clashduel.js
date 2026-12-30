// How they fight along the line while their worlds push (#485). The owner of the two beams that were here at first: "They're
// shooting a beam at each other. It just looks weird." So they fight, each in their own way: Gojo with his fists, Blue and
// Red; Sukuna with cuts; Trap Trick with cards; Hellsing with Betsy. They rush in, trade blows, block, slip aside, get thrown
// back, shoot at each other from where they stand, and close in again. All of it is to be looked at: the strikes themselves
// are settled in rpg/clash.js, and each exchange here ends in the blow the beat is about, LEAD seconds after it is called.
//   exchange(B, surge, fell, kind)  one beat: B everyone in it, surge which of them strike hard, fell who breaks on it
//   finisher(a, b)                  a last stand that lands: everything a has, in a's own way; it lands after BLOW seconds
//   apart()                         back to where they stand, at once (for a close-up: the cut hides it)
// These are methods of the stage (game/clashstage.js), which moves everyone by where they are told to be:
//   b.bx where they are along x, b.goal the way there, b.spot where they stay (null: their own place), b.sz how far aside
import { THREE } from '../render/renderer.js';
import { playAction, attackAnim } from '../render/models.js';

const T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), { sin, cos, PI, max, min, abs, exp, random, floor } = Math;
const any = (L) => L[floor(random() * L.length)], out = (k) => 1 - (1 - k) ** 3, soft = (k) => k * k * (3 - 2 * k), clamp = (v, a = 0, b = 1) => max(a, min(b, v));
export const LEAD = 0.24, BLOW = 0.78, GAP = 1.42; // when a blow lands; when a finisher does; how far apart two are who trade blows
const FIRE = [0xffc060, 0xff6a18, 0xc81e10], STONE = [0x9a90a0, 0x6a6270, 0x4a4450];
// what they strike with, close to
const BLOWS = { void: ['punch', 'jab', 'punch', 'smash'], shrine: ['slash', 'sweep', 'punch', 'slash'], wonder: ['slash', 'sweep', 'cast', 'sweep'], purgatory: ['smash', 'weapon', 'jab', 'weapon'] };
const ballFS = 'uniform vec3 col;uniform float k;varying vec3 n;varying vec3 e;void main(){float f=1.-abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(mix(col,vec3(1.),pow(f,3.)*.55),1.)*(k*(.25+1.5*pow(f,1.7)));}';
const heartFS = 'uniform vec3 col;uniform float k;varying vec3 n;varying vec3 e;void main(){float f=abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(mix(col,vec3(1.),smoothstep(.55,1.,f))*k*(pow(f,3.)*1.1+pow(f,14.)*1.6),1.);}';

export const duel = {
  // ---------------------------------------------------------------- where they go
  // to x (null: their own place) in so many seconds. hop: how high on the way (thrown, or springing back)
  go(b, x, secs = 0.24, hop = 0) { b.goal = { from: b.bx, to: x, t: 0, secs, hop }; b.spot = x; },
  aside(b, z, hop = 0.12) { b.sz = z; if (hop) this.run(0.24, (k) => { if (!b.goal) b.hop = hop * sin(k * PI); }, () => { b.hop = 0; }); },
  // keep: only if they are within reach of each other
  apart(keep = false) { if (!this.bands.some((b) => b.goal || b.spot != null || abs(b.sz) > 0.05)) return; if (keep && !this.bands.some((b) => this.bands.some((q) => q.side !== b.side && abs(q.px - b.px) < 1.9))) return; for (const b of this.bands) { b.goal = null; b.spot = null; b.sz = 0; b.hop = 0; b.recoil = 0; b.rv = 0; b.bx = this.home(b); b.pz = b.side1 ?? b.z0; b.turnY = null; } },
  home(b) { return b.sg * 2.75 + clamp(this.line, -2.3, 2.3) * 0.42; },
  // a frame of it: where b is now, and how fast along the way they face
  walk(b, dt, busy) {
    const home = this.home(b), was = b.bx ?? home, G = b.goal;
    if (G) { G.t += dt; const k = clamp(G.t / G.secs); b.bx = G.from + ((G.to ?? home) - G.from) * (G.hop ? out(k) : soft(k)); b.hop = G.hop * sin(k * PI); if (k >= 1) { b.goal = null; b.hop = 0; } }
    else b.bx = was + ((b.spot ?? home) - was) * (1 - exp(-dt * 7));
    // between blows nobody stands still: a quick step to one side or the other
    b.stepT = (b.stepT ?? random()) - dt; if (b.stepT < 0) { b.stepT = 0.7 + random() * 0.9; if (busy && !G && b.spot == null && b.away == null) this.aside(b, (random() - 0.5) * (this.bands.length > 2 ? 0.7 : 1.3), 0.07); }
    if (!busy && b.spot == null) b.sz *= exp(-dt * 5);
    const v = (b.bx - was) / max(dt, 1e-3) * -b.sg; b.speed = (b.speed || 0) + (v - (b.speed || 0)) * min(1, dt * 20); return b.speed;
  },
  // which way to look: at the foe
  aim(b, dt) {
    const f = b.away == null && b.yaw == null ? this.foe(b) : null, own = -b.sg * PI / 2; let want = own;
    if (f && f.away == null) { const dx = f.px - b.px, dz = f.pz - b.pz; if (abs(dx) > 0.3) want = Math.atan2(dx, dz); }
    if (b.yaw != null) return (b.turnY = b.yaw);
    let d = want - (b.turnY ?? own); d = Math.atan2(sin(d), cos(d)); return (b.turnY = (b.turnY ?? own) + d * (1 - exp(-dt * 12)));
  },

  // ---------------------------------------------------------------- what it looks like
  // a ball of cursed energy: hard at the rim, with a white heart
  ball(col, r) {
    const g = new T.Group(), sg = new T.SphereGeometry(1, 22, 14), M = (c, k) => new T.ShaderMaterial({ uniforms: { col: { value: new T.Color(c) }, k: { value: k } }, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fragmentShader: ballFS, vertexShader: 'varying vec3 n;varying vec3 e;void main(){vec4 w=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-w.xyz;gl_Position=projectionMatrix*w;}' });
    const heart = M(col, 1); heart.fragmentShader = heartFS; const core = new T.Mesh(sg, heart), shell = new T.Mesh(sg, M(col, 1.5)), haze = new T.Mesh(sg, M(col, 0.45)); core.scale.setScalar(0.8); haze.scale.setScalar(1.5); g.add(core, shell, haze); g.scale.setScalar(r); this.scene.add(g); g.renderOrder = 7;
    g.userData.off = () => { g.removeFromParent(); sg.dispose(); for (const m of [core, shell, haze]) m.material.dispose(); }; return g;
  },
  // off the ground, where feet dig in or something hits it
  dirt(b, n = 6, v = 1.6) { this.vfx.burst(V(b.px, FLOOR(this) + 0.06, b.pz), this.fast ? n >> 1 : n, { col: STONE, glow: false, speed: v, up: v * 0.7, g: 6, drag: 1.5, life: 0.5, size: 0.11, size1: 0.03 }); },
  ghost(b, n = 4) { for (let i = 0; i < n; i++) this.after(i * 0.045, () => { const p = this.at(b, 0.3 + random() * 0.5); this.vfx.p({ x: p.x, y: p.y, z: p.z, vx: b.sg * 2.5, life: 0.28, size: 0.34, size1: 0.02, col: b.tone, a: 0.5 }); }); },
  puff(b) { const p = this.at(b, 0.55); this.vfx.glow(p, 1.7, b.tone, 0.16, { size1: 0.2 }); this.vfx.burst(p, 14, { col: [0xffffff, b.tone, b.pale], speed: 3, g: 0, life: 0.3, size: 0.07 }); if (b.world === 'wonder') for (let i = 0; i < 4; i++) this.card(p.clone(), p.clone().add(V((random() - 0.5) * 2, random() * 1.6, (random() - 0.5) * 2)), 300); },
  swing(a, secs = 0.4, kind = null) { a.nth = (a.nth || 0) + 1; const k = kind || BLOWS[a.world]?.[a.nth % 4] || 'punch', m = a.fig; playAction(m, k === 'weapon' ? attackAnim(m) : k, secs); return k; },
  // between two who are close, a's blow at b: how: 'hit', 'heavy', 'block' or 'miss'
  land(a, b, how) {
    if (!this.live) return; const x = this.vfx, d = -a.sg, at = how === 'block' ? this.at(b, 0.66).add(V(-d * 0.34, 0, (random() - 0.5) * 0.2)) : this.at(b, 0.55 + random() * 0.22).add(V(-d * 0.16, 0, (random() - 0.5) * 0.2)), big = how === 'heavy', near = (s = 0.6) => at.clone().add(V((random() - 0.5) * s, (random() - 0.5) * s * 1.5, (random() - 0.5) * s));
    if (a.world === 'shrine') for (let i = 0; i < (big ? 7 : 2); i++) this.after(i * 0.03, () => x.slash(near(big ? 0.9 : 0.4), random() * 6.28, i % 2 ? 0xffffff : 0xff4634, { r: big ? 1.3 + random() * 0.6 : 0.8, width: big ? 0.13 : 0.08, tilt: random() * 3.1, life: 0.2, arc: 1.8 }));
    if (a.world === 'purgatory' && how !== 'block') { const g = this.muzzle(a); x.bullet(g, at, { kind: a.fig.userData.weapon }); x.burst(at, big ? 24 : 9, { col: FIRE, speed: 2.6, up: 1.6, g: -1.4, life: 0.7, size: 0.2, size1: 0.03 }); }
    if (a.world === 'wonder') for (let i = 0; i < (big ? 9 : 4); i++) this.card(at.clone(), at.clone().add(V(d * (0.6 + random() * 1.8), (random() - 0.2) * 1.8, (random() - 0.5) * 2.4)), 260 + random() * 200, { size: 1.15 });
    if (a.world === 'void') { x.ring(at, 0.1, big ? 2 : 0.9, 0xd8f0ff, 0.24, { a: 0.9 }); x.glow(at, big ? 1.8 : 0.9, big ? 0xb48cff : 0x7fd8ff, 0.18, { size1: big ? 3.4 : 1.5 }); }
    if (how === 'miss') return;
    x.glow(at, big ? 2.2 : 0.9, how === 'block' ? 0xffffff : a.tone, 0.16, { size1: big ? 4 : 1.7 }); x.burst(at, big ? 30 : how === 'block' ? 14 : 10, { col: how === 'block' ? [0xffffff, 0xffe8b0, b.pale] : [a.tone, a.pale, 0xffffff], speed: big ? 7 : how === 'block' ? 5 : 3.6, g: 6, life: 0.42, size: big ? 0.12 : 0.07, dir: V(d, 0.3, 0) });
    this.shake(big ? 1 : how === 'block' ? 0.3 : 0.42);
    if (big) { this.freezeT = 0.075; const p = V(b.px, FLOOR(this) + 0.05, b.pz); x.ring(p, 0.3, 3.4, a.tone, 0.5, { a: 0.8 }); this.dirt(b, 18, 3); }
  },
  // from where they stand: fast, and gone in a blink. it: whether it hits
  shoot(a, b, big, it = true) {
    const x = this.vfx, d = -a.sg, L = LEAD, miss = it ? V() : V(d * 3, 0.2, (random() < 0.5 ? -1 : 1) * 1.1), to = () => this.at(b, 0.6).add(miss), y = FLOOR(this) + 0.1, near = () => to().add(V(0, (random() - 0.5) * 0.7, (random() - 0.5) * 0.6));
    const hit = () => { if (it) this.land({ ...a, world: a.world === 'purgatory' ? '' : a.world }, b, big ? 'heavy' : 'hit'); };
    if (a.world === 'shrine') { // a run of cuts over the ground, and one in the air
      this.swing(a, 0.42, 'slash'); const x0 = a.px + d * 0.8, x1 = b.px, z0 = a.pz, z1 = b.pz + miss.z;
      for (let i = 0; i < 8; i++) this.after(0.04 + i * 0.025, () => { const k = i / 7, p = V(x0 + (x1 - x0) * k, y, z0 + (z1 - z0) * k); for (const [c, w] of [[0xff2a1a, 0.24], [0xffffff, 0.06]]) x.slash(p.clone().setY(y - (big ? 0.4 : 0.3)), (random() - 0.5) * 0.6, c, { r: big ? 1.25 : 0.85, width: w, arc: 1.9, tilt: PI / 2, life: 0.24, sweep: -d * 0.9 }); x.burst(p, 3, { col: STONE, glow: false, speed: 1.5, up: 1.8, g: 7, life: 0.5, size: 0.09 }); });
      this.after(L, hit);
    } else if (a.world === 'wonder') { this.swing(a, 0.45, 'cast'); for (let i = 0; i < (big ? 11 : 6); i++) this.after(i * 0.016, () => this.card(this.hand(a), near(), (L - i * 0.012) * 900, { size: big ? 1.5 : 1.15, arc: (i % 3 - 1) * 0.35 })); this.after(L, hit); }
    else if (a.world === 'purgatory') { this.swing(a, 0.4, 'weapon'); const n = big ? 3 : 2, kind = a.fig.userData.weapon; for (let i = 0; i < n; i++) this.after(0.05 + i * 0.075, () => { const g = this.muzzle(a); x.bullet(g, near(), { kind }); x.glow(g, 0.7, 0xffc060, 0.08, { size1: 1.4 }); a.rv += 1.1; if (i) this.v.sfx('gunshot', { kind }); if (it) x.burst(to(), 7, { col: FIRE, speed: 2.4, up: 1.4, g: -1.2, life: 0.6, size: 0.18, size1: 0.03 }); }); this.v.sfx('gunshot', { kind }); this.after(L, hit); }
    else { // Red, thrown. Blue, when it is a hard one: it pulls them off their feet and into the next
      this.swing(a, 0.45, big ? 'cast' : 'jab'); const col = big ? 0x3a7bff : 0xff3a28, g = this.ball(col, 0.16), p0 = this.hand(a), p1 = to(); g.position.copy(p0);
      this.run(L - 0.02, (k) => { g.position.lerpVectors(p0, p1, k); g.scale.setScalar(0.16 + 0.2 * k); this.vfx.glow(g.position, 0.5, col, 0.12, { size1: 0.1 }); }, () => { g.userData.off(); if (this.live && it) { x.ring(p1, 0.2, big ? 2.6 : 1.5, col, 0.3, { a: 0.9 }); hit(); } });
    }
  },
  // out of the way of it
  slip(b, how = null) { const z = (b.sz || 0) > 0 ? -1 : 1; this.act(b, 'dodge', 0.45); this.aside(b, (b.sz || 0) * 0.3 + z * (0.55 + random() * 0.25), how === 'jump' ? 0.6 : 0.16); this.dirt(b, 4); },
  // thrown back, off the ground, and down on their feet again
  hurl(b, x = null, secs = 0.5) { this.act(b, 'stagger', secs + 0.15); this.go(b, x, secs, 0.45); this.after(secs * 0.92, () => { if (this.live) { this.dirt(b, 12, 2.2); this.shake(0.25); } }); this.ghost(b, 4); },
  // to within reach of the foe: running, or for those who can, there at once
  close(a, x, secs = LEAD - 0.03) {
    if ((a.world === 'wonder' || a.world === 'void') && random() < 0.4 && abs(a.bx - x) > 1.6) { this.puff(a); this.v.sfx('vanish'); this.after(secs * 0.55, () => { a.goal = null; a.bx = a.spot = x; a.sz = (random() < 0.5 ? -1 : 1) * 0.45; a.pz = a.z0 + a.sz; this.puff(a); }); a.spot = a.bx; return; }
    this.go(a, x, secs); this.dirt(a, 9, 2.4); this.ghost(a, 5);
  },

  // ---------------------------------------------------------------- one beat of it
  exchange(B, surge = [], fell = [], kind = null) {
    const up = B.filter((b) => b && !b.broken && !b.out && b.away == null), hard = (b) => !!surge[B.indexOf(b)]; if (up.length < 2) return;
    const down = fell.length ? B[fell[0]] : null, sides = [up.filter((b) => b.sg < 0), up.filter((b) => b.sg > 0)]; if (!sides[0].length || !sides[1].length) return;
    // who has the word: whoever strikes hard, or else the one who did not have it last
    this.lead = this.lead === 0 ? 1 : 0; let a = down ? any(up.filter((b) => b.side !== down.side)) : up.find(hard) || any(sides[this.lead]), b = down || any(up.filter((q) => q.side !== a.side && hard(q)).concat(up.filter((q) => q.side !== a.side))); if (!a || !b) return;
    const big = !!down || hard(a), both = big && hard(b) && !down, near = abs(a.px - b.px) < GAP * 1.6, d = -a.sg, L = LEAD, mid = clamp((a.bx + b.bx) / 2 + (this.line - (a.bx + b.bx) / 2) * 0.6, -2.6, 2.6);
    const FAR = ['meet', 'shots', 'charge', 'dash', 'meet', 'charge'], NEAR = ['trade', 'parry', 'clash', 'trade', 'spin']; this.nth = (this.nth ?? floor(random() * 6)) + 1;
    kind ||= down ? (near ? 'launch' : 'charge') : both ? (near ? 'clash' : 'meet') : near ? (big ? 'launch' : (this.held = (this.held || 0) + 1) > 2 ? 'launch' : NEAR[this.nth % 5]) : big && random() < 0.45 ? 'shots' : FAR[this.nth % 6];
    if (kind === 'launch' || !near) this.held = 0;
    for (const o of up) if (o !== a && o !== b) this.after(random() * 0.12, () => { const f = o.side === a.side ? b : a; if (f && !f.out && !o.out) this.shoot(o, f, hard(o), hard(o)); }); // (the others keep shooting)
    const z = (a.z0 + b.z0) / 2, line = () => { for (const q of [a, b]) q.sz = z - q.z0; };
    if (kind === 'meet') { // both of them, at full tilt, and neither gives
      line(); this.close(a, mid - d * GAP / 2); this.close(b, mid + d * GAP / 2); const s = 0.46; this.swing(a, s, a.world === 'purgatory' ? 'smash' : null); this.swing(b, s, b.world === 'purgatory' ? 'smash' : null);
      this.after(L, () => { const p = V(mid, FLOOR(this) + 1.25, a.pz), x = this.vfx; x.glow(p, 2, 0xffffff, 0.16, { size1: 4.4 }); x.ring(p, 0.2, 2.6, a.tone, 0.32, { a: 0.9 }); x.ring(V(p.x, FLOOR(this) + 0.05, p.z), 0.3, 4.2, b.tone, 0.5, { a: 0.8 }); x.burst(p, 34, { col: [a.tone, b.tone, 0xffffff], speed: 7.5, g: 5, life: 0.5, size: 0.1 }); this.land(a, b, 'miss'); this.land(b, a, 'miss'); this.freezeT = 0.06; this.shake(0.9); a.rv += 3.4; b.rv += 3.4; this.dirt(a, 10, 2.6); this.dirt(b, 10, 2.6); if (both) { this.hurl(a); this.hurl(b); } });
    } else if (kind === 'charge' || kind === 'dash') { // one goes in; the other shoots, and then has to deal with them
      line(); const x = b.bx - d * GAP; if (kind === 'dash') { this.shoot(b, a, false, false); this.after(0.05, () => { a.hop = 0; }); } this.close(a, x); this.after(L - 0.2, () => this.swing(a, 0.42)); if (!big) this.act(b, 'block', 0.6); this.go(b, b.bx, 0.1);
      this.after(L, () => { this.land(a, b, big ? 'heavy' : 'block'); if (big) this.hurl(b, down ? clamp(b.bx + d * 1.6, -4.4, 4.4) : null); else { b.rv += 3; a.rv += 0.8; this.go(b, b.bx + d * 0.35, 0.2); } });
      if (!big) this.after(L + 0.24, () => { if (!b.out && !b.beaten) { this.swing(b, 0.36); this.after(0.16, () => { this.land(b, a, 'hit'); a.rv += 2.2; this.act(a, 'stagger', 0.3); }); } });
    } else if (kind === 'shots') { // from both ends of the field, on the move
      for (const q of [a, b]) if (q.spot != null) this.go(q, null, 0.24, 0.3); this.shoot(a, b, big, big); this.after(0.06, () => { if (!big) this.slip(b, random() < 0.4 ? 'jump' : null); }); this.after(big ? 0.4 : 0.2, () => { if (b.out || b.beaten) return; this.shoot(b, a, false, false); this.after(0.05, () => this.slip(a, random() < 0.4 ? 'jump' : null)); }); if (big) this.after(L, () => { if (a.world === 'void') { this.go(b, clamp(b.bx - d * 1.6, -4, 4), 0.26); this.act(b, 'stagger', 0.5); } else this.hurl(b); });
    } else if (kind === 'launch') { // the one that ends it: they are off their feet, and there is room again
      this.swing(a, 0.5, a.world === 'void' ? 'smash' : a.world === 'shrine' ? 'slash' : a.world === 'purgatory' ? 'weapon' : 'sweep'); this.after(L, () => { this.land(a, b, 'heavy'); this.hurl(b, down ? clamp(b.bx + d * 1.8, -4.4, 4.4) : null, 0.55); }); this.after(L + 0.22, () => { if (!a.out && a.spot != null && !down) this.go(a, null, 0.42, 0.28); });
    } else if (kind === 'clash') { // blow on blow
      line(); this.swing(a, 0.44); this.swing(b, 0.44); this.after(L, () => { this.land(a, b, 'block'); this.land(b, a, 'block'); this.shake(0.6); a.rv += 2.4; b.rv += 2.4; if (both) { this.hurl(a); this.hurl(b); } });
    } else if (kind === 'spin') { // round behind them, and at them from there
      const x = b.bx, x2 = a.bx; this.slip(a); this.after(0.08, () => { a.sz = (a.sz > 0 ? 1 : -1) * 0.75; }); this.swing(b, 0.4); this.after(0.14, () => this.swing(a, 0.36)); this.after(L, () => { this.land(b, a, 'miss'); this.land(a, b, 'hit'); this.act(b, 'stagger', 0.35); b.rv += 2.2; }); this.go(a, x2 + (x - x2) * 0.25, 0.2);
    } else { // trade, parry: one strikes, the other stops it and gives it back
      line(); const slip = kind === 'trade'; this.swing(a, 0.42); if (slip) this.after(0.08, () => this.slip(b)); else this.act(b, 'block', 0.5); this.after(L, () => { this.land(a, b, slip ? 'miss' : 'block'); if (!slip) b.rv += 1.8; }); this.after(L + 0.12, () => { if (!b.out && !b.beaten) this.swing(b, 0.38); }); this.after(L + 0.32, () => { if (b.out || b.beaten || a.goal) return; this.land(b, a, 'hit'); this.act(a, 'stagger', 0.3); a.rv += 2; this.shake(0.4); });
      const x = clamp(mid, -2.4, 2.4); this.go(a, x - d * GAP / 2, 0.3); this.go(b, x + d * GAP / 2, 0.3);
    }
  },

  // ---------------------------------------------------------------- a last stand that lands
  finisher(a, b) { this.apart(); a.quiet = true; this.after(BLOW + 0.4, () => { a.quiet = false; }); FINISH[a.world]?.(this, a, b, V(b.px, FLOOR(this) + 0.05, b.pz)); this.after(BLOW, () => { if (!this.live) return; this.freezeT = 0.1; this.shake(1.6); this.hurl(b, clamp(b.bx - a.sg * 1.2, -4.2, 4.2), 0.7); this.dirt(b, 26, 4); const p = V(b.px, FLOOR(this) + 0.06, b.pz); this.vfx.ring(p, 0.4, 6.5, a.tone, 0.7, { a: 0.9 }); this.vfx.ring(p, 0.2, 4, 0xffffff, 0.4, { a: 0.9 }); }); },
};
const FLOOR = (S) => S.floor;

const FINISH = {
  // Blue in one hand and Red in the other, put together
  void(S, a, b) {
    const d = -a.sg, x = S.vfx, B = S.ball(0x2f74ff, 0.05), R = S.ball(0xff3020, 0.05), P = S.ball(0x9a3cff, 0.01), c = () => S.at(a, 0.66).add(V(d * 0.75, 0, 0)); P.visible = false; S.act(a, 'raise', 0.4); S.v.sfx('release');
    S.run(0.36, (k) => { const m = c(), w = 0.95 * (1 - k * k) + 0.06; for (const [g, s] of [[B, -1], [R, 1]]) { g.position.set(m.x + 0.12 * cos(k * 9) * s, m.y + 0.35 * s * w * sin(k * 7), m.z + s * w); g.scale.setScalar(0.08 + 0.2 * out(k)); x.glow(g.position, 0.5, s < 0 ? 0x3a7bff : 0xff3a28, 0.1, { size1: 0.12 }); } }, () => { B.userData.off(); R.userData.off(); if (!S.live) return P.userData.off(); const m = c(); P.visible = true; S.v.sfx('thunder'); x.glow(m, 1, 0xffffff, 0.16, { size1: 4 }); x.ring(m, 0.1, 2.2, 0xc890ff, 0.3); S.act(a, 'cast', 0.7); S.shake(0.6);
      let last = null; S.run(0.62, (q, dt) => { const go = clamp((q - 0.22) / 0.78), p = m.clone().lerp(S.at(b, 0.6).add(V(d * 9 * max(0, go - 0.6), 0, 0)), go ** 1.7), s = (0.25 + 0.85 * out(min(1, q * 2.2))) * (q > 0.94 ? (1 - q) / 0.06 : 1); P.position.copy(p); P.scale.setScalar(max(0.01, s * (1 + 0.06 * sin(S.t * 80)))); S.jolt = max(S.jolt, 0.35 + 0.5 * go);
        for (let i = 0; i < 3; i++) { const an = random() * 6.28; x.p({ x: p.x, y: p.y + cos(an) * s, z: p.z + sin(an) * s, vx: -d * 3, vy: cos(an) * 2, vz: sin(an) * 2, life: 0.35, size: 0.2, size1: 0.02, col: any([0xc890ff, 0x7a3cff, 0xffffff, 0xff70d0]) }); } if (go > 0) x.p({ x: p.x, y: S.floor + 0.1, z: p.z + (random() - 0.5) * 1.6, vy: 3 + random() * 3, vz: (random() - 0.5) * 4, g: 9, life: 0.7, size: 0.2, col: any(STONE), glow: false }); if (random() < dt * 22) x.bolt(p, p.clone().add(V((random() - 0.5) * 3, (random() - 0.5) * 2.4, (random() - 0.5) * 3)), 0xd8a8ff, 0.12, { width: 0.03, jag: 0.5 }); last = p; }, () => { P.userData.off(); if (S.live && last) x.glow(last, 2, 0xc890ff, 0.4, { size1: 6 }); }); });
  },
  // one cut, across everything there is
  shrine(S, a, b) {
    const x = S.vfx, d = -a.sg; S.act(a, 'raise', 0.5); S.v.sfx('swing');
    S.after(0.42, () => { S.act(a, 'slash', 0.5); S.v.sfx('freeze'); });
    S.after(BLOW - 0.14, () => { S.slice(b, -0.3 * d); S.v.sfx('shatter'); }); // (it goes through the picture itself: clashstage.js)
    for (let i = 0; i < 16; i++) S.after(BLOW - 0.04 + i * 0.03, () => { const p = S.at(b, 0.6).add(V((random() - 0.5) * 3, (random() - 0.4) * 2.4, (random() - 0.5) * 3)); x.slash(p, random() * 6.28, i % 3 ? 0xff3626 : 0xffffff, { r: 1.2 + random() * 1.5, width: 0.16, tilt: random() * 3.1, life: 0.26, arc: 1.9 }); });
    S.after(BLOW, () => { x.burst(S.at(b, 0.6), 46, { col: [0xff3626, 0xffffff, 0x8a1010], speed: 9, g: 6, life: 0.7, size: 0.13 }); });
  },
  // the whole pack, and then the Queen of Hearts
  wonder(S, a, b) {
    const x = S.vfx, n = S.fast ? 20 : 38; S.act(a, 'cheer', 0.7); S.v.sfx('riffle');
    for (let i = 0; i < n; i++) { const c = S.cardOn(), r0 = 2.6 + random(), a0 = random() * 6.28, h = 0.2 + random() * 2.4, w = 7 + random() * 5; S.scene.add(c); S.run(0.55 + random() * 0.2, (k, dt) => { const r = r0 * (1 - 0.72 * soft(k)), an = a0 + w * k; c.position.set(b.px + cos(an) * r, S.floor + h, b.pz + sin(an) * r); c.rotation.x += 14 * dt; c.rotation.y += 9 * dt; c.scale.setScalar(1.3 * min(1, k * 6)); c.visible = c.position.distanceTo(S.cam.position) > 1.2; }, () => c.removeFromParent()); }
    const Q = S.cardOn('heart'); Q.scale.setScalar(7.5); Q.rotation.set(-PI / 2, 0, PI / 2); S.scene.add(Q); Q.visible = false; S.after(0.4, () => { Q.visible = true; S.act(a, 'smash', 0.6); S.v.sfx('swing'); });
    S.run(1.5, (k) => { const s = k * 1.5, f = clamp((s - 0.4) / (BLOW - 0.4)); Q.position.set(b.px, S.floor + 0.12 + 6.5 * (1 - f * f), b.pz); if (s > BLOW) { const u = clamp((s - BLOW - 0.35) / 0.37); Q.scale.setScalar(7.5 * max(0.01, 1 - u)); Q.rotation.z = PI / 2 + u * 2; } }, () => Q.removeFromParent());
    S.after(BLOW, () => { x.burst(S.at(b, 0.3), 60, { col: [0xff5a9a, 0xffe24a, 0x7af0ff, 0xffffff, 0xb48cff], speed: 7, up: 3, g: 7, life: 0.9, size: 0.12 }); for (let i = 0; i < 10; i++) S.card(S.at(b, 0.3), S.at(b, 0.3).add(V((random() - 0.5) * 6, 1 + random() * 3, (random() - 0.5) * 6)), 600, { size: 1.4 }); });
  },
  // every shell she holds, and then the ground opens
  purgatory(S, a, b, at) {
    const x = S.vfx, kind = a.fig.userData.weapon, C = [];
    for (let i = 0; i < 6; i++) S.after(0.02 + i * 0.1, () => { playAction(a.fig, attackAnim(a.fig), 0.22); const g = S.muzzle(a), to = S.at(b, 0.45 + random() * 0.35).add(V(0, 0, (random() - 0.5) * 0.5)); S.v.sfx('gunshot', { kind }); x.bullet(g, to, { kind }); x.glow(g, 0.9, 0xffc060, 0.09, { size1: 2 }); x.burst(to, 10, { col: FIRE, speed: 3.4, up: 1.2, g: 1, life: 0.5, size: 0.16, size1: 0.03 }); a.rv += 1.4; b.rv += 1.1; S.shake(0.45); });
    for (const s of [0, 1, 2, 3]) { const q = S.links(9, 0x6a6470); C.push(q); const an = s * PI / 2 + 0.7; S.scene.add(q); S.run(1.5, (k) => { const e = out(clamp((k * 1.5 - 0.35) / 0.3)), f = 1 - clamp((k - 0.85) / 0.15), from = V(at.x + cos(an) * 1.9, S.floor, at.z + sin(an) * 1.9), to = V(b.px + cos(an) * 0.2, S.floor + 1.0 + 0.2 * s, b.pz + sin(an) * 0.2); S.lay(q, from, from.clone().lerp(to, max(0.01, e * f)), 0.1 * sin(S.t * 30)); }, () => S.unlink(q)); }
    S.after(0.36, () => S.v.sfx('clink')); S.after(BLOW - 0.04, () => { x.pillar(at, 1.35, 9, 0xe8380a, 0.75, { a: 0.42, solid: true }); x.pillar(at, 0.75, 9, 0xff9a2a, 0.6, { a: 0.36, solid: true }); x.disc(at, 2.3, 0xff4a10, 0.9); S.v.sfx('explode'); });
    S.run(BLOW + 0.7, (k, dt) => { const s = k * (BLOW + 0.7); if (s < BLOW) return; for (let i = 0; i < 4; i++) { const an = random() * 6.28, r = random() * 1.2; x.p({ x: at.x + cos(an) * r, y: S.floor + 0.1, z: at.z + sin(an) * r, vy: 6 + random() * 7, g: -1, life: 0.6, size: 0.36, size1: 0.04, col: any(FIRE) }); } });
  },
};
