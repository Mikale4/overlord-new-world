// The page model of the Roblox web engine: enough of the browser's DOM for the game's own screens (js/ui/ui.js and
// friends) to run unchanged in Roblox. Elements, text, fragments and the document; attributes, classList, dataset and
// style; innerHTML/textContent/outerHTML (html.js); querySelector, closest and matches (selector.js); events with
// capture and bubbling and the browser's default actions (a label clicks its control, a summary opens its <details>,
// a submit button submits its form); form controls (input, select, textarea, option) with live values; and the
// geometry calls (getBoundingClientRect, scrollTop, clientWidth...) answered by the layout (layout.js) through
// doc.layoutFor(el).
// Changes mark the document dirty (doc.version counts them) so the layout and the painter know to run again.
import { parseInto, serialize, serializeKids } from './html.js';
import { compiled, matchList } from './selector.js';

const toCamel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const toKebab = (s) => s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());

// --------------------------------------------------------------------------------------------------------- Node
export class Node {
  constructor(doc, type) {
    this.doc = doc;
    this.nodeType = type;
    this.parent = null;
    this.kids = [];
  }
  get ownerDocument() { return this.doc; }
  get parentNode() { return this.parent; }
  get parentElement() { const p = this.parent; return p && p.nodeType === 1 ? p : null; }
  get childNodes() { return this.kids.slice(); }
  get firstChild() { return this.kids[0] || null; }
  get lastChild() { return this.kids[this.kids.length - 1] || null; }
  get nextSibling() { const p = this.parent; if (!p) return null; return p.kids[p.kids.indexOf(this) + 1] || null; }
  get previousSibling() { const p = this.parent; if (!p) return null; const i = p.kids.indexOf(this); return i > 0 ? p.kids[i - 1] : null; }
  get isConnected() { let n = this; while (n.parent) n = n.parent; return n === this.doc; }
  hasChildNodes() { return this.kids.length > 0; }
  contains(o) { for (let n = o; n; n = n.parent) if (n === this) return true; return false; }

  // children: a fragment's nodes move in one by one
  appendChild(node) { return this.insertBefore(node, null); }
  insertBefore(node, ref) {
    if (node == null) throw new TypeError('insertBefore: a node is needed');
    if (node.nodeType === 11) {
      for (const k of node.kids.slice()) this.insertBefore(k, ref);
      return node;
    }
    if (node.contains(this)) throw new Error('HierarchyRequestError: a node cannot go inside itself');
    if (node.parent) node.parent.removeChild(node);
    const i = ref ? this.kids.indexOf(ref) : -1;
    if (ref && i < 0) throw new Error('NotFoundError: the reference is not a child of this node');
    if (i < 0) this.kids.push(node); else this.kids.splice(i, 0, node);
    node.parent = this;
    this.doc.changed(this);
    return node;
  }
  removeChild(node) {
    const i = this.kids.indexOf(node);
    if (i < 0) throw new Error('NotFoundError: not a child of this node');
    this.kids.splice(i, 1);
    node.parent = null;
    this.doc.detached(node);
    this.doc.changed(this);
    return node;
  }
  replaceChild(node, old) { this.insertBefore(node, old); return this.removeChild(old); }
  remove() { if (this.parent) this.parent.removeChild(this); }
  // ChildNode/ParentNode conveniences: strings become text
  _nodes(args) {
    const out = [];
    for (const a of args) out.push(typeof a === 'object' && a !== null ? a : this.doc.createTextNode(String(a)));
    return out;
  }
  append(...args) { for (const n of this._nodes(args)) this.appendChild(n); }
  prepend(...args) { const first = this.kids[0] || null; for (const n of this._nodes(args)) this.insertBefore(n, first); }
  after(...args) { const p = this.parent; if (!p) return; const next = this.nextSibling; for (const n of this._nodes(args)) p.insertBefore(n, next); }
  before(...args) { const p = this.parent; if (!p) return; for (const n of this._nodes(args)) p.insertBefore(n, this); }
  replaceWith(...args) { const p = this.parent; if (!p) return; const next = this.nextSibling; p.removeChild(this); for (const n of this._nodes(args)) p.insertBefore(n, next); }
  replaceChildren(...args) { for (const k of this.kids.slice()) this.removeChild(k); this.append(...args); }

  get textContent() {
    if (this.nodeType === 3 || this.nodeType === 8) return this.data;
    let s = '';
    const walk = (n) => { for (const k of n.kids) { if (k.nodeType === 3) s += k.data; else if (k.nodeType === 1) walk(k); } };
    walk(this);
    return s;
  }
  set textContent(v) {
    if (this.nodeType === 3 || this.nodeType === 8) { this.data = String(v ?? ''); this.doc.changed(this.parent); return; }
    for (const k of this.kids.slice()) this.removeChild(k);
    const s = String(v ?? '');
    if (s !== '') this.appendChild(this.doc.createTextNode(s));
  }
  cloneNode(deep) {
    const d = this.doc;
    let c;
    if (this.nodeType === 3) c = d.createTextNode(this.data);
    else if (this.nodeType === 8) c = d.createComment(this.data);
    else if (this.nodeType === 11) c = d.createDocumentFragment();
    else {
      c = d.createElement(this.tag, this.ns);
      for (const [k, v] of this.attrs) c.setAttribute(k, v);
      for (const k of Object.keys(this.dataset)) c.dataset[k] = this.dataset[k];
      if (this._value != null) c._value = this._value;
      if (this._checked != null) c._checked = this._checked;
    }
    if (deep) for (const k of this.kids) c.appendChild(k.cloneNode(true));
    return c;
  }

