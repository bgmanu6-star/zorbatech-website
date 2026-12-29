// Painted sets, cached once: town roof, climb skyline, tall sky, moon sky
import * as T from './engine/toon.js';
import { makeBG, withCanvas, wash } from './engine/bg.js';
import { mulberry } from '/core/lib.js';
const { rect, ell, spline, shape } = T;
const SKY = ['#5B5954', '#65635D', '#706E67', '#7B7972', '#87847D'];
function sky(x0, y0, x1, y1, seed, nStars) {
  const n = SKY.length, h = (y1 - y0) / n, rnd = mulberry(seed);
  const g = T.g, a = T.tx(x0 - 20, y0 - 20), b = T.tx(x1 + 20, y1 + 20), gr = g.createLinearGradient(0, a[1], 0, b[1]); SKY.forEach((c, i) => gr.addColorStop(i / (n - 1), c));
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = gr; g.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
  for (let i = 0; i < n; i++) wash(rect(x0 - 20, y0 + i * h, x1 - x0 + 40, h), 'rgba(0,0,0,0)', { line: false, seed: seed + i, edge: 0 });
  for (let i = 0; i < nStars; i++) { const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0) * .82, r = 5 + rnd() * 9, p = []; for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4, q = j % 2 ? r * .3 : r; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } shape(p, { fill: '#C4C1B8', stroke: false }); }
}
function cloud(x, y, k, col = '#918E86', seed = 1) { const pts = [[-150, 10], [-120, -30], [-70, -34], [-40, -72], [20, -76], [52, -40], [110, -42], [150, -6], [120, 18], [0, 22], [-110, 22]].map(p => [x + p[0] * k, y + p[1] * k]); wash(spline(pts, true, 8), col, { seed, edge: .1, lineCol: '#4A4843' }); }
function skyline(x0, x1, base, hMin, hMax, col, seed) {
  const rnd = mulberry(seed); let x = x0;
  while (x < x1) {
    const w = 90 + rnd() * 110, h = hMin + rnd() * (hMax - hMin), r = rnd();
    const top = r < .4 ? [[x, base - h], [x + w / 2, base - h - w * .5], [x + w, base - h]] : r < .7 ? [[x, base - h], [x + w * .2, base - h - 34], [x + w * .8, base - h - 34], [x + w, base - h]] : [[x, base - h], [x + w * .6, base - h], [x + w * .6, base - h - 44], [x + w * .76, base - h - 44], [x + w * .76, base - h], [x + w, base - h]];
    wash([[x, base], ...top, [x + w, base]], col, { seed: seed + (x | 0), lineCol: '#43413D', edge: .12 });
    if (rnd() > .3) shape(rect(x + w * .3, base - h * .7, 16, 24), { fill: '#A7A49B', lw: 2.4 });
    if (rnd() > .5) shape(rect(x + w * .6, base - h * .45, 16, 24), { fill: '#A7A49B', lw: 2.4 });
    x += w * .96;
  }
}
export function paintTown() { // roof terrace; walking line y = 0
  const bg = makeBG(-1000, -1050, 1000, 420, 1.35);
  withCanvas(bg, () => {
    sky(-1000, -1050, 1000, 0, 11, 46); cloud(-520, -720, 1.15, '#8E8B83', 4); cloud(150, -840, .8, '#86837B', 5);
    skyline(-1040, 1040, 0, 210, 400, '#676560', 31);
    // roof: tiles and front parapet
    wash(rect(-1040, -66, 2080, 180), '#9B988F', { seed: 41 });
    for (let i = -10; i <= 10; i++) T.stroke([[i * 105, -66], [i * 150, 112]], 2.4, { line: '#6B6963' });
    T.stroke([[-1040, -14], [1040, -14]], 2.4, { line: '#6B6963' });
    wash(rect(-1040, 112, 2080, 30), '#55534E', { seed: 42 });
    for (let r = 0; r < 6; r++) for (let i = -9; i <= 9; i++) wash(rect(i * 120 + (r % 2 ? 60 : 0), 142 + r * 46, 120, 46), r % 2 ? '#716E67' : '#7A776F', { seed: r * 20 + i, edge: .06, lw: 2.4 });
  });
  return bg;
}
export function paintSky(x0, y0, x1, y1, seed, stars, sl = true) {
  const bg = makeBG(x0, y0, x1, y1, 1.1);
  withCanvas(bg, () => { sky(x0, y0, x1, y1, seed, stars); const r = mulberry(seed + 9); for (let i = 0; i < (y1 - y0) / 420; i++) cloud(x0 + 200 + r() * (x1 - x0 - 400), y0 + 260 + i * 420, .8 + r() * .6, '#8A877F', i + 2); if (sl) { skyline(x0 - 30, x1 + 30, y1, 320, 560, '#5F5D58', seed + 3); skyline(x0 - 60, x1 + 30, y1, 130, 300, '#4F4D49', seed + 5); } });
  return bg;
}
