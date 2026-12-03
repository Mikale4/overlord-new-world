// Entry point: build the game and show the title screen.
import { Game } from './game/game.js';
import { UI } from './ui/ui.js';

const canvas = document.getElementById('game');
let game;
try {
  game = new Game(canvas);
  const ui = new UI(game);
  game.setUI(ui);
  ui.showTitle();
  game.start();
  window.__game = game; // for debugging from the console
} catch (e) {
  console.error(e);
  document.getElementById('boot').textContent = 'Failed to start: ' + e.message;
}
document.getElementById('boot')?.remove();
// Save when the tab is hidden or closed so progress isn't lost on phones.
window.addEventListener('visibilitychange', () => { if (document.hidden && game?.S) game.autosave('hidden', true); });
window.addEventListener('pagehide', () => { if (game?.S) game.autosave('closed', true); });
