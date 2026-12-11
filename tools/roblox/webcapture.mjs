// Captures the game's real screens in Chromium, for checking the Roblox web engine (tools/roblox/js/web) against a
// browser: for each screen, the page's markup, every element's computed style (the properties the engine computes)
// and box, and the advance widths of the characters on screen in each font in use, so the engine can measure text
// the way Chromium did.
//   node tools/roblox/webcapture.mjs [--out dir] [--size 1280x720] [--only title,create0,...] [--png]
// Writes <out>/<screen>.json (default out: tools/roblox/test/web).
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = fileURLToPath(new URL('../..', import.meta.url));
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const out = opt('--out', join(root, 'tools/roblox/test/web'));
const [W, H] = opt('--size', '1280x720').split('x').map(Number);
const png = process.argv.includes('--png'); // also a screenshot of each screen, to set beside the engine's (webpaint.mjs)
const only = opt('--only', '') ? new Set(opt('--only', '').split(',')) : null;

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = join(root, normalize(p).replace(/^([/\\])+/, ''));
    if (!file.startsWith(root)) throw new Error('outside');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

// the properties compared with the engine's computed style
export const CAP_PROPS = ['display', 'position', 'box-sizing', 'z-index', 'float',
  'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width', 'border-top-style', 'border-top-color', 'border-left-color',
  'border-top-left-radius', 'background-color', 'background-image', 'color', 'opacity', 'visibility', 'overflow-x', 'overflow-y',
  'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'text-align', 'text-transform', 'white-space',
  'flex-direction', 'flex-wrap', 'justify-content', 'align-items', 'align-self', 'flex-grow', 'flex-shrink', 'flex-basis', 'row-gap', 'column-gap',
  'grid-template-columns', 'transform', 'pointer-events', 'list-style-type', 'vertical-align', 'text-overflow', 'text-decoration-line',
  'box-shadow', 'text-shadow', 'width', 'height', 'top', 'left', 'right', 'bottom', 'max-width', 'max-height', 'min-width', 'min-height'];

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`http://127.0.0.1:${port}/index.html`);
await page.waitForSelector('.screen.title', { timeout: 120000 });
await page.waitForTimeout(500);
await mkdir(out, { recursive: true });

