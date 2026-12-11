// The Roblox web engine put together: a page (dom.js) styled (css.js), laid out (layout.js), painted (paint.js) and
// kept on screen as Roblox GUI objects (gui.js, through a bridge: tools/roblox/js/webgui.js and its Luau twin), with
// the player's mouse, touches and keys turned back into the page's events, as a browser does.
//
//   const page = new Page(doc, styler, fonts, bridge, { noCanvas: true });
//   each frame: page.frame(dt)   (input in, then the page drawn again where it changed)
//
// The page is the document's engine (doc.engine): it answers getBoundingClientRect, clientWidth and the rest from a
// layout brought up to date first, elementFromPoint from the last painting, and scrolls.
import { Layout } from './layout.js';
import { Painter } from './paint.js';
import { Gui } from './gui.js';
import { Event, fireChange, clampRange } from './dom.js';

const FOCUSABLE = new Set(['input', 'select', 'textarea', 'button', 'a', 'summary']);
const TAP = 10; // px a finger may move and still tap

export class Page {
  constructor(doc, styler, fonts, bridge, opts) {
    this.doc = doc;
    this.styler = styler;
    this.bridge = bridge;
    this.opts = opts || {};
    this.L = new Layout(doc, styler, fonts);
    // (world: the id of the canvas the 3D world is drawn in, which with noCanvas is the world behind the page)
    this.P = new Painter(this.L, { noCanvas: !!this.opts.noCanvas, canvas: this.opts.canvas, world: () => doc.getElementById(this.opts.world || 'game') });
    this.gui = new Gui(bridge);
    const s = bridge.screen();
    this.w = s[0]; this.h = s[1];
    this.time = 0;
    this.paintedAt = -1; // doc.version of the last painting
    this.paintedSize = '';
    this.mouse = { x: -1, y: -1, down: null, button: -1 };
    this.touches = new Map(); // id -> { id, x, y, x0, y0, target }
    this.drag = null; // a range input being dragged: { el, by: 'mouse' | touch id }
    this.dropdown = null; // an open select's list: { el, x, y, w, rowH, options }
    this.frameMs = 0;
    doc.engine = this;
  }

  // ------------------------------------------------------------------------------------------------- each frame
  frame(dt) {
    this.time += dt || 0;
    this.P.time = this.time;
    for (const ev of this.bridge.poll()) {
      try { this.input(ev); } catch (e) { this.doc.report(e); }
    }
    this.doc.runQueue();
    this.render();
  }
  // brings the screen up to date: lays out and paints when the page changed (or an animation runs), and changes
  // the Roblox objects where the painting differs
  render() {
    const doc = this.doc;
    doc.checkStyles();
    const sz = this.w + 'x' + this.h;
    if (doc.version === this.paintedAt && sz === this.paintedSize && !this.P.animating) return 0;
    this.L.run(this.w, this.h);
    this.P.animating = false;
    const root = this.P.paint();
    if (this.dropdown) this.paintDropdown(root);
    this.paintedAt = doc.version;
    this.paintedSize = sz;
    const ops = this.gui.apply(root);
    this.bridge.flush();
    return ops;
  }

  // ------------------------------------------------------------------------------------------- the document's engine
  ensure() { this.doc.checkStyles(); this.L.run(this.w, this.h); }
  rectOf(el) { this.ensure(); return this.L.rectOf(el); }
  metrics(el) { this.ensure(); return this.L.metrics(el); }
  hitTest(x, y) {
    if (this.paintedAt !== this.doc.version) this.render();
    return this.P.hitTest(x, y);
  }
  // scrolls the boxes that hold el so that it shows (as much as fits), the innermost first
  scrollIntoView(el) {
    this.ensure();
    if (!el._box) return;
    for (let b = el._box.parent; b; b = b.parent) {
      if (!b.scroll || !b.el) continue;
      const r = this.L.rectOf(el), c = this.L.rectOf(b.el);
      const top = c.top + b.bt, bottom = c.top + b.h - b.bb, left = c.left + b.bl, right = c.left + b.w - b.br;
      let dy = 0, dx = 0;
      if (r.top < top) dy = r.top - top; else if (r.bottom > bottom) dy = Math.min(r.bottom - bottom, r.top - top);
      if (r.left < left) dx = r.left - left; else if (r.right > right) dx = Math.min(r.right - right, r.left - left);
      if (dx || dy) { this.doc.scrollTo(b.el, (b.el._scrollLeft || 0) + dx, (b.el._scrollTop || 0) + dy); this.L.run(this.w, this.h); }
    }
  }
  // a canvas's drawing context: 2D drawing is kept as a picture (a list of what was drawn) for the painter's canvas
  // hook; WebGL has no place here (the Roblox renderer draws the world)
  canvasContext(el, kind) {
    if (kind !== '2d') return null;
    if (!el._ctx2d) el._ctx2d = new Canvas2D(el);
    return el._ctx2d;
  }

