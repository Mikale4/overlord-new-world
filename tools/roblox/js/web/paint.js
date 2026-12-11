// The Roblox web engine's painter: turns the laid-out page (layout.js) into a tree of Roblox GUI objects, described as
// plain data so the same code runs under Node (for tests and pictures) and translated to Luau (where gui.js builds the
// real Instances from it).
//
// A node: { c: class name, k: key (stable from paint to paint, so the Instances are kept), p: { property: value },
// kids: [nodes] }. Values are plain: a UDim2 is [xs, xo, ys, yo], a Color3 [r, g, b] (0-1), a Vector2 [x, y], an enum
// its item's name, a ColorSequence [[t, r, g, b]...], a NumberSequence [[t, v]...], a UDim [scale, offset], a font
// [css family list, weight, 'normal'|'italic'] (the Roblox side picks the face).
//
// How CSS maps onto Roblox's GUI:
// - a box's background is a Frame (its gradients are Frames with a UIGradient over white), its corners a UICorner;
//   a border of one width and colour all round is a UIStroke outside the padding box, other borders are thin Frames;
// - text is one TextLabel per piece of a line (the layout has already broken the lines), so Roblox wraps nothing;
// - a box that scrolls is a ScrollingFrame (Roblox scrolls it by touch, wheel and drag; the page reads the position
//   back), a box that clips its overflow a Frame that clips descendants, a transformed box a Frame that is moved,
//   turned (Rotation) and scaled (UIScale) with its contents;
// - opacity multiplies into every colour's transparency below it;
// - stacking: the objects in each container are given ZIndex in CSS painting order (stacking contexts by z-index,
//   then positioned boxes after the flow).
// - form fields: a text input is a TextBox, the rest are drawn as Chromium draws them (dark theme).
// - icons (inline SVG) are drawn from straight Frames (svg.js).
import { used } from './css.js';
import { shapesOf } from './svg.js';

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const rgb = (c) => [c.r / 255, c.g / 255, c.b / 255];
const ud = (x, y) => [0, x, 0, y];

export class Painter {
  constructor(layout, opts) {
    this.L = layout;
    this.opts = opts || {};
    this.seq = 0;
    this.hits = []; // [{ el, x0, y0, x1, y1, clip }] in painting order, for hit testing
    this.svgCache = new Map();
    this.time = 0; // seconds, for animations
  }

  // ---------------------------------------------------------------------------------------------- the whole page
  paint() {
    const L = this.L;
    this.hits = [];
    this.shift = [0, 0];
    this.seq = 0;
    this.run = (this.run || 0) + 1;
    const root = { c: 'Frame', k: 'page', p: { Position: ud(0, 0), Size: ud(L.vw, L.vh), BackgroundTransparency: 1, BorderSizePixel: 0 }, kids: [], ox: 0, oy: 0 };
    this.pageColor(root);
    if (L.root) this.paintContext(L.root, root, [], 1, undefined);
    // fixed boxes under the root (placed by the viewport) are painted in the root's stacking context too (paintContext
    // follows the box tree, and they are in it)
    finish(root);
    return root;
  }
  // the canvas colour: the root's background, or else the body's (CSS propagates it to the whole viewport)
  pageColor(root) {
    const L = this.L;
    let box = L.root;
    let src = box && box.cs;
    const transparent = (cs) => !cs || (cs.backgroundColor.a === 0 && (cs.backgroundImage === 'none' || !cs.backgroundImage.some((x) => x !== 'none')));
    if (transparent(src)) { box = L.root && L.root.kids.find((k) => k.el && k.el.tag === 'body'); src = box ? box.cs : undefined; }
    // the box whose background became the canvas's paints none of its own (drawRect)
    this.canvasBox = transparent(src) ? undefined : box;
    // with the 3D world behind the page (noCanvas), the world's canvas fills the screen above its ancestors'
    // backgrounds, as in a browser: those are not painted (they would hide the world)
    this.underWorld = new Set();
    const world = this.opts.noCanvas && this.opts.world ? this.opts.world() : null;
    for (let e = world && world.parent; e; e = e.parent) this.underWorld.add(e);
    if (!src || src.backgroundColor.a === 0) return;
    if (this.opts.noCanvas) return;
    root.p.BackgroundColor3 = rgb(src.backgroundColor);
    root.p.BackgroundTransparency = 1 - src.backgroundColor.a;
  }

  // the page position of a box's border box (no scrolling, no transforms)
  pos(b) {
    if (b._ppRun === this.run) return b._pp;
    let x = 0, y = 0;
    if (b.ref && b.ref !== this.L.icb) { const p = this.pos(b.ref); x = p[0]; y = p[1]; }
    const r = [x + b.x, y + b.y];
    b._pp = r; b._ppRun = this.run;
    return r;
  }

  // -------------------------------------------------------------------------------------------- stacking contexts
  // Painting order inside a stacking context with tuple Z: its own background (Z+[-1e9]), contexts with a negative
  // z-index (Z+[z]), the flow (Z+[0]), positioned boxes and z-index 0 contexts (Z+[0.5]), positive ones (Z+[z]).
  // Each container's objects are sorted by these tuples (then by the order they were made) and numbered.
  // A positioned box under a box that clips or scrolls is painted inside that box's container when its containing
  // block is the clipper or inside it ("held"), so it scrolls and clips with it.