async function capture(name) {
  if (only && !only.has(name)) return;
  await page.waitForTimeout(150);
  const snap = await page.evaluate((PROPS) => {
    const els = [...document.querySelectorAll('*')];
    const rows = els.map((e) => {
      const cs = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      const st = {};
      for (const p of PROPS) st[p] = cs.getPropertyValue(p);
      const pse = {};
      for (const ps of ['::before', '::after']) { const c = getComputedStyle(e, ps); if (c.content !== 'none' && c.content !== 'normal') pse[ps] = { content: c.content, display: c.display, color: c.color, 'font-size': c.fontSize }; }
      const row = { tag: e.localName, rect: [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 100) / 100), cs: st, pseudo: pse,
        client: [e.clientWidth, e.clientHeight, e.scrollWidth, e.scrollHeight] };
      if (e.getAnimations().length) row.anim = 1; // mid-animation or mid-transition: opacity and transform are in motion
      return row;
    });
    // The text on screen, by font and size: each word (and each piece of a word split after a hyphen or dash, where
    // a line may break) and each character, measured at the size it is set in, with that size's line metrics.
    const sets = new Map();
    const add = (cs, text) => {
      if (!text || !text.trim()) return;
      const size = parseFloat(cs.fontSize);
      const tnum = /tabular-nums/.test(cs.fontVariantNumeric) ? '|tnum' : '';
      const key = `${cs.fontStyle}|${cs.fontWeight}|${cs.fontFamily}|${size}${tnum}`;
      let f = sets.get(key);
      if (!f) { f = new Set(); sets.set(key, f); }
      if (cs.textTransform === 'uppercase') text = text.toUpperCase();
      else if (cs.textTransform === 'lowercase') text = text.toLowerCase();
      else if (cs.textTransform === 'capitalize') text = text.replace(/(^|\s)(\S)/g, (m, a, b) => a + b.toUpperCase());
      for (const w of text.split(/\s+/)) {
        if (!w) continue;
        f.add(w);
        for (const piece of w.split(/(?<=[-\u2013\u2014\/])/)) f.add(piece);
        for (const ch of w) f.add(ch);
      }
    };
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) if (n.parentElement) add(getComputedStyle(n.parentElement), n.data);
    for (const e of els) {
      for (const ps of ['::before', '::after']) { const c = getComputedStyle(e, ps); if (c.content.startsWith('"')) add(c, JSON.parse(c.content)); }
      if (e.localName === 'input' && e.type !== 'checkbox' && e.type !== 'radio' && e.type !== 'range') { add(getComputedStyle(e), e.value); add(getComputedStyle(e), e.placeholder); }
      if (e.localName === 'select' && e.selectedOptions[0]) add(getComputedStyle(e), e.selectedOptions[0].textContent);
      if (e.localName === 'summary') add(getComputedStyle(e), '\u25B8 \u25BE'); // the disclosure markers (widths below)
    }
    const cv = document.createElement('canvas').getContext('2d');
    const tables = {};
    for (const [key, words] of sets) {
      const [style, weight, family, size, tnum] = key.split('|');
      const font = `${style} ${weight} ${size}px ${family}`;
      cv.font = font;
      const w = {};
      if (tnum) {
        // canvas text has no font-variant-numeric: tabular figures are measured as the page sets them
        const sp = document.createElement('span');
        sp.style.cssText = `position:absolute;left:0;top:0;visibility:hidden;font:${font};font-variant-numeric:tabular-nums;white-space:pre`;
        document.body.appendChild(sp);
        for (const t of [' ', ...words]) { sp.textContent = t; w[t] = Math.round(sp.getBoundingClientRect().width * 10000) / 10000; }
        sp.remove();
      } else for (const t of [' ', ...words]) w[t] = Math.round(cv.measureText(t).width * 10000) / 10000;
      const m = cv.measureText('Hxg');
      const xh = cv.measureText('x').actualBoundingBoxAscent;
      // the line box of one line with line-height normal, and where its baseline sits (a 0×0 inline-block marks it)
      const probe = document.createElement('div');
      probe.style.cssText = `position:absolute;left:0;top:0;visibility:hidden;font:${font};line-height:normal;white-space:nowrap`;
      probe.innerHTML = 'Hx<span style="display:inline-block;width:0;height:0"></span>';
      document.body.appendChild(probe);
      const lineH = probe.getBoundingClientRect().height, base = probe.lastChild.getBoundingClientRect().top - probe.getBoundingClientRect().top;
      probe.remove();
      tables[key] = { w, ascent: m.fontBoundingBoxAscent, descent: m.fontBoundingBoxDescent, normal: lineH, baseline: base, xh: Math.round(xh * 10000) / 10000 };
    }
    // a summary's disclosure triangle is drawn as a symbol, not a glyph: its width is where the summary's text starts
    for (const e of els) {
      if (e.localName !== 'summary' || !e.firstChild) continue;
      const cs = getComputedStyle(e);
      if (cs.display !== 'list-item' || cs.listStylePosition !== 'inside') continue;
      const r = document.createRange();
      r.selectNodeContents(e);
      const first = r.getClientRects()[0];
      const box = e.getBoundingClientRect();
      const start = box.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft);
      const size = parseFloat(cs.fontSize);
      const key = `${cs.fontStyle}|${cs.fontWeight}|${cs.fontFamily}|${size}`;
      const t = tables[key];
      if (!t || !first) continue;
      const which = e.parentElement && e.parentElement.open ? '\u25BE' : '\u25B8';
      // the first client rect of the summary's contents begins after the marker
      const kid = e.firstChild.nodeType === 1 ? e.firstChild.getBoundingClientRect().left : first.left;
      t.w[which] = Math.round((kid - start - t.w[' ']) * 10000) / 10000;
    }
    const attrs = (e) => Object.fromEntries([...e.attributes].map((a) => [a.name, a.value]));
    return {
      w: innerWidth, h: innerHeight, htmlAttrs: attrs(document.documentElement), bodyAttrs: attrs(document.body),
      head: document.head.innerHTML, body: document.body.innerHTML, rows, fonts: tables,
      loaded: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family} ${f.weight} ${f.style}`),
      hover: (() => { const h = [...document.querySelectorAll(':hover')]; return h.length ? [...document.querySelectorAll('*')].indexOf(h[h.length - 1]) : -1; })(),
      focus: document.activeElement ? [...document.querySelectorAll('*')].indexOf(document.activeElement) : -1,
    };
  }, CAP_PROPS);
  snap.name = name;
  // each distinct value once: rows hold indexes into snap.vals, in CAP_PROPS order
  const vals = [], at = new Map();
  for (const r of snap.rows) {
    r.v = CAP_PROPS.map((p) => { const x = r.cs[p]; let i = at.get(x); if (i === undefined) { i = vals.length; vals.push(x); at.set(x, i); } return i; });
    delete r.cs;
    if (!Object.keys(r.pseudo).length) delete r.pseudo;
  }
  snap.props = CAP_PROPS; snap.vals = vals;
  await writeFile(join(out, name + '.json'), JSON.stringify(snap));
  if (png) await page.screenshot({ path: join(out, name + '.png') });
  console.log(`${name}: ${snap.rows.length} elements, ${Object.keys(snap.fonts).length} fonts, ${(JSON.stringify(snap).length / 1024).toFixed(0)} KB`);
}
const click = async (sel) => { await page.click(sel); await page.waitForTimeout(200); };

await capture('title');
await click('[data-a=help]');
await capture('help');
await click('[data-close]');
await click('[data-a=settings]');
await capture('settings');
await click('[data-close]').catch(() => page.keyboard.press('Escape'));
await click('[data-a=new]');
for (let s = 0; s <= 5; s++) {
  if (s > 0) await click(`[data-step="${s}"]`);
  await capture('create' + s);
}
await click('[data-step="0"]');
await page.fill('#cname', 'Tester');
await page.dispatchEvent('#cname', 'input');
await click('[data-step="5"]');
await click('[data-start]');
await page.waitForSelector('.hud:not(.hidden)', { timeout: 180000 });
await page.waitForTimeout(1500);
await capture('hud');
await page.keyboard.press('c');
await page.waitForSelector('.modal.menu', { timeout: 20000 }).catch(() => {});
await capture('menu-char');
for (const tab of ['inv', 'quests', 'journal']) {
  const b = await page.$(`.tab[data-tab="${tab}"]`);
  if (!b) continue;
  await b.click();
  await capture('menu-' + tab);
}
if (errors.length) console.log('page errors:\n  ' + errors.slice(0, 10).join('\n  '));
await browser.close();
server.close();
