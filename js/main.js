// Entry point: build the game and show the title screen.
import { Game } from './game/game.js';
import { UI } from './ui/ui.js';
import { Demo } from './demo/demo.js';

const canvas = document.getElementById('game');
let game;
try {
  game = new Game(canvas);
  const ui = new UI(game);
  game.setUI(ui);
  game.demo = new Demo(game); // the Demo: the game playing itself (demo/demo.js), from the title's Demo button
  window.Demo = game.demo;
  ui.showTitle();
  game.start();
  // ?demo=new|continue&speed=64&blind=1: a demo at once (developer runs)
  const q = new URLSearchParams(location.search);
  if (q.get('demo')) game.demo.start({ fresh: q.get('demo') !== 'continue', speed: +q.get('speed') || undefined, blind: q.get('blind') === '1' });
  // accounts (game/account.js): found only where the page runs on claude.ai; the title shows what it finds
  game.cloud.on(() => ui.accountChanged());
  game.cloud.init().catch((e) => console.error(e));
  window.__game = game; // for debugging from the console
} catch (e) {
  console.error(e);
  document.getElementById('boot').textContent = 'Failed to start: ' + e.message;
}
document.getElementById('boot')?.remove();
// Save when the tab is hidden or closed so progress isn't lost on phones.
window.addEventListener('visibilitychange', () => { if (document.hidden && game?.S) game.autosave('hidden', true); });
window.addEventListener('pagehide', () => { if (game?.S) game.autosave('closed', true); });
