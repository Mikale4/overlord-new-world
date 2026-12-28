// The first sight of Hellsing (#429, #434; this game's own invention). Nobody has seen him about until you come near where
// he is: then the air tears open, and he walks out of Purgatory with the light of it behind him. Something in there has
// seen the door open too. It gets half way out. He sends it back, and the door shuts.
// Seen once by each player; until then he is not to be seen or spoken to (e.unseen: game/entities.js).
import { compileScene } from '../compile.js';
import { BLOCKS } from '../../data/blocks.js';
import { CITY_SPOTS } from '../../sim/hellsing.js';
import { mineOf } from '../../game/hunter.js';

// Metres in front of the gate at which he stops: where he really is. He ends the scene turned to you (yaw, degrees).
const STEP = 2.8;
// pos: where he is; yaw: the way to you, in degrees; way: the way the gate faces (behind him, so he walks out toward you
// unless there is something in the way). Every time in it is fixed: with friends the host's clock runs it.
export function roadside(pos, yaw, preset = 'hellsing', way = yaw) {
  const a = way * Math.PI / 180, fx = Math.sin(a), fz = Math.cos(a);
  // a point of the scene: metres in front of the gate, and to the gate's left as it faces you
  const at = (f, l = 0) => [+(fx * (f - STEP) + fz * l).toFixed(3), +(fz * (f - STEP) - fx * l).toFixed(3)];
  const up = (f, l, h) => { const [x, z] = at(f, l); return [x, h, z]; };
  const you = yaw * Math.PI / 180, toYou = [+(Math.sin(you) * 6).toFixed(3), +(Math.cos(you) * 6).toFixed(3)];
  return compileScene({ id: 'roadside', title: 'The man in the black hat', actors: {
    gate: { model: 'prop_hellgate', at: at(0), face: way },
    him: { name: 'Hellsing', model: preset, at: at(-6.5, 0.2), face: way, hidden: true },
    beast: { model: 'purgatory_brute', at: at(-19, -2.6), face: way, hidden: true, scale: 0.97 },
  }, sequences: [{ id: 'first', steps: [
    // nothing there; and then there is (both of them wait past it, out of sight, so nothing has to load halfway through)
    { do: 'spawn', who: 'him', fx: 'none' },
    { do: 'spawn', who: 'beast', fx: 'none' },
    { do: 'gate', who: 'gate', open: 0.001, through: ['him', 'beast'], dur: 0.02, block: false },
    { do: 'camera', shot: 'fixed', eye: up(9.4, 1.9, 1.7), look: up(0, 0, 1.8), to: { eye: up(7.6, 1.3, 1.7), look: up(0, 0, 1.75) }, dur: 6.6, fov: 48 },
    { do: 'sound', name: 'heartbeat' },
    { do: 'light', dim: 0.32, dur: 1.4 },
    { do: 'wait', secs: 0.9 },
    { do: 'sound', name: 'heartbeat' },
    { do: 'fx', kind: 'glow', at: up(0, 0, 1.5), color: '#ff5a18', size: 0.7, life: 0.5 },
    { do: 'wait', secs: 0.45 },
    { do: 'sound', name: 'shatter' },
    { do: 'sound', name: 'thunder' },
    { do: 'light', flash: 0.3, color: '#ff4a18', dur: 0.4 },
    { do: 'shake', amount: 0.55, dur: 0.8 },
    { do: 'gate', who: 'gate', open: 1, dur: 1.6, block: false },
    { do: 'fx', kind: 'burst', at: up(0.2, 0, 1.5), color: '#ff7a20', size: 1.5, count: 40, life: 0.9 },
    // he comes over the ash, no faster than he has to; and a long way behind him, something turns round
    { do: 'move', who: 'beast', to: at(-6.2, -0.4), dur: 9, block: false },
    { do: 'move', who: 'him', to: at(1.0, 0.1), dur: 5.6, block: false },
    { do: 'wait', secs: 1.7 },
    { do: 'sound', name: 'bell' },
    { do: 'wait', secs: 2 },
    { do: 'camera', shot: 'fixed', eye: up(4.3, -1.7, 1.15), look: up(0.1, 0, 1.6), to: { eye: up(5.6, -2.1, 1.3), look: up(1.2, 0, 1.5) }, dur: 3.5, fov: 54 },
    { do: 'wait', secs: 1.9 },
    { do: 'move', who: 'him', to: at(STEP), dur: 1.5 },
    { do: 'camera', shot: 'close', on: 'him', angle: -26, dist: 2.9 },
    { do: 'say', who: 'him', text: 'Fresh air. I always forget.', dur: 2.2 },
    // and something else has seen the door open
    { do: 'camera', shot: 'fixed', eye: up(7.6, 2.5, 1.7), look: up(0.9, -0.2, 1.4), to: { eye: up(6.9, 2.1, 1.6), look: up(0.8, -0.2, 1.45) }, dur: 5, fov: 52 },
    { do: 'move', who: 'beast', to: at(-0.35, -0.15), dur: 1.9, block: false },
    { do: 'sound', name: 'mine' },
    { do: 'shake', amount: 0.25, dur: 0.3 },
    { do: 'wait', secs: 0.6 },
    { do: 'sound', name: 'mine' },
    { do: 'shake', amount: 0.35, dur: 0.3 },
    { do: 'wait', secs: 0.6 },
    { do: 'sound', name: 'mine' },
    { do: 'shake', amount: 0.45, dur: 0.3 },
    { do: 'wait', secs: 0.6 },
    { do: 'fx', kind: 'burst', at: up(0.3, -0.2, 1.4), color: '#ff7a20', size: 1.3, count: 30, life: 0.8 },
    { do: 'act', who: 'beast', anim: 'raise', dur: 1.5, block: false },
    { do: 'say', who: 'him', text: 'That door is for one.', dur: 1.7 },
    { do: 'move', who: 'beast', to: at(0.7, -0.15), run: true, dur: 0.6, block: false },
    { do: 'act', who: 'beast', anim: 'smash', dur: 1.1, block: false },
    { do: 'wait', secs: 0.1 },
    { do: 'face', who: 'him', to: 'beast', dur: 0.25 },
    { do: 'wait', secs: 0.22 },
    { do: 'act', who: 'him', anim: 'shoot', dur: 0.8, block: false },
    { do: 'wait', secs: 0.14 },
    // both barrels: the first puts it back in the doorway, the second through it (its head is a bell, and it rings)
    { do: 'sound', name: 'gunshot', at: 'him' },
    { do: 'sound', name: 'bell' },
    { do: 'light', flash: 0.3, color: '#ffd9a0', dur: 0.2 },
    { do: 'fx', kind: 'burst', at: up(1.3, -0.1, 1.35), color: '#ffc060', size: 1.2, count: 26, life: 0.35 },
    { do: 'fx', kind: 'hit', at: up(1.15, -0.15, 1.5), dtype: 'fire' },
    { do: 'shake', amount: 0.5, dur: 0.4 },
    { do: 'hit', who: 'beast', react: 'stagger', from: at(4, -0.12), knock: 1.0, crit: true },
    { do: 'camera', shot: 'fixed', eye: up(4.9, -2.7, 1.7), look: up(0.3, 0.1, 1.4), to: { eye: up(4.6, -2.3, 1.65), look: up(0.2, 0.1, 1.4) }, dur: 2.6, fov: 58 },
    { do: 'act', who: 'beast', anim: 'raise', dur: 1.2, block: false },
    { do: 'move', who: 'him', to: at(1.95, 0.15), dur: 0.8 },
    { do: 'act', who: 'him', anim: 'shoot', dur: 0.8, block: false },
    { do: 'wait', secs: 0.14 },
    { do: 'sound', name: 'gunshot', at: 'him' },
    { do: 'sound', name: 'bell' },
    { do: 'light', flash: 0.4, color: '#ffd9a0', dur: 0.2 },
    { do: 'fx', kind: 'burst', at: up(0.7, 0, 1.4), color: '#ffc060', size: 1.7, count: 44, life: 0.45 },
    { do: 'fx', kind: 'hit', at: up(0.3, -0.15, 1.5), dtype: 'fire' },
    { do: 'shake', amount: 0.8, dur: 0.6 },
    { do: 'hit', who: 'beast', react: 'fall', from: at(4, -0.12), knock: 8, crit: true },
    { do: 'wait', secs: 0.9 },
    // and it is shut
    { do: 'camera', shot: 'fixed', eye: up(7.2, 1.9, 1.75), look: up(0.7, 0.1, 1.65), to: { eye: up(6.6, 1.7, 1.7), look: up(0.8, 0.1, 1.6) }, dur: 3, fov: 50 },
    { do: 'wait', secs: 0.5 },
    { do: 'gate', who: 'gate', open: 0, dur: 0.6 },
    { do: 'sound', name: 'slam' },
    { do: 'fx', kind: 'burst', at: up(0, 0, 1.5), color: '#e0420c', size: 1.8, count: 60, life: 1.1 },
    { do: 'fx', kind: 'ring', at: up(0, 0, 0.1), color: '#ff5a18', size: 1.7, life: 0.6 },
    { do: 'shake', amount: 0.6, dur: 0.5 },
    { do: 'light', dim: 0, dur: 1.6 },
    { do: 'wait', secs: 1.2 },
    { do: 'move', who: 'him', to: [0, 0], dur: 0.8 },
    { do: 'camera', shot: 'close', on: 'him', angle: 26, dist: 2.8 },
    { do: 'say', who: 'him', text: 'Good girl, Betsy.', dur: 1.8 },
    { do: 'face', who: 'him', to: toYou, dur: 0.4 },
    { do: 'camera', shot: 'close', on: 'him', angle: 14, dist: 2.7 },
    { do: 'say', who: 'him', text: 'Not you. You can put your hands down. You\'ve been very quiet, and I appreciate that.', dur: 3.4 },
  ] }] }, { origin: { x: pos.x, z: pos.z, ...(pos.y != null ? { y: pos.y } : {}) } });
}

