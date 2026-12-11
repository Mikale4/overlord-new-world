// Stylesheets for the Roblox web engine (tools/roblox/js/web): parsing CSS text, @media, the cascade (origin,
// importance, specificity, order, inline styles), custom properties and var(), inheritance, and each element's
// computed style, which layout.js lays out and the painter draws. Written for css/game.css and the browser's own
// defaults for the elements the game's screens use; a declaration it cannot read is dropped, as a browser drops one.
//
// Values: null and undefined are the same thing once translated to Luau, so nothing here gives null a meaning of its
// own: a parser returns undefined for "invalid" and a keyword string ('none', 'auto'...) for the keywords.
// Lengths after computing are a number (px), a string keyword ('auto'), or an object layout.js resolves against a
// percentage base with used(): { px, pct } (a sum such as calc(100% - 8px)), { fn: 'min'|'max'|'clamp', args },
// { op, a, b } (anything else calc can make).
import { parseSelectorList, matchSel } from './selector.js';

const isSpace = (c) => c === 32 || c === 9 || c === 10 || c === 13 || c === 12;
const isDigit = (c) => c >= 48 && c <= 57;
const isAlpha = (c) => (c >= 65 && c <= 90) || (c >= 97 && c <= 122);

export function stripComments(t) {
  let out = '', i = 0;
  for (;;) {
    const a = t.indexOf('/*', i);
    if (a < 0) { out += t.slice(i); break; }
    out += t.slice(i, a);
    const b = t.indexOf('*/', a + 2);
    if (b < 0) break;
    i = b + 2;
  }
  return out;
}

// splits at a character (by code) outside parentheses, brackets and quotes
export function splitTop(text, code) {
  const out = [];
  let depth = 0, q = 0, start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (q) { if (c === 92) i++; else if (c === q) q = 0; continue; }
    if (c === 34 || c === 39) q = c;
    else if (c === 40 || c === 91) depth++;
    else if (c === 41 || c === 93) depth--;
    else if (c === code && depth === 0) { out.push(text.slice(start, i)); start = i + 1; }
  }
  out.push(text.slice(start));
  return out;
}

// the value's words at the top level: a function call or a quoted string is one word; '/' and ',' are words of their own
export function words(s) {
  const out = [];
  let i = 0;
  const n = s.length;
  while (i < n) {
    const c = s.charCodeAt(i);
    if (isSpace(c)) { i++; continue; }
    if (c === 47 || c === 44) { out.push(s[i]); i++; continue; }
    let j = i, depth = 0, q = 0;
    while (j < n) {
      const d = s.charCodeAt(j);
      if (q) { if (d === 92) j++; else if (d === q) q = 0; j++; continue; }
      if (d === 34 || d === 39) { q = d; j++; continue; }
      if (d === 40) depth++;
      else if (d === 41) depth--;
      else if (depth === 0 && (isSpace(d) || d === 47 || d === 44)) break;
      j++;
    }
    out.push(s.slice(i, j));
    i = j;
  }
  return out;
}

function closeParen(t, i) { // index of the ')' matching the '(' at i
  let depth = 0, q = 0;
  for (let k = i; k < t.length; k++) {
    const c = t.charCodeAt(k);
    if (q) { if (c === 92) k++; else if (c === q) q = 0; continue; }
    if (c === 34 || c === 39) q = c;
    else if (c === 40) depth++;
    else if (c === 41) { depth--; if (depth === 0) return k; }
  }
  return -1;
}

// "name(args)" as a whole word → { name, args }, else undefined
function fnCall(w) {
  const p = w.indexOf('(');
  if (p <= 0 || w.charCodeAt(w.length - 1) !== 41) return undefined;
  if (closeParen(w, p) !== w.length - 1) return undefined;
  return { name: w.slice(0, p).toLowerCase(), args: w.slice(p + 1, w.length - 1) };
}

// ------------------------------------------------------------------------------------------------------- colours
const NAMED = {
  transparent: [0, 0, 0, 0], black: [0, 0, 0, 1], white: [255, 255, 255, 1], red: [255, 0, 0, 1], green: [0, 128, 0, 1],
  blue: [0, 0, 255, 1], gray: [128, 128, 128, 1], grey: [128, 128, 128, 1], silver: [192, 192, 192, 1], yellow: [255, 255, 0, 1],
  orange: [255, 165, 0, 1], purple: [128, 0, 128, 1], gold: [255, 215, 0, 1], lime: [0, 255, 0, 1], navy: [0, 0, 128, 1],
  maroon: [128, 0, 0, 1], teal: [0, 128, 128, 1], aqua: [0, 255, 255, 1], cyan: [0, 255, 255, 1], fuchsia: [255, 0, 255, 1],
  magenta: [255, 0, 255, 1], olive: [128, 128, 0, 1], brown: [165, 42, 42, 1], pink: [255, 192, 203, 1], crimson: [220, 20, 60, 1],
  darkred: [139, 0, 0, 1], darkgreen: [0, 100, 0, 1], lightgray: [211, 211, 211, 1], lightgrey: [211, 211, 211, 1],
  darkgray: [169, 169, 169, 1], darkgrey: [169, 169, 169, 1], dimgray: [105, 105, 105, 1], whitesmoke: [245, 245, 245, 1],
  tan: [210, 180, 140, 1], wheat: [245, 222, 179, 1], khaki: [240, 230, 140, 1], salmon: [250, 128, 114, 1], coral: [255, 127, 80, 1],
  tomato: [255, 99, 71, 1], orangered: [255, 69, 0, 1], goldenrod: [218, 165, 32, 1], firebrick: [178, 34, 34, 1],
  skyblue: [135, 206, 235, 1], steelblue: [70, 130, 180, 1], royalblue: [65, 105, 225, 1], violet: [238, 130, 238, 1],
  indigo: [75, 0, 130, 1], beige: [245, 245, 220, 1], ivory: [255, 255, 240, 1], linen: [250, 240, 230, 1], chocolate: [210, 105, 30, 1],
  // system colours, as Chromium gives them under color-scheme: dark (game.css sets it on :root)
  canvas: [18, 18, 18, 1], canvastext: [255, 255, 255, 1], field: [59, 59, 59, 1], fieldtext: [255, 255, 255, 1],
  buttonface: [107, 107, 107, 1], buttontext: [255, 255, 255, 1], buttonborder: [107, 107, 107, 1], linktext: [158, 158, 255, 1],
  graytext: [128, 128, 128, 1], highlight: [153, 200, 255, 1], highlighttext: [0, 0, 0, 1],
};
const colorCache = new Map();
function rgba(r, g, b, a) { return { r, g, b, a }; }
function hexVal(s, i, n) { return parseInt(s.slice(i, i + n), 16) * (n === 1 ? 17 : 1); }
function channel(w, scale) { // '255', '50%', 'none'
  w = w.trim();
  if (w.endsWith('%')) return parseFloat(w) * scale / 100;
  const v = parseFloat(w);
  return isNaN(v) ? undefined : v;
}
function hue2rgb(p, q, t) {
  if (t < 0) t += 1; if (t > 1) t -= 1;
  if (t < 1 / 6) return p + (q - p) * 6 * t;
  if (t < 1 / 2) return q;
  if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
  return p;
}
// a colour: { r, g, b, a } (0-255, alpha 0-1), the string 'currentcolor', or undefined
export function parseColor(s) {
  s = s.trim();
  const hit = colorCache.get(s);
  if (hit !== undefined) return hit;
  const v = parseColorRaw(s.toLowerCase());
  if (v !== undefined) { if (colorCache.size > 4000) colorCache.clear(); colorCache.set(s, v); }
  return v;
}
function parseColorRaw(s) {
  if (s === 'currentcolor') return 'currentcolor';
  if (s.charCodeAt(0) === 35) { // #
    const h = s.slice(1);
    if (!/^[0-9a-f]+$/.test(h)) return undefined;
    if (h.length === 3 || h.length === 4) return rgba(hexVal(h, 0, 1), hexVal(h, 1, 1), hexVal(h, 2, 1), h.length === 4 ? hexVal(h, 3, 1) / 255 : 1);
    if (h.length === 6 || h.length === 8) return rgba(hexVal(h, 0, 2), hexVal(h, 2, 2), hexVal(h, 4, 2), h.length === 8 ? hexVal(h, 6, 2) / 255 : 1);
    return undefined;
  }
  const f = fnCall(s);
  if (f) {
    let parts = f.args.indexOf(',') >= 0 ? f.args.split(',') : f.args.replace('/', ' / ').split(/\s+/).filter((x) => x !== '');
    let alpha = 1;
    const slash = parts.indexOf('/');
    if (slash >= 0) { alpha = channel(parts[slash + 1], 1); parts = parts.slice(0, slash); }
    else if (parts.length === 4) { alpha = channel(parts[3], 1); parts = parts.slice(0, 3); }
    if (parts.length !== 3 || alpha === undefined) return undefined;
    if (f.name === 'rgb' || f.name === 'rgba') {
      const r = channel(parts[0], 255), g = channel(parts[1], 255), b = channel(parts[2], 255);
      if (r === undefined || g === undefined || b === undefined) return undefined;
      return rgba(clamp255(r), clamp255(g), clamp255(b), clamp01(alpha));
    }
    if (f.name === 'hsl' || f.name === 'hsla') {
      const hh = ((parseFloat(parts[0]) % 360) + 360) % 360 / 360, ss = channel(parts[1], 1), ll = channel(parts[2], 1);
      if (isNaN(hh) || ss === undefined || ll === undefined) return undefined;
      const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss, p = 2 * ll - q;
      return rgba(Math.round(hue2rgb(p, q, hh + 1 / 3) * 255), Math.round(hue2rgb(p, q, hh) * 255), Math.round(hue2rgb(p, q, hh - 1 / 3) * 255), clamp01(alpha));
    }
    return undefined;
  }
  const n = NAMED[s];
  return n ? rgba(n[0], n[1], n[2], n[3]) : undefined;
}
function clamp255(v) { return Math.max(0, Math.min(255, Math.round(v))); }
function clamp01(v) { return Math.max(0, Math.min(1, v)); }
export const TRANSPARENT = rgba(0, 0, 0, 0);

