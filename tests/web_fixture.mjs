// Screens of the real game captured in Chromium (tools/roblox/webcapture.mjs → tools/roblox/test/web/*.json), rebuilt
// in the Roblox web engine's page model and styled by its cascade, for tests that compare the engine with the browser.
import { readFileSync } from 'node:fs';
import { Document } from '../tools/roblox/js/web/dom.js';
import { StyleSheet, Styler, parseColor } from '../tools/roblox/js/web/css.js';

export const SCREENS = ['title', 'help', 'settings', 'create0', 'create1', 'create2', 'create3', 'create4', 'create5', 'hud', 'menu-char', 'menu-inv', 'menu-quests', 'menu-journal'];
let gameCss;
export function loadScreen(name) {
  const snap = JSON.parse(readFileSync(new URL(`../tools/roblox/test/web/${name}.json`, import.meta.url), 'utf8'));
  if (!gameCss) gameCss = new StyleSheet(readFileSync(new URL('../css/game.css', import.meta.url), 'utf8'));
  const doc = new Document();
  for (const k of Object.keys(snap.htmlAttrs)) doc.documentElement.setAttribute(k, snap.htmlAttrs[k]);
  for (const k of Object.keys(snap.bodyAttrs)) doc.body.setAttribute(k, snap.bodyAttrs[k]);
  doc.head.innerHTML = snap.head;
  doc.body.innerHTML = snap.body;
  const sheets = [gameCss];
  for (const s of doc.querySelectorAll('style')) sheets.push(new StyleSheet(s.textContent));
  const styler = new Styler({ width: snap.w, height: snap.h });
  styler.setSheets(sheets);
  const els = elementsInOrder(doc);
  if (snap.hover >= 0) doc.hoverEl = els[snap.hover]; // where Chromium's mouse was resting
  return { snap, doc, styler, els };
}
export function elementsInOrder(doc) {
  const out = [];
  const walk = (e) => { out.push(e); for (const k of e.kids) if (k.nodeType === 1) walk(k); };
  walk(doc.documentElement);
  return out;
}
// the captured computed value of a property for row i
export function captured(snap, i, prop) { return snap.vals[snap.rows[i].v[snap.props.indexOf(prop)]]; }

// ----------------------------------------------------------------- the engine's computed values as Chromium writes them
const px = (v) => `${Math.round(v * 1000) / 1000}px`;
export function colorText(c) {
  if (!c || typeof c !== 'object') return String(c);
  const a = Math.round(c.a * 1000) / 1000;
  return a >= 1 ? `rgb(${c.r}, ${c.g}, ${c.b})` : `rgba(${c.r}, ${c.g}, ${c.b}, ${a})`;
}
function lenText(v) {
  if (typeof v === 'number') return px(v);
  if (typeof v === 'string') return v;
  if (v && v.pct !== undefined && v.px === 0) return `${Math.round(v.pct * 1000) / 1000}%`;
  return 'calc';
}
// properties the cascade test compares (sizes and offsets resolve against the layout: the layout test checks those)
export const CASCADE_PROPS = ['display', 'position', 'box-sizing', 'z-index', 'float',
  'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width', 'border-top-style', 'border-top-color', 'border-left-color',
  'border-top-left-radius', 'background-color', 'background-image', 'color', 'opacity', 'visibility', 'overflow-x', 'overflow-y',
  'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'text-align', 'text-transform', 'white-space',
  'flex-direction', 'flex-wrap', 'justify-content', 'align-items', 'align-self', 'flex-grow', 'flex-shrink', 'flex-basis', 'row-gap', 'column-gap',
  'transform', 'pointer-events', 'list-style-type', 'vertical-align', 'text-overflow', 'text-decoration-line', 'box-shadow', 'text-shadow'];