// Where the scene can be played: the gate STEP metres from him, open to the sky, on ground about as high as his, with
// nothing in the way of what comes out of it, of whoever is watching or of the cameras (LENS: where they stand, along the
// way out and across it). As near to where he is as it can be, and the gate as nearly behind him, seen from you, as it can
// be. { x, y, z, yaw (towards you), way (out of the gate) }, or null: nowhere here.
const STAND = [[-2.8, 0], [-2.8, 1.4], [-2.8, -1.4], [-2.8, 2], [-2.8, -2], [-1.2, 0], [-1.2, 1.2], [-1.2, -1.2], [1.4, 0], [1.4, 1.4], [1.4, -1.4], [3, 0], [3, 1.6], [3, -1.6], [5, 1.4]];
const LENS = [[9.4, 1.9], [7.6, 2.5], [7.2, 1.9], [4.3, -1.7], [5.6, -2.1], [4.9, -2.7]].map(([l, w]) => [l - STEP, w]);
const SEEN = [[-STEP, 1.1], [-STEP, -1.1], [0, 0]]; // what each of them must be able to see
// (how far off, step by step, it looks for room)
const around = (radii) => [[0, 0], ...radii.flatMap((r) => [0, 45, 90, 135, 180, 225, 270, 315].map((a) => [r * Math.sin(a * Math.PI / 180), r * Math.cos(a * Math.PI / 180)]))];
const NEAR = around([2, 4]), WIDE = around([2, 4, 6, 8]);
// (R: another scene's room, measured the same way: cine/scenes/sorcerers.js)
export function gateWay(world, f, p, R = { stand: STAND, lens: LENS, seen: SEEN }, carts = null) {
  const cart = (x, z) => { const i = Math.floor(x) - carts.ox, k = Math.floor(z) - carts.oz; return i >= 0 && k >= 0 && i < carts.w && k < carts.h && carts.blocked[k * carts.w + i]; };
  const solid = (x, y, z) => !!BLOCKS[world.getBlock(Math.floor(x), Math.floor(y), Math.floor(z))]?.solid;
  const clear = (x, z, y0, step) => {
    if (carts && cart(x, z)) return false;
    const y = world.surfaceY(Math.floor(x), Math.floor(z), y0, 2, 3);
    if (y == null || Math.abs(y - y0) > step) return false;
    for (let k = 1; k < 4; k++) if (solid(x, Math.floor(y) + k, z)) return false;
    return true;
  };
  const sees = (ax, ay, az, bx, by, bz) => { const x = bx - ax, y = by - ay, z = bz - az, d = Math.hypot(x, y, z); if (carts) for (let k = 0; k <= d; k += 0.4) if (cart(ax + x * k / d, az + z * k / d)) return false; return !solid(ax, ay, az) && !world.raycast(ax, ay, az, x / d, y / d, z / d, d, (b) => BLOCKS[b]?.solid); };
  // (level ground first; failing that, a step up or down; failing that, and with you quite close already, wherever the gate itself fits, whatever the cameras see)
  const close = Math.hypot(p.x - f.x, p.z - f.z) < 6.5;
  for (const [step, lens] of close ? [[0.6, true], [1.1, true], [1.1, false]] : [[0.6, true], [1.1, true]]) for (const [dx, dz] of R.wide ? WIDE : NEAR) {
    const x = f.x + dx, z = f.z + dz, y = dx || dz ? world.surfaceY(Math.floor(x), Math.floor(z), f.y, 2, 3) : f.y, off = Math.hypot(p.x - x, p.z - z);
    if (y == null || Math.abs(y - f.y) > 1.1 || ((dx || dz) && (off < 3 || off > 14 || !sees(p.x, p.y + 1.5, p.z, x, y + 1.4, z)))) continue;
    const yaw = Math.atan2(p.x - x, p.z - z) * 180 / Math.PI;
    for (const turn of [0, 22, -22, 45, -45, 70, -70]) {
      const a = (yaw + turn) * Math.PI / 180, s = Math.sin(a), c = Math.cos(a), at = (l, w) => [x + s * l + c * w, z + c * l - s * w];
      if (!R.stand.every(([l, w]) => clear(...at(l, w), y, step))) continue;
      if (lens && !R.lens.every(([l, w]) => { const [ex, ez] = at(l, w); return R.seen.every(([gl, gw]) => { const [gx, gz] = at(gl, gw); return sees(ex, y + 1.7, ez, gx, y + 1.6, gz); }); })) continue;
      return { x, y, z, yaw, way: yaw + turn };
    }
  }
  return null;
}
// The coaches and wagons that stand about near f, which are not blocks: the cells they take up (game.js coachOnRoad)
export function cartsNear(g, f) {
  const n = 44, G = { w: n, h: n, ox: Math.floor(f.x) - n / 2, oz: Math.floor(f.z) - n / 2, blocked: new Uint8Array(n * n), blockH: new Float32Array(n * n), height: new Float32Array(n * n) };
  let any = false;
  for (const e of g.entities.list || []) if (e.blockGrid && !e.dead && Math.hypot(e.body.pos.x - f.x, e.body.pos.z - f.z) < 24) { e.blockGrid(G); any = true; }
  return any ? G : null;
}
// The place of a scene as another player's game sent it: five numbers, near f, or nothing
export const sharedSpot = (s, f) => (s && ['x', 'y', 'z', 'yaw', 'way'].every((k) => Number.isFinite(s[k])) && Math.hypot(s.x - f.x, s.z - f.z) < 16 && Math.abs(s.y - f.y) < 4 ? s : null);
// in the borderlands, or in one of the cities his work takes him to
const outside = (g) => !g.tomb && (!g.city || !!CITY_SPOTS[g.city.region]);
export function meetHellsing(g, invited = false) {
  const e = g.entities.npc.get('hellsing'), n = g.S.npcs.hellsing;
  if (e) e.unseen = !g.S.player.metHellsing && !!n?.traveler;
  if (g.S.player.metHellsing || g.cinema || !outside(g) || g.mode !== 'explore' || g.ui.modalOpen()) return;
  if (!e?.model || !n?.alive || !n.traveler || n.lies || e.talking || e.sceneHidden) return;
  const p = g.player.body.pos, f = e.body.pos, x = p.x - f.x, y = p.y - f.y, z = p.z - f.z, d = Math.hypot(x, y, z);
  if (d > 13 || d < 0.1 || Math.abs(y) > 3 || (!invited && performance.now() < (e.gateAt || 0))) return;
  if (d > 1.5 && g.world.raycast(f.x, f.y + 1.4, f.z, x / d, y / d, z / d, d, (b) => BLOCKS[b]?.solid)) return;
  const room = sharedSpot(invited?.spot, f) || gateWay(g.world, f, p, undefined, cartsNear(g, f));
  if (!room && d > 5 && !invited) { e.gateAt = performance.now() + 400; return; } // (no room for it here: a few steps on there will be)
  if (!invited && g.coop?.online) return g.coop.hunterIntro.request(room);
  const spot = room || { x: f.x, y: f.y, z: f.z, yaw: Math.atan2(x, z) * 180 / Math.PI }, scene = roadside(spot, spot.yaw, invited?.preset || n.preset, spot.way ?? spot.yaw);
  e.talking = e.sceneHidden = true;
  e.model.visible = false;
  const P = g.playCinema(scene, { eventId: 'roadside', onEnd: ({ skipped }) => {
    g.S.player.metHellsing = true; mineOf(g.S);
    e.talking = e.sceneHidden = e.unseen = false;
    e.body.pos.x = spot.x; e.body.pos.y = spot.y; e.body.pos.z = spot.z; e.yaw = spot.yaw * Math.PI / 180; // (where the scene left him)
    if (e.model) e.model.visible = true;
    if (skipped && P.tempestId && !P.tempestRemote && g.coop?.online) g.coop.hunterIntro.command(P.tempestId, true);
  } });
  if (invited) {
    P.tempestId = invited.id;
    if (invited.time > 0.05) P.seek(invited.time);
    P.onAdvance = (time) => g.coop.hunterIntro.command(invited.id, false, time);
  }
}
