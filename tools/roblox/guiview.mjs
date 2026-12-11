// Draws Roblox screens from a play-test, as near as a browser can, to check their layout without Studio.
//   node tools/roblox/playtest.mjs <place> --side client --inputs <plan that calls api.snapshot(name)> > out.txt
//   node tools/roblox/guiview.mjs out.txt <dir> [--phone]       -> <dir>/<name>.png (1280x720; --phone adds 844x390)
// It follows Roblox's rules where they matter for layout: UDim2 sizes and positions, AnchorPoint, SizeConstraint,
// UIAspectRatioConstraint (FitWithinMaxSize), UIPadding, UICorner (scale of the shorter side, at most half),
// UIStroke (outside the border), UIGradient (it multiplies the object's own colour: a dark frame stays dark),
// TextScaled (the largest size that fits, wrapped, capped at 100 and by UITextSizeConstraint), ZIndex among siblings,
// ClipsDescendants, Visible. Fonts are stand-ins (serif for Fondamento/Merriweather/Garamond, sans for Gotham);
// what is behind the screens (the 3D world) is a flat blue.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { draw } from './guidraw.mjs';

const { chromium } = createRequire(import.meta.url)('playwright'); // the copy installed with the browser

const args = process.argv.slice(2);
const [input, outDir = '.'] = args.filter((a) => !a.startsWith('--'));
const sizes = [[1280, 720], ...(args.includes('--phone') ? [[844, 390]] : [])];
const shots = fs.readFileSync(input, 'utf8').split('\n').filter((l) => l.includes('@@GUI ')).map((l) => {
  const m = /@@GUI ("(?:[^"\\]|\\.)*") (\S+) (.*)$/.exec(l);
  return { name: JSON.parse(m[1]), t: +m[2], tree: JSON.parse(m[3]) };
});
if (!shots.length) { console.error(`No snapshots in ${input} (the plan calls api.snapshot(name))`); process.exit(1); }
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
for (const [W, H] of sizes) {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.setContent('<!doctype html><meta charset="utf-8"><body></body>');
  for (const s of shots) {
    await page.evaluate(draw, { tree: s.tree, W, H });
    const file = path.join(outDir, `${s.name.replace(/[^\w .-]+/g, '_')}${sizes.length > 1 ? `-${W}x${H}` : ''}.png`);
    await page.screenshot({ path: file });
    console.log(`${file} (at ${s.t.toFixed(1)} s)`);
  }
  await page.close();
}
await browser.close();
