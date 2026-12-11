// Pictures of what the Roblox web engine paints for the captured game screens, to set beside Chromium's:
//   node tools/roblox/webpaint.mjs [--out dir] [--only title,settings,...] [--time seconds]
// Each screen (tools/roblox/test/web/<name>.json) is rebuilt, styled, laid out and painted into Roblox GUI objects
// (tools/roblox/js/web/paint.js); the objects are drawn as Roblox would draw them (guidraw.mjs) into <out>/<name>.png.
// Text is set in the page's own fonts here, so the picture shows the engine's work, not Roblox's fonts.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { draw } from './guidraw.mjs';
import { SCREENS, loadScreen, FontBook } from '../../tests/web_fixture.mjs';
import { Layout } from './js/web/layout.js';
import { Painter } from './js/web/paint.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); return i < 0 ? dflt : args[i + 1]; };
const outDir = opt('--out', '.');
const only = opt('--only', '') ? opt('--only', '').split(',') : SCREENS;
const time = Number(opt('--time', '5'));

// the painter's nodes → the snapshot shape guidraw reads (ClassName, properties, children)
const DEFAULTS = { Visible: true, ZIndex: 1, AnchorPoint: [0, 0], Position: [0, 0, 0, 0], Size: [0, 100, 0, 100], Rotation: 0, BackgroundColor3: [1, 1, 1],
  BackgroundTransparency: 0, BorderSizePixel: 0, BorderColor3: [0, 0, 0], ClipsDescendants: false, SizeConstraint: 'RelativeXY' };
const GUI = new Set(['Frame', 'TextLabel', 'TextButton', 'TextBox', 'ImageLabel', 'ImageButton', 'ScrollingFrame']);
function convert(n) {
  const o = { ClassName: n.c, Name: n.k };
  if (GUI.has(n.c)) Object.assign(o, DEFAULTS);
  if (n.c === 'UIStroke') Object.assign(o, { Enabled: true, Transparency: 0, ApplyStrokeMode: 'Contextual' });
  if (n.c === 'UIGradient') Object.assign(o, { Enabled: true, Rotation: 0 });
  Object.assign(o, n.p);
  o.children = n.kids.map(convert);
  return o;
}

const { chromium } = createRequire(import.meta.url)('playwright');
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
let page, pw = 0, ph = 0;
for (const name of only) {
  const { snap, doc, styler } = loadScreen(name);
  const L = new Layout(doc, styler, new FontBook(snap));
  L.run(snap.w, snap.h);
  const P = new Painter(L, {});
  // animations start when an element is first painted: paint at 0 s, then show the screen `time` seconds on
  P.time = 0;
  P.paint();
  P.time = time;
  const root = P.paint();
  let count = 0;
  const countAll = (n) => { count++; n.kids.forEach(countAll); };
  countAll(root);
  const tree = { children: [{ ClassName: 'ScreenGui', Enabled: true, IgnoreGuiInset: true, DisplayOrder: 0, children: [convert(root)] }] };
  if (!page || pw !== snap.w || ph !== snap.h) {
    if (page) await page.close();
    page = await browser.newPage({ viewport: { width: snap.w, height: snap.h } });
    pw = snap.w; ph = snap.h;
    // the page's own fonts, so the text in the picture is the engine's placing of it
    await page.setContent(`<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500;600;700&family=EB+Garamond:ital,wght@0,400;0,500;0,600;1,400&display=swap"><body></body>`);
    await page.evaluate(() => document.fonts.ready);
  }
  await page.evaluate(draw, { tree, W: snap.w, H: snap.h, bg: '#1a1e24' });
  await page.waitForTimeout(100);
  const file = path.join(outDir, `${name}.png`);
  await page.screenshot({ path: file });
  console.log(`${file}: ${count} objects`);
}
await browser.close();
