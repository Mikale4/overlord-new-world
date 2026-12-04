// Eclair Ecleir Eicler, head of the Tomb's cleaning (data/ninth_folk.js): the story makes him a penguin who is carried
// about by a manservant. This is this game's own drawing of him: a small penguin, black back and white front, an
// orange beak and feet, a gold bow tie, held up in front of his bearer's chest (game/ninth.js puts him there).
// Built from 2.5 cm voxels, facing +z, the origin under his feet.
import * as THREE from '../../../vendor/three/three.module.min.js';
import { VX } from './vox.js';

const S = 0.025;
const H = VX.hash3;
const BLACK = 0x1c1e26, SHEEN = 0x2c3040, WHITE = 0xf2f0ea, ORANGE = 0xe8862a, GOLD = 0xc9a227, EYE = 0x0c0c10;

export function penguinModel() {
  const M = new VX.Model(S);
  const g = M.part('body', null, [0, 0, 0]);
  // the body: an egg, black over the back and sides, white down the front
  g.ell(0, 10, 0, 7, 10.5, 6, (x, y, z) => (z > 1.5 && Math.abs(x) < 5.2 - Math.max(0, y - 14) * 0.5 ? WHITE : H(x, y, z) < 0.2 ? SHEEN : BLACK));
  // the head, and a white patch round each eye
  g.ell(0, 22, 0.6, 5, 4.8, 4.8, (x, y, z) => (H(x, y, z) < 0.15 ? SHEEN : BLACK));
  for (const s of [1, -1]) { g.ell(s * 2.4, 23, 4, 1.4, 1.4, 0.8, WHITE); g.set(s * 2, 23, 5, EYE); }
  // the beak, and the feet
  g.box(-1, 21, 5, 1, 22, 7, ORANGE); g.box(0, 21, 8, 0, 21, 8, ORANGE);
  for (const s of [1, -1]) g.box(s * 2 - 1, 0, 2, s * 2 + 1, 0, 5, ORANGE);
  // flippers, held close
  for (const s of [1, -1]) g.box(s * 7, 6, -2, s * 7, 14, 2, BLACK);
  // the bow tie at his throat
  g.box(-2, 17, 6, 2, 18, 6, GOLD); g.box(-3, 16, 6, -3, 19, 6, GOLD); g.box(3, 16, 6, 3, 19, 6, GOLD); g.set(0, 17, 7, 0x8a6a10);
  const rig = M.build({});
  const root = new THREE.Group();
  root.add(rig.root);
  root.userData = { height: 0.7 };
  return root;
}
