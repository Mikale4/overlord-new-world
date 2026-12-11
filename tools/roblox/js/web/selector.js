// CSS selectors for the Roblox web engine (tools/roblox/js/web): parsing, matching and specificity, used by
// querySelector/closest/matches (dom.js) and by the stylesheet's cascade (css.js).
// Supported: * tag .class #id [attr] [attr=v] [attr^=v] [attr$=v] [attr*=v] [attr~=v] [attr|=v], the combinators
// (space) > + ~, and :hover :active :focus :focus-within :disabled :enabled :checked :not(...) :is(...) :where(...)
// :first-child :last-child :only-child :nth-child(an+b|odd|even) :nth-last-child(...) :first-of-type :last-of-type
// :empty :root :scope :placeholder-shown, with ::before ::after (and any other pseudo-element, which never matches an
// element). A selector the engine cannot read is dropped (null), like a browser drops a rule it does not understand.

const isSpace = (c) => c === 32 || c === 9 || c === 10 || c === 13 || c === 12;
const isNameChar = (c) => (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 45 || c === 95 || c > 127 || c === 92;

// Parses a selector list ("a, b > c") into [{ parts, spec, pseudo }], or null if any of it is unreadable.
// parts: compounds from right to left, each { tag, id, classes, attrs, pseudos, comb } where comb is how it joins the
// compound to its left (' ', '>', '+', '~', or null for the leftmost).
export function parseSelectorList(text) {
  const list = [];
  for (const one of splitTop(text, 44)) { // ','
    const s = parseSelector(one.trim());
    if (!s) return null;
    list.push(s);
  }
  return list.length ? list : null;
}

// splits at a character (by code) outside brackets, parentheses and quotes
function splitTop(text, code) {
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

function parseSelector(text) {
  if (!text) return null;
  const comps = [];
  let i = 0, comb = null, pseudoEl = null;
  const n = text.length;
  while (i < n) {
    // combinator / whitespace
    let sawSpace = false;
    while (i < n && isSpace(text.charCodeAt(i))) { i++; sawSpace = true; }
    if (i >= n) break;
    const ch = text[i];
    if (ch === '>' || ch === '+' || ch === '~') {
      if (!comps.length) return null;
      comb = ch; i++;
      while (i < n && isSpace(text.charCodeAt(i))) i++;
      continue;
    }
    if (sawSpace && comps.length && !comb) comb = ' ';
    if (comps.length && !comb) return null;
    const cp = { tag: null, id: null, classes: [], attrs: [], pseudos: [], comb: comps.length ? comb : null };
    comb = null;
    let any = false;
    while (i < n) {
      const c = text[i];
      if (c === '*') { i++; any = true; continue; }
      if (c === '.' || c === '#') {
        i++;
        const s = i;
        while (i < n && isNameChar(text.charCodeAt(i))) i++;
        if (i === s) return null;
        const name = unescape(text.slice(s, i));
        if (c === '.') cp.classes.push(name); else cp.id = name;
        any = true;
        continue;
      }
      if (c === '[') {
        const end = closeAt(text, i, '[', ']');
        if (end < 0) return null;
        const a = parseAttr(text.slice(i + 1, end));
        if (!a) return null;
        cp.attrs.push(a);
        i = end + 1; any = true;
        continue;
      }
      if (c === ':') {
        if (text[i + 1] === ':') { // a pseudo-element: ::before, ::after, ::-webkit-scrollbar...
          i += 2;
          const s = i;
          while (i < n && isNameChar(text.charCodeAt(i))) i++;
          pseudoEl = text.slice(s, i).toLowerCase();
          if (text[i] === '(') { const e = closeAt(text, i, '(', ')'); if (e < 0) return null; i = e + 1; }
          any = true;
          continue;
        }
        i++;
        const s = i;
        while (i < n && isNameChar(text.charCodeAt(i))) i++;
        const name = text.slice(s, i).toLowerCase();
        if (name === 'before' || name === 'after') { pseudoEl = name; any = true; continue; } // the old one-colon form
        let arg = null;
        if (text[i] === '(') {
          const e = closeAt(text, i, '(', ')');
          if (e < 0) return null;
          arg = text.slice(i + 1, e).trim();
          i = e + 1;
        }
        const p = parsePseudo(name, arg);
        if (!p) return null;
        cp.pseudos.push(p);
        any = true;
        continue;
      }
      if (isNameChar(text.charCodeAt(i))) {
        if (any) return null; // a tag after something else ("a.b c" is fine; ".bdiv" is a class)
        const s = i;
        while (i < n && isNameChar(text.charCodeAt(i))) i++;
        cp.tag = text.slice(s, i).toLowerCase();
        any = true;
        continue;
      }
      break;
    }
    if (!any) return null;
    if (pseudoEl && i < n && text.slice(i).trim()) return null; // nothing may follow a pseudo-element
    comps.push(cp);
  }
  if (!comps.length || comb) return null;
  // right to left: each compound's comb (read before it in the source) is how it joins the next one, to its left
  const parts = comps.reverse();
  let a = 0, b = 0, cc = 0;
  for (const p of parts) {
    const s = specOf(p);
    a += s[0]; b += s[1]; cc += s[2];
  }
  if (pseudoEl) cc++;
  return { parts, spec: a * 10000 + b * 100 + cc, pseudo: pseudoEl };
}

function specOf(p) {
  let a = p.id ? 1 : 0, b = p.classes.length + p.attrs.length, c = p.tag ? 1 : 0;
  for (const ps of p.pseudos) {
    if (ps.name === 'not' || ps.name === 'is') {
      let best = 0;
      for (const s of ps.list) if (s.spec > best) best = s.spec;
      a += Math.floor(best / 10000); b += Math.floor(best / 100) % 100; c += best % 100;
    } else if (ps.name !== 'where') b++;
  }
  return [a, b, c];
}

function closeAt(text, i, open, close) {
  let depth = 0, q = null;
  for (let k = i; k < text.length; k++) {
    const c = text[k];
    if (q) { if (c === '\\') k++; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'") q = c;
    else if (c === open) depth++;
    else if (c === close) { depth--; if (depth === 0) return k; }
  }
  return -1;
}

function unescape(s) { return s.indexOf('\\') < 0 ? s : s.replace(/\\(.)/g, '$1'); }

function parseAttr(body) {
  const m = /^\s*([\w:-]+)\s*(?:([~|^$*]?=)\s*(?:"([^"]*)"|'([^']*)'|([^\s\]]+))\s*(i)?)?\s*$/.exec(body);
  if (!m) return null;
  const v = m[3] ?? m[4] ?? m[5];
  return { name: m[1].toLowerCase(), op: m[2] || null, value: v == null ? null : v, ci: !!m[6] };
}

const SIMPLE = new Set(['hover', 'active', 'focus', 'focus-within', 'focus-visible', 'disabled', 'enabled', 'checked', 'first-child', 'last-child',
  'only-child', 'first-of-type', 'last-of-type', 'empty', 'root', 'scope', 'placeholder-shown', 'link', 'visited', 'any-link', 'required', 'optional',
  'read-only', 'read-write', 'open', 'default', 'invalid', 'valid', 'indeterminate']);

function parsePseudo(name, arg) {
  if (SIMPLE.has(name)) return arg == null ? { name } : null;
  if (name === 'not' || name === 'is' || name === 'where' || name === 'matches') {
    if (arg == null) return null;
    const list = parseSelectorList(arg);
    if (!list) return null;
    return { name: name === 'matches' ? 'is' : name, list };
  }
  if (name === 'nth-child' || name === 'nth-last-child' || name === 'nth-of-type' || name === 'nth-last-of-type') {
    const ab = parseNth(arg || '');
    return ab ? { name, a: ab[0], b: ab[1] } : null;
  }
  return null; // :hover-like names the engine does not know: the rule is dropped
}

function parseNth(s) {
  s = s.replace(/\s+/g, '').toLowerCase();
  if (s === 'odd') return [2, 1];
  if (s === 'even') return [2, 0];
  if (/^[+-]?\d+$/.test(s)) return [0, parseInt(s, 10)];
  const m = /^([+-]?\d*)n([+-]\d+)?$/.exec(s);
  if (!m) return null;
  const a = m[1] === '' || m[1] === '+' ? 1 : m[1] === '-' ? -1 : parseInt(m[1], 10);
  return [a, m[2] ? parseInt(m[2], 10) : 0];
}

// ----------------------------------------------------------------------------------------------------- matching
// Elements are dom.js Elements: tagName (lowercase in .tag), .attrs (Map-like object), .classes (a Set), .parent,
// .kids (child nodes); state from .doc (hover, active, focus).

function elementParent(e) { const p = e.parent; return p && p.nodeType === 1 ? p : null; }
function prevElement(e) {
  const p = e.parent;
  if (!p) return null;
  const k = p.kids;
  for (let i = k.indexOf(e) - 1; i >= 0; i--) if (k[i].nodeType === 1) return k[i];
  return null;
}
function indexAmong(e, ofType, fromEnd) {
  const p = e.parent;
  if (!p) return 1;
  const k = p.kids;
  let n = 0;
  if (fromEnd) {
    for (let i = k.length - 1; i >= 0; i--) { const x = k[i]; if (x.nodeType === 1 && (!ofType || x.tag === e.tag)) { n++; if (x === e) return n; } }
  } else {
    for (let i = 0; i < k.length; i++) { const x = k[i]; if (x.nodeType === 1 && (!ofType || x.tag === e.tag)) { n++; if (x === e) return n; } }
  }
  return n;
}
function nthOk(a, b, idx) {
  if (a === 0) return idx === b;
  const n = (idx - b) / a;
  return n >= 0 && Math.floor(n) === n;
}

function attrOk(e, at) {
  const v = e.getAttribute(at.name);
  if (v == null) return false;
  if (!at.op) return true;
  let have = v, want = at.value;
  if (at.ci) { have = have.toLowerCase(); want = want.toLowerCase(); }
  switch (at.op) {
    case '=': return have === want;
    case '^=': return want !== '' && have.startsWith(want);
    case '$=': return want !== '' && have.endsWith(want);
    case '*=': return want !== '' && have.includes(want);
    case '~=': return have.split(/\s+/).includes(want);
    case '|=': return have === want || have.startsWith(want + '-');
  }
  return false;
}

function pseudoOk(e, p, scope) {
  switch (p.name) {
    case 'hover': return e.doc.inHover(e);
    case 'active': return e.doc.active != null && e.doc.inChain(e.doc.active, e);
    case 'focus': case 'focus-visible': return e.doc.activeElement === e;
    case 'focus-within': return e.doc.activeElement != null && e.doc.inChain(e.doc.activeElement, e);
    case 'disabled': return e.isDisabled();
    case 'enabled': return FORM.has(e.tag) && !e.isDisabled();
    case 'checked': return (e.tag === 'input' && !!e._checked) || (e.tag === 'option' && e.isSelected());
    case 'not': for (const s of p.list) if (matchSel(e, s, scope)) return false; return true;
    case 'is': case 'where': for (const s of p.list) if (matchSel(e, s, scope)) return true; return false;
    case 'first-child': return indexAmong(e, false, false) === 1;
    case 'last-child': return indexAmong(e, false, true) === 1;
    case 'only-child': return indexAmong(e, false, false) === 1 && indexAmong(e, false, true) === 1;
    case 'first-of-type': return indexAmong(e, true, false) === 1;
    case 'last-of-type': return indexAmong(e, true, true) === 1;
    case 'nth-child': return nthOk(p.a, p.b, indexAmong(e, false, false));
    case 'nth-last-child': return nthOk(p.a, p.b, indexAmong(e, false, true));
    case 'nth-of-type': return nthOk(p.a, p.b, indexAmong(e, true, false));
    case 'nth-last-of-type': return nthOk(p.a, p.b, indexAmong(e, true, true));
    case 'empty': for (const k of e.kids) if (k.nodeType === 1 || (k.nodeType === 3 && k.data !== '')) return false; return true;
    case 'root': return e.doc.documentElement === e;
    case 'scope': return scope ? e === scope : e.doc.documentElement === e;
    case 'placeholder-shown': return (e.tag === 'input' || e.tag === 'textarea') && e.hasAttribute('placeholder') && !e.value;
    case 'open': return e.hasAttribute('open');
    case 'required': return e.hasAttribute('required');
    case 'optional': return FORM.has(e.tag) && !e.hasAttribute('required');
    case 'read-only': return !(e.tag === 'input' || e.tag === 'textarea') || e.hasAttribute('readonly');
    case 'read-write': return (e.tag === 'input' || e.tag === 'textarea') && !e.hasAttribute('readonly');
    case 'link': case 'any-link': return e.tag === 'a' && e.hasAttribute('href');
    default: return false; // visited, default, invalid, valid, indeterminate
  }
}
const FORM = new Set(['button', 'input', 'select', 'textarea', 'option', 'optgroup', 'fieldset']);

function compoundOk(e, p, scope) {
  if (p.tag && p.tag !== e.tag) return false;
  if (p.id && e.getAttribute('id') !== p.id) return false;
  if (p.classes.length) { const cl = e.classSet(); for (const c of p.classes) if (!cl.has(c)) return false; }
  for (const a of p.attrs) if (!attrOk(e, a)) return false;
  for (const ps of p.pseudos) if (!pseudoOk(e, ps, scope)) return false;
  return true;
}

// Does element e match selector s (one entry of a parsed list)? scope: the element :scope means.
export function matchSel(e, s, scope) {
  return matchFrom(e, s.parts, 0, scope);
}
function matchFrom(e, parts, k, scope) {
  if (!compoundOk(e, parts[k], scope)) return false;
  if (k + 1 >= parts.length) return true;
  const comb = parts[k].comb;
  if (comb === '>') { const p = elementParent(e); return !!p && matchFrom(p, parts, k + 1, scope); }
  if (comb === ' ') {
    for (let p = elementParent(e); p; p = elementParent(p)) if (matchFrom(p, parts, k + 1, scope)) return true;
    return false;
  }
  if (comb === '+') { const p = prevElement(e); return !!p && matchFrom(p, parts, k + 1, scope); }
  if (comb === '~') {
    for (let p = prevElement(e); p; p = prevElement(p)) if (matchFrom(p, parts, k + 1, scope)) return true;
    return false;
  }
  return false;
}

// Does e match any selector of a parsed list (ignoring ones aimed at pseudo-elements)?
export function matchList(e, list, scope) {
  for (const s of list) if (!s.pseudo && matchSel(e, s, scope)) return true;
  return false;
}

// A cache of parsed selector lists (querySelector is called with the same few strings over and over).
const cache = new Map();
export function compiled(text) {
  let v = cache.get(text);
  if (v === undefined) {
    v = parseSelectorList(text);
    if (cache.size > 2000) cache.clear();
    cache.set(text, v);
  }
  if (!v) throw new SyntaxError(`'${text}' is not a valid selector`);
  return v;
}
