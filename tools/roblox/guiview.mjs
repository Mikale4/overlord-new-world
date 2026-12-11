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

function draw({ tree, W, H }) {
  const FONTS = {
    Fondamento: ['"Palatino Linotype", Palatino, Georgia, serif', 400], Garamond: ['Garamond, Georgia, serif', 400],
    Merriweather: ['Merriweather, Georgia, serif', 400], GothamMedium: ['Helvetica, Arial, sans-serif', 500],
    GothamBold: ['Helvetica, Arial, sans-serif', 700], Gotham: ['Helvetica, Arial, sans-serif', 400],
    SourceSansBold: ['Arial, sans-serif', 700], SourceSansSemibold: ['Arial, sans-serif', 600],
  };
  const rgba = (c, a = 1) => `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${Math.max(0, Math.min(1, a))})`;
  const mul = (a, b) => [a[0] * b[0], a[1] * b[1], a[2] * b[2]];
  const kid = (n, cls) => n.children.find((k) => k.ClassName === cls && k.Enabled !== false);
  const GUI = new Set(['Frame', 'TextLabel', 'TextButton', 'TextBox', 'ImageLabel', 'ImageButton', 'ScrollingFrame']);
  document.body.innerHTML = '';
  document.body.style.cssText = `margin:0;width:${W}px;height:${H}px;background:#6b8fb5;position:relative;overflow:hidden`;
  const fits = [];
  function place(node, el, pw, ph) {
    const pad = kid(node, 'UIPadding');
    const p = (u, s) => (u ? u[0] * s + u[1] : 0);
    const pl = p(pad?.PaddingLeft, pw), pr = p(pad?.PaddingRight, pw), pt = p(pad?.PaddingTop, ph), pb = p(pad?.PaddingBottom, ph);
    const cw = pw - pl - pr, ch = ph - pt - pb;
    for (const c of node.children) {
      if (!GUI.has(c.ClassName) || !c.Visible) continue;
      const bx = c.SizeConstraint === 'RelativeYY' ? ch : cw, by = c.SizeConstraint === 'RelativeXX' ? cw : ch;
      let w = c.Size[0] * bx + c.Size[1], h = c.Size[2] * by + c.Size[3];
      const ar = kid(c, 'UIAspectRatioConstraint');
      if (ar && w > 0 && h > 0) { if (w / h > ar.AspectRatio) w = h * ar.AspectRatio; else h = w / ar.AspectRatio; }
      const x = pl + c.Position[0] * cw + c.Position[1] - c.AnchorPoint[0] * w;
      const y = pt + c.Position[2] * ch + c.Position[3] - c.AnchorPoint[1] * h;
      const d = document.createElement('div');
      d.title = c.Name;
      const s = d.style;
      s.cssText = `position:absolute;left:${x}px;top:${y}px;width:${Math.max(0, w)}px;height:${Math.max(0, h)}px;z-index:${c.ZIndex};isolation:isolate;box-sizing:border-box`;
      if (c.Rotation) s.transform = `rotate(${c.Rotation}deg)`;
      if (c.ClipsDescendants) s.overflow = 'hidden';
      const corner = kid(c, 'UICorner');
      const short = Math.min(w, h);
      if (corner) s.borderRadius = `${Math.min(short / 2, corner.CornerRadius[0] * short + corner.CornerRadius[1])}px`;
      const grad = kid(c, 'UIGradient');
      const a = 1 - c.BackgroundTransparency;
      if (a > 0) {
        if (grad) {
          const [c0, c1] = grad.Color, [t0, t1] = grad.Transparency;
          s.background = `linear-gradient(${grad.Rotation + 90}deg, ${rgba(mul(c.BackgroundColor3, c0), a * (1 - t0))}, ${rgba(mul(c.BackgroundColor3, c1), a * (1 - t1))})`;
        } else s.background = rgba(c.BackgroundColor3, a);
      }
      const stroke = kid(c, 'UIStroke');
      const texty = c.Text !== undefined;
      const shadows = [];
      if (stroke && (stroke.ApplyStrokeMode === 'Border' || !texty)) shadows.push(`0 0 0 ${stroke.Thickness}px ${rgba(stroke.Color, 1 - stroke.Transparency)}`);
      else if (!corner && a > 0 && c.BorderSizePixel > 0) shadows.push(`0 0 0 ${c.BorderSizePixel}px ${rgba(c.BorderColor3, a)}`);
      if (shadows.length) s.boxShadow = shadows.join(',');
      el.appendChild(d);
      if (texty && c.Text !== '') {
        const ip = kid(c, 'UIPadding');
        const il = p(ip?.PaddingLeft, w), ir = p(ip?.PaddingRight, w), it = p(ip?.PaddingTop, h), ib = p(ip?.PaddingBottom, h);
        const t = document.createElement('div');
        const [family, weight] = FONTS[c.Font] || ['Arial, sans-serif', 400];
        const wrap = c.TextWrapped || c.TextScaled;
        t.style.cssText = `position:absolute;left:${il}px;top:${it}px;width:${w - il - ir}px;height:${h - it - ib}px;display:flex;` +
          `align-items:${{ Top: 'flex-start', Center: 'center', Bottom: 'flex-end' }[c.TextYAlignment]};` +
          `justify-content:${{ Left: 'flex-start', Center: 'center', Right: 'flex-end' }[c.TextXAlignment]};` +
          `text-align:${c.TextXAlignment.toLowerCase()};font-family:${family};font-weight:${weight};line-height:1.12;` +
          `color:${rgba(c.TextColor3, 1 - c.TextTransparency)};white-space:${wrap ? 'normal' : 'pre'};overflow-wrap:normal`;
        if (stroke && stroke.ApplyStrokeMode !== 'Border') t.style.webkitTextStroke = `${stroke.Thickness}px ${rgba(stroke.Color, 1 - stroke.Transparency)}`;
        const span = document.createElement('span');
        span.textContent = c.Text;
        t.appendChild(span);
        d.appendChild(t);
        const lim = kid(c, 'UITextSizeConstraint');
        if (c.TextScaled) fits.push({ t, span, max: Math.min(100, lim ? lim.MaxTextSize : 100), min: lim ? lim.MinTextSize : 1 });
        else t.style.fontSize = `${c.TextSize}px`;
      }
      place(c, d, w, h);
    }
  }
  const guis = tree.children.filter((g) => g.ClassName === 'ScreenGui' && g.Enabled).sort((a, b) => a.DisplayOrder - b.DisplayOrder);
  for (const g of guis) {
    const top = g.IgnoreGuiInset ? 0 : 58;
    const layer = document.createElement('div');
    layer.style.cssText = `position:absolute;left:0;top:${top}px;width:${W}px;height:${H - top}px;isolation:isolate`;
    document.body.appendChild(layer);
    place(g, layer, W, H - top);
  }
  // TextScaled: the largest whole size at which the text fits its box
  for (const f of fits) {
    const bw = f.t.clientWidth + 0.5, bh = f.t.clientHeight + 0.5;
    let lo = f.min, hi = f.max;
    const ok = (n) => { f.t.style.fontSize = `${n}px`; return f.span.offsetWidth <= bw && f.span.offsetHeight <= bh && f.t.scrollWidth <= bw; };
    while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); if (ok(mid)) lo = mid; else hi = mid - 1; }
    f.t.style.fontSize = `${lo}px`;
  }
}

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
