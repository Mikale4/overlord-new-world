// Plays the game headless under Node on the Roblox web engine, as the Roblox build runs it (tools/roblox/js/webmain.js)
// but with the reference bridges (the world as data, the screens as data), to find what breaks before Roblox does:
//   node tools/roblox/webgame.mjs [--size 1280x720] [--touch] [--shots dir] [steps...]
// Steps, run in order:  wait:<seconds>   click:<css selector>[@n]   key:<key>   type:<selector>=<text>   shot:<name>
// A shot draws the screen's GUI objects as Roblox would (guidraw.mjs) into <shots>/<name>.png.
import fs from 'node:fs';
import path from 'node:path';
import { register, createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
// the game's renderer is the Roblox one (as the place maps it: R.builtins["js/render/renderer"])
register('data:text/javascript,' + encodeURIComponent(`
export async function resolve(spec, ctx, next) {
  if (spec.endsWith('/render/renderer.js') && ctx.parentURL && ctx.parentURL.includes('/js/') && !ctx.parentURL.includes('/tools/roblox/')) {
    return next(${JSON.stringify(pathToFileURL(path.join(here, 'js/renderer.js')).href)}, ctx);
  }
  return next(spec, ctx);
}`));

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); if (i < 0) return dflt; const v = args[i + 1]; args.splice(i, 2); return v; };
const flag = (name) => { const i = args.indexOf(name); if (i < 0) return false; args.splice(i, 1); return true; };
const [W, H] = opt('--size', '1280x720').split('x').map(Number);
const touch = flag('--touch');
const shots = opt('--shots', '.');

const gui = await import('./js/webgui.js');
gui.reset();
gui.resize(W, H);
gui.poll();
const { boot } = await import('./js/webmain.js');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css/game.css'), 'utf8');
const t0 = performance.now();
const run = boot(html, css, globalThis, { touch, log: (s) => console.log('[game] ' + s), say: (s) => console.log('[says] ' + s) });
console.log(`booted in ${(performance.now() - t0).toFixed(0)} ms`);
let clock = 0;
const step = (dt) => { clock += dt; run.frame(dt); };
step(0);

const { draw } = await import('./guidraw.mjs');
const DEFAULTS = { Visible: true, ZIndex: 1, AnchorPoint: [0, 0], Position: [0, 0, 0, 0], Size: [0, 100, 0, 100], Rotation: 0, BackgroundColor3: [1, 1, 1],
  BackgroundTransparency: 0, BorderSizePixel: 0, BorderColor3: [0, 0, 0], ClipsDescendants: false, SizeConstraint: 'RelativeXY' };
const GUI = new Set(['Frame', 'TextLabel', 'TextButton', 'TextBox', 'ImageLabel', 'ImageButton', 'ScrollingFrame']);
const convert = (n) => {
  const o = { ClassName: n.c, Name: n.name };
  if (GUI.has(n.c)) Object.assign(o, DEFAULTS);
  if (n.c === 'UIStroke') Object.assign(o, { Enabled: true, Transparency: 0, ApplyStrokeMode: 'Contextual' });
  if (n.c === 'UIGradient') Object.assign(o, { Enabled: true, Rotation: 0 });
  Object.assign(o, n.p);
  o.children = n.kids.map(convert);
  return o;
};
let browser, page;
async function shot(name) {
  if (!browser) {
    const { chromium } = createRequire(import.meta.url)('playwright');
    browser = await chromium.launch();
    page = await browser.newPage({ viewport: { width: W, height: H } });
    await page.setContent('<!doctype html><meta charset="utf-8"><body></body>');
  }
  const tree = { children: [{ ClassName: 'ScreenGui', Enabled: true, IgnoreGuiInset: true, DisplayOrder: 0, children: gui.dump().map(convert) }] };
  await page.evaluate(draw, { tree, W, H, bg: '#3a4a3a' });
  fs.mkdirSync(shots, { recursive: true });
  const file = path.join(shots, name + '.png');
  await page.screenshot({ path: file });
  console.log(`${file}: ${gui.count()} objects, mode ${run.game.mode}`);
}
const centre = (el) => { const r = run.page.rectOf(el); return [r.left + r.width / 2, r.top + r.height / 2]; };
for (const s of args) {
  const i = s.indexOf(':');
  const kind = s.slice(0, i), arg = s.slice(i + 1);
  if (kind === 'wait') { const n = Math.round(Number(arg) * 30); for (let k = 0; k < n; k++) step(1 / 30); }
  else if (kind === 'click') {
    const [sel, nth] = arg.split('@');
    const els = run.doc.querySelectorAll(sel).filter((e) => run.page.rectOf(e).width > 0);
    const el = els[Number(nth || 0)];
    if (!el) { console.log(`click: nothing shown matches ${arg}`); continue; }
    const [x, y] = centre(el);
    const hit = run.page.hitTest(x, y);
    if (hit !== el && !el.contains(hit)) console.log(`click: ${arg} is covered by <${hit?.tag} class="${hit?.getAttribute('class')}">`);
    gui.push(['move', x, y]); gui.push(['down', x, y, 0]); gui.push(['up', x, y, 0]);
    step(1 / 30);
  } else if (kind === 'key') { gui.push(['key', true, arg, arg.length === 1 ? 'Key' + arg.toUpperCase() : arg, false, false, false, false]); step(1 / 30); gui.push(['key', false, arg, arg.length === 1 ? 'Key' + arg.toUpperCase() : arg, false, false, false, false]); step(1 / 30); }
  else if (kind === 'type') {
    const [sel, text] = arg.split('=');
    const el = run.doc.querySelector(sel);
    const id = run.page.gui.idOf(el, 'TextBox');
    gui.push(['focus', id]); gui.push(['text', id, text]); gui.push(['blur', id, false]);
    step(1 / 30);
  } else if (kind === 'shot') await shot(arg);
  else if (kind === 'eval') { console.log(String(new Function('run', 'return ' + arg)(run))); }
  else console.log('unknown step ' + s);
}
if (browser) await browser.close();
const errs = run.doc.errors.length;
console.log(`done at ${clock.toFixed(1)} s of game time, mode ${run.game.mode}, ${gui.count()} GUI objects, ${errs} page errors`);
