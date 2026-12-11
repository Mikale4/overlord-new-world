// The Roblox build's first screen, while the rest of the game's screens are being brought over: the title view of the
// web build (js/game/game.js updateTitle), the camera circling E-Rantel at dusk, drawn by the Roblox renderer.
// title() returns { frame(dt), built() }: frame is called once a frame and returns how many chunks are still to be
// built; built() is how many are.
import { World } from '../../../js/world/world.js';
import { Renderer } from './renderer.js';

export function title(settings = { viewDistance: 3 }, log = () => {}) {
  const world = new World({});
  const r = new Renderer(null, settings);
  const c = { x: 745, z: 700 };
  let a = 0.6, frames = 0, shown = false;
  const frame = (dt) => {
    a += dt * 0.04;
    const cam = r.camera;
    cam.position.set(c.x + Math.sin(a) * 150, 62, c.z + Math.cos(a) * 150);
    cam.lookAt(c.x, 30, c.z);
    r.updateEnv(18.6, { rain: 0, cloud: 0.3, fog: 0.1 }, {});
    r.setCutaway(null);
    const left = r.updateChunks(world, c.x + Math.sin(a) * 60, c.z + Math.cos(a) * 60, 5);
    r.setPlayerLight(cam.position, 0);
    r.update(dt);
    r.render();
    frames++;
    if (!shown && left === 0) { shown = true; log(`the title view is built: ${r.chunks.size} chunks after ${frames} frames`); }
    return left;
  };
  return { frame, built: () => r.chunks.size };
}
