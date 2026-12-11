// The HTML parser behind innerHTML in the Roblox web engine (tools/roblox/js/web/dom.js). The game writes its own
// HTML, so this reads what it writes the way a browser would: tags and attributes (any case, quoted or not, valueless),
// text with character references, comments, void elements (br, img, input...), raw text in textarea/script/style,
// and the tag soup browsers mend: an open <p> closes at a block, <li> at the next <li>, <option>, <tr>, <td>/<th>
// at their next sibling, a <tr> straight inside a <table> gets the <tbody> a browser adds, and a stray end tag closes
// up to its element or is ignored.

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const RAW = new Set(['textarea', 'script', 'style', 'title']);
// elements that close an open <p>
const CLOSES_P = new Set(['address', 'article', 'aside', 'blockquote', 'details', 'div', 'dl', 'fieldset', 'figcaption', 'figure', 'footer',
  'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hr', 'main', 'menu', 'nav', 'ol', 'p', 'pre', 'section', 'table', 'ul']);

export const ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', middot: '·', times: '×', divide: '÷', hellip: '…', mdash: '—', ndash: '–',
  rarr: '→', larr: '←', uarr: '↑', darr: '↓', harr: '↔', rArr: '⇒', bull: '•', copy: '©', reg: '®', deg: '°', plusmn: '±', minus: '−',
  frac12: '½', frac14: '¼', frac34: '¾', sup2: '²', sup3: '³', laquo: '«', raquo: '»', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”',
  hearts: '♥', spades: '♠', clubs: '♣', diams: '♦', star: '☆', starf: '★', check: '✓', cross: '✗', le: '≤', ge: '≥', ne: '≠', infin: '∞',
  para: '¶', sect: '§', dagger: '†', Dagger: '‡', prime: '′', Prime: '″', thinsp: ' ', ensp: ' ', emsp: ' ', zwj: '‍',
  zwnj: '‌', shy: '­', euro: '€', pound: '£', yen: '¥', cent: '¢', loz: '◊', oline: '‾', trade: '™',
};

export function decodeEntities(s) {
  if (s.indexOf('&') < 0) return s;
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|[A-Za-z][A-Za-z0-9]*);?/g, (m, body) => {
    if (body.charCodeAt(0) === 35) { // #
      const n = body[1] === 'x' || body[1] === 'X' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : '�';
    }
    const v = ENTITIES[body];
    return v != null ? v : m;
  });
}

const isSpace = (c) => c === 32 || c === 9 || c === 10 || c === 13 || c === 12;
const isTagStart = (c) => (c >= 65 && c <= 90) || (c >= 97 && c <= 122);