  // paints the stacking context rooted at box b into container `into`
  paintContext(b, into, z, alpha, clip) {
    const cs = b.cs;
    if (cs.opacity < 1) alpha *= cs.opacity;
    const anim = this.animated(b);
    if (anim && anim.opacity !== undefined) alpha *= anim.opacity;
    if (alpha <= 0.002) return;
    let target = into;
    const xf = anim && anim.transform !== undefined ? anim.transform : cs.transform;
    // a transformed box's contents are where the transform moves them: hit testing follows the moves (not turns or
    // scales, which here are brief animations)
    const shift = this.shift;
    if (xf !== 'none' && xf && xf.length) {
      target = this.transformLayer(b, into, z, xf);
      let tx = 0, ty = 0;
      for (const f of xf) if (f.f === 'translate') { tx += used(f.a[0], b.w) || 0; ty += used(f.a[1], b.h) || 0; }
      this.shift = [shift[0] + tx, shift[1] + ty];
    }
    this.paintBox(b, target, z.concat([-1e9]), alpha, clip);
    const inner = this.inner(b, target, z.concat([0]), alpha, clip);
    const mine = { neg: [], zero: [], pos: [] }, held = { neg: [], zero: [], pos: [] };
    this.gather(b, b, (k, h) => { if (h === undefined) sortIn(mine, k); else if (h === b) sortIn(held, k); });
    const flowZ = inner.node === target ? z.concat([0]) : inner.z;
    for (const k of mine.neg) this.paintContext(k, target, z.concat([k.cs.zIndex]), alpha, clip);
    if (inner.node !== target) for (const k of held.neg) this.paintContext(k, inner.node, [k.cs.zIndex], alpha, inner.clip);
    this.paintFlow(b, inner.node, flowZ, alpha, inner.clip, b);
    for (const k of mine.zero) this.paintContext(k, target, z.concat([0.5]), alpha, clip);
    if (inner.node !== target) for (const k of held.zero) this.paintContext(k, inner.node, [0.5], alpha, inner.clip);
    for (const k of mine.pos) this.paintContext(k, target, z.concat([k.cs.zIndex]), alpha, clip);
    if (inner.node !== target) for (const k of held.pos) this.paintContext(k, inner.node, [k.cs.zIndex], alpha, inner.clip);
    this.shift = shift;
  }
  // calls fn(k, holder) for each positioned box or stacking context under box b (not looking inside them), with the
  // clipping box that holds it (undefined: none up to the context's root)
  gather(b, root, fn) {
    for (const k of b.kids) {
      if (k.kind === 'text' || k.kind === 'br') continue;
      if (this.isPlaced(k) || this.makesContext(k)) { fn(k, this.heldBy(k, root)); continue; }
      this.gather(k, root, fn);
    }
  }
  heldBy(k, root) {
    const abs = k.cs.position === 'absolute' || k.cs.position === 'fixed';
    if (k.cs.position === 'fixed') return undefined;
    const cb = abs ? this.L.cbOf(k) : k.parent;
    for (let p = k.parent; p; p = p.parent) {
      if (this.clips(p)) {
        for (let q = cb; q; q = q.parent) { if (q === p) return p; if (q === root) break; }
      }
      if (p === root) break;
    }
    return undefined;
  }
  clips(b) { return b.inner !== 'replaced' && (b.cs.overflowX !== 'visible' || b.cs.overflowY !== 'visible'); }
  isPlaced(k) { return k.cs.position !== 'static'; }
  makesContext(k) { return k.cs.opacity < 1 || (k.cs.transform !== 'none' && !!k.cs.transform) || this.animated(k) !== undefined; }
  // the container a box's contents go in: a new one when it scrolls or clips, else the one it is in
  inner(b, target, z, alpha, clip) {
    const cs = b.cs;
    if (!this.clips(b)) return { node: target, z, clip };
    const p = this.pos(b);
    const x = p[0] + b.bl, y = p[1] + b.bt, w = Math.max(0, b.w - b.bl - b.br), h = Math.max(0, b.h - b.bt - b.bb);
    const sx = cs.overflowX === 'auto' || cs.overflowX === 'scroll', sy = cs.overflowY === 'auto' || cs.overflowY === 'scroll';
    const key = 'in' + uid(b);
    let node;
    if (sx || sy) {
      node = { c: 'ScrollingFrame', k: key, el: b.el, p: {
        Position: ud(x - target.ox, y - target.oy), Size: ud(w, h), BackgroundTransparency: 1, BorderSizePixel: 0,
        CanvasSize: ud(sx ? Math.max(w, b.sw) : w, sy ? Math.max(h, b.sh) : h), ScrollingDirection: sx && sy ? 'XY' : sx ? 'X' : 'Y',
        ScrollBarThickness: 6, ScrollBarImageColor3: [0.55, 0.5, 0.42], ScrollBarImageTransparency: 0.35,
        ElasticBehavior: 'Never', ScrollingEnabled: true, ClipsDescendants: true,
        CanvasPosition: [b.el ? b.el._scrollLeft || 0 : 0, b.el ? b.el._scrollTop || 0 : 0],
      }, kids: [], ox: x, oy: y };
    } else node = { c: 'Frame', k: key, p: { Position: ud(x - target.ox, y - target.oy), Size: ud(w, h), BackgroundTransparency: 1, BorderSizePixel: 0, ClipsDescendants: true }, kids: [], ox: x, oy: y };
    this.add(target, node, z);
    // a rounded box clips to its rounded corners in CSS; Roblox clips to the rectangle, so the corners are given to
    // the boxes inside that fill them (drawRect)
    const r = Math.max(0, Math.min(used(cs.borderTopLeftRadius, Math.min(b.w, b.h)) || 0, Math.min(b.w, b.h) / 2) - Math.max(b.bl, b.bt));
    const hx = x + this.shift[0], hy = y + this.shift[1];
    const c = { x0: hx, y0: hy, x1: hx + w, y1: hy + h, r: sx || sy ? 0 : r, scrollEl: sx || sy ? b.el : undefined, parent: clip };
    return { node, z: [0], clip: c };
  }
  transformLayer(b, into, z, xf) {
    const p = this.pos(b);
    const o = String(b.cs.transformOrigin || '50% 50%').split(/\s+/);
    const fx = originFrac(o[0], b.w), fy = originFrac(o[1] || '50%', b.h);
    let tx = 0, ty = 0, sx = 1, sy = 1, rot = 0;
    for (const f of xf) {
      if (f.f === 'translate') { tx += used(f.a[0], b.w) || 0; ty += used(f.a[1], b.h) || 0; }
      else if (f.f === 'scale') { sx *= f.a[0]; sy *= f.a[1]; }
      else if (f.f === 'rotate') rot += f.a[0];
    }
    const node = { c: 'Frame', k: 'xf' + uid(b), p: {
      AnchorPoint: [fx, fy], Position: ud(p[0] + fx * b.w + tx - into.ox, p[1] + fy * b.h + ty - into.oy), Size: ud(b.w, b.h),
      BackgroundTransparency: 1, BorderSizePixel: 0, Rotation: rot,
    }, kids: [], ox: p[0], oy: p[1] };
    // UIScale scales by one factor: an uneven scale takes the mean (the game only scales evenly)
    const s = (Math.abs(sx) + Math.abs(sy)) / 2;
    if (Math.abs(s - 1) > 0.001) node.kids.push({ c: 'UIScale', k: 'sc', p: { Scale: Math.max(0, s) }, kids: [] });
    this.add(into, node, z);
    return node;
  }