  // ------------------------------------------------------------------------------------------------ events
  addEventListener(type, fn, opts) {
    if (typeof fn !== 'function' && !(fn && typeof fn.handleEvent === 'function')) return;
    const capture = opts === true || !!(opts && opts.capture);
    const once = !!(opts && opts.once);
    const L = (this._ls ||= {});
    const list = (L[type] ||= []);
    for (const l of list) if (l.fn === fn && l.capture === capture) return;
    list.push({ fn, capture, once });
  }
  removeEventListener(type, fn, opts) {
    const capture = opts === true || !!(opts && opts.capture);
    const list = this._ls && this._ls[type];
    if (!list) return;
    const i = list.findIndex((l) => l.fn === fn && l.capture === capture);
    if (i >= 0) list.splice(i, 1);
  }
  _fire(ev, phase) {
    const list = this._ls && this._ls[ev.type];
    ev.currentTarget = this;
    if (list) {
      for (const l of list.slice()) {
        if (phase === 1 && !l.capture) continue;
        if (phase === 3 && l.capture) continue;
        if (l.once) this.removeEventListener(ev.type, l.fn, l.capture);
        try { if (typeof l.fn === 'function') l.fn.call(this, ev); else l.fn.handleEvent(ev); } catch (e) { this.doc.report(e); }
        if (ev._stopNow) return;
      }
    }
    if (phase !== 1) {
      const h = this['on' + ev.type];
      if (typeof h === 'function') {
        try { if (h.call(this, ev) === false) ev.preventDefault(); } catch (e) { this.doc.report(e); }
      }
    }
  }
  dispatchEvent(ev) {
    ev.target = this;
    const path = [];
    for (let n = this.parent; n; n = n.parent) path.push(n);
    if (this.isConnected) path.push(this.doc.window);
    ev.eventPhase = 1;
    for (let i = path.length - 1; i >= 0 && !ev._stop; i--) path[i]._fire(ev, 1);
    if (!ev._stop) { ev.eventPhase = 2; this._fire(ev, 2); }
    if (ev.bubbles) { ev.eventPhase = 3; for (let i = 0; i < path.length && !ev._stop; i++) path[i]._fire(ev, 3); }
    ev.eventPhase = 0;
    ev.currentTarget = null;
    if (!ev.defaultPrevented && this.nodeType === 1) this._defaultAction(ev);
    return !ev.defaultPrevented;
  }
  _defaultAction() {}
}

// -------------------------------------------------------------------------------------------------------- Event
export class Event {
  constructor(type, init = {}) {
    this.type = type;
    this.bubbles = !!init.bubbles;
    this.cancelable = !!init.cancelable;
    this.defaultPrevented = false;
    this.target = null;
    this.currentTarget = null;
    this.eventPhase = 0;
    this.timeStamp = 0;
    this.isTrusted = false;
    this._stop = false; this._stopNow = false;
    for (const k of Object.keys(init)) if (!(k in this)) this[k] = init[k];
  }
  preventDefault() { if (this.cancelable) this.defaultPrevented = true; }
  stopPropagation() { this._stop = true; }
  stopImmediatePropagation() { this._stop = true; this._stopNow = true; }
  composedPath() { const p = []; for (let n = this.target; n; n = n.parent) p.push(n); return p; }
}

// -------------------------------------------------------------------------------------------------- text, comment
export class Text extends Node {
  constructor(doc, data) { super(doc, 3); this._data = data; }
  get nodeName() { return '#text'; }
  get data() { return this._data; }
  set data(v) { this._data = String(v ?? ''); this.doc.changed(this.parent); }
  get nodeValue() { return this._data; }
  set nodeValue(v) { this.data = v; }
  get length() { return this.data.length; }
}
export class Comment extends Node {
  constructor(doc, data) { super(doc, 8); this.data = data; }
  get nodeName() { return '#comment'; }
}
export class DocumentFragment extends Node {
  constructor(doc) { super(doc, 11); }
  get nodeName() { return '#document-fragment'; }
  get children() { return this.kids.filter((k) => k.nodeType === 1); }
  querySelector(sel) { return query(this, sel, true, null)[0] || null; }
  querySelectorAll(sel) { return query(this, sel, false, null); }
  getElementById(id) { return query(this, '#' + id, true, null)[0] || null; }
}

// ------------------------------------------------------------------------------------------- classList, style
export class DOMTokenList {
  constructor(el) { this._el = el; }
  _list() { return this._el.classSet(); }
  _write(set) { this._el._setAttr('class', [...set].join(' ')); }
  get length() { return this._list().size; }
  get value() { return this._el.getAttribute('class') || ''; }
  item(i) { return [...this._list()][i] ?? null; }
  contains(c) { return this._list().has(c); }
  add(...cs) { const s = new Set(this._list()); let ch = false; for (const c of cs) if (!s.has(c)) { s.add(c); ch = true; } if (ch) this._write(s); }
  remove(...cs) { const s = new Set(this._list()); let ch = false; for (const c of cs) if (s.delete(c)) ch = true; if (ch) this._write(s); }
  toggle(c, force) {
    const has = this._list().has(c);
    const want = force === undefined ? !has : !!force;
    if (want && !has) this.add(c); else if (!want && has) this.remove(c);
    return want;
  }
  replace(a, b) { if (!this._list().has(a)) return false; const s = [...this._list()].map((c) => (c === a ? b : c)); this._write(new Set(s)); return true; }
  forEach(fn) { [...this._list()].forEach(fn); }
  toString() { return this.value; }
}

