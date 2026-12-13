// Installing the game as an app (manifest.webmanifest, sw.js): on the home screen it opens full screen, like the
// Yu-Gi-Oh! Dark Duel Stories remake's INSTALL button.
// Chrome and Edge can show their own install dialog (beforeinstallprompt), but only once they decide the page has
// been used enough; Firefox, Safari and the rest never do. So the button is always offered (except in the installed
// app itself), and when there is no dialog to show it says where the browser keeps "Add to Home screen".
// Offline: sw.js keeps every file the game has loaded, so the installed game starts and plays with no connection
// (accounts, co-op and saving to an account need one). Not on a local checkout (localhost), unless ?sw=1.
const W = typeof window !== 'undefined' ? window : null;
const N = typeof navigator !== 'undefined' ? navigator : {};
let prompt = null;
const listeners = new Set();
const changed = () => { for (const f of listeners) try { f(); } catch (e) { console.error(e); } };

export const isIOS = () => /iPad|iPhone|iPod/.test(N.userAgent || '') || (N.platform === 'MacIntel' && N.maxTouchPoints > 1);
// running as the installed app (or added to the home screen on iOS)
export function installed() {
  if (N.standalone === true) return true;
  const mm = W && W.matchMedia;
  return !!(mm && (mm('(display-mode: standalone)').matches || mm('(display-mode: fullscreen)').matches));
}
// whether the browser's own install dialog can be shown now
export const canPrompt = () => !!prompt;
export const onChange = (f) => { listeners.add(f); return () => listeners.delete(f); };

// What to do when there is no dialog: where this browser keeps its install command.
export function howTo(ua = N.userAgent || '', ios = isIOS()) {
  if (ios) return 'In Safari, tap the Share button (the square with an arrow), then "Add to Home Screen". The game then opens from your home screen like an app, full screen.';
  if (/SamsungBrowser/.test(ua)) return 'Open the browser menu (☰), then tap "Add page to" and "Home screen". The game then opens from your home screen like an app, full screen.';
  if (/Firefox/.test(ua) && /Android/.test(ua)) return 'Open the browser menu (⋮), then tap "Install" or "Add to Home screen". The game then opens from your home screen like an app, full screen.\n\nFirefox\'s home-screen icons carry a small Firefox badge in the corner (Android adds it, not the game). Installed from Chrome, the icon has no badge.';
  if (/Firefox/.test(ua)) return 'Firefox on a computer cannot install sites as apps. In Chrome or Edge, open this page and use the install button in the address bar or this button.';
  if (/Android/.test(ua)) return 'Open the browser menu (⋮), then tap "Install app" or "Add to Home screen". The game then opens from your home screen like an app, full screen.';
  return 'Open the browser menu (⋮ or …), then choose "Install Overlord — The New World" (in Chrome it can be under "Cast, save and share"), or use the install icon at the right of the address bar. The game then opens in its own window.';
}

// The button: shows the browser's dialog if it can, else returns the instructions to show.
// Resolves to { shown: true, outcome } or { shown: false, text }.
export async function install() {
  if (prompt) {
    const p = prompt;
    prompt = null;
    try { p.prompt(); const c = await p.userChoice; changed(); return { shown: true, outcome: c?.outcome || 'dismissed' }; } catch (e) { changed(); }
  }
  return { shown: false, text: howTo() };
}

// Once, at start: listen for the browser's dialog, and start the offline worker.
export function initInstall() {
  if (!W || !W.addEventListener) return;
  W.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; changed(); });
  W.addEventListener('appinstalled', () => { prompt = null; changed(); });
  const loc = W.location || {};
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(loc.hostname || '') || loc.protocol === 'file:';
  if (!N.serviceWorker || (local && !/[?&]sw=1\b/.test(loc.search || ''))) return;
  N.serviceWorker.register('sw.js').then(() => N.serviceWorker.ready).then((reg) => {
    // the files this page loaded before the worker ran (the first visit): send them to be kept
    setTimeout(() => {
      const urls = (W.performance?.getEntriesByType?.('resource') || []).map((e) => e.name.split('#')[0])
        .filter((u) => u.startsWith(loc.origin) || /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u));
      urls.push(loc.href.split(/[?#]/)[0]);
      reg.active?.postMessage({ type: 'keep', urls });
    }, 3000);
  }).catch((e) => console.warn('Offline play is not available here:', e?.message || e));
}