  // ---------------------------------------------------------------------------------------------------- the flow
  // paints the in-flow content of box b (its children that are not positioned or contexts) in tree order; root is
  // the stacking context's root
  paintFlow(b, into, z, alpha, clip, root) {
    for (const k of b.kids) {
      if (k.kind === 'text') { this.paintText(k, into, z, alpha, clip); continue; }
      if (k.kind === 'br') continue;
      if (this.isPlaced(k) || this.makesContext(k)) continue;
      if (k.kind === 'inline' && !k.atomic) { this.paintInline(k, into, z, alpha, clip, root); continue; }
      // a block or an atomic inline: its box, then its contents
      this.paintBox(k, into, z, alpha, clip);
      const inner = this.inner(k, into, z, alpha, clip);
      if (inner.node === into) { this.paintFlow(k, into, z, alpha, clip, root); continue; }
      // a clipping box: the positioned boxes it holds go in its container, ordered around its flow
      const held = { neg: [], zero: [], pos: [] };
      this.gather(k, root, (q, h) => { if (h === k) sortIn(held, q); });
      for (const q of held.neg) this.paintContext(q, inner.node, [q.cs.zIndex], alpha, inner.clip);
      this.paintFlow(k, inner.node, inner.z, alpha, inner.clip, root);
      for (const q of held.zero) this.paintContext(q, inner.node, [0.5], alpha, inner.clip);
      for (const q of held.pos) this.paintContext(q, inner.node, [q.cs.zIndex], alpha, inner.clip);
    }
  }
  paintInline(b, into, z, alpha, clip, root) {
    // an inline box's background and borders on each of its pieces
    const cs = b.cs;
    if (cs.visibility === 'visible' && b.frags) {
      const hasBg = cs.backgroundColor.a > 0 || b.bl + b.br + b.bt + b.bb > 0;
      if (hasBg) {
        const rp = this.pos(b.ref);
        b.frags.forEach((f, i) => this.drawRect(b, into, z, alpha, rp[0] + f.x, rp[1] + f.y, f.w, f.h, 'f' + i, f.first !== false, f.last !== false));
      }
      if (b.el) for (const f of b.frags) { const rp = this.pos(b.ref); this.hit(b.el, rp[0] + f.x, rp[1] + f.y, f.w, f.h, clip, cs); }
    }
    this.paintFlow(b, into, z, alpha, clip, root);
  }

