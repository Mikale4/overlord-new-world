// The first sight of Hellsing (#429; this game's own invention): something follows him along the road, and he lets it.
// Seen once by each player, the first time they come within ten paces of him out in the borderlands.
import { compileScene } from '../compile.js';
import { BLOCKS } from '../../data/blocks.js';
import { mineOf } from '../../game/hunter.js';

export function roadside(pos, yaw, preset = 'hellsing') {
  return compileScene({ id: 'roadside', title: 'The man in the black hat', actors: {
    him: { name: 'Hellsing', model: preset, at: [0, 0], face: yaw },
    one: { model: 'ghoul', at: [0.6, 6.5], face: 'him' },
    two: { model: 'ghoul', at: [-1.6, 8], face: 'him' },
  }, sequences: [{ id: 'first', steps: [
    { do: 'camera', shot: 'orbit', on: 'him', height: 1.7, dist: 4.6, angle: 200, speed: 5 },
    { do: 'move', who: 'one', to: [0.3, 3.4], dur: 1.5, block: false },
    { do: 'move', who: 'two', to: [-1.2, 5.2], dur: 1.7, block: false },
    { do: 'say', who: 'him', text: 'You\'ve been behind me since the bridge. You breathe through your mouth.', dur: 3 },
    { do: 'camera', shot: 'orbit', on: 'him', height: 1.9, dist: 5.4, angle: 60, speed: 4 },
    { do: 'face', who: 'him', to: 'one' },
    { do: 'wait', dur: 0.35 },
    { do: 'act', who: 'him', anim: 'shoot', dur: 0.7, block: false },
    { do: 'sound', name: 'gunshot', at: 'him' },
    { do: 'fx', kind: 'burst', from: 'him', at: 'one', color: '#ffb060', size: 1.2, count: 22, life: 0.6 },
    { do: 'shake', amount: 0.25, dur: 0.3 },
    { do: 'die', who: 'one' },
    { do: 'move', who: 'two', to: [-0.6, 1.8], run: true, dur: 0.6 },
    { do: 'act', who: 'him', anim: 'shoot', dur: 0.7, block: false },
    { do: 'sound', name: 'gunshot', at: 'him' },
    { do: 'fx', kind: 'burst', at: 'two', color: '#ffb060', size: 1.4, count: 26, life: 0.6 },
    { do: 'shake', amount: 0.3, dur: 0.3 },
    { do: 'die', who: 'two', fx: 'burst' },
    { do: 'camera', shot: 'close', on: 'him' },
    { do: 'say', who: 'him', text: 'Good girl, Betsy.', dur: 1.8 },
    { do: 'face', who: 'him', to: [Math.sin(yaw * Math.PI / 180) * 4, Math.cos(yaw * Math.PI / 180) * 4] },
    { do: 'say', who: 'him', text: 'Not you. You can put your hands down. You\'ve been very quiet, and I appreciate that.', dur: 3.4 },
  ] }] }, { origin: { x: pos.x, z: pos.z } });
}
export function meetHellsing(g, invited = false) {
  if (g.S.player.metHellsing || g.cinema || g.city || g.tomb || g.mode !== 'explore' || g.ui.modalOpen()) return;
  const e = g.entities.npc.get('hellsing'), n = g.S.npcs.hellsing;
  if (!e?.model?.visible || !n?.alive || !n.traveler || n.lies || e.talking) return;
  const p = g.player.body.pos, f = e.body.pos, x = p.x - f.x, y = p.y - f.y, z = p.z - f.z, d = Math.hypot(x, y, z);
  if (d > 10 || d < 0.1 || Math.abs(y) > 3 || (!invited && d > 2 && x * Math.sin(g.camera.yaw) + z * Math.cos(g.camera.yaw) < 0.55 * d)) return;
  if (g.world.raycast(f.x, f.y + 0.6, f.z, x / d, y / d, z / d, d, (b) => BLOCKS[b]?.solid)) return;
  if (!invited && g.coop?.online) return g.coop.hunterIntro.request();
  const scene = roadside(f, Math.atan2(x, z) * 180 / Math.PI, invited?.preset || n.preset);
  e.talking = e.sceneHidden = true;
  e.model.visible = false;
  const P = g.playCinema(scene, { eventId: 'roadside', onEnd: ({ skipped }) => {
    g.S.player.metHellsing = true; mineOf(g.S);
    e.talking = e.sceneHidden = false;
    if (e.model) e.model.visible = true;
    if (skipped && P.tempestId && !P.tempestRemote && g.coop?.online) g.coop.hunterIntro.command(P.tempestId, true);
  } });
  if (invited) {
    P.tempestId = invited.id;
    if (invited.time > 0.05) P.seek(invited.time);
    P.onAdvance = (time) => g.coop.hunterIntro.command(invited.id, false, time);
  }
}
