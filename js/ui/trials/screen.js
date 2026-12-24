// What every screen of a mentor's test is made from (ui/trials/frame.js).
import { prop } from '../../render/trialprops.js';
import { modelForChar, modelForNPC, lookForChar } from '../../game/entities.js';
import { humanoid } from '../../render/models.js';

// What a screen can count on. set(): the place (TrialStage's options) · dress(): what stands on it · how: what to do, in
// short lines [picture, words] · pads(node): the buttons · fit(): the camera, now and whenever the page changes shape ·
// tick(dt), after(dt): each frame before and after the figures move · on[k](e): what the rules say happened · tap, drag,
// lift: a finger · key(k)
export class Screen {
  constructor(f, rules) { this.f = f; this.g = f.g; this.R = rules; this.id = f.id; this.m = f.m; this.tier = f.tier; this.on = {}; }
  get stage() { return this.f.stage; }
  get fx() { return this.f.stage.vfx; }
  set() { return { field: { x0: -6, x1: 6, z0: -10, z1: 6 } }; }
  dress() {} pads() {} fit() {} tick() {} after() {} tap() {} drag() {} lift() {} key() {} bar() { return null; } ended() {}
  how() { return []; }
  sfx(n, o) { this.g.sfx?.(n, o); }
  tone(o) { const s = this.g.sound; if (s?.ok?.()) try { s.tone({ bus: 'sfx', ...o }); } catch (e) { /* no sound here */ } }
  noise(o) { const s = this.g.sound; if (s?.ok?.()) try { s.noise({ bus: 'sfx', ...o }); } catch (e) { /* no sound here */ } }
  // you, and the mentor, as large as life and no larger than there is room for
  you(over = null, x = 0, z = 0, yaw = Math.PI) { const c = this.g.S.player, m = over ? humanoid({ ...lookForChar(c), sig: null, offSig: null, fx: null, ...over }) : modelForChar(c); return this.stage.actor(this.sized(m), x, z, yaw); }
  mentor(x, z, yaw = 0) { return this.stage.actor(this.sized(modelForNPC(this.f.npc), 2.5), x, z, yaw); }
  sized(m, max = 2.2) { const h = m.userData.height || 1.8; if (h > max) m.scale.setScalar(max / h); return m; }
  put(id, col, x = 0, y = 0, z = 0, yaw = 0, o) { return this.stage.add(prop(id, col, o), x, y, z, yaw); }
}
