// The looks on a face (#485, the owner of the domain clash's close-ups: "they should get varying face expressions based on
// whats happening during any stage of the clash"). Four people have them: Gojo and Sukuna (sorcererHeads.js MOODS), Hellsing
// (hellsing.js) and Trap Trick (traptrick.js, her own faces from her own game). For anyone else nothing happens.
//   setMood(model, name, { bare })   calm, smirk, grin, focus, grit, shout, shock, hurt, talk, snarl, wild; bare: Gojo's blindfold off
import * as THREE from '../../vendor/three/three.module.min.js';
import { VX } from './vox.js';

const { LOOK } = VX, up = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055), down = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const rgb = (c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];

// The same geometry with some of its cells painted another colour, each kept in the shade it was in (models.js Grid)
export function repaint(base, paint) {
  const g = new THREE.BufferGeometry(), col = base.attributes.color.array.slice();
  g.setAttribute('position', base.attributes.position); g.setAttribute('normal', base.attributes.normal); g.setIndex(base.index);
  for (const [from, n, x, y, bare, was] of base.userData.paint || []) {
    const c = paint(x, y) ?? bare; if (c === was) continue;
    const a = rgb(was), b = rgb(c), k = a.indexOf(Math.max(...a));
    for (let i = from; i < from + n; i++) {
      const v = col[i * 3 + k], sh = LOOK.vivid ? up(v) / (a[k] || 1) : v / (down(a[k]) || 1);
      for (let j = 0; j < 3; j++) col[i * 3 + j] = LOOK.vivid ? down(b[j] * sh) : down(b[j]) * sh;
    }
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.boundingSphere = base.boundingSphere; g.boundingBox = base.boundingBox;
  return g;
}

const HERS = { calm: 'smile', smirk: 'smug', grin: 'happy', focus: 'pout', grit: 'grit', shout: 'shout', shock: 'surprised', hurt: 'hurt', talk: 'surprised', snarl: 'shout', wild: 'wild' };
export function setMood(model, name, o = {}) {
  const R = model?.userData.rig; if (!R) return;
  const key = name + (o.bare ? '*' : ''); if (R.moodNow === key) return;
  R.moodNow = key;
  if (R.tt) R.tt.mood = name === null ? null : HERS[name] || 'smile'; else if (R.mood) R.mood(name || (R.eclipse ? null : 'calm'), !!o.bare); // (null: as they always are)
}