// --------------------------------------------------------------------------------------------- lengths and calc()
const UNITS = { px: 1, em: 1, rem: 1, '%': 1, vw: 1, vh: 1, vmin: 1, vmax: 1, dvh: 1, svh: 1, lvh: 1, dvw: 1, svw: 1, lvw: 1, ex: 1, ch: 1, pt: 1, pc: 1, in: 1, cm: 1, mm: 1, q: 1 };
const ABS = { pt: 4 / 3, pc: 16, in: 96, cm: 96 / 2.54, mm: 96 / 25.4, q: 96 / 101.6 };

// reads a number with an optional unit at p.i; → number (px or unitless), { u, v }, or undefined
function readNumber(p) {
  const s = p.s, n = s.length;
  let i = p.i;
  const start = i;
  if (s[i] === '+' || s[i] === '-') i++;
  let digits = false;
  while (i < n && isDigit(s.charCodeAt(i))) { i++; digits = true; }
  if (s[i] === '.') { i++; while (i < n && isDigit(s.charCodeAt(i))) { i++; digits = true; } }
  if (!digits) return undefined;
  if ((s[i] === 'e' || s[i] === 'E') && (isDigit(s.charCodeAt(i + 1)) || ((s[i + 1] === '-' || s[i + 1] === '+') && isDigit(s.charCodeAt(i + 2))))) {
    i += 2;
    while (i < n && isDigit(s.charCodeAt(i))) i++;
  }
  const v = parseFloat(s.slice(start, i));
  const us = i;
  if (s[i] === '%') i++;
  else while (i < n && isAlpha(s.charCodeAt(i))) i++;
  const u = s.slice(us, i).toLowerCase();
  p.i = i;
  if (u === '' || u === 'px') return v;
  if (!UNITS[u]) return undefined;
  if (ABS[u]) return v * ABS[u];
  return { u, v };
}
function skipWs(p) { while (p.i < p.s.length && isSpace(p.s.charCodeAt(p.i))) p.i++; }
function calcSum(p) {
  let a = calcProd(p);
  if (a === undefined) return undefined;
  for (;;) {
    skipWs(p);
    const c = p.s[p.i];
    if (c !== '+' && c !== '-') return a;
    p.i++;
    const b = calcProd(p);
    if (b === undefined) return undefined;
    a = { op: c, a, b };
  }
}
function calcProd(p) {
  let a = calcAtom(p);
  if (a === undefined) return undefined;
  for (;;) {
    skipWs(p);
    const c = p.s[p.i];
    if (c !== '*' && c !== '/') return a;
    p.i++;
    const b = calcAtom(p);
    if (b === undefined) return undefined;
    a = { op: c, a, b };
  }
}
function calcAtom(p) {
  skipWs(p);
  const s = p.s, c = s.charCodeAt(p.i);
  if (c === 40) { // (
    p.i++;
    const v = calcSum(p);
    skipWs(p);
    if (v === undefined || s.charCodeAt(p.i) !== 41) return undefined;
    p.i++;
    return v;
  }
  if (isAlpha(c)) {
    let j = p.i;
    while (j < s.length && (isAlpha(s.charCodeAt(j)) || s[j] === '-')) j++;
    const name = s.slice(p.i, j).toLowerCase();
    if (s[j] !== '(') return undefined;
    const e = closeParen(s, j);
    if (e < 0) return undefined;
    const inner = s.slice(j + 1, e);
    p.i = e + 1;
    if (name === 'calc') return parseCalc(inner);
    if (name === 'min' || name === 'max' || name === 'clamp') {
      const args = [];
      for (const a of splitTop(inner, 44)) { const v = parseCalc(a); if (v === undefined) return undefined; args.push(v); }
      if (name === 'clamp' && args.length !== 3) return undefined;
      return { fn: name, args };
    }
    if (name === 'env') {
      const parts = splitTop(inner, 44);
      return { env: parts[0].trim(), fb: parts.length > 1 ? parseCalc(parts.slice(1).join(',')) : undefined };
    }
    return undefined;
  }
  return readNumber(p);
}
export function parseCalc(s) {
  const p = { s, i: 0 };
  const v = calcSum(p);
  skipWs(p);
  return v !== undefined && p.i >= s.length ? v : undefined;
}

const LEN_WORDS = new Set(['auto', 'none', 'normal', 'min-content', 'max-content', 'fit-content', 'thin', 'medium', 'thick', 'stretch']);
// a length as written → px number, { u, v }, a calc tree, a keyword, or undefined
export function parseLen(s) {
  s = s.trim();
  const lower = s.toLowerCase();
  if (LEN_WORDS.has(lower)) return lower;
  return parseCalc(s);
}

// linear sums: a number or { px, pct }
function lin(v) { return typeof v === 'number' ? { px: v, pct: 0 } : v; }
function mkLin(px, pct) { return pct === 0 ? px : { px, pct }; }
function isLin(v) { return typeof v === 'number' || (typeof v === 'object' && v.pct !== undefined); }

// computes a specified length with the element's context: font size, root font size, viewport, env()
export function computeLen(v, ctx) {
  if (typeof v === 'number' || typeof v === 'string' || v === undefined) return v;
  if (v.u !== undefined) {
    switch (v.u) {
      case 'em': return v.v * ctx.fs;
      case 'rem': return v.v * ctx.rfs;
      case '%': return { px: 0, pct: v.v };
      case 'vw': case 'dvw': case 'svw': case 'lvw': return v.v * ctx.vw / 100;
      case 'vh': case 'dvh': case 'svh': case 'lvh': return v.v * ctx.vh / 100;
      case 'vmin': return v.v * Math.min(ctx.vw, ctx.vh) / 100;
      case 'vmax': return v.v * Math.max(ctx.vw, ctx.vh) / 100;
      case 'ex': return v.v * ctx.fs * 0.5;
      case 'ch': return v.v * ctx.fs * 0.5;
    }
    return 0;
  }
  if (v.op !== undefined) {
    const a = computeLen(v.a, ctx), b = computeLen(v.b, ctx);
    if (isLin(a) && isLin(b)) {
      const la = lin(a), lb = lin(b);
      if (v.op === '+') return mkLin(la.px + lb.px, la.pct + lb.pct);
      if (v.op === '-') return mkLin(la.px - lb.px, la.pct - lb.pct);
      if (v.op === '*') {
        if (typeof b === 'number') return mkLin(la.px * b, la.pct * b);
        if (typeof a === 'number') return mkLin(lb.px * a, lb.pct * a);
      }
      if (v.op === '/' && typeof b === 'number' && b !== 0) return mkLin(la.px / b, la.pct / b);
    }
    return { op: v.op, a, b };
  }
  if (v.fn !== undefined) {
    const args = [];
    let allNum = true;
    for (const a of v.args) { const c = computeLen(a, ctx); args.push(c); if (typeof c !== 'number') allNum = false; }
    if (allNum) {
      if (v.fn === 'min') return Math.min(...args);
      if (v.fn === 'max') return Math.max(...args);
      return Math.max(args[0], Math.min(args[1], args[2]));
    }
    return { fn: v.fn, args };
  }
  if (v.env !== undefined) {
    const e = ctx.env[v.env];
    if (e !== undefined) return e;
    return v.fb !== undefined ? computeLen(v.fb, ctx) : 0;
  }
  return v;
}

// a computed length's used value against a percentage base (px), or undefined when it is 'auto'-like or needs a base
// that is not known (base undefined: a percentage of an indefinite size)
export function used(v, base) {
  if (typeof v === 'number') return v;
  if (v === undefined || typeof v === 'string') return undefined;
  if (v.pct !== undefined) return base === undefined ? undefined : v.px + base * v.pct / 100;
  if (v.fn !== undefined) {
    const a = [];
    for (const x of v.args) { const u = used(x, base); if (u === undefined) return undefined; a.push(u); }
    if (v.fn === 'min') return Math.min(...a);
    if (v.fn === 'max') return Math.max(...a);
    return Math.max(a[0], Math.min(a[1], a[2]));
  }
  if (v.op !== undefined) {
    const a = used(v.a, base), b = used(v.b, base);
    if (a === undefined || b === undefined) return undefined;
    if (v.op === '+') return a + b;
    if (v.op === '-') return a - b;
    if (v.op === '*') return a * b;
    return b === 0 ? 0 : a / b;
  }
  return undefined;
}
// does a computed length depend on its percentage base?
export function hasPct(v) {
  if (typeof v !== 'object') return false;
  if (v.pct !== undefined) return v.pct !== 0;
  if (v.fn !== undefined) { for (const a of v.args) if (hasPct(a)) return true; return false; }
  if (v.op !== undefined) return hasPct(v.a) || hasPct(v.b);
  return false;
}

// ------------------------------------------------------------------------------------------- strings and content
export function cssString(w) { // a quoted CSS string's text, escapes decoded
  const q = w[0];
  let s = w.slice(1, w.length - (w[w.length - 1] === q ? 1 : 0)), out = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c !== '\\') { out += c; continue; }
    let j = i + 1, hex = '';
    while (j < s.length && hex.length < 6 && /[0-9a-fA-F]/.test(s[j])) { hex += s[j]; j++; }
    if (hex) {
      out += String.fromCodePoint(parseInt(hex, 16));
      if (s[j] === ' ') j++;
      i = j - 1;
    } else if (j < s.length) { out += s[j]; i = j; }
  }
  return out;
}

