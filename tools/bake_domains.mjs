// The pictures of the four domains that meet when one is answered with another (js/game/clashview.js), taken in the game
// itself: each domain opened in a battle, with nobody in it and no words over it.
//   node tools/serve.mjs   (PORT=8131)   then   PORT=8131 node tools/bake_domains.mjs [world ...]
// writes assets/domains/<world>.webp (through Playwright, and Python's Pillow for the webp). Needed again only when a domain's scenery changes.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const { chromium } = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url)('playwright');
const OUT = new URL('../assets/domains/', import.meta.url).pathname, PORT = process.env.PORT || 8080;
// who opens it, and where the camera stands (of the field's middle, in its half-widths, looking the way the domain opened): eye, look, how wide
const WORLDS = {
  void: ['gojo', 'k_unlimited_void', [0, 0.35, 1.3], [0, 1, -1], 66],
  shrine: ['sukuna', 'k_malevolent_shrine', [0, 0.35, 1.5], [0, 1.15, -1], 62],
  purgatory: ['hellsing', 'purgatory', [0.1, 0.3, 1.2], [-0.05, 0.5, -1], 66],
  wonder: ['trick', 'wonderland', [0.1, 0.34, 1.25], [-0.1, 0.42, -1], 66],
};
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
fs.mkdirSync(OUT, { recursive: true });
await Promise.all((process.argv[2] ? process.argv.slice(2) : Object.keys(WORLDS)).map(async (world) => {
  const [who, ab, eye, look, fov] = WORLDS[world], p = await br.newPage({ viewport: { width: 1280, height: 800 } });
  p.setDefaultTimeout(90000); p.on('pageerror', (e) => console.log(world, e.message));
  await p.goto(`http://localhost:${PORT}/index.html`); await p.waitForFunction(() => window.__game?.ui);
  await p.evaluate(async ([who, ab]) => {
    const g = window.__game, u = g.ui, I = (f) => import('/js/' + f);
    g.newGame({ name: 'Nobody', sex: 'f', race: 'human', cls: 'jb_ranger', attrs: { str: 10, dex: 16, con: 12, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'road' });
    u.screen?.remove(); u.screen = null; g.mode = 'explore'; u.showHUD(); g.chronicleBusy = () => true; g.safeTime = true; g.settings.battleTalk = 'Off';
    const C = await I('rpg/combat.js'), CH = await I('rpg/character.js'), G = await I('rpg/guests.js'), J = await I('sim/jujutsu.js'), HS = await I('sim/hellsing.js'), TT = await I('sim/traptrick.js');
    const c = who === 'hellsing' ? HS.buildHellsing() : who === 'trick' ? TT.buildTrapTrick(70) : J.buildSorcerer(who);
    G.guestTo(c, 100); CH.suitSkills(c); CH.restore(c);
    const o = C.unitFromChar(c, 'ally', { uid: 'H0', controlled: true }); if (!o.abilities.includes(ab)) o.abilities.push(ab); o.mp = o.maxMp = 9999;
    const B = g.startBattle({ enemies: [C.unitFromMonster('ogre', 'enemy', { lvl: 70, uid: 'e0' })], title: '', allies: [o] });
    await new Promise((r) => setTimeout(r, 1500));
    B.cur = o; o.acted = false; o.cds = {}; B.events.length = 0; B.act(o, ab, o.x, o.z);
    await g.battleView.play(B.events.splice(0));
  }, [who, ab]);
  await p.evaluate(([eye, look, fov]) => {
    const v = window.__game.battleView, G = v.b.grid, R = Math.max(G.w, G.h) / 2, c = v.wpos(G.w / 2, G.h / 2), t = v.domain?.turn || 0, at = ([x, y, z]) => () => c.clone().add({ x: (x * Math.cos(t) + z * Math.sin(t)) * R, y: y * R, z: (z * Math.cos(t) - x * Math.sin(t)) * R });
    for (const m of v.models.values()) { m.visible = false; m.userData.stowed = true; if (m.userData.ring) m.userData.ring.visible = false; }
    v.tiles.visible = v.grid.visible = false;
    const css = document.createElement('style'); css.textContent = 'body > *:not(canvas):not(:has(canvas)), #ui, .ulabel, .callout, .banner, .bt-cinebars, [class^="bt-"], .floater { visibility: hidden !important; }'; document.head.append(css);
    v.cine.scene({ hard: true, dur: 60, fov, eye: at(eye), look: at(look) }, null);
  }, [eye, look, fov]);
  await p.waitForTimeout(2500);
  const png = path.join(os.tmpdir(), `domain_${world}.png`); await p.screenshot({ path: png });
  execFileSync('python3', ['-c', 'import sys; from PIL import Image; Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2], quality=84, method=6)', png, path.join(OUT, world + '.webp')]);
  fs.rmSync(png); await p.close(); console.log(world, fs.statSync(path.join(OUT, world + '.webp')).size);
}));
await br.close();
