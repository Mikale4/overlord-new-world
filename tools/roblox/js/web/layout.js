// Layout for the Roblox web engine (tools/roblox/js/web): turns the styled page (css.js) into boxes with sizes and
// positions, as Chromium lays out the game's screens: block flow with margin collapsing, lines of text and inline
// boxes with baselines, flexbox, grid, tables, absolutely and fixed placed boxes, scrolling boxes, transforms.
// The painter draws from the boxes; the page model asks it for getBoundingClientRect, clientWidth, scrollHeight...
//
// Fonts come from outside: fonts.width(cs, text) is the advance of text in cs's font (no letter-spacing), and
// fonts.metrics(cs) is { ascent, descent, normal } in px at cs's size (normal: line-height normal).
import { used, PROPS, PROP_NAMES } from './css.js';

const REPLACED = new Set(['canvas', 'img', 'svg', 'input', 'select', 'textarea', 'iframe', 'video']);
const ZERO = { pos: 0, neg: 0 };
const mergeM = (a, b) => ({ pos: Math.max(a.pos, b.pos), neg: Math.min(a.neg, b.neg) });
const marginOf = (v) => (v >= 0 ? { pos: v, neg: 0 } : { pos: 0, neg: v });
const mval = (m) => m.pos + m.neg;

// --------------------------------------------------------------------------------------------------------- boxes
let boxSerial = 0;
export class Box {
  constructor(el, cs, kind) {
    this.id = ++boxSerial;
    this.el = el; // the element (for a pseudo-element's box, its element), or undefined for an anonymous box
    this.cs = cs;
    this.kind = kind; // 'block' | 'inline' | 'text' | 'br'
    this.inner = 'flow'; // flow | flex | grid | table | rowgroup | row | cell | replaced | inline
    this.atomic = false; // inline-level but laid out as one piece (inline-block, inline-flex, replaced...)
    this.pseudo = '';
    this.kids = [];
    this.parent = undefined;
    this.ref = undefined; // the box x and y are measured from (its border box's top left)
    this.x = 0; this.y = 0; this.w = 0; this.h = 0;
    this.ml = 0; this.mr = 0; this.mt = 0; this.mb = 0;
    this.bl = 0; this.br = 0; this.bt = 0; this.bb = 0;
    this.pl = 0; this.pr = 0; this.pt = 0; this.pb = 0;
    this.abs = false; // absolutely or fixed placed
    this.absKids = []; // the placed boxes this box is the containing block of
    this.frags = undefined; // inline and text boxes: [{ x, y, w, h, text }] in their ref's coordinates
    this.fb = undefined; this.lb = undefined; // first and last baseline, from the border box's top
    this.scroll = false; // a scroll container
    this.sw = 0; this.sh = 0; // scrollable overflow size (scroll containers)
    this.text = '';
  }
  get isBlockLevel() { return this.kind === 'block' && !this.atomic; }
  get inFlow() { return !this.abs; }
}

// a style for an anonymous box: what it inherits from its parent, the rest initial
const INHERITED = [], RESET = [];
for (const n of PROP_NAMES) (PROPS[n].inh ? INHERITED : RESET).push(PROPS[n].key);
const INIT = {};
for (const n of PROP_NAMES) INIT[PROPS[n].key] = PROPS[n].init;
function anonStyle(parent, display) {
  const cs = { vars: parent.vars, id: -1 };
  for (const k of INHERITED) cs[k] = parent[k];
  for (const k of RESET) cs[k] = INIT[k];
  cs.display = display;
  cs.borderTopWidth = 0; cs.borderRightWidth = 0; cs.borderBottomWidth = 0; cs.borderLeftWidth = 0;
  return cs;
}

const BLOCKISH = new Set(['block', 'list-item', 'flow-root', 'flex', 'grid', 'table', 'table-caption', 'table-row-group', 'table-header-group', 'table-footer-group', 'table-row', 'table-cell']);

export class Layout {
  constructor(doc, styler, fonts, opts) {
    this.doc = doc;
    this.styler = styler;
    this.fonts = fonts;
    this.opts = opts || {};
    this.root = undefined;
    this.icb = undefined;
    this.vw = 0; this.vh = 0;
    this.styleStamp = -1;
    this.layoutStamp = -1;
    this.anon = new Map();
  }

  // computes styles (when the page or the sheets changed) and the layout, for a viewport of width × height
  run(width, height) {
    const doc = this.doc;
    const sizeChanged = width !== this.vw || height !== this.vh;
    if (sizeChanged) this.styler.setViewport(width, height);
    const stamp = doc.styleVersion + ':' + this.styler.version;
    if (stamp !== this.styleStamp) { this.styler.computeTree(doc.documentElement); this.styleStamp = stamp; this.layoutStamp = -1; }
    if (this.layoutStamp === doc.version && !sizeChanged) return;
    this.vw = width; this.vh = height;
    this.anon = new Map();
    this.icb = new Box(undefined, anonStyle(doc.documentElement._cs, 'block'), 'block');
    this.icb.w = width; this.icb.h = height;
    for (const el of this.boxedEls || []) el._box = undefined;
    this.boxedEls = [];
    this.root = this.build(doc.documentElement, this.icb);
    if (this.root) {
      this.root.parent = this.icb;
      this.layoutBlockChild(this.root, width, height, this.icb);
      this.root.x = this.root.ml; this.root.y = this.root.mt;
      this.root.ref = this.icb;
    }
    this.layoutAbsKids(this.icb);
    this.layoutStamp = doc.version;
  }
  anonFor(parentCs, display) {
    let m = this.anon.get(parentCs);
    if (!m) { m = {}; this.anon.set(parentCs, m); }
    let cs = m[display];
    if (!cs) { cs = anonStyle(parentCs, display); m[display] = cs; }
    return cs;
  }

  // ------------------------------------------------------------------------------------------------ the box tree
  build(el, cbHint) {
    const cs = el._cs;
    if (!cs || cs.display === 'none' || cs.display === 'contents') return undefined;
    const tag = el.tag;
    const d = cs.display;
    let kind = 'block', inner = 'flow', atomic = false;
    if (tag === 'br') kind = 'br';
    else if (REPLACED.has(tag)) { inner = 'replaced'; if (!BLOCKISH.has(d)) { kind = 'inline'; atomic = true; } }
    else if (d === 'inline') { kind = 'inline'; inner = 'inline'; }
    else if (d === 'inline-block') { kind = 'inline'; atomic = true; }
    else if (d === 'inline-flex') { kind = 'inline'; atomic = true; inner = 'flex'; }
    else if (d === 'inline-grid') { kind = 'inline'; atomic = true; inner = 'grid'; }
    else if (d === 'inline-table') { kind = 'inline'; atomic = true; inner = 'table'; }
    else if (d === 'flex') inner = 'flex';
    else if (d === 'grid') inner = 'grid';
    else if (d === 'table') inner = 'table';
    else if (d === 'table-row-group' || d === 'table-header-group' || d === 'table-footer-group') inner = 'rowgroup';
    else if (d === 'table-row') inner = 'row';
    else if (d === 'table-cell') inner = 'cell';
    const box = new Box(el, cs, kind);
    box.inner = inner;
    box.atomic = atomic;
    box.abs = cs.position === 'absolute' || cs.position === 'fixed';
    if (box.abs) { box.kind = 'block'; box.atomic = false; if (inner === 'inline') box.inner = 'flow'; }
    box.button = tag === 'button';
    el._box = box;
    this.boxedEls.push(el);
    if (kind === 'br' || inner === 'replaced') return box;
    const kids = [];
    const add = (b) => { if (b) { b.parent = box; kids.push(b); } };
    if (el._before) add(this.pseudoBox(el, el._before, 'before'));
    if (tag === 'summary' && cs.display === 'list-item' && cs.listStylePosition === 'inside' && cs.listStyleType !== 'none') {
      const t = new Box(el, cs, 'text');
      // an open details' summary shows the open triangle (the browser's own sheet says so)
      t.text = el.parentNode && el.parentNode.tag === 'details' && el.parentNode.hasAttribute('open') ? '\u25BE ' : '\u25B8 ';
      t.marker = true;
      add(t);
    }
    const closedDetails = tag === 'details' && !el.hasAttribute('open');
    let sawSummary = false;
    for (const k of el.kids) {
      if (k.nodeType === 3) {
        if (closedDetails) continue;
        if (k.data === '') continue;
        const t = new Box(undefined, cs, 'text');
        t.node = k;
        t.text = k.data;
        add(t);
      } else if (k.nodeType === 1) {
        if (closedDetails) { if (k.tag !== 'summary' || sawSummary) continue; sawSummary = true; }
        add(this.build(k, box));
      }
    }
    if (el._after) add(this.pseudoBox(el, el._after, 'after'));
    if (closedDetails) {
      // the hidden content's slot: an empty block that contains its own layout, so margins do not collapse through it
      const slot = new Box(undefined, this.anonFor(cs, 'block'), 'block');
      slot.forceBfc = true;
      add(slot);
    }
    box.kids = this.normalize(box, kids);
    return box;
  }
  pseudoBox(el, pcs, which) {
    const d = pcs.display;
    const box = new Box(el, pcs, d === 'inline' ? 'inline' : 'block');
    box.pseudo = which;
    box.inner = d === 'inline' ? 'inline' : d === 'inline-block' ? 'flow' : d === 'flex' || d === 'inline-flex' ? 'flex' : d === 'grid' ? 'grid' : 'flow';
    box.atomic = d === 'inline-block' || d === 'inline-flex';
    if (box.atomic) box.kind = 'inline';
    box.abs = pcs.position === 'absolute' || pcs.position === 'fixed';
    if (box.abs) { box.kind = 'block'; box.atomic = false; if (box.inner === 'inline') box.inner = 'flow'; }
    let s = '';
    if (Array.isArray(pcs.content)) for (const c of pcs.content) s += c.s !== undefined ? c.s : (el.getAttribute(c.attr) || '');
    if (s) { const t = new Box(undefined, pcs, 'text'); t.text = s; t.parent = box; box.kids.push(t); }
    return box;
  }
  // block containers hold only block-level or only inline-level boxes (runs of inline ones go in anonymous blocks);
  // flex and grid containers hold blocks; an inline box holding blocks becomes a block
  normalize(box, kids) {
    const isInlineLevel = (k) => k.kind === 'text' || k.kind === 'br' || (k.kind === 'inline');
    if (box.inner === 'inline') {
      if (kids.some((k) => k.isBlockLevel && !k.abs)) { box.kind = 'block'; box.inner = 'flow'; }
      else return kids;
    }
    if (box.inner === 'flex' || box.inner === 'grid') {
      const out = [];
      let run = [];
      const flush = () => {
        if (run.some((k) => k.kind !== 'text' || /[^ \t\n\r\f]/.test(k.text))) {
          const a = new Box(undefined, this.anonFor(box.cs, 'block'), 'block');
          a.parent = box;
          a.ifc = true;
          for (const k of run) k.parent = a;
          a.kids = run;
          out.push(a);
        }
        run = [];
      };
      for (const k of kids) {
        if (k.kind === 'text' || k.kind === 'br' || (k.kind === 'inline' && !k.atomic && k.inner === 'inline')) run.push(k);
        else { flush(); if (k.kind === 'inline') { k.kind = 'block'; k.atomic = false; } out.push(k); }
      }
      flush();
      return out;
    }
    if (box.inner === 'flow' || box.inner === 'cell') {
      const hasBlock = kids.some((k) => k.isBlockLevel && !k.abs);
      const hasInline = kids.some((k) => isInlineLevel(k) && !(k.kind === 'text' && !/[^ \t\n\r\f]/.test(k.text)));
      box.ifc = !hasBlock && kids.some((k) => isInlineLevel(k));
      if (!(hasBlock && hasInline)) {
        if (hasBlock) return kids.filter((k) => !(k.kind === 'text' && !/[^ \t\n\r\f]/.test(k.text)) || k.cs.whiteSpace.startsWith('pre'));
        return kids;
      }
      const out = [];
      let run = [];
      const flush = () => {
        if (run.some((k) => !(k.kind === 'text' && !/[^ \t\n\r\f]/.test(k.text)) && !k.abs)) {
          const a = new Box(undefined, this.anonFor(box.cs, 'block'), 'block');
          a.parent = box;
          a.ifc = true;
          for (const k of run) k.parent = a;
          a.kids = run;
          out.push(a);
        } else for (const k of run) if (k.abs) out.push(k);
        run = [];
      };
      for (const k of kids) {
        if (isInlineLevel(k) || (k.abs && run.length)) run.push(k);
        else { flush(); out.push(k); }
      }
      flush();
      box.ifc = false;
      return out;
    }
    return kids;
  }

