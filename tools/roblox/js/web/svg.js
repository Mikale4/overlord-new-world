// The game's icons are small inline SVGs (js/ui/icons.js): stroked paths, lines, circles and filled ellipses in a
// 24×24 view box. Roblox has no vector drawing, so the painter draws them from straight pieces: this turns an svg
// element's shapes into polylines (strokes) and ellipses (fills), in view-box units.
//   shapesOf(svg) → { vb: [x, y, w, h], items: [{ kind: 'line', pts: [x0, y0, x1, y1, ...], closed, width, color },
//                                                { kind: 'ellipse', cx, cy, rx, ry, color }] }
// color is the attribute's text ('currentColor', '#hex'...) or undefined for none.

function num(s, d) { const v = parseFloat(s); return isNaN(v) ? d : v; }
function attr(el, name, inherited) {
  for (let e = el; e && e.tag; e = e.parentNode) {
    const v = e.getAttribute(name);
    if (v != null) return v;
    if (!inherited || e.tag === 'svg') break;
  }
  return undefined;
}

// the numbers and commands of path data
function tokens(d) {
  const out = [];
  const re = /([MmLlHhVvCcSsQqTtAaZz])|(-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)/g;
  let m;
  while ((m = re.exec(d)) !== null) out.push(m[1] !== undefined ? m[1] : parseFloat(m[2]));
  return out;
}
const STEPS = 8; // straight pieces per curve
function cubic(pts, x0, y0, x1, y1, x2, y2, x3, y3) {
  for (let i = 1; i <= STEPS; i++) {
    const t = i / STEPS, u = 1 - t;
    pts.push(u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3);
  }
}
function quad(pts, x0, y0, x1, y1, x2, y2) {
  for (let i = 1; i <= STEPS; i++) {
    const t = i / STEPS, u = 1 - t;
    pts.push(u * u * x0 + 2 * u * t * x1 + t * t * x2, u * u * y0 + 2 * u * t * y1 + t * t * y2);
  }
}
// an elliptical arc from (x1, y1) to (x2, y2), as SVG describes it (endpoint parameters → centre parameters)
function arc(pts, x1, y1, rx, ry, phiDeg, large, sweep, x2, y2) {
  if (rx === 0 || ry === 0) { pts.push(x2, y2); return; }
  rx = Math.abs(rx); ry = Math.abs(ry);
  const phi = phiDeg * Math.PI / 180, c = Math.cos(phi), s = Math.sin(phi);
  const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2;
  const xp = c * dx + s * dy, yp = -s * dx + c * dy;
  let lam = (xp * xp) / (rx * rx) + (yp * yp) / (ry * ry);
  if (lam > 1) { lam = Math.sqrt(lam); rx *= lam; ry *= lam; }
  let num2 = rx * rx * ry * ry - rx * rx * yp * yp - ry * ry * xp * xp;
  const den = rx * rx * yp * yp + ry * ry * xp * xp;
  if (num2 < 0) num2 = 0;
  let k = den === 0 ? 0 : Math.sqrt(num2 / den);
  if (large === sweep) k = -k;
  const cxp = k * rx * yp / ry, cyp = -k * ry * xp / rx;
  const cx = c * cxp - s * cyp + (x1 + x2) / 2, cy = s * cxp + c * cyp + (y1 + y2) / 2;
  const ang = (ux, uy, vx, vy) => { const a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy); return a; };
  const t1 = ang(1, 0, (xp - cxp) / rx, (yp - cyp) / ry);
  let dt = ang((xp - cxp) / rx, (yp - cyp) / ry, (-xp - cxp) / rx, (-yp - cyp) / ry);
  if (!sweep && dt > 0) dt -= 2 * Math.PI;
  else if (sweep && dt < 0) dt += 2 * Math.PI;
  const n = Math.max(2, Math.ceil(Math.abs(dt) / (Math.PI / 8)));
  for (let i = 1; i <= n; i++) {
    const t = t1 + dt * i / n;
    const ex = rx * Math.cos(t), ey = ry * Math.sin(t);
    pts.push(c * ex - s * ey + cx, s * ex + c * ey + cy);
  }
}
// path data → [{ pts, closed }]
export function pathLines(d) {
  const tk = tokens(d);
  const subs = [];
  let cur = null, x = 0, y = 0, sx = 0, sy = 0, cmd = '', lcx = 0, lcy = 0, lqx = 0, lqy = 0, prev = '';
  let i = 0;
  const n = () => { const v = tk[i]; i++; return typeof v === 'number' ? v : 0; };
  const start = (nx, ny) => { cur = { pts: [nx, ny], closed: false }; subs.push(cur); sx = nx; sy = ny; };
  while (i < tk.length) {
    if (typeof tk[i] === 'string') { cmd = tk[i]; i++; if (cmd === 'Z' || cmd === 'z') { if (cur) { cur.closed = true; x = sx; y = sy; } prev = 'Z'; continue; } }
    else if (!cmd) { i++; continue; }
    const rel = cmd === cmd.toLowerCase();
    const C = cmd.toUpperCase();
    const ox = rel ? x : 0, oy = rel ? y : 0;
    if (!cur && C !== 'M') start(x, y);
    switch (C) {
      case 'M': { x = ox + n(); y = oy + n(); start(x, y); cmd = rel ? 'l' : 'L'; break; }
      case 'L': { x = ox + n(); y = oy + n(); cur.pts.push(x, y); break; }
      case 'H': { x = ox + n(); cur.pts.push(x, y); break; }
      case 'V': { y = oy + n(); cur.pts.push(x, y); break; }
      case 'C': {
        const x1 = ox + n(), y1 = oy + n(), x2 = ox + n(), y2 = oy + n(), ex = ox + n(), ey = oy + n();
        cubic(cur.pts, x, y, x1, y1, x2, y2, ex, ey); lcx = x2; lcy = y2; x = ex; y = ey; break;
      }
      case 'S': {
        const x1 = prev === 'C' || prev === 'S' ? 2 * x - lcx : x, y1 = prev === 'C' || prev === 'S' ? 2 * y - lcy : y;
        const x2 = ox + n(), y2 = oy + n(), ex = ox + n(), ey = oy + n();
        cubic(cur.pts, x, y, x1, y1, x2, y2, ex, ey); lcx = x2; lcy = y2; x = ex; y = ey; break;
      }
      case 'Q': {
        const x1 = ox + n(), y1 = oy + n(), ex = ox + n(), ey = oy + n();
        quad(cur.pts, x, y, x1, y1, ex, ey); lqx = x1; lqy = y1; x = ex; y = ey; break;
      }
      case 'T': {
        const x1 = prev === 'Q' || prev === 'T' ? 2 * x - lqx : x, y1 = prev === 'Q' || prev === 'T' ? 2 * y - lqy : y;
        const ex = ox + n(), ey = oy + n();
        quad(cur.pts, x, y, x1, y1, ex, ey); lqx = x1; lqy = y1; x = ex; y = ey; break;
      }
      case 'A': {
        const rx = n(), ry = n(), rot = n(), large = n() !== 0, sweep = n() !== 0, ex = ox + n(), ey = oy + n();
        arc(cur.pts, x, y, rx, ry, rot, large, sweep, ex, ey); x = ex; y = ey; break;
      }
      default: i++;
    }
    prev = C;
  }
  return subs;
}