// Parses html into child nodes of `parent` (an Element or a DocumentFragment of doc).
export function parseInto(doc, parent, html) {
  html = String(html ?? '');
  const n = html.length;
  const stack = [parent];
  const top = () => stack[stack.length - 1];
  let i = 0, textStart = 0;
  const flushText = (end) => {
    if (end > textStart) top().appendChild(doc.createTextNode(decodeEntities(html.slice(textStart, end))));
  };
  const closeTo = (k) => { stack.length = k; };
  const findOpen = (tag, stopAt) => {
    for (let k = stack.length - 1; k > 0; k--) {
      const t = stack[k].tag;
      if (t === tag) return k;
      if (stopAt && stopAt.has(t)) return -1;
    }
    return -1;
  };
  const STOP_LI = new Set(['ul', 'ol', 'menu']);
  const STOP_ROW = new Set(['table', 'tbody', 'thead', 'tfoot']);
  const STOP_CELL = new Set(['tr', 'table']);
  const STOP_OPT = new Set(['select', 'datalist', 'optgroup']);
  while (i < n) {
    const lt = html.indexOf('<', i);
    if (lt < 0) break;
    const c1 = html.charCodeAt(lt + 1);
    // a comment
    if (c1 === 33 && html.startsWith('<!--', lt)) {
      flushText(lt);
      const e = html.indexOf('-->', lt + 4);
      i = textStart = e < 0 ? n : e + 3;
      continue;
    }
    if (c1 === 33 || c1 === 63) { // <!doctype ...>, <?...?>
      flushText(lt);
      const e = html.indexOf('>', lt);
      i = textStart = e < 0 ? n : e + 1;
      continue;
    }
    // an end tag
    if (c1 === 47 && isTagStart(html.charCodeAt(lt + 2))) {
      flushText(lt);
      let j = lt + 2;
      while (j < n && !isSpace(html.charCodeAt(j)) && html[j] !== '>') j++;
      const tag = html.slice(lt + 2, j).toLowerCase();
      const e = html.indexOf('>', j);
      i = textStart = e < 0 ? n : e + 1;
      if (tag === 'br') { top().appendChild(doc.createElement('br')); continue; } // </br> is a <br>, as in browsers
      const k = findOpen(tag, null);
      if (k > 0) closeTo(k);
      else if (tag === 'p') top().appendChild(doc.createElement('p')); // a </p> with none open makes an empty one
      continue;
    }
    if (!isTagStart(c1)) { i = lt + 1; continue; } // a lone "<" is text
    // a start tag
    flushText(lt);
    let j = lt + 1;
    while (j < n && !isSpace(html.charCodeAt(j)) && html[j] !== '>' && html[j] !== '/') j++;
    const tag = html.slice(lt + 1, j).toLowerCase();
    const attrs = [];
    let selfClose = false;
    for (;;) {
      while (j < n && isSpace(html.charCodeAt(j))) j++;
      if (j >= n) break;
      const c = html[j];
      if (c === '>') { j++; break; }
      if (c === '/') { j++; if (html[j] === '>') { selfClose = true; j++; break; } continue; }
      const s = j;
      while (j < n && !isSpace(html.charCodeAt(j)) && html[j] !== '>' && html[j] !== '=' && !(html[j] === '/' && html[j + 1] === '>')) j++;
      const name = html.slice(s, j);
      while (j < n && isSpace(html.charCodeAt(j))) j++;
      let value = '';
      if (html[j] === '=') {
        j++;
        while (j < n && isSpace(html.charCodeAt(j))) j++;
        const q = html[j];
        if (q === '"' || q === "'") {
          const e = html.indexOf(q, j + 1);
          value = html.slice(j + 1, e < 0 ? n : e);
          j = e < 0 ? n : e + 1;
        } else {
          const vs = j;
          while (j < n && !isSpace(html.charCodeAt(j)) && html[j] !== '>') j++;
          value = html.slice(vs, j);
        }
      }
      if (name) attrs.push(name, decodeEntities(value));
    }
    i = textStart = j;
    // mend the tag soup before placing it
    if (CLOSES_P.has(tag)) { const k = findOpen('p', new Set(['button', 'table', 'div', 'li', 'td', 'th'])); if (k > 0) closeTo(k); }
    if (tag === 'li') { const k = findOpen('li', STOP_LI); if (k > 0) closeTo(k); }
    if (tag === 'option') { const k = findOpen('option', STOP_OPT); if (k > 0) closeTo(k); }
    if (tag === 'dt' || tag === 'dd') { const k = Math.max(findOpen('dt', new Set(['dl'])), findOpen('dd', new Set(['dl']))); if (k > 0) closeTo(k); }
    if (tag === 'tr') {
      const k = findOpen('tr', STOP_ROW);
      if (k > 0) closeTo(k);
      if (top().tag === 'table') { const tb = doc.createElement('tbody'); top().appendChild(tb); stack.push(tb); }
    }
    if (tag === 'td' || tag === 'th') {
      const k = Math.max(findOpen('td', STOP_CELL), findOpen('th', STOP_CELL));
      if (k > 0) closeTo(k);
      if (top().tag === 'table' || top().tag === 'tbody' || top().tag === 'thead' || top().tag === 'tfoot') {
        if (top().tag === 'table') { const tb = doc.createElement('tbody'); top().appendChild(tb); stack.push(tb); }
        const tr = doc.createElement('tr'); top().appendChild(tr); stack.push(tr);
      }
    }
    if ((tag === 'tbody' || tag === 'thead' || tag === 'tfoot') && top().tag !== 'table') {
      const k = findOpen('table', null);
      if (k > 0) closeTo(k + 1);
    }
    const el = doc.createElement(tag, top().ns === 'svg' || tag === 'svg' ? 'svg' : null);
    for (let a = 0; a < attrs.length; a += 2) {
      const nm = el.ns === 'svg' ? attrs[a] : attrs[a].toLowerCase();
      if (!el.hasAttribute(nm)) el.setAttribute(nm, attrs[a + 1]);
    }
    top().appendChild(el);
    if (VOID.has(tag) || (selfClose && el.ns === 'svg')) continue;
    if (RAW.has(tag)) {
      const close = html.toLowerCase().indexOf('</' + tag, i);
      const end = close < 0 ? n : close;
      let raw = html.slice(i, end);
      if (tag === 'textarea' && raw.charCodeAt(0) === 10) raw = raw.slice(1); // a newline straight after <textarea> is dropped
      if (raw) el.appendChild(doc.createTextNode(tag === 'textarea' || tag === 'title' ? decodeEntities(raw) : raw));
      const e = close < 0 ? n : html.indexOf('>', close);
      i = textStart = e < 0 ? n : e + 1;
      continue;
    }
    stack.push(el);
  }
  flushText(n);
}

// ---------------------------------------------------------------------------------------------------- writing
const escText = (s) => s.replace(/[&<> ]/g, (c) => (c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : '&nbsp;'));
const escAttr = (s) => s.replace(/[&" ]/g, (c) => (c === '&' ? '&amp;' : c === '"' ? '&quot;' : '&nbsp;'));

export function serialize(node) {
  if (node.nodeType === 3) return node.parent && RAW.has(node.parent.tag) && node.parent.tag !== 'textarea' ? node.data : escText(node.data);
  if (node.nodeType === 8) return `<!--${node.data}-->`;
  if (node.nodeType !== 1) return serializeKids(node);
  let s = '<' + node.tag;
  for (const [k, v] of node.allAttrs()) s += v === '' ? ` ${k}` : ` ${k}="${escAttr(v)}"`;
  s += '>';
  if (VOID.has(node.tag)) return s;
  return s + serializeKids(node) + `</${node.tag}>`;
}
export function serializeKids(node) {
  let s = '';
  for (const k of node.kids) s += serialize(k);
  return s;
}