// --------------------------------------------------------------------------------------------------- properties
// kind: how a value is read and computed. inh: inherited. init: the computed initial value.
// kinds: word (a keyword, lowercased), len (a length), bw (a border width), num, int (z-index, order), color,
// fsize, fweight, lh (line-height), ls (letter-spacing), family, imgs, layers, shadows, xf (transform), tracks,
// gline (a grid line), ratio, content, anim, valign
const P = {};
function def(names, kind, inh, init) { for (const n of names.split(' ')) P[n] = { kind, inh, init, key: toCamel(n) }; }
export function toCamel(n) { return n.replace(/-([a-z])/g, (_, c) => c.toUpperCase()); }

def('display', 'word', false, 'inline');
def('position', 'word', false, 'static');
def('box-sizing', 'word', false, 'content-box');
def('float', 'word', false, 'none');
def('top right bottom left', 'len', false, 'auto');
def('z-index order', 'int', false, 'auto');
def('width height min-width min-height', 'len', false, 'auto');
def('max-width max-height', 'len', false, 'none');
def('margin-top margin-right margin-bottom margin-left padding-top padding-right padding-bottom padding-left', 'len', false, 0);
def('border-top-width border-right-width border-bottom-width border-left-width', 'bw', false, 3);
def('border-top-style border-right-style border-bottom-style border-left-style', 'word', false, 'none');
def('border-top-color border-right-color border-bottom-color border-left-color', 'color', false, 'currentcolor');
def('border-top-left-radius border-top-right-radius border-bottom-right-radius border-bottom-left-radius', 'len', false, 0);
def('background-color', 'color', false, TRANSPARENT);
def('background-image background-position background-size background-repeat', 'layers', false, 'none');
def('background-clip', 'word', false, 'border-box');
def('color', 'color', true, rgba(255, 255, 255, 1));
def('opacity', 'num', false, 1);
def('visibility', 'word', true, 'visible');
def('overflow-x overflow-y', 'word', false, 'visible');
def('font-family', 'family', true, 'Times New Roman');
def('font-size', 'fsize', true, 16);
def('font-weight', 'fweight', true, 400);
def('font-style font-variant-numeric', 'word', true, 'normal');
def('line-height', 'lh', true, 'normal');
def('letter-spacing', 'ls', true, 0);
def('text-align', 'word', true, 'start');
def('text-indent', 'len', true, 0);
def('text-transform', 'word', true, 'none');
def('text-decoration-line', 'word', false, 'none');
def('text-decoration-style', 'word', false, 'solid');
def('text-decoration-color', 'color', false, 'currentcolor');
def('text-shadow', 'shadows', true, 'none');
def('box-shadow', 'shadows', false, 'none');
def('text-overflow', 'word', false, 'clip');
def('white-space', 'word', true, 'normal');
def('word-break overflow-wrap', 'word', true, 'normal');
def('vertical-align', 'valign', false, 'baseline');
def('list-style-type', 'word', true, 'disc');
def('list-style-position', 'word', true, 'outside');
def('border-collapse', 'word', true, 'separate');
def('border-spacing', 'len', true, 0);
def('table-layout', 'word', false, 'auto');
def('flex-direction', 'word', false, 'row');
def('flex-wrap', 'word', false, 'nowrap');
def('justify-content align-content align-items justify-items', 'word', false, 'normal');
def('align-self justify-self', 'word', false, 'auto');
def('flex-grow', 'num', false, 0);
def('flex-shrink', 'num', false, 1);
def('flex-basis', 'len', false, 'auto');
def('row-gap column-gap', 'len', false, 'normal');
def('grid-template-columns grid-template-rows', 'tracks', false, 'none');
def('grid-auto-flow', 'word', false, 'row');
def('grid-column-start grid-column-end grid-row-start grid-row-end', 'gline', false, 'auto');
def('aspect-ratio', 'ratio', false, 'auto');
def('transform', 'xf', false, 'none');
def('transform-origin', 'word', false, '50% 50%');
def('pointer-events', 'word', true, 'auto');
def('cursor', 'word', true, 'auto');
def('content', 'content', false, 'normal');
def('animation', 'anim', false, 'none');
def('scrollbar-width', 'word', false, 'auto');
def('resize', 'word', false, 'none');
def('object-fit', 'word', false, 'fill');
export const PROPS = P;
export const PROP_NAMES = Object.keys(P);

const ALIAS = { '-webkit-background-clip': 'background-clip', 'word-wrap': 'overflow-wrap', 'grid-gap': 'gap', 'grid-row-gap': 'row-gap', 'grid-column-gap': 'column-gap' };

const SIDES = ['top', 'right', 'bottom', 'left'];
function four(vals) { // 1-4 values → [t, r, b, l]
  if (vals.length === 1) return [vals[0], vals[0], vals[0], vals[0]];
  if (vals.length === 2) return [vals[0], vals[1], vals[0], vals[1]];
  if (vals.length === 3) return [vals[0], vals[1], vals[2], vals[1]];
  if (vals.length === 4) return vals;
  return undefined;
}

// --- parsing one longhand's value (no var() left in it) → the specified value, or undefined if invalid
const BORDER_STYLES = new Set(['none', 'hidden', 'solid', 'dashed', 'dotted', 'double', 'groove', 'ridge', 'inset', 'outset']);
export function parseValue(name, s) {
  const pd = P[name];
  if (!pd) return undefined;
  s = s.trim();
  if (s === '') return undefined;
  const lower = s.toLowerCase();
  if (lower === 'inherit' || lower === 'initial' || lower === 'unset' || lower === 'revert' || lower === 'revert-layer') return lower === 'revert-layer' ? 'revert' : lower;
  switch (pd.kind) {
    case 'word': return lower;
    case 'len': { const v = parseLen(s); return v; }
    case 'bw': {
      if (lower === 'thin') return 1;
      if (lower === 'medium') return 3;
      if (lower === 'thick') return 5;
      const v = parseLen(s);
      return typeof v === 'string' ? undefined : v;
    }
    case 'num': { const v = parseFloat(s); return isNaN(v) ? undefined : (s.endsWith('%') ? v / 100 : v); }
    case 'int': { if (lower === 'auto') return 'auto'; const v = parseInt(s, 10); return isNaN(v) ? undefined : v; }
    case 'color': return parseColor(s);
    case 'fsize': {
      const kw = FONT_KW[lower];
      if (kw !== undefined) return kw;
      if (lower === 'smaller' || lower === 'larger') return lower;
      const v = parseLen(s);
      return typeof v === 'string' ? undefined : v;
    }
    case 'fweight': {
      if (lower === 'normal') return 400;
      if (lower === 'bold') return 700;
      if (lower === 'bolder' || lower === 'lighter') return lower;
      const v = parseFloat(s);
      return isNaN(v) ? undefined : v;
    }
    case 'lh': {
      if (lower === 'normal') return 'normal';
      if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(s)) return { mul: parseFloat(s) };
      const v = parseLen(s);
      return typeof v === 'string' ? undefined : v;
    }
    case 'ls': { if (lower === 'normal') return 0; const v = parseLen(s); return typeof v === 'string' ? undefined : v; }
    case 'family': return s;
    case 'layers': return parseLayerList(name, s);
    case 'shadows': return lower === 'none' ? 'none' : parseShadows(s);
    case 'xf': return lower === 'none' ? 'none' : parseTransform(s);
    case 'tracks': return lower === 'none' ? 'none' : parseTracks(s);
    case 'gline': {
      if (lower === 'auto') return 'auto';
      const w = lower.split(/\s+/);
      if (w[0] === 'span') { const n = parseInt(w[1] || '1', 10); return isNaN(n) ? undefined : { span: n }; }
      const n = parseInt(lower, 10);
      return isNaN(n) ? undefined : n;
    }
    case 'ratio': {
      if (lower === 'auto') return 'auto';
      const parts = lower.replace('auto', '').split('/');
      const a = parseFloat(parts[0]), b = parts.length > 1 ? parseFloat(parts[1]) : 1;
      return isNaN(a) || isNaN(b) || b === 0 ? undefined : a / b;
    }
    case 'content': return parseContent(s);
    case 'anim': return lower === 'none' ? 'none' : parseAnimation(s);
    case 'valign': {
      if (/^[a-z-]+$/.test(lower)) return lower;
      const v = parseLen(s);
      return typeof v === 'string' ? undefined : v;
    }
  }
  return undefined;
}
const FONT_KW = { 'xx-small': 9, 'x-small': 10, small: 13, medium: 16, large: 18, 'x-large': 24, 'xx-large': 32, 'xxx-large': 48 };

