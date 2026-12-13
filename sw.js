// Service worker: lets the installed game (or a bookmarked page) start and play with no connection.
//  - Every file the game loads is asked for fresh first, so a reload always picks up a new version; the copy kept
//    here is used only when there is no connection. (The game's modules carry no version tag, so serving a kept copy
//    first could mix an old file with new ones.)
//  - The fonts (Google Fonts) never change at a given address: kept here and served from here.
//  - On the very first visit this worker was not running yet when the game loaded, so the page sends the list of
//    files it loaded (js/ui/install.js) and they are kept then.
//  - Accounts, co-op and the save store are on other sites and need a connection; they are not touched here.
// Changing CACHE throws everything away and starts again.
const CACHE = 'onw-1';
const FONTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('onw-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const scope = () => self.registration.scope;
const isPage = (req, url) => req.mode === 'navigate' || url.href === scope() || url.pathname.endsWith('/index.html');
// the page is kept under one address, whichever way it was asked for
const keyOf = (req, url) => (isPage(req, url) ? scope() : url.href.split('#')[0]);

async function fresh(req, url) {
  const cache = await caches.open(CACHE), key = keyOf(req, url);
  try {
    const res = await fetch(req);
    if (res.ok && res.status === 200 && res.type === 'basic') {
      // a page that came through a redirect cannot answer a page load: keep a plain copy
      const plain = res.redirected ? new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers: res.headers }) : res;
      cache.put(key, plain.clone());
      return plain;
    }
    return res;
  } catch (err) {
    const kept = (await cache.match(key)) || (await cache.match(key, { ignoreSearch: true }));
    if (kept) return kept;
    throw err;
  }
}

async function font(req) {
  const cache = await caches.open(CACHE), hit = await cache.match(req.url);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') cache.put(req.url, res.clone());
  return res;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (FONTS.includes(url.hostname)) { e.respondWith(font(req)); return; }
  if (url.origin !== self.location.origin || !req.url.startsWith(scope()) || url.pathname.endsWith('/sw.js')) return;
  e.respondWith(fresh(req, url));
});

// the page: "these are the files I loaded" - keep any not kept yet
self.addEventListener('message', (e) => {
  const d = e.data || {};
  if (d.type !== 'keep' || !Array.isArray(d.urls)) return;
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    for (const u of d.urls) {
      if (typeof u !== 'string') continue;
      let url;
      try { url = new URL(u); } catch { continue; }
      const font = FONTS.includes(url.hostname);
      if (!font && !u.startsWith(scope())) continue;
      const key = font ? u : keyOf({ mode: '' }, url);
      if (await cache.match(key)) continue;
      try { const res = await fetch(u); if (res.ok) await cache.put(key, res); } catch { /* offline: next time */ }
    }
  })());
});