// Inline style: declarations are the object's own fields, by camelCase name (el.style.width = '40%'); custom
// properties (--x) live in _custom. The layout reads them with declarations(). Writes to plain fields cannot be seen as
// they happen, so the document compares each connected element's style with what it read last (doc.checkStyles).
export class Style {
  constructor(el) { Object.defineProperty(this, '_el', { value: el, enumerable: false, writable: true }); this._custom = {}; }
  setProperty(name, value, prio) {
    name = String(name);
    if (value == null || value === '') return this.removeProperty(name);
    const v = String(value) + (prio === 'important' ? ' !important' : '');
    if (name.startsWith('--')) this._custom[name] = v; else this[toCamel(name)] = v;
    this._touch();
  }
  getPropertyValue(name) {
    name = String(name);
    if (name.startsWith('--')) return this._custom[name] ?? '';
    const v = this[toCamel(name)];
    return typeof v === 'string' ? v : '';
  }
  removeProperty(name) {
    name = String(name);
    const old = this.getPropertyValue(name);
    if (name.startsWith('--')) delete this._custom[name]; else delete this[toCamel(name)];
    this._touch();
    return old;
  }
  _touch() { if (this._el) this._el.doc.changed(this._el, true); }
  // [[kebab-name, value]...] of what is set, in no particular order
  declarations() {
    const out = [];
    for (const k of Object.keys(this)) {
      if (k === '_custom' || k === '_el' || k === '_sig') continue;
      const v = this[k];
      if (v == null || v === '' || typeof v === 'function') continue;
      out.push([k.startsWith('webkit') ? '-' + toKebab(k) : toKebab(k), String(v)]);
    }
    for (const k of Object.keys(this._custom)) out.push([k, this._custom[k]]);
    return out;
  }
  get cssText() { return this.declarations().map(([k, v]) => `${k}: ${v};`).join(' '); }
  set cssText(text) {
    for (const k of Object.keys(this)) if (k !== '_custom' && k !== '_el' && k !== '_sig') delete this[k];
    this._custom = {};
    for (const part of String(text ?? '').split(';')) {
      const c = part.indexOf(':');
      if (c < 0) continue;
      const name = part.slice(0, c).trim(), v = part.slice(c + 1).trim();
      if (name && v) { if (name.startsWith('--')) this._custom[name] = v; else this[toCamel(name.toLowerCase())] = v; }
    }
    this._touch();
  }
  get length() { return this.declarations().length; }
  signature() { let s = ''; for (const [k, v] of this.declarations()) s += k + ':' + v + ';'; return s; }
}

// ------------------------------------------------------------------------------------------------------ Element
const FOCUSABLE = new Set(['input', 'select', 'textarea', 'button', 'a', 'summary']);
const BOOL_ATTRS = new Set(['disabled', 'checked', 'hidden', 'open', 'selected', 'readonly', 'required', 'multiple', 'autofocus']);

export class Element extends Node {
  constructor(doc, tag, ns) {
    super(doc, 1);
    this.tag = tag;
    this.ns = ns || null;
    this.attrs = new Map();
    this.dataset = {};
    this._cls = null; // the class names, as a Set, until the class attribute changes
    this._style = null;
    this._classList = null;
  }
  get tagName() { return this.ns === 'svg' ? this.tag : this.tag.toUpperCase(); }
  get nodeName() { return this.tagName; }
  get localName() { return this.tag; }
  get children() { return this.kids.filter((k) => k.nodeType === 1); }
  get childElementCount() { let n = 0; for (const k of this.kids) if (k.nodeType === 1) n++; return n; }
  get firstElementChild() { for (const k of this.kids) if (k.nodeType === 1) return k; return null; }
  get lastElementChild() { for (let i = this.kids.length - 1; i >= 0; i--) if (this.kids[i].nodeType === 1) return this.kids[i]; return null; }
  get nextElementSibling() { const p = this.parent; if (!p) return null; const k = p.kids; for (let i = k.indexOf(this) + 1; i < k.length; i++) if (k[i].nodeType === 1) return k[i]; return null; }
  get previousElementSibling() { const p = this.parent; if (!p) return null; const k = p.kids; for (let i = k.indexOf(this) - 1; i >= 0; i--) if (k[i].nodeType === 1) return k[i]; return null; }