const camel = (n) => n.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
export function engineText(cs, prop) {
  const v = cs[camel(prop)];
  switch (prop) {
    case 'border-top-color': case 'border-left-color': case 'background-color': case 'color': return colorText(v);
    case 'font-family': return v;
    case 'font-weight': case 'opacity': case 'flex-grow': case 'flex-shrink': case 'z-index': return String(v);
    case 'line-height': return v === 'normal' ? 'normal' : px(typeof v === 'object' ? v.mul * cs.fontSize : v);
    case 'letter-spacing': return v === 0 ? 'normal' : px(v);
    case 'background-image': return v === 'none' || !v.length || v.every((x) => x === 'none') ? 'none' : `images:${v.filter((x) => x !== 'none').length}`;
    case 'transform': case 'box-shadow': case 'text-shadow': return v === 'none' ? 'none' : 'some';
    case 'row-gap': case 'column-gap': case 'flex-basis': case 'vertical-align': return lenText(v);
  }
  return typeof v === 'number' ? px(v) : lenText(v);
}
// Chromium's text for the same comparison
const famList = (s) => s.split(',').map((x) => x.trim().replace(/^["']|["']$/g, '')).join(',');
export function sameValue(prop, mine, theirs) {
  if (mine === theirs) return true;
  if (mine === 'auto' && /^margin/.test(prop)) return /px$/.test(theirs); // auto margins resolve in the layout
  if (prop === 'justify-content' && mine === 'flex-start' && theirs === 'flow-start') return true; // how Chromium writes it back
  switch (prop) {
    case 'font-family': return famList(mine) === famList(theirs);
    case 'background-image': return mine === 'none' ? theirs === 'none' : theirs !== 'none' && theirs.split(/(?:linear|radial)-gradient\(/).length - 1 === Number(mine.split(':')[1]);
    case 'transform': case 'box-shadow': case 'text-shadow': return (mine === 'none') === (theirs === 'none');
    case 'letter-spacing': return (mine === 'normal' || mine === '0px') && (theirs === 'normal' || theirs === '0px') || near(mine, theirs);
    case 'border-top-color': case 'border-left-color': case 'background-color': case 'color': return sameColor(mine, theirs);
  }
  return near(mine, theirs);
}
function near(a, b) {
  const x = parseFloat(a), y = parseFloat(b);
  if (isNaN(x) || isNaN(y)) return false;
  const ua = String(a).replace(/^[-\d.e+]+/, ''), ub = String(b).replace(/^[-\d.e+]+/, '');
  return ua === ub && Math.abs(x - y) <= 0.02 + Math.abs(y) * 0.001;
}
function sameColor(a, b) {
  const x = parseColor(a), y = parseColor(b);
  if (!x || !y || typeof x !== 'object' || typeof y !== 'object') return false;
  if (x.a === 0 && y.a === 0) return true;
  return Math.abs(x.r - y.r) <= 1 && Math.abs(x.g - y.g) <= 1 && Math.abs(x.b - y.b) <= 1 && Math.abs(x.a - y.a) <= 0.01;
}
// a short path to an element, for messages
export function pathOf(e) {
  const parts = [];
  for (let x = e; x && x.nodeType === 1 && parts.length < 4; x = x.parent) {
    const cls = x.getAttribute('class');
    parts.unshift(x.tag + (x.getAttribute('id') ? '#' + x.getAttribute('id') : '') + (cls ? '.' + cls.trim().split(/\s+/).join('.') : ''));
  }
  return parts.join(' > ');
}

// ----------------------------------------------------------------------- fonts as Chromium measured them for a screen
// The layout asks fonts.width(cs, text) and fonts.metrics(cs); a screen's capture holds, for each font it used, the
// width of every word and character it drew and the font's ascent, descent and line-height normal.
const famKey = (s) => s.split(',').map((x) => x.trim().replace(/^["']|["']$/g, '')).join(',');
export class FontBook {
  constructor(snap) {
    this.list = [];
    for (const k of Object.keys(snap.fonts)) {
      const p = k.split('|');
      this.list.push({ style: p[0], weight: Number(p[1]), fam: famKey(p[2]), size: Number(p[3]), tnum: p[4] === 'tnum', f: snap.fonts[k] });
    }
    this.cache = new Map();
    this.missing = new Set();
  }
  find(cs) {
    const tnum = /tabular-nums/.test(cs.fontVariantNumeric);
    const key = cs.fontStyle + '|' + cs.fontWeight + '|' + cs.fontFamily + '|' + cs.fontSize + (tnum ? '|tnum' : '');
    let e = this.cache.get(key);
    if (e !== undefined) return e;
    const fam = famKey(cs.fontFamily);
    e = null;
    for (const x of this.list) if (x.fam === fam && x.weight === cs.fontWeight && x.style === cs.fontStyle && x.tnum === tnum && Math.abs(x.size - cs.fontSize) < 0.01) { e = x; break; }
    if (!e) this.missing.add(key);
    this.cache.set(key, e);
    return e;
  }
  metrics(cs) {
    const e = this.find(cs);
    if (!e) return { ascent: Math.round(cs.fontSize * 0.9), descent: Math.round(cs.fontSize * 0.22), normal: Math.round(cs.fontSize * 1.15), xh: cs.fontSize * 0.5 };
    return { ascent: e.f.ascent, descent: e.f.descent, normal: e.f.normal, xh: e.f.xh !== undefined ? e.f.xh : cs.fontSize * 0.5 };
  }
  width(cs, text) {
    const e = this.find(cs);
    if (!e) return text.length * cs.fontSize * 0.6;
    const w = e.f.w[text];
    if (w !== undefined) return w;
    let s = 0;
    for (const ch of text) { const c = e.f.w[ch]; s += c !== undefined ? c : cs.fontSize * 0.6; }
    return s;
  }
}
