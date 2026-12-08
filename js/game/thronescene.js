// The first time you are brought before the master of the Tomb: the doors of the Throne Room, the forty-one banners,
// the length of the hall under its crystal chandeliers, the Floor Guardians waiting at the foot of the dais, Albedo's
// command, the Guardians going down on one knee, and Ainz Ooal Gown rising from the throne of crystal with his aura
// rolling down the steps. Played as a cutscene (game/cutscene.js) as you step through the doors, once; then the
// audience (game/tomb.js) goes on at the foot of the dais as before. A prisoner brought up for judgment sees it too,
// with the words changed for one who came to rob the place.
import { THREE } from '../render/renderer.js';
import { playAction } from '../render/models.js';
import { SPOTS, TOMB } from '../world/tomb.js';
import { Cutscene } from './cutscene.js';

const B = TOMB.base;
export const FOOT = { x: 96, z: 30.5 }; // where you stop, at the foot of the dais (SPOTS.footOfDais, in the middle of its block)

// the dark that comes off him: a shadow running out across the floor with a violet edge, a column of it round him,
// and the lights in his eyes flaring
function auraFx(scene, at) {
  const grp = new THREE.Group();
  const flat = (r0, r1, col, op, add) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 64), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }));
    m.rotation.x = -Math.PI / 2; return m;
  };
  const shadow = flat(0, 1, 0x0a0010, 0.62), rim = flat(0.92, 1, 0x9a3ac8, 0.9, true);
  const shadow2 = flat(0, 1, 0x0a0010, 0.4), rim2 = flat(0.95, 1, 0x6a1a98, 0.7, true);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.3, 3.6, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x4a0a6a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  const eyes = [-1, 1].map(() => new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2a10, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })));
  grp.add(shadow, rim, shadow2, rim2, col, ...eyes);
  scene.add(grp);
  let t = -1;
  return {
    start() { t = 0; },
    update(dt, head) {
      if (t < 0) return;
      t += dt;
      // two waves out from the foot of the throne, down the steps and the length of the hall
      const wave = (m, r, k, op) => { m.position.set(at.x, k, at.z); m.scale.setScalar(Math.max(0.01, r)); m.material.opacity = op; };
      const r1 = Math.min(46, t * 10), f1 = Math.max(0, 1 - t / 4.6), r2 = Math.min(46, Math.max(0, t - 0.7) * 8), f2 = Math.max(0, 1 - (t - 0.7) / 5);
      wave(shadow, r1, B + 1.03, 0.62 * f1); wave(rim, r1, B + 1.05, 0.9 * f1); wave(shadow2, r2, B + 1.02, 0.4 * f2); wave(rim2, r2, B + 1.04, 0.7 * f2);
      // (the dais is four blocks up: the waves run under it at floor level, and come out round its foot)
      col.position.set(at.x, at.y + 1.8, at.z);
      col.material.opacity = 0.34 * Math.min(1, t / 0.4) * Math.max(0, 1 - Math.max(0, t - 4) / 3) * (0.8 + Math.sin(t * 9) * 0.2);
      col.rotation.y = t * 0.7;
      const flare = Math.min(1, t / 0.3) * Math.max(0, 1 - Math.max(0, t - 3.5) / 2.5);
      if (head) eyes.forEach((e, i) => { e.position.copy(head).add(new THREE.Vector3((i ? 1 : -1) * 0.075, 0.16, 0.17)); e.scale.setScalar(1 + flare * 1.6); e.material.opacity = 0.9 * flare; });
    },
    dispose() { scene.remove(grp); grp.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); },
  };
}