  // attributes: data-* live in the dataset object (so el.dataset.x = 'y' and [data-x] agree)
  getAttribute(name) {
    name = String(name);
    if (this.ns !== 'svg') name = name.toLowerCase();
    if (name.startsWith('data-')) { const v = this.dataset[toCamel(name.slice(5))]; return v == null ? null : String(v); }
    if (name === 'style') return this._style ? this._style.cssText : this.attrs.get('style') ?? null;
    const v = this.attrs.get(name);
    return v === undefined ? null : v;
  }
  hasAttribute(name) { return this.getAttribute(name) != null; }
  setAttribute(name, value) {
    name = String(name);
    if (this.ns !== 'svg') name = name.toLowerCase();
    const v = String(value);
    if (name.startsWith('data-')) { this.dataset[toCamel(name.slice(5))] = v; this.doc.changed(this, true); return; }
    if (name === 'style') { this.style.cssText = v; return; }
    this._setAttr(name, v);
    if (name === 'value' && this.tag !== 'option' && this._dirtyValue !== true) this._value = null;
    if (name === 'checked' && this._dirtyChecked !== true) this._checked = null;
  }
  _setAttr(name, v) {
    if (this.attrs.get(name) === v) return;
    this.attrs.set(name, v);
    if (name === 'class') this._cls = null;
    if (name === 'id') this.doc._ids = null;
    this.doc.changed(this, true);
  }
  removeAttribute(name) {
    name = String(name);
    if (this.ns !== 'svg') name = name.toLowerCase();
    if (name.startsWith('data-')) { delete this.dataset[toCamel(name.slice(5))]; this.doc.changed(this, true); return; }
    if (name === 'style') { if (this._style) this._style.cssText = ''; this.attrs.delete('style'); return; }
    if (!this.attrs.has(name)) return;
    this.attrs.delete(name);
    if (name === 'class') this._cls = null;
    if (name === 'id') this.doc._ids = null;
    this.doc.changed(this, true);
  }
  toggleAttribute(name, force) {
    const has = this.hasAttribute(name);
    const want = force === undefined ? !has : !!force;
    if (want && !has) this.setAttribute(name, ''); else if (!want && has) this.removeAttribute(name);
    return want;
  }
  getAttributeNames() { return [...this.attrs.keys(), ...Object.keys(this.dataset).map((k) => 'data-' + toKebab(k))]; }
  // every attribute, data-* included, for writing HTML
  allAttrs() {
    const out = [...this.attrs].filter(([k]) => k !== 'style');
    for (const k of Object.keys(this.dataset)) out.push(['data-' + toKebab(k), String(this.dataset[k])]);
    if (this._style) { const s = this._style.cssText; if (s) out.push(['style', s]); } else if (this.attrs.has('style')) out.push(['style', this.attrs.get('style')]);
    return out;
  }