  // ------------------------------------------------------------------------------------------------------- boxes
  paintBox(b, into, z, alpha, clip) {
    if (b === undefined || !b.cs) return;
    const cs = b.cs;
    const p = this.pos(b);
    if (b.el && cs.visibility === 'visible' && cs.pointerEvents !== 'none') this.hit(b.el, p[0], p[1], b.w, b.h, clip, cs);
    if (cs.visibility !== 'visible') return;
    this.drawRect(b, into, z, alpha, p[0], p[1], b.w, b.h, '', true, true, clip);
    if (b.inner === 'replaced') this.paintReplaced(b, into, z, alpha, p[0], p[1]);
    else if (b.el && b.el.tag === 'svg') this.paintSvg(b, into, z, alpha, p[0], p[1]);
  }
  // a box's shadows, background layers and borders at page rect x, y, w, h. open sides of a split inline box have no
  // border (first / last say which piece this is)
  drawRect(b, into, z, alpha, x, y, w, h, tag, first, last, clip) {
    const cs = b.cs;
    const key = uid(b) + tag;
    const bl = first ? b.bl : 0, br = last ? b.br : 0, bt = b.bt, bb = b.bb;
    let radius = Math.min(used(cs.borderTopLeftRadius, Math.min(w, h)) || 0, Math.min(w, h) / 2);
    // a square box filling a corner of the rounded box that clips it is cut round there in CSS: round it
    if (radius === 0 && clip && clip.r > 0) {
      const sx = x + this.shift[0], sy = y + this.shift[1];
      const l = sx <= clip.x0 + 0.5, t = sy <= clip.y0 + 0.5, r = sx + w >= clip.x1 - 0.5, bo = sy + h >= clip.y1 - 0.5;
      if ((l || r) && (t || bo)) radius = Math.min(clip.r, w / 2, h / 2);
    }
    const rx = x - into.ox, ry = y - into.oy;
    // outer shadows, under the box: a sharp one is a frame, a blurred one a few fading frames (a soft edge)
    if (cs.boxShadow !== 'none') {
      cs.boxShadow.forEach((s, i) => {
        if (s.inset || s.c.a === 0) return;
        const a = s.c.a * alpha;
        const rings = s.blur > 1 ? 3 : 1;
        for (let r = 0; r < rings; r++) {
          const grow = s.spread + (rings > 1 ? s.blur * (r + 1) / (rings + 1) : 0);
          const ta = rings > 1 ? a / (rings + 0.5) : a;
          const sh = this.frame(into, z, key + 's' + i + '_' + r, rx + s.x - grow, ry + s.y - grow, w + 2 * grow, h + 2 * grow, s.c, ta);
          if (radius + grow > 0) sh.kids.push(corner(radius + grow));
        }
      });
    }
    // the background: its colour, then its image layers bottom to top (a background clipped to the text is drawn by
    // the text: paintText)
    const clipText = cs.backgroundClip === 'text';
    const toCanvas = b === this.canvasBox || (b.el !== undefined && this.underWorld.has(b.el));
    const layers = cs.backgroundImage === 'none' || clipText || toCanvas ? [] : cs.backgroundImage;
    const even = bl === br && br === bt && bt === bb && bl > 0 && cs.borderTopStyle !== 'none' && cs.borderRightStyle !== 'none' && cs.borderBottomStyle !== 'none' && cs.borderLeftStyle !== 'none';
    // an even border whose top or bottom alone differs in colour is one stroke shaded top to bottom
    const uniform = even && sameColor(cs.borderLeftColor, cs.borderRightColor);
    const shaded = uniform && !(sameColor(cs.borderTopColor, cs.borderLeftColor) && sameColor(cs.borderBottomColor, cs.borderLeftColor));
    // with an even border the background frame is the padding box and the stroke lies outside it
    const ix = uniform ? bl : 0;
    const fx = rx + ix, fy = ry + ix, fw = Math.max(0, w - 2 * ix), fh = Math.max(0, h - 2 * ix);
    const innerR = Math.max(0, radius - ix);
    let bgNode;
    if (cs.backgroundColor.a > 0 && !clipText && !toCanvas) {
      bgNode = this.frame(into, z, key + 'bg', fx, fy, fw, fh, cs.backgroundColor, cs.backgroundColor.a * alpha);
      if (innerR > 0) bgNode.kids.push(corner(innerR));
    }
    for (let i = layers.length - 1; i >= 0; i--) {
      const g = layers[i];
      if (!g || g === 'none' || g.type === 'url') continue;
      const gn = this.gradient(into, z, key + 'g' + i, g, fx, fy, fw, fh, alpha);
      if (gn && innerR > 0) gn.kids.push(corner(innerR));
      if (gn && !bgNode) bgNode = gn;
    }
    // borders
    if (uniform) {
      let host = bgNode;
      if (!host) { host = this.frame(into, z, key + 'bg', fx, fy, fw, fh, cs.borderTopColor, 0); host.p.BackgroundTransparency = 1; if (innerR > 0) host.kids.push(corner(innerR)); }
      const c = cs.borderLeftColor;
      const st = { c: 'UIStroke', k: 'st', p: { Color: rgb(c), Thickness: bl, Transparency: 1 - c.a * alpha, ApplyStrokeMode: 'Border', LineJoinMode: radius > 0 ? 'Round' : 'Miter' }, kids: [] };
      host.kids.push(st);
      if (shaded) {
        // the stroke's colour is multiplied by the gradient's: white, with the colours and their alphas in the gradient
        const H = Math.max(1, h), a = Math.min(0.49, bt / H), e = Math.max(0.51, 1 - bb / H), d = Math.min(0.002, (e - a) / 4);
        const keys = [[0, cs.borderTopColor], [a, cs.borderTopColor], [a + d, c], [e - d, c], [e, cs.borderBottomColor], [1, cs.borderBottomColor]];
        st.p.Color = [1, 1, 1];
        st.p.Transparency = 0;
        st.kids.push({ c: 'UIGradient', k: 'gr', p: { Color: keys.map(([t, q]) => [t, q.r / 255, q.g / 255, q.b / 255]), Transparency: keys.map(([t, q]) => [t, 1 - q.a * alpha]), Rotation: 90 }, kids: [] });
      }
    } else {
      if (bt > 0 && cs.borderTopStyle !== 'none') this.frame(into, z, key + 'bt', rx, ry, w, bt, cs.borderTopColor, cs.borderTopColor.a * alpha);
      if (bb > 0 && cs.borderBottomStyle !== 'none') this.frame(into, z, key + 'bb', rx, ry + h - bb, w, bb, cs.borderBottomColor, cs.borderBottomColor.a * alpha);
      if (bl > 0 && cs.borderLeftStyle !== 'none') this.frame(into, z, key + 'bl', rx, ry + bt, bl, h - bt - bb, cs.borderLeftColor, cs.borderLeftColor.a * alpha);
      if (br > 0 && cs.borderRightStyle !== 'none') this.frame(into, z, key + 'br', rx + w - br, ry + bt, br, h - bt - bb, cs.borderRightColor, cs.borderRightColor.a * alpha);
    }
  }
  frame(into, z, key, x, y, w, h, color, a) {
    const n = { c: 'Frame', k: key, p: { Position: ud(x, y), Size: ud(Math.max(0, w), Math.max(0, h)), BackgroundColor3: rgb(color), BackgroundTransparency: 1 - clamp01(a), BorderSizePixel: 0 }, kids: [] };
    this.add(into, n, z);
    return n;
  }
  // a gradient: a white frame with a UIGradient (it multiplies the frame's colour); Roblox's gradients are linear,
  // so a radial one is drawn as its colour halfway out
  gradient(into, z, key, g, x, y, w, h, alpha) {
    const stops = resolveStops(g, g.type === 'linear' ? gradLen(g.angle, w, h) : Math.max(w, h) / 2);
    if (!stops.length) return undefined;
    if (g.type === 'radial') {
      const mid = sampleStops(stops, 0.55);
      const n = this.frame(into, z, key, x, y, w, h, mid, mid.a * alpha);
      if (/circle/.test(g.shape)) n.kids.push(corner(Math.min(w, h) / 2));
      return n;
    }
    const n = this.frame(into, z, key, x, y, w, h, { r: 255, g: 255, b: 255, a: 1 }, 1);
    n.p.BackgroundTransparency = 0;
    const col = [], tr = [];
    for (const s of limitStops(stops)) { col.push([s.t, s.c.r / 255, s.c.g / 255, s.c.b / 255]); tr.push([s.t, 1 - s.c.a * alpha]); }
    n.kids.push({ c: 'UIGradient', k: 'gr', p: { Color: col, Transparency: tr, Rotation: g.angle - 90 }, kids: [] });
    return n;
  }

