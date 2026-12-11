// Draws a tree of Roblox GUI objects in a browser page, as near as a browser can (see guiview.mjs): used by guiview
// (play-test snapshots) and webpaint (the web engine's painter). Runs inside the page (page.evaluate(draw, ...)).
export function draw({ tree, W, H, bg }) {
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
  document.body.style.cssText = `margin:0;width:${W}px;height:${H}px;background:${bg || '#6b8fb5'};position:relative;overflow:hidden`;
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
      const sc = kid(c, 'UIScale');
      const xfs = [];
      if (c.Rotation) xfs.push(`rotate(${c.Rotation}deg)`);
      if (sc && sc.Scale !== 1) { xfs.push(`scale(${sc.Scale})`); s.transformOrigin = `${c.AnchorPoint[0] * 100}% ${c.AnchorPoint[1] * 100}%`; }
      if (xfs.length) s.transform = xfs.join(' ');
      if (c.ClipsDescendants) s.overflow = 'hidden';
      const corner = kid(c, 'UICorner');
      const short = Math.min(w, h);
      if (corner) s.borderRadius = `${Math.min(short / 2, corner.CornerRadius[0] * short + corner.CornerRadius[1])}px`;
      const grad = kid(c, 'UIGradient');
      const a = 1 - c.BackgroundTransparency;
      if (a > 0) {
        if (grad) {
          // two Color3s (a snapshot) or keypoints [[t, r, g, b]...] with [[t, v]...] (the web painter)
          const keys = Array.isArray(grad.Color[0]) && grad.Color[0].length === 4 ? grad.Color : [[0, ...grad.Color[0]], [1, ...grad.Color[1]]];
          const trs = Array.isArray(grad.Transparency[0]) ? grad.Transparency : [[0, grad.Transparency[0]], [1, grad.Transparency[1]]];
          const tAt = (t) => { for (let i = 1; i < trs.length; i++) if (t <= trs[i][0]) { const f = (t - trs[i - 1][0]) / Math.max(1e-6, trs[i][0] - trs[i - 1][0]); return trs[i - 1][1] + (trs[i][1] - trs[i - 1][1]) * f; } return trs[trs.length - 1][1]; };
          const stops = keys.map((k) => `${rgba(mul(c.BackgroundColor3, k.slice(1)), a * (1 - tAt(k[0])))} ${(k[0] * 100).toFixed(2)}%`);
          s.background = `linear-gradient(${grad.Rotation + 90}deg, ${stops.join(', ')})`;
        } else s.background = rgba(c.BackgroundColor3, a);
      }
      const stroke = kid(c, 'UIStroke');
      const texty = c.Text !== undefined;
      const shadows = [];
      const sg = stroke && kid(stroke, 'UIGradient');
      if (sg && (stroke.ApplyStrokeMode === 'Border' || !texty)) {
        // a stroke shaded by a gradient: its first colour on top, its middle on the sides, its last at the bottom
        const at = (i) => rgba(mul(stroke.Color, sg.Color[i].slice(1)), (1 - stroke.Transparency) * (1 - sg.Transparency[i][1]));
        const m = Math.floor(sg.Color.length / 2), t = stroke.Thickness;
        shadows.push(`0 ${-t}px 0 0 ${at(0)}`, `0 ${t}px 0 0 ${at(sg.Color.length - 1)}`, `${-t}px 0 0 0 ${at(m)}`, `${t}px 0 0 0 ${at(m)}`);
      } else if (stroke && (stroke.ApplyStrokeMode === 'Border' || !texty)) shadows.push(`0 0 0 ${stroke.Thickness}px ${rgba(stroke.Color, 1 - stroke.Transparency)}`);
      else if (!corner && a > 0 && c.BorderSizePixel > 0) shadows.push(`0 0 0 ${c.BorderSizePixel}px ${rgba(c.BorderColor3, a)}`);
      if (shadows.length) s.boxShadow = shadows.join(',');
      el.appendChild(d);
      if (texty && (c.Text !== '' || c.PlaceholderText)) {
        const ip = kid(c, 'UIPadding');
        const il = p(ip?.PaddingLeft, w), ir = p(ip?.PaddingRight, w), it = p(ip?.PaddingTop, h), ib = p(ip?.PaddingBottom, h);
        const t = document.createElement('div');
        // a FontFace from the web painter is [CSS family list, weight, style]: drawn in that very font
        const [family, weight, fstyle] = Array.isArray(c.FontFace) ? c.FontFace : (FONTS[c.Font] || ['Arial, sans-serif', 400]);
        const wrap = c.TextWrapped || c.TextScaled;
        t.style.cssText = `position:absolute;left:${il}px;top:${it}px;width:${w - il - ir}px;height:${h - it - ib}px;display:flex;` +
          `align-items:${{ Top: 'flex-start', Center: 'center', Bottom: 'flex-end' }[c.TextYAlignment]};` +
          `justify-content:${{ Left: 'flex-start', Center: 'center', Right: 'flex-end' }[c.TextXAlignment]};` +
          `text-align:${c.TextXAlignment.toLowerCase()};font-family:${family};font-weight:${weight};line-height:1.12;` +
          `color:${rgba(c.TextColor3, 1 - c.TextTransparency)};white-space:${wrap ? 'normal' : 'pre'};overflow-wrap:normal;font-style:${fstyle || 'normal'}`;
        if (c.TextTruncate === 'AtEnd') { t.style.overflow = 'hidden'; t.style.display = 'block'; t.style.textOverflow = 'ellipsis'; t.style.lineHeight = `${h - it - ib}px`; }
        if (c.TextStrokeTransparency !== undefined && c.TextStrokeTransparency < 1) t.style.textShadow = `0 0 2px ${rgba(c.TextStrokeColor3, 1 - c.TextStrokeTransparency)}`;
        if (stroke && stroke.ApplyStrokeMode !== 'Border') t.style.webkitTextStroke = `${stroke.Thickness}px ${rgba(stroke.Color, 1 - stroke.Transparency)}`;
        const span = document.createElement('span');
        span.textContent = c.Text === '' && c.PlaceholderText ? c.PlaceholderText : c.Text;
        if (c.Text === '' && c.PlaceholderText) t.style.color = rgba(c.PlaceholderColor3 || [0.6, 0.6, 0.6], 1);
        t.appendChild(span);
        d.appendChild(t);
        const lim = kid(c, 'UITextSizeConstraint');
        if (c.TextScaled) fits.push({ t, span, max: Math.min(100, lim ? lim.MaxTextSize : 100), min: lim ? lim.MinTextSize : 1 });
        else t.style.fontSize = `${c.TextSize}px`;
      }
      if (c.ClassName === 'ScrollingFrame') {
        s.overflow = 'hidden';
        const inner = document.createElement('div');
        const cp = c.CanvasPosition || [0, 0], cv = c.CanvasSize || [0, w, 0, h];
        const iw = cv[0] * w + cv[1], ih = cv[2] * h + cv[3];
        inner.style.cssText = `position:absolute;left:${-cp[0]}px;top:${-cp[1]}px;width:${iw}px;height:${ih}px`;
        d.appendChild(inner);
        place(c, inner, iw, ih);
        if (ih > h + 1) { const bar = document.createElement('div'); bar.style.cssText = `position:absolute;right:0;top:${cp[1] / ih * h}px;width:${c.ScrollBarThickness ?? 6}px;height:${h * h / ih}px;background:${rgba(c.ScrollBarImageColor3 || [0.5, 0.5, 0.5], 1 - (c.ScrollBarImageTransparency || 0))};border-radius:3px`; d.appendChild(bar); }
      } else place(c, d, w, h);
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