  get id() { return this.getAttribute('id') ?? ''; }
  set id(v) { this.setAttribute('id', v); }
  get className() { return this.getAttribute('class') ?? ''; }
  set className(v) { this.setAttribute('class', v ?? ''); }
  classSet() {
    if (!this._cls) {
      const s = new Set();
      const c = this.attrs.get('class');
      if (c) for (const p of c.split(/\s+/)) if (p) s.add(p);
      this._cls = s;
    }
    return this._cls;
  }
  get classList() { return (this._classList ||= new DOMTokenList(this)); }
  get style() {
    if (!this._style) {
      this._style = new Style(this);
      const inline = this.attrs.get('style');
      if (inline) { this._style.cssText = inline; this.attrs.delete('style'); }
    }
    return this._style;
  }
  get title() { return this.getAttribute('title') ?? ''; }
  set title(v) { this.setAttribute('title', v); }
  get hidden() { return this.hasAttribute('hidden'); }
  set hidden(v) { this.toggleAttribute('hidden', !!v); }
  get open() { return this.hasAttribute('open'); }
  set open(v) { const was = this.hasAttribute('open'); this.toggleAttribute('open', !!v); if (was !== !!v && this.tag === 'details') this._queueToggle(); }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); }
  get name() { return this.getAttribute('name') ?? ''; }
  set name(v) { this.setAttribute('name', v); }
  get type() {
    if (this.tag === 'input') return (this.getAttribute('type') || 'text').toLowerCase();
    if (this.tag === 'button') return (this.getAttribute('type') || 'submit').toLowerCase();
    if (this.tag === 'select') return this.hasAttribute('multiple') ? 'select-multiple' : 'select-one';
    return this.getAttribute('type') ?? '';
  }
  set type(v) { this.setAttribute('type', v); }
  get placeholder() { return this.getAttribute('placeholder') ?? ''; }
  set placeholder(v) { this.setAttribute('placeholder', v); }
  get tabIndex() { const v = this.getAttribute('tabindex'); return v != null ? parseInt(v, 10) : FOCUSABLE.has(this.tag) ? 0 : -1; }
  set tabIndex(v) { this.setAttribute('tabindex', v); }
  get href() { return this.getAttribute('href') ?? ''; }
  get src() { return this.getAttribute('src') ?? ''; }
  set src(v) { this.setAttribute('src', v); }
  get htmlFor() { return this.getAttribute('for') ?? ''; }
  get min() { return this.getAttribute('min') ?? ''; }
  set min(v) { this.setAttribute('min', v); }
  get max() { return this.getAttribute('max') ?? ''; }
  set max(v) { this.setAttribute('max', v); }
  get step() { return this.getAttribute('step') ?? ''; }
  set step(v) { this.setAttribute('step', v); }
  get readOnly() { return this.hasAttribute('readonly'); }
  get maxLength() { const v = this.getAttribute('maxlength'); return v != null ? parseInt(v, 10) : -1; }
  set maxLength(v) { this.setAttribute('maxlength', v); }
  // canvas size (a canvas is drawn by the Roblox side, see paint.js)
  get width() { return parseInt(this.getAttribute('width') ?? (this.tag === 'canvas' ? '300' : '0'), 10) || 0; }
  set width(v) { this.setAttribute('width', v); }
  get height() { return parseInt(this.getAttribute('height') ?? (this.tag === 'canvas' ? '150' : '0'), 10) || 0; }
  set height(v) { this.setAttribute('height', v); }

  isDisabled() {
    if (this.hasAttribute('disabled') && (FORM_TAGS.has(this.tag))) return true;
    if (FORM_TAGS.has(this.tag)) for (let p = this.parent; p && p.nodeType === 1; p = p.parent) if (p.tag === 'fieldset' && p.hasAttribute('disabled')) return true;
    if (this.tag === 'option') { const g = this.closest('optgroup'); if (g && g.hasAttribute('disabled')) return true; }
    return false;
  }

  // --------------------------------------------------------------------------------------- form controls
  get value() {
    const t = this.tag;
    if (t === 'input') {
      if (this._value != null) return this._value;
      const a = this.getAttribute('value');
      const ty = this.type;
      if (ty === 'checkbox' || ty === 'radio') return a ?? 'on';
      if (ty === 'range') return a ?? String(rangeDefault(this));
      return a ?? '';
    }
    if (t === 'textarea') return this._value != null ? this._value : this.textContent;
    if (t === 'select') { const o = this.selectedOption(); return o ? o.value : ''; }
    if (t === 'option') { const a = this.getAttribute('value'); return a != null ? a : this.textContent.replace(/\s+/g, ' ').trim(); }
    if (t === 'button' || t === 'li' || t === 'meter' || t === 'progress' || t === 'data') return this.getAttribute('value') ?? '';
    return this._plainValue;
  }
  set value(v) {
    const t = this.tag;
    if (t === 'input' || t === 'textarea') {
      let s = v == null ? '' : String(v);
      if (t === 'input' && this.type === 'range') s = String(clampRange(this, Number(s)));
      this._value = s; this._dirtyValue = true;
      this.doc.changed(this, true);
      return;
    }
    if (t === 'select') {
      const s = String(v);
      let found = false;
      for (const o of this.options) { const on = !found && o.value === s; if (on) found = true; o._selected = on; }
      this.doc.changed(this, true);
      return;
    }
    if (t === 'option' || t === 'button' || t === 'data' || t === 'li') { this.setAttribute('value', v); return; }
    this._plainValue = v;
  }
  get valueAsNumber() { const n = parseFloat(this.value); return Number.isFinite(n) ? n : NaN; }
  set valueAsNumber(v) { this.value = String(v); }
  get defaultValue() { return this.tag === 'textarea' ? this.textContent : this.getAttribute('value') ?? ''; }
  get checked() { return this._checked != null ? this._checked : this.hasAttribute('checked'); }
  set checked(v) {
    v = !!v;
    this._checked = v; this._dirtyChecked = true;
    if (v && this.type === 'radio') this._uncheckGroup();
    this.doc.changed(this, true);
  }
  get defaultChecked() { return this.hasAttribute('checked'); }
  _uncheckGroup() {
    const nm = this.getAttribute('name');
    if (!nm) return;
    const root = this.closest('form') || this.doc;
    for (const o of root.querySelectorAll('input[type=radio]')) if (o !== this && o.getAttribute('name') === nm) { o._checked = false; o._dirtyChecked = true; }
  }
  get options() { return this.tag === 'select' || this.tag === 'datalist' ? this.querySelectorAll('option') : undefined; }
  get length() { return this.tag === 'select' ? this.options.length : undefined; }
  selectedOption() {
    const opts = this.options;
    let first = null, chosen = null;
    for (const o of opts) {
      if (o._selected === true) { chosen = o; break; }
      if (o._selected == null && o.hasAttribute('selected') && !chosen) chosen = o;
      if (!first && !o.isDisabled()) first = o;
    }
    return chosen || (this.hasAttribute('multiple') ? null : first);
  }
  get selectedIndex() { const o = this.selectedOption(); return o ? this.options.indexOf(o) : -1; }
  set selectedIndex(i) { const opts = this.options; opts.forEach((o, k) => { o._selected = k === i; }); this.doc.changed(this, true); }
  get selected() { return this.isSelected(); }
  set selected(v) {
    const sel = this.closest('select');
    if (v && sel && !sel.hasAttribute('multiple')) for (const o of sel.options) o._selected = false;
    this._selected = !!v;
    this.doc.changed(this, true);
  }
  isSelected() { const sel = this.closest('select'); return sel ? sel.selectedOption() === this : this._selected === true || (this._selected == null && this.hasAttribute('selected')); }
  get text() { return this.tag === 'option' ? this.textContent.replace(/\s+/g, ' ').trim() : this.textContent; }
  get form() { return FORM_TAGS.has(this.tag) ? this.closest('form') : undefined; }
  get labels() { return this.doc.querySelectorAll('label').filter((l) => l.control === this); }
  get control() {
    if (this.tag !== 'label') return undefined;
    const f = this.getAttribute('for');
    if (f) return this.doc.getElementById(f);
    return this.querySelector('input, select, textarea, button');
  }
  select() { this.focus(); }
  setSelectionRange() {}
  checkValidity() { return true; }
  reportValidity() { return true; }
  requestSubmit() { this.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }
  submit() { this.requestSubmit(); }
  reset() { for (const c of this.querySelectorAll('input, textarea, select, option')) { c._value = null; c._checked = null; c._selected = null; c._dirtyValue = false; c._dirtyChecked = false; } this.doc.changed(this, true); }

  // ------------------------------------------------------------------------------------------- HTML
  get innerHTML() { return serializeKids(this); }
  set innerHTML(html) {
    for (const k of this.kids.slice()) this.removeChild(k);
    parseInto(this.doc, this, html);
  }
  get outerHTML() { return serialize(this); }
  set outerHTML(html) {
    const p = this.parent;
    if (!p) return;
    const frag = this.doc.createDocumentFragment();
    parseInto(this.doc, frag, html);
    p.insertBefore(frag, this);
    p.removeChild(this);
  }
  insertAdjacentHTML(where, html) {
    const frag = this.doc.createDocumentFragment();
    parseInto(this.doc, frag, html);
    this._insertAdjacent(where, frag);
  }
  insertAdjacentElement(where, el) { this._insertAdjacent(where, el); return el; }
  insertAdjacentText(where, text) { this._insertAdjacent(where, this.doc.createTextNode(text)); }
  _insertAdjacent(where, node) {
    switch (String(where).toLowerCase()) {
      case 'beforebegin': if (this.parent) this.parent.insertBefore(node, this); break;
      case 'afterbegin': this.insertBefore(node, this.kids[0] || null); break;
      case 'beforeend': this.appendChild(node); break;
      case 'afterend': if (this.parent) this.parent.insertBefore(node, this.nextSibling); break;
    }
  }
  get innerText() { return this.textContent; }
  set innerText(v) {
    for (const k of this.kids.slice()) this.removeChild(k);
    const parts = String(v ?? '').split('\n');
    parts.forEach((p, i) => { if (i) this.appendChild(this.doc.createElement('br')); if (p) this.appendChild(this.doc.createTextNode(p)); });
  }

  // ------------------------------------------------------------------------------------------- queries
  querySelector(sel) { return query(this, sel, true, this)[0] || null; }
  querySelectorAll(sel) { return query(this, sel, false, this); }
  getElementsByTagName(t) { return query(this, t, false, this); }
  getElementsByClassName(c) { return query(this, c.split(/\s+/).filter(Boolean).map((x) => '.' + x).join(''), false, this); }
  matches(sel) { return matchList(this, compiled(sel), null); }
  closest(sel) {
    const list = compiled(sel);
    for (let e = this; e && e.nodeType === 1; e = e.parent) if (matchList(e, list, null)) return e;
    return null;
  }

  // ------------------------------------------------------------------------------------------- focus
  focus() {
    if (this.isDisabled()) return;
    const was = this.doc.activeElement;
    if (was === this) return;
    this.doc._focus = this;
    if (was && was !== this.doc.body) { was.dispatchEvent(new Event('blur')); was.dispatchEvent(new Event('focusout', { bubbles: true })); }
    this.dispatchEvent(new Event('focus'));
    this.dispatchEvent(new Event('focusin', { bubbles: true }));
    this.doc.changed(this, true);
  }
  blur() {
    if (this.doc._focus !== this) return;
    this.doc._focus = null;
    this.dispatchEvent(new Event('blur'));
    this.dispatchEvent(new Event('focusout', { bubbles: true }));
    this.doc.changed(this, true);
  }
  click() {
    if (this.isDisabled()) return;
    this.dispatchEvent(new Event('click', { bubbles: true, cancelable: true, button: 0 }));
  }

  // what a browser does when an event is not cancelled
  _defaultAction(ev) {
    if (ev.type !== 'click') {
      if (ev.type === 'keydown' && ev.key === 'Enter' && this.tag === 'input' && this.form) {
        const f = this.form;
        const b = f.querySelector('button:not([type=button]):not([type=reset]), input[type=submit]');
        if (b) b.click(); else f.requestSubmit();
      }
      return;
    }
    if (ev._activated) return;
    ev._activated = true;
    // the element the click activates: itself, or the nearest one up that does something on a click
    for (let e = this; e && e.nodeType === 1; e = e.parent) {
      if (e.isDisabled()) return;
      if (e.tag === 'input') {
        const ty = e.type;
        if (ty === 'checkbox') { e.checked = !e.checked; fireChange(e); return; }
        if (ty === 'radio') { if (!e.checked) { e.checked = true; fireChange(e); } return; }
        if (ty === 'submit') { if (e.form) e.form.requestSubmit(); return; }
        e.focus();
        return;
      }
      if (e.tag === 'button') {
        if (e.type === 'submit' && e.form) e.form.requestSubmit();
        else if (e.type === 'reset' && e.form) e.form.reset();
        return;
      }
      if (e.tag === 'select' || e.tag === 'textarea') { e.focus(); return; }
      if (e.tag === 'summary') {
        const d = e.parent;
        if (d && d.tag === 'details' && d.querySelector(':scope > summary') === e) d.open = !d.open;
        return;
      }
      if (e.tag === 'label') {
        const c = e.control;
        if (c && c !== this && !c.contains(this)) c.click();
        return;
      }
      if (e.tag === 'a') return;
    }
  }
  _queueToggle() {
    const d = this;
    this.doc.queue(() => d.dispatchEvent(new Event('toggle')));
  }

  // ------------------------------------------------------------------------------------------- geometry
  getBoundingClientRect() { return this.doc.rectOf(this); }
  getClientRects() { return [this.getBoundingClientRect()]; }
  get offsetWidth() { return Math.round(this.doc.rectOf(this).width); }
  get offsetHeight() { return Math.round(this.doc.rectOf(this).height); }
  get offsetLeft() { return Math.round(this.doc.rectOf(this).left - this.doc.rectOf(this.offsetParent || this.doc.body).left); }
  get offsetTop() { return Math.round(this.doc.rectOf(this).top - this.doc.rectOf(this.offsetParent || this.doc.body).top); }
  get offsetParent() { return this.parent && this.parent.nodeType === 1 ? this.parent : null; }
  get clientWidth() { return Math.round(this.doc.metrics(this).clientWidth); }
  get clientHeight() { return Math.round(this.doc.metrics(this).clientHeight); }
  get scrollWidth() { return Math.round(this.doc.metrics(this).scrollWidth); }
  get scrollHeight() { return Math.round(this.doc.metrics(this).scrollHeight); }
  get scrollTop() { return this._scrollTop || 0; }
  set scrollTop(v) { this.doc.scrollTo(this, this._scrollLeft || 0, Number(v) || 0); }
  get scrollLeft() { return this._scrollLeft || 0; }
  set scrollLeft(v) { this.doc.scrollTo(this, Number(v) || 0, this._scrollTop || 0); }
  scrollTo(x, y) { if (typeof x === 'object' && x) { y = x.top ?? this.scrollTop; x = x.left ?? this.scrollLeft; } this.doc.scrollTo(this, Number(x) || 0, Number(y) || 0); }
  scrollBy(x, y) { if (typeof x === 'object' && x) { y = x.top ?? 0; x = x.left ?? 0; } this.scrollTo(this.scrollLeft + (Number(x) || 0), this.scrollTop + (Number(y) || 0)); }
  scrollIntoView() { this.doc.scrollIntoView(this); }
  // a canvas: the Roblox side draws what is asked of it (see canvas.js); 2d drawing is kept as a list of commands
  getContext(kind) { return this.doc.canvasContext(this, kind); }
  animate() { return { finished: Promise.resolve(), cancel() {}, finish() {}, onfinish: null }; }
  setPointerCapture() {}
  releasePointerCapture() {}
  hasPointerCapture() { return false; }
  requestPointerLock() {}
  attachShadow() { throw new Error('the Roblox web engine has no shadow DOM'); }
}
const FORM_TAGS = new Set(['button', 'input', 'select', 'textarea', 'option', 'optgroup', 'fieldset']);

