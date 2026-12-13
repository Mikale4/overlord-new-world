// Installing the game as an app: the manifest, its icons, the offline worker and the Install button's advice.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root));
const pngSize = (buf) => [buf.readUInt32BE(16), buf.readUInt32BE(20)];

test('the manifest names the game, opens it full screen and has every icon it lists, at its size', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.name, 'Overlord — The New World');
  assert.ok(m.short_name.length <= 12, 'a short name fits under a home-screen icon');
  assert.equal(m.start_url, './');
  assert.equal(m.display, 'fullscreen');
  for (const ic of m.icons) {
    assert.ok(existsSync(new URL(ic.src, root)), ic.src);
    const [w, h] = pngSize(read(ic.src)), [sw, sh] = ic.sizes.split('x').map(Number);
    assert.deepEqual([w, h], [sw, sh], `${ic.src} is ${ic.sizes}`);
  }
  assert.ok(m.icons.some((ic) => ic.sizes === '192x192') && m.icons.some((ic) => ic.sizes === '512x512'), 'the sizes a browser needs to offer it');
  assert.ok(m.icons.some((ic) => ic.purpose === 'maskable'));
});

test('the page links the manifest, the icons and the home-screen tags, and the worker is a script that parses', async () => {
  const html = String(read('index.html'));
  assert.match(html, /<link rel="manifest" href="manifest.webmanifest">/);
  for (const f of html.matchAll(/href="(icons\/[^"]+)"/g)) assert.ok(existsSync(new URL(f[1], root)), f[1]);
  assert.match(html, /apple-touch-icon/);
  assert.match(html, /setResourceTimingBufferSize/);
  const sw = String(read('sw.js'));
  assert.doesNotThrow(() => new Function('self', 'caches', 'fetch', sw), 'sw.js parses');
  assert.match(sw, /fetch\(req\)/, 'the game\'s files are asked for fresh first');
  assert.match(String(read('js/main.js')), /initInstall\(\)/);
});

test('the Install button: the browser\'s dialog when there is one, else where this browser keeps the command', async () => {
  const I = await import('../js/ui/install.js');
  assert.equal(I.installed(), false);
  assert.equal(I.canPrompt(), false);
  const r = await I.install();
  assert.equal(r.shown, false);
  assert.match(I.howTo('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', true), /Share button.*Add to Home Screen/);
  assert.match(I.howTo('Mozilla/5.0 (Linux; Android 14; SM-A175F) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36', false), /Install app/);
  assert.match(I.howTo('Mozilla/5.0 (Linux; Android 14) SamsungBrowser/26.0 Chrome/122.0 Mobile Safari/537.36', false), /Add page to/);
  assert.match(I.howTo('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Gecko/20100101 Firefox/133.0', false), /cannot install/);
  assert.match(I.howTo('Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0', false), /Firefox badge.*Chrome, the icon has no badge/s);
  assert.match(I.howTo('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36', false), /address bar/);
});