  // -------------------------------------------------------------------------------------------------------- text
  paintText(t, into, z, alpha, clip) {
    if (!t.frags || !t.frags.length) return;
    const cs = t.cs;
    if (cs.visibility !== 'visible') return;
    const rp = this.pos(t.ref);
    const color = cs.color;
    // a gradient clipped to the text colours it (Roblox's UIGradient tints a label's text)
    let fill;
    for (let p = t.parent; p && p.cs; p = p.parent) {
      if (p.cs.backgroundClip === 'text' && p.cs.backgroundImage !== 'none') { fill = p.cs.backgroundImage.find((g) => g && g.type === 'linear'); break; }
      if (p.kind === 'block' || p.atomic) break;
    }
    const a = fill ? alpha : color.a * alpha;
    if (a <= 0.002) return;
    const font = [cs.fontFamily, cs.fontWeight, cs.fontStyle];
    // text that runs past a box that clips it with an ellipsis is cut there
    let cutAt;
    for (let p = t.parent; p; p = p.parent) {
      if (p.kind === 'block' || p.atomic) {
        if (p.cs.textOverflow === 'ellipsis' && p.cs.overflowX !== 'visible') cutAt = this.pos(p)[0] + p.w - p.br - p.pr;
        break;
      }
    }
    const ls = cs.letterSpacing || 0;
    t.frags.forEach((f, i) => {
      const s = f.text.replace(/\s+$/, '');
      if (!s) return;
      const x = rp[0] + f.x, y = rp[1] + f.y;
      let w = f.w;
      let trunc = false;
      if (cutAt !== undefined && x + w > cutAt + 0.5) { w = Math.max(0, cutAt - x); trunc = true; }
      const key = uid(t) + 't' + i;
      const base = { BackgroundTransparency: 1, BorderSizePixel: 0, TextColor3: fill ? [1, 1, 1] : rgb(color), TextTransparency: 1 - clamp01(a), FontFace: font,
        TextSize: Math.min(100, cs.fontSize), TextXAlignment: 'Left', TextYAlignment: 'Center', TextWrapped: false, RichText: false };
      const tint = (n) => {
        if (!fill) return n;
        const stops = limitStops(resolveStops(fill, gradLen(fill.angle, f.w, f.h)));
        n.kids.push({ c: 'UIGradient', k: 'gr', p: { Color: stops.map((q) => [q.t, q.c.r / 255, q.c.g / 255, q.c.b / 255]), Transparency: stops.map((q) => [q.t, 1 - q.c.a * alpha]), Rotation: fill.angle - 90 }, kids: [] });
        return n;
      };
      if (Math.abs(ls) >= 0.75 && !trunc && [...s].length <= 48) {
        // spaced letters: Roblox has no letter-spacing, so each letter is its own label
        let cx = x;
        [...s].forEach((ch, j) => {
          const cw = this.L.textW(cs, ch);
          if (ch !== ' ') {
            const n = { c: 'TextLabel', k: key + '_' + j, p: Object.assign({}, base, { Text: ch, Position: ud(cx - into.ox, y - into.oy), Size: ud(cw - ls + 2, f.h) }), kids: [] };
            this.add(into, tint(n), z);
          }
          cx += cw;
        });
      } else {
        const n = { c: 'TextLabel', k: key, p: Object.assign({}, base, { Text: s, Position: ud(x - into.ox, y - into.oy), Size: ud(trunc ? w : w + 4, f.h) }), kids: [] };
        if (trunc) n.p.TextTruncate = 'AtEnd';
        this.textShadow(n, cs, alpha);
        this.add(into, tint(n), z);
      }
      if (cs.textDecorationLine === 'underline' || cs.textDecorationLine === 'line-through') {
        const m = this.L.fonts.metrics(cs);
        const ly = cs.textDecorationLine === 'underline' ? y + m.ascent + 1 : y + m.ascent - m.xh / 2;
        this.frame(into, z, key + 'u', x - into.ox, ly - into.oy, w, Math.max(1, Math.round(cs.fontSize / 14)), cs.textDecorationColor || color, a);
      }
    });
  }
  // a text shadow with a blur reads as a glow: Roblox's text stroke is the nearest thing
  textShadow(n, cs, alpha) {
    if (cs.textShadow === 'none' || !cs.textShadow.length) return;
    const s = cs.textShadow[0];
    if (s.c.a <= 0.05) return;
    n.p.TextStrokeColor3 = rgb(s.c);
    n.p.TextStrokeTransparency = 1 - clamp01(s.c.a * alpha * (s.blur > 0 ? 0.45 : 0.8));
  }

