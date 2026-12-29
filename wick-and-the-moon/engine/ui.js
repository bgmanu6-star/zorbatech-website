// ui.js — title lettering, announcer title cards (subtitles), microphone icon: drawn directly in Canvas2D screen coordinates
import { P } from './parts.js';

// Fat-letter title: ink outer stroke + drop shadow to the lower right + white letter face; letters can bounce one by one (bounce(i) → offset in pixels)
export function fatTitle(g, text, cx, cy, size, { font = 'Shrikhand', bounce = null, face = P.white, shadow = P.ink, track = 0 } = {}) {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.font = `${size}px ${font}`; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.lineJoin = 'round';
  const ws = [...text].map(c => g.measureText(c).width + track), total = ws.reduce((a, b) => a + b, 0) - track;
  let x = cx - total / 2;
  const glyphs = [...text].map((c, i) => { const o = { c, x, dy: bounce ? bounce(i) : 0 }; x += ws[i]; return o; });
  const base = cy + size * .35;
  for (const L of glyphs) { g.fillStyle = shadow; g.strokeStyle = shadow; g.lineWidth = size * .16; g.strokeText(L.c, L.x + size * .06, base + L.dy + size * .07); g.fillText(L.c, L.x + size * .06, base + L.dy + size * .07); }
  for (const L of glyphs) { g.strokeStyle = P.ink; g.lineWidth = size * .14; g.strokeText(L.c, L.x, base + L.dy); }
  for (const L of glyphs) { g.fillStyle = face; g.fillText(L.c, L.x, base + L.dy); }
  g.restore();
}

// small 1930s ribbon-microphone icon
export function mic(g, x, y, s, col = P.white) {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.translate(x, y); g.scale(s, s);
}