export function shapesOf(svg) {
  const vbA = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
  const vb = vbA.length === 4 && vbA.every((v) => !isNaN(v)) ? vbA : [0, 0, num(svg.getAttribute('width'), 24), num(svg.getAttribute('height'), 24)];
  const items = [];
  const walk = (el) => {
    for (const k of el.kids) {
      if (k.nodeType !== 1) continue;
      const tag = k.tag;
      if (tag === 'g') { walk(k); continue; }
      const fill = attr(k, 'fill', true);
      const stroke = attr(k, 'stroke', true);
      const width = num(attr(k, 'stroke-width', true), 1);
      const fillC = fill === undefined ? (tag === 'line' || tag === 'polyline' ? undefined : 'black') : (fill === 'none' ? undefined : fill);
      const strokeC = stroke === undefined || stroke === 'none' ? undefined : stroke;
      if (tag === 'circle' || tag === 'ellipse') {
        const cx = num(k.getAttribute('cx'), 0), cy = num(k.getAttribute('cy'), 0);
        const rx = tag === 'circle' ? num(k.getAttribute('r'), 0) : num(k.getAttribute('rx'), 0);
        const ry = tag === 'circle' ? rx : num(k.getAttribute('ry'), 0);
        if (fillC) items.push({ kind: 'ellipse', cx, cy, rx, ry, color: fillC });
        if (strokeC) { const pts = []; const nn = 16; for (let i = 0; i <= nn; i++) { const a = i / nn * Math.PI * 2; pts.push(cx + rx * Math.cos(a), cy + ry * Math.sin(a)); } items.push({ kind: 'line', pts, closed: true, width, color: strokeC }); }
        continue;
      }
      let subs = [];
      if (tag === 'path') subs = pathLines(k.getAttribute('d') || '');
      else if (tag === 'line') subs = [{ pts: [num(k.getAttribute('x1'), 0), num(k.getAttribute('y1'), 0), num(k.getAttribute('x2'), 0), num(k.getAttribute('y2'), 0)], closed: false }];
      else if (tag === 'polyline' || tag === 'polygon') subs = [{ pts: (k.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number).filter((v) => !isNaN(v)), closed: tag === 'polygon' }];
      else if (tag === 'rect') {
        const x = num(k.getAttribute('x'), 0), y = num(k.getAttribute('y'), 0), w = num(k.getAttribute('width'), 0), h = num(k.getAttribute('height'), 0);
        if (fillC) items.push({ kind: 'rect', x, y, w, h, color: fillC });
        if (strokeC) items.push({ kind: 'line', pts: [x, y, x + w, y, x + w, y + h, x, y + h], closed: true, width, color: strokeC });
        continue;
      }
      // a filled path is drawn by its outline (the icons fill only small marks)
      for (const s of subs) if (s.pts.length >= 4) items.push({ kind: 'line', pts: s.pts, closed: s.closed, width: strokeC ? width : 1.2, color: strokeC || fillC });
    }
  };
  walk(svg);
  return { vb, items };
}
