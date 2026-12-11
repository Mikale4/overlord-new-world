// The game itself on the Roblox web engine: the web build's page (index.html, css/game.css) is rebuilt by the engine
// (tools/roblox/js/web), the browser's globals the game reads are put in place (document, window, localStorage...),
// and the game starts as js/main.js starts it, its screens drawn as Roblox GUI objects through the GUI bridge
// (./webgui.js, in Roblox WebGui.luau) and its world through the renderer bridge (./bridge.js, in Roblox Bridge.luau).
//
//   const run = boot(html, css, globalThis)   then once a frame: run.frame(dt)
//
// Under Node the same code runs with the reference bridges (tools/roblox/webgame.mjs plays it headless), so a screen
// that breaks here breaks in a test first.
import { Document } from './web/dom.js';
import { StyleSheet, Styler, parseMedia, mediaOk } from './web/css.js';
import { Page } from './web/page.js';
import * as gui from './webgui.js';
import { Game } from '../../../js/game/game.js';
import { UI } from '../../../js/ui/ui.js';

// localStorage: kept in memory here (the Roblox side keeps the saves in a DataStore through the server)
class Storage {
  getItem(k) { return Object.prototype.hasOwnProperty.call(this, String(k)) ? this[String(k)] : null; }
  setItem(k, v) { this[String(k)] = String(v); }
  removeItem(k) { delete this[String(k)]; }
  clear() { for (const k of Object.keys(this)) delete this[k]; }
  key(i) { return Object.keys(this)[i] ?? null; }
  get length() { return Object.keys(this).length; }
}

// a global (Node has a few of its own, some read-only: those are replaced)
function put(G, k, v) {
  try { G[k] = v; if (G[k] === v) return; } catch (e) { /* read-only */ }
  Object.defineProperty(G, k, { value: v, writable: true, configurable: true, enumerable: true });
}

// the browser's globals, as far as the game reads them
export function installGlobals(G, doc, page, opts = {}) {
  const win = doc.window;
  const env = () => ({ width: page.w, height: page.h, coarse: !!opts.touch, hover: !opts.touch });
  win.document = doc;
  win.innerWidth = page.w; win.innerHeight = page.h;
  win.devicePixelRatio = 1;
  win.navigator = { userAgent: 'Roblox', language: 'en', languages: ['en'], maxTouchPoints: opts.touch ? 5 : 0, onLine: false, platform: 'Roblox', vibrate() { return false; } };
  win.location = { href: 'https://roblox.invalid/', origin: 'https://roblox.invalid', protocol: 'https:', host: 'roblox.invalid', hostname: 'roblox.invalid', pathname: '/', search: '', hash: '', reload() {} };
  win.history = { length: 1, state: null, pushState() {}, replaceState() {}, back() {} };
  win.localStorage = opts.storage || new Storage();
  win.matchMedia = (q) => {
    const list = parseMedia(String(q));
    return { media: String(q), get matches() { return mediaOk(list, env()); }, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} };
  };
  win.getComputedStyle = (el) => { page.ensure(); return el._cs || {}; };
  // a browser waits for the player's answer here, and so does Roblox (the GUI bridge puts the question on screen and the
  // game's code waits); where it cannot be asked, the answer is no
  const ask = (kind, msg, dflt) => (gui.ask ? gui.ask(kind, String(msg ?? ''), dflt) : undefined);
  win.alert = (msg) => { if (ask('alert', msg) === undefined && opts.say) opts.say(String(msg)); };
  win.confirm = (msg) => {
    const a = ask('confirm', msg);
    if (a === undefined || a === null) { if (opts.say) opts.say(String(msg)); return false; }
    return !!a;
  };
  win.prompt = (msg, dflt) => { const a = ask('prompt', msg, dflt == null ? '' : String(dflt)); return a == null ? null : String(a); };
  win.fetch = () => Promise.reject(new Error('no network here'));
  win.scrollTo = () => {};
  win.focus = () => {};
  win.blur = () => {};
  win.open = () => null;
  for (const k of ['document', 'innerWidth', 'innerHeight', 'devicePixelRatio', 'navigator', 'location', 'history', 'localStorage', 'matchMedia',
    'getComputedStyle', 'alert', 'confirm', 'prompt', 'fetch']) put(G, k, win[k]);
  put(G, 'window', win);
  put(G, 'self', win);
  put(G, 'addEventListener', (t, f, o) => win.addEventListener(t, f, o));
  put(G, 'removeEventListener', (t, f, o) => win.removeEventListener(t, f, o));
  // the viewport's size follows the screen
  page.onResize = () => { win.innerWidth = page.w; win.innerHeight = page.h; put(G, 'innerWidth', page.w); put(G, 'innerHeight', page.h); };
}

export function boot(html, css, G, opts = {}) {
  const doc = new Document();
  const body = /<body[^>]*>([\s\S]*)<\/body>/i.exec(html);
  doc.body.innerHTML = (body ? body[1] : '').replace(/<script[\s\S]*?<\/script>/gi, '');
  const size = gui.screen();
  const styler = new Styler({ width: size[0], height: size[1] });
  styler.setViewport(size[0], size[1], { coarse: !!opts.touch });
  styler.setSheets([new StyleSheet(css)]);
  const page = new Page(doc, styler, opts.fonts || gui.fonts(), gui, { noCanvas: true });
  installGlobals(G, doc, page, opts);
  const log = opts.log || ((s) => console.log(s));
  doc.onerror = (e) => log('page error: ' + (e && e.stack ? e.stack : e));
  const canvas = doc.getElementById('game');
  const game = new Game(canvas);
  const ui = new UI(game);
  game.setUI(ui);
  ui.showTitle();
  const bootEl = doc.getElementById('boot');
  if (bootEl) bootEl.remove();
  // the game's own frame (js/game/game.js start), then the page drawn
  const frame = (dt) => {
    const step = Math.max(0, Math.min(0.05, dt));
    try { game.update(step); } catch (e) { log('game error: ' + (e && e.stack ? e.stack : e)); if (ui.error) ui.error(e); }
    game.input.endFrame();
    page.frame(dt);
  };
  return { game, ui, page, doc, frame };
}