function rangeDefault(e) {
  const mn = parseFloat(e.getAttribute('min') ?? '0'), mx = parseFloat(e.getAttribute('max') ?? '100');
  const lo = Number.isFinite(mn) ? mn : 0, hi = Number.isFinite(mx) ? mx : 100;
  return hi < lo ? lo : lo + (hi - lo) / 2;
}
function clampRange(e, n) {
  const mn = parseFloat(e.getAttribute('min') ?? '0'), mx = parseFloat(e.getAttribute('max') ?? '100');
  const st = e.getAttribute('step') === 'any' ? 0 : parseFloat(e.getAttribute('step') ?? '1');
  const lo = Number.isFinite(mn) ? mn : 0, hi = Number.isFinite(mx) ? mx : 100;
  if (!Number.isFinite(n)) n = rangeDefault(e);
  if (st > 0) n = lo + Math.round((n - lo) / st) * st;
  n = Math.max(lo, Math.min(hi < lo ? lo : hi, n));
  return Math.round(n * 1e6) / 1e6;
}
function fireChange(e) {
  e.dispatchEvent(new Event('input', { bubbles: true }));
  e.dispatchEvent(new Event('change', { bubbles: true }));
}
export { fireChange, clampRange };

// querySelector(All) over a subtree, in document order. `first`: stop at the first match.
function query(root, sel, first, scope) {
  const list = compiled(sel);
  const out = [];
  const walk = (n) => {
    for (const k of n.kids) {
      if (k.nodeType !== 1) continue;
      if (matchList(k, list, scope)) { out.push(k); if (first) return true; }
      if (k.kids.length && walk(k)) return true;
    }
    return false;
  };
  walk(root);
  return out;
}

