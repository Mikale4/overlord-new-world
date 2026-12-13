// Draws the app icons (icons/*.png) for the home screen: a voxel skull in a gold ring, this game's own design.
// Run: node tools/make-icons.cjs   (needs Playwright's Chromium)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

// 14 wide: X bone, N hollow (eye sockets, nose, the gaps between teeth), . empty
const SKULL = [
  '....XXXXXX....',
  '..XXXXXXXXXX..',
  '.XXXXXXXXXXXX.',
  'XXXXXXXXXXXXXX',
  'XXXXXXXXXXXXXX',
  'XXNNNXXXXNNNXX',
  'XXNNNXXXXNNNXX',
  'XXXXXXNNXXXXXX',
  '.XXXXXNNXXXXX.',
  '..XXXXXXXXXX..',
  '..XNXNXXNXNX..',
  '..XXXXXXXXXX..',
  '...XXXXXXXX...',
];

// size: the PNG's side; art: how much of it the emblem fills (a maskable icon keeps to the middle);
function draw(size, art) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d'), m = size / 2;
  const bg = x.createRadialGradient(m, m * 0.85, size * 0.05, m, m, size * 0.75);
  bg.addColorStop(0, '#3a2140'); bg.addColorStop(0.55, '#170f1b'); bg.addColorStop(1, '#0b0a0e');
  x.fillStyle = bg; x.fillRect(0, 0, size, size);
  const R = size * art / 2;
  // the gold ring
  x.lineWidth = R * 0.07;
  const gold = x.createLinearGradient(m - R, m - R, m + R, m + R);
  gold.addColorStop(0, '#f4dc9a'); gold.addColorStop(0.5, '#c89a48'); gold.addColorStop(1, '#8a6428');
  x.strokeStyle = gold;
  x.beginPath(); x.arc(m, m, R * 0.94, 0, Math.PI * 2); x.stroke();
  x.lineWidth = R * 0.02; x.strokeStyle = 'rgba(244,220,154,0.55)';
  x.beginPath(); x.arc(m, m, R * 0.82, 0, Math.PI * 2); x.stroke();
  // the skull, in voxels with light from the upper left
  const cols = SKULL[0].length, rows = SKULL.length, cell = (R * 1.18) / cols;
  const ox = m - (cols * cell) / 2, oy = m - (rows * cell) / 2 + cell * 0.2;
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
    const ch = SKULL[r][q]; if (ch === '.') continue;
    const px = ox + q * cell, py = oy + r * cell, b = Math.max(1, cell * 0.14);
    if (ch === 'N') { x.fillStyle = '#1c0d16'; x.fillRect(px, py, cell, cell); continue; }
    const shade = 1 - (q / cols) * 0.18 - (r / rows) * 0.12;
    const base = [232, 222, 200].map((v) => Math.round(v * shade));
    x.fillStyle = `rgb(${base})`; x.fillRect(px, py, cell, cell);
    x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(px, py, cell, b); x.fillRect(px, py, b, cell);
    x.fillStyle = 'rgba(40,24,40,0.35)'; x.fillRect(px, py + cell - b, cell, b); x.fillRect(px + cell - b, py, b, cell);
  }
  // a red ember deep in each socket
  for (const cx of [3.5, 10.5]) {
    const ex = ox + cx * cell, ey = oy + 6 * cell;
    x.save(); x.shadowColor = 'rgba(255,40,30,1)'; x.shadowBlur = cell * 1.6;
    const g = x.createRadialGradient(ex, ey, 0, ex, ey, cell * 0.75);
    g.addColorStop(0, '#fff0c0'); g.addColorStop(0.35, '#ff5a30'); g.addColorStop(1, 'rgba(200,20,20,0)');
    x.fillStyle = g; x.beginPath(); x.arc(ex, ey, cell * 0.75, 0, Math.PI * 2); x.fill(); x.restore();
  }
  return c.toDataURL('image/png');
}

(async () => {
  const out = path.join(__dirname, '..', 'icons');
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage();
  const jobs = [['icon-192.png', 192, 0.92], ['icon-512.png', 512, 0.92], ['icon-maskable-512.png', 512, 0.72], ['apple-touch-icon.png', 180, 0.84], ['favicon-32.png', 32, 1]];
  for (const [name, size, art] of jobs) {
    const url = await p.evaluate(`(${draw.toString()})(${size}, ${art})`.replace('(SKULL', '(SKULL').replace(/SKULL/g, JSON.stringify(SKULL)));
    fs.writeFileSync(path.join(out, name), Buffer.from(url.split(',')[1], 'base64'));
    console.log(name);
  }
  await b.close();
})();
