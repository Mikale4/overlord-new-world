// The first sight of Gojo and Sukuna (#455; this game's own invention). Nobody has seen either of them about until you come
// near where they are. Then the air is cut open, from the other side, and they come out of it in the middle of a fight:
// one of Sukuna's slashes has gone through more than he meant it to. It takes them a while to notice where they are, and
// a little longer to notice you. Seen once by each player (game/rivals.js meetSorcerers).
import { compileScene } from '../compile.js';

// Metres in front of the cut at which the two of them end up, and how far apart they stand there, turned to you.
export const STEP = 4.2, APART = 1.55;
// The room it needs, in metres along the way out and across it from where they end up (cine/scenes/hunter.js gateWay): the
// ground they come over and stand on, where the cameras are, and what those must see.
export const ROOM = {
  wide: true, // (two of them, and a fight, want a good deal of it: they may come out some way off from where they are to be)
  // (close enough together that nothing a man could end up standing on lies between them: a signpost did)
  stand: [...[0, 0.8, 1.6, 2.4, 3.2, 4, 4.8].flatMap((f) => [-1.7, -0.85, 0, 0.85, 1.7].map((l) => [f, l])), [STEP, APART], [STEP, -APART], [STEP + 1.6, 0]].map(([f, l]) => [f - STEP, l]),
  lens: [[10.4, 1.8], [5.6, -4], [4, 4.1], [7, 3], [6.6, -2.9], [0.5, -3.2], [8.8, 0.4]].map(([f, l]) => [f - STEP, l]),
  seen: [[2.2 - STEP, 0], [0, APART], [0, -APART]],
};
// pos: the middle between where the two of them will stand; yaw: the way to you, in degrees; way: the way out of the cut.
// models { gojo, sukuna }: how each looks just now. who: 'both', or the one of the two this world has room for: then the
// other is thrown back through before it shuts. Every time in it is fixed: with friends the host's clock runs it.
// seek: for a world in which the other one is somebody's own character (sim/asguest.js). Then only this one comes out of the
// cut, by himself, looking for him: { me: whoever is watching IS the one he is looking for, you: [x, z] where they stand,
// from pos, lift: how far their feet are above the ground at such a place, small: they have come down a long way since he last saw them }. It takes the same time whoever watches.
export function arrival(pos, yaw, models = {}, who = 'both', way = yaw, seek = null) {
  const a = way * Math.PI / 180, fx = Math.sin(a), fz = Math.cos(a);
  // a point of the scene: metres in front of the cut, and to its left as it faces you
  const at = (f, l = 0) => [+(fx * (f - STEP) + fz * l).toFixed(3), +(fz * (f - STEP) - fx * l).toFixed(3)];
  const up = (f, l, h) => { const [x, z] = at(f, l); return [x, h, z]; };
  const you = yaw * Math.PI / 180, toYou = [+(Math.sin(you) * 7).toFixed(3), +(Math.cos(you) * 7).toFixed(3)];
  const fix = (eye, look, eye2, look2, dur, fov) => ({ do: 'camera', shot: 'fixed', eye: up(...eye), look: up(...look), ...(eye2 ? { to: { eye: up(...eye2), look: up(...look2) } } : {}), dur, fov });
  const wait = (secs) => ({ do: 'wait', secs }), sound = (name) => ({ do: 'sound', name }), say = (w, text, dur) => ({ do: 'say', who: w, text, dur });
  const go = (w, to, dur, o = {}) => ({ do: 'move', who: w, to, dur, block: false, ...o }), act = (w, anim, dur = 0.7, o = {}) => ({ do: 'act', who: w, anim, dur, block: false, ...o });
  const tech = (kind, o) => ({ do: 'technique', kind, ...o });
  const G = 'gojo', S = 'sukuna';

  const first = [
    // past it, out of sight, so that nothing has to load halfway through
    { do: 'spawn', who: G, fx: 'none' }, { do: 'spawn', who: S, fx: 'none' },
    { do: 'gate', who: 'rift', open: 0.001, through: [G, S], dur: 0.02, block: false },
    fix([10.4, 1.8, 1.7], [0, 0, 2.1], [8.8, 1.2, 1.65], [0, 0, 2.0], 5.4, 48),
    wait(0.8),
    // one line, drawn down the air by nothing at all
    { do: 'gate', who: 'rift', open: 0.12, dur: 0.22, block: false }, sound('swing'), sound('clink'),
    wait(1.0),
    // and then others, across it
    { do: 'light', dim: 0.22, dur: 1.2 },
    { do: 'gate', who: 'rift', open: 0.39, dur: 0.95, block: false },
    sound('swing'), wait(0.28), sound('swing'), tech('gash', { from: at(0.3, -0.2), to: at(3.6, 1.9), life: 30 }), wait(0.26), sound('swing'), wait(0.2), sound('swing'), tech('gash', { from: at(0.2, 0.3), to: at(4.3, -2.4), life: 30 }),
    wait(0.75), sound('heartbeat'), wait(0.5),
    // it goes
    { do: 'light', flash: 0.4, color: '#ffe0e6', dur: 0.4 }, sound('thunder'), tech('break', { at: at(0), to: up(0.4, 0, 1.9), count: 44, size: 1.1 }), { do: 'shake', amount: 0.9, dur: 0.8 },
    { do: 'gate', who: 'rift', open: 1, dur: 0.5, block: false },
    // the first of them comes through it backwards, and what is after him does not touch him
    go(G, at(-1.2, 0.05), 0.35, { slide: true }), tech('flurry', { from: up(-6, 0.2, 1.4), target: G, count: 18, stop: true, dur: 2.1 }),
    wait(0.35), act(G, 'block', 1.5), go(G, at(3.5, -0.2), 1.15, { slide: true }), wait(0.3),
    fix([5.0, -4.3, 1.2], [2.2, -0.1, 0.95], [6.3, -3.6, 1.3], [2.6, 0, 0.9], 3.6, 54),
    tech('gash', { from: at(0.9, 1.4), to: at(4.7, 1.0), life: 26 }), wait(0.45), tech('gash', { from: at(1.6, -1.7), to: at(5.4, -1.0), life: 26 }), wait(0.45),
    // and then he comes himself
    go(S, at(-0.8, 0.1), 0.3), wait(0.3), go(S, at(2.05, 0), 0.5, { hop: 1.15 }), act(S, 'smash', 0.75), wait(0.4),
    tech('cleave', { who: S, target: G, size: 0.9 }), tech('infinity', { who: S, target: G }), { do: 'shake', amount: 0.55, dur: 0.4 }, act(G, 'block', 0.6),
    wait(0.45),
    say(S, 'Is that all? You only ever stand there.', 1.9),
    { do: 'camera', shot: 'fixed', eye: up(3.4, 4.2, 1.35), look: up(2.4, 0, 0.92), to: { eye: up(4.6, 3.9, 1.3), look: up(2.4, 0, 0.95) }, dur: 4.6, fov: 54 },
    act(S, 'slash', 0.55), wait(0.22), tech('flurry', { who: S, target: G, count: 5, dur: 0.22, stop: true }), wait(0.3),
    act(S, 'slash', 0.55, { left: true }), wait(0.22), tech('flurry', { who: S, target: G, count: 5, dur: 0.22, stop: true }), wait(0.32),
    // Blue: he is not going anywhere he wants to go
    act(G, 'raise', 1.0), tech('blue', { who: G, to: up(3.15, -0.15, 1.35), dur: 1.0, size: 0.9 }), say(G, 'Come here, then.', 0.75),
    go(S, at(2.72, -0.1), 0.22, { slide: true }), act(S, 'stagger', 0.35), wait(0.2),
    act(G, 'punch', 0.5), wait(0.2),
    { do: 'light', flash: 0.35, color: '#dfe8ff', dur: 0.2 }, { do: 'fx', kind: 'hit', at: up(2.9, -0.1, 1.5), dtype: 'blunt' }, { do: 'shake', amount: 0.9, dur: 0.5 }, sound('slam'),
    { do: 'hit', who: S, react: 'stagger', dtype: 'blunt' }, go(S, at(0.95, 1.0), 0.6, { slide: true, hop: 0.25 }), tech('gash', { from: at(2.5, 0.15), to: at(1.1, 0.95), life: 20, size: 1.5 }),
    wait(0.75),
    { do: 'camera', shot: 'low', on: S, angle: 24, dist: 2.7 }, { do: 'face', who: S, to: G },
    say(S, 'There you are. Again.', 1.4),
    // each with the next one in his hand
    fix([7.0, 3.1, 1.5], [2.3, 0.3, 1.1], [6.4, 2.7, 1.45], [2.4, 0.3, 1.1], 3.4, 50),
    { do: 'light', dim: 0.42, dur: 0.7 },
    act(S, 'channel', 3.0), tech('hold', { who: S, what: 'cut', dur: 3.2 }), act(G, 'channel', 3.0), tech('hold', { who: G, what: 'red', dur: 3.2, size: 1.2 }),
    wait(1.7),
    // a bird. There were no birds where they were
    { do: 'light', dim: 0, dur: 1.2 }, sound('bird'), wait(0.65), sound('bird'), wait(0.35),
    { do: 'camera', shot: 'close', on: G, angle: 22, dist: 2.5 }, wait(0.35), sound('bird'),
    say(G, 'Hang on. Time out.', 1.5),
    { do: 'pose', who: S, state: 'idle' }, { do: 'pose', who: G, state: 'idle' },
    fix([0.4, -3.1, 2.7], [9, 2.4, 0.7], [0.8, -3.4, 2.5], [9.5, 2.0, 0.8], 5.2, 56),
    { do: 'face', who: G, to: at(12, -1.5) }, go(S, at(2.4, 1.3), 1.0, { face: at(12, 3) }),
    say(G, 'Where did the city go?', 1.8), say(S, 'The sky is wrong.', 1.7), wait(0.5),
    fix([6.6, 2.9, 1.55], [1.7, -0.1, 1.2], [6.2, 2.6, 1.55], [1.7, -0.1, 1.2], 7, 48),
    { do: 'face', who: G, to: 'rift' }, wait(0.35), { do: 'face', who: S, to: G },
    say(G, 'All that cutting. You\'ve gone and cut right through the world, haven\'t you?', 3.0),
    { do: 'camera', shot: 'close', on: S, angle: -58, dist: 2.6 },
    say(S, 'I cut what was in front of me. The world was in the way.', 2.8),
  ];
  // ---- one of them alone, and who he has come for
  const search = (w, o) => {
    const [px, pz] = o.you || toYou, far = Math.max(1, Math.hypot(px, pz)), ux = px / far, uz = pz / far;
    // seen from beside you (b metres behind you, s to your left), from his side (f metres in front of him), and you yourself
    const behind = (b, s, h) => { const x = +(px + ux * b + uz * s).toFixed(3), z = +(pz + uz * b - ux * s).toFixed(3); return [x, +Math.max(0.4, h + (o.lift?.(x, z) || 0)).toFixed(3), z]; }, him = (f, s, h) => [+(ux * f + uz * s).toFixed(3), h, +(uz * f - ux * s).toFixed(3)];
    const cam = (eye, look, eye2, look2, dur, fov) => ({ do: 'camera', shot: 'fixed', eye, look, to: { eye: eye2, look: look2 }, dur, fov });
    const open = w === G ? [
      // he leans on it from the other side until it gives
      sound('heartbeat'), tech('blue', { to: up(0.1, 0, 0.6), dur: 2.6, size: 1.1 }), { do: 'gate', who: 'rift', open: 0.14, dur: 0.5, block: false }, wait(0.8),
      sound('heartbeat'), { do: 'gate', who: 'rift', open: 0.4, dur: 0.9, block: false }, { do: 'shake', amount: 0.25, dur: 0.6 }, wait(0.9), sound('heartbeat'), wait(0.4),
      { do: 'light', flash: 0.4, color: '#dfe8ff', dur: 0.4 },
    ] : [
      { do: 'gate', who: 'rift', open: 0.14, dur: 0.22, block: false }, sound('swing'), tech('gash', { from: at(0.3, -0.2), to: at(3.4, 1.8), life: 24 }), wait(0.8),
      sound('swing'), { do: 'gate', who: 'rift', open: 0.4, dur: 0.6, block: false }, tech('gash', { from: at(0.2, 0.3), to: at(3.9, -2.2), life: 24 }), wait(0.4), sound('swing'), wait(0.5), sound('heartbeat'), wait(0.4),
      { do: 'light', flash: 0.4, color: '#ffe0e6', dur: 0.4 },
    ];
    const out = w === G ? [
      go(w, at(-1, 0), 0.4), wait(0.4), go(w, at(1.7, 0), 1.6), wait(0.9),
    ] : [
      go(w, at(-0.9, 0), 0.4), wait(0.4), go(w, at(1.7, 0), 0.55, { hop: 0.9 }), wait(0.5), sound('slam'), { do: 'shake', amount: 0.5, dur: 0.35 }, wait(0.4),
    ];
    // what he says: to the one he has come for, or to whoever else is standing there
    const L = w === G ? {
      look: 'So this is where that goes.',
      me: o.small ? ['There you are! Do you know how many wrong worlds I\'ve been through?', 'You\'ve got small. The cut took it out of you, didn\'t it?', 'Fine. I\'ll only use as much of me as there is of you. You\'d do the same.', 'No. You wouldn\'t.']
        : ['There you are! Do you know how many wrong worlds I\'ve been through?', 'And you\'ve kept in shape. Good. I was worried that I\'d be bored.', 'Same as before, then. I won\'t use any more of me than there is of you.', 'Ready? Too late.'],
      other: ['Oh! Hi. Don\'t mind me. Quick question.', 'I\'m looking for somebody. Black lines on his face, no manners at all.', 'No? It\'s all right. I\'ll go where the most noise is. He\'s never far from it.', 'Nice hat.'],
    } : {
      look: 'This one, then.',
      me: o.small ? ['You left in the middle.', 'And there is less of you than there was. The cut has eaten you down to the bone.', 'Then I shall use no more of me than there is of you. I want it to last.', 'Do not talk.']
        : ['You left in the middle.', 'And you have gone on getting stronger without me. How rude.', 'I shall use as much of me as there is of you, and not a hair more. I want it to last.', 'Do not talk.'],
      other: ['You are not him.', 'White hair. A cloth over his eyes. He never stops talking. You would have noticed.', 'If you find him, tell him that I have not finished. If he finds you, tell him to hurry.', 'You may go on living.'],
    }, line = o.me ? L.me : L.other, D = [3.0, 3.3, 3.6, 1.5];
    return [
      { do: 'spawn', who: w, fx: 'none' }, { do: 'gate', who: 'rift', open: 0.001, through: [w], dur: 0.02, block: false },
      fix([9.6, 1.9, 1.7], [0, 0, 1.9], [8.0, 1.4, 1.65], [0, 0, 1.8], 6.6, 48), { do: 'light', dim: 0.22, dur: 1.2 }, wait(1.0), ...open,
      sound('thunder'), tech('break', { at: at(0), to: up(0.4, 0, 1.9), count: 40, size: 1.05 }), { do: 'shake', amount: 0.8, dur: 0.7 }, { do: 'gate', who: 'rift', open: 1, dur: 0.5, block: false },
      ...out,
      { do: 'light', dim: 0, dur: 1.4 }, fix([5.6, -2.4, 1.35], [1.7, 0, 0.6], [5.0, -2.0, 1.4], [1.7, 0, 0.65], 4.2, 46),
      { do: 'face', who: w, to: at(4, 3) }, wait(0.5), sound('bird'), say(w, L.look, 1.9), ...shut(), wait(0.5),
      go(w, at(STEP, 0), 1.3), wait(0.2),
      // and then he sees you
      { do: 'face', who: w, to: toYou, dur: 0.35 }, { do: 'camera', shot: 'close', on: w, angle: w === G ? 22 : -22, dist: 2.6 }, wait(0.5), ...(w === G ? [act(w, 'wave', 1.2)] : []), say(w, line[0], D[0]),
      cam(him(1.2, 0.7, 1.75), [px, 0.6, pz], him(1.9, 0.6, 1.7), [px, 0.62, pz], D[1] + 0.6, 36), say(w, line[1], D[1]),
      cam(behind(1.5, 0.75, 1.75), [0, 0.5, 0], behind(1.1, 0.7, 1.7), [0, 0.55, 0], 5.6, 44),
      say(w, line[2], D[2]),
      ...(o.me ? [act(w, 'channel', 1.9), tech('hold', { who: w, what: w === G ? 'red' : 'cut', dur: 1.9, size: 1.1 }), { do: 'light', dim: 0.35, dur: 0.6 }] : []),
      say(w, line[3], D[3]), wait(0.5),
    ];
  };
  // the way home
  const shut = (o = {}) => [{ do: 'gate', who: 'rift', open: 0, dur: 0.55 }, sound('slam'), tech('break', { at: at(0), to: up(0.1, 0, 1.7), count: 30, size: 0.75 }), { do: 'shake', amount: 0.5, dur: 0.4 }, ...(o.after || [])];
  const ends = {
    both: [
      fix([7.0, 2.7, 1.6], [1.2, -0.1, 1.2], [6.7, 2.5, 1.6], [1.3, -0.1, 1.1], 4.6, 50),
      sound('clink'), wait(0.35), { do: 'gate', who: 'rift', open: 0.62, dur: 0.5 }, { do: 'face', who: S, to: 'rift' }, wait(0.2), ...shut(), wait(0.6),
      say(G, 'And there goes the way back.', 1.7), wait(0.1),
      go(G, at(STEP, -APART), 1.2), go(S, at(STEP, APART), 1.35), wait(0.3),
    ],
    // only one of them is staying
    gojo: [
      fix([6.6, -2.9, 1.6], [1.2, 0.5, 1.15], [6.3, -2.7, 1.6], [1.2, 0.4, 1.15], 4.6, 52),
      { do: 'face', who: G, to: S }, act(G, 'cast', 0.9), tech('red', { who: G, target: S, dur: 1.1 }), say(G, 'Then you can go and tell them you\'re sorry.', 0.72),
      { do: 'hit', who: S, react: 'stagger', dtype: 'blunt' }, go(S, at(-5.5, 0.1), 0.55, { slide: true, hop: 0.5 }), wait(0.5), ...shut(), wait(0.45),
      say(G, 'Ah. No. That was my way home as well.', 2.0), go(G, at(STEP, 0), 1.0), wait(0.3),
    ],
    sukuna: [
      fix([6.8, 2.9, 1.6], [1.4, 0, 1.15], [6.5, 2.7, 1.6], [1.4, 0, 1.15], 4.6, 52),
      go(S, at(2.6, 0.5), 0.45, { run: true }), wait(0.42), { do: 'face', who: S, to: G }, act(S, 'smash', 0.7), wait(0.26), tech('cleave', { who: S, target: G, size: 1.2 }), { do: 'hit', who: G, react: 'block', wordless: true, dtype: 'slash' },
      go(G, at(-5.5, 0), 0.6, { slide: true, hop: 0.4 }), { do: 'shake', amount: 0.8, dur: 0.5 }, wait(0.55), ...shut(), wait(0.45),
      { do: 'face', who: S, to: 'rift' }, say(S, 'Go home, sorcerer. I like the smell of this one.', 2.4), go(S, at(STEP, 0), 1.0), wait(0.3),
    ],
  };
  // and somebody has been standing here the whole time
  const last = {
    both: [
      { do: 'camera', shot: 'close', on: S, angle: -20, dist: 2.6 }, wait(0.75), { do: 'face', who: S, to: toYou }, say(S, 'We are being watched.', 1.6),
      { do: 'face', who: G, to: toYou }, fix([9.2, 0.4, 1.6], [STEP, 0, 1.0], [8.3, 0.3, 1.55], [STEP, 0, 1.02], 6, 46), wait(0.2),
      act(G, 'wave', 1.2), say(G, 'Oh! Hi. Don\'t mind us. Quick question: which world is this?', 3.0),
      say(S, 'And who are you, to be standing so close to that?', 2.5),
    ],
    gojo: [
      { do: 'camera', shot: 'close', on: G, angle: 20, dist: 2.6 }, wait(0.7), { do: 'face', who: G, to: toYou }, wait(0.35), act(G, 'wave', 1.2),
      say(G, 'Oh! Hi. How long have you been there? Quick question: which world is this?', 3.4),
    ],
    sukuna: [
      { do: 'camera', shot: 'close', on: S, angle: -20, dist: 2.6 }, wait(0.7), { do: 'face', who: S, to: toYou }, wait(0.35),
      say(S, 'You did not run. Either you are brave, or nobody here has told you anything.', 3.4),
    ],
  };
  if (seek && (who === G || who === S)) return compileScene({ id: 'arrival', title: 'Somebody has come looking', actors: {
    rift: { model: 'prop_rift', at: at(0), face: way },
    [who]: { name: who === G ? 'Satoru Gojo' : 'Ryomen Sukuna', model: models[who] || who, at: at(-7, 0), face: way, hidden: true },
  }, sequences: [{ id: 'first', steps: search(who, seek) }] }, { origin: { x: pos.x, z: pos.z, ...(pos.y != null ? { y: pos.y } : {}) } });
  const w = ends[who] ? who : 'both';
  return compileScene({ id: 'arrival', title: 'Cut out of the world', actors: {
    rift: { model: 'prop_rift', at: at(0), face: way },
    [G]: { name: 'Satoru Gojo', model: models.gojo || 'gojo', at: at(-7, 0.1), face: (way + 180) % 360, hidden: true },
    [S]: { name: 'Ryomen Sukuna', model: models.sukuna || 'sukuna', at: at(-11, 0.3), face: way, hidden: true },
  }, sequences: [{ id: 'first', steps: [...first, ...ends[w], ...last[w]] }] }, { origin: { x: pos.x, z: pos.z, ...(pos.y != null ? { y: pos.y } : {}) } });
}