// ----------------------------------------------------------------------------------------------------- Document
export class Document extends Node {
  constructor() {
    super(null, 9);
    this.doc = this;
    this.version = 0; // counts changes; the layout runs again when it moves
    this.styleVersion = 0; // counts changes that can change styles (attributes, classes, the tree)
    this._ids = null;
    this._focus = null;
    this.hoverEl = null;
    this.active = null;
    this.engine = null; // the layout (layout.js), once attached: it answers geometry
    this._queue = [];
    this.window = new EventTarget();
    this.window._doc = this;
    this.documentElement = this.createElement('html');
    this.head = this.createElement('head');
    this.body = this.createElement('body');
    this.documentElement.appendChild(this.head);
    this.documentElement.appendChild(this.body);
    this.appendChild(this.documentElement);
    this.hidden = false;
    this.visibilityState = 'visible';
    this.readyState = 'complete';
    this.errors = [];
  }
  get nodeName() { return '#document'; }
  get children() { return [this.documentElement]; }
  createElement(tag, ns) { return new Element(this, String(tag).toLowerCase(), ns === 'svg' || ns === 'http://www.w3.org/2000/svg' ? 'svg' : null); }
  createElementNS(ns, tag) { return new Element(this, String(tag), ns === 'http://www.w3.org/2000/svg' ? 'svg' : null); }
  createTextNode(s) { return new Text(this, String(s ?? '')); }
  createComment(s) { return new Comment(this, String(s ?? '')); }
  createDocumentFragment() { return new DocumentFragment(this); }
  createEvent() { return new Event(''); }
  getElementById(id) {
    if (!this._ids) {
      const m = new Map();
      const walk = (n) => { for (const k of n.kids) if (k.nodeType === 1) { const i = k.attrs.get('id'); if (i && !m.has(i)) m.set(i, k); walk(k); } };
      walk(this);
      this._ids = m;
    }
    return this._ids.get(String(id)) || null;
  }
  querySelector(sel) { return query(this, sel, true, null)[0] || null; }
  querySelectorAll(sel) { return query(this, sel, false, null); }
  getElementsByTagName(t) { return query(this, t, false, null); }
  getElementsByClassName(c) { return this.documentElement.getElementsByClassName(c); }
  get activeElement() { const f = this._focus; return f && f.isConnected ? f : this.body; }
  hasFocus() { return true; }
  elementFromPoint(x, y) { return this.engine ? this.engine.hitTest(x, y) : null; }