export function throneScene(v, onDone) {
  const g = v.g, S = v.S, prison = v.why === 'prison', P = g.player.body.pos;
  const here = (id) => v.find(id);
  const ainz = here('ainz'), albedo = here('albedo'), A = SPOTS.ainz;
  const guards = SPOTS.guardians.map((s) => ({ s, e: here(s.who) })).filter((x) => x.e);
  const has = (id) => guards.some((x) => x.s.who === id);
  const from = { x: P.x, z: P.z };
  // the words for the Guardians you will see (one you have killed is not there to see)
  const left = [has('cocytus') && 'Cocytus, frost curling from his mandibles', has('demiurge') && 'Demiurge, smiling his small smile', has('victim') && 'Victim, pale as an unborn child under its halo, floating behind them'].filter(Boolean);
  const right = [has('shalltear') && 'Shalltear watches you over her parasol', has('aura') && has('mare') && 'the dark-elf twins do not blink', has('pandora') && 'Pandora\'s Actor, a smooth egg of a face over a uniform, tips his cap'].filter(Boolean);
  const leftText = `The Floor Guardians wait at the foot of the dais.${left.length ? ' ' + left.join('. ') + '.' : ''} Any one of them could lay waste to a kingdom.`;
  const rightText = `${right.length ? right.join('; ').replace(/^./, (c) => c.toUpperCase()) + '. ' : ''}None of them is human. All of them are looking at you.`;
  const fx = auraFx(g.r.scene, { x: A.x + 0.5, y: B + 5, z: A.z + 1.6 });
  const head = new THREE.Vector3();
  let fxOn = false;
  // Ainz on his feet in front of the throne, and back on it
  const stand = () => { if (!ainz) return; ainz.state = 'idle'; ainz.body.pos.y = B + 5; ainz.body.pos.z = A.z + 0.5 + 1.6; };
  const sit = () => { if (!ainz) return; ainz.state = 'sit'; ainz.body.pos.y = A.y + 1.47; ainz.body.pos.z = A.z + 0.5; ainz.model.userData.act = null; };
  const kneel = () => { for (const { s, e } of guards) { e.yaw = Math.PI; e.state = s.who === 'victim' ? 'idle' : 'kneel'; } };
  const rise = () => { for (const { s, e } of guards) { e.yaw = s.yaw; e.state = 'idle'; } };
  const lights = (to) => (cs) => { cs.lightWant = to; };
  const ainzHead = () => { const h = ainz?.model.userData.rig?.head; if (!h) return null; ainz.model.updateMatrixWorld(true); return h.getWorldPosition(head); };
  const you = () => [P.x, P.y + 1.0, P.z];
  // you, from behind and above, the camera swinging round you as you walk (it stays under the vault and off the walls)
  const crane = (dx, dy, dz) => () => [P.x + dx, Math.min(B + 14, P.y + dy), P.z + dz];
  const shots = [
    { name: 'doors', dur: 5, eye: [[96.5, B + 2.0, 67], [96.5, B + 2.5, 64.4]], at: [[96.5, B + 4.6, 14], [96.5, B + 5.6, 14]],
      cue: (cs) => { cs.lightWant = 1; g.sfx('throne_doors'); },
      text: 'The doors of the Throne Room stand open. Beyond them lies the heart of the Great Tomb of Nazarick.' },
    { name: 'banners', dur: 6, eye: [[86.4, B + 3.5, 57], [86.6, B + 12.8, 35]], at: [[96.5, B + 9, 44], [96.5, B + 8, 14]],
      text: 'Forty-one banners hang down the walls, one for each of the Supreme Beings who raised this place. Forty of them are gone. One remains.' },
    { name: 'hall', dur: 6, eye: [crane(-7, 9, 7), crane(6, 8, 4)], at: [you, you],
      text: 'Crystal chandeliers burn far overhead. The carpet runs on and on, and the hall is so vast that your footsteps do not come back.' },
    // the Guardians from the foot of the steps, down their lines, and you coming up the carpet between them
    { name: 'left', dur: 5.5, eye: [[94.7, B + 2.7, 28.3], [94.3, B + 2.4, 29.4]], at: [[92.9, B + 2.0, 37.5], [93.1, B + 2.0, 36.5]], text: leftText },
    { name: 'right', dur: 5.5, eye: [[98.3, B + 2.6, 28.4], [98.7, B + 2.3, 29.5]], at: [[100.1, B + 1.7, 37], [99.9, B + 1.7, 36]], text: rightText },
    { name: 'albedo', dur: 5, eye: [[97.4, B + 5.1, 24], [97.8, B + 5.7, 21]], at: [[99, B + 6.6, 17], [99, B + 6.9, 17]],
      who: 'Albedo', text: prison ? '"On your knees, thief. You stand before the Supreme One, Ainz Ooal Gown, master of the Tomb you came to rob."' : '"Kneel. You stand before the Supreme One, Ainz Ooal Gown, absolute ruler of the Great Tomb of Nazarick."' },
    { name: 'kneel', dur: 4.5, eye: [[106, B + 9.2, 23.5], [105.2, B + 8.4, 27.5]], at: [[96.5, B + 1.4, 34], [96.5, B + 1.2, 34.5]],
      cue: () => { kneel(); g.sfx('clink'); },
      text: `As one, the Guardians sink to one knee before the throne${has('pandora') ? ', Pandora\'s Actor with a flourish nobody asked for' : ''}. In all that vast hall, you alone are standing.` },
    { name: 'rise', dur: 8, eye: [[96.5, B + 3.9, 31], [96.5, B + 6.2, 21.2]], at: [[96.5, B + 6.3, 15], [96.5, B + 6.6, 16.1]],
      cues: [[1.6, () => stand()], [2.8, (cs) => { if (ainz) playAction(ainz.model, 'raise', 4.2); fx.start(); fxOn = true; g.sfx('aura'); cs.shake = 1; cs.lightWant = 0.3; cs.flash = 1.1; }]],
      text: 'On the throne of crystal sits Death in black and gold, red light burning in its empty eyes. It rises, and something rolls down the steps and through the hall, through you. Every lantern gutters.' },
    { name: 'welcome', dur: 5, eye: [[97.2, B + 6.7, 19.9], [96.8, B + 6.6, 18.9]], at: [[96.5, B + 6.5, 16.1], [96.5, B + 6.6, 16.1]],
      who: 'Ainz Ooal Gown', text: prison ? '"Welcome to the Great Tomb of Nazarick. You wanted so very much to see it."' : '"Welcome to the Great Tomb of Nazarick."' },
    { name: 'heads', dur: 5, eye: [[97, B + 3.0, 36], [96.8, B + 2.8, 34.6]], at: [[96.5, B + 5.4, 14.5], [96.5, B + 5.6, 14.5]],
      cue: lights(1), cues: [[1.2, () => { rise(); sit(); }]],
      who: 'Ainz Ooal Gown', text: '"Raise your heads." The Guardians rise. He settles back onto the throne, unhurried, as though it had cost him nothing at all.' },
    { name: 'aside', dur: 4, eye: [[96.6, B + 6.9, 18.6], [96.6, B + 6.9, 18.2]], at: [[96.5, B + 6.9, 14.5], [96.5, B + 6.9, 14.5]], aside: true,
      text: '(Somewhere behind the red lights, a man who was once an office worker is very quietly hoping that went well.)' },
  ];
  const walk0 = 1.2;
  const cs = new Cutscene(g, shots, {
    mood: 'throne',
    tick: (cs, T, dt) => {
      // you walk up the carpet while the camera looks about, and stop at the foot of the dais before Albedo speaks
      const walk1 = cs.startOf('albedo') - 0.4, k = Math.max(0, Math.min(1, (T - walk0) / (walk1 - walk0)));
      P.x = from.x + (FOOT.x - from.x) * Math.min(1, k * 3);
      P.z = from.z + (FOOT.z - from.z) * k;
      P.y = g.world.surfaceY(Math.floor(P.x), Math.floor(P.z), B + 1, 4, 8) ?? P.y;
      g.player.yaw = Math.PI;
      g.player.state = k > 0 && k < 1 ? 'walk' : 'idle';
      if (fxOn) fx.update(dt, ainzHead());
    },
    onEnd: (skipped) => { fx.dispose(); if (skipped) { rise(); sit(); } onDone(skipped); },
  });
  cs.lightWant = 1; cs.light = 1;
  return cs;
}