// background-image/position/size/repeat as a list of layers
function parseLayerList(name, s) {
  const out = [];
  for (const part of splitTop(s, 44)) {
    const t = part.trim();
    if (name === 'background-image') { const g = parseImage(t); if (g === undefined) return undefined; out.push(g); }
    else out.push(t.toLowerCase());
  }
  return out;
}
// an image: 'none', or a gradient { type: 'linear'|'radial', angle, to, shape, stops: [{ c, p }] }
function parseImage(t) {
  const lower = t.toLowerCase();
  if (lower === 'none') return 'none';
  const f = fnCall(t);
  if (!f) return undefined;
  if (f.name === 'url') return { type: 'url', src: f.args.trim().replace(/^['"]|['"]$/g, '') };
  const linear = f.name === 'linear-gradient' || f.name === 'repeating-linear-gradient';
  const radial = f.name === 'radial-gradient' || f.name === 'repeating-radial-gradient';
  if (!linear && !radial) return undefined;
  const parts = splitTop(f.args, 44);
  const g = { type: linear ? 'linear' : 'radial', angle: 180, to: '', shape: '', stops: [] };
  let first = parts[0].trim();
  const firstLower = first.toLowerCase();
  if (linear) {
    if (firstLower.startsWith('to ')) { g.to = firstLower.slice(3).trim(); g.angle = SIDE_ANGLE[g.to] ?? 180; parts.shift(); }
    else {
      const m = /^(-?[\d.]+)(deg|turn|rad|grad)$/.exec(firstLower);
      if (m) {
        const v = parseFloat(m[1]);
        g.angle = m[2] === 'deg' ? v : m[2] === 'turn' ? v * 360 : m[2] === 'rad' ? v * 180 / Math.PI : v * 0.9;
        parts.shift();
      }
    }
  } else if (parseColor(words(first)[0]) === undefined) { g.shape = firstLower; parts.shift(); }
  for (const p of parts) {
    const w = words(p.trim());
    if (!w.length) continue;
    const c = parseColor(w[0]);
    if (c === undefined) {
      // a bare position (a colour hint) between stops
      const v = parseLen(w[0]);
      if (v !== undefined && typeof v !== 'string') { g.stops.push({ hint: v }); continue; }
      return undefined;
    }
    const st = { c, p: undefined };
    if (w.length > 1) { const v = parseLen(w[1]); if (v === undefined || typeof v === 'string') return undefined; st.p = v; }
    g.stops.push(st);
    if (w.length > 2) { const v = parseLen(w[2]); if (v === undefined || typeof v === 'string') return undefined; g.stops.push({ c, p: v }); }
  }
  return g.stops.length >= 1 ? g : undefined;
}
const SIDE_ANGLE = { top: 0, right: 90, bottom: 180, left: 270, 'top right': 45, 'right top': 45, 'bottom right': 135, 'right bottom': 135, 'bottom left': 225, 'left bottom': 225, 'top left': 315, 'left top': 315 };

// box-shadow / text-shadow → [{ x, y, blur, spread, c, inset }]
function parseShadows(s) {
  const out = [];
  for (const part of splitTop(s, 44)) {
    const sh = { x: 0, y: 0, blur: 0, spread: 0, c: 'currentcolor', inset: false };
    const lens = [];
    for (const w of words(part.trim())) {
      if (w.toLowerCase() === 'inset') { sh.inset = true; continue; }
      const c = parseColor(w);
      if (c !== undefined) { sh.c = c; continue; }
      const v = parseLen(w);
      if (v === undefined || typeof v === 'string') return undefined;
      lens.push(v);
    }
    if (lens.length < 2) return undefined;
    sh.x = lens[0]; sh.y = lens[1]; sh.blur = lens[2] ?? 0; sh.spread = lens[3] ?? 0;
    out.push(sh);
  }
  return out;
}

// transform → [{ f, a: [len...] }] with f one of translate, scale, rotate (degrees), skew (ignored by the painter)
function parseTransform(s) {
  const out = [];
  for (const w of words(s)) {
    const f = fnCall(w);
    if (!f) return undefined;
    const args = splitTop(f.args, 44).map((x) => x.trim());
    const L = (x) => { const v = parseLen(x); return typeof v === 'string' ? undefined : v; };
    switch (f.name) {
      case 'translate': out.push({ f: 'translate', a: [L(args[0]), args[1] !== undefined ? L(args[1]) : 0] }); break;
      case 'translatex': out.push({ f: 'translate', a: [L(args[0]), 0] }); break;
      case 'translatey': out.push({ f: 'translate', a: [0, L(args[0])] }); break;
      case 'translate3d': out.push({ f: 'translate', a: [L(args[0]), L(args[1])] }); break;
      case 'scale': { const a = parseFloat(args[0]), b = args[1] !== undefined ? parseFloat(args[1]) : a; out.push({ f: 'scale', a: [a, b] }); break; }
      case 'scalex': out.push({ f: 'scale', a: [parseFloat(args[0]), 1] }); break;
      case 'scaley': out.push({ f: 'scale', a: [1, parseFloat(args[0])] }); break;
      case 'rotate': case 'rotatez': {
        const m = /^(-?[\d.]+)(deg|turn|rad)?$/.exec(args[0].toLowerCase());
        if (!m) return undefined;
        const v = parseFloat(m[1]);
        out.push({ f: 'rotate', a: [m[2] === 'turn' ? v * 360 : m[2] === 'rad' ? v * 180 / Math.PI : v] });
        break;
      }
      default: out.push({ f: 'other', a: [] });
    }
    const last = out[out.length - 1];
    for (const a of last.a) if (a === undefined || (typeof a === 'number' && isNaN(a))) return undefined;
  }
  return out;
}

// grid-template-columns/rows → a track list: [{ min, max } | { rep: n|'auto-fill'|'auto-fit', list: [...] }]
// where min/max are lengths, { fr }, 'auto', 'min-content', 'max-content'
function parseTrackSize(w) {
  const lower = w.toLowerCase();
  if (lower.endsWith('fr') && /^[\d.]+fr$/.test(lower)) return { fr: parseFloat(lower) };
  const v = parseLen(w);
  if (v === 'auto' || v === 'min-content' || v === 'max-content') return v;
  if (v === undefined || typeof v === 'string') return undefined;
  return v;
}
function parseTracks(s) {
  const out = [];
  for (const w of words(s)) {
    if (w[0] === '[') continue; // a line name
    const f = fnCall(w);
    if (f && f.name === 'repeat') {
      const parts = splitTop(f.args, 44);
      const what = parts[0].trim().toLowerCase();
      const rep = what === 'auto-fill' || what === 'auto-fit' ? what : parseInt(what, 10);
      if (typeof rep === 'number' && isNaN(rep)) return undefined;
      const list = parseTracks(parts.slice(1).join(','));
      if (list === undefined || list === 'none') return undefined;
      out.push({ rep, list });
      continue;
    }
    if (f && f.name === 'minmax') {
      const parts = splitTop(f.args, 44);
      const a = parseTrackSize(parts[0].trim()), b = parseTrackSize(parts[1].trim());
      if (a === undefined || b === undefined) return undefined;
      out.push({ min: a, max: b });
      continue;
    }
    if (f && f.name === 'fit-content') { const a = parseLen(f.args); out.push({ min: 'auto', max: 'max-content', fit: a }); continue; }
    const t = parseTrackSize(w);
    if (t === undefined) return undefined;
    out.push({ min: t, max: t });
  }
  return out;
}

function parseContent(s) {
  const lower = s.toLowerCase();
  if (lower === 'none' || lower === 'normal') return lower;
  const out = [];
  for (const w of words(s)) {
    if (w[0] === '"' || w[0] === "'") { out.push({ s: cssString(w) }); continue; }
    const f = fnCall(w);
    if (f && f.name === 'attr') { out.push({ attr: f.args.trim().toLowerCase() }); continue; }
    if (f && (f.name === 'counter' || f.name === 'counters')) continue;
    if (/^(open|close|no-open|no-close)-quote$/.test(w)) continue;
    return undefined;
  }
  return out;
}

const TIMING = new Set(['ease', 'linear', 'ease-in', 'ease-out', 'ease-in-out', 'step-start', 'step-end']);
const ANIM_DIR = new Set(['normal', 'reverse', 'alternate', 'alternate-reverse']);
const ANIM_FILL = new Set(['none', 'forwards', 'backwards', 'both']);
function parseTime(w) {
  const m = /^(-?[\d.]+)(ms|s)$/.exec(w.toLowerCase());
  return m ? parseFloat(m[1]) / (m[2] === 'ms' ? 1000 : 1) : undefined;
}
function parseAnimation(s) {
  const first = splitTop(s, 44)[0];
  const a = { name: 'none', dur: 0, delay: 0, iter: 1, dir: 'normal', fill: 'none', timing: 'ease' };
  let times = 0;
  for (const w of words(first.trim())) {
    const lower = w.toLowerCase();
    const t = parseTime(w);
    if (t !== undefined) { if (times === 0) a.dur = t; else a.delay = t; times++; continue; }
    if (TIMING.has(lower) || fnCall(w)) { a.timing = lower; continue; }
    if (lower === 'infinite') { a.iter = Infinity; continue; }
    if (/^[\d.]+$/.test(lower)) { a.iter = parseFloat(lower); continue; }
    if (ANIM_DIR.has(lower) && a.dir === 'normal' && lower !== 'normal') { a.dir = lower; continue; }
    if (ANIM_FILL.has(lower) && lower !== 'none') { a.fill = lower; continue; }
    if (lower === 'running' || lower === 'paused') continue;
    a.name = w;
  }
  return a;
}

// --- shorthands → { longhand: specified } (no var() left), or undefined if invalid
const SHORT = {};
function shortOf(name, longs, fn) { SHORT[name] = { longs, fn }; }
function lensOf(s, prop) { const out = []; for (const w of words(s)) { const v = parseValue(prop, w); if (v === undefined) return undefined; out.push(v); } return out; }
function sidesShort(prefix, suffix, prop) {
  const longs = SIDES.map((x) => prefix + x + suffix);
  shortOf(prefix.replace(/-$/, '') + suffix, longs, (s) => {
    const v = four(lensOf(s, longs[0]) || []);
    if (!v) return undefined;
    const o = {};
    for (let i = 0; i < 4; i++) o[longs[i]] = v[i];
    return o;
  });
}
sidesShort('margin-', '', 'len');
sidesShort('padding-', '', 'len');
sidesShort('border-', '-width', 'bw');
sidesShort('border-', '-style', 'word');
sidesShort('border-', '-color', 'color');
shortOf('inset', SIDES.slice(), (s) => {
  const v = four(lensOf(s, 'top') || []);
  if (!v) return undefined;
  return { top: v[0], right: v[1], bottom: v[2], left: v[3] };
});
shortOf('border-radius', ['border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius'], (s) => {
  const v = four(lensOf(splitTop(s, 47)[0].trim(), 'border-top-left-radius') || []);
  if (!v) return undefined;
  return { 'border-top-left-radius': v[0], 'border-top-right-radius': v[1], 'border-bottom-right-radius': v[2], 'border-bottom-left-radius': v[3] };
});
function borderSide(s) { // → { width, style, color } or undefined
  const o = { width: 3, style: 'none', color: 'currentcolor' };
  for (const w of words(s)) {
    const lower = w.toLowerCase();
    if (BORDER_STYLES.has(lower)) { o.style = lower; continue; }
    const c = parseColor(w);
    if (c !== undefined) { o.color = c; continue; }
    const bw = parseValue('border-top-width', w);
    if (bw !== undefined && typeof bw !== 'string') { o.width = bw; continue; }
    return undefined;
  }
  return o;
}
for (const side of SIDES) {
  shortOf('border-' + side, ['border-' + side + '-width', 'border-' + side + '-style', 'border-' + side + '-color'], (s) => {
    const b = borderSide(s);
    if (!b) return undefined;
    const o = {};
    o['border-' + side + '-width'] = b.width; o['border-' + side + '-style'] = b.style; o['border-' + side + '-color'] = b.color;
    return o;
  });
}
const BORDER_LONGS = [];
for (const x of SIDES) BORDER_LONGS.push('border-' + x + '-width', 'border-' + x + '-style', 'border-' + x + '-color');
shortOf('border', BORDER_LONGS, (s) => {
  const b = borderSide(s);
  if (!b) return undefined;
  const o = {};
  for (const x of SIDES) { o['border-' + x + '-width'] = b.width; o['border-' + x + '-style'] = b.style; o['border-' + x + '-color'] = b.color; }
  return o;
});
shortOf('overflow', ['overflow-x', 'overflow-y'], (s) => {
  const w = words(s.toLowerCase());
  return { 'overflow-x': w[0], 'overflow-y': w[1] || w[0] };
});
shortOf('gap', ['row-gap', 'column-gap'], (s) => {
  const v = lensOf(s, 'row-gap');
  if (!v || !v.length) return undefined;
  return { 'row-gap': v[0], 'column-gap': v[1] ?? v[0] };
});
shortOf('place-items', ['align-items', 'justify-items'], (s) => {
  const w = words(s.toLowerCase());
  return { 'align-items': w[0], 'justify-items': w[1] || w[0] };
});
shortOf('place-content', ['align-content', 'justify-content'], (s) => {
  const w = words(s.toLowerCase());
  return { 'align-content': w[0], 'justify-content': w[1] || w[0] };
});
shortOf('flex', ['flex-grow', 'flex-shrink', 'flex-basis'], (s) => {
  const lower = s.trim().toLowerCase();
  if (lower === 'none') return { 'flex-grow': 0, 'flex-shrink': 0, 'flex-basis': 'auto' };
  if (lower === 'auto') return { 'flex-grow': 1, 'flex-shrink': 1, 'flex-basis': 'auto' };
  const nums = [];
  let basis;
  for (const w of words(s)) {
    if (/^[\d.]+$/.test(w) && nums.length < 2 && basis === undefined) { nums.push(parseFloat(w)); continue; }
    const v = parseLen(w);
    if (v === undefined || (typeof v === 'string' && v !== 'auto' && v !== 'max-content' && v !== 'min-content')) return undefined;
    basis = v;
  }
  return { 'flex-grow': nums.length ? nums[0] : 1, 'flex-shrink': nums.length > 1 ? nums[1] : 1, 'flex-basis': basis !== undefined ? basis : (nums.length ? { u: '%', v: 0 } : 'auto') };
});
shortOf('flex-flow', ['flex-direction', 'flex-wrap'], (s) => {
  const o = { 'flex-direction': 'row', 'flex-wrap': 'nowrap' };
  for (const w of words(s.toLowerCase())) { if (w.startsWith('row') || w.startsWith('column')) o['flex-direction'] = w; else o['flex-wrap'] = w; }
  return o;
});
function gridLine(prefix) {
  shortOf(prefix, [prefix + '-start', prefix + '-end'], (s) => {
    const parts = splitTop(s, 47);
    const a = parseValue(prefix + '-start', parts[0]);
    const b = parts.length > 1 ? parseValue(prefix + '-end', parts[1]) : (typeof a === 'number' ? 'auto' : a);
    if (a === undefined || b === undefined) return undefined;
    const o = {};
    o[prefix + '-start'] = a; o[prefix + '-end'] = b;
    return o;
  });
}
gridLine('grid-column');
gridLine('grid-row');
shortOf('list-style', ['list-style-type', 'list-style-position'], (s) => {
  const o = { 'list-style-type': 'disc', 'list-style-position': 'outside' };
  for (const w of words(s.toLowerCase())) {
    if (w === 'inside' || w === 'outside') o['list-style-position'] = w;
    else if (w === 'none' || !fnCall(w)) o['list-style-type'] = w;
  }
  return o;
});
shortOf('text-decoration', ['text-decoration-line', 'text-decoration-style', 'text-decoration-color'], (s) => {
  const o = { 'text-decoration-line': 'none', 'text-decoration-style': 'solid', 'text-decoration-color': 'currentcolor' };
  const lines = [];
  for (const w of words(s)) {
    const lower = w.toLowerCase();
    if (lower === 'none' || lower === 'underline' || lower === 'overline' || lower === 'line-through') { if (lower !== 'none') lines.push(lower); continue; }
    if (lower === 'solid' || lower === 'double' || lower === 'dotted' || lower === 'dashed' || lower === 'wavy') { o['text-decoration-style'] = lower; continue; }
    const c = parseColor(w);
    if (c === undefined) return undefined;
    o['text-decoration-color'] = c;
  }
  if (lines.length) o['text-decoration-line'] = lines.join(' ');
  return o;
});
const FONT_PRE = new Set(['normal', 'italic', 'oblique', 'small-caps', 'bold', 'bolder', 'lighter', 'condensed', 'expanded', 'semi-condensed', 'semi-expanded']);
shortOf('font', ['font-style', 'font-weight', 'font-size', 'line-height', 'font-family', 'font-variant-numeric'], (s) => {
  const w = words(s);
  const o = { 'font-style': 'normal', 'font-weight': 400, 'line-height': 'normal', 'font-variant-numeric': 'normal' };
  let i = 0;
  for (; i < w.length; i++) {
    const lower = w[i].toLowerCase();
    if (FONT_PRE.has(lower)) {
      if (lower === 'italic' || lower === 'oblique') o['font-style'] = lower;
      else if (lower === 'bold' || lower === 'bolder' || lower === 'lighter') o['font-weight'] = parseValue('font-weight', lower);
      continue;
    }
    if (/^[1-9]00$/.test(lower)) { o['font-weight'] = parseInt(lower, 10); continue; }
    break;
  }
  if (i >= w.length) return undefined;
  const size = parseValue('font-size', w[i]);
  if (size === undefined || size === 'inherit' || size === 'initial') return undefined;
  o['font-size'] = size;
  i++;
  if (w[i] === '/') {
    const lh = parseValue('line-height', w[i + 1] || '');
    if (lh === undefined) return undefined;
    o['line-height'] = lh;
    i += 2;
  }
  const fam = w.slice(i).join(' ').replace(/ , /g, ', ').trim();
  if (!fam) return undefined;
  o['font-family'] = fam;
  return o;
});
const REPEATS = new Set(['repeat', 'no-repeat', 'repeat-x', 'repeat-y', 'space', 'round']);
const BOXES = new Set(['border-box', 'padding-box', 'content-box', 'text']);
shortOf('background', ['background-color', 'background-image', 'background-position', 'background-size', 'background-repeat', 'background-clip'], (s) => {
  const layers = splitTop(s, 44);
  const imgs = [], pos = [], size = [], rep = [];
  let color = TRANSPARENT, clip = 'border-box';
  for (let li = 0; li < layers.length; li++) {
    let img = 'none', p = [], sz = [], r = 'repeat', inSize = false;
    for (const w of words(layers[li].trim())) {
      const lower = w.toLowerCase();
      if (w === '/') { inSize = true; continue; }
      const f = fnCall(w);
      if (lower === 'none' || (f && (f.name.endsWith('gradient') || f.name === 'url'))) {
        const g = parseImage(w);
        if (g === undefined) return undefined;
        img = g; inSize = false;
        continue;
      }
      if (REPEATS.has(lower)) { r = lower; inSize = false; continue; }
      if (BOXES.has(lower)) { clip = lower; continue; }
      if (lower === 'fixed' || lower === 'scroll' || lower === 'local') continue;
      const c = parseColor(w);
      if (c !== undefined) { if (li !== layers.length - 1) return undefined; color = c; continue; }
      if (inSize) sz.push(lower); else p.push(lower);
    }
    imgs.push(img); pos.push(p.length ? p.join(' ') : '0% 0%'); size.push(sz.length ? sz.join(' ') : 'auto'); rep.push(r);
  }
  return { 'background-color': color, 'background-image': imgs, 'background-position': pos, 'background-size': size, 'background-repeat': rep, 'background-clip': clip };
});
// properties the engine reads nothing from: dropped quietly
const IGNORED = new Set(['transition', 'transition-property', 'transition-duration', 'filter', 'backdrop-filter', '-webkit-backdrop-filter',
  'user-select', '-webkit-user-select', '-webkit-tap-highlight-color', '-webkit-touch-callout', 'touch-action', 'will-change', 'color-scheme',
  'scrollbar-color', 'image-rendering', 'outline', 'outline-offset', 'appearance', '-webkit-appearance', 'caret-color', 'isolation']);

// a declaration → its longhands: [{ p, v }] with v specified; for one holding var(): [{ p, raw, from }] read later
function expand(name, value) {
  name = ALIAS[name] || name;
  if (name.startsWith('--')) return [{ p: name, raw: value.trim() }];
  if (IGNORED.has(name)) return [];
  const sh = SHORT[name];
  if (!sh && !P[name]) return [];
  if (value.indexOf('var(') >= 0) return sh ? sh.longs.map((p) => ({ p, raw: value, from: name })) : [{ p: name, raw: value }];
  const lower = value.trim().toLowerCase();
  if (sh) {
    if (lower === 'inherit' || lower === 'initial' || lower === 'unset' || lower === 'revert') return sh.longs.map((p) => ({ p, v: lower }));
    const o = sh.fn(value);
    if (!o) return [];
    return sh.longs.map((p) => ({ p, v: o[p] !== undefined ? o[p] : 'initial' }));
  }
  const v = parseValue(name, value);
  return v === undefined ? [] : [{ p: name, v }];
}
// cached for the late (var()) path: a shorthand's expansion of the substituted text
const lateCache = new Map();
function lateValue(d, text) {
  const key = (d.from || d.p) + '\u0001' + text;
  let o = lateCache.get(key);
  if (o === undefined) {
    if (lateCache.size > 6000) lateCache.clear();
    if (d.from) {
      const lower = text.trim().toLowerCase();
      if (lower === 'inherit' || lower === 'initial' || lower === 'unset' || lower === 'revert') o = { all: lower };
      else o = SHORT[d.from].fn(text) || { invalid: true };
    } else {
      const v = parseValue(d.p, text);
      o = v === undefined ? { invalid: true } : { one: v };
    }
    lateCache.set(key, o);
  }
  if (o.invalid) return 'unset';
  if (o.all) return o.all;
  if (o.one !== undefined) return o.one;
  const v = o[d.p];
  return v !== undefined ? v : 'initial';
}

// substitutes var(--x, fallback) from vars; undefined if a var is missing and has no fallback
export function substitute(text, vars, depth) {
  if ((depth || 0) > 16) return undefined;
  let out = '', i = 0;
  for (;;) {
    const a = text.indexOf('var(', i);
    if (a < 0) { out += text.slice(i); break; }
    out += text.slice(i, a);
    const e = closeParen(text, a + 3);
    if (e < 0) return undefined;
    const inner = text.slice(a + 4, e);
    const comma = splitTop(inner, 44);
    const name = comma[0].trim();
    let v = vars[name];
    if (v === undefined || v === '') {
      if (comma.length < 2) return undefined;
      v = comma.slice(1).join(',').trim();
    }
    if (v.indexOf('var(') >= 0) { v = substitute(v, vars, (depth || 0) + 1); if (v === undefined) return undefined; }
    out += v;
    i = e + 1;
  }
  return out;
}

// ------------------------------------------------------------------------------------------------------- @media
// → [{ not, type, feats: [{ name, value }] }] (any one matching is enough)
export function parseMedia(text) {
  const out = [];
  for (const q of splitTop(text, 44)) {
    let t = q.trim().toLowerCase();
    const m = { not: false, type: 'all', feats: [] };
    if (t.startsWith('not ')) { m.not = true; t = t.slice(4).trim(); }
    if (t.startsWith('only ')) t = t.slice(5).trim();
    const typeWord = t.replace(/\([^)]*\)/g, ' ').replace(/\band\b/g, ' ').trim();
    if (typeWord) m.type = typeWord;
    for (let a = t.indexOf('('); a >= 0; a = t.indexOf('(', a + 1)) {
      const b = t.indexOf(')', a);
      if (b < 0) break;
      const f = t.slice(a + 1, b);
      const c = f.indexOf(':');
      if (c < 0) m.feats.push({ name: f.trim(), value: '' });
      else m.feats.push({ name: f.slice(0, c).trim(), value: f.slice(c + 1).trim() });
      a = b;
    }
    out.push(m);
  }
  return out;
}
function mediaLen(v) { const x = parseCalc(v); return typeof x === 'number' ? x : (x && x.u === 'em' ? x.v * 16 : (x && x.u === 'rem' ? x.v * 16 : 0)); }
export function mediaOk(list, env) {
  for (const m of list) {
    let ok = m.type === 'all' || m.type === 'screen';
    if (ok) {
      for (const f of m.feats) {
        let fit = true;
        switch (f.name) {
          case 'max-width': fit = env.width <= mediaLen(f.value); break;
          case 'min-width': fit = env.width >= mediaLen(f.value); break;
          case 'max-height': fit = env.height <= mediaLen(f.value); break;
          case 'min-height': fit = env.height >= mediaLen(f.value); break;
          case 'orientation': fit = (env.height >= env.width ? 'portrait' : 'landscape') === f.value; break;
          case 'pointer': case 'any-pointer': fit = f.value === '' || f.value === (env.coarse ? 'coarse' : 'fine'); break;
          case 'hover': case 'any-hover': fit = f.value === (env.hover ? 'hover' : 'none'); break;
          case 'prefers-reduced-motion': fit = f.value === (env.reducedMotion ? 'reduce' : 'no-preference'); break;
          case 'prefers-color-scheme': fit = f.value === 'dark'; break;
          default: fit = false;
        }
        if (!fit) { ok = false; break; }
      }
    }
    if (m.not) ok = !ok;
    if (ok) return true;
  }
  return false;
}

// --------------------------------------------------------------------------------------------------- stylesheets
let ruleSerial = 0;
export class StyleSheet {
  constructor(text, origin) {
    this.origin = origin === undefined ? 1 : origin;
    this.rules = []; // { list, decls, media }
    this.keyframes = {};
    this.medias = [];
    parseBlock(stripComments(String(text ?? '')), this, undefined);
  }
}
function parseDecls(body) {
  const out = [];
  for (const part of splitTop(body, 59)) { // ';'
    const c = part.indexOf(':');
    if (c < 0) continue;
    const name = part.slice(0, c).trim();
    let value = part.slice(c + 1).trim();
    if (!name || !value) continue;
    let imp = false;
    const bang = /!\s*important\s*$/i.exec(value);
    if (bang) { imp = true; value = value.slice(0, bang.index).trim(); }
    for (const d of expand(name.startsWith('--') ? name : name.toLowerCase(), value)) { d.imp = imp; out.push(d); }
  }
  return out;
}
export { parseDecls };
function parseBlock(t, sheet, media) {
  let i = 0;
  const n = t.length;
  while (i < n) {
    while (i < n && isSpace(t.charCodeAt(i))) i++;
    if (i >= n) break;
    // the prelude runs to '{' (or, for @import and the like, to ';')
    let j = i, q = 0, depth = 0;
    while (j < n) {
      const c = t.charCodeAt(j);
      if (q) { if (c === 92) j++; else if (c === q) q = 0; j++; continue; }
      if (c === 34 || c === 39) q = c;
      else if (c === 40) depth++;
      else if (c === 41) depth--;
      else if (depth === 0 && (c === 123 || (c === 59 && t.charCodeAt(i) === 64))) break;
      j++;
    }
    if (j >= n) break;
    if (t.charCodeAt(j) === 59) { i = j + 1; continue; } // a statement at-rule
    // the block runs to its matching '}'
    let k = j, d = 0;
    q = 0;
    for (; k < n; k++) {
      const c = t.charCodeAt(k);
      if (q) { if (c === 92) k++; else if (c === q) q = 0; continue; }
      if (c === 34 || c === 39) q = c;
      else if (c === 123) d++;
      else if (c === 125) { d--; if (d === 0) break; }
    }
    const prelude = t.slice(i, j).trim();
    const body = t.slice(j + 1, k);
    i = k + 1;
    if (prelude.charCodeAt(0) === 64) { // @
      const at = /^@([\w-]+)\s*/.exec(prelude);
      const kind = at ? at[1].toLowerCase() : '';
      const rest = at ? prelude.slice(at[0].length) : '';
      if (kind === 'media') {
        const m = { list: parseMedia(rest), ok: false, parent: media };
        sheet.medias.push(m);
        parseBlock(body, sheet, m);
      } else if (kind === 'supports' || kind === 'layer' || kind === 'container') parseBlock(body, sheet, media);
      else if (kind === 'keyframes' || kind === '-webkit-keyframes') sheet.keyframes[rest.trim()] = parseFrames(body);
      continue;
    }
    const list = parseSelectorList(prelude);
    if (!list) continue;
    const decls = parseDecls(body);
    if (!decls.length) continue;
    sheet.rules.push({ list, decls, media, serial: ruleSerial++ });
  }
}
function parseFrames(body) { // → [{ at: 0..1, decls }] in order
  const frames = [];
  parseBlockFrames(body, frames);
  frames.sort((a, b) => a.at - b.at);
  return frames;
}
function parseBlockFrames(t, frames) {
  let i = 0;
  while (i < t.length) {
    const j = t.indexOf('{', i);
    if (j < 0) break;
    const k = t.indexOf('}', j);
    if (k < 0) break;
    const sel = t.slice(i, j).trim().toLowerCase();
    const decls = parseDecls(t.slice(j + 1, k));
    for (const s of sel.split(',')) {
      const w = s.trim();
      const at = w === 'from' ? 0 : w === 'to' ? 1 : parseFloat(w) / 100;
      if (!isNaN(at)) frames.push({ at, decls });
    }
    i = k + 1;
  }
}

// ------------------------------------------------------------------------------------------- the browser defaults
// What Chromium's own stylesheet gives the elements the game's screens use (html.css), under color-scheme: dark.
export const UA_CSS = `
html, address, blockquote, body, dd, div, dl, dt, fieldset, form, h1, h2, h3, h4, h5, h6, ol, p, ul, menu, pre, header, footer, nav,
section, article, aside, main, figure, figcaption, details, legend, hgroup, center, dialog { display: block; }
head, script, style, title, meta, link, template, datalist, [hidden] { display: none; }
html { color: canvastext; }
body { margin: 8px; }
p { margin: 1em 0; }
ul, ol, menu { margin: 1em 0; padding-left: 40px; }
ul, menu { list-style-type: disc; }
ol { list-style-type: decimal; }
ul ul, ol ul, menu ul { list-style-type: circle; }
ul ul, ul ol, ol ol, ol ul { margin-top: 0; margin-bottom: 0; }
li { display: list-item; }
h1 { font-size: 2em; margin: 0.67em 0; font-weight: bold; }
h2 { font-size: 1.5em; margin: 0.83em 0; font-weight: bold; }
h3 { font-size: 1.17em; margin: 1em 0; font-weight: bold; }
h4 { margin: 1.33em 0; font-weight: bold; }
h5 { font-size: 0.83em; margin: 1.67em 0; font-weight: bold; }
h6 { font-size: 0.67em; margin: 2.33em 0; font-weight: bold; }
b, strong { font-weight: bolder; }
i, em, cite, var, dfn, address { font-style: italic; }
small { font-size: smaller; }
big { font-size: larger; }
code, kbd, pre, samp, tt { font-family: monospace; }
pre { white-space: pre; margin: 1em 0; }
a:any-link { color: linktext; text-decoration: underline; cursor: pointer; }
table { display: table; border-collapse: separate; border-spacing: 2px; box-sizing: border-box; text-indent: 0; }
caption { display: table-caption; text-align: center; }
thead { display: table-header-group; vertical-align: middle; }
tbody { display: table-row-group; vertical-align: middle; }
tfoot { display: table-footer-group; vertical-align: middle; }
tr { display: table-row; vertical-align: inherit; }
td, th { display: table-cell; vertical-align: inherit; padding: 1px; }
th { font-weight: bold; text-align: center; }
input, textarea, select, button { margin: 0; font: 13.333px Arial; letter-spacing: normal; text-transform: none; text-indent: 0; text-shadow: none;
  display: inline-block; text-align: start; color: fieldtext; }
input { padding: 1px 2px; border: 2px inset #767676; background-color: field; cursor: text; }
input[type="checkbox"] { box-sizing: border-box; margin: 3px 3px 3px 4px; padding: initial !important; border: initial !important; border-radius: initial !important; cursor: default; }
input[type="radio"] { box-sizing: border-box; margin: 3px 3px 0 5px; padding: initial !important; border: initial !important; border-radius: initial !important; cursor: default; }
input[type="range"] { margin: 2px; cursor: default; }
input:not([type="image" i], [type="range" i], [type="checkbox" i], [type="radio" i]) { overflow: clip !important; }
input[type="button"], input[type="submit"], input[type="reset"], button { padding: 1px 6px; border: 2px outset buttonborder;
  background-color: buttonface; color: buttontext; text-align: center; cursor: default; box-sizing: border-box; }
option { display: block; padding: 0 2px 1px; white-space: nowrap; min-height: 1.2em; align-items: center; gap: 7px; }
canvas, img, video, iframe, embed, object { overflow: clip; }
input[type="hidden"] { display: none; }
select { box-sizing: border-box; border: 1px solid #767676; border-radius: 0; background-color: field; white-space: pre; align-items: center; cursor: default; overflow: clip; }
textarea { padding: 2px; border: 1px solid #767676; background-color: field; white-space: pre-wrap; overflow-wrap: break-word; font-family: monospace;
  resize: both; overflow: auto; cursor: text; }
summary { display: list-item; list-style-type: disclosure-closed; list-style-position: inside; }
details[open] > summary { list-style-type: disclosure-open; }
hr { display: block; margin: 0.5em auto; border: 1px inset; color: gray; overflow: hidden; }
svg:not(:root) { overflow: hidden; }
label { cursor: default; }
`;

// ----------------------------------------------------------------------------------------------------- the cascade
const INITIAL = {};
for (const n of PROP_NAMES) INITIAL[n] = P[n].init;

let csSerial = 0;
// the engine's styler: holds the sheets and computes every element's style
export class Styler {
  constructor(opts) {
    opts = opts || {};
    this.ua = new StyleSheet(UA_CSS, 0);
    this.author = [];
    this.env = { width: opts.width || 1280, height: opts.height || 720, coarse: !!opts.coarse, hover: !opts.coarse, reducedMotion: false };
    this.envVars = { 'safe-area-inset-top': 0, 'safe-area-inset-right': 0, 'safe-area-inset-bottom': 0, 'safe-area-inset-left': 0 };
    this.keyframes = {};
    this.index = undefined;
    this.version = 0;
    this.rootFs = 16;
  }
  setSheets(sheets) { this.author = sheets.slice(); this.index = undefined; this.version++; }
  // a transform value from a keyframe (as specified) computed for an element's style
  keyframeTransform(v, cs) {
    if (!Array.isArray(v)) return 'none';
    const ctx = { fs: cs.fontSize, rfs: this.rootFs, vw: this.env.width, vh: this.env.height, env: this.envVars };
    return this.computeOne(P.transform, v, ctx, cs, undefined, cs.fontSize);
  }
  setViewport(width, height, opts) {
    this.env.width = width; this.env.height = height;
    if (opts && opts.coarse !== undefined) { this.env.coarse = !!opts.coarse; this.env.hover = !opts.coarse; }
    if (opts && opts.insets) for (const k of Object.keys(opts.insets)) this.envVars['safe-area-inset-' + k] = opts.insets[k];
    if (this.index) this.evalMedia();
    this.version++;
  }
  evalMedia() {
    for (const s of [this.ua].concat(this.author)) for (const m of s.medias) {
      let ok = mediaOk(m.list, this.env);
      for (let p = m.parent; ok && p; p = p.parent) ok = mediaOk(p.list, this.env);
      m.ok = ok;
    }
  }
  // the rules by the rightmost compound's id, first class, or tag
  build() {
    const byId = new Map(), byClass = new Map(), byTag = new Map(), any = [];
    let order = 0, id = 0;
    this.keyframes = {};
    for (const sheet of [this.ua].concat(this.author)) {
      for (const k of Object.keys(sheet.keyframes)) this.keyframes[k] = sheet.keyframes[k];
      for (const r of sheet.rules) {
        order++;
        for (const sel of r.list) {
          const e = { id: ++id, sel, decls: r.decls, media: r.media, pseudo: sel.pseudo || '', key: sheet.origin * 1e12 + sel.spec * 1e5 + order };
          const cp = sel.parts[0];
          let bucket;
          if (cp.id) { bucket = byId.get(cp.id); if (!bucket) { bucket = []; byId.set(cp.id, bucket); } }
          else if (cp.classes.length) { bucket = byClass.get(cp.classes[0]); if (!bucket) { bucket = []; byClass.set(cp.classes[0], bucket); } }
          else if (cp.tag) { bucket = byTag.get(cp.tag); if (!bucket) { bucket = []; byTag.set(cp.tag, bucket); } }
          else bucket = any;
          bucket.push(e);
        }
      }
    }
    this.index = { byId, byClass, byTag, any };
    this.evalMedia();
  }

  // the entries matching an element, sorted by cascade order: { el: [...], before: [...], after: [...] }
  matching(el) {
    if (!this.index) this.build();
    const ix = this.index;
    const out = { el: [], before: [], after: [] };
    const take = (bucket) => {
      if (!bucket) return;
      for (const e of bucket) {
        if (e.media && !e.media.ok) continue;
        if (e.pseudo && e.pseudo !== 'before' && e.pseudo !== 'after') continue;
        if (!matchSel(el, e.sel, undefined)) continue;
        (e.pseudo === '' ? out.el : e.pseudo === 'before' ? out.before : out.after).push(e);
      }
    };
    const idv = el.getAttribute('id');
    if (idv) take(ix.byId.get(idv));
    for (const c of el.classSet()) take(ix.byClass.get(c));
    take(ix.byTag.get(el.tag));
    take(ix.any);
    sortByKey(out.el); sortByKey(out.before); sortByKey(out.after);
    return out;
  }

  // computes the style of every element under root (normally the document element), parents first. Each element
  // gets ._cs, and ._before/._after when it has those pseudo-elements; a subtree under display:none keeps only its
  // root's style (its elements' ._cs are cleared).
  computeTree(root) {
    if (!this.index) this.build();
    const rootFs = 16;
    this.rootFs = rootFs;
    this.walk(root, undefined, new Map());
  }
  walk(el, parentCs, share) {
    const m = this.matching(el);
    const inline = el._style ? el._style.declarations() : undefined;
    let cs;
    const shareable = !inline || !inline.length;
    let sig;
    if (shareable && parentCs !== undefined) {
      sig = '';
      for (const e of m.el) sig += e.id + ',';
      let kids = share.get(parentCs);
      if (!kids) { kids = new Map(); share.set(parentCs, kids); }
      cs = kids.get(sig);
      if (!cs) { cs = this.compute(m.el, inline, parentCs, el); kids.set(sig, cs); }
    } else cs = this.compute(m.el, inline, parentCs, el);
    if (el === el.doc.documentElement) this.rootFs = cs.fontSize;
    el._cs = cs;
    el._before = m.before.length ? this.pseudo(m.before, cs, el) : undefined;
    el._after = m.after.length ? this.pseudo(m.after, cs, el) : undefined;
    if (cs.display === 'none') { clearTree(el); el._cs = cs; return; }
    for (const k of el.kids) if (k.nodeType === 1) this.walk(k, cs, share);
  }
  pseudo(entries, parentCs, el) {
    const cs = this.compute(entries, undefined, parentCs, el);
    if (cs.content === 'none' || cs.content === 'normal' || cs.display === 'none') return undefined;
    return cs;
  }

  // the computed style from matched entries (sorted), inline declarations ([[name, value]]), and the parent's style
  compute(entries, inline, parent, el) {
    const decl = {};
    let anyImp = false;
    for (const e of entries) for (const d of e.decls) { if (d.imp) anyImp = true; else decl[d.p] = d; }
    let inl;
    if (inline && inline.length) {
      inl = [];
      for (const [name, value] of inline) for (const d of inlineDecls(name, value)) inl.push(d);
      for (const d of inl) if (!d.imp) decl[d.p] = d;
    }
    // !important: the author's, then inline, then the browser's own (which beat both)
    if (anyImp) for (const e of entries) if (e.key >= 1e12) for (const d of e.decls) if (d.imp) decl[d.p] = d;
    if (inl) for (const d of inl) if (d.imp) decl[d.p] = d;
    if (anyImp) for (const e of entries) if (e.key < 1e12) for (const d of e.decls) if (d.imp) decl[d.p] = d;

    // custom properties: inherited, then this element's own (with var() inside them resolved)
    let vars = parent ? parent.vars : {};
    let own;
    for (const k of Object.keys(decl)) if (k.charCodeAt(0) === 45 && k.charCodeAt(1) === 45) { if (!own) own = []; own.push(decl[k]); }
    if (own) {
      const nv = {};
      for (const k of Object.keys(vars)) nv[k] = vars[k];
      for (const d of own) nv[d.p] = d.raw;
      for (const d of own) if (nv[d.p].indexOf('var(') >= 0) { const s = substitute(nv[d.p], nv, 0); nv[d.p] = s === undefined ? '' : s; }
      vars = nv;
    }

    const cs = { id: ++csSerial, vars };
    const env = this.env;
    const ctx = { fs: 16, rfs: this.rootFs, vw: env.width, vh: env.height, env: this.envVars };
    const pfs = parent ? parent.fontSize : 16;
    // font-size first (em in everything else depends on it), then color (currentcolor), then the rest
    const spec = (name) => {
      const d = decl[name];
      if (d === undefined) return undefined;
      if (d.raw !== undefined) {
        const text = substitute(d.raw, vars, 0);
        return text === undefined ? 'unset' : lateValue(d, text);
      }
      return d.v;
    };
    for (const name of ORDERED) {
      const pd = P[name];
      let v = spec(name);
      if (v === 'revert') v = 'unset';
      if (v === undefined || v === 'unset') v = pd.inh ? 'inherit' : 'initial';
      if (v === 'inherit') { cs[pd.key] = parent ? parent[pd.key] : pd.init; }
      else if (v === 'initial') { cs[pd.key] = name === 'color' ? INITIAL_COLOR : pd.init; }
      else cs[pd.key] = this.computeOne(pd, v, ctx, cs, parent, pfs);
      if (name === 'font-size') ctx.fs = cs.fontSize;
    }
    // currentcolor, and widths of borders with no style
    for (const s of SIDES) {
      const ck = BC[s];
      if (cs[ck] === 'currentcolor') cs[ck] = cs.color;
      const st = cs[BS[s]];
      if (st === 'none' || st === 'hidden') cs[BW[s]] = 0;
    }
    if (cs.textDecorationColor === 'currentcolor') cs.textDecorationColor = cs.color;
    // blockification: floated and absolutely placed boxes, the root, and the children of flex and grid containers
    const pdisp = parent ? parent.display : 'block';
    if (cs.position === 'absolute' || cs.position === 'fixed' || !parent || pdisp === 'flex' || pdisp === 'inline-flex' || pdisp === 'grid' || pdisp === 'inline-grid') {
      cs.display = BLOCKIFY[cs.display] || cs.display;
    }
    if (cs.position === 'absolute' || cs.position === 'fixed') cs.float = 'none';
    // an overflow that is not visible on one axis makes visible on the other auto
    if (cs.overflowX !== cs.overflowY) {
      if (cs.overflowX === 'visible' && cs.overflowY !== 'clip') cs.overflowX = 'auto';
      else if (cs.overflowY === 'visible' && cs.overflowX !== 'clip') cs.overflowY = 'auto';
    }
    return cs;
  }

  computeOne(pd, v, ctx, cs, parent, pfs) {
    switch (pd.kind) {
      case 'word': case 'family': case 'int': case 'num': case 'gline': case 'ratio': case 'content': case 'anim': return v;
      case 'len': case 'ls': return computeLen(v, ctx);
      case 'bw': { const w = computeLen(v, ctx); return typeof w !== 'number' ? 0 : (w > 0 && w < 1 ? 1 : Math.floor(w)); }
      case 'valign': return typeof v === 'string' ? v : computeLen(v, ctx);
      case 'color': return v === 'currentcolor' && pd.key === 'color' ? (parent ? parent.color : INITIAL_COLOR) : v;
      case 'fsize': {
        if (typeof v === 'number') return v;
        if (v === 'smaller') return pfs / 1.2;
        if (v === 'larger') return pfs * 1.2;
        if (v.u === 'em') return v.v * pfs;
        if (v.u === '%') return v.v * pfs / 100;
        const c = computeLen(v, { fs: pfs, rfs: ctx.rfs, vw: ctx.vw, vh: ctx.vh, env: ctx.env });
        const u = used(c, pfs);
        return u === undefined ? pfs : u;
      }
      case 'fweight': {
        if (typeof v === 'number') return v;
        const pw = parent ? parent.fontWeight : 400;
        if (v === 'bolder') return pw < 350 ? 400 : pw < 550 ? 700 : 900;
        return pw < 550 ? 100 : pw < 750 ? 400 : 700;
      }
      case 'lh': {
        if (v === 'normal' || (typeof v === 'object' && v.mul !== undefined)) return v;
        const c = computeLen(v, ctx);
        const u = used(c, ctx.fs);
        return u === undefined ? 'normal' : u;
      }
      case 'layers': return v;
      case 'shadows': {
        if (v === 'none') return v;
        const out = [];
        for (const s of v) out.push({ x: num0(computeLen(s.x, ctx)), y: num0(computeLen(s.y, ctx)), blur: num0(computeLen(s.blur, ctx)), spread: num0(computeLen(s.spread, ctx)), c: s.c === 'currentcolor' ? cs.color || INITIAL_COLOR : s.c, inset: s.inset });
        return out;
      }
      case 'xf': {
        if (v === 'none') return v;
        const out = [];
        for (const t of v) out.push(t.f === 'translate' ? { f: 'translate', a: [computeLen(t.a[0], ctx), computeLen(t.a[1], ctx)] } : t);
        return out;
      }
      case 'tracks': return v === 'none' ? v : computeTracks(v, ctx);
    }
    return v;
  }
}
function num0(v) { return typeof v === 'number' ? v : 0; }
function computeTracks(list, ctx) {
  const out = [];
  for (const t of list) {
    if (t.rep !== undefined) { out.push({ rep: t.rep, list: computeTracks(t.list, ctx) }); continue; }
    out.push({ min: trackC(t.min, ctx), max: trackC(t.max, ctx), fit: t.fit !== undefined ? computeLen(t.fit, ctx) : undefined });
  }
  return out;
}
function trackC(v, ctx) { return typeof v === 'object' && v.fr !== undefined ? v : computeLen(v, ctx); }
const INITIAL_COLOR = rgba(255, 255, 255, 1);
const BC = {}, BS = {}, BW = {};
for (const s of SIDES) { BC[s] = toCamel('border-' + s + '-color'); BS[s] = toCamel('border-' + s + '-style'); BW[s] = toCamel('border-' + s + '-width'); }
const BLOCKIFY = { inline: 'block', 'inline-block': 'block', 'inline-flex': 'flex', 'inline-grid': 'grid', 'inline-table': 'table',
  'table-row': 'block', 'table-cell': 'block', 'table-row-group': 'block', 'table-header-group': 'block', 'table-footer-group': 'block',
  'table-caption': 'block', 'list-item': 'list-item' };
// the order properties compute in: font-size, then color, line-height and the rest
const ORDERED = ['font-size', 'color'].concat(PROP_NAMES.filter((n) => n !== 'font-size' && n !== 'color'));

const inlineCache = new Map();
function inlineDecls(name, value) {
  const key = name + ':' + value;
  let v = inlineCache.get(key);
  if (v === undefined) {
    if (inlineCache.size > 4000) inlineCache.clear();
    v = parseDecls(name + ':' + value);
    inlineCache.set(key, v);
  }
  return v;
}

function sortByKey(a) { // insertion sort: the lists are short and mostly in order already
  for (let i = 1; i < a.length; i++) {
    const x = a[i];
    let j = i - 1;
    while (j >= 0 && a[j].key > x.key) { a[j + 1] = a[j]; j--; }
    a[j + 1] = x;
  }
}
function clearTree(el) {
  for (const k of el.kids) if (k.nodeType === 1) { k._cs = undefined; k._before = undefined; k._after = undefined; clearTree(k); }
}