  // ------------------------------------------------------------------------------------------- replaced elements
  paintReplaced(b, into, z, alpha, x, y) {
    const el = b.el, tag = el.tag;
    const cx = x + b.bl + b.pl, cy = y + b.bt + b.pt, cw = Math.max(0, b.w - b.bl - b.br - b.pl - b.pr), ch = Math.max(0, b.h - b.bt - b.bb - b.pt - b.pb);
    const cs = b.cs;
    const key = uid(b);
    const font = [cs.fontFamily, cs.fontWeight, cs.fontStyle];
    const color = cs.color;
    const type = (el.getAttribute('type') || 'text').toLowerCase();
    if (tag === 'input' && type === 'checkbox' || tag === 'input' && type === 'radio') {
      const on = el.checked;
      const box = this.frame(into, z, key + 'cb', x - into.ox, y - into.oy, b.w, b.h, on ? { r: 153, g: 200, b: 255, a: 1 } : { r: 59, g: 59, b: 59, a: 1 }, alpha);
      box.kids.push(corner(type === 'radio' ? b.w / 2 : 2));
      if (!on) box.kids.push({ c: 'UIStroke', k: 'st', p: { Color: [133 / 255, 133 / 255, 133 / 255], Thickness: 1, Transparency: 1 - alpha, ApplyStrokeMode: 'Border', LineJoinMode: 'Round' }, kids: [] });
      if (on) {
        if (type === 'radio') { const d = this.frame(into, z, key + 'dot', x + b.w * 0.3 - into.ox, y + b.h * 0.3 - into.oy, b.w * 0.4, b.h * 0.4, { r: 30, g: 30, b: 30, a: 1 }, alpha); d.kids.push(corner(b.w * 0.2)); }
        else this.polyline(into, z, key + 'ck', [x + b.w * 0.22, y + b.h * 0.52, x + b.w * 0.42, y + b.h * 0.72, x + b.w * 0.78, y + b.h * 0.3], 2, { r: 30, g: 30, b: 30, a: 1 }, alpha);
      }
      return;
    }
    if (tag === 'input' && type === 'range') {
      const min = parseFloat(el.getAttribute('min') || '0'), max = parseFloat(el.getAttribute('max') || '100');
      let v = parseFloat(el.value);
      if (isNaN(v)) v = (min + max) / 2;
      const f = max > min ? clamp01((v - min) / (max - min)) : 0;
      const ty = cy + ch / 2;
      const track = this.frame(into, z, key + 'tr', cx - into.ox, ty - 2 - into.oy, cw, 4, { r: 90, g: 90, b: 90, a: 1 }, alpha);
      track.kids.push(corner(2));
      const fill = this.frame(into, z, key + 'fi', cx - into.ox, ty - 2 - into.oy, cw * f, 4, { r: 153, g: 200, b: 255, a: 1 }, alpha);
      fill.kids.push(corner(2));
      const knob = this.frame(into, z, key + 'kn', cx + cw * f - 8 - into.ox, ty - 8 - into.oy, 16, 16, { r: 153, g: 200, b: 255, a: 1 }, alpha);
      knob.kids.push(corner(8));
      return;
    }
    if (tag === 'input' || tag === 'textarea') {
      const multi = tag === 'textarea';
      const value = el.value;
      const n = { c: 'TextBox', k: key + 'tb', el, p: {
        Position: ud(cx - into.ox, cy - into.oy), Size: ud(cw, ch), BackgroundTransparency: 1, BorderSizePixel: 0,
        Text: type === 'password' ? '•'.repeat(value.length) : value, PlaceholderText: el.getAttribute('placeholder') || '',
        PlaceholderColor3: [0.6, 0.57, 0.52], TextColor3: rgb(color), TextTransparency: 1 - clamp01(color.a * alpha), FontFace: font,
        TextSize: Math.min(100, cs.fontSize), TextXAlignment: 'Left', TextYAlignment: multi ? 'Top' : 'Center', ClearTextOnFocus: false,
        MultiLine: multi, TextWrapped: multi, TextEditable: !el.hasAttribute('readonly') && !el.hasAttribute('disabled'), ClipsDescendants: true,
      }, kids: [] };
      this.add(into, n, z);
      return;
    }
    if (tag === 'select') {
      const o = el.selectedOption ? el.selectedOption() : undefined;
      const text = o ? o.textContent : '';
      const n = { c: 'TextLabel', k: key + 'sv', p: { Position: ud(cx - into.ox, cy - into.oy), Size: ud(Math.max(0, cw - 18), ch), BackgroundTransparency: 1, BorderSizePixel: 0,
        Text: text, TextColor3: rgb(color), TextTransparency: 1 - clamp01(color.a * alpha), FontFace: font, TextSize: Math.min(100, cs.fontSize),
        TextXAlignment: 'Left', TextYAlignment: 'Center', TextTruncate: 'AtEnd', TextWrapped: false, RichText: false }, kids: [] };
      this.add(into, n, z);
      // the drop-down arrow
      this.polyline(into, z, key + 'ar', [cx + cw - 12, cy + ch / 2 - 2, cx + cw - 8, cy + ch / 2 + 2, cx + cw - 4, cy + ch / 2 - 2], 1.5, color, alpha);
      return;
    }
    if (tag === 'canvas') {
      // a 2D canvas: what was drawn into it (the engine keeps its picture as commands)
      const pic = el._picture;
      if (pic && this.opts.canvas) this.opts.canvas(el, b, into, z, alpha, x - into.ox + b.bl + b.pl, y - into.oy + b.bt + b.pt, cw, ch, this);
      return;
    }
    if (tag === 'svg') this.paintSvg(b, into, z, alpha, x, y);
  }
  // an inline SVG icon from straight pieces
  paintSvg(b, into, z, alpha, x, y) {
    const el = b.el;
    let sh = el._shapes;
    if (!sh || el._shapesV !== this.L.doc.version) { sh = shapesOf(el); el._shapes = sh; el._shapesV = this.L.doc.version; }
    const cw = Math.max(0, b.w - b.bl - b.br - b.pl - b.pr), ch = Math.max(0, b.h - b.bt - b.bb - b.pt - b.pb);
    const ox = x + b.bl + b.pl, oy = y + b.bt + b.pt;
    const vb = sh.vb;
    // preserveAspectRatio xMidYMid meet
    const s = Math.min(cw / vb[2], ch / vb[3]);
    const dx = ox + (cw - vb[2] * s) / 2 - vb[0] * s, dy = oy + (ch - vb[3] * s) / 2 - vb[1] * s;
    const key = uid(b) + 'v';
    const colorOf = (c) => {
      if (!c || c === 'currentColor' || c === 'currentcolor') return b.cs.color;
      const parsed = parseColorText(c);
      return parsed || b.cs.color;
    };
    sh.items.forEach((it, i) => {
      if (it.kind === 'ellipse') {
        const n = this.frame(into, z, key + i, dx + (it.cx - it.rx) * s - into.ox, dy + (it.cy - it.ry) * s - into.oy, it.rx * 2 * s, it.ry * 2 * s, colorOf(it.color), colorOf(it.color).a * alpha);
        n.kids.push(corner(Math.min(it.rx, it.ry) * s));
      } else if (it.kind === 'rect') {
        this.frame(into, z, key + i, dx + it.x * s - into.ox, dy + it.y * s - into.oy, it.w * s, it.h * s, colorOf(it.color), colorOf(it.color).a * alpha);
      } else {
        const pts = [];
        for (let j = 0; j < it.pts.length; j += 2) pts.push(dx + it.pts[j] * s, dy + it.pts[j + 1] * s);
        if (it.closed && pts.length >= 4) pts.push(pts[0], pts[1]);
        this.polyline(into, z, key + i, pts, Math.max(1, it.width * s), colorOf(it.color), alpha);
      }
    });
  }
  // a line through page points [x0, y0, x1, y1, ...], `width` px thick: one turned Frame per straight piece, and a
  // round dot at each corner so the joins close
  polyline(into, z, key, pts, width, color, alpha) {
    const a = color.a * alpha;
    let seg = 0;
    for (let i = 0; i + 3 < pts.length; i += 2) {
      const x0 = pts[i], y0 = pts[i + 1], x1 = pts[i + 2], y1 = pts[i + 3];
      const len = Math.hypot(x1 - x0, y1 - y0);
      if (len < 0.05) continue;
      const n = { c: 'Frame', k: key + 'l' + seg++, p: {
        AnchorPoint: [0.5, 0.5], Position: ud((x0 + x1) / 2 - into.ox, (y0 + y1) / 2 - into.oy), Size: ud(len, width),
        Rotation: Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI, BackgroundColor3: rgb(color), BackgroundTransparency: 1 - clamp01(a), BorderSizePixel: 0,
      }, kids: [] };
      this.add(into, n, z);
    }
    if (width >= 2) {
      for (let i = 2; i + 3 < pts.length; i += 2) {
        const d = this.frame(into, z, key + 'j' + i, pts[i] - width / 2 - into.ox, pts[i + 1] - width / 2 - into.oy, width, width, color, a);
        d.kids.push(corner(width / 2));
      }
    }
  }

