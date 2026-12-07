// The frame rate on screen (Settings > Show frame rate), at the top in the middle, over everything, every half second:
// frames a second, how long the game's own work took a frame on average (the rest of a slow frame is the graphics
// chip's), the slowest frame in that half second (a stutter), and the graphics setting and render scale in use.
import { graphicsOf, renderScale } from '../render/quality.js';

export class FpsMeter {
  constructor(settings) { this.settings = settings; this.el = null; this.t0 = 0; }
  // ts: the frame's time from requestAnimationFrame; work: milliseconds the game's update took this frame
  frame(ts, work) {
    if (!this.settings().showFps) {
      if (this.el) this.el.hidden = true;
      this.t0 = 0;
      return null;
    }
    if (!this.el && typeof document !== 'undefined') {
      this.el = document.createElement('div');
      this.el.className = 'fpsmeter';
      this.el.setAttribute('aria-hidden', 'true');
      document.body.appendChild(this.el);
    }
    if (this.el) this.el.hidden = false;
    if (!this.t0) { this.t0 = this.prev = ts; this.n = 0; this.work = 0; this.worst = 0; return null; }
    this.n++; this.work += work; this.worst = Math.max(this.worst, ts - this.prev); this.prev = ts;
    const span = ts - this.t0;
    if (span < 500) return null;
    const s = this.settings(), r = {
      fps: Math.round((this.n * 1000) / span), work: Math.round(this.work / this.n), worst: Math.round(this.worst),
      gfx: graphicsOf(s) === 'fast' ? 'Fast' : 'Quality', scale: renderScale(s),
    };
    this.t0 = ts; this.n = 0; this.work = 0; this.worst = 0;
    if (this.el) {
      this.el.className = 'fpsmeter ' + (r.fps >= 50 ? 'good' : r.fps >= 30 ? 'fair' : 'poor');
      this.el.innerHTML = `<b>${r.fps} fps</b><span>game ${r.work} ms</span><span>max ${r.worst} ms</span><span>${r.gfx} ${r.scale}×</span>`;
    }
    return r;
  }
}