  // ----------------------------------------------------------------------------------------------- edges, sizes
  edges(box, cbW) {
    const cs = box.cs;
    const u = (v) => { const x = used(v, cbW); return x === undefined ? 0 : x; };
    box.pl = u(cs.paddingLeft); box.pr = u(cs.paddingRight); box.pt = u(cs.paddingTop); box.pb = u(cs.paddingBottom);
    box.bl = cs.borderLeftWidth; box.br = cs.borderRightWidth; box.bt = cs.borderTopWidth; box.bb = cs.borderBottomWidth;
    box.ml = u(cs.marginLeft); box.mr = u(cs.marginRight); box.mt = u(cs.marginTop); box.mb = u(cs.marginBottom);
    if (box.inner === 'cell' && box.collapse) { box.bl = box.cbl; box.br = box.cbr; box.bt = box.cbt; box.bb = box.cbb; }
  }
  hEdges(box) { return box.bl + box.br + box.pl + box.pr; }
  vEdges(box) { return box.bt + box.bb + box.pt + box.pb; }
  // a used width or height (cs value) as a border-box size, or undefined for auto
  sizeOf(box, v, base, horizontal) {
    const x = used(v, base);
    if (x === undefined) return undefined;
    if (box.cs.boxSizing === 'border-box') return Math.max(x, horizontal ? this.hEdges(box) : this.vEdges(box));
    return x + (horizontal ? this.hEdges(box) : this.vEdges(box));
  }
  clampW(box, w, cbW) {
    const mx = this.sizeOf(box, box.cs.maxWidth, cbW, true);
    if (mx !== undefined && w > mx) w = mx;
    const mn = this.sizeOf(box, box.cs.minWidth, cbW, true);
    if (mn !== undefined && w < mn) w = mn;
    return Math.max(w, this.hEdges(box));
  }
  clampH(box, h, cbH) {
    const mx = this.sizeOf(box, box.cs.maxHeight, cbH, false);
    if (mx !== undefined && h > mx) h = mx;
    const mn = this.sizeOf(box, box.cs.minHeight, cbH, false);
    if (mn !== undefined && h < mn) h = mn;
    return Math.max(h, this.vEdges(box));
  }

  // the min-content and max-content border-box widths of a box (margins not included)
  intrinsic(box) {
    if (box._mm && box._mmRun === this.layoutRun) return box._mm;
    const r = this.intrinsicRaw(box);
    box._mm = r; box._mmRun = this.layoutRun;
    return r;
  }
  intrinsicRaw(box) {
    const cs = box.cs;
    this.edges(box, 0);
    const edges = this.hEdges(box);
    const fixed = typeof cs.width === 'number' ? (cs.boxSizing === 'border-box' ? Math.max(cs.width, edges) : cs.width + edges) : undefined;
    let mn, mx;
    if (fixed !== undefined && box.inner !== 'table') { mn = fixed; mx = fixed; }
    else {
      let c;
      if (box.inner === 'replaced') { const s = this.replacedSize(box, undefined); c = { min: s.w, max: s.w }; }
      else if (box.inner === 'flex') c = this.flexIntrinsic(box);
      else if (box.inner === 'grid') c = this.gridIntrinsic(box);
      else if (box.inner === 'table') c = this.tableIntrinsic(box);
      else if (box.ifc || box.inner === 'inline') c = this.inlineIntrinsic(box);
      else {
        c = { min: 0, max: 0 };
        for (const k of box.kids) {
          if (k.abs || k.kind === 'text') continue;
          const m = this.intrinsic(k);
          const mar = (typeof k.cs.marginLeft === 'number' ? k.cs.marginLeft : 0) + (typeof k.cs.marginRight === 'number' ? k.cs.marginRight : 0);
          c.min = Math.max(c.min, m.min + mar); c.max = Math.max(c.max, m.max + mar);
        }
      }
      if (box.inner === 'replaced') { mn = c.min; mx = c.max; }
      else { mn = c.min + edges; mx = c.max + edges; }
      if (fixed !== undefined) { mn = Math.max(mn, fixed); mx = Math.max(mx, fixed); }
    }
    // overflow-wrap: anywhere lets the min-content width go down to one character
    const maxW = typeof cs.maxWidth === 'number' ? (cs.boxSizing === 'border-box' ? cs.maxWidth : cs.maxWidth + edges) : undefined;
    const minW = typeof cs.minWidth === 'number' ? (cs.boxSizing === 'border-box' ? cs.minWidth : cs.minWidth + edges) : undefined;
    if (maxW !== undefined) { mn = Math.min(mn, maxW); mx = Math.min(mx, maxW); }
    if (minW !== undefined) { mn = Math.max(mn, minW); mx = Math.max(mx, minW); }
    return { min: mn, max: Math.max(mn, mx) };
  }
  shrinkToFit(box, avail) {
    const m = this.intrinsic(box);
    return Math.min(Math.max(m.min, avail), m.max);
  }

  // --------------------------------------------------------------------------------------------- block layout
  // lays out a block-level box in flow in a container of content width cbW (cbH: its definite content height, if any)
  layoutBlockChild(box, cbW, cbH, container) {
    this.edges(box, cbW);
    const cs = box.cs;
    let W;
    const spec = this.sizeOf(box, cs.width, cbW, true);
    const autoL = cs.marginLeft === 'auto', autoR = cs.marginRight === 'auto';
    if (box.inner === 'table' && spec === undefined) W = this.clampW(box, this.tableWidth(box, cbW - box.ml - box.mr), cbW);
    else if (box.inner === 'replaced') W = this.replacedSize(box, cbW).w;
    else if (spec === undefined) W = this.clampW(box, cbW - box.ml - box.mr, cbW);
    else W = this.clampW(box, spec, cbW);
    if (spec !== undefined || box.inner === 'table' || box.inner === 'replaced' || W !== cbW - box.ml - box.mr) {
      const free = cbW - W - (autoL ? 0 : box.ml) - (autoR ? 0 : box.mr);
      if (autoL && autoR) { box.ml = Math.max(0, free / 2); box.mr = free - box.ml; }
      else if (autoL) box.ml = free;
      else if (autoR) box.mr = free;
      else box.mr = cbW - W - box.ml;
    }
    this.layoutContents(box, W, undefined, cbH);
  }

  // lays out a box's contents at border-box width W; H: a definite border-box height, or undefined for auto.
  // cbH: the containing block's definite content height (for percentage heights), if any
  layoutContents(box, W, H, cbH) {
    const cs = box.cs;
    box.w = W;
    const cw = Math.max(0, W - this.hEdges(box));
    let specH = H;
    if (specH === undefined) { const s = this.sizeOf(box, cs.height, cbH, false); if (s !== undefined) specH = this.clampH(box, s, cbH); }
    const ch = specH !== undefined ? Math.max(0, specH - this.vEdges(box)) : undefined;
    box.scroll = cs.overflowX !== 'visible' && cs.overflowX !== 'clip' || (cs.overflowY !== 'visible' && cs.overflowY !== 'clip');
    let contentH;
    switch (box.inner) {
      case 'flex': contentH = this.layoutFlex(box, cw, ch, cbH); break;
      case 'grid': contentH = this.layoutGrid(box, cw, ch); break;
      case 'table': contentH = this.layoutTable(box, cw); break;
      case 'replaced': contentH = this.replacedSize(box, undefined, W).h - this.vEdges(box); break;
      default: contentH = this.layoutFlow(box, cw, ch);
    }
    box.contentH = contentH;
    if (specH !== undefined) box.h = specH;
    else box.h = this.clampH(box, contentH + this.vEdges(box), cbH);
    if (box.button && box.h - this.vEdges(box) > contentH + 0.01) this.centerButton(box, contentH);
    if (box.scroll || box.el) this.overflowOf(box);
    this.layoutAbsKids(box);
  }

  // block flow: block-level children stacked with collapsing margins, or lines of inline content
  layoutFlow(box, cw, ch) {
    if (box.ifc) return this.layoutInline(box, cw);
    const bfc = this.isBfc(box);
    const canTop = !bfc && box.bt === 0 && box.pt === 0;
    const canBottom = !bfc && box.bb === 0 && box.pb === 0 && box.cs.height === 'auto';
    let y = 0, pend = ZERO, top = ZERO, atTop = true, first, last;
    for (const k of box.kids) {
      if (k.abs) { k.staticRef = box; k.staticX = box.bl + box.pl; k.staticY = box.bt + box.pt + y + mval(pend); continue; }
      if (k.kind === 'text') continue;
      this.layoutBlockChild(k, cw, ch, box);
      const kt = mergeM(marginOf(k.mt), k.topThrough || ZERO), kb = mergeM(marginOf(k.mb), k.bottomThrough || ZERO);
      const empty = k.h === 0 && k.collapsesThrough && !this.isBfc(k);
      if (atTop && canTop) {
        top = mergeM(top, kt);
        if (empty) { top = mergeM(top, kb); k.x = box.bl + box.pl + k.ml; k.y = box.bt + box.pt + y; k.ref = box; this.relative(k, cw, ch); continue; }
        k.y = box.bt + box.pt + y;
        atTop = false;
      } else {
        const m = mergeM(pend, kt);
        if (empty) { pend = mergeM(m, kb); k.x = box.bl + box.pl + k.ml; k.y = box.bt + box.pt + y + mval(m); k.ref = box; this.relative(k, cw, ch); continue; }
        y += mval(m);
        k.y = box.bt + box.pt + y;
        atTop = false;
      }
      k.x = box.bl + box.pl + k.ml;
      k.ref = box;
      y += k.h;
      pend = kb;
      if (!first) first = k;
      last = k;
      this.relative(k, cw, ch);
    }
    box.topThrough = canTop ? top : ZERO;
    if (!canTop && (top.pos || top.neg)) y += mval(top);
    box.collapsesThrough = canTop && canBottom && atTop && box.cs.minHeight === 'auto' || (canTop && canBottom && atTop);
    if (box.collapsesThrough) { box.topThrough = mergeM(top, pend); box.bottomThrough = ZERO; }
    else if (canBottom) box.bottomThrough = pend;
    else { box.bottomThrough = ZERO; y += mval(pend); }
    if (box.collapsesThrough) y = 0;
    // baselines: the first and last in-flow child's that has one
    box.fb = undefined; box.lb = undefined;
    for (const k of box.kids) if (!k.abs && k.kind === 'block' && k.fb !== undefined) { box.fb = k.y + k.fb; break; }
    for (let i = box.kids.length - 1; i >= 0; i--) { const k = box.kids[i]; if (!k.abs && k.kind === 'block' && k.lb !== undefined) { box.lb = k.y + k.lb; break; } }
    return y;
  }
  isBfc(box) {
    const cs = box.cs;
    if (box === this.root || box.abs || box.atomic || box.forceBfc) return true;
    if (box.inner !== 'flow') return true;
    if (box.flexItem || box.gridItem || box.inner === 'cell') return true;
    if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') return true;
    if (cs.display === 'flow-root') return true;
    return false;
  }
  relative(k, cbW, cbH) {
    const cs = k.cs;
    if (cs.position !== 'relative') return;
    const l = used(cs.left, cbW), r = used(cs.right, cbW), t = used(cs.top, cbH), b = used(cs.bottom, cbH);
    if (l !== undefined) k.x += l; else if (r !== undefined) k.x -= r;
    if (t !== undefined) k.y += t; else if (b !== undefined) k.y -= b;
  }
  centerButton(box, contentH) {
    // a button's content sits in the middle of its height
    const dy = (box.h - this.vEdges(box) - contentH) / 2;
    const shift = (b) => {
      for (const k of b.kids) {
        if (k.abs) continue;
        if (k.frags) for (const f of k.frags) f.y += dy;
        if (k.kind === 'block' || k.atomic) { if (k.ref === box) k.y += dy; }
        if (k.kind === 'inline' && !k.atomic) shift(k);
      }
    };
    shift(box);
    if (box.fb !== undefined) box.fb += dy;
    if (box.lb !== undefined) box.lb += dy;
  }