  // -------------------------------------------------------------------------------------------------- animations
  // the animated opacity and transform of a box now, from its CSS animation (keyframes in the style sheets), or
  // undefined when it has none running
  animated(b) {
    const cs = b.cs;
    const an = cs.animation;
    if (!an || an === 'none' || !an.name || an.name === 'none' || !b.el) return undefined;
    const frames = this.L.styler.keyframes[an.name];
    if (!frames || !frames.length) return undefined;
    const el = b.el;
    const key = an.name + '|' + (b.pseudo || '');
    if (!el._animStart) el._animStart = {};
    if (el._animStart[key] === undefined) el._animStart[key] = this.time;
    const dur = an.dur || 0;
    let t = this.time - el._animStart[key] - (an.delay || 0);
    const iter = an.iter === undefined ? 1 : an.iter;
    let p;
    // still to start or running: the page must be painted again next frame (once over, it stays as it ended)
    if (t < dur * iter) this.animating = true;
    if (t < 0) { if (an.fill !== 'backwards' && an.fill !== 'both') return undefined; p = 0; }
    else if (dur <= 0 || t >= dur * iter) { if (an.fill !== 'forwards' && an.fill !== 'both') return undefined; p = iter === Infinity ? 1 : (iter % 1 || 1); }
    else { const k = t / dur; p = k - Math.floor(k); if (an.dir === 'alternate' && Math.floor(k) % 2 === 1) p = 1 - p; if (an.dir === 'reverse') p = 1 - p; }
    p = ease(an.timing, p);
    const out = {};
    const val = (prop) => {
      let lo, hi;
      for (const f of frames) {
        const d = f.decls.find((x) => x.p === prop);
        if (!d) continue;
        if (f.at <= p) lo = { at: f.at, v: d.v };
        if (f.at >= p && !hi) hi = { at: f.at, v: d.v };
      }
      return { lo, hi };
    };
    const op = val('opacity');
    if (op.lo || op.hi) {
      const a = op.lo ? Number(op.lo.v) : 1, c = op.hi ? Number(op.hi.v) : a;
      const f = op.lo && op.hi && op.hi.at > op.lo.at ? (p - op.lo.at) / (op.hi.at - op.lo.at) : 0;
      out.opacity = (isNaN(a) ? 1 : a) + ((isNaN(c) ? 1 : c) - (isNaN(a) ? 1 : a)) * f;
    }
    const tr = val('transform');
    if (tr.lo || tr.hi) out.transform = lerpTransform(tr.lo, tr.hi, p, this.L.styler, b);
    return out;
  }

  // ---------------------------------------------------------------------------------------------------- helpers
  add(into, node, z) {
    node.z = z;
    node.s = this.seq++;
    into.kids.push(node);
  }
  hit(el, x, y, w, h, clip, cs) {
    if (w <= 0 || h <= 0) return;
    x += this.shift[0]; y += this.shift[1];
    this.hits.push({ el, x0: x, y0: y, x1: x + w, y1: y + h, clip, s: this.seq++ });
  }
  // the topmost element at page point (x, y) (scroll positions taken from the elements), or null
  hitTest(x, y) {
    for (let i = this.hits.length - 1; i >= 0; i--) {
      const h = this.hits[i];
      let px = x, py = y, ok = true;
      // inside scrolling boxes the content moves: the point is in content coordinates there
      const chain = [];
      for (let c = h.clip; c; c = c.parent) chain.push(c);
      for (let j = chain.length - 1; j >= 0; j--) {
        const c = chain[j];
        if (px < c.x0 || px >= c.x1 || py < c.y0 || py >= c.y1) { ok = false; break; }
        if (c.scrollEl) { px += c.scrollEl._scrollLeft || 0; py += c.scrollEl._scrollTop || 0; }
      }
      if (!ok) continue;
      if (px >= h.x0 && px < h.x1 && py >= h.y0 && py < h.y1) return h.el;
    }
    return null;
  }
}

