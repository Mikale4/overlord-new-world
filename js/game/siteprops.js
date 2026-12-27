// What some of the level 90 guardians have about them at their reliquaries (data/legends.js RELIC_SITES), because they
// talk about it: the Doorkeeper's door, one of Mother Ninepins' balls, and the hats of everyone who came for the Hart
// Royal. Only to look at: nothing is solid, and in a fight they are put away, since the fight draws its own (rpg/gunrules.js).
import { RELIC_SITES, relicSpots } from '../data/legends.js';
import { presetModel, disposeModel } from '../render/models.js';

// back: how far behind the guardian it stands (toward the chest), side: how far to one side, in a gap between the stones
// where the guards do not hide it; turn: how far it is turned in toward whoever comes up
export const SITE_PROPS = [
  { kind: 'shotgun', model: 'prop_door', back: 0.8, side: 4.2, turn: -0.35 },
  { kind: 'hand_cannon', model: 'prop_bowl', back: 0.6, side: 4.3 },
  { kind: 'rifle', model: 'prop_hats', back: -0.6, side: 5.6, turn: -0.3 },
];
const NEAR = 90, FAR = 110;
const SHOWN = new Set(['explore', 'dialogue', 'menu', 'scene', 'dead', 'down']);

export function propSpot(P) {
  const s = RELIC_SITES.find((q) => q.kind === P.kind); if (!s) return null;
  const { anchor } = relicSpots(s), d = Math.hypot(512 - s.x, 512 - s.z) || 1, ux = (512 - s.x) / d, uz = (512 - s.z) / d;
  return { x: anchor.x + 0.5 - ux * P.back + uz * P.side, z: anchor.z + 0.5 - uz * P.back - ux * P.side, yaw: Math.atan2(ux, uz) + (P.turn || 0), face: Math.atan2(ux, uz) };
}

export class SiteProps {
  constructor(g) { this.g = g; this.up = new Map(); this.t = 0; }
  clear() { for (const m of this.up.values()) { m.parent?.remove(m); disposeModel(m); } this.up.clear(); }
  update(dt) {
    const g = this.g, on = !!g.S && !g.tomb && !g.city && !g.loading && g.world && SHOWN.has(g.mode) && g.mapKey?.() === 'world';
    if (!on) { if (this.up.size) this.clear(); this.t = 0; return; }
    if ((this.t -= dt) > 0) return;
    this.t = 0.5;
    const eye = g.r.camera.position;
    for (const P of SITE_PROPS) {
      const q = propSpot(P); if (!q) continue;
      const far = Math.hypot(q.x - eye.x, q.z - eye.z), m = this.up.get(P.kind);
      if (m && far > FAR) { m.parent?.remove(m); disposeModel(m); this.up.delete(P.kind); continue; }
      if (m || far > NEAR) continue;
      const M = presetModel(P.model); M.position.set(q.x, g.world.surfaceY(q.x, q.z), q.z); M.rotation.y = q.yaw;
      g.r.scene.add(M); this.up.set(P.kind, M);
    }
  }
}