  // ------------------------------------------------------------------------------------------- inline content
  // The items of an inline formatting context, in order: open/close of inline boxes, text pieces, atomic boxes,
  // forced breaks, placed boxes (zero width, for their static position).
  inlineItems(root) {
    const items = [];
    const st = { space: true }; // was the last thing a collapsible space (or the start)?
    const walk = (box) => {
      for (const k of box.kids) {
        if (k.abs) { items.push({ t: 'abs', box: k }); continue; }
        if (k.kind === 'br') { items.push({ t: 'br', box: k }); st.space = true; continue; }
        if (k.kind === 'text') { this.textPieces(k, st, items, k.cs); continue; }
        if (k.atomic || k.kind === 'block') { items.push({ t: 'atomic', box: k }); st.space = false; continue; }
        // an inline box
        items.push({ t: 'open', box: k });
        walk(k);
        items.push({ t: 'close', box: k });
      }
    };
    walk(root);
    return items;
  }
  textPieces(tb, st, items, cs) {
    let s = tb.text;
    const ws = cs.whiteSpace;
    const tt = cs.textTransform;
    if (tt === 'uppercase') s = s.toUpperCase();
    else if (tt === 'lowercase') s = s.toLowerCase();
    else if (tt === 'capitalize') s = s.replace(/(^|[\s(\-"'])([a-z])/g, (m, a, b) => a + b.toUpperCase());
    const collapse = ws === 'normal' || ws === 'nowrap' || ws === 'pre-line';
    const keepNl = ws !== 'normal' && ws !== 'nowrap';
    const wrap = ws !== 'nowrap' && ws !== 'pre';
    const anywhere = cs.overflowWrap === 'anywhere' || cs.overflowWrap === 'break-word' || cs.wordBreak === 'break-all' || cs.wordBreak === 'break-word';
    const breakAll = cs.wordBreak === 'break-all';
    let word = '';
    const flushWord = () => {
      if (!word) return;
      // break opportunities inside a word: after a hyphen or dash between letters, before and after an em dash
      let start = 0;
      for (let i = 0; i < word.length; i++) {
        const c = word[i];
        if ((c === '-' || c === '–' || c === '/') && i > 0 && i < word.length - 1 && /[A-Za-zÀ-ɏ]/.test(word[i - 1]) && /[A-Za-z0-9À-ɏ]/.test(word[i + 1]) && c !== '/') {
          items.push({ t: 'w', s: word.slice(start, i + 1), tb, cs, soft: true, wrap, anywhere, breakAll });
          start = i + 1;
        } else if (c === '—' && wrap) {
          if (i > start) items.push({ t: 'w', s: word.slice(start, i), tb, cs, soft: true, wrap, anywhere, breakAll });
          items.push({ t: 'w', s: c, tb, cs, soft: true, wrap, anywhere, breakAll });
          start = i + 1;
        }
      }
      if (start < word.length) items.push({ t: 'w', s: word.slice(start), tb, cs, soft: false, wrap, anywhere, breakAll });
      word = '';
      st.space = false;
    };
    for (let i = 0; i < s.length; i++) {
      let c = s[i];
      if (c === '\r') continue;
      if (c === '\n' && keepNl) { flushWord(); items.push({ t: 'br', nl: true }); st.space = true; continue; }
      if (c === '\t' || c === '\n' || c === '\f') c = ' ';
      if (c === ' ') {
        flushWord();
        if (collapse) { if (st.space) continue; st.space = true; items.push({ t: 's', s: ' ', tb, cs, wrap, collapsible: true }); }
        else items.push({ t: 's', s: ' ', tb, cs, wrap, collapsible: false });
        continue;
      }
      word += c;
    }
    flushWord();
  }
  textW(cs, s) {
    let w = this.fonts.width(cs, s);
    if (cs.letterSpacing) w += cs.letterSpacing * [...s].length;
    return w;
  }
  // splits the items into unbreakable chunks: { items, w, trail (hanging space width), forced, content }
  chunks(items, root) {
    const out = [];
    let cur = { items: [], w: 0, trail: 0, forced: false, content: false };
    const close = () => { if (cur.items.length) out.push(cur); cur = { items: [], w: 0, trail: 0, forced: false, content: false }; };
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      switch (it.t) {
        case 'w': {
          if (cur.trail) close();
          it.w = this.textW(it.cs, it.s);
          cur.items.push(it); cur.w += it.w; cur.content = true;
          if (it.soft && it.wrap) close();
          break;
        }
        case 's': {
          it.w = this.textW(it.cs, it.s);
          cur.items.push(it); cur.w += it.w;
          if (it.wrap) { cur.trail += it.w; const nx = items[i + 1]; if (!nx || nx.t !== 's') { if (!nx || nx.t !== 'close') close(); } }
          else cur.content = true;
          break;
        }
        case 'open': {
          if (cur.trail) close();
          const b = it.box;
          this.edges(b, root.cw);
          it.w = b.ml + b.bl + b.pl;
          cur.items.push(it); cur.w += it.w;
          break;
        }
        case 'close': {
          const b = it.box;
          it.w = b.mr + b.br + b.pr;
          // a close after a hanging space stays with the chunk it ends
          cur.items.push(it); cur.w += it.w;
          if (cur.trail) { const nx = items[i + 1]; if (!nx || (nx.t !== 'close' && nx.t !== 's')) close(); }
          break;
        }
        case 'atomic': {
          close();
          const b = it.box;
          this.layoutAtomic(b, root.cw);
          it.w = b.ml + b.w + b.mr;
          cur.items.push(it); cur.w += it.w; cur.content = true;
          const nx = items[i + 1];
          if (!(nx && (nx.t === 'close' || (nx.t === 'w' && /^[,.;:!?)\]]/.test(nx.s))))) close();
          break;
        }
        case 'br': close(); cur.items.push(it); cur.forced = true; cur.content = true; close(); break;
        case 'abs': cur.items.push(it); it.w = 0; break;
      }
    }
    close();
    return out;
  }
  inlineIntrinsic(box) {
    const save = box.cw;
    box.cw = 0;
    const ch = this.chunks(this.inlineItems(box), box);
    box.cw = save;
    let mn = 0, mx = 0, line = 0;
    for (const c of ch) {
      if (c.forced) { mx = Math.max(mx, line); line = 0; continue; }
      let w = c.w - c.trail;
      // atomic boxes count their min-content width toward the min
      let wmin = 0;
      for (const it of c.items) {
        if (it.t === 'atomic') { const m = this.intrinsic(it.box); wmin += m.min + it.box.ml + it.box.mr; }
        else if (it.t === 'w' && it.anywhere) { let big = 0; for (const chr of it.s) big = Math.max(big, this.textW(it.cs, chr)); wmin += big; }
        else if (it.t !== 's') wmin += it.w;
      }
      const nowrap = c.items.some((it) => (it.t === 's' && !it.wrap));
      mn = Math.max(mn, nowrap ? w : wmin);
      line += c.w;
      // a nowrap run is one piece for min-content
    }
    mx = Math.max(mx, line);
    // runs of chunks joined by nowrap spaces count whole toward the min
    let run = 0;
    for (const c of ch) {
      const nb = c.items.length && c.items[c.items.length - 1].t === 's' && !c.items[c.items.length - 1].wrap;
      run += c.w;
      if (!nb) { mn = Math.max(mn, run - c.trail); run = 0; }
    }
    // trailing hanging spaces do not count in max-content either
    if (ch.length) mx = Math.max(0, mx - ch[ch.length - 1].trail);
    return { min: mn, max: mx };
  }
  // lays out an atomic inline box (inline-block, inline-flex, replaced) at its shrink-to-fit width
  layoutAtomic(b, cbW) {
    this.edges(b, cbW);
    let W;
    if (b.inner === 'replaced') W = this.replacedSize(b, cbW).w;
    else {
      const spec = this.sizeOf(b, b.cs.width, cbW, true);
      W = spec !== undefined ? spec : this.shrinkToFit(b, Math.max(0, cbW - b.ml - b.mr));
      W = this.clampW(b, W, cbW);
    }
    this.layoutContents(b, W, undefined, undefined);
    // its baseline: the last line's (inline-block) or the first item's (inline-flex); the bottom margin edge when it
    // has none, or clips its overflow
    if (b.inner === 'replaced') b.ab = this.replacedBaseline(b);
    else if (b.inner === 'flow' && (b.cs.overflowX !== 'visible' || b.cs.overflowY !== 'visible')) b.ab = b.h + b.mb;
    else {
      const bl = b.inner === 'flow' && !b.button ? b.lb : b.fb;
      b.ab = bl !== undefined ? bl : b.h + b.mb;
    }
  }
  replacedBaseline(b) {
    const tag = b.el.tag;
    if (tag === 'input' || tag === 'select' || tag === 'textarea') {
      const type = (b.el.getAttribute('type') || '').toLowerCase();
      if (tag === 'input' && (type === 'checkbox' || type === 'radio')) return b.h - (type === 'radio' ? 0 : 3) + b.mb - b.mb;
      if (tag === 'input' && type === 'range') return b.h; // a slider sits on the baseline by its border box's bottom
      const m = this.fonts.metrics(b.cs);
      const lh = this.lineHeightOf(b.cs, m);
      const inner = b.h - this.vEdges(b);
      return b.bt + b.pt + (tag === 'textarea' ? 0 : (inner - lh) / 2) + (lh - m.ascent - m.descent) / 2 + m.ascent;
    }
    return b.h + b.mb;
  }
  lineHeightOf(cs, m) {
    const lh = cs.lineHeight;
    if (lh === 'normal') return m.normal;
    if (typeof lh === 'object') return lh.mul * cs.fontSize;
    return lh;
  }

  // lays inline content out in lines in a box of content width cw; returns the height of the lines
  layoutInline(box, cw) {
    box.cw = cw;
    const items = this.inlineItems(box);
    const chunks = this.chunks(items, box);
    const lines = [];
    let line = { chunks: [], w: 0, content: false };
    const push = () => { lines.push(line); line = { chunks: [], w: 0, content: false }; };
    for (const c of chunks) {
      if (c.forced) { line.chunks.push(c); line.forced = true; push(); continue; }
      const wrapOk = line.content && c.items.length && this.canBreakBefore(c);
      if (wrapOk && line.w + c.w - c.trail > cw + 0.001) push();
      if (!line.content && c.content && c.w - c.trail > cw + 0.001 && c.items.some((it) => it.t === 'w' && it.anywhere)) {
        // break the over-long word where it must
        for (const part of this.splitChunk(c, cw - line.w)) {
          if (line.content && line.w + part.w - part.trail > cw + 0.001) push();
          line.chunks.push(part); line.w += part.w; if (part.content) line.content = true;
        }
        continue;
      }
      line.chunks.push(c); line.w += c.w;
      if (c.content) line.content = true;
    }
    if (line.chunks.length) lines.push(line);
    // place each line: horizontal positions, then the vertical ones from the boxes on it
    const rootCs = box.cs;
    const rootM = this.fonts.metrics(rootCs);
    const open = []; // inline boxes open across lines
    let y = 0;
    box.fb = undefined; box.lb = undefined;
    for (const b of this.inlineBoxes(box, true)) b.frags = [];
    let lineNo = 0;
    for (const ln of lines) {
      const its = [];
      for (const c of ln.chunks) for (const it of c.items) its.push(it);
      // trailing collapsible spaces go; leading ones too
      let end = its.length;
      while (end > 0 && (its[end - 1].t === 's' && its[end - 1].collapsible || its[end - 1].t === 'close' || its[end - 1].t === 'abs' || its[end - 1].t === 'br')) {
        if (its[end - 1].t === 's') its[end - 1].gone = true;
        end--;
      }
      let startI = 0;
      while (startI < its.length && (its[startI].t === 's' && its[startI].collapsible || its[startI].t === 'open' || its[startI].t === 'abs')) { if (its[startI].t === 's') its[startI].gone = true; startI++; }
      let width = 0;
      for (const it of its) if (!it.gone && it.t !== 'br') width += it.w;
      const indent = lineNo === 0 && typeof rootCs.textIndent === 'number' ? rootCs.textIndent : 0;
      const free = cw - width - indent;
      const align = rootCs.textAlign;
      let x0 = indent;
      if ((align === 'center' || align === '-webkit-center') && free > 0) x0 += free / 2;
      else if ((align === 'right' || align === 'end' || align === '-webkit-right') && free > 0) x0 += free;
      let x = x0;
      // vertical metrics: the root's strut, each inline box on the line, each text run's box, atomic boxes
      const boxesOn = new Map(); // inline box → { top, bottom, base (offset of its baseline from the root baseline) }
      const strutLh = this.lineHeightOf(rootCs, rootM);
      const half = (strutLh - (rootM.ascent + rootM.descent)) / 2;
      let top = -(rootM.ascent + half), bottom = top + strutLh;
      const stack = open.slice();
      const baseOf = (b) => { const e = boxesOn.get(b); return e ? e.base : 0; };
      const enter = (b, parentBase) => {
        const m = this.fonts.metrics(b.cs);
        const lh = this.lineHeightOf(b.cs, m);
        const pm = this.fonts.metrics(b.parent && b.parent.cs ? b.parent.cs : rootCs);
        let base = parentBase + this.valign(b.cs.verticalAlign, b.parent ? b.parent.cs : rootCs, pm, m, lh);
        const hl = (lh - (m.ascent + m.descent)) / 2;
        const e = { top: base - m.ascent - hl, bottom: base - m.ascent - hl + lh, base, m, va: b.cs.verticalAlign };
        boxesOn.set(b, e);
        if (e.va !== 'top' && e.va !== 'bottom') { top = Math.min(top, e.top); bottom = Math.max(bottom, e.bottom); }
        return e;
      };
      for (const b of stack) enter(b, b.parent && b.parent !== box ? baseOf(b.parent) : 0);
      const placed = [];
      for (let i = 0; i < its.length; i++) {
        const it = its[i];
        if (it.gone || it.t === 'br') { if (it.t === 'br' && it.box) placed.push({ it, x }); continue; }
        if (it.t === 'open') {
          const b = it.box;
          enter(b, b.parent && b.parent !== box ? baseOf(b.parent) : 0);
          open.push(b);
          b._fx = x + b.ml;
          b._first = true;
          x += it.w;
          continue;
        }
        if (it.t === 'close') {
          const b = it.box;
          x += it.w;
          b._ex = x - b.mr;
          b._closed = true;
          const k = open.indexOf(b);
          if (k >= 0) open.splice(k, 1);
          continue;
        }
        if (it.t === 'atomic') {
          const b = it.box;
          const parentBase = b.parent && b.parent !== box ? baseOf(b.parent) : 0;
          const pcs = b.parent && b.parent.cs ? b.parent.cs : rootCs;
          const pm = this.fonts.metrics(pcs);
          const va = b.cs.verticalAlign;
          let base = parentBase;
          let tTop, tBottom;
          const H = b.mt + b.h + b.mb;
          if (va === 'middle') { const mid = parentBase - pm.xh / 2; tTop = mid - H / 2; tBottom = tTop + H; base = tTop + b.ab + b.mt; }
          else {
            base = parentBase + this.valign(va, pcs, pm, undefined, H);
            tTop = base - (b.ab + b.mt); tBottom = tTop + H;
          }
          placed.push({ it, x, tTop, tBottom, va });
          if (va !== 'top' && va !== 'bottom') { top = Math.min(top, tTop); bottom = Math.max(bottom, tBottom); }
          x += it.w;
          continue;
        }
        if (it.t === 'abs') { placed.push({ it, x }); continue; }
        // text
        placed.push({ it, x });
        x += it.w;
      }
      // boxes aligned to the line's top or bottom
      for (const [b, e] of boxesOn) {
        if (e.va === 'top') { const h = e.bottom - e.top; e.top = top; e.bottom = top + h; e.base = e.top + e.m.ascent + (h - e.m.ascent - e.m.descent) / 2; if (e.bottom > bottom) bottom = e.bottom; }
        else if (e.va === 'bottom') { const h = e.bottom - e.top; e.bottom = bottom; e.top = bottom - h; e.base = e.top + e.m.ascent + (h - e.m.ascent - e.m.descent) / 2; if (e.top < top) top = e.top; }
      }
      for (const p of placed) if (p.va === 'top') { const h = p.tBottom - p.tTop; p.tTop = top; p.tBottom = top + h; } else if (p.va === 'bottom') { const h = p.tBottom - p.tTop; p.tBottom = bottom; p.tTop = bottom - h; }
      const hasContent = ln.content || boxesOn.size > 0 && its.some((it) => !it.gone && it.t !== 'abs');
      const lineH = hasContent ? bottom - top : 0;
      const baseY = y - top; // the root baseline, from the content top
      const oy = box.bt + box.pt, ox = box.bl + box.pl;
      // place everything
      for (const p of placed) {
        const it = p.it;
        if (it.t === 'abs') { it.box.staticRef = box; it.box.staticX = ox + p.x; it.box.staticY = oy + y; continue; }
        if (it.t === 'br') {
          const bb = it.box;
          const owner = bb.parent;
          const e = owner && owner !== box ? boxesOn.get(owner) : undefined;
          const m = e ? e.m : this.fonts.metrics(bb.cs);
          bb.frags = [{ x: ox + p.x, y: oy + baseY + (e ? e.base : 0) - m.ascent, w: 0, h: m.ascent + m.descent, line: lineNo }];
          bb.ref = box;
          continue;
        }
        if (it.t === 'atomic') {
          const b = it.box;
          b.x = ox + p.x + b.ml; b.y = oy + y + (p.tTop - top) + b.mt; b.ref = box;
          this.relative(b, cw, undefined);
          continue;
        }
        const tb = it.tb;
        const owner = tb.parent;
        const e = owner && owner !== box ? boxesOn.get(owner) : undefined;
        const m = e ? e.m : this.fonts.metrics(tb.cs);
        const base = e ? e.base : 0;
        const fy = oy + baseY + base - m.ascent;
        if (!tb.frags) tb.frags = [];
        const last = tb.frags[tb.frags.length - 1];
        if (last && last.line === lineNo && Math.abs(last.x + last.w - (ox + p.x)) < 0.01) { last.w += it.w; last.text += it.s; }
        else tb.frags.push({ x: ox + p.x, y: fy, w: it.w, h: m.ascent + m.descent, text: it.s, line: lineNo, base: oy + baseY + base });
        tb.ref = box;
      }
      // inline box fragments on this line
      for (const [b, e] of boxesOn) {
        const sx = b._first ? b._fx : x0 - 0;
        const ex = b._closed ? b._ex : x;
        const fx = b._first ? sx : x0;
        b.frags.push({ x: ox + fx, y: oy + baseY + e.base - e.m.ascent - b.pt - b.bt, w: Math.max(0, ex - fx), h: e.m.ascent + e.m.descent + b.pt + b.pb + b.bt + b.bb, line: lineNo, first: !!b._first, last: !!b._closed });
        b.ref = box;
        b._first = false; b._closed = false;
      }
      if (hasContent) {
        if (box.fb === undefined) box.fb = oy + baseY;
        box.lb = oy + baseY;
      }
      y += lineH;
      lineNo++;
    }
    for (const b of this.inlineBoxes(box)) this.relativeFrags(b, cw);
    return y;
  }
  relativeFrags(b, cw) {
    const cs = b.cs;
    if (cs.position !== 'relative') return;
    const l = used(cs.left, cw), r = used(cs.right, cw), t = used(cs.top, undefined), bo = used(cs.bottom, undefined);
    const dx = l !== undefined ? l : (r !== undefined ? -r : 0), dy = t !== undefined ? t : (bo !== undefined ? -bo : 0);
    if (!dx && !dy) return;
    const move = (x) => {
      if (x.frags) for (const f of x.frags) { f.x += dx; f.y += dy; }
      for (const k of x.kids) { if (k.atomic) { k.x += dx; k.y += dy; } else if (k.kind === 'text' || k.kind === 'inline') move(k); }
    };
    move(b);
  }
  inlineBoxes(root, reset) {
    const out = [];
    const walk = (b) => { for (const k of b.kids) if (k.kind === 'inline' && !k.atomic && !k.abs) { out.push(k); walk(k); } else if (reset && (k.kind === 'text' || k.kind === 'br')) k.frags = []; };
    walk(root);
    return out;
  }
  canBreakBefore(c) {
    const it = c.items[0];
    return !(it && it.t === 'w' && !it.wrap && false) && c.items.some((x) => x.t !== 'close');
  }
  splitChunk(c, firstAvail) {
    const parts = [];
    for (const it of c.items) {
      if (it.t !== 'w') { parts.push({ items: [it], w: it.w, trail: it.t === 's' ? it.w : 0, content: it.t === 'atomic' }); continue; }
      for (const ch of it.s) { const w = this.textW(it.cs, ch); parts.push({ items: [{ t: 'w', s: ch, tb: it.tb, cs: it.cs, w, wrap: true }], w, trail: 0, content: true }); }
    }
    return parts;
  }
  // the offset of an inline box's baseline from its parent's, for vertical-align
  valign(va, pcs, pm, m, lh) {
    if (va === 'baseline' || va === undefined) return 0;
    if (typeof va === 'number') return -va;
    if (typeof va === 'object') { const v = used(va, lh); return v === undefined ? 0 : -v; }
    switch (va) {
      case 'sub': return pcs.fontSize / 5 + 1;
      case 'super': return -(pcs.fontSize / 3 + 1);
      case 'middle': return m ? -(pm.xh / 2) + (m.ascent - m.descent) / 2 : 0;
      case 'text-top': return m ? -(pm.ascent - m.ascent) : 0;
      case 'text-bottom': return m ? pm.descent - m.descent : 0;
    }
    return 0;
  }

  // ------------------------------------------------------------------------------------------------- replaced
  // the border-box size of a replaced element; cbW for percentage widths; W when the width is already decided
  replacedSize(b, cbW, W) {
    const el = b.el, cs = b.cs, tag = el.tag;
    this.edges(b, cbW === undefined ? 0 : cbW);
    let iw = 300, ih = 150;
    const type = (el.getAttribute('type') || 'text').toLowerCase();
    const m = this.fonts.metrics(cs);
    if (tag === 'canvas') { iw = Number(el.getAttribute('width')) || 300; ih = Number(el.getAttribute('height')) || 150; if (el.width) { iw = el.width; ih = el.height; } }
    else if (tag === 'svg') { iw = Number(el.getAttribute('width')) || 300; ih = Number(el.getAttribute('height')) || 150; }
    else if (tag === 'img') { iw = Number(el.getAttribute('width')) || 0; ih = Number(el.getAttribute('height')) || 0; }
    else if (tag === 'input') {
      if (type === 'checkbox' || type === 'radio') { iw = 13; ih = 13; }
      else if (type === 'range') { iw = 129; ih = 16; }
      else { iw = Math.round(cs.fontSize * 0.55 * 20 + 2); ih = this.lineHeightOf(cs, m); if (cs.lineHeight === 'normal') ih = m.normal; }
    } else if (tag === 'select') {
      let widest = 0;
      for (const o of el.querySelectorAll('option')) widest = Math.max(widest, this.textW(cs, o.textContent));
      iw = widest + 24; ih = m.normal + 2; // a drop-down list's own inner padding, 1px above and below
    } else if (tag === 'textarea') {
      const rows = Number(el.getAttribute('rows')) || 2, cols = Number(el.getAttribute('cols')) || 20;
      iw = cols * cs.fontSize * 0.6 + 2; ih = rows * this.lineHeightOf(cs, m);
    }
    const he = this.hEdges(b), ve = this.vEdges(b);
    const border = cs.boxSizing === 'border-box';
    const ratio = cs.aspectRatio !== 'auto' ? cs.aspectRatio : (iw && ih ? iw / ih : 0);
    let w = W !== undefined ? W - he : undefined;
    if (w === undefined) { const s = used(cs.width, cbW); if (s !== undefined) w = border ? s - he : s; }
    let h;
    { const s = used(cs.height, undefined); if (s !== undefined) h = border ? s - ve : s; }
    const sized = tag === 'canvas' || tag === 'svg' || tag === 'img';
    if (w === undefined && h === undefined) { w = iw; h = ih; }
    else if (w === undefined) w = sized && ratio ? h * ratio : iw;
    else if (h === undefined) h = sized && ratio && (tag !== 'svg' || cs.aspectRatio !== 'auto' || el.hasAttribute('height')) ? w / ratio : (sized ? (tag === 'svg' ? ih : w / (ratio || 1)) : ih);
    // min/max
    const box = { w: w + he, h: h + ve };
    box.w = this.clampW(b, box.w, cbW);
    const minH = used(cs.minHeight, undefined);
    if (minH !== undefined) box.h = Math.max(box.h, border ? minH : minH + ve);
    const maxH = used(cs.maxHeight, undefined);
    if (maxH !== undefined) box.h = Math.min(box.h, border ? maxH : maxH + ve);
    return box;
  }

  // -------------------------------------------------------------------------------------------------- flexbox
  flexItems(box) { return box.kids.filter((k) => !k.abs && k.kind !== 'text'); }
  flexIntrinsic(box) {
    const row = !box.cs.flexDirection.startsWith('column');
    const items = this.flexItems(box);
    const gap = typeof box.cs.columnGap === 'number' ? box.cs.columnGap : 0;
    let mn = 0, mx = 0;
    for (const k of items) {
      const m = this.intrinsic(k);
      const mar = (typeof k.cs.marginLeft === 'number' ? k.cs.marginLeft : 0) + (typeof k.cs.marginRight === 'number' ? k.cs.marginRight : 0);
      let kmin = m.min, kmax = m.max;
      // a fixed flex-basis is its max-content contribution in a row
      if (row && typeof k.cs.flexBasis === 'number') { const fb = k.cs.boxSizing === 'border-box' ? k.cs.flexBasis : k.cs.flexBasis + this.hEdges(k); kmax = Math.max(kmin, fb); if (k.cs.flexShrink === 0) kmin = Math.max(kmin, fb); }
      if (row) { mx += kmax + mar; if (box.cs.flexWrap === 'nowrap') mn += kmin + mar; else mn = Math.max(mn, kmin + mar); }
      else { mx = Math.max(mx, kmax + mar); mn = Math.max(mn, kmin + mar); }
    }
    if (row && items.length > 1) { mx += gap * (items.length - 1); if (box.cs.flexWrap === 'nowrap') mn += gap * (items.length - 1); }
    return { min: mn, max: mx };
  }
  layoutFlex(box, cw, ch, cbH) {
    const cs = box.cs;
    const row = !cs.flexDirection.startsWith('column');
    const reverse = cs.flexDirection.endsWith('reverse');
    const wrap = cs.flexWrap !== 'nowrap';
    const items = this.flexItems(box);
    const mainGap = row ? (typeof cs.columnGap === 'number' ? cs.columnGap : used(cs.columnGap, cw) || 0) : (typeof cs.rowGap === 'number' ? cs.rowGap : 0);
    const crossGap = row ? (typeof cs.rowGap === 'number' ? cs.rowGap : 0) : (typeof cs.columnGap === 'number' ? cs.columnGap : used(cs.columnGap, cw) || 0);
    let mainSize = row ? cw : ch;
    // the main size limits of a column container with an auto height
    const maxMain = row ? undefined : (() => { const s = this.sizeOf(box, cs.maxHeight, cbH, false); return s === undefined ? undefined : s - this.vEdges(box); })();
    const minMain = row ? undefined : (() => { const s = this.sizeOf(box, cs.minHeight, cbH, false); return s === undefined ? undefined : s - this.vEdges(box); })();
    for (const k of items) {
      k.flexItem = true;
      this.edges(k, cw);
      const kc = k.cs;
      const mainE = row ? this.hEdges(k) : this.vEdges(k);
      const border = kc.boxSizing === 'border-box';
      // the flex base size (content box)
      let fb = kc.flexBasis;
      if (fb === 'auto') fb = row ? kc.width : kc.height;
      let base = used(fb, mainSize);
      if (base !== undefined && (fb === kc.flexBasis ? border : border)) base = Math.max(0, base - mainE);
      if (base !== undefined && fb !== kc.flexBasis && !border) base = used(fb, mainSize);
      if (base === undefined || fb === 'content' || fb === 'max-content') {
        if (row) base = this.intrinsic(k).max - mainE;
        else { const W = this.flexCrossW(k, cw); this.layoutContents(k, W, undefined, undefined); base = k.h - mainE; }
      }
      k.fbase = Math.max(0, base);
      // min and max main sizes (content box); auto min = the content's min size unless it scrolls
      const minV = row ? kc.minWidth : kc.minHeight, maxV = row ? kc.maxWidth : kc.maxHeight;
      let mn;
      if (minV === 'auto') {
        if (kc.overflowX !== 'visible' && row || kc.overflowY !== 'visible' && !row || (row ? kc.overflowX : kc.overflowY) === 'clip') mn = 0;
        else {
          let content;
          if (row) content = this.intrinsic(k).min - mainE;
          else { const W = this.flexCrossW(k, cw); this.layoutContents(k, W, undefined, undefined); content = k.contentH; }
          const specd = used(row ? kc.width : kc.height, mainSize);
          if (specd !== undefined) content = Math.min(content, border ? specd - mainE : specd);
          const mxs = used(maxV, mainSize);
          if (mxs !== undefined) content = Math.min(content, border ? mxs - mainE : mxs);
          mn = Math.max(0, content);
        }
      } else { const v = used(minV, mainSize); mn = v === undefined ? 0 : Math.max(0, border ? v - mainE : v); }
      let mx = used(maxV, mainSize);
      mx = mx === undefined ? Infinity : Math.max(0, border ? mx - mainE : mx);
      k.fmin = mn; k.fmax = Math.max(mn, mx);
      k.fhypo = Math.min(Math.max(k.fbase, mn), k.fmax);
      k.mainE = mainE;
      k.mainM = row ? k.ml + k.mr : k.mt + k.mb;
    }
    // lines
    const lines = [];
    {
      let cur = [], used0 = 0;
      for (const k of items) {
        const outer = k.fhypo + k.mainE + k.mainM;
        if (wrap && cur.length && mainSize !== undefined && used0 + mainGap + outer > mainSize + 0.001) { lines.push(cur); cur = []; used0 = 0; }
        used0 += (cur.length ? mainGap : 0) + outer;
        cur.push(k);
      }
      if (cur.length || !lines.length) lines.push(cur);
    }
    if (mainSize === undefined) {
      let biggest = 0;
      for (const ln of lines) { let s = 0; for (const k of ln) s += k.fhypo + k.mainE + k.mainM; s += mainGap * Math.max(0, ln.length - 1); biggest = Math.max(biggest, s); }
      mainSize = biggest;
      if (maxMain !== undefined) mainSize = Math.min(mainSize, maxMain);
      if (minMain !== undefined) mainSize = Math.max(mainSize, minMain);
    }
    // resolve the flexible lengths
    for (const ln of lines) this.flexResolve(ln, mainSize, mainGap);
    // cross sizes
    const crossSize = row ? ch : cw;
    const lineInfo = [];
    for (const ln of lines) {
      let cross = 0, maxAbove = 0, maxBelow = 0;
      for (const k of ln) {
        const al = this.alignSelf(k, box);
        if (row) {
          const W = k.fmain + k.mainE;
          this.layoutContents(k, W, undefined, undefined);
        } else {
          const W = this.flexCrossW(k, cw, al === 'stretch');
          this.layoutContents(k, W, k.fmain + k.mainE, mainSize);
        }
        const outer = row ? k.h + k.mt + k.mb : k.w + k.ml + k.mr;
        if (al === 'baseline' && row) {
          const b = (k.fb !== undefined ? k.fb : k.h) + k.mt;
          k.fbl = b;
          maxAbove = Math.max(maxAbove, b); maxBelow = Math.max(maxBelow, outer - b);
        } else cross = Math.max(cross, outer);
      }
      cross = Math.max(cross, maxAbove + maxBelow);
      lineInfo.push({ cross, maxAbove });
    }
    if (lines.length === 1 && crossSize !== undefined) lineInfo[0].cross = crossSize;
    // align-content: stretch spreads leftover cross space over the lines when the container's cross size is known
    if (lines.length > 1 && crossSize !== undefined) {
      let sum = crossGap * (lines.length - 1);
      for (const li of lineInfo) sum += li.cross;
      const free = crossSize - sum;
      const ac = cs.alignContent;
      if (free > 0 && (ac === 'normal' || ac === 'stretch')) for (const li of lineInfo) li.cross += free / lines.length;
    }
    // stretch, then place
    let crossPos = 0;
    let total = 0;
    for (let li = 0; li < lines.length; li++) {
      const ln = lines[li], info = lineInfo[li];
      for (const k of ln) {
        const al = this.alignSelf(k, box);
        const kc = k.cs;
        const crossAuto = row ? kc.height === 'auto' : kc.width === 'auto';
        const autoMargins = row ? (kc.marginTop === 'auto' || kc.marginBottom === 'auto') : (kc.marginLeft === 'auto' || kc.marginRight === 'auto');
        if (al === 'stretch' && crossAuto && !autoMargins) {
          if (row) {
            let H = info.cross - k.mt - k.mb;
            H = this.clampH(k, H, crossSize);
            if (Math.abs(H - k.h) > 0.001) this.layoutContents(k, k.w, H, undefined);
          } else {
            let W = info.cross - k.ml - k.mr;
            W = this.clampW(k, W, cw);
            if (Math.abs(W - k.w) > 0.001) this.layoutContents(k, W, k.fmain + k.mainE, mainSize);
          }
        }
      }
      // main axis
      let used0 = mainGap * Math.max(0, ln.length - 1);
      for (const k of ln) used0 += (row ? k.w : k.h) + k.mainM;
      let free = mainSize - used0;
      let autoCount = 0;
      for (const k of ln) {
        const kc = k.cs;
        if (row) { if (kc.marginLeft === 'auto') autoCount++; if (kc.marginRight === 'auto') autoCount++; }
        else { if (kc.marginTop === 'auto') autoCount++; if (kc.marginBottom === 'auto') autoCount++; }
      }
      let pos = 0, between = mainGap;
      if (autoCount && free > 0) {
        const each = free / autoCount;
        for (const k of ln) {
          const kc = k.cs;
          if (row) { if (kc.marginLeft === 'auto') k.ml = each; if (kc.marginRight === 'auto') k.mr = each; }
          else { if (kc.marginTop === 'auto') k.mt = each; if (kc.marginBottom === 'auto') k.mb = each; }
        }
        free = 0;
      } else {
        const jc = cs.justifyContent;
        const n = ln.length;
        if (jc === 'flex-end' || jc === 'end' || jc === 'right') pos = free;
        else if (jc === 'center') pos = free / 2;
        else if (jc === 'space-between') { if (n > 1 && free > 0) between += free / (n - 1); }
        else if (jc === 'space-around') { if (free > 0) { pos = free / n / 2; between += free / n; } else pos = free / 2; }
        else if (jc === 'space-evenly') { if (free > 0) { pos = free / (n + 1); between += free / (n + 1); } else pos = free / 2; }
        if (reverse) pos = free - pos;
      }
      const order = reverse ? ln.slice().reverse() : ln;
      if (reverse) pos = jcReversePos(cs.justifyContent, free, pos);
      for (const k of order) {
        const al = this.alignSelf(k, box);
        const outerCross = row ? k.h + k.mt + k.mb : k.w + k.ml + k.mr;
        let c = 0;
        const kc = k.cs;
        const mStart = row ? kc.marginTop === 'auto' : kc.marginLeft === 'auto', mEnd = row ? kc.marginBottom === 'auto' : kc.marginRight === 'auto';
        const cfree = info.cross - outerCross;
        if ((mStart || mEnd) && cfree > 0) { if (mStart && mEnd) c = cfree / 2; else if (mStart) c = cfree; }
        else if (al === 'flex-end' || al === 'end' || al === 'self-end') c = cfree;
        else if (al === 'center') c = cfree / 2;
        else if (al === 'baseline' && row) c = info.maxAbove - k.fbl;
        if (row) {
          k.x = box.bl + box.pl + pos + k.ml;
          k.y = box.bt + box.pt + crossPos + c + k.mt;
          pos += k.ml + k.w + k.mr + between;
        } else {
          k.y = box.bt + box.pt + pos + k.mt;
          k.x = box.bl + box.pl + crossPos + c + k.ml;
          pos += k.mt + k.h + k.mb + between;
        }
        k.ref = box;
        this.relative(k, cw, ch);
      }
      crossPos += info.cross + crossGap;
      total += info.cross + (li ? crossGap : 0);
    }
    // baselines: the first item's (one aligned by baseline first, if any)
    box.fb = undefined; box.lb = undefined;
    const firstLine = lines[0] || [];
    let src = firstLine.find((k) => this.alignSelf(k, box) === 'baseline') || firstLine[0];
    if (src) box.fb = src.y + (src.fb !== undefined ? src.fb : src.h);
    if (!row && src) {
      for (const k of items) if (k.fb !== undefined) { box.fb = k.y + k.fb; break; }
    }
    const lastK = items[items.length - 1];
    box.lb = box.fb;
    if (!row && lastK) box.lb = lastK.y + (lastK.lb !== undefined ? lastK.lb : lastK.h);
    if (box.fb !== undefined) box.fb -= 0;
    return row ? total : mainSize;
  }
  flexCrossW(k, cw, stretch) {
    // the border-box width of an item in a column container
    const spec = this.sizeOf(k, k.cs.width, cw, true);
    if (spec !== undefined) return this.clampW(k, spec, cw);
    const avail = Math.max(0, cw - k.ml - k.mr);
    const al = k.parent ? this.alignSelf(k, k.parent) : 'stretch';
    if (stretch || al === 'stretch') return this.clampW(k, avail, cw);
    return this.clampW(k, this.shrinkToFit(k, avail), cw);
  }
  alignSelf(k, box) {
    let a = k.cs.alignSelf;
    if (a === 'auto') a = box.cs.alignItems;
    if (a === 'normal') a = 'stretch';
    if (a === 'start' || a === 'self-start') a = 'flex-start';
    if (a === 'end' || a === 'self-end') a = 'flex-end';
    if (a === 'first baseline') a = 'baseline';
    return a;
  }
  flexResolve(ln, mainSize, gap) {
    let sumHypo = gap * Math.max(0, ln.length - 1);
    for (const k of ln) sumHypo += k.fhypo + k.mainE + k.mainM;
    const growing = sumHypo < mainSize;
    for (const k of ln) {
      k.frozen = false;
      k.target = k.fbase;
      const f = growing ? k.cs.flexGrow : k.cs.flexShrink;
      if (f === 0 || (growing && k.fbase > k.fhypo) || (!growing && k.fbase < k.fhypo)) { k.frozen = true; k.target = k.fhypo; }
    }
    const initialFree = (() => {
      let s = gap * Math.max(0, ln.length - 1);
      for (const k of ln) s += (k.frozen ? k.target : k.fbase) + k.mainE + k.mainM;
      return mainSize - s;
    })();
    for (let guard = 0; guard < 20; guard++) {
      const unfrozen = ln.filter((k) => !k.frozen);
      if (!unfrozen.length) break;
      let s = gap * Math.max(0, ln.length - 1);
      for (const k of ln) s += (k.frozen ? k.target : k.fbase) + k.mainE + k.mainM;
      let free = mainSize - s;
      let sumF = 0;
      for (const k of unfrozen) sumF += growing ? k.cs.flexGrow : k.cs.flexShrink;
      if (sumF < 1) { const lim = initialFree * sumF; if (Math.abs(lim) < Math.abs(free)) free = lim; }
      if (growing) for (const k of unfrozen) k.target = k.fbase + (sumF > 0 ? free * k.cs.flexGrow / sumF : 0);
      else {
        let sumScaled = 0;
        for (const k of unfrozen) sumScaled += k.cs.flexShrink * k.fbase;
        for (const k of unfrozen) k.target = k.fbase + (sumScaled > 0 ? free * (k.cs.flexShrink * k.fbase) / sumScaled : 0);
      }
      let totalV = 0;
      for (const k of unfrozen) {
        const c = Math.min(Math.max(k.target, k.fmin), k.fmax);
        k.viol = c - k.target;
        totalV += k.viol;
        k.target = c;
      }
      if (Math.abs(totalV) < 0.0001) { for (const k of unfrozen) k.frozen = true; break; }
      for (const k of unfrozen) if ((totalV > 0 && k.viol > 0) || (totalV < 0 && k.viol < 0)) k.frozen = true;
    }
    for (const k of ln) k.fmain = Math.max(0, k.target);
  }

  // ------------------------------------------------------------------------------------------------------ grid
  // the column tracks: [{ min, max }] with an auto-fill/fit repeat expanded for the space available
  gridColumns(box, cw) {
    const cs = box.cs;
    const gap = typeof cs.columnGap === 'number' ? cs.columnGap : (used(cs.columnGap, cw) || 0);
    const tpl = cs.gridTemplateColumns;
    if (tpl === 'none') return { tracks: [{ min: 'auto', max: 'auto' }], gap, autoFit: false };
    const out = [];
    let autoFit = false;
    for (const t of tpl) {
      if (t.rep === undefined) { out.push(t); continue; }
      let n = t.rep;
      if (typeof n !== 'number') {
        autoFit = n === 'auto-fit';
        // as many repetitions as fit, at the tracks' fixed sizes
        let one = 0;
        for (const x of t.list) { const v = typeof x.max === 'number' || (x.max && x.max.pct !== undefined) ? used(x.max, cw) : used(x.min, cw); one += v === undefined ? 0 : v; }
        let fixedOther = 0;
        for (const x of tpl) if (x.rep === undefined) { const v = used(x.max, cw); fixedOther += v === undefined ? 0 : v + gap; }
        const per = one + gap * t.list.length;
        n = cw === undefined || per <= 0 ? 1 : Math.max(1, Math.floor((cw - fixedOther + gap) / per));
      }
      for (let i = 0; i < n; i++) for (const x of t.list) out.push(x);
    }
    return { tracks: out, gap, autoFit };
  }
  gridPlace(box, items, ncols) {
    // auto placement, row by row; an item with a definite column start goes there
    const occ = [];
    const taken = (r, c) => occ[r] && occ[r][c];
    const take = (r, c) => { if (!occ[r]) occ[r] = []; occ[r][c] = true; };
    let cr = 0, cc = 0;
    for (const k of items) {
      const kc = k.cs;
      let start = kc.gridColumnStart, end = kc.gridColumnEnd;
      let span = 1, col = undefined;
      const line = (v) => (v < 0 ? ncols + 1 + v + 1 : v);
      if (typeof start === 'number') {
        col = line(start) - 1;
        if (typeof end === 'number') span = Math.max(1, line(end) - 1 - col);
        else if (end && end.span) span = end.span;
      } else if (start && start.span) span = start.span;
      else if (typeof end === 'number') { const e = line(end) - 1; span = 1; col = Math.max(0, e - 1); }
      else if (end && end.span) span = end.span;
      span = Math.min(span, ncols);
      if (col !== undefined) {
        col = Math.max(0, Math.min(col, ncols - span));
        let r = (col < cc) ? cr + 1 : cr;
        if (typeof kc.gridColumnStart === 'number' && typeof kc.gridColumnEnd === 'number' && col === 0 && span === ncols) r = cc === 0 ? cr : cr + 1;
        while (true) { let ok = true; for (let c = col; c < col + span; c++) if (taken(r, c)) ok = false; if (ok) break; r++; }
        for (let c = col; c < col + span; c++) take(r, c);
        k.gr = r; k.gc = col; k.gspan = span;
        cr = r; cc = col + span;
      } else {
        for (;;) {
          if (cc + span > ncols) { cr++; cc = 0; }
          let ok = true;
          for (let c = cc; c < cc + span; c++) if (taken(cr, c)) ok = false;
          if (ok) break;
          cc++;
        }
        for (let c = cc; c < cc + span; c++) take(cr, c);
        k.gr = cr; k.gc = cc; k.gspan = span;
        cc += span;
      }
    }
    let rows = 0;
    for (const k of items) rows = Math.max(rows, k.gr + 1);
    return rows;
  }
  gridSizes(box, cw, tracks, gap, items, autoFit, intrinsicOnly) {
    const n = tracks.length;
    const base = new Array(n).fill(0), limit = new Array(n).fill(0), fr = new Array(n).fill(0);
    const contrib = (k, kind) => { const m = this.intrinsic(k); const mar = this.marginsFixed(k); return (kind === 'min' ? m.min : m.max) + mar; };
    const usedCols = new Array(n).fill(false);
    for (const k of items) for (let c = k.gc; c < k.gc + k.gspan; c++) usedCols[c] = true;
    for (let i = 0; i < n; i++) {
      const t = tracks[i];
      const minF = t.min, maxF = t.max;
      const fixedMin = typeof minF === 'number' || (minF && minF.pct !== undefined) ? used(minF, cw) : undefined;
      const fixedMax = typeof maxF === 'number' || (maxF && maxF.pct !== undefined) ? used(maxF, cw) : undefined;
      if (maxF && maxF.fr !== undefined) fr[i] = maxF.fr;
      // min track sizing
      if (fixedMin !== undefined) base[i] = fixedMin;
      else {
        let v = 0;
        for (const k of items) if (k.gc === i && k.gspan === 1) v = Math.max(v, minF === 'max-content' ? contrib(k, 'max') : contrib(k, 'min'));
        base[i] = v;
      }
      if (fixedMax !== undefined) limit[i] = Math.max(fixedMax, base[i]);
      else if (fr[i]) limit[i] = Infinity;
      else {
        let v = 0;
        for (const k of items) if (k.gc === i && k.gspan === 1) v = Math.max(v, maxF === 'min-content' ? contrib(k, 'min') : contrib(k, 'max'));
        limit[i] = Math.max(v, base[i]);
      }
      if (autoFit && !usedCols[i]) { base[i] = 0; limit[i] = 0; fr[i] = 0; }
    }
    // spanning items: grow the tracks they span (spread over non-fixed ones) to fit their min-content
    for (const k of items) {
      if (k.gspan <= 1) continue;
      const need = contrib(k, 'min');
      let have = gap * (k.gspan - 1);
      for (let c = k.gc; c < k.gc + k.gspan; c++) have += base[c];
      if (need > have) {
        const flex = [];
        for (let c = k.gc; c < k.gc + k.gspan; c++) if (typeof tracks[c].min !== 'number') flex.push(c);
        const list = flex.length ? flex : [k.gc];
        for (const c of list) base[c] += (need - have) / list.length;
      }
    }
    const gaps = gap * Math.max(0, n - 1);
    let collapsed = 0;
    if (autoFit) for (let i = 0; i < n; i++) if (!usedCols[i]) collapsed++;
    const gapsUsed = gap * Math.max(0, n - collapsed - 1);
    if (intrinsicOnly) return { base, limit, fr, gaps: gapsUsed };
    const sizes = base.slice();
    let free = (cw === undefined ? 0 : cw) - gapsUsed;
    for (const s of sizes) free -= s;
    // grow non-flexible tracks to their limits
    if (free > 0) {
      const growable = [];
      for (let i = 0; i < n; i++) if (!fr[i] && limit[i] > sizes[i]) growable.push(i);
      let guard = 0;
      while (free > 0.001 && growable.length && guard++ < 50) {
        const each = free / growable.length;
        for (let j = growable.length - 1; j >= 0; j--) {
          const i = growable[j];
          const add = Math.min(each, limit[i] - sizes[i]);
          sizes[i] += add; free -= add;
          if (sizes[i] >= limit[i] - 0.001) growable.splice(j, 1);
        }
      }
    }
    // flexible tracks share what is left
    let sumFr = 0;
    for (let i = 0; i < n; i++) sumFr += fr[i];
    if (sumFr > 0) {
      let space = (cw === undefined ? 0 : cw) - gapsUsed;
      for (let i = 0; i < n; i++) if (!fr[i]) space -= sizes[i];
      const flexible = [];
      for (let i = 0; i < n; i++) if (fr[i]) flexible.push(i);
      let frSize = 0;
      for (let guard = 0; guard < 20; guard++) {
        let sf = 0, sp = space;
        for (const i of flexible) sf += fr[i];
        frSize = sf > 0 ? Math.max(0, sp) / Math.max(1, sf) : 0;
        if (sf < 1) frSize = Math.max(0, sp) / 1;
        let changed = false;
        for (let j = flexible.length - 1; j >= 0; j--) {
          const i = flexible[j];
          if (base[i] > frSize * fr[i]) { sizes[i] = base[i]; space -= base[i]; flexible.splice(j, 1); changed = true; }
        }
        if (!changed) break;
      }
      for (const i of flexible) sizes[i] = Math.max(base[i], frSize * fr[i]);
    }
    return { sizes, gapsUsed, usedCols };
  }
  marginsFixed(k) { return (typeof k.cs.marginLeft === 'number' ? k.cs.marginLeft : 0) + (typeof k.cs.marginRight === 'number' ? k.cs.marginRight : 0); }
  gridIntrinsic(box) {
    const items = this.flexItems(box);
    const g = this.gridColumns(box, undefined);
    this.gridPlace(box, items, g.tracks.length);
    const s = this.gridSizes(box, undefined, g.tracks, g.gap, items, g.autoFit, true);
    let mn = s.gaps, mx = s.gaps;
    for (let i = 0; i < s.base.length; i++) { mn += s.base[i]; mx += s.limit[i] === Infinity ? s.base[i] : s.limit[i]; }
    // flexible tracks size to their items' max-content
    for (let i = 0; i < s.base.length; i++) if (s.fr[i]) { let v = 0; for (const k of items) if (k.gc === i && k.gspan === 1) v = Math.max(v, this.intrinsic(k).max + this.marginsFixed(k)); mx += Math.max(0, v - s.base[i]); }
    return { min: mn, max: Math.max(mn, mx) };
  }
  layoutGrid(box, cw, ch) {
    const cs = box.cs;
    const items = this.flexItems(box);
    for (const k of items) { k.gridItem = true; this.edges(k, cw); }
    const g = this.gridColumns(box, cw);
    const ncols = g.tracks.length;
    const nrows = this.gridPlace(box, items, ncols);
    const { sizes, usedCols } = this.gridSizes(box, cw, g.tracks, g.gap, items, g.autoFit, false);
    const rowGap = typeof cs.rowGap === 'number' ? cs.rowGap : (used(cs.rowGap, ch) || 0);
    // column positions (collapsed auto-fit tracks take no gap)
    const colX = [];
    let x = 0;
    for (let i = 0; i < ncols; i++) {
      colX.push(x);
      x += sizes[i];
      if (!g.autoFit || usedCols[i]) x += g.gap;
    }
    const spanW = (k) => { let w = 0; for (let c = k.gc; c < k.gc + k.gspan; c++) w += sizes[c]; let gp = 0; for (let c = k.gc; c < k.gc + k.gspan - 1; c++) if (!g.autoFit || usedCols[c]) gp += g.gap; return w + gp; };
    const justify = (k) => { let j = k.cs.justifySelf; if (j === 'auto') j = cs.justifyItems; if (j === 'normal' || j === 'legacy') j = 'stretch'; return j; };
    const alignG = (k) => { let a = k.cs.alignSelf; if (a === 'auto') a = cs.alignItems; if (a === 'normal') a = 'stretch'; return a; };
    // lay items out at their area's width to learn the row heights
    const rowH = new Array(nrows).fill(0);
    for (const k of items) {
      const areaW = spanW(k);
      const j = justify(k);
      const spec = this.sizeOf(k, k.cs.width, areaW, true);
      let W;
      if (spec !== undefined) W = this.clampW(k, spec, areaW);
      else if (j === 'stretch') W = this.clampW(k, Math.max(0, areaW - k.ml - k.mr), areaW);
      else W = this.clampW(k, this.shrinkToFit(k, Math.max(0, areaW - k.ml - k.mr)), areaW);
      this.layoutContents(k, W, undefined, undefined);
      k.areaW = areaW;
      if (k.gspan >= 1) rowH[k.gr] = Math.max(rowH[k.gr], k.h + k.mt + k.mb);
    }
    // a definite height with fr/auto rows: rows stay at content height (grid-template-rows is not used by the screens)
    const rowY = [];
    let y = 0;
    for (let r = 0; r < nrows; r++) { rowY.push(y); y += rowH[r] + (r < nrows - 1 ? rowGap : 0); }
    let total = y;
    // a lone row in a grid with a definite height fills it (place-items: center inside a sized box)
    if (ch !== undefined && nrows === 1 && cs.gridTemplateRows === 'none') { rowH[0] = Math.max(rowH[0], ch); total = Math.max(total, ch); }
    if (ch !== undefined && nrows === 0) total = 0;
    for (const k of items) {
      const a = alignG(k);
      const areaH = rowH[k.gr];
      if (a === 'stretch' && k.cs.height === 'auto' && k.cs.marginTop !== 'auto' && k.cs.marginBottom !== 'auto') {
        const H = this.clampH(k, areaH - k.mt - k.mb, undefined);
        if (Math.abs(H - k.h) > 0.001) this.layoutContents(k, k.w, H, undefined);
      }
      const j = justify(k);
      let dx = 0, dy = 0;
      const freeX = k.areaW - k.w - k.ml - k.mr, freeY = areaH - k.h - k.mt - k.mb;
      if (k.cs.marginLeft === 'auto' && k.cs.marginRight === 'auto') dx = freeX / 2;
      else if (j === 'center') dx = freeX / 2;
      else if (j === 'end' || j === 'flex-end' || j === 'right') dx = freeX;
      if (a === 'center') dy = freeY / 2;
      else if (a === 'end' || a === 'flex-end') dy = freeY;
      k.x = box.bl + box.pl + colX[k.gc] + k.ml + dx;
      k.y = box.bt + box.pt + rowY[k.gr] + k.mt + dy;
      k.ref = box;
      this.relative(k, cw, ch);
    }
    box.fb = undefined;
    const first = items.find((k) => k.gr === 0);
    if (first) box.fb = first.y + (first.fb !== undefined ? first.fb : first.h);
    box.lb = box.fb;
    box.gridCols = sizes;
    return total;
  }

  // ----------------------------------------------------------------------------------------------------- tables
  tableRows(box) {
    const rows = [];
    const groups = { head: [], body: [], foot: [] };
    for (const k of box.kids) {
      if (k.abs || k.kind === 'text') continue;
      if (k.inner === 'rowgroup') { const d = k.cs.display; (d === 'table-header-group' ? groups.head : d === 'table-footer-group' ? groups.foot : groups.body).push(k); }
      else if (k.inner === 'row') groups.body.push(k);
    }
    for (const g of [...groups.head, ...groups.body, ...groups.foot]) {
      if (g.inner === 'row') { rows.push({ row: g, group: undefined }); continue; }
      for (const r of g.kids) if (r.inner === 'row') rows.push({ row: r, group: g });
    }
    return rows;
  }
  tableGrid(box) {
    const rows = this.tableRows(box);
    const grid = [];
    let ncols = 0;
    const spanned = [];
    rows.forEach((rw, ri) => {
      let c = 0;
      rw.cells = [];
      for (const cell of rw.row.kids) {
        if (cell.inner !== 'cell') continue;
        while (spanned[ri] && spanned[ri][c]) c++;
        const span = Math.max(1, Number(cell.el && cell.el.getAttribute('colspan')) || 1);
        const rspan = Math.max(1, Number(cell.el && cell.el.getAttribute('rowspan')) || 1);
        cell.col = c; cell.span = span; cell.rspan = rspan; cell.rowI = ri;
        for (let r = ri + 1; r < ri + rspan; r++) { if (!spanned[r]) spanned[r] = []; for (let x = c; x < c + span; x++) spanned[r][x] = true; }
        rw.cells.push(cell);
        c += span;
      }
      ncols = Math.max(ncols, c);
    });
    return { rows, ncols, collapse: box.cs.borderCollapse === 'collapse' };
  }
  // collapsed borders: each cell edge takes the wider of the two borders that meet there (the table's own too)
  collapseBorders(box, T) {
    if (!T.collapse) return;
    const at = (ri, c) => { const rw = T.rows[ri]; if (!rw) return undefined; for (const cell of rw.cells) if (c >= cell.col && c < cell.col + cell.span) return cell; return undefined; };
    for (let ri = 0; ri < T.rows.length; ri++) {
      for (const cell of T.rows[ri].cells) {
        const cs = cell.cs;
        cell.collapse = true;
        let t = cs.borderTopWidth, b = cs.borderBottomWidth, l = cs.borderLeftWidth, r = cs.borderRightWidth;
        const up = at(ri - 1, cell.col), down = at(ri + cell.rspan, cell.col), left = cell.col > 0 ? at(ri, cell.col - 1) : undefined, right = at(ri, cell.col + cell.span);
        if (up) t = Math.max(t, up.cs.borderBottomWidth); else t = Math.max(t, box.cs.borderTopWidth);
        if (down) b = Math.max(b, down.cs.borderTopWidth); else b = Math.max(b, box.cs.borderBottomWidth);
        if (left) l = Math.max(l, left.cs.borderRightWidth); else l = Math.max(l, box.cs.borderLeftWidth);
        if (right) r = Math.max(r, right.cs.borderLeftWidth); else r = Math.max(r, box.cs.borderRightWidth);
        // a cell holds half of each border it shares (the start half rounded down)
        cell.cbt = Math.floor(t / 2); cell.cbb = b - Math.floor(b / 2); cell.cbl = Math.floor(l / 2); cell.cbr = r - Math.floor(r / 2);
        if (!up) cell.cbt = Math.floor(t / 2);
        if (!down) cell.cbb = b - Math.floor(b / 2);
      }
    }
  }
  tableIntrinsic(box) {
    const T = this.tableGrid(box);
    this.collapseBorders(box, T);
    const { colMin, colMax, spacing } = this.tableCols(box, T);
    let mn = spacing * (T.ncols + 1), mx = mn;
    for (let i = 0; i < T.ncols; i++) { mn += colMin[i]; mx += colMax[i]; }
    this.edges(box, 0);
    const e = T.collapse ? this.tableOuterBorders(box, T) : this.hEdges(box);
    return { min: mn + e, max: mx + e };
  }
  tableOuterBorders(box, T) { return box.pl + box.pr; }
  tableCols(box, T) {
    const colMin = new Array(T.ncols).fill(0), colMax = new Array(T.ncols).fill(0);
    const spacing = T.collapse ? 0 : (typeof box.cs.borderSpacing === 'number' ? box.cs.borderSpacing : 0);
    const multi = [];
    for (const rw of T.rows) for (const cell of rw.cells) {
      const m = this.intrinsic(cell);
      if (cell.span === 1) { colMin[cell.col] = Math.max(colMin[cell.col], m.min); colMax[cell.col] = Math.max(colMax[cell.col], m.max); }
      else multi.push([cell, m]);
    }
    for (const [cell, m] of multi) {
      let smin = spacing * (cell.span - 1), smax = smin;
      for (let c = cell.col; c < cell.col + cell.span; c++) { smin += colMin[c]; smax += colMax[c]; }
      if (m.min > smin) for (let c = cell.col; c < cell.col + cell.span; c++) colMin[c] += (m.min - smin) / cell.span;
      if (m.max > smax) {
        const tot = smax - spacing * (cell.span - 1);
        for (let c = cell.col; c < cell.col + cell.span; c++) colMax[c] += tot > 0 ? (m.max - smax) * colMax[c] / tot : (m.max - smax) / cell.span;
      }
    }
    for (let i = 0; i < T.ncols; i++) colMax[i] = Math.max(colMax[i], colMin[i]);
    return { colMin, colMax, spacing };
  }
  tableWidth(box, avail) {
    const m = this.intrinsic(box);
    return Math.min(Math.max(m.min, avail), m.max);
  }
  layoutTable(box, cw) {
    const T = this.tableGrid(box);
    this.collapseBorders(box, T);
    for (const rw of T.rows) for (const cell of rw.cells) cell._mm = undefined;
    const { colMin, colMax, spacing } = this.tableCols(box, T);
    let sumMin = 0, sumMax = 0;
    for (let i = 0; i < T.ncols; i++) { sumMin += colMin[i]; sumMax += colMax[i]; }
    const avail = cw - spacing * (T.ncols + 1);
    const widths = new Array(T.ncols).fill(0);
    if (avail >= sumMax) {
      const extra = avail - sumMax;
      for (let i = 0; i < T.ncols; i++) widths[i] = colMax[i] + (sumMax > 0 ? extra * colMax[i] / sumMax : extra / T.ncols);
    } else if (avail >= sumMin) {
      const r = sumMax > sumMin ? (avail - sumMin) / (sumMax - sumMin) : 0;
      for (let i = 0; i < T.ncols; i++) widths[i] = colMin[i] + (colMax[i] - colMin[i]) * r;
    } else for (let i = 0; i < T.ncols; i++) widths[i] = colMin[i];
    const colX = [];
    let x = box.bl + box.pl + spacing;
    for (let i = 0; i < T.ncols; i++) { colX.push(x); x += widths[i] + spacing; }
    if (T.collapse) { box.bl = 0; box.br = 0; box.bt = 0; box.bb = 0; }
    let y = box.bt + box.pt + spacing;
    for (const rw of T.rows) {
      let h = 0;
      for (const cell of rw.cells) {
        let W = -spacing;
        for (let c = cell.col; c < cell.col + cell.span; c++) W += widths[c] + spacing;
        this.edges(cell, cw);
        this.layoutContents(cell, W, undefined, undefined);
        h = Math.max(h, cell.h);
      }
      const spec = used(rw.row.cs.height, undefined);
      if (spec !== undefined) h = Math.max(h, spec);
      for (const cell of rw.cells) {
        // vertical alignment of the cell's content in the row
        const va = cell.cs.verticalAlign;
        const extra = h - cell.h;
        if (extra > 0.001) {
          const dy = va === 'top' ? 0 : va === 'bottom' ? extra : va === 'baseline' ? 0 : extra / 2;
          this.layoutContents(cell, cell.w, h, undefined);
          this.shiftContent(cell, dy);
        }
        cell.x = colX[cell.col]; cell.y = y; cell.ref = box;
      }
      rw.row.y = y; rw.row.x = box.bl + box.pl + spacing; rw.row.w = x - spacing - rw.row.x; rw.row.h = h; rw.row.ref = box;
      for (const cell of rw.cells) { cell.x -= rw.row.x; cell.y -= rw.row.y; cell.ref = rw.row; }
      y += h + spacing;
    }
    // row groups span their rows
    for (const k of box.kids) if (k.inner === 'rowgroup') {
      const rs = T.rows.filter((r) => r.group === k);
      if (!rs.length) { k.x = 0; k.y = 0; k.w = 0; k.h = 0; k.ref = box; continue; }
      k.x = rs[0].row.x; k.y = rs[0].row.y; k.w = rs[0].row.w; k.h = rs[rs.length - 1].row.y + rs[rs.length - 1].row.h - k.y; k.ref = box;
      for (const r of rs) { r.row.x -= k.x; r.row.y -= k.y; r.row.ref = k; }
    }
    box.fb = undefined;
    if (T.rows.length) { const c0 = T.rows[0].cells[0]; if (c0 && c0.fb !== undefined) box.fb = this.offsetIn(c0, box).y + c0.fb; }
    box.lb = box.fb;
    return y - box.bt - box.pt;
  }
  shiftContent(b, dy) {
    for (const k of b.kids) {
      if (k.abs) continue;
      if (k.frags) for (const f of k.frags) f.y += dy;
      if ((k.kind === 'block' || k.atomic) && k.ref === b) k.y += dy;
      if (k.kind === 'inline' && !k.atomic) this.shiftContent(k, dy);
    }
    if (b.fb !== undefined) b.fb += dy;
    if (b.lb !== undefined) b.lb += dy;
  }

  // ------------------------------------------------------------------------------------------ placed boxes
  cbOf(b) {
    if (b.cs.position === 'fixed') {
      for (let p = b.parent; p && p !== this.icb; p = p.parent) if (p.cs.transform !== 'none') return p;
      return this.icb;
    }
    for (let p = b.parent; p && p !== this.icb; p = p.parent) if (p.cs.position !== 'static' || p.cs.transform !== 'none') { if (p.kind === 'inline' && !p.atomic) continue; return p; }
    return this.icb;
  }
  layoutAbsKids(cb) {
    // the placed boxes whose containing block this is, found under it in the tree
    const list = [];
    const walk = (b) => {
      for (const k of b.kids) {
        if (k.abs) { if (this.cbOf(k) === cb) list.push(k); else if (k.cs.position === 'fixed' && cb === this.icb && this.cbOf(k) === this.icb) list.push(k); }
        // placed boxes under another containing block belong to it
        if (k.abs || (k.cs.position !== 'static' && k !== cb) || k.cs.transform !== 'none') { if (cb === this.icb) { /* fixed ones further down */ } continue; }
        walk(k);
      }
    };
    if (cb === this.icb) { if (this.root) { if (this.root.abs) list.push(this.root); walkFixed(this.root, list, this); } }
    else walk(cb);
    cb.absKids = list;
    for (const k of list) this.layoutAbs(k, cb);
  }
  layoutAbs(b, cb) {
    const cs = b.cs;
    // the containing block's padding box
    const cbW = cb === this.icb ? this.vw : cb.w - cb.bl - cb.br;
    const cbH = cb === this.icb ? this.vh : cb.h - cb.bt - cb.bb;
    const ox = cb === this.icb ? 0 : cb.bl, oy = cb === this.icb ? 0 : cb.bt;
    this.edges(b, cbW);
    const L = used(cs.left, cbW), R = used(cs.right, cbW), T = used(cs.top, cbH), B = used(cs.bottom, cbH);
    // the static position, in the containing block's padding-box coordinates
    let sx = 0, sy = 0;
    if (b.staticRef) { const o = this.offsetIn(b.staticRef, cb); sx = o.x + b.staticX - ox; sy = o.y + b.staticY - oy; }
    const autoML = cs.marginLeft === 'auto', autoMR = cs.marginRight === 'auto';
    const mlv = autoML ? 0 : b.ml, mrv = autoMR ? 0 : b.mr;
    let W = this.sizeOf(b, cs.width, cbW, true);
    let x;
    if (W === undefined) {
      if (L !== undefined && R !== undefined) W = cbW - L - R - mlv - mrv;
      else if (b.inner === 'replaced') W = this.replacedSize(b, cbW).w;
      else W = this.shrinkToFit(b, Math.max(0, cbW - (L !== undefined ? L : (R !== undefined ? R : sx)) - mlv - mrv - (L !== undefined && R === undefined ? 0 : 0)));
    }
    W = this.clampW(b, W, cbW);
    if (L === undefined && R === undefined) { x = sx + mlv; b.ml = mlv; b.mr = mrv; }
    else if (L !== undefined && R !== undefined && (autoML || autoMR) && cs.width !== 'auto') {
      const free = cbW - L - R - W;
      if (autoML && autoMR) { b.ml = free / 2; b.mr = free / 2; } else if (autoML) b.ml = free - mrv; else b.mr = free - mlv;
      x = L + b.ml;
    } else if (L !== undefined) { b.ml = mlv; b.mr = mrv; x = L + mlv; }
    else { b.ml = mlv; b.mr = mrv; x = cbW - R - mrv - W; }
    // height
    let H = this.sizeOf(b, cs.height, cbH, false);
    if (H === undefined && T !== undefined && B !== undefined && b.inner !== 'replaced') H = this.clampH(b, cbH - T - B - (cs.marginTop === 'auto' ? 0 : b.mt) - (cs.marginBottom === 'auto' ? 0 : b.mb), cbH);
    else if (H !== undefined) H = this.clampH(b, H, cbH);
    if (b.inner === 'replaced') { const s = this.replacedSize(b, cbW, W); b.w = s.w; b.h = s.h; this.layoutContents(b, W, s.h, cbH); }
    else this.layoutContents(b, W, H, cbH);
    const Hd = b.h;
    let y;
    const mt = cs.marginTop === 'auto' ? 0 : b.mt, mb = cs.marginBottom === 'auto' ? 0 : b.mb;
    if (T === undefined && B === undefined) y = sy + mt;
    else if (T !== undefined && B !== undefined && (cs.marginTop === 'auto' || cs.marginBottom === 'auto') && cs.height !== 'auto') {
      const free = cbH - T - B - Hd;
      if (cs.marginTop === 'auto' && cs.marginBottom === 'auto') { b.mt = free / 2; b.mb = free / 2; } else if (cs.marginTop === 'auto') b.mt = free - mb; else b.mb = free - mt;
      y = T + b.mt;
    } else if (T !== undefined) { b.mt = mt; y = T + mt; }
    else { b.mb = mb; y = cbH - B - mb - Hd; }
    b.x = ox + x; b.y = oy + y;
    b.ref = cb;
  }
  // the offset of box b's border box from box a's (a an ancestor in ref terms)
  offsetIn(b, a) {
    let x = 0, y = 0;
    for (let p = b; p && p !== a; p = p.ref) { x += p.x; y += p.y; if (!p.ref) break; }
    return { x, y };
  }

  // ------------------------------------------------------------------------------------------------- overflow
  overflowOf(box) {
    // scrollable overflow: the boxes inside, relative to the padding box, plus the end padding
    let right = box.w - box.bl - box.br, bottom = box.h - box.bt - box.bb;
    const pw = right, ph = bottom;
    const visit = (b, dx, dy) => {
      for (const k of b.kids) {
        if (k.kind === 'text') { if (k.frags) for (const f of k.frags) { right = Math.max(right, dx + f.x + f.w - box.bl); bottom = Math.max(bottom, dy + f.y + f.h - box.bt); } continue; }
        if (k.kind === 'inline' && !k.atomic) { if (k.frags) for (const f of k.frags) { right = Math.max(right, dx + f.x + f.w - box.bl); } visit(k, dx, dy); continue; }
        if (k.ref !== b && !(k.kind === 'br')) { if (k.ref === box || k.abs) { /* placed relative to box */ } }
        if (k.kind === 'br') continue;
        if (k.abs && this.cbOf(k) !== box && !this.insideCb(k, box)) continue;
        const kx = (k.ref === box ? 0 : dx) + k.x, ky = (k.ref === box ? 0 : dy) + k.y;
        // a scroll container's scrollable area takes in its in-flow children's end margins too
        const endM = !k.abs && ((box.scroll && k.ref === box) || k.atomic);
        right = Math.max(right, kx + k.w + (endM ? Math.max(0, k.mr) : 0) - box.bl);
        bottom = Math.max(bottom, ky + k.h + (endM ? Math.max(0, k.mb) : 0) - box.bt);
        if (!k.scroll && k.cs.overflowX === 'visible' && k.cs.overflowY === 'visible') visit(k, kx, ky);
      }
    };
    visit(box, 0, 0);
    if (box.scroll) {
      // the end padding counts after in-flow content
      const contentBottom = box.bt + box.pt + (box.contentH || 0) + box.pb - box.bt;
      bottom = Math.max(bottom, contentBottom);
    }
    box.sw = Math.max(pw, right);
    box.sh = Math.max(ph, bottom);
    box.cw2 = pw; box.ch2 = ph;
  }
  insideCb(k, box) { for (let p = this.cbOf(k); p; p = p.parent) if (p === box) return true; return false; }

  // ------------------------------------------------------------------------------------------- answers to the page
  // where an element's border box is on screen (getBoundingClientRect), with scrolling and transforms
  rectOf(el) {
    const b = el._box;
    if (!b) return { x: 0, y: 0, width: 0, height: 0, left: 0, top: 0, right: 0, bottom: 0 };
    let rects;
    const flowInline = (b.kind === 'inline' && !b.atomic) || b.kind === 'br';
    if (flowInline && b.frags) {
      if (!b.frags.length) rects = [{ x: 0, y: 0, w: 0, h: 0 }];
      else rects = b.frags.map((f) => ({ x: f.x, y: f.y, w: f.w, h: f.h }));
    } else rects = [{ x: 0, y: 0, w: b.w, h: b.h }];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const self = flowInline ? b.ref : b;
    const base = flowInline;
    for (const r of rects) {
      const pts = [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]];
      for (const p of pts) {
        const q = this.toPage(base ? self : b, p[0], p[1], !base);
        x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]);
      }
    }
    return { x: x0, y: y0, width: x1 - x0, height: y1 - y0, left: x0, top: y0, right: x1, bottom: y1 };
  }
  // maps a point in box b's border-box coordinates to the page, through each box's transform and scroll
  toPage(b, x, y, ownTransform) {
    let px = x, py = y;
    for (let p = b; p && p !== this.icb; p = p.ref) {
      if ((ownTransform || p !== b) && p.cs.transform !== 'none') { const q = this.applyTransform(p, px, py); px = q[0]; py = q[1]; }
      px += p.x; py += p.y;
      const r = p.ref;
      if (r && r.scroll && r.el && !(p.abs && this.cbOf(p) !== r)) { px -= r.el._scrollLeft || 0; py -= r.el._scrollTop || 0; }
      if (!r) break;
    }
    return [px, py];
  }
  applyTransform(b, x, y) {
    const t = b.cs.transform;
    const o = (b.cs.transformOrigin || '50% 50%').split(/\s+/);
    const ox = originPart(o[0], b.w), oy = originPart(o[1] || '50%', b.h);
    // the functions apply right to left to the point
    let px = x - ox, py = y - oy;
    for (let i = t.length - 1; i >= 0; i--) {
      const f = t[i];
      if (f.f === 'translate') { px += used(f.a[0], b.w) || 0; py += used(f.a[1], b.h) || 0; }
      else if (f.f === 'scale') { px *= f.a[0]; py *= f.a[1]; }
      else if (f.f === 'rotate') { const r = f.a[0] * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); const nx = px * c - py * s, ny = px * s + py * c; px = nx; py = ny; }
    }
    return [px + ox, py + oy];
  }
  metrics(el) {
    const b = el._box;
    if (!b || (b.kind === 'inline' && !b.atomic) || b.kind === 'br') return { clientWidth: 0, clientHeight: 0, scrollWidth: 0, scrollHeight: 0 };
    let cw = b.w - b.bl - b.br;
    const ch = b.h - b.bt - b.bb;
    // a text field reports the width of its inner editor (its content box) as Chromium does
    if (b.el.tag === 'input' && !/^(checkbox|radio|range|button|submit|reset|color|file|image)$/i.test(b.el.getAttribute('type') || '')) { cw -= b.pl + b.pr; return { clientWidth: cw, clientHeight: ch, scrollWidth: cw, scrollHeight: ch }; }
    return { clientWidth: cw, clientHeight: ch, scrollWidth: b.sw || cw, scrollHeight: b.sh || ch };
  }
}
function originPart(s, size) {
  if (s === 'left' || s === 'top') return 0;
  if (s === 'right' || s === 'bottom') return size;
  if (s === 'center') return size / 2;
  if (s.endsWith('%')) return parseFloat(s) * size / 100;
  return parseFloat(s) || 0;
}
function jcReversePos(jc, free, pos) { return pos; }
// fixed boxes anywhere under the root whose containing block is the viewport
function walkFixed(b, list, L) {
  for (const k of b.kids) {
    if (k.abs && L.cbOf(k) === L.icb) list.push(k);
    walkFixed(k, list, L);
  }
}