// --------------------------------------------------------------------------------------------- module helpers
let uidNext = 0;
function uid(b) {
  // boxes are rebuilt by each layout: the key comes from what they draw (element or text node) and their role
  const src = b.el || b.node;
  if (!src) { if (!b._uid) b._uid = 'a' + (++uidNext); return b._uid; }
  if (!src._uid) src._uid = ++uidNext;
  return (b.el ? 'e' : 'n') + src._uid + (b.pseudo ? b.pseudo[0] : '') + (b.marker ? 'm' : '');
}
function sortIn(lists, k) {
  const zi = k.cs.zIndex;
  if (typeof zi === 'number' && zi < 0) lists.neg.push(k);
  else if (typeof zi === 'number' && zi > 0) lists.pos.push(k);
  else lists.zero.push(k);
  // stable by z-index, tree order within one
  lists.neg.sort((p, q) => p.cs.zIndex - q.cs.zIndex);
  lists.pos.sort((p, q) => p.cs.zIndex - q.cs.zIndex);
}
function corner(r) { return { c: 'UICorner', k: 'co', p: { CornerRadius: [0, Math.max(0, r)] }, kids: [] }; }
function sameColor(a, b) { return a.r === b.r && a.g === b.g && a.b === b.b && a.a === b.a; }
function originFrac(s, size) {
  if (s === 'left' || s === 'top') return 0;
  if (s === 'right' || s === 'bottom') return 1;
  if (s === 'center') return 0.5;
  if (s.endsWith('%')) return parseFloat(s) / 100;
  const v = parseFloat(s);
  return size > 0 && !isNaN(v) ? v / size : 0.5;
}
// the length of a linear gradient's line in a w×h box at CSS angle a (degrees)
function gradLen(a, w, h) { const r = a * Math.PI / 180; return Math.abs(w * Math.sin(r)) + Math.abs(h * Math.cos(r)); }
// stops with positions resolved to 0..1 of the gradient line (missing ones spread evenly, as CSS does)
function resolveStops(g, len) {
  const list = g.stops.filter((s) => s.c);
  const n = list.length;
  if (!n) return [];
  const t = list.map((s) => (s.p === undefined ? undefined : (len > 0 ? (used(s.p, len) || 0) / len : 0)));
  if (t[0] === undefined) t[0] = 0;
  if (t[n - 1] === undefined) t[n - 1] = 1;
  for (let i = 1; i < n; i++) if (t[i] !== undefined && t[i] < t[i - 1]) t[i] = t[i - 1];
  for (let i = 1; i < n; i++) {
    if (t[i] !== undefined) continue;
    let j = i;
    while (t[j] === undefined) j++;
    for (let k = i; k < j; k++) t[k] = t[i - 1] + (t[j] - t[i - 1]) * (k - i + 1) / (j - i + 1);
    i = j;
  }
  return list.map((s, i) => ({ t: t[i], c: s.c }));
}
// Roblox sequences run from 0 to 1 with at most 20 points
function limitStops(stops) {
  const out = [];
  if (stops[0].t > 0) out.push({ t: 0, c: stops[0].c });
  for (const s of stops) {
    let tt = clamp01(s.t);
    if (out.length && tt <= out[out.length - 1].t) tt = Math.min(1, out[out.length - 1].t + 0.0001);
    out.push({ t: tt, c: s.c });
  }
  if (out[out.length - 1].t < 1) out.push({ t: 1, c: out[out.length - 1].c });
  if (out[out.length - 1].t > 1) out[out.length - 1].t = 1;
  out[0].t = 0;
  while (out.length > 20) out.splice(Math.floor(out.length / 2), 1);
  return out;
}
function sampleStops(stops, t) {
  if (t <= stops[0].t) return stops[0].c;
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i].t) {
      const a = stops[i - 1], b = stops[i];
      const f = b.t > a.t ? (t - a.t) / (b.t - a.t) : 0;
      return { r: Math.round(a.c.r + (b.c.r - a.c.r) * f), g: Math.round(a.c.g + (b.c.g - a.c.g) * f), b: Math.round(a.c.b + (b.c.b - a.c.b) * f), a: a.c.a + (b.c.a - a.c.a) * f };
    }
  }
  return stops[stops.length - 1].c;
}
function parseColorText(s) {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s.trim());
  if (!m) return undefined;
  let h = m[1];
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: 1 };
}
function ease(timing, p) {
  switch (timing) {
    case 'linear': return p;
    case 'ease-in': return p * p * p;
    case 'ease-out': return 1 - (1 - p) * (1 - p) * (1 - p);
    case 'ease-in-out': return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    default: return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; // 'ease'
  }
}
// a transform between two keyframes (translate, scale and rotate parts each blended)
function lerpTransform(lo, hi, p, styler, b) {
  const parse = (k) => (k ? styler.keyframeTransform(k.v, b.cs) : 'none');
  const a = parse(lo), c = parse(hi);
  const f = lo && hi && hi.at > lo.at ? (p - lo.at) / (hi.at - lo.at) : 0;
  const parts = (x) => {
    const o = { tx: 0, ty: 0, s: 1, r: 0 };
    if (x === 'none' || !x) return o;
    for (const t of x) {
      if (t.f === 'translate') { o.tx += used(t.a[0], b.w) || 0; o.ty += used(t.a[1], b.h) || 0; }
      else if (t.f === 'scale') o.s *= t.a[0];
      else if (t.f === 'rotate') o.r += t.a[0];
    }
    return o;
  };
  const A = parts(a), C = parts(c);
  const tx = A.tx + (C.tx - A.tx) * f, ty = A.ty + (C.ty - A.ty) * f, s = A.s + (C.s - A.s) * f, r = A.r + (C.r - A.r) * f;
  if (Math.abs(tx) < 0.01 && Math.abs(ty) < 0.01 && Math.abs(s - 1) < 0.001 && Math.abs(r) < 0.01) return 'none';
  return [{ f: 'translate', a: [tx, ty] }, { f: 'rotate', a: [r] }, { f: 'scale', a: [s, s] }];
}

// orders each container's objects by CSS painting order and numbers their ZIndex; drops the bookkeeping fields
function cmpZ(a, b) {
  const n = Math.min(a.z.length, b.z.length);
  for (let i = 0; i < n; i++) if (a.z[i] !== b.z[i]) return a.z[i] - b.z[i];
  if (a.z.length !== b.z.length) return a.z.length - b.z.length;
  return a.s - b.s;
}
function finish(node) {
  if (node.kids.length) {
    const gui = node.kids.filter((k) => k.z !== undefined);
    gui.sort(cmpZ);
    gui.forEach((k, i) => { k.p.ZIndex = i + 1; });
    for (const k of node.kids) finish(k);
  }
}