  // ------------------------------------------------------------------------------------------------------ input
  input(ev) {
    const kind = ev[0];
    if (kind === 'move') this.mouseMove(ev[1], ev[2]);
    else if (kind === 'down') this.mouseDown(ev[1], ev[2], ev[3]);
    else if (kind === 'up') this.mouseUp(ev[1], ev[2], ev[3]);
    else if (kind === 'wheel') {
      const t = this.hitTest(ev[1], ev[2]) || this.doc.body;
      t.dispatchEvent(this.mouseEvent('wheel', ev[1], ev[2], 0, { deltaY: ev[3], deltaX: 0, deltaMode: 0 }));
    } else if (kind === 'touch') this.touch(ev[1], ev[2], ev[3], ev[4]);
    else if (kind === 'key') this.key(ev[1], ev[2], ev[3], ev[4], ev[5], ev[6], ev[7]);
    else if (kind === 'focus') { const el = this.gui.elementOf(ev[1]); if (el) { el._typedFrom = el.value; el.focus(); } }
    else if (kind === 'text') {
      const el = this.gui.elementOf(ev[1]);
      this.gui.heard(ev[1], 'Text', ev[2]);
      if (el && el.value !== ev[2]) { el.value = ev[2]; el.dispatchEvent(new Event('input', { bubbles: true })); }
    } else if (kind === 'blur') {
      const el = this.gui.elementOf(ev[1]);
      if (!el) return;
      if (el._typedFrom !== undefined && el._typedFrom !== el.value) el.dispatchEvent(new Event('change', { bubbles: true }));
      el._typedFrom = undefined;
      if (ev[2]) el.dispatchEvent(this.keyEvent('keydown', 'Enter', 'Enter', false, false, false, false));
      el.blur();
    } else if (kind === 'scroll') {
      const el = this.gui.elementOf(ev[1]);
      this.gui.heard(ev[1], 'CanvasPosition', [ev[2], ev[3]]);
      if (el) this.doc.scrollTo(el, ev[2], ev[3]);
    } else if (kind === 'size') {
      this.w = ev[1]; this.h = ev[2];
      this.styler.setViewport(this.w, this.h);
      if (this.onResize) this.onResize();
      const win = this.doc.window;
      this.doc.queue(() => win.dispatchEvent(new Event('resize')));
    }
  }
  mouseEvent(type, x, y, button, extra) {
    const init = { bubbles: true, cancelable: true, clientX: x, clientY: y, pageX: x, pageY: y, screenX: x, screenY: y, offsetX: x, offsetY: y,
      button, buttons: this.mouse.down ? 1 << (this.mouse.button === 2 ? 1 : this.mouse.button === 1 ? 2 : 0) : 0, pointerId: 1, pointerType: 'mouse',
      isPrimary: true, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, detail: 1, timeStamp: this.time * 1000 };
    if (extra) for (const k of Object.keys(extra)) init[k] = extra[k];
    const e = new Event(type, init);
    e.isTrusted = true;
    return e;
  }
  mouseMove(x, y) {
    this.mouse.x = x; this.mouse.y = y;
    if (this.drag && this.drag.by === 'mouse') this.dragTo(x);
    const t = this.hitTest(x, y) || this.doc.body;
    this.doc.setHover(t);
    t.dispatchEvent(this.mouseEvent('pointermove', x, y, -1));
    t.dispatchEvent(this.mouseEvent('mousemove', x, y, 0));
  }
  mouseDown(x, y, button) {
    this.mouse.x = x; this.mouse.y = y;
    if (this.dropdown) { this.dropdownClick(x, y); this.mouse.down = null; return; }
    const t = this.hitTest(x, y) || this.doc.body;
    this.mouse.down = t; this.mouse.button = button;
    t.dispatchEvent(this.mouseEvent('pointerdown', x, y, button));
    const go = t.dispatchEvent(this.mouseEvent('mousedown', x, y, button));
    if (go && button === 0) this.press(t, x, 'mouse');
  }
  mouseUp(x, y, button) {
    const down = this.mouse.down;
    this.mouse.down = null;
    const t = this.hitTest(x, y) || this.doc.body;
    t.dispatchEvent(this.mouseEvent('pointerup', x, y, button));
    t.dispatchEvent(this.mouseEvent('mouseup', x, y, button));
    if (this.drag && this.drag.by === 'mouse') this.dragEnd();
    if (!down) return;
    const c = common(down, t);
    if (!c) return;
    if (button === 0) this.activate(c, x, y);
    else if (button === 2) c.dispatchEvent(this.mouseEvent('contextmenu', x, y, 2));
  }
  // what a press does before the click: focus moves to what was pressed (or away), a range's knob follows
  press(t, x, by) {
    let f = t;
    while (f && f.nodeType === 1 && !(FOCUSABLE.has(f.tag) || f.hasAttribute('tabindex'))) f = f.parent;
    const active = this.doc.activeElement;
    if (f && f.nodeType === 1) { if (f !== active) f.focus(); } else if (active && active !== this.doc.body && active.blur) active.blur();
    if (t.tag === 'input' && (t.getAttribute('type') || '').toLowerCase() === 'range' && !t.isDisabled()) {
      this.drag = { el: t, by, from: t.value };
      this.dragTo(x);
    }
  }
  // a click: what the element does on one (dom.js's default actions), and a select opens its list
  activate(c, x, y) {
    if (c.isDisabled && c.isDisabled()) return;
    const go = c.dispatchEvent(this.mouseEvent('click', x, y, 0));
    if (!go) return;
    for (let e = c; e && e.nodeType === 1; e = e.parent) {
      if (e.tag === 'select') { this.openDropdown(e); return; }
      if (e.tag === 'button' || e.tag === 'a' || e.tag === 'label' || e.tag === 'input') return;
    }
  }
  dragTo(x) {
    const el = this.drag.el;
    const b = el._box;
    if (!b) return;
    const r = this.L.rectOf(el);
    const x0 = r.left + b.bl + b.pl, w = Math.max(1, r.width - b.bl - b.br - b.pl - b.pr);
    const mn = parseFloat(el.getAttribute('min') ?? '0'), mx = parseFloat(el.getAttribute('max') ?? '100');
    const lo = Number.isFinite(mn) ? mn : 0, hi = Number.isFinite(mx) ? mx : 100;
    const v = clampRange(el, lo + (hi - lo) * Math.max(0, Math.min(1, (x - x0) / w)));
    if (String(v) !== el.value) { el.value = String(v); el.dispatchEvent(new Event('input', { bubbles: true })); }
  }
  dragEnd() {
    const d = this.drag;
    this.drag = null;
    if (d.from !== d.el.value) d.el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  touchList(list) { return list.map((t) => ({ identifier: t.id, clientX: t.x, clientY: t.y, pageX: t.x, pageY: t.y, screenX: t.x, screenY: t.y, target: t.target, radiusX: 10, radiusY: 10, force: 1 })); }
  touchEvent(type, t) {
    const all = [...this.touches.values()];
    const e = new Event(type, { bubbles: true, cancelable: true, touches: this.touchList(all), targetTouches: this.touchList(all.filter((q) => q.target === t.target)),
      changedTouches: this.touchList([t]), shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, timeStamp: this.time * 1000 });
    e.isTrusted = true;
    return e;
  }
  touch(phase, id, x, y) {
    if (phase === 'start') {
      if (this.dropdown) { this.dropdownClick(x, y); return; }
      const target = this.hitTest(x, y) || this.doc.body;
      const t = { id, x, y, x0: x, y0: y, target, moved: false };
      this.touches.set(id, t);
      const ok = target.dispatchEvent(this.touchEvent('touchstart', t));
      target.dispatchEvent(this.mouseEvent('pointerdown', x, y, 0, { pointerId: id + 2, pointerType: 'touch', isPrimary: this.touches.size === 1 }));
      t.cancelled = !ok;
      if (ok) this.press(target, x, id);
      return;
    }
    const t = this.touches.get(id);
    if (!t) return;
    t.x = x; t.y = y;
    if (Math.hypot(x - t.x0, y - t.y0) > TAP) t.moved = true;
    if (phase === 'move') {
      if (this.drag && this.drag.by === id) this.dragTo(x);
      t.target.dispatchEvent(this.touchEvent('touchmove', t));
      t.target.dispatchEvent(this.mouseEvent('pointermove', x, y, -1, { pointerId: id + 2, pointerType: 'touch' }));
      return;
    }
    this.touches.delete(id);
    const ok = t.target.dispatchEvent(this.touchEvent(phase === 'cancel' ? 'touchcancel' : 'touchend', t));
    t.target.dispatchEvent(this.mouseEvent(phase === 'cancel' ? 'pointercancel' : 'pointerup', x, y, 0, { pointerId: id + 2, pointerType: 'touch' }));
    if (this.drag && this.drag.by === id) this.dragEnd();
    // a tap that no one stopped clicks, as a browser does
    if (phase === 'end' && ok && !t.cancelled && !t.moved) {
      const c = common(t.target, this.hitTest(x, y) || this.doc.body);
      if (c) this.activate(c, x, y);
    }
  }
  keyEvent(type, key, code, shift, ctrl, alt, repeat) {
    const e = new Event(type, { bubbles: true, cancelable: true, key, code, shiftKey: !!shift, ctrlKey: !!ctrl, altKey: !!alt, metaKey: false, repeat: !!repeat,
      keyCode: key.length === 1 ? key.toUpperCase().charCodeAt(0) : 0, timeStamp: this.time * 1000 });
    e.isTrusted = true;
    return e;
  }
  key(down, key, code, shift, ctrl, alt, repeat) {
    if (this.dropdown && down) {
      if (key === 'Escape') { this.dropdown = null; this.doc.version++; return; }
    }
    const t = this.doc.activeElement || this.doc.body;
    const go = t.dispatchEvent(this.keyEvent(down ? 'keydown' : 'keyup', key, code, shift, ctrl, alt, repeat));
    if (!go) return;
    // a focused button is pressed by Enter (on the way down) or Space (on the way up)
    const tag = t.tag;
    if ((tag === 'button' || tag === 'summary') && ((down && key === 'Enter') || (!down && key === ' '))) this.activate(t, 0, 0);
  }

  // ------------------------------------------------------------------------------------------ a select's list
  // a browser opens its own list for a select; here it is drawn on top of the page (it is not part of the page)
  openDropdown(el) {
    const r = this.L.rectOf(el);
    const options = el.options || [];
    const rowH = Math.max(20, Math.round((el._cs ? el._cs.fontSize : 13) * 1.6));
    const h = Math.min(this.h - 8, rowH * options.length + 4);
    let y = r.bottom;
    if (y + h > this.h - 4) y = Math.max(4, r.top - h);
    this.dropdown = { el, x: r.left, y, w: Math.max(r.width, 120), h, rowH, options };
    this.doc.version++;
  }
  dropdownClick(x, y) {
    const d = this.dropdown;
    this.dropdown = null;
    this.doc.version++;
    if (x < d.x || x > d.x + d.w || y < d.y || y > d.y + d.h) return;
    const i = Math.floor((y - d.y - 2 + (d.scroll || 0)) / d.rowH);
    if (i < 0 || i >= d.options.length) return;
    const o = d.options[i];
    if (o.disabled || o.hasAttribute('disabled')) return;
    if (d.el.selectedIndex !== i) { d.el.selectedIndex = i; fireChange(d.el); }
  }
  paintDropdown(root) {
    const d = this.dropdown;
    const cs = d.el._cs;
    const font = cs ? [cs.fontFamily, cs.fontWeight, cs.fontStyle] : ['sans-serif', 400, 'normal'];
    const size = cs ? Math.min(100, cs.fontSize) : 13;
    const list = { c: 'ScrollingFrame', k: 'dropdown', p: { Position: [0, d.x, 0, d.y], Size: [0, d.w, 0, d.h], BackgroundColor3: [0.16, 0.15, 0.17], BackgroundTransparency: 0,
      BorderSizePixel: 0, CanvasSize: [0, d.w, 0, d.rowH * d.options.length + 4], ScrollBarThickness: 6, ZIndex: 100000, ScrollingDirection: 'Y', ClipsDescendants: true }, kids: [
      { c: 'UIStroke', k: 'st', p: { Color: [0.5, 0.45, 0.35], Thickness: 1, Transparency: 0, ApplyStrokeMode: 'Border', LineJoinMode: 'Round' }, kids: [] },
    ] };
    const sel = d.el.selectedIndex;
    d.options.forEach((o, i) => {
      list.kids.push({ c: 'TextLabel', k: 'o' + i, p: { Position: [0, 0, 0, 2 + i * d.rowH], Size: [1, 0, 0, d.rowH], BackgroundColor3: [0.25, 0.4, 0.62],
        BackgroundTransparency: i === sel ? 0 : 1, BorderSizePixel: 0, Text: '  ' + o.textContent, FontFace: font, TextSize: size,
        TextColor3: o.disabled ? [0.5, 0.5, 0.5] : [0.92, 0.9, 0.86], TextTransparency: 0, TextXAlignment: 'Left', TextYAlignment: 'Center',
        TextWrapped: false, RichText: false, ZIndex: i + 1 }, kids: [] });
    });
    root.kids.push(list);
  }
}

// the nearest element holding both a and b (where a press and its release meet, which a click goes to)
function common(a, b) {
  const up = new Set();
  for (let n = a; n; n = n.parent) up.add(n);
  for (let n = b; n; n = n.parent) if (up.has(n) && n.nodeType === 1) return n;
  return null;
}

// A 2D canvas's context: what is drawn is kept (a list of the shapes since the last clear) for the painter to show;
// text is measured with a share of the font size.
export class Canvas2D {
  constructor(el) {
    this.canvas = el;
    this.fillStyle = '#000'; this.strokeStyle = '#000'; this.lineWidth = 1; this.font = '10px sans-serif';
    this.globalAlpha = 1; this.textAlign = 'start'; this.textBaseline = 'alphabetic'; this.lineCap = 'butt'; this.lineJoin = 'miter';
    this.imageSmoothingEnabled = true; this.globalCompositeOperation = 'source-over'; this.shadowBlur = 0; this.shadowColor = 'transparent';
    this.ops = [];
    this.path = [];
    this.stack = [];
    this.m = [1, 0, 0, 1, 0, 0];
    el._picture = this.ops;
  }
  mark() { this.canvas.doc.version++; }
  save() { this.stack.push({ fillStyle: this.fillStyle, strokeStyle: this.strokeStyle, lineWidth: this.lineWidth, font: this.font, globalAlpha: this.globalAlpha, m: this.m.slice() }); }
  restore() { const s = this.stack.pop(); if (s) { Object.assign(this, s); } }
  setTransform(a, b, c, d, e, f) { this.m = typeof a === 'object' && a ? [a.a, a.b, a.c, a.d, a.e, a.f] : [a, b, c, d, e, f]; }
  resetTransform() { this.m = [1, 0, 0, 1, 0, 0]; }
  transform(a, b, c, d, e, f) { const m = this.m; this.m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; }
  translate(x, y) { this.transform(1, 0, 0, 1, x, y); }
  scale(x, y) { this.transform(x, 0, 0, y, 0, 0); }
  rotate(r) { const c = Math.cos(r), s = Math.sin(r); this.transform(c, s, -s, c, 0, 0); }
  pt(x, y) { const m = this.m; return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  clearRect(x, y, w, h) {
    const p = this.pt(x, y);
    if (p[0] <= 0 && p[1] <= 0 && w >= (this.canvas.width || 0) && h >= (this.canvas.height || 0)) this.ops.length = 0;
    else this.ops.push({ op: 'clear', x: p[0], y: p[1], w, h });
    this.mark();
  }
  fillRect(x, y, w, h) { const p = this.pt(x, y); this.ops.push({ op: 'rect', x: p[0], y: p[1], w: w * this.m[0], h: h * this.m[3], fill: this.fillStyle, a: this.globalAlpha }); this.mark(); }
  strokeRect(x, y, w, h) { const p = this.pt(x, y); this.ops.push({ op: 'rect', x: p[0], y: p[1], w: w * this.m[0], h: h * this.m[3], stroke: this.strokeStyle, lw: this.lineWidth, a: this.globalAlpha }); this.mark(); }
  beginPath() { this.path = []; }
  closePath() { if (this.path.length) this.path.push({ t: 'Z' }); }
  moveTo(x, y) { this.path.push({ t: 'M', p: this.pt(x, y) }); }
  lineTo(x, y) { this.path.push({ t: 'L', p: this.pt(x, y) }); }
  rect(x, y, w, h) { this.moveTo(x, y); this.lineTo(x + w, y); this.lineTo(x + w, y + h); this.lineTo(x, y + h); this.closePath(); }
  arc(x, y, r, a0, a1, ccw) {
    const steps = Math.max(6, Math.min(32, Math.ceil(Math.abs(a1 - a0) / (Math.PI / 8))));
    let span = a1 - a0;
    if (ccw && span > 0) span -= Math.PI * 2;
    if (!ccw && span < 0) span += Math.PI * 2;
    for (let i = 0; i <= steps; i++) { const a = a0 + span * i / steps; const p = this.pt(x + Math.cos(a) * r, y + Math.sin(a) * r); this.path.push({ t: i === 0 && !this.path.length ? 'M' : 'L', p }); }
    this.path.push({ t: 'arc', c: this.pt(x, y), r: r * Math.hypot(this.m[0], this.m[1]) });
  }
  ellipse(x, y, rx, ry, rot, a0, a1, ccw) { this.arc(x, y, Math.max(rx, ry), a0, a1, ccw); }
  quadraticCurveTo(cx, cy, x, y) { this.lineTo(x, y); }
  bezierCurveTo(c1x, c1y, c2x, c2y, x, y) { this.lineTo(x, y); }
  fill() { this.ops.push({ op: 'path', path: this.path.slice(), fill: this.fillStyle, a: this.globalAlpha }); this.mark(); }
  stroke() { this.ops.push({ op: 'path', path: this.path.slice(), stroke: this.strokeStyle, lw: this.lineWidth, a: this.globalAlpha }); this.mark(); }
  clip() {}
  fillText(s, x, y) { const p = this.pt(x, y); this.ops.push({ op: 'text', s: String(s), x: p[0], y: p[1], fill: this.fillStyle, font: this.font, align: this.textAlign, base: this.textBaseline, a: this.globalAlpha }); this.mark(); }
  strokeText() {}
  measureText(s) { const m = /(\d+(?:\.\d+)?)px/.exec(this.font); const z = m ? parseFloat(m[1]) : 10; return { width: String(s).length * z * 0.55, actualBoundingBoxAscent: z * 0.75, actualBoundingBoxDescent: z * 0.2 }; }
  drawImage() {}
  createLinearGradient() { const g = { stops: [], addColorStop(t, c) { g.stops.push([t, c]); } }; return g; }
  createRadialGradient() { return this.createLinearGradient(); }
  createPattern() { return null; }
  getImageData(x, y, w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; }
  putImageData() {}
  createImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; }
  setLineDash() {}
}
