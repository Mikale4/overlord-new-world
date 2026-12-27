// The floating previews of far-off lands in the game (data/previews.js, drawn by render/previews.js): which of them
// stand on the map you are on, what each says now, and what using the stone under one does. In a fight, a cutscene or
// the Tomb there are none.
import { Previews } from '../render/previews.js';
import { PREVIEWS, previewsOn, previewWords } from '../data/previews.js';
import { graphicsOf } from '../render/quality.js';
import * as CAR from '../rpg/careers.js';
import * as TR from '../rpg/travel.js';
import * as EST from '../rpg/estate.js';
import { BLOCKS, B } from '../data/blocks.js';

const SEE = new Set([B.LEAVES, B.PINE_LEAVES, B.BIRCH_LEAVES, B.LOG, B.BIRCH_LOG, B.VIEW_STONE]); // (a tree in the way is no wall)
const SHOWN = new Set(['explore', 'dialogue', 'menu', 'scene', 'dead', 'down', 'title', 'create']);

export class ViewStones {
  constructor(g) { this.g = g; this.view = new Previews(g.r, { fine: () => graphicsOf(g.settings) !== 'fast' }); this.map = null; this.t = 0; this.spots = []; }
  /** The ground a preview stands on. */
  groundOf(V) {
    const W = this.g.world, x = Math.floor(V.x), z = Math.floor(V.z);
    if (V.bare && V.map !== 'world') return 24; // (Trap Trick's ground: world/thistlewick.js TT_Y)
    let y = W.topY(x, z);
    while (y > 1 && (SEE.has(W.getBlock(x, y, z)) || !BLOCKS[W.getBlock(x, y, z)].solid)) y--;
    return y + 1;
  }
  clear(a, b) {
    const d = [b.x - a.x, b.y - a.y, b.z - a.z], n = Math.hypot(...d) || 1;
    return !this.g.world.raycast(a.x, a.y, a.z, d[0] / n, d[1] / n, d[2] / n, Math.max(0.1, n - 1), (q) => BLOCKS[q].opaque && BLOCKS[q].solid && !SEE.has(q));
  }
  words(V) { return previewWords(V, this.g.S, (id) => CAR.regionClosed(this.g.S, id, this.g.S.t)); }
  update(dt) {
    const g = this.g, map = g.S && !g.tomb && SHOWN.has(g.mode) && g.world && !g.loading ? g.mapKey() : null;
    if (map !== this.map) { this.view.clear(); this.map = map; this.t = 0; this.spots = []; }
    if (!map) return;
    const eye = g.r.camera.position;
    if ((this.t -= dt) <= 0) { // which stand near enough, and what they say: once a second
      this.t = 1;
      this.spots = previewsOn(map).filter((V) => Math.hypot(V.x - eye.x, V.z - eye.z) < 280).map((V) => { const words = this.words(V); return words && { V, words, y: this.ys?.[V.id] ?? ((this.ys ||= {})[V.id] = this.groundOf(V)) }; }).filter(Boolean);
    }
    this.view.update(dt, { spots: this.spots, eye, day: 1 - (g.r.skyU?.uNight?.value || 0), clear: (a, b) => this.clear(a, b) });
  }
  /** The stone at a block, by the preview it belongs to: its id, or null. */
  at(x, z) { const m = this.g.mapKey(); return previewsOn(m).find((V) => !V.bare && Math.floor(V.x) === x && Math.floor(V.z) === z)?.id || null; }
  /** The stone within a few steps of you: its id, or null. */
  near(p) { const g = this.g; if (g.tomb || !this.spots.length) return null; return this.spots.find(({ V, y }) => !V.bare && Math.hypot(V.x - p.x, V.z - p.z) < 2.8 && Math.abs(y - p.y) < 3)?.V.id || null; }
  label(id) { const V = PREVIEWS[id], W = V && this.words(V); return W ? `View stone: ${W.title}` : 'View stone'; }
  /** What using the stone does: the way to the land it shows. */
  use(id) {
    const g = this.g, S = g.S, V = PREVIEWS[id], W = V && this.words(V), ui = g.ui;
    if (!W) return ui.toast('The stone is dark. There is nothing left to show there.');
    if (V.region) return ui.openTravel(TR.edgeOf(V.region));
    if (id === 'holy_north') return ui.choice('The north of the Holy Kingdom, up the coast road. (two days)', [{ label: 'Set out', fn: () => { const err = g.enterNorth(); if (err) ui.toast(err); } }, { label: 'Not now', fn: () => {} }]);
    if (id === 'land' && S.estate) { const why = g.landTripProblem(); return why ? ui.toast(why) : ui.choice(`${W.title}, out beyond the borderlands. (${EST.travelHours(S)} hours)`, [{ label: 'Set out', fn: () => { const err = g.goToLand(); if (err) ui.toast(err); } }, { label: 'Not now', fn: () => {} }]); }
    if (id === 'land') return ui.message('Land of your own', 'Beyond the borderlands there is country nobody has built on yet. Buy a charter for a piece of it from Panasolei or the clerk in the city hall here, and it is yours: raise a manor, cottages, shops and fields on it, and people come to live there. The road out to it is a few hours.');
  }
}