  // changes: `node` changed (its attributes when `attrs`, else its children)
  changed(node, attrs) {
    this.version++;
    this.styleVersion++;
    if (!attrs) this._ids = null;
  }
  detached(node) {
    if (this.hoverEl && node.contains(this.hoverEl)) this.hoverEl = null;
    if (this.active && node.contains(this.active)) this.active = null;
  }
  // inline styles written as plain fields (el.style.width = ...) are found here, once a frame
  checkStyles() {
    let any = false;
    const walk = (n) => {
      for (const k of n.kids) {
        if (k.nodeType !== 1) continue;
        const s = k._style;
        if (s) { const sig = s.signature(); if (sig !== s._sig) { s._sig = sig; any = true; } }
        if (k.kids.length) walk(k);
      }
    };
    walk(this.documentElement);
    if (any) { this.version++; this.styleVersion++; }
    return any;
  }
  inHover(e) { return this.hoverEl != null && this.inChain(this.hoverEl, e); }
  inChain(inner, e) { for (let n = inner; n; n = n.parent) if (n === e) return true; return false; }
  setHover(el) {
    if (this.hoverEl === el) return;
    this.hoverEl = el;
    this.version++; this.styleVersion++;
  }
  // things to do once the current call is over (toggle events, like a browser's task queue)
  queue(fn) { this._queue.push(fn); }
  runQueue() {
    for (let i = 0; i < 20 && this._queue.length; i++) {
      const q = this._queue; this._queue = [];
      for (const f of q) { try { f(); } catch (e) { this.report(e); } }
    }
  }
  report(e) { this.errors.push(e); if (this.onerror) this.onerror(e); else console.error(e); }

  // geometry, from the layout
  rectOf(el) { return this.engine ? this.engine.rectOf(el) : new DOMRect(0, 0, 0, 0); }
  metrics(el) { return this.engine ? this.engine.metrics(el) : { clientWidth: 0, clientHeight: 0, scrollWidth: 0, scrollHeight: 0 }; }
  scrollTo(el, x, y) {
    const m = this.engine ? this.engine.metrics(el) : null;
    const maxX = m ? Math.max(0, m.scrollWidth - m.clientWidth) : 0, maxY = m ? Math.max(0, m.scrollHeight - m.clientHeight) : 0;
    const nx = Math.max(0, Math.min(maxX, x)), ny = Math.max(0, Math.min(maxY, y));
    if (nx === (el._scrollLeft || 0) && ny === (el._scrollTop || 0)) return;
    el._scrollLeft = nx; el._scrollTop = ny;
    this.version++;
    const d = this;
    this.queue(() => el.dispatchEvent(new Event('scroll')));
    void d;
  }
  scrollIntoView(el) { if (this.engine) this.engine.scrollIntoView(el); }
  canvasContext(el, kind) { return this.engine && this.engine.canvasContext ? this.engine.canvasContext(el, kind) : null; }
}

// a plain event target (window)
export class EventTarget {
  constructor() { this.kids = []; this.parent = null; }
  addEventListener(type, fn, opts) { Node.prototype.addEventListener.call(this, type, fn, opts); }
  removeEventListener(type, fn, opts) { Node.prototype.removeEventListener.call(this, type, fn, opts); }
  _fire(ev, phase) { Node.prototype._fire.call(this, ev, phase); }
  dispatchEvent(ev) { ev.target = this; this._fire(ev, 2); return !ev.defaultPrevented; }
  get doc() { return this._doc || null; }
  report(e) { console.error(e); }
}

export class DOMRect {
  constructor(x, y, w, h) { this.x = x; this.y = y; this.width = w; this.height = h; }
  get left() { return this.x; }
  get top() { return this.y; }
  get right() { return this.x + this.width; }
  get bottom() { return this.y + this.height; }
  toJSON() { return { x: this.x, y: this.y, width: this.width, height: this.height, left: this.x, top: this.y, right: this.x + this.width, bottom: this.y + this.height }; }
}
